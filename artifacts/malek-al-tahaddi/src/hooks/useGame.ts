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
  sfxEnabled: true,
  soundVolume: 0.72,
  customSfx: {},
  voiceStyle: 'gulf-energetic',
  speechEnabled: true,
  team1Name: 'الفريق الأول',
  team2Name: 'الفريق الثاني',
  logoUrl: '',
  logoVisible: true,
  tikfinityWsUrl: '',
  gameMode: 'teams',
  showTikfinityBox: false,
  showWebhookPanel: false,
  shuffleQuestions: true,
  shuffleAnswers: true,
  interleaveBanks: true,
};

function loadPersistedSettings(key: string): GameSettings {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = migrateLegacyTikfinityFlag(JSON.parse(raw));
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {}
  return DEFAULT_SETTINGS;
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function shuffleQuestionOptions(q: Question): Question {
  const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  // Shuffle by original key (not value) so duplicate option texts can't drift the correct letter
  const shuffledKeys = shuffleArray(keys);
  const newOptions = {
    A: q.options[shuffledKeys[0]],
    B: q.options[shuffledKeys[1]],
    C: q.options[shuffledKeys[2]],
    D: q.options[shuffledKeys[3]],
  };
  const newCorrectIdx = shuffledKeys.indexOf(q.correct);
  const newCorrect = keys[newCorrectIdx];
  return { ...q, options: newOptions, correct: newCorrect };
}

function migrateLegacyTikfinityFlag(s: GameSettings | Partial<GameSettings> & { showTikfinityDebug?: boolean }): GameSettings | Partial<GameSettings> {
  if (s && typeof s === 'object' && (s as { showTikfinityDebug?: boolean }).showTikfinityDebug !== undefined) {
    const legacy = !!(s as { showTikfinityDebug?: boolean }).showTikfinityDebug;
    if (s.showTikfinityBox === undefined) s.showTikfinityBox = legacy;
    if (s.showWebhookPanel === undefined) s.showWebhookPanel = legacy;
    delete (s as { showTikfinityDebug?: boolean }).showTikfinityDebug;
  }
  return s;
}

function loadLegacyQuestions(key: string): Question[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return defaultQuestions;
}

function loadPersistedBanks(
  banksKey: string,
  activeBanksKey: string,
  legacyActiveKey: string,
  legacyKey: string,
): { banks: QuestionBank[]; activeBankIds: string[] } {
  try {
    const raw = localStorage.getItem(banksKey);
    if (raw) {
      const parsed = JSON.parse(raw) as QuestionBank[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Try new multi-select key first
        let activeBankIds: string[] = [];
        try {
          const rawIds = localStorage.getItem(activeBanksKey);
          if (rawIds) {
            const ids = JSON.parse(rawIds) as string[];
            if (Array.isArray(ids)) {
              activeBankIds = ids.filter(id => parsed.some(b => b.id === id));
            }
          }
        } catch {}
        // Fall back to legacy single key
        if (activeBankIds.length === 0) {
          const oldId = localStorage.getItem(legacyActiveKey);
          if (oldId && parsed.some(b => b.id === oldId)) activeBankIds = [oldId];
        }
        if (activeBankIds.length === 0) activeBankIds = [parsed[0].id];
        return { banks: parsed, activeBankIds };
      }
    }
  } catch {}
  const defaultBank: QuestionBank = {
    id: 'bank-default',
    name: 'الأسئلة الافتراضية',
    questions: loadLegacyQuestions(legacyKey),
    createdAt: Date.now(),
  };
  return { banks: [defaultBank], activeBankIds: [defaultBank.id] };
}

function saveBanks(banksKey: string, banks: QuestionBank[]) {
  try { localStorage.setItem(banksKey, JSON.stringify(banks)); } catch {}
}

function saveToLS(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

async function fetchSettingsFromServer(username: string): Promise<GameSettings | null> {
  try {
    const res = await fetch(`/api/settings/${encodeURIComponent(username.toLowerCase())}`);
    if (!res.ok) return null;
    const data = await res.json() as { settings: GameSettings };
    if (data?.settings && typeof data.settings === 'object') {
      const migrated = migrateLegacyTikfinityFlag({ ...data.settings });
      return { ...DEFAULT_SETTINGS, ...migrated };
    }
    return null;
  } catch {
    return null;
  }
}

async function pushSettingsToServer(username: string, settings: GameSettings): Promise<void> {
  try {
    await fetch(`/api/settings/${encodeURIComponent(username.toLowerCase())}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings }),
    });
  } catch {
    // silently ignore — localStorage is the fallback
  }
}

async function fetchBanksFromServer(
  username: string,
): Promise<{ banks: QuestionBank[]; activeBankIds: string[] } | null> {
  try {
    const res = await fetch(`/api/questions/${encodeURIComponent(username.toLowerCase())}`);
    if (!res.ok) return null;
    const json = await res.json() as { data?: { banks?: QuestionBank[]; activeBankIds?: string[] } };
    const d = json?.data;
    if (!d || !Array.isArray(d.banks) || d.banks.length === 0) return null;
    const banks = d.banks;
    let activeBankIds = Array.isArray(d.activeBankIds)
      ? d.activeBankIds.filter(id => banks.some(b => b.id === id))
      : [];
    if (activeBankIds.length === 0) activeBankIds = [banks[0].id];
    return { banks, activeBankIds };
  } catch {
    return null;
  }
}

async function pushBanksToServer(
  username: string,
  banks: QuestionBank[],
  activeBankIds: string[],
): Promise<void> {
  try {
    await fetch(`/api/questions/${encodeURIComponent(username.toLowerCase())}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { banks, activeBankIds } }),
    });
  } catch {
    // silently ignore — localStorage is the fallback
  }
}

