// The original compact data centre: two-storey block, low cooling wing, paired
// street cabinets and an open rooftop quantum chandelier. Front / entrance: +z.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, concreteTexture, metalTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const css = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 4 };

// All printed surfaces share one sign atlas; the large Korean name uses 512 px.
const labels = {
  name: [0, 0, 512, 112], number: [0, 112, 92, 72],
  welcome: [92, 112, 164, 72], cabinet: [256, 112, 128, 144],
  recycle: [384, 112, 128, 72], service: [0, 184, 144, 72],
  quantum: [144, 184, 112, 72], cooling: [384, 184, 128, 72],
};

function label(mat, key, x, y, z, w, h, facing = '+z') {
  const [a, b, c, d] = labels[key], p = decal(mat, x, y, z, w, h, facing);
  const u0 = (a + 1) / 512, u1 = (a + c - 1) / 512;
  const v0 = (b + 1) / 256, v1 = (b + d - 1) / 256;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function taper(mat, x, y, z, bottom, top, h, seg = 12) {
  const part = cylinder(mat, x, y, z, bottom, h, { seg, res: 10 });
  const slope = (bottom - top) / h;
  for (let i = 0; i < part.positions.length; i += 3) {
    const t = (part.positions[i + 1] - y + h / 2) / h;
    const k = 1 + (top / bottom - 1) * t;
    part.positions[i] = x + (part.positions[i] - x) * k;
    part.positions[i + 2] = z + (part.positions[i + 2] - z) * k;
    if (Math.abs(part.normals[i + 1]) < 0.01) {
      const n = Math.hypot(1, slope);
      part.normals[i] /= n;
      part.normals[i + 1] = slope / n;
      part.normals[i + 2] /= n;
    }
  }
  return transform(part, {});
}

async function signTexture() {
  const navy = css(P.navy), ivory = css(P.ivory), teal = css(P.teal);
  const mint = css(P.mint), brass = css(P.brass), steel = css(P.steel);
  const text = (x, y, size, fill, value) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ivory}"/>
    <rect x="3" y="3" width="506" height="106" rx="12" fill="${ivory}" stroke="${brass}" stroke-width="5"/>
    ${text(256, 47, 38, navy, '양자 컴퓨팅')}
    ${text(256, 90, 34, navy, '&amp; 사이버 데이터 센터')}
    <rect x="3" y="115" width="86" height="66" rx="7" fill="${navy}"/>
    ${text(46, 160, 32, ivory, '24-8')}
    <rect x="95" y="115" width="158" height="66" rx="7" fill="${mint}"/>
    ${text(174, 143, 23, navy, '방문 안내')}${text(174, 170, 18, navy, '안내벨을 눌러 주세요')}
    <rect x="258" y="114" width="124" height="140" rx="8" fill="${navy}" stroke="${steel}" stroke-width="3"/>
    ${text(320, 138, 17, ivory, 'DATA / 01')}
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="270" y="${149 + i * 18}" width="100" height="12" rx="2" fill="${steel}"/><rect x="276" y="${152 + i * 18}" width="56" height="5" fill="${navy}"/><circle cx="360" cy="${155 + i * 18}" r="3" fill="${mint}"/>`).join('')}
    <rect x="387" y="115" width="122" height="66" rx="7" fill="${mint}"/>
    ${text(448, 145, 23, navy, '분리수거')}${text(448, 169, 16, navy, '깨끗한 우리 동네')}
    <rect x="3" y="187" width="138" height="66" rx="7" fill="${navy}"/>
    ${text(72, 215, 23, ivory, '시설 관리')}${text(72, 241, 17, ivory, '관계자 출입')}
    <rect x="147" y="187" width="106" height="66" rx="7" fill="${teal}"/>
    ${text(200, 236, 48, ivory, 'Q')}
    <rect x="387" y="187" width="122" height="66" rx="7" fill="${ivory}" stroke="${teal}" stroke-width="3"/>
    ${text(448, 215, 21, navy, '냉각 설비')}${text(448, 241, 16, navy, 'COOLING')}
  </svg>`, 512, 256);
}

