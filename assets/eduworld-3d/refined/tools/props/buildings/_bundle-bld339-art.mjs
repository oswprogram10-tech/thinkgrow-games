import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><g id="bowl" fill="none" stroke="#fff0c9" stroke-width="5" stroke-linecap="round">
        <path d="M28 62 Q60 112 92 62 Z M22 60 H98 M45 45 Q35 35 45 24 M63 45 Q53 35 63 24 M81 45 Q71 35 81 24"/>
      </g></defs>
      <rect width="512" height="128" fill="#245b4d"/>
      <rect y="128" width="512" height="128" fill="#244c53"/>
      <g fill="none" stroke="#d6b768" stroke-width="2">
        <rect x="6" y="6" width="500" height="116" rx="5"/>
        <rect x="6" y="134" width="500" height="116" rx="5"/>
      </g>
      <use href="#bowl" x="10" y="0"/><use href="#bowl" x="10" y="128"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff4d6">
        <text x="315" y="72" font-size="66" font-weight="bold">푸드홀</text>
        <text x="315" y="107" font-size="23">동네의 맛 · 따뜻한 한 끼</text>
        <text x="315" y="200" font-size="66" font-weight="bold">푸드홀</text>
        <text x="315" y="235" font-size="23">한식 · 분식 · 포장 식당가</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f9ebcb"/>
      <rect width="128" height="32" fill="#245b4d"/><rect x="128" width="128" height="32" fill="#244c53"/>
      <rect y="64" width="128" height="96" fill="#28594b"/><rect x="128" y="64" width="128" height="96" fill="#244c53"/>
      <rect y="160" width="128" height="32" fill="#31514a"/><rect x="128" y="160" width="128" height="32" fill="#796333"/>
      <rect y="192" width="128" height="32" fill="#a74b30"/><rect x="128" y="192" width="128" height="32" fill="#244c53"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g fill="#fff2d4" font-size="23" font-weight="bold">
          <text x="64" y="25">19-10</text><text x="192" y="25">19-12</text>
          <text x="64" y="91" font-size="19">오늘의 밥상</text><text x="192" y="91" font-size="19">동네 맛집</text>
          <text x="64" y="182" font-size="18">재활용</text><text x="192" y="182" font-size="18">일반 쓰레기</text>
          <text x="64" y="215" font-size="22">영업중</text><text x="192" y="215" font-size="22">포장 가능</text>
        </g>
        <g fill="#f6e4b5" font-size="16">
          <text x="64" y="117">비빔밥 · 국수</text><text x="64" y="143">김밥 · 떡볶이</text>
          <text x="192" y="117">든든한 한식</text><text x="192" y="143">간식 · 도시락</text>
        </g>
        <text x="128" y="54" fill="#254e43" font-size="17">매일 11:00 ~ 21:00</text>
        <text x="128" y="247" fill="#254e43" font-size="19">후문 · 직원 전용</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 339, marks: false }),
  ]);
  return cached;
}
