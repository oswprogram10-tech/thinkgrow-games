import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';
import { original, part, starRail, exactEnvelope } from './_bundle-bld061-source.mjs';

const LOOKS = {
  5: { index: 0, name: '원 월드 트레이드 센터', en: 'ONE WORLD · 전망 안내', accent: P.teal, wall: 3, door: 1.6, doorH: 1.95, canopy: 2.69, signY: 2.51, signZ: 3.425, signW: 1.86, signH: 0.23, benchX: -2.13 },
  6: { index: 1, name: '엠파이어 스테이트 빌딩', en: 'EMPIRE STATE · 전망 안내', accent: P.brass, wall: 2.973, door: 1.5, doorH: 2, canopy: 2.715, signY: 3.45, signZ: 2.67, signW: 4.65, signH: 0.52, benchX: -2.4 },
  7: { index: 2, name: '크라이슬러 빌딩', en: 'CHRYSLER · 건축 전시', accent: P.sky, wall: 2.982, door: 1.35, doorH: 2.05, canopy: 2.99, signY: 3.32, signZ: 3.045, signW: 4.3, signH: 0.45, benchX: 2.12 },
  8: { index: 3, name: '페트로나스 트윈 타워', en: 'PETRONAS · 하늘다리 안내', accent: P.mint, wall: 2.622, door: 1.45, doorH: 1.95, canopy: 2.69, signY: 2.51, signZ: 3.047, signW: 1.73, signH: 0.23, benchX: -3.5 },
};
const rgb = (c, k = 1) => [...c.map((v) => v / 255 * k), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 100 });

function registry() {
  const materials = [], textures = [], ids = {};
  return {
    ids, materials, textures,
    color(name, color) { return ids[name] = materials.push({ name, color }) - 1; },
    async tex(name, promise) { textures.push(await promise); return ids[name] = materials.push({ name, texture: textures.length - 1 }) - 1; },
  };
}

async function surfaces(R, L) {
  const names = Object.values(LOOKS);
  await R.tex('Korean landmark names', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((l, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${hex(P.ivory)}"/><path d="M8 5H504V59H8Z" fill="none" stroke="${hex(l.accent)}" stroke-width="3"/><text x="256" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="${hex(P.navy)}">${l.name}</text><text x="256" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${hex(P.charcoal)}">${l.en}</text></g>`).join('')}</svg>`, 512, 256));
  const labels = [['61-1', '출입구'], ['61-2', '출입구'], ['61-3', '출입구'], ['61-4', '출입구'], ['전망 안내', '09:00 — 18:00'], ['안내 데스크', '어서 오세요'], ['분리수거', '종이 · 캔'], ['시설 관리', '안전 점검'], ['관람 안내', '전망대 · 엘리베이터'], ['건축 이야기', '세계의 마천루'], ['하늘다리', 'SKY BRIDGE'], ['영업중', 'OPEN']];
  await R.tex('Neighbourhood labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map(([a, b], i) => { const x = i % 2 * 128, y = Math.floor(i / 2) * 42; return `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="126" height="40" rx="3" fill="${hex(P.ivory)}" stroke="${hex(P.teal)}" stroke-width="2"/><text x="64" y="18" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${hex(P.navy)}">${a}</text><text x="64" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${hex(P.charcoal)}">${b}</text></g>`; }).join('')}</svg>`, 256, 256));
  await R.tex('Oak bench slats', woodTexture('oak', { size: 128, marks: false }));
  R.color('Accent', rgb(L.accent)); R.color('Ivory trim', rgb(P.ivory)); R.color('Brass fittings', rgb(P.brass));
  R.color('Navy equipment', rgb(P.navy)); R.color('Warm stone', rgb(P.sand)); R.color('Leaf mint', rgb(P.mint));
  R.color('Leaf sage', rgb(P.sage, 0.83)); R.color('Terracotta planters', rgb(P.clay)); R.color('Lamp light', rgb(P.butter));
  R.color('Clean original blue glass', [0.3763, 0.5972, 0.6308, 1]);
  const displayGlass = R.color('Clear blue visitor display pane', [0.3763, 0.5972, 0.6308, 0.42]);
  R.materials[displayGlass].alpha = 'blend';
  R.color('Recess shadow', rgb(P.charcoal, 0.62)); R.color('Steel details', [0.6308, 0.7231, 0.6939, 1]);
}

function cell(m, x, y, z, w, h, index, cols = 2, rows = 6, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), x0 = index % cols / cols, x1 = x0 + 1 / cols;
  const y0 = Math.floor(index / cols) * (rows === 6 ? 42 / 256 : 1 / rows), y1 = y0 + (rows === 6 ? 42 / 256 : 1 / rows);
  p.uvs = [x0, y1, x1, y1, x1, y0, x0, y0]; return p;
}

function beam(m, a, b, width, depth = width) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), mid = a.map((v, k) => (v + b[k]) / 2);
  const p = box(m, 0, 0, 0, width, length, depth);
  transform(p, { rotX: Math.acos(d[1] / length) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: mid });
  return p;
}

