// Locksmith/seal maker and knife sharpener, each with a small and expanded form.
// Original roof vertices, all floor heights, canopy dimensions, posts and windows
// remain in place. Additions fit inside each original centered catalog envelope.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { source, bounds } from './_bundle-bld069-source.mjs';
import { makeTextures } from './_bundle-bld069-art.mjs';

const M = { wall: 0, ivory: 1, stone: 2, roof: 3, roofTile: 4, accent: 5, canopy: 6, wood: 7, brick: 8,
  glass: 9, brass: 10, steel: 11, dark: 12, peach: 13, sage: 14, mint: 15, butter: 16,
  soil: 17, light: 18, sign: 19, info: 20, picture: 21, curtain: 22 };
const SMALL = { seg: 1, res: 10 };
const linear = (color) => [...color.map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1];
const rgb = (name) => linear(PALETTE[name]);
const near = (a, b) => Math.abs(a - b) < .003;
const center = (p) => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = (p) => p.box.max.map((v, k) => v - p.box.min[k]);

function atlas(mat, tile, cols, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), col = tile % cols, row = Math.floor(tile / cols);
  p.uvs = [col / cols, (row + 1) / rows, (col + 1) / cols, (row + 1) / rows, (col + 1) / cols, row / rows, col / cols, row / rows];
  return p;
}
const label = (tile, x, y, z, w, h, facing = '+z') => atlas(M.info, tile, 4, 4, x, y, z, w, h, facing);
function beam(mat, a, b, t = .035) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta), mid = a.map((v, k) => (v + b[k]) / 2);
  const p = box(mat, ...mid, t, length, t);
  transform(p, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, about: mid });
  transform(p, { rotX: Math.asin(delta[2] / length) * 180 / Math.PI, about: mid });
  return p;
}
function projectedUvs(p, repeat = 1.3) {
  p.uvs = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    const n = p.normals.slice(i, i + 3), xyz = p.positions.slice(i, i + 3);
    const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
    const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
    p.uvs.push(xyz[axes[0]] / repeat, xyz[axes[1]] / repeat);
  }
}

function originalShell(row, C) {
  const parts = source(row.short), shell = parts[1], shellSize = size(shell), shellCenter = center(shell);
  Object.assign(C, { cx: shellCenter[0], cz: shellCenter[2], bw: shellSize[0], bd: shellSize[2],
    front: shell.box.max[2], back: shell.box.min[2], left: shell.box.min[0], right: shell.box.max[0], top: shell.box.max[1] });
  for (const p of parts) {
    const [x, y, z] = center(p), [w, h, d] = size(p), color = p.color;
    if (p.material === 2 && near(color[0], .94731)) continue; // replace both generic crossed-tool graphics
    const frontDoor = z > C.front && Math.abs(x - C.cx) < .50 && y < 1.75;
    if (frontDoor && (p.material !== 2 || near(w, .88))) continue; // move front entry to catalog trigger
    if (p.material === 1 && near(color[0], .31399)) { C.work = { x, y, z, w, h, d }; continue; }
    if (p.material === 1 && near(color[0], .13843) && y > 2) { C.sign = { x, y, z }; continue; }
    if (p.material === 0) {
      p.material = near(color[0], .86316) ? M.wall : near(color[0], .94731) ? M.ivory : M.stone;
    } else if (p.material === 2) {
      p.material = M.glass;
      (C.windows ||= []).push({ x, y, z, w, h, d });
    } else if (near(color[0], .12214) || near(color[0], .11786)) {
      p.material = h > .20 && w > 2 ? M.roofTile : M.roof;
      if (p.material === M.roofTile) projectedUvs(p);
    } else if (near(color[0], .28315) || near(color[0], .48515)) {
      p.material = M.canopy;
      (C.canopies ||= []).push({ x, y, z, w, h, d });
    } else if (near(color[0], .61721)) {
      p.material = h > 2 ? M.wood : M.brass;
      if (p.material === M.wood) projectedUvs(p, .8);
    } else if (near(color[0], .65837)) p.material = M.brass;
    else p.material = M.accent;
    delete p.colors;
    allParts().push(p);
  }
  // A low brick dado gives the smooth, untextured render a real material edge.
  const h = .28, y = .18 + h / 2;
  box(M.brick, C.cx, y, C.front + .009, C.bw, h, .018, { uv: 1.2 });
  box(M.brick, C.cx, y, C.back - .009, C.bw, h, .018, { uv: 1.2 });
  for (const s of [-1, 1]) box(M.brick, C.cx + s * (C.bw / 2 + .009), y, C.cz, .018, h, C.bd, { uv: 1.2 });
  for (const s of [-1, 1]) box(M.ivory, C.cx + s * (C.bw / 2 - .075), C.top / 2 + .2, C.front + .016, .10, C.top - .4, .032);
  if (C.big) {
    box(M.ivory, C.cx, 2.38, C.front + .021, C.bw, .09, .042);
    box(M.ivory, C.cx, 4.10, C.back - .021, C.bw, .07, .042);
  }
}

