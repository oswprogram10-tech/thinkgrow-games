// 철도박물관 · B · 확장·구조변형. Preserve the source's rear hall, broad domed rotunda,
// and single, large hipped pavilion over the back-left part of the flat roof.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const linear = (color) => [...color.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const ink = (name) => `rgb(${P[name].join(',')})`;
const oak = `rgb(${WOODS.oak.base.join(',')})`;

// One atlas for the large Korean sign, opaque museum display windows, and small labels.
// Every ink is from the shared palette; the train emblem is an original drawing.
const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="${ink('cream')}"/>
  <rect x="2" y="2" width="508" height="76" rx="10" fill="${ink('navy')}"/>
  <rect x="8" y="8" width="496" height="64" rx="6" fill="none" stroke="${ink('brass')}" stroke-width="2"/>
  <g transform="translate(21 15)">
    <rect x="2" y="18" width="52" height="22" rx="5" fill="${ink('butter')}"/>
    <rect x="1" y="5" width="22" height="24" rx="3" fill="${ink('ivory')}"/>
    <rect x="7" y="10" width="10" height="11" fill="${ink('teal')}"/>
    <rect x="40" y="5" width="7" height="16" fill="${ink('brass')}"/>
    <path d="M0 46h60" stroke="${ink('ivory')}" stroke-width="3"/>
    <circle cx="14" cy="40" r="7" fill="${ink('charcoal')}" stroke="${ink('brass')}" stroke-width="3"/>
    <circle cx="43" cy="40" r="7" fill="${ink('charcoal')}" stroke="${ink('brass')}" stroke-width="3"/>
  </g>
  <text x="300" y="51" font-family="WenQuanYi Zen Hei" font-size="48" font-weight="bold" text-anchor="middle" fill="${ink('ivory')}">철도박물관</text>
  <text x="300" y="68" font-family="sans-serif" font-size="12" letter-spacing="3" text-anchor="middle" fill="${ink('butter')}">RAILWAY MUSEUM</text>
  <g transform="translate(0 84)">
    <rect width="194" height="124" fill="${ink('sky')}"/>
    <path d="M0 26h194v70H0z" fill="${ink('cream')}"/>
    <path d="M0 95h194v29H0z" fill="${oak}"/>
    <path d="M8 99h178M8 111h178" stroke="${ink('steel')}" stroke-width="4"/>
    <rect x="28" y="57" width="123" height="34" rx="11" fill="${ink('teal')}" stroke="${ink('navy')}" stroke-width="3"/>
    <rect x="27" y="32" width="43" height="56" rx="3" fill="${ink('navy')}"/>
    <rect x="34" y="39" width="27" height="24" fill="${ink('sky')}"/>
    <path d="M22 30h54M127 58V30h13v28M124 28h19" stroke="${ink('clay')}" stroke-width="7"/>
    <circle cx="48" cy="92" r="14" fill="${ink('charcoal')}"/><circle cx="96" cy="92" r="14" fill="${ink('charcoal')}"/><circle cx="143" cy="92" r="14" fill="${ink('charcoal')}"/>
    <path d="M48 92h95" stroke="${ink('brass')}" stroke-width="4"/>
    <circle cx="48" cy="92" r="5" fill="${ink('brass')}"/><circle cx="96" cy="92" r="5" fill="${ink('brass')}"/><circle cx="143" cy="92" r="5" fill="${ink('brass')}"/>
    <path d="M12 0l29 124M23 0l29 124" stroke="${ink('white')}" stroke-width="5" opacity=".30"/>
    <path d="M0 15h194" stroke="${ink('ivory')}" stroke-width="3"/>
  </g>
  <g transform="translate(202 84)">
    <rect width="194" height="124" fill="${ink('sky')}"/>
    <rect y="26" width="194" height="98" fill="${ink('cream')}"/>
    <rect x="12" y="41" width="94" height="65" fill="${ink('ivory')}" stroke="${oak}" stroke-width="4"/>
    <path d="M17 47h84v16H17z" fill="${ink('teal')}"/>
    <rect x="22" y="73" width="24" height="22" fill="${ink('sky')}"/><rect x="60" y="73" width="32" height="22" fill="${ink('sky')}"/>
    <circle cx="149" cy="54" r="24" fill="${ink('ivory')}" stroke="${ink('brass')}" stroke-width="5"/>
    <path d="M149 39v15l12 7" stroke="${ink('navy')}" stroke-width="3" fill="none"/>
    <rect x="119" y="90" width="65" height="15" fill="${oak}"/>
    <path d="M127 105v14M175 105v14" stroke="${ink('navy')}" stroke-width="4"/>
    <path d="M14 0l29 124M25 0l29 124" stroke="${ink('white')}" stroke-width="5" opacity=".30"/>
    <path d="M0 15h194" stroke="${ink('ivory')}" stroke-width="3"/>
  </g>
  <g transform="translate(404 84)">
    <rect x="2" y="2" width="104" height="120" rx="4" fill="${ink('ivory')}" stroke="${ink('teal')}" stroke-width="3"/>
    <rect x="7" y="7" width="94" height="30" fill="${ink('navy')}"/>
    <text x="54" y="28" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="${ink('ivory')}">관람 안내</text>
    <text x="54" y="58" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="${ink('navy')}">09:00–18:00</text>
    <text x="54" y="80" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${ink('navy')}">월요일 휴관</text>
    <rect x="12" y="91" width="84" height="22" rx="3" fill="${ink('sage')}"/>
    <text x="54" y="107" font-family="WenQuanYi Zen Hei" font-size="11" text-anchor="middle" fill="${ink('navy')}">확장 전시관</text>
  </g>
  <rect x="1" y="217" width="110" height="37" rx="4" fill="${ink('navy')}"/>
  <text x="56" y="244" font-family="sans-serif" font-size="28" text-anchor="middle" fill="${ink('ivory')}">12-7</text>
  <rect x="118" y="217" width="178" height="37" rx="4" fill="${ink('butter')}"/>
  <text x="207" y="243" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="${ink('navy')}">철길의 기억</text>
  <rect x="304" y="217" width="206" height="37" rx="4" fill="${ink('sage')}"/>
  <text x="407" y="242" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${ink('navy')}">자료실 · 관리실</text>
