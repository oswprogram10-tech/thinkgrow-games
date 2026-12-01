// Rowing boats and sailboats. Hulls, seats, rigging and color assignments follow the six catalog originals.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, paintTexture, woodTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

const M = { hull: 0, inside: 1, wood: 2, steel: 3, print: 4, rubber: 5, safety: 6, brass: 7, sail: 8 };
const IVORY = [0.8549926281, 0.8069522381, 0.6866853237];
const OAK = [0.6038273573, 0.4507857859, 0.2874408364];
const RIGGING = [0.3324515224, 0.4072402120, 0.4396571815];
const VARIANTS = {
  'v96-rowing-boat-001-v1': { kind: 'row', hull: [0.4507857859, 0.5972017646, 0.6444796920], seats: 2, no: '01', finish: 'basic' },
  'v96-rowing-boat-003-v1': { kind: 'row', hull: [0.6866853237, 0.5028864741, 0.5775804519], seats: 4, no: '03', finish: 'carrier' },
  'v96-rowing-boat-002-v1': { kind: 'row', hull: [0.5457244515, 0.6172065735, 0.3967552185], seats: 3, no: '02', finish: 'reinforced' },
  'v96-sailboat-001-v1': { kind: 'sail', hull: [0.4507857859, 0.5972017646, 0.6444796920], seats: 1, no: '01', finish: 'basic' },
  'v96-sailboat-003-v1': { kind: 'sail', hull: [0.6866853237, 0.5028864741, 0.5775804519], seats: 3, no: '03', finish: 'carrier' },
  'v96-sailboat-002-v1': { kind: 'sail', hull: [0.5457244515, 0.6172065735, 0.3967552185], seats: 2, no: '02', finish: 'reinforced' },
};

const rgba = c => [...c, 1];
const toSrgb = x => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
const css = c => `rgb(${c.join(',')})`;
const vadd = (a, b) => a.map((v, i) => v + b[i]);
const vsub = (a, b) => a.map((v, i) => v - b[i]);
const midpoint = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

function addTriangle(g, a, b, c, both = false) {
  const normal = unit(cross(vsub(b, a), vsub(c, a)));
  const push = (p, n) => {
    g.positions.push(...p); g.normals.push(...n); g.uvs.push(p[0] * 2.5, p[2] * 2.5);
  };
  push(a, normal); push(b, normal); push(c, normal);
  if (both) { push(c, normal.map(v => -v)); push(b, normal.map(v => -v)); push(a, normal.map(v => -v)); }
  const base = g.positions.length / 3 - (both ? 6 : 3);
  g.indices.push(base, base + 1, base + 2);
  if (both) g.indices.push(base + 3, base + 4, base + 5);
}

function mesh(material, build) {
  const g = { material, positions: [], normals: [], uvs: [], indices: [] };
  build(g);
  if (!g.positions.length) return null;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < g.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], g.positions[i + k]); max[k] = Math.max(max[k], g.positions[i + k]);
  }
  g.box = { min, max }; allParts().push(g); return g;
}

function face(g, a, b, c, d, both = true) {
  addTriangle(g, a, b, c, both); addTriangle(g, a, c, d, both);
}

function b(mat, x, y, z, w, h, d, r = 0.012, res = 0.25) {
  if (mat === M.brass || (w < 0.18 && h < 0.15 && d < 0.18) || h < 0.018 || (w > 0.40 && h <= 0.065 && d < 0.17)) {
    return box(mat, x, y, z, w, h, d, { uv: 0.8 });
  }
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.8 });
}
function c(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
  const sides = radius < 0.013 ? Math.min(seg, 4) : radius <= 0.021 && length <= 0.06 ? Math.min(seg, 6) : seg;
  return cylinder(mat, x, y, z, radius, length, { axis, seg: sides, res: Math.max(length, 0.04), bevel: Math.min(radius * 0.22, length * 0.10) });
}
function link(mat, a, z, radius = 0.012, seg = 8) {
  const v = vsub(z, a), length = Math.hypot(...v);
  if (length < 0.001) return null;
  const p = c(mat, 0, 0, 0, radius, length, 'y', seg);
  return transform(p, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: midpoint(a, z),
  });
}
function ribbon(mat, a, z, width = 0.008) {
  const direction = unit(vsub(z, a));
  let side = cross(direction, [0, 0, 1]);
  if (Math.hypot(...side) < 0.02) side = cross(direction, [0, 1, 0]);
  side = unit(side).map(v => v * width * 0.5);
  mesh(mat, g => face(g, vadd(a, side), vsub(a, side), vsub(z, side), vadd(z, side), true));
}

