import { roundedBox, cylinder, allParts } from '../../kit.mjs';
import { materialsFor } from './_bundle-prp119-materials.mjs';
import { TAU, surface, lathe, ring, tube, leaf, label, curvedLabel, fitToCatalog, add, disk } from './_bundle-prp119-geometry.mjs';

const tiny = { seg: 1, res: 1, uv: 0.08 };

function makeClay(m) {
  const clay = m.source('clay'), groove = m.source('clay', { shade: 0.84 }), burnish = m.source('clay', { shade: 1.06 });
  const lx = -0.1134, px = 0.13657;
  // Original left kneaded lump; right open, wheel-thrown pot. Same clay on both.
  surface(clay, 32, 18, (u, v) => {
    const a = u * TAU, t = v * Math.PI, r = Math.sin(t), top = Math.exp(-(((v - 0.83) / 0.12) ** 2));
    const dents = 1 - 0.025 * Math.sin(a * 3 + 0.4) * Math.sin(t) ** 2;
    const xx = 0.1331 * r * Math.cos(a) * dents, zz = 0.1085 * r * Math.sin(a);
    const thumb = v > 0.5 ? 0.010 * Math.exp(-((xx + 0.020) ** 2 / 0.0016 + (zz - 0.008) ** 2 / 0.00065)) * Math.sin(v * Math.PI) : 0;
    return [lx + xx, 0.09 - 0.09 * Math.cos(t) - 0.005 * top * (0.5 + 0.5 * Math.cos(a * 2)) - thumb, zz];
  });
  lathe(clay, [[0.02, 0], [0.02, 0.083], [0.023, 0.092], [0.031, 0.098], [0.07, 0.102], [0.13, 0.105], [0.194, 0.108], [0.205, 0.110], [0.21, 0.105], [0.206, 0.098], [0.194, 0.097], [0.10, 0.092], [0.047, 0.086], [0.041, 0.071], [0.04, 0]], { x: px, seg: 40, rows: 35, radial: (a, v) => 1 + 0.004 * Math.sin(a * 3 + 1) * Math.sin(v * Math.PI) });
  ring(groove, px, 0.030, 0, 0.0965, 0.0015, { seg: 32 });
  for (const [y, r] of [[0.067, 0.1025], [0.108, 0.1042], [0.154, 0.107]]) ring(burnish, px, y, 0, r, 0.0009, { seg: 32, wobble: 0.0007 });
  ring(burnish, px, 0.078, 0, 0.0898, 0.00065, { seg: 28 });
  ring(burnish, px, 0.151, 0, 0.0957, 0.00065, { seg: 28 });
  // Fine finger-drawn kneading creases curve over the front of the soft lump.
  for (let k = 0; k < 3; k++) {
    const pts = Array.from({ length: 5 }, (_, i) => {
      const a = 0.32 + i * 0.15, b = 0.85 + k * 0.22;
      return [lx + 0.1338 * Math.sin(b) * Math.cos(a), 0.09 + 0.09 * Math.cos(b), 0.1092 * Math.sin(b) * Math.sin(a)];
    });
    tube(groove, pts, 0.0007, { sides: 4, steps: 7 });
  }
  curvedLabel(m.print, 0, px, 0.119, 0, 0.1085, 0.066, 0.030);
  // Shallow maker's impressed dots, above the foot, leave the vessel handmade.
  for (let i = 0; i < 3; i++) cylinder(groove, px - 0.007 + i * 0.007, 0.052, 0.101, 0.0016, 0.0009, { axis: 'z', seg: 6, res: 1 });
}

