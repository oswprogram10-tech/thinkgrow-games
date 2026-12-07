import { box, cylinder, decal, allParts } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const c = (hex) => hex;
const quad = (material, points) => {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const P = points.flat(), N = points.flatMap(() => normal), U = points.flatMap((p) => [p[0], p[2]]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: P, normals: N, uvs: U, indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } };
  allParts().push(part);
  return part;
};

function roofSlab(M, top, thickness = 0.055, material = M.roof) {
  const bottom = top.map(([x, y, z]) => [x, y - thickness, z]);
  quad(material, top);
  quad(material, [...bottom].reverse());
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    quad(material, [top[i], top[j], bottom[j], bottom[i]]);
  }
}

// Gable end profiles use the original low eaves and ridge, with the ridge running left-right.
function gableX(M, x0, x1, z0, z1, eave, ridge, gableMat = M.wall) {
  const zm = (z0 + z1) / 2;
  roofSlab(M, [[x0, eave, z1], [x1, eave, z1], [x1, ridge, zm], [x0, ridge, zm]]);
  roofSlab(M, [[x1, eave, z0], [x0, eave, z0], [x0, ridge, zm], [x1, ridge, zm]]);
  quad(gableMat, [[x0, eave, z0], [x0, eave, z1], [x0, ridge, zm]]);
  quad(gableMat, [[x1, eave, z1], [x1, eave, z0], [x1, ridge, zm]]);
}

// The tall attic farmhouse uses the original barn-like double pitch: a steep lower break and a shallow upper shoulder.
function barnRoofX(M, x0, x1, z0, z1, eave, ridge) {
  const zm = (z0 + z1) / 2, run = (z1 - z0) / 2, breakRun = Math.min(.92, run * .43);
  const zf = zm + breakRun, zb = zm - breakRun, by = eave + (ridge - eave) * .70;
  roofSlab(M, [[x0, eave, z1], [x1, eave, z1], [x1, by, zf], [x0, by, zf]]);
  roofSlab(M, [[x0, by, zf], [x1, by, zf], [x1, ridge, zm], [x0, ridge, zm]]);
  roofSlab(M, [[x1, eave, z0], [x0, eave, z0], [x0, by, zb], [x1, by, zb]]);
  roofSlab(M, [[x1, by, zb], [x0, by, zb], [x0, ridge, zm], [x1, ridge, zm]]);
  const endShape = (x) => [[x, eave, z0], [x, eave, z1], [x, by, zf], [x, ridge, zm], [x, by, zb]];
  quad(M.wall, endShape(x0)); quad(M.wall, endShape(x1).reverse());
}

function barnRoofZ(M, x0, x1, z0, z1, eave, ridge) {
  // As in the original gambrel: a steep lower slope over the outer ~0.55 m rising most of the way, then a shallow
  // upper slope to the ridge (main review).
  const xm = (x0 + x1) / 2, run = (x1 - x0) / 2, breakRun = run - .55;
  const xl = xm - breakRun, xr = xm + breakRun, by = eave + (ridge - eave) * .62;
  roofSlab(M, [[x0, eave, z0], [x0, eave, z1], [xl, by, z1], [xl, by, z0]]);
  roofSlab(M, [[xl, by, z0], [xl, by, z1], [xm, ridge, z1], [xm, ridge, z0]]);
  roofSlab(M, [[xr, by, z0], [xr, by, z1], [x1, eave, z1], [x1, eave, z0]]);
  roofSlab(M, [[xm, ridge, z0], [xm, ridge, z1], [xr, by, z1], [xr, by, z0]]);
  const endShape = (z) => [[x0, eave, z], [x1, eave, z], [xr, by, z], [xm, ridge, z], [xl, by, z]];
  quad(M.wall, endShape(z0).reverse()); quad(M.wall, endShape(z1));
}

// Cross-gable wing, with ridge running front-to-back.
function gableZ(M, x0, x1, z0, z1, eave, ridge) {
  const xm = (x0 + x1) / 2;
  roofSlab(M, [[x0, eave, z0], [x0, eave, z1], [xm, ridge, z1], [xm, ridge, z0]], .055, M.clay);
  roofSlab(M, [[xm, ridge, z0], [xm, ridge, z1], [x1, eave, z1], [x1, eave, z0]], .055, M.clay);
  quad(M.wall, [[x1, eave, z0], [x0, eave, z0], [xm, ridge, z0]]);
  quad(M.wall, [[x0, eave, z1], [x1, eave, z1], [xm, ridge, z1]]);
}

