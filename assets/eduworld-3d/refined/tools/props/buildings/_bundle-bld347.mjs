// Taxi garage and taxi service garage: a dimension-derived three-bay form.
// A keeps the shallow transverse gable; B keeps the curved canopy roof and
// the attached low side office seen in the source models.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const M = { wall: 0, roof: 1, trim: 2, floor: 3, frame: 4, glass: 5, sign: 6, accent: 7, wood: 8, metal: 9, leaf: 10, dark: 11, print: 12, officeRoof: 13 };
const rgba = c => [...c.map(v => v / 255), 1];
const solid = (name, color) => ({ name, color: rgba(color) });
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function bounds(points) {
  return {
    min: [0, 1, 2].map(k => Math.min(...points.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...points.filter((_, i) => i % 3 === k))),
  };
}

function face(material, points, normal, uv = null) {
  const positions = points.flat();
  const uvs = uv || [[0, 0], [1, 0], [1, 1], [0, 1]].flat();
  const n = normal || (() => {
    const a = points[1].map((v, i) => v - points[0][i]);
    const b = points[2].map((v, i) => v - points[0][i]);
    const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...q) || 1;
    return q.map(v => v / l);
  })();
  const normals = points.flatMap(() => n);
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const positions3 = positions;
  allParts().push({ material, positions: positions3, normals, uvs, indices, box: bounds(positions3) });
}

function triangle(material, points, normal) {
  face(material, points, normal, [[0, 0], [1, 0], [.5, 1]].flat());
}

