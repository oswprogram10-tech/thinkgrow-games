import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { bundleTextures, LABELS, SIGNS } from './_bundle-bld201-art.mjs';

const soft = { seg: 1, res: 16 };
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const linear = c => [...c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), 1];

function label(m, key, x, y, z, w, h, facing = '+z', sign = false) {
  const p = decal(sign ? m.sign : m.labels, x, y, z, w, h, facing);
  const [u, v, rw, rh] = (sign ? SIGNS : LABELS)[key], tw = sign ? 512 : 256, th = sign ? 224 : 256;
  p.uvs = p.uvs.map((n, k) => k % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  allParts().slice(start).forEach(p => transform(p, { rotY: angle, move: [x, 0, z] }));
}

function disc(material, x, y, z, radius, length, seg = 12) {
  const p = cylinder(material, x, y, z, radius, length, { axis: 'z', seg, res: 16 });
  // The kit's z-axis cylinder swaps two coordinates: restore outward winding here.
  for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function hipRoof(m, W, D, cz) {
  const x = (W - 0.1) / 2, z = (D - 0.73) / 2, rx = x / 2;
  const a = [-x, 2.63, cz + z], b = [x, 2.63, cz + z], c = [x, 2.63, cz - z], d = [-x, 2.63, cz - z];
  const r0 = [-rx, 3.33, cz], r1 = [rx, 3.33, cz], P = [], N = [], U = [], I = [];
  for (const f of [[a, b, r1, r0], [c, d, r0, r1], [d, a, r0], [b, c, r1]]) {
    const u = f[1].map((v, k) => v - f[0][k]), v = f[2].map((n, k) => n - f[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n), start = P.length / 3;
    f.forEach(p => { P.push(...p); N.push(...n.map(k => k / len)); U.push(p[0] / 1.8, (p[2] + p[1]) / 1.8); });
    I.push(start, start + 1, start + 2);
    if (f.length === 4) I.push(start, start + 2, start + 3);
  }
  allParts().push({ material: m.roof, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-x, 2.63, cz - z], max: [x, 3.33, cz + z] } });
  for (const s of [-1, 1]) {
    box(m.slate, 0, 2.63, cz + s * z, W - 0.1, 0.12, 0.1);
    box(m.slate, s * x, 2.63, cz, 0.1, 0.12, D - 0.73);
  }
  // Small capped vents sit on the back slope, below the existing ridge.
  const rz = cz - 0.86, baseY = 3.33 - 0.7 * 0.86 / z;
  for (let i = 0; i < 2; i++) {
    const xx = 0.55 + i * 0.38;
    cylinder(m.slate, xx, baseY + 0.065, rz, 0.065, 0.18, { seg: 8, res: 16 });
    cylinder(m.steel, xx, baseY + 0.17, rz, 0.1, 0.03, { seg: 8, res: 16 });
  }
}

function window(m, x, z, angle, y, w, h, display = -1, record = false) {
  local(x, z, angle, () => {
    const t = 0.065, iw = w - t * 2, ih = h - t * 2;
    box(m.glass, 0, y, 0.092, iw, ih, 0.036);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - t / 2), y, 0.045, t, h, 0.075);
      box(m.trim, 0, y + s * (h / 2 - t / 2), 0.045, iw, t, 0.075);
    }
    if (display >= 0) {
      // A jade-backed display illustration depicts goods behind the opaque original glass.
      const p = decal(m.display, 0, y, 0.114, iw, ih, '+z'), col = display % 2, row = record ? 0 : 1;
      p.uvs = p.uvs.map((v, k) => (v + (k % 2 ? row : col)) / 2);
    } else {
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - 0.045), y, 0.114, 0.05, ih, 0.006);
    }
    box(m.trim, 0, y, 0.12, 0.035, ih, 0.024);
    box(m.trim, 0, y - 0.0475, 0.12, iw, 0.035, 0.024);
    box(m.trim, 0, y - h / 2 - 0.005, 0.1, w + 0.09, 0.07, 0.19);
    box(m.brass, 0.055, y - 0.003, 0.14, 0.065, 0.018, 0.018);
  });
}

