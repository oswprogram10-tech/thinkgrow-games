// 토양오염 정화 실증장 (soil remediation demo site): the tall open cut-away hall of the original (floor, back and two
// full-depth side walls, the teal roof over the back strip with its mint clerestory), the two soil beds on their
// podium running out past the open front, the pipe header over them; refined: soil beds with a viewing window onto
// the soil layers, plants in bed A (phytoremediation) and air wells in bed B (bioventing), the blower that feeds the
// header, the sample bench, drums and core rack at the back, the process chart, a soil-vapour stack on the roof.
import { setup, kit, furniture, openHall, openDoor, winThrough, clerestory, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld010.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.clay, P.peach, 0.35), A = css(accent), soil = dark(mix(P.clay, P.sand, 0.25), 0.78), soilD = dark(mix(P.clay, P.charcoal, 0.35), 0.75);
const S = css(soil), SD = css(soilD), F = 'WenQuanYi Zen Hei';

const scene1 = `
  <rect width="128" height="96" fill="${css(dark(P.navy, 0.75))}"/><rect width="128" height="12" fill="${A}"/>
  <text x="6" y="10" font-family="${F}" font-size="8" fill="#fff">TPH mg/kg</text>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${12 + i * 18}" y="${30 + i * 8}" width="11" height="${56 - i * 8}" fill="${i < 3 ? css(P.peach) : css(P.mint)}"/>`).join('')}
  <path d="M10 26L28 34L46 44L64 52L82 62L100 70L118 74" stroke="${c.butter}" stroke-width="2.5" fill="none"/>
  <path d="M8 86H122" stroke="${c.steel}" stroke-width="1.5"/>`;
const big = `
  <rect width="128" height="128" fill="${c.ivory}"/>
  <text x="64" y="16" font-family="${F}" font-size="12" font-weight="bold" text-anchor="middle" fill="${c.navy}">토양 단면</text>
  <rect x="10" y="24" width="108" height="10" fill="${css(P.sage)}"/>
  <rect x="10" y="34" width="108" height="26" fill="${SD}"/><rect x="10" y="60" width="108" height="26" fill="${S}"/>
  <rect x="10" y="86" width="108" height="20" fill="${c.sand}"/><rect x="10" y="106" width="108" height="14" fill="${c.warmGrey}"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${16 + i * 14}" cy="${112 + (i % 2) * 3}" r="3" fill="${c.charcoal}"/>`).join('')}
  <path d="M30 34V58M30 44L22 54M30 44L38 52M90 34V52M90 42L98 50" stroke="${c.ivory}" stroke-width="1.6" fill="none"/>
  <text x="116" y="50" font-family="${F}" font-size="8" text-anchor="end" fill="#fff">표토</text><text x="116" y="76" font-family="${F}" font-size="8" text-anchor="end" fill="#fff">심토</text>
  <text x="116" y="99" font-family="${F}" font-size="8" text-anchor="end" fill="${c.charcoal}">모래층</text>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="${F}" font-size="9" text-anchor="middle" fill="${c.navy}">시료 채취 중</text>
  <text x="32" y="26" font-family="${F}" font-size="8" text-anchor="middle" fill="${c.charcoal}">흙 밟지 마세요</text>`;
// the soil layers seen through the bed's viewing window
const band = `<rect width="128" height="32" fill="${S}"/><rect width="128" height="4" fill="${css(dark(P.sage, 0.8))}"/><rect y="4" width="128" height="9" fill="${SD}"/>
  <rect y="22" width="128" height="10" fill="${c.sand}"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<circle cx="${6 + i * 12}" cy="${27 + (i % 2) * 2}" r="2.2" fill="${c.warmGrey}"/>`).join('')}
  ${[0, 1, 2, 3, 4].map((i) => `<path d="M${14 + i * 26} 4V${12 + (i % 2) * 5}" stroke="${c.ivory}" stroke-width="1"/>`).join('')}
  <path d="M3 2L20 2L3 30Z" fill="#fff" opacity=".22"/>`;
