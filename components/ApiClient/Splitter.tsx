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

  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    const startSize = size;
    const startPointer = isVertical ? event.clientX : event.clientY;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;

      const container = containerRef.current;
      const containerSize = isVertical ? container.clientWidth : container.clientHeight;
      const delta = (isVertical ? e.clientX : e.clientY) - startPointer;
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
      <div style={{ flex: `0 0 ${size}%` }} className="min-h-0 min-w-0 overflow-hidden">
        {children[0]}
      </div>

      <div
        onMouseDown={handleMouseDown}
        className={`${isVertical ? 'h-full w-1 cursor-col-resize' : 'h-1 w-full cursor-row-resize'} shrink-0 bg-border hover:bg-api-orange/30 transition-colors select-none`}
      />

      <div style={{ flex: `0 0 ${100 - size}%` }} className="min-h-0 min-w-0 overflow-hidden">
        {children[1]}
      </div>
    </div>
  );
}
