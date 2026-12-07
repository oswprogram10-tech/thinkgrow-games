import { PALETTE, drawing, tileTexture, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= (async () => {
    const names = ['전자부품 실장 공장', '광학 렌즈 제조동', '광섬유 인발 공장', '배터리 셀 제조 공장'];
    const subtitles = ['정밀 실장 · 품질 검사', '연마 · 코팅 · 광학 검사', '유리에서 빛의 길로', '셀 조립 · 충전 · 출하'];
    const accents = ['#b2decd', '#b0d0e0', '#ccc0e2', '#f2c4aa'];
    const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="#f8f4e8"/><rect x="4" y="4" width="504" height="56" rx="6" fill="none" stroke="${accents[i]}" stroke-width="5"/><rect x="13" y="16" width="27" height="30" rx="4" fill="${accents[i]}"/><path d="M19 25h15m-15 6h15m-15 6h15" stroke="#5c708c" stroke-width="2"/><text x="270" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#405964">${name}</text><text x="270" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">${subtitles[i]}</text></g>`).join('');
    const tile = (i, svg) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${svg}</g>`;
    const text = (s, y = 35, size = 16, color = '#5c708c') => `<text x="32" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${s}</text>`;
    let details = '';
    for (let i = 0; i < 4; i++) details += tile(i, `<rect width="64" height="64" rx="6" fill="#5c708c"/><rect x="4" y="4" width="56" height="56" rx="4" fill="none" stroke="#f8f4e8" stroke-width="2"/>${text(`${45 + i}`, 40, 30, '#f8f4e8')}`);
    details += tile(4, '<rect width="64" height="64" fill="#35434a"/><rect x="4" y="5" width="56" height="8" fill="#b2decd"/><path d="M6 48h52M6 23v25" fill="none" stroke="#b0d0e0"/><path d="m8 42 8-7 7 3 8-13 8 6 10-9 8 3" fill="none" stroke="#b2decd" stroke-width="2"/><g fill="#f0dea0"><rect x="7" y="55" width="13" height="3"/><rect x="26" y="55" width="13" height="3"/><rect x="45" y="55" width="13" height="3"/></g>');
    details += tile(5, `<rect width="64" height="64" rx="4" fill="#f8f4e8"/><path d="m32 5 22 32H10Z" fill="#f0dea0" stroke="#5c708c" stroke-width="2"/>${text('!', 29, 24)}${text('안전제일', 53, 12)}`);
    details += tile(6, `<rect width="64" height="64" fill="#f8f4e8"/>${text('검사완료', 22, 12)}<circle cx="32" cy="43" r="15" fill="#b2decd"/><path d="m23 43 6 6 13-14" fill="none" stroke="#5c708c" stroke-width="4"/>`);
    details += tile(7, `<rect width="64" height="64" fill="#f8f4e8"/>${text('분리수거', 22, 12)}<path d="m32 29 13 20H19Z" fill="none" stroke="#78b2b0" stroke-width="5"/>`);
    details += tile(8, `<rect width="64" height="64" fill="#b2decd"/>${text('클린룸', 25, 15)}${text('신발 교체', 46, 10)}`);
    details += tile(9, `<rect width="64" height="64" fill="#f8f4e8"/>${text('광학 검사', 22, 12)}<circle cx="32" cy="43" r="14" fill="#b0d0e0" stroke="#5c708c" stroke-width="2"/><circle cx="32" cy="43" r="7" fill="#f8f4e8"/>`);
    details += tile(10, `<rect width="64" height="64" fill="#f8f4e8"/>${text('셀 숙성', 24, 14)}${text('충전 중', 46, 13, '#78b2b0')}`);
    details += tile(11, `<rect width="64" height="64" fill="#f8f4e8"/>${text('정밀 부품', 18, 11)}${text('취급 주의', 34, 10)}<path d="M8 42v15m3-15v15m5-15v15m4-15v15m6-15v15m3-15v15m5-15v15m7-15v15m3-15v15m5-15v15m5-15v15" stroke="#56585c" stroke-width="2"/>`);
    details += tile(12, `<rect width="64" height="64" fill="#f8f4e8"/>${text('인발 제어', 23, 12)}${text('자동 운전', 45, 12, '#78b2b0')}`);
    details += tile(13, '<rect width="64" height="64" fill="#bec2c6"/><g fill="#56585c">'+Array.from({length:7},(_,i)=>`<rect x="7" y="${7+i*7}" width="50" height="3" rx="1"/>`).join('')+'</g>');
    details += tile(14, `<rect width="64" height="64" fill="#f8f4e8"/>${text('방문 안내', 20, 12)}${text('사무실 →', 43, 11)}`);
    details += tile(15, `<rect width="64" height="64" fill="#f0dea0"/>${text('출하 대기', 26, 13)}${text('45 · 48', 47, 12)}`);
    return [
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${details}</svg>`, 256, 256),
      await tileTexture(PALETTE.ivory, { count: 4, size: 128, grout: PALETTE.cream }),
      await woodTexture('oak', { size: 128, marks: false }),
    ];
  })();
}
