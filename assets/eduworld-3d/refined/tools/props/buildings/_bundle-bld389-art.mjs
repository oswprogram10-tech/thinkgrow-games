import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';

function sign(kind, B, x, y) {
  const hockey = kind === 'hockey';
  const bg = hockey ? (B ? '#214d73' : '#176b78') : (B ? '#396b59' : '#6b7440');
  const ink = hockey ? '#d9f1ec' : '#fff0c7';
  const icon = hockey
    ? '<path d="M34 25 L43 48 M43 48 L67 59" fill="none" stroke="#e4bd70" stroke-width="6" stroke-linecap="round"/><path d="M33 23 Q43 17 52 25 L47 44 H34 Z" fill="#f4f0d9" stroke="#193b5b" stroke-width="3"/><circle cx="68" cy="60" r="6" fill="#d95d4f"/>'
    : '<circle cx="43" cy="38" r="19" fill="#f5f0dc" stroke="#d77862" stroke-width="5"/><circle cx="43" cy="38" r="9" fill="none" stroke="#396b59" stroke-width="3"/><path d="M72 17 L58 56" stroke="#d6a25d" stroke-width="7" stroke-linecap="round"/><path d="M52 52 L69 58" stroke="#6b4e38" stroke-width="5" stroke-linecap="round"/>';
  const title = hockey ? '아이스하키' : '컬링';
  const sub = hockey ? (B ? '전용관 · 링크 B' : '전용관 · 링크 A') : (B ? '컬링장 · 링크 B' : '컬링장 · 링크 A');
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" rx="8" fill="${bg}"/><rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="#efcf8b" stroke-width="3"/>` +
    `<circle cx="43" cy="39" r="29" fill="#fff8e2" opacity=".9"/>${icon}<g ${font} fill="${ink}" font-weight="bold"><text x="163" y="42" font-size="29">${title}</text><text x="163" y="72" font-size="21">${sub}</text><text x="163" y="101" font-size="14">생활체육 · 매일 운영</text></g></g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${sign('hockey', false, 0, 0)}${sign('hockey', true, 256, 0)}${sign('curling', false, 0, 128)}${sign('curling', true, 256, 128)}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff6df"/><g ${font} font-weight="bold"><rect x="0" y="0" width="128" height="32" fill="#176b78"/><rect x="128" y="0" width="128" height="32" fill="#214d73"/><rect y="32" width="128" height="32" fill="#6b7440"/><rect x="128" y="32" width="128" height="32" fill="#396b59"/><rect y="64" width="128" height="32" fill="#d95d4f"/><rect x="128" y="64" width="128" height="32" fill="#c9834d"/><rect y="96" width="256" height="32" fill="#38544d"/><rect y="128" width="256" height="32" fill="#756344"/><rect y="160" width="256" height="32" fill="#e0b765"/><rect y="192" width="256" height="32" fill="#4b5e70"/><text x="64" y="23" font-size="20" fill="#fff8df">운영중</text><text x="192" y="23" font-size="20" fill="#fff8df">12-02 B</text><text x="64" y="55" font-size="18" fill="#fff8df">안내 데스크</text><text x="192" y="55" font-size="18" fill="#fff8df">12-03 B</text><text x="64" y="87" font-size="20" fill="#fff8df">하키 장비</text><text x="192" y="87" font-size="20" fill="#fff8df">컬링 스톤</text><text x="128" y="119" font-size="18" fill="#fff8df">후문 · STAFF ONLY</text><text x="128" y="151" font-size="18" fill="#fff8df">안전 수칙</text><text x="128" y="183" font-size="18" fill="#263b36">A 12-02  B 12-03</text><text x="128" y="215" font-size="17" fill="#fff8df">ICE SPORTS CENTER</text></g></svg>`, 256, 256),
    woodTexture('oak', { seed: 389, size: 128, marks: false }),
  ]);
  return cached;
}
