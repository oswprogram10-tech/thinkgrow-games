import { allParts, box, roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { PALETTE, WOODS, labelTexture } from '../../style.mjs';

const linear = (rgb, a = 1) => [...rgb.map(v => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}), a];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 16 };
const tube = { seg: 8, res: 20 };

function addMesh(material, quads) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let q of quads) {
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
    if (n[1] < 0) q = [q[0], q[3], q[2], q[1]], n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
    const len = Math.hypot(...n) || 1;
    n = n.map(v => v / len);
    const base = positions.length / 3;
    for (const p of q) { positions.push(...p); normals.push(...n); }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const flat = positions;
  const bounds = { min: [0, 1, 2].map(k => Math.min(...flat.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...flat.filter((_, i) => i % 3 === k))) };
  allParts().push({ material, positions, normals, uvs, indices, box: bounds });
}

async function createMaterials(airport, expanded) {
  const M = {}, materials = [];
  const add = (key, color, extra = {}) => {
    M[key] = materials.length;
    materials.push({ name: key, color: linear(color, extra.alpha === 'blend' ? (extra.opacity ?? 0.68) : 1), ...(extra.alpha ? { alpha: extra.alpha } : {}), ...(extra.texture !== undefined ? { texture: extra.texture } : {}) });
  };
  let wall;
  if (!airport && !expanded) wall = mix(PALETTE.cream, PALETTE.butter, 0.48);
  else if (!airport) wall = mix(PALETTE.mint, PALETTE.butter, 0.25);
  else if (!expanded) wall = mix(PALETTE.cream, PALETTE.peach, 0.28);
  else wall = mix(PALETTE.butter, PALETTE.peach, 0.30);
  const roof = airport
    ? (expanded ? [79, 113, 138] : [89, 120, 130])
    : (expanded ? [82, 119, 133] : [96, 122, 128]);
  const primary = airport
    ? (expanded ? [72, 119, 157] : [78, 143, 158])
    : (expanded ? [65, 126, 139] : [73, 142, 130]);
  const door = airport
    ? (expanded ? [44, 77, 111] : [52, 100, 112])
    : (expanded ? [43, 81, 103] : [39, 91, 79]);
  const shutter = airport
    ? (expanded ? [73, 105, 120] : [78, 105, 116])
    : (expanded ? [70, 101, 115] : [76, 103, 114]);
  const signPaper = airport
    ? (expanded ? '#315b7b' : '#356c78')
    : (expanded ? '#315b63' : '#356c62');
  const title = airport ? '항공화물 터미널' : '철도·도로 물류동';
  const signTexture = await labelTexture([{ text: title, size: 34, color: '#fff5d8' }], {
    width: 480, height: 150, out: [256, 112], paper: signPaper,
    border: airport ? '#f1c291' : '#e4c97d', radius: 16,
  });
  const numberTexture = await labelTexture([{ text: '12-3', size: 58, color: '#315366' }], {
    width: 240, height: 120, out: [128, 64], paper: '#fff3d2', border: '#bd9a65', radius: 12,
  });

  add('wall', wall);
  add('inside', mix(wall, PALETTE.ivory, 0.55));
  add('trim', mix(PALETTE.ivory, PALETTE.cream, 0.20));
  add('roof', roof);
  add('roofRib', mix(roof, PALETTE.steel, 0.18));
  add('primary', primary);
  add('secondary', airport ? (expanded ? [231, 174, 119] : [228, 190, 139]) : (expanded ? [218, 188, 111] : [219, 193, 126]));
  add('door', door);
  add('shutter', shutter);
  add('shutterLine', mix(shutter, PALETTE.ivory, 0.45));
  add('glass', PALETTE.sky, { alpha: 'blend', opacity: 0.58 });
  add('metal', mix(PALETTE.steel, PALETTE.navy, 0.22));
  add('dark', PALETTE.charcoal);
  add('wood', WOODS.oak.base);
  add('floor', mix(PALETTE.sand, PALETTE.cream, 0.12));
  add('pot', airport ? PALETTE.clay : mix(PALETTE.clay, PALETTE.peach, 0.20));
  add('leaf', mix(PALETTE.sage, PALETTE.teal, 0.25));
  add('leafLight', PALETTE.mint);
  add('light', PALETTE.butter);
  add('crate1', airport ? PALETTE.sky : PALETTE.sand);
  add('crate2', airport ? PALETTE.peach : PALETTE.mint);
  add('signBacking', primary);
  add('sign', [255, 255, 255], { texture: 0 });
  add('number', [255, 255, 255], { texture: 1 });
  return { M, materials, textures: [signTexture, numberTexture], airport, expanded };
}

