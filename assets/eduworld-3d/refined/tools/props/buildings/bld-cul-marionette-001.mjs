// 인형극 & 마리오네트 시어터: retain the original cream two-storey gable,
// blue ticket booth, yellow canopy, and wooden marionette above the roof.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  rose: mix(P.blush, P.clay, 0.42),
  blue: mix(P.sky, P.navy, 0.35),
  timber: mix(WOODS.walnut.base, P.charcoal, 0.16),
  leaf: mix(P.sage, P.teal, 0.24),
};
const M = {
  wall: 0, roof: 1, stone: 2, wood: 3, glass: 4, print: 5,
  ivory: 6, cream: 7, rose: 8, blue: 9, navy: 10, butter: 11,
  timber: 12, brass: 13, steel: 14, teal: 15, sage: 16,
  clay: 17, dark: 18, peach: 19, leaf: 20, soil: 21,
};
const CELLS = {
  sign: [0, 0, 512, 90],
  stage: [0, 96, 160, 106],
  workshop: [168, 96, 160, 106],
  ticket: [336, 96, 176, 106],
  ticketName: [422, 156, 84, 30],
  number: [0, 208, 80, 48],
  open: [88, 208, 104, 48],
  show: [200, 208, 152, 48],
  backstage: [360, 208, 152, 48],
};

function theaterAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const rose = ink(C.rose), wood = ink(WOODS.oak.base), dark = ink(C.timber);
  const text = (x, y, size, value, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  const puppet = (x, y, shirt, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-22 -29H22M-18 -29V-1M18 -29V-1M0 -29V-12" fill="none" stroke="${c.brass}" stroke-width="1.6"/>
    <path d="M-8 23L-10 40M8 23L12 40M-9 3L-21 13M9 3L22 -1" stroke="${wood}" stroke-width="6" stroke-linecap="round"/>
    <path d="M-11 0H11L10 21H-10Z" fill="${shirt}"/><path d="M-10 20H10V27H-10Z" fill="${c.navy}"/>
    <circle cy="-10" r="10" fill="${c.peach}"/><path d="M-12 -17L0 -29L13 -17Z" fill="${c.butter}"/>
    <circle cx="-3.7" cy="-10" r="1.2" fill="${dark}"/><circle cx="3.7" cy="-10" r="1.2" fill="${dark}"/>
    <path d="M-3 -5Q0 -2 4 -5" fill="none" stroke="${dark}" stroke-width="1.4"/>
    <path d="M-14 40H-5M8 40H17" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
    <circle cy="6" r="1.5" fill="${c.butter}"/><circle cy="13" r="1.5" fill="${c.butter}"/>
  </g>`;
  const reflection = `<path d="M0 0H49L0 100ZM117 0H128L47 106H35Z" fill="${c.white}" opacity=".13"/>`;
  const stage = `<rect width="160" height="106" fill="${c.sky}"/>
    <rect x="7" y="6" width="146" height="94" rx="3" fill="${c.navy}"/>
    <circle cx="112" cy="29" r="10" fill="${c.butter}"/>
    <path d="M16 78Q42 44 80 72T145 69V94H16Z" fill="${c.sage}"/>
    ${puppet(77, 52, rose, .70)}
    <path d="M8 7H48Q49 42 24 61L31 93H8ZM152 7H113Q113 42 137 61L129 93H152Z" fill="${rose}"/>
    <path d="M15 9V51M25 9V44M137 9V47M147 9V53" stroke="${c.blush}" stroke-width="3" opacity=".75"/>
    <path d="M18 61L31 64M129 64L142 61" stroke="${c.brass}" stroke-width="4"/>
    <rect x="7" y="93" width="146" height="8" fill="${wood}"/>${reflection}`;
  const workshop = `<rect width="160" height="106" fill="${c.sky}"/>
    <rect x="6" y="6" width="148" height="94" fill="${c.cream}"/>
    <path d="M15 16H145M15 72H145" stroke="${wood}" stroke-width="5"/>
    ${puppet(42, 47, c.teal, .48)}${puppet(108, 47, rose, .48)}
    <rect x="14" y="78" width="132" height="7" fill="${wood}"/>
    <path d="M23 85V102M137 85V102" stroke="${dark}" stroke-width="6"/>
    <rect x="64" y="68" width="21" height="10" rx="2" fill="${c.lilac}"/>
    <circle cx="95" cy="73" r="5" fill="${c.brass}"/>
    <path d="M121 68L133 56M124 56L135 68" stroke="${c.steel}" stroke-width="3"/>
    <path d="M65 90H92V101H65Z" fill="${c.sky}"/>${reflection}`;
  const ticket = `<rect width="176" height="106" fill="${c.sky}"/>
    <rect x="5" y="5" width="166" height="96" fill="${c.cream}"/>
    <rect x="15" y="12" width="146" height="21" rx="3" fill="${c.navy}"/>
    ${text(88, 28, 15, '마리오네트 공연', c.ivory)}
    <rect x="16" y="42" width="60" height="45" rx="2" fill="${c.blush}"/>
    ${puppet(46, 66, c.teal, .41)}
    ${text(120, 58, 13, '오늘 14:00')}${text(121, 79, 16, '매표소')}
    <rect x="7" y="91" width="162" height="10" fill="${wood}"/>${reflection}`;
  const label = (x, w, value, paper, color, size = 22) => `<g transform="translate(${x} 208)">
    <rect x="2" y="2" width="${w - 4}" height="44" rx="5" fill="${paper}" stroke="${color}" stroke-width="2"/>
    ${text(w / 2, 32, size, value, color)}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="3" y="3" width="506" height="84" rx="9" fill="${c.navy}" stroke="${c.brass}" stroke-width="4"/>
    <rect x="11" y="10" width="490" height="69" rx="6" fill="none" stroke="${c.cream}" stroke-width="1.5"/>
    ${text(256, 43, 36, '인형극 &amp; 마리오네트', c.ivory, 'font-weight="bold"')}
    ${text(256, 71, 23, '시어터  ·  우리 동네 작은 극장', c.butter)}
    <g transform="translate(0 96)">${stage}</g>
    <g transform="translate(168 96)">${workshop}</g>
    <g transform="translate(336 96)">${ticket}</g>
    ${label(0, 80, '12-3', c.navy, c.ivory, 23)}
    ${label(88, 104, '공연중', c.butter, c.navy, 24)}
    ${label(200, 152, '오늘 14:00', c.cream, c.navy, 22)}
    ${label(360, 152, '무대 뒤 출입구', c.cream, dark, 17)}
  </svg>`, 512, 256);
}

const soft = (m, x, y, z, w, h, d, r = .025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .8 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 10, uv: .7 });

function print(cell, x, y, z, w, h, facing = '+z') {
  const [u, v, sw, sh] = CELLS[cell], p = decal(M.print, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * sh) / 256 : (u + n * sw) / 512);
  return p;
}

function orient(start, x, y, z, facing) {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function windowAt(x, y, z, w, h, facing = '+z', scene = null, split = true, frame = M.timber) {
  const start = allParts().length;
  box(frame, 0, 0, .025, w + .13, h + .12, .10);
  decal(M.glass, 0, 0, .079, w, h, '+z');
  if (scene) print(scene, 0, 0, .081, w - .025, h - .025);
  for (const s of [-1, 1]) {
    box(M.ivory, s * w / 2, 0, .096, .042, h + .035, .035);
    box(M.ivory, 0, s * h / 2, .096, w + .045, .042, .035);
  }
  if (split) {
    box(M.timber, 0, 0, .109, .027, h, .025);
    box(M.ivory, 0, h * .13, .109, w, .026, .025);
  }
  box(M.stone, 0, -h / 2 - .065, .08, w + .22, .09, .23, { uv: .8 });
  orient(start, x, y, z, facing);
}

function beam(m, from, to, width, depth = width) {
  const [dx, dy, dz] = to.map((n, i) => n - from[i]), len = Math.hypot(dx, dy, dz);
  const p = box(m, 0, 0, 0, width, len, depth);
  transform(p, {
    rotX: Math.asin(dz / len) * 180 / Math.PI,
    rotZ: Math.atan2(-dx, dy) * 180 / Math.PI,
    move: from.map((n, i) => (n + to[i]) / 2),
  });
  return p;
}

function cone(m, x, bottom, z, r, h) {
  const p = cyl(m, x, bottom + h / 2, z, r, h, 'y', 10);
  const slope = r / h, norm = Math.hypot(1, slope);
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / h;
    p.positions[i] = x + (p.positions[i] - x) * (1 - t);
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * (1 - t);
    if (Math.abs(p.normals[i + 1]) < .5) {
      p.normals[i] /= norm; p.normals[i + 1] = slope / norm; p.normals[i + 2] /= norm;
    }
  }
  transform(p, {});
}

function rooftopPuppet() {
  const x = -.70, z = -.15;
  // Same pedestal, oak gantry, cross-shaped control and outstretched puppet.
  box(M.wood, x, 3.765, z, 1.72, .49, 1.36, { uv: .8 });
  soft(M.butter, x, 4.045, z, 1.80, .07, 1.44, .018);
  box(M.wood, x, 4.88, -.63, .16, 1.60, .16, { uv: .6 });
  box(M.wood, x, 5.73, z, 1.56, .14, .24, { uv: .6 });
  box(M.wood, x, 5.84, -.22, .28, .08, 1.10, { uv: .6 });
  for (const s of [-1, 1]) beam(M.timber, [x, 5.34, -.61], [x + s * .46, 5.68, -.15], .045);
  for (const s of [-1, 1]) {
    soft(M.timber, x + s * .145, 4.145, z + .055, .19, .13, .29, .035);
    box(M.wood, x + s * .145, 4.34, z, .115, .27, .13, { uv: .4 });
    cyl(M.brass, x + s * .145, 4.43, z + .078, .048, .022, 'z');
  }
  soft(M.navy, x, 4.535, z, .47, .19, .25, .025);
  soft(M.rose, x, 4.82, z, .50, .39, .30, .035);
  box(M.ivory, x, 5.007, z + .025, .25, .065, .27);
  for (const s of [-1, 1]) {
    beam(M.rose, [x + s * .23, 4.93, z], [x + s * .39, 4.84, z], .15, .19);
    beam(M.wood, [x + s * .39, 4.84, z], [x + s * .56, 4.86, z], .095, .11);
    cyl(M.brass, x + s * .39, 4.84, z + .067, .052, .027, 'z');
    soft(M.wood, x + s * .59, 4.86, z, .13, .13, .14, .035);
    beam(M.cream, [x + s * .59, 4.92, z], [x + s * .59, 5.66, z], .019);
  }
  cyl(M.wood, x, 5.145, z, .185, .27, 'y', 12);
  box(M.wood, x, 5.16, z + .23, .065, .065, .17);
  for (const s of [-1, 1]) {
    cyl(M.dark, x + s * .067, 5.19, z + .176, .016, .012, 'z');
    cyl(M.rose, x + s * .105, 5.115, z + .155, .025, .012, 'z');
  }
  box(M.timber, x, 5.075, z + .18, .09, .018, .014);
  cyl(M.brass, x, 5.295, z, .23, .045, 'y', 12);
  cone(M.butter, x, 5.3175, z, .205, .23);
  beam(M.cream, [x, 5.55, z], [x, 5.66, z], .02);
  for (const y of [4.76, 4.88]) cyl(M.butter, x, y, z + .16, .022, .014, 'z');
}

function stripedCanopy(x, y, z, w, d) {
  for (let i = 0; i < 7; i++) {
    const sx = x - w / 2 + (i + .5) * w / 7, m = i % 2 ? M.ivory : M.butter;
    const p = box(m, sx, y, z, w / 7 + .001, .05, d);
    transform(p, { rotX: 8, about: [sx, y, z] });
    box(m, sx, y - d * .069 - .055, z + d / 2 - .008, w / 7 + .001, .12, .035);
  }
  for (const s of [-1, 1]) beam(M.brass, [x + s * (w / 2 - .10), y - .23, z - d * .35],
    [x + s * (w / 2 - .10), y - .05, z + d * .25], .027);
}

function plant(x, z) {
  cyl(M.clay, x, .445, z, .17, .25, 'y', 8);
  cyl(M.cream, x, .58, z, .185, .045, 'y', 8);
  cyl(M.soil, x, .605, z, .145, .012, 'y', 8);
  for (const [dx, dz, h] of [[-.08, .02, .30], [.075, .035, .39], [.01, -.07, .34]]) {
    const leaf = cyl(M.leaf, x + dx, .60 + h / 2, z + dz, .105, h, 'y', 6);
    for (let i = 0; i < leaf.positions.length; i += 3) {
      if (leaf.positions[i + 1] > .61 + h / 2) {
        leaf.positions[i] = x + dx + (leaf.positions[i] - x - dx) * .35;
        leaf.positions[i + 2] = z + dz + (leaf.positions[i + 2] - z - dz) * .35;
      }
    }
    transform(leaf, {});
  }
}

export default async function make(row) {
  // Original 5.10 x 4.70 paving defines the exact, centred catalog envelope.
  box(M.stone, 0, .10, 0, row.w, .20, row.d, { uv: 1.0, res: 1.15 });
  box(M.stone, 0, .26, 0, 4.84, .12, 4.44, { uv: 1.0 });
  box(M.wall, -.70, 1.68, -.13, 3.08, 2.72, 3.30, { uv: 1.25, res: .90 });
  box(M.wood, -.70, .59, -.13, 3.16, .54, 3.38, { uv: .8 });
  box(M.timber, -.70, 2.15, -.13, 3.16, .105, 3.38);
  box(M.ivory, -.70, 2.218, -.13, 3.14, .03, 3.36);
  box(M.butter, -.70, 3.005, -.13, 3.20, .10, 3.42);
  for (const x of [-2.205, .805]) for (const z of [-1.745, 1.485]) {
    box(M.wood, x, 1.71, z, .075, 2.70, .075, { uv: .7 });
  }
  prism(M.roof, M.wall, -.70, 3.04, -.13, 3.44, 3.66, .90,
    { ridge: 'z', slab: .08, res: .9, uv: .82 });
  cyl(M.navy, -.70, 3.975, -.13, .042, 3.69, 'z');
  for (const z of [-1.97, 1.71]) for (const s of [-1, 1]) {
    beam(M.timber, [-.70, 3.95, z], [-.70 + s * 1.72, 3.04, z], .06, .055);
  }

  // Retain the three upper windows and theatre-room display below.
  for (const x of [-1.70, -.67, .35]) windowAt(x, 2.66, 1.52, .54, .44, '+z', null, true, M.rose);
  windowAt(-1.64, 1.39, 1.52, .86, 1.02, '+z', 'stage', false);
  windowAt(-2.24, 1.40, -.95, .76, .79, '-x', 'workshop', false);
  windowAt(-2.24, 1.40, .36, .76, .79, '-x');
  windowAt(-1.64, 1.39, -1.78, .66, .78, '-z', 'workshop', false);
  windowAt(-.10, 1.39, -1.78, .66, .78, '-z');
  windowAt(.84, 2.60, -.73, .74, .56, '+x');

  soft(M.wood, -.70, 3.17, 1.76, 3.06, .48, .11, .024);
  print('sign', -.70, 3.17, 1.819, 2.96, .43);

  // A small glazed porch connects the house to the +z catalog entrance.
  const ex = row.entrance?.x ?? 0, front = row.entrance?.z ?? row.d / 2;
  box(M.stone, ex, .275, 2.14, 1.24, .15, .42);
  box(M.stone, ex, .355, 2.105, 1.12, .09, .42);
  for (const s of [-1, 1]) {
    box(M.blue, ex + s * .51, 1.30, 1.93, .075, 1.96, .80);
    decal(M.glass, ex + s * .552, 1.35, 1.91, .66, 1.67, s > 0 ? '+x' : '-x');
    for (const z of [1.56, 1.91, 2.28]) box(M.ivory, ex + s * .557, 1.35, z, .025, 1.78, .035);
    for (const y of [.47, 2.23]) box(M.wood, ex + s * .56, y, 1.93, .04, .045, .78);
    soft(M.rose, ex + s * .555, 1.33, 2.265, .14, 2.02, .15, .021);
  }
  box(M.timber, ex, 1.32, front - .065, 1.00, 1.98, .09);
  box(M.teal, ex, 1.32, front - .014, .88, 1.90, .012);
  decal(M.glass, ex, 1.45, front - .006, .74, 1.42, '+z');
  for (const x of [-.395, 0, .395]) box(M.ivory, ex + x, 1.37, front - .006, .03, 1.76, .012);
  for (const y of [.49, 2.245]) box(M.ivory, ex, y, front - .006, .84, .035, .012);
  box(M.blue, ex, .60, front - .005, .80, .19, .010);
  box(M.brass, ex, 1.14, front - .0175, .59, .035, .035);
  for (const x of [-.25, .25]) box(M.brass, ex + x, 1.14, front - .028, .025, .07, .055);
  print('open', ex, 1.87, front - .001, .43, .20);
  stripedCanopy(ex, 2.37, 1.95, 1.43, .76);
  box(M.timber, -.91, 2.02, 1.59, .18, .27, .10);
  box(M.butter, -.91, 2.02, 1.655, .11, .18, .035);
  box(M.brass, -.91, 2.175, 1.62, .24, .045, .20);
  box(M.navy, -.92, 1.75, 1.595, .31, .21, .08);
  print('number', -.92, 1.75, 1.64, .29, .174);

  // The source's separate blue-and-red gabled street booth is now a ticket office.
  box(M.blue, 1.64, .89, .20, 1.04, 1.14, 1.30);
  box(M.wall, 1.64, 1.92, .20, 1.04, .92, 1.30, { uv: .8 });
  box(M.wood, 1.64, 1.445, .20, 1.10, .10, 1.36, { uv: .7 });
  for (const x of [1.15, 2.13]) box(M.wood, x, 1.92, .86, .075, .91, .075);
  prism(M.rose, M.wall, 1.64, 2.38, .20, 1.24, 1.50, .48,
    { ridge: 'z', slab: .075, res: 10, uv: .75 });
  cyl(M.rose, 1.64, 2.899, .20, .028, 1.54, 'z');
  for (const s of [-1, 1]) {
    box(M.rose, 1.64 + s * .62, 2.365, .20, .07, .08, 1.56);
    for (const z of [-.57, .97]) {
      beam(M.brass, [1.64, 2.88, z], [1.64 + s * .62, 2.40, z], .038);
    }
    for (const z of [-.33, .17, .67]) {
      beam(M.rose, [1.64, 2.899, z], [1.64 + s * .62, 2.415, z], .016);
    }
  }
  windowAt(1.64, 1.93, .85, .76, .64, '+z', 'ticket', false);
  stripedCanopy(1.64, 2.35, 1.005, 1.06, .34);
  box(M.wood, 1.64, 1.54, 1.02, .98, .085, .31, { uv: .65 });
  box(M.stone, 1.64, .465, 1.45, .92, .29, .34);
  box(M.brass, 1.64, 1.13, .876, .81, .285, .035);
  print('ticketName', 1.64, 1.13, .898, .755, .245);

  // A grounded A-frame carries a puppet illustration and the next show time.
  // Leave the door and the ticket-office approach clear on either side.
  const ax = .96, az = 1.90;
  box(M.wood, ax, .86, az, .47, .76, .065, { uv: .55 });
  print('stage', ax, .91, az + .036, .405, .44);
  print('show', ax, .58, az + .037, .405, .128);
  box(M.brass, ax, 1.255, az, .51, .035, .095);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(M.timber, [ax + sx * .18, .32, az + sz * .16],
      [ax + sx * .18, 1.23, az], .034);
  }

  rooftopPuppet();

  // Connected gutters, clipped downpipes, and a roof vent behind the puppet.
  for (const x of [-2.40, 1.00]) box(M.navy, x, 3.025, -.13, .095, .10, 3.70);
  for (const [x, z] of [[-2.32, 1.37], [.91, -1.68]]) {
    cyl(M.teal, x, 1.69, z, .034, 2.64);
    box(M.teal, x, 2.99, z, .15, .07, .08);
    for (const y of [.53, 1.62, 2.75]) box(M.brass, x, y, z, .11, .035, .10);
    box(M.teal, x, .36, z + .06, .07, .07, .18);
    box(M.dark, x, .325, z + .09, .19, .012, .22);
  }
  cyl(M.steel, .25, 3.65, -1.22, .085, .50);
  cyl(M.dark, .25, 3.90, -1.22, .12, .04);
  cyl(M.steel, .25, 3.95, -1.22, .15, .055);
  // Round louvred attic vent is seated on the rear gable, with a wood rim.
  cyl(M.timber, -.70, 3.45, -1.977, .19, .025, 'z', 10);
  cyl(M.navy, -.70, 3.45, -1.995, .153, .018, 'z', 10);
  for (const y of [3.38, 3.45, 3.52]) box(M.ivory, -.70, y, -2.012, .25, .022, .016);

  // Rear stage access, condenser on visible brackets, and louvred fan guard.
  box(M.timber, -.83, 1.31, -1.83, .80, 1.98, .10);
  box(M.teal, -.83, 1.31, -1.89, .68, 1.86, .025);
  decal(M.glass, -.83, 1.59, -1.905, .46, .65, '-z');
  box(M.brass, -1.065, 1.17, -1.925, .03, .24, .035);
  box(M.stone, -.83, .365, -1.99, .93, .09, .32);
  print('backstage', -.83, 2.43, -1.835, .91, .28, '-z');
  for (const x of [-1.99, -1.35]) {
    box(M.steel, x, 2.18, -1.85, .055, .28, .08);
    box(M.steel, x, 2.065, -1.99, .055, .05, .36);
  }
  soft(M.ivory, -1.67, 2.37, -1.98, .88, .54, .34, .03);
  cyl(M.navy, -1.83, 2.37, -2.159, .173, .022, 'z', 12);
  cyl(M.steel, -1.83, 2.37, -2.177, .128, .014, 'z', 12);
  for (const y of [2.25, 2.31, 2.37, 2.43, 2.49]) {
    box(M.ivory, -1.83, y, -2.190, .26, .014, .014);
    box(M.steel, -1.40, y, -2.159, .17, .018, .018);
  }
  box(M.cream, -1.18, 1.62, -1.825, .06, 1.55, .06);

  // A proper slatted waiting bench and two planters remain within the paving.
  for (const x of [-2.13, -1.15]) for (const z of [1.89, 2.17]) box(M.timber, x, .49, z, .055, .34, .055);
  for (const z of [1.87, 2.01, 2.15]) box(M.wood, -1.64, .69, z, 1.25, .07, .115, { uv: .65 });
  for (const x of [-2.13, -1.15]) box(M.timber, x, .89, 1.85, .055, .45, .055);
  for (const y of [.88, 1.055]) box(M.wood, -1.64, y, 1.85, 1.25, .12, .045, { uv: .65 });
  plant(2.15, 1.98);
  for (const [dx, y] of [[-.075, 1.055], [.075, 1.10]]) {
    beam(M.leaf, [2.15 + dx, .87, 2.01], [2.15 + dx, y, 2.025], .014);
    cyl(M.rose, 2.15 + dx, y, 2.03, .049, .023, 'z', 8);
    cyl(M.butter, 2.15 + dx, y, 2.047, .019, .014, 'z', 6);
  }
  plant(-2.10, -2.04);
  soft(M.teal, 1.86, .625, -1.64, .37, .61, .38, .025);
  soft(M.navy, 1.86, .962, -1.64, .41, .065, .42, .019);
  box(M.dark, 1.86, .81, -1.442, .21, .055, .018);
  box(M.cream, 1.86, .59, -1.441, .20, .18, .018);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Marionette theatre exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 },
      { name: 'Muted navy slate roof', texture: 1 },
      { name: 'Warm concrete paving and sills', texture: 2 },
      { name: 'Oak timber and puppet joinery', texture: 3 },
      { name: 'Opaque reflected glass and curtains', texture: 4 },
      { name: 'Korean theatre sign and puppet rooms', texture: 5 },
      ...[
        ['Ivory window frames', P.ivory], ['Cream puppet strings', P.cream],
        ['Dusty rose theatre paint', C.rose], ['Soft blue ticket booth', C.blue],
        ['Navy painted metal', P.navy], ['Butter yellow canopy and hat', P.butter],
        ['Walnut joinery', C.timber], ['Matte brass fittings', P.brass],
        ['Matte steel', P.steel], ['Teal doors and downpipes', P.teal],
        ['Sage', P.sage], ['Terracotta pots', P.clay], ['Charcoal', P.charcoal],
        ['Peach', P.peach], ['Sage leaves', C.leaf], ['Potting soil', WOODS.walnut.base.map(v => v * .54)],
      ].map(([name, c]) => ({ name, color: linear(c) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 91321 }),
      await roofTexture(P.navy, { size: 128, rows: 7, seed: 10321 }),
      await concreteTexture(mix(P.sand, P.ivory, .40), { size: 128, joint: .5, seed: 12321 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 7321 }),
      await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory, seed: 11321 }),
      await theaterAtlas(),
    ],
    bake: { rays: 48, far: 1.2, strength: .32 },
  };
}
