// Two-storey control house, three-channel gravity dam, turbine emblem and radio mast.
// Keep the original silhouette, with the catalog entrance centred on the +z edge.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, metalTexture,
  glassTexture, drawing } from '../../style.mjs';

const M = { wall: 0, stone: 1, metal: 2, glass: 3, sign: 4, art: 5,
  navy: 6, teal: 7, mint: 8, butter: 9, clay: 10, ivory: 11,
  sage: 12, wood: 13, brass: 14, dark: 15, sky: 16 };
const rgb = c => `rgb(${c.join(',')})`;
const color = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 5 };
const tube = { seg: 8, res: 5 };

function patch(x, y, z, w, h, rect, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect.map(n => n / 256);
  part.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return part;
}

function windowAt(x, y, z, w, h, facing = '+z', room = false) {
  // Construct in the +z plane, then turn the whole assembly for side / rear windows.
  const parts = [];
  parts.push(box(M.navy, 0, 0, 0, w + .14, h + .14, .075));
  parts.push(decal(M.glass, 0, 0, .040, w, h, '+z'));
  if (room) parts.push(patch(0, -.055, .043, w * .82, h * .68, [0, 0, 256, 128]));
  for (const sx of [-1, 1]) parts.push(box(M.ivory, sx * (w / 2 + .024), 0, .052, .045, h + .12, .045));
  for (const sy of [-1, 1]) parts.push(box(M.ivory, 0, sy * (h / 2 + .023), .052, w + .14, .045, .045));
  parts.push(box(M.ivory, 0, 0, .065, .042, h, .035));
  parts.push(box(M.stone, 0, -h / 2 - .09, facing === '-x' ? .035 : .08,
    w + .24, .085, facing === '-x' ? .11 : .22));
  const rotY = facing === '-z' ? 180 : facing === '-x' ? -90 : facing === '+x' ? 90 : 0;
  for (const part of parts) transform(part, { rotY, move: [x, y, z] });
}

function slope(material, x, width, bottomY, topY, offset = 0, thickness = .025) {
  const zAt = y => 1.72 - (y - .20) / 3.75 * 2.30;
  const lowZ = zAt(bottomY) + offset, highZ = zAt(topY) + offset;
  const part = box(material, 0, 0, 0, width, Math.hypot(topY - bottomY, highZ - lowZ), thickness);
  return transform(part, { rotX: Math.atan2(highZ - lowZ, topY - bottomY) * 180 / Math.PI,
    move: [x, (bottomY + topY) / 2, (lowZ + highZ) / 2] });
}

function ripple(x, y, width) {
  // A small continuous wave follows the inclined water surface, rather than road-like dashes.
  const tilt = -Math.atan2(2.30, 3.75);
  for (let i = 0; i < 4; i++) {
    const x0 = (i / 4 - .5) * width, x1 = ((i + 1) / 4 - .5) * width;
    const v0 = Math.sin(i * Math.PI / 2) * .026;
    const v1 = Math.sin((i + 1) * Math.PI / 2) * .026;
    const part = box(M.ivory, 0, 0, 0, Math.hypot(x1 - x0, v1 - v0) + .004, .013, .009);
    transform(part, { rotZ: Math.atan2(v1 - v0, x1 - x0) * 180 / Math.PI });
    transform(part, { rotX: tilt * 180 / Math.PI,
      move: [x + (x0 + x1) / 2, y + (v0 + v1) / 2 * Math.cos(tilt),
        1.72 - (y - .20) / 3.75 * 2.30 + .078 + (v0 + v1) / 2 * Math.sin(tilt)] });
  }
}

function plant(x, z, size = 1) {
  cylinder(M.clay, x, .12 + .15 * size, z, .18 * size, .30 * size, tube);
  cylinder(M.ivory, x, .12 + .295 * size, z, .194 * size, .055 * size, tube);
  cylinder(M.dark, x, .12 + .325 * size, z, .15 * size, .018, tube);
  box(M.sage, x, .12 + .51 * size, z, .035, .40 * size, .035);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const leaf = box(i % 2 ? M.mint : M.sage, 0, 0, 0, .13 * size, .26 * size, .07 * size);
    transform(leaf, { rotZ: i % 2 ? 29 : -29, rotY: i * 90,
      move: [x + Math.cos(a) * .075 * size, .12 + (.53 + (i % 2) * .11) * size, z + Math.sin(a) * .075 * size] });
  }
}

