// Retain the original low lab, stepped flat roof, striped seismic drum,
// two ground-mounted geothermal stacks and round forecourt demonstration well.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

// The palette is sRGB; glTF colour factors are linear, unlike image pixels.
const rgb = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, stone: 1, glass: 2, room: 3, sign: 4, wood: 5, ivory: 6, navy: 7, coral: 8, teal: 9, sky: 10, steel: 11, dark: 12, sage: 13, clay: 14, butter: 15, white: 16, red: 17, green: 18, flower: 19 };
const SOFT = { seg: 1, res: 10 };
const LOW = { seg: 8, res: 10 };
const FLOOR = 0.28;
const TURN = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function signTile(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / (i % 2 ? 256 : 512));
  return p;
}

function place(parts, x, y, z, facing = '+z') {
  for (const p of parts) transform(p, { rotY: TURN[facing], move: [x, y, z] });
}

function windowAt(x, y, z, w, h, facing = '+z', room = true) {
  const parts = [box(M.navy, 0, 0, 0.016, w + 0.15, h + 0.15, 0.065)];
  parts.push(decal(room ? M.room : M.glass, 0, 0, 0.053, w, h, '+z'));
  for (const s of [-1, 1]) {
    parts.push(box(M.ivory, s * (w / 2 + 0.023), 0, 0.071, 0.055, h + 0.10, 0.055));
    parts.push(box(M.ivory, 0, s * (h / 2 + 0.023), 0.071, w + 0.10, 0.055, 0.055));
  }
  parts.push(box(M.teal, 0, 0, 0.084, 0.035, h, 0.035));
  parts.push(box(M.ivory, 0, -0.10, 0.084, w, 0.035, 0.035));
  parts.push(box(M.stone, 0, -h / 2 - 0.086, 0.102, w + 0.24, 0.085, 0.23));
  parts.push(box(M.ivory, 0, h / 2 + 0.075, 0.08, w + 0.17, 0.045, 0.13));
  place(parts, x, y, z, facing);
}

