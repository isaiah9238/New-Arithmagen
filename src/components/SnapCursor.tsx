'use client';

import { useState, useEffect } from 'react';

type SnapNode = {
  id: string;
  x: number;
  y: number;
  type: 'endpoint' | 'midpoint' | 'intersection';
};

const EXISTING_NODES: SnapNode[] = [
  { id: '1', x: 200, y: 200, type: 'endpoint' },
  { id: '2', x: 500, y: 200, type: 'endpoint' },
  { id: '3', x: 350, y: 400, type: 'intersection' },
];

const SNAP_RADIUS = 15;

export default function SnapCursor() {
  const [snappedNode, setSnappedNode] = useState<SnapNode | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleMouseMove = (e: MouseEvent) => {
      const mouseX = e.clientX;
      const mouseY = e.clientY;

      let nearest: SnapNode | null = null;
      let minDistance = SNAP_RADIUS;

      for (const node of EXISTING_NODES) {
        const dist = Math.hypot(node.x - mouseX, node.y - mouseY);
        if (dist < minDistance) {
          minDistance = dist;
          nearest = node;
        }
      }

      if (nearest !== null) {
        const target: SnapNode = nearest;
        setSnappedNode(target);
        setCursor({ x: target.x, y: target.y });
      } else {
        setSnappedNode(null);
        setCursor({ x: mouseX, y: mouseY });
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        transform: `translate(${cursor.x}px,${cursor.y}px)`,
      }}
    >
      {snappedNode ? (
        <div className="-translate-x-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-yellow-400 bg-transparent" />
          <span className="absolute left-4 top-[-10px] text-yellow-400 font-bold text-xs uppercase bg-black/80 px-1">
            {snappedNode.type}
          </span>
        </div>
      ) : (
        <div className="-translate-x-1/2 -translate-y-1/2">
          <div className="relative w-8 h-8 opacity-50">
            <div className="absolute left-1/2 top-0 h-full w-[1px] bg-white/80" />
            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/80" />
          </div>
        </div>
      )}
    </div>
  );
}
