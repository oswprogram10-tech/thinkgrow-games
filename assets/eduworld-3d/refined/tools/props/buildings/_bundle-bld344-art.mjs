import { drawing } from '../../style.mjs';

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
      <defs><g id="ball"><circle r="23" fill="#fff4d7"/><path d="M-12-19Q3 0-12 19M12-19Q-3 0 12 19" stroke="#bc654c" stroke-width="2.5" fill="none"/><path d="M-13-12l6 2m-7 5l6 2m-6 5l6-1m-5 7l5-2m21-18l-6 2m7 5l-6 2m6 5l-6-1m5 7l-5-2" stroke="#bc654c" stroke-width="2"/></g></defs>
      <rect width="512" height="64" fill="#244e43"/><rect y="64" width="512" height="64" fill="#263e5b"/>
      <g font-family="WenQuanYi Zen Hei" fill="#fff4d7" text-anchor="middle">
      <use href="#ball" x="38" y="32"/><text x="282" y="43" font-size="39">실내야구 연습장</text>
      <use href="#ball" x="38" y="96"/><text x="282" y="107" font-size="39">실내야구 연습장</text></g>
      <path d="M75 56H498M75 120H498" stroke="#e6bc76" stroke-width="2"/>
    </svg>`, 512, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8edd0"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="3" y="3" width="122" height="138" rx="3" fill="#31584b"/>
        <rect x="131" y="3" width="122" height="138" rx="3" fill="#2d435e"/>
        <g fill="#fff0cc" font-size="16"><text x="64" y="24">오늘도 홈런!</text><text x="192" y="24">도전! 홈런</text></g>
        <g stroke="#a8c09a" fill="none" stroke-width="1.5"><path d="M17 106L64 56 111 106 64 130Z M145 106L192 56 239 106 192 130Z"/><path d="M17 106h94M145 106h94"/></g>
        <g stroke="#f3ddaa" stroke-width="8" stroke-linecap="round" fill="none"><path d="M66 62L60 83 76 98M60 83L46 106M62 67L79 70 89 55M194 62L188 83 204 98M188 83L174 106M190 67L207 70 217 55"/></g>
        <g fill="#f3ddaa"><circle cx="68" cy="48" r="8"/><circle cx="196" cy="48" r="8"/><circle cx="102" cy="44" r="3"/><circle cx="230" cy="44" r="3"/></g>
        <g stroke="#cf9563" stroke-width="5" stroke-linecap="round"><path d="M87 60L106 34M215 60L234 34"/></g>
        <rect x="3" y="143" width="122" height="37" rx="3" fill="#244e43"/><rect x="131" y="143" width="122" height="37" rx="3" fill="#263e5b"/>
        <g fill="#fff1d0" font-size="22"><text x="64" y="170">12-10 A</text><text x="192" y="170">12-10 B</text></g>
        <rect x="3" y="183" width="122" height="34" fill="#f8edd0" stroke="#d1a366"/><rect x="131" y="183" width="122" height="34" fill="#f8edd0" stroke="#d1a366"/>
        <g fill="#31584b" font-size="19"><text x="64" y="206">영업중</text><text x="192" y="206">안전모 착용</text></g>
        <rect x="3" y="221" width="122" height="32" fill="#31584b"/><rect x="131" y="221" width="122" height="32" fill="#2d435e"/>
        <g fill="#fff1d0" font-size="15"><text x="64" y="242">타격 · 피칭</text><text x="192" y="242">레슨 · 연습</text></g>
      </g>
    </svg>`, 256, 256),
  ]);
  return cached;
}
