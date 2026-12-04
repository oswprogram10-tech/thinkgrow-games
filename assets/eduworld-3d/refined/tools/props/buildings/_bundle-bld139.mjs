// L20 tourist information centres and neighbourhood festival offices.
// The original hip roofs, offset roof pavilions, four slender canopy posts,
// long tourist passage and round festival porch are deliberately retained.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

const M = {
  wall: 0, trim: 1, plinth: 2, roof: 3, edge: 4, accent: 5, glass: 6,
  wood: 7, metal: 8, brass: 9, dark: 10, leaf: 11, leafLight: 12,
  pot: 13, paper: 14, blush: 15, yellow: 16, blue: 17, sign: 18, print: 19,
};
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (rgb) => [...rgb.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const LOOKS = {
  '04a': { wall: mix(PALETTE.butter, PALETTE.cream, 0.5), roof: mix(PALETTE.teal, PALETTE.navy, 0.55), accent: PALETTE.teal, pot: PALETTE.clay },
  '04b': { wall: mix(PALETTE.peach, PALETTE.cream, 0.22), roof: PALETTE.navy, accent: PALETTE.mint, pot: PALETTE.clay },
  '05a': { wall: mix(PALETTE.peach, PALETTE.cream, 0.42), roof: mix(PALETTE.navy, PALETTE.charcoal, 0.12), accent: PALETTE.clay, pot: PALETTE.blush },
  '05b': { wall: mix(PALETTE.mint, PALETTE.sage, 0.48), roof: mix(PALETTE.teal, PALETTE.navy, 0.35), accent: PALETTE.clay, pot: PALETTE.peach },
};

// All four GLBs contain these same four images, including the same sign atlas.
// The only 512 px image is the large Korean signboard drawing.
async function textures() {
  const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <rect x="3" y="3" width="506" height="74" rx="8" fill="#467f7d"/>
    <circle cx="41" cy="40" r="24" fill="#f0dea0"/>
    <text x="41" y="57" font-family="sans-serif" font-weight="bold" font-size="44" text-anchor="middle" fill="#467f7d">i</text>
    <text x="287" y="55" ${font} font-size="47" text-anchor="middle" fill="#f8f4e8">관광안내센터</text>
    <rect x="3" y="83" width="506" height="74" rx="8" fill="#ae6752"/>
    <path d="M19 134 L29 101 L43 127 L59 101 L69 134Z" fill="#f0dea0"/>
    <text x="288" y="135" ${font} font-size="43" text-anchor="middle" fill="#f8f4e8">지역축제 운영동</text>
    <rect x="3" y="163" width="249" height="43" rx="5" fill="#467f7d"/>
    <text x="128" y="194" ${font} font-size="26" text-anchor="middle" fill="#f8f4e8">여행 안내 · 쉼터</text>
    <rect x="260" y="163" width="249" height="43" rx="5" fill="#ae6752"/>
    <text x="384" y="194" ${font} font-size="26" text-anchor="middle" fill="#f8f4e8">마을 축제 · 안내</text>
    <rect x="3" y="212" width="122" height="41" rx="5" fill="#5c708c"/>
    <text x="64" y="242" ${font} font-size="25" text-anchor="middle" fill="#f8f4e8">20-4</text>
    <rect x="131" y="212" width="122" height="41" rx="5" fill="#5c708c"/>
    <text x="192" y="242" ${font} font-size="25" text-anchor="middle" fill="#f8f4e8">20-5</text>
    <rect x="259" y="212" width="122" height="41" rx="5" fill="#467f7d"/>
    <text x="320" y="241" ${font} font-size="23" text-anchor="middle" fill="#f8f4e8">안내중</text>
    <rect x="387" y="212" width="122" height="41" rx="5" fill="#ae6752"/>
    <text x="448" y="241" ${font} font-size="23" text-anchor="middle" fill="#f8f4e8">운영본부</text>
  </svg>`;
  const notices = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="128" height="256" fill="#f8f4e8"/><rect x="128" width="128" height="256" fill="#f8f4e8"/>
    <rect x="4" y="4" width="120" height="29" fill="#467f7d"/>
    <text x="64" y="25" ${font} font-size="17" text-anchor="middle" fill="#f8f4e8">우리 동네 지도</text>
    <rect x="8" y="40" width="112" height="159" fill="#bacca8"/>
    <path d="M9 176 Q49 132 72 115 T116 49" fill="none" stroke="#b0d0e0" stroke-width="16"/>
    <path d="M14 61 H96 V184 M10 112 H119 M41 40 V192" fill="none" stroke="#f8f4e8" stroke-width="8"/>
    <path d="M18 67 H32 V89 H18Z M54 51 H77 V78 H54Z M54 129 H73 V155 H54Z M87 135 H108 V162 H87Z" fill="#ce9678"/>
    <circle cx="42" cy="113" r="8" fill="#ae6752" stroke="#f8f4e8" stroke-width="3"/>
    <text x="64" y="220" ${font} font-size="15" text-anchor="middle" fill="#467f7d">산책길 · 공원</text>
    <text x="64" y="243" ${font} font-size="13" text-anchor="middle" fill="#5c708c">09:00 ~ 18:00</text>
    <rect x="132" y="4" width="120" height="29" fill="#ae6752"/>
    <text x="192" y="25" ${font} font-size="18" text-anchor="middle" fill="#f8f4e8">우리 동네 축제</text>
    <path d="M134 49 Q190 76 250 49" fill="none" stroke="#5c708c" stroke-width="2"/>
    <path d="M142 51 L158 55 L150 75Z M166 59 L182 62 L174 81Z M191 62 L207 59 L200 80Z M216 57 L232 53 L226 75Z" fill="#ce9678"/>
    <circle cx="191" cy="115" r="26" fill="#f0dea0"/>
    <path d="M175 128 V101 L185 96 V119 Q203 111 208 124 Q209 139 197 138 Q184 137 193 126" fill="#ae6752"/>
    <text x="192" y="167" ${font} font-size="17" text-anchor="middle" fill="#ae6752">마을 음악회</text>
    <text x="192" y="192" ${font} font-size="15" text-anchor="middle" fill="#5c708c">토요일 14:00</text>
    <path d="M143 208 H241 M143 215 H230 M143 222 H237" stroke="#b0aaa2" stroke-width="3"/>
    <text x="192" y="244" ${font} font-size="14" text-anchor="middle" fill="#ae6752">함께 즐겨요!</text>
  </svg>`;
  return [
    await drawing(signs, 512, 256),
    await drawing(notices, 256, 256),
    await roofTexture(PALETTE.white, { size: 128, rows: 6, seed: 139 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 139 }),
  ];
}

function materials(look) {
  const solid = (name, color) => ({ name, color: linear(color) });
  return [
    solid('Flat painted render', look.wall), solid('Ivory joinery and canopy posts', PALETTE.ivory),
    solid('Sandstone footing', PALETTE.sand), { name: 'Small slate roof courses', texture: 2, color: linear(look.roof) },
    solid('Folded roof edges', look.roof), solid('Painted doors and brackets', look.accent),
    // The originals have opaque, flat green glazing with these linear colours.
    { name: 'Original clean jade glass', color: [0.347, 0.624, 0.558, 1] },
    { name: 'Oak bench slats', texture: 3 }, solid('Painted steel', PALETTE.steel),
    solid('Brass hardware', PALETTE.brass), solid('Charcoal vents and soil', PALETTE.charcoal),
    solid('Sage leaves', PALETTE.sage), solid('Mint leaves', PALETTE.mint),
    solid('Terracotta planters', look.pot), solid('Paper and curtains', PALETTE.white),
    solid('Rose festival pennants', PALETTE.blush), solid('Butter festival pennants', PALETTE.butter),
    solid('Sky blue festival pennants', PALETTE.sky),
    { name: 'Shared Korean signboards', texture: 0 }, { name: 'Shared neighbourhood map and event poster', texture: 1 },
  ];
}

function face(material, vertices, normal, uv = 0.9) {
  const p = vertices.flat();
  const n = normal || (() => {
    const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...c); return c.map((v) => v / l);
  })();
  const dominant = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = dominant === 1 ? [0, 2] : dominant === 0 ? [2, 1] : [0, 1];
  const part = {
    material, positions: p, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((v) => axes.map((a) => v[a] / uv)),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k]))) },
  };
  allParts().push(part); return part;
}

