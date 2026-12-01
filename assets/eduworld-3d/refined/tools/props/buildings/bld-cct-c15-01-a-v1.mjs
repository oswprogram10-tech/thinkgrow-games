import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const cross = (c = '#4f9a7f') => `<rect x="${64 - 9}" y="20" width="18" height="52" rx="4" fill="${c}"/><rect x="${64 - 26}" y="37" width="52" height="18" rx="4" fill="${c}"/>`;
const clin = (extra) => `<rect x="14" y="14" width="100" height="84" rx="6" fill="#fffaf0" opacity="0.85"/>${extra}`;
export default (row) => shop(row, {
  flat: true, roofSign: true, name: '가정의학과 의원', sub: '진료 월~토', seed: 93, wall: [240, 238, 228], roof: [156, 172, 170], door: P.mint, signBg: [96, 162, 140], awning: [P.mint, P.ivory], stall: P.mint, shutter: P.sky, curtain: P.mint,
  icon: '<rect x="2" y="10" width="26" height="80" rx="6" fill="#fffaf0" opacity="0"/><rect x="9" y="16" width="14" height="46" rx="3" fill="#fffaf0"/><rect x="-5" y="32" width="46" height="14" rx="3" fill="#fffaf0"/>', plate: '15-1', board: ['접수', '진료중'], hours: '09:00~18:00', note: '점심 13~14시',
  goodsL: clin(`<g transform="translate(0,14) scale(.8)">${cross()}</g><rect x="22" y="80" width="84" height="6" rx="3" fill="#bcd7cf"/>`), goodsR: clin(`<rect x="28" y="26" width="72" height="52" rx="6" fill="#e5f1ed"/>${[0, 1, 2].map((i) => `<rect x="38" y="${34 + i * 14}" width="${52 - i * 8}" height="5" rx="2" fill="#8bb8aa"/>`).join('')}`),
  extra({ M, box, cylinder, F, fr, hx, zf, ex, side }) {
    // a ramp rail and a waiting bench by the door, a green cross plaque beside the door
    box(M.metal, ex - side * 1.0, 0.65, zf + 0.16, 0.03, 0.03, 0.2);
    fr.cel(ex + 0.62, 1.2, 0.015, 0.12, 0.12, 7);
  },
});
