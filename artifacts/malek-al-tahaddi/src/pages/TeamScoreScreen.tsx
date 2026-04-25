import { useEffect, useRef } from 'react';
import { ArrowLeft, Trophy, Zap, Crown } from 'lucide-react';
import type { Player, GameSettings } from '../types';
import { useSound } from '../hooks/useSound';

// Dynamic font size based on name length and rank position
function rankNameSize(rank: number, len: number): string {
  if (rank === 0) {
    if (len <= 7)  return 'text-4xl';
    if (len <= 11) return 'text-3xl';
    return 'text-2xl';
  }
  if (len <= 7)  return 'text-3xl';
  if (len <= 11) return 'text-2xl';
  return 'text-xl';
}

function speedNameSize(len: number): string {
  if (len <= 8)  return 'text-2xl';
  if (len <= 13) return 'text-xl';
  return 'text-lg';
}

interface Props {
  players: Map<string, Player>;
  settings: GameSettings;
  questionIndex: number;
  totalQuestions: number;
  questionStartTime: number;
  onNext: () => void;
}

// ── Pre-computed confetti particles for 1st place ──
const STARS = [
  { left: '8%',  delay: '0s',    size: 14, emoji: '✨' },
  { left: '22%', delay: '0.4s',  size: 12, emoji: '⭐' },
  { left: '38%', delay: '0.8s',  size: 16, emoji: '✨' },
  { left: '55%', delay: '0.2s',  size: 13, emoji: '🌟' },
  { left: '70%', delay: '0.6s',  size: 11, emoji: '✨' },
  { left: '85%', delay: '1.0s',  size: 14, emoji: '⭐' },
];

// ── Rank styling for top 3 ──
const RANK_CONFIG = [
  { badgeBg: 'bg-yellow-400',  badgeText: 'text-black',    rowBg: 'bg-yellow-400/18', border: 'border-yellow-400/60', nameText: 'text-yellow-100', scoreText: 'text-yellow-300', icon: '👑', size: 'text-3xl', scoreSize: 'text-4xl' },
  { badgeBg: 'bg-slate-300',   badgeText: 'text-slate-900',rowBg: 'bg-slate-300/12',  border: 'border-slate-300/50',  nameText: 'text-slate-100',  scoreText: 'text-slate-200',  icon: '🥈', size: 'text-2xl', scoreSize: 'text-3xl' },
  { badgeBg: 'bg-orange-500',  badgeText: 'text-white',    rowBg: 'bg-orange-500/15', border: 'border-orange-500/50', nameText: 'text-orange-100', scoreText: 'text-orange-300', icon: '🥉', size: 'text-2xl', scoreSize: 'text-3xl' },
];

// ── Speed rank styling for fastest 5 ──
const SPEED_CONFIG = [
  { icon: '🚀', label: 'الأسرع', rowBg: 'bg-red-500/15',    border: 'border-red-400/40',    nameText: 'text-red-100',    timeText: 'text-red-300',    scoreText: 'text-red-200'    },
  { icon: '⚡', label: 'الثاني', rowBg: 'bg-yellow-500/12', border: 'border-yellow-400/30', nameText: 'text-yellow-100', timeText: 'text-yellow-300', scoreText: 'text-yellow-200' },
  { icon: '🔥', label: 'الثالث', rowBg: 'bg-orange-500/12', border: 'border-orange-400/30', nameText: 'text-orange-100', timeText: 'text-orange-300', scoreText: 'text-orange-200' },
  { icon: '💨', label: 'الرابع', rowBg: 'bg-blue-500/12',   border: 'border-blue-400/30',   nameText: 'text-blue-100',   timeText: 'text-blue-300',   scoreText: 'text-blue-200'   },
  { icon: '⭐', label: 'الخامس', rowBg: 'bg-purple-500/12', border: 'border-purple-400/30', nameText: 'text-purple-100', timeText: 'text-purple-300', scoreText: 'text-purple-200' },
];

// ── Arabic voice announcement ──
type VoiceStyle = 'default' | 'gulf-male' | 'gulf-energetic';

