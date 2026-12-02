// Archive staff, stage-lighting technicians and field reporters. Keep every
// original body/equipment component and its per-model vertex colour; details
// are fitted to the source pose and catalog footprint.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const SRC = c => c.map(v => Math.round(v * 255)).join('/');
const rgba = c => [...c, 1];
const colorArray = c => c.map(v => v / 255);

function surfaceZ(c, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? c.min[2] : c.max[2];
}

function labelAtlas() {
  const labels = [
    ['기록 보관', '기록실 01'], ['자료 취급', '보존 · 분류'], ['무대 조명', '조명팀 02'], ['밝기 조절', '채널 A-01'],
    ['현장 취재', '방송팀 03'], ['음성 기록', 'LIVE · REC'], ['공용 장비', '점검 완료'], ['자료 확인', '안전하게'],
    ['작업 기록', '함께 지켜요'], ['오늘의 자료', '열람 후 반납'], ['무대 운영', '전원 확인'], ['방송 장비', '배터리 OK'],
    ['기록 담당', '아카이브'], ['기술 지원', '무대 스태프'], ['취재 중', '현장 리포트'], ['교육 자료', 'TG 자료실'],
  ];
  const ink = '#' + PALETTE.navy.map(v => v.toString(16).padStart(2, '0')).join('');
  const teal = '#' + PALETTE.teal.map(v => v.toString(16).padStart(2, '0')).join('');
  const cream = '#' + PALETTE.ivory.map(v => v.toString(16).padStart(2, '0')).join('');
  const cells = labels.map(([title, sub], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const fs = title.length > 5 ? 21 : 25;
    return `<g transform="translate(${x} ${y})"><rect x="4" y="4" width="120" height="120" rx="13" fill="${cream}"/><rect x="8" y="8" width="112" height="112" rx="10" fill="none" stroke="${teal}" stroke-width="4"/><circle cx="25" cy="25" r="7" fill="${teal}"/><path d="M18 25h14M25 18v14" stroke="${cream}" stroke-width="2"/><text x="68" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${fs}" font-weight="bold" fill="${ink}">${title}</text><path d="M23 70h82" stroke="${teal}" stroke-width="2"/><text x="64" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${ink}">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

function boundsOf(parts) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]);
    hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  return { lo, hi };
}

function fitCatalog(row) {
  const parts = allParts(), { lo, hi } = boundsOf(parts);
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    const b = boundsOf([p]);
    p.box = { min: b.lo, max: b.hi };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  const fitted = boundsOf(parts), got = [0, 1, 2].map(k => fitted.hi[k] - fitted.lo[k]);
  if (got.some((v, k) => Math.abs(v - [row.w, row.h, row.d][k]) > 0.0005) || Math.abs(fitted.lo[1]) > 0.0005) {
    throw Error(`${row.short}: catalog fit failed (${got.join(' x ')})`);
  }
  return points;
}

export default async function make(row) {
  const components = readOriginal(row.short).components;
  const role = row.short.includes('archive-records-worker') ? 'archive'
    : row.short.includes('stage-lighting-technician') ? 'stage' : 'reporter';
  const materials = [], materialMap = new Map();
  const mat = color => {
    const key = SRC(color);
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `source/finish ${key}`, color: rgba(color) });
    }
    return materialMap.get(key);
  };
  for (const c of components) allParts().push(sourcePart(c, mat(c.color)));

  const ivory = mat(colorArray(PALETTE.ivory));
  const steel = mat(colorArray(PALETTE.steel));
  const brass = mat(colorArray(PALETTE.brass));
  const ink = mat(colorArray(PALETTE.navy));
  const shirt = components.filter(c => c.size[0] > 0.36 && c.size[1] > 0.40 && c.size[1] < 0.58 && c.center[1] > 0.95 && c.center[1] < 1.30)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!shirt) throw Error(`${row.short}: source torso not identified`);
  const stitch = mat(shirt.color.map(v => v * 0.78));
  const labels = materials.length;
  materials.push({ name: 'Korean job and equipment labels', texture: 0 });
  const textures = [await labelAtlas()];
  const paperLabel = (part, x, y, w, h, tile, back = false) => {
    const raw = surfaceZ(part, x, y, back), z = back ? raw - 0.001 : raw + 0.001;
    const p = decal(labels, x, y, z, w, h, back ? '-z' : '+z');
    p.uvs = p.uvs.map((v, i) => {
      const col = tile % 4, rowIndex = Math.floor(tile / 4);
      return (v * 0.94 + 0.03 + (i % 2 ? rowIndex : col)) / 4;
    });
    return p;
  };
  const frontStrip = (part, x, y, w, h, material = stitch, depth = 0.002) => {
    const z = surfaceZ(part, x, y) + depth * 0.52 + 0.001;
    return box(material, x, y, z, w, h, depth);
  };
  const shirtTile = role === 'archive' ? 12 : role === 'stage' ? 13 : 14;

  // Chest pocket, button placket, chest ID and back yoke/seam. They lie on the
  // source shirt surface and leave its original colour and silhouette intact.
  const chestY = shirt.max[1] - 0.060;
  const chestX = shirt.center[0] - shirt.size[0] * 0.235;
  paperLabel(shirt, chestX, chestY, 0.115, 0.047, shirtTile);
  const pocketX = shirt.center[0] + shirt.size[0] * 0.22;
  const pocketY = Math.min(shirt.center[1] + 0.045, shirt.max[1] - 0.105);
  const pocketW = Math.min(0.085, shirt.size[0] * 0.22), pocketH = 0.062;
  frontStrip(shirt, pocketX, pocketY + pocketH * 0.48, pocketW * 0.86, 0.0022, stitch, 0.002);
  frontStrip(shirt, pocketX - pocketW * 0.48, pocketY, 0.002, pocketH, stitch, 0.002);
  frontStrip(shirt, pocketX + pocketW * 0.48, pocketY, 0.002, pocketH, stitch, 0.002);
  frontStrip(shirt, pocketX, pocketY - pocketH * 0.48, pocketW * 0.86, 0.0022, stitch, 0.002);
  frontStrip(shirt, pocketX, pocketY + pocketH * 0.23, pocketW * 0.75, 0.002, ivory, 0.003);
  const placketX = shirt.center[0] + shirt.size[0] * 0.055;
  frontStrip(shirt, placketX, shirt.center[1] + 0.060, 0.003, 0.205, stitch, 0.0015);
  for (let i = 0; i < 3; i++) {
    const y = shirt.center[1] + 0.12 - i * 0.056, z = surfaceZ(shirt, placketX, y) + 0.004;
    cylinder(brass, placketX, y, z, 0.0045, 0.002, { axis: 'z', seg: 8, res: 1 });
  }
  const backZ = surfaceZ(shirt, shirt.center[0], shirt.center[1], true);
  box(stitch, shirt.center[0], shirt.max[1] - 0.095, backZ - 0.001, shirt.size[0] * 0.68, 0.0025, 0.0015);
  box(stitch, shirt.center[0], shirt.center[1] - 0.015, backZ - 0.001, 0.002, shirt.size[1] * 0.52, 0.0015);
  paperLabel(shirt, shirt.center[0], shirt.center[1] + 0.03, 0.145, 0.050, role === 'archive' ? 0 : role === 'stage' ? 2 : 4, true);

  // Source-matched shoe laces, a fine sole edge and paired trouser-side piping.
  const legColor = components.filter(c => c.center[1] > 0.25 && c.center[1] < 0.95 && c.size[1] > 0.5)
    .sort((a, b) => a.center[1] - b.center[1])[0]?.color;
  if (legColor) {
    const pantStitch = mat(legColor.map(v => Math.min(1, v * 1.42)));
    const legs = components.filter(c => SRC(c.color) === SRC(legColor) && c.center[1] > 0.30 && c.center[1] < 0.95 && c.size[1] > 0.5 && c.size[0] < 0.20);
    for (const leg of legs) {
      const x = leg.center[0] + Math.sign(leg.center[0] || 1) * leg.size[0] * 0.12;
      for (let y = leg.min[1] + 0.10; y < leg.max[1] - 0.08; y += 0.10) {
        const z = surfaceZ(leg, x, y) + 0.0016;
        box(pantStitch, x, y, z, 0.0032, 0.014, 0.0018);
      }
    }
    const shoes = components.filter(c => SRC(c.color) === SRC(legColor) && c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] < 0.15);
    for (const shoe of shoes) {
      for (let i = 0; i < 3; i++) {
        box(ivory, shoe.center[0], shoe.max[1] - 0.018 - i * 0.010, shoe.center[2] + shoe.size[2] * (0.10 + i * 0.10), shoe.size[0] * 0.28, 0.002, 0.005);
      }
      box(ink, shoe.center[0], shoe.min[1] + 0.003, shoe.center[2] + shoe.size[2] * 0.28, shoe.size[0] * 0.55, 0.002, 0.006);
    }
  }

  if (role === 'archive') {
    const carton = components.find(c => SRC(c.color) === '154/108/62' && c.size[0] > 0.30 && c.size[1] > 0.20 && c.center[1] > 0.9 && c.center[1] < 1.25);
    if (carton) {
      paperLabel(carton, carton.center[0], carton.center[1] + 0.015, 0.164, 0.070, 0);
      const tape = mat(carton.color.map(v => Math.min(1, v * 1.16)));
      frontStrip(carton, carton.center[0], carton.center[1] - carton.size[1] * 0.34, carton.size[0] * 0.72, 0.0025, tape, 0.0025);
      frontStrip(carton, carton.center[0], carton.center[1] + carton.size[1] * 0.34, carton.size[0] * 0.72, 0.003, tape, 0.0025);
      for (const side of [-1, 1]) {
        const x = carton.center[0] + side * carton.size[0] * 0.42;
        frontStrip(carton, x, carton.center[1], 0.0024, carton.size[1] * 0.72, tape, 0.002);
        frontStrip(carton, x, carton.center[1], 0.024, 0.010, ink, 0.003);
        cylinder(brass, x, carton.center[1] + 0.073, surfaceZ(carton, x, carton.center[1] + 0.073) + 0.003, 0.004, 0.002, { axis: 'z', seg: 8, res: 1 });
      }
      paperLabel(carton, carton.center[0], carton.center[1] + 0.015, 0.135, 0.056, 9, true);
    }
    // Coat hem edge and four small, source-coloured button tabs.
    frontStrip(shirt, shirt.center[0], shirt.min[1] + 0.040, shirt.size[0] * 0.72, 0.0022, stitch, 0.0015);
  }

  if (role === 'stage') {
    const board = components.filter(c => SRC(c.color) === '218/204/175' && c.size[0] > 0.30 && c.size[1] > 0.23 && c.size[1] < 0.32 && c.center[1] > 1.0 && c.center[1] < 1.32)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (board) {
      paperLabel(board, board.center[0], board.max[1] - 0.058, 0.158, 0.052, 2);
      const ctrlY = board.min[1] + 0.047;
      for (let i = -1; i <= 1; i++) {
        const x = board.center[0] + i * 0.060, z = surfaceZ(board, x, ctrlY) + 0.005;
        cylinder(i === 0 ? brass : steel, x, ctrlY, z, 0.008, 0.004, { axis: 'z', seg: 8, res: 1 });
        box(ink, x, ctrlY - 0.021, z - 0.001, 0.024, 0.002, 0.002);
      }
      // Two tactile faders and a short status-light row make the carried board
      // read as lighting controls rather than a blank clipboard.
      for (const side of [-1, 1]) {
        const x = board.center[0] + side * board.size[0] * 0.34;
        const y = ctrlY + 0.036, z = surfaceZ(board, x, y) + 0.0035;
        box(steel, x, y, z, 0.003, 0.055, 0.003);
        box(brass, x, y + side * 0.008, z + 0.002, 0.016, 0.009, 0.004);
      }
      for (let i = 0; i < 4; i++) {
        const x = board.center[0] - 0.024 + i * 0.016, y = board.min[1] + 0.020;
        const z = surfaceZ(board, x, y) + 0.003;
        box(i % 2 ? steel : brass, x, y, z, 0.008, 0.006, 0.003);
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = board.center[0] + sx * board.size[0] * 0.43;
        const y = board.center[1] + sy * board.size[1] * 0.40;
        cylinder(brass, x, y, surfaceZ(board, x, y) + 0.003, 0.0035, 0.002, { axis: 'z', seg: 8, res: 1 });
      }
    }
    const helmet = components.filter(c => SRC(c.color) === '177/149/100' && c.center[1] > row.h * 0.90 && c.size[0] > 0.28 && c.size[1] > 0.10)
      .sort((a, b) => b.size[1] - a.size[1])[0];
    if (helmet) {
      paperLabel(helmet, helmet.center[0], helmet.center[1] - 0.014, 0.060, 0.032, 13);
      frontStrip(helmet, helmet.center[0], helmet.center[1] - helmet.size[1] * 0.34, helmet.size[0] * 0.68, 0.0022, brass, 0.0015);
      for (const side of [-1, 1]) {
        const x = helmet.center[0] + side * helmet.size[0] * 0.28;
        box(steel, x, helmet.center[1] + 0.018, surfaceZ(helmet, x, helmet.center[1] + 0.018) + 0.002, 0.003, 0.018, 0.002);
      }
    }
    const belt = components.find(c => SRC(c.color) === '154/108/62' && c.size[0] > 0.30 && c.size[1] < 0.08 && c.center[1] > 0.75 && c.center[1] < 1.0);
    if (belt) {
      const z = surfaceZ(belt, belt.center[0], belt.center[1]) + 0.004;
      box(brass, belt.center[0], belt.center[1], z, 0.052, 0.038, 0.006);
      box(ink, belt.center[0], belt.center[1], z + 0.003, 0.033, 0.023, 0.003);
    }
  }

  if (role === 'reporter') {
    const pouch = components.find(c => SRC(c.color) === '154/108/62' && c.size[0] > 0.08 && c.size[0] < 0.18 && c.size[1] > 0.14 && c.size[1] < 0.21 && c.center[1] > 0.8 && c.center[1] < 1.1);
    if (pouch) {
      paperLabel(pouch, pouch.center[0], pouch.center[1] + 0.018, Math.min(0.085, pouch.size[0] * 0.72), 0.050, 4);
      frontStrip(pouch, pouch.center[0], pouch.center[1] - pouch.size[1] * 0.31, pouch.size[0] * 0.74, 0.002, brass, 0.0015);
      for (const side of [-1, 1]) frontStrip(pouch, pouch.center[0] + side * pouch.size[0] * 0.38, pouch.center[1], 0.0018, pouch.size[1] * 0.65, stitch, 0.0015);
      cylinder(brass, pouch.center[0], pouch.max[1] - 0.014, surfaceZ(pouch, pouch.center[0], pouch.max[1] - 0.014) + 0.004, 0.004, 0.002, { axis: 'z', seg: 8, res: 1 });
    }
    const shaft = components.find(c => SRC(c.color) === '154/108/62' && c.size[1] > 0.26 && c.size[0] < 0.06 && c.center[1] > 0.8);
    if (shaft) {
      const rad = Math.min(0.010, shaft.size[0] * 0.30, shaft.size[2] * 0.30);
      for (const y of [shaft.center[1] - 0.055, shaft.center[1] + 0.045]) {
        cylinder(brass, shaft.center[0], y, shaft.center[2], rad, 0.004, { axis: 'y', seg: 8, res: 1 });
      }
      const head = components.filter(c => SRC(c.color) === '25/38/50' && c.size[0] > 0.07 && c.size[0] < 0.14 && c.size[1] > 0.10 && c.size[1] < 0.16 && Math.abs(c.center[0] - shaft.center[0]) < 0.08)
        .sort((a, b) => Math.abs(a.center[1] - shaft.max[1]) - Math.abs(b.center[1] - shaft.max[1]))[0];
      if (head && Math.abs(head.center[1] - shaft.max[1]) < 0.10) {
        for (let iy = -1; iy <= 1; iy++) for (let ix = -1; ix <= 1; ix++) {
          const x = head.center[0] + ix * 0.014, y = head.center[1] + iy * 0.012;
          cylinder(steel, x, y, surfaceZ(head, x, y) + 0.0015, 0.0020, 0.0012, { axis: 'z', seg: 6, res: 1 });
        }
        frontStrip(head, head.center[0], head.center[1] - head.size[1] * 0.36, head.size[0] * 0.45, 0.002, brass, 0.0015);
      }
    }
    const tie = components.find(c => SRC(c.color) === '85/109/118' && c.center[1] > 1.0 && c.center[1] < 1.3 && c.size[1] > 0.16 && c.size[0] < 0.06);
    if (tie) {
      const y = tie.center[1] + 0.018, x = tie.center[0];
      box(brass, x, y, surfaceZ(tie, x, y) + 0.0025, 0.038, 0.009, 0.003);
      box(ivory, x, y, surfaceZ(tie, x, y) + 0.0045, 0.025, 0.003, 0.002);
    }
  }

  const points = fitCatalog(row);
  console.log(`${row.short}: ${points} POSITION points`);
  return { materials, textures, bake: { rays: 32, far: 0.045, strength: 0.10 } };
}
