import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { bundleTextures, LABEL_REGIONS, SIGN_REGIONS } from './_bundle-bld200-art.mjs';

const soft = { seg: 1, res: 12 };
const rgba = c => [...c.map(v => v / 255), 1];
const linear = c => [...c.map(v => { const t = v / 255; return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

function label(m, key, x, y, z, w, h, facing = '+z', main = false) {
  const p = decal(main ? m.sign : m.labels, x, y, z, w, h, facing);
  const [u, v, rw, rh] = (main ? SIGN_REGIONS : LABEL_REGIONS)[key];
  const tw = main ? 512 : 256, th = main ? 224 : 256;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function local(x, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function frontDisc(material, x, y, z, radius, depth, seg = 12) {
  const p = cylinder(material, x, y, z, radius, depth, { axis: 'z', seg, res: 8 });
  // kit's z-axis mapping changes handedness. Correct only these bundle parts,
  // so their front caps and side walls face outwards with the stored normals.
  for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

// The original A roof: four hips, a half-width ridge, and separate 10 cm eaves.
function hipRoof(m, W, D, cz) {
  const x = (W - 0.1) / 2, z = (D - 0.73) / 2, rx = x / 2;
  const a = [-x, 2.63, cz + z], b = [x, 2.63, cz + z];
  const c = [x, 2.63, cz - z], d = [-x, 2.63, cz - z];
  const r0 = [-rx, 3.33, cz], r1 = [rx, 3.33, cz];
  const P = [], N = [], U = [], I = [];
  for (const f of [[a, b, r1, r0], [c, d, r0, r1], [d, a, r0], [b, c, r1]]) {
    const u = f[1].map((v, i) => v - f[0][i]), v = f[2].map((n, i) => n - f[0][i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n), start = P.length / 3;
    for (const p of f) { P.push(...p); N.push(...n.map(k => k / len)); U.push(p[0] / 1.8, (p[2] + p[1]) / 1.8); }
    I.push(start, start + 1, start + 2);
    if (f.length === 4) I.push(start, start + 2, start + 3);
  }
  allParts().push({ material: m.roof, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-x, 2.63, cz - z], max: [x, 3.33, cz + z] } });
  for (const s of [-1, 1]) {
    box(m.roofEdge, 0, 2.63, cz + s * z, W - 0.1, 0.12, 0.1);
    box(m.roofEdge, s * x, 2.63, cz, 0.1, 0.12, D - 0.73);
  }
}

function window(m, x, z, angle, y, w, h, display = -1, music = false) {
  local(x, z, angle, () => {
    const t = 0.065, iw = w - t * 2, ih = h - t * 2;
    // Clean original opaque jade pane, with four separate frame members.
    box(m.glass, 0, y, 0.092, iw, ih, 0.036);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - t / 2), y, 0.045, t, h, 0.075);
      box(m.trim, 0, y + s * (h / 2 - t / 2), 0.045, iw, t, 0.075);
    }
    if (display >= 0) {
      const p = decal(m.display, 0, y, 0.114, iw, ih, '+z');
      const col = display % 2, row = music ? 1 : 0;
      p.uvs = p.uvs.map((v, i) => (v + (i % 2 ? row : col)) / 2);
    } else {
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - 0.045), y, 0.114, 0.05, ih, 0.006);
    }
    box(m.trim, 0, y, 0.126, 0.035, ih, 0.024);
    box(m.trim, 0, y - 0.0475, 0.126, iw, 0.035, 0.024);
    box(m.trim, 0, y - h / 2 - 0.005, 0.105, w + 0.09, 0.07, 0.19);
    box(m.brass, 0.055, y - 0.003, 0.144, 0.065, 0.018, 0.012);
  });
}

