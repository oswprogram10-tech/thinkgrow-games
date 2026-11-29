import React, { useRef, useEffect, useState, useCallback } from 'react';
import type {
  Stage,
  InteractiveObject,
  BrushProperty,
  BrushSize,
  ToolMode,
  Player,
  Point,
} from '../types/game';
import { ALL_BRUSHES, ERASER_TOOL } from '../data/brushes';
import { soundEngine } from '../utils/audio';
import { CircuitGrid, batteryTerminals } from '../logic/circuit.ts';
import { CoverageMap } from '../logic/coverage.ts';
import {
  MAGNET_WRONG,
  allRequiredSolved,
  indicatorReaction,
  isBarrier,
  magnetsMatch,
  onBridge,
  wrongBrushMessage,
} from '../logic/rules.ts';
import type { MagnetRule, Solution } from '../logic/rules.ts';

interface CanvasRendererProps {
  stage: Stage;
  activeBrush: BrushProperty;
  toolMode: ToolMode;
  brushSize: BrushSize;
  onStageClear: () => void;
  // The on-screen joystick writes its direction here (-1..1 each axis); read by the render loop (L4, L9).
  joystickRef?: React.RefObject<Point>;
  // Teacher paused or ended the run: no movement, no painting.
  frozen?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: 'steam' | 'spark' | 'bubble' | 'petal' | 'dust' | 'freeze';
}

// Background drawing helper: hand-drawn laboratory
function drawLabBackground(ctx: CanvasRenderingContext2D) {
  // Warm paper-like lab floor
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 800, 600);

  // Sketch floor tiles
  ctx.strokeStyle = '#f1f1f1';
  ctx.lineWidth = 1.5;
  for (let x = 40; x < 800; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }
  for (let y = 40; y < 600; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(800, y);
    ctx.stroke();
  }

  // Outer laboratory walls
  ctx.strokeStyle = '#d4d4d4';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 768, 568);

  // Corner bolts
  const corners = [
    [24, 24], [776, 24], [24, 576], [776, 576]
  ];
  ctx.fillStyle = '#d4d4d4';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Lab wall warning stripes at top
  ctx.fillStyle = '#e5e5e5';
  for (let i = 24; i < 776; i += 32) {
    ctx.fillRect(i, 20, 16, 6);
  }
}

