// Three circulation-pump teaching displays. The table and blood-flow colours were
// read from each original's vertex colours; the short id retains the three layouts.
import { roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const C = {
  tabletop: [255, 239, 188],
  charcoal: [9, 18, 32],
  teal: [42, 154, 159],
  green: [55, 121, 80],
  blue: [23, 88, 161],
  red: [204, 39, 30],
  paleBlue: [23, 88, 161],
  rose: [208, 90, 104],
  display: [188, 208, 208],
  brown: [149, 80, 32],
  metal: [85, 104, 121],
};
const matColor = (name, color) => ({ name, color: [...color.map((v) => v / 255), 1] });
const opts = { seg: 2, res: 0.18 };
const small = { seg: 1, res: 0.3 };

function barBetween(material, a, b, radius, seg = 10) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), mid = a.map((v, i) => (v + b[i]) / 2);
  const part = cylinder(material, 0, 0, 0, radius, length, { axis: 'y', seg, bevel: Math.min(radius * 0.35, 0.003), res: 0.25 });
  transform(part, { rotZ: Math.atan2(dx, dy) * 180 / Math.PI, move: mid });
}

function table(variant, materials) {
  const top = materials.top, band = materials.band, dark = materials.dark;
  // Cream laminated slab and the original coloured edge band.
  roundedBox(top, 0, 0.319, 0, 0.976, 0.012, 0.626, 0.007, { seg: 2, res: 0.22 });
  roundedBox(band, 0, 0.2805, 0, 1.000, 0.065, 0.650, 0.012, { seg: 2, res: 0.22 });
  // Four original-thickness square legs, each with a broad, visible floor pad.
  for (const x of [-0.45, 0.45]) for (const z of [-0.275, 0.275]) {
    roundedBox(dark, x, 0.145, z, 0.035, 0.210, 0.035, 0.008, small);
    roundedBox(dark, x, 0.0275, z, 0.076, 0.055, 0.076, 0.009, small);
  }
  // Subtle, flush fasteners make the tabletop edge feel assembled without changing its profile.
  for (const x of [-0.438, 0.438]) for (const z of [-0.267, 0.267])
    cylinder(materials.metal, x, 0.322, z, 0.008, 0.006, { axis: 'y', seg: 8, bevel: 0.001, res: 0.2 });
  // A flush-looking Korean lesson sticker sits near the front edge of the tabletop.
  decal(materials.label, 0, 0.3252, 0.272, 0.235, 0.035, 'up');
}

