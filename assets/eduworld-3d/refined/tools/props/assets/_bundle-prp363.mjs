import { roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Preserve the original's navy barrel, dark walnut legs, warm brass mount and cyan optical marking.
const M = { navy: 0, blueBlack: 1, brass: 2, walnut: 3, cyan: 4, lens: 5, shadow: 6, brightBrass: 7, label: 8 };
const vOpts = { seg: 2, res: 0.15, uv: 0.4 };
const small = { seg: 1, res: 0.3, uv: 0.2 };
const ANGLE = 49;

function cylinderAlong(material, p, radius, length, angle = ANGLE, options = {}) {
  const part = cylinder(material, p[0], p[1], p[2], radius, length, { axis: 'y', seg: 16, bevel: 0.003, ...options });
  transform(part, { rotX: angle, about: p });
  return part;
}

function rod(material, from, to, width, depth = width, radius = 0.004) {
  const delta = to.map((v, i) => v - from[i]), length = Math.hypot(...delta);
  const center = from.map((v, i) => (v + to[i]) / 2);
  const part = roundedBox(material, center[0], center[1], center[2], width, length, depth, radius, vOpts);
  const rx = Math.asin(Math.max(-1, Math.min(1, delta[2] / length))) * 180 / Math.PI;
  const rz = Math.atan2(-delta[0], delta[1]) * 180 / Math.PI;
  transform(part, { rotX: rx, rotZ: rz, about: center });
  return part;
}

function trianglePlate(material) {
  const topY = 0.382, bottomY = 0.369;
  const xy = [[-0.245, 0.122], [0.245, 0.122], [0, -0.247]];
  const positions = [], normals = [], uvs = [], indices = [];
  const face = (verts, normal) => {
    const base = positions.length / 3;
    for (const [x, y, z] of verts) { positions.push(x, y, z); normals.push(...normal); uvs.push(x, z); }
    indices.push(base, base + 1, base + 2);
  };
  face(xy.map(([x, z]) => [x, topY, z]), [0, 1, 0]);
  face([...xy].reverse().map(([x, z]) => [x, bottomY, z]), [0, -1, 0]);
  for (let i = 0; i < 3; i++) {
    const a = xy[i], b = xy[(i + 1) % 3];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = [dz / len, 0, -dx / len];
    face([[a[0], bottomY, a[1]], [b[0], bottomY, b[1]], [b[0], topY, b[1]]], n);
    face([[a[0], bottomY, a[1]], [b[0], topY, b[1]], [a[0], topY, a[1]]], n);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [-0.245, bottomY, -0.247], max: [0.245, topY, 0.122] } };
  // The kit owns the part list; a tiny hidden box is unnecessary, so register the hand-built prism through roundedBox
  // is avoided by adding it to the same exported collection.
  return part;
}