// Draw interactive objects based on scientific type & state
// `exitOpen`: every required object solved (exit portals look open).
function drawInteractiveObject(ctx: CanvasRenderingContext2D, obj: InteractiveObject, exitOpen: boolean) {
  ctx.save();

  // Fill ratio progress bar if actively being painted
  if (obj.currentFillRatio > 0 && !obj.isSolved) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(obj.x, obj.y - 12, obj.width, 6);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(obj.x, obj.y - 12, obj.width * Math.min(1, obj.currentFillRatio / Math.max(0.01, obj.requiredFillRatio)), 6);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(obj.x, obj.y - 12, obj.width, 6);
  }

  switch (obj.type) {
    // 1. Water Puddle (Can freeze to ice bridge or boil to steam)
    case 'water_puddle': {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e293b';

      if (obj.currentState === 'frozen_solid') {
        // Solid Ice Bridge
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        // Snowflake crystalline cracks
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(obj.x + 20, obj.y + 20);
        ctx.lineTo(obj.x + obj.width - 20, obj.y + obj.height - 20);
        ctx.moveTo(obj.x + obj.width - 20, obj.y + 20);
        ctx.lineTo(obj.x + 20, obj.y + obj.height - 20);
        ctx.stroke();

        // Ice tag
        ctx.fillStyle = '#0369a1';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('❄️ 단단한 얼음 발판 (고체)', obj.x + 8, obj.y + obj.height / 2 + 5);
      } else if (obj.currentState === 'boiling_steam') {
        // Boiling geyser
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        ctx.fillStyle = '#b91c1c';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('♨️ 상승 기류 (기체)', obj.x + 10, obj.y + obj.height / 2 + 5);
      } else {
        // Liquid Water
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        // Water ripple lines
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2;
        for (let ry = obj.y + 25; ry < obj.y + obj.height; ry += 35) {
          ctx.beginPath();
          ctx.arc(obj.x + obj.width / 2, ry, 25, 0, Math.PI);
          ctx.stroke();
        }

        ctx.fillStyle = '#075985';
        ctx.font = '15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText(obj.metadata?.hazard ? '⚡ 물웅덩이 (감전 주의)' : obj.metadata?.barrier ? '깊은 물 (액체)' : '얕은 웅덩이 (액체)', obj.x + 6, obj.y + obj.height / 2);
      }
      break;
    }

    // 2. Seeds & Sprouts (Lotus pads / Bio core)
    case 'seed_sprout': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      if (obj.isSolved) {
        // Giant blooming lotus leaf pad
        ctx.fillStyle = '#86efac';
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, obj.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Leaf veins
        ctx.beginPath();
        ctx.moveTo(cx, cy - obj.height / 2 + 5);
        ctx.lineTo(cx, cy + obj.height / 2 - 5);
        ctx.moveTo(cx - obj.width / 2 + 5, cy);
        ctx.lineTo(cx + obj.width / 2 - 5, cy);
        ctx.stroke();

        // Pink lotus flower in center
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sleeping brown seed
        ctx.fillStyle = '#d1d5db';
        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 18, 12, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#4b5563';
        ctx.font = '14px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🌱 잠든 씨앗', obj.x - 5, obj.y - 4);
      }
      break;
    }

    // 3. Withered Vine Ladder
    case 'withered_vine': {
      if (obj.isSolved) {
        // Lush Green Climbable Vine Ladder
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(obj.x + 20, obj.y);
        ctx.lineTo(obj.x + 20, obj.y + obj.height);
        ctx.moveTo(obj.x + 60, obj.y);
        ctx.lineTo(obj.x + 60, obj.y + obj.height);
        ctx.stroke();

        // Ladder rungs
        ctx.lineWidth = 4;
        for (let ry = obj.y + 20; ry < obj.y + obj.height; ry += 30) {
          ctx.beginPath();
          ctx.moveTo(obj.x + 20, ry);
          ctx.lineTo(obj.x + 60, ry);
          ctx.stroke();

          // Cute leaves
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(obj.x + 15, ry, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Dry brittle vine
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(obj.x + obj.width / 2, obj.y);
        ctx.lineTo(obj.x + obj.width / 2, obj.y + obj.height);
        ctx.stroke();

        ctx.fillStyle = '#6b7280';
        ctx.font = '14px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🥀 시든 덩굴', obj.x + 4, obj.y - 6);
      }
      break;
    }

    // 4. Steam Pipe
    case 'steam_pipe': {
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

      if (obj.isSolved) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('💧 응결 완료!', obj.x + 8, obj.y + obj.height / 2 + 4);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('♨️ 고열 증기', obj.x + 8, obj.y + obj.height / 2 + 4);
      }
      break;
    }

    // 5. Iron Cart (Magnet Puzzle)
    case 'iron_cart': {
      ctx.fillStyle = obj.paintedColor || (obj.isSolved ? '#93c5fd' : '#e2e8f0');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

      // Wheels
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(obj.x + 18, obj.y + obj.height, 8, 0, Math.PI * 2);
      ctx.arc(obj.x + obj.width - 18, obj.y + obj.height, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText(obj.name.slice(0, 7), obj.x + 6, obj.y + obj.height / 2 + 4);
      if (obj.metadata?.pole) {
        ctx.fillText(obj.metadata.pole === 'MAGNET_N' ? '🧲 N극' : '🧲 S극', obj.x + 6, obj.y + obj.height / 2 + 22);
      }
      break;
    }

    // 6. Magnetic Gate
    case 'magnetic_gate': {
      const isBridge = obj.isWalkableWhenSolved === true;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      if (isBridge && !obj.isSolved) {
        // The bridge is still far away: only a dashed outline over the chasm.
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = obj.paintedColor && !obj.isSolved ? obj.paintedColor : obj.isSolved ? '#bae6fd' : '#cbd5e1';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);
      }
      ctx.fillStyle = isBridge && !obj.isSolved ? '#f8fafc' : '#1e293b';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      const pole = obj.metadata?.pole ? (obj.metadata.pole === 'MAGNET_N' ? ' N극' : ' S극') : '';
      const label = obj.isSolved ? (isBridge ? '🧲 다리 연결 완료' : '🧲 고리') : isBridge ? '🧲 멀리 있는 다리' : '🧲 자석 고리';
      ctx.fillText(label + pole, obj.x + 6, obj.y + obj.height / 2 + 4);
      break;
    }

    // Rock wall (1-3): only the grown vine crosses it
    case 'cliff_wall': {
      ctx.fillStyle = '#a8a29e';
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);
      if (obj.width > obj.height) {
        ctx.fillStyle = '#292524';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🪨 높은 절벽 (덩굴 사다리로만 오를 수 있어요)', obj.x + 8, obj.y + obj.height / 2 + 4);
      }
      break;
    }

    // Chasm (2-2): only the pulled-in bridge crosses it
    case 'chasm': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText('⚠️ 깊은 낭떠러지', obj.x + 40, obj.y + 40);
      break;
    }

    // 7. Light Crystal & Shadow
    case 'light_crystal': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      if (obj.id === 'shadow_light_crystal') {
        ctx.fillStyle = obj.isSolved ? '#fef08a' : '#e2e8f0';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rays of light projecting forward if solved
        if (obj.isSolved) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(800, cy - 80);
          ctx.lineTo(800, cy + 80);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = '#854d0e';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('☀️ 집광 렌즈', obj.x - 2, obj.y - 8);
      } else {
        // Statue casting shadow
        ctx.fillStyle = '#475569';
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🔑 조각상', obj.x + 6, obj.y + obj.height / 2 + 4);
      }
      break;
    }

    // 8. Mystery Beaker (Chemical Acid/Base)
    case 'mystery_beaker': {
      // Glass outline
      ctx.fillStyle = obj.paintedColor || '#f1f5f9';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

      // Measurement lines on beaker
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      for (let my = obj.y + 15; my < obj.y + obj.height; my += 20) {
        ctx.beginPath();
        ctx.moveTo(obj.x + 4, my);
        ctx.lineTo(obj.x + 18, my);
        ctx.stroke();
      }

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      if (obj.isSolved) {
        ctx.fillText(obj.metadata?.indicatorLabel ?? '', obj.x - 10, obj.y - 8);
      } else {
        ctx.fillText('🧪 미스터리 용액', obj.x, obj.y - 8);
      }
      break;
    }

    // 9. Chemical River
    case 'chemical_river': {
      ctx.fillStyle = obj.paintedColor || (obj.isSolved ? '#fbcfe8' : '#e2e8f0');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      const riverLabel = obj.metadata?.barrier
        ? '⚠️ 산성 수로'
        : !obj.isSolved
          ? '❔ 발판 (지시약으로 확인)'
          : obj.isWalkableWhenSolved
            ? '✅ 안전한 발판 (염기성)'
            : '⛔ 위험한 발판';
      ctx.fillText(riverLabel, obj.x + 4, obj.y + obj.height / 2 + 4);
      if (obj.isSolved && obj.metadata?.indicatorLabel) {
        ctx.font = '14px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText(obj.metadata.indicatorLabel, obj.x + 4, obj.y + obj.height / 2 + 20);
      }
      break;
    }

    // 10. Acid Slime Boss
    case 'acid_slime': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      if (obj.isSolved) {
        // Neutralized happy blob
        ctx.fillStyle = '#a7f3d0';
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 50, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Smiling face
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.arc(cx - 15, cy - 8, 4, 0, Math.PI * 2);
        ctx.arc(cx + 15, cy - 8, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy + 5, 12, 0, Math.PI);
        ctx.stroke();

        ctx.fillStyle = '#047857';
        ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🫧 중화 완료 (통과 가능!)', obj.x, obj.y - 10);
      } else {
        // Angry acidic slime
        ctx.fillStyle = '#fca5a5';
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 60, 50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Angry eyes
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.arc(cx - 18, cy - 8, 6, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 8, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#991b1b';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('👿 강산성 슬라임', obj.x + 10, obj.y - 12);
      }
      break;
    }

    // 11. Battery
    case 'battery': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

      // (+) Terminal Red
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(obj.x + 8, obj.y - 8, 22, 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText('+', obj.x + 14, obj.y + 24);

      // (-) Terminal Blue
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(obj.x + obj.width - 30, obj.y - 8, 22, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('-', obj.x + obj.width - 22, obj.y + 24);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText('⚡ 3V 배터리', obj.x + 10, obj.y + obj.height / 2 + 10);
      break;
    }

    // 12. Bulb
    case 'bulb': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      if (obj.isSolved) {
        // Radiant glowing bulb
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing aura
        ctx.fillStyle = 'rgba(250, 204, 21, 0.3)';
        ctx.beginPath();
        ctx.arc(cx, cy, 55, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#854d0e';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('💡 점등 완료!', obj.x + 4, obj.y - 10);
      } else {
        // Dark glass bulb
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '15px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('💡 꺼진 전구', obj.x + 6, obj.y - 8);
      }
      break;
    }

    // 13. Motor Fan
    case 'motor_fan': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blades
      const angle = obj.isSolved ? (Date.now() / 80) % (Math.PI * 2) : 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = obj.isSolved ? '#38bdf8' : '#475569';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(14, 0, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.fillText(obj.isSolved ? '🌀 환풍기 가동' : '환풍기 정지', obj.x, obj.y - 6);
      break;
    }

    // 14. Lab Door
    case 'lab_door': {
      if (obj.isSolved || obj.currentState === 'unlocked') {
        // Open door
        ctx.fillStyle = '#86efac';
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        ctx.fillStyle = '#14532d';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🔓 개방됨', obj.x + 12, obj.y + obj.height / 2 + 5);
      } else {
        // Locked door
        ctx.fillStyle = '#fca5a5';
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 3;
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
        ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);

        ctx.fillStyle = '#7f1d1d';
        ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
        ctx.fillText('🔒 잠김', obj.x + 16, obj.y + obj.height / 2 + 5);
      }
      break;
    }

    // 15. Exit Portal
    case 'exit_portal': {
      const cx = obj.x + obj.width / 2;
      const cy = obj.y + obj.height / 2;

      // The exit opens only when every required object is solved (H3).
      const open = exitOpen;
      ctx.fillStyle = open ? '#c7d2fe' : '#e2e8f0';
      ctx.strokeStyle = open ? '#4338ca' : '#64748b';
      ctx.lineWidth = 3;
      if (!open) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = open ? '#312e81' : '#334155';
      ctx.font = 'bold 16px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(open ? '🚪 다음 연구실' : '🔒 아직 잠김', cx, obj.y - 8);
      ctx.textAlign = 'start';
      break;
    }
  }

  ctx.restore();
}