function profileY(s, x) {
  if (!s.expanded) return s.eave;
  const u = Math.min(1, Math.abs(x) / (s.w / 2));
  return s.eave + (s.h - s.eave) * Math.sqrt(Math.max(0, 1 - u * u));
}

function roofY(s, x, z) {
  return s.expanded ? profileY(s, x) : s.roofPeak - s.rise * Math.abs(z) / (s.d / 2);
}

function makeRoof(M, s) {
  const quads = [], roofZ0 = s.roofBack, roofZ1 = s.roofFront, roofCenterZ = (roofZ0 + roofZ1) / 2, roofDepth = roofZ1 - roofZ0;
  if (s.expanded) {
    const segments = 24;
    for (let i = 0; i < segments; i++) {
      const x0 = -s.w / 2 + s.w * i / segments, x1 = -s.w / 2 + s.w * (i + 1) / segments;
      quads.push([[x0, profileY(s, x0), roofZ1], [x1, profileY(s, x1), roofZ1], [x1, profileY(s, x1), roofZ0], [x0, profileY(s, x0), roofZ0]]);
    }
  } else {
    const run = s.d / 2;
    // Low gable roof: the ridge runs left to right, parallel to the front wall.
    addMesh(M.roof, [
      [[-s.w / 2, s.eave, run], [s.w / 2, s.eave, run], [s.w / 2, s.roofPeak, 0], [-s.w / 2, s.roofPeak, 0]],
      [[-s.w / 2, s.eave, -run], [-s.w / 2, s.roofPeak, 0], [s.w / 2, s.roofPeak, 0], [s.w / 2, s.eave, -run]],
    ]);
    box(M.primary, 0, s.roofPeak - 0.035, 0, s.w, 0.07, 0.09);
    for (const side of [-1, 1]) box(M.primary, 0, s.eave - 0.035, side * (run - 0.025), s.w, 0.07, 0.05);
    for (const side of [-1, 1]) for (const t of [0.34, 0.68]) {
      const z0 = side * run * t - 0.009, z1 = side * run * t + 0.009;
      addMesh(M.roofRib, [[
        [-s.w / 2, roofY(s, 0, z0) + 0.003, z0],
        [s.w / 2, roofY(s, 0, z0) + 0.003, z0],
        [s.w / 2, roofY(s, 0, z1) + 0.003, z1],
        [-s.w / 2, roofY(s, 0, z1) + 0.003, z1],
      ]]);
    }
  }
  if (s.expanded) addMesh(M.roof, quads);

  if (s.expanded) {
    const frontQuads = [];
    for (let i = 0; i < 24; i++) {
      const x0 = -s.w / 2 + s.w * i / 24, x1 = -s.w / 2 + s.w * (i + 1) / 24;
      frontQuads.push([[x0, profileY(s, x0), roofZ1], [x1, profileY(s, x1), roofZ1], [x1, profileY(s, x1) - 0.12, roofZ1], [x0, profileY(s, x0) - 0.12, roofZ1]]);
    }
    addMesh(M.primary, frontQuads);
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue;
      const x = s.w * i / 12, y = profileY(s, x);
      const slope = -(s.h - s.eave) * x / ((s.w / 2) ** 2 * Math.max(0.12, Math.sqrt(1 - (x / (s.w / 2)) ** 2)));
      const ribY = Math.min(y + 0.006, s.h - 0.006);
      const p = box(M.roofRib, x, ribY, roofCenterZ, 0.035, 0.012, roofDepth - 0.20);
      transform(p, { rotZ: Math.atan(slope) * 180 / Math.PI, about: [x, ribY, roofCenterZ] });
    }
    for (const side of [-1, 1]) {
      box(M.roofRib, side * (s.w / 2 - 0.04), s.eave - 0.06, roofCenterZ, 0.08, 0.12, roofDepth - 0.12);
    }
  }
}

