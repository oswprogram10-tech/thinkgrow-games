// Four landmark silhouettes retained exactly, with a shared Korean streetscape.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld062-source.mjs';
import { makeTextures } from './_bundle-bld062-art.mjs';

const CONFIG = [
  { n: 9, omit: [35, 36, 48, 49, 50, 51, 52, 53, 54], W: 1.61, rear: 1.854847, top: 2.45, doorW: 1.25, doorTop: 2.30, oldDoorZ: 2.312193, accent: 'sky', back: -2.140445, serviceY: 1.15, signY: 3.20, signZ: 2.02, signW: 2.45, benchZ: 2.48 },
  { n: 10, omit: [24, 25, 30, 31, 32, 33, 34, 35], W: 1.71, rear: 1.431944, top: 2.30, doorW: 1.35, doorTop: 2.15, oldDoorZ: 2.273890, accent: 'mint', back: -1.72, serviceY: 1.28, signY: 3.03, signZ: 2.52, signW: 2.30, benchZ: 2.73 },
  { n: 11, omit: [27, 28, 32, 33, 34, 35, 36, 37, 38, 39], W: 1.76, rear: 2.415, top: 2.68, doorW: 1.40, doorTop: 2.15, oldDoorZ: 2.897500, accent: 'butter', back: -2.535, serviceY: 3.12, signY: 3.37, signZ: 2.51, signW: 3.00, benchZ: 2.84 },
  { n: 12, omit: [51, 52, 178, 179, 180, 181, 182, 183], W: 1.71, rear: 2.525, top: 2.35, doorW: 1.35, doorTop: 2.20, oldDoorZ: 2.847500, accent: 'peach', back: -2.735, serviceY: 1.15, signY: 3.15, signZ: 2.91, signW: 3.45, benchZ: 2.91 },
];
const M = { ivory: 0, dark: 1, frame: 2, steel: 3, brass: 4, wood: 5, green: 6, soil: 7, pot: 8, accent: 9, glow: 10, glass: 11, sideGlass: 12, sign: 13, info: 14, navy: 15, mint: 16, butter: 17 };
const linear = (color) => [...color.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const color = (name) => linear(PALETTE[name]);
const frameColor = [.6308, .7231, .6939, 1];
const glassColor = [.3763, .5972, .6308, 1];
const soft = (m, x, y, z, w, h, d, r = .015) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normal = (a) => { const length = Math.hypot(...a) || 1; return a.map((v) => v / length); };

function beam(mat, a, b, t = .025, depth = t) {
  const y = normal(b.map((v, k) => v - a[k])), x = normal(cross(y, Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, y);
  const c = a.map((v, k) => (v + b[k]) / 2), p = box(mat, ...c, t, Math.hypot(...b.map((v, k) => v - a[k])), depth);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3).map((v, k) => v - c[k]), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = c[k] + v[0] * x[k] + v[1] * y[k] + v[2] * z[k]; p.normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k]; }
  }
  p.box = bounds(p.positions); return p;
}

function atlas(mat, tile, cols, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), u = tile % cols, v = Math.floor(tile / cols), inset = .002;
  p.uvs = [u / cols + inset, (v + 1) / rows - inset, (u + 1) / cols - inset, (v + 1) / rows - inset,
    (u + 1) / cols - inset, v / rows + inset, u / cols + inset, v / rows + inset];
  return p;
}
const label = (tile, ...args) => atlas(M.info, tile, 4, 4, ...args);

