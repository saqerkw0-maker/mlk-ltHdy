import { useState } from 'react';
import {
  ArrowRight, Wifi, WifiOff, Loader, CheckCircle, XCircle,
  Save, Play, Square, Info, MessageSquare, Zap, AlertCircle, Link2, Copy
} from 'lucide-react';
import type { TikFinityStatus } from '../hooks/useTikFinity';

interface Props {
  wsUrl: string;
  webhookUrl: string;
  status: TikFinityStatus;
  enabled: boolean;
  messageCount: number;
  answerCount: number;
  lastMessage: string;
  onSaveUrl: (url: string) => void;
  onSaveWebhookUrl: (url: string) => void;
  onTest: (url: string) => void;
  onEnable: (url: string) => void;
  onDisable: () => void;
  onBack: () => void;
}

function StatusBadge({ status }: { status: TikFinityStatus }) {
  if (status === 'connected') return (
    <span className="flex items-center gap-1.5 text-emerald-400 font-black text-sm">
      <CheckCircle className="w-4 h-4" /> متصل
    </span>
  );
  if (status === 'connecting') return (
    <span className="flex items-center gap-1.5 text-yellow-400 font-black text-sm">
      <Loader className="w-4 h-4 animate-spin" /> جارٍ الاتصال...
    </span>
  );
  if (status === 'error') return (
    <span className="flex items-center gap-1.5 text-red-400 font-black text-sm">
      <XCircle className="w-4 h-4" /> خطأ في الاتصال
    </span>
  );
  return (
    <span className="flex items-center gap-1.5 text-muted-foreground font-black text-sm">
      <WifiOff className="w-4 h-4" /> غير متصل
    </span>
  );
}

