import { useState, useEffect, useRef } from 'react';
import { CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import type { Question, Player, GameSettings } from '../types';
import { useSound } from '../hooks/useSound';
import { announcePhrase } from '../utils/arabicSpeech';

interface Props {
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  players: Map<string, Player>;
  answers: Map<string, { answer: string; answeredAt: number }>;
  showingResult: boolean;
  manualCorrectAnswer: string | null;
  groupTurnTeamWins: { 1: number; 2: number };
  questionStartTime: number;
  settings: GameSettings;
  floatingAnswers: { id: string; name: string; answer: string; team: 1 | 2 }[];
  activeTurnTeam: 1 | 2;
  onReveal: () => void;
  onNextDirect: () => void;
  onAdminSelectAnswer: (answer: string) => void;
  onSimulateFake: () => void;
  onSimulateMultiple: () => void;
  onSubmitAnswer: (playerName: string, answer: 'A' | 'B' | 'C' | 'D') => void;
}

const LOCAL_PLAYER_NAME = 'أنا (المضيف)';

const OPTION_COLORS = {
  A: { base: 'border-blue-600/30 bg-blue-600/10', letter: 'bg-blue-600/20 text-blue-300' },
  B: { base: 'border-purple-600/30 bg-purple-600/10', letter: 'bg-purple-600/20 text-purple-300' },
  C: { base: 'border-emerald-600/30 bg-emerald-600/10', letter: 'bg-emerald-600/20 text-emerald-300' },
  D: { base: 'border-orange-500/30 bg-orange-500/10', letter: 'bg-orange-500/20 text-orange-300' },
} as const;

export function QuestionScreen({
  question, questionIndex, totalQuestions, players, answers,
  showingResult, manualCorrectAnswer, groupTurnTeamWins, questionStartTime, settings, floatingAnswers, activeTurnTeam,
  onReveal, onNextDirect, onAdminSelectAnswer, onSimulateFake, onSimulateMultiple, onSubmitAnswer,
}: Props) {
  const { play } = useSound(settings);
  const [timeLeft, setTimeLeft] = useState(settings.questionDuration);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRevealedRef = useRef(false);
  const lastTickRef = useRef(-1);
  const soundPlayedRef = useRef(false);

  const [localAnswered, setLocalAnswered] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const isGroupTurn = settings.gameMode === 'group-turn';
  const showResult = localAnswered !== null || showingResult;
  const isLast = questionIndex + 1 >= totalQuestions;
  const isFollowers = settings.gameMode === 'followers';

  // The actual correct answer is ALWAYS question.correct.
  // In group-turn mode, `manualCorrectAnswer` is the TEAM'S selection
  // (what the host tapped on their behalf), which may be wrong.
  const effectiveCorrect = question.correct;
  const teamSelection = isGroupTurn ? (manualCorrectAnswer as 'A' | 'B' | 'C' | 'D' | null) : null;
  const teamWasCorrect = teamSelection !== null && teamSelection === question.correct;

  useEffect(() => {
    setTimeLeft(settings.questionDuration);
    hasRevealedRef.current = false;
    lastTickRef.current = -1;
    soundPlayedRef.current = false;
    setLocalAnswered(null);
    play('roundStart');
  }, [question.id, settings.questionDuration]);

  const speechFiredRef = useRef(false);
  useEffect(() => {
    if (!showResult) { speechFiredRef.current = false; return; }
    if (speechFiredRef.current) return;
    speechFiredRef.current = true;
    if (!settings.soundEnabled || !settings.speechEnabled) return;
    let correct = 0, total = 0;
    answers.forEach(a => { total++; if (a.answer === effectiveCorrect) correct++; });
    const event = total === 0
      ? 'timeUp'
      : correct / total >= 0.5 ? 'correct' : 'timeUp';
    setTimeout(() =>
      announcePhrase(event, settings.voiceStyle ?? 'gulf-energetic', settings.soundVolume ?? 0.72)
    , 400);
  }, [showResult, effectiveCorrect]);

  useEffect(() => {
    if (showResult) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - questionStartTime) / 1000;
      const remaining = Math.max(0, settings.questionDuration - elapsed);
      const rounded = Math.ceil(remaining);
      setTimeLeft(rounded);
      if (rounded <= 5 && rounded > 0 && rounded !== lastTickRef.current) {
        play('countdown');
        lastTickRef.current = rounded;
      }
      if (remaining <= 0 && !hasRevealedRef.current) {
        hasRevealedRef.current = true;
        onReveal();
      }
    }, 100);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [showResult, questionStartTime, settings.questionDuration, onReveal, play]);

  function handleOptionClick(key: 'A' | 'B' | 'C' | 'D') {
    if (showResult) return;
    if (isGroupTurn) {
      onAdminSelectAnswer(key);
    } else {
      if (localAnswered !== null) return;
      setLocalAnswered(key);
      onSubmitAnswer(LOCAL_PLAYER_NAME, key);
      if (!soundPlayedRef.current) {
        soundPlayedRef.current = true;
        play(key === question.correct ? 'correct' : 'wrong');
      }
    }
  }

  const answerCount = { A: 0, B: 0, C: 0, D: 0 };
  answers.forEach(a => {
    const k = a.answer as 'A' | 'B' | 'C' | 'D';
    if (answerCount[k] !== undefined) answerCount[k]++;
  });

  let t1Score = 0, t2Score = 0;
  if (isGroupTurn) {
    t1Score = groupTurnTeamWins[1];
    t2Score = groupTurnTeamWins[2];
  } else {
    players.forEach(p => {
      if (p.team === 1) t1Score += p.score;
      else if (p.team === 2) t2Score += p.score;
    });
  }

  const liveLeaderboard = Array.from(players.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const totalAnswers = answers.size;
  const isDanger = timeLeft <= 5;
  const hostIsCorrect = localAnswered !== null && localAnswered === question.correct;

  function getOptionStyle(key: 'A' | 'B' | 'C' | 'D') {
    if (showResult) {
      if (key === effectiveCorrect) return 'border-2 border-emerald-400 bg-emerald-500/15 rounded-xl p-3';
      if (!isGroupTurn && key === localAnswered && key !== effectiveCorrect)
        return 'border-2 border-red-500 bg-red-500/10 rounded-xl p-3 opacity-80';
      if (isGroupTurn && key === teamSelection && key !== effectiveCorrect)
        return 'border-2 border-red-500 bg-red-500/10 rounded-xl p-3 opacity-80';
      return 'border-2 border-border/20 bg-card/20 rounded-xl p-3 opacity-35';
    }
    if (isGroupTurn) {
      return `border-2 ${OPTION_COLORS[key].base} rounded-xl p-3 active:scale-[0.98] cursor-pointer hover:brightness-125 transition-all`;
    }
    return `border-2 ${OPTION_COLORS[key].base} rounded-xl p-3 active:scale-[0.98] cursor-pointer hover:brightness-110 transition-all`;
  }

  function getLetterStyle(key: 'A' | 'B' | 'C' | 'D') {
    if (showResult && key === effectiveCorrect)
      return 'w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg font-black text-sm bg-emerald-500 text-white';
    if (!isGroupTurn && showResult && key === localAnswered && key !== effectiveCorrect)
      return 'w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg font-black text-sm bg-red-500 text-white';
    if (isGroupTurn && showResult && key === teamSelection && key !== effectiveCorrect)
      return 'w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg font-black text-sm bg-red-500 text-white';
    return `w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg font-black text-sm ${OPTION_COLORS[key].letter}`;
  }

  const turnTeamName = activeTurnTeam === 1 ? settings.team1Name : settings.team2Name;
  const nextBtnText = isFollowers
    ? (isLast ? 'عرض النتائج النهائية' : 'إظهار نتيجة اللاعبين')
    : (isLast ? 'عرض النتائج النهائية' : 'السؤال التالي');

  /* ── Shared scoreboard block ── */
  const ScoreboardBlock = () => isFollowers ? (
    <div className="card-glow rounded-2xl p-3 flex flex-col gap-1.5">
      <p className="text-muted-foreground text-xs font-bold mb-0.5">صدارة مباشرة</p>
      {liveLeaderboard.length === 0 ? (
        <p className="text-muted-foreground/50 text-xs text-center py-1">في انتظار المشاركين...</p>
      ) : (
        liveLeaderboard.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs flex-shrink-0 ${
              i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
              i === 1 ? 'bg-gray-400/15 text-gray-400' :
              'bg-card text-muted-foreground'
            }`}>{i + 1}</span>
            <span className="flex-1 text-white font-bold text-sm truncate">{p.name}</span>
            <span className="text-yellow-400 font-black text-sm">{p.score}</span>
          </div>
        ))
      )}
    </div>
  ) : (
    <div className="grid grid-cols-2 gap-2">
      <div className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-1 ${
        t1Score > t2Score ? 'border-blue-400 bg-blue-600/30 shadow-lg shadow-blue-500/20' : 'border-blue-500/40 bg-blue-600/15'
      }`}>
        <div className="flex items-center gap-1 w-full justify-center">
          {t1Score > t2Score && <span className="text-yellow-400 text-sm leading-none flex-shrink-0">👑</span>}
          <p className="text-blue-100 font-black text-sm leading-tight truncate">{settings.team1Name}</p>
        </div>
        <div className="flex items-baseline gap-1">
          <p className="text-white font-black text-4xl leading-none">{t1Score}</p>
          <p className="text-blue-300/60 text-xs font-bold">نقطة</p>
        </div>
      </div>
      <div className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-1 ${
        t2Score > t1Score ? 'border-purple-400 bg-purple-600/30 shadow-lg shadow-purple-500/20' : 'border-purple-500/40 bg-purple-600/15'
      }`}>
        <div className="flex items-center gap-1 w-full justify-center">
          {t2Score > t1Score && <span className="text-yellow-400 text-sm leading-none flex-shrink-0">👑</span>}
          <p className="text-purple-100 font-black text-sm leading-tight truncate">{settings.team2Name}</p>
        </div>
        <div className="flex items-baseline gap-1">
          <p className="text-white font-black text-4xl leading-none">{t2Score}</p>
          <p className="text-purple-300/60 text-xs font-bold">نقطة</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-electric flex flex-col relative overflow-hidden">

      {/* ── Desktop: 2-column; Mobile: single column ── */}
      <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row gap-4 md:gap-6 p-4 md:p-6 relative z-10 md:items-start">

        {/* ── MAIN COLUMN ── */}
        <div className="flex-1 flex flex-col gap-3">

          {/* Row 1: Logo + Counter + Timer */}
          <div className="flex items-center justify-between pt-2">
            {settings.logoVisible && settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt="logo"
                className="w-12 h-12 rounded-xl object-contain bg-card/50 border border-border/50 flex-shrink-0"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            ) : (
              <div className="w-12 flex-shrink-0" />
            )}
            <span className="text-muted-foreground text-sm font-bold">
              {questionIndex + 1} / {totalQuestions}
            </span>
            <div className={`text-4xl font-black min-w-[3.5rem] text-left leading-none ${
              isDanger && !showResult ? 'timer-danger' : 'text-white'
            }`}>
              {showResult ? '✓' : timeLeft}
            </div>
          </div>

          {/* Group-turn banner */}
          {isGroupTurn && (
            <div className={`w-full rounded-2xl px-4 py-2.5 flex items-center justify-center gap-3 border-2 ${
              activeTurnTeam === 1
                ? 'bg-blue-600/20 border-blue-400/70 text-blue-200'
                : 'bg-red-600/20 border-red-400/70 text-red-200'
            }`}>
              <span className="text-xl">{activeTurnTeam === 1 ? '🔵' : '🔴'}</span>
              <span className="font-black text-sm">
                {showResult ? 'نتيجة ' : 'سؤال '}
                <span className="text-white">{turnTeamName}</span>
              </span>
              <span className="text-xl">{activeTurnTeam === 1 ? '🔵' : '🔴'}</span>
            </div>
          )}

          {/* Scoreboard — mobile only (hidden on desktop, shown in sidebar) */}
          <div className="md:hidden">
            <ScoreboardBlock />
          </div>

          {/* Timer bar */}
          <div className="flex flex-col gap-1">
            <div className="w-full h-2.5 bg-card rounded-full overflow-hidden border border-border">
              <div
                className={`h-full rounded-full transition-all ${isDanger && !showResult ? 'progress-bar-danger' : 'progress-bar-fill'}`}
                style={{ width: showResult ? '0%' : `${Math.max(0, (timeLeft / settings.questionDuration) * 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground/70 font-bold px-0.5">
              <span>{totalAnswers} إجابة</span>
              {isGroupTurn && !showResult && (
                <span className="text-yellow-400/80">اضغط على الإجابة الصحيحة</span>
              )}
            </div>
          </div>

          {/* Question image */}
          {question.imageUrl && (
            <div className="rounded-2xl overflow-hidden border-2 border-white/10 bg-black/30 shadow-lg">
              <img src={question.imageUrl} alt="question" className="w-full max-h-72 object-contain"
                onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }} />
            </div>
          )}

          {/* Question text */}
          <div className="card-glow rounded-2xl p-5 min-h-[90px] flex items-center justify-center">
            <p className="text-white text-xl font-black text-center leading-relaxed">{question.text}</p>
          </div>

          {/* Result banner — non-group-turn */}
          {showResult && !isGroupTurn && localAnswered !== null && (
            <div className={`rounded-2xl p-4 flex items-center gap-3 border-2 ${
              hostIsCorrect ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-red-500/15 border-red-500/50'
            }`}>
              {hostIsCorrect
                ? <CheckCircle className="w-7 h-7 text-emerald-400 flex-shrink-0" />
                : <XCircle className="w-7 h-7 text-red-400 flex-shrink-0" />
              }
              <div className="flex-1 min-w-0">
                {hostIsCorrect ? (
                  <p className="text-emerald-300 font-black text-base">إجابة صحيحة! +1 نقطة 🎉</p>
                ) : (
                  <>
                    <p className="text-red-300 font-black text-base">إجابة خاطئة!</p>
                    <p className="text-white text-sm font-bold mt-0.5">
                      الصواب: <span className="text-emerald-300">{question.correct} — {question.options[question.correct]}</span>
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Group-turn result banner */}
          {showResult && isGroupTurn && teamSelection && (
            <div className={`rounded-2xl p-4 flex items-center gap-3 border-2 ${
              teamWasCorrect ? 'bg-emerald-500/15 border-emerald-500/50' : 'bg-red-500/15 border-red-500/50'
            }`}>
              {teamWasCorrect
                ? <CheckCircle className="w-7 h-7 text-emerald-400 flex-shrink-0" />
                : <XCircle className="w-7 h-7 text-red-400 flex-shrink-0" />
              }
              <div className="flex-1 min-w-0">
                {teamWasCorrect ? (
                  <p className="text-emerald-300 font-black text-base">
                    إجابة صحيحة! +1 لـ <span className="text-white">{turnTeamName}</span>
                  </p>
                ) : (
                  <>
                    <p className="text-red-300 font-black text-base">إجابة خاطئة!</p>
                    <p className="text-white text-sm font-bold mt-0.5">
                      الصواب: <span className="text-emerald-300">{question.correct} — {question.options[question.correct]}</span>
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Options — 2×2 grid */}
          <div className="grid grid-cols-2 gap-2">
            {(['A', 'B', 'C', 'D'] as const).map(key => (
              <button key={key} onClick={() => handleOptionClick(key)}
                disabled={showResult && !isGroupTurn}
                className={`w-full text-right ${getOptionStyle(key)}`}>
                <div className="flex items-center gap-2">
                  <span className={getLetterStyle(key)}>{key}</span>
                  <span className="flex-1 text-white font-bold text-sm leading-tight">{question.options[key]}</span>
                  {showResult && key === effectiveCorrect && <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                  {showResult && !isGroupTurn && key === localAnswered && key !== effectiveCorrect && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                  {showResult && isGroupTurn && key === teamSelection && key !== effectiveCorrect && <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                  {showResult && <span className="text-muted-foreground text-xs font-bold flex-shrink-0">{answerCount[key]}</span>}
                </div>
              </button>
            ))}
          </div>

          {/* Controls before reveal */}
          {!showResult && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onSimulateFake} className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 active:scale-95">إجابة وهمية</button>
              <button onClick={onSimulateMultiple} className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 active:scale-95">إجابات متعددة</button>
            </div>
          )}

          {/* Controls after reveal */}
          {showResult && (
            <div className="flex flex-col gap-2 mt-1">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={onSimulateFake} className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold active:scale-95">إجابة وهمية</button>
                <button onClick={onSimulateMultiple} className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold active:scale-95">إجابات متعددة</button>
              </div>
              <button
                onClick={onNextDirect}
                data-testid="button-next-question"
                className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-xl font-black flex items-center justify-center gap-3 active:scale-[0.97] shadow-lg pulse-blue"
              >
                <ArrowLeft className="w-6 h-6" />
                {nextBtnText}
              </button>
            </div>
          )}
        </div>

        {/* ── DESKTOP SIDEBAR ── */}
        <div className="hidden md:flex md:flex-col gap-4 w-72 xl:w-80 self-start sticky top-6">

          {/* Scoreboard */}
          <ScoreboardBlock />

          {/* Answer stats */}
          {showResult && (
            <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
              <p className="text-muted-foreground text-xs font-bold mb-1">توزيع الإجابات</p>
              {(['A', 'B', 'C', 'D'] as const).map(key => {
                const pct = totalAnswers > 0 ? Math.round((answerCount[key] / totalAnswers) * 100) : 0;
                return (
                  <div key={key} className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs flex-shrink-0 ${OPTION_COLORS[key].letter}`}>{key}</span>
                    <div className="flex-1 h-2 bg-card rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${key === effectiveCorrect ? 'bg-emerald-400' : 'bg-muted-foreground/30'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-muted-foreground w-8 text-left">{answerCount[key]}</span>
                  </div>
                );
              })}
              <p className="text-muted-foreground/60 text-xs text-center mt-1">{totalAnswers} إجابة</p>
            </div>
          )}

          {/* Live answers feed — desktop sidebar */}
          {floatingAnswers.length > 0 && (
            <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
              <p className="text-muted-foreground text-xs font-bold mb-1">آخر الإجابات</p>
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto" style={{ direction: 'ltr' }}>
                {floatingAnswers.slice(-8).reverse().map(fa => (
                  <div key={fa.id}
                    className={`flex items-center gap-2 text-white text-sm font-bold px-3 py-1.5 rounded-full ${
                      isFollowers ? 'bg-emerald-600/30' : fa.team === 1 ? 'bg-blue-600/30' : 'bg-purple-600/30'
                    }`}>
                    <span className="flex-1 truncate text-right">{fa.name}</span>
                    <span className="bg-white/20 rounded-md px-1.5 font-black flex-shrink-0">{fa.answer}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating answers feed — mobile only (fixed position) */}
      <div className="md:hidden fixed bottom-6 left-4 flex flex-col gap-1.5 pointer-events-none z-20" style={{ direction: 'ltr' }}>
        {floatingAnswers.slice(-5).map(fa => (
          <div key={fa.id}
            className={`float-up-anim flex items-center gap-2 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-lg ${
              isFollowers ? 'bg-emerald-600/90' : fa.team === 1 ? 'bg-blue-600/90' : 'bg-purple-600/90'
            }`}>
            <span className="max-w-[100px] truncate">{fa.name}</span>
            <span className="bg-white text-gray-800 rounded-md px-1.5 font-black">{fa.answer}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
