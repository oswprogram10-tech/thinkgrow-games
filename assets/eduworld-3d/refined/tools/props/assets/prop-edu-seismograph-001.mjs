// Refined seismograph: preserve the original portal frame, offset recording drum,
// front-facing seismic trace, pendulum, and compact four-legged table.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const MAT = { table: 0, teal: 1, steel: 2, dark: 3, ochre: 4, red: 5, paper: 6, badge: 7, gold: 8 };
const C = {
  table: [1.0, 0.939, 0.738, 1],          // original warm ivory tabletop
  drum: [0.905, 0.863, 0.761, 1],         // original ivory drum body
  teal: [0.165, 0.604, 0.624, 1],         // original turquoise enamel
  steel: [0.173, 0.212, 0.246, 1],        // original steel vertex colour darkened for its metallic source
  dark: [0.034, 0.070, 0.125, 1],         // original blue-black feet and table legs
  ochre: [0.831, 0.376, 0.138, 1],        // original orange crossbar / pendulum weight
  gold: [0.365, 0.244, 0.078, 1],         // original metallic gold suspension hardware, de-metallized
  paper: [0.680, 0.665, 0.571, 1],        // original chart face
  red: [0.799, 0.153, 0.117, 1],          // original seismic trace
  fastener: [0.58, 0.62, 0.64, 1],
};

