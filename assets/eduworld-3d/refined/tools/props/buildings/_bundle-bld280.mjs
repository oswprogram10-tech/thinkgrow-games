import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, MAIN_LABELS, SMALL_LABELS } from './_bundle-bld280-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 0.7 };

function face(material, vertices, repeat = 1.4) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n) || 1; n = n.map(q => q / length);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / repeat, p[axes[1]] / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function roof(M, f) {
  // The low, broad hip roof sits over the enclosed hall; the full-width green
  // passenger canopy remains forward of its eave, as on the source terminal.
  const { x, z, eave, H } = f, W = f.roofW, D = f.roofD;
  const x0 = x - W / 2, x1 = x + W / 2, z0 = f.roofBack, z1 = f.roofFront;
  const ridge = W * 0.56, r0 = x - ridge / 2, r1 = x + ridge / 2;
  const rz = (z0 + z1) / 2;
  face(M.roof, [[x0, eave, z1], [x1, eave, z1], [r1, H, rz], [r0, H, rz]], 1.35);
  face(M.roof, [[x1, eave, z0], [x0, eave, z0], [r0, H, rz], [r1, H, rz]], 1.35);
  face(M.roof, [[x0, eave, z0], [x0, eave, z1], [r0, H, rz]], 1.35);
  face(M.roof, [[x1, eave, z1], [x1, eave, z0], [r1, H, rz]], 1.35);
  box(M.roofEdge, x, eave - .035, z1 - .035, W - .08, .07, .07);
  box(M.roofEdge, x, eave - .035, z0 + .035, W - .08, .07, .07);
  box(M.roofEdge, x0 + .035, eave - .035, rz, .07, .07, f.roofD - .08);
  box(M.roofEdge, x1 - .035, eave - .035, rz, .07, .07, f.roofD - .08);
  box(M.roofEdge, x, H - .035, rz, ridge - .04, .07, .07);
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 512, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function window(M, cx, cy, z, w, h, side = '+z', display = 0) {
  const sign = side === '+z' ? 1 : side === '-z' ? -1 : 0;
  if (sign) {
    const faceZ = z + sign * .035;
    box(M.glass, cx, cy, faceZ, w - .14, h - .14, .025);
    for (const s of [-1, 1]) box(M.trim, cx + s * (w / 2 - .035), cy, faceZ + sign * .045, .07, h, .10);
    for (const s of [-1, 1]) box(M.trim, cx, cy + s * (h / 2 - .035), faceZ + sign * .045, w - .14, .07, .10);
    box(M.trim, cx, cy, faceZ + sign * .075, .035, h - .14, .035);
    box(M.trim, cx, cy - .045, faceZ + sign * .075, w - .14, .035, .035);
    box(M.stone, cx, cy - h / 2 - .055, z + sign * .04, w + .14, .09, .22);
    // Ticket cases and destination boards sit behind the clean opaque pane.
    box(M.wood, cx, cy - .18, z - sign * .07, w - .22, .055, .22);
    for (let i = 0; i < 3; i++) {
      const px = cx - .22 + i * .22;
      box(i === display ? M.gold : M.ticket, px, cy - .02, z - sign * .09, .13, .28 + (i % 2) * .07, .13);
      box(M.cream, px, cy + .16, z - sign * .11, .065, .018, .018);
    }
    box(M.curtain, cx - sign * 0.38 * w, cy, faceZ + sign * .08, .05, h - .18, .025);
    box(M.curtain, cx + sign * 0.38 * w, cy, faceZ + sign * .08, .05, h - .18, .025);
  } else {
    // A side pane uses the same frame thickness and a small interior plant.
    const x = z, faceX = x + (side === '+x' ? .035 : -.035), s = side === '+x' ? 1 : -1;
    box(M.glass, faceX, cy, cx, .025, h - .14, w - .14);
    for (const q of [-1, 1]) box(M.trim, faceX + s * .045, cy + q * (h / 2 - .035), cx, .10, .07, w - .14);
    for (const q of [-1, 1]) box(M.trim, faceX + s * .045, cy, cx + q * (w / 2 - .035), .10, h, .07);
    box(M.trim, faceX + s * .075, cy, cx, .035, h - .14, .035);
    box(M.stone, x + s * .04, cy - h / 2 - .055, cx, .22, .09, w + .14);
    cylinder(M.pot, faceX + s * .08, cy - .17, cx + .2, .09, .18, { seg: 8, res: 5 });
    box(M.leaf, faceX + s * .08, cy - .03, cx + .2, .06, .18, .06);
  }
}

function frontWalls(M, f) {
  const { left, right, front, top } = f, sill = .70, head = f.B ? 2.62 : 2.31;
  const windows = [-.35, -.17, .17, .35].map(k => ({ x: f.x + k * f.W, w: f.B ? 1.34 : 1.27 }));
  const door = { x: f.x + f.doorX, w: 1.16 };
  const openings = [...windows, door].sort((a, b) => a.x - b.x);
  let edge = left;
  for (const o of openings) {
    const l = Math.max(left, o.x - o.w / 2), r = Math.min(right, o.x + o.w / 2);
    if (l > edge) box(M.wall, (edge + l) / 2, (top + .16) / 2, front, l - edge, top - .16, .22);
    if (o === door) {
      box(M.wall, o.x, (top + 2.15) / 2, front, r - l, top - 2.15, .22);
      box(M.wall, o.x, .43, front, r - l, .54, .22);
    } else {
      box(M.wall, o.x, (.16 + sill) / 2, front, r - l, sill - .16, .22);
      box(M.wall, o.x, (head + top) / 2, front, r - l, top - head, .22);
    }
    edge = r;
  }
  if (edge < right) box(M.wall, (edge + right) / 2, (top + .16) / 2, front, right - edge, top - .16, .22);
  for (const o of windows) window(M, o.x, (sill + head) / 2, front + .025, o.w, head - sill, '+z', Math.abs(o.x) > f.W * .25 ? 0 : 1);
}

function entry(M, f, row) {
  const x = row.entrance.x, edge = f.frontEdge, back = f.front, width = 1.16, h = f.B ? 2.08 : 1.92;
  // Returned jambs make a real vestibule between the facade and the interaction point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (width / 2 - .06), (.16 + h) / 2, (back + edge - .08) / 2, .12, h - .16, edge - back - .08);
    box(M.trim, x + s * (width / 2 - .06), h / 2, edge - .075, .14, h, .12);
  }
  box(M.trim, x, h - .05, (back + edge - .08) / 2, width, .10, edge - back - .02);
  const leafH = h - .18, leafZ = edge - .075;
  box(M.door, x, .16 + leafH / 2, leafZ, width - .12, leafH, .09);
  box(M.glass, x, .16 + leafH * .72, leafZ + .052, width - .24, leafH * .38, .025);
  for (const s of [-1, 1]) box(M.brass, x + s * .23, .98, leafZ + .025, .025, .25, .035);
  box(M.brass, x + .25, .98, leafZ + .035, .04, .035, .07);
  box(M.stone, x, .045, edge - .18, 1.35, .09, .34);
  box(M.trim, x, .115, edge - .28, 1.22, .05, .24);
  box(M.dark, x, .148, edge - .27, .78, .012, .15);
  atlas(M.smallSign, x - .10, .62, leafZ + .052, .43, .09, '+z', SMALL_LABELS.entrance, 512, 256);
  box(M.dark, x + .76, 1.62, back + .05, .16, .21, .14);
  box(M.lamp, x + .76, 1.62, back + .13, .11, .13, .03);
  atlas(M.smallSign, x - .76, 1.66, back + .123, .40, .22, '+z', SMALL_LABELS.tickets, 512, 256);
}