export function TikFinityConnectScreen({
  wsUrl, webhookUrl, status, enabled, messageCount, answerCount, lastMessage,
  onSaveUrl, onSaveWebhookUrl, onTest, onEnable, onDisable, onBack,
}: Props) {
  const [localUrl, setLocalUrl] = useState(wsUrl);
  const [localWebhookUrl, setLocalWebhookUrl] = useState(webhookUrl);
  const [saved, setSaved] = useState(false);
  const [webhookSaved, setWebhookSaved] = useState(false);
  const [webhookCopied, setWebhookCopied] = useState(false);

  function handleSave() {
    onSaveUrl(localUrl.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleWebhookSave() {
    onSaveWebhookUrl(localWebhookUrl.trim());
    setWebhookSaved(true);
    setTimeout(() => setWebhookSaved(false), 2000);
  }

  function handleWebhookCopy() {
    if (!localWebhookUrl.trim()) return;
    navigator.clipboard.writeText(localWebhookUrl.trim()).then(() => {
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 2000);
    });
  }

  function handleTest() {
    if (!localUrl.trim()) return;
    onSaveUrl(localUrl.trim());
    onTest(localUrl.trim());
  }

  function handleEnable() {
    if (!localUrl.trim()) return;
    onSaveUrl(localUrl.trim());
    onEnable(localUrl.trim());
  }

  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';
  const hasUrl = localUrl.trim().length > 0;

  return (
    <div className="min-h-screen bg-electric flex flex-col p-4 pb-10">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-4">

        {/* Header */}
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button onClick={onBack} className="p-2 rounded-xl bg-card border border-border active:scale-95">
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-black text-white">الربط مع TikFinity</h2>
            <p className="text-muted-foreground text-xs font-bold">WebSocket / Webhook</p>
          </div>
          <StatusBadge status={status} />
        </div>

        {/* Status card */}
        <div className={`rounded-2xl p-4 border-2 flex flex-col gap-2 ${
          isConnected ? 'border-emerald-500/40 bg-emerald-500/10'
          : status === 'error' ? 'border-red-500/40 bg-red-500/10'
          : status === 'connecting' ? 'border-yellow-500/40 bg-yellow-500/10'
          : 'border-border bg-card'
        }`}>
          <div className="flex items-center justify-between">
            <StatusBadge status={status} />
            {enabled && (
              <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                الربط مفعّل
              </span>
            )}
          </div>
          {isConnected && (
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <p className="text-white font-black text-2xl">{messageCount}</p>
                <p className="text-muted-foreground text-xs font-bold">رسالة مستلمة</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <p className="text-emerald-400 font-black text-2xl">{answerCount}</p>
                <p className="text-muted-foreground text-xs font-bold">إجابة مسجّلة</p>
              </div>
            </div>
          )}
          {lastMessage && isConnected && (
            <div className="bg-black/30 rounded-xl p-2.5 mt-1">
              <p className="text-muted-foreground text-xs font-bold mb-1">آخر رسالة:</p>
              <p className="text-white text-xs font-mono break-all leading-relaxed" dir="ltr">{lastMessage.slice(0, 150)}</p>
            </div>
          )}
        </div>

        {/* URL Input */}
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-3">
          <label className="text-white font-black text-sm flex items-center gap-2">
            <Wifi className="w-4 h-4 text-blue-400" />
            رابط الاتصال (WebSocket)
          </label>

          <input
            type="url"
            value={localUrl}
            onChange={e => { setLocalUrl(e.target.value); setSaved(false); }}
            placeholder="ws://192.168.1.x:21213/"
            className="w-full bg-background border border-input rounded-xl px-3 py-3 text-white text-sm font-mono text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
          />

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className={`flex-1 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 border transition-all ${
                saved
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-card border-border text-white hover:border-blue-500/50'
              }`}
            >
              {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saved ? 'تم الحفظ!' : 'حفظ الرابط'}
            </button>
            <button
              onClick={handleTest}
              disabled={!hasUrl || isConnecting}
              className="flex-1 py-3 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 font-black text-sm flex items-center justify-center gap-2 active:scale-95 disabled:opacity-40"
            >
              {isConnecting ? <Loader className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              اختبار الاتصال
            </button>
          </div>

          {/* Enable / Disable */}
          {!enabled ? (
            <button
              onClick={handleEnable}
              disabled={!hasUrl || isConnecting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-black text-base flex items-center justify-center gap-2 active:scale-[0.98] shadow-lg disabled:opacity-40"
            >
              <Play className="w-5 h-5" />
              تفعيل الربط التلقائي
            </button>
          ) : (
            <button
              onClick={onDisable}
              className="w-full py-4 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-black text-base flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Square className="w-5 h-5" />
              إيقاف الربط
            </button>
          )}
        </div>

        {/* Webhook URL */}
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-3">
          <label className="text-white font-black text-sm flex items-center gap-2">
            <Link2 className="w-4 h-4 text-purple-400" />
            رابط الـ Webhook
          </label>
          <p className="text-muted-foreground text-xs font-bold leading-relaxed -mt-1">
            أدخل رابط Webhook الخاص بك لاستقبال البيانات من TikFinity عبر HTTP.
          </p>

          <input
            type="url"
            value={localWebhookUrl}
            onChange={e => { setLocalWebhookUrl(e.target.value); setWebhookSaved(false); setWebhookCopied(false); }}
            placeholder="https://example.com/webhook"
            className="w-full bg-background border border-input rounded-xl px-3 py-3 text-white text-sm font-mono text-left focus:outline-none focus:ring-2 focus:ring-purple-500"
            dir="ltr"
            autoCapitalize="none"
            autoCorrect="off"
          />

          <div className="flex gap-2">
            <button
              onClick={handleWebhookSave}
              className={`flex-1 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 border transition-all ${
                webhookSaved
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-card border-border text-white hover:border-purple-500/50'
              }`}
            >
              {webhookSaved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {webhookSaved ? 'تم الحفظ!' : 'حفظ الرابط'}
            </button>
            <button
              onClick={handleWebhookCopy}
              disabled={!localWebhookUrl.trim()}
              className={`flex-1 py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 active:scale-95 border transition-all disabled:opacity-40 ${
                webhookCopied
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-purple-600/20 border-purple-500/40 text-purple-300'
              }`}
            >
              {webhookCopied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {webhookCopied ? 'تم النسخ!' : 'نسخ الرابط'}
            </button>
          </div>
        </div>

        {/* How to guide */}
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-3">
          <h3 className="text-white font-black text-base flex items-center gap-2">
            <Info className="w-4 h-4 text-yellow-400" />
            كيفية الربط مع TikFinity
          </h3>

          <div className="flex flex-col gap-3">
            {[
              {
                step: '١',
                title: 'ثبّت TikFinity على جهاز الكمبيوتر',
                desc: 'حمّل TikFinity من الموقع الرسمي tikfinity.com وشغّله.',
                color: 'text-blue-400',
              },
              {
                step: '٢',
                title: 'ابحث عن رابط WebSocket',
                desc: 'في إعدادات TikFinity ← قسم "Bot" أو "Widgets" ← انسخ رابط WebSocket الذي يبدأ بـ ws://',
                color: 'text-purple-400',
              },
              {
                step: '٣',
                title: 'تأكد أن الأجهزة على نفس الشبكة',
                desc: 'يجب أن يكون جوالك والكمبيوتر متصلَين بنفس شبكة Wi-Fi حتى يتم الاتصال.',
                color: 'text-yellow-400',
              },
              {
                step: '٤',
                title: 'أدخل الرابط وفعّل الاتصال',
                desc: 'الصق الرابط في الحقل أعلاه ثم اضغط "اختبار الاتصال" للتحقق، ثم "تفعيل".',
                color: 'text-emerald-400',
              },
              {
                step: '٥',
                title: 'ابدأ المسابقة',
                desc: 'عندما يكتب المشاهدون A أو B أو C أو D في التعليقات، تُسجَّل إجاباتهم تلقائياً.',
                color: 'text-orange-400',
              },
            ].map(item => (
              <div key={item.step} className="flex gap-3">
                <div className={`w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-black text-sm flex-shrink-0 ${item.color}`}>
                  {item.step}
                </div>
                <div>
                  <p className="text-white font-black text-sm">{item.title}</p>
                  <p className="text-muted-foreground text-xs font-bold leading-relaxed mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Simulation note */}
        <div className="rounded-2xl p-4 border border-yellow-500/30 bg-yellow-500/10 flex gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-yellow-300 font-black text-sm">المحاكاة المحلية متاحة دائماً</p>
            <p className="text-yellow-200/70 text-xs font-bold leading-relaxed mt-0.5">
              حتى بدون ربط TikFinity يمكنك استخدام أزرار "إجابة وهمية" داخل المسابقة لاختبار التطبيق.
            </p>
          </div>
        </div>

        {/* Format note */}
        <div className="rounded-2xl p-4 border border-blue-500/20 bg-blue-500/5 flex gap-3">
          <MessageSquare className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-blue-300 font-black text-sm">صيغة الإجابات</p>
            <p className="text-blue-200/70 text-xs font-bold leading-relaxed mt-0.5">
              يكتشف التطبيق الإجابات تلقائياً من بيانات TikFinity. يكفي أن يكتب المشاهد حرفاً واحداً:
            </p>
            <div className="flex gap-2 mt-2">
              {['A', 'B', 'C', 'D'].map(l => (
                <span key={l} className="bg-blue-600/30 border border-blue-500/40 text-blue-200 font-black text-sm px-2.5 py-1 rounded-lg">{l}</span>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