function wallBox(M, x0, x1, y0, y1, z, depth, mat = 'wall') {
  if (x1 - x0 < 0.015 || y1 - y0 < 0.015) return;
  box(M[mat], (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, depth);
}

function frontWalls(M, s, windowXs, windowY, windowW, windowH) {
  const f = s.front, zc = f - 0.07, wallD = 0.14;
  const bayW = Math.min(1.58, s.w * 0.19), bayX = s.w * 0.285;
  const doorW = 0.72;
  const cuts = [
    ...[-bayX, 0, bayX].map(x => [x - bayW / 2, x + bayW / 2]),
    [s.entrance.x - doorW / 2, s.entrance.x + doorW / 2],
  ].sort((a, b) => a[0] - b[0]);
  let edge = -s.w / 2;
  for (const [left, right] of cuts) {
    wallBox(M, edge, left, 0.20, 2.38, zc, wallD);
    edge = Math.max(edge, right);
  }
  wallBox(M, edge, s.w / 2, 0.20, 2.38, zc, wallD);
  wallBox(M, -s.w / 2, s.w / 2, 2.38, 2.59, zc, wallD, 'trim');

  const marks = [-s.w / 2, s.w / 2, ...windowXs.flatMap(x => [x - windowW / 2, x + windowW / 2])];
  for (let i = 0; i <= 32; i++) marks.push(-s.w / 2 + s.w * i / 32);
  marks.sort((a, b) => a - b);
  const edges = marks.filter((x, i) => i === 0 || x - marks[i - 1] > 0.0001);
  if (s.expanded) {
    const quads = [], faceZ = f + 0.004, low = windowY - windowH / 2, high = windowY + windowH / 2;
    for (let i = 0; i < edges.length - 1; i++) {
      const x0 = edges[i], x1 = edges[i + 1], x = (x0 + x1) / 2;
      const top0 = Math.max(2.60, profileY(s, x0) - 0.15), top1 = Math.max(2.60, profileY(s, x1) - 0.15);
      const inWindow = windowXs.some(wx => Math.abs(x - wx) < windowW / 2 - 0.002);
      if (inWindow) {
        quads.push([[x0, 2.59, faceZ], [x1, 2.59, faceZ], [x1, Math.min(low, top1), faceZ], [x0, Math.min(low, top0), faceZ]]);
        if (top0 > high && top1 > high) quads.push([[x0, high, faceZ], [x1, high, faceZ], [x1, top1, faceZ], [x0, top0, faceZ]]);
      } else quads.push([[x0, 2.59, faceZ], [x1, 2.59, faceZ], [x1, top1, faceZ], [x0, top0, faceZ]]);
    }
    addMesh(M.wall, quads);
    return { bayW, bayX, wallZ: zc };
  }
  for (let i = 0; i < edges.length - 1; i++) {
    const x0 = edges[i], x1 = edges[i + 1], x = (x0 + x1) / 2;
    const roofLine = s.expanded ? profileY(s, x) : roofY(s, 0, s.front);
    const top = Math.max(2.60, roofLine - 0.15);
    const inWindow = windowXs.some(wx => Math.abs(x - wx) < windowW / 2 - 0.002);
    if (inWindow) {
      wallBox(M, x0, x1, 2.59, windowY - windowH / 2, zc, wallD);
      wallBox(M, x0, x1, windowY + windowH / 2, top, zc, wallD);
    } else wallBox(M, x0, x1, 2.59, top, zc, wallD);
  }
  return { bayW, bayX, wallZ: zc };
}

function backAndSides(M, s, windowYs = []) {
  const zBack = s.back, zFront = s.front, depth = zFront - zBack;
  if (s.expanded) {
    const pieces = 30;
    const quads = [];
    for (let i = 0; i < pieces; i++) {
      const x0 = -s.w / 2 + s.w * i / pieces, x1 = -s.w / 2 + s.w * (i + 1) / pieces;
      const top0 = profileY(s, x0) - 0.15, top1 = profileY(s, x1) - 0.15;
      quads.push([[x0, 0.20, zBack], [x0, top0, zBack], [x1, top1, zBack], [x1, 0.20, zBack]]);
    }
    addMesh(M.wall, quads);
  } else {
    const top = roofY(s, 0, zBack) - 0.15;
    box(M.wall, 0, (top + 0.20) / 2, zBack + 0.07, s.w - 0.14, top - 0.20, 0.14);
  }
  if (!s.expanded) {
    const low = 0.20, outline = [
      [low, zBack], [low, zFront], [roofY(s, 0, zFront) - 0.15, zFront],
      [roofY(s, 0, 0) - 0.15, 0], [roofY(s, 0, zBack) - 0.15, zBack],
    ];
    const triangles = [[0, 1, 2], [0, 2, 3], [0, 3, 4]];
    for (const side of [-1, 1]) {
      const xOuter = side * s.w / 2, xInner = side * (s.w / 2 - 0.14);
      const at = (x, i) => [x, outline[i][0], outline[i][1]];
      const quads = [];
      for (const tri of triangles) {
        const outer = tri.map(i => at(xOuter, i));
        if (side > 0) outer.reverse();
        quads.push([...outer, outer[0]]);
        const inner = tri.map(i => at(xInner, i));
        if (side < 0) inner.reverse();
        quads.push([...inner, inner[0]]);
      }
      for (let i = 0; i < outline.length; i++) {
        const j = (i + 1) % outline.length;
        quads.push([at(xOuter, i), at(xOuter, j), at(xInner, j), at(xInner, i)]);
      }
      addMesh(M.wall, quads);
      // Side-wall plinths keep the original warm contrast without a plaza base.
      box(M.primary, side * (s.w / 2 - 0.032), 0.30, (zBack + zFront) / 2, 0.064, 0.20, depth - 0.12);
    }
  } else {
    for (const side of [-1, 1]) {
      const top = s.eave - 0.12;
      box(M.wall, side * (s.w / 2 - 0.07), (top + 0.20) / 2, (zBack + zFront) / 2, 0.14, top - 0.20, depth);
      // End-wall plinth bands echo the clear, warm source colour without a surrounding base.
      box(M.primary, side * (s.w / 2 - 0.032), 0.30, (zBack + zFront) / 2, 0.064, 0.20, depth - 0.12);
    }
  }
}

function windowBay(M, s, x, y, w, h, airport) {
  const f = s.front, frameZ = f + 0.025;
  // The wall is genuinely absent at this opening; a recessed room and small goods sit behind one clean pane.
  box(M.inside, x, y, f - 0.19, w - 0.06, h - 0.05, 0.045);
  box(M.wood, x, y - h * 0.31, f - 0.14, w - 0.12, 0.045, 0.22);
  const goods = airport ? ['crate1', 'crate2', 'crate1'] : ['crate2', 'crate1', 'crate2'];
  for (let i = 0; i < 3; i++) {
    const gx = x + (i - 1) * w * 0.25;
    box(M[goods[i]], gx, y - h * 0.04, f - 0.17, w * 0.18, h * (i === 1 ? 0.36 : 0.27), 0.12);
    box(M.trim, gx, y + h * 0.14, f - 0.17, w * 0.12, 0.025, 0.13);
  }
  const paneW = w - 0.12, paneH = h - 0.12;
  box(M.glass, x, y, f + 0.006, paneW, paneH, 0.018);
  for (const dx of [-1, 1]) box(M.trim, x + dx * (w / 2 - 0.025), y, frameZ, 0.055, h + 0.08, 0.055);
  for (const dy of [-1, 1]) box(M.trim, x, y + dy * (h / 2 + 0.012), frameZ, w + 0.055, 0.055, 0.055);
  box(M.primary, x, y, frameZ + 0.004, 0.035, h, 0.04);
  box(M.floor, x, y - h / 2 - 0.08, f + 0.035, w + 0.16, 0.07, 0.16);
}

function entryDoor(M, s, airport, expanded) {
  const x = s.entrance.x, f = s.front, z = s.entrance.z;
  const w = 0.62, h = 1.88;
  // The face of the leaf meets the catalog entrance plane exactly.
  box(M.door, x, 0.20 + h / 2, z - 0.03, w, h, 0.06);
  for (const dx of [-1, 1]) box(M.trim, x + dx * 0.36, 1.24, z - 0.035, 0.075, 2.06, 0.07);
  box(M.trim, x, 2.27, z - 0.035, 0.80, 0.075, 0.07);
  box(M.primary, x, 1.67, z + 0.003, 0.38, 0.49, 0.025);
  box(M.glass, x, 1.67, z + 0.020, 0.30, 0.39, 0.018);
  for (const dx of [-0.11, 0, 0.11]) box(M.trim, x + dx, 1.67, z + 0.035, 0.018, 0.38, 0.018);
  box(M.metal, x + 0.20, 1.03, z + 0.026, 0.035, 0.20, 0.035);
  box(M.secondary, x, 0.57, z + 0.006, 0.44, 0.045, 0.016);

  // Two real, descending steps bridge the inset door to the roof's original front edge.
  const outer = s.d / 2;
  const landingD = outer - f - 0.07;
  box(M.floor, x, 0.155, f + landingD / 2, 0.98, 0.14, landingD);
  box(M.secondary, x, 0.075, outer - 0.14, 1.08, 0.15, 0.28);

  // A compact striped canopy sits in the original deep eave, attached at the wall.
  const awningW = 1.08, awningD = Math.min(0.50, outer - f - 0.10), awningZ = f + awningD / 2;
  for (let i = 0; i < 7; i++) {
    const stripeW = awningW / 7;
    box(i % 2 ? M.trim : M.secondary, x - awningW / 2 + stripeW * (i + 0.5), 2.39, awningZ, stripeW, 0.06, awningD);
  }
  box(M.primary, x, 2.30, f + awningD - 0.035, awningW, 0.10, 0.07);
  for (const dx of [-0.39, 0.39]) {
    const arm = box(M.metal, x + dx, 2.24, f + awningD * 0.48, 0.035, 0.28, awningD * 0.62);
    transform(arm, { rotX: -18, about: [x + dx, 2.24, f + awningD * 0.48] });
  }

  // Warm wall lamp, street number and a small mailbox are all attached to the entry bay.
  box(M.dark, x + 0.60, 2.52, f + 0.025, 0.13, 0.19, 0.07);
  roundedBox(M.light, x + 0.60, 2.52, f + 0.071, 0.085, 0.12, 0.025, 0.012, soft);
  box(M.signBacking, x, 2.51, f + 0.035, 0.50, 0.24, 0.07);
  decal(M.number, x, 2.51, f + 0.073, 0.45, 0.19, '+z');
  box(M.primary, x - 0.52, 1.04, f + 0.04, 0.20, 0.28, 0.16);
  box(M.trim, x - 0.52, 1.17, f + 0.125, 0.13, 0.035, 0.015);
}

function loadingBays(M, s, bayW, bayX, airport, expanded) {
  const f = s.front;
  for (const [i, x] of [-bayX, 0, bayX].entries()) {
    const h = 1.84, y = 1.34, panelW = bayW - 0.13;
    box(M.dark, x, y, f - 0.033, bayW, h + 0.08, 0.065);
    box(M.shutter, x, y, f - 0.005, panelW, h, 0.055);
    for (const dx of [-1, 1]) box(M.primary, x + dx * (bayW / 2 - 0.02), y, f + 0.012, 0.06, h + 0.08, 0.035);
    box(M.secondary, x, 2.40, f + 0.012, bayW + 0.04, 0.10, 0.035);
    for (let j = 0; j < 6; j++) {
      box(M.shutterLine, x, 0.47 + j * 0.32, f + 0.027, panelW - 0.08, 0.027, 0.018);
    }
    box(M.metal, x, 0.34, f + 0.033, 0.24, 0.025, 0.014);
    // Bay number plate and paired safety lamps.
    box(M.signBacking, x, 2.58, f + 0.03, 0.39, 0.18, 0.06);
    for (let j = 0; j <= i; j++) box(M.secondary, x - 0.10 + j * 0.10, 2.58, f + 0.064, 0.045, 0.09, 0.012);
    for (const dx of [-bayW / 2 - 0.11, bayW / 2 + 0.11]) {
      box(M.dark, x + dx, 2.25, f + 0.035, 0.09, 0.15, 0.055);
      box(M.light, x + dx, 2.25, f + 0.067, 0.05, 0.08, 0.014);
    }
    // The originals have three separate concrete loading steps, not a shared apron.
    const platformD = 0.44;
    box(M.floor, x, 0.21, f + platformD / 2, bayW + 0.22, 0.42, platformD);
    box(M.secondary, x, 0.085, f + 0.53, bayW + 0.34, 0.17, 0.18);
    if (i === 1) {
      // Keep the original personnel leaf inset into the centre roller shutter.
      box(M.dark, x, 1.22, f + 0.065, 0.76, 1.72, 0.08);
      box(M.door, x, 1.22, f + 0.105, 0.64, 1.60, 0.05);
      for (const dx of [-0.35, 0.35]) box(M.trim, x + dx, 1.22, f + 0.127, 0.045, 1.68, 0.018);
      box(M.trim, x, 2.07, f + 0.127, 0.74, 0.045, 0.018);
      box(M.metal, x + 0.20, 1.18, f + 0.14, 0.03, 0.17, 0.02);
      box(M.secondary, x, 0.54, f + 0.138, 0.40, 0.04, 0.018);
    }
    if (airport) {
      // Amber approach markings and short bumper pads distinguish the air-cargo docks.
      for (const dx of [-bayW * 0.34, bayW * 0.34]) box(M.secondary, x + dx, 0.30, f + 0.12, 0.12, 0.16, 0.20);
    } else {
      box(M.primary, x, 0.30, f + 0.12, 0.48, 0.10, 0.18);
    }
  }
}

function rooftopAC(M, s, side) {
  const xRatio = s.airport ? (s.expanded ? 0.375 : 0.378) : 0.370;
  const x = side * s.w * xRatio, z = -1.50;
  const contactY = roofY(s, x, z), width = s.airport ? 1.00 : 0.75, depth = 0.50;
  const baseH = s.expanded ? 0.03 : 0.025, bodyH = s.expanded ? 0.17 : 0.168;
  let rotX = 0, rotZ = 0, slope = 0;
  if (s.expanded) {
    slope = -(s.h - s.eave) * x / ((s.w / 2) ** 2 * Math.max(0.12, Math.sqrt(1 - (x / (s.w / 2)) ** 2)));
    rotZ = Math.atan(slope) * 180 / Math.PI;
  } else {
    slope = -s.rise * Math.sign(z) / (s.d / 2);
    rotX = Math.atan(-slope) * 180 / Math.PI;
  }
  const angle = (s.expanded ? rotZ : rotX) * Math.PI / 180;
  const lidH = s.expanded ? 0.03
    : (s.h - contactY - depth / 2 * Math.abs(Math.sin(angle))) / Math.cos(angle) - baseH - bodyH;
  const origin = [x, contactY, z];
  const place = part => transform(part, { rotX, rotZ, about: origin });
  const partBox = (material, lx, ly, lz, w, h, d, rounded = false) => {
    const part = rounded
      ? roundedBox(material, x + lx, contactY + ly, z + lz, w, h, d, 0.035, soft)
      : box(material, x + lx, contactY + ly, z + lz, w, h, d);
    place(part);
  };

  // The barrel roof curves away from a flat plinth. Short feet close the small
  // tangent gaps at its corners, keeping each cream unit planted on the roof.
  if (s.expanded) {
    for (const dx of [-width * 0.38, width * 0.38]) for (const dz of [-depth * 0.34, depth * 0.34]) {
      const wx = x + dx * Math.cos(angle), wy = contactY + dx * Math.sin(angle), wz = z + dz;
      const roofAtFoot = roofY(s, wx, wz), gap = Math.max(0, wy - roofAtFoot);
      if (gap > 0.006) box(M.metal, wx, roofAtFoot + gap / 2, wz, 0.055, gap + 0.01, 0.055);
    }
  }

  partBox(M.metal, 0, baseH / 2, 0, width * 0.90, baseH, depth * 0.90);
  partBox(M.trim, 0, baseH + bodyH / 2, 0, width, bodyH, depth, true);
  partBox(M.trim, 0, baseH + bodyH + lidH / 2, 0, width, lidH, depth);
  for (let i = 0; i < 3; i++) {
    const ly = baseH + bodyH * (0.26 + i * 0.24);
    partBox(M.roofRib, 0, ly, depth / 2 + 0.007, width * 0.64, 0.014, 0.014);
  }
}

function sideUnit(M, s, airport, side) {
  const x = side * (s.w / 2 - 0.13), z = s.front - (s.front - s.back) * 0.38, y = 1.66;
  box(M.trim, x, y, z, 0.22, 0.58, 0.82);
  box(M.primary, x + side * 0.07, y, z, 0.08, 0.48, 0.70);
  cylinder(M.dark, side * (s.w / 2 - 0.025), y, z - 0.12, 0.16, 0.025, { ...tube, axis: 'x' });
  cylinder(M.metal, side * (s.w / 2 - 0.020), y, z - 0.12, 0.055, 0.018, { ...tube, axis: 'x' });
  for (let i = 0; i < 4; i++) box(M.trim, side * (s.w / 2 - 0.012), y - 0.18 + i * 0.12, z + 0.24, 0.018, 0.025, 0.30);
  for (const dz of [-0.30, 0.30]) box(M.metal, side * (s.w / 2 - 0.16), y - 0.34, z + dz, 0.32, 0.06, 0.07);
  // Rain pipe at the rear corner, kept inside the original envelope.
  const pz = s.back + 0.18, py = (s.eave + 0.25) / 2;
  cylinder(M.primary, side * (s.w / 2 - 0.045), py, pz, 0.035, s.eave - 0.25, tube);
  for (const yy of [0.55, 1.75, s.eave - 0.25]) box(M.metal, side * (s.w / 2 - 0.035), yy, pz, 0.07, 0.035, 0.10);
}

function pot(M, x, z, scale = 1) {
  const ph = 0.24 * scale, r = 0.14 * scale;
  cylinder(M.pot, x, ph / 2, z, r, ph, tube);
  cylinder(M.secondary, x, ph - 0.01, z, r + 0.02, 0.035, tube);
  cylinder(M.dark, x, ph + 0.005, z, r * 0.78, 0.012, tube);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2, px = x + Math.cos(a) * r * 0.42, pz = z + Math.sin(a) * r * 0.42;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, px, ph + 0.15 * scale, pz, 0.12 * scale, 0.20 * scale, 0.10 * scale, 0.025, soft);
    transform(leaf, { rotY: i * 90, rotZ: i % 2 ? -18 : 18, about: [px, ph + 0.10 * scale, pz] });
  }
}

