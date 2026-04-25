import { useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX, Clock, Hash, Trophy, Users, ImageIcon, Eye, EyeOff, CheckCircle } from 'lucide-react';
import type { GameSettings } from '../types';

interface Props {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
}

export function SettingsScreen({ settings, onSave, onBack }: Props) {
  const logoFileRef = useRef<HTMLInputElement>(null);
  // Always-fresh ref for async callbacks
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [logoSuccess, setLogoSuccess] = useState(false);
  const [urlInput, setUrlInput] = useState(
    settings.logoUrl.startsWith('data:') ? '' : settings.logoUrl
  );

  function handleChange<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
    onSave({ ...settingsRef.current, [key]: value });
  }

  function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const result = ev.target?.result as string;
      // Use settingsRef.current to avoid stale closure
      onSave({ ...settingsRef.current, logoUrl: result });
      setLogoSuccess(true);
      setUrlInput('');
      setTimeout(() => setLogoSuccess(false), 3000);
      // Reset file input so same file can be re-selected
      if (logoFileRef.current) logoFileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  }

  function handleUrlChange(val: string) {
    setUrlInput(val);
    // Only save URL if it's actually a URL (not data:)
    if (!val.startsWith('data:')) {
      onSave({ ...settingsRef.current, logoUrl: val });
    }
  }

  const hasUploadedLogo = settings.logoUrl.startsWith('data:');
  const hasUrlLogo = settings.logoUrl && !settings.logoUrl.startsWith('data:');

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

          {/* Success message */}
          {logoSuccess && (
            <div className="flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 rounded-xl px-4 py-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <p className="text-emerald-300 font-bold text-sm">تم رفع اللوقو بنجاح!</p>
            </div>
          )}

          {/* Preview */}
          {settings.logoUrl && (
            <div className="flex items-center gap-4 p-3 bg-background rounded-xl border border-emerald-500/30">
              <img
                src={settings.logoUrl}
                alt="logo preview"
                className="w-16 h-16 rounded-xl object-contain bg-card border border-border"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
              <div className="flex-1">
                <p className="text-white text-sm font-bold flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  {hasUploadedLogo ? 'صورة مرفوعة من الجهاز' : 'اللوقو من الرابط'}
                </p>
                <p className="text-muted-foreground text-xs mt-0.5">يظهر في الشاشات أثناء المسابقة</p>
              </div>
            </div>
          )}

          {/* Upload from device */}
          <button
            onClick={() => logoFileRef.current?.click()}
            className="w-full py-4 rounded-xl border-2 border-dashed border-blue-500/50 text-blue-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-600/10 active:scale-95 transition-all"
          >
            <ImageIcon className="w-5 h-5" />
            رفع لوقو من الجهاز
          </button>
          <input
            ref={logoFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoFile}
          />

          {/* URL input — only when no uploaded logo */}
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

          {/* Clear logo */}
          {settings.logoUrl && (
            <button
              onClick={() => { handleChange('logoUrl', ''); setUrlInput(''); }}
              className="text-red-400 text-xs font-bold hover:text-red-300 transition-colors text-right"
            >
              ✕ حذف اللوقو
            </button>
          )}

          {/* Show/hide toggle */}
          <button
            onClick={() => handleChange('logoVisible', !settings.logoVisible)}
            className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all active:scale-95 ${
              settings.logoVisible
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-background border-border text-muted-foreground'
            }`}
          >
            {settings.logoVisible
              ? <><Eye className="w-4 h-4" /> إظهار اللوقو في الشاشات</>
              : <><EyeOff className="w-4 h-4" /> إخفاء اللوقو</>
            }
          </button>
        </div>

        {/* Teams section */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-bold text-muted-foreground">أسماء الفريقين</span>
          </div>

          <div>
            <label className="text-xs text-muted-foreground font-bold mb-1.5 block">
              🔵 الفريق الأول
            </label>
            <input
              type="text"
              value={settings.team1Name}
              onChange={e => handleChange('team1Name', e.target.value)}
              data-testid="input-team1-name"
              className="w-full bg-background border border-blue-500/40 rounded-xl px-4 py-3 text-white font-bold text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="الفريق الأول..."
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground font-bold mb-1.5 block">
              🟣 الفريق الثاني
            </label>
            <input
              type="text"
              value={settings.team2Name}
              onChange={e => handleChange('team2Name', e.target.value)}
              data-testid="input-team2-name"
              className="w-full bg-background border border-purple-500/40 rounded-xl px-4 py-3 text-white font-bold text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="الفريق الثاني..."
            />
          </div>

          <p className="text-muted-foreground text-xs leading-relaxed bg-card rounded-xl p-3 border border-border">
            يتم توزيع اللاعبين تلقائياً على الفريقين بالتساوي. النقاط تُجمع لكل فريق وتُعرض بعد كل سؤال.
          </p>
        </div>

        {/* Timer */}
        <div className="card-glow rounded-2xl p-5 flex flex-col gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              <Clock className="w-4 h-4 text-blue-400" />
              مدة السؤال (ثانية)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {durationOptions.map(d => (
                <button
                  key={d}
                  onClick={() => handleChange('questionDuration', d)}
                  data-testid={`button-duration-${d}`}
                  className={`py-3 rounded-xl font-black text-lg transition-all duration-200 active:scale-95 ${
                    settings.questionDuration === d
                      ? 'bg-blue-600 text-white border-2 border-blue-400'
                      : 'bg-background border border-border text-muted-foreground hover:border-blue-500/50'
                  }`}
                >
                  {d}
                </button>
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
                <button
                  key={n}
                  onClick={() => handleChange('totalQuestions', n)}
                  data-testid={`button-qcount-${n}`}
                  className={`py-3 rounded-xl font-black text-lg transition-all duration-200 active:scale-95 ${
                    settings.totalQuestions === n
                      ? 'bg-blue-600 text-white border-2 border-blue-400'
                      : 'bg-background border border-border text-muted-foreground hover:border-blue-500/50'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-muted-foreground mb-3">
              {settings.soundEnabled
                ? <Volume2 className="w-4 h-4 text-blue-400" />
                : <VolumeX className="w-4 h-4 text-muted-foreground" />
              }
              المؤثرات الصوتية
            </label>
            <button
              onClick={() => handleChange('soundEnabled', !settings.soundEnabled)}
              data-testid="button-toggle-sound"
              className={`w-full py-4 rounded-xl font-black text-lg flex items-center justify-center gap-3 transition-all duration-200 active:scale-95 ${
                settings.soundEnabled
                  ? 'bg-blue-600/20 border-2 border-blue-500 text-blue-300'
                  : 'bg-background border border-border text-muted-foreground'
              }`}
            >
              {settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              {settings.soundEnabled ? 'مفعّلة' : 'معطّلة'}
            </button>
          </div>
        </div>

        <button
          onClick={onBack}
          data-testid="button-save-settings"
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-lg font-black transition-all duration-200 active:scale-95"
        >
          حفظ الإعدادات
        </button>
      </div>
    </div>
  );
}
