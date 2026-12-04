import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';
import { decal } from '../../kit.mjs';

const text = (x, y, label, size, fill = '#fff7df') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="bold" fill="${fill}">${label}</text>`;

// Every variant embeds the same two images, including the Korean name signs,
// address plaques and small service labels. The 512 px image is a sign atlas.
export async function bundleTextures() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#315e54"/>
    <rect x="3" y="3" width="506" height="58" rx="4" fill="#315e54" stroke="#eed49b" stroke-width="3"/>
    ${text(256, 45, '재활용품 재사용센터', 36)}
    <rect x="3" y="67" width="506" height="58" rx="4" fill="#31565a" stroke="#eed49b" stroke-width="3"/>
    ${text(256, 111, '장례식장', 43)}
    ${['12-3', '12-5', '34-2', '34-5'].map((label, i) => `
      <rect x="${i * 128 + 3}" y="131" width="122" height="58" rx="6" fill="#315e54" stroke="#f3d99f" stroke-width="3"/>
      ${text(i * 128 + 64, 173, label, 32)}`).join('')}
    <rect x="3" y="195" width="250" height="26" rx="3" fill="#f1dfaf"/>
    ${text(128, 215, '수거 · 수리 · 나눔', 19, '#315e54')}
    <rect x="259" y="195" width="250" height="26" rx="3" fill="#f1dfaf"/>
    ${text(384, 215, '안내 · 상담', 19, '#31565a')}
    ${['종이', '캔', '병', '후문', '안내'].map((label, i) => `
      <rect x="${i * 100 + 3}" y="227" width="94" height="26" rx="3" fill="rgb(${P.cream.join(',')})"/>
      ${text(i * 100 + 50, 248, label, 20, '#315e54')}`).join('')}
  </svg>`;
  return [await drawing(svg, 512, 256), await woodTexture('oak', { size: 128, marks: false })];
}

export function atlasDecal(material, x, y, z, w, h, rect, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((q, i) => i % 2 ? (v + q * rh) / 256 : (u + q * rw) / 512);
  return part;
}
