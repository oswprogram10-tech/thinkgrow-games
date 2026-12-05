import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

// All four clinics embed the same five images. Large walls and glass remain untextured.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['정형외과 의원', '관절 · 척추 진료', '#28594c'],
        ['정형외과 의원', '재활 · 물리치료', '#284f62'],
        ['피부과의원', '피부 진료 · 상담', '#526c46'],
        ['피부과의원', '피부 건강 · 케어', '#346748'],
      ].map(([title, sub, color], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${color}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#e4cd99" stroke-width="2"/>
        <path d="M33.7 18h25.6v30H85v30H59.3v30H33.7V78H8V48h25.7z" fill="#fff1c9"/>
        <text x="172" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="#fff1c9">${title.replace(/\s*의원$/, '')}</text>
        <text x="172" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#fff1c9">의원</text>
        <text x="172" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#e6ddb9">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7e6bb"/>
      ${['07-1', '07-2', '08-1', '08-2'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 40})"><rect x="3" y="3" width="122" height="34" rx="4" fill="#2b5760"/><text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#fff0c3">${t}</text></g>`).join('')}
      <rect x="2" y="82" width="252" height="37" rx="3" fill="#32684e"/>
      <text x="128" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff0cf">진료중 09–18시</text>
      <text x="64" y="142" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#30545c">직원 출입구</text>
      <text x="192" y="142" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#30545c">분리수거</text>
      <rect x="3" y="154" width="122" height="59" rx="3" fill="#d4e0ca"/>
      <text x="64" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#30574e">정형외과</text>
      <text x="64" y="200" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#30574e">물리치료실</text>
      <rect x="131" y="154" width="122" height="59" rx="3" fill="#ead5c6"/>
      <text x="192" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#5d5c45">피부과</text>
      <text x="192" y="200" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5d5c45">상담 · 진료</text>
      <text x="128" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#30545c">점심시간 13:00–14:00</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 8, seed: 252 }),
    woodTexture('oak', { size: 128, marks: false, seed: 252 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 252 }),
  ]);
}
