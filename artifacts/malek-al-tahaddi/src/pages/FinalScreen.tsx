import { useEffect } from 'react';
import { Trophy, RotateCcw, Crown } from 'lucide-react';
import type { Player, GameSettings } from '../types';
import { useSound } from '../hooks/useSound';
import { announcePhrase } from '../utils/arabicSpeech';

function winnerChampSize(name: string): string {
  const len = name.length;
  if (len <= 6)  return 'text-5xl';
  if (len <= 10) return 'text-4xl';
  if (len <= 14) return 'text-3xl';
  return 'text-2xl';
}

function leaderChampSize(name: string): string {
  const len = name.length;
  if (len <= 9)  return 'text-2xl';
  if (len <= 13) return 'text-xl';
  return 'text-lg';
}

function teamChampSize(name: string): string {
  const len = name.length;
  if (len <= 8)  return 'text-2xl';
  if (len <= 13) return 'text-xl';
  return 'text-base';
}

interface Props {
  players: Player[];
  settings: GameSettings;
  groupTurnTeamWins: { 1: number; 2: number };
  onRestart: () => void;
}

export function FinalScreen({ players, settings, groupTurnTeamWins, onRestart }: Props) {
  const { play } = useSound(settings);
  const isFollowers = settings.gameMode === 'followers';
  const isGroupTurn = settings.gameMode === 'group-turn';

  useEffect(() => {
    play('gameEnd');
    if (settings.soundEnabled && settings.speechEnabled) {
      setTimeout(() =>
        announcePhrase('gameEnd', settings.voiceStyle ?? 'gulf-energetic', settings.soundVolume ?? 0.72)
      , 2200);
    }
  }, []);

  // Team score calculations — group-turn uses team wins counter; teams mode sums player scores
  let t1Score = 0, t2Score = 0, t1Count = 0, t2Count = 0;
  if (isGroupTurn) {
    t1Score = groupTurnTeamWins[1];
    t2Score = groupTurnTeamWins[2];
  } else {
    players.forEach(p => {
      if (p.team === 1) { t1Score += p.score; t1Count++; }
      else if (p.team === 2) { t2Score += p.score; t2Count++; }
    });
  }
  const t1Wins = t1Score > t2Score;
  const t2Wins = t2Score > t1Score;
  const tied = t1Score === t2Score;
  const winner = players[0];

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-60 h-60 rounded-full bg-blue-500/5 blur-3xl" />
      </div>

      <div className="w-full max-w-2xl mx-auto flex flex-col gap-5 relative z-10">
        {/* Header */}
        <div className="text-center pt-6 pb-2 flex flex-col items-center gap-3">
          {settings.logoVisible && settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="logo"
              className="w-16 h-16 rounded-2xl object-contain bg-card border border-border"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ) : (
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-400/10 border-2 border-yellow-400/40 pulse-gold">
              <Trophy className="w-8 h-8 text-yellow-400" />
            </div>
          )}
          <div>
            <h2 className="text-2xl font-black text-white">انتهى التحدي!</h2>
            <p className="text-muted-foreground text-sm mt-1">{settings.competitionName}</p>
          </div>
        </div>

        {isFollowers ? (
          /* ── FOLLOWERS MODE: Individual leaderboard ── */
          <>
            {/* Winner spotlight */}
            {winner && (
              <div className="card-glow rounded-3xl p-5 border-2 border-yellow-500/40 bg-yellow-500/5 flex flex-col items-center gap-2">
                <Crown className="w-10 h-10 text-yellow-400" />
                <p className="text-yellow-400 font-black text-sm">الفائز الأول</p>
                <p className={`name-champ text-white text-center shimmer-gold ${winnerChampSize(winner.name)}`}>{winner.name}</p>
                <div className="flex items-baseline gap-1">
                  <p className="text-yellow-300 font-black text-5xl">{winner.score}</p>
                  <p className="text-yellow-400/70 font-bold text-base">نقطة</p>
                </div>
              </div>
            )}

            {/* Full leaderboard */}
            {players.length > 0 && (
              <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
                <p className="text-yellow-400 font-black text-sm mb-1">الترتيب النهائي</p>
                {players.slice(0, 10).map((p, i) => (
                  <div key={p.id} className="flex items-center gap-3 py-1.5 border-b border-border/10 last:border-0">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0 ${
                      i === 0 ? 'bg-yellow-400/25 text-yellow-400' :
                      i === 1 ? 'bg-gray-400/20 text-gray-300' :
                      i === 2 ? 'bg-orange-400/20 text-orange-400' :
                      'bg-card text-muted-foreground'
                    }`}>
                      {i + 1}
                    </span>
                    <span className={`flex-1 name-champ text-white ${leaderChampSize(p.name)}`}>{p.name}</span>
                    <div className="flex items-baseline gap-1">
                      <p className="text-yellow-400 font-black text-xl">{p.score}</p>
                      <p className="text-muted-foreground text-xs font-bold">نقطة</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {players.length === 0 && (
              <div className="card-glow rounded-2xl p-8 text-center">
                <p className="text-muted-foreground font-bold">لا يوجد مشاركون في هذه الجلسة</p>
              </div>
            )}
          </>
        ) : (
          /* ── TEAMS MODE: Team vs Team ── */
          <>
            {/* Team final scores */}
            <div className="card-glow rounded-3xl p-5 border-2 border-yellow-500/30">
              <p className="text-center text-yellow-400 font-black text-sm mb-4">النتيجة النهائية</p>
              <div className="flex items-stretch gap-3">
                {/* Team 1 */}
                <div className={`flex-1 rounded-2xl p-4 flex flex-col items-center gap-2 border-2 ${
                  t1Wins ? 'border-yellow-400 bg-yellow-400/10' :
                  tied ? 'border-blue-500/40 bg-blue-600/10' :
                  'border-blue-600/20 bg-blue-600/5'
                }`}>
                  <div className="flex items-center gap-1.5 justify-center w-full">
                    {t1Wins && <Crown className="w-5 h-5 text-yellow-400 flex-shrink-0" />}
                    <p className={`name-champ text-blue-100 text-center truncate ${teamChampSize(settings.team1Name)}`}>{settings.team1Name}</p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <p className={`font-black text-5xl leading-none ${t1Wins ? 'text-yellow-300' : 'text-white'}`}>{t1Score}</p>
                    <p className="text-muted-foreground text-sm font-bold">{isGroupTurn ? 'سؤال' : `${t1Count} لاعب`}</p>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center px-1 gap-1">
                  <span className="text-muted-foreground font-black">vs</span>
                  {tied && <span className="text-yellow-300 text-xs font-black">تعادل</span>}
                </div>

                {/* Team 2 */}
                <div className={`flex-1 rounded-2xl p-4 flex flex-col items-center gap-2 border-2 ${
                  t2Wins ? 'border-yellow-400 bg-yellow-400/10' :
                  tied ? 'border-purple-500/40 bg-purple-600/10' :
                  'border-purple-600/20 bg-purple-600/5'
                }`}>
                  <div className="flex items-center gap-1.5 justify-center w-full">
                    {t2Wins && <Crown className="w-5 h-5 text-yellow-400 flex-shrink-0" />}
                    <p className={`name-champ text-purple-100 text-center truncate ${teamChampSize(settings.team2Name)}`}>{settings.team2Name}</p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <p className={`font-black text-5xl leading-none ${t2Wins ? 'text-yellow-300' : 'text-white'}`}>{t2Score}</p>
                    <p className="text-muted-foreground text-sm font-bold">{isGroupTurn ? 'سؤال' : `${t2Count} لاعب`}</p>
                  </div>
                </div>
              </div>

              {/* Final verdict */}
              <div className="mt-4 text-center py-4 rounded-2xl bg-card border border-border flex flex-col gap-1">
                {tied ? (
                  <p className="text-white font-black text-base">🤝 التعادل — كلا الفريقين أبلى بلاءً حسناً!</p>
                ) : (
                  <>
                    <p className="text-yellow-400 font-bold text-sm">🏆 الفائز</p>
                    <p className={`name-champ text-yellow-200 ${teamChampSize(t1Wins ? settings.team1Name : settings.team2Name)}`}>
                      {t1Wins ? settings.team1Name : settings.team2Name}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Top individual player */}
            {winner && (
              <div className="card-glow rounded-2xl p-4 flex items-center gap-4 border border-yellow-400/20">
                <div className="w-12 h-12 rounded-xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center flex-shrink-0">
                  <Crown className="w-6 h-6 text-yellow-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-muted-foreground text-xs">أفضل لاعب فردي</p>
                  <p className={`name-champ text-white ${leaderChampSize(winner.name)}`}>{winner.name}</p>
                  <p className="text-yellow-400 text-xs font-bold">
                    {winner.team === 1 ? settings.team1Name : settings.team2Name}
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <p className="text-yellow-400 font-black text-3xl">{winner.score}</p>
                  <p className="text-muted-foreground text-xs font-bold">نقطة</p>
                </div>
              </div>
            )}

            {/* Top 5 leaderboard */}
            {players.length > 0 && (
              <div className="card-glow rounded-2xl p-4 flex flex-col gap-2">
                <p className="text-muted-foreground text-xs font-bold mb-1">أفضل اللاعبين</p>
                {players.slice(0, 5).map((p, i) => (
                  <div key={p.id} className="flex items-center gap-3 py-1.5">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0 ${
                      i === 0 ? 'bg-yellow-400/20 text-yellow-400' :
                      i === 1 ? 'bg-gray-400/20 text-gray-400' :
                      i === 2 ? 'bg-orange-400/20 text-orange-400' :
                      'bg-card text-muted-foreground'
                    }`}>{i + 1}</span>
                    <span className={`flex-1 name-champ text-white ${leaderChampSize(p.name)}`}>{p.name}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                      p.team === 1 ? 'bg-blue-600/20 text-blue-300' : 'bg-purple-600/20 text-purple-300'
                    }`}>
                      {p.team === 1 ? settings.team1Name : settings.team2Name}
                    </span>
                    <span className="text-yellow-400 font-black text-base w-8 text-left">{p.score}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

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
