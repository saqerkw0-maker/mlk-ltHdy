import { useState } from 'react';
import { Eye, EyeOff, Lock, User, LogIn, Download, CheckCircle, ChevronDown } from 'lucide-react';
import type { useAuth } from '../hooks/useAuth';

interface Props {
  onLogin: ReturnType<typeof useAuth>['login'];
  onImportCode: ReturnType<typeof useAuth>['importUsersCode'];
}

export function LoginScreen({ onLogin, onImportCode }: Props) {
  const [username, setUsername] = useState('');
  const [pin,      setPin]      = useState('');
  const [showPin,  setShowPin]  = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [shake,    setShake]    = useState(false);
  const [showImport,   setShowImport]   = useState(false);
  const [importCode,   setImportCode]   = useState('');
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !pin.trim()) {
      triggerError('يرجى إدخال اسم المستخدم والرقم السري');
      return;
    }
    setLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 300));
    const result = onLogin(username, pin);
    setLoading(false);
    if (result === 'wrong-user') triggerError('اسم المستخدم غير موجود');
    else if (result === 'wrong-pin') triggerError('الرقم السري غير صحيح');
  }

  function triggerError(msg: string) {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 600);
  }

  function handleImport() {
    if (!importCode.trim()) return;
    const result = onImportCode(importCode.trim());
    if (result === 'ok') {
      setImportStatus('ok');
      setImportCode('');
      setTimeout(() => { setImportStatus('idle'); setShowImport(false); }, 2500);
    } else {
      setImportStatus('error');
      setTimeout(() => setImportStatus('idle'), 2500);
    }
  }

  return (
    <div className="min-h-screen bg-electric flex flex-col items-center justify-center p-5 relative overflow-hidden">

      {/* Background glow orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-blue-600/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl" />
      </div>

      <div className={`w-full max-w-sm md:max-w-md relative z-10 ${shake ? 'animate-[shake_0.5s_ease]' : ''}`}>

        {/* Logo / Title */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-yellow-400/20 to-yellow-600/10 border border-yellow-500/30 flex items-center justify-center">
            <span className="text-4xl">🏆</span>
          </div>
          <h1 className="text-3xl font-black text-white mb-1">ملك التحدي</h1>
          <p className="text-muted-foreground text-sm">TikTok Live</p>
        </div>

        {/* Login card */}
        <form
          onSubmit={handleSubmit}
          className="card-glow rounded-2xl p-6 flex flex-col gap-4"
        >
          <div className="text-center mb-1">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Lock className="w-4 h-4 text-blue-400" />
              <span className="text-white font-black text-sm">تسجيل الدخول</span>
            </div>
            <p className="text-muted-foreground text-xs">يتطلب رقماً سرياً للوصول</p>
          </div>

          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              اسم المستخدم
            </label>
            <input
              type="text"
              value={username}
              onChange={e => { setUsername(e.target.value); setError(''); }}
              placeholder="أدخل اسم المستخدم"
              autoComplete="username"
              dir="ltr"
              className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-muted-foreground/40 placeholder:text-right placeholder:font-normal"
            />
          </div>

          {/* PIN */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              الرقم السري
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={e => { setPin(e.target.value); setError(''); }}
                placeholder="أدخل الرقم السري"
                autoComplete="current-password"
                inputMode="numeric"
                dir="ltr"
                className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-bold text-left focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-muted-foreground/40 placeholder:text-right placeholder:font-normal pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPin(v => !v)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-white transition-colors"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-2.5 text-red-400 text-sm font-bold text-right">
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all font-black text-white flex items-center justify-center gap-2 disabled:opacity-60 mt-1"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <LogIn className="w-5 h-5" />
            )}
            {loading ? 'جارٍ التحقق...' : 'دخول'}
          </button>
        </form>

        {/* Import section */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => { setShowImport(v => !v); setImportStatus('idle'); }}
            className="w-full flex items-center justify-center gap-1.5 text-muted-foreground/60 text-xs font-bold py-1 hover:text-muted-foreground transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            لديك رمز حسابات؟ استورده هنا
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showImport ? 'rotate-180' : ''}`} />
          </button>

          {showImport && (
            <div className="mt-2 flex flex-col gap-2">
              <textarea
                value={importCode}
                onChange={e => { setImportCode(e.target.value); setImportStatus('idle'); }}
                placeholder="الصق رمز الحسابات هنا..."
                rows={3}
                dir="ltr"
                className="w-full bg-background border border-input rounded-xl px-4 py-3 text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-muted-foreground/40 resize-none"
              />
              {importStatus === 'ok' && (
                <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2 text-emerald-400 text-xs font-bold">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  تم استيراد الحسابات بنجاح — يمكنك الدخول الآن
                </div>
              )}
              {importStatus === 'error' && (
                <p className="text-red-400 text-xs font-bold bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                  ⚠️ الرمز غير صالح — تأكد من نسخه كاملاً
                </p>
              )}
              <button
                type="button"
                onClick={handleImport}
                disabled={!importCode.trim()}
                className="w-full py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 font-black text-sm flex items-center justify-center gap-2 active:scale-95 disabled:opacity-40"
              >
                <Download className="w-4 h-4" />
                استيراد الحسابات
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-muted-foreground/50 text-xs mt-4">
          التطبيق محمي بكلمة مرور • تواصل مع المشرف للحصول على حساب
        </p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%       { transform: translateX(-8px); }
          40%       { transform: translateX(8px); }
          60%       { transform: translateX(-6px); }
          80%       { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
