import { readFileSync } from 'node:fs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

// Every build samples its own original, including COLOR_0: these originals have
// white material factors, with the actual body/cream/window colours on vertices.
export function originalColours(short) {
  const bytes = readFileSync(`${RUN}refine/orig-bld/${short}.glb`);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = 28 + length;
  const read = (index, width) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bytes.readFloatLE(binary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * 4) + k * 4)));
  };
  const groups = [];
  for (const primitive of json.meshes[0].primitives) {
    const p = read(primitive.attributes.POSITION, 3), c = read(primitive.attributes.COLOR_0, 4);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    p.forEach((position, i) => groups.push({ p: position, source: json.materials[primitive.material].name,
      c: c[i].slice(0, 3).map((v, k) => v * factor[k]) }));
  }
  const sample = (name, test) => {
    const found = groups.filter(({ p, source }) => test(p, source));
    const colours = new Map();
    for (const { c } of found) {
      const key = c.map(v => v.toFixed(5)).join(',');
      const value = colours.get(key) || { count: 0, c };
      value.count++; colours.set(key, value);
    }
    const value = [...colours.values()].sort((a, b) => b.count - a.count)[0];
    if (!value) throw Error(`Missing original ${name} colour for ${short}`);
    return value.c;
  };
  // Mirrors are body painted and have unique outermost x coordinates. Interior
  // side samples hit the many ivory separator vertices instead of the body.
  const body = sample('body paint at mirror', p => Math.abs(p[0]) > 0.73 && p[1] > 0.79 && p[1] < 0.90);
  const cream = sample('roof', p => p[1] > 1.42 && p[1] < 1.48 && Math.abs(p[0]) > 0.60 && p[2] > 0);
  const steel = sample('bumper', p => Math.abs(p[2]) > 2 && p[1] > 0.3 && p[1] < 0.5);
  const glass = sample('window', p => p[1] > 1.1 && p[1] < 1.4 && p[2] < -1.7 && Math.abs(p[0]) < 0.56);
  const tyre = sample('tyre', p => p[1] < 0.03);
  const detail = 'OpaqueWindowsAndDetails';
  const red = sample('red beacon', (p, m) => m === detail && p[0] > 0.08 && p[0] < 0.35 && p[1] > 1.70 && p[1] < 1.86 && p[2] < -1);
  const blue = sample('blue beacon', (p, m) => m === detail && p[0] < -0.08 && p[0] > -0.35 && p[1] > 1.70 && p[1] < 1.86 && p[2] < -1);
  const beaconCore = sample('beacon centre', (p, m) => m === detail && Math.abs(p[0]) < 0.07 && p[1] > 1.70 && p[1] < 1.83);
  const headlight = sample('headlamp', (p, m) => m === detail && p[2] < -2 && p[1] > 0.54 && p[1] < 0.64);
  const taillight = sample('rear lamp', (p, m) => m === detail && p[2] > 2 && p[1] > 0.54 && p[1] < 0.64);
  const handle = sample('ivory door handle', p => Math.abs(p[0]) > 0.57 && Math.abs(p[0]) < 0.59 && p[1] > 0.63 && p[1] < 0.67 && p[2] < -1);
  const chassis = sample('chassis', p => Math.abs(p[0]) < 0.47 && p[1] > 0.28 && p[1] < 0.41 && Math.abs(p[2]) > 1.6);
  return { body, cream, steel, glass, tyre, red, blue, beaconCore, headlight, taillight, handle, chassis };
}

const svg = content => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff"/>${content}</svg>`;
const text = (x, y, value, size = 24, color = hex(PALETTE.charcoal)) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${color}">${value}</text>`;

export const TILES = {
  badge: [0, 0, 256, 96], safety: [256, 0, 256, 96],
  gear: [0, 96, 128, 64], hose: [128, 96, 128, 64],
  ladder: [256, 96, 128, 64], aerial: [384, 96, 128, 64],
  shutter: [0, 160, 256, 256], grille: [256, 160, 256, 96],
  plate: [256, 256, 256, 64], dial: [256, 320, 128, 96],
  step: [384, 320, 128, 96], bolt: [0, 416, 64, 64],
  control: [64, 416, 192, 96], warning: [256, 416, 256, 96],
};