function rearDoor(M, f) {
  const x = f.left + .92, z = f.back;
  box(M.door, x, .93, z - .055, .72, 1.55, .08);
  for (const s of [-1, 1]) box(M.trim, x + s * .42, .98, z - .02, .08, 1.70, .12);
  box(M.trim, x, 1.82, z - .02, .92, .08, .12);
  for (const dx of [-.22, 0, .22]) box(M.brass, x + dx, .94, z - .11, .018, 1.30, .018);
  box(M.brass, x + .25, .97, z - .14, .03, .18, .04);
  box(M.stone, x, .045, z - .035, .98, .09, .16);
  atlas(M.smallSign, x, 1.98, z - .01, .58, .16, '-z', SMALL_LABELS.service, 512, 256);
  box(M.dark, x + .63, 1.68, z - .075, .17, .22, .11);
  box(M.lamp, x + .63, 1.68, z - .14, .11, .14, .02);
}

function canopy(M, f) {
  const depth = f.frontEdge - f.front, y = f.B ? 2.76 : 2.42, z = f.front + depth / 2;
  box(M.canopy, f.x, y, z, f.W, .18, depth);
  box(M.canopyEdge, f.x, y - .115, f.frontEdge - .035, f.W - .16, .08, .07);
  const postY = (y - .14) / 2;
  for (const px of [f.x - f.W / 2 + .17, f.x + f.W / 2 - .17]) {
    box(M.post, px, postY, f.frontEdge - .08, .12, y - .14, .12);
    box(M.brass, px, y - .20, f.frontEdge - .10, .17, .08, .16);
  }
  // The B source has a readable side return; keep it low and within the roof edge.
  if (f.B) {
    box(M.canopy, f.x + f.W / 2 - .22, y, (f.back + f.front) / 2, .40, .18, f.front - f.back);
    for (const zz of [f.back + .12, f.front - .12]) box(M.post, f.x + f.W / 2 - .22, postY, zz, .12, y - .14, .12);
  }
  const key = f.kind + (f.B ? 'B' : 'A'), signH = f.B ? .50 : .42, signY = y + .18 + signH / 2;
  box(M.signBack, f.x, signY, f.frontEdge - .075, f.B ? 2.90 : 2.65, signH, .10);
  atlas(M.sign, f.x, signY, f.frontEdge - .018, f.B ? 2.78 : 2.53, signH - .06, '+z', MAIN_LABELS[key], 512, 256);
  for (const sx of [-1, 1]) {
    box(M.lamp, f.x + sx * (f.B ? 1.62 : 1.48), y + .03, f.frontEdge - .115, .14, .10, .10);
    box(M.gold, f.x + sx * (f.B ? 1.62 : 1.48), y - .06, f.frontEdge - .12, .05, .05, .05);
  }
}

