// 하천 수질 자동측정소 (automatic river water quality station): the low open cut-away hut of the original (floor,
// back and two full-depth side walls, the teal roof over the back strip), the three sample lines coming in from the
// stream through the left wall and turning toward the front, the standpipe, the analyser bench running out through
// the right wall with its rack panel standing above the roof. Refined: a little stream channel with the intake
// strainers and a staff gauge on the left, coloured sample lines, analysers with readouts, filters, a sample fridge,
// the signboard over the door canopy, an LED ticker under the roof edge, the river info board on the left wall.
import { setup, kit, furniture, openHall, openDoor, winThrough, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld010.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.sky, P.navy, 0.28), A = css(accent), F = 'WenQuanYi Zen Hei', water = mix(P.sky, P.teal, 0.45), Wc = css(water);
const led = '#7fe0b0';

const scene1 = `
  <rect width="128" height="96" fill="${css(dark(P.navy, 0.75))}"/><rect width="128" height="12" fill="${A}"/>
  <text x="6" y="10" font-family="${F}" font-size="8" fill="#fff">수질 실시간</text>
  <path d="M8 44Q24 36 40 42T72 40T104 38T122 36" stroke="${led}" stroke-width="2.5" fill="none"/>
  <path d="M8 70Q24 66 40 72T72 66T104 70T122 64" stroke="${css(P.butter)}" stroke-width="2" fill="none"/>
  <text x="10" y="34" font-family="${F}" font-size="8" fill="${led}">pH 7.2</text><text x="10" y="62" font-family="${F}" font-size="8" fill="${css(P.butter)}">DO 9.1</text>`;
