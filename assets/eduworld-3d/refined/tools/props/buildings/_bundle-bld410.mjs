import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
let signArt;

function face(material, vertices, desired = [0, 1, 0]) {
  let p = vertices;
  const normalOf = (v) => {
    const a = v[1].map((n, i) => n - v[0][i]);
    const b = v[2].map((n, i) => n - v[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n) || 1;
    return n.map((x) => x / l);
  };
  let n = normalOf(p);
  if (n.reduce((sum, v, i) => sum + v * desired[i], 0) < 0) {
    p = [...p].reverse();
    n = normalOf(p);
  }
  const indices = [];
  for (let i = 1; i < p.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: p.flat(), normals: p.flatMap(() => n),
    uvs: p.flatMap((v) => [v[0], v[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...p.map((v) => v[k]))),
      max: [0, 1, 2].map((k) => Math.max(...p.map((v) => v[k]))) } });
}

function hipRoof(M, row, eave, zc = 0, depth = row.d, peak = row.h) {
  const w = row.w, d = depth, hw = w / 2, hd = d / 2, back = zc - hd, front = zc + hd;
  const l = [-hw, eave, front], r = [hw, eave, front], bl = [-hw, eave, back], br = [hw, eave, back];
  const rl = [-hw * .48, peak, zc], rr = [hw * .48, peak, zc];
  face(M.roof, [l, r, rr, rl]);
  face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, l, rl], [-1, 0, 0]);
  face(M.roof, [r, br, rr], [1, 0, 0]);
  for (const z of [front - .04, back + .04]) box(M.roofEdge, 0, eave - .045, z, w - .08, .09, .08);
  for (const x of [-hw + .04, hw - .04]) box(M.roofEdge, x, eave - .045, zc, .08, .09, d - .08);
}

function gableRoof(M, x, zc, w, d, eave, ridge, ridgeAxis = 'z') {
  const xl = x - w / 2, xr = x + w / 2, back = zc - d / 2, front = zc + d / 2;
  if (ridgeAxis === 'z') {
    face(M.awning, [[xl, eave, back], [xl, eave, front], [x, ridge, front], [x, ridge, back]]);
    face(M.awning, [[x, ridge, back], [x, ridge, front], [xr, eave, front], [xr, eave, back]]);
    face(M.awningEdge, [[xl, eave, back], [xl, eave - .045, back], [xl, eave - .045, front], [xl, eave, front], [x, ridge, front], [x, ridge, back]], [-1, 0, 0]);
    face(M.awningEdge, [[xr, eave, front], [xr, eave - .045, front], [xr, eave - .045, back], [xr, eave, back], [x, ridge, back], [x, ridge, front]], [1, 0, 0]);
    face(M.awningEdge, [[xl, eave, front], [xr, eave, front], [x, ridge, front]], [0, 0, 1]);
    face(M.awningEdge, [[xr, eave, back], [xl, eave, back], [x, ridge, back]], [0, 0, -1]);
  } else {
    face(M.awning, [[xl, eave, front], [xr, eave, front], [xr, ridge, zc], [xl, ridge, zc]]);
    face(M.awning, [[xr, eave, back], [xl, eave, back], [xl, ridge, zc], [xr, ridge, zc]]);
    face(M.awningEdge, [[xl, eave, back], [xl, eave, front], [x, ridge, zc]], [-1, 0, 0]);
    face(M.awningEdge, [[xr, eave, front], [xr, eave, back], [x, ridge, zc]], [1, 0, 0]);
  }
}

function frontLabel(M, x, y, z, w, h, band, mat = M.sign) {
  const p = decal(mat, x, y, z, w, h, '+z');
  const top = (band + 1) / 4, bottom = band / 4;
  p.uvs = [0, top, 1, top, 1, bottom, 0, bottom];
  return p;
}

function numberLabel(M, x, y, z, w, h, band) {
  const p = decal(M.sign, x, y, z, w, h, '+z');
  const top = (band + 1) / 4, bottom = band / 4;
  p.uvs = [.76, top, 1, top, 1, bottom, .76, bottom];
  return p;
}

