// Street benches rebuilt from the four originals' part bounds and vertex colours.
// The source coordinates are kept in metres; the tree bench alone is translated
// in z so its original, off-centre footprint is centred in the catalog box.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { woodTexture, concreteTexture, labelTexture } from '../../style.mjs';

const M = {
  wood: 0, darkWood: 1, lightWood: 2, concrete: 3, concreteDark: 4,
  iron: 5, nearBlack: 6, centerBlack: 7, silver: 8, parkBrass: 9,
  treeBrass: 10, leaf: 11, flower: 12, print: 13,
};
const rgba = (c) => [...c.map((v) => v / 255), 1];
const treeZ = -0.17;
// The originals store COLOR_0 as linear values; procedural textures are sRGB.
// Encode without changing hue so the rendered wood/concrete matches the source.
const textureRgb = (c) => c.map((v) => {
  const x = v / 255;
  return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255);
});

function b(mat, x, y, z, w, h, d, r = 0.009, res = 1.8) {
  return roundedBox(mat, x, y, z, w, h, d, Math.min(r, w * 0.22, h * 0.22, d * 0.22), {
    seg: 1, res, uv: 0.65,
  });
}

function topScrew(x, y, z, mat, size = 0.012) {
  decal(mat, x, y + 0.0008, z, size, size, 'up');
  decal(M.nearBlack, x, y + 0.001, z, size * 0.56, 0.0018, 'up');
}

function faceScrew(x, y, z, mat, size = 0.012) {
  decal(mat, x, y, z + 0.0008, size, size, '+z');
  decal(M.nearBlack, x, y, z + 0.001, size * 0.56, 0.0018, '+z');
}

function tag(x, y, z, w, h) {
  decal(M.print, x, y, z, w, h, '+z');
}

function parkBench(row) {
  const W = row.w;
  // Four independent seat boards retain the source's 12 mm gaps and full width.
  for (const z of [-0.135, -0.015, 0.105, 0.225]) {
    b(M.wood, 0, 0.47, z, W, 0.04, 0.09, 0.008);
    for (const x of [-0.70, 0.70]) topScrew(x, 0.4904, z, M.parkBrass, 0.014);
  }

  // Back boards and the lighter top edge stay on the same faces as the original.
  for (const [y, z] of [[0.57, -0.17], [0.69, -0.18], [0.81, -0.19], [0.93, -0.20]]) {
    b(M.wood, 0, y, z, W, 0.08, 0.04, 0.008);
    for (const x of [-0.66, -0.22, 0.22, 0.66]) faceScrew(x, y, z + 0.0204, M.parkBrass, 0.012);
  }
  b(M.lightWood, 0, 0.985, -0.20, W, 0.03, 0.05, 0.006);

  // The cast side frames are broad, solid members. Their 70 mm post thickness
  // and the wide middle/back standards follow the measured source bounds.
  for (const x of [-0.70, 0.70]) {
    for (const z of [-0.23, 0.23]) {
      b(M.iron, x, 0.03, z, 0.07, 0.06, 0.10, 0.008);
      b(M.iron, x, 0.22, z, 0.07, 0.32, 0.06, 0.009);
    }
    b(M.iron, x, 0.11, 0, 0.07, 0.06, 0.40, 0.01);
    b(M.iron, x, 0.405, 0, 0.07, 0.05, 0.56, 0.009);
    b(M.iron, x, 0.705, -0.255, 0.07, 0.55, 0.05, 0.009);
    b(M.iron, x, 0.505, 0.225, 0.07, 0.15, 0.05, 0.01);
    b(M.iron, x, 0.605, 0.045, 0.08, 0.05, 0.45, 0.014);
    // Original brass arm caps sit at the forward tip of each arm.
    b(M.parkBrass, x, 0.605, 0.23, 0.12, 0.03, 0.04, 0.006);
  }
  b(M.iron, 0, 0.11, 0, 1.33, 0.04, 0.04, 0.008);
  b(M.iron, 0, 0.405, 0, 0.04, 0.05, 0.56, 0.006);
  b(M.iron, 0, 0.67, -0.255, 0.04, 0.53, 0.05, 0.006);

  // Small fittings, the front rail plaque, and the original warm brass tone.
  for (const x of [-0.70, 0.70]) {
    faceScrew(x, 0.625, 0.253, M.parkBrass, 0.013);
    faceScrew(x, 0.625, -0.181, M.parkBrass, 0.013);
  }
  tag(0, 0.47, 0.2706, 0.24, 0.024);
}

