import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

// Byte-identical images are shared by all four centres. Only the sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['노인주간', '보호센터', '함께하는 따뜻한 하루', '#315f55'],
        ['장애인주간', '이용센터', '함께 배우는 우리 동네', '#345e70'],
        ['노인주간', '보호센터', '건강 · 여가 · 맞춤 돌봄', '#465e43'],
        ['장애인주간', '이용센터', '일상 · 자립 · 문화 활동', '#514d70'],
      ].map(([a, b, sub, bg], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        <path d="M15 78L36 35L57 78Z" fill="#f2ead6"/>
        <circle cx="45" cy="41" r="8" fill="#ceb070"/>
        <text x="155" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" fill="#fff3d2">${a}</text>
        <text x="155" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#fff3d2">${b}</text>
        <path d="M73 90H239" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['16-31', '16-32', '16-41', '16-42'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 40})"><rect x="2" y="2" width="124" height="36" rx="4" fill="#345e70"/><text x="64" y="28" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff3d2">${t}</text></g>`).join('')}
      <rect x="2" y="82" width="252" height="35" rx="4" fill="#315f55"/>
      <text x="128" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">환영합니다 · 09–18시</text>
      <text x="128" y="143" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#345e70">직원 출입구</text>
      <g transform="translate(0,152)"><rect x="2" y="2" width="61" height="61" rx="7" fill="#345e70"/><circle cx="32" cy="14" r="5" fill="#f8f4e8"/><path d="M29 24V40H44L50 53M29 31H43M24 35A14 14 0 1 0 40 50" stroke="#f8f4e8" stroke-width="4" fill="none" stroke-linecap="round"/></g>
      <rect x="67" y="153" width="187" height="61" rx="4" fill="#fff5df"/>
      <text x="160" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#315f55">오늘의 프로그램</text>
      <text x="160" y="202" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#514d70">체조 · 만들기 · 산책</text>
      <text x="64" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">종이</text>
      <text x="192" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">재활용</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><g id="room"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 0H13V101L5 110H0ZM128 0H117V101L124 110H128Z" fill="#f2ead6"/><path d="M4 0V103M10 0V100M121 0V103" stroke="#deccb0" stroke-width="2"/><rect x="10" y="108" width="108" height="20" fill="#bca682"/></g></defs>
      <g><use href="#room"/><rect x="18" y="30" width="33" height="67" rx="2" fill="#967552"/><path d="M20 51H49M20 74H49M20 95H49" stroke="#e2c69a" stroke-width="3"/><path d="M25 34V48M32 32V48M40 35V48M46 33V48M25 55V70M34 55V70M43 54V70" stroke="#d7a482" stroke-width="5"/><rect x="69" y="68" width="36" height="34" rx="9" fill="#d8a18d"/><rect x="66" y="85" width="42" height="18" rx="5" fill="#efc2a8"/><path d="M70 104V112M103 104V112" stroke="#795c46" stroke-width="4"/><rect x="48" y="92" width="19" height="4" fill="#c49c68"/><path d="M53 95V111M62 95V111" stroke="#967552" stroke-width="3"/><path d="M51 89H61V83H51Z" fill="#f2ead6"/><path d="M56 82V78" stroke="#e4c17b" stroke-width="2"/></g>
      <g transform="translate(128,0)"><use href="#room"/><rect x="15" y="46" width="44" height="46" fill="#ceb58d"/><path d="M17 68H57M17 88H57" stroke="#957552" stroke-width="3"/><path d="M24 52V64M34 52V64M45 50V64" stroke="#e6b69e" stroke-width="6"/><rect x="41" y="92" width="66" height="6" rx="2" fill="#d4b080"/><path d="M45 98V115M103 98V115" stroke="#8b7155" stroke-width="4"/><path d="M50 89L63 84L72 90L61 93Z" fill="#f2ead6"/><rect x="79" y="82" width="10" height="10" fill="#ddae85"/><path d="M81 83L78 70M85 83V68M88 83L93 72" stroke="#637e73" stroke-width="2"/><rect x="77" y="99" width="22" height="6" fill="#b5a8ce"/><path d="M79 105V116M97 105V116" stroke="#6a7179" stroke-width="3"/></g>
      <g transform="translate(0,128)"><use href="#room"/><rect x="84" y="24" width="26" height="31" fill="#f2ead6"/><path d="M84 32H110" stroke="#c58b71" stroke-width="7"/><path d="M89 40H105M89 46H105" stroke="#b7a789" stroke-width="2"/><path d="M18 76H109M18 91H109" stroke="#b5905b" stroke-width="4"/><path d="M23 75V108M104 75V108" stroke="#78847e" stroke-width="4"/><circle cx="57" cy="100" r="15" fill="#b5a8ce"/><circle cx="85" cy="106" r="8" fill="#e6ba9c"/><path d="M39 66L45 61M39 66L33 61" stroke="#f2ead6" stroke-width="3"/></g>
      <g transform="translate(128,128)"><use href="#room"/><rect x="17" y="51" width="40" height="53" fill="#d7bc93"/><path d="M37 52V102M18 77H56" stroke="#9c835f" stroke-width="3"/><rect x="21" y="56" width="12" height="16" rx="2" fill="#b5a8ce"/><rect x="41" y="82" width="12" height="16" rx="2" fill="#e7b49a"/><path d="M65 104L108 104L116 120H59Z" fill="#a9baca"/><rect x="69" y="91" width="15" height="13" rx="4" fill="#e6ba9c"/><rect x="88" y="87" width="18" height="17" rx="5" fill="#b5a8ce"/><path d="M78 71V42M92 71V42M106 71V42" stroke="#e2cfac" stroke-width="2"/><circle cx="78" cy="69" r="6" fill="none" stroke="#c58b71" stroke-width="4"/><circle cx="92" cy="69" r="6" fill="none" stroke="#d9c076" stroke-width="4"/><circle cx="106" cy="69" r="6" fill="none" stroke="#849b80" stroke-width="4"/></g>
    </svg>`, 256, 256),
    roofTexture([111, 132, 140], { size: 128, rows: 6, seed: 266 }),
    woodTexture('oak', { size: 128, marks: false, seed: 266 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 266 }),
  ]);
}
