import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';

// A small furniture showroom: the shop helper keeps the original one-storey,
// hipped-roof massing while these two windows show different furniture sets.
const sofa = `
  <rect x="8" y="92" width="112" height="9" rx="3" fill="#c6aa87"/>
  <rect x="14" y="60" width="100" height="38" rx="9" fill="#d8a79a"/>
  <rect x="18" y="44" width="92" height="36" rx="10" fill="#e7bbb0"/>
  <rect x="27" y="48" width="29" height="24" rx="6" fill="#f2d7c8"/>
  <rect x="64" y="48" width="29" height="24" rx="6" fill="#f2d7c8"/>
  <rect x="22" y="82" width="34" height="12" rx="4" fill="#c88f86"/>
  <rect x="72" y="82" width="34" height="12" rx="4" fill="#c88f86"/>
  <path d="M25 101v13 M103 101v13" stroke="#8d6c5f" stroke-width="5"/>
  <rect x="78" y="15" width="35" height="5" fill="#b99670"/>
  <path d="M95 20v17" stroke="#b99670" stroke-width="4"/>
  <circle cx="95" cy="13" r="9" fill="#f2d79d"/>
  <rect x="13" y="109" width="53" height="5" fill="#d3bd9b"/>
`;

const dining = `
  <rect x="15" y="76" width="98" height="10" rx="3" fill="#b98961"/>
  <rect x="23" y="86" width="7" height="28" fill="#8a6650"/>
  <rect x="98" y="86" width="7" height="28" fill="#8a6650"/>
  <rect x="30" y="46" width="68" height="9" rx="4" fill="#d8b58c"/>
  <rect x="35" y="55" width="8" height="20" fill="#9a7155"/>
  <rect x="85" y="55" width="8" height="20" fill="#9a7155"/>
  <path d="M10 98h20v16H10z M98 98h20v16H98z" fill="#8db4ad"/>
  <path d="M14 99v15 M26 99v15 M102 99v15 M114 99v15" stroke="#6f918c" stroke-width="3"/>
  <rect x="50" y="21" width="28" height="15" rx="3" fill="#d4a9a0"/>
  <rect x="45" y="36" width="38" height="6" fill="#b78876"/>
  <path d="M59 42v28 M69 42v28" stroke="#8d6a58" stroke-width="3"/>
  <circle cx="64" cy="13" r="10" fill="#f2d79d"/>
`;

export default (row) => shop(row, {
  name: '가구점',
  sub: '소파 · 식탁 · 침대',
  seed: 109,
  wall: [239, 229, 205],
  roof: [113, 139, 145],
  door: [104, 155, 151],
  signBg: [118, 157, 145],
  awning: [[190, 212, 182], P.ivory],
  stall: [225, 202, 166],
  shutter: P.sage,
  trim: P.ivory,
  curtain: [196, 215, 218],
  icon: '<path d="M8 78V45Q8 31 22 31H48Q62 31 62 45V78" fill="none" stroke="#fffaf0" stroke-width="7"/><path d="M15 58H55" stroke="#fffaf0" stroke-width="6"/><path d="M18 79V91M52 79V91" stroke="#fffaf0" stroke-width="6"/>',
  plate: '9-3',
  board: ['봄맞이', '전 품목 세일'],
  hours: '10:00~20:00',
  note: '월요일 휴무',
  goodsL: sofa,
  goodsR: dining,
  posterText: '새 가구 입고',
  extra: (c) => {
    const { M, box, cylinder, decal, cell } = c;
    const front = c.zf + 0.04;

    // A compact blade sign makes the shop legible from the street without
    // changing the original front elevation or roof silhouette.
    const bx = -c.hx + 0.26;
    box(M.metal, bx, 1.92, c.zf + 0.08, 0.035, 0.5, 0.035);
    box(M.signc, bx, 1.72, c.zf + 0.22, 0.72, 0.38, 0.04);
    decal(M.sign, bx, 1.72, c.zf + 0.245, 0.64, 0.3, '+z');

    // A little display table and upholstered chair sit just outside the right
    // window, grounded on the paving and kept clear of the entrance step.
    const tx = 1.22;
    box(M.wood, tx, 0.54, front, 0.72, 0.08, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.dark, tx + sx * 0.27, 0.26, front + sz * 0.1, 0.045, 0.52, 0.045);
    box(M.stall, 1.22, 0.8, front, 0.42, 0.08, 0.25);
    box(M.stall, 1.22, 1.05, front + 0.07, 0.42, 0.46, 0.08);
    box(M.wood, 1.22, 0.84, front + 0.02, 0.42, 0.07, 0.08);
    const benchX = 1.78;
    box(M.wood, benchX, 0.34, front, 0.52, 0.07, 0.2);
    box(M.stall, benchX, 0.41, front, 0.42, 0.06, 0.16);
    for (const sx of [-1, 1]) box(M.dark, benchX + sx * 0.19, 0.17, front, 0.045, 0.28, 0.14);

    // A small mattress roll and two timber sample boards reinforce the shop's
    // furniture purpose in the front display without adding another texture.
    cylinder(M.red, -1.1, 0.28, front + 0.06, 0.13, 0.62, { axis: 'x', seg: 8, res: 5 });
    box(M.wood, -1.1, 0.64, front + 0.06, 0.62, 0.04, 0.24);
    box(M.wood, -1.32, 0.92, front + 0.06, 0.05, 0.5, 0.2);
    box(M.crate, -1.23, 0.92, front + 0.06, 0.05, 0.5, 0.2);

    // Rooftop water tank, kept below the catalog height, plus a short vent.
    for (const sx of [-1, 1]) box(M.metal, -1.05 + sx * 0.13, 2.95, -0.72, 0.035, 0.16, 0.035);
    cylinder(M.tank, -1.05, 3.12, -0.72, 0.21, 0.28, { seg: 10, res: 5 });
    cylinder(M.trim, -1.05, 3.27, -0.72, 0.22, 0.035, { seg: 10, res: 5 });
    cylinder(M.metal, -1.05, 2.91, -0.72, 0.035, 0.18, { seg: 8, res: 5 });

    // A tiny hanging OPEN notice and a floor mat add a welcoming threshold.
    c.fr.cel(c.ex - 0.2, 1.62, 0.08, 0.28, 0.19, 0);
    box(M.dark, c.ex, 0.018, c.zf + 0.12, 0.78, 0.025, 0.28);
    box(M.wood, c.ex, 0.035, c.zf + 0.12, 0.7, 0.02, 0.22);
  },
});
