const express = require("express");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let players = {};
let teamScores = { team1: 0, team2: 0 };

app.post("/api/webhook", (req, res) => {
  const body = req.body || {};
  console.log("🔥 Webhook:", body);

  const username = (body.user && body.user.uniqueId) || "unknown";
  const rawComment = body.comment || body.text || "";
  const comment = String(rawComment).trim().toUpperCase();

  if (!players[username]) {
    players[username] = { score: 0, team: null };
  }

  if (comment === "1") {
    players[username].team = "team1";
    console.log(`👤 ${username} → team1`);
  } else if (comment === "2") {
    players[username].team = "team2";
    console.log(`👤 ${username} → team2`);
  } else if (comment === "A") {
    teamScores.team1 += 10;
    players[username].score += 10;
    console.log(`✅ A → +10 team1 (by ${username})`);
  } else if (comment === "B") {
    teamScores.team2 += 10;
    players[username].score += 10;
    console.log(`✅ B → +10 team2 (by ${username})`);
  }

  res.sendStatus(200);
});

app.get("/api/data", (_req, res) => {
  res.json({ players, teamScores });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
