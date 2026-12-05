import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 0.18 };

const COLORS = {
  futsal: {
    A: { wall: [239, 225, 191], trim: [247, 237, 211], roof: [65, 84, 91], canopy: [112, 148, 73], post: [226, 210, 171], glass: [105, 180, 179], door: [35, 78, 72], accent: [227, 180, 104], dark: [53, 63, 64], metal: [84, 99, 97], leaf: [101, 151, 77], stone: [202, 188, 155], lamp: [255, 216, 126], sign: '#507558', signAccent: '#efca76' },
    B: { wall: [218, 183, 132], trim: [246, 221, 184], roof: [48, 65, 80], canopy: [168, 94, 64], post: [220, 186, 145], glass: [101, 166, 192], door: [42, 69, 105], accent: [238, 186, 124], dark: [48, 57, 69], metal: [88, 98, 111], leaf: [95, 144, 80], stone: [190, 169, 139], lamp: [255, 212, 126], sign: '#425e79', signAccent: '#f1bc75' },
  },
  cricket: {
    A: { wall: [239, 229, 203], trim: [248, 241, 220], roof: [65, 79, 89], canopy: [86, 138, 91], post: [225, 214, 183], glass: [106, 181, 185], door: [42, 78, 84], accent: [185, 112, 82], dark: [53, 62, 68], metal: [85, 102, 105], leaf: [97, 151, 83], stone: [205, 192, 163], lamp: [255, 220, 132], sign: '#3f716b', signAccent: '#e6bb7c' },
    B: { wall: [212, 222, 190], trim: [239, 237, 211], roof: [60, 60, 81], canopy: [86, 105, 161], post: [205, 206, 177], glass: [108, 171, 194], door: [79, 56, 105], accent: [194, 111, 78], dark: [48, 52, 68], metal: [87, 95, 122], leaf: [91, 145, 84], stone: [185, 190, 158], lamp: [255, 215, 126], sign: '#4d5a88', signAccent: '#efaa82' },
  },
};

