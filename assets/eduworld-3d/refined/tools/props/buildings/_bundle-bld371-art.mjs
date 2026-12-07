import { drawing, woodTexture } from '../../style.mjs';

export const NAME_ROWS = { liftA: 0, liftB: 64, railA: 128, railB: 192 };
export const PLATES = {
  liftNumber: [0, 0, 128, 48], railNumber: [128, 0, 128, 48],
  tickets: [0, 48, 128, 48], boarding: [128, 48, 128, 48],
  timetable: [0, 96, 128, 64], safety: [128, 96, 128, 64],
  service: [0, 160, 128, 48], recycle: [128, 160, 128, 48],
  lift: [0, 208, 128, 48], rail: [128, 208, 128, 48],
};
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['스키리프트 승하차동', 'SKI LIFT · BOARDING', '#215b4c'],
        ['스키리프트 승하차동', 'MOUNTAIN LIFT · PLATFORM B', '#294a64'],
        ['관광모노레일 역사', 'SCENIC MONORAIL · STATION', '#275e4b'],
        ['관광모노레일 역사', 'SCENIC MONORAIL · CLOCK STATION', '#79442f'],
      ].map(([name, sub, color], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" fill="${color}"/>
        <rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="#e6cf88" stroke-width="2"/>
        <text x="256" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff1c6">${name}</text>
        <text x="256" y="51" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="2" fill="#f6d98c">${sub}</text>
      </g>`).join('')}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7ebc7"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#254d48">
        <rect x="2" y="2" width="124" height="44" rx="4" fill="#284e49"/>
        <rect x="130" y="2" width="124" height="44" rx="4" fill="#684433"/>
        <text x="64" y="33" font-size="26" fill="#fff1c7">15-06</text>
        <text x="192" y="33" font-size="26" fill="#fff1c7">15-07</text>
        <text x="64" y="78" font-size="19">매표 · 안내</text>
        <text x="192" y="78" font-size="19">탑승장 →</text>
        <rect x="5" y="99" width="118" height="57" rx="3" fill="#e2dcc0"/>
        <text x="64" y="117" font-size="15">운행 안내</text>
        <text x="64" y="135" font-size="13">09:00 — 18:00</text>
        <path d="M17 143H108M17 149H95" stroke="#697e60" stroke-width="2"/>
        <rect x="133" y="99" width="118" height="57" rx="3" fill="#e9ce94"/>
        <text x="192" y="121" font-size="18">안전 승차</text>
        <text x="192" y="143" font-size="12">천천히 탑승해요</text>
        <text x="64" y="180" font-size="15">직원 출입문</text>
        <text x="64" y="198" font-size="10">STAFF ONLY</text>
        <text x="192" y="181" font-size="18">분리수거</text>
        <text x="192" y="198" font-size="10">RECYCLE</text>
        <text x="64" y="238" font-size="21">리프트 ↗</text>
        <text x="192" y="238" font-size="21">순환선 ↻</text>
      </g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 371 }),
  ]);
}
