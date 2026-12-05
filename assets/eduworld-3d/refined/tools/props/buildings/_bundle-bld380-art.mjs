import { PALETTE as P, WOODS, drawing, glassTexture, woodTexture } from '../../style.mjs';

let shared;
const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const bike = (x, y, scale, colour) => `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${colour}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="-25" cy="10" r="17"/><circle cx="28" cy="10" r="17"/><path d="M-25 10l14-28L4 10h-29l14-28h28M4 10l24 0M-11-18h-11m39 0 6-12h10M-11-18l-4-8h-10"/></g>`;
const css = c => `rgb(${c.join(',')})`;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="${css(P.ivory)}"/>
      <rect x="4" y="4" width="504" height="116" rx="8" fill="#416c5e" stroke="${css(P.ivory)}" stroke-width="5"/>
      <circle cx="61" cy="62" r="40" fill="${css(P.cream)}"/>${bike(61, 53, .82, '#315348')}
      <text x="310" y="57" ${font} font-size="35" font-weight="bold" fill="#fff4d4">자전거 안전교육센터</text>
      <text x="310" y="93" ${font} font-size="18" fill="#f6d88d">오늘도 안전하게 · 천천히</text>
      <rect x="4" y="128" width="504" height="116" rx="8" fill="#a85f49" stroke="${css(P.ivory)}" stroke-width="5"/>
      <circle cx="61" cy="186" r="40" fill="${css(P.cream)}"/>${bike(61, 177, .82, '#40566f')}
      <text x="310" y="181" ${font} font-size="35" font-weight="bold" fill="#fff4d4">자전거 안전교육센터</text>
      <text x="310" y="217" ${font} font-size="18" fill="#f6d88d">교통안전 · 정비 · 체험교실</text>
      <g transform="translate(0 260)"><rect width="128" height="112" fill="#cfe4e1"/><rect y="78" width="128" height="34" fill="#d8c59d"/>${bike(62, 72, .72, '#416c5e')}<path d="M8 8l34 42m-9-42 32 39" stroke="white" stroke-width="6" opacity=".38"/></g>
      <g transform="translate(128 260)"><rect width="128" height="112" fill="#dbe9ef"/><rect y="78" width="128" height="34" fill="#e8d9b7"/><path d="M17 22h94M17 46h94M17 70h94" stroke="#6b7d87" stroke-width="6"/><circle cx="35" cy="20" r="10" fill="#e4aa70"/><circle cx="72" cy="20" r="10" fill="#e0c66d"/><rect x="85" y="53" width="26" height="18" rx="3" fill="#416c5e"/></g>
      <g transform="translate(256 260)"><rect width="128" height="112" fill="#f2dfb1"/><path d="M18 24h92M18 49h92M18 74h92" stroke="#b66b50" stroke-width="6"/><text x="64" y="102" ${font} font-size="15" fill="#40566f">안전 점검</text></g>
      <g transform="translate(384 260)"><rect width="128" height="112" fill="#d5e8d2"/><rect x="17" y="18" width="94" height="66" rx="6" fill="#416c5e"/><path d="M64 30l-18 35h16l-8 17 28-39H67z" fill="#f6d88d"/><text x="64" y="103" ${font} font-size="14" fill="#40566f">보호장비</text></g>
      <g transform="translate(0 385)"><rect x="4" y="4" width="120" height="58" rx="7" fill="#fff8df" stroke="#c8785a" stroke-width="4"/><text x="64" y="40" ${font} font-size="20" font-weight="bold" fill="#b45143">영업중</text></g>
      <g transform="translate(128 385)"><rect x="4" y="4" width="120" height="58" rx="7" fill="#40566f"/><text x="64" y="41" ${font} font-size="22" fill="#fff4d4">12-3</text></g>
      <g transform="translate(256 385)"><rect x="4" y="4" width="120" height="58" rx="7" fill="#416c5e"/><text x="64" y="29" ${font} font-size="15" fill="#fff4d4">안전 수칙</text><text x="64" y="48" ${font} font-size="12" fill="#f6d88d">보호대 착용</text></g>
      <g transform="translate(384 385)"><rect x="4" y="4" width="120" height="58" rx="7" fill="#f2dfb1"/><text x="64" y="29" ${font} font-size="15" fill="#40566f">자전거 교실</text><text x="64" y="48" ${font} font-size="12" fill="#416c5e">09:00–18:00</text></g>
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff5dd"/>
      <rect x="3" y="3" width="122" height="33" rx="4" fill="#416c5e"/><text x="64" y="26" ${font} font-size="22" fill="#fff4d4">12-3</text>
      <rect x="131" y="3" width="122" height="33" rx="4" fill="#40566f"/><text x="192" y="26" ${font} font-size="19" fill="#fff4d4">안전교육</text>
      <rect x="3" y="43" width="250" height="34" rx="4" fill="#f2dfb1"/><text x="128" y="66" ${font} font-size="19" fill="#40566f">이용안내 09–18시</text>
      <rect x="3" y="84" width="122" height="46" rx="4" fill="#c8785a"/><text x="64" y="113" ${font} font-size="18" fill="#fff4d4">영업중</text>
      <rect x="131" y="84" width="122" height="46" rx="4" fill="#416c5e"/><text x="192" y="113" ${font} font-size="17" fill="#fff4d4">보호대 착용</text>
      <rect x="3" y="138" width="122" height="56" rx="4" fill="#40566f"/><text x="64" y="164" ${font} font-size="17" fill="#fff4d4">브레이크</text><text x="64" y="184" ${font} font-size="14" fill="#f6d88d">점검완료</text>
      <rect x="131" y="138" width="122" height="56" rx="4" fill="#d5e8d2"/><text x="192" y="164" ${font} font-size="17" fill="#40566f">자전거길</text><text x="192" y="184" ${font} font-size="14" fill="#416c5e">천천히</text>
      <rect x="3" y="202" width="250" height="50" rx="4" fill="#fff8df" stroke="#c8785a" stroke-width="3"/><text x="128" y="224" ${font} font-size="16" fill="#40566f">안전하게 배우는</text><text x="128" y="244" ${font} font-size="17" fill="#416c5e">동네 자전거 교실</text>
    </svg>`, 256, 256),
    glassTexture({ tint: [176, 211, 218], curtain: [248, 244, 232], seed: 380, size: 128 }),
    woodTexture('oak', { size: 128, marks: false, seed: 380 }),
  ]);
}
