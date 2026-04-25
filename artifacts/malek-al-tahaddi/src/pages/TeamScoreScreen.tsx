import { Trophy, ArrowLeft, Flame, Target, Users } from 'lucide-react';
import type { Player, GameSettings } from '../types';

interface Props {
  players: Map<string, Player>;
  settings: GameSettings;
  questionIndex: number;
  totalQuestions: number;
  onNext: () => void;
}

function getMotivationalMessage(t1Score: number, t2Score: number, t1Name: string, t2Name: string): string {
  const diff = Math.abs(t1Score - t2Score);
  const leader = t1Score > t2Score ? t1Name : t1Score < t2Score ? t2Name : null;
  const behind = t1Score < t2Score ? t1Name : t1Score > t2Score ? t2Name : null;

  if (t1Score === 0 && t2Score === 0) return 'استعدوا! لا يزال التحدي في بدايته!';
  if (t1Score === t2Score) return `التعادل التام بين الفريقين! من سيكسر التعادل؟ 🔥`;
  if (diff === 1) return `${leader} يتقدم بنقطة واحدة فقط! ${behind} لا تستسلم!`;
  if (diff === 2) return `${leader} يتقدم بنقطتين! هيا ${behind}، يمكنكم اللحاق!`;
  if (diff <= 4) return `${leader} يتقدم بفارق ${diff} نقاط! المعركة لم تنته بعد!`;
  return `${leader} يتقدم بقوة! هل يستطيع ${behind} العودة للمنافسة؟`;
}

function getEncouragement(isWinning: boolean, teamName: string, score: number, diff: number): string {
  if (diff === 0) return 'تعادل تام! 🤝';
  if (isWinning) {
    if (diff >= 5) return `رائع! حافظوا على التقدم!`;
    return `ممتاز! استمروا في التألق!`;
  } else {
    if (diff >= 5) return `لا تيأسوا! هيا تعافوا!`;
    return `نقطة واحدة تفرق! انهضوا!`;
  }
}

