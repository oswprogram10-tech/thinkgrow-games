import { roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// These are the vertex colours read from the three source GLBs.  The source uses
// one material slot for several colours, so keeping the colours here by part is
// less error-prone than trying to infer them from the material names.
const IVORY = [1, 0.9386857, 0.7379104, 1];
const NAVY = [0.0395462, 0.0544803, 0.0684782, 1];
const METAL = [0.3324515 * 0.52, 0.4072402 * 0.52, 0.4735315 * 0.52, 1];
const GOLD = [0.7011019 * 0.52, 0.4677838 * 0.52, 0.1499598 * 0.52, 1];
const BRIGHT_GOLD = [0.8962694 * 0.52, 0.5840784 * 0.52, 0.1094617 * 0.52, 1];
const LEARN_GOLD = [0.7011019, 0.4677838, 0.1499598, 1];
const LEARN_YELLOW = [0.8962694, 0.5840784, 0.1094617, 1];
const RED = [0.7991027, 0.1529261, 0.1169707, 1];
const BLUE = [0.0886556, 0.3467041, 0.6307572, 1];
const TEAL = [0.1651322, 0.6038274, 0.6239604, 1];
const GREEN = [0.2158605, 0.4735315, 0.3139887, 1];
const SKY = [0.0886556, 0.3467041, 0.6307572, 1];
const COPPER = [0.8307699 * 0.52, 0.3762621 * 0.52, 0.1384316 * 0.52, 1];
const PALE = [0.9046612, 0.8631572, 0.7605245, 1];
const WHITE = [1, 0.9386857, 0.7379104, 1];

const COLORS = { IVORY, NAVY, METAL, GOLD, BRIGHT_GOLD, RED, BLUE, TEAL, GREEN, SKY, COPPER, PALE, WHITE };

function segment(material, a, b, radius = 0.006, seg = 8) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...d);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const part = cylinder(material, mid[0], mid[1], mid[2],
    radius, len, { axis: 'y', seg, bevel: radius * 0.35, res: 0.2 });
  transform(part, { about: mid, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI });
  return part;
}

function polyline(material, points, radius = 0.006) {
  for (let i = 0; i < points.length - 1; i++) segment(material, points[i], points[i + 1], radius, 7);
}

function table(row, edgeMat, labelMat, labelLines) {
  const { w: W, d: D } = row;
  const is001 = row.id.endsWith('-001');
  const is002 = row.id.endsWith('-002');
  const topBottom = is001 ? 0.406 : 0.433;
  const topHeight = is002 ? 0.062 : 0.012;
  const edgeBottom = is001 ? 0.344 : 0.368;
  const edgeHeight = edgeBottom === 0.344 ? 0.062 : 0.065;
  const edgeY = edgeBottom + edgeHeight / 2;
  const top = roundedBox(0, 0, topBottom + topHeight / 2, 0, W, topHeight, D, 0.009, { seg: 2, res: 0.12 });
  // The original has a continuous coloured apron below the pale learning surface.
  roundedBox(1, 0, edgeY, D / 2 - 0.018, W, edgeHeight, 0.036, 0.008, { seg: 2, res: 0.14 });
  roundedBox(1, 0, edgeY, -D / 2 + 0.018, W, edgeHeight, 0.036, 0.008, { seg: 2, res: 0.14 });
  roundedBox(1,  W / 2 - 0.018, edgeY, 0, 0.036, edgeHeight, D - 0.072, 0.008, { seg: 2, res: 0.14 });
  roundedBox(1, -W / 2 + 0.018, edgeY, 0, 0.036, edgeHeight, D - 0.072, 0.008, { seg: 2, res: 0.14 });

  const wide = is001 ? 0.050 : 0.065;
  const leg = is001 ? 0.026 : 0.032;
  const x = W / 2 - (is001 ? 0.055 : 0.065);
  const z = D / 2 - (is001 ? 0.055 : 0.065);
  const legTop = edgeBottom + 0.004;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(2, sx * x, (0.04 + legTop) / 2, sz * z, leg, legTop - 0.04, leg, 0.006, { seg: 1, res: 0.16 });
    roundedBox(2, sx * x, 0.02, sz * z, wide, 0.04, wide, 0.008, { seg: 1, res: 1 });
  }
  // A narrow lower stretcher and four visible fasteners make the lightweight
  // teaching stand read as assembled rather than a single floating slab.
  if (!is001) roundedBox(2, 0, 0.135, -D * 0.14, W * 0.72, 0.018, 0.018, 0.005, { seg: 1, res: 0.2 });
  for (const sx of [-1, 1]) roundedBox(2, sx * (W / 2 - 0.09), edgeY, D / 2 - 0.003, 0.014, 0.014, 0.006, 0.004, { seg: 1, res: 1 });
  decal(labelMat, 0, edgeY + 0.002, D / 2 + 0.020, 0.23, 0.035, '+z');
  return { topBottom, topHeight, edgeBottom, edgeHeight, edgeY, W, D };
}

