import { cylinder, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { rb, beam, strip, ring, extrude, atlasDecal, atlasDisc, screw, fitCatalog } from './_bundle-prp115-geometry.mjs';
import { texturesForBundle, TILES } from './_bundle-prp115-textures.mjs';

// Each row was sampled independently from its original GLB's COLOR_0 × material baseColorFactor.
// Values below are linear RGB × 255 (not a replacement pastel palette).
const SOURCE = {
  'mission-checkpoint-003': { ivory: [255, 239.36, 188.17], wood: [148.94, 80.07, 31.82], orange: [211.85, 95.95, 35.30] },
  'mission-checkpoint-002': { ivory: [255, 239.36, 188.17], teal: [42.11, 153.98, 159.11], orange: [211.85, 95.95, 35.30] },
  'mission-missionmarker-001': { base: [42.11, 153.98, 159.11], blue: [22.61, 88.41, 160.84], orange: [211.85, 95.95, 35.30], ivory: [255, 239.36, 188.17], post: [8.76, 17.94, 31.82] },
  'mission-missionmarker-002': { base: [55.04, 120.75, 80.07], ivory: [255, 239.36, 188.17], red: [203.77, 39, 29.83], post: [8.76, 17.94, 31.82] },
  'mission-missionmarker-003': { base: [22.61, 88.41, 160.84], teal: [42.11, 153.98, 159.11], orange: [211.85, 95.95, 35.30], gold: [228.55, 148.94, 27.91], post: [8.76, 17.94, 31.82] },
};
const color = (rgb, k = 1) => [...rgb.map(v => v / 255 * k), 1];

function materialsFor(short) {
  const source = SOURCE[short], materials = [], M = {};
  const add = (name, rgb, texture = 0, gain = 1) => {
    const index = materials.length;
    materials.push({ name, color: color(rgb, gain), ...(texture === null ? {} : { texture }) });
    return index;
  };
  for (const [name, rgb] of Object.entries(source)) {
    M[name] = add(`Original ${short} ${name}`, rgb, name === 'wood' ? 2 : name === 'orange' && short.endsWith('checkpoint-003') ? 1 : 0);
    M[`${name}Seam`] = add(`${name} fine inset seam`, rgb, 0, 0.78);
    M[`${name}Print`] = add(`${name} original-colour printed face`, rgb, 3);
  }
  M.hardware = add('Satin brass fasteners', PALETTE.brass, 0, 0.62);
  M.dark = add('Recessed hardware and rubber', PALETTE.charcoal, 0, 0.18);
  M.label = add('Warm ivory small labels', source.ivory || [255, 239.36, 188.17], 3);
  M.ivory ??= add('Warm ivory small fittings', [255, 239.36, 188.17]);
  return { materials, M };
}

function mountingBase(M, label, postTop = 0.67) {
  // Original cylindrical foot and dark central upright retain their original sizes and colours.
  cylinder(M.base, 0, 0.062, 0, 0.27, 0.116, { seg: 24, bevel: 0.009, res: 2, uv: 0.35 });
  cylinder(M.baseSeam, 0, 0.004, 0, 0.253, 0.008, { seg: 24, bevel: 0.002, res: 2 });
  ring(M.baseSeam, 0, 0.117, 0, 0.245, 0.245, 0.0018, 0.0016, { plane: 'up', seg: 32, bevel: 0.0005 });
  cylinder(M.post, 0, (0.1 + postTop) / 2, 0, 0.045, postTop - 0.1, { seg: 12, bevel: 0.003, res: 0.25, uv: 0.25 });
  cylinder(M.post, 0, 0.138, 0, 0.067, 0.037, { seg: 12, bevel: 0.004, res: 2 });
  cylinder(M.postSeam, 0, 0.165, 0, 0.047, 0.008, { seg: 12, res: 2 });
  for (const [x, z] of [[-0.105, -0.075], [0.105, -0.075], [-0.105, 0.075], [0.105, 0.075]]) screw(M.hardware, M.dark, x, 0.121, z, 'y', 0.007);
  rb(M.ivory, 0, 0.059, 0.255, 0.195, 0.043, 0.006, 0.005);
  atlasDecal(M.label, label, 0, 0.059, 0.2582, 0.183, 0.034);
  // Rear service marking and a pressed mounting saddle, all inside the original silhouette.
  rb(M.post, 0, postTop - 0.038, -0.025, 0.125, 0.065, 0.025, 0.006);
  for (const x of [-0.043, 0.043]) screw(M.hardware, M.dark, x, postTop - 0.04, -0.039, 'z', 0.005);
}

function flag(M) {
  const x = -0.1625;
  rb(M.ivory, x, 0.027, 0, 0.35, 0.046, 0.35, 0.012, { seg: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(M.dark, x + sx * 0.128, 0.003, sz * 0.128, 0.043, 0.006, 0.043, 0.003);
    screw(M.hardware, M.dark, x + sx * 0.125, 0.051, sz * 0.125, 'y', 0.0065);
  }
  cylinder(M.wood, x, 0.621, 0, 0.025, 1.158, { seg: 12, bevel: 0.0025, res: 0.35, uv: 0.13 });
  cylinder(M.woodSeam, x, 0.069, 0, 0.046, 0.037, { seg: 12, bevel: 0.004, res: 2 });
  cylinder(M.wood, x, 1.19, 0, 0.025, 0.020, { seg: 12, bevel: 0.003, res: 2 });
  // Orange pennant, attached to the same side of the original brown pole.
  extrude(M.orange, [[x, 0.9], [0.3375, 1.04], [x, 1.15]], 0, 0.024, 0.002);
  const hem = [[x + 0.018, 0.926], [0.29, 1.039], [x + 0.018, 1.128], [x + 0.018, 0.926]];
  for (const side of [-1, 1]) {
    for (let i = 1; i < hem.length; i++) strip(M.orangeSeam, [...hem[i - 1], side * 0.0122], [...hem[i], side * 0.0122], 0.002, side < 0 ? 'back' : 'front');
    atlasDecal(M.orangePrint, TILES.flag, -0.048, 1.035, side * 0.0123, 0.16, 0.08, side > 0 ? '+z' : '-z');
    // Short reinforcing stitches are inset from the trailing edge.
    for (let i = 0; i < 8; i++) {
      const t = 0.12 + i * 0.09, xx = x + 0.02 + 0.4 * t, yy = 1.126 - 0.08 * t;
      strip(M.ivory, [xx, yy, side * 0.0125], [xx + 0.008, yy - 0.0016, side * 0.0125], 0.0008, side < 0 ? 'back' : 'front');
    }
  }
  // Lashing bands and a taut halyard connect the cloth to its upright.
  for (const y of [0.932, 1.122]) {
    cylinder(M.ivory, x, y, 0, 0.027, 0.011, { seg: 12, res: 2 });
    beam(M.ivory, [x + 0.023, y, 0.013], [x + 0.036, y, 0.013], 0.0025, 6);
  }
  beam(M.ivory, [x - 0.015, 0.84, 0.027], [x - 0.015, 1.137, 0.027], 0.0018, 6);
  rb(M.wood, x - 0.018, 0.848, 0.031, 0.023, 0.025, 0.01, 0.003);
  atlasDecal(M.label, TILES.flagBase, x, 0.0502, 0.099, 0.215, 0.039, 'up');
}

function floorPair(M) {
  const half = 0.026, outerX = 0.31975, outerZ = 0.31515, radius = 0.029;
  for (const [index, x, mat, seam, print] of [[0, -0.42, M.teal, M.tealSeam, M.tealPrint], [1, 0.42, M.orange, M.orangeSeam, M.orangePrint]]) {
    ring(mat, x, half, 0, outerX - radius, outerZ - radius, radius, half, { plane: 'up', seg: 40, bevel: 0.008 });
    // Moulded inner edging remains in the same teal/orange rubber as the original hoop.
    ring(seam, x, 0.0465, 0, outerX - 0.050, outerZ - 0.050, 0.0012, 0.0012, { plane: 'up', seg: 40, bevel: 0.0004 });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      // Small radial grip treads, contained within the upper bevel rather than above the catalogue height.
      const a0 = [x + (outerX - 0.043) * Math.cos(a), 0.0516, (outerZ - 0.043) * Math.sin(a)];
      const a1 = [x + (outerX - 0.018) * Math.cos(a), 0.0516, (outerZ - 0.018) * Math.sin(a)];
      if (i !== 4 && i !== 12) strip(seam, a0, a1, 0.0026, 'up');
    }
    atlasDecal(print, index ? TILES.second : TILES.first, x, 0.052, 0.283, 0.09, 0.027, 'up');
    // Back-of-ring direction chevrons, printed into the rubber.
    for (const dx of [-0.055, 0, 0.055]) {
      strip(M.ivory, [x + dx - 0.010, 0.0518, -0.281], [x + dx, 0.0518, -0.294], 0.002, 'up');
      strip(M.ivory, [x + dx, 0.0518, -0.294], [x + dx + 0.010, 0.0518, -0.281], 0.002, 'up');
    }
  }
  // The original narrow ivory link stays narrow and leaves both circles completely open.
  rb(M.ivory, 0, 0.031, 0, 0.24, 0.029, 0.036, 0.010);
  for (const x of [-0.108, 0.108]) {
    rb(M.ivory, x, 0.032, 0, 0.035, 0.034, 0.047, 0.007);
    screw(M.hardware, M.dark, x, 0.0495, 0, 'y', 0.005);
  }
  strip(M.ivorySeam, [-0.075, 0.0456, -0.004], [0.075, 0.0456, -0.004], 0.0013, 'up');
}

function book(M) {
  mountingBase(M, TILES.bookBase);
  for (const side of [-1, 1]) {
    const x = side * 0.16, cover = side < 0 ? M.blue : M.orange, seam = side < 0 ? M.blueSeam : M.orangeSeam;
    rb(cover, x, 0.79, 0.015, 0.29, 0.36, 0.070, 0.009, { seg: 2 });
    rb(M.ivory, x, 0.79, 0.053, 0.2465, 0.3096, 0.006, 0.002);
    atlasDecal(M.ivoryPrint, side < 0 ? TILES.leftPage : TILES.rightPage, x, 0.79, 0.0562, 0.24, 0.302);
    // Thin layered paper edges on the top and bottom of each page block.
    for (const z of [0.0508, 0.0525, 0.0542]) {
      strip(M.ivorySeam, [x - 0.118, 0.9449, z], [x + 0.118, 0.9449, z], 0.0006, 'up');
      strip(M.ivorySeam, [x - 0.118, 0.6351, z], [x + 0.118, 0.6351, z], 0.0006, 'up');
    }
    // Cover perimeter embossing on the reverse, retaining the blue-left/orange-right assignment.
    for (const yy of [0.632, 0.948]) strip(seam, [x - 0.12, yy, -0.0202], [x + 0.12, yy, -0.0202], 0.002, 'back');
    for (const xx of [x - 0.12, x + 0.12]) strip(seam, [xx, 0.632, -0.0202], [xx, 0.948, -0.0202], 0.002, 'back');
    for (const yy of [0.676, 0.91]) {
      rb(M.hardware, side * 0.026, yy, -0.028, 0.024, 0.017, 0.010, 0.003);
    }
  }
  rb(M.ivory, 0, 0.8, 0.02, 0.025, 0.36, 0.025, 0.006);
  for (const y of [0.68, 0.8, 0.92]) rb(M.ivorySeam, 0, y, 0.033, 0.019, 0.004, 0.003, 0.001);
}

function compass(M) {
  mountingBase(M, TILES.compassBase);
  cylinder(M.ivory, 0, 0.8, 0, 0.24, 0.070, { axis: 'z', seg: 40, bevel: 0.006, res: 2, uv: 0.35 });
  ring(M.ivorySeam, 0, 0.8, 0.035, 0.222, 0.222, 0.002, 0.0015, { seg: 40, bevel: 0.0006 });
  atlasDisc(M.ivoryPrint, TILES.compass, 0, 0.8, 0.0353, 0.216);
  // Original open triangular red pointer: top-right point, left shoulder, lower point.
  const p = [[0, 0.6, 0.05], [0.1, 0.98, 0.05], [-0.1, 0.72, 0.05], [0, 0.6, 0.05]];
  for (let i = 1; i < p.length; i++) beam(M.red, p[i - 1], p[i], 0.012, 8);
  cylinder(M.hardware, 0.0395, 0.75, 0.063, 0.016, 0.005, { axis: 'z', seg: 12, bevel: 0.001, res: 2 });
  screw(M.hardware, M.dark, 0.0395, 0.75, 0.066, 'z', 0.006);
  // Backplate rim, retaining clips, and an inspection label give the reverse a finished construction.
  ring(M.ivorySeam, 0, 0.8, -0.0353, 0.211, 0.211, 0.0013, 0.0008, { seg: 32, bevel: 0.0003 });
  for (const x of [-0.145, 0.145]) screw(M.hardware, M.dark, x, 0.8, -0.037, 'z', 0.006);
  atlasDecal(M.label, TILES.back, 0, 0.81, -0.0355, 0.19, 0.0475, '-z');
}

function cooperation(M) {
  mountingBase(M, TILES.teamBase);
  for (const [side, mat, seam] of [[-1, M.teal, M.tealSeam], [1, M.orange, M.orangeSeam]]) {
    const x = side * 0.12;
    ring(mat, x, 0.82, 0.02, 0.155, 0.155, 0.035, 0.035, { seg: 40, bevel: 0.011, wave: side * 0.006 });
    ring(seam, x, 0.82, 0.054, 0.155, 0.155, 0.001, 0.001, { seg: 40, bevel: 0.0004, wave: side * 0.006 });
    // Small inset dashes on the lower arcs read as tactile grip marks, without changing ring colours.
    for (const angle of [3.8, 4.08, 4.36, 4.64, 4.92, 5.2]) {
      const a = angle + (side > 0 ? 0.25 : 0);
      strip(seam, [x + 0.14 * Math.cos(a), 0.82 + 0.14 * Math.sin(a), 0.057],
        [x + 0.168 * Math.cos(a), 0.82 + 0.168 * Math.sin(a), 0.057], 0.0022);
    }
  }
  const star = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? 0.045 : 0.1;
    return [Math.cos(angle) * radius, 1.02 + Math.sin(angle) * radius];
  });
  extrude(M.gold, star, 0.03, 0.035, 0.003);
  const inset = star.map(([x, y]) => [x * 0.60, 1.02 + (y - 1.02) * 0.60]);
  extrude(M.goldSeam, inset, 0.048, 0.002, 0.0004);
  // A tiny back bridge and flush heads explain how the two hoops mount on the original central post.
  rb(M.post, 0, 0.652, -0.008, 0.15, 0.035, 0.027, 0.006);
  for (const x of [-0.052, 0.052]) screw(M.hardware, M.dark, x, 0.652, -0.023, 'z', 0.006);
}

export default async function make(row) {
  if (!SOURCE[row.short]) throw new Error(`prp115: unexpected asset ${row.short}`);
  const { materials, M } = materialsFor(row.short);
  if (row.short === 'mission-checkpoint-003') flag(M);
  else if (row.short === 'mission-checkpoint-002') floorPair(M);
  else if (row.short === 'mission-missionmarker-001') book(M);
  else if (row.short === 'mission-missionmarker-002') compass(M);
  else cooperation(M);
  fitCatalog(row);
  return { materials, textures: await texturesForBundle(), bake: { strength: 0.30, far: 0.12 } };
}
