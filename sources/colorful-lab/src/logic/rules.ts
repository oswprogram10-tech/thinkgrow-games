// Science rules and stage rules shared by the canvas (H3, H5, M11).
// Pure module (no DOM): `node --test` loads it directly (type stripping).

import type { BrushProperty, InteractiveObject } from '../types/game.ts';

export type Solution = 'acid' | 'base' | 'neutral';

export interface IndicatorResult {
  state: string;
  color: string;
  label: string;
  message: string;
}

/** What an indicator shows in a solution (elementary 5th grade: acids and bases). */
export function indicatorReaction(brush: BrushProperty, solution: Solution): IndicatorResult | null {
  if (brush === 'ACID_INDICATOR') {
    if (solution === 'acid') {
      return { state: 'red_acid_revealed', color: '#ef4444', label: '🔴 붉은색 → 산성', message: '자주색 양배추 지시약이 붉은색으로 변했어요! 이 용액은 산성이에요.' };
    }
    if (solution === 'base') {
      return { state: 'blue_base_revealed', color: '#3b82f6', label: '🔵 푸른색 → 염기성', message: '자주색 양배추 지시약이 푸른색으로 변했어요! 이 용액은 염기성이에요.' };
    }
    return { state: 'purple_neutral', color: '#a855f7', label: '🟣 보라색 그대로 → 중성', message: '지시약 색이 보라색 그대로예요. 이 용액은 중성이에요.' };
  }
  if (brush === 'PHENOLPHTHALEIN') {
    if (solution === 'base') {
      return { state: 'pink_base_revealed', color: '#ec4899', label: '🩷 붉은색 → 염기성', message: '페놀프탈레인 용액이 붉게 변했어요! 이 용액은 염기성이에요.' };
    }
    return { state: 'colorless_not_base', color: '#f8fafc', label: '⚪ 색 변화 없음 → 산성 또는 중성', message: '페놀프탈레인 용액의 색이 변하지 않았어요. 이 용액은 산성이거나 중성이에요.' };
  }
  return null;
}

export type MagnetRule = 'same' | 'different';

/** Are the two poles painted the way the stage needs (same poles push, different poles pull)? */
export function magnetsMatch(rule: MagnetRule, a: BrushProperty, b: BrushProperty): boolean {
  return rule === 'same' ? a === b : a !== b;
}

export const MAGNET_WRONG: Record<MagnetRule, string> = {
  same: 'N극과 S극처럼 다른 극은 서로 끌어당겨요. 수레가 벽에 착 붙어 버렸어요! 밀어내려면 두 곳에 같은 극을 칠해 보세요.',
  different: '같은 극끼리는 서로 밀어내요. 다리가 더 멀어졌어요! 끌어당기려면 두 곳에 다른 극을 칠해 보세요.',
};

/** Objects the player has to solve before the exit opens. */
export function isRequired(o: InteractiveObject): boolean {
  if (o.type === 'lab_door' || o.type === 'exit_portal') return false;
  if (o.metadata?.optional === true) return false;
  return o.acceptedBrushes.length > 0 || o.metadata?.circuitDevice === true;
}

export function allRequiredSolved(objects: InteractiveObject[]): boolean {
  return objects.every((o) => !isRequired(o) || o.isSolved);
}

/** Water, rivers, chasms and cliffs: blocked unless a solved bridge lies across them. */
export function isBarrier(o: InteractiveObject): boolean {
  return o.metadata?.barrier === true;
}

/**
 * Is the point (x, y) on a solved bridge (lotus pad, stepping stone, ice, vine, magnet bridge)?
 * The bridge is grown by the player radius so the player can step onto it from the bank.
 */
export function onBridge(objects: InteractiveObject[], x: number, y: number, radius: number): boolean {
  return objects.some(
    (b) =>
      b.isSolved &&
      b.isWalkableWhenSolved === true &&
      x > b.x - radius &&
      x < b.x + b.width + radius &&
      y > b.y &&
      y < b.y + b.height,
  );
}

/** A short science note when a brush does nothing to an object (M11). */
export function wrongBrushMessage(o: InteractiveObject, brushName: string, brush: BrushProperty): string {
  const own = o.wrongBrushFeedback?.[brush];
  if (own) return own;
  return `${brushName}로는 ${o.name}에 아무 변화가 없어요. 어떤 성질이 필요할지 다시 생각해 볼까요?`;
}
