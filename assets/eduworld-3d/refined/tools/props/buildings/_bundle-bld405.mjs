import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { houseSigns } from './_bundle-bld405-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1, indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function ellipsoid(material, x, y, z, rx, ry, rz, segments = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const elevation = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= segments; j++) {
      const azimuth = j / segments * Math.PI * 2;
      const n = [Math.cos(elevation) * Math.cos(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.sin(azimuth)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / segments, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < segments; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (segments + 1) + j;
      indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
    }
    const k = 1 + 2 * (segments + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function beamBetween(material, a, b, thickness, depth = thickness) {
  const delta = b.map((v, i) => v - a[i]), length = Math.hypot(...delta);
  const part = box(material, 0, 0, 0, thickness, length, depth);
  const rotX = Math.asin(delta[2] / length) * 180 / Math.PI;
  const rotZ = Math.atan2(-delta[0], delta[1]) * 180 / Math.PI;
  transform(part, { rotX, rotZ, move: a.map((v, i) => (v + b[i]) / 2) });
}

function atlas(material, x, y, z, w, h, rect, facing = '+z', textureSize = [256, 128]) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / textureSize[1] : (u + n * rw) / textureSize[0]);
  return p;
}

function gableRoof(M, cx, cz, width, depth, eave, ridge) {
  const x0 = cx - width / 2, x1 = cx + width / 2, z0 = cz - depth / 2, z1 = cz + depth / 2;
  // The two slate slopes and triangular gable ends retain the original low gabled silhouette.
  face(M.roof, [[x0, eave, z1], [x1, eave, z1], [x1, ridge, cz], [x0, ridge, cz]]);
  face(M.roof, [[x1, eave, z0], [x0, eave, z0], [x0, ridge, cz], [x1, ridge, cz]]);
  face(M.wall, [[x0, eave, z1], [x1, eave, z1], [cx, ridge, cz]]);
  face(M.wall, [[x1, eave, z0], [x0, eave, z0], [cx, ridge, cz]]);
  box(M.roofEdge, cx, eave, z1, width, .1, .085);
  box(M.roofEdge, cx, eave, z0, width, .1, .085);
  cylinder(M.roofEdge, cx, ridge, cz, .045, width, { axis: 'x', seg: 8, res: 8 });
}

function pane(M, x, y, z, w, h, facing = '+z') {
  const turn = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  const first = allParts().length;
  box(M.glass, 0, 0, .022, w - .12, h - .12, .022);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .035), 0, .06, .07, h, .07);
    box(M.trim, 0, s * (h / 2 - .035), .06, w - .12, .07, .07);
  }
  box(M.trim, 0, 0, .074, .035, h - .12, .025);
  box(M.trim, 0, 0, .076, w - .12, .035, .025);
  box(M.trim, 0, -h / 2 - .012, .085, w + .1, .075, .15);
  // A few crisp interior silhouettes sit in the glazing, like curtains and a sill plant.
  box(M.curtain, -w * .31, 0, .039, .055, h - .2, .014);
  box(M.curtain, w * .31, .02, .039, .055, h - .2, .014);
  box(M.interior, 0, -h * .27, .043, w * .37, .075, .022);
  for (const p of allParts().slice(first)) transform(p, { rotY: turn, move: [x, y, z] });
}

