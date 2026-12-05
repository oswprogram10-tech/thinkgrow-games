import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, MAIN_LABELS, SMALL_LABELS } from './_bundle-bld281-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 0.45 };

function face(material, vertices, repeat = 1.4) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((q, i) => q - vertices[0][i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross) || 1, normal = cross.map(q => q / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[1] + p[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function makeMaterials(B, kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  const island = kind === 'island';
  add('wall', 'Warm Korean ferry hall plaster', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('inner', 'Soft cream interior finish', B ? [.98, .92, .78, 1] : [.97, .90, .74, 1]);
  add('stone', 'Warm stone sill and foundation', rgb(island ? [193, 169, 125] : [181, 151, 104], .88));
  add('trim', 'Ivory painted window and door trim', [.97, .91, .79, 1]);
  add('glass', 'Original flat jade opaque glazing', [.3467, .624, .558, 1]);
  add('doorGlass', 'Flat glass door lights', [.39, .66, .59, 1]);
  add('door', 'Deep saturated ferry entrance doors', B ? (island ? [.075, .22, .29, 1] : [.08, .20, .27, 1]) : (island ? [.12, .29, .22, 1] : [.10, .25, .22, 1]));
  add('brass', 'Brass handles and warm fittings', rgb([211, 171, 83], .92));
  add('canopy', 'Full-width original green canopy', B ? (island ? [.13, .37, .32, 1] : [.12, .32, .27, 1]) : (island ? [.27, .46, .29, 1] : [.31, .43, .19, 1]));
  add('canopyEdge', 'Canopy fascia and stripes', B ? (island ? [.22, .48, .39, 1] : [.24, .43, .33, 1]) : (island ? [.54, .68, .37, 1] : [.61, .69, .34, 1]));
  add('post', 'Slim timber portico posts', rgb(B ? [138, 88, 43] : [157, 103, 42], .94));
  add('timber', 'Warm oak boarding rail', rgb(island ? [177, 123, 66] : [190, 137, 74], .94));
  add('railMetal', 'Painted rail fittings', B ? rgb([65, 99, 91], .85) : rgb([120, 91, 52], .82));
  add('roof', 'Original dark slate gable roof', [1, 1, 1, 1], { texture: 2 });
  add('roofEdge', 'Dark slate roof edge and ridge', [.12, .17, .19, 1]);
  add('steel', 'Harbour service equipment', rgb([112, 135, 142], .76));
  add('dark', 'Deep shaded metal and grille', rgb([43, 54, 57], .82));
  add('seat', 'Oiled timber waiting benches', rgb(island ? [163, 112, 68] : [168, 123, 72], .92));
  add('seatPaint', 'Painted bench legs', rgb(island ? [37, 82, 78] : [61, 87, 71], .88));
  add('cushion', 'Waiting seat upholstery', rgb(B ? (island ? [175, 112, 91] : [183, 137, 82]) : (island ? [101, 144, 119] : [128, 153, 91]), .91));
  add('pot', 'Terracotta harbour planters', rgb([176, 91, 62], .9));
  add('leaf', 'Fresh coastal planting', rgb([104, 151, 72], .84));
  add('leafLight', 'Light green planter leaves', rgb([157, 181, 91], .82));
  add('life', 'Bright ferry safety equipment', rgb(island ? [202, 101, 60] : [203, 125, 50], .94));
  add('lamp', 'Warm waiting hall lights', rgb([250, 218, 139], .9));
  add('sign', 'Korean ferry hall name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Korean ferry wayfinding atlas', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function hallForm(row, B, kind) {
  const x = B ? row.entrance.x : 0;
  const roofW = row.w - (B ? .65 : .4), roofD = row.d - (B ? 1.985 : 1.78);
  const roofZ = B ? -.79 : -.89, eave = B ? 3.13 : 2.78;
  const roofFront = roofZ + roofD / 2, roofBack = roofZ - roofD / 2;
  const bodyFront = roofFront - .305, bodyBack = roofBack + .225;
  const bodyW = kind === 'dock'
    ? row.w - (B ? 1.55 : 2.16)
    : row.w - (B ? 1.0 : .85);
  return { x, roofW, roofD, roofZ, roofFront, roofBack, eave, bodyFront, bodyBack,
    bodyW, bodyDepth: bodyFront - bodyBack, bodyZ: (bodyFront + bodyBack) / 2,
    frontTop: 2.21, B, kind, row };
}

function roof(M, f, H) {
  const xl = f.x - f.roofW / 2, xr = f.x + f.roofW / 2;
  const zf = f.roofFront, zb = f.roofBack, z = f.roofZ, e = f.eave;
  if (!f.B) {
    // A keeps the original short ridge and four hip planes.
    const rl = f.x - f.roofW * .25, rr = f.x + f.roofW * .25;
    face(M.roof, [[xl, e, zf], [xr, e, zf], [rr, H, z], [rl, H, z]], 1.55);
    face(M.roof, [[xr, e, zb], [xl, e, zb], [rl, H, z], [rr, H, z]], 1.55);
    face(M.roof, [[xl, e, zb], [xl, e, zf], [rl, H, z]], 1.55);
    face(M.roof, [[xr, e, zf], [xr, e, zb], [rr, H, z]], 1.55);
  } else {
    // B's source is the taller altered gable: both slopes and triangular ends stay open and legible.
    face(M.roof, [[xl, e, zf], [xr, e, zf], [xr, H, z], [xl, H, z]], 1.55);
    face(M.roof, [[xr, e, zb], [xl, e, zb], [xl, H, z], [xr, H, z]], 1.55);
    const gl = f.x - f.bodyW / 2, gr = f.x + f.bodyW / 2;
    face(M.inner, [[gl, e, zf], [gl, e, zb], [f.x, H, z]]);
    face(M.inner, [[gr, e, zb], [gr, e, zf], [f.x, H, z]]);
  }
  // Eave rails sit just inside the roof silhouette so the footprint remains exact.
  for (const zz of [zf - .035, zb + .035]) box(M.roofEdge, f.x, e - .035, zz, f.roofW - .08, .075, .07);
  box(M.roofEdge, f.x, H - .018, z, f.B ? f.roofW - .08 : Math.max(.4, f.roofW * .5), .036, .065);
}

function wallShell(M, f) {
  const { x, bodyW: w, bodyFront: front, bodyBack: back, bodyDepth: depth, bodyZ: z, eave } = f;
  const floorTop = .18, sideT = .16, left = x - w / 2, right = x + w / 2;
  // A narrow foundation stays under the hall only; the covered boarding apron remains open.
  box(M.stone, x, .09, z, w + .16, .18, depth + .13);
  box(M.inner, x, .19, z, w - .22, .02, depth - .22);
  for (const sx of [-1, 1]) box(M.wall, x + sx * (w / 2 - sideT / 2), (floorTop + eave) / 2,
    z, sideT, eave - floorTop, depth);

  const doorW = .82, staffX = x - w * .27, staffH = 1.8;
  const leftEdge = left, rightEdge = right, doorL = staffX - doorW / 2, doorR = staffX + doorW / 2;
  const wallY = (floorTop + eave) / 2, wallH = eave - floorTop, backPlane = back + .08;
  if (doorL > leftEdge) box(M.wall, (leftEdge + doorL) / 2, wallY, backPlane, doorL - leftEdge, wallH, .16);
  if (rightEdge > doorR) box(M.wall, (doorR + rightEdge) / 2, wallY, backPlane, rightEdge - doorR, wallH, .16);
  box(M.wall, staffX, (floorTop + staffH + eave) / 2, backPlane, doorW, eave - staffH, .16);
  // The back service entrance is a real framed door with a leaf and raised threshold.
  box(M.door, staffX, (floorTop + staffH - .08) / 2, back - .035, doorW - .14, staffH - floorTop - .08, .055);
  for (const sx of [-1, 1]) box(M.trim, staffX + sx * (doorW / 2 - .025), (floorTop + staffH) / 2,
    back - .045, .055, staffH - floorTop, .12);
  box(M.trim, staffX, staffH - .03, back - .045, doorW, .06, .12);
  for (const yy of [.53, .91, 1.29, 1.67]) box(M.railMetal, staffX, yy, back - .067, doorW - .2, .035, .018);
  box(M.brass, staffX + .22, 1.02, back - .074, .035, .20, .035);
  box(M.stone, staffX, .06, back - .09, 1.0, .12, .18);
  atlas(M.labels, SMALL_LABELS.service, staffX, 1.97, back - .105, .74, .17, '-z');

  // Front is intentionally an open cut-away above the original low window wall.
  // Solid wall only frames its wide glazed openings and central inner doorway.
  const sill = .73, head = 2.05, doorX = f.row.entrance.x, innerW = 1.72;
  const winW = (w - 2.55) / 2, winOffset = w / 2 - winW / 2 - .17;
  const winXs = [x - winOffset, x + winOffset];
  const frontWallZ = front + .055;
  const lowY = (floorTop + sill) / 2;
  for (const sx of [-1, 1]) {
    const end = sx < 0 ? doorX - innerW / 2 : doorX + innerW / 2;
    const edge = sx < 0 ? left : right;
    box(M.wall, (edge + end) / 2, lowY, frontWallZ, Math.abs(end - edge), sill - floorTop, .16);
  }
  box(M.wall, x, (head + f.frontTop) / 2, frontWallZ, w, f.frontTop - head, .16);
  for (let i = 0; i < 2; i++) {
    const wx = winXs[i], edge = wx + (i === 0 ? 1 : -1) * winW / 2;
    const doorEdge = doorX + (i === 0 ? -1 : 1) * innerW / 2;
    const mid = (edge + doorEdge) / 2;
    box(M.wall, mid, (sill + head) / 2, frontWallZ, Math.abs(edge - doorEdge), head - sill, .16);
    const outerEdge = i === 0 ? left : right;
    const outerX = i === 0 ? (outerEdge + (wx - winW / 2)) / 2 : ((wx + winW / 2) + outerEdge) / 2;
    box(M.wall, outerX, (sill + head) / 2, frontWallZ, Math.abs((outerEdge - wx) + (i === 0 ? winW / 2 : -winW / 2)), head - sill, .16);
  }
  for (const sx of [-1, 1]) box(M.trim, doorX + sx * (innerW / 2 - .025), (floorTop + head) / 2,
    front + .14, .055, head - floorTop, .12);
  box(M.trim, doorX, head - .025, front + .14, innerW, .055, .12);
  return { winXs, winW, sill, head, frontWallZ, innerW, doorX, left, right, back, front };
}

function window(M, x, y, z, w, h, display = 0) {
  // Flat original-color glazing is set behind separate rails and muntins.
  box(M.glass, x, y, z + .045, w - .13, h - .13, .026);
  for (const sx of [-1, 1]) box(M.trim, x + sx * (w / 2 - .034), y, z + .078, .068, h, .10);
  for (const sy of [-1, 1]) box(M.trim, x, y + sy * (h / 2 - .034), z + .078, w - .13, .068, .10);
  box(M.trim, x, y, z + .096, .035, h - .13, .026);
  box(M.trim, x, y - .035, z + .096, w - .13, .035, .026);
  box(M.stone, x, y - h / 2 - .055, z + .075, w + .12, .09, .20);
  // Low waiting-room details sit just proud of the pane so they read through opaque game glass.
  const innerZ = z + .13;
  box(M.seat, x, y - h * .31, innerZ, w * .62, .05, .045);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * w * .20;
    box(i === display ? M.life : M.cushion, px, y - h * .06, innerZ + .018, w * .14, .20, .035);
    box(M.trim, px, y + h * .04, innerZ + .04, w * .10, .025, .01);
  }
}

function innerDoor(M, p, f) {
  const { doorX: x, front } = p, z = front + .15;
  box(M.door, x, 1.16, z, .78, 1.91, .075);
  for (const sx of [-1, 1]) {
    box(M.doorGlass, x + sx * .205, 1.58, z + .045, .31, .77, .018);
    box(M.trim, x + sx * .205, 1.58, z + .06, .035, .79, .025);
    box(M.brass, x + sx * .075, .99, z + .052, .018, .22, .025);
  }
  box(M.trim, x, 2.145, z, .92, .075, .14);
  box(M.brass, x + .35, 1.05, z + .065, .035, .16, .045);
  box(M.stone, x, .055, front + .22, 1.05, .11, .28);
  atlas(M.labels, SMALL_LABELS.waiting, x - .66, 1.80, front + .17, .39, .14);
}

function mainSign(M, f) {
  const r = f.kind === 'dock' ? (f.B ? MAIN_LABELS.dockB : MAIN_LABELS.dockA) : (f.B ? MAIN_LABELS.islandB : MAIN_LABELS.islandA);
  // A standing panel sits on the original central fascia position and clears the solid slab.
  const z = f.row.d / 2 - .18, y = 2.76;
  box(M.canopyEdge, 0, y, z, 3.08, .50, .12);
  for (const sx of [-1, 1]) box(M.post, sx * 1.52, 2.59, z - .012, .07, .16, .10);
  atlas(M.sign, r, 0, y, z + .061, 2.94, .45);
  atlas(M.labels, SMALL_LABELS.number, f.x + 1.12, 1.79, f.bodyFront + .18, .45, .22);
  atlas(M.labels, SMALL_LABELS.open, f.x - 1.1, 1.76, f.bodyFront + .18, .43, .20);
  atlas(M.labels, f.kind === 'dock' ? SMALL_LABELS.sailing : SMALL_LABELS.island,
    f.x + f.bodyW * .31, 1.68, f.bodyFront + .174, .68, .25);
}

function entrance(M, row, f, p) {
  const x = row.entrance.x, edge = row.d / 2, doorZ = edge - .135, h = 2.16;
  // The entrance portal and paired leaves sit on the catalog's +Z approach point.
  for (const sx of [-1, 1]) {
    box(M.post, x + sx * .84, h / 2, doorZ - .045, .105, h, .13);
    box(M.trim, x + sx * .84, h / 2, doorZ + .024, .047, h - .08, .025);
  }
  box(M.canopyEdge, x, h - .03, doorZ - .045, 1.78, .10, .14);
  box(M.door, x - .37, 1.12, doorZ, .70, 1.95, .08);
  box(M.door, x + .37, 1.12, doorZ, .70, 1.95, .08);
  for (const sx of [-1, 1]) {
    box(M.doorGlass, x + sx * .37, 1.61, doorZ + .047, .53, .76, .02);
    box(M.trim, x + sx * .37, 1.61, doorZ + .064, .035, .79, .025);
    box(M.brass, x + sx * .105, 1.02, doorZ + .06, .02, .23, .03);
  }
  box(M.trim, x, .18, doorZ + .05, .075, .30, .095);
  // The pair of timber rails preserves the source's open apron and leaves a clear doorway.
  const span = Math.min(3.68, f.bodyW * .46), railZ = edge - .54, gap = 1.10;
  for (const side of [-1, 1]) {
    const start = x + side * gap, end = x + side * span, length = Math.abs(end - start), center = (start + end) / 2;
    box(M.timber, center, .88, railZ, length, .10, .11);
    box(M.timber, center, .19, railZ, length, .09, .10);
    const posts = Math.max(2, Math.floor(length / .34));
    for (let i = 0; i <= posts; i++) box(M.post, start + (end - start) * i / posts, .54, railZ, .075, .70, .075);
    for (const sx of [-1, 1]) box(M.railMetal, start + sx * .045, .09, railZ, .16, .12, .16);
  }
  box(M.stone, x, .065, edge - .20, 1.85, .13, .40);
  box(M.stone, x, .15, edge - .34, 1.63, .17, .28);
  box(M.dark, x, .24, edge - .16, .88, .015, .12);
  box(M.steel, x + 1.12, 1.74, doorZ - .07, .18, .25, .14);
  box(M.lamp, x + 1.12, 1.74, doorZ + .01, .12, .14, .035);
}

function canopy(M, f) {
  const edge = f.row.d / 2, rear = f.bodyFront + .055, y = 2.445, thickness = .13;
  const depth = edge - rear, z = (edge + rear) / 2;
  box(M.canopy, 0, y, z, f.row.w, thickness, depth);
  // Small alternate edge panels detail the solid slab without thinning or shortening it.
  const count = Math.floor((f.row.w - 1.2) / .62);
  for (let i = 0; i < count; i++) {
    if (i % 2) continue;
    const x = -f.row.w / 2 + .7 + i * .62;
    box(M.canopyEdge, x, y, edge - .025, .20, .075, .035);
  }
  const postXs = [-f.row.w / 2 + .05, f.row.w / 2 - .05];
  const postZs = [rear + .10, edge - .10];
  for (const x of postXs) for (const zz of postZs) {
    box(M.post, x, 1.19, zz, .10, 2.38, .10);
    box(M.trim, x, 2.34, zz, .10, .08, .10);
  }
  if (f.B) {
    // The B original has a low side return reaching the back edge. It rests along the side wall.
    const sideX = f.x + f.bodyW / 2, sideW = f.row.w / 2 - sideX;
    const back = -edge, sideDepth = rear - back;
    if (sideW > .08 && sideDepth > .2) {
      box(M.canopy, sideX + sideW / 2, y, (rear + back) / 2, sideW, thickness, sideDepth);
      for (const zz of [back + .08, (rear + back) / 2]) {
        const px = f.row.w / 2 - .05;
        box(M.post, px, 1.19, zz, .10, 2.38, .10);
      }
    }
  }
}

function roofVent(M, f, z, x) {
  const rise = f.row.h - f.eave, run = f.roofD / 2, dz = z - f.roofZ;
  const angle = Math.atan(rise / run), sign = Math.sign(dz), surface = f.row.h - rise * Math.abs(dz) / run;
  const cy = surface + .11 * Math.cos(angle), cz = z + sign * .11 * Math.sin(angle), start = allParts().length;
  box(M.steel, x, cy, cz, .66, .20, .48);
  box(M.roofEdge, x, cy + .105 * Math.cos(angle), cz + sign * .105 * Math.sin(angle), .70, .035, .52);
  for (let i = -2; i <= 2; i++) box(M.dark, x + i * .105, cy + .035 * Math.cos(angle), cz + sign * .035 * Math.sin(angle), .025, .13, .41);
  for (const p of allParts().slice(start)) transform(p, { rotX: sign * angle, about: [x, cy, cz] });
}

function utilities(M, f) {
  const { x, bodyW, bodyBack: back, bodyFront: front, eave } = f, right = x + bodyW / 2, left = x - bodyW / 2;
  for (const sx of [-1, 1]) {
    const px = sx < 0 ? left + .11 : right - .11;
    cylinder(M.steel, px, (eave + .16) / 2, back - .015, .032, eave - .16, { seg: 8, res: .55 });
    for (const y of [.42, 1.45, eave - .22]) box(M.dark, px, y, back + .025, .09, .035, .075);
    box(M.steel, px, .09, back - .045, .07, .13, .14);
  }
  // The left wall condenser is mounted on two brackets, with a readable fan grille.
  const acx = left - .13, acy = f.B ? 2.02 : 1.72, acz = f.bodyZ - .1;
  for (const dz of [-.25, .25]) box(M.dark, acx, acy - .24, acz + dz, .24, .045, .055);
  roundedBox(M.steel, acx, acy, acz, .22, .43, .68, .025, soft);
  cylinder(M.dark, acx - .12, acy, acz - .09, .145, .022, { axis: 'x', seg: 10, res: .5 });
  cylinder(M.trim, acx - .134, acy, acz - .09, .05, .012, { axis: 'x', seg: 8, res: .5 });
  for (let i = 0; i < 5; i++) box(M.dark, acx - .135, acy - .14 + i * .07, acz + .23, .018, .025, .15);
  box(M.steel, acx + .12, .58, acz + .30, .05, .58, .035);

  roofVent(M, f, f.roofZ - 1.62, x - .75);
  roofVent(M, f, f.roofZ + 1.62, x + .82);

  const binX = right - .42, binZ = back + .38;
  roundedBox(f.B ? M.railMetal : M.canopyEdge, binX, .28, binZ, .34, .54, .34, .025, soft);
  box(M.dark, binX, .56, binZ, .36, .045, .36);
  atlas(M.labels, SMALL_LABELS.open, binX, .31, binZ + .176, .25, .12);

  // The expanded B hall carries a low, wide rooftop service box like the original.
  if (f.B) {
    const z = f.roofZ - .38, y = f.row.h - .48;
    box(M.steel, x + 1.28, y, z, .76, .30, .52);
    box(M.roofEdge, x + 1.28, y + .16, z, .82, .035, .57);
    for (let i = 0; i < 4; i++) box(M.dark, x + 1.01 + i * .18, y, z + .27, .035, .18, .025);
  }
}

function bench(M, x, z, width, B) {
  for (const sx of [-1, 1]) {
    box(M.seatPaint, x + sx * width * .36, .24, z, .075, .44, .34);
    box(M.seatPaint, x + sx * width * .36, .66, z - .13, .055, .46, .055);
  }
  for (let i = 0; i < 3; i++) box(M.seat, x, .46, z - .12 + i * .12, width, .07, .095);
  for (let i = 0; i < 2; i++) box(M.cushion, x, .65 + i * .13, z - .14, width - .08, .085, .045);
  if (B) for (const sx of [-1, 1]) box(M.brass, x + sx * width * .42, .48, z - .12, .035, .08, .10);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 8, res: .5 });
  cylinder(M.trim, x, .305 * scale, z, .175 * scale, .035 * scale, { seg: 8, res: .5 });
  cylinder(M.dark, x, .325 * scale, z, .13 * scale, .012, { seg: 8, res: .5 });
  box(M.post, x, .52 * scale, z, .026, .40 * scale, .026);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .25, y = .63 * scale + (i % 2) * .08 * scale;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .10 * scale, y, z + Math.sin(a) * .08 * scale,
      .20 * scale, .15 * scale, .13 * scale, .025, soft);
    transform(p, { rotY: i * 47, about: [x, y, z] });
  }
  cylinder(M.life, x + .12 * scale, .51 * scale, z + .02 * scale, .075 * scale, .025, { axis: 'z', seg: 10, res: .5 });
  cylinder(M.trim, x + .12 * scale, .51 * scale, z + .04 * scale, .045 * scale, .012, { axis: 'z', seg: 8, res: .5 });
}

function interior(M, f, p) {
  const { x, bodyZ: z, bodyBack: back, bodyW: w, eave, row } = f;
  // Two island waiting benches and a small ticket counter stay inside the original roof shell.
  bench(M, x - 1.40, z + .42, 1.72, f.B);
  bench(M, x + 1.40, z - .66, 1.72, f.B);
  bench(M, x - 1.25, z - 1.72, 1.58, f.B);
  box(M.trim, x + w * .27, .60, back + .65, 1.48, .95, .54);
  box(M.seat, x + w * .27, 1.10, back + .65, 1.56, .08, .60);
  box(M.door, x + w * .27, .91, back + .36, 1.02, .38, .035);
  for (const sx of [-1, 0, 1]) box(M.brass, x + w * .27 + sx * .35, .96, back + .335, .035, .08, .02);
  box(M.dark, x, 1.86, back + .17, 1.68, .67, .075);
  atlas(M.labels, f.kind === 'dock' ? SMALL_LABELS.sailing : SMALL_LABELS.island,
    x, 1.86, back + .215, 1.53, .53);
  // Three warm pendants hang below the roof where the source cut-away shows the hall interior.
  const zLight = z + .62, rise = row.h - eave, roofY = row.h - rise * Math.abs(zLight - f.roofZ) / (f.roofD / 2);
  for (const sx of [-1, 0, 1]) {
    const px = x + sx * 1.72, stem = .24;
    cylinder(M.dark, px, roofY - stem / 2, zLight, .018, stem, { seg: 6, res: .5 });
    box(M.dark, px, roofY - stem - .025, zLight, .23, .07, .23);
    box(M.lamp, px, roofY - stem - .105, zLight, .17, .11, .17);
  }
}

function wallFrontWindows(M, p) {
  for (let i = 0; i < p.winXs.length; i++) window(M, p.winXs[i], (p.sill + p.head) / 2,
    p.frontWallZ, p.winW, p.head - p.sill, i);
}

function porchFurniture(M, f) {
  const edge = f.row.d / 2, gap = f.row.entrance.x;
  bench(M, f.x - f.bodyW * .31, edge - .78, 1.28, f.B);
  plant(M, -f.row.w * .39, edge - .58, .82);
  plant(M, f.row.w * .39, edge - .57, .75);
  // A compact life ring, route board and bicycle stand make the boarding apron legible.
  const rx = f.x - f.bodyW * .35, rz = f.bodyFront + .42;
  cylinder(M.life, rx, 1.32, rz, .28, .08, { axis: 'z', seg: 12, res: .5 });
  cylinder(M.glass, rx, 1.32, rz + .047, .19, .015, { axis: 'z', seg: 12, res: .5 });
  for (const a of [0, 90, 180, 270]) {
    const q = a * Math.PI / 180;
    box(M.trim, rx + Math.cos(q) * .22, 1.32 + Math.sin(q) * .22, rz + .052, .13, .05, .016);
  }
  const bx = f.x + f.bodyW * .33, bz = edge - .72;
  box(M.railMetal, bx, .035, bz, .88, .07, .18);
  for (const sx of [-1, 1]) {
    box(M.railMetal, bx + sx * .28, .24, bz, .045, .38, .045);
    const top = box(M.railMetal, bx + sx * .28, .40, bz, .045, .20, .045);
    transform(top, { rotZ: sx * 20, about: [bx + sx * .28, .4, bz] });
  }
  box(M.steel, gap + 1.42, 1.62, f.row.d / 2 - .50, .67, .88, .12);
  box(M.dark, gap + 1.42, 1.62, f.row.d / 2 - .43, .57, .68, .018);
  atlas(M.labels, SMALL_LABELS.boarding, gap + 1.42, 1.62, f.row.d / 2 - .416, .51, .60);
  for (const sx of [-1, 1]) box(M.post, gap + 1.42 + sx * .23, .30, f.row.d / 2 - .50, .07, .52, .08);
}

export async function makeWaitingHall(row, kind) {
  const B = row.h > 3.6, f = hallForm(row, B, kind), { materials, M } = makeMaterials(B, kind);
  const p = wallShell(M, f);
  roof(M, f, row.h);
  canopy(M, f);
  wallFrontWindows(M, p);
  innerDoor(M, p, f);
  mainSign(M, f);
  entrance(M, row, f, p);
  interior(M, f, p);
  porchFurniture(M, f);
  utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