function streetFurniture(M, f) {
  const z = f.frontEdge - .54, side = f.x - f.W * .37;
  // A simple timber bench and two planters frame the approach without a plaza.
  for (const s of [-1, 1]) {
    box(M.dark, side + s * .40, .22, z, .06, .44, .25);
    box(M.dark, side + s * .40, .52, z - .10, .05, .38, .05);
  }
  for (let i = 0; i < 3; i++) box(M.wood, side, .42, z - .10 + i * .09, .98, .055, .08);
  for (const px of [f.x - f.W * .44, f.x + f.W * .44]) {
    cylinder(M.pot, px, .16, f.frontEdge - .42, .18, .30, { seg: 8, res: 5 });
    cylinder(M.gold, px, .325, f.frontEdge - .42, .195, .04, { seg: 8, res: 5 });
    cylinder(M.leaf, px, .50, f.frontEdge - .42, .12, .26, { seg: 8, res: 5 });
  }
  const binX = f.x + f.W * .42;
  roundedBox(M.ticket, binX, .30, f.frontEdge - .55, .34, .58, .32, .035, soft);
  box(M.dark, binX, .61, f.frontEdge - .55, .36, .06, .34);
  atlas(M.smallSign, binX, .31, f.frontEdge - .375, .26, .14, '+z', SMALL_LABELS.open, 512, 256);
  // Low bicycle rack, with no wheel geometry protruding into the entrance path.
  const rackX = f.x + f.W * .30;
  box(M.metal, rackX, .035, f.frontEdge - .62, .72, .07, .16);
  for (const sx of [-1, 1]) box(M.metal, rackX + sx * .26, .22, f.frontEdge - .62, .045, .36, .045);
}

