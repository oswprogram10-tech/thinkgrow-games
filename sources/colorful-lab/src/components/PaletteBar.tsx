import React, { useEffect, useRef, useState } from 'react';
import type { BrushProperty, BrushSize, ToolMode } from '../types/game';
import { ALL_BRUSHES } from '../data/brushes';
import { soundEngine } from '../utils/audio';
import { Eraser, RotateCcw, Volume2, VolumeX, Music } from 'lucide-react';

// Text on a coloured button: white when it is readable (4.5:1), otherwise dark (M8).
function relativeLuminance(hex: string): number {
  const v = hex.replace('#', '');
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function textColorOn(hex: string): string {
  return 1.05 / (relativeLuminance(hex) + 0.05) >= 4.5 ? '#ffffff' : '#0f172a';
}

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
    <div className="w-full shrink-0 p-3 lab-card bg-amber-50 border-3 border-slate-900 shadow-md short:w-56 short:p-2 short:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Available Stage Brushes */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-jua text-sm text-slate-700 mr-1 flex items-center gap-1 short:hidden">
            🎨 팔레트:
          </span>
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
                className={`relative group flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 transition-all lab-btn ${
                  isSelected
                    ? 'border-slate-900 ring-2 ring-slate-900 scale-105 shadow-md -translate-y-0.5'
                    : 'border-slate-400 bg-white hover:border-slate-700'
                }`}
                style={{
                  backgroundColor: isSelected ? brush.color : '#ffffff',
                  color: isSelected ? textColorOn(brush.color) : '#1e293b',
                }}
              >
                <span className="text-base" aria-hidden="true">{brush.icon}</span>
                <span className="font-jua text-sm font-bold whitespace-nowrap short:sr-only">
                  {brush.name}
                </span>

                {/* Educational Tooltip on Hover */}
                <div
                  id={`tip-${brush.id}`}
                  role="tooltip"
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 ${touchTip === brush.id ? 'flex' : 'hidden'} group-hover:flex group-focus-visible:flex flex-col w-60 p-2.5 bg-slate-900 text-white text-sm rounded-xl shadow-xl z-50 pointer-events-none`}
                >
                  <div className="font-jua text-amber-300 text-sm mb-1">{brush.name} ({brush.subname})</div>
                  <div className="text-xs text-slate-200 mb-1">{brush.grade}</div>
                  <div className="text-xs text-slate-100">{brush.scienceTip}</div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                </div>
              </button>
            );
          })}

          {/* Eraser / Sponge Tool */}
          <button
            aria-pressed={toolMode === 'eraser'}
            onClick={(e) => {
              soundEngine.playClick();
              onSetToolMode(toolMode === 'eraser' ? 'brush' : 'eraser');
              if (e.detail > 0) e.currentTarget.blur();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 transition-all lab-btn ${
              toolMode === 'eraser'
                ? 'bg-amber-200 border-slate-900 ring-2 ring-slate-900 scale-105'
                : 'bg-white border-slate-400 hover:border-slate-700'
            }`}
          >
            <Eraser className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <span className="font-jua text-sm text-slate-800 short:sr-only">지우개 스펀지</span>
          </button>
        </div>

        {/* Brush Size Selector & Sound Controls */}
        <div className="flex flex-wrap items-center gap-3 short:gap-1.5">
          {/* Brush Sizes */}
          <div className="flex items-center bg-white rounded-xl border-2 border-slate-800 p-1 gap-1" role="group" aria-label="붓 크기">
            {(['small', 'medium', 'large', 'splat'] as BrushSize[]).map((size) => {
              const labels = { small: '소', medium: '중', large: '대', splat: '팡팡' };
              const isCur = brushSize === size;
              return (
                <button
                  key={size}
                  aria-pressed={isCur}
                  onClick={(e) => {
                    soundEngine.playClick();
                    onSetBrushSize(size);
                    if (e.detail > 0) e.currentTarget.blur();
                  }}
                  className={`px-2 py-1 rounded-lg font-jua text-sm whitespace-nowrap transition-all ${
                    isCur
                      ? 'bg-slate-900 text-white font-bold shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {labels[size]}
                </button>
              );
            })}
          </div>

          {/* Canvas Clear Button */}
          <button
            onClick={() => {
              soundEngine.playClick();
              onResetCanvas();
            }}
            title="물감 깨끗이 닦아내기"
            aria-label="이 방을 처음부터 다시 하기 (물감을 모두 닦아요)"
            className="p-1.5 bg-white border-2 border-slate-800 rounded-xl hover:bg-rose-50 lab-btn text-rose-700"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Sound Mute */}
          <button
            onClick={onToggleMute}
            title={isMuted ? '소리 켜기' : '소리 끄기'}
            aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
            className="p-1.5 bg-white border-2 border-slate-800 rounded-xl hover:bg-slate-100 lab-btn text-slate-700"
          >
            {isMuted ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
          </button>

          {/* BGM Toggle */}
          <button
            onClick={onToggleBgm}
            title={isBgmOn ? '배경음악 끄기' : '배경음악 켜기'}
            aria-label={isBgmOn ? '배경음악 끄기' : '배경음악 켜기'}
            aria-pressed={isBgmOn}
            className={`p-1.5 border-2 border-slate-800 rounded-xl lab-btn ${
              isBgmOn ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600'
            }`}
          >
            <Music className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
