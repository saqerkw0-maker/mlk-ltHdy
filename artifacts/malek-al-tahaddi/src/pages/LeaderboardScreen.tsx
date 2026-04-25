import { Trophy, Zap, Users } from 'lucide-react';
import type { Player } from '../types';

interface Props {
  players: Player[];
  title?: string;
  onClose?: () => void;
}

export function LeaderboardScreen({ players, title = 'لوحة الصدارة', onClose }: Props) {
  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="text-white font-black text-lg">{title}</h3>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-muted-foreground text-sm font-bold px-3 py-1 rounded-lg bg-card border border-border active:scale-95">
            إغلاق
          </button>
        )}
      </div>

      {players.length === 0 ? (
        <div className="card-glow rounded-2xl p-8 text-center">
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-muted-foreground font-bold">لا يوجد لاعبون بعد</p>
          <p className="text-muted-foreground text-sm mt-1">سيظهر الجمهور هنا عند إجابتهم</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {players.map((player, index) => (
            <div
              key={player.id}
              data-testid={`leaderboard-row-${index}`}
              className={`rounded-xl border p-3 flex items-center gap-3 transition-all ${
                index === 0 ? 'leaderboard-gold border-2' :
                index === 1 ? 'leaderboard-silver border-2' :
                index === 2 ? 'leaderboard-bronze border-2' :
                'card-glow'
              }`}
            >
              <div className="text-2xl flex-shrink-0 w-8 text-center">
                {index < 3 ? medals[index] : <span className="text-muted-foreground font-black text-base">{index + 1}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-white font-bold text-sm truncate">{player.name}</p>
                  {player.isFastest && (
                    <Zap className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
                  )}
                  {(player.streak ?? 0) >= 3 && (
                    <span className="text-orange-400 text-xs font-bold flex-shrink-0">🔥{player.streak}</span>
                  )}
                </div>
                {player.lastAnswer && (
                  <p className="text-muted-foreground text-xs">
                    آخر إجابة: <span className={`font-black ${player.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>{player.lastAnswer}</span>
                  </p>
                )}
              </div>
              <div className="flex-shrink-0 text-center">
                <p className={`text-2xl font-black ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-gray-300' : index === 2 ? 'text-orange-400' : 'text-white'}`}>
                  {player.score}
                </p>
                <p className="text-muted-foreground text-xs">نقطة</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
