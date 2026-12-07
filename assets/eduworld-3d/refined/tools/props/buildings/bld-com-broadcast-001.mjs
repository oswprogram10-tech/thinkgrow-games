// Neighbourhood broadcast station: preserve the original two-storey flat-roofed
// studio, rooftop dish, striped transmitter on its side hut, microphone and OB van.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const color = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 10 };

export default async function make(row) {
  const materials = [];
  const mat = (name, c, texture) => {
    materials.push({ name, ...(c ? { color: color(c) } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const IVORY = mat('Warm ivory render', null, 0);
  const BLUE = mat('Dusty blue studio render', P.navy, 0);
  const BRICK = mat('Sand running-bond brick', null, 1);
  const GLASS = mat('Opaque sky reflections and curtain edges', null, 2);
  const NAME = mat('Original Korean neighbourhood station name', null, 3);
  const ATLAS = mat('Opaque studio scenes and small signs', null, 4);
  const PAVING = mat('Fine concrete paving', null, 5);
  const TEAL = mat('Satin teal frames', P.teal);
  const CLAY = mat('Muted terracotta safety stripes', P.clay);
  const DARK = mat('Charcoal gaskets and rubber', P.charcoal);
  const STEEL = mat('Matte aluminium', P.steel);
  const BUTTER = mat('Warm lamps and microphone', P.butter);
  const BRASS = mat('Aerial crossarms and fittings', P.brass);
  const SAGE = mat('Sage planting and site edge', P.sage);
  const MINT = mat('Mint equipment cabinet', P.mint);
  const WOOD = mat('Natural sand bench slats', P.sand);
  const WHITE = mat('Chalk white trim', P.white);
  const BLUSH = mat('Mast warning beacon', P.blush);

  const label = (x, y, z, w, h, facing, crop) => {
    const part = decal(ATLAS, x, y, z, w, h, facing);
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = (crop[0] + part.uvs[i] * crop[2]) / 256;
      part.uvs[i + 1] = (crop[1] + part.uvs[i + 1] * crop[3]) / 256;
    }
    return part;
  };
  const beam = (m, a, b, width = 0.035) => {
    const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
    const part = box(m, 0, 0, 0, width, length, width);
    transform(part, { rotZ: -Math.acos(d[1] / length) * 180 / Math.PI });
    transform(part, { rotY: -Math.atan2(d[2], d[0]) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
    return part;
  };
  const pane = (x, y, z, w, h, facing = '+z', scene = false) => {
    const alongX = facing.endsWith('z'), sign = facing.startsWith('-') ? -1 : 1;
    const outward = off => alongX ? [x, y, z + sign * off] : [x + sign * off, y, z];
    const slab = (m, off, ww, hh, dd) => box(m, ...outward(off), alongX ? ww : dd, hh, alongX ? dd : ww);
    slab(DARK, 0.012, w + 0.10, h + 0.10, 0.045);
    slab(IVORY, 0.040, w + 0.07, h + 0.07, 0.07);
    if (scene) label(...outward(0.080), w - 0.07, h - 0.07, facing, [0, scene === 2 ? 128 : 0, 128, 128]);
    else decal(GLASS, ...outward(0.080), w - 0.07, h - 0.07, facing);
    slab(TEAL, 0.090, 0.034, h - 0.01, 0.025);
    box(IVORY, x + (alongX ? 0 : sign * 0.085), y - h / 2 - 0.075,
      z + (alongX ? sign * 0.085 : 0), alongX ? w + 0.18 : 0.22, 0.09, alongX ? 0.22 : w + 0.18);
  };

  // Original full-footprint island; all details stay inside it.
  box(SAGE, 0, 0.04, 0, row.w, 0.08, row.d);
  box(PAVING, 0, 0.095, 0, row.w - 0.14, 0.03, row.d - 0.14, { uv: 1.4 });
  for (const x of [-2.49, 2.49]) box(WHITE, x, 0.12, 0, 0.055, 0.035, 4.66);
  for (const z of [-2.34, 2.34]) box(WHITE, 0, 0.12, z, 5.02, 0.035, 0.055);

  // Two floors and the characteristic projecting white flat roof.
  box(DARK, -0.57, 0.20, -0.15, 3.45, 0.18, 3.22);
  box(BRICK, -0.57, 1.14, -0.15, 3.43, 1.72, 3.20, { uv: 1.45, res: 0.85 });
  box(IVORY, -0.57, 2.04, -0.15, 3.55, 0.12, 3.30);
  box(BLUE, -0.57, 2.79, -0.15, 3.43, 1.38, 3.20, { uv: 1.7, res: 0.85 });
  box(CLAY, -0.57, 2.12, -0.15, 3.59, 0.065, 3.34);
  roundedBox(IVORY, -0.57, 3.56, -0.15, 3.67, 0.16, 3.44, 0.045, soft);
  box(PAVING, -0.57, 3.65, -0.15, 3.30, 0.025, 3.07, { uv: 2 });
  // Low roof edge, not a new roof form.
  for (const x of [-2.32, 1.18]) box(WHITE, x, 3.70, -0.15, 0.065, 0.13, 3.28);
  box(WHITE, -0.57, 3.70, -1.76, 3.53, 0.13, 0.065);

  // Sign and glazed rooms: scenes are painted into opaque glass, never alpha.
  roundedBox(CLAY, -0.57, 2.43, 1.515, 3.38, 0.48, 0.115, 0.035, soft);
  decal(NAME, -0.57, 2.43, 1.576, 3.25, 0.37, '+z');
  for (const x of [-1.66, 0.45]) pane(x, 3.06, 1.45, 0.78, 0.68);
  pane(-1.55, 1.10, 1.45, 0.94, 1.12, '+z', true);
  pane(0.69, 1.10, 1.45, 0.61, 1.12, '+z', 2);
  // A small striped window awning makes the street-facing studio welcoming.
  for (let i = 0; i < 7; i++) {
    const x = -2.125 + (i + 0.5) * 1.15 / 7;
    const shade = box(i % 2 ? IVORY : TEAL, x, 1.86, 1.67, 1.15 / 7, 0.035, 0.44);
    transform(shade, { rotX: 14, about: [x, 1.86, 1.67] });
    box(i % 2 ? IVORY : TEAL, x, 1.765, 1.88, 1.15 / 7, 0.09, 0.035);
  }
  for (const x of [-2.06, -1.04]) beam(STEEL, [x, 1.62, 1.48], [x, 1.80, 1.86], 0.025);
  box(DARK, -1.55, 1.48, 1.548, 0.61, 0.20, 0.035);
  label(-1.55, 1.48, 1.568, 0.55, 0.15, '+z', [128, 32, 128, 32]);
  for (const z of [-0.94, 0.54]) {
    pane(-2.285, 2.93, z, 0.84, 0.82, '-x');
    pane(-2.285, 1.20, z, 0.86, 0.94, '-x', z > 0 ? true : 2);
  }
  for (const x of [-1.60, 0.35]) {
    pane(x, 2.95, -1.75, 0.90, 0.86, '-z');
    pane(x, 1.22, -1.75, 0.86, 0.90, '-z');
  }
  pane(1.145, 2.96, 0.38, 0.83, 0.80, '+x', 2);

  // The vestibule reaches the catalog entrance at (0, +2.45), facing +z.
  box(PAVING, 0, 0.145, 1.93, 1.44, 0.07, 1.04);
  box(IVORY, 0, 0.20, 2.03, 1.22, 0.08, 0.84);
  for (const x of [-0.55, 0.55]) {
    box(IVORY, x, 1.12, 1.96, 0.10, 1.80, 0.94);
    box(TEAL, x, 1.13, 2.428, 0.10, 1.84, 0.04);
  }
  box(TEAL, 0, 1.13, 2.407, 1.02, 1.84, 0.078);
  decal(GLASS, 0, 1.15, row.entrance.z - 0.001, 0.90, 1.68, '+z');
  box(TEAL, 0, 1.11, 2.444, 0.034, 1.76, 0.012);
  box(IVORY, 0, 0.48, 2.445, 0.98, 0.30, 0.01);
  for (const x of [-0.13, 0.13]) box(BRASS, x, 1.08, 2.444, 0.033, 0.30, 0.012);
  roundedBox(TEAL, 0, 2.12, 1.99, 1.42, 0.12, 0.92, 0.035, soft);
  box(IVORY, 0, 2.046, 1.99, 1.24, 0.025, 0.80);
  label(0.26, 1.62, 2.449, 0.34, 0.11, '+z', [128, 32, 128, 32]);
  // Door light, intercom and a blue Korean street-number plate.
  box(DARK, -0.66, 1.79, 2.24, 0.16, 0.27, 0.10);
  box(BUTTER, -0.66, 1.79, 2.30, 0.12, 0.19, 0.045);
  box(STEEL, 0.65, 1.22, 2.30, 0.12, 0.20, 0.06);
  box(DARK, 0.65, 1.27, 2.334, 0.065, 0.045, 0.008);
  label(0.83, 1.84, 1.475, 0.40, 0.22, '+z', [128, 0, 128, 32]);

  // Original side transmitter equipment hut and its alternating solid mast.
  box(DARK, 1.76, 0.20, -0.93, 1.20, 0.18, 1.38);
  box(IVORY, 1.76, 0.86, -0.93, 1.10, 1.24, 1.27, { uv: 1, res: 0.8 });
  roundedBox(BLUE, 1.76, 1.53, -0.93, 1.30, 0.14, 1.47, 0.03, soft);
  box(TEAL, 1.76, 0.77, -0.276, 0.60, 1.10, 0.055);
  for (let i = 0; i < 6; i++) box(DARK, 1.76, 0.46 + i * 0.12, -0.241, 0.42, 0.038, 0.018);
  box(BRASS, 1.98, 0.85, -0.231, 0.035, 0.15, 0.025);
  label(1.76, 1.29, -0.230, 0.61, 0.14, '+z', [128, 64, 128, 32]);
  const tx = 1.76, tz = -0.93, mastBottom = 1.60, mastTop = 5.66;
  const mastWidth = y => 0.50 - (y - mastBottom) / (mastTop - mastBottom) * 0.43;
  for (let i = 0; i < 7; i++) {
    const low = mastBottom + i * 0.58, high = low + 0.58;
    const part = box(i % 2 ? IVORY : CLAY, tx, (low + high) / 2, tz, 1, high - low, 1);
    for (let v = 0; v < part.positions.length; v += 3) {
      const w = mastWidth(part.positions[v + 1]);
      part.positions[v] = tx + (part.positions[v] - tx) * w;
      part.positions[v + 2] = tz + (part.positions[v + 2] - tz) * w;
    }
    const half = mastWidth(low) / 2;
    part.box = { min: [tx - half, low, tz - half], max: [tx + half, high, tz + half] };
  }
  cylinder(DARK, tx, 5.73, tz, 0.027, 0.20, { seg: 8, res: 1 });
  cylinder(BLUSH, tx, 5.81, tz, 0.060, 0.08, { seg: 8, res: 1 });
  for (const y of [5.20, 5.43]) {
    box(BRASS, tx, y, tz, 0.61, 0.045, 0.05);
    for (const x of [tx - 0.26, tx + 0.26]) box(IVORY, x, y, tz, 0.07, 0.095, 0.08);
  }
  // A short service ladder and cable conduit, visibly attached to the mast.
  for (const x of [tx - 0.12, tx + 0.12]) beam(STEEL, [x, 1.63, tz - 0.28], [x, 4.72, tz - 0.13], 0.027);
  for (let i = 0; i < 12; i++) {
    const y = 1.72 + i * 0.25;
    box(STEEL, tx, y, tz - 0.28 + (y - 1.63) / 3.09 * 0.15, 0.27, 0.025, 0.028);
  }
  for (const y of [1.96, 3.20, 4.45]) {
    const ladderZ = tz - 0.28 + (y - 1.63) / 3.09 * 0.15;
    for (const x of [tx - 0.12, tx + 0.12]) {
      beam(STEEL, [x, y, ladderZ], [tx + (x < tx ? -0.045 : 0.045), y, tz], 0.027);
    }
  }
  beam(DARK, [tx + 0.16, 1.61, tz + 0.12], [tx + 0.055, 4.94, tz + 0.055], 0.035);

  // Roof dish: shallow opaque paraboloid with a thick rim and three feed struts.
  cylinder(DARK, -0.86, 3.76, -0.26, 0.28, 0.20, { seg: 10, res: 1 });
  cylinder(BRASS, -0.86, 3.88, -0.26, 0.23, 0.065, { seg: 12, res: 1 });
  box(STEEL, -0.86, 4.03, -0.28, 0.13, 0.32, 0.16);
  beam(STEEL, [-0.86, 4.10, -0.28], [-0.86, 4.34, -0.27], 0.12);
  cylinder(STEEL, -0.86, 4.34, -0.27, 0.12, 0.18, { axis: 'z', seg: 10, res: 1 });
  const dish = (cx, cy, cz, radius, tilt = -15) => {
    const positions = [], normals = [], uvs = [], indices = [], seg = 20, rings = 3;
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= seg; s++) {
      const t = r / rings, a = s / seg * Math.PI * 2;
      const x = radius * t * Math.cos(a), y = radius * t * Math.sin(a), depth = 0.19 * t * t;
      positions.push(cx + x, cy + y, cz + depth);
      const n = [-0.38 * x / (radius * radius), -0.38 * y / (radius * radius), 1], l = Math.hypot(...n);
      normals.push(...n.map(v => v / l)); uvs.push(0.5 + x / (2 * radius), 0.5 - y / (2 * radius));
      if (r < rings && s < seg) {
        const k = r * (seg + 1) + s;
        indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
      }
    }
    const surface = { material: IVORY, positions, normals, uvs, indices, box: { min: [cx - radius, cy - radius, cz], max: [cx + radius, cy + radius, cz + 0.19] } };
    allParts().push(surface); transform(surface, { rotX: tilt, about: [cx, cy, cz] });
    const backing = cylinder(STEEL, cx, cy, cz - 0.034, radius * 0.97, 0.07, { axis: 'z', seg: 20, res: 1 });
    transform(backing, { rotX: tilt, about: [cx, cy, cz] });
    for (let s = 0; s < 20; s++) {
      const a = s / 20 * Math.PI * 2, b = (s + 1) / 20 * Math.PI * 2;
      const rim = beam(WHITE, [cx + radius * Math.cos(a), cy + radius * Math.sin(a), cz + 0.19],
        [cx + radius * Math.cos(b), cy + radius * Math.sin(b), cz + 0.19], 0.035);
      transform(rim, { rotX: tilt, about: [cx, cy, cz] });
    }
    for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
      const rod = beam(STEEL, [cx + radius * 0.82 * Math.cos(a), cy + radius * 0.82 * Math.sin(a), cz + 0.15], [cx, cy, cz + 0.52], 0.025);
      transform(rod, { rotX: tilt, about: [cx, cy, cz] });
    }
    const feed = cylinder(CLAY, cx, cy, cz + 0.53, 0.07, 0.15, { axis: 'z', seg: 8, res: 1 });
    transform(feed, { rotX: tilt, about: [cx, cy, cz] });
  };
  dish(-0.86, 4.34, -0.16, 0.68);

  // Rooftop water tank and paired ventilation cowls, below the hero dish.
  for (const x of [0.45, 0.92]) box(STEEL, x, 3.76, -1.04, 0.07, 0.20, 0.57);
  cylinder(MINT, 0.69, 4.01, -1.04, 0.34, 0.47, { seg: 12, res: 1 });
  for (const y of [3.84, 4.17]) cylinder(STEEL, 0.69, y, -1.04, 0.35, 0.035, { seg: 12, res: 1 });
  cylinder(IVORY, 0.69, 4.26, -1.04, 0.15, 0.055, { seg: 10, res: 1 });
  cylinder(TEAL, 1.04, 3.89, -1.04, 0.035, 0.20, { axis: 'x', seg: 8, res: 1 });
  cylinder(TEAL, 1.12, 3.74, -1.04, 0.035, 0.35, { seg: 8, res: 1 });
  cylinder(TEAL, 1.12, 3.59, -1.40, 0.035, 0.76, { axis: 'z', seg: 8, res: 1 });
  box(STEEL, 1.12, 3.61, -1.55, 0.11, 0.10, 0.05);
  for (const x of [-1.83, -1.40]) {
    cylinder(STEEL, x, 3.81, -1.26, 0.09, 0.29, { seg: 8, res: 1 });
    cylinder(IVORY, x, 3.97, -1.26, 0.15, 0.055, { seg: 10, res: 1 });
  }

  // Rear AC on brackets, drainpipes with collars, and utility cabinet.
  for (const x of [-1.80, -1.12]) {
    box(DARK, x, 0.87, -1.89, 0.065, 0.08, 0.30);
    box(DARK, x, 0.98, -1.79, 0.065, 0.28, 0.065);
  }
  roundedBox(IVORY, -1.46, 1.14, -1.92, 0.98, 0.57, 0.28, 0.035, soft);
  label(-1.46, 1.14, -2.065, 0.88, 0.49, '-z', [128, 128, 128, 128]);
  beam(IVORY, [-0.94, 1.24, -1.91], [-0.78, 1.24, -1.91], 0.05);
  beam(IVORY, [-0.78, 1.24, -1.91], [-0.78, 2.02, -1.79], 0.05);
  for (const x of [-2.20, 1.04]) {
    box(STEEL, x, 1.88, -1.82, 0.065, 3.48, 0.065);
    for (const y of [0.39, 1.77, 3.29]) box(DARK, x, y, -1.80, 0.11, 0.055, 0.10);
    box(STEEL, x, 0.17, -1.91, 0.065, 0.10, 0.22);
  }
  box(MINT, 0.35, 0.55, -1.87, 0.58, 0.84, 0.22);
  for (let i = 0; i < 4; i++) box(DARK, 0.35, 0.49 + i * 0.08, -1.986, 0.35, 0.018, 0.012);
  box(BRASS, 0.56, 0.68, -1.992, 0.027, 0.10, 0.014);

  // Original compact outside-broadcast van, with a miniature dish on its roof.
  const vx = 1.76, vz = 1.42;
  for (const z of [vz - 0.51, vz + 0.51]) for (const x of [vx - 0.49, vx + 0.49]) {
    cylinder(DARK, x, 0.28, z, 0.17, 0.095, { axis: 'x', seg: 10, res: 1 });
    cylinder(STEEL, x + (x < vx ? -0.05 : 0.05), 0.28, z, 0.085, 0.012, { axis: 'x', seg: 10, res: 1 });
  }
  roundedBox(IVORY, vx, 0.63, vz, 1.00, 0.68, 1.66, 0.07, soft);
  box(TEAL, vx, 0.52, vz + 0.838, 0.91, 0.13, 0.018);
  box(TEAL, vx + 0.505, 0.52, vz, 0.015, 0.13, 1.55);
  decal(GLASS, vx, 0.81, vz + 0.837, 0.85, 0.31, '+z');
  box(STEEL, vx, 0.81, vz + 0.842, 0.03, 0.33, 0.01);
  for (const sx of [-1, 1]) {
    decal(GLASS, vx + sx * 0.506, 0.80, vz + 0.48, 0.44, 0.28, sx > 0 ? '+x' : '-x');
    box(BRASS, vx + sx * 0.51, 0.59, vz + 0.37, 0.015, 0.025, 0.13);
    box(BUTTER, vx + sx * 0.34, 0.44, vz + 0.842, 0.16, 0.10, 0.02);
    label(vx + sx * 0.508, 0.76, vz - 0.30, 0.82, 0.20, sx > 0 ? '+x' : '-x', [128, 96, 128, 32]);
    box(STEEL, vx + sx * 0.55, 0.79, vz + 0.66, 0.12, 0.025, 0.035);
    box(TEAL, vx + sx * 0.61, 0.82, vz + 0.66, 0.07, 0.15, 0.12);
    beam(DARK, [vx + sx * 0.08, 0.66, vz + 0.846], [vx + sx * 0.29, 0.76, vz + 0.846], 0.012);
    box(CLAY, vx + sx * 0.37, 0.48, vz - 0.837, 0.10, 0.16, 0.018);
  }
  box(DARK, vx, 0.32, vz + 0.85, 0.87, 0.08, 0.06);
  box(WHITE, vx, 0.41, vz + 0.857, 0.27, 0.07, 0.015);
  for (const x of [vx - 0.32, vx + 0.32]) box(STEEL, x, 1.01, vz - 0.18, 0.04, 0.12, 0.72);
  box(STEEL, vx, 1.075, vz - 0.18, 0.70, 0.035, 0.62);
  cylinder(BRASS, vx, 1.16, vz - 0.17, 0.11, 0.16, { seg: 8, res: 1 });
  const miniDish = cylinder(IVORY, vx, 1.40, vz - 0.17, 0.25, 0.055, { axis: 'z', seg: 12, res: 1 });
  transform(miniDish, { rotX: -22, about: [vx, 1.40, vz - 0.17] });
  beam(STEEL, [vx - 0.18, 1.25, vz - 0.08], [vx, 1.42, vz + 0.13], 0.025);
  cylinder(CLAY, vx, 1.42, vz + 0.13, 0.045, 0.09, { axis: 'z', seg: 8, res: 1 });

  // Front microphone landmark, bench, plants and paired recycling bins.
  cylinder(PAVING, -2.02, 0.18, 1.96, 0.22, 0.14, { seg: 8, res: 1 });
  cylinder(BRASS, -2.02, 0.55, 1.96, 0.047, 0.64, { seg: 8, res: 1 });
  roundedBox(BUTTER, -2.02, 1.02, 1.96, 0.24, 0.36, 0.19, 0.055, soft);
  for (let i = 0; i < 4; i++) box(BRASS, -2.02, 0.94 + i * 0.055, 2.058, 0.17, 0.016, 0.008);
  box(BRASS, -2.02, 0.80, 1.96, 0.35, 0.045, 0.04);
  for (const x of [-2.18, -1.86]) box(BRASS, x, 0.90, 1.96, 0.032, 0.20, 0.04);
  for (const x of [-1.58, -0.94]) box(DARK, x, 0.29, 2.13, 0.055, 0.36, 0.32);
  for (let i = 0; i < 3; i++) box(WOOD, -1.26, 0.49, 2.00 + i * 0.115, 0.94, 0.06, 0.09);
  for (const x of [-1.63, -0.89]) box(DARK, x, 0.61, 1.985, 0.035, 0.38, 0.035);
  for (const y of [0.63, 0.77]) box(WOOD, -1.26, y, 1.985, 0.94, 0.10, 0.05);
  const plant = (x, z, pot = CLAY) => {
    cylinder(pot, x, 0.25, z, 0.16, 0.28, { seg: 8, res: 1 });
    cylinder(pot, x, 0.385, z, 0.18, 0.055, { seg: 8, res: 1 });
    cylinder(DARK, x, 0.41, z, 0.145, 0.018, { seg: 8, res: 1 });
    for (const [dx, dz, y] of [[-0.07, 0.02, 0.53], [0.07, 0.05, 0.56], [0, -0.04, 0.66]]) {
      const leaf = box(SAGE, x + dx, y, z + dz, 0.16, 0.28, 0.13);
      transform(leaf, { rotZ: dx * 200, rotY: 35, about: [x + dx, y, z + dz] });
    }
  };
  plant(-2.13, 1.32); plant(0.84, 1.94, MINT);
  for (const [x, m] of [[1.54, MINT], [1.99, TEAL]]) {
    roundedBox(m, x, 0.35, -2.02, 0.33, 0.48, 0.34, 0.035, soft);
    box(DARK, x, 0.60, -2.02, 0.37, 0.055, 0.38);
    box(WHITE, x, 0.41, -2.199, 0.14, 0.09, 0.008);
  }

  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="72">
    <rect width="512" height="72" rx="10" fill="${C.cream}"/>
    <rect x="3" y="3" width="506" height="66" rx="8" fill="none" stroke="${C.clay}" stroke-width="3"/>
    <text x="256" y="46" font-family="WenQuanYi Zen Hei" font-size="36" fill="${C.navy}" text-anchor="middle">방송국 &amp; 전파 송신탑</text></svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="glass" x2="0.3" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
    <rect width="128" height="256" fill="url(#glass)"/>
    <path d="M0 0H15V128H0zM114 0H128V128H114zM0 128H12V256H0zM116 128H128V256H116z" fill="${C.cream}"/>
    <path d="M22 17H106V67H22z" fill="${C.navy}"/><path d="M27 23H101V61H27z" fill="${C.teal}"/>
    <path d="M30 43L40 43 47 33 54 52 61 30 69 49 76 40 97 40" fill="none" stroke="${C.butter}" stroke-width="3"/>
    <path d="M14 91H116V104H14zM24 103H31V128H24zM99 103H106V128H99z" fill="${C.sand}"/>
    <rect x="38" y="84" width="53" height="7" rx="2" fill="${C.charcoal}"/>
    <path d="M80 88L73 67 60 69" fill="none" stroke="${C.steel}" stroke-width="4"/><rect x="52" y="58" width="12" height="24" rx="6" fill="${C.charcoal}"/>
    <path d="M78 106v22M57 117h42" stroke="${C.navy}" stroke-width="5"/><rect x="58" y="101" width="40" height="12" rx="6" fill="${C.clay}"/>
    <path d="M18 144H110V204H18z" fill="${C.navy}"/><path d="M23 149H105V198H23z" fill="${C.teal}"/>
    <path d="M25 178H102M29 157H58V170H29zM66 157H99V170H66z" stroke="${C.sky}" stroke-width="2" fill="${C.sky}"/>
    <path d="M27 187L39 176 51 184 63 174 76 190 91 179 103 188" stroke="${C.butter}" stroke-width="3" fill="none"/>
    <path d="M11 224H117V235H11zM20 235V256M107 235V256" fill="${C.sand}"/>
    <rect x="22" y="209" width="65" height="15" fill="${C.charcoal}"/>
    <path d="M27 214h53M31 219h9m5 0h9m5 0h9" stroke="${C.mint}" stroke-width="2"/>
    <path d="M8 0L102 128M8 130L103 256" stroke="${C.ivory}" opacity=".13" stroke-width="10"/>
    <rect x="128" width="128" height="32" fill="${C.navy}"/><text x="192" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${C.ivory}">24-7</text>
    <rect x="128" y="32" width="128" height="32" fill="${C.clay}"/><text x="192" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${C.ivory}">생방송</text>
    <rect x="128" y="64" width="128" height="32" fill="${C.cream}"/><text x="192" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${C.navy}">전파 송신</text>
    <rect x="128" y="96" width="128" height="32" fill="${C.ivory}"/><text x="192" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${C.teal}">동네 방송</text>
    <rect x="128" y="128" width="128" height="128" fill="${C.ivory}"/>
    <circle cx="174" cy="188" r="37" fill="${C.charcoal}"/><circle cx="174" cy="188" r="32" fill="${C.steel}"/>
    <path d="M174 188C144 156 192 147 174 188M174 188C215 170 214 218 174 188M174 188C167 231 133 201 174 188" fill="${C.navy}"/>
    <circle cx="174" cy="188" r="6" fill="${C.cream}"/>
    ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M220 ${163 + i * 10}h25" stroke="${C.warmGrey}" stroke-width="3"/>`).join('')}
    <path d="M140 240h103" stroke="${C.steel}" stroke-width="3"/>
  </svg>`;
  return {
    materials,
    textures: [await plasterTexture(P.ivory, { size: 128 }), await brickTexture(P.sand, { rows: 10, size: 256 }),
      await glassTexture({ tint: P.sky, size: 128 }), await drawing(sign, 512, 72), await drawing(atlas, 256, 256),
      await concreteTexture(P.cream, { joint: 0.6, size: 128 })],
    bake: { rays: 48, far: 0.8, strength: 0.45 },
  };
}