function awnings(row, C) {
  for (const a of C.canopies) {
    if (a.w > a.d) {
      const step = a.w / 16;
      for (let i = 0; i < 16; i += 2) box(M.ivory, a.x - a.w / 2 + step * (i + .5), a.y + a.h / 2 + .004, a.z, step * .88, .008, a.d - .02);
      const front = Math.min(row.d / 2, a.z + a.d / 2 + .015);
      box(M.canopy, a.x, a.y - .055, front - .035, a.w, .13, .07);
      for (let i = 0; i < 16; i += 2) box(M.ivory, a.x - a.w / 2 + step * (i + .5), a.y - .055, front - .004, step * .88, .12, .008);
      // Small model's former logo was the frontmost original point.
      if (!C.big) box(M.canopy, a.x, a.y - .055, row.d / 2 - .0075, a.w, .13, .015);
    } else {
      const step = a.d / 9;
      for (let i = 0; i < 9; i += 2) box(M.ivory, a.x, a.y + a.h / 2 + .004, a.z - a.d / 2 + step * (i + .5), a.w - .02, .008, step * .85);
    }
  }
  // Both canopy ends are physically braced back to the wall.
  for (const dx of [-C.bw * .42, C.bw * .42]) beam(M.wood, [C.cx + dx, 1.76, C.front + .025], [C.cx + dx, C.big ? 2.14 : 1.95, C.front + .55], .038);
}

function entrance(row, C) {
  const e = row.entrance, z = e.z, x = e.x, top = C.big ? 2.10 : 1.92;
  // A compact sheltered entry occupies the central gap, front face on the exact
  // catalog entrance. The roof/canopy and main building footprint do not change.
  const projection = z - C.front - .04;
  box(M.wall, x, (top + .18) / 2, C.front + projection / 2, 1.04, top - .18, projection);
  box(M.ivory, x, .97, z - .048, .98, 1.66, .08);
  box(M.accent, x, .94, z - .022, .80, 1.58, .044);
  box(M.glass, x, 1.25, z + .006, .62, .68, .012);
  for (const sx of [-1, 1]) box(M.ivory, x + sx * .325, 1.25, z + .019, .025, .73, .022);
  for (const sy of [-1, 1]) box(M.ivory, x, 1.25 + sy * .3525, z + .019, .65, .025, .022);
  for (const dx of [-.24, 0, .24]) box(M.brass, x + dx, .50, z + .005, .016, .49, .010);
  box(M.brass, x + .27, .87, z + .039, .035, .24, .045);
  label(4, x, 1.25, z + .017, .27, .22);
  const remaining = row.d / 2 - z;
  box(M.stone, x, .035, z + remaining * .52, 1.22, .07, Math.max(.12, remaining * .85));
  box(M.ivory, x, .102, z + remaining * .20, 1.02, .064, Math.max(.09, remaining * .40));
  box(M.wood, x, .138, z - .025, .73, .009, .15, { uv: .7 });
  // Door lantern, supported by the entry head, with a warm flat diffuser.
  box(M.accent, x, top - .065, z - .015, .35, .095, .12);
  box(M.light, x, top - .12, z + .010, .28, .018, .10);
  box(M.accent, x + .69, 1.52, C.front + .052, .30, .20, .09);
  label(C.index, x + .69, 1.52, C.front + .101, .26, .16);
}

