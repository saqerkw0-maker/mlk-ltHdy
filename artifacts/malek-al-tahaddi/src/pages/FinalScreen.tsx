import { useEffect } from 'react';
import { Trophy, RotateCcw, Crown } from 'lucide-react';
import type { Player } from '../types';
import { LeaderboardScreen } from './LeaderboardScreen';
import { useSound } from '../hooks/useSound';

interface Props {
  players: Player[];
  competitionName: string;
  soundEnabled: boolean;
  onRestart: () => void;
}

export function FinalScreen({ players, competitionName, soundEnabled, onRestart }: Props) {
  const { play } = useSound(soundEnabled);
  const winner = players[0];

  useEffect(() => {
    play('win');
  }, []);

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-yellow-400/5 blur-3xl" />
      </div>

      <div className="w-full max-w-md mx-auto flex flex-col gap-5 relative z-10">
        <div className="text-center pt-6 pb-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-400/10 border-2 border-yellow-400/40 mb-4 pulse-gold">
            <Trophy className="w-8 h-8 text-yellow-400" />
          </div>
          <h2 className="text-2xl font-black text-white">انتهى التحدي!</h2>
          <p className="text-muted-foreground text-sm mt-1">{competitionName}</p>
        </div>

        {winner && (
          <div className="card-glow rounded-2xl p-5 text-center border-2 border-yellow-400/40 pulse-gold">
            <Crown className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
            <p className="text-muted-foreground text-sm mb-1">الفائز</p>
            <p className="text-2xl font-black shimmer-gold">{winner.name}</p>
            <p className="text-yellow-400 font-black text-4xl mt-2">{winner.score}</p>
            <p className="text-muted-foreground text-sm">نقطة</p>
          </div>
        )}

        <div className="card-glow rounded-2xl p-4">
          <LeaderboardScreen players={players} title="الترتيب النهائي" />
        </div>

        <button
          onClick={onRestart}
          data-testid="button-restart"
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-3 transition-all duration-200 active:scale-95"
        >
          <RotateCcw className="w-6 h-6" />
          إعادة التحدي
        </button>
      </div>
    </div>
  );
}
