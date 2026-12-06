import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld461-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 20 };

// Plans measured from the source GLB components, including their off-centre wings.
// The third source has nine full floors and a complete, set-back tenth floor.
function form(row, kind) {
  const measured = [
    { cx: 0, cz: -.26, bw: 5.8, bd: 4.6, floors: 6, top: 10.06 },
    { cx: -.925, cz: -.635, bw: 4.9, bd: 4.4, floors: 7, top: 11.71,
      wing: { cx: 2.225, cz: .165, bw: 2.3, bd: 4.3, floors: 2, top: 3.46 } },
    { cx: 0, cz: -.81, bw: 4.8, bd: 4.6, floors: 9, top: 15.01,
      wing: { cx: 0, cz: 1.69, bw: 3.3, bd: 1.8, floors: 2, top: 3.46 },
      upper: { cx: 0, cz: -.81, bw: 2.9, bd: 3.2, floors: 1, top: 16.66, bottom: 15.01 } },
  ][kind];
  function edges(f) {
    return { ...f, bottom: f.bottom ?? .16, left: f.cx - f.bw / 2, right: f.cx + f.bw / 2,
      front: f.cz + f.bd / 2, back: f.cz - f.bd / 2 };
  }
  const f = edges(measured);
  if (f.wing) f.wing = edges(f.wing);
  if (f.upper) f.upper = edges(f.upper);
  const e = row.entrance;
  if (!e || e.nx !== 0 || e.nz !== 1 || Math.abs(e.z - (f.wing ?? f).front - .64) > 1e-6)
    throw Error('Unexpected residence entrance plan');
  return f;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

// The source's 65 mm border and 75 mm depth, with a flat ring and soft outside
// normals. Sharing the outside corners keeps every upper-floor frame inexpensive.
function frame(material, w, h) {
  const outer = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const inner = outer.map(([x, y]) => [x - Math.sign(x) * .065, y - Math.sign(y) * .065]);
  const positions = [...outer.map(p => [...p, .0625]), ...inner.map(p => [...p, .0625]),
    ...outer.map(p => [...p, -.0125])].flat();
  const normal = ([x, y], z) => {
    const n = [Math.sign(x) * (z ? .16 : 1), Math.sign(y) * (z ? .16 : 1), z ? 1 : 0];
    const l = Math.hypot(...n); return n.map(v => v / l);
  };
  const normals = [...outer.flatMap(p => normal(p, 1)), ...inner.flatMap(() => [0, 0, 1]),
    ...outer.flatMap(p => normal(p, 0))];
  const indices = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    indices.push(i, j, j + 4, i, j + 4, i + 4, i + 8, j + 8, j, i + 8, j, i);
  }
  allParts().push({ material, positions, normals, indices, uvs: positions.flatMap((v, i) => i % 3 === 2 ? [] : [v]),
    box: { min: [-w / 2, -h / 2, -.0125], max: [w / 2, h / 2, .0625] } });
}

function exposedBox(material, x, y, z, w, h, d, keep = [0, 2, 4, 5]) {
  const p = box(material, x, y, z, w, h, d), original = { positions: p.positions, normals: p.normals, uvs: p.uvs };
  p.positions = []; p.normals = []; p.uvs = []; p.indices = [];
  for (const face of keep) {
    const base = p.positions.length / 3;
    p.positions.push(...original.positions.slice(face * 12, face * 12 + 12));
    p.normals.push(...original.normals.slice(face * 12, face * 12 + 12));
    p.uvs.push(...original.uvs.slice(face * 8, face * 8 + 8));
    // Preserve the winding of the original box face.
    const flip = [0, 3, 4].includes(face);
    p.indices.push(...(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(i => i + base));
  }
  return p;
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    frame(M.trim, w, h);
    const iw = w - .13, ih = h - .13;
    // The original is opaque flat jade glass. No reflection noise or transparency.
    decal(M.glass, 0, 0, .09, iw, ih, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (iw / 2 - .043), .02, .096, .066, ih - .04, '+z');
    if (scene % 4 === 0) {
      decal(M.wood, 0, -ih / 2 + .12, .099, iw * .7, .035, '+z');
      decal(M.accent, -iw * .19, -ih / 2 + .22, .101, iw * .19, .17, '+z');
      decal(M.leaf, iw * .21, -ih / 2 + .24, .101, iw * .14, .16, '+z');
      decal(M.pot, iw * .21, -ih / 2 + .15, .104, iw * .14, .08, '+z');
    } else if (scene % 4 === 1) {
      decal(M.curtainShade, 0, -ih * .28, .1, iw * .7, ih * .2, '+z');
      decal(M.butter, -iw * .18, -ih * .22, .103, iw * .25, ih * .09, '+z');
    }
    decal(M.trim, 0, 0, .116, .035, ih, '+z');
    decal(M.trim, 0, -.0475, .119, iw, .035, '+z');
    exposedBox(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function roof(M, f, blueInset = false) {
  box(M.roof, f.cx, f.top + .065, f.cz, f.bw + .3, .13, f.bd + .3);
  // The low wing's blue roof panel is present in both sources that have a wing.
  if (blueInset) box(M.canopy, f.cx, f.top + .13, f.cz, f.bw + .25, .16, f.bd + .25);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .15), f.top + .14, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, f.top + .14, f.cz + s * (f.bd / 2 + .15), f.bw + .2, .28, .1);
  }
}

