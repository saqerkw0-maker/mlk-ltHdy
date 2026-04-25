/**
 * Arabic Speech Synthesis utility
 *
 * Handles best-voice selection, mobile resume-unlock, async voice loading,
 * volume control, error callbacks, and clear status reporting.
 */

export type VoiceStyle = 'default' | 'gulf-male' | 'gulf-energetic';

export interface SpeechResult {
  success: boolean;
  error?: string;
  voiceName?: string;
  noVoices?: boolean;
}

// ── Known Arabic TTS voice name fragments (lower-case) ─────────────────────
const MALE_FRAGMENTS   = ['maged', 'majed', 'naayf', 'naif', 'rakan', 'tarik', 'omar', 'fahad'];
const FEMALE_FRAGMENTS = ['layla', 'leila', 'hoda', 'huda', 'amira', 'zira', 'salma', 'dina'];

// ── Voice queries ───────────────────────────────────────────────────────────

export function getArabicVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('ar'));
  } catch { return []; }
}

export function getBestArabicVoice(preferMale: boolean): SpeechSynthesisVoice | null {
  try {
    const all   = window.speechSynthesis.getVoices();
    const arSA  = all.filter(v => v.lang === 'ar-SA' || v.lang === 'ar_SA');
    const arGulf = all.filter(v => ['ar-AE', 'ar-KW', 'ar-QA', 'ar-BH', 'ar-OM'].includes(v.lang));
    const arAny = all.filter(v => v.lang.startsWith('ar'));

    // Priority: Saudi > Gulf > any Arabic
    const pool = arSA.length > 0 ? arSA : (arGulf.length > 0 ? arGulf : arAny);
    if (pool.length === 0) return null;

    const fragments = preferMale ? MALE_FRAGMENTS : FEMALE_FRAGMENTS;
    const byGender  = pool.find(v => fragments.some(f => v.name.toLowerCase().includes(f)));
    return byGender ?? pool[0];
  } catch { return null; }
}

/**
 * Load voices asynchronously and call `cb` when ready.
 * Works around browsers that return empty getVoices() on first call.
 */
function withVoicesLoaded(cb: () => void): void {
  if (window.speechSynthesis.getVoices().length > 0) {
    cb();
    return;
  }
  let fired = false;
  const once = () => {
    if (fired) return;
    fired = true;
    window.speechSynthesis.onvoiceschanged = null;
    cb();
  };
  window.speechSynthesis.onvoiceschanged = once;
  // Fallback: some browsers never fire onvoiceschanged
  setTimeout(once, 700);
}

// ── Per-style config ────────────────────────────────────────────────────────
const STYLE_CFG: Record<VoiceStyle, {
  buildText: (name: string) => string;
  rate: number;
  pitch: number;
  preferMale: boolean;
}> = {
  'default': {
    buildText:  n => `الأسرع في الإجابة هو ${n}`,
    rate: 0.82, pitch: 1.05, preferMale: false,
  },
  'gulf-male': {
    buildText:  n => `الأسرع في الإجابة هو ${n}`,
    rate: 0.74, pitch: 0.88, preferMale: true,
  },
  'gulf-energetic': {
    buildText:  n => `يا جماعة! الأسرع في الإجابة هو ${n}! مبروك عليكم!`,
    rate: 0.88, pitch: 1.14, preferMale: false,
  },
};

// ── Main announce function ──────────────────────────────────────────────────

/**
 * Announce the winner/fastest player in Arabic via Web Speech API.
 *
 * @param winnerName  Display name of the player.
 * @param style       Voice style preference.
 * @param volume      0–1.
 * @param onResult    Optional callback with success/error info.
 */
export function announceArabic(
  winnerName: string,
  style: VoiceStyle = 'default',
  volume = 0.9,
  onResult?: (r: SpeechResult) => void,
): void {
  try {
    if (!('speechSynthesis' in window)) {
      onResult?.({ success: false, error: 'المتصفح لا يدعم تحويل النص إلى كلام', noVoices: true });
      return;
    }

    const synth = window.speechSynthesis;

    // Resume if paused (critical for mobile Safari after tab-switch etc.)
    if (synth.paused) synth.resume();

    // Cancel any pending speech so ours comes first
    synth.cancel();

    const cfg        = STYLE_CFG[style] ?? STYLE_CFG['default'];
    const text       = cfg.buildText(winnerName);
    const utterance  = new SpeechSynthesisUtterance(text);
    utterance.lang   = 'ar-SA';
    utterance.rate   = cfg.rate;
    utterance.pitch  = cfg.pitch;
    utterance.volume = Math.max(0, Math.min(1, volume));

    utterance.onend   = () => {
      const voice = utterance.voice;
      onResult?.({ success: true, voiceName: voice?.name });
    };
    utterance.onerror = (evt) => {
      // 'interrupted' is not a real failure (e.g. cancel() called)
      if ((evt as SpeechSynthesisErrorEvent).error === 'interrupted') return;
      onResult?.({
        success: false,
        error: translateSpeechError((evt as SpeechSynthesisErrorEvent).error),
      });
    };

    withVoicesLoaded(() => {
      // Resume one more time right before speaking (prevents silent fail on Chrome Android)
      if (synth.paused) synth.resume();
      const voice = getBestArabicVoice(cfg.preferMale);
      if (voice) utterance.voice = voice;
      synth.speak(utterance);
    });

  } catch (err) {
    onResult?.({ success: false, error: String(err) });
  }
}

// ── Helper: translate Web Speech error codes to Arabic ─────────────────────
function translateSpeechError(code: string | undefined): string {
  const map: Record<string, string> = {
    'audio-busy':          'جهاز الصوت مشغول',
    'audio-hardware':      'لا يوجد جهاز صوت',
    'network':             'خطأ في الشبكة',
    'synthesis-unavailable': 'محرك النطق غير متاح',
    'synthesis-failed':    'فشل محرك النطق',
    'language-unavailable': 'اللغة العربية غير مدعومة على هذا الجهاز',
    'voice-unavailable':   'الصوت المطلوب غير متاح',
    'text-too-long':       'النص طويل جداً',
    'invalid-argument':    'خطأ في المعطيات',
    'not-allowed':         'المتصفح لا يسمح بتشغيل الصوت — افتح الإعدادات وأعطِ الإذن',
  };
  return map[code ?? ''] ?? `خطأ: ${code ?? 'غير معروف'}`;
}
