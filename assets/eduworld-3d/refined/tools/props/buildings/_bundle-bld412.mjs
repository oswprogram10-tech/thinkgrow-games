import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const soft = { seg: 1, res: .18 };
const names = ['한랭 두현관집', '눈마을 설경주택', '설원 A프레임', '다락 꺾임지붕집'];
let atlas;

function addMats(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name: `bld412 ${name}`, color, ...extra }) - 1; };
  const walls = [
    [.96, .875, .70, 1], [.97, .885, .71, 1], [.94, .86, .68, 1], [.96, .88, .72, 1],
  ];
  add('wall', 'warm cream exterior plaster', walls[kind]);
  add('wall2', 'sun-warmed cream side bay', kind === 2 ? [.92, .82, .63, 1] : [.92, .84, .68, 1]);
  add('brick', 'warm red-brown entry brick', [.50, .21, .12, 1]);
  add('base', 'warm stone foundation', [.58, .51, .39, 1]);
  add('stone', 'pale entry stone', [.78, .70, .55, 1]);
  add('trim', 'ivory window and door trim', [.98, .94, .82, 1]);
  add('slate', 'deep blue charcoal slate', [.14, .205, .225, 1]);
  add('slate2', 'slate roof edge', [.10, .15, .17, 1]);
  add('glass', 'clear jade window glass', [.33, .67, .60, 1]);
  add('curtain', 'warm linen behind glass', [.84, .75, .58, 1]);
  add('door', 'saturated pine green doors', kind === 2 ? [.075, .245, .19, 1] : [.075, .22, .19, 1]);
  add('doorInset', 'door inset panels', [.12, .31, .25, 1]);
  add('wood', 'honey timber details', [.59, .36, .18, 1]);
  add('dark', 'charcoal fixtures', [.12, .15, .15, 1]);
  add('steel', 'painted steel fittings', [.35, .42, .40, 1]);
  add('pipe', 'deep green rainwater pipe', [.25, .34, .29, 1]);
  add('board', 'forest green house sign', [.16, .32, .25, 1]);
  add('brass', 'aged brass handles', [.70, .49, .19, 1]);
  add('lamp', 'warm porch lantern', [1, .73, .31, 1]);
  add('pot', 'terracotta planters', [.63, .29, .17, 1]);
  add('leaf', 'garden leaves', [.24, .47, .22, 1]);
  add('leaf2', 'fresh leaf tips', [.42, .63, .28, 1]);
  add('bin', 'blue green recycling bin', [.20, .39, .34, 1]);
  add('sign', 'Korean house sign atlas', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

async function signAtlas() {
  if (atlas) return atlas;
  const tones = ['#315a4a', '#365653', '#3a5948', '#4a5540'];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f3ead7"/>';
  for (let i = 0; i < 4; i++) {
    const y = i * 96;
    svg += `<rect x="5" y="${y + 5}" width="502" height="86" rx="9" fill="${tones[i]}" stroke="#e9d6a5" stroke-width="5"/>`;
    svg += `<text x="256" y="${y + 42}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff3d2">${names[i]}</text>`;
    svg += `<text x="256" y="${y + 72}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e7d5ae">눈 내리는 우리 동네</text>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<rect x="${x + 5}" y="393" width="118" height="112" rx="7" fill="#e8dfc8" stroke="#7b6949" stroke-width="4"/>`;
    svg += `<text x="${x + 64}" y="443" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#294c42">12-${i + 1}</text>`;
    svg += `<text x="${x + 64}" y="477" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#68593f">우리 집</text>`;
  }
  atlas = await drawing(svg + '</svg>', 512, 512);
  return atlas;
}

function face(material, points) {
  const P = [], N = [], U = [], I = [];
  const addSide = (verts, flip) => {
    const base = P.length / 3, a = verts[1].map((v, k) => v - verts[0][k]), b = verts[2].map((v, k) => v - verts[0][k]);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...cross) || 1, n = cross.map(v => (flip ? -v : v) / len);
    for (const p of verts) { P.push(...p); N.push(...n); U.push(p[0], p[1] + p[2]); }
    for (let i = 1; i < verts.length - 1; i++) I.push(base, base + (flip ? i + 1 : i), base + (flip ? i : i + 1));
  };
  addSide(points, false); addSide(points, true);
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function roofPanel(M, pts, thickness = .09) {
  const lower = pts.map(([x, y, z]) => [x, y - thickness, z]);
  face(M.slate, pts); face(M.slate, [...lower].reverse());
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    face(M.slate2, [pts[i], pts[j], lower[j], lower[i]]);
  }
}

