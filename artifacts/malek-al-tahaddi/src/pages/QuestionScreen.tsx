import { useState, useEffect, useRef } from 'react';
import { Zap, Users, CheckCircle, AlertCircle } from 'lucide-react';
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
  floatingAnswers: { id: string; name: string; answer: string }[];
  onReveal: () => void;
  onNext: () => void;
  onSimulateFake: () => void;
  onSimulateMultiple: () => void;
  onSubmitAnswer: (playerName: string, answer: 'A' | 'B' | 'C' | 'D') => void;
}

const LOCAL_PLAYER_NAME = 'أنا (المضيف)';
const LOCAL_PLAYER_ID = 'local_host_player';

const OPTION_COLORS = {
  A: {
    badge: 'bg-blue-600/30 text-blue-300',
    border: 'border-blue-600/30 bg-blue-600/10',
    hover: 'hover:border-blue-500 hover:bg-blue-600/20 active:scale-[0.98]',
    selected: 'border-blue-500 bg-blue-600/25 ring-2 ring-blue-500/40',
    confirm: 'bg-blue-600 text-white',
  },
  B: {
    badge: 'bg-purple-600/30 text-purple-300',
    border: 'border-purple-600/30 bg-purple-600/10',
    hover: 'hover:border-purple-500 hover:bg-purple-600/20 active:scale-[0.98]',
    selected: 'border-purple-500 bg-purple-600/25 ring-2 ring-purple-500/40',
    confirm: 'bg-purple-600 text-white',
  },
  C: {
    badge: 'bg-emerald-600/30 text-emerald-300',
    border: 'border-emerald-600/30 bg-emerald-600/10',
    hover: 'hover:border-emerald-500 hover:bg-emerald-600/20 active:scale-[0.98]',
    selected: 'border-emerald-500 bg-emerald-600/25 ring-2 ring-emerald-500/40',
    confirm: 'bg-emerald-600 text-white',
  },
  D: {
    badge: 'bg-orange-500/30 text-orange-300',
    border: 'border-orange-500/30 bg-orange-500/10',
    hover: 'hover:border-orange-400 hover:bg-orange-500/20 active:scale-[0.98]',
    selected: 'border-orange-400 bg-orange-500/25 ring-2 ring-orange-400/40',
    confirm: 'bg-orange-500 text-white',
  },
} as const;

