// A neighbourhood surf shop: the original teal gable, shaded timber porch,
// oversized wave / board roof marker, palm and freestanding life ring.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, sidingTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

// glTF factors are linear; the shared palette and procedural images are sRGB.
// Convert the palette so flat details match their textured neighbours in-game.
const rgb = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const css = (c) => `rgb(${c.join(',')})`;
const FONT = 'WenQuanYi Zen Hei';

function patch(mat, x, y, z, w, h, facing, [u, v, tw, th]) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256,
    (u + tw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// Small convex / star-shaped outlines, extruded along z; separate side normals
// keep the surfboard rails and the wave crest crisp without many vertices.
function outline(mat, points, z, depth) {
  const positions = [], normals = [], uvs = [], indices = [];
  const center = points.reduce((a, p) => [a[0] + p[0] / points.length, a[1] + p[1] / points.length], [0, 0]);
  const add = (v, n, uv = [0, 0]) => { positions.push(...v); normals.push(...n); uvs.push(...uv); };
  for (const side of [-1, 1]) {
    const base = positions.length / 3;
    add([center[0], center[1], z + side * depth / 2], [0, 0, side]);
    points.forEach(([x, y]) => add([x, y, z + side * depth / 2], [0, 0, side], [x, y]));
    for (let i = 0; i < points.length; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % points.length;
      indices.push(...(side > 0 ? [base, a, b] : [base, b, a]));
    }
  }
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i], [a, b] = points[(i + 1) % points.length];
    const len = Math.hypot(a - x, b - y), n = [(b - y) / len, (x - a) / len, 0];
    const base = positions.length / 3;
    for (const [px, py, dz] of [[x, y, -1], [a, b, -1], [a, b, 1], [x, y, 1]]) add([px, py, z + dz * depth / 2], n, [px, py]);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

function board(M, color, x, bottom, z, w, h, lean = 0) {
  const start = allParts().length;
  const shape = (width, height, floor) => [
    [-0.29, 0], [0.29, 0], [0.46, 0.10], [0.5, 0.39], [0.45, 0.73],
    [0.24, 0.94], [0, 1], [-0.24, 0.94], [-0.45, 0.73], [-0.5, 0.39], [-0.46, 0.10],
  ].map(([a, b]) => [x + a * width, floor + b * height]);
  outline(M.ivory, shape(w, h, bottom), z, 0.075);
  for (const s of [-1, 1]) {
    outline(color, shape(w * 0.81, h * 0.945, bottom + 0.025), z + s * 0.039, 0.004);
    box(M.ivory, x, bottom + h * 0.46, z + s * 0.043, 0.022, h * 0.67, 0.004);
    box(M.navy, x, bottom + h * 0.2, z + s * 0.047, w * 0.51, 0.055, 0.004);
  }
  const parts = allParts().slice(start);
  if (lean) parts.forEach((p) => transform(p, { rotZ: lean, about: [x, bottom, z] }));
  // Keep the actual tail resting on the rack after leaning.
  const low = Math.min(...parts.map((p) => p.box.min[1]));
  parts.forEach((p) => transform(p, { move: [0, bottom - low, 0] }));
}

function leaf(mat, origin, angle, length, width, lift = 0.12, drop = 0.18, samples = [0, 0.20, 0.44, 0.69, 0.87, 1]) {
  const a = angle * Math.PI / 180, dir = [Math.cos(a), Math.sin(a)], side = [-dir[1], dir[0]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const s of [-1, 1]) {
    const base = positions.length / 3;
    for (const t of samples) {
      const breadth = Math.sin(Math.PI * t) * width * (t > 0.65 ? 0.82 : 1);
      for (const k of [-1, 0, 1]) {
        const y = origin[1] + Math.sin(Math.PI * t) * lift - t * t * drop + (k === 0 ? 0.026 : 0);
        positions.push(origin[0] + dir[0] * length * t + side[0] * breadth * k,
          y - (s < 0 ? 0.009 : 0), origin[2] + dir[1] * length * t + side[1] * breadth * k);
        normals.push(0, s, 0); uvs.push(t, (k + 1) / 2);
      }
    }
    for (let i = 0; i < samples.length - 1; i++) for (let k = 0; k < 2; k++) {
      const a = base + i * 3 + k, b = a + 1, c = a + 4, d = a + 3;
      indices.push(...(s > 0 ? [a, c, d, a, b, c] : [a, d, c, a, c, b]));
    }
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min, max } });
}

