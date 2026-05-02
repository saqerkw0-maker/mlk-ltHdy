import { useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX, Clock, Hash, Trophy, Users, ImageIcon, Eye, EyeOff, CheckCircle, Gamepad2, MessageSquare, Play, Trash2, Upload, ChevronDown, ChevronUp, Music2, Mic2, Copy, Download, Radio, Webhook, Shuffle, Layers } from 'lucide-react';
import type { GameSettings, SfxEvent, QuestionBank } from '../types';
import { announcePhrase } from '../utils/arabicSpeech';
import type { VoiceStyle } from '../utils/arabicSpeech';

const SFX_META: { key: SfxEvent; label: string; emoji: string }[] = [
  { key: 'roundStart',    label: 'بداية الجولة',   emoji: '🚀' },
  { key: 'fastestReveal', label: 'إعلان الأسرع',   emoji: '⚡' },
  { key: 'correct',       label: 'إجابة صحيحة',    emoji: '✅' },
  { key: 'wrong',         label: 'إجابة خاطئة',    emoji: '❌' },
  { key: 'gameEnd',       label: 'نهاية المسابقة',  emoji: '🎊' },
];

interface Props {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
  questionBanks: QuestionBank[];
  activeBankIds: string[];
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


export function SettingsScreen({ settings, onSave, onBack, questionBanks, activeBankIds }: Props) {
  const logoFileRef     = useRef<HTMLInputElement>(null);
  const sfxFileRef      = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const settingsRef     = useRef(settings);
  settingsRef.current   = settings;
  const pendingSfxEvent = useRef<SfxEvent | null>(null);

  const [logoSuccess, setLogoSuccess] = useState(false);
  const [logoLoading, setLogoLoading] = useState(false);
  const [urlInput, setUrlInput]       = useState(
    settings.logoUrl.startsWith('data:') ? '' : settings.logoUrl
  );
  const [sfxPlaying,     setSfxPlaying]     = useState<SfxEvent | null>(null);
  const [sfxOpen,        setSfxOpen]        = useState(false);
  const [voiceTestState, setVoiceTestState] = useState<'idle' | 'speaking' | 'ok' | 'err'>('idle');
  const [voiceTestError, setVoiceTestError] = useState('');
  const [exportCopied,   setExportCopied]   = useState(false);
  const [importInput,    setImportInput]    = useState('');
  const [importStatus,   setImportStatus]   = useState<'idle' | 'ok' | 'err'>('idle');

  function handleChange<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
    onSave({ ...settingsRef.current, [key]: value });
  }

