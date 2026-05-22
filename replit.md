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

## Cross-device sync (settings + question banks)

`artifacts/api-server` persists per-user state in JSON files under `artifacts/api-server/data/`:
- `user-settings.json` — game settings (see `routes/settings.ts`).
- `user-questions.json` — question banks + active selection (see `routes/questions.ts`). Endpoints:
  - `GET  /api/questions/:username` → `{ data: { banks, activeBankIds } }` (404 if none yet)
  - `PUT  /api/questions/:username` body `{ data: { banks, activeBankIds } }`

`useGame.ts` hydration: on mount it `fetch`es both settings and banks; server wins over localStorage. A `banksHydratedRef` guard prevents the local default bank from overwriting server data during the brief pre-hydration window. After hydration, bank changes are debounced and pushed (800ms) — the same shape used for settings (500ms). localStorage remains the offline fallback. Payload size is bounded by the server's `5mb` JSON limit (`app.ts`), which fits the base64 images that questions can carry.

## Webhook ↔ Game Bridge

`artifacts/api-server` exposes:
- `POST /api/webhook` — TikFinity-style payload. Reads username from any of `uniqueId | username | value1 | nickname | user.uniqueId | user.nickname` (skips `tikfinityUsername` which is the broadcaster). Reads comment from any of `comment | commandParams | commandParam | content | text | value2`. Recognizes joins as `1`/`2`/`١`/`٢` or Arabic phrases "الفريق الأول"/"الفريق الثاني" (and `الأول`/`الثاني` alone); answers as `A`/`B`/`C`/`D` (Latin or Arabic letter forms). Anything else is ignored (chat noise).
- `GET /api/data` — current state `{players, teamScores, correctAnswer, answeredCount}`. Each player includes `lastAnswer` and `answeredAt` so the UI can detect new answer events.
- `POST /api/reset` (also GET) — clears in-memory state.
- `POST /api/webhook/question` — sets `correctAnswer` and clears the per-question `answeredUsers` set + every player's `lastAnswer`.

The server tags each round with a `roundId` (UUID, regenerated on every `/api/reset` and `/api/webhook/question`), and tags each player's answer with the round it belongs to (`answerRoundId`). Duplicate same-question answers are ignored *before* `lastAnswer/answeredAt` are written, so they don't re-fire on the frontend.

`artifacts/malek-al-tahaddi/src/hooks/useWebhookSync.ts` polls `/api/data` every 1s and forwards events into `useGame`:
- On the team-join screen → calls `joinTeam(username, team)` once per username.
- On the question screen → calls `submitAnswer(...)` whenever a player's `answeredAt` advances *and* the entry's `answerRoundId` matches the frontend-tracked `expectedRoundId`.
- Wired in `App.tsx` alongside `useTikFinity` (WebSocket); both can be active.
- On game start the parent `await`s `/api/reset` and stores the returned `roundId`; on each new question it `await`s `/api/webhook/question` and stores the new `roundId`. Forwarding is paused (set `null`) during these transitions so stale snapshots can't leak across rounds.

## TikFinity / Webhook debug overlays visibility

Two independent settings control the floating debug panels (both default `false`):
- `settings.showTikfinityBox` → `TikFinityDebugBox` (bottom-left WebSocket connection status)
- `settings.showWebhookPanel` → `WebhookLivePanel` (bottom-right webhook activity)

Each has its own toggle in `SettingsScreen` (data-testids `button-toggle-tikfinity-box` and `button-toggle-webhook-panel`). Visibility is bridged from `GameApp` (which owns `settings`) up to `App` via the `useDebugVisibility(username)` hook in `App.tsx`, which reads `localStorage` key `mtc-settings-v1:<username>` and listens for both the `storage` event and the `mtc-settings-updated` window CustomEvent. `useGame` dispatches `mtc-settings-updated` from both `setSettings` and the server-hydration path so App stays in sync.

Backward-compat: the legacy single flag `showTikfinityDebug` is migrated by `migrateLegacyTikfinityFlag` (called inside both `loadPersistedSettings` and `fetchSettingsFromServer`) — its value is copied to both new flags when they are missing, then the legacy key is dropped.

## Question shuffle and bank interleaving

Three settings control the question pool composed by `startGame` in `useGame.ts` (all default `true`):
- `settings.shuffleQuestions` — randomize the order of questions in the pool.
- `settings.shuffleAnswers` — randomize the A/B/C/D positions of each question's options. Implemented by `shuffleQuestionOptions`, which shuffles by **original key** (not value) and remaps `correct` via the new index, so duplicate option texts can't drift the correct letter.
- `settings.interleaveBanks` — when more than one bank is selected, draw round-robin across banks (each bank shuffled internally first), preferring a different bank than the previous pick. This prevents adjacent same-category questions (e.g., two "capitals" questions back-to-back).
- `settings.mergeBankIds: string[]` — explicit subset of banks to use for the merge. Honored **only** when `interleaveBanks` is ON. Empty/missing → falls back to `activeBankIds` (existing behavior). Picked banks NOT in `activeBankIds` are still honored (the picker shows them with a "غير نشطة" tag).

Bank picker UX: When `interleaveBanks` is ON, `SettingsScreen` renders a checkbox-style row per bank (data-testid `button-toggle-merge-bank-<bankId>`) plus a "مسح التحديد" button (`button-clear-merge-banks`). Helper text changes based on selection count (0 → fallback to active, 1 → single bank, 2+ → round-robin merge). Stale IDs (banks deleted but still in `mergeBankIds`) are filtered out both in the UI count and in `startGame`. Empty-pool guard: if the final pool ends up with 0 questions, `startGame` `alert`s the user and does not transition screens.

Toggles in `SettingsScreen` use data-testids `button-toggle-shuffle-questions`, `button-toggle-shuffle-answers`, `button-toggle-interleave-banks`.

## Group-turn (دوري التناوب) reveal semantics

In `useGame.ts`/`QuestionScreen.tsx`, `manualCorrectAnswer` represents the **team's selection** (what the host tapped on their behalf), NOT the actual correct answer. The UI always paints `question.correct` green; if the team's selection differs, that option is painted red. Team `+1` and individual player scores are awarded only when the selection matches `question.correct`. Score recalculation in `revealWithManualAnswer` is guarded by `scoresCalcIndexRef` so a near-simultaneous timer expiry + host tap can't double-score.

See `artifacts/malek-al-tahaddi/README.md` for full documentation.

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