function streetDetails(M, s, airport, expanded) {
  const outer = s.d / 2, f = s.front;
  // One modest slatted bench and a paired recycling bin live beside the loading approach.
  const bx = s.w * 0.39, bz = f + (outer - f) * 0.56;
  for (const dx of [-0.34, 0.34]) {
    box(M.metal, bx + dx, 0.22, bz, 0.045, 0.44, 0.29);
    box(M.metal, bx + dx, 0.60, bz - 0.12, 0.045, 0.38, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.45, bz - 0.09 + i * 0.09, 0.96, 0.05, 0.07);
  for (let i = 0; i < 2; i++) {
    const x = s.w * 0.455 - i * 0.38, z = f + (outer - f) * 0.53;
    roundedBox(i ? M.secondary : M.primary, x, 0.27, z, 0.31, 0.50, 0.30, 0.025, soft);
    box(M.dark, x, 0.53, z, 0.34, 0.045, 0.32);
    box(M.trim, x, 0.36, z + 0.156, 0.17, 0.12, 0.018);
  }
  pot(M, -s.w * 0.445, f + (outer - f) * 0.62, 0.82);
  pot(M, s.w * 0.44, f + (outer - f) * 0.78, 0.82);

  // A compact, distinctly useful cargo detail sits under the eave at the far side of the entry.
  const cx = s.w * 0.27, cz = f + 0.30;
  for (const dx of [-0.25, 0.25]) box(M.wood, cx + dx, 0.07, cz, 0.10, 0.14, 0.48);
  for (const dz of [-0.16, 0, 0.16]) box(M.wood, cx, 0.15, cz + dz, 0.67, 0.04, 0.12);
  for (const [dx, y, mat] of [[-0.15, 0.39, M.crate1], [0.16, 0.35, M.crate2], [0.10, 0.67, M.crate1]]) {
    box(mat, cx + dx, y, cz, 0.30, y > 0.5 ? 0.25 : 0.38, 0.32);
    box(M.secondary, cx + dx, y, cz + 0.166, 0.16, 0.055, 0.015);
    box(M.trim, cx + dx, y, cz + 0.177, 0.035, 0.17, 0.014);
  }
  if (airport) {
    // Baggage trolley with two luggage cases, entirely inside the roofed frontage.
    const tx = -s.w * 0.17, tz = f + (outer - f) * 0.61;
    for (const dx of [-0.35, 0.35]) cylinder(M.dark, tx + dx, 0.13, tz, 0.11, 0.06, { ...tube, axis: 'x' });
    box(M.metal, tx, 0.31, tz, 0.86, 0.06, 0.46);
    for (const dx of [-0.25, 0.20]) {
      roundedBox(dx < 0 ? M.crate2 : M.crate1, tx + dx, 0.60, tz, 0.36, 0.50, 0.34, 0.035, soft);
      box(M.trim, tx + dx, 0.63, tz + 0.18, 0.13, 0.07, 0.018);
    }
    for (const dx of [-0.36, 0.36]) box(M.metal, tx + dx, 0.62, tz - 0.20, 0.035, 0.62, 0.035);
    box(M.metal, tx, 0.92, tz - 0.20, 0.75, 0.035, 0.035);
  } else if (expanded) {
    // The enlarged road-and-rail variant gets a hand truck beside its parcels.
    const tx = -s.w * 0.16, tz = f + (outer - f) * 0.60;
    for (const dx of [-0.22, 0.22]) cylinder(M.dark, tx + dx, 0.09, tz, 0.085, 0.06, { ...tube, axis: 'x' });
    box(M.metal, tx, 0.20, tz, 0.58, 0.06, 0.34);
    for (const dx of [-0.23, 0.23]) box(M.metal, tx + dx, 0.56, tz - 0.13, 0.035, 0.70, 0.035);
    box(M.metal, tx, 0.90, tz - 0.13, 0.50, 0.035, 0.035);
    box(M.crate2, tx, 0.53, tz, 0.42, 0.52, 0.32);
  }
}

function identityBadge(M, s, airport) {
  const x = airport ? s.w * 0.30 : -s.w * 0.30, y = 2.74, z = s.front + 0.025;
  if (airport) {
    // Minimal wing-and-tail emblem, clear of the door and number plate.
    box(M.primary, x, y, z, 0.30, 0.07, 0.035);
    const wing = box(M.secondary, x, y, z + 0.025, 0.44, 0.035, 0.025);
    transform(wing, { rotZ: -8, about: [x, y, z + 0.025] });
    box(M.secondary, x, y + 0.09, z + 0.025, 0.10, 0.13, 0.025);
  } else {
    cylinder(M.primary, x, y, z, 0.17, 0.045, { ...tube, axis: 'z' });
    cylinder(M.secondary, x, y, z + 0.03, 0.09, 0.018, { ...tube, axis: 'z' });
    box(M.trim, x, y, z + 0.044, 0.26, 0.025, 0.014);
  }
}

export default async function make(row) {
  const airport = row.name.includes('공항'), expanded = row.name.includes('B ·');
  const { M, materials, textures } = await createMaterials(airport, expanded);
  const entrance = row.entrance ?? { x: -row.w * 0.42, z: row.d / 2 - 0.67, nx: 0, nz: 1 };
  const s = {
    w: row.w, d: row.d, h: row.h, airport, expanded, entrance,
    front: entrance.z, back: -row.d / 2 + 0.08,
    roofBack: -row.d / 2, roofFront: expanded ? entrance.z - 0.013 : row.d / 2,
    roofPeak: expanded ? row.h : row.h - 0.06,
    eave: expanded ? row.h - 1.10 : row.h - 0.62,
    rise: expanded ? 0 : 0.56,
    ridgeX: row.w / 2 - 0.80, ridgeZ: row.d / 2 - 0.90,
  };

  // The original's low plinth and deep full-width roof are kept within its exact catalog envelope.
  box(M.floor, 0, 0.10, (s.back + s.front) / 2, s.w - 0.14, 0.20, s.front - s.back);
  makeRoof(M, s);
  backAndSides(M, s);

  const windowW = expanded ? 1.02 : 0.94, windowH = 0.44, windowY = expanded ? 3.02 : 2.91;
  const windowXs = expanded ? [-s.w * 0.38, 0, s.w * 0.38] : [-s.w * 0.39, s.w * 0.39];
  const { bayW, bayX } = frontWalls(M, s, windowXs, windowY, windowW, windowH);
  for (const x of windowXs) windowBay(M, s, x, windowY, windowW, windowH, airport);
  loadingBays(M, s, bayW, bayX, airport, expanded);
  entryDoor(M, s, airport, expanded);

  // Korean fascia board, entrance number and a small cargo/airport identity mark.
  const signY = expanded ? 3.58 : 3.16;
  box(M.signBacking, 0, signY, s.front + 0.055, 2.92, 0.47, 0.10);
  for (const dx of [-1.49, 1.49]) box(M.secondary, dx, signY, s.front + 0.108, 0.045, 0.39, 0.014);
  decal(M.sign, 0, signY, s.front + 0.112, 2.78, 0.39, '+z');
  identityBadge(M, s, airport);

  for (const side of [-1, 1]) sideUnit(M, s, airport, side);
  rooftopAC(M, s, -1);
  rooftopAC(M, s, 1);
  streetDetails(M, s, airport, expanded);

  return { materials, textures, bake: { strength: 0.15 } };
}
