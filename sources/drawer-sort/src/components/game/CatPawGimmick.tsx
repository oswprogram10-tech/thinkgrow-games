// src/components/game/CatPawGimmick.tsx
// The cat's paw comes down into the workbench. Drawn inside the workbench box (position: relative), so it
// scales with the layout instead of a fixed board.
import React, { useEffect, useRef, useState } from 'react';
import { CatActionState } from '../../types/game';
import { sound } from '../../utils/audio';

interface CatPawGimmickProps {
  catState: CatActionState;
  onCatDefended: () => void;
  onPawStrike: () => void;
  onAnimationEnd: () => void;
}

export const CatPawGimmick: React.FC<CatPawGimmickProps> = ({ catState, onCatDefended, onPawStrike, onAnimationEnd }) => {
  const [left, setLeft] = useState(50); // % of the workbench width
  // Latest callbacks without restarting the timers below on every parent render.
  const strikeRef = useRef(onPawStrike);
  const endRef = useRef(onAnimationEnd);
  strikeRef.current = onPawStrike;
  endRef.current = onAnimationEnd;

  useEffect(() => {
    if (catState === 'WARNING') {
      sound.playCatMeow();
      setLeft(20 + Math.random() * 60);
    } else if (catState === 'SWIPE_IN') {
      const timer = setTimeout(() => strikeRef.current(), 350);
      return () => clearTimeout(timer);
    } else if (catState === 'SWIPE_OUT' || catState === 'SCARED_OFF') {
      const timer = setTimeout(() => endRef.current(), 400);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [catState]);

  if (catState === 'IDLE') return null;
  // Chased away by a tap, a click or the Esc key.
  const isHurt = catState === 'SCARED_OFF';
  const pawDown = catState === 'SWIPE_IN';

  const defend = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (catState === 'SWIPE_IN' || catState === 'WARNING') {
      sound.playCatScared();
      onCatDefended();
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden rounded-3xl" aria-hidden="true">
      {catState === 'WARNING' && (
        <div
          className="absolute top-2 -translate-x-1/2 flex flex-col items-center motion-safe:animate-bounce pointer-events-auto cursor-pointer"
          style={{ left: `${left}%` }}
          onPointerDown={defend}
        >
          <div className="bg-amber-100 text-amber-900 border-2 border-amber-700 px-4 py-2 rounded-full shadow-lg font-bold text-base sm:text-lg whitespace-nowrap">
            🐾 야옹~ (탭해서 쫓아내세요!)
          </div>
          <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[10px] border-t-amber-700" />
        </div>
      )}

      <div
        className="absolute top-0 w-24 sm:w-32 pointer-events-auto cursor-pointer transition-transform duration-300 ease-out"
        style={{ left: `${left}%`, transform: `translate(-50%, ${pawDown ? '-25%' : '-105%'})${isHurt ? ' rotate(12deg)' : ''}` }}
        onPointerDown={defend}
      >
        <svg viewBox="0 0 220 380" className="w-full h-auto drop-shadow-2xl">
          <path d="M 60 -100 L 70 240 Q 75 280 60 300 L 160 300 Q 145 280 150 240 L 160 -100 Z" fill="#D97706" stroke="#92400E" strokeWidth="4" />
          <path d="M 72 60 Q 110 50 148 60" stroke="#78350F" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M 75 140 Q 110 130 145 140" stroke="#78350F" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M 73 210 Q 110 200 147 210" stroke="#78350F" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M 60 270 Q 50 310 55 340 Q 60 370 110 370 Q 160 370 165 340 Q 170 310 160 270 Z" fill="#FFFBEB" stroke="#92400E" strokeWidth="4" />
          <ellipse cx="110" cy="335" rx="26" ry="18" fill="#F472B6" stroke="#DB2777" strokeWidth="2" />
          <circle cx="72" cy="315" r="9" fill="#F472B6" stroke="#DB2777" strokeWidth="2" />
          <circle cx="95" cy="300" r="10" fill="#F472B6" stroke="#DB2777" strokeWidth="2" />
          <circle cx="125" cy="300" r="10" fill="#F472B6" stroke="#DB2777" strokeWidth="2" />
          <circle cx="148" cy="315" r="9" fill="#F472B6" stroke="#DB2777" strokeWidth="2" />
        </svg>
      </div>

      {isHurt && (
        <div
          className="absolute top-3 -translate-x-1/2 bg-red-700 text-white font-extrabold text-lg px-4 py-1.5 rounded-full shadow-lg"
          style={{ left: `${left}%` }}
        >
          하악!!
        </div>
      )}
    </div>
  );
};
