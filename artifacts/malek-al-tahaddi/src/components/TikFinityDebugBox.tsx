import { useEffect, useRef, useState } from 'react';
import { DraggablePanel } from './DraggablePanel';

const WS_URL = 'wss://api.tikfinity.zerody.one/ws';
const MAX_LINES = 8;

interface Props {
  onClose?: () => void;
}

export function TikFinityDebugBox({ onClose }: Props) {
  const [status, setStatus] = useState<string>('جارٍ الاتصال...');
  const [statusColor, setStatusColor] = useState<string>('#facc15');
  const [lines, setLines] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);

  const pushLine = (text: string) => {
    setLines((prev) => {
      const next = [...prev, text];
      if (next.length > MAX_LINES) next.shift();
      return next;
    });
  };

  useEffect(() => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(WS_URL);
      wsRef.current = ws;
    } catch {
      setStatus('خطأ في الاتصال');
      setStatusColor('#ef4444');
      return;
    }

    ws.onopen = () => {
      setStatus('تم الاتصال');
      setStatusColor('#22c55e');
    };

    ws.onerror = () => {
      setStatus('خطأ في الاتصال');
      setStatusColor('#ef4444');
    };

    ws.onclose = () => {
      setStatus('تم إغلاق الاتصال');
      setStatusColor('#6b7280');
    };

    ws.onmessage = (event) => {
      const raw =
        typeof event.data === 'string' ? event.data : JSON.stringify(event.data);
      pushLine(raw.length > 180 ? raw.slice(0, 180) + '…' : raw);
    };

    return () => {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const header = (
    <div
      data-no-drag
      onClick={() => setCollapsed(c => !c)}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, cursor: 'pointer', userSelect: 'none' }}
    >
      <span>
        <span
          style={{
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: statusColor,
            marginRight: 6,
            verticalAlign: 'middle',
          }}
        />
        TikFinity: {status}
      </span>
      <span style={{ opacity: 0.7 }}>{collapsed ? '▲' : '▼'}</span>
    </div>
  );

  return (
    <DraggablePanel
      storageKey="mtc-tikfinity-box-pos"
      defaultPosition={{ bottom: 8, left: 8 }}
      width={360}
      onClose={onClose}
      closeTitle="إيقاف اللوحة"
      header={header}
      dir="ltr"
      collapsed={collapsed}
      collapsedHeight={40}
      expandedMaxHeight={240}
    >
      {!collapsed && (
        <div
          style={{
            marginTop: 6,
            maxHeight: 180,
            overflowY: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            lineHeight: 1.35,
          }}
        >
          {lines.length === 0 ? (
            <div style={{ opacity: 0.6 }}>بانتظار البيانات...</div>
          ) : (
            lines.map((l, i) => (
              <div key={i} style={{ borderTop: i ? '1px solid rgba(255,255,255,0.1)' : 'none', paddingTop: i ? 4 : 0, marginTop: i ? 4 : 0 }}>
                {l}
              </div>
            ))
          )}
        </div>
      )}
    </DraggablePanel>
  );
}
