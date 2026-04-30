# ملك التحدي - TikTok Live

نظام اختبارات ومسابقات تفاعلية للبث المباشر على TikTok، مبني بـ React + Vite + Tailwind CSS.

---

## تشغيل التطبيق

التطبيق يعمل محليًا بالكامل دون الحاجة لأي خادم خارجي.

```bash
pnpm --filter @workspace/malek-al-tahaddi run dev
```

---

## ميزات التطبيق

- **واجهة بداية** احترافية داكنة بأزرق كهربائي وذهبي
- **شاشة الأسئلة** مع مؤقت تنازلي وشريط تقدم ومؤثرات صوتية
- **استقبال الإجابات** بصيغة A أو B أو C أو D
- **نظام نقاط** بنقطة واحدة للإجابة الصحيحة مع تمييز الأسرع بـ ⚡
- **لوحة الصدارة** لأفضل 10 مشاركين
- **شاشة نهاية** تعرض الفائز وترتيب اللاعبين
- **إدارة الأسئلة**: إضافة، تعديل، حذف، تحديد الإجابة الصحيحة
- **اختبار محلي**: زر إجابة وهمية لاختبار التطبيق دون بث حقيقي
- **مؤثرات صوتية**: بداية السؤال، العد التنازلي، الإجابة الصحيحة، الفوز

---

## إضافة أسئلة

### من الواجهة
انتقل إلى **إدارة الأسئلة** من الشاشة الرئيسية واستخدم زر **إضافة سؤال جديد**.

### من الكود
عدّل الملف `src/data/defaultQuestions.ts`:

```typescript
{
  id: '11',
  text: 'سؤالك هنا؟',
  options: { A: 'الخيار الأول', B: 'الخيار الثاني', C: 'الخيار الثالث', D: 'الخيار الرابع' },
  correct: 'A',  // الإجابة الصحيحة: A أو B أو C أو D
  category: 'الفئة'  // اختياري
}
```

---

## الربط مع TikTok Live أو TikFinity

### مستقبلًا - TikTok Live Chat API
يمكن ربط التطبيق مع TikTok Live Chat API لاستقبال تعليقات الجمهور تلقائيًا.

**الخطوات:**
1. استخدم مكتبة `tiktok-live-connector` في Node.js
2. اتصل بالبث المباشر واستمع للتعليقات
3. استدعِ دالة `submitAnswer` عند استقبال تعليق بصيغة A/B/C/D

```javascript
// مثال (Node.js backend)
const { WebcastPushConnection } = require('tiktok-live-connector');
const tiktokConnection = new WebcastPushConnection('@yourtiktokusername');

tiktokConnection.connect().then(state => {
  console.log('Connected to TikTok Live');
});

tiktokConnection.on('chat', data => {
  const answer = data.comment.trim().toUpperCase();
  if (['A','B','C','D'].includes(answer)) {
    // أرسل الإجابة للواجهة عبر WebSocket أو API
    submitAnswer({ playerName: data.uniqueId, answer, timestamp: Date.now() });
  }
});
```

### مستقبلًا - TikFinity Webhook
TikFinity يتيح استقبال أحداث البث عبر Webhook HTTP.

```javascript
// في ملف artifacts/api-server/src/routes/tiktok.ts
app.post('/api/tiktok/webhook', (req, res) => {
  const { username, comment } = req.body;
  const answer = comment.trim().toUpperCase();
  if (['A','B','C','D'].includes(answer)) {
    // بث الإجابة للعملاء عبر WebSocket
    io.emit('answer', { playerName: username, answer, timestamp: Date.now() });
  }
  res.json({ ok: true });
});
```

---

## بنية الكود

```
src/
├── App.tsx               # التطبيق الرئيسي وإدارة الشاشات
├── types/index.ts        # تعريفات TypeScript
├── data/defaultQuestions.ts  # الأسئلة الافتراضية
├── hooks/
│   ├── useGame.ts        # المنطق الكامل للعبة
│   └── useSound.ts       # المؤثرات الصوتية
└── pages/
    ├── HomeScreen.tsx       # الشاشة الرئيسية
    ├── SettingsScreen.tsx   # الإعدادات
    ├── QuestionScreen.tsx   # شاشة السؤال
    ├── LeaderboardScreen.tsx # لوحة الصدارة
    ├── FinalScreen.tsx      # الشاشة النهائية
    └── ManageQuestionsScreen.tsx # إدارة الأسئلة
```