function sourceParts(row, n, L, R) {
  const groups = original(row.short), originalMaterials = new Map(), ex = row.entrance.x;
  const mat = (g) => {
    const pbr = g.sourceMaterial.pbrMetallicRoughness, c = g.color.map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
    if (pbr.metallicFactor > 0.3) for (let k = 0; k < 3; k++) c[k] *= 1 - pbr.metallicFactor;
    const key = c.join(',') + (g.sourceMaterial.alphaMode || 'OPAQUE');
    if (!originalMaterials.has(key)) {
      const index = R.color(`Original finish ${originalMaterials.size + 1}`, c);
      if (g.sourceMaterial.alphaMode === 'BLEND') R.materials[index].alpha = 'blend';
      originalMaterials.set(key, index);
    }
    return originalMaterials.get(key);
  };
  for (const g of groups) {
    const w = g.max[0] - g.min[0], h = g.max[1] - g.min[1], cx = (g.min[0] + g.max[0]) / 2;
    // Keep each original canopy/arch; replace the lower door assembly with a clean vestibule
    // at the actual catalog entrance (the old panes were set too far behind it).
    const doorway = Math.abs(cx - ex) < 1.12 && w < 2.4 && g.min[2] > L.wall - 0.27 && g.max[1] <= (n === 7 ? 2.49 : n === 6 ? 2.44 : 2.39) && g.min[1] >= 0.165;
    if (doorway) continue;
    if (n === 8 && h > 0.071 && h < 0.073 && w > 3) {
      const yc = (g.min[1] + g.max[1]) / 2;
      const shell = groups.find((p) => p.max[1] - p.min[1] > 2.9 && p.max[1] - p.min[1] < 3 && Math.abs((p.min[0] + p.max[0]) / 2 - cx) < 0.01 && p.min[1] < yc && p.max[1] > yc);
      if (!shell) throw Error('Missing star-shaped glass tier');
      const contourMap = new Map();
      for (let i = 0; i < shell.positions.length; i += 3) if (Math.abs(shell.positions[i + 1] - shell.min[1]) < 1e-5) {
        const p = [shell.positions[i], shell.positions[i + 2]]; contourMap.set(p.map((v) => v.toFixed(5)).join(','), p);
      }
      const contour = [...contourMap.values()].sort((a, b) => Math.atan2(a[1], a[0] - cx) - Math.atan2(b[1], b[0] - cx));
      starRail(mat(g), contour, yc); continue;
    }
    part(mat(g), g.positions.slice(), g.normals.slice(), g.indices.slice());
  }
  return groups;
}

