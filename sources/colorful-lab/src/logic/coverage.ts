// How much of each object is really painted, per brush (M4).
// Each object is cut into small cells; a brush dab marks the cells whose centre lies inside the dab.
// Pure module (no DOM): `node --test` loads it directly (type stripping).

import type { BrushProperty, InteractiveObject } from '../types/game.ts';

export const COVER_CELL = 8;

interface ObjectCover {
  cols: number;
  rows: number;
  byBrush: Map<BrushProperty, Set<number>>;
}

type Box = Pick<InteractiveObject, 'id' | 'x' | 'y' | 'width' | 'height'>;

export class CoverageMap {
  private covers = new Map<string, ObjectCover>();

  reset(): void {
    this.covers.clear();
  }

  private coverOf(obj: Box): ObjectCover {
    let c = this.covers.get(obj.id);
    if (!c) {
      c = {
        cols: Math.max(1, Math.ceil(obj.width / COVER_CELL)),
        rows: Math.max(1, Math.ceil(obj.height / COVER_CELL)),
        byBrush: new Map(),
      };
      this.covers.set(obj.id, c);
    }
    return c;
  }

  /** Cells of `obj` whose centre lies within the circle (cx, cy, r). */
  private cellsUnder(obj: Box, c: ObjectCover, cx: number, cy: number, r: number): number[] {
    const cw = obj.width / c.cols;
    const ch = obj.height / c.rows;
    const i0 = Math.max(0, Math.floor((cx - r - obj.x) / cw));
    const i1 = Math.min(c.cols - 1, Math.floor((cx + r - obj.x) / cw));
    const j0 = Math.max(0, Math.floor((cy - r - obj.y) / ch));
    const j1 = Math.min(c.rows - 1, Math.floor((cy + r - obj.y) / ch));
    const out: number[] = [];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const px = obj.x + (i + 0.5) * cw;
        const py = obj.y + (j + 0.5) * ch;
        if ((px - cx) ** 2 + (py - cy) ** 2 <= r * r) out.push(j * c.cols + i);
      }
    }
    return out;
  }

  /** Paint `brush` on `obj` with a dab. Returns the share (0..1) of `obj` covered by that brush. */
  paint(obj: Box, brush: BrushProperty, cx: number, cy: number, r: number): number {
    const c = this.coverOf(obj);
    let set = c.byBrush.get(brush);
    if (!set) {
      set = new Set();
      c.byBrush.set(brush, set);
    }
    for (const cell of this.cellsUnder(obj, c, cx, cy, r)) set.add(cell);
    return set.size / (c.cols * c.rows);
  }

  /** Wipe every brush from the cells under the dab. */
  erase(obj: Box, cx: number, cy: number, r: number): void {
    const c = this.coverOf(obj);
    const cells = this.cellsUnder(obj, c, cx, cy, r);
    for (const set of c.byBrush.values()) for (const cell of cells) set.delete(cell);
  }

  /** Share of `obj` covered by `brush`. */
  ratio(obj: Box, brush: BrushProperty): number {
    const c = this.coverOf(obj);
    return (c.byBrush.get(brush)?.size ?? 0) / (c.cols * c.rows);
  }

  /** Largest share covered by any single brush (for the progress bar). */
  best(obj: Box): number {
    const c = this.coverOf(obj);
    let best = 0;
    for (const set of c.byBrush.values()) best = Math.max(best, set.size / (c.cols * c.rows));
    return best;
  }
}