function signAndEntry(M, row, f, B, tex) {
  const { x } = row.entrance, front = f.front, doorW = B ? .72 : .70;
  const floor = B ? 2.51 : 2.4, doorH = B ? .91 : 1.23, doorY = floor + doorH / 2;
  const wallZ = front + .018;
  // Recessed dark door, light jambs, brass latch, threshold, warm wall lamp, and a floating Korean sign.
  box(M.trim, x - doorW / 2 - .045, doorY, wallZ + .015, .07, doorH + .1, .09);
  box(M.trim, x + doorW / 2 + .045, doorY, wallZ + .015, .07, doorH + .1, .09);
  box(M.trim, x, floor + doorH + .06, wallZ + .015, doorW + .16, .08, .09);
  box(M.door, x, doorY, wallZ + .048, doorW, doorH, .045);
  box(M.glass, x - doorW * .23, doorY + .08, wallZ + .076, doorW * .25, doorH * .51, .012);
  box(M.brass, x + doorW * .29, doorY, wallZ + .086, .025, .17, .025);
  cylinder(M.brass, x + doorW * .29, doorY, wallZ + .104, .038, .018, { axis: 'z', seg: 8, res: 4 });
  box(M.stone, x, floor + .045, front + .16, doorW + .24, .09, .34);
  box(M.trim, x + doorW / 2 + .24, floor + .73, wallZ + .09, .16, .22, .12);
  box(M.lamp, x + doorW / 2 + .24, floor + .73, wallZ + .16, .105, .14, .035);
  box(M.dark, x + doorW / 2 + .24, floor + .86, wallZ + .12, .2, .035, .16);
  atlas(M.labels, x, floor + doorH + (B ? .38 : .31), wallZ + .03, 1.55, .39, [0, 0, 256, 80]);
  atlas(M.labels, x - doorW / 2 - .18, floor + .27, wallZ + .04, .46, .14, [0, 87, 116, 41]);
  // Mail slot and an illuminated round doorbell are visibly offset from the leaf.
  box(M.brass, x, floor + .24, wallZ + .08, .16, .025, .015);
  cylinder(M.lamp, x - doorW / 2 + .09, floor + .67, wallZ + .095, .035, .018, { axis: 'z', seg: 8, res: 4 });
}

function stairAndPorch(M, row, B, f) {
  const { x } = row.entrance, floor = B ? 2.51 : 2.4, n = B ? 14 : 13;
  const rise = floor / n, tread = B ? .15 : .15, maxZ = row.d / 2;
  const frontDeck = B ? 1.32 : 1.72;
  // Raised timber veranda and its open stair approach; the lower tread terminates at the catalog entrance marker.
  box(M.deck, f.cx, floor - .04, (frontDeck + f.deckBack) / 2, f.deckW, .08, frontDeck - f.deckBack);
  for (let i = 0; i < n; i++) {
    const z = maxZ - tread / 2 - (n - 1 - i) * tread;
    box(M.step, x, rise * (i + .5), z, .78, rise, tread);
  }
  const railBottomZ = maxZ - .22, railTopZ = frontDeck - .12;
  for (const side of [-1, 1]) {
    const rx = x + side * .55;
    beamBetween(M.wood, [rx, .34, railBottomZ], [rx, floor + .22, railTopZ], .065, .065);
    for (let i = 0; i < 5; i++) {
      const t = (i + 1) / 6, y = .34 + (floor - .12) * t, z = railBottomZ + (railTopZ - railBottomZ) * t;
      box(M.wood, rx, y, z, .055, .12, .055);
    }
  }
  // Front and side guardrails leave a deliberate stair opening; their square sections echo the original posts.
  const edgeX = f.cx + f.deckW / 2 - .055, rear = f.back + .05;
  for (const side of [-1, 1]) {
    const xx = f.cx + side * (f.deckW / 2 - .055);
    box(M.wood, xx, floor + .52, (frontDeck + rear) / 2, .075, .075, frontDeck - rear);
    box(M.wood, xx, floor + .21, (frontDeck + rear) / 2, .065, .065, frontDeck - rear);
    for (let i = 0; i <= 10; i++) {
      const z = rear + (frontDeck - rear) * i / 10;
      box(M.rail, xx, floor + .36, z, .045, .58, .045);
    }
  }
  for (const [a, b] of [[f.cx - f.deckW / 2 + .04, x - .48], [x + .48, f.cx + f.deckW / 2 - .04]]) {
    if (b <= a) continue;
    const mid = (a + b) / 2, width = b - a;
    box(M.wood, mid, floor + .52, frontDeck, width, .075, .075);
    box(M.wood, mid, floor + .21, frontDeck, width, .065, .065);
    const count = Math.max(1, Math.floor(width / .27));
    for (let i = 0; i <= count; i++) box(M.rail, a + width * i / count, floor + .36, frontDeck, .045, .58, .045);
  }
  // A bench and ceramic planters make the high landing read as a lived-in Korean home.
  const bx = f.cx - f.deckW * .31, bz = frontDeck - .48;
  for (const side of [-1, 1]) box(M.dark, bx + side * .34, floor + .22, bz, .055, .44, .29);
  for (let i = 0; i < 3; i++) box(M.deck, bx, floor + .46, bz - .09 + i * .09, .82, .055, .075);
  for (const px of [f.cx - f.deckW / 2 + .23, f.cx + f.deckW / 2 - .23]) {
    cylinder(M.pot, px, floor + .17, frontDeck - .28, .13, .28, { seg: 8, res: 5 });
    cylinder(M.trim, px, floor + .31, frontDeck - .28, .145, .035, { seg: 8, res: 5 });
    box(M.leaf, px, floor + .49, frontDeck - .28, .2, .34, .2);
    box(M.flower, px - .05, floor + .61, frontDeck - .28, .08, .09, .08);
  }
  return { edgeX };
}

