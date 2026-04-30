import { useEffect, useState } from 'react';

interface PlayerEntry {
  score: number;
  team: 'team1' | 'team2' | null;
}

interface LiveData {
  players: Record<string, PlayerEntry>;
  teamScores: { team1: number; team2: number };
  correctAnswer?: string;
  answeredCount?: number;
}

export function WebhookLivePanel() {
  const [data, setData] = useState<LiveData | null>(null);
  const [collapsed, setCollapsed] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const res = await fetch('/api/data', { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as LiveData;
        if (!cancelled) {
          setData(json);
          setError('');
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    };

    fetchData();
    const id = setInterval(fetchData, 2000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const playersList = data
    ? Object.entries(data.players).sort((a, b) => b[1].score - a[1].score)
    : [];

  return (
    <div
      dir="rtl"
      style={{
        position: 'fixed',
        bottom: 8,
        right: 8,
        zIndex: 9999,
        background: 'rgba(0,0,0,0.85)',
        color: '#ffffff',
        fontFamily: 'monospace',
        fontSize: 11,
        padding: '6px 8px',
        borderRadius: 6,
        maxWidth: 320,
        maxHeight: collapsed ? 28 : 320,
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        border: '1px solid rgba(255,255,255,0.15)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: 'pointer',
          userSelect: 'none',
        }}
        onClick={() => setCollapsed((c) => !c)}
      >
        <span>
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: error ? '#ef4444' : data ? '#22c55e' : '#facc15',
              marginLeft: 6,
              verticalAlign: 'middle',
            }}
          />
          Webhook Live ({playersList.length})
        </span>
        <span style={{ opacity: 0.7 }}>{collapsed ? '▲' : '▼'}</span>
      </div>
      {!collapsed && (
        <div style={{ marginTop: 6, maxHeight: 280, overflowY: 'auto' }}>
          {error && (
            <div style={{ color: '#fca5a5', marginBottom: 6 }}>
              خطأ: {error}
            </div>
          )}
          {data && (
            <>
              <div style={{ marginBottom: 6 }}>
                <span style={{ color: '#60a5fa' }}>الفريق الأول:</span>{' '}
                <b>{data.teamScores.team1}</b>
                <span style={{ marginRight: 12, color: '#f472b6' }}>
                  الفريق الثاني:
                </span>{' '}
                <b>{data.teamScores.team2}</b>
              </div>
              <div style={{ opacity: 0.85, marginBottom: 4 }}>
                الإجابة: <b>{data.correctAnswer ?? '—'}</b> | جاوب:{' '}
                {data.answeredCount ?? 0}
              </div>
              {playersList.length === 0 ? (
                <div style={{ opacity: 0.6 }}>لا يوجد لاعبون بعد...</div>
              ) : (
                <div>
                  {playersList.map(([name, p]) => (
                    <div
                      key={name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        borderTop: '1px solid rgba(255,255,255,0.1)',
                        paddingTop: 3,
                        marginTop: 3,
                      }}
                    >
                      <span>
                        {name}{' '}
                        <span style={{ opacity: 0.6 }}>
                          [
                          {p.team === 'team1'
                            ? '1'
                            : p.team === 'team2'
                              ? '2'
                              : '—'}
                          ]
                        </span>
                      </span>
                      <b>{p.score}</b>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
