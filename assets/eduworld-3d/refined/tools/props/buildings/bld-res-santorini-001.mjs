// Santorini-inspired Korean villa: retain the stepped white cubes, rooftop rotunda,
// blue dome and cross, and the little terrace pool from the source building.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, paintTexture, concreteTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const M = { plaster: 0, ivory: 1, blue: 2, stone: 3, glass: 4, art: 5, wood: 6,
  dark: 7, leaf: 8, pot: 9, metal: 10, brass: 11, pool: 12, dome: 13 };
const linear = (v) => v <= 10.31475 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const color = (c) => [...c.map(linear), 1];
const rgb = (c) => `rgb(${c.join(',')})`;
// Deepen the shared sky blue to the source villa's clear Aegean blue.
const aegeanBlue = P.sky.map((v, i) => Math.round(v * [0.28, 0.52, 0.96][i]));

function atlas(x, y, z, w, h, face, rect) {
  const p = decal(M.art, x, y, z, w, h, face);
  const [u, v, a, b] = rect;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * b) / 256 : (u + value * a) / 512);
  return p;
}

function taperedCylinder(mat, x, y, z, radius, length, topRatio, seg = 8) {
  const p = cylinder(mat, x, y, z, radius, length, { seg, res: 10 });
  const slope = radius * (topRatio - 1) / length;
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - (y - length / 2)) / length;
    const scale = 1 + t * (topRatio - 1);
    p.positions[i] = x + (p.positions[i] - x) * scale;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * scale;
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      const n = Math.sqrt(1 + slope * slope);
      p.normals[i] /= n; p.normals[i + 1] = -slope / n; p.normals[i + 2] /= n;
    }
  }
  transform(p, {});
  return p;
}

