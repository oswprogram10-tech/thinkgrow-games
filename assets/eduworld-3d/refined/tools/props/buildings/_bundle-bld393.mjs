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
  cylinder(m[palette], x, (balcony2 + top * 0.99) / 2, z, 0.12, top * 0.99 - balcony2, { seg: 8, res: 0.5 });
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
    const nx = b[1] - a[1], nz = a[0] - b[0], l = Math.hypot(nx, nz) || 1;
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
    wall: [231, 220, 190], trim: [245, 232, 198], stone: [183, 150, 103], roof: [91, 87, 78],
    dome: [239, 221, 178], door: [40, 83, 76], brass: [185, 133, 48], dark: [49, 55, 48],
    lamp: [250, 220, 132], steel: [158, 178, 177], pipe: [105, 137, 121], accent: [45, 109, 96],
    paper: [240, 224, 184], clay: [167, 96, 68], leaf: [83, 132, 71], wood: [127, 87, 51], ground: [149, 136, 111],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood', 'ground'].forEach((k, i) => M[k] = i);
  const nameMat = materials.length - 1, G = geometry(), front = row.entrance.z, bd = 7.1, cz = 0, back = -3.55, wallFront = 3.55;
  groundPlate(M.ground, row);
  // The Taj's low, chamfered square hall remains broad, with carved-looking iwans on each face.
  octagonalMass(G, M.wall, 0, 0.37, cz, 7.1, bd, 1.18, 5.10);
  octagonalMass(G, M.stone, 0, 0.22, cz, 7.38, 7.38, 1.18, 0.59);
  octagonalMass(G, M.trim, 0, 5.03, cz, 6.86, 6.86, 1.05, 5.20);
  const facade = [
    { x: 0, z: wallFront, yaw: 0, width: 1.50, spring: 3.08, rise: 1.50, door: true },
    { x: 0, z: back, yaw: 180, width: 1.68, spring: 3.00, rise: 1.48 },
    { x: 3.55, z: cz, yaw: 90, width: 1.68, spring: 3.00, rise: 1.48 },
    { x: -3.55, z: cz, yaw: -90, width: 1.68, spring: 3.00, rise: 1.48 },
  ];
  for (const f of facade) {
    archPanel(G, M.dark, f.x, 0.58, f.z, f.width, f.spring, f.rise, f.yaw, 0.035);
    archBand(G, M.trim, f.x, f.spring, f.z + (f.yaw === 0 ? 0.045 : 0), f.width, f.rise, 0.24, f.yaw, 8);
    if (!f.door) {
      const y = 1.55, r = f.yaw * Math.PI / 180;
      const panel = box(M.accent, f.x + 0.06 * Math.sin(r), y, f.z + 0.06 * Math.cos(r), f.width * 1.30, 1.75, 0.035);
      transform(panel, { rotY: f.yaw, about: [f.x + 0.06 * Math.sin(r), y, f.z + 0.06 * Math.cos(r)] });
    }
  }
  // The bulbous onion dome sits directly on the roof; four smaller chhatris and four plinth-corner minarets retain the landmark silhouette.
  dome(G, M.dome, 0, cz, [[5.12, 1.28], [5.34, 1.78], [5.78, 2.32], [6.38, 2.66], [7.02, 2.76], [7.66, 2.55], [8.28, 2.05], [8.82, 1.32], [9.22, 0.60], [9.50, 0.06]], 32);
  cylinder(M.trim, 0, 5.25, cz, 1.30, 0.30, { seg: 18, res: 0.3 });
  cylinder(M.brass, 0, 9.85, cz, 0.075, 0.70, { seg: 8, res: 0.2 });
  for (const x of [-2.65, 2.65]) for (const z of [-2.65, 2.65]) {
    cylinder(M.wall, x, 5.45, z, 0.52, 0.62, { seg: 12, res: 0.4 });
    dome(G, M.dome, x, z, [[5.76, 0.48], [5.95, 0.60], [6.18, 0.54], [6.38, 0.34], [6.52, 0.035]], 16);
    cylinder(M.brass, x, 6.56, z, 0.045, 0.08, { seg: 8, res: 0.2 });
  }
  for (const x of [-6.6, 6.6]) for (const z of [-6.35, 6.35]) minaret(M, x, z, row.h);
  entranceDoor(M, row, { w: 1.50, h: 2.35, wallZ: wallFront, color: M.door });
  for (const s of [-1, 1]) box(M.wall, s * 0.82, 1.42, (wallFront + front) / 2, 0.16, 2.84, front - wallFront);
  box(M.accent, 0, 4.43, wallFront + 0.12, 2.20, 0.40, 0.13);
  nameDecal(nameMat, 'taj', 0, 4.43, wallFront + 0.19, 2.04, 0.31);
  for (const s of [-1, 1]) for (const y of [1.55, 3.85]) {
    box(M.trim, s * 1.94, y, wallFront + 0.07, 0.15, 0.64, 0.18);
    box(M.brass, s * 1.94, y, wallFront + 0.17, 0.09, 0.43, 0.018);
  }
  plant(M, -4.45, 2.55, 0.82); plant(M, 4.45, 2.55, 0.82);
  bench(M, -4.65, 1.55);
  // Small condenser and drain on the side wall; the visitor number plate and bin sit on the original plinth.
  box(M.steel, 3.74, 1.70, -1.50, 0.48, 0.52, 0.82);
  cylinder(M.dark, 4.00, 1.70, -1.50, 0.15, 0.025, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(M.pipe, 3.64, 2.65, -2.10, 0.035, 4.10, { seg: 8, res: 0.6 });
  box(M.accent, -4.90, 1.12, 3.10, 0.42, 0.70, 0.12);
  box(M.paper, -4.90, 1.12, 3.17, 0.34, 0.58, 0.012);
  box(M.clay, 4.72, 0.39, 2.65, 0.42, 0.74, 0.42);
  box(M.dark, 4.72, 0.78, 2.65, 0.46, 0.08, 0.45);
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

async function colosseum(row) {
  const materials = materialsFor('Colosseum', {
    wall: [183, 163, 132], trim: [213, 194, 160], stone: [158, 140, 111], roof: [186, 154, 107],
    dome: [236, 216, 175], door: [45, 76, 67], brass: [178, 132, 56], dark: [70, 64, 51],
    lamp: [250, 222, 143], steel: [142, 150, 136], pipe: [115, 125, 101], accent: [48, 105, 83],
    paper: [241, 228, 193], clay: [167, 92, 60], leaf: [91, 126, 66], wood: [137, 98, 57], ground: [149, 136, 111],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood', 'ground'].forEach((k, i) => M[k] = i);
  const nameMat = materials.length - 1, G = geometry(), rx = row.w / 2, rz = row.d / 2, n = 26, pierDepth = 0.64, opening = 0.53;
  groundPlate(M.ground, row);
  // One broad, uninterrupted arena floor in the original warm taupe, with the inner seating ring kept inside it.
  ovalDisk(G, M.ground, rx - 1.05, rz - 1.05, 0.15, 0.24, 32);
  ovalBand(G, M.stone, rx - 1.02, rz - 1.02, 0.30, 0.24, 0.42, 32);
  ovalBand(G, M.trim, rx - 1.36, rz - 1.36, 0.30, 0.44, 0.62, 32);
  ovalBand(G, M.stone, rx - 1.70, rz - 1.70, 0.30, 0.64, 0.84, 32);
  ovalBand(G, M.stone, rx - 0.22, rz - 0.22, 0.58, 0.15, 0.34, n);
  const levels = [
    { base: 0.28, spring: 0.83, rise: 0.48, top: 1.88 },
    { base: 2.02, spring: 2.57, rise: 0.48, top: 3.61 },
    { base: 3.75, spring: 4.30, rise: 0.48, top: 5.33 },
  ];
  const circumference = 2 * Math.PI * Math.sqrt((rx * rx + rz * rz) / 2), bay = circumference / n;
  for (let level = 0; level < levels.length; level++) {
    const { base, spring, rise, top } = levels[level];
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * 2 * Math.PI / n, px = (rx - 0.68) * Math.cos(a), pz = (rz - 0.68) * Math.sin(a);
      const nx = Math.cos(a) / rx, nz = Math.sin(a) / rz, nl = Math.hypot(nx, nz), outX = nx / nl, outZ = nz / nl;
      const yaw = Math.atan2(outX, outZ) * 180 / Math.PI;
      const pierW = Math.max(0.28, (bay - 2 * opening - 0.10) / 2);
      const midY = (base + spring) / 2;
      for (const side of [-1, 1]) {
        const tangent = side * (opening + 0.05 + pierW / 2), r = yaw * Math.PI / 180;
        const x = px + tangent * Math.cos(r), z = pz - tangent * Math.sin(r);
        const pier = box((i + level) % 7 === 0 ? M.stone : M.wall, x, midY, z, pierW, spring - base, pierDepth);
        transform(pier, { rotY: yaw, about: [x, midY, z] });
      }
      const panelH = top - spring - rise;
      if (panelH > 0.04) {
        const y = spring + rise + panelH / 2;
        const spandrel = box(i % 5 === 0 ? M.stone : M.wall, px, y, pz, bay + 0.02, panelH, pierDepth);
        transform(spandrel, { rotY: yaw, about: [px, y, pz] });
      }
      archBand(G, (i + level) % 5 === 0 ? M.trim : M.wall, px, spring, pz, opening, rise, pierDepth, yaw, 3);
      if (i % 8 === 0) {
        const kx = px + outX * 0.12, kz = pz + outZ * 0.12;
        const key = box(M.trim, kx, spring + rise + 0.035, kz, 0.16, 0.18, 0.16);
        transform(key, { rotY: yaw, about: [kx, spring + rise + 0.035, kz] });
      }
    }
  }
  // Heavy continuous story bands tie the cut-through arcades into a single thick elliptical amphitheatre.
  ovalBand(G, M.trim, rx - 0.22, rz - 0.22, 0.56, 1.87, 2.04, n);
  ovalBand(G, M.trim, rx - 0.22, rz - 0.22, 0.56, 3.60, 3.77, n);
  ovalBand(G, M.stone, rx - 0.22, rz - 0.22, 0.56, 5.30, 5.51, n);
  // The collapsed rear parapet steps down beside the wall, with every block kept inboard.
  box(M.wall, 0, (5.30 + row.h) / 2, -7.18, 1.05, row.h - 5.30, 0.36);
  box(M.wall, -1.02, 5.50, -7.13, 0.86, 0.40, 0.34);
  box(M.wall, 1.02, 5.50, -7.13, 0.86, 0.40, 0.34);
  // A real dark double-leaf entry, jambs, threshold, lamp and Korean visitor plaque at the catalog marker.
  entranceDoor(M, row, { w: 1.45, h: 2.18, wallZ: row.entrance.z, color: M.door });
  archPanel(G, M.dark, 0, 0.32, row.entrance.z + 0.01, 0.79, 2.42, 0.48, 0, 0.04);
  archBand(G, M.trim, 0, 2.42, row.entrance.z + 0.03, 0.79, 0.48, 0.22, 0, 5);
  namePlaque(M, nameMat, 'colosseum', 0, 3.12, row.entrance.z + 0.14, 2.30, 0.32);
  // A low stone arena dais stays behind the entrance; the seating remains visible through the arcades.
  box(M.stone, 0, 0.29, 0.95, 2.60, 0.16, 0.32);
  bench(M, -7.55, rz - 0.72);
  plant(M, 7.35, rz - 0.76, 0.90);
  const backX = 3.2, backZ = -rz + 0.52;
  box(M.steel, backX, 1.05, backZ + 0.18, 0.78, 0.46, 0.28);
  cylinder(M.dark, backX - 0.18, 1.05, backZ + 0.02, 0.13, 0.025, { axis: 'z', seg: 8, res: 0.2 });
  box(M.pipe, -rx + 0.16, 2.70, -rz + 0.18, 0.055, 5.20, 0.07);
  G.flush();
  return { materials, textures: [await nameTexture()], bake: { strength: 0.15 } };
}

async function pantheon(row) {
  const materials = materialsFor('Pantheon', {
    wall: [150, 140, 120], trim: [236, 226, 203], stone: [142, 127, 102], roof: [220, 205, 173],
    dome: [148, 138, 118], door: [62, 49, 34], brass: [178, 132, 53], dark: [57, 59, 53],
    lamp: [250, 219, 135], steel: [138, 150, 142], pipe: [105, 132, 116], accent: [60, 105, 93],
    paper: [241, 227, 189], clay: [169, 102, 71], leaf: [87, 132, 72], wood: [133, 92, 52], ground: [149, 136, 111],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood', 'ground'].forEach((k, i) => M[k] = i);
  const nameMat = materials.length - 1;
  const G = geometry(), centerZ = -1.50, radius = row.w / 2, front = row.entrance.z, eave = 4.82, roofD = 4.70, roofCenter = row.d / 2 - roofD / 2 - 0.001;
  groundPlate(M.ground, row);
  // Keep the original grey-taupe circular rotunda, its shallow dome, and deep pedimented portico.
  cylinder(M.wall, 0, 2.19, centerZ, radius, 4.38, { seg: 32, res: 0.65 });
  cylinder(M.stone, 0, 0.28, centerZ, radius - 0.05, 0.42, { seg: 32, res: 0.3 });
  cylinder(M.trim, 0, 4.43, centerZ, radius - 0.06, 0.16, { seg: 32, res: 0.3 });
  dome(G, M.dome, 0, centerZ, [[4.50, 4.56], [4.78, 4.38], [5.20, 4.00], [5.72, 3.42], [6.12, 2.70], [6.40, 1.85], [6.56, 0.90], [6.60, 0.10]], 32);
  cylinder(M.trim, 0, row.h - 0.02, centerZ, 0.12, 0.04, { seg: 12, res: 0.2 });
  // Deep classical portico: full pedimented roof, two ranks of columns, and uninterrupted side colonnades.
  const porticoW = 8.75;
  prism(M.roof, M.wall, 0, eave, roofCenter, porticoW, roofD, 1.20, { ridge: 'z', slab: 0.18, res: 0.9 });
  box(M.roof, 0, eave - 0.035, row.d / 2 - 0.002, porticoW - 0.20, 0.07, 0.004);
  const colH = eave - 0.34, xFront = [-3.52, -2.34, -1.17, 1.17, 2.34, 3.52];
  for (const x of xFront) {
    for (const z of [front - 0.46, front - 3.62]) {
      cylinder(M.trim, x, colH / 2 + 0.16, z, 0.205, colH - 0.30, { seg: 12, res: 0.65 });
      cylinder(M.stone, x, 0.25, z, 0.33, 0.20, { seg: 12, res: 0.2 });
      cylinder(M.trim, x, eave - 0.32, z, 0.30, 0.20, { seg: 12, res: 0.2 });
      cylinder(M.stone, x, eave - 0.18, z, 0.34, 0.10, { seg: 12, res: 0.2 });
    }
  }
  for (const side of [-1, 1]) for (const z of [front - 1.45, front - 2.48, front - 3.45]) {
    const x = side * 4.02;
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
  nameDecal(nameMat, 'pantheon', 0, 5.30, row.d / 2 - 0.075, 2.36, 0.29);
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
    wall: [226, 206, 158], trim: [242, 234, 214], stone: [174, 94, 67], roof: [107, 91, 78],
    dome: [184, 164, 134], door: [64, 47, 43], brass: [183, 135, 57], dark: [53, 49, 43],
    lamp: [249, 218, 137], steel: [141, 149, 137], pipe: [107, 127, 104], accent: [46, 100, 89],
    paper: [241, 223, 190], clay: [164, 94, 65], leaf: [84, 131, 70], wood: [129, 86, 55], ground: [149, 136, 111],
  });
  const M = {}; ['wall', 'trim', 'stone', 'roof', 'dome', 'door', 'brass', 'dark', 'lamp', 'steel', 'pipe', 'accent', 'paper', 'clay', 'leaf', 'wood', 'ground'].forEach((k, i) => M[k] = i);
  const nameMat = materials.length - 1, G = geometry(), front = row.entrance.z, coreZ = 0, coreW = 7.6, coreD = 8.06, coreFront = 4.03, coreBack = -4.03;
  groundPlate(M.ground, row);
  // The low cream nave carries a large central dome close to the roof, with its projecting front half-dome.
  box(M.wall, 0, 2.075, coreZ, coreW, 3.85, coreD);
  box(M.wall, 0, 4.04, coreZ, coreW - 0.18, 0.12, coreD - 0.18);
  cylinder(M.trim, 0, 4.29, coreZ - 0.08, 3.30, 0.46, { seg: 24, res: 0.35 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, nx = Math.cos(a), nz = Math.sin(a), yaw = Math.atan2(nx, nz) * 180 / Math.PI;
    for (const [mat, r, depth] of [[M.stone, 3.00, 0.065], [M.accent, 3.045, 0.024]]) {
      const x = r * nx, z = coreZ - 0.08 + r * nz;
      const w = box(mat, x, 4.38, z, 0.54, 0.34, depth);
      transform(w, { rotY: yaw, about: [x, 4.38, z] });
    }
  }
  dome(G, M.dome, 0, coreZ - 0.08, [[4.48, 3.22], [4.72, 3.24], [5.08, 3.10], [5.48, 2.82], [5.92, 2.40], [6.34, 1.88], [6.74, 1.30], [7.10, 0.70], [7.50, 0.08]], 32);
  cylinder(M.trim, 0, 4.50, coreZ - 0.08, 0.11, 0.08, { seg: 10, res: 0.2 });
  // The projecting front block stays low and broad, capped by its own smaller dome.
  // Main review: the original's front dome is large (about 4 m wide, top near 4.8) on a low, deep front block.
  const drumZ = 4.25, entryFront = 5.875;
  box(M.wall, 0, 1.55, 4.59, 5.40, 2.80, 2.57);
  cylinder(M.wall, 0, 3.05, drumZ, 2.40, 0.20, { seg: 24, res: 0.4 });
  cylinder(M.stone, 0, 3.17, drumZ, 2.43, 0.06, { seg: 24, res: 0.3 });
  dome(G, M.dome, 0, drumZ, [[3.20, 2.40], [3.48, 2.34], [3.86, 2.06], [4.25, 1.60], [4.62, 0.98], [4.95, 0.06]], 28);
  // The matching rear block and dome seen in the original's back view.
  box(M.wall, 0, 1.55, -4.59, 5.40, 2.80, 2.57);
  cylinder(M.wall, 0, 3.05, -drumZ, 2.40, 0.20, { seg: 24, res: 0.4 });
  cylinder(M.stone, 0, 3.17, -drumZ, 2.43, 0.06, { seg: 24, res: 0.3 });
  dome(G, M.dome, 0, -drumZ, [[3.20, 2.40], [3.48, 2.34], [3.86, 2.06], [4.25, 1.60], [4.62, 0.98], [4.95, 0.06]], 28);
  // Four corner minarets retain the original height and slender silhouette.
  for (const x of [-6.3, 6.3]) for (const z of [-6.1, 6.1]) minaret(M, x, z, row.h, 'wall');
  // Cream-framed, dark inset windows punctuate the nave and keep the wall colour pale.
  for (const side of [-1, 1]) for (const z of [-1.6, 1.0, 3.5]) {
    box(M.accent, side * (coreW / 2 + 0.04), 3.22, z, 0.03, 1.02, 0.72);
    box(M.trim, side * (coreW / 2 + 0.08), 3.22, z, 0.06, 1.20, 0.90);
    box(M.dark, side * (coreW / 2 + 0.115), 3.22, z, 0.025, 0.83, 0.58);
    box(M.brass, side * (coreW / 2 + 0.14), 3.22, z, 0.018, 0.05, 0.58);
  }
  entranceDoor(M, row, { w: 1.55, h: 2.20, wallZ: entryFront, color: M.door });
  archBand(G, M.trim, 0, 2.20, entryFront + 0.035, 0.82, 0.42, 0.24);
  box(M.accent, 0, 2.80, entryFront + 0.11, 2.45, 0.24, 0.14);
  nameDecal(nameMat, 'hagia', 0, 2.80, entryFront + 0.185, 2.28, 0.19);
  // Tall arched windows light the two front flanks beside the projecting entrance block.
  for (const x of [-3.25, 3.25]) {
    archPanel(G, M.accent, x, 0.88, coreFront + 0.055, 0.40, 2.46, 0.48, 0, 0.025, 10);
    archBand(G, M.trim, x, 2.46, coreFront + 0.045, 0.40, 0.48, 0.16, 0, 5);
    box(M.trim, x, 1.65, coreFront + 0.145, 0.055, 1.45, 0.035);
    box(M.trim, x, 1.70, coreFront + 0.150, 0.72, 0.055, 0.035);
  }
  // Warm terracotta buttresses step down both long sides; small roundels recall the Byzantine exterior.
  // As in the original (main review): big terracotta buttress masses along both sides of a narrower cream body, each a
  // tall block with a lower outer step, clearly terracotta and as tall as the body.
  for (const s of [-1, 1]) for (const z of [-2.9, -0.3, 2.3]) {
    box(M.stone, s * (coreW / 2 + 0.55), 1.95, z, 1.10, 3.90, 1.40);
    box(M.stone, s * (coreW / 2 + 1.35), 1.35, z, 0.50, 2.70, 1.25);
    box(M.stone, s * (coreW / 2 + 0.55), 3.93, z, 1.16, 0.06, 1.46);
  }
  for (const x of [-1.7, 1.7]) {
    box(M.trim, x, 3.55, coreFront + 0.035, 0.92, 0.19, 0.10);
    box(M.accent, x, 3.55, coreFront + 0.09, 0.56, 0.10, 0.025);
  }
  // Small wall-hugging downpipes, a rear condenser and a visitor bench/plants finish the public landmark.
  for (const x of [-3.45, 3.45]) {
    cylinder(M.pipe, x, 2.20, coreBack - 0.08, 0.04, 4.30, { seg: 8, res: 0.6 });
    for (const y of [0.48, 2.05, 3.75]) box(M.trim, x, y, coreBack - 0.015, 0.10, 0.04, 0.06);
  }
  plant(M, -3.25, front - 0.62, 0.82); plant(M, 3.25, front - 0.62, 0.82);
  bench(M, -3.55, front - 1.20);
  serviceDetails(M, row, 4.35, coreBack, 3.20);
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
