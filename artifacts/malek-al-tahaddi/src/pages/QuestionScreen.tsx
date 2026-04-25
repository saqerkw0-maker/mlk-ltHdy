import { useState, useEffect, useCallback, useRef } from 'react';
import { Zap, Users, CheckCircle } from 'lucide-react';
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
}

export function QuestionScreen({
  question, questionIndex, totalQuestions, players, answers,
  showingResult, questionStartTime, settings, floatingAnswers,
  onReveal, onNext, onSimulateFake, onSimulateMultiple
}: Props) {
  const { play } = useSound(settings.soundEnabled);
  const [timeLeft, setTimeLeft] = useState(settings.questionDuration);
  const [timerKey, setTimerKey] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRevealedRef = useRef(false);
  const lastTickRef = useRef(-1);

  useEffect(() => {
    setTimeLeft(settings.questionDuration);
    setTimerKey(k => k + 1);
    hasRevealedRef.current = false;
    lastTickRef.current = -1;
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

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [showingResult, questionStartTime, settings.questionDuration, onReveal, play]);

  useEffect(() => {
    if (showingResult) {
      const correct = answers.get(question.correct.toLowerCase());
      if (correct || answers.size > 0) play('correct');
    }
  }, [showingResult]);

  const totalAnswers = answers.size;
  const progress = (timeLeft / settings.questionDuration) * 100;
  const isDanger = timeLeft <= 5;

  const optionColors = {
    A: { label: 'من-الأزرق', normal: 'border-blue-600/40 bg-blue-600/10 hover:border-blue-500', correct: 'correct', wrong: 'wrong' },
    B: { label: 'من-البنفسجي', normal: 'border-purple-600/40 bg-purple-600/10 hover:border-purple-500', correct: 'correct', wrong: 'wrong' },
    C: { label: 'من-الأخضر', normal: 'border-emerald-600/40 bg-emerald-600/10 hover:border-emerald-500', correct: 'correct', wrong: 'wrong' },
    D: { label: 'من-البرتقالي', normal: 'border-orange-600/40 bg-orange-600/10 hover:border-orange-500', correct: 'correct', wrong: 'wrong' },
  } as const;

  const optionBgNormal = {
    A: 'border-blue-600/30 bg-blue-600/10',
    B: 'border-purple-600/30 bg-purple-600/10',
    C: 'border-emerald-600/30 bg-emerald-600/10',
    D: 'border-orange-500/30 bg-orange-500/10',
  };

  const getOptionClass = (key: 'A' | 'B' | 'C' | 'D') => {
    if (!showingResult) return `option-btn ${optionBgNormal[key]} border-2 rounded-2xl p-4 transition-all duration-200`;
    if (key === question.correct) return 'border-2 border-emerald-400 bg-emerald-400/20 rounded-2xl p-4 transition-all duration-200';
    return 'border-2 border-red-500/30 bg-red-500/10 rounded-2xl p-4 transition-all duration-200 opacity-60';
  };

  const answerCountByOption = { A: 0, B: 0, C: 0, D: 0 };
  answers.forEach(a => {
    if (a.answer === 'A') answerCountByOption.A++;
    else if (a.answer === 'B') answerCountByOption.B++;
    else if (a.answer === 'C') answerCountByOption.C++;
    else if (a.answer === 'D') answerCountByOption.D++;
  });

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 relative overflow-hidden">
      <div className="w-full max-w-md mx-auto flex flex-col gap-4 relative z-10">
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="text-blue-300 font-bold text-sm">{totalAnswers} إجابة</span>
          </div>
          <span className="text-muted-foreground text-sm font-bold">
            السؤال {questionIndex + 1} / {totalQuestions}
          </span>
          <div className={`text-3xl font-black min-w-[3rem] text-center ${isDanger ? 'timer-danger' : 'text-white'}`} key={timerKey + '-' + timeLeft}>
            {timeLeft}
          </div>
        </div>

        <div className="w-full h-3 bg-card rounded-full overflow-hidden border border-border">
          <div
            className={`h-full rounded-full ${isDanger ? 'progress-bar-danger' : 'progress-bar-fill'}`}
            style={{ width: `${Math.max(0, (timeLeft / settings.questionDuration) * 100)}%` }}
          />
        </div>

        <div className="card-glow rounded-2xl p-5 min-h-[120px] flex items-center justify-center">
          <p className="text-white text-xl font-black text-center leading-relaxed">{question.text}</p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {(['A', 'B', 'C', 'D'] as const).map(key => (
            <div key={key} className={getOptionClass(key)}>
              <div className="flex items-center gap-3">
                <span className={`w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-xl font-black text-lg ${
                  showingResult && key === question.correct ? 'bg-emerald-500 text-white' :
                  showingResult ? 'bg-card text-muted-foreground' :
                  key === 'A' ? 'bg-blue-600/30 text-blue-300' :
                  key === 'B' ? 'bg-purple-600/30 text-purple-300' :
                  key === 'C' ? 'bg-emerald-600/30 text-emerald-300' :
                  'bg-orange-500/30 text-orange-300'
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
              </div>
            </div>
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <span className="text-white font-bold">الإجابة الصحيحة</span>
                </div>
                <span className="text-yellow-400 font-black text-xl">{question.correct}: {question.options[question.correct]}</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {(['A', 'B', 'C', 'D'] as const).map(k => (
                  <div key={k} className={`py-2 rounded-lg text-sm font-bold ${k === question.correct ? 'bg-emerald-500/20 text-emerald-300' : 'bg-card text-muted-foreground'}`}>
                    <div className="font-black">{answerCountByOption[k]}</div>
                    <div className="text-xs">{k}</div>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={onNext}
              data-testid="button-next-question"
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-lg font-black transition-all duration-200 active:scale-95"
            >
              {questionIndex + 1 >= totalQuestions ? 'عرض النتائج النهائية' : 'السؤال التالي'}
            </button>
          </div>
        )}
      </div>

      <div className="fixed bottom-4 left-4 flex flex-col gap-2 pointer-events-none z-20" style={{ direction: 'ltr' }}>
        {floatingAnswers.slice(-5).map((fa) => (
          <div key={fa.id} className="float-up-anim flex items-center gap-2 bg-blue-600/90 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-lg pointer-events-none">
            <span>{fa.name}</span>
            <span className="bg-white text-blue-700 rounded-md px-1.5 font-black">{fa.answer}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
