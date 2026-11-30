// Two-storey neighbourhood clubhouse, its roof-top golf ball and flag, and the original side putting lane.
// The only outer extents are the 5.2 x 4.8 base and the 5.9 m flagpole; the entrance faces +z at (0, 2.4).
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
// glTF factors are linear; preserve the palette's intended sRGB appearance alongside the textures.
const rgba = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, rgb(value)]));
const M = { wall: 0, brick: 1, wood: 2, glass: 3, sign: 4, art: 5, mint: 6, teal: 7, sage: 8,
  cream: 9, ivory: 10, brass: 11, clay: 12, sky: 13, steel: 14, dark: 15, butter: 16, blush: 17, sand: 18 };
const bounds = (positions) => ({
  min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
});

function sphere(material, x, y, z, radius, { segments = 12, rings = 8, region } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  const r = region || [0, 0, 1, 1];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= segments; i++) {
    const t = j / rings * Math.PI, a = i / segments * Math.PI * 2;
    const n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    positions.push(x + radius * n[0], y + radius * n[1], z + radius * n[2]);
    normals.push(...n); uvs.push(r[0] + i / segments * r[2], r[1] + j / rings * r[3]);
    if (j < rings && i < segments) {
      const a0 = j * (segments + 1) + i, b = a0 + segments + 1;
      indices.push(a0, a0 + 1, b + 1, a0, b + 1, b);
    }
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

function hoop(x, y, z) {
  const outer = 0.69, inner = 0.47, depth = 0.28, seg = 20;
  for (const surface of ['front', 'back', 'outer', 'inner']) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i <= seg; i++) for (let edge = 0; edge < 2; edge++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const face = surface === 'front' || surface === 'back';
      const radius = face ? (edge ? outer : inner) : surface === 'outer' ? outer : inner;
      const zz = face ? (surface === 'front' ? depth / 2 : -depth / 2) : (edge ? depth / 2 : -depth / 2);
      positions.push(x + radius * c, y + radius * s, z + zz);
      normals.push(...(face ? [0, 0, surface === 'front' ? 1 : -1] : [c * (surface === 'outer' ? 1 : -1), s * (surface === 'outer' ? 1 : -1), 0]));
      uvs.push(i / seg, edge);
      if (i < seg && !edge) {
        const n = i * 2, flip = surface === 'front' || surface === 'inner';
        indices.push(...(flip ? [n, n + 1, n + 3, n, n + 3, n + 2] : [n, n + 3, n + 1, n, n + 2, n + 3]));
      }
    }
    const part = { material: surface === 'outer' ? M.clay : M.butter,
      positions, normals, uvs, indices, box: bounds(positions) };
    allParts().push(part);
    transform(part, { rotY: 90, about: [x, y, z] });
  }
}

function art(x, y, z, w, h, region, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((v, i) => (i % 2 ? region[1] + v * region[3] : region[0] + v * region[2]));
  return part;
}

function windowFront(x, y, z, width, height, display = false, back = false) {
  const direction = back ? -1 : 1, face = back ? '-z' : '+z';
  box(M.wood, x, y, z, width + 0.12, height + 0.12, 0.10);
  decal(M.glass, x, y, z + direction * 0.052, width, height, face);
  for (const side of [-1, 1]) box(M.ivory, x + side * (width / 2 + 0.025), y, z + direction * 0.066, 0.05, height + 0.06, 0.04);
  for (const side of [-1, 1]) box(M.ivory, x, y + side * (height / 2 + 0.025), z + direction * 0.066, width + 0.10, 0.05, 0.04);
  box(M.teal, x, y, z + direction * 0.075, 0.033, height, 0.035);
  box(M.sand, x, y - height / 2 - 0.085, z + direction * 0.08, width + 0.21, 0.09, 0.20);
  if (display) art(x, y - height * 0.12, z + direction * 0.079, width * 0.87, height * 0.72,
    display === 'room' ? [0.5, 0, 0.5, 0.5] : [0, 0, 0.5, 0.5], face);
}

