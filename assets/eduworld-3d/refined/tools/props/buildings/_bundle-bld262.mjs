import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld262-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const n = norm([ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function panel(material, x, y, z, w, h, facing, crop) {
  const p = decal(material, x, y, z, w, h, facing);
  if (crop) for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = crop[0] + p.uvs[i] * crop[2]; p.uvs[i + 1] = crop[1] + p.uvs[i + 1] * crop[3];
  }
  return p;
}

function form(row) {
  const B = /-b-v1$/.test(row.short || row.id || ''), six = /c08-06/.test(row.short || row.id || '');
  if (!B) {
    const cx = six ? 0 : .06, bw = row.w - (six ? .5 : .23), bd = row.d - (six ? 1.13 : .61);
    const cz = six ? -.315 : -.135;
    return { B, six, W: row.w, D: row.d, H: row.h, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2 };
  }
  const cx = -.1375, bw = row.w - .775, back = -row.d / 2 + .25;
  const bd = six ? 3.3666 : 3.416, front = back + bd;
  return { B, six, W: row.w, D: row.d, H: row.h, cx, cz: (front + back) / 2, bw, bd, front, back };
}

function hipRoof(M, g) {
  const hw = g.W / 2, back = -g.D / 2, front = g.front + (g.six ? .25 : .125), eave = 2.63, ridgeY = g.H;
  const zc = (back + front) / 2, rhw = hw * .48;
  face(M.roof, [[-hw, eave, front], [hw, eave, front], [rhw, ridgeY, zc], [-rhw, ridgeY, zc]], 1.45);
  face(M.roof, [[hw, eave, back], [-hw, eave, back], [-rhw, ridgeY, zc], [rhw, ridgeY, zc]], 1.45);
  face(M.roof, [[-hw, eave, back], [-hw, eave, front], [-rhw, ridgeY, zc]], 1.45);
  face(M.roof, [[hw, eave, front], [hw, eave, back], [rhw, ridgeY, zc]], 1.45);
  for (const z of [back + .045, front - .045]) box(M.roofEdge, 0, eave, z, g.W, .1, .09);
  for (const x of [-hw + .045, hw - .045]) box(M.roofEdge, x, eave, zc, .09, .1, front - back);
}

function rooftopRoom(M, g) {
  const x = g.cx - .25 * g.bw, z = g.cz - .2 * g.bd, rw = .36 * g.bw, rd = .55 * g.bd;
  box(M.plinth, x, 4.22, z, rw + .15, .16, rd + .15);
  box(M.wall, x, 4.625, z, rw, .65, rd);
  const roofRun = (rd + .4) / 2, roofRise = g.H - 4.95;
  const roofTopCorrection = .0325 * roofRun / Math.hypot(roofRun, roofRise) + .001;
  prism(M.roof, M.wall, x, 4.95, z, rw + .4, rd + .4, roofRise - roofTopCorrection, { ridge: 'x', slab: .065, res: 0 });
  // Eave and ridge caps stay on the roof silhouette instead of growing above the catalog height.
  for (const side of [-1, 1]) box(M.roofEdge, x, 4.97, z + side * (rd + .4) / 2, rw + .4, .04, .07);
  box(M.roofEdge, x, g.H - .022, z, rw + .4, .044, .07);
  box(M.door, x, 4.58, z + rd / 2 + .015, .5, .5, .035);
  box(M.trim, x, 4.88, z + rd / 2 + .04, .58, .06, .045);
  for (let i = 0; i < 3; i++) box(M.brass, x - .15 + i * .15, 4.57, z + rd / 2 + .042, .025, .04, .025);
  return { x, z, rw, rd };
}

function frontWindow(M, g, x, y, z, w, h, kind, index = 0) {
  const glassZ = z + .065;
  box(M.inside, x, y, z - .03, w + .04, h + .04, .035);
  box(M.glass, x, y, glassZ, w - .12, h - .12, .022);
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 - .035), y, z + .1, .07, h + .1, .08);
  for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 - .035), z + .1, w - .07, .07, .08);
  box(M.trim, x, y, z + .115, .035, h - .12, .025);
  box(M.trim, x, y - .045, z + .115, w - .1, .035, .025);
  box(M.plinth, x, y - h / 2 - .09, z + .1, w + .13, .08, .2);
  if (kind === 'wig') {
    for (let i = 0; i < 2; i++) {
      const xx = x + (i ? .23 : -.23) * Math.min(1, w / 1.3);
      cylinder(i ? M.blush : M.lilac, xx, y - .03, z + .125, .075, .035, { axis: 'z', seg: 8, res: 5 });
      roundedBox(i ? M.blush : M.lilac, xx, y + .04, z + .125, .15, .16, .035, .025, { seg: 1, res: 5 });
      box(M.cream, xx, y - .04, z + .15, .07, .035, .012);
    }
  } else {
    box(M.wood, x, y - .18, z + .13, w * .55, .05, .17);
    box(M.mint, x, y - .09, z + .16, w * .32, .11, .04);
    cylinder(M.peach, x + w * .22, y + .08, z + .14, .07, .035, { axis: 'z', seg: 8, res: 5 });
    box(M.brass, x - w * .2, y + .08, z + .15, .14, .035, .035);
  }
  if (index % 2 === 0) box(M.curtain, x - w * .35, y, z + .13, .08, h - .2, .025);
}

