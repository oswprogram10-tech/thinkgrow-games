// 정밀 길이표준 연구동 (precision length standard lab): the long open cut-away hall in sage and butter (as the
// original: floor, back and side walls, the teal roof over the back strip with its long clerestory). Inside: the
// original's bench with monitor and flasks at the left, the long interferometer table with its laser, carriage and
// readout, the metre bar on show by the front; a giant ruler runs along the front sill.
import { setup, kit, furniture, openHall, openDoor, sill, winThrough, clerestory, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld002.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.sage, P.teal, 0.45), A = css(accent), red = css([228, 96, 88]);

const scene1 = `
  <rect width="128" height="96" fill="${c.ivory}"/><rect width="128" height="12" fill="${c.sky}"/>
  <rect x="0" y="60" width="128" height="8" fill="${c.charcoal}"/><rect x="0" y="68" width="128" height="28" fill="${css(dark(P.steel, 0.8))}"/>
  <rect x="6" y="44" width="16" height="16" fill="${A}"/><path d="M22 52H108" stroke="${red}" stroke-width="2"/>
  <rect x="58" y="44" width="8" height="16" fill="${c.steel}"/><path d="M62 52V24" stroke="${red}" stroke-width="2"/><rect x="56" y="18" width="12" height="7" fill="${c.steel}"/>
  <rect x="104" y="42" width="8" height="18" fill="${c.steel}"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<path d="M${10 + i * 10} 62V${i % 5 ? 65 : 67}" stroke="${c.butter}" stroke-width="1.5"/>`).join('')}
  <rect x="80" y="18" width="40" height="20" rx="2" fill="${c.charcoal}"/><text x="100" y="32" font-family="WenQuanYi Zen Hei" font-size="10" text-anchor="middle" fill="${c.mint}">1.000000</text>`;
const big = `
  <rect width="128" height="128" fill="${css(mix(P.sky, P.ivory, 0.35))}"/>
  <rect x="10" y="78" width="108" height="34" fill="${css(dark(P.navy, 0.85))}"/>
  <rect x="14" y="56" width="100" height="12" rx="2" fill="${c.steel}" stroke="${css(dark(P.steel, 0.7))}" stroke-width="2"/>
  <path d="M20 56V68M108 56V68" stroke="${css(dark(P.navy, 0.7))}" stroke-width="2"/>
  <rect x="28" y="68" width="6" height="10" fill="${c.brass}"/><rect x="94" y="68" width="6" height="10" fill="${c.brass}"/>
  <text x="64" y="38" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" text-anchor="middle" fill="${c.navy}">1 m</text>
  <text x="64" y="100" font-family="WenQuanYi Zen Hei" font-size="11" text-anchor="middle" fill="${c.white}">미터원기 복제품</text>
  <path d="M6 6L50 6L6 48Z" fill="#fff" opacity=".25"/>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.navy}">정밀 측정중</text>
  <text x="32" y="26" font-family="WenQuanYi Zen Hei" font-size="8" text-anchor="middle" fill="${c.charcoal}">뛰지 마세요</text>`;
// one metre of the ruler: centimetre ticks, a longer one every 10 cm
const band = `<rect width="128" height="32" fill="${c.butter}"/>${Array.from({ length: 51 }, (_, i) => `<path d="M${i * 2.56} 0V${i % 5 ? 7 : 14}" stroke="${c.charcoal}" stroke-width="${i % 5 ? 0.8 : 1.4}"/>`).join('')}
  <path d="M0.8 0V22M127.2 0V22" stroke="${red}" stroke-width="1.6"/>`;
const extra = `<rect width="64" height="32" fill="${c.navy}"/><text x="32" y="22" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="${c.white}">278</text>`;

const theme = {
  wall: mix(P.cream, P.butter, 0.25), wall2: P.ivory, inner: [230, 240, 222], floor: mix(P.sky, P.ivory, 0.55), accent, accent2: P.butter, trim: P.navy, tank: P.sky,
  sign: { name: '정밀 길이표준 연구동', sub: 'LENGTH STANDARD LAB', size: 40, icon: `<rect x="-26" y="-9" width="52" height="18" rx="2" fill="#fff"/>${[-20, -12, -4, 4, 12, 20].map((x, i) => `<path d="M${x} -9V${i % 2 ? -3 : 1}" stroke="${css(accent)}" stroke-width="2.5"/>`).join('')}` },
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['과학로', '278'], notice, band, extra, wallBg: theme.wall });

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, face, win, shade } = K, Fu = furniture(M, K);
  const x0 = -4.2, x1 = 4.2, z0 = -2.19, z1 = 1.9, h = 3.02, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, over: W - x1, roofZ: -0.23, beam: 0.62 });
  const { back, left, right, inBack, inLeft, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;
  clerestory(K, { x0: -1.89, x1: 1.89, z0: -1.95, z1: -0.47, y0: roofTop, y1: H - 0.12, capOver: 0.21 });

  // ---- the signboard on the beam under the roof's open edge, lamps over it, a striped awning under it
  const F = Hl.beamFront, sh = 0.5, sw = sh * 5.3, scx = -0.4;
  F.slab('trim', scx - sw / 2 - 0.05, scx + sw / 2 + 0.05, h - 0.31 - sh / 2 - 0.05, h - 0.31 + sh / 2 + 0.05, 0, 0.06);
  F.pic('sign', scx, h - 0.31, sw, sh, 0.065);
  for (const u of [scx - sw * 0.3, scx + sw * 0.3]) B('lamp', u - 0.07, u + 0.07, h - 0.04, h, -0.23 + 0.12, -0.23 + 0.3);
  shade(F, scx, h - 0.66, sw + 0.4, { mats: ['accent', 'cream'], n: 10, out: 0.42, drop: 0.24 });

  // ---- the door frame at the entrance, the sill with the giant ruler on it (one decal per metre)
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, canopy: [-0.67, 0.68], steps: D - z1, stepsW: 1.5 });
  const s0 = ex + 0.62;
  sill(K, Fu, s0, xi1, z1, { y: 0.48, flowers: false });
  B('accent2', s0, xi1, 0.24, 0.46, z1, z1 + 0.012);
  for (let i = 0; i < 6; i++) K.patch('atlas', s0 + 0.05 + 0.5 + i, 0.35, z1 + 0.015, 1.0, 0.22, '+z', CELL.band);
  K.patch('atlas', s0 + 0.5, 0.62, z1 - 0.08, 0.6, 0.3, '+z', CELL.notice);
  // flower box on the sill at the right
  B('wood', xi1 - 1.3, xi1 - 0.1, 0.53, 0.68, z1 - 0.15, z1 - 0.02);
  for (let i = 0; i < 4; i++) Fu.cyl(i % 3 === 1 ? 'blush' : i % 2 ? 'green2' : 'green', xi1 - 1.15 + i * 0.3, 0.76, z1 - 0.085, 0.11, 0.18, { seg: 7 });

  // ---- inside, left: the original's bench with the monitor and three flasks, a stool, a cabinet
  Fu.bench2(xi0 + 0.02, -1.96, -0.52, 0.54, 1.12, { drawers: 'left' });
  Fu.monitor(-3.12, 1.22, -0.38, 0.9, 0.55, CELL.scene1);
  Fu.flasks(-2.6, 1.22, 0.25);
  Fu.stool(-2.7, 0.95, 'tank');
  Fu.cabinet(inLeft, -1.45, 0.75, 1.2, 'frame');
  // ---- the interferometer: a long granite table, the laser head, the rail, the carriage and its reflector, readout
  const tx0 = -1.2, tx1 = 3.4, tz0 = -1.55, tz1 = -0.8, ty = 0.86;
  B('charcoal', tx0, tx1, ty - 0.12, ty, tz0, tz1);
  for (const x of [tx0 + 0.15, (tx0 + tx1) / 2 - 0.15, tx1 - 0.45]) B('teal', x, x + 0.3, 0.12, ty - 0.12, tz0 + 0.12, tz1 - 0.12);
  B('steel', tx0 + 0.6, tx1 - 0.1, ty, ty + 0.05, (tz0 + tz1) / 2 - 0.06, (tz0 + tz1) / 2 + 0.06);
  B('accent', tx0 + 0.05, tx0 + 0.55, ty, ty + 0.28, tz0 + 0.15, tz1 - 0.15);
  K.patch('atlas', tx0 + 0.3, ty + 0.14, tz1 - 0.145, 0.36, 0.18, '+z', CELL.extra);
  B('red', tx0 + 0.55, tx1 - 0.6, ty + 0.17, ty + 0.19, (tz0 + tz1) / 2 - 0.01, (tz0 + tz1) / 2 + 0.01);
  B('accent2', 2.0, 2.3, ty + 0.05, ty + 0.14, tz0 + 0.12, tz1 - 0.12);
  Fu.cyl('frame', 2.15, ty + 0.2, (tz0 + tz1) / 2, 0.08, 0.12, { seg: 8, axis: 'x' });
  B('steel', tx1 - 0.55, tx1 - 0.4, ty, ty + 0.35, tz0 + 0.2, tz1 - 0.2);
  // the metre bar replica in its case on the table, the readout on a stand
  B('frame', 0.0, 1.3, ty, ty + 0.06, tz0 + 0.05, tz0 + 0.3);
  B('steel', 0.1, 1.2, ty + 0.08, ty + 0.12, tz0 + 0.12, tz0 + 0.2);
  for (const x of [0.25, 1.05]) B('brass', x - 0.03, x + 0.03, ty + 0.06, ty + 0.08, tz0 + 0.12, tz0 + 0.2);
  Fu.monitor(-0.3, ty, tz0 + 0.12, 0.7, 0.45, CELL.scene1);
  Fu.stool(0.6, -0.35, 'accent');
  Fu.stool(2.4, -0.3, 'tank');
  // ---- the metre bar on show by the front: a plinth, the bar on two brass rests, the info panel behind it
  const bx = 2.6, bz = 0.9;
  B('trim', bx - 0.75, bx + 0.75, 0.12, 0.85, bz - 0.25, bz + 0.25);
  B('accent2', bx - 0.78, bx + 0.78, 0.85, 0.9, bz - 0.28, bz + 0.28);
  B('steel', bx - 0.55, bx + 0.55, 0.98, 1.04, bz - 0.04, bz + 0.04);
  for (const s of [-0.4, 0.4]) B('brass', bx + s - 0.04, bx + s + 0.04, 0.9, 0.98, bz - 0.06, bz + 0.06);
  for (const s of [-0.62, 0.62]) B('charcoal', bx + s - 0.025, bx + s + 0.025, 0.9, 1.95, bz - 0.28, bz - 0.23);
  B('trim', bx - 0.66, bx + 0.66, 1.15, 1.95, bz - 0.3, bz - 0.26);
  K.patch('atlas', bx, 1.55, bz - 0.255, 0.74, 0.74, '+z', CELL.big);
  K.patch('atlas', bx, 0.5, bz + 0.255, 0.5, 0.25, '+z', CELL.extra);
  // ---- the inner walls: shelves, posters, lights, a plant
  Fu.shelves(inBack, -3.0, 0.7, 1.0);
  Fu.poster(inBack, 1.0, 1.3, 0.62, 0.46, CELL.scene2);
  Fu.poster(inRight, 0.0, 1.6, 0.5, 0.25, CELL.notice, 'accent');
  Fu.cabinet(inRight, -1.6, 0.75, 1.2, 'accent');
  for (const x of [-2.9, -0.9, 1.1, 3.1]) Fu.light(x, h, -1.25, 0.8, 0.22);
  Fu.plant(xi1 - 0.35, z1 - 0.45, 0.8);
  Fu.plant(-1.6, z1 - 0.45, 0.7);

  // ---- the front pavement: a bench, a bicycle, plants, the bins
  Fu.bench(0.3, D - 0.22, 1.2, 1);
  Fu.bikes(-1.1, D - 0.4, { rack: false, turn: 90 });
  Fu.plant(ex - 0.95, D - 0.22, 0.8);
  Fu.plant(ex + 0.95, D - 0.2, 0.7);
  Fu.bins(3.55, D - 0.25);

  // ---- the back: three windows (as the original), AC, pipes, meter box
  for (const x of [-1.93, 0, 1.93]) winThrough(K, back, inBack, x, 1.96, 0.8, 0.72, { mull: 1, trans: 0.22 });
  win(back, -3.3, 1.96, 0.6, 0.6, { mull: 1 });
  Fu.ac(back, 3.2, 0.95, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.12, h);
  Fu.pipe(back, 2.7, h);
  back.slab('frame', -2.9, -2.5, 0.8, 1.15, 0, 0.18);

  // ---- the sides: flat windows (the footprint leaves no room for anything that stands out), the number plate
  winThrough(K, right, inRight, -1.0, 2.1, 0.9, 0.6, { mull: 1, sill: false });
  winThrough(K, left, inLeft, -0.6, 2.1, 0.9, 0.6, { mull: 1, sill: false });
  left.pic('atlas', z1 - 0.45, 1.5, 0.4, 0.2, 0.012, CELL.plate);
  left.pic('atlas', z1 - 0.45, 1.2, 0.36, 0.18, 0.012, CELL.extra);

  // ---- the roof: a low water tank, vents, air handlers
  Fu.tank(3.3, roofTop, -1.2, 0.3, 0.3);
  for (const x of [-3.3, -2.7]) { Fu.cyl('steel', x, roofTop + 0.2, -0.7, 0.07, 0.4, { seg: 8 }); Fu.cyl('accent', x, roofTop + 0.42, -0.7, 0.11, 0.05, { seg: 8 }); }
  Fu.unit(-3.6, -2.6, roofTop, roofTop + 0.3, -1.95, -1.25, CELL.louvre);
  Fu.unit(2.3, 3.1, roofTop, roofTop + 0.3, -1.95, -1.4, CELL.louvre);
  return { materials, textures, bake: BAKE };
}
