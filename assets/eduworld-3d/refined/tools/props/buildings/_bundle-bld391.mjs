import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const FACE_SEGMENTS = 18;
const art = {};

const rgb = color => [...color.map(v => v / 255), 1];

function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
    max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}

function face(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  const normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[1]]), indices, box: bounds(points) };
  allParts().push(part);
  return part;
}

function form(row) {
  const B = row.name.includes('B ·') || row.short.includes('-b-');
  const e = row.entrance, cx = B ? -.06 : -.0225;
  const eave = B ? 3.72 : 3.24;
  const mainFront = e.z - (B ? 1.25 : 1.18);
  const mainBack = -row.d / 2 + .12;
  const mainDepth = mainFront - mainBack;
  const mainZ = (mainFront + mainBack) / 2;
  const bodyW = row.w - .32;
  const roofBack = -row.d / 2;
  const roofFront = mainFront + .14;
  const entryW = B ? 5.1 : 4.8;
  const entryBack = mainFront - .06;
  return { row, B, cx, roofCx: 0, e, eave, top: Math.min(row.h, B ? 4.8983 : 4.68), mainFront, mainBack, mainDepth, mainZ, bodyW,
    left: cx - bodyW / 2, right: cx + bodyW / 2, roofBack, roofFront,
    roofDepth: roofFront - roofBack, entryW, entryBack, entryDepth: e.z - entryBack,
    entryZ: (e.z + entryBack) / 2, entryHalf: entryW / 2 };
}

function curvedRoof(M, f) {
  const half = f.row.w / 2, rise = f.top - f.eave;
  const arc = Array.from({ length: FACE_SEGMENTS + 1 }, (_, i) => {
    const angle = Math.PI * i / FACE_SEGMENTS;
    return [f.roofCx - half * Math.cos(angle), f.eave + rise * Math.sin(angle)];
  });
  for (let i = 0; i < FACE_SEGMENTS; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.roof, [[a[0], a[1], f.roofBack], [a[0], a[1], f.roofFront],
      [b[0], b[1], f.roofFront], [b[0], b[1], f.roofBack]]);
  }
  for (const end of [-1, 1]) {
    const z = end < 0 ? f.roofBack : f.roofFront;
    for (let i = 0; i < FACE_SEGMENTS; i++) {
      const a = [arc[i][0], arc[i][1], z], b = [arc[i + 1][0], arc[i + 1][1], z];
      face(M.gable, end > 0 ? [[f.roofCx, f.eave, z], b, a] : [[f.roofCx, f.eave, z], a, b]);
    }
  }
  // Continuous restrained gutters at the eaves, no oversized roof overhang.
  for (const side of [-1, 1]) {
    box(M.roofEdge, f.roofCx + side * (half - .045), f.eave - .045,
      (f.roofBack + f.roofFront) / 2, .09, .09, f.roofDepth);
  }
}

function gableRoof(M, f) {
  const half = f.row.w / 2, rise = f.top - f.eave;
  const front = f.roofFront, back = f.roofBack, zr = (front + back) / 2, hd = (front - back) / 2;
  const l = f.roofCx - half, r = f.roofCx + half;
  // As in the original, the straight ridge runs left-right: slopes face front and back, gable ends face the sides
  // (main review).
  face(M.roof, [[l, f.eave, front], [r, f.eave, front], [r, f.top, zr], [l, f.top, zr]]);
  face(M.roof, [[r, f.eave, back], [l, f.eave, back], [l, f.top, zr], [r, f.top, zr]]);
  for (const end of [-1, 1]) {
    const x = end < 0 ? l : r;
    const triangle = [[x, f.eave, back], [x, f.eave, front], [x, f.top, zr]];
    face(M.roof, end > 0 ? triangle.reverse() : triangle); // slate gable ends, as in the original
  }
  for (const z of [front - .045, back + .045]) box(M.roofEdge, f.roofCx, f.eave - .045, z, r - l, .09, .09);
  // A low, thin pale roof hatch sits on the back slope, left of centre, as on the source building.
  const x = f.roofCx - half * .25, z = zr - hd * .45;
  const surfaceY = f.eave + rise * (1 - Math.abs(z - zr) / hd);
  const hatch = box(M.hatch, x, surfaceY + .047, z, .76, .09, .46);
  transform(hatch, { rotX: -Math.atan2(rise, hd) * 180 / Math.PI, about: [x, surfaceY + .047, z] });
  box(M.roofEdge, f.roofCx, f.top - .025, zr, r - l, .05, .055);
}

