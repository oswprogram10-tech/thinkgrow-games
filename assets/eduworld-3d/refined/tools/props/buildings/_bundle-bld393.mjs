import { box, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { NAME_RECTS, nameTexture } from './_bundle-bld393-art.mjs';

const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const SOFT = { seg: 1, res: 8 };

function materialsFor(name, palette) {
  const materials = [], M = {};
  for (const [key, color] of Object.entries(palette)) M[key] = materials.push({ name: key, color: rgba(color) }) - 1;
  M.name = materials.push({ name: `${name} Korean landmark plaque`, color: [1, 1, 1, 1], texture: 0 }) - 1;
  return materials;
}

function geometry() {
  const byMaterial = new Map();
  return {
    face(material, vertices, desired) {
      let a = vertices[0], b = vertices[1], c = vertices[2];
      let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
        (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      let len = Math.hypot(...n) || 1;
      n = n.map((v) => v / len);
      if (desired && n.reduce((sum, v, i) => sum + v * desired[i], 0) < 0) {
        vertices = [...vertices].reverse(); n = n.map((v) => -v);
      }
      if (desired) { const d = Math.hypot(...desired) || 1; n = desired.map((v) => v / d); }
      let q = byMaterial.get(material);
      if (!q) byMaterial.set(material, q = { positions: [], normals: [], uvs: [], indices: [] });
      const base = q.positions.length / 3;
      for (const p of vertices) { q.positions.push(...p); q.normals.push(...n); q.uvs.push(p[0], p[1]); }
      for (let i = 1; i < vertices.length - 1; i++) q.indices.push(base, base + i, base + i + 1);
    },
    flush() {
      for (const [material, q] of byMaterial) {
        const xs = [], ys = [], zs = [];
        for (let i = 0; i < q.positions.length; i += 3) { xs.push(q.positions[i]); ys.push(q.positions[i + 1]); zs.push(q.positions[i + 2]); }
        allParts().push({ material, ...q, box: { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] } });
      }
    },
  };
}

function polyPanel(G, mat, points, normal) { G.face(mat, points, normal); }

function dome(G, mat, cx, cz, profile, segments = 24) {
  for (let j = 0; j < profile.length - 1; j++) {
    const [y0, r0] = profile[j], [y1, r1] = profile[j + 1];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2, b = ((i + 1) / segments) * Math.PI * 2;
      const p = (r, y, t) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)];
      const mid = (a + b) / 2, slope = (r0 - r1) / Math.max(0.001, y1 - y0);
      const normal = [Math.cos(mid), slope, Math.sin(mid)];
      polyPanel(G, mat, [p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a)], normal);
    }
  }
}

function archBand(G, mat, x, spring, z, halfW, rise, depth, yaw = 0, cuts = 5) {
  const yawR = yaw * Math.PI / 180, c = Math.cos(yawR), s = Math.sin(yawR);
  const place = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
  const outer = halfW + 0.14, front = depth / 2, back = -front;
  for (let i = 0; i < cuts; i++) {
    const a = Math.PI * i / cuts, b = Math.PI * (i + 1) / cuts;
    const point = (r, t, dz) => place(r * Math.cos(t), spring + rise * Math.sin(t), dz);
    const mid = (a + b) / 2;
    const radial = [Math.cos(mid) * c, 0, -Math.cos(mid) * s];
    const frontN = [s, 0, c], backN = [-s, 0, -c];
    const outerN = [Math.cos(mid) * c, Math.sin(mid), -Math.cos(mid) * s];
    const innerN = outerN.map((v) => -v);
    polyPanel(G, mat, [point(outer, a, front), point(outer, b, front), point(halfW, b, front), point(halfW, a, front)], frontN);
    polyPanel(G, mat, [point(halfW, a, back), point(halfW, b, back), point(outer, b, back), point(outer, a, back)], backN);
    polyPanel(G, mat, [point(outer, a, back), point(outer, b, back), point(outer, b, front), point(outer, a, front)], outerN);
    polyPanel(G, mat, [point(halfW, b, back), point(halfW, a, back), point(halfW, a, front), point(halfW, b, front)], innerN);
    if (i === 0) polyPanel(G, mat, [point(halfW, 0, back), point(outer, 0, back), point(outer, 0, front), point(halfW, 0, front)], [-c, 0, s]);
    if (i === cuts - 1) polyPanel(G, mat, [point(outer, Math.PI, back), point(halfW, Math.PI, back), point(halfW, Math.PI, front), point(outer, Math.PI, front)], [c, 0, -s]);
    void radial;
  }
}