  // ── Voice test ──
  function testVoice() {
    setVoiceTestState('speaking');
    setVoiceTestError('');
    announcePhrase(
      'fastestReveal',
      (settingsRef.current.voiceStyle ?? 'gulf-energetic') as VoiceStyle,
      settingsRef.current.soundVolume ?? 0.72,
      (r) => {
        if (r.success) {
          setVoiceTestState('ok');
          setTimeout(() => setVoiceTestState('idle'), 3500);
        } else {
          setVoiceTestState('err');
          setVoiceTestError(r.error ?? 'خطأ غير معروف');
          setTimeout(() => setVoiceTestState('idle'), 6000);
        }
      },
    );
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

  function handleExportSettings() {
    const exportData: Partial<GameSettings> = { ...settingsRef.current };
    delete exportData.customSfx;
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(exportData))));
    navigator.clipboard.writeText(code).catch(() => {});
    setExportCopied(true);
    setTimeout(() => setExportCopied(false), 3500);
  }

  function handleImportSettings() {
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(importInput.trim()))));
      if (typeof decoded !== 'object' || !decoded || Array.isArray(decoded)) throw new Error();
      onSave({ ...settingsRef.current, ...decoded });
      setImportStatus('ok');
      setImportInput('');
      setTimeout(() => setImportStatus('idle'), 3500);
    } catch {
      setImportStatus('err');
      setTimeout(() => setImportStatus('idle'), 3500);
    }
  }

  const hasLogo = !!settings.logoUrl;
  const hasUploadedLogo = settings.logoUrl.startsWith('data:');

  const durationOptions = [10, 15, 20, 30, 45, 60];
  const questionCountOptions = [5, 10, 15, 20];

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-5">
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
          <div className="flex flex-col gap-2">
            {/* Teams */}
            <button
              onClick={() => handleChange('gameMode', 'teams')}
              className={`w-full py-3 px-4 rounded-2xl font-bold text-sm flex items-center gap-3 border-2 transition-all active:scale-95 ${
                settings.gameMode === 'teams'
                  ? 'bg-blue-600/25 border-blue-400 text-blue-200'
                  : 'bg-background border-border text-muted-foreground hover:border-blue-500/40'
              }`}
            >
              <Users className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-right">
                <span className="block font-black">الفريقين</span>
                <span className="block text-xs opacity-70">كل الأسئلة للفريقين معاً</span>
              </span>
              {settings.gameMode === 'teams' && <CheckCircle className="w-4 h-4 text-blue-400 flex-shrink-0" />}
            </button>
            {/* Group-turn */}
            <button
              onClick={() => handleChange('gameMode', 'group-turn')}
              className={`w-full py-3 px-4 rounded-2xl font-bold text-sm flex items-center gap-3 border-2 transition-all active:scale-95 ${
                settings.gameMode === 'group-turn'
                  ? 'bg-orange-600/25 border-orange-400 text-orange-200'
                  : 'bg-background border-border text-muted-foreground hover:border-orange-500/40'
              }`}
            >
              <span className="text-xl flex-shrink-0">🔄</span>
              <span className="flex-1 text-right">
                <span className="block font-black">تحدي الدوريات</span>
                <span className="block text-xs opacity-70">كل سؤال لفريق بالتناوب</span>
              </span>
              {settings.gameMode === 'group-turn' && <CheckCircle className="w-4 h-4 text-orange-400 flex-shrink-0" />}
            </button>
            {/* Followers */}
            <button
              onClick={() => handleChange('gameMode', 'followers')}
              className={`w-full py-3 px-4 rounded-2xl font-bold text-sm flex items-center gap-3 border-2 transition-all active:scale-95 ${
                settings.gameMode === 'followers'
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'bg-background border-border text-muted-foreground hover:border-emerald-500/40'
              }`}
            >
              <MessageSquare className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-right">
                <span className="block font-black">المتابعين</span>
                <span className="block text-xs opacity-70">لوحة صدارة فردية</span>
              </span>
              {settings.gameMode === 'followers' && <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
            </button>
          </div>
          <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
            {settings.gameMode === 'followers'
              ? '📲 وضع المتابعين: كل مشارك يُحسب بشكل فردي في لوحة الصدارة. مناسب للتحدي الجماعي المفتوح.'
              : settings.gameMode === 'group-turn'
              ? '🔄 تحدي الدوريات: كل سؤال لفريق بالتناوب — سؤال للفريق الأول، ثم سؤال للفريق الثاني. المشاركون الجدد يُسجَّلون في الفريق الذي يملك السؤال الحالي. نفس آلية جمع النقاط والتتويج.'
              : '👥 وضع الفريقين: جميع الأسئلة للفريقين في نفس الوقت. المشاركون يُوزَّعون تلقائياً وتُجمع نقاطهم لصالح فريقهم.'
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

          {/* ── Speech + voice style — only when sound is ON ── */}
          {settings.soundEnabled && (
            <div className="flex flex-col gap-4">

              {/* Speech on/off */}
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
                  <Mic2 className="w-4 h-4 text-purple-400" />
                  التعليق الصوتي الحماسي
                </label>
                <button
                  onClick={() => handleChange('speechEnabled', !(settings.speechEnabled ?? true))}
                  className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all active:scale-95 ${
                    (settings.speechEnabled ?? true)
                      ? 'bg-purple-600/20 border-purple-400 text-purple-200'
                      : 'bg-background border-border text-muted-foreground'
                  }`}
                >
                  <Mic2 className="w-4 h-4" />
                  {(settings.speechEnabled ?? true) ? 'التعليق مفعّل' : 'التعليق معطّل'}
                </button>
              </div>

              {/* Voice style selector */}
              {(settings.speechEnabled ?? true) && (
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-muted-foreground">نمط الصوت</label>
                  {([
                    { key: 'gulf-energetic' as const, label: 'خليجي حماسي', sub: 'نبرة قوية ومثيرة للحماس',      emoji: '🔥' },
                    { key: 'gulf-calm'      as const, label: 'خليجي هادئ',  sub: 'نبرة رجالية عميقة وهادئة',   emoji: '🎙️' },
                    { key: 'formal'         as const, label: 'رسمي',         sub: 'نبرة احترافية ومحايدة',        emoji: '📢' },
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

                  {/* Voice test button */}
                  <button
                    onClick={testVoice}
                    disabled={voiceTestState === 'speaking'}
                    className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all active:scale-95 disabled:opacity-60 mt-1 ${
                      voiceTestState === 'ok'  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300' :
                      voiceTestState === 'err' ? 'border-red-500/60 bg-red-500/10 text-red-300' :
                      'border-purple-500/40 bg-purple-600/10 text-purple-300 hover:bg-purple-600/15'
                    }`}
                  >
                    <Play className="w-4 h-4" />
                    {voiceTestState === 'idle'     && 'اختبر الصوت الآن'}
                    {voiceTestState === 'speaking' && 'جارٍ التشغيل...'}
                    {voiceTestState === 'ok'       && '✓ الصوت يعمل!'}
                    {voiceTestState === 'err'      && '✗ فشل التشغيل'}
                  </button>

                  {/* Error detail */}
                  {voiceTestState === 'err' && voiceTestError && (
                    <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/25 rounded-xl p-3">
                      ⚠️ {voiceTestError}
                    </p>
                  )}

                  <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
                    <span className="text-yellow-400 font-bold">ملاحظة:</span> جودة النطق تعتمد على الجهاز — أفضل على iOS وMac. الصوت يعمل بعد أول لمسة على الشاشة.
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed bg-blue-500/8 rounded-xl p-3 border border-blue-500/20">
                    <span className="text-blue-300 font-bold">💡 صوت AI احترافي:</span> للحصول على صوت مذيع خليجي حقيقي، ارفع ملف صوتي مخصص من قسم "مؤثرات مخصصة" أدناه (MP3 من ElevenLabs أو Murf AI مثلاً).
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

        {/* ── Game flow options: shuffle + interleave banks ── */}
        <div className="card-glow rounded-2xl overflow-hidden border border-amber-500/20">
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
              <Shuffle className="w-5 h-5 text-amber-300" />
            </div>
            <div className="flex-1">
              <p className="text-white font-black text-sm">خيارات ترتيب الأسئلة</p>
              <p className="text-muted-foreground text-xs">تحكّم في ترتيب الأسئلة والإجابات ودمج القوائم</p>
            </div>
          </div>

          <div className="px-4 pb-4 border-t border-border/40 pt-4 flex flex-col gap-3">
            {/* Shuffle questions */}
            <button
              onClick={() => handleChange('shuffleQuestions', !(settings.shuffleQuestions ?? true))}
              data-testid="button-toggle-shuffle-questions"
              className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-between gap-3 px-4 transition-all duration-200 active:scale-95 ${
                (settings.shuffleQuestions ?? true)
                  ? 'bg-amber-600/15 border-2 border-amber-500/60 text-amber-200'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              <span className="flex items-center gap-2"><Shuffle className="w-4 h-4" /> ترتيب الأسئلة عشوائي</span>
              <span className="text-xs font-bold">{(settings.shuffleQuestions ?? true) ? 'مفعّل' : 'معطّل'}</span>
            </button>

            {/* Shuffle answers */}
            <button
              onClick={() => handleChange('shuffleAnswers', !(settings.shuffleAnswers ?? true))}
              data-testid="button-toggle-shuffle-answers"
              className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-between gap-3 px-4 transition-all duration-200 active:scale-95 ${
                (settings.shuffleAnswers ?? true)
                  ? 'bg-amber-600/15 border-2 border-amber-500/60 text-amber-200'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              <span className="flex items-center gap-2"><Shuffle className="w-4 h-4" /> ترتيب خيارات الإجابة عشوائي</span>
              <span className="text-xs font-bold">{(settings.shuffleAnswers ?? true) ? 'مفعّل' : 'معطّل'}</span>
            </button>

            {/* Interleave banks */}
            <button
              onClick={() => handleChange('interleaveBanks', !(settings.interleaveBanks ?? true))}
              data-testid="button-toggle-interleave-banks"
              className={`w-full py-3 rounded-xl font-black text-sm flex items-center justify-between gap-3 px-4 transition-all duration-200 active:scale-95 ${
                (settings.interleaveBanks ?? true)
                  ? 'bg-amber-600/15 border-2 border-amber-500/60 text-amber-200'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              <span className="flex items-center gap-2"><Layers className="w-4 h-4" /> دمج القوائم بالتناوب</span>
              <span className="text-xs font-bold">{(settings.interleaveBanks ?? true) ? 'مفعّل' : 'معطّل'}</span>
            </button>

            {/* Bank picker — visible whenever interleave is on */}
            {(settings.interleaveBanks ?? true) && questionBanks.length > 0 && (() => {
              const rawSelected = settings.mergeBankIds ?? [];
              // Only count IDs that still match an existing bank
              const selected = rawSelected.filter(id => questionBanks.some(b => b.id === id));
              const usingFallback = selected.length === 0;
              const toggleBank = (id: string) => {
                const base = rawSelected.filter(x => questionBanks.some(b => b.id === x));
                const next = base.includes(id)
                  ? base.filter(x => x !== id)
                  : [...base, id];
                handleChange('mergeBankIds', next);
              };
              return (
                <div className="rounded-xl border border-amber-500/30 bg-background/40 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-amber-200 font-bold text-xs">اختر القوائم التي تريد دمجها</p>
                    {selected.length > 0 && (
                      <button
                        onClick={() => handleChange('mergeBankIds', [])}
                        data-testid="button-clear-merge-banks"
                        className="text-[11px] text-muted-foreground hover:text-amber-200 underline"
                      >
                        مسح التحديد
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {questionBanks.map(bank => {
                      const isSelected = selected.includes(bank.id);
                      const isActive = activeBankIds.includes(bank.id);
                      return (
                        <button
                          key={bank.id}
                          onClick={() => toggleBank(bank.id)}
                          data-testid={`button-toggle-merge-bank-${bank.id}`}
                          className={`w-full py-2.5 px-3 rounded-lg text-xs flex items-center justify-between gap-2 transition-all duration-150 active:scale-95 ${
                            isSelected
                              ? 'bg-amber-600/25 border-2 border-amber-500/70 text-amber-100'
                              : 'bg-background border border-border text-muted-foreground hover:border-amber-500/40'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                              isSelected ? 'bg-amber-500 border-amber-500' : 'border-border'
                            }`}>
                              {isSelected && <CheckCircle className="w-3 h-3 text-background" />}
                            </span>
                            <span className="truncate font-bold">{bank.name}</span>
                            {!isActive && (
                              <span className="text-[10px] text-muted-foreground/70">(غير نشطة)</span>
                            )}
                          </span>
                          <span className="text-[10px] text-muted-foreground flex-shrink-0">{bank.questions.length} سؤال</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed px-1">
                    {usingFallback
                      ? 'لم تختر قوائم بعد — سيتم استخدام كل القوائم النشطة.'
                      : selected.length === 1
                        ? 'اخترت قائمة واحدة فقط — سيستخدم اللعبة أسئلتها وحدها بدون دمج.'
                        : `سيتم سحب الأسئلة بالتناوب من ${selected.length} قوائم بحيث لا يظهر سؤالان من نفس القائمة متتابعَين.`}
                  </p>
                </div>
              );
            })()}

            <p className="text-[11px] text-muted-foreground leading-relaxed px-1">
              تنطبق هذه الخيارات عند بدء كل مسابقة جديدة.
            </p>
          </div>
        </div>

        {/* ── TikFinity box visibility toggle ── */}
        <div className="card-glow rounded-2xl overflow-hidden border border-purple-500/20">
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
              <Radio className="w-5 h-5 text-purple-300" />
            </div>
            <div className="flex-1">
              <p className="text-white font-black text-sm">إظهار شاشة TikFinity</p>
              <p className="text-muted-foreground text-xs">مربع حالة الاتصال بـ TikFinity (أسفل اليسار)</p>
            </div>
          </div>

          <div className="px-4 pb-4 border-t border-border/40 pt-4">
            <button
              onClick={() => handleChange('showTikfinityBox', !settings.showTikfinityBox)}
              data-testid="button-toggle-tikfinity-box"
              className={`w-full py-4 rounded-xl font-black text-lg flex items-center justify-center gap-3 transition-all duration-200 active:scale-95 ${
                settings.showTikfinityBox
                  ? 'bg-purple-600/20 border-2 border-purple-500 text-purple-200'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              <Radio className="w-5 h-5" />
              {settings.showTikfinityBox ? 'الشاشة ظاهرة' : 'الشاشة مخفيّة'}
            </button>
          </div>
        </div>

        {/* ── Webhook panel visibility toggle ── */}
        <div className="card-glow rounded-2xl overflow-hidden border border-cyan-500/20">
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
              <Webhook className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="flex-1">
              <p className="text-white font-black text-sm">إظهار شاشة Webhook</p>
              <p className="text-muted-foreground text-xs">لوحة الرسائل الواردة من الـ Webhook (أسفل اليمين)</p>
            </div>
          </div>

          <div className="px-4 pb-4 border-t border-border/40 pt-4">
            <button
              onClick={() => handleChange('showWebhookPanel', !settings.showWebhookPanel)}
              data-testid="button-toggle-webhook-panel"
              className={`w-full py-4 rounded-xl font-black text-lg flex items-center justify-center gap-3 transition-all duration-200 active:scale-95 ${
                settings.showWebhookPanel
                  ? 'bg-cyan-600/20 border-2 border-cyan-500 text-cyan-200'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              <Webhook className="w-5 h-5" />
              {settings.showWebhookPanel ? 'الشاشة ظاهرة' : 'الشاشة مخفيّة'}
            </button>
          </div>
        </div>

        {/* ── Transfer settings between devices ── */}
        <div className="card-glow rounded-2xl overflow-hidden border border-emerald-500/20">
          <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
              <span className="text-xl">📲</span>
            </div>
            <div>
              <p className="text-white font-black text-sm">نقل الإعدادات بين الأجهزة</p>
              <p className="text-muted-foreground text-xs">انقل اللوقو وجميع الإعدادات لأي جهاز</p>
            </div>
          </div>

          <div className="px-4 pb-4 flex flex-col gap-3 border-t border-border/40 pt-4">
            {/* Export */}
            <button
              onClick={handleExportSettings}
              className={`w-full py-3 rounded-xl border font-black text-sm active:scale-95 transition-all flex items-center justify-center gap-2 ${
                exportCopied
                  ? 'bg-emerald-600/30 border-emerald-500/60 text-emerald-300'
                  : 'bg-emerald-600/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/20'
              }`}
            >
              {exportCopied ? (
                <><CheckCircle className="w-4 h-4" />تم نسخ رمز الإعدادات!</>
              ) : (
                <><Copy className="w-4 h-4" />نسخ رمز الإعدادات</>
              )}
            </button>

            {/* Import */}
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground text-xs font-bold">استيراد من جهاز آخر:</p>
              <textarea
                value={importInput}
                onChange={e => { setImportInput(e.target.value); setImportStatus('idle'); }}
                placeholder="الصق رمز الإعدادات هنا…"
                rows={3}
                className="w-full bg-card border border-border rounded-xl p-3 text-white text-xs font-mono resize-none focus:outline-none focus:border-blue-500/50 placeholder:text-muted-foreground/40"
                dir="ltr"
              />
              <button
                onClick={handleImportSettings}
                disabled={!importInput.trim() || importStatus === 'ok'}
                className={`w-full py-3 rounded-xl border font-black text-sm active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-40 ${
                  importStatus === 'ok'
                    ? 'bg-emerald-600/30 border-emerald-500/60 text-emerald-300'
                    : importStatus === 'err'
                    ? 'bg-red-600/20 border-red-500/40 text-red-300'
                    : 'bg-blue-600/15 border-blue-500/30 text-blue-300 hover:bg-blue-600/25'
                }`}
              >
                {importStatus === 'ok' ? (
                  <><CheckCircle className="w-4 h-4" />تم استيراد الإعدادات</>
                ) : importStatus === 'err' ? (
                  <>✗ رمز غير صحيح، تحقق منه</>
                ) : (
                  <><Download className="w-4 h-4" />استيراد الإعدادات</>
                )}
              </button>
            </div>
          </div>
        </div>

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
