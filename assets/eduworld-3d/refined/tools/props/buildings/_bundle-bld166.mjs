import { allParts, box, cylinder, decal, prism } from '../../kit.mjs';
import { labelTexture, plasterTexture, roofTexture, woodTexture } from '../../style.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function addTriangle(material, a, b, c, expected) {
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const sub = (p, q) => p.map((v, i) => v - q[i]);
  let n = cross(sub(b, a), sub(c, a));
  if (expected && n.reduce((sum, v, i) => sum + v * expected[i], 0) < 0) {
    [b, c] = [c, b];
    n = n.map((v) => -v);
  }
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  const points = [a, b, c], positions = points.flat(), normals = [...n, ...n, ...n];
  const uvs = points.flatMap(([x, y, z]) => [x / 1.1, z / 1.1 + y * 0.2]);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions, normals, uvs, indices: [0, 1, 2], box: { min, max } });
}

function polygon(material, vertices, expected) {
  for (let i = 1; i < vertices.length - 1; i++) addTriangle(material, vertices[0], vertices[i], vertices[i + 1], expected);
}

function hipRoof(row, eaveY, peakY) {
  const { w, d } = row, ridgeHalf = w * 0.31, e = eaveY, p = peakY;
  const front = [[-w / 2, e, d / 2], [w / 2, e, d / 2], [ridgeHalf, p, 0], [-ridgeHalf, p, 0]];
  const back = [[w / 2, e, -d / 2], [-w / 2, e, -d / 2], [-ridgeHalf, p, 0], [ridgeHalf, p, 0]];
  const left = [[-w / 2, e, -d / 2], [-w / 2, e, d / 2], [-ridgeHalf, p, 0]];
  const right = [[w / 2, e, d / 2], [w / 2, e, -d / 2], [ridgeHalf, p, 0]];
  const faces = [
    [front, [0, 0.8, 1]], [back, [0, 0.8, -1]], [left, [-1, 0.8, 0]], [right, [1, 0.8, 0]],
  ];
  for (const [face, normal] of faces) {
    polygon(1, face, normal);
    polygon(1, [...face].reverse().map(([x, y, z]) => [x, y - 0.075, z]), normal.map((v) => -v));
  }
  const fascia = 0.10;
  box(1, 0, e - fascia / 2, d / 2 - fascia / 2, w, fascia, fascia);
  box(1, 0, e - fascia / 2, -d / 2 + fascia / 2, w, fascia, fascia);
  box(1, -w / 2 + fascia / 2, e - fascia / 2, 0, fascia, fascia, d);
  box(1, w / 2 - fascia / 2, e - fascia / 2, 0, fascia, fascia, d);
}

function frontWall(row, material, bodyW, bodyD, wallBottom, wallTop, doorOpening, windowOpenings, wallThick) {
  const frontZ = row.entrance.z;
  const holes = [...windowOpenings, doorOpening];
  const levels = [...new Set([wallBottom, wallTop, ...holes.flatMap((o) => [o.y0, o.y1])])]
    .filter((v) => v >= wallBottom && v <= wallTop).sort((a, b) => a - b);
  for (let j = 0; j < levels.length - 1; j++) {
    const y0 = levels[j], y1 = levels[j + 1], mid = (y0 + y1) / 2;
    const blocked = holes.filter((o) => mid > o.y0 && mid < o.y1).map((o) => [o.x - o.w / 2, o.x + o.w / 2]).sort((a, b) => a[0] - b[0]);
    const intervals = [];
    let x = -bodyW / 2;
    for (const [a, b] of blocked) {
      const lo = clamp(a, -bodyW / 2, bodyW / 2), hi = clamp(b, -bodyW / 2, bodyW / 2);
      if (lo > x + 0.01) intervals.push([x, lo]);
      x = Math.max(x, hi);
    }
    if (x < bodyW / 2 - 0.01) intervals.push([x, bodyW / 2]);
    for (const [a, b] of intervals) if (b - a > 0.04) box(material, (a + b) / 2, (y0 + y1) / 2, frontZ - wallThick / 2, b - a, y1 - y0, wallThick, { res: 0.55 });
  }
}

