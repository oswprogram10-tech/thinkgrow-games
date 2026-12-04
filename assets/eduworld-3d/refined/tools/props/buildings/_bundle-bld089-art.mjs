import { PALETTE, drawing, woodTexture, brickTexture, concreteTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const cream = hex(PALETTE.ivory), gold = hex(PALETTE.butter);

export async function bundleTextures() {
  // Both variants use the same images, including both rows of the main sign.
  const signs = ['#426f67', '#5c708c'].map((bg, i) => `<g transform="translate(0 ${i * 256})">
    <rect width="512" height="256" fill="${bg}"/>
    <rect x="9" y="9" width="494" height="238" rx="8" fill="none" stroke="${cream}" stroke-width="5"/>
    <g fill="none" stroke="${cream}" stroke-width="6">
      <rect x="42" y="34" width="66" height="43" rx="2"/>
      <path d="M75 78v17m-20 0h40M53 63h43m-37-14h30"/>
    </g>
    <text x="289" y="72" text-anchor="middle" fill="${gold}" font-family="WenQuanYi Zen Hei" font-size="30">철도시설 · ${i ? '제2자재실' : '제1자재실'}</text>
    <text x="256" y="154" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei" font-size="51" font-weight="bold">철도 자재보관동</text>
    <path d="M63 188h386m-386 14h386" stroke="${gold}" stroke-width="3"/>
    <path d="M91 183v24m37-24v24m37-24v24m37-24v24m37-24v24m37-24v24m37-24v24m37-24v24m37-24v24m37-24v24" stroke="${gold}" stroke-width="4"/>
    <text x="256" y="234" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei" font-size="20">${i ? '확장동 · 부품 / 공구' : '안전하게 보관하고 함께 사용해요'}</text>
  </g>`).join('');
  const labels = [
    ['12-1', '#426f67'], ['12-2', '#5c708c'], ['자재 전용', '#426f67'], ['출입구', '#5c708c'],
    ['안전 제일', '#5c708c'], ['철도 부품', '#426f67'], ['공구 보관', '#5c708c'], ['분리수거', '#426f67'],
    ['반출입', '#5c708c'], ['보관함', '#426f67'], ['01', '#5c708c'], ['02', '#426f67'],
    ['점검 완료', '#426f67'], ['전기', '#5c708c'], ['환기', '#5c708c'], ['자재실', '#426f67'],
  ].map(([text, bg], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">
    <rect width="64" height="64" fill="${bg}"/>
    <rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${cream}" stroke-width="2"/>
    <text x="32" y="38" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei" font-size="${text.length > 3 ? 12 : 18}" font-weight="bold">${text}</text>
  </g>`).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${signs}</svg>`, 512, 512),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 89 }),
    await brickTexture(PALETTE.clay, { size: 256, rows: 8, seed: 89, mortar: PALETTE.sand }),
    await concreteTexture(PALETTE.sand, { size: 128, seed: 89 }),
  ];
}