function concreteBench(row) {
  const W = row.w;
  // Three separate timber beams, preserving their original warm brown finish.
  for (const z of [-0.175, 0, 0.175]) {
    b(M.wood, 0, 0.475, z, W, 0.05, 0.15, 0.008);
    for (const x of [-0.70, 0.70]) topScrew(x, 0.5004, z, M.silver, 0.012);
  }

  // The twin charcoal concrete plinths and the thin dark shoes match their
  // separate original colours. Keep the narrow dark central pier visible.
  for (const x of [-0.72, 0.72]) {
    b(M.concreteDark, x, 0.22, 0, 0.16, 0.44, 0.54, 0.018, 1.1);
    b(M.nearBlack, x, 0.055, 0, 0.18, 0.03, 0.56, 0.006);
    for (const z of [-0.20, 0, 0.20]) faceScrew(x + (x > 0 ? -0.081 : 0.081), 0.17, z, M.nearBlack, 0.011);
  }
  b(M.centerBlack, 0, 0.22, 0, 0.08, 0.44, 0.30, 0.008);

  // A compact, three-sided stainless rest rises from the centre of the seat.
  b(M.silver, 0, 0.52, 0, 0.05, 0.04, 0.36, 0.008);
  for (const z of [-0.155, 0.155]) b(M.silver, 0, 0.57, z, 0.044, 0.06, 0.05, 0.007);
  b(M.silver, 0, 0.62, 0, 0.05, 0.04, 0.36, 0.008);
  for (const z of [-0.15, 0.15]) faceScrew(0.0254, 0.57, z, M.nearBlack, 0.009);

  // A narrow Korean wayfinding mark sits on the front edge of the end board.
  tag(0, 0.475, 0.2506, 0.25, 0.03);
}

