import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

const hex = (c, scale = 1) => '#' + c.map(v => Math.round(v * scale).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, hex(c)]));
let shared;

// All three halls embed the same four small images. Walls and glazing have no texture.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['볼링장', '온가족 스트라이크', hex(P.teal, .55)],
        ['당구장', '포켓 · 3쿠션', hex(P.teal, .49)],
        ['당구장', '동네 당구 클럽', hex(P.navy, .56)],
      ].map(([name, sub, bg], i) => `<g transform="translate(0 ${i * 84})">
        <rect width="256" height="84" fill="${bg}"/>
        <text x="128" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="57" fill="${C.cream}">${name}</text>
        <text x="128" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${C.butter}">${sub}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${C.cream}"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        ${['16-1', '16-2', '16-2B'].map((s, i) => `<rect x="${i * 85 + 2}" y="2" width="81" height="36" rx="4" fill="${hex(P.navy, .6)}"/><text x="${i * 85 + 42}" y="29" font-size="23" fill="${C.cream}">${s}</text>`).join('')}
        <rect x="2" y="43" width="252" height="36" rx="4" fill="${hex(P.teal, .5)}"/>
        <text x="128" y="69" font-size="24" fill="${C.cream}">영업중 10–23시</text>
        <rect x="2" y="84" width="252" height="32" fill="${hex(P.navy, .6)}"/>
        <text x="128" y="108" font-size="23" fill="${C.cream}">직원 출입구</text>
        <text x="64" y="143" font-size="21" fill="${hex(P.teal, .5)}">볼링화 대여</text>
        <text x="192" y="143" font-size="21" fill="${hex(P.navy, .6)}">큐 대여</text>
        <rect x="2" y="153" width="122" height="70" rx="5" fill="${hex(P.teal, .5)}"/>
        <text x="63" y="180" font-size="20" fill="${C.cream}">함께 볼링!</text>
        <text x="63" y="207" font-size="19" fill="${C.butter}">레인 01–04</text>
        <rect x="132" y="153" width="122" height="70" rx="5" fill="${hex(P.navy, .6)}"/>
        <text x="193" y="180" font-size="20" fill="${C.cream}">동네 당구</text>
        <text x="193" y="207" font-size="19" fill="${C.butter}">포켓 · 3쿠션</text>
        <text x="64" y="248" font-size="20" fill="${hex(P.teal, .5)}">분리수거</text>
        <text x="192" y="248" font-size="20" fill="${hex(P.navy, .6)}">안전한 놀이</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 234 }),
    brickTexture(P.clay, { size: 128, rows: 6, mortar: P.sand, seed: 234 }),
  ]);
}
