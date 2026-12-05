import { PALETTE as P, WOODS, woodTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

// Every house uses the same three small images, including all four Korean nameplates.
export async function bundleTextures() {
  const names = ['기와 마당집', '초가 농촌집', '너와 산촌집', 'ㄱ자 기와집'];
  const colors = [hex(WOODS.walnut.base), '#806022', '#795033', '#344b53'];
  const cream = hex(P.cream), gold = hex(P.brass), sage = hex(P.sage);
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 48})">
    <rect x="1" y="1" width="254" height="42" rx="4" fill="${colors[i]}"/>
    <rect x="5" y="5" width="246" height="34" rx="2" fill="none" stroke="${gold}" stroke-width="2"/>
    <text x="128" y="30" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="26" fill="${cream}">${name}</text>
    <circle cx="13" cy="22" r="2" fill="${gold}"/><circle cx="243" cy="22" r="2" fill="${gold}"/>
  </g>`).join('');
  const numbers = [1, 2, 3, 5].map((n, i) => `<g transform="translate(${i * 64} 192)">
    <rect x="2" y="2" width="60" height="28" rx="3" fill="${i === 1 ? '#79602d' : '#35535a'}"/>
    <text x="32" y="23" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="21" fill="${cream}">12-${n}</text>
  </g>`).join('');
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>${signs}${numbers}
    <rect x="0" y="228" width="78" height="28" fill="#35535a"/>
    <text x="39" y="248" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="18" fill="${cream}">우편</text>
    <rect x="82" y="228" width="110" height="28" fill="${sage}"/>
    <text x="137" y="248" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="17" fill="#365145">분리배출</text>
    <rect x="196" y="228" width="60" height="28" fill="#ca9a62"/>
    <path d="M205 234h41v16h-41zM205 234l20 10 21-10" fill="none" stroke="${cream}" stroke-width="2"/>
  </svg>`;
  return [
    await drawing(art, 256, 256),
    await woodTexture('walnut', { size: 128, marks: false, seed: 423 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 424 }),
  ];
}
