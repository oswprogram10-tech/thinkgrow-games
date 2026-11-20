// Circuit judgement for chapter 4 (H4). Replaces the old flood fill (utils/circuitBFS.ts).
//
// The floor is a grid of small cells. Copper paint makes a cell conductive, rubber paint insulates it,
// the sponge clears both. Connected conductive cells form one wire (one node of a small graph).
// The battery's (+) and (-) terminals are nodes too, and each device (bulb, fan, prism) is an edge
// between the wires it touches. A device is powered only when it lies on a path (+) -> (-).
//   - one wire that touches both terminals: short circuit, nothing works
//   - a conductive cell on a water hazard without rubber under it: leak, nothing works
//   - a dead-end branch or a single wire to a device: that device stays off
//   - `parallel`: a device counts only if some (+) -> (-) path goes through it alone
// Pure module (no DOM): `node --test` loads it directly (type stripping).

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CircuitDevice extends Rect {
  id: string;
}

export interface CircuitResult {
  /** Devices with current through them. */
  powered: string[];
  /** A wire joins (+) and (-) directly. */
  short: boolean;
  /** A wire lies on water without rubber under it. */
  leak: boolean;
  /** Parallel stage: devices that only get current in a row with another device. */
  seriesOnly: string[];
  /** Devices that touch only one wire (no way through). */
  touchedButOpen: string[];
}

export type PaintKind = 'conductor' | 'insulator' | 'erase';

export class CircuitGrid {
  readonly cellSize: number;
  readonly cols: number;
  readonly rows: number;
  private conductive: Uint8Array;
  private insulated: Uint8Array;
  private hazard: Uint8Array;

  constructor(width = 800, height = 600, cellSize = 8) {
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    const n = this.cols * this.rows;
    this.conductive = new Uint8Array(n);
    this.insulated = new Uint8Array(n);
    this.hazard = new Uint8Array(n);
  }

  reset(): void {
    this.conductive.fill(0);
    this.insulated.fill(0);
    this.hazard.fill(0);
  }

  /** Cells whose centre lies inside the circle (always at least the cell under the centre). */
  private cellsInCircle(x: number, y: number, r: number): number[] {
    const cs = this.cellSize;
    const out: number[] = [];
    const g0 = Math.max(0, Math.floor((x - r) / cs));
    const g1 = Math.min(this.cols - 1, Math.floor((x + r) / cs));
    const h0 = Math.max(0, Math.floor((y - r) / cs));
    const h1 = Math.min(this.rows - 1, Math.floor((y + r) / cs));
    for (let gy = h0; gy <= h1; gy++) {
      for (let gx = g0; gx <= g1; gx++) {
        const cx = (gx + 0.5) * cs;
        const cy = (gy + 0.5) * cs;
        if ((cx - x) ** 2 + (cy - y) ** 2 <= r * r) out.push(gy * this.cols + gx);
      }
    }
    const gx = Math.floor(x / cs);
    const gy = Math.floor(y / cs);
    if (out.length === 0 && gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows) out.push(gy * this.cols + gx);
    return out;
  }

  /** Cells overlapping the rectangle, grown by `grow` cells on every side. */
  private cellsInRect(rect: Rect, grow = 0): number[] {
    const cs = this.cellSize;
    const g0 = Math.max(0, Math.floor(rect.x / cs) - grow);
    const g1 = Math.min(this.cols - 1, Math.floor((rect.x + rect.width - 1) / cs) + grow);
    const h0 = Math.max(0, Math.floor(rect.y / cs) - grow);
    const h1 = Math.min(this.rows - 1, Math.floor((rect.y + rect.height - 1) / cs) + grow);
    const out: number[] = [];
    for (let gy = h0; gy <= h1; gy++) for (let gx = g0; gx <= g1; gx++) out.push(gy * this.cols + gx);
    return out;
  }

  paint(x: number, y: number, r: number, kind: PaintKind): void {
    for (const i of this.cellsInCircle(x, y, r)) {
      if (kind === 'conductor') this.conductive[i] = 1;
      else if (kind === 'insulator') this.insulated[i] = 1;
      else {
        this.conductive[i] = 0;
        this.insulated[i] = 0;
      }
    }
  }

  setHazard(rect: Rect): void {
    for (const i of this.cellsInRect(rect)) this.hazard[i] = 1;
  }

  isConductiveAt(x: number, y: number): boolean {
    const gx = Math.floor(x / this.cellSize);
    const gy = Math.floor(y / this.cellSize);
    return gx >= 0 && gx < this.cols && gy >= 0 && gy < this.rows && this.conductive[gy * this.cols + gx] === 1;
  }

