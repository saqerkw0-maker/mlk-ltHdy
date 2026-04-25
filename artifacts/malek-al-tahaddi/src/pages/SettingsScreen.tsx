import { useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX, Clock, Hash, Trophy, Users, ImageIcon, Eye, EyeOff, CheckCircle, Gamepad2, MessageSquare, Mic, Play, Square, Trash2, Upload, ChevronDown, ChevronUp, Music2 } from 'lucide-react';
import type { GameSettings, SfxEvent } from '../types';

const SFX_META: { key: SfxEvent; label: string; emoji: string }[] = [
  { key: 'roundStart',    label: 'بداية الجولة',       emoji: '🚀' },
  { key: 'correct',       label: 'إجابة صحيحة',        emoji: '✅' },
  { key: 'wrong',         label: 'إجابة خاطئة',        emoji: '❌' },
  { key: 'fastestReveal', label: 'إعلان الأسرع',       emoji: '⚡' },
  { key: 'winner',        label: 'فوز المركز الأول',   emoji: '🏆' },
  { key: 'gameEnd',       label: 'نهاية المسابقة',      emoji: '🎊' },
];

interface Props {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
}

/** Compress image data URL to max 512px wide, 80% JPEG quality */
function compressImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 512;
      const ratio = Math.min(1, MAX / Math.max(img.width, img.height));
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(dataUrl); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// ── Small helper: preview + clear buttons for custom voice ──
function VoicePreviewActions({
  isPlaying, onPreview, onClear,
  extraLabel, onExtra,
}: {
  isPlaying: boolean;
  onPreview: () => void;
  onClear: () => void;
  extraLabel?: string;
  onExtra?: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        onClick={onPreview}
        disabled={isPlaying}
        className="flex-1 py-3 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-300 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
      >
        <Play className="w-4 h-4" />
        {isPlaying ? 'يتشغل...' : 'معاينة الصوت'}
      </button>
      {extraLabel && onExtra && (
        <button
          onClick={onExtra}
          className="py-3 px-3 rounded-xl bg-card border border-border text-muted-foreground font-bold text-sm active:scale-95 transition-all"
        >
          {extraLabel}
        </button>
      )}
      <button
        onClick={onClear}
        className="py-3 px-3 rounded-xl bg-red-600/10 border border-red-500/30 text-red-400 active:scale-95 transition-all"
        title="حذف الصوت المخصص"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

export function SettingsScreen({ settings, onSave, onBack }: Props) {
  const logoFileRef     = useRef<HTMLInputElement>(null);
  const audioFileRef    = useRef<HTMLInputElement>(null);
  const sfxFileRef      = useRef<HTMLInputElement>(null);
  const mediaRecRef     = useRef<MediaRecorder | null>(null);
  const chunksRef       = useRef<Blob[]>([]);
  const recTimerRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const settingsRef     = useRef(settings);
  settingsRef.current   = settings;
  const pendingSfxEvent = useRef<SfxEvent | null>(null);

  const [logoSuccess, setLogoSuccess]         = useState(false);
  const [logoLoading, setLogoLoading]         = useState(false);
  const [urlInput, setUrlInput]               = useState(
    settings.logoUrl.startsWith('data:') ? '' : settings.logoUrl
  );
  const [recState, setRecState] = useState<'idle' | 'recording' | 'done'>('idle');
  const [recTime,  setRecTime]  = useState(0);
  const [recError, setRecError] = useState('');
  const [isPlaying, setIsPlaying]             = useState(false);
  const [sfxPlaying, setSfxPlaying]           = useState<SfxEvent | null>(null);
  const [sfxOpen, setSfxOpen]                 = useState(false);

  function handleChange<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
    onSave({ ...settingsRef.current, [key]: value });
  }

  // ── Custom voice: file upload ──
  async function handleAudioFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('حجم الملف يجب ألا يتجاوز 5 ميغابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const data = ev.target?.result as string;
      onSave({ ...settingsRef.current, customVoiceData: data, voiceSource: 'file' });
    };
    reader.readAsDataURL(file);
    if (audioFileRef.current) audioFileRef.current.value = '';
  }

  // ── Custom voice: recording ──
  async function startRecording() {
    setRecError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = ev => {
          const data = ev.target?.result as string;
          onSave({ ...settingsRef.current, customVoiceData: data, voiceSource: 'recording' });
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      mediaRecRef.current = mr;
      setRecState('recording');
      setRecTime(0);
      recTimerRef.current = setInterval(() => {
        setRecTime(t => {
          if (t >= 14) { stopRecording(); return 15; }
          return t + 1;
        });
      }, 1000);
    } catch {
      setRecError('تعذّر الوصول إلى الميكروفون — تأكد من السماح للمتصفح باستخدامه');
    }
  }

  function stopRecording() {
    if (mediaRecRef.current?.state === 'recording') mediaRecRef.current.stop();
    if (recTimerRef.current) { clearInterval(recTimerRef.current); recTimerRef.current = null; }
    setRecState('done');
  }

  function previewCustomVoice() {
    if (!settingsRef.current.customVoiceData) return;
    if (previewAudioRef.current) { previewAudioRef.current.pause(); previewAudioRef.current = null; }
    const audio = new Audio(settingsRef.current.customVoiceData);
    previewAudioRef.current = audio;
    setIsPlaying(true);
    audio.onended  = () => setIsPlaying(false);
    audio.onerror  = () => setIsPlaying(false);
    audio.play().catch(() => setIsPlaying(false));
  }

  function clearCustomVoice() {
    if (previewAudioRef.current) { previewAudioRef.current.pause(); previewAudioRef.current = null; }
    setIsPlaying(false);
    setRecState('idle');
    setRecTime(0);
    onSave({ ...settingsRef.current, customVoiceData: '', voiceSource: 'browser' });
  }

  // ── Custom SFX per event ──
  function openSfxPicker(event: SfxEvent) {
    pendingSfxEvent.current = event;
    sfxFileRef.current?.click();
  }

  async function handleSfxFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file  = e.target.files?.[0];
    const event = pendingSfxEvent.current;
    if (!file || !event) return;
    if (file.size > 3 * 1024 * 1024) { alert('حجم المؤثر يجب ألا يتجاوز 3 ميغابايت'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      const data = ev.target?.result as string;
      const updated = { ...(settingsRef.current.customSfx ?? {}), [event]: data };
      onSave({ ...settingsRef.current, customSfx: updated });
    };
    reader.readAsDataURL(file);
    if (sfxFileRef.current) sfxFileRef.current.value = '';
    pendingSfxEvent.current = null;
  }

  function previewSfxEvent(event: SfxEvent) {
    const data = settingsRef.current.customSfx?.[event];
    if (!data) return;
    if (previewAudioRef.current) { previewAudioRef.current.pause(); previewAudioRef.current = null; }
    setSfxPlaying(event);
    const audio = new Audio(data);
    previewAudioRef.current = audio;
    audio.volume = Math.max(0, Math.min(1, settingsRef.current.soundVolume ?? 0.72));
    audio.onended = audio.onerror = () => setSfxPlaying(null);
    audio.play().catch(() => setSfxPlaying(null));
  }

  function clearSfxEvent(event: SfxEvent) {
    if (previewAudioRef.current && sfxPlaying === event) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setSfxPlaying(null);
    }
    const updated: Partial<Record<SfxEvent, string>> = { ...(settingsRef.current.customSfx ?? {}) };
    delete updated[event];
    onSave({ ...settingsRef.current, customSfx: updated });
  }

  async function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoLoading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const raw = ev.target?.result as string;
      const compressed = await compressImage(raw);
      onSave({ ...settingsRef.current, logoUrl: compressed, logoVisible: true });
      setLogoLoading(false);
      setLogoSuccess(true);
      setUrlInput('');
      setTimeout(() => setLogoSuccess(false), 4000);
      if (logoFileRef.current) logoFileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  }

  function handleUrlChange(val: string) {
    setUrlInput(val);
    if (!val.startsWith('data:')) {
      onSave({ ...settingsRef.current, logoUrl: val, logoVisible: val.trim().length > 0 });
    }
  }

  const hasLogo = !!settings.logoUrl;
  const hasUploadedLogo = settings.logoUrl.startsWith('data:');

  const durationOptions = [10, 15, 20, 30, 45, 60];
  const questionCountOptions = [5, 10, 15, 20];

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
      <div className="w-full max-w-md mx-auto flex flex-col gap-5">
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button onClick={onBack} data-testid="button-back" className="p-2 rounded-xl bg-card border border-border active:scale-95 transition-transform">
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-xl font-black text-white">الإعدادات</h2>
        </div>

        {/* Game Mode Selector */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 mb-1">
            <Gamepad2 className="w-4 h-4 text-yellow-400" />
            <span className="text-sm font-bold text-white">وضع اللعب</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleChange('gameMode', 'teams')}
              className={`py-4 rounded-2xl font-black text-sm flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${
                settings.gameMode !== 'followers'
                  ? 'bg-blue-600/25 border-blue-400 text-blue-200'
                  : 'bg-background border-border text-muted-foreground hover:border-blue-500/40'
              }`}
            >
              <Users className="w-6 h-6" />
              <span>الفريقين</span>
              <span className="text-xs font-bold opacity-70">فريق أ ضد فريق ب</span>
            </button>
            <button
              onClick={() => handleChange('gameMode', 'followers')}
              className={`py-4 rounded-2xl font-black text-sm flex flex-col items-center gap-2 border-2 transition-all active:scale-95 ${
                settings.gameMode === 'followers'
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'bg-background border-border text-muted-foreground hover:border-emerald-500/40'
              }`}
            >
              <MessageSquare className="w-6 h-6" />
              <span>المتابعين</span>
              <span className="text-xs font-bold opacity-70">لوحة صدارة فردية</span>
            </button>
          </div>
          <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
            {settings.gameMode === 'followers'
              ? '📲 وضع المتابعين: كل مشارك يُحسب بشكل فردي في لوحة الصدارة. الأسماء تأتي من تعليقات TikTok عبر TikFinity، أو عبر المحاكاة المحلية للاختبار.'
              : '👥 وضع الفريقين: المشاركون يُوزَّعون تلقائياً على فريقين. النقاط تُجمع لكل فريق وتُعرض بعد كل سؤال.'
            }
          </p>
        </div>

        {/* Competition name */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              <Trophy className="w-4 h-4 text-yellow-400" />
              اسم المسابقة
            </label>
            <input
              type="text"
              value={settings.competitionName}
              onChange={e => handleChange('competitionName', e.target.value)}
              data-testid="input-competition-name"
              className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="اكتب اسم المسابقة..."
            />
          </div>
        </div>

        {/* Logo section */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-muted-foreground">لوقو المسابقة</span>
          </div>

          {/* Loading state */}
          {logoLoading && (
            <div className="flex items-center gap-3 bg-blue-500/15 border border-blue-500/30 rounded-xl px-4 py-3">
              <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              <p className="text-blue-300 font-bold text-sm">جارٍ معالجة الصورة...</p>
            </div>
          )}

          {/* Success message */}
          {logoSuccess && !logoLoading && (
            <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 rounded-xl px-4 py-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <p className="text-emerald-300 font-bold text-sm">تم رفع اللوقو بنجاح — يظهر في جميع الشاشات!</p>
            </div>
          )}

          {/* Preview */}
          {hasLogo && !logoLoading && (
            <div className="flex items-center gap-4 p-4 bg-background rounded-2xl border-2 border-emerald-500/30">
              <div className="w-20 h-20 rounded-xl overflow-hidden bg-card/50 border border-border flex items-center justify-center flex-shrink-0">
                <img
                  src={settings.logoUrl}
                  alt="logo preview"
                  className="w-full h-full object-contain"
                  onError={e => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <span className="hidden text-muted-foreground text-xs text-center p-1">خطأ في تحميل الصورة</span>
              </div>
              <div className="flex-1">
                <p className="text-white text-sm font-black flex items-center gap-1.5 mb-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  {hasUploadedLogo ? 'لوقو مرفوع من الجهاز' : 'لوقو من رابط'}
                </p>
                <p className="text-muted-foreground text-xs font-bold leading-relaxed">
                  يظهر في الواجهة الرئيسية، شاشة الأسئلة، ولوحة النتائج.
                </p>
              </div>
            </div>
          )}

          {/* Upload button */}
          <button
            onClick={() => logoFileRef.current?.click()}
            disabled={logoLoading}
            className="w-full py-4 rounded-xl border-2 border-dashed border-blue-500/50 text-blue-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-600/10 active:scale-95 transition-all disabled:opacity-50"
          >
            <ImageIcon className="w-5 h-5" />
            {hasLogo ? 'استبدال اللوقو بصورة أخرى' : 'رفع لوقو من الجهاز'}
          </button>
          <input ref={logoFileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoFile} />

          {/* URL input */}
          {!hasUploadedLogo && (
            <div>
              <label className="text-xs text-muted-foreground font-bold mb-1.5 block">أو أدخل رابط اللوقو</label>
              <input
                type="url"
                value={urlInput}
                onChange={e => handleUrlChange(e.target.value)}
                className="w-full bg-background border border-input rounded-xl px-3 py-2.5 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://example.com/logo.png"
                dir="ltr"
              />
            </div>
          )}

          {/* Show/hide toggle — clearly labeled */}
          {hasLogo && (
            <button
              onClick={() => handleChange('logoVisible', !settings.logoVisible)}
              className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all active:scale-95 ${
                settings.logoVisible
                  ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                  : 'bg-background border-red-500/40 text-red-400'
              }`}
            >
              {settings.logoVisible
                ? <><Eye className="w-4 h-4" /> اللوقو ظاهر في الشاشات — اضغط للإخفاء</>
                : <><EyeOff className="w-4 h-4" /> اللوقو مخفي — اضغط للإظهار</>
              }
            </button>
          )}

          {/* Clear logo */}
          {hasLogo && (
            <button
              onClick={() => { handleChange('logoUrl', ''); setUrlInput(''); }}
              className="text-red-400 text-xs font-bold hover:text-red-300 transition-colors text-right"
            >
              ✕ حذف اللوقو نهائياً
            </button>
          )}
        </div>

        {/* Teams section — only shown in teams mode */}
        {settings.gameMode !== 'followers' && (
          <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-bold text-muted-foreground">أسماء الفريقين</span>
            </div>

            <div>
              <label className="text-xs text-muted-foreground font-bold mb-1.5 block">🔵 الفريق الأول</label>
              <input type="text" value={settings.team1Name}
                onChange={e => handleChange('team1Name', e.target.value)}
                data-testid="input-team1-name"
                className="w-full bg-background border border-blue-500/40 rounded-xl px-4 py-3 text-white font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="الفريق الأول..." />
            </div>

            <div>
              <label className="text-xs text-muted-foreground font-bold mb-1.5 block">🟣 الفريق الثاني</label>
              <input type="text" value={settings.team2Name}
                onChange={e => handleChange('team2Name', e.target.value)}
                data-testid="input-team2-name"
                className="w-full bg-background border border-purple-500/40 rounded-xl px-4 py-3 text-white font-bold text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="الفريق الثاني..." />
            </div>

            <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
              يتم توزيع اللاعبين تلقائياً على الفريقين بالتساوي. النقاط تُجمع لكل فريق وتُعرض بعد كل سؤال.
            </p>
          </div>
        )}

        {/* Timer */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              <Clock className="w-4 h-4 text-blue-400" />
              مدة السؤال (ثانية)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {durationOptions.map(d => (
                <button key={d} onClick={() => handleChange('questionDuration', d)}
                  data-testid={`button-duration-${d}`}
                  className={`py-3 rounded-xl font-black text-lg transition-all duration-200 active:scale-95 ${
                    settings.questionDuration === d
                      ? 'bg-blue-600 text-white border-2 border-blue-400'
                      : 'bg-background border border-border text-muted-foreground hover:border-blue-500/50'
                  }`}>{d}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              <Hash className="w-4 h-4 text-blue-400" />
              عدد الأسئلة
            </label>
            <div className="grid grid-cols-4 gap-2">
              {questionCountOptions.map(n => (
                <button key={n} onClick={() => handleChange('totalQuestions', n)}
                  data-testid={`button-qcount-${n}`}
                  className={`py-3 rounded-xl font-black text-lg transition-all duration-200 active:scale-95 ${
                    settings.totalQuestions === n
                      ? 'bg-blue-600 text-white border-2 border-blue-400'
                      : 'bg-background border border-border text-muted-foreground hover:border-blue-500/50'
                  }`}>{n}</button>
              ))}
            </div>
          </div>

          {/* ── Sound master toggle ── */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-blue-400" /> : <VolumeX className="w-4 h-4 text-muted-foreground" />}
              الصوت العام
            </label>
            <button
              onClick={() => handleChange('soundEnabled', !settings.soundEnabled)}
              data-testid="button-toggle-sound"
              className={`w-full py-4 rounded-xl font-black text-lg flex items-center justify-center gap-3 transition-all duration-200 active:scale-95 ${
                settings.soundEnabled ? 'bg-blue-600/20 border-2 border-blue-500 text-blue-300' : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              {settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              {settings.soundEnabled ? 'الصوت مفعّل' : 'الصوت معطّل'}
            </button>
          </div>

          {/* ── Volume + sfx controls — only when sound is ON ── */}
          {settings.soundEnabled && (
            <div className="flex flex-col gap-4">
              {/* Volume slider */}
              <div>
                <label className="flex items-center justify-between gap-2 text-sm font-bold text-muted-foreground mb-3">
                  <span className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-blue-400" />
                    مستوى الصوت
                  </span>
                  <span className="text-white font-black text-base tabular-nums">
                    {Math.round((settings.soundVolume ?? 0.72) * 100)}%
                  </span>
                </label>
                <input
                  type="range"
                  min={0} max={100}
                  value={Math.round((settings.soundVolume ?? 0.72) * 100)}
                  onChange={e => handleChange('soundVolume', Number(e.target.value) / 100)}
                  className="w-full h-2 rounded-full appearance-none cursor-pointer accent-blue-500 bg-card border border-border"
                  style={{ background: `linear-gradient(to left, #3b82f6 ${Math.round((settings.soundVolume ?? 0.72) * 100)}%, #1e293b ${Math.round((settings.soundVolume ?? 0.72) * 100)}%)` }}
                />
              </div>

              {/* SFX effects toggle */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
                  <Music2 className="w-4 h-4 text-blue-400" />
                  مؤثرات صوتية للبث
                </label>
                <button
                  onClick={() => handleChange('sfxEnabled', !(settings.sfxEnabled ?? true))}
                  className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all active:scale-95 ${
                    (settings.sfxEnabled ?? true)
                      ? 'bg-blue-600/15 border-blue-500/70 text-blue-300'
                      : 'bg-background border-border text-muted-foreground'
                  }`}
                >
                  <Music2 className="w-4 h-4" />
                  {(settings.sfxEnabled ?? true) ? 'مؤثرات البث مفعّلة' : 'مؤثرات البث معطّلة'}
                </button>
              </div>
            </div>
          )}

          {/* Voice source + style — only shown when sound is ON */}
          {settings.soundEnabled && (
            <div className="flex flex-col gap-4">

              {/* ① Source selector */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
                  <Mic className="w-4 h-4 text-purple-400" />
                  مصدر صوت الإعلان
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { key: 'browser'   as const, label: 'المتصفح', emoji: '🌐' },
                    { key: 'file'      as const, label: 'ملف صوتي', emoji: '📁' },
                    { key: 'recording' as const, label: 'تسجيل صوتي', emoji: '🎤' },
                  ] as const).map(src => (
                    <button
                      key={src.key}
                      onClick={() => handleChange('voiceSource', src.key)}
                      className={`py-3 px-2 rounded-xl font-bold text-xs flex flex-col items-center gap-1.5 border-2 transition-all active:scale-95 ${
                        (settings.voiceSource ?? 'browser') === src.key
                          ? 'bg-purple-600/25 border-purple-400 text-purple-100'
                          : 'bg-background border-border text-muted-foreground hover:border-purple-500/40'
                      }`}
                    >
                      <span className="text-xl">{src.emoji}</span>
                      <span>{src.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* ② Browser: voice style selector */}
              {(settings.voiceSource ?? 'browser') === 'browser' && (
                <div className="flex flex-col gap-2">
                  {([
                    { key: 'default'        as const, label: 'افتراضي',        sub: '"الأسرع في الإجابة هو [الاسم]"',              emoji: '🔊' },
                    { key: 'gulf-male'      as const, label: 'خليجي رجالي',    sub: 'نبرة هادئة وعميقة',                           emoji: '🎙️' },
                    { key: 'gulf-energetic' as const, label: 'خليجي حماسي',    sub: '"يا جماعة! الأسرع هو [الاسم]! مبروك!"',       emoji: '🔥' },
                  ] as const).map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => handleChange('voiceStyle', opt.key)}
                      className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center gap-3 border-2 transition-all active:scale-95 ${
                        (settings.voiceStyle ?? 'gulf-energetic') === opt.key
                          ? 'bg-purple-600/20 border-purple-400 text-purple-100'
                          : 'bg-background border-border text-muted-foreground hover:border-purple-500/40'
                      }`}
                    >
                      <span className="text-lg flex-shrink-0">{opt.emoji}</span>
                      <span className="flex-1 text-right">
                        <span className="block font-black">{opt.label}</span>
                        <span className="block text-xs opacity-70 mt-0.5">{opt.sub}</span>
                      </span>
                      {(settings.voiceStyle ?? 'gulf-energetic') === opt.key && (
                        <CheckCircle className="w-4 h-4 text-purple-400 flex-shrink-0" />
                      )}
                    </button>
                  ))}
                  <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
                    <span className="text-yellow-400 font-bold">ملاحظة:</span> جودة الصوت تعتمد على الجهاز. الأصوات الخليجية تعمل أفضل على iOS وأجهزة Mac.
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed bg-blue-500/8 rounded-xl p-3 border border-blue-500/20">
                    <span className="text-blue-300 font-bold">💡 صوت AI خليجي واقعي:</span> للحصول على صوت مذيع احترافي، سجّل جملة التقديم من خدمات مثل <span className="text-white">ElevenLabs</span> أو <span className="text-white">Murf AI</span> بصوت خليجي، ثم ارفعها بالخيار "ملف صوتي" أدناه.
                  </p>
                </div>
              )}

              {/* ③ File upload */}
              {(settings.voiceSource ?? 'browser') === 'file' && (
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => audioFileRef.current?.click()}
                    className="w-full py-4 rounded-xl border-2 border-dashed border-purple-500/50 text-purple-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-purple-600/10 active:scale-95 transition-all"
                  >
                    <span className="text-xl">📁</span>
                    {settings.customVoiceData && settings.voiceSource === 'file'
                      ? 'استبدال الملف الصوتي'
                      : 'رفع ملف صوتي (MP3, WAV, M4A…)'}
                  </button>
                  <input
                    ref={audioFileRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={handleAudioFile}
                  />

                  {settings.customVoiceData && settings.voiceSource === 'file' && (
                    <VoicePreviewActions
                      isPlaying={isPlaying}
                      onPreview={previewCustomVoice}
                      onClear={clearCustomVoice}
                    />
                  )}

                  <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
                    <span className="text-yellow-400 font-bold">تلميح:</span> سجّل جملة مثل <span className="text-white">"الأسرع في الإجابة هو"</span> ثم سيقول المتصفح اسم المشارك بعدها تلقائياً. الحد الأقصى 5 ميغابايت.
                  </p>
                </div>
              )}

              {/* ④ Recording */}
              {(settings.voiceSource ?? 'browser') === 'recording' && (
                <div className="flex flex-col gap-3">
                  {recState === 'idle' && (
                    <button
                      onClick={startRecording}
                      className="w-full py-4 rounded-xl bg-red-600/20 border-2 border-red-500/50 text-red-300 font-bold flex items-center justify-center gap-2 active:scale-95 transition-all hover:bg-red-600/30"
                    >
                      <Mic className="w-5 h-5" />
                      ابدأ التسجيل
                    </button>
                  )}

                  {recState === 'recording' && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-3 bg-red-600/15 border-2 border-red-500/60 rounded-xl px-4 py-3">
                        <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                        <span className="text-red-300 font-black flex-1">جارٍ التسجيل...</span>
                        <span className="text-red-400 font-black text-lg tabular-nums">{recTime}ث</span>
                      </div>
                      <button
                        onClick={stopRecording}
                        className="w-full py-3 rounded-xl bg-card border-2 border-red-500/40 text-red-400 font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
                      >
                        <Square className="w-4 h-4" />
                        أوقف التسجيل
                      </button>
                    </div>
                  )}

                  {recState === 'done' && settings.customVoiceData && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/40 rounded-xl px-3 py-2.5">
                        <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                        <span className="text-emerald-300 font-bold text-sm">تم حفظ التسجيل بنجاح</span>
                        <span className="text-emerald-400/60 text-xs font-bold">({recTime}ث)</span>
                      </div>
                      <VoicePreviewActions
                        isPlaying={isPlaying}
                        onPreview={previewCustomVoice}
                        onClear={clearCustomVoice}
                        extraLabel="إعادة التسجيل"
                        onExtra={() => { clearCustomVoice(); setRecState('idle'); }}
                      />
                    </div>
                  )}

                  {recError && (
                    <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                      ⚠️ {recError}
                    </p>
                  )}

                  <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
                    <span className="text-yellow-400 font-bold">تلميح:</span> قل مثلاً <span className="text-white">"الأسرع في الإجابة هو"</span> ثم سيُكمل المتصفح باسم المشارك. مدة التسجيل حتى 15 ثانية.
                  </p>
                </div>
              )}

            </div>
          )}
        </div>

        {/* ── Custom SFX per event ── */}
        <div className="card-glow rounded-2xl overflow-hidden">
          {/* Header / toggle */}
          <button
            onClick={() => setSfxOpen(o => !o)}
            className="w-full flex items-center gap-3 p-5 text-right"
          >
            <Music2 className="w-5 h-5 text-blue-400 flex-shrink-0" />
            <div className="flex-1 min-w-0 text-right">
              <p className="font-black text-sm text-white leading-tight">مؤثرات صوتية مخصصة لكل حدث</p>
              <p className="text-xs text-muted-foreground mt-0.5">ارفع ملفات بديلة للمؤثرات التلقائية</p>
            </div>
            {sfxOpen
              ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            }
          </button>

          {sfxOpen && (
            <div className="px-5 pb-5 flex flex-col gap-3 border-t border-border pt-4">
              <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
                <span className="text-blue-300 font-bold">كيف تعمل؟</span> ارفع أي ملف صوتي (MP3، WAV…) بحجم أقصاه 3 ميغابايت. سيحلّ محل المؤثر التلقائي عند كل حدث في البث.
              </p>
              {SFX_META.map(({ key, label, emoji }) => {
                const hasCustom = !!(settings.customSfx ?? {})[key];
                const isPreviewPlaying = sfxPlaying === key;
                return (
                  <div key={key} className={`rounded-xl border-2 px-4 py-3 flex items-center gap-3 transition-all ${
                    hasCustom ? 'border-blue-500/50 bg-blue-500/8' : 'border-border bg-card'
                  }`}>
                    <span className="text-xl flex-shrink-0">{emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`font-black text-sm ${hasCustom ? 'text-blue-200' : 'text-muted-foreground'}`}>
                        {label}
                      </p>
                      {hasCustom && (
                        <p className="text-xs text-blue-400/70 font-bold">ملف مخصص محمّل ✓</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {hasCustom && (
                        <button
                          onClick={() => previewSfxEvent(key)}
                          disabled={isPreviewPlaying}
                          className="p-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 active:scale-90 transition-all disabled:opacity-50"
                          title="معاينة"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {hasCustom && (
                        <button
                          onClick={() => clearSfxEvent(key)}
                          className="p-2 rounded-lg bg-red-600/10 border border-red-500/30 text-red-400 active:scale-90 transition-all"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => openSfxPicker(key)}
                        className="p-2 rounded-lg bg-background border border-border text-muted-foreground active:scale-90 transition-all hover:border-blue-500/50 hover:text-blue-300"
                        title={hasCustom ? 'استبدال' : 'رفع ملف'}
                      >
                        <Upload className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Hidden SFX file input */}
        <input
          ref={sfxFileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleSfxFile}
        />

        <button
          onClick={onBack}
          data-testid="button-save-settings"
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-lg font-black transition-all duration-200 active:scale-95"
        >
          حفظ الإعدادات والعودة
        </button>
      </div>
    </div>
  );
}