// Weld round structural members at their existing positions and average their
// corner normals. Glass retains all its original hard, flat face normals.
function smoothFrame(p) {
  const P = [], N = [], U = [], I = [], seen = new Map(), normals = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    const key = p.positions.slice(i, i + 3).map((v) => v.toFixed(5)).join(',');
    if (!seen.has(key)) {
      seen.set(key, P.length / 3); P.push(...p.positions.slice(i, i + 3)); U.push(...p.uvs.slice(i / 3 * 2, i / 3 * 2 + 2)); normals.push(new Map());
    }
    const n = p.normals.slice(i, i + 3), at = seen.get(key);
    normals[at].set(n.map((v) => v.toFixed(5)).join(','), n); I.push(at);
  }
  normals.forEach((values) => N.push(...normal([...values.values()].reduce((s, n) => s.map((v, k) => v + n[k]), [0, 0, 0]))));
  return { ...p, positions: P, normals: N, uvs: U, indices: p.indices.map((i) => I[i]) };
}

// Subtract only the existing vestibule connection from the main glass skin.
// Splitting the original triangles leaves the surrounding flat glass intact.
function lobbyOpening(p, C) {
  const P = [], N = [], U = [], I = [], seen = new Map(), planes = [[0, -C.W / 2, 1], [0, C.W / 2, -1], [1, .16, 1], [1, C.top, -1], [2, C.rear - .02, 1]];
  const split = (poly, axis, edge, sign) => {
    const distances = poly.map((v) => (v.p[axis] - edge) * sign), epsilon = 1e-7;
    // Float32 source coordinates put y=.16 a few nanometres below .16.
    // Classify those boundary vertices consistently on both clipped polygons.
    if (!distances.some((d) => d < -epsilon)) return [poly, []];
    if (!distances.some((d) => d > epsilon)) return [[], poly];
    const inside = [], outside = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = distances[i], db = distances[(i + 1) % poly.length];
      if (da >= -epsilon) inside.push(a);
      if (da <= epsilon) outside.push(a);
      if (da > epsilon && db < -epsilon || da < -epsilon && db > epsilon) {
        const t = da / (da - db), v = { p: a.p.map((v, k) => v + (b.p[k] - v) * t), n: normal(a.n.map((v, k) => v + (b.n[k] - v) * t)) };
        inside.push(v); outside.push(v);
      }
    }
    return [inside, outside];
  };
  const append = (poly) => {
    if (poly.length < 3) return;
    const ids = poly.map((v) => {
      const key = [...v.p, ...v.n].map((x) => x.toFixed(6)).join(',');
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...v.p); N.push(...v.n); U.push(v.p[0], v.p[1]); }
      return seen.get(key);
    });
    for (let i = 1; i < poly.length - 1; i++) if (new Set([ids[0], ids[i], ids[i + 1]]).size === 3) I.push(ids[0], ids[i], ids[i + 1]);
  };
  for (let i = 0; i < p.indices.length; i += 3) {
    let remaining = p.indices.slice(i, i + 3).map((v) => ({ p: p.positions.slice(v * 3, v * 3 + 3), n: p.normals.slice(v * 3, v * 3 + 3) }));
    for (const [axis, edge, sign] of planes) {
      if (remaining.length < 3) break;
      const [inside, outside] = split(remaining, axis, edge, sign);
      append(outside); remaining = inside;
    }
  }
  return { ...p, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
}

function backAt(C, x, y) {
  if (C.n !== 9 && C.n !== 10) return C.back;
  let ring;
  if (C.n === 9) {
    const s = 1 - (y - .16) / 23.84 * (1 - .933333 / 2.787555);
    ring = C.lowRing.map(([a, b]) => [a * s, b * s]);
  } else {
    const levels = C.profile;
    let j = levels.findIndex((v) => v.y >= y);
    if (j < 1) j = 1;
    const a = levels[j - 1], b = levels[j], r = a.r + (b.r - a.r) * (y - a.y) / (b.y - a.y);
    ring = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * r, Math.sin(i * Math.PI / 12) * r]);
  }
  const hits = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (Math.abs(b[0] - a[0]) > 1e-8 && x >= Math.min(a[0], b[0]) - 1e-7 && x <= Math.max(a[0], b[0]) + 1e-7) hits.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
  }
  return Math.min(...hits);
}