function oriented(x, y, z, facing, fn) {
  const first = allParts().length;
  fn();
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function print(rect, x, y, z, w, h, facing = '+z', material = M.sign) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect, tw = material === M.sign ? 512 : 256;
  p.uvs = [u / tw, (v + rh) / 256, (u + rw) / tw, (v + rh) / 256, (u + rw) / tw, v / 256, u / tw, v / 256];
  return p;
}

function hipRoof(x, eave, z, w, d, rise) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const a = [x0, eave, z1], b = [x1, eave, z1], c = [x1, eave, z0], e = [x0, eave, z0];
  const r0 = [x - w / 4, eave + rise, z], r1 = [x + w / 4, eave + rise, z];
  face(M.roof, [a, b, r1, r0], undefined, 1.65); face(M.roof, [c, e, r0, r1], undefined, 1.65);
  face(M.roof, [e, a, r0], undefined, 1.65); face(M.roof, [b, c, r1], undefined, 1.65);
  for (const s of [-1, 1]) {
    box(M.edge, x, eave, z + s * d / 2, w, 0.12, 0.10);
    box(M.edge, x + s * w / 2, eave, z, 0.10, 0.12, d);
  }
  box(M.edge, x, eave + rise - 0.022, z, w / 2 + 0.045, 0.044, 0.075);
}

