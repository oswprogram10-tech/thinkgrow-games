import { allParts, box, cylinder, decal, prism, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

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
    ['경복궁 경회루', '대한민국 보물 · 누각 안내'],
  ];
  const svg = rows.map(([title, sub], i) => {
    const y = i * 64;
    return `<g transform="translate(0 ${y})"><rect x="3" y="3" width="506" height="58" rx="9" fill="#315848" stroke="#d8b76a" stroke-width="3"/><text x="256" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" fill="#fff1cf">${title}</text><text x="256" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#e8d5a6">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${svg}</svg>`, 512, 256);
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

function entrance(M, row, { floor = 0.08, width = 1.2, height = 2.0, door = M.door } = {}) {
  const { x, z } = row.entrance;
  const faceZ = z - .055, cy = floor + height / 2;
  const frontRoom = Math.max(0, row.d / 2 - z);
  box(M.wood, x, cy + .09, faceZ, width + .20, height + .18, .16);
  box(M.ivory, x, cy + .02, faceZ + .087, width + .05, height + .04, .04);
  box(door, x, cy, z - .018, width - .08, height - .08, .055);
  box(M.red, x - width * .20, cy, z + .014, .025, height - .28, .018);
  box(M.red, x + width * .20, cy, z + .014, .025, height - .28, .018);
  box(M.gold, x + width * .27, cy - .04, z + .052, .045, .20, .025);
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
  sign(M, index, x, Math.min(row.h - 1.4, 3.25), z + .13, Math.min(3.55, row.w * .34), .60);
  address(M, sideX, 1.55, z + .12, index === 3 ? '08-2' : '12-3');
  plant(M, Math.max(-half + .55, x - 2.25), Math.min(row.d / 2 - .52, z + .82), .9);
  plant(M, Math.min(half - .55, x + 2.25), Math.min(row.d / 2 - .52, z + .82), .9);
  bench(M, Math.max(-half + 1.5, Math.min(half - 1.5, x - 3.1)), Math.min(row.d / 2 - .72, z + .9), 1.35);
  box(M.teal, sideX + .66, .42, z + .50, .38, .78, .36);
  box(M.wood, sideX + .66, .84, z + .50, .40, .07, .37);
  box(M.gold, sideX + .66, .49, z + .69, .18, .12, .025);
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
  // The two square red-stone tiers retain the source's compact platform and tower-cluster silhouette.
  box(M.stone, 0, .28, 0, row.w, .56, row.d);
  box(M.brick, 0, .91, 0, row.w - 1.7, .72, row.d - 1.7);
  box(M.gold, 0, 1.31, 0, row.w - 1.76, .11, row.d - 1.76);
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
  entrance(M, row, { floor: .04, width: 1.24, height: 2.15 });
  detailsNearEntry(M, row, 0);
  addUtilities(M, row, -row.w / 2 + 1.05, -row.d / 2 + 1.0, 2.4);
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

function abbey(M, row) {
  // The source is a stepped stone island with a church, a high spire and a low courtyard wing.
  const front = row.entrance.z, back = -row.d / 2;
  const plinthLayer = (y, h, insetX, insetBack, setback, gap, material) => {
    const left = -row.w / 2 + insetX, right = row.w / 2 - insetX;
    const b = back + insetBack, f = front - setback, depth = f - b, sideW = (right - left - gap) / 2;
    box(material, left + sideW / 2, y, (b + f) / 2, sideW, h, depth);
    box(material, right - sideW / 2, y, (b + f) / 2, sideW, h, depth);
    const rearD = Math.max(.2, depth - 1.5);
    box(material, row.entrance.x, y, b + rearD / 2, gap, h, rearD);
  };
  plinthLayer(.27, .54, 0, 0, 0, 3.25, M.stone);
  plinthLayer(1.03, .98, .53, .58, .36, 2.95, M.wall);
  plinthLayer(1.66, .24, 1.12, 1.16, .72, 2.65, M.brick);
  plinthLayer(2.48, 1.48, 1.58, 1.72, 1.04, 2.45, M.stone);
  box(M.ivory, 0, 3.25, -.28, row.w - 3.3, .16, row.d - 3.3);
  // Recessed arcade panels across the visible terrace face: open teal bays remain visible.
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.13, z = front - .10;
    if (Math.abs(x - row.entrance.x) < 1.8) continue;
    box(M.ivory, x, 2.38, z, .82, 1.12, .12);
    box(M.teal, x, 2.42, z + .07, .53, .74, .055);
    box(M.gold, x, 2.98, z + .11, .72, .085, .07);
    box(M.stone, x, 1.80, z + .13, .88, .10, .34);
  }
  const naveX = -2.12, naveZ = -.46, naveW = 5.85, naveD = 8.60, eave = 9.45;
  box(M.wall, naveX, (3.1 + eave) / 2, naveZ, naveW, eave - 3.1, naveD);
  box(M.brick, naveX, 3.58, naveZ, naveW + .10, .45, naveD + .12);
  prism(M.roof, M.wall, naveX, eave, naveZ, naveW + .42, naveD + .35, 1.62,
    { ridge: 'x', slab: .16, res: 20, uv: 1.5 });
  // Ribbed nave, small clerestory lights and a rose window keep the church facade richly legible.
  const facadeZ = naveZ + naveD / 2;
  for (const x of [naveX - 2.55, naveX + 2.55]) {
    box(M.stone, x, 6.25, facadeZ + .10, .24, 5.65, .21);
    box(M.gold, x, 3.58, facadeZ + .21, .42, .13, .12);
  }
  for (const x of [naveX - 1.52, naveX, naveX + 1.52]) {
    windowFront(M, x, 6.18, facadeZ + .06, .78, 1.24, Math.round(x * 10));
    windowFront(M, x, 8.27, facadeZ + .06, .62, .72, 1);
  }
  const naveBack = naveZ - naveD / 2;
  for (const x of [naveX - 1.52, naveX + 1.52]) for (const y of [6.08, 8.16]) {
    castleWindowBack(M, x, y, naveBack + .07, .76, 1.18);
  }
  for (const x of [naveX - 2.72, naveX + 2.72]) box(M.stone, x, 6.25, naveBack - .08, .24, 5.65, .22);
  cylinder(M.gold, naveX, 9.18, facadeZ + .20, .48, .10, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.teal, naveX, 9.18, facadeZ + .26, .33, .025, { axis: 'z', seg: 12, res: 20 });
  box(M.ivory, naveX, 9.18, facadeZ + .28, .045, .52, .018);
  box(M.ivory, naveX, 9.18, facadeZ + .28, .52, .045, .018);
  // Attached, lower cloister and its open central court follow the original right-hand roof block.
  const cx = 3.18, cz = -.10;
  box(M.ivory, cx, 3.42, cz, 3.86, .16, 4.90);
  for (const s of [-1, 1]) {
    box(M.ivory, cx + s * 2.01, 4.70, cz, .28, 2.82, 5.35);
    box(M.ivory, cx, 4.70, cz + s * 2.55, 4.30, 2.82, .28);
  }
  box(M.stone, cx, 3.36, cz, 4.48, .20, 5.53);
  box(M.roof, cx, 6.18, cz, 4.62, .18, 5.58);
  for (const s of [-1, 1]) {
    box(M.gold, cx + s * 1.24, 6.38, cz, .18, .25, 5.70);
    box(M.gold, cx, 6.38, cz + s * 2.74, 4.66, .25, .18);
  }
  for (const x of [1.45, 2.55, 3.65, 4.75]) windowFront(M, x, 4.76, cz + 2.69, .68, 1.25, x | 0);
  // The bell tower rises from the nave roof into the landmark's slender blue slate spire.
  const tx = naveX - .32, tz = naveZ - .20;
  box(M.ivory, tx, 12.17, tz, 2.40, 5.48, 2.50);
  for (const side of [-1, 1]) {
    windowFront(M, tx + side * .70, 12.10, tz + 1.70, .68, 1.25, side);
    box(M.stone, tx + side * 1.12, 12.16, tz, .16, 5.45, .18);
  }
  box(M.gold, tx, 14.95, tz, 2.62, .22, 2.72);
  cone(M.roof, tx, tz, 15.06, .91, row.h - 15.06, 12);
  // The doorway is at the original front marker, integrated into the projecting base-level portal.
  const { x, z } = row.entrance;
  box(M.wall, x - 2.0, 2.70, z - .90, 1.0, 5.25, 1.75);
  box(M.wall, x + 2.0, 2.70, z - .90, 1.0, 5.25, 1.75);
  box(M.wall, x, 5.38, z - 1.55, 3.0, .18, 1.05);
  entrance(M, row, { floor: 1.55, width: 1.32, height: 2.28, door: M.door });
  sign(M, 2, x, 4.42, z + .14, 3.50, .62);
  address(M, x + 1.38, 2.35, z + .12, '09-1');
  // Visitors' court furniture, planted urns, a discreet wall condenser and rainwater leader.
  plant(M, -5.85, 5.9, .95);
  plant(M, 5.85, 5.95, .95);
  bench(M, 5.05, 5.8, 1.65);
  addUtilities(M, row, -6.12, -5.85, 2.40);
  box(M.stone, x, .07, (front + row.d / 2) / 2, 2.35, .14, row.d / 2 - front);
  box(M.ivory, x, .15, (front + row.d / 2) / 2, 2.12, .035, row.d / 2 - front);
  for (let i = 0; i < 8; i++) {
    const sx = -4.05 + i * .54, top = (i + 1) * .18;
    box(i % 2 ? M.stone : M.ivory, sx, top - .09, front + .10, .56, .18, .19);
    box(M.gold, sx, top - .012, front + .10, .56, .024, .19);
  }
  beam(M.gold, [-4.34, .34, front + .075], [.30, 1.82, front + .075], .045, .045);
  for (const x of [-6.70, 6.70]) {
    cylinder(M.teal, x, 1.55, -5.72, .036, 2.8, { seg: 8, res: .5 });
    for (const y of [.44, 1.40, 2.50]) box(M.gold, x, y, -5.72, .12, .05, .08);
  }
}

function pavilion(M, row) {
  const floorY = 2.95, deckW = row.w * .80, deckD = row.d * .78;
  const entryZ = row.entrance.z, gapHalf = 1.25, gapRight = .95;
  // Raised timber floor on a tightly spaced pale stone forest of columns; all sides remain open.
  box(M.stone, 0, .12, 0, deckW + .25, .24, deckD + .25);
  for (const [cz, depth] of [[(entryZ + gapHalf + deckD / 2) / 2, deckD / 2 - entryZ - gapHalf],
    [(-deckD / 2 + entryZ - gapHalf) / 2, entryZ - gapHalf + deckD / 2]]) {
    if (depth <= 0) continue;
    box(M.wood, 0, floorY - .10, cz, deckW, .20, depth);
    box(M.gold, 0, floorY + .015, cz, deckW + .08, .07, depth + .08);
  }
  const midDepth = gapHalf * 2;
  if (deckW / 2 > gapRight) {
    const sideW = deckW / 2 - gapRight, sideX = gapRight + sideW / 2;
    box(M.wood, sideX, floorY - .10, entryZ, sideW, .20, midDepth);
    box(M.gold, sideX, floorY + .015, entryZ, sideW + .08, .07, midDepth + .08);
  }
  for (let ix = -2; ix <= 2; ix++) for (let iz = -2; iz <= 2; iz++) {
    const x = ix * deckW / 4, z = iz * deckD / 4;
    cylinder(M.ivory, x, 1.46, z, .15, 2.72, { seg: 8, res: .8 });
    cylinder(M.stone, x, .14, z, .27, .28, { seg: 8, res: 20 });
    cylinder(M.gold, x, 2.80, z, .23, .16, { seg: 8, res: 20 });
  }
  // Dark timber girts and airy painted rail panels maintain the source's open pavilion walls.
  for (const y of [3.30, 3.80, 4.28]) {
    box(M.wood, 0, y, deckD / 2 - .08, deckW - .15, .10, .16);
    box(M.wood, 0, y, -deckD / 2 + .08, deckW - .15, .10, .16);
    box(M.wood, deckW / 2 - .08, y, 0, .16, .10, deckD - .15);
    box(M.wood, -deckW / 2 + .08, y, 0, .16, .10, deckD - .15);
  }
  for (const x of [-deckW * .38, -deckW * .19, 0, deckW * .19, deckW * .38]) {
    for (const z of [-deckD / 2 + .10, deckD / 2 - .10]) {
      if (Math.abs(x) < .9 && Math.abs(z - row.entrance.z) < 1.4) continue;
      box(M.red, x, 3.88, z, .065, .94, .065);
      box(M.teal, x, 3.88, z + (z > 0 ? .055 : -.055), .035, .64, .024);
    }
  }
  // Dancheong-painted brackets, short rafters and exposed roof beams around all four eaves.
  for (let x = -deckW / 2 + .3; x <= deckW / 2 - .3; x += .58) {
    box(M.red, x, 4.57, deckD / 2 - .08, .19, .45, .11);
    box(M.teal, x, 4.57, deckD / 2 - .148, .07, .36, .025);
    box(M.red, x, 4.57, -deckD / 2 + .08, .19, .45, .11);
    box(M.teal, x, 4.57, -deckD / 2 + .148, .07, .36, .025);
  }
  for (const z of [-deckD / 2 + .3, 0, deckD / 2 - .3]) for (const x of [-deckW / 2 + .08, deckW / 2 - .08]) {
    box(M.red, x, 4.57, z, .11, .45, .19);
    box(M.teal, x + (x > 0 ? .06 : -.06), 4.57, z, .025, .36, .07);
  }
  box(M.wood, 0, 4.88, 0, deckW + .5, .25, deckD + .5);
  // Four broad roof planes meet the short left-right ridge, with a dark flat tile colour.
  const xh = row.w / 2, zh = row.d / 2, ridgeHalf = row.w * .23, eave = 5.20, ridgeY = 7.50;
  const ridgeL = [-ridgeHalf, ridgeY, 0], ridgeR = [ridgeHalf, ridgeY, 0];
  face(M.roof, [[-xh, eave, zh], [xh, eave, zh], ridgeR, ridgeL]);
  face(M.roof, [[xh, eave, -zh], [-xh, eave, -zh], ridgeL, ridgeR]);
  face(M.roof, [[xh, eave, zh], [xh, eave, -zh], ridgeR]);
  face(M.roof, [[-xh, eave, -zh], [-xh, eave, zh], ridgeL]);
  // Continuous eave fascia, upturned corner tips, roof-side rafters and ridge cap.
  for (const z of [-zh, zh]) box(M.roofEdge, 0, eave - .08, z - Math.sign(z) * .08, row.w, .18, .16);
  for (const x of [-xh, xh]) box(M.roofEdge, x - Math.sign(x) * .08, eave - .08, 0, .16, .18, row.d);
  for (const x of [-xh + .12, xh - .12]) for (const z of [-zh + .12, zh - .12]) {
    beam(M.roofEdge, [x, eave, z], [x * .75, ridgeY - .08, z * .18], .095, .08);
    beam(M.gold, [x, eave + .03, z], [x - Math.sign(x) * .34, eave + .28, z - Math.sign(z) * .34], .055, .05);
  }
  box(M.roofEdge, 0, ridgeY - .06, 0, ridgeHalf * 2 + .22, .14, .18);
  cylinder(M.gold, 0, 7.62, 0, .10, .20, { seg: 8, res: 20 });
  beam(M.gold, [0, 7.69, 0], [0, row.h, 0], .055, .055);
  beam(M.gold, [-.24, 7.82, 0], [.24, 7.82, 0], .05, .05);
  // Low dark lattice doors sit in a single entrance bay; other elevations remain open.
  const { x, z } = row.entrance;
  box(M.wood, x, floorY + 1.03, z - .04, 1.50, 1.88, .16);
  box(M.door, x, floorY + 1.03, z + .05, 1.34, 1.72, .05);
  for (const dx of [-.36, -.12, .12, .36]) box(M.gold, x + dx, floorY + 1.03, z + .082, .026, 1.58, .022);
  for (const y of [floorY + .45, floorY + .82, floorY + 1.20, floorY + 1.58]) box(M.gold, x, y, z + .082, 1.28, .025, .022);
  box(M.stone, x, floorY + .04, z + .30, 1.86, .10, .45);
  // The original broad stair enters from the left approach; the deck is open along this stair bay.
  const steps = 10, rise = (floorY - .18) / steps, tread = .64, startX = -6.4;
  for (let i = 0; i < steps; i++) {
    const top = .18 + (i + 1) * rise, cx = startX + (i + .5) * tread;
    box(i % 2 ? M.stone : M.ivory, cx, top - rise / 2, z, tread + .04, rise, 2.30);
    box(M.gold, cx, top - .018, z, tread + .04, .035, 2.34);
  }
  box(M.wood, .40, floorY - .025, z, 1.75, .10, 2.52);
  for (const side of [-1, 1]) {
    const railZ = z + side * 1.31;
    for (let i = 0; i <= steps; i++) {
      const rx = startX + i * tread, y = .20 + i * rise;
      cylinder(M.ivory, rx, y + .38, railZ, .045, .76, { seg: 8, res: 30 });
      if (i < steps) beam(M.gold, [rx, y + .70, railZ], [rx + tread, y + .70 + rise, railZ], .055, .055);
    }
  }
  sign(M, 3, x, 5.15, z + .18, 3.05, .55);
  address(M, x - 1.6, 4.18, z + .17, '08-2');
  // Small palace garden furnishings at ground level; clear space remains at the stair foot.
  plant(M, -row.w / 2 + 1.0, row.d / 2 - .85, .95);
  plant(M, row.w / 2 - 1.0, row.d / 2 - .85, .95);
  bench(M, -row.w / 2 + 2.1, row.d / 2 - 1.5, 1.65);
  box(M.teal, row.w / 2 - 1.0, .42, row.d / 2 - 1.05, .42, .82, .40);
  box(M.wood, row.w / 2 - 1.0, .86, row.d / 2 - 1.05, .44, .08, .42);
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

  if (row.short === 'landmark-her-06-v1') cathedral(M, row);
  else if (row.short === 'landmark-her-07-v1') castle(M, row);
  else if (row.short === 'landmark-her-08-v1') abbey(M, row);
  else if (row.short === 'landmark-her-09-v1') pavilion(M, row);
  else throw new Error(`Unknown BLD394 landmark: ${row.short}`);
  verifyBounds(row);
  return { materials, textures: [await signArt()], bake: { strength: .15 } };
}
