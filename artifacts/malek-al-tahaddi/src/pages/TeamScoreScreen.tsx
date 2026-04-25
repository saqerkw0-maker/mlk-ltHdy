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

// ── Rank styling for top 10 ──
const RANK_CONFIG = [
  { badgeBg: 'bg-yellow-400',    badgeText: 'text-black',     rowBg: 'bg-yellow-400/15', border: 'border-yellow-400/50', nameText: 'text-yellow-200',   scoreText: 'text-yellow-300',  icon: '👑', size: 'text-2xl', scoreSize: 'text-3xl' },
  { badgeBg: 'bg-gray-300',      badgeText: 'text-gray-900',  rowBg: 'bg-gray-300/10',   border: 'border-gray-300/40',   nameText: 'text-gray-200',     scoreText: 'text-gray-200',    icon: '🥈', size: 'text-xl',  scoreSize: 'text-2xl' },
  { badgeBg: 'bg-orange-500',    badgeText: 'text-white',     rowBg: 'bg-orange-500/12', border: 'border-orange-500/40', nameText: 'text-orange-200',   scoreText: 'text-orange-300',  icon: '🥉', size: 'text-xl',  scoreSize: 'text-2xl' },
  { badgeBg: 'bg-blue-500',      badgeText: 'text-white',     rowBg: 'bg-blue-600/10',   border: 'border-blue-500/25',   nameText: 'text-blue-200',     scoreText: 'text-blue-300',    icon: '',   size: 'text-lg',  scoreSize: 'text-xl'  },
  { badgeBg: 'bg-purple-500',    badgeText: 'text-white',     rowBg: 'bg-purple-600/10', border: 'border-purple-500/25', nameText: 'text-purple-200',   scoreText: 'text-purple-300',  icon: '',   size: 'text-lg',  scoreSize: 'text-xl'  },
  { badgeBg: 'bg-emerald-500',   badgeText: 'text-white',     rowBg: 'bg-emerald-600/10',border: 'border-emerald-500/25',nameText: 'text-emerald-200',  scoreText: 'text-emerald-300', icon: '',   size: 'text-lg',  scoreSize: 'text-xl'  },
  { badgeBg: 'bg-pink-500',      badgeText: 'text-white',     rowBg: 'bg-pink-600/10',   border: 'border-pink-500/25',   nameText: 'text-pink-200',     scoreText: 'text-pink-300',    icon: '',   size: 'text-lg',  scoreSize: 'text-xl'  },
  { badgeBg: 'bg-cyan-500',      badgeText: 'text-white',     rowBg: 'bg-cyan-600/10',   border: 'border-cyan-500/25',   nameText: 'text-cyan-200',     scoreText: 'text-cyan-300',    icon: '',   size: 'text-lg',  scoreSize: 'text-xl'  },
  { badgeBg: 'bg-rose-500',      badgeText: 'text-white',     rowBg: 'bg-rose-600/10',   border: 'border-rose-500/25',   nameText: 'text-rose-200',     scoreText: 'text-rose-300',    icon: '',   size: 'text-base',scoreSize: 'text-lg'  },
  { badgeBg: 'bg-indigo-500',    badgeText: 'text-white',     rowBg: 'bg-indigo-600/10', border: 'border-indigo-500/25', nameText: 'text-indigo-200',   scoreText: 'text-indigo-300',  icon: '',   size: 'text-base',scoreSize: 'text-lg'  },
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

// ── Top 10 Leaderboard ──
function TopTen({ players, isTeams, settings }: { players: Map<string, Player>; isTeams: boolean; settings: GameSettings }) {
  const sorted = Array.from(players.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  if (sorted.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card/50 py-8 text-center">
        <p className="text-muted-foreground font-bold">لا يوجد مشاركون بعد</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {sorted.map((p, i) => {
        const cfg = RANK_CONFIG[i] ?? RANK_CONFIG[RANK_CONFIG.length - 1];
        const isTop3 = i < 3;
        const teamColor = p.team === 1 ? 'text-blue-400' : p.team === 2 ? 'text-purple-400' : '';

        return (
          <div
            key={p.id}
            className={`flex items-center gap-3 px-4 rounded-2xl border ${cfg.rowBg} ${cfg.border} ${isTop3 ? 'py-3.5' : 'py-2.5'}`}
          >
            {/* Rank badge */}
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black flex-shrink-0 ${cfg.badgeBg} ${cfg.badgeText} ${isTop3 ? 'text-base' : 'text-sm'}`}>
              {cfg.icon || (i + 1)}
            </div>

            {/* Name + team */}
            <div className="flex-1 min-w-0 flex flex-col">
              <span className={`font-black truncate leading-tight ${cfg.nameText} ${cfg.size}`}>
                {p.name}
                {p.isCorrect && <span className="text-emerald-400 mr-1.5 text-sm">✓</span>}
              </span>
              {isTeams && p.team && (
                <span className={`text-xs font-bold ${teamColor}`}>
                  {p.team === 1 ? settings.team1Name : settings.team2Name}
                </span>
              )}
            </div>

            {/* Score */}
            <span className={`font-black flex-shrink-0 ${cfg.scoreText} ${cfg.scoreSize}`}>{p.score}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Fastest 5 on current question ──
function FastestFive({ players, questionStartTime }: { players: Map<string, Player>; questionStartTime: number }) {
  const answered = Array.from(players.values())
    .filter(p => p.answeredAt != null)
    .sort((a, b) => (a.answeredAt ?? 0) - (b.answeredAt ?? 0))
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

        {/* ── Section 1: Top 10 leaderboard ── */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 px-1">
            <Crown className="w-5 h-5 text-yellow-400" />
            <h2 className="text-white font-black text-lg">العشرة الأوائل</h2>
            <span className="text-muted-foreground text-sm font-bold">
              (النقاط الكلية)
            </span>
          </div>
          <TopTen players={players} isTeams={isTeams} settings={settings} />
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
