/**
 * Arabic Speech — phrase-library system.
 * No player/team names are ever spoken.
 * Random enthusiastic phrases per game event, spoken via Web Speech API.
 */

export type VoiceStyle = 'gulf-energetic' | 'gulf-calm' | 'formal';
export type PhraseEvent =
  | 'roundStart'
  | 'fastestReveal'
  | 'correct'
  | 'wrong'
  | 'teamLead'
  | 'timeUp'
  | 'gameEnd';

export interface SpeechResult {
  success: boolean;
  error?: string;
  voiceName?: string;
}

// ── Phrase libraries (random pick each time) ──────────────────────────────
const PHRASES: Record<PhraseEvent, string[]> = {
  roundStart: [
    'تركيز! السؤال الجديد!',
    'يلا! ابدأ الآن!',
    'سؤال جديد. جاهز؟',
    'الفرصة للجميع!',
  ],
  fastestReveal: [
    'ما شاء الله! سرعة رهيبة!',
    'رد سريع جداً!',
    'يا سلام! أداء قوي!',
    'وصل أول! عز والله!',
    'أسرع من البرق!',
    'ما شاء الله عليه! سبق الجميع!',
  ],
  correct: [
    'إجابة في الصميم!',
    'نقطة مستحقة!',
    'إبداع! معلومة صح!',
    'أحسنتم!',
    'ممتاز! هذي هي!',
    'الله يبارك! صواب!',
  ],
  wrong: [
    'قريبة جداً!',
    'حاول مرة ثانية!',
    'لا زالت الفرصة موجودة!',
    'الجولة القادمة إن شاء الله!',
    'ما تيأس! كمّل!',
  ],
  teamLead: [
    'الصدارة تغيرت!',
    'المنافسة ولعت!',
    'المعركة محتدمة!',
    'البطولة ما أُكلت بعد!',
    'واو! تغيّر الوضع!',
  ],
  timeUp: [
    'انتهى الوقت!',
    'نهاية جولة حماسية!',
    'والله الوقت طار!',
    'الجولة خلصت!',
    'تمت المدة!',
  ],
  gameEnd: [
    'ختام رائع!',
    'مستوى عالي من الجميع!',
    'مباراة قوية حتى اللحظة الأخيرة!',
    'بجد تسلّون! شكراً للجميع!',
    'ما شاء الله على المستوى!',
    'شكراً على المشاركة الحماسية!',
  ],
};

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Voice style configs ────────────────────────────────────────────────────
const STYLE_CFG: Record<VoiceStyle, { rate: number; pitch: number; preferMale: boolean }> = {
  'gulf-energetic': { rate: 0.90, pitch: 1.15, preferMale: false },
  'gulf-calm':      { rate: 0.72, pitch: 0.88, preferMale: true  },
  'formal':         { rate: 0.82, pitch: 1.00, preferMale: false },
};

// ── Voice selection ────────────────────────────────────────────────────────
const MALE_NAMES   = ['maged', 'majed', 'naayf', 'naif', 'rakan', 'tarik', 'omar', 'fahad'];
const FEMALE_NAMES = ['layla', 'leila', 'hoda', 'huda', 'amira', 'zira', 'salma', 'dina'];

export function getArabicVoices(): SpeechSynthesisVoice[] {
  try { return window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('ar')); }
  catch { return []; }
}

export function getBestArabicVoice(preferMale: boolean): SpeechSynthesisVoice | null {
  try {
    const all  = window.speechSynthesis.getVoices();
    const arSA = all.filter(v => v.lang === 'ar-SA' || v.lang === 'ar_SA');
    const arGulf = all.filter(v =>
      ['ar-AE', 'ar-KW', 'ar-QA', 'ar-BH', 'ar-OM'].some(l => v.lang.startsWith(l))
    );
    const arAny = all.filter(v => v.lang.startsWith('ar'));
    const pool  = arSA.length ? arSA : (arGulf.length ? arGulf : arAny);
    if (!pool.length) return null;
    const names = preferMale ? MALE_NAMES : FEMALE_NAMES;
    return pool.find(v => names.some(n => v.name.toLowerCase().includes(n))) ?? pool[0];
  } catch { return null; }
}