function roundedTreeBench() {
  const sections = [
    { x: -0.59, w: 0.58, seat: [0.06, 0.15, 0.24, 0.33], backZ: 0.465 },
    { x: 0, w: 0.60, seat: [0.02, 0.11, 0.20, 0.29], backZ: 0.405 },
    { x: 0.59, w: 0.58, seat: [0.06, 0.15, 0.24, 0.33], backZ: 0.465 },
  ];
  // Twelve short seat slats and nine back slats form the three angled modules
  // around the open tree well; the stepped z centres are present in the source.
  for (const section of sections) {
    for (const z0 of section.seat) {
      const z = z0 + 0.03 + treeZ;
      b(M.darkWood, section.x, 0.46, z, section.w, 0.04, 0.06, 0.008);
      for (const sx of [-0.37, 0.37]) topScrew(section.x + sx * section.w, 0.4804, z, M.treeBrass, 0.011);
    }
    for (const y of [0.635, 0.755, 0.875]) {
      b(M.darkWood, section.x, y, section.backZ + treeZ, section.w, 0.07, 0.05, 0.008);
      for (const sx of [-0.37, 0.37]) faceScrew(section.x + sx * section.w, y, section.backZ + treeZ + 0.0254, M.treeBrass, 0.010);
    }
  }

  // Six substantial standards define the three individual seat frames.
  for (const [x, z, height] of [
    [-0.5091, 0.4109 + treeZ, 0.95], [0, 0.20 + treeZ, 0.95], [0.5091, 0.4109 + treeZ, 0.95],
    [-0.3182, 0.0118 + treeZ, 0.42], [0, -0.12 + treeZ, 0.42], [0.3182, 0.0118 + treeZ, 0.42],
  ]) {
    b(M.iron, x, height / 2, z, 0.06, height, 0.06, 0.008);
  }

  // Broad, low cross-frames join each outer module to its own standards.
  for (const x of [-0.41365, 0.41365]) b(M.iron, x, 0.405, 0.21135 + treeZ, 0.2309, 0.05, 0.3991, 0.008, 1.2);
  b(M.iron, 0, 0.405, 0.04 + treeZ, 0.04, 0.05, 0.32, 0.006);

  // The three source finials are pointed, hexagonal and retain the exact brass.
  for (const [x, z] of [[-0.5091, 0.4109 + treeZ], [0, 0.20 + treeZ], [0.5091, 0.4109 + treeZ]]) {
    cylinder(M.treeBrass, x, 0.96, z, 0.031, 0.02, { axis: 'y', seg: 6, res: 0.08 });
    const p = [], n = [], uv = [], idx = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, q = (i + 1) * Math.PI / 3;
      const a0 = [x + Math.cos(a) * 0.035, 0.97, z + Math.sin(a) * 0.030];
      const b0 = [x + Math.cos(q) * 0.035, 0.97, z + Math.sin(q) * 0.030];
      const tip = [x, 1, z];
      const base = p.length / 3;
      p.push(...a0, ...b0, ...tip);
      const ux = b0[0] - a0[0], uy = b0[1] - a0[1], uz = b0[2] - a0[2];
      const vx = tip[0] - a0[0], vy = tip[1] - a0[1], vz = tip[2] - a0[2];
      const nn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], ll = Math.hypot(...nn) || 1;
      for (let k = 0; k < 3; k++) nn[k] /= ll;
      n.push(...nn, ...nn, ...nn); uv.push(0, 0, 1, 0, 0.5, 1); idx.push(base, base + 1, base + 2);
    }
    const part = { material: M.treeBrass, positions: p, normals: n, uvs: uv, indices: idx };
    part.box = { min: [x - 0.035, 0.97, z - 0.030], max: [x + 0.035, 1, z + 0.030] };
    allParts().push(part);
  }

  // A tiny seat marker is kept within the original front slat's footprint.
  tag(0, 0.46, 0.1806, 0.13, 0.022);
}

function pergolaGardenBench() {
  // Planter boxes, bench boards and the pergola timber retain their source colours.
  for (const x of [-0.92, 0.92]) {
    b(M.darkWood, x, 0.12, 0, 0.16, 0.24, 0.36, 0.012);
    // Low rounded greenery and the original red flower cluster touch at y=.32.
    b(M.leaf, x, 0.28, 0, 0.14, 0.08, 0.32, 0.025);
    for (const dx of [-0.02, 0.02]) for (const dz of [-0.04, 0, 0.04]) {
      b(M.flower, x + dx, 0.35, dz, 0.04, 0.06, 0.08, 0.009);
    }
  }

  for (const z of [-0.115, -0.005, 0.105]) b(M.lightWood, 0, 0.47, z, 1.24, 0.04, 0.09, 0.008);
  for (const [y, z] of [[0.70, -0.14], [0.81, -0.14], [0.92, -0.14]]) {
    b(M.lightWood, 0, y, z, 1.24, 0.08, 0.04, 0.008);
    for (const x of [-0.48, 0, 0.48]) faceScrew(x, y, z + 0.0204, M.nearBlack, 0.010);
  }
  for (const z of [-0.115, -0.005, 0.105]) {
    for (const x of [-0.52, 0.52]) topScrew(x, 0.4904, z, M.nearBlack, 0.011);
  }

  // The four 80 mm arbor posts keep their original full section and height.
  for (const x of [-0.78, 0.78]) for (const z of [-0.26, 0.26]) {
    b(M.wood, x, 1.055, z, 0.08, 1.99, 0.08, 0.012, 1.2);
    b(M.nearBlack, x, 0.03, z, 0.10, 0.06, 0.10, 0.008);
    for (const y of [0.40, 1.94, 2.01]) faceScrew(x, y, z + 0.0404, M.iron, 0.012);
  }

  // Distinct dark green seat frames and the matching under-seat cross rails.
  for (const x of [-0.66, 0.66]) {
    b(M.iron, x, 0.26, 0, 0.06, 0.36, 0.40, 0.009);
    for (const z of [-0.135, 0.135]) b(M.iron, x, 0.53, z, 0.06, 0.10, 0.05, 0.008);
    b(M.iron, x, 0.60, 0, 0.07, 0.04, 0.36, 0.009);
  }
  for (const z of [-0.14, 0.12]) b(M.iron, 0, 0.38, z, 1.26, 0.04, 0.04, 0.007);

  // Original crown rails run along x; the five trellis rafters run front to back.
  for (const z of [-0.26, 0.26]) b(M.wood, 0, 2.08, z, 1.80, 0.06, 0.07, 0.010);
  for (const x of [-0.78, -0.39, 0, 0.39, 0.78]) b(M.darkWood, x, 2.13, 0, 0.05, 0.04, 0.64, 0.008);

  // A discreet Korean garden marker is printed on the forward seat edge.
  tag(0, 0.47, 0.1506, 0.22, 0.022);
}