function entrance(m, ex, ez, front, tall, record) {
  const bottom = 0.18, top = tall ? 2.06 : 1.86, height = top - bottom;
  // Returned jambs join the facade to the catalog entrance plane.
  for (const s of [-1, 1]) {
    box(m.wall, ex + s * 0.405, bottom + height / 2, (ez + front) / 2, 0.07, height, ez - front);
    box(m.trim, ex + s * 0.405, bottom + height / 2, ez - 0.02, 0.07, height, 0.08);
  }
  box(m.trim, ex, top - 0.04, (ez + front) / 2, 0.88, 0.08, ez - front + 0.04);
  box(m.door, ex, bottom + (height - 0.08) / 2, ez - 0.03, 0.74, height - 0.08, 0.06);
  for (const s of [-1, 0, 1]) box(m.brass, ex + s * 0.22, bottom + height / 2 - 0.04, ez + 0.008, 0.014, height - 0.24, 0.012);
  box(m.brass, ex + 0.23, 0.96, ez + 0.034, 0.028, 0.18, 0.04);
  box(m.stone, ex, 0.04, ez + 0.015, 0.98, 0.08, 0.38);
  box(m.trim, ex, 0.115, ez - 0.055, 0.9, 0.07, 0.24);
  box(m.mat, ex, 0.156, ez - 0.04, 0.62, 0.012, 0.19);
  label(m, 'open', ex, tall ? 1.66 : 1.47, ez + 0.017, 0.37, 0.093);
  box(m.metal, ex + 0.405, top - 0.2, ez + 0.05, 0.07, 0.04, 0.14);
  roundedBox(m.metal, ex + 0.405, top - 0.29, ez + 0.1, 0.15, 0.16, 0.1, 0.018, soft);
  box(m.light, ex + 0.405, top - 0.3, ez + 0.157, 0.1, 0.1, 0.014);
  box(m.signEdge, ex + 0.6, 1.68, front + 0.014, 0.27, 0.145, 0.028);
  label(m, record ? 'numberA' : 'numberB', ex + 0.6, 1.68, front + 0.032, 0.24, 0.12);
  box(m.signEdge, ex - 0.64, 1.68, front + 0.014, 0.33, 0.1, 0.028);
  label(m, 'hours', ex - 0.64, 1.68, front + 0.032, 0.3, 0.075);
}

function rearDoor(m, x, back) {
  local(x, back, 180, () => {
    box(m.door, 0, 0.905, 0.105, 0.65, 1.45, 0.06);
    for (const s of [-1, 1]) box(m.trim, s * 0.365, 0.965, 0.045, 0.08, 1.57, 0.08);
    box(m.trim, 0, 1.71, 0.045, 0.81, 0.08, 0.08);
    for (const s of [-1, 0, 1]) box(m.brass, s * 0.2, 0.905, 0.143, 0.012, 1.23, 0.012);
    box(m.brass, 0.2, 0.94, 0.18, 0.035, 0.12, 0.045);
    box(m.stone, 0, 0.04, 0.11, 0.86, 0.08, 0.22);
    box(m.trim, 0, 0.115, 0.07, 0.76, 0.07, 0.14);
    box(m.metal, 0, 1.84, 0.06, 0.26, 0.1, 0.12);
    box(m.light, 0, 1.825, 0.127, 0.19, 0.045, 0.014);
    label(m, 'delivery', 0.77, 1.28, 0.017, 0.42, 0.105);
  });
}

function canopy(m, cx, cz, bw, bd, front, tall) {
  const top = tall ? 2.28 : 2.08, depth = tall ? 1.35 : 0.9, width = bw + (tall ? 0.45 : 0.2);
  const z = front + (tall ? 0.65 : 0.43);
  box(m.canopy, cx, top - 0.065, z, width, 0.13, depth);
  for (let i = 0; i < Math.floor(width / 0.34); i++) box(m.stripe, cx - width / 2 + 0.17 + i * 0.34, top + 0.003, z, 0.07, 0.006, depth - 0.016);
  box(m.canopy, cx, top - 0.145, z + depth / 2 - 0.024, width, 0.07, 0.048);
  if (tall) {
    for (const s of [-1, 1]) {
      const px = cx + s * (bw / 2 + 0.125), pz = front + 1.225;
      box(m.wood, px, 1.075, pz, 0.1, 2.15, 0.1);
      box(m.brass, px, 0.075, pz, 0.104, 0.15, 0.104);
    }
    box(m.canopy, cx + bw / 2 + 0.2, 2.215, cz, 0.65, 0.13, bd + 0.25);
  } else {
    for (const s of [-1, 1]) {
      box(m.metal, cx + s * (bw / 2 - 0.08), 1.86, front + 0.22, 0.035, 0.04, 0.46);
      box(m.metal, cx + s * (bw / 2 - 0.08), 1.92, front + 0.016, 0.035, 0.2, 0.035);
    }
  }
}