function hipRoof(M, w, d, eave, peak, hip, cz = 0) {
  const x0 = -w / 2, x1 = w / 2, z0 = cz - d / 2, z1 = cz + d / 2, ridge0 = x0 + hip, ridge1 = x1 - hip, mid = cz;
  roofPanel(M, [[x0, eave, z1], [x1, eave, z1], [ridge1, peak, mid], [ridge0, peak, mid]]);
  roofPanel(M, [[x1, eave, z0], [x0, eave, z0], [ridge0, peak, mid], [ridge1, peak, mid]]);
  face(M.slate, [[x0, eave, z0], [x0, eave, z1], [ridge0, peak, mid]]);
  face(M.slate, [[x1, eave, z1], [x1, eave, z0], [ridge1, peak, mid]]);
  // Narrow fascia follows the four original eaves, without changing the roof envelope.
  box(M.slate2, 0, eave - .035, z1 - .026, w, .07, .052);
  box(M.slate2, 0, eave - .035, z0 + .026, w, .07, .052);
}

function region(p, u0, v0, u1, v1) {
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
function label(M, id, x, y, z, w, h, plate = false) {
  if (plate) return region(decal(M.sign, x, y, z, w, h, '+z'), id * .25 + .01, .775, id * .25 + .24, .985);
  return region(decal(M.sign, x, y, z, w, h, '+z'), .012, id * .1875 + .008, .988, id * .1875 + .178);
}

function local(x, y, z, angle, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function windowAt(M, x, y, z, w = .66, h = .78, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.curtain, 0, 0, .002, w - .12, h - .12, .014);
    box(M.glass, 0, 0, .022, w - .14, h - .14, .018);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .035), 0, .055, .07, h, .07);
    for (const s of [-1, 1]) box(M.trim, 0, s * (h / 2 - .035), .055, w - .10, .07, .07);
    box(M.trim, 0, 0, .071, .035, h - .11, .028);
    box(M.trim, 0, -.04, .073, w - .10, .035, .028);
    box(M.stone, 0, -h / 2 - .065, .04, w + .16, .10, .15);
    // Linen edges and a low sill inside make the flat glass read as a lived-in room.
    box(M.curtain, -w * .36, 0, .014, .075, h - .22, .012);
    box(M.curtain, w * .36, 0, .014, .075, h - .22, .012);
  });
}

function door(M, x, y0, z, width = .78, height = 1.78) {
  const cy = y0 + height / 2;
  box(M.trim, x, cy, z + .025, width + .15, height + .12, .075);
  box(M.door, x, cy, z + .074, width, height, .055);
  for (const s of [-1, 1]) box(M.doorInset, x + s * width * .23, cy, z + .109, width * .34, height * .72, .018);
  for (const yy of [cy - height * .30, cy + height * .30]) box(M.brass, x + width * .32, yy, z + .124, .026, .035, .018);
  box(M.brass, x + width * .34, cy, z + .128, .025, .16, .02);
}

function signAndPlate(M, id, x, y, z, w, plateX = x + .59) {
  box(M.board, x, y, z, w, .34, .07);
  label(M, id, x, y, z + .041, w - .07, .285);
  box(M.trim, plateX, y - .48, z + .02, .35, .23, .05);
  label(M, id, plateX, y - .48, z + .049, .31, .19, true);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .13 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.stone, x, .27 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  for (const [dx, dy, dz, mat] of [[-.07, .42, 0, M.leaf], [.06, .48, .025, M.leaf2], [0, .56, -.02, M.leaf]]) {
    const p = roundedBox(mat, x + dx * scale, dy * scale, z + dz * scale, .15 * scale, .22 * scale, .13 * scale, .025 * scale, soft);
    transform(p, { rotZ: dx < 0 ? -14 : 14, about: [x + dx * scale, dy * scale, z + dz * scale] });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .31, .22, z, .045, .40, .22);
    box(M.dark, x + s * .31, .48, z - .075, .035, .36, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .39, z - .07 + i * .07, .82, .05, .06);
  box(M.wood, x, .57, z - .075, .82, .055, .04);
  box(M.wood, x, .67, z - .075, .82, .055, .04);
}