function entrance(row, n, L, M) {
  const x = row.entrance.x, z = Math.min(row.entrance.z, row.d / 2 - 0.002), floor = 0.22, top = floor + L.doorH;
  const front = Math.min(z + 0.025, row.d / 2 - 0.001), back = n === 8 ? 1.8642 : L.wall - 0.035, depth = front - back;
  // Side reveals run all the way back to the original wall; clean panes have no texture.
  for (const s of [-1, 1]) box(M['Steel details'], x + s * (L.door / 2 + 0.075), (0.18 + top + 0.14) / 2, (front + back) / 2, 0.15, top + 0.14 - 0.18, depth);
  box(M['Ivory trim'], x, top + 0.08, (front + back) / 2, L.door + 0.3, 0.16, depth);
  const glassFront = Math.min(z, row.d / 2 - 0.006);
  box(M['Original entry door'], x, floor + L.doorH / 2, glassFront - 0.009, L.door, L.doorH, 0.018);
  // Frames sit ahead of the glass, never in the same plane. For SKY-06 the footprint
  // edge takes precedence over the entrance's 5 mm catalog rounding discrepancy.
  const railZ = Math.min(z + 0.013, row.d / 2 - 0.009);
  for (const sx of [-1, 0, 1]) box(M['Accent'], x + sx * (L.door / 2 - 0.02), floor + L.doorH / 2, railZ, sx ? 0.04 : 0.045, L.doorH, 0.016);
  for (const yy of [floor + 0.025, top - 0.025]) box(M['Accent'], x, yy, railZ, L.door, 0.05, 0.016);
  // Retain the source doors' distinctive patterns and original bar thicknesses.
  if (n === 5 || n === 8) {
    for (const s of [-1, 1]) beam(M['Steel details'], [x - L.door / 2 + 0.08, floor + (s > 0 ? 0.07 : L.doorH - 0.07), z + 0.027], [x + L.door / 2 - 0.08, floor + (s > 0 ? L.doorH - 0.07 : 0.07), z + 0.027], 0.05);
  } else {
    const spacing = n === 6 ? 0.3225 : 0.29025, barZ = Math.min(z + 0.020, row.d / 2 - 0.009);
    for (let i = -2; i <= 2; i++) box(M[n === 6 ? 'Brass fittings' : 'Steel details'], x + i * spacing, floor + L.doorH / 2, barZ, 0.025, L.doorH - 0.07, 0.016);
  }
  for (const s of [-1, 1]) {
    const hz = Math.min(railZ + 0.033, row.d / 2 - 0.009);
    box(M['Brass fittings'], x + s * 0.14, 1.18, hz, 0.025, 0.37, 0.018);
    for (const yy of [1.035, 1.325]) box(M['Brass fittings'], x + s * 0.14, yy, (hz + railZ) / 2, 0.025, 0.025, Math.max(0.018, hz - railZ));
  }
  const stepFront = Math.min(row.d / 2 - 0.003, z + 0.105), stepBack = back - 0.08;
  for (const [y, h, f] of [[0.175, 0.03, stepFront], [0.205, 0.03, Math.min(stepFront, z + 0.025)]]) box(M['Warm stone'], x, y, (f + stepBack) / 2, L.door + 0.43, h, f - stepBack);
  for (const s of [-1, 1]) {
    const lx = x + s * (L.door / 2 + (n === 8 ? 0.075 : 0.27)), lz = n === 8 ? front + 0.02 : L.wall + 0.065;
    box(M['Navy equipment'], lx, 2.01, lz - 0.025, 0.16, 0.37, 0.09);
    box(M['Lamp light'], lx, 2.01, lz + 0.027, 0.12, 0.25, 0.022);
    box(M['Navy equipment'], lx, 2.21, lz + 0.025, 0.20, 0.05, 0.13);
  }
  box(M['Accent'], x, L.signY, L.signZ - 0.027, L.signW + 0.09, L.signH + 0.08, 0.05);
  cell(M['Korean landmark names'], x, L.signY, L.signZ + 0.003, L.signW, L.signH, L.index, 1, 4);
  // Two discreet stand-offs connect a wide sign to the original wall/canopy.
  const wallZ = n === 6 ? 2.623 : n === 7 ? 2.982 : n === 8 ? 2.95 : 3.34;
  if (L.signZ - wallZ > 0.025) for (const s of [-1, 1]) box(M['Accent'], x + s * L.signW * 0.28, L.signY, (wallZ + L.signZ - 0.05) / 2, 0.05, 0.09, L.signZ - 0.05 - wallZ + 0.01);
  const plateX = x + L.door / 2 + (n === 8 ? 0.075 : 0.48), plateZ = n === 8 ? front + 0.035 : L.wall + 0.035, plateW = n === 8 ? 0.14 : 0.39;
  box(M['Accent'], plateX, 1.52, plateZ, plateW, 0.22, 0.06);
  cell(M['Neighbourhood labels'], plateX, 1.52, plateZ + 0.035, plateW - 0.02, 0.185, L.index);
  cell(M['Neighbourhood labels'], x - 0.25, 1.51, Math.min(z + 0.019, row.d / 2 - 0.001), 0.29, 0.10, 11);
}

