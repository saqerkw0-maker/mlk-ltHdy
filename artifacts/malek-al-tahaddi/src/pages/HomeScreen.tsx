import { Trophy, Settings, Play, TrendingUp, Users } from 'lucide-react';
import type { GameSettings } from '../types';

interface Props {
  settings: GameSettings;
  onStart: () => void;
  onSettings: () => void;
  onManageQuestions: () => void;
  totalQuestions: number;
}

export function HomeScreen({ settings, onStart, onSettings, onManageQuestions, totalQuestions }: Props) {
  return (
    <div className="min-h-screen bg-electric flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-5 w-40 h-40 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute bottom-20 right-5 w-60 h-60 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-blue-600/3 blur-[80px]" />
      </div>

      <div className="w-full max-w-md mx-auto relative z-10 flex flex-col gap-6">
        <div className="text-center mb-2">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-400/10 border-2 border-yellow-400/30 mb-4 pulse-gold">
            <Trophy className="w-10 h-10 text-yellow-400" />
          </div>
          <h1 className="text-3xl font-black text-white leading-tight">
            <span className="shimmer-gold">ملك التحدي</span>
          </h1>
          <p className="text-blue-300 text-lg font-bold mt-1">TikTok Live</p>
          <p className="text-muted-foreground text-sm mt-2">{settings.competitionName}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="card-glow rounded-xl p-3 text-center">
            <TrendingUp className="w-5 h-5 text-blue-400 mx-auto mb-1" />
            <p className="text-2xl font-black text-white">{totalQuestions}</p>
            <p className="text-xs text-muted-foreground">سؤال متاح</p>
          </div>
          <div className="card-glow rounded-xl p-3 text-center">
            <Users className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
            <p className="text-2xl font-black text-white">{settings.totalQuestions}</p>
            <p className="text-xs text-muted-foreground">عدد الأسئلة</p>
          </div>
        </div>

        <button
          onClick={onStart}
          data-testid="button-start-challenge"
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-3 transition-all duration-200 pulse-blue active:scale-95"
        >
          <Play className="w-7 h-7 fill-white" />
          ابدأ التحدي
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onSettings}
            data-testid="button-settings"
            className="py-4 rounded-xl bg-card border border-border hover:border-blue-500/50 text-white font-bold flex items-center justify-center gap-2 transition-all duration-200 active:scale-95"
          >
            <Settings className="w-5 h-5 text-blue-400" />
            الإعدادات
          </button>
          <button
            onClick={onManageQuestions}
            data-testid="button-manage-questions"
            className="py-4 rounded-xl bg-card border border-border hover:border-yellow-400/50 text-white font-bold flex items-center justify-center gap-2 transition-all duration-200 active:scale-95"
          >
            <Trophy className="w-5 h-5 text-yellow-400" />
            إدارة الأسئلة
          </button>
        </div>

        <p className="text-center text-muted-foreground text-xs">
          جهّز التطبيق للبث المباشر • استقبل إجابات جمهورك
        </p>
      </div>
    </div>
  );
}
