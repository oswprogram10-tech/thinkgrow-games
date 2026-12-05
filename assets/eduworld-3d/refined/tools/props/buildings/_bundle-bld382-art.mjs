import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
function sign(pool, B, x, y) {
  const color = pool ? (B ? '#245d70' : '#277060') : (B ? '#304f77' : '#256c69');
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${color}"/>
    <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#dfc78c" stroke-width="2"/>
    <circle cx="39" cy="47" r="28" fill="#f5e7bb"/>
    <circle cx="42" cy="31" r="6" fill="${color}"/>
    <path d="M22 48 L34 39 L50 48 M18 53 Q25 47 32 53 T46 53 T60 53 M18 61 Q25 55 32 61 T46 61 T60 61" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <g ${font} fill="#fff1cd" font-weight="bold">
      <text x="160" y="45" font-size="${pool ? 31 : 27}">${pool ? '수중운동센터' : '수중잠수'}</text>
      <text x="160" y="73" font-size="22">${pool ? (B ? '아쿠아로빅 · 재활' : '아쿠아로빅') : B ? '훈련관 · 장비실' : '훈련관'}</text>
      <text x="128" y="108" font-size="17">${pool ? '안내 · 탈의실 · 강습' : '안내 · 장비 · 잠수 교육'}</text>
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
        <text x="64" y="24" font-size="23">14-04 A</text><text x="192" y="24" font-size="23">14-04 B</text>
        <text x="64" y="56" font-size="23">14-05 A</text><text x="192" y="56" font-size="23">14-05 B</text>
        <text x="64" y="86" font-size="20">잠수 안내</text><text x="192" y="86" font-size="20">운동 안내</text>
        <text x="64" y="111" font-size="15">수모 · 구명조끼 착용</text><text x="192" y="111" font-size="15">안전요원 상시 근무</text>
        <text x="64" y="137" font-size="17">뛰지 말고 천천히</text><text x="192" y="137" font-size="17">준비운동 잊지 마세요</text>
        <text x="64" y="211" font-size="18">재활용</text><text x="192" y="211" font-size="18">일반 쓰레기</text>
      </g>
      <g ${font} fill="#24584f">
        <text x="128" y="180" font-size="19">매일 09:00 ~ 18:00</text>
        <text x="64" y="245" font-size="20">운영중</text><text x="192" y="245" font-size="18">후문 · 비상구</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 382, size: 128, marks: false }),
  ]);
  return cached;
}
