// Compact neighbourhood weather station with its original striped Doppler radome,
// windsock mast and instrument screen, refined as a lived-in Korean observatory.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, roof: 1, stone: 2, glass: 3, room: 4, sign: 5, ivory: 6, navy: 7, teal: 8, orange: 9, sky: 10, steel: 11, dark: 12, wood: 13, sage: 14, green: 15, butter: 16, red: 17, soil: 18 };
const SOFT = { seg: 1, res: 12 };

function signTile(x, y, z, w, h, crop, facing = '+z') {
  const part = decal(M.sign, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = crop;
  part.uvs = part.uvs.map((v, i) => i % 2 ? (sy + v * sh) / 256 : (sx + v * sw) / 512);
  return part;
}

function orient(part, facing, x, y, z) {
  transform(part, { rotY: ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 })[facing], move: [x, y, z] });
  return part;
}

function windowAt(x, y, z, w, h, facing = '+z', display = false, split = true) {
  const items = [box(M.navy, 0, 0, 0.012, w + 0.15, h + 0.15, 0.065)];
  items.push(decal(display ? M.room : M.glass, 0, 0, 0.052, w, h, '+z'));
  for (const s of [-1, 1]) {
    items.push(box(M.ivory, s * (w / 2 + 0.025), 0, 0.077, 0.05, h + 0.11, 0.05));
    items.push(box(M.ivory, 0, s * (h / 2 + 0.025), 0.077, w + 0.11, 0.05, 0.05));
  }
  if (split) items.push(box(M.teal, 0, 0, 0.092, 0.035, h, 0.035));
  items.push(box(M.stone, 0, -h / 2 - 0.09, 0.105, w + 0.24, 0.09, 0.23));
  items.push(box(M.ivory, 0, h / 2 + 0.08, 0.09, w + 0.17, 0.045, 0.14));
  for (const item of items) orient(item, facing, x, y, z);
}

function downpipe(x, z, top, side = '+z') {
  const axis = side === '+z' || side === '-z' ? 'y' : 'y';
  cylinder(M.teal, x, (top + 0.28) / 2, z, 0.043, top - 0.28, { axis, seg: 8, res: 10 });
  for (const y of [0.52, 1.38, 2.26]) if (y < top - 0.12) box(M.ivory, x, y, z, 0.12, 0.045, 0.12);
  cylinder(M.teal, x, 0.29, z + 0.07, 0.043, 0.16, { axis: 'z', seg: 8, res: 10 });
}

function radome(material, x, cy, z, rx, ry, rz, segments = 16, rings = 9) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings;
    for (let i = 0; i <= segments; i++) {
      const theta = Math.PI * 2 * i / segments;
      const nx = Math.sin(phi) * Math.cos(theta), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(theta);
      positions.push(x + rx * nx, cy + ry * ny, z + rz * nz);
      const nlen = Math.hypot(nx / rx, ny / ry, nz / rz);
      normals.push((nx / rx) / nlen, (ny / ry) / nlen, (nz / rz) / nlen);
      uvs.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - rx, cy - ry, z - rz], max: [x + rx, cy + ry, z + rz] } };
  // The kit's public parts array is exposed through this lightweight shape helper.
  return part;
}

