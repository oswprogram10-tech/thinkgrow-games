// Expanded business hotel: preserve the original cream lobby podium, broad coral
// entrance canopy and four-storey sea-glass tower, with a lived-in Korean street front.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture,
  glassTexture, paintTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgb = (color) => `rgb(${color.join(',')})`;
const text = (value, x, y, size, color, weight = 'normal') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" fill="${rgb(color)}">${value}</text>`;

function hotelAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([key, color]) => [key, rgb(color)]));
  const room = (x, y, curtain, bed) => `<g transform="translate(${x},${y})">
    <rect width="128" height="96" fill="${c.cream}"/>
    <rect x="8" y="5" width="112" height="59" fill="${c.sky}"/>
    <path d="M8 5H26L20 63H8ZM120 5H102L108 63H120Z" fill="${rgb(curtain)}"/>
    <path d="M14 11V58M114 11V58" stroke="${c.ivory}" stroke-width="3"/>
    <path d="M39 17L88 59M62 10L111 54" stroke="${c.white}" stroke-width="4" opacity=".35"/>
    <rect x="28" y="51" width="73" height="26" rx="4" fill="${c.sand}"/>
    <rect x="23" y="66" width="83" height="19" rx="4" fill="${rgb(bed)}"/>
    <rect x="31" y="62" width="28" height="10" rx="4" fill="${c.ivory}"/>
    <rect x="72" y="62" width="27" height="10" rx="4" fill="${c.ivory}"/>
    <path d="M28 83H104" stroke="${c.navy}" stroke-width="3"/>
    <path d="M16 92H111" stroke="${c.sand}" stroke-width="3"/>
    <rect x="8" y="69" width="11" height="16" rx="2" fill="${c.clay}"/>
    <circle cx="14" cy="65" r="5" fill="${c.sage}"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect x="3" y="3" width="250" height="58" rx="6" fill="${c.navy}"/>
    <rect x="7" y="7" width="242" height="50" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
    ${text('비즈니스호텔', 128, 32, 26, P.ivory, 'bold')}
    ${text('BUSINESS HOTEL  ·  24H', 128, 49, 10, P.butter)}
    ${room(0, 64, P.peach, P.teal)}${room(128, 64, P.mint, P.sky)}
    ${room(0, 160, P.ivory, P.clay)}${room(128, 160, P.butter, P.mint)}
  </svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const textures = [
    await plasterTexture(P.cream, { seed: 171, size: 256 }),
    await concreteTexture(P.sand, { seed: 271, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 371, size: 128 }),
    await paintTexture(P.teal, { seed: 471, size: 128, chips: 1 }),
    await woodTexture(WOODS.oak, { seed: 571, size: 128, marks: false }),
    await drawing(hotelAtlas(), 256, 256),
  ];
  const materials = [
    { name: 'warm cream hotel render', texture: 0 },
    { name: 'sandstone paving and sills', texture: 1 },
    { name: 'opaque reflective glass', texture: 2 },
    { name: 'sea-glass tower cladding', texture: 3 },
    { name: 'oak street furniture', texture: 4 },
    { name: 'Korean hotel sign and guest rooms', texture: 5 },
  ];
  const M = { wall: 0, stone: 1, glass: 2, teal: 3, wood: 4, atlas: 5 };
  for (const [name, palette] of Object.entries({
    ivory: 'ivory', coral: 'clay', brass: 'brass', light: 'butter',
    dark: 'navy', leaf: 'sage', steel: 'steel', roof: 'charcoal', mint: 'mint',
    navy: 'navy', clay: 'clay', sand: 'sand', white: 'white', peach: 'peach',
  })) {
    M[name] = materials.length;
    materials.push({ name, color: [...P[palette].map((v) => v / 255), 1] });
  }

  const hx = W / 2, hz = D / 2;
  const podium = { x: 3.20, front: 1.58, back: -2.83 };
  const tower = { x: 2.66, front: 1.02, back: -2.64, bottom: 2.68, top: 11.30 };
  const towerZ = (tower.front + tower.back) / 2;
  const signAtlas = (face, u, y, depth, w, h, region) => {
    const part = face === '+x' || face === '-x'
      ? decal(M.atlas, (face === '+x' ? 1 : -1) * depth, y, u, w, h, face)
      : decal(M.atlas, u, y, (face === '+z' ? 1 : -1) * depth, w, h, face);
    const [x, top, width, height] = region;
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = (x + part.uvs[i] * width) / 256;
      part.uvs[i + 1] = (top + part.uvs[i + 1] * height) / 256;
    }
    return part;
  };
  const pane = (face, u, y, depth, w, h) => {
    if (face === '+x' || face === '-x') return decal(M.glass, (face === '+x' ? 1 : -1) * depth, y, u, w, h, face);
    return decal(M.glass, u, y, (face === '+z' ? 1 : -1) * depth, w, h, face);
  };
  const faceBox = (face, u, y, depth, w, h, thickness, mat) => {
    if (face === '+x' || face === '-x') {
      return box(mat, (face === '+x' ? 1 : -1) * depth, y, u, thickness, h, w);
    }
    return box(mat, u, y, (face === '+z' ? 1 : -1) * depth, w, h, thickness);
  };
  const faceWindow = (face, u, y, plane, w, h, region, { sill = true, mullion = true } = {}) => {
    // `plane` is a positive face-to-origin distance for all four sides; the
    // face helper applies the world-space sign, so larger values are outward.
    faceBox(face, u, y, plane + 0.045, w + 0.14, h + 0.13, 0.10, M.ivory);
    signAtlas(face, u, y, plane + 0.101, w, h, region);
    if (mullion) faceBox(face, u, y, plane + 0.12, 0.038, h - 0.02, 0.035, M.ivory);
    if (sill) faceBox(face, u, y - h / 2 - 0.09, plane + 0.055, w + 0.24, 0.10, 0.14, M.stone);
    faceBox(face, u, y + h / 2 + 0.08, plane + 0.045, w + 0.20, 0.07, 0.14, M.ivory);
  };
  const lamp = (x, y, z) => {
    box(M.dark, x, y, z - 0.035, 0.15, 0.29, 0.07);
    roundedBox(M.light, x, y, z + 0.025, 0.115, 0.22, 0.075, 0.018, { seg: 1, res: 0.1 });
    box(M.brass, x, y + 0.14, z + 0.01, 0.18, 0.035, 0.13);
  };
  const downpipe = (x, z, bottom, top) => {
    cylinder(M.steel, x, (bottom + top) / 2, z, 0.032, top - bottom, { seg: 6, res: 0.3 });
    for (const y of [bottom + 0.22, top - 0.22]) box(M.steel, x, y, z, 0.11, 0.04, 0.09);
  };
  const plant = (x, z, flower = false) => {
    box(M.stone, x, 0.26, z, 0.44, 0.38, 0.40);
    box(M.roof, x, 0.46, z, 0.38, 0.04, 0.34);
    cylinder(M.wood, x, 0.67, z, 0.025, 0.38, { seg: 6, res: 0.2 });
    for (const [dx, y, dz] of [[-0.12, 0.72, 0], [0.12, 0.79, 0.06], [0, 0.98, -0.025]]) {
      roundedBox(M.leaf, x + dx, y, z + dz, 0.27, 0.34, 0.25, 0.06, { seg: 1, res: 0.14 });
      if (flower) box(M.coral, x + dx, y + 0.16, z + dz + 0.08, 0.075, 0.06, 0.07);
    }
  };
  const airCon = (x, y, z, face = '-z') => {
    const outward = face === '-z' ? -1 : 1;
    box(M.steel, x, y - 0.28, z, 0.76, 0.06, 0.20);
    roundedBox(M.ivory, x, y, z, 0.75, 0.44, 0.24, 0.025, { seg: 1, res: 0.1 });
    cylinder(M.dark, x - 0.13, y, z + outward * 0.127, 0.15, 0.018, { axis: 'z', seg: 10, res: 0.1 });
    for (let k = 0; k < 4; k++) box(M.steel, x - 0.13, y - 0.11 + k * 0.075, z + outward * 0.12, 0.27, 0.014, 0.014);
    for (const xx of [x - 0.25, x + 0.25]) box(M.steel, xx, y - 0.20, z + outward * 0.02, 0.05, 0.20, 0.06);
  };

  // Catalog footprint and ground plane establish exact x/z extents and y=0.
  box(M.stone, 0, 0.06, 0, W, 0.12, D, { uv: 1.4 });

  // Original low cream lobby block and its raised charcoal roof terrace.
  box(M.wall, 0, 1.31, -0.625, 6.40, 2.26, 4.41, { uv: 1.3, res: 0.82 });
  box(M.stone, 0, 0.22, -0.625, 6.53, 0.18, 4.55, { uv: 1.2 });
  box(M.ivory, 0, 2.46, -0.625, 6.64, 0.12, 4.666);
  box(M.roof, 0, 2.57, -0.625, 6.68, 0.10, 4.666, { res: 1 });
  for (const x of [-hx + 0.055, hx - 0.055]) box(M.ivory, x, 2.67, -0.625, 0.11, 0.20, 4.666);
  for (const z of [-hz + 0.055, 1.68]) box(M.ivory, 0, 2.67, z, W, 0.20, 0.11);

  // Tall four-storey sea-glass guest-room tower with the original horizontal bands.
  const towerH = tower.top - tower.bottom;
  box(M.teal, 0, (tower.top + tower.bottom) / 2, towerZ, tower.x * 2, towerH, tower.front - tower.back, { uv: 1.2, res: 0.9 });
  const floorLevels = Array.from({ length: 5 }, (_, i) => tower.bottom + (towerH * i) / 4);
  for (const y of floorLevels) {
    box(M.ivory, 0, y, towerZ, tower.x * 2 + 0.12, 0.09, tower.front - tower.back + 0.12);
  }
  for (const [floor, y] of [3.76, 5.91, 8.07, 10.22].entries()) {
    for (const [col, x] of [-1.92, -0.64, 0.64, 1.92].entries()) {
      const room = [[0, 64, 128, 96], [128, 64, 128, 96], [0, 160, 128, 96], [128, 160, 128, 96]][(floor + col) % 4];
      faceWindow('+z', x, y, tower.front, 1.00, 1.23, room, { sill: false, mullion: false });
    }
    for (const face of ['+x', '-x']) for (const [i, z] of [-2.12, -0.83, 0.45].entries()) {
      const room = [[128, 64, 128, 96], [0, 160, 128, 96], [128, 160, 128, 96]][(floor + i) % 3];
      faceWindow(face, z, y, face === '+x' ? tower.x : tower.x, 1.02, 1.23, room, { sill: false, mullion: false });
    }
    for (const [i, x] of [-1.62, 0, 1.62].entries()) {
      const room = [[0, 64, 128, 96], [128, 160, 128, 96], [0, 160, 128, 96]][(floor + i) % 3];
      faceWindow('-z', x, y, -tower.back, 1.13, 1.23, room, { sill: false, mullion: false });
    }
  }
  box(M.roof, 0, tower.top + 0.05, towerZ, tower.x * 2 + 0.18, 0.10, tower.front - tower.back + 0.18);
  for (const x of [-tower.x - 0.06, tower.x + 0.06]) box(M.ivory, x, H - 0.13, towerZ, 0.10, 0.26, tower.front - tower.back + 0.22);
  for (const z of [tower.front + 0.11, tower.back - 0.11]) box(M.ivory, 0, H - 0.13, z, tower.x * 2 + 0.22, 0.26, 0.10);

  // Short rooftop vent stack and a tucked-away service tank, both below the parapet.
  for (const [x, z] of [[-1.50, -1.85], [1.30, -1.75]]) {
    box(M.steel, x, 11.46, z, 0.46, 0.20, 0.42);
    box(M.dark, x, 11.57, z, 0.54, 0.035, 0.49);
    for (let k = 0; k < 3; k++) box(M.steel, x, 11.45 + k * 0.035, z + 0.22, 0.32, 0.012, 0.012);
  }
  box(M.stone, 3.35, 2.73, -1.93, 0.54, 0.12, 0.68);
  cylinder(M.steel, 3.35, 3.04, -1.93, 0.20, 0.50, { seg: 10, res: 0.18 });
  for (const y of [2.83, 3.24]) cylinder(M.ivory, 3.35, y, -1.93, 0.21, 0.035, { seg: 10, res: 0.12 });
  cylinder(M.steel, 3.35, 3.31, -1.93, 0.07, 0.05, { seg: 8, res: 0.1 });

  // Lobby windows with a small, warm reception scene behind reflective panes.
  for (const x of [-2.14, 2.14]) {
    faceWindow('+z', x, 1.33, podium.front, 1.30, 1.43, x < 0 ? [0, 64, 128, 96] : [128, 160, 128, 96]);
  }
  for (const face of ['+x', '-x']) for (const z of [-1.83, -0.12]) {
    const u = z;
    faceWindow(face, u, 1.42, 3.20, 1.08, 1.16, [128, 64, 128, 96]);
  }

  // Glazed vestibule, door centered on the original front entrance and shallow steps.
  const doorX = row.entrance?.x ?? 0;
  box(M.teal, doorX, 1.11, 2.18, 1.50, 2.02, 1.28);
  for (const face of ['+x', '-x']) {
    pane(face, 2.18, 1.16, 0.755, 1.15, 1.58);
    faceBox(face, 2.18, 1.16, 0.77, 0.045, 1.58, 0.04, M.ivory);
  }
  const doorZ = hz - 0.045;
  box(M.ivory, doorX, 1.17, doorZ - 0.035, 1.32, 1.91, 0.08);
  pane('+z', doorX, 1.18, doorZ + 0.015, 1.17, 1.70);
  box(M.ivory, doorX, 1.18, doorZ + 0.026, 0.035, 1.70, 0.025);
  for (const x of [-0.13, 0.13]) {
    box(M.brass, doorX + x, 1.04, doorZ + 0.021, 0.026, 0.29, 0.025);
    for (const y of [0.92, 1.17]) box(M.brass, doorX + x, y, doorZ + 0.012, 0.038, 0.034, 0.035);
  }
  signAtlas('+z', doorX, 1.60, doorZ + 0.031, 0.84, 0.22, [0, 0, 256, 61]);
  box(M.stone, 0, 0.14, hz - 0.22, 1.72, 0.08, 0.42);
  box(M.ivory, 0, 0.21, hz - 0.19, 1.48, 0.06, 0.35);
  box(M.dark, 0, 0.245, hz - 0.24, 1.14, 0.012, 0.23);

  // Coral canopy and tall sign fascia recall the original entrance silhouette.
  box(M.coral, 0, 2.22, 2.03, 6.18, 0.17, 1.72);
  box(M.ivory, 0, 2.12, 2.82, 5.96, 0.06, 0.08);
  for (const x of [-2.92, 2.92]) {
    box(M.wood, x, 1.16, 2.72, 0.11, 2.10, 0.11, { uv: 0.8 });
    box(M.stone, x, 0.17, 2.72, 0.23, 0.12, 0.22);
    box(M.wood, x, 1.92, 2.52, 0.075, 0.075, 0.38);
  }
  box(M.navy, 0, 2.47, hz - 0.04, 4.18, 0.55, 0.055);
  signAtlas('+z', 0, 2.47, hz - 0.008, 4.10, 0.51, [0, 0, 256, 61]);
  for (const x of [-1.92, 1.92]) lamp(x, 1.90, podium.front + 0.10);
  box(M.navy, 1.08, 1.62, 1.63, 0.48, 0.35, 0.08);
  signAtlas('+z', 1.08, 1.62, 1.675, 0.44, 0.30, [0, 0, 256, 61]);
  box(M.ivory, 1.08, 1.09, 1.63, 0.15, 0.22, 0.08);
  box(M.dark, 1.08, 1.12, 1.675, 0.07, 0.06, 0.02);

  // Waiting bench, lobby planters, recycling bin and discreet front number plate.
  for (const z of [2.02, 2.16, 2.30]) box(M.wood, -1.63, 0.54, z, 1.04, 0.055, 0.11, { uv: 0.5 });
  for (const x of [-2.00, -1.26]) {
    box(M.dark, x, 0.32, 2.16, 0.07, 0.42, 0.32);
    box(M.dark, x, 0.73, 1.96, 0.045, 0.48, 0.045);
  }
  for (const y of [0.72, 0.88]) box(M.wood, -1.63, y, 1.96, 1.04, 0.12, 0.04, { uv: 0.6 });
  plant(-2.70, 2.43, true);
  plant(2.68, 2.42, false);
  box(M.mint, 2.69, 0.39, 1.88, 0.39, 0.58, 0.35);
  box(M.dark, 2.69, 0.70, 1.88, 0.42, 0.06, 0.39);
  box(M.ivory, 2.69, 0.42, 2.064, 0.28, 0.20, 0.02);
  signAtlas('+z', 2.69, 0.42, 2.078, 0.27, 0.19, [0, 0, 256, 61]);

  // Service rear: exit door, condensers, wall pipes, drain runs and roofed wiring.
  faceWindow('-z', -2.12, 1.43, -podium.back, 1.10, 1.20, [0, 160, 128, 96], { mullion: false });
  faceWindow('-z', 2.12, 1.43, -podium.back, 1.10, 1.20, [128, 64, 128, 96], { mullion: false });
  faceBox('-z', 0, 1.10, -podium.back - 0.05, 1.02, 1.96, 0.09, M.ivory);
  faceBox('-z', 0, 1.10, -podium.back - 0.10, 0.86, 1.82, 0.025, M.teal);
  faceBox('-z', 0, 1.15, -podium.back - 0.13, 0.72, 0.035, 0.035, M.ivory);
  signAtlas('-z', 0, 2.13, -podium.back - 0.052, 0.60, 0.24, [0, 0, 256, 61]);
  airCon(-1.12, 2.02, podium.back + 0.01, '-z');
  airCon(1.12, 2.02, podium.back + 0.01, '-z');
  for (const x of [-3.21, 3.21]) {
    downpipe(x, -2.76, 0.16, 2.58);
    downpipe(x, 1.49, 0.16, 2.58);
  }
  for (const x of [-2.66, 2.66]) downpipe(x, -2.70, 2.64, 11.24);

  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.48 } };
}
