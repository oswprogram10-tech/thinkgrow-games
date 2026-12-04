// C17 lodging: retain the original podium, three/five-storey curtain-wall tower,
// narrow flat roof parapets, posted terracotta canopy and B's offset hipped penthouse.
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, roofTexture } from '../../style.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const M = {
  WALL: 0, TRIM: 1, GLASS: 2, DOOR: 3, ROOF: 4, CANOPY: 5, POST: 6,
  ACCENT: 7, STONE: 8, METAL: 9, WOOD: 10, LEAF: 11, POT: 12,
  ROOM: 13, LABEL: 14, LIGHT: 15, SOIL: 16, TILE: 17, CURTAIN: 18, RECEPTION: 19,
};
const ATLAS = {
  hotel: [0, 0, 256, 64], motel: [0, 64, 256, 64],
  welcome: [0, 128, 128, 64], rooms: [128, 128, 128, 64],
  hotelNo: [0, 192, 64, 32], motelNo: [64, 192, 64, 32],
  key: [128, 192, 64, 32], open: [192, 192, 64, 32], staff: [0, 224, 128, 32],
  recycle: [128, 224, 128, 32],
};

// The same five small textures, with the same bytes, are reused by all four models.
async function sharedTextures() {
  const glass = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
    <rect width="128" height="128" fill="#9fcfc5"/>
    <path d="M5 0H15L12 105H4Z M113 0H123L124 105H116Z" fill="#e7ebd7"/>
    <path d="M8 0V101 M120 0V101" stroke="#cad7c3" stroke-width="2"/>
    <rect x="19" y="102" width="66" height="11" rx="2" fill="#86b8a7"/>
    <rect x="24" y="100" width="20" height="5" rx="2" fill="#d1e0c9"/>
    <path d="M99 105V87 M93 105H105" stroke="#698f83" stroke-width="2"/>
    <path d="M91 88L94 77H104L107 88Z" fill="#e6d9ab"/>
    <rect x="1" y="115" width="126" height="13" fill="#98c6b3"/>
  </svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <rect width="256" height="64" fill="#527d79"/>
    <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="128" y="39" font-size="37" fill="#f8f4e8">리조트호텔</text>
      <text x="128" y="54" font-size="9" letter-spacing="2" fill="#f0dea0">RESORT HOTEL · STAY</text>
      <rect y="64" width="256" height="64" fill="#f0dea0"/>
      <path d="M6 70H250V122H6Z" fill="none" stroke="#987358" stroke-width="2"/>
      <text x="128" y="105" font-size="37" fill="#5c708c">모텔</text>
      <text x="128" y="120" font-size="9" letter-spacing="2" fill="#5c708c">COZY MOTEL · WELCOME</text>
      <rect y="128" width="128" height="64" fill="#527d79"/>
      <circle cx="64" cy="144" r="8" fill="#f0dea0"/>
      <path d="M15 163L41 145L65 161L91 149L113 163Z" fill="#b2decd"/>
      <text x="64" y="183" font-size="15" fill="#f8f4e8">편안한 쉼</text>
      <rect x="128" y="128" width="128" height="64" fill="#5c708c"/>
      <text x="192" y="150" font-size="17" fill="#f0dea0">객실 안내</text>
      <text x="192" y="169" font-size="11" fill="#f8f4e8">깨끗한 객실 · 주차</text>
      <text x="192" y="185" font-size="10" fill="#b2decd">24H CHECK IN</text>
      <rect y="192" width="128" height="32" fill="#5c708c"/>
      <text x="32" y="214" font-size="20" fill="#f8f4e8">17-4</text>
      <text x="96" y="214" font-size="20" fill="#f8f4e8">17-5</text>
      <rect x="128" y="192" width="128" height="32" fill="#f8f4e8"/>
      <text x="160" y="214" font-size="16" fill="#5c708c">키 반납</text>
      <text x="224" y="215" font-size="18" fill="#527d79">영업중</text>
      <text x="64" y="246" font-size="13" fill="#5c708c">관리실 출입문</text>
      <text x="192" y="246" font-size="13" fill="#527d79">분리수거</text>
    </g>
  </svg>`;
  const reception = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
    <rect width="128" height="128" fill="#9fcfc5"/>
    <path d="M3 0H12V108H3Z M116 0H125V108H116Z" fill="#e7ebd7"/>
    <path d="M13 35H51V57H13Z" fill="#e9e2c7"/>
    <path d="M18 52L27 42L35 49L42 44L48 52Z" fill="#789e91"/>
    <rect x="62" y="65" width="28" height="20" rx="2" fill="#5c708c"/>
    <rect x="65" y="68" width="22" height="13" fill="#b0d0e0"/>
    <path d="M76 85V90 M68 90H84" stroke="#5c708c" stroke-width="3"/>
    <rect x="14" y="91" width="100" height="8" rx="2" fill="#d6b890"/>
    <rect x="18" y="99" width="92" height="24" fill="#eee0c4"/>
    <path d="M28 101V121 M40 101V121 M52 101V121 M64 101V121 M76 101V121 M88 101V121 M100 101V121" stroke="#d6c6a6" stroke-width="2"/>
    <path d="M25 90A7 7 0 0 1 39 90Z M31 81H33V84H31Z" fill="#ceb070"/>
    <rect x="100" y="82" width="9" height="10" fill="#ce9678"/>
    <path d="M104 84V65 M104 74L96 68 M104 78L112 70" stroke="#789e91" stroke-width="4"/>
  </svg>`;
  return [await drawing(glass, 128, 128), await drawing(atlas, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(PALETTE.navy, { size: 128, rows: 7, seed: 103 }),
    await drawing(reception, 128, 128)];
}

function stamp(rect, x, y, z, w, h, face = '+z') {
  const p = decal(M.LABEL, x, y, z, w, h, face);
  p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / 256);
  return p;
}