function addMainShell(M, f) {
  const wallBottom = .17;
  box(M.foundation, f.cx, .08, f.mainZ, f.bodyW + .12, .16, f.mainDepth + .12);
  box(M.wall, f.cx, (wallBottom + f.eave) / 2, f.mainZ, f.bodyW,
    f.eave - wallBottom, f.mainDepth);
  box(M.wallBand, f.cx, .27, f.mainZ, f.bodyW + .018, .20, f.mainDepth + .02);
  if (f.B) gableRoof(M, f); else curvedRoof(M, f);
  // The front extension is a closed, solid-walled entrance room with its own flat roof and parapet.
  const entryBottom = .17, entryTop = 2.84;
  box(M.wall, f.e.x, (entryBottom + entryTop) / 2, f.entryZ,
    f.entryW, entryTop - entryBottom, f.entryDepth);
  box(M.foundation, f.e.x, .08, f.entryZ, f.entryW + .12, .16, f.entryDepth + .08);
  box(M.roofEdge, f.e.x, 2.91, f.entryZ, f.entryW + .24, .14, f.entryDepth + .20);
  for (const side of [-1, 1]) {
    box(M.trim, f.e.x + side * (f.entryHalf + .09), 3.06, f.entryZ,
      .10, .20, f.entryDepth + .2);
  }
  box(M.trim, f.e.x, 3.06, f.entryBack - .035, f.entryW + .12, .20, .10);
}

function frontWindow(M, x, y, wallZ, w, h, scene = 0) {
  box(M.glass, x, y, wallZ + .035, w - .13, h - .13, .025);
  for (const side of [-1, 1]) {
    box(M.trim, x + side * (w / 2 - .035), y, wallZ + .078, .07, h, .085);
    box(M.trim, x, y + side * (h / 2 - .035), wallZ + .078, w - .13, .07, .085);
  }
  box(M.trim, x, y, wallZ + .092, .035, h - .13, .025);
  box(M.trim, x, y - .05, wallZ + .092, w - .13, .035, .025);
  box(M.trim, x, y - h / 2 - .012, wallZ + .09, w + .10, .075, .18);
  // Displayed climbing gear is set just in front of the flat opaque jade pane.
  const z = wallZ + .061;
  if (scene === 0) {
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * w * .24;
      box(i === 1 ? M.accent : M.wood, px, y - .19, z, .15, .34, .045);
      box(M.lamp, px, y + .05, z + .028, .09, .12, .018);
    }
    box(M.dark, x, y + .31, z, w * .55, .045, .05);
  } else {
    for (let i = 0; i < 4; i++) {
      const px = x + (i - 1.5) * w * .20;
      box(i % 2 ? M.accent : M.wood, px, y - .15, z, .105, .30, .04);
      box(M.trim, px, y + .06, z + .025, .11, .035, .02);
    }
    box(M.dark, x, y + .31, z, w * .57, .045, .05);
  }
}

