// Indoor multi-purpose hall (L06 12), built by the reviewer on the reviewed bld175 shell. The four L06 town theatres share a compact shell, porch and sign atlas. A
// keeps the original low gable roof; B keeps the taller barrel-vault roof.
import { box, cylinder, roundedBox, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, tower: 3, glass: 4, door: 5, canopy: 6, post: 7, dark: 8, brass: 9, sign: 10, stone: 11, accent: 12, vent: 13, leaf: 14 };
const RGB = c => [...c.map(v => v / 255), 1];
const SIGNS = [
  { name: '실내 다목적 공연장', sub: '공연 · 행사 · 강연', english: 'MULTI-PURPOSE HALL', color: '#3f6f8a', code: '공' },
  { name: '실내 다목적 공연장', sub: '오늘의 공연 · 주민 행사', english: 'COMMUNITY STAGE', color: '#9a5a4a', code: '다' },
  { name: '인형극장', sub: '어린이 인형극', english: 'PUPPET THEATRE', color: '#7a5a96', code: '인' },
  { name: '인형극장', sub: '줄인형 · 그림자극', english: 'PUPPET  ·  SHADOW', color: '#3f7f6a', code: '극' },
];
const SIGN_ATLAS = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${SIGNS.map((s, i) => {
  const y = i * 64;
  return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${s.color}"/><rect x="5" y="5" width="502" height="54" rx="5" fill="none" stroke="#f8f4e8" stroke-width="2"/><circle cx="38" cy="32" r="23" fill="#f0dea0"/><text x="38" y="41" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="${s.color}">${s.code}</text><text x="280" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fffaf0">${s.name}</text><text x="280" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#f0dea0">${s.sub}  ·  ${s.english}</text></g>`;
}).join('')}</svg>`;

const COLORS = {
  hall: {
    A: { wall: [246, 226, 168], trim: [235, 222, 189], roof: [70, 91, 97], tower: [180, 106, 80], glass: [111, 187, 177], door: [48, 96, 93], canopy: [112, 152, 72], accent: [99, 142, 129] },
    B: { wall: [196, 222, 176], trim: [236, 228, 196], roof: [60, 79, 96], tower: [170, 94, 76], glass: [105, 193, 194], door: [65, 65, 111], canopy: [64, 132, 120], accent: [134, 94, 126] },
  },
  puppet: {
    A: { wall: [240, 214, 150], trim: [240, 224, 174], roof: [73, 94, 104], tower: [184, 112, 82], glass: [105, 184, 184], door: [45, 91, 85], canopy: [84, 146, 96], accent: [181, 121, 91] },
    B: { wall: [236, 196, 184], trim: [236, 224, 196], roof: [55, 75, 95], tower: [164, 98, 84], glass: [99, 183, 194], door: [77, 62, 113], canopy: [60, 120, 138], accent: [171, 113, 121] },
  },
};

function bounds(Ps) {
  return { min: [0, 1, 2].map(k => Math.min(...Ps.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...Ps.filter((_, i) => i % 3 === k))) };
}
function face(material, points, wanted) {
  let p = points.map(v => [...v]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (n.reduce((s, v, i) => s + v * wanted[i], 0) < 0) { p = [p[0], p[3], p[2], p[1]]; n = cross(sub(p[1], p[0]), sub(p[2], p[0])); }
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const positions = p.flat(), normals = p.flatMap(() => n), uvs = [0, 1, 1, 1, 1, 0, 0, 0];
  const part = { material, positions, normals, uvs, indices: [0, 1, 2, 0, 2, 3], box: bounds(positions) };
  allParts().push(part); return part;
}
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
function roofGable(row, c, zBack, zFront, zRidge, eave, peak) {
  const x0 = -row.w / 2, x1 = row.w / 2, t = .13;
  const slopes = [
    [[x0, eave, zBack], [x0, peak, zRidge], [x1, peak, zRidge], [x1, eave, zBack]],
    [[x0, peak, zRidge], [x0, eave, zFront], [x1, eave, zFront], [x1, peak, zRidge]],
  ];
  const directions = [[0, 1, 0], [0, 1, 0]];
  for (let i = 0; i < slopes.length; i++) {
    const top = slopes[i], bottom = top.map(([x, y, z]) => [x, y - t, z]);
    face(M.roof, top, directions[i]); face(M.roof, bottom, [0, -1, 0]);
    for (const k of [0, 1]) face(M.roof, [top[k], top[k + 1], bottom[k + 1], bottom[k]], [0, 0, k ? 1 : -1]);
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1;
    face(M.roof, [[x, eave, zBack], [x, peak, zRidge], [x, peak - t, zRidge], [x, eave - t, zBack]], [s, 0, 0]);
    face(M.roof, [[x, peak, zRidge], [x, eave, zFront], [x, eave - t, zFront], [x, peak - t, zRidge]], [s, 0, 0]);
  }
  // A simple raised ridge and clipped gutters keep the source roof profile legible.
  B(M.roof, 0, peak - .035, zRidge, row.w, .07, .10);
  B(M.trim, 0, eave - .025, zBack + .03, row.w, .07, .06);
  B(M.trim, 0, eave - .025, zFront - .03, row.w, .07, .06);
}
function roofBarrel(row, zBack, zFront, eave, rise) {
  const n = 16, t = .15, half = row.w / 2;
  const pt = i => {
    const x = -half + row.w * i / n;
    return [x, eave + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2))];
  };
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pt(i), [x1, y1] = pt(i + 1);
    const top = [[x0, y0, zBack], [x0, y0, zFront], [x1, y1, zFront], [x1, y1, zBack]];
    const bottom = top.map(([x, y, z]) => [x, y - t, z]);
    face(M.roof, top, [0, 1, 0]); face(M.roof, bottom, [0, -1, 0]);
    face(M.roof, [top[0], top[3], bottom[3], bottom[0]], [0, 0, -1]);
    face(M.roof, [top[1], top[2], bottom[2], bottom[1]], [0, 0, 1]);
  }
  for (const z of [zBack, zFront]) {
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pt(i), [x1, y1] = pt(i + 1);
      face(M.roof, [[x0, y0, z], [x1, y1, z], [x1, y1 - t, z], [x0, y0 - t, z]], [0, 0, z === zFront ? 1 : -1]);
    }
  }
}
function barrelEndWall(row, z, eave, rise, thickness, normalZ) {
  const n = 16, half = row.w / 2;
  const yAt = x => eave + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)) - thickness;
  for (let i = 0; i < n; i++) {
    const x0 = -half + row.w * i / n, x1 = -half + row.w * (i + 1) / n;
    // The barrel roof is an enclosed auditorium shell. Fill the complete arched
    // end rather than drawing only a narrow rim beneath the roof.
    face(M.wall, [[x0, .17, z], [x0, yAt(x0), z], [x1, yAt(x1), z], [x1, .17, z]], [0, 0, normalZ]);
  }
}
function sign(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing);
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (cell + p.uvs[i]) / 4;
  return p;
}
function frontWindow(x, y, z, w, h, m) {
  B(M.trim, x, y, z + .034, w + .14, h + .14, .075);
  B(M.glass, x, y, z + .082, w, h, .018);
  B(M.post, x - w / 2 - .015, y, z + .102, .045, h + .02, .035);
  B(M.post, x + w / 2 + .015, y, z + .102, .045, h + .02, .035);
  B(M.post, x, y - h / 2 - .015, z + .102, w + .08, .045, .035);
  B(M.post, x, y + h / 2 + .015, z + .102, w + .08, .045, .035);
  B(M.post, x, y, z + .114, .035, h, .03);
  B(M.post, x, y + .04, z + .114, w, .03, .03);
  B(M.trim, x, y - h / 2 - .11, z + .13, w + .24, .08, .22);
  // A shallow interior curtain edge and sill planter sit just behind the clean pane.
  B(M.accent, x - w * .39, y, z + .069, w * .10, h * .82, .009);
  B(M.accent, x + w * .39, y, z + .069, w * .10, h * .82, .009);
  B(m, x, y - h * .32, z + .068, w * .36, .035, .01);
}
function sideWindow(x, y, z, w, h, outward) {
  // x is the outside plane of the notched wall; separate rails leave a clean
  // inset for the flat green pane, while every part stays inside the bounds.
  const frameX = x - outward * .02;
  B(M.trim, frameX, y, z - w / 2 - .035, .04, h + .12, .055);
  B(M.trim, frameX, y, z + w / 2 + .035, .04, h + .12, .055);
  B(M.trim, frameX, y - h / 2 - .035, z, .04, .055, w + .12);
  B(M.trim, frameX, y + h / 2 + .035, z, .04, .055, w + .12);
  B(M.glass, x - outward * .002, y, z, .003, h, w);
  B(M.post, x - outward * .003, y, z, .006, h, .035);
  B(M.trim, x - outward * .04, y - h / 2 - .07, z, .08, .06, w + .20);
  B(M.accent, x - outward * .005, y, z - w * .37, .002, h * .8, w * .11);
}
function plant(x, z, ground = 0) {
  cylinder(M.accent, x, ground + .13, z, .15, .26, { seg: 8, res: 2 });
  cylinder(M.trim, x, ground + .267, z, .155, .025, { seg: 8, res: 2 });
  cylinder(M.leaf, x, ground + .48, z, .022, .42, { seg: 8, res: 2 });
  for (let i = 0; i < 4; i++) {
    const y = ground + .40 + (i % 2) * .13;
    const leaf = box(i % 2 ? M.canopy : M.leaf, x + (i % 2 ? .07 : -.04), y, z, .23, .045, .11);
    transform(leaf, { rotZ: i % 2 ? -28 : 28, about: [x + (i % 2 ? .07 : -.04), y, z] });
  }
}
function numberPlate(x, y, z, side = false) {
  if (!side) {
    B(M.trim, x, y, z, .43, .25, .045);
    B(M.dark, x, y, z + .027, .35, .17, .012);
    for (const dx of [-.11, 0, .11]) B(M.brass, x + dx, y, z + .037, .018, .10, .006);
  } else {
    B(M.trim, x, y, z, .045, .24, .4);
    B(M.dark, x + .027, y, z, .012, .16, .32);
    for (const dz of [-.1, 0, .1]) B(M.brass, x + .037, y, z + dz, .006, .09, .016);
  }
}
function porch(row, cfg, kind, isB, zWall, dHalf, cell) {
  const ex = row.entrance.x, ez = row.entrance.z;
  // The catalog has two entrance-block proportions. B widens and deepens the
  // same lobby, while the door remains at the recorded entrance point.
  // The source entrance block scales with the building width (about 0.436 w on A, 0.5775 w on B).
  const blockW = row.w * (isB ? .5775 : .436);
  const blockD = isB ? 1.50 : .95;
  const blockFront = ez - .20, blockBack = blockFront - blockD;
  const roofW = blockW + .40, roofBack = blockBack - .20, roofFront = blockFront + .20;
  const xL = ex - blockW / 2, xR = ex + blockW / 2;
  const parapetW = roofW + .10;

  // Solid projecting lobby body, its low roof, and the cream parapet rails
  // visible around the roof edge in the original.
  B(M.wall, ex, (0.18 + 2.28) / 2, (blockBack + blockFront) / 2, blockW, 2.10, blockD);
  B(M.stone, ex, .10, (blockBack + blockFront) / 2, blockW + .15, .20, blockD + .15);
  B(M.roof, ex, 2.345, (roofBack + roofFront) / 2, roofW, .13, roofFront - roofBack);
  const railH = .28, railY = 2.42, rail = .10;
  for (const x of [ex - parapetW / 2 + rail / 2, ex + parapetW / 2 - rail / 2]) B(M.trim, x, railY, (blockBack + blockFront) / 2, rail, railH, blockD + .40);
  for (const z of [roofBack - .05, roofFront + .05]) B(M.trim, ex, railY, z, parapetW, railH, rail);

  // A shallow green canopy projects from the lobby's front, with its own
  // cream edge. Its front edge stays inside the catalog entrance footprint.
  const canopyBack = blockFront - .05, canopyFront = dHalf, canopyW = blockW + .25;
  B(M.canopy, ex, 2.115, (canopyBack + canopyFront) / 2, canopyW, .15, canopyFront - canopyBack);
  B(M.trim, ex, 2.205, canopyFront - .055, canopyW + .06, .08, .11);

  // Two framed rehearsal windows and a dark, saturated double door sit on the
  // lobby face, with every pane offset in front of its frame.
  const frontZ = blockFront, windowY = 1.165;
  const windowW = blockW * .23;
  const windowOffset = blockW * .30;
  frontWindow(ex - windowOffset, windowY, frontZ, windowW, 1.10, M.accent);
  frontWindow(ex + windowOffset, windowY, frontZ, windowW, 1.10, M.accent);

  const doorW = .96, doorZ = ez - .095;
  B(M.trim, ex, 1.15, doorZ, 1.12, 2.18, .12);
  for (const s of [-1, 1]) {
    B(M.door, ex + s * .235, 1.12, doorZ + .07, .43, 1.96, .05);
    B(M.glass, ex + s * .235, 1.69, doorZ + .101, .28, .40, .016);
    B(M.brass, ex + s * .235, 1.08, doorZ + .112, .025, .44, .018);
    B(M.brass, ex + s * .335, 1.06, doorZ + .118, .025, .09, .023);
  }
  B(M.trim, ex, .17, frontZ + .03, 1.22, .12, .32);
  B(M.stone, ex, .08, ez + .25, 1.40, .16, .40);
  B(M.trim, ex, .17, ez + .25, 1.25, .035, .34);

  // Fascia-mounted Korean venue board sits slightly ahead of the canopy edge.
  const signZ = ez - .12, signW = Math.min(blockW - .45, 3.80);
  B(M.trim, ex, 2.695, signZ, signW + .12, .75, .10);
  sign(cell, ex, 2.695, signZ + .056, signW, .63);

  // Door lamp, showtimes plaque, number plate, program easel, recycling bin,
  // and planters make the lobby read as a lived-in neighbourhood venue.
  B(M.dark, ex - .63, 2.05, frontZ + .02, .19, .23, .10);
  B(M.brass, ex - .63, 2.05, frontZ + .078, .13, .15, .018);
  numberPlate(ex + blockW / 2 - .30, 1.99, frontZ + .02);
  B(M.trim, ex - blockW / 2 + .28, 1.52, frontZ + .045, .36, .48, .035);
  B(M.accent, ex - blockW / 2 + .28, 1.52, frontZ + .066, .28, .38, .012);
  B(M.trim, ex - blockW / 2 + .28, 1.52, frontZ + .078, .02, .25, .008);
  const boardX = isB ? xR + .55 : xL - .44;
  B(M.dark, boardX, .68, ez + .20, .48, .67, .08);
  B(M.trim, boardX, 1.04, ez + .20, .51, .07, .10);
  B(M.accent, boardX, .71, ez + .247, .36, .40, .018);
  for (const s of [-1, 1]) B(M.brass, boardX + s * .18, .30, ez + .27, .035, .48, .035);
  const binX = isB ? xR + 1.18 : xR + .44;
  B(M.accent, binX, .37, ez + .13, .34, .55, .34);
  B(M.trim, binX, .67, ez + .13, .36, .045, .36);
  B(M.dark, binX, .61, ez + .306, .19, .065, .018);
  plant(isB ? xR + 1.78 : xL - .98, ez + .10); plant(isB ? xR + 2.23 : xR + .98, ez + .10);
}
function mainShell(row, cfg, isB) {
  const W = row.w, D = row.d, e = row.entrance, zBack = -D / 2 + .12, zFront = e.z - .88;
  const wallTop = isB ? 3.98 : 3.53, midZ = (zBack + zFront) / 2, bodyDepth = zFront - zBack;
  // The close-fitting floor slab and three original perimeter walls leave the broad front porch open.
  B(M.stone, 0, .10, (zBack + zFront) / 2, W, .20, bodyDepth);
  B(M.wall, 0, (.17 + wallTop) / 2, zBack + .09, W, wallTop - .17, .18);
  const sideWindowZs = [midZ - 2.0, midZ, midZ + 2.0], openingHalf = .58, openingBottom = 1.84, openingTop = 2.96;
  for (const s of [-1, 1]) {
    const sideX = s * (W / 2 - .09);
    if (s < 0) {
      B(M.wall, sideX, (.17 + wallTop) / 2, midZ, .18, wallTop - .17, bodyDepth);
      continue;
    }
    // Leave three correctly sized apertures instead of burying flat window
    // inserts behind a continuous wall. Four jamb strips preserve the facade.
    B(M.wall, sideX, (.17 + openingBottom) / 2, midZ, .18, openingBottom - .17, bodyDepth);
    B(M.wall, sideX, (openingTop + wallTop) / 2, midZ, .18, wallTop - openingTop, bodyDepth);
    let cursor = zBack;
    for (const z of sideWindowZs) {
      const start = z - openingHalf, end = z + openingHalf;
      B(M.wall, sideX, (.17 + wallTop) / 2, (cursor + start) / 2, .18, wallTop - .17, start - cursor);
      cursor = end;
    }
    B(M.wall, sideX, (.17 + wallTop) / 2, (cursor + zFront) / 2, .18, wallTop - .17, zFront - cursor);
  }
  const gap = .57, xLeft = -W / 2, xRight = W / 2, ex = e.x;
  // The source has a continuous rear wall behind the projecting lobby. The
  // lobby covers its lower centre, leaving the upper wall and side returns
  // visible around the entrance landmark.
  B(M.wall, 0, (.17 + wallTop) / 2, zFront - .09, W, wallTop - .17, .18);
  // Continuous warm base course and inner pale reveal at the front opening.
  B(M.trim, 0, .28, zFront + .012, W - .08, .20, .055);
  B(M.accent, 0, .48, zBack + .20, W - .38, .045, .025);
  // Main roof has its original low gable profile; B changes only to the source barrel vault.
  const roofBack = zBack - .12, roofFront = zFront + .12, roofCenter = (roofBack + roofFront) / 2;
  if (isB) {
    roofBarrel(row, roofBack, roofFront, 3.98, 1.47);
    // The original vault has curved end walls rising from the same high side eaves.
    barrelEndWall(row, zFront + .005, 3.98, 1.47, .16, 1);
    barrelEndWall(row, zBack - .005, 3.98, 1.47, .16, -1);
  }
  else roofGable(row, cfg, roofBack, roofFront, roofCenter, 3.55, 4.28);
  // The source has a row of three high windows on the right flank and a plain rear wall.
  for (const z of sideWindowZs) sideWindow(W / 2, 2.40, z, .88, .68, 1);
  // Back and side corners retain the original solid silhouette, with attached drain leaders.
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - .075), z = zBack + .30;
    cylinder(M.trim, s * (W / 2 - .04), wallTop / 2, z + .035, .038, wallTop - .20, { seg: 8, res: 5 });
    B(M.trim, x, .42, z + .12, .12, .045, .15);
    B(M.trim, x, wallTop - .24, z + .12, .12, .045, .15);
  }
  // Side-mounted condenser, bracket and visible louvre face stay within the catalog footprint.
  B(M.trim, W / 2 - .16, .91, midZ + .58, .21, .48, .94);
  B(M.dark, W / 2 - .045, .91, midZ + .58, .018, .34, .73);
  for (let i = 0; i < 5; i++) B(M.trim, W / 2 - .03, .77 + i * .069, midZ + .58, .018, .018, .70);
  for (const z of [midZ + .24, midZ + .92]) B(M.brass, W / 2 - .13, .63, z, .18, .07, .08);
  B(M.trim, W / 2 - .09, .48, midZ + .58, .14, .12, 1.02);
  return { zBack, zFront, roofBack, roofFront, roofCenter, wallTop, midZ, bodyDepth };
}
function rooftop(row, cfg, isB, geom) {
  const W = row.w, H = row.h, towerW = isB ? 6.50 : 6.02, towerD = isB ? 3.05 : 3.10;
  const cx = -.06, cz = isB ? -2.49 : -2.385, bottom = isB ? 4.05 : 3.60, capH = .17, topBody = H - capH;
  // Keep the existing broad raised rectangular roof monitor and its cream parapet rim.
  B(M.tower, cx, (bottom + topBody) / 2, cz, towerW, topBody - bottom, towerD);
  // Four separate parapet rails leave the source's dark inset roof visible.
  const outerW = towerW + .20, outerD = towerD + .20, rail = .16;
  for (const s of [-1, 1]) {
    B(M.trim, cx, H - capH / 2, cz + s * (outerD / 2 - rail / 2), outerW, capH, rail);
    B(M.trim, cx + s * (outerW / 2 - rail / 2), H - capH / 2, cz, rail, capH, outerD - 2 * rail);
  }
  B(M.roof, cx, H - .085, cz, towerW - .08, .018, towerD - .08);
  const faceZ = cz + towerD / 2 + .012;
  // Three discreet vertical reliefs and a small venue medallion animate the original blank tower face.
  for (const x of [cx - 1.63, cx - 1.42, cx + 1.42, cx + 1.63]) B(M.accent, x, (bottom + topBody) / 2, faceZ, .035, topBody - bottom - .26, .025);
  B(M.trim, cx, bottom + .49, faceZ + .012, .54, .32, .04);
  B(M.canopy, cx, bottom + .49, faceZ + .039, .40, .20, .012);
  B(M.brass, cx, bottom + .49, faceZ + .049, .055, .16, .01);
  for (const x of [cx - .16, cx + .16]) B(M.brass, x, bottom + .49, faceZ + .049, .018, .16, .01);
  // Low wide extractors sit on the main roof alongside the monitor, never replacing its silhouette.
  for (const s of [-1, 1]) {
    const x = s * (W * (isB ? .405 : .405)), z = geom.roofFront - 1.03;
    const y = isB ? 3.98 + 1.47 * Math.sqrt(Math.max(0, 1 - (x / (W / 2)) ** 2)) : 3.55 + .73 * (1 - Math.abs(z - geom.roofCenter) / Math.max(geom.roofFront - geom.roofCenter, geom.roofCenter - geom.roofBack));
    B(M.trim, x, y + .13, z, .62, .24, .74);
    B(M.vent, x, y + .265, z, .70, .045, .80);
    for (let i = 0; i < 4; i++) B(M.dark, x, y + .292, z - .22 + i * .14, .42, .012, .025);
  }
}
function sideLife(row, cfg, isB, geom, cell) {
  const W = row.w, ex = row.entrance.x, ez = row.entrance.z;
  // A side-facing venue plaque and a wood-slat waiting bench are tucked beside the entrance.
  B(M.trim, W / 2 - .065, 1.53, geom.midZ + 2.44, .10, .61, 1.18);
  sign(cell, W / 2 - .005, 1.53, geom.midZ + 2.44, .49, .37, '+x');
  const bx = W / 2 - .78, bz = ez - .76;
  for (const z of [bz - .42, bz + .42]) for (const x of [bx - .26, bx + .26]) B(M.dark, x, .24, z, .045, .42, .045);
  for (const y of [.46, .51]) B(M.trim, bx, y, bz, .58, .045, .94);
  for (const z of [bz - .42, bz + .42]) B(M.dark, bx, .70, z, .045, .50, .045);
  B(M.trim, bx, .80, bz, .58, .075, .94);
  // A small welcome lantern under the side eave, fixed flush to the wall.
  B(M.dark, W / 2 - .10, 3.04, geom.midZ + 1.45, .16, .23, .22);
  B(M.brass, W / 2 - .025, 3.04, geom.midZ + 1.45, .025, .14, .13);
}

export async function makeTheatre(row, kind) {
  const isB = row.short.includes('-b-v1'), cfg = COLORS[kind]?.[isB ? 'B' : 'A'];
  if (!cfg) throw new Error(`Unknown L06 theatre kind: ${kind}`);
  const cell = kind === 'hall' ? (isB ? 1 : 0) : (isB ? 3 : 2);
  const materials = [
    { name: 'Flat warm theatre plaster', color: RGB(cfg.wall) }, { name: 'Cream architectural trim', color: RGB(cfg.trim) },
    { name: 'Original dark slate roof', color: [.1221, .1779, .2016, 1] }, { name: 'Roof monitor enamel', color: RGB(cfg.tower) },
    { name: 'Clean flat original green glazing', color: [.3467, .6240, .5583, 1] }, { name: 'Saturated entrance door', color: RGB(cfg.door).map((v, i) => i < 3 ? v * .55 : v) },
    { name: 'Portico and theatre fascia', color: RGB(cfg.canopy) }, { name: 'Painted frames and mullions', color: RGB(cfg.trim) },
    { name: 'Dark hardware and vent slots', color: RGB(P.charcoal) }, { name: 'Warm brass hardware', color: RGB(P.brass) },
    { name: 'Korean venue sign atlas', texture: 0 }, { name: 'Warm stone steps and sill', color: RGB(P.sand) },
    { name: 'Theatre accent enamel', color: RGB(cfg.accent) }, { name: 'Low rooftop ventilation metal', color: RGB(P.steel) },
    { name: 'Neighbourhood planting', color: RGB(P.sage) },
  ];
  const geom = mainShell(row, cfg, isB);
  porch(row, cfg, kind, isB, geom.zFront, row.d / 2, cell);
  rooftop(row, cfg, isB, geom);
  sideLife(row, cfg, isB, geom, cell);
  // The source render is bright and clear; the many attached lobby parts would
  // otherwise over-darken the pastel walls under the default bake.
  return { materials, textures: [await drawing(SIGN_ATLAS, 512, 256)], bake: { strength: 0.15 } };
}

export default makeTheatre;
export const makeAuditorium = row => makeTheatre(row, 'hall');