function windowAt(x, y, z, facing, w = 0.93, h = 1.28, flowers = false) {
  oriented(x, y, z, facing, () => {
    // Flat pane, frame, cross and sill are at distinct depths.
    decal(M.glass, 0, 0, 0.038, w - 0.13, h - 0.13, '+z');
    for (const sx of [-1, 1]) box(M.trim, sx * (w / 2 - 0.0325), 0, 0.048, 0.065, h, 0.086);
    for (const sy of [-1, 1]) box(M.trim, 0, sy * (h / 2 - 0.0325), 0.048, w - 0.13, 0.065, 0.086);
    box(M.trim, 0, 0, 0.065, 0.035, h - 0.13, 0.034);
    box(M.trim, 0, -0.04, 0.065, w - 0.13, 0.035, 0.034);
    for (const sx of [-1, 1]) box(M.paper, sx * (w / 2 - 0.108), 0.015, 0.045, 0.07, h - 0.18, 0.012);
    box(M.trim, 0, -h / 2 - 0.035, 0.07, w + 0.09, 0.07, 0.19);
    box(M.plinth, 0, h / 2 + 0.035, 0.034, w + 0.08, 0.045, 0.12);
    // Small books sit in the reveal behind the original opaque pane.
    for (let i = 0; i < 3; i++) box([M.blue, M.blush, M.yellow][i], -0.16 + i * 0.10, -h / 2 + 0.16, 0.014, 0.065, 0.22 + i * 0.025, 0.025);
    if (flowers) {
      box(M.pot, 0, -h / 2 - 0.02, 0.155, w * 0.72, 0.19, 0.17);
      box(M.dark, 0, -h / 2 + 0.079, 0.155, w * 0.64, 0.008, 0.14);
      for (const sx of [-0.24, 0, 0.24]) {
        box(M.leaf, sx * w, -h / 2 + 0.17, 0.155, 0.15, 0.17, 0.12);
        cylinder(M.blush, sx * w, -h / 2 + 0.27, 0.155, 0.057, 0.04, { seg: 7, res: 1 });
      }
    }
  });
}

function lamp(x, y, z, facing = '+z') {
  oriented(x, y, z, facing, () => {
    box(M.edge, 0, 0.02, 0.035, 0.12, 0.24, 0.07);
    box(M.brass, 0, 0.08, 0.13, 0.045, 0.04, 0.20);
    roundedBox(M.yellow, 0, -0.025, 0.20, 0.15, 0.19, 0.13, 0.018, { seg: 1, res: 1 });
    box(M.edge, 0, 0.08, 0.20, 0.20, 0.05, 0.18);
    box(M.edge, 0, -0.14, 0.20, 0.19, 0.035, 0.17);
  });
}