function sideWindow(M, x, y, z, w, h, side, scene = 0) {
  const sign = side;
  box(M.glass, x + sign * .028, y, z, .025, h - .13, w - .13);
  for (const s of [-1, 1]) {
    box(M.trim, x + sign * .06, y, z + s * (w / 2 - .035), .07, h, .07);
    box(M.trim, x + sign * .06, y + s * (h / 2 - .035), z, .07, .07, w - .13);
  }
  box(M.trim, x + sign * .075, y, z, .025, h - .13, .035);
  box(M.trim, x + sign * .075, y - .05, z, .025, .035, w - .13);
  box(M.trim, x + sign * .05, y - h / 2 - .012, z, .075, .075, w + .10);
  const faceX = x + sign * .061;
  if (scene === 0) {
    for (let i = 0; i < 3; i++) {
      const zz = z + (i - 1) * w * .23;
      box(i === 1 ? M.accent : M.wood, faceX, y - .16, zz, .045, .30, .12);
      box(M.lamp, faceX + sign * .026, y + .05, zz, .018, .10, .08);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const zz = z + (i - 1) * w * .23;
      box(i % 2 ? M.accent : M.wood, faceX, y - .14, zz, .04, .27, .10);
      box(M.trim, faceX + sign * .024, y + .05, zz, .018, .035, .11);
    }
  }
}

function entrance(M, f) {
  const { x, z } = f.e, faceZ = z - .025;
  // Cream jambs frame a dark, saturated leaf directly at the catalog interaction point.
  for (const side of [-1, 1]) {
    box(M.trim, x + side * .48, 1.08, faceZ + .016, .09, 2.08, .10);
  }
  box(M.trim, x, 2.13, faceZ + .016, 1.05, .10, .10);
  box(M.door, x, 1.08, faceZ, .84, 1.96, .055);
  box(M.doorInset, x - .20, 1.23, faceZ + .032, .31, 1.48, .016);
  box(M.accent, x + .20, 1.23, faceZ + .034, .31, 1.48, .016);
  box(M.brass, x + .30, 1.08, faceZ + .055, .026, .18, .028);
  box(M.foundation, x, .055, z + .13, 1.10, .11, .43);
  box(M.trim, x, .13, z + .10, 1.00, .06, .30);
  box(M.dark, x, .16, z + .10, .78, .012, .17);
  // Full-depth canopy terminates precisely at the catalog footprint edge.
  box(M.canopy, x, 2.61, z, f.entryW + .38, .18, .90);
  box(M.canopy, x, 2.505, z + .414, f.entryW + .38, .035, .035);
  for (const side of [-1, 1]) {
    box(M.canopyEdge, x + side * (f.entryW / 2 + .14), 2.57, z + .04, .075, .10, .77);
    box(M.lamp, x + side * (f.entryW / 2 - .17), 2.505, z - .23, .30, .025, .12);
  }
  // Korean hall sign stands above the canopy, forward of the entry-room roof line.
  box(M.signBacking, x, 3.30, z + .068, 2.88, .62, .10);
  const sign = decal(M.sign, x, 3.30, z + .122, 2.78, .52, '+z');
  sign.uvs = f.B ? [0, .5, 1, .5, 1, .25, 0, .25] : [0, .25, 1, .25, 1, 0, 0, 0];
  // Small service and address plates flank the frame without lying coplanar on it.
  for (const side of [-1, 1]) {
    const px = side < 0 ? x - f.entryHalf + .34 : x + f.entryHalf - .35;
    box(M.numberPlate, px, 1.92, z + .012, .48, .20, .028);
    const plate = decal(M.sign, px, 1.92, z + .032, .42, .15, '+z');
    plate.uvs = !f.B
      ? (side < 0 ? [0, .75, .5, .75, .5, .5, 0, .5] : [.5, .75, 1, .75, 1, .5, .5, .5])
      : (side < 0 ? [0, 1, .5, 1, .5, .75, 0, .75] : [.5, 1, 1, 1, 1, .75, .5, .75]);
  }
  const lampX = x + f.entryHalf - .16;
  box(M.dark, lampX, 2.25, z - .02, .18, .055, .12);
  box(M.lamp, lampX, 2.17, z + .05, .11, .12, .04);
}