function retainOriginal(row, C, materials) {
  const source = originalParts(row.short), overall = bounds(source.flatMap((p) => p.positions));
  const factor = [row.w / (overall.max[0] - overall.min[0]), row.h / overall.max[1], row.d / (overall.max[2] - overall.min[2])];
  const seen = new Map();
  source.forEach((part, i) => {
    if (C.omit.includes(i)) return;
    let p = part;
    if (p.sourceMaterial === 1 && p.positions.length / 3 > 80) p = smoothFrame(p);
    if (i === ({ 9: 39, 10: 29, 11: 31, 12: 57 })[C.n]) p = lobbyOpening(p, C);
    // Keep the Gherkin's circular door motifs and the bank's X on the doors.
    const doorMotif = C.n === 10 && [26, 27].includes(i) || C.n === 12 && [53, 54].includes(i);
    p.positions = p.positions.map((v, k) => v * factor[k % 3] + (doorMotif && k % 3 === 2 ? row.entrance.z - C.oldDoorZ : 0));
    p.box = bounds(p.positions);
    const c = p.originalColor.map((v, k) => v * (p.sourcePbr.baseColorFactor?.[k] ?? 1));
    if (c.length === 3) c.push(1);
    const metallic = p.sourcePbr.metallicFactor || 0;
    if (metallic > .3) for (let k = 0; k < 3; k++) c[k] *= 1 - metallic;
    const key = c.join(',') + ':' + p.sourceAlpha;
    if (!seen.has(key)) {
      seen.set(key, materials.length);
      materials.push({ name: `Original ${p.sourceMaterial} ${seen.size}`, color: c, ...(p.sourceAlpha === 'BLEND' ? { alpha: 'blend' } : {}) });
    }
    p.material = seen.get(key); allParts().push(p);
  });
  return source;
}