function loop(mat, cx, cy, cz, radius, tube, axis = 'y', steps = 10, sides = 4) {
  const P = [], N = [], U = [], I = [];
  const point = (i, j) => {
    const a = i / steps * Math.PI * 2, q = j / sides * Math.PI * 2;
    const r = radius + tube * Math.cos(q), v = tube * Math.sin(q);
    if (axis === 'y') return [cx + r * Math.cos(a), cy + v, cz + r * Math.sin(a)];
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), cz + v];
  };
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= sides; j++) {
    const p = point(i, j), a = i / steps * Math.PI * 2, q = j / sides * Math.PI * 2;
    P.push(...p);
    N.push(axis === 'y' ? Math.cos(q) * Math.cos(a) : Math.cos(q) * Math.cos(a),
      axis === 'y' ? Math.sin(q) : Math.cos(q) * Math.sin(a), axis === 'y' ? Math.cos(q) * Math.sin(a) : Math.sin(q));
    U.push(i / steps, j / sides);
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, d = a + sides + 1;
    I.push(a, d, d + 1, a, d + 1, a + 1);
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I };
  part.box = { min: [cx - radius - tube, cy - tube, cz - radius - tube], max: [cx + radius + tube, cy + tube, cz + radius + tube] };
  if (axis === 'z') { part.box.min[2] = cz - tube; part.box.max[2] = cz + tube; }
  allParts().push(part); return part;
}