function chamberPair(materials, { x = 0.112, lowerY, upperY, lowerH, upperH, z = 0.06, radius = 0.09, topTube = false, maxY }) {
  const sides = [
    { x: -x, primary: materials.blue, lower: materials.teal, dir: -1 },
    { x, primary: materials.red, lower: materials.rose, dir: 1 },
  ];
  for (const s of sides) {
    cylinder(s.lower, s.x, lowerY, z, radius * 0.92, lowerH, { axis: 'y', seg: 14, bevel: 0.025, res: 0.2 });
    // A short shoulder connector joins the two original chambers without a visible gap.
    cylinder(s.primary, s.x, (lowerY + lowerH / 2 + upperY - upperH / 2) / 2,
      z, radius * 0.56, 0.044, { axis: 'y', seg: 12, bevel: 0.006, res: 0.2 });
    cylinder(s.primary, s.x, upperY, z, radius, upperH, { axis: 'y', seg: 14, bevel: 0.035, res: 0.2 });
    // Collar rings echo the molded seams on the vessel necks.
    cylinder(s.lower, s.x, lowerY + lowerH * 0.36, z, radius * 0.94, 0.012, { axis: 'y', seg: 14, bevel: 0.002, res: 0.2 });
    if (topTube) {
      const stemBase = upperY + upperH * 0.42;
      const stemTop = maxY - 0.045;
      cylinder(s.primary, s.x, (stemBase + stemTop) / 2, z, 0.022, stemTop - stemBase, { axis: 'y', seg: 10, bevel: 0.004, res: 0.2 });
      const outside = s.x + s.dir * 0.055;
      barBetween(s.primary, [s.x, maxY - 0.058, z], [outside, maxY - 0.058, z], 0.020, 10);
      cylinder(s.primary, outside, maxY - 0.021, z, 0.020, 0.042, { axis: 'y', seg: 10, bevel: 0.004, res: 0.2 });
      // Small capped outlet, within the original's highest point.
      cylinder(s.primary, outside, maxY - 0.005, z, 0.024, 0.010, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
    }
  }
  return sides;
}

function arrows(materials) {
  const blue = materials.blue;
  cylinder(blue, -0.414, 0.656, 0.192, 0.012, 0.19, { axis: 'y', seg: 8, bevel: 0.002, res: 0.2 });
  barBetween(blue, [-0.443, 0.713, 0.192], [-0.414, 0.764, 0.192], 0.010, 8);
  barBetween(blue, [-0.385, 0.713, 0.192], [-0.414, 0.764, 0.192], 0.010, 8);
}

function layout001(materials, row) {
  table(0, materials);
  // The original small black rear mounting post remains behind the paired chambers.
  roundedBox(materials.dark, 0, 0.565, -0.020, 0.100, 0.480, 0.060, 0.008, small);
  chamberPair(materials, { lowerY: 0.570, upperY: 0.800, lowerH: 0.250, upperH: 0.190, z: 0.066, radius: 0.092, topTube: true, maxY: row.h });
  arrows(materials);
  // A few inlet/return couplers at the chamber joins, kept in the source blue/red.
  for (const x of [-0.112, 0.112]) {
    cylinder(x < 0 ? materials.blue : materials.red, x, 0.700, 0.066, 0.031, 0.024, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
  }
}

function layout002(materials, row) {
  table(1, materials);
  // Wide, thin pale teaching board is the defining silhouette of this variant.
  roundedBox(materials.display, 0, 0.695, -0.1395, 0.850, 0.700, 0.045, 0.010, { seg: 2, res: 0.2 });
  // Original paired feet at the bottom of the panel and a warm central heart/pump silhouette.
  for (const x of [-0.272, 0.272]) {
    roundedBox(materials.band, x, 0.365, 0.005, 0.138, 0.080, 0.125, 0.018, small);
    roundedBox(materials.band, x, 0.405, -0.025, 0.124, 0.055, 0.110, 0.018, small);
  }
  // The softly rounded central anatomical-heart cue stays within the source's lower silhouette.
  roundedBox(materials.brown, 0, 0.441, -0.034, 0.360, 0.096, 0.085, 0.042, { seg: 2, res: 0.12 });
  roundedBox(materials.brown, -0.052, 0.476, -0.034, 0.105, 0.056, 0.082, 0.027, { seg: 2, res: 0.12 });
  roundedBox(materials.brown, 0.052, 0.476, -0.034, 0.105, 0.056, 0.082, 0.027, { seg: 2, res: 0.12 });
  // Half blue/half red rounded tubing frame follows the original color on its own side.
  const fx = 0.302, fz = 0.050, bottom = 0.414, top = 0.908;
  cylinder(materials.blue, -fx, (bottom + top) / 2, fz, 0.015, top - bottom, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
  cylinder(materials.red, fx, (bottom + top) / 2, fz, 0.015, top - bottom, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
  barBetween(materials.blue, [-fx, top, fz], [0, top, fz], 0.015, 10);
  barBetween(materials.red, [0, top, fz], [fx, top, fz], 0.015, 10);
  barBetween(materials.blue, [-fx, bottom, fz], [0, bottom, fz], 0.013, 10);
  barBetween(materials.red, [0, bottom, fz], [fx, bottom, fz], 0.013, 10);
  // The printed learning title sits high on the pale panel where the mechanisms don't obscure it.
  decal(materials.label, 0, 0.976, -0.1165, 0.310, 0.070, '+z');
  chamberPair(materials, { x: 0.100, lowerY: 0.632, upperY: 0.827, lowerH: 0.178, upperH: 0.242, z: 0.018, radius: 0.076, topTube: false });
  // Short visible necks, top caps and mounting collars retain the original pump profile.
  for (const [x, col] of [[-0.10, materials.blue], [0.10, materials.red]]) {
    cylinder(col, x, 0.946, 0.018, 0.018, 0.048, { axis: 'y', seg: 10, bevel: 0.004, res: 0.2 });
    cylinder(col, x, 0.923, 0.018, 0.025, 0.012, { axis: 'y', seg: 10, bevel: 0.002, res: 0.2 });
  }
}

function layout003(materials) {
  table(2, materials);
  roundedBox(materials.dark, 0, 0.425, -0.110, 0.120, 0.200, 0.070, 0.009, small);
  // Rear slate-coloured transverse brace and its two short risers (same part colour as the source).
  roundedBox(materials.metal, 0, 0.615, 0.100, 0.604, 0.028, 0.024, 0.008, small);
  for (const x of [-0.292, 0.292])
    roundedBox(materials.metal, x, 0.560, 0.100, 0.028, 0.082, 0.024, 0.007, small);
  chamberPair(materials, { x: 0.105, lowerY: 0.500, upperY: 0.714, lowerH: 0.190, upperH: 0.180, z: 0.108, radius: 0.083, topTube: false });
  // Bent discharge necks rise from the rounded bulbs, stopping exactly at the source height.
  for (const s of [{ x: -0.105, col: materials.blue }, { x: 0.105, col: materials.red }]) {
    const outside = s.x + Math.sign(s.x) * 0.060;
    cylinder(s.col, s.x, 0.812, 0.108, 0.017, 0.024, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
    barBetween(s.col, [s.x, 0.809, 0.108], [outside, 0.809, 0.108], 0.015, 8);
    cylinder(s.col, outside, 0.8147, 0.108, 0.016, 0.020, { axis: 'y', seg: 8, bevel: 0.003, res: 0.2 });
  }
  // Side reservoirs and their T-shaped pressure handles, placed like the two original side stations.
  for (const s of [
    { x: -0.318, col: materials.blue, toward: -1 },
    { x: 0.318, col: materials.red, toward: 1 },
  ]) {
    cylinder(s.col, s.x, 0.414, 0.105, 0.038, 0.178, { axis: 'y', seg: 12, bevel: 0.012, res: 0.2 });
    cylinder(s.col, s.x, 0.543, 0.105, 0.014, 0.104, { axis: 'y', seg: 8, bevel: 0.003, res: 0.2 });
    barBetween(s.col, [s.x - 0.047, 0.595, 0.105], [s.x + 0.047, 0.595, 0.105], 0.014, 8);
    cylinder(s.col, s.x, 0.604, 0.105, 0.018, 0.018, { axis: 'y', seg: 8, bevel: 0.003, res: 0.2 });
    // Distinct coloured return pipes visibly connect both side reservoirs to the lower chambers.
    const chamberX = s.x < 0 ? -0.105 : 0.105;
    barBetween(s.col, [s.x - s.toward * 0.008, 0.365, 0.185], [chamberX, 0.445, 0.185], 0.014, 8);
    barBetween(s.col, [chamberX, 0.445, 0.185], [chamberX * 0.72, 0.505, 0.185], 0.014, 8);
  }
  // Small inlet collars, matching the original's two-part vessel construction.
  for (const [x, col] of [[-0.105, materials.blue], [0.105, materials.red]])
    cylinder(col, x, 0.612, 0.108, 0.029, 0.020, { axis: 'y', seg: 10, bevel: 0.003, res: 0.2 });
}

export default async function make(row) {
  const variant = row.short.endsWith('-001') ? 1 : row.short.endsWith('-002') ? 2 : 3;
  const bandColor = variant === 1 ? C.teal : variant === 2 ? C.green : C.blue;
  const materials = [
    matColor('Ivory cream tabletop', C.tabletop),
    matColor('Original coloured table edge', bandColor),
    matColor('Original dark metal frame', C.charcoal),
    matColor('Original blue blood-flow parts', C.paleBlue),
    matColor('Original red blood-flow parts', C.red),
    matColor('Original teal vessel chambers', C.teal),
    matColor('Original rose vessel chambers', C.rose),
    matColor('Original pale display panel', C.display),
    matColor('Original warm model/support', C.brown),
    matColor('Original blue-grey brace and fasteners', C.metal),
    { name: 'Printed Korean lesson tag', texture: 0 },
  ];
  const m = { top: 0, band: 1, dark: 2, blue: 3, red: 4, teal: 5, rose: 6, display: 7, brown: 8, metal: 9, label: 10 };
  if (variant === 1) layout001(m, row);
  else if (variant === 2) layout002(m, row);
  else layout003(m);
  const tag = await labelTexture([{ text: '혈액 순환', size: 40, color: '#28577a' }], {
    width: 320, height: 112, paper: '#fff3cc', border: '#43879b', radius: 12, out: [256, 90],
  });
  return { materials, textures: [tag], bake: { strength: 0.12 } };
}
