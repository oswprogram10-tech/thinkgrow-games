import { drawing } from '../../style.mjs';

// Both variants use the same two small atlases; no facade or roof noise.
export const LABELS = {
  a: [0, 0, 128, 160], b: [128, 0, 128, 160],
  numberA: [0, 160, 64, 32], numberB: [64, 160, 64, 32],
  staff: [128, 160, 128, 32], annex: [0, 192, 256, 32],
  fasciaA: [0, 224, 128, 32], fasciaB: [128, 224, 128, 32],
};
export const EQUIPMENT = {
  fan: [0, 0, 128, 128], map: [128, 0, 128, 128],
  monitor: [0, 128, 128, 64], recycle: [128, 128, 64, 64],
  access: [192, 128, 64, 64], timetable: [0, 192, 128, 64],
};

export async function bundleTextures() {
  const plaque = (x, bg, tag) => `<g transform="translate(${x},0)">
    <rect width="128" height="160" fill="${bg}"/>
    <rect x="5" y="5" width="118" height="150" rx="3" fill="none" stroke="#f4e7bd" stroke-width="2"/>
    <text x="64" y="35" text-anchor="middle" font-size="23" fill="#fff4d4">도로 교통</text>
    <text x="64" y="66" text-anchor="middle" font-size="23" fill="#fff4d4">관제센터</text>
    <rect x="34" y="83" width="60" height="39" rx="2" fill="#eee5c6"/>
    <rect x="39" y="88" width="50" height="29" fill="#76b3a4"/>
    <path d="M44 108h13v-8h13v-6h14" fill="none" stroke="#f6ebc9" stroke-width="3"/>
    <path d="M64 122v9m-15 0h30" stroke="#eee5c6" stroke-width="4"/>
    <text x="64" y="148" text-anchor="middle" font-size="11" fill="#f4e7bd">24시 관제 · ${tag}</text>
  </g>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g font-family="WenQuanYi Zen Hei">${plaque(0, '#245e4d', '01')}${plaque(128, '#244f67', '02')}
    <rect x="0" y="160" width="64" height="32" fill="#245e4d"/>
    <rect x="64" y="160" width="64" height="32" fill="#244f67"/>
    <g fill="#fff2d0" text-anchor="middle" font-size="20"><text x="32" y="183">7-4A</text><text x="96" y="183">7-4B</text></g>
    <rect x="128" y="160" width="128" height="32" fill="#ece2c9"/>
    <text x="192" y="182" fill="#294f54" font-size="17" text-anchor="middle">직원 출입구</text>
    <rect y="192" width="256" height="32" fill="#244f67"/>
    <text x="128" y="215" fill="#fff2d0" font-size="21" text-anchor="middle">도로 상황 · 교통관제실</text>
    <rect y="224" width="128" height="32" fill="#245e4d"/><rect x="128" y="224" width="128" height="32" fill="#244f67"/>
    <g fill="#fff1cb" text-anchor="middle" font-size="17"><text x="64" y="247">도로 관제 01</text><text x="192" y="247">도로 관제 02</text></g>
    </g></svg>`;
  const equipment = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="128" height="128" fill="#d7d9ce"/>
    <circle cx="64" cy="64" r="55" fill="#63777a"/>
    <g stroke="#b5c4bc" stroke-width="3" fill="none"><circle cx="64" cy="64" r="47"/><circle cx="64" cy="64" r="35"/><circle cx="64" cy="64" r="23"/>
    <path d="M10 64h108M64 10v108M26 26l76 76M26 102l76-76"/></g><circle cx="64" cy="64" r="10" fill="#d4d8c7"/>
    <g transform="translate(128,0)"><rect width="128" height="128" fill="#244f67"/>
    <path d="M8 20h45l17 35h50M9 83h44l17-28M54 5v116M91 5v116M9 106h111" fill="none" stroke="#86b8ac" stroke-width="5"/>
    <g fill="#f1ce73"><circle cx="54" cy="20" r="5"/><circle cx="70" cy="55" r="5"/><circle cx="91" cy="106" r="5"/></g>
    <text x="64" y="123" fill="#f4e8bd" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle">실시간 교통정보</text></g>
    <rect y="128" width="128" height="64" fill="#3c726d"/>
    <path d="M7 148h114M7 171h114M30 135v49M65 135v49M99 135v49" stroke="#80b6a3" stroke-width="2"/>
    <path d="M7 173l20-14 20 9 18-28 18 18 18-11 20 6" fill="none" stroke="#e5d49d" stroke-width="3"/>
    <rect x="128" y="128" width="64" height="64" fill="#316c65"/>
    <path d="M148 163l12-22 12 22m-27-7 3 7 8-1m11-15-7-6-5 7m18 9-1 6h-9" fill="none" stroke="#f6ebc7" stroke-width="4"/>
    <rect x="192" y="128" width="64" height="64" fill="#e5dfc8"/>
    <circle cx="224" cy="148" r="8" fill="#3e695e"/><path d="M211 178v-11q13-15 26 0v11" fill="#3e695e"/>
    <rect y="192" width="128" height="64" fill="#eee6ce"/>
    <text x="64" y="212" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#365c57">교통 안내</text>
    <path d="M10 223h108M10 234h108M10 245h80" stroke="#6c8d7f" stroke-width="3"/>
  </svg>`;
  return [await drawing(labels, 256, 256), await drawing(equipment, 256, 256)];
}