const extra = `<rect width="32" height="32" fill="${css(dark(P.sage, 0.8))}"/><text x="16" y="24" font-family="${F}" font-size="20" font-weight="bold" text-anchor="middle" fill="#fff">A</text>
  <rect x="32" width="32" height="32" fill="${A}"/><text x="48" y="24" font-family="${F}" font-size="20" font-weight="bold" text-anchor="middle" fill="#fff">B</text>`;
const step = (x, t1, t2, col, icon) => `<g transform="translate(${x} 92)"><rect width="84" height="150" rx="10" fill="${col}"/><rect x="6" y="6" width="72" height="72" rx="36" fill="#fff"/>
  <g transform="translate(42 42)">${icon}</g><text x="42" y="108" font-family="${F}" font-size="17" font-weight="bold" text-anchor="middle" fill="${c.navy}">${t1}</text>
  <text x="42" y="132" font-family="${F}" font-size="12" text-anchor="middle" fill="${c.charcoal}">${t2}</text></g>`;
const board = `<rect width="512" height="416" fill="${c.white}"/><rect x="6" y="6" width="500" height="404" rx="14" fill="none" stroke="${A}" stroke-width="8"/>
  <rect x="6" y="6" width="500" height="62" rx="14" fill="${A}"/><text x="256" y="50" font-family="${F}" font-size="32" font-weight="bold" text-anchor="middle" fill="#fff">토양오염 정화 과정</text>
  ${step(22, '조사', '오염 확인', css(P.peach), `<circle r="16" fill="none" stroke="${c.navy}" stroke-width="6"/><path d="M11 11L24 24" stroke="${c.navy}" stroke-width="7"/>`)}
  ${step(120, '굴착', '흙 파내기', css(P.butter), `<path d="M-22 18H22L12 -2H-12Z" fill="${S}"/><path d="M0 -24V4" stroke="${c.charcoal}" stroke-width="6"/>`)}
  ${step(218, '정화', '식물·미생물', css(P.mint), `<path d="M0 22V-4" stroke="${css(dark(P.sage, 0.6))}" stroke-width="5"/><ellipse cx="-10" cy="-8" rx="12" ry="7" fill="${css(dark(P.sage, 0.8))}"/><ellipse cx="10" cy="-14" rx="12" ry="7" fill="${css(dark(P.sage, 0.7))}"/>`)}
  ${step(316, '검증', '시료 분석', css(P.sky), `<path d="M-8 -24H8M-5 -24V0L-16 20H16L5 0V-24" fill="${c.white}" stroke="${c.navy}" stroke-width="4"/><path d="M-12 14H12" stroke="${A}" stroke-width="6"/>`)}
  ${step(414, '복원', '깨끗한 땅', css(P.sage), `<path d="M-22 16H22" stroke="${S}" stroke-width="8"/><circle cy="-6" r="13" fill="${c.butter}"/>`)}
  ${[106, 204, 302, 400].map((x) => `<path d="M${x} 160L${x + 12} 167L${x} 174Z" fill="${c.navy}"/>`).join('')}
  <rect x="22" y="262" width="468" height="128" rx="10" fill="${css(mix(P.sand, P.ivory, 0.5))}"/>
  <rect x="40" y="282" width="200" height="88" fill="${SD}"/><rect x="272" y="282" width="200" height="88" fill="${S}"/>
  <text x="140" y="334" font-family="${F}" font-size="20" font-weight="bold" text-anchor="middle" fill="#fff">정화 전</text>
  <text x="372" y="334" font-family="${F}" font-size="20" font-weight="bold" text-anchor="middle" fill="#fff">정화 후</text>
  <path d="M246 326L266 326M258 316L268 326L258 336" stroke="${c.navy}" stroke-width="5" fill="none"/>`;