function clothStitches(mat, x, y, z, width) {
  for (let i = 0; i < 15; i++) {
    const xx = x - width / 2 + 0.014 + i * (width - 0.028) / 14;
    tube(mat, [[xx - 0.003, y, z], [xx + 0.003, y, z]], 0.00065, { sides: 4, steps: 1 });
  }
}
function makeFabric(m) {
  // These are the original bottom BLUE, middle IVORY, and top PINK faces.
  const mats = ['blue', 'ivory', 'pink'].map(key => m.source(key, { texture: 2 }));
  const seams = ['blue', 'ivory', 'pink'].map(key => m.source(key, { shade: 0.82, texture: 2 }));
  const stitch = m.source('ivory', { texture: 2 });
  for (let k = 0; k < 3; k++) {
    const y = 0.0225 + k * 0.04;
    roundedBox(mats[k], -0.0925, y, 0, 0.34, 0.045, 0.24, 0.0055, { seg: 2, res: 0.12, uv: 0.11 });
    // Paired hems and the U fold at the right-hand ends of the stacked fabrics.
    roundedBox(seams[k], -0.0925, y - 0.005, 0.1194, 0.316, 0.0018, 0.001, 0.0004, tiny);
    roundedBox(mats[k], -0.0925, y - 0.002, 0.1197, 0.312, 0.0022, 0.0013, 0.0005, tiny);
    clothStitches(stitch, -0.0925, y + 0.0105, 0.1197, 0.312);
    tube(seams[k], [[-0.250, y - 0.005, -0.1193], [-0.0925, y - 0.0055, -0.120], [0.065, y - 0.005, -0.1193]], 0.0009, { sides: 4, steps: 4 });
    for (let i = 0; i < 10; i++) {
      const xx = -0.237 + i * 0.032;
      tube(stitch, [[xx, y + 0.011, -0.1198], [xx + 0.006, y + 0.011, -0.1198]], 0.00055, { sides: 4, steps: 1 });
    }
    tube(seams[k], [[0.076, y - 0.011, -0.104], [0.077, y - 0.013, -0.02], [0.077, y - 0.011, 0.09]], 0.001, { sides: 4, steps: 4 });
  }
  // A small turned-back corner and woven identification ribbon on the pink cloth.
  surface(mats[2], 3, 2, (u, v) => [-0.256 + u * 0.051 * (1 - v), 0.1238 + Math.sin(v * Math.PI) * 0.003, 0.112 - v * 0.045]);
  for (let i = 0; i < 17; i++) {
    const xx = -0.244 + i * 0.018;
    tube(seams[2], [[xx, 0.1255, 0.106], [xx + 0.007, 0.1255, 0.106]], 0.0006, { sides: 4, steps: 1 });
  }
  roundedBox(stitch, -0.177, 0.096, 0.120, 0.056, 0.021, 0.0015, 0.0006, tiny);
  label(m.print, 1, -0.177, 0.096, 0.121, 0.054, 0.021);
  const wood = m.source('wood', { texture: 1 }), thread = m.source('thread', { texture: 2 }), threadLine = m.source('thread', { shade: 0.85, texture: 2 }), hole = m.source('wood', { shade: 0.48 });
  const sx = 0.1775, sz = 0.02;
  // Winding follows the original orange central barrel; brown end flanges stay brown.
  lathe(thread, [[0.023, 0.056], [0.034, 0.062], [0.075, 0.0645], [0.145, 0.064], [0.190, 0.061], [0.204, 0.054]], { x: sx, z: sz, seg: 28, rows: 52, radial: (a, v) => 1 + 0.008 * Math.cos(v * TAU * 27 + a) });
  for (const y of [0, 0.20]) lathe(wood, [[y, 0.010], [y, 0.074], [y + 0.003, 0.083], [y + 0.008, 0.085], [y + 0.016, 0.083], [y + 0.020, 0.074], [y + 0.020, 0.010], [y + 0.015, 0.009], [y + 0.004, 0.009], [y, 0.010]], { x: sx, z: sz, seg: 28, rows: 14 });
  cylinder(hole, sx, 0.199, sz, 0.009, 0.002, { seg: 12, res: 1 });
  for (const r of [0.019, 0.061]) ring(threadLine, sx, 0.2195, sz, r, 0.0006, { seg: 24 });
  // Wound-on diagonal strand, secured tail and a little relaxed loop at its base.
  tube(threadLine, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU * 1.1; return [sx + 0.065 * Math.cos(a), 0.043 + i / 18 * 0.14, sz + 0.065 * Math.sin(a)]; }), 0.0012, { sides: 4, steps: 30 });
  tube(thread, [[sx + 0.012, 0.075, 0.083], [sx + 0.018, 0.035, 0.100], [sx - 0.001, 0.025, 0.112], [sx - 0.019, 0.029, 0.101], [sx - 0.010, 0.034, 0.094], [sx + 0.002, 0.024, 0.107]], 0.0017, { sides: 5, steps: 14 });
}

function addVeins(mat, blade, width = 0.00065, count = 4) {
  tube(mat, Array.from({ length: 6 }, (_, i) => blade.point(0.08 + i * 0.17)), width, { sides: 4, steps: 7 });
  for (let j = 1; j <= count; j++) for (const s of [-1, 1]) {
    const t = 0.12 + j * 0.14;
    tube(mat, [blade.point(t), blade.point(t + 0.07, s * 0.46), blade.point(t + 0.12, s * 0.83)], width * 0.55, { sides: 3, steps: 2 });
  }
}

