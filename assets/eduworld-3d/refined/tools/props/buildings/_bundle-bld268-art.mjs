import { PALETTE as P, drawing, roofTexture, woodTexture, tileTexture } from '../../style.mjs';

// Identical image bytes are shared by the clinic and both pet-hotel variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
      ${[
        ['#295c52', '동물병원', '건강검진 · 예방접종', true],
        ['#386847', '반려동물 호텔', '편안한 쉼 · 따뜻한 돌봄', false],
        ['#284f58', '반려동물 호텔', '호텔 · 놀이방 · 하루 돌봄', false],
      ].map(([bg, name, sub, clinic], i) => `<g transform="translate(0,${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="#ceb070" stroke-width="3"/>
        ${clinic
          ? '<path d="M49 28H73V48H93V72H73V92H49V72H29V48H49Z" fill="#f8f4e8"/>'
          : '<path d="M27 86L59 28L91 86Z" fill="#f8f4e8"/><circle cx="83" cy="36" r="13" fill="#ceb070"/><path d="M46 86V66Q60 48 73 66V86Z" fill="#b2decd"/>'}
        <text x="303" y="68" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${clinic ? 64 : 49}" fill="#f8f4e8">${name}</text>
        <text x="303" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 384),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8f4e8"/>
      ${['16-7', '16-8', '16-8B'].map((t, i) => `<rect x="${i * 85 + 2}" y="2" width="81" height="30" rx="4" fill="${i === 1 ? '#386847' : '#284f58'}"/><text x="${i * 85 + 42}" y="25" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#f8f4e8">${t}</text>`).join('')}
      <rect x="2" y="36" width="252" height="40" rx="4" fill="#295c52"/>
      <text x="128" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#f8f4e8">영업중 09–20시</text>
      <text x="128" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#284f58">직원 출입구</text>
      <rect x="3" y="122" width="122" height="60" rx="5" fill="#295c52"/>
      <text x="64" y="147" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f8f4e8">건강검진</text>
      <text x="64" y="171" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f0dea0">예방접종</text>
      <rect x="131" y="122" width="122" height="60" rx="5" fill="#284f58"/>
      <text x="192" y="147" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f8f4e8">호텔 · 돌봄</text>
      <text x="192" y="171" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f0dea0">산책 · 놀이</text>
      <text x="64" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#295c52">진료 안내</text>
      <text x="192" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#284f58">예약 상담</text>
      <path d="M9 231H119M137 231H247M9 244H111M137 244H239" stroke="#ceb070" stroke-width="4"/>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#94c6b5"/>
      <g><ellipse cx="64" cy="109" rx="49" ry="13" fill="#b0d0e0"/>
        <ellipse cx="64" cy="84" rx="32" ry="23" fill="#d6b890"/><circle cx="64" cy="53" r="26" fill="#d6b890"/>
        <ellipse cx="41" cy="52" rx="10" ry="22" fill="#966c4e"/><ellipse cx="87" cy="52" rx="10" ry="22" fill="#966c4e"/>
        <circle cx="55" cy="52" r="3.5" fill="#353e3b"/><circle cx="74" cy="52" r="3.5" fill="#353e3b"/>
        <ellipse cx="64" cy="64" rx="6" ry="4" fill="#353e3b"/><path d="M64 70V78" stroke="#353e3b" stroke-width="3"/>
        <rect x="44" y="78" width="40" height="7" rx="3" fill="#ce9678"/>
      </g>
      <g transform="translate(128,0)"><ellipse cx="64" cy="108" rx="49" ry="13" fill="#ecc0c4"/>
        <path d="M35 80Q19 87 27 100H57" stroke="#5c708c" stroke-width="12" fill="none" stroke-linecap="round"/>
        <ellipse cx="66" cy="83" rx="29" ry="22" fill="#b0d0e0"/>
        <path d="M39 50L42 19L61 34L82 22L91 53Z" fill="#b0d0e0"/><circle cx="65" cy="54" r="27" fill="#b0d0e0"/>
        <path d="M45 43L46 30L55 39M76 39L82 31L85 45" fill="#ecc0c4"/>
        <path d="M50 54H57M73 54H80" stroke="#353e3b" stroke-width="4" stroke-linecap="round"/>
        <path d="M62 63L68 63L65 67Z" fill="#966c4e"/><path d="M47 67L30 64M47 72L30 75M82 67L99 64M82 72L99 75" stroke="#5c708c" stroke-width="2"/>
      </g>
      <g transform="translate(0,128)"><rect x="7" y="7" width="114" height="114" rx="8" fill="#f8f4e8"/>
        <path d="M53 21H75V42H96V64H75V85H53V64H32V42H53Z" fill="#386e65"/>
        <text x="64" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#284f58">건강한 하루</text>
      </g>
      <g transform="translate(128,128)"><rect x="7" y="7" width="114" height="114" rx="8" fill="#f8f4e8"/>
        <path d="M25 61L64 25L103 61V99H25Z" fill="#ce9678"/><path d="M49 99V77Q64 54 79 77V99Z" fill="#284f58"/>
        <circle cx="97" cy="29" r="10" fill="#ceb070"/>
      </g>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 268 }),
    woodTexture('oak', { size: 128, seed: 268, marks: false }),
    tileTexture(P.cream, { size: 128, count: 5, grout: P.sand, seed: 268 }),
  ]);
}