function planter(M, x, z, large = false) {
  const r = large ? 0.22 : 0.16, y = 0.16;
  cyl(M['Terracotta planters'], x, y + 0.16, z, r, 0.32);
  cyl(M['Ivory trim'], x, y + 0.305, z, r + 0.018, 0.045);
  cyl(M['Recess shadow'], x, y + 0.331, z, r - 0.018, 0.012);
  for (const [dx, dz, h] of [[0, 0, 0.48], [-r * 0.5, r * 0.2, 0.33], [r * 0.5, -r * 0.2, 0.38]]) {
    cyl(M['Leaf sage'], x + dx, y + 0.33 + h / 2, z + dz, 0.018, h);
    const p = roundedBox(M['Leaf mint'], x + dx, y + 0.35 + h * 0.6, z + dz, r * 0.85, h * 0.6, r * 0.7, 0.045, { seg: 1, res: 100 });
    transform(p, { rotZ: dx < 0 ? 25 : -16, about: [x + dx, y + 0.33, z + dz] });
  }
}

function bench(M, x, z) {
  for (const sx of [-0.5, 0.5]) {
    for (const dz of [-0.10, 0.10]) box(M['Navy equipment'], x + sx, 0.36, z + dz, 0.055, 0.40, 0.055);
    box(M['Navy equipment'], x + sx, 0.49, z, 0.055, 0.06, 0.30);
    box(M['Navy equipment'], x + sx, 0.72, z - 0.13, 0.055, 0.55, 0.045);
  }
  for (const dz of [-0.11, 0, 0.11]) box(M['Oak bench slats'], x, 0.55, z + dz, 1.25, 0.055, 0.092, { uv: 1 });
  for (const yy of [0.77, 0.90]) box(M['Oak bench slats'], x, yy, z - 0.14, 1.25, 0.09, 0.045, { uv: 1 });
}

function street(row, n, L, M) {
  const x = row.entrance.x, z = Math.min(row.d / 2 - 0.22, L.wall + 0.30);
  planter(M, x - L.door / 2 - 0.48, z);
  planter(M, x + L.door / 2 + 0.48, z);
  bench(M, L.benchX, Math.min(row.d / 2 - 0.18, L.wall + 0.24));
  const bx = n === 8 ? 6.35 : n === 7 ? -2.69 : n === 6 ? 3.77 : 2.68;
  for (let i = 0; i < 2; i++) {
    const xx = bx + (i - 0.5) * 0.27;
    box(M[i ? 'Accent' : 'Navy equipment'], xx, 0.415, z, 0.235, 0.51, 0.25);
    box(M['Ivory trim'], xx, 0.68, z, 0.25, 0.04, 0.27);
    box(M['Recess shadow'], xx, 0.71, z + 0.025, 0.15, 0.025, 0.12);
    cell(M['Neighbourhood labels'], xx, 0.46, z + 0.13, 0.20, 0.08, 6);
  }
  // Service gear is anchored to the rear facade, at the same scale as the entry details.
  const back = n === 6 ? -3.027 : n === 7 ? -3.218 : n === 8 ? -2.622 : -3;
  const ax = n === 8 ? -3.5 : 1.75;
  box(M['Steel details'], ax, 1.17, back - 0.135, 0.62, 0.40, 0.27);
  for (const sx of [-0.23, 0.23]) box(M['Navy equipment'], ax + sx, 0.935, back - (n === 8 ? -0.01 : 0.14), 0.06, 0.07, n === 8 ? 0.61 : 0.31);
  cyl(M['Navy equipment'], ax - 0.12, 1.17, back - 0.277, 0.14, 0.014, 'z', 10);
  for (let i = -2; i <= 2; i++) box(M['Ivory trim'], ax - 0.12, 1.17 + i * 0.045, back - 0.291, 0.245, 0.014, 0.014);
  const px = n === 8 ? -4.24164 : n === 6 ? 3.76 : n === 7 ? 2.82 : 2.75, pipeBack = n === 8 ? -1.79048 : back;
  cyl(M['Accent'], px, 1.24, pipeBack - 0.052, 0.032, 2.12);
  for (const yy of [0.48, 1.92]) box(M['Steel details'], px, yy, pipeBack - 0.025, 0.095, 0.04, 0.085);
  cyl(M['Accent'], px, 0.21, pipeBack - 0.115, 0.032, 0.17, 'z');
}