/** Pick the best Arabic voice: prefer ar-SA (Gulf/Saudi), then any ar-* voice */
function getBestArabicVoice(preferMale: boolean): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const arSA  = voices.filter(v => v.lang === 'ar-SA' || v.lang === 'ar_SA');
  const arAny = voices.filter(v => v.lang.startsWith('ar'));
  const pool  = arSA.length > 0 ? arSA : arAny;
  if (pool.length === 0) return null;

  if (preferMale) {
    const maleKeys = ['maged', 'majed', 'naayf', 'naif', 'omar', 'fahad', 'male', 'man'];
    const maleVoice = pool.find(v => maleKeys.some(k => v.name.toLowerCase().includes(k)));
    if (maleVoice) return maleVoice;
  }
  return pool[0];
}

function announceArabic(winnerName: string, style: VoiceStyle = 'default') {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const cfg: Record<VoiceStyle, { text: string; rate: number; pitch: number; preferMale: boolean }> = {
      'default': {
        text: `الأسرع في الإجابة هو ${winnerName}`,
        rate: 0.82,
        pitch: 1.05,
        preferMale: false,
      },
      'gulf-male': {
        text: `الأسرع في الإجابة هو ${winnerName}`,
        rate: 0.73,
        pitch: 0.87,
        preferMale: true,
      },
      'gulf-energetic': {
        text: `يا جماعة! الأسرع في الإجابة هو ${winnerName}! مبروك!`,
        rate: 0.93,
        pitch: 1.18,
        preferMale: false,
      },
    };

    const { text, rate, pitch, preferMale } = cfg[style] ?? cfg['default'];
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang   = 'ar-SA';
    utterance.rate   = rate;
    utterance.pitch  = pitch;
    utterance.volume = 1;

    // Assign best available voice; if voices not loaded yet, try after a short delay
    const doSpeak = () => {
      const voice = getBestArabicVoice(preferMale);
      if (voice) utterance.voice = voice;
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      doSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        doSpeak();
      };
      // Fallback if onvoiceschanged never fires (some browsers)
      setTimeout(doSpeak, 400);
    }
  } catch {}
}