function door(x, z, festival, { wide = false, stepEnd = z + 0.58 } = {}) {
  const w = wide ? 1.06 : 0.94, h = wide ? 1.98 : 1.92, bottom = 0.18;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + 0.04), bottom + h / 2, z + 0.035, 0.075, h + 0.08, 0.11);
  box(M.trim, x, bottom + h + 0.025, z + 0.035, w + 0.155, 0.09, 0.11);
  box(M.accent, x, bottom + h / 2, z + 0.045, w, h, 0.065);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * w * 0.31, bottom + h / 2, z + 0.082, 0.018, h - 0.22, 0.012);
    box(M.edge, x + s * w * 0.24, 0.62, z + 0.084, w * 0.35, 0.43, 0.018);
  }
  box(M.trim, x, bottom + h / 2, z + 0.088, 0.025, h, 0.015);
  decal(M.glass, x, 1.53, z + 0.084, w - 0.17, 0.50, '+z');
  box(M.brass, x + w * 0.29, 1.03, z + 0.105, 0.027, 0.27, 0.025);
  box(M.brass, x + w * 0.29, 1.14, z + 0.087, 0.035, 0.035, 0.060);
  box(M.brass, x + w * 0.29, 0.92, z + 0.087, 0.035, 0.035, 0.060);
  box(M.plinth, x, 0.05, (z + stepEnd) / 2, w + 0.34, 0.10, stepEnd - z);
  const upperEnd = Math.min(z + 0.25, stepEnd);
  box(M.trim, x, 0.125, (z - 0.01 + upperEnd) / 2, w + 0.18, 0.09, upperEnd - z + 0.01);
  print(festival ? [390, 214, 116, 36] : [262, 214, 116, 36], x, 1.10, z + 0.087, 0.42, 0.13);
}

function signboard(x, y, z, w, h, festival, facing = '+z', small = false) {
  oriented(x, y, z, facing, () => {
    roundedBox(M.trim, 0, 0, 0.045, w + 0.10, h + 0.08, 0.09, 0.022, { seg: 1, res: 10 });
    const rect = small ? (festival ? [264, 166, 242, 37] : [6, 166, 242, 37]) : [6, festival ? 86 : 6, 500, 68];
    print(rect, 0, 0, 0.094, w, h);
  });
}

function notice(x, y, z, festival, facing = '+z') {
  oriented(x, y, z, facing, () => {
    box(M.wood, 0, 0, 0.035, 0.78, 1.39, 0.07);
    print([festival ? 131 : 3, 3, 122, 250], 0, 0, 0.074, 0.67, 1.27, '+z', M.print);
    box(M.edge, 0, 0.73, 0.06, 0.90, 0.065, 0.18);
  });
}

function rearServiceDoor(back, festival) {
  oriented(0, 0, back, '-z', () => {
    box(M.accent, 0, 1.08, 0.047, 0.82, 1.86, 0.06);
    for (const sx of [-1, 1]) box(M.trim, sx * 0.445, 1.10, 0.045, 0.065, 1.94, 0.09);
    box(M.trim, 0, 2.045, 0.045, 0.955, 0.07, 0.09);
    decal(M.glass, 0, 1.55, 0.082, 0.64, 0.47, '+z');
    box(M.trim, 0, 1.55, 0.094, 0.028, 0.47, 0.016);
    box(M.brass, 0.28, 1.02, 0.105, 0.026, 0.24, 0.035);
    box(M.plinth, 0, 0.045, 0.11, 1.12, 0.09, 0.22);
    box(M.trim, 0, 0.12, 0.065, 0.98, 0.06, 0.13);
    box(M.edge, 0, 2.18, 0.10, 1.09, 0.065, 0.20);
    print(festival ? [390, 214, 116, 36] : [262, 214, 116, 36], 0, 1.15, 0.083, 0.41, 0.12);
  });
}

function plant(x, z, scale = 1) {
  const r = 0.18 * scale, h = 0.31 * scale;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 10, res: 1 });
  cylinder(M.pot, x, h - 0.025 * scale, z, r + 0.024 * scale, 0.055 * scale, { seg: 10, res: 1 });
  cylinder(M.dark, x, h + 0.005, z, r * 0.84, 0.013, { seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.39996, rr = 0.085 * scale;
    cylinder(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * rr, h + (0.14 + i * 0.028) * scale, z + Math.sin(a) * rr,
      (0.105 - i * 0.008) * scale, (0.27 + i * 0.04) * scale, { seg: 7, res: 1 });
  }
}