function quad(material, vertices, wanted) {
  let p = vertices.map(v => [...v]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (n.reduce((sum, v, i) => sum + v * wanted[i], 0) < 0) { p = [p[0], p[3], p[2], p[1]]; n = cross(sub(p[1], p[0]), sub(p[2], p[0])); }
  const len = Math.hypot(...n) || 1;
  const part = { material, positions: p.flat(), normals: p.flatMap(() => n.map(v => v / len)), uvs: p.flatMap(v => [v[0], v[1] + v[2]]), indices: [0, 1, 2, 0, 2, 3], box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function triangle(material, vertices, wanted) {
  let p = vertices.map(v => [...v]);
  const a = p[1].map((v, i) => v - p[0][i]), b = p[2].map((v, i) => v - p[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n.reduce((sum, v, i) => sum + v * wanted[i], 0) < 0) { p = [p[0], p[2], p[1]]; n = n.map(v => -v); }
  const len = Math.hypot(...n) || 1;
  const part = { material, positions: p.flat(), normals: p.flatMap(() => n.map(v => v / len)), uvs: [0, 0, 1, 0, .5, 1], indices: [0, 1, 2], box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function makeSignArt(kind, B, cfg) {
  const name = kind === 'futsal' ? '실내 풋살장' : '실내 크리켓 훈련관';
  const sub = kind === 'futsal' ? (B ? '확장 코트 · 생활체육센터' : '주민 풋살 · 실내 코트') : (B ? '확장 훈련관 · 생활체육센터' : '배트와 공 · 실내 연습장');
  const mark = kind === 'futsal' ? (B ? 'F+' : 'F') : (B ? 'C+' : 'C');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f6f0df"/><rect x="5" y="5" width="502" height="137" rx="12" fill="${cfg.sign}"/><rect x="11" y="11" width="490" height="125" rx="9" fill="none" stroke="#f6edcf" stroke-width="4"/><circle cx="66" cy="72" r="39" fill="${cfg.signAccent}"/><text x="66" y="83" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="bold" fill="${cfg.sign}">${mark}</text><text x="301" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="37" font-weight="bold" fill="#fff5df">${name}</text><text x="301" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${cfg.signAccent}">${sub}</text><rect x="8" y="154" width="250" height="94" rx="9" fill="#f2ead5"/><rect x="13" y="159" width="240" height="84" rx="7" fill="none" stroke="${cfg.sign}" stroke-width="4"/><text x="133" y="194" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" font-weight="bold" fill="#384a48">12-3 · 운영 안내</text><text x="133" y="224" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#58655b">생활체육 · OPEN</text></svg>`, 512, 256);
}

function label(mat, x, y, z, w, h, rect, tw = 512, th = 256) {
  const p = decal(mat, x, y, z, w, h, '+z'), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function barrelRoof(M, row, eave, front, back) {
  const n = 24, half = row.w / 2, rise = row.h - eave, thickness = .13;
  const point = i => { const x = -half + row.w * i / n; return [x, eave + rise * Math.cos(Math.PI * x / row.w)]; };
  for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i), [x1, y1] = point(i + 1), slope = (y1 - y0) / (x1 - x0);
    const top = [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]];
    quad(M.roof, top, [-slope, 1, 0]);
    quad(M.roof, top.map(([x, y, z]) => [x, y - thickness, z]), [slope, -1, 0]);
    quad(M.roof, [top[0], top[3], [x1, y1 - thickness, back], [x0, y0 - thickness, back]], [0, 0, -1]);
    quad(M.roof, [top[1], top[2], [x1, y1 - thickness, front], [x0, y0 - thickness, front]], [0, 0, 1]);
  }
  for (const x of [-half, half]) {
    const [, y] = point(x < 0 ? 0 : n);
    quad(M.roof, [[x, y, back], [x, y, front], [x, y - thickness, front], [x, y - thickness, back]], [x < 0 ? -1 : 1, 0, 0]);
  }
  for (const z of [back, front]) for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i), [x1, y1] = point(i + 1);
    quad(M.roof, [[x0, y0, z], [x1, y1, z], [x1, y1 - thickness, z], [x0, y0 - thickness, z]], [0, 0, z === front ? 1 : -1]);
  }
  return { point, n, thickness };
}

function archEnd(M, roof, row, z, direction) {
  for (let i = 0; i < roof.n; i++) {
    const [x0, y0] = roof.point(i), [x1, y1] = roof.point(i + 1);
    const under0 = y0 - roof.thickness - .015, under1 = y1 - roof.thickness - .015;
    quad(M.wall, [[x0, .08, z], [x0, under0, z], [x1, under1, z], [x1, .08, z]], [0, 0, direction]);
  }
  void row;
}

function gableRoof(M, row, eave, front, back) {
  const half = row.w / 2, thickness = .13, h = row.h;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -half : 0, x1 = side < 0 ? 0 : half;
    const y0 = side < 0 ? eave : h, y1 = side < 0 ? h : eave;
    const slope = (y1 - y0) / (x1 - x0), wanted = [-slope, 1, 0];
    const top = [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]];
    quad(M.roof, top, wanted);
    quad(M.roof, top.map(([x, y, z]) => [x, y - thickness, z]), [0, -1, 0]);
    quad(M.roof, [top[0], top[3], [x1, y1 - thickness, back], [x0, y0 - thickness, back]], [0, 0, -1]);
    quad(M.roof, [top[1], top[2], [x1, y1 - thickness, front], [x0, y0 - thickness, front]], [0, 0, 1]);
  }
  for (const z of [front, back]) {
    const toward = z === front ? [0, 0, 1] : [0, 0, -1];
    quad(M.roof, [[-half, eave, z], [0, row.h, z], [0, row.h - thickness, z], [-half, eave - thickness, z]], toward);
    quad(M.roof, [[0, row.h, z], [half, eave, z], [half, eave - thickness, z], [0, row.h - thickness, z]], toward);
  }
  for (const z of [front - .014, back + .014]) {
    const toward = z > 0 ? [0, 0, 1] : [0, 0, -1];
    triangle(M.wall, [[-half + .03, eave, z], [half - .03, eave, z], [0, row.h - thickness - .02, z]], toward);
  }
}

