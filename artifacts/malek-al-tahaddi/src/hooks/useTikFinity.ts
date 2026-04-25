import { useState, useEffect, useRef, useCallback } from 'react';
import type { AnswerSubmission } from '../types';

export type TikFinityStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const LS_URL_KEY = 'mtc-tikfinity-url';
const LS_ENABLED_KEY = 'mtc-tikfinity-enabled';

export function useTikFinity(onSubmitAnswer: (s: AnswerSubmission) => void) {
  const [status, setStatus] = useState<TikFinityStatus>('disconnected');
  const [wsUrl, setWsUrlState] = useState<string>(() => localStorage.getItem(LS_URL_KEY) ?? '');
  const [enabled, setEnabled] = useState<boolean>(() => localStorage.getItem(LS_ENABLED_KEY) === 'true');
  const [lastMessage, setLastMessage] = useState<string>('');
  const [messageCount, setMessageCount] = useState(0);
  const [answerCount, setAnswerCount] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const onSubmitRef = useRef(onSubmitAnswer);
  onSubmitRef.current = onSubmitAnswer;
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

          const upper = comment.toUpperCase();
          if (['A', 'B', 'C', 'D'].includes(upper)) {
            setAnswerCount(c => c + 1);
            onSubmitRef.current({
              playerName: nickname,
              answer: upper as 'A' | 'B' | 'C' | 'D',
              timestamp: Date.now(),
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
    enabled,
    lastMessage,
    messageCount,
    answerCount,
    saveUrl,
    testConnection,
    enableConnection,
    disableConnection,
  };
}
