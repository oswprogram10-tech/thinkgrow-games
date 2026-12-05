import { drawing, woodTexture } from '../../style.mjs';

// One shared, 256px atlas and one shared timber texture for the whole bundle.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f9efd5"/>
      ${['홍수 대응 말뚝 주택', '해안 가새 주택', '강변 높은 베란다집', '호숫가 접안 주택'].map((name, i) => `
        <rect x="2" y="${i*40+2}" width="252" height="36" rx="4" fill="${['#215e54','#234e68','#3c6556','#315b70'][i]}"/>
        <text x="128" y="${i*40+26}" text-anchor="middle" fill="#fff5d9" font-family="WenQuanYi Zen Hei" font-size="20">${name}</text>`).join('')}
      ${[1,2,3,4].map((n, i) => `<rect x="${i*64+1}" y="161" width="62" height="30" rx="3" fill="#345e64"/>
        <text x="${i*64+32}" y="182" text-anchor="middle" fill="#fff5df" font-family="WenQuanYi Zen Hei" font-size="17">12-${n}</text>`).join('')}
      <rect x="1" y="193" width="126" height="30" fill="#e6f0db"/>
      <text x="64" y="213" text-anchor="middle" fill="#31594c" font-family="WenQuanYi Zen Hei" font-size="15">침수 대비 · 대피 ↑</text>
      <rect x="129" y="193" width="126" height="30" fill="#d9ece9"/>
      <text x="192" y="213" text-anchor="middle" fill="#2f5865" font-family="WenQuanYi Zen Hei" font-size="16">분리수거</text>
      <rect x="1" y="225" width="126" height="30" fill="#f3e9c9"/>
      <text x="64" y="246" text-anchor="middle" fill="#4f6357" font-family="WenQuanYi Zen Hei" font-size="16">물길마을</text>
      <rect x="129" y="225" width="126" height="30" fill="#ffe9c3"/>
      <text x="192" y="246" text-anchor="middle" fill="#925738" font-family="WenQuanYi Zen Hei" font-size="15">구명환 · 안전 접안</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 256, seed: 400, marks: false }),
  ]);
  return cached;
}