function plant(x, z, radius = 0.15, base = 0.12) {
  cylinder(M.clay, x, base + 0.15, z, radius, 0.30, { seg: 8, res: 2 });
  cylinder(M.sand, x, base + 0.285, z, radius + 0.025, 0.055, { seg: 8, res: 2 });
  box(M.wood, x, base + 0.40, z, 0.035, 0.23, 0.035);
  sphere(M.sage, x, base + 0.54, z, radius + 0.075, { segments: 8, rings: 4 });
  sphere(M.mint, x + 0.06, base + 0.63, z, radius * 0.72, { segments: 8, rings: 4 });
}

function signSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="${C.teal}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${C.butter}" stroke-width="3"/>
    <circle cx="42" cy="55" r="22" fill="${C.ivory}"/><path d="M43 73V28l22 8-22 9" fill="${C.butter}" stroke="${C.teal}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
      <text x="282" y="53" font-size="42">미니어처 가든</text>
      <text x="282" y="97" font-size="30">&amp; 야외 미니골프 클럽</text>
    </g></svg>`;
}

function atlasSvg() {
  let dimples = '';
  for (let row = 0; row < 8; row++) for (let col = 0; col < 12; col++) {
    const x = col * 11 + (row % 2 ? 5 : 0), y = 181 + row * 10;
    dimples += `<circle cx="${x}" cy="${y}" r="2.5" fill="${C.steel}"/><circle cx="${x + 0.8}" cy="${y - 0.6}" r="1.7" fill="${C.white}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><clipPath id="ball"><rect x="0" y="176" width="128" height="80"/></clipPath></defs>
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect width="128" height="128" fill="${C.sky}"/><rect x="128" width="128" height="128" fill="${C.sky}"/>
    <path d="M0 88H128V128H0 M128 89H256V128H128" fill="${C.sand}"/>
    <path d="M7 2V79 M121 2V79 M135 2V75 M249 2V75" stroke="${C.cream}" stroke-width="13"/>
    <path d="M7 105H122 M137 106H248" stroke="${rgb(WOODS.oak.base)}" stroke-width="7"/>
    <rect x="26" y="66" width="22" height="35" rx="7" fill="${C.teal}"/>
    <rect x="72" y="71" width="22" height="30" rx="7" fill="${C.clay}"/>
    <path d="M31 70L25 33H38 M38 69L44 40H56 M78 73L74 42H85 M86 72L94 33H104" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <circle cx="60" cy="99" r="5" fill="${C.white}"/><circle cx="109" cy="99" r="5" fill="${C.butter}"/>
    <rect x="153" y="72" width="35" height="31" fill="${C.cream}"/><path d="M148 72L170 49 193 72Z" fill="${C.clay}"/>
    <rect x="166" y="82" width="9" height="21" fill="${C.teal}"/><rect x="154" y="82" width="8" height="8" fill="${C.sky}"/>
    <rect x="215" y="82" width="19" height="21" fill="${C.clay}"/><path d="M223 83V55" stroke="${C.teal}" stroke-width="4"/>
    <circle cx="217" cy="62" r="12" fill="${C.sage}"/><circle cx="229" cy="51" r="11" fill="${C.mint}"/>
    <path d="M16 18L61 3 M27 39L102 14 M143 30L185 5 M177 51L236 13" stroke="${C.white}" stroke-opacity=".40" stroke-width="7"/>
    <rect x="0" y="128" width="64" height="48" rx="4" fill="${C.teal}"/>
    <rect x="64" y="128" width="64" height="48" rx="4" fill="${C.navy}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
      <text x="32" y="158" font-size="17">영업중</text><text x="96" y="159" font-size="22">24-6</text>
    </g>
    <rect x="128" y="128" width="128" height="128" fill="${C.teal}"/>
    <rect x="133" y="133" width="118" height="118" rx="6" fill="none" stroke="${C.butter}" stroke-width="2"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
      <text x="192" y="154" font-size="16">이용안내</text><text x="192" y="178" font-size="18">9 HOLES</text>
      <text x="192" y="200" font-size="13">퍼터 · 공 대여</text><text x="192" y="223" font-size="13">가족과 함께</text>
    </g><path d="M170 237H213L207 231 M213 237L207 243" fill="none" stroke="${C.butter}" stroke-width="3"/>
    <rect x="0" y="176" width="128" height="80" fill="${C.white}"/><g clip-path="url(#ball)">${dimples}</g>
  </svg>`;
}

export default async function make(row) {
  const materials = [
    { name: 'Warm cream rendered walls', texture: 0 }, { name: 'Clay brick ground storey', texture: 1 },
    { name: 'Oak trim and street furniture', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Korean club signboard', texture: 4 }, { name: 'Club displays, labels and golf-ball dimples', texture: 5 },
    ...['mint', 'teal', 'sage', 'cream', 'ivory', 'brass', 'clay', 'sky', 'steel', 'charcoal', 'butter', 'blush', 'sand']
      .map((color) => ({ name: color, color: rgba(P[color]) })),
  ];
  const textures = [await plasterTexture(P.cream, { size: 128 }),
    await brickTexture(P.clay, { size: 128, rows: 9, mortar: P.sand }),
    await woodTexture('oak', { size: 128 }), await glassTexture({ size: 128, tint: P.sky }),
    await drawing(signSvg(), 512, 128), await drawing(atlasSvg(), 256, 256)];

  // Exact catalog footprint. Course and paths sit inside the stone edging.
  box(M.sand, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1.0 });
  box(M.sage, 0, 0.14, -0.01, 5.02, 0.04, 4.60);
  box(M.wall, -0.75, 1.66, -0.10, 3.12, 3.0, 3.50, { res: 0.85, uv: 1.8 });
  box(M.brick, -0.75, 0.47, -0.10, 3.15, 0.62, 3.53, { uv: 1.6 });
  box(M.teal, -0.75, 1.96, -0.10, 3.21, 0.105, 3.58);
  box(M.wood, -0.75, 3.13, -0.10, 3.38, 0.18, 3.76, { uv: 1.2 });
  box(M.teal, -0.75, 3.235, -0.10, 3.31, 0.075, 3.69);
  box(M.sage, -0.75, 3.30, -0.10, 3.17, 0.04, 3.54);
  for (const x of [-2.31, 0.81]) box(M.ivory, x, 1.70, 1.675, 0.075, 2.85, 0.075);

  // Two original upper windows, with the little club shop and miniature display below.
  windowFront(-1.61, 1.30, 1.695, 0.83, 0.92, true);
  windowFront(-1.61, 2.51, 1.695, 0.70, 0.58);
  windowFront(0.20, 2.51, 1.695, 0.70, 0.58);
  for (const x of [-1.61, 0.20]) {
    windowFront(x, 1.30, -1.895, 0.72, 0.92, 'room', true);
    windowFront(x, 2.50, -1.895, 0.72, 0.58, false, true);
  }
  // Two framed side windows along the putting course.
  for (const z of [-0.90, 0.77]) {
    box(M.wood, 0.855, 2.51, z, 0.10, 0.74, 0.80);
    decal(M.glass, 0.907, 2.51, z, 0.68, 0.62, '+x');
    box(M.ivory, 0.93, 2.51, z, 0.045, 0.62, 0.035);
    box(M.sand, 0.93, 2.10, z, 0.22, 0.08, 0.92);
  }

  // Projecting entry is centred on the catalog entrance, with all its geometry inside z = 2.4.
  for (const x of [-0.51, 0.51]) box(M.ivory, x, 1.26, 2.025, 0.08, 2.18, 0.75);
  box(M.ivory, 0, 2.30, 2.025, 1.10, 0.10, 0.75);
  for (const side of [-1, 1]) {
    decal(M.glass, side * 0.552, 1.34, 2.02, 0.47, 1.62, side === 1 ? '+x' : '-x');
    for (const z of [1.765, 2.275]) box(M.ivory, side * 0.559, 1.34, z, 0.025, 1.72, 0.035);
    for (const y of [0.50, 2.18]) box(M.ivory, side * 0.559, y, 2.02, 0.025, 0.045, 0.54);
  }
  box(M.teal, 0, 1.25, 2.365, 0.94, 2.08, 0.06);
  decal(M.glass, 0, 1.36, 2.399, 0.79, 1.64, '+z');
  box(M.teal, 0, 0.40, 2.37, 0.90, 0.23, 0.055);
  box(M.brass, 0.28, 1.23, 2.386, 0.043, 0.37, 0.028);
  box(M.brass, 0.22, 1.25, 2.386, 0.15, 0.035, 0.028);
  art(0, 1.68, 2.4, 0.38, 0.22, [0, 0.5, 0.25, 0.1875]);
  box(M.sand, 0, 0.18, 2.28, 1.20, 0.08, 0.24);
  box(M.ivory, 0, 0.24, 2.29, 1.02, 0.06, 0.22);
  box(M.wood, -0.75, 3.10, 1.77, 3.18, 0.60, 0.12);
  decal(M.sign, -0.75, 3.10, 1.832, 3.07, 0.54, '+z');
  roundedBox(M.mint, 0, 2.335, 2.28, 1.29, 0.10, 0.24, 0.035, { seg: 1, res: 10 });
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.teal, -0.54 + i * 0.18, 2.277, 2.369, 0.18, 0.085, 0.055);
  box(M.dark, -0.59, 2.06, 2.30, 0.13, 0.27, 0.14);
  box(M.butter, -0.59, 2.07, 2.375, 0.095, 0.15, 0.045);
  box(M.steel, -0.87, 1.78, 1.70, 0.35, 0.25, 0.09);
  art(-0.87, 1.78, 1.75, 0.31, 0.21, [0.25, 0.5, 0.25, 0.1875]);

  // The original red/gold hoop, pond and bunker remain the lane's landmarks.
  box(M.teal, 1.65, 0.28, 0.01, 1.44, 0.24, 3.85);
  box(M.sage, 1.65, 0.415, 0.01, 1.30, 0.03, 3.71);
  for (const x of [0.95, 2.35]) box(M.wood, x, 0.46, 0.01, 0.065, 0.12, 3.85);
  for (const z of [-1.88, 1.90]) box(M.wood, 1.65, 0.46, z, 1.44, 0.12, 0.065);
  hoop(1.65, 1.12, -0.35);
  box(M.clay, 1.65, 0.44, -0.35, 0.45, 0.08, 0.50);
  cylinder(M.sky, 1.48, 0.436, 0.85, 0.25, 0.012, { seg: 12, res: 2 });
  cylinder(M.butter, 1.91, 0.436, 1.48, 0.20, 0.012, { seg: 10, res: 2 });
  cylinder(M.dark, 1.65, 0.438, -1.50, 0.09, 0.014, { seg: 10, res: 2 });
  cylinder(M.ivory, 1.65, 0.84, -1.50, 0.015, 0.82, { seg: 8, res: 3 });
  box(M.blush, 1.78, 1.13, -1.50, 0.25, 0.18, 0.025);
  sphere(M.ivory, 1.44, 0.47, 1.70, 0.04, { segments: 8, rings: 4 });

  // Roof keeps the instantly recognisable oversized ball on a tee, and a tall pennant.
  cylinder(M.brass, -1.28, 3.67, -0.12, 0.18, 0.70, { seg: 10, res: 2 });
  cylinder(M.butter, -1.28, 4.04, -0.12, 0.29, 0.10, { seg: 12, res: 2 });
  sphere(M.art, -1.28, 4.66, -0.12, 0.62, { segments: 24, rings: 14, region: [0, 0.6875, 0.5, 0.3125] });
  cylinder(M.wood, -0.12, 3.39, -0.12, 0.34, 0.14, { seg: 12, res: 2 });
  cylinder(M.ivory, -0.12, 4.61, -0.12, 0.035, 2.30, { seg: 10, res: 3 });
  cylinder(M.brass, -0.12, 5.83, -0.12, 0.07, 0.14, { seg: 10, res: 2 });
  box(M.clay, 0.15, 5.43, -0.12, 0.50, 0.50, 0.035);
  box(M.butter, 0.48, 5.43, -0.12, 0.19, 0.24, 0.032);
  cylinder(M.steel, 0.34, 3.60, -1.26, 0.23, 0.56, { seg: 12, res: 2 });
  cylinder(M.teal, 0.34, 3.905, -1.26, 0.26, 0.06, { seg: 12, res: 2 });
  cylinder(M.steel, 0.66, 3.52, -1.26, 0.035, 0.39, { seg: 8, res: 2 });
  box(M.steel, 0.52, 3.69, -1.26, 0.28, 0.055, 0.055);

  // Korean neighbourhood service details: supported AC, drainpipes, gutter and small rear bench.
  for (const x of [-2.365, 0.85]) {
    cylinder(M.teal, x, 1.67, -1.76, 0.033, 3.02, { seg: 8, res: 5 });
    for (const y of [0.60, 1.65, 2.80]) box(M.steel, x, y, -1.76, 0.10, 0.035, 0.10);
  }
  box(M.teal, -0.75, 3.09, -2.00, 3.32, 0.08, 0.09);
  box(M.steel, -0.70, 1.66, -2.04, 0.68, 0.48, 0.27);
  cylinder(M.dark, -0.82, 1.66, -2.181, 0.17, 0.012, { axis: 'z', seg: 12, res: 2 });
  cylinder(M.steel, -0.82, 1.66, -2.19, 0.13, 0.012, { axis: 'z', seg: 10, res: 2 });
  for (let i = 0; i < 5; i++) box(M.dark, -0.47, 1.52 + i * 0.067, -2.183, 0.14, 0.02, 0.012);
  for (const x of [-0.92, -0.45]) {
    box(M.steel, x, 1.355, -2.02, 0.045, 0.13, 0.36);
    box(M.steel, x, 1.45, -1.865, 0.045, 0.24, 0.045);
  }
  box(M.ivory, -0.30, 1.84, -1.91, 0.04, 0.66, 0.04);
  box(M.ivory, -0.36, 1.53, -1.96, 0.15, 0.04, 0.13);
  box(M.wood, -0.86, 0.52, -2.23, 1.02, 0.08, 0.26);
  for (const x of [-1.25, -0.48]) box(M.teal, x, 0.32, -2.23, 0.07, 0.40, 0.20);
  box(M.wood, -0.86, 0.81, -2.12, 1.02, 0.19, 0.055);
  for (const x of [-1.25, -0.48]) box(M.teal, x, 0.66, -2.14, 0.045, 0.40, 0.045);

  // Street-side miniature garden: a little cottage and pagoda in a planted oak display bed.
  roundedBox(M.wood, -1.55, 0.29, 2.04, 1.20, 0.26, 0.50, 0.035, { seg: 1, res: 10 });
  box(M.sage, -1.55, 0.43, 2.04, 1.10, 0.035, 0.40);
  box(M.cream, -1.80, 0.56, 1.99, 0.33, 0.24, 0.27);
  prism(M.clay, M.cream, -1.80, 0.69, 1.99, 0.42, 0.36, 0.14, { ridge: 'z', slab: 0.035, res: 2 });
  box(M.teal, -1.80, 0.54, 2.132, 0.075, 0.18, 0.018);
  for (const x of [-1.92, -1.68]) box(M.sky, x, 0.59, 2.132, 0.065, 0.075, 0.018);
  box(M.sand, -1.26, 0.52, 1.99, 0.21, 0.15, 0.22);
  for (const y of [0.61, 0.75]) {
    box(M.teal, -1.26, y, 1.99, 0.32, 0.055, 0.30);
    box(M.cream, -1.26, y + 0.06, 1.99, 0.14, 0.09, 0.15);
  }
  cylinder(M.brass, -1.26, 0.86, 1.99, 0.025, 0.10, { seg: 8, res: 2 });
  for (const x of [-2.02, -1.54, -1.02]) {
    sphere(M.sage, x, 0.50, 2.12, 0.08, { segments: 8, rings: 4 });
    sphere(M.blush, x, 0.57, 2.12, 0.035, { segments: 8, rings: 4 });
  }
  plant(-2.40, -1.45, 0.10);
  plant(-1.85, -2.17, 0.12);
  box(M.teal, 1.04, 0.40, -2.23, 0.27, 0.48, 0.26);
  box(M.cream, 1.04, 0.66, -2.23, 0.30, 0.055, 0.29);
  box(M.dark, 1.04, 0.57, -2.367, 0.14, 0.065, 0.014);
  const board = box(M.wood, 0.99, 0.64, 2.13, 0.38, 0.63, 0.065);
  transform(board, { rotX: -6, about: [0.99, 0.64, 2.13] });
  const poster = art(0.99, 0.65, 2.164, 0.32, 0.49, [0.5, 0.5, 0.5, 0.5]);
  transform(poster, { rotX: -6, about: [0.99, 0.64, 2.13] });
  for (const x of [0.84, 1.14]) box(M.wood, x, 0.26, 2.09, 0.045, 0.24, 0.14);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