function utilities(M, f) {
  const top = f.top - .12;
  for (const x of [f.left + .14, f.right - .14]) {
    cylinder(M.pipe, x, (top + .12) / 2, f.back - .055, .035, top - .12, { seg: 8, res: 6 });
    for (const y of [.42, 1.42, top - .20]) box(M.metal, x, y, f.back + .005, .09, .035, .075);
    box(M.pipe, x, .08, f.back - .08, .07, .12, .15);
  }
  // One real outdoor condenser hugs the left wall; its grille, fan and drain remain separate.
  const acx = f.left - .13, acy = f.B ? 2.27 : 1.72, acz = f.front - .62;
  for (const s of [-1, 1]) box(M.metal, acx + s * .22, acy - .27, acz, .12, .045, .05);
  roundedBox(M.steel, acx, acy, acz, .56, .40, .22, .025, soft);
  cylinder(M.dark, acx - .08, acy, acz - .12, .12, .025, { axis: 'z', seg: 10, res: 5 });
  for (let i = 0; i < 4; i++) box(M.metal, acx + .16, acy - .12 + i * .07, acz - .125, .12, .018, .018);
  cylinder(M.pipe, acx + .24, .85, acz + .13, .018, Math.max(.35, acy - .82), { seg: 6, res: 5 });
  const ventZ = f.roofBack + .75;
  const ventBase = f.eave + (f.H - f.eave) * (1 - Math.abs(ventZ - f.roofZ) / (f.roofD / 2));
  const ventY = ventBase + .11;
  box(M.steel, f.x + .35, ventY, ventZ, .68, .22, .40);
  box(M.roofEdge, f.x + .35, ventBase + .24, ventZ, .76, .04, .46);
  for (let i = 0; i < 5; i++) box(M.dark, f.x + .10 + i * .125, ventY, ventZ + .205, .035, .13, .018);
  if (f.B) {
    // A low tank/vent cluster differentiates B while staying below the ridge.
    const tz = f.roofBack + 1.75;
    const roofAt = f.eave + (f.H - f.eave) * (1 - Math.abs(tz - f.roofZ) / (f.roofD / 2));
    box(M.dark, f.x + .95, roofAt + .035, tz, .68, .07, .52);
    box(M.tank, f.x + .95, roofAt + .17, tz, .62, .20, .46);
    box(M.pipe, f.x + .95, roofAt + .28, tz, .66, .025, .50);
    for (let i = 0; i < 4; i++) box(M.dark, f.x + .72 + i * .15, roofAt + .17, tz + .235, .035, .12, .018);
  }
}