function standingSign(m, cx, front, tall, record) {
  const z = front + 0.395, bottom = tall ? 2.33 : 2.17;
  box(m.signEdge, cx, bottom + 0.375, z, 1.65, 0.75, 0.09);
  label(m, (record ? 'record' : 'toy') + (tall ? 'B' : 'A'), cx, bottom + 0.375, z + 0.052, 1.59, 0.69, '+z', true);
  for (const s of [-1, 1]) {
    box(m.metal, cx + s * 0.56, bottom + 0.13, (z + front) / 2, 0.035, 0.04, z - front);
    box(m.metal, cx + s * 0.56, bottom - 0.055, z, 0.035, 0.12, 0.04);
  }
}

function landmark(m, x, z, record) {
  box(m.stone, x, 0.05, z, record ? 0.66 : 0.78, 0.1, 0.2);
  box(m.metal, x, 0.35, z - 0.025, 0.035, 0.5, 0.035);
  if (record) {
    for (const s of [-1, 1]) {
      disc(m.trim, x + s * 0.17, 0.7 + (s + 1) * 0.0375, z, 0.135, 0.035, 16);
      box(m.trim, x + s * 0.17 + 0.075, 1 + (s + 1) * 0.0375, z - 0.02, 0.0675, 0.525, 0.035);
    }
    const bar = box(m.trim, x + 0.075, 1.26, z - 0.02, 0.405, 0.075, 0.035);
    transform(bar, { rotZ: 12, about: [x + 0.075, 1.26, z - 0.02] });
  } else {
    // Keep the original pale triangular toy pennant and its gold circular badge.
    const p = decal(m.trim, x, 0.89, z, 0.75, 0.675, '+z');
    p.positions = [x - 0.375, 0.55, z, x + 0.375, 0.55, z, x, 1.225, z];
    p.normals = [0, 0, 1, 0, 0, 1, 0, 0, 1]; p.uvs = [0, 1, 1, 1, 0.5, 0]; p.indices = [0, 1, 2];
    disc(m.brass, x + 0.19, 1.075, z + 0.032, 0.1275, 0.035, 16);
  }
}

function merchandise(m, x, z, record, tall) {
  const width = tall ? 0.92 : 0.8;
  for (const s of [-1, 1]) box(m.metal, x + s * (width / 2 - 0.09), 0.2, z, 0.045, 0.4, 0.24);
  roundedBox(m.wood, x, 0.47, z, width, 0.26, 0.3, 0.02, soft);
  box(m.soil, x, 0.605, z, width - 0.07, 0.014, 0.24);
  for (let i = 0; i < 4; i++) {
    const xx = x - width * 0.36 + i * width * 0.24;
    if (record) {
      const height = 0.25 + i % 2 * 0.07;
      box(m.stock[i], xx, 0.61 + height / 2, z, width * 0.2, height, 0.11);
      disc(m.metal, xx, 0.73 + i % 2 * 0.035, z + 0.061, 0.055, 0.012, 10);
      disc(m.brass, xx, 0.73 + i % 2 * 0.035, z + 0.072, 0.018, 0.012, 8);
    } else {
      box(m.stock[i], xx, 0.68, z, 0.14, 0.14, 0.14);
      if (i % 2) box(m.stock[(i + 1) % 4], xx, 0.82, z, 0.12, 0.14, 0.12);
      else disc(m.brass, xx, 0.68, z + 0.079, 0.03, 0.01, 8);
    }
  }
  label(m, record ? 'records' : 'toys', x, 0.47, z + 0.156, width - 0.07, 0.17);
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.4, 0.21, z, 0.045, 0.42, 0.26);
    box(m.metal, x + s * 0.4, 0.53, z - 0.11, 0.045, 0.4, 0.04);
  }
  for (const dz of [-0.1, 0, 0.1]) box(m.wood, x, 0.44, z + dz, 1.02, 0.055, 0.087);
  for (const y of [0.58, 0.72]) box(m.wood, x, y, z - 0.11, 1.02, 0.11, 0.045);
}