function ovalBand(G, mat, rx, rz, thick, y0, y1, segments = 36) {
  for (let i = 0; i < segments; i++) {
    const a = 2 * Math.PI * i / segments, b = 2 * Math.PI * (i + 1) / segments;
    const pt = (xR, zR, y, t) => [xR * Math.cos(t), y, zR * Math.sin(t)];
    const nx = Math.cos((a + b) / 2) / rx, nz = Math.sin((a + b) / 2) / rz, nl = Math.hypot(nx, nz);
    const out = [nx / nl, 0, nz / nl], inn = out.map((v) => -v);
    const ox = rx, oz = rz, ix = rx - thick, iz = rz - thick;
    polyPanel(G, mat, [pt(ox, oz, y0, a), pt(ox, oz, y0, b), pt(ox, oz, y1, b), pt(ox, oz, y1, a)], out);
    polyPanel(G, mat, [pt(ix, iz, y0, b), pt(ix, iz, y0, a), pt(ix, iz, y1, a), pt(ix, iz, y1, b)], inn);
    polyPanel(G, mat, [pt(ox, oz, y1, a), pt(ox, oz, y1, b), pt(ix, iz, y1, b), pt(ix, iz, y1, a)], [0, 1, 0]);
    polyPanel(G, mat, [pt(ix, iz, y0, a), pt(ix, iz, y0, b), pt(ox, oz, y0, b), pt(ox, oz, y0, a)], [0, -1, 0]);
  }
}

function nameDecal(mat, kind, x, y, z, w, h) {
  const p = decal(mat, x, y, z, w, h, '+z'), [u, v, rw, rh] = NAME_RECTS[kind], tw = 256, th = 160;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function namePlaque(m, mat, kind, x, y, z, w, h, facing = '+z') {
  if (facing === '+z') {
    box(m.stone, x, y, z - 0.035, w + 0.10, h + 0.09, 0.10);
    nameDecal(mat, kind, x, y, z + 0.022, w, h);
  } else {
    box(m.stone, x + 0.035, y, z, 0.10, h + 0.09, w + 0.10);
    nameDecal(mat, kind, x - 0.022, y, z, w, h);
  }
}

function entranceDoor(m, row, options = {}) {
  const { w = 1.25, h = 2.15, wallZ = row.entrance.z, color = m.door, frame = m.trim } = options;
  const { x, z } = row.entrance;
  box(color, x, 0.24 + h / 2, z - 0.035, w, h, 0.07);
  for (const s of [-1, 1]) box(frame, x + s * (w / 2 + 0.085), 0.24 + h / 2, wallZ - 0.01, 0.13, h + 0.14, 0.16);
  box(frame, x, 0.24 + h + 0.055, wallZ - 0.01, w + 0.30, 0.13, 0.16);
  box(m.brass, x + w * 0.27, 1.15, z + 0.012, 0.045, 0.25, 0.035);
  box(m.brass, x + w * 0.27, 1.26, z + 0.032, 0.12, 0.035, 0.035);
  box(m.stone, x, 0.075, z - 0.19, w + 0.36, 0.15, 0.42);
  box(m.trim, x, 0.16, z - 0.40, w + 0.48, 0.09, 0.34);
  box(m.dark, x, 0.213, z - 0.41, w * 0.72, 0.018, 0.20);
  // Paired warm lanterns touch the entry surround.
  for (const s of [-1, 1]) {
    box(m.dark, x + s * (w / 2 + 0.28), 2.17, wallZ + 0.055, 0.13, 0.22, 0.16);
    box(m.lamp, x + s * (w / 2 + 0.28), 2.17, wallZ + 0.145, 0.09, 0.13, 0.025);
  }
}

function minaret(m, x, z, top, palette = 'stone') {
  const base = 0.18, balcony1 = top * 0.46, balcony2 = top * 0.79, shaftBottom = top * 0.12;
  cylinder(m.stone, x, base + 0.20, z, 0.43, 0.40, { seg: 10, res: 0.4 });
  cylinder(m.trim, x, base + 0.43, z, 0.31, 0.11, { seg: 10, res: 0.2 });
  cylinder(m[palette], x, (shaftBottom + balcony1) / 2, z, 0.245, balcony1 - shaftBottom, { seg: 10, res: 0.8 });
  cylinder(m.trim, x, balcony1, z, 0.37, 0.12, { seg: 10, res: 0.2 });
  cylinder(m[palette], x, (balcony1 + balcony2) / 2, z, 0.18, balcony2 - balcony1, { seg: 10, res: 0.7 });
  cylinder(m.trim, x, balcony2, z, 0.29, 0.10, { seg: 10, res: 0.2 });
  cylinder(m[palette], x, (balcony2 + top * 0.92) / 2, z, 0.12, top * 0.92 - balcony2, { seg: 8, res: 0.5 });
  cylinder(m.brass, x, top - 0.04, z, 0.10, 0.08, { seg: 8, res: 0.2 });
  cylinder(m.brass, x, top - 0.025, z, 0.025, 0.05, { seg: 6, res: 0.2 });
}

function groundPlate(mat, row) {
  box(mat, 0, 0.075, 0, row.w, 0.15, row.d);
}

function octagonalMass(G, mat, cx, bottom, cz, w, d, cut, top) {
  const x = w / 2, z = d / 2;
  const p = [[-x + cut, -z], [x - cut, -z], [x, -z + cut], [x, z - cut],
    [x - cut, z], [-x + cut, z], [-x, z - cut], [-x, -z + cut]];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const nx = (a[1] + b[1]) / 2, nz = (a[0] + b[0]) / 2, l = Math.hypot(nx, nz) || 1;
    G.face(mat, [[cx + a[0], bottom, cz + a[1]], [cx + b[0], bottom, cz + b[1]],
      [cx + b[0], top, cz + b[1]], [cx + a[0], top, cz + a[1]]], [nx / l, 0, nz / l]);
  }
  G.face(mat, p.map(([a, b]) => [cx + a, top, cz + b]), [0, 1, 0]);
  G.face(mat, [...p].reverse().map(([a, b]) => [cx + a, bottom, cz + b]), [0, -1, 0]);
}