async function serverTexture(glass) {
  // Opaque glass: server racks, cable trays and soft reflections are drawn into
  // the texture, so the game needs neither alpha nor an interior draw call.
  const col = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image width="256" height="256" href="data:${glass.mime};base64,${glass.data.toString('base64')}"/>
    <rect x="18" y="20" width="220" height="220" fill="${col.navy}"/>
    <rect x="21" y="23" width="214" height="16" fill="${col.teal}"/>
    <path d="M30 32H224M62 32V60M132 32V60M201 32V60" fill="none" stroke="${col.butter}" stroke-width="3"/>
    ${[29, 100, 171].map((x, r) => `<rect x="${x}" y="52" width="57" height="175" rx="4" fill="${col.charcoal}" stroke="${col.steel}" stroke-width="3"/>` +
      Array.from({ length: 7 }, (_, i) => `<rect x="${x + 6}" y="${61 + i * 22}" width="45" height="16" rx="2" fill="${i % 2 ? col.navy : col.steel}"/><path d="M${x + 11} ${67 + i * 22}h22m-22 4h22" stroke="${col.charcoal}" stroke-width="2"/><circle cx="${x + 44}" cy="${68 + i * 22}" r="2.5" fill="${r === 1 ? col.butter : col.mint}"/>`).join('')).join('')}
    <path d="M18 242H238L219 230H37Z" fill="${col.steel}"/>
    <path d="M9 1H76L215 256H171Z" fill="${col.sky}" opacity=".18"/>
    <path d="M93 0H112L252 256H234Z" fill="${col.ivory}" opacity=".2"/>
    <path d="M0 0H12V256H0M244 0H256V256H244" fill="${col.sky}"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const mat = (name, color, texture) => materials.push({ name, color: rgb(color), ...(texture === undefined ? {} : { texture }) }) - 1;
  textures.push(await plasterTexture(P.white, { size: 128, seed: 703 }));
  textures.push(await concreteTexture(P.steel, { size: 128, joint: 0.5, seed: 704 }));
  textures.push(await metalTexture(P.white, { size: 128, seed: 705 }));
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  textures.push(glass, await signTexture(), await serverTexture(glass));
  const wall = mat('Muted blue render', P.navy, 0);
  const render = mat('Warm ivory render', P.ivory, 0);
  const stone = mat('Concrete paving and sills', P.white, 1);
  const cream = mat('Ivory powder coat', P.ivory, 2);
  const teal = mat('Teal powder coat', P.teal, 2);
  const mint = mat('Mint powder coat', P.mint, 2);
  const brass = mat('Brushed warm brass', P.brass, 2);
  const steel = mat('Steel hardware', P.steel, 2);
  const dark = mat('Dark equipment and seals', P.charcoal, 2);
  const butter = mat('Warm entry light', P.butter);
  const blush = mat('Quantum core', P.blush, 2);
  const leaf = mat('Sage foliage', P.sage);
  const leaf2 = mat('Mint foliage', P.mint);
  const clay = mat('Terracotta planters', P.clay);
  const soil = mat('Planter soil', P.charcoal);
  const window = mat('Opaque reflected glass', P.white, 3);
  const signs = mat('Korean signs and controls', P.white, 4);
  const servers = mat('Servers behind opaque glass', P.white, 5);

  // Whole footprint is the existing raised pavement; no props overhang it.
  roundedBox(stone, 0, 0.09, 0, row.w, 0.18, row.d, 0.06, { ...soft, res: 2, uv: 1.2 });
  box(stone, 0, 0.205, 0, 5.12, 0.05, 4.72, { uv: 1.2 });

  // Original main mass sits to the left of the lower service wing.
  box(wall, -0.8, 1.56, -0.34, 3.15, 2.60, 3.10, { res: 0.85, uv: 1.25 });
  box(stone, -0.8, 0.325, -0.34, 3.21, 0.19, 3.16, { uv: 1.2 });
  box(teal, -0.8, 1.78, -0.34, 3.25, 0.13, 3.20);
  box(brass, -0.8, 1.875, -0.34, 3.27, 0.045, 3.22);
  roundedBox(cream, -0.8, 2.985, -0.34, 3.40, 0.23, 3.38, 0.045, soft);
  box(dark, -0.8, 2.86, -0.34, 3.23, 0.045, 3.19);
  roundedBox(teal, -0.8, 2.95, 1.405, 3.24, 0.47, 0.11, 0.045, soft);
  label(signs, 'name', -0.8, 2.95, 1.461, 3.11, 0.42);

  // Facade glazing, sealed frames and projecting concrete sills.
  function pane(x, y, z, w, h, facing, content = window) {
    const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
    // The seal is visible only as a flat border; the solid frame supplies depth.
    decal(dark, x + (side ? s * 0.0375 : 0), y, z + (side ? 0 : s * 0.0375), w + 0.095, h + 0.095, facing);
    decal(content, x + (side ? s * 0.041 : 0), y, z + (side ? 0 : s * 0.041), w, h, facing);
    for (const u of [-1, 1]) {
      box(cream, x + (side ? 0 : u * (w / 2 + 0.018)), y, z + (side ? u * (w / 2 + 0.018) : 0), side ? 0.095 : 0.038, h + 0.055, side ? 0.038 : 0.095);
      box(cream, x, y + u * (h / 2 + 0.019), z, side ? 0.095 : w + 0.075, 0.038, side ? w + 0.075 : 0.095);
    }
    box(stone, x + (side ? s * 0.025 : 0), y - h / 2 - 0.06, z + (side ? 0 : s * 0.025), side ? 0.18 : w + 0.16, 0.075, side ? w + 0.16 : 0.18);
  }
  pane(-1.7, 1.01, 1.255, 1.06, 1.02, '+z', servers);
  for (const x of [-2.08, -1.47, -0.43, 0.18]) pane(x, 2.35, 1.255, 0.41, 0.59, '+z');
  for (const z of [-1.03, 0.14]) pane(0.814, 2.35, z, 0.64, 0.59, '+x');
  for (const z of [-1.03, 0.21]) {
    pane(-2.414, 2.35, z, 0.65, 0.59, '-x');
    if (z > 0) pane(-2.414, 1.02, z, 0.86, 1.03, '-x', servers);
  }
  for (const x of [-1.74, -0.72, 0.26]) pane(x, 2.35, -1.93, 0.55, 0.59, '-z');

  // A glazed vestibule reaches the catalog entrance (0, +2.45), with the leaf
  // recessed behind its front jambs and the threshold on the footprint edge.
  box(render, 0, 1.245, 1.79, 1.35, 2.03, 1.20, { res: 0.8 });
  pane(0.694, 1.34, 1.80, 0.72, 1.31, '+x');
  box(dark, 0, 1.285, 2.392, 1.08, 1.94, 0.045);
  decal(window, 0, 1.30, 2.416, 0.96, 1.77, '+z');
  for (const x of [-0.57, 0.57]) box(cream, x, 1.29, 2.406, 0.085, 2.02, 0.086);
  box(cream, 0, 2.259, 2.406, 1.22, 0.085, 0.086);
  box(cream, 0, 0.44, 2.423, 1.05, 0.15, 0.035);
  box(steel, 0, 1.17, 2.438, 0.65, 0.035, 0.022);
  for (const x of [-0.28, 0.28]) box(steel, x, 1.17, 2.424, 0.025, 0.065, 0.035);
  box(stone, 0, 0.27, 2.23, 1.46, 0.08, 0.44);
  box(stone, 0, 0.326, 2.21, 1.29, 0.032, 0.48);
  box(brass, 0, 0.345, 2.405, 0.91, 0.006, 0.06);
  roundedBox(teal, 0, 2.335, 1.82, 1.76, 0.15, 1.26, 0.055, soft);
  box(brass, 0, 2.29, 2.429, 1.63, 0.045, 0.035);
  for (const x of [-0.58, 0.58]) box(steel, x, 2.19, 1.61, 0.04, 0.18, 0.48);
  box(dark, -0.68, 2.02, 2.374, 0.15, 0.24, 0.12);
  box(butter, -0.68, 2.02, 2.438, 0.112, 0.167, 0.014);
  label(signs, 'number', 0.674, 1.92, 2.402, 0.20, 0.157);
  label(signs, 'welcome', 0, 1.70, 2.418, 0.57, 0.25);
  box(teal, 0.664, 1.30, 2.39, 0.115, 0.19, 0.07);
  cylinder(brass, 0.664, 1.31, 2.431, 0.025, 0.014, { axis: 'z', seg: 8, res: 4 });
  cylinder(steel, 0.75, 2.24, 2.33, 0.019, 0.10, { seg: 6, res: 4 });
  const camera = roundedBox(cream, 0.75, 2.18, 2.33, 0.16, 0.11, 0.17, 0.025, soft);
  const lens = cylinder(dark, 0.75, 2.18, 2.423, 0.041, 0.016, { axis: 'z', seg: 8, res: 4 });
  for (const part of [camera, lens]) transform(part, { rotX: 22, about: [0.75, 2.18, 2.33] });

  // The original low cooling annex and two visible condenser fans.
  box(render, 1.56, 0.925, -0.47, 1.68, 1.33, 2.90, { res: 0.85 });
  roundedBox(dark, 1.56, 1.65, -0.47, 1.82, 0.16, 3.04, 0.04, soft);
  box(teal, 2.414, 0.47, -0.47, 0.035, 0.10, 2.70);
  for (const z of [-1.04, 0.23]) {
    cylinder(dark, 1.57, 1.77, z, 0.35, 0.08, { seg: 12, res: 4 });
    cylinder(mint, 1.57, 1.86, z, 0.30, 0.13, { seg: 12, res: 4 });
    cylinder(dark, 1.57, 1.929, z, 0.245, 0.012, { seg: 12, res: 4 });
    for (const angle of [0, 45, 90, 135]) {
      const p = box(steel, 1.57, 1.939, z, 0.47, 0.012, 0.025);
      transform(p, { rotY: angle, about: [1.57, 1.939, z] });
    }
    cylinder(steel, 1.57, 1.952, z, 0.06, 0.018, { seg: 8, res: 4 });
  }
  box(dark, 2.424, 0.99, -0.66, 0.04, 0.71, 1.55);
  for (let i = 0; i < 7; i++) box(steel, 2.454, 0.72 + i * 0.085, -0.66, 0.065, 0.036, 1.42);
  label(signs, 'cooling', 2.462, 1.40, 0.49, 0.62, 0.32, '+x');
  box(dark, 1.50, 1.07, -1.942, 1.04, 0.60, 0.065);
  for (let i = 0; i < 5; i++) box(steel, 1.50, 0.86 + i * 0.10, -1.983, 0.92, 0.042, 0.045);
  label(signs, 'cooling', 1.50, 1.46, -1.945, 0.66, 0.22, '-z');

  // Paired street equipment cabinets keep the original upright silhouettes.
  for (const [i, x] of [1.06, 1.97].entries()) {
    box(stone, x, 0.285, 1.67, 0.58, 0.11, 0.62);
    roundedBox(dark, x, 0.96, 1.67, 0.50, 1.29, 0.52, 0.035, soft);
    roundedBox(i ? brass : teal, x, 1.63, 1.67, 0.56, 0.13, 0.57, 0.035, soft);
    label(signs, 'cabinet', x, 1.03, 1.934, 0.36, 0.81);
    cylinder(i ? brass : mint, x, 1.81, 1.67, 0.033, 0.24, { seg: 8, res: 4 });
    box(steel, x + 0.18, 1.00, 1.946, 0.025, 0.20, 0.025);
  }

  // Rear maintenance entrance, wall-mounted AC, cable runs and rainwater pipe.
  box(cream, -0.70, 1.10, -1.947, 0.95, 1.70, 0.07);
  box(teal, -0.70, 1.11, -1.987, 0.81, 1.55, 0.03);
  label(signs, 'service', -0.70, 1.46, -2.005, 0.62, 0.31, '-z');
  box(steel, -0.40, 1.02, -2.016, 0.035, 0.20, 0.025);
  box(stone, -0.70, 0.27, -2.07, 1.10, 0.08, 0.36);
  box(dark, -1.78, 1.08, -1.934, 0.64, 0.68, 0.06);
  for (let i = 0; i < 7; i++) box(steel, -1.78, 0.84 + i * 0.08, -1.978, 0.56, 0.031, 0.045);
  for (const z of [-1.36, -0.80]) box(steel, -2.47, 0.90, z, 0.30, 0.055, 0.06);
  roundedBox(cream, -2.48, 1.255, -1.08, 0.24, 0.59, 0.81, 0.035, soft);
  cylinder(dark, -2.617, 1.26, -1.08, 0.225, 0.026, { axis: 'x', seg: 12, res: 4 });
  for (let i = -2; i <= 2; i++) box(steel, -2.637, 1.26 + i * 0.075, -1.08, 0.018, 0.018, 0.39);
  cylinder(steel, -2.38, 1.72, -1.48, 0.023, 0.87, { seg: 8, res: 4 });
  box(steel, -0.80, 3.01, -2.025, 3.28, 0.06, 0.075);
  cylinder(teal, -2.26, 1.63, -2.07, 0.042, 2.71, { seg: 8, res: 4 });
  for (const y of [0.70, 1.83, 2.72]) box(steel, -2.26, y, -2.06, 0.14, 0.045, 0.10);
  cylinder(teal, -2.26, 0.30, -2.13, 0.042, 0.16, { axis: 'z', seg: 8, res: 4 });

  // Quantum chandelier: five gold thermal plates grow wider toward the cap.
  const qx = -0.85, qz = -0.35;
  cylinder(dark, qx, 3.18, qz, 0.98, 0.16, { seg: 12, res: 4 });
  cylinder(teal, qx, 3.30, qz, 0.87, 0.10, { seg: 12, res: 4 });
  for (const x of [-0.69, 0.69]) for (const z of [-0.69, 0.69]) {
    box(steel, qx + x, 3.28, qz + z, 0.20, 0.12, 0.20);
    roundedBox(dark, qx + x, 4.43, qz + z, 0.14, 2.22, 0.14, 0.027, soft);
  }
  cylinder(steel, qx, 4.33, qz, 0.055, 2.10, { seg: 10, res: 4 });
  taper(blush, qx, 3.50, qz, 0.13, 0.085, 0.30, 10);
  for (let i = 0; i < 5; i++) {
    const y = 3.73 + i * 0.36, r = 0.23 + i * 0.12;
    cylinder(brass, qx, y, qz, r, 0.13, { seg: 16, bevel: 0.013, res: 4 });
    cylinder(teal, qx, y - 0.081, qz, r * 0.80, 0.033, { seg: 12, res: 4 });
  }
  cylinder(dark, qx, 5.49, qz, 0.98, 0.16, { seg: 12, res: 4 });
  taper(brass, qx, 5.64, qz, 0.59, 0.38, 0.22, 12);
  taper(mint, qx, row.h - 0.065, qz, 0.15, 0.026, 0.13, 10);
  label(signs, 'quantum', qx, 3.28, qz + 0.872, 0.29, 0.18);

  // Human-scale street furniture, resting on the paving.
  for (const x of [-2.17, -1.42]) {
    box(dark, x, 0.405, 1.88, 0.065, 0.35, 0.36);
    box(dark, x, 0.72, 1.705, 0.055, 0.62, 0.06);
  }
  for (const z of [1.77, 1.91, 2.05]) box(teal, -1.795, 0.60, z, 1.06, 0.065, 0.115);
  for (const y of [0.79, 0.94]) box(teal, -1.795, y, 1.71, 1.06, 0.11, 0.05);

  function plant(x, z, r, h) {
    taper(clay, x, 0.23 + h / 2, z, r * 0.78, r, h, 10);
    cylinder(clay, x, 0.23 + h - 0.015, z, r * 1.045, 0.045, { seg: 10, res: 4 });
    cylinder(soil, x, 0.23 + h + 0.009, z, r * 0.88, 0.014, { seg: 10, res: 4 });
    cylinder(leaf, x, 0.37 + h, z, 0.018, 0.29, { seg: 6, res: 4 });
    for (let i = 0; i < 5; i++) {
      const angle = i * 72, a = angle * Math.PI / 180;
      const p = taper(i % 2 ? leaf : leaf2, x + Math.sin(a) * r * 0.50, 0.43 + h + i % 2 * 0.07, z + Math.cos(a) * r * 0.50, r * 0.43, 0.01, 0.30, 6);
      transform(p, { rotZ: Math.sin(a) * 30, rotX: Math.cos(a) * 30, about: [x, 0.27 + h, z] });
    }
  }
  plant(-2.33, 1.30, 0.18, 0.30);
  plant(2.31, 2.10, 0.18, 0.33);
  roundedBox(mint, 2.28, 0.55, -2.08, 0.39, 0.64, 0.39, 0.04, soft);
  box(teal, 2.28, 0.90, -2.08, 0.43, 0.075, 0.43);
  label(signs, 'recycle', 2.28, 0.61, -2.283, 0.32, 0.165, '-z');
  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.45 } };
}
