// One-storey convention hall, low gable, raised mint roof monitor, and the original front vestibule.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, metalTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { plaster: 0, roof: 1, brick: 2, glass: 3, print: 4, wood: 5, ivory: 6, teal: 7, mint: 8, charcoal: 9, brass: 10, clay: 11, sage: 12, peach: 13, steel: 14, butter: 15, navy: 16 };
const hex = color => '#' + color.map(v => v.toString(16).padStart(2, '0')).join('');
const solid = (name, color) => ({ name, color: [...color.map(v => v / 255), 1] });
const soft = { seg: 1, res: 12 };

// Printed surfaces share one opaque atlas; rectangles are in 512-pixel coordinates.
const A = {
  name: [0, 0, 512, 120], forum: [0, 128, 156, 240], hire: [164, 128, 156, 240],
  number: [328, 128, 176, 64], hours: [328, 200, 176, 160],
  fan: [0, 376, 128, 128], recycling: [136, 384, 112, 112], exit: [256, 376, 248, 80],
};
function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = A[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 512;
  }
  return p;
}

function pane(x, y, z, w, h, facing = '+z') {
  const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, v, outward) => side ? [x + s * outward, y + v, z - s * u] : [x + s * u, y + v, z + s * outward];
  const part = (mat, u, v, o, a, b, d) => box(mat, ...at(u, v, o), ...(side ? [d, b, a] : [a, b, d]));
  part(M.teal, 0, 0, 0.035, w + 0.13, h + 0.13, 0.10);
  decal(M.glass, ...at(0, 0, 0.091), w, h, facing);
  for (const u of [-w / 2 - 0.025, 0, w / 2 + 0.025]) part(M.ivory, u, 0, 0.112, 0.045, h + 0.1, 0.045);
  for (const v of [-h / 2 - 0.025, h / 2 + 0.025]) part(M.ivory, 0, v, 0.112, w + 0.1, 0.045, 0.045);
  part(M.ivory, 0, -h / 2 - 0.105, 0.055, w + 0.25, 0.1, 0.16);
}

function planter(x, z) {
  roundedBox(M.clay, x, 0.22, z, 0.64, 0.44, 0.57, 0.045, soft);
  box(M.charcoal, x, 0.437, z, 0.53, 0.02, 0.46);
  box(M.wood, x, 0.59, z, 0.07, 0.32, 0.07);
  for (const [dx, dz, y, w, h, mat] of [[-0.14, 0.03, 0.65, 0.38, 0.43, M.sage], [0.13, 0.05, 0.7, 0.44, 0.5, M.teal], [0, -0.1, 0.82, 0.39, 0.5, M.sage]]) {
    roundedBox(mat, x + dx, y, z + dz, w, h, 0.4, 0.16, { seg: 2, res: 2 });
  }
  for (const [dx, dz, y] of [[-0.2, 0.12, 0.82], [0.16, 0.13, 0.93], [0.01, -0.03, 1.065]]) {
    cylinder(M.peach, x + dx, y, z + dz, 0.055, 0.035, { seg: 6, res: 1 });
  }
}