// Local u is horizontal as viewed from outside; v points out from the facade.
function facade(face, cx, cz) {
  const r = face === '+z' ? [1, 0] : face === '-z' ? [-1, 0]
    : face === '+x' ? [0, -1] : [0, 1];
  const n = face === '+z' ? [0, 1] : face === '-z' ? [0, -1]
    : face === '+x' ? [1, 0] : [-1, 0];
  const at = (u, v) => [cx + r[0] * u + n[0] * v, cz + r[1] * u + n[1] * v];
  return {
    block(mat, u, y, v, w, h, d) {
      const [x, z] = at(u, v);
      return box(mat, x, y, z, face.endsWith('x') ? d : w, h, face.endsWith('x') ? w : d);
    },
    pane(u, y, v, w, h, material = M.ROOM) {
      const [x, z] = at(u, v);
      return decal(material, x, y, z, w, h, face);
    },
    label(rect, u, y, v, w, h) {
      const [x, z] = at(u, v);
      return stamp(rect, x, y, z, w, h, face);
    },
  };
}

function window(f, u, y, w, h, split = true, interior = M.ROOM) {
  f.block(M.DOOR, u, y, 0.012, w, h, 0.018);
  f.pane(u, y, 0.024, w - 0.07, h - 0.07, interior);
  for (const s of [-1, 1]) {
    f.block(M.TRIM, u + s * (w / 2 - 0.028), y, 0.035, 0.055, h, 0.045);
    f.block(M.TRIM, u, y + s * (h / 2 - 0.028), 0.035, w - 0.11, 0.055, 0.045);
  }
  if (split) f.block(M.TRIM, u, y, 0.035, 0.045, h - 0.11, 0.045);
  f.block(M.STONE, u, y - h / 2 - 0.025, 0.055, w + 0.12, 0.06, 0.15);
}

function ring(mat, x, y, z, w, d, h, t) {
  box(mat, x - w / 2 + t / 2, y, z, t, h, d - 2 * t);
  box(mat, x + w / 2 - t / 2, y, z, t, h, d - 2 * t);
  for (const s of [-1, 1]) box(mat, x, y, z + s * (d / 2 - t / 2), w, h, t);
}

function hipRoof(x, y, z, w, d, h) {
  const a = [x - w / 2, y, z + d / 2], b = [x + w / 2, y, z + d / 2];
  const c = [x + w / 2, y, z - d / 2], e = [x - w / 2, y, z - d / 2];
  const r = [x - w / 4, y + h, z], s = [x + w / 4, y + h, z];
  const P = [], N = [], U = [], I = [];
  for (const face of [[a, b, s, r], [b, c, s], [c, e, r, s], [e, a, r]]) {
    const u = face[1].map((v, k) => v - face[0][k]);
    const v = face[2].map((q, k) => q - face[0][k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...cross), normal = cross.map((q) => q / len), start = P.length / 3;
    for (const p of face) {
      P.push(...p); N.push(...normal);
      U.push((p[0] - x) / 0.9, (p[2] - z + (p[1] - y) * 0.5) / 0.9);
    }
    I.push(start, start + 1, start + 2);
    if (face.length === 4) I.push(start, start + 2, start + 3);
  }
  allParts().push({ material: M.TILE, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2] } });
}