// ── Get fastest player (deduplicated, with answeredAt) ──
function getFastest(players: Map<string, Player>): Player | null {
  const seen = new Set<string>();
  let fastest: Player | null = null;
  Array.from(players.values())
    .filter(p => p.answeredAt != null)
    .sort((a, b) => (a.answeredAt ?? 0) - (b.answeredAt ?? 0))
    .forEach(p => {
      const key = p.name.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      if (!fastest) fastest = p;
    });
  return fastest;
}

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
        const isFirst = i === 0;
        const teamColor = p.team === 1 ? 'text-blue-400' : p.team === 2 ? 'text-purple-400' : '';

        return (
          <div
            key={p.id}
            className={`relative flex items-center gap-4 px-5 py-4 rounded-2xl border overflow-hidden ${cfg.rowBg} ${cfg.border} ${isFirst ? 'first-place-glow' : ''}`}
          >
            {/* Floating stars — 1st place only */}
            {isFirst && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
                {STARS.map((s, si) => (
                  <span
                    key={si}
                    className="absolute bottom-1 text-xs star-rise"
                    style={{ left: s.left, fontSize: s.size, animationDelay: s.delay }}
                  >
                    {s.emoji}
                  </span>
                ))}
              </div>
            )}

            {/* Rank badge */}
            <div className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center text-2xl font-black flex-shrink-0 ${cfg.badgeBg} ${cfg.badgeText} ${isFirst ? 'pulse-gold' : ''}`}>
              {cfg.icon}
            </div>

            {/* Name + team */}
            <div className="relative z-10 flex-1 min-w-0 flex flex-col gap-1">
              <span className={`name-champ ${cfg.nameText} ${rankNameSize(i, p.name.length)} ${isFirst ? 'shimmer-gold' : ''}`}>
                {p.name}
              </span>
              <div className="flex items-center gap-2">
                {p.isCorrect && <span className="text-emerald-400 font-black text-sm">✓ صحيح</span>}
                {isTeams && p.team && (
                  <span className={`text-sm font-bold ${teamColor}`}>
                    {p.team === 1 ? settings.team1Name : settings.team2Name}
                  </span>
                )}
              </div>
            </div>

            {/* Score */}
            <span className={`relative z-10 font-black flex-shrink-0 ${cfg.scoreText} ${cfg.scoreSize}`}>{p.score}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Fastest 5 (deduplicated by name) ──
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
        <p className="text-muted-foreground font-bold">لم يُجب أحد بعد</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {answered.map((p, i) => {
        const cfg = SPEED_CONFIG[i] ?? SPEED_CONFIG[SPEED_CONFIG.length - 1];
        const elapsed = questionStartTime > 0
          ? ((p.answeredAt! - questionStartTime) / 1000).toFixed(1)
          : null;

        return (
          <div
            key={p.id}
            className={`flex items-center gap-3 px-4 py-4 rounded-2xl border ${cfg.rowBg} ${cfg.border}`}
          >
            {/* Speed icon */}
            <div className="w-10 h-10 rounded-xl bg-black/25 flex items-center justify-center text-2xl flex-shrink-0">
              {cfg.icon}
            </div>

            {/* Name + label */}
            <div className="flex-1 min-w-0">
              <p className={`name-champ ${cfg.nameText} ${speedNameSize(p.name.length)}`}>{p.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-xs font-black ${cfg.timeText}`}>{cfg.label}</span>
                {elapsed && (
                  <span className={`text-xs font-bold ${cfg.timeText} opacity-75`}>{elapsed} ث</span>
                )}
              </div>
            </div>

            {/* Score + correct */}
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
              <span className={`font-black text-2xl ${cfg.scoreText}`}>{p.score}</span>
              <span className={`font-black text-xs ${p.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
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
  const { play } = useSound(settings);

  // SFX + voice announcement for fastest player
  const customAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!settings.soundEnabled) return;
    const fastest = getFastest(players);
    if (!fastest) return;

    // ① SFX fires first (dramatic reveal sound)
    const sfxDelay = setTimeout(() => play('fastestReveal'), 600);

    // ② Voice fires after the SFX build-up (~1s into the SFX)
    const voiceDelay = setTimeout(() => {
      const voiceSource    = settings.voiceSource    ?? 'browser';
      const customVoiceData = settings.customVoiceData ?? '';

      if (voiceSource !== 'browser' && customVoiceData) {
        const audio = new Audio(customVoiceData);
        audio.volume = Math.max(0, Math.min(1, settings.soundVolume ?? 0.72));
        customAudioRef.current = audio;
        audio.play().catch(() =>
          announceArabic(fastest.name, (settings.voiceStyle ?? 'default') as VoiceStyle)
        );
        audio.onended = () => {
          setTimeout(() =>
            announceArabic(fastest.name, (settings.voiceStyle ?? 'default') as VoiceStyle)
          , 150);
        };
      } else {
        announceArabic(fastest.name, (settings.voiceStyle ?? 'default') as VoiceStyle);
      }
    }, 1500);

    return () => {
      clearTimeout(sfxDelay);
      clearTimeout(voiceDelay);
      if (customAudioRef.current) {
        customAudioRef.current.pause();
        customAudioRef.current = null;
      }
      try { window.speechSynthesis?.cancel(); } catch {}
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

        {/* Teams score bar — teams mode only */}
        {isTeams && <TeamsHeader players={players} settings={settings} />}

        {/* ── Section 1: الثلاثة الأوائل ── */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 px-1">
            <Crown className="w-5 h-5 text-yellow-400" />
            <h2 className="text-white font-black text-xl">الثلاثة الأوائل</h2>
            <span className="text-muted-foreground text-sm font-bold">(النقاط الكلية)</span>
          </div>
          <TopThree players={players} isTeams={isTeams} settings={settings} />
        </div>

        {/* ── Section 2: أسرع خمسة ── */}
        <div className="flex flex-col gap-2 mt-1">
          <div className="flex items-center gap-2 px-1">
            <Zap className="w-5 h-5 text-orange-400" />
            <h2 className="text-white font-black text-xl">أسرع خمسة على السؤال</h2>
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