async function roomGlass() {
  const base = await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${base.mime};base64,${base.data.toString('base64')}" width="256" height="256"/>
    <path d="M27 86H229V230H27Z" fill="${hex(P.navy)}" opacity=".35"/>
    <path d="M54 98H200V155H54Z" fill="${hex(P.cream)}" opacity=".70"/>
    <path d="M64 108H186M64 118H162M64 128H177" stroke="${hex(P.teal)}" stroke-width="4" opacity=".7"/>
    <path d="M50 194V221M208 194V221" stroke="${hex(P.charcoal)}" stroke-width="5"/>
    <path d="M41 182H217V195H41Z" fill="${hex(P.sand)}"/>
    <g fill="${hex(P.navy)}"><rect x="64" y="172" width="24" height="36" rx="7"/>
      <rect x="115" y="172" width="24" height="36" rx="7"/><rect x="166" y="172" width="24" height="36" rx="7"/></g>
    <path d="M41 26H217M78 26V46M180 26V46" stroke="${hex(P.ivory)}" stroke-width="3"/>
    <path d="M66 48H91M167 48H192" stroke="${hex(P.butter)}" stroke-width="9" stroke-linecap="round"/>
    <path d="M36 0H63L230 175V206Z" fill="${hex(P.white)}" opacity=".20"/>
    <path d="M26 0V256M230 0V256" stroke="${hex(P.ivory)}" stroke-width="10" opacity=".65"/>
  </svg>`, 256, 256);
}

function signAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${hex(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="114" rx="12" fill="${hex(P.teal)}"/>
      <rect x="9" y="9" width="494" height="102" rx="8" fill="none" stroke="${hex(P.mint)}" stroke-width="3"/>
      <text x="256" y="72" font-size="63" fill="${hex(P.ivory)}">컨벤션센터</text>
      <text x="256" y="101" font-size="17" letter-spacing="3" fill="${hex(P.ivory)}">이웃이 만나는 열린 공간</text>
      <rect x="3" y="131" width="150" height="234" rx="5" fill="${hex(P.peach)}"/>
      <circle cx="78" cy="198" r="37" fill="${hex(P.butter)}"/>
      <path d="M33 217Q78 151 123 217V239H33Z" fill="${hex(P.teal)}"/>
      <text x="78" y="278" font-size="25" fill="${hex(P.navy)}">우리동네</text>
      <text x="78" y="311" font-size="29" fill="${hex(P.navy)}">문화포럼</text>
      <text x="78" y="345" font-size="16" fill="${hex(P.navy)}">함께 이야기해요</text>
      <rect x="167" y="131" width="150" height="234" rx="5" fill="${hex(P.sky)}"/>
      <path d="M198 180H286V231H198ZM216 169V242M268 169V242" fill="none" stroke="${hex(P.ivory)}" stroke-width="7"/>
      <text x="242" y="278" font-size="24" fill="${hex(P.navy)}">전시 · 회의</text>
      <text x="242" y="311" font-size="29" fill="${hex(P.navy)}">대관 안내</text>
      <text x="242" y="345" font-size="16" fill="${hex(P.navy)}">안내데스크 문의</text>
      <rect x="331" y="131" width="170" height="58" rx="6" fill="${hex(P.navy)}"/>
      <text x="416" y="173" font-size="40" fill="${hex(P.ivory)}">20-1</text>
      <rect x="331" y="203" width="170" height="154" rx="6" fill="${hex(P.cream)}" stroke="${hex(P.teal)}" stroke-width="4"/>
      <text x="416" y="237" font-size="25" fill="${hex(P.teal)}">이용 안내</text>
      <text x="416" y="272" font-size="21" fill="${hex(P.navy)}">09:00–18:00</text>
      <text x="416" y="303" font-size="18" fill="${hex(P.navy)}">전시실 · 회의실</text>
      <text x="416" y="334" font-size="18" fill="${hex(P.navy)}">어서 오세요</text>
      <rect x="4" y="380" width="120" height="120" rx="8" fill="${hex(P.ivory)}"/>
      <circle cx="64" cy="440" r="49" fill="${hex(P.steel)}" stroke="${hex(P.warmGrey)}" stroke-width="4"/>
      <g stroke="${hex(P.navy)}" stroke-width="8" opacity=".7"><path d="M30 405L98 475M30 475L98 405M16 440H112M64 393V487"/></g>
      <circle cx="64" cy="440" r="11" fill="${hex(P.warmGrey)}"/>
      <rect x="140" y="388" width="104" height="104" rx="9" fill="${hex(P.teal)}"/>
      <path d="M169 437L190 406L212 437M205 433L219 462H184M188 461H162L173 438" fill="none" stroke="${hex(P.ivory)}" stroke-width="7"/>
      <text x="380" y="425" font-size="30" fill="${hex(P.teal)}">관계자 출입</text>
      <text x="380" y="449" font-size="16" fill="${hex(P.navy)}">STAFF ONLY</text>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const ex = row.entrance?.x ?? -0.06, doorZ = row.entrance?.z ?? 3.975;
  // The original hall is set back: z=-4.23..3.00; its projecting vestibule reaches the entrance.
  box(M.brick, 0, 0.09, -0.615, 8.91, 0.18, 7.38);
  box(M.plaster, 0, 1.845, -0.615, 8.76, 3.33, 7.23, { res: 0.9, uv: 2.8 });
  box(M.brick, 0, 0.38, -0.615, 8.79, 0.4, 7.26, { uv: 1.4 });
  box(M.ivory, 0, 0.63, -0.615, 8.82, 0.1, 7.29);
  box(M.ivory, 0, 3.43, -0.615, 8.86, 0.12, 7.33);
  for (const x of [-4.29, 4.29]) {
    box(M.ivory, x, 1.96, 2.96, 0.14, 2.75, 0.13);
    box(M.ivory, x, 1.96, -4.19, 0.14, 2.75, 0.13);
  }
  prism(M.roof, M.plaster, 0, 3.48, -0.615, 8.94, 7.53, 0.76, { ridge: 'x', slab: 0.1, uv: 3, res: 1.2 });
  const pitch = Math.atan2(0.76, 3.765) * 180 / Math.PI;
  for (let i = -5; i <= 5; i++) for (const side of [-1, 1]) {
    const seam = box(M.navy, 0, 0, 0, 0.024, 0.025, Math.hypot(3.765, 0.76));
    transform(seam, { rotX: side * pitch, move: [i * 0.81, 3.915, -0.615 + side * 1.8825] });
  }
  for (const z of [-4.38, 3.15]) box(M.navy, 0, 3.48, z, 8.94, 0.12, 0.09);
  box(M.navy, 0, 4.245, -0.615, 8.97, 0.09, 0.13);
  // Mint rectangular monitor remains the unmistakable original roof feature.
  box(M.teal, ex, 3.995, -0.615, 4.6, 0.41, 4.15);
  roundedBox(M.mint, ex, 4.43, -0.615, 4.82, 0.5, 4.34, 0.045, soft);
  roundedBox(M.mint, ex, 4.66, -0.615, 4.94, 0.08, 4.46, 0.035, soft);
  for (const sz of [-1, 1]) {
    const z = -0.615 + sz * 2.178;
    box(M.teal, ex, 4.405, z, 4.45, 0.22, 0.025);
    for (let i = -2; i <= 2; i++) box(M.ivory, ex + i * 0.88, 4.405, z + sz * 0.023, 0.045, 0.23, 0.035);
  }
  for (const sx of [-1, 1]) {
    box(M.teal, ex + sx * 2.417, 4.405, -0.615, 0.025, 0.22, 3.95);
    for (const z of [-2.2, -1.14, -0.08, 0.98]) box(M.ivory, ex + sx * 2.44, 4.405, z, 0.035, 0.23, 0.045);
  }
  // Vestibule, low stone plinth, white parapet, and green entrance awning.
  box(M.brick, ex, 0.1, 3.38, 4.12, 0.2, 1.22);
  box(M.plaster, ex, 1.3, 3.385, 3.98, 2.24, 1.17, { res: 0.8, uv: 2 });
  box(M.ivory, ex, 2.46, 3.33, 4.34, 0.13, 1.52);
  for (const sx of [-1, 1]) box(M.ivory, ex + sx * 2.12, 2.6, 3.33, 0.1, 0.23, 1.52);
  box(M.ivory, ex, 2.6, 2.62, 4.34, 0.23, 0.1);
  box(M.ivory, ex, 2.6, 4.04, 4.34, 0.23, 0.1);
  roundedBox(M.sage, ex, 2.34, 4.06, 4.3, 0.14, 0.73, 0.035, soft);
  box(M.teal, ex, 2.26, 4.37, 4.22, 0.12, 0.07);
  for (const sx of [-1, 1]) box(M.teal, ex + sx * 1.78, 2.12, 4.015, 0.07, 0.3, 0.08);
  // The functional door plane is exactly the catalog entrance, facing +z.
  box(M.teal, ex, 1.22, doorZ - 0.012, 1.22, 2.08, 0.1);
  decal(M.glass, ex, 1.27, doorZ, 1.06, 1.84, '+z');
  for (const x of [ex - 0.565, ex, ex + 0.565]) box(M.ivory, x, 1.24, doorZ + 0.022, 0.045, 2.02, 0.04);
  for (const y of [0.235, 2.23]) box(M.ivory, ex, y, doorZ + 0.022, 1.18, 0.05, 0.04);
  box(M.teal, ex, 0.35, doorZ + 0.026, 1.1, 0.22, 0.025);
  for (const sx of [-1, 1]) {
    const x = ex + sx * 0.11;
    box(M.brass, x, 1.05, doorZ + 0.09, 0.035, 0.42, 0.035);
    for (const y of [0.87, 1.23]) box(M.brass, x, y, doorZ + 0.055, 0.035, 0.035, 0.09);
  }
  box(M.ivory, ex, 0.055, 4.19, 1.58, 0.11, 0.45);
  box(M.ivory, ex, 0.145, 4.055, 1.44, 0.07, 0.25);
  box(M.teal, ex, 0.185, 4.015, 1.16, 0.012, 0.13);
  pane(ex - 1.25, 1.3, 3.975, 0.89, 1.32);
  pane(ex + 1.25, 1.3, 3.975, 0.89, 1.32);
  // Mounted sign and stone-colored light boxes: every piece has a visible support.
  for (const sx of [-1, 1]) box(M.teal, ex + sx * 1.52, 2.79, 3.975, 0.085, 0.4, 0.085);
  roundedBox(M.teal, ex, 3.05, 3.975, 3.98, 0.83, 0.14, 0.055, soft);
  print('name', ex, 3.05, 4.049, 3.84, 0.76);
  for (const sx of [-1, 1]) {
    box(M.navy, ex + sx * 0.82, 2.09, 4.027, 0.17, 0.22, 0.11);
    box(M.butter, ex + sx * 0.82, 2.09, 4.088, 0.12, 0.15, 0.025);
  }
  print('number', ex + 0.83, 1.75, 4.005, 0.34, 0.125);
  // Three framed high windows along each long hall wall, matching the original rhythm.
  for (const sx of [-1, 1]) for (const z of [-2.784, -0.615, 1.554]) pane(sx * 4.38, 2.4, z, 1.23, 0.74, sx > 0 ? '+x' : '-x');
  for (const x of [-1.55, 1.55]) pane(x, 2.43, -4.23, 1.7, 0.68, '-z');
  for (const [key, x] of [['forum', -3.07], ['hire', 3.07]]) {
    box(M.teal, x, 2.1, 3.055, 1.08, 1.68, 0.1);
    print(key, x, 2.1, 3.111, 1.01, 1.57);
    for (const y of [1.27, 2.93]) box(M.brass, x, y, 3.1, 1.17, 0.045, 0.065);
  }
  box(M.teal, -2.54, 1.06, 3.073, 0.66, 0.65, 0.09);
  print('hours', -2.54, 1.06, 3.122, 0.6, 0.55);
  // Welcoming front forecourt: a real slatted bench and two planted tubs.
  for (const x of [2.4, 3.42]) {
    box(M.teal, x, 0.22, 3.77, 0.08, 0.44, 0.45);
    box(M.teal, x, 0.64, 3.55, 0.07, 0.75, 0.07);
  }
  for (const z of [3.59, 3.74, 3.89]) box(M.wood, 2.91, 0.465, z, 1.35, 0.075, 0.12, { uv: 1.3 });
  for (const y of [0.67, 0.84]) box(M.wood, 2.91, y, 3.54, 1.35, 0.13, 0.065, { uv: 1.3 });
  planter(-2.64, 3.77);
  planter(4.14, 3.77);
  // Rear service door, downpipes and bracket-mounted AC.
  box(M.teal, -2.87, 1.14, -4.255, 0.98, 1.92, 0.08);
  box(M.ivory, -2.87, 2.12, -4.3, 1.09, 0.07, 0.06);
  for (const x of [-3.39, -2.35]) box(M.ivory, x, 1.15, -4.3, 0.06, 1.99, 0.06);
  print('exit', -2.87, 1.6, -4.303, 0.78, 0.25, '-z');
  box(M.brass, -3.17, 1.03, -4.33, 0.035, 0.25, 0.045);
  box(M.ivory, -2.87, 0.09, -4.27, 1.13, 0.18, 0.3);
  for (const x of [-4.19, 4.19]) {
    cylinder(M.teal, x, 1.81, -4.35, 0.045, 3.32, { seg: 8, res: 4 });
    box(M.teal, x, 3.45, -4.35, 0.15, 0.12, 0.13);
    for (const y of [0.55, 2.5]) box(M.steel, x, y, -4.35, 0.14, 0.045, 0.12);
    box(M.teal, x, 0.18, -4.345, 0.13, 0.09, 0.15);
  }
  roundedBox(M.ivory, 2.88, 1.55, -4.3, 1.02, 0.65, 0.23, 0.025, soft);
  print('fan', 3.07, 1.55, -4.421, 0.54, 0.54, '-z');
  for (let i = 0; i < 5; i++) box(M.steel, 2.51, 1.35 + i * 0.09, -4.42, 0.17, 0.025, 0.009);
  for (const x of [2.56, 3.22]) box(M.steel, x, 1.185, -4.3, 0.07, 0.08, 0.23);
  // Paired recycling bins are fully outside the facade, beside the front planting.
  for (const [x, mat] of [[-3.87, M.teal], [-3.31, M.navy]]) {
    roundedBox(mat, x, 0.33, 3.5, 0.43, 0.66, 0.48, 0.025, soft);
    roundedBox(M.charcoal, x, 0.65, 3.5, 0.45, 0.065, 0.5, 0.02, soft);
    box(M.charcoal, x, 0.52, 3.747, 0.23, 0.075, 0.025);
    print('recycling', x, 0.3, 3.746, 0.23, 0.23);
  }
  for (const x of [-3.39, 3.39]) {
    box(M.navy, x, 4.07, -1.05, 0.58, 0.15, 0.59);
    box(M.steel, x, 4.27, -1.05, 0.35, 0.32, 0.37);
    roundedBox(M.ivory, x, 4.45, -1.05, 0.61, 0.09, 0.62, 0.025, soft);
    for (const y of [4.2, 4.29, 4.38]) box(M.charcoal, x, y, -0.856, 0.28, 0.035, 0.018);
  }

  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Blue-grey standing-seam roof', texture: 1 },
      { name: 'Sand brick plinth', texture: 2 }, { name: 'Opaque conference-room glass', texture: 3 },
      { name: 'Korean signs and service atlas', texture: 4 }, { name: 'Oak bench slats', texture: 5 },
      solid('Ivory stone trim', P.ivory), solid('Muted teal paint', P.teal), solid('Mint roof cap', P.mint),
      solid('Dark recesses', P.charcoal), solid('Brass handles', P.brass), solid('Clay planters', P.clay),
      solid('Sage foliage and awning', P.sage), solid('Peach accent', P.peach), solid('Steel brackets', P.steel),
      solid('Warm door lights', P.butter), solid('Blue-grey metal', P.navy),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }), await metalTexture(P.navy, { size: 128 }),
      await brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream }),
      await roomGlass(), await signAtlas(), await woodTexture('oak', { size: 128, marks: false }),
    ],
    bake: { rays: 48, far: 0.8, strength: 0.38 },
  };
}
