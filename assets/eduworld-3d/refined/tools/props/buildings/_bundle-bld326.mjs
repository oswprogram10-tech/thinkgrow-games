import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld326-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices, repeat = 1.4) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross) || 1, normal = cross.map(n => n / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[1] + p[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function plan(row, B) {
  const w = row.w, d = row.d, eave = B ? 3.13 : 2.57;
  return { B, w, d, eave, front: d / 2 - .42, back: -d / 2 + .42,
    left: -w / 2 + .2, right: w / 2 - .2,
    wx: [-w * .285, w * .285], ww: B ? .93 : .88, sideZ: [-d * .22, d * .2] };
}

function roofA(M, f, h) {
  const x = f.w / 2, z = f.d / 2, ridge = .02;
  // Winding faces both gable slopes outward/up so they remain visible with back-face culling.
  face(M.roof, [[-x, h, ridge], [x, h, ridge], [x, f.eave, -z], [-x, f.eave, -z]]);
  face(M.roof, [[x, h, ridge], [-x, h, ridge], [-x, f.eave, z], [x, f.eave, z]]);
  face(M.gable, [[-x, f.eave, -z], [-x, f.eave, z], [-x, h, ridge]]);
  face(M.gable, [[x, f.eave, z], [x, f.eave, -z], [x, h, ridge]]);
  box(M.slate, 0, f.eave - .035, -z + .035, f.w - .02, .07, .07);
  box(M.slate, 0, f.eave - .035, z - .035, f.w - .02, .07, .07);
  box(M.slate, -x + .04, f.eave + .03, 0, .08, .08, f.d - .12);
  box(M.slate, x - .04, f.eave + .03, 0, .08, .08, f.d - .12);
}

function roofB(M, f, h) {
  const x = f.w / 2, z = f.d / 2, rx = f.w * .25;
  const fl = [-x, f.eave, z], fr = [x, f.eave, z], bl = [-x, f.eave, -z], br = [x, f.eave, -z];
  const rl = [-rx, h, 0], rr = [rx, h, 0];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  box(M.slate, 0, f.eave - .035, z - .035, f.w - .02, .07, .07);
  box(M.slate, 0, f.eave - .035, -z + .035, f.w - .02, .07, .07);
  box(M.slate, -x + .04, f.eave + .03, 0, .08, .08, f.d - .12);
  box(M.slate, x - .04, f.eave + .03, 0, .08, .08, f.d - .12);
  box(M.slate, 0, h - .025, 0, rx * 2, .05, .08);
}

function window(M, x, y, z, w, h, facing, scene = 0) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // The pane is behind the raised frame and a few millimetres in front of the wall.
    box(M.glass, 0, 0, .052, w - .14, h - .14, .026);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .09, .07, h, .08);
      box(M.trim, 0, s * (h / 2 - .035), .09, w - .14, .07, .08);
    }
    box(M.trim, 0, 0, .112, .035, h - .14, .025);
    box(M.trim, 0, -.05, .112, w - .14, .035, .025);
    box(M.trim, 0, -h / 2 - .035, .108, w + .1, .07, .18);
    // Simple visible room life sits behind the clean opaque glazing.
    box(M.wood, 0, -.26, .071, w - .2, .035, .04);
    if (scene % 2 === 0) {
      for (let i = -1; i <= 1; i++) {
        box(i % 2 ? M.mint : M.butter, i * w * .25, -.1, .076, .11, .22, .026);
        box(M.cream, i * w * .25, .045, .08, .09, .025, .03);
      }
      cylinder(M.pot, w * .23, .03, .081, .06, .1, { seg: 8, res: 8 });
      cylinder(M.leaf, w * .23, .14, .081, .07, .04, { seg: 8, res: 8 });
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .02, .077, .08, h - .2, .018);
      box(M.wood, 0, .18, .08, w * .62, .055, .035);
      for (let i = -1; i <= 1; i++) box(M.butter, i * .12, .29, .087, .07, .18, .03);
    }
  });
}

function frontSign(M, f, kind) {
  const panel = kind ? M.signCamp : M.signForest, sy = 2.43, sz = f.d / 2 - .39;
  box(panel, 0, sy, sz, 2.42, .55, .08);
  for (const s of [-1, 1]) box(M.trim, s * 1.16, (2.18 + sy - .27) / 2, sz - .008, .055, sy - .27 - 2.18, .055);
  const rect = kind ? [256, f.B ? 128 : 0, 256, 128] : [0, f.B ? 128 : 0, 256, 128];
  atlas(M.sign, 0, sy, sz + .046, 2.28, .5, '+z', rect, 512, 256);
}

