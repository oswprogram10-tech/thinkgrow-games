import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, brickTexture, drawing } from '../../style.mjs';

// L10 craft workshops. The two open bays, 140 mm posts, roof profiles, and B's
// low right-hand annex follow the original shells, in catalog coordinates.
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const css = c => `rgb(${c.join(',')})`;
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
const soft = (m, x, y, z, w, h, d, r = 0.025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function polygon(material, points, normal) {
  const positions = points.flat(), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions, normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: {
      min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
    },
  };
  allParts().push(part);
  return part;
}

function beam(m, a, b, thickness = 0.045) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(m, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), thickness);
  transform(p, {
    rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI,
    rotX: Math.atan2(dz, dy) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return p;
}

function atlas(m, x, y, z, w, h, facing, rect) {
  const p = decal(m, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return p;
}

const signRect = i => [(i % 2) / 2, Math.floor(i / 2) / 4, 1 / 2, 1 / 4];
const tagRect = i => [(i % 4) / 4, 1 / 2 + Math.floor(i / 4) / 4, 1 / 4, 1 / 4];

async function finishes(craft, expanded) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => {
    M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  };
  const tex = async (name, texture) => {
    textures.push(await texture);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const metal = craft === 'metal';
  color('wall', metal ? (expanded ? P.mint : P.butter) : (expanded ? P.lilac : P.peach), 0.94);
  color('inside', P.ivory);
  color('trim', P.cream);
  color('roof', metal ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.clay), 0.42);
  color('seam', metal ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.clay), 0.55);
  color('accent', metal ? (expanded ? P.clay : P.teal) : (expanded ? P.navy : P.teal), 0.8);
  color('floor', P.sand, 0.85);
  color('steel', P.steel, 0.60);
  color('dark', P.charcoal, 0.60);
  color('brass', P.brass, 0.9);
  color('leaf', P.sage, 0.67);
  color('leafLight', P.mint, 0.72);
  color('pot', P.clay);
  color('light', P.butter);
  color('white', P.white);
  color('mint', P.mint);
  color('peach', P.peach);
  color('blush', P.blush);
  color('sky', P.sky);
  color('lilac', P.lilac);
  // These original opaque green panes deliberately stay flat and untextured.
  M.glass = materials.push({ name: 'original clean green glazing', color: [0.347, 0.624, 0.558, 1] }) - 1;
  await tex('wood', woodTexture('oak', { size: 128, marks: false }));
  await tex('brick', brickTexture(P.clay, { size: 128, rows: 8, mortar: P.cream }));
  const signs = [
    ['금속공예 공방', '두드리고 다듬는 우리 동네', P.teal],
    ['금속공예 공방', '금속 작업실 · 함께 만드는 시간', P.navy],
    ['직조체험관', '실 한 올로 엮는 나만의 무늬', P.clay],
    ['직조체험관', '색실 공방 · 직조와 배움', P.teal],
  ];
  const tags = ['영업중', '체험 안내', '안전 안경', '12-3', '배움 공방', '분리수거', '실과 색', '수작업'];
  await tex('labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">` +
    signs.map(([title, sub, c], i) => {
      const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
      return `<rect x="${x}" y="${y}" width="256" height="64" fill="${css(c.map(v => Math.round(v * 0.65)))}"/>` +
        `<rect x="${x + 4}" y="${y + 4}" width="248" height="56" rx="3" fill="none" stroke="${css(P.cream)}"/>` +
        `<text x="${x + 128}" y="${y + 32}" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="${css(P.ivory)}">${title}</text>` +
        `<text x="${x + 128}" y="${y + 49}" font-family="WenQuanYi Zen Hei" font-size="10" text-anchor="middle" fill="${css(P.cream)}">${sub}</text>`;
    }).join('') + tags.map((t, i) => {
      const x = i % 4 * 128, y = 128 + Math.floor(i / 4) * 64;
      return `<rect x="${x}" y="${y}" width="128" height="64" fill="${css(P.cream)}"/>` +
        `<rect x="${x + 3}" y="${y + 3}" width="122" height="58" rx="4" fill="none" stroke="${css(P.teal)}" stroke-width="3"/>` +
        `<text x="${x + 64}" y="${y + 40}" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="${css(P.navy)}">${t}</text>`;
    }).join('') + '</svg>', 512, 256));
  await tex('woven', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${css(P.cream)}"/>` +
    [0, 32, 64, 96].map((x, i) => `<rect x="${x}" width="16" height="128" fill="${css([P.teal, P.peach, P.lilac, P.butter][i])}"/><rect y="${x + 12}" width="128" height="9" fill="${css([P.clay, P.teal, P.blush, P.navy][i])}" opacity="0.65"/>`).join('') +
    '</svg>', 128, 128));
  return { materials, textures, M };
}

