import { PALETTE as P, drawing, glassTexture, roofTexture, woodTexture } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
      <rect width="512" height="128" fill="#4c796d"/><rect x="8" y="8" width="496" height="112" rx="10" fill="none" stroke="#f2d88d" stroke-width="4"/>
      <circle cx="73" cy="64" r="31" fill="#f2d88d"/><path d="M55 76Q73 39 91 76" fill="#4c796d"/><circle cx="66" cy="61" r="4" fill="#f2d88d"/><circle cx="81" cy="61" r="4" fill="#f2d88d"/>
      <text x="308" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="53" fill="#fff7df">햇살 어린이집</text>
      <rect y="128" width="512" height="128" fill="#3f6f82"/><rect x="8" y="136" width="496" height="112" rx="10" fill="none" stroke="#f0c77b" stroke-width="4"/>
      <path d="M46 210H112V181H46ZM55 181V169H104V181" fill="#f0c77b"/><path d="M60 210V191H72V210M87 210V191H99V210" stroke="#3f6f82" stroke-width="5"/>
      <text x="315" y="196" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="48" fill="#fff7df">방과후 돌봄센터</text><text x="315" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f0e0b2">책 · 놀이 · 안전한 오후</text>
      <rect y="256" width="512" height="128" fill="#8a5546"/><rect x="8" y="264" width="496" height="112" rx="10" fill="none" stroke="#f4d298" stroke-width="4"/>
      <path d="M45 341H115V305H45ZM54 305V292H106V305" fill="#f4d298"/><path d="M59 341V317H72V341M88 341V317H101V341" stroke="#8a5546" stroke-width="5"/>
      <text x="314" y="321" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="47" fill="#fff7df">방과후 돌봄센터</text><text x="314" y="354" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#f4d298">확장 교실 · 함께 자라요</text>
    </svg>`, 512, 384),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff4d9"/>
      <rect x="4" y="4" width="120" height="52" rx="7" fill="#3d6c62"/><text x="64" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#fff4d9">영업중</text>
      <rect x="132" y="4" width="120" height="52" rx="7" fill="#3f6f82"/><text x="192" y="39" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="#fff4d9">12-3</text>
      <rect x="4" y="67" width="120" height="52" rx="7" fill="#e7bb75"/><text x="64" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#584c42">안전한 놀이</text>
      <rect x="132" y="67" width="120" height="52" rx="7" fill="#8a5546"/><text x="192" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff4d9">돌봄교실</text>
      <path d="M13 140H243M13 165H218M13 190H232M13 215H198" stroke="#b5a37d" stroke-width="4"/><circle cx="226" cy="163" r="12" fill="#8bb69d"/><path d="M221 163l5 5 9-12" fill="none" stroke="#fff4d9" stroke-width="3"/>
    </svg>`, 256, 256),
    roofTexture([69, 84, 94], { size: 256, rows: 8, seed: 265 }),
    glassTexture({ tint: [137, 196, 194], curtain: [241, 235, 213], size: 128, seed: 265 }),
    woodTexture('oak', { size: 128, seed: 265, marks: false }),
  ]);
}
