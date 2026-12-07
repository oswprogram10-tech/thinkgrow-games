import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

let signTexture, numberTexture;

function surface(material, vertices, wanted = [0, 1, 0]) {
  let p = vertices;
  const normalOf = vs => {
    const a = vs[1].map((v, i) => v - vs[0][i]);
    const b = vs[2].map((v, i) => v - vs[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const length = Math.hypot(...n) || 1;
    return n.map(v => v / length);
  };
  let n = normalOf(p);
  if (n.reduce((sum, v, i) => sum + v * wanted[i], 0) < 0) {
    p = [...p].reverse();
    n = normalOf(p);
  }
  const indices = [];
  for (let i = 1; i < p.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: p.flat(), normals: p.flatMap(() => n),
    uvs: p.flatMap(v => [v[0], v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) } });
}

function roofPanel(M, top, thickness = .075) {
  const bottom = top.map(([x, y, z]) => [x, y - thickness, z]);
  surface(M.roof, top, [0, 1, 0]);
  surface(M.roofUnder, [...bottom].reverse(), [0, -1, 0]);
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    surface(M.roofEdge, [top[i], top[j], bottom[j], bottom[i]]);
  }
}

function gableRoof(M, { w, d, eave, ridge, zc = 0, thickness = .075 }) {
  const x0 = -w / 2, x1 = w / 2, z0 = zc - d / 2, z1 = zc + d / 2;
  roofPanel(M, [[x0, eave, z1], [x1, eave, z1], [x1, ridge, zc], [x0, ridge, zc]], thickness);
  roofPanel(M, [[x1, eave, z0], [x0, eave, z0], [x0, ridge, zc], [x1, ridge, zc]], thickness);
  // A slim ridge cap and eave fascia retain the recognisable deep, low-pitched roof silhouette.
  box(M.roofEdge, 0, ridge - .025, zc, w, .05, .075);
  for (const z of [z0 + .04, z1 - .04]) box(M.roofEdge, 0, eave - .04, z, w, .08, .06);
  // The original closes both gable ends in slate at the roof edge.
  surface(M.roof, [[x0, eave, z0], [x0, eave, z1], [x0, ridge, zc]], [-1, 0, 0]);
  surface(M.roof, [[x1, eave, z1], [x1, eave, z0], [x1, ridge, zc]], [1, 0, 0]);
}

function triangle(M, x, sign, zBack, zFront, eaveBack, eaveFront, ridge, zc) {
  surface(M.wall, [[x, eaveBack, zBack], [x, eaveFront, zFront], [x, ridge, zc]], [sign, 0, 0]);
}

function atlas(mat, x, y, z, w, h, rowIndex = 0) {
  const p = decal(mat, x, y, z, w, h, '+z');
  const top = rowIndex ? 1 : .5, bottom = rowIndex ? .5 : 0;
  p.uvs = [0, top, 1, top, 1, bottom, 0, bottom];
  return p;
}

async function makeSignArt() {
  if (!signTexture) signTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#315b48"/>
    <rect x="7" y="7" width="498" height="114" rx="8" fill="#315b48" stroke="#ecd9aa" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" fill="#fff2d2" text-anchor="middle"><text x="245" y="77" font-size="42">바람뜰 민가</text><text x="465" y="102" font-size="17">12-3</text></g>
    <rect y="128" width="512" height="128" fill="#75402b"/>
    <rect x="7" y="135" width="498" height="114" rx="8" fill="#75402b" stroke="#f0d4a3" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" fill="#fff1d1" text-anchor="middle"><text x="245" y="205" font-size="40">두겹바람 집</text><text x="465" y="230" font-size="17">12-4</text></g>
  </svg>`, 512, 256);
  return signTexture;
}

async function makeNumberArt() {
  if (!numberTexture) numberTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="#f5e9c8"/><path d="M6 6h244v52H6zM6 70h244v52H6z" fill="none" stroke="#85593a" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" font-size="34" font-weight="bold" fill="#334b40" text-anchor="middle"><text x="128" y="44">12-3</text><text x="128" y="108">12-4</text></g>
  </svg>`, 256, 128);
  return numberTexture;
}

function numberAtlas(mat, x, y, z, w, h, rowIndex) {
  const p = decal(mat, x, y, z, w, h, '+z');
  const upper = rowIndex ? 1 : .5, lower = rowIndex ? .5 : 0;
  p.uvs = [0, upper, 1, upper, 1, lower, 0, lower];
  return p;
}