function sideWindow(M, g, z, y, span, h, kind) {
  const x = g.cx + g.bw / 2;
  box(M.inside, x - .03, y, z, .035, h + .04, span + .04);
  box(M.glass, x + .015, y, z, .022, h - .12, span - .12);
  for (const s of [-1, 1]) box(M.trim, x + .03, y, z + s * (span / 2 - .035), .05, h + .1, .07);
  for (const s of [-1, 1]) box(M.trim, x + .03, y + s * (h / 2 - .035), z, .05, .07, span - .07);
  box(M.trim, x + .04, y, z, .025, h - .12, .035);
  box(M.plinth, x + .01, y - h / 2 - .09, z, .08, .08, span + .13);
  if (kind === 'wig') for (const dz of [-.14, .14]) cylinder(M.lilac, x + .035, y, z + dz, .06, .035, { axis: 'x', seg: 8, res: 5 });
  else box(M.mint, x + .035, y - .04, z, .035, .13, span * .35);
}

function door(M, g, x, z, back = false) {
  const sign = back ? -1 : 1, height = back ? 1.45 : 1.48, width = back ? .66 : .72;
  const faceZ = z, leafZ = z - .035;
  box(M.door, x, .18 + height / 2, leafZ, width, height, .07);
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 + .045), .96, z + sign * .01, .07, 1.58, .09);
  box(M.trim, x, 1.77, z + sign * .01, width + .16, .08, .09);
  for (const s of [-1, 1]) box(M.brass, x + s * .19, .93, faceZ + sign * .045, .022, 1.2, .018);
  box(M.brass, x + .25, .93, faceZ + sign * .055, .035, .2, .035);
  const stepZ = back ? z - .08 : z + sign * .1;
  box(M.plinth, x, .055, stepZ, width + .22, .11, back ? .16 : .2);
  box(M.trim, x, .135, z + sign * .055, width + .1, .05, .13);
  if (!back) {
    const len = z - g.front;
    for (const s of [-1, 1]) box(M.wall, x + s * .42, .92, g.front + len / 2, .07, 1.5, len);
    box(M.trim, x, 1.68, g.front + len / 2, .91, .075, len + .08);
    box(M.lamp, x + .59, 1.64, g.front + .08, .11, .15, .035);
    panel(M.labels, x - .02, 1.37, faceZ + .041, .3, .12, '+z', [.0195, .273, .46, .2]);
  } else {
    box(M.lamp, x + .57, 1.64, faceZ - .06, .1, .13, .03);
    panel(M.labels, x, 1.91, faceZ - .045, .52, .12, '-z', [.52, .02, .46, .2]);
  }
}