function bench(x, z, w = 1.37) {
  for (const sx of [-1, 1]) {
    box(M.edge, x + sx * w * 0.36, 0.22, z, 0.065, 0.44, 0.32);
    box(M.edge, x + sx * w * 0.36, 0.64, z - 0.15, 0.055, 0.46, 0.055);
    box(M.edge, x + sx * w * 0.36, 0.56, z, 0.055, 0.055, 0.35);
  }
  for (let i = 0; i < 3; i++) {
    roundedBox(M.wood, x, 0.46, z - 0.13 + i * 0.13, w, 0.065, 0.11, 0.01, { res: 10, seg: 1, uv: 0.8 });
    box(M.wood, x, 0.64 + i * 0.11, z - 0.16, w, 0.08, 0.048, { uv: 0.8 });
  }
}

function bins(x, z) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.36;
    box(i ? M.accent : M.edge, xx, 0.26, z, 0.29, 0.52, 0.29);
    box(M.trim, xx, 0.54, z, 0.32, 0.055, 0.32);
    box(M.dark, xx, 0.45, z + 0.147, 0.15, 0.045, 0.008);
    decal(M.paper, xx, 0.27, z + 0.150, 0.10, 0.10, '+z');
  }
}

function aircon(x, y, z, facing = '+x') {
  oriented(x, y, z, facing, () => {
    const first = allParts().length;
    for (const sx of [-1, 1]) {
      box(M.edge, sx * 0.28, -0.31, 0.17, 0.055, 0.055, 0.34);
      box(M.edge, sx * 0.28, -0.23, 0.022, 0.055, 0.20, 0.045);
    }
    roundedBox(M.trim, 0, 0, 0.15, 0.79, 0.51, 0.30, 0.025, { seg: 1, res: 1 });
    cylinder(M.dark, -0.13, 0, 0.308, 0.177, 0.016, { axis: 'z', seg: 12, res: 1 });
    for (let i = -2; i <= 2; i++) box(M.metal, -0.13 + i * 0.059, 0, 0.324, 0.014, 0.29, 0.018);
    cylinder(M.metal, -0.13, 0, 0.342, 0.047, 0.018, { axis: 'z', seg: 8, res: 1 });
    for (let i = 0; i < 4; i++) box(M.edge, 0.23, -0.11 + i * 0.075, 0.308, 0.14, 0.013, 0.014);
    box(M.trim, 0.44, 0.13, 0.055, 0.09, 0.065, 0.11);
    // Slim wall-mounted compressor: stay inside the catalog roof overhang.
    for (const part of allParts().slice(first)) {
      for (let i = 2; i < part.positions.length; i += 3) part.positions[i] *= 0.61;
      transform(part, {});
    }
  });
}

function drain(x, back, top) {
  cylinder(M.metal, x, (top + 0.12) / 2, back - 0.12, 0.033, top - 0.12, { seg: 8, res: 10 });
  for (const y of [0.55, 1.85, top - 0.28]) box(M.edge, x, y, back - 0.076, 0.10, 0.04, 0.14);
  cylinder(M.metal, x, 0.12, back - 0.13, 0.041, 0.11, { axis: 'z', seg: 8, res: 1 });
}

function waterTank(x, z) {
  for (const sx of [-1, 1]) box(M.edge, x + sx * 0.24, 3.91, z, 0.075, 0.20, 0.55);
  cylinder(M.metal, x, 4.24, z, 0.35, 0.63, { seg: 12, res: 1 });
  for (const y of [4.00, 4.47]) cylinder(M.edge, x, y, z, 0.359, 0.025, { seg: 12, res: 1 });
  cylinder(M.trim, x, 4.58, z, 0.38, 0.055, { seg: 12, res: 1 });
  cylinder(M.edge, x + 0.43, 4.05, z, 0.032, 0.48, { seg: 8, res: 1 });
  box(M.edge, x + 0.35, 4.28, z, 0.19, 0.055, 0.055);
}