function visitorDetails(row, n, L, M) {
  // Shallow, framed exhibition windows: actual models and a lit information panel behind
  // a single flat blue pane. Original opaque tower glazing is retained unchanged.
  const x = n === 5 ? 2.08 : n === 6 ? 2.32 : n === 7 ? -2.05 : 0;
  const y = n === 7 ? 1.4 : n === 8 ? 1.43 : 1.29;
  const wall = n === 8 ? 2.43 : L.wall, w = 0.86, h = 1.02, back = wall + 0.055, front = wall + 0.27;
  if (n === 8) {
    box(M['Navy equipment'], x, 0.535, wall + 0.16, 0.55, 0.75, 0.27);
    box(M['Warm stone'], x, 0.205, wall + 0.16, 0.70, 0.09, 0.35);
  } else {
    // The full backing and two fasteners meet the original wall, including its narrow windows.
    box(M['Steel details'], x, y, wall + 0.027, w + 0.12, h + 0.12, 0.054);
  }
  box(M['Ivory trim'], x, y, back, w + 0.1, h + 0.1, 0.026);
  for (const s of [-1, 1]) {
    box(M['Accent'], x + s * (w / 2 + 0.025), y, (front + back) / 2, 0.05, h + 0.1, front - back + 0.03);
    box(M['Accent'], x, y + s * (h / 2 + 0.025), (front + back) / 2, w, 0.05, front - back + 0.03);
  }
  box(M['Oak bench slats'], x, y - 0.35, back + 0.095, w - 0.07, 0.035, 0.17);
  for (const [dx, height, width] of [[-0.25, 0.24, 0.10], [-0.08, 0.40, 0.10], [0.09, 0.31, 0.10], [0.25, 0.18, 0.11]]) {
    box(M['Steel details'], x + dx, y - 0.332 + height / 2, back + 0.1, width, height, 0.09);
    box(M['Brass fittings'], x + dx, y - 0.332 + height + 0.015, back + 0.1, width * 0.7, 0.03, 0.065);
    for (let yy = 0.07; yy < height - 0.03; yy += 0.08) box(M['Clean original blue glass'], x + dx, y - 0.332 + yy, back + 0.15, width * 0.7, 0.025, 0.008);
  }
  cell(M['Neighbourhood labels'], x, y + 0.28, back + 0.018, 0.69, 0.23, n === 8 ? 10 : 9);
  box(M['Lamp light'], x, y + h / 2 - 0.035, back + 0.1, 0.62, 0.022, 0.055);
  // Two curtain edges, kept separate from the clear glass and the case frame.
  for (const s of [-1, 1]) box(M['Ivory trim'], x + s * (w / 2 - 0.045), y, front - 0.03, 0.04, h - 0.04, 0.012);
  decal(M['Clear blue visitor display pane'], x, y, front + 0.004, w - 0.015, h - 0.015, '+z');

  if (n === 5 || n === 8) {
    // A slim striped valance below the original gabled entrance; the roof is untouched.
    const ww = L.door + 0.22, zz = n === 5 ? 3.405 : 3.027;
    for (let i = 0; i < 10; i++) box(M[i % 2 ? 'Ivory trim' : 'Accent'], row.entrance.x - ww / 2 + (i + 0.5) * ww / 10, 2.36, zz, ww / 10, 0.06, 0.022);
  }

  if (n === 6 || n === 7) {
    const tx = n === 6 ? 3.63 : -2.72, tz = n === 6 ? -1.5 : 1.35, roof = n === 6 ? 2.26 : 3.66;
    cyl(M['Steel details'], tx, roof + 0.235, tz, 0.22, 0.47, 'y', 10);
    for (const yy of [0.07, 0.38]) cyl(M['Ivory trim'], tx, roof + yy, tz, 0.228, 0.035, 'y', 10);
    cyl(M['Accent'], tx, roof + 0.49, tz, 0.24, 0.04, 'y', 10);
    cyl(M['Steel details'], tx + 0.09, roof + 0.535, tz, 0.035, 0.05);
  } else if (n === 8) {
    // A roof intake on the original horizontal bridge, safely below the twin crowns.
    box(M['Steel details'], 0, 13.89, -0.32, 0.31, 0.18, 0.26);
    for (let i = 0; i < 3; i++) box(M['Navy equipment'], 0, 13.84 + i * 0.045, -0.457, 0.22, 0.016, 0.014);
  }
}