function windows(C) {
  for (const [i, a] of C.windows.entries()) {
    if (a.w > a.d) {
      // All panes retain the source's flat opaque green, without reflections or
      // noise. Merchandise sits in the shallow display reveal behind the bars.
      const face = a.z + a.d / 2;
      for (const s of [-1, 1]) box(M.curtain, a.x + s * (a.w / 2 - .055), a.y + .025, face + .005, .09, a.h - .06, .012);
      if (a.y < 2) {
        box(M.wood, a.x, a.y - a.h / 2 + .16, face + .006, a.w - .06, .045, .012, { uv: .8 });
        const n = C.keys ? 4 : 3;
        for (let j = 0; j < n; j++) {
          const x = a.x - a.w * .34 + j * a.w * .68 / (n - 1), y = a.y - .31;
          if (C.keys) {
            box([M.peach, M.butter, M.accent, M.mint][j], x, y, face + .003, .13, .22 + (j % 2) * .06, .012);
            box(M.brass, x, y + .15, face + .003, .075, .07, .012);
          } else {
            box(M.wood, x, y - .025, face + .003, .17, .08, .012);
            box(M.steel, x, y + .13, face + .003, .075, .25, .012);
            box(M.accent, x, y + .30, face + .003, .075, .10, .012);
          }
        }
        // Shop illustrations occupy a small corner, leaving broad clean panes.
        atlas(M.picture, C.keys ? i % 2 : 2 + i % 2, 2, 2, a.x + a.w * .25, a.y + .24, face + .007, .30, .28);
      } else {
        for (let j = 0; j < 3; j++) box([M.peach, M.butter, M.accent][j], a.x - .20 + j * .15, a.y - a.h / 2 + .075, face + .003, .09, .14, .012);
      }
      // A shutter housing sits against the wall immediately above each frame.
      box(M.accent, a.x, a.y + a.h / 2 + .12, C.front + .038, a.w + .15, .12, .075);
      for (let s = -1; s <= 1; s++) box(M.ivory, a.x, a.y + a.h / 2 + .12 + s * .025, C.front + .078, a.w + .08, .010, .008);
    } else {
      box(M.curtain, a.x + a.w / 2 + .004, a.y, a.z - a.d * .34, .012, a.h - .03, .07);
      box(M.wood, a.x + a.w / 2 + .016, a.y - a.h / 2 + .12, a.z, .035, .045, a.d - .06, { uv: .7 });
      for (const dz of [-.15, .13]) box(C.keys ? M.butter : M.steel, a.x + a.w / 2 + .022, a.y - .22, a.z + dz, .042, .18, .10);
    }
  }
}

function signage(C) {
  const a = C.sign, w = 2.40, h = .72;
  roundedBox(M.wood, a.x, a.y, a.z + .015, w, h, .11, .018, { ...SMALL, uv: .9 });
  atlas(M.sign, C.index, 1, 4, a.x, a.y, a.z + .074, w - .09, h - .085);
  for (const dx of [-.90, .90]) {
    box(M.accent, a.x + dx, a.y, (C.front + a.z) / 2, .045, .08, a.z - C.front);
    box(M.accent, a.x + dx, a.y - h / 2 - .07, a.z, .045, .17, .05);
    // Two small lamps reach over the face from the sign's oak frame.
    box(M.accent, a.x + dx, a.y + .40, a.z, .028, .12, .028);
    box(M.accent, a.x + dx, a.y + .45, a.z + .08, .028, .028, .18);
    box(M.accent, a.x + dx, a.y + .425, a.z + .15, .16, .055, .13);
    box(M.light, a.x + dx, a.y + .393, a.z + .15, .12, .009, .10);
  }
  const x = C.left + .40;
  box(M.wood, x, C.top - .46, C.back - .032, .51, .49, .064, { uv: .6 });
  atlas(M.picture, C.keys ? 0 : 3, 2, 2, x, C.top - .46, C.back - .067, .45, .43, '-z');
}

