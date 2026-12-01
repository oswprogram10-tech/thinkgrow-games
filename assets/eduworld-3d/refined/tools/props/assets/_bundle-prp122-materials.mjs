import { paintTexture, concreteTexture, drawing, PALETTE } from '../../style.mjs';
import { texture, fbm, noise } from '../../kit.mjs';

// Read separately from each original GLB's material and COLOR_0 data.
// Original material factors are white; these are their actual linear vertex colours.
export const SOURCE = {
  'theme-food-002': { shell: [0.1651322, 0.6038274, 0.6239604], rice: [1, 0.9386857, 0.7379104], red: [0.7991027, 0.1529261, 0.1169707], green: [0.1714411, 0.381326, 0.2086369], orange: [0.8962694, 0.5840784, 0.1094617] },
  'theme-food-001': { crust: [0.8069522, 0.6653873, 0.3515326], scores: [1, 0.9386857, 0.7379104] },
  'theme-food-003': { tray: [1, 0.9386857, 0.7379104], pink: [0.7912979, 0.3613068, 0.4507858], gold: [0.8069522, 0.6653873, 0.3515326], green: [0.3324515, 0.5711249, 0.2704978] },
  'theme-crops-001': { soil: [0.4125426, 0.2269659, 0.1144354], stem: [0.1714411, 0.381326, 0.2086369], leaf: [0.3324515, 0.5711249, 0.2704978] },
  'theme-crops-003': { soil: [0.4125426, 0.2269659, 0.1144354], stem: [0.1714411, 0.381326, 0.2086369], grain: [0.8962694, 0.5840784, 0.1094617] },
  'theme-crops-002': { soil: [0.4125426, 0.2269659, 0.1144354], stem: [0.1714411, 0.381326, 0.2086369], leaf: [0.1714411, 0.381326, 0.2086369] },
};

const cache = new Map();
async function image(kind) {
  if (!cache.has(kind)) cache.set(kind, (async () => {
    if (kind === 'matte') return paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 122 });
    if (kind === 'organic') return concreteTexture([255, 255, 255], { size: 128, seed: 222 });
    if (kind === 'baked') return texture(256, (u, v) => {
      const toasted = 0.045 * Math.exp(-(((v - 0.66) / 0.17) ** 2));
      const mottle = (fbm(u, v, 7, 1221) - 0.5) * 0.09;
      const pores = noise(u, v, 96, 1222) > 0.83 ? 0.08 : 0;
      const c = 255 * (1 - toasted + mottle - pores);
      return [c, c, c];
    });
    if (kind === 'soil') return concreteTexture([255, 255, 255], { size: 256, seed: 322 });
    if (kind === 'veins') {
      const ribs = Array.from({ length: 6 }, (_, i) => {
        const y = 32 + i * 32;
        return `<path d="M128 ${y + 38} Q80 ${y + 20} 16 ${y - 5} M128 ${y + 38} Q176 ${y + 20} 240 ${y - 5}"/>`;
      }).join('');
      return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="white"/><g fill="none" stroke="#d8d8d8" stroke-width="3">${ribs}</g><path d="M128 256 Q121 128 128 0" fill="none" stroke="#eeeeee" stroke-width="6"/></svg>`, 256, 256);
    }
    if (kind === 'labels') {
      const lines = ['냠냠 도시락', '오늘 구운 빵', '요리 재료', '어린 싹', '잎채소', '밀 · 이삭', '01    02    03', '우리 텃밭'];
      return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${lines.map((s, i) => `<g transform="translate(0 ${64 * i})"><rect width="512" height="64" fill="#f8f4e8"/><rect x="5" y="5" width="502" height="54" rx="9" fill="none" stroke="#bbac83" stroke-width="2"/><text x="256" y="44" font-family="WenQuanYi Zen Hei" font-size="35" font-weight="bold" fill="#596444" text-anchor="middle">${s}</text><circle cx="26" cy="31" r="4" fill="#9ca984"/><circle cx="486" cy="31" r="4" fill="#9ca984"/></g>`).join('')}</svg>`, 512, 512);
    }
    throw Error(`prp122 texture: ${kind}`);
  })());
  return cache.get(kind);
}

export async function surfaces(short) {
  const original = SOURCE[short];
  if (!original) throw Error(`prp122 unknown original ${short}`);
  const materials = [], textures = [], used = new Map(), ids = {};
  async function add(name, color, texture = 'matte') {
    let tex;
    if (texture) {
      if (!used.has(texture)) { used.set(texture, textures.length); textures.push(await image(texture)); }
      tex = used.get(texture);
    }
    const id = materials.length;
    materials.push({ name, color: [...color, 1], ...(texture ? { texture: tex } : {}) });
    ids[name] = id;
    return id;
  }
  for (const [part, rgb] of Object.entries(original)) await add(part, rgb, part === 'soil' ? 'soil' : part === 'crust' ? 'baked' : ['leaf', 'stem'].includes(part) ? (part === 'leaf' ? 'veins' : 'matte') : ['scores', 'rice', 'pink', 'gold', 'red', 'green', 'orange', 'grain'].includes(part) ? 'organic' : 'matte');
  const rgb = (key, k = 1) => original[key].map((v) => Math.min(1, v * k));
  if (short.includes('crops')) {
    await add('furrow', rgb('soil', 0.90), 'soil');
    await add('clod', rgb('soil', 1.13), 'soil');
    await add('rib', rgb('stem', 1.09), 'matte');
    await add('tag', PALETTE.ivory.map((v) => v / 255));
  } else {
    const base = short.endsWith('001') ? 'crust' : short.endsWith('002') ? 'shell' : 'tray';
    await add('edge', rgb(base, 0.92));
    await add('seam', rgb(base, 0.79));
    await add('sesame', short.endsWith('001') ? original.scores : PALETTE.ivory.map((v) => v / 255), 'organic');
    if (short.endsWith('002')) await add('garnish', rgb('green', 1.06), 'organic');
  }
  await add('labels', [1, 1, 1], 'labels');
  if (textures.length > 6) throw Error(`prp122: ${textures.length} textures`);
  return { materials, textures, m: ids };
}
