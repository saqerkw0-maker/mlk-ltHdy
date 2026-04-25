import { useState, useCallback, useRef, useEffect } from 'react';
import type { Question, QuestionBank, Player, GameSettings, GameScreen, AnswerSubmission } from '../types';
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
  tikfinityWsUrl: '',
  gameMode: 'teams',
};

const LS_SETTINGS_KEY = 'mtc-settings-v1';
const LS_BANKS_KEY = 'mtc-banks-v1';
const LS_ACTIVE_BANK_KEY = 'mtc-active-bank-v1';
const LS_LEGACY_QUESTIONS_KEY = 'mtc-questions-v1';

function loadPersistedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_SETTINGS;
}

function loadLegacyQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(LS_LEGACY_QUESTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return defaultQuestions;
}

function loadPersistedBanks(): { banks: QuestionBank[]; activeBankId: string } {
  try {
    const raw = localStorage.getItem(LS_BANKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const activeId = localStorage.getItem(LS_ACTIVE_BANK_KEY) ?? parsed[0].id;
        const validId = parsed.find((b: QuestionBank) => b.id === activeId) ? activeId : parsed[0].id;
        return { banks: parsed, activeBankId: validId };
      }
    }
  } catch {}
  const defaultBank: QuestionBank = {
    id: 'bank-default',
    name: 'الأسئلة الافتراضية',
    questions: loadLegacyQuestions(),
    createdAt: Date.now(),
  };
  return { banks: [defaultBank], activeBankId: defaultBank.id };
}

function saveBanks(banks: QuestionBank[]) {
  try { localStorage.setItem(LS_BANKS_KEY, JSON.stringify(banks)); } catch {}
}

