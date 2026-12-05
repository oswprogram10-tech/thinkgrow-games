import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld389-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

export function form(row) {
  const B = /-b-v1$/.test(row.short || '') || row.name.includes('B ·');
  const eave = B ? row.h - .93 : row.h - 1.13;
  const cx = 0, cz = 0, wallW = row.w - .24;
  const front = row.entrance.z - .12, back = -row.d / 2 + .21, wallD = front - back;
  const bodyZ = (front + back) / 2;
  const wingW = B ? 5.05 : 4.85, wingD = .72, doorZ = row.entrance.z;
  return { B, cx, cz, bodyZ, wallW, wallD, front, back, left: -wallW / 2, right: wallW / 2,
    eave, wingW, wingD, px: row.entrance.x, doorZ, wingBack: doorZ - wingD, wingFront: doorZ + .035,
    peak: row.h, roofW: row.w, roofD: row.d };
}

function face(material, vertices, normals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n0) || 1, n = n0.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, rotY, draw) {
  const start = allParts().length; draw();
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function barrelRoof(M, f) {
  const rx = f.roofW / 2, rise = f.peak - f.eave, halfD = f.roofD / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + rise * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.roof, [[...a, -halfD], [...a, halfD], [...b, halfD], [...b, -halfD]]);
  }
  for (const s of [-1, 1]) {
    const endZ = s > 0 ? f.front : f.back;
    const end = [[f.cx, f.eave, endZ], ...arc.map(([x, y]) => [x, y, endZ])];
    face(M.wall, s > 0 ? end.reverse() : end);
    box(M.roof, f.cx + s * (rx - .025), f.eave - .035, 0, .05, .07, f.roofD);
  }
}

function gableRoof(M, f) {
  const halfW = f.roofW / 2, halfD = f.roofD / 2, ridge = f.peak;
  face(M.roof, [[-halfW, f.eave, -halfD], [halfW, f.eave, -halfD], [halfW, ridge, 0], [-halfW, ridge, 0]].reverse());
  face(M.roof, [[halfW, f.eave, halfD], [-halfW, f.eave, halfD], [-halfW, ridge, 0], [halfW, ridge, 0]].reverse());
  for (const x of [-halfW, halfW]) {
    const end = [[x, f.eave, -halfD], [x, f.eave, halfD], [x, ridge, 0]];
    face(M.wall, x < 0 ? end : end.reverse());
  }
  box(M.roof, 0, ridge - .025, 0, f.roofW, .05, .10);
}

function lowVent(M, f) {
  if (!f.B) return;
  const x = f.B ? -.95 : -.85, z = -.95;
  if (f.B) {
    const y = f.eave + (f.peak - f.eave) * (1 - Math.abs(z) / (f.roofD / 2));
    box(M.dark, x, y + .055, z, .84, .11, .38);
    box(M.trim, x, y + .12, z, .96, .04, .44);
    for (let i = 0; i < 4; i++) box(M.steel, x - .28 + i * .19, y + .125, z + .21, .035, .018, .25);
  } else {
    const y = f.eave + (f.peak - f.eave) * Math.sqrt(Math.max(.01, 1 - (x / (f.roofW / 2)) ** 2));
    const slope = -(f.peak - f.eave) * x / ((f.roofW / 2) ** 2 * Math.sqrt(Math.max(.01, 1 - (x / (f.roofW / 2)) ** 2)));
    const p = box(M.steel, x, y + .045, z, .72, .08, .36);
    transform(p, { rotZ: Math.atan(slope) * 180 / Math.PI, about: [x, y, z] });
    const cap = box(M.trim, x, y + .10, z, .78, .045, .40);
    transform(cap, { rotZ: Math.atan(slope) * 180 / Math.PI, about: [x, y, z] });
  }
}

