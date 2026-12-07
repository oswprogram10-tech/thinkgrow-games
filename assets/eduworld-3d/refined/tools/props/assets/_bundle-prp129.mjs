// prp129: folding event tables and staggered nesting tables.
// Main surface colours below were sampled independently from each source GLB's COLOR_0.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const M = { top: 0, edge: 1, frame: 2, metal: 3, rubber: 4, label: 5 };
const SOURCE = {
  'interior-200-folding-event-table-001-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1] },
  'interior-200-folding-event-table-002-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1], railY: 0.1692, railZ: -0.105 },
  'interior-200-folding-event-table-003-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1], railY: [0.1692, 0.3492], railZ: -0.097 },
  'interior-200-nesting-tables-001-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1] },
  'interior-200-nesting-tables-002-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1] },
  'interior-200-nesting-tables-003-v1': { top: [0.838799, 0.783538, 0.665387, 1], frame: [0.361307, 0.462077, 0.485150, 1] },
};

const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3]];
const materialsFor = (source) => [
  { name: 'Original warm tan tabletop', color: source.top },
  { name: 'Warm tone edge band', color: shade(source.top, 0.92) },
  { name: 'Original blue-grey frame', color: source.frame },
  { name: 'Satin steel hardware', color: [0.616, 0.682, 0.694, 1] },
  { name: 'Rubber floor glides', color: [0.24, 0.298, 0.314, 1] },
  { name: 'Small Korean equipment label', texture: 0 },
];

const small = { seg: 1, res: 0.32, uv: 0.8 };
const slab = { seg: 2, res: 0.42, uv: 1.2 };
const round = (m, x, y, z, w, h, d, r = 0.004, opt = small) =>
  roundedBox(m, x, y, z, w, h, d, r, opt);
const plain = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);

function beamBetween(material, from, to, width, depth, radius = 0.006) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
  const x = (from[0] + to[0]) / 2, y = (from[1] + to[1]) / 2, z = (from[2] + to[2]) / 2;
  const part = round(material, x, y, z, width, length, depth, radius, { seg: 1, res: 0.30, uv: 0.45 });
  transform(part, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, about: [x, y, z] });
  return part;
}

function fastener(x, y, z, axis = 'z', radius = 0.006) {
  cylinder(M.metal, x, y, z, radius, 0.0025, { axis, seg: 6, res: 0.4, uv: 0.4 });
}

function topEdgeBands(cx, baseY, cz, width, depth) {
  const y = baseY + 0.010;
  plain(M.edge, cx, y, cz + depth / 2 - 0.0025, width - 0.028, 0.008, 0.005);
  plain(M.edge, cx, y, cz - depth / 2 + 0.0025, width - 0.028, 0.008, 0.005);
  plain(M.edge, cx + width / 2 - 0.0025, y, cz, 0.005, 0.008, depth - 0.028);
  plain(M.edge, cx - width / 2 + 0.0025, y, cz, 0.005, 0.008, depth - 0.028);
}

function tabletopScrews(cx, topY, cz, width, depth, frontOnly = false) {
  const zSigns = frontOnly ? [1] : [-1, 1];
  for (const xSign of [-1, 1]) for (const zSign of zSigns) {
    // A flush head has a 2.4 mm buried shank, avoiding any protrusion above the catalog height.
    cylinder(M.metal, cx + xSign * (width / 2 - 0.045), topY - 0.0012,
      cz + zSign * (depth / 2 - 0.045), 0.004, 0.0024,
      { axis: 'y', seg: 6, res: 0.4, uv: 0.4 });
  }
}

function sideBadge(cx, y, frontZ, width = 0.17) {
  // Recess the small plate and keep its printed face within the original footprint.
  plain(M.metal, cx, y, frontZ - 0.0015, width, 0.033, 0.002);
  decal(M.label, cx, y, frontZ - 0.0003, width - 0.012, 0.026, '+z');
}

