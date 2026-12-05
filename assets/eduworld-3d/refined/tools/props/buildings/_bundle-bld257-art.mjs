import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = ['창고형 회원제매장', '창고형 회원제매장', '전문상가', '전문상가'];
  const sub = ['회원 전용 · 대용량 알뜰 장보기', '생활용품 · 식품 · 회원 서비스', '문구 · 공예 · 생활용품', '취미 · 디자인 · 작은 가게들'];
  const colors = ['#184c40', '#24455c', '#703e32', '#356047'];
  const signs = names.map((name, i) => {
    const y = i * 64;
    return `<rect x="0" y="${y}" width="512" height="64" fill="${colors[i]}"/>
      <rect x="4" y="${y + 4}" width="504" height="56" rx="3" fill="none" stroke="#e8d8ad" stroke-width="2"/>
      <path d="M20 ${y + 27}l13 -12 13 12v21H20z" fill="#f0dfa6"/>
      <path d="M30 ${y + 22}v23m-7 -12h20" stroke="${colors[i]}" stroke-width="2"/>
      <text x="277" y="${y + 35}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="36" fill="#fff5da">${name}</text>
      <text x="277" y="${y + 53}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#e5d4a4">${sub[i]}</text>`;
  }).join('');
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f6ebcd"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="128" height="48" fill="#244e49"/><text x="64" y="33" font-size="27" fill="#fff3d1">18-5</text>
      <rect x="128" width="128" height="48" fill="#723c32"/><text x="192" y="33" font-size="27" fill="#fff3d1">18-6</text>
      <rect y="48" width="128" height="48" fill="#24455c"/><text x="64" y="81" font-size="27" fill="#fff3d1">18-5B</text>
      <rect x="128" y="48" width="128" height="48" fill="#356047"/><text x="192" y="81" font-size="27" fill="#fff3d1">18-6B</text>
      <rect y="96" width="256" height="40" fill="#b3533a"/><text x="128" y="124" font-size="24" fill="#fff5dc">영업중 · 어서오세요</text>
      <text x="128" y="163" font-size="23" fill="#244e49">직원 전용 · 출입문</text>
      <rect y="176" width="128" height="48" fill="#24455c"/><text x="64" y="196" font-size="15" fill="#fff3d1">회원 안내</text><text x="64" y="216" font-size="13" fill="#fff3d1">10:00 — 21:00</text>
      <rect x="128" y="176" width="128" height="48" fill="#723c32"/><text x="192" y="196" font-size="15" fill="#fff3d1">오늘의 가게</text><text x="192" y="216" font-size="13" fill="#fff3d1">문구 · 취미 · 공예</text>
      <text x="64" y="247" font-size="15" fill="#244e49">종이 · 재활용</text><text x="192" y="247" font-size="15" fill="#244e49">상품 입고</text>
    </g></svg>`;
  cached = await Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    drawing(labels, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream }),
  ]);
  return cached;
}
