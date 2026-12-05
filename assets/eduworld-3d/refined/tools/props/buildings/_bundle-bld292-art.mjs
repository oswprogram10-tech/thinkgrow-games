import { drawing, woodTexture } from '../../style.mjs';

// The four studios embed identical images and select their own atlas cells.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['#255c49', '#235768', '#343c58', '#684052'].map((color, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="4" fill="${color}"/>
        <rect x="5" y="5" width="246" height="118" rx="3" fill="none" stroke="#e9cc8d" stroke-width="3"/>
        <rect x="16" y="46" width="51" height="34" rx="3" fill="#fff0ce"/>
        <path d="M23 45V36H39L44 45" fill="#fff0ce"/>
        <circle cx="44" cy="63" r="14" fill="${color}"/><circle cx="44" cy="63" r="8" fill="#a1cec3"/>
        <text x="161" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="30" fill="#fff2d4">${i < 2 ? '사진예술' : '애니메이션'}</text>
        <text x="161" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="#fff2d4">${i < 2 ? '스튜디오' : '제작센터'}</text>
        <text x="128" y="113" text-anchor="middle" font-family="sans-serif" font-size="12" letter-spacing="2" fill="#e9cc8d">${i < 2 ? 'PHOTO · ' : 'ANIMATION · '}${i % 2 ? '02' : '01'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['28-1', '28-2', '30-1', '30-2'].map((s, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="3" y="2" width="122" height="28" rx="3" fill="${i < 2 ? '#255c49' : '#343c58'}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="25" fill="#fff0ce">${s}</text>
      </g>`).join('')}
      ${['촬영 중', '작업 중'].map((s, i) => `<g transform="translate(${i * 128} 64)">
        <rect x="3" y="2" width="122" height="28" rx="3" fill="#33493f"/>
        <circle cx="17" cy="16" r="6" fill="#e39572"/>
        <text x="77" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0ce">${s}</text>
      </g>`).join('')}
      ${['동네 사진전', '애니 상영회'].map((s, i) => `<g transform="translate(${i * 128} 96)">
        <rect x="3" y="2" width="122" height="62" fill="${i ? '#343c58' : '#255c49'}"/>
        <text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0ce">${s}</text>
        <path d="M15 31H113" stroke="#e4c38e" stroke-width="2"/>
        <text x="64" y="49" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#e4c38e">14:00 · OPEN</text>
        <text x="64" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#fff0ce">함께 만드는 시간</text>
      </g>`).join('')}
      <text x="128" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#255c49">관계자 출입구</text>
      <text x="64" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#255c49">종이</text>
      <text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#343c58">재활용</text>
      <rect x="3" y="227" width="250" height="27" rx="3" fill="#d2ab72"/>
      <text x="128" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#303c39">예약 · 안내</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 292, marks: false }),
    // Flat jade glazing, with small studio furnishings in its lower half.
    // The untouched upper glass has the original's hue; there is no noise or reflection streak.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        <rect width="128" height="128" fill="#9fcfc4"/>
        <path d="M0 0H9V124H0ZM119 0H128V124H119Z" fill="#ecdfbb"/>
        <rect x="9" y="110" width="110" height="18" fill="#8cb5aa"/>
        <path d="M13 94H115V101H13ZM23 101H28V128H23ZM100 101H105V128H100Z" fill="#c99c64"/>
        ${i >= 2 ? `<rect x="${i ? 67 : 22}" y="63" width="33" height="25" rx="2" fill="#3e5b55"/>
          <rect x="${i ? 71 : 26}" y="67" width="25" height="15" fill="#b7dfcf"/>
          <path d="M${i ? 78 : 33} 72h4v4h4v-7h4v10h4v-5h4" fill="none" stroke="#4c9183" stroke-width="2"/>
          <path d="M${i ? 83 : 38} 88v6M${i ? 75 : 30} 94h16" stroke="#3e5b55" stroke-width="3"/>
          <rect x="${i ? 31 : 85}" y="63" width="9" height="21" rx="4" fill="#415b56"/>
          <path d="M${i ? 27 : 81} 72v9q0 10 9 10t9-10v-9M${i ? 36 : 90} 91v4" fill="none" stroke="#415b56" stroke-width="3"/>
          <path d="M49 110v-7q0-12 10-12h9q10 0 10 12v7Z" fill="#708a78"/>`
          : `<rect x="21" y="67" width="32" height="24" rx="2" fill="#3d4b58"/>
          <path d="M54 72L67 65V91L54 84Z" fill="#3d4b58"/>
          <circle cx="30" cy="65" r="8" fill="#526a70"/><circle cx="48" cy="65" r="8" fill="#526a70"/>
          <path d="M36 91v18m0-10-13 25m13-25 15 25" stroke="#3d4b58" stroke-width="3"/>
          <rect x="79" y="71" width="25" height="21" fill="#e8d9bb"/>
          <path d="M80 71h24v6H80Z" fill="#394854"/>
          <path d="M83 71l5 6m2-6 5 6m2-6 5 6" stroke="#f1e7ca" stroke-width="3"/>
          <path d="M83 84h16m-16 4h10" stroke="#687c7a" stroke-width="2"/>`}
        <path d="M105 94v-9m-1 5q-9-7-9-13 10 2 10 10m1-3q9-7 8-12-10 4-8 14" fill="#527c53" stroke="#527c53" stroke-width="2"/>
        <path d="M100 91h14l-2 9h-10Z" fill="#bb855f"/>
      </g>`).join('')}
    </svg>`, 256, 256),
  ]);
}
