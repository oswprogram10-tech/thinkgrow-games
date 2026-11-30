import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const pencils = [['#e8a0a0', 20], ['#a9cbd6', 34], ['#f0dc9a', 48], ['#b6d3a4', 62]].map(([c, x]) => `<rect x="${x}" y="48" width="10" height="52" fill="${c}"/><path d="M${x} 48 L${x + 5} 36 L${x + 10} 48Z" fill="#e9d1b0"/>`).join('');
const books = [['#e8a0a0', 78], ['#9ec3d4', 92], ['#f0dc9a', 106]].map(([c, x]) => `<rect x="${x}" y="52" width="13" height="48" fill="${c}" stroke="#fff8" stroke-width="2"/>`).join('');
export default (row) => shop(row, {
  name: '문구점', sub: '학용품 · 사무용품', seed: 91, wall: [244, 226, 206], roof: [150, 170, 186], door: P.sky, signBg: [236, 164, 150], awning: [P.blush, P.ivory], stall: P.butter, shutter: P.mint,
  icon: '<rect x="4" y="22" width="14" height="70" rx="3" fill="#fffaf0"/><path d="M4 22 L11 6 L18 22Z" fill="#fff4d6"/>', plate: '11-4', board: ['신학기', '노트 할인'], note: '일요일 휴무',
  goodsL: pencils + `<rect x="14" y="26" width="100" height="6" fill="#fff6"/>`, goodsR: books + '<circle cx="36" cy="82" r="16" fill="#e8a0a0"/><circle cx="36" cy="82" r="8" fill="#fbe6e0"/><rect x="56" y="70" width="14" height="30" fill="#a9cbd6"/>',
});
