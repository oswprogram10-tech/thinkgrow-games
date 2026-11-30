// Convention centre B: the original's tall side-gabled hall and offset low front foyer,
// refined as a friendly Korean neighbourhood event venue.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, metalTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = {
  plaster: 0, roof: 1, brick: 2, glass: 3, print: 4, wood: 5,
  ivory: 6, teal: 7, mint: 8, navy: 9, steel: 10, brass: 11,
  clay: 12, sage: 13, charcoal: 14, butter: 15, concrete: 16,
};
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const solid = (name, color) => ({ name, color: [...color.map((v) => v / 255), 1] });
const soft = { seg: 1, res: 0.18 };

// A single sign atlas keeps the little Korean notices readable without making a texture per sign.
const ATLAS = {
  name: [0, 0, 512, 112], event: [0, 124, 150, 236], hire: [162, 124, 150, 236],
  number: [324, 124, 180, 64], hours: [324, 204, 180, 152], recycle: [0, 378, 116, 126],
  exit: [128, 378, 160, 70], cafe: [300, 378, 204, 126],
};
function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = ATLAS[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 512;
  }
  return p;
}

// One window unit: a coloured reveal, opaque room-glass, proud frame and sill.
function pane(x, y, z, w, h, facing = '+z') {
  const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, v, outward) => side
    ? [x + s * outward, y + v, z - s * u]
    : [x + s * u, y + v, z + s * outward];
  const part = (mat, u, v, o, a, b, d) => box(mat, ...at(u, v, o), ...(side ? [d, b, a] : [a, b, d]));
  part(M.teal, 0, 0, 0.025, w + 0.18, h + 0.18, 0.11);
  decal(M.glass, ...at(0, 0, 0.092), w, h, facing);
  for (const u of [-w / 2 - 0.025, 0, w / 2 + 0.025]) part(M.ivory, u, 0, 0.115, 0.045, h + 0.08, 0.05);
  for (const v of [-h / 2 - 0.025, h / 2 + 0.025]) part(M.ivory, 0, v, 0.115, w + 0.08, 0.045, 0.05);
  part(M.ivory, 0, -h / 2 - 0.12, 0.055, w + 0.28, 0.11, 0.11);
}

function planter(x, z, mat = M.clay) {
  roundedBox(mat, x, 0.2, z, 0.62, 0.4, 0.55, 0.045, { seg: 1, res: 0.12 });
  box(M.charcoal, x, 0.415, z, 0.5, 0.025, 0.43);
  for (const [dx, dz, y, w, h, leaf] of [[-0.13, 0.02, 0.62, 0.34, 0.42, M.sage], [0.12, 0.04, 0.7, 0.38, 0.5, M.teal], [0, -0.09, 0.8, 0.34, 0.48, M.sage]]) {
    roundedBox(leaf, x + dx, y, z + dz, w, h, 0.34, 0.12, { seg: 1, res: 0.14 });
  }
  for (const [dx, dz, y] of [[-0.18, 0.1, 0.8], [0.15, 0.12, 0.92], [0, -0.02, 1.03]]) {
    cylinder(M.peach, x + dx, y, z + dz, 0.05, 0.035, { seg: 6, res: 0.1 });
  }
}

