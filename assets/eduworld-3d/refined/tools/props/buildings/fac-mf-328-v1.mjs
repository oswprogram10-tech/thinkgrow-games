// 대기질 측정소 (air quality station): the low open cut-away hut of the original (floor, back and two full-depth
// side walls, the teal roof over the back strip), its guyed mast with the sensor arm at the left, the analyser bench
// running out through the right wall onto an outdoor shelf with its sampler head, the cabinet at the front right,
// and its landmark: the tall frame in front carrying the public air quality display, with the signboard on its beam
// (the frame's left post moved off the door, the beam still reaching over it as in the original).
import { transform } from '../../kit.mjs';
import { setup, kit, furniture, openHall, openDoor, winThrough, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld010.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.sky, P.teal, 0.35), A = css(accent), F = 'WenQuanYi Zen Hei';
const good = '#5aa9e6', ok = '#6cc28a', bad = '#f2b84b', worse = '#e8766a';

const scene1 = `
  <rect width="128" height="96" fill="${css(dark(P.navy, 0.75))}"/><rect width="128" height="12" fill="${A}"/>
  <text x="6" y="10" font-family="${F}" font-size="8" fill="#fff">PM2.5 ㎍/㎥  24h</text>
  <path d="M8 40H122M8 62H122" stroke="${css(dark(P.navy, 0.55))}" stroke-width="1"/>
  <path d="M8 70L22 64L36 66L50 52L64 48L78 56L92 44L106 50L120 46" stroke="${good}" stroke-width="2.5" fill="none"/>
  <path d="M8 78L22 74L36 76L50 68L64 70L78 72L92 64L106 68L120 66" stroke="${ok}" stroke-width="2" fill="none"/>
  <rect x="88" y="16" width="34" height="16" rx="3" fill="${good}"/><text x="105" y="28" font-family="${F}" font-size="10" text-anchor="middle" fill="#fff">좋음</text>`;
const big = `
  <rect width="128" height="128" fill="${c.ivory}"/>
  <text x="64" y="16" font-family="${F}" font-size="12" font-weight="bold" text-anchor="middle" fill="${c.navy}">바람장미</text>
  <circle cx="64" cy="72" r="44" fill="none" stroke="${c.steel}" stroke-width="2"/><circle cx="64" cy="72" r="24" fill="none" stroke="${c.steel}" stroke-width="1.5"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const r = [40, 22, 30, 16, 26, 18, 36, 20][i], a = (i * Math.PI) / 4; return `<path d="M64 72L${64 + Math.sin(a - 0.3) * r} ${72 - Math.cos(a - 0.3) * r}L${64 + Math.sin(a + 0.3) * r} ${72 - Math.cos(a + 0.3) * r}Z" fill="${i % 2 ? css(P.teal) : A}"/>`; }).join('')}
  <text x="64" y="26" font-family="${F}" font-size="9" text-anchor="middle" fill="${c.charcoal}">북</text>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="${F}" font-size="9" text-anchor="middle" fill="${c.navy}">자동 측정 중</text>
  <text x="32" y="26" font-family="${F}" font-size="8" text-anchor="middle" fill="${c.charcoal}">기기 만지지 마세요</text>`;
// the colour scale under the display
const band = `<rect width="128" height="32" fill="${c.white}"/>${[good, ok, bad, worse].map((col, i) => `<rect x="${i * 32}" y="0" width="32" height="20" fill="${col}"/>`).join('')}
  ${['좋음', '보통', '나쁨', '매우나쁨'].map((t, i) => `<text x="${16 + i * 32}" y="30" font-family="${F}" font-size="${i === 3 ? 7 : 9}" text-anchor="middle" fill="${c.charcoal}">${t}</text>`).join('')}`;
// an analyser's front panel: a small LED readout and keys
const extra = `<rect width="64" height="32" fill="${c.white}"/><rect x="3" y="4" width="36" height="16" rx="2" fill="${css(dark(P.navy, 0.6))}"/>
  <text x="21" y="16" font-family="${F}" font-size="10" text-anchor="middle" fill="${ok}">012</text>
  ${[0, 1, 2].map((i) => `<circle cx="${47 + (i % 2) * 9}" cy="${9 + i * 7}" r="3" fill="${[A, c.butter, worse][i]}"/>`).join('')}
  <rect x="3" y="24" width="36" height="4" fill="${c.steel}"/>`;
