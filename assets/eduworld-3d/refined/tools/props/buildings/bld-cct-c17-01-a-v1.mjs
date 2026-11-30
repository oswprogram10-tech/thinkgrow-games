// Original massing: cream lobby podium, three floors of sea-glass tower,
// flat parapet roofs and a broad, post-supported coral entrance canopy.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture,
  glassTexture, paintTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgb = (color) => `rgb(${color.join(',')})`;
const text = (value, x, y, size, color) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${rgb(color)}">${value}</text>`;

function hotelAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([key, color]) => [key, rgb(color)]));
  const room = (x, curtain, lampSide) => `<g transform="translate(${x},64)">
    <rect width="128" height="96" fill="${c.sky}"/>
    <path d="M5 1H25L18 70H5ZM123 1H105L111 70H123Z" fill="${rgb(curtain)}"/>
    <path d="M9 8H17M13 8V64M115 8V64" fill="none" stroke="${c.sand}" stroke-width="2"/>
    <rect x="31" y="45" width="68" height="30" rx="3" fill="${c.sand}"/>
    <rect x="26" y="62" width="78" height="25" rx="5" fill="${c.ivory}"/>
    <rect x="32" y="58" width="27" height="11" rx="4" fill="${c.white}"/>
    <rect x="70" y="58" width="27" height="11" rx="4" fill="${c.white}"/>
    <path d="M29 79H102V89H29Z" fill="${c.teal}"/>
    <path d="M${lampSide ? 107 : 20} 44V68" stroke="${c.brass}" stroke-width="3"/>
    <path d="M${lampSide ? 98 : 11} 27H${lampSide ? 116 : 29}L${lampSide ? 120 : 33} 45H${lampSide ? 94 : 7}Z" fill="${c.butter}"/>
    <path d="M36 0L89 96M62 0L115 96" stroke="${c.ivory}" opacity=".24" stroke-width="5"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect width="256" height="64" rx="5" fill="${c.navy}"/>
    <rect x="3" y="3" width="250" height="58" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
    ${text('비즈니스호텔', 128, 35, 31, P.ivory)}
    ${text('BUSINESS HOTEL  ·  24H', 128, 53, 11, P.butter)}
    ${room(0, P.ivory, false)}${room(128, P.peach, true)}
    <g transform="translate(0,160)"><rect width="128" height="48" fill="${c.teal}"/>
      ${text('프런트 · 24H', 64, 22, 15, P.ivory)}${text('CHECK-IN', 64, 40, 12, P.ivory)}</g>
    <g transform="translate(128,160)"><rect width="64" height="48" fill="${c.navy}"/>
      <rect x="2" y="2" width="60" height="44" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
      ${text('17', 32, 35, 31, P.ivory)}</g>
    <g transform="translate(192,160)"><rect width="64" height="48" fill="${c.teal}"/>
      ${text('비상구', 32, 24, 15, P.ivory)}${text('EXIT', 32, 42, 11, P.ivory)}</g>
    <g transform="translate(0,208)"><rect width="128" height="48" fill="${c.sky}"/>
      <rect x="9" y="18" width="64" height="21" rx="2" fill="${c.sand}"/>
      <rect x="8" y="16" width="67" height="4" fill="${c.ivory}"/>
      <rect x="31" y="5" width="19" height="12" rx="2" fill="${c.charcoal}"/>
      <path d="M40 15V19" stroke="${c.steel}" stroke-width="2"/>
      <rect x="87" y="20" width="30" height="20" rx="4" fill="${c.clay}"/>
      <path d="M91 22V11H112V22" fill="none" stroke="${c.clay}" stroke-width="7"/>
      <path d="M2 0L50 48M58 0L106 48" stroke="${c.ivory}" stroke-width="3" opacity=".25"/></g>
    <g transform="translate(128,208)"><rect width="64" height="48" fill="${c.teal}"/>
      ${text('분리수거', 32, 28, 13, P.ivory)}</g>
    <g transform="translate(192,208)"><rect width="64" height="48" fill="${c.ivory}"/>
      ${text('주차 안내', 32, 22, 13, P.navy)}${text('→', 32, 42, 23, P.navy)}</g>
  </svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const textures = [
    await plasterTexture(P.cream, { seed: 117, size: 256 }),
    await concreteTexture(P.sand, { seed: 217, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 317, size: 128 }),
    await paintTexture(P.teal, { seed: 417, size: 128, chips: 1 }),
    await woodTexture(WOODS.oak, { seed: 517, size: 128, marks: false }),
    await drawing(hotelAtlas(), 256, 256),
  ];
  const materials = [
    { name: 'cream rendered walls', texture: 0 },
    { name: 'sandstone sills and paving', texture: 1 },
    { name: 'opaque sky glass', texture: 2 },
    { name: 'sea-glass teal cladding', texture: 3 },
    { name: 'oak canopy posts and bench', texture: 4 },
    { name: 'Korean signs and opaque room drawings', texture: 5 },
  ];
  const M = { wall: 0, stone: 1, glass: 2, teal: 3, wood: 4, atlas: 5 };
  for (const [name, palette] of Object.entries({
    ivory: 'ivory', coral: 'clay', brass: 'brass', light: 'butter',
    dark: 'navy', leaf: 'sage', steel: 'steel', roof: 'charcoal', mint: 'mint',
  })) {
    M[name] = materials.length;
    materials.push({ name, color: [...P[palette].map((v) => v / 255), 1] });
  }

  const hx = W / 2, hz = D / 2;
  const podium = { x: 3.19, front: 1.585, back: -2.835 };
  const tower = { x: 2.648, front: 1.126, back: -2.676 };
  const towerZ = (tower.front + tower.back) / 2;
  const orient = (face, u, y, depth, w, h, thickness, mat) => {
    if (face === '+x' || face === '-x') return box(mat, (face === '+x' ? 1 : -1) * depth, y, u, thickness, h, w);
    return box(mat, u, y, (face === '+z' ? 1 : -1) * depth, w, h, thickness);
  };
  const plaque = (face, u, y, depth, w, h, region) => {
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
  const glass = (face, u, y, depth, w, h) => {
    if (face === '+x' || face === '-x') return decal(M.glass, (face === '+x' ? 1 : -1) * depth, y, u, w, h, face);
    return decal(M.glass, u, y, (face === '+z' ? 1 : -1) * depth, w, h, face);
  };
  const window = (face, u, y, w, h, { ground = false, room = -1, mullion = true } = {}) => {
    const body = ground ? podium : tower;
    const wall = face === '+x' || face === '-x' ? body.x : face === '+z' ? body.front : -body.back;
    orient(face, u, y, wall + 0.042, w + 0.12, h + 0.12, 0.10, M.ivory);
    glass(face, u, y, wall + 0.094, w, h);
    if (room >= 0) plaque(face, u, y - h * 0.15, wall + 0.097, w * 0.82, h * 0.61, [room ? 128 : 0, 64, 128, 96]);
    if (ground && room === -2) plaque(face, u, y - h * 0.12, wall + 0.097, w * 0.91, h * 0.45, [0, 208, 128, 48]);
    if (mullion) orient(face, u, y, wall + 0.112, 0.035, h, 0.035, M.ivory);
    orient(face, u, y - h / 2 - 0.10, wall + 0.07, w + 0.23, 0.10, 0.21, M.stone);
  };
  const lamp = (x, y, z) => {
    box(M.dark, x, y, z - 0.035, 0.16, 0.3, 0.07);
    roundedBox(M.light, x, y, z + 0.025, 0.12, 0.23, 0.08, 0.02, { seg: 1, res: 1 });
    box(M.brass, x, y + 0.14, z + 0.01, 0.19, 0.04, 0.15);
  };
  const downpipe = (x, z, bottom, top) => {
    cylinder(M.steel, x, (bottom + top) / 2, z, 0.034, top - bottom, { seg: 6, res: 5 });
    for (const y of [bottom + 0.2, top - 0.22]) box(M.steel, x, y, z, 0.11, 0.045, 0.10);
  };
  const plant = (x, z, flowers = false) => {
    roundedBox(M.stone, x, 0.34, z, 0.43, 0.44, 0.43, 0.04, { seg: 1, res: 1 });
    box(M.roof, x, 0.557, z, 0.35, 0.025, 0.35);
    cylinder(M.wood, x, 0.71, z, 0.018, 0.29, { seg: 6, res: 1 });
    for (const [dx, y, zz] of [[-0.10, 0.75, -0.02], [0.10, 0.77, 0.04], [0, 0.96, 0]]) {
      roundedBox(M.leaf, x + dx, y, z + zz, 0.26, 0.34, 0.26, 0.08, { seg: 1, res: 1 });
      if (flowers) box(M.coral, x + dx, y + 0.16, z + zz + 0.075, 0.09, 0.065, 0.09);
    }
  };
  const ac = (x, y) => {
    const wall = -podium.back;
    box(M.steel, x, y - 0.28, -wall - 0.11, 0.75, 0.06, 0.24);
    roundedBox(M.ivory, x, y, -wall - 0.12, 0.76, 0.46, 0.22, 0.025, { seg: 1, res: 1 });
    cylinder(M.dark, x - 0.13, y, -wall - 0.235, 0.16, 0.018, { axis: 'z', seg: 10, res: 1 });
    for (let k = 0; k < 4; k++) box(M.steel, x - 0.13, y - 0.12 + k * 0.08, -wall - 0.240, 0.30, 0.015, 0.014);
    for (const xx of [x - 0.26, x + 0.26]) box(M.steel, xx, y - 0.21, -wall - 0.02, 0.05, 0.24, 0.07);
    box(M.ivory, x + 0.29, y - 0.37, -wall - 0.04, 0.035, 0.30, 0.04);
  };

  // Exactly the catalog boundary, with the original recessed lobby behind the veranda.
  box(M.stone, 0, 0.06, 0, W, 0.12, D, { uv: 1.4 });
  roundedBox(M.wall, 0, 1.33, -0.625, 6.38, 2.30, 4.42, 0.045, { seg: 1, res: 1, uv: 1.3 });
  box(M.stone, 0, 0.20, -0.625, 6.53, 0.16, 4.57, { uv: 1.2 });
  box(M.ivory, 0, 2.48, -0.625, 6.65, 0.12, 4.67);
  box(M.roof, 0, 2.59, -0.625, 6.68, 0.12, 4.72, { res: 1 });
  for (const x of [-hx + 0.05, hx - 0.05]) box(M.ivory, x, 2.64, -0.625, 0.10, 0.24, 4.82);
  for (const z of [-3.035, 1.785]) box(M.ivory, 0, 2.64, z, 6.78, 0.24, 0.10);

  box(M.teal, 0, 4.795, towerZ, 5.296, 4.35, 3.802, { res: 0.9, uv: 1.2 });
  for (const y of [2.64, 4.11, 5.56, 7.01]) {
    box(M.ivory, 0, y, towerZ, 5.42, 0.09, 3.93);
  }
  // Twelve front guest-room panes retain the original three-storey glass grid.
  for (const [floor, y] of [3.37, 4.82, 6.27].entries()) {
    for (const [column, x] of [-1.9, -0.63, 0.63, 1.9].entries()) {
      const room = (floor + column) % 2 ? -1 : (floor + column) % 3 ? 1 : 0;
      window('+z', x, y, 1.04, 1.11, { room, mullion: false });
    }
    for (const face of ['+x', '-x']) for (const [i, z] of [-1.65, 0.10].entries()) {
      window(face, z, y, 1.18, 1.11, { room: (i + floor) % 2 ? -1 : floor % 2, mullion: false });
    }
    for (const x of [-1.7, 0, 1.7]) window('-z', x, y, 1.12, 1.11, { mullion: false });
  }
  box(M.roof, 0, 7.035, towerZ, 5.50, 0.13, 4.05);
  for (const x of [-2.848, 2.848]) box(M.ivory, x, H - 0.14, towerZ, 0.10, 0.28, 4.202);
  for (const z of [1.326, -2.876]) box(M.ivory, 0, H - 0.14, z, 5.696, 0.28, 0.10);
  // Low roof ventilation caps stay below the original parapet silhouette.
  for (const x of [-1.3, 1.15]) {
    box(M.steel, x, 7.14, -1.4, 0.44, 0.20, 0.4);
    box(M.dark, x, 7.23, -1.4, 0.54, 0.04, 0.48);
    for (let k = 0; k < 3; k++) box(M.roof, x, 7.12 + k * 0.035, -1.194, 0.31, 0.012, 0.012);
  }

  // Lobby glazing and a fully supported vestibule lead to the +z entry marker.
  for (const x of [-2.16, 2.16]) window('+z', x, 1.30, 1.28, 1.48, { ground: true, room: -2 });
  for (const face of ['+x', '-x']) for (const z of [-1.85, -0.10]) window(face, z, 1.40, 1.12, 1.22, { ground: true });
  box(M.teal, 0, 1.13, 2.25, 1.48, 2.02, 1.32);
  for (const face of ['+x', '-x']) {
    glass(face, 2.25, 1.19, 0.746, 1.18, 1.64);
    orient(face, 2.25, 1.19, 0.758, 0.045, 1.64, 0.04, M.ivory);
    box(M.ivory, (face === '+x' ? 1 : -1) * 0.74, 2.07, 2.25, 0.08, 0.11, 1.4);
  }
  // The catalog portal is 0.15 m beyond +D/2; the door meets its approach at the edge.
  const doorX = row.entrance?.x ?? 0;
  const doorZ = hz - 0.057;
  box(M.ivory, doorX, 1.18, doorZ - 0.04, 1.47, 1.94, 0.09);
  glass('+z', doorX, 1.18, doorZ + 0.007, 1.30, 1.78);
  box(M.ivory, doorX, 1.18, doorZ + 0.02, 0.04, 1.78, 0.025);
  for (const x of [-0.13, 0.13]) {
    box(M.brass, doorX + x, 1.07, doorZ + 0.037, 0.028, 0.30, 0.035);
    for (const y of [0.94, 1.20]) box(M.brass, doorX + x, y, doorZ + 0.024, 0.04, 0.035, 0.05);
  }
  plaque('+z', doorX, 1.64, doorZ + 0.014, 0.96, 0.31, [0, 160, 128, 48]);
  box(M.stone, 0, 0.16, hz - 0.26, 1.82, 0.08, 0.52);
  box(M.ivory, 0, 0.23, hz - 0.20, 1.56, 0.06, 0.40);
  box(M.dark, 0, 0.266, hz - 0.28, 1.19, 0.012, 0.24);

  // The original generous coral canopy now carries the readable hotel name.
  roundedBox(M.coral, 0, 2.22, 2.31, 4.666, 0.16, 1.55, 0.045, { seg: 1, res: 1 });
  box(M.ivory, 0, 2.12, 2.995, 4.52, 0.06, 0.08);
  for (const x of [-2.133, 2.133]) {
    box(M.wood, x, 1.16, 2.985, 0.10, 2.08, 0.10, { uv: 0.8 });
    box(M.stone, x, 0.18, 2.985, 0.22, 0.12, 0.20);
    box(M.wood, x, 1.94, 2.82, 0.07, 0.07, 0.36);
  }
  roundedBox(M.ivory, 0, 2.50, hz - 0.065, 3.96, 0.60, 0.10, 0.04, { seg: 1, res: 1 });
  plaque('+z', 0, 2.50, hz - 0.012, 3.85, 0.52, [0, 0, 256, 64]);
  for (const x of [-1.9, 1.9]) lamp(x, 1.92, podium.front + 0.07);
  box(M.dark, 1.09, 1.68, 1.625, 0.47, 0.35, 0.08);
  plaque('+z', 1.09, 1.68, 1.668, 0.43, 0.30, [128, 160, 64, 48]);
  box(M.ivory, 1.09, 1.11, 1.625, 0.15, 0.22, 0.08);
  box(M.dark, 1.09, 1.14, 1.677, 0.075, 0.06, 0.025);

  // A small waiting bench, planters and a bin sit on the sheltered veranda.
  for (const z of [2.05, 2.19, 2.33]) box(M.wood, -1.61, 0.56, z, 1.05, 0.055, 0.115, { uv: 0.5 });
  for (const x of [-1.99, -1.23]) {
    box(M.dark, x, 0.34, 2.18, 0.07, 0.44, 0.34);
    box(M.dark, x, 0.75, 1.98, 0.045, 0.48, 0.045);
  }
  for (const y of [0.73, 0.90]) box(M.wood, -1.61, y, 1.98, 1.05, 0.13, 0.04, { uv: 0.6 });
  plant(-2.78, 2.50, true);
  plant(2.73, 2.48, false);
  roundedBox(M.teal, 2.75, 0.44, 1.91, 0.37, 0.62, 0.36, 0.035, { seg: 1, res: 1 });
  box(M.dark, 2.75, 0.77, 1.91, 0.4, 0.07, 0.39);
  plaque('+z', 2.75, 0.48, 2.094, 0.30, 0.23, [128, 208, 64, 48]);

  // Service rear: emergency door, useful opaque windows, paired condensers and drains.
  window('-z', -2.14, 1.44, 1.13, 1.25, { ground: true });
  window('-z', 2.14, 1.44, 1.13, 1.25, { ground: true });
  orient('-z', 0, 1.13, 2.877, 1.05, 1.98, 0.08, M.ivory);
  orient('-z', 0, 1.13, 2.923, 0.90, 1.83, 0.025, M.teal);
  orient('-z', 0, 1.19, 2.942, 0.75, 0.04, 0.035, M.steel);
  plaque('-z', 0, 2.22, 2.878, 0.62, 0.27, [192, 160, 64, 48]);
  box(M.stone, 0, 0.16, -2.93, 1.24, 0.08, 0.30);
  ac(-1.16, 2.02);
  ac(1.16, 2.02);
  for (const x of [-3.235, 3.235]) {
    downpipe(x, -2.78, 0.15, 2.61);
    downpipe(x, 1.52, 0.15, 2.61);
  }
  for (const x of [-2.70, 2.70]) downpipe(x, -2.62, 2.67, 7.01);

  // A squat Korean roof tank rests on the podium's side service ledge.
  box(M.stone, 3.02, 2.73, -1.89, 0.46, 0.16, 0.62);
  cylinder(M.steel, 3.02, 3.08, -1.89, 0.20, 0.54, { seg: 10, res: 1 });
  for (const y of [2.86, 3.27]) cylinder(M.ivory, 3.02, y, -1.89, 0.212, 0.035, { seg: 10, res: 1 });
  cylinder(M.steel, 3.02, 3.37, -1.89, 0.075, 0.05, { seg: 8, res: 1 });
  box(M.steel, 3.12, 2.92, -1.72, 0.04, 0.36, 0.04);

  return { materials, textures, bake: { rays: 48, far: 0.8, strength: 0.48 } };
}
