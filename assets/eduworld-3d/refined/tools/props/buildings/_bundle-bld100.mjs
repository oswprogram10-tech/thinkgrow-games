import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld100-textures.mjs';

const rgba = (name, scale = 1) => [...PALETTE[name].map(v => v / 255 * scale), 1];
const soft = (a, b, t) => [...PALETTE[a].map((v, i) => (v * (1 - t) + PALETTE[b][i] * t) / 255), 1];

export default async function make(row) {
  const big = /-b-v1$/.test(row.short || row.id), dance = row.name.includes('댄스');
  const textures = await bundleTextures(), materials = [];
  const mat = (name, color, texture) => {
    materials.push({ name, ...(color ? { color } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const wall = mat('Flat saturated pastel render', dance ? soft(big ? 'lilac' : 'mint', 'cream', .15) : rgba(big ? 'peach' : 'butter'));
  const ivory = mat('Ivory stone frames', rgba('ivory'));
  const lobby = mat('Entrance wing render', rgba(big ? (dance ? 'butter' : 'cream') : 'cream'));
  const accent = mat('Entrance painted timber', rgba(dance ? (big ? 'clay' : 'teal') : (big ? 'navy' : 'teal'), .68));
  const canopy = mat('Original full width green canopy', [.283, .366, .181, 1]);
  const roof = mat('Original blue slate roof', [.122, .178, .202, 1]);
  const metal = mat('Matte charcoal fittings', rgba('charcoal', .7));
  const stone = mat('Sandstone steps', rgba('sand', .84));
  const brass = mat('Warm brass fittings', rgba('brass', .75));
  const glass = mat('Original clean flat jade glazing', [.347, .624, .558, 1]);
  const leaf = mat('Garden foliage', rgba('sage', .58));
  const pot = mat('Terracotta planters', rgba('clay'));
  const white = mat('Warm lamp diffusers', rgba('white'));
  const wood = mat('Oak doors and bench slats', null, 1);
  const brick = mat('Brick plinth only', null, 2);
  const printed = mat('Shared Korean signboard atlas', null, 0);
  const notices = mat('Shared illustrated Korean timetables', null, 3);
  const inside = mat('Interior silhouettes seen through flat glazing', rgba(dance ? 'lilac' : 'sky', .70));

  const { w, d, h } = row, ex = row.entrance.x, ez = row.entrance.z;
  const cx = big ? -.06 : 0;
  const core = {
    left: -w / 2 + (big ? .075 : .2), right: w / 2 - (big ? .195 : .2),
    back: -d / 2 + (big ? .195 : .2), front: ez - (big ? 1.25 : .975), top: big ? 3.98 : 3.53,
  };
  const cw = core.right - core.left, cd = core.front - core.back, cz = (core.back + core.front) / 2;
  const lw = big ? (dance ? 4.56092 : 4.82976) : (dance ? 3.141 : 3.321);
  const lf = ez - .2, lb = lf - (big ? 1.5 : .95);
  const canopyW = lw + .25, canopyZ = ez + .1;
  const B = (m, x0, y0, z0, x1, y1, z1) => box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  const cyl = (m, x, y, z, r, length, opts = {}) => cylinder(m, x, y, z, r, length, { seg: 8, res: 100, ...opts });
  const round = (m, x, y, z, a, b, c, r = .025) => roundedBox(m, x, y, z, a, b, c, r, { seg: 1, res: 100 });
  function ring(m, x, y, z, outer, inner) {
    const positions = [], normals = [], uvs = [], indices = [], n = 16;
    for (let i = 0; i <= n; i++) for (const radius of [outer, inner]) {
      const a = i / n * Math.PI * 2;
      positions.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius, z);
      normals.push(0, 0, 1); uvs.push(i / n, radius / outer);
    }
    for (let i = 0; i < n; i++) { const k = i * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    allParts().push({ material: m, positions, normals, uvs, indices, decal: true,
      box: { min: [x - outer, y - outer, z - .001], max: [x + outer, y + outer, z + .001] } });
  }
  function label(x, y, z, width, height, rect, facing = '+z') {
    const p = decal(printed, x, y, z, width, height, facing);
    const [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
    return p;
  }
  // Hall, entrance wing, parapets and the original gable remain in their measured positions.
  B(stone, core.left - .075, .02, core.back - .075, core.right + .075, .18, core.front + .075);
  B(wall, core.left, .18, core.back, core.right, core.top, core.front);
  B(brick, core.left - .006, .18, core.back - .006, core.right + .006, .48, core.front + .006);
  if (!big) {
    B(roof, -w / 2 + .05, 3.53, -d / 2 + .05, w / 2 - .05, 3.66, core.front + .15);
    B(lobby, -w / 2, 3.53, -d / 2 + .05, -w / 2 + .1, h, core.front + .15);
    B(lobby, w / 2 - .1, 3.53, -d / 2 + .05, w / 2, h, core.front + .15);
    B(lobby, -w / 2 + .05, 3.53, -d / 2, w / 2 - .05, h, -d / 2 + .1);
    B(lobby, -w / 2 + .05, 3.53, core.front + .1, w / 2 - .05, h, core.front + .2);
    // Low tank and service vent stay below the original parapet skyline.
    cyl(metal, core.left + .88, 3.68, core.back + .7, .23, .04);
    cyl(ivory, core.left + .88, 3.73, core.back + .7, .20, .06);
    box(metal, core.right - .8, 3.70, core.back + .7, .4, .08, .34);
  } else {
    const roofD = cd + .3, rise = .85, roofW = cw + .1;
    prism(roof, lobby, cx, core.top, cz, roofW, roofD, rise, { ridge: 'x', slab: .13, res: 100 });
    // Raised ridge flashing is the measured tallest part, rather than a new roof or tower.
    box(roof, cx, h - .038, cz, roofW, .076, .15);
    const eaveBack = -d / 2, eaveFront = core.front + .195;
    box(roof, cx, 3.98, eaveBack + .025, roofW, .15, .05);
    box(roof, cx, 3.98, eaveFront - .025, roofW, .15, .05);
    const angle = Math.atan2(rise, roofD / 2) * 180 / Math.PI;
    for (const x of [core.left + .65, cx, core.right - .65]) for (const side of [-1, 1]) {
      const p = box(metal, x, 0, 0, .024, .014, Math.hypot(roofD / 2, rise));
      transform(p, { rotX: side * angle, move: [0, core.top + rise / 2 + .058, cz + side * roofD / 4] });
    }
    // The original small rear roof service hatch remains at the same spot.
    const hx = core.left + cw * .18, hz = cz - cd * .22;
    box(lobby, hx, 4.25, hz, .90, .5, .585);
    box(ivory, hx, 4.51, hz, .96, .035, .63);
    for (let i = 0; i < 3; i++) box(metal, hx, 4.13 + i * .09, hz + .299, .72, .025, .018);
  }
  B(stone, ex - lw / 2 - .075, .02, lb - .075, ex + lw / 2 + .075, .18, lf + .075);
  B(lobby, ex - lw / 2, .18, lb, ex + lw / 2, 2.28, lf);
  // Low wing roof and its four original narrow parapet strips.
  B(roof, ex - lw / 2 - .2, 2.28, lb - .2, ex + lw / 2 + .2, 2.41, ez);
  B(lobby, ex - lw / 2 - .25, 2.28, lb - .2, ex - lw / 2 - .15, 2.56, ez);
  B(lobby, ex + lw / 2 + .15, 2.28, lb - .2, ex + lw / 2 + .25, 2.56, ez);
  B(lobby, ex - lw / 2 - .2, 2.28, lb - .25, ex + lw / 2 + .2, 2.56, lb - .15);
  B(lobby, ex - lw / 2 - .2, 2.28, ez - .05, ex + lw / 2 + .2, 2.56, ez + .05);
  box(canopy, ex, 2.115, canopyZ, canopyW, .13, .7);
  box(accent, ex, 2.073, ez + .43, canopyW, .046, .04);
  // Fine awning stripes follow the original canopy plane and projection.
  for (let i = 0; i < 9; i++) box(ivory, ex - canopyW / 2 + (i + .5) * canopyW / 9, 2.184, canopyZ, .065, .006, .69);
  for (const x of [ex - canopyW / 2 + .16, ex + canopyW / 2 - .16]) {
    box(metal, x, 1.99, lf + .13, .045, .13, .28);
  }
  // Entrance is explicitly anchored at the supplied catalog coordinate, including offset B variants.
  box(ivory, ex, 1.08, ez - .095, .94, 1.8, .21);
  box(accent, ex, 1.075, ez - .022, .76, 1.79, .044);
  box(glass, ex, 1.29, ez + .009, .55, 1.04, .012);
  box(wood, ex, .47, ez + .018, .57, .40, .018);
  for (const x of [ex - .31, ex + .31]) box(ivory, x, 1.08, ez + .026, .045, 1.69, .025);
  box(brass, ex + .245, 1.02, ez + .055, .035, .34, .035);
  box(brass, ex + .245, 1.16, ez + .04, .055, .025, .04);
  box(brass, ex + .245, .88, ez + .04, .055, .025, .04);
  label(ex - .055, 1.36, ez + .026, .39, .15, [0, 160, 128, 48]);
  B(stone, ex - .50, 0, ez - .16, ex + .5, .08, ez + .33);
  B(ivory, ex - .46, .08, ez - .09, ex + .46, .17, ez + .18);
  // Name sign keeps the original elevated board position, with its round sports emblem alongside.
  const signW = big ? 2.8 : 2.45;
  box(accent, ex, 2.69, ez - .1, signW + .09, .76, .12);
  label(ex + .20, 2.70, ez - .034, signW - .44, .64, [0, dance ? 80 : 0, 512, 80]);
  const logoX = ex - signW / 2 + .23;
  cyl(ivory, logoX, 2.70, ez - .016, .205, .025, { axis: 'z', seg: 16 });
  if (dance) {
    cyl(accent, logoX + .04, 2.80, ez + .001, .044, .012, { axis: 'z' });
    const torso = box(accent, logoX, 2.70, ez + .006, .04, .14, .016);
    transform(torso, { rotZ: -20, about: [logoX, 2.70, ez + .006] });
    for (const side of [-1, 1]) {
      const limb = box(accent, logoX + side * .055, 2.62, ez + .006, .032, .14, .016);
      transform(limb, { rotZ: side * -43, about: [logoX + side * .055, 2.62, ez + .006] });
    }
    box(accent, logoX, 2.74, ez + .006, .22, .025, .016);
  } else {
    for (const side of [-1, 1]) ring(accent, logoX + side * .058, 2.70, ez + .001, .093, .062);
  }
  for (const x of [ex - signW * .39, ex + signW * .39]) box(metal, x, 2.36, ez - .115, .055, .25, .14);

  function frontWindow(x, width) {
    const z = lf + .085, bottom = .57, top = 1.78;
    box(glass, x, (bottom + top) / 2, z, width, top - bottom, .026);
    for (const xx of [x - width / 2 - .035, x + width / 2 + .035]) box(ivory, xx, 1.175, z + .018, .07, 1.35, .09);
    for (const yy of [bottom - .035, top + .035]) box(ivory, x, yy, z + .018, width, .07, .09);
    box(ivory, x, 1.17, z + .027, .035, 1.21, .035);
    box(ivory, x, 1.08, z + .029, width, .035, .035);
    box(ivory, x, .50, z + .027, width + .18, .07, .18);
    // Restrained silhouettes give the flat original jade glass a readable occupied interior.
    box(inside, x - width * .32, 1.22, z + .016, width * .1, 1.0, .008);
    if (dance) {
      box(wood, x, .92, z + .021, width * .81, .035, .018);
      for (const xx of [x - width * .28, x + width * .28]) box(inside, xx, .78, z + .021, .025, .26, .012);
    } else {
      box(inside, x, .74, z + .019, width * .7, .16, .008);
      box(brass, x + width * .18, 1.48, z + .020, .11, .17, .009);
    }
  }
  const fw = big ? lw * .257 : lw * .23, fx = lw * .3;
  frontWindow(ex - fx, fw); frontWindow(ex + fx, fw);

  // Three original high side windows: frames retain their substantial thickness.
  for (let i = -1; i <= 1; i++) {
    const z = cz + i * cd * .3, ww = cd * .196585, x = core.right;
    box(glass, x + .104, 2.39, z, .026, .65, ww - .13);
    for (const zz of [z - ww / 2, z + ww / 2]) box(ivory, x + .066, 2.39, zz, .13, .78, .065);
    for (const yy of [2.0325, 2.7475]) box(ivory, x + .066, yy, z, .13, .065, ww);
    box(ivory, x + .123, 2.39, z, .035, .65, .035);
    box(ivory, x + .123, 2.34, z, .035, .035, ww - .13);
    box(ivory, x + .1, 1.995, z, .19, .07, ww + .09);
  }

  // Wall-mounted light, number plate, post box and a compact timetable.
  const numberX = ex + .69;
  box(accent, numberX, 1.91, ez - .103, .21, .24, .19);
  round(white, numberX, 1.91, ez + .002, .16, .16, .04, .02);
  box(ivory, ex - .68, 1.94, lf + .086, .34, .18, .04);
  label(ex - .68, 1.94, lf + .109, .31, .15, [dance ? 256 : 128, 160, 128, 48]);
  box(accent, ex + lw / 2 - .20, .82, lf + .07, .24, .30, .14);
  box(metal, ex + lw / 2 - .20, .9, lf + .145, .18, .018, .012);
  const freeX = big ? core.right - .92 : core.left + .85;
  box(wood, freeX, 1.31, core.front + .038, .85, .85, .07);
  const notice = decal(notices, freeX, 1.31, core.front + .078, .74, .74, '+z');
  notice.uvs = notice.uvs.map((n, i) => i % 2 ? n : (n + (dance ? 1 : 0)) / 2);
  for (const x of [freeX - .36, freeX + .36]) for (const y of [.95, 1.67]) {
    cyl(brass, x, y, core.front + .077, .012, .016, { axis: 'z' });
  }

  function plant(x, z, tall = false) {
    cyl(pot, x, .025, z, .14, .05);
    cyl(pot, x, .20, z, .18, .36);
    cyl(stone, x, .39, z, .188, .045);
    cyl(metal, x, .414, z, .145, .012);
    if (tall) box(wood, x, .66, z, .045, .50, .045);
    for (const [dx, dy, dz] of [[0,.65,0],[-.12,.54,.025],[.10,.55,-.04]]) {
      round(leaf, x + dx, dy + (tall ? .18 : 0), z + dz, .26, .32, .24, .07);
    }
  }
  plant(Math.max(ex - lw / 2 - .23, -w / 2 + .29), ez + .04, big);
  plant(ex + lw / 2 + .24, ez - .04);

  // A short slatted bench occupies the original front setback, never a plaza base.
  const benchX = big ? core.right - 1.02 : core.right - .90, benchZ = core.front + .34;
  for (const x of [benchX - .48, benchX + .48]) {
    box(metal, x, .23, benchZ, .055, .46, .32);
    box(metal, x, .63, benchZ - .12, .045, .67, .045);
  }
  for (const z of [benchZ - .10, benchZ + .01, benchZ + .12]) box(wood, benchX, .46, z, 1.22, .055, .08);
  for (const y of [.72, .86]) box(wood, benchX, y, benchZ - .14, 1.22, .10, .045);

  // Compact role-specific equipment stays within the existing front setback.
  // A models have room beside the entrance; the wider B wing uses its right-hand recess.
  const gearX = freeX, gearZ = core.front + (big ? .89 : .27);
  if (dance) {
    for (const x of [gearX - .35, gearX + .35]) {
      box(accent, x, .47, gearZ, .045, .94, .045);
      box(metal, x, .035, gearZ, .24, .07, .27);
    }
    cyl(wood, gearX, .92, gearZ, .035, .86, { axis: 'x', seg: 8 });
    cyl(wood, gearX, .66, gearZ, .029, .86, { axis: 'x', seg: 8 });
  } else {
    box(wood, gearX, .09, gearZ, .68, .18, .29);
    for (let i = 0; i < 3; i++) {
      const x = gearX + (i - 1) * .185;
      cyl(i === 1 ? accent : inside, x, .49, gearZ, .078, .62, { seg: 10 });
      cyl(brass, x, .54, gearZ, .081, .035, { seg: 10 });
    }
    box(wood, gearX, .28, gearZ + .15, .68, .075, .035);
    for (const x of [gearX - .32, gearX + .32]) box(wood, x, .22, gearZ, .035, .33, .29);
  }

  // Rear service door is a real recessed leaf, framed and fitted with a step and lamp.
  const bx = core.left + 1.03, bz = core.back;
  box(ivory, bx, 1.09, bz - .035, .96, 1.86, .07);
  box(accent, bx, 1.06, bz - .081, .78, 1.76, .035);
  box(wood, bx, .62, bz - .104, .61, .65, .012);
  box(glass, bx, 1.53, bz - .105, .52, .39, .014);
  box(brass, bx - .25, 1.03, bz - .132, .035, .22, .035);
  B(stone, bx - .54, 0, bz - .18, bx + .54, .14, bz + .02);
  box(metal, bx, 2.11, bz - .07, .27, .12, .14);
  box(white, bx, 2.10, bz - .145, .19, .065, .025);
  label(bx, 1.91, bz - .077, .40, .12, [384, 160, 128, 48], '-z');
  // Outdoor AC on brackets; shallow rear setback limits its projection to the original footprint.
  const ax = core.right - 1.04;
  for (const x of [ax - .35, ax + .35]) box(metal, x, 1.16, bz - .09, .045, .26, .15);
  round(ivory, ax, 1.47, bz - .09, .96, .57, .16, .025);
  cyl(metal, ax - .19, 1.47, bz - .178, .205, .018, { axis: 'z', seg: 12 });
  cyl(stone, ax - .19, 1.47, bz - .185, .14, .012, { axis: 'z', seg: 8 });
  for (let i = 0; i < 5; i++) box(metal, ax + .25, 1.31 + i * .075, bz - .179, .24, .018, .018);
  box(ivory, ax + .58, 1.08, bz - .052, .045, .78, .08);
  for (const x of [core.left + .16, core.right - .16]) {
    const pipeTop = core.top + .03, pipeBottom = .16;
    cyl(accent, x, (pipeTop + pipeBottom) / 2, bz - .083, .035, pipeTop - pipeBottom);
    for (const y of [.52, 1.75, core.top - .12]) box(metal, x, y, bz - .043, .10, .035, .08);
    box(accent, x, core.top, bz - .04, .07, .07, .10);
    box(accent, x, .24, bz - .10, .07, .16, .13);
  }
  // Bins at the rear, wall ventilation grilles and a planted edge finish the service side.
  for (let i = 0; i < 2; i++) {
    const x = bx + 1.0 + i * .46;
    round(i ? canopy : accent, x, .25, bz - .105, .35, .5, .14, .025);
    box(metal, x, .51, bz - .105, .38, .045, .16);
    box(ivory, x, .32, bz - .181, .13, .08, .010);
  }
  for (const x of [cx - .75, cx + .75]) {
    box(ivory, x, 2.78, bz - .025, .62, .34, .05);
    for (let i = 0; i < 4; i++) box(metal, x, 2.675 + i * .07, bz - .056, .5, .027, .016);
  }
  // Protect exact catalog extents, centred x/z and floor y=0, without a hidden base or scaling.
  const parts = allParts().filter(p => !p.decal);
  const min = [0,1,2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0,1,2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const wantMin = [-w/2, 0, -d/2], wantMax = [w/2, h, d/2];
  if (min.some((v,k) => Math.abs(v-wantMin[k]) > .00005) || max.some((v,k) => Math.abs(v-wantMax[k]) > .00005)) {
    throw Error(`bld100 extents ${JSON.stringify({min,max,wantMin,wantMax})}`);
  }
  return { materials, textures, bake: { strength: .15 } };
}