function workbench(C) {
  const a = C.work, x = a.x, z = a.z;
  roundedBox(M.wood, x, a.y, z, a.w, a.h, a.d, .020, { ...SMALL, uv: .9 });
  for (const dx of [-.39, .39]) box(M.accent, x + dx, .075, z, .065, .15, .32);
  roundedBox(M.ivory, x, .79, z, 1.04, .065, .48, .016, SMALL);
  for (const y of [.29, .55]) {
    box(M.accent, x, y, z + .235, .88, .21, .018);
    box(M.brass, x, y + .025, z + .255, .18, .023, .025);
  }
  if (C.keys) {
    box(M.accent, x - .20, .89, z, .38, .16, .29);
    cylinder(M.brass, x - .23, 1.035, z, .105, .055, { axis: 'x', seg: 12, res: 8 });
    box(M.steel, x - .12, 1.015, z + .11, .32, .025, .055);
    box(M.wood, x + .29, .85, z + .02, .23, .05, .24, { uv: .5 });
    for (const dx of [.22, .35]) {
      cylinder(M.brass, x + dx, .96, z + .02, .040, .09, { seg: 8, res: 8 });
      box(M.peach, x + dx, .885, z + .02, .08, .09, .08);
    }
    box(M.wood, x, 1.24, z - .18, .90, .53, .045, { uv: .8 });
    atlas(M.picture, 0, 2, 2, x, 1.24, z - .152, .84, .47);
    for (const dx of [-.38, .38]) box(M.accent, x + dx, .99, z - .18, .035, .48, .035);
  } else {
    box(M.accent, x - .12, .87, z, .55, .11, .32);
    box(M.steel, x - .12, 1.00, z - .015, .20, .22, .22);
    cylinder(M.brass, x - .20, 1.10, z, .025, .19, { axis: 'x', seg: 8, res: 8 });
    cylinder(M.dark, x - .27, 1.10, z, .174, .075, { axis: 'x', seg: 12, res: 8 });
    cylinder(M.steel, x - .315, 1.10, z, .146, .018, { axis: 'x', seg: 12, res: 8 });
    cylinder(M.brass, x - .331, 1.10, z, .030, .025, { axis: 'x', seg: 8, res: 8 });
    box(M.steel, x - .28, .965, z + .15, .20, .03, .10);
    box(M.accent, x - .28, .91, z + .025, .26, .04, .34);
    box(M.wood, x + .30, .845, z + .01, .19, .035, .25, { uv: .6 });
    box(M.steel, x + .27, .876, z + .01, .055, .025, .22);
    box(M.peach, x + .27, .876, z - .13, .07, .028, .10);
    label(10, x, .54, z + .249, .43, .14);
    box(M.wood, x + .31, 1.19, z - .15, .26, .45, .045, { uv: .6 });
    atlas(M.picture, 2, 2, 2, x + .31, 1.19, z - .122, .22, .39);
    box(M.accent, x + .31, .99, z - .15, .033, .45, .033);
  }
}