export function useGame(username: string) {
  const LS_SETTINGS_KEY = `mtc-settings-v1:${username}`;
  const LS_BANKS_KEY = `mtc-banks-v1:${username}`;
  const LS_ACTIVE_BANKS_KEY = `mtc-active-banks-v1:${username}`;
  const LS_LEGACY_ACTIVE_BANK_KEY = `mtc-active-bank-v1:${username}`;
  const LS_LEGACY_QUESTIONS_KEY = `mtc-questions-v1:${username}`;

  const [settings, setSettingsState] = useState<GameSettings>(() => loadPersistedSettings(LS_SETTINGS_KEY));
  const [screen, setScreen] = useState<GameScreen>('home');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [players, setPlayers] = useState<Map<string, Player>>(new Map());
  const [answers, setAnswers] = useState<Map<string, { answer: string; answeredAt: number }>>(new Map());
  const [questionStartTime, setQuestionStartTime] = useState(0);
  const [showingResult, setShowingResult] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [floatingAnswers, setFloatingAnswers] = useState<{ id: string; name: string; answer: string; team: 1 | 2 }[]>([]);
  const [manualCorrectAnswer, setManualCorrectAnswer] = useState<string | null>(null);

  const [questionBanks, setQuestionBanksState] = useState<QuestionBank[]>(
    () => loadPersistedBanks(LS_BANKS_KEY, LS_ACTIVE_BANKS_KEY, LS_LEGACY_ACTIVE_BANK_KEY, LS_LEGACY_QUESTIONS_KEY).banks,
  );
  const [activeBankIds, setActiveBankIdsState] = useState<string[]>(
    () => loadPersistedBanks(LS_BANKS_KEY, LS_ACTIVE_BANKS_KEY, LS_LEGACY_ACTIVE_BANK_KEY, LS_LEGACY_QUESTIONS_KEY).activeBankIds,
  );
  const [groupTurnTeamWins, setGroupTurnTeamWins] = useState<{ 1: number; 2: number }>({ 1: 0, 2: 0 });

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
  // Prevent double team-win award per question in group-turn mode
  const teamWinAwardedRef = useRef(-1);

  // Track which player IDs have already answered the CURRENT question (clears between questions)
  const answeredThisQuestionRef = useRef<Set<string>>(new Set());

  const teamCounterRef = useRef<{ 1: number; 2: number }>({ 1: 0, 2: 0 });

  useEffect(() => { saveToLS(LS_SETTINGS_KEY, settings); }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { saveBanks(LS_BANKS_KEY, questionBanks); }, [questionBanks]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try { localStorage.setItem(LS_ACTIVE_BANKS_KEY, JSON.stringify(activeBankIds)); } catch {}
  }, [activeBankIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // On mount (login): pull settings from server — server wins over localStorage
  useEffect(() => {
    fetchSettingsFromServer(username).then(serverSettings => {
      if (serverSettings) {
        setSettingsState(serverSettings);
        saveToLS(LS_SETTINGS_KEY, serverSettings);
        try { window.dispatchEvent(new CustomEvent('mtc-settings-updated')); } catch {}
      }
    });
  }, [username]); // eslint-disable-line react-hooks/exhaustive-deps

  // On mount: pull question banks from server — server wins over localStorage.
  // Guard pushes until hydration finishes so we don't overwrite server data with
  // a stale local default during the brief window before the GET resolves.
  const banksHydratedRef = useRef(false);
  useEffect(() => {
    fetchBanksFromServer(username).then(remote => {
      if (remote) {
        setQuestionBanksState(remote.banks);
        setActiveBankIdsState(remote.activeBankIds);
        saveBanks(LS_BANKS_KEY, remote.banks);
        try { localStorage.setItem(LS_ACTIVE_BANKS_KEY, JSON.stringify(remote.activeBankIds)); } catch {}
      }
      banksHydratedRef.current = true;
    });
  }, [username]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced push to server whenever settings change (500ms delay)
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      pushSettingsToServer(username, settings);
    }, 500);
    return () => { if (syncTimerRef.current) clearTimeout(syncTimerRef.current); };
  }, [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced push of question banks + active selection to server (800ms delay)
  const banksSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!banksHydratedRef.current) return;
    if (banksSyncTimerRef.current) clearTimeout(banksSyncTimerRef.current);
    banksSyncTimerRef.current = setTimeout(() => {
      pushBanksToServer(username, questionBanks, activeBankIds);
    }, 800);
    return () => { if (banksSyncTimerRef.current) clearTimeout(banksSyncTimerRef.current); };
  }, [questionBanks, activeBankIds]); // eslint-disable-line react-hooks/exhaustive-deps

  const setSettings = useCallback((s: GameSettings) => {
    setSettingsState(s);
    saveToLS(LS_SETTINGS_KEY, s); // LS_SETTINGS_KEY stable per session
    try { window.dispatchEvent(new CustomEvent('mtc-settings-updated')); } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Merge questions from all active banks (preserving order: bank order, then question order)
  const questions: Question[] = questionBanks
    .filter(b => activeBankIds.includes(b.id))
    .flatMap(b => b.questions);

  function setBanks(updater: QuestionBank[] | ((prev: QuestionBank[]) => QuestionBank[])) {
    setQuestionBanksState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveBanks(LS_BANKS_KEY, next);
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
    setActiveBankIdsState(prev => [...prev, newBank.id]);
    return newBank.id;
  }, []);

  const renameBank = useCallback((bankId: string, name: string) => {
    setBanks(prev => prev.map(b => b.id === bankId ? { ...b, name: name.trim() || b.name } : b));
  }, []);

  const deleteBank = useCallback((bankId: string) => {
    setQuestionBanksState(prev => {
      if (prev.length <= 1) return prev;
      const remaining = prev.filter(b => b.id !== bankId);
      saveBanks(LS_BANKS_KEY, remaining);
      return remaining;
    });
    setActiveBankIdsState(prev => {
      if (!prev.includes(bankId)) return prev;
      const next = prev.filter(id => id !== bankId);
      return next.length > 0 ? next : [];
      // if empty, startGame will just get 0 questions — user must select another bank
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const deleteAllBanks = useCallback(() => {
    const fresh: QuestionBank = {
      id: 'bank-' + generateId(),
      name: 'قائمة جديدة',
      questions: [],
      createdAt: Date.now(),
    };
    setBanks([fresh]);
    setActiveBankIdsState([fresh.id]);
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

  // Toggle a bank in/out of the active set (always keep at least one active)
  const toggleActiveBank = useCallback((bankId: string) => {
    setActiveBankIdsState(prev => {
      if (prev.includes(bankId)) {
        if (prev.length <= 1) return prev; // can't deselect the last one
        return prev.filter(id => id !== bankId);
      }
      return [...prev, bankId];
    });
  }, []);

  const addQuestion = useCallback((q: Omit<Question, 'id'>, targetBankId?: string) => {
    const newQ: Question = { ...q, id: generateId() };
    setBanks(prev => {
      const fallback = activeBankIds[0] ?? prev[0]?.id;
      return prev.map(b =>
        b.id === (targetBankId ?? fallback)
          ? { ...b, questions: [...b.questions, newQ] }
          : b
      );
    });
  }, [activeBankIds]);

  const updateQuestion = useCallback((id: string, q: Partial<Question>, targetBankId?: string) => {
    setBanks(prev => {
      const fallback = activeBankIds[0] ?? prev[0]?.id;
      return prev.map(b =>
        b.id === (targetBankId ?? fallback)
          ? { ...b, questions: b.questions.map(item => item.id === id ? { ...item, ...q } : item) }
          : b
      );
    });
  }, [activeBankIds]);

  const deleteQuestion = useCallback((id: string, targetBankId?: string) => {
    setBanks(prev => {
      const fallback = activeBankIds[0] ?? prev[0]?.id;
      return prev.map(b =>
        b.id === (targetBankId ?? fallback)
          ? { ...b, questions: b.questions.filter(item => item.id !== id) }
          : b
      );
    });
  }, [activeBankIds]);

  const startGame = useCallback(() => {
    const shouldShuffleQs = settings.shuffleQuestions !== false;
    const shouldShuffleAns = settings.shuffleAnswers !== false;
    const interleaveOn = settings.interleaveBanks !== false;

    // mergeBankIds is honored ONLY when interleave is ON (no hidden state when toggle is off).
    // If empty/missing while interleave is on, fall back to all active banks.
    const explicitMergeIds = interleaveOn
      ? (settings.mergeBankIds ?? []).filter(id => questionBanks.some(b => b.id === id))
      : [];
    const useBankIds = explicitMergeIds.length > 0 ? explicitMergeIds : activeBankIds;
    const useBanks = questionBanks.filter(b => useBankIds.includes(b.id));
    const shouldInterleave = interleaveOn && useBanks.length > 1;

    let pool: Question[];
    if (shouldInterleave) {
      // Round-robin draw across banks (shuffled within each), avoiding two same-bank questions adjacent
      const queues = useBanks.map(b => shouldShuffleQs ? shuffleArray(b.questions) : [...b.questions]);
      pool = [];
      let lastBankIdx = -1;
      while (queues.some(q => q.length > 0)) {
        const candidates = queues
          .map((q, i) => ({ q, i }))
          .filter(x => x.q.length > 0 && x.i !== lastBankIdx);
        const choices = candidates.length > 0
          ? candidates
          : queues.map((q, i) => ({ q, i })).filter(x => x.q.length > 0);
        const pick = choices[Math.floor(Math.random() * choices.length)];
        pool.push(pick.q.shift()!);
        lastBankIdx = pick.i;
      }
    } else if (explicitMergeIds.length > 0) {
      // Interleave is on but only 1 bank chosen — use that bank's questions
      const merged = useBanks.flatMap(b => b.questions);
      pool = shouldShuffleQs ? shuffleArray(merged) : merged;
    } else {
      pool = shouldShuffleQs ? shuffleArray(questions) : [...questions];
    }

    // Empty-pool guard: don't transition if there are no questions to play
    if (pool.length === 0) {
      try { window.alert('لا توجد أسئلة في القوائم المختارة. الرجاء اختيار قوائم تحتوي أسئلة أو إضافة أسئلة جديدة.'); } catch {}
      return;
    }

    let selected = pool.slice(0, Math.min(settings.totalQuestions, pool.length));
    if (shouldShuffleAns) {
      selected = selected.map(shuffleQuestionOptions);
    }
    setActiveQuestions(selected);
    setCurrentQuestionIndex(0);
    setPlayers(new Map());
    setAnswers(new Map());
    setShowingResult(false);
    setManualCorrectAnswer(null);
    setGroupTurnTeamWins({ 1: 0, 2: 0 });
    teamCounterRef.current = { 1: 0, 2: 0 };
    scoresCalcIndexRef.current = -1;
    teamWinAwardedRef.current = -1;
    answeredThisQuestionRef.current = new Set();
    if (settingsRef.current.gameMode === 'teams') {
      setScreen('team-join');
    } else {
      setScreen('question');
      setQuestionStartTime(Date.now());
    }
  }, [questions, questionBanks, activeBankIds, settings]);

  // Called when the team-join countdown ends or admin skips it
  const beginQuestions = useCallback(() => {
    setScreen('question');
    setQuestionStartTime(Date.now());
    answeredThisQuestionRef.current = new Set();
  }, []);

  // Register a player into a team during the join phase (no answer recorded)
  const joinTeam = useCallback((playerName: string, team: 1 | 2) => {
    const pid = playerName.toLowerCase().replace(/\s/g, '_');
    setPlayers(prev => {
      if (prev.has(pid)) {
        // Player already joined — ignore second join attempt (cannot switch teams)
        return prev;
      }
      const next = new Map(prev);
      next.set(pid, {
        id: pid,
        name: playerName,
        score: 0,
        team,
      });
      teamCounterRef.current[team]++;
      console.log(`انضم ${playerName} إلى الفريق ${team}`);
      return next;
    });
  }, []);

  // Which team owns the current question (group-turn mode only)
  const activeTurnTeam: 1 | 2 = currentQuestionIndex % 2 === 0 ? 1 : 2;

  const submitAnswer = useCallback((submission: AnswerSubmission) => {
    const { playerName, answer, timestamp, team: explicitTeam } = submission;
    const pid = playerName.toLowerCase().replace(/\s/g, '_');
    const mode = settingsRef.current.gameMode;
    const isFollowersMode = mode === 'followers';
    const isGroupTurn = mode === 'group-turn';
    // In group-turn mode: active team is determined by current question index
    const currentTurnTeam: 1 | 2 = currentIndexRef.current % 2 === 0 ? 1 : 2;

    // Check if this player already answered the CURRENT question
    const isFirstAnswerThisQuestion = !answeredThisQuestionRef.current.has(pid);

    // Record this player as having answered, regardless of correctness
    if (isFirstAnswerThisQuestion) {
      answeredThisQuestionRef.current.add(pid);
    }

    // Only record in answers map if first answer for this question
    setAnswers(prev => {
      if (prev.has(pid)) return prev;
      const next = new Map(prev);
      next.set(pid, { answer, answeredAt: timestamp });
      return next;
    });

    // Update players: only do a full update for first answer, skip duplicates
    setPlayers(prev => {
      // Skip processing if this is a duplicate answer and player already exists
      if (!isFirstAnswerThisQuestion && prev.has(pid)) return prev;

      const next = new Map(prev);
      let assignedTeam: 1 | 2;

      if (next.has(pid)) {
        assignedTeam = next.get(pid)!.team ?? 1;
      } else {
        if (isFollowersMode) {
          assignedTeam = 1;
        } else if (isGroupTurn) {
          // New players join whatever team is active right now
          assignedTeam = currentTurnTeam;
          teamCounterRef.current[assignedTeam]++;
        } else if (explicitTeam) {
          assignedTeam = explicitTeam;
        } else {
          const counts = teamCounterRef.current;
          assignedTeam = counts[1] <= counts[2] ? 1 : 2;
          teamCounterRef.current[assignedTeam]++;
        }
      }

      if (!next.has(pid)) {
        // New player — create with score 0 and answeredAt for this question
        next.set(pid, {
          id: pid,
          name: playerName,
          score: 0,
          team: assignedTeam,
          lastAnswer: answer,
          answeredAt: timestamp,
        });
      } else {
        // Returning player — preserve accumulated score, update answeredAt for THIS question
        const p = next.get(pid)!;
        next.set(pid, {
          ...p,
          lastAnswer: answer,
          answeredAt: timestamp,   // ← reset answeredAt for this question's speed tracking
          team: p.team ?? assignedTeam,
        });
      }

      return next;
    });

    // Floating answer bubble (always show, even for duplicates — it's visual)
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

  // ── Calculate and add scores for a completed question ──
  function calcScores(
    currentQ: Question,
    answersSnap: Map<string, { answer: string; answeredAt: number }>,
    prevPlayers: Map<string, Player>,
    activeTeamFilter?: 1 | 2,   // group-turn mode: only this team's answers score
  ) {
    const next = new Map(prevPlayers);
    const correctAnswer = currentQ.correct;
    let fastestCorrectTime = Infinity;

    // Find fastest CORRECT answer time — only within the eligible players
    answersSnap.forEach((val, pid) => {
      if (val.answer !== correctAnswer) return;
      // In group-turn mode, only the active team scores
      if (activeTeamFilter !== undefined) {
        const player = next.get(pid);
        if (!player || player.team !== activeTeamFilter) return;
      }
      fastestCorrectTime = Math.min(fastestCorrectTime, val.answeredAt);
    });

    // Award points — each player in answers gets scored exactly once
    answersSnap.forEach((val, pid) => {
      const player = next.get(pid);
      if (!player) return;

      // In group-turn mode, skip players who aren't on the active team
      const eligibleToScore = activeTeamFilter === undefined || player.team === activeTeamFilter;

      const isCorrect = eligibleToScore && val.answer === correctAnswer;
      const isFastest = isCorrect && val.answeredAt === fastestCorrectTime;

      if (isCorrect) {
        console.log(`إجابة صحيحة من ${player.name}`);
      }

      next.set(pid, {
        ...player,
        score: isCorrect ? player.score + 10 : player.score,
        isCorrect,
        isFastest,
        streak: isCorrect ? (player.streak ?? 0) + 1 : 0,
      });
    });

    // For players who did NOT answer this question, preserve score but clear isCorrect/isFastest
    next.forEach((player, pid) => {
      if (!answersSnap.has(pid)) {
        next.set(pid, { ...player, isCorrect: false, isFastest: false });
      }
    });

    // Log team scores after this question
    let team1Score = 0, team2Score = 0;
    next.forEach(p => {
      if (p.team === 1) team1Score += p.score;
      else if (p.team === 2) team2Score += p.score;
    });
    console.log(`نقاط الفريق الأول: ${team1Score} | نقاط الفريق الثاني: ${team2Score}`);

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
      const teamFilter = settingsRef.current.gameMode === 'group-turn'
        ? ((idx % 2 === 0 ? 1 : 2) as 1 | 2)
        : undefined;
      setPlayers(prev => calcScores(currentQ, snap, prev, teamFilter));
    }
  }, []);

  const revealWithManualAnswer = useCallback((selectedAnswer: string) => {
    const idx = currentIndexRef.current;
    const currentQ = activeQuestionsRef.current[idx];
    if (!currentQ) return;
    const isGroupTurnMode = settingsRef.current.gameMode === 'group-turn';
    const activeTurnTeamNow: 1 | 2 = idx % 2 === 0 ? 1 : 2;

    // `manualCorrectAnswer` records the TEAM'S choice (what the host tapped),
    // not the actual correct answer. The UI compares it against currentQ.correct.
    setManualCorrectAnswer(selectedAnswer);
    setShowingResult(true);

    // Recalculate individual player scores against the REAL correct answer
    // (guarded so a near-simultaneous timer-expiry + host tap can't double-score)
    if (scoresCalcIndexRef.current !== idx) {
      scoresCalcIndexRef.current = idx;
      const snap = new Map(answersRef.current);
      const teamFilter = isGroupTurnMode ? activeTurnTeamNow : undefined;
      setPlayers(prev => calcScores(currentQ, snap, prev, teamFilter));
    }

    // In group-turn mode: award +1 to the active team ONLY if their choice
    // actually matches the question's correct answer.
    if (isGroupTurnMode && teamWinAwardedRef.current !== idx) {
      teamWinAwardedRef.current = idx;
      if (selectedAnswer === currentQ.correct) {
        setGroupTurnTeamWins(prev => ({
          ...prev,
          [activeTurnTeamNow]: prev[activeTurnTeamNow] + 1,
        }));
      }
    }
  }, []);

  const revealAndGoToTeamScore = useCallback(() => {
    const idx = currentIndexRef.current;
    const currentQ = activeQuestionsRef.current[idx];
    if (!currentQ) return;
    if (scoresCalcIndexRef.current !== idx) {
      scoresCalcIndexRef.current = idx;
      const snap = new Map(answersRef.current);
      const teamFilter = settingsRef.current.gameMode === 'group-turn'
        ? ((idx % 2 === 0 ? 1 : 2) as 1 | 2)
        : undefined;
      setPlayers(prev => calcScores(currentQ, snap, prev, teamFilter));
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
    setManualCorrectAnswer(null);
    setQuestionStartTime(Date.now());
    setScreen('question');
    answeredThisQuestionRef.current = new Set();
  }, []);

  const simulateFakeAnswer = useCallback(() => {
    const randomName = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)] + '_' + Math.floor(Math.random() * 99);
    const options: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    const randomAnswer = options[Math.floor(Math.random() * 4)];
    submitAnswer({ playerName: randomName, answer: randomAnswer, timestamp: Date.now() });
  }, [submitAnswer]);

  const simulateFakeJoin = useCallback(() => {
    const randomName = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)] + '_' + Math.floor(Math.random() * 99);
    const team: 1 | 2 = Math.random() < 0.5 ? 1 : 2;
    joinTeam(randomName, team);
  }, [joinTeam]);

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
    setManualCorrectAnswer(null);
    setGroupTurnTeamWins({ 1: 0, 2: 0 });
    setActiveQuestions([]);
    setFloatingAnswers([]);
    teamCounterRef.current = { 1: 0, 2: 0 };
    scoresCalcIndexRef.current = -1;
    teamWinAwardedRef.current = -1;
    answeredThisQuestionRef.current = new Set();
  }, []);

  // Returns ALL players sorted by score (no slice — let the UI decide display limits)
  const getLeaderboard = useCallback(() => {
    return Array.from(players.values())
      .sort((a, b) => b.score - a.score);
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
    activeTurnTeam,
    activeQuestions,
    questions,
    questionBanks,
    activeBankIds,
    players,
    answers,
    questionStartTime,
    showingResult,
    manualCorrectAnswer,
    groupTurnTeamWins,
    floatingAnswers,
    settings, setSettings,
    startGame,
    beginQuestions,
    joinTeam,
    submitAnswer,
    revealAnswer,
    revealWithManualAnswer,
    revealAndGoToTeamScore,
    nextQuestion,
    simulateFakeAnswer,
    simulateFakeJoin,
    simulateMultipleFakeAnswers,
    resetGame,
    getLeaderboard,
    getTeamScores,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addBank,
    renameBank,
    deleteBank,
    deleteAllBanks,
    duplicateBank: (bankId: string) => duplicateBank(bankId, questionBanks),
    toggleActiveBank,
  };
}
