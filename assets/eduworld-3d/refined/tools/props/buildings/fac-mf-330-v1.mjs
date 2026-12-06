// 악취 분석 시험소 (odour analysis lab): the wide open cut-away hall of the original (floor, back and two full-depth
// side walls, the teal roof over the back strip with its mint clerestory), the sample bench at the left running out
// through the wall to a pass-through hatch, and the glass-walled sniffing booth at the right with its bench and
// screen. Refined: the booth's panel seats with sniff cones, its exhaust hood; sample bags on a rail, the gas
// chromatograph bench, a fume hood, the process chart; a carbon scrubber and stacks on the roof.
import { setup, kit, furniture, openHall, openDoor, winThrough, clerestory, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld010.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.lilac, P.navy, 0.22), A = css(accent), F = 'WenQuanYi Zen Hei';
const scale = ['#9fd8c0', '#c8e09a', '#f2d98a', '#f2b87a', '#e88f80', '#c87aa8'];

const scene1 = `
  <rect width="128" height="96" fill="${css(dark(P.navy, 0.75))}"/><rect width="128" height="12" fill="${A}"/>
  <text x="6" y="10" font-family="${F}" font-size="8" fill="#fff">GC 분석</text>
  <path d="M6 84H122" stroke="${c.steel}" stroke-width="1.5"/>
  <path d="M6 82L20 82L23 50L26 82L44 82L47 30L50 82L70 82L72 62L74 82L92 82L95 40L98 82L122 82" stroke="${css(P.butter)}" stroke-width="2" fill="none"/>`;
