// src/components/game/CanvasViewport.tsx
// The game board is a fixed 1920x1080 virtual stage scaled to fit the window.
// It is placed with absolute centring (not flex) so its unscaled size never overflows the window,
// which also means nothing can scroll it out of place.
import React, { useEffect, useRef, useState } from 'react';

export type GetCoords = (clientX: number, clientY: number) => { x: number; y: number };

interface CanvasViewportProps {
  children: (scale: number, getCoords: GetCoords) => React.ReactNode;
}

const VIRTUAL_WIDTH = 1920;
const VIRTUAL_HEIGHT = 1080;

export const CanvasViewport: React.FC<CanvasViewportProps> = ({ children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setScale(Math.min(w / VIRTUAL_WIDTH, h / VIRTUAL_HEIGHT));
      setPortrait(h > w * 1.1);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Screen coordinates -> virtual 1920x1080 coordinates
  const getVirtualCoords: GetCoords = (clientX, clientY) => {
    const rect = containerRef.current?.getBoundingClientRect();
    let x = clientX;
    let y = clientY;
    if (rect && rect.width > 0 && rect.height > 0) {
      x = ((clientX - rect.left) / rect.width) * VIRTUAL_WIDTH;
      y = ((clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT;
    }
    return {
      x: Math.max(0, Math.min(VIRTUAL_WIDTH, x)),
      y: Math.max(0, Math.min(VIRTUAL_HEIGHT, y)),
    };
  };

  return (
    <div className="fixed inset-0 bg-[#251E19] overflow-hidden select-none touch-none">
      {portrait && (
        <p className="absolute top-3 left-0 right-0 px-4 text-center text-base font-bold text-amber-100">
          화면을 가로로 돌리면 더 크게 볼 수 있어요.
        </p>
      )}
      <div
        ref={containerRef}
        className="absolute bg-[#F7F4EB] shadow-2xl overflow-hidden"
        style={{
          left: '50%',
          top: '50%',
          width: `${VIRTUAL_WIDTH}px`,
          height: `${VIRTUAL_HEIGHT}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children(scale, getVirtualCoords)}
      </div>
    </div>
  );
};