function addFoldingTable(row, variant) {
  const { w: W, d: D, h: H } = row;
  const topThickness = 0.06, bottomY = H - topThickness;
  round(M.top, 0, H - topThickness / 2, 0, W, topThickness, D, 0.014, slab);
  topEdgeBands(0, bottomY, 0, W, D);
  tabletopScrews(0, H, 0, W, D);

  // Two foldable X trestles; the paired front/back legs retain the original stance.
  const pivotX = W * 0.32, toeSpread = W * 0.11, topSpread = W * 0.035;
  const footY = 0.024, upperY = bottomY - 0.008;
  for (const side of [-1, 1]) {
    const centerX = side * pivotX;
    const legs = [
      { top: centerX - topSpread, foot: centerX + toeSpread },
      { top: centerX + topSpread, foot: centerX - toeSpread },
    ];
    for (const leg of legs) {
      beamBetween(M.frame, [leg.foot, footY, 0], [leg.top, upperY, 0], 0.043, 0.045, 0.009);
      // Keep these glides tucked below the toe so the original overall width stays exact.
      round(M.rubber, leg.foot, 0.012, 0, 0.055, 0.024, 0.060, 0.004);
    }
    // Front-facing hinge cheeks and a visible pivot pin at each X crossing.
    round(M.metal, centerX, H * 0.49, 0.025, 0.072, 0.050, 0.004, 0.002);
    fastener(centerX, H * 0.49, 0.028, 'z', 0.0065);
    // The original trestles each carry one low cross-depth stretcher.
    round(M.frame, centerX, H * 0.121, 0, 0.034, 0.043, D * 0.742, 0.004);
    for (const zSign of [-1, 1]) {
      round(M.metal, centerX, H * 0.121, zSign * (D * 0.742 / 2 - 0.008), 0.044, 0.036, 0.012, 0.003);
      fastener(centerX, H * 0.121, zSign * (D * 0.742 / 2 - 0.008), 'z', 0.0038);
    }
    // A compact hinge plate under each top connection.
    round(M.metal, centerX, bottomY - 0.012, 0, 0.105, 0.018, 0.076, 0.003);
    fastener(centerX, bottomY - 0.013, 0.039, 'z', 0.0048);
  }

  if (variant === 2 || variant === 3) {
    // Reinforcing rails follow the original rear-biased positions and elevations.
    const source = SOURCE[row.short], levels = Array.isArray(source.railY) ? source.railY : [source.railY];
    for (const railY of levels) {
      round(M.frame, 0, railY, source.railZ, W * 0.64, 0.028, 0.034, 0.004, { seg: 1, res: 0.45, uv: 0.45 });
      for (const side of [-1, 1]) {
        round(M.metal, side * W * 0.285, railY, source.railZ, 0.055, 0.038, 0.043, 0.003);
        fastener(side * W * 0.285, railY, source.railZ + 0.023, 'z', 0.0045);
      }
    }
  }
  // A short Korean equipment label is inset into the front edge of the top.
  sideBadge(0, H - topThickness / 2, D / 2, 0.17);
}

// Source-measured panel footprints and offsets, top level first. The height steps and
// left-to-right stagger reproduce the distinctive original nesting-table silhouettes.
const NESTING_LAYOUT = {
  1: {
    refW: 0.92, refD: 0.575,
    panels: [
      { w: 0.75, d: 0.50, x: -0.085, z: -0.0375 },
      { w: 0.63, d: 0.45, x: 0.145, z: 0.0625 },
    ],
  },
  2: {
    // Reference spans are the exact extents of the measured staggered panels below.
    refW: 1.046, refD: 0.682,
    panels: [
      { w: 0.72, d: 0.525, x: -0.163, z: -0.0785 },
      { w: 0.605, d: 0.472, x: 0.0575, z: 0.026 },
      { w: 0.489, d: 0.420, x: 0.2785, z: 0.131 },
    ],
  },
  3: {
    refW: 1.3356, refD: 0.70325,
    panels: [
      { w: 0.7956, d: 0.485, x: -0.2700, z: -0.109125 },
      { w: 0.667, d: 0.436, x: -0.0265, z: -0.012 },
      { w: 0.541, d: 0.388, x: 0.2175, z: 0.085 },
      { w: 0.4138, d: 0.340, x: 0.4609, z: 0.181625 },
    ],
  },
};