function benchDisplay(m, x, z, record) {
  if (record) {
    // A sleeve satchel rests on the bench with an open handle and visible record.
    roundedBox(m.stock[0], x, 0.598, z, 0.24, 0.26, 0.13, 0.015, soft);
    for (const s of [-1, 1]) box(m.wood, x + s * 0.072, 0.76, z, 0.018, 0.09, 0.018);
    box(m.wood, x, 0.805, z, 0.162, 0.018, 0.018);
    box(m.curtain, x, 0.652, z + 0.073, 0.195, 0.19, 0.018);
    disc(m.metal, x, 0.655, z + 0.09, 0.07, 0.018, 12);
    disc(m.brass, x, 0.655, z + 0.104, 0.019, 0.012, 8);
  } else {
    // A little wooden engine and coach make the toy shop legible from the street.
    box(m.wood, x, 0.479, z, 0.51, 0.023, 0.2);
    box(m.stock[0], x - 0.1, 0.565, z, 0.25, 0.09, 0.13);
    box(m.stock[1], x - 0.16, 0.65, z, 0.105, 0.11, 0.13);
    box(m.slate, x - 0.16, 0.711, z, 0.14, 0.025, 0.15);
    box(m.trim, x - 0.16, 0.657, z + 0.071, 0.062, 0.06, 0.012);
    box(m.brass, x - 0.02, 0.637, z, 0.035, 0.07, 0.035);
    box(m.stock[3], x + 0.17, 0.573, z, 0.14, 0.1, 0.13);
    box(m.brass, x + 0.065, 0.54, z, 0.08, 0.025, 0.025);
    for (const dx of [-0.18, -0.02, 0.17]) for (const s of [-1, 1]) disc(m.metal, x + dx, 0.53, z + s * 0.072, 0.04, 0.022, 8);
  }
}

function sidePoster(m, left, z, record) {
  local(left, z, -90, () => {
    const w = record ? 0.62 : 0.4, h = record ? 0.25 : 0.45;
    box(m.signEdge, 0, 1.24, 0.018, w + 0.06, h + 0.06, 0.036);
    label(m, record ? 'poster' : 'toyMenu', 0, 1.24, 0.04, w, h);
  });
}

function plant(m, x, z, radius = 0.14) {
  cylinder(m.pot, x, 0.125, z, radius, 0.25, { seg: 8, res: 16 });
  cylinder(m.pot, x, 0.265, z, radius + 0.015, 0.04, { seg: 8, res: 16 });
  cylinder(m.soil, x, 0.289, z, radius - 0.02, 0.008, { seg: 8, res: 16 });
  box(m.wood, x, 0.39, z, 0.025, 0.21, 0.025);
  for (let i = 0; i < 3; i++) roundedBox(m.leaves, x + (i - 1) * 0.06, 0.46 + i * 0.045, z + i % 2 * 0.04, 0.23, 0.23, 0.23, 0.065, soft);
  for (const s of [-1, 1]) box(m.stock[0], x + s * 0.09, 0.56, z + 0.04, 0.06, 0.055, 0.06);
}

function board(m, x, z, record) {
  let shift = 0;
  for (const s of [-1, 1]) {
    const p = box(m.wood, x, 0.42, z, 0.4, 0.84, 0.045);
    transform(p, { rotX: -s * 12, about: [x, 0.84, z] });
    const up = -p.box.min[1]; transform(p, { move: [0, up, 0] });
    if (s === 1) shift = up;
  }
  const p = label(m, record ? 'recordMenu' : 'toyMenu', x, 0.48, z + 0.028, 0.34, 0.52);
  transform(p, { rotX: -12, about: [x, 0.84, z], move: [0, shift, 0] });
}

