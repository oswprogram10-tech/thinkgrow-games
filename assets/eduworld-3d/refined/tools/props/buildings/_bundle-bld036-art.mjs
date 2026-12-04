import { PALETTE, drawing, tileTexture, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= (async () => {
    const names = ['음료 병입 공장', '제과 제빵 대량생산 공장', '산업 제재소', '합판 제조 공장'];
    const subtitles = ['세척 · 충전 · 포장', '반죽 · 발효 · 굽기', '원목에서 반듯한 목재로', '겹겹이 단단한 우리 목재'];
    const accents = ['#b2decd', '#f2c4aa', '#bacc a8'.replace(' ', ''), '#b0d0e0'];
    const text = (s, y = 35, size = 15, color = '#5c708c') => `<text x="32" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${s}</text>`;
    const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="#f8f4e8"/><rect x="4" y="4" width="504" height="56" rx="5" fill="none" stroke="${accents[i]}" stroke-width="5"/><circle cx="30" cy="32" r="18" fill="${accents[i]}"/><path d="M22 21h16v22H22zM22 29h16m-8-8v22" fill="none" stroke="#5c708c" stroke-width="2"/><text x="274" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i === 1 ? 27 : 31}" fill="#5c708c">${name}</text><text x="274" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">${subtitles[i]}</text></g>`).join('');
    const tile = (i, svg) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${svg}</g>`;
    let detail = '';
    for (let i = 0; i < 4; i++) detail += tile(i, `<rect width="64" height="64" rx="6" fill="#5c708c"/><rect x="4" y="4" width="56" height="56" rx="4" stroke="#f8f4e8" fill="none" stroke-width="2"/>${text(`${69 + i}`, 43, 31, '#f8f4e8')}`);
    detail += tile(4, `<rect width="64" height="64" fill="#56585c"/><rect x="4" y="5" width="56" height="8" fill="#b2decd"/><path d="M6 47h52M6 21v26" stroke="#bec2c6" fill="none"/><path d="m8 40 8-8 8 4 10-12 8 4 13-8" fill="none" stroke="#b2decd" stroke-width="3"/>${text('자동 운전', 59, 9, '#f8f4e8')}`);
    detail += tile(5, `<rect width="64" height="64" fill="#f8f4e8"/><path d="m32 5 23 33H9Z" fill="#f0dea0" stroke="#5c708c" stroke-width="2"/>${text('!', 30, 24)}${text('안전제일', 55, 12)}`);
    detail += tile(6, `<rect width="64" height="64" fill="#f8f4e8"/>${text('검사완료', 19, 12)}<circle cx="32" cy="42" r="15" fill="#b2decd"/><path d="m23 42 6 6 13-14" stroke="#5c708c" stroke-width="4" fill="none"/>`);
    detail += tile(7, `<rect width="64" height="64" fill="#f8f4e8"/>${text('분리수거', 19, 12)}<path d="m32 29 14 21H18Z" stroke="#78b2b0" stroke-width="5" fill="none"/>`);
    detail += tile(8, `<rect width="64" height="64" fill="#f8f4e8"/>${text('방문 안내', 22, 12)}${text('사무실 →', 45, 11)}`);
    detail += tile(9, `<rect width="64" height="64" fill="#f0dea0"/>${text('우리 음료', 20, 13)}<path d="M26 29h12v24H26zm3-7h6v7h-6" fill="#78b2b0"/>`);
    detail += tile(10, `<rect width="64" height="64" fill="#f8f4e8"/>${text('갓 구운 빵', 19, 12)}<path d="M13 49V36q0-18 19-18t19 18v13Z" fill="#f2c4aa" stroke="#ce966e" stroke-width="2"/><path d="m22 28-3 10m14-12-3 11m14-9-3 10" stroke="#f8f4e8" stroke-width="3"/>`);
    detail += tile(11, `<rect width="64" height="64" fill="#f8f4e8"/>${text('국산 목재', 18, 12)}${text('품질 보증', 33, 11)}<path d="M9 42v15m4-15v15m5-15v15m3-15v15m6-15v15m5-15v15m3-15v15m6-15v15m4-15v15m5-15v15m4-15v15" stroke="#56585c" stroke-width="2"/>`);
    detail += tile(12, `<rect width="64" height="64" fill="#f8f4e8"/>${text('영업중', 27, 18, '#78b2b0')}${text('관계자 출입', 48, 10)}`);
    detail += tile(13, '<rect width="64" height="64" fill="#bec2c6"/>'+Array.from({length:7},(_,i)=>`<rect x="7" y="${7+i*7}" width="50" height="3" rx="1" fill="#56585c"/>`).join(''));
    detail += tile(14, `<rect width="64" height="64" fill="#b0d0e0"/>${text('출하 대기', 25, 14)}${text('검수 후 이동', 46, 10)}`);
    detail += tile(15, `<rect width="64" height="64" fill="#f8f4e8"/>${text('위생 관리', 20, 13)}<path d="M20 38q12-14 24 0v15H20Z" fill="#b2decd"/><path d="M19 35v14m26-14v14" stroke="#5c708c" stroke-width="2"/>`);
    return [
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${detail}</svg>`, 256, 256),
      await tileTexture(PALETTE.ivory, { count: 4, size: 128, grout: PALETTE.sand }),
      await woodTexture('oak', { size: 128, marks: false }),
    ];
  })();
}