// The modern farmhouse wing keeps its four sloping hips instead of gable ends.
function hippedZ(M, x0, x1, z0, z1, eave, ridge) {
  const xm = (x0 + x1) / 2, halfW = (x1 - x0) / 2;
  const hipFront = Math.min(z1 - .08, z1 - halfW), hipBack = Math.max(z0 + .08, z0 + halfW);
  roofSlab(M, [[x0, eave, z0], [x0, eave, z1], [xm, ridge, hipFront], [xm, ridge, hipBack]], .055, M.clay);
  roofSlab(M, [[xm, ridge, z0 + halfW], [xm, ridge, z1 - halfW], [x1, eave, z1], [x1, eave, z0]], .055, M.clay);
  roofSlab(M, [[x0, eave, z1], [x1, eave, z1], [xm, ridge, hipFront]], .055, M.clay);
  roofSlab(M, [[x1, eave, z0], [x0, eave, z0], [xm, ridge, hipBack]], .055, M.clay);
}

function local(x, y, z, turn, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) {
    for (let i = 0; i < p.positions.length; i += 3) {
      let [a, b, d] = p.positions.slice(i, i + 3);
      const r = turn * Math.PI / 180;
      [a, d] = [a * Math.cos(r) + d * Math.sin(r), -a * Math.sin(r) + d * Math.cos(r)];
      p.positions[i] = a + x; p.positions[i + 1] = b + y; p.positions[i + 2] = d + z;
      let [nx, ny, nz] = p.normals.slice(i, i + 3);
      [nx, nz] = [nx * Math.cos(r) + nz * Math.sin(r), -nx * Math.sin(r) + nz * Math.cos(r)];
      p.normals[i] = nx; p.normals[i + 1] = ny; p.normals[i + 2] = nz;
    }
    if (p.box) {
      const old = p.box;
      const corners = [];
      for (const xx of [old.min[0], old.max[0]]) for (const yy of [old.min[1], old.max[1]]) for (const zz of [old.min[2], old.max[2]]) {
        const r = turn * Math.PI / 180;
        corners.push([xx * Math.cos(r) + zz * Math.sin(r) + x, yy + y, -xx * Math.sin(r) + zz * Math.cos(r) + z]);
      }
      p.box = { min: [0, 1, 2].map((k) => Math.min(...corners.map((q) => q[k]))), max: [0, 1, 2].map((k) => Math.max(...corners.map((q) => q[k]))) };
    }
  }
}

function windowUnit(M, x, y, z, w, h, turn = 0, accent = false) {
  local(x, y, z, turn, () => {
    // Flat, opaque jade glazing sits just proud of the plaster; the timber frame is a separate layer.
    box(M.glass, 0, 0, .055, w - .12, h - .12, .025);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .035), 0, .075, .07, h, .07);
    for (const s of [-1, 1]) box(M.trim, 0, s * (h / 2 - .035), .075, w, .07, .07);
    box(M.trim, 0, 0, .099, .035, h - .12, .025);
    box(M.trim, 0, 0, .101, w - .12, .035, .026);
    box(M.cream, 0, -h / 2 - .045, .045, w + .16, .09, .10);
    if (accent) {
      box(M.wood, 0, -h / 2 - .13, .14, w + .08, .08, .28);
      for (let i = -1; i <= 1; i++) box(M.leaf, i * .17, -h / 2 - .045, .15, .06, .17, .08);
    } else {
      box(M.curtain, -w * .36, 0, .091, .09, h - .18, .018);
      box(M.curtain, w * .36, 0, .091, .09, h - .18, .018);
    }
  });
}

function door(M, row, wallZ, porchFront, width = .86) {
  const { x, z } = row.entrance;
  // Short solid jambs lead back from the marked threshold to the front wall.
  const passage = Math.max(0, wallZ - z);
  if (passage > .06) {
    for (const s of [-1, 1]) box(M.wood, x + s * (width / 2 + .015), 1.02, z + passage / 2, .065, 1.92, passage);
  }
  const face = z + .035;
  box(M.wood, x, 1.045, face, width + .12, 2.09, .09);
  box(M.door, x, 1.02, face + .056, width - .08, 1.91, .035);
  for (const s of [-1, 1]) box(M.brass, x + s * .24, 1.02, face + .079, .025, 1.70, .018);
  box(M.brass, x + .25, 1.02, face + .104, .055, .055, .025);
  box(M.brass, x + .25, .88, face + .105, .025, .05, .02);
  box(M.brass, x + .25, 1.14, face + .105, .025, .05, .02);
  box(M.stone, x, .055, z + .06, width + .28, .11, .48);
  box(M.cream, x, .135, z + .04, width + .16, .06, .4);
  box(M.lamp, x - width * .72, 1.65, wallZ + .08, .15, .2, .12);
  box(M.dark, x - width * .72, 1.78, wallZ + .08, .2, .035, .15);
  box(M.cream, x + width * .72, 1.54, wallZ + .075, .24, .16, .04);
  decal(M.number, x + width * .72, 1.54, wallZ + .102, .19, .105, '+z');
  if (porchFront > row.d / 2 + .001) throw new Error('porch extends beyond footprint');
}