function ac(m, x, back, y) {
  local(x, back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * 0.26, y - 0.24, 0.09, 0.035, 0.035, 0.18);
      box(m.metal, s * 0.26, y - 0.15, 0.018, 0.035, 0.2, 0.035);
    }
    roundedBox(m.trim, 0, y, 0.1, 0.8, 0.45, 0.16, 0.025, soft);
    disc(m.metal, -0.16, y, 0.188, 0.155, 0.014);
    disc(m.steel, -0.16, y, 0.2, 0.043, 0.012, 8);
    for (let i = -2; i <= 2; i++) box(m.steel, -0.16, y + i * 0.052, 0.213, 0.26, 0.01, 0.01);
    for (let i = 0; i < 5; i++) box(m.metal, 0.23, y - 0.13 + i * 0.065, 0.19, 0.19, 0.012, 0.01);
    box(m.trim, 0.44, y - 0.31, 0.032, 0.028, 0.59, 0.035);
  });
}

function drainpipe(m, x, back, top) {
  cylinder(m.metal, x, top / 2, back - 0.06, 0.03, top, { seg: 8, res: 16 });
  for (const y of [0.35, top - 0.25]) box(m.steel, x, y, back - 0.035, 0.075, 0.03, 0.075);
  box(m.metal, x, 0.05, back - 0.1, 0.06, 0.06, 0.14);
  box(m.metal, x, top - 0.025, back - 0.105, 0.06, 0.06, 0.15);
}

function serviceDetails(m, cx, back, bw) {
  local(cx, back, 180, () => {
    for (let i = 0; i < 2; i++) {
      const x = bw * 0.05 - i * 0.34;
      roundedBox(i ? m.pot : m.door, x, 0.23, 0.11, 0.26, 0.46, 0.19, 0.025, soft);
      box(m.metal, x, 0.473, 0.11, 0.28, 0.035, 0.21);
      label(m, i ? 'paper' : 'recycle', x, 0.25, 0.212, 0.19, 0.14);
    }
    const x = -bw * 0.25;
    box(m.steel, x, 0.89, 0.036, 0.2, 0.3, 0.072);
    box(m.metal, x, 0.95, 0.078, 0.13, 0.1, 0.014);
    box(m.glass, x, 0.95, 0.09, 0.09, 0.06, 0.01);
    box(m.metal, x, 0.43, 0.024, 0.025, 0.63, 0.035);
    box(m.door, x - 0.36, 0.86, 0.05, 0.26, 0.25, 0.1);
    box(m.metal, x - 0.36, 1, 0.063, 0.29, 0.035, 0.126);
    box(m.metal, x - 0.36, 0.92, 0.108, 0.17, 0.023, 0.014);
  });
}

function flowerBox(m, x, front) {
  box(m.pot, x, 3.05, front + 0.17, 0.67, 0.15, 0.22);
  box(m.soil, x, 3.13, front + 0.17, 0.6, 0.01, 0.16);
  for (const s of [-1, 1]) box(m.metal, x + s * 0.24, 2.99, front + 0.1, 0.035, 0.035, 0.2);
  for (let i = 0; i < 5; i++) {
    box(m.leaves, x - 0.25 + i * 0.125, 3.17, front + 0.17, 0.1, 0.075, 0.11);
    box(m.stock[i % 4], x - 0.25 + i * 0.125, 3.215, front + 0.17, 0.055, 0.045, 0.055);
  }
}