function frontDoor(m, ex, ez, wall, tall) {
  const bottom = 0.18, top = tall ? 2.05 : 1.86, height = top - bottom;
  for (const s of [-1, 1]) {
    box(m.wall, ex + s * 0.405, bottom + height / 2, (ez + wall) / 2, 0.07, height, ez - wall);
    box(m.trim, ex + s * 0.405, bottom + height / 2, ez - 0.018, 0.07, height, 0.085);
  }
  box(m.trim, ex, top - 0.04, (ez + wall) / 2, 0.88, 0.08, ez - wall + 0.04);
  box(m.door, ex, bottom + (height - 0.08) / 2, ez - 0.03, 0.74, height - 0.08, 0.06);
  for (const s of [-1, 0, 1]) box(m.brass, ex + s * 0.22, bottom + height / 2 - 0.04, ez + 0.008, 0.014, height - 0.25, 0.012);
  box(m.brass, ex + 0.23, 0.96, ez + 0.034, 0.028, 0.18, 0.04);
  box(m.stone, ex, 0.04, ez + 0.015, 0.98, 0.08, 0.38);
  box(m.trim, ex, 0.115, ez - 0.055, 0.9, 0.07, 0.24);
  box(m.mat, ex, 0.156, ez - 0.04, 0.62, 0.012, 0.19);
  label(m, 'open', ex, tall ? 1.57 : 1.45, ez + 0.016, 0.37, 0.093);
  // Lamp bracket starts on the returned right jamb, under the original canopy.
  box(m.metal, ex + 0.405, top - 0.19, ez + 0.045, 0.07, 0.04, 0.14);
  box(m.metal, ex + 0.405, top - 0.27, ez + 0.1, 0.15, 0.16, 0.1);
  box(m.light, ex + 0.405, top - 0.28, ez + 0.155, 0.1, 0.1, 0.016);
  box(m.signEdge, ex + 0.59, 1.69, wall + 0.012, 0.27, 0.145, 0.024);
  label(m, tall ? 'numberB' : 'numberA', ex + 0.59, 1.69, wall + 0.028, 0.24, 0.12);
}

function rearDoor(m, x, back) {
  local(x, back, 180, () => {
    box(m.door, 0, 0.905, 0.105, 0.65, 1.45, 0.06);
    for (const s of [-1, 1]) box(m.trim, s * 0.365, 0.965, 0.045, 0.08, 1.57, 0.08);
    box(m.trim, 0, 1.71, 0.045, 0.81, 0.08, 0.08);
    for (const s of [-1, 0, 1]) box(m.brass, s * 0.2, 0.905, 0.143, 0.012, 1.23, 0.012);
    box(m.brass, 0.2, 0.94, 0.181, 0.035, 0.12, 0.045);
    box(m.stone, 0, 0.04, 0.11, 0.86, 0.08, 0.22);
    box(m.trim, 0, 0.115, 0.07, 0.76, 0.07, 0.14);
    box(m.metal, 0, 1.84, 0.065, 0.26, 0.1, 0.12);
    box(m.light, 0, 1.825, 0.132, 0.19, 0.045, 0.014);
    label(m, 'delivery', 0.76, 1.28, 0.017, 0.41, 0.103);
  });
}

function standingSign(m, x, wall, tall, music) {
  const z = wall + (tall ? 0.395 : 0.395), bottom = tall ? 2.33 : 2.17;
  box(m.signEdge, x, bottom + 0.375, z, 1.65, 0.75, 0.09);
  label(m, music ? (tall ? 'musicB' : 'musicA') : (tall ? 'artB' : 'artA'),
    x, bottom + 0.375, z + 0.052, 1.59, 0.69, '+z', true);
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.56, bottom + 0.13, (z + wall) / 2, 0.035, 0.04, z - wall);
    box(m.metal, x + s * 0.56, bottom - 0.055, z, 0.035, 0.12, 0.04);
  }
}

