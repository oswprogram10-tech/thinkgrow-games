import { drawing } from '../../style.mjs';

// One shared atlas for both apartments, including the small street-level labels.
export async function apartmentAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#faf1d8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="0" width="512" height="64" fill="#29575c"/>
      <rect x="5" y="5" width="502" height="54" rx="4" fill="none" stroke="#e9c77f" stroke-width="2"/>
      <text x="256" y="45" font-size="38" fill="#fff1cd">계단식 저층 아파트</text>
      <rect x="0" y="64" width="512" height="64" fill="#2c5269"/>
      <rect x="5" y="69" width="502" height="54" rx="4" fill="none" stroke="#e9c77f" stroke-width="2"/>
      <text x="256" y="109" font-size="38" fill="#fff1cd">계단식 저층 아파트</text>
      <rect x="0" y="128" width="128" height="48" rx="5" fill="#29575c"/>
      <rect x="128" y="128" width="128" height="48" rx="5" fill="#2c5269"/>
      <text x="64" y="163" font-size="34" fill="#fff4d8">13-2</text>
      <text x="192" y="163" font-size="34" fill="#fff4d8">13-3</text>
      <text x="384" y="149" font-size="20" fill="#405d63">외부 계단실 · 101동</text>
      <text x="384" y="174" font-size="20" fill="#405d63">쌍 계단실 · 102동</text>
      <rect x="0" y="180" width="128" height="36" fill="#e2d9bf"/>
      <text x="64" y="205" font-size="23" fill="#355452">우편함</text>
      <rect x="128" y="180" width="128" height="36" fill="#d5e0c3"/>
      <text x="192" y="205" font-size="22" fill="#355452">분리수거</text>
      <rect x="256" y="180" width="128" height="36" fill="#d3dfdc"/>
      <text x="320" y="205" font-size="22" fill="#355452">일반쓰레기</text>
      <rect x="384" y="180" width="128" height="36" fill="#f0d7b2"/>
      <text x="448" y="205" font-size="21" fill="#4d6058">공동현관</text>
      <text x="128" y="243" font-size="21" fill="#52605a">이웃과 함께 사는 집</text>
      <text x="384" y="243" font-size="21" fill="#52605a">화분에 물을 주세요</text>
    </g>
  </svg>`, 512, 256);
}
