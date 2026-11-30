// Keep the original compact optical shop, blue flat roof, raised spectacles sign,
// and low right-hand lens-lab annex with its small glazed dome.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture,
  glassTexture, brickTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;

const M = {
  wall: 0, stone: 1, roof: 2, glass: 3, print: 4, brick: 5,
  ivory: 6, blue: 7, wood: 8, dark: 9, steel: 10, brass: 11,
  light: 12, leaf: 13, clay: 14, soil: 15, lens: 16, peach: 17,
};
const C = {
  blue: mix(P.sky, P.navy, 0.32),
  frame: mix(P.teal, P.navy, 0.32),
  leaf: shade(mix(P.sage, P.teal, 0.28), 0.78),
  lens: [103, 183, 198],
  earth: shade(WOODS.walnut.base, 0.60),
};

const CELL = {
  sign: [0, 0, 512, 104],
  display: [0, 110, 246, 182],
  lab: [254, 110, 246, 182],
  side: [0, 300, 246, 168],
  open: [254, 300, 112, 56],
  number: [372, 300, 112, 56],
  board: [254, 368, 230, 100],
};

function atlas() {
  const cream = rgb(P.ivory), ink = rgb(P.charcoal), blue = rgb(C.frame);
  const oak = rgb(WOODS.oak.base), gold = rgb(P.brass), sky = rgb(P.sky);
  const text = (x, y, size, value, color = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${value}</text>`;
  const glasses = (x, y, s, color = blue, stroke = 7) => `<g fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <rect x="${x}" y="${y}" width="${s * .39}" height="${s * .29}" rx="${s * .12}"/><rect x="${x + s * .61}" y="${y}" width="${s * .39}" height="${s * .29}" rx="${s * .12}"/>
    <path d="M${x + s * .39} ${y + s * .10} Q${x + s * .50} ${y + s * .02} ${x + s * .61} ${y + s * .10} M${x} ${y + s * .09} L${x - s * .11} ${y + s * .02} M${x + s} ${y + s * .09} L${x + s * 1.11} ${y + s * .02}"/></g>`;
  const window = (x, y, w, h, room) => {
    const base = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/>
      <path d="M${x + 4} ${y + 5} H${x + w - 4} V${y + h - 5} H${x + 4}Z" fill="#f4eddf"/>
      <path d="M${x + 12} ${y + 16} L${x + w * .52} ${y + 16} L${x + 12} ${y + h * .55}Z" fill="#fff" opacity=".30"/>`;
    if (room === 'display') return base + `
      <rect x="${x + 18}" y="${y + 92}" width="${w - 36}" height="10" rx="3" fill="${oak}"/>
      <rect x="${x + 18}" y="${y + 144}" width="${w - 36}" height="10" rx="3" fill="${oak}"/>
      <path d="M${x + 25} ${y + 109} H${x + w - 25} M${x + 25} ${y + 161} H${x + w - 25}" stroke="${gold}" stroke-width="3"/>
      ${glasses(x + 39, y + 43, 53, blue, 5)}${glasses(x + 132, y + 43, 53, '#9d694f', 5)}
      ${glasses(x + 84, y + 111, 49, '#687d99', 5)}${glasses(x + 148, y + 111, 45, '#aa7f47', 5)}
      <rect x="${x + 27}" y="${y + 22}" width="${w - 54}" height="12" rx="5" fill="#e8d4ad"/>`;
    if (room === 'lab') return base + `
      <rect x="${x + 19}" y="${y + 130}" width="${w - 38}" height="14" rx="3" fill="${oak}"/>
      <rect x="${x + 29}" y="${y + 53}" width="68" height="60" rx="6" fill="#dce5df" stroke="${blue}" stroke-width="5"/>
      <circle cx="${x + 63}" cy="${y + 83}" r="19" fill="#86b5c5" stroke="${gold}" stroke-width="6"/>
      <path d="M${x + 63} ${y + 101} V${y + 116} M${x + 42} ${y + 116} H${x + 85}" stroke="${blue}" stroke-width="6" stroke-linecap="round"/>
      <rect x="${x + 127}" y="${y + 62}" width="72" height="48" rx="4" fill="#eff2e8" stroke="${gold}" stroke-width="4"/>
      <path d="M${x + 139} ${y + 76} H${x + 187} M${x + 139} ${y + 88} H${x + 177} M${x + 139} ${y + 99} H${x + 183}" stroke="${blue}" stroke-width="4"/>
      ${text(x + 123, y + 166, 15, '렌즈 가공 · 정밀 검사', blue)}`;
    return base + `<rect x="${x + 14}" y="${y + 30}" width="${w - 28}" height="${h - 62}" fill="#f1eadb" stroke="${gold}" stroke-width="4"/>
      ${text(x + w / 2, y + 68, 22, '맞춤 상담', blue)}${glasses(x + 55, y + 84, 85, '#a87848', 6)}
      <path d="M${x + 22} ${y + h - 24} H${x + w - 22}" stroke="${oak}" stroke-width="9"/>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="512" fill="${cream}"/>
    <g><rect x="3" y="3" width="506" height="98" rx="9" fill="${blue}" stroke="${gold}" stroke-width="5"/>
      <rect x="12" y="12" width="488" height="80" rx="6" fill="none" stroke="#f7ebca" stroke-width="2"/>
      ${glasses(28, 29, 73, '#f0d694', 5)}${text(300, 62, 50, '햇살 안경원', cream)}${text(300, 88, 22, '안경 · 콘택트렌즈 · 정밀 가공', '#f3db9e')}</g>
    ${window(0, 110, 246, 182, 'display')}${window(254, 110, 246, 182, 'lab')}
    ${window(0, 300, 246, 168, 'side')}
    <g><rect x="254" y="300" width="112" height="56" rx="8" fill="#f6f1e2" stroke="${gold}" stroke-width="4"/>${text(310, 338, 22, '영업중', blue)}</g>
    <g><rect x="372" y="300" width="112" height="56" rx="6" fill="${blue}" stroke="${gold}" stroke-width="4"/>${text(428, 338, 25, '12-8', cream)}</g>
    <g><rect x="254" y="368" width="230" height="100" rx="7" fill="#f0e8d8" stroke="${gold}" stroke-width="4"/>
      ${glasses(272, 388, 58, blue, 5)}${text(385, 410, 20, '안경 수리', blue)}${text(385, 440, 15, '렌즈 교체 · 피팅', ink)}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(mat, u, y, o, w, h, d) { return box(mat, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...at(u, y, o), w, h, facing); },
  };
}

function displayWindow(f, u, y, w, h, scene) {
  f.box(M.wood, u, y, 0.045, w + 0.11, h + 0.11, 0.085);
  f.box(M.ivory, u, y, 0.092, w, h, 0.035);
  f.label(scene, u, y, 0.114, w - 0.035, h - 0.035);
  f.box(M.blue, u, y, 0.125, 0.035, h - 0.04, 0.025);
  f.box(M.blue, u, y - h * 0.16, 0.125, w - 0.04, 0.027, 0.025);
  f.box(M.stone, u, y - h / 2 - 0.065, 0.065, w + 0.16, 0.10, 0.18);
  f.box(M.ivory, u, y + h / 2 + 0.045, 0.055, w + 0.10, 0.055, 0.13);
}

function plainWindow(f, u, y, w, h) {
  f.box(M.blue, u, y, 0.035, w + 0.08, h + 0.08, 0.06);
  f.box(M.ivory, u, y, 0.071, w, h, 0.025);
  f.glass(u, y, 0.087, w - 0.035, h - 0.035);
  f.box(M.blue, u, y, 0.105, 0.035, h - 0.04, 0.02);
  f.box(M.blue, u, y, 0.105, w - 0.04, 0.025, 0.02);
  f.box(M.stone, u, y - h / 2 - 0.06, 0.06, w + 0.13, 0.09, 0.16);
}

function plant(x, z, top = 0.86, flowers = false) {
  box(M.stone, x, 0.18, z, 0.43, 0.06, 0.43);
  cylinder(M.clay, x, 0.32, z, 0.17, 0.27, { seg: 8, res: 0.2 });
  cylinder(M.ivory, x, 0.465, z, 0.18, 0.04, { seg: 8, res: 0.2 });
  cylinder(M.soil, x, 0.49, z, 0.145, 0.01, { seg: 8, res: 0.2 });
  cylinder(M.wood, x, 0.64, z, 0.025, 0.31, { seg: 6, res: 0.2 });
  for (const [dx, dz, dy, size] of [[-0.08, 0.01, 0.02, 0.25], [0.07, -0.03, 0.10, 0.23], [0, 0.06, 0.16, 0.22]]) {
    roundedBox(M.leaf, x + dx, top - dy, z + dz, size, 0.21, size, 0.075, { seg: 1, res: 0.24 });
  }
  if (flowers) for (const dx of [-0.07, 0.075]) {
    cylinder(M.peach, x + dx, top + 0.065, z + 0.01, 0.05, 0.035, { seg: 6, res: 0.2 });
    cylinder(M.brass, x + dx, top + 0.087, z + 0.01, 0.017, 0.012, { seg: 6, res: 0.2 });
  }
}

function spectacles(cx, cz) {
  // The original roof sculpture is retained: two brass-rimmed blue lenses, a bridge,
  // short temples, and a low dark mounting plinth.
  box(M.dark, cx, 4.205, cz, 2.30, 0.20, 0.59);
  box(M.brass, cx, 4.314, cz, 2.18, 0.035, 0.52);
  for (const x of [cx - 0.58, cx + 0.58]) {
    box(M.blue, x, 4.465, cz, 0.12, 0.32, 0.15);
    ringDisc(M.dark, x, 4.99, cz, 0.55, 0.475, 0.13);
    ringDisc(M.brass, x, 4.99, cz + 0.076, 0.483, 0.405, 0.045);
    flatDisc(M.lens, x, 4.99, cz + 0.105, 0.405, 0.018);
    box(M.ivory, x - 0.12, 5.12, cz + 0.13, 0.085, 0.028, 0.022);
  }
  box(M.brass, cx, 5.01, cz + 0.13, 0.22, 0.10, 0.08);
  box(M.dark, cx - 1.22, 5.01, cz - 0.015, 0.62, 0.10, 0.095);
  box(M.dark, cx + 1.22, 5.01, cz - 0.015, 0.62, 0.10, 0.095);
  for (const x of [cx - 1.43, cx + 1.43]) {
    const hinge = box(M.brass, x, 5.01, cz, 0.08, 0.12, 0.10);
    transform(hinge, { rotZ: x < cx ? -12 : 12, about: [x, 5.01, cz] });
  }
}

function flatDisc(material, cx, cy, cz, radius, depth) {
  const segments = 20, positions = [], normals = [], uvs = [], indices = [];
  const front = cz + depth / 2, back = cz - depth / 2;
  positions.push(cx, cy, front); normals.push(0, 0, 1); uvs.push(0.5, 0.5);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions.push(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, front);
    normals.push(0, 0, 1); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 0; i < segments; i++) indices.push(0, i + 1, ((i + 1) % segments) + 1);
  const base = positions.length / 3;
  positions.push(cx, cy, back); normals.push(0, 0, -1); uvs.push(0.5, 0.5);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    positions.push(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, back);
    normals.push(0, 0, -1); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 0; i < segments; i++) indices.push(base, base + ((i + 1) % segments) + 1, base + i + 1);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, cy - radius, cz - depth / 2], max: [cx + radius, cy + radius, cz + depth / 2] } });
}

function ringDisc(material, cx, cy, cz, outer, inner, depth) {
  const segments = 20, positions = [], normals = [], uvs = [], indices = [];
  const addFace = (z, normal, reverse) => {
    const base = positions.length / 3;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      for (const r of [outer, inner]) {
        positions.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
        normals.push(...normal); uvs.push(0.5 + Math.cos(a) * r / (2 * outer), 0.5 + Math.sin(a) * r / (2 * outer));
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = base + i * 2, b = base + ((i + 1) % segments) * 2;
      indices.push(...(reverse ? [a, b + 1, b, a, a + 1, b + 1] : [a, b, b + 1, a, b + 1, a + 1]));
    }
  };
  addFace(cz + depth / 2, [0, 0, 1], false);
  addFace(cz - depth / 2, [0, 0, -1], true);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - outer, cy - outer, cz - depth / 2], max: [cx + outer, cy + outer, cz + depth / 2] } });
}

function hemisphere(material, cx, baseY, cz, radius, height) {
  const segments = 16, rings = 8, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < rings; j++) {
    const phi = (j / rings) * Math.PI * 0.5, r = radius * Math.cos(phi), y = height * Math.sin(phi);
    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const nx = Math.cos(phi) * Math.cos(theta), ny = Math.sin(phi), nz = Math.cos(phi) * Math.sin(theta);
      positions.push(cx + r * Math.cos(theta), baseY + y, cz + r * Math.sin(theta));
      normals.push(nx, ny, nz); uvs.push(0.5 + nx * 0.5, 0.5 + nz * 0.5);
    }
  }
  const apex = positions.length / 3;
  positions.push(cx, baseY + height, cz); normals.push(0, 1, 0); uvs.push(0.5, 0.5);
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * segments + i, b = j * segments + (i + 1) % segments;
    const c = (j + 1) * segments + (i + 1) % segments, d = (j + 1) * segments + i;
    indices.push(a, d, c, a, c, b);
  }
  const last = (rings - 1) * segments;
  for (let i = 0; i < segments; i++) indices.push(last + i, apex, last + (i + 1) % segments);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, baseY, cz - radius], max: [cx + radius, baseY + height, cz + radius] } });
}

export default async function make(row) {
  const cx = -0.26, cz = -0.30;
  const frontZ = cz + 3.55 / 2;
  // The broad paving tray fixes the full original footprint and keeps every detail grounded.
  box(M.stone, 0, 0.075, 0, row.w, 0.15, row.d, { uv: 1.1, res: 0.75 });
  box(M.blue, 0, 0.165, 0, 4.86, 0.035, 4.48);
  box(M.stone, 0, 0.205, 0, 4.72, 0.06, 4.34);

  // Original massing: a taller, one-storey shop block, flat striped parapet,
  // and the lower optical-lab wing on the right.
  box(M.brick, cx, 0.50, cz, 4.02, 0.42, 3.60, { uv: 0.8 });
  box(M.wall, cx, 2.16, cz, 4.02, 3.34, 3.60, { uv: 1.15, res: 0.78 });
  box(M.blue, cx, 3.82, cz, 4.10, 0.18, 3.70);
  box(M.ivory, cx, 3.94, cz, 4.20, 0.12, 3.80);
  box(M.blue, cx, 4.025, cz, 4.28, 0.09, 3.88);
  box(M.stone, cx, 4.105, cz, 4.02, 0.10, 3.62);
  box(M.roof, cx, 4.16, cz, 4.12, 0.045, 3.72, { uv: 4.0 });

  const front = face('+z', frontZ), back = face('-z', cz - 1.80);
  const left = face('-x', cx - 2.01), right = face('+x', cx + 2.01);

  // A warm brick apron and a real glazed display make the shop read clearly at street distance.
  box(M.brick, cx, 0.77, frontZ + 0.012, 4.01, 0.34, 0.035);
  displayWindow(front, -1.34, 1.52, 1.06, 1.20, 'display');
  displayWindow(front, 1.06, 1.52, 0.88, 1.20, 'lab');
  box(M.blue, cx, 2.55, frontZ + 0.07, 3.54, 0.63, 0.14);
  box(M.brass, cx, 2.55, frontZ + 0.151, 3.45, 0.53, 0.035);
  box(M.blue, cx, 2.55, frontZ + 0.174, 3.37, 0.45, 0.025);
  label('sign', cx, 2.55, frontZ + 0.19, 3.31, 0.405);
  for (const x of [cx - 1.68, cx + 1.68]) box(M.brass, x, 2.55, frontZ + 0.205, 0.035, 0.39, 0.025);

  // Recessed-looking glazed vestibule lands precisely on the catalog +z doorway.
  box(M.stone, 0, 0.20, 1.98, 1.54, 0.12, 0.70);
  for (const x of [-0.67, 0.67]) {
    box(M.blue, x, 1.27, 1.88, 0.09, 2.08, 0.78);
    decal(M.glass, x, 1.38, 1.91, 0.57, 1.55, x < 0 ? '-x' : '+x');
    box(M.blue, x, 1.36, 1.92, 0.035, 1.60, 0.04);
    box(M.ivory, x, 0.585, 1.91, 0.62, 0.055, 0.06);
  }
  // The leaf's street-facing plane is at z=2.35, the specified entrance position.
  box(M.wood, 0, 1.43, 2.25, 1.20, 2.06, 0.10);
  box(M.ivory, 0, 1.43, 2.317, 1.09, 1.96, 0.025);
  box(M.blue, 0, 1.43, 2.337, 1.00, 1.87, 0.02);
  decal(M.glass, 0, 1.59, 2.348, 0.78, 1.36, '+z');
  box(M.blue, 0, 0.73, 2.338, 0.91, 0.06, 0.02);
  box(M.brass, 0.39, 1.30, 2.335, 0.035, 0.40, 0.02);
  box(M.brass, 0.39, 1.30, 2.342, 0.085, 0.08, 0.015);
  label('open', -0.20, 1.98, 2.348, 0.40, 0.20);
  label('number', -0.20, 1.72, 2.348, 0.30, 0.14);
  // Two shallow treads lead cleanly from the door down to the street edge.
  box(M.stone, 0, 0.18, 2.13, 1.48, 0.12, 0.40);
  box(M.ivory, 0, 0.245, 2.12, 1.50, 0.025, 0.39);
  box(M.stone, 0, 0.285, 2.23, 1.36, 0.20, 0.22);
  box(M.ivory, 0, 0.39, 2.23, 1.38, 0.025, 0.22);
  // A compact blue-and-cream canopy preserves the original shop's bright entrance accent.
  box(M.blue, 0, 2.40, 2.02, 1.54, 0.10, 0.62);
  for (let i = 0; i < 8; i++) {
    const x = -0.665 + i * 0.19, mat = i % 2 ? M.ivory : M.blue;
    box(mat, x, 2.39, 2.02, 0.19, 0.028, 0.58);
    box(mat, x, 2.32, 2.325, 0.19, 0.12, 0.035);
  }
  // Door lamp and address plaque flank the vestibule.
  box(M.wood, -0.86, 2.00, 1.56, 0.17, 0.25, 0.09);
  box(M.brass, -0.86, 2.00, 1.61, 0.12, 0.15, 0.025);
  box(M.light, -0.86, 2.00, 1.63, 0.075, 0.10, 0.018);
  label('number', 1.27, 2.10, frontZ + 0.09, 0.34, 0.17);

  // Side and rear windows, clean ceramic sills, and the original blue side stripe.
  plainWindow(left, -0.30, 1.58, 0.92, 1.15);
  plainWindow(left, -0.45, 3.18, 0.72, 0.62);
  plainWindow(right, -0.42, 1.54, 0.82, 0.90);
  plainWindow(back, -1.30, 1.60, 0.90, 1.08);
  plainWindow(back, 0.40, 1.60, 0.78, 1.08);
  box(M.blue, cx, 2.98, cz - 1.81, 4.04, 0.10, 0.055);
  box(M.blue, cx - 2.02, 2.98, cz, 0.055, 0.10, 3.55);
  box(M.blue, cx + 2.02, 2.98, cz, 0.055, 0.10, 3.55);

  // Low right annex and its original blue-edged rooftop lens dome.
  box(M.brick, 1.78, 0.46, -0.22, 1.26, 0.34, 2.50);
  box(M.wall, 1.78, 1.49, -0.22, 1.26, 2.06, 2.50);
  box(M.blue, 1.78, 2.53, -0.22, 1.36, 0.14, 2.62);
  box(M.stone, 1.78, 2.62, -0.22, 1.28, 0.08, 2.54);
  box(M.roof, 1.78, 2.67, -0.22, 1.30, 0.03, 2.55, { uv: 2.5 });
  cylinder(M.blue, 1.78, 2.74, -0.22, 0.49, 0.10, { seg: 12, res: 0.2 });
  hemisphere(M.lens, 1.78, 2.79, -0.22, 0.46, 0.53);
  for (const z of [-0.92, 0.48]) plainWindow(face('+x', 2.41), -z, 1.47, 0.52, 0.82);

  // A compact condenser on the quiet left wall: wall brackets, guard, fan and service line.
  for (const z of [-0.86, -0.22]) box(M.steel, -2.18, 0.91, z, 0.30, 0.055, 0.07);
  box(M.ivory, -2.23, 1.28, -0.54, 0.22, 0.56, 0.88);
  box(M.steel, -2.35, 1.28, -0.54, 0.035, 0.47, 0.78);
  cylinder(M.dark, -2.385, 1.28, -0.54, 0.21, 0.035, { axis: 'x', seg: 12, res: 0.2 });
  cylinder(M.steel, -2.412, 1.28, -0.54, 0.045, 0.025, { axis: 'x', seg: 10, res: 0.2 });
  for (const y of [1.12, 1.20, 1.36, 1.44]) box(M.dark, -2.378, y, -0.54, 0.02, 0.018, 0.65);
  box(M.blue, -2.09, 0.83, -1.18, 0.045, 0.95, 0.045);

  // Roof-rim gutters, visible downpipes, and small lab exhaust cowls.
  for (const [x, z] of [[-2.18, 1.43], [1.73, -1.95], [-2.18, -1.90]]) {
    cylinder(M.blue, x, 1.98, z, 0.036, 3.78, { seg: 8, res: 0.25 });
    for (const y of [0.48, 1.62, 2.83, 3.70]) box(M.steel, x, y, z, 0.09, 0.035, 0.08);
  }
  box(M.steel, -1.45, 4.20, -1.20, 0.40, 0.12, 0.42);
  cylinder(M.dark, -1.45, 4.34, -1.20, 0.14, 0.18, { seg: 10, res: 0.2 });
  cylinder(M.steel, -1.45, 4.445, -1.20, 0.19, 0.035, { seg: 10, res: 0.2 });
  box(M.steel, 0.82, 4.24, -1.34, 0.34, 0.16, 0.38);
  for (const z of [-1.49, -1.40, -1.31, -1.22]) box(M.dark, 0.82, 4.24, z, 0.25, 0.08, 0.025);

  spectacles(cx, -0.20);

  // Potted street greenery, an optical-service A-board, and a small recycling bin.
  plant(-2.02, 1.92, 0.91, true);
  plant(2.10, 1.91, 0.82);
  roundedBox(M.wood, -1.88, 0.77, 2.03, 0.48, 0.72, 0.09, 0.025, { seg: 1, res: 0.25 });
  box(M.blue, -1.88, 0.77, 2.082, 0.41, 0.62, 0.025);
  label('board', -1.88, 0.77, 2.10, 0.39, 0.59);
  for (const x of [-2.04, -1.72]) {
    for (const [z, angle] of [[1.88, -8], [2.17, 8]]) {
      const foot = box(M.wood, x, 0.39, z, 0.035, 0.52, 0.035);
      transform(foot, { rotX: angle, about: [x, 0.39, z] });
    }
  }
  box(M.stone, 1.40, 0.24, 2.00, 0.42, 0.08, 0.40);
  box(M.blue, 1.40, 0.55, 2.00, 0.39, 0.56, 0.36);
  box(M.dark, 1.40, 0.86, 2.00, 0.43, 0.07, 0.40);
  label('number', 1.40, 0.56, 2.188, 0.22, 0.18);

  return {
    materials: [
      { name: 'Soft warm plaster', texture: 0 }, { name: 'Concrete paving and sills', texture: 1 },
      { name: 'Matte pale roof concrete', texture: 2 }, { name: 'Opaque reflected shop glass', texture: 3 },
      { name: 'Korean signs and optical displays', texture: 4 }, { name: 'Warm brick plinth', texture: 5 },
      { name: 'Ivory ceramic trim', color: linear(P.ivory) }, { name: 'Blue painted metal', color: linear(C.blue) },
      { name: 'Oak display joinery', color: linear(WOODS.oak.base) }, { name: 'Charcoal fittings', color: linear(P.charcoal) },
      { name: 'Galvanized steel', color: linear(P.steel) }, { name: 'Warm brass', color: linear(P.brass) },
      { name: 'Doorway glow', color: linear(P.butter) }, { name: 'Soft foliage', color: linear(C.leaf) },
      { name: 'Terracotta pots', color: linear(P.clay) }, { name: 'Planting soil', color: linear(C.earth) },
      { name: 'Sky blue optical lens dome', color: linear(C.lens) }, { name: 'Soft flower petals', color: linear(P.peach) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 910031 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.45), { size: 128, seed: 121031 }),
      await concreteTexture(mix(P.steel, P.ivory, 0.48), { size: 128, seed: 101031 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.16), curtain: P.ivory, size: 128, seed: 111031 }),
      await atlas(),
      await brickTexture(mix(P.clay, P.cream, 0.20), { rows: 9, mortar: P.cream, size: 128, seed: 81131 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.36 },
  };
}