</svg>`;

function label(material, x, y, z, w, h, facing, [u, v, tw, th]) {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [u / 512, (v + th) / 256, (u + tw) / 512, (v + th) / 256,
    (u + tw) / 512, v / 256, u / 512, v / 256];
  return p;
}

// Small polygon helper for the four roof slopes; triangles have three indices.
function roofFace(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n[1] < 0) { points = [...points].reverse(); return roofFace(material, points); }
  const len = Math.hypot(...n), normal = n.map((v) => v / len);
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap((p) => [p[0] / 1.4, p[2] / 1.4]), indices, box: { min, max } });
}

function hippedRoof(material, x, y, z, w, d, rise, ridge) {
  const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2;
  const left = [x - ridge / 2, y + rise, z], right = [x + ridge / 2, y + rise, z];
  roofFace(material, [[l, y, f], [r, y, f], right, left]);
  roofFace(material, [[r, y, b], [l, y, b], left, right]);
  roofFace(material, [[r, y, f], [r, y, b], right]);
  roofFace(material, [[l, y, b], [l, y, f], left]);
}

// An elliptical cap, matching the original rotunda dome without a second rooftop mass.
function dome(material, z, radius, eave, rise) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 32, rings = 6;
  for (let j = 0; j <= rings; j++) {
    const phi = j / rings * Math.PI / 2, r = radius * Math.cos(phi), y = eave + rise * Math.sin(phi);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const raw = [Math.cos(phi) * c / radius, Math.sin(phi) / rise, Math.cos(phi) * s / radius];
      const len = Math.hypot(...raw);
      positions.push(r * c, y, z + r * s); normals.push(...raw.map((v) => v / len));
      uvs.push(i / seg * 6, j / rings * 1.6);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [-radius, eave, z - radius], max: [radius, eave + rise, z + radius] } });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, entrance = row.entrance;
  const names = ['wall', 'roof', 'brick', 'stone', 'glass', 'art',
    'ivory', 'cream', 'sage', 'teal', 'navy', 'oak', 'steel', 'brass', 'charcoal', 'mint', 'clay', 'butter'];
  const M = Object.fromEntries(names.map((n, i) => [n, i]));
  const colors = { ...P, oak: WOODS.oak.base };
  const materials = [
    { name: 'Cream lime plaster', texture: 0 }, { name: 'Muted blue slate roof', texture: 1 },
    { name: 'Warm brick plinth', texture: 2 }, { name: 'Sandstone paving', texture: 3 },
    { name: 'Opaque sky and curtain glazing', texture: 4 }, { name: 'Korean museum signs and exhibits', texture: 5 },
    ...names.slice(6).map((name) => ({ name, color: linear(colors[name]) })),
  ];
  const terrace = materials.push({ name: 'Soft mineral terrace finish', texture: 0, color: linear(P.steel) }) - 1;
  const blossom = materials.push({ name: 'Blush flowers', color: linear(P.blush) }) - 1;
  const soft = { seg: 1, res: 2 };
  const rear = -D / 2 + 0.25, front = 1.52345, hallZ = (rear + front) / 2;
  const hallWidth = W - 0.50, hallDepth = front - rear, lobbyZ = 1.723;

  // Broad rear hall and parapet: these retain the exact source extents and roof level.
  box(M.stone, 0, 0.09, hallZ, W - 0.35, 0.18, hallDepth + 0.15, { uv: 1.4 });
  box(M.brick, 0, 0.43, hallZ, hallWidth + 0.02, 0.50, hallDepth + 0.02, { uv: 1.5 });
  roundedBox(M.wall, 0, 2.17, hallZ, hallWidth, 3.02, hallDepth, 0.035, { seg: 1, res: 1.2, uv: 2 });
  box(M.ivory, 0, 0.70, hallZ, hallWidth + 0.06, 0.09, hallDepth + 0.06);
  box(M.ivory, 0, 3.61, hallZ, hallWidth + 0.18, 0.14, hallDepth + 0.18);
  box(terrace, 0, 3.745, hallZ, W - 0.10, 0.13, hallDepth + 0.40, { uv: 2.2 });
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) {
    box(M.wall, x, 3.82, hallZ, 0.10, 0.28, hallDepth + 0.40, { uv: 2 });
    box(M.ivory, x, 3.94, hallZ, 0.10, 0.04, hallDepth + 0.40);
  }
  for (const z of [rear - 0.20, front + 0.20]) {
    box(M.wall, 0, 3.82, z, W - 0.10, 0.28, 0.10, { uv: 2 });
    box(M.ivory, 0, 3.94, z, W - 0.10, 0.04, 0.10);
  }

  // One large rear-left roof pavilion, at the same position and height as the source.
  const px = -2.066, pz = -1.764, pw = 3.772, pd = 3.286;
  box(M.stone, px, 3.79, pz, pw + 0.14, 0.16, pd + 0.14);
  box(M.wall, px, 4.25, pz, pw, 0.80, pd, { uv: 2, res: 1.1 });
  box(M.ivory, px, 4.59, pz, pw + 0.14, 0.12, pd + 0.14);
  box(M.navy, px, 4.62, pz, pw + 0.40, 0.06, pd + 0.40);
  hippedRoof(M.roof, px, 4.65, pz, pw + 0.40, pd + 0.40, H - 4.65, 0.80);
  box(M.navy, px, H - 0.025, pz, 0.83, 0.05, 0.075);
  for (const side of [-1, 1]) {
    const z = pz + side * (pd / 2 + 0.012), facing = side > 0 ? '+z' : '-z';
    box(M.navy, px, 4.23, z, 2.98, 0.47, 0.055);
    decal(M.glass, px, 4.23, z + side * 0.031, 2.82, 0.33, facing);
    for (const dx of [-0.94, 0, 0.94]) box(M.ivory, px + dx, 4.23, z + side * 0.05, 0.05, 0.36, 0.035);
    box(M.stone, px, 3.96, z + side * 0.02, 3.08, 0.08, 0.13);
  }

  // Wide circular front rotunda and shallow slate dome, the museum's defining feature.
  cylinder(M.stone, 0, 0.09, lobbyZ, 2.11, 0.18, { seg: 32, res: 3, uv: 1.4 });
  cylinder(M.brick, 0, 0.43, lobbyZ, 2.075, 0.50, { seg: 32, caps: false, res: 3, uv: 1.5 });
  cylinder(M.wall, 0, 1.735, lobbyZ, 2.066, 2.15, { seg: 32, caps: false, res: 1.1, uv: 2 });
  cylinder(M.ivory, 0, 0.70, lobbyZ, 2.09, 0.09, { seg: 32, res: 3 });
  cylinder(M.ivory, 0, 2.79, lobbyZ, 2.10, 0.12, { seg: 32, res: 3 });
  cylinder(M.navy, 0, 2.835, lobbyZ, 2.186, 0.07, { seg: 32, res: 3 });
  dome(M.roof, lobbyZ, 2.186, 2.87, 0.69);

  // Main doorway: the door leaf's outward face is at the catalog entrance, facing +z.
  const doorZ = entrance.z, doorY = 1.20;
  for (const x of [-0.65, 0.65]) roundedBox(M.ivory, x, doorY, doorZ - 0.14, 0.13, 2.18, 0.28, 0.025, soft);
  box(M.ivory, 0, 2.235, doorZ - 0.14, 1.43, 0.11, 0.28);
  box(M.navy, 0, 1.20, doorZ - 0.045, 1.18, 2.04, 0.07);
  box(M.teal, 0, 1.20, doorZ - 0.025, 1.10, 2.00, 0.05);
  for (const x of [-0.275, 0.275]) {
    decal(M.glass, x, 1.39, doorZ + 0.001, 0.45, 1.36, '+z');
    box(M.brass, x, 1.03, doorZ + 0.026, 0.37, 0.035, 0.025);
  }
  box(M.ivory, 0, 1.20, doorZ + 0.005, 0.045, 2.0, 0.025);
  box(M.ivory, 0, 0.69, doorZ + 0.006, 1.08, 0.055, 0.025);
  box(M.stone, 0, 0.06, D / 2 - 0.21, 1.68, 0.12, 0.42);
  box(M.stone, 0, 0.15, doorZ - 0.17, 1.48, 0.06, 0.34);
  box(M.charcoal, 0, 0.19, doorZ - 0.15, 1.02, 0.02, 0.20);
  // Signboard has visible brackets into the curved wall and clear lettering below the eave.
  for (const x of [-0.75, 0.75]) box(M.navy, x, 2.53, 3.70, 0.07, 0.12, 0.40);
  roundedBox(M.navy, 0, 2.54, 3.86, 2.74, 0.49, 0.10, 0.035, soft);
  label(M.art, 0, 2.54, 3.916, 2.66, 0.43, '+z', [0, 0, 512, 80]);
  for (const x of [-0.93, 0.93]) {
    box(M.navy, x, 2.17, 3.67, 0.12, 0.16, 0.26);
    roundedBox(M.brass, x, 2.16, 3.81, 0.16, 0.21, 0.10, 0.025, soft);
    box(M.butter, x, 2.16, 3.869, 0.105, 0.13, 0.022);
  }
  box(M.ivory, -0.94, 1.84, 3.68, 0.37, 0.22, 0.25);
  label(M.art, -0.94, 1.84, 3.811, 0.32, 0.16, '+z', [0, 216, 112, 40]);

  function displayWindow(x, z, y, w, h, scene, rotY = 0, overhang = false) {
    const first = allParts().length;
    box(M.navy, 0, y, 0, w + 0.15, h + 0.16, 0.12);
    label(M.art, 0, y, 0.066, w, h, '+z', scene);
    for (const s of [-1, 1]) {
      box(M.ivory, s * (w / 2 + 0.035), y, 0.08, 0.075, h + 0.17, 0.065);
      box(M.ivory, 0, y + s * (h / 2 + 0.035), 0.08, w + 0.17, 0.075, 0.065);
    }
    box(M.stone, 0, y - h / 2 - 0.115, 0.07, w + 0.26, 0.10, 0.25);
    box(M.ivory, 0, y + h * 0.30, 0.08, w, 0.035, 0.035);
    if (overhang) {
      const canopy = box(M.teal, 0, y + h / 2 + 0.21, 0.18, w + 0.30, 0.065, 0.48);
      transform(canopy, { rotX: 10, about: [0, y + h / 2 + 0.21, 0.18] });
      box(M.ivory, 0, y + h / 2 + 0.14, 0.40, w + 0.30, 0.12, 0.04);
      for (const sx of [-1, 1]) box(M.navy, sx * (w / 2 - 0.10), y + h / 2 + 0.04, 0.15, 0.035, 0.22, 0.30);
    }
    for (const part of allParts().slice(first)) transform(part, { rotY, move: [x, 0, z] });
  }
  displayWindow(-3.15, front + 0.055, 1.75, 1.57, 1.36, [0, 84, 194, 124], 0, true);
  displayWindow(3.15, front + 0.055, 1.75, 1.57, 1.36, [202, 84, 194, 124], 0, true);
  box(M.brass, 3.15, 3.13, front + 0.07, 0.59, 0.59, 0.15);
  label(M.art, 3.15, 3.13, front + 0.151, 0.53, 0.53, '+z', [323, 110, 56, 56]);
  box(M.navy, -3.15, 3.13, front + 0.06, 1.68, 0.37, 0.13);
  label(M.art, -3.15, 3.13, front + 0.131, 1.57, 0.28, '+z', [116, 216, 182, 40]);
  for (const side of [-1, 1]) {
    const angle = side * 48, a = angle * Math.PI / 180;
    displayWindow(Math.sin(a) * 2.075, lobbyZ + Math.cos(a) * 2.075, 1.59, 1.02, 1.16,
      side < 0 ? [0, 84, 194, 124] : [202, 84, 194, 124], angle);
  }

  function plainWindow(x, z, y, w, h, angle) {
    const first = allParts().length;
    box(M.navy, 0, y, 0, w + 0.14, h + 0.14, 0.075);
    decal(M.glass, 0, y, 0.043, w, h, '+z');
    for (const s of [-1, 1]) {
      box(M.ivory, s * (w / 2 + 0.032), y, 0.06, 0.07, h + 0.15, 0.06);
      box(M.ivory, 0, y + s * (h / 2 + 0.032), 0.06, w + 0.15, 0.07, 0.06);
    }
    box(M.ivory, 0, y, 0.064, 0.045, h, 0.035);
    box(M.ivory, 0, y - 0.16, 0.064, w, 0.035, 0.035);
    box(M.stone, 0, y - h / 2 - 0.10, 0.06, w + 0.24, 0.10, 0.17);
    for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, 0, z] });
  }
  for (const side of [-1, 1]) for (const z of [-2.46, -0.20]) plainWindow(side * (hallWidth / 2 + 0.02), z, 1.87, 1.28, 1.43, side * 90);
  for (const x of [-3.05, 3.05]) plainWindow(x, rear - 0.035, 1.53, 0.90, 1.16, 180);

  // Rear service entrance and readable wayfinding, with its own low threshold and light.
  box(M.ivory, 0.42, 1.27, rear - 0.04, 1.16, 2.18, 0.11);
  box(M.sage, 0.42, 1.25, rear - 0.105, 1.00, 2.10, 0.04);
  decal(M.glass, 0.42, 1.67, rear - 0.129, 0.66, 0.68, '-z');
  box(M.brass, 0.07, 1.13, rear - 0.15, 0.035, 0.20, 0.025);
  box(M.stone, 0.42, 0.09, rear - 0.12, 1.30, 0.18, 0.22);
  box(M.navy, 0.42, 2.59, rear - 0.06, 1.65, 0.34, 0.10);
  label(M.art, 0.42, 2.59, rear - 0.116, 1.56, 0.27, '-z', [302, 216, 210, 40]);
  box(M.navy, 1.22, 2.17, rear - 0.08, 0.16, 0.21, 0.12);
  box(M.butter, 1.22, 2.17, rear - 0.147, 0.10, 0.13, 0.025);

  // Downpipes, brackets and rooftop services remain inside the catalog footprint.
  for (const [x, z] of [[-4.60, front + 0.09], [4.60, front + 0.09], [-4.60, rear + 0.02], [4.60, rear + 0.02]]) {
    cylinder(M.steel, x, 1.96, z, 0.035, 3.54, { seg: 8, res: 4 });
    for (const y of [0.42, 1.90, 3.37]) box(M.navy, x, y, z, 0.09, 0.045, 0.10);
    box(M.steel, x, 3.76, z - 0.04, 0.08, 0.10, 0.16);
  }
  for (const z of [-2.95, -2.41]) box(M.steel, 4.58, 0.96, z, 0.20, 0.06, 0.07);
  box(M.ivory, 4.60, 1.28, -2.68, 0.23, 0.57, 0.78);
  cylinder(M.navy, 4.724, 1.28, -2.68, 0.20, 0.018, { axis: 'x', seg: 10, res: 2 });
  for (const y of [1.15, 1.23, 1.31, 1.39]) box(M.steel, 4.737, y, -2.68, 0.004, 0.016, 0.34);
  box(M.cream, 4.57, 1.94, -3.12, 0.06, 1.33, 0.07);
  box(M.stone, 3.20, 3.86, -2.69, 0.90, 0.10, 0.86);
  for (const x of [2.91, 3.49]) box(M.steel, x, 4.00, -2.69, 0.07, 0.24, 0.60);
  cylinder(M.teal, 3.20, 4.28, -2.69, 0.35, 0.58, { seg: 10, res: 2 });
  cylinder(M.steel, 3.20, 4.585, -2.69, 0.37, 0.05, { seg: 10, res: 2 });
  for (const y of [4.08, 4.43]) cylinder(M.steel, 3.20, y, -2.69, 0.355, 0.035, { seg: 10, res: 2 });
  for (const [x, z] of [[1.16, -0.85], [3.61, -0.75]]) {
    cylinder(M.steel, x, 3.98, z, 0.095, 0.34, { seg: 8, res: 2 });
    box(M.navy, x, 4.17, z, 0.27, 0.06, 0.27);
  }

  // A small preserved steam locomotive on rails repeats the original's front-left railway exhibit.
  const tx = -3.12, tz = 2.40;
  box(M.stone, tx, 0.10, tz, 1.97, 0.20, 1.00, { uv: 1.2 });
  for (let i = -3; i <= 3; i++) box(M.oak, tx + i * 0.25, 0.24, tz, 0.12, 0.08, 0.76);
  for (const dz of [-0.24, 0.24]) box(M.steel, tx, 0.30, tz + dz, 1.87, 0.06, 0.045);
  box(M.navy, tx, 0.66, tz, 1.48, 0.13, 0.50);
  cylinder(M.teal, tx + 0.20, 0.95, tz, 0.235, 0.83, { axis: 'x', seg: 12, res: 2 });
  cylinder(M.brass, tx + 0.64, 0.95, tz, 0.20, 0.055, { axis: 'x', seg: 10, res: 2 });
  box(M.teal, tx - 0.49, 1.03, tz, 0.42, 0.62, 0.53);
  for (const side of [-1, 1]) decal(M.glass, tx - 0.49, 1.14, tz + side * 0.27, 0.25, 0.25, side > 0 ? '+z' : '-z');
  roundedBox(M.navy, tx - 0.49, 1.37, tz, 0.59, 0.08, 0.68, 0.03, soft);
  cylinder(M.clay, tx + 0.42, 1.28, tz, 0.075, 0.31, { seg: 8, res: 2 });
  cylinder(M.brass, tx + 0.42, 1.445, tz, 0.10, 0.035, { seg: 8, res: 2 });
  for (const dx of [-0.51, 0.00, 0.51]) for (const side of [-1, 1]) {
    cylinder(M.charcoal, tx + dx, 0.48, tz + side * 0.275, 0.17, 0.055, { axis: 'z', seg: 10, res: 2 });
    cylinder(M.brass, tx + dx, 0.48, tz + side * 0.307, 0.065, 0.016, { axis: 'z', seg: 8, res: 2 });
  }
  for (const side of [-1, 1]) box(M.brass, tx, 0.48, tz + side * 0.325, 1.05, 0.035, 0.025);
  box(M.ivory, tx, 0.13, tz + 0.51, 1.38, 0.16, 0.035);
  label(M.art, tx, 0.13, tz + 0.532, 1.31, 0.13, '+z', [116, 216, 182, 40]);

  // A sheltered timber bench, planting, litter bin and visitor board make the forecourt lived-in.
  box(M.stone, 3.28, 0.04, 2.60, 1.94, 0.08, 0.90, { uv: 1.4 });
  for (const x of [2.71, 3.85]) for (const z of [2.43, 2.76]) box(M.navy, x, 0.28, z, 0.065, 0.40, 0.065);
  for (const z of [2.44, 2.60, 2.76]) box(M.oak, 3.28, 0.50, z, 1.60, 0.07, 0.13);
  for (const x of [2.71, 3.85]) box(M.navy, x, 0.71, 2.40, 0.06, 0.70, 0.07);
  for (const y of [0.75, 0.96]) box(M.oak, 3.28, y, 2.40, 1.60, 0.16, 0.07);
  for (const x of [2.50, 4.06]) {
    box(M.navy, x, 0.69, 2.61, 0.055, 0.055, 0.42);
    box(M.navy, x, 0.60, 2.78, 0.055, 0.14, 0.055);
  }

  function planter(x, z) {
    box(M.clay, x, 0.20, z, 0.47, 0.40, 0.46);
    box(M.ivory, x, 0.40, z, 0.51, 0.07, 0.50);
    box(M.charcoal, x, 0.443, z, 0.40, 0.025, 0.39);
    for (const [dx, dy, dz, mat] of [[-0.10, 0.63, 0, M.sage], [0.11, 0.67, 0.02, M.teal], [0, 0.78, -0.04, M.mint]]) {
      roundedBox(mat, x + dx, dy, z + dz, 0.21, 0.38, 0.20, 0.075, soft);
    }
    for (const [dx, top, mat] of [[-0.12, 1.01, blossom], [0.12, 0.97, M.butter]]) {
      box(M.sage, x + dx, top - 0.19, z + 0.015, 0.018, 0.38, 0.018);
      cylinder(mat, x + dx, top + 0.005, z + 0.015, 0.065, 0.025, { seg: 6, res: 2 });
    }
  }
  planter(-4.10, 3.05); planter(4.02, 3.30);
  box(M.stone, 4.10, 0.02, 1.95, 0.42, 0.04, 0.40);
  box(M.teal, 4.10, 0.38, 1.95, 0.38, 0.68, 0.37);
  box(M.navy, 4.10, 0.72, 1.95, 0.40, 0.06, 0.39);
  box(M.charcoal, 4.10, 0.58, 2.143, 0.24, 0.075, 0.018);
  box(M.stone, 2.50, 0.045, 3.45, 0.67, 0.09, 0.49);
  for (const x of [2.25, 2.75]) box(M.oak, x, 0.55, 3.45, 0.055, 1.01, 0.09);
  box(M.oak, 2.50, 0.80, 3.45, 0.64, 0.82, 0.09);
  label(M.art, 2.50, 0.80, 3.501, 0.55, 0.71, '+z', [404, 84, 108, 124]);

  return { materials, textures: [
    await plasterTexture(P.cream, { size: 256, seed: 46 }),
    await roofTexture(P.navy, { size: 256, rows: 7, seed: 47 }),
    await brickTexture(P.clay, { size: 256, rows: 8, mortar: P.cream, seed: 48 }),
    await concreteTexture(P.sand, { size: 128, seed: 49 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 50 }),
    await drawing(artwork, 512, 256),
  ], bake: { rays: 48, far: 0.90, strength: 0.42 } };
}
