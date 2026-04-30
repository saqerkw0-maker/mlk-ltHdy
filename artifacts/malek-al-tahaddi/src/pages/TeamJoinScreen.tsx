import { useState, useEffect, useRef } from 'react';
import { Users, Play, Clock, Zap } from 'lucide-react';
import type { Player, GameSettings } from '../types';

const JOIN_DURATION = 45;

interface TeamJoinScreenProps {
  settings: GameSettings;
  players: Map<string, Player>;
  onStart: () => void;
  onSimulateFake?: () => void;
}

export function TeamJoinScreen({ settings, players, onStart, onSimulateFake }: TeamJoinScreenProps) {
  const [timeLeft, setTimeLeft] = useState(JOIN_DURATION);
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  useEffect(() => {
    if (timeLeft <= 0) {
      onStartRef.current();
      return;
    }
    const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft]);

  const team1Players = Array.from(players.values()).filter(p => p.team === 1);
  const team2Players = Array.from(players.values()).filter(p => p.team === 2);

  const progress = (timeLeft / JOIN_DURATION) * 100;
  const isUrgent = timeLeft <= 10;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-4 py-6 gap-5" dir="rtl">

      <div className="w-full max-w-2xl flex flex-col items-center gap-5">

      {/* Header */}
      <div className="text-center">
        <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest mb-1">مرحلة الانضمام</p>
        <h1 className="text-white font-black text-2xl">{settings.competitionName}</h1>
      </div>

      {/* Timer ring */}
      <div className={`flex flex-col items-center gap-2 px-8 py-5 rounded-3xl border transition-colors ${
        isUrgent ? 'border-red-500/60 bg-red-500/10' : 'border-primary/30 bg-primary/5'
      }`}>
        <Clock className={`w-5 h-5 ${isUrgent ? 'text-red-400' : 'text-primary'}`} />
        <span className={`font-black text-6xl tabular-nums leading-none ${isUrgent ? 'text-red-400' : 'text-white'}`}>
          {timeLeft}
        </span>
        <div className="w-44 h-2.5 bg-card rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${isUrgent ? 'bg-red-500' : 'bg-primary'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-muted-foreground text-xs font-medium">ثانية للانضمام</p>
      </div>

      {/* Instruction card */}
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl px-4 py-3 text-center w-full">
        <p className="text-yellow-200 font-black text-sm mb-2">
          اكتب اسم فريقك في التعليقات للانضمام
        </p>
        <div className="flex justify-center items-center gap-2 flex-wrap">
          <span className="bg-blue-500/20 border border-blue-500/30 text-blue-200 font-black text-sm px-3 py-1 rounded-full">
            {settings.team1Name}
          </span>
          <span className="text-muted-foreground font-bold text-xs">أو</span>
          <span className="bg-purple-500/20 border border-purple-500/30 text-purple-200 font-black text-sm px-3 py-1 rounded-full">
            {settings.team2Name}
          </span>
        </div>
        <p className="text-muted-foreground text-xs mt-2">
          يمكنك أيضاً كتابة <strong className="text-white">1</strong> أو <strong className="text-white">2</strong>
        </p>
      </div>

      {/* Teams side by side */}
      <div className="flex gap-3 w-full">

        {/* Team 1 */}
        <div className="flex-1 bg-blue-500/10 border border-blue-500/30 rounded-2xl p-3 flex flex-col gap-2 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-blue-300 font-black text-sm truncate">{settings.team1Name}</span>
            <span className="bg-blue-500/30 text-blue-200 font-black text-xs px-2 py-0.5 rounded-full flex-shrink-0">
              {team1Players.length}
            </span>
          </div>
          <div className="flex flex-col gap-1 min-h-[60px] max-h-40 overflow-y-auto">
            {team1Players.length === 0 ? (
              <p className="text-muted-foreground text-xs text-center py-4">لا أحد بعد</p>
            ) : (
              team1Players.map(p => (
                <div key={p.id} className="text-blue-100 text-xs font-medium truncate bg-blue-500/10 rounded-lg px-2 py-1">
                  {p.name}
                </div>
              ))
            )}
          </div>
        </div>

        {/* VS */}
        <div className="flex items-center justify-center px-0.5 flex-shrink-0">
          <span className="text-muted-foreground font-black text-base">VS</span>
        </div>

        {/* Team 2 */}
        <div className="flex-1 bg-purple-500/10 border border-purple-500/30 rounded-2xl p-3 flex flex-col gap-2 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-purple-300 font-black text-sm truncate">{settings.team2Name}</span>
            <span className="bg-purple-500/30 text-purple-200 font-black text-xs px-2 py-0.5 rounded-full flex-shrink-0">
              {team2Players.length}
            </span>
          </div>
          <div className="flex flex-col gap-1 min-h-[60px] max-h-40 overflow-y-auto">
            {team2Players.length === 0 ? (
              <p className="text-muted-foreground text-xs text-center py-4">لا أحد بعد</p>
            ) : (
              team2Players.map(p => (
                <div key={p.id} className="text-purple-100 text-xs font-medium truncate bg-purple-500/10 rounded-lg px-2 py-1">
                  {p.name}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Total count */}
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Users className="w-4 h-4" />
        <span>{players.size} مشارك منضم</span>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-2 w-full">
        <button
          onClick={onStart}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-primary/80 text-white font-black text-lg flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-primary/30"
        >
          <Play className="w-5 h-5" />
          ابدأ الآن
        </button>
        {onSimulateFake && (
          <button
            onClick={onSimulateFake}
            className="w-full py-2.5 rounded-xl bg-card border border-border text-muted-foreground font-bold text-sm flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Zap className="w-3.5 h-3.5" />
            محاكاة انضمام
          </button>
        )}
      </div>

      </div>
    </div>
  );
}