export default async function make(row) {
  const labels = {
    'prop-street-bench-001': ['공원 벤치', '잠시 쉬어가요'],
    'prop-street-bench-002': ['산책로 벤치', '편히 쉬어요'],
    'prop-street-bench-003': ['나무 둘레 쉼터', '천천히 쉬어요'],
    'prop-street-bench-004': ['정원 벤치', '초록 아래 쉬어요'],
  };
  const builders = {
    'prop-street-bench-001': parkBench,
    'prop-street-bench-002': concreteBench,
    'prop-street-bench-003': roundedTreeBench,
    'prop-street-bench-004': pergolaGardenBench,
  };
  if (!builders[row.short]) throw Error(`Not part of street bench bundle prp272: ${row.short}`);
  builders[row.short](row);

  const print = await labelTexture(labels[row.short].map((text, i) => ({ text, size: i ? 18 : 24 })), {
    width: 320, height: 88, paper: '#e7d8b5', border: '#9b7542', radius: 9, out: [256, 72],
  });
  return {
    bake: { strength: 0.12 },
    materials: [
      { name: 'Original warm bench timber', texture: 0 },
      { name: 'Original deep red teak', texture: 1 },
      { name: 'Original sunlit timber', texture: 2 },
      { name: 'Original pale concrete and steel', texture: 3 },
      { name: 'Original charcoal concrete', texture: 4 },
      { name: 'Original deep green iron', color: rgba([3, 9, 7]) },
      { name: 'Original near-black fittings', color: rgba([3, 4, 6]) },
      { name: 'Original central dark support', color: rgba([5, 8, 9]) },
      { name: 'Original silver rest', color: rgba([175, 190, 202]) },
      { name: 'Original park-bench brass', color: rgba([186, 116, 17]) },
      { name: 'Original tree-bench brass', color: rgba([194, 111, 10]) },
      { name: 'Original planter foliage', color: rgba([5, 60, 15]) },
      { name: 'Original red flowers', color: rgba([171, 14, 5]) },
      { name: 'Small Korean garden labels', texture: 5 },
    ],
    textures: [
      await woodTexture({ base: textureRgb([147, 57, 14]), grain: 0.035 }, { size: 128, seed: 2721, marks: true }),
      await woodTexture({ base: textureRgb([69, 19, 4]), grain: 0.045 }, { size: 128, seed: 2722, marks: true }),
      await woodTexture({ base: textureRgb([181, 78, 23]), grain: 0.035 }, { size: 128, seed: 2723, marks: true }),
      await concreteTexture(textureRgb([175, 190, 202]), { size: 128, seed: 2724 }),
      await concreteTexture(textureRgb([67, 78, 90]), { size: 128, seed: 2725 }),
      print,
    ],
  };
}