function sideUtilities(M, f) {
  // Wall-mounted outdoor AC with narrow brackets, at the side facing the street.
  const acX = f.right + .01, acY = 2.18, acZ = f.mainZ + .32;
  for (const dz of [-.22, .22]) box(M.dark, f.right + .025, acY - .24, acZ + dz, .10, .04, .06);
  box(M.trim, acX, acY, acZ, .24, .48, .68);
  box(M.dark, acX + .126, acY, acZ - .11, .018, .31, .30);
  cylinder(M.dark, acX + .142, acY, acZ - .12, .13, .022, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, acX + .156, acY, acZ - .12, .045, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, acX + .14, acY + i * .052, acZ + .22, .018, .018, .25);
  for (const side of [-1, 1]) {
    const x = side < 0 ? f.left - .04 : f.right + .04;
    cylinder(M.pipe, x, (f.eave + .12) / 2, f.mainBack + .14, .035, f.eave - .12, { seg: 8, res: 12 });
    box(M.pipe, x, .14, f.mainBack + .14, .09, .12, .10);
    for (const y of [.62, 1.78, 2.94]) box(M.dark, x, y, f.mainBack + .14, .10, .045, .08);
  }
  // Two short roof vents remain low and clear of the ridge silhouette.
  const half = f.row.w / 2;
  const ventX = f.cx + half * .54;
  const zr = (f.roofFront + f.roofBack) / 2, hd = (f.roofFront - f.roofBack) / 2;
  const ventZ = f.B ? zr - hd * .62 : f.mainZ - .62;
  const ventY = f.B
    ? f.eave + (f.top - f.eave) * (1 - Math.abs(ventZ - zr) / hd)
    : f.eave + (f.top - f.eave) * Math.sqrt(1 - ((ventX - f.roofCx) / half) ** 2);
  cylinder(M.roofEdge, ventX, ventY + .09, ventZ, .12, .18, { seg: 8, res: 10 });
  box(M.roofEdge, ventX, ventY + .185, ventZ, .32, .035, .30);
}

