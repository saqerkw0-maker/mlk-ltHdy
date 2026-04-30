# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/malek-al-tahaddi run dev` — run ملك التحدي frontend

## Artifacts

### ملك التحدي - TikTok Live (`artifacts/malek-al-tahaddi`)
- **Type**: react-vite (frontend-only, no backend needed)
- **Preview path**: `/`
- **Description**: نظام اختبارات ومسابقات تفاعلية للبث المباشر على TikTok
- **Language**: Arabic (RTL)
- **Stack**: React + Vite + Tailwind CSS + Cairo font
- **Features**:
  - واجهة بداية داكنة بأزرق كهربائي وذهبي
  - شاشة أسئلة مع مؤقت تنازلي وشريط تقدم
  - نظام استقبال إجابات الجمهور (A/B/C/D) مع محاكاة محلية
  - لوحة صدارة لأفضل 10 لاعبين
  - إدارة الأسئلة (إضافة/تعديل/حذف)
  - مؤثرات صوتية عبر Web Audio API
  - جاهز للربط مع TikTok Live API أو TikFinity Webhook

## Webhook ↔ Game Bridge

`artifacts/api-server` exposes:
- `POST /api/webhook` — TikFinity-style payload `{uniqueId, comment}`. Comment "1"/"2" (or Arabic ١/٢) joins teams; "A"-"D" (or Arabic أ/ب/ج/د) records an answer with a timestamp.
- `GET /api/data` — current state `{players, teamScores, correctAnswer, answeredCount}`. Each player includes `lastAnswer` and `answeredAt` so the UI can detect new answer events.
- `POST /api/reset` (also GET) — clears in-memory state.
- `POST /api/webhook/question` — sets `correctAnswer` and clears the per-question `answeredUsers` set + every player's `lastAnswer`.

The server tags each round with a `roundId` (UUID, regenerated on every `/api/reset` and `/api/webhook/question`), and tags each player's answer with the round it belongs to (`answerRoundId`). Duplicate same-question answers are ignored *before* `lastAnswer/answeredAt` are written, so they don't re-fire on the frontend.

`artifacts/malek-al-tahaddi/src/hooks/useWebhookSync.ts` polls `/api/data` every 1s and forwards events into `useGame`:
- On the team-join screen → calls `joinTeam(username, team)` once per username.
- On the question screen → calls `submitAnswer(...)` whenever a player's `answeredAt` advances *and* the entry's `answerRoundId` matches the frontend-tracked `expectedRoundId`.
- Wired in `App.tsx` alongside `useTikFinity` (WebSocket); both can be active.
- On game start the parent `await`s `/api/reset` and stores the returned `roundId`; on each new question it `await`s `/api/webhook/question` and stores the new `roundId`. Forwarding is paused (set `null`) during these transitions so stale snapshots can't leak across rounds.

See `artifacts/malek-al-tahaddi/README.md` for full documentation.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
