import { drawing, woodTexture, roofTexture, WOODS } from '../../style.mjs';

export const NAMES = { officeA: [0, 0, 512, 128], officeB: [0, 128, 512, 128], bikeA: [0, 256, 512, 128], bikeB: [0, 384, 512, 128] };
export const LABELS = {
  officeA: [0, 0, 128, 64], officeB: [128, 0, 128, 64],
  bikeA: [0, 64, 128, 64], bikeB: [128, 64, 128, 64],
  busNotice: [0, 128, 128, 96], bikeNotice: [128, 128, 128, 96],
  staff: [0, 224, 128, 32], recycle: [128, 224, 128, 32],
};

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const font = 'font-family="WenQuanYi Zen Hei,sans-serif"';
    const text = (x, y, size, value, color = '#f8edce') => `<text x="${x}" y="${y}" ${font} font-size="${size}" text-anchor="middle" fill="${color}">${value}</text>`;
    let signs = '';
    for (let i = 0; i < 4; i++) {
      const y = i * 128, bike = i > 1, B = i % 2;
      const bg = B ? '#203e54' : '#234c3c';
      signs += `<g transform="translate(0 ${y})"><rect width="512" height="128" fill="${bg}"/><rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#c2a466" stroke-width="3"/>`;
      if (bike) {
        signs += `<g fill="none" stroke="#f8edce" stroke-width="4"><circle cx="39" cy="72" r="18"/><circle cx="87" cy="72" r="18"/><path d="M39 72l17-31 13 31H39l26-22 22 22-15-39h14M51 36h15"/></g>`;
      } else {
        signs += '<rect x="20" y="31" width="85" height="62" rx="10" fill="#f8edce"/><rect x="29" y="39" width="67" height="28" rx="3" fill="#75a697"/><path d="M62 39v28" stroke="#f8edce" stroke-width="3"/><circle cx="36" cy="82" r="5" fill="#bfa25c"/><circle cx="89" cy="82" r="5" fill="#bfa25c"/><path d="M30 94v9m65-9v9" stroke="#f8edce" stroke-width="9"/>';
      }
      signs += text(310, 49, bike ? 36 : 31, bike ? '자전거 주차빌딩' : '대형버스 주차장');
      signs += text(310, 87, bike ? 20 : 27, bike ? (B ? '정비 · 보관 · 안전 주차' : '우리 동네 안심 보관소') : '관리동', '#edd493');
      signs += text(310, 112, 14, bike ? '거치대에 바르게 · 통로는 비우기' : (B ? '운행 관제 · 기사 쉼터' : '주차 안내 · 관리 사무실'), '#bcd9ce');
      signs += '</g>';
    }
    let small = '<rect width="256" height="256" fill="#f4e7c7"/>';
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
      small += `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="60" rx="5" fill="${i % 2 ? '#284b61' : '#315b48'}"/>${text(64, 20, 13, '동네길')}${text(64, 49, 30, i < 2 ? `08-${i + 1}` : `09-${i - 1}`)}</g>`;
    }
    small += '<g transform="translate(0 128)"><rect x="3" y="3" width="122" height="90" fill="#f9edcf" stroke="#b18c4e" stroke-width="3"/>';
    small += text(64, 23, 18, '운행 안내', '#254b45') + text(64, 43, 13, '06:00 — 23:00', '#3d5a56') + text(64, 62, 12, '주차 문의 · 관리실', '#3d5a56') + text(64, 81, 12, '보행자 먼저!', '#a3583a') + '</g>';
    small += '<g transform="translate(128 128)"><rect x="3" y="3" width="122" height="90" fill="#f9edcf" stroke="#b18c4e" stroke-width="3"/>';
    small += text(64, 23, 18, '이용 안내', '#254b45') + text(64, 44, 12, '자전거 잠금 확인', '#3d5a56') + text(64, 63, 12, '공기 주입 · 간단 정비', '#3d5a56') + text(64, 82, 12, '통로를 비워 주세요', '#a3583a') + '</g>';
    small += '<rect x="1" y="225" width="126" height="30" fill="#315b48"/><rect x="129" y="225" width="126" height="30" fill="#315b48"/>';
    small += text(64, 247, 19, '관리실') + text(192, 247, 18, '분리수거');
    return [
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${signs}</svg>`, 512, 512),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${small}</svg>`, 256, 256),
      await woodTexture({ base: WOODS.oak.base.map(v => v * .81), grain: WOODS.oak.grain }, { size: 256, marks: false, seed: 298 }),
      await roofTexture([116, 132, 140], { size: 256, rows: 10, seed: 298 }),
    ];
  })();
}
