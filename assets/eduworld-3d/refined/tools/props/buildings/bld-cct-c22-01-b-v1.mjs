// Expanded neighbourhood agricultural-supply shop. Retains the original
// two-storey box, flat parapet, raised roof room and wraparound street canopy.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const hx = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${hx(c)}"/>`;
const txt = (x, y, s, size, c = P.charcoal, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${hx(c)}" ${extra}>${s}</text>`;

function artwork() {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  // A clean, readable shop fascia: seedling emblem, Korean name and the stock line.
  svg += rect(0, 0, 512, 112, P.teal, 8) + rect(7, 7, 498, 98, P.teal, 6);
  svg += `<rect x="7" y="7" width="498" height="98" rx="6" fill="none" stroke="${hx(P.ivory)}" stroke-width="3"/>`;
  svg += `<path d="M58 83V37M58 57C27 55 25 31 31 27C49 26 63 43 58 57M58 48C59 22 82 18 87 23C89 38 75 53 58 48" fill="${hx(P.sage)}" stroke="${hx(P.ivory)}" stroke-width="3"/>`;
  svg += txt(302, 57, '농자재 판매점', 45, P.ivory, 'font-weight="bold"');
  svg += txt(302, 88, '씨앗 · 모종 · 비료 · 농기구', 19, P.butter);

  const products = [
    { x: 0, title: '씨앗 · 모종', body: `<rect x="12" y="41" width="104" height="6" fill="${hx(P.sand)}"/><rect x="12" y="92" width="104" height="6" fill="${hx(P.sand)}"/>` +
      Array.from({ length: 5 }, (_, i) => `<rect x="${17 + i * 19}" y="53" width="15" height="34" rx="2" fill="${hx([P.butter, P.peach, P.mint, P.sky, P.sage][i])}"/><path d="M${24 + i * 19} 78v-13m0 5q-7-7-8-2q2 6 8 5m0-5q6-8 9-3q-1 6-9 8" fill="none" stroke="${hx(P.teal)}" stroke-width="2"/>`).join('') },
    { x: 128, title: '원예 도구', body: `<rect x="10" y="45" width="108" height="55" fill="${hx(P.cream)}"/><path d="M24 52v37m27-35v34m28-40v41m26-36v35" stroke="${hx(WOODS.oak.base)}" stroke-width="5"/>` +
      `<path d="M17 52h14l-4 13h-7zm23 0h20l-5 8H44zm23-4h18l-8 12h-5zm28 7h20l-4 9h-12z" fill="${hx(P.steel)}"/>` +
      `<path d="M16 101h100" stroke="${hx(P.sand)}" stroke-width="6"/>` },
    { x: 256, title: '봄 모종', body: `<rect x="9" y="48" width="110" height="51" rx="3" fill="${hx(P.cream)}"/><path d="M18 88h91" stroke="${hx(P.sand)}" stroke-width="5"/>` +
      Array.from({ length: 4 }, (_, i) => `<path d="M${28 + i * 25} 84v-23m0 12q-15-8-14-15q12-2 14 15m0-7q12-13 18-8q-2 11-18 14" fill="${hx(i % 2 ? P.sage : P.teal)}"/><path d="M${18 + i * 25} 83h19l-2 13h-15z" fill="${hx(P.clay)}"/>`).join('') },
    { x: 384, title: '텃밭 흙 · 비료', body: `<rect x="12" y="48" width="104" height="52" fill="${hx(P.cream)}"/>` +
      [0, 1, 2].map((i) => `<path d="M${20 + i * 34} 94l4-31q12-8 23 0l4 31z" fill="${hx([P.sand, P.sage, P.butter][i])}" stroke="${hx(P.warmGrey)}" stroke-width="2"/><path d="M${27 + i * 34} 77h18m-17 6h16" stroke="${hx(P.teal)}" stroke-width="3"/>`).join('') },
  ];
  for (const p of products) {
    svg += `<g transform="translate(${p.x} 112)">`;
    svg += rect(0, 0, 128, 128, P.sky, 3) + rect(7, 7, 114, 112, P.cream, 2);
    svg += `<rect x="7" y="7" width="114" height="23" fill="${hx(P.ivory)}"/>` + txt(64, 24, p.title, 13, P.teal, 'font-weight="bold"');
    svg += p.body + `<path d="M13 39L86 116M49 37l69 75" stroke="${hx(P.white)}" stroke-width="5" opacity=".22"/>`;
    svg += '</g>';
  }
  // Small door and display labels fill the lower atlas row.
  svg += rect(0, 256, 128, 64, P.ivory, 5) + txt(64, 284, '영업중', 22, P.teal, 'font-weight="bold"') + txt(64, 307, '어서 오세요', 12, P.charcoal);
  svg += rect(128, 256, 96, 64, P.navy, 4) + txt(176, 298, '22-7', 27, P.ivory, 'font-weight="bold"');
  svg += rect(224, 256, 128, 64, P.sage, 4) + txt(288, 284, '농업용품', 19, P.charcoal) + txt(288, 307, '상담 환영', 12, P.charcoal);
  svg += rect(352, 256, 160, 128, P.ivory, 4) + rect(358, 262, 148, 116, P.cream, 3);
  svg += txt(432, 287, '오늘의 농사', 16, P.teal, 'font-weight="bold"') + txt(432, 312, '좋은 흙 · 튼튼한 모종', 11, P.charcoal);
  svg += `<path d="M432 359v-32m0 18q-19-10-18-18q14-3 18 18m0-8q15-17 21-10q-3 15-21 18" fill="${hx(P.sage)}"/>`;
  svg += rect(0, 336, 160, 112, P.cream, 4) + txt(80, 367, '씨앗부터 수확까지', 15, P.teal, 'font-weight="bold"') + txt(80, 394, '동네 농자재 가게', 12, P.charcoal);
  svg += `<path d="M80 428v-22m0 12q-14-10-13-16q11-2 13 16m0-8q13-13 18-7q-2 12-18 15" fill="${hx(P.sage)}"/>`;
  svg += rect(160, 320, 128, 128, P.steel, 4) + `<circle cx="224" cy="384" r="53" fill="${hx(P.warmGrey)}" stroke="${hx(P.ivory)}" stroke-width="4"/>`;
  svg += `<circle cx="224" cy="384" r="44" fill="none" stroke="${hx(P.steel)}" stroke-width="3"/>`;
  for (let i = 0; i < 5; i++) svg += `<ellipse cx="224" cy="368" rx="9" ry="19" transform="rotate(${i * 72} 224 384)" fill="${hx(P.charcoal)}"/>`;
  svg += `<circle cx="224" cy="384" r="8" fill="${hx(P.steel)}"/>`;
  svg += rect(288, 384, 96, 64, P.sage, 4) + txt(336, 411, '퇴비', 20, P.charcoal, 'font-weight="bold"') + txt(336, 434, '모아 두기', 11, P.charcoal);
  svg += rect(384, 384, 128, 64, P.sky, 4) + txt(448, 411, '분리수거', 18, P.navy, 'font-weight="bold"') + txt(448, 434, '재활용품', 11, P.charcoal);
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

function atlasDecal(material, regions, key, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = regions[key];
  p.uvs = p.uvs.map((q, i) => (i % 2 ? v + q * rh : u + q * rw) / 512);
  return p;
}

function flatFace(material, points) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  const faces = [points, [...points].reverse()];
  for (const face of faces) {
    const a = face[1].map((v, i) => v - face[0][i]), b = face[2].map((v, i) => v - face[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = Math.hypot(...n);
    const base = part.positions.length / 3;
    for (const v of face) { part.positions.push(...v); part.normals.push(...n.map((q) => q / len)); part.uvs.push(v[0] / 1.3, v[1] / 1.3); }
    for (let i = 1; i < face.length - 1; i++) part.indices.push(base, base + i, base + i + 1);
  }
  part.box = { min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  allParts().push(part);
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row;
  const regions = {
    sign: [0, 0, 512, 112], seeds: [0, 112, 128, 128], tools: [128, 112, 128, 128],
    plants: [256, 112, 128, 128], sacks: [384, 112, 128, 128], open: [0, 256, 128, 64],
    number: [128, 256, 96, 64], small: [224, 256, 128, 64], notice: [352, 256, 160, 128], fan: [160, 320, 128, 128],
    compost: [288, 384, 96, 64], recycle: [384, 384, 128, 64],
  };
  const materials = [], textures = [], M = {};
  const color = (name, c) => { M[name] = materials.length; materials.push({ name, color: [...c.map((v) => v / 255), 1] }); };
  const texture = (name, tex) => { M[name] = materials.length; materials.push({ name, texture: textures.length }); textures.push(tex); };
  texture('Warm limewashed shopfront', await plasterTexture(P.cream, { seed: 221, size: 256 }));
  texture('Muted brick street plinth', await brickTexture(P.clay, { rows: 8, mortar: P.sand, seed: 223, size: 256 }));
  texture('Blue-grey roof slate', await roofTexture(P.navy, { rows: 8, seed: 224, size: 256 }));
  texture('Soft concrete paving', await concreteTexture(P.warmGrey, { joint: 0.4, seed: 225, size: 128 }));
  texture('Opaque reflected glass', await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 226, size: 128 }));
  texture('Korean sign and illustrated stock', await artwork());
  M.wall = M['Warm limewashed shopfront'];
  M.brick = M['Muted brick street plinth'];
  M.roof = M['Blue-grey roof slate'];
  M.concrete = M['Soft concrete paving'];
  M.glass = M['Opaque reflected glass'];
  M.atlas = M['Korean sign and illustrated stock'];
  for (const [name, c] of Object.entries({ ivory: P.ivory, teal: P.teal, mint: P.mint, sage: P.sage, butter: P.butter,
    clay: P.clay, peach: P.peach, navy: P.navy, charcoal: P.charcoal, steel: P.steel, grey: P.warmGrey,
    sand: P.sand, brass: P.brass, wood: WOODS.oak.base, soil: WOODS.walnut.base, cream: P.cream })) color(name, c);

  const B = (m, x, y, z, a, b, c, opt) => box(M[m], x, y, z, a, b, c, opt);
  const R = (m, x, y, z, a, b, c, r = 0.025) => roundedBox(M[m], x, y, z, a, b, c, r, { seg: 1, res: 5 });
  const C = (m, x, y, z, r, len, opt = {}) => cylinder(M[m], x, y, z, r, len, { seg: 8, res: 0.12, ...opt });
  const A = (key, x, y, z, a, b, facing = '+z') => atlasDecal(M.atlas, regions, key, x, y, z, a, b, facing);
  const ex = entrance.x, ez = entrance.z;
  const bodyW = W - 0.38, halfW = bodyW / 2, front = ez, back = -D / 2 + 0.18;
  const bodyD = front - back, cz = (front + back) / 2;
  const roofY = 4.39, parapetTop = 4.62;

  // Full-footprint footing and the original tall, two-storey rectangular mass.
  B('concrete', 0, 0.07, 0, W, 0.14, D, { uv: 0.8 });
  B('wall', 0, 2.31, cz, bodyW, 4.08, bodyD, { uv: 1.5, res: 0.82 });
  B('brick', 0, 0.39, front + 0.018, bodyW, 0.47, 0.055, { uv: 1.4 });
  B('brick', 0, 0.39, back - 0.018, bodyW, 0.47, 0.055, { uv: 1.4 });
  for (const sx of [-1, 1]) B('brick', sx * (halfW + 0.018), 0.39, cz, 0.055, 0.47, bodyD, { uv: 1.4 });
  B('ivory', 0, 4.36, cz, bodyW + 0.06, 0.10, bodyD + 0.06);
  B('roof', 0, roofY, cz, bodyW - 0.20, 0.10, bodyD - 0.20, { uv: 1.1 });
  // Low parapet, the flat roof and its pale coping retain the silhouette.
  for (const z of [front - 0.035, back + 0.035]) {
    B('wall', 0, 4.50, z, bodyW, 0.23, 0.14);
    B('ivory', 0, 4.625, z, bodyW + 0.06, 0.035, 0.17);
  }
  for (const sx of [-1, 1]) {
    B('wall', sx * (halfW - 0.035), 4.50, cz, 0.14, 0.23, bodyD - 0.05);
    B('ivory', sx * (halfW - 0.035), 4.625, cz, 0.17, 0.035, bodyD - 0.02);
  }

  // Brick coursing and framed windows: two busy shop displays below three upper rooms.
  function frontWindow(x, y, w, h, stock = null) {
    const z = front + 0.038;
    B('teal', x, y, z, w + 0.14, h + 0.14, 0.075);
    if (stock) A(stock, x, y, z + 0.048, w, h);
    else {
      const p = decal(M.glass, x, y, z + 0.050, w, h, '+z');
      void p;
    }
    for (const s of [-1, 1]) {
      B('ivory', x + s * (w / 2 + 0.035), y, z + 0.063, 0.065, h + 0.13, 0.07);
      B('ivory', x, y + s * (h / 2 + 0.035), z + 0.063, w + 0.12, 0.065, 0.07);
    }
    B('ivory', x, y, z + 0.075, 0.04, h, 0.035);
    B('ivory', x, y + h * 0.15, z + 0.075, w, 0.035, 0.035);
    B('sand', x, y - h / 2 - 0.075, z + 0.12, w + 0.24, 0.09, 0.20);
    B('teal', x, y + h / 2 + 0.095, z + 0.055, w + 0.20, 0.10, 0.15);
  }
  frontWindow(-1.98, 1.39, 1.46, 1.13, 'seeds');
  frontWindow(1.67, 1.39, 1.34, 1.13, 'tools');
  for (const x of [-2.0, 0, 2.0]) frontWindow(x, 3.77, 1.20, 0.79);

  // Door exactly at the catalog entrance, with a glazed upper panel and brass push handle.
  const doorZ = ez + 0.055, doorW = 0.94;
  B('ivory', ex, 1.10, doorZ - 0.025, doorW + 0.18, 2.16, 0.12);
  B('teal', ex, 1.09, doorZ + 0.045, doorW, 2.04, 0.045);
  const doorGlass = decal(M.glass, ex, 1.37, doorZ + 0.073, 0.70, 1.25, '+z');
  void doorGlass;
  for (const s of [-1, 1]) B('mint', ex + s * 0.36, 1.37, doorZ + 0.095, 0.035, 1.34, 0.035);
  B('mint', ex, 1.99, doorZ + 0.095, 0.72, 0.035, 0.035);
  B('teal', ex, 0.45, doorZ + 0.074, 0.78, 0.43, 0.025);
  B('brass', ex + 0.30, 1.12, doorZ + 0.11, 0.035, 0.31, 0.04);
  B('brass', ex + 0.25, 1.12, doorZ + 0.135, 0.16, 0.03, 0.025);
  A('open', ex - 0.02, 1.78, doorZ + 0.099, 0.46, 0.23);
  A('number', ex, 2.11, doorZ + 0.105, 0.34, 0.20);
  B('concrete', ex, 0.095, ez + 0.12, 1.22, 0.19, 0.38, { uv: 0.5 });
  B('sand', ex, 0.18, D / 2 - 0.26, 1.32, 0.12, 0.28);
  B('concrete', ex, 0.045, D / 2 - 0.11, 1.42, 0.09, 0.22, { uv: 0.5 });
  // Warm wall lantern and a small meter beside the jamb.
  B('navy', ex + 0.65, 2.03, front + 0.07, 0.19, 0.27, 0.14);
  R('butter', ex + 0.65, 2.02, front + 0.155, 0.13, 0.17, 0.045, 0.018);
  B('grey', ex - 0.66, 1.23, front + 0.065, 0.19, 0.36, 0.10);
  C('ivory', ex - 0.66, 1.30, front + 0.122, 0.052, 0.018, { axis: 'z' });

  // Wide coral-and-cream striped canopy across the shop, continuing down each side.
  const awningZ = D / 2 - 0.22, awningY = 2.53, awningW = W - 0.36;
  B('clay', 0, awningY, awningZ - 0.02, awningW, 0.09, 0.40);
  const stripes = 14, stripeW = awningW / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = -awningW / 2 + (i + 0.5) * stripeW;
    B(i % 2 ? 'ivory' : 'clay', x, awningY + 0.052, awningZ - 0.02, stripeW, 0.012, 0.39);
    B(i % 2 ? 'ivory' : 'clay', x, 2.425, D / 2 - 0.078, stripeW, 0.15, 0.035);
  }
  for (const sx of [-1, 1]) {
    const sideX = sx * (W / 2 - 0.105);
    B('clay', sideX, awningY, 1.38, 0.19, 0.09, 1.88);
    for (let i = 0; i < 7; i++) {
      const z = 0.55 + i * 0.27;
      B(i % 2 ? 'ivory' : 'clay', sideX, awningY + 0.052, z, 0.18, 0.012, 0.27);
    }
    B('clay', sideX, 2.425, 2.29, 0.035, 0.15, 0.09);
    for (const z of [0.72, 1.62]) B('teal', sideX, 1.30, z, 0.055, 2.60, 0.055);
  }
  for (const x of [-2.78, 2.78]) {
    B('teal', x, 1.29, D / 2 - 0.055, 0.065, 2.58, 0.065);
    B('teal', x, 2.51, D / 2 - 0.16, 0.06, 0.06, 0.27);
  }
  // The sign is mounted above the canopy, replacing the original blank cross panel.
  for (const x of [-1.37, 1.37]) B('teal', x, 3.05, front + 0.06, 0.065, 0.38, 0.12);
  R('ivory', 0, 3.15, front + 0.13, 2.92, 0.67, 0.13, 0.03);
  A('sign', 0, 3.15, front + 0.202, 2.80, 0.61);
  for (const x of [-1.39, 1.39]) C('steel', x, 3.14, front + 0.07, 0.025, 0.03, { axis: 'z' });

  // Outside display: seedling crate, fertiliser sacks and a light A-frame notice.
  B('wood', -2.27, 0.13, 2.38, 0.92, 0.14, 0.36);
  for (const x of [-2.68, -1.86]) B('wood', x, 0.38, 2.38, 0.07, 0.48, 0.36);
  for (const y of [0.25, 0.42, 0.56]) B('wood', -2.27, y, 2.56, 0.92, 0.07, 0.035);
  B('soil', -2.27, 0.52, 2.38, 0.75, 0.045, 0.26);
  for (let i = 0; i < 4; i++) {
    const x = -2.54 + i * 0.18;
    C('clay', x, 0.64, 2.38, 0.075, 0.14);
    C('soil', x, 0.713, 2.38, 0.06, 0.012);
    B('teal', x, 0.82, 2.38, 0.018, 0.22, 0.018);
    B(i % 2 ? 'sage' : 'mint', x - 0.045, 0.89, 2.38, 0.14, 0.045, 0.09);
    B('sage', x + 0.045, 0.94, 2.38, 0.14, 0.045, 0.09);
  }
  for (let i = 0; i < 3; i++) {
    const x = 2.12 + (i % 2) * 0.09, y = 0.20 + Math.floor(i / 2) * 0.22;
    R(i % 2 ? 'sage' : 'sand', x, y, 2.37, 0.75, 0.20, 0.30, 0.035);
    B('ivory', x, y + 0.05, 2.527, 0.53, 0.018, 0.015);
    A('sacks', x, y, 2.536, 0.38, 0.15);
  }
  // A-frame sign with planted feet and an illustrated seed-and-soil offer.
  for (const x of [0.61, 1.07]) B('wood', x, 0.39, 2.48, 0.045, 0.76, 0.045);
  B('wood', 0.84, 0.76, 2.48, 0.50, 0.055, 0.055);
  B('teal', 0.84, 0.75, 2.515, 0.40, 0.52, 0.035);
  A('small', 0.84, 0.75, 2.536, 0.36, 0.18);
  for (const x of [2.62, -2.90]) {
    C('clay', x, 0.17, 2.48, 0.15, 0.30);
    C('soil', x, 0.325, 2.48, 0.13, 0.02);
    for (let i = 0; i < 3; i++) {
      B('teal', x, 0.48 + i * 0.08, 2.48, 0.018, 0.30, 0.018);
      B(i % 2 ? 'mint' : 'sage', x + (i - 1) * 0.05, 0.54 + i * 0.08, 2.48, 0.16, 0.05, 0.12);
    }
  }

  // Side glazing, a supported condenser, conduit, and long downpipes with brackets.
  function sideWindow(sx, z, y = 1.40) {
    const x = sx * (halfW + 0.035), face = sx > 0 ? '+x' : '-x', w = 0.93, h = 1.03;
    B('teal', sx * (halfW + 0.013), y, z, 0.075, h + 0.13, w + 0.13);
    const pane = decal(M.glass, x, y, z, w, h, face); void pane;
    for (const k of [-1, 1]) {
      B('ivory', sx * (halfW + 0.067), y, z + k * (w / 2 + 0.025), 0.06, h + 0.13, 0.06);
      B('ivory', sx * (halfW + 0.067), y + k * (h / 2 + 0.025), z, 0.06, 0.06, w + 0.13);
    }
    B('ivory', sx * (halfW + 0.078), y, z, 0.035, h, 0.035);
    B('sand', sx * (halfW + 0.095), y - h / 2 - 0.07, z, 0.15, 0.08, w + 0.22);
  }
  sideWindow(1, 0.96); sideWindow(1, -1.62); sideWindow(-1, -0.68);
  // Air-conditioning condenser sits on steel brackets between the right-side windows.
  B('steel', 2.96, 0.91, -0.30, 0.18, 0.05, 0.68);
  B('steel', 2.96, 0.75, -0.55, 0.05, 0.30, 0.05);
  B('steel', 2.96, 0.75, -0.05, 0.05, 0.30, 0.05);
  R('ivory', 2.99, 1.35, -0.30, 0.22, 0.67, 0.77, 0.025);
  A('fan', 3.111, 1.35, -0.30, 0.48, 0.48, '+x');
  for (let i = 0; i < 4; i++) B('steel', 3.09, 1.12 + i * 0.13, -0.30, 0.018, 0.018, 0.55);
  B('ivory', 2.955, 1.89, -0.72, 0.06, 1.15, 0.06);
  B('ivory', 2.97, 1.34, -0.78, 0.07, 0.06, 0.20);
  for (const sx of [-1, 1]) {
    const x = sx * (halfW + 0.035);
    C('steel', x, 2.38, back + 0.10, 0.035, 4.45);
    for (const y of [0.55, 1.55, 2.63, 4.36]) B('grey', sx * (halfW + 0.005), y, back + 0.10, 0.10, 0.045, 0.12);
    C('steel', x, 0.12, back + 0.02, 0.035, 0.20, { axis: 'z' });
  }
  // Short gutters along the front and rear parapets meet the corner drainpipes.
  B('steel', 0, 4.45, front + 0.11, bodyW - 0.10, 0.055, 0.065);
  B('steel', 0, 4.45, back - 0.10, bodyW - 0.10, 0.055, 0.065);

  // Rear service door and a little tool rail give the otherwise plain back a lived-in face.
  const serviceX = 1.77, rearZ = back - 0.04;
  B('ivory', serviceX, 1.08, rearZ, 0.96, 2.12, 0.10);
  B('teal', serviceX, 1.08, rearZ - 0.06, 0.81, 1.97, 0.035);
  B('mint', serviceX, 1.38, rearZ - 0.085, 0.56, 1.14, 0.025);
  B('brass', serviceX + 0.28, 1.08, rearZ - 0.11, 0.03, 0.28, 0.025);
  B('concrete', serviceX, 0.07, back - 0.07, 1.08, 0.14, 0.22);
  for (let i = 0; i < 3; i++) B('steel', -1.55 + i * 0.32, 1.15, rearZ - 0.04, 0.045, 1.12, 0.045);
  for (const x of [-1.72, -1.39]) B('wood', x, 1.35, rearZ - 0.08, 0.035, 0.08, 0.12);
  A('small', -0.72, 2.12, rearZ - 0.045, 0.94, 0.34, '-z');
  for (const [x, m, label] of [[0.27, 'sage', 'compost'], [0.74, 'teal', 'recycle']]) {
    R(m, x, 0.37, back - 0.09, 0.38, 0.46, 0.18, 0.025);
    B('ivory', x, 0.62, back - 0.09, 0.42, 0.06, 0.18);
    B('charcoal', x, 0.652, back - 0.09, 0.15, 0.025, 0.08);
    A(label, x, 0.37, back - 0.186, 0.32, 0.18, '-z');
  }

  // The original centred rooftop stair head with a low slate gable and small louvred vent.
  const shedZ = cz - 0.04, shedW = 2.20, shedD = 1.46, shedFront = shedZ + shedD / 2, eave = 5.02, ridge = H - 0.06;
  B('wall', 0, 4.83, shedZ, shedW, 0.78, shedD, { uv: 1.0 });
  B('ivory', 0, 5.225, shedZ, shedW + 0.08, 0.06, shedD + 0.08);
  // A small upper service window and slatted vents are fixed to the rooftop room.
  B('teal', 0, 4.82, shedFront + 0.035, 0.68, 0.36, 0.07);
  B('sky', 0, 4.82, shedFront + 0.078, 0.52, 0.23, 0.025);
  for (let i = 0; i < 3; i++) B('ivory', 0, 4.76 + i * 0.06, shedFront + 0.098, 0.54, 0.018, 0.025);
  const zF = shedZ + shedD / 2, zB = shedZ - shedD / 2;
  for (const x of [-shedW / 2, shedW / 2]) {
    flatFace(M.roof, [[x, eave, zF], [x, eave, zB], [x, ridge, shedZ]]);
  }
  flatFace(M.roof, [[-shedW / 2, eave, zF], [shedW / 2, eave, zF], [shedW / 2, ridge, shedZ], [-shedW / 2, ridge, shedZ]]);
  flatFace(M.roof, [[shedW / 2, eave, zB], [-shedW / 2, eave, zB], [-shedW / 2, ridge, shedZ], [shedW / 2, ridge, shedZ]]);
  B('navy', 0, eave + 0.005, zF + 0.015, shedW + 0.12, 0.075, 0.08);
  B('navy', 0, eave + 0.005, zB - 0.015, shedW + 0.12, 0.075, 0.08);
  B('navy', 0, H - 0.025, shedZ, shedW + 0.13, 0.05, 0.09);

  // A legible blue rooftop cistern and a short hooded exhaust anchor the flat roof.
  const tankX = 2.14, tankZ = 1.04;
  for (const x of [tankX - 0.22, tankX + 0.22]) for (const z of [tankZ - 0.18, tankZ + 0.18])
    B('steel', x, 4.60, z, 0.04, 0.32, 0.04);
  R('sky', tankX, 4.99, tankZ, 0.62, 0.48, 0.54, 0.045);
  B('teal', tankX, 4.87, tankZ, 0.57, 0.028, 0.50);
  B('teal', tankX, 5.10, tankZ, 0.57, 0.028, 0.50);
  B('ivory', tankX, 5.245, tankZ, 0.64, 0.05, 0.56);
  C('steel', -2.02, 4.75, 1.04, 0.065, 0.42);
  B('steel', -2.02, 4.98, 1.04, 0.24, 0.05, 0.22);
  for (let i = 0; i < 3; i++) B('navy', -2.02, 4.71 + i * 0.07, 1.108, 0.13, 0.018, 0.02);
  B('steel', -2.02, 4.48, 1.04, 0.30, 0.07, 0.30);

  return { materials, textures, bake: { rays: 48, far: 1.0, strength: 0.43 } };
}
