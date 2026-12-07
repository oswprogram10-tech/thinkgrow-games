import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

// Five shared images for all four clinics. Only the large sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['재활치료센터', '재활치료센터', '건강검진센터', '건강검진센터'].map((name, i) => {
        const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
        const bg = ['#356d5c', '#355972', '#3b6c68', '#495c7d'][i];
        const subtitle = ['물리 · 운동치료', '재활 · 도수치료', '건강한 하루의 시작', '종합검진 · 예약상담'][i];
        return `<g transform="translate(${x},${y})"><rect width="256" height="128" fill="${bg}"/>
          <rect x="4" y="4" width="248" height="120" rx="6" fill="none" stroke="#dec58f" stroke-width="2"/>
          <path d="M25 39H42V56H59V73H42V90H25V73H8V56H25Z" fill="#fff2d2"/>
          <text x="157" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="28" fill="#fff3d6">${name}</text>
          <path d="M68 77H242" stroke="#dec58f" stroke-width="1.5"/>
          <text x="156" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#f2dfb5">${subtitle}</text></g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['11-1', '11-2', '12-1', '12-2'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 36})"><rect x="2" y="2" width="124" height="32" rx="4" fill="#355972"/><text x="64" y="26" text-anchor="middle" font-family="sans-serif" font-size="25" fill="#fff3d6">${t}</text></g>`).join('')}
      <rect y="74" width="256" height="36" fill="#356d5c"/>
      <text x="128" y="100" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff3d6">진료중 09–18시</text>
      <text x="64" y="136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#355972">직원 출입구</text>
      <text x="192" y="136" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#355972">분리수거</text>
      <rect x="3" y="150" width="122" height="66" rx="4" fill="#dbe7db"/>
      <text x="64" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#356d5c">운동치료</text>
      <text x="64" y="201" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#356d5c">천천히 함께</text>
      <rect x="131" y="150" width="122" height="66" rx="4" fill="#dee4eb"/>
      <text x="192" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#355972">정기검진</text>
      <text x="192" y="201" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#355972">미리 챙겨요</text>
      <text x="128" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#355972">점심 12:30–13:30</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 254 }),
    woodTexture('oak', { size: 128, marks: false, seed: 254 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 254 }),
  ]);
}