function sideWall(material, bodyW, bodyD, wallBottom, wallTop, openings, wallThick) {
  const levels = [...new Set([wallBottom, wallTop, ...openings.flatMap((o) => [o.y0, o.y1])])]
    .filter((v) => v >= wallBottom && v <= wallTop).sort((a, b) => a - b);
  for (let j = 0; j < levels.length - 1; j++) {
    const y0 = levels[j], y1 = levels[j + 1], mid = (y0 + y1) / 2;
    const blocked = openings.filter((o) => mid > o.y0 && mid < o.y1).map((o) => [o.z - o.w / 2, o.z + o.w / 2]).sort((a, b) => a[0] - b[0]);
    const intervals = [];
    let z = -bodyD / 2;
    for (const [a, b] of blocked) {
      const lo = clamp(a, -bodyD / 2, bodyD / 2), hi = clamp(b, -bodyD / 2, bodyD / 2);
      if (lo > z + 0.01) intervals.push([z, lo]);
      z = Math.max(z, hi);
    }
    if (z < bodyD / 2 - 0.01) intervals.push([z, bodyD / 2]);
    for (const [a, b] of intervals) if (b - a > 0.04) {
      box(material, -bodyW / 2 + wallThick / 2, (y0 + y1) / 2, (a + b) / 2, wallThick, y1 - y0, b - a, { res: 0.55 });
      box(material, bodyW / 2 - wallThick / 2, (y0 + y1) / 2, (a + b) / 2, wallThick, y1 - y0, b - a, { res: 0.55 });
    }
  }
}

function addWindow(x, y, w, h, z, m, goods = true) {
  // The pane is inset in the reveal; trim and muntins sit several centimetres forward.
  box(m.glass, x, y, z + 0.018, w - 0.12, h - 0.12, 0.025);
  const fz = z + 0.065, t = 0.07;
  box(m.frame, x - w / 2 + t / 2, y, fz, t, h + 0.05, 0.075);
  box(m.frame, x + w / 2 - t / 2, y, fz, t, h + 0.05, 0.075);
  box(m.frame, x, y - h / 2 + t / 2, fz, w, t, 0.075);
  box(m.frame, x, y + h / 2 - t / 2, fz, w, t, 0.075);
  box(m.frame, x, y, z + 0.047, 0.035, h - 0.06, 0.025);
  box(m.frame, x, y + 0.02, z + 0.047, w - 0.06, 0.035, 0.025);
  box(m.trim, x, y - h / 2 - 0.075, fz + 0.018, w + 0.19, 0.12, 0.17);
  if (goods) {
    const shelfY = y - h * 0.10;
    box(m.wood, x, shelfY, z - 0.055, w * 0.74, 0.055, 0.17);
    for (let i = -1; i <= 1; i++) {
      const cw = w * 0.15, ch = h * (i === 0 ? 0.28 : 0.21);
      box(i === 0 ? m.accent : m.product, x + i * w * 0.22, shelfY + ch / 2 + 0.04, z - 0.07, cw, ch, 0.12);
      box(m.trim, x + i * w * 0.22, shelfY + ch + 0.045, z - 0.07, cw * 0.56, 0.025, 0.13);
    }
  }
}

function addSideWindow(x, y, z, w, h, sign, m) {
  const surface = x + sign * 0.012, f = x + sign * 0.06;
  box(m.glass, surface, y, z, 0.025, h - 0.12, w - 0.12);
  box(m.frame, f, y, z - w / 2 + 0.035, 0.075, h + 0.05, 0.07);
  box(m.frame, f, y, z + w / 2 - 0.035, 0.075, h + 0.05, 0.07);
  box(m.frame, f, y - h / 2 + 0.035, z, 0.075, 0.07, w);
  box(m.frame, f, y + h / 2 - 0.035, z, 0.075, 0.07, w);
  box(m.frame, x + sign * 0.04, y, z, 0.025, 0.04, w - 0.06);
  box(m.trim, x + sign * 0.08, y - h / 2 - 0.07, z, 0.16, 0.12, w + 0.18);
}