function tallRoof(m, row, cx, cz, bw, bd) {
  const rw = bw * 0.36, rd = bd * 0.55, rx = cx - bw * 0.25, rz = cz - bd * 0.2;
  box(m.slate, cx, 4.195, cz, bw + 0.4, 0.13, bd + 0.4);
  for (const s of [-1, 1]) {
    box(m.wall, cx + s * (bw / 2 + 0.2), 4.27, cz, 0.1, 0.28, bd + 0.4);
    box(m.wall, cx, 4.27, cz + s * (bd / 2 + 0.2), bw + 0.4, 0.28, 0.1);
  }
  box(m.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
  box(m.wall, rx, 4.625, rz, rw, 0.65, rd);
  box(m.metal, rx, 4.61, rz + rd / 2 + 0.016, 0.56, 0.25, 0.032);
  for (let i = 0; i < 4; i++) box(m.steel, rx, 4.53 + i * 0.052, rz + rd / 2 + 0.039, 0.48, 0.016, 0.014);
  prism(m.roof, m.slate, rx, 4.95, rz, rw + 0.4, rd + 0.4, 0.7, { ridge: 'x', slab: 0.1, res: 0, uv: 1.8 });
  for (const s of [-1, 1]) box(m.slate, rx, 4.9, rz + s * (rd / 2 + 0.2), rw + 0.4, 0.12, 0.09);
  const ridgeY = row.h - Math.sqrt(3) * 0.025;
  const cap = cylinder(m.slate, rx, ridgeY, rz, 0.05, rw + 0.4, { axis: 'x', seg: 6, res: 16 });
  transform(cap, { rotX: 30, about: [rx, ridgeY, rz] });
  const tx = cx + bw * 0.29, tz = cz - bd * 0.22;
  for (const s of [-1, 1]) box(m.metal, tx + s * 0.22, 4.33, tz, 0.05, 0.14, 0.45);
  cylinder(m.tank, tx, 4.72, tz, 0.31, 0.64, { seg: 12, res: 16 });
  for (const y of [4.43, 4.72, 5.01]) cylinder(m.steel, tx, y, tz, 0.318, 0.027, { seg: 12, res: 16 });
  cylinder(m.metal, tx, 5.065, tz, 0.13, 0.05, { seg: 10, res: 16 });
  box(m.trim, tx + 0.323, 4.6, tz, 0.035, 0.69, 0.035);
  box(m.metal, cx + 0.15, 4.39, cz + bd * 0.25, 0.72, 0.26, 0.4);
  box(m.steel, cx + 0.15, 4.535, cz + bd * 0.25, 0.78, 0.03, 0.46);
}

export default async function make(row) {
  const record = row.name.includes('음반'), tall = row.h > 4;
  const { w: W, d: D } = row, cx = tall ? -0.1375 : 0, cz = tall ? -0.5375 : -0.315;
  const bw = W - (tall ? 0.775 : 0.5), bd = D - (tall ? 1.575 : 1.13), top = tall ? 4.13 : 2.63;
  const front = cz + bd / 2, back = cz - bd / 2, left = cx - bw / 2, right = cx + bw / 2;
  const materials = [], m = {};
  const mat = (name, color, extra = {}) => { const i = materials.length; materials.push({ name, color, ...extra }); return i; };
  m.wall = mat('Flat warm colored shop render', linear(record
    ? (tall ? mix(PALETTE.peach, PALETTE.cream, 0.18) : mix(PALETTE.butter, PALETTE.cream, 0.45))
    : (tall ? mix(PALETTE.blush, PALETTE.peach, 0.45) : mix(PALETTE.butter, PALETTE.cream, 0.2))));
  m.trim = mat('Original golden cream joinery', [0.94731, 0.87137, 0.70838, 1]);
  m.stone = mat('Original honey stone plinth and steps', [0.57758, 0.521, 0.41254, 1]);
  m.slate = mat('Original dark slate roof and gable ends', [0.12214, 0.17789, 0.20156, 1]);
  m.roof = mat('Dark slate with quiet shingle courses', [0.12214, 0.17789, 0.20156, 1], { texture: 3 });
  m.canopy = mat('Original full width sage or terracotta canopy', tall ? [0.48515, 0.15896, 0.08866, 1] : [0.28315, 0.36625, 0.18116, 1]);
  m.stripe = mat('Narrow cream canopy stripes', linear(mix(PALETTE.cream, tall ? PALETTE.clay : PALETTE.sage, 0.4)));
  m.door = mat('Dark saturated painted doors', tall ? linear(record ? mix(PALETTE.navy, PALETTE.charcoal, 0.22) : mix(PALETTE.lilac, PALETTE.charcoal, 0.6)) : [0.13843, 0.26225, 0.22697, 1]);
  m.glass = mat('Clean original flat opaque jade glass', [0.3467, 0.62396, 0.55834, 1]);
  m.curtain = mat('Warm interior curtain edges', linear(PALETTE.cream));
  m.wood = mat('Oiled oak display boxes posts and bench', [1, 1, 1, 1], { texture: 2 });
  m.metal = mat('Charcoal metal brackets drains and equipment', linear(PALETTE.charcoal));
  m.steel = mat('Dull steel fittings', linear(PALETTE.steel));
  m.brass = mat('Golden brass door and toy fittings', linear(PALETTE.brass));
  m.signEdge = mat('Deep painted standing sign casing', linear(tall ? (record ? PALETTE.navy : mix(PALETTE.lilac, PALETTE.charcoal, 0.45)) : mix(PALETTE.teal, PALETTE.charcoal, 0.3)));
  m.sign = mat('Shared Korean shop sign atlas', [1, 1, 1, 1], { texture: 0 });
  m.labels = mat('Shared neighborhood labels', [1, 1, 1, 1], { texture: 1 });
  m.display = mat('Record sleeves and toys behind jade shop windows', [1, 1, 1, 1], { texture: 4 });
  m.brick = mat('Buff brick base courses', [1, 1, 1, 1], { texture: 5 });
  m.mat = mat('Woven entrance mat', linear(mix(PALETTE.charcoal, PALETTE.sand, 0.2)));
  m.pot = mat('Terracotta pots and recycling bin', linear(PALETTE.clay));
  m.soil = mat('Potting soil and dark box interior', linear(WOODS.walnut.base.map(v => v * 0.45)));
  m.leaves = mat('Green shrub foliage', linear(mix(PALETTE.sage, PALETTE.teal, 0.5)));
  m.light = mat('Warm door lights', linear(PALETTE.butter));
  m.tank = mat('Blue rooftop water tank', linear(PALETTE.sky));
  m.stock = [PALETTE.peach, PALETTE.mint, PALETTE.butter, PALETTE.lilac].map((c, i) => mat(`Shop stock ${i}`, linear(c)));

  box(m.stone, cx, 0.1, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.wall, cx, (0.18 + top) / 2, cz, bw, top - 0.18, bd);
  box(m.brick, cx, 0.315, front + 0.009, bw, 0.27, 0.018, { uv: 1.5 });
  for (const s of [-1, 1]) box(m.trim, cx + s * (bw / 2 - 0.045), 1.14, front + 0.02, 0.09, 1.92, 0.04);
  const shopXs = [cx - bw * 0.31, cx + bw * 0.3], shopW = bw * 0.24 + 0.13;
  shopXs.forEach((x, i) => {
    window(m, x, front, 0, 1.155, shopW, 1.21, i, record);
    box(m.trim, x, 1.85, front + 0.075, shopW + 0.05, 0.11, 0.12);
    box(m.metal, x, 1.805, front + 0.141, shopW - 0.04, 0.018, 0.012);
  });
  for (const z of [cz - bd * 0.27, cz + bd * 0.22]) window(m, right, z, 90, 1.14, 0.78, 0.98, 1, record);
  if (tall) {
    for (const x of [shopXs[0], cx, shopXs[1]]) window(m, x, front, 0, 3.555, bw * 0.2 + 0.13, 0.75);
    flowerBox(m, shopXs[0], front);
    flowerBox(m, shopXs[1], front);
    tallRoof(m, row, cx, cz, bw, bd);
    label(m, 'upstairs', cx + bw * 0.29, 2.8, front + 0.018, 0.78, 0.195);
  } else hipRoof(m, W, D, cz);
  canopy(m, cx, cz, bw, bd, front, tall);
  standingSign(m, cx, front, tall, record);
  entrance(m, row.entrance.x, row.entrance.z, front, tall, record);
  rearDoor(m, cx - bw * 0.29, back);
  landmark(m, shopXs[0] - 0.08, front + 0.61, record);
  merchandise(m, shopXs[0] + 0.13, front + 0.3, record, tall);
  bench(m, shopXs[1] + 0.04, front + 0.48);
  benchDisplay(m, shopXs[1] + 0.22, front + 0.48, record);
  plant(m, right - 0.2, front + 0.65);
  sidePoster(m, left, cz + bd * 0.12, record);
  board(m, cx + 0.75, row.entrance.z - 0.07, record);
  ac(m, cx + bw * 0.23, back, tall ? 2.6 : 2.02);
  drainpipe(m, left + 0.12, back, tall ? 4.2 : top - 0.04);
  drainpipe(m, right - 0.12, back, tall ? 4.2 : top - 0.04);
  serviceDetails(m, cx, back, bw);
  if (tall) {
    box(m.metal, cx + bw * 0.23, 3.55, back - 0.019, 0.64, 0.3, 0.038);
    for (let i = 0; i < 5; i++) box(m.steel, cx + bw * 0.23, 3.43 + i * 0.055, back - 0.047, 0.55, 0.018, 0.014);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds the bundle budget`);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
