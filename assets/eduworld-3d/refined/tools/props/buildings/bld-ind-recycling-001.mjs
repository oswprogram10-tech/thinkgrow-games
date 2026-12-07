// Preserve the original two-storey block, stepped roof, triangular emblem and three sorting silos.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, paintTexture, glassTexture, drawing } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const color = (c) => [...c.map((v) => v / 255), 1];
const soft = { seg: 1, res: 20, uv: 1 };
const pipe = { seg: 8, res: 20 };
const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, hex(value)]));

function beam(material, a, b, thickness, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const part = box(material, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), depth);
  const lenXZ = Math.hypot(dx, dz);
  transform(part, { rotZ: -Math.atan2(lenXZ, dy) * 180 / Math.PI });
  transform(part, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI });
  transform(part, { move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

function region(material, x, y, z, w, h, rect, facing = '+z', atlas = [512, 256]) {
  const part = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((t, i) => i % 2 ? (v + t * rh) / atlas[1] : (u + t * rw) / atlas[0]);
  return part;
}

function taperedCap(material, x, y, z, radius, height) {
  const topRadius = radius * .27;
  const part = cylinder(material, x, y, z, radius, height, { seg: 12, res: 20 });
  const slope = (radius - topRadius) / height, normalLength = Math.hypot(1, slope);
  for (let i = 0; i < part.positions.length; i += 3) {
    const fraction = (part.positions[i + 1] - y + height / 2) / height;
    const scale = (radius + (topRadius - radius) * fraction) / radius;
    part.positions[i] = x + (part.positions[i] - x) * scale;
    part.positions[i + 2] = z + (part.positions[i + 2] - z) * scale;
    if (Math.abs(part.normals[i + 1]) < .01) {
      part.normals[i] /= normalLength;
      part.normals[i + 1] = slope / normalLength;
      part.normals[i + 2] /= normalLength;
    }
  }
  return part;
}

async function signs() {
  const text = (x, y, size, value, fill = C.navy) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="104" rx="12" fill="${C.ivory}" stroke="${C.teal}" stroke-width="7"/>
    <circle cx="60" cy="56" r="36" fill="${C.mint}"/>
    <path d="M60 28L84 70H36Z" fill="none" stroke="${C.teal}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M58 26L66 40L51 39M86 69L70 70L78 56M35 73L43 59L49 73" fill="none" stroke="${C.teal}" stroke-width="5"/>
    ${text(300, 48, 33, '자원순환')}${text(300, 89, 36, '리사이클링 센터')}
    ${[C.sky, C.butter, C.mint].map((fill, i) => `<rect x="${i * 170}" y="116" width="168" height="56" rx="7" fill="${fill}"/>`).join('')}
    ${text(84, 154, 29, '종이')}${text(254, 153, 25, '플라스틱')}${text(424, 154, 27, '캔 · 유리')}
    <rect x="0" y="176" width="190" height="80" fill="${C.mint}"/>
    ${text(95, 207, 22, '다시 쓰는')}${text(95, 238, 23, '우리 동네')}
    <rect x="194" y="176" width="124" height="80" rx="6" fill="${C.cream}"/>
    ${text(256, 208, 25, '운영중', C.teal)}${text(256, 239, 16, '09:00–18:00')}
    <rect x="324" y="176" width="78" height="80" rx="7" fill="${C.navy}"/>
    ${text(363, 221, 28, '12-3', C.ivory)}
    <rect x="408" y="176" width="104" height="80" fill="${C.cream}"/>
    ${text(460, 209, 20, '자원 회수')}${text(460, 239, 19, '분리배출')}
  </svg>`, 512, 256);
}

async function roomDrawing() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.sky}"/>
    <path d="M0 0H256V80L0 150Z" fill="${C.ivory}" opacity=".28"/>
    <path d="M17 0V256M239 0V256" stroke="${C.cream}" stroke-width="18"/>
    <rect x="33" y="92" width="190" height="15" fill="${C.sand}"/>
    <rect x="33" y="201" width="190" height="16" fill="${C.sand}"/>
    <path d="M38 104V245M218 104V245" stroke="${C.navy}" stroke-width="7"/>
    <rect x="45" y="44" width="57" height="47" rx="3" fill="${C.peach}"/>
    <path d="M52 56H94M73 45V91" stroke="${C.cream}" stroke-width="5"/>
    <rect x="113" y="58" width="41" height="33" fill="${C.butter}"/>
    <rect x="163" y="31" width="34" height="60" rx="6" fill="${C.teal}"/>
    <rect x="173" y="23" width="14" height="12" fill="${C.navy}"/>
    <rect x="48" y="151" width="65" height="49" fill="${C.cream}"/>
    <path d="M52 165H108M52 174H108M52 182H108" stroke="${C.warmGrey}" stroke-width="4"/>
    <rect x="126" y="161" width="27" height="40" rx="5" fill="${C.mint}"/>
    <rect x="164" y="142" width="34" height="59" rx="5" fill="${C.teal}"/>
    <path d="M28 25L151 148M101 0L226 125" stroke="${C.white}" stroke-width="7" opacity=".35"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const M = { render: 0, brick: 1, ivory: 2, teal: 3, mint: 4, sky: 5, butter: 6, navy: 7, steel: 8, concrete: 9, glass: 10, sign: 11, room: 12, oak: 13, clay: 14, sage: 15, light: 16 };
  const materials = [
    { name: 'Warm mineral render', texture: 0 },
    { name: 'Sand brick plinth', texture: 1 },
    ...[['ivory', P.ivory], ['teal', P.teal], ['mint', P.mint], ['sky', P.sky], ['butter', P.butter], ['navy', P.navy], ['steel', P.steel], ['concrete', P.warmGrey]].map(([name, c]) => ({ name, texture: 2, color: color(c) })),
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Korean center signs', texture: 4 },
    { name: 'Reuse goods behind glass', texture: 5 },
    ...[['Reclaimed oak', WOODS.oak.base], ['Terracotta pots', P.clay], ['Sage leaves', P.sage], ['Warm entrance light', P.butter]].map(([name, c]) => ({ name, texture: 2, color: color(c) })),
  ];

  // An exact footprint, on the ground; the front entrance remains at (0, +2.45).
  roundedBox(M.concrete, 0, .04, 0, row.w, .08, row.d, .035, soft);
  box(M.sage, 0, .09, 0, row.w - .14, .02, row.d - .14);
  box(M.ivory, 0, .12, 0, row.w - .27, .04, row.d - .27);
  box(M.render, -.55, 1.19, -.35, 3.15, 2.10, 3.30, { res: .85, uv: 1.6 });
  box(M.render, -.55, 2.97, -.35, 3.15, 1.46, 3.30, { res: .85, uv: 1.6 });
  box(M.brick, -.55, .43, -.35, 3.19, .57, 3.34, { uv: 1.7 });
  box(M.teal, -.55, 2.19, -.35, 3.23, .10, 3.38);
  box(M.ivory, -.55, 2.26, -.35, 3.22, .05, 3.37);
  roundedBox(M.teal, -.55, 3.72, -.35, 3.48, .18, 3.62, .045, soft);
  roundedBox(M.mint, -.55, 3.88, -.35, 3.22, .18, 3.36, .04, soft);
  box(M.teal, -.55, 3.99, -.35, 2.98, .09, 3.12);
  box(M.sky, -.55, 4.045, -.35, 2.71, .05, 2.85);

  function window(x, y, z, w, h, facing = '+z', goods = false) {
    const side = facing.endsWith('x'), sign = facing[0] === '-' ? -1 : 1;
    const at = (u, v, out, a, b, d, mat) => side
      ? box(mat, x + out * sign, y + v, z - u * sign, d, b, a)
      : box(mat, x + u * sign, y + v, z + out * sign, a, b, d);
    at(0, 0, 0, w + .13, h + .12, .065, M.navy);
    const plane = side ? [x + .04 * sign, y, z] : [x, y, z + .04 * sign];
    decal(M.glass, ...plane, w, h, facing);
    if (goods) region(M.room, ...(side ? [x + .044 * sign, y, z] : [x, y, z + .044 * sign]), w - .05, h - .05, [0, 0, 256, 256], facing, [256, 256]);
    for (const u of [-w / 2, w / 2]) at(u, 0, .06, .045, h + .06, .055, M.ivory);
    for (const v of [-h / 2, h / 2]) at(0, v, .06, w, .045, .055, M.ivory);
    at(0, 0, .065, .033, h, .055, M.ivory);
    at(0, -h / 2 - .065, .075, w + .22, .08, .21, M.ivory);
  }
  for (const x of [-1.58, -.55, .48]) window(x, 3.21, 1.33, .69, .71, '+z', x < 0);
  window(-1.43, 1.40, 1.34, 1.00, .92, '+z', true);
  for (const x of [-1.42, .15]) window(x, 3.15, -2.03, .87, .77, '-z', x > 0);
  for (const z of [-1.07, .42]) window(-2.155, 3.15, z, .85, .77, '-x', z > 0);
  window(-2.155, 1.39, .40, .94, .86, '-x', true);

  // The shallow front lobby makes the catalog's central entrance unambiguous.
  box(M.render, 0, 1.18, 1.82, 1.16, 2.08, 1.16);
  box(M.brick, 0, .37, 1.82, 1.19, .46, 1.17, { uv: 1.7 });
  roundedBox(M.teal, 0, 2.24, 1.82, 1.42, .13, 1.24, .04, soft);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.mint, -.54 + i * .18, 2.309, 1.82, .12, .009, 1.10);
  box(M.ivory, 0, 2.17, 2.34, 1.29, .08, .13);
  box(M.navy, 0, 1.19, 2.422, 1.04, 1.97, .036);
  decal(M.glass, 0, 1.20, row.entrance.z - .003, .87, 1.80, '+z');
  for (const x of [-.48, .48]) box(M.ivory, x, 1.19, 2.43, .065, 1.97, .04);
  for (const y of [.25, 2.14]) box(M.ivory, 0, y, 2.43, 1.02, .07, .04);
  box(M.teal, 0, .51, 2.433, .87, .40, .03);
  box(M.ivory, 0, 1.09, 2.437, .84, .055, .025);
  box(M.steel, .31, 1.20, 2.438, .038, .31, .024);
  box(M.concrete, 0, .16, 2.24, 1.25, .08, .42);
  box(M.ivory, 0, .205, 2.29, 1.08, .03, .30);
  region(M.sign, 0, 1.62, 2.45, .39, .25, [194, 176, 124, 80]);
  box(M.navy, .66, 1.88, 2.05, .16, .22, .12);
  box(M.light, .66, 1.88, 2.123, .11, .14, .035);
  region(M.sign, -.40, 2.055, 2.45, .17, .15, [324, 176, 78, 80]);

  roundedBox(M.teal, -.55, 2.67, 1.385, 3.11, .63, .14, .05, soft);
  region(M.sign, -.55, 2.67, 1.462, 2.98, .57, [0, 0, 512, 112]);

  // The original's recognizable green/yellow/blue silos, now with service bands and label plates.
  const silos = [{ z: 1.03, h: 3.22, mat: M.teal, label: 340 }, { z: -.20, h: 3.64, mat: M.butter, label: 170 }, { z: -1.43, h: 4.00, mat: M.navy, label: 0 }];
  for (const s of silos) {
    cylinder(M.concrete, 1.79, .23, s.z, .47, .18, { seg: 12, res: 20 });
    cylinder(s.mat, 1.79, (.32 + s.h - .18) / 2, s.z, .425, s.h - .50, { seg: 12, res: 20 });
    cylinder(M.ivory, 1.79, .37, s.z, .445, .09, { seg: 12, res: 20 });
    cylinder(M.ivory, 1.79, s.h - .23, s.z, .444, .09, { seg: 12, res: 20 });
    taperedCap(M.ivory, 1.79, s.h - .08, s.z, .445, .24);
    cylinder(M.ivory, 1.79, s.h + .055, s.z, .12, .035, pipe);
    box(M.teal, 1.79, .90, s.z + .416, .32, .35, .045);
    box(M.navy, 1.79, 1.00, s.z + .445, .22, .08, .018);
    region(M.sign, 1.79, 1.63, s.z + .427, .57, .19, [s.label, 116, 168, 56]);
    for (const y of [.53, s.h - .43]) box(M.steel, 2.216, y, s.z, .04, .07, .20);
    box(M.steel, 1.20, .59, s.z, .40, .10, .11);
  }

  // Rooftop recycling triangle, at exactly the original total height.
  box(M.navy, -.55, 4.17, -.35, .51, .20, .37);
  const vertices = [[-1.22, 4.34, -.35], [-.55, 5.31, -.35], [.12, 4.34, -.35]];
  const emblem = vertices.map((a, i) => beam(M.teal, a, vertices[(i + 1) % 3], .13, .16));
  const top = Math.max(...emblem.map((part) => part.box.max[1]));
  for (const part of emblem) transform(part, { move: [0, row.h - top, 0] });
  // A chevron on each side completes the clockwise recycling loop.
  for (let i = 0; i < 3; i++) {
    const a = vertices[i], b = vertices[(i + 1) % 3];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const tip = [a[0] + dx * .62, a[1] + dy * .62 + row.h - top, -.251];
    for (const s of [-1, 1]) beam(M.ivory,
      [tip[0] - dx / len * .18 - dy / len * .09 * s, tip[1] - dy / len * .18 + dx / len * .09 * s, tip[2]],
      tip, .045, .025);
  }
  cylinder(M.steel, .38, 4.20, -1.23, .13, .26, pipe);
  cylinder(M.navy, .38, 4.345, -1.23, .19, .06, pipe);

  // Labeled neighborhood drop-off bins, kept clear of the central door.
  for (const [i, mat] of [M.sky, M.butter, M.mint].entries()) {
    const x = -1.90 + i * .53;
    box(M.concrete, x, .18, 1.89, .46, .08, .46);
    roundedBox(mat, x, .63, 1.88, .44, .82, .44, .035, soft);
    roundedBox(M.ivory, x, 1.055, 1.88, .47, .07, .47, .025, soft);
    box(M.navy, x, .91, 2.109, .28, .115, .018);
    region(M.sign, x, .66, 2.109, .38, .14, [i * 170, 116, 168, 56]);
    box(M.steel, x, .29, 2.111, .14, .035, .018);
  }
  // A compact stack of return crates recalls the original front-left street prop.
  for (const [x, y, mat] of [[-2.30, .28, M.mint], [-2.27, .56, M.butter]]) {
    box(mat, x, y, 1.90, .35, .28, .39);
    box(M.navy, x, y + .055, 2.102, .19, .045, .012);
    for (const sy of [-1, 1]) box(M.ivory, x, y + sy * .11, 2.105, .33, .023, .014);
  }

  // Reclaimed-wood bench and small planted corners.
  for (const x of [.76, 1.22]) for (const z of [1.84, 2.13]) box(M.navy, x, .30, z, .055, .32, .055);
  for (const z of [1.84, 1.98, 2.12]) box(M.oak, .99, .48, z, .69, .07, .105);
  for (const x of [.76, 1.22]) box(M.navy, x, .64, 1.81, .045, .47, .045);
  for (const y of [.69, .84]) box(M.oak, .99, y, 1.785, .69, .105, .05);
  function planter(x, z, scale = 1) {
    cylinder(M.clay, x, .14 + .15 * scale, z, .18 * scale, .30 * scale, pipe);
    cylinder(M.ivory, x, .14 + .30 * scale, z, .195 * scale, .05 * scale, pipe);
    cylinder(M.navy, x, .14 + .33 * scale, z, .15 * scale, .02, pipe);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      beam(M.sage, [x, .32 * scale + .14, z], [x + Math.cos(a) * .19 * scale, .75 * scale + .14 - (i % 2) * .09, z + Math.sin(a) * .19 * scale], .12 * scale, .065 * scale);
    }
  }
  planter(1.66, 2.04, .85);
  planter(-2.31, .82, .80);

  // A rear service entrance, sorting reminder, drainpipe, and bracketed AC condenser.
  box(M.navy, .18, 1.10, -2.033, .88, 1.90, .055);
  box(M.teal, .18, 1.10, -2.07, .77, 1.78, .035);
  box(M.steel, -.07, 1.03, -2.101, .035, .23, .025);
  box(M.concrete, .18, .18, -2.18, 1.02, .08, .28);
  region(M.sign, .18, 1.61, -2.094, .56, .36, [408, 176, 104, 80], '-z');
  roundedBox(M.teal, -1.29, 1.43, -2.055, .85, .65, .07, .035, soft);
  region(M.sign, -1.29, 1.43, -2.094, .73, .53, [0, 176, 190, 80], '-z');
  box(M.navy, -1.29, 2.00, -2.045, .74, .27, .06);
  for (let i = 0; i < 4; i++) box(M.ivory, -1.29, 1.91 + i * .06, -2.083, .67, .025, .035);
  cylinder(M.teal, -2.245, 1.92, -1.80, .038, 3.48, pipe);
  box(M.teal, -2.23, 3.62, -.35, .08, .09, 3.18);
  for (const y of [.58, 1.87, 3.18]) box(M.steel, -2.243, y, -1.80, .115, .06, .11);
  for (const z of [-1.47, -.90]) box(M.steel, -2.31, 1.02, z, .39, .07, .065);
  roundedBox(M.ivory, -2.31, 1.36, -1.18, .34, .55, .84, .035, soft);
  cylinder(M.navy, -2.489, 1.37, -1.12, .205, .018, { axis: 'x', seg: 12, res: 20 });
  cylinder(M.steel, -2.504, 1.37, -1.12, .16, .019, { axis: 'x', seg: 12, res: 20 });
  for (let i = -2; i <= 2; i++) box(M.ivory, -2.519, 1.37 + i * .063, -1.12, .015, .018, .36);
  box(M.steel, -2.235, 1.00, -1.65, .06, .41, .06);

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await brickTexture(P.sand, { size: 256, rows: 9, mortar: P.ivory }),
      await paintTexture(P.white, { size: 128, chips: .996, under: P.steel }),
      await glassTexture({ size: 128, tint: P.sky, curtain: P.cream }),
      await signs(),
      await roomDrawing(),
    ],
    bake: { rays: 48, far: 1.2, strength: .45 },
  };
}
