import { PALETTE, drawing, fabricTexture, metalTexture, paintTexture } from '../../style.mjs';

export const REGION = {
  mechanic: [0, 0, 170, 60], warehouse: [170, 0, 170, 60], courier: [340, 0, 172, 60],
  tool: [0, 60, 256, 100], parcel: [256, 60, 256, 100],
  inventory: [0, 160, 256, 280], cloth: [256, 160, 128, 280],
  backMechanic: [0, 440, 170, 72], backWarehouse: [170, 440, 170, 72], backCourier: [340, 440, 172, 72],
  fragile: [384, 160, 128, 140], bag: [384, 300, 128, 140],
};
const text = (x, y, str, size = 19, fill = '#42515b', anchor = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${str}</text>`;
const barcode = (x, y, w, h) => Array.from({ length: 38 }, (_, i) => `<rect x="${x + i * w / 38}" y="${y}" width="${i % 5 === 0 ? 2.4 : 1.2}" height="${h}" fill="#53606a"/>`).join('');

export async function bundleTextures() {
  // Three neutral material maps and one shared print sheet serve all six.
  // Base factors compensate their neutral map value, preserving source hues.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="white"/>
    <g stroke="#afb9b3" stroke-width="1.5" fill="none">
      <rect x="5" y="5" width="160" height="50" rx="6"/><rect x="175" y="5" width="160" height="50" rx="6"/><rect x="345" y="5" width="162" height="50" rx="6"/>
    </g>
    ${text(85, 28, '정비', 24)}${text(85, 46, '안전 점검 · 01', 12)}
    ${text(255, 28, '물류', 24)}${text(255, 46, '입출고 관리 · 02', 12)}
    ${text(426, 28, '배송', 24)}${text(426, 46, '친절 배송 · 03', 12)}
    <rect x="8" y="68" width="240" height="84" rx="7" fill="none" stroke="#9faeac" stroke-width="2"/>
    ${text(128, 101, '정비 도구', 26)}${text(128, 124, '사용 후 제자리에', 15)}${barcode(79, 133, 100, 12)}
    <rect x="264" y="68" width="240" height="84" rx="5" fill="none" stroke="#9faeac" stroke-width="2"/>
    ${text(279, 87, '안전 배송', 18, '#42515b', 'start')}${text(491, 86, 'TG · 083', 12, '#66706c', 'end')}
    <path d="M278 96H492" stroke="#b3b9b3"/>${text(279, 115, '받는 곳  우리 동네', 16, '#42515b', 'start')}
    ${barcode(278, 124, 152, 19)}${text(488, 145, '03', 17, '#42515b', 'end')}
    <rect x="7" y="167" width="242" height="266" rx="4" fill="none" stroke="#a8b1a9" stroke-width="2"/>
    ${text(128, 195, '재고 점검', 26)}${text(128, 216, '입고 · 수량을 확인해요', 13)}
    <path d="M20 227H236M20 260H236M20 301H236M20 342H236M20 383H236M155 227V383M203 227V383" fill="none" stroke="#b3bbb2" stroke-width="1.4"/>
    ${text(80, 250, '품목', 17)}${text(180, 250, '수량', 15)}${text(220, 250, '확인', 12)}
    ${text(76, 286, '부품 A', 18)}${text(179, 286, '12', 18)}${text(76, 327, '작업 장갑', 17)}${text(179, 327, '08', 18)}
    ${text(76, 368, '포장 상자', 17)}${text(179, 368, '24', 18)}
    <g stroke="#718d83" stroke-width="3" fill="none"><path d="M211 278l6 6 10-13M211 319l6 6 10-13M211 360l6 6 10-13"/></g>
    ${text(80, 409, '확인 완료', 16)}${barcode(151, 394, 82, 22)}
    <g stroke="#c4c7c1" fill="none" stroke-width="1.1" stroke-dasharray="4 3">
      <rect x="263" y="167" width="114" height="266" rx="5"/>
      <path d="M269 190H371M269 223H371M269 188V287Q320 307 371 287V188M269 326H371M271 334V414M369 334V414"/>
    </g>
    <path d="M271 226H369" stroke="#a8b1ab" stroke-width="2"/>
    <circle cx="320" cy="207" r="4" fill="#a2ada7"/>
    <g stroke="#78867d" fill="none" stroke-width="5"><path d="M410 256V195l-12 14m12-14 12 14M478 256V195l-12 14m12-14 12 14M396 268H493"/></g>
    ${text(448, 287, '이쪽이 위', 18)}
    <rect x="390" y="307" width="116" height="126" rx="7" fill="none" stroke="#c2c6be" stroke-width="1.8" stroke-dasharray="4 3"/>
    <path d="M397 339H499M402 347V416M494 347V416" stroke="#bcc3b9" fill="none"/>
    <circle cx="448" cy="328" r="4" fill="#a2aca2"/>
    ${text(85, 471, '안전 점검', 23)}${text(85, 494, '정비 · 080', 14)}
    ${text(255, 471, '물류 관리', 23)}${text(255, 494, '입고 · 출고', 14)}
    ${text(426, 471, '안전 배송', 23)}${text(426, 494, '배송 · 083', 14)}
  </svg>`;
  return [await fabricTexture(PALETTE.white, { size: 128, seed: 214 }), await paintTexture(PALETTE.white, { size: 128, chips: 1, seed: 214 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 214 }), await drawing(svg, 512, 512)];
}
