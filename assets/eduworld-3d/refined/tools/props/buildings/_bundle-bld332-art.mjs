import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The same five images are embedded in every member of this bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['지역특산품', '판매장', '우리 고장 · 정성 가득', '#507f70'],
        ['농협', '공동판매장', '농가의 정성을 함께', '#4b8057'],
        ['지역특산품', '판매장', '제철 선물 · 산지 직송', '#647d4c'],
        ['농협', '공동판매장', '우리 농산물 · 공동 직판', '#436b85'],
      ].map(([a, b, sub, bg], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#d4b777" stroke-width="2.5"/>
        <path d="M23 82L54 33M54 82L23 33" stroke="#f2ead6" stroke-width="7" stroke-linecap="square"/>
        <path d="M29 64L18 59M35 54L24 49M41 44L30 39M47 64L59 59M41 54L53 49M35 44L47 39" stroke="#e7ce99" stroke-width="4"/>
        <text x="157" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff2d5">${a}</text>
        <text x="157" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="#fff2d5">${b}</text>
        <path d="M73 91H238" stroke="#d4b777" stroke-width="1.5"/>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#e7ce99">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['22-61', '22-62', '22-71', '22-72'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="4" fill="${i < 2 ? '#315f55' : '#345e70'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff2d5">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="32" rx="4" fill="#315f55"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d5">영업중 09–19시</text>
      <text x="128" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#345e70">직원 출입구</text>
      <rect x="2" y="132" width="124" height="54" rx="3" fill="#315f55"/>
      <text x="64" y="153" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">지역 특산품</text>
      <text x="64" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e7ce99">꿀 · 차 · 선물</text>
      <rect x="130" y="132" width="124" height="54" rx="3" fill="#345e70"/>
      <text x="192" y="153" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff2d5">오늘의 농산물</text>
      <text x="192" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e7ce99">쌀 · 사과 · 채소</text>
      <text x="64" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">종이</text>
      <text x="192" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">재활용</text>
      <rect x="2" y="224" width="124" height="30" rx="3" fill="#fff5df"/>
      <rect x="130" y="224" width="124" height="30" rx="3" fill="#fff5df"/>
      <text x="64" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">산지 직송</text>
      <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">제철 농산물</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <g id="shop"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 0H10V104L4 110H0ZM128 0H118V104L124 110H128Z" fill="#f2ead6"/><path d="M15 56H113M15 103H113" stroke="#b58e58" stroke-width="5"/><path d="M20 108H108V128H20Z" fill="#c2aa7f"/></g>
        <g id="jar"><rect x="-7" y="-15" width="14" height="25" rx="4" fill="#c6a055"/><rect x="-8" y="-19" width="16" height="5" rx="1" fill="#6b8561"/><rect x="-5" y="-7" width="10" height="9" fill="#f2ead6"/></g>
        <g id="bag"><path d="M-9-20H9L13 10H-13Z" fill="#efe0b5"/><path d="M-8-19H8" stroke="#8caa89" stroke-width="3"/><rect x="-8" y="-8" width="16" height="11" fill="#608765"/><path d="M-4-3H4" stroke="#f2ead6" stroke-width="2"/></g>
        <g id="apple"><circle r="8" fill="#cf8165"/><path d="M0-7L1-13" stroke="#796248" stroke-width="2"/><path d="M1-11Q10-17 9-10Q5-6 1-11" fill="#6f8b60"/></g>
      </defs>
      <g><use href="#shop"/><use href="#jar" x="29" y="43"/><use href="#jar" x="53" y="43"/><use href="#jar" x="77" y="43"/><use href="#jar" x="101" y="43"/><rect x="23" y="75" width="33" height="24" rx="2" fill="#ad8571"/><rect x="25" y="80" width="29" height="5" fill="#f2ead6"/><rect x="72" y="70" width="29" height="29" rx="2" fill="#8fa6b0"/><path d="M86 71V98M73 85H100" stroke="#ead6a5" stroke-width="4"/></g>
      <g transform="translate(128,0)"><use href="#shop"/><use href="#bag" x="33" y="43"/><use href="#bag" x="64" y="43"/><use href="#bag" x="95" y="43"/><path d="M21 88H107V103H21Z" fill="#bf9964"/><use href="#apple" x="32" y="85"/><use href="#apple" x="52" y="84"/><use href="#apple" x="72" y="85"/><use href="#apple" x="92" y="84"/></g>
      <g transform="translate(0,128)"><use href="#shop"/><rect x="22" y="25" width="35" height="26" rx="2" fill="#9d9ab7"/><path d="M39 26V50M23 38H56" stroke="#edd6a7" stroke-width="3"/><rect x="76" y="28" width="27" height="23" rx="2" fill="#d6a37c"/><path d="M89 29V51M77 40H102" stroke="#f2ead6" stroke-width="3"/><use href="#jar" x="29" y="90"/><use href="#jar" x="52" y="90"/><rect x="75" y="76" width="28" height="23" fill="#74996f"/><path d="M79 79H99M79 86H99" stroke="#e8d7b7" stroke-width="2"/></g>
      <g transform="translate(128,128)"><use href="#shop"/><use href="#bag" x="32" y="43"/><use href="#bag" x="62" y="43"/><use href="#bag" x="94" y="43"/><path d="M21 89H107V103H21Z" fill="#bf9964"/><path d="M32 86L30 70M50 87L52 67M75 86L72 70M94 86L97 67" stroke="#597c51" stroke-width="6"/><path d="M31 75L22 69M51 73L61 65M73 76L63 68M96 74L105 65" stroke="#84a477" stroke-width="7"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 332 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 332 }),
  ]);
}