function horseshoe(row, M) {
  // Dark yoke, then the red and blue pole blocks and their pale caps.  Their
  // centres and dimensions follow the three source colour clusters.
  roundedBox(2, 0, 0.478, -0.018, 0.335, 0.034, 0.112, 0.008, { seg: 2, res: 0.08 });
  roundedBox(6, -0.150, 0.595, -0.019, 0.084, 0.262, 0.112, 0.008, { seg: 2, res: 0.06 });
  roundedBox(7,  0.150, 0.595, -0.019, 0.084, 0.262, 0.112, 0.008, { seg: 2, res: 0.06 });
  roundedBox(8, -0.150, 0.730, -0.019, 0.088, 0.026, 0.116, 0.006, { seg: 2, res: 0.08 });
  roundedBox(8,  0.150, 0.730, -0.019, 0.088, 0.026, 0.116, 0.006, { seg: 2, res: 0.08 });
  // Three nested field curves, in the same x/y plane and with the same compact
  // horseshoe lesson.  The innermost line starts nearest the pole faces.
  for (const [half, peak, z] of [[0.198, 0.800, 0.040], [0.208, 0.827, 0.050], [0.220, 0.845, 0.060]]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = -half + 2 * half * t;
      pts.push([x, 0.726 + (peak - 0.726) * Math.sin(Math.PI * t) ** 0.72, z]);
    }
    polyline(4, pts, 0.006);
  }
}

function compass(row) {
  // Four little compasses surround the bar magnet as in the source layout.
  const positions = [[-0.32, -0.19], [0.32, -0.19], [-0.32, 0.19], [0.32, 0.19]];
  for (const [x, z] of positions) {
    cylinder(4, x, 0.472, z, 0.036, 0.026, { axis: 'y', seg: 10, bevel: 0.004, res: 0.12 });
    cylinder(8, x, 0.487, z, 0.028, 0.004, { axis: 'y', seg: 10, bevel: 0.001, res: 1 });
    roundedBox(6, x, 0.491, z, 0.035, 0.004, 0.007, 0.002, { seg: 1, res: 1 });
    roundedBox(7, x, 0.492, z, 0.007, 0.004, 0.035, 0.002, { seg: 1, res: 1 });
  }
  // Bar magnet: red south half on the left, blue north half on the right.
  roundedBox(6, -0.130, 0.545, 0, 0.260, 0.124, 0.140, 0.008, { seg: 2, res: 0.07 });
  roundedBox(7,  0.130, 0.545, 0, 0.260, 0.124, 0.140, 0.008, { seg: 2, res: 0.07 });
  // Field lines are deliberately kept as the original angular, educational
  // pattern rather than replaced with decorative arcs.
  for (const [half, peak, z, mat] of [[0.258, 0.714, 0.110, 10], [0.318, 0.750, 0.112, 10], [0.373, 0.7758, 0.114, 11]]) {
    polyline(mat, [[-0.255, 0.600, z], [-half, peak - 0.070, z], [-half * 0.56, peak, z], [half * 0.56, peak, z], [half, peak - 0.070, z], [0.255, 0.600, z]], 0.0055);
    polyline(mat, [[0.255, 0.600, -z], [half, peak - 0.070, -z], [half * 0.56, peak, -z], [-half * 0.56, peak, -z], [-half, peak - 0.070, -z], [-0.255, 0.600, -z]], 0.0055);
  }
}

