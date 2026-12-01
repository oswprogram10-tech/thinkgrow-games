import { PALETTE, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { colourKey } from './_bundle-prp148-source.mjs';

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const originalHex = c => hex(c.map(v => srgb(v) * 255));
export const TILES = {
  delivery: [0, 0, 256, 80], dump: [256, 0, 256, 80],
  safety: [0, 80, 256, 64], plate1: [256, 80, 256, 64],
  grille: [0, 144, 256, 80], step: [256, 144, 128, 80], bolt: [384, 144, 64, 64],
  floorbolt: [448, 144, 64, 64],
  hub: [0, 224, 192, 192], caution: [192, 224, 192, 80],
  plate2: [192, 304, 256, 56], plate3: [192, 360, 256, 56],
  tie: [0, 416, 96, 64], latch: [96, 416, 96, 64],
  weight: [192, 416, 160, 64], chevron: [352, 416, 160, 64],
};

function text(x, y, value, size = 26, fill = hex(PALETTE.charcoal)) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
}

async function atlas(c) {
  const ivory = originalHex(c.ivory), steel = originalHex(c.steel), dark = originalHex(c.chassis);
  let art = `<rect width="512" height="512" fill="${ivory}"/>`;
  for (const x of [0, 256]) art += `<rect x="${x + 4}" y="4" width="248" height="72" rx="14" fill="${hex(PALETTE.ivory)}" stroke="${hex(PALETTE.sand)}" stroke-width="3"/>`;
  art += `<path d="M19 23h37v32H19zM14 39h47v18H14z" fill="${hex(PALETTE.sand)}"/><path d="M37 23v32" stroke="${hex(PALETTE.ivory)}" stroke-width="4"/>`;
  art += text(149, 38, '우리동네', 23) + text(149, 65, '안심 배송', 25);
  art += text(384, 38, '우리동네', 23) + text(384, 65, '자재 운반', 25);
  art += `<rect x="4" y="84" width="248" height="56" rx="9" fill="${hex(PALETTE.butter)}"/>` + text(128, 121, '안전거리 지켜요', 27);
  for (const [key, number] of [['plate1', '01'], ['plate2', '02'], ['plate3', '03']]) {
    const [x, y, w, h] = TILES[key];
    art += `<rect x="${x + 4}" y="${y + 3}" width="${w - 8}" height="${h - 6}" rx="7" fill="${hex(PALETTE.ivory)}" stroke="${dark}" stroke-width="3"/>`;
    art += text(x + w / 2, y + h * 0.71, `80 가 14${number}`, 29, dark);
  }
  art += `<rect x="0" y="144" width="256" height="80" fill="${dark}"/>`;
  for (let y = 156; y < 217; y += 13) art += `<path d="M13 ${y}h230" stroke="${steel}" stroke-width="4"/>`;
  art += `<rect x="256" y="144" width="128" height="80" fill="${steel}"/>`;
  for (let y = 155; y < 221; y += 14) for (let x = 264; x < 376; x += 22) art += `<path d="M${x} ${y}l8 -4 5 3 -8 4z" fill="${dark}"/>`;
  art += `<rect x="384" y="144" width="64" height="64" fill="${ivory}"/><circle cx="416" cy="176" r="16" fill="${steel}" stroke="${dark}" stroke-width="2"/><path d="M406 176h20" stroke="${dark}" stroke-width="3"/>`;
  art += `<rect x="448" y="144" width="64" height="64" fill="${c.wood ? originalHex(c.wood) : hex(WOODS.oak.base)}"/><circle cx="480" cy="176" r="13" fill="${steel}"/><path d="M472 176h16" stroke="${dark}" stroke-width="3"/>`;
  art += `<rect x="0" y="224" width="192" height="192" fill="${ivory}"/><circle cx="96" cy="320" r="85" fill="none" stroke="${steel}" stroke-width="4"/><circle cx="96" cy="320" r="30" fill="${steel}"/>`;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = 96 + Math.cos(a) * 53, y = 320 + Math.sin(a) * 53;
    art += `<ellipse cx="${96 + Math.cos(a + 0.25) * 72}" cy="${320 + Math.sin(a + 0.25) * 72}" rx="6" ry="10" fill="${steel}" transform="rotate(${i * 60} ${96 + Math.cos(a + 0.25) * 72} ${320 + Math.sin(a + 0.25) * 72})"/><circle cx="${x}" cy="${y}" r="5" fill="${dark}"/><circle cx="${x - 1}" cy="${y - 1}" r="3" fill="${steel}"/>`;
  }
  art += `<rect x="196" y="228" width="184" height="72" rx="9" fill="${hex(PALETTE.butter)}"/>` + text(288, 257, '적재함 주의', 24) + text(288, 283, '잠금 확인', 21);
  art += `<rect x="0" y="416" width="96" height="64" fill="${originalHex(c.body)}"/><path d="M28 432v12a20 16 0 0 0 40 0v-12" fill="none" stroke="${steel}" stroke-width="7"/><circle cx="28" cy="432" r="5" fill="${dark}"/><circle cx="68" cy="432" r="5" fill="${dark}"/>`;
  art += `<rect x="96" y="416" width="96" height="64" fill="${originalHex(c.body)}"/><rect x="125" y="429" width="38" height="34" rx="5" fill="${steel}"/><path d="M133 445h22" stroke="${dark}" stroke-width="5"/>`;
  art += text(272, 440, '최대 적재', 20) + text(272, 468, '안전 운행', 25);
  art += `<rect x="352" y="416" width="160" height="64" fill="${hex(PALETTE.butter)}"/>`;
  for (let x = 338; x < 530; x += 40) art += `<path d="M${x} 476l36 -56h16l-36 56z" fill="${hex(PALETTE.charcoal)}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${art}</svg>`, 512, 512);
}

export async function materialsFor(source) {
  const c = source.colours;
  const textures = [
    await paintTexture(PALETTE.white, { size: 128, seed: 148, chips: 1 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 149 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 150, chips: 1 }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M0 112L58 0h16L8 128zM46 128L111 0h6L53 128z" fill="#f1f6f6"/><path d="M0 124h128" stroke="#eaf0f0" stroke-width="3"/></svg>', 128, 128),
    await atlas(c),
    await woodTexture('oak', { size: 128, seed: 148, marks: false }),
  ];
  const materials = [], M = {}, byColour = new Map();
  const add = (name, colour, texture, reference) => {
    M[name] = materials.length;
    const factor = colour.map((v, k) => reference ? v / linear(reference[k] / 255) : v);
    materials.push({ name: `prp148 ${name}`, color: [...factor, 1], ...(texture !== undefined ? { texture } : {}) });
    return M[name];
  };
  for (const [name, colour] of Object.entries(c)) {
    const texture = name === 'wood' ? 5 : name === 'glass' || name === 'head' ? 3 : ['steel', 'chassis', 'dark'].includes(name) ? 1 : name === 'tyre' ? 2 : 0;
    const reference = texture === 5 ? WOODS.oak.base : texture < 3 ? PALETTE.white : null;
    byColour.set(colourKey(colour), add(name, colour, texture, reference));
  }
  if (c.wood) add('woodSeam', c.wood.map(v => v * 0.67), 5, WOODS.oak.base);
  add('ink', [1, 1, 1], 4);
  return { materials, textures, M, byColour };
}