function addDoor(row, m, doorH) {
  const x = row.entrance.x, z = row.entrance.z, w = 0.88, h = doorH;
  const y = 0.12 + h / 2, front = z + 0.045, t = 0.085;
  box(m.frame, x - w / 2 - 0.045, y, front, 0.09, h + 0.12, 0.12);
  box(m.frame, x + w / 2 + 0.045, y, front, 0.09, h + 0.12, 0.12);
  box(m.frame, x, 0.12 + h + 0.015, front, w + 0.18, 0.10, 0.12);
  box(m.door, x, y, z + 0.015, w, h, 0.085);
  box(m.doorInset, x, y + 0.30, z + 0.062, w * 0.58, h * 0.37, 0.028);
  box(m.doorInset, x, y - 0.51, z + 0.062, w * 0.58, h * 0.23, 0.028);
  box(m.metal, x + w * 0.32, y - 0.02, z + 0.075, 0.036, 0.12, 0.035);
  box(m.trim, x, 0.105, z - 0.17, w + 0.30, 0.16, 0.34);
}

function addAwning(row, variantB, m, colorPair) {
  const w = row.w * 0.985, depth = variantB ? 0.63 : 0.52, y = variantB ? 2.34 : 2.18;
  const z = row.entrance.z - 0.22, count = Math.ceil(w / 0.47), stripe = w / count;
  box(m.awning, 0, y, z, w, 0.14, depth);
  for (let i = 0; i < count; i++) {
    box(i % 2 ? m.awningAlt : m.awning, -w / 2 + stripe * (i + 0.5), y + 0.076, z + 0.01, stripe + 0.006, 0.014, depth - 0.02);
    box(i % 2 ? m.awningAlt : m.awning, -w / 2 + stripe * (i + 0.5), y - 0.09, z + depth / 2 - 0.012, stripe + 0.006, 0.18, 0.04);
  }
  if (variantB) {
    const px = w / 2 - 0.11, pz = z + depth / 2 - 0.06;
    box(m.wood, -px, y / 2, pz, 0.105, y, 0.105);
    box(m.wood, px, y / 2, pz, 0.105, y, 0.105);
    box(m.wood, -px, 0.10, pz, 0.24, 0.12, 0.22);
    box(m.wood, px, 0.10, pz, 0.24, 0.12, 0.22);
  }
}

function streetLife(row, variantB, m) {
  const side = row.entrance.x < 0 ? 1 : -1;
  const x = side * (row.w * 0.34), z = row.entrance.z - 0.03;
  // A low candy/produce crate and two colour-pop tubs beside the entrance.
  box(m.wood, x, 0.25, z, 0.52, 0.44, 0.42);
  box(m.trim, x, 0.48, z + 0.025, 0.49, 0.055, 0.43);
  for (const [dx, c] of [[-0.36, m.accent], [0.36, m.product]]) {
    cylinder(c, x + dx, 0.29, z + 0.08, 0.16, 0.48, { seg: 10, bevel: 0.025, res: 0.15 });
    cylinder(m.trim, x + dx, 0.535, z + 0.08, 0.17, 0.035, { seg: 10, res: 0.1 });
  }
  // Wall lamp and a house number plate close to the entrance.
  const lampX = -row.entrance.x + (row.entrance.x < 0 ? 0.48 : -0.48);
  box(m.metal, lampX, 2.05, row.entrance.z + 0.085, 0.10, 0.20, 0.12);
  box(m.lamp, lampX, 2.02, row.entrance.z + 0.16, 0.15, 0.13, 0.07);
  box(m.sign, row.entrance.x + 0.61, 1.98, row.entrance.z + 0.08, 0.34, 0.19, 0.045);
  decal(m.signInk, row.entrance.x + 0.61, 1.98, row.entrance.z + 0.106, 0.29, 0.14, '+z');
  if (!variantB) {
    // A potted shrub by the shop window.
    const px = side * (row.w * 0.39), pz = row.entrance.z - 0.34;
    cylinder(m.accent, px, 0.20, pz, 0.19, 0.36, { seg: 10, bevel: 0.03, res: 0.12 });
    box(m.leaf, px, 0.59, pz, 0.30, 0.48, 0.30);
    box(m.leaf2, px - 0.15, 0.52, pz + 0.03, 0.18, 0.30, 0.18);
  } else {
    // A slim menu board and small wall-mounted delivery notice for the expanded shop.
    box(m.wood, side * (row.w * 0.39), 0.45, row.entrance.z - 0.10, 0.48, 0.72, 0.075);
    box(m.sign, side * (row.w * 0.39), 0.49, row.entrance.z - 0.054, 0.36, 0.45, 0.025);
    for (let i = 0; i < 3; i++) box(m.trim, side * (row.w * 0.39), 0.59 - i * 0.12, row.entrance.z - 0.032, 0.26 - i * 0.035, 0.018, 0.02);
    box(m.wood, side * (row.w * 0.39), 0.10, row.entrance.z - 0.06, 0.62, 0.12, 0.30);
  }
}