function pennants(x, y, z, w, count = 9) {
  cylinder(M.edge, x, y, z, 0.011, w, { axis: 'x', seg: 6, res: 10 });
  for (let i = 0; i < count; i++) {
    const xx = x - w / 2 + (i + 0.5) * w / count;
    const ww = Math.min(0.30, w / count * 0.73);
    const vs = [[xx - ww / 2, y - 0.02, z + 0.008], [xx, y - 0.31, z + 0.008], [xx + ww / 2, y - 0.02, z + 0.008]];
    face([M.blush, M.yellow, M.blue, M.accent][i % 4], vs);
    face([M.blush, M.yellow, M.blue, M.accent][i % 4], [...vs].reverse());
  }
}

function longTouristCanopy(front, maxZ) {
  const z0 = -2.17125, z1 = maxZ, y = 3.15, peak = 3.70;
  face(M.roof, [[-0.55, y, z1], [0, peak, z1], [0, peak, z0], [-0.55, y, z0]]);
  face(M.roof, [[0, peak, z1], [0.55, y, z1], [0.55, y, z0], [0, peak, z0]]);
  face(M.edge, [[-0.55, y, z1], [0.55, y, z1], [0, peak, z1]]);
  for (const sx of [-1, 1]) {
    box(M.edge, sx * 0.55, 3.10, (z0 + z1) / 2, 0.09, 0.12, z1 - z0);
    for (const zz of [front + 1.48, z1 - 0.15]) {
      box(M.trim, sx * 0.51, 1.57, zz, 0.10, 3.14, 0.10);
      box(M.plinth, sx * 0.51, 0.065, zz, 0.17, 0.13, 0.17);
    }
  }
  cylinder(M.edge, 0, 3.72, (z0 + z1) / 2, 0.05, z1 - z0, { axis: 'z', seg: 6, res: 10 });
  box(M.trim, 0, 3.04, z1 - 0.14, 1.08, 0.09, 0.10);
  box(M.brass, 0, 2.89, z1 - 0.14, 0.025, 0.25, 0.035);
  signboard(0, 2.73, z1 - 0.19, 0.87, 0.23, false, '+z', true);
}

function domePorch(front, maxZ, entrance, festival) {
  const r = 2.02436, cz = 1.61337, n = 20;
  cylinder(M.trim, 0, 1.485, cz, r, 2.65, { seg: n, res: 10 });
  cylinder(M.plinth, 0, 0.13, cz, r + 0.02, 0.26, { seg: n, res: 10 });
  const radius = r + 0.12, eave = 2.81, rise = 0.75;
  // Six shallow rings reproduce the original elliptical dome, not a new cone.
  for (let j = 0; j < 6; j++) {
    const a0 = j * Math.PI / 12, a1 = (j + 1) * Math.PI / 12;
    const rr0 = Math.cos(a0) * radius, rr1 = Math.cos(a1) * radius;
    const y0 = eave + Math.sin(a0) * rise, y1 = eave + Math.sin(a1) * rise;
    for (let i = 0; i < n; i++) {
      const b0 = i * Math.PI * 2 / n, b1 = (i + 1) * Math.PI * 2 / n;
      face(M.roof, [[Math.cos(b0) * rr0, y0, cz + Math.sin(b0) * rr0],
        [Math.cos(b1) * rr0, y0, cz + Math.sin(b1) * rr0],
        [Math.cos(b1) * rr1, y1, cz + Math.sin(b1) * rr1],
        [Math.cos(b0) * rr1, y1, cz + Math.sin(b0) * rr1]].reverse(), undefined, 1.65);
    }
  }
  cylinder(M.edge, 0, eave + 0.025, cz, radius, 0.065, { seg: n, res: 10, caps: false });
  // Projecting original portal joins the curved masonry; its leaf is at the catalog entrance.
  const doorZ = entrance.z - 0.045;
  box(M.trim, entrance.x, 1.20, 3.63, 1.24, 2.12, 0.29);
  door(entrance.x, doorZ, festival, { wide: true, stepEnd: maxZ });
  for (const sx of [-1, 1]) box(M.accent, sx * 0.86, 2.39, 3.52, 0.07, 0.21, 0.30);
  signboard(0, 2.39, 3.66, 2.78, 0.43, true);
  for (const sx of [-1, 1]) {
    const xx = sx * 1.66, zz = cz + 1.10;
    const first = allParts().length;
    windowAt(0, 0, 0, '+z', 0.72, 1.15, false);
    for (const p of allParts().slice(first)) transform(p, { rotY: sx * 54, move: [xx, 1.39, zz] });
  }
  lamp(-0.83, 1.95, 3.48);
}

