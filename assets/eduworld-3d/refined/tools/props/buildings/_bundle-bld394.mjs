import { allParts, box, cylinder, decal, prism, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { abbey, pavilion } from './_bundle-bld394-heritage.mjs';

const linear = (rgb) => [...rgb.map((n) => {
  const s = n / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const bounds = (p) => ({
  min: [0, 1, 2].map((k) => Math.min(...p.map((v) => v[k]))),
  max: [0, 1, 2].map((k) => Math.max(...p.map((v) => v[k]))),
});

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat(), part = {
    material, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap((v) => [v[0], v[1]]), indices, box: bounds(vertices),
  };
  allParts().push(part);
  return part;
}

function beam(material, a, b, thickness = 0.06, depth = thickness) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const center = a.map((v, k) => (v + b[k]) / 2), p = box(material, ...center, thickness, length, depth);
  const up = delta.map((v) => v / length);
  let across = [up[2], 0, -up[0]], mag = Math.hypot(...across);
  if (mag < 1e-6) { across = [1, 0, 0]; mag = 1; }
  across = across.map((v) => v / mag);
  const deep = [across[1] * up[2] - across[2] * up[1], across[2] * up[0] - across[0] * up[2], across[0] * up[1] - across[1] * up[0]];
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = p.positions.slice(i, i + 3).map((v, k) => v - center[k]);
    const n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = center[k] + across[k] * q[0] + up[k] * q[1] + deep[k] * q[2];
      p.normals[i + k] = across[k] * n[0] + up[k] * n[1] + deep[k] * n[2];
    }
  }
  p.box = bounds(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)));
  return p;
}

function lathe(material, x, z, bottom, profile, segments = 12) {
  const rings = profile.map(([r, y]) => Array.from({ length: segments }, (_, i) => {
    const a = 2 * Math.PI * i / segments;
    return [x + r * Math.cos(a), bottom + y, z + r * Math.sin(a)];
  }));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = (i + 1) % segments;
    face(material, [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]]);
  }
}

function cone(material, x, z, bottom, radius, height, segments = 12) {
  const p = [[radius, 0], [radius * .84, height * .10], [radius * .56, height * .38], [radius * .27, height * .72], [0, height]];
  lathe(material, x, z, bottom, p, segments);
}

