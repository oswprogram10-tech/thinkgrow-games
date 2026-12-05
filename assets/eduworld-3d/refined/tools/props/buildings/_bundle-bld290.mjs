import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { sourceParts } from './_bundle-bld290-source.mjs';
import { bundleTextures } from './_bundle-bld290-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const near = (a, b) => Math.abs(a - b) < .0001;
const center = part => part.box.min.map((v, k) => (v + part.box.max[k]) / 2);
const dimensions = part => part.box.max.map((v, k) => v - part.box.min[k]);

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

// Derive the plan from the actual original, so every source size and offset survives.
function form(row, source) {
  const B = row.short.includes('-b-');
  const main = source.find(p => near(p.box.min[1], .18) && dimensions(p)[0] > row.w * .8 && dimensions(p)[1] > 3);
  const pavilion = source.find(p => near(p.box.min[1], .18) && near(p.box.max[1], 2.28) && dimensions(p)[0] > 3);
  const canopy = source.find(p => near(p.color[0], .283147) && near(dimensions(p)[1], .13));
  const standing = source.find(p => near(p.box.min[1], 2.32) && near(p.box.max[1], 3.07));
  const glass = source.filter(p => near(p.color[0], .346704) && p.positions.length === 108);
  return { B, main, pavilion, canopy, standing, glass, cx: center(main)[0], cz: center(main)[2],
    bw: dimensions(main)[0], bd: dimensions(main)[2], top: main.box.max[1],
    left: main.box.min[0], right: main.box.max[0], front: main.box.max[2], back: main.box.min[2],
    px: center(pavilion)[0], pf: pavilion.box.max[2], pl: pavilion.box.min[0], pr: pavilion.box.max[0] };
}

function materialsFor(kind, B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('roofShade', [.11786, .17167, .19451, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('canopy', B ? [.24, .37, .17, 1] : [.283147, .366253, .181164, 1]);
  add('door', kind ? (B ? [.075, .21, .29, 1] : [.23, .105, .21, 1]) : (B ? [.085, .155, .29, 1] : [.10, .245, .195, 1]));
  add('timber', [.6172, .402, .1651, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46));
  add('dark', rgba(P.charcoal, .3)); add('paper', rgba(P.cream)); add('lamp', rgba(P.butter));
  add('pot', rgba(B ? P.teal : P.clay, .66)); add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .53));
  add('accent', rgba(kind ? (B ? P.sky : P.lilac) : (B ? P.sky : P.mint), .8));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('brick', [1, 1, 1, 1], { texture: 4 });
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('rooms', [1, 1, 1, 1], { texture: 2 });
  return { M, materials, add };
}

function preserveSource(row, source, f, M, add) {
  const extra = new Map();
  for (const p of source) {
    const c = center(p), size = dimensions(p), original = p.color[0];
    // Replace only the entrance's solid frame backing with four separate jambs.
    if (Math.abs(c[0] - row.entrance.x) < .55 && p.box.min[2] > f.pf + .015 &&
      p.box.min[1] >= .179 && p.box.max[1] <= 1.701) continue;
    let material = near(original, .86316) ? M.wall : near(original, .9473) ? M.trim :
      near(original, .57758) ? M.stone : near(original, .12214) ? M.slate :
      near(original, .11786) ? M.roofShade : near(original, .346704) ? M.glass :
      near(original, .283147) ? M.canopy : near(original, .13843) ? M.door :
      near(original, .6172) ? M.timber : near(original, .65837) ? M.brass : undefined;
    if (material === undefined) {
      const key = p.color.join(',');
      if (!extra.has(key)) extra.set(key, add('source-' + extra.size, p.color, p.alpha ? { alpha: p.alpha } : {}));
      material = extra.get(key);
    }
    // The slightly darker cells are separate roof faces, essential to the closed gable.
    // A flat wall has no procedural noise; original glass remains a solid jade pane.
    p.material = material;
    for (let i = 0; i < p.positions.length; i++) {
      const axis = i % 3, max = [row.w / 2, row.h, row.d / 2][axis], min = axis === 1 ? 0 : -max;
      if (Math.abs(p.positions[i] - max) < .00001) p.positions[i] = max;
      if (Math.abs(p.positions[i] - min) < .00001) p.positions[i] = min;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
    allParts().push(p);
  }
  // A low masonry skirt gives the plain render a finished, warm base course.
  for (const side of [-1, 1]) {
    box(M.brick, f.cx + side * (f.bw / 2 + .003), .28, f.cz, .006, .20, f.bd, { uv: 1.45 });
  }
  box(M.brick, f.cx, .28, f.back - .003, f.bw, .20, .006, { uv: 1.45 });
}

function entry(M, row, f, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('L08 entrance must face +z');
  const bottom = .18, height = 1.4, cy = bottom + height / 2;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4, .94, z - .07, .08, 1.52, .12);
    box(M.trim, x + s * .4, .94, (f.pf + z - .11) / 2, .08, 1.52, z - .11 - f.pf);
  }
  box(M.trim, x, 1.66, z - .07, .72, .08, .12);
  box(M.door, x, cy, z - .03, .72, height, .06);
  for (const s of [-1, 0, 1]) box(M.timber, x + s * .216, cy, z + .01, .018, 1.2, .014);
  for (const yy of [.42, 1.34]) box(M.brass, x - .354, yy, z + .012, .025, .10, .025);
  box(M.brass, x + .25, .91, z + .034, .025, .20, .036);
  for (const yy of [.83, .99]) box(M.brass, x + .25, yy, z + .014, .025, .023, .046);
  box(M.dark, x, .147, z + .06, .66, .014, .19);
  box(M.door, x + .56, 1.55, f.pf + .033, .32, .16, .066);
  label(M.labels, [f.B ? 128 : 0, kind * 32, 128, 32], x + .56, 1.55, f.pf + .072, .29, .12);
  box(M.metal, x - .56, 1.68, f.pf + .054, .13, .20, .108);
  box(M.lamp, x - .56, 1.68, f.pf + .115, .088, .13, .014);
  box(M.metal, x - .56, 1.795, f.pf + .065, .18, .03, .14);
  box(M.door, x, 1.89, f.pf + .035, .65, .16, .07);
  label(M.labels, [kind * 128, 160, 128, 32], x, 1.89, f.pf + .077, .59, .115);
}