function windowPane(M, x, y, wall, w, h, facing = '+z', display = 0) {
  const start = allParts().length;
  // The flat jade panes sit behind separate cream frames, muntins and a compact sill.
  box(M.glass, 0, 0, .028, w - .14, h - .14, .025);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .035), 0, .067, .07, h, .075);
    box(M.trim, 0, s * (h / 2 - .035), .067, w, .07, .075);
  }
  box(M.trim, 0, 0, .09, .035, h - .14, .025);
  box(M.trim, 0, 0, .09, w - .14, .035, .025);
  box(M.wood, 0, -h / 2 - .035, .075, w + .12, .075, .20);
  // Subtle interior silhouettes, immediately behind the pane plane, read as shelves and house plants.
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .14), .015, .045, .075, h - .19, .018);
  box(M.wood, 0, -h * .24, .045, w * .64, .045, .045);
  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * w * .20;
    box([M.sage, M.clay, M.butter][(i + display) % 3], px, -.02, .054, .13, .15, .04);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) {
    if (facing === '+z') p.positions.forEach((v, i) => { if (i % 3 === 2) p.positions[i] = v + wall; });
    else if (facing === '-z') {
      const len = p.positions.length;
      for (let i = 0; i < len; i += 3) { p.positions[i] *= -1; p.positions[i + 2] = wall - p.positions[i + 2]; }
      for (let i = 0; i < p.normals.length; i += 3) { p.normals[i] *= -1; p.normals[i + 2] *= -1; }
    } else {
      // Side windows are authored on a local +z plane and then placed by an explicit quarter turn.
      for (let i = 0; i < p.positions.length; i += 3) {
        const lx = p.positions[i], lz = p.positions[i + 2];
        p.positions[i] = wall + (facing === '+x' ? lz : -lz);
        p.positions[i + 2] = x + (facing === '+x' ? -lx : lx);
      }
      for (let i = 0; i < p.normals.length; i += 3) {
        const nx = p.normals[i], nz = p.normals[i + 2];
        p.normals[i] = facing === '+x' ? nz : -nz;
        p.normals[i + 2] = facing === '+x' ? -nx : nx;
      }
    }
    if (facing === '+z' || facing === '-z') {
      for (let i = 0; i < p.positions.length; i += 3) { p.positions[i] += x; p.positions[i + 1] += y; }
    } else {
      for (let i = 0; i < p.positions.length; i += 3) p.positions[i + 1] += y;
    }
    const xs = [], ys = [], zs = [];
    for (let i = 0; i < p.positions.length; i += 3) { xs.push(p.positions[i]); ys.push(p.positions[i + 1]); zs.push(p.positions[i + 2]); }
    p.box = { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] };
  }
  void rotY;
}

function frontDoor(M, row, z, { tunnelFrom = null } = {}) {
  const x = row.entrance.x, h = tunnelFrom !== null ? 1.84 : 1.91, w = .84, y = h / 2 + .10;
  if (tunnelFrom !== null && z - tunnelFrom > .1) {
    for (const s of [-1, 1]) box(M.wall, x + s * .49, y, (tunnelFrom + z) / 2, .085, h, z - tunnelFrom);
    box(M.trim, x, .10, (tunnelFrom + z) / 2, 1.0, .10, z - tunnelFrom);
  }
  box(M.trim, x, y, z - .025, w + .16, h + .13, .10);
  box(M.door, x, y, z + .017, w, h, .055);
  box(M.doorInset, x - .19, y, z + .05, .28, 1.55, .018);
  box(M.doorInset, x + .17, y, z + .05, .25, 1.55, .018);
  box(M.glass, x - .18, y + .49, z + .04, .20, .40, .018);
  box(M.glass, x + .18, y + .49, z + .04, .18, .40, .018);
  box(M.brass, x + .27, .98, z + .045, .025, .16, .025);
  if (tunnelFrom !== null) {
    const mx = x - .65, mz = z - .12;
    box(M.mailbox, mx, 1.12, mz, .25, .27, .25);
    box(M.brass, mx, 1.14, mz + .137, .16, .018, .012);
  } else {
    const mx = x - .67, mz = z - .07;
    box(M.mailbox, mx, 1.12, mz, .24, .27, .12);
    box(M.brass, mx, 1.14, mz + .067, .16, .018, .012);
  }
  box(M.step, x, .09, z - .16, 1.02, .18, .30);
  box(M.trim, x, .19, z - .12, .94, .04, .22);
  box(M.dark, x, .12, z - .30, .72, .03, .26);
  return { x, h, y, z };
}

