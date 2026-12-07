import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function clinicTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[0, 1, 2, 3].map(i => {
        const x = (i % 2) * 256, y = Math.floor(i / 2) * 128, ear = i > 1;
        const bg = i % 2 ? '#235f60' : '#315b49';
        return `<g transform="translate(${x},${y})">
          <rect width="256" height="128" rx="5" fill="${bg}"/>
          <rect x="4" y="4" width="248" height="120" rx="3" fill="none" stroke="#d8cc98" stroke-width="2"/>
          <path d="M27 36h15v18h18v15H42v18H27V69H9V54h18Z" fill="#fff1cc"/>
          <text x="153" y="58" font-family="WenQuanYi Zen Hei" font-size="${ear ? 31 : 36}" font-weight="bold" text-anchor="middle" fill="#fff5d5">${ear ? '이비인후과' : '안과의원'}</text>
          <text x="153" y="86" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="#e5e8bc">${ear ? '의원 · 귀 코 목' : '눈 건강 · 시력 검사'}</text>
          <path d="M75 101h159" stroke="#b6c997" stroke-width="2"/>
          <text x="153" y="117" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="#f5eac8">동네 주치의 · ${i % 2 ? '2층 진료실' : '1층 진료실'}</text>
        </g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0d1"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#23584e">
        <rect x="2" y="2" width="124" height="44" rx="4" fill="#265c52"/>
        <text x="64" y="31" font-size="25" fill="#fff0c7">15-05</text>
        <rect x="130" y="2" width="124" height="44" rx="4" fill="#265c52"/>
        <text x="192" y="31" font-size="25" fill="#fff0c7">15-06</text>
        <text x="64" y="69" font-size="21">진료중</text><text x="192" y="69" font-size="20">직원 출입문</text>
        <rect x="4" y="85" width="120" height="92" rx="3" fill="#f8e8be" stroke="#4e8878" stroke-width="3"/>
        <text x="64" y="107" font-size="18">진료 안내</text><text x="64" y="131" font-size="14">평일 09:00–18:00</text>
        <text x="64" y="152" font-size="14">토요일 오전 진료</text><text x="64" y="169" font-size="12">점심 13:00–14:00</text>
        <rect x="132" y="85" width="120" height="92" fill="#fff8dd" stroke="#609388" stroke-width="2"/>
        <text x="192" y="110" font-size="23">E</text><text x="192" y="131" font-size="18">E C E</text>
        <text x="192" y="150" font-size="14">C E C E</text><text x="192" y="166" font-size="10">E C E C E</text>
        <text x="64" y="200" font-size="20">분리수거</text><text x="192" y="200" font-size="20">대기 의자</text>
        <text x="64" y="228" font-size="20">시력 · 안저 검사</text><text x="192" y="228" font-size="20">청력 · 코 · 목</text>
        <text x="64" y="250" font-size="15">눈을 소중히</text><text x="192" y="250" font-size="15">편안한 숨소리</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 251, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="128" fill="#fff0cc"/>
      <g fill="none" stroke="#2b685c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M13 57Q64 6 115 57Q64 108 13 57Z"/>
        <circle cx="64" cy="57" r="20" fill="#75bca7"/><circle cx="64" cy="57" r="7" fill="#2b685c"/>
        <path d="M167 56V41C167 5 224 4 224 41C224 61 207 66 203 79C198 99 175 101 170 83"/>
        <path d="M181 49C179 27 210 24 210 43C210 55 192 54 192 70"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle" fill="#2b685c">
        <text x="64" y="119">눈 건강</text><text x="192" y="119">귀 · 코 · 목</text>
      </g>
    </svg>`, 256, 128),
  ]);
}