function lifeRing(M, x, y, z) {
  const seg = 16, ro = 0.35, ri = 0.225, depth = 0.095;
  for (let i = 0; i < seg; i++) {
    const mat = i % 4 === 0 ? M.clay : M.ivory, a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
    const positions = [], normals = [], uvs = [], indices = [];
    const at = (r, t, dz) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z + dz];
    const quad = (points, ns) => {
      const base = positions.length / 3;
      points.forEach((p, k) => { positions.push(...p); normals.push(...ns[k]); uvs.push(k % 2, k > 1 ? 1 : 0); });
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    quad([at(ri, a, depth / 2), at(ro, a, depth / 2), at(ro, b, depth / 2), at(ri, b, depth / 2)], Array(4).fill([0, 0, 1]));
    quad([at(ri, b, -depth / 2), at(ro, b, -depth / 2), at(ro, a, -depth / 2), at(ri, a, -depth / 2)], Array(4).fill([0, 0, -1]));
    for (const [r, s] of [[ro, 1], [ri, -1]]) {
      const front = [at(r, a, -depth / 2), at(r, b, -depth / 2), at(r, b, depth / 2), at(r, a, depth / 2)];
      const ns = [a, b, b, a].map((t) => [Math.cos(t) * s, Math.sin(t) * s, 0]);
      if (s < 0) { front.reverse(); ns.reverse(); }
      quad(front, ns);
    }
    const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
    allParts().push({ material: mat, positions, normals, uvs, indices, box: { min, max } });
  }
}

async function textures() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const main = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="144">
    <rect width="512" height="144" rx="12" fill="${css(P.ivory)}"/>
    <rect x="7" y="7" width="498" height="130" rx="9" fill="none" stroke="${css(P.teal)}" stroke-width="4"/>
    <path d="M22 83 Q36 51 54 65 Q65 75 52 85 Q65 63 82 80 L82 94 L22 94Z" fill="${css(P.teal)}"/>
    <text x="288" y="66" font-family="${FONT}" font-weight="bold" font-size="58" text-anchor="middle" fill="${css(P.navy)}">파도 서핑 숍</text>
    <text x="256" y="113" font-family="${FONT}" font-size="28" text-anchor="middle" fill="${css(P.charcoal)}">하와이안 해변 오두막</text>
  </svg>`, 512, 144);
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    <image x="0" y="0" width="128" height="160" preserveAspectRatio="none" xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}"/>
    <rect x="9" y="27" width="110" height="112" rx="3" fill="${css(P.navy)}"/>
    <path d="M17 116 Q9 38 26 35 Q43 38 35 116Z" fill="${css(P.peach)}" stroke="${css(P.ivory)}" stroke-width="3"/>
    <path d="M44 116 Q37 49 52 45 Q68 49 60 116Z" fill="${css(P.butter)}" stroke="${css(P.ivory)}" stroke-width="3"/>
    <path d="M24 46 L26 103 M51 56 L52 103" stroke="${css(P.ivory)}" stroke-width="2"/>
    <rect x="67" y="60" width="45" height="5" fill="${css(WOODS.oak.base)}"/>
    <rect x="67" y="94" width="45" height="5" fill="${css(WOODS.oak.base)}"/>
    <path d="M73 58L77 41L84 58Z M89 58L97 39L101 58Z" fill="${css(P.mint)}"/>
    <rect x="71" y="79" width="17" height="12" rx="2" fill="${css(P.blush)}"/>
    <rect x="90" y="79" width="19" height="12" rx="2" fill="${css(P.butter)}"/>
    <rect x="69" y="109" width="12" height="24" rx="2" fill="${css(P.ivory)}"/>
    <rect x="85" y="115" width="21" height="18" rx="2" fill="${css(P.mint)}"/>
    <rect x="5" y="134" width="118" height="10" fill="${css(WOODS.oak.base)}"/>
    <path d="M2 60L57 4H70L6 80Z M65 155L128 81V93L78 155Z" fill="${css(P.white)}" opacity=".22"/>
    <rect x="128" width="128" height="128" fill="${css(P.navy)}"/>
    <rect x="133" y="5" width="118" height="118" rx="4" fill="none" stroke="${css(P.cream)}" stroke-width="2"/>
    <text x="192" y="30" text-anchor="middle" font-family="${FONT}" font-size="24" fill="${css(P.butter)}">서핑 교실</text>
    <path d="M145 43Q159 32 173 43T201 43T229 43" fill="none" stroke="${css(P.mint)}" stroke-width="3"/>
    <text x="192" y="65" text-anchor="middle" font-family="${FONT}" font-size="16" fill="${css(P.ivory)}">강습 · 보드 대여</text>
    <text x="192" y="91" text-anchor="middle" font-family="${FONT}" font-size="18" fill="${css(P.ivory)}">매일 10–18시</text>
    <text x="192" y="113" text-anchor="middle" font-family="${FONT}" font-size="13" fill="${css(P.peach)}">처음 타도 괜찮아!</text>
    <rect x="128" y="128" width="128" height="48" fill="${css(P.teal)}"/>
    <text x="192" y="161" text-anchor="middle" font-family="${FONT}" font-size="30" fill="${css(P.ivory)}">영업중</text>
    <rect x="128" y="176" width="128" height="40" fill="${css(P.navy)}"/>
    <text x="192" y="207" text-anchor="middle" font-family="${FONT}" font-size="31" fill="${css(P.ivory)}">24-8</text>
    <rect x="128" y="216" width="128" height="40" fill="${css(P.mint)}"/>
    <text x="192" y="244" text-anchor="middle" font-family="${FONT}" font-size="21" fill="${css(P.navy)}">분리수거</text>
    <rect y="160" width="128" height="96" fill="${css(P.cream)}"/>
    <path d="M13 190Q29 171 45 190T77 190T109 190" fill="none" stroke="${css(P.teal)}" stroke-width="6"/>
    <text x="64" y="221" text-anchor="middle" font-family="${FONT}" font-size="20" fill="${css(P.navy)}">좋은 파도</text>
    <text x="64" y="244" text-anchor="middle" font-family="${FONT}" font-size="16" fill="${css(P.charcoal)}">좋은 하루</text>
  </svg>`, 256, 256);
  return [await sidingTexture(P.teal, { size: 256, boards: 8 }),
    await woodTexture('oak', { size: 256 }), await roofTexture(P.butter, { size: 256, rows: 6 }), glass, main, atlas];
}