function planter(x, z, scale = 1) {
  cylinder(M.clay, x, FLOOR + 0.13 * scale, z, 0.18 * scale, 0.26 * scale, LOW);
  cylinder(M.ivory, x, FLOOR + 0.27 * scale, z, 0.195 * scale, 0.045, LOW);
  cylinder(M.dark, x, FLOOR + 0.292 * scale, z, 0.15 * scale, 0.015, LOW);
  for (const [dx, dz, height, mat] of [[-0.075, 0, 0.34, M.sage], [0.08, 0.035, 0.43, M.green], [0.015, -0.07, 0.31, M.teal]]) {
    const leaf = box(mat, 0, height * scale / 2, 0, 0.115 * scale, height * scale, 0.085 * scale);
    transform(leaf, { rotZ: dx < 0 ? 20 : -16, move: [x + dx * scale, FLOOR + 0.28 * scale, z + dz * scale] });
  }
  cylinder(M.sage, x, FLOOR + 0.52 * scale, z + 0.035, 0.014, 0.46 * scale, { ...LOW, seg: 6 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const petal = box(M.flower, 0, 0, 0, 0.085 * scale, 0.045 * scale, 0.07 * scale);
    transform(petal, { rotY: -i * 72, move: [x + Math.cos(a) * 0.048 * scale, FLOOR + 0.75 * scale, z + 0.035 + Math.sin(a) * 0.048 * scale] });
  }
  cylinder(M.butter, x, FLOOR + 0.77 * scale, z + 0.035, 0.034 * scale, 0.025, { ...LOW, seg: 6 });
}

function drainpipe(x, z, top) {
  cylinder(M.steel, x, (top + 0.39) / 2, z, 0.037, top - 0.39, LOW);
  for (const y of [0.56, 1.48, 2.48]) box(M.ivory, x, y, z, 0.115, 0.045, 0.115);
  cylinder(M.steel, x, 0.39, z + 0.07, 0.039, 0.19, { ...LOW, axis: 'z' });
  box(M.dark, x, 0.289, z + 0.10, 0.21, 0.018, 0.27);
  for (const dx of [-0.065, 0, 0.065]) box(M.steel, x + dx, 0.302, z + 0.10, 0.018, 0.009, 0.23);
}

export default async function make(row) {
  if (row.entrance.x !== 0 || row.entrance.nz !== 1) throw new Error('Expected centred +z entrance.');
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  // The reflection and curtain recipe stays opaque. Large silhouettes show a
  // monitoring screen, workbench, instrument case and sample bottles through it.
  const room = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="256" height="256"/>
    <rect x="24" y="33" width="127" height="102" rx="4" fill="${C.navy}" stroke="${C.ivory}" stroke-width="5"/>
    <rect x="33" y="42" width="109" height="83" fill="${C.teal}"/>
    <path d="M38 66H136M38 87H136M38 108H136M60 46V120M88 46V120M116 46V120" stroke="${C.mint}" stroke-width="1.5" opacity=".5"/>
    <path d="M38 92L52 92L61 83L70 103L80 62L90 111L100 77L111 96L123 86L137 86" fill="none" stroke="${C.butter}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M87 137V149M68 151H107" stroke="${C.navy}" stroke-width="7"/>
    <rect x="164" y="67" width="57" height="54" rx="3" fill="${C.ivory}"/>
    <circle cx="184" cy="88" r="11" fill="${C.butter}" stroke="${C.navy}" stroke-width="2"/>
    <path d="M184 88L190 81M200 80H214M200 91H214M174 107H214" stroke="${C.navy}" stroke-width="3"/>
    <rect x="28" y="169" width="202" height="15" rx="3" fill="${C.brass}"/>
    <path d="M40 184V230M216 184V230" stroke="${C.navy}" stroke-width="8"/>
    <rect x="64" y="153" width="80" height="16" fill="${C.ivory}"/>
    <path d="M166 166V142H181V166M193 166V147H209V166" fill="${C.mint}" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M168 141H180M195 146H207" stroke="${C.clay}" stroke-width="5"/>
    <path d="M26 7H86L26 67ZM170 7H193L67 133H44Z" fill="${C.white}" opacity=".20"/>
    <path d="M8 8V246M247 8V246" stroke="${C.ivory}" stroke-width="15" opacity=".7"/>
  </svg>`;
  // One 512px atlas for the main board and small plates; all other maps <=256px.
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="506" height="106" rx="9" fill="${C.navy}" stroke="${C.brass}" stroke-width="5"/>
    <circle cx="52" cy="55" r="33" fill="${C.ivory}"/>
    <text x="307" y="48" text-anchor="middle" font-size="38" font-weight="bold" fill="${C.ivory}">지진 관측소 &amp;</text>
    <text x="307" y="91" text-anchor="middle" font-size="36" font-weight="bold" fill="${C.ivory}">지열 발전 연구소</text>
    <rect y="116" width="128" height="64" rx="5" fill="${C.navy}"/>
    <text x="64" y="141" text-anchor="middle" font-size="17" fill="${C.ivory}">연구동</text>
    <text x="64" y="171" text-anchor="middle" font-size="29" fill="${C.butter}">12-7</text>
    <rect x="136" y="116" width="120" height="64" rx="5" fill="${C.teal}"/>
    <text x="196" y="143" text-anchor="middle" font-size="21" fill="${C.ivory}">관측중</text>
    <path d="M147 164H162L170 154L179 172L190 148L201 166H246" fill="none" stroke="${C.butter}" stroke-width="3"/>
    <rect x="264" y="116" width="112" height="64" rx="5" fill="${C.navy}"/>
    <text x="320" y="141" text-anchor="middle" font-size="19" fill="${C.ivory}">지열 순환</text>
    <text x="320" y="169" text-anchor="middle" font-size="25" fill="${C.butter}">42°C</text>
    <rect x="384" y="116" width="128" height="64" rx="5" fill="${C.sand}"/>
    <text x="448" y="142" text-anchor="middle" font-size="20" fill="${C.navy}">자원 순환</text>
    <text x="448" y="169" text-anchor="middle" font-size="18" fill="${C.navy}">분리 배출</text>
    <rect x="1" y="188" width="254" height="66" fill="${C.ivory}"/>
    <path d="M0 201H256M0 220H256M0 239H256M24 188V254M56 188V254M88 188V254M120 188V254M152 188V254M184 188V254M216 188V254M248 188V254" stroke="${C.sky}" stroke-width="1.5"/>
    <path d="M3 221H31L40 214L48 228L57 208L66 236L76 201L86 243L96 213L106 225L115 216L124 221H144L154 212L163 231L173 204L184 235L195 215L205 225L216 220H253" fill="none" stroke="${C.clay}" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="296" cy="220" r="31" fill="${C.navy}"/>
    <circle cx="296" cy="220" r="26" fill="${C.ivory}"/>
    <path d="M275 220H281M281 204L285 209M296 198V204M311 204L307 209M317 220H311M296 220L309 208" fill="none" stroke="${C.navy}" stroke-width="3"/>
    <circle cx="296" cy="220" r="3" fill="${C.clay}"/>
    <rect x="336" y="188" width="176" height="66" rx="5" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>
    <text x="424" y="232" text-anchor="middle" font-size="31" fill="${C.navy}">관측·연구동</text>
  </svg>`;
  const materials = [
    { name: 'Ivory laboratory plaster', texture: 0 }, { name: 'Warm concrete paving and sills', texture: 1 },
    { name: 'Opaque reflected sky glass', texture: 2 }, { name: 'Opaque monitoring room behind glass', texture: 3 },
    { name: 'Korean signboard and research plates', texture: 4 }, { name: 'Oak bench slats', texture: 5 },
    ...[['Porcelain trim', P.ivory], ['Slate roof and window frames', P.navy], ['Original orange belt', P.clay], ['Instrument teal', P.teal], ['Well water enamel', P.sky], ['Galvanised fittings', P.steel], ['Dark mast and seals', P.charcoal], ['Sage foliage', P.sage], ['Terracotta planters', P.peach], ['Brass instrument and warm light', P.brass], ['White stack enamel', P.white], ['Seismic drum red bands', P.clay], ['Fresh leaves', P.mint], ['Planter blossoms', P.blush]].map(([name, c]) => ({ name, color: rgb(c) })),
  ];

  // Same centred plot and original low footprint: lab at left, plant at right.
  roundedBox(M.stone, 0, 0.08, 0, row.w, 0.16, row.d, 0.025, SOFT);
  box(M.coral, 0, 0.173, 0, row.w - 0.16, 0.026, row.d - 0.16);
  box(M.stone, 0, 0.228, 0, row.w - 0.22, 0.104, row.d - 0.22, { uv: 1.2 });
  for (const x of [-2.48, 2.48]) box(M.ivory, x, 0.287, 0, 0.045, 0.014, 4.53);
  for (const z of [-2.26, 2.26]) box(M.ivory, 0, 0.287, z, 5.0, 0.014, 0.045);
  for (const x of [-1.8, -0.9, 0.9, 1.8]) box(M.ivory, x, 0.283, 1.94, 0.012, 0.006, 0.58);

  const cx = -0.92, cz = -0.35, bw = 2.80, bd = 3.0, front = 1.15, rear = -1.85;
  box(M.navy, cx, 0.39, cz, bw + 0.12, 0.22, bd + 0.12);
  box(M.wall, cx, 1.58, cz, bw, 2.30, bd, { uv: 1.3, res: 0.85 });
  box(M.coral, cx, 1.94, cz, bw + 0.10, 0.12, bd + 0.10);
  box(M.ivory, cx, 2.015, cz, bw + 0.12, 0.03, bd + 0.12);
  roundedBox(M.navy, cx, 2.81, cz, bw + 0.24, 0.18, bd + 0.24, 0.025, SOFT);
  box(M.dark, cx, 2.915, cz, bw + 0.10, 0.03, bd + 0.10);
  for (const x of [-2.25, 0.41]) box(M.ivory, x, 1.16, front + 0.02, 0.10, 1.36, 0.065);
  windowAt(-1.57, 1.24, front + 0.02, 1.10, 0.96);
  for (const z of [-1.04, 0.35]) windowAt(-2.335, 1.30, z, 0.88, 1.03, '-x');
  windowAt(0.495, 1.33, -0.10, 0.84, 1.00, '+x');
  windowAt(-1.58, 1.99, rear - 0.02, 0.92, 0.62, '-z', false);

  // A sheltered glazed entrance joins the wall and meets the front footprint.
  box(M.stone, 0, 0.32, 1.7475, 1.20, 0.08, 1.315);
  box(M.stone, 0, 0.30, 2.4275, 1.20, 0.04, 0.045);
  box(M.ivory, 0, 0.365, 2.399, 1.12, 0.01, 0.025);
  box(M.ivory, 0, 0.325, 2.438, 1.16, 0.01, 0.022);
  for (const x of [-0.54, 0.54]) {
    box(M.ivory, x, 1.25, 1.77, 0.075, 1.78, 1.31);
    box(M.teal, x, 0.59, 1.77, 0.082, 0.43, 1.24);
    const panes = [box(M.navy, 0, 0, 0, 1.12, 1.18, 0.045), decal(M.glass, 0, 0, 0.027, 1.04, 1.08, '+z')];
    place(panes, x + (x > 0 ? 0.045 : -0.045), 1.41, 1.77, x < 0 ? '-x' : '+x');
    box(M.ivory, x + (x > 0 ? 0.06 : -0.06), 1.38, 1.77, 0.025, 1.20, 0.04);
  }
  const doorZ = row.entrance.z - 0.049;
  box(M.navy, 0, 1.25, doorZ, 1.10, 1.80, 0.045);
  for (const x of [-0.53, 0.53]) box(M.ivory, x, 1.25, doorZ + 0.01, 0.065, 1.82, 0.06);
  for (const y of [0.37, 2.13]) box(M.ivory, 0, y, doorZ + 0.01, 1.12, 0.065, 0.06);
  decal(M.glass, 0, 1.38, doorZ + 0.025, 0.96, 1.38, '+z');
  box(M.teal, 0, 0.56, doorZ + 0.026, 0.96, 0.32, 0.02);
  box(M.ivory, 0, 0.74, doorZ + 0.033, 0.96, 0.035, 0.02);
  box(M.steel, 0.30, 1.15, doorZ + 0.034, 0.035, 0.26, 0.028);
  box(M.steel, 0.02, 1.07, doorZ + 0.034, 0.53, 0.035, 0.028);
  roundedBox(M.navy, 0, 2.22, 1.78, 1.38, 0.12, 1.33, 0.025, SOFT);
  box(M.ivory, 0, 2.288, 1.78, 1.30, 0.016, 1.25);
  box(M.butter, 0, 2.145, 2.31, 0.38, 0.038, 0.12);
  signTile(0, 1.63, doorZ + 0.028, 0.47, 0.25, [136, 116, 120, 64]);
  box(M.navy, 0, 2.225, 2.433, 0.48, 0.13, 0.025);
  signTile(0, 2.225, 2.448, 0.44, 0.11, [0, 146, 128, 34]);
  box(M.navy, -0.76, 2.02, front + 0.055, 0.17, 0.23, 0.10);
  box(M.ivory, -0.76, 2.02, front + 0.12, 0.12, 0.15, 0.06);
  box(M.butter, -0.76, 1.93, front + 0.12, 0.17, 0.025, 0.08);
  box(M.navy, -0.76, 2.13, front + 0.12, 0.21, 0.05, 0.15);

  // Two clear Korean lines, with the original five-bar seismic emblem in relief.
  roundedBox(M.ivory, cx, 2.52, front + 0.10, 2.76, 0.58, 0.13, 0.025, SOFT);
  signTile(cx, 2.52, front + 0.171, 2.68, 0.53, [0, 0, 512, 112]);
  for (const [i, h] of [0.13, 0.23, 0.34, 0.25, 0.16].entries()) box(M.coral, -2.18 + i * 0.082, 2.49, front + 0.177, 0.045, h, 0.025);
  // A little striped sunshade over the observation-room display window.
  const awning = box(M.teal, -1.57, 1.91, 1.33, 1.31, 0.045, 0.39);
  transform(awning, { rotX: 9, about: [-1.57, 1.91, 1.33] });
  for (let i = 0; i < 5; i++) {
    const stripe = box(M.ivory, -2.12 + i * 0.245, 1.938, 1.33, 0.10, 0.009, 0.39);
    transform(stripe, { rotX: 9, about: [-1.57, 1.91, 1.33] });
  }
  box(M.teal, -1.57, 1.85, 1.525, 1.31, 0.08, 0.035);
  for (const x of [-2.10, -1.04]) box(M.steel, x, 1.85, 1.25, 0.035, 0.12, 0.22);

  // The original striped drum, tall rear mast and suspended brass probe remain.
  box(M.dark, cx, 3.025, cz, 1.74, 0.19, 1.66);
  box(M.navy, cx, 3.16, cz, 1.43, 0.08, 1.38);
  for (const x of [-1.66, -0.18]) {
    box(M.steel, x, 3.225, cz, 0.28, 0.05, 0.57);
    box(M.butter, x, 3.70, cz, 0.14, 0.94, 0.24);
    cylinder(M.butter, x, 4.02, cz, 0.59, 0.14, { seg: 12, res: 10, axis: 'x' });
  }
  cylinder(M.white, cx, 4.02, cz, 0.56, 1.34, { seg: 16, res: 10, axis: 'x' });
  for (const x of [-1.30, -0.94, -0.58]) cylinder(M.red, x, 4.02, cz, 0.574, 0.085, { seg: 16, res: 10, axis: 'x' });
  box(M.ivory, cx, 4.02, 0.21, 1.12, 0.25, 0.035);
  signTile(cx, 4.02, 0.231, 1.08, 0.22, [0, 188, 256, 66]);
  cylinder(M.navy, -0.09, 4.02, cz, 0.20, 0.045, { ...LOW, seg: 12, axis: 'x' });
  cylinder(M.butter, -0.055, 4.02, cz, 0.12, 0.065, { ...LOW, axis: 'x' });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    cylinder(M.steel, -0.10, 4.02 + Math.sin(a) * 0.40, cz + Math.cos(a) * 0.40, 0.035, 0.035, { ...LOW, seg: 6, axis: 'x' });
  }
  box(M.dark, cx, 4.23, -0.94, 0.15, 2.10, 0.16);
  box(M.butter, cx, 5.36, -0.62, 0.24, 0.16, 0.91);
  cylinder(M.butter, cx, 4.72, cz, 0.15, 0.24, LOW);
  cylinder(M.butter, cx, 5.08, cz, 0.047, 0.49, LOW);
  cylinder(M.ivory, cx, 5.49, -0.94, 0.12, 0.10, LOW);
  cylinder(M.red, cx, 5.66, -0.94, 0.085, 0.24, LOW);
  cylinder(M.red, cx, 5.81, -0.94, 0.042, 0.06, LOW);

  // Ground-mounted full-height stacks keep the open right-hand plant yard.
  for (const [x, top] of [[1.18, 3.27], [1.98, 2.83]]) {
    cylinder(M.stone, x, 0.35, -1.15, 0.37, 0.14, { ...LOW, seg: 10 });
    const tubeTop = top - 0.26;
    cylinder(M.white, x, (0.42 + tubeTop) / 2, -1.15, 0.28, tubeTop - 0.42, { ...LOW, seg: 10 });
    cylinder(M.steel, x, 0.60, -1.15, 0.294, 0.10, { ...LOW, seg: 10 });
    cylinder(M.coral, x, tubeTop - 0.05, -1.15, 0.32, 0.13, { ...LOW, seg: 10 });
    cylinder(M.steel, x, top - 0.19, -1.15, 0.285, 0.14, { ...LOW, seg: 10 });
    cylinder(M.white, x, top - 0.09, -1.15, 0.31, 0.18, { ...LOW, seg: 10 });
    box(M.steel, x, 0.77, -1.15, 0.10, 0.12, 0.82);
  }
  cylinder(M.teal, 1.58, 0.46, -1.15, 0.07, 0.80, { ...LOW, axis: 'x' });
  cylinder(M.coral, 0.84, 0.47, -1.15, 0.065, 0.72, { ...LOW, axis: 'x' });
  box(M.navy, 1.58, 0.83, -1.15, 0.48, 0.43, 0.18);
  signTile(1.58, 0.83, -1.052, 0.43, 0.35, [264, 116, 112, 64]);
  box(M.steel, 1.58, 0.53, -1.15, 0.055, 0.25, 0.08);

  // Round blue geothermal test well and orange link match the original props.
  const wx = 1.56, wz = 0.78;
  cylinder(M.stone, wx, 0.40, wz, 0.73, 0.24, { seg: 12, res: 10 });
  cylinder(M.navy, wx, 0.53, wz, 0.66, 0.09, { seg: 12, res: 10 });
  cylinder(M.teal, wx, 0.59, wz, 0.59, 0.09, { seg: 12, res: 10 });
  cylinder(M.sky, wx, 0.642, wz, 0.49, 0.025, { seg: 12, res: 10 });
  cylinder(M.teal, wx, 0.97, wz, 0.17, 0.64, { ...LOW, seg: 10 });
  cylinder(M.red, wx, 1.33, wz, 0.23, 0.28, { ...LOW, seg: 10 });
  cylinder(M.butter, wx, 1.66, wz, 0.115, 0.40, LOW);
  cylinder(M.steel, wx, 1.87, wz, 0.14, 0.06, LOW);
  box(M.navy, 0.94, 0.96, wz, 0.94, 0.12, 0.15);
  box(M.coral, 0.94, 1.035, wz, 0.94, 0.055, 0.18);
  for (const x of [0.57, 1.27]) box(M.steel, x, 1.045, wz, 0.06, 0.075, 0.20);
  cylinder(M.steel, 1.77, 1.39, wz + 0.05, 0.065, 0.22, { ...LOW, axis: 'x' });
  cylinder(M.red, 1.90, 1.39, wz + 0.05, 0.13, 0.035, { ...LOW, axis: 'x' });
  cylinder(M.steel, wx, 1.33, 0.99, 0.055, 0.10, { ...LOW, axis: 'z' });
  cylinder(M.steel, wx, 1.33, 1.039, 0.15, 0.065, { ...LOW, seg: 12, axis: 'z' });
  signTile(wx, 1.33, 1.076, 0.265, 0.265, [264, 188, 64, 64]);
  box(M.navy, wx, 0.45, 1.493, 0.60, 0.22, 0.045);
  signTile(wx, 0.45, 1.519, 0.55, 0.18, [264, 116, 112, 64]);

  // Fitted services, roof vents, rainwater disposal and a small rear service door.
  drainpipe(-2.36, -1.76, 2.84);
  drainpipe(0.50, -1.76, 2.84);
  box(M.navy, cx, 2.86, -1.99, 3.00, 0.10, 0.09);
  box(M.steel, cx, 2.922, -1.99, 3.00, 0.025, 0.10);
  for (const x of [-2.36, 0.50]) cylinder(M.steel, x, 2.81, -1.84, 0.037, 0.29, { ...LOW, axis: 'z' });
  for (const [x, z] of [[-1.97, -1.47], [0.10, -1.45]]) {
    cylinder(M.steel, x, 3.02, z, 0.105, 0.18, LOW);
    cylinder(M.navy, x, 3.14, z, 0.16, 0.07, LOW);
  }
  box(M.ivory, -1.58, 1.03, -2.025, 0.87, 0.55, 0.35);
  cylinder(M.steel, -1.58, 1.03, -2.216, 0.18, 0.035, { ...LOW, seg: 12, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(M.navy, -1.58, 1.03 + i * 0.054, -2.242, 0.32, 0.016, 0.012);
  for (const x of [-1.91, -1.25]) box(M.steel, x, 0.72, -2.00, 0.045, 0.10, 0.42);
  const backDoor = [box(M.ivory, 0, 0, 0, 0.88, 1.85, 0.07), box(M.teal, 0, 0, 0.045, 0.73, 1.71, 0.035), box(M.steel, -0.25, 0, 0.07, 0.035, 0.23, 0.025), decal(M.glass, 0, 0.48, 0.068, 0.55, 0.42, '+z')];
  place(backDoor, -0.45, 1.285, rear - 0.035, '-z');
  box(M.stone, -0.45, 0.32, -2.10, 1.04, 0.08, 0.46);
  box(M.navy, -1.53, 2.50, rear - 0.04, 1.35, 0.33, 0.055);
  signTile(-1.53, 2.50, rear - 0.073, 1.29, 0.27, [336, 188, 176, 66], '-z');
  box(M.butter, -0.45, 2.29, rear - 0.05, 0.27, 0.10, 0.12);

  // Street furniture sits on the paving; the entrance remains clearly visible.
  for (const x of [-2.13, -1.15]) {
    box(M.navy, x, 0.45, 1.80, 0.07, 0.34, 0.30);
    box(M.navy, x, 0.72, 1.64, 0.055, 0.50, 0.05);
  }
  for (const z of [1.68, 1.80, 1.92]) box(M.wood, -1.64, 0.64, z, 1.21, 0.065, 0.09);
  for (const y of [0.80, 0.96]) box(M.wood, -1.64, y, 1.62, 1.21, 0.10, 0.055);
  planter(-2.35, 1.11, 0.9);
  planter(2.26, -0.12, 0.9);
  for (const [x, mat] of [[1.16, M.teal], [1.72, M.sky]]) {
    roundedBox(mat, x, 0.55, -2.00, 0.41, 0.54, 0.38, 0.03, SOFT);
    box(M.navy, x, 0.85, -2.00, 0.45, 0.07, 0.42);
    box(M.dark, x, 0.76, -2.196, 0.23, 0.075, 0.012);
    signTile(x, 0.53, -2.198, 0.30, 0.20, [384, 116, 128, 64], '-z');
  }

  return {
    materials,
    textures: [await plasterTexture(P.ivory, { size: 256 }), await concreteTexture(P.sand, { size: 128, joint: 0.6 }), glass, await drawing(room, 256, 256), await drawing(signs, 512, 256), await woodTexture('oak', { size: 128, marks: false })],
    bake: { rays: 48, far: 1.0, strength: 0.43 },
  };
}
