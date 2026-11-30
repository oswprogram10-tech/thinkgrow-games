// 전통시장 시장동 B: preserve the original tall hall, shallow long gable roof,
// low left shop extension, and open canopy on its right. Front is +z.
import { box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgba = (c, shade = 1) => [...c.map(v => v / 255 * shade), 1];
const hex = (c, shade = 1) => '#' + c.map(v => Math.round(v * shade).toString(16).padStart(2, '0')).join('');
const font = 'WenQuanYi Zen Hei';
const text = (x, y, value, size, color, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${size}" fill="${color}" ${extra}>${value}</text>`;

function atlasPanel(material, rect, x, y, z, w, h, face = '+z') {
  const p = decal(material, x, y, z, w, h, face);
  const [left, top, width, height] = rect.map(v => v / 256);
  const pad = 0.6 / 256;
  p.uvs = [left + pad, top + height - pad, left + width - pad, top + height - pad,
    left + width - pad, top + pad, left + pad, top + pad];
  return p;
}

function productWindow(kind) {
  const sky = hex(P.sky), cream = hex(P.cream), wood = hex(WOODS.oak.base);
  let goods = '';
  for (let row = 0; row < 2; row++) {
    const y = 53 + row * 45;
    goods += `<rect x="7" y="${y + 16}" width="114" height="7" fill="${wood}"/>`;
    for (let i = 0; i < 5; i++) {
      const x = 17 + i * 23;
      if (kind === 'produce') {
        const color = [P.peach, P.butter, P.sage, P.blush, P.mint][i];
        goods += `<rect x="${x - 10}" y="${y + 4}" width="21" height="12" rx="2" fill="${hex(P.sand)}"/>`;
        for (let j = 0; j < 3; j++) goods += `<circle cx="${x - 6 + j * 6}" cy="${y + 3 - (j % 2) * 3}" r="5" fill="${hex(color)}"/>`;
        goods += `<path d="M${x} ${y - 2}l2 -6 4 3" stroke="${hex(P.teal)}" fill="none" stroke-width="2"/>`;
      } else {
        goods += `<rect x="${x - 7}" y="${y - 8}" width="14" height="25" rx="4" fill="${hex(i % 2 ? P.butter : P.clay)}"/>
          <rect x="${x - 8}" y="${y - 11}" width="16" height="5" rx="1" fill="${hex(P.teal)}"/>
          <rect x="${x - 5}" y="${y - 1}" width="10" height="9" fill="${cream}"/>`;
      }
    }
  }
  return `<rect width="128" height="128" fill="${sky}"/>
    <rect x="6" y="25" width="116" height="97" fill="${hex(P.navy, 0.79)}"/>
    <rect x="12" y="27" width="104" height="5" fill="${cream}"/>${goods}
    <path d="M23 0h15L4 128H0z M86 0h7L58 128h-7z" fill="${hex(P.white)}" opacity=".24"/>
    <path d="M2 0h7v128H2M119 0h7v128h-7" fill="${cream}" opacity=".7"/>`;
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const solid = (name, c, shade = 1) => { M[name] = materials.push({ name, color: rgba(c, shade) }) - 1; };
  const texture = async (name, image) => {
    const index = textures.push(await image) - 1;
    M[name] = materials.push({ name, texture: index }) - 1;
  };
  await texture('warm lime render', plasterTexture(P.cream, { size: 128, seed: 1901 }));
  await texture('slate blue roof tiles', roofTexture(P.navy, { size: 256, rows: 10, seed: 1902 }));
  await texture('oiled oak crates and joinery', woodTexture('oak', { size: 128, seed: 1903, marks: false }));
  await texture('opaque reflected glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));

  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.ivory)}"/>
    <g>${productWindow('produce')}</g><g transform="translate(128,0)">${productWindow('jars')}</g>
    <rect y="128" width="256" height="32" fill="${hex(P.teal, .72)}"/>
    ${text(128, 151, '제철 채소 · 과일', 23, hex(P.ivory))}
    <rect y="160" width="128" height="32" fill="${hex(P.ivory)}"/>
    ${text(64, 184, '영 업 중', 24, hex(P.teal, .65))}
    <rect x="128" y="160" width="128" height="32" fill="${hex(P.navy)}"/>
    ${text(192, 184, '19-1', 25, hex(P.ivory))}
    <rect y="192" width="128" height="64" fill="${hex(P.teal, .63)}"/>
    ${text(64, 212, '오늘의 장터', 17, hex(P.butter))}
    ${text(64, 232, '제철 과일', 17, hex(P.ivory))}
    ${text(64, 250, '싱싱한 채소', 16, hex(P.ivory))}
    <rect x="128" y="192" width="64" height="32" fill="${hex(P.sage)}"/>
    ${text(160, 213, '분리배출', 13, hex(P.charcoal))}
    <rect x="192" y="192" width="64" height="32" fill="${hex(P.butter)}"/>
    ${text(224, 214, '시장동 B', 15, hex(P.charcoal))}
    <rect x="128" y="224" width="128" height="32" fill="${hex(P.ivory)}"/>
    ${text(192, 245, '09:00–20:00', 17, hex(P.charcoal))}
  </svg>`;
  await texture('market goods and notices atlas', drawing(atlas, 256, 256));
  await texture('Korean market nameboard', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="${hex(P.teal, .63)}"/>
    <rect x="6" y="6" width="500" height="116" rx="8" fill="none" stroke="${hex(P.butter)}" stroke-width="3"/>
    <g transform="translate(24,26)" stroke="${hex(P.ivory)}" fill="none" stroke-width="4" stroke-linejoin="round">
      <path d="M0 25L10 1h49l11 24z M5 28v39h60V28 M15 67V45h20v22 M43 43h14v13"/>
      <path d="M17 2l-4 22M32 2v22M47 2l5 22"/>
    </g>
    ${text(292, 74, '전통시장', 64, hex(P.ivory), 'font-weight="bold"')}
    ${text(292, 108, '시장동 B · 우리 동네 장터', 22, hex(P.butter))}
  </svg>`, 512, 128));

  for (const [name, c] of Object.entries({ ivory: P.ivory, sage: P.sage, mint: P.mint, teal: P.teal,
    navy: P.navy, steel: P.steel, charcoal: P.charcoal, stone: P.warmGrey, clay: P.clay,
    leaf: P.sage, butter: P.butter, peach: P.peach, blush: P.blush, brass: P.brass, sand: P.sand })) solid(name, c);
  solid('deep green', P.teal, .65);
  solid('leaf shadow', P.sage, .73);
  const wall = M['warm lime render'], roof = M['slate blue roof tiles'];
  const wood = M['oiled oak crates and joinery'], glass = M['opaque reflected glass'];
  const labels = M['market goods and notices atlas'];
  const { w, d, h } = row, front = 2.63, back = -3.99, eave = 3.98;
  const halfW = w / 2, halfD = d / 2, ex = row.entrance?.x ?? -.06;
  const hallW = w - .34, hallZ = (front + back) / 2;

  // Large hall with original lower shop wing projecting toward the street.
  box(M.stone, 0, .10, hallZ, w - .10, .20, front - back + .18, { uv: 2 });
  box(wall, 0, 2.08, hallZ, hallW, 3.80, front - back, { uv: 2.4, res: 1.1 });
  box(M.sand, 0, .30, hallZ, hallW + .025, .22, front - back + .025);
  const wingX = -1.72, wingW = 6.10, wingF = 3.74, wingBack = 2.12;
  box(M.stone, wingX, .09, (wingF + wingBack) / 2, wingW + .14, .18, wingF - wingBack + .12);
  box(wall, wingX, 1.28, (wingF + wingBack) / 2, wingW, 2.20, wingF - wingBack, { uv: 1.8, res: 1.0 });
  box(M.sage, wingX, .35, wingF + .018, wingW, .32, .045);
  box(wood, wingX, 2.40, 2.99, wingW + .26, .15, 2.08, { uv: 1.4 });
  box(M.sage, wingX, 2.50, 2.94, wingW + .18, .08, 1.94);
  for (const side of [-1, 1]) box(M.ivory, wingX + side * (wingW / 2 + .06), 2.56, 2.95, .08, .18, 2.02);

  // The long shallow gable and ridge stay exactly within the catalog height.
  const roofD = 7.10, roofZ = -.765, rise = h - eave - .04;
  prism(roof, wall, 0, eave, roofZ, w - .002, roofD, rise, { ridge: 'x', slab: .08, uv: 2.8, res: 0 });
  roundedBox(M.navy, 0, h - .04, roofZ, w, .08, .14, .025, { seg: 1, res: 20 });
  for (const z of [roofZ + roofD / 2, -halfD + .045]) {
    box(M.navy, 0, eave - .05, z, w - .025, .13, .09);
  }
  for (const x of [-1.72, 1.72]) {
    for (const side of [-1, 1]) {
      const slope = box(M.navy, 0, 0, 0, .035, .025, Math.hypot(roofD / 2, rise));
      transform(slope, { rotX: side * Math.atan2(rise, roofD / 2) * 180 / Math.PI,
        move: [x, eave + rise / 2 + .027, roofZ + side * roofD / 4] });
    }
  }

  const face = (f) => {
    const alongZ = f.endsWith('x'), sign = f.startsWith('-') ? -1 : 1;
    const at = alongZ ? hallW / 2 : f === '+z' ? front : -back;
    const pos = (u, y, off) => alongZ ? [sign * (at + off), y, -sign * u] : [sign * u, y, sign * (at + off)];
    return {
      box(mat, u, y, off, width, height, depth) { const p = pos(u, y, off); return box(mat, ...p, alongZ ? depth : width, height, alongZ ? width : depth); },
      dec(mat, u, y, off, width, height) { return decal(mat, ...pos(u, y, off), width, height, f); },
      pos,
    };
  };
  function windowAt(f, u, y, width, height) {
    const a = face(f);
    a.box(M.navy, u, y, .015, width + .14, height + .14, .04);
    a.dec(glass, u, y, .041, width, height);
    for (const s of [-1, 1]) {
      a.box(M.ivory, u + s * (width / 2 + .022), y, .065, .065, height + .10, .07);
      a.box(M.ivory, u, y + s * (height / 2 + .022), .065, width + .10, .065, .07);
    }
    a.box(M.ivory, u, y, .075, .045, height, .045);
    a.box(M.ivory, u, y - .09, .075, width, .035, .045);
    a.box(M.stone, u, y - height / 2 - .09, .07, width + .23, .07, .20);
  }

  // Two stocked shop windows in the projecting wing; the door aligns with the navigation entrance.
  for (const [i, x] of [-3.69, -2.10].entries()) {
    const width = 1.31, height = 1.29, y = 1.28;
    box(M.navy, x, y, wingF + .022, width + .15, height + .16, .055);
    decal(glass, x, y, wingF + .053, width, height, '+z');
    atlasPanel(labels, [i * 128, 0, 128, 128], x, y, wingF + .055, width, height);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * (width / 2 + .025), y, wingF + .08, .07, height + .13, .08);
      box(M.ivory, x, y + s * (height / 2 + .025), wingF + .08, width + .12, .07, .08);
    }
    box(M.ivory, x, y, wingF + .09, .045, height, .065);
    box(M.ivory, x, 1.25, wingF + .09, width, .045, .065);
    box(M.stone, x, .55, wingF + .09, width + .23, .07, .23);
    box(M.steel, x, 2.10, wingF + .09, width + .15, .15, .15);
    box(M.charcoal, x, 2.055, wingF + .17, width - .06, .025, .02);
  }

  // Recessed glazed entrance, kick plate, push bar, opening notice, two grounded steps and warm lamp.
  box(M.navy, ex, 1.23, wingF + .028, 1.31, 2.13, .07);
  box(M['deep green'], ex, 1.21, wingF + .070, 1.13, 2.04, .055);
  for (const s of [-1, 1]) box(M.ivory, ex + s * .62, 1.23, wingF + .10, .09, 2.19, .11);
  box(M.ivory, ex, 2.30, wingF + .10, 1.33, .095, .11);
  decal(glass, ex, 1.45, wingF + .100, .93, 1.21, '+z');
  box(M.teal, ex, 1.45, wingF + .115, .055, 1.25, .03);
  box(M.teal, ex, .83, wingF + .115, 1.01, .06, .035);
  box(M.steel, ex, .40, wingF + .11, .97, .23, .025);
  box(M.brass, ex + .17, 1.06, wingF + .16, .64, .045, .055);
  for (const x of [ex - .11, ex + .45]) box(M.brass, x, 1.06, wingF + .13, .04, .06, .08);
  atlasPanel(labels, [0, 160, 128, 32], ex, 1.65, wingF + .125, .65, .19);
  atlasPanel(labels, [128, 224, 128, 32], ex, .65, wingF + .127, .78, .19);
  box(M.stone, ex, .04, 4.05845, 1.57, .08, .54);
  box(M.sand, ex, .12, 3.91, 1.39, .08, .40);
  for (const z of [3.82, 3.95, 4.08]) box(M.ivory, ex, .163, z, 1.23, .006, .012);
  box(M.navy, .94, 1.97, wingF + .07, .46, .20, .06);
  atlasPanel(labels, [128, 160, 128, 32], .94, 1.97, wingF + .102, .43, .16);
  box(M.charcoal, .94, 2.24, wingF + .09, .14, .23, .15);
  roundedBox(M.butter, .94, 2.24, wingF + .18, .115, .17, .08, .024, { seg: 1, res: 10 });

  // Cream-and-sage awning with actual slats, a valance, and short wall brackets.
  const awningW = wingW + .25, awningD = .63, awningX = wingX, awningZ = 3.99;
  for (let i = 0; i < 16; i++) {
    const x = awningX - awningW / 2 + (i + .5) * awningW / 16;
    const a = box(i % 2 ? M.ivory : M.sage, 0, 0, 0, awningW / 16 + .003, .035, awningD);
    transform(a, { rotX: 13, move: [x, 2.40, awningZ] });
    box(i % 2 ? M.ivory : M.sage, x, 2.265, 4.301, awningW / 16 + .003, .16, .045);
  }
  for (const x of [-4.55, .95]) box(M.steel, x, 2.30, 3.98, .045, .045, .49);

  // Large readable hall nameboard and a second sign on the old lower frontage.
  roundedBox(wood, -.06, 3.31, front + .105, 4.42, .91, .16, .04, { seg: 1, res: 10 });
  decal(M['Korean market nameboard'], -.06, 3.31, front + .187, 4.23, .77, '+z');
  for (const x of [-1.75, 1.63]) {
    box(M.charcoal, x, 3.83, front + .16, .065, .10, .27);
    box(M.butter, x, 3.77, front + .30, .20, .055, .12);
  }
  for (const x of [-3.80, -.90]) box(M['deep green'], x, 2.70, 3.70, .055, .45, .06);
  box(wood, -2.35, 2.77, 3.77, 3.55, .40, .10);
  atlasPanel(labels, [0, 128, 256, 32], -2.35, 2.77, 3.826, 3.36, .31);
  box(wood, 3.57, 3.30, front + .075, 1.14, .53, .09);
  atlasPanel(labels, [192, 192, 64, 32], 3.57, 3.30, front + .124, 1.02, .42);

  // The original open right-hand extension, with roof posts, struts and stall counter.
  for (const x of [1.60, 4.68]) {
    box(M.stone, x, .06, 3.80, .20, .12, .20);
    box(wood, x, 1.30, 3.80, .095, 2.48, .095);
    const brace = box(wood, 0, 0, 0, .06, .47, .06);
    transform(brace, { rotZ: x < 2 ? -37 : 37, move: [x + (x < 2 ? .14 : -.14), 2.40, 3.80] });
  }
  for (let i = 0; i < 8; i++) {
    const a = box(i % 2 ? M.ivory : M.sage, 0, 0, 0, .425, .055, 1.30);
    transform(a, { rotX: 9, move: [1.44 + (i + .5) * .425, 2.69, 3.25] });
  }
  box(wood, 3.14, 2.51, 3.90, 3.40, .15, .07);
  box(M.sage, 2.26, .47, 3.43, 1.30, .75, .65);
  box(wood, 2.26, .875, 3.43, 1.44, .10, .76);
  for (const x of [1.76, 2.26, 2.76]) box(M.ivory, x, .46, 3.765, .035, .65, .025);

  const pot = (x, z, k = 1) => {
    cylinder(M.clay, x, .15 * k, z, .17 * k, .30 * k, { seg: 8, res: 2 });
    cylinder(M.sand, x, .285 * k, z, .19 * k, .07 * k, { seg: 8, res: 2 });
    cylinder(M['leaf shadow'], x, .32 * k, z, .145 * k, .025 * k, { seg: 8, res: 2 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, px = x + Math.cos(a) * .07 * k, pz = z + Math.sin(a) * .07 * k;
      const leaf = box(i % 2 ? M.leaf : M['leaf shadow'], px, .46 * k, pz, .18 * k, .24 * k, .14 * k);
      transform(leaf, { rotZ: i % 2 ? 22 : -22, rotY: i * 45, about: [px, .36 * k, pz] });
    }
  };
  // Round the existing low-segment cylinder profile without adding any vertices.
  const produce = (material, x, y, z) => {
    const radius = .092, halfHeight = .085;
    const p = cylinder(material, x, y, z, radius, halfHeight * 2, { seg: 6, res: 2 });
    const rings = [[0, -1], [.70, -.70], [1, -.20], [1, .20], [.70, .70], [0, 1]];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const [r, height] = rings[Math.floor(i / 7)], angle = i % 7 / 6 * Math.PI * 2;
      const nx = Math.cos(angle) * r, ny = height * radius / halfHeight, nz = Math.sin(angle) * r;
      const length = Math.hypot(nx, ny, nz);
      p.positions.splice(i * 3, 3, x + nx * radius, y + height * halfHeight, z + nz * radius);
      p.normals.splice(i * 3, 3, nx / length, ny / length, nz / length);
    }
  };
  function crate(x, y, z, width = .69, depth = .37, kind = 'fruit') {
    const height = .28;
    box(wood, x, y + .035, z, width, .07, depth);
    for (const s of [-1, 1]) {
      for (const level of [.10, .225]) box(wood, x, y + level, z + s * depth / 2, width, .075, .035);
      box(wood, x + s * (width / 2 - .025), y + height / 2, z, .05, height, depth);
    }
    for (let i = 0; i < 4; i++) {
      const xx = x - width * .33 + i * width * .22;
      const color = kind === 'greens' ? M['leaf shadow'] : i % 2 ? M.butter : M.clay;
      produce(color, xx, y + .27, z);
      if (i === 1) box(M['leaf shadow'], xx + .012, y + .37, z, .075, .035, .045);
    }
    box(M.ivory, x + width * .20, y + .15, z + depth / 2 + .022, .18, .095, .014);
  }
  for (const [i, x] of [-4.12, -3.35, -2.58].entries()) {
    box(M.sand, x, .12, 4.04, .70, .24, .39);
    crate(x, .24, 4.04, .71, .38, i === 1 ? 'greens' : 'fruit');
  }
  crate(1.96, .925, 3.44, .58, .44, 'fruit');
  crate(2.60, .925, 3.44, .58, .44, 'greens');
  pot(-4.68, 4.05, .85); pot(4.63, 4.02, .95);

  // A slatted resting bench and a supported folding market board.
  for (const x of [3.42, 4.32]) {
    box(M['deep green'], x, .25, 3.63, .07, .50, .40);
    box(M['deep green'], x, .67, 3.48, .055, .55, .055);
  }
  for (let i = 0; i < 3; i++) box(wood, 3.87, .51, 3.48 + i * .12, 1.32, .065, .095);
  for (let i = 0; i < 2; i++) box(wood, 3.87, .73 + i * .14, 3.48, 1.32, .105, .06);
  for (const side of [-1, 1]) {
    const p = box(wood, 0, 0, 0, .61, .91, .055);
    transform(p, { rotX: -side * 11, move: [-1.16, .46, 4.04 + side * .08] });
  }
  const board = atlasPanel(labels, [0, 192, 128, 64], 0, 0, .032, .49, .66);
  transform(board, { rotX: -11, move: [-1.16, .51, 4.12] });
  box(M.brass, -1.16, .86, 4.04, .68, .045, .10);

  // Original three high side windows; a few matching windows make the rear useful too.
  for (const f of ['+x', '-x']) for (const u of [-1.30, .76, 2.80]) windowAt(f, u, 2.39, 1.14, .78);
  for (const u of [-3.03, 2.95]) windowAt('-z', u, 2.23, 1.41, .93);
  const rear = face('-z');
  rear.box(M.ivory, .10, 1.14, .045, 1.25, 2.18, .07);
  rear.box(M.teal, .10, 1.10, .095, 1.06, 2.05, .06);
  rear.dec(glass, .10, 1.55, .128, .79, .65);
  rear.box(M.steel, -.27, 1.03, .16, .045, .20, .06);
  rear.box(M.stone, .10, .055, .16, 1.45, .11, .25);
  rear.box(M.charcoal, .10, 2.43, .09, .30, .15, .16);
  rear.box(M.butter, .10, 2.40, .18, .22, .055, .09);

  // Bracketed outdoor condenser, visible fan grille, meters, waste sorting and drain hardware.
  rear.box(M.ivory, -1.70, 1.49, .15, 1.10, .65, .27);
  const fan = rear.pos(-1.91, 1.49, .297);
  cylinder(M.charcoal, ...fan, .23, .023, { axis: 'z', seg: 10, res: 2 });
  cylinder(M.steel, ...rear.pos(-1.91, 1.49, .314), .05, .027, { axis: 'z', seg: 8, res: 2 });
  for (const u of [-2.07, -1.91, -1.75]) rear.box(M.steel, u, 1.49, .324, .022, .40, .018);
  for (let i = 0; i < 4; i++) rear.box(M.steel, -1.39, 1.31 + i * .115, .292, .22, .03, .02);
  for (const u of [-2.09, -1.33]) rear.box(M.steel, u, 1.12, .13, .06, .08, .28);
  rear.box(M.steel, -1.70, 1.10, .11, 1.17, .055, .06);
  rear.box(M.sand, -1.08, .70, .035, .045, 1.20, .07);
  rear.box(M.sand, -1.15, 1.28, .035, .22, .045, .07);
  rear.box(M.sand, -3.94, 1.42, .08, .41, .64, .15);
  rear.box(M.steel, -3.94, 1.52, .164, .28, .16, .025);
  rear.box(M.charcoal, -3.94, 1.52, .18, .17, .075, .012);
  rear.box(M.steel, -3.94, .66, .05, .036, .90, .06);
  for (const [i, x] of [3.69, 4.17].entries()) {
    box(i ? M.sage : M.steel, x, .33, 2.99, .37, .57, .39);
    box(M.charcoal, x, .65, 2.99, .41, .07, .43);
    box(M.charcoal, x, .16, 3.20, .08, .14, .04);
    atlasPanel(labels, [128, 192, 64, 32], x, .44, 3.191, .28, .14);
  }
  for (const [x, z] of [[-4.89, -4.13], [4.89, -4.13], [4.89, 2.75]]) {
    const rearPipe = z < 0;
    cylinder(M.steel, x, 1.98, z, .040, 3.80, { seg: 8, res: 5 });
    cylinder(M.steel, x, .13, z + (rearPipe ? -.035 : .035), .043, .16, { axis: 'z', seg: 8, res: 5 });
    for (const y of [.49, 2.0, 3.48]) box(M.navy, x, y, rearPipe ? -4.06 : 2.69, .105, .045, .24);
    if (rearPipe) cylinder(M.steel, x, 3.89, -4.21, .040, .18, { axis: 'z', seg: 8, res: 5 });
    box(M.charcoal, x, .015, rearPipe ? -4.21 : 2.85, .24, .03, .18);
  }
  for (const x of [-3.18, 3.18]) {
    const z = -2.72, surface = eave + rise * (1 - Math.abs(z - roofZ) / (roofD / 2));
    const flashing = box(M.navy, 0, 0, 0, .47, .045, .47);
    transform(flashing, { rotX: -Math.atan2(rise, roofD / 2) * 180 / Math.PI, move: [x, surface + .023, z] });
    cylinder(M.steel, x, surface + .16, z, .105, .30, { seg: 8, res: 2 });
    cylinder(M.charcoal, x, surface + .28, z, .14, .06, { seg: 8, res: 2 });
    box(M.steel, x, surface + .33, z, .38, .055, .35);
  }
  return { materials, textures, bake: { rays: 48, far: .70, strength: .39 } };
}
