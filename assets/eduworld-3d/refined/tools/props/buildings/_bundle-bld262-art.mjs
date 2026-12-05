import { drawing, roofTexture, woodTexture } from '../../style.mjs';

let shared;

// Four compact sign faces share one atlas so all C08 buildings stay inexpensive.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#eef0d5"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="5" y="5" width="246" height="118" rx="9" fill="#477b66" stroke="#f3d58e" stroke-width="5"/>
        <circle cx="38" cy="64" r="20" fill="#f7d68c"/><path d="M38 35v58M9 64h58" stroke="#fff1cf" stroke-width="7"/>
        <text x="145" y="65" font-size="32" font-weight="bold" fill="#fff5d9">가발 전문점</text><text x="145" y="96" font-size="14" fill="#f6dfab">헤어 · 스타일</text>
        <rect x="261" y="5" width="246" height="118" rx="9" fill="#9f5944" stroke="#f7d59a" stroke-width="5"/>
        <path d="M282 83q28-46 56 0" fill="none" stroke="#f6e5c0" stroke-width="8"/><circle cx="310" cy="54" r="13" fill="#f2c6a8"/>
        <text x="403" y="65" font-size="29" font-weight="bold" fill="#fff5d9">가발 전문점</text><text x="403" y="96" font-size="14" fill="#f6dfab">맞춤 · 예약</text>
        <rect x="5" y="133" width="246" height="118" rx="9" fill="#4a8b84" stroke="#f3d58e" stroke-width="5"/>
        <circle cx="38" cy="190" r="21" fill="#f4c4aa"/><path d="M18 214h40M27 175v38M49 175v38" stroke="#fff0d2" stroke-width="6"/>
        <text x="145" y="191" font-size="28" font-weight="bold" fill="#fff5d9">체형관리실</text><text x="145" y="222" font-size="14" fill="#f6dfab">자세 · 바디케어</text>
        <rect x="261" y="133" width="246" height="118" rx="9" fill="#a8664f" stroke="#f7d59a" stroke-width="5"/>
        <circle cx="310" cy="191" r="22" fill="#f4c4aa"/><path d="M293 218q17-25 34 0M310 170v48" fill="none" stroke="#fff0d2" stroke-width="6"/>
        <text x="403" y="191" font-size="26" font-weight="bold" fill="#fff5d9">체형관리실</text><text x="403" y="222" font-size="14" fill="#f6dfab">상담 · 예약</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff2d4"/>
      <rect x="5" y="5" width="118" height="52" rx="6" fill="#317563"/><text x="64" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff5d9">영업중</text>
      <rect x="133" y="5" width="118" height="52" rx="6" fill="#8b5141"/><text x="192" y="40" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="27" fill="#fff5d9">12-3</text>
      <rect x="5" y="70" width="246" height="45" rx="6" fill="#4a6d76"/><text x="128" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff5d9">예약 상담</text>
      <path d="M17 142h222M17 168h222M17 194h222M17 220h222" stroke="#c7a36d" stroke-width="5"/>
      <text x="64" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#49655f">OPEN</text><text x="192" y="248" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#8b5141">상담실</text>
    </svg>`, 256, 256),
    roofTexture([82, 100, 104], { size: 256, rows: 7, seed: 262 }),
    woodTexture('oak', { size: 128, marks: false, seed: 262 }),
  ]);
}
