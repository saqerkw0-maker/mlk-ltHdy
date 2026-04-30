import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "crypto";

type Team = "team1" | "team2";
type Answer = "A" | "B" | "C" | "D";

interface PlayerEntry {
  score: number;
  team: Team | null;
  lastAnswer: Answer | null;
  answeredAt: number;
  answerRoundId: string | null;
}

let players: Record<string, PlayerEntry> = {};
let teamScores: { team1: number; team2: number } = { team1: 0, team2: 0 };
let answeredUsers = new Set<string>();
let correctAnswer: Answer = "A";
let currentRoundId: string = randomUUID();

const router: IRouter = Router();

/** Convert Arabic-Indic digits (٠-٩) and letter forms (أ/ب/ج/د) to Latin equivalents. */
function normalize(input: string): string {
  return String(input)
    .trim()
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[إأآا]/g, "A")
    .replace(/ب/g, "B")
    .replace(/ج/g, "C")
    .replace(/د/g, "D")
    .toUpperCase()
    .trim();
}

/** Detect what the viewer's comment means, if anything. */
function classifyComment(rawText: string): { join?: 1 | 2; answer?: Answer } {
  const raw = String(rawText).trim();
  const norm = normalize(raw);

  // Team join intent (digits OR Arabic phrases)
  if (norm === "1" || /الفريق\s*ال(أو|او)ل/.test(raw) || /^ال(أو|او)ل$/.test(raw)) {
    return { join: 1 };
  }
  if (norm === "2" || /الفريق\s*الثاني/.test(raw) || /^الثاني$/.test(raw)) {
    return { join: 2 };
  }

  // Answer letter (exact single-letter match after normalization)
  if (norm === "A" || norm === "B" || norm === "C" || norm === "D") {
    return { answer: norm as Answer };
  }

  return {};
}

// 🎯 Webhook من TikFinity
router.post("/webhook", (req: Request, res: Response) => {
  console.log("🔥 Webhook وصل:", req.body);

  const body = req.body ?? {};

  // TikFinity sends viewer identity under several possible keys depending on the
  // trigger type. We deliberately avoid `tikfinityUsername` because that field
  // contains the BROADCASTER's username, not the commenter's.
  const username: string =
    body.uniqueId ||
    body.user?.uniqueId ||
    body.username ||
    body.value1 ||
    body.nickname ||
    body.user?.nickname ||
    "unknown";

  // Comment / command text fallback chain (TikFinity uses any of these)
  const rawComment: string =
    body.comment ||
    body.commandParams ||
    body.commandParam ||
    body.content ||
    body.text ||
    body.value2 ||
    "";

  const intent = classifyComment(rawComment);

  if (!intent.join && !intent.answer) {
    // Not a game-related comment — ignore (chat noise)
    res.sendStatus(200);
    return;
  }

  if (!players[username]) {
    players[username] = {
      score: 0,
      team: null,
      lastAnswer: null,
      answeredAt: 0,
      answerRoundId: null,
    };
  }

  // 🟢 دخول الفرق
  if (intent.join === 1 && !players[username].team) {
    players[username].team = "team1";
    console.log(`👤 ${username} دخل الفريق الأول`);
  }
  if (intent.join === 2 && !players[username].team) {
    players[username].team = "team2";
    console.log(`👤 ${username} دخل الفريق الثاني`);
  }

  // 🟡 الإجابات
  if (intent.answer) {
    if (answeredUsers.has(username)) {
      console.log("⚠️ حاول يجاوب مرتين:", username);
      res.sendStatus(200);
      return;
    }

    answeredUsers.add(username);
    const answer = intent.answer;
    players[username].lastAnswer = answer;
    players[username].answeredAt = Date.now();
    players[username].answerRoundId = currentRoundId;

    if (answer === correctAnswer) {
      players[username].score += 10;
      if (players[username].team === "team1") teamScores.team1 += 10;
      if (players[username].team === "team2") teamScores.team2 += 10;
      console.log(`✅ إجابة صحيحة من ${username}`);
    } else {
      console.log(`❌ إجابة غلط من ${username}`);
    }
  }

  res.sendStatus(200);
});

// 📊 إرسال البيانات للواجهة
router.get("/data", (_req: Request, res: Response) => {
  res.json({
    players,
    teamScores,
    correctAnswer,
    answeredCount: answeredUsers.size,
    roundId: currentRoundId,
  });
});

// ✏️ تحديد الإجابة الصحيحة وتصفير قائمة المجاوبين (سؤال جديد)
router.post("/webhook/question", (req: Request, res: Response) => {
  const newAnswer = String(req.body?.correctAnswer || "A").toUpperCase();
  if (["A", "B", "C", "D"].includes(newAnswer)) {
    correctAnswer = newAnswer as Answer;
  }
  answeredUsers.clear();
  currentRoundId = randomUUID();
  console.log(`📝 سؤال جديد — الإجابة: ${correctAnswer} (round ${currentRoundId})`);
  res.json({ ok: true, correctAnswer, roundId: currentRoundId });
});

// 🔄 تصفير الجولة (GET للاستخدام السريع من المتصفح + POST للواجهة)
function resetAll(_req: Request, res: Response) {
  players = {};
  teamScores = { team1: 0, team2: 0 };
  answeredUsers.clear();
  currentRoundId = randomUUID();
  console.log(`🔄 تم التصفير (round ${currentRoundId})`);
  res.json({ ok: true, roundId: currentRoundId });
}
router.get("/reset", resetAll);
router.post("/reset", resetAll);

export default router;