function blueDome(x, baseY, z, radius, rise) {
  const p = cylinder(M.dome, x, baseY + rise / 2, z, radius, rise,
    { seg: 24, caps: false, res: rise / 8 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const latitude = Math.max(0, Math.min(1, (p.positions[i + 1] - baseY) / rise)) * Math.PI / 2;
    const dx = (p.positions[i] - x) / radius;
    const dz = (p.positions[i + 2] - z) / radius;
    const radial = Math.cos(latitude), vertical = Math.sin(latitude);
    p.positions[i] = x + radius * radial * dx;
    p.positions[i + 1] = baseY + rise * vertical;
    p.positions[i + 2] = z + radius * radial * dz;
    const nx = radial * dx / radius, ny = vertical / rise, nz = radial * dz / radius;
    const length = Math.hypot(nx, ny, nz);
    p.normals[i] = nx / length;
    p.normals[i + 1] = ny / length;
    p.normals[i + 2] = nz / length;
  }
  transform(p, {});
}

function windowUnit(x, y, z, w, h, face, { shutters = true, pane = 'room' } = {}) {
  const front = face === '+z' || face === '-z' || face === 'front';
  const side = face === '+x' || face === '-x';
  const sign = face === '-z' || face === '-x' ? -1 : 1;
  const outside = 0.035;
  if (front) {
    box(M.dark, x, y, z, w + 0.14, h + 0.14, 0.07);
    if (pane === 'room') atlas(x, y, z + sign * 0.039, w - 0.09, h - 0.09, face, [0, 128, 128, 128]);
    else decal(M.glass, x, y, z + sign * 0.039, w - 0.09, h - 0.09, face);
    for (const sx of [-1, 1]) box(M.ivory, x + sx * (w / 2 + 0.035), y, z + sign * outside, 0.065, h + 0.14, 0.065);
    for (const sy of [-1, 1]) box(M.ivory, x, y + sy * (h / 2 + 0.035), z + sign * outside, w + 0.14, 0.065, 0.065);
    box(M.ivory, x, y, z + sign * 0.078, 0.035, h - 0.02, 0.035);
    box(M.ivory, x, y + 0.02, z + sign * 0.081, w - 0.02, 0.035, 0.035);
    box(M.stone, x, y - h / 2 - 0.105, z + sign * 0.055, w + 0.27, 0.12, 0.22);
    if (shutters) for (const sx of [-1, 1]) {
      const xx = x + sx * (w / 2 + 0.15);
      box(M.blue, xx, y, z + sign * 0.025, 0.19, h + 0.06, 0.06);
      for (const off of [-0.28, 0, 0.28]) box(M.ivory, xx, y + off * h, z + sign * 0.062, 0.165, 0.025, 0.018);
    }
    return;
  }
  if (!side) return;
  box(M.dark, x, y, z, 0.07, h + 0.14, w + 0.14);
  if (pane === 'room') atlas(x + sign * 0.039, y, z, w - 0.09, h - 0.09, face, [0, 128, 128, 128]);
  else decal(M.glass, x + sign * 0.039, y, z, w - 0.09, h - 0.09, face);
  for (const sz of [-1, 1]) box(M.ivory, x + sign * outside, y, z + sz * (w / 2 + 0.035), 0.065, h + 0.14, 0.065);
  for (const sy of [-1, 1]) box(M.ivory, x + sign * outside, y + sy * (h / 2 + 0.035), z, 0.065, 0.065, w + 0.14);
  box(M.ivory, x + sign * 0.055, y, z, 0.025, h - 0.02, 0.025);
  box(M.ivory, x + sign * 0.055, y + 0.02, z, 0.025, 0.025, w - 0.02);
  // Keep the projecting sill within the catalog footprint at the ground-floor corners.
  box(M.stone, x + sign * 0.025, y - h / 2 - 0.105, z, 0.10, 0.12, w + 0.27);
  if (shutters) for (const sz of [-1, 1]) {
    const zz = z + sz * (w / 2 + 0.15);
    box(M.blue, x + sign * 0.025, y, zz, 0.06, h + 0.06, 0.19);
    for (const off of [-0.28, 0, 0.28]) box(M.ivory, x + sign * 0.062, y + off * h, zz, 0.018, 0.025, 0.165);
  }
}

function plant(x, z, h = 0.82, spread = 0.22) {
  taperedCylinder(M.pot, x, 0.41, z, 0.18, 0.30, 1.12, 8);
  cylinder(M.dark, x, 0.565, z, 0.19, 0.025, { seg: 8, res: 10 });
  cylinder(M.wood, x, 0.72, z, 0.025, 0.31, { seg: 6, res: 10 });
  taperedCylinder(M.leaf, x, 0.68 + h * 0.38, z, spread, h * 0.72, 0.12, 8);
  taperedCylinder(M.leaf, x, 0.91 + h * 0.43, z, 0.16, h * 0.48, 0.08, 8);
}

function parasol(x, z) {
  cylinder(M.metal, x, 0.98, z, 0.035, 1.23, { seg: 8, res: 10 });
  taperedCylinder(M.blue, x, 1.65, z, 0.50, 0.25, 0.10, 10);
  cylinder(M.ivory, x, 1.79, z, 0.07, 0.05, { seg: 8, res: 10 });
  cylinder(M.pot, x, 0.33, z, 0.12, 0.14, { seg: 8, res: 10 });
}

function makeAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="4" y="4" width="504" height="104" rx="14" fill="${c.navy}" stroke="${c.ivory}" stroke-width="7"/>
    <path d="M18 82 Q38 53 58 82 T98 82 M414 82 Q434 53 454 82 T494 82" fill="none" stroke="${c.sky}" stroke-width="7"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.ivory}">
      <text x="256" y="49" font-size="39">산토리니 빌라</text>
      <text x="256" y="88" font-size="26">지중해풍 화이트 큐브</text>
    </g>
    <g transform="translate(0 128)">
      <rect width="128" height="128" fill="${c.sky}"/>
      <rect x="12" y="12" width="104" height="104" fill="${c.butter}"/>
      <rect x="22" y="42" width="84" height="49" rx="7" fill="${c.peach}"/>
      <rect x="28" y="34" width="72" height="16" rx="7" fill="${c.clay}"/>
      <path d="M17 14H34V110H17ZM94 14H111V110H94Z" fill="${c.ivory}"/>
      <path d="M23 26H32M96 26H105" stroke="${c.brass}" stroke-width="4"/>
      <rect x="17" y="92" width="94" height="18" rx="7" fill="${c.navy}"/>
      <rect x="39" y="51" width="17" height="29" fill="${c.sky}"/>
      <rect x="66" y="51" width="17" height="29" fill="${c.sky}"/>
      <circle cx="95" cy="80" r="7" fill="${c.sage}"/>
    </g>
    <g transform="translate(136 128)">
      <rect width="120" height="64" rx="8" fill="${c.ivory}" stroke="${c.brass}" stroke-width="5"/>
      <text x="60" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="${c.navy}">12-8</text>
    </g>
    <g transform="translate(264 128)">
      <rect width="150" height="64" rx="8" fill="${c.sky}" stroke="${c.ivory}" stroke-width="5"/>
      <text x="75" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${c.navy}">환영합니다</text>
    </g>
    <g transform="translate(136 200)">
      <rect width="120" height="48" rx="6" fill="${c.clay}"/>
      <text x="60" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${c.ivory}">가족의 집</text>
    </g>
    <g transform="translate(424 128)">
      <rect width="80" height="100" rx="8" fill="${c.sky}"/>
      <path d="M40 12L62 48H18Z" fill="none" stroke="${c.white}" stroke-width="8"/>
      <text x="40" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${c.navy}">분리수거</text>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  // Courtyard plinth: exact catalog footprint and y=0, with a pale tiled top.
  roundedBox(M.stone, 0, 0.105, 0, row.w, 0.21, row.d, 0.035, { seg: 1, res: 10, uv: 1.4 });
  box(M.ivory, 0, 0.235, 0, row.w - 0.14, 0.05, row.d - 0.14, { uv: 1.4 });

  // Original stepped massing: a broad lower cube and a smaller upper white cube.
  box(M.plaster, -0.53, 1.30, 0.17, 3.75, 2.10, 3.45, { uv: 1.5, res: 1.0 });
  box(M.blue, -0.53, 2.42, 0.17, 3.87, 0.14, 3.57, { uv: 1.2 });
  box(M.plaster, -0.53, 3.49, -0.08, 2.86, 2.04, 2.78, { uv: 1.4, res: 0.9 });
  box(M.blue, -0.53, 4.55, -0.08, 2.98, 0.12, 2.90, { uv: 1.1 });

  // White rotunda and a continuous rounded blue dome, rather than stacked flat drums.
  cylinder(M.plaster, -0.53, 4.84, -0.08, 0.72, 0.46, { seg: 24, res: 10 });
  cylinder(M.blue, -0.53, 5.075, -0.08, 0.755, 0.07, { seg: 24, res: 10 });
  blueDome(-0.53, 5.10, -0.08, 0.75, 0.54);
  cylinder(M.brass, -0.53, 5.73, -0.08, 0.035, 0.22, { seg: 8, res: 10 });
  box(M.brass, -0.53, 5.72, -0.08, 0.31, 0.05, 0.055);

  // Small rooftop cistern and vent: restrained in scale so the dome remains the focal point.
  box(M.ivory, 0.48, 4.825, -0.91, 0.43, 0.43, 0.42);
  box(M.blue, 0.48, 5.07, -0.91, 0.49, 0.06, 0.48);
  cylinder(M.metal, 0.48, 5.13, -0.91, 0.045, 0.07, { seg: 8, res: 10 });
  cylinder(M.metal, 0.69, 4.78, 0.67, 0.075, 0.34, { seg: 8, res: 10 });
  cylinder(M.blue, 0.69, 4.96, 0.67, 0.11, 0.045, { seg: 8, res: 10 });

  // Front room windows with opaque furnished panes, pale stone sills, divided frames and shutters.
  windowUnit(-1.57, 1.29, 1.925, 0.70, 0.78, '+z', { shutters: true });
  windowUnit(0.94, 1.27, 1.925, 0.47, 0.72, '+z', { shutters: false, pane: 'glass' });
  windowUnit(-1.35, 3.23, 1.325, 0.63, 0.75, '+z', { shutters: true });
  windowUnit(0.29, 3.23, 1.325, 0.63, 0.75, '+z', { shutters: true, pane: 'glass' });
  // Side and rear openings make the house read as a real villa from either viewer angle.
  windowUnit(-2.405, 1.31, -0.72, 0.82, 0.73, '-x', { shutters: false, pane: 'glass' });
  windowUnit(-1.96, 3.24, -0.88, 0.78, 0.76, '-x', { shutters: true });
  windowUnit(0.915, 3.20, -0.66, 0.72, 0.73, '+x', { shutters: false });
  windowUnit(-0.53, 3.25, -1.475, 0.78, 0.77, '-z', { shutters: true });
  windowUnit(-0.53, 1.34, -1.575, 0.86, 0.79, '-z', { shutters: true, pane: 'glass' });

  // A small blue-and-ivory canvas shade over the lower living-room window.
  const awning = box(M.ivory, -1.57, 1.81, 2.075, 1.10, 0.045, 0.36);
  transform(awning, { rotX: 8, about: [-1.57, 1.81, 2.075] });
  for (let i = 0; i < 6; i++) {
    const x = -2.028 + i * 0.183;
    const stripe = box(i % 2 ? M.ivory : M.blue, x, 1.81, 2.075, 0.183, 0.028, 0.36);
    transform(stripe, { rotX: 8, about: [x, 1.81, 2.075] });
    box(i % 2 ? M.ivory : M.blue, x, 1.735, 2.242, 0.183, 0.095, 0.025);
  }
  for (const x of [-2.03, -1.11]) {
    const brace = box(M.wood, x, 1.70, 2.035, 0.035, 0.25, 0.035);
    transform(brace, { rotX: 17, about: [x, 1.70, 2.035] });
  }

  // Korean villa nameboard, above the upper windows on two small brackets.
  for (const x of [-1.34, 0.28]) box(M.metal, x, 4.02, 1.37, 0.08, 0.16, 0.16);
  roundedBox(M.blue, -0.53, 4.10, 1.39, 2.13, 0.54, 0.10, 0.025, { seg: 1, res: 10 });
  atlas(-0.53, 4.10, 1.446, 2.05, 0.47, '+z', [0, 0, 512, 112]);

  // Front door is centred on the catalog entrance. A recessed porch canopy and jambs frame it.
  box(M.ivory, 0, 1.30, 2.055, 1.03, 2.03, 0.34);
  box(M.dark, 0, 1.27, 2.18, 0.91, 1.94, 0.08);
  box(M.blue, 0, 1.27, 2.225, 0.80, 1.86, 0.055);
  box(M.ivory, 0, 1.88, 2.256, 0.56, 0.49, 0.025);
  decal(M.glass, 0, 1.88, 2.271, 0.48, 0.40, '+z');
  box(M.ivory, 0, 0.55, 2.255, 0.80, 0.12, 0.05);
  box(M.blue, 0, 1.24, 2.263, 0.49, 0.22, 0.030);
  atlas(0, 1.24, 2.279, 0.46, 0.19, '+z', [264, 128, 150, 64]);
  cylinder(M.brass, 0.26, 1.23, 2.25, 0.045, 0.05, { axis: 'z', seg: 8, res: 10 });
  box(M.ivory, -0.545, 1.29, 2.04, 0.12, 2.04, 0.38);
  box(M.ivory, 0.545, 1.29, 2.04, 0.12, 2.04, 0.38);
  box(M.blue, 0, 2.34, 2.045, 1.37, 0.10, 0.43);
  for (const x of [-0.49, 0.49]) box(M.blue, x, 2.12, 2.08, 0.055, 0.38, 0.10);
  box(M.stone, 0, 0.31, 2.10, 1.34, 0.12, 0.36);
  box(M.stone, 0, 0.29, 1.83, 1.50, 0.08, 0.24);

  // Light, number plate and mailbox beside the entrance.
  box(M.ivory, 0.70, 1.93, 1.955, 0.15, 0.31, 0.15);
  box(M.metal, 0.70, 1.93, 2.025, 0.10, 0.27, 0.10);
  box(M.brass, 0.70, 1.93, 2.075, 0.14, 0.20, 0.09);
  box(M.ivory, 0.70, 1.93, 2.122, 0.10, 0.13, 0.018);
  box(M.ivory, 0.88, 1.68, 1.94, 0.36, 0.28, 0.12);
  box(M.dark, 0.88, 1.68, 2.02, 0.36, 0.28, 0.10);
  atlas(0.88, 1.68, 2.075, 0.32, 0.23, '+z', [136, 128, 120, 64]);
  box(M.blue, -1.15, 1.08, 1.98, 0.34, 0.37, 0.18);
  box(M.dark, -1.15, 1.20, 2.077, 0.25, 0.035, 0.025);

  // Rainwater pipes and a compact bracketed AC unit on the sunny side wall.
  for (const [x, z] of [[1.395, 1.70], [-2.35, -1.595]]) {
    cylinder(M.blue, x, 1.30, z, 0.038, 2.10, { seg: 6, res: 10 });
    for (const y of [0.57, 1.34, 2.03]) box(M.ivory, x, y, z, 0.12, 0.035, 0.10);
  }
  box(M.metal, 1.50, 0.77, -0.70, 0.44, 0.08, 0.56);
  for (const z of [-0.92, -0.48]) box(M.metal, 1.38, 0.91, z, 0.11, 0.30, 0.06);
  roundedBox(M.ivory, 1.56, 1.04, -0.70, 0.49, 0.48, 0.70, 0.035, { seg: 1, res: 10 });
  for (let i = 0; i < 4; i++) box(M.metal, 1.81, 0.91 + i * 0.085, -0.70, 0.025, 0.025, 0.48);
  cylinder(M.blue, 1.813, 1.05, -0.70, 0.12, 0.025, { axis: 'x', seg: 8, res: 10 });

  // Tiled plunge pool and narrow coping, echoing the original front-right courtyard.
  roundedBox(M.stone, 1.89, 0.31, -0.15, 1.03, 0.10, 2.28, 0.04, { seg: 1, res: 10 });
  box(M.pool, 1.89, 0.351, -0.15, 0.80, 0.025, 2.04, { uv: 0.48 });
  for (const z of [-0.67, 0.33]) box(M.blue, 1.89, 0.368, z, 0.67, 0.012, 0.028);
  // A lounger and blue parasol finish the small pool deck.
  box(M.wood, 1.62, 0.43, -1.70, 0.56, 0.09, 0.88);
  for (const x of [1.40, 1.84]) for (const z of [-2.02, -1.39]) box(M.metal, x, 0.34, z, 0.045, 0.18, 0.045);
  const back = box(M.blue, 1.62, 0.59, -1.98, 0.55, 0.07, 0.44);
  transform(back, { rotX: 30, about: [1.62, 0.59, -1.98] });
  parasol(1.67, 1.35);

  // A tiny slatted bench, two ceramic planters and balcony-like rails make the front feel lived in.
  for (const x of [-1.88, -1.16]) for (const z of [2.00, 2.17]) box(M.wood, x, 0.395, z, 0.055, 0.27, 0.055);
  for (const z of [2.00, 2.14]) box(M.wood, -1.52, 0.56, z, 0.88, 0.08, 0.12);
  for (const y of [0.73, 0.85]) box(M.wood, -1.52, y, 1.96, 0.88, 0.07, 0.05);
  for (const x of [-1.88, -1.16]) box(M.wood, x, 0.72, 1.96, 0.045, 0.40, 0.045);
  plant(-2.23, 2.07, 0.65, 0.17);
  plant(1.98, 1.94, 0.62);

  // A compact residents' recycling bin rests on the rear service terrace.
  roundedBox(M.blue, -1.55, 0.51, -1.96, 0.34, 0.50, 0.32, 0.025, { seg: 1, res: 10 });
  box(M.dark, -1.55, 0.78, -1.96, 0.38, 0.06, 0.36);
  box(M.metal, -1.55, 0.80, -1.96, 0.16, 0.035, 0.045);
  atlas(-1.55, 0.53, -2.126, 0.24, 0.30, '-z', [424, 128, 80, 100]);

  // Shallow blue Juliet rails under the upper windows; white balusters keep them airy.
  for (const cx of [-1.35, 0.29]) {
    box(M.blue, cx, 2.77, 1.40, 0.91, 0.06, 0.10);
    box(M.blue, cx, 3.08, 1.40, 0.91, 0.06, 0.10);
    for (let i = -2; i <= 2; i++) box(M.ivory, cx + i * 0.17, 2.92, 1.40, 0.035, 0.25, 0.045);
  }

  const signAtlas = await makeAtlas();
  return {
    materials: [
      { name: 'Whitewashed lime plaster', texture: 0 },
      { name: 'White architectural trim', color: color(P.white) },
      { name: 'Aegean blue painted trim and shutters', texture: 1 },
      { name: 'Pale stone and sills', texture: 2 },
      { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Korean nameboard, furnished panes and house number', texture: 4 },
      { name: 'Honey oak details', color: color(WOODS.oak.base) },
      { name: 'Deep blue recesses', color: color(P.navy) },
      { name: 'Olive and sage foliage', color: color(P.sage) },
      { name: 'Terracotta planters', color: color(P.clay) },
      { name: 'Brushed service metal', color: color(P.steel) },
      { name: 'Warm brass accents', color: color(P.brass) },
      { name: 'Sea-glass plunge pool', color: color(P.teal) },
      { name: 'Clear Aegean blue rounded dome', color: color(aegeanBlue) },
    ],
    textures: [
      await plasterTexture(P.white, { size: 256, seed: 901 }),
      await paintTexture(aegeanBlue, { size: 256, chips: 1, seed: 902 }),
      await concreteTexture(P.white, { size: 256, joint: 0.6, seed: 903 }),
      await glassTexture({ size: 128, tint: P.sky, seed: 904 }),
      signAtlas,
    ],
    bake: { rays: 48, far: 1.2, strength: 0.42 },
  };
}
