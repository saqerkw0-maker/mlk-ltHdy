import { useState, useCallback, useRef, useEffect } from 'react';
import type { Question, Player, GameSettings, GameScreen, AnswerSubmission } from '../types';
import { defaultQuestions } from '../data/defaultQuestions';

const FAKE_NAMES = [
  'أحمد_القوي', 'سارة_الذكية', 'محمد_الأسرع', 'نورا_المتألقة', 'خالد_البطل',
  'ريم_النجمة', 'عمر_الحاذق', 'لينا_الماهرة', 'فهد_المنافس', 'دانة_الرائعة',
  'يوسف_الحكيم', 'هنوف_السريعة', 'بدر_القمر', 'شهد_الأمل', 'سلطان_الفائز',
  'وعد_النور', 'جاسم_الثعلب', 'آسيا_المتميزة', 'ماجد_الصقر', 'ليلى_الوردة'
];

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

const DEFAULT_SETTINGS: GameSettings = {
  questionDuration: 20,
  totalQuestions: 10,
  competitionName: 'ملك التحدي',
  soundEnabled: true,
  team1Name: 'الفريق الأول',
  team2Name: 'الفريق الثاني',
  logoUrl: '',
  logoVisible: true,
};

const LS_SETTINGS_KEY = 'mtc-settings-v1';
const LS_QUESTIONS_KEY = 'mtc-questions-v1';

function loadPersistedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_SETTINGS;
}

function loadPersistedQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(LS_QUESTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return defaultQuestions;
}

function saveToLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function useGame() {
  const [questions, setQuestionsState] = useState<Question[]>(loadPersistedQuestions);
  const [settings, setSettingsState] = useState<GameSettings>(loadPersistedSettings);
  const [screen, setScreen] = useState<GameScreen>('home');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [answers, setAnswers] = useState<Map<string, { answer: string; answeredAt: number }>>(new Map());
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [showingResult, setShowingResult] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [floatingAnswers, setFloatingAnswers] = useState<{ id: string; name: string; answer: string; team: 1 | 2 }[]>([]);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const activeQuestionsRef = useRef(activeQuestions);
  activeQuestionsRef.current = activeQuestions;
  const currentIndexRef = useRef(currentQuestionIndex);
  currentIndexRef.current = currentQuestionIndex;

  // Persist settings and questions whenever they change
  useEffect(() => { saveToLS(LS_SETTINGS_KEY, settings); }, [settings]);
  useEffect(() => { saveToLS(LS_QUESTIONS_KEY, questions); }, [questions]);

  // Stable wrappers that persist to localStorage
  const setSettings = useCallback((s: GameSettings) => {
    setSettingsState(s);
    saveToLS(LS_SETTINGS_KEY, s);
  }, []);

  const setQuestions = useCallback((updater: Question[] | ((prev: Question[]) => Question[])) => {
    setQuestionsState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveToLS(LS_QUESTIONS_KEY, next);
      return next;
    });
  }, []);

  // Team counter for balancing
  const teamCounterRef = useRef<{ 1: number; 2: number }>({ 1: 0, 2: 0 });

  const startGame = useCallback(() => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, Math.min(settings.totalQuestions, shuffled.length));
    setActiveQuestions(selected);
    setCurrentQuestionIndex(0);
    setPlayers(new Map());
    setAnswers(new Map());
    setShowingResult(false);
    setScreen('question');
    setQuestionStartTime(Date.now());
    teamCounterRef.current = { 1: 1, 2: 0 }; // host is team 1
  }, [questions, settings]);

  const submitAnswer = useCallback((submission: AnswerSubmission) => {
    const { playerName, answer, timestamp, team: explicitTeam } = submission;
    const pid = playerName.toLowerCase().replace(/\s/g, '_');

    setAnswers(prev => {
      if (prev.has(pid)) return prev;
      const next = new Map(prev);
      next.set(pid, { answer, answeredAt: timestamp });
      return next;
    });

    setPlayers(prev => {
      const next = new Map(prev);
      let assignedTeam: 1 | 2;

      if (next.has(pid)) {
        assignedTeam = next.get(pid)!.team ?? 1;
      } else {
        if (explicitTeam) {
          assignedTeam = explicitTeam;
        } else {
          // Balance teams
          const counts = teamCounterRef.current;
          assignedTeam = counts[1] <= counts[2] ? 1 : 2;
        }
        teamCounterRef.current[assignedTeam]++;
      }

      if (!next.has(pid)) {
        next.set(pid, { id: pid, name: playerName, score: 0, team: assignedTeam });
      }
      const p = next.get(pid)!;
      next.set(pid, { ...p, lastAnswer: answer, team: p.team ?? assignedTeam });
      return next;
    });

    setFloatingAnswers(prev => {
      const t = explicitTeam ?? (Math.random() > 0.5 ? 1 : 2);
      const entry = { id: generateId(), name: playerName, answer, team: t };
      return [...prev.slice(-4), entry];
    });

    setTimeout(() => {
      setFloatingAnswers(prev => prev.filter(f => f.id !== submission.playerName));
    }, 1500);
  }, []);

  function calcScores(
    currentQ: Question,
    answersSnap: Map<string, { answer: string; answeredAt: number }>,
    prevPlayers: Map<string, Player>
  ) {
    const next = new Map(prevPlayers);
    const correctAnswer = currentQ.correct;
    let fastestTime = Infinity;

    answersSnap.forEach(val => {
      if (val.answer === correctAnswer) fastestTime = Math.min(fastestTime, val.answeredAt);
    });

    answersSnap.forEach((val, pid) => {
      const player = next.get(pid);
      if (!player) return;
      const isCorrect = val.answer === correctAnswer;
      const isFastest = isCorrect && val.answeredAt === fastestTime;
      next.set(pid, {
        ...player,
        score: isCorrect ? player.score + 1 : player.score,
        isCorrect,
        isFastest,
        streak: isCorrect ? (player.streak || 0) + 1 : 0,
      });
    });

    return next;
  }

  // Called when timer auto-expires — reveals answer in question screen
  const revealAnswer = useCallback(() => {
    const currentQ = activeQuestionsRef.current[currentIndexRef.current];
    if (!currentQ) return;
    setShowingResult(true);
    const snap = new Map(answersRef.current);
    setPlayers(prev => calcScores(currentQ, snap, prev));
  }, []);

  // Called when host taps "next" — calculate scores + go to team-score screen
  const revealAndGoToTeamScore = useCallback(() => {
    const currentQ = activeQuestionsRef.current[currentIndexRef.current];
    if (!currentQ) return;
    const snap = new Map(answersRef.current);
    setPlayers(prev => calcScores(currentQ, snap, prev));
    setShowingResult(false);
    setScreen('team-score');
  }, []);

  // Called from team-score screen — advance to next question or final
  const nextQuestion = useCallback(() => {
    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex >= activeQuestionsRef.current.length) {
      setScreen('final');
      return;
    }
    setCurrentQuestionIndex(nextIndex);
    setAnswers(new Map());
    setShowingResult(false);
    setQuestionStartTime(Date.now());
    setScreen('question');
  }, []);

  const simulateFakeAnswer = useCallback(() => {
    const randomName = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)] + '_' + Math.floor(Math.random() * 99);
    const options: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    const randomAnswer = options[Math.floor(Math.random() * 4)];
    submitAnswer({ playerName: randomName, answer: randomAnswer, timestamp: Date.now() });
  }, [submitAnswer]);

  const simulateMultipleFakeAnswers = useCallback(() => {
    const count = Math.floor(Math.random() * 3) + 2;
    for (let i = 0; i < count; i++) {
      setTimeout(() => simulateFakeAnswer(), i * 120);
    }
  }, [simulateFakeAnswer]);

  const resetGame = useCallback(() => {
    setScreen('home');
    setCurrentQuestionIndex(0);
    setPlayers(new Map());
    setAnswers(new Map());
    setShowingResult(false);
    setActiveQuestions([]);
    setFloatingAnswers([]);
    teamCounterRef.current = { 1: 0, 2: 0 };
  }, []);

  const getLeaderboard = useCallback(() => {
    return Array.from(players.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [players]);

  const getTeamScores = useCallback(() => {
    let t1 = 0, t2 = 0, t1Count = 0, t2Count = 0;
    players.forEach(p => {
      if (p.team === 1) { t1 += p.score; t1Count++; }
      else if (p.team === 2) { t2 += p.score; t2Count++; }
    });
    return { team1: t1, team2: t2, team1Count: t1Count, team2Count: t2Count };
  }, [players]);

  const addQuestion = useCallback((q: Omit<Question, 'id'>) => {
    setQuestions(prev => [...prev, { ...q, id: generateId() }]);
  }, []);

  const updateQuestion = useCallback((id: string, q: Partial<Question>) => {
    setQuestions(prev => prev.map(item => item.id === id ? { ...item, ...q } : item));
  }, []);

  const deleteQuestion = useCallback((id: string) => {
    setQuestions(prev => prev.filter(item => item.id !== id));
  }, []);

  return {
    screen, setScreen,
    currentQuestionIndex,
    activeQuestions,
    questions,
    players,
    answers,
    questionStartTime,
    showingResult,
    floatingAnswers,
    settings, setSettings,
    startGame,
    submitAnswer,
    revealAnswer,
    revealAndGoToTeamScore,
    nextQuestion,
    simulateFakeAnswer,
    simulateMultipleFakeAnswers,
    resetGame,
    getLeaderboard,
    getTeamScores,
    addQuestion,
    updateQuestion,
    deleteQuestion
  };
}
