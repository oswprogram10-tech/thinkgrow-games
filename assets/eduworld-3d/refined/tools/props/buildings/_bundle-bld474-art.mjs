import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315d59"/>
      <rect y="128" width="512" height="128" fill="#9a523a"/>
      <g fill="none" stroke="#eee0be" stroke-width="3">
        <rect x="7" y="7" width="498" height="114" rx="8"/>
        <rect x="7" y="135" width="498" height="114" rx="8"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d6">
        <text x="256" y="57" font-size="40">작업실·공방 결합 주거</text>
        <text x="256" y="99" font-size="28">측면 공방 · 손으로 만드는 일상</text>
        <text x="256" y="185" font-size="40">작업실·공방 결합 주거</text>
        <text x="256" y="227" font-size="28">작은 공개 작업공간</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <rect width="128" height="40" fill="#315d59"/>
      <rect x="128" width="128" height="40" fill="#9a523a"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g fill="#fff2d6" font-size="28">
          <text x="64" y="29">26-2</text><text x="192" y="29">26-3</text>
        </g>
        <text x="128" y="65" fill="#315d59" font-size="22">공방 문 열었어요</text>
        <text x="128" y="93" fill="#76503a" font-size="21">만들고 · 나누고 · 살다</text>
      </g>
      <rect y="104" width="128" height="104" fill="#315d59"/>
      <rect x="128" y="104" width="128" height="104" fill="#9a523a"/>
      <g fill="none" stroke="#eee0be" stroke-width="2">
        <rect x="5" y="109" width="118" height="94"/>
        <rect x="133" y="109" width="118" height="94"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d6">
        <text x="64" y="137" font-size="22">나무 공방</text>
        <text x="64" y="165" font-size="18">오늘의 만들기</text>
        <text x="64" y="190" font-size="18">작은 의자</text>
        <text x="192" y="137" font-size="22">열린 작업실</text>
        <text x="192" y="165" font-size="18">그림 · 도자기</text>
        <text x="192" y="190" font-size="18">함께 만들어요</text>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#315d59" font-size="22">
        <text x="64" y="234">종이</text><text x="192" y="234">재활용</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 474, marks: false }),
  ]);
}
