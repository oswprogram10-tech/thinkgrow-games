import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
function sign(pool, B, x, y) {
  const color = pool ? (B ? '#245d70' : '#277060') : (B ? '#304f77' : '#256c69');
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${color}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#dfc78c" stroke-width="2"/>
    <circle cx="39" cy="47" r="28" fill="#f5e7bb"/>
    <rect x="20" y="40" width="38" height="24" rx="3" fill="${color}"/>
    <path d="M20 40 L26 28 L60 34 L58 40 Z" fill="${color}"/><path d="M30 31 L34 39 M42 32 L46 40" stroke="#f5e7bb" stroke-width="3"/>
    <g ${font} fill="#fff1cd" font-weight="bold">
      <text x="160" y="45" font-size="${pool ? 31 : 24}">${pool ? '시네마테크' : '대형화면 특별관'}</text>
      <text x="160" y="73" font-size="22">${pool ? (B ? '고전 · 예술영화 상영관' : '영화 자료관') : B ? '대형 스크린 · 특별관' : '대형 스크린관'}</text>
      <text x="128" y="108" font-size="17">${pool ? '상영 · 영화 자료실' : '매표 · 매점 · 특별 상영'}</text>
    </g>
  </g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${sign(false, false, 0, 0)}${sign(false, true, 256, 0)}
      ${sign(true, false, 0, 128)}${sign(true, true, 256, 128)}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f5e8c9"/>
      <rect width="128" height="32" fill="#256c69"/><rect x="128" width="128" height="32" fill="#304f77"/>
      <rect y="32" width="128" height="32" fill="#277060"/><rect x="128" y="32" width="128" height="32" fill="#245d70"/>
      <rect y="64" width="128" height="96" fill="#256c69"/><rect x="128" y="64" width="128" height="96" fill="#245d70"/>
      <rect y="192" width="128" height="32" fill="#286d61"/><rect x="128" y="192" width="128" height="32" fill="#705a38"/>
      <g ${font} fill="#fff0cc" font-weight="bold">
        <text x="64" y="24" font-size="23">07-04 A</text><text x="192" y="24" font-size="23">07-04 B</text>
        <text x="64" y="56" font-size="23">07-05 A</text><text x="192" y="56" font-size="23">07-05 B</text>
        <text x="64" y="86" font-size="20">상영 시간표</text><text x="192" y="86" font-size="20">이번 주 상영작</text>
        <text x="64" y="111" font-size="15">10:30 · 13:10 · 15:50</text><text x="192" y="111" font-size="15">단편 · 다큐 · 고전</text>
        <text x="64" y="137" font-size="17">18:20 · 20:40</text><text x="192" y="137" font-size="17">관객과의 대화 19시</text>
        <text x="64" y="211" font-size="18">재활용</text><text x="192" y="211" font-size="18">일반 쓰레기</text>
      </g>
      <g ${font} fill="#24584f">
        <text x="128" y="180" font-size="19">매일 09:00 ~ 18:00</text>
        <text x="64" y="245" font-size="20">운영중</text><text x="192" y="245" font-size="18">후문 · 비상구</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 385, size: 128, marks: false }),
  ]);
  return cached;
}
