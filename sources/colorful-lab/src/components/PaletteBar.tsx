import React, { useEffect, useRef, useState } from 'react';
import type { BrushProperty, BrushSize, ToolMode } from '../types/game';
import { ALL_BRUSHES } from '../data/brushes';
import { soundEngine } from '../utils/audio';
import { RotateCcw, Volume2, VolumeX, Music } from 'lucide-react';

// A brush whose bristles are dipped in the paint: the colour lives on the tip, not on the button.
const BrushIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
    <g transform="rotate(35 16 16)">
      <rect x="13.5" y="1.5" width="5" height="15" rx="2.5" fill="#e9c897" stroke="#8a6a43" strokeWidth="1.5" />
      <rect x="12.5" y="15.5" width="7" height="5" rx="1" fill="#d5dbe3" stroke="#6b7280" strokeWidth="1.5" />
      <path d="M12.5 20.5h7c0 4-1.6 8.5-3.5 10-1.9-1.5-3.5-6-3.5-10z" fill={color} stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  </svg>
);

const SpongeIcon: React.FC = () => (
  <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
    <rect x="4" y="9" width="24" height="15" rx="4" fill="#fde68a" stroke="#a16207" strokeWidth="1.5" />
    <circle cx="10" cy="14" r="1.6" fill="#d97706" />
    <circle cx="17" cy="18" r="1.8" fill="#d97706" />
    <circle cx="23" cy="13" r="1.4" fill="#d97706" />
    <circle cx="12" cy="20" r="1.2" fill="#d97706" />
  </svg>
);

interface PaletteBarProps {
  availableBrushes: BrushProperty[];
  activeBrush: BrushProperty;
  onSelectBrush: (brush: BrushProperty) => void;
  toolMode: ToolMode;
  onSetToolMode: (mode: ToolMode) => void;
  brushSize: BrushSize;
  onSetBrushSize: (size: BrushSize) => void;
  onResetCanvas: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isBgmOn: boolean;
  onToggleBgm: () => void;
}

export const PaletteBar: React.FC<PaletteBarProps> = ({
  availableBrushes,
  activeBrush,
  onSelectBrush,
  toolMode,
  onSetToolMode,
  brushSize,
  onSetBrushSize,
  onResetCanvas,
  isMuted,
  onToggleMute,
  isBgmOn,
  onToggleBgm,
}) => {
  // Filter brushes that are featured in this stage
  const stageBrushes = ALL_BRUSHES.filter((b) => availableBrushes.includes(b.id));

  // Touch screens have no hover: a tapped brush shows its science tip for a few seconds (L8).
  const [touchTip, setTouchTip] = useState<string | null>(null);
  const touchTipTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (touchTipTimer.current !== null) window.clearTimeout(touchTipTimer.current);
  }, []);
  const showTouchTip = (id: string) => {
    setTouchTip(id);
    if (touchTipTimer.current !== null) window.clearTimeout(touchTipTimer.current);
    touchTipTimer.current = window.setTimeout(() => setTouchTip(null), 3500);
  };

  return (
    <div className="w-full shrink-0 rule-t pt-2 short:w-56 short:pt-0 short:border-t-0 short:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Paints of this room */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="물감">
          {stageBrushes.map((brush) => {
            const isSelected = toolMode === 'brush' && activeBrush === brush.id;
            return (
              <button
                key={brush.id}
                aria-pressed={isSelected}
                aria-describedby={`tip-${brush.id}`}
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') showTouchTip(brush.id);
                }}
                onClick={(e) => {
                  soundEngine.playClick();
                  onSelectBrush(brush.id);
                  onSetToolMode('brush');
                  // Chosen with the mouse: give the keys back to the game (Space paints).
                  if (e.detail > 0) e.currentTarget.blur();
                }}
                className="key group relative h-11 pl-1.5 pr-3 text-sm"
              >
                <BrushIcon color={brush.color} />
                <span className="whitespace-nowrap short:sr-only">{brush.name}</span>

                {/* Science tip: hover, keyboard focus or a tap */}
                <div
                  id={`tip-${brush.id}`}
                  role="tooltip"
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 ${touchTip === brush.id ? 'flex' : 'hidden'} group-hover:flex group-focus-visible:flex flex-col w-60 p-3 bg-[var(--ink)] text-white text-sm text-left font-normal rounded-xl z-50 pointer-events-none`}
                >
                  <div className="font-jua text-sm mb-1">{brush.name} · {brush.subname}</div>
                  <div className="text-xs text-white/80 mb-1">{brush.grade}</div>
                  <div className="text-xs leading-relaxed">{brush.scienceTip}</div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-[var(--ink)]" />
                </div>
              </button>
            );
          })}

          {/* Sponge (eraser) */}
          <button
            aria-pressed={toolMode === 'eraser'}
            onClick={(e) => {
              soundEngine.playClick();
              onSetToolMode(toolMode === 'eraser' ? 'brush' : 'eraser');
              if (e.detail > 0) e.currentTarget.blur();
            }}
            className="key h-11 pl-1.5 pr-3 text-sm"
          >
            <SpongeIcon />
            <span className="short:sr-only">지우개 스펀지</span>
          </button>
        </div>

        {/* Brush size, start over, sound */}
        <div className="flex flex-wrap items-center gap-2 short:gap-1.5">
          <div className="flex items-center gap-1" role="group" aria-label="붓 크기">
            {(['small', 'medium', 'large', 'splat'] as BrushSize[]).map((size) => {
              const labels = { small: '소', medium: '중', large: '대', splat: '팡팡' };
              return (
                <button
                  key={size}
                  aria-pressed={brushSize === size}
                  onClick={(e) => {
                    soundEngine.playClick();
                    onSetBrushSize(size);
                    if (e.detail > 0) e.currentTarget.blur();
                  }}
                  className="key h-9 min-w-9 px-2 text-sm whitespace-nowrap"
                >
                  {labels[size]}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onResetCanvas();
            }}
            title="물감 깨끗이 닦아내기"
            aria-label="이 방을 처음부터 다시 하기 (물감을 모두 닦아요)"
            className="key w-9 h-9"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            onClick={onToggleMute}
            title={isMuted ? '소리 켜기' : '소리 끄기'}
            aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
            className="key w-9 h-9"
          >
            {isMuted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
          </button>

          <button
            onClick={onToggleBgm}
            title={isBgmOn ? '배경음악 끄기' : '배경음악 켜기'}
            aria-label={isBgmOn ? '배경음악 끄기' : '배경음악 켜기'}
            aria-pressed={isBgmOn}
            className="key w-9 h-9"
          >
            <Music className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