function wallWindow(M, x, y, z, w, h, facing = '+z', detail = 0) {
  const start = allParts().length;
  // A clean, single flat pane sits behind the substantial cream sash and sill.
  box(M.glass, 0, 0, .034, w - .18, h - .18, .022);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .035), 0, .078, .07, h, .09);
    box(M.trim, 0, s * (h / 2 - .035), .078, w - .13, .07, .09);
  }
  box(M.trim, 0, 0, .084, .035, h - .14, .025);
  box(M.trim, 0, -.035, .084, w - .14, .03, .025);
  box(M.stone, 0, -h / 2 - .045, .09, w + .13, .09, .22);
  // Small display silhouettes sit a few millimetres proud of the flat glazing.
  const colors = [M.accent, M.leaf, M.trim];
  for (let i = 0; i < 3; i++) {
    const xx = (i - 1) * (w * .23), yy = -.17 + (i % 2) * .17;
    box(colors[(i + detail) % colors.length], xx, yy, .052, .12, .19, .018);
    box(M.trim, xx, yy + .105, .052, .13, .018, .02);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function sportBadge(M, kind, x, y, z, cfg) {
  cylinder(M.signEdge, x, y, z, .23, .055, { axis: 'z', seg: 12, res: .18 });
  cylinder(M.accent, x, y, z + .034, .17, .018, { axis: 'z', seg: 12, res: .18 });
  if (kind === 'futsal') {
    for (let i = 0; i < 3; i++) {
      const p = box(M.trim, x + (i - 1) * .07, y, z + .05, .024, .24, .018);
      transform(p, { rotZ: (i - 1) * 28, about: [x + (i - 1) * .07, y, z + .05] });
    }
  } else {
    box(M.trim, x, y, z + .05, .06, .25, .02);
    for (const dx of [-.08, .08]) box(M.trim, x + dx, y - .02, z + .05, .025, .16, .02);
  }
  void cfg;
}

function entry(M, row, f, signMat, labelMat, B) {
  const { x, z } = row.entrance, front = f.front, doorZ = z - .025, y0 = .16, doorH = 2.1, doorW = 1.02;
  // The projecting vestibule remains open at the front, with real jambs, glazing and a dark leaf.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .76, (y0 + 2.7) / 2, (front + doorZ) / 2, .22, 2.7 - y0, doorZ - front);
    box(M.trim, x + s * (doorW / 2 + .03), y0 + doorH / 2, doorZ + .006, .075, doorH + .08, .08);
    box(M.glass, x + s * .51, 1.46, doorZ + .048, .30, .82, .018);
  }
  box(M.trim, x, y0 + doorH + .035, (front + doorZ) / 2, 1.72, .08, doorZ - front + .08);
  box(M.trim, x, y0 + doorH / 2, doorZ + .052, doorW + .17, doorH + .12, .09);
  box(M.door, x, y0 + doorH / 2, doorZ + .078, doorW, doorH, .045);
  box(M.glass, x - .22, 1.69, doorZ + .107, .25, .50, .018);
  box(M.accent, x + .27, 1.15, doorZ + .112, .035, .18, .025);
  for (const yy of [1.05, 1.25]) box(M.accent, x + .27, yy, doorZ + .111, .08, .025, .025);
  box(M.stone, x, .075, z - .16, 1.52, .15, .48);
  box(M.trim, x, .165, z - .17, 1.34, .07, .32);
  box(M.dark, x, .203, z - .15, .86, .012, .22);
  box(M.metal, x + .9, 2.15, front + .045, .12, .23, .09);
  box(M.lamp, x + .9, 2.15, front + .098, .075, .14, .018);

  const canopyW = Math.min(4.45, row.w * .46), canopyD = Math.min(.88, z - front + .14), canopyY = 2.72;
  const canopyZ = z - canopyD / 2 + .01;
  box(M.canopy, x, canopyY, canopyZ, canopyW, .17, canopyD);
  box(M.canopyEdge, x, canopyY - .105, canopyZ + canopyD / 2 - .015, canopyW, .085, .07);
  const stripeCount = 9;
  for (let i = 0; i < stripeCount; i += 2) {
    box(M.trim, x - canopyW / 2 + (i + .5) * canopyW / stripeCount, canopyY - .105, canopyZ + canopyD / 2 + .022, canopyW / stripeCount * .54, .067, .012);
  }
  for (const s of [-1, 1]) {
    const px = x + s * (canopyW / 2 - .12), pz = canopyZ + canopyD / 2 - .06;
    box(M.post, px, canopyY / 2, pz, .105, canopyY, .105);
    box(M.stone, px, .08, pz, .2, .16, .2);
  }
  const boardY = 3.15, boardZ = canopyZ + canopyD / 2 + .025;
  box(M.signEdge, x, boardY, boardZ, canopyW - .1, .64, .09);
  label(signMat, x, boardY, boardZ + .05, canopyW - .2, .58, [0, 0, 512, 144]);
  // A compact Korean number/operating-hours plate sits beside the door, offset clear of the wall.
  const plateX = x - 1.13, plateY = 2.14, plateZ = front + .032;
  box(M.trim, plateX, plateY, plateZ, .69, .29, .06);
  label(labelMat, plateX, plateY, plateZ + .038, .62, .22, [8, 154, 250, 90]);
  sportBadge(M, f.kind, x + canopyW / 2 + .42, 2.98, boardZ + .05, f.cfg);
  if (B) {
    // A small dark door-side notice is a variant-specific detail, still within the facade.
    box(M.signEdge, x + 1.22, 1.92, front + .03, .42, .3, .06);
    label(labelMat, x + 1.22, 1.92, front + .068, .36, .23, [8, 154, 250, 90]);
  }
}

