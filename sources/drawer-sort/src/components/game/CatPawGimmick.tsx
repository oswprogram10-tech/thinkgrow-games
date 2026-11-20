// src/components/game/CatPawGimmick.tsx
import React, { useEffect, useRef, useState } from 'react';
import { CatActionState } from '../../types/game';
import { sound } from '../../utils/audio';

interface CatPawGimmickProps {
  catState: CatActionState;
  onCatDefended: () => void;
  onPawStrike: () => void;
  onAnimationEnd: () => void;
}

export const CatPawGimmick: React.FC<CatPawGimmickProps> = ({
  catState,
  onCatDefended,
  onPawStrike,
  onAnimationEnd,
}) => {
  const [pawPosition, setPawPosition] = useState<{ x: number; y: number }>({ x: 960, y: -100 });
  // Latest callbacks without restarting the timers below on every parent render.
  const strikeRef = useRef(onPawStrike);
  const endRef = useRef(onAnimationEnd);
  strikeRef.current = onPawStrike;
  endRef.current = onAnimationEnd;

  useEffect(() => {
    if (catState === 'WARNING') {
      sound.playCatMeow();
      setPawPosition({ x: 600 + Math.random() * 700, y: -80 });
    } else if (catState === 'SWIPE_IN') {
      setPawPosition((prev) => ({ ...prev, y: 320 }));
      const timer = setTimeout(() => strikeRef.current(), 350);
      return () => clearTimeout(timer);
    } else if (catState === 'SWIPE_OUT' || catState === 'SCARED_OFF') {
      setPawPosition((prev) => ({ ...prev, y: -300 }));
      const timer = setTimeout(() => endRef.current(), 400);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [catState]);

  if (catState === 'IDLE') return null;
  // Chased away by a tap, a click or the Esc key.
  const isHurt = catState === 'SCARED_OFF';

  const defend = (e: React.PointerEvent | React.MouseEvent) => {
    e.stopPropagation();
    if (catState === 'SWIPE_IN' || catState === 'WARNING') {
      sound.playCatScared();
      onCatDefended();
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
      {catState === 'WARNING' && (
        <div
          className="absolute top-6 transition-all duration-300 transform -translate-x-1/2 flex flex-col items-center motion-safe:animate-bounce pointer-events-auto cursor-pointer"
          style={{ left: `${pawPosition.x}px` }}
          onPointerDown={defend}
        >
          <div className="bg-amber-100 text-amber-900 border-2 border-amber-700 px-6 py-3 rounded-full shadow-lg font-bold text-2xl flex items-center gap-2">
            <span>🐾</span>
            <span>야옹~ (탭해서 쫓아내세요!)</span>
          </div>
          <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[12px] border-t-amber-700" />
        </div>
      )}

      <div
        className={`absolute transform -translate-x-1/2 pointer-events-auto cursor-pointer transition-transform duration-300 ease-out ${
          isHurt ? 'scale-90 rotate-12 brightness-125' : ''
        }`}
        style={{ left: `${pawPosition.x}px`, top: `${pawPosition.y}px` }}
        onPointerDown={defend}
      >
        <svg width="220" height="380" viewBox="0 0 220 380" className="drop-shadow-2xl">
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
          <path d="M 72 328 L 72 332" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M 95 314 L 95 318" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M 125 314 L 125 318" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M 148 328 L 148 332" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>

        {isHurt && (
          <div className="absolute top-60 left-10 bg-red-700 text-white font-extrabold text-2xl px-4 py-1.5 rounded-full shadow-lg">하악!!</div>
        )}
      </div>
    </div>
  );
};
