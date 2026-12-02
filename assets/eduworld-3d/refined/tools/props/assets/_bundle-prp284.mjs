import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';

const metalTint = (rgb, factor = 0.52) => [...rgb.map((v) => (v / 255) * factor), 1];
const v3 = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// A modestly faceted, solid swept round bar; the end caps are hidden inside the mounting shoes.
function tube(material, points, radius, sides = 10) {
  const P = [], N = [], U = [], I = [];
  const pts = points.filter((p, i) => !i || Math.hypot(...v3(p, points[i - 1])) > 1e-5);
  for (let i = 0; i < pts.length; i++) {
    const tangent = unit(v3(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
    const ref = Math.abs(tangent[0]) < 0.88 ? [1, 0, 0] : [0, 1, 0];
    const side = unit(cross(tangent, ref)), other = unit(cross(tangent, side));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2, n = add(mul(side, Math.cos(a)), mul(other, Math.sin(a)));
      const p = add(pts[i], mul(n, radius));
      P.push(...p); N.push(...n); U.push(j / sides, i / Math.max(1, pts.length - 1));
    }
  }
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + 1, c = b + sides + 1, d = a + sides + 1;
    I.push(a, b, c, a, c, d);
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
}

function range(a, b, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => a + (b - a) * (i / steps));
}

function badge(x, y, z, w, h, facing = '+z') {
  // Thin ivory badge with a printed Korean service label; all detail stays within the catalog envelope.
  const depth = 0.005;
  if (facing === '+z') {
    roundedBox(3, x, y, z - depth / 2, w, h, depth, 0.004, { seg: 1, res: 0.12 });
    decal(4, x, y, z + 0.0001, w * 0.91, h * 0.78, '+z');
  } else {
    roundedBox(3, x, y, z + depth / 2, w, h, depth, 0.004, { seg: 1, res: 0.12 });
    decal(4, x, y, z - 0.0001, w * 0.91, h * 0.78, '-z');
  }
}

function anchorPair(x, z, topY, spread, material = 2, boltSeg = 8, washerSeg = 8) {
  for (const dx of [-spread, spread]) {
    cylinder(material, x + dx, topY + 0.004, z, 0.010, 0.008, { axis: 'y', seg: boltSeg, bevel: 0.002, res: 0.02 });
    // A slight washer lip under each small hex-like cap.
    cylinder(material, x + dx, topY + 0.0015, z, 0.014, 0.003, { axis: 'y', seg: washerSeg, bevel: 0.001, res: 0.02 });
  }
}

function uPath(x, radius, legBottom, archY) {
  const pts = [];
  for (const y of range(legBottom, archY, 9)) pts.push([x, y, -radius]);
  for (const theta of range(Math.PI, 0, 28).slice(1)) pts.push([x, archY + radius * Math.sin(theta), radius * Math.cos(theta)]);
  for (const y of range(archY, legBottom, 9).slice(1)) pts.push([x, y, radius]);
  return pts;
}

async function makeThreeHoop(row) {
  const label = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect x="2" y="2" width="252" height="60" rx="12" fill="#fff7e8" stroke="#b49a68" stroke-width="4"/><text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#3d4b4d">자전거</text></svg>', 256, 64);
  const materials = [
    { name: 'teal powder-coated rack steel', color: metalTint([42, 154, 159], 0.60) },
    { name: 'deep navy mounting plates', color: metalTint([9, 18, 32]) },
    { name: 'satin steel fasteners', color: [...PALETTE.steel.map((v) => v / 255), 1] },
    { name: 'warm ivory safety badges', color: [...PALETTE.cream.map((v) => v / 255), 1] },
    { name: 'printed Korean ID', color: [1, 1, 1, 1], texture: 0 },
  ];
  const w = row.w, d = row.d, padW = 0.1936, padD = 0.1822;
  const centers = [-1, 0, 1].map((side) => side * (w - padW) / 2), zFoot = (d - padD) / 2;
  const tubeRadius = 0.0433, archRadius = 0.2733, legBottom = 0.0456;
  const archY = 1 - tubeRadius - archRadius;
  for (const x of centers) for (const z of [-zFoot, zFoot]) {
    roundedBox(1, x, legBottom / 2, z, padW, legBottom, padD, 0.018, { seg: 1, res: 0.08 });
    anchorPair(x, z, legBottom, Math.min(0.055, padW * 0.34), 2, 6, 7);
  }
  for (const x of centers) {
    tube(0, uPath(x, archRadius, legBottom, archY), tubeRadius, 12);
    // Welded foot collars and two discreet reflector bands per hoop.
    for (const z of [-archRadius, archRadius]) {
      cylinder(0, x, 0.118, z, 0.0475, 0.018, { axis: 'y', seg: 10, bevel: 0.003, res: 0.02 });
      cylinder(3, x, 0.295, z, 0.0455, 0.013, { axis: 'y', seg: 10, bevel: 0.002, res: 0.02 });
    }
  }
  // A tiny ID plate on the customer-facing shoe of the centre hoop.
  badge(0, 0.023, d / 2, Math.min(0.145, padW * 0.86), 0.027);
  return { materials, textures: [label], bake: { strength: 0.12 } };
}

