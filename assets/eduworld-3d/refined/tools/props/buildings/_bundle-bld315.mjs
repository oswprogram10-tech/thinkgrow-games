import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld315-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices, repeat = 1.5) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((v, i) => v - vertices[0][i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n0), n = n0.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function form(row, B) {
  if (!B) {
    const body = { w: row.w - .4, d: row.d - .61, x: 0, z: -.135 };
    return { B, ...body, left: body.x - body.w / 2, right: body.x + body.w / 2,
      front: body.z + body.d / 2, back: body.z - body.d / 2,
      roofFront: row.d / 2, roofBack: -row.d / 2,
      windows: [body.x - 1.25, body.x + 1.25], windowW: Math.min(1.02, body.w * .25),
      backDoor: body.x - .9 };
  }
  const body = { w: row.w - .275, d: row.d - .885, x: -.1375, z: -.4425 };
  return { B, ...body, left: body.x - body.w / 2, right: body.x + body.w / 2,
    front: body.z + body.d / 2, back: body.z - body.d / 2,
    roofFront: row.d / 2, roofBack: -row.d / 2,
    windows: [body.x - 1.55, body.x + 1.55], windowW: .95, backDoor: body.x - 1.05 };
}

function hipRoof(M, row) {
  const w = row.w, d = row.d, e = 2.63, x = 0, z = 0, hw = w / 2, hd = d / 2;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw * .48, row.h, z], rr = [x + hw * .48, row.h, z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  // Eaves are inset a few millimetres so the roof's four exact outer vertices remain the catalog bounds.
  for (const s of [-1, 1]) {
    box(M.slate, 0, e - .025, s * (hd - .045), w - .09, .09, .09);
    box(M.slate, s * (hw - .045), e - .025, 0, .09, .09, d - .09);
  }
}

function flatRoofAndRooftop(M, f, row) {
  box(M.slate, 0, 4.13, 0, row.w, .12, row.d);
  // The original B has a thin cream parapet surrounding a dark flat terrace.
  for (const s of [-1, 1]) {
    box(M.wall, s * (row.w / 2 - .055), 4.27, 0, .11, .28, row.d - .12);
    box(M.wall, 0, 4.27, s * (row.d / 2 - .055), row.w - .12, .28, .11);
  }
  const x = -.16, z = -.36, w = 2.15, d = 1.5, eave = 4.95, ridge = row.h;
  box(M.plinth, x, 4.34, z, w + .12, .12, d + .12);
  box(M.upper, x, 4.63, z, w, .58, d);
  const xl = x - w / 2 - .08, xr = x + w / 2 + .08, zb = z - d / 2 - .08, zf = z + d / 2 + .08;
  face(M.roof, [[xl, eave, zf], [xr, eave, zf], [xr, ridge, z], [xl, ridge, z]], 1.3);
  face(M.roof, [[xr, eave, zb], [xl, eave, zb], [xl, ridge, z], [xr, ridge, z]], 1.3);
  face(M.upper, [[xl, eave, zb], [xl, eave, zf], [xl, ridge, z]], 1.3);
  face(M.upper, [[xr, eave, zf], [xr, eave, zb], [xr, ridge, z]], 1.3);
  for (const s of [-1, 1]) box(M.slate, x, eave - .025, z + s * (d / 2 + .08), w + .16, .08, .08);
  // A real rooftop access door and a low vent preserve the small rooftop landmark.
  box(M.door, x, 4.64, z + d / 2 + .035, .5, .44, .04);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.5 + i * .07, z + d / 2 + .06, .4, .022, .018);
  cylinder(M.steel, .55, 4.45, -.75, .18, .6, { axis: 'y', seg: 10, res: 8 });
  cylinder(M.pipe, .55, 4.76, -.75, .19, .04, { axis: 'y', seg: 10, res: 8 });
}

