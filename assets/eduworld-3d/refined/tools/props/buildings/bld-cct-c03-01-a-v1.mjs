// 백반집 · A · 기본형: a modest one-storey Korean neighbourhood diner.
// Keep the original's compact cream box, low hipped roof, front awning and central door,
// then make the street read as a lived-in place with visible side dishes, menus and service gear.
import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';

const foodLeft = `
  <rect x="8" y="78" width="112" height="22" rx="3" fill="#d9b98a"/>
  <rect x="12" y="70" width="30" height="10" rx="4" fill="#fff7e8" stroke="#d6a879" stroke-width="3"/>
  <rect x="49" y="68" width="30" height="12" rx="5" fill="#e9b19c" stroke="#c98278" stroke-width="3"/>
  <rect x="86" y="71" width="27" height="9" rx="4" fill="#b6d3a4" stroke="#7ca477" stroke-width="3"/>
  <circle cx="27" cy="55" r="17" fill="#f8f1df" stroke="#c98278" stroke-width="4"/>
  <circle cx="27" cy="55" r="8" fill="#e39c78"/>
  <circle cx="63" cy="51" r="18" fill="#f8f1df" stroke="#8eb6a6" stroke-width="4"/>
  <circle cx="63" cy="51" r="8" fill="#e8c36f"/>
  <circle cx="100" cy="54" r="16" fill="#f8f1df" stroke="#9eb5ce" stroke-width="4"/>
  <circle cx="100" cy="54" r="7" fill="#79a36d"/>
  <path d="M12 39 Q24 29 38 39 M48 34 Q62 24 77 35 M87 38 Q99 28 112 39" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>
`;

const foodRight = `
  <rect x="8" y="79" width="112" height="21" rx="3" fill="#d9b98a"/>
  <rect x="14" y="65" width="27" height="35" rx="4" fill="#e3a06f"/>
  <rect x="18" y="58" width="19" height="9" rx="3" fill="#c77f60"/>
  <path d="M23 57 C18 47 29 43 25 33 M31 57 C38 47 29 42 34 34" fill="none" stroke="#fffaf0" stroke-width="4" opacity=".85"/>
  <rect x="48" y="70" width="30" height="30" rx="4" fill="#b6d3a4"/>
  <circle cx="63" cy="67" r="13" fill="#fff7e8" stroke="#7ca477" stroke-width="4"/>
  <circle cx="63" cy="67" r="5" fill="#d18a67"/>
  <rect x="87" y="63" width="29" height="37" rx="4" fill="#9eb5ce"/>
  <rect x="91" y="68" width="21" height="8" rx="3" fill="#fff7e8"/>
  <path d="M96 58 Q101 48 106 58" fill="none" stroke="#fffaf0" stroke-width="4"/>
`;

export default (row) => shop(row, {
  name: '백반집',
  sub: '정성 가득 · 오늘의 반찬',
  seed: 103,
  wall: [241, 232, 207],
  roof: [116, 137, 142],
  door: [75, 125, 120],
  signBg: [94, 137, 126],
  awning: [[146, 181, 125], P.ivory],
  stall: [232, 204, 151],
  shutter: [165, 193, 157],
  trim: P.ivory,
  curtain: [223, 229, 214],
  icon: '<path d="M10 52 Q30 34 50 52" fill="none" stroke="#fffaf0" stroke-width="7"/><path d="M17 53 H43 V78 H17Z" fill="#fffaf0"/><path d="M22 60 Q30 70 38 60" fill="none" stroke="#8fb89d" stroke-width="4"/>',
  plate: '03-01',
  board: ['오늘의 백반', '제육 · 된장찌개'],
  hours: '11:00~20:30',
  note: '일요일 휴무',
  goodsL: foodLeft,
  goodsR: foodRight,
  posterText: '따뜻한 한 끼',
  extra: (c) => {
    const { M, box, cylinder } = c;
    const front = c.zf + 0.26;

    // A small service bin and a stack of reusable meal trays beside the entrance.
    box(M.dark, -1.05, 0.22, front, 0.34, 0.42, 0.28);
    box(M.shutter, -1.05, 0.45, front, 0.38, 0.05, 0.31);
    box(M.red, -1.05, 0.31, front + 0.145, 0.12, 0.08, 0.012);
    for (let i = 0; i < 3; i++) {
      box(M.stall, -0.42, 0.11 + i * 0.075, front + 0.02, 0.4, 0.055, 0.28);
      box(M.trim, -0.42, 0.14 + i * 0.075, front + 0.165, 0.28, 0.018, 0.012);
    }

    // Three little side-dish bowls sit on the crate, a readable hint of what is sold inside.
    for (const [x, mat, fill] of [[-1.65, M.trim, M.red], [-1.48, M.trim, M.stall], [-1.31, M.trim, M.shutter]]) {
      cylinder(mat, x, 0.46, front + 0.02, 0.07, 0.035, { seg: 10, res: 5 });
      cylinder(fill, x, 0.49, front + 0.02, 0.045, 0.018, { seg: 10, res: 5 });
    }

    // Simple bicycle stand: two low hoops keep the frontage recognisable without crowding the door.
    const rackX = 1.95, rackZ = c.zf + 0.16;
    for (const x of [rackX - 0.28, rackX + 0.28]) {
      cylinder(M.metal, x, 0.16, rackZ, 0.018, 0.32, { seg: 8, res: 5 });
      cylinder(M.metal, x, 0.16, rackZ + 0.12, 0.018, 0.32, { axis: 'z', seg: 8, res: 5 });
    }
    cylinder(M.metal, rackX, 0.29, rackZ + 0.12, 0.018, 0.56, { axis: 'x', seg: 8, res: 5 });

    // A second low roof vent suggests the kitchen exhaust while staying under the catalogue height.
    cylinder(M.white, 0.98, row.h - 0.32, -0.82, 0.06, 0.3, { seg: 8, res: 5 });
    box(M.metal, 0.98, row.h - 0.16, -0.82, 0.18, 0.035, 0.18);

    // Match the rear service door to the front: the shared shop shell gives it a plain metal skin,
    // so this inset teal panel, small window and brass pull make the back elevation feel finished too.
    const back = c.F('-z');
    back.box(M.door, 1.0, 1.08, 0.07, 0.78, 1.76, 0.035);
    back.box(M.trim, 1.0, 2.0, 0.095, 0.9, 0.07, 0.035);
    back.dec(M.glass, 1.0, 1.55, 0.097, 0.42, 0.5);
    back.box(M.trim, 1.0, 1.55, 0.12, 0.03, 0.54, 0.025);
    back.box(M.trim, 1.0, 1.55, 0.12, 0.46, 0.03, 0.025);
    back.cyl(M.metal, 0.76, 1.05, 0.14, 0.012, 0.22, { axis: 'x', seg: 8, res: 5 });
  },
});