  analyze(pos: Rect, neg: Rect, devices: CircuitDevice[], options: { parallel?: boolean } = {}): CircuitResult {
    const { cols, rows } = this;
    const n = cols * rows;

    // 1. Wires: connected conductive cells (8 neighbours).
    const comp = new Int32Array(n).fill(-1);
    let wires = 0;
    const leakingWires = new Set<number>();
    const stack: number[] = [];
    for (let start = 0; start < n; start++) {
      if (!this.conductive[start] || comp[start] !== -1) continue;
      comp[start] = wires;
      stack.push(start);
      while (stack.length) {
        const i = stack.pop()!;
        if (this.hazard[i] && !this.insulated[i]) leakingWires.add(comp[i]);
        const gx = i % cols;
        const gy = (i - gx) / cols;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if ((dx || dy) && nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
              const j = ny * cols + nx;
              if (this.conductive[j] && comp[j] === -1) {
                comp[j] = wires;
                stack.push(j);
              }
            }
          }
        }
      }
      wires++;
    }

    const touching = (rect: Rect): Set<number> => {
      const s = new Set<number>();
      for (const i of this.cellsInRect(rect, 1)) if (comp[i] !== -1) s.add(comp[i]);
      return s;
    };

    // 2. Graph nodes: wires; the terminals are merged with the wires that touch them.
    const parent = Array.from({ length: wires + 2 }, (_, i) => i);
    const find = (a: number): number => (parent[a] === a ? a : (parent[a] = find(parent[a])));
    const union = (a: number, b: number) => {
      parent[find(a)] = find(b);
    };
    const S = wires;
    const T = wires + 1;
    for (const w of touching(pos)) union(w, S);
    for (const w of touching(neg)) union(w, T);

    const none: CircuitResult = { powered: [], short: false, leak: false, seriesOnly: [], touchedButOpen: [] };
    if (find(S) === find(T)) return { ...none, short: true };

    // 3. Devices are edges between the different nodes they touch.
    const edges: { dev: string; a: number; b: number }[] = [];
    const touchedButOpen: string[] = [];
    for (const d of devices) {
      const nodes = [...new Set([...touching(d)].map(find))];
      if (nodes.length < 2) {
        if (nodes.length === 1) touchedButOpen.push(d.id);
        continue;
      }
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) edges.push({ dev: d.id, a: nodes[i], b: nodes[j] });
    }

    // 4. Every simple path (+) -> (-). The graph is tiny (a few wires, at most a few devices).
    const s = find(S);
    const t = find(T);
    const onPath = new Set<string>();
    const alone = new Set<string>();
    const visited = new Set<number>([s]);
    const used: string[] = [];
    let steps = 0;
    const walk = (node: number) => {
      if (++steps > 20000) return;
      if (node === t) {
        const devs = new Set(used);
        for (const d of devs) onPath.add(d);
        if (devs.size === 1) alone.add(used[0]);
        return;
      }
      for (const e of edges) {
        const next = e.a === node ? e.b : e.b === node ? e.a : -1;
        if (next < 0 || visited.has(next) || used.includes(e.dev)) continue;
        visited.add(next);
        used.push(e.dev);
        walk(next);
        used.pop();
        visited.delete(next);
      }
    };
    walk(s);

    // A leak matters only on wires joined to the battery (directly or through devices).
    const joined = new Set<number>([s, t]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const e of edges) {
        if (joined.has(e.a) !== joined.has(e.b)) {
          joined.add(e.a);
          joined.add(e.b);
          grew = true;
        }
      }
    }
    const leak = [...leakingWires].some((w) => joined.has(find(w)));
    if (leak) return { ...none, leak: true, touchedButOpen };
    let powered = devices.map((d) => d.id).filter((id) => onPath.has(id));
    let seriesOnly: string[] = [];
    if (options.parallel) {
      seriesOnly = powered.filter((id) => !alone.has(id));
      powered = powered.filter((id) => alone.has(id));
    }
    return { powered, short: false, leak: false, seriesOnly, touchedButOpen };
  }
}

/** Where the terminals of a battery object are: the red (+) tab on the left end, the blue (-) tab on the right end. */
export function batteryTerminals(b: Rect): { pos: Rect; neg: Rect } {
  return {
    pos: { x: b.x + 4, y: b.y - 14, width: 30, height: 22 },
    neg: { x: b.x + b.width - 34, y: b.y - 14, width: 30, height: 22 },
  };
}