function makeCarrots(m) {
  const orange = m.source('orange'), crease = m.source('orange', { shade: 0.74 }), light = m.source('orange', { shade: 1.06 }), green = m.source('green'), vein = m.source('green', { shade: 1.20 });
  const places = [[-0.08, 0.035], [0.08, 0.055], [0, -0.055]];
  for (let k = 0; k < places.length; k++) {
    const [x, z] = places[k];
    const body = lathe(orange, [[0, 0.0012], [0.020, 0.005], [0.065, 0.016], [0.115, 0.029], [0.172, 0.043], [0.218, 0.057], [0.237, 0.063], [0.241, 0.051], [0.239, 0.026], [0.236, 0]], { x, z, seg: 28, rows: 25, radial: (a, v) => 1 + 0.022 * Math.cos(a * 5 + k) * Math.sin(v * Math.PI), shift: v => [0.002 * Math.sin(v * Math.PI + k), 0] });
    // Short, irregular growth scars, with a bright lip above each incision.
    for (let j = 0; j < 5; j++) {
      const t = 0.26 + j * 0.10, from = 0.10 + (j % 2) * 0.035;
      const points = Array.from({ length: 6 }, (_, i) => body.point(from + i * 0.020, t + 0.0018 * Math.sin(i))).map(p => add(p, [0.00025, 0, 0.0003]));
      tube(crease, points, 0.00115, { sides: 4, steps: 5 });
      if (j % 2 === 0) tube(light, points.map(p => add(p, [0, 0.0016, 0.0002])), 0.0005, { sides: 3, steps: 5 });
    }
    for (const [y, sign] of [[0.052, -1], [0.085, 1]]) tube(orange, [[x + sign * y * 0.22, y, z + 0.002], [x + sign * (y * 0.22 + 0.008), y - 0.009, z + 0.003], [x + sign * (y * 0.22 + 0.010), y - 0.021, z + 0.004]], t => 0.0012 * (1 - t) + 0.0002, { sides: 4, steps: 4 });
    ring(crease, x, 0.239, z, 0.016, 0.0012, { seg: 16 });
    // The original upright green tops are retained, with folded, feathery blades.
    for (let j = 0; j < 4; j++) {
      const a = j * TAU / 4 + k * 0.6, reach = j === 0 ? 0.013 : 0.056;
      const start = [x + Math.cos(a) * 0.003, 0.238, z + Math.sin(a) * 0.003];
      const end = [x + Math.cos(a) * reach, 0.390 - (j === 0 ? 0 : j * 0.011), z + Math.sin(a) * reach];
      tube(green, [start, [x + Math.cos(a) * 0.015, 0.290, z + Math.sin(a) * 0.015], end], 0.0017, { sides: 4, steps: 5 });
      const blade = leaf(green, add(start, [0, 0.014, 0]), end, 0.039, { arch: 0.003, rows: 9, side: [Math.cos(a + 1.3), 0, Math.sin(a + 1.3)], serration: 0.14, bend: [0.005 * Math.cos(a), 0, 0.004 * Math.sin(a)], faceOffset: [0, 0, 0.0005] });
      addVeins(vein, blade, 0.00055, 2);
    }
  }
}

function makeApples(m) {
  const red = m.source('red'), darkRed = m.source('red', { shade: 0.63 }), speckle = m.source('red', { shade: 1.17 }), green = m.source('green'), vein = m.source('green', { shade: 1.20 }), wood = m.source('wood', { texture: 1 }), endgrain = m.source('wood', { shade: 1.13, texture: 1 });
  const positions = [[-0.09, 0.05], [0.09, 0.07], [0, -0.07]];
  for (let k = 0; k < positions.length; k++) {
    const [x, z] = positions[k];
    const body = lathe(red, [[0, 0.012], [0.004, 0.034], [0.017, 0.056], [0.038, 0.075], [0.068, 0.085], [0.102, 0.087], [0.136, 0.081], [0.159, 0.064], [0.177, 0.037], [0.178, 0.020], [0.165, 0]], { x, z, seg: 32, rows: 24, sz: 0.845, radial: (a, v) => 1 + 0.022 * Math.cos(a * 5 + k) * (0.3 + Math.sin(v * Math.PI) ** 2) });
    for (let j = 0; j < 19; j++) {
      const u = 0.055 + ((j * 0.618034 + k * 0.11) % 1) * 0.42, v = 0.31 + ((j * 0.414214) % 1) * 0.42;
      const p = body.point(u, v), a = u * TAU;
      disk(speckle, add(p, [Math.cos(a) * 0.0005, 0, Math.sin(a) * 0.0005]), [Math.cos(a), (v - 0.5) * 0.8, Math.sin(a)], 0.00085 + j % 3 * 0.00013, { seg: 5, aspect: 0.6 });
    }
    // A real recessed stem well, curved woody stalk and pale cut end.
    lathe(darkRed, [[0.166, 0], [0.168, 0.010], [0.172, 0.017], [0.174, 0.014]], { x, z, seg: 16, rows: 5, sz: 0.9 });
    const stemPoints = [[x + 0.002, 0.165, z], [x + 0.004, 0.184, z - 0.001], [x + 0.010, 0.207, z - 0.003]];
    tube(wood, stemPoints, t => 0.0056 - t * 0.0010, { sides: 8, steps: 7, flutes: 0.045 });
    cylinder(endgrain, x + 0.010, 0.2073, z - 0.003, 0.0046, 0.001, { seg: 8, res: 1 });
    const blade = leaf(green, [x + 0.005, 0.190, z - 0.002], [x + 0.078, 0.202, z - 0.022], 0.034, { arch: 0.012, rows: 9, faceOffset: [0, 0.0005, 0] });
    addVeins(vein, blade, 0.0007, 3);
    // Five little sepals under each fruit, in its original red/brown family.
    for (let j = 0; j < 5; j++) {
      const a = j * TAU / 5;
      tube(darkRed, [[x, 0.0012, z], [x + Math.cos(a) * 0.008, 0.0018, z + Math.sin(a) * 0.008], [x + Math.cos(a + 0.20) * 0.013, 0.003, z + Math.sin(a + 0.20) * 0.013]], 0.0008, { sides: 3, steps: 3 });
    }
  }
  curvedLabel(m.print, 2, 0.09, 0.097, 0.057, 0.085, 0.032, 0.018);
}

