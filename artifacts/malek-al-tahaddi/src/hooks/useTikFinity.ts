import { useState, useEffect, useRef, useCallback } from 'react';
import type { AnswerSubmission } from '../types';

export type TikFinityStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export function useTikFinity(
  onSubmitAnswer: (s: AnswerSubmission) => void,
  onTeamJoin?: (playerName: string, team: 1 | 2) => void,
  teamNames?: { team1: string; team2: string },
  username = '',
) {
  const LS_URL_KEY = `mtc-tikfinity-url:${username}`;
  const LS_ENABLED_KEY = `mtc-tikfinity-enabled:${username}`;
  const LS_WEBHOOK_KEY = `mtc-tikfinity-webhook:${username}`;

  const DEFAULT_WS_URL = 'wss://api.tikfinity.zerody.one/ws';

  const [status, setStatus] = useState<TikFinityStatus>('disconnected');
  const [wsUrl, setWsUrlState] = useState<string>(() => localStorage.getItem(LS_URL_KEY) ?? DEFAULT_WS_URL);
  const [webhookUrl, setWebhookUrlState] = useState<string>(() => localStorage.getItem(LS_WEBHOOK_KEY) ?? '');
  const [enabled, setEnabled] = useState<boolean>(() => localStorage.getItem(LS_ENABLED_KEY) === 'true');
  const [lastMessage, setLastMessage] = useState<string>('');
  const [messageCount, setMessageCount] = useState(0);
  const [answerCount, setAnswerCount] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const onSubmitRef = useRef(onSubmitAnswer);
  onSubmitRef.current = onSubmitAnswer;
  const onTeamJoinRef = useRef(onTeamJoin);
  onTeamJoinRef.current = onTeamJoin;
  const teamNamesRef = useRef(teamNames);
  teamNamesRef.current = teamNames;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const closeWs = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.onmessage = null;
      wsRef.current.onopen = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const connectWs = useCallback((url: string) => {
    closeWs();
    if (!url.trim()) {
      setStatus('disconnected');
      return;
    }
    setStatus('connecting');
    try {
      const ws = new WebSocket(url.trim());
      wsRef.current = ws;

      ws.onopen = () => setStatus('connected');

      ws.onclose = () => {
        setStatus('disconnected');
        if (enabledRef.current) {
          setTimeout(() => {
            if (enabledRef.current) connectWs(url);
          }, 5000);
        }
      };

      ws.onerror = () => {
        setStatus('error');
      };

      ws.onmessage = (event) => {
        try {
          setMessageCount(c => c + 1);
          const raw = typeof event.data === 'string' ? event.data : JSON.stringify(event.data);
          setLastMessage(raw.slice(0, 200));

          const data = JSON.parse(raw);

          // Filter: only handle TikTok comments (ignore gifts, likes, follows, etc.)
          const eventType: string = (data?.event ?? data?.type ?? data?.data?.event ?? '').toString().toLowerCase();
          if (eventType && eventType !== 'comment' && eventType !== 'chat') {
            return;
          }

          const comment: string = (
            data?.data?.comment ??
            data?.data?.message ??
            data?.comment ??
            data?.message ??
            data?.text ??
            ''
          ).toString().trim();

          const nickname: string = (
            data?.data?.nickname ??
            data?.data?.uniqueId ??
            data?.data?.userId ??
            data?.nickname ??
            data?.uniqueId ??
            data?.username ??
            'مشارك'
          ).toString();

          // Debug log for received TikTok comments
          if (comment) {
            console.log('[TikFinity] comment received:', { username: nickname, comment });
          }

          // Try to parse team + answer together, e.g. "1 A", "2B", "١ ب"
          // Arabic letter equivalents: أ=A, ب=B, ج=C, د=D
          const normalized = comment.trim()
            .replace(/[١]/g, '1').replace(/[٢]/g, '2')
            .replace(/أ/g, 'A').replace(/ب/g, 'B')
            .replace(/ج/g, 'C').replace(/د/g, 'D');

          // ── Team-join phase detection ──
          if (onTeamJoinRef.current) {
            const commentLower = comment.trim().toLowerCase();
            const t1 = (teamNamesRef.current?.team1 ?? '').trim().toLowerCase();
            const t2 = (teamNamesRef.current?.team2 ?? '').trim().toLowerCase();
            let joinedTeam: 1 | 2 | undefined;
            if (normalized === '1' || (t1 && commentLower === t1)) {
              joinedTeam = 1;
            } else if (normalized === '2' || (t2 && commentLower === t2)) {
              joinedTeam = 2;
            }
            if (joinedTeam !== undefined) {
              onTeamJoinRef.current(nickname, joinedTeam);
              setAnswerCount(c => c + 1);
              return;
            }
          }

          const teamAnswerMatch = normalized.match(/^([12])\s*([AaBbCcDd])$/);
          const soloAnswerMatch = normalized.match(/^([AaBbCcDd])$/);

          let detectedTeam: 1 | 2 | undefined;
          let detectedAnswer: 'A' | 'B' | 'C' | 'D' | undefined;

          if (teamAnswerMatch) {
            detectedTeam = teamAnswerMatch[1] === '1' ? 1 : 2;
            detectedAnswer = teamAnswerMatch[2].toUpperCase() as 'A' | 'B' | 'C' | 'D';
          } else if (soloAnswerMatch) {
            detectedAnswer = soloAnswerMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
          }

          if (detectedAnswer) {
            setAnswerCount(c => c + 1);
            onSubmitRef.current({
              playerName: nickname,
              answer: detectedAnswer,
              timestamp: Date.now(),
              team: detectedTeam,
            });
          }
        } catch {}
      };
    } catch {
      setStatus('error');
    }
  }, [closeWs]);

  const saveUrl = useCallback((url: string) => {
    setWsUrlState(url);
    localStorage.setItem(LS_URL_KEY, url);
  }, []);

  const saveWebhookUrl = useCallback((url: string) => {
    setWebhookUrlState(url);
    localStorage.setItem(LS_WEBHOOK_KEY, url);
  }, []);

  const testConnection = useCallback((url: string) => {
    setStatus('connecting');
    closeWs();
    try {
      const ws = new WebSocket(url.trim());
      wsRef.current = ws;
      const timeout = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          ws.close();
          setStatus('error');
        }
      }, 6000);
      ws.onopen = () => {
        clearTimeout(timeout);
        setStatus('connected');
        if (!enabledRef.current) {
          setTimeout(() => {
            ws.close();
          }, 2000);
        }
      };
      ws.onerror = () => {
        clearTimeout(timeout);
        setStatus('error');
      };
      ws.onclose = () => {
        if (!enabledRef.current) setStatus('disconnected');
      };
    } catch {
      setStatus('error');
    }
  }, [closeWs]);

  const enableConnection = useCallback((url: string) => {
    setEnabled(true);
    localStorage.setItem(LS_ENABLED_KEY, 'true');
    connectWs(url);
  }, [connectWs]);

  const disableConnection = useCallback(() => {
    setEnabled(false);
    localStorage.setItem(LS_ENABLED_KEY, 'false');
    closeWs();
    setStatus('disconnected');
  }, [closeWs]);

  useEffect(() => {
    if (enabled && wsUrl.trim()) {
      connectWs(wsUrl);
    }
    return () => {
      closeWs();
    };
  }, []);

  return {
    status,
    wsUrl,
    webhookUrl,
    enabled,
    lastMessage,
    messageCount,
    answerCount,
    saveUrl,
    saveWebhookUrl,
    testConnection,
    enableConnection,
    disableConnection,
  };
}