function canopy(M, g, signCrop) {
  if (!g.B) {
    const depth = .9, y = 2.015, w = g.W - .3, z = g.D / 2 - depth / 2;
    box(M.canopy, g.cx, y, z, w, .13, depth);
    for (let i = 0; i < Math.ceil(w / .42); i += 2) {
      const x = g.cx - w / 2 + (i + .5) * w / Math.ceil(w / .42);
      box(M.trim, x, y - .015, g.D / 2 - .015, .07, .08, .018);
    }
    for (const s of [-1, 1]) box(M.post, g.cx + s * (w / 2 - .1), 1.02, g.D / 2 - .08, .07, 1.95, .07);
    const sy = 2.54, sz = g.D / 2 - .055;
    roundedBox(M.sign, g.cx, sy, sz, 1.68, .72, .08, .025, { seg: 1, res: 5 });
    panel(M.sign, g.cx, sy, sz + .043, 1.56, .58, '+z', signCrop);
  } else {
    const depth = 1.35, y = 2.215, w = g.bw + .45, z = g.D / 2 - depth / 2;
    box(M.canopy, g.cx, y, z, w, .13, depth);
    for (const s of [-1, 1]) box(M.post, g.cx + s * (w / 2 - .08), 1.08, g.D / 2 - .1, .1, 2.16, .1);
    const right = g.cx + g.bw / 2, ext = g.W / 2 - right;
    if (ext > .05) {
      box(M.canopy, right + ext / 2, y, g.cz, ext, .13, g.bd + .25);
      box(M.post, g.W / 2 - .08, 1.08, g.cz, .1, 2.16, .1);
    }
    for (let i = 0; i < Math.ceil(w / .45); i += 2) {
      const x = g.cx - w / 2 + (i + .5) * w / Math.ceil(w / .45);
      box(M.trim, x, y - .015, g.D / 2 - .015, .08, .08, .018);
    }
    const sy = 2.705, sz = g.D / 2 - .055;
    roundedBox(M.sign, g.cx, sy, sz, 1.68, .72, .08, .025, { seg: 1, res: 5 });
    panel(M.sign, g.cx, sy, sz + .043, 1.56, .58, '+z', signCrop);
  }
}

function rearShopSign(M, g) {
  if (g.B) return;
  // The small original sign is a single plain green panel; its rear face
  // peeks above the far roof edge in the back view.
  box(M.canopy, 0, 2.94, -g.D / 2 + .035, .9, .56, .07);
}

function utilities(M, g, room) {
  const left = g.cx - g.bw / 2, top = g.B ? 4.13 : 2.63;
  const acY = g.B ? 3.0 : 1.65, acX = left - .055, acZ = g.cz + .25;
  for (const dz of [-.22, .22]) box(M.dark, left - .02, acY - .24, acZ + dz, .18, .04, .05);
  roundedBox(M.trim, acX, acY, acZ, .19, .4, .56, .025, { seg: 1, res: 5 });
  cylinder(M.steel, acX - .1, acY, acZ + .08, .13, .018, { axis: 'x', seg: 10, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.steel, acX - .11, acY + i * .045, acZ + .08, .015, .014, .22);
  box(M.pipe, left - .01, (top + .15) / 2, g.back + .09, .045, top - .15, .045);
  for (const y of [.5, 1.55, top - .15]) box(M.dark, left - .01, y, g.back + .12, .09, .035, .06);
  const right = g.cx + g.bw / 2;
  box(M.pipe, right - .02, (top + .15) / 2, g.back + .09, .045, top - .15, .045);
  if (g.B) {
    const tx = g.cx + .36 * g.bw, tz = g.cz + .32 * g.bd;
    box(M.dark, tx, 4.31, tz, .58, .1, .58);
    cylinder(M.steel, tx, 4.57, tz, .25, .52, { seg: 10, res: 5 });
    for (const y of [4.32, 4.81]) cylinder(M.brass, tx, y, tz, .26, .025, { seg: 10, res: 5 });
    cylinder(M.steel, tx, 4.86, tz, .27, .05, { seg: 10, res: 5 });
    box(M.pipe, tx + .3, 4.48, tz, .04, .25, .04);
  } else {
    box(M.roofEdge, g.cx + .65, 2.78, g.cz - .65, .3, .22, .3);
    for (let i = 0; i < 3; i++) box(M.steel, g.cx + .52 + i * .13, 2.9, g.cz - .65, .04, .035, .25);
  }
  if (room) box(M.labels, room.x, 4.61, room.z - room.rd / 2 - .005, .01, .01, .01);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 5 });
  cylinder(M.brass, x, .24 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 5 });
  box(M.wood, x, .39 * scale, z, .025 * scale, .28 * scale, .025 * scale);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, leaf = box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * scale, (.43 + (i % 2) * .08) * scale, z + Math.sin(a) * .06 * scale, .13 * scale, .08 * scale, .045 * scale);
    transform(leaf, { rotZ: (i % 2 ? 1 : -1) * 22, about: [x + Math.cos(a) * .08 * scale, (.43 + (i % 2) * .08) * scale, z + Math.sin(a) * .06 * scale] });
  }
}