function houseFront(M, row, id, faceZ, signY = 2.30, options = {}) {
  const e = row.entrance, dz = options.doorZ ?? faceZ + .025, bottom = options.doorY ?? .13;
  door(M, e.x, bottom, dz, options.doorW ?? .78, options.doorH ?? 1.78);
  // Short stone steps remain within the catalog footprint.
  for (let i = 0; i < 3; i++) box(M.stone, e.x, .045 + i * .065, Math.min(row.d / 2 - .10, e.z + .15 + i * .12), 1.02 - i * .08, .09, .20);
  const side = e.x < 0 ? 1 : -1;
  const sx = Math.max(-row.w / 2 + .78, Math.min(row.w / 2 - .78, e.x + side * .87));
  const signZ = dz + .055;
  signAndPlate(M, id, sx, signY, signZ, Math.min(1.42, row.w * .37), sx + side * .63);
  const lx = sx + side * .50;
  box(M.dark, lx, 1.94, dz + .13, .12, .18, .08);
  roundedBox(M.lamp, lx, 1.92, dz + .18, .065, .11, .035, .012, soft);
  plant(M, Math.max(-row.w / 2 + .25, Math.min(row.w / 2 - .25, e.x - side * 1.15)), row.d / 2 - .38, .78);
  const bx = Math.max(-row.w / 2 + .52, Math.min(row.w / 2 - .52, side < 0 ? -row.w / 2 + .5 : row.w / 2 - .5));
  box(M.bin, bx, .21, Math.min(row.d / 2 - .20, e.z + .26), .30, .42, .30);
  box(M.dark, bx, .435, Math.min(row.d / 2 - .20, e.z + .26), .32, .035, .32);
}

function baseAndWalls(M, w, d, front, back, wallTop, wallStart = .15, sideW = w) {
  const depth = front - back, cz = (front + back) / 2;
  box(M.base, 0, .08, cz, sideW + .12, .16, depth + .12);
  box(M.wall, 0, (wallStart + wallTop) / 2, cz, sideW, wallTop - wallStart, depth);
}