function serviceBox(x, y, z) {
  roundedBox(M.ivory, x, y, z, .56, .70, .16, .035, soft);
  for (let i = 0; i < 5; i++) box(M.metal, x, y - .17 + i * .055, z - .089, .36, .018, .018);
  box(M.navy, x + .19, y + .14, z - .09, .025, .11, .024);
  patch(x, y + .19, z - .094, .33, .15, [128, 192, 128, 64], '-z');
}

export default async function make(row) {
  // Full catalog footprint, with all street props and thresholds inside it.
  roundedBox(M.stone, 0, .06, 0, row.w, .12, row.d, .045, soft);
  box(M.ivory, 0, .14, -.03, 5.10, .04, 4.70);
  for (const x of [-1.85, -.95, -.05]) box(M.stone, x, .163, 2.12, .018, .006, .50);

  // The same low, flat-roofed two-storey wing as the original.
  box(M.wall, -1, 1.80, -.20, 3.00, 3.28, 3.60, { uv: 2, res: .85 });
  box(M.stone, -1, .28, -.20, 3.04, .24, 3.64);
  box(M.clay, -1, 2.29, -.20, 3.055, .12, 3.65);
  roundedBox(M.navy, -1, 3.49, -.20, 3.23, .16, 3.84, .035, soft);
  box(M.stone, -1, 3.59, -.20, 2.98, .055, 3.57);
  // Roof coping and a rear maintenance parapet.
  box(M.ivory, -1, 3.66, -1.98, 3.02, .14, .09);
  box(M.ivory, -2.46, 3.66, -.20, .09, .14, 3.47);
  box(M.metal, -1, 3.565, 1.697, 3.17, .065, .065);

  windowAt(-1.53, 1.15, 1.625, 1.10, 1.12, '+z', true);
  windowAt(-1.72, 2.99, 1.625, .84, .75, '+z', true);
  windowAt(-.43, 2.99, 1.625, .84, .75, '+z', true);
  windowAt(-2.515, 2.96, .55, 1.05, .80, '-x', true);
  windowAt(-2.515, 1.35, .60, .90, 1.00, '-x');
  windowAt(-1.63, 2.97, -2.025, .91, .78, '-z', true);
  windowAt(-.39, 2.97, -2.025, .91, .78, '-z', true);
  windowAt(-1.75, 1.36, -2.025, .65, .93, '-z');

  // Recesses and jambs define a centred entrance, with the door's outer face z = 2.45.
  box(M.wall, 0, 1.24, 1.985, 1.04, 2.16, .77);
  box(M.stone, 0, .205, 2.13, 1.22, .09, .64);
  box(M.stone, 0, .29, 2.165, 1.08, .08, .57);
  box(M.navy, 0, 1.285, 2.399, .91, 1.91, .098);
  decal(M.glass, 0, 1.39, 2.449, .72, 1.50, '+z');
  box(M.teal, 0, .53, 2.445, .75, .33, .009);
  for (const x of [-.43, .43]) box(M.ivory, x, 1.30, 2.414, .065, 2.01, .072);
  box(M.ivory, 0, 2.285, 2.414, .92, .065, .072);
  box(M.brass, .24, 1.27, 2.445, .035, .32, .01);
  box(M.brass, 0, 1.15, 2.445, .57, .035, .01);
  roundedBox(M.teal, -1, 2.45, 2.025, 3.20, .12, .85, .035, soft);
  for (const x of [-2.42, -1.94, -1.46, -.98, -.50, -.02, .46])
    box(M.ivory, x, 2.513, 2.025, .10, .006, .77);
  box(M.ivory, 0, 2.332, 2.30, .68, .03, .17);
  for (const x of [-.46, .46]) box(M.navy, x, 2.28, 1.90, .045, .18, .43);
  patch(-.39, 1.89, 2.4498, .18, .16, [0, 128, 128, 64]);
  patch(0, 1.64, 2.4498, .50, .20, [128, 128, 128, 64]);
  // Cream lit lens under a shield: a visible, attached entrance light.
  box(M.navy, .37, 2.18, 2.438, .17, .15, .024);
  box(M.butter, .37, 2.155, 2.442, .12, .075, .012);

  roundedBox(M.navy, -1.52, 2.15, 2.36, 1.98, .54, .16, .035, soft);
  decal(M.sign, -1.52, 2.15, 2.442, 1.91, .49, '+z');
  for (const x of [-2.37, -.68]) box(M.navy, x, 2.31, 1.97, .045, .25, .72);

  // Solid gravity dam, tapered in z: the inclined front stays one continuous surface.
  const dam = box(M.stone, 1.57, 2.075, -.13, 2.02, 3.75, 3.70, { uv: 2, res: .85 });
  for (let i = 0; i < dam.positions.length; i += 3) {
    const y = dam.positions[i + 1];
    const across = (dam.positions[i + 2] + 1.98) / 3.70;
    dam.positions[i + 2] -= across * (y - .20) / 3.75 * 2.30;
    if (dam.normals[i + 2] > .9) {
      dam.normals[i + 1] = 2.30 / Math.hypot(3.75, 2.30);
      dam.normals[i + 2] = 3.75 / Math.hypot(3.75, 2.30);
    }
  }
  for (const x of [.94, 1.57, 2.20]) {
    slope(M.navy, x, .52, .37, 3.91, .020);
    slope(M.teal, x, .47, .40, 3.88, .042);
    slope(M.sky, x - .12, .065, .58, 3.77, .064, .008);
    slope(M.mint, x + .17, .024, .62, 3.72, .064, .008);
    for (const [y, width] of [[.76, .28], [1.87, .21], [3.09, .25]])
      ripple(x + .025, y, width);
  }
  for (const x of [.61, 1.255, 1.885, 2.53]) slope(M.ivory, x, .10, .28, 3.96, .036, .09);
  // Receiving pool and soft pale foam, bounded by stone coping.
  box(M.stone, 1.57, .225, 1.97, 2.05, .13, .79);
  box(M.teal, 1.57, .302, 1.97, 1.82, .035, .59);
  for (const x of [.60, 2.54]) box(M.ivory, x, .35, 1.97, .13, .13, .80);
  box(M.ivory, 1.57, .35, 2.32, 1.95, .13, .10);
  for (const x of [.94, 1.57, 2.20]) {
    box(M.ivory, x, .336, 1.76, .40, .018, .09);
    box(M.mint, x + .04, .331, 2.02, .30, .014, .022);
  }

  // Reservoir crest, gate actuators, safety rails, and mast on the same high side.
  box(M.navy, 1.57, 3.985, -1.28, 2.02, .10, 1.48);
  box(M.sky, 1.57, 4.045, -1.28, 1.80, .025, 1.25);
  for (const x of [.61, 2.53]) box(M.ivory, x, 4.07, -1.28, .10, .15, 1.50);
  box(M.ivory, 1.57, 4.07, -2.0, 1.92, .15, .08);
  for (const x of [.94, 1.57, 2.20]) {
    box(M.navy, x, 4.17, -.56, .47, .29, .24);
    cylinder(M.brass, x, 4.35, -.56, .075, .10, tube);
  }
  for (const x of [.65, 2.49]) for (const z of [-1.94, -1.28, -.64])
    box(M.metal, x, 4.29, z, .033, .42, .033);
  for (const x of [.65, 2.49]) box(M.brass, x, 4.49, -1.29, .045, .045, 1.37);
  box(M.brass, 1.57, 4.49, -1.94, 1.85, .045, .045);
  box(M.navy, 1.57, 4.135, -1.39, .44, .16, .48);
  const mast = box(M.navy, 1.57, 4.95, -1.39, .21, 1.49, .21);
  for (let i = 0; i < mast.positions.length; i += 3) {
    const taper = 1 - .68 * (mast.positions[i + 1] - 4.205) / 1.49;
    mast.positions[i] = 1.57 + (mast.positions[i] - 1.57) * taper;
    mast.positions[i + 2] = -1.39 + (mast.positions[i + 2] + 1.39) * taper;
  }
  cylinder(M.metal, 1.57, 5.735, -1.39, .027, .23, tube);
  cylinder(M.teal, 1.57, 5.855, -1.39, .048, .05, tube);
  for (const [y, w] of [[5.09, .85], [5.48, .65]]) box(M.brass, 1.57, y, -1.39, w, .055, .055);

  // Original rooftop gear / turbine sign, now pastel clay and aged brass.
  roundedBox(M.navy, -1.07, 3.77, .02, 1.46, .29, .64, .035, soft);
  cylinder(M.clay, -1.07, 4.43, .02, .67, .20, { axis: 'z', seg: 20, res: 5 });
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10;
    const tooth = box(M.brass, 0, 0, 0, .19, .20, .22);
    transform(tooth, { rotZ: -i * 36, move: [-1.07 + Math.sin(a) * .70, 4.43 + Math.cos(a) * .70, .02] });
  }
  for (const side of [-1, 1]) {
    cylinder(M.butter, -1.07, 4.43, .02 + side * .114, .48, .035, { axis: 'z', seg: 20, res: 5 });
    cylinder(M.teal, -1.07, 4.43, .02 + side * .136, .36, .012, { axis: 'z', seg: 16, res: 5 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const spoke = box(M.butter, 0, 0, 0, .11, .37, .022);
      transform(spoke, { rotZ: -i * 72 - 25,
        move: [-1.07 + Math.sin(a) * .21, 4.43 + Math.cos(a) * .21, .02 + side * .15] });
    }
    cylinder(M.brass, -1.07, 4.43, .02 + side * .17, .13, .045, { axis: 'z', seg: 10, res: 5 });
  }

  // Rear service door, maintenance ladder, electrical cabinet, downpipes and AC.
  box(M.navy, -.58, 1.13, -2.032, .83, 1.92, .035);
  box(M.teal, -.58, 1.13, -2.055, .71, 1.80, .018);
  box(M.brass, -.83, 1.18, -2.07, .032, .22, .028);
  patch(-.58, 1.63, -2.069, .50, .23, [128, 192, 128, 64], '-z');
  serviceBox(-1.58, .88, -2.14);
  for (const x of [.08, .43]) box(M.metal, x, 1.92, -2.14, .038, 3.35, .045);
  for (let i = 0; i < 10; i++) box(M.metal, .255, .45 + i * .31, -2.15, .35, .035, .05);
  for (const [x, z] of [[-2.46, 1.61], [-2.46, -1.99]]) {
    cylinder(M.metal, x, 1.82, z, .036, 3.23, tube);
    for (const y of [.55, 2, 3.13]) box(M.navy, x, y, z, .11, .038, .11);
  }
  roundedBox(M.ivory, -2.565, 1.53, -.95, .15, .55, .78, .026, soft);
  cylinder(M.metal, -2.639, 1.53, -.95, .202, .004, { ...tube, axis: 'x', seg: 12 });
  cylinder(M.navy, -2.642, 1.53, -.95, .145, .004, { ...tube, axis: 'x', seg: 12 });
  for (let i = -2; i <= 2; i++) box(M.ivory, -2.645, 1.53 + i * .055, -.95, .008, .018, .34);
  for (const z of [-1.22, -.69]) box(M.metal, -2.56, 1.20, z, .15, .12, .04);
  cylinder(M.metal, -1.88, 3.86, -1.17, .11, .48, tube);
  cylinder(M.navy, -1.88, 4.115, -1.17, .18, .055, tube);

  // An integrated bench and a small planted street edge beside the entrance.
  for (const x of [-1.98, -1.02]) for (const z of [1.90, 2.20]) box(M.navy, x, .34, z, .055, .36, .055);
  for (const z of [1.89, 2.04, 2.19]) box(M.wood, -1.50, .55, z, 1.22, .065, .12);
  for (const x of [-1.98, -1.02]) box(M.navy, x, .74, 1.86, .05, .53, .05);
  for (const y of [.76, .93]) box(M.wood, -1.50, y, 1.865, 1.22, .12, .055);
  plant(-2.26, 2.09, .82);
  plant(-2.25, -2.19, .72);
  roundedBox(M.mint, -1.08, .43, -2.20, .33, .54, .32, .035, soft);
  box(M.navy, -1.08, .73, -2.20, .35, .06, .34);
  box(M.ivory, -1.08, .52, -2.367, .16, .12, .014);
  // Dam education plaque and reservoir status panel, large enough to spot from the street.
  box(M.navy, 2.589, 2.23, -.82, .035, .52, .92);
  patch(2.609, 2.23, -.82, .82, .43, [0, 192, 128, 64], '+x');
  patch(1.57, 3.79, -1.991, .91, .25, [128, 128, 128, 64], '-z');
  // Cast-concrete lift joints and a fixed reservoir level staff on the vertical rear wall.
  for (const y of [.98, 2.01, 3.04]) {
    const front = 1.72 - (y - .20) / 3.75 * 2.30;
    box(M.metal, 2.584, y, (front - 1.98) / 2, .008, .016, front + 1.98);
  }
  box(M.metal, 2.584, 2.08, -1.48, .008, 3.72, .016);
  box(M.ivory, 1.96, 2.13, -1.992, .20, 2.43, .02);
  box(M.teal, 1.91, 1.58, -2.006, .045, 1.30, .009);
  for (let i = 0; i < 12; i++)
    box(M.navy, 1.965 + (i % 3 ? .024 : 0), 1.04 + i * .20, -2.009,
      i % 3 ? .085 : .135, .023, .008);
  box(M.navy, 1.96, 3.39, -2.004, .25, .13, .026);

  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="168">
    <rect width="512" height="168" rx="15" fill="${rgb(P.navy)}"/>
    <rect x="8" y="8" width="496" height="152" rx="11" fill="none" stroke="${rgb(P.ivory)}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" fill="${rgb(P.ivory)}" text-anchor="middle">
      <text x="256" y="73" font-size="47">수력 에너지 센터</text>
      <text x="256" y="128" font-size="35">&amp; 댐 제어소</text>
    </g></svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${rgb(P.ivory)}"/>
    <rect width="256" height="128" fill="${rgb(P.sky)}"/>
    <path d="M0 0H256V22H0Z M0 116H256V128H0Z" fill="${rgb(P.navy)}"/>
    <path d="M13 22H243V95H13Z" fill="${rgb(P.cream)}"/>
    <path d="M15 23V95M240 23V95" stroke="${rgb(P.white)}" stroke-width="9"/>
    <rect x="29" y="39" width="198" height="51" rx="5" fill="${rgb(P.navy)}"/>
    <g fill="${rgb(P.mint)}"><rect x="37" y="45" width="52" height="34" rx="2"/><rect x="102" y="45" width="52" height="34" rx="2"/><rect x="167" y="45" width="52" height="34" rx="2"/></g>
    <g fill="none" stroke="${rgb(P.teal)}" stroke-width="3"><path d="M42 68L52 56L62 65L75 51L84 61M107 70H116V54H128V66H145M173 54H211M173 65H201"/></g>
    <path d="M22 93H233L244 112H12Z" fill="${rgb(P.warmGrey)}"/>
    <g fill="${rgb(P.butter)}"><circle cx="46" cy="100" r="3"/><circle cx="58" cy="100" r="3"/><circle cx="177" cy="100" r="3"/><circle cx="189" cy="100" r="3"/></g>
    <path d="M119 106H139V128H119Z" fill="${rgb(P.navy)}"/>
    <path d="M18 4L93 122M195 2L250 94" stroke="${rgb(P.white)}" opacity=".28" stroke-width="10"/>
    <rect y="128" width="128" height="64" rx="6" fill="${rgb(P.navy)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="64" y="173" font-size="40" fill="${rgb(P.ivory)}">12-3</text>
      <rect x="128" y="128" width="128" height="64" fill="${rgb(P.mint)}"/>
      <circle cx="144" cy="160" r="6" fill="${rgb(P.teal)}"/>
      <text x="199" y="169" font-size="23" fill="${rgb(P.navy)}">수위 정상</text>
      <rect x="0" y="192" width="128" height="64" fill="${rgb(P.cream)}"/>
      <text x="64" y="218" font-size="19" fill="${rgb(P.navy)}">물 → 전기</text>
      <path d="M13 240Q26 229 39 240T65 240" stroke="${rgb(P.teal)}" stroke-width="5" fill="none"/>
      <path d="M91 225L79 242H91L85 252L110 234H96L101 225Z" fill="${rgb(P.brass)}"/>
      <rect x="128" y="192" width="128" height="64" fill="${rgb(P.butter)}"/>
      <text x="192" y="217" font-size="16" fill="${rgb(P.navy)}">관계자 외</text>
      <text x="192" y="242" font-size="20" fill="${rgb(P.navy)}">출입금지</text>
    </g></svg>`;

  return {
    materials: [
      { name: 'Warm ivory render', texture: 0 }, { name: 'Sandy dam concrete', texture: 1 },
      { name: 'Brushed service metal', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean hydro centre sign', texture: 4 }, { name: 'Control room and service labels', texture: 5 },
      ...[['navy', P.navy], ['teal', P.teal], ['mint', P.mint], ['butter', P.butter],
        ['clay', P.clay], ['ivory', P.ivory], ['sage', P.sage], ['Pine bench', WOODS.pine.base],
        ['brass', P.brass], ['charcoal', P.charcoal], ['sky water', P.sky]].map(([name, c]) => ({ name, color: color(c) })),
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }), await concreteTexture(P.sand, { size: 256, joint: 0 }),
      await metalTexture(P.steel, { size: 128 }), await glassTexture({ tint: P.sky, size: 128 }),
      await drawing(sign, 512, 168), await drawing(atlas, 256, 256)],
    bake: { rays: 48, far: .75, strength: .42 },
  };
}