function streetFurniture(M, g) {
  const z = g.D / 2 - .18, x = g.cx + (g.B ? .9 : 1.15);
  for (const s of [-1, 1]) box(M.dark, x + s * .34, .18, z, .06, .36, .25);
  for (let i = 0; i < 3; i++) box(M.wood, x, .37, z - .09 + i * .09, .85, .045, .07);
  for (const yy of [.47, .56]) box(M.wood, x, yy, z - .1, .85, .06, .035);
  plant(M, g.cx - (g.B ? 1.9 : 1.8), g.D / 2 - .25, g.B ? 1.05 : .82);
  for (let i = 0; i < 2; i++) {
    const bx = g.cx + .6 + i * .28;
    box(i ? M.sage : M.door, bx, .17, g.back + .14, .21, .34, .18);
    box(M.dark, bx, .35, g.back + .14, .23, .035, .19);
  }
  // A small rack beside the shop reads as a bicycle stand without widening the footprint.
  const rx = g.cx - 1.0, rz = g.D / 2 - .52;
  for (const s of [-1, 1]) {
    box(M.brass, rx + s * .22, .22, rz, .025, .4, .025);
    const p = cylinder(M.brass, rx + s * .22, .2, rz, .12, .025, { axis: 'z', seg: 10, res: 5 });
    p.box.min[2] = rz - .13; p.box.max[2] = rz + .13;
  }
  box(M.brass, rx, .34, rz, .46, .025, .025);
}

