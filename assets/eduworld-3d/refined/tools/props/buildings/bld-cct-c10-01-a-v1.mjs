// A small neighbourhood appliance shop. Preserve the original one-storey pavilion,
// low hipped roof, green shop canopy, raised TV sign and centred entrance (+z).
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 8 };

function crop(mat, x, y, z, w, h, face, [u, v, tw, th]) {
  const p = decal(mat, x, y, z, w, h, face);
  p.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256,
    (u + tw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// Hipped roof faces are explicitly clipped trapezoids, not overlapping roof boxes.
function roofFace(material, vertices, uv = 1.45) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const l = Math.hypot(...n); n.forEach((_, i) => n[i] /= l);
  const positions = [], normals = [], uvs = [], indices = [];
  for (let tri = 1; tri < vertices.length - 1; tri++) {
    const va = vertices[0], vb = vertices[tri], vc = vertices[tri + 1], steps = 5, rows = [];
    for (let i = 0; i <= steps; i++) {
      const row = [];
      for (let j = 0; j <= steps - i; j++) {
        const p = va.map((v, k) => v + (vb[k] - v) * i / steps + (vc[k] - v) * j / steps);
        row.push(positions.length / 3); positions.push(...p); normals.push(...n);
        uvs.push((Math.abs(n[0]) > 0.5 ? p[2] : p[0]) / uv,
          (Math.abs(n[0]) > 0.5 ? p[0] : p[2]) / uv);
      }
      rows.push(row);
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < steps - i; j++) {
      indices.push(rows[i][j], rows[i + 1][j], rows[i][j + 1]);
      if (j < steps - i - 1) indices.push(rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
    }
  }
  allParts().push({ material, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
    max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))),
  } });
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="140">
    <rect width="720" height="140" rx="10" fill="${ink(P.teal, 0.79)}"/>
    <rect x="7" y="7" width="706" height="126" rx="7" fill="none" stroke="${ink(P.cream)}" stroke-width="3"/>
    <g stroke="${ink(P.ivory)}" stroke-width="6" fill="none" stroke-linejoin="round">
      <rect x="32" y="30" width="84" height="58" rx="5"/><path d="M74 89v15m-23 0h46"/>
    </g>
    <path d="M44 72l19-20 14 11 23-19v32H44z" fill="${ink(P.mint)}"/>
    <circle cx="97" cy="45" r="6" fill="${ink(P.butter)}"/>
    <text x="414" y="76" font-family="WenQuanYi Zen Hei" font-size="62" font-weight="bold" fill="${ink(P.ivory)}" text-anchor="middle">가전제품점</text>
    <text x="414" y="111" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink(P.cream)}" text-anchor="middle">우리동네 · 판매 · 수리</text>
  </svg>`, 512, 100);
}

async function shopAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ink(P.ivory)}"/>
    <!-- Television picture: a quiet, fictional landscape, not a real brand. -->
    <rect width="128" height="96" fill="${ink(P.navy)}"/>
    <rect x="5" y="5" width="118" height="83" rx="3" fill="${ink(P.sky)}"/>
    <circle cx="96" cy="26" r="13" fill="${ink(P.butter)}"/>
    <path d="M5 77L38 38 76 77 101 48 123 76v12H5z" fill="${ink(P.sage)}"/>
    <path d="M5 78l46-22 40 20 32-6v18H5z" fill="${ink(P.teal)}"/>
    <path d="M17 7L7 50m27-43L15 83" stroke="${ink(P.white)}" stroke-opacity=".34" stroke-width="4"/>
    <circle cx="118" cy="92" r="1.6" fill="${ink(P.mint)}"/>
    <!-- Washer control panel and drum. -->
    <g transform="translate(128 0)">
      <rect width="128" height="96" fill="${ink(P.white)}"/>
      <rect x="9" y="9" width="31" height="9" rx="2" fill="${ink(P.steel)}"/>
      <rect x="78" y="8" width="34" height="12" rx="2" fill="${ink(P.navy)}"/>
      <circle cx="60" cy="14" r="7" fill="${ink(P.warmGrey)}"/>
      <!-- Compensate for this cell's tall physical mapping: the drum reads round. -->
      <ellipse cx="64" cy="60" rx="32" ry="20" fill="${ink(P.steel)}"/>
      <ellipse cx="64" cy="60" rx="25" ry="15.6" fill="${ink(P.navy)}"/>
      <ellipse cx="62" cy="58" rx="19" ry="11.8" fill="${ink(P.sky)}"/>
      <path d="M46 64q13-8 33-1v5q-17 8-33-4" fill="${ink(P.teal)}"/>
      <path d="M50 48q10-5 20-2" stroke="${ink(P.ivory)}" stroke-width="3" fill="none"/>
    </g>
    <!-- Refrigerator doors. -->
    <g transform="translate(0 96)">
      <rect width="128" height="96" fill="${ink(P.mint)}"/>
      <path d="M3 29h122M64 31v62" stroke="${ink(P.teal)}" stroke-width="2"/>
      <path d="M54 43v24m20-24v24m28-56v9" stroke="${ink(P.ivory)}" stroke-width="4" stroke-linecap="round"/>
      <rect x="11" y="7" width="18" height="13" rx="2" fill="${ink(P.butter)}"/>
    </g>
    <!-- Reused outdoor-unit face: circular grille and slim cooling fins. -->
    <g transform="translate(128 96)">
      <rect width="128" height="96" fill="${ink(P.ivory)}"/>
      <circle cx="44" cy="49" r="33" fill="${ink(P.steel)}"/>
      <g stroke="${ink(P.navy)}" fill="none" stroke-width="1.6">
        <circle cx="44" cy="49" r="28"/><circle cx="44" cy="49" r="22"/>
        <circle cx="44" cy="49" r="16"/><circle cx="44" cy="49" r="9"/>
        <path d="M12 49h64M44 17v64M22 27l44 44M22 71l44-44M88 20h28m-28 9h28m-28 9h28m-28 9h28m-28 9h28m-28 9h28m-28 9h28"/>
      </g>
      <circle cx="44" cy="49" r="5" fill="${ink(P.navy)}"/>
    </g>
    <rect x="0" y="192" width="128" height="32" rx="3" fill="${ink(P.teal, 0.8)}"/>
    <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${ink(P.ivory)}">영업중</text>
    <rect x="0" y="224" width="64" height="32" fill="${ink(P.navy)}"/>
    <text x="32" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.ivory)}">12-3</text>
    <rect x="64" y="224" width="64" height="32" fill="${ink(P.cream)}"/>
    <text x="96" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.teal, 0.8)}">배송</text>
    <rect x="128" y="192" width="128" height="64" rx="5" fill="${ink(P.navy)}"/>
    <text x="192" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${ink(P.ivory)}">가전 수리</text>
    <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${ink(P.butter)}">상담 환영</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise, c) => {
    textures.push(await promise);
    M[name] = materials.push({ name, texture: textures.length - 1, ...(c ? { color: rgb(c) } : {}) }) - 1;
  };
  await tex('warm plaster', plasterTexture(P.cream, { size: 256, seed: 101 }));
  await tex('slate hip roof', roofTexture(P.navy, { size: 256, rows: 7, seed: 37 }));
  await tex('sandstone base', concreteTexture(P.sand, { size: 128, joint: 0.5 }));
  await tex('opaque reflected glass', glassTexture({ tint: P.sky, size: 128, curtain: P.ivory }));
  await tex('Korean appliance sign', signTexture());
  await tex('appliance and service atlas', shopAtlas());
  color('ivory trim', P.ivory); color('teal joinery', P.teal); color('sage canopy', P.sage);
  color('canopy stripe', P.cream); color('shadow reveal', P.navy, 0.76); color('steel fittings', P.steel);
  color('brass handles', P.brass); color('white appliances', P.white); color('mint enamel', P.mint);
  color('warm lamp', P.butter); color('oak bench', WOODS.oak.base); color('terracotta pot', P.clay);
  color('plant leaves', P.sage, 0.83); color('plant tips', P.mint); color('soil', WOODS.walnut.base, 0.7);
  const WALL = M['warm plaster'], ROOF = M['slate hip roof'], STONE = M['sandstone base'];
  const IV = M['ivory trim'], TEAL = M['teal joinery'], SAGE = M['sage canopy'];
  const SH = M['shadow reveal'], STEEL = M['steel fittings'], BRASS = M['brass handles'];
  const GLASS = M['opaque reflected glass'], ATLAS = M['appliance and service atlas'];

  // Overall extents are set by the roof, canopy and first step: exactly W x D x H.
  const ex = row.w / 2, rear = -row.d / 2, front = row.d / 2;
  const eaveFront = 2.285, roofZ = (rear + eaveFront) / 2, eave = 2.69, peak = row.h - 0.025;
  box(STONE, 0, 0.08, -0.07, 4.72, 0.16, 4.45, { uv: 1, res: 0.85 });
  box(WALL, 0, 1.40, -0.07, 4.64, 2.48, 4.41, { uv: 1.7, res: 0.8 });
  box(IV, 0, 0.255, -0.07, 4.68, 0.09, 4.45);
  box(IV, 0, 2.615, -0.07, 4.72, 0.08, 4.48);
  // Quoin-like corner strips and little ground-level masonry joints.
  for (const x of [-2.295, 2.295]) for (const z of [-2.245, 2.105])
    box(IV, x, 1.415, z, 0.09, 2.23, 0.09);
  for (const x of [-1.9, -1.15, -0.4, 0.4, 1.15, 1.9]) box(IV, x, 0.075, 2.158, 0.012, 0.14, 0.008);

  box(SH, 0, eave - 0.035, roofZ, row.w, 0.07, eaveFront - rear);
  const lf = [-ex, eave, eaveFront], rf = [ex, eave, eaveFront];
  const lb = [-ex, eave, rear], rb = [ex, eave, rear];
  const rl = [-1.255, peak, roofZ], rr = [1.255, peak, roofZ];
  roofFace(ROOF, [lf, rf, rr, rl]);
  roofFace(ROOF, [rb, lb, rl, rr]);
  roofFace(ROOF, [lb, lf, rl]);
  roofFace(ROOF, [rf, rb, rr]);
  roundedBox(ROOF, 0, row.h - 0.025, roofZ, 2.56, 0.05, 0.12, 0.02, soft);
  // Low gutters, short drop connections, and strapped downpipes, all within the old roof envelope.
  for (const z of [rear + 0.035, eaveFront - 0.025]) box(TEAL, 0, 2.65, z, 5.02, 0.065, 0.055);
  for (const x of [-2.405, 2.405]) {
    box(TEAL, x, 2.62, -2.35, 0.065, 0.08, 0.24);
    cylinder(TEAL, x, 1.37, -2.275, 0.035, 2.50, { seg: 8, res: 8 });
    for (const y of [0.37, 1.35, 2.33]) {
      box(STEEL, x, y, -2.276, 0.095, 0.037, 0.09);
      box(STEEL, Math.sign(x) * 2.355, y, -2.26, 0.13, 0.03, 0.055);
    }
    box(TEAL, x, 0.115, -2.30, 0.07, 0.08, 0.12);
  }
  // A roof extractor with a rain cap; it does not raise the original ridge height.
  cylinder(STEEL, -1.42, 3.12, -1.24, 0.085, 0.28, { seg: 10, res: 8 });
  cylinder(SH, -1.42, 3.257, -1.24, 0.113, 0.025, { seg: 10, res: 8 });
  cylinder(STEEL, -1.42, 3.28, -1.24, 0.145, 0.04, { seg: 10, res: 8 });

  // Two large opaque, recessed shop windows. Shallow stock sits behind their outer frames,
  // so the appliance display reads as an interior without alpha/transparency support.
  for (const x of [-1.42, 1.42]) {
    box(SH, x, 1.31, 2.145, 1.73, 1.62, 0.035);
    decal(GLASS, x, 1.31, 2.164, 1.60, 1.49, '+z');
    for (const sx of [-1, 1]) box(IV, x + sx * 0.825, 1.31, 2.20, 0.065, 1.66, 0.10);
    for (const y of [0.515, 2.105]) box(IV, x, y, 2.20, 1.72, 0.065, 0.10);
    box(TEAL, x, 1.88, 2.205, 1.60, 0.04, 0.055);
    box(IV, x, 1.99, 2.205, 0.04, 0.21, 0.055);
    roundedBox(STONE, x, 0.475, 2.225, 1.84, 0.09, 0.24, 0.02, soft);
    box(SH, x, 2.18, 2.18, 1.80, 0.075, 0.16); // shutter housing
    box(STEEL, x, 2.185, 2.268, 1.70, 0.027, 0.015);
    box(IV, x, 0.76, 2.185, 1.55, 0.055, 0.07); // display shelf
  }
  // Left display: landscape TV on feet, a small speaker pair and price cards.
  roundedBox(SH, -1.48, 1.27, 2.187, 1.02, 0.63, 0.045, 0.025, soft);
  crop(ATLAS, -1.48, 1.275, 2.211, 0.97, 0.57, '+z', [0, 0, 128, 96]);
  for (const x of [-1.79, -1.17]) {
    const foot = box(SH, x, 0.885, 2.189, 0.055, 0.20, 0.04);
    transform(foot, { rotZ: x < -1.48 ? -20 : 20, about: [x, 0.985, 2.189] });
  }
  for (const x of [-2.08, -0.77]) {
    box(TEAL, x, 0.96, 2.19, 0.17, 0.34, 0.05);
    cylinder(SH, x, 0.96, 2.221, 0.054, 0.012, { axis: 'z', seg: 10, res: 8 });
  }
  for (const x of [-1.48, 1.03, 1.76]) box(M['warm lamp'], x, 0.70, 2.21, 0.22, 0.075, 0.012);
  // Right display: familiar full-height mint refrigerator and front-loading washing machine.
  roundedBox(M['white appliances'], 1.025, 1.13, 2.188, 0.58, 0.70, 0.05, 0.025, soft);
  crop(ATLAS, 1.025, 1.13, 2.216, 0.54, 0.65, '+z', [128, 0, 128, 96]);
  cylinder(IV, 1.008, 1.231, 2.222, 0.021, 0.018, { axis: 'z', seg: 8, res: 8 });
  roundedBox(M['mint enamel'], 1.78, 1.32, 2.188, 0.48, 1.08, 0.05, 0.025, soft);
  crop(ATLAS, 1.78, 1.32, 2.216, 0.44, 1.035, '+z', [0, 96, 128, 96]);
  for (const x of [1.745, 1.815]) box(IV, x, 1.245, 2.226, 0.012, 0.25, 0.025);
  box(IV, 1.91, 1.68, 2.226, 0.075, 0.012, 0.025);

  // The door face is exactly on the catalog entrance, looking +z. The small portal
  // bridges the shallow recess between the storefront and its original landing.
  const doorZ = row.entrance.z, doorX = row.entrance.x;
  for (const s of [-1, 1]) {
    box(WALL, doorX + s * 0.475, 1.205, 2.21, 0.12, 2.11, 0.22);
    box(IV, doorX + s * 0.43, 1.20, doorZ + 0.006, 0.065, 2.08, 0.07);
  }
  box(TEAL, doorX, 1.185, doorZ - 0.021, 0.81, 2.05, 0.042);
  decal(GLASS, doorX, 1.285, doorZ + 0.001, 0.70, 1.66, '+z');
  box(TEAL, doorX, 0.30, doorZ + 0.005, 0.79, 0.25, 0.02);
  box(IV, doorX, 2.225, doorZ, 0.98, 0.09, 0.08);
  box(IV, doorX, 0.155, doorZ, 0.93, 0.055, 0.09);
  box(BRASS, doorX, 1.025, doorZ + 0.053, 0.54, 0.033, 0.027);
  for (const x of [-0.24, 0.24]) box(BRASS, x, 1.025, doorZ + 0.026, 0.025, 0.055, 0.052);
  roundedBox(IV, doorX, 1.68, doorZ + 0.012, 0.42, 0.14, 0.018, 0.012, soft);
  crop(ATLAS, doorX, 1.68, doorZ + 0.022, 0.37, 0.095, '+z', [0, 192, 128, 32]);
  crop(ATLAS, doorX, 2.23, doorZ + 0.042, 0.28, 0.105, '+z', [0, 224, 64, 32]);
  roundedBox(STONE, 0, 0.035, front - 0.16, 1.10, 0.07, 0.32, 0.025, soft);
  roundedBox(STONE, 0, 0.09, 2.30, 0.97, 0.08, 0.30, 0.02, soft);
  for (const s of [-1, 1]) {
    box(SH, s * 0.52, 2.085, 2.27, 0.105, 0.22, 0.09);
    roundedBox(M['warm lamp'], s * 0.52, 2.085, 2.326, 0.088, 0.16, 0.035, 0.014, soft);
    box(BRASS, s * 0.52, 1.985, 2.33, 0.12, 0.035, 0.10);
  }

  // Original green ledge, refined as a striped cloth canopy on a slim metal frame.
  box(SAGE, 0, 2.405, front - 0.265, 4.96, 0.11, 0.53);
  for (let i = 0; i < 11; i++) {
    const x = -2.25 + i * 0.45;
    box(M['canopy stripe'], x, 2.463, front - 0.265, 0.21, 0.006, 0.505);
    box(M['canopy stripe'], x, 2.315, front - 0.012, 0.21, 0.13, 0.023);
  }
  box(SAGE, 0, 2.315, front - 0.028, 4.96, 0.13, 0.025);
  for (const x of [-2.25, 2.25]) {
    box(TEAL, x, 2.31, 2.29, 0.045, 0.05, 0.37);
    const brace = box(TEAL, x, 2.235, 2.22, 0.035, 0.22, 0.035);
    transform(brace, { rotX: -42, about: [x, 2.235, 2.22] });
  }
  // Two real posts support the raised board, retaining the original sign silhouette.
  for (const x of [-1.10, 1.10]) box(TEAL, x, 2.69, 2.34, 0.065, 0.49, 0.065);
  roundedBox(IV, 0, 2.825, 2.40, 3.63, 0.61, 0.105, 0.035, soft);
  decal(M['Korean appliance sign'], 0, 2.825, 2.454, 3.55, 0.53, '+z');
  decal(M['Korean appliance sign'], 0, 2.825, 2.346, 3.55, 0.53, '-z');

  // Original two right-hand side windows, plus a small workroom window on the left.
  const sideWindow = (side, z, w, h, y) => {
    const x = side * 2.338, face = side > 0 ? '+x' : '-x';
    box(SH, x, y, z, 0.025, h + 0.12, w + 0.12);
    decal(GLASS, side * 2.353, y, z, w, h, face);
    for (const s of [-1, 1]) box(IV, side * 2.38, y, z + s * (w / 2 + 0.027), 0.095, h + 0.13, 0.055);
    for (const yy of [y - h / 2 - 0.025, y + h / 2 + 0.025]) box(IV, side * 2.38, yy, z, 0.095, 0.055, w + 0.12);
    box(IV, side * 2.38, y, z, 0.07, h, 0.035);
    box(IV, side * 2.38, y - 0.08, z, 0.07, 0.035, w);
    roundedBox(STONE, side * 2.40, y - h / 2 - 0.09, z, 0.22, 0.08, w + 0.23, 0.015, soft);
  };
  sideWindow(1, 1.04, 0.77, 1.04, 1.36);
  sideWindow(1, -0.98, 0.77, 1.04, 1.36);
  sideWindow(-1, 0.50, 1.04, 0.66, 1.78);
  roundedBox(TEAL, 2.355, 1.65, 0.04, 0.075, 0.40, 0.80, 0.025, soft);
  crop(ATLAS, 2.394, 1.65, 0.04, 0.72, 0.32, '+x', [128, 192, 128, 64]);

  // An outdoor AC on proper brackets, with a reusable drawn grille and a conduit.
  for (const z of [-1.58, -0.98]) {
    box(STEEL, -2.415, 1.41, z, 0.17, 0.045, 0.055);
    box(STEEL, -2.335, 1.48, z, 0.05, 0.18, 0.055);
  }
  roundedBox(IV, -2.425, 1.68, -1.28, 0.20, 0.47, 0.80, 0.035, soft);
  crop(ATLAS, -2.527, 1.68, -1.28, 0.73, 0.41, '-x', [128, 96, 128, 96]);
  box(IV, -2.33, 1.19, -0.78, 0.055, 1.06, 0.06);
  box(IV, -2.33, 1.74, -0.87, 0.055, 0.06, 0.22);

  // Rear service entrance, with the same narrow teal/ivory proportions as the original.
  box(SH, 0, 1.12, -2.287, 0.91, 2.00, 0.03);
  box(TEAL, 0, 1.12, -2.31, 0.78, 1.93, 0.035);
  for (const x of [-0.435, 0.435]) box(IV, x, 1.13, -2.325, 0.07, 2.08, 0.07);
  box(IV, 0, 2.15, -2.325, 0.94, 0.075, 0.07);
  for (const x of [-0.23, 0, 0.23]) box(M['mint enamel'], x, 1.12, -2.331, 0.025, 1.76, 0.014);
  box(BRASS, -0.25, 1.05, -2.345, 0.027, 0.18, 0.055);
  box(STONE, 0, 0.065, -2.38, 1.0, 0.13, 0.26);
  box(SH, 0, 2.35, -2.325, 0.21, 0.11, 0.07);
  roundedBox(M['warm lamp'], 0, 2.35, -2.37, 0.16, 0.075, 0.035, 0.015, soft);
  // Rear utilities are small and attached rather than floating on an empty wall.
  box(STEEL, -1.40, 1.25, -2.315, 0.38, 0.48, 0.09);
  box(IV, -1.40, 1.25, -2.368, 0.30, 0.39, 0.018);
  box(STEEL, -1.40, 0.62, -2.288, 0.035, 0.82, 0.04);
  crop(ATLAS, -1.40, 1.27, -2.379, 0.25, 0.125, '-z', [64, 224, 64, 32]);
  for (let i = 0; i < 5; i++) box(SH, 1.27, 2.28 + i * 0.047, -2.280, 0.55, 0.018, 0.025);
  roundedBox(SAGE, 1.47, 0.26, -2.39, 0.36, 0.50, 0.21, 0.03, soft);
  roundedBox(IV, 1.47, 0.525, -2.39, 0.40, 0.055, 0.24, 0.02, soft);
  box(TEAL, 1.47, 0.40, -2.503, 0.14, 0.055, 0.014);

  // A compact bench under the display, and a supported A-frame repair board.
  for (const z of [2.25, 2.34, 2.43]) box(M['oak bench'], -1.42, 0.40, z, 0.99, 0.05, 0.075);
  for (const x of [-1.80, -1.04]) {
    box(TEAL, x, 0.215, 2.34, 0.045, 0.37, 0.19);
    for (const z of [2.26, 2.42]) box(SH, x, 0.025, z, 0.07, 0.05, 0.07);
  }
  box(M['oak bench'], -1.42, 0.59, 2.23, 0.99, 0.11, 0.035);
  for (const x of [-1.80, -1.04]) box(TEAL, x, 0.50, 2.23, 0.035, 0.24, 0.035);
  for (const s of [-1, 1]) {
    const board = box(M['oak bench'], 0.85, 0.355, 2.36, 0.48, 0.67, 0.025);
    transform(board, { rotX: -s * 10, about: [0.85, 0.69, 2.36] });
    for (const x of [0.65, 1.05]) box(SH, x, 0.02, 2.36 + s * 0.116, 0.065, 0.04, 0.065);
  }
  const repairBoard = crop(ATLAS, 0.85, 0.43, 2.374, 0.405, 0.30, '+z', [128, 192, 128, 64]);
  transform(repairBoard, { rotX: -10, about: [0.85, 0.69, 2.36] });
  box(BRASS, 0.85, 0.69, 2.36, 0.51, 0.035, 0.06);
  box(BRASS, 0.85, 0.20, 2.36, 0.40, 0.025, 0.19);

  // Two everyday pots soften the frontage without intruding on the entrance.
  for (const x of [-2.16, 2.16]) {
    cylinder(M['terracotta pot'], x, 0.14, 2.355, 0.125, 0.28, { seg: 10, res: 8 });
    cylinder(M['terracotta pot'], x, 0.27, 2.355, 0.145, 0.055, { seg: 10, res: 8 });
    cylinder(M.soil, x, 0.297, 2.355, 0.12, 0.012, { seg: 10, res: 8 });
    cylinder(M['plant leaves'], x, 0.43, 2.355, 0.018, 0.28, { seg: 8, res: 8 });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const leaf = roundedBox(i % 2 ? M['plant tips'] : M['plant leaves'],
        x + Math.cos(a) * 0.065, 0.51 + (i % 2) * 0.045, 2.355 + Math.sin(a) * 0.04,
        0.16, 0.26, 0.09, 0.04, soft);
      transform(leaf, { rotZ: Math.cos(a) * -22, rotY: i * 60, about: [x, 0.36, 2.355] });
    }
  }

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.46 } };
}