export default async function make({ w: W, d: D, h: H }) {
  // Main inclined barrel and objective hood: their stepped silhouette follows the original.
  rod(M.navy, [0, 1.015, -0.22], [0, 1.39, 0.245], 0.164, 0.164, 0.018);
  cylinderAlong(M.blueBlack, [0, 1.41, 0.29], 0.094, 0.34, ANGLE, { seg: 20, bevel: 0.008, res: 0.08 });
  cylinderAlong(M.navy, [0, 1.36, 0.23], 0.082, 0.43, ANGLE, { seg: 20, bevel: 0.006, res: 0.08 });

  // The original's broad cyan optic section, retained on the forward portion of the tube.
  cylinderAlong(M.cyan, [0, 1.405, 0.255], 0.078, 0.17, ANGLE, { seg: 20, bevel: 0.004, res: 0.06 });
  cylinderAlong(M.navy, [0, 1.345, 0.18], 0.083, 0.015, ANGLE, { seg: 20, bevel: 0.002, res: 0.04 });
  cylinderAlong(M.navy, [0, 1.465, 0.33], 0.091, 0.014, ANGLE, { seg: 20, bevel: 0.002, res: 0.04 });

  // Objective rim and its four dark index marks echo the geometric pattern on the original cap.
  const objective = [0, 1.52, 0.368];
  cylinderAlong(M.brightBrass, objective, 0.095, 0.024, ANGLE, { seg: 20, bevel: 0.006, res: 0.06 });
  const capFront = [0, objective[1] + Math.cos(ANGLE * Math.PI / 180) * 0.014, objective[2] + Math.sin(ANGLE * Math.PI / 180) * 0.014];
  cylinderAlong(M.brass, capFront, 0.072, 0.004, ANGLE, { seg: 20, bevel: 0, res: 0.04 });
  const marks = [0, 45, 90, 135];
  for (const turn of marks) {
    const mark = roundedBox(M.navy, 0, 1.535, 0.379, 0.006, 0.046, 0.002, 0.001, small);
    transform(mark, { rotY: turn, rotX: ANGLE, about: [0, 1.535, 0.379], move: [0, 0.004, 0.006] });
  }
  cylinderAlong(M.brightBrass, [0, 1.546, 0.395], 0.008, 0.004, ANGLE, { seg: 12, bevel: 0, res: 0.04 });

  // Rear eyepiece, matching the pale lens and dark ring at the original's lower end.
  cylinderAlong(M.shadow, [0, 1.007, -0.255], 0.041, 0.06, ANGLE, { seg: 16, bevel: 0.004, res: 0.04 });
  cylinderAlong(M.lens, [0, 1.014, -0.274], 0.021, 0.006, ANGLE, { seg: 16, bevel: 0, res: 0.04 });
  cylinderAlong(M.brightBrass, [0, 1.025, -0.235], 0.045, 0.018, ANGLE, { seg: 16, bevel: 0.003, res: 0.04 });

  // Fine barrel seams and brass adjustment bands, each wrapped around the existing tube.
  for (const t of [0.17, 0.56, 0.78]) {
    const y = 1.015 + t * 0.505, z = -0.22 + t * 0.685;
    cylinderAlong(M.brightBrass, [0, y, z], 0.084, 0.009, ANGLE, { seg: 16, bevel: 0.002, res: 0.04 });
  }

  // Three original dark wooden legs, with the same broad footprint and visible square-section thickness.
  const legEnds = [
    { foot: [0.415, 0.06, 0.22], head: [0.065, 0.98, 0.035] },
    { foot: [-0.415, 0.06, 0.22], head: [-0.065, 0.98, 0.035] },
    { foot: [0, 0.06, -0.415], head: [0, 0.98, -0.065] },
  ];
  for (const { foot, head } of legEnds) {
    rod(M.walnut, foot, head, 0.028, 0.028, 0.006);
    const p = [foot[0], 0.03, foot[2]];
    roundedBox(M.brightBrass, p[0], p[1], p[2], 0.07, 0.06, 0.07, 0.012, { ...small, seg: 2 });
    roundedBox(M.brass, foot[0], 0.083, foot[2], 0.036, 0.014, 0.036, 0.005, small);
  }

  // The low triangular shelf/spreader and its raised brass perimeter follow the source's three-sided plan.
  // Register a hand-made triangular plate in the kit's current part array through the standard geometry API.
  const plate = trianglePlate(M.shadow);
  // `allParts` is used only for this one custom flat primitive; keeping its bounds lets the kit bake shade correctly.
  const { allParts } = await import('../../kit.mjs');
  allParts().push(plate);
  const corners = [[-0.245, 0.378, 0.122], [0.245, 0.378, 0.122], [0, 0.378, -0.247]];
  for (let i = 0; i < 3; i++) rod(M.brightBrass, corners[i], corners[(i + 1) % 3], 0.014, 0.014, 0.004);
  for (const [x, z] of [[-0.21, 0.1], [0.21, 0.1], [0, -0.2]]) {
    cylinder(M.brass, x, 0.388, z, 0.008, 0.006, { seg: 10, bevel: 0, res: 0.04 });
  }

  // Brass central collar and the paired elevation yoke retain the telescope's original pitch axis.
  cylinder(M.brightBrass, 0, 1.02, 0, 0.082, 0.08, { seg: 20, bevel: 0.008, res: 0.04 });
  cylinder(M.brass, 0, 1.067, 0, 0.068, 0.018, { seg: 20, bevel: 0.003, res: 0.04 });
  for (const side of [-1, 1]) {
    roundedBox(M.brass, side * 0.10, 1.135, 0, 0.04, 0.15, 0.08, 0.012, vOpts);
    cylinder(M.brightBrass, side * 0.14, 1.18, 0, 0.038, 0.03, { axis: 'x', seg: 16, bevel: 0.004, res: 0.04 });
    cylinder(M.brass, side * 0.158, 1.18, 0, 0.012, 0.004, { axis: 'x', seg: 12, bevel: 0, res: 0.04 });
    for (const y of [1.105, 1.165]) {
      cylinder(M.brightBrass, side * 0.122, y, 0.043, 0.006, 0.006, { axis: 'z', seg: 10, bevel: 0, res: 0.04 });
    }
  }
  // Small original-color gold saddle beneath the barrel and a front-facing instrument badge.
  roundedBox(M.brightBrass, 0, 1.215, 0.035, 0.09, 0.025, 0.12, 0.012, small);
  roundedBox(M.brass, 0, 1.09, 0.087, 0.092, 0.041, 0.008, 0.004, small);
  decal(M.label, 0, 1.09, 0.092, 0.078, 0.029, '+z');
  for (const x of [-0.035, 0.035]) cylinder(M.navy, x, 1.09, 0.098, 0.0035, 0.003, { axis: 'z', seg: 8, bevel: 0, res: 0.04 });

  return {
    materials: [
      { name: 'Midnight navy enamel', color: [0.012, 0.035, 0.105, 1] },
      { name: 'Deep blue-black barrel', color: [0.009, 0.018, 0.055, 1] },
      { name: 'Aged brass', color: [0.63, 0.31, 0.018, 1] },
      { name: 'Original dark walnut', color: [0.12, 0.043, 0.014, 1] },
      { name: 'Original cyan optical enamel', color: [0.035, 0.49, 0.69, 1] },
      { name: 'Pale blue glass', color: [0.48, 0.62, 0.73, 1] },
      { name: 'Optical shadow', color: [0.018, 0.02, 0.025, 1] },
      { name: 'Warm brass highlights', color: [0.82, 0.47, 0.035, 1] },
      { name: 'Telescope badge', texture: 0 },
    ],
    textures: [await labelTexture([{ text: '별 관측', size: 45 }, { text: '70 mm', size: 34, color: '#705022' }], { width: 320, height: 128, paper: '#f2dfad', border: '#bf8732', radius: 12, out: [128, 64] })],
    bake: { strength: 0.12 },
  };
}