function signAndEntryDetails(M, row, door, kind) {
  const panelZ = Math.min(row.d / 2 - .06, door.z + .015);
  const sy = kind === 0 ? 2.16 : 2.08;
  box(M.signBack, door.x, sy, panelZ, 1.85, .42, .075);
  atlas(M.sign, door.x, sy, panelZ + .039, 1.75, .35, kind);
  const sideX = door.x - .68;
  box(M.dark, sideX, 1.91, door.z - .055, .13, .045, .085);
  box(M.lamp, sideX, 1.80, door.z + .005, .075, .15, .035);
  const plateX = door.x + .68;
  box(M.trim, plateX, 1.80, door.z - .015, .31, .20, .055);
  box(M.signBack, plateX, 1.80, door.z + .015, .26, .15, .014);
  numberAtlas(M.number, plateX, 1.80, door.z + .024, .25, .14, kind);
}

function acUnit(M, xWall, y, z) {
  // Two short steel brackets bridge the wall and the outdoor unit, so the AC never floats.
  for (const dz of [-.20, .20]) box(M.dark, xWall + .075, y - .22, z + dz, .18, .045, .055);
  box(M.trim, xWall + .17, y, z, .30, .44, .58);
  cylinder(M.dark, xWall + .33, y, z - .06, .13, .018, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.steel, xWall + .344, y, z - .06, .052, .02, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 4; i++) box(M.steel, xWall + .33, y - .12 + i * .075, z + .20, .02, .02, .17);
}

function pipe(M, x, z, top) {
  cylinder(M.pipe, x, (top + .13) / 2, z, .032, top - .13, { seg: 8, res: 8 });
  for (let y = .5; y < top - .1; y += .75) box(M.dark, x, y, z, .075, .035, .075);
  box(M.pipe, x, .16, z + .05, .06, .07, .14);
}

function vent(M, x, z, y, height = .30) {
  box(M.roofEdge, x, y + .03, z, .32, .07, .27);
  box(M.steel, x, y + height / 2, z, .20, height, .18);
  box(M.roofEdge, x, y + height, z, .30, .04, .26);
  const louverStep = Math.min(.07, (height - .08) / 2);
  for (let i = 0; i < 3; i++) box(M.trim, x, y + .05 + i * louverStep, z + .096, .16, .018, .018);
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .15 * s, z, .14 * s, .30 * s, { seg: 8, res: 6 });
  cylinder(M.trim, x, .305 * s, z, .15 * s, .04 * s, { seg: 8, res: 6 });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    box(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .085 * s, .44 * s + (i % 2) * .04 * s,
      z + Math.sin(a) * .055 * s, .17 * s, .15 * s, .10 * s);
  }
}

function bench(M, x, z) {
  for (const dx of [-.38, .38]) {
    box(M.dark, x + dx, .22, z, .055, .42, .28);
    box(M.dark, x + dx, .53, z - .11, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .43, z + (i - 1) * .09, .91, .055, .075);
  for (let i = 0; i < 2; i++) box(M.wood, x, .60 + i * .09, z - .12, .91, .065, .035);
}

function materialsFor(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'warm tropical cream render', kind ? [.93, .85, .67, 1] : [.94, .865, .70, 1]);
  add('trim', 'sunlit ivory joinery', [.98, .915, .755, 1]);
  add('base', 'warm stone plinth', [.68, .59, .43, 1]);
  add('roof', 'deep blue-grey slate roof', [.135, .195, .215, 1]);
  add('roofUnder', 'slate roof shadow', [.105, .155, .17, 1]);
  add('roofEdge', 'slate fascia', [.12, .17, .185, 1]);
  add('wood', 'warm veranda timber', kind ? [.62, .39, .18, 1] : [.43, .235, .13, 1]);
  add('deck', 'golden veranda deck', [.70, .45, .19, 1]);
  add('glass', 'flat jade window glass', [.34, .68, .61, 1]);
  add('door', 'deep saturated entry door', kind ? [.10, .23, .30, 1] : [.105, .27, .22, 1]);
  add('doorInset', 'painted door panels', kind ? [.17, .37, .43, 1] : [.18, .40, .32, 1]);
  add('step', 'sandstone thresholds', [.72, .63, .48, 1]);
  add('brass', 'aged brass details', [.68, .46, .19, 1]);
  add('dark', 'dark hardware', [.11, .13, .12, 1]);
  add('steel', 'painted appliance steel', [.37, .45, .45, 1]);
  add('pipe', 'teal rainwater pipe', [.25, .43, .39, 1]);
  add('curtain', 'warm linen curtains', [.89, .81, .66, 1]);
  add('sage', 'plant foliage sage', [.33, .52, .28, 1]);
  add('leaf', 'deep leaf green', [.24, .43, .20, 1]);
  add('leafLight', 'fresh leaf green', [.48, .63, .31, 1]);
  add('clay', 'terracotta pots', [.61, .31, .19, 1]);
  add('butter', 'warm flower colour', [.91, .69, .28, 1]);
  add('signBack', 'painted Korean signboard', kind ? [.43, .22, .14, 1] : [.19, .38, .29, 1]);
  add('sign', 'Korean house lettering', [1, 1, 1, 1], { texture: 0 });
  add('number', 'porcelain house number plate', [1, 1, 1, 1], { texture: 1 });
  add('mailbox', 'painted steel mailbox', kind ? [.20, .34, .36, 1] : [.24, .39, .31, 1]);
  return { materials, M };
}