function signArt() {
  const rows = [
    ['성 바실리 대성당', '세계 문화유산 · 러시아'],
    ['노이슈반슈타인성', '바이에른 왕의 성 · 방문 안내'],
    ['몽생미셸 수도원', '바다 위 수도원 · 역사 안내'],
    ['경복궁 경회루', '국보 · 궁궐 연회 누각'],
  ];
  const svg = rows.map(([title, sub], i) => {
    const y = i * 64;
    return `<g transform="translate(0 ${y})"><rect x="3" y="3" width="506" height="58" rx="9" fill="#315848" stroke="#d8b76a" stroke-width="3"/><text x="256" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" fill="#fff1cf">${title}</text><text x="256" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#e8d5a6">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${svg}</svg>`, 512, 256);
}

function numberArt() {
  const cells = ['06-1', '07-1', '08-1', '09-1'].map((text, i) =>
    `<g transform="translate(${i * 64} 0)"><rect width="64" height="64" fill="#f1e6c6"/><text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="27" fill="#315848">${text}</text></g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64">${cells}</svg>`, 256, 64);
}

function heritageAddress(M, x, y, z, number) {
  box(M.wood, x, y, z, .60, .29, .05);
  box(M.ivory, x, y, z + .031, .52, .21, .018);
  const tile = Number(number.slice(0, 2)) - 6, left = tile / 4, right = (tile + 1) / 4;
  const part = decal(M.number, x, y, z + .046, .50, .20, '+z');
  part.uvs = [left + .008, .96, right - .008, .96, right - .008, .04, left + .008, .04];
}

function sign(M, tile, x, y, z, w, h) {
  box(M.wood, x, y, z - .035, w + .16, h + .14, .08);
  box(M.gold, x, y, z + .009, w + .08, h + .065, .018);
  const p = decal(M.sign, x, y, z + .020, w, h, '+z');
  const v0 = tile * .25, v1 = v0 + .25;
  p.uvs = [.004, v1 - .004, .996, v1 - .004, .996, v0 + .004, .004, v0 + .004];
}

function windowFront(M, x, y, z, w, h, scene = 0) {
  box(M.wood, x, y, z - .012, w + .16, h + .16, .12);
  box(M.glass, x, y, z + .057, w, h, .025);
  for (const s of [-1, 1]) {
    box(M.ivory, x + s * (w / 2 + .035), y, z + .086, .07, h + .12, .06);
    box(M.ivory, x, y + s * (h / 2 + .035), z + .086, w + .08, .07, .06);
  }
  box(M.wood, x, y, z + .102, .035, h, .022);
  box(M.wood, x, y - .07, z + .104, w, .035, .022);
  // Small interior silhouettes sit a few millimetres forward of the flat pane.
  if (scene % 2 === 0) {
    box(M.gold, x - w * .22, y - h * .19, z + .075, w * .18, h * .36, .018);
    box(M.teal, x + w * .20, y - h * .20, z + .075, w * .20, h * .30, .018);
    box(M.ivory, x, y + h * .22, z + .075, w * .56, .035, .020);
  } else {
    box(M.red, x - w * .23, y - h * .15, z + .075, w * .15, h * .44, .018);
    box(M.ivory, x + w * .18, y - h * .18, z + .075, w * .22, h * .32, .018);
    box(M.gold, x, y + h * .20, z + .075, w * .58, .035, .020);
  }
  box(M.stone, x, y - h / 2 - .075, z + .03, w + .24, .12, .24);
}

function castleWindow(M, x, y, z, w, h) {
  box(M.wood, x, y, z + .018, w + .14, h + .16, .12);
  box(M.glass, x, y, z + .091, w, h, .022);
  box(M.wood, x, y, z + .11, .035, h - .04, .022);
  box(M.gold, x, y, z + .11, w - .04, .035, .022);
  box(M.stone, x, y - h / 2 - .075, z + .025, w + .22, .12, .22);
}

function castleWindowBack(M, x, y, z, w, h) {
  const start = allParts().length;
  castleWindow(M, x, y, z, w, h);
  for (const part of allParts().slice(start)) transform(part, { rotY: 180, about: [x, y, z] });
}

function entrance(M, row, { floor = 0.08, width = 1.2, height = 2.0, door = M.door, openFrame = false } = {}) {
  const { x, z } = row.entrance;
  const faceZ = z - .055, cy = floor + height / 2;
  const frontRoom = Math.max(0, row.d / 2 - z);
  if (openFrame) {
    for (const side of [-1, 1]) {
      box(M.wood, x + side * (width / 2 + .05), cy + .09, faceZ, .10, height + .18, .16);
      box(M.ivory, x + side * width / 2, cy + .02, faceZ + .087, .06, height + .04, .04);
    }
    box(M.wood, x, floor + height + .13, faceZ, width + .20, .10, .16);
    box(M.ivory, x, floor + height + .02, faceZ + .087, width + .06, .07, .04);
  } else {
    box(M.wood, x, cy + .09, faceZ, width + .20, height + .18, .16);
    box(M.ivory, x, cy + .02, faceZ + .087, width + .05, height + .04, .04);
  }
  box(door, x, cy, z - .018, width - .08, height - .08, .055);
  box(M.red, x - width * .20, cy, z + .014, .025, height - .28, .018);
  box(M.red, x + width * .20, cy, z + .014, .025, height - .28, .018);
  box(M.gold, x + width * .27, cy - .04, z + .052, .045, .20, .025);
  if (openFrame) box(M.gold, x + width * .27, cy - .04, z + .028, .045, .10, .040);
  const sillDepth = Math.min(.52, Math.max(.03, frontRoom));
  box(M.stone, x, floor + .065, z + sillDepth / 2, width + .48, .13, sillDepth);
  box(M.ivory, x, floor + .12, z + sillDepth / 2, width + .26, .06, sillDepth * .82);
  for (const side of [-1, 1]) {
    box(M.wood, x + side * (width / 2 + .14), floor + height + .15, z - .01, .10, .30, .12);
    box(M.gold, x + side * (width / 2 + .14), floor + height + .14, z + .061, .16, .20, .04);
  }
  // Two compact steps fit the remaining frontage; near-edge doors get a single shallow sill.
  if (frontRoom > .68) {
    for (let i = 0; i < 2; i++) {
      const depth = .38 + i * .19;
      box(i ? M.stone : M.ivory, x, floor + .02 + i * .08, z + .40 + i * .18, width + .44 + i * .22, .12, depth);
    }
  } else if (frontRoom > .02) {
    box(M.stone, x, floor + .02, z + frontRoom / 2, width + .44, .12, frontRoom);
    box(M.ivory, x, floor + .085, z + frontRoom / 2, width + .22, .025, frontRoom * .78);
  }
  box(M.red, x + width / 2 + .34, floor + .58, z + .018, .42, .23, .035);
  box(M.gold, x + width / 2 + .34, floor + .58, z + .041, .31, .14, .012);
  box(M.gold, x - width / 2 - .29, floor + 2.22, z + .10, .09, .25, .10);
  box(M.ivory, x - width / 2 - .29, floor + 2.08, z + .15, .11, .12, .11);
  if (openFrame) box(M.wood, x - width / 2 - .29, floor + 2.15, z + .025, .10, .10, .16);
}

function address(M, x, y, z, number = '12-3') {
  box(M.wood, x, y, z, .60, .29, .05);
  box(M.ivory, x, y, z + .031, .52, .21, .018);
  const bars = number === '12-3' ? [-.16, -.05, .03, .16] : [-.15, -.04, .08, .18];
  for (let i = 0; i < bars.length; i++) box(i % 2 ? M.red : M.teal, x + bars[i], y, z + .043, .025, .13, .012);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .16 * scale, z, .15 * scale, .30 * scale, { seg: 8, res: 20 });
  cylinder(M.gold, x, .31 * scale, z, .16 * scale, .035 * scale, { seg: 8, res: 20 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .4, dx = Math.cos(a) * .12 * scale, dz = Math.sin(a) * .10 * scale;
    beam(M.teal, [x, .32 * scale, z], [x + dx, .75 * scale, z + dz], .045 * scale, .035 * scale);
    box(i % 2 ? M.leaf : M.teal, x + dx, .77 * scale, z + dz, .19 * scale, .12 * scale, .12 * scale);
  }
}

function bench(M, x, z, width = 1.45) {
  for (const dx of [-width * .36, width * .36]) {
    box(M.wood, x + dx, .24, z, .10, .48, .30);
    box(M.wood, x + dx, .62, z - .12, .08, .52, .08);
  }
  for (let i = 0; i < 3; i++) box(M.gold, x, .50, z - .11 + i * .11, width, .07, .085);
  box(M.wood, x, .73, z - .12, width, .09, .07);
}

function detailsNearEntry(M, row, index) {
  const { x, z } = row.entrance, half = row.w / 2;
  const sideX = Math.min(half - .6, x + (x >= 0 ? -2.1 : 2.1));
  sign(M, index, x, 3.05, z + .015, Math.min(3.55, row.w * .34), .60);
  heritageAddress(M, x + 1.0, 1.76, z + .005, '06-1');
  const furniture = allParts().length;
  plant(M, Math.max(-half + .55, x - 2.25), Math.min(row.d / 2 - .52, z + .82), .9);
  plant(M, Math.min(half - .55, x + 2.25), Math.min(row.d / 2 - .52, z + .82), .9);
  bench(M, Math.max(-half + 1.5, Math.min(half - 1.5, x - 3.1)), Math.min(row.d / 2 - .72, z + .9), 1.35);
  box(M.teal, sideX + .66, .42, z + .50, .38, .78, .36);
  box(M.wood, sideX + .66, .84, z + .50, .40, .07, .37);
  box(M.gold, sideX + .66, .49, z + .69, .18, .12, .025);
  for (const part of allParts().slice(furniture)) transform(part, { move: [0, .16, 0] });
}

function addUtilities(M, row, x, z, wallY = 2.4) {
  const sx = Math.max(-row.w / 2 + .5, Math.min(row.w / 2 - .5, x));
  box(M.stone, sx, wallY - .25, z + .08, .82, .06, .28);
  box(M.ivory, sx, wallY, z + .02, .77, .45, .34);
  box(M.dark, sx, wallY, z + .205, .64, .29, .025);
  cylinder(M.dark, sx, wallY, z + .23, .13, .03, { axis: 'z', seg: 10, res: 20 });
  for (let i = -2; i <= 2; i++) box(M.steel, sx, wallY + i * .045, z + .252, .24, .012, .015);
  const pipeX = Math.min(row.w / 2 - .24, sx + .60);
  cylinder(M.teal, pipeX, Math.min(row.h - .2, (wallY + row.h * .55) / 2), z + .16, .035, Math.max(1, row.h * .55 - wallY), { seg: 8, res: 30 });
  for (const y of [.55, wallY, row.h * .52]) box(M.gold, pipeX, y, z + .16, .12, .04, .08);
}

function cathedral(M, row) {
  // Original thin taupe ground plate and terracotta plinth, without an added gilt terrace band.
  box(M.ground, 0, .08, 0, row.w, .16, row.d);
  box(M.terracotta, 0, .81, 0, 10.4, 1.30, 10.4);
  const coreZ = -.18, coreD = row.d - 4.4, coreW = row.w - 5.2;
  box(M.brick, 0, 2.22, coreZ, coreW, 1.9, coreD);
  for (const y of [1.55, 3.10]) box(M.stone, 0, y, -.18, row.w - 3.28, .16, row.d - 3.28);
  // Repeated blind arches and turquoise medallions enliven the broad masonry plinth.
  for (const side of [-1, 1]) for (let i = -3; i <= 3; i++) {
    const x = i * 1.32, z = side > 0 ? coreZ + coreD / 2 + .04 : coreZ - coreD / 2 - .04;
    box(M.ivory, x, 2.72, z, .66, 1.42, .075);
    box(M.teal, x, 2.72, z + side * .044, .35, .83, .035);
    box(M.gold, x, 3.56, z + side * .068, .70, .09, .035);
  }
  const towers = [
    [0, -.30, 1.28, 7.55, 3.50, 0],
    [-3.78, -3.78, .78, 6.45, 1.62, 1], [0, -4.10, .76, 6.15, 1.70, 2], [3.78, -3.78, .78, 6.35, 1.62, 3],
    [-4.10, 0, .74, 6.20, 1.66, 4], [4.10, 0, .74, 6.30, 1.63, 5],
    [-3.78, 3.30, .79, 6.40, 1.62, 6], [0, 3.90, .78, 6.28, 1.64, 7], [3.78, 3.30, .79, 6.18, 1.64, 8],
  ];
  const colors = [M.rose, M.gold, M.teal, M.red, M.mint, M.blue, M.gold, M.teal, M.rose];
  towers.forEach(([x, z, r, bodyTop, requestedDomeH, i]) => {
    const domeH = Math.min(requestedDomeH, row.h - bodyTop - .73);
    const bottom = 3.10;
    cylinder(M.brick, x, (bottom + bodyTop) / 2, z, r, bodyTop - bottom, { seg: 12, res: .55 });
    cylinder(M.ivory, x, bodyTop - .05, z, r + .09, .20, { seg: 12, res: 20 });
    cylinder(M.gold, x, bodyTop + .10, z, r * .79, .11, { seg: 12, res: 20 });
    const profile = [[r * .58, 0], [r * .82, domeH * .12], [r, domeH * .33], [r * .91, domeH * .48],
      [r * .65, domeH * .63], [r * .50, domeH * .74], [r * .70, domeH * .83], [r * .53, domeH * .94], [0, domeH]];
    lathe(colors[i], x, z, bodyTop + .16, profile, 12);
    for (let ray = 0; ray < 8; ray++) {
      const a = ray * Math.PI / 4, xx = x + Math.cos(a), zz = z + Math.sin(a);
      beam(M.gold, [x + Math.cos(a) * r * .61, bodyTop + .28, z + Math.sin(a) * r * .61],
        [x + Math.cos(a) * r * .10, bodyTop + .16 + domeH * .88, z + Math.sin(a) * r * .10], .022, .022);
      if (ray % 2 === 0) cylinder(M.gold, xx, bodyTop + domeH * .35, zz, .035, .06, { seg: 6, res: 20 });
    }
    const top = bodyTop + .16 + domeH;
    cylinder(M.ivory, x, top + .09, z, r * .22, .18, { seg: 8, res: 20 });
    beam(M.gold, [x, top + .16, z], [x, top + .57, z], .055, .055);
    beam(M.gold, [x - .18, top + .42, z], [x + .18, top + .42, z], .05, .05);
  });
  const { x, z } = row.entrance;
  // Modest projecting portal on the same red plinth; its outer edge stays within the catalog square.
  box(M.brick, x, 1.82, z - .55, 2.45, 2.75, 1.05);
  entrance(M, row, { floor: .20, width: 1.24, height: 2.15, openFrame: true });
  detailsNearEntry(M, row, 0);
  // A small condenser sits on the plinth's back wall, with its bracket touching the masonry.
  box(M.ivory, -4.55, .94, -5.30, .72, .44, .30);
  box(M.stone, -4.55, .69, -5.30, .82, .06, .40);
  for (let i = -2; i <= 2; i++) box(M.steel, -4.55, .94 + i * .055, -5.46, .58, .018, .024);
  cylinder(M.teal, -3.78, 4.66, -4.585, .025, 3.02, { seg: 8, res: 20 });
  for (const y of [3.3, 4.6, 6.0]) box(M.gold, -3.78, y, -4.57, .10, .04, .09);
}

function turret(M, x, z, radius, base, shaftTop, peak, color) {
  const h = shaftTop - base;
  cylinder(M.stone, x, base + .11, z, radius, .22, { seg: 12, res: 20 });
  cylinder(M.ivory, x, base + h / 2, z, radius, h, { seg: 12, res: .8 });
  for (let y = base + 1.1; y < shaftTop - .4; y += 1.45) {
    cylinder(M.gold, x, y, z, radius * .97, .075, { seg: 12, res: 20 });
    box(M.glass, x, y + .57, z + radius * .91, radius * .47, .67, .055);
    box(M.wood, x, y + .57, z + radius * .95, radius * .56, .075, .075);
  }
  cylinder(M.brick, x, shaftTop, z, radius * .98, .32, { seg: 12, res: 20 });
  cone(color, x, z, shaftTop + .16, radius * .98, peak - shaftTop - .16, 12);
  cylinder(M.gold, x, peak - .20, z, .08, .22, { seg: 8, res: 20 });
}

function castle(M, row) {
  const front = row.entrance.z, back = -row.d / 2 + .38;
  const depth = front - back, centerZ = (front + back) / 2;
  // Keep the broad two-wing keep, stepped courtyard mass and gabled slate roofs.
  box(M.stone, 0, .16, centerZ, row.w - 1.5, .32, depth + .35);
  const wings = [
    { x: -3.10, w: 6.45, z: centerZ - .05, d: depth },
    { x: 3.10, w: 6.45, z: centerZ + .12, d: depth - .30 },
  ];
  wings.forEach((wing, i) => {
    const y0 = .32, eave = 8.10 + (i ? .15 : 0);
    box(i ? M.ivory : M.wall, wing.x, (eave + y0) / 2, wing.z, wing.w, eave - y0, wing.d);
    box(M.stone, wing.x, .57, wing.z, wing.w + .10, .30, wing.d + .10);
    for (const y of [2.60, 4.80, 7.0]) box(M.gold, wing.x, y, front + .012, wing.w - .10, .095, .045);
    prism(M.roof, i ? M.ivory : M.wall, wing.x, eave, wing.z, wing.w + .26, wing.d + .22, 1.72,
      { ridge: 'x', slab: .14, res: 20, uv: 1.4 });
    for (let floor = 0; floor < 3; floor++) for (let j = 0; j < 4; j++) {
      const wx = wing.x + (j - 1.5) * (wing.w - .8) / 3;
      if (Math.abs(wx - row.entrance.x) < .95) continue;
      castleWindow(M, wx, 1.38 + floor * 2.2, front - .14, .64, 1.12);
    }
  });
  // Two low return wings physically join the forward corner towers to the keep.
  for (const side of [-1, 1]) {
    const x = side * 5.48, z = front + 2.23;
    box(M.wall, x, 4.20, z, 1.56, 7.76, 4.48);
    box(M.stone, x, .55, z, 1.70, .34, 4.62);
    prism(M.roof, M.wall, x, 8.08, z, 1.72, 4.72, 1.12,
      { ridge: 'x', slab: .13, res: 20, uv: 1.2 });
  }
  // Central rear range joins the two wings and keeps the stepped castle plan recognizable.
  box(M.wall, 0, 5.25, back + 1.65, 4.65, 9.86, 3.2);
  prism(M.roof, M.wall, 0, 10.18, back + 1.65, 4.9, 3.5, 1.35,
    { ridge: 'x', slab: .14, res: 20, uv: 1.4 });
  for (const sx of [-1, 1]) for (const z of [back + .85, front - .25]) {
    box(M.ivory, sx * 2.34, 4.65, z, .24, 7.7, .24);
    for (const y of [1.0, 5.6]) box(M.gold, sx * 2.34, y, z + (z > 0 ? .14 : -.14), .35, .11, .12);
  }
  // The back elevation keeps its orderly windows rather than becoming a blank shell.
  for (const wing of wings) for (const dx of [-2.0, 0, 2.0]) for (const y of [2.55, 5.0, 7.15]) {
    const wx = wing.x + dx, wallBack = wing.z - wing.d / 2;
    castleWindowBack(M, wx, y, wallBack + .07, .72, 1.20);
  }
  const rx = row.w / 2 - .90, rz = row.d / 2 - .90;
  const corners = [[-rx, -rz, 12.5], [rx, -rz, 13.3], [-rx, rz, 12.8], [rx, rz, row.h]];
  corners.forEach(([x, z, peak]) => turret(M, x, z, .90, .16, peak - 4.45, peak, M.roof));
  // Smaller roof turrets repeat the source's clustered skyline without changing the silhouette.
  turret(M, -4.05, .55, .69, 7.2, 10.15, 12.25, M.blue);
  turret(M, 4.05, -.60, .69, 7.2, 10.0, 12.0, M.red);
  const { x, z } = row.entrance;
  entrance(M, row, { floor: .28, width: 1.42, height: 2.28, door: M.door });
  // The tall entrance sign stands clear of the portal and front gable edge.
  sign(M, 1, x, 3.18, z + .15, 3.05, .66);
  address(M, x + 1.03, 1.55, z + .13, '07-1');
  plant(M, -5.7, z + .75, .88);
  plant(M, 5.55, z + .72, .88);
  bench(M, -5.05, z + .95, 1.55);
  addUtilities(M, row, -row.w / 2 + 1.20, back + .38, 2.35);
  // A short gutter and downpipe sit on the rear-facing roof return.
  box(M.teal, 0, 8.15, back - .04, 5.0, .08, .10);
  cylinder(M.teal, -5.7, 4.0, back + .12, .04, 7.8, { seg: 8, res: .6 });
}

function verifyBounds(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(min[k] - expectedMin[k]) > .003 || Math.abs(max[k] - expectedMax[k]) > .003) {
      const lowPart = parts.reduce((best, p, i) => p.box.min[k] < parts[best].box.min[k] ? i : best, 0);
      const highPart = parts.reduce((best, p, i) => p.box.max[k] > parts[best].box.max[k] ? i : best, 0);
      throw new Error(`${row.short} bounds axis ${k}: ${min[k]}..${max[k]}, expected ${expectedMin[k]}..${expectedMax[k]} (parts ${lowPart}/${parts[lowPart].material}/${JSON.stringify(parts[lowPart].box)}, ${highPart}/${parts[highPart].material}/${JSON.stringify(parts[highPart].box)})`);
    }
  }
}

