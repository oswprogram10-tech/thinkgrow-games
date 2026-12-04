import { PALETTE as P, drawing, woodTexture, concreteTexture } from '../../style.mjs';

export const REGIONS = {
  sign08a: [0, 0, 512, 64], sign08b: [0, 64, 512, 64], sign09a: [0, 128, 512, 64], sign09b: [0, 192, 512, 64],
  bay1: [0, 0, 64, 40], bay2: [64, 0, 64, 40], bay3: [128, 0, 64, 40], safety: [192, 0, 64, 40],
  number08a: [0, 40, 64, 32], number08b: [64, 40, 64, 32], number09a: [128, 40, 64, 32], number09b: [192, 40, 64, 32],
  bonded: [0, 72, 128, 56], cold: [128, 72, 128, 56],
  ledger: [0, 128, 128, 64], screen: [128, 128, 128, 64],
  parcel: [0, 192, 64, 32], recycle: [64, 192, 64, 32], staff: [128, 192, 64, 32], open: [192, 192, 64, 32],
  fragile: [0, 224, 64, 32], snow: [64, 224, 64, 32], hours: [128, 224, 128, 32],
};

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
let promise;
export function sharedTextures() {
  return promise ||= (async () => {
    const font = 'WenQuanYi Zen Hei, sans-serif';
    const signs = [
      ['보세창고', '수입 화물 · 통관 보관', '#376d64', P.mint],
      ['보세창고', '확장 물류동 · 수출입 화물', '#465c79', P.peach],
      ['냉장물류창고', '신선 물류 · 저온 보관', '#3e6e7e', P.sky],
      ['냉장물류창고', '확장 냉장동 · 콜드체인', '#46617d', P.mint],
    ];
    const big = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="${font}">
      ${signs.map(([title, sub, bg, accent], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${bg}"/><rect x="4" y="4" width="504" height="56" rx="2" fill="none" stroke="${hex(accent)}" stroke-width="2"/>
        ${i < 2 ? `<path d="M24 22 45 13 66 22V44L45 53 24 44ZM24 22 45 32 66 22M45 32V53M34 18 55 28" fill="none" stroke="${hex(P.butter)}" stroke-width="2.5"/>` :
          `<path d="M45 12V53M27 22 63 43M27 43 63 22M39 17 45 23 51 17M39 48 45 42 51 48M29 29 36 28 35 20M55 44 54 36 62 35" stroke="${hex(P.mint)}" stroke-width="2.5" fill="none"/>`}
        <text x="290" y="31" text-anchor="middle" font-size="29" font-weight="bold" fill="${hex(P.ivory)}">${title}</text>
        <text x="290" y="51" text-anchor="middle" font-size="13.5" fill="${hex(accent)}">${sub}</text>
      </g>`).join('')}
    </g></svg>`;
    const small = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="${font}" text-anchor="middle">
      <rect width="256" height="256" fill="${hex(P.cream)}"/>
      ${['01', '02', '03', '안전'].map((t, i) => `<rect x="${i * 64}" y="0" width="64" height="40" fill="${hex(P.butter)}"/><text x="${i * 64 + 32}" y="29" font-size="${i < 3 ? 28 : 20}" font-weight="bold" fill="#38576a">${t}</text>`).join('')}
      ${['8-1', '8-2', '9-1', '9-2'].map((t, i) => `<rect x="${i * 64 + 2}" y="42" width="60" height="28" rx="3" fill="#49677e"/><text x="${i * 64 + 32}" y="63" font-size="22" fill="${hex(P.ivory)}">${t}</text>`).join('')}
      <rect x="2" y="74" width="124" height="52" rx="3" fill="${hex(P.butter)}"/><text x="64" y="95" font-size="18" fill="#5c6260">통관 화물</text><text x="64" y="115" font-size="13" fill="#5c6260">보세구역 · 출입관리</text>
      <rect x="130" y="74" width="124" height="52" rx="3" fill="${hex(P.sky)}"/><text x="192" y="96" font-size="19" fill="#3f6177">냉장 보관</text><text x="192" y="116" font-size="15" fill="#3f6177">0 ~ 5°C</text>
      <rect x="2" y="130" width="124" height="60" fill="${hex(P.ivory)}"/><text x="64" y="146" font-size="13" fill="#456e70">물류 관리 일지</text><path d="M10 153H118M10 164H118M10 176H118M35 150V183M77 150V183" stroke="#90b4a6" stroke-width="1.5"/><path d="M44 160h23m18 12h26" stroke="#bd9670" stroke-width="3"/>
      <rect x="130" y="130" width="124" height="60" fill="#364e65"/><text x="192" y="148" font-size="12" fill="${hex(P.sky)}">온도 관리</text><text x="167" y="176" font-size="23" fill="${hex(P.mint)}">3.0°</text><path d="M201 175 208 165 215 169 222 158 230 163 240 152" fill="none" stroke="${hex(P.butter)}" stroke-width="2"/>
      <text x="32" y="212" font-size="13" fill="#596465">검수완료</text><text x="96" y="212" font-size="14" fill="#3c7765">재활용</text><text x="160" y="212" font-size="13" fill="#49677e">직원전용</text><text x="224" y="212" font-size="13" fill="#3c7765">업무중</text>
      <path d="M13 230h6v11q0 5 5 5t5-5v-11h6m-11 15v7m-8 0h16" stroke="#89724f" stroke-width="2" fill="none"/>
      <path d="M96 228v24m-10-18 20 12m-20 0 20-12" stroke="#497c92" stroke-width="2"/>
      <text x="192" y="245" font-size="13" fill="#49677e">운영 09:00 ~ 18:00</text>
    </g></svg>`;
    return [await drawing(big, 512, 256), await drawing(small, 256, 256),
      await woodTexture('oak', { size: 128, marks: false }),
      await concreteTexture(P.sand, { size: 128, joint: 0 })];
  })();
}

export function label(face, M, key, u, y, out, w, h) {
  const big = key.startsWith('sign'), p = face.pane(big ? M.sign : M.labels, u, y, out, w, h);
  const [x, v, tw, th] = REGIONS[key], width = big ? 512 : 256;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * th) / 256 : (x + n * tw) / width);
  return p;
}