function shell(M, f) {
  box(M.stone, f.cx, .08, f.bodyZ, f.wallW + .12, .16, f.wallD + .12);
  box(M.wall, f.cx, (.16 + f.eave) / 2, f.bodyZ, f.wallW, f.eave - .16, f.wallD);
  if (f.B) gableRoof(M, f); else barrelRoof(M, f);
  lowVent(M, f);
  for (const x of [f.left + .03, f.right - .03]) {
    cylinder(M.pipe, x, (f.eave + .16) / 2, f.back - .035, .032, f.eave - .16, { seg: 8, res: 12 });
    for (const y of [.55, 1.7, 2.85]) box(M.dark, x, y, f.back - .07, .08, .026, .06);
    box(M.pipe, x, .18, f.back - .08, .07, .08, .12);
  }
  if (f.B) {
    for (const s of [-1, 1]) box(M.pipe, 0, f.eave - .05, s * (f.roofD / 2 - .03), f.wallW - .15, .06, .06);
  } else {
    for (const s of [-1, 1]) box(M.pipe, s * (f.roofW / 2 - .03), f.eave - .05, 0, .06, .06, f.roofD - .15);
  }
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing === '-z' ? 180 : 0, () => {
    box(M.dark, 0, 0, .035, .14, .22, .07);
    box(M.lamp, 0, 0, .077, .095, .14, .018);
    box(M.dark, 0, .13, .05, .19, .035, .10);
  });
}

function door(M, x, z, facing = '+z', rear = false) {
  local(x, 0, z, facing === '-z' ? 180 : 0, () => {
    const h = rear ? 1.72 : 1.78, w = rear ? .78 : .78;
    box(M.door, 0, .18 + h / 2, .025, w, h, .06);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .045), .18 + h / 2, .045, .07, h + .08, .08);
    box(M.trim, 0, .18 + h + .04, .045, w + .16, .08, .08);
    if (rear) {
      box(M.glass, 0, 1.38, .062, .44, .30, .016);
      box(M.trim, 0, 1.38, .075, .025, .30, .02);
      for (let i = 0; i < 3; i++) box(M.dark, 0, .40 + i * .07, .07, .42, .018, .014);
    } else {
      for (const s of [-1, 1]) box(M.glass, s * .16, 1.30, .062, .22, .62, .018);
      for (const s of [-1, 1]) box(M.brass, s * .27, 1.04, .08, .018, 1.20, .018);
      atlas(M.labels, [0, 0, 128, 32], -.03, .58, .062, .50, .12);
    }
    box(M.brass, .25, 1.02, .095, .026, .22, .028);
    box(M.stone, 0, .045, .035, w + .22, .09, .28);
    box(M.trim, 0, .12, .025, w + .08, .07, .18);
    box(M.dark, 0, .157, .055, w - .12, .008, .12);
  });
}

function window(M, x, y, z, w, h, facing = '+z', show = null) {
  const rot = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, rot, () => {
    box(M.glass, 0, 0, .045, w - .14, h - .14, .035);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .035), 0, .065, .07, h, .08);
      box(M.trim, 0, s * (h / 2 - .035), .065, w - .14, .07, .08);
    }
    box(M.trim, 0, 0, .092, .035, h - .14, .025);
    box(M.trim, 0, -.03, .092, w - .14, .035, .025);
    box(M.trim, 0, -h / 2 - .006, .055, w + .10, .075, .18);
    if (show) show(w - .22);
    else {
      box(M.curtain, -w / 2 + .15, 0, .074, .09, h - .20, .014);
      box(M.curtain, w / 2 - .15, 0, .074, .09, h - .20, .014);
      box(M.plant, w * .20, -h / 2 + .15, .084, .11, .14, .025);
      box(M.leaf, w * .20, -h / 2 + .27, .092, .16, .15, .02);
    }
  });
}

function frontDisplay(M, width, hockey, B) {
  box(M.wood, 0, -.32, .10, width, .04, .05);
  if (hockey) {
    box(M.dark, -.16 * width, -.18, .12, .035, .33, .022);
    transform(allParts()[allParts().length - 1], { rotZ: 25, about: [-.16 * width, -.18, .12] });
    box(M.brass, -.16 * width + .04, .10, .12, .06, .025, .025);
    cylinder(M.red, .20 * width, -.15, .125, .09, .025, { axis: 'z', seg: 10, res: 10 });
    box(M.steel, .20 * width, -.03, .113, .16, .035, .025);
  } else {
    for (const x of [-.22, .02, .26].map(v => v * width)) {
      cylinder(M.stone, x, -.20, .12, .08, .14, { seg: 10, res: 10 });
      cylinder(M.red, x, -.115, .12, .05, .025, { seg: 10, res: 10 });
    }
    box(M.wood, -.25 * width, -.03, .13, .028, .38, .028);
    transform(allParts()[allParts().length - 1], { rotZ: 23, about: [-.25 * width, -.03, .13] });
  }
  if (B) box(M.accent, .30 * width, .02, .12, .18, .12, .025);
}