function canopy(M, f, kind) {
  const depth = f.B ? 1.2 : .86, y = f.B ? 2.13 : 2.16, z = f.d / 2 - depth / 2;
  box(M.canopy, 0, y, z, f.w - .16, .15, depth);
  box(M.canopy, 0, y - .105, f.d / 2 - .018, f.w - .16, .07, .03);
  const stripes = Math.floor((f.w - .2) / .42);
  for (let i = 0; i < stripes; i += 2) {
    const x = -(f.w - .16) / 2 + (i + .5) * (f.w - .16) / stripes;
    box(M.trim, x, y - .104, f.d / 2 + .003, .08, .075, .012);
  }
  const postY = (0.13 + y - .08) / 2;
  for (const x of [-f.w / 2 + .19, f.w / 2 - .19]) box(M.post, x, postY, f.d / 2 - .11, .12, y - .08, .12);
  if (f.B) {
    // B keeps the original timber pergola over the deeper front canopy.
    for (let i = 0; i < 6; i++) {
      const x = -f.w / 2 + .42 + i * .43;
      box(M.wood, x, y + .105, z, .11, .11, depth - .08);
    }
    box(M.wood, -.02, y + .11, f.d / 2 - .1, f.w - .55, .1, .11);
  }
  frontSign(M, f, kind);
}

function entrance(M, f, row, kind) {
  const edge = Math.min(f.d / 2 - .035, row.entrance.z), depth = Math.max(.05, edge - f.front), x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('L19 entrance must face +z');
  const bottom = .14, top = 2.02;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .42, (bottom + top) / 2, f.front + depth / 2, .07, top - bottom, depth);
    box(M.trim, x + s * .42, (bottom + top) / 2, edge - .045, .075, top - bottom + .08, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .91, .07, depth + .08);
  box(M.door, x, (bottom + top) / 2, edge - .06, .74, top - bottom - .04, .075);
  for (const dx of [-.22, 0, .22]) box(M.trim, x + dx, 1.03, edge - .104, .018, 1.52, .018);
  box(M.brass, x + .26, .96, edge - .115, .025, .18, .035);
  box(M.brass, x + .26, .82, edge - .115, .025, .02, .05);
  box(M.step, x, .05, edge - .12, 1.0, .1, .24);
  box(M.stepTop, x, .115, edge - .13, .9, .035, .22);
  atlas(M.labels, x - .02, .59, edge - .101, .5, .08, '+z', [0, 82, 256, 34]);
  box(M.dark, x + .58, 1.58, f.front + .025, .16, .23, .12);
  box(M.lamp, x + .58, 1.58, f.front + .093, .1, .13, .02);
  box(M.trim, x - .6, 1.66, f.front + .045, .3, .12, .05);
  atlas(M.labels, x - .6, 1.66, f.front + .073, .26, .09, '+z', [0, 126, 128, 50]);
}

function rearDoor(M, f) {
  const x = f.w * -.25, z = f.back;
  // Back-facing leaf and raised frame sit just outside the rear wall plane.
  box(M.door, x, .91, z - .045, .66, 1.48, .05);
  for (const s of [-1, 1]) box(M.trim, x + s * .37, .96, z - .035, .075, 1.58, .08);
  box(M.trim, x, 1.72, z - .035, .82, .075, .08);
  box(M.brass, x + .2, .95, z - .078, .025, .18, .035);
  box(M.step, x, .05, z - .13, .88, .1, .22);
  atlas(M.labels, x, 1.9, z - .078, .55, .12, '-z', [0, 174, 256, 40]);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, .245 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  box(M.wood, x, .4 * scale, z, .025, .28 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, leaf = roundedBox(i % 2 ? M.mint : M.leaf, x + Math.cos(a) * .07 * scale,
      .46 * scale + (i % 2) * .08 * scale, z + Math.sin(a) * .05 * scale, .17 * scale, .14 * scale, .12 * scale, .035 * scale, soft);
    transform(leaf, { rotY: i * 47, about: [x, .46 * scale, z] });
  }
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .2, z, .06, .4, .28);
    box(M.dark, x + s * width * .36, .53, z - .1, .04, .4, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .4, z - .1 + i * .1, width, .05, .08);
  box(M.wood, x, .63, z - .11, width, .08, .04);
}

function utilities(M, f) {
  const y = f.B ? 1.98 : 1.83, wallX = f.w / 2 - .2, acX = wallX + .12, z = -.12;
  for (const s of [-1, 1]) box(M.dark, wallX + .135, y - .25, z + s * .22, .29, .04, .05);
  roundedBox(M.ac, acX, y, z, .2, .42, .58, .025, soft);
  for (let i = -2; i <= 2; i++) box(M.steel, acX + .105, y + i * .05, z - .08, .014, .018, .22);
  cylinder(M.dark, acX + .108, y, z + .11, .13, .014, { axis: 'x', seg: 10, res: 8 });
  box(M.pipe, wallX + .22, y - .39, z + .25, .045, .34, .04);
  const top = f.B ? 2.51 : 2.5;
  for (const px of [-f.w / 2 + .23, f.w / 2 - .23]) {
    cylinder(M.pipe, px, (top + .16) / 2, f.back + .05, .03, top - .16, { seg: 8, res: 8 });
    box(M.dark, px, top - .05, f.back + .04, .08, .04, .08);
    box(M.pipe, px, .13, f.back + .08, .06, .07, .14);
  }
  // A low, wide roof vent remains below the ridge in both forms.
  const vx = f.B ? .52 : .72, vz = -2.0;
  const roofY = f.eave + (rowHeight(f) - f.eave) * (1 - Math.abs(vz) / (f.d / 2));
  const vy = roofY + .13;
  box(M.steel, vx, vy, vz, .46, .22, .3);
  box(M.slate, vx, vy + .125, vz, .52, .035, .34);
  for (let i = 0; i < 3; i++) box(M.dark, vx - .14 + i * .14, vy + .02, vz + .16, .025, .08, .025);
}