function shell(M, f, isWing = false) {
  box(M.stone, f.cx, f.bottom - .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(isWing ? M.trim : M.wall, f.cx, (f.bottom + f.top) / 2, f.cz, f.bw, f.top - f.bottom, f.bd);
  for (let floor = 1; floor < f.floors; floor++)
    box(M.trim, f.cx, f.bottom + floor * 1.65 + .0025, f.cz, f.bw + .09, .075, f.bd + .09);
  roof(M, f, isWing);
}

function towerWindows(M, f, kind, upper = false) {
  const n = upper ? 2 : 4;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = f.bottom + .88 + floor * 1.65;
    for (let i = 0; i < n; i++) {
      const x = f.cx + ((i + 1) / (n + 1) - .5) * f.bw;
      window(M, x, y, f.back, .79, .9, 180, floor + i + 2);
      // The source's projecting entrance hides these ground/first-floor windows.
      if (!(kind === 2 && !upper && floor < 2))
        window(M, x, y, f.front, .79, .9, 0, floor + i);
    }
    const sides = upper ? 2 : 3;
    for (let i = 0; i < sides; i++) {
      const z = f.cz + ((i + 1) / (sides + 1) - .5) * f.bd;
      window(M, f.left, y, z, .73, .9, -90, floor + i + 2);
      if (!(kind === 1 && floor < 2)) window(M, f.right, y, z, .73, .9, 90, floor + i + 1);
    }
  }
}

function balconies(M, f) {
  const width = f.bw - .1, cx = f.cx, z = f.front + .3;
  for (let floor = 0; floor < f.floors; floor++) {
    const base = .16 + floor * 1.65;
    box(M.stone, cx, base + .055, z, width, .11, .58);
    // Retain the source's 80 mm full-height end posts and 45 mm side panels.
    for (const s of [-1, 1]) {
      box(M.trim, cx + s * width / 2, base + .825, f.front + .5, .08, 1.65, .08);
      box(M.trim, cx + s * width / 2, base + .355, z, .045, .55, .58);
    }
    if (floor) box(M.trim, cx, base + .6075, f.front + .59, width, .055, .055);
    else for (const s of [-1, 1]) box(M.trim, cx + s * (width / 4 + .3), base + .6075,
      f.front + .59, width / 2 - .6, .055, .055);
    for (let j = 0; j <= 10; j++) {
      const x = cx + (j / 10 - .5) * width;
      if (!floor && Math.abs(x - cx) < .62) continue;
      box(M.rail, x, base + .33, f.front + .59, .035, .5, .035);
    }
  }
}

