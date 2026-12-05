import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['케이블카 상부역', '산 정상 · 승차장 안내', '#245b4b', '#f1d48b'],
        ['케이블카 상부역', '전망 노선 · 매표소', '#244f67', '#f2d18b'],
        ['곤돌라 환승역', '환승 승강장 · 노선 안내', '#38614d', '#f2d58d'],
        ['곤돌라 환승역', '산악 순환 · 출발 안내', '#31566d', '#f2d28c'],
      ].map(([title, sub, bg, gold], i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="${gold}" stroke-width="4"/>
        <path d="M34 33h46v30H34zM39 27v12m36-12v12M44 63l-9 13m44-13 9 13" fill="none" stroke="#fff3d9" stroke-width="5" stroke-linecap="round"/>
        <circle cx="57" cy="46" r="6" fill="${gold}"/>
        <text x="307" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i === 3 ? 37 : 40}" fill="#fff6e0">${title}</text>
        <text x="307" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${gold}">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="128" fill="#fff7e6"/>
      ${[
        ['12-3', '#245b4b'], ['02', '#31566d'], ['승차 안내', '#315e4c'], ['환승', '#31566d'],
        ['영업중', '#28634f'], ['출구 →', '#31566a'], ['승강장 1', '#76503c'], ['매표소', '#315e68'],
      ].map(([text, color], i) => {
        const x = i % 2 * 128, y = Math.floor(i / 2) * 32;
        return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${color}"/><text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 4 ? 17 : 21}" font-weight="bold" fill="#fff6df">${text}</text></g>`;
      }).join('')}
    </svg>`, 256, 128),
  ]);
}