async function makeWave(row) {
  const label = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect x="2" y="2" width="252" height="60" rx="12" fill="#fff7e8" stroke="#b49a68" stroke-width="4"/><text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#3d4b4d">주차  ·  01</text></svg>', 256, 64);
  const materials = [
    { name: 'leaf-green powder-coated rack steel', color: metalTint([55, 121, 80], 0.62) },
    { name: 'deep navy mounting plates', color: metalTint([9, 18, 32]) },
    { name: 'satin steel fasteners', color: [...PALETTE.steel.map((v) => v / 255), 1] },
    { name: 'warm ivory safety badges', color: [...PALETTE.cream.map((v) => v / 255), 1] },
    { name: 'printed Korean ID', color: [1, 1, 1, 1], texture: 0 },
  ];
  const xPad = 0.8, footDepth = row.d, footHeight = 0.124, xEnd = 0.774, tubeR = 0.043, ymin = 0.095, ymax = row.h - tubeR;
  for (const x of [-xPad, xPad]) {
    roundedBox(1, x, footHeight / 2, 0, 0.2, footHeight, footDepth, 0.024, { seg: 1, res: 0.12 });
    anchorPair(x, 0, footHeight, 0.055);
  }
  // Low, narrow tie-bar between the two broad end shoes.
  roundedBox(1, 0, 0.027, 0, 1.52, 0.054, 0.06, 0.012, { seg: 1, res: 0.2 });
  const pts = [];
  // Upright terminals feed into a continuous three-wave centre rail.
  pts.push([-xEnd, ymin, 0], [-xEnd, ymin + 0.11, 0], [-xEnd, ymin + 0.22, 0], [-xEnd, ymin + 0.33, 0], [-xEnd, ymax, 0]);
  for (const t of range(0, 1, 60).slice(1)) {
    const x = -xEnd + 2 * xEnd * t;
    const y = (ymin + ymax) / 2 + ((ymax - ymin) / 2) * Math.cos(6 * Math.PI * t);
    pts.push([x, y, 0]);
  }
  pts.push([xEnd, ymax, 0], [xEnd, ymax - 0.33, 0], [xEnd, ymax - 0.22, 0], [xEnd, ymax - 0.11, 0], [xEnd, ymin, 0]);
  tube(0, pts, tubeR, 12);
  // Short polished sleeves at each high point, like replaceable wear guards.
  for (const x of [-xEnd, -xEnd / 3, xEnd / 3, xEnd]) {
    const peak = (ymin + ymax) / 2 + ((ymax - ymin) / 2) * Math.cos(6 * Math.PI * ((x + xEnd) / (2 * xEnd)));
    cylinder(3, x, peak - 0.047, 0, 0.047, 0.012, { axis: 'x', seg: 10, bevel: 0.002, res: 0.02 });
  }
  badge(-xPad, 0.062, footDepth / 2, 0.145, 0.033);
  badge(xPad, 0.062, footDepth / 2, 0.145, 0.033);
  return { materials, textures: [label], bake: { strength: 0.12 } };
}

async function makeTriangle(row) {
  const label = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect x="2" y="2" width="252" height="60" rx="12" fill="#fff7e8" stroke="#b49a68" stroke-width="4"/><text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#3d4b4d">자전거  ·  01</text></svg>', 256, 64);
  const materials = [
    { name: 'burnt-orange coated rack steel', color: metalTint([212, 96, 35], 0.60) },
    { name: 'deep navy ground rails', color: metalTint([9, 18, 32]) },
    { name: 'satin steel fasteners', color: [...PALETTE.steel.map((v) => v / 255), 1] },
    { name: 'warm ivory safety badges', color: [...PALETTE.cream.map((v) => v / 255), 1] },
    { name: 'printed Korean ID', color: [1, 1, 1, 1], texture: 0 },
  ];
  const zRail = (row.d - 0.091) / 2;
  for (const z of [-zRail, zRail]) {
    roundedBox(1, 0, 0.04, z, row.w, 0.08, 0.091, 0.016, { seg: 1, res: 0.16 });
    for (const x of [-0.75, -0.25, 0.25, 0.75]) {
      cylinder(2, x, 0.083, z, 0.010, 0.006, { axis: 'y', seg: 8, bevel: 0.0015, res: 0.02 });
    }
  }
  const frames = [-0.7045, -0.5455, -0.0795, 0.0795, 0.5455, 0.7045];
  const topY = 0.715114, baseY = 0.07935, topZ = -0.205, baseZ = 0.3296;
  for (const x of frames) for (const startZ of [-baseZ, baseZ]) {
    const lineAt = (t) => [x, baseY + (topY - baseY) * t, startZ + (topZ - startZ) * t];
    tube(0, [lineAt(0), lineAt(1)], 0.0295, 12);
    // Tight metal weld sleeve and a tiny retroreflective ring, both seated on the diagonal bar.
    tube(2, [lineAt(0.84), lineAt(0.89)], 0.0305, 12);
    tube(3, [lineAt(0.30), lineAt(0.33)], 0.0305, 12);
  }
  // Three front-facing slot tags distinguish the wheel positions at a glance.
  for (const x of [-0.625, 0, 0.625]) badge(x, 0.04, row.d / 2, 0.12, 0.034);
  return { materials, textures: [label], bake: { strength: 0.12 } };
}

export default async function make(row) {
  if (row.short.endsWith('001')) return makeThreeHoop(row);
  if (row.short.endsWith('002')) return makeWave(row);
  if (row.short.endsWith('003')) return makeTriangle(row);
  throw new Error(`No prp284 bicycle rack model for ${row.short}`);
}