async function roomGlass() {
  const base = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${base.mime};base64,${base.data.toString('base64')}" width="256" height="256"/>
    <path d="M22 86H234V231H22Z" fill="${hex(P.navy)}" opacity=".32"/>
    <path d="M47 101H209V152H47Z" fill="${hex(P.cream)}" opacity=".72"/>
    <path d="M57 112H197M57 123H183M57 134H191" stroke="${hex(P.teal)}" stroke-width="4" opacity=".72"/>
    <path d="M42 182H214V196H42Z" fill="${hex(P.sand)}"/>
    <g fill="${hex(P.navy)}"><rect x="55" y="169" width="24" height="39" rx="7"/><rect x="116" y="169" width="24" height="39" rx="7"/><rect x="177" y="169" width="24" height="39" rx="7"/></g>
    <path d="M39 26H217M73 26V49M183 26V49" stroke="${hex(P.ivory)}" stroke-width="4"/>
    <path d="M58 56H91M164 56H198" stroke="${hex(P.butter)}" stroke-width="10" stroke-linecap="round"/>
    <path d="M33 0H66L231 171V205Z" fill="${hex(P.white)}" opacity=".2"/>
    <path d="M22 0V256M234 0V256" stroke="${hex(P.ivory)}" stroke-width="10" opacity=".62"/>
  </svg>`, 256, 256);
}

function signAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${hex(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="106" rx="12" fill="${hex(P.teal)}"/>
      <rect x="10" y="10" width="492" height="92" rx="8" fill="none" stroke="${hex(P.mint)}" stroke-width="3"/>
      <text x="256" y="68" font-size="57" fill="${hex(P.ivory)}">컨벤션센터</text>
      <text x="256" y="94" font-size="16" letter-spacing="3" fill="${hex(P.ivory)}">확장 · 구조변형</text>
      <rect x="3" y="127" width="144" height="236" rx="6" fill="${hex(P.peach)}"/>
      <circle cx="75" cy="190" r="34" fill="${hex(P.butter)}"/><path d="M31 220Q75 150 119 220V240H31Z" fill="${hex(P.teal)}"/>
      <text x="75" y="278" font-size="23" fill="${hex(P.navy)}">전시 · 축제</text><text x="75" y="312" font-size="27" fill="${hex(P.navy)}">우리동네</text><text x="75" y="344" font-size="16" fill="${hex(P.navy)}">함께 만드는 하루</text>
      <rect x="159" y="127" width="150" height="236" rx="6" fill="${hex(P.sky)}"/>
      <path d="M190 177H277V230H190ZM206 166V242M261 166V242" fill="none" stroke="${hex(P.ivory)}" stroke-width="7"/>
      <text x="234" y="278" font-size="24" fill="${hex(P.navy)}">회의실</text><text x="234" y="312" font-size="27" fill="${hex(P.navy)}">대관 안내</text><text x="234" y="344" font-size="16" fill="${hex(P.navy)}">안내데스크 문의</text>
      <rect x="321" y="127" width="188" height="59" rx="6" fill="${hex(P.navy)}"/><text x="415" y="168" font-size="37" fill="${hex(P.ivory)}">20-1 B</text>
      <rect x="321" y="201" width="188" height="162" rx="6" fill="${hex(P.cream)}" stroke="${hex(P.teal)}" stroke-width="4"/><text x="415" y="238" font-size="24" fill="${hex(P.teal)}">이용 안내</text><text x="415" y="274" font-size="20" fill="${hex(P.navy)}">09:00–18:00</text><text x="415" y="306" font-size="18" fill="${hex(P.navy)}">전시실 · 회의실</text><text x="415" y="338" font-size="18" fill="${hex(P.navy)}">어서 오세요</text>
      <rect x="4" y="380" width="112" height="124" rx="8" fill="${hex(P.ivory)}"/><circle cx="60" cy="441" r="44" fill="${hex(P.steel)}" stroke="${hex(P.warmGrey)}" stroke-width="4"/><g stroke="${hex(P.navy)}" stroke-width="7" opacity=".7"><path d="M28 409L92 473M28 473L92 409M16 441H104M60 393V489"/></g>
      <rect x="132" y="384" width="112" height="112" rx="9" fill="${hex(P.teal)}"/><path d="M160 437L184 404L208 437M201 434L219 465H178M184 465H155L168 439" fill="none" stroke="${hex(P.ivory)}" stroke-width="7"/>
      <rect x="260" y="384" width="244" height="112" rx="9" fill="${hex(P.cream)}" stroke="${hex(P.peach)}" stroke-width="4"/><text x="382" y="425" font-size="25" fill="${hex(P.teal)}">전시 · 회의</text><text x="382" y="456" font-size="16" fill="${hex(P.navy)}">모두의 열린 공간</text>
    </g>
  </svg>`, 512, 512);
}

