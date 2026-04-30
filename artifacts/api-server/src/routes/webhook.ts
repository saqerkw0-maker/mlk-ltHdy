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

// 🎯 Webhook من TikFinity
router.post("/webhook", (req: Request, res: Response) => {
  console.log("🔥 Webhook وصل:", req.body);

  const body = req.body ?? {};
  const username: string =
    body.uniqueId || body.user?.uniqueId || body.nickname || body.user?.nickname || "unknown";

  const rawComment: string =
    body.comment || body.commandParam || body.text || "";

  // Clean comment: trim + uppercase + Arabic→Latin numerals + Arabic letters→A-D
  const comment: string = String(rawComment)
    .trim()
    .toUpperCase()
    .replace(/[٠]/g, "0")
    .replace(/[١]/g, "1")
    .replace(/[٢]/g, "2")
    .replace(/[٣]/g, "3")
    .replace(/[٤]/g, "4")
    .replace(/[٥]/g, "5")
    .replace(/[٦]/g, "6")
    .replace(/[٧]/g, "7")
    .replace(/[٨]/g, "8")
    .replace(/[٩]/g, "9")
    .replace(/أ/g, "A")
    .replace(/ب/g, "B")
    .replace(/ج/g, "C")
    .replace(/د/g, "D");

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
  if (comment === "1" && !players[username].team) {
    players[username].team = "team1";
    console.log(`👤 ${username} دخل الفريق الأول`);
  }

  if (comment === "2" && !players[username].team) {
    players[username].team = "team2";
    console.log(`👤 ${username} دخل الفريق الثاني`);
  }

  // 🟡 الإجابات — only update lastAnswer/timestamp on the FIRST answer per question
  // (duplicates are ignored before any state change, so the frontend won't re-fire)
  if (["A", "B", "C", "D"].includes(comment)) {
    if (answeredUsers.has(username)) {
      console.log("⚠️ حاول يجاوب مرتين:", username);
      res.sendStatus(200);
      return;
    }

    answeredUsers.add(username);
    const answer = comment as Answer;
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
