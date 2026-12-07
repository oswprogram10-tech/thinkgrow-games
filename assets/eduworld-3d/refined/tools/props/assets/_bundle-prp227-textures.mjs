import { PALETTE, fabricTexture, paintTexture, woodTexture, drawing } from '../../style.mjs';

// Neutral material maps are identical across the six assets. Their material
// factors retain each original's own linear vertex colours, including its skin.
export const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const neutral = PALETTE.white.map(v => linear(v / 255));
const toHex = c => '#' + c.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).map(v => v.toString(16).padStart(2, '0')).join('');

export const TILES = { script: [0, 0, 256, 256], dance: [0, 272, 144, 96], violin: [160, 272, 144, 96], theatre: [320, 272, 144, 96], rhythm: [0, 392, 144, 96] };
export async function textures(ivory, ink) {
  const paper = toHex(ivory), blue = toHex(ink), labels = [['무용', 0], ['연주', 160], ['연극', 320]].map(([text, x]) => `<g transform="translate(${x},272)"><rect width="144" height="96" fill="${paper}"/><rect x="5" y="5" width="134" height="86" rx="7" fill="none" stroke="${blue}" stroke-width="2"/><text x="72" y="29" font-size="16" text-anchor="middle">예술부</text><text x="72" y="69" font-size="31" font-weight="bold" text-anchor="middle">${text}</text><path d="M34 80H110" stroke="${blue}" stroke-width="2"/></g>`).join('');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/><g font-family="WenQuanYi Zen Hei" fill="${blue}"><rect x="9" y="8" width="238" height="240" rx="5" fill="none" stroke="${blue}" stroke-width="1.5"/><text x="128" y="32" font-size="21" font-weight="bold" text-anchor="middle">우리들의 무대</text><text x="128" y="94" font-size="16" text-anchor="middle">제1장 · 함께 인사해요</text><text x="24" y="157" font-size="15">나: 친구들아, 안녕!</text><text x="24" y="184" font-size="15">모두: 만나서 반가워!</text><path d="M25 202H225M25 214H201" stroke="${blue}" stroke-width="1" opacity=".55"/><text x="128" y="239" font-size="11" text-anchor="middle">공연 대본 · 01</text>${labels}<g transform="translate(0,392)"><rect width="144" height="96" fill="${paper}"/><path d="M55 42V15L92 9V36M55 21L92 15" fill="none" stroke="${blue}" stroke-width="5"/><ellipse cx="46" cy="42" rx="11" ry="7" transform="rotate(-20 46 42)"/><ellipse cx="83" cy="36" rx="11" ry="7" transform="rotate(-20 83 36)"/><text x="72" y="77" font-size="23" text-anchor="middle">리듬</text><path d="M22 87H122" stroke="${blue}" stroke-width="1.5"/></g></g></svg>`;
  return [await fabricTexture(PALETTE.white, { size: 128, seed: 227 }), await paintTexture(PALETTE.white, { size: 128, seed: 228, chips: 1 }), await woodTexture({ base: PALETTE.white, grain: 0.025 }, { size: 128, seed: 229, marks: false }), await drawing(atlas, 512, 512)];
}

export function violinArtwork() {
  // The original warm wood is supplied by the material, not replaced by a
  // palette colour. Artwork is opaque and confined to its existing soundboard.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512"><rect width="256" height="512" fill="#f6f6f2"/><g stroke="#d9d9d4" stroke-width="1" opacity=".65">${Array.from({ length: 23 }, (_, i) => `<path d="M${i * 12 - 8} 0Q${i * 12 + 5} 160 ${i * 12 - 2} 320T${i * 12 + 4} 512" fill="none"/>`).join('')}</g><path d="M128 25C178 25 224 111 226 170L226 342C224 408 177 487 128 487C79 487 32 408 30 342L30 170C32 111 78 25 128 25Z" fill="none" stroke="#aaa9a1" stroke-width="3"/><g fill="none" stroke="#3f4445" stroke-width="7" stroke-linecap="round"><path d="M79 172C99 155 103 182 87 198C68 217 69 248 85 259M177 172C157 155 153 182 169 198C188 217 187 248 171 259"/></g><g fill="#3f4445"><circle cx="83" cy="171" r="6"/><circle cx="84" cy="260" r="5"/><circle cx="173" cy="171" r="6"/><circle cx="172" cy="260" r="5"/></g><path d="M51 208L99 216M157 216L205 208" stroke="#3f4445" stroke-width="4"/><path d="M111 450Q128 462 145 450" fill="none" stroke="#c0bfb8" stroke-width="2"/></svg>`, 256, 512);
}