function frontWing(M, f) {
  const z = f.doorZ - f.wingD / 2 + .03;
  box(M.stone, f.px, .08, z, f.wingW + .12, .16, f.wingD + .12);
  box(M.wall, f.px, 1.25, z, f.wingW, 2.18, f.wingD);
  const left = f.px - f.wingW / 2, right = f.px + f.wingW / 2;
  for (const dx of [-1.45, 1.45]) window(M, f.px + dx, 1.23, f.wingFront, 1.58, 1.18, '+z', w => frontDisplay(M, w, !f.curling, f.B));
  door(M, f.px, f.doorZ - .005);
  box(M.canopy, f.px, 2.36, f.doorZ + .22, f.wingW + .20, .15, .46);
  box(M.canopy, f.px, 2.275, f.doorZ + .425, f.wingW + .20, .025, .035);
  for (const dx of [-f.wingW / 2 + .18, f.wingW / 2 - .18]) {
    box(M.dark, f.px + dx, 2.23, f.doorZ + .22, .23, .045, .14);
    box(M.lamp, f.px + dx, 2.20, f.doorZ + .22, .16, .018, .075);
  }
  roundedBox(M.signBacking, f.px, 2.93, f.doorZ + .08, 2.64, .58, .09, .016, soft);
  atlas(M.sign, [f.B ? 256 : 0, (f.curling ? 128 : 0) + (f.B ? 64 : 0), 256, 64],
    f.px, 2.93, f.doorZ + .131, 2.52, .50, '+z', 512, 256);
  atlas(M.labels, [f.B ? 128 : 0, 192, 128, 32], f.px - .58, 1.82, f.doorZ + .057, .44, .11);
  lamp(M, f.px + .56, 1.83, f.doorZ - .01);
  box(M.trim, f.px, .16, f.doorZ + .09, .96, .06, .28);
  box(M.trim, f.px, .23, f.doorZ + .12, .84, .06, .20);
  void left; void right;
}

function sideDetails(M, f) {
  const y = f.B ? 2.42 : 2.26;
  for (const z of [-1.45, 0, 1.45]) window(M, f.right - .035, y, z, 1.16, .78, '+x');
  // A mounted rink-rules board: its back touches the side wall, with print
  // offset a few millimetres beyond the frame so neither surface z-fights.
  roundedBox(M.signBacking, f.right + .025, 1.35, 2.05, .08, .92, .78, .012, soft);
  atlas(M.labels, [0, 128, 256, 32], f.right + .071, 1.35, 2.05, .62, .72, '+x');
}

function rearDetails(M, f) {
  const x = f.B ? 1.65 : -.9;
  door(M, x, f.back + .01, '-z', true);
  lamp(M, x + .58, 1.82, f.back + .01, '-z');
  atlas(M.labels, [0, 96, 256, 32], x, 2.10, f.back - .012, .95, .13, '-z');
  // Compact compressor/AC box and its grille, fully attached to the rear wall.
  roundedBox(M.ac, f.B ? -1.45 : 1.25, 2.42, f.back - .085, .86, .48, .18, .025, soft);
  for (let i = 0; i < 5; i++) box(M.steel, (f.B ? -1.45 : 1.25) - .22, 2.25 + i * .075, f.back - .18, .32, .018, .012);
  box(M.pipe, (f.B ? -1.45 : 1.25) + .40, 1.88, f.back - .025, .045, 1.05, .06);
  for (const s of [-1, 1]) {
    const bx = f.left + 1.0 + (s + 1) * .55;
    roundedBox(s < 0 ? M.bin : M.accent, bx, .34, f.back - .06, .22, .42, .24, .015, soft);
    box(M.dark, bx, .57, f.back - .06, .25, .035, .26);
    atlas(M.labels, [s < 0 ? 0 : 128, 64, 128, 32], bx, .35, f.back - .186, .15, .07, '-z');
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .14 * scale, .28 * scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .285 * scale, z, .15 * scale, .04 * scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .06 * scale, zz = z + Math.sin(a) * .06 * scale;
    box(M.leaf, xx, .43 * scale, zz, .022, .26 * scale, .022);
    box(i % 2 ? M.leafLight : M.leaf, xx, .58 * scale, zz, .13 * scale, .11 * scale, .09 * scale);
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .50, .20, z, .055, .40, .30);
    box(M.dark, x + s * .50, .59, z - .13, .04, .46, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .10 + i * .10, 1.48, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .63 + i * .11, z - .13, 1.48, .075, .035);
}