export function QuestionScreen({
  question, questionIndex, totalQuestions, players, answers,
  showingResult, questionStartTime, settings, floatingAnswers,
  onReveal, onNext, onSimulateFake, onSimulateMultiple, onSubmitAnswer,
}: Props) {
  const { play } = useSound(settings.soundEnabled);
  const [timeLeft, setTimeLeft] = useState(settings.questionDuration);
  const [timerKey, setTimerKey] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRevealedRef = useRef(false);
  const lastTickRef = useRef(-1);

  const [pendingAnswer, setPendingAnswer] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [confirmedAnswer, setConfirmedAnswer] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);

  const localAnswered = confirmedAnswer !== null;

  useEffect(() => {
    setTimeLeft(settings.questionDuration);
    setTimerKey(k => k + 1);
    hasRevealedRef.current = false;
    lastTickRef.current = -1;
    setPendingAnswer(null);
    setConfirmedAnswer(null);
    setShowSuccessBanner(false);
    play('start');
  }, [question.id, settings.questionDuration]);

  useEffect(() => {
    if (showingResult) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - questionStartTime) / 1000;
      const remaining = Math.max(0, settings.questionDuration - elapsed);
      const roundedRemaining = Math.ceil(remaining);
      setTimeLeft(roundedRemaining);
      if (roundedRemaining <= 5 && roundedRemaining > 0 && roundedRemaining !== lastTickRef.current) {
        play('countdown');
        lastTickRef.current = roundedRemaining;
      }
      if (remaining <= 0 && !hasRevealedRef.current) {
        hasRevealedRef.current = true;
        onReveal();
      }
    }, 100);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [showingResult, questionStartTime, settings.questionDuration, onReveal, play]);

  useEffect(() => {
    if (showingResult && answers.size > 0) play('correct');
  }, [showingResult]);

  function handleOptionTap(key: 'A' | 'B' | 'C' | 'D') {
    if (localAnswered || showingResult) return;
    setPendingAnswer(key);
  }

  function handleConfirm() {
    if (!pendingAnswer) return;
    setConfirmedAnswer(pendingAnswer);
    onSubmitAnswer(LOCAL_PLAYER_NAME, pendingAnswer);
    setPendingAnswer(null);
    setShowSuccessBanner(true);
    setTimeout(() => setShowSuccessBanner(false), 3000);
  }

  function handleChange() {
    setPendingAnswer(null);
  }

  const totalAnswers = answers.size;
  const isDanger = timeLeft <= 5;

  const answerCountByOption = { A: 0, B: 0, C: 0, D: 0 };
  answers.forEach(a => {
    const k = a.answer as 'A' | 'B' | 'C' | 'D';
    if (answerCountByOption[k] !== undefined) answerCountByOption[k]++;
  });

  function getOptionClass(key: 'A' | 'B' | 'C' | 'D') {
    if (showingResult) {
      if (key === question.correct) return 'border-2 border-emerald-400 bg-emerald-400/20 rounded-2xl p-4 transition-all duration-200';
      return 'border-2 border-red-500/20 bg-red-500/5 rounded-2xl p-4 transition-all duration-200 opacity-50';
    }
    const c = OPTION_COLORS[key];
    if (confirmedAnswer === key) return `border-2 ${c.selected} rounded-2xl p-4 transition-all duration-200`;
    if (localAnswered) return `border-2 ${c.border} rounded-2xl p-4 transition-all duration-200 opacity-60`;
    return `border-2 ${c.border} ${c.hover} rounded-2xl p-4 transition-all duration-200 cursor-pointer`;
  }

  return (
    <div className="min-h-screen bg-electric flex flex-col relative overflow-hidden">
      <div className="w-full max-w-md mx-auto flex flex-col gap-4 p-4 pb-6 relative z-10">

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="text-blue-300 font-bold text-sm">{totalAnswers} إجابة</span>
          </div>
          <span className="text-muted-foreground text-sm font-bold">
            السؤال {questionIndex + 1} / {totalQuestions}
          </span>
          <div
            className={`text-3xl font-black min-w-[3rem] text-center ${isDanger ? 'timer-danger' : 'text-white'}`}
            key={timerKey + '-' + timeLeft}
          >
            {timeLeft}
          </div>
        </div>

        <div className="w-full h-3 bg-card rounded-full overflow-hidden border border-border">
          <div
            className={`h-full rounded-full ${isDanger ? 'progress-bar-danger' : 'progress-bar-fill'}`}
            style={{ width: `${Math.max(0, (timeLeft / settings.questionDuration) * 100)}%` }}
          />
        </div>

        <div className="card-glow rounded-2xl p-5 min-h-[110px] flex items-center justify-center">
          <p className="text-white text-xl font-black text-center leading-relaxed">{question.text}</p>
        </div>

        {showSuccessBanner && (
          <div className="flex items-center gap-3 bg-emerald-500/20 border-2 border-emerald-500/50 rounded-2xl px-4 py-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <div>
              <p className="text-emerald-300 font-black text-sm">تم اعتماد إجابتك!</p>
              <p className="text-emerald-400/70 text-xs">اختيارك: <span className="font-black">{confirmedAnswer}</span> — انتظر نهاية الوقت لمعرفة النتيجة</p>
            </div>
          </div>
        )}

        {!showingResult && localAnswered && !showSuccessBanner && (
          <div className="flex items-center gap-3 bg-blue-600/10 border border-blue-500/30 rounded-2xl px-4 py-3">
            <CheckCircle className="w-4 h-4 text-blue-400 flex-shrink-0" />
            <p className="text-blue-300 font-bold text-sm">
              إجابتك <span className="font-black text-white">{confirmedAnswer}</span> مسجّلة — انتظر انتهاء الوقت
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {(['A', 'B', 'C', 'D'] as const).map(key => (
            <button
              key={key}
              onClick={() => handleOptionTap(key)}
              disabled={localAnswered || showingResult}
              data-testid={`option-btn-${key}`}
              className={`w-full text-right ${getOptionClass(key)}`}
            >
              <div className="flex items-center gap-3">
                <span className={`w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-xl font-black text-lg ${
                  showingResult && key === question.correct ? 'bg-emerald-500 text-white' :
                  showingResult ? 'bg-card text-muted-foreground' :
                  confirmedAnswer === key ? OPTION_COLORS[key].confirm + ' shadow-lg' :
                  OPTION_COLORS[key].badge
                }`}>
                  {key}
                </span>
                <span className="text-white font-bold text-base flex-1">{question.options[key]}</span>
                {showingResult && (
                  <span className="text-muted-foreground text-sm font-bold">{answerCountByOption[key]}</span>
                )}
                {showingResult && key === question.correct && (
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                )}
                {!showingResult && confirmedAnswer === key && (
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                )}
              </div>
            </button>
          ))}
        </div>

        {!showingResult && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={onSimulateFake}
              data-testid="button-simulate-fake"
              className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 transition-all active:scale-95"
            >
              إجابة وهمية
            </button>
            <button
              onClick={onSimulateMultiple}
              data-testid="button-simulate-multiple"
              className="py-3 rounded-xl bg-card border border-border text-muted-foreground text-xs font-bold hover:border-blue-500/50 transition-all active:scale-95"
            >
              إجابات متعددة
            </button>
            <button
              onClick={onReveal}
              data-testid="button-reveal-answer"
              className="py-3 rounded-xl bg-blue-600/20 border border-blue-500/50 text-blue-300 text-xs font-bold hover:bg-blue-600/30 transition-all active:scale-95"
            >
              كشف الإجابة
            </button>
          </div>
        )}

        {showingResult && (
          <div className="flex flex-col gap-3">
            <div className="card-glow rounded-2xl p-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <span className="text-white font-bold">الإجابة الصحيحة</span>
                </div>
                <span className="text-yellow-400 font-black text-base">{question.correct}: {question.options[question.correct]}</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {(['A', 'B', 'C', 'D'] as const).map(k => (
                  <div key={k} className={`py-2 rounded-lg text-sm font-bold ${k === question.correct ? 'bg-emerald-500/20 text-emerald-300' : 'bg-card text-muted-foreground'}`}>
                    <div className="font-black text-lg">{answerCountByOption[k]}</div>
                    <div className="text-xs">{k}</div>
                  </div>
                ))}
              </div>
              {confirmedAnswer && (
                <div className={`mt-3 rounded-xl px-3 py-2 text-center text-sm font-bold ${
                  confirmedAnswer === question.correct
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-red-500/15 text-red-300 border border-red-500/30'
                }`}>
                  {confirmedAnswer === question.correct ? '✓ إجابتك صحيحة! +1 نقطة' : `✗ إجابتك (${confirmedAnswer}) كانت خاطئة`}
                </div>
              )}
            </div>
            <button
              onClick={onNext}
              data-testid="button-next-question"
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-lg font-black transition-all duration-200 active:scale-95"
            >
              {questionIndex + 1 >= totalQuestions ? 'عرض النتائج النهائية' : 'السؤال التالي'}
            </button>
          </div>
        )}
      </div>

      {/* Floating answers feed */}
      <div className="fixed bottom-24 left-4 flex flex-col gap-2 pointer-events-none z-20" style={{ direction: 'ltr' }}>
        {floatingAnswers.slice(-5).map((fa) => (
          <div key={fa.id} className="float-up-anim flex items-center gap-2 bg-blue-600/90 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-lg pointer-events-none">
            <span className="max-w-[120px] truncate">{fa.name}</span>
            <span className="bg-white text-blue-700 rounded-md px-1.5 font-black">{fa.answer}</span>
          </div>
        ))}
      </div>

      {/* CONFIRMATION BOTTOM SHEET */}
      {pendingAnswer && !showingResult && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            onClick={handleChange}
          />
          {/* Sheet — fixed to bottom, never goes off screen */}
          <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-4 pb-safe">
            <div
              className="w-full max-w-md bg-[hsl(220,18%,12%)] border-2 border-blue-500/40 rounded-t-3xl shadow-2xl p-6 flex flex-col gap-5 animate-in slide-in-from-bottom duration-300"
              style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
            >
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-10 h-1 rounded-full bg-border mb-1" />
                <AlertCircle className="w-8 h-8 text-yellow-400" />
                <h3 className="text-white text-xl font-black">هل تريد تأكيد الإجابة؟</h3>
                <p className="text-muted-foreground text-sm">بعد التأكيد لا يمكن التغيير</p>
              </div>

              {/* Selected option card */}
              <div className={`flex items-center gap-4 rounded-2xl border-2 p-4 ${OPTION_COLORS[pendingAnswer].selected}`}>
                <span className={`w-14 h-14 flex-shrink-0 flex items-center justify-center rounded-2xl font-black text-2xl ${OPTION_COLORS[pendingAnswer].confirm}`}>
                  {pendingAnswer}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-muted-foreground text-xs font-bold mb-0.5">اختيارك</p>
                  <p className="text-white font-black text-base leading-tight">{question.options[pendingAnswer]}</p>
                </div>
              </div>

              {/* Action buttons — large and clear */}
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleConfirm}
                  data-testid="button-confirm-answer"
                  className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-2 active:scale-[0.97] transition-transform shadow-lg"
                >
                  <CheckCircle className="w-6 h-6" />
                  تأكيد الإجابة
                </button>
                <button
                  onClick={handleChange}
                  data-testid="button-change-answer"
                  className="w-full py-4 rounded-2xl bg-card border-2 border-border hover:border-blue-500/50 text-muted-foreground text-lg font-black flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
                >
                  تغيير الإجابة
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