const CELLS = {
  name: [0, 0, 270, 128], number: [270, 0, 112, 128], wave: [0, 128, 270, 128], caution: [270, 128, 242, 128],
};
function atlas(no, kind) {
  const paper = '#f0e7d4', dark = '#36454b', teal = '#548c91', gold = '#c5a46a';
  const title = kind === 'sail' ? '돛단배' : '노 젓는 배';
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${paper}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <rect x="5" y="5" width="260" height="118" rx="16" fill="#fff9ec" stroke="${teal}" stroke-width="6"/>
      <path d="M20 100Q45 88 70 100T120 100T170 100T220 100T260 100" fill="none" stroke="${teal}" stroke-width="4"/>
      <text x="135" y="49" text-anchor="middle" font-size="31" font-weight="bold" fill="${dark}">${title}</text>
      <text x="135" y="80" text-anchor="middle" font-size="20" fill="${dark}">안전하게 타요</text>
      <rect x="275" y="5" width="102" height="118" rx="15" fill="${teal}" stroke="#fff9ec" stroke-width="5"/>
      <text x="326" y="77" text-anchor="middle" font-size="53" font-weight="bold" fill="#fff9ec">${no}</text>
      <rect x="8" y="136" width="258" height="112" rx="16" fill="#fff9ec" stroke="${gold}" stroke-width="5"/>
      <path d="M24 181h42l14-19 14 38 16-25h42" fill="none" stroke="${teal}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="168" y="180" text-anchor="middle" font-size="21" font-weight="bold" fill="${dark}">구명조끼</text>
      <text x="168" y="211" text-anchor="middle" font-size="18" fill="${dark}">꼭 착용해요</text>
      <rect x="275" y="136" width="230" height="112" rx="15" fill="#f5d894" stroke="${gold}" stroke-width="5"/>
      <path d="M290 224l36-74 36 74z" fill="#fff9ec" stroke="${dark}" stroke-width="5"/>
      <path d="M326 173v25" stroke="${dark}" stroke-width="6"/><circle cx="326" cy="209" r="4" fill="${dark}"/>
      <text x="420" y="184" text-anchor="middle" font-size="20" font-weight="bold" fill="${dark}">천천히</text>
      <text x="420" y="214" text-anchor="middle" font-size="18" fill="${dark}">조심조심</text>
    </g></svg>`, 512, 256);
}
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [cx, cy, cw, ch] = CELLS[key];
  p.uvs = p.uvs.map((n, i) => i % 2 ? (cy + 3 + n * (ch - 6)) / 256 : (cx + 3 + n * (cw - 6)) / 512);
  return p;
}

function hullStations(d, beam) {
  return [
    [-0.50, 0.14, 0.035, 0.34, 0.000], [-0.39, 0.56, 0.25, 0.45, 0.035],
    [-0.21, 0.87, 0.48, 0.51, 0.045], [0.00, 1.00, 0.58, 0.54, 0.050],
    [0.21, 0.94, 0.53, 0.51, 0.045], [0.39, 0.62, 0.28, 0.45, 0.035], [0.50, 0.13, 0.025, 0.34, 0.000],
  ].map(([t, top, bottom, ytop, ybottom]) => ({ z: t * d, top: Math.max(0.025, top * beam), bottom: Math.max(0.012, bottom * beam), ytop, ybottom }));
}

function makeHull(row, beam) {
  const s = hullStations(row.d, beam), floorY = 0.215;
  mesh(M.hull, g => {
    for (const side of [-1, 1]) for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], q = s[i + 1];
      const A = [side * a.bottom, a.ybottom, a.z], B = [side * a.top, a.ytop, a.z];
      const C = [side * q.top, q.ytop, q.z], D = [side * q.bottom, q.ybottom, q.z];
      if (side > 0) face(g, A, B, C, D, false);
      else face(g, A, D, C, B, false);
    }
    // Closed pointed bow and stern; the slightly raised ends remain the same canoe profile.
    for (const k of [0, s.length - 1]) {
      const a = s[k];
      addTriangle(g, [-a.top, a.ytop, a.z], [a.top, a.ytop, a.z], [0, a.ybottom, a.z], true);
    }
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], q = s[i + 1];
      face(g, [-a.bottom, a.ybottom, a.z], [a.bottom, a.ybottom, a.z], [q.bottom, q.ybottom, q.z], [-q.bottom, q.ybottom, q.z]);
    }
  });
  mesh(M.inside, g => {
    for (const side of [-1, 1]) for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], q = s[i + 1], ah = Math.max(0.018, a.top - 0.045), qh = Math.max(0.018, q.top - 0.045);
      const af = Math.min(ah * 0.60, beam * 0.48), qf = Math.min(qh * 0.60, beam * 0.48);
      const A = [side * af, floorY, a.z], B = [side * ah, a.ytop - 0.035, a.z];
      const C = [side * qh, q.ytop - 0.035, q.z], D = [side * qf, floorY, q.z];
      if (side > 0) face(g, A, D, C, B, false);
      else face(g, A, B, C, D, false);
    }
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i], q = s[i + 1], ah = Math.min(Math.max(0.018, a.top - 0.045) * 0.60, beam * 0.48), qh = Math.min(Math.max(0.018, q.top - 0.045) * 0.60, beam * 0.48);
      face(g, [-ah, floorY, a.z], [-qh, floorY, q.z], [qh, floorY, q.z], [ah, floorY, a.z], false);
    }
  });
  b(M.hull, 0, 0.030, 0, beam * 0.29, 0.060, row.d * 0.70, 0.022, 0.42);
  // Rounded cap rails make the open ivory cockpit read clearly at both viewpoints.
  for (const side of [-1, 1]) for (let i = 0; i < s.length - 1; i++) {
    const a = s[i], q = s[i + 1], x = side * (a.top + q.top) * 0.5 - side * 0.020;
    b(M.hull, x, (a.ytop + q.ytop) * 0.5 + 0.014, (a.z + q.z) * 0.5, 0.040, 0.030, q.z - a.z, 0.012, 0.30);
  }
  // Interior floor ribs and the short longitudinal floor seams are warm ivory, not wood.
  for (const z of [-0.28, 0, 0.28]) {
    const zz = z * row.d;
    b(M.inside, 0, floorY + 0.008, zz, beam * 0.63, 0.014, 0.012, 0.005, 0.16);
  }
  return { beam, stations: s, floorY };
}

function seat(beam, z, variantIndex = 0) {
  const width = beam * 1.42, y = 0.385;
  // A softly bevelled one-piece thwart keeps the original simple timber profile light and sturdy.
  b(M.wood, 0, y, z, width, 0.060, 0.142, 0.024, 1.5);
  for (const side of [-1, 1]) {
    b(M.wood, side * width * 0.34, y - 0.070, z, 0.064, 0.112, 0.102, 0.012, 0.18);
    c(M.brass, side * width * 0.39, y + 0.031, z, 0.012, 0.006, 'y', 8);
  }
  if (variantIndex % 2 === 1) box(M.wood, 0, y - 0.105, z, width * 0.66, 0.034, 0.10, { uv: 0.8 });
}

function namePlate(row, beam, kind) {
  const x = beam - 0.018, z = -row.d * 0.13, y = 0.335;
  b(M.steel, x, y, z, 0.024, 0.103, 0.296, 0.012, 0.12);
  stamp('name', beam + 0.001, y, z, 0.265, 0.078, '+x');
  for (const dz of [-0.11, 0.11]) c(M.brass, beam - 0.003, y + 0.034, z + dz, 0.010, 0.010, 'x', 8);
  stamp('number', 0, 0.315, row.d * 0.405, 0.14, 0.09, '+z');
  // The label reads on the bow and starboard side, with a mirrored safety mark aft.
  stamp('wave', 0, 0.292, -row.d * 0.405, 0.20, 0.08, '-z');
}

function smallFittings(row, beam, seats, finish, kind) {
  // Short cleats, visible screw heads, and low fenders preserve the open, light hull silhouette.
  for (const side of [-1, 1]) {
    const x = side * (beam * 0.88);
    for (const z of [-row.d * 0.30, row.d * 0.30]) {
      b(M.wood, x, 0.455, z, 0.080, 0.036, 0.115, 0.012, 0.12);
      c(M.brass, x, 0.478, z, 0.010, 0.008, 'y', 8);
    }
    b(M.rubber, side * (beam - 0.02), 0.27, -row.d * 0.25, 0.035, 0.065, 0.18, 0.015, 0.10);
  }
  for (const z of seats) for (const x of [-beam * 0.47, beam * 0.47]) {
    c(M.steel, x, 0.420, z, 0.009, 0.007, 'y', 8);
  }
  // A child-sized safety ring and its short retaining strap sit low in the cockpit.
  loop(M.safety, -beam * 0.28, 0.287, -row.d * 0.30, 0.070, 0.017, 'y', 10, 4);
  b(M.inside, -beam * 0.28, 0.313, -row.d * 0.30, 0.026, 0.018, 0.15, 0.008, 0.12);
  if (finish === 'carrier') {
    // Compact, lashed float-kit box is below the thwarts, not a new deck or silhouette.
    b(M.inside, beam * 0.27, 0.285, row.d * 0.08, beam * 0.42, 0.095, 0.23, 0.022, 0.18);
    b(M.wood, beam * 0.27, 0.337, row.d * 0.08, beam * 0.43, 0.018, 0.24, 0.008, 0.18);
    for (const dx of [-beam * 0.14, beam * 0.14]) b(M.brass, beam * 0.27 + dx, 0.348, row.d * 0.08, 0.012, 0.010, 0.21, 0.004, 0.10);
  }
  if (finish === 'reinforced') {
    for (const side of [-1, 1]) {
      box(M.wood, side * beam * 0.48, 0.255, 0, 0.045, 0.042, row.d * 0.53, { uv: 0.8 });
      for (const z of [-row.d * 0.23, row.d * 0.23]) {
        b(M.brass, side * beam * 0.48, 0.292, z, 0.062, 0.018, 0.075, 0.008, 0.12);
        c(M.steel, side * beam * 0.48, 0.304, z, 0.009, 0.006, 'y', 8);
      }
    }
  }
  namePlate(row, beam, kind);
}

function rowingOars(row, beam) {
  const bladeX = row.w * 0.5 - 0.070, pivot = beam * 0.80, pivotY = 0.485, bladeY = 0.205;
  for (const side of [-1, 1]) {
    const oarZ = -row.d * 0.105;
    // Oars pivot on the original crosswise station and fan outward in a shallow rowing angle.
    link(M.wood, [side * pivot, pivotY, oarZ], [side * (bladeX - 0.085), bladeY, oarZ - row.d * 0.085], 0.022, 8);
    b(M.wood, side * bladeX, bladeY, oarZ - row.d * 0.085, 0.14, 0.038, 0.245, 0.032, 0.18);
    c(M.steel, side * (bladeX - 0.10), bladeY, oarZ - row.d * 0.085, 0.027, 0.035, 'x', 8);
    // Raised metal rowlock eye preserves the source's small high point above the gunwale.
    const lockX = side * beam * 0.79;
    b(M.steel, lockX, 0.555, oarZ, 0.065, 0.026, 0.087, 0.010, 0.11);
    c(M.steel, lockX, row.h - 0.016, oarZ, 0.016, 0.032, 'y', 8);
    loop(M.brass, lockX, 0.500, oarZ, 0.033, 0.008, 'x', 10, 4);
    b(M.brass, side * (bladeX - 0.20), bladeY + 0.021, oarZ - row.d * 0.085, 0.022, 0.006, 0.105, 0.003, 0.08);
  }
}

function ropeCoil(beam, z, y = 0.265) {
  for (const r of [0.054, 0.036]) loop(M.wood, beam * 0.26, y, z, r, 0.009, 'y', 10, 4);
  link(M.brass, [beam * 0.26 - 0.08, y + 0.02, z], [beam * 0.26 + 0.08, y + 0.02, z], 0.008, 6);
}

function sailPanels(row, config, mastZ, top) {
  const edge = row.w * 0.5, low = 0.69, z = mastZ + 0.035;
  // One large warm-ivory mainsail and the original colored panel, both double-sided for front/back viewing.
  mesh(M.sail, g => {
    const a = [0, top, mastZ], b1 = [-edge, low, z + 0.08], c1 = [0, low, z + 0.025];
    const belly = [-edge * 0.52, (top + low) * 0.51, z + 0.12];
    addTriangle(g, a, belly, b1, true); addTriangle(g, belly, c1, b1, true); addTriangle(g, a, c1, belly, true);
  });
  mesh(M.hull, g => {
    const a = [0, top - 0.02, mastZ - 0.025], b1 = [edge, low, z - 0.035], c1 = [0, low, z + 0.018];
    const belly = [edge * 0.53, (top + low) * 0.50, z - 0.075];
    addTriangle(g, a, b1, belly, true); addTriangle(g, belly, b1, c1, true); addTriangle(g, a, belly, c1, true);
  });
  // Fine stitched seams and batten lines sit within the existing sail colors.
  for (const side of [-1, 1]) {
    const endX = side * edge * 0.90;
    ribbon(M.steel, [0, top - 0.10, mastZ + 0.02], [endX * 0.50, (top + low) * 0.50, z + side * 0.02], 0.007);
    ribbon(M.steel, [endX * 0.50, (top + low) * 0.50, z + side * 0.02], [endX, low + 0.02, z + side * 0.02], 0.007);
  }
  for (const y of [top * 0.73, top * 0.49]) {
    const frac = (top - y) / (top - low);
    const reach = edge * frac * 0.82;
    ribbon(M.steel, [-reach, y, z + 0.11], [reach, y, z - 0.07], 0.006);
  }
}

function sailRig(row, beam, finish) {
  const mastZ = -row.d * 0.045, mastBase = 0.47, mastTop = row.h;
  const sailTop = row.h - 0.18;
  c(M.steel, 0, (mastBase + mastTop) / 2, mastZ, 0.024, mastTop - mastBase, 'y', 12);
  c(M.brass, 0, mastBase + 0.045, mastZ, 0.050, 0.055, 'y', 10);
  c(M.brass, 0, mastTop - 0.045, mastZ, 0.034, 0.060, 'y', 10);
  sailPanels(row, { finish }, mastZ, sailTop);
  const boomY = 0.72, boomZ = mastZ + 0.075;
  b(M.wood, 0, boomY, boomZ, beam * 1.72, 0.047, 0.070, 0.020, 0.18);
  // A second short yard is the original small upper sail support, not an added mast or deck.
  b(M.wood, 0, sailTop * 0.72, mastZ + 0.02, beam * 1.12, 0.030, 0.044, 0.012, 0.18);
  for (const side of [-1, 1]) {
    ribbon(M.steel, [0, mastTop - 0.025, mastZ], [side * beam * 0.93, 0.47, -row.d * 0.19], 0.012);
    ribbon(M.steel, [0, mastTop - 0.025, mastZ], [side * beam * 0.92, 0.47, row.d * 0.24], 0.012);
    ribbon(M.steel, [side * beam * 0.79, 0.52, mastZ + 0.04], [side * beam * 0.79, 0.69, mastZ + 0.04], 0.015);
    b(M.steel, side * beam * 0.88, 0.475, -row.d * 0.20, 0.056, 0.032, 0.10, 0.010, 0.12);
    c(M.brass, side * beam * 0.88, 0.494, -row.d * 0.20, 0.010, 0.006, 'y', 8);
  }
  // Soft backstay loop, small cleat and rudder head at the stern keep the sailing hardware legible.
  link(M.wood, [0, 0.47, -row.d * 0.39], [0, 0.37, -row.d * 0.40], 0.018, 8);
  b(M.wood, 0, 0.32, -row.d * 0.405, 0.095, 0.035, 0.17, 0.014, 0.14);
  b(M.hull, 0, 0.15, -row.d * 0.39, 0.10, 0.26, 0.055, 0.014, 0.12);
  if (finish === 'carrier') {
    b(M.wood, beam * 0.22, 0.292, row.d * 0.12, beam * 0.45, 0.078, 0.20, 0.018, 0.16);
    b(M.brass, beam * 0.22, 0.335, row.d * 0.12, beam * 0.43, 0.013, 0.205, 0.005, 0.16);
  }
  if (finish === 'reinforced') {
    for (const side of [-1, 1]) {
      link(M.wood, [side * beam * 0.38, 0.28, -row.d * 0.25], [side * beam * 0.38, 0.46, row.d * 0.25], 0.014, 8);
      b(M.brass, side * beam * 0.38, 0.47, 0, 0.054, 0.020, 0.08, 0.008, 0.12);
    }
  }
}

function decorateSailboat(row, beam, seats, finish) {
  for (const side of [-1, 1]) {
    b(M.wood, side * beam * 0.82, 0.462, -row.d * 0.31, 0.075, 0.034, 0.13, 0.010, 0.12);
    c(M.brass, side * beam * 0.82, 0.484, -row.d * 0.31, 0.010, 0.006, 'y', 8);
  }
  loop(M.safety, beam * 0.28, 0.31, -row.d * 0.29, 0.064, 0.016, 'y', 10, 4);
  ropeCoil(beam, -row.d * 0.30, 0.25);
  for (const side of [-1, 1]) {
    // Small hull-side rub pads, bolted in pairs and kept in the source's subdued hardware palette.
    b(M.rubber, side * (beam - 0.012), 0.29, row.d * 0.18, 0.026, 0.058, 0.16, 0.012, 0.10);
    for (const z of [-row.d * 0.30, row.d * 0.26]) c(M.steel, side * beam * 0.93, 0.30, z, 0.008, 0.006, 'x', 8);
  }
  namePlate(row, beam, 'sail');
  // A small hull-side life-ring label and bow number are clear from either camera orbit.
  stamp('caution', 0, 0.315, row.d * 0.41, 0.18, 0.085, '+z');
}

function seatLayout(row, count, beam) {
  const seats = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : -0.29 + i * (0.58 / (count - 1));
    const z = t * row.d;
    seats.push(z); seat(beam, z, i);
  }
  return seats;
}

async function materialsAndTextures(row, config) {
  const hullRgb = config.hull.map(toSrgb), ivoryRgb = IVORY.map(toSrgb), oakRgb = OAK.map(toSrgb), steelRgb = RIGGING.map(toSrgb);
  return {
    materials: [
      { name: 'Original variant hull enamel', color: rgba(config.hull), texture: 0 },
      { name: 'Warm ivory inner hull', color: rgba(IVORY), texture: 0 },
      { name: 'Original warm tan oak fittings', texture: 1 },
      { name: 'Blue-grey rigging metal', color: rgba(RIGGING), texture: 2 },
      { name: 'Korean safety and boat labels', texture: 3 },
      { name: 'Navy rubber bumpers', color: rgba(P.navy.map(v => v / 255)) },
      { name: 'Safety ring coral', color: rgba(P.clay.map(v => v / 255)) },
      { name: 'Warm brass fasteners', color: rgba(P.brass.map(v => v / 255)) },
      { name: 'Warm ivory woven sailcloth', color: rgba(IVORY), texture: 4 },
    ],
    textures: [
      await paintTexture([255, 255, 255], { seed: 171, size: 128, chips: 1, under: [255, 255, 255] }),
      await woodTexture({ base: oakRgb, grain: WOODS.oak.grain }, { seed: 171, size: 128, marks: true }),
      await metalTexture([255, 255, 255], { seed: 171, size: 128 }),
      await atlas(config.no, config.kind),
      await fabricTexture([255, 255, 255], { seed: 174, size: 128 }),
    ],
  };
}

export default async function make(row) {
  const config = VARIANTS[row.short];
  if (!config) throw new Error(`Not part of aquatic props bundle prp171: ${row.short}`);
  const beam = config.kind === 'row' ? row.w * 0.225 : Math.min(row.w * 0.38, 0.43);
  makeHull(row, beam);
  const seats = seatLayout(row, config.seats, beam);
  smallFittings(row, beam, seats, config.finish, config.kind);
  if (config.kind === 'row') {
    rowingOars(row, beam);
    if (config.finish === 'carrier') ropeCoil(beam, row.d * 0.22, 0.265);
  } else {
    sailRig(row, beam, config.finish);
    decorateSailboat(row, beam, seats, config.finish);
  }
  return materialsAndTextures(row, config);
}
