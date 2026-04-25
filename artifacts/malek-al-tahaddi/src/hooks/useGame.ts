import { useState, useCallback, useRef } from 'react';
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

export function useGame() {
  const [questions, setQuestions] = useState<Question[]>(defaultQuestions);
  const [settings, setSettings] = useState<GameSettings>({
    questionDuration: 20,
    totalQuestions: 10,
    competitionName: 'ملك التحدي',
    soundEnabled: true
  });
  const [screen, setScreen] = useState<GameScreen>('home');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [answers, setAnswers] = useState<Map<string, { answer: string; answeredAt: number }>>(new Map());
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [showingResult, setShowingResult] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [floatingAnswers, setFloatingAnswers] = useState<{ id: string; name: string; answer: string }[]>([]);
  const fakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep a ref always in sync with answers for use inside stable callbacks
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const activeQuestionsRef = useRef(activeQuestions);
  activeQuestionsRef.current = activeQuestions;

  const currentIndexRef = useRef(currentQuestionIndex);
  currentIndexRef.current = currentQuestionIndex;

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
  }, [questions, settings]);

  const submitAnswer = useCallback((submission: AnswerSubmission) => {
    const { playerName, answer, timestamp } = submission;
    const pid = playerName.toLowerCase().replace(/\s/g, '_');

    setAnswers(prev => {
      if (prev.has(pid)) return prev;
      const next = new Map(prev);
      next.set(pid, { answer, answeredAt: timestamp });
      return next;
    });

    setPlayers(prev => {
      const next = new Map(prev);
      if (!next.has(pid)) {
        next.set(pid, { id: pid, name: playerName, score: 0 });
      }
      const p = next.get(pid)!;
      next.set(pid, { ...p, lastAnswer: answer });
      return next;
    });

    setFloatingAnswers(prev => {
      const entry = { id: generateId(), name: playerName, answer };
      return [...prev.slice(-4), entry];
    });

    setTimeout(() => {
      setFloatingAnswers(prev => prev.filter(f => f.id !== submission.playerName));
    }, 1500);
  }, []);

  // Calculate scores for a given question + answers snapshot, returns updated players map
  function calcScores(
    currentQ: Question,
    answersSnap: Map<string, { answer: string; answeredAt: number }>,
    prevPlayers: Map<string, Player>
  ) {
    const next = new Map(prevPlayers);
    const correctAnswer = currentQ.correct;
    let fastestTime = Infinity;

    answersSnap.forEach((val) => {
      if (val.answer === correctAnswer) {
        fastestTime = Math.min(fastestTime, val.answeredAt);
      }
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

  // Reveal answer and show result panel (used when time runs out or host presses reveal)
  const revealAnswer = useCallback(() => {
    const currentQ = activeQuestionsRef.current[currentIndexRef.current];
    if (!currentQ) return;
    setShowingResult(true);
    const snap = new Map(answersRef.current);
    setPlayers(prev => calcScores(currentQ, snap, prev));
  }, []);

  // Advance to next question (or final screen) — called after revealAnswer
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
  }, []);

  // Skip reveal UI: calculate scores silently then jump straight to next question / final screen
  // Called when host confirms their answer and wants to move on without seeing the reveal panel
  const revealAndAdvance = useCallback(() => {
    const currentQ = activeQuestionsRef.current[currentIndexRef.current];
    if (!currentQ) return;

    // Calculate scores using latest answers snapshot
    const snap = new Map(answersRef.current);
    setPlayers(prev => calcScores(currentQ, snap, prev));

    // Advance without ever setting showingResult = true
    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex >= activeQuestionsRef.current.length) {
      setScreen('final');
      return;
    }
    setCurrentQuestionIndex(nextIndex);
    setAnswers(new Map());
    setShowingResult(false);
    setQuestionStartTime(Date.now());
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
    if (fakeTimerRef.current) clearInterval(fakeTimerRef.current);
    setScreen('home');
    setCurrentQuestionIndex(0);
    setPlayers(new Map());
    setAnswers(new Map());
    setShowingResult(false);
    setActiveQuestions([]);
    setFloatingAnswers([]);
  }, []);

  const getLeaderboard = useCallback(() => {
    return Array.from(players.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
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
    nextQuestion,
    revealAndAdvance,
    simulateFakeAnswer,
    simulateMultipleFakeAnswers,
    resetGame,
    getLeaderboard,
    addQuestion,
    updateQuestion,
    deleteQuestion
  };
}