export function TeamScoreScreen({ players, settings, questionIndex, totalQuestions, onNext }: Props) {
  let t1Score = 0, t2Score = 0, t1Count = 0, t2Count = 0;
  let t1Correct = 0, t2Correct = 0;

  players.forEach(p => {
    if (p.team === 1) {
      t1Score += p.score;
      t1Count++;
      if (p.isCorrect) t1Correct++;
    } else if (p.team === 2) {
      t2Score += p.score;
      t2Count++;
      if (p.isCorrect) t2Correct++;
    }
  });

  const isLast = questionIndex + 1 >= totalQuestions;
  const diff = Math.abs(t1Score - t2Score);
  const t1Leading = t1Score > t2Score;
  const t2Leading = t2Score > t1Score;
  const tied = t1Score === t2Score;

  const motivational = getMotivationalMessage(t1Score, t2Score, settings.team1Name, settings.team2Name);
  const t1Enc = getEncouragement(t1Leading, settings.team1Name, t1Score, diff);
  const t2Enc = getEncouragement(t2Leading, settings.team2Name, t2Score, diff);

  const totalCorrect = t1Correct + t2Correct;

  return (
    <div className="min-h-screen bg-electric flex flex-col items-center justify-between p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-60 h-60 rounded-full bg-purple-500/5 blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10 flex flex-col gap-4 pt-4">
        {/* Header */}
        <div className="text-center flex flex-col items-center gap-2">
          {settings.logoVisible && settings.logoUrl && (
            <img
              src={settings.logoUrl}
              alt="logo"
              className="w-16 h-16 rounded-2xl object-contain bg-card/50 border border-border/50"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          <div className="flex items-center justify-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <span className="text-yellow-400 font-black text-lg">نتيجة الجولة</span>
            <Trophy className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-muted-foreground text-sm">
            بعد السؤال {questionIndex + 1} من {totalQuestions}
          </p>
        </div>

        {/* VS Board */}
        <div className="flex items-stretch gap-3">
          {/* Team 1 */}
          <div className={`flex-1 rounded-3xl p-5 flex flex-col items-center gap-2 border-2 transition-all ${
            t1Leading ? 'border-blue-400 bg-blue-600/20 shadow-lg shadow-blue-500/20' :
            tied ? 'border-blue-500/40 bg-blue-600/10' :
            'border-blue-600/20 bg-blue-600/5 opacity-80'
          }`}>
            {t1Leading && <div className="text-yellow-400 text-lg">👑</div>}
            {!t1Leading && !tied && <div className="text-xl">💪</div>}
            {tied && <div className="text-xl">🤝</div>}
            <p className="text-blue-200 font-black text-sm text-center leading-tight">{settings.team1Name}</p>
            <p className="text-white font-black text-5xl">{t1Score}</p>
            <p className="text-blue-300/70 text-xs">نقطة</p>
            <div className="w-full h-px bg-blue-500/20 my-1" />
            <p className="text-blue-300 text-xs font-bold text-center">{t1Enc}</p>
            <div className="flex items-center gap-1 text-xs text-blue-300/70">
              <Users className="w-3 h-3" />
              <span>{t1Count} لاعب • {t1Correct} صحيح</span>
            </div>
          </div>

          {/* Center */}
          <div className="flex flex-col items-center justify-center gap-2 px-1">
            <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
            <div className={`text-xl font-black ${
              diff === 0 ? 'text-yellow-300' :
              diff <= 2 ? 'text-orange-300' : 'text-red-400'
            }`}>
              {diff === 0 ? '=' : `${diff}`}
            </div>
            <span className="text-muted-foreground text-xs">فارق</span>
          </div>

          {/* Team 2 */}
          <div className={`flex-1 rounded-3xl p-5 flex flex-col items-center gap-2 border-2 transition-all ${
            t2Leading ? 'border-purple-400 bg-purple-600/20 shadow-lg shadow-purple-500/20' :
            tied ? 'border-purple-500/40 bg-purple-600/10' :
            'border-purple-600/20 bg-purple-600/5 opacity-80'
          }`}>
            {t2Leading && <div className="text-yellow-400 text-lg">👑</div>}
            {!t2Leading && !tied && <div className="text-xl">💪</div>}
            {tied && <div className="text-xl">🤝</div>}
            <p className="text-purple-200 font-black text-sm text-center leading-tight">{settings.team2Name}</p>
            <p className="text-white font-black text-5xl">{t2Score}</p>
            <p className="text-purple-300/70 text-xs">نقطة</p>
            <div className="w-full h-px bg-purple-500/20 my-1" />
            <p className="text-purple-300 text-xs font-bold text-center">{t2Enc}</p>
            <div className="flex items-center gap-1 text-xs text-purple-300/70">
              <Users className="w-3 h-3" />
              <span>{t2Count} لاعب • {t2Correct} صحيح</span>
            </div>
          </div>
        </div>

        {/* Motivational message */}
        <div className="card-glow rounded-2xl px-5 py-4 text-center border border-yellow-500/20 bg-yellow-500/5">
          <p className="text-yellow-200 font-black text-base leading-relaxed">{motivational}</p>
        </div>

        {/* Stats bar */}
        {totalCorrect > 0 && (
          <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-4 h-4 text-emerald-400" />
              <span className="text-muted-foreground text-xs font-bold">توزيع الإجابات الصحيحة في هذا السؤال</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-300 text-xs font-bold w-16 truncate">{settings.team1Name}</span>
              <div className="flex-1 h-3 bg-card rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: totalCorrect > 0 ? `${(t1Correct / totalCorrect) * 100}%` : '0%' }}
                />
              </div>
              <span className="text-blue-300 text-xs font-bold w-6 text-left">{t1Correct}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-purple-300 text-xs font-bold w-16 truncate">{settings.team2Name}</span>
              <div className="flex-1 h-3 bg-card rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 rounded-full transition-all duration-500"
                  style={{ width: totalCorrect > 0 ? `${(t2Correct / totalCorrect) * 100}%` : '0%' }}
                />
              </div>
              <span className="text-purple-300 text-xs font-bold w-6 text-left">{t2Correct}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom button */}
      <div className="w-full max-w-md pb-6 relative z-10 mt-4">
        <button
          onClick={onNext}
          data-testid="button-next-question-from-score"
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-3 active:scale-[0.97] transition-transform shadow-lg pulse-blue"
        >
          <ArrowLeft className="w-6 h-6" />
          {isLast ? 'عرض النتائج النهائية' : 'إظهار السؤال التالي'}
        </button>
      </div>
    </div>
  );
}