function rearServiceDoor(M, row, f, labelMat) {
  const x = f.cx + .48, z = f.back + .04;
  box(M.trim, x, .99, z - .015, .9, 1.76, .1);
  box(M.door, x, .98, z + .015, .72, 1.56, .05);
  for (const dx of [-.22, 0, .22]) box(M.accent, x + dx, .98, z + .046, .018, 1.32, .012);
  box(M.accent, x + .25, .98, z + .07, .035, .18, .025);
  box(M.stone, x, .07, z + .15, 1.02, .14, .32);
  box(M.metal, x + .68, 1.76, z - .015, .13, .22, .10);
  box(M.lamp, x + .68, 1.76, z - .073, .08, .14, .02);
  label(labelMat, x, 1.98, z - .07, .55, .17, [8, 154, 250, 90], 512, 256);
  void row;
}

function utilities(M, row, f, B) {
  const sideX = f.cx + f.bodyW / 2 - .18, acZ = f.back + (f.front - f.back) * .35, acY = 1.72;
  for (const s of [-1, 1]) {
    const x = s * (row.w / 2 - .055), z = f.back + .18;
    box(M.metal, x, f.eave / 2, z, .07, f.eave - .28, .07);
    box(M.accent, x, .20, z + .06, .12, .11, .15);
  }
  // The condenser hugs the sunlit side wall on two short brackets, clear of the hall windows.
  for (const dz of [-.3, .3]) box(M.dark, sideX + .025, acY - .22, acZ + dz, .15, .045, .055);
  box(M.trim, sideX + .08, acY, acZ, .16, .47, .82);
  box(M.dark, sideX + .16, acY, acZ, .02, .31, .70);
  cylinder(M.dark, sideX + .16, acY, acZ - .15, .135, .02, { axis: 'x', seg: 12, res: .12 });
  cylinder(M.metal, sideX + .171, acY, acZ - .15, .052, .012, { axis: 'x', seg: 8, res: .12 });
  for (let i = 0; i < 5; i++) box(M.metal, sideX + .15, acY - .14 + i * .07, acZ + .24, .012, .018, .38);
  for (let s of [-1, 1]) {
    const x = s * (row.w / 2 - .08), z = f.back + .17;
    box(M.metal, x, f.eave - .14, z + .035, .13, .07, .12);
  }
  // Low wide roof exhausts: the barrel version follows the curved shell; B sits on a shallow gable slope.
  if (B) {
    const x = -row.w * .29, rise = row.h - f.eave, roofY = f.eave + rise * (1 - Math.abs(x) / (row.w / 2));
    const angle = Math.atan2(rise, row.w / 2) * 180 / Math.PI;
    const vent = box(M.vent, x, roofY + .105, f.back + (f.front - f.back) * .56, .88, .21, .66);
    transform(vent, { rotZ: angle, about: [x, roofY + .105, f.back + (f.front - f.back) * .56] });
    box(M.dark, x, roofY + .217, f.back + (f.front - f.back) * .56, .67, .02, .48);
    for (let i = 0; i < 4; i++) box(M.metal, x - .23 + i * .15, roofY + .233, f.back + (f.front - f.back) * .56, .025, .022, .4);
  } else {
    const x = row.w * .29, rise = row.h - f.eave, roofY = f.eave + rise * Math.cos(Math.PI * x / row.w);
    const slope = -rise * Math.PI / row.w * Math.sin(Math.PI * x / row.w), angle = Math.atan(slope) * 180 / Math.PI;
    const z = f.back + (f.front - f.back) * .38;
    const vent = box(M.vent, x, roofY + .105, z, .72, .21, .56);
    transform(vent, { rotZ: angle, about: [x, roofY + .105, z] });
    box(M.dark, x, roofY + .217, z, .53, .02, .38);
  }
  // Two bins and a compact bicycle rack keep the approach lived-in without widening the plan.
  for (let i = 0; i < 2; i++) {
    const x = f.entryX - 1.85 - i * .39, z = row.entrance.z + .16;
    box(i ? M.canopy : M.accent, x, .23, z, .32, .46, .26);
    box(M.dark, x, .475, z, .35, .04, .29);
    box(M.trim, x, .29, z + .137, .11, .09, .012);
  }
  const bx = f.entryX + 2.75, bz = row.entrance.z + .12;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * .53, .28, bz, .055, .55, .055);
    box(M.dark, bx + s * .53, .565, bz, .055, .035, .055);
    cylinder(M.dark, bx + s * .53, .28, bz + .06, .24, .045, { axis: 'z', seg: 10, res: .12 });
    cylinder(M.trim, bx + s * .53, .28, bz + .088, .13, .012, { axis: 'z', seg: 8, res: .12 });
  }
  box(M.accent, bx, .42, bz + .045, .84, .045, .04);
  box(M.accent, bx - .1, .61, bz + .045, .36, .04, .04);
  box(M.dark, bx + .01, .49, bz + .047, .025, .31, .035);
}

