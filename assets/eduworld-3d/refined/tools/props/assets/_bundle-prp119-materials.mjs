import { texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

// Read independently from each original GLB's COLOR_0; all original material
// factors were white. Keep the original linear colour on its original part.
export const SOURCE = {
  'theme-craftmaterial-002': { clay: [0.412543, 0.226966, 0.114435, 1] },
  'theme-craftmaterial-003': { blue: [0.088656, 0.346704, 0.630757, 1], ivory: [1, 0.938686, 0.737910, 1], pink: [0.791298, 0.361307, 0.450786, 1], thread: [0.830770, 0.376262, 0.138432, 1], wood: [0.584078, 0.313989, 0.124772, 1] },
  'theme-harvest-003': { orange: [0.830770, 0.376262, 0.138432, 1], green: [0.171441, 0.381326, 0.208637, 1] },
  'theme-harvest-001': { red: [0.799103, 0.152926, 0.116971, 1], wood: [0.584078, 0.313989, 0.124772, 1], green: [0.171441, 0.381326, 0.208637, 1] },
  'theme-harvest-002': { orange: [0.830770, 0.376262, 0.138432, 1], wood: [0.584078, 0.313989, 0.124772, 1] },
};
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
export const linear = c => [...c.map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)), 1];

async function sharedTextures() {
  // Neutral texture multipliers preserve hue and saturation across the bundle.
  const skin = await texture(192, (u, v) => {
    const n = fbm(u, v, 10, 119), pore = noise(u, v, 96, 123);
    const k = 0.982 + (n - 0.5) * 0.024 - (pore > 0.88 ? 0.035 : 0);
    return [255 * k, 255 * k, 255 * k];
  });
  const wood = await texture(128, (u, v) => {
    const grain = Math.sin((u + fbm(u, v, 4, 25) * 0.055) * Math.PI * 48);
    const k = 0.987 - Math.max(0, grain) ** 10 * 0.04 + (fbm(u, v, 6, 51) - 0.5) * 0.016;
    return [255 * k, 255 * k, 255 * k];
  });
  const weave = await texture(192, (u, v) => {
    const warp = Math.sin(u * TAU * 64), weft = Math.sin(v * TAU * 64);
    const k = 0.975 + warp * weft * 0.017 + (fbm(u, v, 8, 66) - 0.5) * 0.014;
    return [255 * k, 255 * k, 255 * k];
  });
  const paper = hex(PALETTE.ivory), ink = hex(PALETTE.charcoal), clay = hex(PALETTE.clay), green = hex(PALETTE.teal), pink = hex(PALETTE.blush);
  const tiles = [
    ['점토', '조물조물', clay], ['천·실', '차곡차곡', pink], ['사과', '우리 농장', green], ['호박', '가을 수확', clay],
  ];
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${paper}"/>${tiles.map(([title, sub, accent], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x},${y})"><rect x="7" y="7" width="242" height="114" rx="19" fill="${paper}" stroke="${accent}" stroke-width="3"/><path d="M26 30h25m154 0h25" stroke="${accent}" stroke-width="3" stroke-linecap="round"/><text x="128" y="61" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="38" fill="${ink}">${title}</text><text x="128" y="99" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="23" fill="${ink}">${sub}</text></g>`;
  }).join('')}</svg>`, 512, 256);
  return [skin, wood, weave, atlas];
}
const TAU = Math.PI * 2;
let cached;
export async function materialsFor(short) {
  const colors = SOURCE[short];
  if (!colors) throw Error(`Unknown prp119 prop: ${short}`);
  cached ||= sharedTextures();
  const textures = await cached, materials = [];
  const color = (name, value, { texture = 0, shade = 1 } = {}) => {
    materials.push({ name, color: value.map((v, k) => k === 3 ? 1 : Math.min(1, v * shade)), ...(texture === null ? {} : { texture }) });
    return materials.length - 1;
  };
  const source = (key, options = {}) => color(`${short} / original ${key}`, colors[key], options);
  const palette = (name, key, options = {}) => color(name, linear(PALETTE[key]), options);
  const print = materials.push({ name: 'Shared Korean classroom and produce labels', texture: 3 }) - 1;
  return { materials, textures, source, palette, print };
}
