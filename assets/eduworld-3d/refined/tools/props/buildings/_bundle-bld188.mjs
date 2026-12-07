import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { workshopTextures, LABEL } from './_bundle-bld188-art.mjs';

const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const linear = (c, a = 1) => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), a];
const soft = { seg: 1, res: 5 };

// Small mesh helpers retain the measured roof profiles without changing the kit.
function faces(material, polygons) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { p, n: hint } of polygons) {
    const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (hint && n.reduce((s, v, k) => s + v * hint[k], 0) < 0) { p.reverse(); n = n.map(v => -v); }
    const len = Math.hypot(...n) || 1, start = positions.length / 3;
    n = n.map(v => v / len);
    for (const v of p) { positions.push(...v); normals.push(...n); uvs.push(v[0], v[2]); }
    for (let i = 1; i < p.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function strip(material, a, b, axis, width, thickness = 0.035) {
  const d = [0, 0, 0]; d[axis] = width / 2;
  const at = (p, s, y = 0) => p.map((v, k) => v + s * d[k] + (k === 1 ? y : 0));
  return faces(material, [
    { p: [at(a, -1), at(a, 1), at(b, 1), at(b, -1)], n: [0, 1, 0] },
    { p: [at(a, -1, -thickness), at(a, 1, -thickness), at(b, 1, -thickness), at(b, -1, -thickness)], n: [0, -1, 0] },
    ...[-1, 1].map(s => ({ p: [at(a, s), at(b, s), at(b, s, -thickness), at(a, s, -thickness)], n: s < 0 ? d.map(v => -v) : d })),
  ]);
}

function surface(cx, cz, angle = 0) {
  const move = part => {
    transform(part, { rotY: angle, move: [cx, 0, cz] });
    // Rounded feet can acquire a negative zero during their rotation.
    for (let i = 1; i < part.positions.length; i += 3) if (Math.abs(part.positions[i]) < 1e-12) part.positions[i] = 0;
    for (const edge of ['min', 'max']) if (Math.abs(part.box[edge][1]) < 1e-12) part.box[edge][1] = 0;
    return part;
  };
  return {
    place: move,
    box: (m, u, y, out, w, h, d, opts) => move(box(m, u, y, out, w, h, d, opts)),
    round: (m, u, y, out, w, h, d, r) => move(roundedBox(m, u, y, out, w, h, d, r, soft)),
    cylinder: (m, u, y, out, r, len, opts) => move(cylinder(m, u, y, out, r, len, { seg: 8, res: 5, ...opts })),
    label: (m, key, u, y, out, w, h) => {
      const part = decal(m, u, y, out, w, h, '+z');
      const [x, yy, tw, th, iw = 256, ih = 256] = LABEL[key];
      part.uvs = part.uvs.map((v, k) => k % 2 ? (yy + v * th) / ih : (x + v * tw) / iw);
      return move(part);
    },
    pane: (m, u, y, out, w, h) => move(decal(m, u, y, out, w, h, '+z')),
  };
}

function ramp(m, x, z0, z1, w, top = 0.55) {
  const l = x - w / 2, r = x + w / 2, toe = 0.045;
  faces(m, [
    { p: [[l, top, z0], [r, top, z0], [r, toe, z1], [l, toe, z1]], n: [0, 1, 1] },
    { p: [[l, 0, z0], [l, top, z0], [l, toe, z1], [l, 0, z1]], n: [-1, 0, 0] },
    { p: [[r, 0, z0], [r, top, z0], [r, toe, z1], [r, 0, z1]], n: [1, 0, 0] },
    { p: [[l, 0, z1], [r, 0, z1], [r, toe, z1], [l, toe, z1]], n: [0, 0, 1] },
    { p: [[l, 0, z0], [r, 0, z0], [r, top, z0], [l, top, z0]], n: [0, 0, -1] },
    { p: [[l, 0, z0], [r, 0, z0], [r, 0, z1], [l, 0, z1]], n: [0, -1, 0] },
  ]);
}

function roof(row, expanded, M, bodyW, front, back) {
  const { w: W, d: D, h: H } = row;
  const z0 = -D / 2 + (expanded ? 0 : 0.045), z1 = D / 2 - 0.8;
  const eave = expanded ? 4.23 : 3.63, crown = expanded ? H : 4.13;
  if (!expanded) {
    const ridge = (z0 + z1) / 2;
    for (const z of [z0, z1]) strip(M.roof, [0, crown, ridge], [0, eave, z], 0, W, 0.08);
    for (const s of [-1, 1]) faces(M.wall, [{ p: [[s * bodyW / 2, eave, back], [s * bodyW / 2, eave, front], [s * bodyW / 2, crown - 0.08, ridge]], n: [s, 0, 0] }]);
    cylinder(M.roof, 0, crown + 0.019, ridge, 0.038, W - 0.04, { axis: 'x', seg: 8, res: 20 });
    for (let i = 1; i < 9; i++) {
      const x = -W / 2 + W * i / 9;
      for (const z of [z0 + 0.012, z1 - 0.012]) strip(M.seam, [x, crown + 0.008, ridge], [x, eave + 0.008, z], 0, 0.016, 0.014);
    }
    for (const z of [z0 - 0.01, z1 + 0.01]) cylinder(M.roof, 0, eave - 0.035, z, 0.035, W - 0.025, { axis: 'x', seg: 8, res: 20 });
    // The original's two low, wide vent boxes determine A's overall height.
    for (const s of [-1, 1]) {
      const x = s * bodyW * 0.38, z = ridge - 1.06;
      box(M.roof, x, 4.015, z, 0.98, 0.08, 0.64);
      box(M.trim, x, H - 0.12, z, 0.9, 0.24, 0.585);
      const f = surface(x, z + 0.2925);
      for (let k = 0; k < 3; k++) f.box(M.roof, 0, H - 0.185 + k * 0.052, 0.008, 0.74, 0.018, 0.016);
      box(M.trim, x, H - 0.018, z, 0.95, 0.036, 0.625);
    }
  } else {
    // Elliptical barrel, exactly the original 16 segments and 1.10 m rise.
    const profile = Array.from({ length: 17 }, (_, i) => { const a = i * Math.PI / 16; return [W / 2 * Math.cos(a), eave + 1.1 * Math.sin(a)]; });
    const roofFaces = [];
    for (let i = 0; i < 16; i++) {
      const [x, y] = profile[i], [xx, yy] = profile[i + 1];
      roofFaces.push({ p: [[x, y, z0], [xx, yy, z0], [xx, yy, z1], [x, y, z1]], n: [(x + xx) / W, 1, 0] });
      for (const z of [z0, z1]) roofFaces.push({ p: [[x, y, z], [xx, yy, z], [xx, yy - 0.065, z], [x, y - 0.065, z]], n: [0, 0, z === z0 ? -1 : 1] });
    }
    faces(M.roof, roofFaces);
    for (const z of [z0 + 0.018, z1 - 0.018]) {
      const cap = [];
      for (let i = 0; i < 16; i++) {
        const [x, y] = profile[i], [xx, yy] = profile[i + 1];
        cap.push({ p: [[x, eave - 0.03, z], [xx, eave - 0.03, z], [xx, yy - 0.065, z], [x, y - 0.065, z]], n: [0, 0, z < 0 ? -1 : 1] });
      }
      faces(M.wall, cap);
    }
    for (let k = 1; k < 8; k++) {
      const z = z0 + (z1 - z0) * k / 8, seams = [];
      for (let i = 0; i < 16; i++) {
        const [x, y] = profile[i], [xx, yy] = profile[i + 1];
        // Raised only on the flanks: the ridge itself stays at catalog H.
        const raise = v => Math.min(H, v + 0.007);
        seams.push({ p: [[x, raise(y), z - 0.008], [xx, raise(yy), z - 0.008], [xx, raise(yy), z + 0.008], [x, raise(y), z + 0.008]], n: [(x + xx) / W, 1, 0] });
      }
      faces(M.seam, seams);
    }
    for (const s of [-1, 1]) {
      cylinder(M.roof, s * (W / 2 - 0.035), eave - 0.025, (z0 + z1) / 2, 0.035, z1 - z0, { axis: 'z', seg: 8, res: 20 });
      const x = s * bodyW * 0.4, z = -1.42;
      const inner = Math.abs(x) - 0.45;
      const at = q => eave + 1.1 * Math.sqrt(Math.max(0, 1 - (q / (W / 2)) ** 2));
      const base = at(inner) + 0.012;
      const xs = [-0.45, 0.45].map(dx => x + dx), support = [];
      for (const zz of [z - 0.2925, z + 0.2925]) support.push({ p: [[xs[0], at(Math.abs(xs[0])), zz], [xs[1], at(Math.abs(xs[1])), zz], [xs[1], base, zz], [xs[0], base, zz]], n: [0, 0, zz < z ? -1 : 1] });
      faces(M.roof, support);
      box(M.trim, x, base + 0.1, z, 0.9, 0.2, 0.585);
      box(M.trim, x, base + 0.19, z, 0.94, 0.02, 0.62);
      const f = surface(x, z + 0.2925);
      for (let k = 0; k < 3; k++) f.box(M.roof, 0, base + 0.05 + k * 0.045, 0.008, 0.73, 0.018, 0.016);
    }
  }
}

function window(f, u, M, safety) {
  const cy = 2.38, w = 1.54, h = 0.94;
  f.box(M.inside, u, cy, -0.165, w, h, 0.035);
  // A workbench and objects sit in the recess, behind one clean glass plane.
  f.box(M.wood, u, cy - 0.29, -0.07, w - 0.08, 0.065, 0.17);
  if (safety) {
    for (let k = -1; k <= 1; k++) {
      f.box(k === 0 ? M.trim : M.clay, u + k * 0.36, cy - 0.01, -0.075, 0.21, 0.38, 0.05);
      f.box(M.brass, u + k * 0.36, cy - 0.015, -0.041, 0.025, 0.32, 0.012);
    }
  } else {
    f.box(M.accent, u - 0.36, cy - 0.1, -0.055, 0.36, 0.22, 0.09);
    f.box(M.steel, u + 0.25, cy - 0.12, -0.055, 0.27, 0.19, 0.09);
    f.box(M.dark, u + 0.31, cy + 0.13, -0.09, 0.35, 0.22, 0.04);
    f.box(M.mint, u + 0.31, cy + 0.13, -0.062, 0.28, 0.15, 0.016);
  }
  f.pane(M.glass, u, cy, 0.012, w - 0.045, h - 0.045);
  for (const s of [-1, 1]) {
    f.box(M.trim, u + s * w / 2, cy, 0.027, 0.055, h + 0.07, 0.05);
    f.box(M.trim, u, cy + s * h / 2, 0.027, w + 0.055, 0.055, 0.05);
  }
  f.box(M.accent, u, cy, 0.045, 0.035, h - 0.04, 0.025);
  f.box(M.sand, u, cy - h / 2 - 0.04, 0.028, w + 0.16, 0.06, 0.055);
  f.box(M.accent, u, cy + h / 2 + 0.10, 0.027, w + 0.13, 0.09, 0.05);
}

function windowWall(f, width, eave, M, safety) {
  const low = 1.91, high = 2.85, centers = [-width * 0.25, width * 0.25], hole = 1.54;
  f.box(M.wall, 0, (0.18 + low) / 2, -0.08, width, low - 0.18, 0.16);
  f.box(M.wall, 0, (high + eave) / 2, -0.08, width, eave - high, 0.16);
  let last = -width / 2;
  for (const u of centers) {
    const end = u - hole / 2;
    f.box(M.wall, (last + end) / 2, (low + high) / 2, -0.08, end - last, high - low, 0.16);
    window(f, u, M, safety);
    last = u + hole / 2;
  }
  f.box(M.wall, (last + width / 2) / 2, (low + high) / 2, -0.08, width / 2 - last, high - low, 0.16);
  f.box(M.accent, 0, 0.39, 0.008, width, 0.42, 0.016);
  f.box(M.sand, 0, 0.19, 0.019, width, 0.085, 0.022);
}

function personnelDoor(f, x, M, numberKey, front = true, wallOffset = 0) {
  const floor = 0.18, height = 1.78, w = 0.65;
  f.box(M.trim, x, floor + 0.95, -0.09, 0.81, 1.9, 0.12);
  // Its front face is exactly the catalog entrance plane.
  f.box(M.door, x, floor + height / 2, -0.022, w, height, 0.044);
  for (const s of [-1, 1]) f.box(M.brass, x + s * 0.21, floor + 0.9, 0.009, 0.018, 1.5, 0.015);
  f.box(M.steel, x + 0.225, 1.05, 0.032, 0.032, 0.18, 0.05);
  f.box(M.glassOpaque, x, 1.59, 0.006, 0.24, 0.31, 0.012);
  f.box(M.door, x, 1.41, 0.018, 0.3, 0.035, 0.024);
  f.label(M.label, front ? 'open' : 'staff', x, 1.04, 0.016, front ? 0.32 : 0.47, front ? 0.12 : 0.18);
  if (front) {
    f.box(M.accent, x, 2.44, wallOffset + 0.04, 0.83, 0.25, 0.08);
    f.label(M.label, numberKey, x, 2.44, wallOffset + 0.086, 0.78, 0.22);
  }
}

function pot(x, z, M) {
  cylinder(M.clay, x, 0.15, z, 0.18, 0.3, { seg: 8, res: 5 });
  cylinder(M.sand, x, 0.286, z, 0.195, 0.04, { seg: 8, res: 5 });
  cylinder(M.dark, x, 0.31, z, 0.152, 0.015, { seg: 8, res: 5 });
  cylinder(M.leaf, x, 0.53, z, 0.018, 0.43, { seg: 6, res: 5 });
  for (let k = 0; k < 5; k++) {
    const a = k * 137.5, y = 0.45 + k * 0.067;
    const leaf = roundedBox(k % 2 ? M.mint : M.leaf, x + 0.055, y, z, 0.24, 0.07, 0.12, 0.025, soft);
    transform(leaf, { rotY: a, rotZ: 24, about: [x, y, z] });
  }
}

function bench(x, z, M) {
  for (const s of [-1, 1]) {
    box(M.accent, x + s * 0.42, 0.22, z, 0.055, 0.44, 0.30);
    box(M.accent, x + s * 0.42, 0.64, z - 0.13, 0.045, 0.40, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.46, z - 0.12 + i * 0.11, 1.08, 0.055, 0.085);
  for (let i = 0; i < 2; i++) box(M.wood, x, 0.66 + i * 0.13, z - 0.13, 1.08, 0.095, 0.055);
}

function buoy(f, x, y, M) {
  f.box(M.accent, x, y + 0.25, 0.04, 0.08, 0.15, 0.08);
  const groups = [[], []], seg = 16, tube = 4;
  const point = (i, j) => { const a = i * Math.PI * 2 / seg, b = j * Math.PI * 2 / tube; return [x + (0.20 + 0.055 * Math.cos(b)) * Math.cos(a), y + (0.20 + 0.055 * Math.cos(b)) * Math.sin(a), 0.12 + 0.055 * Math.sin(b)]; };
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) groups[Math.floor(i / 2) % 2].push({ p: [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)] });
  for (let k = 0; k < 2; k++) f.place(faces(k ? M.clay : M.trim, groups[k]));
}

function pump(f, x, M, expanded) {
  f.box(M.roof, x, 0.045, 0.45, 0.58, 0.09, 0.42);
  for (const s of [-1, 1]) f.box(M.steel, x + s * 0.16, 0.15, 0.45, 0.055, 0.20, 0.21);
  f.cylinder(M.accent, x, 0.32, 0.45, 0.15, 0.40, { axis: 'x', seg: 10 });
  f.cylinder(M.steel, x + 0.22, 0.32, 0.45, 0.17, 0.04, { axis: 'x', seg: 10 });
  for (let i = 0; i < 4; i++) f.box(M.steel, x - 0.12 + i * 0.08, 0.32, 0.45, 0.012, 0.28, 0.31);
  f.cylinder(M.steel, x - 0.13, 0.52, 0.45, 0.036, 0.18);
  f.cylinder(M.steel, x - 0.13, 0.59, 0.26, 0.035, 0.45, { axis: 'z' });
  f.cylinder(M.steel, x - 0.13, 0.84, 0.035, 0.035, 0.50);
  f.cylinder(M.clay, x - 0.13, 0.99, 0.085, 0.065, 0.03, { axis: 'z' });
  f.box(M.brass, x - 0.13, 0.99, 0.105, 0.095, 0.018, 0.018);
  f.box(M.brass, x - 0.13, 0.99, 0.105, 0.018, 0.095, 0.018);
  f.cylinder(M.trim, x + 0.10, 0.36, 0.61, 0.055, 0.02, { axis: 'z' });
  f.box(M.dark, x + 0.11, 0.372, 0.625, 0.034, 0.009, 0.008);
  if (expanded) {
    f.box(M.accent, x + 0.33, 0.81, 0.08, 0.17, 0.23, 0.16);
    f.box(M.mint, x + 0.33, 0.86, 0.169, 0.08, 0.045, 0.018);
    f.box(M.clay, x + 0.33, 0.77, 0.169, 0.045, 0.045, 0.018);
    f.box(M.dark, x + 0.33, 0.52, 0.04, 0.018, 0.36, 0.08);
  }
}

function safetyEquipment(f, x, M, expanded) {
  if (expanded) {
    f.box(M.steel, x, 0.73, 0.03, 0.62, 0.94, 0.06);
    for (const s of [-1, 1]) {
      f.box(M.accent, x + s * 0.285, 0.73, 0.16, 0.055, 0.94, 0.26);
      f.cylinder(s < 0 ? M.clay : M.steel, x + s * 0.13, 0.67, 0.17, 0.07, 0.58);
      f.cylinder(M.brass, x + s * 0.13, 1.005, 0.17, 0.025, 0.09);
    }
    f.box(M.accent, x, 0.285, 0.16, 0.62, 0.05, 0.26);
    f.box(M.accent, x, 1.15, 0.16, 0.62, 0.10, 0.26);
    f.pane(M.glass, x, 0.70, 0.297, 0.54, 0.75);
    f.label(M.label, 'work', x, 1.15, 0.298, 0.40, 0.075);
    f.box(M.steel, x + 0.22, 0.71, 0.315, 0.025, 0.14, 0.035);
  } else {
    f.box(M.steel, x, 0.69, 0.05, 0.13, 0.10, 0.10);
    f.cylinder(M.clay, x, 0.66, 0.17, 0.095, 0.44, { seg: 10 });
    f.cylinder(M.brass, x, 0.925, 0.17, 0.034, 0.09);
    f.box(M.dark, x, 0.97, 0.17, 0.17, 0.025, 0.065);
    f.box(M.dark, x + 0.065, 0.915, 0.13, 0.13, 0.025, 0.035);
    f.cylinder(M.dark, x + 0.13, 0.69, 0.13, 0.018, 0.45, { seg: 6 });
    f.box(M.trim, x, 0.66, 0.267, 0.15, 0.13, 0.015);
    f.label(M.label, 'work', x, 0.66, 0.279, 0.13, 0.065);
  }
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || ''), safety = /-07-/.test(row.short || row.id || '');
  const { w: W, d: D } = row;
  const materials = [], M = {};
  const material = (key, color, extra = {}) => { M[key] = materials.length; materials.push({ name: `bld188 ${key}`, ...(color ? { color: linear(color) } : {}), ...extra }); };
  material('wall', expanded ? (safety ? mix(P.butter, P.peach, 0.22) : mix(P.peach, P.butter, 0.25)) : mix(P.butter, P.ivory, safety ? 0.72 : 0.48));
  material('roof', mix(mix(P.charcoal, P.teal, 0.40), P.navy, 0.20));
  material('seam', mix(mix(P.charcoal, P.teal, 0.40), P.navy, 0.20).map(v => v * 1.035));
  material('accent', safety ? (expanded ? P.clay : P.teal) : (expanded ? P.navy : P.teal));
  material('trim', P.ivory); material('sand', P.sand); material('dark', P.charcoal);
  material('door', mix(P.teal, P.charcoal, 0.57));
  material('brass', P.brass); material('steel', P.steel); material('clay', P.clay);
  material('leaf', mix(P.sage, P.teal, 0.7)); material('mint', P.mint);
  material('inside', mix(P.ivory, P.butter, 0.12));
  material('glass', null, { color: linear(P.sky, 0.72), alpha: 'blend' });
  material('glassOpaque', P.sky); material('sign', null, { texture: 0 });
  material('label', null, { texture: 1 }); material('wood', null, { texture: 2 });

  const bodyW = W - (expanded ? 0.3 : 0.15), front = D / 2 - 0.95, back = -D / 2 + (expanded ? 0.15 : 0.195);
  const bodyD = front - back, centerZ = (front + back) / 2, eave = expanded ? 4.23 : 3.63;
  const F = surface(0, front), B = surface(0, back, 180);
  box(M.sand, 0, 0.09, centerZ, bodyW + 0.15, 0.18, bodyD + 0.15);
  F.box(M.wall, 0, (0.18 + eave) / 2, -0.08, bodyW, eave - 0.18, 0.16, { res: 1.3 });
  F.box(M.accent, 0, 0.39, 0.01, bodyW, 0.42, 0.02);
  F.box(M.sand, 0, 0.19, 0.025, bodyW, 0.085, 0.03);
  windowWall(surface(bodyW / 2, centerZ, 90), bodyD, eave, M, safety);
  windowWall(surface(-bodyW / 2, centerZ, -90), bodyD, eave, M, safety);
  windowWall(B, bodyW, eave, M, safety);
  roof(row, expanded, M, bodyW, front, back);

  // The three shutters and their platforms stay at the original positions.
  for (let k = -1; k <= 1; k++) {
    const x = k * bodyW * 0.32;
    F.box(M.trim, x, 1.46, 0.035, 1.51, 1.93, 0.07);
    F.box(M.roof, x, 1.45, 0.082, 1.4, 1.8, 0.055);
    for (let rib = 0; rib < 5; rib++) F.box(M.trim, x, 0.7175 + rib * 0.3625, 0.121, 1.3, 0.035, 0.022);
    F.box(M.accent, x, 2.41, 0.075, 1.55, 0.14, 0.17);
    F.box(M.roof, x, 2.64, 0.04, 0.38, 0.25, 0.07);
    F.label(M.label, `bay${k + 2}`, x, 2.64, 0.079, 0.34, 0.195);
    ramp(M.sand, x, front + 0.09, D / 2, 1.65);
    F.box(M.brass, x, 0.66, 0.133, 0.17, 0.045, 0.025);
  }
  // The original small personnel leaf in the middle shutter is retained.
  F.box(M.door, 0, 1.08, 0.144, 0.72, 1.05, 0.035);
  for (const x of [-0.20, 0, 0.20]) F.box(M.brass, x, 1.08, 0.167, 0.018, 0.87, 0.015);
  F.box(M.steel, 0.23, 1.09, 0.189, 0.035, 0.14, 0.04);

  const signW = safety ? 5.45 : 4.95, signY = expanded ? 3.42 : 3.12;
  F.round(M.accent, 0, signY, 0.073, signW + 0.13, 0.69, 0.15, 0.045);
  F.label(M.sign, safety ? 'safety' : 'engine', 0, signY, 0.155, signW, 0.61);
  for (const x of [-signW * 0.38, signW * 0.38]) {
    F.box(M.roof, x, signY + 0.40, 0.10, 0.045, 0.12, 0.20);
    F.box(M.trim, x, signY + 0.35, 0.19, 0.21, 0.07, 0.10);
  }

  const entrance = row.entrance || { x: -bodyW * 0.43, z: front + 0.28, nx: 0, nz: 1 };
  const E = surface(0, entrance.z);
  F.box(M.wall, entrance.x, 1.12, (entrance.z - front) / 2 - 0.06, 0.84, 1.9, entrance.z - front + 0.04);
  personnelDoor(E, entrance.x, M, safety ? 'safetyNumber' : 'engineNumber', true, front - entrance.z);
  box(M.sand, entrance.x, 0.045, entrance.z + 0.33, 0.92, 0.09, 0.42);
  box(M.sand, entrance.x, 0.13, entrance.z + 0.13, 0.86, 0.10, 0.3);
  const awning = E.box(M.roof, entrance.x, 2.19, 0.045, 0.98, 0.065, 0.65);
  transform(awning, { rotX: 8, about: [entrance.x, 2.19, entrance.z + 0.045] });
  for (const dx of [-0.33, -0.11, 0.11, 0.33]) {
    const stripe = E.box(M.trim, entrance.x + dx, 2.2305, 0.045, 0.055, 0.008, 0.63);
    transform(stripe, { rotX: 8, about: [entrance.x, 2.19, entrance.z + 0.045] });
  }
  for (const s of [-1, 1]) E.box(M.accent, entrance.x + s * 0.33, 2.115, -0.13, 0.035, 0.06, 0.30);
  E.box(M.brass, entrance.x - 0.45, 2.02, -0.08, 0.07, 0.08, 0.40);
  E.box(M.trim, entrance.x - 0.45, 1.99, 0.065, 0.16, 0.18, 0.085);

  // A proper framed service door on the rear, with its own threshold and light.
  personnelDoor(surface(0, back - 0.06, 180), 0, M, null, false);
  B.box(M.sand, 0, 0.07, 0.065, 0.90, 0.14, 0.13);
  B.box(M.sand, 0, 0.16, 0.045, 0.81, 0.04, 0.09);
  B.box(M.roof, 0, 2.16, 0.047, 0.17, 0.10, 0.09);
  B.box(M.trim, 0, 2.13, 0.105, 0.23, 0.10, 0.025);
  B.box(M.accent, 0.80, 1.37, 0.025, 0.49, 0.57, 0.05);
  B.label(M.label, 'checklist', 0.80, 1.37, 0.056, 0.43, 0.49);

  // Wall-mounted AC, brackets, electrical conduit and a drain to ground.
  const acX = -bodyW * 0.16;
  F.box(M.steel, acX, 1.72, 0.15, 0.78, 0.43, 0.30);
  F.label(M.label, 'fan', acX, 1.72, 0.306, 0.72, 0.34);
  for (const s of [-1, 1]) F.box(M.roof, acX + s * 0.27, 1.47, 0.12, 0.045, 0.065, 0.25);
  F.box(M.trim, acX - 0.46, 1.02, 0.037, 0.045, 1.42, 0.06);
  F.box(M.trim, acX - 0.40, 1.71, 0.037, 0.16, 0.045, 0.06);
  if (safety) safetyEquipment(F, acX, M, expanded);
  else pump(F, acX, M, expanded);
  for (const s of [-1, 1]) {
    const x = s * (bodyW / 2 - 0.10);
    F.cylinder(M.accent, x, (eave + 0.15) / 2, 0.074, 0.034, eave - 0.15);
    F.box(M.accent, x, eave - 0.07, 0.085, 0.07, 0.07, 0.25);
    for (const y of [0.49, 2.8]) F.box(M.brass, x, y, 0.06, 0.095, 0.035, 0.16);
  }
  const benchX = bodyW * 0.16;
  bench(benchX, front + 0.57, M);
  pot(bodyW / 2 - 0.32, front + 0.46, M);
  if (expanded) pot(-bodyW / 2 + 0.25, front + 0.52, M);
  const binX = bodyW * 0.42;
  F.round(M.mint, binX, 0.29, 0.69, 0.35, 0.58, 0.34, 0.035);
  F.box(M.accent, binX, 0.59, 0.69, 0.38, 0.045, 0.37);
  F.label(M.label, 'recycle', binX, 0.38, 0.866, 0.30, 0.115);
  if (safety) buoy(F, benchX, 1.86, M);
  else {
    F.box(M.accent, benchX, 1.93, 0.035, 0.52, 0.58, 0.07);
    F.label(M.label, 'checklist', benchX, 1.93, 0.079, 0.44, 0.49);
  }
  if (expanded) {
    const gable = surface(0, D / 2 - 0.8);
    gable.box(M.trim, 0, 4.48, 0.01, 1.00, 0.30, 0.056);
    gable.label(M.label, 'safe', 0, 4.48, 0.044, 0.94, 0.25);
  }
  return { materials, textures: await workshopTextures(), bake: { strength: 0.15 } };
}
