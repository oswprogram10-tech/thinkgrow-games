import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// All four buildings use these same four embedded images.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['버스 운전원 휴게동', '버스 운전원 휴게동', '버스 운행관리동', '버스 운행관리동'].map((name, i) => {
        const y = i * 64, bg = i % 2 ? '#253e59' : '#28564a';
        return `<g transform="translate(0 ${y})">
          <rect width="512" height="64" fill="${bg}"/>
          <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#e8ce91" stroke-width="2"/>
          <rect x="16" y="12" width="44" height="34" rx="6" fill="#f6eacb"/>
          <rect x="21" y="16" width="34" height="16" rx="2" fill="#76aea0"/>
          <path d="M24 16V32M40 16V32" stroke="${bg}" stroke-width="2"/>
          <circle cx="26" cy="43" r="3" fill="${bg}"/><circle cx="50" cy="43" r="3" fill="${bg}"/>
          <rect x="20" y="47" width="7" height="5" fill="#e8ce91"/><rect x="49" y="47" width="7" height="5" fill="#e8ce91"/>
          <text x="284" y="35" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="39" fill="#fff2ce">${name}</text>
          <text x="283" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#e8ce91">${i < 2 ? (i % 2 ? '기사님 쉼터 · 휴식과 건강' : '안전 운행은 충분한 휴식부터') : (i % 2 ? '종합 배차 · 실시간 운행 관제' : '배차 안내 · 안전 운행 관리')}</text>
        </g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fbebca"/>
      ${['04-1', '04-2', '05-1', '05-2'].map((n, i) => `<rect x="${i * 64 + 2}" y="2" width="60" height="28" rx="3" fill="${i % 2 ? '#253e59' : '#28564a'}"/><text x="${i * 64 + 32}" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0c7">${n}</text>`).join('')}
      <rect x="2" y="34" width="124" height="28" rx="3" fill="#28564a"/>
      <rect x="130" y="34" width="124" height="28" rx="3" fill="#253e59"/>
      <text x="64" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0c7">운전원 전용</text>
      <text x="192" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0c7">운행 관리</text>
      <rect x="3" y="67" width="122" height="42" fill="#f1d99e"/>
      <text x="64" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#28564a">충분한 휴식</text>
      <text x="64" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#28564a">안전한 운행</text>
      <rect x="131" y="67" width="122" height="42" fill="#d4e2cd"/>
      <text x="192" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#253e59">배차 안내</text>
      <text x="192" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#253e59">운행 상담</text>
      <rect x="3" y="115" width="122" height="34" fill="#28564a"/>
      <rect x="131" y="115" width="122" height="34" fill="#253e59"/>
      <text x="64" y="139" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0c7">종이</text>
      <text x="192" y="139" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0c7">일반</text>
      <rect x="4" y="154" width="120" height="52" rx="3" fill="#354643"/>
      <text x="64" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0c7">쉼 · 물 · 커피</text>
      <rect x="15" y="181" width="26" height="13" rx="3" fill="#dcae73"/>
      <rect x="51" y="181" width="26" height="13" rx="3" fill="#9abda8"/>
      <rect x="87" y="181" width="26" height="13" rx="3" fill="#b8c8dd"/>
      <rect x="132" y="154" width="120" height="52" rx="3" fill="#253e59"/>
      <text x="192" y="171" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff0c7">운행 현황</text>
      <path d="M143 180H240M143 190H240M143 200H240M169 178V201M208 178V201" stroke="#789997" stroke-width="1"/>
      <text x="155" y="188" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#fff0c7">01</text>
      <text x="189" y="188" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#b7e4bd">06:30</text>
      <text x="225" y="188" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="#fff0c7">운행</text>
      <text x="155" y="199" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#fff0c7">02</text>
      <text x="189" y="199" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#b7e4bd">06:45</text>
      <text x="225" y="199" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="#fff0c7">대기</text>
      <rect x="3" y="211" width="122" height="42" rx="3" fill="#28564a"/>
      <text x="64" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0c7">직원 출입구</text>
      <rect x="131" y="211" width="122" height="42" rx="3" fill="#253e59"/>
      <text x="192" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0c7">안전 제일</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 346 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 346 }),
  ]);
}