function plant(x, z, size = 1, floor = .16) {
  cylinder(M.pot, x, floor + .13 * size, z, .15 * size, .26 * size, { seg: 8, res: 5 });
  cylinder(M.ivory, x, floor + .265 * size, z, .165 * size, .035 * size, { seg: 8, res: 5 });
  cylinder(M.soil, x, floor + .285 * size, z, .14 * size, .012 * size, { seg: 8, res: 5 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * .075 * size, y = floor + (.52 + i * .06) * size;
    beam(M.green, [x, floor + .28 * size, z], [x + dx, y, z + dx * .5], .014 * size);
    const leaf = soft(M.green, x + dx, y - .025 * size, z + dx * .5, .21 * size, .11 * size, .12 * size, .035 * size);
    transform(leaf, { rotZ: i % 2 ? -28 : 32, about: [x + dx, y - .025 * size, z + dx * .5] });
  }
}

function bench(x, z, width = 1.28) {
  for (const s of [-1, 1]) for (const dz of [-.09, .09]) box(M.navy, x + s * (width / 2 - .13), .36, z + dz, .045, .40, .045);
  for (const dz of [-.11, 0, .11]) box(M.wood, x, .585, z + dz, width, .055, .09, { uv: .7 });
  for (const s of [-1, 1]) box(M.navy, x + s * (width / 2 - .13), .73, z - .12, .045, .39, .045);
  for (const y of [.735, .865]) box(M.wood, x, y, z - .145, width, .085, .035, { uv: .7 });
}

function foyer(row, C, index) {
  const x = row.entrance.x, front = row.entrance.z, depth = front - C.rear, cy = (.25 + C.doorTop) / 2;
  // The pane's OUTER surface is exactly on the catalog entrance plane.
  const doorColor = C.n === 11 ? [.1845, .3372, .3763, 1] : [.2307, .4287, .4678, 1];
  const doorMat = C.materials.length; C.materials.push({ name: 'Original flat door glass at entrance', color: doorColor });
  box(doorMat, x, cy, front - .014, C.doorW, C.doorTop - .25, .028);
  box(M.ivory, x, .185, (C.rear + front) / 2, C.W, .05, depth + .08);
  box(M.steel, x, .2225, front + .025, C.W + .10, .025, .14);
  box(M.wood, x, .216, front - .20, C.doorW * .78, .012, .29, { uv: .5 });
  box(M.ivory, x, 1.24, C.rear + .005, C.W - .09, 2.10, .025);
  label(4, x + .24, 1.73, C.rear + .020, .42, .30);
  for (const s of [-1, 1]) {
    // Keep the original 15 cm jambs, the thin central meeting stile and the
    // original canopy above; the side panes reveal a furnished entrance pod.
    box(M.frame, x + s * (C.doorW / 2 + .075), (.18 + C.top) / 2, front - .015, .15, C.top - .18, .15);
    box(M.frame, x + s * (C.W / 2 - .025), .40, (C.rear + front) / 2, .05, .43, depth);
    box(M.sideGlass, x + s * (C.W / 2 - .022), 1.36, (C.rear + front - .10) / 2, .018, 1.48, depth - .10);
    for (const y of [.61, 2.11]) box(M.frame, x + s * (C.W / 2 - .022), y, (C.rear + front) / 2, .035, .035, depth);
    box(M.frame, x + s * (C.W / 2 - .025), 1.32, C.rear + .02, .05, 2.2, .05);
    box(M.brass, x + s * .16, 1.18, front + .029, .025, .36, .035);
    for (const y of [1.01, 1.35]) box(M.brass, x + s * .16, y, front + .013, .055, .025, .045);
  }
  box(M.frame, x, cy, front + .011, .045, C.doorTop - .25, .045);
  box(M.frame, x, C.doorTop + .055, front - .01, C.W, .11, .13);
  box(M.frame, x, 1.65, front + .012, C.doorW, .035, .035);
  // A small sign is on the lintel, all decals stand clear of their backing.
  box(M.navy, x, C.top - .045, front + .066, C.W - .16, .155, .04);
  atlas(M.sign, index, 1, 4, x, C.top - .045, front + .088, C.W - .20, .14);
  for (const s of [-1, 1]) {
    box(M.steel, x + s * (C.W / 2 - .10), C.doorTop - .13, front + .065, .10, .16, .05);
    box(M.glow, x + s * (C.W / 2 - .10), C.doorTop - .13, front + .094, .068, .10, .014);
  }
  label(14, x - .34, 1.53, front + .018, .22, .095);
  // Actual objects behind the new side glazing: console, screen, stool,
  // warm ceiling lamp, welcome notice and a small potted plant.
  const centerZ = C.rear + Math.min(.25, depth * .46);
  box(M.accent, x - .29, .62, centerZ, .54, .82, Math.min(.25, depth * .40));
  box(M.wood, x - .29, 1.047, centerZ, .61, .035, Math.min(.29, depth * .44), { uv: .5 });
  box(M.steel, x - .28, 1.15, centerZ - .025, .035, .19, .035);
  box(M.navy, x - .28, 1.28, centerZ, .28, .18, .025);
  box(M.glass, x - .28, 1.28, centerZ + .015, .24, .14, .005);
  box(M.wood, x + .27, .61, centerZ, .25, .055, .23, { uv: .4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.steel, x + .27 + sx * .08, .39625, centerZ + sz * .07, .025, .3725, .025);
  box(M.ivory, x, C.top - .11, centerZ, .55, .045, .20);
  box(M.glow, x, C.top - .136, centerZ, .45, .012, .14);
  plant(x + .52, C.rear + depth * .48, .43, .21);
}

function mainSign(row, C, index) {
  const z = C.signZ;
  // Brackets connect the sign to the original facade, including curved faces.
  const wallZ = C.n === 9 ? 1.84 : C.n === 10 ? 2.17 : C.n === 11 ? 2.45 : 2.665;
  for (const x of [-C.signW * .33, C.signW * .33]) box(M.steel, x, C.signY, (z + wallZ) / 2, .065, .16, z - wallZ + .03);
  soft(M.navy, 0, C.signY, z, C.signW + .06, .42, .075, .016);
  atlas(M.sign, index, 1, 4, 0, C.signY, z + .040, C.signW, .36);
  for (const x of [-C.signW * .39, C.signW * .39]) {
    box(M.steel, x, C.signY + .24, z - .02, .055, .09, .14);
    box(M.glow, x, C.signY + .218, z + .028, .15, .02, .055);
  }
  // The address and directory hang on a supported jamb, next to the door.
  const px = C.W / 2 - .08, pz = row.entrance.z + .069;
  box(M.navy, px, 1.85, pz, .23, .22, .032);
  label(index, px, 1.85, pz + .019, .21, .20);
}

function street(row, C, index) {
  bench(C.n === 10 ? -2.12 : -1.86, C.benchZ, C.n === 12 ? 1.12 : 1.28);
  const right = C.n === 10 ? 2.45 : C.n === 12 ? 2.63 : 2.45;
  plant(right, C.n === 10 ? 2.3 : C.n === 12 ? 2.89 : C.benchZ - .10, C.n === 12 ? .75 : 1);
  const x = 1.44, z = C.n === 10 ? 2.84 : Math.min(row.d / 2 - .17, C.benchZ + .015);
  soft(M.accent, x, .415, z, .28, .51, .26, .018);
  box(M.navy, x, .685, z, .31, .04, .28);
  box(M.dark, x, .61, z + .135, .18, .05, .012);
  label(6, x, .43, z + .133, .18, .20);
  // A modest directory on two feet, never across the entrance path.
  const dx = C.n === 10 ? -1.35 : -1.20, dz = C.n === 10 ? 2.47 : C.benchZ;
  for (const s of [-1, 1]) box(M.navy, dx + s * .14, .64, dz, .035, .96, .035);
  soft(M.accent, dx, 1.10, dz, .42, .65, .065, .016);
  label(9, dx, 1.23, dz + .035, .36, .29);
  label(5, dx, .92, dz + .035, .36, .25);
  // A parcel box on its own feet and a wall-mounted emergency cabinet.
  const mx = C.n === 11 || C.n === 12 ? -2.77 : C.n === 10 ? -1.02 : -1.04, mz = row.entrance.z - .16, lower = C.n === 12 ? .15 : 0;
  for (const s of [-1, 1]) box(M.steel, mx + s * .10, (.16 + .74 - lower) / 2, mz, .035, .58 - lower, .035);
  soft(M.ivory, mx, .87 - lower, mz, .31, .33, .20, .018);
  box(M.navy, mx, .92 - lower, mz + .106, .22, .025, .014);
  label(10, mx, .80 - lower, mz + .104, .20, .13);
  // Tiny flowers give each entrance a distinct, clear accent.
  const px = right, pz = C.n === 10 ? 2.3 : C.n === 12 ? 2.89 : C.benchZ - .10;
  for (const s of [-1, 1]) {
    const y = C.n === 12 ? .62 : .78;
    beam(M.green, [px, .42, pz], [px + s * .07, y, pz - .035], .012);
    soft(M.accent, px + s * .07, y, pz - .035, .09, .065, .075, .018);
    box(M.butter, px + s * .07, y + .031, pz - .035, .022, .012, .022);
  }
}

function services(row, C) {
  // Low rear service equipment; the sloped/crowned roofs remain untouched.
  const x = C.n === 10 || C.n === 9 ? 0 : .95, y = C.serviceY;
  const z = Math.min(...[-.39, 0, .39].flatMap((dx) => [-.24, .24].map((dy) => backAt(C, x + dx, y + dy)))) - .14;
  for (const s of [-1, 1]) {
    const contact = backAt(C, x + s * .27, y - .29);
    box(M.steel, x + s * .27, y - .29, (contact + z) / 2, .045, .07, Math.abs(contact - z) + .20);
    beam(M.steel, [x + s * .27, y - .29, contact - .022],
      [x + s * .27, y + .10, backAt(C, x + s * .27, y + .10) - .022], .045);
  }
  soft(M.ivory, x, y, z, .78, .48, .25, .018);
  cylinder(M.dark, x - .16, y, z - .135, .17, .018, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.steel, x - .16, y, z - .149, .045, .015, { axis: 'z', seg: 10, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, x - .16, y - .11 + i * .055, z - .151, .27, .013, .015);
  for (let i = 0; i < 4; i++) box(M.navy, x + .23, y - .11 + i * .072, z - .135, .17, .018, .014);
  label(11, x + .22, y + .17, z - .137, .18, .08, '-z');
  // Drain and condensate pipe with wall clips and a low elbow.
  const px = C.n === 10 || C.n === 9 ? -.62 : C.n === 11 ? 2.60 : 2.34, py = .20;
  const levels = [py, 1.0, 2.0, 2.5, 3.0, 4.1];
  for (let i = 0; i < levels.length - 1; i++) beam(M.steel,
    [px, levels[i], backAt(C, px, levels[i]) - .065],
    [px, levels[i + 1], backAt(C, px, levels[i + 1]) - .065], .052);
  for (const y of [py + .13, 2.5, 3.95]) {
    const wall = C.n === 11 && y < 2.4 ? -2.445 : backAt(C, px, y), pipe = backAt(C, px, y) - .065;
    box(M.frame, px, y, (pipe + wall) / 2, .10, .04, Math.abs(pipe - wall) + .025);
  }
  box(M.steel, px, py + .025, backAt(C, px, py) - .13, .052, .052, .15);
  if (C.n !== 10) {
    const vy = C.n === 11 ? 3.1 : 1.65, vz = backAt(C, -.94, vy - .21) - .045;
    box(M.navy, -.94, vy, vz, .51, .41, .10);
    for (let i = 0; i < 5; i++) box(M.steel, -.94, vy - .15 + i * .065, vz - .057, .43, .018, .025);
  }
}

function facade(C, source) {
  if (C.n === 9) {
    const shell = source[39], rings = new Map();
    for (let i = 0; i < shell.positions.length; i += 3) {
      const [x, y, z] = shell.positions.slice(i, i + 3);
      if (Math.abs(y - .16) < .001 || Math.abs(y - 24) < .001) {
        const key = y < 1 ? 'low' : 'high';
        if (!rings.has(key)) rings.set(key, new Map());
        rings.get(key).set(`${x.toFixed(4)},${z.toFixed(4)}`, [x, y, z]);
      }
    }
    const ordered = (key) => [...rings.get(key).values()].sort((a, b) => Math.atan2(a[2], a[0]) - Math.atan2(b[2], b[0]));
    const low = ordered('low'), high = ordered('high');
    C.lowRing = low.map(([x, , z]) => [x, z]);
    for (let i = 0; i < low.length; i++) {
      const next = (i + 1) % low.length, steps = Math.hypot(low[i][0] - low[next][0], low[i][2] - low[next][2]) > 2.3 ? [0, .33, .66] : [0];
      for (const f of steps) {
        const at = (ring) => { const p = ring[i].map((v, k) => v + (ring[next][k] - v) * f), n = normal([p[0], 0, p[2]]); return p.map((v, k) => v + n[k] * .012); };
        const a = at(low), b = at(high);
        if (Math.abs(a[0]) < C.W / 2 && a[2] > C.rear - .03) {
          const t = (C.top + .025 - a[1]) / (b[1] - a[1]);
          for (let k = 0; k < 3; k++) a[k] += (b[k] - a[k]) * t;
        }
        beam(M.frame, a, b, .024);
      }
    }
  } else if (C.n === 10) {
    const shell = source[29], levels = new Map();
    for (let i = 0; i < shell.positions.length; i += 3) {
      const [x, y, z] = shell.positions.slice(i, i + 3), key = y.toFixed(5);
      if (!levels.has(key)) levels.set(key, { y, r: Math.hypot(x, z) });
    }
    const rings = [...levels.values()].sort((a, b) => a.y - b.y);
    C.profile = rings;
    // Fine curved meridians sit outside the untouched clean glass; the dark
    // original spirals remain the dominant, wider structural members.
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, n = [Math.cos(a), 0, Math.sin(a)], tangent = [-n[2], 0, n[0]];
      for (let j = 0; j < rings.length - 1; j++) {
        const ends = [rings[j], rings[j + 1]].map(({ y, r }) => [n[0] * (r + .012), y, n[2] * (r + .012)]);
        const P = [ends[0].map((v, k) => v - tangent[k] * .009), ends[0].map((v, k) => v + tangent[k] * .009), ends[1].map((v, k) => v + tangent[k] * .009), ends[1].map((v, k) => v - tangent[k] * .009)].flat();
        let part = { material: M.frame, positions: P, normals: [...n, ...n, ...n, ...n], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 2, 1, 0, 3, 2], box: bounds(P) };
        if (ends[0][1] < C.top && ends[0][2] > 0) part = lobbyOpening(part, C);
        if (part.positions.length) allParts().push(part);
      }
    }
  } else if (C.n === 11) {
    const front = (y) => 2.665 - (y - 2.4) * .21;
    for (const x of [-2.1, -1.4, -.7, 0, .7, 1.4, 2.1]) {
      const bottom = Math.abs(x) < C.W / 2 ? C.top + .025 : 2.43;
      beam(M.frame, [x, bottom, front(bottom) + .012], [x, 24.90, front(24.90) + .012], .024);
      box(M.frame, x, 13.70, -2.549, .024, 22.56, .025);
    }
    for (const s of [-1, 1]) for (const z of [-1.90, -1.20, -.50, .20, .90, 1.60]) {
      const top = Math.min(24.9, 2.4 + (2.665 - z) / .21);
      box(M.frame, s * 2.813, (2.42 + top) / 2, z, .025, top - 2.42, .024);
    }
  } else {
    for (const x of [-1.8, -.9, 0, .9, 1.8]) for (const side of [-1, 1]) {
      const bottom = side > 0 && Math.abs(x) < C.W / 2 ? C.top + .025 : .37;
      box(M.frame, x, (bottom + 17.67) / 2, side > 0 ? 2.680 : -2.750, .022, 17.67 - bottom, .024);
    }
    for (const z of [-1.835, -.935, -.035, .865, 1.765]) for (const side of [-1, 1]) box(M.frame, side * 2.715, 9.02, z, .024, 17.30, .022);
  }
}

export default async function make(row) {
  const index = Number(row.short.match(/sky-(\d+)/)[1]) - 9, C = { ...CONFIG[index] };
  const materials = [
    { name: 'Ivory enamel', color: color('ivory') }, { name: 'Charcoal', color: color('charcoal') },
    { name: 'Original pale mint frames', color: frameColor }, { name: 'Steel fittings', color: color('steel') },
    { name: 'Warm brass', color: color('brass') }, { name: 'Oak slats', texture: 2 },
    { name: 'Sage leaves', color: color('sage') }, { name: 'Pot soil', color: color('charcoal') },
    { name: 'Terracotta pots', color: color('clay') }, { name: 'Building accent', color: color(C.accent) },
    { name: 'Warm door light', color: color('butter') }, { name: 'Original clean sky glass', color: glassColor },
    { name: 'New lobby side panes', color: [...glassColor.slice(0, 3), .40], alpha: 'blend' },
    { name: 'Shared Korean building signs', texture: 0 }, { name: 'Shared street information', texture: 1 },
    { name: 'Navy powder coat', color: color('navy') }, { name: 'Mint enamel', color: color('mint') },
    { name: 'Butter enamel', color: color('butter') },
  ];
  C.materials = materials;
  const source = retainOriginal(row, C, materials);
  facade(C, source);
  foyer(row, C, index); mainSign(row, C, index); street(row, C, index); services(row, C);
  return { materials, textures: await makeTextures(), bake: { strength: .15 } };
}