const face = `<circle r="58" fill="${good}"/><circle cx="-20" cy="-14" r="8" fill="#fff"/><circle cx="20" cy="-14" r="8" fill="#fff"/><path d="M-28 14Q0 44 28 14" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>`;
const rowS = (y, name, val, unit, col, word) => `<g transform="translate(176 ${y})"><text x="0" y="0" font-family="${F}" font-size="21" fill="#dfe8f0">${name}</text>
  <text x="200" y="2" font-family="${F}" font-size="36" font-weight="bold" text-anchor="end" fill="${col}">${val}</text><text x="206" y="0" font-family="${F}" font-size="13" fill="#aab8c8">${unit}</text>
  <rect x="252" y="-24" width="64" height="32" rx="6" fill="${col}"/><text x="284" y="-1" font-family="${F}" font-size="17" font-weight="bold" text-anchor="middle" fill="#fff">${word}</text></g>`;
const board = `<rect width="512" height="416" fill="${css(dark(P.navy, 0.55))}"/><rect x="8" y="8" width="496" height="400" rx="10" fill="none" stroke="${A}" stroke-width="6"/>
  <rect x="8" y="8" width="496" height="64" rx="10" fill="${A}"/><text x="256" y="54" font-family="${F}" font-size="34" font-weight="bold" text-anchor="middle" fill="#fff">우리 동네 대기질</text>
  <g transform="translate(92 168)">${face}</g><text x="92" y="268" font-family="${F}" font-size="34" font-weight="bold" text-anchor="middle" fill="${good}">좋음</text>
  ${rowS(132, '미세먼지', '25', '㎍/㎥', good, '좋음')}${rowS(196, '초미세먼지', '12', '㎍/㎥', good, '좋음')}${rowS(260, '오존', '0.031', 'ppm', ok, '보통')}
  <rect x="24" y="300" width="464" height="2" fill="${css(dark(P.navy, 0.8))}"/>
  ${[good, ok, bad, worse].map((col, i) => `<rect x="${40 + i * 110}" y="324" width="96" height="22" rx="4" fill="${col}"/>`).join('')}
  <text x="256" y="388" font-family="${F}" font-size="20" text-anchor="middle" fill="#dfe8f0">오늘은 바깥 활동하기 좋아요 · 14:00 측정</text>`;

