import { texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, concreteTexture, drawing } from '../../style.mjs';

// Read independently from every original GLB: the material factors are white,
// and the actual part colours are in linear COLOR_0. Keep these on those parts.
export const ORIGINAL_COLORS = {
  'path-road-002': { body: [0.063010, 0.090842, 0.130136], srgb: [71, 85, 101] },
  'path-road-003': { body: [0.063010, 0.090842, 0.130136], srgb: [71, 85, 101] },
  'path-road-001': { body: [0.063010, 0.090842, 0.130136], ivory: [1, 0.938686, 0.737910], srgb: [71, 85, 101] },
  'path-paving-003': { body: [0.806952, 0.665387, 0.351533], orange: [0.830770, 0.376262, 0.138432], srgb: [232, 213, 160] },
  'path-paving-002': { body: [0.737910, 0.814847, 0.814847], ivory: [1, 0.938686, 0.737910], srgb: [223, 233, 233] },
  'path-paving-001': { body: [0.737910, 0.814847, 0.814847], ivory: [1, 0.938686, 0.737910], srgb: [223, 233, 233] },
};

export const M = { body: 0, ivory: 1, orange: 2, joint: 3, edge: 4, metal: 5, art: 6, patch: 7, pin: 8 };
export const REGIONS = {
  cover: [0, 0, 160, 160],
  grate: [160, 0, 128, 160],
  pin: [288, 0, 64, 64],
  roadId: [288, 64, 224, 64],
  pavingId: [0, 176, 256, 64],
  plazaId: [256, 176, 256, 64],
  blueWear: [0, 256, 256, 64],
  yellowWear: [256, 256, 256, 64],
};

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const linear = c => c.map(v => { const a = v / 255; return a <= .04045 ? a / 12.92 : Math.pow((a + .055) / 1.055, 2.4); });
const color = (c, k = 1) => c.map(v => Math.min(1, v * k)).concat(1);