function gable(row, M, roofFront, roofBack) {
  const a = row.w / 2, ridge = (roofFront + roofBack) / 2;
  const top = row.h - 0.0683, eave = 3.33, t = 0.08;
  for (const z of [roofBack, roofFront]) {
    const s = z === roofBack ? -1 : 1;
    const n = [0, Math.abs(z - ridge), s * (top - eave)];
    const l = Math.hypot(...n);
    const quad = [[-a, eave, z], [a, eave, z], [a, top, ridge], [-a, top, ridge]];
    if (s < 0) quad.reverse();
    polygon(M.roof, quad, n.map(v => v / l));
    polygon(M.roof, [...quad].reverse().map(p => [p[0], p[1] - t, p[2]]), [0, -1, 0]);
    for (const x of [-a, a]) {
      const p = [[x, eave - t, z], [x, eave, z], [x, top, ridge], [x, top - t, ridge]];
      if (x > 0) p.reverse();
      polygon(M.roof, p, [Math.sign(x), 0, 0]);
    }
    box(M.roof, 0, eave - 0.05, z, row.w, 0.12, 0.09);
    for (let x = -a + 0.38; x < a - 0.2; x += 0.62)
      beam(M.seam, [x, eave + 0.012, z], [x, top + 0.012, ridge], 0.018);
  }
  tube(M.roof, 0, row.h - 0.045, ridge, 0.045, row.w, 'x', 8);
  // Original gable ends close the sides above the three full-height walls.
  for (const x of [-a + 0.15, a - 0.15]) {
    let pts = [[x, eave - 0.08, roofBack + 0.12], [x, eave - 0.08, roofFront - 0.12], [x, top - 0.08, ridge]];
    if (x > 0) pts = pts.reverse();
    polygon(M.wall, pts, [Math.sign(x), 0, 0]);
  }
}

function barrel(row, M, cx, roofW, front, back) {
  const a = roofW / 2, rise = 0.9, radius = (a * a + rise * rise) / (2 * rise);
  const y = x => row.h - radius + Math.sqrt(radius * radius - x * x);
  const n = x => [x / radius, Math.sqrt(radius * radius - x * x) / radius, 0];
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const x0 = -a + i / segments * roofW, x1 = -a + (i + 1) / segments * roofW;
    const y0 = y(x0), y1 = y(x1);
    const top = polygon(M.roof, [[cx + x0, y0, back], [cx + x0, y0, front], [cx + x1, y1, front], [cx + x1, y1, back]], n((x0 + x1) / 2));
    top.normals = [...n(x0), ...n(x0), ...n(x1), ...n(x1)];
    polygon(M.roof, [[cx + x0, y0 - 0.08, front], [cx + x0, y0 - 0.08, back], [cx + x1, y1 - 0.08, back], [cx + x1, y1 - 0.08, front]], [0, -1, 0]);
    for (const z of [back, front]) {
      let pts = [[cx + x0, 3.75, z], [cx + x1, 3.75, z], [cx + x1, y1 - 0.012, z], [cx + x0, y0 - 0.012, z]];
      if (z === back) pts = pts.reverse();
      polygon(M.trim, pts, [0, 0, z === back ? -1 : 1]);
    }
    if (i % 2 === 1) box(M.seam, cx + x0, y0, (front + back) / 2, 0.018, 0.010, front - back);
  }
  for (const x of [cx - a + 0.035, cx + a - 0.035])
    box(M.roof, x, 3.81, (front + back) / 2, 0.07, 0.1, front - back);
  return y;
}

