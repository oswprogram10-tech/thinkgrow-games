import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['#315f55', '#304f61'].map((c, i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${c}"/>
        <rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="#dec18b" stroke-width="3"/>
        <path d="M23 49H38L44 38H63L68 49H82V88H23Z" fill="#f2ead6"/>
        <circle cx="53" cy="68" r="17" fill="${c}"/><circle cx="53" cy="68" r="11" fill="#8fc4b5"/>
        <path d="M27 27L32 33M73 27L69 34M82 39L90 36" stroke="#dec18b" stroke-width="4"/>
        <text x="296" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="#fff2d5">이벤트 기획사무소</text>
        <text x="295" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#e4d3a6">${i ? '행사 · 전시 · 공간 연출' : '우리 동네의 특별한 하루'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['21-10A', '21-10B'].map((t, i) => `<rect x="${i * 128 + 3}" y="3" width="122" height="30" rx="3" fill="${i ? '#304f61' : '#315f55'}"/><text x="${i * 128 + 64}" y="26" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${t}</text>`).join('')}
      <rect x="3" y="39" width="250" height="33" rx="4" fill="#315f55"/>
      <text x="128" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2d5">상담중 · 어서오세요</text>
      <text x="128" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#304f61">직원 출입구</text>
      <rect x="3" y="108" width="250" height="64" rx="5" fill="#315f55"/>
      <text x="128" y="135" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff2d5">행사 기획 상담</text>
      <text x="128" y="161" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#dec18b">축제 · 기념일 · 작은 전시</text>
      <text x="64" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315f55">종이</text>
      <text x="192" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#304f61">재활용</text>
      <rect x="3" y="212" width="250" height="41" fill="#304f61"/>
      <text x="128" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2d5">오늘도 설레는 준비</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 279 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 279 }),
    woodTexture('walnut', { size: 128, marks: false, seed: 279 }),
  ]);
}
