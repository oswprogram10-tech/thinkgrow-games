// Preserve the two-storey cream shop, L canopy, three upper windows, and offset gabled roof room.
// The catalog entrance is further forward than the old door: a small glazed vestibule meets it exactly.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const color = (c) => [...c.map((v) => v / 255), 1];

function shopArtwork() {
  const burger = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-21 0Q-20-20 0-20Q20-20 21 0Z" fill="${C.butter}"/><path d="M-22 5Q-14 0-7 5T8 5T22 5" fill="none" stroke="${C.sage}" stroke-width="6"/><rect x="-22" y="8" width="44" height="7" rx="3" fill="${hex(WOODS.walnut.base)}"/><path d="M-21 17H21Q21 28 0 28Q-21 28-21 17" fill="${C.brass}"/><path d="M-10-11l3-2M3-14l3 1M10-7l3-2" stroke="${C.ivory}" stroke-width="2"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="${C.cream}"/>
    <rect x="1" y="1" width="254" height="62" rx="6" fill="${C.teal}"/>
    <rect x="5" y="5" width="246" height="54" rx="4" fill="${C.ivory}"/>
    ${burger(30, 26, .69)}
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="156" y="33" font-size="27" font-weight="bold" fill="${C.charcoal}">동네 햄버거</text>
      <text x="156" y="50" font-size="10" fill="${C.teal}">매일 굽는 따뜻한 한 끼</text>
    </g>
    <rect x="1" y="65" width="94" height="126" rx="4" fill="${C.teal}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
      <text x="48" y="84" font-size="15">오늘의 메뉴</text>
      ${burger(48, 108, .7)}
      <text x="48" y="144" font-size="12">수제 햄버거</text>
      <text x="48" y="161" font-size="12">감자튀김 · 음료</text>
      <text x="48" y="181" font-size="15">세트 7,500</text>
    </g>
    <rect x="97" y="65" width="158" height="118" fill="${C.sky}"/>
    <rect x="101" y="70" width="150" height="109" fill="${C.cream}"/>
    <rect x="102" y="72" width="148" height="14" fill="${C.sand}"/>
    <rect x="105" y="90" width="35" height="34" rx="2" fill="${C.teal}"/>
    <rect x="110" y="94" width="25" height="24" fill="${C.ivory}"/>
    <path d="M115 101h15m-15 5h15m-15 5h9" stroke="${C.clay}" stroke-width="2"/>
    <path d="M164 73v22m54-22v22" stroke="${C.charcoal}" stroke-width="2"/>
    <path d="M151 100q13-18 26 0zm54 0q13-18 26 0z" fill="${C.butter}"/>
    <rect x="113" y="135" width="139" height="12" rx="3" fill="${hex(WOODS.oak.base)}"/>
    <rect x="111" y="148" width="141" height="29" fill="${C.peach}"/>
    <path d="M121 151v24m22-24v24m22-24v24m22-24v24m22-24v24m22-24v24" stroke="${C.clay}" stroke-width="2"/>
    ${burger(162, 121, .5)}${burger(210, 121, .5)}
    <path d="M184 120h9l-1 14h-7zm49 0h9l-1 14h-7z" fill="${C.ivory}"/>
    <path d="M189 120v-6l4-3m44 9v-6l4-3" fill="none" stroke="${C.clay}" stroke-width="2"/>
    <path d="M106 74h20l-24 58v-35zm61 0h9l-44 105h-10z" fill="${C.sky}" opacity=".24"/>
    <path d="M100 67v114m153-114v114" stroke="${C.sky}" stroke-width="4"/>
    <rect x="1" y="193" width="94" height="30" rx="3" fill="${C.clay}"/>
    <rect x="97" y="193" width="62" height="30" rx="3" fill="${C.navy}"/>
    <rect x="161" y="193" width="94" height="30" rx="3" fill="${C.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="48" y="214" font-size="21" fill="${C.ivory}">영업중</text>
      <text x="128" y="215" font-size="21" fill="${C.ivory}">12-3</text>
      <text x="208" y="214" font-size="17" fill="${C.teal}">주방 출입문</text>
      <text x="64" y="245" font-size="14" fill="${C.charcoal}">11:00–21:00</text>
      <text x="192" y="245" font-size="17" fill="${C.teal}">2층 좌석</text>
    </g>
  </svg>`;
}

export default async function make(row) {
  const M = { wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, art: 5, ivory: 6, teal: 7, clay: 8, dark: 9, steel: 10, brass: 11, sage: 12, butter: 13, sand: 14, leaf: 15 };
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 106 }),
    await brickTexture(P.clay, { size: 256, rows: 10, mortar: P.sand }),
    await roofTexture(P.navy, { size: 256, rows: 8 }),
    await glassTexture({ size: 128, tint: P.sky }),
    await woodTexture('oak', { size: 128, marks: false }),
    await drawing(shopArtwork(), 256, 256),
  ];
  const materials = [
    { name: 'Warm cream plaster', texture: 0 }, { name: 'Clay brick and sand mortar', texture: 1 },
    { name: 'Slate blue roof tiles', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Oak street furniture', texture: 4 }, { name: 'Korean shop and interior artwork', texture: 5 },
    ...['ivory', 'teal', 'clay', 'charcoal', 'steel', 'brass', 'sage', 'butter', 'sand'].map((name) => ({ name, color: color(P[name]) })),
    { name: 'Shaded leaves', color: color(P.sage.map((v) => Math.round(v * .77))) },
  ];
  const b = (m, x, y, z, w, h, d, opts) => box(M[m], x, y, z, w, h, d, opts);
  const soft = (m, x, y, z, w, h, d, r = .025) => roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 20 });
  const cy = (m, x, y, z, r, h, opts = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 20, ...opts });
  const art = (rect, x, y, z, w, h, facing = '+z') => {
    const p = decal(M.art, x, y, z, w, h, facing);
    p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[i % 2 + 2]) / 256);
    return p;
  };
  const tile = { sign: [1, 1, 254, 62], burger: [11, 9, 39, 43], menu: [1, 65, 94, 126], room: [98, 66, 156, 116], open: [1, 193, 94, 30], number: [97, 193, 62, 30], kitchen: [161, 193, 94, 30], hours: [1, 225, 126, 30], upstairs: [129, 225, 126, 30] };
  const X = row.entrance?.x ?? -.1375, Z = -.5375, front = 1.0156, back = -2.0906;

  // Original offset body and roof parapet: the canopy, rather than a larger box, supplies the east/front extent.
  b('sand', X, .09, Z, 6.2204, .18, 3.2562);
  b('wall', X, 2.155, Z, 6.0704, 3.95, 3.1062, { uv: 1.8, res: .9 });
  b('brick', X, .365, Z, 6.09, .37, 3.1262, { uv: 1.5 });
  b('ivory', X, .57, Z, 6.14, .065, 3.16);
  b('ivory', X, 2.53, Z, 6.13, .09, 3.16);
  for (const x of [-3.12, 2.85]) b('ivory', x, 2.15, front + .018, .12, 3.94, .065);
  b('roof', X, 4.195, Z, 6.4704, .13, 3.5062, { uv: 2.6 });
  for (const x of [-3.3727, 3.0977]) {
    b('wall', x, 4.27, Z, .1, .28, 3.5062);
    b('ivory', x, 4.416, Z, .1, .055, 3.5062);
  }
  for (const z of [-2.2906, 1.2156]) {
    b('wall', X, 4.27, z, 6.4704, .28, .1);
    b('ivory', X, 4.416, z, 6.4704, .055, .1);
  }

  // A thin warm canopy still wraps the same front and east sides, carried by the original two posts.
  b('clay', X, 2.34, 1.6656, 6.5204, .13, 1.35);
  b('clay', 3.0977, 2.34, Z, .65, .13, 3.3562);
  for (let i = 0; i < 13; i++) b('ivory', -3.13 + i * .5, 2.407, 1.6656, .2, .006, 1.33);
  for (let i = 0; i < 7; i++) b('ivory', 3.0977, 2.407, -2.02 + i * .48, .63, .006, .19);
  b('clay', X, 2.225, 2.30, 6.5204, .14, .075);
  b('ivory', X, 2.16, 2.30, 6.52, .025, .08);
  for (const x of [-3.2977, 3.0227]) {
    b('wood', x, 1.105, 2.2406, .105, 2.21, .105);
    b('sand', x, .08, 2.2406, .18, .16, .18);
    b('wood', x, 2.17, 1.7, .09, .09, 1.04);
  }

  // Original front glazing rhythm. Large lower panes depict a lit counter and food behind opaque glass.
  function frontWindow(x, y, w, h, scene = false, z = front + .085) {
    b('teal', x, y, z, w + .14, h + .14, .075);
    decal(M.glass, x, y, z + .041, w, h, '+z');
    if (scene) art(tile.room, x, y, z + .043, w - .015, h - .015);
    for (const side of [-1, 1]) b('ivory', x + side * (w / 2 + .025), y, z + .064, .055, h + .11, .065);
    for (const side of [-1, 1]) b('ivory', x, y + side * (h / 2 + .025), z + .064, w + .14, .055, .065);
    b('ivory', x, y, z + .074, .04, h, .055);
    if (!scene) b('ivory', x, y - h * .13, z + .074, w, .033, .055);
    b('sand', x, y - h / 2 - .09, z + .09, w + .28, .09, .23);
    b('ivory', x, y + h / 2 + .11, z + .035, w + .22, .055, .12);
  }
  for (const x of [-2.0193, 1.6836]) frontWindow(x, 1.29, 1.5, 1.26, true);
  for (const x of [-2.0193, X, 1.6836]) frontWindow(x, 3.555, 1.2141, .62);

  // Entrance vestibule and two shallow steps: glass panel plane at the catalog x,z coordinates.
  const doorZ = row.entrance?.z ?? 1.9156;
  b('wall', X, 1.15, 1.4356, 1.04, 1.94, .84);
  for (const x of [X - .53, X + .53]) {
    b('teal', x, 1.19, 1.48, .045, 1.88, .78);
    decal(M.glass, x + Math.sign(x - X) * .025, 1.24, 1.49, .65, 1.53, x < X ? '-x' : '+x');
  }
  b('teal', X, 1.155, doorZ - .035, .91, 2.01, .07);
  decal(M.glass, X, 1.34, doorZ + .002, .7, 1.45, '+z');
  for (const side of [-1, 1]) b('ivory', X + side * .49, 1.15, doorZ - .02, .075, 2.1, .11);
  b('ivory', X, 2.17, doorZ - .02, 1.055, .085, .11);
  b('teal', X, .37, doorZ + .009, .83, .3, .04);
  b('brass', X + .29, 1.05, doorZ + .06, .038, .35, .045);
  b('brass', X, 1.04, doorZ + .035, .67, .035, .025);
  art(tile.open, X - .035, 1.53, doorZ + .007, .52, .17);
  art(tile.hours, X, .74, doorZ + .007, .57, .14);
  b('sand', X, .055, 2.11, 1.23, .11, .43);
  b('ivory', X, .135, 1.98, 1.06, .05, .25);
  soft('dark', X, .121, 2.08, .75, .015, .21, .012);
  b('teal', X - .7, 1.88, front + .06, .29, .19, .045);
  art(tile.number, X - .7, 1.88, front + .086, .27, .14);
  for (const x of [X - .61, X + .61]) {
    b('dark', x, 2.06, 1.49, .055, .09, .28);
    soft('butter', x, 2.025, 1.64, .15, .085, .15, .02);
  }

  // Main name board sits in the old sign position, clear of the upper windows and canopy.
  soft('teal', X, 2.85, 1.14, 3.38, .58, .16, .045);
  art(tile.sign, X, 2.85, 1.224, 3.29, .5);
  for (const x of [X - 1.19, X + 1.19]) {
    b('dark', x, 3.11, 1.14, .035, .08, .16);
    soft('butter', x, 3.105, 1.25, .14, .05, .12, .015);
  }

  // The two original side windows remain beneath the east canopy.
  function sideWindow(z) {
    b('teal', 2.9477, 1.24, z, .075, 1.07, .85);
    decal(M.glass, 2.989, 1.24, z, .72, .94, '+x');
    art(tile.room, 2.991, 1.24, z, .7, .92, '+x');
    for (const t of [-1, 1]) {
      b('ivory', 3.013, 1.24 + t * .5, z, .065, .055, .85);
      b('ivory', 3.013, 1.24, z + t * .385, .065, 1.06, .055);
    }
    b('ivory', 3.026, 1.24, z, .05, .94, .035);
    b('sand', 3.026, .66, z, .2, .08, .98);
  }
  for (const z of [-1.3762, .1459]) sideWindow(z);
  // A framed burger medallion identifies the shop on the formerly blank east upper wall.
  soft('teal', 3.026, 3.3, -.47, .15, .93, .93, .055);
  b('ivory', 3.106, 3.3, -.47, .025, .82, .82);
  art(tile.burger, 3.121, 3.4, -.47, .53, .57, '+x');
  art(tile.upstairs, 3.122, 3.02, -.47, .68, .16, '+x');

  // Recognisable offset rooftop room and gable, with tile texture, eave boards and ridge cap.
  b('sand', -1.6551, 4.26, -1.1587, 2.3353, .12, 1.8584);
  b('wall', -1.6551, 4.625, -1.1587, 2.1853, .65, 1.7084);
  prism(M.roof, M.wall, -1.6551, 4.9, -1.1587, 2.5853, 2.1084, .73, { ridge: 'x', slab: .08, uv: 1.5, res: 20 });
  for (const z of [-2.2129, -.1045]) b('roof', -1.6551, 4.9, z, 2.5853, .12, .09);
  cy('roof', -1.6551, row.h - .045, -1.1587, .045, 2.5853, { axis: 'x', seg: 12 });
  b('teal', -1.6551, 4.63, -.291, .69, .36, .035);
  decal(M.glass, -1.6551, 4.63, -.271, .58, .27, '+z');
  b('ivory', -1.6551, 4.63, -.245, .035, .3, .04);
  b('ivory', -1.6551, 4.45, -.27, .78, .065, .13);

  // Rear service door, shaded kitchen glazing, plumbing and a visible condenser on brackets.
  b('ivory', -1.8979, 1.15, back - .036, .89, 2.08, .075);
  b('teal', -1.8979, 1.15, back - .08, .76, 1.97, .05);
  for (let i = 0; i < 6; i++) b('sage', -1.8979, .55 + i * .068, back - .111, .53, .028, .018);
  b('brass', -2.15, 1.19, back - .13, .04, .23, .045);
  art(tile.kitchen, -1.8979, 1.61, back - .109, .65, .21, '-z');
  b('sand', -1.8979, .065, -2.2056, 1.02, .13, .27);
  b('roof', -1.8979, 2.27, -2.2, 1.14, .065, .23);
  b('dark', -2.5, 2.04, back - .055, .13, .22, .055);
  soft('butter', -2.5, 2.035, back - .105, .1, .14, .075, .018);
  b('dark', -2.5, 2.14, back - .115, .18, .035, .15);
  for (const x of [-.55, .85]) {
    b('teal', x, 3.45, back - .025, 1.05, .78, .045);
    decal(M.glass, x, 3.45, back - .05, .91, .64, '-z');
    b('ivory', x, 3.45, back - .07, .04, .68, .04);
    b('ivory', x, 3.04, back - .045, 1.16, .07, .14);
  }
  soft('ivory', .78, 1.63, -2.2056, 1.01, .61, .22, .04);
  cy('steel', .6, 1.64, -2.324, .222, .025, { axis: 'z', seg: 12 });
  cy('dark', .6, 1.64, -2.333, .173, .001, { axis: 'z', seg: 12 });
  for (let i = 0; i < 5; i++) b('steel', .6, 1.49 + i * .075, -2.334, .36, .016, .008);
  for (let i = 0; i < 5; i++) b('steel', 1.09, 1.46 + i * .08, -2.325, .2, .023, .015);
  for (const x of [.38, 1.14]) {
    b('dark', x, 1.28, -2.21, .055, .09, .22);
    b('steel', x, 1.21, -2.14, .055, .2, .055);
  }
  b('ivory', 1.44, 1.65, back - .07, .055, .83, .055);
  b('ivory', 1.34, 2.05, back - .07, .24, .055, .055);
  for (const x of [-3.04, 2.73]) {
    cy('clay', x, 2.13, back - .1, .045, 4.03);
    for (const y of [.6, 2.5, 3.8]) b('steel', x, y, back - .11, .13, .045, .045);
  }

  // Modest service-wall additions make the back-left street view feel as finished as the shopfront.
  const leftX = -3.1727, leftWindowZ = -.45;
  b('teal', leftX - .035, 3.48, leftWindowZ, .075, .84, 1.26);
  decal(M.glass, leftX - .075, 3.48, leftWindowZ, 1.12, .7, '-x');
  for (const side of [-1, 1]) {
    b('ivory', leftX - .1, 3.48, leftWindowZ + side * .595, .055, .84, .055);
    b('ivory', leftX - .1, 3.48 + side * .385, leftWindowZ, .055, .055, 1.26);
  }
  b('ivory', leftX - .112, 3.48, leftWindowZ, .045, .71, .035);
  b('sand', leftX - .075, 3.02, leftWindowZ, .21, .08, 1.38);
  b('ivory', leftX - .05, 1.91, -.92, .075, .52, .83);
  b('dark', leftX - .092, 1.91, -.92, .018, .4, .69);
  for (let i = 0; i < 6; i++) b('steel', leftX - .111, 1.74 + i * .065, -.92, .035, .032, .71);
  soft('ivory', leftX - .09, 1.24, .36, .15, .5, .35, .025);
  cy('steel', leftX - .174, 1.32, .36, .085, .025, { axis: 'x', seg: 10 });
  cy('glass', leftX - .19, 1.32, .36, .062, .012, { axis: 'x', seg: 10 });
  b('steel', leftX - .09, .61, .36, .04, .8, .045);
  for (const y of [.45, .82]) b('dark', leftX - .09, y, .36, .055, .035, .11);

  // Rooftop tank and restaurant exhaust are mounted to the roof, below the retained gable height.
  for (const x of [1.26, 1.74]) for (const z of [-1.53, -1.05]) b('dark', x, 4.32, z, .055, .18, .055);
  cy('steel', 1.5, 4.7, -1.29, .42, .65, { seg: 12 });
  for (const y of [4.42, 4.7, 4.98]) cy('ivory', 1.5, y, -1.29, .429, .04, { seg: 12 });
  cy('steel', 1.5, 5.035, -1.29, .3, .055, { seg: 12 });
  cy('dark', 1.5, 5.08, -1.29, .065, .06);
  b('steel', 2.43, 4.58, -.19, .28, .68, .3);
  b('dark', 2.43, 4.94, -.19, .46, .045, .47);
  b('steel', 2.43, 5.005, -.19, .55, .085, .55);
  for (const x of [2.24, 2.62]) b('steel', x, 4.94, -.19, .035, .16, .33);

  // Street furniture stays inside the footprint and leaves the approach to the entrance clear.
  function plant(x, z, s = 1) {
    cy('clay', x, .18 * s, z, .18 * s, .36 * s);
    cy('sand', x, .35 * s, z, .2 * s, .07 * s);
    cy('dark', x, .39 * s, z, .165 * s, .015 * s);
    cy('wood', x, .53 * s, z, .025 * s, .3 * s, { seg: 6 });
    soft('leaf', x, .64 * s, z, .4 * s, .4 * s, .37 * s, .13 * s);
    soft('sage', x + .11 * s, .76 * s, z - .035 * s, .31 * s, .32 * s, .32 * s, .12 * s);
  }
  plant(-2.89, 1.6, .9);
  plant(2.68, 1.53, .88);
  // Preserve the old little outdoor table, upgrading the seats and giving it a tray.
  cy('wood', -2.08, .63, 1.67, .34, .075, { seg: 12 });
  cy('teal', -2.08, .31, 1.67, .045, .6);
  cy('teal', -2.08, .035, 1.67, .24, .07);
  for (const x of [-2.63, -1.53]) {
    b('teal', x, .18, 1.68, .23, .36, .23);
    soft('wood', x, .39, 1.68, .29, .065, .29, .025);
  }
  b('ivory', -2.08, .675, 1.67, .29, .018, .19);
  cy('butter', -2.1, .713, 1.65, .07, .065);
  cy('ivory', -1.98, .73, 1.7, .035, .1);
  // Menu A-frame.
  const menuX = .93, menuZ = 1.99;
  const menuLegY = (.93 * Math.cos(Math.PI / 15) + .05 * Math.sin(Math.PI / 15)) / 2;
  for (const side of [-1, 1]) {
    for (const x of [menuX - .24, menuX + .24]) transform(b('wood', x, menuLegY, menuZ + side * .105, .045, .93, .05), { rotX: side * 12, about: [x, menuLegY, menuZ + side * .105] });
  }
  b('wood', menuX, .61, menuZ + .135, .58, .76, .055);
  art(tile.menu, menuX, .61, menuZ + .166, .5, .67);
  b('brass', menuX, .94, menuZ, .58, .035, .05);
  // Compact two-place bench under the east end of the canopy.
  for (const x of [1.67, 2.28]) {
    b('teal', x, .24, 1.73, .06, .48, .36);
    b('teal', x, .6, 1.58, .045, .48, .045);
  }
  for (let i = 0; i < 3; i++) b('wood', 1.975, .49, 1.61 + i * .105, .94, .06, .085);
  for (const y of [.69, .82]) b('wood', 1.975, y, 1.56, .94, .095, .045);
  // Two rear sorting bins rest on the pavement.
  for (const [x, m] of [[1.96, 'sage'], [2.49, 'teal']]) {
    soft(m, x, .32, -2.13, .42, .6, .37, .035);
    soft('dark', x, .635, -2.13, .45, .055, .39, .015);
    b('ivory', x, .43, -2.322, .18, .1, .008);
  }
  return { materials, textures, bake: { rays: 48, far: .85, strength: .4 } };
}
