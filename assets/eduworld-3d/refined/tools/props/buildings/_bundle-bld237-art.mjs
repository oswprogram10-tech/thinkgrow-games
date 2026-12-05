import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

const hex = (c, scale = 1) => '#' + c.map(v => Math.round(v * scale).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, hex(c)]));
let shared;

// Every model embeds these same four images; plaster, roofs, and jade glazing stay flat.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect width="256" height="84" fill="${hex(P.teal, .48)}"/>
        <text x="128" y="53" font-size="45" font-weight="bold" fill="${C.cream}">실내놀이터</text>
        <text x="128" y="77" font-size="17" fill="${C.butter}">우리 동네 놀이마당</text>
        ${[hex(P.teal, .46), hex(P.navy, .46)].map((bg, i) => `<g transform="translate(0 ${(i + 1) * 84})">
          <rect width="256" height="84" fill="${bg}"/>
          <text x="128" y="37" font-size="40" font-weight="bold" fill="${C.cream}">가상현실</text>
          <text x="128" y="76" font-size="37" font-weight="bold" fill="${i ? C.sky : C.butter}">체험관</text>
        </g>`).join('')}
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${C.cream}"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        ${['16-8', '16-9', '16-9B'].map((s, i) => `<rect x="${i * 85 + 2}" y="2" width="81" height="35" rx="4" fill="${hex(P.navy, .48)}"/><text x="${i * 85 + 42}" y="28" font-size="23" fill="${C.cream}">${s}</text>`).join('')}
        <rect x="2" y="43" width="252" height="35" rx="4" fill="${hex(P.teal, .46)}"/>
        <text x="128" y="69" font-size="24" fill="${C.cream}">영업중 10–19시</text>
        <rect x="2" y="84" width="252" height="32" fill="${hex(P.navy, .48)}"/>
        <text x="128" y="108" font-size="22" fill="${C.cream}">직원 출입구</text>
        <text x="64" y="143" font-size="21" fill="${hex(P.teal, .46)}">신나는 놀이</text>
        <text x="192" y="143" font-size="21" fill="${hex(P.navy, .48)}">새로운 세상</text>
        <rect x="2" y="153" width="122" height="70" rx="5" fill="${hex(P.teal, .46)}"/>
        <text x="63" y="181" font-size="20" fill="${C.cream}">함께 놀아요</text>
        <text x="63" y="208" font-size="18" fill="${C.butter}">안전한 놀이</text>
        <rect x="132" y="153" width="122" height="70" rx="5" fill="${hex(P.navy, .48)}"/>
        <text x="193" y="181" font-size="20" fill="${C.cream}">VR 체험 안내</text>
        <text x="193" y="208" font-size="18" fill="${C.sky}">우주 · 바다</text>
        <text x="64" y="248" font-size="20" fill="${hex(P.teal, .46)}">분리수거</text>
        <text x="192" y="248" font-size="20" fill="${hex(P.navy, .48)}">이용 안내</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 237, marks: false }),
    brickTexture(P.clay, { size: 128, rows: 6, mortar: P.sand, seed: 237 }),
  ]);
}
