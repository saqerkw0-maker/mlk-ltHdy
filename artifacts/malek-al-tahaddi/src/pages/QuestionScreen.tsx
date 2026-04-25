import { useState, useEffect, useRef } from 'react';
import { Users, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import type { Question, Player, GameSettings } from '../types';
import { useSound } from '../hooks/useSound';

interface Props {
  question: Question;
  questionIndex: number;
  totalQuestions: number;
  players: Map<string, Player>;
  answers: Map<string, { answer: string; answeredAt: number }>;
  showingResult: boolean;
  questionStartTime: number;
  settings: GameSettings;
  floatingAnswers: { id: string; name: string; answer: string; team: 1 | 2 }[];
  onReveal: () => void;
  onGoToTeamScore: () => void;
  onSimulateFake: () => void;
  onSimulateMultiple: () => void;
  onSubmitAnswer: (playerName: string, answer: 'A' | 'B' | 'C' | 'D') => void;
}

const LOCAL_PLAYER_NAME = 'أنا (المضيف)';

const OPTION_COLORS = {
  A: { badge: 'bg-blue-600/30 text-blue-300', base: 'border-blue-600/30 bg-blue-600/10', letter: 'bg-blue-600/20 text-blue-300' },
  B: { badge: 'bg-purple-600/30 text-purple-300', base: 'border-purple-600/30 bg-purple-600/10', letter: 'bg-purple-600/20 text-purple-300' },
  C: { badge: 'bg-emerald-600/30 text-emerald-300', base: 'border-emerald-600/30 bg-emerald-600/10', letter: 'bg-emerald-600/20 text-emerald-300' },
  D: { badge: 'bg-orange-500/30 text-orange-300', base: 'border-orange-500/30 bg-orange-500/10', letter: 'bg-orange-500/20 text-orange-300' },
} as const;

export function QuestionScreen({
  question, questionIndex, totalQuestions, players, answers,
  showingResult, questionStartTime, settings, floatingAnswers,
  onReveal, onGoToTeamScore, onSimulateFake, onSimulateMultiple, onSubmitAnswer,
}: Props) {
  const { play } = useSound(settings.soundEnabled);
  const [timeLeft, setTimeLeft] = useState(settings.questionDuration);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRevealedRef = useRef(false);
  const lastTickRef = useRef(-1);
  const soundPlayedRef = useRef(false);

  // What the host (local player) picked
  const [localAnswered, setLocalAnswered] = useState<'A' | 'B' | 'C' | 'D' | null>(null);

  const showResult = localAnswered !== null || showingResult;
  const isLast = questionIndex + 1 >= totalQuestions;

  // Reset on new question
  useEffect(() => {
    setTimeLeft(settings.questionDuration);
    hasRevealedRef.current = false;
    lastTickRef.current = -1;
    soundPlayedRef.current = false;
    setLocalAnswered(null);
    play('start');
  }, [question.id, settings.questionDuration]);

  // Timer — stops when result visible
  useEffect(() => {
    if (showResult) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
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
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [showResult, questionStartTime, settings.questionDuration, onReveal, play]);

  function handleSelectAnswer(key: 'A' | 'B' | 'C' | 'D') {
    if (localAnswered !== null || showingResult) return;
    setLocalAnswered(key);
    onSubmitAnswer(LOCAL_PLAYER_NAME, key);
    // Play result sound
    if (!soundPlayedRef.current) {
      soundPlayedRef.current = true;
      if (key === question.correct) play('correct');
      else play('wrong');
    }
  }

  // Count answers per option
  const answerCount = { A: 0, B: 0, C: 0, D: 0 };
  answers.forEach(a => {
    const k = a.answer as 'A' | 'B' | 'C' | 'D';
    if (answerCount[k] !== undefined) answerCount[k]++;
  });

  // Team scores for header
  let t1Score = 0, t2Score = 0;
  players.forEach(p => {
    if (p.team === 1) t1Score += p.score;
    else if (p.team === 2) t2Score += p.score;
  });

  const totalAnswers = answers.size;
  const isDanger = timeLeft <= 5;

  function getOptionStyle(key: 'A' | 'B' | 'C' | 'D') {
    if (showResult) {
      if (key === question.correct)
        return 'border-2 border-emerald-400 bg-emerald-500/15 rounded-2xl p-4 transition-all';
      if (key === localAnswered && key !== question.correct)
        return 'border-2 border-red-500 bg-red-500/15 rounded-2xl p-4 transition-all opacity-80';
      return 'border-2 border-border/30 bg-card/30 rounded-2xl p-4 transition-all opacity-40';
    }
    const c = OPTION_COLORS[key];
    return `border-2 ${c.base} rounded-2xl p-4 transition-all duration-150 active:scale-[0.98] cursor-pointer hover:brightness-110`;
  }

  function getLetterStyle(key: 'A' | 'B' | 'C' | 'D') {
    if (showResult && key === question.correct)
      return 'w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl font-black text-lg bg-emerald-500 text-white';
    if (showResult && key === localAnswered && key !== question.correct)
      return 'w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl font-black text-lg bg-red-500 text-white';
    return `w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl font-black text-lg ${OPTION_COLORS[key].letter}`;
  }

  const hostIsCorrect = localAnswered !== null && localAnswered === question.correct;
  const hostIsWrong = localAnswered !== null && localAnswered !== question.correct;

  return (
    <div className="min-h-screen bg-electric flex flex-col relative overflow-hidden">
      <div className="w-full max-w-md mx-auto flex flex-col gap-3 p-4 pb-6 relative z-10">

        {/* Header */}
        <div className="flex items-center justify-between pt-2 gap-2">
          {/* Logo */}
          {settings.logoVisible && settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="logo"
              className="w-10 h-10 rounded-xl object-contain bg-card border border-border flex-shrink-0"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ) : (
            <div className="w-10 h-10 flex-shrink-0" />
          )}

          {/* Team scores */}
          <div className="flex-1 flex items-center justify-center gap-2">
            <div className="flex items-center gap-1.5 bg-blue-600/20 border border-blue-500/30 rounded-xl px-2.5 py-1">
              <span className="text-blue-300 font-black text-sm">{t1Score}</span>
              <span className="text-blue-200 text-xs font-bold truncate max-w-[60px]">{settings.team1Name}</span>
            </div>
            <span className="text-muted-foreground font-black text-xs">vs</span>
            <div className="flex items-center gap-1.5 bg-purple-600/20 border border-purple-500/30 rounded-xl px-2.5 py-1">
              <span className="text-purple-200 text-xs font-bold truncate max-w-[60px]">{settings.team2Name}</span>
              <span className="text-purple-300 font-black text-sm">{t2Score}</span>
            </div>
          </div>

          {/* Timer */}
          <div className={`text-3xl font-black min-w-[3rem] text-left ${isDanger && !showResult ? 'timer-danger' : 'text-white'}`}>
            {showResult ? '–' : timeLeft}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 bg-card rounded-full overflow-hidden border border-border">
          <div
            className={`h-full rounded-full transition-all ${isDanger && !showResult ? 'progress-bar-danger' : 'progress-bar-fill'}`}
            style={{ width: showResult ? '0%' : `${Math.max(0, (timeLeft / settings.questionDuration) * 100)}%` }}
          />
        </div>

        {/* Question number */}
        <div className="flex items-center justify-between text-xs text-muted-foreground font-bold px-1">
          <span>{totalAnswers} إجابة</span>
          <span>السؤال {questionIndex + 1} / {totalQuestions}</span>
        </div>

        {/* Question image */}
        {question.imageUrl && (
          <div className="rounded-2xl overflow-hidden border border-border bg-card">
            <img
              src={question.imageUrl}
              alt="question"
              className="w-full max-h-48 object-contain"
              onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = 'none'; }}
            />
          </div>
        )}

        {/* Question card */}
        <div className="card-glow rounded-2xl p-5 min-h-[90px] flex items-center justify-center">
          <p className="text-white text-xl font-black text-center leading-relaxed">{question.text}</p>
        </div>

        {/* Result banner */}
        {showResult && localAnswered !== null && (
          <div className={`rounded-2xl p-4 flex items-center gap-3 border-2 ${
            hostIsCorrect
              ? 'bg-emerald-500/15 border-emerald-500/50'
              : 'bg-red-500/15 border-red-500/50'
          }`}>
            {hostIsCorrect
              ? <CheckCircle className="w-7 h-7 text-emerald-400 flex-shrink-0" />
              : <XCircle className="w-7 h-7 text-red-400 flex-shrink-0" />
            }
            <div className="flex-1 min-w-0">
              {hostIsCorrect ? (
                <p className="text-emerald-300 font-black text-base">إجابة صحيحة! +1 نقطة</p>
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

        {/* Options */}
        <div className="grid grid-cols-1 gap-2.5">
          {(['A', 'B', 'C', 'D'] as const).map(key => (
            <button
              key={key}
              onClick={() => handleSelectAnswer(key)}
              disabled={showResult}
              data-testid={`option-btn-${key}`}
              className={`w-full text-right ${getOptionStyle(key)}`}
            >
              <div className="flex items-center gap-3">
                <span className={getLetterStyle(key)}>{key}</span>
                <span className="text-white font-bold text-base flex-1 leading-tight">{question.options[key]}</span>
                {showResult && (
                  <span className="text-muted-foreground text-sm font-bold flex-shrink-0">{answerCount[key]}</span>
                )}
                {showResult && key === question.correct && (
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                )}
                {showResult && key === localAnswered && key !== question.correct && (
                  <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Host controls (before answer) */}
        {!showResult && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={onSimulateFake}
              className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 transition-all active:scale-95"
            >
              إجابة وهمية
            </button>
            <button
              onClick={onSimulateMultiple}
              className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 transition-all active:scale-95"
            >
              إجابات متعددة
            </button>
            <button
              onClick={onReveal}
              className="py-3 rounded-xl bg-blue-600/20 border border-blue-500/50 text-blue-300 text-xs font-bold hover:bg-blue-600/30 transition-all active:scale-95"
            >
              كشف الإجابة
            </button>
          </div>
        )}

        {/* Next button (shown after result) */}
        {showResult && (
          <div className="flex flex-col gap-3 mt-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onSimulateFake}
                className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold active:scale-95"
              >
                إجابة وهمية
              </button>
              <button
                onClick={onSimulateMultiple}
                className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold active:scale-95"
              >
                إجابات متعددة
              </button>
            </div>
            <button
              onClick={onGoToTeamScore}
              data-testid="button-go-to-team-score"
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-xl font-black flex items-center justify-center gap-3 active:scale-[0.97] transition-transform shadow-lg pulse-blue"
            >
              <ArrowLeft className="w-6 h-6" />
              {isLast ? 'عرض نتيجة الفريقين' : 'التالي — نتيجة الفريقين'}
            </button>
          </div>
        )}
      </div>

      {/* Floating answers feed */}
      <div className="fixed bottom-6 left-4 flex flex-col gap-1.5 pointer-events-none z-20" style={{ direction: 'ltr' }}>
        {floatingAnswers.slice(-5).map(fa => (
          <div
            key={fa.id}
            className={`float-up-anim flex items-center gap-2 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-lg ${
              fa.team === 1 ? 'bg-blue-600/90' : 'bg-purple-600/90'
            }`}
          >
            <span className="max-w-[100px] truncate">{fa.name}</span>
            <span className="bg-white text-gray-800 rounded-md px-1.5 font-black">{fa.answer}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