function makePumpkin(m) {
  const orange = m.source('orange'), groove = m.source('orange', { shade: 0.88 }), wood = m.source('wood', { texture: 1 }), grain = m.source('wood', { shade: 0.74, texture: 1 }), cut = m.source('wood', { shade: 1.10, texture: 1 });
  // Eight broad lobes, exactly as on the original, joined into a soft rind.
  lathe(orange, [[0, 0.027], [0.006, 0.072], [0.022, 0.119], [0.055, 0.156], [0.105, 0.180], [0.160, 0.187], [0.215, 0.179], [0.260, 0.157], [0.298, 0.116], [0.319, 0.060], [0.302, 0.024], [0.290, 0]], { seg: 80, rows: 32, sz: 0.9705, radial: (a, v) => 0.932 + 0.105 * Math.cos(a * 8) * Math.sin(v * Math.PI) ** 0.45 });
  // Subtle grooves converge into a scalloped collar around the original stem.
  ring(groove, 0, 0.306, 0, 0.028, 0.0021, { seg: 32, wobble: 0.0015 });
  const stem = [[0, 0.291, 0], [0.004, 0.318, -0.001], [0.013, 0.342, -0.001], [0.021, 0.364, -0.001]];
  tube(wood, stem, t => 0.0205 - 0.005 * t, { sides: 20, steps: 12, flutes: 0.055 });
  for (let j = 0; j < 7; j++) {
    const a = j * TAU / 7;
    tube(grain, stem.map((p, i) => add(p, [Math.cos(a) * (0.0205 - 0.005 * i / 3), 0, Math.sin(a) * (0.0205 - 0.005 * i / 3)])), 0.00075, { sides: 3, steps: 6 });
  }
  cylinder(cut, 0.021, 0.3643, -0.001, 0.0145, 0.002, { seg: 20, res: 1 });
  ring(grain, 0.021, 0.3653, -0.001, 0.008, 0.00065, { seg: 20 });
  // A short dried tendril and the five-point blossom scar on the underside.
  tube(wood, [[0.018, 0.306, 0.012], [0.044, 0.315, 0.016], [0.054, 0.326, 0.022], [0.047, 0.335, 0.024], [0.037, 0.329, 0.022]], 0.0020, { sides: 5, steps: 11 });
  for (let j = 0; j < 5; j++) {
    const a = j * TAU / 5;
    tube(grain, [[0, 0.001, 0], [Math.cos(a) * 0.012, 0.0015, Math.sin(a) * 0.012], [Math.cos(a) * 0.022, 0.003, Math.sin(a) * 0.022]], 0.0011, { sides: 4, steps: 3 });
  }
  curvedLabel(m.print, 3, 0.040, 0.13, -0.003, 0.182, 0.044, 0.024);
}

export default async function make(row) {
  const m = await materialsFor(row.short);
  if (row.short === 'theme-craftmaterial-002') makeClay(m);
  else if (row.short === 'theme-craftmaterial-003') makeFabric(m);
  else if (row.short === 'theme-harvest-003') makeCarrots(m);
  else if (row.short === 'theme-harvest-001') makeApples(m);
  else if (row.short === 'theme-harvest-002') makePumpkin(m);
  else throw Error(`Unsupported prp119 model ${row.short}`);
  fitToCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points, limit is 6000`);
  return { materials: m.materials, textures: m.textures, bake: { strength: 0.18, far: 0.045 } };
}
