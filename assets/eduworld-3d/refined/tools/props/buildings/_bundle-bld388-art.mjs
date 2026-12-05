import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';

function sign(B, y) {
  const bg = B ? '#254f64' : '#235c47';
  return `<g transform="translate(0 ${y})">
    <rect width="256" height="128" fill="${bg}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#e3c88a" stroke-width="2"/>
    <g fill="#f6e7bf">
      <rect x="14" y="43" width="39" height="30" rx="4"/>
      <path d="M53 50 L67 43 V73 L53 66 Z"/>
      <circle cx="25" cy="34" r="10"/><circle cx="47" cy="34" r="10"/>
    </g>
    <g fill="${bg}"><circle cx="25" cy="34" r="4"/><circle cx="47" cy="34" r="4"/></g>
    <g ${font} fill="#fff0cc" font-weight="bold">
      <text x="161" y="46" font-size="29">야외영화</text>
      <text x="161" y="76" font-size="22">상영관 운영동</text>
      <text x="128" y="111" font-size="15">${B ? '별빛마당 · 함께 보는 영화' : '달빛마당 · 우리 동네 극장'}</text>
    </g>
  </g>`;
}

function poster(B, x) {
  return `<g transform="translate(${x} 0)">
    <rect width="128" height="192" fill="${B ? '#2a405b' : '#1e584d'}"/>
    <rect x="5" y="5" width="118" height="182" fill="none" stroke="#eed6a0" stroke-width="2"/>
    <circle cx="92" cy="43" r="16" fill="#f6df9e"/>
    <g fill="#fff0c4"><circle cx="22" cy="29" r="2"/><circle cx="59" cy="18" r="2"/><circle cx="48" cy="59" r="1.7"/></g>
    <path d="M7 115 L34 69 L57 99 L77 79 L121 120 V148 H7 Z" fill="${B ? '#708f9a' : '#77a477'}"/>
    <path d="M7 131 Q35 106 64 127 T121 122 V149 H7 Z" fill="${B ? '#a5b4ad' : '#9abb8b'}"/>
    <g fill="#f7e6c1"><rect x="21" y="120" width="86" height="8"/><path d="M30 128 L23 148 H28 L36 128 M92 128 L101 148 H106 L98 128"/></g>
    <g ${font} fill="#fff1d0" font-weight="bold">
      <text x="64" y="166" font-size="18">${B ? '별빛 영화제' : '달빛 영화 산책'}</text>
      <text x="64" y="181" font-size="10">해 질 무렵 · 마당에서 만나요</text>
    </g>
  </g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${sign(false, 0)}${sign(true, 128)}</svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8edcf"/>
      <rect width="128" height="32" fill="#235c47"/><rect x="128" width="128" height="32" fill="#254f64"/>
      <g ${font} font-weight="bold">
        <g fill="#fff0cc"><text x="64" y="24" font-size="23">07-08 A</text><text x="192" y="24" font-size="23">07-08 B</text></g>
        <g fill="#285547">
          <text x="64" y="56" font-size="23">운영중</text><text x="192" y="56" font-size="22">안내 · 매표</text>
          <text x="128" y="86" font-size="20">상영 안내 · 장비 대여</text>
          <text x="64" y="119" font-size="20">재활용</text><text x="192" y="119" font-size="19">일반 쓰레기</text>
          <text x="128" y="151" font-size="20">관람 안내 / TICKETS</text>
          <text x="64" y="183" font-size="18">관계자 출입</text><text x="192" y="183" font-size="18">상영 장비실</text>
          <text x="128" y="215" font-size="19">안내실 15:00 ~ 22:00</text>
          <text x="128" y="247" font-size="19">무료 상영 · 우천 시 안내</text>
        </g>
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${poster(false, 0)}${poster(true, 128)}
      <rect y="192" width="256" height="64" fill="#f5e9ca"/>
      <g ${font} fill="#2b554b" font-weight="bold"><text x="128" y="218" font-size="19">오늘의 영화</text><text x="128" y="244" font-size="17">가족과 함께 · 야외 상영</text></g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 388, size: 128, marks: false }),
  ]);
  return cached;
}
