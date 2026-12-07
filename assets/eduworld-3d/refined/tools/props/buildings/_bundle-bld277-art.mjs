import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['상품촬영', '상품촬영', '영상편집', '영상편집'].map((title, i) => {
        const x = i % 2 * 256, y = Math.floor(i / 2) * 128, bg = ['#2b6556', '#344e72', '#38685e', '#514871'][i];
        return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${bg}"/>
          <rect x="5" y="5" width="246" height="118" rx="6" fill="none" stroke="#e9cd92" stroke-width="2"/>
          <rect x="17" y="45" width="61" height="40" rx="5" fill="#fff1cf"/><rect x="25" y="36" width="20" height="10" rx="2" fill="#fff1cf"/>
          <circle cx="49" cy="65" r="17" fill="${bg}"/><circle cx="49" cy="65" r="11" fill="#91ccba"/><circle cx="54" cy="60" r="4" fill="#fff1cf"/>
          <text x="169" y="51" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" text-anchor="middle" fill="#fff2d2">${title}</text>
          <text x="169" y="88" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="#fff2d2">스튜디오</text>
          <text x="169" y="111" font-family="sans-serif" font-size="12" letter-spacing="3" text-anchor="middle" fill="#e9cd92">${i < 2 ? 'PHOTO' : 'FILM · EDIT'}</text></g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d1"/>
      ${['06-1', '06-2', '07-1', '07-2'].map((t, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 40})"><rect x="2" y="2" width="124" height="36" rx="4" fill="#344e62"/><text x="64" y="29" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="#fff1d1">${t}</text></g>`).join('')}
      <rect x="2" y="82" width="252" height="42" rx="4" fill="#2b6556"/>
      <text x="128" y="112" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="#fff1d1">예약제 · 영업중</text>
      <text x="128" y="152" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="#344e62">직원 출입구</text>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1d1">
        <rect x="2" y="168" width="124" height="64" rx="4" fill="#2b6556"/><text x="64" y="193" font-size="21">제품 · 소품</text><text x="64" y="218" font-size="21">촬영 상담</text>
        <rect x="130" y="168" width="124" height="64" rx="4" fill="#514871"/><text x="192" y="193" font-size="21">영상 · 자막</text><text x="192" y="218" font-size="21">편집 상담</text>
      </g>
      <text x="64" y="251" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="#344e62">분리수거</text>
      <text x="192" y="251" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="#344e62">촬영 중</text>
    </svg>`, 256, 256),
    // A nearly neutral multiplier retains the original slate colour. Soft joints
    // read as roof courses without the earlier high-contrast shingle mottling.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="rgb(${P.white.join(',')})"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 32 + 31}H256" fill="none" stroke="#e4e8e5" stroke-width="1.5"/>
        <path d="M${i % 2 * 32} ${i * 32}v31m64 -31v31m64 -31v31m64 -31v31m64 -31v31" fill="none" stroke="#ebeeeb" stroke-width="1"/>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 277 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#233a49"/>
      <g transform="translate(0 0)"><rect x="5" y="5" width="118" height="114" rx="3" fill="#d6bc95"/><rect x="16" y="16" width="96" height="76" fill="#9dcfc1"/><path d="M16 78 L42 42 L64 64 L83 35 L112 78Z" fill="#3b8274"/><circle cx="93" cy="32" r="9" fill="#fff0b9"/><rect x="31" y="99" width="68" height="7" fill="#fff2cf"/></g>
      <g transform="translate(128 0)"><rect x="5" y="5" width="118" height="114" rx="3" fill="#d6bc95"/><rect x="16" y="16" width="96" height="76" fill="#ddd1e9"/><path d="M16 78 L43 48 L69 63 L93 31 L112 78Z" fill="#8173a6"/><circle cx="37" cy="33" r="9" fill="#fff0b9"/><rect x="31" y="99" width="68" height="7" fill="#fff2cf"/></g>
      <g transform="translate(0 128)"><rect x="8" y="8" width="240" height="112" rx="4" fill="#213947"/><rect x="16" y="16" width="120" height="52" fill="#8ec7bb"/><path d="M20 61L56 28L91 54L116 32L131 61Z" fill="#397c70"/><path d="M145 20H230M145 31H216M145 42H233M145 53H211" stroke="#a2b3c0" stroke-width="4"/><rect x="16" y="77" width="224" height="7" fill="#5c96a3"/><rect x="20" y="89" width="55" height="7" fill="#d1a8b6"/><rect x="80" y="89" width="94" height="7" fill="#aeacd1"/><rect x="179" y="89" width="55" height="7" fill="#e2c282"/><rect x="31" y="101" width="111" height="7" fill="#76bda6"/><path d="M98 73V113" stroke="#f5e0ab" stroke-width="2"/></g>
    </svg>`, 256, 256),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 277 }),
  ]);
}