function windowUnit(M, x, y, z, w, h, facing = '-z', curtain = false) {
  const start = allParts().length;
  // Local +z is outside; the pane is 8 mm behind the applied frame.
  box(M.accent, 0, y, 0, w + 0.1, h + 0.1, 0.055);
  box(M.glass, 0, y, 0.033, w, h, 0.012);
  for (const xx of [-w / 2, w / 2]) box(M.trim, xx, y, 0.056, 0.065, h + 0.08, 0.045);
  for (const yy of [y - h / 2, y + h / 2]) box(M.trim, 0, yy, 0.056, w + 0.06, 0.065, 0.045);
  box(M.trim, 0, y, 0.057, 0.035, h, 0.046);
  box(M.trim, 0, y - h / 2 - 0.055, 0.065, w + 0.18, 0.07, 0.12);
  if (curtain) {
    for (const xx of [-w * 0.39, w * 0.39]) decal(M.inside, xx, y + 0.035, 0.047, w * 0.13, h * 0.87, '+z');
    decal(M.brass, w * 0.22, y - h * 0.3, 0.048, w * 0.17, h * 0.21, '+z');
    decal(M.peach, w * 0.29, y - h * 0.34, 0.056, w * 0.12, h * 0.13, '+z');
  }
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 0, z] });
}

function door(row, M, expanded) {
  const { x, z } = row.entrance, base = 0.18, h = expanded ? 1.92 : 2.0;
  const w = expanded ? 0.62 : 0.72;
  // The door face itself is exactly on the catalog entrance, facing +z.
  box(M.accent, x, base + h / 2, z - 0.045, w, h, 0.09);
  for (const sx of [-1, 1]) box(M.trim, x + sx * (w / 2 + 0.045), base + h / 2, z - 0.065, 0.08, h + 0.08, 0.16);
  box(M.trim, x, base + h + 0.035, z - 0.065, w + 0.16, 0.09, 0.16);
  for (const xx of [-0.22, 0, 0.22]) box(M.wood, x + xx * w / 0.72, base + h / 2, z + 0.004, 0.018, h - 0.22, 0.008);
  tube(M.brass, x + w * 0.32, 1.08, z + 0.027, 0.018, 0.23, 'y');
  for (const yy of [0.98, 1.18]) box(M.brass, x + w * 0.32, yy, z + 0.013, 0.026, 0.026, 0.026);
  box(M.floor, x, 0.04, z - 0.12, w + 0.25, 0.08, 0.33);
  box(M.trim, x, 0.12, z - 0.17, w + 0.14, 0.08, 0.24);
  atlas(M.labels, x - 0.08, 1.55, z + 0.009, 0.30, 0.15, '+z', tagRect(0));
  const py = expanded ? 2.32 : 2.5;
  box(M.accent, x, py, z - 0.075, 0.47, 0.22, 0.16);
  atlas(M.labels, x, py, z + 0.009, 0.44, 0.20, '+z', tagRect(3));
  // Wall-mounted warm light and a narrow fabric canopy, within the roof envelope.
  const lx = expanded ? x + 0.57 : x + 0.49;
  box(M.dark, lx, 2.02, z - 0.075, 0.09, 0.24, 0.17);
  box(M.light, lx, 2.02, z + 0.018, 0.07, 0.15, 0.025);
  box(M.accent, x, expanded ? 2.59 : 2.76, z - 0.075, w + 0.24, 0.065, 0.22);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.trim : M.accent, x - (w + 0.24) / 2 + (i + 0.5) * (w + 0.24) / 6, expanded ? 2.54 : 2.71, z + 0.029, (w + 0.24) / 6 - 0.004, 0.07, 0.022);
  // Shallow letterbox bolted to the original left jamb/annex wall.
  const mx = x - 0.56;
  box(M.accent, mx, 1.26, z + 0.015, 0.18, 0.28, 0.030);
  box(M.trim, mx, 1.41, z + 0.015, 0.18, 0.025, 0.040);
  box(M.dark, mx, 1.34, z + 0.034, 0.12, 0.022, 0.008);
  atlas(M.labels, mx, 1.23, z + 0.037, 0.14, 0.07, '+z', tagRect(4));
}