export default async function make(row) {
  const materials = [], M = {};
  const add = (key, name, color, texture) => {
    M[key] = materials.length;
    materials.push({ name, ...(texture === undefined ? { color: linear(color) } : { texture }) });
  };
  add('stone', 'Honey-grey dressed foundation stone', [183, 156, 119]);
  add('brick', 'Terracotta and sandstone masonry', [177, 112, 77]);
  add('wall', 'Warm limestone walls', [226, 210, 171]);
  add('ivory', 'Bright ivory trim and columns', [238, 228, 196]);
  add('roof', 'Deep blue slate roof', [91, 114, 121]);
  add('roofEdge', 'Slate eaves and ridge cap', [76, 94, 97]);
  add('wood', 'Rich walnut framing', [117, 69, 42]);
  add('red', 'Vermilion timber and door accents', [164, 61, 43]);
  add('teal', 'Jade green details and glazing', [47, 130, 132]);
  add('blue', 'Blue-green enamel', [54, 135, 154]);
  add('mint', 'Emerald enamel', [64, 148, 105]);
  add('rose', 'Rose enamel roof ornaments', [186, 101, 135]);
  add('gold', 'Warm gilt fittings', [197, 145, 49]);
  add('door', 'Saturated oxblood entry doors', [85, 27, 28]);
  add('glass', 'Clean blue-green window panes', [73, 143, 158]);
  add('dark', 'Dark service fan and hardware', [50, 61, 60]);
  add('steel', 'Cool steel louvers', [112, 139, 143]);
  add('pot', 'Terracotta planters', [163, 83, 55]);
  add('leaf', 'Sage garden foliage', [83, 139, 71]);
  add('sign', 'Korean heritage signboard atlas', [255, 255, 255], 0);
  if (row.short !== 'landmark-her-07-v1') add('number', 'Shared heritage number plates', [255, 255, 255], 1);
  const original = (key, name, color) => {
    M[key] = materials.length;
    materials.push({ name, color: [...color, 1] });
  };
  original('ground', 'Original pale taupe ground plate', [.578, .521, .413]);
  original('terracotta', 'Original terracotta plinth', [.509, .287, .202]);
  original('rampart', 'Grey-taupe rampart stone', [.413, .371, .292]);
  original('limestone', 'Clear cream abbey limestone', [.94, .86, .68]);
  original('paleStone', 'White warm palace stone', [.947, .871, .708]);
  original('heritageSlate', 'Original blue slate roof', [.122, .178, .202]);
  original('slateRibs', 'Original slate ridge and hip caps', [.220, .305, .328]);
  original('palaceRed', 'Vermilion palace columns', [.474, .171, .117]);
  original('palaceOchre', 'Ochre palace beams and floor', [.617, .402, .165]);
  original('dancheong', 'Jade dancheong brackets', [.262, .418, .319]);
  original('abbeyGlass', 'Clean green abbey window panes', [.138, .262, .227]);
  const details = { face, beam, sign, entrance, address: heritageAddress, plant, bench };

  if (row.short === 'landmark-her-06-v1') cathedral(M, row);
  else if (row.short === 'landmark-her-07-v1') castle(M, row);
  else if (row.short === 'landmark-her-08-v1') abbey(M, row, details);
  else if (row.short === 'landmark-her-09-v1') pavilion(M, row, details);
  else throw new Error(`Unknown BLD394 landmark: ${row.short}`);
  verifyBounds(row);
  const textures = [await signArt()];
  if (row.short !== 'landmark-her-07-v1') textures.push(await numberArt());
  return { materials, textures, bake: { strength: .15 } };
}
