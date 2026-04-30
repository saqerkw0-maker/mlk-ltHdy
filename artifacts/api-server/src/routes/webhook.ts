import { Router, type IRouter, type Request, type Response } from "express";

type Team = "team1" | "team2";

interface PlayerEntry {
  score: number;
  team: Team | null;
}

let players: Record<string, PlayerEntry> = {};
let teamScores: { team1: number; team2: number } = { team1: 0, team2: 0 };
let answeredUsers = new Set<string>();
let correctAnswer: "A" | "B" | "C" | "D" = "A";

const router: IRouter = Router();

// 🎯 Webhook من TikFinity
router.post("/webhook", (req: Request, res: Response) => {
  console.log("🔥 Webhook وصل:", req.body);

  const body = req.body ?? {};
  const username: string =
    body.uniqueId || body.user?.uniqueId || "unknown";

  const rawComment: string =
    body.comment || body.commandParam || body.text || "";

  // Clean comment: trim + uppercase + convert Arabic numerals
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
    .replace(/[٩]/g, "9");

  if (!players[username]) {
    players[username] = { score: 0, team: null };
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

  // 🟡 الإجابات
  if (["A", "B", "C", "D"].includes(comment)) {
    if (answeredUsers.has(username)) {
      console.log("⚠️ حاول يجاوب مرتين:", username);
      res.sendStatus(200);
      return;
    }

    answeredUsers.add(username);

    if (comment === correctAnswer) {
      players[username].score += 10;

      if (players[username].team === "team1") {
        teamScores.team1 += 10;
      }

      if (players[username].team === "team2") {
        teamScores.team2 += 10;
      }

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
  });
});

// ✏️ تحديد الإجابة الصحيحة وتصفير قائمة المجاوبين (سؤال جديد)
router.post("/webhook/question", (req: Request, res: Response) => {
  const newAnswer = String(req.body?.correctAnswer || "A").toUpperCase();
  if (["A", "B", "C", "D"].includes(newAnswer)) {
    correctAnswer = newAnswer as "A" | "B" | "C" | "D";
  }
  answeredUsers.clear();
  console.log(`📝 سؤال جديد — الإجابة الصحيحة: ${correctAnswer}`);
  res.json({ ok: true, correctAnswer });
});

// 🔄 تصفير الجولة
router.get("/reset", (_req: Request, res: Response) => {
  players = {};
  teamScores = { team1: 0, team2: 0 };
  answeredUsers.clear();
  console.log("🔄 تم التصفير");
  res.send("تم التصفير");
});

export default router;