function awning(m, cx, cz, bw, bd, front, tall) {
  const top = tall ? 2.28 : 2.08, depth = tall ? 1.35 : 0.9;
  const width = tall ? bw + 0.45 : bw + 0.2;
  const z = front + (tall ? 0.65 : 0.43);
  box(m.canopy, cx, top - 0.065, z, width, 0.13, depth);
  // Restrained woven stripes leave the original sage/terracotta colour dominant.
  const stripes = Math.floor(width / 0.34);
  for (let i = 0; i < stripes; i++) {
    box(m.stripe, cx - width / 2 + 0.17 + i * 0.34, top + 0.003, z,
      0.075, 0.006, depth - 0.016);
  }
  box(m.canopy, cx, top - 0.14, z + depth / 2 - 0.025, width, 0.07, 0.05);
  if (tall) {
    for (const s of [-1, 1]) {
      const px = cx + s * (bw / 2 + 0.125), pz = front + 1.225;
      box(m.wood, px, 1.075, pz, 0.1, 2.15, 0.1);
      box(m.brass, px, 0.075, pz, 0.103, 0.15, 0.103);
      box(m.wood, px, 2.025, pz - 0.18, 0.1, 0.07, 0.36);
    }
    box(m.canopy, cx + bw / 2 + 0.2, 2.209, cz, 0.65, 0.13, bd + 0.25);
  } else {
    for (const s of [-1, 1]) {
      box(m.metal, cx + s * (bw / 2 - 0.08), 1.86, front + 0.22, 0.035, 0.04, 0.46);
      box(m.metal, cx + s * (bw / 2 - 0.08), 1.92, front + 0.015, 0.035, 0.2, 0.035);
    }
  }
}

function artCart(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.wood, x + s * 0.525, 0.5, z, 0.05, 0.8, 0.3);
    box(m.metal, x + s * 0.46, 0.05, z, 0.055, 0.1, 0.22);
  }
  box(m.wood, x, 0.5, z - 0.12, 1.1, 0.8, 0.06);
  box(m.wood, x, 0.14, z, 1.1, 0.08, 0.3);
  box(m.wood, x, 0.895, z, 1.1, 0.05, 0.3);
  for (let i = 0; i < 6; i++) {
    const xx = x - 0.44 + i * 0.17, h = 0.55 + i % 3 * 0.07;
    box(i % 2 ? m.glass : m.paper, xx, 0.18 + h / 2, z + 0.18, 0.1, h, 0.08);
    box(m.stock[i % m.stock.length], xx, 0.255, z + 0.225, 0.095, 0.09, 0.013);
    box(m.paper, xx, 0.18 + h, z + 0.18, 0.078, 0.012, 0.07);
  }
  for (let i = 0; i < 3; i++) {
    cylinder(m.stock[i], x + 0.18 + i * 0.13, 0.96, z, 0.051, 0.08, { seg: 8, res: 4 });
    cylinder(m.paper, x + 0.18 + i * 0.13, 1.008, z, 0.053, 0.018, { seg: 8, res: 4 });
  }
  cylinder(m.pot, x - 0.32, 1.01, z, 0.065, 0.18, { seg: 8, res: 4 });
  for (let i = 0; i < 4; i++) {
    const xx = x - 0.36 + i * 0.025;
    box(m.wood, xx, 1.14, z, 0.013, 0.27 + (i % 2) * 0.05, 0.013);
    box(m.stock[i], xx, 1.29 + (i % 2) * 0.025, z, 0.021, 0.05, 0.021);
  }
}

function musicLandmark(m, x, z) {
  box(m.stone, x, 0.055, z, 0.65, 0.11, 0.19);
  box(m.metal, x, 0.34, z - 0.035, 0.035, 0.49, 0.035);
  for (const s of [-1, 1]) {
    frontDisc(m.trim, x + s * 0.2, 0.67 + (s + 1) * 0.045, z, 0.115, 0.075);
    box(m.trim, x + s * 0.2 + 0.085, 0.99 + (s + 1) * 0.045, z, 0.035, 0.64, 0.075);
  }
  const bar = box(m.trim, x + 0.085, 1.29, z, 0.44, 0.075, 0.075);
  transform(bar, { rotZ: 12, about: [x + 0.085, 1.29, z] });
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.4, 0.21, z, 0.045, 0.42, 0.26);
    box(m.metal, x + s * 0.4, 0.53, z - 0.11, 0.045, 0.4, 0.04);
  }
  for (const dz of [-0.1, 0, 0.1]) box(m.wood, x, 0.44, z + dz, 1.02, 0.055, 0.087);
  for (const y of [0.58, 0.72]) box(m.wood, x, y, z - 0.11, 1.02, 0.11, 0.045);
}

