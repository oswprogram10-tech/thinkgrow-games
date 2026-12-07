import { texture, noise, fbm, decal } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, drawing } from '../../style.mjs';

export const srgbLinear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const white = PALETTE.white;
export const BASES = [white, WOODS.birch.base, white, white, null, white];
export const ATLAS = {
  titles: [[0, 0, 512, 72], [0, 72, 512, 72], [0, 144, 512, 72]],
  serials: [[0, 216, 160, 56], [160, 216, 160, 56], [320, 216, 160, 56]],
  grip: [0, 288, 256, 64], screw: [272, 288, 64, 64],
  caution: [0, 368, 256, 64], gauge: [352, 288, 64, 208],
  places: [[0, 440, 104, 56], [112, 440, 104, 56], [224, 440, 104, 56]],
};

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
let shared;
export function sharedTextures() {
  return shared ??= (async () => {
    const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), edge = hex(PALETTE.sand);
    const title = ['01   유역 · 강물의 흐름', '02   유역 · 댐과 강물', '03   유역 · 갈라지는 강'];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="${paper}"/>
      ${title.map((text, i) => `<g transform="translate(0 ${i * 72})"><rect x="4" y="4" width="504" height="64" rx="11" fill="${paper}" stroke="${edge}" stroke-width="3"/><text x="256" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="${ink}">${text}</text></g>`).join('')}
      ${[0, 1, 2].map((i) => `<g transform="translate(${i * 160} 216)"><rect x="4" y="4" width="152" height="48" rx="5" fill="${paper}" stroke="${edge}" stroke-width="2"/><text x="80" y="35" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${ink}">지구과학 ${String(i + 1).padStart(2, '0')}</text></g>`).join('')}
      <g transform="translate(0 288)"><rect x="4" y="5" width="248" height="54" rx="25" fill="${hex(PALETTE.charcoal)}"/><path d="M24 43H232" stroke="${hex(PALETTE.warmGrey)}" stroke-width="7"/><path d="M26 18H230" stroke="#45474a" stroke-width="4"/><path d="M42 54H214" stroke="${hex(PALETTE.sand)}" stroke-width="2"/></g>
      <g transform="translate(272 288)"><circle cx="32" cy="32" r="29" fill="${hex(PALETTE.warmGrey)}"/><circle cx="30" cy="30" r="23" fill="${hex(PALETTE.steel)}"/><path d="M18 41L43 18" stroke="${hex(PALETTE.charcoal)}" stroke-width="6"/><path d="M17 39L42 16" stroke="#e0e3df" stroke-width="2"/></g>
      <g transform="translate(0 368)"><rect x="3" y="3" width="250" height="58" rx="7" fill="${paper}" stroke="${edge}" stroke-width="2"/><text x="128" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="${ink}">물길을 관찰해요</text></g>
      <g transform="translate(352 288)"><rect x="2" y="2" width="60" height="204" rx="5" fill="${paper}" stroke="${edge}" stroke-width="2"/>${Array.from({ length: 15 }, (_, i) => `<path d="M10 ${14 + i * 12}H${i % 5 === 0 ? 49 : 32}" stroke="${ink}" stroke-width="3"/>`).join('')}</g>
      ${['상류', '지류', '하류'].map((text, i) => `<g transform="translate(${i * 112} 440)"><rect x="3" y="3" width="98" height="50" rx="9" fill="${paper}" stroke="${edge}" stroke-width="2"/><text x="52" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${ink}">${text}</text></g>`).join('')}
    </svg>`;
    return [
      await paintTexture(white, { seed: 312, size: 128, chips: 1 }),
      await woodTexture({ ...WOODS.birch, grain: 0.012 }, { seed: 312, size: 128, marks: false }),
      await texture(256, (u, v) => {
        const mottling = (fbm(u, v, 7, 312) - 0.5) * 0.045;
        const grit = noise(u, v, 128, 313) > 0.85 ? -0.05 : 0;
        return white.map((c) => c * (1 + mottling + grit));
      }),
      await texture(128, (u, v) => {
        const wave = Math.sin((v * 13 + Math.sin(u * Math.PI * 6) * 0.13) * Math.PI * 2);
        return white.map((c) => c * (0.995 + (wave > 0.9 ? 0.025 : 0) + (fbm(u, v, 5, 314) - 0.5) * 0.015));
      }),
      await drawing(svg, 512, 512),
      await texture(128, (u, v) => {
        const row = Math.floor(v * 12), offset = row % 2 ? 0.5 : 0;
        const across = (u * 9 + offset) % 1, along = (v * 12) % 1;
        const needle = Math.abs(across - 0.5 - (along - 0.5) * 0.54) < 0.035;
        return white.map((c) => c * (needle ? 0.94 : 1.004));
      }),
    ];
  })();
}

export function originalMaterial(group, textureIndex) {
  // Colour lives in COLOR_0 in these originals. Undo the chosen texture's tint
  // so the material still uses that individual model's exact linear RGB colour.
  const factor = group.metallic > 0.3 ? 1 - group.metallic : 1;
  return { name: `Watershed ${group.name} — original colour`, color: [...group.color.map((c, k) => c * factor / srgbLinear(BASES[textureIndex][k])), 1], texture: textureIndex };
}

export function atlasDecal(material, rect, cx, cy, cz, w, h, facing = '+z') {
  const part = decal(material, cx, cy, cz, w, h, facing);
  const [x, y, rw, rh] = rect;
  part.uvs = part.uvs.map((v, i) => (i % 2 ? y + 1 + v * (rh - 2) : x + 1 + v * (rw - 2)) / 512);
  return part;
}