function addNestingTable(row, variant) {
  const layout = NESTING_LAYOUT[variant];
  const sx = row.w / layout.refW, sz = row.d / layout.refD;
  const thickness = 0.06, lowestTopBottom = row.h - 0.06 - (layout.panels.length - 1) * 0.07;

  layout.panels.forEach((source, index) => {
    const width = source.w * sx, depth = source.d * sz;
    const cx = source.x * sx, cz = source.z * sz;
    const baseY = row.h - index * 0.07;
    const bottomY = baseY - thickness;
    round(M.top, cx, baseY - thickness / 2, cz, width, thickness, depth, 0.012, slab);
    topEdgeBands(cx, bottomY, cz, width, depth);
    tabletopScrews(cx, baseY, cz, width, depth, true);

    if (variant === 3) {
      // The largest nesting set uses the original solid blue-grey side-panel supports.
      // Their narrow X thickness, measured centers and front/back setback match the source mesh.
      const panelW = 0.0583 * sx;
      const panelCenters = [
        [-0.3024, 0.30175], [-0.2385, 0.23855],
        [-0.17515, 0.17475], [-0.1111, 0.1115],
      ][index].map((offset) => offset * sx);
      const panelDepth = depth - 0.0776 * sz;
      for (const xOffset of panelCenters) {
        const x = cx + xOffset;
        round(M.frame, x, bottomY / 2, cz, panelW, bottomY, panelDepth, 0.005,
          { seg: 1, res: 0.32, uv: 0.65 });

        // A discreet front hinge plate and two flush bolts finish each sturdy panel.
        const faceZ = cz + panelDepth / 2 + 0.0015;
        round(M.metal, x, Math.min(bottomY * 0.22, 0.075), faceZ, panelW * 0.52, 0.042, 0.003, 0.001);
        for (const yOffset of [-0.013, 0.013]) {
          fastener(x, Math.min(bottomY * 0.22, 0.075) + yOffset, faceZ + 0.002, 'z', 0.0028);
        }
      }
    } else {
      // Four square legs, short under-top aprons, discreet corner plates and floor glides.
      const legW = Math.min(0.038, width * 0.085), legD = Math.min(0.038, depth * 0.11);
      const insetX = legW / 2 + 0.020, insetZ = legD / 2 + 0.020;
      const footTop = 0.018, legHeight = Math.max(0.04, bottomY - footTop);
      for (const xSign of [-1, 1]) for (const zSign of [-1, 1]) {
        const x = cx + xSign * (width / 2 - insetX);
        const z = cz + zSign * (depth / 2 - insetZ);
        round(M.frame, x, footTop + legHeight / 2, z, legW, legHeight, legD, 0.006);
        plain(M.rubber, x, footTop / 2, z, legW + 0.009, footTop, legD + 0.009);
        if (zSign > 0) fastener(x, Math.max(0.045, bottomY * 0.42), z + legD / 2 + 0.0008, 'z', 0.0048);

        // A small satin corner gusset is tucked below the tabletop, inside its outline.
        plain(M.metal, x, bottomY - 0.003, z, 0.044, 0.006, 0.038);
        fastener(x, bottomY - 0.006, z + 0.012, 'z', 0.0038);
      }
    }

    const apronY = bottomY - 0.022;
    plain(M.frame, cx, apronY, cz + depth / 2 - 0.055, width - 0.11, 0.026, 0.025);
    plain(M.frame, cx, apronY, cz - depth / 2 + 0.055, width - 0.11, 0.026, 0.025);
    plain(M.frame, cx + width / 2 - 0.055, apronY, cz, 0.025, 0.026, depth - 0.11);
    plain(M.frame, cx - width / 2 + 0.055, apronY, cz, 0.025, 0.026, depth - 0.11);

    // Two soft rear bumpers protect the staggered tops where tables nest together.
    for (const xSign of [-1, 1]) {
      plain(M.rubber, cx + xSign * (width / 2 - 0.032), bottomY - 0.006,
        cz - depth / 2 + 0.035, 0.024, 0.012, 0.024);
    }

    // A flush label plate on each front apron makes the modules easy to identify.
    sideBadge(cx, baseY - 0.030, cz + depth / 2, Math.min(0.17, width * 0.42));
  });

  // A shared low stabilizer ties the stepped table set together in the reinforced variants.
  if (variant >= 2) {
    const y = lowestTopBottom * 0.46;
    plain(M.frame, 0, y, 0, row.w * 0.58, 0.026, 0.032);
    for (const side of [-1, 1]) fastener(side * row.w * 0.27, y, 0.018, 'z', 0.0045);
  }
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Not a prp129 asset: ${row.short}`);
  const index = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const isFolding = row.short.includes('folding-event-table');
  if (isFolding) addFoldingTable(row, index);
  else addNestingTable(row, index);

  const label = await labelTexture(
    [{ text: isFolding ? '행사 테이블' : '중첩 테이블', size: 34 }, { text: '안전하게 사용해요', size: 23 }],
    { width: 320, height: 120, paper: '#fff1d0', border: '#806a4e', radius: 12, out: [256, 96] },
  );
  return { materials: materialsFor(source), textures: [label], bake: { strength: 0.38, far: 0.22 } };
}