function entrance(M, row, f, kind) {
  const entry = f.wing ?? f, x = row.entrance.x, wall = entry.front, front = row.d / 2;
  // The entrance marker is the open porch's approach. Keep the leaf at its
  // measured wall position; the source porch has no side or front walls.
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, wall + .06, .08, 1.42, .08);
  box(M.trim, x, 1.54, wall + .06, .82, .08, .08);
  box(M.door, x, .81, wall + .125, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, wall + .164, .018, 1.1, .012);
  for (const y of [.75, .91]) box(M.brass, x + .2378, y, wall + .185, .03, .025, .05);
  box(M.brass, x + .2378, .83, wall + .214, .026, .185, .025);
  box(M.stone, x, .04, wall + .28, 1.34, .08, .5);
  box(M.stone, x, .08, front - .17, 1.18, .16, .34);
  box(M.trim, x, .135, wall + .16, .98, .05, .3);
  box(M.dark, x, .165, wall + .21, .7, .01, .17);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
    box(M.brass, x + s * .53, .1, wall + .59, .075, .2, .075);
  }
  box(M.canopy, x, 1.69, front - .36, 1.42, .1, .72);
  box(M.trim, x, 1.632, front - .025, 1.42, .016, .035);
  const sy = kind === 0 ? 2.005 : 2.43, sw = kind === 0 ? 2.1 : 2.2;
  roundedBox(M.door, x, sy, wall + .05, sw + .08, .45, .1, .02, soft);
  label(M.sign, [0, kind * 64, 512, 64], x, sy, wall + .106, sw, .39, '+z', 512, 256);
  const px = x - (kind === 1 ? .94 : .9);
  box(M.door, px, 1.72, wall + .03, .36, .19, .06);
  label(M.labels, [kind * 85, 0, 85, 40], px, 1.72, wall + .066, .33, .155);
  box(M.brass, px, 1.39, wall + .05, .27, .24, .1);
  box(M.dark, px, 1.45, wall + .107, .19, .025, .014);
  label(M.labels, [0, 40, 256, 24], px, 1.34, wall + .108, .23, .04);
  const lx = x + (kind === 1 ? .93 : .9);
  box(M.metal, lx, 1.72, wall + .045, .13, .21, .09);
  box(M.lamp, lx, 1.72, wall + .1, .09, .13, .02);
  box(M.metal, lx, 1.84, wall + .08, .17, .035, .16);
  for (const dx of [-.23, .23]) box(M.lamp, x + dx, 1.628, wall + .36, .18, .015, .2);
  if (f.wing) {
    const wing = f.wing;
    for (let i = 0; i < (kind === 1 ? 2 : 3); i++) {
      if (kind === 2 && i === 1) continue;
      const wx = wing.cx + ((i + .5) / (kind === 1 ? 2 : 3) - .5) * wing.bw * (kind === 1 ? 1.4 : 1.05);
      window(M, wx, .955, wing.front, .81, 1.15, 0, i);
    }
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .15 * scale, .26 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, .255 * scale, z, .165 * scale, .045 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, .281 * scale, z, .135 * scale, .008, { seg: 8, res: 20 });
  box(M.wood, x, .42 * scale, z, .027, .29 * scale, .027);
  for (let i = 0; i < 3; i++) {
    const y = (.42 + i * .09) * scale, xx = x + (i % 2 ? -.06 : .05) * scale;
    roundedBox(i % 2 ? M.leafLight : M.leaf, xx, y, z, .25 * scale, .23 * scale, .2 * scale, .055 * scale, soft);
  }
}

function bench(M, x, z, w = 1.05) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .34, .2, z, .055, .4, .28);
    box(M.metal, x + s * w * .34, .51, z - .11, .035, .3, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .105 + i * .105, w, .05, .085);
  for (const y of [.54, .65]) box(M.wood, x, y, z - .11, w, .08, .035);
}

function airConditioner(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .23, -.245, .085, .035, .04, .17);
      box(M.metal, s * .23, -.14, .025, .035, .21, .05);
    }
    roundedBox(M.trim, 0, 0, .08, .72, .42, .14, .018, soft);
    cylinder(M.dark, -.14, 0, .16, .145, .012, { axis: 'z', seg: 12, res: 20 });
    cylinder(M.steel, -.14, 0, .17, .045, .01, { axis: 'z', seg: 8, res: 20 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.14, i * .045, .18, .23, .012, .01);
    for (let i = 0; i < 4; i++) box(M.pipe, .2, -.11 + i * .07, .16, .14, .016, .015);
    box(M.pipe, .39, -.15, .035, .035, .47, .07);
  });
}