export default async function make(row) {
  const g = form(row), kind = g.six ? 'wig' : 'body';
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.length; materials.push({ name, color, ...extra }); };
  const wall = g.B ? (g.six ? [220, 196, 146] : [226, 211, 174]) : (g.six ? [239, 223, 184] : [241, 229, 198]);
  add('wall', 'clear warm plaster', rgba(wall));
  add('trim', 'cream painted frames', rgba([250, 241, 215]));
  add('roof', 'dark slate tiles', [1, 1, 1, 1], { texture: 2 });
  add('roofEdge', 'slate roof edges', rgba([77, 91, 95]));
  add('canopy', g.B ? 'terracotta corner canopy' : 'green solid canopy', rgba(g.B ? [196, 98, 64] : [90, 123, 67]));
  add('post', g.B ? 'canopy timber posts' : 'canopy supports', rgba(g.B ? [146, 92, 49] : [143, 107, 53]));
  add('door', 'saturated teal doors', rgba(g.six ? [25, 82, 70] : [31, 91, 86]));
  add('brass', 'warm brass fittings', rgba(P.brass, .78));
  add('glass', 'flat mint glazing', rgba([112, 192, 184]));
  add('inside', 'warm shop interior', rgba([248, 237, 204]));
  add('curtain', kind === 'wig' ? 'lilac hair display' : 'soft privacy curtain', rgba(kind === 'wig' ? P.lilac : P.peach));
  add('wood', 'oak street furniture', [1, 1, 1, 1], { texture: 3 });
  add('plinth', 'warm stone thresholds', rgba([208, 190, 153]));
  add('pipe', 'sage drainpipes', rgba([86, 133, 119]));
  add('steel', 'matte condenser metal', rgba([110, 119, 116], .72));
  add('dark', 'shadowed brackets', rgba(P.charcoal, .68));
  add('lamp', 'doorway light', rgba(P.butter, .95));
  add('sign', 'Korean shop sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'neighbourhood labels', [1, 1, 1, 1], { texture: 1 });
  add('pot', 'painted flower pots', rgba(P.clay, .9));
  add('leaf', 'garden leaves', rgba(P.sage, .72));
  add('leafLight', 'fresh mint leaves', rgba(P.mint, .78));
  add('lilac', 'lilac merchandise', rgba(P.lilac, .92));
  add('blush', 'blush merchandise', rgba(P.blush, .92));
  add('mint', 'mint body-care goods', rgba(P.mint, .9));
  add('peach', 'peach body-care goods', rgba(P.peach, .9));
  add('sage', 'sage bins', rgba(P.sage, .82));

  const bodyY = g.B ? 2.155 : 1.405, bodyH = g.B ? 3.95 : 2.45;
  box(M.plinth, g.cx, .06, g.cz, Math.min(g.bw + .14, g.W - 2 * Math.abs(g.cx)), .12, g.bd + .14);
  box(M.wall, g.cx, bodyY, g.cz, g.bw, bodyH, g.bd);
  box(M.plinth, g.cx, g.B ? 2.18 : .29, g.front - .015, g.bw + .04, .1, .05);
  if (g.B) {
    box(M.trim, g.cx, 2.16, g.cz, g.bw + .03, .08, g.bd + .02);
  box(M.roofEdge, 0, 4.195, (g.back + g.front) / 2 - .025, g.W, .13, g.front - g.back + .45);
    for (const s of [-1, 1]) {
      box(M.trim, s * (g.W / 2 - .035), 4.29, (g.back + g.front) / 2, .07, .25, g.front - g.back + .42);
      box(M.trim, 0, 4.29, g.back - .02 + s * .0, g.W - .07, .25, .07);
    }
  } else hipRoof(M, g);

  const frontWindows = g.B
    ? (g.six ? [-.3, .3].map(v => ({ x: g.cx + v * g.bw, w: .25 * g.bw })) : [-.34, 0, .34].map(v => ({ x: g.cx + v * g.bw, w: .18 * g.bw })))
    : [-.31, .3].map(v => ({ x: g.cx + v * g.bw, w: .24 * g.bw }));
  frontWindows.forEach((w, i) => frontWindow(M, g, w.x, 1.18, g.front + .01, w.w, 1.08, kind, i));
  if (g.B) [-.31, 0, .3].forEach((v, i) => frontWindow(M, g, g.cx + v * g.bw, 3.55, g.front + .012, .2 * g.bw, .72, kind, i + 2));
  for (const v of [-.27, .22]) sideWindow(M, g, g.cz + v * g.bd, 1.18, .78, 1.0, kind);
  const entrance = row.entrance;
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('C08 entrance must face +z');
  door(M, g, entrance.x, entrance.z);
  door(M, g, g.cx - .29 * g.bw, g.back, true);
  const room = g.B ? rooftopRoom(M, g) : null;
  canopy(M, g, g.six ? (g.B ? [.5, 0, .5, .5] : [0, 0, .5, .5]) : (g.B ? [.5, .5, .5, .5] : [0, .5, .5, .5]));
  rearShopSign(M, g);
  utilities(M, g, room);
  streetFurniture(M, g);
  panel(M.labels, entrance.x - .57, 1.62, entrance.z + .045, .28, .11, '+z', [.0195, .273, .46, .2]);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