function street(M, f) {
  bench(M, f.px + (f.B ? 1.75 : 2.0), f.doorZ + .12);
  plant(M, f.px - f.wingW / 2 + .22, f.doorZ + .10, .72);
  plant(M, f.px + f.wingW / 2 - .22, f.doorZ + .10, .86);
  for (let i = 0; i < 2; i++) {
    const x = f.px + f.wingW / 2 + .33 + i * .28;
    roundedBox(i ? M.steel : M.accent, x, .25, f.doorZ + .16, .23, .50, .25, .015, soft);
    box(M.dark, x, .52, f.doorZ + .16, .25, .035, .27);
    atlas(M.labels, [i ? 128 : 0, 64, 128, 32], x, .27, f.doorZ + .29, .16, .07);
  }
  // Two grounded hoops suggest a bicycle rack without a plaza or added base.
  const rx = f.px - f.wingW / 2 + .65, rz = f.doorZ + .20;
  for (const dx of [-.25, .25]) {
    cylinder(M.pipe, rx + dx, .30, rz - .16, .026, .60, { seg: 6, res: 12 });
    cylinder(M.pipe, rx + dx, .59, rz, .026, .34, { axis: 'z', seg: 6, res: 12 });
  }
}

function exactBounds(row) {
  const ps = allParts().filter(p => !p.decal), low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const lo = Math.min(...ps.map(p => p.box.min[k])), hi = Math.max(...ps.map(p => p.box.max[k]));
    if (Math.abs(lo - low[k]) > 0.00001 || Math.abs(hi - high[k]) > 0.00001) throw Error(`L13 bounds ${k}: ${lo} .. ${hi}, expected ${low[k]} .. ${high[k]}`);
  }
}

export default async function make(row) {
  const f = form(row); f.curling = row.name.includes('컬링');
  const materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.push({ name: `ice-${name}`, color, ...extra }) - 1; };
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.947, .871, .708, 1]); add('stone', [.58, .52, .41, 1]);
  add('roof', [.122, .178, .202, 1]); add('glass', [.347, .624, .558, 1]);
  add('canopy', f.curling ? (f.B ? [.28, .40, .27, 1] : [.36, .43, .18, 1]) : (f.B ? [.12, .29, .42, 1] : [.12, .40, .43, 1]));
  add('door', f.curling ? (f.B ? [.12, .22, .23, 1] : [.20, .29, .16, 1]) : (f.B ? [.06, .17, .30, 1] : [.07, .25, .30, 1]));
  add('accent', f.curling ? (f.B ? [.20, .42, .34, 1] : [.45, .42, .14, 1]) : (f.B ? [.08, .28, .48, 1] : [.08, .42, .45, 1]));
  add('signBacking', f.curling ? [.16, .30, .24, 1] : [.08, .24, .34, 1]);
  add('brass', [.66, .44, .15, 1]); add('dark', rgb(P.charcoal, .36)); add('steel', rgb(P.steel, .48));
  add('pipe', rgb(P.warmGrey, .55)); add('lamp', rgb(P.butter)); add('curtain', rgb(f.B ? P.lilac : P.peach, .92));
  add('plant', rgb(P.clay, .72)); add('pot', rgb(P.clay, .74)); add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .58));
  add('red', [.56, .10, .08, 1]); add('ac', rgb(P.mint, .74)); add('bin', rgb(P.sage, .72));
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f); frontWing(M, f); sideDetails(M, f); rearDetails(M, f); street(M, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