function plant(m, x, z, r = 0.16) {
  cylinder(m.pot, x, 0.135, z, r, 0.27, { seg: 8, res: 8 });
  cylinder(m.pot, x, 0.275, z, r + 0.015, 0.04, { seg: 8, res: 8 });
  cylinder(m.soil, x, 0.299, z, r - 0.02, 0.008, { seg: 8, res: 8 });
  box(m.wood, x, 0.405, z, 0.025, 0.22, 0.025);
  for (let i = 0; i < 3; i++) roundedBox(m.leaves, x + (i - 1) * 0.055,
    0.49 + i * 0.045, z + (i % 2) * 0.04, 0.24, 0.22, 0.24, 0.065, soft);
  for (const s of [-1, 1]) box(m.stock[0], x + s * 0.09, 0.59, z + 0.03, 0.065, 0.06, 0.065);
}

function menuBoard(m, x, z, music) {
  let frontShift = 0;
  for (const s of [-1, 1]) {
    const p = box(m.wood, x, 0.42, z, 0.4, 0.84, 0.045);
    transform(p, { rotX: -s * 12, about: [x, 0.84, z] });
    const shift = -p.box.min[1];
    transform(p, { move: [0, shift, 0] });
    if (s === 1) frontShift = shift;
  }
  const face = label(m, music ? 'musicMenu' : 'artMenu', x, 0.48, z + 0.027, 0.34, 0.52);
  transform(face, { rotX: -12, about: [x, 0.84, z], move: [0, frontShift, 0] });
}

function flowerBox(m, x, front) {
  box(m.pot, x, 3.1, front + 0.17, 0.68, 0.16, 0.22);
  box(m.soil, x, 3.184, front + 0.17, 0.61, 0.012, 0.16);
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.25, 3.015, front + 0.1, 0.035, 0.035, 0.2);
    box(m.metal, x + s * 0.25, 3.08, front + 0.02, 0.035, 0.16, 0.035);
  }
  for (let i = 0; i < 5; i++) {
    box(m.leaves, x - 0.25 + i * 0.125, 3.225, front + 0.17, 0.1, 0.09, 0.11);
    box(m.stock[i % m.stock.length], x - 0.25 + i * 0.125, 3.285, front + 0.17, 0.06, 0.05, 0.06);
  }
}

function acUnit(m, x, back, y) {
  local(x, back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * 0.26, y - 0.24, 0.09, 0.035, 0.035, 0.18);
      box(m.metal, s * 0.26, y - 0.15, 0.019, 0.035, 0.2, 0.035);
    }
    roundedBox(m.trim, 0, y, 0.1, 0.8, 0.45, 0.16, 0.025, soft);
    frontDisc(m.metal, -0.16, y, 0.188, 0.155, 0.014);
    frontDisc(m.steel, -0.16, y, 0.201, 0.043, 0.012, 8);
    for (let i = -2; i <= 2; i++) box(m.steel, -0.16, y + i * 0.052, 0.213, 0.26, 0.01, 0.01);
    for (let i = 0; i < 5; i++) box(m.metal, 0.23, y - 0.13 + i * 0.065, 0.19, 0.19, 0.012, 0.01);
    box(m.trim, 0.44, y - 0.31, 0.035, 0.028, 0.59, 0.035);
  });
}

function downpipe(m, x, back, top) {
  cylinder(m.metal, x, top / 2, back - 0.065, 0.03, top, { seg: 8, res: 8 });
  for (const y of [0.35, top - 0.28]) box(m.steel, x, y, back - 0.036, 0.075, 0.03, 0.075);
  box(m.metal, x, 0.055, back - 0.1, 0.06, 0.065, 0.13);
}