function coil(row) {
  // Core and two blue support blocks retain the original stepped silhouette.
  roundedBox(7, -0.195, 0.525, 0, 0.080, 0.116, 0.120, 0.006, { seg: 2, res: 0.08 });
  roundedBox(7,  0.195, 0.525, 0, 0.080, 0.116, 0.120, 0.006, { seg: 2, res: 0.08 });
  cylinder(3, -0.035, 0.655, 0, 0.055, 0.550, { axis: 'x', seg: 12, bevel: 0.006, res: 0.12 });
  // Ten copper turns around the horizontal core.  Each ring is made from short
  // touching tube sections, so the wire remains visibly round from both views.
  const first = -0.252, last = 0.182, turns = 11, ringRadius = 0.0987;
  for (let i = 0; i < turns; i++) {
    const x = first + (last - first) * i / (turns - 1), points = [];
    for (let j = 0; j <= 12; j++) {
      const a = 2 * Math.PI * j / 12;
      points.push([x, 0.655 + ringRadius * Math.cos(a), ringRadius * Math.sin(a)]);
    }
    polyline(5, points, 0.0062);
  }
  // Red leads lie on the front side and land on the table surface.
  segment(6, [-0.257, 0.655, 0.090], [-0.332, 0.456, 0.245], 0.006, 7);
  segment(6, [0.187, 0.655, 0.090], [0.337, 0.456, 0.245], 0.006, 7);
  // Small front control housing and a readable analogue dial.
  roundedBox(8, 0.310, 0.525, 0.160, 0.170, 0.160, 0.160, 0.009, { seg: 2, res: 0.06 });
  cylinder(2, 0.310, 0.525, 0.246, 0.050, 0.008, { axis: 'z', seg: 14, bevel: 0.003, res: 0.08 });
  cylinder(8, 0.310, 0.525, 0.251, 0.041, 0.004, { axis: 'z', seg: 14, bevel: 0.001, res: 1 });
  segment(6, [0.310, 0.525, 0.254], [0.330, 0.548, 0.254], 0.0035, 6);
}

export default async function make(row) {
  const id = row.id;
  const variant = id.endsWith('-001') ? 'horseshoe' : id.endsWith('-002') ? 'bar' : 'coil';
  const edge = variant === 'horseshoe' ? COLORS.TEAL : variant === 'bar' ? COLORS.GREEN : COLORS.SKY;
  const materials = [
    { name: 'Original ivory learning top', color: COLORS.IVORY },
    { name: 'Original coloured apron', color: edge },
    { name: 'Original navy frame', color: COLORS.NAVY },
    { name: 'Darkened original metal', color: variant === 'coil' ? COLORS.METAL : COLORS.NAVY },
    { name: 'Darkened original brass field lines', color: COLORS.GOLD },
    { name: 'Darkened original copper', color: COLORS.COPPER },
    { name: 'Original red pole and wire', color: COLORS.RED },
    { name: 'Original blue pole and support', color: COLORS.BLUE },
    { name: 'Original pale caps and housing', color: COLORS.PALE },
    { name: 'Dial face', color: COLORS.IVORY },
    { name: 'Original learning brass', color: LEARN_GOLD },
    { name: 'Original learning yellow brass', color: LEARN_YELLOW },
    { name: 'Korean label', texture: 0 },
  ];
  const labels = variant === 'horseshoe' ? [{ text: '자기장 관찰', size: 34 }, { text: 'N · S', size: 28, color: '#9b5147' }]
    : variant === 'bar' ? [{ text: '자석·나침반', size: 32 }, { text: 'N  S', size: 27, color: '#3a6da5' }]
      : [{ text: '전자석 실험', size: 32 }, { text: '전류 ON', size: 27, color: '#a85648' }];
  table(row, 1, 12, labels);
  if (variant === 'horseshoe') horseshoe(row, materials);
  else if (variant === 'bar') compass(row);
  else coil(row);
  return { materials, textures: [await labelTexture(labels, { width: 360, height: 110, out: [256, 80], border: '#d8a06e' })], bake: { strength: 0.12 } };
}
