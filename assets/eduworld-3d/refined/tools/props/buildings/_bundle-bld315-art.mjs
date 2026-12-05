import { drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      <g transform="translate(0,0)"><rect x="6" y="6" width="244" height="116" rx="7" fill="#416b58" stroke="#ecd69d" stroke-width="4"/>
        <path d="M43 92H207M54 87V43M74 87V54M94 87V38M114 87V50M134 87V42M154 87V54M174 87V44" stroke="#e4c48c" stroke-width="5"/>
        <circle cx="54" cy="38" r="14" fill="#d99f69"/><circle cx="94" cy="33" r="14" fill="#bbd388"/><circle cx="134" cy="37" r="14" fill="#e7c770"/><circle cx="174" cy="39" r="14" fill="#d99ab2"/>
        <text x="128" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff5d8">분재 판매점</text></g>
      <g transform="translate(256,0)"><rect x="6" y="6" width="244" height="116" rx="7" fill="#3f6f78" stroke="#ecd69d" stroke-width="4"/>
        <path d="M38 89H215M58 89V54M86 89V43M114 89V55M142 89V40M170 89V52M198 89V44" stroke="#dbe3b7" stroke-width="5"/>
        <path d="M47 57Q58 32 69 57M104 57Q114 27 125 57M161 53Q172 24 183 53M188 44Q199 21 211 44" fill="none" stroke="#a8d39a" stroke-width="8"/>
        <text x="128" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff5d8">묘목 판매점</text></g>
      <g transform="translate(0,128)"><rect x="6" y="6" width="244" height="116" rx="7" fill="#315f55" stroke="#ecd69d" stroke-width="4"/>
        <text x="128" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="25" fill="#fff5d8">오늘의 분재</text><text x="128" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f0dfb4">작은 나무 · 큰 마음</text><text x="128" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f0dfb4">분갈이 · 선물 포장</text></g>
      <g transform="translate(256,128)"><rect x="6" y="6" width="244" height="116" rx="7" fill="#a95743" stroke="#f4d49c" stroke-width="4"/>
        <text x="128" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="25" fill="#fff5d8">오늘의 묘목</text><text x="128" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0c9">계절 나무 · 허브</text><text x="128" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0c9">심는 법 안내</text></g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff3d8"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="4" y="4" width="120" height="38" rx="5" fill="#315f55"/><text x="64" y="31" font-size="24" fill="#fff3d8">12-21</text>
        <rect x="132" y="4" width="120" height="38" rx="5" fill="#3f6f78"/><text x="192" y="31" font-size="24" fill="#fff3d8">12-22</text>
        <rect x="4" y="50" width="248" height="38" rx="5" fill="#315f55"/><text x="128" y="77" font-size="24" fill="#fff3d8">영업중 09–19시</text>
        <rect x="4" y="96" width="120" height="62" rx="5" fill="#416b58"/><text x="64" y="123" font-size="20" fill="#fff3d8">분재</text><text x="64" y="147" font-size="17" fill="#f1ddb1">분갈이</text>
        <rect x="132" y="96" width="120" height="62" rx="5" fill="#a95743"/><text x="192" y="123" font-size="20" fill="#fff3d8">묘목</text><text x="192" y="147" font-size="17" fill="#fff0c9">심기 안내</text>
        <text x="64" y="195" font-size="18" fill="#315f55">직원 출입구</text><text x="192" y="195" font-size="18" fill="#3f6f78">12–19</text>
        <rect x="4" y="210" width="248" height="40" rx="5" fill="#e6c98f"/><text x="128" y="237" font-size="20" fill="#4a5840">동네 식물 상담</text>
      </g>
    </svg>`, 256, 256),
    roofTexture([105, 125, 133], { size: 128, rows: 6, seed: 315 }),
    brickTexture([189, 139, 106], { size: 128, rows: 6, mortar: [235, 222, 194], seed: 315 }),
    woodTexture('oak', { size: 128, marks: false, seed: 315 }),
  ]);
}