function planter(M, x, z, flower = false) {
  box(M.wood, x, .24, z, .5, .28, .34);
  box(M.soil, x, .39, z, .45, .035, .29);
  for (let i = -1; i <= 1; i++) {
    box(M.leaf, x + i * .14, .53 + (i === 0 ? .04 : 0), z, .13, .31, .16);
    if (flower) cylinder(M.flower, x + i * .14, .72 + (i === 0 ? .04 : 0), z, .055, .05, { seg: 8, res: 8 });
  }
}

function acUnit(M, x, y, z, turn) {
  local(x, y, z, turn, () => {
    box(M.trim, 0, 0, .1, .68, .43, .2);
    box(M.steel, 0, -.02, .209, .48, .23, .025);
    for (let i = -2; i <= 2; i++) box(M.dark, i * .075, -.02, .226, .018, .19, .014);
    box(M.cream, 0, -.25, .12, .78, .05, .28);
  });
}

function commonMaterials(B) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', 'warm plaster', B ? [.96, .87, .70, 1] : [.96, .87, .68, 1]);
  add('roof', 'deep slate', [.09, .13, .15, 1]);
  add('glass', 'jade glazing', B ? [.27, .57, .55, 1] : [.30, .61, .58, 1]);
  add('trim', 'ivory trim', [.96, .91, .79, 1]);
  add('post', 'painted timber', [.22, .13, .085, 1]);
  add('door', 'door green', B ? [.07, .24, .20, 1] : [.08, .29, .22, 1]);
  add('brass', 'aged brass', [.68, .43, .14, 1]);
  add('wood', 'wood deck', B ? [.70, .43, .22, 1] : [.76, .54, .28, 1]);
  add('stone', 'stone and drain', [.62, .57, .47, 1]);
  add('curtain', 'warm curtain', B ? [.84, .70, .50, 1] : [.91, .77, .48, 1]);
  add('leaf', 'leaf green', B ? [.27, .42, .20, 1] : [.32, .48, .22, 1]);
  add('soil', 'garden soil', [.23, .15, .09, 1]);
  add('flower', 'flower color', B ? [.84, .30, .18, 1] : [.91, .67, .18, 1]);
  add('board', 'ochre signboard', [.69, .43, .19, 1]);
  add('clay', 'terracotta roof', [.59, .25, .17, 1]);
  add('porch', 'porch teal', [.25, .45, .45, 1]);
  add('lamp', 'warm lantern glass', [1, .72, .26, 1]);
  add('dark', 'dark fittings', [.20, .23, .21, 1]);
  add('steel', 'painted metal', [.43, .46, .44, 1]);
  add('number', 'house number', [1, 1, 1, 1], { texture: 1 });
  add('sign', 'Korean farm sign', [1, 1, 1, 1], { texture: 0 });
  M.cream = M.trim;
  return { materials, M };
}