export default async function make(row) {
  const materials = [
    { name: 'Weathered teal lap siding', texture: 0 }, { name: 'Oiled oak porch', texture: 1 },
    { name: 'Honey shingles', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Original Korean surf shop sign', texture: 4 }, { name: 'Shop display and neighbourhood labels', texture: 5 },
  ];
  const M = { siding: 0, wood: 1, roof: 2, glass: 3, sign: 4, art: 5 };
  for (const name of ['ivory', 'navy', 'sage', 'mint', 'peach', 'butter', 'clay', 'steel', 'charcoal', 'sand', 'teal']) {
    M[name] = materials.push({ name, color: rgb(P[name]) }) - 1;
  }
  M.bark = materials.push({ name: 'Palm trunk', color: rgb(WOODS.walnut.base) }) - 1;

  // Original offset cabin, sand lot and timber deck. The lot fixes the exact
  // catalog footprint; all decorations stay inside it.
  roundedBox(M.sand, 0, 0.09, 0, row.w, 0.18, row.d, 0.055, { seg: 1, res: 8 });
  box(M.wood, -0.75, 0.23, 0.04, 3.44, 0.10, 4.64, { uv: 1.6 });
  box(M.siding, -0.75, 1.57, -0.19, 3.02, 2.58, 3.22, { uv: 1.6, res: 0.75 });
  for (const x of [-2.265, 0.765]) for (const z of [-1.805, 1.425]) box(M.ivory, x, 1.57, z, 0.085, 2.58, 0.085);
  for (const y of [0.37, 1.97, 2.80]) {
    for (const x of [-2.275, 0.775]) box(M.ivory, x, y, -0.19, 0.055, 0.055, 3.28);
    box(M.ivory, -0.75, y, -1.824, 3.08, 0.055, 0.04);
  }

  // Teal front/back gables with golden shingles, a ridge cap and timber fascias.
  prism(M.roof, M.siding, -0.75, 2.87, -0.19, 3.46, 3.66, 1.08,
    { ridge: 'z', slab: 0.085, uv: 1.5, res: 0.7 });
  box(M.wood, -0.75, 3.986, -0.19, 0.115, 0.095, 3.72);
  const roofAngle = Math.atan2(1.08, 1.73) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    for (const z of [-2.035, 1.655]) {
      const p = box(M.wood, -0.75 + s * 0.865, 3.41, z, Math.hypot(1.73, 1.08), 0.075, 0.065);
      transform(p, { rotZ: -s * roofAngle, about: [-0.75 + s * 0.865, 3.41, z] });
    }
    box(M.ivory, -0.75 + s * 1.72, 2.855, -0.19, 0.075, 0.10, 3.69);
  }

  // The porch remains open on the left; a small glazed entrance projects to
  // the catalog entrance, x=0, z=+2.4, instead of hiding at the back of the porch.
  box(M.siding, 0, 1.30, 1.88, 1.10, 2.04, 1.02, { uv: 1.6 });
  for (const x of [-0.54, 0.54]) box(M.wood, x, 1.32, 2.35, 0.09, 2.12, 0.09);
  box(M.wood, 0, 2.34, 2.35, 1.17, 0.10, 0.09);
  box(M.wood, 0, 1.33, 2.365, 0.96, 2.00, 0.055);
  decal(M.glass, 0, 1.46, 2.394, 0.79, 1.40, '+z');
  for (const x of [-0.414, 0.414]) box(M.ivory, x, 1.46, 2.395, 0.035, 1.48, 0.008);
  for (const y of [0.73, 2.19]) box(M.ivory, 0, y, 2.395, 0.865, 0.035, 0.008);
  box(M.navy, 0, 0.495, 2.395, 0.80, 0.27, 0.008);
  box(M.steel, 0, 1.12, 2.396, 0.64, 0.045, 0.008);
  patch(M.art, 0, 1.66, 2.399, 0.42, 0.1575, '+z', [128, 128, 128, 48]);
  box(M.ivory, 0, 0.275, 2.31, 1.17, 0.11, 0.18);
  box(M.sand, 0, 0.205, 2.29, 1.32, 0.05, 0.22);
  // Two shallow porch treads connect the deck to the entrance edge.
  box(M.sand, -1.43, 0.205, 2.29, 1.18, 0.05, 0.22);
  box(M.wood, -1.43, 0.255, 2.20, 1.12, 0.05, 0.22);

  // Porch columns, braces and a striped sun canopy behind the Korean fascia.
  for (const x of [-2.20, 0.78]) {
    box(M.wood, x, 1.34, 2.23, 0.105, 2.12, 0.105);
    box(M.ivory, x, 0.39, 2.23, 0.15, 0.22, 0.15);
    for (const s of [-1, 1]) {
      const p = box(M.wood, x + s * 0.11, 2.30, 2.23, 0.055, 0.32, 0.06);
      transform(p, { rotZ: -s * 42, about: [x + s * 0.11, 2.30, 2.23] });
    }
  }
  for (let i = 0; i < 10; i++) {
    const p = box(i % 2 ? M.ivory : M.butter, -2.41 + (i + 0.5) * 0.332, 2.56, 1.88, 0.332, 0.065, 0.99);
    transform(p, { rotX: 10, about: [-0.75, 2.56, 1.88] });
  }
  roundedBox(M.wood, -0.75, 2.645, 2.348, 3.37, 0.49, 0.085, 0.025, { seg: 1, res: 8 });
  decal(M.sign, -0.75, 2.645, 2.392, 3.22, 0.44, '+z');

  // A real stocked display, drawn into opaque glass, plus framed side/rear panes.
  const window = (x, y, z, w, h, face, stocked = false) => {
    const side = face.endsWith('x'), s = face.startsWith('-') ? -1 : 1;
    const panel = (mat, a, b, depth, ww, hh, dd) => side
      ? box(mat, depth, b, a, dd, hh, ww) : box(mat, a, b, depth, ww, hh, dd);
    const u = side ? z : x, depth = side ? x : z;
    panel(M.navy, u, y, depth, w + 0.12, h + 0.12, 0.045);
    decal(M.glass, x + (side ? s * 0.027 : 0), y, z + (side ? 0 : s * 0.027), w, h, face);
    if (stocked) patch(M.art, x + (side ? s * 0.029 : 0), y, z + (side ? 0 : s * 0.029), w, h, face, [0, 0, 128, 160]);
    for (const a of [u - w / 2 - 0.025, u + w / 2 + 0.025]) panel(M.ivory, a, y, depth + s * 0.04, 0.055, h + 0.13, 0.065);
    for (const yy of [y - h / 2 - 0.025, y + h / 2 + 0.025]) panel(M.ivory, u, yy, depth + s * 0.04, w + 0.16, 0.055, 0.065);
    panel(M.wood, u, y - h / 2 - 0.085, depth + s * 0.075, w + 0.25, 0.065, 0.18);
    if (!stocked) panel(M.ivory, u, y, depth + s * 0.045, 0.04, h, 0.055);
  };
  window(-1.40, 1.40, 1.455, 1.08, 1.26, '+z', true);
  window(0.805, 1.44, 0.16, 0.89, 1.02, '+x', true);
  window(-2.305, 1.50, 0.05, 0.92, 0.92, '-x');
  window(-2.305, 1.50, -1.13, 0.65, 0.92, '-x');
  window(-0.20, 1.52, -1.845, 1.13, 0.98, '-z');
  // A second striped hood shades the side merchandise window. Its two knee
  // brackets meet the wall and the underside of the hood.
  for (let i = 0; i < 6; i++) {
    const p = box(i % 2 ? M.ivory : M.teal, 1.005, 2.14, -0.46 + (i + 0.5) * 0.205, 0.46, 0.045, 0.205);
    transform(p, { rotZ: -12, about: [1.005, 2.14, 0.155] });
  }
  box(M.wood, 1.234, 2.09, 0.155, 0.055, 0.08, 1.27);
  for (const z of [-0.36, 0.67]) {
    const p = box(M.wood, 0.968, 1.99, z, 0.045, 0.33, 0.045);
    transform(p, { rotZ: -49, about: [0.968, 1.99, z] });
  }
  // Gable louvres and a small inspirational shop poster beside the rear window.
  for (const z of [1.44, -1.825]) {
    box(M.navy, -0.75, 3.22, z, 0.48, 0.32, 0.045);
    for (let i = 0; i < 4; i++) box(M.ivory, -0.75, 3.10 + i * 0.08, z + (z > 0 ? 0.03 : -0.03), 0.50, 0.027, 0.07);
  }
  patch(M.art, 0.81, 1.34, -1.12, 0.47, 0.353, '+x', [0, 160, 128, 96]);

  // Door lamp and address plate, both fixed to the right porch column.
  box(M.navy, 0.78, 2.03, 2.285, 0.18, 0.34, 0.05);
  roundedBox(M.butter, 0.78, 2.08, 2.337, 0.14, 0.18, 0.09, 0.025, { seg: 1, res: 8 });
  box(M.navy, 0.78, 2.19, 2.337, 0.21, 0.055, 0.12);
  patch(M.art, 0.78, 1.78, 2.293, 0.28, 0.0875, '+z', [128, 176, 128, 40]);

  // Two rental longboards on a substantial timber rack, by the display window.
  box(M.wood, -1.95, 0.36, 1.84, 0.76, 0.12, 0.40);
  for (const x of [-2.23, -1.64]) box(M.wood, x, 0.85, 1.68, 0.055, 1.14, 0.065);
  box(M.wood, -1.94, 1.23, 1.68, 0.73, 0.075, 0.08);
  board(M, M.clay, -2.13, 0.42, 1.86, 0.30, 1.57, 4);
  board(M, M.butter, -1.78, 0.42, 1.87, 0.30, 1.43, -4);

  // Familiar tall roof marker: cream plinth, ocean-blue wave and two boards.
  box(M.ivory, -0.75, 3.835, -0.20, 1.78, 0.65, 1.13);
  roundedBox(M.navy, -0.75, 4.245, -0.20, 1.75, 0.17, 1.05, 0.035, { seg: 1, res: 8 });
  const wave = [[-0.69, 0], [0.58, 0], [0.58, 0.26], [0.29, 0.31], [0.17, 0.45],
    [0.22, 0.59], [0.36, 0.67], [0.49, 0.65], [0.42, 0.84], [0.20, 0.97],
    [-0.11, 1], [-0.40, 0.87], [-0.59, 0.64], [-0.69, 0.30]];
  outline(M.teal, wave.map(([x, y]) => [x - 0.86, y + 4.33]), -0.20, 0.68);
  const foam = [[-0.64, 0.62], [-0.40, 0.90], [-0.10, 1.03], [0.20, 1], [0.44, 0.88],
    [0.53, 0.68], [0.44, 0.64], [0.36, 0.76], [0.15, 0.84], [-0.08, 0.84], [-0.32, 0.74], [-0.51, 0.51]].reverse();
  for (const s of [-1, 1]) outline(M.ivory, foam.map(([x, y]) => [x - 0.86, y + 4.33]), -0.20 + s * 0.344, 0.008);
  board(M, M.clay, -0.42, 4.33, -0.26, 0.32, row.h - 4.33);
  board(M, M.butter, -0.02, 4.33, -0.21, 0.30, 1.32);

  // Original right-hand palm, now with curved fronds and a segmented trunk.
  for (let i = 0; i < 5; i++) {
    const x = 1.79 - i * 0.025, y = 0.18 + (i + 0.5) * 0.66;
    const p = cylinder(M.bark, x, y, -0.76, 0.125 - i * 0.009, 0.68, { seg: 8, res: 2 });
    transform(p, { rotZ: -2.2, about: [x, y, -0.76] });
    cylinder(M.wood, x, y + 0.245, -0.76, 0.13 - i * 0.009, 0.035, { seg: 8, res: 2 });
  }
  for (let i = 0; i < 7; i++) {
    const angle = i * 360 / 7, radians = angle * Math.PI / 180, len = i === 0 ? 0.84 : 0.98;
    const color = i % 2 ? M.sage : M.mint;
    leaf(color, [1.69, 3.49, -0.76], angle, len, 0.065, 0.18, 0.20);
    for (const t of [0.28, 0.50, 0.72]) for (const s of [-1, 1]) {
      const origin = [1.69 + Math.cos(radians) * len * t,
        3.49 + Math.sin(Math.PI * t) * 0.18 - t * t * 0.20,
        -0.76 + Math.sin(radians) * len * t];
      leaf(color, origin, angle + s * 58, 0.27 * (1 - 0.45 * t), 0.046, 0.025, 0.075, [0, 0.5, 1]);
    }
  }
  for (const [dx, dz] of [[-0.08, 0], [0.07, 0.055], [0, -0.09]]) cylinder(M.bark, 1.69 + dx, 3.38, -0.76 + dz, 0.085, 0.15, { seg: 8, res: 2 });

  // The original ring sign, readable at street distance, on its own weighted foot.
  box(M.ivory, 1.75, 0.25, 0.99, 0.57, 0.14, 0.52);
  box(M.wood, 1.75, 0.96, 0.91, 0.10, 1.28, 0.10);
  lifeRing(M, 1.75, 1.18, 1.02);
  box(M.navy, 1.75, 1.49, 0.985, 0.06, 0.12, 0.12);

  // A-frame surf lesson board to the right of the unobstructed entrance.
  for (const s of [-1, 1]) for (const x of [1.11, 1.69]) {
    const p = box(M.wood, x, 0.6836, 1.91 + s * 0.12, 0.055, 1.02, 0.06);
    transform(p, { rotX: -s * 13, about: [x, 0.6836, 1.91 + s * 0.12] });
  }
  const menuStart = allParts().length;
  box(M.wood, 1.40, 0.82, 2.0285, 0.70, 0.82, 0.065);
  patch(M.art, 1.40, 0.82, 2.0625, 0.61, 0.715, '+z', [128, 0, 128, 128]);
  allParts().slice(menuStart).forEach((p) => transform(p, { rotX: -13, about: [1.40, 0.82, 2.0285] }));
  box(M.wood, 1.40, 1.20, 1.91, 0.73, 0.065, 0.20);

  // Side bench; each back slat is fixed to a leg rather than left hovering.
  for (const z of [-0.40, 0.34]) {
    box(M.navy, 2.07, 0.39, z, 0.37, 0.42, 0.075);
    box(M.navy, 2.25, 0.72, z, 0.055, 1.08, 0.055);
  }
  for (const x of [1.91, 2.05, 2.19]) box(M.wood, x, 0.62, -0.03, 0.12, 0.055, 1.04);
  for (const y of [0.91, 1.10]) box(M.wood, 2.25, y, -0.03, 0.06, 0.14, 1.04);

  // Bracket-mounted rear AC, service pipe, eaves, drainpipes and roof vent.
  box(M.ivory, -1.65, 1.10, -2.05, 0.77, 0.53, 0.34);
  for (const x of [-1.93, -1.37]) {
    box(M.navy, x, 0.78, -2.02, 0.045, 0.17, 0.38);
    box(M.navy, x, 0.91, -1.84, 0.045, 0.36, 0.045);
  }
  cylinder(M.navy, -1.77, 1.11, -2.227, 0.184, 0.018, { axis: 'z', seg: 12, res: 2 });
  cylinder(M.steel, -1.77, 1.11, -2.241, 0.056, 0.018, { axis: 'z', seg: 8, res: 2 });
  for (let i = -2; i <= 2; i++) box(M.steel, -1.77 + i * 0.058, 1.11, -2.251, 0.012, 0.30 - Math.abs(i) * 0.04, 0.012);
  for (let i = 0; i < 4; i++) box(M.steel, -1.40, 0.98 + i * 0.065, -2.227, 0.15, 0.016, 0.02);
  box(M.ivory, -1.20, 0.98, -1.872, 0.04, 0.90, 0.06);
  for (const x of [-2.30, 0.82]) {
    cylinder(M.ivory, x, 1.61, -1.85, 0.035, 2.38, { seg: 8, res: 3 });
    for (const y of [0.62, 1.72, 2.68]) box(M.steel, x, y, -1.85, 0.10, 0.025, 0.085);
    box(M.ivory, x, 0.43, -1.96, 0.07, 0.07, 0.24);
  }
  cylinder(M.steel, -1.39, 3.72, -1.16, 0.095, 0.46, { seg: 8, res: 2 });
  cylinder(M.navy, -1.39, 3.965, -1.16, 0.16, 0.07, { seg: 8, res: 2 });

  // Outdoor salt-water rinse: a wall-mounted riser, shower head and grated tray.
  // The tray rests on the lot and the brackets connect the pipe to the siding.
  box(M.steel, 1.055, 0.205, -1.36, 0.51, 0.05, 0.46);
  for (let i = 0; i < 3; i++) box(M.navy, 1.055, 0.232, -1.49 + i * 0.13, 0.41, 0.009, 0.025);
  cylinder(M.steel, 0.846, 1.34, -1.36, 0.023, 2.02, { seg: 8, res: 3 });
  for (const y of [0.64, 1.96]) box(M.navy, 0.809, y, -1.36, 0.10, 0.04, 0.085);
  cylinder(M.steel, 0.958, 2.35, -1.36, 0.023, 0.24, { axis: 'x', seg: 8, res: 2 });
  cylinder(M.navy, 1.066, 2.319, -1.36, 0.083, 0.035, { seg: 8, res: 2 });
  box(M.teal, 0.878, 1.06, -1.36, 0.085, 0.055, 0.15);

  // Potted tropical greenery and a rear recycling bin.
  const plant = (x, z, floor, radius) => {
    cylinder(M.clay, x, floor + 0.14, z, radius, 0.28, { seg: 10, res: 2 });
    cylinder(M.sand, x, floor + 0.275, z, radius + 0.025, 0.055, { seg: 10, res: 2 });
    cylinder(M.bark, x, floor + 0.305, z, radius * 0.82, 0.022, { seg: 8, res: 2 });
    for (let i = 0; i < 5; i++) leaf(i % 2 ? M.sage : M.mint, [x, floor + 0.31, z], i * 72, radius * 1.32, radius * 0.36, 0.35, -0.20);
  };
  plant(-2.31, 2.05, 0.28, 0.15);
  plant(0.97, -2.02, 0.18, 0.16);
  roundedBox(M.mint, 1.75, 0.48, -1.89, 0.42, 0.60, 0.42, 0.035, { seg: 1, res: 8 });
  box(M.navy, 1.75, 0.80, -1.89, 0.46, 0.055, 0.46);
  box(M.navy, 1.75, 0.85, -1.89, 0.16, 0.04, 0.055);
  patch(M.art, 1.75, 0.51, -2.103, 0.33, 0.103, '-z', [128, 216, 128, 40]);

  return { materials, textures: await textures(), bake: { rays: 48, far: 1.05, strength: 0.45 } };
}