function plant(x, z, scale = 1, floor = 0) {
  cylinder(M.peach, x, floor + .13 * scale, z, .13 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.ivory, x, floor + .26 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .281 * scale, z, .12 * scale, .008 * scale, { seg: 8, res: 8 });
  box(M.sage, x, floor + .43 * scale, z, .028, .32 * scale, .028);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, point = [x + Math.cos(a) * .10 * scale, floor + (.41 + i * .045) * scale, z + Math.sin(a) * .10 * scale];
    const p = roundedBox(i % 2 ? M.sage : M.mint, ...point, .22 * scale, .075 * scale, .11 * scale, .026 * scale, SMALL);
    transform(p, { rotY: -a * 180 / Math.PI, about: point });
  }
}
function bench(x, z, w = 1.08) {
  for (const dx of [-w * .37, w * .37]) {
    box(M.accent, x + dx, .20, z, .055, .40, .32);
    box(M.accent, x + dx, .60, z - .13, .045, .42, .045);
  }
  for (const dz of [-.12, 0, .12]) box(M.wood, x, .43, z + dz, w, .055, .095, { uv: .8 });
  for (const y of [.64, .77]) box(M.wood, x, y, z - .15, w, .09, .035, { uv: .8 });
}

function utilities(row, C) {
  const x = C.right - .78, back = C.back;
  roundedBox(M.ivory, x, .89, back - .105, .73, .47, .20, .025, SMALL);
  cylinder(M.steel, x - .14, .89, back - .218, .165, .023, { axis: 'z', seg: 12, res: 8 });
  for (const dx of [-.10, -.05, 0, .05, .10]) box(M.ivory, x - .14 + dx, .89, back - .236, .013, .29, .015);
  for (const y of [.76, .83, .90, .97, 1.04]) box(M.dark, x + .22, y, back - .212, .12, .020, .012);
  for (const dx of [-.25, .25]) {
    box(M.steel, x + dx, .61, back - .08, .045, .09, .28);
    box(M.steel, x + dx, .73, back - .017, .045, .23, .034);
  }
  box(M.ivory, x + .48, 1.09, back - .034, .04, .52, .065);
  box(M.ivory, x + .42, 1.34, back - .034, .16, .04, .065);
  const pipeX = C.right - .18, pipeZ = C.back - .067, pipeH = C.big ? 4.12 : 2.62;
  cylinder(M.accent, pipeX, pipeH / 2 + .04, pipeZ, .028, pipeH - .08, { seg: 8, res: 8 });
  for (const y of [.25, 1.35, pipeH - .18]) box(M.ivory, pipeX, y, C.back - .042, .09, .037, .10);
  box(M.accent, pipeX, .07, pipeZ - .025, .056, .07, .11);
  box(M.roof, C.cx, pipeH, C.back - .045, C.bw, .075, .09);
  if (C.big) {
    // Water tank and vents occupy the original flat terrace below its gable.
    const tx = C.cx + C.bw * .28, tz = C.cz - .32, floor = 4.26;
    for (const dx of [-.22, .22]) box(M.steel, tx + dx, floor + .09, tz, .065, .18, .42);
    cylinder(M.mint, tx, floor + .40, tz, .35, .48, { seg: 12, res: 8 });
    for (const y of [floor + .19, floor + .58]) cylinder(M.ivory, tx, y, tz, .357, .035, { seg: 12, res: 8 });
    cylinder(M.steel, tx, floor + .66, tz, .14, .05, { seg: 8, res: 8 });
    box(M.steel, tx + .35, floor + .15, tz, .11, .035, .035);
    cylinder(M.steel, tx + .39, 2.15, C.back - .06, .025, 4.02, { seg: 8, res: 8 });
    box(M.steel, tx + .39, 4.16, (C.back - .06 + tz) / 2, .05, .05, tz - C.back + .06);
    cylinder(M.steel, tx + .39, 4.285, tz, .025, .25, { seg: 8, res: 8 });
    for (const y of [.45, 2.10, 3.85]) box(M.ivory, tx + .39, y, C.back - .035, .09, .038, .10);
    const vx = C.cx + .05;
    box(M.steel, vx, floor + .14, C.cz + .65, .29, .28, .29);
    box(M.ivory, vx, floor + .30, C.cz + .65, .39, .05, .39);
    for (const y of [floor + .10, floor + .18]) box(M.dark, vx, y, C.cz + .803, .22, .025, .016);
  } else {
    box(M.steel, C.cx + .25, 2.26, back - .055, .39, .30, .11);
    for (const y of [2.18, 2.25, 2.32]) box(M.dark, C.cx + .25, y, back - .117, .29, .025, .014);
  }
  // Rear parcel box is fixed to the retained wall, next to its retained door.
  box(M.accent, C.cx - .54, .97, back - .072, .35, .36, .144);
  label(12, C.cx - .54, .97, back - .148, .28, .28, '-z');
}