function wallDetails(M, f, B) {
  const wallH = B ? 1.25 : 1.8, base = B ? 2.55 : 2.4, front = f.front;
  const centers = B ? [-1.02, 1.02] : [-.48, 1.53];
  for (const x of centers) pane(M, x, base + wallH * .57, front + .026, .71, .72);
  for (const z of [f.cz - f.bodyD * .22, f.cz + f.bodyD * .2]) pane(M, f.right + .025, base + wallH * .56, z, .71, .72, '+x');
  for (const x of [-f.bodyW * .27 + f.cx, f.bodyW * .27 + f.cx]) pane(M, x, base + wallH * .56, f.back - .025, .7, .72, '-z');
  // Roof eaves, fascia, gutters and paired downpipes keep the house edges finished.
  const top = B ? 3.8 : 4.2;
  box(M.roofEdge, f.cx, top + .025, f.front + .03, f.bodyW + .06, .075, .07);
  box(M.roofEdge, f.cx, top + .025, f.back - .03, f.bodyW + .06, .075, .07);
  for (const side of [-1, 1]) {
    const px = f.cx + side * (f.bodyW / 2 - .08), pz = f.back - .01;
    cylinder(M.pipe, px, (top + 2.27) / 2, pz, .035, top - 2.27, { seg: 8, res: 6 });
    for (const y of [.55, 1.6, top - .22]) box(M.dark, px, y, pz + .035, .08, .035, .035);
  }
  // Wall-mounted condenser on the right side, with distinct grille bars and supported brackets.
  const left = f.cx - f.bodyW / 2, acx = left - .16, acy = base + wallH * .57, acz = f.cz - .32;
  for (const z of [-.25, .25]) box(M.dark, left - .05, acy - .22, acz + z, .22, .045, .055);
  box(M.trim, acx, acy, acz, .32, .46, .65);
  cylinder(M.dark, acx - .17, acy, acz - .11, .145, .025, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.metal, acx - .19, acy, acz - .11, .052, .028, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.metal, acx - .183, acy - .15 + i * .075, acz + .22, .018, .026, .16);
  // Small vent stacks stay squat and close to the existing roof profile.
  const ventZ = f.cz - (B ? .87 : 1.23), ventY = B ? 4.11 : 4.43;
  box(M.roofEdge, f.cx + .85, ventY - .1, ventZ, .48, .18, .38);
  cylinder(M.metal, f.cx + .85, ventY + .055, ventZ, .095, .14, { seg: 8, res: 5 });
  cylinder(M.roofEdge, f.cx + .85, ventY + .13, ventZ, .14, .035, { seg: 8, res: 5 });
}

function treeAndStilts(M, f, row) {
  // Rustic tree trunk rises through the original roof opening, crowned by a broad, faceted canopy.
  const tx = 0, tz = f.cz;
  cylinder(M.treeWood, tx, 3.22, tz, .19, 6.44, { seg: 9, res: 8 });
  beamBetween(M.treeWood, [tx, 5.55, tz], [tx - .62, 6.42, tz + .28], .14, .14);
  beamBetween(M.treeWood, [tx, 5.65, tz], [tx + .63, 6.45, tz - .23], .13, .13);
  ellipsoid(M.leaf, 0, 6.51, tz, row.w / 2, .64, row.d / 2 - Math.abs(tz), 8);
  ellipsoid(M.leaf2, -.18, 6.57, tz + .12, row.w * .31, .48, row.d * .19, 8);
  ellipsoid(M.leaf, .35, 6.50, tz - .18, row.w * .30, .44, row.d * .17, 8);
  // Four stout timber stilts and two extra veranda supports land exactly at ground level.
  const postXs = [f.cx - f.bodyW / 2 + .12, f.cx + f.bodyW / 2 - .12];
  const postZs = [f.back + .18, f.front - .18, f.front + .98];
  for (const x of postXs) for (const z of postZs) {
    const radius = z === postZs[2] ? .075 : .095;
    box(M.treeWood, x, 1.16, z, radius * 2, 2.32, radius * 2);
  }
}

