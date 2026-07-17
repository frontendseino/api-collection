'use client';

import { useRef, useState } from 'react';

interface SplitterProps {
  children: [React.ReactNode, React.ReactNode];
  orientation?: 'horizontal' | 'vertical';
  initialSize?: number;
}

export function Splitter({
  children,
  orientation = 'vertical',
  initialSize = 50,
}: SplitterProps) {
  const [size, setSize] = useState(initialSize);
  const containerRef = useRef<HTMLDivElement>(null);
  const isVertical = orientation === 'vertical';

  const handleMouseDown = () => {
    const startSize = size;
    const startX = window.event instanceof MouseEvent ? window.event.clientX : 0;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const containerSize = isVertical ? container.clientWidth : container.clientHeight;
      const delta = isVertical ? e.clientX - startX : e.clientY - startX;
      const newSize = Math.max(20, Math.min(80, startSize + (delta / containerSize) * 100));
      setSize(newSize);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div
      ref={containerRef}
      className={`flex ${isVertical ? 'flex-row' : 'flex-col'} h-full w-full`}
    >
      <div style={{ flex: `0 0 ${size}%` }} className="overflow-hidden">
        {children[0]}
      </div>

      <div
        onMouseDown={handleMouseDown}
        className={`${isVertical ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'} bg-border hover:bg-api-orange/30 transition-colors select-none`}
      />

      <div style={{ flex: `0 0 ${100 - size}%` }} className="overflow-hidden">
        {children[1]}
      </div>
    </div>
  );
}