function street(row, C) {
  const z = row.d / 2 - .26, x = C.right - .75;
  bench(x, z, 1.05);
  plant(C.right - .12, z + .04, .84);
  const binX = C.cx + .78;
  box(M.sage, binX, .22, z, .28, .44, .29);
  box(M.accent, binX, .46, z, .31, .04, .32);
  label(5, binX, .25, z + .151, .22, .25);
  const boardX = C.cx - .80, boardZ = row.entrance.z - .10;
  const y = .57;
  for (const dz of [-.13, .13]) {
    const p = box(M.wood, boardX, y, boardZ + dz, .045, 1.14, .045, { uv: .6 });
    transform(p, { rotX: dz < 0 ? 13 : -13, about: [boardX, y, boardZ + dz] });
  }
  box(M.wood, boardX, .66, boardZ + .13, .48, .66, .045, { uv: .6 });
  label(C.keys ? 6 : 7, boardX, .66, boardZ + .156, .42, .59);
  // One modest pot on the back corner avoids any new paving around the shop.
  plant(C.left + .25, C.back - .06, .60);
}

export default async function make(row) {
  const big = /-b-v1$/.test(row.short), keys = /-08-/.test(row.short), index = (keys ? 0 : 2) + (big ? 1 : 0);
  const C = { big, keys, index };
  originalShell(row, C);
  awnings(row, C);
  entrance(row, C);
  windows(C);
  signage(C);
  workbench(C);
  utilities(row, C);
  street(row, C);
  const look = [
    { wall: 'butter', canopy: 'sage', accent: 'teal' },
    { wall: 'peach', canopy: 'clay', accent: 'navy' },
    { wall: 'cream', canopy: 'teal', accent: 'teal' },
    { wall: 'mint', canopy: 'clay', accent: 'navy' },
  ][index];
  return {
    materials: [
      { name: 'Flat neighborhood render', color: rgb(look.wall) },
      { name: 'Ivory window frames', color: rgb('ivory') },
      { name: 'Sand stone plinth and steps', color: rgb('sand') },
      { name: 'Blue slate roof trim', color: rgb('navy') },
      { name: 'Slate tiles on unchanged source roof', texture: 2 },
      { name: 'Workshop painted joinery', color: rgb(look.accent) },
      { name: 'Striped fabric canopy', color: rgb(look.canopy) },
      { name: 'Shared oak joinery', texture: 0 },
      { name: 'Terracotta brick dado', texture: 1 },
      { name: 'Original clean opaque green glass', color: [.34670, .62396, .55834, 1] },
      { name: 'Matte brass keys and handles', color: rgb('brass') },
      { name: 'Matte steel equipment', color: rgb('steel') },
      { name: 'Rubber and dark ventilation', color: rgb('charcoal') },
      { name: 'Peach pots and stamps', color: rgb('peach') },
      { name: 'Sage leaves and recycling', color: rgb('sage') },
      { name: 'Mint leaves and water tank', color: rgb('mint') },
      { name: 'Butter samples', color: rgb('butter') },
      { name: 'Potting soil', color: linear(WOODS.walnut.base) },
      { name: 'Warm entry lantern', color: rgb('butter') },
      { name: 'Shared Korean workshop sign atlas', texture: 3 },
      { name: 'Shared street numbers and notices', texture: 4 },
      { name: 'Shared keys seals and sharpening drawings', texture: 5 },
      { name: 'Soft ivory curtains', color: rgb('cream') },
    ],
    textures: await makeTextures(),
    bake: { strength: .15 },
  };
}