function pane(M, x, y, z, w, h, facing = '+z', display = 'bonsai') {
  local(x, y, z, facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0, () => {
    box(M.glass, 0, 0, .052, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .075, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .075, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .112, .035, h - .13, .025);
    box(M.trim, 0, -.0475, .112, w - .13, .035, .025);
    box(M.trim, 0, -h / 2 - .005, .095, w + .09, .07, .19);
    if (display === 'bonsai') {
      box(M.wood, 0, -.25, .01, w - .22, .04, .06);
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * (w - .24) * .32;
        cylinder(M.pot, xx, -.11, .01, .09, .16, { seg: 8, res: 8 });
        box(i === 1 ? M.leafLight : M.leaf, xx, .08, .01, .18, .18, .12);
        box(M.wood, xx, .13, .01, .025, .2, .025);
      }
    } else {
      box(M.wood, 0, -.25, .01, w - .22, .04, .06);
      for (let i = 0; i < 5; i++) {
        const xx = (i - 2) * (w - .25) * .17;
        box(i % 2 ? M.leafLight : M.leaf, xx, -.05 + (i % 2) * .04, .01, .13, .28, .09);
        box(M.pot, xx, -.22, .01, .13, .12, .11);
      }
    }
  });
}

function canopy(M, f, row, kind) {
  if (!f.B) {
    const y = 2.02, d = .84, z = f.roofFront - d / 2, w = f.w + .18;
    box(M.canopy, f.x, y, z, w, .16, d);
    box(M.trim, f.x, y - .095, z + d / 2 - .006, w, .07, .022);
    for (let i = 0; i < Math.floor(w / .34); i += 2) box(M.cream, f.x - w / 2 + (i + .5) * w / Math.floor(w / .34), y - .095, z + d / 2 - .005, w / Math.floor(w / .34) * .48, .06, .01);
    const sy = 2.52, sz = f.front + .39;
    for (const s of [-1, 1]) box(M.post, f.x + s * .66, (y + .09 + sy - .26) / 2, sz, .04, sy - .26 - y - .09, .04);
    roundedBox(M.signEdge, f.x, sy, sz, 1.7, .76, .08, .018, soft);
    atlas(M.sign, f.x, sy, sz + .046, 1.62, .68, '+z', [kind * 256, 0, 256, 128], 512, 256);
  } else {
    const y = 2.22, d = 1.34, z = f.roofFront - d / 2 - .01, w = row.w;
    box(M.canopy, f.x, y, z, w, .16, d);
    const sideW = Math.max(.02, row.w / 2 - f.right);
    box(M.canopy, f.right + sideW / 2, y, f.z - .05, sideW, .16, f.d - .2);
    box(M.trim, f.x, y - .095, z + d / 2 - .006, w, .07, .022);
    for (const s of [-1, 1]) box(M.post, f.x + s * (w / 2 - .1), 1.12, z + d / 2 - .1, .1, 2.2, .1);
    for (const s of [-1, 1]) box(M.post, f.right + sideW - .05, 1.12, f.z + s * (f.d / 2 - .22), .1, 2.2, .1);
    const sy = 2.72, sz = f.front + .4;
    for (const s of [-1, 1]) box(M.post, f.x + s * .7, (y + .09 + sy - .28) / 2, sz, .04, sy - .28 - y - .09, .04);
    roundedBox(M.signEdge, f.x, sy, sz, 1.75, .78, .08, .018, soft);
    atlas(M.sign, f.x, sy, sz + .046, 1.67, .7, '+z', [kind * 256, 128, 256, 128], 512, 256);
  }
}

