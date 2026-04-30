# TikTok Live Game — Minimal Express Webhook Server

## Overview
A minimal Express.js webhook server for TikTok Live games via TikFinity.
Listens for chat events, manages two teams, and tracks A/B/C/D quiz answers.

## Structure
- `server.js` — Express server with all routes and game logic
- `index.html` — Simple live scoreboard UI (auto-refreshes every 2s)
- `package.json` — Single dependency: `express`

## Routes
- `POST /api/webhook` — TikFinity sends chat comments here
  - Accepts `uniqueId` or `user.uniqueId` for username
  - Accepts `comment`, `commandParam`, or `text` for the chat content
  - Normalizes Arabic numerals (٠–٩ → 0–9) and Arabic letters (أ ب ج د → A B C D)
  - `1` / `2` → join team 1 / team 2
  - `A` / `B` / `C` / `D` → submit answer (+10 pts if correct, only first answer counts)
- `GET  /api/data` — Returns current state (players, team scores, current correct answer)
- `POST /api/question` — Set the next question's correct answer (`{ "correctAnswer": "B" }`) and clear answered list
- `GET  /api/reset` — Reset all players, scores, and answers
- `GET  /` — Live scoreboard UI

## Run
- `node server.js` (workflow auto-starts on port 3000)

## TikFinity Setup
Point TikFinity webhook to: `https://<your-deploy-domain>/api/webhook`