async function sharedTextures() {
  let atlas = `<rect x="0" y="0" width="512" height="96" fill="${hex(PALETTE.ivory)}"/>`;
  atlas += `<path d="M28 22h32v34H28zM18 34h52v12H18z" fill="${hex(PALETTE.clay)}"/>`;
  atlas += text(153, 43, '119', 44, hex(PALETTE.clay)) + text(151, 78, '소방', 27);
  atlas += text(384, 39, '안전 제일', 30) + text(384, 72, '출동 중 · 양보해요', 17);
  for (const [x, label] of [[0, '장비함'], [128, '호스'], [256, '사다리'], [384, '고가굴절']]) {
    atlas += `<rect x="${x + 5}" y="102" width="118" height="49" rx="8" fill="${hex(PALETTE.ivory)}" stroke="${hex(PALETTE.sand)}" stroke-width="2"/>`;
    atlas += text(x + 64, 135, label, label.length > 3 ? 20 : 25);
  }
  atlas += '<rect x="0" y="160" width="256" height="256" fill="#fff"/>';
  for (let y = 170; y < 413; y += 12) atlas += `<path d="M5 ${y}h246" stroke="#ededed" stroke-width="2"/>`;
  for (let y = 175; y < 250; y += 14) atlas += `<rect x="266" y="${y}" width="236" height="7" rx="3" fill="${hex(PALETTE.charcoal)}"/>`;
  atlas += `<rect x="260" y="261" width="248" height="54" rx="9" fill="${hex(PALETTE.ivory)}" stroke="${hex(PALETTE.navy)}" stroke-width="3"/>`;
  atlas += text(384, 298, '119 가 0144', 29);
  atlas += `<circle cx="320" cy="368" r="40" fill="${hex(PALETTE.steel)}"/><circle cx="320" cy="368" r="33" fill="${hex(PALETTE.ivory)}"/>`;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.82 + i * 0.17);
    atlas += `<path d="M${320 + 27 * Math.cos(a)} ${368 + 27 * Math.sin(a)}l${-5 * Math.cos(a)} ${-5 * Math.sin(a)}" stroke="${hex(PALETTE.charcoal)}" stroke-width="2"/>`;
  }
  atlas += `<path d="M320 368l14 -17" stroke="${hex(PALETTE.clay)}" stroke-width="3"/>`;
  for (let y = 327; y < 412; y += 15) for (let x = 392; x < 508; x += 20) atlas += `<path d="M${x} ${y}l7 -4 5 3 -7 4z" fill="${hex(PALETTE.warmGrey)}"/>`;
  atlas += `<circle cx="32" cy="448" r="18" fill="${hex(PALETTE.steel)}"/><path d="M21 448h22" stroke="${hex(PALETTE.charcoal)}" stroke-width="3"/>`;
  atlas += `<rect x="68" y="420" width="184" height="88" rx="8" fill="${hex(PALETTE.navy)}"/>`;
  atlas += text(160, 443, '작동 · 정지', 18, hex(PALETTE.ivory));
  atlas += `<circle cx="108" cy="473" r="11" fill="${hex(PALETTE.sage)}"/><circle cx="155" cy="473" r="11" fill="${hex(PALETTE.clay)}"/><circle cx="207" cy="473" r="11" fill="${hex(PALETTE.butter)}"/>`;
  atlas += `<rect x="260" y="421" width="248" height="86" rx="9" fill="${hex(PALETTE.butter)}"/>` + text(384, 459, '접근 주의', 29) + text(384, 488, '안전거리 지켜요', 19);
  return [
    await paintTexture(PALETTE.white, { size: 128, seed: 144, chips: 1 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 145 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 146, chips: 1 }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M6 128L66 0h18L24 128zM55 128L115 0h7L62 128z" fill="#f2f5f5"/><path d="M0 119h128" stroke="#e5eeee" stroke-width="5"/></svg>', 128, 128),
    await drawing(svg(atlas), 512, 512),
  ];
}

export async function materialsFor(short) {
  const c = originalColours(short), textures = await sharedTextures();
  const materials = [], M = {};
  const add = (key, name, color, texture) => {
    M[key] = materials.length;
    materials.push({ name, color: [...color.map((v, k) => texture < 3 ? v / linear(PALETTE.white[k] / 255) : v), 1], ...(texture !== undefined ? { texture } : {}) });
  };
  add('body', 'Original body paint', c.body, 0);
  add('cream', 'Original cream roof and trim', c.cream, 0);
  add('steel', 'Original ladder and frame steel', c.steel, 1);
  add('rubber', 'Original tyre rubber', c.tyre, 2);
  add('glass', 'Original opaque blue windows', c.glass, 3);
  add('red', 'Original red beacon', c.red, 0);
  add('blue', 'Original blue beacon', c.blue, 0);
  add('headlight', 'Original warm headlamp', c.headlight, 3);
  add('beaconCore', 'Original ivory beacon centre', c.beaconCore, 3);
  add('taillight', 'Original red rear lamps', c.taillight, 0);
  add('handle', 'Original ivory cab handles', c.handle, 0);
  add('chassis', 'Original chassis', c.chassis, 1);
  add('dark', 'Rubber seals and controls', PALETTE.charcoal.map(v => linear(v / 255)));
  add('ink', 'Labels and equipment markings', [1, 1, 1], 4);
  add('shutter', 'Body-coloured roll shutter seams', c.body, 4);
  add('bolt', 'Metal fasteners', c.steel.map(v => Math.min(1, v * 1.3)), 1);
  return { M, materials, textures, original: c };
}