function beam(material, a, b, width = 0.045) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  transform(part, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(part, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI });
  transform(part, { move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

function planter(x, z, scale = 1) {
  roundedBox(M.orange, x, 0.27 * scale, z, 0.40 * scale, 0.32 * scale, 0.38 * scale, 0.045, SOFT);
  box(M.stone, x, 0.445 * scale, z, 0.43 * scale, 0.045 * scale, 0.40 * scale);
  box(M.soil, x, 0.47 * scale, z, 0.34 * scale, 0.02 * scale, 0.31 * scale);
  for (const [dx, dz, h, mat] of [[-0.08, 0, 0.34, M.sage], [0.08, 0.035, 0.42, M.green], [0.02, -0.08, 0.30, M.teal]]) {
    const leaf = box(mat, 0, 0, 0, 0.11 * scale, h * scale, 0.09 * scale);
    transform(leaf, { rotZ: dx < 0 ? -17 : 19, move: [x + dx * scale, 0.49 * scale + h * scale / 2, z + dz * scale] });
  }
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.nz !== 1) throw new Error('Expected centred front entrance.');

  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const glassData = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const room = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="lab" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>
    <rect width="256" height="256" fill="url(#lab)"/><image href="${glassData}" width="256" height="256" opacity=".46"/>
    <path d="M18 44H238M18 73H238" stroke="${C.ivory}" stroke-width="3" opacity=".45"/>
    <rect x="24" y="91" width="104" height="77" rx="5" fill="${C.navy}" stroke="${C.ivory}" stroke-width="5"/>
    <rect x="31" y="98" width="90" height="61" fill="${C.cream}"/>
    <path d="M38 146L53 137L66 143L80 120L92 132L105 125L116 111" fill="none" stroke="${C.clay}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="187" cy="122" r="38" fill="${C.ivory}" stroke="${C.teal}" stroke-width="7"/><path d="M187 122L211 105M187 122V91M187 122L165 137" stroke="${C.navy}" stroke-width="4"/>
    <rect x="32" y="183" width="193" height="17" rx="4" fill="${C.sand}"/><path d="M47 201V239M209 201V239" stroke="${C.navy}" stroke-width="7"/>
    <rect x="72" y="169" width="70" height="25" rx="3" fill="${C.navy}"/><path d="M81 185L96 178L108 183L126 172" fill="none" stroke="${C.mint}" stroke-width="4"/>
    <path d="M10 8L121 8L10 117M173 8H199L111 96" fill="${C.white}" opacity=".16"/>
  </svg>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="108" rx="13" fill="${C.navy}" stroke="${C.brass}" stroke-width="5"/>
    <circle cx="55" cy="57" r="35" fill="${C.teal}"/><path d="M27 66Q39 48 51 63T78 59M31 74Q45 60 59 73T79 70" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <circle cx="55" cy="38" r="10" fill="${C.butter}"/><path d="M55 19V13M55 63V57M36 38H30M80 38H74" stroke="${C.butter}" stroke-width="3"/>
    <text x="294" y="52" text-anchor="middle" font-size="45" font-weight="bold" fill="${C.ivory}">기상 관측소</text>
    <text x="294" y="84" text-anchor="middle" font-size="23" fill="${C.mint}">도플러 레이더 타워 · 우리 동네 날씨 연구실</text>
    <rect x="4" y="120" width="145" height="60" rx="6" fill="${C.teal}"/><text x="76" y="145" text-anchor="middle" font-size="19" fill="${C.ivory}">관측실</text><text x="76" y="168" text-anchor="middle" font-size="20" fill="${C.butter}">기상 정보</text>
    <rect x="156" y="120" width="120" height="60" rx="6" fill="${C.navy}"/><text x="216" y="160" text-anchor="middle" font-size="29" fill="${C.ivory}">12-4</text>
    <rect x="283" y="120" width="112" height="60" rx="6" fill="${C.sky}"/><text x="339" y="158" text-anchor="middle" font-size="24" fill="${C.navy}">관측중</text>
    <rect x="402" y="120" width="106" height="60" rx="6" fill="${C.cream}"/><text x="455" y="157" text-anchor="middle" font-size="19" fill="${C.navy}">바람 · 비</text>
    <rect x="4" y="188" width="504" height="64" rx="7" fill="${C.sand}"/><text x="256" y="215" text-anchor="middle" font-size="20" fill="${C.navy}">하늘을 관찰하고 날씨를 예측합니다</text><text x="256" y="239" text-anchor="middle" font-size="13" fill="${C.teal}">WEATHER WATCH · DOPPLER RADAR</text>
  </svg>`;

  const materials = [
    { name: 'Warm ivory weather-station render', texture: 0 }, { name: 'Deep blue tiled roof', texture: 1 },
    { name: 'Pale concrete and stone', texture: 2 }, { name: 'Opaque reflected glazing', texture: 3 },
    { name: 'Weather observation room behind glass', texture: 4 }, { name: 'Korean weather-station signage', texture: 5 },
    ...[['Porcelain white', P.ivory], ['Radar navy', P.navy], ['Signal teal', P.teal], ['Warm radar orange', P.clay], ['Sky enamel', P.sky], ['Galvanised fittings', P.steel], ['Dark seals', P.charcoal], ['Oak-toned street timber', P.sand], ['Sage planting', P.sage], ['Leaf green', P.mint], ['Warm indicator light', P.butter], ['Windsock red', P.blush], ['Rich soil', [110, 94, 76]]].map(([name, color]) => ({ name, color: rgba(color) })),
  ];

  // Low exact-footprint apron and the original side lawn.
  roundedBox(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, 0.035, SOFT);
  box(M.stone, 0, 0.15, 0, row.w - 0.14, 0.02, row.d - 0.14, { uv: 1.4 });
  box(M.sage, 2.19, 0.166, -0.08, 0.68, 0.025, 4.48);
  box(M.stone, 2.19, 0.18, -0.08, 0.50, 0.014, 4.38);
  for (const x of [-1.78, -0.90, 0, 0.90, 1.78]) box(M.ivory, x, 0.166, 2.16, 0.014, 0.008, 0.34);

  // Compact square observation hut, with its white plinth and broad flat roof.
  const cx = -0.12, cz = -0.28, bw = 3.95, bd = 3.65, front = 1.545, rear = -2.105;
  box(M.navy, cx, 0.29, cz, bw + 0.18, 0.30, bd + 0.18);
  box(M.wall, cx, 1.56, cz, bw, 2.34, bd, { uv: 1.4, res: 0.8 });
  box(M.teal, cx, 2.39, cz, bw + 0.09, 0.08, bd + 0.09);
  box(M.orange, cx, 2.51, cz, bw + 0.14, 0.15, bd + 0.14);
  box(M.ivory, cx, 2.63, cz, bw + 0.15, 0.045, bd + 0.15);
  roundedBox(M.roof, cx, 2.82, cz, bw + 0.32, 0.30, bd + 0.32, 0.045, SOFT);
  box(M.navy, cx, 2.988, cz, bw + 0.18, 0.045, bd + 0.18);
  for (const x of [cx - bw / 2 + 0.07, cx + bw / 2 - 0.07]) {
    box(M.ivory, x, 1.30, front + 0.025, 0.11, 1.94, 0.075);
    box(M.ivory, x, 2.53, front + 0.025, 0.11, 0.34, 0.075);
  }

  // Front and side observation windows, deep navy reveals, pale frames and real sills.
  windowAt(-1.25, 1.48, front + 0.025, 0.92, 0.88, '+z', true, true);
  windowAt(1.12, 1.47, front + 0.025, 0.78, 0.77, '+z', true, false);
  windowAt(cx - bw / 2 - 0.015, 1.55, -1.20, 0.95, 0.86, '-x', false, true);
  windowAt(cx + bw / 2 + 0.015, 1.52, -1.18, 0.82, 0.84, '+x', false, true);
  windowAt(-1.18, 1.48, rear - 0.025, 0.84, 0.74, '-z', false, true);
  windowAt(0.48, 1.48, rear - 0.025, 0.84, 0.74, '-z', false, true);

  // Main Korean sign, small room plaque, and the blue entry canopy.
  roundedBox(M.ivory, -0.08, 2.39, front + 0.105, 2.90, 0.54, 0.14, 0.045, SOFT);
  signTile(-0.08, 2.39, front + 0.181, 2.78, 0.48, [0, 0, 512, 112]);
  box(M.navy, -0.08, 2.17, front + 0.12, 1.34, 0.10, 0.16);
  signTile(-0.08, 2.17, front + 0.205, 0.90, 0.075, [4, 120, 145, 60]);
  roundedBox(M.teal, 0, 2.30, 1.96, 1.62, 0.14, 0.92, 0.035, SOFT);
  box(M.ivory, 0, 2.367, 1.96, 1.44, 0.025, 0.79);
  for (const x of [-0.62, 0.62]) box(M.navy, x, 2.12, 2.22, 0.07, 0.40, 0.07);

  // A shallow glazed vestibule reaches the entrance marker on the plot's front edge.
  box(M.stone, 0, 0.205, 1.96, 1.53, 0.12, 0.98);
  box(M.stone, 0, 0.24, 2.13, 1.30, 0.12, 0.64);
  box(M.stone, 0, 0.31, 2.34, 1.12, 0.12, 0.22);
  for (const x of [-0.67, 0.67]) {
    box(M.teal, x, 1.20, 1.98, 0.075, 1.88, 0.94);
    decal(M.glass, x + Math.sign(x) * 0.043, 1.38, 1.98, 0.70, 1.30, x < 0 ? '-x' : '+x');
    box(M.ivory, x, 2.15, 1.98, 0.09, 0.09, 0.94);
  }
  for (const x of [-0.52, 0.52]) box(M.ivory, x, 1.19, row.entrance.z - 0.03, 0.075, 2.02, 0.06);
  box(M.ivory, 0, 2.20, row.entrance.z - 0.03, 1.10, 0.09, 0.06);
  box(M.teal, 0, 1.18, row.entrance.z - 0.03, 0.94, 1.95, 0.06);
  decal(M.glass, 0, 1.48, row.entrance.z - 0.001, 0.78, 1.18, '+z');
  box(M.navy, 0, 0.48, row.entrance.z - 0.015, 0.88, 0.42, 0.03);
  box(M.ivory, 0, 0.70, row.entrance.z - 0.015, 0.86, 0.04, 0.02);
  box(M.steel, 0.28, 1.18, row.entrance.z - 0.012, 0.035, 0.28, 0.02);
  box(M.steel, 0, 1.04, row.entrance.z - 0.012, 0.50, 0.035, 0.02);
  box(M.stone, -0.79, 2.27, 2.04, 0.10, 0.20, 0.12);
  box(M.butter, -0.79, 2.29, 2.11, 0.13, 0.12, 0.025);
  signTile(-0.34, 1.84, row.entrance.z - 0.01, 0.25, 0.15, [156, 120, 120, 60]);

  // The original orange-and-white radar shaft, blue collar, faceted radome and lightning tip.
  const tx = -0.15, tz = -0.40;
  cylinder(M.navy, tx, 3.08, tz, 0.61, 0.16, { seg: 12, res: 10 });
  cylinder(M.orange, tx, 3.48, tz, 0.48, 0.72, { seg: 12, res: 10 });
  cylinder(M.ivory, tx, 3.91, tz, 0.48, 0.16, { seg: 12, res: 10 });
  cylinder(M.orange, tx, 4.13, tz, 0.44, 0.30, { seg: 12, res: 10 });
  cylinder(M.ivory, tx, 4.31, tz, 0.45, 0.09, { seg: 12, res: 10 });
  cylinder(M.teal, tx, 4.39, tz, 0.57, 0.12, { seg: 12, res: 10 });
  cylinder(M.navy, tx, 4.47, tz, 0.54, 0.06, { seg: 12, res: 10 });
  const dome = radome(M.ivory, tx, 5.10, tz, 0.66, 0.65, 0.66, 16, 9);
  // Add the lathed radome to the kit's current part list without changing the shared kit.
  allParts().push(dome);
  cylinder(M.steel, tx, 5.79, tz, 0.035, 0.28, { seg: 8, res: 10 });
  cylinder(M.orange, tx, 5.92, tz, 0.065, 0.06, { seg: 8, res: 10 });
  for (const y of [4.78, 5.10, 5.40]) {
    const r = 0.66 * Math.sqrt(Math.max(0, 1 - ((y - 5.10) / 0.65) ** 2)) + 0.012;
    cylinder(M.steel, tx, y, tz, r, 0.018, { seg: 16, res: 10 });
  }

  // Small supported rooftop weather instruments and capped air vents.
  box(M.navy, -1.55, 3.08, -1.58, 0.48, 0.16, 0.46);
  box(M.ivory, -1.55, 3.19, -1.58, 0.34, 0.08, 0.31);
  cylinder(M.steel, 1.30, 3.25, -1.55, 0.11, 0.46, { seg: 8, res: 10 });
  cylinder(M.ivory, 1.30, 3.49, -1.55, 0.15, 0.05, { seg: 8, res: 10 });
  cylinder(M.steel, 1.30, 3.54, -1.55, 0.08, 0.05, { seg: 8, res: 10 });
  box(M.steel, 1.16, 3.10, -1.55, 0.42, 0.08, 0.32);

  // A little roof-mounted cup anemometer makes the building read as a working station.
  const ax = 1.12, az = -0.22, ay = 3.73;
  cylinder(M.steel, ax, 3.41, az, 0.035, 0.70, { seg: 8, res: 10 });
  cylinder(M.navy, ax, ay, az, 0.075, 0.10, { seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = 0.28 * Math.cos(a), dz = 0.28 * Math.sin(a);
    beam(M.steel, [ax, ay, az], [ax + dx, ay, az + dz], 0.025);
    roundedBox(i % 2 ? M.ivory : M.butter, ax + dx, ay, az + dz, 0.12, 0.10, 0.10, 0.025, SOFT);
  }

  // Drainage, outdoor condenser, meter and service-side conduit.
  downpipe(-1.99, -1.96, 2.79);
  downpipe(1.78, 1.18, 2.79);
  for (const z of [-1.55, -0.84]) box(M.steel, 1.97, 0.76, z, 0.42, 0.055, 0.055);
  roundedBox(M.ivory, 2.12, 1.10, -1.18, 0.35, 0.55, 0.92, 0.045, SOFT);
  cylinder(M.navy, 2.30, 1.10, -1.20, 0.205, 0.026, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, 2.32, 1.10 + i * 0.065, -1.20, 0.025, 0.018, 0.34);
  box(M.ivory, 2.31, 0.72, -1.18, 0.035, 0.06, 0.58);
  box(M.stone, 2.07, 0.40, -1.18, 0.38, 0.06, 0.69);
  box(M.navy, 2.12, 1.90, -0.35, 0.045, 0.35, 0.30);
  signTile(2.148, 1.90, -0.35, 0.22, 0.27, [283, 120, 112, 60], '+x');

  // The original front-right Stevenson screen: slatted white shelter, blue pitched cap and four feet.
  const sx = 2.22, sz = 0.54;
  for (const x of [sx - 0.24, sx + 0.24]) for (const z of [sz - 0.20, sz + 0.20]) {
    box(M.ivory, x, 0.55, z, 0.055, 0.62, 0.055);
    box(M.steel, x, 0.25, z, 0.10, 0.06, 0.10);
  }
  roundedBox(M.ivory, sx, 0.93, sz, 0.61, 0.53, 0.53, 0.04, SOFT);
  for (const y of [0.77, 0.87, 0.97, 1.07, 1.17]) {
    box(M.teal, sx, y, sz + 0.274, 0.54, 0.025, 0.025);
    box(M.teal, sx + 0.314, y, sz, 0.025, 0.025, 0.46);
  }
  box(M.navy, sx, 1.22, sz, 0.78, 0.07, 0.68);
  const capL = box(M.teal, 0, 0, 0, 0.82, 0.12, 0.44);
  transform(capL, { rotX: -17, move: [sx, 1.31, sz - 0.12] });
  const capR = box(M.teal, 0, 0, 0, 0.82, 0.12, 0.44);
  transform(capR, { rotX: 17, move: [sx, 1.31, sz + 0.12] });
  box(M.ivory, sx, 1.38, sz, 0.12, 0.05, 0.06);

  // Windsock mast and striped, open-ended sleeve retained at the back-right lawn edge.
  const wx = 2.17, wz = -1.68;
  cylinder(M.steel, wx, 1.24, wz, 0.035, 2.20, { seg: 8, res: 10 });
  cylinder(M.navy, wx, 0.18, wz, 0.11, 0.12, { seg: 8, res: 10 });
  cylinder(M.steel, wx, 2.38, wz, 0.08, 0.08, { seg: 8, res: 10 });
  cylinder(M.orange, wx + 0.21, 2.35, wz, 0.035, 0.42, { axis: 'x', seg: 8, res: 10 });
  for (const x of [wx + 0.08, wx + 0.20, wx + 0.32]) cylinder(x === wx + 0.20 ? M.ivory : M.orange, x, 2.35, wz, 0.052, 0.13, { axis: 'x', seg: 8, res: 10 });
  cylinder(M.ivory, wx + 0.42, 2.35, wz, 0.045, 0.04, { axis: 'x', seg: 8, res: 10, caps: false });
  beam(M.steel, [wx, 1.22, wz], [wx + 0.15, 2.23, wz], 0.022);

  // Simple street furniture, information plate, lamps and tiny planted corners.
  for (const x of [-2.04, -1.25]) box(M.navy, x, 0.34, 1.94, 0.07, 0.36, 0.27);
  for (const z of [1.84, 1.95, 2.06]) box(M.wood, -1.65, 0.54, z, 1.00, 0.06, 0.075);
  for (const x of [-2.04, -1.25]) box(M.navy, x, 0.67, 1.81, 0.045, 0.34, 0.045);
  for (const y of [0.77, 0.91]) box(M.wood, -1.65, y, 1.80, 1.00, 0.09, 0.055);
  planter(-2.27, 1.25, 0.86);
  planter(2.26, -0.60, 0.78);
  for (const [x, mat] of [[-1.80, M.teal], [-1.34, M.sky]]) {
    roundedBox(mat, x, 0.42, -1.94, 0.36, 0.52, 0.33, 0.035, SOFT);
    box(M.navy, x, 0.70, -1.94, 0.39, 0.07, 0.36);
    box(M.dark, x, 0.66, -2.11, 0.22, 0.08, 0.012);
  }
  box(M.navy, -1.96, 2.10, front + 0.085, 0.48, 0.28, 0.08);
  signTile(-1.96, 2.10, front + 0.13, 0.41, 0.22, [156, 120, 120, 60]);

  return {
    materials,
    textures: [await plasterTexture(P.ivory, { size: 256 }), await roofTexture(P.navy, { size: 256, rows: 8 }), await concreteTexture(P.sand, { size: 128, joint: 0.65 }), glass, await drawing(room, 256, 256), await drawing(signs, 512, 256)],
    bake: { rays: 48, far: 1.0, strength: 0.43 },
  };
}