const theme = {
  wall: mix(P.cream, P.sky, 0.4), wall2: P.ivory, inner: [238, 244, 248], floor: mix(P.mint, P.ivory, 0.5), accent, accent2: P.butter, trim: P.navy, tank: P.sky,
  colors: { cabinet: mix(P.teal, P.navy, 0.35), cups: [236, 112, 96] },
  sign: { name: '대기질 측정소', sub: 'AIR QUALITY STATION', icon: `<path d="M-24 -10Q-8 -22 6 -10T26 -10M-24 4Q-8 -8 6 4T26 4M-24 18Q-8 6 6 18T26 18" fill="none" stroke="#fff" stroke-width="5"/>` },
  board,
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['환경로', '328'], notice, band, extra, wallBg: theme.wall });

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, win } = K, Fu = furniture(M, K);
  const x0 = -1.71, x1 = 2.09, z0 = -1.83, z1 = 1.37, h = 1.83, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, band: 0.3, roofZ: -0.29, beam: 0.22 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;

  // ---- the landmark: the display frame in front (two posts, the beam with the signboard reaching over the door)
  const pz0 = 1.55, pz1 = 2.01, pl = [-0.42, -0.16], pr = [1.53, 1.81], by0 = 3.27, by1 = 3.77;
  for (const [a, b] of [pl, pr]) {
    B('frame', a, b, 0, 3.27, pz0 + 0.04, pz1 - 0.04, { res: 1.5 });
    B('deck', a - 0.04, b + 0.04, 0, 0.18, pz0, pz1);
    B('accent', a - 0.01, b + 0.01, 2.75, 2.85, pz0 + 0.03, pz1 - 0.03);
  }
  B('teal', -1.43, pr[1] + 0.01, by0, by1, pz0 - 0.02, pz1 + 0.0, { uv: 2 });
  B('cream', -1.45, pr[1] + 0.03, by1 - 0.04, by1, pz0 - 0.04, pz1 + 0.02);
  const sh = 0.4, sw = sh * 5.3, scx = (-1.43 + pr[1]) / 2;
  B('frame', scx - sw / 2 - 0.04, scx + sw / 2 + 0.04, (by0 + by1) / 2 - sh / 2 - 0.04, (by0 + by1) / 2 + sh / 2 + 0.04, pz1, pz1 + 0.02);
  K.signPic(scx, (by0 + by1) / 2 - 0.01, pz1 + 0.025, sw, sh);
  K.signPic(scx, (by0 + by1) / 2 - 0.01, pz0 - 0.025, sw, sh, '-z');
  // the display housing between the posts, the screen, the colour scale, a sun hood, the equipment cabinet under it
  const dx0 = pl[1], dx1 = pr[0], dcx = (dx0 + dx1) / 2, dw = dx1 - dx0, dz = (pz0 + pz1) / 2;
  B('trim', dx0, dx1, 0.95, 2.57, dz - 0.1, dz + 0.1);
  K.boardPic(dcx, 1.86, dz + 0.105, dw - 0.12, (dw - 0.12) / 1.23);
  K.boardPic(dcx, 1.86, dz - 0.105, dw - 0.12, (dw - 0.12) / 1.23, '-z');
  K.patch('atlas', dcx, 1.08, dz + 0.105, dw - 0.3, 0.17, '+z', CELL.band);
  B('accent', dx0 - 0.02, dx1 + 0.02, 2.57, 2.63, dz - 0.18, dz + 0.22);
  B('cabinet', dx0 + 0.05, dx1 - 0.05, 0.12, 0.95, dz - 0.14, dz + 0.1);
  B('deck', dx0, dx1, 0, 0.12, pz0, pz1);
  K.patch('atlas', dcx - 0.35, 0.55, dz + 0.105, 0.5, 0.25, '+z', CELL.louvre);
  K.patch('atlas', dcx + 0.35, 0.55, dz + 0.105, 0.5, 0.25, '+z', CELL.louvre);
  K.patch('atlas', dcx, 0.3, dz + 0.105, 0.36, 0.18, '+z', CELL.plate);
  // the original's cabinet at the front right (power and data), with its vents and a lamp on top
  B('cabinet', 1.67, 2.13, 0, 0.79, 1.55, 2.01);
  B('frame', 1.65, 2.15, 0.79, 0.83, 1.53, 2.03);
  K.patch('atlas', 1.9, 0.45, 2.015, 0.34, 0.17, '+z', CELL.louvre);
  K.patch('atlas', 1.9, 0.7, 2.015, 0.2, 0.1, '+z', CELL.extra);

  // ---- the mast with its guy wires, the sensor arm, the anemometer and vane, a radiation shield
  const mx = -1.22, mz = -0.1;
  B('teal', mx - 0.08, mx + 0.08, 0.12, 4.0, mz - 0.08, mz + 0.08);
  for (const y of [0.9, 1.9, 2.9]) B('steel', mx - 0.1, mx + 0.1, y, y + 0.05, mz - 0.1, mz + 0.1);
  B('deck', mx - 0.18, mx + 0.18, 0.12, 0.2, mz - 0.18, mz + 0.18);
  B('frame', -1.76, -0.68, 3.27, 3.35, mz - 0.04, mz + 0.04);
  for (const [x, n] of [[-1.62, 5], [-0.82, 4]]) for (let i = 0; i < n; i++) B('frame', x - 0.08 + i * 0.006, x + 0.08 - i * 0.006, 2.98 + i * 0.06, 3.02 + i * 0.06, mz - 0.08 + i * 0.006, mz + 0.08 - i * 0.006);
  for (const x of [-1.62, -0.82]) B('steel', x - 0.015, x + 0.015, 3.22, 3.27, mz - 0.015, mz + 0.015);
  B('steel', mx - 0.02, mx + 0.02, 4.0, 4.24, mz - 0.02, mz + 0.02);
  for (const a of [0, 120, 240]) {
    const r = 0.17, ax = Math.cos((a * Math.PI) / 180), az = Math.sin((a * Math.PI) / 180);
    K.rod('steel', [mx, 4.22, mz], [mx + ax * r, 4.22, mz + az * r], 0.02);
    B('cups', mx + ax * r - 0.05, mx + ax * r + 0.05, 4.17, 4.27, mz + az * r - 0.05, mz + az * r + 0.05);
  }
  B('accent', mx - 0.05, mx + 0.05, 4.27, H, mz - 0.05, mz + 0.05);
  B('charcoal', mx - 0.03, mx + 0.03, 3.6, 3.64, mz - 0.03, mz + 0.03);
  K.rod('charcoal', [mx, 3.62, mz], [mx + 0.4, 3.62, mz], 0.025);
  B('accent2', mx + 0.36, mx + 0.42, 3.55, 3.69, mz - 0.01, mz + 0.01);
  // a CCTV camera on a bracket on the mast, looking at the street
  B('steel', mx - 0.02, mx + 0.02, 2.48, 2.52, mz + 0.08, mz + 0.3);
  B('frame', mx - 0.07, mx + 0.07, 2.36, 2.5, mz + 0.22, mz + 0.5);
  B('charcoal', mx - 0.05, mx + 0.05, 2.38, 2.48, mz + 0.5, mz + 0.52);
  // guy wires: one out over the left wall to an anchor block, one down inside to a floor plate (as the original)
  K.rod('charcoal', [mx, 3.88, mz], [-2.57, 0.12, mz], 0.022);
  K.rod('charcoal', [mx, 3.88, mz], [0.17, 0.14, mz], 0.022);
  B('deck', -2.65, -2.45, 0, 0.12, mz - 0.12, mz + 0.12);
  B('steel', 0.08, 0.26, 0.12, 0.15, mz - 0.1, mz + 0.1);
  B('accent2', -2.6, -2.52, 0.12, 0.62, mz - 0.025, mz + 0.025);

  // ---- the analyser bench: inside and out through the right wall onto the outdoor shelf (the original's)
  const tz0 = -0.38, tz1 = 0.67, ty = 1.13;
  B('frame', 0.33, W, ty, ty + 0.12, tz0, tz1);
  for (const x of [0.5, 2.36]) B('teal', x, x + 0.11, 0.12, ty, tz0 + 0.1, tz1 - 0.11);
  B('accent', 0.66, 1.9, 0.12, ty - 0.03, tz0 + 0.1, tz1 - 0.05);
  for (const x of [0.7, 1.12, 1.54]) { B('frame', x, x + 0.34, 0.25, ty - 0.12, tz1 - 0.05, tz1 - 0.03); K.patch('atlas', x + 0.17, 0.82, tz1 - 0.025, 0.3, 0.15, '+z', CELL.extra); }
  // the rack back panel (as the original) with gauges, the two analyser heads inside and the sampler head outside
  B('teal', 0.95, 1.94, ty + 0.12, 2.21, -0.29, -0.2);
  for (const [x, y] of [[1.2, 1.75], [1.7, 1.75], [1.45, 1.5]]) { B('frame', x - 0.09, x + 0.09, y - 0.09, y + 0.09, -0.2, -0.18); B('charcoal', x - 0.01, x + 0.05, y - 0.005, y + 0.005, -0.18, -0.17); }
  for (const x of [0.79, 1.49]) { Fu.cyl('mint', x, ty + 0.12 + 0.19, 0.15, 0.14, 0.38, { seg: 10 }); B('frame', x - 0.15, x + 0.15, ty + 0.5, ty + 0.54, 0.0, 0.3); Fu.cyl('steel', x, ty + 0.54 + 0.25, 0.15, 0.03, 0.5, { seg: 6 }); }
  Fu.cyl('mint', 2.19, ty + 0.12 + 0.19, 0.15, 0.14, 0.38, { seg: 10 });
  Fu.cyl('frame', 2.19, ty + 0.58, 0.15, 0.17, 0.08, { seg: 10 });
  Fu.cyl('steel', 2.19, ty + 0.75, 0.15, 0.05, 0.26, { seg: 8 });
  Fu.cyl('accent', 2.19, ty + 0.92, 0.15, 0.13, 0.08, { seg: 10 });
  B('steel', 2.36, 2.42, 0.2, ty, tz1 - 0.08, tz1 - 0.02);

  // ---- inside: the data desk with monitor, chair, shelves, poster, lights, a fire extinguisher
  Fu.bench2(-0.95, 0.35, -1.62, -1.08, 0.78, { drawers: 'right' });
  Fu.monitor(-0.55, 0.88, -1.4, 0.6, 0.4, CELL.scene1);
  B('frame', -0.1, 0.25, 0.88, 1.0, -1.45, -1.2);
  Fu.stool(-0.4, -0.75, 'accent');
  Fu.shelves(inBack, 1.3, 0.55, 1.0);
  Fu.poster(inLeft, -1.0, 1.15, 0.5, 0.5, CELL.big);
  Fu.poster(inRight, 0.95, 1.4, 0.4, 0.2, CELL.notice);
  Fu.light(0.2, h, -1.0, 0.9, 0.24);
  B('red', xi0 + 0.05, xi0 + 0.2, 0.12, 0.55, 0.9, 1.05);
  B('charcoal', xi0 + 0.09, xi0 + 0.16, 0.55, 0.62, 0.94, 1.01);

  // ---- the door at the entrance (its plate and a plant), the street things on the free left side
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, w: 0.85, h: 1.5, canopy: [-0.65, 0.66], cy: 1.71, steps: 0.52, stepsW: 1.4 });
  left.pic('atlas', z1 - 0.3, 1.3, 0.36, 0.18, 0.012, CELL.plate);
  Fu.plant(-2.2, D - 0.3, 0.75);
  Fu.bins(-2.15, -1.25);
  Fu.bikes(-2.2, 0.75, { rack: false });
  Fu.plant(xi1 - 0.25, z1 - 0.3, 0.55);

  // ---- the back: three windows (as the original), AC, pipes, a meter box; the sides: a window each, pipes
  for (const x of [-0.68, 0.19, 1.07]) winThrough(K, back, inBack, x, 1.32, 0.7, 0.6, { mull: 1 });
  Fu.ac(back, 1.75, 0.2, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.12, h);
  Fu.pipe(back, x1 - 0.12, h);
  back.slab('frame', -1.4, -1.05, 0.55, 0.9, 0, 0.14);
  winThrough(K, left, inLeft, -1.0, 1.25, 0.6, 0.5, { mull: 1 });
  winThrough(K, right, inRight, -1.2, 1.25, 0.6, 0.5, { mull: 1 });
  right.pic('atlas', 1.0, 0.45, 0.4, 0.2, 0.012, CELL.notice);

  // ---- the roof: the sample inlet with its rain cap, a water tank, a small solar panel, the cable tray to the mast
  Fu.cyl('steel', 0.6, roofTop + 0.3, -1.0, 0.05, 0.6, { seg: 8 });
  Fu.cyl('accent', 0.6, roofTop + 0.63, -1.0, 0.15, 0.06, { seg: 10 });
  Fu.tank(1.6, roofTop, -1.15, 0.28, 0.34);
  // a small solar panel on two legs, tilted to the south (front)
  B('steel', -0.6, -0.56, roofTop, roofTop + 0.3, -1.3, -1.26); B('steel', 0.06, 0.1, roofTop, roofTop + 0.3, -1.3, -1.26);
  transform(B('trim', -0.65, 0.15, -0.025, 0.025, -0.3, 0.3), { rotX: 28, move: [0, roofTop + 0.3, -1.15] });
  transform(B('frame', -0.66, 0.16, -0.01, 0.01, -0.005, 0.005), { move: [0, roofTop + 0.3 - 0.29 * Math.sin(28 * Math.PI / 180) + 0.02, -1.15 + 0.29 * Math.cos(28 * Math.PI / 180)] });
  B('charcoal', -0.9, -0.85, roofTop, roofTop + 0.35, -1.5, -1.45);
  B('charcoal', -0.4, -0.35, roofTop, roofTop + 0.2, -1.5, -1.45);
  return { materials, textures, bake: BAKE };
}