function signs(M, row, f, kind) {
  const cell = [f.B ? 256 : 0, kind * 128, 256, 128];
  const cw = dimensions(f.canopy)[0], edge = f.canopy.box.max[2], sz = f.standing.box.max[2];
  // Keep the original standing panel and its raised camera emblem above the awning.
  label(M.names, [cell[0] + 9, cell[1] + 20, 238, 42], f.px, 2.995, sz + .006, 1.66, .135, '+z', 512, 256);
  const w = Math.min(cw - .36, f.B ? 4.5 : 3.65), pz = row.entrance.z + .058;
  box(M.door, f.px, 2.415, pz, w, .22, .016);
  label(M.names, [cell[0] + 9, cell[1] + 16, 238, 47], f.px, 2.415, pz + .014, w - .08, .17, '+z', 512, 256);
  // A short striped valance hangs from the unchanged solid green canopy.
  box(M.canopy, f.px, 2.015, edge - .035, cw, .07, .05);
  const count = Math.floor(cw / .33);
  for (let i = 0; i < count; i += 2) decal(M.trim, f.px - cw / 2 + (i + .5) * cw / count,
    2.015, edge - .004, cw / count * .5, .047, '+z');
  for (const x of [f.px - cw * .3, f.px + cw * .3]) {
    box(M.metal, x, 2.036, f.pf + .15, .28, .026, .16);
    box(M.lamp, x, 2.016, f.pf + .15, .21, .014, .105);
  }
  // A street-readable programme case fastened to the exposed main wall.
  const px = f.pr + (f.right - f.pr) * .49;
  box(M.door, px, 1.95, f.front + .027, .78, 1.02, .054);
  label(M.labels, [kind * 128, 64, 128, 96], px, 1.95, f.front + .06, .70, .91);
}

function windows(M, f, kind) {
  let frontIndex = 0;
  for (const pane of f.glass) {
    const c = center(pane), s = dimensions(pane), front = s[2] < .05;
    if (front) {
      const index = kind * 2 + (frontIndex++ + (f.B ? 1 : 0)) % 2;
      // Interior drawings leave the source's flat jade background clean and unchanged.
      label(M.rooms, [index % 2 * 128, Math.floor(index / 2) * 128, 128, 128],
        c[0], c[1], pane.box.max[2] + .004, s[0], s[1]);
    } else {
      local(pane.box.max[0] + .004, c[1], c[2], 90, () => {
        // Shallow acoustic curtains and shelves sit behind the original proud mullions.
        for (const side of [-1, 1]) box(M.accent, side * (s[2] / 2 - .047), .01, 0, .055, s[1] - .04, .008);
        box(M.wood, 0, -.21, 0, s[2] * .75, .025, .012);
        for (let i = 0; i < 3; i++) {
          box(i % 2 ? M.door : M.paper, (i - 1) * s[2] * .21, -.11, 0, s[2] * .14, .17, .01);
        }
      });
    }
  }
}

function foliage(mat, x, y, z, scale) {
  roundedBox(mat, x, y, z, .24 * scale, .22 * scale, .20 * scale, .065 * scale, soft);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .15 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .165 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .28 * scale, z, .132 * scale, .012, { seg: 8, res: 8 });
  box(M.timber, x, .4 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale,
      (.44 + i * .07) * scale, z + Math.sin(a) * .06 * scale, scale);
  }
}

