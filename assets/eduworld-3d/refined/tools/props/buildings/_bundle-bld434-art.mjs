import { drawing, woodTexture } from '../../style.mjs';

const NAMES = ['바람탑 중정집', '깊은 중정집', '돔과 볼트 주택', '작은 도시 중정집'];
const INKS = ['#234e49', '#733d2e', '#2e4b68', '#4b5732'];
let cached;

// Identical atlases and timber grain are reused throughout all four houses.
export function houseTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${NAMES.map((name, i) => `
      <g transform="translate(0 ${i * 64})">
        <rect width="256" height="64" fill="${INKS[i]}"/>
        <rect x="5" y="5" width="246" height="54" rx="5" fill="none" stroke="#dbbd79" stroke-width="2"/>
        <path d="M16 32l6-6 6 6-6 6zM228 32l6-6 6 6-6 6z" fill="#dbbd79"/>
        <text x="128" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0c8">${name}</text>
      </g>`).join('')}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${INKS.map((ink, i) => `<g transform="translate(0 ${i * 32})"><rect width="256" height="32" fill="#f3dfb2"/>
        <rect x="3" y="3" width="122" height="26" rx="3" fill="${ink}"/>
        <text x="64" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0d0">12-${i + 1}</text>
        <text x="192" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${ink}">우편</text></g>`).join('')}
      <defs><pattern id="tile" x="0" y="128" width="32" height="32" patternUnits="userSpaceOnUse">
        <rect width="32" height="32" fill="#e9d5a9"/><path d="M16 1l5 10 10 5-10 5-5 10-5-10L1 16l10-5z" fill="#367d78"/>
        <path d="M16 8l8 8-8 8-8-8z" fill="#284c68"/><circle cx="16" cy="16" r="3" fill="#dbad58"/>
        <path d="M0 0h32v32H0z" fill="none" stroke="#bc9d66" stroke-width="1"/>
      </pattern></defs><rect y="128" width="256" height="128" fill="url(#tile)"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}
