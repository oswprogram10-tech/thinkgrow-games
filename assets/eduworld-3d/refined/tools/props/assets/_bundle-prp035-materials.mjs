import { PALETTE as P, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

export const M = { tray: 0, accent: 1, frame: 2, steel: 3, rubber: 4, fabric: 5, label: 6, seam: 7, ink: 8, peach: 9, mint: 10, white: 11, sand: 12 };
// Palette entries are sRGB. GLTF factors are linear; converting preserves their
// actual pastel saturation under the game's sRGB output instead of washing them out.
const color = c => [...c.map(n => { const v = n / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const css = c => `rgb(${c.join(',')})`;
let shared;

async function textures() {
  if (shared) return shared;
  const words = ['응급 처치', '거즈 · 밴드', '위생 용품', '준비 완료', '재활 운동', '천천히 · 안전하게', '사용 후 닦아요', '안전 확인', '손소독제', '밴드', '거즈', '운동 기록', '01', '02', '03', '잠금'];
  let labels = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  words.forEach((text, i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
    labels += `<g transform="translate(${x} ${y})"><rect width="256" height="64" fill="${css(P.ivory)}"/><rect x="3" y="3" width="250" height="58" rx="9" fill="none" stroke="${css(P.teal)}" stroke-width="3"/>`;
    if (i === 0 || i === 8) labels += `<path d="M17 26h9v-9h10v9h9v10h-9v9H26v-9h-9z" fill="${css(P.teal)}"/>`;
    labels += `<text x="${i === 0 || i === 8 ? 145 : 128}" y="42" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${text.length > 8 ? 25 : 32}" font-weight="bold" text-anchor="middle" fill="${css(P.navy)}">${text}</text></g>`;
  });
  labels += '</svg>';
  const pad = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><defs><pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${css(P.white)}"/><path d="M0 0h4M0 2h4" stroke="${css(P.ivory)}" stroke-opacity=".35" stroke-width=".4"/></pattern></defs><rect width="512" height="256" fill="url(#weave)"/><rect x="15" y="17" width="482" height="222" rx="21" fill="none" stroke="${css(P.teal)}" stroke-opacity=".65" stroke-width="2"/><rect x="21" y="23" width="470" height="210" rx="18" fill="none" stroke="${css(P.navy)}" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="3 3"/></svg>`;
  shared = await Promise.all([
    paintTexture(P.white, { size: 128, seed: 3501, chips: .998, under: P.steel }),
    metalTexture(P.white, { size: 128, seed: 3502 }),
    fabricTexture(P.white, { size: 128, seed: 3503 }),
    drawing(labels, 512, 512), drawing(pad, 512, 256),
  ]);
  return shared;
}

export async function look(variant) {
  const accent = [P.sky, P.sage, P.blush][variant - 1];
  return {
    materials: [
      { name: 'Washable ivory tray', texture: 0, color: color(P.ivory) },
      { name: 'Variant powder coat', texture: 0, color: color(accent) },
      { name: 'Teal coated tube frame', texture: 1, color: color(P.teal) },
      { name: 'Brushed stainless fittings', texture: 1, color: color(P.steel) },
      { name: 'Non-marking rubber', texture: 0, color: color(P.charcoal) },
      { name: 'Wipe-clean upholstered pad', texture: 2, color: color(accent) },
      { name: 'Shared Korean care labels', texture: 3 },
      { name: 'Double stitched top panel', texture: 4, color: color(accent) },
      { name: 'Navy inset and screw slots', color: color(P.navy) },
      { name: 'Peach sealed supply packets', texture: 0, color: color(P.peach) },
      { name: 'Mint supply container', texture: 0, color: color(P.mint) },
      { name: 'Clean folded gauze', texture: 2, color: color(P.white) },
      { name: 'Reinforced seam band', texture: 2, color: color(P.sand) },
    ],
    textures: await textures(),
  };
}