function suspensionFrame(M, row, f) {
  const postX = row.w / 2 - .07, postW = .14, postY = 2.55, postH = 5.1;
  const zBack = -row.d / 2 + .07, zFront = f.front + .42;
  for (const x of [-postX, postX]) for (const z of [zBack, zFront]) {
    box(M.frame, x, postY, z, postW, postH, postW);
    box(M.joint, x, 5.16, z, .14, .12, .14);
    // A narrow foot cuff and paired bolts make each load-bearing leg read as constructed timber.
    box(M.frame, x, .24, z, .14, .12, .14);
    cylinder(M.metal, x + Math.sign(x) * .0575, .34, z, .035, .025, { axis: 'x', seg: 8, res: 4 });
  }
  for (const z of [zBack, zFront]) {
    box(M.frame, 0, 5.21, z, postX * 2 + postW, .14, .14);
    box(M.frame, 0, .18, z, postX * 2 + postW, .16, .14);
  }
  for (const x of [-postX, postX]) box(M.frame, x, 5.15, (zBack + zFront) / 2, .14, .14, zFront - zBack);
  // Tension members descend to the house corners, preserving the suspended-house landmark.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const outerX = sx * (postX - .05), outerZ = sz < 0 ? zBack + .12 : zFront - .08;
    const houseX = sx * (f.bodyW / 2 - .07), houseZ = sz < 0 ? f.back + .1 : f.front - .08;
    beamBetween(M.cable, [outerX, 4.92, outerZ], [houseX, 2.62, houseZ], .045, .045);
    for (const t of [.28, .68]) {
      const x = outerX + (houseX - outerX) * t, y = 4.92 + (2.62 - 4.92) * t, z = outerZ + (houseZ - outerZ) * t;
      cylinder(M.metal, x, y, z, .065, .035, { axis: 'x', seg: 8, res: 4 });
    }
  }
  // The original timber gantry has a square upper crossbar, the catalog height is its clean top.
  box(M.joint, 0, row.h - .035, zBack, .34, .07, .14);
}