function streetLife(M, row, f) {
  const bx = (f.pr + f.right) / 2, bz = f.front + .36, width = Math.min(1.28, f.right - f.pr - .6);
  for (const side of [-1, 1]) {
    box(M.metal, bx + side * width * .36, .205, bz, .055, .41, .32);
    box(M.metal, bx + side * width * .36, .58, bz - .13, .04, .36, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .435, bz - .11 + i * .10, width, .05, .083);
  for (const y of [.59, .72]) box(M.wood, bx, y, bz - .13, width, .085, .035);
  plant(M, f.pl - (f.B ? .30 : .37), row.entrance.z - .19, f.B ? .9 : .82);
  plant(M, f.pr + .35, row.entrance.z - .19, .72);
  for (let i = 0; i < 2; i++) {
    const x = f.right - .40 - i * .35, z = f.back - .065;
    roundedBox(i ? M.leafLight : M.door, x, .23, z, .28, .46, .12, .018, soft);
    box(M.metal, x, .475, z, .30, .04, .13);
    label(M.labels, [i * 128, 224, 128, 32], x, .30, z - .068, .23, .075, '-z');
  }
}

function rearDoor(M, f) {
  local(f.cx - f.bw * .20, 0, f.back, 180, () => {
    for (const side of [-1, 1]) box(M.trim, side * .425, 1.04, .038, .07, 1.74, .076);
    box(M.trim, 0, 1.875, .038, .92, .07, .076);
    box(M.door, 0, 1.00, .045, .78, 1.66, .045);
    for (const y of [.45, 1.41]) box(M.brass, -.375, y, .079, .025, .11, .027);
    box(M.brass, .27, .96, .092, .028, .19, .035);
    box(M.stone, 0, .045, .06, .98, .09, .15);
    box(M.trim, 0, .13, .045, .88, .08, .12);
    box(M.dark, 0, .176, .06, .62, .012, .08);
    for (let i = 0; i < 3; i++) box(M.steel, 0, 1.45 + i * .055, .074, .39, .018, .014);
    label(M.labels, [0, 192, 256, 32], 0, 2.05, .008, .80, .125);
    box(M.metal, -.61, 1.73, .035, .13, .19, .07);
    box(M.lamp, -.61, 1.73, .078, .085, .12, .014);
  });
}

function utilities(M, row, f) {
  const x = f.cx + f.bw * .18, y = f.B ? 2.55 : 2.27, z = f.back - .065;
  for (const side of [-1, 1]) {
    box(M.metal, x + side * .3, y - .28, f.back - .064, .04, .045, .13);
    box(M.metal, x + side * .3, y - .19, f.back - .018, .04, .19, .036);
  }
  roundedBox(M.trim, x, y, z, .88, .51, .12, .022, soft);
  cylinder(M.dark, x - .17, y, z - .065, .173, .012, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .17, y, z - .078, .057, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .17, y + i * .055, z - .078, .28, .013, .01);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .24, y - .14 + i * .07, z - .067, .21, .017, .01);
  box(M.trim, x + .48, y - .36, f.back - .021, .04, .52, .042);
  roundedBox(M.steel, x + .48, 1.20, f.back - .033, .24, .32, .066, .012, soft);
  box(M.dark, x + .48, 1.25, f.back - .074, .15, .08, .016);
  const low = 1.36, high = y - .62;
  box(M.trim, x + .48, (low + high) / 2, f.back - .021, .04, high - low, .042);
  for (const px of [f.left + .16, f.right - .16]) {
    cylinder(M.pipe, px, (f.top + .15) / 2, f.back - .055, .028, f.top - .15, { seg: 8, res: 8 });
    for (const yy of [.42, 1.52, f.top - .2]) box(M.metal, px, yy, f.back - .024, .08, .03, .06);
    box(M.pipe, px, .13, f.back - .067, .056, .06, .115);
    box(M.pipe, px, f.top - .04, f.back - .065, .056, .056, .14);
  }
  if (!f.B) {
    const vz = f.cz - 1.55, vx = f.cx + 1.86, surface = 3.53 + .7 * (1 - 1.55 / (f.bd / 2 + .15));
    box(M.steel, vx, surface + .075, vz, .64, .21, .44);
    box(M.slate, vx, surface + .195, vz, .72, .04, .50);
    for (let i = 0; i < 4; i++) box(M.dark, vx - .21 + i * .14, surface + .08, vz + .227, .055, .12, .014);
  }
}

function exactBounds(row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of allParts()) for (let i = 0; i < part.positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], part.positions[i]); max[k] = Math.max(max[k], part.positions[i]);
  }
  for (const [k, target] of [row.w, row.h, row.d].entries()) {
    const lo = k === 1 ? 0 : -target / 2;
    if (Math.abs(min[k] - lo) > .000002 || Math.abs(max[k] - lo - target) > .000002) {
      throw Error(`L08 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo} .. ${lo + target}`);
    }
  }
}

export async function makeBroadcast(row, kind = 0) {
  const source = sourceParts(row.short), f = form(row, source), { M, materials, add } = materialsFor(kind, f.B);
  preserveSource(row, source, f, M, add);
  entry(M, row, f, kind); signs(M, row, f, kind); windows(M, f, kind);
  rearDoor(M, f); utilities(M, row, f); streetLife(M, row, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export const makeRadio = row => makeBroadcast(row, 0);
export const makeStudio = row => makeBroadcast(row, 1);
