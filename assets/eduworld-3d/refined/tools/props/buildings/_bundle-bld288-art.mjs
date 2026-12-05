import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// Every variant embeds the same five images; each sign uses a different atlas cell.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['조립컴퓨터', '전문점', '맞춤 조립 · 꼼꼼한 수리', '#294b62', false],
        ['스마트홈', '기기점', '우리 집을 더 편리하게', '#2d6155', true],
        ['조립컴퓨터', '전문점', '업그레이드 · 조립 · 수리', '#49466c', false],
        ['스마트홈', '기기점', '기기 체험 · 설치 상담', '#426344', true],
      ].map(([a, b, sub, bg, home], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        ${home ? '<path d="M16 60L41 37L66 60V87H49V70H34V87H20V60" fill="none" stroke="#f2ead6" stroke-width="5"/><path d="M25 29Q41 14 57 29M32 36Q41 28 50 36" fill="none" stroke="#ceb070" stroke-width="4"/>' : '<rect x="16" y="37" width="49" height="37" rx="3" fill="none" stroke="#f2ead6" stroke-width="5"/><path d="M41 74V86M26 88H56" fill="none" stroke="#f2ead6" stroke-width="5"/><path d="M25 61L34 51L43 59L56 46" fill="none" stroke="#ceb070" stroke-width="3"/>'}
        <text x="161" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#fff3d2">${a}</text>
        <text x="161" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" fill="#fff3d2">${b}</text>
        <path d="M80 89H239" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-81', '10-82', '10-91', '10-92'].map((n, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#294b62' : '#2d6155'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d2">${n}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="32" rx="3" fill="#2d6155"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d2">영업중 10–19시</text>
      <text x="128" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#294b62">직원 출입구</text>
      <rect x="2" y="132" width="124" height="58" rx="3" fill="#294b62"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">조립 · 수리</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e6d4ac">맞춤 PC 상담</text>
      <rect x="130" y="132" width="124" height="58" rx="3" fill="#2d6155"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">스마트 생활</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e6d4ac">연결 · 설치 상담</text>
      <rect x="2" y="194" width="124" height="28" rx="3" fill="#294b62"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d2">종이</text>
      <rect x="130" y="194" width="124" height="28" rx="3" fill="#2d6155"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d2">재활용</text>
      <text x="64" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#294b62">수리 접수</text>
      <text x="192" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#2d6155">체험 환영</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 128, rows: 5, seed: 288 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 288 }),
    woodTexture('oak', { size: 128, marks: false, seed: 288 }),
  ]);
}
