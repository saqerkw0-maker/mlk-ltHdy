const express = require("express");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let players = {};
let teamScores = { team1: 0, team2: 0 };

app.post("/api/webhook", (req, res) => {
  const body = req.body || {};
  console.log("🔥 Webhook:", body);

  const username =
    (body.user && body.user.uniqueId) || body.uniqueId || "unknown";

  const rawComment = body.comment || body.commandParam || body.text || "";
  const comment = String(rawComment).trim().toLowerCase();

  if (!players[username]) {
    players[username] = { score: 0, team: null };
  }

  if (comment === "1") {
    players[username].team = "team1";
    console.log(`👤 ${username} → team1`);
  } else if (comment === "2") {
    players[username].team = "team2";
    console.log(`👤 ${username} → team2`);
  } else if (comment === "a") {
    const team = players[username].team;
    if (team) {
      players[username].score += 10;
      teamScores[team] += 10;
      console.log(`✅ +10 → ${username} (${team})`);
    } else {
      console.log(`⚠️ ${username} answered but no team`);
    }
  }

  res.sendStatus(200);
});

app.get("/api/data", (_req, res) => {
  res.json({ players, teamScores });
});

app.get("/api/reset", (_req, res) => {
  players = {};
  teamScores = { team1: 0, team2: 0 };
  console.log("🔄 Reset");
  res.send("Game reset");
});

app.get("/", (_req, res) => {
  res.type("text/plain").send(
    "TikTok Live Webhook Server\n\n" +
    "POST /api/webhook  - receive TikFinity events\n" +
    "GET  /api/data     - view players & team scores\n" +
    "GET  /api/reset    - reset the game"
  );
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
