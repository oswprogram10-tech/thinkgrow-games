// Three original germination-observation table variants. The table and specimen layout follow each source GLB;
// table, vessels, and lesson colours are taken from that specific model's vertex colours/materials.
import { cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const SOURCE = {
  'prop-edu-germination-001': {
    trim: [0.165, 0.604, 0.624, 1],
    kind: 'tubes',
  },
  'prop-edu-germination-002': {
    trim: [0.216, 0.474, 0.314, 1],
    kind: 'pouches',
    paper: [0.407, 0.216, 0.107, 1],
  },
  'prop-edu-germination-003': {
    trim: [0.089, 0.347, 0.631, 1],
    kind: 'lidded-tubes',
  },
};

const C = {
  ivory: [1, 0.939, 0.738, 1],
  trimFoot: [0.04, 0.054, 0.068, 1],
  frame: [0.034, 0.07, 0.125, 1],
  glass: [0.738, 0.815, 0.815, 0.13],
  pot: [0.791, 0.624, 0.296, 1],
  seed: [0.584, 0.314, 0.125, 1],
  root: [1, 0.939, 0.738, 1],
  stem: [0.13, 0.356, 0.198, 1],
  leaf: [0.216, 0.474, 0.314, 1],
};

const mats = (look) => {
  const materials = [
    { name: 'Original ivory tabletop', color: C.ivory },             // 0
    { name: 'Original painted table edge', color: look.trim },      // 1
    { name: 'Original charcoal feet', color: C.trimFoot },          // 2
    { name: 'Original navy table frame', color: C.frame },           // 3
    { name: 'Clear aqua specimen vessel', color: C.glass, alpha: 'blend' }, // 4
    { name: 'Original warm sand vessel', color: C.pot },             // 5
    { name: 'Original seed brown', color: C.seed },                  // 6
    { name: 'Original ivory roots', color: C.root },                 // 7
    { name: 'Original sprout stem green', color: C.stem },            // 8
    { name: 'Original sprout leaf green', color: C.leaf },            // 9
    { name: 'Korean observation plaque', texture: 0 },               // 10
  ];
  if (look.kind === 'pouches') materials.push({ name: 'Original kraft seed pouch', color: look.paper }); // 11
  return materials;
};

function buildTable(W, D) {
  const TOP = 0, EDGE = 1, FOOT = 2, FRAME = 3, TAG = 10;
  const edgeH = 0.065, edgeY = 0.28, edgeT = 0.015;
  // The ivory top sits just inside the original coloured deep edge.
  roundedBox(TOP, 0, 0.319, 0, W - 0.025, 0.012, D - 0.025, 0.004, { seg: 2, res: 0.2 });
  roundedBox(EDGE, 0, edgeY, D / 2 - edgeT / 2, W, edgeH, edgeT, 0.004, { seg: 2, res: 0.2 });
  roundedBox(EDGE, 0, edgeY, -D / 2 + edgeT / 2, W, edgeH, edgeT, 0.004, { seg: 2, res: 0.2 });
  roundedBox(EDGE, W / 2 - edgeT / 2, edgeY, 0, edgeT, edgeH, D, 0.004, { seg: 2, res: 0.2 });
  roundedBox(EDGE, -W / 2 + edgeT / 2, edgeY, 0, edgeT, edgeH, D, 0.004, { seg: 2, res: 0.2 });

  // Match the original four square posts (45 mm) and oversized low feet, without thinning either part.
  for (const x of [-0.495, 0.495]) for (const z of [-0.27, 0.27]) {
    roundedBox(FOOT, x, 0.0275, z, 0.085, 0.055, 0.085, 0.006, { seg: 1, res: 0.2 });
    roundedBox(FRAME, x, 0.145, z, 0.045, 0.21, 0.045, 0.004, { seg: 1, res: 0.2 });
  }

  // Small inset maker's plaque and discreet fastening heads on the customer-facing (+z) rim.
  decal(TAG, 0, edgeY, D / 2 + 0.001, 0.31, 0.039, '+z');
  for (const x of [-0.495, 0.495]) {
    cylinder(FRAME, x, edgeY, D / 2 + 0.002, 0.006, 0.003, { axis: 'z', seg: 8 });
  }
}

function lineInPlane(material, x1, y1, x2, y2, z, radius) {
  const x = (x1 + x2) / 2, y = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const part = cylinder(material, x, y, z, radius, Math.hypot(dx, dy), { seg: 7, res: 0.08 });
  transform(part, { rotZ: (Math.atan2(dx, dy) * 180) / Math.PI, about: [x, y, z] });
}

function makeSeedling(x, stage, H, z, matsByName) {
  const { SEED, ROOT, STEM, LEAF } = matsByName;
  // The three source samples retain their original order: a seed, a young shoot, then a tall shoot.
  const sy = 0.505;
  roundedBox(SEED, x, sy, z, 0.036, 0.024, 0.034, 0.010, { seg: 2, res: 0.025 });
  // Forked ivory roots remain visible through the original clear covers.
  lineInPlane(ROOT, x, 0.493, x - 0.047, 0.365, z, 0.0025);
  lineInPlane(ROOT, x, 0.493, x + 0.047, 0.365, z, 0.0025);
  lineInPlane(ROOT, x, 0.488, x + 0.006, 0.354, z, 0.0022);

  if (stage === 'seed') return;
  const top = stage === 'young' ? 0.6954 : H;
  const stemStart = 0.505;
  cylinder(STEM, x, (stemStart + top) / 2, z, 0.0055, top - stemStart, { seg: 8, res: 0.1 });
  const nodes = stage === 'young' ? [0.565, 0.635] : [0.565, 0.65, 0.735];
  const span = stage === 'young' ? 0.092 : 0.126;
  for (const [i, y] of nodes.entries()) {
    for (const side of [-1, 1]) {
      const cx = x + side * span * 0.28, cy = y + 0.006;
      const leaf = roundedBox(LEAF, cx, cy, z, span, 0.009, 0.013, 0.004, { seg: 2, res: 0.05 });
      transform(leaf, { rotZ: side * 25, about: [cx, cy, z] });
    }
    // Tiny collars at the leaf nodes add a believable stem junction without changing its silhouette.
    if (i < nodes.length - 1) cylinder(STEM, x, y + 0.013, z, 0.007, 0.006, { seg: 8, res: 0.1 });
  }
}

function buildTubes(kind, H) {
  const GLASS = 4, POT = 5, SEED = 6, ROOT = 7, STEM = 8, LEAF = 9;
  const coords = [-0.32, 0, 0.32];
  for (let i = 0; i < coords.length; i++) {
    const x = coords[i];
    // Source dimensions: the inner tan cylinder is 196 mm wide and 142 mm high; the clear outer vessel
    // is 220 mm wide and 260 mm high, standing from the worktop at y=.325.
    cylinder(POT, x, 0.404, 0, 0.098, 0.142, { seg: 18, res: 0.08 });
    cylinder(GLASS, x, 0.455, 0, 0.11, 0.26, { seg: 20, caps: false, res: 0.1 });
    // Fine graduation strokes on the near side of each vessel.
    for (const y of [0.365, 0.397, 0.429, 0.461]) {
      roundedBox(0, x + 0.071, y, 0.085, 0.023, 0.003, 0.002, 0.001, { seg: 1, res: 0.2 });
    }
    makeSeedling(x, ['seed', 'young', 'tall'][i], H, 0.058, { SEED, ROOT, STEM, LEAF });
  }
}

function buildPouches(H, paperMaterial) {
  const GLASS = 4, SEED = 6, ROOT = 7, STEM = 8, LEAF = 9;
  const PAPER = paperMaterial, coords = [-0.32, 0, 0.32];
  for (let i = 0; i < coords.length; i++) {
    const x = coords[i];
    // Original upright paper envelope, with its transparent outer sample sleeve and visible front (+z).
    roundedBox(PAPER, x, 0.465, -0.015, 0.22, 0.28, 0.06, 0.009, { seg: 2, res: 0.12 });
    roundedBox(PAPER, x, 0.591, -0.015, 0.22, 0.028, 0.061, 0.004, { seg: 1, res: 0.2 });
    // Clear case dimensions follow the source bounds: 240 x 320 x 120 mm.
    roundedBox(GLASS, x, 0.485, 0, 0.24, 0.32, 0.12, 0.006, { seg: 1, res: 0.2 });
    // A small folded side seam and three level ticks remain secondary to the root lesson.
    roundedBox(PAPER, x - 0.101, 0.466, 0.0165, 0.004, 0.245, 0.003, 0.001, { seg: 1, res: 0.2 });
    for (const y of [0.375, 0.405, 0.435]) {
      roundedBox(0, x + 0.087, y, 0.052, 0.022, 0.003, 0.002, 0.001, { seg: 1, res: 0.2 });
    }
    makeSeedling(x, ['seed', 'young', 'tall'][i], H, 0.055, { SEED, ROOT, STEM, LEAF });
  }
}

function buildLiddedTubes(H) {
  const GLASS = 4, POT = 5, SEED = 6, ROOT = 7, STEM = 8, LEAF = 9, LID = 3;
  const coords = [-0.32, 0, 0.32];
  for (let i = 0; i < coords.length; i++) {
    const x = coords[i];
    cylinder(POT, x, 0.404, 0, 0.098, 0.142, { seg: 18, res: 0.08 });
    cylinder(GLASS, x, 0.455, 0, 0.11, 0.26, { seg: 20, caps: false, res: 0.1 });
    // The dark blue source caps are open rings, built from eight rounded segments so each sprout passes
    // through its centre instead of being covered by a solid disc.
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, cx = x + Math.sin(a) * 0.086, cz = -Math.cos(a) * 0.086;
      const ring = roundedBox(LID, cx, 0.5875, cz, 0.070, 0.025, 0.034, 0.007, { seg: 2, res: 0.1 });
      transform(ring, { rotY: (k * 45), about: [cx, 0.5875, cz] });
    }
    for (const y of [0.365, 0.397, 0.429, 0.461]) {
      roundedBox(0, x + 0.071, y, 0.085, 0.023, 0.003, 0.002, 0.001, { seg: 1, res: 0.2 });
    }
    makeSeedling(x, ['seed', 'young', 'tall'][i], H, 0.058, { SEED, ROOT, STEM, LEAF });
  }
}

export default async function make(row) {
  const look = SOURCE[row.short];
  if (!look) throw new Error(`No source appearance recorded for ${row.short}`);
  const W = row.w, D = row.d, H = row.h;
  buildTable(W, D);
  // These tick marks share the original ivory top colour and remain inside each vessel's footprint.
  if (look.kind === 'tubes') buildTubes(look.kind, H);
  else if (look.kind === 'pouches') buildPouches(H, 11);
  else buildLiddedTubes(H);
  const plaque = await labelTexture([{ text: '씨앗 발아 관찰대', size: 27 }], {
    width: 420, height: 92, paper: '#fff2cf', border: '#79aaa0', radius: 12, out: [256, 64],
  });
  return { materials: mats(look), textures: [plaque], bake: { strength: 0.12 } };
}