function bins(m, x, back) {
  local(x, back, 180, () => {
    for (let i = 0; i < 2; i++) {
      roundedBox(i ? m.pot : m.door, i * 0.34, 0.23, 0.115, 0.26, 0.46, 0.19, 0.025, soft);
      box(m.metal, i * 0.34, 0.473, 0.115, 0.28, 0.035, 0.21);
      label(m, i ? 'paper' : 'recycle', i * 0.34, 0.25, 0.216, 0.19, 0.14);
    }
  });
}

function utilities(m, x, back) {
  local(x, back, 180, () => {
    box(m.steel, 0, 0.89, 0.036, 0.2, 0.3, 0.072);
    box(m.metal, 0, 0.95, 0.077, 0.13, 0.1, 0.014);
    box(m.glass, 0, 0.95, 0.089, 0.09, 0.06, 0.01);
    box(m.metal, 0, 0.43, 0.023, 0.025, 0.63, 0.035);
    box(m.metal, 0.07, 0.125, 0.023, 0.16, 0.025, 0.035);
    // A shallow, mounted delivery box with a real hood and letter slot.
    box(m.door, 0.37, 0.87, 0.052, 0.26, 0.25, 0.104);
    box(m.metal, 0.37, 1.01, 0.063, 0.29, 0.035, 0.13);
    box(m.metal, 0.37, 0.93, 0.111, 0.17, 0.023, 0.014);
    box(m.brass, 0.37, 0.81, 0.111, 0.09, 0.023, 0.014);
  });
}