function plant(x, z, scale = 1, raised = 0) {
  const r = 0.19 * scale, ph = 0.3 * scale;
  cylinder(M.POT, x, raised + ph / 2, z, r, ph, { seg: 8, res: 1 });
  cylinder(M.POT, x, raised + ph - 0.018, z, r + 0.018, 0.045, { seg: 8, res: 1 });
  cylinder(M.SOIL, x, raised + ph + 0.006, z, r - 0.025, 0.012, { seg: 8, res: 1 });
  for (const [i, dx, dz] of [[0, -0.09, 0], [1, 0.08, -0.04], [2, 0, 0.09]]) {
    const p = box(M.LEAF, x + dx * scale, raised + ph + (0.18 + i * 0.015) * scale,
      z + dz * scale, 0.14 * scale, (0.33 + i * 0.03) * scale, 0.12 * scale);
    transform(p, { rotZ: i === 0 ? 23 : -18, rotY: i * 47,
      about: [x + dx * scale, raised + ph, z + dz * scale] });
  }
}

function bench(x, z, w = 1.08) {
  for (const s of [-1, 1]) {
    box(M.METAL, x + s * (w / 2 - 0.12), 0.205, z, 0.055, 0.41, 0.32);
    box(M.METAL, x + s * (w / 2 - 0.12), 0.54, z - 0.145, 0.04, 0.46, 0.04);
  }
  for (let i = 0; i < 3; i++) box(M.WOOD, x, 0.435, z - 0.13 + i * 0.13, w, 0.055, 0.105, { uv: 0.6 });
  for (let i = 0; i < 2; i++) box(M.WOOD, x, 0.61 + i * 0.13, z - 0.15, w, 0.1, 0.045, { uv: 0.6 });
}

function luggageTrolley(x, z, expanded) {
  // An open, narrow brass trolley fits between the original wall sign and canopy post.
  box(M.POST, x, 0.16, z, 0.58, 0.04, 0.36);
  for (const s of [-1, 1]) {
    cylinder(M.METAL, x + s * 0.22, 0.08, z, 0.08, 0.06, { axis: 'x', seg: 8, res: 1 });
    box(M.POST, x + s * 0.25, 0.57, z - 0.12, 0.028, 0.82, 0.028);
  }
  box(M.POST, x, 0.98, z - 0.12, 0.52, 0.028, 0.028);
  roundedBox(M.ACCENT, x - 0.07, 0.4, z + 0.015, 0.33, 0.44, 0.27, 0.025, { seg: 1, res: 2 });
  box(M.POST, x - 0.07, 0.645, z + 0.015, 0.14, 0.05, 0.022);
  for (const s of [-1, 1]) box(M.POST, x - 0.07 + s * 0.06, 0.623, z + 0.015, 0.018, 0.045, 0.022);
  if (expanded) {
    box(M.POT, x + 0.17, 0.325, z + 0.015, 0.15, 0.29, 0.24);
    box(M.POST, x + 0.17, 0.49, z + 0.015, 0.09, 0.04, 0.025);
  }
}

