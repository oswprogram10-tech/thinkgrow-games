// The original squat seismic laboratory, with its striped roof sensor, twin
// exhaust stacks, orange belt and small forecourt geothermal demonstration.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, stone: 1, glass: 2, room: 3, sign: 4, wood: 5, ivory: 6, navy: 7, coral: 8, teal: 9, sky: 10, steel: 11, dark: 12, sage: 13, clay: 14, butter: 15, white: 16, red: 17, green: 18 };
const SOFT = { seg: 1, res: 10 };

function signTile(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 512);
  return p;
}

function orientedBox(material, x, y, z, w, h, d, facing) {
  const p = box(material, 0, 0, 0, w, h, d);
  transform(p, { rotY: ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 })[facing], move: [x, y, z] });
  return p;
}

function windowAt(x, y, z, w, h, facing = '+z', split = true) {
  const pieces = [];
  pieces.push(box(M.navy, 0, 0, 0.018, w + 0.15, h + 0.15, 0.065));
  pieces.push(decal(M.room, 0, 0, 0.055, w, h, '+z'));
  for (const s of [-1, 1]) {
    pieces.push(box(M.ivory, s * (w / 2 + 0.025), 0, 0.083, 0.055, h + 0.10, 0.055));
    pieces.push(box(M.ivory, 0, s * (h / 2 + 0.025), 0.083, w + 0.10, 0.055, 0.055));
  }
  if (split) {
    pieces.push(box(M.teal, 0, 0, 0.094, 0.035, h, 0.035));
    pieces.push(box(M.ivory, 0, -0.08, 0.094, w, 0.035, 0.035));
  }
  pieces.push(box(M.stone, 0, -h / 2 - 0.085, 0.105, w + 0.25, 0.085, 0.23));
  pieces.push(box(M.ivory, 0, h / 2 + 0.075, 0.095, w + 0.16, 0.045, 0.13));
  const turn = ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 })[facing];
  for (const p of pieces) transform(p, { rotY: turn, move: [x, y, z] });
}

function pipe(x, z, top, material = M.steel) {
  cylinder(material, x, (top + 0.27) / 2, z, 0.042, top - 0.27, { seg: 8, res: 10 });
  for (const y of [0.50, 1.78, 3.02]) if (y < top - 0.1) box(M.ivory, x, y, z, 0.12, 0.045, 0.12);
  cylinder(material, x, 0.31, z + 0.07, 0.045, 0.18, { axis: 'z', seg: 8, res: 10 });
}