function plant(M, x, z, size = 1, base = 0.18) {
  tube(M.pot, x, base + 0.13 * size, z, 0.15 * size, 0.26 * size);
  tube(M.trim, x, base + 0.255 * size, z, 0.165 * size, 0.045 * size);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.09 * size;
    tube(M.leaf, xx, base + 0.4 * size, z, 0.018 * size, 0.32 * size);
    soft(i % 2 ? M.leafLight : M.leaf, xx, base + (0.49 + i * 0.04) * size, z, 0.18 * size, 0.22 * size, 0.17 * size, 0.065 * size);
  }
}

function bench(M, x, z, w = 1.25) {
  for (const xx of [x - w * 0.35, x + w * 0.35]) {
    box(M.accent, xx, 0.36, z, 0.07, 0.36, 0.40);
    box(M.accent, xx, 0.68, z - 0.16, 0.05, 0.55, 0.055);
  }
  for (const zz of [-0.12, 0, 0.12]) box(M.wood, x, 0.55, z + zz, w, 0.055, 0.105);
  for (const yy of [0.75, 0.89]) box(M.wood, x, yy, z - 0.16, w, 0.1, 0.045);
}

function worktable(M, x, z, width = 1.65) {
  box(M.wood, x, 1.02, z, width, 0.1, 0.8, { uv: 0.65 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(M.accent, x + sx * (width / 2 - 0.11), 0.58, z + sz * 0.28, 0.07, 0.80, 0.07);
  box(M.wood, x, 0.38, z, width - 0.15, 0.06, 0.62);
  return 1.07;
}

function metalInterior(M, cx, bodyW, front, back, expanded) {
  const left = cx - bodyW * 0.24, right = cx + bodyW * 0.24;
  const z = front - 1.15;
  worktable(M, left, z);
  // Bench vise, steel workpiece, hammer, and a pair of brass stock rods.
  box(M.steel, left - 0.45, 1.12, z + 0.15, 0.38, 0.10, 0.23);
  for (const xx of [-0.12, 0.12]) box(M.dark, left - 0.45 + xx, 1.24, z + 0.12, 0.10, 0.20, 0.22);
  tube(M.brass, left - 0.45, 1.2, z + 0.29, 0.016, 0.45, 'x');
  box(M.steel, left + 0.22, 1.1, z - 0.05, 0.48, 0.045, 0.33);
  beam(M.wood, [left + 0.17, 1.12, z + 0.17], [left + 0.42, 1.12, z + 0.02], 0.045);
  box(M.steel, left + 0.42, 1.15, z + 0.02, 0.18, 0.09, 0.09);
  for (const xx of [0.15, 0.30]) tube(M.brass, left + xx, 0.49, z, 0.035, 0.6, 'z');
  // An anvil on its own timber block remains a separate piece from the bench.
  tube(M.wood, right - 0.25, 0.48, z + 0.10, 0.28, 0.60, 'y', 10);
  box(M.dark, right - 0.25, 0.82, z + 0.10, 0.55, 0.10, 0.37);
  box(M.steel, right - 0.25, 0.98, z + 0.10, 0.25, 0.25, 0.24);
  box(M.steel, right - 0.22, 1.14, z + 0.10, 0.68, 0.12, 0.30);
  polygon(M.steel, [[right + 0.12, 1.20, z - 0.05], [right + 0.48, 1.14, z + 0.10], [right + 0.12, 1.20, z + 0.25]], [0, 1, 0]);
  // Compact forge and its attached extraction hood on the rear wall.
  const fz = back + 0.65;
  box(M.brick, right, 0.67, fz, 1.25, 0.98, 0.62, { uv: 0.8 });
  box(M.dark, right, 0.95, fz + 0.32, 0.78, 0.38, 0.025);
  box(M.light, right, 0.90, fz + 0.337, 0.52, 0.16, 0.014);
  box(M.pot, right, 0.85, fz + 0.347, 0.30, 0.07, 0.012);
  box(M.dark, right, 1.44, fz, 1.35, 0.16, 0.78);
  box(M.steel, right, 1.72, fz, 0.62, 0.43, 0.45);
  tube(M.steel, right, 2.48, fz, 0.12, 1.14);
  // A real tool rail and five silhouettes sit against the inner rear wall.
  box(M.wood, left, 1.94, back + 0.16, 1.7, 1.08, 0.055);
  for (let i = 0; i < 5; i++) {
    const x = left - 0.65 + i * 0.32;
    box(M.brass, x, 2.10, back + 0.22, 0.045, 0.045, 0.10);
    box(M.wood, x, 1.90, back + 0.24, 0.045, 0.38, 0.05);
    box(M.steel, x, 2.08, back + 0.24, i % 2 ? 0.10 : 0.24, 0.12, 0.08);
  }
  if (expanded) {
    worktable(M, right + 0.25, front - 2.25, 1.30);
    box(M.accent, right + 0.20, 1.22, front - 2.28, 0.25, 0.30, 0.23);
    box(M.steel, right + 0.20, 1.55, front - 2.28, 0.11, 0.40, 0.12);
    box(M.accent, right + 0.30, 1.76, front - 2.28, 0.42, 0.15, 0.28);
    tube(M.steel, right + 0.47, 1.50, front - 2.28, 0.025, 0.38);
  }
}

function loom(M, x, z, expanded) {
  const w = expanded ? 1.72 : 1.52;
  for (const sx of [-1, 1]) {
    box(M.wood, x + sx * w / 2, 1.18, z, 0.085, 2.0, 0.10);
    box(M.wood, x + sx * w / 2, 0.25, z, 0.12, 0.14, 1.0);
    beam(M.wood, [x + sx * w / 2, 0.35, z - 0.4], [x + sx * w / 2, 1.35, z], 0.065);
  }
  for (const yy of [0.58, 1.98]) tube(M.wood, x, yy, z, 0.075, w + 0.16, 'x');
  box(M.woven, x, 1.07, z + 0.024, w - 0.16, 0.85, 0.025, { uv: 0.6 });
  for (let i = 0; i < 11; i++) box(M.trim, x - w * 0.43 + i * w * 0.86 / 10, 1.71, z + 0.035, 0.012, 0.53, 0.012);
  box(M.wood, x, 1.45, z + 0.085, w + 0.04, 0.06, 0.10);
  box(M.brass, x + 0.20, 1.07, z + 0.061, 0.29, 0.045, 0.05);
  box(M.wood, x, 0.27, z + 0.28, w, 0.08, 0.08);
  for (const sx of [-1, 1]) box(M.wood, x + sx * 0.22, 0.32, z + 0.28, 0.12, 0.065, 0.45);
  bench(M, x, z + 0.71, w - 0.20);
}

function weavingInterior(M, cx, bodyW, front, back, expanded) {
  const left = cx - bodyW * 0.24, right = cx + bodyW * 0.24;
  loom(M, left, front - 1.55, expanded);
  loom(M, right, front - 1.55, expanded);
  // Wall cubbies full of separate, softly coloured yarn cones.
  const sz = back + 0.23;
  box(M.accent, cx, 1.38, sz, 2.25, 1.85, 0.25);
  for (const yy of [0.54, 1.10, 1.66, 2.22]) box(M.wood, cx, yy, sz + 0.14, 2.30, 0.06, 0.36);
  for (const xx of [-1.08, -0.36, 0.36, 1.08]) box(M.wood, cx + xx, 1.38, sz + 0.14, 0.055, 1.80, 0.36);
  const colors = [M.mint, M.peach, M.sky, M.lilac, M.blush, M.light];
  for (let i = 0; i < 9; i++) {
    const xx = cx - 0.73 + (i % 3) * 0.73, yy = 0.57 + Math.floor(i / 3) * 0.56;
    tube(M.wood, xx, yy + 0.18, sz + 0.17, 0.10, 0.36, 'y', 6);
    tube(colors[i % colors.length], xx, yy + 0.15, sz + 0.17, 0.16, 0.23);
  }
  for (let i = 0; i < (expanded ? 3 : 2); i++) {
    box(M.wood, right + (i - 1) * 0.34, 2.42, sz + 0.08, 0.28, 0.045, 0.05);
    box(M.woven, right + (i - 1) * 0.34, 2.08, sz + 0.09, 0.26, 0.63, 0.018, { uv: 0.32 });
  }
  box(M.wood, left, 0.58, back + 0.85, 1.20, 0.08, 0.55);
  for (const xx of [left - 0.45, left + 0.45]) box(M.wood, xx, 0.38, back + 0.85, 0.065, 0.40, 0.45);
  for (let i = 0; i < 3; i++) box(colors[i], left, 0.66 + i * 0.08, back + 0.85, 0.80 - i * 0.10, 0.075, 0.42);
}

function annex(row, M, bodyRight, back) {
  const x = row.entrance.x, front = row.entrance.z;
  const rear = -row.d / 2 + 0.65, wallFront = front - 0.075, wallRear = rear + 0.075;
  const depth = wallFront - wallRear;
  box(M.floor, x, 0.10, (front + rear) / 2, 1.55, 0.20, front - rear);
  box(M.wall, x + 0.70, 1.28, (wallFront + wallRear) / 2, 0.15, 2.20, depth);
  box(M.wall, x - 0.70, 1.28, (wallFront + wallRear) / 2, 0.15, 2.20, depth);
  box(M.wall, x, 1.28, wallRear, 1.55, 2.20, 0.15);
  for (const sx of [-1, 1]) box(M.wall, x + sx * 0.56, 1.28, wallFront, 0.43, 2.20, 0.15);
  box(M.wall, x, 2.27, wallFront, 0.72, 0.22, 0.15);
  box(M.roof, x, 2.435, (front + rear) / 2, 1.8, 0.11, front - rear + 0.15);
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.90, 2.52, (front + rear) / 2, 0.10, 0.28, front - rear + 0.20);
  for (const zz of [front + 0.025, rear - 0.075]) box(M.trim, x, 2.52, zz, 1.8, 0.28, 0.1);
  for (const z of [rear + 0.88, front - 0.95]) {
    windowUnit(M, x + 0.775, 1.20, z, 0.60, 0.70, '+x', true);
    windowUnit(M, bodyRight - 0.14, 1.20, z, 0.60, 0.70, '-x');
  }
  for (const xx of [x - 0.35, x + 0.35]) windowUnit(M, xx, 1.25, rear - 0.006, 0.27, 0.65, '-z', true);
  // Familiar rooftop water tank on the annex, rather than a new tower.
  tube(M.steel, x, 2.77, rear + 0.70, 0.27, 0.56, 'y', 10);
  for (const yy of [2.56, 2.97]) tube(M.trim, x, yy, rear + 0.70, 0.28, 0.055, 'y', 10);
  tube(M.accent, x, 3.08, rear + 0.70, 0.16, 0.07, 'y', 10);
  tube(M.steel, x + 0.35, 2.73, rear + 0.70, 0.025, 0.51);
  tube(M.steel, x + 0.19, 2.99, rear + 0.70, 0.025, 0.32, 'x');
}

function services(row, M, cx, bodyW, front, back, wallH, expanded, craft) {
  const right = cx + bodyW / 2;
  const left = cx - bodyW / 2;
  // Drainpipes remain under the eaves, with visible wall brackets.
  for (const x of [left + 0.12, right - 0.12]) {
    const top = wallH - 0.07;
    tube(M.accent, x, (top + 0.25) / 2, back - 0.045, 0.037, top - 0.25);
    tube(M.accent, x, top - 0.035, back - 0.095, 0.037, 0.10, 'z');
    for (const yy of [0.56, 1.65, 2.78]) box(M.steel, x, yy, back - 0.015, 0.11, 0.045, 0.10);
    tube(M.accent, x, 0.27, back - 0.065, 0.037, 0.12, 'z');
  }
  // A shallow AC unit fits inside the original roof's side overhang.
  box(M.trim, left - 0.065, 1.92, back + 1.15, 0.12, 0.46, 0.70);
  tube(M.dark, left - 0.132, 1.92, back + 1.15, 0.16, 0.018, 'x', 10);
  for (let i = -2; i <= 2; i++) box(M.steel, left - 0.139, 1.92 + i * 0.055, back + 1.15, 0.013, 0.014, 0.29);
  for (const z of [back + 0.91, back + 1.39]) box(M.steel, left - 0.055, 1.66, z, 0.14, 0.07, 0.055);
  // Rear glazing and small indoor objects, distinct from the clean flat panes.
  for (const dx of [-bodyW * 0.29, bodyW * 0.04, bodyW * 0.32])
    windowUnit(M, cx + dx, 2.02, back - 0.02, 0.88, 0.74, '-z', true);
  if (!expanded) windowUnit(M, right + 0.007, 1.87, back + 1.36, 0.85, 0.92, '+x', true);
  // Open-front floor retains the two thin original gold work-bay lines.
  for (const x of [cx - bodyW / 4, cx + bodyW / 4]) box(M.brass, x, 0.195, (front + back) / 2, 0.045, 0.012, front - back - 0.38);
  box(M.wood, cx, wallH - 0.11, back + 1.30, bodyW - 0.30, 0.09, 0.10);
  for (const dx of [-bodyW / 4, bodyW / 4]) {
    box(M.dark, cx + dx, wallH - 0.37, back + 1.30, 0.025, 0.45, 0.025);
    box(M.trim, cx + dx, wallH - 0.59, back + 1.30, 0.58, 0.055, 0.22);
    box(M.light, cx + dx, wallH - 0.623, back + 1.30, 0.49, 0.012, 0.16);
  }
  // A short capped vent follows the existing roof surface. The forge duct
  // meets its underside, and every cap remains below the original ridge.
  const vx = cx + bodyW * 0.24, vz = back + 0.65;
  let roofY;
  if (expanded) {
    const a = (bodyW + 0.3) / 2, radius = (a * a + 0.81) / 1.8;
    roofY = row.h - radius + Math.sqrt(radius * radius - (vx - cx) ** 2);
  } else {
    const rear = -row.d / 2 + 0.045, ridge = -0.046;
    roofY = 3.33 + (row.h - 0.0683 - 3.33) * (vz - rear) / (ridge - rear);
  }
  const ventH = expanded ? 0.11 : 0.28;
  tube(M.steel, vx, roofY + ventH / 2 - 0.025, vz, 0.12, ventH + 0.05);
  tube(M.dark, vx, roofY + ventH + 0.018, vz, 0.17, 0.045);
  if (craft === 'metal') tube(M.steel, vx, (3.0 + roofY) / 2, vz, 0.12, roofY - 3.0);
  const px = expanded ? left + 0.43 : right - 0.38;
  plant(M, px, front - 0.38, 0.84);
  bench(M, expanded ? left + 1.16 : right - 1.10, front - 0.30, 1.05);
  // Small labelled recycling bin sits on the workshop slab, beside the opening.
  const bx = expanded ? right - 0.35 : cx + 0.44;
  soft(M.accent, bx, 0.43, front - 0.30, 0.30, 0.50, 0.30);
  box(M.dark, bx, 0.69, front - 0.30, 0.32, 0.045, 0.32);
  atlas(M.labels, bx, 0.48, front - 0.143, 0.25, 0.125, '+z', tagRect(5));
  // A compact display/menu board, supported by its two legs inside the opening.
  const sx = expanded ? cx + 0.45 : cx + 1.0;
  for (const dx of [-0.22, 0.22]) box(M.wood, sx + dx, 0.60, front - 0.56, 0.055, 0.84, 0.055);
  box(M.accent, sx, 0.80, front - 0.56, 0.55, 0.48, 0.065);
  atlas(M.labels, sx, 0.84, front - 0.522, 0.48, 0.24, '+z', tagRect(craft === 'metal' ? 2 : 6));
}

export async function makeWorkshop(row, craft) {
  const expanded = /-b-v1$/.test(row.short) || row.name.includes('확장');
  const { materials, textures, M } = await finishes(craft, expanded);
  const cx = expanded ? -0.7 : 0;
  const bodyW = row.w - (expanded ? 1.7 : 0.3);
  const front = row.d / 2 - (expanded ? 0.24 : 0.287);
  const back = -row.d / 2 + (expanded ? 0.15 : 0.18);
  const wallH = expanded ? 3.83 : 3.33;
  const depth = front - (back + 0.015), midZ = (front + back + 0.015) / 2;
  const bodyLeft = cx - bodyW / 2, bodyRight = cx + bodyW / 2;
  box(M.floor, cx, 0.09, midZ, bodyW, 0.18, depth);
  // Three enclosing walls only: both original front bays stay completely open.
  box(M.wall, cx, (wallH + 0.18) / 2, back + 0.075, bodyW, wallH - 0.18, 0.15, { res: 1.1 });
  for (const x of [bodyLeft + 0.08, bodyRight - 0.08]) box(M.wall, x, (wallH + 0.18) / 2, midZ, 0.16, wallH - 0.18, depth, { res: 1.1 });
  box(M.inside, cx, 1.55, back + 0.155, bodyW - 0.34, 2.60, 0.012);
  for (const x of [bodyLeft, cx, bodyRight]) box(M.trim, x, (wallH + 0.18) / 2, front - 0.07, 0.14, wallH - 0.18, 0.14);
  box(M.wall, cx, wallH - 0.105, front - 0.05, bodyW, 0.45, 0.15);
  for (const x of [cx - bodyW / 4, cx + bodyW / 4]) for (let i = 0; i < 3; i++)
    box(M.roof, x, wallH - 0.155 - i * 0.12, front + 0.03, bodyW / 2 - 0.25, 0.07, 0.07);
  for (const x of [bodyLeft + 0.08, bodyRight - 0.08])
    box(M.brick, x, 0.32, midZ, 0.166, 0.28, depth - 0.05, { uv: 1.2 });
  box(M.brick, cx, 0.32, back + 0.071, bodyW - 0.16, 0.28, 0.16, { uv: 1.2 });
  if (expanded) {
    barrel(row, M, cx, bodyW + 0.3, row.d / 2 - 0.09, -row.d / 2);
    annex(row, M, bodyRight, back);
  } else {
    gable(row, M, row.d / 2 - 0.137, -row.d / 2 + 0.045);
    const x = row.entrance.x;
    box(M.wall, x, 1.53, front - 0.03, 1.06, 2.70, 0.18);
    // A support/reveal brings the original inset jamb out to the catalog door.
    for (const dx of [-0.46, 0.46]) box(M.wall, x + dx, 1.24, row.entrance.z - 0.14, 0.12, 2.12, 0.28);
  }
  door(row, M, expanded);
  // Sign remains at the original central fascia position, supported on brackets.
  const signY = expanded ? 3.86 : 3.36;
  const signZ = row.d / 2 - 0.05;
  for (const dx of [-0.92, 0.92]) box(M.accent, cx + dx, signY, (signZ + front) / 2 - 0.02, 0.055, 0.30, signZ - front + 0.04);
  soft(M.accent, cx, signY, signZ - 0.042, 2.72, 0.60, 0.084, 0.03);
  const si = (craft === 'metal' ? 0 : 2) + (expanded ? 1 : 0);
  atlas(M.labels, cx, signY, signZ + 0.006, 2.62, 0.55, '+z', signRect(si));
  for (const dx of [-0.93, 0.93]) {
    box(M.accent, cx + dx, signY + 0.34, signZ - 0.04, 0.06, 0.15, 0.12);
    box(M.dark, cx + dx, signY + 0.38, signZ + 0.005, 0.18, 0.06, 0.09);
    box(M.light, cx + dx, signY + 0.345, signZ + 0.005, 0.14, 0.012, 0.07);
  }
  if (craft === 'metal') metalInterior(M, cx, bodyW, front, back, expanded);
  else weavingInterior(M, cx, bodyW, front, back, expanded);
  services(row, M, cx, bodyW, front, back, wallH, expanded, craft);
  return { materials, textures, bake: { strength: 0.15 } };
}