const clamp01 = (v) => Math.max(-1, Math.min(1, v));
const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = vlen(a) || 1; return a.map((v) => v / n); };

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// Small low-poly tube between measured points; used for the suspension and the
// original continuous waveform so every segment stays connected to its neighbor.
function tubeBetween(material, a, b, radius, sides = 7) {
  const axis = norm(sub(b, a)), ref = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm(cross(axis, ref)), v = norm(cross(axis, u)), P = [], N = [], U = [], I = [];
  for (const center of [a, b]) for (let s = 0; s < sides; s++) {
    const angle = 2 * Math.PI * s / sides, radial = u.map((q, k) => q * Math.cos(angle) + v[k] * Math.sin(angle));
    P.push(...center.map((q, k) => q + radial[k] * radius)); N.push(...radial); U.push(s / sides, center === a ? 0 : 1);
  }
  for (let s = 0; s < sides; s++) {
    const j = (s + 1) % sides, q = [s, j, sides + j, sides + s];
    I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  // Flat end caps; the tiny overlap at joins makes a smooth uninterrupted line.
  const startCenter = P.length / 3; P.push(...a); N.push(...axis.map((q) => -q)); U.push(0.5, 0.5);
  const endCenter = P.length / 3; P.push(...b); N.push(...axis); U.push(0.5, 0.5);
  for (let s = 0; s < sides; s++) {
    const j = (s + 1) % sides;
    I.push(startCenter, j, s, endCenter, sides + s, sides + j);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

function sphere(material, cx, cy, cz, rx, ry, rz, sides = 14, rings = 9) {
  const P = [], N = [], U = [], I = [];
  for (let y = 0; y <= rings; y++) {
    const phi = Math.PI * y / rings;
    for (let x = 0; x <= sides; x++) {
      const theta = 2 * Math.PI * x / sides;
      const n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      P.push(cx + rx * n[0], cy + ry * n[1], cz + rz * n[2]);
      N.push(...norm([n[0] / rx, n[1] / ry, n[2] / rz])); U.push(x / sides, y / rings);
    }
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < sides; x++) {
    const a = y * (sides + 1) + x, b = a + sides + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

// Chart backing follows the drum's curved front, at the same measured bounds as
// the original narrow paper face. The red graph sits a few millimetres above it.
function curvedChart(material, cx, cy, cz, radius, x0, x1, y0, y1, columns = 12) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= columns; i++) {
    const x = x0 + (x1 - x0) * i / columns, dx = x - cx;
    const z = cz + Math.sqrt(Math.max(0.001, radius * radius - dx * dx)) + 0.003;
    const normal = norm([dx / radius, 0, (z - cz) / radius]);
    P.push(x, y0, z, x, y1, z); N.push(...normal, ...normal); U.push(i / columns, 0, i / columns, 1);
    if (i < columns) {
      const a = i * 2, b = a + 2;
      I.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

function rodAlongX(material, cx, cy, cz, length, thickness, depth, angleY = 0) {
  const p = roundedBox(material, cx, cy, cz, length, thickness, depth, Math.min(thickness, depth) * 0.42, { seg: 1, res: 1 });
  if (angleY) transform(p, { rotY: angleY, about: [cx, cy, cz] });
  return p;
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const tableTop = 0.485, tableUnderside = 0.397;
  const soft = { seg: 2, res: 0.22 }, detail = { seg: 1, res: 1 };

  // The tabletop and its turquoise edge band retain the original full footprint.
  roundedBox(MAT.table, 0, tableTop - 0.014, 0, W - 0.012, 0.028, D - 0.012, 0.012, soft);
  const bandH = tableTop - tableUnderside;
  for (const sx of [-1, 1]) roundedBox(MAT.teal, sx * (W / 2 - 0.016), tableUnderside + bandH / 2, 0,
    0.032, bandH, D, 0.008, detail);
  for (const sz of [-1, 1]) roundedBox(MAT.teal, 0, tableUnderside + bandH / 2, sz * (D / 2 - 0.016),
    W - 0.032, bandH, 0.032, 0.008, detail);

  // Four original dark-blue legs, with the broad little floor shoes still visible.
  const lx = W / 2 - 0.102, lz = D / 2 - 0.102, legW = 0.044, footH = 0.037;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(MAT.dark, sx * lx, (tableUnderside + footH) / 2, sz * lz,
      legW, tableUnderside - footH, legW, 0.008, detail);
    roundedBox(MAT.dark, sx * lx, footH / 2, sz * lz, 0.074, footH, 0.068, 0.012, detail);
  }

  // Offset portal uprights and orange bridge; dimensions follow the source's
  // measured post and crossbar envelope rather than stretching them to table width.
  const postZ = -0.265, postXs = [-0.583, 0.403], postW = 0.064;
  for (const x of postXs) {
    cylinder(MAT.teal, x, 0.544, postZ, 0.075, 0.118, { seg: 16, bevel: 0.009, res: 0.2 });
    roundedBox(MAT.steel, x, (0.598 + 1.716) / 2, postZ, postW, 1.716 - 0.598, postW, 0.009, detail);
    // Matching collars, retaining the square steel post section.
    roundedBox(MAT.steel, x, 1.66, postZ, postW + 0.014, 0.032, postW + 0.014, 0.009, detail);
    for (const sx of [-1, 1]) cylinder(MAT.fastener, x + sx * 0.045, 0.552, postZ,
      0.008, 0.004, { axis: 'y', seg: 8, res: 1 });
  }
  roundedBox(MAT.ochre, (postXs[0] + postXs[1]) / 2, H - 0.032, postZ,
    postXs[1] - postXs[0], 0.064, 0.064, 0.01, { seg: 2, res: 0.15 });
  for (const x of postXs) {
    cylinder(MAT.gold, x, H - 0.032, postZ + 0.034, 0.012, 0.004, { axis: 'z', seg: 8, res: 1 });
  }

  // Recording drum: the original warm ivory barrel, turquoise rims, and offset centre.
  const drumX = -0.138, drumY = 0.9855, drumZ = -0.037, drumR = 0.249, drumH = 0.869;
  cylinder(MAT.drum, drumX, drumY, drumZ, drumR, drumH, { seg: 28, bevel: 0.014, res: 0.18 });
  cylinder(MAT.teal, drumX, 0.566, drumZ, 0.273, 0.034, { seg: 28, bevel: 0.008, res: 0.1 });
  cylinder(MAT.teal, drumX, 1.403, drumZ, 0.273, 0.034, { seg: 28, bevel: 0.008, res: 0.1 });
  cylinder(MAT.table, drumX, 1.417, drumZ, 0.249, 0.008, { seg: 28, res: 0.1 });
  // Radial registration marks and the central drive cap on the original drum top.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, mid = 0.132;
    const p = rodAlongX(MAT.teal, drumX + Math.cos(a) * mid, 1.423, drumZ + Math.sin(a) * mid,
      0.174, 0.009, 0.009, -a * 180 / Math.PI);
  }
  cylinder(MAT.ochre, drumX, 1.439, drumZ, 0.027, 0.028, { seg: 12, bevel: 0.004, res: 0.1 });

  // Original front chart: the quiet pale strip and its distinctive red oscillation.
  curvedChart(MAT.paper, drumX, drumY, drumZ, drumR, -0.254, -0.021, 0.718, 1.274, 14);
  const steps = 46, lowY = 0.649, highY = 1.334, centerX = -0.0725, amplitude = 0.1795;
  const chartPoint = (t) => {
    const y = highY - (highY - lowY) * t;
    const x = centerX + amplitude * Math.sin(t * Math.PI * 2 * 5.5 + Math.PI / 2);
    const dx = clamp01((x - drumX) / drumR) * drumR;
    const z = drumZ + Math.sqrt(Math.max(0.001, drumR * drumR - dx * dx)) + 0.012;
    return [x, y, z];
  };
  for (let i = 0; i < steps; i++) tubeBetween(MAT.red, chartPoint(i / steps), chartPoint((i + 1) / steps), 0.0062, 6);

  // The suspended pendulum and its original short recording stylus/arm.
  const bobX = 0.180, bobZ = -0.2645, bobCY = 1.102, bobR = 0.111;
  tubeBetween(MAT.gold, [bobX, 1.708, bobZ], [bobX, bobCY + bobR * 0.96, bobZ], 0.012, 8);
  cylinder(MAT.dark, bobX, 1.684, bobZ, 0.019, 0.045, { seg: 10, bevel: 0.004, res: 0.1 });
  sphere(MAT.ochre, bobX, bobCY, bobZ, bobR, bobR, bobR, 16, 10);
  tubeBetween(MAT.steel, [0.078, 1.195, 0.206], [bobX, 1.195, bobZ - 0.108], 0.014, 8);
  cylinder(MAT.fastener, 0.078, 1.195, 0.206, 0.021, 0.012, { axis: 'z', seg: 10, res: 1 });

  // Small, functional finish details: apron fasteners and a Korean identification badge.
  for (const x of [-0.63, 0.63]) for (const y of [0.414, 0.455]) {
    cylinder(MAT.fastener, x, y, D / 2 + 0.002, 0.008, 0.004, { axis: 'z', seg: 8, res: 1 });
    box(MAT.dark, x, y, D / 2 + 0.0045, 0.008, 0.0015, 0.0015);
  }
  const badgeTexture = await labelTexture([{ text: '지진 기록계', size: 34, color: '#665644' }], {
    width: 320, height: 88, paper: '#f5ead0', border: '#d69b69', radius: 12, out: [256, 72],
  });
  decal(MAT.badge, 0.0, 0.433, D / 2 + 0.004, 0.29, 0.053, '+z');

  return {
    materials: [
      { name: 'Ivory and chart table', color: C.table },
      { name: 'Turquoise enamel', color: C.teal },
      { name: 'Darkened steel frame and stylus', color: C.steel },
      { name: 'Blue-black feet', color: C.dark },
      { name: 'Original warm ochre', color: C.ochre },
      { name: 'Seismic trace red', color: C.red },
      { name: 'Recording chart', color: C.paper },
      { name: 'Korean label', texture: 0 },
      { name: 'Suspension brass', color: C.gold },
    ],
    textures: [badgeTexture],
    bake: { strength: 0.12 },
  };
}