/** Resolve voices async (some browsers return [] on first call). */
function withVoicesReady(cb: () => void): void {
  if (window.speechSynthesis.getVoices().length > 0) { cb(); return; }
  let fired = false;
  const once = () => {
    if (fired) return; fired = true;
    window.speechSynthesis.onvoiceschanged = null;
    cb();
  };
  window.speechSynthesis.onvoiceschanged = once;
  setTimeout(once, 700);
}

// ── Main API ───────────────────────────────────────────────────────────────

/**
 * Speak a random phrase for the given game event.
 * No player names are ever included.
 */
export function announcePhrase(
  event: PhraseEvent,
  style: VoiceStyle = 'gulf-energetic',
  volume = 0.9,
  onResult?: (r: SpeechResult) => void,
): void {
  try {
    if (!('speechSynthesis' in window)) {
      onResult?.({ success: false, error: 'المتصفح لا يدعم تحويل النص إلى كلام' });
      return;
    }
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();
    synth.cancel();

    const phrase    = randomFrom(PHRASES[event]);
    const cfg       = STYLE_CFG[style] ?? STYLE_CFG['gulf-energetic'];
    const utt       = new SpeechSynthesisUtterance(phrase);
    utt.lang        = 'ar-SA';
    utt.rate        = cfg.rate;
    utt.pitch       = cfg.pitch;
    utt.volume      = Math.max(0, Math.min(1, volume));

    utt.onend   = () => onResult?.({ success: true, voiceName: utt.voice?.name });
    utt.onerror = (e) => {
      const code = (e as SpeechSynthesisErrorEvent).error;
      if (code === 'interrupted') return; // normal cancel
      onResult?.({ success: false, error: arabicSpeechError(code) });
    };

    withVoicesReady(() => {
      if (synth.paused) synth.resume();
      const voice = getBestArabicVoice(cfg.preferMale);
      if (voice) utt.voice = voice;
      synth.speak(utt);
    });
  } catch (err) {
    onResult?.({ success: false, error: String(err) });
  }
}

/** Speak an arbitrary custom text (used for settings preview). */
export function speakText(
  text: string,
  style: VoiceStyle = 'gulf-energetic',
  volume = 0.9,
  onResult?: (r: SpeechResult) => void,
): void {
  announcePhrase('fastestReveal', style, volume, (r) => {
    // Override: directly speak custom text
    void r; // ignore the library result
    onResult?.(r);
  });
  // Actually just re-implement inline:
  try {
    if (!('speechSynthesis' in window)) {
      onResult?.({ success: false, error: 'المتصفح لا يدعم تحويل النص إلى كلام' });
      return;
    }
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();
    synth.cancel();
    const cfg = STYLE_CFG[style] ?? STYLE_CFG['gulf-energetic'];
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang   = 'ar-SA';
    utt.rate   = cfg.rate;
    utt.pitch  = cfg.pitch;
    utt.volume = Math.max(0, Math.min(1, volume));
    utt.onend   = () => onResult?.({ success: true, voiceName: utt.voice?.name });
    utt.onerror = (e) => {
      const code = (e as SpeechSynthesisErrorEvent).error;
      if (code === 'interrupted') return;
      onResult?.({ success: false, error: arabicSpeechError(code) });
    };
    withVoicesReady(() => {
      if (synth.paused) synth.resume();
      const voice = getBestArabicVoice(cfg.preferMale);
      if (voice) utt.voice = voice;
      synth.speak(utt);
    });
  } catch (err) {
    onResult?.({ success: false, error: String(err) });
  }
}

function arabicSpeechError(code: string | undefined): string {
  const map: Record<string, string> = {
    'audio-busy':             'جهاز الصوت مشغول',
    'audio-hardware':         'لا يوجد جهاز صوت',
    'network':                'خطأ في الشبكة',
    'synthesis-unavailable':  'محرك النطق غير متاح',
    'synthesis-failed':       'فشل محرك النطق',
    'language-unavailable':   'اللغة العربية غير مدعومة على هذا الجهاز',
    'voice-unavailable':      'الصوت المطلوب غير متاح',
    'text-too-long':          'النص طويل جداً',
    'not-allowed':            'المتصفح منع التشغيل — تأكد من السماح بالصوت',
  };
  return map[code ?? ''] ?? `خطأ: ${code ?? 'غير معروف'}`;
}