// Draw the player character (Dr. Dot)
// `brushTipColor`: the colour of the brush in use.
function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, brushTipColor: string) {
  ctx.save();
  ctx.translate(player.x, player.y);

  // Shadow underneath
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body (cute fluffy researcher in white lab coat)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;

  // Head
  ctx.beginPath();
  ctx.arc(0, -4, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.beginPath();
  ctx.arc(-11, -16, 5, 0, Math.PI * 2);
  ctx.arc(11, -16, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lab Goggles
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath();
  ctx.arc(-6, -6, 4.5, 0, Math.PI * 2);
  ctx.arc(6, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute nose & smile
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(0, -1, 2, 0, Math.PI * 2);
  ctx.fill();

  // White lab coat body
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Giant Paintbrush in Hand
  ctx.save();
  let brushAngle = Math.PI / 4;
  if (player.direction === 'left') brushAngle = -Math.PI / 4;
  if (player.direction === 'up') brushAngle = -Math.PI / 2;
  if (player.direction === 'down') brushAngle = Math.PI / 2;

  ctx.rotate(brushAngle);

  // Wooden handle
  ctx.fillStyle = '#d97706';
  ctx.fillRect(8, -3, 24, 6);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, -3, 24, 6);

  // Brush metal ferrule
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(32, -4, 7, 8);
  ctx.strokeRect(32, -4, 7, 8);

  // Colorful Brush Bristles / Tip!
  ctx.fillStyle = brushTipColor;
  ctx.beginPath();
  ctx.moveTo(39, -4);
  ctx.lineTo(49, 0);
  ctx.lineTo(39, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  ctx.restore();
}

const JOYSTICK_DEAD_ZONE = 0.2;

type BannerTone = 'success' | 'think' | 'info';

/** Where Space paints: just in front of the player, in the direction the player faces. */
function brushTip(p: Player): Point {
  const d = 42;
  if (p.direction === 'left') return { x: p.x - d, y: p.y };
  if (p.direction === 'right') return { x: p.x + d, y: p.y };
  if (p.direction === 'up') return { x: p.x, y: p.y - d };
  return { x: p.x, y: p.y + d };
}

/** A text description of the room for screen readers (M6). */
function describeRoom(objects: InteractiveObject[], exitOpened: boolean): string[] {
  const where = (o: InteractiveObject) => {
    const cx = o.x + o.width / 2;
    const cy = o.y + o.height / 2;
    const h = cx < 267 ? '왼쪽' : cx < 533 ? '가운데' : '오른쪽';
    const v = cy < 200 ? '위' : cy < 400 ? '가운데' : '아래';
    return h === '가운데' && v === '가운데' ? '한가운데' : `${h} ${v}`;
  };
  const exitOpen = exitOpened || allRequiredSolved(objects);
  return objects.map((o) => {
    let state: string;
    if (o.type === 'lab_door') state = o.isSolved ? '열림' : '잠김';
    else if (o.type === 'exit_portal') state = exitOpen ? '열림' : '잠김 (실험을 모두 마치면 열려요)';
    else if (isBarrier(o)) state = '그냥은 건널 수 없어요';
    else if (o.type === 'battery') state = '(+)극은 왼쪽 빨간 단자, (-)극은 오른쪽 파란 단자';
    else if (o.metadata?.circuitDevice) state = o.isSolved ? '켜짐' : '꺼짐';
    else if (o.acceptedBrushes.length === 0) state = '';
    else if (o.isSolved) state = `해결됨${o.metadata?.indicatorLabel ? `, ${o.metadata.indicatorLabel}` : ''}`;
    else state = `아직 (칠한 정도 ${Math.round(Math.min(1, o.currentFillRatio / Math.max(0.01, o.requiredFillRatio)) * 100)}%)`;
    return `${o.name}: ${where(o)}${state ? `, ${state}` : ''}`;
  });
}

export const CanvasRenderer: React.FC<CanvasRendererProps> = ({
  stage,
  activeBrush,
  toolMode,
  brushSize,
  onStageClear,
  joystickRef,
  frozen = false,
}) => {
  const visualCanvasRef = useRef<HTMLCanvasElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);

  // Game state references
  const playerRef = useRef<Player>({
    x: stage.playerStart.x,
    y: stage.playerStart.y,
    vx: 0,
    vy: 0,
    speed: 3.8,
    radius: 18,
    direction: 'down',
    isMoving: false,
    isPainting: false,
  });

  const [initialObjects] = useState<InteractiveObject[]>(() => JSON.parse(JSON.stringify(stage.objects)));
  const objectsRef = useRef<InteractiveObject[]>(initialObjects);
  const particlesRef = useRef<Particle[]>([]);
  // One entry per finger / pen / mouse that is painting: each keeps its own last point (L4).
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const keysDownRef = useRef<{ [key: string]: boolean }>({});
  const [circuitGrid] = useState(() => new CircuitGrid(800, 600, 8));
  const [coverageMap] = useState(() => new CoverageMap());
  // Wrong-brush notes already shown on this visit (object id + brush), so a stroke does not repeat them.
  const wrongShownRef = useRef<Set<string>>(new Set());
  const lastCircuitMessageRef = useRef<string>('');
  // Exit portals, like doors, stay open once every required object has been solved.
  const exitOpenRef = useRef<boolean>(false);
  const showBannerRef = useRef<(m: string, tone?: BannerTone) => void>(() => undefined);
  // The brush of the stroke in progress: circuit messages follow copper, rubber and sponge strokes only.
  const strokeBrushRef = useRef<BrushProperty | null>(null);
  // The render loop reads the current brush here (L2: the tip colour used to stay on the first brush).
  const activeBrushRef = useRef<BrushProperty>(activeBrush);
  useEffect(() => {
    activeBrushRef.current = toolMode === 'eraser' ? 'ERASER' : activeBrush;
  }, [activeBrush, toolMode]);
  const bannerTimerRef = useRef<number | null>(null);
  // Keyboard play (M6): Space paints at the brush tip; the aim circle shows once the keys are used.
  const keyboardUsedRef = useRef<boolean>(false);
  const paintAtRef = useRef<(x: number, y: number) => void>(() => undefined);
  const strokeEndRef = useRef<() => void>(() => undefined);
  // Bumped when objects change, so the screen-reader description below is rebuilt.
  const [description, setDescription] = useState<string[]>(() => describeRoom(initialObjects, false));
  const refreshDescription = useCallback(() => setDescription(describeRoom(objectsRef.current, exitOpenRef.current)), []);
  // Was the player inside an exit last frame? The clear fires only when the player steps in.
  const inExitRef = useRef<boolean>(false);
  const frozenRef = useRef<boolean>(frozen);

  useEffect(() => {
    frozenRef.current = frozen;
    if (frozen) {
      keysDownRef.current = {};
      pointersRef.current.clear();
    }
  }, [frozen]);

  // Reaction messages: success (it worked), think (try another way) or info (good to know).
  const [feedbackBanner, setFeedbackBanner] = useState<{ text: string; tone: BannerTone } | null>(null);

  // One message at a time; a new message restarts the timer.
  const showBanner = useCallback((message: string, tone: BannerTone = 'success') => {
    setFeedbackBanner({ text: message, tone });
    refreshDescription();
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      bannerTimerRef.current = null;
      setFeedbackBanner(null);
    }, 4500);
  }, [refreshDescription]);

  useEffect(
    () => () => {
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    },
    [],
  );

  // Brush radius helper
  const getBrushRadiusRef = useRef<() => number>(() => 22);
  const getBrushRadius = useCallback((): number => {
    switch (brushSize) {
      case 'small': return 10;
      case 'medium': return 22;
      case 'large': return 42;
      case 'splat': return 58;
      default: return 22;
    }
  }, [brushSize]);
  useEffect(() => {
    getBrushRadiusRef.current = getBrushRadius;
  }, [getBrushRadius]);

  // Reset stage objects when stage changes
  useEffect(() => {
    objectsRef.current = JSON.parse(JSON.stringify(stage.objects));
    playerRef.current.x = stage.playerStart.x;
    playerRef.current.y = stage.playerStart.y;
    playerRef.current.vx = 0;
    playerRef.current.vy = 0;
    particlesRef.current = [];
    coverageMap.reset();
    wrongShownRef.current = new Set();
    lastCircuitMessageRef.current = '';
    const circuit = circuitGrid;
    circuit.reset();
    objectsRef.current.forEach((o) => {
      if (o.metadata?.hazard) circuit.setHazard(o);
    });

    // Clear visual canvas
    const vCanvas = visualCanvasRef.current;
    if (vCanvas) {
      const vCtx = vCanvas.getContext('2d');
      vCtx?.clearRect(0, 0, vCanvas.width, vCanvas.height);
    }
  }, [stage, coverageMap, circuitGrid]);

  // Handle Keyboard inputs for WASD / Arrows
  useEffect(() => {
    // Keys typed into a form control (the chapter <select>) belong to that control, not to walking.
    // Space and Enter on a focused button press the button; they do not paint.
    const belongsToControl = (e: KeyboardEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return false;
      if (/^(SELECT|INPUT|TEXTAREA)$/.test(t.tagName)) return true;
      return (e.key === ' ' || e.key === 'Enter') && (t.tagName === 'BUTTON' || t.getAttribute('role') === 'button');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (belongsToControl(e) || frozenRef.current || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key.startsWith('arrow') || key === ' ') {
        e.preventDefault();
        keyboardUsedRef.current = true;
      }
      keysDownRef.current[key] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === ' ' && keysDownRef.current[' ']) strokeEndRef.current();
      keysDownRef.current[key] = false;
    };

    // A key held while the window loses focus never sends keyup: forget all keys.
    const releaseAll = () => {
      keysDownRef.current = {};
    };
    const handleVisibility = () => {
      if (document.hidden) releaseAll();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Spawn particle helper
  const addParticle = useCallback((
    x: number,
    y: number,
    type: Particle['type'],
    color: string,
    count: number = 1
  ) => {
    for (let i = 0; i < count; i++) {
      let vx = (Math.random() - 0.5) * 2.5;
      let vy = (Math.random() - 0.5) * 2.5;
      let size = 3 + Math.random() * 4;
      let maxLife = 40 + Math.random() * 30;

      if (type === 'steam') {
        vy = -1.2 - Math.random() * 1.5;
        vx = (Math.random() - 0.5) * 1.2;
        size = 8 + Math.random() * 8;
        maxLife = 50;
      } else if (type === 'spark') {
        vx = (Math.random() - 0.5) * 5;
        vy = (Math.random() - 0.5) * 5;
        size = 2.5 + Math.random() * 3;
        maxLife = 25;
      } else if (type === 'bubble') {
        vy = -0.8 - Math.random() * 1.2;
        vx = (Math.random() - 0.5) * 1.5;
        size = 4 + Math.random() * 6;
      } else if (type === 'petal') {
        vy = -0.5 + Math.random() * 1.5;
        vx = (Math.random() - 0.5) * 2;
        size = 4 + Math.random() * 4;
      }

      particlesRef.current.push({
        x,
        y,
        vx,
        vy,
        size,
        color,
        alpha: 1,
        life: 0,
        maxLife,
        type,
      });
    }
  }, []);

  // Doors open (and stay open) once every required object is solved.
  const unlockDoorsIfReady = useCallback(() => {
    if (!allRequiredSolved(objectsRef.current)) return;
    let opened = false;
    objectsRef.current.forEach((o) => {
      if (o.type === 'lab_door' && !o.isSolved) {
        o.currentState = 'unlocked';
        o.isSolid = false;
        o.isSolved = true;
        opened = true;
      }
    });
    if (opened || objectsRef.current.some((o) => o.type === 'exit_portal')) soundEngine.playSuccess();
  }, []);

  // Trigger scientific reaction on object
  const triggerObjectReaction = useCallback((obj: InteractiveObject, brushUsed: BrushProperty) => {
    obj.isSolved = true;
    obj.lastBrushUsed = brushUsed;

    const brushObj = ALL_BRUSHES.find((b) => b.id === brushUsed);
    obj.paintedColor = brushObj?.color || '#3b82f6';
    let message = obj.reactionFeedback;

    if (brushUsed === 'COLD') {
      soundEngine.playFreeze();
      obj.currentState = 'frozen_solid';
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'freeze', '#93c5fd', 25);
    } else if (brushUsed === 'HEAT') {
      soundEngine.playSteam();
      obj.currentState = 'boiling_steam';
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'steam', '#ffffff', 25);
    } else if (brushUsed === 'WATER' || brushUsed === 'CHLOROPHYLL' || brushUsed === 'LIGHT') {
      soundEngine.playGrow();
      obj.currentState = 'bloomed_vibrant';
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'petal', '#4ade80', 20);
    } else if (brushUsed === 'MAGNET_N' || brushUsed === 'MAGNET_S') {
      soundEngine.playMagnet();
      obj.currentState = 'magnetic_active';
      // If it's the rail cart, slide it to target!
      if (obj.metadata && obj.metadata.targetX) {
        obj.x = obj.metadata.targetX;
      }
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'spark', '#60a5fa', 15);
    } else if (brushUsed === 'ACID_INDICATOR' || brushUsed === 'PHENOLPHTHALEIN') {
      // What the indicator shows depends on the indicator and on the solution (H5).
      soundEngine.playBubbling();
      const result = indicatorReaction(brushUsed, (obj.metadata?.solutionType ?? 'neutral') as Solution);
      if (result) {
        obj.currentState = result.state;
        obj.paintedColor = result.color;
        obj.metadata = { ...obj.metadata, indicatorLabel: result.label };
        message = result.message;
        if (obj.metadata?.stone) {
          message += obj.isWalkableWhenSolved
            ? ' 산성 수로에서는 염기성 석회석 발판만 안전해요. 밟고 건너가세요!'
            : ' 산성 수로에서는 염기성 발판만 안전한데, 이 발판은 염기성이 아니에요. 밟으면 안 돼요!';
        }
      }
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'bubble', obj.paintedColor === '#f8fafc' ? '#cbd5e1' : obj.paintedColor, 20);
    } else if (brushUsed === 'BASE_AGENT') {
      soundEngine.playBubbling();
      obj.currentState = 'neutralized_calm';
      obj.isSolid = false;
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'bubble', '#a7f3d0', 30);
    } else if (brushUsed === 'CONDUCTOR') {
      soundEngine.playZap();
      obj.currentState = 'powered_on';
      addParticle(obj.x + obj.width / 2, obj.y + obj.height / 2, 'spark', '#facc15', 25);
    }

    if (message) showBanner(message);
    unlockDoorsIfReady();
  }, [addParticle, showBanner, unlockDoorsIfReady]);

  // Undo an object's reaction (the sponge wiped its paint away).
  const undoReaction = useCallback((obj: InteractiveObject) => {
    const original = stage.objects.find((o) => o.id === obj.id);
    obj.isSolved = false;
    obj.currentState = obj.initialState;
    obj.paintedColor = undefined;
    obj.lastBrushUsed = undefined;
    if (original) {
      obj.isSolid = original.isSolid;
      obj.x = original.x;
    }
    if (obj.metadata) {
      const { pole: _pole, indicatorLabel: _label, ...rest } = obj.metadata;
      obj.metadata = rest;
    }
  }, [stage.objects]);

  // Magnets work in pairs (H5): the stage says whether the two poles must be the same (push)
  // or different (pull). A magnet without a pair is solved by either pole.
  const paintMagnet = useCallback((obj: InteractiveObject, pole: BrushProperty) => {
    const group = obj.metadata?.magnetGroup as string | undefined;
    obj.metadata = { ...obj.metadata, pole };
    obj.paintedColor = ALL_BRUSHES.find((b) => b.id === pole)?.color;
    obj.currentState = 'magnetic_active';
    if (!group) {
      triggerObjectReaction(obj, pole);
      return;
    }
    const rule = obj.metadata?.magnetRule as MagnetRule;
    const partner = objectsRef.current.find((o) => o.id !== obj.id && o.metadata?.magnetGroup === group);
    const poleName = pole === 'MAGNET_N' ? 'N극' : 'S극';
    if (!partner?.metadata?.pole) {
      soundEngine.playMagnet();
      showBanner(`${obj.name}에 ${poleName}이 생겼어요! 짝이 되는 곳에도 자석 물감을 칠해 보세요.`, 'info');
      return;
    }
    if (magnetsMatch(rule, pole, partner.metadata.pole)) {
      for (const m of [partner, obj]) triggerObjectReaction(m, m.metadata!.pole);
    } else {
      for (const m of [partner, obj]) {
        m.isSolved = false;
        const original = stage.objects.find((o) => o.id === m.id);
        if (original) m.x = original.x;
      }
      soundEngine.playMagnet();
      showBanner(MAGNET_WRONG[rule], 'think');
    }
  }, [showBanner, stage.objects, triggerObjectReaction]);

  // Chapter 4: judge the circuit after each stroke (H4). Devices go on and off with the circuit.
  const evaluateCircuit = useCallback((withMessage: boolean = true) => {
    const battery = objectsRef.current.find((o) => o.type === 'battery');
    if (!battery) return;
    const devices = objectsRef.current.filter((o) => o.metadata?.circuitDevice);
    const { pos, neg } = batteryTerminals(battery);
    const result = circuitGrid.analyze(pos, neg, devices, { parallel: stage.circuitMode === 'parallel' });
    let message = '';
    let blockedByOrder = false;
    for (const dev of devices) {
      const needs: string[] = dev.metadata?.needsSolved ?? [];
      const ready = needs.every((id) => objectsRef.current.find((o) => o.id === id)?.isSolved);
      const on = result.powered.includes(dev.id) && ready;
      if (result.powered.includes(dev.id) && !ready) blockedByOrder = true;
      if (on && !dev.isSolved) triggerObjectReaction(dev, 'CONDUCTOR');
      else if (!on && dev.isSolved) {
        dev.isSolved = false;
        dev.currentState = dev.initialState;
      }
    }
    if (result.short) message = '합선이에요! (+)극과 (-)극이 전구를 거치지 않고 바로 이어졌어요. 지우개로 그 전선을 끊어 보세요.';
    else if (result.leak) message = '물웅덩이 위 전선으로 전기가 새고 있어요(누전)! 전선이 지나는 물 위에는 먼저 고무 물감을 칠해야 해요.';
    else if (result.seriesOnly.length > 0) message = '환풍기가 한 줄로(직렬) 이어졌어요. 이 방에서는 전선을 두 갈래로 나눠 환풍기를 하나씩 따로(병렬) 이어야 해요!';
    else if (blockedByOrder) message = '식물 코어와 철 차단기를 먼저 켜야 프리즘 탑에 전기가 흘러요!';
    else if (result.touchedButOpen.some((id) => !result.powered.includes(id))) message = '아직 회로가 열려 있어요. 부품을 지나 (-)극까지 끊어지지 않게 이어야 전기가 흘러요.';
    if (message && withMessage) showBanner(message, 'think');
    lastCircuitMessageRef.current = message;
  }, [circuitGrid, showBanner, stage.circuitMode, triggerObjectReaction]);

  // Painting stroke logic onto visual canvas & logic check
  const paintAt = useCallback((worldX: number, worldY: number, isEraser: boolean = false) => {
    const vCanvas = visualCanvasRef.current;
    if (!vCanvas) return;
    const vCtx = vCanvas.getContext('2d');
    if (!vCtx) return;

    const radius = getBrushRadius();
    const effectiveBrush = isEraser ? 'ERASER' : (toolMode === 'eraser' ? 'ERASER' : activeBrush);
    strokeBrushRef.current = effectiveBrush;
    const brushObj = ALL_BRUSHES.find((b) => b.id === effectiveBrush) || ERASER_TOOL;

    // 1. Draw to visual canvas
    vCtx.save();
    if (effectiveBrush === 'ERASER') {
      vCtx.globalCompositeOperation = 'destination-out';
      vCtx.beginPath();
      vCtx.arc(worldX, worldY, radius * 1.2, 0, Math.PI * 2);
      vCtx.fill();
      soundEngine.playErase();
    } else {
      vCtx.globalCompositeOperation = 'source-over';
      vCtx.fillStyle = brushObj.color;
      vCtx.strokeStyle = brushObj.color;

      // Draw smooth splat or brush dab
      vCtx.beginPath();
      vCtx.arc(worldX, worldY, radius, 0, Math.PI * 2);
      vCtx.fill();

      // A few droplets around big dabs
      if (brushSize === 'splat' || brushSize === 'large') {
        for (let i = 0; i < 3; i++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = radius * (0.8 + Math.random() * 0.5);
          const splatX = worldX + Math.cos(angle) * dist;
          const splatY = worldY + Math.sin(angle) * dist;
          const splatR = radius * (0.15 + Math.random() * 0.25);
          vCtx.beginPath();
          vCtx.arc(splatX, splatY, splatR, 0, Math.PI * 2);
          vCtx.fill();
        }
      }

      soundEngine.playBrushStroke(effectiveBrush);
    }
    vCtx.restore();

    // 2. Chapter 4: copper and rubber paint go on the circuit grid (judged when the stroke ends)
    if (stage.chapterId === 4) {
      const kind = effectiveBrush === 'CONDUCTOR' ? 'conductor' : effectiveBrush === 'INSULATOR' ? 'insulator' : effectiveBrush === 'ERASER' ? 'erase' : null;
      // The sponge wipes 1.2x the brush on screen; the grid must match.
      if (kind) circuitGrid.paint(worldX, worldY, kind === 'erase' ? radius * 1.2 : radius, kind);
    }

    // 3. Paint on objects: only the area really painted counts (M4)
    const coverage = coverageMap;
    const progressOf = (obj: InteractiveObject) => {
      const all: BrushProperty[] | undefined = obj.metadata?.requiresAll;
      if (!all) return coverage.best(obj);
      // Several brushes needed (photosynthesis: water and light): each one fills its share of the bar.
      return all.reduce((sum, b) => sum + Math.min(coverage.ratio(obj, b), obj.requiredFillRatio), 0) / all.length;
    };
    objectsRef.current.forEach((obj) => {
      // Bounding box collision with brush circle
      const closestX = Math.max(obj.x, Math.min(worldX, obj.x + obj.width));
      const closestY = Math.max(obj.y, Math.min(worldY, obj.y + obj.height));
      const distanceSq = (worldX - closestX) ** 2 + (worldY - closestY) ** 2;
      if (distanceSq > radius * radius) return;
      // Doors, exits, walls and circuit parts take no paint.
      if (obj.acceptedBrushes.length === 0) return;

      if (effectiveBrush === 'ERASER') {
        // A solved magnet pair has moved (the cart, the bridge): it stays as it is.
        if (obj.metadata?.magnetGroup && obj.isSolved) return;
        coverage.erase(obj, worldX, worldY, radius * 1.2);
        obj.currentFillRatio = progressOf(obj);
        const solvedWith = obj.metadata?.pole ?? obj.lastBrushUsed;
        const all: BrushProperty[] | undefined = obj.metadata?.requiresAll;
        // Undone as soon as the paint that did it is below what was needed.
        const gone = all
          ? all.some((b) => coverage.ratio(obj, b) < obj.requiredFillRatio)
          : solvedWith
            ? coverage.ratio(obj, solvedWith) < obj.requiredFillRatio
            : false;
        if (gone && (obj.isSolved || obj.metadata?.pole)) {
          // A magnet pair falls apart when one of the two is wiped.
          const group = obj.metadata?.magnetGroup;
          undoReaction(obj);
          if (group) {
            objectsRef.current.forEach((o) => {
              if (o !== obj && o.metadata?.magnetGroup === group && o.isSolved) {
                o.isSolved = false;
                const original = stage.objects.find((x) => x.id === o.id);
                if (original) o.x = original.x;
              }
            });
          }
        }
        return;
      }

      if (!obj.acceptedBrushes.includes(effectiveBrush)) {
        // A brush that does nothing here: say why, once per object and brush (M11).
        const key = `${obj.id}:${effectiveBrush}`;
        if (!wrongShownRef.current.has(key)) {
          wrongShownRef.current.add(key);
          showBanner(wrongBrushMessage(obj, brushObj.name, effectiveBrush), 'think');
        }
        return;
      }

      const ratio = coverage.paint(obj, effectiveBrush, worldX, worldY, radius);
      obj.currentFillRatio = progressOf(obj);
      if (obj.isSolved) return;
      const all: BrushProperty[] | undefined = obj.metadata?.requiresAll;
      if (all) {
        const missing = all.filter((b) => coverage.ratio(obj, b) < obj.requiredFillRatio);
        if (missing.length === 0) triggerObjectReaction(obj, effectiveBrush);
        else if (ratio >= obj.requiredFillRatio && !wrongShownRef.current.has(`${obj.id}:half`)) {
          wrongShownRef.current.add(`${obj.id}:half`);
          const names = missing.map((b) => ALL_BRUSHES.find((x) => x.id === b)?.name ?? b).join(', ');
          showBanner(`${brushObj.name}은 충분해요! 식물이 양분을 만들려면(광합성) ${names}도 필요해요.`, 'info');
        }
      } else if (effectiveBrush === 'MAGNET_N' || effectiveBrush === 'MAGNET_S') {
        if (ratio >= obj.requiredFillRatio && obj.metadata?.pole !== effectiveBrush) paintMagnet(obj, effectiveBrush);
      } else if (ratio >= obj.requiredFillRatio) {
        triggerObjectReaction(obj, effectiveBrush);
      }
    });
  }, [activeBrush, toolMode, brushSize, getBrushRadius, stage.chapterId, stage.objects, triggerObjectReaction, paintMagnet, undoReaction, showBanner, circuitGrid, coverageMap]);

  useEffect(() => {
    showBannerRef.current = showBanner;
    paintAtRef.current = (x, y) => paintAt(x, y);
    strokeEndRef.current = () => {
      const b = strokeBrushRef.current;
      if (stage.chapterId === 4) evaluateCircuit(b === 'CONDUCTOR' || b === 'INSULATOR' || b === 'ERASER');
      refreshDescription();
    };
  });

  // Pointer Event Handlers (Mouse & Touch)
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (frozenRef.current) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const coords = getCanvasCoords(e);
    pointersRef.current.set(e.pointerId, coords);
    playerRef.current.isPainting = true;
    // Painting near the bottom: move the result bar out of the way so the strokes stay visible.
    if (coords.y > 480 && bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
      setFeedbackBanner(null);
    }

    // Right-click is eraser
    const isRightClick = e.button === 2;
    paintAt(coords.x, coords.y, isRightClick);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const last = pointersRef.current.get(e.pointerId);
    if (!last) return;
    const coords = getCanvasCoords(e);
    const isRightClick = (e.buttons & 2) === 2;
    // Fill the gap from this pointer's own last point so strokes stay connected.
    const dist = Math.hypot(coords.x - last.x, coords.y - last.y);
    const steps = Math.max(1, Math.floor(dist / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      paintAt(last.x + (coords.x - last.x) * t, last.y + (coords.y - last.y) * t, isRightClick);
    }
    pointersRef.current.set(e.pointerId, coords);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasPainting = pointersRef.current.delete(e.pointerId);
    // The stroke ends when the last finger lifts.
    if (wasPainting && pointersRef.current.size === 0) {
      playerRef.current.isPainting = false;
      strokeEndRef.current();
    }
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  // Main Render Loop (60 FPS)
  useEffect(() => {
    const mainCanvas = mainCanvasRef.current;
    const vCanvas = visualCanvasRef.current;
    if (!mainCanvas || !vCanvas) return;

    const ctx = mainCanvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const updatePhysics = () => {
      const player = playerRef.current;
      const keys = keysDownRef.current;

      if (frozenRef.current) {
        player.vx = 0;
        player.vy = 0;
        player.isMoving = false;
        return;
      }

      // 1. Calculate keyboard movement
      let dx = 0;
      let dy = 0;

      if (keys['w'] || keys['arrowup']) dy -= 1;
      if (keys['s'] || keys['arrowdown']) dy += 1;
      if (keys['a'] || keys['arrowleft']) dx -= 1;
      if (keys['d'] || keys['arrowright']) dx += 1;

      // 2. Joystick: a small tilt is ignored (dead zone), a bigger one walks slower or faster (analog).
      let analog = 1;
      const js = joystickRef?.current;
      const tilt = js ? Math.hypot(js.x, js.y) : 0;
      if (js && tilt > JOYSTICK_DEAD_ZONE) {
        dx = js.x;
        dy = js.y;
        analog = Math.min(1, (tilt - JOYSTICK_DEAD_ZONE) / (0.8 - JOYSTICK_DEAD_ZONE));
      }

      const len = Math.hypot(dx, dy);
      if (len > 0) {
        player.vx = (dx / len) * player.speed * analog;
        player.vy = (dy / len) * player.speed * analog;
        player.isMoving = true;

        // While Space is held the player keeps facing the same way (side-step), so a whole strip can be painted.
        if (!keys[' ']) {
          if (Math.abs(dx) > Math.abs(dy)) {
            player.direction = dx > 0 ? 'right' : 'left';
          } else {
            player.direction = dy > 0 ? 'down' : 'up';
          }
        }

        // Spawn gentle footstep dust
        if (Math.random() < 0.2) {
          addParticle(player.x, player.y + 12, 'dust', '#94a3b8', 1);
        }
      } else {
        player.vx = 0;
        player.vy = 0;
        player.isMoving = false;
      }

      // Next tentative position
      let nextX = player.x + player.vx;
      let nextY = player.y + player.vy;

      // Arena boundaries (800 x 600)
      nextX = Math.max(player.radius + 20, Math.min(800 - player.radius - 20, nextX));
      nextY = Math.max(player.radius + 20, Math.min(600 - player.radius - 20, nextY));

      // Obstacle collision check
      let inExit = false;
      if (!exitOpenRef.current && allRequiredSolved(objectsRef.current)) exitOpenRef.current = true;
      const exitOpen = exitOpenRef.current;
      objectsRef.current.forEach((obj) => {
        // If solved and walkable (e.g. ice bridge, bloomed lotus leaf), player can walk over it!
        if (obj.isSolved && obj.isWalkableWhenSolved) {
          return;
        }
        // Water, rivers, chasms and cliffs are handled after this loop (only bridges cross them, H3).
        if (isBarrier(obj)) return;

        if (obj.isSolid) {
          // Circle to Box collision
          const closestX = Math.max(obj.x, Math.min(nextX, obj.x + obj.width));
          const closestY = Math.max(obj.y, Math.min(nextY, obj.y + obj.height));
          const distX = nextX - closestX;
          const distY = nextY - closestY;
          const distSq = distX * distX + distY * distY;

          if (distSq < player.radius * player.radius) {
            // Push player out of obstacle
            const d = Math.sqrt(distSq);
            if (d > 0.001) {
              const overlap = player.radius - d;
              nextX += (distX / d) * overlap;
              nextY += (distY / d) * overlap;
            }
          }
        }

        // Exit Portal or Open Door trigger
        if (((obj.type === 'exit_portal' && exitOpen) || (obj.type === 'lab_door' && obj.isSolved)) && !obj.isSolid) {
          const inExitX = nextX > obj.x && nextX < obj.x + obj.width;
          const inExitY = nextY > obj.y && nextY < obj.y + obj.height;
          if (inExitX && inExitY) inExit = true;
        }
      });

      // Barriers: the player may stand on them only where a solved bridge lies (H3).
      const r = player.radius;
      const blocked = (x: number, y: number) =>
        !onBridge(objectsRef.current, x, y, r) &&
        objectsRef.current.some((b) => isBarrier(b) && x + r > b.x && x - r < b.x + b.width && y + r > b.y && y - r < b.y + b.height);
      if (blocked(player.x, player.y)) {
        // The bridge under the player was wiped away: back to the start of the room.
        nextX = stage.playerStart.x;
        nextY = stage.playerStart.y;
        showBannerRef.current('발밑의 다리가 사라졌어요! 출발점으로 돌아가요.', 'think');
      } else if (blocked(nextX, nextY)) {
        if (!blocked(nextX, player.y)) nextY = player.y;
        else if (!blocked(player.x, nextY)) nextX = player.x;
        else {
          nextX = player.x;
          nextY = player.y;
        }
      }

      player.x = nextX;
      player.y = nextY;

      // Keyboard painting: Space held paints at the brush tip (in front of the player).
      if (keys[' ']) {
        const tip = brushTip(player);
        paintAtRef.current(tip.x, tip.y);
      }

      // Clear once when the player steps into an exit (not every frame while standing in it).
      if (inExit && !inExitRef.current) onStageClear();
      inExitRef.current = inExit;

      // Update particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
        }
      }
    };

    const render = () => {
      updatePhysics();

      // Clear main canvas
      ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);

      // 1. Lab background (sketch floor)
      drawLabBackground(ctx);
      const exitOpen = exitOpenRef.current || allRequiredSolved(objectsRef.current);

      // 2. Composite Player's Visual Paint Layer
      ctx.drawImage(vCanvas, 0, 0);

      // 3. Draw Interactive Objects with states & animations
      objectsRef.current.filter(isBarrier).forEach((obj) => drawInteractiveObject(ctx, obj, exitOpen));
      objectsRef.current.filter((o) => !isBarrier(o)).forEach((obj) => drawInteractiveObject(ctx, obj, exitOpen));

      // 4. Draw Particles (Steam, sparks, bubbles, petals, dust)
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 5. Draw Player Character (Dr. Dot)
      const current = activeBrushRef.current;
      drawPlayer(ctx, playerRef.current, current === 'ERASER' ? ERASER_TOOL.color : ALL_BRUSHES.find((b) => b.id === current)?.color || '#3b82f6');

      // 6. Keyboard aim: where Space paints
      if (keyboardUsedRef.current && !frozenRef.current) {
        const tip = brushTip(playerRef.current);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, getBrushRadiusRef.current(), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [stage, onStageClear, addParticle, joystickRef]);


  return (
    <div
      tabIndex={0}
      role="application"
      aria-label="실험실 화면. 방향키나 W A S D로 움직이고, 스페이스바를 누르고 있으면 붓 끝의 점선 동그라미 자리에 칠해요."
      aria-describedby={`room-${stage.id}`}
      className="game-canvas relative select-none overflow-hidden rounded-2xl border-2 border-[var(--rule)] bg-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-[var(--sel-edge)]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <ul id={`room-${stage.id}`} className="sr-only">
        {description.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      <div role="status" aria-live="polite" className="sr-only">
        {feedbackBanner?.text}
      </div>
      {/* Visual Drawing Layer (Canvas) */}
      <canvas
        ref={visualCanvasRef}
        width={800}
        height={600}
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
      />

      {/* Main Composite & Event Catching Canvas */}
      <canvas
        ref={mainCanvasRef}
        width={800}
        height={600}
        className="absolute top-0 left-0 w-full h-full cursor-crosshair touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {/* Result bar: rises from the bottom of the canvas (the live region above reads it out) */}
      {feedbackBanner && (
        <div
          aria-hidden="true"
          data-tone={feedbackBanner.tone}
          // Painting goes on under the bar (strokes pass through); only 확인 takes a click.
          className="feedback-banner result-bar pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-center gap-3 px-4 py-2.5"
        >
          <span className="text-2xl shrink-0">{feedbackBanner.tone === 'success' ? '🎉' : feedbackBanner.tone === 'think' ? '🤔' : '💡'}</span>
          <span className="font-jua text-base leading-snug flex-1">{feedbackBanner.text}</span>
          <button
            tabIndex={-1}
            onClick={() => {
              if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
              setFeedbackBanner(null);
            }}
            className={`key pointer-events-auto shrink-0 h-9 px-3 text-sm ${feedbackBanner.tone === 'success' ? 'key-go' : ''}`}
          >
            확인
          </button>
        </div>
      )}
    </div>
  );
};
