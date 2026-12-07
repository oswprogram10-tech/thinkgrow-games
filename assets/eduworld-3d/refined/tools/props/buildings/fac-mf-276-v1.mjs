// 나노팹 공정동 (nanofab process hall): a long low open cut-away hall in lilac (as the original: floor, back and side
// walls, a roof over the back strip), the taller glass clean room at the left with its bench and air handlers, the
// long process bench with its hood running out through the right wall onto the loading dock with a roll-up shutter,
// gas lines along the back wall, three fan-filter units and exhaust stacks on the roof.
import { setup, kit, furniture, openHall, openDoor, sill, winThrough, CELL, P, css, mix, dark, atlasSvg, BAKE } from './_bundle-bld002.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.lilac, P.navy, 0.25), A = css(accent), yl = css([246, 220, 120]);

const suit = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7" y="-4" width="14" height="26" rx="6" fill="${c.white}"/><circle cy="-9" r="6" fill="${c.white}"/><rect x="-4" y="-11" width="8" height="4" rx="2" fill="${c.sky}"/><rect x="-6" y="22" width="5" height="9" fill="${c.white}"/><rect x="1" y="22" width="5" height="9" fill="${c.white}"/></g>`;
const scene1 = `
  <rect width="128" height="96" fill="${css(mix(P.butter, P.ivory, 0.2))}"/><rect width="128" height="12" fill="${yl}"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="${6 + i * 31}" y="2" width="24" height="7" fill="#fff8d8"/>`).join('')}
  <rect x="0" y="70" width="128" height="26" fill="${css(mix(P.steel, P.butter, 0.3))}"/>
  <rect x="62" y="30" width="58" height="40" rx="3" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>
  <rect x="68" y="36" width="22" height="16" fill="${css(dark(P.sky, 0.8))}"/><circle cx="104" cy="44" r="8" fill="${A}"/><rect x="66" y="58" width="50" height="4" fill="${c.steel}"/>
  ${suit(24, 46)}${suit(46, 50, 0.85)}
  <rect x="8" y="64" width="50" height="6" fill="${c.steel}"/><circle cx="30" cy="62" r="4" fill="${css(dark(P.lilac, 0.75))}"/>`;
const big = `
  <rect width="128" height="128" fill="${c.cream}"/>
  <rect x="8" y="8" width="112" height="112" fill="${css(mix(P.lilac, P.ivory, 0.3))}"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${20 + i * 14} 20V108" stroke="${A}" stroke-width="2"/>`).join('')}
  <text x="64" y="68" font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle" fill="${c.navy}">반입구</text>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.navy}">방진복 착용</text>
  <text x="32" y="26" font-family="WenQuanYi Zen Hei" font-size="8" text-anchor="middle" fill="${c.charcoal}">관계자 외 출입금지</text>`;
// roll-up shutter slats and a hazard stripe for the dock edge
const band = `<rect width="128" height="32" fill="${c.steel}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect y="${i * 4}" width="128" height="1.5" fill="${css(dark(P.steel, 0.8))}"/>`).join('')}`;
const extra = `<rect width="64" height="32" fill="${c.butter}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 10 - 8} 32L${i * 10 + 8} 0H${i * 10 + 13}L${i * 10 - 3} 32Z" fill="${c.charcoal}"/>`).join('')}`;

const theme = {
  wall: mix(P.cream, P.lilac, 0.22), wall2: P.ivory, inner: [238, 232, 248], floor: mix(P.butter, P.ivory, 0.55), accent, accent2: P.butter, trim: P.navy, tank: P.sky,
  sign: { name: '나노팹 공정동', sub: 'NANOFAB PROCESS HALL', icon: `<path d="M0 -24L21 -12V12L0 24L-21 12V-12Z" fill="none" stroke="#fff" stroke-width="5"/><circle r="7" fill="#fff"/>` },
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['과학로', '276'], notice, band, extra, wallBg: theme.wall });

export default async function make(row) {
  const { materials, textures, M } = await setup(theme);
  const K = kit(M), { B, face, win, shade } = K, Fu = furniture(M, K);
  const x0 = -3.64, x1 = 3.56, z0 = -2.64, z1 = 2.36, h = 2.42, t = 0.18, W = row.w / 2, D = row.d / 2, H = row.h;
  const Hl = openHall(K, { x0, x1, z0, z1, h, t, band: 0.4, roofZ: -0.25, beam: 0.3 });
  const { back, left, right, inBack, inRight, roofTop } = Hl;
  const xi0 = x0 + t, xi1 = x1 - t;

  // ---- the clean room at the left: the glass bay outside the left wall, a glass partition inside, its own taller
  // roof with a glass band above the hall walls, two air handlers on top, the signboard on its front edge
  const r = { x0: -W, xi: -1.45, z0: -1.04, z1: 1.13, gy: 2.76 }, ry = 2.79, rTop = 3.1;
  B('deck', r.x0, x0, 0, 0.12, r.z0, r.z1);
  for (const z of [r.z0, r.z1 - 0.08]) B('trim', r.x0, r.x0 + 0.08, 0.12, r.gy, z, z + 0.08);
  B('mint glass', r.x0 + 0.02, x0, 0.12, r.gy, r.z0 + 0.03, r.z1 - 0.03);
  B('frame', r.x0, r.x0 + 0.05, 0.9, 0.96, r.z0, r.z1);
  for (const z of [-0.3, 0.4]) B('frame', r.x0, r.x0 + 0.05, 0.12, r.gy, z - 0.03, z + 0.03);
  B('roof', r.x0, r.xi + 0.12, ry, rTop, r.z0 - 0.05, r.z1 + 0.05);
  B('cream', r.x0, r.xi + 0.14, rTop, rTop + 0.05, r.z1 - 0.03, r.z1 + 0.07);
  B('mint glass', r.xi, r.xi + 0.08, 0.13, ry, r.z0, r.z1 - 0.06);
  for (const z of [r.z0, -0.3, 0.4]) B('frame', r.xi - 0.02, r.xi + 0.1, 0.13, ry, z, z + 0.06);
  B('trim', r.xi - 0.03, r.xi + 0.11, 0.13, ry, r.z1 - 0.08, r.z1);
  B('frame', r.xi - 0.02, r.xi + 0.1, 1.0, 1.05, r.z0, r.z1 - 0.06);
  // the band of glass where the room rises over the hall walls (front and back)
  for (const [za, zb] of [[r.z1 - 0.05, r.z1], [r.z0, r.z0 + 0.05]]) {
    B('mint glass', x0, r.xi + 0.08, roofTop - 0.02, ry, za, zb);
    for (let i = 0; i <= 4; i++) { const u = x0 + ((r.xi + 0.08 - x0) * i) / 4; B('frame', u - 0.025, u + 0.025, roofTop - 0.02, ry, za - 0.01, zb + 0.01); }
  }
  Fu.light((xi0 + r.xi) / 2, ry, 0.05, 1.0, 0.24);
  const uy = rTop;
  Fu.unit(-3.81, -2.88, uy, H - 0.03, -0.46, 0.55, CELL.louvre);
  Fu.unit(-2.57, -1.64, uy, H - 0.03, -0.46, 0.55, CELL.louvre);
  {
    const sx0 = r.x0 + 0.15, sx1 = r.xi + 0.05, sw = sx1 - sx0, sh = Math.min(0.5, sw / 5.3), sy = Math.min(rTop + sh / 2 - 0.15, H - 0.08 - sh / 2);
    B('trim', sx0 - 0.04, sx1 + 0.04, sy - sh / 2 - 0.04, sy + sh / 2 + 0.04, r.z1 + 0.02, r.z1 + 0.09);
    K.patch('sign', (sx0 + sx1) / 2, sy, r.z1 + 0.095, sw, sh, '+z', [0, 0, 1, 1], 1);
    for (const u of [sx0 + sw * 0.2, sx0 + sw * 0.8]) B('lamp', u - 0.07, u + 0.07, sy - sh / 2 - 0.1, sy - sh / 2 - 0.06, r.z1 + 0.12, r.z1 + 0.28);
  }
  // the room's bench, monitor, flasks, a stool, a gowning rack with two white suits
  Fu.bench2(-3.45, -1.95, -0.48, 0.57, 1.12, { drawers: 'left' });
  Fu.monitor(-2.72, 1.22, -0.34, 0.8, 0.5, CELL.scene1);
  Fu.flasks(-2.65, 1.22, 0.3);
  Fu.stool(-2.4, 0.9, 'lilac');
  B('steel', -3.42, -3.38, 0.13, 1.9, 0.75, 0.79); B('steel', -2.62, -2.58, 0.13, 1.9, 0.75, 0.79); B('steel', -3.42, -2.58, 1.86, 1.9, 0.75, 0.79);
  for (const x of [-3.15, -2.85]) { B('frame', x - 0.13, x + 0.13, 0.95, 1.8, 0.7, 0.84); B('tank', x - 0.08, x + 0.08, 1.55, 1.66, 0.84, 0.85); }

  // ---- the long process bench with its hood: inside the hall and out through the right wall onto the dock
  const tz0 = -0.5, tz1 = 1.36, ty = 0.81;
  B('cream', 0.71, x1 + 0.02, ty - 0.1, ty, tz0, tz1);
  B('accent', 0.75, x1, 0.47, ty - 0.1, tz0 + 0.05, tz1 - 0.05);
  for (const x of [0.9, 2.2]) B('teal', x, x + 0.23, 0.12, 0.47, tz0 + 0.23, tz1 - 0.23);
  for (const x of [1.0, 1.55, 2.6]) B('frame', x, x + 0.4, 0.52, 0.66, tz1 - 0.06, tz1 - 0.04);
  for (const x of [1.02, xi1 - 0.08]) for (const z of [tz0 + 0.02, tz1 - 0.13]) B('teal', x, x + 0.08, ty, 1.76, z, z + 0.08);
  B('teal', 1.02, xi1, 1.65, 1.76, tz0 + 0.02, tz0 + 0.13); B('teal', 1.02, xi1, 1.65, 1.76, tz1 - 0.13, tz1 - 0.02);
  B('accent', 1.0, xi1, 1.76, 1.98, tz0, tz1);
  K.patch('atlas', (1.0 + xi1) / 2, 1.87, tz1 + 0.005, 1.0, 0.18, '+z', CELL.notice);
  B('mint glass', 2.2, 2.9, ty + 0.2, 1.62, tz1 - 0.12, tz1 - 0.06);
  B('frame', 2.2, 2.9, ty + 0.17, ty + 0.22, tz1 - 0.14, tz1 - 0.04);
  for (const [x, z, m] of [[1.3, 0.2, 'frame'], [1.6, 0.25, 'tank'], [1.9, 0.1, 'frame'], [3.0, 0.3, 'lilac']]) B(m, x, x + 0.2, ty, ty + 0.16, z, z + 0.26);
  Fu.cyl('steel', 2.5, ty + 0.12, 0.25, 0.16, 0.24, { seg: 10 });
  Fu.cyl('accent2', 2.5, ty + 0.27, 0.25, 0.08, 0.06, { seg: 8 });
  Fu.stool(1.85, 1.75, 'lilac');
  // gas lines along the back wall, with drops and valves
  for (const [y, m] of [[1.95, 'teal'], [2.06, 'accent2'], [2.17, 'steel']]) B(m, r.xi + 0.2, xi1, y, y + 0.05, z0 + t + 0.03, z0 + t + 0.09);
  for (const x of [0.2, 1.4, 2.6]) { B('steel', x, x + 0.04, 0.9, 1.95, z0 + t + 0.03, z0 + t + 0.08); B('red', x - 0.04, x + 0.08, 1.2, 1.26, z0 + t + 0.02, z0 + t + 0.12); }
  Fu.shelves(inBack, -0.7, 0.6, 0.9);
  Fu.poster(inBack, 1.9, 1.05, 0.62, 0.46, CELL.scene2);
  Fu.cabinet(inRight, -1.7, 0.7, 1.15, 'frame');
  for (const x of [-0.6, 1.0, 2.6]) Fu.light(x, h, -1.5, 0.8, 0.22);
  Fu.plant(xi1 - 0.35, z1 - 0.45, 0.8);

  // ---- the front: the door frame at the entrance, the low sill with its flower box, the notice
  const ex = row.entrance.x;
  openDoor(K, Fu, ex, z1, { rect: CELL.door, canopy: [-0.68, 0.67], cy: 1.86, steps: D - z1, stepsW: 1.5 });
  sill(K, Fu, ex + 0.62, xi1, z1, { y: 0.42 });
  K.patch('atlas', ex + 0.95, 0.3, z1 + 0.005, 0.36, 0.18, '+z', CELL.notice);
  Fu.plant(ex + 0.98, D - 0.22, 0.75);
  Fu.plant(r.x0 + 0.25, D - 0.25, 0.9);
  Fu.bench(0.9, D - 0.22, 1.1, 1);
  Fu.bins(2.6, D - 0.26);

  // ---- the right: the loading dock with a roll-up shutter, bumpers, a hazard edge, steps and a small canopy
  const dz0 = tz0, dz1 = tz1, dh = ty;
  B('deck', x1, W, 0, dh - 0.1, dz0, dz1);
  K.patch('atlas', W + 0.004, dh - 0.16, (dz0 + dz1) / 2, dz1 - dz0, 0.1, '+x', CELL.extra);
  for (const z of [dz0 + 0.35, dz1 - 0.35]) B('charcoal', W - 0.06, W, dh - 0.55, dh - 0.25, z - 0.12, z + 0.12);
  // the shutter box rolled up above the pass-through, and its guides
  right.slab('steel', dz0 + 0.07, dz1 - 0.07, 1.82, 2.02, 0, 0.16);
  K.patch('atlas', x1 + 0.165, 1.92, (dz0 + dz1) / 2, 1.6, 0.18, '+x', CELL.band);
  for (const z of [dz0 + 0.04, dz1 - 0.1]) right.slab('trim', z, z + 0.06, dh, 1.82, 0, 0.08);
  B('deck', x1 + 0.05, W - 0.02, 0, dh * 0.62, dz1, dz1 + 0.22);
  B('deck', x1 + 0.05, W - 0.02, 0, dh * 0.31, dz1 + 0.22, dz1 + 0.44);
  for (const z of [dz0 + 0.05, dz1 - 0.05]) B('accent2', W - 0.06, W, dh, dh + 0.85, z - 0.03, z + 0.03);
  B('accent2', W - 0.06, W, dh + 0.82, dh + 0.88, dz0 + 0.02, dz1 - 0.02);
  B('teal', x1, W, 2.2, 2.28, dz0 - 0.1, dz1 + 0.1);
  for (const z of [dz0 - 0.05, dz1 + 0.05]) B('charcoal', x1, W - 0.05, 2.28, 2.32, z - 0.02, z + 0.02);
  Fu.pipe(right, z1 - 0.15, h);
  winThrough(K, right, inRight, -1.8, 1.4, 0.8, 0.6, { mull: 1 });
  shade(right, -1.8, 1.78, 1.1, { mats: ['accent', 'cream'], n: 6, out: 0.34, drop: 0.2 });
  Fu.bikes(3.84, -1.6);

  // ---- the left wall (behind and in front of the clean room) and the back
  winThrough(K, left, Hl.inLeft, -1.75, 1.35, 0.7, 0.62, { mull: 1 });
  Fu.ac(left, -2.25, 0.32, CELL.fan, 0.3);
  left.pic('atlas', z1 - 0.45, 1.5, 0.4, 0.2, 0.012, CELL.plate);
  left.slab('accent', z1 - 0.62, z1 - 0.28, 0.8, 1.12, 0, 0.14);
  left.slab('charcoal', z1 - 0.55, z1 - 0.35, 1.02, 1.04, 0.14, 0.145);
  left.slab('accent', z1 - 0.64, z1 - 0.26, 1.12, 1.16, 0, 0.17);
  for (const x of [-0.04, 1.6]) winThrough(K, back, inBack, x, 1.6, 0.8, 0.56, { mull: 1, trans: 0.2 });
  win(back, -1.7, 1.6, 0.8, 0.56, { mull: 1, trans: 0.2 });
  Fu.ac(back, 2.75, 0.85, CELL.fan, D + z0);
  Fu.pipe(back, x0 + 0.15, h);
  Fu.pipe(back, x1 - 0.15, h);
  back.slab('frame', -3.1, -2.7, 0.8, 1.15, 0, 0.18);

  // ---- the roof strip: three fan-filter units, exhaust stacks, a water tank
  for (const [u0, u1] of [[-1.23, -0.33], [0.11, 1.01], [1.54, 2.44]]) Fu.unit(u0, u1, roofTop, roofTop + 0.4, -2.3, -1.45, CELL.louvre);
  for (const x of [-0.75, 0.55, 1.95]) {
    Fu.cyl('steel', x, roofTop + 0.3, -0.75, 0.08, 0.6, { seg: 10 });
    Fu.cyl('accent', x, roofTop + 0.62, -0.75, 0.11, 0.06, { seg: 10 });
  }
  B('steel', -0.8, 2.0, roofTop + 0.08, roofTop + 0.18, -0.8, -0.7);
  Fu.tank(3.0, roofTop, -1.75, 0.3, 0.45);

  return { materials, textures, bake: BAKE };
}
