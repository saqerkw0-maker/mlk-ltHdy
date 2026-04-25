import { Trophy, ArrowLeft, Flame, Target, Users, Crown, Star } from 'lucide-react';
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
  if (t1Score === t2Score) return 'التعادل التام بين الفريقين! من سيكسر التعادل؟ 🔥';
  if (diff === 1) return `${leader} يتقدم بنقطة واحدة فقط! ${behind} لا تستسلم!`;
  if (diff === 2) return `${leader} يتقدم بنقطتين! هيا ${behind}، يمكنكم اللحاق!`;
  if (diff <= 4) return `${leader} يتقدم بفارق ${diff} نقاط! المعركة لم تنته بعد!`;
  return `${leader} يتقدم بقوة! هل يستطيع ${behind} العودة للمنافسة؟`;
}

function getEncouragement(isWinning: boolean, diff: number): string {
  if (diff === 0) return 'تعادل تام! 🤝';
  if (isWinning) {
    if (diff >= 5) return 'رائع! حافظوا على التقدم!';
    return 'ممتاز! استمروا في التألق!';
  } else {
    if (diff >= 5) return 'لا تيأسوا! هيا تعافوا!';
    return 'نقطة واحدة تفرق! انهضوا!';
  }
}

function TeamsView({ players, settings, questionIndex, totalQuestions }: { players: Map<string, Player>; settings: GameSettings; questionIndex: number; totalQuestions: number }) {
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

  const diff = Math.abs(t1Score - t2Score);
  const t1Leading = t1Score > t2Score;
  const t2Leading = t2Score > t1Score;
  const tied = t1Score === t2Score;
  const totalCorrect = t1Correct + t2Correct;
  const motivational = getMotivationalMessage(t1Score, t2Score, settings.team1Name, settings.team2Name);

  return (
    <>
      {/* VS Board */}
      <div className="flex items-stretch gap-3">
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
          <p className="text-blue-300 text-xs font-bold text-center">{getEncouragement(t1Leading, diff)}</p>
          <div className="flex items-center gap-1 text-xs text-blue-300/70">
            <Users className="w-3 h-3" />
            <span>{t1Count} لاعب • {t1Correct} صحيح</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 px-1">
          <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center">
            <Flame className="w-5 h-5 text-orange-400" />
          </div>
          <div className={`text-xl font-black ${diff === 0 ? 'text-yellow-300' : diff <= 2 ? 'text-orange-300' : 'text-red-400'}`}>
            {diff === 0 ? '=' : `${diff}`}
          </div>
          <span className="text-muted-foreground text-xs">فارق</span>
        </div>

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
          <p className="text-purple-300 text-xs font-bold text-center">{getEncouragement(t2Leading, diff)}</p>
          <div className="flex items-center gap-1 text-xs text-purple-300/70">
            <Users className="w-3 h-3" />
            <span>{t2Count} لاعب • {t2Correct} صحيح</span>
          </div>
        </div>
      </div>

      {/* Motivational */}
      <div className="card-glow rounded-2xl px-5 py-4 text-center border border-yellow-500/20 bg-yellow-500/5">
        <p className="text-yellow-200 font-black text-base leading-relaxed">{motivational}</p>
      </div>

      {/* Correct answers bar */}
      {totalCorrect > 0 && (
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-4 h-4 text-emerald-400" />
            <span className="text-muted-foreground text-xs font-bold">توزيع الإجابات الصحيحة</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-blue-300 text-xs font-bold w-16 truncate">{settings.team1Name}</span>
            <div className="flex-1 h-3 bg-card rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${(t1Correct / totalCorrect) * 100}%` }} />
            </div>
            <span className="text-blue-300 text-xs font-bold w-6 text-left">{t1Correct}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-purple-300 text-xs font-bold w-16 truncate">{settings.team2Name}</span>
            <div className="flex-1 h-3 bg-card rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${(t2Correct / totalCorrect) * 100}%` }} />
            </div>
            <span className="text-purple-300 text-xs font-bold w-6 text-left">{t2Correct}</span>
          </div>
        </div>
      )}
    </>
  );
}

function FollowersView({ players }: { players: Map<string, Player> }) {
  const allPlayers = Array.from(players.values());
  const correctPlayers = allPlayers
    .filter(p => p.isCorrect)
    .sort((a, b) => b.score - a.score);
  const leaderboard = allPlayers
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  return (
    <>
      {/* Who got it right */}
      <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 mb-1">
          <Star className="w-4 h-4 text-emerald-400" />
          <span className="text-emerald-300 font-black text-sm">
            من أجاب صحيح في هذا السؤال؟ ({correctPlayers.length})
          </span>
        </div>
        {correctPlayers.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-2">لم يجب أحد صحيح على هذا السؤال</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {correctPlayers.slice(0, 10).map(p => (
              <span key={p.id} className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold px-2.5 py-1 rounded-full">
                ✓ {p.name}
              </span>
            ))}
            {correctPlayers.length > 10 && (
              <span className="text-muted-foreground text-xs py-1">+{correctPlayers.length - 10} آخرين</span>
            )}
          </div>
        )}
      </div>

      {/* Running leaderboard */}
      {leaderboard.length > 0 && (
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <Crown className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-300 font-black text-sm">الترتيب الكلي</span>
          </div>
          {leaderboard.map((p, i) => (
            <div key={p.id} className="flex items-center gap-3 py-1">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0 ${
                i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                i === 1 ? 'bg-gray-400/15 text-gray-400' :
                i === 2 ? 'bg-orange-400/15 text-orange-400' :
                'bg-card text-muted-foreground'
              }`}>{i + 1}</span>
              <span className={`flex-1 font-bold text-sm truncate ${p.isCorrect ? 'text-emerald-300' : 'text-white'}`}>
                {p.name} {p.isCorrect ? '✓' : ''}
              </span>
              <span className="text-yellow-400 font-black text-base">{p.score}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function TeamScoreScreen({ players, settings, questionIndex, totalQuestions, onNext }: Props) {
  const isLast = questionIndex + 1 >= totalQuestions;
  const isFollowers = settings.gameMode === 'followers';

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
              className="w-14 h-14 rounded-2xl object-contain bg-card/50 border border-border/50"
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

        {isFollowers
          ? <FollowersView players={players} />
          : <TeamsView players={players} settings={settings} questionIndex={questionIndex} totalQuestions={totalQuestions} />
        }
      </div>

      {/* Bottom button — always manual */}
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