function wallShell(M, { w, zBack, zFront, roofEave, roofHalfDepth, baseY = .12, bodyTop = 2.23, doorX = 0, doorWidth = 1.02, ridgeY, ridgeZ = 0 }) {
  const depth = zFront - zBack, zc = (zBack + zFront) / 2, wallW = w;
  box(M.base, 0, .09, zc, wallW + .08, .18, depth + .08);
  const wallY = (baseY + bodyTop) / 2, wallH = bodyTop - baseY, sideThickness = .12;
  // Four separate solid walls keep the back and sides closed while leaving a real front doorway.
  box(M.wall, 0, wallY, zBack + sideThickness / 2, wallW, wallH, sideThickness);
  for (const s of [-1, 1]) box(M.wall, s * (wallW / 2 - sideThickness / 2), wallY, zc, sideThickness, wallH, depth);
  const openingW = doorWidth, sideSpan = (wallW - openingW) / 2;
  for (const s of [-1, 1]) box(M.wall, s * (openingW / 2 + sideSpan / 2), wallY, zFront - sideThickness / 2,
    sideSpan, wallH, sideThickness);
  box(M.wall, doorX, (1.98 + bodyTop) / 2, zFront - sideThickness / 2, openingW, bodyTop - 1.98, sideThickness);
  // Cream corner pilasters and a low plinth make the closed side and rear walls read clearly.
  for (const x of [-wallW / 2 + .06, wallW / 2 - .06]) box(M.trim, x, wallY, zc, .10, wallH, depth + .025);
  box(M.trim, 0, .235, zc, wallW + .04, .11, depth + .04);
  // Gable wall panels at the two closed side ends sit above the eaves beneath the roof slopes.
  const roofY = z => roofEave + (ridgeY - roofEave) * (1 - Math.min(1, Math.abs(z - ridgeZ) / roofHalfDepth));
  triangle(M, -wallW / 2, -1, zBack, zFront, roofY(zBack), roofY(zFront), ridgeY, ridgeZ);
  triangle(M, wallW / 2, 1, zBack, zFront, roofY(zBack), roofY(zFront), ridgeY, ridgeZ);
  return { zc, wallW, depth, zBack, zFront };
}

function addSideDetails(M, row, form, kind) {
  const { wallW, zBack, zFront } = form;
  const sideX = wallW / 2;
  for (let i = 0; i < 2; i++) {
    const z = zBack + (i + 1) * (zFront - zBack) / 3;
    windowPane(M, z, 1.28 + (i % 2) * .04, sideX + .012, .78, .84, '+x', i);
    windowPane(M, z, 1.28 + (i % 2) * .04, -sideX - .012, .78, .84, '-x', i + 1);
  }
  for (const x of [-.92, .92]) windowPane(M, x, 1.28, zBack - .012, .78, .84, '-z', x < 0 ? 0 : 2);
  // Deep coloured drainpipes remain outside the windows but tucked inside the wide roof edge.
  const pipeZ = zBack + .06;
  const roofEave = kind ? 2.30 : 2.40, roofRidge = kind ? 3.00 : row.h;
  const roofHalf = kind ? (row.d - .50) / 2 : row.d / 2, roofCenter = kind ? form.zc : 0;
  const roofTopAtPipe = roofEave + (roofRidge - roofEave) * (1 - Math.min(1, Math.abs(pipeZ - roofCenter) / roofHalf));
  const pipeTop = roofTopAtPipe - (kind ? .07 : .08);
  pipe(M, -sideX - .02, pipeZ, pipeTop);
  pipe(M, sideX + .02, pipeZ, pipeTop);
  acUnit(M, sideX - .10, 1.64, zFront - .43);
}

