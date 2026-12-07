import { drawing, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><g id="snow" fill="none" stroke="#f5ecd8" stroke-width="3"><path d="M0-11V11M-10-6L10 6M-10 6L10-6"/></g></defs>
      <rect width="256" height="128" fill="#285a4b"/><rect x="256" width="256" height="128" fill="#244c68"/>
      <rect y="128" width="256" height="128" fill="#376657"/><rect x="256" y="128" width="256" height="128" fill="#55466c"/>
      <g fill="none" stroke="#ddc994" stroke-width="3"><rect x="5" y="5" width="246" height="118" rx="5"/><rect x="261" y="5" width="246" height="118" rx="5"/><rect x="5" y="133" width="246" height="118" rx="5"/><rect x="261" y="133" width="246" height="118" rx="5"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0cc">
        <text x="128" y="61" font-size="36">실내스키장</text><text x="384" y="61" font-size="36">실내스키장</text>
        <text x="128" y="164" font-size="27">실내스노보드</text><text x="128" y="199" font-size="29">훈련장</text>
        <text x="384" y="164" font-size="27">실내스노보드</text><text x="384" y="199" font-size="29">훈련장</text>
        <text x="128" y="99" font-size="15">SKI · 장비대여</text><text x="384" y="99" font-size="15">SKI · 레슨센터</text>
        <text x="128" y="229" font-size="14">SNOWBOARD · 기초레슨</text><text x="384" y="229" font-size="14">SNOWBOARD · 트레이닝</text>
      </g><use href="#snow" x="26" y="95"/><use href="#snow" x="486" y="95"/>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2e7ca"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#2b5a50">
        <text x="64" y="23" font-size="22">13-04 A</text><text x="192" y="23" font-size="22">13-04 B</text>
        <text x="64" y="55" font-size="22">13-05 A</text><text x="192" y="55" font-size="22">13-05 B</text>
        <text x="64" y="86" font-size="21">영업중</text><text x="192" y="86" font-size="20">비상구</text>
        <text x="128" y="119" font-size="21">장비대여 · 안전모 착용</text>
        <text x="64" y="151" font-size="19">재활용</text><text x="192" y="151" font-size="19">일반쓰레기</text>
      </g>
      <rect x="4" y="164" width="120" height="88" rx="5" fill="#285a4b"/>
      <rect x="132" y="164" width="120" height="88" rx="5" fill="#244c68"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0cc">
        <text x="64" y="186" font-size="19">스키 레슨</text><text x="64" y="209" font-size="15">초급 · 가족반</text><text x="64" y="234" font-size="15">09:00–21:00</text>
        <text x="192" y="186" font-size="19">보드 레슨</text><text x="192" y="209" font-size="15">기초 · 균형훈련</text><text x="192" y="234" font-size="15">09:00–21:00</text>
      </g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 390, marks: false }),
  ]);
}