const fish = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="12" ry="6" fill="${col}"/><path d="M10 0L20 -7V7Z" fill="${col}"/><circle cx="-6" cy="-1" r="1.6" fill="#fff"/></g>`;
const big = `
  <rect width="128" height="128" fill="${c.ivory}"/>
  <text x="64" y="16" font-family="${F}" font-size="12" font-weight="bold" text-anchor="middle" fill="${c.navy}">하천 생물</text>
  <rect x="8" y="26" width="112" height="94" rx="6" fill="${css(mix(P.sky, P.ivory, 0.3))}"/>
  <path d="M8 96Q36 88 64 96T120 94V120H8Z" fill="${c.sand}"/>
  ${fish(40, 50, 1.2, css(P.peach))}${fish(84, 66, 1, A)}${fish(52, 80, 0.8, css(P.butter))}
  <path d="M100 96V60M106 96V70M94 96V76" stroke="${css(dark(P.sage, 0.7))}" stroke-width="3"/>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="${F}" font-size="9" text-anchor="middle" fill="${c.navy}">채수 중</text>
  <text x="32" y="26" font-family="${F}" font-size="8" text-anchor="middle" fill="${c.charcoal}">수로에 들어가지 마세요</text>`;
// the LED ticker under the roof edge
const band = `<rect width="128" height="32" fill="${css(dark(P.navy, 0.45))}"/><text x="64" y="21" font-family="${F}" font-size="11" text-anchor="middle" fill="${led}">pH 7.2 · DO 9.1 · 탁도 3</text>`;
const extra = `<rect width="64" height="32" fill="${c.white}"/><rect x="3" y="4" width="36" height="16" rx="2" fill="${css(dark(P.navy, 0.6))}"/>
  <text x="21" y="16" font-family="${F}" font-size="10" text-anchor="middle" fill="${led}">7.21</text>
  ${[0, 1, 2].map((i) => `<circle cx="${47 + (i % 2) * 9}" cy="${9 + i * 7}" r="3" fill="${[A, c.butter, '#e8766a'][i]}"/>`).join('')}
  <rect x="3" y="24" width="36" height="4" fill="${c.steel}"/>`;
const grade = ['매우 좋음', '좋음', '약간 좋음', '보통', '약간 나쁨', '나쁨'], gcol = ['#4f9fe0', '#64b8e8', '#7cc8a8', '#c8d870', '#f0b860', '#e8806a'];
const board = `<rect width="512" height="416" fill="${c.white}"/><rect x="6" y="6" width="500" height="404" rx="14" fill="none" stroke="${A}" stroke-width="8"/>
  <rect x="6" y="6" width="500" height="62" rx="14" fill="${A}"/><text x="256" y="50" font-family="${F}" font-size="32" font-weight="bold" text-anchor="middle" fill="#fff">우리 하천 수질 정보</text>
  <rect x="24" y="88" width="300" height="190" rx="10" fill="${css(mix(P.sky, P.ivory, 0.35))}"/>
  <path d="M24 230Q100 200 170 226T324 214V278H24Z" fill="${Wc}"/>
  ${fish(110, 150, 2.4, css(P.peach))}${fish(230, 186, 2, A)}${fish(160, 250, 1.4, '#fff')}
  <path d="M290 276V170M302 276V196M278 276V210" stroke="${css(dark(P.sage, 0.7))}" stroke-width="6"/>
  ${grade.map((g, i) => `<rect x="344" y="${88 + i * 32}" width="150" height="26" rx="5" fill="${gcol[i]}"/><text x="419" y="${107 + i * 32}" font-family="${F}" font-size="16" text-anchor="middle" fill="#fff">${i + 1}등급 ${g}</text>`).join('')}
  <path d="M332 ${101 + 32}L342 ${95 + 32}V${107 + 32}Z" fill="${c.navy}"/>
  <rect x="24" y="296" width="464" height="96" rx="10" fill="${css(mix(P.mint, P.ivory, 0.5))}"/>
  ${[['수소이온 pH', '7.2'], ['용존산소', '9.1'], ['탁도', '3 NTU']].map(([k, v], i) => `<text x="${100 + i * 156}" y="334" font-family="${F}" font-size="18" text-anchor="middle" fill="${c.charcoal}">${k}</text><text x="${100 + i * 156}" y="374" font-family="${F}" font-size="30" font-weight="bold" text-anchor="middle" fill="${c.navy}">${v}</text>`).join('')}`;

const theme = {
  wall: mix(P.cream, P.mint, 0.3), wall2: P.ivory, inner: [236, 246, 242], floor: mix(P.sky, P.ivory, 0.5), accent, accent2: P.butter, trim: P.navy, tank: P.sky,
  colors: { water, line1: mix(P.sky, P.navy, 0.15), line2: P.mint, line3: P.butter, cabinet: mix(P.teal, P.navy, 0.35), stripe: [232, 104, 92] },
  sign: { name: '하천 수질 자동측정소', sub: 'RIVER WATER QUALITY STATION', size: 38, icon: `<path d="M0 -24C10 -8 18 2 18 10A18 18 0 0 1 -18 10C-18 2 -10 -8 0 -24Z" fill="#fff"/>` },
  board,
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['강변로', '329'], notice, band, extra, wallBg: theme.wall });

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B } = K, Fu = furniture(M, K);
  const x0 = -1.8, x1 = 2.0, z0 = -1.75, z1 = 1.46, h = 1.82, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, band: 0.3, roofZ: -0.21, beam: 0.22 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;

  // ---- the LED ticker on the beam under the roof edge
  K.patch('atlas', -0.45, h - 0.11, -0.21 + 0.005, 1.5, 0.17, '+z', CELL.band);
  K.patch('atlas', 1.3, h - 0.11, -0.21 + 0.005, 0.34, 0.17, '+z', CELL.plate);

  // ---- the stream channel on the left: a concrete trough with water, strainers on the line ends, a staff gauge
  const cx0 = -W, cx1 = -2.02, cz0 = -1.6, cz1 = 0.9;
  B('deck', cx0, cx1, 0, 0.3, cz0, cz1);
  B('water', cx0 + 0.06, cx1 - 0.06, 0.3, 0.31, cz0 + 0.06, cz1 - 0.06);
  for (const z of [cz0 + 0.02, cz1 - 0.06]) B('frame', cx0, cx1, 0.3, 0.33, z, z + 0.04);
  for (let i = 0; i < 6; i++) B(i % 2 ? 'frame' : 'stripe', cx1 - 0.08, cx1 - 0.02, 0.31 + i * 0.12, 0.43 + i * 0.12, cz1 - 0.3, cz1 - 0.24);
  // a safety railing along the channel's outer edge, reeds at its ends
  for (const z of [cz0 + 0.1, (cz0 + cz1) / 2, cz1 - 0.1]) B('accent2', cx0 + 0.01, cx0 + 0.05, 0.3, 0.95, z - 0.02, z + 0.02);
  for (const y of [0.6, 0.93]) B('accent2', cx0 + 0.01, cx0 + 0.05, y, y + 0.03, cz0 + 0.08, cz1 - 0.08);
  for (const [x, z, hh] of [[-2.4, -1.45, 0.45], [-2.3, -1.38, 0.6], [-2.2, -1.48, 0.38], [-2.35, 0.7, 0.5], [-2.22, 0.62, 0.36]]) B(hh > 0.45 ? 'green' : 'green2', x - 0.025, x + 0.025, 0.31, 0.31 + hh, z - 0.025, z + 0.025);
  // the pipe rack: two posts and a cross bar outside the wall carry the three lines
  for (const z of [-0.72, -0.26]) B('charcoal', -2.0, -1.96, 0.3, 1.75, z - 0.02, z + 0.02);
  B('charcoal', -2.0, -1.96, 1.72, 1.76, -0.72, -0.26);

  // ---- the three sample lines (as the original: in through the left wall along z -0.49, then on toward the front)
  const lz = -0.49, lx = -0.54, lzEnd = 0.9;
  [[0.7, 'line1'], [1.16, 'line2'], [1.63, 'line3']].forEach(([y, m], i) => {
    Fu.cyl(m, (-W + 0.12 + lx) / 2, y, lz, 0.065, lx - (-W + 0.12), { axis: 'x', seg: 8 });
    B(m, lx - 0.08, lx + 0.08, y - 0.08, y + 0.08, lz - 0.08, lz + 0.08);
    Fu.cyl(m, lx, y, (lz + lzEnd) / 2, 0.065, lzEnd - lz, { axis: 'z', seg: 8 });
    B('frame', lx - 0.09, lx + 0.09, y - 0.09, y + 0.09, lzEnd - 0.04, lzEnd);
    // the drop to the stream and its strainer
    const sx = -W + 0.16 + i * 0.13;
    Fu.cyl(m, sx, (0.3 + y) / 2, lz, 0.05, y - 0.3, { seg: 8 });
    B('steel', sx - 0.07, sx + 0.07, 0.31, 0.38, lz - 0.07, lz + 0.07);
    B('red', lx - 0.1, lx + 0.1, y - 0.03, y + 0.03, 0.2 - 0.02, 0.2 + 0.02);
  });
  // supports for the lines inside: a post at the elbow and one at the end
  for (const z of [lz, lzEnd - 0.1]) B('charcoal', lx - 0.025, lx + 0.025, 0.12, 1.72, z - 0.025, z + 0.025);
  // the filter housings and a pump on the floor under the line run
  for (const x of [-1.25, -0.95]) { Fu.cyl('frame', x, 0.42, lz - 0.3, 0.11, 0.6, { seg: 10 }); B('line1', x - 0.03, x + 0.03, 0.72, 0.7 + 0.01, lz - 0.32, lz - 0.28); B('steel', x - 0.025, x + 0.025, 0.72, 0.7, lz - 0.3, lz); }
  B('cabinet', -1.55, -1.3, 0.12, 0.42, lz + 0.15, lz + 0.5);
  Fu.cyl('steel', -1.42, 0.27, lz + 0.62, 0.1, 0.25, { axis: 'z', seg: 10 });

  // ---- the standpipe (the original's teal post) with a gauge and a tap
  B('teal', -1.41, -1.22, 0.12, 1.86, -0.12, 0.07);
  B('frame', -1.38, -1.25, 1.2, 1.33, 0.07, 0.09);
  B('charcoal', -1.33, -1.3, 1.24, 1.3, 0.09, 0.1);
  B('steel', -1.34, -1.29, 0.62, 0.67, 0.07, 0.2);
  B('red', -1.37, -1.26, 0.67, 0.7, 0.14, 0.2);

  // ---- the analyser bench: inside, out through the right wall, the rack panel standing above the roof
  const tz0 = -0.3, tz1 = 0.75, ty = 1.12;
  B('frame', 0.23, W, ty, ty + 0.14, tz0, tz1);
  for (const x of [0.41, 2.27]) B('teal', x, x + 0.11, 0.12, ty, tz0 + 0.1, tz1 - 0.1);
  B('accent', 0.56, 1.7, 0.12, ty - 0.03, tz0 + 0.1, tz1 - 0.05);
  for (const x of [0.6, 1.0, 1.4]) { B('frame', x, x + 0.34, 0.25, ty - 0.12, tz1 - 0.05, tz1 - 0.03); K.patch('atlas', x + 0.17, 0.82, tz1 - 0.025, 0.3, 0.15, '+z', CELL.extra); }
  B('teal', 0.85, 1.94, ty + 0.14, H, -0.21, -0.12);
  B('cream', 0.83, 1.96, H - 0.03, H, -0.23, -0.1);
  K.patch('atlas', 1.4, 1.75, -0.115, 0.8, 0.5, '+z', CELL.scene1);
  for (const x of [1.0, 1.8]) { B('frame', x - 0.07, x + 0.07, 1.4, 1.54, -0.12, -0.1); B('lamp', x - 0.03, x + 0.03, 2.02, 2.08, -0.12, -0.1); }
  // the three analyser columns (the original's mint cylinders): two inside, the auto-sampler outside
  for (const x of [0.7, 1.39]) { Fu.cyl('mint', x, ty + 0.14 + 0.19, 0.22, 0.14, 0.38, { seg: 10 }); B('frame', x - 0.1, x + 0.1, ty + 0.52, ty + 0.56, 0.12, 0.32); B('line1', x - 0.06, x + 0.06, ty + 0.14, ty + 0.3, 0.32, 0.4); }
  B('frame', 2.06, W - 0.02, ty + 0.14, ty + 0.62, -0.05, 0.5);
  Fu.cyl('mint', 2.3, ty + 0.62 + 0.04, 0.22, 0.12, 0.08, { seg: 10 });
  K.patch('atlas', 2.3, ty + 0.4, 0.505, 0.3, 0.15, '+z', CELL.extra);
  B('steel', 2.36, 2.42, 0.2, ty, tz1 - 0.08, tz1 - 0.02);

  // ---- inside: the desk with the monitor, a stool, the sample fridge, a sink, shelves, the poster, a light
  Fu.bench2(0.25, 1.75, -1.55, -1.05, 0.78, { drawers: 'right' });
  Fu.monitor(0.6, 0.88, -1.35, 0.55, 0.38, CELL.scene1);
  for (let i = 0; i < 4; i++) { const x = 1.0 + i * 0.12; Fu.cyl(['line1', 'mint', 'line3', 'line1'][i], x, 0.96, -1.3, 0.04, 0.16, { seg: 6 }); }
  Fu.stool(0.9, -0.75, 'accent');
  B('frame', 1.25, 1.75, 0.12, 0.95, 1.0, 1.42);
  B('steel', 1.7, 1.72, 0.4, 0.8, 1.05, 1.1);
  B('line1', 1.3, 1.7, 0.9, 0.93, 1.41, 1.43);
  Fu.shelves(inBack, -0.9, 0.55, 1.0);
  Fu.poster(inRight, 1.12, 1.3, 0.38, 0.38, CELL.big);
  Fu.light(0.5, h, -1.0, 0.9, 0.24);
  Fu.plant(0.4, 1.2, 0.55);

  // ---- the door, the signboard on its canopy, the bench and plant on the pavement
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, w: 0.85, h: 1.48, canopy: [-0.67, 0.68], cy: 1.68, steps: D - z1, stepsW: 1.5 });
  const sw = 1.5, sh = sw / 5.3;
  B('trim', ex - sw / 2 - 0.04, ex + sw / 2 + 0.04, 1.78, 1.78 + sh + 0.08, z1 + 0.15, z1 + 0.22);
  K.signPic(ex, 1.82 + sh / 2, z1 + 0.225, sw, sh);
  Fu.bench(0.85, D - 0.22, 1.1, 1);
  Fu.plant(1.9, D - 0.22, 0.65);

  // ---- the back: three windows (as the original), AC, pipes, the meter box; the sides: a window, the board
  for (const x of [-0.78, 0.1, 0.97]) winThrough(K, back, inBack, x, 1.3, 0.7, 0.6, { mull: 1 });
  Fu.ac(back, 1.6, 0.15, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.12, h);
  Fu.pipe(back, x1 - 0.12, h);
  back.slab('frame', -1.5, -1.15, 0.5, 0.85, 0, 0.14);
  winThrough(K, right, inRight, -1.1, 1.3, 0.6, 0.5, { mull: 1 });
  left.slab('trim', 0.05, 1.3, 0.42, 1.48, 0, 0.03);
  K.boardPic(x0 - 0.035, 0.95, 0.675, 1.17, 0.95, '-x');
  left.pic('atlas', -1.3, 1.35, 0.36, 0.18, 0.012, CELL.plate);
  left.pic('atlas', -1.3, 1.1, 0.36, 0.18, 0.012, CELL.notice);
  // a single wheelie bin by the right wall
  B('tank', 2.08, 2.5, 0.04, 0.66, 1.1, 1.45); B('tank', 2.06, 2.52, 0.66, 0.71, 1.08, 1.47); B('charcoal', 2.12, 2.46, 0, 0.06, 1.14, 1.4);

  // ---- the roof: two low vents, a flat solar panel and the telemetry antenna box (the roof is only 0.22 below the top)
  for (const x of [-1.2, -0.6]) { B('steel', x - 0.08, x + 0.08, roofTop, roofTop + 0.12, -1.2, -1.04); B('accent', x - 0.11, x + 0.11, roofTop + 0.12, roofTop + 0.16, -1.23, -1.01); }
  B('steel', 0.0, 0.8, roofTop, roofTop + 0.04, -1.55, -0.7);
  B('trim', 0.03, 0.77, roofTop + 0.04, roofTop + 0.08, -1.52, -0.73);
  for (let i = 1; i < 4; i++) B('frame', 0.03, 0.77, roofTop + 0.08, roofTop + 0.085, -1.52 + i * 0.2, -1.51 + i * 0.2);
  B('frame', -1.65, -1.35, roofTop, roofTop + 0.2, -1.6, -1.35);
  B('charcoal', -1.52, -1.48, roofTop + 0.2, H, -1.5, -1.46);
  return { materials, textures, bake: BAKE };
}