function addFrontWindows(M, frontZ, positions, y = 1.30) {
  positions.forEach((x, i) => windowPane(M, x, y, frontZ + .015, .86, .93, '+z', i));
}

function addPorch(M, row, bodyFront, door, roofEave) {
  const d = row.d, deckFront = d / 2 - .045;
  const depth = deckFront - bodyFront + .02;
  const deckZ = (deckFront + bodyFront) / 2;
  box(M.deck, 0, .095, deckZ, row.w - .22, .19, depth);
  for (const x of [-row.w / 2 + .27, row.w / 2 - .27]) {
    box(M.wood, x, roofEave / 2, deckFront - .07, .13, roofEave, .13);
  }
  // A shallow porch beam joins the pair of front columns beneath the generous gable eave.
  box(M.wood, 0, roofEave - .08, deckFront - .08, row.w - .37, .16, .21);
  box(M.trim, 0, .205, deckFront - .17, row.w - .30, .035, .06);
  bench(M, -1.48, deckZ + .10);
  plant(M, 1.62, deckZ + .12, .9);
  plant(M, -1.92, deckZ - .18, .7);
  for (let i = 0; i < 3; i++) box(M.step, 0, .045 + i * .045, deckFront - .31 + i * .09, .92 - i * .08, .09, .22);
  void door;
}

function makeDeepGableHouse(M, row) {
  const bodyW = row.w - .53, zBack = -row.d / 2 + .41, zFront = 1.3375;
  const eave = 2.40, ridge = row.h, zc = (zBack + zFront) / 2;
  const entryZ = row.d / 2 - .045;
  const form = wallShell(M, { w: bodyW, zBack, zFront, roofEave: eave, roofHalfDepth: row.d / 2, ridgeY: ridge, ridgeZ: 0, bodyTop: 2.23 });
  gableRoof(M, { w: row.w, d: row.d, eave, ridge, zc: 0, thickness: .08 });
  // The side gable tops follow the long ridge, while the main front remains a sheltered veranda opening.
  addFrontWindows(M, zFront, [-1.34, 1.34], 1.30);
  addSideDetails(M, row, form, 0);
  const door = frontDoor(M, row, entryZ - .0175, { tunnelFrom: zFront });
  addPorch(M, row, zFront, door, eave);
  signAndEntryDetails(M, row, door, 0);
  return { form, bodyW, zBack, zFront };
}

function makeDoubleVentHouse(M, row) {
  const bodyW = row.w - .63, zBack = -1.735, zFront = 1.645, zc = (zBack + zFront) / 2;
  const lowerEave = 2.30, lowerRidge = 3.00, upperEave = 3.25, upperRidge = row.h;
  const lowerD = row.d - .50;
  const form = wallShell(M, { w: bodyW, zBack, zFront, roofEave: lowerEave, roofHalfDepth: lowerD / 2, ridgeY: lowerRidge, ridgeZ: zc, bodyTop: 2.23 });
  gableRoof(M, { w: row.w - .50, d: lowerD, eave: lowerEave, ridge: lowerRidge, zc, thickness: .07 });
  // The lifted second gable and its small timber supports keep the signature ventilated double roof open.
  const postX = row.w / 2 - .47, postZ = row.d / 2 - .49;
  for (const x of [-postX, postX]) for (const z of [zc - postZ, zc + postZ]) {
    box(M.wood, x, 2.90, z, .09, 1.05, .09);
  }
  gableRoof(M, { w: row.w, d: row.d, eave: upperEave, ridge: upperRidge, zc: 0, thickness: .08 });
  addFrontWindows(M, zFront, [-1.22, 1.22], 1.30);
  addSideDetails(M, row, form, 1);
  const door = frontDoor(M, row, row.entrance.z, {});
  signAndEntryDetails(M, row, door, 1);
  plant(M, -1.48, 1.91, .68);
  plant(M, 1.52, 1.91, .68);
  return { form, bodyW, zBack, zFront };
}

export default async function make(row) {
  const kind = row.short.endsWith('010-v1') ? 1 : row.short.endsWith('009-v1') ? 0 : -1;
  if (kind < 0) throw new Error(`Unexpected bld411 building: ${row.short}`);
  const { materials, M } = materialsFor(kind);
  if (kind === 0) makeDeepGableHouse(M, row);
  else makeDoubleVentHouse(M, row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld411 point budget exceeded: ${points}`);
  return { materials, textures: [await makeSignArt(), await makeNumberArt()], bake: { strength: .15 } };
}