function entrance(M, f, row, kind) {
  const { x, z } = row.entrance, bottom = .15, top = f.B ? 2.02 : 1.9, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .43, (bottom + top) / 2, f.front + depth / 2, .07, top - bottom, Math.max(.02, depth));
    box(M.trim, x + s * .43, (bottom + top) / 2, z + .01, .07, top - bottom, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .94, .07, depth + .08);
  box(M.door, x, (bottom + top) / 2 - .02, z - .025, .78, top - bottom - .1, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, 1.48, z + .012, .23, .38, .018);
    box(M.brass, x + s * .29, 1.05, z + .025, .018, 1.25, .014);
  }
  box(M.brass, x + .29, .92, z + .045, .025, .2, .025);
  for (const yy of [.84, 1.04]) box(M.brass, x + .29, yy, z + .032, .025, .02, .04);
  box(M.plinth, x, .04, z - .055, 1.02, .08, .36);
  box(M.trim, x, .11, z - .08, .92, .06, .25);
  atlas(M.labels, x - .05, .62, z + .008, .48, .08, '+z', [0, 50, 256, 38]);
  box(M.dark, x + .6, 1.62, f.front + .07, .16, .22, .13);
  box(M.lamp, x + .6, 1.62, f.front + .145, .1, .13, .02);
  box(M.dark, x - .62, 1.68, f.front + .018, .3, .12, .035);
  atlas(M.labels, x - .62, 1.68, f.front + .04, .26, .09, '+z', [0, 88, 128, 32]);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .91, -.045, .68, 1.46, .06);
    for (const s of [-1, 1]) box(M.trim, s * .39, .97, -.08, .08, 1.58, .08);
    box(M.trim, 0, 1.73, -.08, .84, .08, .08);
    for (const s of [-1, 0, 1]) box(M.brass, s * .21, .91, -.115, .018, 1.26, .014);
    box(M.plinth, 0, .05, -.16, .9, .1, .22);
    atlas(M.labels, 0, 1.94, -.13, .62, .13, '+z', [0, 130, 256, 32]);
  });
}

function plant(M, x, z, scale = 1, tree = false) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.cream, x, .275 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.wood, x, .42 * scale, z, .025 * scale, .3 * scale, { seg: 8, res: 8 });
  for (let i = 0; i < (tree ? 5 : 3); i++) {
    const a = i * 2.4;
    roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .08 * scale, (.48 + (i % 2) * .09) * scale, z + Math.sin(a) * .06 * scale,
      .2 * scale, .16 * scale, .13 * scale, .035 * scale, soft);
  }
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) box(M.dark, x + s * width * .36, .2, z, .055, .4, .28);
  for (let i = 0; i < 3; i++) box(M.wood, x, .4, z - .1 + i * .1, width, .05, .08);
  box(M.wood, x, .62, z - .12, width, .07, .035);
}

function bicycleRack(M, x, z) {
  for (const dx of [-.27, .27]) {
    cylinder(M.metal, x + dx, .2, z, .035, .4, { seg: 8, res: 8 });
    cylinder(M.metal, x + dx, .42, z, .025, .42, { axis: 'z', seg: 8, res: 8 });
  }
  box(M.metal, x, .18, z, .62, .035, .04);
}

function utilities(M, f, row) {
  const y = f.B ? 2.9 : 1.84;
  if (f.B) {
    const ax = f.right + .09, az = f.z + .05;
    for (const s of [-1, 1]) box(M.dark, ax + s * .24, y - .25, az, .04, .04, .22);
    roundedBox(M.trim, ax, y, az, .18, .45, .68, .025, soft);
    cylinder(M.dark, ax + .1, y, az - .12, .14, .015, { axis: 'x', seg: 10, res: 8 });
    for (let i = 0; i < 5; i++) box(M.steel, ax + .095, y - .13 + i * .065, az + .23, .015, .018, .2);
  } else {
    const ax = f.right - .75, az = f.back - .055;
    roundedBox(M.trim, ax, y, az, .68, .45, .11, .025, soft);
    cylinder(M.dark, ax, y, az - .065, .14, .015, { axis: 'z', seg: 10, res: 8 });
    for (let i = 0; i < 5; i++) box(M.steel, ax, y - .13 + i * .065, az - .067, .2, .018, .015);
  }
  for (const xx of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, xx, 1.35, f.back + .07, .032, 2.39, { seg: 8, res: 8 });
    box(M.pipe, xx, 2.55, f.back + .05, .065, .06, .12);
    box(M.dark, xx, .24, f.back + .14, .28, .46, .2);
  }
  if (f.B) {
    cylinder(M.steel, .8, 4.62, -.75, .22, .5, { seg: 10, res: 8 });
    for (const yy of [4.39, 4.86]) cylinder(M.pipe, .8, yy, -.75, .23, .03, { seg: 10, res: 8 });
  } else {
    cylinder(M.steel, .68, 2.91, -.83, .09, .2, { seg: 8, res: 8 });
    cylinder(M.slate, .68, 3.03, -.83, .13, .04, { seg: 8, res: 8 });
  }
}