function roofSeams(zc, d, eave, run, rise) {
  const angle = Math.atan2(rise, run) * 180 / Math.PI;
  for (const side of [-1, 1]) for (let i = 1; i <= 5; i++) {
    const seam = box(M.navy, 0, 0, 0, 0.028, 0.025, d - 0.18);
    const x = side * i * 0.86;
    transform(seam, { rotZ: -side * angle, move: [x, eave + rise * (1 - Math.abs(x) / run) + 0.025, zc] });
  }
}

function frontBench(x, z) {
  for (const dx of [-0.58, 0.58]) {
    box(M.teal, x + dx, 0.23, z, 0.09, 0.46, 0.42);
    box(M.teal, x + dx, 0.66, z - 0.18, 0.08, 0.72, 0.08);
  }
  for (const zz of [z - 0.18, z, z + 0.18]) box(M.wood, x, 0.47, zz, 1.35, 0.075, 0.11, { uv: 1.2 });
  for (const y of [0.68, 0.84]) box(M.wood, x, y, z - 0.19, 1.35, 0.12, 0.065, { uv: 1.2 });
}

function bikeRack(x, z) {
  for (const dx of [-0.42, 0.42]) cylinder(M.steel, x + dx, 0.32, z, 0.035, 0.46, { axis: 'y', seg: 8, res: 0.2 });
  const rail = cylinder(M.steel, x, 0.55, z, 0.035, 0.88, { axis: 'x', seg: 8, res: 0.2 });
  transform(rail, { rotZ: 90 });
}

