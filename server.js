const express = require("express");
const path = require("path");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Game State ──────────────────────────────────────────────
let players = {};
let teamScores = { team1: 0, team2: 0 };
let answeredUsers = new Set();
let correctAnswer = "A";

// ── Helpers ─────────────────────────────────────────────────
function normalize(text) {
  if (text === undefined || text === null) return "";
  return String(text)
    .trim()
    .toUpperCase()
    .replace(/٠/g, "0")
    .replace(/١/g, "1")
    .replace(/٢/g, "2")
    .replace(/٣/g, "3")
    .replace(/٤/g, "4")
    .replace(/٥/g, "5")
    .replace(/٦/g, "6")
    .replace(/٧/g, "7")
    .replace(/٨/g, "8")
    .replace(/٩/g, "9")
    .replace(/أ/g, "A")
    .replace(/ب/g, "B")
    .replace(/ج/g, "C")
    .replace(/د/g, "D");
}

// ── 🎯 Webhook ──────────────────────────────────────────────
app.post("/api/webhook", (req, res) => {
  const body = req.body || {};
  console.log("🔥 Webhook وصل:", body);

  const username =
    body.uniqueId ||
    (body.user && body.user.uniqueId) ||
    body.nickname ||
    "unknown";

  const rawComment = body.comment || body.commandParam || body.text || "";
  const comment = normalize(rawComment);

  if (!players[username]) {
    players[username] = { score: 0, team: null };
  }

  // 🟢 Team Join
  if (comment === "1" && !players[username].team) {
    players[username].team = "team1";
    console.log(`👤 ${username} دخل الفريق الأول`);
  }
  if (comment === "2" && !players[username].team) {
    players[username].team = "team2";
    console.log(`👤 ${username} دخل الفريق الثاني`);
  }

  // 🟡 Answers
  if (["A", "B", "C", "D"].includes(comment)) {
    if (answeredUsers.has(username)) {
      console.log("⚠️ حاول يجاوب مرتين:", username);
      return res.sendStatus(200);
    }
    answeredUsers.add(username);

    if (comment === correctAnswer) {
      players[username].score += 10;
      if (players[username].team === "team1") teamScores.team1 += 10;
      if (players[username].team === "team2") teamScores.team2 += 10;
      console.log(`✅ إجابة صحيحة من ${username}`);
    } else {
      console.log(`❌ إجابة غلط من ${username} (${comment})`);
    }
  }

  res.sendStatus(200);
});

// ── 📊 Data ────────────────────────────────────────────────
app.get("/api/data", (_req, res) => {
  res.json({
    players,
    teamScores,
    correctAnswer,
    answeredCount: answeredUsers.size,
  });
});

// ── 📝 Set new question / clear answers ─────────────────────
app.post("/api/question", (req, res) => {
  const next = normalize((req.body && req.body.correctAnswer) || "A");
  if (["A", "B", "C", "D"].includes(next)) correctAnswer = next;
  answeredUsers.clear();
  console.log(`📝 سؤال جديد — الإجابة: ${correctAnswer}`);
  res.json({ ok: true, correctAnswer });
});

// ── 🔄 Reset ────────────────────────────────────────────────
app.get("/api/reset", (_req, res) => {
  players = {};
  teamScores = { team1: 0, team2: 0 };
  answeredUsers.clear();
  console.log("🔄 تم التصفير");
  res.send("تم التصفير");
});

// ── 🎨 Frontend (single-page UI) ────────────────────────────
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// ── 🚀 Start ────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server شغال على ${PORT}`);
});