function goodsShelf(M, f, kind) {
  const z = f.front + .28;
  box(M.wood, f.x - 1.55, .2, z, .8, .04, .42);
  box(M.wood, f.x - 1.55, .52, z - .06, .8, .04, .3);
  box(M.wood, f.x - 1.55, .82, z - .12, .8, .04, .18);
  for (const [y, zz, count] of [[.28, z, 4], [.6, z - .06, 4], [.9, z - .12, 3]]) for (let i = 0; i < count; i++) {
    const xx = f.x - 1.82 + i * .18;
    box(M.pot, xx, y + .07, zz, .12, .12, .12);
    box(kind ? M.leafLight : M.leaf, xx, y + .17, zz, .12, .12, .1);
  }
}

function bins(M, f) {
  for (let i = 0; i < 2; i++) {
    const x = f.right - .43 - i * .35, z = f.back + .14;
    roundedBox(i ? M.sage : M.navy, x, .24, z, .28, .48, .2, .02, soft);
    box(M.dark, x, .5, z, .31, .04, .21);
    atlas(M.labels, x, .31, z - .105, .2, .07, '-z', [i * 128, 176, 128, 40]);
  }
}

function materialsFor(B, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('upper', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('plinth', rgba(P.sand, .85));
  add('brick', [1, 1, 1, 1], { texture: 2 }); add('slate', [.1221, .1779, .2016, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', B ? [.105, .23, .145, 1] : [.12, .205, .31, 1]);
  add('canopy', B ? [.56, .2, .12, 1] : [.30, .43, .16, 1]);
  add('post', B ? [.62, .39, .18, 1] : [.48, .34, .16, 1]);
  add('cream', rgba(P.cream)); add('brass', rgba(P.brass, .8)); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('dark', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .52));
  add('pot', rgba(P.clay, .78)); add('leaf', rgba(P.sage, .48)); add('leafLight', rgba(P.mint, .62));
  add('navy', rgba(P.navy, .78)); add('sage', rgba(P.sage, .82)); add('lamp', rgba(P.butter));
  add('signEdge', B ? [.40, .13, .08, 1] : [.16, .31, .25, 1]);
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

export async function makeShop(row, kind) {
  const B = row.h > 4, f = form(row, B), { materials, M } = materialsFor(B, kind);
  box(M.plinth, f.x, .08, f.z, f.w - .04, .16, f.d - .04);
  if (B) {
    box(M.wall, f.x, 1.25, f.z, f.w, 2.14, f.d);
    box(M.upper, f.x, 3.225, f.z, f.w, 1.81, f.d);
  } else box(M.wall, f.x, 1.405, f.z, f.w, 2.45, f.d);
  box(M.brick, f.x, .29, f.z, f.w - .01, .22, f.d - .01, { uv: 1.5 });
  if (B) flatRoofAndRooftop(M, f, row); else hipRoof(M, row);
  canopy(M, f, row, kind);
  if (!B) {
    pane(M, f.windows[0], 1.16, f.front + .014, f.windowW, 1.18, '+z', kind ? 'seedling' : 'bonsai');
    pane(M, f.windows[1], 1.16, f.front + .014, f.windowW, 1.18, '+z', kind ? 'seedling' : 'bonsai');
  } else {
    pane(M, f.windows[0], 1.16, f.front + .014, 1.02, 1.18, '+z', kind ? 'seedling' : 'bonsai');
    pane(M, f.windows[1], 1.16, f.front + .014, 1.02, 1.18, '+z', kind ? 'seedling' : 'bonsai');
    for (const x of [f.windows[0], 0, f.windows[1]]) pane(M, x, 3.56, f.front + .014, .92, .76, '+z', kind ? 'seedling' : 'bonsai');
  }
  for (const z of [f.z - .9, f.z + .9]) pane(M, f.right + .014, 1.18, z, .8, .98, '+x', kind ? 'seedling' : 'bonsai');
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f, row); bins(M, f);
  if (B) goodsShelf(M, f, kind); else {
    plant(M, f.left + .25, f.front + .28, kind ? .85 : .98, !kind);
    plant(M, f.right - .28, f.front + .3, .72, kind);
  }
  bench(M, f.windows[1], f.front + .25, .95);
  bicycleRack(M, f.x + 1.05, f.front + .18);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