function planter(x, z, scale = 1) {
  cylinder(M.clay, x, 0.31 * scale + 0.12, z, 0.18 * scale, 0.24 * scale, { seg: 8, res: 10 });
  cylinder(M.ivory, x, 0.44 * scale + 0.12, z, 0.195 * scale, 0.05, { seg: 8, res: 10 });
  cylinder(M.dark, x, 0.47 * scale + 0.12, z, 0.15 * scale, 0.018, { seg: 8, res: 10 });
  for (const [dx, dz, height, mat] of [[-0.07, 0, 0.36, M.sage], [0.08, 0.035, 0.45, M.green], [0.02, -0.07, 0.32, M.teal]]) {
    const leaf = box(mat, 0, height / 2, 0, 0.12 * scale, height, 0.09 * scale);
    transform(leaf, { rotZ: dx < 0 ? -18 : 19, move: [x + dx * scale, 0.49 * scale + 0.12, z + dz * scale] });
  }
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.nz !== 1) throw new Error('Expected centred front entrance.');
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const room = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="lab" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>
    <rect width="256" height="256" fill="url(#lab)"/>
    <path d="M0 38H256M0 78H256" stroke="${C.white}" stroke-width="3" opacity=".24"/>
    <rect x="23" y="40" width="116" height="88" rx="5" fill="${C.navy}" stroke="${C.ivory}" stroke-width="5"/>
    <rect x="31" y="48" width="100" height="69" fill="${C.cream}"/>
    <path d="M38 103H124M43 109V115M119 109V115" stroke="${C.teal}" stroke-width="3"/>
    <path d="M39 95L53 87L64 93L77 65L89 82L101 73L116 76L126 58" fill="none" stroke="${C.coral}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="166" y="57" width="66" height="48" rx="4" fill="${C.ivory}"/>
    <circle cx="183" cy="79" r="10" fill="${C.butter}"/><path d="M183 70V88M174 79H192" stroke="${C.navy}" stroke-width="3"/>
    <path d="M202 70H224M202 81H221M202 92H216" stroke="${C.teal}" stroke-width="4"/>
    <rect x="32" y="161" width="190" height="16" rx="4" fill="${C.wood}"/>
    <path d="M43 177V220M210 177V220" stroke="${C.navy}" stroke-width="8"/>
    <rect x="72" y="126" width="73" height="35" rx="4" fill="${C.navy}"/>
    <path d="M80 148L91 140L101 148L113 132L124 142L137 134" fill="none" stroke="${C.mint}" stroke-width="4"/>
    <path d="M12 12L124 12L12 124ZM164 12H185L115 81" fill="${C.white}" opacity=".19"/>
    <path d="M8 239H248" stroke="${C.ivory}" stroke-width="5" opacity=".55"/>
  </svg>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="100" rx="13" fill="${C.navy}" stroke="${C.brass}" stroke-width="5"/>
    <circle cx="48" cy="54" r="29" fill="${C.teal}"/><path d="M24 57Q34 42 45 57T71 57M27 67Q37 54 48 67T69 67" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <text x="284" y="66" text-anchor="middle" font-size="29" font-weight="bold" fill="${C.ivory}">지진 관측소 &amp; 지열 발전 연구소</text>
    <rect y="112" width="128" height="64" rx="6" fill="${C.navy}"/><text x="64" y="140" text-anchor="middle" font-size="16" fill="${C.ivory}">연구동</text><text x="64" y="164" text-anchor="middle" font-family="sans-serif" font-size="23" fill="${C.butter}">12-7</text>
    <rect x="136" y="112" width="120" height="64" rx="6" fill="${C.sky}"/><text x="196" y="139" text-anchor="middle" font-size="16" fill="${C.navy}">관측실</text><path d="M151 161L167 151L181 159L195 135L210 149L241 128" fill="none" stroke="${C.coral}" stroke-width="4"/>
    <rect x="264" y="112" width="112" height="64" rx="6" fill="${C.teal}"/><text x="320" y="140" text-anchor="middle" font-size="16" fill="${C.ivory}">지열 순환</text><text x="320" y="164" text-anchor="middle" font-family="sans-serif" font-size="16" fill="${C.butter}">42°C</text>
    <rect x="384" y="112" width="128" height="64" rx="6" fill="${C.cream}"/><text x="448" y="140" text-anchor="middle" font-size="16" fill="${C.navy}">연구중</text><text x="448" y="163" text-anchor="middle" font-size="14" fill="${C.teal}">조용히 관측해요</text>
    <rect x="4" y="188" width="504" height="64" rx="7" fill="${C.sand}"/><text x="256" y="215" text-anchor="middle" font-size="18" fill="${C.navy}">땅의 움직임을 살피고, 따뜻한 지열을 연구합니다</text><text x="256" y="240" text-anchor="middle" font-size="13" fill="${C.navy}">SEISMIC OBSERVATORY · GEOTHERMAL ENERGY LAB</text>
  </svg>`;

  const materials = [
    { name: 'Warm ivory laboratory render', texture: 0 }, { name: 'Pale stone and concrete', texture: 1 },
    { name: 'Opaque sky glass', texture: 2 }, { name: 'Seismograph lab interior', texture: 3 },
    { name: 'Korean observatory lettering and information plates', texture: 4 }, { name: 'Oak street furniture', texture: 5 },
    ...[['Porcelain trim', P.ivory], ['Deep slate roof and frames', P.navy], ['Muted orange belt', P.clay], ['Instrument teal', P.teal], ['Sky enamel', P.sky], ['Galvanised steel', P.steel], ['Dark seals', P.charcoal], ['Sage leaves', P.sage], ['Terracotta pots', P.peach], ['Warm warning light', P.butter], ['Sensor white', P.white], ['Sensor red', P.blush], ['Ground cover', P.mint]].map(([name, c]) => ({ name, color: rgb(c) })),
  ];

  // Raised plot and compact two-storey observatory block match the original massing.
  roundedBox(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, 0.035, SOFT);
  box(M.sage, 0, 0.145, 0, row.w - 0.16, 0.025, row.d - 0.16);
  box(M.stone, 0, 0.165, 0, row.w - 0.34, 0.025, row.d - 0.34);
  for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) box(M.ivory, x, 0.181, 2.17, 0.012, 0.006, 0.36);

  const cx = -0.25, cz = -0.25, bw = 3.68, bd = 3.60, front = 1.55, rear = -2.05;
  box(M.navy, cx, 0.30, cz, bw + 0.14, 0.30, bd + 0.14);
  box(M.wall, cx, 1.87, cz, bw, 3.12, bd, { uv: 1.4, res: 0.8 });
  box(M.coral, cx, 2.29, cz, bw + 0.10, 0.14, bd + 0.10);
  box(M.ivory, cx, 2.39, cz, bw + 0.13, 0.035, bd + 0.13);
  roundedBox(M.navy, cx, 3.57, cz, bw + 0.32, 0.24, bd + 0.32, 0.035, SOFT);
  box(M.navy, cx, 3.715, cz, bw + 0.16, 0.055, bd + 0.16);
  for (const x of [cx - bw / 2 + 0.07, cx + bw / 2 - 0.07]) {
    box(M.ivory, x, 1.32, front + 0.02, 0.12, 1.95, 0.06);
    box(M.ivory, x, 2.91, front + 0.02, 0.12, 0.90, 0.06);
  }
  for (const y of [0.52, 0.68]) box(M.ivory, cx, y, front + 0.025, bw - 0.10, 0.018, 0.025);

  // Street and rear observation glazing with deep frames, visible sills and rooms.
  windowAt(-1.34, 1.30, front + 0.035, 0.90, 0.82, '+z');
  windowAt(0.98, 1.30, front + 0.035, 0.82, 0.82, '+z');
  windowAt(-1.60, 2.93, front + 0.035, 0.66, 0.52, '+z', false);
  windowAt(1.08, 2.93, front + 0.035, 0.66, 0.52, '+z', false);
  for (const z of [-1.32, 0.32]) windowAt(cx - bw / 2 - 0.015, 1.43, z, 0.94, 0.91, '-x');
  for (const z of [-1.18, 0.38]) windowAt(cx + bw / 2 + 0.015, 1.45, z, 0.84, 0.86, '+x');
  for (const x of [-1.28, 0.10, 1.08]) windowAt(x, 2.84, rear - 0.035, 0.74, 0.58, '-z', false);

  // A shallow, fully connected entry reaches the catalogue door at z=2.45.
  box(M.stone, 0, 0.19, 1.99, 1.60, 0.12, 0.94);
  box(M.stone, 0, 0.24, 2.29, 1.36, 0.12, 0.32);
  box(M.stone, 0, 0.30, 2.43, 1.16, 0.12, 0.20);
  for (const x of [-0.70, 0.70]) {
    box(M.ivory, x, 1.22, 1.97, 0.09, 1.97, 0.93);
    orientedBox(M.teal, x, 1.25, 2.00, 0.79, 1.46, 0.035, x < 0 ? '-x' : '+x');
    box(M.ivory, x, 2.21, 2.00, 0.10, 0.10, 0.96);
  }
  for (const x of [-0.60, 0, 0.60]) box(M.ivory, x, 1.22, row.entrance.z - 0.015, 0.065, 1.98, 0.065);
  box(M.ivory, 0, 2.21, row.entrance.z - 0.015, 1.25, 0.09, 0.065);
  box(M.navy, 0, 1.23, row.entrance.z - 0.012, 1.08, 1.87, 0.035);
  decal(M.glass, 0, 1.38, row.entrance.z + 0.009, 0.94, 1.42, '+z');
  box(M.teal, 0, 0.54, row.entrance.z + 0.014, 0.96, 0.34, 0.018);
  box(M.ivory, 0, 0.72, row.entrance.z + 0.025, 0.92, 0.035, 0.025);
  box(M.steel, 0.31, 1.18, row.entrance.z + 0.035, 0.035, 0.27, 0.025);
  box(M.steel, 0, 1.04, row.entrance.z + 0.034, 0.53, 0.04, 0.025);
  box(M.stone, -0.77, 2.30, 2.02, 0.08, 0.18, 0.11);
  box(M.butter, -0.77, 2.31, 2.08, 0.13, 0.12, 0.025);
  roundedBox(M.navy, 0, 2.40, 2.04, 1.92, 0.13, 0.90, 0.035, SOFT);
  box(M.ivory, 0, 2.47, 2.04, 1.78, 0.025, 0.81);
  roundedBox(M.ivory, 0, 2.81, 2.01, 2.78, 0.57, 0.15, 0.035, SOFT);
  signTile(0, 2.81, 2.09, 2.70, 0.52, [0, 0, 512, 108]);
  signTile(-0.53, 1.83, row.entrance.z + 0.045, 0.31, 0.17, [0, 112, 128, 64]);

  // Two-part flat roof and the original red-and-white horizontal seismometer.
  box(M.navy, cx, 3.83, cz, bw + 0.04, 0.055, bd + 0.04);
  const sensorX = -0.72, sensorZ = -0.72;
  for (const x of [sensorX - 0.57, sensorX + 0.57]) {
    roundedBox(M.butter, x, 4.23, sensorZ, 0.23, 0.84, 0.65, 0.035, SOFT);
    box(M.navy, x, 3.90, sensorZ, 0.29, 0.08, 0.73);
  }
  cylinder(M.white, sensorX, 4.34, sensorZ, 0.36, 1.16, { axis: 'x', seg: 12, bevel: 0.045, res: 10 });
  for (const x of [sensorX - 0.36, sensorX - 0.12, sensorX + 0.12, sensorX + 0.36]) cylinder(M.red, x, 4.34, sensorZ, 0.371, 0.075, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.butter, sensorX, 4.34, sensorZ + 0.375, 0.11, 0.045, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, sensorX, 4.84, sensorZ, 0.075, 0.98, { seg: 8, res: 10 });
  cylinder(M.butter, sensorX, 5.34, sensorZ, 0.12, 0.10, { seg: 8, res: 10 });
  box(M.butter, sensorX, 5.76, sensorZ, 0.73, 0.11, 0.12);
  for (const x of [sensorX - 0.32, sensorX + 0.32]) box(M.navy, x, 5.70, sensorZ, 0.055, 0.17, 0.08);
  cylinder(M.red, sensorX, 5.83, sensorZ, 0.045, 0.02, { seg: 8, res: 10 });

  // Twin capped exhaust/heat-exchange stacks, recalling the paired original vents.
  for (const [x, z, height] of [[1.10, -0.98, 0.87], [1.58, -0.56, 0.70]]) {
    const bottom = 3.87, top = bottom + height;
    cylinder(M.ivory, x, (bottom + top) / 2, z, 0.18, height, { seg: 10, res: 10 });
    cylinder(M.coral, x, bottom + height * 0.70, z, 0.19, 0.09, { seg: 10, res: 10 });
    cylinder(M.steel, x, top, z, 0.20, 0.07, { seg: 10, res: 10 });
    cylinder(M.white, x, top + 0.055, z, 0.16, 0.08, { seg: 10, res: 10 });
  }
  // Small sample vents and a capped rooftop air intake sit flush on the roof.
  for (const [x, z] of [[-1.68, -1.55], [0.12, -1.64]]) {
    box(M.steel, x, 3.96, z, 0.34, 0.20, 0.30);
    cylinder(M.ivory, x, 4.14, z, 0.13, 0.18, { seg: 8, res: 10 });
    cylinder(M.steel, x, 4.24, z, 0.18, 0.045, { seg: 8, res: 10 });
  }

  // Supported outdoor air conditioner, rain goods, utility meter and rear access.
  pipe(-2.13, -1.91, 3.51, M.teal);
  pipe(1.58, -1.91, 3.51, M.steel);
  for (const z of [-1.63, -0.84]) box(M.steel, 1.77, 0.77, z, 0.42, 0.055, 0.055);
  roundedBox(M.ivory, 1.83, 1.08, -1.24, 0.36, 0.55, 0.94, 0.045, SOFT);
  cylinder(M.navy, 2.021, 1.08, -1.28, 0.205, 0.026, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, 2.04, 1.08 + i * 0.065, -1.28, 0.025, 0.018, 0.34);
  box(M.ivory, 2.04, 0.72, -1.24, 0.025, 0.06, 0.57);
  box(M.stone, 2.09, 0.40, -1.24, 0.30, 0.06, 0.68);
  box(M.steel, -0.85, 1.14, rear - 0.06, 0.78, 1.55, 0.05);
  box(M.ivory, -1.25, 1.14, rear - 0.095, 0.06, 1.66, 0.07);
  box(M.ivory, -0.45, 1.14, rear - 0.095, 0.06, 1.66, 0.07);
  box(M.ivory, -0.85, 1.97, rear - 0.095, 0.86, 0.06, 0.07);
  box(M.teal, -0.85, 1.15, rear - 0.105, 0.68, 1.50, 0.025);
  box(M.steel, -0.55, 1.12, rear - 0.124, 0.03, 0.22, 0.02);
  box(M.stone, -0.85, 0.23, rear - 0.23, 1.03, 0.12, 0.40);
  roundedBox(M.ivory, -0.12, 1.06, rear - 0.21, 0.78, 0.54, 0.34, 0.04, SOFT);
  cylinder(M.steel, -0.12, 1.06, rear - 0.39, 0.17, 0.025, { axis: 'z', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, -0.12, 1.06 + i * 0.055, rear - 0.405, 0.30, 0.014, 0.018);
  for (const z of [-1.76, -1.28]) box(M.steel, 0.63, 0.91, z, 0.30, 0.05, 0.05);

  // Low round geothermal demonstration manifold in the original front forecourt.
  cylinder(M.stone, 1.87, 0.25, 1.34, 0.55, 0.23, { seg: 12, res: 10 });
  cylinder(M.navy, 1.87, 0.39, 1.34, 0.48, 0.10, { seg: 12, res: 10 });
  cylinder(M.teal, 1.87, 0.48, 1.34, 0.39, 0.10, { seg: 12, res: 10 });
  cylinder(M.sky, 1.87, 0.55, 1.34, 0.28, 0.07, { seg: 12, res: 10 });
  cylinder(M.steel, 1.87, 0.76, 1.34, 0.09, 0.38, { seg: 10, res: 10 });
  cylinder(M.butter, 1.87, 0.98, 1.34, 0.14, 0.08, { seg: 10, res: 10 });
  for (const x of [1.54, 2.20]) {
    cylinder(M.steel, x, 0.57, 1.34, 0.035, 0.48, { seg: 8, res: 10 });
    box(M.ivory, x, 0.82, 1.34, 0.08, 0.06, 0.10);
  }
  signTile(1.87, 0.37, 1.76, 0.50, 0.17, [264, 112, 112, 64]);

  // Street-side bench, planted pots, collection bins and numbered wall plate.
  for (const x of [-2.10, -1.20]) box(M.navy, x, 0.34, 1.73, 0.07, 0.38, 0.29);
  for (const z of [1.59, 1.70, 1.81]) box(M.wood, -1.65, 0.55, z, 1.13, 0.065, 0.08);
  for (const x of [-2.10, -1.20]) {
    box(M.navy, x, 0.72, 1.56, 0.05, 0.43, 0.045);
    box(M.wood, x, 0.82, 1.55, 0.06, 0.10, 0.08);
  }
  for (const y of [0.74, 0.91]) box(M.wood, -1.65, y, 1.55, 1.13, 0.11, 0.055);
  planter(-2.34, 0.98, 0.88);
  planter(2.35, -0.05, 0.82);
  for (const [x, mat] of [[-1.90, M.teal], [-1.42, M.sky]]) {
    roundedBox(mat, x, 0.43, -1.93, 0.37, 0.54, 0.34, 0.035, SOFT);
    box(M.navy, x, 0.72, -1.93, 0.40, 0.07, 0.37);
    box(M.dark, x, 0.68, -2.108, 0.22, 0.08, 0.012);
    signTile(x, 0.44, -2.111, 0.24, 0.13, [136, 112, 120, 64], '-z');
  }
  box(M.navy, -2.06, 2.83, front + 0.05, 0.50, 0.31, 0.09);
  signTile(-2.06, 2.83, front + 0.10, 0.43, 0.24, [384, 112, 128, 64]);
  box(M.butter, 1.35, 2.73, front + 0.07, 0.15, 0.07, 0.04);

  return {
    materials,
    textures: [await plasterTexture(P.ivory, { size: 256 }), await concreteTexture(P.sand, { size: 128, joint: 0.55 }), glass, await drawing(room, 256, 256), await drawing(signs, 512, 256), await woodTexture('oak', { size: 128, marks: false })],
    bake: { rays: 48, far: 1.0, strength: 0.43 },
  };
}
