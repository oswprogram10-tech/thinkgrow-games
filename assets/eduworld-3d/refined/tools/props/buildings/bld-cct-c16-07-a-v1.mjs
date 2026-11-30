import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const paw = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}"><ellipse cx="0" cy="8" rx="11" ry="9"/><circle cx="-12" cy="-6" r="5"/><circle cx="-4" cy="-13" r="5"/><circle cx="6" cy="-13" r="5"/><circle cx="14" cy="-6" r="5"/></g>`;
const dog = `<rect x="14" y="14" width="100" height="86" rx="6" fill="#fffaf0" opacity="0.7"/><ellipse cx="64" cy="70" rx="26" ry="22" fill="#d9b48a"/><circle cx="64" cy="44" r="19" fill="#d9b48a"/><ellipse cx="46" cy="42" rx="7" ry="14" fill="#b88e66"/><ellipse cx="82" cy="42" rx="7" ry="14" fill="#b88e66"/><circle cx="57" cy="42" r="3" fill="#4c3a2c"/><circle cx="71" cy="42" r="3" fill="#4c3a2c"/><ellipse cx="64" cy="50" rx="6" ry="4" fill="#4c3a2c"/>`;
const cat = `<rect x="14" y="14" width="100" height="86" rx="6" fill="#fffaf0" opacity="0.7"/><ellipse cx="64" cy="72" rx="24" ry="22" fill="#cfc7bd"/><circle cx="64" cy="46" r="18" fill="#cfc7bd"/><path d="M48 36 l2 -18 l12 10Z M80 36 l-2 -18 l-12 10Z" fill="#cfc7bd"/><circle cx="57" cy="45" r="3" fill="#3f4a3c"/><circle cx="71" cy="45" r="3" fill="#3f4a3c"/><path d="M60 52 h8" stroke="#a77" stroke-width="2"/>${paw(100, 86, 0.5, '#b6d3a4')}`;
export default (row) => shop(row, {
  gable: true, name: '동물병원', sub: '강아지 · 고양이 진료', seed: 96, wall: [244, 236, 220], roof: [172, 190, 150], door: P.sage, signBg: [128, 172, 140], awning: [P.sage, P.ivory], stall: P.sage, shutter: P.butter, curtain: P.butter,
  icon: paw(34, 54, 1.4, '#fffaf0'), plate: '16-7', board: ['건강검진', '예방접종'], hours: '10:00~20:00', note: '응급 상담 가능',
  goodsL: dog, goodsR: cat,
  extra({ M, box, cylinder, fr, hx, zf, ex, side }) {
    // a dog bowl and water bowl by the door, a tiny kennel, a pet-food crate
    const x = ex + side * -0.75;
    cylinder(M.metal, x, 0.025, zf + 0.12, 0.08, 0.05, { seg: 10, res: 5 }); cylinder(M.sky ?? M.shutter, x + 0.2, 0.025, zf + 0.12, 0.07, 0.05, { seg: 10, res: 5 });
    const kx = -side * (hx - 1.3); box(M.wood, kx, 0.17, zf + 0.12, 0.34, 0.3, 0.2); box(M.roof, kx, 0.36, zf + 0.12, 0.4, 0.06, 0.24); box(M.dark, kx, 0.15, zf + 0.225, 0.16, 0.2, 0.01);
    fr.cel(ex + 0.62, 1.2, 0.015, 0.12, 0.12, 7);
  },
});