function streetDetails(M, f) {
  const z = f.mainFront + .48;
  const benchX = Math.min(f.right - .95, f.e.x + f.entryHalf + 1.05);
  for (const side of [-1, 1]) {
    const bx = benchX + side * .38;
    box(M.dark, bx, .21, z, .055, .42, .34);
    box(M.wood, bx, .43, z, .07, .055, .38);
    box(M.dark, bx, .63, z - .13, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, .43, z + (i - 1) * .115, .92, .055, .09);
  box(M.wood, benchX, .62, z - .13, .92, .075, .035);
  // Two compact planted pots and a pair of colour-coded recycling bins.
  for (const side of [-1, 1]) {
    const x = f.e.x + side * (f.entryHalf + .27), pz = f.e.z - .22;
    cylinder(M.pot, x, .16, pz, .15, .30, { seg: 8, res: 10 });
    cylinder(M.trim, x, .315, pz, .16, .035, { seg: 8, res: 10 });
    box(side < 0 ? M.leaf : M.leafLight, x, .57, pz, .16, .48, .15);
    box(M.leafLight, x + side * .08, .52, pz + .035, .11, .31, .11);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .62 - i * .39, bz = f.mainFront + .39;
    box(i ? M.accent : M.canopyEdge, x, .32, bz, .31, .64, .35);
    box(M.dark, x, .655, bz, .34, .035, .38);
    box(M.trim, x, .42, bz + .18, .13, .08, .016);
  }
}

const TEXTS = {"climb": {"a": "실내암벽등반장", "asub": "클라이밍 · 안전 교실", "b": "암벽등반 센터", "bsub": "리드 · 톱로프 · 스피드", "p1": "06-1", "p1s": "영업중", "p2": "초보 강습", "p2s": "장비 대여", "p3": "06-2", "p3s": "등반장", "p4": "안전수칙", "p4s": "하네스 착용"}, "boulder": {"a": "볼더링센터", "asub": "볼더링 · 체험 교실", "b": "볼더링 짐", "bsub": "볼더링 · 트레이닝", "p1": "07-1", "p1s": "영업중", "p2": "초보 강습", "p2s": "초크 대여", "p3": "07-2", "p3s": "볼더링장", "p4": "안전수칙", "p4s": "매트 위 착지"}, "curl": {"a": "컬링장", "asub": "컬링 시트 · 체험 교실", "b": "컬링 경기장", "bsub": "시트 4면 · 동호회 리그", "p1": "03-1", "p1s": "영업중", "p2": "체험 안내", "p2s": "예약 문의", "p3": "03-2", "p3s": "경기장", "p4": "안전수칙", "p4s": "미끄럼 주의"}, "hock": {"a": "아이스하키 전용관", "asub": "아이스링크 · 하키 교실", "b": "하키 아레나", "bsub": "링크 대관 · 유소년 리그", "p1": "02-1", "p1s": "영업중", "p2": "링크 안내", "p2s": "대관 문의", "p3": "02-2", "p3s": "경기장", "p4": "안전수칙", "p4s": "보호장구 착용"}};
async function bundleArt(kind) {
  if (art[kind]) return art[kind];
  const t = TEXTS[kind];
  art[kind] = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="128" fill="#315b48"/>
    <rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="#f3dfad" stroke-width="5"/>
    <text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff4d2">${t.a}</text>
    <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e5d5ad">${t.asub}</text>
    <rect y="128" width="512" height="128" fill="#754638"/>
    <rect x="7" y="135" width="498" height="114" rx="8" fill="none" stroke="#f3d4a9" stroke-width="5"/>
    <text x="256" y="191" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff1d2">${t.b}</text>
    <text x="256" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f1d5bf">${t.bsub}</text>
    <rect y="256" width="512" height="128" fill="#315b48"/>
    <rect x="7" y="263" width="498" height="114" rx="8" fill="none" stroke="#f3dfad" stroke-width="5"/>
    <path d="M256 270v100" stroke="#f3dfad" stroke-width="3"/>
    <text x="128" y="319" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="38" fill="#fff4d2">${t.p1}</text>
    <text x="128" y="354" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#e5d5ad">${t.p1s}</text>
    <text x="384" y="319" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="34" fill="#fff4d2">${t.p2}</text>
    <text x="384" y="354" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#e5d5ad">${t.p2s}</text>
    <rect y="384" width="512" height="128" fill="#754638"/>
    <rect x="7" y="391" width="498" height="114" rx="8" fill="none" stroke="#f3d4a9" stroke-width="5"/>
    <path d="M256 398v100" stroke="#f3d4a9" stroke-width="3"/>
    <text x="128" y="447" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="38" fill="#fff1d2">${t.p3}</text>
    <text x="128" y="482" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#f1d5bf">${t.p3s}</text>
    <text x="384" y="447" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="34" fill="#fff1d2">${t.p4}</text>
    <text x="384" y="482" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#f1d5bf">${t.p4s}</text>
  </svg>`, 512, 512);
  return art[kind];
}

// The original's terracotta climbing tower: a solid 1.8 x 1.4 m box rising from the roof to the catalog height.
function climbingTower(M, f) {
  const x = f.B ? -.199 * f.row.w : -.1956 * f.row.w, z = f.B ? -1.2525 : -1.1375, bottom = f.eave + .4;
  box(M.tower, x, (bottom + f.row.h - .06) / 2, z, 1.80, f.row.h - .06 - bottom, 1.40);
  box(M.towerCap, x, f.row.h - .03, z, 1.86, .06, 1.46);
  // Louvres on its front face and a small hatch door on its left side.
  for (let i = 0; i < 4; i++) box(M.towerCap, x, f.row.h - .32 - i * .09, z + .705, .80, .03, .012);
  box(M.door, x - .905, f.top + .35, z, .012, .70, .55);
}

// The original A's short yellow wall ladder on the front left of the hall.
function wallLadder(M, f) {
  const x = f.left + .55, z = f.mainFront + .04;
  for (const dx of [-.18, .18]) box(M.brass, x + dx, 2.35, z, .04, 1.1, .04);
  for (let i = 0; i < 5; i++) box(M.brass, x, 1.90 + i * .22, z, .36, .03, .03);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const keys = {
    'warm cream render': 'wall', 'cream trim': 'trim', 'foundation stone': 'foundation',
    'wall base band': 'wallBand', 'deep slate roof': 'roof', 'gable end render': 'gable',
    'slate edge metal': 'roofEdge', 'clean jade glazing': 'glass', 'olive canopy': 'canopy',
    'dark door leaf': 'door', 'door inset': 'doorInset', 'accent equipment': 'accent',
    'oak wood': 'wood', 'steel details': 'steel', 'aged brass': 'brass', 'lamp glow': 'lamp',
    'dark hardware': 'dark', 'sign artwork': 'sign', 'number plate enamel': 'numberPlate',
    'clay planter': 'pot', 'leaf green': 'leaf', 'pale leaf': 'leafLight',
    'thin pale roof hatch': 'hatch', 'terracotta climbing tower': 'tower', 'tower cap': 'towerCap', 'metal pipes': 'pipe', 'slate canopy trim': 'canopyEdge',
  };
  const add = (name, color, extra = {}) => M[keys[name]] = materials.push({ name, color, ...extra }) - 1;
  add('warm cream render', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('cream trim', [.98, .92, .80, 1]);
  add('foundation stone', [.62, .54, .41, 1]);
  add('wall base band', f.B ? [.76, .69, .55, 1] : [.70, .60, .44, 1]);
  add('deep slate roof', [.12, .175, .20, 1]);
  add('gable end render', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('slate edge metal', [.22, .27, .28, 1]);
  add('clean jade glazing', [.35, .62, .56, 1]);
  add('olive canopy', f.B ? [.49, .16, .09, 1] : [.28, .37, .18, 1]);
  add('dark door leaf', f.B ? [.27, .075, .12, 1] : [.075, .22, .20, 1]);
  add('door inset', f.B ? [.37, .10, .14, 1] : [.10, .29, .24, 1]);
  add('accent equipment', f.B ? rgb(P.peach) : rgb(P.mint));
  add('oak wood', rgb(f.B ? [160, 101, 75] : [214, 184, 144]));
  add('steel details', [.34, .40, .42, 1]);
  add('aged brass', [.67, .47, .19, 1]);
  add('lamp glow', [.98, .72, .31, 1]);
  add('dark hardware', [.12, .13, .13, 1]);
  add('sign artwork', [1, 1, 1, 1], { texture: 0 });
  add('number plate enamel', f.B ? [.52, .32, .22, 1] : [.23, .40, .29, 1]);
  add('clay planter', f.B ? [.56, .27, .18, 1] : [.57, .31, .20, 1]);
  add('leaf green', [.31, .46, .23, 1]);
  add('pale leaf', [.47, .60, .30, 1]);
  add('thin pale roof hatch', [.88, .84, .68, 1]);
  add('metal pipes', [.34, .42, .40, 1]);
  add('terracotta climbing tower', [.74, .40, .21, 1]);
  add('tower cap', [.58, .29, .14, 1]);
  add('slate canopy trim', f.B ? [.33, .17, .14, 1] : [.19, .28, .15, 1]);
  M.signBacking = M.canopy;

  addMainShell(M, f);
  // The entrance room's flat green/terracotta awning is separate from its little flat parapeted roof.
  entrance(M, f);
  for (const side of [-1, 1]) {
    frontWindow(M, f.e.x + side * 1.34, 1.40, f.e.z - .055, 1.12, 1.20, side < 0 ? 0 : 1);
  }
  const windowZ = [f.mainZ - f.mainDepth * .31, f.mainZ, f.mainZ + f.mainDepth * .31];
  for (const side of [-1, 1]) {
    for (let i = 0; i < windowZ.length; i++) {
      sideWindow(M, side < 0 ? f.left : f.right, 2.08, windowZ[i], 1.12, .94, side, i % 2);
    }
  }
  sideUtilities(M, f);
  streetDetails(M, f);
  climbingTower(M, f);
  if (!f.B) wallLadder(M, f);
  return { materials, textures: [await bundleArt(row.short.includes('-06-') ? 'climb' : 'boulder')], bake: { strength: .15 } };
}
