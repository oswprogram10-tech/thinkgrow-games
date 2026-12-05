import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';

function sign(kind, B, x, y) {
  const hockey = kind === 'hockey';
  const bg = hockey ? (B ? '#214d73' : '#176b78') : (B ? '#396b59' : '#6b7440');
  const ink = hockey ? '#d9f1ec' : '#fff0c7';
  const icon = hockey
    ? '<path d="M22 13 L35 43 M35 43 L54 51" fill="none" stroke="#e4bd70" stroke-width="5" stroke-linecap="round"/><path d="M21 12 Q30 7 38 14 L34 36 H22 Z" fill="#f4f0d9" stroke="#193b5b" stroke-width="2"/><circle cx="54" cy="50" r="5" fill="#d95d4f"/>'
    : '<circle cx="31" cy="31" r="18" fill="#f5f0dc" stroke="#d77862" stroke-width="4"/><circle cx="31" cy="31" r="8" fill="none" stroke="#396b59" stroke-width="3"/><path d="M56 10 L45 47" stroke="#d6a25d" stroke-width="6" stroke-linecap="round"/><path d="M40 43 L57 49" stroke="#6b4e38" stroke-width="4"/>';
  const title = hockey ? '아이스하키' : '컬링장';
  const sub = hockey ? (B ? '전용관 · B 링크' : '전용관 · A 링크') : (B ? '동네 컬링 · B' : '동네 컬링 · A');
  return `<g transform="translate(${x} ${y})"><rect width="256" height="64" rx="5" fill="${bg}"/><rect x="3" y="3" width="250" height="58" rx="4" fill="none" stroke="#efcf8b" stroke-width="2"/>` +
    `<circle cx="31" cy="31" r="25" fill="#fff8e2" opacity=".9"/>${icon}<g ${font} fill="${ink}" font-weight="bold"><text x="158" y="28" font-size="21">${title}</text><text x="158" y="49" font-size="13">${sub} · 생활체육</text></g></g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${sign('hockey', false, 0, 0)}${sign('hockey', true, 256, 64)}${sign('curling', false, 0, 128)}${sign('curling', true, 256, 192)}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff6df"/><g ${font} font-weight="bold"><rect x="0" y="0" width="128" height="32" fill="#176b78"/><rect x="128" y="0" width="128" height="32" fill="#214d73"/><rect y="32" width="128" height="32" fill="#6b7440"/><rect x="128" y="32" width="128" height="32" fill="#396b59"/><rect y="64" width="128" height="32" fill="#d95d4f"/><rect x="128" y="64" width="128" height="32" fill="#c9834d"/><rect y="96" width="256" height="32" fill="#38544d"/><rect y="128" width="256" height="32" fill="#756344"/><rect y="160" width="256" height="32" fill="#e0b765"/><rect y="192" width="256" height="32" fill="#4b5e70"/><text x="64" y="23" font-size="20" fill="#fff8df">운영중</text><text x="192" y="23" font-size="20" fill="#fff8df">12-02 B</text><text x="64" y="55" font-size="18" fill="#fff8df">안내 데스크</text><text x="192" y="55" font-size="18" fill="#fff8df">12-03 B</text><text x="64" y="87" font-size="20" fill="#fff8df">하키 장비</text><text x="192" y="87" font-size="20" fill="#fff8df">컬링 스톤</text><text x="128" y="119" font-size="18" fill="#fff8df">후문 · STAFF ONLY</text><text x="128" y="151" font-size="18" fill="#fff8df">안전 수칙</text><text x="128" y="183" font-size="18" fill="#263b36">A 12-02  B 12-03</text><text x="128" y="215" font-size="17" fill="#fff8df">ICE SPORTS CENTER</text></g></svg>`, 256, 256),
    woodTexture('oak', { seed: 389, size: 128, marks: false }),
  ]);
  return cached;
}