function airConditioner(x, y, z) {
  // The 25 cm original podium setback contains the entire wall-mounted assembly.
  box(M.TRIM, x + 0.1, y, z, 0.18, 0.5, 0.7);
  for (const s of [-1, 1]) box(M.METAL, x + 0.1, y - 0.27, z + s * 0.23, 0.2, 0.045, 0.045);
  cylinder(M.METAL, x + 0.199, y, z - 0.08, 0.18, 0.018, { axis: 'x', seg: 10, res: 1 });
  cylinder(M.TRIM, x + 0.212, y, z - 0.08, 0.055, 0.014, { axis: 'x', seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) box(M.METAL, x + 0.201, y - 0.15 + i * 0.1, z + 0.24, 0.018, 0.018, 0.12);
  box(M.TRIM, x + 0.025, y + 0.38, z + 0.3, 0.035, 0.35, 0.035);
}

function waterTank(x, z) {
  for (const s of [-1, 1]) box(M.METAL, x + s * 0.19, 2.72, z, 0.045, 0.22, 0.43);
  cylinder(M.METAL, x, 3.155, z, 0.265, 0.65, { seg: 10, res: 1 });
  cylinder(M.TRIM, x, 3.5, z, 0.28, 0.045, { seg: 10, res: 1 });
  for (const y of [2.93, 3.34]) cylinder(M.TRIM, x, y, z, 0.273, 0.028, { seg: 10, res: 1 });
  cylinder(M.METAL, x - 0.3, 2.88, z, 0.025, 0.54, { seg: 8, res: 1 });
  box(M.METAL, x - 0.28, 3.145, z, 0.09, 0.05, 0.05);
}

async function makeLodging(row, motel) {
  const { w: W, d: D } = row, expanded = row.h > 10;
  const lw = W - 0.5, ld = D - 1.75, lz = -0.625, front = D / 2 - 1.5;
  const tw = lw * (expanded ? 0.75 : 0.83), td = ld * (expanded ? 0.8 : 0.86);
  const tx = expanded ? -lw * 0.09 : 0, tz = -0.775, levels = expanded ? 5 : 3;
  const towerTop = 2.62 + levels * 1.45, aw = lw * 0.7;
  const wallColor = motel
    ? (expanded ? mix(PALETTE.ivory, PALETTE.blush, 0.72) : PALETTE.butter)
    : (expanded ? mix(PALETTE.ivory, PALETTE.peach, 0.65) : PALETTE.cream);
  const accent = motel ? (expanded ? PALETTE.lilac : PALETTE.clay)
    : (expanded ? PALETTE.navy : PALETTE.teal);
  const materials = [
    { name: 'Flat warm podium render', color: linear(wallColor) },
    { name: 'Original slender ivory frames and coping', color: linear(PALETTE.ivory) },
    { name: 'Original flat jade tower glazing', color: [0.347, 0.624, 0.558, 1] },
    { name: 'Original deep green lobby glass', color: [0.1384, 0.2623, 0.227, 1] },
    { name: 'Original blue grey flat roof strips', color: [0.1221, 0.1779, 0.2016, 1] },
    { name: 'Original terracotta posted canopy', color: [0.4851, 0.159, 0.0887, 1] },
    { name: 'Original 10 cm golden timber posts', color: [0.6172, 0.402, 0.1651, 1] },
    { name: 'Variant accent', color: linear(accent) },
    { name: 'Warm dressed stone', color: linear(PALETTE.sand) },
    { name: 'Matte grey utility metal', color: linear(PALETTE.warmGrey) },
    { name: 'Oak bench slats', texture: 2 },
    { name: 'Fresh planted foliage', color: linear(PALETTE.sage) },
    { name: 'Clay plant pots', color: linear(PALETTE.clay) },
    { name: 'Clean flat jade glass with guest rooms behind it', texture: 0 },
    { name: 'Shared Korean lodging signs and number plates', texture: 1 },
    { name: 'Warm entry lamp diffusers', color: linear(PALETTE.butter) },
    { name: 'Planter earth', color: linear(PALETTE.charcoal) },
    { name: 'B original hipped roof with fine slate courses', texture: 3 },
    { name: 'Curtain and blind trim', color: linear(PALETTE.cream) },
    { name: 'Clean jade lobby glazing with reception desk behind it', texture: 4 },
  ];

  // Original podium bounds and roof-strip bounds, centred at z=-0.625.
  box(M.STONE, 0, 0.09, lz, lw + 0.15, 0.18, ld + 0.15);
  box(M.WALL, 0, 1.33, lz, lw, 2.3, ld);
  box(M.ROOF, 0, 2.545, lz, W - 0.1, 0.13, D - 1.35);
  ring(M.TRIM, 0, 2.62, lz, W, D - 1.25, 0.28, 0.1);
  // A narrow painted skirting line keeps the large rendered walls completely flat.
  for (const s of [-1, 1]) box(M.ACCENT, s * (lw / 2 + 0.009), 0.29, lz, 0.018, 0.12, ld - 0.12);
  box(M.ACCENT, 0, 0.29, lz - ld / 2 - 0.009, lw, 0.12, 0.018);

  box(M.STONE, tx, 2.54, tz, tw + 0.15, 0.16, td + 0.15);
  box(M.GLASS, tx, (2.62 + towerTop) / 2, tz, tw, towerTop - 2.62, td);
  box(M.ROOF, tx, towerTop + 0.065, tz, tw + 0.4, 0.13, td + 0.4);
  ring(M.TRIM, tx, towerTop + 0.14, tz, tw + 0.5, td + 0.5, 0.28, 0.1);

  // Floor bands and 5.5 cm mullions retain the originals' thickness.
  const faces = [
    { f: facade('+z', tx, tz + td / 2), width: tw, bays: 4 },
    { f: facade('-z', tx, tz - td / 2), width: tw, bays: 3 },
    { f: facade('+x', tx + tw / 2, tz), width: td, bays: 2 },
    { f: facade('-x', tx - tw / 2, tz), width: td, bays: 2 },
  ];
  for (let i = 1; i <= levels; i++) ring(M.TRIM, tx, 2.62 + i * 1.45 + 0.04, tz, tw + 0.06, td + 0.06, 0.08, 0.065);
  for (const { f, width, bays } of faces) {
    const span = width - 0.3, pitch = span / bays;
    for (let i = 0; i <= bays; i++) f.block(M.TRIM, -span / 2 + i * pitch,
      (2.62 + towerTop) / 2, 0.0255, 0.055, towerTop - 2.62, 0.045);
    for (let floor = 0; floor < levels; floor++) for (let bay = 0; bay < bays; bay++) {
      const pane = f.pane(-span / 2 + (bay + 0.5) * pitch, 2.62 + floor * 1.45 + 0.745,
        0.007, pitch - 0.065, 1.32);
      if ((bay + floor) % 2) pane.uvs = pane.uvs.map((v, i) => i % 2 ? v : 1 - v);
    }
  }

  const entry = facade('+z', row.entrance?.x ?? 0, front);
  // Original recessed lobby door, refined as framed leaves with visible pull bars.
  entry.block(M.DOOR, 0, 1.03, 0.055, 0.95, 1.7, 0.065);
  for (const s of [-1, 1]) entry.block(M.TRIM, s * 0.515, 1.09, 0.04, 0.08, 1.82, 0.08);
  entry.block(M.TRIM, 0, 1.96, 0.04, 0.95, 0.08, 0.08);
  for (const x of [-0.285, 0, 0.285]) entry.block(M.POST, x, 1.03, 0.096, 0.018, 1.5, 0.018);
  for (const x of [-0.12, 0.12]) {
    entry.block(M.POST, x, 1.04, 0.16, 0.025, 0.25, 0.025);
    for (const s of [-1, 1]) entry.block(M.POST, x, 1.04 + s * 0.1, 0.119, 0.025, 0.025, 0.07);
  }
  entry.block(M.STONE, 0, 0.04, 0.49, 1.25, 0.08, 0.62);
  entry.block(M.STONE, 0, 0.115, 0.26, 1.1, 0.15, 0.3);
  entry.block(M.ACCENT, 0, 0.018, 1.17, 0.96, 0.036, 0.4);
  entry.label(ATLAS.open, -0.14, 1.54, 0.092, 0.23, 0.065);

  // Preserve the small inner awning and the large outer canopy, with two original posts.
  box(M.ACCENT, 0, 2.115, front + 0.35, lw * 0.6, 0.13, 0.85);
  box(M.CANOPY, 0, 2.215, front + 0.75, aw, 0.13, 1.5);
  for (const s of [-1, 1]) box(M.POST, s * (aw / 2 - 0.1), 1.075, D / 2 - 0.1, 0.1, 2.15, 0.1);
  box(M.ACCENT, 0, 2.51, D / 2 - 0.055, aw * 0.9, 0.46, 0.08);
  stamp(motel ? ATLAS.motel : ATLAS.hotel, 0, 2.51, D / 2 - 0.012, aw * 0.9 - 0.065, 0.4);
  for (const x of [-0.8, 0.8]) {
    box(M.POST, x, 2.13, front + 0.85, 0.31, 0.04, 0.2);
    box(M.LIGHT, x, 2.102, front + 0.85, 0.25, 0.016, 0.15);
  }
  // Retain the original wall plaque location on the left of the door.
  entry.block(M.POST, -lw * 0.28, 1.475, 0.045, 1.1, 0.75, 0.09);
  entry.label(motel ? ATLAS.rooms : ATLAS.welcome, -lw * 0.28, 1.475, 0.093, 1.01, 0.66);
  window(entry, lw * 0.28, 1.43, 1.25, 0.96, true, M.RECEPTION);
  entry.block(M.ACCENT, 0.83, 1.98, 0.04, 0.36, 0.2, 0.08);
  entry.label(motel ? ATLAS.motelNo : ATLAS.hotelNo, 0.83, 1.98, 0.083, 0.32, 0.16);
  for (const s of [-1, 1]) {
    entry.block(M.METAL, s * 0.72, 1.72, 0.05, 0.12, 0.3, 0.1);
    entry.block(M.LIGHT, s * 0.72, 1.72, 0.115, 0.095, 0.2, 0.03);
  }
  if (motel) {
    entry.block(M.ACCENT, -0.77, 1.075, 0.09, 0.27, 0.4, 0.18);
    entry.block(M.METAL, -0.77, 1.16, 0.187, 0.18, 0.028, 0.014);
    entry.label(ATLAS.key, -0.77, 1.0, 0.183, 0.23, 0.115);
  } else luggageTrolley(-1.39, front + 0.42, expanded);
  bench(lw * 0.28, front + 0.45, motel ? 1.02 : 1.15);
  for (const s of [-1, 1]) plant(s * (lw / 2 - 0.34), front + 0.57, expanded ? 1.08 : 0.95);
  roundedBox(M.ACCENT, -0.98, 0.265, front + 1.04, 0.29, 0.53, 0.3, 0.025, { seg: 1, res: 2 });
  box(M.METAL, -0.98, 0.55, front + 1.04, 0.32, 0.045, 0.33);
  stamp(ATLAS.recycle, -0.98, 0.33, front + 1.195, 0.23, 0.058);

  // Both side walls have framed lobby windows, without enlarging the podium.
  for (const side of [-1, 1]) {
    const sf = facade(side > 0 ? '+x' : '-x', side * lw / 2, lz);
    window(sf, 0.55, 1.47, 1.2, 0.85);
    window(sf, -1.02, 1.47, 1.0, 0.85);
  }
  airConditioner(lw / 2, 0.94, lz - 0.52);
  const rear = facade('-z', 0, -D / 2 + 0.25);
  rear.block(M.ACCENT, 0, 1.105, 0.03, 0.86, 1.85, 0.065);
  for (const s of [-1, 1]) rear.block(M.TRIM, s * 0.47, 1.105, 0.045, 0.065, 1.91, 0.09);
  rear.block(M.TRIM, 0, 2.035, 0.045, 0.875, 0.065, 0.09);
  rear.block(M.POST, -0.27, 1.12, 0.085, 0.045, 0.18, 0.045);
  rear.block(M.STONE, 0, 0.09, 0.12, 1.08, 0.18, 0.22);
  rear.label(ATLAS.staff, 0, 1.75, 0.066, 0.64, 0.16);
  for (const s of [-1, 1]) window(rear, s * 1.55, 1.37, 1.03, 0.83);
  for (const s of [-1, 1]) {
    const px = s * (lw / 2 - 0.08), pz = -D / 2 + 0.18;
    cylinder(M.METAL, px, 1.34, pz, 0.037, 2.54, { seg: 8, res: 4 });
    for (const y of [0.42, 2.05]) box(M.TRIM, px, y, pz + 0.04, 0.11, 0.045, 0.11);
    box(M.METAL, px, 0.09, pz - 0.025, 0.074, 0.074, 0.12);
  }
  waterTank(W / 2 - 0.4, -0.9);

  if (expanded) {
    const pw = tw * 0.58, pd = td * 0.65, px = tx - 0.3, pz = tz - 0.05;
    box(M.STONE, px, 10.02, pz, pw + 0.15, 0.16, pd + 0.15);
    box(M.WALL, px, 10.7, pz, pw, 1.2, pd);
    hipRoof(px, 11.3, pz, pw + 0.4, pd + 0.4, 0.7);
    ring(M.ROOF, px, 11.3, pz, pw + 0.5, pd + 0.5, 0.12, 0.1);
    const pf = facade('+z', px, pz + pd / 2);
    window(pf, 0.5, 10.7, 0.76, 0.62, false);
    pf.block(M.ACCENT, -0.68, 10.54, 0.025, 0.65, 0.88, 0.045);
    for (const s of [-1, 1]) pf.block(M.TRIM, -0.68 + s * 0.3425, 10.54, 0.03, 0.035, 0.88, 0.06);
    pf.block(M.TRIM, -0.68, 11.0, 0.034, 0.72, 0.045, 0.07);
    pf.block(M.POST, -0.9, 10.55, 0.058, 0.035, 0.12, 0.025);
    const vent = facade('-z', px, pz - pd / 2);
    vent.block(M.METAL, 0.42, 10.72, 0.018, 0.72, 0.44, 0.036);
    for (let i = 0; i < 5; i++) vent.block(M.TRIM, 0.42, 10.56 + i * 0.08, 0.045, 0.65, 0.035, 0.03);
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}

export const makeResort = (row) => makeLodging(row, false);
export const makeMotel = (row) => makeLodging(row, true);
