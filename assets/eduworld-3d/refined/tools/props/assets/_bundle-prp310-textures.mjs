import { drawing, paintTexture, metalTexture, PALETTE } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
let cached;

// The same three images are embedded in every variant; original colours tint the
// neutral material textures. The print atlas is opaque, including its round decals.
export function textures() {
  cached ??= Promise.all([
    paintTexture([255, 255, 255], { seed: 310, size: 128, chips: 1 }),
    metalTexture([255, 255, 255], { seed: 311, size: 128 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="white"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
        <rect x="1" y="1" width="510" height="126" rx="12" fill="${rgb(PALETTE.ivory)}"/>
        <rect x="6" y="6" width="500" height="116" rx="9" fill="none" stroke="${rgb(PALETTE.warmGrey)}" stroke-width="2"/>
        <text x="256" y="49" font-size="34" fill="${rgb(PALETTE.navy)}">우주정거장 연구 모듈</text>
        <path d="M38 65H474" stroke="${rgb(PALETTE.warmGrey)}"/>
        <text x="256" y="93" font-size="20" fill="${rgb(PALETTE.charcoal)}">태양 전지판 · 연구실 · 연결 통로</text>
        <text x="256" y="115" font-size="12" fill="${rgb(PALETTE.navy)}">SPACE LAB  /  관찰하고 탐구해요</text>

        <g fill="none" stroke="#aaa" stroke-width="2">
          <circle cx="96" cy="224" r="85"/><circle cx="96" cy="224" r="73"/>
          <path d="M48 184h17m62 0h17M48 264h17m62 0h17"/>
          <circle cx="288" cy="224" r="82"/><circle cx="288" cy="224" r="61"/>
          <path d="M230 224h14m88 0h14M288 166v14m0 88v14"/>
        </g>
        <g fill="#777">
          <circle cx="47" cy="175" r="3"/><circle cx="145" cy="175" r="3"/>
          <circle cx="47" cy="273" r="3"/><circle cx="145" cy="273" r="3"/>
          <text x="96" y="259" font-size="19">연결</text>
          <text x="288" y="232" font-size="19">연구 모듈</text>
          <text x="288" y="256" font-size="11">PRESSURE HULL</text>
        </g>
        <circle cx="416" cy="160" r="27" fill="#eee" stroke="#aaa" stroke-width="3"/>
        <path d="M401 160h30M416 145v30" stroke="#777" stroke-width="5" stroke-linecap="round"/>
        <rect x="391" y="201" width="114" height="110" rx="9" fill="white" stroke="#aaa" stroke-width="2"/>
        <text x="448" y="233" font-size="23" fill="#777">점검구</text>
        <g stroke="#aaa" stroke-width="3"><path d="M408 252h80m-80 11h80m-80 11h80m-80 11h80"/></g>

        <rect x="4" y="324" width="248" height="56" rx="6" fill="${rgb(PALETTE.ivory)}"/>
        <text x="128" y="348" font-size="24" fill="${rgb(PALETTE.charcoal)}">실험 장치</text>
        <text x="128" y="370" font-size="15" fill="${rgb(PALETTE.navy)}">LAB EQUIPMENT</text>
        <rect x="260" y="324" width="248" height="56" rx="6" fill="${rgb(PALETTE.ivory)}"/>
        <text x="384" y="348" font-size="24" fill="${rgb(PALETTE.charcoal)}">생명 유지</text>
        <text x="384" y="370" font-size="15" fill="${rgb(PALETTE.navy)}">O₂ 21% · 24°C</text>
        ${[0, 1, 2].map(i => `<rect x="${i * 64 + 4}" y="388" width="56" height="56" rx="9" fill="${rgb(PALETTE.ivory)}" stroke="${rgb(PALETTE.warmGrey)}" stroke-width="2"/><text x="${i * 64 + 32}" y="428" font-size="35" fill="${rgb(PALETTE.navy)}">0${i + 1}</text>`).join('')}
        <text x="272" y="427" font-size="34" fill="#777">연구실</text>
        <path d="M0 450h512" stroke="#bbb"/>
        <text x="256" y="476" font-size="23" fill="#777">KOREA · SPACE LAB</text>
        <text x="256" y="502" font-size="18" fill="#999">관찰하고 탐구해요</text>
      </g>
    </svg>`, 512, 512),
  ]);
  return cached;
}