async function art() {
  if (!signArt) signArt = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#315348"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1d0">
      <rect x="8" y="7" width="496" height="54" rx="7" fill="#496b4c" stroke="#efd6a1" stroke-width="3"/><text x="220" y="46" font-size="31">루버 바람집</text><text x="454" y="48" font-size="14">12-3</text>
      <rect x="8" y="71" width="496" height="54" rx="7" fill="#965d3c" stroke="#f0d3a0" stroke-width="3"/><text x="220" y="110" font-size="31">고상 통풍 주택</text><text x="454" y="112" font-size="14">12-3</text>
      <rect x="8" y="135" width="496" height="54" rx="7" fill="#39766f" stroke="#f0d3a0" stroke-width="3"/><text x="220" y="174" font-size="29">빗물 모으는 집</text><text x="454" y="176" font-size="14">12-3</text>
      <rect x="8" y="199" width="496" height="54" rx="7" fill="#a95d43" stroke="#f0d3a0" stroke-width="3"/><text x="220" y="238" font-size="29">십자 바람집</text><text x="454" y="240" font-size="14">12-3</text>
    </g></svg>`, 512, 256);
  return signArt;
}

function window(M, x, y, wall, w, h, side = '+z', display = 0) {
  let glass, frame, sill, content;
  if (side === '+z' || side === '-z') {
    const s = side === '+z' ? 1 : -1;
    glass = [x, y, wall + s * .035]; frame = [x, y, wall + s * .075];
    sill = [x, y - h / 2 - .045, wall + s * .045]; content = [x, y, wall + s * .015];
    box(M.glass, ...glass, w - .12, h - .13, .025);
    for (const dx of [-1, 1]) box(M.trim, x + dx * (w / 2 - .035), y, frame[2], .07, h, .075);
    for (const dy of [-1, 1]) box(M.trim, x, y + dy * (h / 2 - .035), frame[2], w, .07, .075);
    box(M.trim, x, y, frame[2] + s * .018, .035, h - .12, .035);
    box(M.trim, x, y, frame[2] + s * .019, w - .12, .035, .035);
    box(M.sill, sill[0], sill[1], sill[2], w + .16, .08, .11);
    // Curtain edges and a low interior shelf are visible behind the clean flat pane.
    for (const dx of [-1, 1]) box(M.curtain, x + dx * (w / 2 - .12), y, content[2], .07, h - .18, .018);
    box(M.wood, x, y - h * .25, content[2], w * .68, .045, .05);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * w * .2;
      box([M.mint, M.butter, M.clay][(i + display) % 3], px, y - h * .1, content[2] + s * .026, .13, .18, .09);
    }
  } else {
    const s = side === '+x' ? 1 : -1;
    glass = [wall + s * .035, y, x]; frame = [wall + s * .075, y, x];
    sill = [wall + s * .045, y - h / 2 - .045, x]; content = [wall + s * .015, y, x];
    box(M.glass, glass[0], glass[1], glass[2], .025, h - .13, w - .12);
    for (const dz of [-1, 1]) box(M.trim, frame[0], y, x + dz * (w / 2 - .035), .075, h, .07);
    for (const dy of [-1, 1]) box(M.trim, frame[0], y + dy * (h / 2 - .035), x, .075, .07, w);
    box(M.trim, frame[0] + s * .018, y, x, .035, h - .12, .035);
    box(M.trim, frame[0] + s * .019, y, x, .035, .035, w - .12);
    box(M.sill, sill[0], sill[1], sill[2], .11, .08, w + .16);
    for (const dz of [-1, 1]) box(M.curtain, content[0], y, x + dz * (w / 2 - .12), .018, h - .18, .07);
    box(M.wood, content[0], y - h * .25, x, .05, .045, w * .68);
    for (let i = 0; i < 3; i++) box([M.mint, M.butter, M.clay][(i + display) % 3], content[0] + s * .026,
      y - h * .1, x + (i - 1) * w * .2, .09, .18, .13);
  }
}

function door(M, row, wallZ, yFloor, faceZ = row.entrance.z, decorate = true) {
  const { x } = row.entrance, doorH = yFloor > .5 ? 1.60 : 1.72, width = .68, y = yFloor + doorH / 2;
  const z = Math.min(faceZ - .025, row.d / 2 - .125);
  box(M.doorFrame, x, y, z + .025, width + .17, doorH + .12, .10);
  box(M.door, x, y, z + .082, width, doorH, .05);
  box(M.doorInset, x - .16, y, z + .112, .25, doorH - .32, .018);
  box(M.doorInset, x + .16, y, z + .112, .25, doorH - .32, .018);
  box(M.brass, x + .235, y - .04, z + .105, .028, .16, .025);
  for (const dx of [-1, 1]) box(M.doorFrame, x + dx * (width / 2 + .08), y, z + .025, .07, doorH + .12, .10);
  box(M.doorFrame, x, y + doorH / 2 + .035, z + .025, width + .22, .07, .10);
  box(M.step, x, .07, Math.min(row.d / 2 - .24, z + .13), 1.06, .14, .32);
  box(M.step, x, .145, Math.min(row.d / 2 - .14, z + .13), .94, .035, .25);
  // Small supported canopy and a warm wall lantern preserve a clear, sheltered entrance.
  if (decorate) {
  const canopyZ = Math.min(row.d / 2 - .29, z + .035);
  box(M.awning, x, yFloor + doorH + .22, canopyZ, 1.42, .12, .58);
  box(M.awningEdge, x, yFloor + doorH + .145, canopyZ + .25, 1.42, .035, .035);
  for (const dx of [-.62, .62]) box(M.post, x + dx, yFloor + doorH + .11, canopyZ + .14, .045, .20, .045);
  const signZ = Math.min(row.d / 2 - .20, z + .14);
  box(M.signBoard, x, yFloor + doorH + .41, signZ, 1.65, .34, .07);
  frontLabel(M, x, yFloor + doorH + .41, signZ + .041, 1.56, .27, row.short.endsWith('005-v1') ? 0 : row.short.endsWith('006-v1') ? 1 : row.short.endsWith('007-v1') ? 2 : 3);
  }
  // On the raised house the lamp and number stay below the eave.
  const ly = yFloor > .5 ? yFloor + 1.50 : yFloor + 1.87, ny = yFloor > .5 ? yFloor + 1.30 : yFloor + 1.72;
  box(M.dark, x - .61, ly, z + .035, .15, .05, .09);
  box(M.lamp, x - .61, ly - .09, z + .08, .09, .13, .04);
  box(M.number, x + .58, ny, z + .046, .34, .20, .035);
  numberLabel(M, x + .58, ny, z + .066, .29, .15,
    row.short.endsWith('005-v1') ? 0 : row.short.endsWith('006-v1') ? 1 : row.short.endsWith('007-v1') ? 2 : 3);
  void wallZ;
}

function pipe(M, x, backZ, top, ground = .12) {
  cylinder(M.pipe, x, (top + ground) / 2, backZ, .035, top - ground, { seg: 8, res: 10 });
  for (let y = .45; y < top - .15; y += .8) box(M.dark, x, y, backZ, .09, .035, .08);
  box(M.pipe, x, ground, backZ + .055, .07, .07, .14);
}

function acUnit(M, x, y, z, side = '+x') {
  const s = side === '+x' ? 1 : -1;
  box(M.dark, x + s * .055, y - .27, z, .11, .045, .55);
  box(M.trim, x + s * .07, y, z, .14, .45, .64);
  box(M.dark, x + s * .147, y, z - .09, .012, .30, .32);
  cylinder(M.dark, x + s * .153, y, z - .09, .12, .012, { axis: 'x', seg: 10, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, x + s * .147, y - .12 + i * .08, z + .22, .012, .018, .18);
}

function plant(M, x, z, scale = 1, y0 = 0) {
  cylinder(M.pot, x, y0 + .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 10 });
  cylinder(M.sill, x, y0 + .27 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, y0 + .42 * scale, z, .025, .30 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    box(i % 2 ? M.leaf2 : M.leaf, x + Math.cos(a) * .085 * scale, y0 + (.48 + (i % 2) * .09) * scale,
      z + Math.sin(a) * .07 * scale, .18 * scale, .13 * scale, .12 * scale);
  }
}

function streetFurniture(M, row, front, floor = 0, veranda = false) {
  const edge = row.d / 2, left = -row.w / 2, right = row.w / 2;
  const z = Math.min(edge - .42, front + (veranda ? .38 : .30));
  // A compact Korean neighbourhood bench sits on the porch or inside the footprint.
  const bx = Math.max(left + .76, Math.min(right - .76, row.entrance.x + (row.entrance.x < 0 ? .92 : -.92)));
  for (const dx of [-.35, .35]) {
    box(M.dark, bx + dx, floor + .20, z, .055, .36, .26);
    box(M.dark, bx + dx, floor + .49, z - .10, .04, .36, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, floor + .39, z + (i - 1) * .08, .82, .05, .065);
  box(M.wood, bx, floor + .57, z - .10, .82, .06, .035);
  plant(M, Math.max(left + .32, row.entrance.x - 1.18), Math.min(edge - .24, z + .02), .76, floor);
  for (let i = 0; i < 2; i++) {
    const x = right - .43 - i * .34;
    box(i ? M.teal : M.sage, x, floor + .29, Math.min(edge - .2, z + .02), .26, .58, .29);
    box(M.dark, x, floor + .60, Math.min(edge - .2, z + .02), .28, .035, .31);
    box(M.trim, x, floor + .32, Math.min(edge - .19, z + .02) + .15, .11, .08, .016);
  }
}

function addMaterials(B, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Saturated warm render and slate keep the recognisable source palette clear after the renderer's shade bake.
  add('warm exterior render', rgba(kind === 1 ? [179, 124, 64] : kind === 3 ? [225, 211, 177] : [218, 202, 164]));
  add('warm cream trim', [.96, .90, .75, 1]);
  add('deep slate roof', [.13, .19, .21, 1]);
  add('slate edge', [.19, .25, .26, 1]);
  add('terracotta roof', [.50, .15, .08, 1]);
  add('terracotta fascia', [.38, .11, .06, 1]);
  add('jade glass', [.37, .68, .62, 1]);
  add('oak louver and deck', rgba(kind === 1 ? [162, 116, 70] : [206, 165, 104]));
  add('dark saturated door', rgba(kind === 3 ? [62, 85, 66] : [43, 94, 86]));
  add('door panel', rgba(kind === 1 ? [121, 68, 47] : [67, 129, 115]));
  add('aged brass', [.64, .42, .16, 1]);
  add('dark hardware', [.12, .14, .13, 1]);
  add('steel', [.36, .43, .43, 1]);
  add('pipe teal', [.25, .48, .45, 1]);
  add('warm step stone', [.70, .64, .52, 1]);
  add('wood sill', [.72, .56, .34, 1]);
  add('gold lamp', [.96, .72, .32, 1]);
  add('linen curtains', [.91, .83, .67, 1]);
  add('leaf green', [.30, .49, .25, 1]);
  add('leaf light', [.48, .63, .30, 1]);
  add('clay planter', [.58, .30, .19, 1]);
  add('sage bin', [.34, .52, .36, 1]);
  add('teal bin', [.24, .51, .50, 1]);
  add('sign print', [1, 1, 1, 1], { texture: 0 });
  add('dark stilt timber', rgba([112, 68, 40]));
  add('sign backing', kind === 3 ? [.45, .20, .13, 1] : [.24, .39, .31, 1]);
  M.glass = M['jade glass']; M.roof = M['deep slate roof']; M.roofEdge = M['slate edge'];
  M.awning = kind === 3 ? M['terracotta roof'] : kind === 2 ? M['deep slate roof'] : M['deep slate roof'];
  M.awningEdge = kind === 3 ? M['terracotta fascia'] : M['slate edge'];
  M.trim = M['warm cream trim']; M.door = M['dark saturated door']; M.doorInset = M['door panel'];
  M.doorFrame = M['warm cream trim']; M.step = M['warm step stone']; M.sill = M['wood sill'];
  M.wood = M['oak louver and deck']; M.stilt = M['dark stilt timber']; M.brass = M['aged brass']; M.dark = M['dark hardware'];
  M.steel = M.steel; M.pipe = M['pipe teal']; M.curtain = M['linen curtains']; M.lamp = M['gold lamp'];
  M.leaf = M['leaf green']; M.leaf2 = M['leaf light']; M.pot = M['clay planter'];
  M.sage = M['sage bin']; M.teal = M['teal bin']; M.sign = M['sign print']; M.signBoard = M['sign backing'];
  return { materials, M };
}

function baseShell(M, row, front, back, bottom = .16, eave = 2.5, width = row.w - .32) {
  const depth = front - back, zc = (front + back) / 2;
  if (bottom < .5) box(M.step, 0, .085, zc, width + .12, .17, depth + .12);
  box(M['warm exterior render'], 0, (bottom + eave) / 2, zc, width, eave - bottom, depth);
  if (bottom < .5) box(M['warm cream trim'], 0, .24, zc, width + .035, .16, depth + .035);
  return { zc, depth, width, front, back };
}

function addFrontWindows(M, row, wallFront, y = 1.40, specs = null) {
  const e = row.entrance;
  const windows = specs ?? [-1, 1].map((s) => e.x + s * 1.18);
  for (let i = 0; i < windows.length; i++) {
    const x = windows[i];
    if (Math.abs(x - e.x) < .58) continue;
    window(M, x, y, wallFront, Math.min(.85, row.w * .22), .95, '+z', i);
  }
}

function louvers(M, x, wallFront, y = 1.28) {
  // Two original landmark louver banks flank the front door; each slat remains a distinct timber piece.
  for (let i = 0; i < 7; i++) {
    const yy = y - .52 + i * .16;
    box(M.wood, x, yy, wallFront + .115, .82, .075, .24);
    box(M.awningEdge, x, yy - .045, wallFront + .116, .82, .018, .20);
  }
  for (const dx of [-.39, .39]) box(M.dark, x + dx, y, wallFront + .02, .025, 1.14, .03);
}

function addSideWindows(M, row, sideX, zPositions, y = 1.40) {
  for (let i = 0; i < zPositions.length; i++) window(M, zPositions[i], y, sideX, .78, .92, sideX > 0 ? '+x' : '-x', i);
}

function vents(M, y, z) {
  for (const x of [-.42, .42]) {
    cylinder(M.pipe, x, y, z, .10, .22, { seg: 8, res: 10 });
    box(M.roofEdge, x, y + .115, z, .30, .035, .28);
  }
}

function makeLowLouverHouse(M, row) {
  const front = row.entrance.z, back = -row.d / 2 + .15, eave = 2.47;
  const f = baseShell(M, row, front, back, .16, eave);
  hipRoof(M, row, eave);
  const e = row.entrance;
  door(M, row, front, .16, e.z);
  louvers(M, e.x - 1.22, front);
  louvers(M, e.x + 1.22, front);
  addSideWindows(M, row, f.width / 2, [f.zc - .56, f.zc + .56]);
  addSideWindows(M, row, -f.width / 2, [f.zc - .50, f.zc + .58]);
  window(M, -.98, 1.48, back, .78, .90, '-z', 0);
  window(M, .98, 1.48, back, .78, .90, '-z', 1);
  // Eaves, two downpipes, and a small side-mounted AC stay below the hipped roof edge.
  box(M.roofEdge, 0, eave - .14, front - .08, row.w - .12, .11, .08);
  pipe(M, -row.w / 2 + .16, back + .12, eave - .14);
  pipe(M, row.w / 2 - .16, back + .12, eave - .14);
  acUnit(M, f.width / 2, 1.88, f.zc - .12, '+x');
  vents(M, 2.91, -.42);
  // Shallow entrance path, two pots and recycling bins remain within the catalog footprint.
  streetFurniture(M, row, front, 0, false);
}

function addRaisedVeranda(M, row, front, back, deckY) {
  const edge = row.d / 2, width = row.w - .20, deckFront = edge - .03;
  box(M.wood, 0, deckY - .055, (front + deckFront) / 2, width, .11, deckFront - front + .06);
  // Heavy timber stilt posts and open undercroft remain visible below the raised floor.
  for (const x of [-width / 2 + .18, width / 2 - .18]) {
    for (const z of [back + .14, front - .10]) box(M.stilt, x, deckY / 2, z, .22, deckY, .22);
  }
  for (const z of [back + .12, front - .12]) for (const x of [-width * .26, width * .26]) box(M.stilt, x, deckY / 2, z, .14, deckY, .14);
  // Front porch guard rails with an opening aligned to the centred entry stairs.
  const railZ = deckFront - .12;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -width / 2 + .10 : .60;
    const x1 = side < 0 ? -.60 : width / 2 - .10;
    if (x1 > x0) {
      box(M.wood, (x0 + x1) / 2, deckY + .88, railZ, x1 - x0, .09, .08);
      for (let i = 0; i <= 5; i++) box(M.wood, x0 + (x1 - x0) * i / 5, deckY + .48, railZ,
        .045, .80, .045);
    }
  }
  for (const x of [-width / 2 + .1, width / 2 - .1]) {
    box(M.wood, x, deckY + .88, (front + deckFront) / 2, .08, .09, deckFront - front);
    for (let i = 0; i <= 5; i++) box(M.wood, x, deckY + .48, front + (deckFront - front) * i / 5, .045, .8, .045);
  }
  // Four compact stair treads descend toward the street, clipped to the footprint.
  const run = Math.min(.82, Math.max(.46, deckFront - (front - .05)));
  for (let i = 0; i < 4; i++) {
    const depth = run / 4 + .035, z = deckFront - (i + .5) * run / 4;
    const rise = (i + 1) * (deckY - .12) / 4;
    box(M.step, 0, .12 + rise / 2, z, .88, rise, depth);
  }
  for (const x of [-.49, .49]) {
    const zFront = deckFront - .085, zBack = deckFront - run + .085;
    const yFront = .91, yBack = deckY + .78;
    const length = Math.hypot(yBack - yFront, zFront - zBack);
    const cy = (yFront + yBack) / 2, cz = (zFront + zBack) / 2;
    const rail = box(M.stilt, x, cy, cz, .055, .055, length);
    transform(rail, { rotX: Math.atan2(yBack - yFront, zFront - zBack) * 180 / Math.PI, about: [x, cy, cz] });
  }
  return { deckFront, width };
}

function makeRaisedTropicalHouse(M, row) {
  const edge = row.d / 2, e = row.entrance, front = .78, back = -edge + .22, deckY = .88, eave = 2.62;
  const f = baseShell(M, row, front, back, deckY, eave, row.w - .36);
  // Source house floor is carried above an open stilt bay, rather than a solid ground slab.
  box(M.wood, 0, deckY + .02, f.zc, f.width + .12, .18, f.depth + .12);
  addRaisedVeranda(M, row, front, back, deckY);
  // The original roof covers the house only; the front deck stays open to the sky.
  hipRoof(M, row, eave, -.82, 3.50);
  // The door sits on the front wall behind one open deck, as in the original.
  door(M, row, front, deckY, front + .025, false);
  const signX = -1.45, signY = 2.28, signZ = front + .025;
  box(M.signBoard, signX, signY, signZ, 1.08, .30, .06);
  frontLabel(M, signX, signY, signZ + .031, 1.01, .24, 1);
  addFrontWindows(M, row, front, deckY + .72, [-1.22, 1.22]);
  addSideWindows(M, row, f.width / 2, [f.zc - .72, f.zc + .62], deckY + .72);
  addSideWindows(M, row, -f.width / 2, [f.zc - .72, f.zc + .62], deckY + .72);
  window(M, -.91, deckY + .72, back, .76, .88, '-z', 0);
  window(M, .91, deckY + .72, back, .76, .88, '-z', 1);
  for (const x of [-row.w / 2 + .15, row.w / 2 - .15]) pipe(M, x, back + .10, eave - .12);
  acUnit(M, f.width / 2, 2.30, f.zc - .3, '+x');
  streetFurniture(M, row, front, deckY, true);
}

function makeRainHouse(M, row) {
  const edge = row.d / 2, front = row.entrance.z, back = -edge + .18, wallFront = front, eave = 2.48;
  const roofDepth = row.d - 1.36, roofCenter = -1.36 / 2;
  const f = baseShell(M, row, wallFront, back, .16, eave, row.w - 1.13);
  hipRoof(M, row, eave, roofCenter, roofDepth, row.h);
  // Main slate roof remains a compact hipped volume; the long front veranda is its own sloped roof.
  const awningBack = front + .03, awningFront = edge, awningDepth = awningFront - awningBack;
  const awningX = row.w - .34, awningZ = (awningBack + awningFront) / 2;
  const yBack = 2.42, yFront = 1.98;
  const roof = face(M.awning, [[-awningX / 2, yBack, awningBack], [awningX / 2, yBack, awningBack],
    [awningX / 2, yFront, awningFront], [-awningX / 2, yFront, awningFront]], [0, 1, 0]);
  void roof;
  box(M.wood, 0, .10, awningZ, awningX, .20, awningDepth);
  for (const x of [-awningX / 2 + .10, awningX / 2 - .10]) {
    box(M.stilt, x, 1.10, awningFront - .05, .10, 2.0, .10);
    box(M.stilt, x, 1.10, awningBack + .10, .10, 2.0, .10);
  }
  // Fine roof edge line and front fascia show the canopy's original full depth and support posts.
  box(M.roofEdge, 0, yFront - .035, awningFront - .035, awningX, .09, .07);
  for (const x of [-awningX / 2 + .04, awningX / 2 - .04])
    box(M.roofEdge, x, (yBack + yFront) / 2, awningZ, .08, .07, awningDepth);
  for (let i = 0; i < 7; i++) box(M.roofEdge, -awningX / 2 + .24 + i * (awningX - .48) / 6,
    1.985, awningFront - .03, .035, .16, .035);
  door(M, row, wallFront, .16, row.entrance.z, false);
  // Entrance canopy/sign are placed below the veranda roof edge and on its visible front fascia.
  // The sign sits on the wall above the door, under the veranda roof, not above its edge.
  box(M.signBoard, row.entrance.x, 2.17, wallFront + .03, 1.40, .28, .06);
  frontLabel(M, row.entrance.x, 2.17, wallFront + .061, 1.33, .22, 2);
  addFrontWindows(M, row, wallFront, 1.48, [-1.48, 1.48]);
  addSideWindows(M, row, f.width / 2, [f.zc - .65, f.zc + .58]);
  addSideWindows(M, row, -f.width / 2, [f.zc - .65, f.zc + .58]);
  window(M, -1.05, 1.48, back, .76, .88, '-z', 0);
  window(M, 1.05, 1.48, back, .76, .88, '-z', 1);
  // Gutters feed a family rain barrel on the side, all tucked inside the source bounds.
  box(M.roofEdge, 0, eave - .12, back + .08, row.w - .12, .10, .08);
  const pipeX = row.w / 2 - .18, tankX = row.w / 2 - .27, tankZ = back + .66;
  pipe(M, pipeX, back + .16, eave - .12);
  cylinder(M.pipe, tankX, .52, tankZ, .27, 1.04, { seg: 12, res: 10 });
  cylinder(M.trim, tankX, 1.055, tankZ, .27, .06, { seg: 12, res: 10 });
  cylinder(M.sill, tankX, 1.092, tankZ, .23, .018, { seg: 12, res: 10 });
  box(M.pipe, (pipeX + tankX) / 2, .99, tankZ + .29, Math.abs(pipeX - tankX) + .02, .07, .07);
  acUnit(M, -f.width / 2, 1.88, f.zc - .18, '-x');
  vents(M, 2.93, roofCenter - .30);
  streetFurniture(M, row, front, 0, true);
}

function makeCrossVentHouse(M, row) {
  // Cross plan as in the original: a full-depth entry wing under a terracotta cross gable
  // (ridge along x) runs through a wider slate hip-roofed block.
  const edge = row.d / 2, wingF = edge - .125, wingB = -edge + .125, wingW = 2.2;
  const mainF = .55, mainB = -1.95, mainW = 4.0, mainZ = (mainF + mainB) / 2, eave = 2.2, wingTop = 2.05;
  const render = M['warm exterior render'], trim = M['warm cream trim'];
  box(M.step, 0, .085, mainZ, mainW + .12, .17, mainF - mainB + .12);
  box(M.step, 0, .085, 0, wingW + .12, .17, wingF - wingB + .12);
  box(render, 0, (.16 + eave) / 2, mainZ, mainW, eave - .16, mainF - mainB);
  box(render, 0, (.16 + wingTop) / 2, 0, wingW, wingTop - .16, wingF - wingB);
  box(trim, 0, .24, mainZ, mainW + .035, .16, mainF - mainB + .035);
  box(trim, 0, .24, 0, wingW + .035, .16, wingF - wingB + .035);
  hipRoof(M, row, eave, -.70, 3.70, row.h);
  gableRoof(M, 0, 0, 2.5, row.d, 2.08, 3.05, 'x');
  row.entrance.x = 0;
  door(M, row, wingF, .16, wingF + .025, false);
  for (const s of [-1, 1]) window(M, s * .80, 1.40, wingF, .50, .90, '+z', s > 0 ? 1 : 0);
  for (const s of [-1, 1]) window(M, s * 1.60, 1.36, mainF, .70, .90, '+z', s > 0 ? 1 : 0);
  box(M.signBoard, -1.60, 2.03, mainF + .025, .96, .22, .05);
  frontLabel(M, -1.60, 2.03, mainF + .053, .90, .17, 3);
  addSideWindows(M, row, mainW / 2, [-1.45, .10]);
  addSideWindows(M, row, -mainW / 2, [-1.45, .10]);
  for (const s of [-1, 1]) window(M, 1.60, 1.36, s * wingW / 2, .70, .86, s > 0 ? '+x' : '-x', 0);
  for (const s of [-1, 1]) window(M, s * .58, 1.40, wingB, .52, .86, '-z', s > 0 ? 1 : 0);
  for (const s of [-1, 1]) window(M, s * 1.60, 1.40, mainB, .70, .86, '-z', s > 0 ? 0 : 1);
  for (const s of [-1, 1]) pipe(M, s * 1.94, mainB - .06, eave - .13);
  acUnit(M, mainW / 2, 1.90, -.68, '+x');
  // Bench under the sign and a pair of bins on the other side of the wing.
  const bx = -1.62, bz = mainF + .34;
  for (const dx of [-.35, .35]) {
    box(M.dark, bx + dx, .20, bz, .055, .36, .26);
    box(M.dark, bx + dx, .49, bz - .10, .04, .36, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .39, bz + (i - 1) * .08, .82, .05, .065);
  box(M.wood, bx, .57, bz - .10, .82, .06, .035);
  for (let i = 0; i < 2; i++) {
    const x = 1.78 - i * .34;
    box(i ? M.teal : M.sage, x, .29, bz, .26, .58, .29);
    box(M.dark, x, .60, bz, .28, .035, .31);
    box(M.trim, x, .32, bz + .15, .11, .08, .016);
  }
  plant(M, -.80, wingF + .02 < edge - .2 ? wingF + .02 : edge - .2, .6);
}

export default async function make(row) {
  const kind = Number(row.short.match(/-(005|006|007|008)-v1$/)?.[1]) - 5;
  if (![0, 1, 2, 3].includes(kind)) throw new Error(`Unexpected bld410 building: ${row.short}`);
  const { materials, M } = addMaterials(false, kind);
  if (kind === 0) makeLowLouverHouse(M, row);
  else if (kind === 1) makeRaisedTropicalHouse(M, row);
  else if (kind === 2) makeRainHouse(M, row);
  else makeCrossVentHouse(M, row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld410 point budget exceeded: ${points}`);
  return { materials, textures: [await art()], bake: { strength: .15 } };
}