async function makeBuilding(row, festival) {
  const expanded = /-b-v1$/.test(row.short || row.id), key = `${festival ? '05' : '04'}${expanded ? 'b' : 'a'}`;
  const look = LOOKS[key], W = row.w, D = row.d, H = row.h;
  const entrance = row.entrance || { x: 0, z: D / 2, nx: 0, nz: 1 };
  const bodyW = W - 0.50;
  const back = -D / 2 + 0.25;
  const bodyD = expanded ? (festival ? 5.04110 : 5.56190) : D - 1.125;
  const front = back + bodyD, cz = (front + back) / 2;
  const top = expanded ? 3.68 : 3.38;
  box(M.plinth, 0, 0.09, cz, bodyW + 0.15, 0.18, bodyD + 0.15);
  box(M.wall, 0, (0.18 + top) / 2, cz, bodyW, top - 0.18, bodyD);
  for (const s of [-1, 1]) {
    box(M.plinth, 0, 0.29, s > 0 ? front + 0.018 : back - 0.018, bodyW, 0.22, 0.036);
    box(M.trim, 0, top - 0.16, s > 0 ? front + 0.025 : back - 0.025, bodyW, 0.085, 0.05);
    for (let i = 0; i < 5; i++) box(M.trim, s * (bodyW / 2 - 0.10), 0.55 + i * 0.47, front + 0.025, 0.20, 0.15, 0.05);
  }

  if (!expanded) {
    hipRoof(0, top, cz, W - 0.10, bodyD + 0.40, H - top);
    // A low vent rests on the existing hip and remains below the original ridge.
    const vx = bodyW / 2 - 0.70;
    cylinder(M.edge, vx, 3.75, cz, 0.11, 0.30, { seg: 8, res: 1 });
    cylinder(M.metal, vx, 3.91, cz, 0.16, 0.055, { seg: 8, res: 1 });
  } else {
    const roofW = W - 0.10, roofD = bodyD + 0.40;
    box(M.edge, 0, 3.745, cz, roofW, 0.13, roofD);
    for (const sx of [-1, 1]) box(M.wall, sx * roofW / 2, 3.82, cz, 0.10, 0.28, roofD);
    for (const sz of [-1, 1]) box(M.wall, 0, 3.82, cz + sz * roofD / 2, roofW, 0.28, 0.10);
    // Original offset pavilion, including its original one-metre wall and hip height.
    const tx = festival ? -2.024365 : -2.00376;
    const tz = festival ? -1.71212 : -2.43483;
    const tw = festival ? 3.69667 : 3.65904, td = festival ? 3.12549 : 3.44838;
    box(M.plinth, tx, 3.73, tz, tw + 0.15, 0.16, td + 0.15);
    box(M.wall, tx, 4.15, tz, tw, 1.00, td);
    box(M.trim, tx, 4.02, tz + td / 2 + 0.02, tw, 0.10, 0.04);
    hipRoof(tx, 4.65, tz, tw + 0.40, td + 0.40, H - 4.65);
    windowAt(tx, 4.30, tz + td / 2, '+z', 1.14, 0.42);
    waterTank(bodyW / 2 - 1.02, back + 1.05);
    for (let i = 0; i < 2; i++) {
      box(M.metal, 1.20 + i * 0.64, 3.96, back + 1.25, 0.39, 0.30, 0.40);
      box(M.edge, 1.20 + i * 0.64, 4.13, back + 1.25, 0.46, 0.06, 0.47);
    }
  }

  if (!(festival && expanded)) {
    // Keep the complete original 1.05 m-deep canopy and all four 15 x 16 cm posts.
    const canopyW = bodyW * 0.78, canopyZ = front + 0.35;
    roundedBox(M.wall, 0, 3.05, canopyZ, canopyW, 0.20, 1.05, 0.018, { seg: 1, res: 10 });
    for (const sx of [-0.30, -0.10, 0.10, 0.30]) {
      box(M.trim, sx * bodyW, 1.55, front + 0.55, 0.15, 2.80, 0.16);
      box(M.plinth, sx * bodyW, 0.075, front + 0.55, 0.20, 0.15, 0.21);
    }
    for (let i = 0; i < 14; i++) box(i % 2 ? M.trim : M.accent, -canopyW / 2 + (i + 0.5) * canopyW / 14, 2.933, front + 0.829, canopyW / 14 - 0.012, 0.07, 0.045);
    door(entrance.x, front + 0.065, festival);
    // Suspend the name at the canopy edge so the full-width canopy cannot hide it.
    for (const sx of [-1, 1]) box(M.brass, sx * 1.12, 2.94, front + 0.82, 0.028, 0.15, 0.04);
    signboard(0, 2.72, front + 0.775, 3.40, 0.37, festival);
    lamp(-0.78, 2.08, front + 0.015);
    notice(-bodyW / 2 + 0.57, 1.52, front, festival);
    notice(bodyW / 2 - 0.57, 1.52, front, !festival);
    bench(bodyW * 0.30 + 0.26, front + 0.26, 1.20);
    plant(-bodyW * 0.32, front + 0.28, 1.02);
    plant(bodyW / 2 - 0.30, front + 0.42, 0.82);
    bins(-bodyW / 2 + 0.25, front + 0.34);
    if (festival) {
      const wing = (canopyW - 3.75) / 2;
      for (const sx of [-1, 1]) pennants(sx * (1.875 + wing / 2), 2.91, front + 0.85, wing - 0.08, 4);
    }
    if (expanded) longTouristCanopy(front, D / 2);
  } else {
    domePorch(front, D / 2, entrance, festival);
    for (const sx of [-1, 1]) {
      notice(sx * 3.28, 1.57, front, sx > 0);
      pennants(sx * 3.28, 3.18, front + 0.08, 1.95, 5);
    }
    bench(3.07, front + 0.27, 1.36);
    plant(-2.37, front + 0.78, 1.14);
    plant(2.42, front + 0.77, 0.91);
    bins(-bodyW / 2 + 0.26, front + 0.35);
  }

  // The rear windows keep their original positions, dimensions and thin mullions.
  for (const sx of [-1, 1]) windowAt(sx * bodyW * 0.34, 1.34, back, '-z', 0.93, 1.28, sx > 0);
  for (const sx of [-1, 1]) windowAt(sx * bodyW * 0.20, 1.47, front, '+z', 1.05, 1.30);
  for (const sz of [-1, 1]) windowAt(bodyW / 2, 1.79, cz + sz * bodyD * 0.27, '+x', 0.96, 1.26, sz > 0);
  windowAt(-bodyW / 2, 1.76, cz + bodyD * 0.22, '-x', 1.03, 1.28);
  aircon(bodyW / 2, 1.03, cz - 0.19);
  for (const sx of [-1, 1]) drain(sx * (bodyW / 2 - 0.19), back, top - 0.02);
  // Number plaque and route information stay physically attached to masonry.
  const plaqueX = festival && expanded ? -2.56 : 0.83;
  box(M.trim, plaqueX, 1.78, front + 0.035, 0.42, 0.22, 0.07);
  print(festival ? [134, 215, 116, 35] : [6, 215, 116, 35], plaqueX, 1.78, front + 0.074, 0.36, 0.145);
  signboard(-bodyW / 2, 2.73, cz - bodyD * 0.21, 1.61, 0.28, festival, '-x', true);
  rearServiceDoor(back, festival);
  notice(1.43, 1.60, back, festival, '-z');
  plant(-bodyW / 2 + 0.48, back - 0.14, 0.50);

  return { materials: materials(look), textures: await textures(), bake: { strength: 0.15 } };
}

export const makeTourist = (row) => makeBuilding(row, false);
export const makeFestival = (row) => makeBuilding(row, true);
