import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle"';

function sign(boulder, B, x, y) {
  const ground = boulder ? (B ? '#354e79' : '#245f69') : (B ? '#355b77' : '#226b60');
  const title = boulder ? '볼더링센터' : '실내암벽등반장';
  const subtitle = boulder ? (B ? '볼더링 · 어린이 클라이밍' : '우리 동네 볼더링 교실')
    : (B ? '스포츠클라이밍 · 루트 강습' : '초보 환영 · 안전하게 즐겨요');
  const icon = boulder
    ? '<path d="M17 57 L36 37 L50 47 L68 22 L82 57Z" fill="#79a77b"/><circle cx="47" cy="30" r="6" fill="#e8bd66"/><path d="M47 36L39 48L54 51L65 41" fill="none" stroke="#f7e9c5" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="49" r="4" fill="#de9876"/><circle cx="68" cy="32" r="4" fill="#de9876"/>'
    : '<path d="M16 58 L28 36 L41 54 L54 22 L70 55 L84 38 L96 58Z" fill="#79a77b"/><circle cx="54" cy="17" r="5" fill="#e8bd66"/><path d="M54 23L48 35L59 42L70 36M48 35L39 43" fill="none" stroke="#f7e9c5" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="34" r="4" fill="#df9875"/><circle cx="72" cy="32" r="4" fill="#df9875"/><circle cx="47" cy="47" r="4" fill="#df9875"/>';
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${ground}"/>
    <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ead29a" stroke-width="3"/>
    <circle cx="55" cy="49" r="43" fill="#f3e7c6"/>${icon}
    <g ${font} fill="#fff3d6" font-weight="bold">
      <text x="169" y="41" font-size="${boulder ? 34 : 30}">${title}</text>
      <text x="169" y="68" font-size="19">${subtitle}</text>
      <text x="169" y="101" font-size="17">클라이밍 · 안전교육 · 체험</text>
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
      <rect width="128" height="64" fill="#245f69"/><rect x="128" width="128" height="64" fill="#354e79"/>
      <rect y="64" width="128" height="64" fill="#226b60"/><rect x="128" y="64" width="128" height="64" fill="#355b77"/>
      <rect y="128" width="128" height="88" fill="#e7d4a5"/><rect x="128" y="128" width="128" height="88" fill="#d3ddec"/>
      <rect y="224" width="128" height="32" fill="#226b60"/><rect x="128" y="224" width="128" height="32" fill="#354e79"/>
      <g ${font} fill="#fff2d1" font-weight="bold">
        <text x="64" y="25" font-size="21">13-06 A</text><text x="192" y="25" font-size="21">13-06 B</text>
        <text x="64" y="89" font-size="21">13-07 A</text><text x="192" y="89" font-size="21">13-07 B</text>
        <text x="64" y="154" font-size="18">암벽화 · 초크백</text><text x="192" y="154" font-size="18">볼더링 · 매트</text>
        <text x="64" y="184" font-size="15">안전벨트 대여 · 강습 접수</text><text x="192" y="184" font-size="15">초급 · 중급 · 자유 이용</text>
        <text x="64" y="246" font-size="18">운영중</text><text x="192" y="246" font-size="17">안전수칙</text>
      </g>
      <g stroke="#e6ce98" stroke-width="4"><path d="M12 207H116M140 207H244"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 391, size: 128, marks: false }),
  ]);
  return cached;
}