function rowHeight(f) { return f.B ? 4.43 : 3.8983; }

function streetDetails(M, f, kind) {
  const z = f.d / 2 - .2;
  bench(M, f.wx[1], z - .24, f.B ? 1.03 : .95);
  plant(M, -f.w / 2 + .42, z - .18, f.B ? .96 : .82);
  plant(M, f.w / 2 - .42, z - .2, .7);
  // Two compact bins and a small rack are tucked beside the rear service door.
  const bz = f.back + .17, bx = f.w * .25;
  for (let i = 0; i < 2; i++) {
    const x = bx + i * .38;
    roundedBox(i ? M.binGreen : M.binBlue, x, .23, bz, .28, .46, .2, .02, soft);
    box(M.dark, x, .48, bz, .31, .035, .21);
    box(M.trim, x, .29, bz - .106, .12, .08, .01);
  }
  for (let i = -1; i <= 1; i++) {
    box(M.dark, -f.w / 2 + .55 + i * .15, .08, f.front - .01, .025, .16, .025);
    cylinder(M.metal, -f.w / 2 + .55 + i * .15, .28, f.front - .04, .035, .42, { axis: 'z', seg: 8, res: 8 });
  }
  if (kind) box(M.trim, f.w * .24, 1.05, f.front + .02, .34, .58, .04);
}

function fitCatalogBounds(row) {
  const parts = allParts();
  const positions = parts.flatMap(p => p.positions);
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const target = [row.w, row.h, row.d], mid = [0, 1, 2].map(k => (min[k] + max[k]) / 2);
  const scale = [0, 1, 2].map(k => target[k] / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (p.positions[i + k] - mid[k]) * scale[k] + (k === 1 ? target[k] / 2 : 0);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    if (p.box) {
      const a = p.positions;
      p.box = { min: [0, 1, 2].map(k => Math.min(...a.filter((_, i) => i % 3 === k))),
        max: [0, 1, 2].map(k => Math.max(...a.filter((_, i) => i % 3 === k))) };
    }
  }
}

export async function makeCentre(row, kind = 0) {
  const B = row.h > 4, f = plan(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Saturated ochre survives the renderer's baked shade without becoming grey.
  add('wall', B ? [.69, .44, .2, 1] : [.67, .44, .2, 1]);
  add('gable', B ? [.8, .57, .29, 1] : [.76, .55, .29, 1]);
  add('trim', [.96, .9, .72, 1]); add('cream', rgba(P.cream)); add('step', rgba(P.sand, .92)); add('stepTop', rgba(P.cream, .8));
  add('roof', [.12, .18, .21, 1]); add('slate', [.11, .16, .19, 1]);
  add('canopy', [.13, .2, .23, 1]); add('door', kind ? [.07, .16, .23, 1] : [.045, .22, .18, 1]);
  add('glass', kind ? [.27, .57, .62, 1] : [.23, .61, .56, 1]); add('dark', rgba(P.charcoal, .42));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('post', rgba(P.walnut || [150, 108, 78], .92));
  add('brass', rgba(P.brass, .85)); add('steel', rgba(P.steel, .54)); add('metal', rgba(P.charcoal, .58));
  add('pipe', rgba(P.teal, .65)); add('ac', rgba(P.cream, .88)); add('pot', rgba(P.clay, .78)); add('leaf', rgba(P.sage, .66));
  add('mint', rgba(P.mint, .72)); add('butter', rgba(P.butter, .78)); add('curtain', rgba(kind ? P.lilac : P.peach, .8));
  add('binBlue', rgba(P.navy, .8)); add('binGreen', rgba(P.sage, .82)); add('signForest', kind ? [.25, .34, .3, 1] : [.12, .3, .25, 1]);
  add('signCamp', kind ? [.46, .24, .15, 1] : [.4, .24, .14, 1]); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.step, 0, .08, 0, f.w - .12, .16, f.d - .12);
  box(M.wall, 0, (0.16 + f.eave - .06) / 2, (f.front + f.back) / 2, f.w - .4, f.eave - .22, f.d - .84);
  box(M.stepTop, 0, .18, 0, f.w - .3, .05, f.d - .3);
  if (B) roofB(M, f, row.h); else roofA(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.35, f.front + .012, f.ww, 1.02, '+z', kind + i);
    window(M, f.wx[i], 1.35, f.back - .012, f.ww, 1.02, '-z', kind + i + 2);
  }
  for (const z of f.sideZ) {
    window(M, f.right + .012, 1.34, z, .78, .94, '+x', kind + 1);
    window(M, f.left - .012, 1.34, z, .78, .94, '-x', kind + 2);
  }
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f); streetDetails(M, f, kind);
  fitCatalogBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
