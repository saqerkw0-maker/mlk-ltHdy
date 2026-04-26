import { ArrowRight, Smartphone, Link2, Zap, AlertTriangle, CheckCircle, ExternalLink } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const steps = [
  {
    icon: '📱',
    title: 'ابدأ البث المباشر على TikTok',
    desc: 'افتح تطبيق TikTok من جهازك، ثم اضغط على "+" واختر "بث مباشر". تأكد من أن حسابك مؤهل لميزة البث.',
  },
  {
    icon: '🔗',
    title: 'ثبّت TikFinity على الكمبيوتر',
    desc: 'TikFinity هو برنامج وسيط مجاني يعمل على الكمبيوتر ويستقبل أحداث البث من TikTok. حمّله من الموقع الرسمي tikfinity.com وثبّته.',
  },
  {
    icon: '⚙️',
    title: 'ربط TikFinity بحسابك',
    desc: 'افتح TikFinity، سجّل دخولك بحساب TikTok، ثم اختر اسم البث الحالي. ستبدأ أحداث التعليقات والهدايا بالظهور تلقائياً.',
  },
  {
    icon: '🔌',
    title: 'تفعيل Webhook أو WebSocket',
    desc: 'في إعدادات TikFinity، فعّل خيار "Webhook" أو "WebSocket". هذا سيسمح للتطبيق باستقبال البيانات. انسخ الرابط المحلي (عادةً localhost:5000).',
  },
  {
    icon: '✅',
    title: 'ربط التطبيق بالبيانات',
    desc: 'في الإصدار القادم من هذا التطبيق، سيوجد حقل لإدخال رابط الـ Webhook. الآن، يعمل التطبيق بمحاكاة محلية للتجربة الكاملة.',
  },
];

const alternatives = [
  {
    name: 'TikFinity',
    url: 'tikfinity.com',
    desc: 'الأشهر والأسهل — يدعم WebSocket و Webhook',
  },
  {
    name: 'TikTok-Live-Connector (مكتبة)',
    url: 'github.com/zerodytrash/TikTok-Live-Connector',
    desc: 'مفتوح المصدر لمطوري Node.js — للتطوير المتقدم',
  },
  {
    name: 'StreamElements / Streamlabs',
    url: 'streamelements.com',
    desc: 'بدائل لإدارة البث تدعم TikTok Live',
  },
];

export function TikTokGuideScreen({ onBack }: Props) {
  return (
    <div className="min-h-screen bg-electric flex flex-col p-4">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center gap-3 pt-4 pb-2">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-card border border-border active:scale-95 transition-transform"
          >
            <ArrowRight className="w-5 h-5 text-white" />
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-black text-white">ربط TikTok Live</h2>
            <p className="text-muted-foreground text-xs">دليل الاتصال بالبث المباشر</p>
          </div>
          <Smartphone className="w-6 h-6 text-blue-400" />
        </div>

        {/* Notice */}
        <div className="rounded-2xl p-4 bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-yellow-300 font-black text-sm">ملاحظة مهمة</p>
            <p className="text-yellow-200/80 text-xs mt-1 leading-relaxed">
              TikTok لا يوفر API رسمي للجوال مباشرة. الربط الحقيقي يتطلب أداة وسيطة تعمل على الكمبيوتر (مثل TikFinity)، ثم تستقبل البيانات هنا عبر Webhook أو WebSocket. التطبيق حالياً يدعم المحاكاة المحلية الكاملة.
            </p>
          </div>
        </div>

        {/* Current status */}
        <div className="rounded-2xl p-4 bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-emerald-300 font-black text-sm">الوضع الحالي للتطبيق</p>
            <p className="text-emerald-200/80 text-xs mt-1 leading-relaxed">
              يمكنك تشغيل المسابقة الآن بالكامل باستخدام المحاكاة المحلية (أزرار "إجابة وهمية" و"إجابات متعددة"). كل الميزات تعمل — الفريقين، النقاط، النتائج — دون الحاجة للربط.
            </p>
          </div>
        </div>

        {/* Steps */}
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <Link2 className="w-4 h-4 text-blue-400" />
            <span className="text-white font-black text-sm">خطوات الربط عبر TikFinity</span>
          </div>
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-xl flex-shrink-0">
                {step.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-black text-sm mb-0.5">{i + 1}. {step.title}</p>
                <p className="text-muted-foreground text-xs leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Alternatives */}
        <div className="card-glow rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className="text-white font-black text-sm">أدوات الربط المتاحة</span>
          </div>
          {alternatives.map((alt, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-card border border-border">
              <ExternalLink className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-white font-black text-sm">{alt.name}</p>
                <p className="text-blue-400 text-xs">{alt.url}</p>
                <p className="text-muted-foreground text-xs mt-0.5">{alt.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Future note */}
        <div className="rounded-2xl p-4 bg-blue-600/10 border border-blue-500/30 text-center">
          <p className="text-blue-300 font-black text-sm mb-1">🚀 قادم في الإصدار التالي</p>
          <p className="text-blue-200/70 text-xs leading-relaxed">
            حقل لإدخال رابط WebSocket / Webhook مباشرة من التطبيق للربط التلقائي بـ TikFinity دون الحاجة لكمبيوتر
          </p>
        </div>

        <button
          onClick={onBack}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-lg font-black active:scale-95 transition-transform mb-4"
        >
          فهمت — العودة
        </button>
      </div>
    </div>
  );
}