function archPanel(G, mat, x, bottom, z, halfW, spring, rise, yaw = 0, offset = 0.025, cuts = 10) {
  const r = yaw * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const place = (lx, y) => [x + lx * c + offset * s, y, z - lx * s + offset * c];
  const pts = [place(-halfW, bottom), place(halfW, bottom), place(halfW, spring)];
  for (let i = 0; i <= cuts; i++) {
    const a = Math.PI * i / cuts;
    pts.push(place(halfW * Math.cos(a), spring + rise * Math.sin(a)));
  }
  pts.push(place(-halfW, spring));
  polyPanel(G, mat, pts, [s, 0, c]);
}

function ovalDisk(G, mat, rx, rz, y0, y1, segments = 32) {
  const ring = (y) => Array.from({ length: segments }, (_, i) => {
    const a = 2 * Math.PI * i / segments;
    return [rx * Math.cos(a), y, rz * Math.sin(a)];
  });
  const top = ring(y1), bottom = ring(y0);
  G.face(mat, top, [0, 1, 0]);
  G.face(mat, [...bottom].reverse(), [0, -1, 0]);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    G.face(mat, [bottom[i], bottom[j], top[j], top[i]], [Math.cos((i + 0.5) * 2 * Math.PI / segments), 0, Math.sin((i + 0.5) * 2 * Math.PI / segments)]);
  }
}

function plant(m, x, z, scale = 1) {
  cylinder(m.clay, x, 0.18 * scale, z, 0.22 * scale, 0.36 * scale, { seg: 9, res: 0.2 });
  cylinder(m.brass, x, 0.37 * scale, z, 0.235 * scale, 0.05 * scale, { seg: 9, res: 0.2 });
  cylinder(m.leaf, x, 0.62 * scale, z, 0.16 * scale, 0.45 * scale, { seg: 8, res: 0.25 });
  for (const [dx, dz, dy] of [[0.17, 0, 0.66], [-0.12, 0.10, 0.72], [-0.10, -0.12, 0.59]])
    box(m.leaf, x + dx * scale, dy * scale, z + dz * scale, 0.21 * scale, 0.17 * scale, 0.18 * scale);
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.dark, x + s * 0.48, 0.25, z, 0.07, 0.46, 0.26);
    box(m.dark, x + s * 0.48, 0.51, z - 0.09, 0.06, 0.38, 0.06);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, 0.45, z - 0.09 + i * 0.085, 1.26, 0.055, 0.07);
  for (let i = 0; i < 2; i++) box(m.wood, x, 0.60 + i * 0.11, z - 0.10, 1.26, 0.07, 0.04);
}

function serviceDetails(m, row, core, backZ, sideX) {
  // Low rear-side condenser, wall brackets, fan grille, and a drain line.
  const ax = sideX, ay = 1.65, az = backZ - 0.12;
  box(m.steel, ax, ay, az, 0.88, 0.52, 0.32);
  cylinder(m.dark, ax - 0.22, ay, az - 0.17, 0.17, 0.035, { axis: 'z', seg: 10, res: 0.2 });
  cylinder(m.brass, ax - 0.22, ay, az - 0.195, 0.045, 0.02, { axis: 'z', seg: 8, res: 0.2 });
  for (let i = 0; i < 4; i++) box(m.dark, ax + 0.25, ay - 0.13 + i * 0.085, az - 0.17, 0.20, 0.018, 0.025);
  for (const s of [-1, 1]) box(m.dark, ax + s * 0.3, 1.34, az + 0.15, 0.05, 0.07, 0.40);
  cylinder(m.pipe, ax + 0.48, core * 0.38, backZ - 0.015, 0.035, core * 0.76, { seg: 8, res: 0.6 });
  for (const yy of [0.45, core * 0.35, core * 0.70]) box(m.trim, ax + 0.48, yy, backZ + 0.02, 0.10, 0.035, 0.06);
  // A small route/address plate and a lidded visitor bin live beside the approach.
  box(m.accent, -row.w * 0.34, 1.12, row.entrance.z - 0.30, 0.42, 0.70, 0.12);
  box(m.paper, -row.w * 0.34, 1.12, row.entrance.z - 0.229, 0.34, 0.58, 0.012);
  box(m.clay, row.w * 0.34, 0.39, row.entrance.z - 0.85, 0.42, 0.74, 0.42);
  box(m.dark, row.w * 0.34, 0.78, row.entrance.z - 0.85, 0.46, 0.08, 0.45);
  box(m.paper, row.w * 0.34, 0.43, row.entrance.z - 0.625, 0.22, 0.22, 0.018);
}

