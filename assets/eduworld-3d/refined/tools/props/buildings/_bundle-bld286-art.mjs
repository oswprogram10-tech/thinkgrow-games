import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// The five embedded images are identical in all four GLBs.
let shared;
export function bundleTextures() {
  const signs = [
    { name: '카메라가게', sub: '사진 · 필름 · 수리', color: '#315f55', audio: false },
    { name: '카메라가게', sub: '렌즈 · 인화 · 스튜디오', color: '#294e66', audio: false },
    { name: '음향기기가게', sub: '음반 · 스피커 · 수리', color: '#693d58', audio: true },
    { name: '음향기기가게', sub: '청음 · 오디오 · 상담', color: '#354969', audio: true },
  ];
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${signs.map((s, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${s.color}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#dec18b" stroke-width="2"/>
        ${s.audio
          ? '<rect x="15" y="24" width="29" height="49" rx="3" fill="none" stroke="#fff2d5" stroke-width="3"/><circle cx="29.5" cy="55" r="9" fill="none" stroke="#fff2d5" stroke-width="3"/><circle cx="29.5" cy="34" r="4" fill="#fff2d5"/>'
          : '<path d="M14 40H23L27 31H40L44 40H52V69H14Z" fill="none" stroke="#fff2d5" stroke-width="3"/><circle cx="33" cy="54" r="10" fill="none" stroke="#fff2d5" stroke-width="3"/><circle cx="33" cy="54" r="5" fill="#dec18b"/>'}
        <text x="${s.audio ? 150 : 153}" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${s.audio ? 29 : 33}" fill="#fff2d5">${s.name}</text>
        <path d="M18 81H238" stroke="#dec18b" stroke-width="1"/>
        <text x="128" y="107" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#eedcae">${s.sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-4A', '10-4B', '10-5A', '10-5B'].map((s, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="3" fill="${signs[i].color}"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff2d5">${s}</text>`).join('')}
      <rect x="3" y="67" width="250" height="31" rx="3" fill="#315f55"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d5">영업중 10–19시</text>
      <text x="128" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#344f69">직원 출입구</text>
      <rect x="3" y="132" width="122" height="58" rx="3" fill="#315f55"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">필름 현상</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#eedcae">카메라 수리</text>
      <rect x="131" y="132" width="122" height="58" rx="3" fill="#693d58"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff2d5">청음 환영</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#eedcae">오디오 수리</text>
      <rect x="3" y="195" width="122" height="27" rx="3" fill="#315f55"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">종이</text>
      <rect x="131" y="195" width="122" height="27" rx="3" fill="#344f69"/>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff2d5">재활용</text>
      <text x="64" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">사진 상담</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#693d58">오늘의 음반</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 286 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 286 }),
    woodTexture('oak', { size: 128, marks: false, seed: 286 }),
  ]);
}