function saveToLS(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function useGame() {
  const [settings, setSettingsState] = useState<GameSettings>(loadPersistedSettings);
  const [screen, setScreen] = useState<GameScreen>('home');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [answers, setAnswers] = useState<Map<string, { answer: string; answeredAt: number }>>(new Map());
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [showingResult, setShowingResult] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [floatingAnswers, setFloatingAnswers] = useState<{ id: string; name: string; answer: string; team: 1 | 2 }[]>([]);

  const [questionBanks, setQuestionBanksState] = useState<QuestionBank[]>(() => loadPersistedBanks().banks);
  const [activeBankId, setActiveBankIdState] = useState<string>(() => loadPersistedBanks().activeBankId);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const activeQuestionsRef = useRef(activeQuestions);
  activeQuestionsRef.current = activeQuestions;
  const currentIndexRef = useRef(currentQuestionIndex);
  currentIndexRef.current = currentQuestionIndex;
  // Prevent double score calculation (timer expiry + manual button both calling calcScores)
  const scoresCalcIndexRef = useRef(-1);

  useEffect(() => { saveToLS(LS_SETTINGS_KEY, settings); }, [settings]);
  useEffect(() => { saveBanks(questionBanks); }, [questionBanks]);
  useEffect(() => {
    try { localStorage.setItem(LS_ACTIVE_BANK_KEY, activeBankId); } catch {}
  }, [activeBankId]);

  const setSettings = useCallback((s: GameSettings) => {
    setSettingsState(s);
    saveToLS(LS_SETTINGS_KEY, s);
  }, []);

  const activeBank = questionBanks.find(b => b.id === activeBankId) ?? questionBanks[0];
  const questions: Question[] = activeBank?.questions ?? [];

  function setBanks(updater: QuestionBank[] | ((prev: QuestionBank[]) => QuestionBank[])) {
    setQuestionBanksState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveBanks(next);
      return next;
    });
  }

  const addBank = useCallback((name: string) => {
    const newBank: QuestionBank = {
      id: 'bank-' + generateId(),
      name: name.trim() || 'قائمة جديدة',
      questions: [],
      createdAt: Date.now(),
    };
    setBanks(prev => [...prev, newBank]);
    setActiveBankIdState(newBank.id);
    return newBank.id;
  }, []);

  const renameBank = useCallback((bankId: string, name: string) => {
    setBanks(prev => prev.map(b => b.id === bankId ? { ...b, name: name.trim() || b.name } : b));
  }, []);

  const deleteBank = useCallback((bankId: string, currentActiveBankId: string, banks: QuestionBank[]) => {
    if (banks.length <= 1) return;
    const remaining = banks.filter(b => b.id !== bankId);
    setBanks(remaining);
    if (currentActiveBankId === bankId) {
      setActiveBankIdState(remaining[0].id);
    }
  }, []);

  const duplicateBank = useCallback((bankId: string, banks: QuestionBank[]) => {
    const src = banks.find(b => b.id === bankId);
    if (!src) return;
    const copy: QuestionBank = {
      id: 'bank-' + generateId(),
      name: src.name + ' (نسخة)',
      questions: src.questions.map(q => ({ ...q, id: generateId() })),
      createdAt: Date.now(),
    };
    setBanks(prev => [...prev, copy]);
  }, []);

  const setActiveBank = useCallback((bankId: string) => {
    setActiveBankIdState(bankId);
    try { localStorage.setItem(LS_ACTIVE_BANK_KEY, bankId); } catch {}
  }, []);

  const addQuestion = useCallback((q: Omit<Question, 'id'>, targetBankId?: string) => {
    const newQ: Question = { ...q, id: generateId() };
    setBanks(prev => prev.map(b =>
      b.id === (targetBankId ?? activeBankId)
        ? { ...b, questions: [...b.questions, newQ] }
        : b
    ));
  }, [activeBankId]);

  const updateQuestion = useCallback((id: string, q: Partial<Question>, targetBankId?: string) => {
    setBanks(prev => prev.map(b =>
      b.id === (targetBankId ?? activeBankId)
        ? { ...b, questions: b.questions.map(item => item.id === id ? { ...item, ...q } : item) }
        : b
    ));
  }, [activeBankId]);

  const deleteQuestion = useCallback((id: string, targetBankId?: string) => {
    setBanks(prev => prev.map(b =>
      b.id === (targetBankId ?? activeBankId)
        ? { ...b, questions: b.questions.filter(item => item.id !== id) }
        : b
    ));
  }, [activeBankId]);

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
    teamCounterRef.current = { 1: 0, 2: 0 };
    scoresCalcIndexRef.current = -1;
  }, [questions, settings]);

  const submitAnswer = useCallback((submission: AnswerSubmission) => {
    const { playerName, answer, timestamp, team: explicitTeam } = submission;
    const pid = playerName.toLowerCase().replace(/\s/g, '_');
    const isFollowersMode = settingsRef.current.gameMode === 'followers';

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
        if (isFollowersMode) {
          // Followers mode: all players are individual, no team grouping
          assignedTeam = 1;
        } else if (explicitTeam) {
          assignedTeam = explicitTeam;
        } else {
          const counts = teamCounterRef.current;
          assignedTeam = counts[1] <= counts[2] ? 1 : 2;
          teamCounterRef.current[assignedTeam]++;
        }
      }

      if (!next.has(pid)) {
        next.set(pid, { id: pid, name: playerName, score: 0, team: assignedTeam });
      }
      const p = next.get(pid)!;
      next.set(pid, { ...p, lastAnswer: answer, team: p.team ?? assignedTeam });
      return next;
    });

    const entryId = generateId();
    const floatTeam = isFollowersMode ? 1 : (explicitTeam ?? (Math.random() > 0.5 ? 1 : 2));
    setFloatingAnswers(prev => {
      const entry = { id: entryId, name: playerName, answer, team: floatTeam as 1 | 2 };
      return [...prev.slice(-4), entry];
    });
    setTimeout(() => {
      setFloatingAnswers(prev => prev.filter(f => f.id !== entryId));
    }, 2500);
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

  const revealAnswer = useCallback(() => {
    const idx = currentIndexRef.current;
    const currentQ = activeQuestionsRef.current[idx];
    if (!currentQ) return;
    setShowingResult(true);
    if (scoresCalcIndexRef.current !== idx) {
      scoresCalcIndexRef.current = idx;
      const snap = new Map(answersRef.current);
      setPlayers(prev => calcScores(currentQ, snap, prev));
    }
  }, []);

  const revealAndGoToTeamScore = useCallback(() => {
    const idx = currentIndexRef.current;
    const currentQ = activeQuestionsRef.current[idx];
    if (!currentQ) return;
    if (scoresCalcIndexRef.current !== idx) {
      scoresCalcIndexRef.current = idx;
      const snap = new Map(answersRef.current);
      setPlayers(prev => calcScores(currentQ, snap, prev));
    }
    setShowingResult(false);
    setScreen('team-score');
  }, []);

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

  return {
    screen, setScreen,
    currentQuestionIndex,
    activeQuestions,
    questions,
    questionBanks,
    activeBankId,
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
    deleteQuestion,
    addBank,
    renameBank,
    deleteBank: (bankId: string) => deleteBank(bankId, activeBankId, questionBanks),
    duplicateBank: (bankId: string) => duplicateBank(bankId, questionBanks),
    setActiveBank,
  };
}