function rooftopDetails(row, m, eaveY) {
  // A compact water tank sits on the flat roof beside the raised roof room.
  const tx = row.w * 0.34, tz = -row.d * 0.26, baseY = eaveY + 0.16;
  box(m.metal, tx, baseY, tz, 0.48, 0.08, 0.46);
  cylinder(m.tank, tx, baseY + 0.40, tz, 0.22, 0.64, { seg: 10, bevel: 0.025, res: 0.14 });
  cylinder(m.trim, tx, baseY + 0.73, tz, 0.23, 0.035, { seg: 10, res: 0.1 });
  // Two little roof ventilators and a downpipe are recognizable from the street.
  for (const dx of [-0.62, 0.62]) {
    cylinder(m.metal, dx, eaveY + 0.11, -row.d * 0.20, 0.075, 0.22, { seg: 8, res: 0.12 });
    box(m.trim, dx, eaveY + 0.23, -row.d * 0.20, 0.20, 0.045, 0.20);
  }
  const sx = row.w / 2 - 0.16;
  box(m.metal, sx, 2.35, -row.d * 0.30, 0.055, 4.15, 0.055);
  box(m.metal, sx - 0.07, 0.33, -row.d * 0.30, 0.20, 0.09, 0.13);
}

export default async function make(row) {
  const isChocolate = row.name.includes('초콜릿');
  const variantB = row.name.includes('B ·') || row.name.includes('B · 확장');
  const wallColor = isChocolate ? (variantB ? [236, 195, 141] : [247, 218, 155]) : (variantB ? [247, 208, 128] : [246, 222, 140]);
  const roofColor = variantB ? [58, 119, 130] : [66, 137, 146];
  const signName = isChocolate ? (variantB ? '초콜릿 공방' : '초콜릿 가게') : (variantB ? '과자 상점' : '과자 전문점');
  const signPaper = isChocolate ? '#f2d59a' : '#fff0aa';
  const wallTex = await plasterTexture(wallColor, { seed: isChocolate ? 164 : 166, size: 256 });
  const roofTex = await roofTexture(roofColor, { seed: variantB ? 168 : 166, size: 256, rows: 10 });
  const woodTex = await woodTexture(variantB ? 'walnut' : 'oak', { seed: isChocolate ? 165 : 167, size: 256, marks: false });
  const signTex = await labelTexture([
    { text: signName, size: 42, color: isChocolate ? '#44382e' : '#4b3728' },
    { text: isChocolate ? '달콤한 하루 · 수제 간식' : '우리 동네 달콤한 과자', size: 18, color: '#705545' },
  ], { paper: signPaper, border: isChocolate ? '#9c6f4a' : '#d59252', radius: 10, out: [256, 112] });

  const materials = [
    { name: 'warm painted plaster', texture: 0 },
    { name: 'slate roof', texture: 1 },
    { name: 'warm ivory trim', color: [0.97, 0.92, 0.78, 1] },
    { name: 'painted window frame', color: variantB ? [0.88, 0.73, 0.52, 1] : [0.96, 0.91, 0.76, 1] },
    { name: 'clear blue-green glass', color: isChocolate ? [0.45, 0.78, 0.76, 1] : [0.48, 0.80, 0.75, 1] },
    { name: 'shop wood', texture: 2 },
    { name: 'deep saturated door', color: isChocolate ? (variantB ? [0.30, 0.20, 0.30, 1] : [0.10, 0.34, 0.34, 1]) : (variantB ? [0.39, 0.20, 0.18, 1] : [0.28, 0.34, 0.17, 1]) },
    { name: 'door inset', color: isChocolate ? [0.44, 0.27, 0.20, 1] : [0.48, 0.30, 0.19, 1] },
    { name: 'awning colour', color: isChocolate ? (variantB ? [0.72, 0.29, 0.21, 1] : [0.23, 0.54, 0.43, 1]) : (variantB ? [0.48, 0.33, 0.66, 1] : [0.88, 0.54, 0.18, 1]) },
    { name: 'awning stripe', color: [0.97, 0.87, 0.65, 1] },
    { name: 'sign board', color: isChocolate ? [0.12, 0.34, 0.33, 1] : [0.72, 0.31, 0.16, 1] },
    { name: 'printed sign', texture: 3 },
    { name: 'aged metal', color: [0.34, 0.39, 0.40, 1] },
    { name: 'lamp glow', color: [1.0, 0.82, 0.42, 1] },
    { name: 'chocolate and snack goods', color: isChocolate ? [0.68, 0.34, 0.21, 1] : [0.90, 0.66, 0.20, 1] },
    { name: 'leaf green', color: [0.25, 0.49, 0.31, 1] },
    { name: 'light leaf green', color: [0.42, 0.65, 0.34, 1] },
    { name: 'water tank', color: variantB ? [0.34, 0.48, 0.53, 1] : [0.38, 0.54, 0.52, 1] },
  ];
  const m = { wall: 0, roof: 1, trim: 2, frame: 3, glass: 4, wood: 5, door: 6, doorInset: 7, awning: 8, awningAlt: 9,
    sign: 10, signInk: 11, metal: 12, lamp: 13, product: 14, accent: 8, leaf: 15, leaf2: 16, tank: 17 };
  const textures = [wallTex, roofTex, woodTex, signTex];
  const frontZ = row.entrance.z, bodyD = frontZ * 2, bodyW = row.w - 0.42;
  const wallThick = 0.20, wallBottom = 0.16, wallTop = variantB ? 4.45 : 2.66;
  const bodyTop = wallTop, bodyH = bodyTop - wallBottom;

  // Low continuous foundation and a real room shell, with the storefront openings left clear.
  box(m.trim, 0, 0.09, 0, bodyW + 0.12, 0.18, bodyD + 0.08);
  box(m.wall, 0, (wallBottom + bodyTop) / 2, -bodyD / 2 + wallThick / 2, bodyW, bodyH, wallThick, { res: 0.55 });
  const sideOpenings = [
    { z: -0.60, w: 0.92, y0: 0.93, y1: 1.75 },
    ...(variantB ? [{ z: 0.75, w: 0.92, y0: 2.89, y1: 3.71 }] : []),
  ];
  sideWall(m.wall, bodyW, bodyD, wallBottom, bodyTop, sideOpenings, wallThick);

  const doorH = variantB ? 2.05 : 1.96;
  const door = { x: row.entrance.x, w: 0.88, y0: 0.14, y1: 0.14 + doorH };
  const windows = variantB
    ? [
      { x: -row.w * 0.30, w: 1.18, y0: 0.91, y1: 1.78 }, { x: row.w * 0.30, w: 1.18, y0: 0.91, y1: 1.78 },
      { x: -row.w * 0.30, w: 1.04, y0: 3.06, y1: 3.90 }, { x: 0, w: 1.04, y0: 3.06, y1: 3.90 }, { x: row.w * 0.30, w: 1.04, y0: 3.06, y1: 3.90 },
    ]
    : [{ x: -row.w * 0.245, w: 1.30, y0: 0.88, y1: 1.78 }, { x: row.w * 0.245, w: 1.30, y0: 0.88, y1: 1.78 }];
  frontWall(row, m.wall, bodyW, bodyD, wallBottom, bodyTop, door, windows, wallThick);

  // Cut side windows are visually framed on the near side; two modest rear openings retain the service-door feel.
  const sideX = bodyW / 2 - wallThick / 2;
  addSideWindow(sideX, variantB ? 1.28 : 1.34, -0.60, 0.92, 0.82, 1, m);
  if (variantB) addSideWindow(sideX, 3.30, 0.75, 0.92, 0.82, 1, m);

  // Door frame, inset panels, hardware, and a low entry step aligned to the catalog entrance.
  addDoor(row, m, doorH);
  for (const win of windows) addWindow(win.x, (win.y0 + win.y1) / 2, win.w, win.y1 - win.y0, frontZ, m, true);

  if (!variantB) {
    const eaveY = 2.82;
    // The original low, four-sided hip roof remains the primary silhouette.
    hipRoof(row, eaveY, row.h);
    box(m.wall, 0, 0.12, 0, bodyW - 0.12, 0.10, bodyD - 0.16);
    // Small capped chimney at the rear edge of the hip roof.
    box(m.wood, -row.w * 0.28, 3.18, -row.d * 0.29, 0.25, 0.52, 0.24);
    box(m.trim, -row.w * 0.28, 3.45, -row.d * 0.29, 0.36, 0.09, 0.34);
    addAwning(row, false, m);
    // Fascia sign sits above the full-width green awning as on the original storefront.
    const sz = frontZ + 0.07, sy = 2.57;
    box(m.sign, 0, sy, sz, 1.66, 0.46, 0.12);
    decal(m.signInk, 0, sy, sz + 0.067, 1.54, 0.39, '+z');
    streetLife(row, false, m);
  } else {
    const eaveY = 4.63;
    // Keep the tall parapet roof and its small raised gable-roof room as the B landmark.
    box(m.roof, 0, 4.50, 0, row.w, 0.16, row.d);
    const parapet = 0.13;
    box(m.trim, 0, 4.63, -row.d / 2 + parapet / 2, row.w, 0.26, parapet);
    box(m.trim, 0, 4.63, row.d / 2 - parapet / 2, row.w, 0.26, parapet);
    box(m.trim, -row.w / 2 + parapet / 2, 4.63, 0, parapet, 0.26, row.d - 2 * parapet);
    box(m.trim, row.w / 2 - parapet / 2, 4.63, 0, parapet, 0.26, row.d - 2 * parapet);
    // Raised roof hut: its eaves and ridge stay within the catalog height.
    const hutW = row.w * 0.47, hutD = row.d * 0.43, hutZ = -0.08, hutEave = 5.02, hutBase = 4.68;
    box(m.wall, 0, (hutBase + hutEave) / 2, hutZ, hutW, hutEave - hutBase, hutD, { res: 0.45 });
    const roofRun = (hutD + 0.18) / 2;
    const roofRise = row.h - hutEave - 0.05 * Math.cos(Math.atan((row.h - hutEave) / roofRun));
    prism(m.roof, m.wall, 0, hutEave, hutZ, hutW + 0.20, hutD + 0.18, roofRise, { ridge: 'x', slab: 0.10, res: 0.45, uv: 1.1 });
    rooftopDetails(row, m, eaveY);
    addAwning(row, true, m);
    const sz = frontZ + 0.07, sy = 2.76;
    box(m.sign, 0, sy, sz, 1.78, 0.48, 0.12);
    decal(m.signInk, 0, sy, sz + 0.067, 1.66, 0.40, '+z');
    streetLife(row, true, m);
  }

  // Entrance sconce, a compact outside unit, drain pipes, and little trim courses finish the elevations.
  const acX = bodyW / 2 - 0.12;
  box(m.metal, acX, 1.18, -0.88, 0.22, 0.48, 0.48);
  box(m.trim, acX + 0.014, 1.18, -0.88, 0.18, 0.12, 0.42);
  for (let i = 0; i < 4; i++) box(m.metal, acX + 0.03, 1.10 + i * 0.055, -0.88, 0.025, 0.018, 0.36);
  const pipeX = -bodyW / 2 + 0.14;
  cylinder(m.metal, pipeX, variantB ? 2.22 : 1.34, -bodyD * 0.36, 0.035, variantB ? 4.20 : 2.38, { seg: 8, res: 0.20 });
  box(m.trim, 0, 0.24, -bodyD / 2 - 0.015, bodyW - 0.18, 0.10, 0.055);

  return { materials, textures, bake: { strength: 0.15 } };
}