export async function makeFarm(row) {
  const B = row.short.includes('-010-'), { materials, M } = commonMaterials(B);
  const tex = await labelTexture([
    { text: B ? '현대 채광 농가' : '저장 다락 농가', size: 48, color: B ? '#fff1cb' : '#365244' },
    { text: B ? '햇살과 바람이 드는 집' : '농촌 생활 · 12-3', size: 22, color: B ? '#e4c986' : '#fff0c8' },
  ], { width: 520, height: 140, paper: B ? '#28574d' : '#c19656', border: B ? '#d7b76d' : '#865f31', radius: 12, out: [512, 160] });
  const numberTex = await labelTexture([{ text: '12-3', size: 36, color: '#28463b' }],
    { width: 180, height: 96, paper: '#fff4d7', border: '#c69d53', out: [128, 64] });
  const textures = [tex, numberTex];

  if (!B) {
    const left = -row.w / 2, right = row.w / 2, back = -row.d / 2, front = 1.40, roofFront = 1.68, eave = 2.64, ridge = row.h;
    const bodyLeft = left + .18, bodyRight = right - .18, bodyBack = back + .03;
    const bodyWidth = bodyRight - bodyLeft, bodyDepth = front - bodyBack, bodyZ = (front + bodyBack) / 2;

    // Main two-storey farmhouse and its steep attic gable remain the dominant silhouette.
    box(M.stone, 0, .12, bodyZ, bodyWidth + .12, .24, bodyDepth + .04);
    box(M.wall, 0, (eave + .18) / 2, bodyZ, bodyWidth, eave - .18, bodyDepth);
    // Keep the entrance opening clear in the front wall; the door is at the catalog marker.
    const doorW = .98, doorX = row.entrance.x;
    const segL = doorX - doorW / 2 - bodyLeft, segR = bodyRight - (doorX + doorW / 2);
    box(M.wall, bodyLeft + segL / 2, (eave + .18) / 2, front + .012, segL, eave - .18, .045);
    box(M.wall, doorX + doorW / 2 + segR / 2, (eave + .18) / 2, front + .012, segR, eave - .18, .045);
    box(M.wall, doorX, 2.35, front + .012, doorW, .58, .045);
    barnRoofZ(M, left, right, back, roofFront, eave, ridge);

    // Original full-width slate veranda canopy, kept low and on its slim timber posts.
    const porchZ = (front + row.d / 2) / 2, porchD = row.d / 2 - front;
    box(M.wood, 0, .14, porchZ, row.w - .28, .22, porchD);
    box(M.roof, 0, 2.32, porchZ, row.w - .12, .15, porchD);
    for (const x of [left + .22, right - .22]) box(M.post, x, 1.20, row.d / 2 - .18, .10, 2.22, .10);
    box(M.post, 0, 2.37, row.d / 2 - .14, row.w - .16, .12, .11);
    // Keep the broad ochre fascia band above the porch, with the name centered on it.
    box(M.board, 0, 2.90, roofFront + .04, row.w - .58, .46, .08);
    decal(M.sign, 0, 2.90, roofFront + .084, 2.64, .36, '+z');

    // Deep green entrance leaf, stepped stone threshold and warm wall lantern.
    door(M, row, front, row.d / 2, .86);
    for (const x of [-1.45, 1.45]) windowUnit(M, x, 1.18, front + .025, .82, .86, 0, true);
    for (const x of [-.92, .92]) windowUnit(M, x, 3.52, roofFront + .025, .50, .48, 0, false);
    for (const side of [-1, 1]) {
      const x = side * (bodyWidth / 2 - .01);
      for (const z of [-1.42, .58]) windowUnit(M, x, 1.10, z, .82, .86, side * 90, false);
      for (const z of [-1.38, .48]) windowUnit(M, x, 2.07, z, .72, .69, side * 90, false);
    }
    for (const x of [-1.48, 1.48]) windowUnit(M, x, 1.20, bodyBack + .09, .72, .78, 180, false);
    // Lived-in porch planters, a short bench and a drain run on both rear corners.
    planter(M, -1.74, porchZ - .05, true); planter(M, 1.72, porchZ - .05, false);
    box(M.wood, 1.16, .49, porchZ, .92, .08, .28);
    for (const x of [0.82, 1.50]) box(M.post, x, .27, porchZ, .06, .42, .24);
    for (const side of [-1, 1]) {
      const x = side * (bodyWidth / 2 - .08);
      cylinder(M.stone, x, 1.34, back + .07, .045, 2.58, { seg: 8, res: 8 });
      box(M.stone, x, .09, back + .12, .09, .10, .18);
    }
    // A low vent cap emerges from the rear roof slope without changing the ridge height.
    cylinder(M.stone, -.72, 3.29, back + .66, .075, .26, { seg: 8, res: 8 });
    cylinder(M.roof, -.72, 3.44, back + .66, .13, .045, { seg: 8, res: 8 });
  } else {
    const left = -row.w / 2, right = row.w / 2, back = -row.d / 2, front = 1.88;
    const mainLeft = left + .18, mainRight = .76, bodyBack = back + .06, mainW = mainRight - mainLeft;
    const mainFront = front, mainZ = (mainFront + bodyBack) / 2, mainD = mainFront - bodyBack;
    const eave = 2.70, wingEave = 2.12, wingRidge = 2.98;

    // The altered farmhouse keeps its broad slate main roof and the perpendicular clay-roofed wing.
    box(M.stone, (mainLeft + mainRight) / 2, .11, mainZ, mainW - .04, .22, mainD + .12);
    const wingLeft = mainRight - .16, wingRight = right, wingWallRight = right - .18, wingBack = -1.96, wingFront = front;
     box(M.stone, (wingLeft + right) / 2, .105, (wingBack + wingFront) / 2,
       right - wingLeft, .21, wingFront - wingBack + .10);
    box(M.wall, (wingLeft + wingWallRight) / 2, (wingEave + .18) / 2, (wingBack + wingFront) / 2,
      wingWallRight - wingLeft, wingEave - .18, wingFront - wingBack);

    // Front entry is recessed from the footprint marker with solid plaster-and-timber jambs.
    const doorW = .96, dx = row.entrance.x;
    const doorLeft = dx - doorW / 2, doorRight = dx + doorW / 2, passageDepth = .48;
    const innerZ = front - passageDepth, coreDepth = innerZ - bodyBack, passageZ = (innerZ + front) / 2;
    box(M.wall, (mainLeft + mainRight) / 2, (eave + .18) / 2, (bodyBack + innerZ) / 2,
      mainW, eave - .18, coreDepth);
    box(M.wall, (mainLeft + doorLeft) / 2, (eave + .18) / 2, passageZ,
      doorLeft - mainLeft, eave - .18, passageDepth);
    box(M.wall, (doorRight + mainRight) / 2, (eave + .18) / 2, passageZ,
      mainRight - doorRight, eave - .18, passageDepth);
    box(M.wall, dx, (2.10 + eave) / 2, passageZ, doorW, eave - 2.10, passageDepth);
    gableX(M, left, mainRight, back, row.d / 2, eave, row.h, M.roof); // slate gable ends, as in the original
    hippedZ(M, wingLeft, wingWallRight, wingBack, wingFront, wingEave, wingRidge);

    // Front porch remains a distinct turquoise lean-to canopy on its original narrow posts.
    const porchZ = row.d / 2 - .37, porchD = .62;
    box(M.wood, dx, .13, porchZ - .06, 2.45, .20, .72);
    box(M.porch, dx, 2.27, porchZ, 2.55, .14, porchD);
    for (const x of [dx - 1.12, dx + 1.12]) box(M.post, x, 1.20, row.d / 2 - .12, .085, 2.20, .085);
    box(M.post, dx, 2.38, row.d / 2 - .12, 2.58, .10, .09);
    box(M.door, dx, 2.56, row.d / 2 - .13, 2.30, .40, .07);
    decal(M.sign, dx, 2.56, row.d / 2 - .082, 2.18, .32, '+z');
    door(M, row, front, row.d / 2, .84);

    // The continuous teal clerestory strip sits directly above the front porch roof.
    const skyW = 2.42, skyH = .20, skyY = 2.54, skyZ = row.d / 2 - .055;
    box(M.glass, dx, skyY, skyZ, skyW - .08, skyH - .08, .025);
    for (const s of [-1, 1]) box(M.trim, dx + s * (skyW / 2 - .0225), skyY, skyZ + .025, .045, skyH, .06);
    for (const s of [-1, 1]) box(M.trim, dx, skyY + s * (skyH / 2 - .0225), skyZ + .025, skyW, .045, .06);
    // Lower windows and the upper side glazing retain the original home's rhythm.
    for (const x of [-2.05, .12]) windowUnit(M, x, 1.13, front + .025, .72, .82, 0, true);
    for (const z of [-1.64, -.30, 1.02]) windowUnit(M, mainLeft - .055, 1.12, z, .76, .82, -90, false);
    for (const z of [-1.48, .40]) windowUnit(M, mainLeft - .055, 2.05, z, .68, .52, -90, false);
    for (const z of [-1.28, .82]) windowUnit(M, wingWallRight + .055, 1.14, z, .68, .78, 90, false);
    for (const x of [-2.05, -.45]) windowUnit(M, x, 1.10, bodyBack + .09, .75, .78, 180, false);
    for (const x of [1.26, 2.12]) windowUnit(M, x, 1.14, front + .025, .62, .74, 0, false);

    planter(M, -2.11, 1.85, true); planter(M, .02, 1.86, false);
    // Back-side air conditioner, twin rain leaders and slim ridge-side vents.
    acUnit(M, mainLeft + .28, 1.63, -.78, -90);
    for (const x of [mainLeft + .10, mainRight - .12]) {
      cylinder(M.stone, x, 1.35, back + .08, .04, 2.62, { seg: 8, res: 8 });
      box(M.stone, x, .09, back + .14, .09, .10, .16);
    }
    cylinder(M.stone, 1.78, 3.48, -.92, .065, .20, { seg: 8, res: 8 });
    cylinder(M.roof, 1.78, 3.59, -.92, .12, .04, { seg: 8, res: 8 });
    box(M.wood, -1.72, .52, 1.48, .92, .08, .28);
    for (const x of [-2.04, -1.40]) box(M.post, x, .29, 1.48, .06, .42, .24);
  }

  return { materials, textures, bake: { strength: .15 } };
}
