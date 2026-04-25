import type { CompetitionRecord } from '../types';

const LS_HISTORY_KEY = 'mtc-history-v1';
const MAX_RECORDS = 20;

export function loadHistory(): CompetitionRecord[] {
  try {
    const raw = localStorage.getItem(LS_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function saveRecord(record: CompetitionRecord): void {
  try {
    const existing = loadHistory();
    const updated = [record, ...existing].slice(0, MAX_RECORDS);
    localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(updated));
  } catch {}
}

export function clearHistory(): void {
  try { localStorage.removeItem(LS_HISTORY_KEY); } catch {}
}

export function formatDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}
