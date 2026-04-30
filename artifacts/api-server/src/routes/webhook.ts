import { Router, type IRouter, type Request, type Response } from "express";

type Team = "team1" | "team2";

interface PlayerEntry {
  score: number;
  team: Team | null;
}

interface TeamScores {
  team1: number;
  team2: number;
}

const players: Record<string, PlayerEntry> = {};
const teamScores: TeamScores = { team1: 0, team2: 0 };
const answeredUsers = new Set<string>();

let correctAnswer: "A" | "B" | "C" | "D" = "A";

function pickComment(body: unknown): { uniqueId: string; comment: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const data = (b.data ?? {}) as Record<string, unknown>;

  const uniqueId =
    (b.uniqueId as string) ||
    (data.uniqueId as string) ||
    (b.nickname as string) ||
    (data.nickname as string) ||
    (b.userId as string) ||
    (data.userId as string) ||
    (b.username as string) ||
    "مشارك";

  const comment =
    (b.comment as string) ||
    (data.comment as string) ||
    (b.commandParam as string) ||
    (data.commandParam as string) ||
    (b.message as string) ||
    (data.message as string) ||
    (b.text as string) ||
    (data.text as string) ||
    "";

  return { uniqueId: String(uniqueId).trim(), comment: String(comment).trim() };
}

function normalizeAnswer(comment: string): "A" | "B" | "C" | "D" | null {
  const c = comment
    .trim()
    .toUpperCase()
    .replace(/أ/g, "A")
    .replace(/ب/g, "B")
    .replace(/ج/g, "C")
    .replace(/د/g, "D");
  if (c === "A" || c === "B" || c === "C" || c === "D") return c;
  return null;
}

const router: IRouter = Router();

router.post("/webhook", (req: Request, res: Response) => {
  const { uniqueId, comment } = pickComment(req.body);

  console.log("[webhook] received:", { uniqueId, comment });

  if (!uniqueId || !comment) {
    res.json({ ok: true, ignored: true });
    return;
  }

  // Ensure player exists
  if (!players[uniqueId]) {
    players[uniqueId] = { score: 0, team: null };
  }
  const player = players[uniqueId];

  // Team join: "1" or "2"
  if (comment === "1" || comment === "٢" || comment === "١" || comment === "2") {
    const wantTeam: Team =
      comment === "1" || comment === "١" ? "team1" : "team2";
    if (player.team === null) {
      player.team = wantTeam;
      console.log(`[webhook] ${uniqueId} انضم إلى ${wantTeam}`);
    } else {
      console.log(`[webhook] ${uniqueId} حاول تغيير الفريق — مرفوض`);
    }
    res.json({ ok: true, players, teamScores });
    return;
  }

  // Answer: A/B/C/D
  const answer = normalizeAnswer(comment);
  if (answer) {
    if (answeredUsers.has(uniqueId)) {
      console.log(`[webhook] ${uniqueId} حاول الإجابة مرتين — مرفوض`);
      res.json({ ok: true, duplicate: true });
      return;
    }
    answeredUsers.add(uniqueId);

    if (answer === correctAnswer) {
      player.score += 10;
      if (player.team === "team1") teamScores.team1 += 10;
      else if (player.team === "team2") teamScores.team2 += 10;
      console.log(
        `[webhook] إجابة صحيحة من ${uniqueId} (+10) — نقاط الفريق الأول: ${teamScores.team1}, الثاني: ${teamScores.team2}`,
      );
    } else {
      console.log(`[webhook] إجابة خاطئة من ${uniqueId}: ${answer}`);
    }
  }

  res.json({ ok: true, players, teamScores });
});

// Set the correct answer for the current question and clear answered users
router.post("/webhook/question", (req: Request, res: Response) => {
  const body = (req.body ?? {}) as { correctAnswer?: string };
  const newAnswer = (body.correctAnswer || "A").toUpperCase();
  if (["A", "B", "C", "D"].includes(newAnswer)) {
    correctAnswer = newAnswer as "A" | "B" | "C" | "D";
  }
  answeredUsers.clear();
  console.log(`[webhook] سؤال جديد — الإجابة الصحيحة: ${correctAnswer}`);
  res.json({ ok: true, correctAnswer });
});

// Reset everything
router.post("/webhook/reset", (_req: Request, res: Response) => {
  for (const k of Object.keys(players)) delete players[k];
  teamScores.team1 = 0;
  teamScores.team2 = 0;
  answeredUsers.clear();
  console.log("[webhook] تم تصفير اللعبة");
  res.json({ ok: true });
});

router.get("/data", (_req: Request, res: Response) => {
  res.json({
    players,
    teamScores,
    correctAnswer,
    answeredCount: answeredUsers.size,
  });
});

export default router;
