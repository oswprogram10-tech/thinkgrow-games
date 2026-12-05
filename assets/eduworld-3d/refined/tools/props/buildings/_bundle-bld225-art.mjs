import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// Both atlases, the wood, and the foundation finish are identical across the bundle.
export async function bundleTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#245847"/><rect y="128" width="512" height="128" fill="#174f68"/>
    <g fill="none" stroke="#e8cb86" stroke-width="3"><rect x="6" y="6" width="500" height="116" rx="5"/><rect x="6" y="134" width="500" height="116" rx="5"/></g>
    <g font-family="WenQuanYi Zen Hei" fill="#fff0ca" text-anchor="middle">
      <text x="256" y="66" font-size="56">기상과학관</text><text x="256" y="102" font-size="21">구름 · 바람 · 날씨</text>
      <text x="256" y="194" font-size="56">해양과학관</text><text x="256" y="230" font-size="21">바다를 배우는 우리 동네</text>
    </g></svg>`, 512, 256);
  const details = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8eac8"/>
    <rect x="4" y="4" width="120" height="128" rx="4" fill="#b9d9d1"/>
    <circle cx="86" cy="33" r="18" fill="#edb342"/>
    <path d="M20 66C8 48 33 35 43 43C46 19 78 29 77 44C106 39 115 68 90 72H30Z" fill="#fff5d9"/>
    <path d="M35 82l-5 12m27-12l-5 12m27-12l-5 12" stroke="#317588" stroke-width="5"/>
    <rect x="132" y="4" width="120" height="128" rx="4" fill="#6aabb8"/>
    <path d="M132 37Q148 27 164 37T196 37T228 37T260 37M132 79Q148 69 164 79T196 79T228 79T260 79" fill="none" stroke="#dfecdc" stroke-width="3"/>
    <path d="M150 65Q168 44 192 65Q169 86 150 65l-9-12v24Z" fill="#f3ca68"/>
    <circle cx="180" cy="62" r="3" fill="#245569"/>
    <path d="M209 95q17-14 32 0q-15 14-32 0l-7-9v18Z" fill="#e9ecda"/>
    <path d="M145 124q-9-15 3-21m10 21q11-18 1-28m62 28q-6-18 4-27" fill="none" stroke="#29785f" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#184f60">
      <text x="64" y="119" font-size="13">오늘의 날씨 체험</text>
      <rect x="0" y="136" width="128" height="36" fill="#285f52"/><rect x="128" y="136" width="128" height="36" fill="#23536b"/>
      <text x="64" y="162" font-size="26" fill="#fff0cf">기상 07</text><text x="192" y="162" font-size="26" fill="#fff0cf">해양 08</text>
      <text x="64" y="193" font-size="18">관람 안내</text><text x="192" y="193" font-size="18">바다 탐험</text>
      <text x="64" y="215" font-size="13">09:00 — 18:00</text><text x="192" y="215" font-size="13">오늘의 체험 전시</text>
      <rect x="0" y="224" width="128" height="32" fill="#e9cf89"/><rect x="128" y="224" width="128" height="32" fill="#23536b"/>
      <text x="64" y="246" font-size="18">어서 오세요</text><text x="192" y="246" font-size="18" fill="#fff0cf">관리실</text>
    </g></svg>`, 256, 256);
  return [signs, details, await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream, seed: 225 })];
}