const nose = `<path d="M0 -26C6 -10 14 4 14 12C14 20 4 22 0 18C-4 22 -14 20 -14 12C-14 4 -6 -10 0 -26Z" fill="${c.peach}"/>`;
const big = `
  <rect width="128" height="128" fill="${c.ivory}"/>
  <text x="64" y="16" font-family="${F}" font-size="12" font-weight="bold" text-anchor="middle" fill="${c.navy}">냄새 세기</text>
  ${scale.map((col, i) => `<rect x="10" y="${26 + i * 16}" width="108" height="13" rx="3" fill="${col}"/><text x="20" y="${36 + i * 16}" font-family="${F}" font-size="9" fill="${c.charcoal}">${i}</text>`).join('')}
  ${['무취', '감지', '보통', '강함', '극심', '참기 힘듦'].map((t, i) => `<text x="110" y="${36 + i * 16}" font-family="${F}" font-size="9" text-anchor="end" fill="${c.charcoal}">${t}</text>`).join('')}`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="${F}" font-size="9" text-anchor="middle" fill="${c.navy}">냄새 시험 중</text>
  <text x="32" y="26" font-family="${F}" font-size="8" text-anchor="middle" fill="${c.charcoal}">향수 사용 금지</text>`;
// the booth's port labels (three sniff cones)
const band = `<rect width="128" height="32" fill="${css(mix(P.lilac, P.ivory, 0.4))}"/>${['1', '2', '3'].map((t, i) => `<circle cx="${22 + i * 42}" cy="16" r="12" fill="${['#9fd8c0', '#f2d98a', '#e88f80'][i]}"/><text x="${22 + i * 42}" y="21" font-family="${F}" font-size="13" font-weight="bold" text-anchor="middle" fill="${c.navy}">${t}</text>`).join('')}`;
const extra = `<rect width="64" height="32" fill="${c.white}"/><rect x="3" y="4" width="36" height="16" rx="2" fill="${css(dark(P.navy, 0.6))}"/>
  <text x="21" y="16" font-family="${F}" font-size="10" text-anchor="middle" fill="#7fe0b0">250℃</text>
  ${[0, 1, 2].map((i) => `<circle cx="${47 + (i % 2) * 9}" cy="${9 + i * 7}" r="3" fill="${[A, c.butter, '#e8766a'][i]}"/>`).join('')}
  <rect x="3" y="24" width="36" height="4" fill="${c.steel}"/>`;
const step = (x, n, t1, t2, col, icon) => `<g transform="translate(${x} 92)"><rect width="110" height="160" rx="12" fill="${col}"/><circle cx="55" cy="56" r="40" fill="#fff"/>
  <g transform="translate(55 56)">${icon}</g><text x="16" y="26" font-family="${F}" font-size="20" font-weight="bold" fill="${c.navy}">${n}</text>
  <text x="55" y="124" font-family="${F}" font-size="19" font-weight="bold" text-anchor="middle" fill="${c.navy}">${t1}</text>
  <text x="55" y="148" font-family="${F}" font-size="13" text-anchor="middle" fill="${c.charcoal}">${t2}</text></g>`;
const board = `<rect width="512" height="416" fill="${c.white}"/><rect x="6" y="6" width="500" height="404" rx="14" fill="none" stroke="${A}" stroke-width="8"/>
  <rect x="6" y="6" width="500" height="62" rx="14" fill="${A}"/><text x="256" y="50" font-family="${F}" font-size="32" font-weight="bold" text-anchor="middle" fill="#fff">악취 분석 과정</text>
  ${step(18, '1', '시료 채취', '냄새 봉투', css(P.mint), `<rect x="-18" y="-22" width="36" height="44" rx="8" fill="${css(P.sky)}" stroke="${c.navy}" stroke-width="3"/><rect x="-5" y="-30" width="10" height="10" fill="${c.navy}"/>`)}
  ${step(140, '2', '희석', '깨끗한 공기', css(P.butter), `<path d="M-20 -14H20M-20 0H20M-20 14H20" stroke="${css(P.sky)}" stroke-width="7" stroke-linecap="round"/>`)}
  ${step(262, '3', '관능 평가', '코로 맡기', css(P.peach), nose)}
  ${step(384, '4', '기기 분석', 'GC 측정', css(P.lilac), `<path d="M-24 14L-14 14L-10 -18L-6 14L4 14L7 -4L10 14L24 14" stroke="${c.navy}" stroke-width="4" fill="none"/>`)}
  ${[128, 250, 372].map((x) => `<path d="M${x} 170L${x + 10} 177L${x} 184Z" fill="${c.navy}"/>`).join('')}
  <rect x="18" y="270" width="476" height="124" rx="10" fill="${css(mix(P.lilac, P.ivory, 0.6))}"/>
  ${scale.map((col, i) => `<rect x="${36 + i * 74}" y="290" width="66" height="44" rx="6" fill="${col}"/><text x="${69 + i * 74}" y="320" font-family="${F}" font-size="22" font-weight="bold" text-anchor="middle" fill="${c.navy}">${i}</text>`).join('')}
  <text x="256" y="372" font-family="${F}" font-size="19" text-anchor="middle" fill="${c.charcoal}">냄새 세기 0 무취 → 5 참기 힘듦</text>`;

const theme = {
  wall: mix(P.cream, P.blush, 0.28), wall2: P.ivory, inner: [248, 240, 244], floor: mix(P.lilac, P.ivory, 0.55), accent, accent2: P.peach, trim: P.navy, tank: P.sky,
  colors: { cabinet: mix(P.teal, P.navy, 0.35), bag1: mix(P.sky, P.white, 0.3), bag2: mix(P.butter, P.white, 0.3), bag3: mix(P.mint, P.white, 0.3) },
  sign: { name: '악취 분석 시험소', sub: 'ODOUR ANALYSIS LAB', icon: nose.replace(/fill="[^"]*"/, 'fill="#fff"') },
  board,
};
theme.atlas = atlasSvg({ accent, accent2: P.peach, scene1, big, plate: ['환경로', '330'], notice, band, extra, wallBg: theme.wall });

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, shade } = K, Fu = furniture(M, K);
  const x0 = -3.41, x1 = 3.59, z0 = -2.89, z1 = 2.61, h = 3.12, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, over: 0.09, roofZ: -0.25, beam: 0.5 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;
  clerestory(K, { x0: -1.49, x1: 1.66, z0: -2.57, z1: -0.58, y0: roofTop, y1: H - 0.12, capOver: 0.17 });

  // ---- the signboard on the beam under the roof's open edge, two lamps, a striped awning under it
  const Fb = Hl.beamFront, sh = 0.42, sw = sh * 5.3, scx = -0.6;
  Fb.slab('trim', scx - sw / 2 - 0.05, scx + sw / 2 + 0.05, h - 0.25 - sh / 2 - 0.05, h - 0.25 + sh / 2 + 0.05, 0, 0.06);
  K.signPic(scx, h - 0.25, -0.25 + 0.065, sw, sh);
  for (const u of [scx - sw * 0.3, scx + sw * 0.3]) B('lamp', u - 0.07, u + 0.07, h - 0.54, h - 0.5, -0.25, -0.1);
  shade(Fb, scx, h - 0.52, sw + 0.3, { mats: ['accent', 'cream'], n: 10, out: 0.4, drop: 0.22 });

  // ---- the left sample bench (the original's), out through the wall to a pass-through hatch
  const tz0 = -0.47, tz1 = 0.59, ty = 1.12;
  B('frame', -W, -1.35, ty, ty + 0.14, tz0, tz1);
  for (const x of [-3.5, -1.64]) B('teal', x, x + 0.11, 0.12, ty, tz0 + 0.1, tz1 - 0.1);
  B('accent', -3.2, -1.7, 0.12, ty - 0.03, tz0 + 0.1, tz1 - 0.05);
  for (const x of [-3.15, -2.7, -2.25]) { B('frame', x, x + 0.4, 0.25, ty - 0.12, tz1 - 0.05, tz1 - 0.03); B('steel', x + 0.15, x + 0.25, 0.85, 0.88, tz1 - 0.03, tz1 - 0.01); }
  B('teal', -3.06, -1.97, ty + 0.14, 2.2, -0.37, -0.28);
  K.patch('atlas', -2.52, 1.85, -0.275, 0.8, 0.5, '+z', CELL.scene1);
  // the three mint jars (dilution flasks) with their lids and tubes
  for (const x of [-3.21, -2.52, -1.82]) { Fu.cyl('mint', x, ty + 0.14 + 0.19, 0.06, 0.14, 0.38, { seg: 10 }); B('frame', x - 0.08, x + 0.08, ty + 0.52, ty + 0.56, -0.02, 0.14); B('accent', x - 0.015, x + 0.015, ty + 0.56, 1.95, 0.04, 0.07); }
  // the hatch frame in the wall over the bench, outside
  left.slab('trim', -0.6, 0.72, ty - 0.04, ty + 0.7, 0, 0.06);
  left.slab('glass', -0.5, 0.62, ty + 0.18, ty + 0.62, 0.0, 0.065);
  left.slab('accent', -0.62, 0.74, ty + 0.7, ty + 0.78, 0, 0.18);
  // a fume hood in the back-left corner, a stool
  const hx0 = xi0 + 0.05, hx1 = xi0 + 1.25, hz0 = z0 + t + 0.02, hz1 = hz0 + 0.75;
  B('frame', hx0, hx1, 0.12, 0.95, hz0, hz1);
  B('accent', hx0 + 0.05, hx1 - 0.05, 0.2, 0.85, hz1, hz1 + 0.02);
  B('frame', hx0, hx1, 0.95, 2.25, hz0, hz0 + 0.3);
  for (const x of [hx0, hx1 - 0.08]) B('frame', x, x + 0.08, 0.95, 2.25, hz0, hz1);
  B('frame', hx0, hx1, 1.95, 2.25, hz0, hz1);
  B('glass', hx0 + 0.08, hx1 - 0.08, 1.4, 1.95, hz1 - 0.04, hz1 - 0.02);
  B('steel', hx0 + 0.3, hx1 - 0.3, 1.38, 1.42, hz1 - 0.02, hz1 + 0.02);
  K.patch('atlas', (hx0 + hx1) / 2, 2.1, hz1 + 0.005, 0.5, 0.2, '+z', CELL.notice);
  Fu.cyl('steel', (hx0 + hx1) / 2, (2.25 + h) / 2, hz0 + 0.3, 0.12, h - 2.25, { seg: 10 });
  Fu.stool(-2.4, 1.0, 'accent');

  // ---- the sniffing booth at the right (the original's): teal floor, glass wall, back wall, bench and screen
  const bx0 = 1.31, bz0 = -0.44, bz1 = 1.42, bh = 1.98;
  B('teal', bx0, xi1, 0.12, 0.14, bz0, bz1);
  B('mint glass', 1.25, 1.37, 0.12, bh, bz0, bz1);
  for (const z of [bz0, 0.48, bz1 - 0.06]) B('frame', 1.23, 1.39, 0.12, bh, z, z + 0.06);
  B('frame', 1.23, 1.39, 0.95, 1.0, bz0, bz1);
  B('wall2', bx0, xi1, 0.12, bh, bz0 - 0.06, bz0 + 0.06);
  // the booth's ceiling, its edge, and the exhaust hood up to the roof
  B('cream', 1.23, xi1, bh, bh + 0.08, bz0 - 0.06, bz1);
  B('accent', 1.23, xi1, bh - 0.08, bh, bz1 - 0.04, bz1);
  Fu.cyl('steel', 2.5, (bh + 0.08 + h) / 2, 0.3, 0.14, h - bh - 0.08, { seg: 10 });
  for (const x of [1.9, 3.0]) Fu.light(x, bh, 0.5, 0.5, 0.2);
  // the panel bench (the original's) with the dilution unit and its screen, three sniff cones, three seats
  B('frame', 1.78, 3.17, ty, ty + 0.14, -0.04, 1.01);
  for (const x of [1.86, 2.98]) B('teal', x, x + 0.11, 0.14, ty, 0.07, 0.91);
  B('teal', 1.89, 3.06, ty + 0.14, 1.97, 0.15, 0.27);
  B('trim', 2.01, 2.94, 1.35, 1.81, 0.27, 0.29);
  K.patch('atlas', 2.475, 1.58, 0.295, 0.85, 0.4, '+z', CELL.scene1);
  K.patch('atlas', 2.475, ty + 0.2, 0.275, 0.9, 0.12, '+z', CELL.band);
  for (const x of [2.06, 2.475, 2.89]) { Fu.cyl('frame', x, ty + 0.3, 0.5, 0.06, 0.32, { axis: 'z', seg: 8 }); Fu.cyl('accent', x, ty + 0.3, 0.67, 0.09, 0.04, { axis: 'z', seg: 10 }); Fu.stool(x, 1.25, ['bag3', 'bag2', 'accent'][[2.06, 2.475, 2.89].indexOf(x)]); }

  // ---- the back: the gas chromatograph bench, monitor, sample bags on a rail, shelves
  Fu.bench2(-0.9, 1.0, z0 + t + 0.02, z0 + t + 0.64, 0.9, { drawers: 'right' });
  for (const [x, w, m] of [[-0.55, 0.55, 'frame'], [0.05, 0.45, 'frame']]) {
    B(m, x - w / 2, x + w / 2, 1.0, 1.48, z0 + t + 0.08, z0 + t + 0.58);
    K.patch('atlas', x, 1.3, z0 + t + 0.585, 0.32, 0.16, '+z', CELL.extra);
    B('accent', x - w / 2, x + w / 2, 1.48, 1.52, z0 + t + 0.08, z0 + t + 0.58);
  }
  Fu.monitor(0.65, 1.0, z0 + t + 0.3, 0.55, 0.38, CELL.scene1);
  Fu.stool(0.2, -1.6, 'peach');
  // sample bags hanging from a rail on the inner right wall, behind the booth
  inRight.slab('steel', -2.75, -0.75, 2.1, 2.14, 0, 0.12);
  for (let i = 0; i < 5; i++) {
    const u = -2.55 + i * 0.4;
    inRight.slab('charcoal', u - 0.01, u + 0.01, 1.98, 2.1, 0.08, 0.1);
    inRight.slab(['bag1', 'bag2', 'bag3'][i % 3], u - 0.15, u + 0.15, 1.62, 1.98, 0.06, 0.13);
    inRight.slab('accent', u - 0.04, u + 0.04, 1.94, 2.0, 0.12, 0.14);
  }
  // the process chart on the inner left wall, the scale poster on the right inner wall, lights, a plant
  inLeft.slab('trim', 0.98, 2.42, 1.15, 2.37, 0, 0.03);
  K.boardPic(xi0 + 0.05, 1.76, 1.7, 1.38, 1.12, '+x');
  Fu.poster(inRight, -1.1, 1.05, 0.5, 0.5, CELL.big);
  Fu.cabinet(inBack, 2.7, 0.8, 1.45, 'accent');
  for (const x of [-2.2, 0, 2.2]) Fu.light(x, h, -1.5, 0.9, 0.24);
  Fu.plant(0.8, 1.9, 0.75);
  // sample cool boxes on a trolley in the middle
  B('steel', -0.6, 0.2, 0.12, 0.55, 0.3, 0.8);
  B('charcoal', -0.6, 0.2, 0.55, 0.6, 0.3, 0.8);
  B('bag1', -0.55, -0.15, 0.6, 0.85, 0.35, 0.75); B('accent2', -0.1, 0.15, 0.6, 0.8, 0.4, 0.72);
  B('frame', -0.55, -0.15, 0.85, 0.89, 0.35, 0.75);

  // ---- the door at the entrance, the plants, the bench and a bicycle on the front pavement, bins
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, canopy: [-0.68, 0.67], steps: D - z1, stepsW: 1.5 });
  Fu.plant(ex + 0.98, D - 0.22, 0.7);
  Fu.bench(0.4, D - 0.22, 1.2, 1);
  Fu.bikes(2.0, D - 0.36, { rack: false, turn: 90 });
  Fu.bins(3.0, z1 - 0.45);
  Fu.plant(-3.05, z1 - 0.35, 0.65);

  // ---- the back: three windows (as the original), AC, pipes, meter box; the sides: windows, the plate
  for (const x of [-1.52, 0.09, 1.7]) winThrough(K, back, inBack, x, 2.02, 0.7, 0.6, { mull: 1, trans: 0.18 });
  Fu.ac(back, 2.8, 0.9, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.12, h);
  Fu.pipe(back, x1 - 0.12, h);
  back.slab('frame', -2.9, -2.5, 0.85, 1.2, 0, 0.16);
  winThrough(K, right, inRight, -1.8, 2.2, 0.9, 0.6, { mull: 1, sill: false });
  winThrough(K, left, inLeft, -1.9, 2.2, 0.9, 0.6, { mull: 1, sill: false });
  right.pic('atlas', z1 - 0.45, 1.5, 0.4, 0.2, 0.012, CELL.plate);
  left.pic('atlas', z1 - 0.45, 1.5, 0.4, 0.2, 0.012, CELL.plate);
  right.pic('atlas', 0.5, 1.5, 0.5, 0.25, 0.012, CELL.notice);

  // ---- the roof: the carbon scrubber with its stack, a water tank, air handler, vents
  Fu.cyl('accent', 2.6, roofTop + 0.2, -1.4, 0.3, 0.4, { seg: 12 });
  Fu.cyl('frame', 2.6, roofTop + 0.42, -1.4, 0.32, 0.04, { seg: 12 });
  Fu.cyl('steel', 2.6, (roofTop + 0.44 + H) / 2, -1.4, 0.07, H - roofTop - 0.44, { seg: 8 });
  B('steel', 2.2, 2.6, roofTop + 0.08, roofTop + 0.14, -0.7, -0.64);
  Fu.tank(-2.6, roofTop, -1.4, 0.3, 0.32);
  Fu.unit(-2.9, -2.0, roofTop, roofTop + 0.3, -2.6, -2.15, CELL.louvre);
  for (const x of [2.1, 3.1]) { Fu.cyl('steel', x, roofTop + 0.15, -2.4, 0.06, 0.3, { seg: 8 }); Fu.cyl('accent', x, roofTop + 0.32, -2.4, 0.1, 0.04, { seg: 8 }); }
  return { materials, textures, bake: BAKE };
}
