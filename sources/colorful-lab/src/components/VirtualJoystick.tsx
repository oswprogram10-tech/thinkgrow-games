import React, { useRef, useState } from 'react';
import type { Point } from '../types/game';

interface VirtualJoystickProps {
  onMove: (vector: Point) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<boolean>(false);
  const [knobPos, setKnobPos] = useState<Point>({ x: 0, y: 0 });
  const touchIdRef = useRef<number | null>(null);
  const centerRef = useRef<Point>({ x: 0, y: 0 });

  const radius = 45; // Maximum joystick radius

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    touchIdRef.current = touch.identifier;

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      centerRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    setActive(true);
    updateKnob(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        updateKnob(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove({ x: 0, y: 0 });
        break;
      }
    }
  };

  const updateKnob = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= radius) {
      setKnobPos({ x: dx, y: dy });
      onMove({ x: dx / radius, y: dy / radius });
    } else {
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * radius;
      const ky = Math.sin(angle) * radius;
      setKnobPos({ x: kx, y: ky });
      onMove({ x: Math.cos(angle), y: Math.sin(angle) });
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      aria-hidden="true"
      className="relative w-28 h-28 rounded-full bg-white/85 border-2 border-[var(--rule)] flex items-center justify-center select-none touch-none"
    >
      {/* Center crosshair / guide */}
      <div className="absolute w-2 h-2 rounded-full bg-[var(--rule-lip)]" />

      {/* Moving Knob */}
      <div
        className={`w-12 h-12 rounded-full border-2 border-b-4 transition-transform duration-75 flex items-center justify-center ${
          active ? 'bg-[var(--go)] border-[var(--go-lip)]' : 'bg-white border-[var(--rule-lip)]'
        }`}
        style={{
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
        }}
      >
        <span className="text-xs">🕹️</span>
      </div>
    </div>
  );
};
