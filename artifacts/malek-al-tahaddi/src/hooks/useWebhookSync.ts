import { useEffect, useRef } from 'react';
import type { AnswerSubmission } from '../types';

type WebhookTeam = 'team1' | 'team2' | null;
type WebhookAnswer = 'A' | 'B' | 'C' | 'D' | null;

interface WebhookPlayer {
  score: number;
  team: WebhookTeam;
  lastAnswer: WebhookAnswer;
  answeredAt: number;
  answerRoundId: string | null;
}

interface WebhookData {
  players: Record<string, WebhookPlayer>;
  teamScores: { team1: number; team2: number };
  correctAnswer: string;
  answeredCount: number;
  roundId: string;
}

interface Options {
  enabled: boolean;
  /**
   * The current round id known to the frontend. Polls are ignored unless
   * `data.roundId === expectedRoundId` — this prevents stale answers from a
   * previous question (or pre-reset state) leaking into the new round.
   */
  expectedRoundId: string | null;
  onJoin?: (username: string, team: 1 | 2) => void;
  onAnswer?: (s: AnswerSubmission) => void;
}

/**
 * Polls /api/data and forwards webhook events into the in-memory game state.
 * - Team joins (comment "1" or "2") → onJoin(username, team)
 * - Letter answers (A/B/C/D) → onAnswer({ playerName, answer, timestamp })
 *
 * Designed to coexist with useTikFinity (WebSocket path). Both can be active.
 */
export function useWebhookSync({ enabled, expectedRoundId, onJoin, onAnswer }: Options) {
  const seenJoinsRef = useRef<Set<string>>(new Set());
  // Map<username, lastForwardedAnsweredAt>; safe to accumulate across rounds because
  // answeredAt is monotonic and we only forward when entry.answerRoundId matches.
  const seenAnswerAtRef = useRef<Map<string, number>>(new Map());

  const onJoinRef = useRef(onJoin);
  onJoinRef.current = onJoin;
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;

  // When the bridge is (re-)enabled (e.g., new game starts), forget which players
  // we've already announced as joined so a fresh game starts from a clean slate.
  useEffect(() => {
    if (enabled) {
      seenJoinsRef.current = new Set();
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch('/api/data', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as WebhookData;
        if (cancelled) return;

        // Skip stale snapshots: don't forward anything until the server's round
        // matches what the parent expects (i.e., reset/notify has completed).
        if (!expectedRoundId || data.roundId !== expectedRoundId) return;

        for (const [username, entry] of Object.entries(data.players ?? {})) {
          // Forward team joins (once per username per game)
          if (entry.team && !seenJoinsRef.current.has(username) && onJoinRef.current) {
            const team = entry.team === 'team1' ? 1 : 2;
            seenJoinsRef.current.add(username);
            onJoinRef.current(username, team);
            console.log(`[Webhook] ${username} انضم إلى الفريق ${team}`);
          }

          // Forward answers — only those tagged with the current round
          if (
            entry.lastAnswer &&
            entry.answeredAt > 0 &&
            entry.answerRoundId === expectedRoundId &&
            onAnswerRef.current
          ) {
            const lastSeen = seenAnswerAtRef.current.get(username) ?? 0;
            if (entry.answeredAt > lastSeen) {
              seenAnswerAtRef.current.set(username, entry.answeredAt);
              onAnswerRef.current({
                playerName: username,
                answer: entry.lastAnswer,
                timestamp: entry.answeredAt,
                team: entry.team === 'team1' ? 1 : entry.team === 'team2' ? 2 : undefined,
              });
              console.log(`[Webhook] ${username} أجاب ${entry.lastAnswer}`);
            }
          }
        }
      } catch {
        // silent — polling will retry
      }
    };

    poll();
    const id = setInterval(poll, 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [enabled, expectedRoundId]);
}

/** Reset API state at game start. Returns the new roundId, or null on failure. */
export async function resetWebhookState(): Promise<string | null> {
  try {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; roundId?: string };
    return data.roundId ?? null;
  } catch {
    return null;
  }
}

/** Tell the API which letter is correct for the new question. Returns the new roundId. */
export async function notifyWebhookNewQuestion(correctAnswer: string): Promise<string | null> {
  try {
    const res = await fetch('/api/webhook/question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correctAnswer }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; roundId?: string };
    return data.roundId ?? null;
  } catch {
    return null;
  }
}
