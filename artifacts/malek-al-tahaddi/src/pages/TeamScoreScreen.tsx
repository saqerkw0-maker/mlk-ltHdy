import { ArrowLeft, Trophy, Zap, Crown } from 'lucide-react';
import type { Player, GameSettings } from '../types';

interface Props {
  players: Map<string, Player>;
  settings: GameSettings;
  questionIndex: number;
  totalQuestions: number;
  questionStartTime: number;
  onNext: () => void;
}

// ── Rank styling for top 3 ──
const RANK_CONFIG = [
  { badgeBg: 'bg-yellow-400',  badgeText: 'text-black',    rowBg: 'bg-yellow-400/18', border: 'border-yellow-400/60', nameText: 'text-yellow-100', scoreText: 'text-yellow-300', icon: '👑', size: 'text-3xl', scoreSize: 'text-4xl' },
  { badgeBg: 'bg-slate-300',   badgeText: 'text-slate-900',rowBg: 'bg-slate-300/12',  border: 'border-slate-300/50',  nameText: 'text-slate-100',  scoreText: 'text-slate-200',  icon: '🥈', size: 'text-2xl', scoreSize: 'text-3xl' },
  { badgeBg: 'bg-orange-500',  badgeText: 'text-white',    rowBg: 'bg-orange-500/15', border: 'border-orange-500/50', nameText: 'text-orange-100', scoreText: 'text-orange-300', icon: '🥉', size: 'text-2xl', scoreSize: 'text-3xl' },
];

// ── Speed rank styling for fastest 5 ──
const SPEED_CONFIG = [
  { icon: '🚀', label: 'الأسرع',  rowBg: 'bg-red-500/15',    border: 'border-red-400/40',    nameText: 'text-red-200',    timeText: 'text-red-300'    },
  { icon: '⚡', label: 'الثاني',  rowBg: 'bg-yellow-500/12', border: 'border-yellow-400/30', nameText: 'text-yellow-200', timeText: 'text-yellow-300' },
  { icon: '🔥', label: 'الثالث',  rowBg: 'bg-orange-500/12', border: 'border-orange-400/30', nameText: 'text-orange-200', timeText: 'text-orange-300' },
  { icon: '💨', label: 'الرابع',  rowBg: 'bg-blue-500/12',   border: 'border-blue-400/30',   nameText: 'text-blue-200',   timeText: 'text-blue-300'   },
  { icon: '⭐', label: 'الخامس',  rowBg: 'bg-purple-500/12', border: 'border-purple-400/30', nameText: 'text-purple-200', timeText: 'text-purple-300' },
];

// ── Teams compact header ──
function TeamsHeader({ players, settings }: { players: Map<string, Player>; settings: GameSettings }) {
  let t1Score = 0, t2Score = 0, t1Correct = 0, t2Correct = 0;
  players.forEach(p => {
    if (p.team === 1) { t1Score += p.score; if (p.isCorrect) t1Correct++; }
    else { t2Score += p.score; if (p.isCorrect) t2Correct++; }
  });
  const t1Leads = t1Score > t2Score;
  const t2Leads = t2Score > t1Score;
  const tied = t1Score === t2Score;
  const diff = Math.abs(t1Score - t2Score);

  return (
    <div className="flex items-stretch gap-2 mb-1">
      <div className={`flex-1 rounded-2xl px-4 py-3 flex items-center gap-3 border-2 transition-all ${
        t1Leads ? 'border-blue-400 bg-blue-600/20' : tied ? 'border-blue-500/40 bg-blue-600/8' : 'border-blue-600/20 bg-blue-600/5'
      }`}>
        {t1Leads && <span className="text-xl">👑</span>}
        <div className="flex-1 min-w-0">
          <p className="text-blue-200 font-black text-sm truncate">{settings.team1Name}</p>
          <p className="text-xs text-blue-300/60">{t1Correct} صحيح هذه الجولة</p>
        </div>
        <p className={`font-black text-4xl ${t1Leads ? 'text-yellow-300' : 'text-white'}`}>{t1Score}</p>
      </div>

      <div className="flex flex-col items-center justify-center gap-1 px-1">
        <p className={`font-black text-xl ${tied ? 'text-yellow-300' : diff <= 3 ? 'text-orange-300' : 'text-red-400'}`}>
          {tied ? '=' : diff}
        </p>
        <p className="text-muted-foreground text-[10px]">فارق</p>
      </div>

      <div className={`flex-1 rounded-2xl px-4 py-3 flex items-center gap-3 border-2 transition-all ${
        t2Leads ? 'border-purple-400 bg-purple-600/20' : tied ? 'border-purple-500/40 bg-purple-600/8' : 'border-purple-600/20 bg-purple-600/5'
      }`}>
        {t2Leads && <span className="text-xl">👑</span>}
        <div className="flex-1 min-w-0">
          <p className="text-purple-200 font-black text-sm truncate">{settings.team2Name}</p>
          <p className="text-xs text-purple-300/60">{t2Correct} صحيح هذه الجولة</p>
        </div>
        <p className={`font-black text-4xl ${t2Leads ? 'text-yellow-300' : 'text-white'}`}>{t2Score}</p>
      </div>
    </div>
  );
}

