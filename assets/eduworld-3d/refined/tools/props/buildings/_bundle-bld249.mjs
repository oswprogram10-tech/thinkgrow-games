import { box, roundedBox, cylinder as kitCylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld249-art.mjs';

// Measured source forms. The rear roof strips and all open fronts remain open.
const source = {
  wall: [.8631572, .7758222, .6038274, 1], trim: [.9473065, .8713671, .7083758, 1],
  roof: [.1441285, .2874408, .3419144, 1], glass: [.3467041, .6239604, .5583404, 1],
  floor: [.5775805, .5209956, .4125426, 1], door: [.1384316, .2622507, .2269659, 1],
  brass: [.6583748, .4396572, .1470273, 1], tray: [.1912017, .5332764, .5028865, 1],
  green: [.2831487, .3662526, .1811642, 1],
};
const schemes = [
  { accent: [149, 99, 29], panel: [211, 155, 55] },
  { accent: [52, 95, 136], panel: [83, 153, 181] },
  { accent: [32, 110, 123], panel: [65, 154, 161] },
  { accent: [60, 119, 82], panel: [132, 173, 100] },
];
const rgba = c => [...c.map(v => v / 255), 1];

function cylinder(material, x, y, z, r, h, options = {}) {
  const p = kitCylinder(material, x, y, z, r, h, { seg: 10, res: 8, ...options });
  // Correct the handedness of the kit's z-axis cylinder in this bundle only.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}
function pipe(M, x, y, z, r, h, axis = 'y', material = M.pipe) {
  return cylinder(material, x, y, z, r, h, { axis, seg: 8 });
}
function atlas(material, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const p = decal(material, x, y, z, w, h, facing), u = index % cols / cols, v = Math.floor(index / cols) / rows;
  const du = 1 / cols, dv = 1 / rows, e = .002;
  p.uvs = [u + e, v + dv - e, u + du - e, v + dv - e, u + du - e, v + e, u + e, v + e];
  return p;
}
function plate(M, x, y, z, w, h, label, facing = '+z') {
  const s = facing === '-z' ? -1 : 1;
  box(M.accent, x, y, z, w + .035, h + .035, .035);
  atlas(M.labels, x, y, z + s * .022, w, h, facing, label);
}
function beam(M, a, b, width, depth, material = M.pipe) {
  const [x, y, z] = a.map((v, k) => (v + b[k]) / 2), dx = b[0] - a[0], dy = b[1] - a[1];
  const p = box(material, x, y, z, width, Math.hypot(dx, dy), depth);
  transform(p, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, about: [x, y, z] });
  return p;
}
function form(row, index) {
  const large = index === 0, cx = large ? -.22415 : row.entrance.x + 2.176;
  const cz = large ? -.599175 : -.145, bw = large ? 8.8 : 6.4, bd = large ? 3.9 : 4.4;
  const y0 = index === 1 ? .0131254 : 0;
  return { cx, cz, bw, bd, y0, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, roofDepth: large ? 1.872 : 2.112 };
}

function window(M, f, x) {
  const y = f.y0 + 1.905, z = f.back;
  // Original 6.5 cm rails and 3.5 cm crossbars, with separately recessed flat glass.
  box(M.glass, x, y, z - .116, .70, .60, .036);
  for (const dx of [-.3825, .3825]) box(M.trim, x + dx, y, z - .054, .065, .73, .165);
  for (const dy of [-.3325, .3325]) box(M.trim, x, y + dy, z - .054, .70, .065, .165);
  box(M.trim, x, y, z - .155, .035, .60, .024);
  box(M.trim, x, y - .0475, z - .155, .70, .035, .024);
  box(M.trim, x, f.y0 + 1.535, z - .13, .92, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, x + s * .285, y + .02, z - .14, .065, .54, .012);
  box(M.wood, x, f.y0 + 1.47, z + .27, .84, .065, .19);
  for (let i = 0; i < 3; i++) box(i % 2 ? M.panel : M.brass, x - .2 + i * .14, f.y0 + 1.62, z + .27, .095, .23, .10);
}
function entry(M, row, f, index) {
  const x = row.entrance.x, z = f.front, b = f.y0;
  // As in the source, the entrance z is the approach point ahead of the canopy/step.
  for (const s of [-1, 1]) box(M.trim, x + s * .465, b + .81, z + .04, .08, 1.62, .08);
  box(M.trim, x, b + 1.58, z + .04, 1.01, .08, .08);
  box(M.door, x, b + .80, z + .105, .85, 1.50, .06);
  for (const dx of [-.255, 0, .255]) box(M.brass, x + dx, b + .80, z + .144, .018, 1.30, .012);
  for (const y of [.17, 1.43]) box(M.accent, x, b + y, z + .143, .74, .035, .012);
  box(M.brass, x + .27, b + .80, z + .165, .075, .24, .025);
  pipe(M, x + .27, b + .80, z + .195, .022, .18, 'y', M.brass);
  box(M.floor, x, b + .0225, z + .24, 1.50, .045, .55);
  box(M.trim, x, b + .065, z + .16, 1.08, .065, .24);
  box(M.dark, x, b + .102, z + .24, .71, .009, .15);
  box(M.roof, x, b + 1.75, z + .19, 1.35, .10, .50);
  for (const dx of [-.43, .43]) {
    box(M.pipe, x + dx, b + 1.64, z + .048, .045, .18, .07);
    box(M.pipe, x + dx, b + 1.685, z + .145, .045, .035, .23);
  }
  box(M.trim, x, b + 1.91, z + .075, .10, .24, .07);
  plate(M, x, b + 2.02, z + .09, .45, .21, index);
  box(M.pipe, x + .535, b + 1.43, z + .07, .16, .055, .12);
  box(M.dark, x + .62, b + 1.43, z + .10, .15, .20, .12);
  roundedBox(M.lamp, x + .62, b + 1.43, z + .173, .11, .14, .045, .012, { seg: 1, res: 8 });
}
function shell(M, row, f, index) {
  const { cx, cz, bw, bd, y0: b, front, back, roofDepth } = f;
  box(M.floor, cx, b + .06, cz, bw, .12, bd);
  box(M.tiles, cx, b + .125, cz, bw - .38, .01, bd - .38, { uv: 2 });
  box(M.wall, cx, b + 1.52, back + .09, bw, 2.8, .18);
  for (const s of [-1, 1]) box(M.wall, cx + s * (bw / 2 - .09), b + 1.52, cz, .18, 2.8, bd);
  box(M.inner, cx, b + 1.52, back + .19, bw - .36, 2.8, .02);
  for (const s of [-1, 1]) box(M.inner, cx + s * (bw / 2 - .19), b + 1.52, cz, .02, 2.8, bd - .36);
  // Never extend this narrow rear roof strip across the cut-away.
  box(M.roof, cx, b + 3.0, back + roofDepth / 2, bw + .18, .16, roofDepth);
  for (const s of [-1, 1]) {
    box(M.trim, cx + s * (bw / 2 - .09), b + 2.93, (back + roofDepth + front) / 2, .19, .02, bd - roofDepth);
    box(M.floor, cx + s * (bw / 2 - .195), b + .25, cz, .025, .24, bd - .10);
  }
  for (const dx of [-bw * .23, 0, bw * .23]) window(M, f, cx + dx);
  entry(M, row, f, index);
  const signX = cx + (index === 1 ? .45 : 0), signZ = back + roofDepth + .045;
  box(M.accent, signX, b + 2.765, signZ, 3.53, .43, .13);
  for (const dx of [-1.48, 1.48]) box(M.pipe, signX + dx, b + 2.87, signZ - .08, .045, .19, .10);
  atlas(M.signs, signX, b + 2.765, signZ + .072, 3.43, .37, '+z', index, 1, 4);
  for (const dx of [-bw * .27, bw * .27]) {
    box(M.pipe, cx + dx, b + 2.86, back + .87, .75, .08, .20);
    box(M.lamp, cx + dx, b + 2.811, back + .87, .65, .024, .12);
  }
}
function utilities(M, f) {
  const x = f.right - .62, z = f.back + .18, b = f.y0;
  // AC and low wide ventilation housing attach to the inner rear wall, below the existing roof.
  roundedBox(M.trim, x, b + 2.03, z + .18, .73, .44, .36, .02, { seg: 1, res: 8 });
  cylinder(M.dark, x - .13, b + 2.03, z + .372, .145, .023, { axis: 'z', seg: 12 });
  cylinder(M.pipe, x - .13, b + 2.03, z + .39, .065, .012, { axis: 'z', seg: 8 });
  for (let i = 0; i < 5; i++) box(M.pipe, x + .21, b + 1.90 + i * .055, z + .372, .17, .017, .018);
  for (const dx of [-.25, .25]) box(M.pipe, x + dx, b + 1.79, z + .15, .07, .05, .30);
  pipe(M, x + .39, b + 1.72, z + .09, .024, .57);
  box(M.pipe, f.cx + .6, b + 2.78, f.back + .72, .78, .18, .42);
  for (let i = 0; i < 4; i++) box(M.dark, f.cx + .34 + i * .17, b + 2.78, f.back + .939, .10, .075, .014);
  box(M.roof, f.cx, b + 2.94, f.back - .028, f.bw, .11, .08);
  for (const s of [-1, 1]) {
    const xx = f.cx + s * (f.bw / 2 - .25);
    pipe(M, xx, b + 1.50, f.back - .07, .033, 2.70);
    for (const y of [.42, 1.50, 2.58]) box(M.pipe, xx, b + y, f.back - .038, .085, .035, .076);
    pipe(M, xx, b + .16, f.back - .10, .033, .12, 'z');
  }
  box(M.roof, x - .05, b + .76, f.back - .027, .54, .66, .054);
  box(M.panel, x - .05, b + .76, f.back - .061, .43, .54, .016);
  box(M.brass, x + .09, b + .76, f.back - .08, .025, .10, .018);
  plate(M, f.cx - f.bw * .29, b + .80, f.back - .027, .31, .27, 8, '-z');
}
function plant(M, x, z, floor = .13) {
  cylinder(M.pot, x, floor + .13, z, .15, .26, { seg: 8 });
  cylinder(M.brass, x, floor + .265, z, .16, .035, { seg: 8 });
  box(M.wood, x, floor + .45, z, .025, .38, .025);
  for (const [dx, y, a] of [[-.10, .44, -25], [.10, .53, 30], [-.06, .62, -18], [.06, .72, 22]]) {
    const p = roundedBox(M.leaf, x + dx, floor + y, z, .19, .12, .11, .022, { seg: 1, res: 8 });
    transform(p, { rotZ: a, about: [x + dx, floor + y, z] });
  }
}
function bench(M, x, z, w = 1.12, floor = .13) {
  for (const s of [-1, 1]) {
    box(M.pipe, x + s * w * .36, floor + .18, z, .06, .36, .31);
    box(M.pipe, x + s * w * .36, floor + .52, z - .12, .04, .44, .04);
  }
  for (const dz of [-.11, 0, .11]) box(M.wood, x, floor + .39, z + dz, w, .06, .085);
  for (const y of [.56, .69]) box(M.wood, x, floor + y, z - .13, w, .085, .04);
}
function life(M, f, index) {
  const b = f.y0 + .13, x = f.cx + (index === 0 ? -.1 : .22), z = index === 0 ? f.back + .53 : f.front - .38;
  bench(M, x, z, 1.10, b);
  plant(M, f.right - .41, f.front - .42, b);
  for (let i = 0; i < 2; i++) {
    const xx = f.cx + 1.18 + i * .36, zz = index === 0 ? f.back + .53 : f.front - .42;
    box(i ? M.green : M.panel, xx, b + .25, zz, .28, .50, .29);
    box(M.dark, xx, b + .52, zz, .30, .045, .31);
    atlas(M.labels, xx, b + .28, zz + .151, .22, .18, '+z', 4 + i);
  }
  plate(M, f.cx + .8, b + 1.10, f.back + .207, .43, .33, index === 3 ? 15 : 8);
  pipe(M, f.right - 1.17, b + .28, f.back + .33, .08, .45, 'y', M.red);
  box(M.dark, f.right - 1.17, b + .535, f.back + .33, .14, .065, .06);
  box(M.pipe, f.right - 1.17, b + .29, f.back + .20, .12, .07, .10);
}

function platform(M, x, z, w = 3.41) {
  box(M.trim, x, .6355, z, w, .341, 1.86);
  for (const dx of [-w / 2 + .31, w / 2 - .31]) box(M.roof, x + dx, .2325, z, .2325, .465, 1.395);
  for (const dz of [-.8525, .8525]) {
    pipe(M, x, 1.705, z + dz, .05425, 2.79, 'x', M.roof);
    for (const dx of [-1.33, 1.33]) pipe(M, x + dx, 1.255, z + dz, .032, .90, 'y', M.roof);
  }
}
function isolation(M, row, f) {
  const z = -.452925, drumX = -2.10275, trayX = -3.49775;
  box(M.roof, trayX, .19375, z, 2.325, .3875, 1.705);
  box(M.tray, trayX, .4495, z, 2.17, .124, 1.55);
  cylinder(M.floor, drumX, .093, z, .5115, .186, { seg: 12 });
  cylinder(M.trim, drumX, .961, z, .3875, 1.55, { seg: 12 });
  cylinder(M.roof, drumX, .6975, z, .4154, .062, { seg: 12 });
  cylinder(M.roof, drumX, 1.79025, z, .3565, .1085, { seg: 12 });
  pipe(M, -4.35025, 1.6515, z, .093, 2.277, 'y', M.trim);
  pipe(M, -3.769, 2.79, z, .0465, 1.1625, 'x', M.trim);
  cylinder(M.trim, -3.25, 2.744, z, .15, .06, { seg: 10 });
  plate(M, trayX, .27, .411, .60, .20, 7);
  const gx = row.w / 2 - 1.9375, gz = -.150675;
  for (const dx of [-1.4725, 1.4725]) box(M.trim, gx + dx, 1.705, gz, .279, 3.41, .465);
  box(M.roof, gx, 3.565, gz, 3.255, .31, .5425);
  box(M.glass, gx, 1.55, gz, 2.48, 2.015, .155);
  box(M.roof, row.w / 2 - .2325, .3875, gz, .465, .775, .465);
  platform(M, f.cx, 1.844175);
  plate(M, drumX, 1.18, z + .397, .31, .25, 6);
}
function radiation(M, row, f) {
  const x = f.cx - 2.3808, z = .02, b = f.y0;
  box(M.roof, x, b + 2.17, z, .186, 4.34, .186);
  box(M.trim, x, b + 3.29375, z, 1.085, .0775, .0775);
  // Original paired diagonal braces: 7.75 cm thick, full height and span.
  const rise = 3.8881254, run = 1.395;
  for (const s of [-1, 1]) beam(M, [x + s * run, b, z], [x, rise, z], .0775, .0775, M.roof);
  const cx = f.cx + .65, cz = -.43;
  box(M.accent, cx, .23, cz, .76, .20, .64);
  box(M.trim, cx, .87, cz, .61, 1.08, .43);
  box(M.panel, cx, 1.44, cz + .01, .69, .12, .49);
  box(M.dark, cx, 1.11, cz + .231, .38, .27, .026);
  box(M.sky, cx, 1.13, cz + .249, .29, .16, .012);
  for (const dx of [-.13, .13]) cylinder(dx < 0 ? M.red : M.lamp, cx + dx, .85, cz + .247, .036, .018, { axis: 'z', seg: 8 });
  plate(M, x, 2.06, z + .14, .48, .32, 9);
  box(M.pipe, x, 2.06, z + .09, .14, .09, .16);
  box(M.panel, f.cx, .138, .55, 1.55, .016, 1.7);
  for (const sx of [-1, 1]) box(M.brass, f.cx + sx * .73, .15, .55, .06, .012, 1.66);
}
function diving(M, row, f) {
  const x0 = -row.w / 2, mx = x0 + 1.55, z = .02;
  box(M.roof, x0 + 1.085, .31, z, 2.17, .62, 1.705);
  box(M.trim, x0 + .3875, 1.4725, z, .465, 1.705, 1.24);
  box(M.wall, mx, 1.12375, z, 1.085, 1.0075, 1.0075);
  cylinder(M.roof, mx, 1.24, .5625, .341, .093, { axis: 'z', seg: 16 });
  cylinder(M.trim, mx, 1.24, .616, .25, .014, { axis: 'z', seg: 16 });
  box(M.panel, x0 + .3875, 1.68, .653, .31, .35, .026);
  box(M.dark, x0 + .3875, 1.75, .674, .22, .11, .014);
  for (const dx of [-.08, .08]) cylinder(dx < 0 ? M.red : M.lamp, x0 + .3875 + dx, 1.58, .68, .027, .018, { axis: 'z', seg: 8 });
  for (let i = 0; i < 4; i++) box(M.pipe, x0 + .3875, .88 + i * .07, .653, .31, .024, .018);
  platform(M, row.w / 2 - 1.705, .361);
  plate(M, mx, .89, .644, .45, .15, 10);
}
function welfare(M, row, f) {
  const x = -row.w / 2 + 1.395, z = .02;
  box(M.green, x, .093, z, 2.79, .186, 2.17);
  box(M.trim, x, 1.18575, z, 1.395, .1395, 1.054);
  for (const dx of [-.558, .558]) box(M.roof, x + dx, .558, z, .1085, 1.116, .837);
  for (const dx of [-1.085, 1.085]) box(M.trim, x + dx, .651, z, .279, .93, 1.705);
  // The source's full blue appliance and squat brass vessel stay on the counter.
  box(M.roof, x - .5425, 1.581, z, .465, .62, .465);
  box(M.dark, x - .5425, 1.61, z + .245, .33, .29, .025);
  box(M.sky, x - .5425, 1.65, z + .263, .26, .15, .011);
  cylinder(M.brass, x + .465, 1.395, z, .31, .248, { seg: 12 });
  cylinder(M.trim, x + .465, 1.528, z, .265, .018, { seg: 12 });
  plate(M, x, 1.02, z + .55, .48, .18, 12);
  // Notice board mounted on the inside rear wall, beside the reading corner.
  box(M.wood, f.cx + 1.58, 1.65, f.back + .219, .91, .71, .07);
  for (let i = 0; i < 3; i++) box(i % 2 ? M.sky : M.lamp, f.cx + 1.30 + i * .27, 1.68, f.back + .263, .20, .39, .016);
}

function exactEnvelope(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solid.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...solid.map(p => p.box.max[k])));
  const desired = [row.w, row.h, row.d], factors = desired.map((v, k) => v / (max[k] - min[k]));
  if (factors.some(v => Math.abs(v - 1) > .005)) throw new Error(`bld249 detail escaped the measured source envelope: ${factors}`);
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * factors[k];
    for (const side of ['min', 'max']) p.box[side] = p.box[side].map((v, k) => (v - center[k]) * factors[k]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / factors[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
  }
}

export default async function make(row) {
  const index = Number(row.short.match(/mf-(\d+)/)[1]) - 157, scheme = schemes[index];
  if (!scheme) throw new Error(`Unknown bld249 building: ${row.short}`);
  const materials = [], M = {};
  const add = (name, material) => { M[name] = materials.length; materials.push({ name: `bld249-${name}`, ...material }); };
  for (const [name, color] of Object.entries(source)) add(name, { color });
  add('inner', { color: [.9473065, .858, .675, 1] });
  for (const [name, color] of Object.entries({ accent: scheme.accent, panel: scheme.panel, pipe: [77, 110, 112], dark: [29, 52, 61], lamp: P.butter, pot: P.clay, leaf: [65, 126, 68], curtain: P.peach, red: [183, 51, 35], sky: P.sky })) add(name, { color: rgba(color) });
  add('signs', { texture: 0 }); add('labels', { texture: 1 }); add('wood', { texture: 2 }); add('tiles', { texture: 3 });
  const f = form(row, index);
  shell(M, row, f, index);
  [isolation, radiation, diving, welfare][index](M, row, f);
  utilities(M, f); life(M, f, index);
  exactEnvelope(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