export default async function make(row) {
  const ex = row.entrance?.x ?? -1.52509, doorZ = row.entrance?.z ?? 3.95595;
  const mainZ = -0.775, mainD = 7.2619, eave = 3.78, rise = 1.65, run = row.w / 2;

  // The original massing: full-width hall, side gable running front-to-back, and an offset low foyer.
  box(M.brick, 0, 0.12, mainZ, 9.12, 0.24, 7.08, { uv: 1.4 });
  box(M.plaster, 0, 1.93, mainZ, 8.98, 3.5, 6.95, { res: 0.85, uv: 2.6 });
  box(M.brick, 0, 0.42, mainZ, 9.04, 0.38, 7.02, { uv: 1.3 });
  box(M.ivory, 0, 0.67, mainZ, 9.08, 0.1, 7.05);
  box(M.ivory, 0, 3.57, mainZ, 9.1, 0.11, 7.07);
  prism(M.roof, M.plaster, 0, eave, mainZ, row.w, mainD, rise, { ridge: 'z', slab: 0.09, uv: 2.2, res: 0.8 });
  roofSeams(mainZ, mainD, eave, run, rise);
  for (const x of [-4.78, 4.78]) box(M.navy, x, 3.77, mainZ, 0.1, 0.14, mainD);
  box(M.navy, 0, 5.43, mainZ, 0.12, 0.1, mainD);
  // A high gable marker gives the long hall an address from the street and from the rear lane.
  box(M.teal, 0, 4.28, mainZ + mainD / 2 + 0.035, 3.16, 0.7, 0.07);
  print('name', 0, 4.28, mainZ + mainD / 2 + 0.08, 2.98, 0.54);
  for (const x of [-1.25, 1.25]) box(M.teal, x, 3.59, mainZ + mainD / 2 + 0.06, 0.08, 0.7, 0.08);

  // Offset foyer retains the original front projection and its mint-green identity.
  box(M.brick, ex, 0.11, 3.13, 6.12, 0.22, 1.72, { uv: 1.2 });
  box(M.plaster, ex, 1.43, 3.18, 6.0, 2.62, 1.58, { res: 0.8, uv: 2 });
  box(M.ivory, ex, 2.79, 3.13, 6.18, 0.12, 1.76);
  box(M.teal, ex, 2.94, 3.17, 6.22, 0.16, 1.82);
  box(M.roof, ex, 3.06, 3.54, 6.28, 0.16, 1.72, { uv: 1.6 });
  box(M.mint, ex, 3.16, 3.52, 6.18, 0.08, 1.75);
  // Shallow striped canopy over the foyer doors: readable colour rhythm, real brackets, no floating slab.
  box(M.teal, ex, 2.38, 4.13, 2.38, 0.12, 0.38);
  for (let i = -2; i <= 2; i++) box(M.mint, ex + i * 0.43, 2.38, 4.335, 0.25, 0.09, 0.035);

  // Door exactly follows the catalog entrance, recessed under the foyer roof.
  box(M.teal, ex, 1.22, doorZ - 0.014, 1.34, 2.12, 0.1);
  decal(M.glass, ex, 1.28, doorZ + 0.041, 1.12, 1.82, '+z');
  for (const x of [ex - 0.61, ex, ex + 0.61]) box(M.ivory, x, 1.25, doorZ + 0.07, 0.045, 2.04, 0.045);
  for (const y of [0.23, 2.28]) box(M.ivory, ex, y, doorZ + 0.07, 1.3, 0.055, 0.045);
  for (const sx of [-1, 1]) {
    const x = ex + sx * 0.13;
    box(M.brass, x, 1.06, doorZ + 0.11, 0.035, 0.42, 0.035);
    for (const y of [0.88, 1.24]) box(M.brass, x, y, doorZ + 0.08, 0.035, 0.035, 0.09);
  }
  box(M.ivory, ex, 0.055, doorZ + 0.24, 1.68, 0.11, 0.42);
  box(M.ivory, ex, 0.145, doorZ + 0.1, 1.5, 0.07, 0.25);
  box(M.teal, ex, 0.19, doorZ + 0.08, 1.2, 0.018, 0.13);
  for (const sx of [-1, 1]) box(M.teal, ex + sx * 1.8, 2.54, doorZ + 0.06, 0.08, 0.27, 0.09);

  // Framed foyer windows show a registration desk and event materials behind the glass.
  pane(ex - 2.12, 1.47, 3.995, 1.48, 1.2);
  pane(ex + 2.12, 1.47, 3.995, 1.48, 1.2);
  for (const [key, x] of [['event', ex - 2.12], ['hire', ex + 2.12]]) {
    box(M.teal, x, 1.48, 4.061, 1.2, 0.84, 0.05);
    print(key, x, 1.48, 4.093, 1.08, 0.72);
  }
  roundedBox(M.teal, ex, 2.62, 4.08, 3.8, 0.58, 0.1, 0.035, { seg: 1, res: 0.12 });
  print('name', ex, 2.62, 4.145, 3.62, 0.5);
  print('number', ex + 1.85, 2.06, 4.09, 0.56, 0.2);
  for (const sx of [-1, 1]) {
    box(M.butter, ex + sx * 0.84, 2.05, 4.145, 0.11, 0.13, 0.025);
  }

  // Hall glazing: high clerestory rhythm on both long walls and a quiet rear row.
  for (const sx of [-1, 1]) for (const z of [-3.1, -1.25, 0.6, 2.25]) {
    pane(sx * 4.52, 2.35, z, 1.35, 1.02, sx > 0 ? '+x' : '-x');
  }
  for (const x of [-3.0, -1.0, 1.0, 3.0]) pane(x, 2.35, -4.28, 1.25, 0.92, '-z');
  for (const x of [-3.45, 3.45]) {
    box(M.navy, x, 2.18, -4.34, 0.72, 1.98, 0.09);
    box(M.teal, x, 2.18, -4.38, 0.58, 1.76, 0.035);
  }

  // A rear service door, outdoor AC, and drainpipes make the service side believable.
  box(M.teal, 1.62, 1.14, -4.31, 1.05, 1.9, 0.08);
  box(M.ivory, 1.62, 2.12, -4.36, 1.16, 0.08, 0.06);
  box(M.brass, 1.31, 1.08, -4.37, 0.04, 0.28, 0.05);
  box(M.ivory, 1.62, 0.09, -4.2, 1.2, 0.18, 0.28);
  roundedBox(M.ivory, 3.15, 1.48, -4.25, 1.2, 0.78, 0.22, 0.025, { seg: 1, res: 0.14 });
  print('cafe', 3.15, 1.48, -4.385, 0.92, 0.56, '-z');
  for (let i = 0; i < 5; i++) box(M.steel, 2.67, 1.28 + i * 0.1, -4.39, 0.2, 0.025, 0.01);
  for (const x of [-4.38, 4.38]) {
    cylinder(M.teal, x, 1.85, -4.34, 0.045, 3.45, { seg: 8, res: 0.3 });
    box(M.teal, x, 3.6, -4.32, 0.14, 0.13, 0.14);
    for (const y of [0.55, 2.6]) box(M.steel, x, y, -4.32, 0.15, 0.045, 0.12);
  }

  // Two low roof vents sit on the original tall roof, with visible collars and caps.
  for (const x of [-1.35, 1.35]) {
    cylinder(M.steel, x, 5.02, -1.4, 0.17, 0.32, { seg: 8, res: 0.18, bevel: 0.015 });
    box(M.navy, x, 5.2, -1.4, 0.42, 0.06, 0.42);
    box(M.teal, x, 4.84, -1.4, 0.28, 0.06, 0.28);
  }

  // Street-level welcome: bench, bicycle hoop, planted tubs and sorting bins all stay inside the footprint.
  frontBench(3.12, 3.47);
  // A small freestanding event board makes the otherwise open right forecourt useful.
  box(M.teal, 1.9, 0.7, 3.22, 0.96, 0.92, 0.09);
  print('event', 1.9, 0.7, 3.272, 0.82, 0.78);
  for (const x of [1.56, 2.24]) box(M.ivory, x, 0.28, 3.16, 0.08, 0.5, 0.08);
  planter(2.12, 3.62, M.clay);
  planter(4.2, 3.62, M.sage);
  for (const [x, mat] of [[-4.22, M.teal], [-3.68, M.navy]]) {
    roundedBox(mat, x, 0.31, 3.58, 0.43, 0.62, 0.46, 0.025, { seg: 1, res: 0.14 });
    roundedBox(M.charcoal, x, 0.63, 3.58, 0.45, 0.065, 0.48, 0.02, { seg: 1, res: 0.14 });
    print('recycle', x, 0.31, 3.82, 0.24, 0.25);
  }

  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Blue-grey tiled roof', texture: 1 },
      { name: 'Sand brick plinth', texture: 2 }, { name: 'Opaque event-room glass', texture: 3 },
      { name: 'Korean venue signs', texture: 4 }, { name: 'Oak bench slats', texture: 5 },
      solid('Ivory stone trim', P.ivory), solid('Muted teal paint', P.teal), solid('Mint foyer cap', P.mint),
      solid('Deep blue recesses', P.navy), solid('Brushed steel', P.steel), solid('Brass handles', P.brass),
      solid('Clay planters', P.clay), solid('Sage planting', P.sage), solid('Charcoal rubber', P.charcoal),
      solid('Warm door lights', P.butter), solid('Concrete steps', P.warmGrey),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }), await metalTexture(P.navy, { size: 128 }),
      await brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream }), await roomGlass(),
      await signAtlas(), await woodTexture('oak', { size: 128, marks: false }),
    ],
    bake: { rays: 48, far: 0.9, strength: 0.4 },
  };
}
