import { drawing, woodTexture } from '../../style.mjs';

export const regions = {
  aerobics: [0, 0, 512, 76], boxing: [0, 76, 512, 76],
  open: [0, 152, 128, 52], numberA: [128, 152, 128, 52], numberB: [256, 152, 128, 52], rear: [384, 152, 128, 52],
  studio: [0, 204, 256, 52], gym: [256, 204, 256, 52],
  rhythmBadge: [11, 9, 56, 56], boxingBadge: [11, 85, 56, 56],
};

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const text = (x, y, content, size, color = '#f8f4e8') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}">${content}</text>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="76" fill="#508e89"/><rect x="4" y="4" width="504" height="68" rx="5" fill="none" stroke="#f2ead6" stroke-width="2"/>
    <circle cx="39" cy="37" r="23" fill="#f2dea0"/><circle cx="39" cy="24" r="5" fill="#508e89"/>
    <path d="M39 32L39 44M39 35L26 30M39 35L51 23M39 43L28 54M39 43L50 54" fill="none" stroke="#508e89" stroke-width="4" stroke-linecap="round"/>
    ${text(285, 43, '에어로빅스튜디오', 38)}${text(285, 64, '리듬 · 스트레칭 · 건강한 하루', 15)}
    <rect y="76" width="512" height="76" fill="#985d4a"/><rect x="4" y="80" width="504" height="68" rx="5" fill="none" stroke="#f2dea0" stroke-width="2"/>
    <circle cx="39" cy="113" r="23" fill="#f2dea0"/><path d="M24 112Q23 99 34 99L42 100Q49 100 50 108L50 120L31 122L25 117Z" fill="#985d4a"/><path d="M31 122L32 129L48 127L48 120" fill="#508e89"/>
    ${text(285, 119, '복싱체육관', 42)}${text(285, 140, '기초부터 탄탄하게 · 동네 복싱', 15)}
    <rect y="152" width="512" height="52" fill="#f2ead6"/>
    ${text(64, 185, '영업중', 27, '#508e89')}${text(192, 186, '12-4', 30, '#5c708c')}${text(320, 186, '12-5', 30, '#5c708c')}${text(448, 185, '관계자', 23, '#5c708c')}
    <rect y="204" width="256" height="52" fill="#508e89"/><rect x="256" y="204" width="256" height="52" fill="#985d4a"/>
    ${text(128, 226, '수업 안내', 19)}${text(128, 247, '리듬 · 스트레칭  09–21', 15)}
    ${text(384, 226, '복싱 교실', 19)}${text(384, 247, '기초 · 체력  10–22', 15)}
  </svg>`;
  const window = (boxing) => `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="256">
    <rect width="192" height="256" fill="#9fd0c5"/>
    <path d="M11 0V225M181 0V225" stroke="#d6e9d9" stroke-width="9"/>
    <path d="M16 224H176" stroke="#7eb4a8" stroke-width="2"/>
    ${boxing ? `<path d="M112 20V62" stroke="#608c87" stroke-width="3"/><rect x="89" y="62" width="46" height="109" rx="18" fill="#ce9678"/><path d="M91 85H133M91 148H133" stroke="#f2ead6" stroke-width="5"/><rect x="34" y="171" width="13" height="50" fill="#7caaa1"/><rect x="151" y="171" width="10" height="50" fill="#7caaa1"/><path d="M39 181H156M39 196H156M39 210H156" stroke="#e7e9c5" stroke-width="3"/>` : `<rect x="34" y="188" width="92" height="15" rx="3" fill="#798caa"/><rect x="41" y="204" width="77" height="9" fill="#d6ded3"/><rect x="134" y="139" width="14" height="76" rx="7" fill="#c0b2d3"/><rect x="152" y="153" width="13" height="62" rx="6" fill="#edc79f"/><path d="M26 129H118M26 169H118M31 130V220M114 130V220" fill="none" stroke="#6c9c92" stroke-width="4"/><path d="M38 158V146M51 158V146M64 158V146M82 158V146M95 158V146" stroke="#91a6ba" stroke-width="8"/>`}
  </svg>`;
  cached = [await drawing(atlas, 512, 256), await drawing(window(false), 192, 256), await drawing(window(true), 192, 256), await woodTexture('oak', { size: 128, marks: false })];
  return cached;
}