export async function makeTerminal(row) {
  const B = row.h > 3.5, cruise = row.short.includes('03-');
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  const wall = B ? (cruise ? [229, 214, 186] : [232, 220, 194]) : (cruise ? [238, 226, 198] : [242, 232, 207]);
  const canopyC = B ? (cruise ? [105, 69, 62] : [66, 120, 92]) : (cruise ? [84, 130, 78] : [112, 151, 78]);
  const doorC = cruise ? (B ? [78, 36, 43] : [32, 76, 76]) : (B ? [25, 67, 78] : [28, 76, 68]);
  add('wall', 'Clear warm terminal masonry', rgba(wall));
  add('trim', 'Cream window and door stone', rgba(B ? [241, 225, 188] : [247, 235, 205]));
  add('stone', 'Warm granite sills and steps', rgba([180, 158, 118]));
  add('roof', 'Original blue-grey dark slate hip roof', [0.13, 0.205, 0.225, 1]);
  add('roofEdge', 'Slate roof edge and ridge', [0.10, 0.14, 0.15, 1]);
  add('canopy', 'Full-width terminal green canopy', rgba(canopyC));
  add('canopyEdge', 'Canopy fascia', rgba(cruise ? [126, 76, 64] : [77, 112, 67]));
  add('post', 'Timber canopy supports', rgba([151, 103, 52]));
  add('glass', 'Clean flat jade ferry-hall glazing', [0.30, 0.57, 0.58, 1]);
  add('door', 'Deep saturated entry doors', rgba(doorC));
  add('metal', 'Dark painted steel', rgba([65, 76, 74], .88));
  add('dark', 'Deep door and grille shadow', rgba([37, 48, 49], .88));
  add('brass', 'Warm brass handles and fittings', rgba(P.brass, .82));
  add('gold', 'Warm sign and planter accents', rgba([211, 164, 69], .9));
  add('lamp', 'Warm entry lights', rgba([248, 222, 143]));
  add('wood', 'Oiled timber bench and displays', rgba([170, 120, 65]));
  add('ticket', 'Baggage and ticket cases', rgba(cruise ? [164, 78, 62] : [57, 122, 108]));
  add('cream', 'Display labels and trim', rgba([250, 241, 211]));
  add('curtain', 'Soft curtain edges', rgba([218, 196, 157]));
  add('steel', 'Blue-grey rooftop equipment', rgba([116, 139, 144], .78));
  add('pipe', 'Green-grey drains', rgba([91, 118, 102], .76));
  add('pot', 'Terracotta planters', rgba([173, 94, 61], .9));
  add('leaf', 'Lively terminal planting', rgba([83, 145, 76], .9));
  add('tank', 'B rooftop service tank', rgba([100, 137, 143], .88));
  add('signBack', 'Signboard casing', rgba(cruise ? [111, 57, 52] : [36, 91, 87]));
  M.sign = materials.push({ name: 'Korean terminal name atlas', color: [1, 1, 1, 1], texture: 0 }) - 1;
  M.smallSign = materials.push({ name: 'Korean wayfinding atlas', color: [1, 1, 1, 1], texture: 1 }) - 1;

  const W = row.w, D = row.d, H = row.h, x = 0, frontEdge = D / 2, backEdge = -D / 2;
  const bodyW = W - (B ? 1.0 : .85), bodyBack = backEdge + (B ? .425 : .225), bodyFront = frontEdge - 1.85;
  const top = B ? 3.13 : 2.78, eave = B ? 3.17 : 2.84;
  const roofFront = bodyFront + .02, roofBack = backEdge;
  const roofW = W - (B ? .40 : .50), roofZ = (roofBack + roofFront) / 2, roofD = roofFront - roofBack;
  const f = { B, cruise, kind: cruise ? 'cruise' : 'ferry', x: 0, z: 0, W, D, H, frontEdge, backEdge, front: bodyFront, back: bodyBack,
    left: -bodyW / 2, right: bodyW / 2, top, eave, roofW, roofD, roofZ, roofFront, roofBack, doorX: row.entrance.x };

  // The floor slab is only the terminal's narrow foundation band.
  box(M.stone, x, .07, (bodyBack + bodyFront) / 2, bodyW + .14, .14, bodyFront - bodyBack + .12);
  // Core, side walls, and a cut front wall retain actual recessed glazing.
  box(M.wall, x, top / 2, (bodyBack + .22 + bodyFront - .11) / 2, bodyW - .22, top, bodyFront - bodyBack - .33);
  box(M.wall, f.left + .06, top / 2, (bodyBack + bodyFront) / 2, .12, top, bodyFront - bodyBack);
  box(M.wall, f.right - .06, top / 2, (bodyBack + bodyFront) / 2, .12, top, bodyFront - bodyBack);
  frontWalls(M, f);
  for (const side of [-1, 1]) {
    const sx = side > 0 ? f.right + .025 : f.left - .025;
    window(M, side * (.15 * (bodyFront - bodyBack)), B ? 2.0 : 1.74, sx, 1.48, B ? 1.16 : 1.12, side > 0 ? '+x' : '-x', 0);
  }
  // Back is a real service wall with a door, not a flat sticker.
  box(M.wall, x, top / 2, bodyBack + .11, bodyW - .22, top, .22);
  rearDoor(M, f);
  roof(M, f);
  canopy(M, f);
  entry(M, f, row);
  streetFurniture(M, f);
  utilities(M, f);
  atlas(M.smallSign, x - W * .34, B ? 2.40 : 2.18, bodyFront + .145, .76, .26, '+z', SMALL_LABELS.info, 512, 256);
  atlas(M.smallSign, x + W * .34, B ? 2.40 : 2.18, bodyFront + .145, .68, .26, '+z', SMALL_LABELS.baggage, 512, 256);
  atlas(M.smallSign, x + W * .38, B ? 2.72 : 2.40, bodyFront + .145, .52, .18, '+z', B ? SMALL_LABELS.numberB : SMALL_LABELS.numberA, 512, 256);
  atlas(M.smallSign, x, top - .22, bodyBack - .01, 1.35, .28, '-z', SMALL_LABELS.voyage, 512, 256);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}

export default makeTerminal;