const theme = {
  wall: mix(P.cream, P.sand, 0.3), wall2: P.ivory, inner: [244, 238, 226], floor: mix(P.sand, P.ivory, 0.5), accent, accent2: P.sage, trim: P.navy, tank: P.sky,
  colors: { soil, soilD, drum: mix(P.sky, P.navy, 0.35), sprout: mix(P.sage, [120, 170, 90], 0.45) },
  sign: { name: '토양오염 정화 실증장', sub: 'SOIL REMEDIATION TEST SITE', size: 40, icon: `<path d="M-26 14H26" stroke="#fff" stroke-width="6"/><path d="M0 12V-8" stroke="#fff" stroke-width="5"/><ellipse cx="-10" cy="-10" rx="11" ry="6" fill="#fff"/><ellipse cx="10" cy="-16" rx="11" ry="6" fill="#fff"/>` },
  board,
};
theme.atlas = atlasSvg({ accent, accent2: P.sage, scene1, big, plate: ['환경로', '327'], notice, band, extra, wallBg: theme.wall });
const AB = [[192, 224, 32, 32], [224, 224, 32, 32]];

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, win, shade } = K, Fu = furniture(M, K);
  const x0 = -3, x1 = 3, z0 = -2.44, z1 = 2.15, h = 4.12, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, over: W - x1, roofZ: -0.24, beam: 0.55 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;
  clerestory(K, { x0: -1.35, x1: 1.35, z0: -2.17, z1: -0.51, y0: roofTop, y1: H - 0.12, capOver: 0.15 });

  // ---- the signboard on the beam under the roof's open edge, lamps over it
  const Fb = Hl.beamFront, sh = 0.48, sw = sh * 5.3, scx = 0;
  Fb.slab('trim', scx - sw / 2 - 0.05, scx + sw / 2 + 0.05, h - 0.28 - sh / 2 - 0.05, h - 0.28 + sh / 2 + 0.05, 0, 0.06);
  K.signPic(scx, h - 0.28, -0.24 + 0.065, sw, sh);
  for (const u of [scx - sw * 0.3, scx + sw * 0.3]) B('lamp', u - 0.07, u + 0.07, h - 0.59, h - 0.55, -0.24, -0.08);

  // ---- the two soil beds on their podium (as the original, out past the open front)
  const bz0 = -0.31, bz1 = 2.45, by = 0.22, top = 0.76, bt = 0.15;
  const bed = (xa, xb, k) => {
    B('deck', xa - 0.05, xb + 0.05, 0, by, bz0 - 0.05, bz1 + 0.05);
    B('cream', xa, xb, by, top, bz0, bz0 + bt); B('cream', xa, xb, by, top, bz1 - bt, bz1);
    B('cream', xa, xa + bt, by, top, bz0 + bt, bz1 - bt); B('cream', xb - bt, xb, by, top, bz0 + bt, bz1 - bt);
    for (const [a0, a1, b0, b1] of [[xa - 0.02, xb + 0.02, bz0 - 0.02, bz0 + bt], [xa - 0.02, xb + 0.02, bz1 - bt, bz1 + 0.02], [xa - 0.02, xa + bt, bz0 + bt, bz1 - bt], [xb - bt, xb + 0.02, bz0 + bt, bz1 - bt]])
      B('frame', a0, a1, top, top + 0.03, b0, b1);
    B('teal', xa + bt, xb - bt, by, by + 0.08, bz0 + bt, bz1 - bt);
    // the soil: half still dark (before), half treated (after)
    const zm = (bz0 + bz1) / 2;
    B('soilD', xa + bt, xb - bt, by + 0.08, top - 0.07, bz0 + bt, zm);
    B('soil', xa + bt, xb - bt, by + 0.08, top - 0.05, zm, bz1 - bt);
    // the viewing window onto the layers, its frame, the A / B plate and a notice
    const wx = (xa + xb) / 2, ww = (xb - xa) * 0.56;
    B('trim', wx - ww / 2 - 0.04, wx + ww / 2 + 0.04, 0.3, 0.68, bz1, bz1 + 0.02);
    K.patch('atlas', wx, 0.49, bz1 + 0.023, ww, 0.32, '+z', CELL.band);
    K.patch('atlas', xa + 0.2, 0.49, bz1 + 0.005, 0.2, 0.2, '+z', AB[k]);
    K.patch('atlas', xb - 0.27, 0.49, bz1 + 0.005, 0.3, 0.15, '+z', CELL.notice);
    return { xa: xa + bt, xb: xb - bt, za: bz0 + bt, zb: bz1 - bt, y: top - 0.05 };
  };
  const bA = bed(-1.45, 0.4, 0), bB = bed(0.76, 2.72, 1);
  // bed A: rows of sprouts and two name stakes
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const x = bA.xa + 0.22 + (i * (bA.xb - bA.xa - 0.44)) / 2, z = bA.za + 0.2 + (j * (bA.zb - bA.za - 0.4)) / 3, s = j < 2 ? 0.8 : 1.15;
    B(j % 2 ? 'sprout' : 'green', x - 0.09 * s, x + 0.09 * s, bA.y, bA.y + 0.14 * s, z - 0.09 * s, z + 0.09 * s);
    B('green2', x - 0.05 * s, x + 0.05 * s, bA.y + 0.14 * s, bA.y + 0.24 * s, z - 0.05 * s, z + 0.05 * s);
  }
  for (const z of [bA.za + 0.12, bA.zb - 0.12]) { B('frame', bA.xb - 0.06, bA.xb - 0.03, bA.y, bA.y + 0.4, z - 0.015, z + 0.015); B('frame', bA.xb - 0.14, bA.xb + 0.04, bA.y + 0.3, bA.y + 0.42, z - 0.01, z + 0.01); }
  // bed B: six air wells (risers with caps), a gauge, two soil heaps
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = bB.xa + 0.3 + i * ((bB.xb - bB.xa - 0.6) / 2), z = bB.za + 0.55 + j * 1.1;
    B('steel', x - 0.045, x + 0.045, bB.y, bB.y + 0.36, z - 0.045, z + 0.045);
    B('red', x - 0.065, x + 0.065, bB.y + 0.36, bB.y + 0.41, z - 0.065, z + 0.065);
  }
  B('steel', bB.xa + 0.3, bB.xb - 0.3, bB.y + 0.02, bB.y + 0.06, bB.za + 0.53, bB.za + 0.57);
  B('steel', bB.xa + 0.3, bB.xb - 0.3, bB.y + 0.02, bB.y + 0.06, bB.za + 1.63, bB.za + 1.67);
  B('soil', bB.xa + 0.15, bB.xa + 0.65, bB.y, bB.y + 0.12, bB.zb - 0.45, bB.zb - 0.1);
  B('soilD', bB.xb - 0.6, bB.xb - 0.15, bB.y, bB.y + 0.1, bB.za + 0.05, bB.za + 0.4);

  // ---- the blower at the back between the beds and the header over them (the original's pipe), drop legs, valves
  const gx = (0.4 + 0.76) / 2, hy = 1.24, hz = 1.1;
  B('teal', gx - 0.4, gx + 0.4, 0.12, 0.2, -1.3, -0.7);
  B('accent', gx - 0.32, gx + 0.32, 0.2, 0.75, -1.25, -0.75);
  K.patch('atlas', gx, 0.5, -0.745, 0.4, 0.4, '+z', CELL.fan);
  Fu.cyl('steel', gx, 0.95, -1.0, 0.07, 0.4, { seg: 8 });
  Fu.cyl('teal', gx, hy, -1.0 + (hz + 1.0) / 2, 0.06, hz + 1.0, { axis: 'z', seg: 8 });
  Fu.cyl('teal', gx, (0.75 + hy) / 2 + 0.1, -1.0, 0.06, hy - 0.75, { seg: 8 });
  Fu.cyl('teal', (bA.xa + 0.3 + bB.xb - 0.3) / 2, hy, hz, 0.06, bB.xb - bA.xa - 0.6, { axis: 'x', seg: 8 });
  for (const x of [bA.xa + 0.3, (bA.xa + bA.xb) / 2 + 0.2, (bB.xa + bB.xb) / 2, bB.xb - 0.3]) {
    Fu.cyl('teal', x, (bA.y + hy) / 2, hz, 0.045, hy - bA.y, { seg: 8 });
    B('red', x - 0.08, x + 0.08, hy - 0.3, hy - 0.14, hz + 0.05, hz + 0.08);
  }
  B('accent2', gx - 0.12, gx + 0.12, hy + 0.08, hy + 0.2, hz - 0.08, hz + 0.08);
  B('charcoal', gx - 0.06, gx + 0.06, hy + 0.14, hy + 0.18, hz + 0.08, hz + 0.1);
  // two posts carry the header ends
  for (const x of [bA.xa + 0.12, bB.xb - 0.12]) B('charcoal', x - 0.03, x + 0.03, bA.y, hy + 0.06, hz - 0.03, hz + 0.03);

  // ---- the door at the entrance, its plants; bins and a bicycle in the corridor by the left wall
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, canopy: [-0.67, 0.67], steps: D - z1, stepsW: 1.5 });
  Fu.plant(xi0 + 0.2, z1 - 0.3, 0.6);
  Fu.plant(-1.4, z1 - 0.15, 0.55);
  Fu.bins(-2.4, -0.05);
  Fu.bikes(-2.5, 1.05, { rack: false });
  B('frame', -1.48, -1.44, 0.12, 1.2, 1.7, 1.74);
  K.patch('atlas', -1.43, 0.95, 1.6, 0.36, 0.18, '+x', CELL.notice);

  // ---- the back strip: sample bench with monitor and soil jars, a stool, drums, the core rack, shelves
  Fu.bench2(xi0 + 0.02, -1.35, z0 + t + 0.02, z0 + t + 0.64, 0.92, { drawers: 'left' });
  Fu.monitor(-2.25, 1.02, z0 + t + 0.25, 0.7, 0.45, CELL.scene1);
  for (let i = 0; i < 4; i++) { const x = -1.85 + i * 0.12; B('frame', x - 0.045, x + 0.045, 1.02, 1.17, -1.82, -1.73); B(i % 2 ? 'soil' : 'soilD', x - 0.04, x + 0.04, 1.02, 1.1, -1.82, -1.73); }
  Fu.stool(-2.0, -1.2, 'accent');
  for (const [x, z] of [[1.75, -1.85], [2.3, -1.85], [2.3, -1.3]]) { Fu.cyl('drum', x, 0.48, z, 0.24, 0.72, { seg: 10 }); B('frame', x - 0.1, x + 0.1, 0.84, 0.87, z - 0.1, z + 0.1); }
  B('steel', 0.95, 1.4, 0.12, 0.9, -2.2, -1.55);
  for (let i = 0; i < 3; i++) { B('frame', 0.97, 1.38, 0.3 + i * 0.27, 0.33 + i * 0.27, -2.2, -1.55); B(i % 2 ? 'soil' : 'soilD', 1.13, 1.22, 0.33 + i * 0.27, 0.42 + i * 0.27, -2.15, -1.6); }
  Fu.shelves(inBack, -2.0, 1.55, 1.1);
  Fu.poster(inRight, 1.6, 1.8, 0.8, 0.8, CELL.big);
  // a tool rack with two shovels and a rake on the right wall
  inRight.slab('wood', -1.0, -0.3, 1.45, 1.53, 0, 0.06);
  for (const u of [-0.85, -0.65, -0.45]) { inRight.slab('wood', u - 0.02, u + 0.02, 0.55, 1.5, 0.06, 0.1); inRight.slab(u === -0.45 ? 'charcoal' : 'steel', u - 0.09, u + 0.09, 0.3, 0.6, 0.07, 0.09); }
  // the process chart on the left inner wall (seen from the street), a cabinet under it
  inLeft.slab('trim', 0.0, 2.0, 1.55, 3.27, 0, 0.03);
  K.boardPic(xi0 + 0.05, 2.41, 1.0, 1.9, 1.62, '+x');
  Fu.cabinet(inLeft, -1.0, 0.7, 1.3, 'frame');
  for (const x of [-2.0, 0, 2.0]) Fu.light(x, h, -1.25, 0.9, 0.24);
  // tall wall lamps on the side walls light the beds
  for (const F2 of [inLeft, inRight]) for (const u of [0.5, 1.7]) { F2.slab('charcoal', u - 0.03, u + 0.03, 3.5, 3.56, 0, 0.3); F2.slab('lamp', u - 0.1, u + 0.1, 3.45, 3.5, 0.2, 0.36); }

  // ---- the back: three high windows (as the original), AC, pipes, meter box, a hose reel, the vent duct
  for (const x of [-1.38, 0, 1.38]) winThrough(K, back, inBack, x, 2.55, 0.72, 0.62, { mull: 1, trans: 0.2 });
  Fu.ac(back, 2.0, 0.85, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.12, h);
  Fu.pipe(back, x1 - 0.12, h);
  back.slab('frame', -2.3, -1.9, 0.9, 1.3, 0, 0.16);
  back.slab('charcoal', -2.25, -1.95, 1.18, 1.22, 0.16, 0.17);
  back.slab('accent2', -0.6, 0.0, 0.55, 0.6, 0, 0.12);
  Fu.cyl('accent', -0.3, 0.75, D + z0 > 0.2 ? z0 - 0.1 : z0 - 0.1, 0.17, 0.12, { axis: 'z', seg: 12 });
  back.pic('atlas', -0.3, 1.25, 0.5, 0.25, 0.012, CELL.notice);
  back.pic('atlas', 1.0, 1.4, 0.4, 0.2, 0.012, CELL.plate);

  // ---- the sides: flat windows high up (the roof's overhang leaves no room for anything that stands out), plate
  for (const [Fo, Fi] of [[left, inLeft], [right, inRight]]) winThrough(K, Fo, Fi, -1.2, 2.7, 0.9, 0.6, { mull: 1, sill: false });
  left.pic('atlas', z1 - 0.45, 1.5, 0.4, 0.2, 0.012, CELL.plate);
  right.pic('atlas', z1 - 0.45, 1.5, 0.36, 0.18, 0.012, CELL.notice);
  for (const Fo of [left, right]) Fo.slab('accent', 0.0, 1.7, 0.3, 0.36, 0, 0.012);

  // ---- the roof: the soil-vapour stack with its carbon drum, a water tank, an air handler, vents
  Fu.cyl('steel', -2.3, roofTop + 0.15, -1.2, 0.26, 0.3, { seg: 12 });
  Fu.cyl('accent', -2.3, roofTop + 0.32, -1.2, 0.27, 0.05, { seg: 12 });
  Fu.cyl('teal', -2.3, (roofTop + 0.34 + H - 0.06) / 2, -1.2, 0.06, H - 0.06 - roofTop - 0.34, { seg: 8 });
  B('charcoal', -2.42, -2.18, H - 0.06, H, -1.32, -1.08);
  Fu.tank(2.25, roofTop, -1.45, 0.3, 0.32);
  Fu.unit(1.7, 2.7, roofTop, roofTop + 0.3, -2.3, -2.0, CELL.louvre);
  for (const x of [-1.7]) { Fu.cyl('steel', x, roofTop + 0.15, -0.7, 0.06, 0.3, { seg: 8 }); Fu.cyl('accent', x, roofTop + 0.32, -0.7, 0.1, 0.04, { seg: 8 }); }
  void win; void shade;
  return { materials, textures, bake: BAKE };
}