function services(M, f, kind) {
  const px = f.left + .12, top = f.top - .08;
  cylinder(M.pipe, px, (top + .12) / 2, f.back - .07, .03, top - .12, { seg: 8, res: 20 });
  box(M.pipe, px, top, f.back - .04, .06, .06, .08);
  box(M.pipe, px, .12, f.back - .105, .06, .06, .13);
  for (let y = .5; y < top; y += 2.1) box(M.metal, px, y, f.back - .035, .09, .035, .07);
  // Mounted in the blank spandrels, not on a roof or over a window.
  airConditioner(M, f.cx + f.bw * .29, 1.64, f.back, 180);
  airConditioner(M, f.cx - f.bw * .12, 4.94, f.back, 180);
  const rearX = f.cx;
  local(rearX, 0, f.back, 180, () => {
    for (const s of [-1, 1]) box(M.trim, s * .34, .86, .04, .07, 1.4, .08);
    box(M.trim, 0, 1.525, .04, .61, .07, .08);
    box(M.door, 0, .84, .085, .61, 1.36, .07);
    box(M.brass, .2, .85, .14, .025, .16, .035);
    box(M.stone, 0, .06, .09, .8, .12, .18);
    box(M.trim, 0, .145, .07, .7, .05, .14);
    label(M.labels, [0, 192, 256, 32], 0, 1.665, .008, .57, .1);
  });
  for (let i = 0; i < 2; i++) {
    const x = f.right - .25 - i * .36, z = f.back - .095;
    box(i ? M.rail : M.accent, x, .22, z, .28, .44, .18);
    box(M.metal, x, .456, z, .3, .032, .2);
    label(M.labels, [i * 128, 64, 128, 24], x, .31, z - .102, .24, .055, '-z');
  }
  const entry = f.wing ?? f, z = entry.front + .3;
  if (kind === 0) {
    local(0, .27, 0, 0, () => {
      bench(M, f.cx + 1.92, z, .95);
      plant(M, f.cx - 2.3, z, .83);
    });
  } else if (kind === 1) {
    bench(M, f.cx - .62, f.front + .29, 1.16);
    plant(M, f.cx - 1.5, f.front + .27, .95);
    plant(M, entry.right - .16, entry.front + .34, .7);
  } else {
    bench(M, entry.cx + 1.13, entry.front + .3, .72);
    plant(M, entry.cx - 1.25, entry.front + .33, .83);
  }
  const nx = kind === 0 ? f.left + .65 : kind === 1 ? f.cx + .4 : entry.cx - .95;
  const nz = kind === 2 ? entry.front : f.front, ny = kind === 2 ? 3 : 2.01;
  box(M.brass, nx, ny, nz + .028, .46, .26, .056);
  label(M.labels, [kind * 85, 88, 85, 76], nx, ny, nz + .062, .42, .23);
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...bounds.map(b => b.min[k])), max = Math.max(...bounds.map(b => b.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6)
      throw Error(`Residence bounds ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`Residence point budget exceeded: ${points}`);
}

export async function makeResidence(row, kind) {
  const f = form(row, kind), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.9473, .8714, .7084, 1]][kind]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('rail', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', [[.075, .235, .18, 1], [.065, .095, .23, 1], [.065, .18, .24, 1]][kind]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('steel', rgba(P.steel, .48));
  add('pipe', rgba(P.teal, .48)); add('dark', rgba(P.charcoal, .25));
  add('curtain', rgba([P.cream, P.lilac, P.sky][kind], .94));
  add('curtainShade', rgba([P.peach, P.lilac, P.mint][kind], .6));
  add('accent', rgba([P.clay, P.lilac, P.teal][kind], .68));
  add('pot', rgba([P.clay, P.sky, P.peach][kind], .72));
  add('leaf', rgba(P.sage, .35)); add('leafLight', rgba(P.mint, .53));
  add('soil', rgba(WOODS.walnut.base, .22)); add('lamp', rgba(P.butter)); add('butter', rgba(P.butter, .86));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f);
  towerWindows(M, f, kind);
  if (f.wing) shell(M, f.wing, true);
  if (f.upper) { shell(M, f.upper); towerWindows(M, f.upper, kind, true); }
  if (kind === 0) balconies(M, f);
  entrance(M, row, f, kind);
  services(M, f, kind);
  exactBounds(row);
  // The initial comparison showed the default .55 bake making the nested window
  // details, slate/parapets and cream facades darker than the unbaked originals.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
