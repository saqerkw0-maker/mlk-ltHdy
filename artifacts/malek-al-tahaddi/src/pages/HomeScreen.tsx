import { Trophy, Settings, Play, TrendingUp, Users, Hash, Wifi, Radio, CheckCircle, XCircle, Loader, History, Shield, LogOut, AlertTriangle } from 'lucide-react';
import type { GameSettings } from '../types';
import type { TikFinityStatus } from '../hooks/useTikFinity';
import type { AppUser } from '../hooks/useAuth';

interface Props {
  settings: GameSettings;
  onStart: () => void;
  onSettings: () => void;
  onManageQuestions: () => void;
  onTikTokGuide: () => void;
  onTikFinityConnect: () => void;
  onHistory: () => void;
  onAdminUsers: () => void;
  onLogout: () => void;
  currentUser: AppUser;
  totalQuestions: number;
  tikfinityStatus: TikFinityStatus;
  tikfinityEnabled: boolean;
}

function TikFinityBadge({ status, enabled }: { status: TikFinityStatus; enabled: boolean }) {
  if (!enabled) return null;
  if (status === 'connected') return (
    <span className="flex items-center gap-1 text-xs font-black text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
      <CheckCircle className="w-3 h-3" /> متصل
    </span>
  );
  if (status === 'connecting') return (
    <span className="flex items-center gap-1 text-xs font-black text-yellow-400 bg-yellow-500/15 border border-yellow-500/30 px-2 py-0.5 rounded-full">
      <Loader className="w-3 h-3 animate-spin" /> جارٍ الاتصال
    </span>
  );
  if (status === 'error') return (
    <span className="flex items-center gap-1 text-xs font-black text-red-400 bg-red-500/15 border border-red-500/30 px-2 py-0.5 rounded-full">
      <XCircle className="w-3 h-3" /> خطأ
    </span>
  );
  return null;
}

