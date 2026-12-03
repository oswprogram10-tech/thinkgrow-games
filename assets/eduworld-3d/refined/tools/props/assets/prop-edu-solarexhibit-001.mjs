// Solar-energy learning exhibit: the original slanted 2 x 3 collector, boxy dark
// floor frame, front-right controller and small three-blade wind display remain
// in their original places. The added finish details are kept compact and legible.
import { roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgba = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const MAT = {
  frame: 0,
  steel: 1,
  back: 2,
  panel: 3,
  grid: 4,
  gold: 5,
  red: 6,
  green: 7,
  ivory: 8,
  label: 9,
  dark: 10,
};

const CX = -0.29;
const CY = 0.635;
const CZ = -0.03;
const PANEL_ANGLE = 31.6;
const PANEL_RAD = PANEL_ANGLE * Math.PI / 180;

function tiltedBox(material, x, y, z, w, h, d, r = 0.004, options = {}) {
  const p = roundedBox(material, 0, 0, 0, w, h, d, r, options);
  transform(p, { rotX: PANEL_ANGLE, move: [x, y, z] });
  return p;
}

function pointOnPanel(x, y, z) {
  const c = Math.cos(PANEL_RAD), s = Math.sin(PANEL_RAD);
  return [CX + x, CY + y * c - z * s, CZ + y * s + z * c];
}

function panelBolt(x, z) {
  const p = pointOnPanel(x, 0.031, z);
  const bolt = cylinder(MAT.grid, 0, 0, 0, 0.007, 0.006, { seg: 8, res: 1 });
  transform(bolt, { rotX: PANEL_ANGLE, move: p });
}

function rodBetween(material, a, b, radius, segments = 8) {
  const v = b.map((n, i) => n - a[i]);
  const length = Math.hypot(...v);
  const direction = v.map((n) => n / length);
  const rotX = Math.asin(direction[2]) * 180 / Math.PI;
  const rotZ = Math.atan2(-direction[0], direction[1]) * 180 / Math.PI;
  const p = cylinder(material, 0, 0, 0, radius, length, { seg: segments, res: 1 });
  transform(p, { rotX, rotZ, move: a.map((n, i) => (n + b[i]) / 2) });
  return p;
}

function windBlade(cx, cy, tipX, tipY) {
  const dx = tipX - cx, dy = tipY - cy;
  const length = Math.hypot(dx, dy);
  const p = roundedBox(MAT.gold, 0, 0, 0, 0.024, length, 0.012, 0.005, { seg: 1, res: 1 });
  transform(p, {
    rotZ: Math.atan2(-dx, dy) * 180 / Math.PI,
    move: [(cx + tipX) / 2, (cy + tipY) / 2, 0.096],
  });
}

export default async function make({ w: W, d: D, h: H }) {
  // Material hues follow this model's own vertex colours: near-black navy steel,
  // deep blue cells, blue-grey supports, and the original amber/red/green controls.
  const materials = [
    { name: 'Original charcoal frame and case', color: rgba(7, 11, 15) },
    { name: 'Metal support, darkened for original metal finish', color: rgba(110, 119, 128) },
    { name: 'Blue-grey collector backing', color: rgba(73, 83, 92) },
    { name: 'Deep navy photovoltaic face', color: rgba(4, 9, 28) },
    { name: 'Cool silver cell dividers and fasteners', color: rgba(128, 139, 150) },
    { name: 'Original amber controls and rotor', color: rgba(220, 110, 3) },
    { name: 'Original red indicator', color: rgba(154, 6, 4) },
    { name: 'Original green indicators', color: rgba(8, 161, 23) },
    { name: 'Original cool ivory meter face', color: rgba(212, 215, 220) },
    { name: 'Korean instruction tag', texture: 0 },
    { name: 'Inset charcoal trim', color: rgba(5, 8, 13) },
  ];

  const textures = [await labelTexture(
    [{ text: '태양광 발전', size: 38 }, { text: '에너지 학습', size: 28, color: '#35546f' }],
    { paper: '#edf3f4', border: '#627d91', radius: 12, out: [256, 112] },
  )];

  const soft = { seg: 1, res: 1 };
  const frame = (x, y, z, w, ht, dep, radius = 0.008) =>
    roundedBox(MAT.frame, x, y, z, w, ht, dep, radius, soft);

  // Four broad contact pads and the thin rectangular perimeter rail (1.45 x 1.00).
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(MAT.dark, sx * 0.687, 0.02, sz * 0.462, 0.076, 0.04, 0.076, 0.012, soft);
  }
  const railY = 0.06, rail = 0.044;
  for (const sz of [-1, 1]) frame(0, railY, sz * 0.462, 1.418, rail, rail, 0.008);
  for (const sx of [-1, 1]) frame(sx * 0.687, railY, 0, rail, rail, 0.924, 0.008);
  // The original narrow inner rail remains aligned with the left/right support posts.
  frame(0.06, railY, 0, 0.044, rail, 0.924, 0.008);

  // Collector's four square-tube legs: lower front pair and taller rear pair.
  const postX = [-0.65, 0.06];
  for (const x of postX) {
    roundedBox(MAT.frame, x, 0.22, 0.36, 0.05, 0.32, 0.05, 0.009, soft);
    roundedBox(MAT.frame, x, 0.46, -0.42, 0.05, 0.80, 0.05, 0.009, soft);
    // Small, visible fixing collars at the panel ends.
    for (const y of [0.378, 0.846]) {
      roundedBox(MAT.steel, x, y, y > 0.6 ? -0.42 : 0.36, 0.064, 0.018, 0.064, 0.006, soft);
    }
  }

  // Sloped collector: an inset navy front on its blue-grey backing. Its exact 2-column,
  // 3-row division is retained; each thin front rail is slightly proud of the glass face.
  tiltedBox(MAT.back, CX, CY, CZ, 0.76, 0.018, 0.916, 0.008, soft);
  const panelFront = pointOnPanel(0, 0.016, 0);
  tiltedBox(MAT.panel, panelFront[0], panelFront[1], panelFront[2], 0.72, 0.008, 0.916, 0.003, soft);
  const gridY = 0.028, gridZ = 0.916 / 6;
  // These thin rails sit a few millimetres above the dark face to avoid coplanar shimmer.
  const centerLine = roundedBox(MAT.grid, 0, gridY, 0, 0.008, 0.009, 0.88, 0.003, soft);
  transform(centerLine, { rotX: PANEL_ANGLE, move: [CX, CY, CZ] });
  for (const z of [-gridZ, gridZ]) {
    const bar = roundedBox(MAT.grid, 0, gridY, z, 0.72, 0.009, 0.009, 0.003, soft);
    transform(bar, { rotX: PANEL_ANGLE, move: [CX, CY, CZ] });
  }
  for (const x of [-0.345, 0.345]) for (const z of [-0.438, 0.438]) panelBolt(x, z);

  // Front-right control cabinet preserves the original low rectangular silhouette.
  roundedBox(MAT.frame, 0.415, 0.24, 0.325, 0.51, 0.36, 0.25, 0.016, soft);
  roundedBox(MAT.dark, 0.415, 0.43, 0.325, 0.49, 0.02, 0.23, 0.009, soft);
  // Ivory analog meter and its green needle; the original warm/green button positions stay on the top.
  cylinder(MAT.ivory, 0.30, 0.457, 0.33, 0.075, 0.010, { seg: 20, res: 1 });
  const needle = roundedBox(MAT.green, 0, 0, 0, 0.008, 0.004, 0.052, 0.002, soft);
  transform(needle, { rotY: -28, move: [0.31, 0.466, 0.33] });
  cylinder(MAT.green, 0.31, 0.469, 0.33, 0.009, 0.005, { seg: 10, res: 1 });
  cylinder(MAT.gold, 0.44, 0.47, 0.275, 0.015, 0.03, { seg: 12, res: 1 });
  roundedBox(MAT.gold, 0.54, 0.468, 0.26, 0.08, 0.014, 0.076, 0.008, soft);
  for (let i = 0; i < 5; i++) {
    roundedBox(MAT.green, 0.42 + i * 0.045, 0.46, 0.355, 0.032, 0.010, 0.025, 0.004, soft);
  }
  roundedBox(MAT.red, 0.12, 0.39, 0.30, 0.086, 0.04, 0.024, 0.004, soft);

  // Small front label, four case screws, side cooling slots and a red lead with a connector.
  roundedBox(MAT.steel, 0.465, 0.285, 0.453, 0.28, 0.116, 0.008, 0.006, soft);
  roundedBox(MAT.dark, 0.465, 0.285, 0.458, 0.268, 0.104, 0.006, 0.004, soft);
  decal(MAT.label, 0.465, 0.285, 0.462, 0.26, 0.098, '+z');
  for (const x of [0.18, 0.65]) for (const y of [0.09, 0.39]) {
    const screw = cylinder(MAT.steel, 0, 0, 0, 0.006, 0.004, { axis: 'z', seg: 8, res: 1 });
    transform(screw, { move: [x, y, 0.453] });
  }
  for (let i = 0; i < 5; i++) {
    roundedBox(MAT.steel, 0.673, 0.15 + i * 0.022, 0.315, 0.006, 0.007, 0.12, 0.002, soft);
  }
  rodBetween(MAT.red, [0.19, 0.405, 0.455], [0.19, 0.285, 0.455], 0.006, 8);
  roundedBox(MAT.gold, 0.19, 0.414, 0.455, 0.026, 0.018, 0.018, 0.004, soft);

  // Rear turbine: the same slim blue-grey mast, horizontal dark motor, amber hub and
  // three radial blades (one upright and two swept down to the sides).
  cylinder(MAT.steel, 0.44, 0.47, 0.01, 0.045, 0.82, { seg: 16, res: 1 });
  cylinder(MAT.frame, 0.44, 0.88, 0, 0.041, 0.18, { axis: 'z', seg: 16, res: 1 });
  windBlade(0.44, 0.88, 0.44, 1.10);
  windBlade(0.44, 0.88, 0.23, 0.79);
  windBlade(0.44, 0.88, 0.65, 0.79);
  const hub = cylinder(MAT.gold, 0, 0, 0, 0.035, 0.038, { axis: 'z', seg: 16, res: 1 });
  transform(hub, { move: [0.44, 0.88, 0.098] });

  return { materials, textures, bake: { strength: 0.12 } };
}