function houseMaterials(B) {
  const materials = [], M = {};
  const add = (name, color) => M[name] = materials.push({ name, color }) - 1;
  add('wall', B ? rgba([238, 228, 200]) : rgba([175, 126, 51]));
  add('trim', rgba(B ? P.ivory : [248, 224, 169]));
  add('roof', [.12214, .17789, .20156, 1]);
  add('roofEdge', [.094, .142, .164, 1]);
  add('deck', B ? rgba([173, 126, 85]) : rgba([205, 158, 91]));
  add('wood', B ? [.245, .112, .055, 1] : [.325, .17, .083, 1]);
  add('treeWood', [.31, .16, .08, 1]);
  add('door', B ? [.075, .16, .25, 1] : [.085, .245, .17, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('curtain', B ? rgba(P.sky, .78) : rgba(P.mint, .72));
  add('interior', B ? rgba(P.peach, .82) : rgba(P.butter, .78));
  add('rail', B ? rgba([221, 191, 150]) : rgba([229, 190, 111]));
  add('step', rgba(P.sand)); add('stone', rgba(P.warmGrey));
  add('brass', rgba(P.brass, .78)); add('lamp', rgba(P.butter));
  add('dark', rgba(P.charcoal, .48)); add('metal', rgba(P.steel, .48)); add('pipe', rgba([105, 139, 132], .62));
  add('trimRoof', rgba(P.cream)); add('pot', rgba(P.clay, .76));
  add('leaf', B ? rgba(P.sage, .58) : [.39, .54, .24, 1]);
  add('leaf2', [.47, .60, .30, 1]); add('flower', rgba(P.peach));
  add('frame', [.34, .17, .09, 1]); add('joint', [.43, .25, .14, 1]); add('cable', [.19, .18, .16, 1]);
  M.labels = materials.push({ name: 'Korean house signs', color: [1, 1, 1, 1], texture: 0 }) - 1;
  return { materials, M };
}

function exactBounds(row) {
  const boxes = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(min[k] - expectedMin[k]) > 1e-5 || Math.abs(max[k] - expectedMax[k]) > 1e-5) {
      throw Error(`bld405 exact bounds axis ${k}: ${min[k]}..${max[k]}, expected ${expectedMin[k]}..${expectedMax[k]}`);
    }
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld405 point budget exceeded: ${points}`);
}

export async function makeElevated(row, B) {
  const f = B
    ? { cx: 0, cz: -1.49, bodyW: 3.2, bodyD: 3, deckW: 3.5, back: -2.99, front: .01, right: 1.6 }
    : { cx: row.entrance.x, cz: -1.56, bodyW: 3.39, bodyD: 2.9, deckW: 3.55, back: -3.01, front: -.11, right: 2.22 };
  const { materials, M } = houseMaterials(B);
  const floor = B ? 2.51 : 2.4, wallTop = B ? 3.8 : 4.2;
  const backDeck = B ? -3.05 : -3.08, porchEnd = B ? 1.32 : 1.72;
  f.back = B ? -2.99 : -3.01; f.front = B ? .01 : -.11;
  f.deckBack = backDeck;

  // Raised platform, solid closed walls, pale base band and full room enclosure.
  box(M.stone, f.cx, floor - .13, f.cz, f.deckW, .1, f.bodyD + .16);
  box(M.wall, f.cx, (floor + wallTop) / 2, f.cz, f.bodyW, wallTop - floor, f.bodyD);
  box(M.trim, f.cx, floor + .09, f.cz, f.bodyW + .025, .12, f.bodyD + .025);
  if (B) gableRoof(M, 0, -1.485, 3.6, 2.27, 4.08, 4.65);
  else gableRoof(M, f.cx, f.cz, 3.8, 3.35, 4.2, 5.05);

  // Front, side and rear windows stay as clean jade panes with separate frames and room silhouettes.
  wallDetails(M, f, B);
  signAndEntry(M, row, f, B);
  stairAndPorch(M, row, B, f);
  if (B) suspensionFrame(M, row, f);
  else treeAndStilts(M, f, row);

  // A slim slate canopy over the upper entry, with a warm underside and supported edge.
  const canopyY = floor + (B ? 1.21 : 1.48), canopyZ = f.front + .28;
  box(M.roof, row.entrance.x, canopyY, canopyZ, 1.12, .09, .48);
  for (const side of [-1, 1]) box(M.wood, row.entrance.x + side * .51, canopyY - .22, f.front + .09, .055, .42, .055);
  box(M.lamp, row.entrance.x, canopyY - .075, canopyZ + .05, .34, .025, .18);

  // Compact right-side AC, rear utility bins, wall-mounted house number and two low vents.
  const binZ = f.back - .08;
  for (let i = 0; i < 2; i++) {
    const bx = f.cx + f.bodyW * (.23 + i * .17);
    box(i ? M.leaf : M.door, bx, .22, binZ, .28, .42, .2);
    box(M.dark, bx, .445, binZ, .3, .035, .22);
    box(M.trim, bx, .25, binZ + .105, .11, .06, .012);
  }
  // A metal clothesline bracket and short laundry pole on the open veranda side.
  for (const side of [-1, 1]) {
    const px = f.cx + side * (f.deckW / 2 - .16), pz = porchEnd - .25;
    box(M.wood, px, floor + .79, pz, .045, .78, .045);
  }
  box(M.metal, f.cx, floor + 1.15, porchEnd - .25, f.deckW - .3, .035, .035);

  const textures = await houseSigns(B);
  exactBounds(row);
  return { materials, textures, bake: { strength: .15 } };
}