export function HomeScreen({
  settings, onStart, onSettings, onManageQuestions, onTikTokGuide,
  onTikFinityConnect, onHistory, onAdminUsers, onLogout, currentUser,
  totalQuestions, tikfinityStatus, tikfinityEnabled
}: Props) {
  return (
    <div className="min-h-screen bg-electric flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-5 w-40 h-40 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute bottom-20 right-5 w-60 h-60 rounded-full bg-yellow-400/5 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-blue-600/3 blur-[80px]" />
      </div>

      <div className="w-full max-w-5xl mx-auto relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-12 md:items-center">

          {/* ── LEFT / TOP: Primary content ── */}
          <div className="flex flex-col gap-5">

            {/* Logo + Title */}
            <div className="text-center flex flex-col items-center gap-3">
              {settings.logoVisible && settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt="competition logo"
                  className="w-24 h-24 rounded-2xl object-contain bg-card border-2 border-border shadow-lg"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              ) : (
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-400/10 border-2 border-yellow-400/30 pulse-gold">
                  <Trophy className="w-10 h-10 text-yellow-400" />
                </div>
              )}
              <div>
                <h1 className="text-3xl font-black text-white leading-tight">
                  <span className="shimmer-gold">ملك التحدي</span>
                </h1>
                <p className="text-blue-300 text-lg font-bold mt-0.5">TikTok Live</p>
                {settings.competitionName && settings.competitionName !== 'ملك التحدي' && (
                  <p className="text-muted-foreground text-sm mt-1">{settings.competitionName}</p>
                )}
              </div>
            </div>

            {/* Team / Mode display */}
            {settings.gameMode === 'followers' ? (
              <div className="card-glow rounded-xl p-4 flex items-center justify-center gap-3 border border-emerald-500/30 bg-emerald-500/5">
                <Users className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div className="text-center">
                  <p className="text-emerald-300 font-black text-sm">وضع المتابعين</p>
                  <p className="text-muted-foreground text-xs mt-0.5">لوحة صدارة فردية — النقاط لكل مشارك</p>
                </div>
              </div>
            ) : settings.gameMode === 'group-turn' ? (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 card-glow rounded-xl p-3 text-center border border-blue-500/30">
                    <p className="text-blue-300 font-black text-sm truncate">{settings.team1Name}</p>
                    <p className="text-muted-foreground text-xs mt-0.5">الفريق الأول</p>
                  </div>
                  <div className="text-muted-foreground font-black text-lg px-1">🔄</div>
                  <div className="flex-1 card-glow rounded-xl p-3 text-center border border-red-500/30">
                    <p className="text-red-300 font-black text-sm truncate">{settings.team2Name}</p>
                    <p className="text-muted-foreground text-xs mt-0.5">الفريق الثاني</p>
                  </div>
                </div>
                <p className="text-orange-400/80 text-xs text-center font-bold">تحدي الدوريات — كل سؤال لفريق بالتناوب</p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex-1 card-glow rounded-xl p-3 text-center border border-blue-500/30">
                  <p className="text-blue-300 font-black text-sm truncate">{settings.team1Name}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">الفريق الأول</p>
                </div>
                <div className="text-muted-foreground font-black text-lg px-1">vs</div>
                <div className="flex-1 card-glow rounded-xl p-3 text-center border border-purple-500/30">
                  <p className="text-purple-300 font-black text-sm truncate">{settings.team2Name}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">الفريق الثاني</p>
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-xl p-3 text-center border ${totalQuestions === 0 ? 'bg-red-500/10 border-red-500/40' : 'card-glow border-transparent'}`}>
                <TrendingUp className={`w-5 h-5 mx-auto mb-1 ${totalQuestions === 0 ? 'text-red-400' : 'text-blue-400'}`} />
                <p className={`text-2xl font-black ${totalQuestions === 0 ? 'text-red-400' : 'text-white'}`}>{totalQuestions}</p>
                <p className="text-xs text-muted-foreground">سؤال في القائمة</p>
              </div>
              <div className="card-glow rounded-xl p-3 text-center">
                <Hash className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
                <p className="text-2xl font-black text-white">{settings.totalQuestions}</p>
                <p className="text-xs text-muted-foreground">أسئلة الجولة</p>
              </div>
            </div>

            {/* Empty bank warning */}
            {totalQuestions === 0 && (
              <button
                onClick={onManageQuestions}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-right active:scale-95 transition-all"
              >
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-red-300 font-black text-sm">القائمة فارغة!</p>
                  <p className="text-red-400/70 text-xs font-bold">اضغط هنا لإضافة أسئلة قبل البدء</p>
                </div>
              </button>
            )}

            {/* Start */}
            <button
              onClick={onStart}
              data-testid="button-start-challenge"
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-3 transition-all duration-200 pulse-blue active:scale-95"
            >
              <Play className="w-7 h-7 fill-white" />
              ابدأ التحدي
            </button>
          </div>

          {/* ── RIGHT / BOTTOM: Secondary actions ── */}
          <div className="flex flex-col gap-3 mt-5 md:mt-0">

            {/* Settings + Manage Questions */}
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

            {/* History */}
            <button
              onClick={onHistory}
              data-testid="button-history"
              className="w-full py-3.5 rounded-xl bg-card border border-border hover:border-yellow-400/30 text-muted-foreground font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-95"
            >
              <History className="w-4 h-4 text-yellow-400" />
              سجل المسابقات
            </button>

            {/* TikFinity connect */}
            <button
              onClick={onTikFinityConnect}
              data-testid="button-tikfinity-connect"
              className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-95 border ${
                tikfinityEnabled && tikfinityStatus === 'connected'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : tikfinityEnabled
                  ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
                  : 'bg-card border-border text-muted-foreground hover:border-blue-500/30'
              }`}
            >
              <Radio className={`w-4 h-4 ${tikfinityEnabled && tikfinityStatus === 'connected' ? 'text-emerald-400' : 'text-blue-400'}`} />
              الربط التلقائي مع TikFinity
              <TikFinityBadge status={tikfinityStatus} enabled={tikfinityEnabled} />
            </button>

            {/* TikTok guide */}
            <button
              onClick={onTikTokGuide}
              data-testid="button-tiktok-guide"
              className="w-full py-3.5 rounded-xl bg-card border border-border hover:border-blue-500/30 text-muted-foreground font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-95"
            >
              <Wifi className="w-4 h-4 text-blue-400" />
              كيفية ربط TikTok Live
            </button>

            {/* Admin: manage users */}
            {currentUser.isAdmin && (
              <button
                onClick={onAdminUsers}
                data-testid="button-admin-users"
                className="w-full py-3.5 rounded-xl bg-yellow-500/8 border border-yellow-500/30 hover:bg-yellow-500/15 text-yellow-300 font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 active:scale-95"
              >
                <Shield className="w-4 h-4 text-yellow-400" />
                إدارة المستخدمين
              </button>
            )}

            {/* User bar + logout */}
            <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  currentUser.isAdmin ? 'bg-yellow-500/15 border border-yellow-500/40' : 'bg-blue-500/10 border border-blue-500/30'
                }`}>
                  {currentUser.isAdmin
                    ? <Shield className="w-3.5 h-3.5 text-yellow-400" />
                    : <span className="text-blue-400 font-black text-xs">{currentUser.username.charAt(0).toUpperCase()}</span>
                  }
                </div>
                <div>
                  <p className={`font-black text-xs ${currentUser.isAdmin ? 'text-yellow-300' : 'text-white'}`}>
                    {currentUser.username}
                  </p>
                  <p className="text-muted-foreground text-xs">{currentUser.isAdmin ? 'مشرف رئيسي' : 'مستخدم'}</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/10 border border-red-500/25 text-red-400 text-xs font-black hover:bg-red-600/20 active:scale-95 transition-all"
              >
                <LogOut className="w-3.5 h-3.5" />
                خروج
              </button>
            </div>

            <p className="text-center text-muted-foreground text-xs">
              {settings.gameMode === 'followers'
                ? 'جهّز التطبيق للبث المباشر • وضع المتابعين • لوحة صدارة فردية'
                : 'جهّز التطبيق للبث المباشر • فريقان • نقاط تنافسية'
              }
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