function meshPart(material, positions, normals, uvs, indices) {
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function printDecal(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [tx, ty, tw, th] = tile;
  const a = tx / 256, b = ty / 256, c = (tx + tw) / 256, d = (ty + th) / 256;
  p.uvs = [a, d, c, d, c, b, a, b];
  return p;
}

async function signs(repair, bVariant, colors) {
  const title = repair ? '택시 정비고' : '택시 차고동';
  const sub = repair ? (bVariant ? '정비 접수 · 안전 점검' : '차량 정비 · 안전 점검') : (bVariant ? '택시 운행 관리실' : '마을 택시 차고');
  const ink = '#fff8e8', dark = '#203b48', panel = colors.signHex, accent = colors.accentHex;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f7f0dc"/>
    <rect x="4" y="4" width="248" height="120" rx="9" fill="${panel}"/>
    <rect x="9" y="9" width="238" height="110" rx="6" fill="none" stroke="#f7e9c5" stroke-width="4"/>
    <path d="M20 76h50l-7-22H31z" fill="${accent}" stroke="#fff6dc" stroke-width="3"/>
    <path d="M34 55l5-12h18l7 12" fill="none" stroke="#fff6dc" stroke-width="3"/>
    <circle cx="34" cy="78" r="6" fill="${dark}"/><circle cx="58" cy="78" r="6" fill="${dark}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">
      <text x="162" y="60" font-size="29" font-weight="bold">${title}</text>
      <text x="162" y="91" font-size="15">${sub}</text>
    </g>
    <rect x="4" y="132" width="120" height="54" rx="6" fill="${accent}"/>
    <text x="64" y="166" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="${dark}">영업중</text>
    <rect x="132" y="132" width="120" height="54" rx="6" fill="#f3df9b"/>
    <text x="192" y="166" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${dark}">안전 운전</text>
    <rect x="4" y="194" width="76" height="54" rx="6" fill="#294957"/>
    <text x="42" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff8e8">12-3</text>
    <rect x="88" y="194" width="164" height="54" rx="6" fill="#eee5cc"/>
    <text x="170" y="218" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#294957">${repair ? '정비 · 검사' : '운행 · 배차'}</text>
    <text x="170" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#294957">서울 02-347</text>
  </svg>`, 256, 256);
}

function frontWindow(x, y, z, w, h, colors, opts = {}) {
  const t = opts.frame ?? .07;
  const depth = opts.depth ?? .11;
  const mat = opts.frameMat ?? M.trim;
  // Dark reveal is behind a separate clean pane; the pane sits forward by 6 mm.
  box(M.dark, x, y, z, w + t * 2, h + t * 2, depth * .42);
  box(M.glass, x, y, z + depth * .26 + .006, w, h, .018);
  for (const dx of [-1, 1]) box(mat, x + dx * (w / 2 + t / 2), y, z + depth * .30, t, h + t, depth * .62);
  for (const dy of [-1, 1]) box(mat, x, y + dy * (h / 2 + t / 2), z + depth * .30, w + t * 2, t, depth * .62);
  box(mat, x, y, z + depth * .34, .035, h, .025);
  if (opts.sill !== false) box(M.trim, x, y - h / 2 - .075, z + depth * .43, w + .16, .075, .23);
}

function sideWindow(x, y, z, w, h, positiveX, frameMat = M.trim) {
  const depth = .10;
  box(M.dark, x, y, z, depth * .46, h + .14, w + .14);
  box(M.glass, x + (positiveX ? 1 : -1) * (depth * .24 + .006), y, z, .018, h, w);
  for (const dz of [-1, 1]) box(frameMat, x + (positiveX ? 1 : -1) * depth * .30, y, z + dz * (w / 2 + .035), depth * .65, h + .07, .07);
  for (const dy of [-1, 1]) box(frameMat, x + (positiveX ? 1 : -1) * depth * .30, y + dy * (h / 2 + .035), z, depth * .65, .07, w + .07);
  box(frameMat, x + (positiveX ? 1 : -1) * depth * .32, y, z, depth * .68, h, .035);
  box(M.trim, x + (positiveX ? 1 : -1) * .025, y - h / 2 - .07, z, .10, .07, w + .16);
}

function door(row, colors, zFace, office = false) {
  const ex = row.entrance.x, ez = row.entrance.z;
  const faceZ = clamp(ez, -row.d / 2 + .08, row.d / 2);
  const w = office ? .90 : .82, h = 2.03, frame = .10;
  // A discreet infill around the staff door; all garage bays remain completely open.
  if (!office) box(M.wall, ex, 1.32, zFace - .075, 1.18, 2.64, .15);
  // The outward door plane is the catalog entrance point; all thickness is inward.
  box(M.trim, ex, 1.22, faceZ - .055, w + frame * 2, h + frame, .11);
  box(M.dark, ex, 1.20, faceZ - .0175, w, h, .035);
  box(M.accent, ex, 1.19, faceZ - .0175, w - .065, h - .055, .025);
  box(M.trim, ex, 1.19, faceZ - .009, .065, h - .12, .018);
  box(M.glass, ex, 1.54, faceZ - .009, w - .22, .58, .018);
  box(M.trim, ex, 1.54, faceZ - .013, w - .18, .045, .026);
  box(M.metal, ex, 1.14, faceZ - .0125, .065, .045, .025);
  box(M.metal, ex + w * .30, 1.13, faceZ - .03, .04, .07, .06);
  box(M.trim, ex, 2.28, faceZ - .075, w + .20, .10, .15);
  // Two compact entrance steps end exactly on the building floor / footprint.
  const stepZ = Math.min(row.d / 2 - .11, faceZ - .12);
  box(M.floor, ex, .06, stepZ, 1.12, .12, .20);
  box(M.trim, ex, .145, stepZ - .045, 1.05, .05, .10);
  box(M.accent, ex + .39, 2.43, faceZ - .03, .06, .10, .025);
  box(M.metal, ex + .39, 2.43, faceZ - .018, .025, .04, .012);
}

function garageA(row, repair, colors) {
  const W = row.w, D = row.d, H = row.h, e = Math.min(3.36, H - .78), slab = .13;
  const halfW = W / 2, halfD = D / 2;
  const signZ = halfD - .095;

  // The footprint slab is the actual garage floor, not an exterior plaza.
  box(M.floor, 0, .055, 0, W, .11, D);
  box(M.wall, -halfW + .075, e / 2, 0, .15, e, D - .20);
  box(M.wall, halfW - .075, e / 2, 0, .15, e, D - .20);
  box(M.wall, 0, e / 2, -halfD + .075, W - .25, e, .15);
  // Gable end wedges retain the original low ridge and leave the front bays open.
  for (const s of [-1, 1]) {
    const x = s * (halfW - .08);
    triangle(M.wall, [[x, e, -halfD], [x, e, halfD], [x, H, 0]], [s, 0, 0]);
  }

  // Two smooth dark-slate roof planes, with a real thin underside and flush edge trim.
  for (const s of [-1, 1]) {
    const z = s * halfD;
    face(M.roof, [[-halfW, H, 0], [-halfW, e, z], [halfW, e, z], [halfW, H, 0]], [0, .92, s * .39]);
    face(M.roof, [[-halfW, H - slab, 0], [halfW, H - slab, 0], [halfW, e - slab, z], [-halfW, e - slab, z]], [0, -.92, -s * .39]);
    box(M.trim, 0, e - .025, z * .985, W, .13, .07);
  }
  // A subtle ridge flashing stays the same height as the source roof.
  box(M.roof, 0, H - .035, 0, W, .07, .12);

  // The entrance is a staff door beside the three open garage bays.
  const frontZ = halfD - .12;
  door(row, colors, frontZ, false);

  const bayStart = -halfW + 1.08;
  const baysRight = halfW - .09;
  const bayWidth = (baysRight - bayStart) / 3;
  const posts = [bayStart, bayStart + bayWidth, bayStart + bayWidth * 2, baysRight];
  for (const x of posts) {
    box(M.trim, x, (e + .02) / 2, halfD - .11, .12, e - .02, .19);
    box(M.accent, x, .31, halfD - .108, .15, .16, .205);
    box(M.trim, x, e - .12, halfD - .12, .17, .19, .23);
  }
  box(M.trim, (bayStart + baysRight) / 2, e - .10, halfD - .11, baysRight - bayStart + .12, .17, .22);
  for (let i = 0; i < 3; i++) {
    const cx = bayStart + bayWidth * (i + .5);
    // Raised roller-shutter housings and guide tracks, without closing the cut-away.
    box(M.frame, cx, e - .30, halfD - .16, bayWidth - .25, .13, .21);
    for (const z of [-.14, .17]) box(M.metal, cx, e - .43, halfD - .30 + z, bayWidth - .34, .025, .025);
    for (const dx of [-1, 1]) box(M.metal, cx + dx * (bayWidth / 2 - .10), 1.65, halfD - .115, .035, 2.7, .035);
    // Original painted parking guides and a bay number near the header.
    for (const dx of [-bayWidth * .35, bayWidth * .35]) box(M.accent, cx + dx, .13, -.05, .035, .018, D - .40);
    box(M.trim, cx, .14, halfD - .43, bayWidth * .56, .018, .045);
    box(M.sign, cx - bayWidth * .32, e - .31, halfD - .045, .34, .31, .055);
    printDecal([4, 194, 76, 54], cx - bayWidth * .32, e - .31, halfD - .014, .30, .25);
    // Ceiling lights sit below the roof and cast into each open work bay.
    box(M.frame, cx, e - .39, -.15, .88, .055, .19);
    box(M.glass, cx, e - .42, -.15, .68, .018, .11);
    // Back-wall shelves and storage are visible from the street.
    box(M.wood, cx, .93, -halfD + .27, bayWidth * .62, .08, .36);
    box(M.wood, cx, 1.50, -halfD + .27, bayWidth * .62, .07, .36);
    for (const dx of [-bayWidth * .26, bayWidth * .26]) box(M.trim, cx + dx, 1.22, -halfD + .27, .045, .70, .32);
    for (let j = 0; j < 3; j++) box(j % 2 ? M.accent : M.sign, cx + (j - 1) * .24, 1.16, -halfD + .22, .19, .36, .26);
    if (repair) {
      // Compact mechanic's cabinet, tool board, and a pair of low lift arms.
      box(M.accent, cx + bayWidth * .31, .66, .28, .48, 1.05, .40);
      box(M.dark, cx + bayWidth * .31, 1.22, .49, .39, .065, .025);
      for (let j = 0; j < 3; j++) box(M.metal, cx + bayWidth * .31, .40 + j * .23, .505, .31, .025, .024);
      box(M.wood, cx - bayWidth * .30, 1.80, -.55, .72, .48, .045);
      for (let j = 0; j < 4; j++) box(M.metal, cx - bayWidth * .42 + j * .16, 1.80, -.51, .035, .33, .025);
      for (const dx of [-.62, .62]) {
        box(M.dark, cx + dx, .20, .65, .10, .27, .72);
        box(M.accent, cx + dx, .36, .68, .16, .08, .78);
      }
      cylinder(M.dark, cx + bayWidth * .30, .38, -.23, .24, .13, { seg: 10, res: 12 });
      cylinder(M.metal, cx + bayWidth * .30, .38, -.23, .12, .14, { seg: 10, res: 12 });
    } else {
      // Taxi dispatch shelf and stacked tyres, kept low and behind the open bay.
      box(M.wood, cx + bayWidth * .30, .74, .36, .58, 1.20, .49);
      box(M.sign, cx + bayWidth * .30, 1.38, .61, .52, .045, .025);
      for (let j = 0; j < 3; j++) {
        cylinder(M.dark, cx - bayWidth * .28, .24 + j * .18, -.52, .30, .13, { axis: 'y', seg: 12, res: 12 });
        cylinder(M.metal, cx - bayWidth * .28, .24 + j * .18, -.52, .13, .14, { axis: 'y', seg: 10, res: 12 });
      }
    }
  }

  // Standing Korean fascia board with a small separate printed face.
  const signW = Math.min(2.95, W * .48), signY = Math.min(H - .34, e + .36);
  box(M.sign, 0, signY, signZ, signW, .53, .08);
  printDecal([0, 0, 256, 124], 0, signY, signZ + .043, signW - .06, .47);
  for (const x of [-signW * .31, signW * .31]) box(M.metal, x, signY - .37, signZ, .045, .26, .055);
  // Gutters, drainpipes, a low roof vent, and the wall-mounted AC remain inside the catalog outline.
  for (const x of [-halfW + .21, halfW - .21]) {
    cylinder(M.trim, x, e / 2, -halfD + .17, .035, e - .12, { seg: 8, res: 12 });
    box(M.trim, x, e - .05, -halfD + .17, .11, .07, .26);
  }
  const ventY = H - (H - e) * (.82 / halfD);
  box(M.dark, -halfW * .32, ventY + .07, -.82, .42, .12, .38);
  box(M.metal, -halfW * .32, ventY + .14, -.82, .30, .035, .25);
  const acX = halfW - .22;
  box(M.trim, acX, 1.44, -.88, .35, .68, .62);
  box(M.dark, acX, 1.44, -.55, .27, .48, .025);
  cylinder(M.metal, acX, 1.44, -.532, .16, .022, { axis: 'z', seg: 10, res: 12 });
  for (let i = 0; i < 4; i++) box(M.metal, acX, 1.18 + i * .13, -.516, .23, .018, .018);

  // Taxi / service-specific street life: number plate, lamp, planter and recycling bin.
  box(M.sign, -halfW + .40, .82, frontZ + .01, .24, .31, .055);
  printDecal([88, 194, 164, 54], -halfW + .40, .82, frontZ + .042, .21, .27);
  box(M.sign, row.entrance.x + .72, 2.45, frontZ + .01, .12, .28, .10);
  box(M.accent, row.entrance.x + .72, 2.45, frontZ + .065, .09, .13, .035);
  box(M.trim, row.entrance.x + .72, 2.27, frontZ + .055, .08, .07, .08);
  cylinder(M.accent, halfW - .42, .21, halfD - .28, .16, .34, { seg: 9, res: 12 });
  cylinder(M.dark, halfW - .42, .385, halfD - .28, .17, .045, { seg: 9, res: 12 });
  for (const [dx, mat] of [[-.07, M.leaf], [0, M.accent], [.07, M.leaf]]) box(mat, halfW - .42 + dx, .55 + (dx === 0 ? .08 : 0), halfD - .28, .08, .34, .075);
  for (const x of [halfW - .88, halfW - .48]) {
    box(M.trim, x, .33, halfD - .25, .32, .58, .36);
    box(M.dark, x, .64, halfD - .25, .34, .07, .38);
    box(M.accent, x, .39, halfD - .44, .16, .12, .018);
  }

  return { e, signZ };
}

function curvedRoof(row, left, right, eave) {
  const H = row.h, D = row.d, halfD = D / 2, n = 48, thickness = .14;
  const center = (left + right) / 2, radius = (right - left) / 2, rise = H - eave;
  const yAt = x => eave + rise * (1 - ((x - center) / radius) ** 2);
  const topP = [], topN = [], bottomP = [], bottomN = [], uvs = [], indicesTop = [], indicesBottom = [];
  for (let i = 0; i <= n; i++) {
    const x = left + (right - left) * i / n, y = yAt(x), slope = -2 * rise * (x - center) / (radius * radius);
    const l = Math.hypot(slope, 1), normal = [-slope / l, 1 / l, 0];
    topP.push(x, y, -halfD, x, y, halfD);
    bottomP.push(x, y - thickness, -halfD, x, y - thickness, halfD);
    topN.push(...normal, ...normal);
    bottomN.push(-normal[0], -normal[1], 0, -normal[0], -normal[1], 0);
    uvs.push(i / n, 0, i / n, 1);
    if (i < n) {
      const a = i * 2, b = a + 1, c = a + 3, d = a + 2;
      indicesTop.push(a, b, c, a, c, d);
      indicesBottom.push(a, d, c, a, c, b);
    }
  }
  meshPart(M.roof, topP, topN, uvs.slice(), indicesTop);
  meshPart(M.roof, bottomP, bottomN, uvs.slice(), indicesBottom);
  return { yAt, eave, left, right, center, radius };
}

function garageB(row, repair, colors) {
  const W = row.w, D = row.d, H = row.h, halfW = W / 2, halfD = D / 2;
  const mainW = W * .735, left = -halfW, right = left + mainW, e = 3.24;
  const arch = curvedRoof(row, left, right, e);
  const frontZ = halfD - .16, officeFront = Math.min(row.entrance.z, halfD - .44), officeBack = -halfD + .18;

  box(M.floor, 0, .055, 0, W, .11, D);
  box(M.wall, left + .075, e / 2, 0, .15, e, D - .20);
  box(M.wall, right - .075, e / 2, 0, .15, e, D - .20);
  box(M.wall, (left + right) / 2, e / 2, -halfD + .075, mainW - .22, e, .15);
  // Broad curved fascia above the uninterrupted, walk-in garage opening.
  const strips = 20;
  for (let i = 0; i < strips; i++) {
    const x1 = left + mainW * i / strips, x2 = left + mainW * (i + 1) / strips;
    const y1 = arch.yAt(x1), y2 = arch.yAt(x2), bottom = e + .09;
    face(M.wall, [[x1, bottom, frontZ], [x2, bottom, frontZ], [x2, y2 - .11, frontZ], [x1, y1 - .11, frontZ]], [0, 0, 1]);
    face(M.wall, [[x1, bottom, -halfD + .08], [x1, y1 - .11, -halfD + .08], [x2, y2 - .11, -halfD + .08], [x2, bottom, -halfD + .08]], [0, 0, -1]);
  }
  // The original's three front bays are separated only by slender support piers.
  const bayStart = left + .12, bayEnd = right - .12, bayW = (bayEnd - bayStart) / 3;
  for (let i = 0; i <= 3; i++) {
    const x = bayStart + bayW * i;
    box(M.trim, x, (e + .02) / 2, frontZ, .12, e - .02, .20);
    box(M.accent, x, .31, frontZ, .15, .16, .21);
    box(M.trim, x, e - .12, frontZ, .17, .19, .23);
  }
  box(M.trim, (bayStart + bayEnd) / 2, e - .10, frontZ, bayEnd - bayStart + .10, .16, .22);

  for (let i = 0; i < 3; i++) {
    const cx = bayStart + bayW * (i + .5);
    const headY = Math.min(e - .29, arch.yAt(cx) - .35);
    box(M.frame, cx, headY, frontZ - .05, bayW - .20, .13, .20);
    for (const dx of [-1, 1]) box(M.metal, cx + dx * (bayW / 2 - .10), 1.62, frontZ - .025, .035, 2.72, .04);
    for (const dx of [-bayW * .34, bayW * .34]) box(M.accent, cx + dx, .13, -.05, .035, .018, D - .38);
    box(M.trim, cx, .14, frontZ - .35, bayW * .54, .018, .045);
    box(M.sign, cx - bayW * .31, headY, frontZ + .015, .34, .29, .05);
    printDecal([4, 194, 76, 54], cx - bayW * .31, headY, frontZ + .043, .30, .23);
    box(M.frame, cx, e - .37, -.12, .82, .05, .18);
    box(M.glass, cx, e - .40, -.12, .64, .018, .10);
    box(M.wood, cx, .90, -halfD + .27, bayW * .60, .08, .35);
    box(M.wood, cx, 1.45, -halfD + .27, bayW * .60, .07, .35);
    for (let j = 0; j < 3; j++) box(j % 2 ? M.accent : M.sign, cx + (j - 1) * .23, 1.14, -halfD + .22, .18, .33, .26);
    if (repair) {
      box(M.accent, cx + bayW * .31, .65, .26, .46, 1.02, .38);
      box(M.dark, cx + bayW * .31, 1.20, .46, .38, .06, .025);
      for (let j = 0; j < 3; j++) box(M.metal, cx + bayW * .31, .39 + j * .22, .475, .30, .024, .02);
      box(M.wood, cx - bayW * .30, 1.75, -.58, .68, .43, .045);
      for (let j = 0; j < 4; j++) box(M.metal, cx - bayW * .40 + j * .15, 1.75, -.55, .03, .29, .022);
      for (const dx of [-.60, .60]) box(M.dark, cx + dx, .20, .63, .10, .26, .68);
      cylinder(M.dark, cx + bayW * .3, .37, -.22, .23, .12, { seg: 10, res: 12 });
      cylinder(M.metal, cx + bayW * .3, .37, -.22, .11, .13, { seg: 10, res: 12 });
    } else {
      box(M.wood, cx + bayW * .30, .72, .33, .55, 1.16, .46);
      for (let j = 0; j < 3; j++) {
        cylinder(M.dark, cx - bayW * .28, .23 + j * .17, -.50, .28, .12, { seg: 12, res: 12 });
        cylinder(M.metal, cx - bayW * .28, .23 + j * .17, -.50, .12, .13, { seg: 10, res: 12 });
      }
    }
  }

  // Attached low dispatch/service office occupies the right-hand B wing.
  const wingLeft = right - .03, wingRight = halfW - .075, wingW = wingRight - wingLeft;
  const wingDepth = officeFront - officeBack;
  const wingCx = (wingLeft + wingRight) / 2, wingCz = (officeFront + officeBack) / 2;
  const wingH = 2.57;
  box(M.wall, wingRight - .075, wingH / 2, wingCz, .15, wingH, wingDepth);
  box(M.wall, wingCx, wingH / 2, officeBack + .075, wingW, wingH, .15);
  box(M.wall, wingCx, wingH / 2, officeFront - .075, wingW, wingH, .15);
  box(M.wall, wingLeft + .06, wingH / 2, wingCz, .12, wingH, wingDepth);
  // Flat office roof with a narrow light parapet, distinct from the curved main roof.
  box(M.officeRoof, wingCx, wingH + .06, wingCz, wingW + .02, .12, wingDepth + .02);
  box(M.wall, wingCx, wingH + .14, officeBack + .06, wingW, .06, .09);
  box(M.wall, wingCx, wingH + .14, officeFront - .06, wingW, .06, .09);
  box(M.wall, wingRight - .07, wingH + .14, wingCz, .08, .06, wingDepth);

  door(row, colors, officeFront - .075, true);
  // Side office glazing and a lit dispatcher counter visible through the side window.
  const winZ = (officeBack + officeFront) / 2 - .10;
  sideWindow(wingRight - .02, 1.63, winZ, Math.min(1.36, wingDepth * .34), .87, true);
  sideWindow(wingRight - .02, 1.63, officeBack + wingDepth * .70, Math.min(.82, wingDepth * .25), .87, true);
  box(M.wood, wingCx + .06, .98, wingCz, wingW * .44, .10, .48);
  box(M.trim, wingCx + .06, 1.40, wingCz - .05, wingW * .30, .72, .055);
  box(M.sign, wingCx + .06, 1.55, wingCz - .012, wingW * .22, .30, .03);
  box(M.glass, wingCx + .06, 1.55, wingCz + .01, wingW * .20, .24, .014);
  for (const x of [wingCx - wingW * .22, wingCx + wingW * .30]) box(M.trim, x, 1.48, wingCz, .04, .82, .44);

  // A compact Korean fascia sign is mounted on the curved front band.
  const signY = H - .48, signW = Math.min(2.70, mainW * .48), signZ = halfD - .11;
  box(M.sign, (left + right) / 2, signY, signZ, signW, .53, .075);
  printDecal([0, 0, 256, 124], (left + right) / 2, signY, signZ + .04, signW - .06, .47);
  for (const x of [(left + right) / 2 - signW * .31, (left + right) / 2 + signW * .31]) box(M.metal, x, signY - .39, signZ, .045, .23, .06);

  // Utility details stay on the building: roof drain, side AC, office number and service lamp.
  for (const x of [left + .18, right - .18]) {
    cylinder(M.trim, x, e / 2, -halfD + .17, .035, e - .10, { seg: 8, res: 12 });
    box(M.trim, x, e - .05, -halfD + .17, .11, .07, .24);
  }
  const acX = wingRight + .035;
  box(M.trim, acX, 1.47, wingCz - .80, .07, .64, .58);
  box(M.dark, halfW - .012, 1.47, wingCz - .80, .018, .44, .43);
  cylinder(M.metal, halfW - .02, 1.47, wingCz - .80, .14, .018, { axis: 'x', seg: 10, res: 12 });
  for (let i = 0; i < 4; i++) box(M.metal, halfW - .02, 1.22 + i * .13, wingCz - .80, .018, .018, .22);
  box(M.sign, wingRight - .26, .81, officeBack + .24, .27, .31, .05);
  printDecal([88, 194, 164, 54], wingRight - .26, .81, officeBack + .27, .24, .27, '+x');
  box(M.trim, row.entrance.x - .67, 2.23, officeFront - .02, .13, .30, .12);
  box(M.accent, row.entrance.x - .67, 2.23, officeFront + .045, .10, .15, .035);
  box(M.trim, row.entrance.x - .67, 2.04, officeFront + .02, .10, .07, .09);
  // Office rubbish/recycling tubs and a planter remain within the B footprint.
  for (const [x, mat] of [[wingRight - .48, M.accent], [wingRight - .91, M.sign]]) {
    box(mat, x, .36, officeFront - .38, .32, .62, .38);
    box(M.dark, x, .69, officeFront - .38, .34, .06, .40);
    box(M.glass, x, .45, officeFront - .58, .16, .13, .018);
  }
  cylinder(M.accent, wingLeft + .25, .19, officeFront - .34, .15, .30, { seg: 9, res: 12 });
  cylinder(M.dark, wingLeft + .25, .35, officeFront - .34, .16, .04, { seg: 9, res: 12 });
  for (const dx of [-.06, .02, .09]) box(M.leaf, wingLeft + .25 + dx, .54 + (dx === .02 ? .08 : 0), officeFront - .34, .07, .34, .07);
}

export default async function make(row) {
  const bVariant = row.short.includes('-b-v1');
  const repair = row.short.includes('-07-');
  const taxi = !repair;
  const colors = taxi
    ? (bVariant
      ? { wall: [230, 222, 194], trim: [112, 151, 123], roof: [34, 49, 55], accent: [226, 160, 77], sign: [49, 91, 87], signHex: '#315b57', accentHex: '#e2a04d' }
      : { wall: [240, 230, 204], trim: [119, 173, 164], roof: [34, 50, 56], accent: [239, 198, 81], sign: [42, 103, 105], signHex: '#2a6769', accentHex: '#efc651' })
    : (bVariant
      ? { wall: [226, 221, 202], trim: [174, 113, 83], roof: [43, 61, 70], accent: [162, 191, 164], sign: [133, 73, 56], signHex: '#854938', accentHex: '#a2bfa4' }
      : { wall: [236, 228, 207], trim: [97, 133, 160], roof: [34, 50, 56], accent: [220, 145, 87], sign: [52, 83, 113], signHex: '#345371', accentHex: '#dc9157' });

  const materialPalette = [
    solid(taxi ? 'Warm pale taxi-garage plaster' : 'Warm cream service-garage plaster', colors.wall),
    solid('Smooth dark slate roofing', colors.roof),
    solid('Painted structural trim', colors.trim),
    solid('Warm concrete garage floor and steps', [190, 181, 158]),
    solid('Deep window and door reveals', [42, 58, 63]),
    solid('Flat clean blue-green glazing', [143, 190, 201]),
    solid('Korean fascia sign board', colors.sign),
    solid('Saturated safety and taxi accents', colors.accent),
    solid('Workshop oak shelves', WOODS.oak.base),
    solid('Matte galvanized hardware', [137, 151, 151]),
    solid('Planter foliage', [113, 151, 102]),
    solid('Rubber and dark details', [50, 57, 57]),
    { name: 'Printed Korean garage signs', texture: 0 },
    solid('Dark slate side-office roof', [50, 67, 73]),
  ];
  const textures = [await signs(repair, bVariant, { signHex: colors.signHex, accentHex: colors.accentHex })];
  if (bVariant) garageB(row, repair, colors);
  else garageA(row, repair, colors);
  return { materials: materialPalette, textures, bake: { strength: .15 } };
}