// ── Top 3 Leaderboard ──
function TopThree({ players, isTeams, settings }: { players: Map<string, Player>; isTeams: boolean; settings: GameSettings }) {
  const sorted = Array.from(players.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (sorted.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card/50 py-10 text-center">
        <p className="text-muted-foreground font-bold text-lg">لا يوجد مشاركون بعد</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {sorted.map((p, i) => {
        const cfg = RANK_CONFIG[i];
        const teamColor = p.team === 1 ? 'text-blue-400' : p.team === 2 ? 'text-purple-400' : '';

        return (
          <div
            key={p.id}
            className={`flex items-center gap-4 px-5 py-4 rounded-2xl border ${cfg.rowBg} ${cfg.border}`}
          >
            {/* Rank icon badge */}
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl font-black flex-shrink-0 ${cfg.badgeBg} ${cfg.badgeText}`}>
              {cfg.icon}
            </div>

            {/* Name + team */}
            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className={`font-black truncate leading-tight ${cfg.nameText} ${cfg.size}`}>
                {p.name}
              </span>
              <div className="flex items-center gap-2">
                {p.isCorrect && (
                  <span className="text-emerald-400 font-black text-sm">✓ صحيح</span>
                )}
                {isTeams && p.team && (
                  <span className={`text-sm font-bold ${teamColor}`}>
                    {p.team === 1 ? settings.team1Name : settings.team2Name}
                  </span>
                )}
              </div>
            </div>

            {/* Score */}
            <span className={`font-black flex-shrink-0 ${cfg.scoreText} ${cfg.scoreSize}`}>{p.score}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Fastest 5 on current question (deduplicated by name) ──
function FastestFive({ players, questionStartTime }: { players: Map<string, Player>; questionStartTime: number }) {
  const seenNames = new Set<string>();
  const answered = Array.from(players.values())
    .filter(p => p.answeredAt != null)
    .sort((a, b) => (a.answeredAt ?? 0) - (b.answeredAt ?? 0))
    .filter(p => {
      const key = p.name.trim().toLowerCase();
      if (seenNames.has(key)) return false;
      seenNames.add(key);
      return true;
    })
    .slice(0, 5);

  if (answered.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card/50 py-8 text-center">
        <p className="text-muted-foreground font-bold">لم يجب أحد على هذا السؤال بعد</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {answered.map((p, i) => {
        const cfg = SPEED_CONFIG[i] ?? SPEED_CONFIG[SPEED_CONFIG.length - 1];
        const elapsed = questionStartTime > 0
          ? ((p.answeredAt! - questionStartTime) / 1000).toFixed(1)
          : null;

        return (
          <div
            key={p.id}
            className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border ${cfg.rowBg} ${cfg.border}`}
          >
            {/* Speed icon + rank */}
            <div className="w-9 h-9 rounded-xl bg-black/20 flex items-center justify-center text-xl flex-shrink-0">
              {cfg.icon}
            </div>

            {/* Name */}
            <div className="flex-1 min-w-0">
              <p className={`font-black text-xl truncate leading-tight ${cfg.nameText}`}>{p.name}</p>
              <p className={`text-xs font-bold ${cfg.timeText}`}>{cfg.label}</p>
            </div>

            {/* Time + correct */}
            <div className="flex flex-col items-end flex-shrink-0 gap-0.5">
              {elapsed && (
                <span className={`font-black text-lg ${cfg.timeText}`}>{elapsed}ث</span>
              )}
              <span className={`font-black text-sm ${p.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
                {p.isCorrect ? '✓ صحيح' : '✗ خطأ'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Main screen ──
export function TeamScoreScreen({ players, settings, questionIndex, totalQuestions, questionStartTime, onNext }: Props) {
  const isLast = questionIndex + 1 >= totalQuestions;
  const isTeams = settings.gameMode !== 'followers';

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-blue-500/5 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-60 h-60 rounded-full bg-purple-500/5 blur-3xl" />
      </div>

      <div className="w-full max-w-md mx-auto relative z-10 flex flex-col gap-4">

        {/* Header */}
        <div className="text-center pt-3 pb-1">
          <div className="flex items-center justify-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <span className="text-yellow-400 font-black text-xl">نتيجة الجولة</span>
            <Trophy className="w-5 h-5 text-yellow-400" />
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">
            بعد السؤال {questionIndex + 1} من {totalQuestions}
          </p>
        </div>

        {/* Teams compact score — teams mode only */}
        {isTeams && <TeamsHeader players={players} settings={settings} />}

        {/* ── Section 1: Top 3 leaderboard ── */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 px-1">
            <Crown className="w-5 h-5 text-yellow-400" />
            <h2 className="text-white font-black text-xl">الثلاثة الأوائل</h2>
            <span className="text-muted-foreground text-sm font-bold">(النقاط الكلية)</span>
          </div>
          <TopThree players={players} isTeams={isTeams} settings={settings} />
        </div>

        {/* ── Section 2: Fastest 5 ── */}
        <div className="flex flex-col gap-2 mt-1">
          <div className="flex items-center gap-2 px-1">
            <Zap className="w-5 h-5 text-orange-400" />
            <h2 className="text-white font-black text-lg">أسرع خمسة على السؤال</h2>
          </div>
          <FastestFive players={players} questionStartTime={questionStartTime} />
        </div>

        {/* Next button */}
        <button
          onClick={onNext}
          data-testid="button-next-question-from-score"
          className="w-full py-5 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xl font-black flex items-center justify-center gap-3 active:scale-[0.97] transition-transform shadow-lg pulse-blue mt-2"
        >
          <ArrowLeft className="w-6 h-6" />
          {isLast ? 'عرض النتائج النهائية' : 'إظهار السؤال التالي'}
        </button>

      </div>
    </div>
  );
}