async function detailAtlas() {
  const steel = hex(PALETTE.steel), road = '#475565', blue = '#dfe9e9', yellow = '#e8d5a0';
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${road}"/>`;
  // Cast iron: concentric sealing rings, a diamond grip, lifting keyholes,
  // four flush screws and the short Korean storm-water legend.
  svg += `<g><rect width="160" height="160" fill="${road}"/><circle cx="80" cy="80" r="77" fill="#35424f"/><circle cx="80" cy="80" r="72" fill="#62707d"/><circle cx="80" cy="80" r="67" fill="#475563" stroke="#2e3b47" stroke-width="2"/><circle cx="80" cy="80" r="61" fill="none" stroke="#7c8790" stroke-width="1.5"/>`;
  for (let y = 30; y <= 130; y += 12) for (let x = 30; x <= 130; x += 12) {
    if (Math.hypot(x - 80, y - 80) < 54 && (y < 64 || y > 98)) svg += `<path d="M${x} ${y - 3}l3 3-3 3-3-3Z" fill="#677580" opacity=".7"/>`;
  }
  svg += `<path d="M52 78h56M52 98h56" stroke="#75818b" stroke-width="1"/><text x="80" y="92" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="#aab0b0">우수</text><path d="M35 76h9v8h-9zm81 0h9v8h-9z" fill="#293640"/>`;
  for (const [x, y] of [[80, 10], [150, 80], [80, 150], [10, 80]]) svg += `<circle cx="${x}" cy="${y}" r="3" fill="#a2a9ac"/><path d="M${x - 1.5} ${y + 1.5}l3-3" stroke="#35424d" stroke-width="1.3"/>`;
  svg += '</g>';
  // A complete, opaque drain drawing, used for both road and pavement fittings.
  svg += `<g transform="translate(160 0)"><rect width="128" height="160" rx="7" fill="#37434e"/><rect x="4" y="4" width="120" height="152" rx="5" fill="#73808a"/><rect x="10" y="10" width="108" height="140" rx="3" fill="#53616c"/>`;
  for (let y = 21; y < 145; y += 13) svg += `<rect x="17" y="${y}" width="94" height="7" rx="3" fill="#2e3b46"/><path d="M20 ${y + 8}h88" stroke="#a3abad" stroke-width="1"/>`;
  svg += `<path d="M63 12v136" stroke="#869198" stroke-width="5"/>`;
  for (const x of [9, 119]) for (const y of [9, 151]) svg += `<circle cx="${x}" cy="${y}" r="3" fill="${steel}"/><path d="M${x - 1.5} ${y + 1.5}l3-3" stroke="#47515a"/>`;
  svg += '</g>';
  svg += `<g transform="translate(288 0)"><rect width="64" height="64" fill="${road}"/><circle cx="32" cy="32" r="27" fill="#596771"/><circle cx="32" cy="32" r="21" fill="${steel}"/><circle cx="32" cy="32" r="15" fill="#a1a7a7"/><path d="M32 20v24M20 32h24" stroke="#626d70" stroke-width="3"/><circle cx="32" cy="32" r="3" fill="#e2e2d5"/></g>`;
  const label = (x, y, w, bg, ink, text, sub) => {
    svg += `<g transform="translate(${x} ${y})"><rect width="${w}" height="64" rx="5" fill="${bg}"/><rect x="3" y="3" width="${w - 6}" height="58" rx="4" fill="none" stroke="${ink}" stroke-width="1" opacity=".5"/><text x="${w / 2}" y="29" font-size="19" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">${text}</text><text x="${w / 2}" y="48" font-size="11" font-family="sans-serif" text-anchor="middle" fill="${ink}">${sub}</text></g>`;
  };
  label(288, 64, 224, road, '#a0a9af', '시설 점검', 'R · 088');
  label(0, 176, 256, blue, '#8faaa9', '보도', 'P · 088');
  label(256, 176, 256, yellow, '#ae914f', '광장', 'P · 088');
  for (const [x, bg, ink] of [[0, blue, '#c4d3d3'], [256, yellow, '#d0b97e']]) {
    svg += `<g transform="translate(${x} 256)"><rect width="256" height="64" fill="${bg}"/><path d="M15 43q25-5 41-1m91-12 38 1m19 12 27-2" stroke="${ink}" opacity=".55" stroke-width="1.3" fill="none"/>`;
    for (let i = 0; i < 26; i++) svg += `<circle cx="${7 + i * 37 % 244}" cy="${9 + i * 23 % 46}" r=".7" fill="${ink}" opacity=".5"/>`;
    svg += '</g>';
  }
  return drawing(svg + '</svg>', 512, 512);
}

export async function makeMaterials(short) {
  const c = ORIGINAL_COLORS[short];
  if (!c) throw new Error(`Unexpected prp088 asset: ${short}`);
  const road = short.startsWith('path-road-');
  return {
    materials: [
      { name: `Original ${short} surface colour`, color: color(c.body, 1.035), texture: road ? 1 : 0 },
      { name: 'Original ivory markings and raised joint beads', color: color(c.ivory || c.body), texture: 0 },
      { name: 'Original orange plaza insets', color: color(c.orange || c.body, 1.025), texture: 0 },
      { name: 'Fine recessed joints in the original surface tone', color: color(c.body, .72), texture: 0 },
      { name: 'Cut edge and narrow perimeter seal', color: color(c.body, .89), texture: 0 },
      { name: 'Flush cast iron rim', color: color(linear([91, 105, 116])), texture: 0 },
      { name: 'Shared drains, cover relief, survey nails and Korean stamps', texture: 2 },
      { name: 'Slightly newer patch of the same material', color: color(c.body, 1.07), texture: road ? 1 : 0 },
      { name: 'Small galvanized survey studs', color: color(linear(PALETTE.steel)), texture: 0 },
    ],
    // These images are deliberately identical across all six assets.
    textures: [
      await concreteTexture([255, 255, 255], { seed: 88, size: 256 }),
      await texture(256, (u, v) => {
        const grit = (noise(u, v, 128, 88) - .5) * .13;
        const binder = (fbm(u, v, 10, 89) - .5) * .065;
        const pebble = noise(u, v, 192, 90) > .94 ? -.065 : 0;
        return [1, 1, 1].map(() => 255 * Math.min(1, 1 + grit + binder + pebble));
      }),
      await detailAtlas(),
    ],
    bake: { far: road ? .09 : .035, strength: .12, floor: false },
  };
}
