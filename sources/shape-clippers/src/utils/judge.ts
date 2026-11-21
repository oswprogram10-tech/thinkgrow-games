// Stage judging. One place for the pass rules so the gauge, the success check, the tests and the
// README all use the same numbers.
import { Point } from '../types/game';
import { calculatePolygonArea, checkIntersection } from './geometry';

/** Silhouette stages: share of the target the player covers. */
export const FILL_MIN = 0.88;
/** Silhouette stages: player area outside the target, as a share of the target area. */
export const OVERFLOW_MAX = 0.12;
/**
 * Silhouette stages: farthest gap between the two outlines (canvas px, one grid cell = 40 px).
 * Area alone let a plain rectangle pass the trapezoid, parallelogram and wing stages; their slanted
 * sides are 14 px or more away from a rectangle's corners. Honest cuts stay within a few pixels.
 */
export const SHAPE_GAP_MAX = 10;

export type JudgeReason = 'ok' | 'fill' | 'overflow' | 'shape';

export interface Judgement {
  fill: number; // 0..1
  overflow: number; // 0..
  shapeGap: number; // px
  pass: boolean;
  reason: JudgeReason;
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function distToOutline(p: Point, poly: Point[]): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = distToSegment(p, poly[i], poly[(i + 1) % poly.length]);
    if (d < best) best = d;
  }
  return best;
}

/** Points along the outline, at every vertex and at most `step` px apart. */
function sampleOutline(poly: Point[], step = 4): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Symmetric Hausdorff distance between two outlines (sampled). */
export function outlineGap(a: Point[], b: Point[]): number {
  if (a.length < 3 || b.length < 3) return Infinity;
  let gap = 0;
  for (const p of sampleOutline(a)) gap = Math.max(gap, distToOutline(p, b));
  for (const p of sampleOutline(b)) gap = Math.max(gap, distToOutline(p, a));
  return gap;
}

/** Judge a player polygon against a silhouette (both in world coordinates). */
export function judgeSilhouette(player: Point[], target: Point[]): Judgement {
  const targetArea = calculatePolygonArea(target);
  const playerArea = calculatePolygonArea(player);
  if (targetArea <= 0 || playerArea <= 0) return { fill: 0, overflow: 0, shapeGap: Infinity, pass: false, reason: 'fill' };
  let inter = 0;
  for (const piece of checkIntersection(player, target) ?? []) inter += calculatePolygonArea(piece);
  const fill = Math.min(1, inter / targetArea);
  const overflow = Math.max(0, playerArea - inter) / targetArea;
  // The outline check only matters once the areas are close; skip the cost otherwise.
  const areasOk = fill >= FILL_MIN && overflow < OVERFLOW_MAX;
  const shapeGap = areasOk ? outlineGap(player, target) : Infinity;
  const reason: JudgeReason = fill < FILL_MIN ? 'fill' : overflow >= OVERFLOW_MAX ? 'overflow' : shapeGap > SHAPE_GAP_MAX ? 'shape' : 'ok';
  return { fill, overflow, shapeGap, pass: reason === 'ok', reason };
}

/** Fraction stages: the area ratio is within the stage tolerance. */
export function judgeFraction(ratio: number, target: number, tolerance: number): boolean {
  return Math.abs(ratio - target) <= tolerance + 1e-9;
}