function roofDetails(m, cx, cz, bw, bd, H, tall, music) {
  if (tall) {
    const rw = bw * 0.36, rd = bd * 0.55, rx = cx - bw * 0.25, rz = cz - bd * 0.2;
    box(m.roofEdge, cx, 4.195, cz, bw + 0.4, 0.13, bd + 0.4);
    for (const s of [-1, 1]) {
      box(m.wall, cx + s * (bw / 2 + 0.2), 4.27, cz, 0.1, 0.28, bd + 0.4);
      box(m.wall, cx, 4.27, cz + s * (bd / 2 + 0.2), bw + 0.4, 0.28, 0.1);
    }
    box(m.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
    box(m.wall, rx, 4.625, rz, rw, 0.65, rd);
    box(m.metal, rx, 4.61, rz + rd / 2 + 0.015, 0.56, 0.25, 0.03);
    for (let i = 0; i < 4; i++) box(m.steel, rx, 4.53 + i * 0.052, rz + rd / 2 + 0.035, 0.48, 0.016, 0.015);
    prism(m.roof, m.roofEdge, rx, 4.95, rz, rw + 0.4, rd + 0.4, 0.7, { ridge: 'x', slab: 0.1, res: 0, uv: 1.8 });
    for (const s of [-1, 1]) box(m.roofEdge, rx, 4.9, rz + s * (rd / 2 + 0.2), rw + 0.4, 0.12, 0.09);
    const ridgeY = H - Math.sqrt(3) * 0.025;
    const cap = cylinder(m.roofEdge, rx, ridgeY, rz, 0.05, rw + 0.4, { axis: 'x', seg: 6, res: 10 });
    transform(cap, { rotX: 30, about: [rx, ridgeY, rz] });
    // Small service fixtures remain lower than the full-sized original gabled room.
    const tx = cx + bw * 0.29, tz = cz - bd * 0.22;
    for (const s of [-1, 1]) box(m.metal, tx + s * 0.22, 4.33, tz, 0.05, 0.14, 0.45);
    cylinder(m.tank, tx, 4.72, tz, 0.31, 0.64, { seg: 12, res: 8 });
    for (const y of [4.43, 4.72, 5.01]) cylinder(m.steel, tx, y, tz, 0.318, 0.027, { seg: 12, res: 8 });
    cylinder(m.metal, tx, 5.065, tz, 0.13, 0.05, { seg: 10, res: 8 });
    box(m.trim, tx + 0.33, 4.6, tz, 0.035, 0.69, 0.035);
    box(m.metal, cx + 0.15, 4.39, cz + bd * 0.25, 0.75, 0.26, 0.4);
    box(m.steel, cx + 0.15, 4.535, cz + bd * 0.25, 0.81, 0.03, 0.46);
    if (music) label(m, 'academy', cx + bw * 0.29, 2.8, cz + bd / 2 + 0.018, 0.8, 0.2);
    else label(m, 'artPoster', cx + bw * 0.33, 2.77, cz + bd / 2 + 0.019, 0.62, 0.46);
  } else {
    for (let i = 0; i < 2; i++) {
      const z = cz - 1.02, roofY = 3.33 - 0.7 * 1.02 / ((bd + 0.4) / 2);
      const x = cx + 0.68 + i * 0.37;
      cylinder(m.roofEdge, x, roofY + 0.09, z, 0.065, 0.2, { seg: 8, res: 8 });
      cylinder(m.steel, x, roofY + 0.205, z, 0.1, 0.035, { seg: 8, res: 8 });
    }
  }
}

export default async function make(row) {
  const music = row.name.includes('악기'), tall = row.h > 4;
  const { w: W, d: D, h: H } = row;
  const cx = tall ? -0.1375 : 0, cz = tall ? -0.5375 : -0.315;
  const bw = W - (tall ? 0.775 : 0.5), bd = D - (tall ? 1.575 : 1.13);
  const front = cz + bd / 2, back = cz - bd / 2, left = cx - bw / 2, right = cx + bw / 2;
  const top = tall ? 4.13 : 2.63;
  const materials = [], m = {};
  const mat = (name, color, extra = {}) => { const i = materials.length; materials.push({ name, color, ...extra }); return i; };
  m.wall = mat('Clear warm shop render', rgba(music
    ? (tall ? mix(PALETTE.butter, PALETTE.peach, 0.2) : mix(PALETTE.cream, PALETTE.butter, 0.5))
    : (tall ? mix(PALETTE.peach, PALETTE.sand, 0.15) : mix(PALETTE.butter, PALETTE.cream, 0.15))));
  m.trim = mat('Original cream window joinery', [0.9473, 0.8714, 0.7084, 1]);
  m.stone = mat('Original golden stone plinth and steps', [0.5776, 0.521, 0.4125, 1]);
  m.roof = mat('Dark slate with fine tile courses', [0.1221, 0.1779, 0.2016, 1], { texture: 3 });
  m.roofEdge = mat('Original dark slate roof edges', [0.1221, 0.1779, 0.2016, 1]);
  m.canopy = mat('Original full-width coloured canopy', tall ? [0.4851, 0.159, 0.0887, 1] : [0.2831, 0.3663, 0.1812, 1]);
  m.stripe = mat('Narrow cream woven canopy stripes', linear(mix(PALETTE.cream, tall ? PALETTE.clay : PALETTE.sage, 0.42)));
  m.door = mat('Saturated painted entrance and bins', music ? linear(mix(PALETTE.navy, PALETTE.teal, tall ? 0.35 : 0.1)) : [0.1384, 0.2623, 0.227, 1]);
  m.glass = mat('Original clean flat opaque jade glass', [0.3467, 0.624, 0.5583, 1]);
  m.curtain = mat('Cream curtains behind the mullions', rgba(PALETTE.cream));
  m.wood = mat('Oiled oak racks posts and bench slats', [1, 1, 1, 1], { texture: 2 });
  m.metal = mat('Charcoal brackets pipes and vents', linear(PALETTE.charcoal));
  m.steel = mat('Dull steel fittings', linear(PALETTE.steel));
  m.brass = mat('Brass handles and door inlays', linear(PALETTE.brass));
  m.signEdge = mat('Painted standing signboard casing', linear(music ? PALETTE.navy : tall ? mix(PALETTE.clay, PALETTE.charcoal, 0.22) : mix(PALETTE.teal, PALETTE.charcoal, 0.25)));
  m.sign = mat('Shared Korean shop-name atlas', [1, 1, 1, 1], { texture: 0 });
  m.labels = mat('Shared Korean neighborhood labels', [1, 1, 1, 1], { texture: 1 });
  m.display = mat('Art supplies and instruments behind clean jade windows', [1, 1, 1, 1], { texture: 4 });
  m.brick = mat('Buff brick plinth courses', [1, 1, 1, 1], { texture: 5 });
  m.mat = mat('Dark woven entrance mat', linear(mix(PALETTE.charcoal, PALETTE.sand, 0.2)));
  m.pot = mat('Terracotta plant pots', linear(PALETTE.clay));
  m.paper = mat('Warm cream drawing paper', rgba(WOODS.birch.base));
  m.soil = mat('Potting soil', linear(WOODS.walnut.base.map(v => v * 0.45)));
  m.leaves = mat('Green shrub leaves', linear(mix(PALETTE.sage, PALETTE.teal, 0.5)));
  m.light = mat('Warm porch light', rgba(PALETTE.butter));
  m.tank = mat('Muted blue rooftop water tank', linear(PALETTE.sky));
  m.stock = [PALETTE.peach, PALETTE.mint, PALETTE.butter, PALETTE.sky, PALETTE.lilac, PALETTE.clay].map((c, i) => mat(`Artist colour ${i}`, linear(c)));

  box(m.stone, cx, 0.1, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.wall, cx, (0.18 + top) / 2, cz, bw, top - 0.18, bd);
  // A slim, separate brick plinth; the large rendered walls stay perfectly flat.
  box(m.brick, cx, 0.315, front + 0.009, bw, 0.27, 0.018, { uv: 1.5 });
  for (const s of [-1, 1]) box(m.trim, cx + s * (bw / 2 - 0.045), 1.14, front + 0.02, 0.09, 1.92, 0.04);
  const shopXs = [cx - bw * 0.31, cx + bw * 0.3];
  const shopW = bw * (tall ? 0.24 : 0.24) + 0.13;
  shopXs.forEach((x, i) => {
    window(m, x, front, 0, 1.155, shopW, 1.21, i, music);
    box(m.trim, x, 1.85, front + 0.075, shopW + 0.05, 0.11, 0.12);
    box(m.metal, x, 1.805, front + 0.141, shopW - 0.04, 0.018, 0.012);
  });
  for (const z of [cz - bd * 0.27, cz + bd * 0.22]) window(m, right, z, 90, 1.14, 0.78, 0.98, 1, music);
  if (tall) {
    for (const x of [shopXs[0], cx, shopXs[1]]) window(m, x, front, 0, 3.555, bw * 0.2 + 0.13, 0.75);
    flowerBox(m, shopXs[0], front);
    flowerBox(m, shopXs[1], front);
  } else hipRoof(m, W, D, cz);
  roofDetails(m, cx, cz, bw, bd, H, tall, music);
  awning(m, cx, cz, bw, bd, front, tall);
  standingSign(m, cx, front, tall, music);
  frontDoor(m, row.entrance.x, row.entrance.z, front, tall);
  rearDoor(m, cx - bw * 0.29, back);
  if (music) musicLandmark(m, cx - bw * 0.33, front + 0.6);
  else artCart(m, cx - bw * 0.32, front + 0.58);
  bench(m, shopXs[1] + 0.03, front + 0.48);
  plant(m, right - 0.23, front + 0.62);
  menuBoard(m, cx + 0.77, row.entrance.z - 0.07, music);
  acUnit(m, cx + bw * 0.23, back, tall ? 2.6 : 2.02);
  downpipe(m, left + 0.12, back, top - 0.04);
  downpipe(m, right - 0.12, back, top - 0.04);
  bins(m, cx - bw * 0.05, back);
  utilities(m, cx + bw * 0.2, back);
  if (tall) {
    box(m.metal, cx + bw * 0.23, 3.55, back - 0.019, 0.64, 0.3, 0.038);
    for (let i = 0; i < 5; i++) box(m.steel, cx + bw * 0.23, 3.43 + i * 0.055, back - 0.045, 0.55, 0.018, 0.014);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
