// Domestic ferry terminal B: retain the long one-storey gable, wraparound porch,
// four front windows and split boarding rail of the original expanded hall.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, paintTexture, woodTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, roof: 1, ivory: 2, canopy: 3, teal: 4, frame: 5,
  glass: 6, wood: 7, stone: 8, dark: 9, steel: 10, yellow: 11,
  clay: 12, leaf: 13, navy: 14, atlas: 15, sky: 16, peach: 17,
};
// glTF factors are linear; convert palette sRGB values so paint matches the sign textures.
const color = name => [...P[name].map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const css = name => `rgb(${P[name].join(',')})`;
const soft = { seg: 1, res: 5 };
const rects = {
  title: [0, 0, 512, 72], waiting: [0, 80, 256, 144], tickets: [256, 80, 256, 144],
  schedule: [0, 232, 192, 208], pier: [200, 232, 144, 76],
  number: [360, 232, 144, 68], entry: [200, 320, 144, 64],
  counter: [360, 312, 144, 96], service: [200, 400, 144, 64],
  bins: [360, 416, 144, 64],
};

function patch(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rects[name];
  part.uvs = part.uvs.map((value, i) => ((i % 2 ? sy : sx) + value * (i % 2 ? sh : sw)) / 512);
  return part;
}

async function signAtlas() {
  const navy = css('navy'), ivory = css('ivory'), teal = css('teal');
  const sky = css('sky'), butter = css('butter'), peach = css('peach');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="512" height="72" rx="8" fill="${teal}"/>
      <rect x="4" y="4" width="504" height="64" rx="6" fill="none" stroke="${ivory}" stroke-width="2"/>
      <path d="M24 36h51l-9 12H36z M38 23h27v13H38z M45 15h4v8" fill="${ivory}"/>
      <path d="M24 55q9-7 18 0t18 0t18 0" fill="none" stroke="${ivory}" stroke-width="3"/>
      <text x="295" y="43" fill="${ivory}" font-size="36">국내여객선 터미널</text>
      <text x="295" y="61" fill="${ivory}" font-size="11" letter-spacing="2">DOMESTIC FERRY TERMINAL</text>
      <g transform="translate(0 80)">
        <rect width="256" height="144" fill="${navy}"/>
        <rect x="9" y="10" width="238" height="83" fill="${teal}" opacity=".4"/>
        <rect y="112" width="256" height="32" fill="${css('sand')}"/>
        <rect x="20" y="80" width="91" height="31" rx="5" fill="${peach}"/>
        <rect x="140" y="80" width="91" height="31" rx="5" fill="${css('mint')}"/>
        <path d="M30 111v14m71-14v14m48-14v14m71-14v14" stroke="${ivory}" stroke-width="5"/>
        <rect x="114" y="82" width="24" height="6" fill="${ivory}"/>
        <path d="M126 88v35" stroke="${ivory}" stroke-width="4"/>
        <circle cx="128" cy="32" r="18" fill="${ivory}"/>
        <path d="M128 19v14l10 5" stroke="${navy}" stroke-width="3" fill="none"/>
        <path d="M7 8l91 136M45 8l91 136M199 8l43 68" stroke="${sky}" opacity=".22" stroke-width="10"/>
      </g>
      <g transform="translate(256 80)">
        <rect width="256" height="144" fill="${navy}"/>
        <rect x="13" y="10" width="230" height="65" fill="${teal}" opacity=".35"/>
        <rect x="53" y="16" width="150" height="27" rx="3" fill="${ivory}"/>
        <text x="128" y="36" font-size="21" fill="${navy}">매표 · 안내</text>
        <rect x="17" y="100" width="222" height="43" fill="${css('sand')}"/>
        <rect x="10" y="95" width="236" height="10" fill="${ivory}"/>
        <rect x="41" y="67" width="47" height="29" rx="3" fill="${css('charcoal')}"/>
        <rect x="46" y="72" width="37" height="18" fill="${sky}"/>
        <rect x="179" y="78" width="22" height="17" fill="${butter}"/>
        <rect x="204" y="73" width="15" height="22" fill="${peach}"/>
        <path d="M8 5l94 139M49 5l94 139M193 5l55 88" stroke="${sky}" opacity=".22" stroke-width="10"/>
      </g>
      <rect x="0" y="232" width="192" height="208" rx="5" fill="${ivory}"/>
      <rect x="6" y="238" width="180" height="38" fill="${teal}"/>
      <text x="96" y="265" font-size="27" fill="${ivory}">운항 안내</text>
      <text x="96" y="300" font-size="18" fill="${navy}">출항　　승선구</text>
      <path d="M12 310h168M12 347h168M12 385h168" stroke="${css('sand')}" stroke-width="2"/>
      <text x="96" y="336" font-size="23" fill="${navy}">09:00　 1</text>
      <text x="96" y="374" font-size="23" fill="${navy}">11:30　 2</text>
      <text x="96" y="412" font-size="23" fill="${navy}">14:00　 1</text>
      <rect x="200" y="232" width="144" height="76" rx="4" fill="${teal}"/>
      <text x="272" y="262" font-size="21" fill="${ivory}">승선 안내</text>
      <text x="272" y="294" font-size="28" fill="${ivory}">1 · 2 →</text>
      <rect x="360" y="232" width="144" height="68" rx="5" fill="${navy}"/>
      <text x="432" y="259" font-size="15" fill="${ivory}">바닷길</text>
      <text x="432" y="287" font-size="30" fill="${ivory}">12-1</text>
      <rect x="200" y="320" width="144" height="64" rx="4" fill="${ivory}"/>
      <text x="272" y="348" font-size="27" fill="${navy}">출입구</text>
      <text x="272" y="372" font-size="18" fill="${teal}">자동문 ↔</text>
      <rect x="360" y="312" width="144" height="96" rx="5" fill="${ivory}"/>
      <text x="432" y="351" font-size="28" fill="${navy}">매표소</text>
      <text x="432" y="385" font-size="21" fill="${teal}">대합실 · 휴게실</text>
      <rect x="200" y="400" width="144" height="64" rx="4" fill="${teal}"/>
      <text x="272" y="441" font-size="23" fill="${ivory}">직원 출입</text>
      <rect x="360" y="416" width="144" height="64" rx="4" fill="${ivory}"/>
      <text x="432" y="455" font-size="25" fill="${navy}">분리수거</text>
    </g>
  </svg>`, 512, 512);
}

function frontWindow(x, y, z, width, height, facing = '+z', scene = null) {
  const sign = facing === '-z' ? -1 : 1;
  box(M.teal, x, y, z, width + .13, height + .14, .09);
  decal(M.glass, x, y, z + sign * .052, width, height, facing);
  if (scene) patch(scene, x, y, z + sign * .055, width - .04, height - .04, facing);
  for (const sx of [-1, 1]) box(M.frame, x + sx * width / 2, y, z + sign * .065, .055, height + .1, .07);
  for (const sy of [-1, 1]) box(M.frame, x, y + sy * height / 2, z + sign * .065, width + .1, .055, .07);
  box(M.frame, x, y, z + sign * .068, .045, height, .065);
  box(M.frame, x, y + .12, z + sign * .069, width, .035, .065);
  box(M.stone, x, y - height / 2 - .07, z + sign * .09, width + .24, .09, .25);
}

function endWindow(x, y, z, width, height, facing) {
  const s = facing === '+x' ? 1 : -1;
  box(M.teal, x, y, z, .09, height + .14, width + .13);
  decal(M.glass, x + s * .052, y, z, width, height, facing);
  for (const sz of [-1, 1]) box(M.frame, x + s * .065, y, z + sz * width / 2, .07, height + .1, .055);
  for (const sy of [-1, 1]) box(M.frame, x + s * .065, y + sy * height / 2, z, .07, .055, width + .1);
  box(M.frame, x + s * .065, y, z, .07, height, .045);
  box(M.stone, x + s * .09, y - height / 2 - .07, z, .25, .09, width + .24);
}

function plant(x, z, ground = .14) {
  cylinder(M.clay, x, ground + .17, z, .21, .34, { seg: 8, res: 1 });
  cylinder(M.ivory, x, ground + .34, z, .225, .07, { seg: 8, res: 1 });
  cylinder(M.dark, x, ground + .375, z, .18, .012, { seg: 8, res: 1 });
  for (const [dx, dz, dy] of [[0, 0, .61], [-.11, .04, .51], [.1, -.07, .54]]) {
    roundedBox(M.leaf, x + dx, ground + dy, z + dz, .32, .38, .3, .12, soft);
  }
  box(M.peach, x - .08, ground + .76, z + .035, .065, .055, .065);
  box(M.yellow, x + .09, ground + .69, z - .06, .065, .055, .065);
}

function bench(x, z) {
  for (const sx of [-1, 1]) {
    box(M.teal, x + sx * .65, .36, z, .09, .44, .46);
    box(M.teal, x + sx * .65, .68, z - .2, .07, .68, .07);
    box(M.teal, x + sx * .77, .69, z, .065, .07, .5);
    box(M.teal, x + sx * .77, .63, z + .15, .055, .16, .055);
    box(M.teal, x + sx * .71, .69, z - .2, .18, .055, .055);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .575, z + (i - 1) * .15, 1.65, .065, .125, { uv: 1.2 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .8 + i * .145, z - .215, 1.65, .105, .055, { uv: 1.2 });
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const ex = row.entrance?.x ?? .075, front = 1.9636, rear = -3.5436;
  // Main hall: dimensions and offset follow the original, rather than filling its porch footprint.
  box(M.stone, ex, .09, -.79, 10.31, .18, 5.5072);
  box(M.wall, ex, 1.65, -.79, 10.22, 2.96, 5.5072, { uv: 2, res: 1.4 });
  box(M.stone, ex, .32, -.79, 10.32, .28, 5.52);
  box(M.ivory, ex, 2.97, front, 10.34, .12, .13);
  for (const sx of [-1, 1]) box(M.ivory, ex + sx * 5.08, 1.63, front, .12, 2.77, .12);

  prism(M.roof, M.wall, ex, 3.105, -.79, 10.72, 5.96, .92, { ridge: 'x', slab: .075, uv: 2, res: 2 });
  roundedBox(M.roof, ex, H - .04, -.79, 10.79, .08, .14, .025, soft);
  for (const z of [-3.79, 2.21]) box(M.navy, ex, 3.105, z, 10.78, .12, .11);
  const pitch = Math.atan2(.92, 2.98) * 180 / Math.PI;
  for (let i = 0; i < 12; i++) for (const side of [-1, 1]) {
    const x = ex - 5.05 + i * .918;
    const z = -.79 + side * 1.49;
    const y = 3.105 + .46 + .043;
    transform(box(M.roof, x, y, z, .032, .027, Math.hypot(2.98, .92)), {
      rotX: side * pitch, about: [x, y, z],
    });
  }
  for (const sx of [-1, 1]) {
    const x = ex + sx * 5.37;
    box(M.teal, x, 3.43, -.79, .04, .39, .85);
    for (let i = 0; i < 5; i++) box(M.ivory, x + sx * .027, 3.29 + i * .07, -.79, .04, .027, .76);
  }

  // Full-width veranda and the distinctive narrow canopy along the original's left wing.
  roundedBox(M.canopy, ex, 2.445, 2.9386, 11.16, .13, 2.0, .035, soft);
  roundedBox(M.canopy, -5.105, 2.445, -.79, 1.1, .13, 6.3572, .03, soft);
  box(M.teal, ex, 2.385, 3.9086, 11.12, .12, .07);
  box(M.teal, -5.615, 2.385, -.79, .07, .12, 6.3572);
  for (let i = 0; i < 11; i++) box(M.teal, ex - 5 + i, 2.513, 2.9386, .018, .014, 1.94);
  for (const x of [-5.405, -4.08, 4.23, 5.555]) {
    box(M.wood, x, 1.19, 3.8386, .105, 2.38, .105, { uv: 1 });
    box(M.ivory, x, .14, 3.8386, .17, .28, .17);
    transform(box(M.wood, x, 2.13, 3.61, .07, .58, .07), { rotX: -40, about: [x, 2.13, 3.61] });
  }
  for (const z of [-3.72, -.8, 2.25]) box(M.wood, -5.54, 1.19, z, .1, 2.38, .1, { uv: 1 });

  // Deck, split front rail and short steps keep an open approach at entrance.x, facing +z.
  box(M.stone, ex, .055, 2.73, 10.5, .11, 1.56);
  box(M.wood, ex, .12, 2.73, 10.5, .04, 1.56, { uv: 1.3 });
  for (const sx of [-1, 1]) {
    const x = ex + sx * 3.15;
    box(M.wood, x, .07, 3.7343, 4.2, .14, .4686, { uv: 1.3 });
    const railCenter = ex + sx * 2.5;
    box(M.teal, railCenter, .92, 3.9136, 2.9, .08, .075);
    box(M.wood, railCenter, .975, 3.9136, 2.96, .05, .1, { uv: 1.2 });
    box(M.teal, railCenter, .29, 3.9136, 2.9, .055, .055);
    for (let i = 0; i < 9; i++) box(M.ivory, railCenter - 1.42 + i * .355, .6, 3.9136, .045, .62, .045);
  }
  box(M.stone, ex, .07, 3.59, 2.1, .14, .18);
  box(M.stone, ex, .035, 3.8243, 2.1, .07, .2886);
  box(M.yellow, ex, .073, 3.693, 1.85, .012, .055);
  box(M.yellow, ex, .145, 3.48, 1.85, .012, .055);

  // Four recognisable facade bays, with the waiting room and staffed ticket counter drawn behind opaque glazing.
  for (const [x, scene] of [[-3.76, 'waiting'], [-1.82, 'tickets'], [1.97, 'tickets'], [3.91, 'waiting']]) {
    frontWindow(x, 1.52, front + .015, 1.34, 1.36, '+z', scene);
  }
  for (const x of [-3.1, 0, 3.25]) frontWindow(x, 1.83, rear + .03, 1.8, 1.07, '-z');
  for (const z of [-2.28, .48]) endWindow(5.205, 1.7, z, 1.45, 1.22, '+x');
  endWindow(-5.055, 1.75, -1.6, 1.65, 1.15, '-x');

  // A small glazed wind lobby sits under, rather than above, the original porch canopy.
  const doorZ = 3.53;
  for (const sx of [-1, 1]) {
    const x = ex + sx * .86;
    box(M.teal, x, 1.24, 2.76, .075, 2.2, 1.56);
    decal(M.glass, x + sx * .041, 1.31, 2.76, 1.45, 1.94, sx > 0 ? '+x' : '-x');
    for (const z of [2.01, 2.76, doorZ]) box(M.frame, x + sx * .048, 1.25, z, .065, 2.2, .055);
    box(M.frame, x + sx * .048, .33, 2.76, .065, .07, 1.56);
  }
  box(M.navy, ex, 1.24, doorZ, 1.8, 2.2, .08);
  decal(M.glass, ex, 1.25, doorZ + .044, 1.64, 2.06, '+z');
  for (const x of [ex - .85, ex, ex + .85]) box(M.frame, x, 1.24, doorZ + .065, .055, 2.18, .055);
  for (const y of [.18, 2.3]) box(M.frame, ex, y, doorZ + .065, 1.78, .065, .065);
  for (const sx of [-1, 1]) {
    box(M.steel, ex + sx * .41, 1.05, doorZ + .105, .52, .055, .055);
    box(M.teal, ex + sx * .42, .43, doorZ + .075, .78, .22, .045);
  }
  patch('entry', ex, 1.72, doorZ + .081, .71, .315);
  box(M.ivory, ex, 2.355, doorZ + .03, .55, .075, .14);
  box(M.yellow, ex, 2.308, doorZ + .08, .4, .018, .09);
  box(M.teal, ex, 2.808, 2.05, 4.65, .61, .14);
  patch('title', ex, 2.808, 2.124, 4.57, .575);
  box(M.navy, -4.08, 1.92, 3.9016, .32, .17, .028);
  patch('number', -4.08, 1.92, 3.9176, .3, .1417);

  // Timetable, sheltered seating, bins and small planters make a working neighbourhood terminal.
  box(M.teal, -2.94, 1.27, 2.22, .98, 1.18, .13);
  patch('schedule', -2.94, 1.27, 2.291, .91, .986);
  box(M.teal, -2.94, .44, 2.22, .1, .6, .1);
  box(M.stone, -2.94, .17, 2.22, .52, .07, .36);
  bench(2.7, 2.67);
  plant(-4.66, 2.67);
  plant(4.75, 2.64);
  for (const [x, mat] of [[-4.65, M.sky], [-4.09, M.canopy]]) {
    roundedBox(mat, x, .45, 3.36, .43, .62, .45, .045, soft);
    box(M.navy, x, .78, 3.36, .46, .055, .48);
    box(M.dark, x, .8, 3.37, .23, .025, .2);
    patch('bins', x, .49, 3.587, .36, .16);
  }
  // A traveller's case rests on its wheels beside the waiting bench.
  roundedBox(M.peach, 3.82, .455, 2.75, .36, .47, .25, .045, soft);
  for (const sx of [-1, 1]) {
    cylinder(M.navy, 3.82 + sx * .13, .18, 2.76, .04, .065, { axis: 'x', seg: 6, res: 1 });
    box(M.steel, 3.82 + sx * .09, .735, 2.72, .022, .2, .024);
  }
  box(M.navy, 3.82, .835, 2.72, .22, .035, .04);
  box(M.ivory, 3.82, .46, 2.881, .045, .39, .015);
  box(M.navy, -2.43, .64, 3.9336, 1.06, .56, .04);
  patch('pier', -2.43, .64, 3.956, 1.0, .528);
  // Octagonal life ring, tied directly onto the porch post, with an actual open centre.
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const x = 4.23 + Math.cos(angle) * .218;
    const y = 1.55 + Math.sin(angle) * .218;
    transform(box(i % 2 ? M.ivory : M.clay, x, y, 3.92, .19, .082, .055), {
      rotZ: i * 45 + 90, about: [x, y, 3.92],
    });
  }

  // Sheltered staff entrance is grounded and tucked between two rear window bays.
  box(M.ivory, -1.55, 1.18, rear - .028, .96, 2.09, .09);
  box(M.teal, -1.55, 1.18, rear - .081, .8, 1.97, .035);
  decal(M.glass, -1.55, 1.65, rear - .101, .63, .69, '-z');
  patch('service', -1.55, 1.12, rear - .102, .65, .289, '-z');
  box(M.steel, -1.25, 1.04, rear - .13, .045, .22, .045);
  box(M.stone, -1.55, .055, -3.73, 1.08, .11, .45);
  roundedBox(M.canopy, -1.55, 2.37, -3.71, 1.23, .075, .46, .025, soft);
  box(M.navy, -1.55, 2.19, rear - .13, .24, .13, .09);
  box(M.yellow, -1.55, 2.19, rear - .182, .18, .08, .02);

  // Gutters, connected downpipes, a side AC condenser and two low roof exhausts.
  for (const x of [-4.94, 5.09]) {
    for (const z of [-3.57, 1.99]) {
      cylinder(M.teal, x, 1.62, z, .035, 2.88, { seg: 8, res: 2 });
      box(M.teal, x, 3.035, z + (z > 0 ? .1 : -.11), .075, .075, .3);
      box(M.teal, x, .2, z + (z > 0 ? .04 : -.04), .075, .08, .15);
      for (const y of [.58, 2.38]) box(M.steel, x, y, z, .12, .035, .1);
    }
  }
  box(M.teal, ex, 3.035, -3.79, 10.83, .11, .13);
  box(M.ivory, 5.42, 1.08, -2.1, .36, .66, 1.01);
  cylinder(M.navy, 5.609, 1.09, -2.1, .235, .035, { axis: 'x', seg: 12, res: 1 });
  cylinder(M.steel, 5.631, 1.09, -2.1, .095, .018, { axis: 'x', seg: 10, res: 1 });
  for (const dz of [-.14, 0, .14]) box(M.steel, 5.647, 1.09, -2.1 + dz, .012, .39, .018);
  for (const z of [-2.43, -1.77]) box(M.steel, 5.4, .705, z, .42, .09, .075);
  for (const x of [-3.15, 3.3]) {
    box(M.roof, x, 3.53, -2.31, .48, .18, .46);
    cylinder(M.steel, x, 3.69, -2.31, .115, .25, { seg: 8, res: 1 });
    box(M.navy, x, 3.84, -2.31, .35, .055, .35);
  }

  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Matte blue metal roof', texture: 1 },
      { name: 'Ivory trim', color: color('ivory') }, { name: 'Sage veranda canopy', color: color('sage') },
      { name: 'Sea teal frames and gutter', color: color('teal') }, { name: 'Painted window trim', color: color('white') },
      { name: 'Opaque reflected glass', texture: 3 }, { name: 'Oak deck and benches', texture: 2 },
      { name: 'Concrete plinth and steps', texture: 5 }, { name: 'Dark recess', color: color('charcoal') },
      { name: 'Galvanised brackets and handles', color: color('steel') }, { name: 'Warm light and safety strips', color: color('butter') },
      { name: 'Terracotta planters', color: color('clay') }, { name: 'Soft foliage', color: color('sage') },
      { name: 'Marine blue hardware', color: color('navy') }, { name: 'Korean terminal signs and room artwork', texture: 4 },
      { name: 'Blue recycling bin', color: color('sky') }, { name: 'Peach detail', color: color('peach') },
    ],
    textures: [
      await plasterTexture(P.ivory, { size: 256 }),
      await paintTexture(P.navy, { size: 128, chips: .999 }),
      await woodTexture('oak', { size: 128, marks: false }),
      await glassTexture({ tint: P.navy, size: 128 }),
      await signAtlas(),
      await concreteTexture(P.sand, { size: 128, joint: .5 }),
    ],
    bake: { rays: 48, far: .85, strength: .38 },
  };
}
