import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';

export const REGIONS = {
  dogA: [0, 0, 512, 128], dogB: [0, 128, 512, 128],
  homeA: [0, 256, 512, 128], homeB: [0, 384, 512, 128],
  address0: [0, 0, 128, 32], address1: [128, 0, 128, 32],
  address2: [0, 32, 128, 32], address3: [128, 32, 128, 32],
  open: [0, 64, 256, 36], staff: [0, 100, 256, 36],
  dogMenu: [0, 136, 128, 72], homeMenu: [128, 136, 128, 72],
  dogMail: [0, 208, 128, 48], homeMail: [128, 208, 128, 48],
  dog: [0, 0, 128, 128], schedule: [128, 0, 128, 128],
  basket: [0, 128, 128, 128], cleaning: [128, 128, 128, 128],
};

// Every model embeds these same six images, including both service identities.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['#386847', '반려견 유치원', '놀이 · 산책 · 따뜻한 돌봄', true],
        ['#285b66', '반려견 유치원', '놀이학교 · 하루 돌봄', true],
        ['#345775', '가사서비스 접수소', '청소 · 정리 · 살림 상담', false],
        ['#735168', '가사서비스 접수소', '우리 동네 살림 도우미', false],
      ].map(([bg, name, sub, dog], i) => `<g transform="translate(0,${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#ceb070" stroke-width="3"/>
        ${dog
          ? '<ellipse cx="52" cy="72" rx="17" ry="14" fill="#f2ead6"/><ellipse cx="31" cy="49" rx="8" ry="11" fill="#f2ead6"/><ellipse cx="49" cy="39" rx="8" ry="11" fill="#f2ead6"/><ellipse cx="69" cy="43" rx="8" ry="11" fill="#f2ead6"/><ellipse cx="82" cy="60" rx="8" ry="11" fill="#f2ead6"/>'
          : '<path d="M22 65L56 32L90 65V99H22Z" fill="#f2ead6"/><path d="M45 99V76H68V99Z" fill="#b2decd"/><path d="M83 25V43M74 34H92" stroke="#ceb070" stroke-width="5" stroke-linecap="round"/>'}
        <text x="302" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${dog ? 54 : 44}" fill="#f8f4e8">${name}</text>
        <path d="M117 81H489" stroke="#ceb070" stroke-width="2"/>
        <text x="302" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8f4e8"/>
      ${['16-9A', '16-9B', '16-10A', '16-10B'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${['#386847', '#285b66', '#345775', '#735168'][i]}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#f8f4e8">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="32" rx="3" fill="#386e65"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f8f4e8">영업중 09–18시</text>
      <text x="128" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#345775">직원 출입구</text>
      ${[['#386847', '놀이 · 산책', '등원 상담'], ['#345775', '청소 · 정리', '방문 예약']].map(([bg, a, b], i) => `<g transform="translate(${i * 128},136)"><rect x="3" y="3" width="122" height="66" rx="5" fill="${bg}"/><text x="64" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f8f4e8">${a}</text><text x="64" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f0dea0">${b}</text></g>`).join('')}
      <text x="64" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#386847">등원 안내</text>
      <text x="192" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#345775">상담 접수</text>
      <path d="M10 247H118M138 247H246" stroke="#ceb070" stroke-width="3"/>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#99c6b7"/>
      <g><ellipse cx="64" cy="110" rx="48" ry="10" fill="#b0d0e0"/>
        <ellipse cx="64" cy="88" rx="31" ry="22" fill="#d6b890"/><circle cx="64" cy="53" r="26" fill="#ead2a6"/>
        <ellipse cx="41" cy="53" rx="10" ry="24" fill="#966c4e"/><ellipse cx="87" cy="53" rx="10" ry="24" fill="#966c4e"/>
        <circle cx="55" cy="52" r="3.5" fill="#353e3b"/><circle cx="74" cy="52" r="3.5" fill="#353e3b"/>
        <ellipse cx="64" cy="65" rx="6" ry="4" fill="#353e3b"/><path d="M64 70V78" stroke="#353e3b" stroke-width="3"/>
        <rect x="44" y="78" width="40" height="7" rx="3" fill="#ce9678"/>
      </g>
      <g transform="translate(128,0)"><rect x="12" y="10" width="104" height="108" rx="5" fill="#f8f4e8"/>
        <rect x="12" y="10" width="104" height="26" fill="#386847"/>
        <text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f8f4e8">오늘의 놀이</text>
        <path d="M24 50H100M24 73H91M24 96H103" stroke="#ceb070" stroke-width="5"/>
        <circle cx="31" cy="50" r="5" fill="#b0d0e0"/><circle cx="31" cy="73" r="5" fill="#ecc0c4"/><circle cx="31" cy="96" r="5" fill="#b2decd"/>
      </g>
      <g transform="translate(0,128)"><path d="M15 61H111L103 113H24Z" fill="#d6b890"/>
        <path d="M28 66L35 107M47 66L49 108M65 66V108M83 66L80 108M101 66L93 108" stroke="#966c4e" stroke-width="3"/>
        <rect x="24" y="43" width="75" height="20" rx="5" fill="#b0d0e0"/><rect x="30" y="28" width="63" height="18" rx="4" fill="#f2ead6"/>
        <rect x="43" y="13" width="49" height="18" rx="4" fill="#ecc0c4"/>
      </g>
      <g transform="translate(128,128)"><path d="M15 93H113L105 115H23Z" fill="#b0d0e0"/>
        <path d="M35 88V39H57V88Z" fill="#b2decd"/><path d="M37 39V28H60V37H52" stroke="#345775" stroke-width="7" fill="none"/>
        <rect x="32" y="61" width="29" height="17" rx="3" fill="#f8f4e8"/>
        <path d="M75 91V49H96V91Z" fill="#ecc0c4"/><path d="M78 49V37H94V49" fill="#345775"/>
        <rect x="71" y="69" width="29" height="12" rx="2" fill="#f8f4e8"/>
        <path d="M108 18V39M98 28H118" stroke="#ceb070" stroke-width="5"/>
      </g>
    </svg>`, 256, 256),
    // Almost-white modulation lets the original slate material supply its colour.
    // Fine courses replace the first pass's overly dark, broad shingle pattern.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#ffffff"/>
      ${Array.from({ length: 8 }, (_, row) => `<path d="M0 ${row * 32 + .5}H256" stroke="#eeeeec" stroke-width="1"/>
        ${Array.from({ length: 5 }, (_, col) => `<path d="M${col * 64 + (row % 2 ? 32 : 0)} ${row * 32 + 1}v31" stroke="#f3f3f1" stroke-width=".8"/>`).join('')}`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 269 }),
    tileTexture(P.cream, { size: 128, count: 5, grout: P.sand, seed: 269 }),
  ]);
}