function landmarkDetail(n, L, groups, M) {
  if (n === 5) {
    const shells = groups.filter((g) => g.max[1] === 27 && g.min[1] > 2.3 && g.min[1] < 3 && g.positions.length < 100);
    if (!shells.length) throw Error('Missing One World faceted shaft');
    // Fine mullions follow the eight original triangular faces rather than squaring the tower.
    for (const shell of shells) for (let i = 0; i < shell.indices.length; i += 3) {
      const [a, b, c] = shell.indices.slice(i, i + 3).map((id) => shell.positions.slice(id * 3, id * 3 + 3));
      const vertices = [a, b, c], top = vertices.filter((p) => p[1] > 20), bottom = vertices.filter((p) => p[1] < 3);
      if (top.length + bottom.length !== 3 || !top.length || !bottom.length) continue;
      const apex = top.length === 1 ? top[0] : bottom[0], pair = top.length === 1 ? bottom : top;
      const normal = shell.normals.slice(shell.indices[i] * 3, shell.indices[i] * 3 + 3);
      for (const t of [0.25, 0.5, 0.75]) beam(M['Steel details'], apex.map((v, k) => v + normal[k] * 0.025), pair[0].map((v, k) => v * (1 - t) + pair[1][k] * t + normal[k] * 0.025), 0.028);
    }
    for (const x of [-0.72, 0.72]) {
      box(M['Steel details'], x, 27.16, -0.32, 0.40, 0.32, 0.35);
      for (let i = 0; i < 3; i++) box(M['Navy equipment'], x, 27.10 + i * 0.065, -0.505, 0.28, 0.025, 0.015);
    }
  } else if (n === 6 || n === 7) {
    const tiers = n === 6 ? [[2.5, 2.2, 5.36, 19.36], [2.05, 1.7, 19.36, 22.46], [1.55, 1.3, 22.46, 25.26]] : [[2.3, 2.3, 3.66, 19.56]];
    const cz = n === 6 ? -0.027 : -0.118;
    for (const [w, d, y0, y1] of tiers) for (let y = y0 + 0.88; y < y1 - 0.12; y += 1.15) {
      for (const s of [-1, 1]) {
        box(M['Steel details'], 0, y, cz + s * (d + 0.052), w * 2 + 0.02, 0.026, 0.018);
        box(M['Steel details'], s * (w + 0.052), y, cz, 0.018, 0.026, d * 2 + 0.02);
      }
    }
    // Low terrace vents sit on the existing setback, leaving the crown and mast alone.
    for (const x of [-2.7, 2.7]) {
      box(M['Steel details'], x, (n === 6 ? 5.36 : 3.66) + 0.12, -1.65, 0.35, 0.24, 0.35);
      box(M['Navy equipment'], x, (n === 6 ? 5.36 : 3.66) + 0.245, -1.65, 0.28, 0.015, 0.28);
    }
  } else {
    // The skybridge keeps its original glazing, bracing, elevation, and width.
    for (const s of [-1, 1]) {
      box(M['Ivory trim'], 0, 13.86, s * 0.675, 4.12, 0.05, 0.045);
      box(M['Accent'], 0, 13.06, s * 0.675, 4.12, 0.05, 0.045);
    }
    cell(M['Neighbourhood labels'], 0, 13.46, 0.73, 1.1, 0.31, 10);
  }
}

export default async function make(row) {
  const n = Number(row.short.match(/sky-0(\d)/)[1]), L = LOOKS[n], R = registry();
  await surfaces(R, L);
  const groups = sourceParts(row, n, L, R);
  const originalDoor = groups.find((g) => Math.abs(g.max[0] - g.min[0] - L.door) < 1e-4 && Math.abs(g.max[1] - g.min[1] - L.doorH) < 1e-4 && Math.abs((g.min[0] + g.max[0]) / 2 - row.entrance.x) < 0.01 && g.min[2] > L.wall - 0.1);
  if (!originalDoor) throw Error('Missing original door finish');
  R.color('Original entry door', originalDoor.color.slice());
  entrance(row, n, L, R.ids);
  street(row, n, L, R.ids);
  landmarkDetail(n, L, groups, R.ids);
  visitorDetails(row, n, L, R.ids);
  exactEnvelope(row);
  return { materials: R.materials, textures: R.textures, bake: { strength: 0.15 } };
}
