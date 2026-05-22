import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface Props {
  storageKey: string;
  defaultPosition: { top?: number; bottom?: number; left?: number; right?: number };
  zIndex?: number;
  width?: number;
  onClose?: () => void;
  closeTitle?: string;
  header: ReactNode;
  children: ReactNode;
  dir?: 'rtl' | 'ltr';
  collapsed: boolean;
  collapsedHeight: number;
  expandedMaxHeight: number;
}

interface Pos { x: number; y: number }

function loadPos(key: string): Pos | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const p = JSON.parse(raw) as Pos;
    if (typeof p?.x === 'number' && typeof p?.y === 'number') return p;
  } catch {}
  return null;
}

function clampToViewport(p: Pos, w = 280, h = 40): Pos {
  const maxX = Math.max(0, window.innerWidth - w);
  const maxY = Math.max(0, window.innerHeight - h);
  return { x: Math.min(Math.max(0, p.x), maxX), y: Math.min(Math.max(0, p.y), maxY) };
}

export function DraggablePanel({
  storageKey, defaultPosition, zIndex = 9999, width = 320,
  onClose, closeTitle = 'إغلاق', header, children, dir = 'rtl',
  collapsed, collapsedHeight, expandedMaxHeight,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos | null>(() => loadPos(storageKey));
  const posRef = useRef<Pos | null>(pos);
  const dragRef = useRef<{ offsetX: number; offsetY: number; pointerId: number } | null>(null);
  const movedRef = useRef(false);

  function applyPos(next: Pos) {
    posRef.current = next;
    setPos(next);
  }

  // Initialize from default position once we know the viewport
  useEffect(() => {
    if (pos) return;
    const w = rootRef.current?.offsetWidth ?? width;
    const h = rootRef.current?.offsetHeight ?? 40;
    const x = defaultPosition.left !== undefined
      ? defaultPosition.left
      : Math.max(0, window.innerWidth - w - (defaultPosition.right ?? 8));
    const y = defaultPosition.top !== undefined
      ? defaultPosition.top
      : Math.max(0, window.innerHeight - h - (defaultPosition.bottom ?? 8));
    applyPos({ x, y });
  }, [pos, defaultPosition, width]);

  // Re-clamp on window resize so panel doesn't get stuck off-screen
  useEffect(() => {
    const onResize = () => {
      const current = posRef.current;
      if (!current) return;
      const clamped = clampToViewport(current, rootRef.current?.offsetWidth ?? width, rootRef.current?.offsetHeight ?? 40);
      applyPos(clamped);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [width]);

  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest('[data-no-drag]')) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      pointerId: e.pointerId,
    };
    movedRef.current = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    movedRef.current = true;
    const next = clampToViewport(
      { x: e.clientX - dragRef.current.offsetX, y: e.clientY - dragRef.current.offsetY },
      rootRef.current?.offsetWidth ?? width,
      rootRef.current?.offsetHeight ?? 40,
    );
    applyPos(next);
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!dragRef.current) return;
    try { (e.currentTarget as HTMLElement).releasePointerCapture(dragRef.current.pointerId); } catch {}
    dragRef.current = null;
    // Save the latest known position from the ref — state updates are async so
    // reading `pos` here could persist a stale coordinate on fast drag-release.
    const latest = posRef.current;
    if (latest) {
      try { localStorage.setItem(storageKey, JSON.stringify(latest)); } catch {}
    }
    if (movedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  const style: CSSProperties = {
    position: 'fixed',
    top: pos?.y ?? 0,
    left: pos?.x ?? 0,
    visibility: pos ? 'visible' : 'hidden',
    zIndex,
    background: 'rgba(0,0,0,0.85)',
    color: '#ffffff',
    fontFamily: 'monospace',
    fontSize: 11,
    padding: '6px 8px',
    borderRadius: 6,
    width,
    maxHeight: collapsed ? collapsedHeight : expandedMaxHeight,
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
    border: '1px solid rgba(255,255,255,0.15)',
    touchAction: 'none',
  };

  return (
    <div ref={rootRef} dir={dir} style={style}>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'move',
          userSelect: 'none',
          touchAction: 'none',
        }}
      >
        <span
          data-no-drag
          title={closeTitle}
          onClick={(e) => { e.stopPropagation(); onClose?.(); }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 18,
            height: 18,
            borderRadius: 4,
            background: 'rgba(239,68,68,0.85)',
            color: '#fff',
            fontWeight: 900,
            fontSize: 12,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >×</span>
        <div style={{ flex: 1, minWidth: 0 }}>{header}</div>
        <span style={{ opacity: 0.5, fontSize: 10 }}>⤧</span>
      </div>
      {children}
    </div>
  );
}
