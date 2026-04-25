import { ArrowRight, Volume2, VolumeX, Clock, Hash, Trophy } from 'lucide-react';
import type { GameSettings } from '../types';

interface Props {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onBack: () => void;
}

export function SettingsScreen({ settings, onSave, onBack }: Props) {
  function handleChange<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
    onSave({ ...settings, [key]: value });
  }

  const durationOptions = [10, 15, 20, 30, 45, 60];
  const questionCountOptions = [5, 10, 15, 20];

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4">
      <div className="w-full max-w-md mx-auto flex flex-col gap-5">
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button onClick={onBack} data-testid="button-back" className="p-2 rounded-xl bg-card border border-border active:scale-95 transition-transform">
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <h2 className="text-xl font-black text-white">الإعدادات</h2>
        </div>

        <div className="card-glow rounded-2xl p-5 flex flex-col gap-6">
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