function garden(M, f, row) {
  const z = row.entrance.z + .18;
  for (const s of [-1, 1]) {
    const x = f.entryX + s * 2.48;
    cylinder(M.pot, x, .17, z, .17, .34, { seg: 8, res: .15 });
    cylinder(M.stone, x, .34, z, .18, .045, { seg: 8, res: .15 });
    cylinder(M.dark, x, .37, z, .13, .018, { seg: 8, res: .15 });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57;
      const leaf = roundedBox(M.leaf, x + Math.cos(a) * .105, .58 + (i % 2) * .04, z + Math.sin(a) * .08, .19, .24, .14, .035, soft);
      transform(leaf, { rotZ: (i - 1.5) * 18, about: [x + Math.cos(a) * .105, .58 + (i % 2) * .04, z + Math.sin(a) * .08] });
    }
  }
  // A timber bench with separate slats, dark iron feet and arm rails.
  const bx = f.entryX + 3.55, bw = 1.38, bz = row.entrance.z - .12;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * bw * .35, .22, bz, .07, .44, .32);
    box(M.dark, bx + s * bw * .35, .56, bz - .12, .05, .4, .05);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .44, bz - .1 + i * .1, bw, .05, .085);
  box(M.wood, bx, .61, bz - .12, bw, .075, .035);
  box(M.wood, bx, .73, bz - .12, bw, .075, .035);
}

