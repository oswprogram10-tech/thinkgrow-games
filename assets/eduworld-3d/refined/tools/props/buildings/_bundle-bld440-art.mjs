import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const names = ['작은 이즈바', '장식 창틀 이즈바', '가족형 이즈바'];
    const inks = ['#205749', '#234f65', '#79422e'];
    const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${names.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect x="3" y="4" width="250" height="56" rx="4" fill="${inks[i]}"/>
        <path d="M12 12h232M12 52h232" stroke="#d7b778" stroke-width="2"/>
        <text x="128" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 1 ? 25 : 29}" fill="#fff2cf">${name}</text>
      </g>`).join('')}
      <rect x="0" y="192" width="256" height="64" fill="#f2ead6"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 32 + 16} 203l10 13-10 13-10-13z" fill="#275e59"/>
        <path d="M${i * 32 + 12} 215l4-6 4 6-4 6z" fill="#c39a50"/>
        <circle cx="${i * 32 + 16}" cy="241" r="3" fill="#a96b48"/>`).join('')}
    </svg>`;
    const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#e8dfcb"/>
      ${[1, 2, 3].map((n, i) => `<g transform="translate(${i * 80} 0)">
        <rect x="2" y="2" width="76" height="32" rx="4" fill="${inks[i]}"/>
        <text x="40" y="26" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#fff2cf">12-${n}</text>
      </g>`).join('')}
      <rect x="1" y="41" width="62" height="30" rx="3" fill="#eee5d0"/>
      <text x="32" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#27534c">우편</text>
      <rect x="65" y="41" width="94" height="30" rx="3" fill="#eee5d0"/>
      <text x="112" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#27534c">분리수거</text>
      <rect x="161" y="41" width="94" height="30" fill="#eee5d0"/>
      <text x="208" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#70482f">별채</text>
      <g transform="translate(0 80)"><rect width="128" height="128" fill="#b9bab0"/>
        <circle cx="64" cy="64" r="55" fill="#58605b"/>
        <g fill="#aab3ab">${[0, 120, 240].map(a => `<path d="M64 63C33 50 28 14 55 18C83 19 75 44 64 63" transform="rotate(${a} 64 64)"/>`).join('')}</g>
        ${[18, 30, 42, 54].map(r => `<circle cx="64" cy="64" r="${r}" fill="none" stroke="#d1d1bf" stroke-width="2"/>`).join('')}
        <path d="M9 64h110M64 9v110" stroke="#d1d1bf" stroke-width="3"/><circle cx="64" cy="64" r="8" fill="#d1d1bf"/>
      </g>
      <g transform="translate(128 80)"><rect width="128" height="128" fill="#b9bab0"/>
        ${Array.from({ length: 10 }, (_, i) => `<path d="M13 ${19 + i * 10}h102" stroke="#64706a" stroke-width="4"/>`).join('')}
        <rect x="80" y="4" width="30" height="8" fill="#346d61"/>
      </g>
      <text x="128" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#27534c">어서 오세요</text>
    </svg>`;
    return [await drawing(signs, 256, 256), await drawing(labels, 256, 256),
      await woodTexture('oak', { size: 128, seed: 440, marks: false })];
  })();
}