async function taj(row) {
  const materials = materialsFor('Taj Mahal', {
    wall: [230, 216, 180], trim: [244, 232, 198], stone: [188, 155, 103], roof: [220, 216, 195],
    dome: [240, 226, 185], door: [40, 83, 76], brass: [185, 133, 48], dark: [49, 55, 48],
    lamp: [250, 220, 132], steel: [158, 178, 177], pipe: [105, 137, 121], accent: [45, 109, 96],
    paper: [240, 224, 184], clay: [167, 96, 68], leaf: [83, 132, 71], wood: [127, 87, 51],
  });
  // Stable named indexes keep material use explicit and easy to inspect.
  const M = {}; Object.keys({ wall: 1, trim: 1, stone: 1, roof: 1, dome: 1, door: 1, brass: 1, dark: 1, lamp: 1, steel: 1, pipe: 1, accent: 1, paper: 1, clay: 1, leaf: 1, wood: 1 }).forEach((k, i) => { M[k] = i; });
  const G = geometry(), front = row.entrance.z, cz = 1.18, bw = 5.55, bd = 5.37, back = front - bd;
  // The original shallow square marble platform stays as a thin plinth, not a new plaza.
  box(M.stone, 0, 0.09, 0, row.w, 0.18, row.d);
  box(M.trim, 0, 0.205, 0, row.w - 0.22, 0.05, row.d - 0.22);
  box(M.wall, 0, 2.53, cz, bw, 4.64, bd);
  box(M.stone, 0, 0.43, cz, bw + 0.18, 0.24, bd + 0.18);
  // Broad central onion dome and four smaller corner chhatris keep the original skyline.
  dome(G, M.dome, 0, cz - 0.10, [[4.82, 0.46], [5.12, 1.52], [5.75, 2.60], [6.73, 3.15], [7.45, 3.28], [8.16, 3.05], [8.82, 2.45], [9.38, 1.62], [9.83, 0.72], [10.00, 0.12]], 28);
  cylinder(M.trim, 0, 4.81, cz - 0.10, 0.58, 0.16, { seg: 16, res: 0.3 });
  cylinder(M.brass, 0, 10.07, cz - 0.10, 0.11, 0.12, { seg: 8, res: 0.2 });
  cylinder(M.brass, 0, 10.15, cz - 0.10, 0.04, 0.10, { seg: 6, res: 0.2 });
  for (const x of [-2.12, 2.12]) for (const z of [back + 0.48, front - 0.45]) {
    cylinder(M.wall, x, 5.48, z, 0.48, 1.18, { seg: 12, res: 0.4 });
    dome(G, M.dome, x, z, [[6.06, 0.42], [6.32, 0.36], [6.56, 0.27], [6.78, 0.15], [6.94, 0.025]], 16);
    cylinder(M.brass, x, 6.99, z, 0.055, 0.14, { seg: 8, res: 0.2 });
  }
  // Four tall, finely banded minarets remain outside the central mass.
  for (const x of [-5.82, 5.82]) for (const z of [-5.72, 5.72]) minaret(M, x, z, 9.35);
  // Framed side windows with inset jade panels, plus restrained marble pilasters.
  for (const s of [-1, 1]) {
    for (const yy of [1.35, 2.75, 4.02]) {
      box(M.accent, s * (bw / 2 + 0.045), yy, cz - 0.42, 0.035, 0.72, 0.64);
      box(M.trim, s * (bw / 2 + 0.08), yy, cz - 0.42, 0.045, 0.82, 0.76);
      box(M.dark, s * (bw / 2 + 0.11), yy, cz - 0.42, 0.025, 0.52, 0.43);
      box(M.brass, s * (bw / 2 + 0.135), yy, cz - 0.42, 0.012, 0.04, 0.43);
    }
    box(M.trim, s * (bw / 2 + 0.06), 2.64, cz, 0.12, 0.10, bd - 0.2);
  }
  entranceDoor(M, row, { w: 1.48, h: 2.35, wallZ: front, color: M.door });
  archBand(G, M.trim, 0, 2.56, front + 0.03, 0.78, 0.58, 0.22);
  box(M.accent, 0, 3.30, front + 0.09, 2.10, 0.36, 0.12);
  nameDecal(16, 'taj', 0, 3.30, front + 0.16, 1.95, 0.29);
  for (const s of [-1, 1]) for (const y of [1.55, 3.74]) {
    box(M.trim, s * 1.58, y, front + 0.06, 0.15, 0.62, 0.18);
    box(M.brass, s * 1.58, y, front + 0.16, 0.09, 0.42, 0.018);
  }
  plant(M, -3.55, front - 0.62, 0.85); plant(M, 3.55, front - 0.62, 0.85);
  bench(M, -3.65, front - 1.18);
  serviceDetails(M, row, 4.64, cz + 0.12, -bw / 2 - 0.42);
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

async function colosseum(row) {
  const materials = materialsFor('Colosseum', {
    wall: [210, 178, 123], trim: [222, 202, 162], stone: [166, 132, 91], roof: [186, 154, 107],
    dome: [236, 216, 175], door: [45, 76, 67], brass: [178, 132, 56], dark: [70, 64, 51],
    lamp: [250, 222, 143], steel: [142, 150, 136], pipe: [115, 125, 101], accent: [48, 105, 83],
    paper: [241, 228, 193], clay: [167, 92, 60], leaf: [91, 126, 66], wood: [137, 98, 57],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood'].forEach((k, i) => M[k] = i);
  const G = geometry(), rx = row.w / 2, rz = row.d / 2, n = 28, levels = [[0.12, 1.83], [2.02, 3.64], [3.83, 5.40]], springOffset = 0.54, openingW = 0.69;
  // Continuous curved arcade tiers: each bay is open all the way through to the arena.
  ovalBand(G, M.stone, rx, rz, 0.58, 0.00, 0.20, 32);
  for (const [lo, hi] of [[1.89, 2.08], [3.70, 3.89]]) ovalBand(G, M.trim, rx, rz, 0.46, lo, hi, 32);
  ovalBand(G, M.trim, rx, rz, 0.56, 5.80, row.h, 32);
  for (let level = 0; level < levels.length; level++) {
    const [base, top] = levels[level], spring = base + springOffset, rise = Math.min(0.63, top - spring - 0.14);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * 2 * Math.PI / n, archRx = rx - 0.48, archRz = rz - 0.48, px = archRx * Math.cos(a), pz = archRz * Math.sin(a);
      const nx = Math.cos(a) / rx, nz = Math.sin(a) / rz, nl = Math.hypot(nx, nz), outX = nx / nl, outZ = nz / nl;
      const yaw = Math.atan2(outX, outZ) * 180 / Math.PI;
      const pierColor = (i + level) % 5 === 0 ? M.stone : M.wall;
      const pierW = 0.32, pierDepth = 0.56;
      for (const side of [-1, 1]) {
        const dx = side * (openingW + 0.20) * Math.cos(yaw * Math.PI / 180);
        const dz = -side * (openingW + 0.20) * Math.sin(yaw * Math.PI / 180);
        const col = box(pierColor, px + dx, (base + spring) / 2, pz + dz, pierW, spring - base, pierDepth);
        transform(col, { rotY: yaw, about: [px + dx, (base + spring) / 2, pz + dz] });
      }
      archBand(G, (i + level) % 4 === 0 ? M.trim : M.wall, px, spring, pz, openingW, rise, pierDepth, yaw, 4);
      // Occasional projecting keystones mark the rhythm without filling any bay.
      if (i % 3 === 0) {
        const kx = px + outX * 0.18, kz = pz + outZ * 0.18;
        const keystone = box(M.trim, kx, spring + rise + 0.055, kz, 0.18, 0.22, 0.20);
        transform(keystone, { rotY: yaw, about: [kx, spring + rise + 0.055, kz] });
      }
    }
  }
  // Upper attic band with spaced pilasters and little recessed plaques above the third arcade.
  for (let i = 0; i < n; i += 2) {
    const a = i * 2 * Math.PI / n, x = (rx - 0.38) * Math.cos(a), z = (rz - 0.38) * Math.sin(a), nx = Math.cos(a), nz = Math.sin(a);
    const p = box(M.stone, x + nx * 0.12, 5.50, z + nz * 0.12, 0.18, 0.24, 0.52);
    transform(p, { rotY: Math.atan2(nx, nz) * 180 / Math.PI, about: [x + nx * 0.12, 5.50, z + nz * 0.12] });
  }
  // Central arena remains an open void; a free-standing entry portal occupies only the catalog marker.
  box(M.stone, 0, 0.12, 0, 2.12, 0.24, 0.38);
  box(M.door, 0, 1.20, row.entrance.z - 0.05, 1.02, 1.86, 0.09);
  for (const s of [-1, 1]) box(M.trim, s * 0.62, 1.25, row.entrance.z - 0.01, 0.14, 2.14, 0.17);
  box(M.trim, 0, 2.34, row.entrance.z - 0.01, 1.38, 0.16, 0.17);
  archBand(G, M.trim, 0, 2.05, row.entrance.z - 0.01, 0.54, 0.42, 0.20);
  box(M.brass, 0.28, 1.17, row.entrance.z + 0.01, 0.035, 0.22, 0.025);
  box(M.trim, 0, 0.11, 0.48, 1.42, 0.18, 0.24);
  namePlaque(M, 16, 'colosseum', 0, 3.08, row.entrance.z + 0.10, 2.30, 0.32);
  // Visitor seating and paired planters stay on the outer apron, clear of the open arena.
  bench(M, -7.50, rz - 0.70);
  plant(M, 7.10, rz - 0.72, 0.90);
  // Discreet museum service equipment is attached to the outer rear ring.
  const backX = 3.0, backZ = -rz + 0.60;
  box(M.steel, backX, 1.06, backZ - 0.15, 0.76, 0.46, 0.28);
  cylinder(M.dark, backX - 0.17, 1.06, backZ - 0.30, 0.13, 0.025, { axis: 'z', seg: 8, res: 0.2 });
  box(M.pipe, -rx + 0.16, 2.80, -rz + 0.18, 0.055, 5.60, 0.07);
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

async function pantheon(row) {
  const materials = materialsFor('Pantheon', {
    wall: [230, 220, 191], trim: [250, 240, 216], stone: [176, 148, 102], roof: [221, 204, 166],
    dome: [201, 185, 151], door: [62, 49, 34], brass: [178, 132, 53], dark: [57, 59, 53],
    lamp: [250, 219, 135], steel: [138, 150, 142], pipe: [105, 132, 116], accent: [60, 105, 93],
    paper: [241, 227, 189], clay: [169, 102, 71], leaf: [87, 132, 72], wood: [133, 92, 52],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood'].forEach((k, i) => M[k] = i);
  const G = geometry(), centerZ = -1.50, radius = row.w / 2, front = row.entrance.z, eave = 4.82, roofD = 4.70, roofCenter = row.d / 2 - roofD / 2 - 0.001;
  // Rotunda walls and its low coffered drum, with the dome rising behind the original portico.
  cylinder(M.wall, 0, 2.19, centerZ, radius, 4.38, { seg: 32, res: 0.65 });
  cylinder(M.stone, 0, 0.28, centerZ, radius - 0.05, 0.42, { seg: 32, res: 0.3 });
  cylinder(M.trim, 0, 4.43, centerZ, radius - 0.06, 0.16, { seg: 32, res: 0.3 });
  dome(G, M.dome, 0, centerZ, [[4.50, 4.56], [4.78, 4.38], [5.20, 4.00], [5.72, 3.42], [6.12, 2.70], [6.40, 1.85], [6.56, 0.90], [6.60, 0.10]], 32);
  cylinder(M.trim, 0, row.h - 0.02, centerZ, 0.12, 0.04, { seg: 12, res: 0.2 });
  // Deep classical portico: full pedimented roof, two ranks of columns, and uninterrupted side colonnades.
  prism(M.roof, M.wall, 0, eave, roofCenter, row.w - 0.10, roofD, 1.20, { ridge: 'z', slab: 0.18, res: 0.9 });
  box(M.roof, 0, eave - 0.035, row.d / 2 - 0.002, row.w - 0.20, 0.07, 0.004);
  const colH = eave - 0.34, xFront = [-4.55, -3.35, -2.15, 2.15, 3.35, 4.55];
  for (const x of xFront) {
    for (const z of [front - 0.46, front - 3.62]) {
      cylinder(M.trim, x, colH / 2 + 0.16, z, 0.205, colH - 0.30, { seg: 12, res: 0.65 });
      cylinder(M.stone, x, 0.25, z, 0.33, 0.20, { seg: 12, res: 0.2 });
      cylinder(M.trim, x, eave - 0.32, z, 0.30, 0.20, { seg: 12, res: 0.2 });
      cylinder(M.stone, x, eave - 0.18, z, 0.34, 0.10, { seg: 12, res: 0.2 });
    }
  }
  for (const side of [-1, 1]) for (const z of [front - 1.45, front - 2.48, front - 3.45]) {
    const x = side * 4.92;
    cylinder(M.trim, x, colH / 2 + 0.16, z, 0.19, colH - 0.30, { seg: 12, res: 0.7 });
    cylinder(M.stone, x, 0.25, z, 0.31, 0.20, { seg: 12, res: 0.2 });
    cylinder(M.trim, x, eave - 0.32, z, 0.29, 0.20, { seg: 12, res: 0.2 });
  }
  box(M.stone, 0, eave - 0.13, roofCenter, row.w - 0.30, 0.26, 0.25);
  // The centered door is at the stated entrance point, under the columns and front gable.
  // The door belongs to a narrow entry bay; the surrounding portico remains open between columns.
  for (const s of [-1, 1]) box(M.wall, s * 0.99, 1.67, front - 0.16, 0.24, 2.86, 0.16);
  box(M.wall, 0, 2.92, front - 0.16, 1.74, 0.36, 0.16);
  box(M.door, 0, 1.35, front - 0.07, 1.55, 2.20, 0.11);
  for (const s of [-1, 1]) box(M.trim, s * 0.88, 1.41, front - 0.01, 0.14, 2.42, 0.18);
  box(M.trim, 0, 2.66, front - 0.01, 1.92, 0.16, 0.18);
  for (const s of [-1, 1]) box(M.brass, s * 0.20, 1.36, front + 0.01, 0.025, 1.40, 0.02);
  box(M.brass, 0.48, 1.26, front + 0.025, 0.035, 0.23, 0.03);
  box(M.stone, 0, 0.075, front - 0.24, 1.94, 0.15, 0.44);
  box(M.trim, 0, 0.16, front - 0.48, 2.04, 0.08, 0.33);
  // Modest Korean visitor plaque sits on the front of the pediment, proud of the stone face.
  box(M.accent, 0, 5.30, row.d / 2 - 0.15, 2.52, 0.38, 0.12);
  nameDecal(16, 'pantheon', 0, 5.30, row.d / 2 - 0.075, 2.36, 0.29);
  // Stone rosettes around the upper drum suggest the oculus and the old square coffer rhythm.
  for (let i = 0; i < 12; i++) {
    const a = 2 * Math.PI * i / 12, x = 4.76 * Math.cos(a), z = centerZ + 4.76 * Math.sin(a);
    const p = box(M.trim, x, 3.55, z, 0.22, 0.40, 0.10);
    transform(p, { rotY: Math.atan2(Math.cos(a), -Math.sin(a)) * 180 / Math.PI, about: [x, 3.55, z] });
  }
  plant(M, -4.45, front - 0.35, 0.86); plant(M, 4.45, front - 0.35, 0.86);
  bench(M, -4.35, front - 1.15);
  // A compact condenser and rainwater leader sit flush to the circular east wall.
  box(M.steel, 5.20, 1.72, centerZ, 0.20, 0.52, 0.88);
  cylinder(M.dark, 5.265, 1.72, centerZ - 0.17, 0.17, 0.05, { axis: 'x', seg: 10, res: 0.2 });
  for (let i = 0; i < 4; i++) box(M.dark, 5.294, 1.54 + i * 0.085, centerZ + 0.26, 0.012, 0.018, 0.34);
  cylinder(M.pipe, 5.265, 2.05, centerZ + 0.55, 0.035, 3.70, { seg: 8, res: 0.6 });
  for (const y of [0.55, 1.92, 3.45]) box(M.trim, 5.28, y, centerZ + 0.55, 0.04, 0.035, 0.11);
  // Rear wall utilities remain low and tucked behind the circular body.
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

async function hagia(row) {
  const materials = materialsFor('Hagia Sophia', {
    wall: [205, 141, 105], trim: [243, 218, 188], stone: [161, 111, 81], roof: [107, 91, 78],
    dome: [216, 198, 165], door: [64, 47, 43], brass: [183, 135, 57], dark: [53, 49, 43],
    lamp: [249, 218, 137], steel: [141, 149, 137], pipe: [107, 127, 104], accent: [46, 100, 89],
    paper: [241, 223, 190], clay: [164, 94, 65], leaf: [84, 131, 70], wood: [129, 86, 55],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood'].forEach((k, i) => M[k] = i);
  const G = geometry(), front = row.entrance.z, coreZ = -0.30, coreW = 9.55, coreD = 9.0, coreFront = coreZ + coreD / 2, coreBack = coreZ - coreD / 2;
  // Low foundation courses keep the original full-width footprint without a raised plaza.
  box(M.stone, 0, 0.12, 0, row.w, 0.24, row.d);
  box(M.trim, 0, 0.275, 0, row.w - 0.20, 0.07, row.d - 0.20);
  box(M.wall, 0, 3.16, coreZ, coreW, 5.82, coreD);
  // Main dome, paired half-domes and the round projecting entrance drum preserve the layered massing.
  cylinder(M.trim, 0, 6.40, coreZ - 0.08, 3.03, 0.66, { seg: 24, res: 0.35 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, nx = Math.cos(a), nz = Math.sin(a), yaw = Math.atan2(nx, nz) * 180 / Math.PI;
    for (const [mat, r, depth] of [[M.stone, 3.035, 0.065], [M.accent, 3.075, 0.024]]) {
      const x = r * nx, z = coreZ - 0.08 + r * nz;
      const w = box(mat, x, 6.40, z, 0.54, 0.39, depth);
      transform(w, { rotY: yaw, about: [x, 6.40, z] });
    }
  }
  dome(G, M.dome, 0, coreZ - 0.08, [[6.70, 3.00], [6.96, 2.98], [7.35, 2.80], [7.75, 2.47], [8.15, 2.02], [8.52, 1.48], [8.80, 0.95], [9.02, 0.48], [9.10, 0.12]], 28);
  cylinder(M.trim, 0, 9.16, coreZ - 0.08, 0.11, 0.12, { seg: 10, res: 0.2 });
  for (const z of [coreFront - 0.82, coreBack + 0.82]) {
    dome(G, M.dome, 0, z, [[4.12, 1.88], [4.42, 1.75], [4.86, 1.45], [5.26, 1.06], [5.62, 0.55], [5.78, 0.08]], 20);
    cylinder(M.wall, 0, 3.03, z, 1.88, 2.05, { seg: 20, res: 0.6 });
  }
  // Entrance drum: cylindrical masonry with its own low dome and a real doorway at the catalog coordinate.
  const drumZ = front - 2.0;
  cylinder(M.wall, 0, 1.58, drumZ, 2.0, 2.76, { seg: 24, res: 0.55 });
  cylinder(M.stone, 0, 2.98, drumZ, 2.04, 0.13, { seg: 24, res: 0.3 });
  dome(G, M.roof, 0, drumZ, [[3.02, 1.90], [3.28, 1.84], [3.66, 1.55], [4.03, 1.15], [4.38, 0.62], [4.58, 0.08]], 22);
  // Four slender corner minarets, restrained galleries and pointed caps.
  for (const x of [-6.00, 6.00]) for (const z of [-5.65, 5.65]) minaret(M, x, z, row.h - 0.05, 'trim');
  // Cream window surrounds and teal shadowed glazing punctuate the warm masonry drum and nave.
  for (const side of [-1, 1]) for (const z of [-2.75, -0.45, 1.80]) {
    box(M.accent, side * (coreW / 2 + 0.04), 3.22, z, 0.03, 1.02, 0.72);
    box(M.trim, side * (coreW / 2 + 0.08), 3.22, z, 0.06, 1.20, 0.90);
    box(M.dark, side * (coreW / 2 + 0.115), 3.22, z, 0.025, 0.83, 0.58);
    box(M.brass, side * (coreW / 2 + 0.14), 3.22, z, 0.018, 0.05, 0.58);
  }
  entranceDoor(M, row, { w: 1.55, h: 2.20, wallZ: front, color: M.door });
  archBand(G, M.trim, 0, 2.46, front + 0.035, 0.82, 0.63, 0.24);
  box(M.accent, 0, 3.30, front + 0.11, 1.95, 0.33, 0.14);
  nameDecal(16, 'hagia', 0, 3.30, front + 0.185, 1.80, 0.26);
  // Warm stone buttresses step down the side walls; small roundels recall the Byzantine exterior.
  for (const s of [-1, 1]) for (const z of [-3.45, -1.00, 1.45]) {
    box(M.wall, s * 4.42, 2.65, z, 0.86, 4.80, 1.06);
    box(M.stone, s * 4.42, 0.52, z, 0.96, 0.28, 1.16);
    cylinder(M.trim, s * 4.43, 4.95, z, 0.18, 0.06, { axis: 'x', seg: 12, res: 0.2 });
  }
  for (const x of [-1.7, 1.7]) {
    box(M.trim, x, 4.78, coreFront + 0.035, 0.92, 0.19, 0.10);
    box(M.accent, x, 4.78, coreFront + 0.09, 0.56, 0.10, 0.025);
  }
  // Small wall-hugging downpipes, a rear condenser and a visitor bench/plants finish the public landmark.
  for (const x of [-4.55, 4.55]) {
    cylinder(M.pipe, x, 2.20, coreBack - 0.08, 0.04, 4.30, { seg: 8, res: 0.6 });
    for (const y of [0.48, 2.05, 3.75]) box(M.trim, x, y, coreBack - 0.015, 0.10, 0.04, 0.06);
  }
  plant(M, -3.25, front - 0.62, 0.82); plant(M, 3.25, front - 0.62, 0.82);
  bench(M, -3.55, front - 1.20);
  serviceDetails(M, row, 5.82, -3.65, 4.78);
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

export default async function makeLandmark(row, kind) {
  if (kind === 'taj') return taj(row);
  if (kind === 'colosseum') return colosseum(row);
  if (kind === 'pantheon') return pantheon(row);
  if (kind === 'hagia') return hagia(row);
  throw new Error(`Unknown bld393 landmark: ${kind}`);
}