function utilityDetails(M, row, y = 1.95, side = 1) {
  const xwall = side * (row.w / 2 - .22), z = -.34;
  // Condenser sits against the side wall with a small fan grille and drain.
  box(M.steel, xwall + side * .025, y, z, .10, .42, .63);
  box(M.trim, xwall + side * .08, y + .16, z, .018, .025, .42);
  cylinder(M.dark, xwall + side * .085, y, z - .12, .12, .018, { axis: 'x', seg: 10, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.trim, xwall + side * .098, y + i * .045, z - .12, .018, .012, .22);
  const px = side * (row.w / 2 - .12);
  cylinder(M.pipe, px, y / 2, row.d / 2 - .40, .025, Math.max(.5, y), { seg: 8, res: 8 });
  for (const yy of [.30, y - .18]) box(M.dark, px, yy, row.d / 2 - .40, .06, .025, .07);
}

function chimney(M, x, z, y0, top, material = M.wood) {
  box(material, x, (y0 + top - .10) / 2, z, .30, top - y0 - .10, .32);
  box(M.trim, x, top - .04, z, .42, .08, .42);
  box(M.slate2, x, top - .09, z, .33, .025, .34);
}

function house001(M, row) {
  const front = .55, back = -2.06, top = 2.60;
  baseAndWalls(M, 3.55, 3.25, front, back, top, .15, 3.55);
  // The main roof ends just behind the projecting vestibule, leaving its own gable roof legible.
  // As in the original: a full-width gable (slate ends), ridge at z -0.6 and 3.548 high.
  hipRoof(M, row.w, 3.285, top + .04, 3.548, 0, -.60);
  // Enclosed double-entry vestibule: brick side walls, a true front opening, and its own front-to-back gable.
  const doorFace = Math.min(row.entrance.z, row.d / 2 - .30), backFace = .55, eave = 2.22, ridge = 2.91;
  for (const x of [-.67, .67]) box(M.brick, x, (eave + .15) / 2, (backFace + doorFace) / 2, .16, eave - .15, doorFace - backFace);
  for (const x of [-.585, .585]) box(M.brick, x, (eave + .15) / 2, doorFace, .33, eave - .15, .12);
  box(M.brick, 0, 2.075, doorFace, .84, .29, .12);
  face(M.brick, [[-.75, eave, doorFace - .06], [.75, eave, doorFace - .06], [0, ridge, doorFace - .06]]);
  face(M.brick, [[.75, eave, backFace + .06], [-.75, eave, backFace + .06], [0, ridge, backFace + .06]]);
  roofPanel(M, [[-.78, eave, backFace], [0, ridge, backFace], [0, ridge, doorFace], [-.78, eave, doorFace]]);
  roofPanel(M, [[0, ridge, backFace], [.78, eave, backFace], [.78, eave, doorFace], [0, ridge, doorFace]]);
  // Main windows and a side window, framed with clear jade panes.
  windowAt(M, -1.02, 1.55, front + .018, .72, .88);
  windowAt(M, 1.08, 1.52, front + .018, .76, .91);
  windowAt(M, 1.785, 1.52, -.18, .70, .82, 90);
  windowAt(M, -1.36, 1.53, -.44, .64, .78, -90);
  for (const x of [-1.08, 0, 1.08]) windowAt(M, x, 1.48, back - .015, .66, .78, 180);
  door(M, row.entrance.x, .13, doorFace - .02, .82, 1.80);
  door(M, row.entrance.x, .13, front - .025, .72, 1.72);
  // Korean fascia and number plate sit flush on the vestibule face above the outer door.
  box(M.board, 0, 2.075, doorFace + .08, 1.12, .22, .07);
  label(M, 0, 0, 2.075, doorFace + .121, 1.05, .17);
  box(M.trim, .58, 1.63, doorFace + .08, .25, .16, .05);
  label(M, 0, .58, 1.63, doorFace + .111, .22, .13, true);
  for (let i = 0; i < 3; i++) {
    const stepZ = i === 2 ? row.d / 2 - .10 : row.entrance.z + .03 + i * .10;
    box(M.stone, 0, .045 + i * .065, stepZ, .98 - i * .07, .09, i === 2 ? .20 : .13);
  }
  const lx = -1.55;
  box(M.dark, lx, 2.02, front + .10, .12, .18, .08);
  roundedBox(M.lamp, lx, 2.00, front + .15, .065, .11, .035, .012, soft);
  chimney(M, -.95, -1.20, 2.82, row.h, M.brick);
  utilityDetails(M, row, 1.78, 1);
  plant(M, 1.42, row.d / 2 - .38, .78);
  box(M.bin, -1.57, .21, row.d / 2 - .27, .30, .42, .30);
  box(M.dark, -1.57, .435, row.d / 2 - .27, .32, .035, .32);
  bench(M, -1.16, row.d / 2 - .40);
}

function roofLineY(row, eaveY, peakY, z) {
  return eaveY + (peakY - eaveY) * (1 - Math.abs(z) / (row.d / 2));
}

function shedDormer(M, row, { x, width, outerZ, innerZ, outerTop, innerTop, rearFacing = false }) {
  const eaveY = 3.08, peakY = row.h;
  const outerBottom = roofLineY(row, eaveY, peakY, outerZ);
  const innerBottom = roofLineY(row, eaveY, peakY, innerZ);
  const x0 = x - width / 2, x1 = x + width / 2;
  face(M.wall2, [[x0, outerBottom, outerZ], [x1, outerBottom, outerZ], [x1, outerTop, outerZ], [x0, outerTop, outerZ]]);
  for (const side of [x0, x1]) face(M.wall, [[side, outerBottom, outerZ], [side, innerBottom, innerZ], [side, innerTop, innerZ], [side, outerTop, outerZ]]);
  roofPanel(M, [[x0 - .06, outerTop, outerZ], [x1 + .06, outerTop, outerZ], [x1 + .06, innerTop, innerZ], [x0 - .06, innerTop, innerZ]], .07);
  const centerY = (outerBottom + outerTop) / 2;
  windowAt(M, x, centerY, outerZ + (rearFacing ? -.008 : .008), width * .60, Math.min(.56, outerTop - outerBottom - .18), rearFacing ? 180 : 0);
}

function house002(M, row) {
  const front = 1.53, back = -1.66, top = 3.05;
  baseAndWalls(M, 3.78, 3.19, front, back, top, .16, 3.78);
  hipRoof(M, row.w, row.d, top + .03, row.h, .73, 0);
  // A broad shed dormer grows from the right half of the front slope, below the roof ridge.
  shedDormer(M, row, { x: .72, width: 1.30, outerZ: 1.47, innerZ: .57, outerTop: 4.25, innerTop: 4.52 });
  // Two small rear-slope dormer windows sit to the left of the back ridge.
  shedDormer(M, row, { x: -1.28, width: .42, outerZ: -1.48, innerZ: -.98, outerTop: 4.08, innerTop: 4.24, rearFacing: true });
  shedDormer(M, row, { x: -.38, width: .42, outerZ: -1.48, innerZ: -.98, outerTop: 4.08, innerTop: 4.24, rearFacing: true });
  // Two storey window rhythm retained below the steep snow-country roof.
  for (const x of [-1.29, 1.28]) windowAt(M, x, 1.10, front + .018, .68, .78);
  for (const x of [-1.26, 1.26]) windowAt(M, x, 2.36, front + .018, .68, .78);
  windowAt(M, -1.91, 1.15, -.18, .68, .78, -90);
  windowAt(M, 1.91, 1.18, -.25, .68, .78, 90);
  windowAt(M, 0, 1.18, back - .015, .67, .78, 180);
  windowAt(M, -.98, 1.17, back - .015, .65, .76, 180);
  windowAt(M, .98, 1.17, back - .015, .65, .76, 180);
  houseFront(M, row, 1, front + .025, 2.91, { doorZ: front + .035, doorW: .82, doorH: 1.84 });
  utilityDetails(M, row, 2.0, 1);
  // A small sheltered timber bench beside the front step.
  bench(M, -1.20, row.d / 2 - .40);
}

function house003(M, row) {
  const eave = .14, peak = row.h, x0 = -row.w / 2, x1 = row.w / 2, z0 = -row.d / 2, z1 = row.d / 2;
  // A-frame: both clean slate slopes and the original cream front/back gable ends.
  roofPanel(M, [[x0, eave, z0], [0, peak, z0], [0, peak, z1], [x0, eave, z1]], .105);
  roofPanel(M, [[0, peak, z0], [x1, eave, z0], [x1, eave, z1], [0, peak, z1]], .105);
  face(M.wall, [[x0, eave, z1 - .12], [x1, eave, z1 - .12], [0, peak - .06, z1 - .12]]);
  face(M.slate, [[x1, eave, z0 + .12], [x0, eave, z0 + .12], [0, peak - .06, z0 + .12]]);
  // The original rear gable is slate, with two simple light horizontal vents low in the end.
  for (const x of [-.88, .88]) box(M.trim, x, .92, z0 + .082, .52, .055, .045);
  // Low inner walls and a raised side window bay are visible under the steep roof.
  box(M.base, 0, .08, 0, 2.72, .16, row.d - .34);
  box(M.wall2, 0, 1.24, 0, 2.60, 2.16, row.d - .40);
  box(M.wall, 1.56, 1.40, .02, .56, 1.70, 2.70);
  box(M.trim, 1.87, 2.28, .02, .10, .08, 2.76);
  // Twin front gable windows echo the tall, narrow original window above the door.
  windowAt(M, 0, 2.70, z1 - .19, .76, .88);
  windowAt(M, 1.84, 1.28, -.61, .58, .72, 90);
  windowAt(M, 1.84, 1.28, .70, .58, .72, 90);
  windowAt(M, -1.31, 1.25, -.52, .56, .70, -90);
  door(M, row.entrance.x, .13, row.entrance.z - .19, .82, 1.83);
  for (let i = 0; i < 3; i++) box(M.stone, 0, .045 + i * .065, Math.min(row.d / 2 - .10, row.entrance.z + .13 + i * .12), 1.02 - i * .08, .09, .20);
  // Sign and number plate on the gable wall, offset forward from the solid gable face.
  const boardZ = z1 - .095;
  box(M.board, 0, 2.08, boardZ + .02, 1.40, .22, .07);
  label(M, 2, 0, 2.08, boardZ + .061, 1.33, .17);
  box(M.trim, .84, 1.67, boardZ + .02, .25, .16, .05);
  label(M, 2, .84, 1.67, boardZ + .051, .22, .13, true);
  box(M.dark, .65, 1.94, z1 - .06, .12, .18, .07);
  roundedBox(M.lamp, .65, 1.92, z1 - .055, .065, .11, .035, .012, soft);
  plant(M, -1.50, row.d / 2 - .35, .72);
  chimney(M, -.73, -.73, 2.30, 3.48);
  utilityDetails(M, row, 1.75, 1);
  bench(M, -1.18, row.d / 2 - .39);
}

function house004(M, row) {
  const front = 1.70, back = -1.70, eave = 2.47, z0 = -row.d / 2, z1 = row.d / 2;
  box(M.base, 0, .08, 0, 3.95, .16, 3.52);
  box(M.wall, 0, (eave + .15) / 2, 0, 3.84, eave - .15, 3.40);
  // Kinked attic roof profile: steep upper shoulder and shallower lower skirt, carried to both gable ends.
  const profile = [
    [-row.w / 2, eave], [-1.27, 3.14], [-.54, row.h], [.54, row.h - .08], [1.29, 3.15], [row.w / 2, eave],
  ];
  for (let i = 0; i < profile.length - 1; i++) {
    const [xa, ya] = profile[i], [xb, yb] = profile[i + 1];
    roofPanel(M, [[xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1]], .095);
  }
  // Cream infill under each bent end profile keeps the attic face solid.
  face(M.wall, profile.map(([x, y]) => [x, y, z1 - .13]));
  face(M.wall, [...profile].reverse().map(([x, y]) => [x, y, z0 + .13]));
  // A shallow entry hood and a broad door remain under the main roof line.
  const doorZ = row.entrance.z - .045;
  door(M, 0, .13, doorZ, .82, 1.82);
  for (let i = 0; i < 3; i++) box(M.stone, 0, .045 + i * .065, Math.min(row.d / 2 - .10, row.entrance.z + .12 + i * .11), 1.04 - i * .08, .09, .20);
  box(M.slate, 0, 2.17, doorZ + .10, 1.18, .10, .22);
  for (const x of [-1.30, 1.30]) windowAt(M, x, 1.34, front + .016, .70, .80);
  windowAt(M, 1.94, 1.33, -.48, .66, .78, 90);
  windowAt(M, 1.94, 1.33, .70, .66, .78, 90);
  windowAt(M, -1.94, 1.30, -.40, .62, .74, -90);
  for (const x of [-.98, 0, .98]) windowAt(M, x, 1.32, back - .015, .64, .76, 180);
  windowAt(M, .98, 1.32, back - .015, .64, .76, 180);
  houseFront(M, row, 3, doorZ, 2.32, { doorZ: doorZ + .02, doorW: .82, doorH: 1.82 });
  chimney(M, .90, -.72, 2.76, 3.43);
  utilityDetails(M, row, 1.82, 1);
  bench(M, -1.22, row.d / 2 - .40);
}

export async function make001(row) { const { materials, M } = addMats(0); const textures = [await signAtlas()]; house001(M, row); return { materials, textures, bake: { strength: .15 } }; }
export async function make002(row) { const { materials, M } = addMats(1); const textures = [await signAtlas()]; house002(M, row); return { materials, textures, bake: { strength: .15 } }; }
export async function make003(row) { const { materials, M } = addMats(2); const textures = [await signAtlas()]; house003(M, row); return { materials, textures, bake: { strength: .15 } }; }
export async function make004(row) { const { materials, M } = addMats(3); const textures = [await signAtlas()]; house004(M, row); return { materials, textures, bake: { strength: .15 } }; }