export default async function make(row) {
  const B = row.short.endsWith('-b-v1'), kind = row.short.includes('-08-') ? 'futsal' : 'cricket';
  const cfg = COLORS[kind][B ? 'B' : 'A'];
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('warm painted sports-hall walls', rgb(cfg.wall));
  add('deep matte slate roof', rgb(cfg.roof));
  add('cream window and corner trim', rgb(cfg.trim));
  add('olive / variant entrance canopy', rgb(cfg.canopy));
  add('painted canopy fascia', rgb(cfg.canopy));
  add('wood-toned structural posts', rgb(cfg.post));
  add('flat clean jade glazing', rgb(cfg.glass));
  add('dark saturated entry doors', rgb(cfg.door));
  add('sport and hardware accent', rgb(cfg.accent));
  add('charcoal details', rgb(cfg.dark));
  add('muted metal fixtures', rgb(cfg.metal));
  add('low pale rooftop exhaust', kind === 'futsal' ? [.70, .76, .68, 1] : [.73, .75, .68, 1]);
  add('warm stone thresholds', rgb(cfg.stone));
  add('door and canopy lamps', rgb(cfg.lamp));
  add('leaf green', rgb(cfg.leaf));
  add('warm bench wood', [0.43, 0.29, 0.18, 1]);
  add('sport badge rim', rgb(cfg.canopy));
  add('Korean sport-sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('Korean number and notice plate', [1, 1, 1, 1], { texture: 0 });

  const signTexture = await makeSignArt(kind, B, cfg);
  const halfW = row.w / 2, halfD = row.d / 2;
  const f = { kind, cfg, cx: B ? -.12 : 0, back: -halfD + .12, front: Math.min(row.entrance.z - .42, halfD - .28), entryX: row.entrance.x, eave: B ? 4.42 : 3.16 };
  f.bodyW = row.w - .24;
  f.bodyD = f.front - f.back;

  // One restrained plinth, then a simple hall shell that follows the original footprint.
  box(M.stone, f.cx, .09, (f.front + f.back) / 2, f.bodyW, .18, f.bodyD + .06);
  box(M.wall, f.cx, f.eave / 2, (f.front + f.back) / 2, f.bodyW, f.eave, f.bodyD);
  if (B) {
    gableRoof(M, row, f.eave, halfD, -halfD);
  } else {
    const roof = barrelRoof(M, row, f.eave, halfD, -halfD);
    archEnd(M, roof, row, halfD - .015, 1);
    archEnd(M, roof, row, -halfD + .015, -1);
  }

  // A pair of large front windows and a rhythmic row of three framed panes along both long sides.
  for (const s of [-1, 1]) wallWindow(M, f.entryX + s * 1.68, 1.86, f.front + .018, 1.38, 1.38, '+z', s > 0 ? 1 : 0);
  const sideWindowZ = [f.back + f.bodyD * .25, f.back + f.bodyD * .51, f.back + f.bodyD * .77];
  for (const side of [-1, 1]) for (let i = 0; i < sideWindowZ.length; i++) {
    wallWindow(M, f.cx + side * (f.bodyW / 2), 1.99, sideWindowZ[i], 1.08, 1.22, side > 0 ? '+x' : '-x', i);
  }

  entry(M, row, f, M.sign, M.labels, B);
  rearServiceDoor(M, row, f, M.labels);
  utilities(M, row, f, B);
  garden(M, f, row);

  // Sports-specific low relief at the vestibule: a ball marker for futsal, bat-and-wicket motif for cricket.
  sportBadge(M, kind, f.entryX - 2.9, 2.04, f.front + .14, cfg);
  // B keeps a broader, subtly altered end profile and its low rooftop service box; no extra height is added.
  void halfW;
  return { materials, textures: [signTexture], bake: { strength: .15 } };
}
