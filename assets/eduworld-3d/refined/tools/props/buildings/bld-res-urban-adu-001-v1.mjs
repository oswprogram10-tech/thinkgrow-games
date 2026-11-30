// 뒤뜰 별채: the original one-room cottage, transverse gable and two-post porch.
// The porch's compact glazed vestibule puts the actual door at the catalog entrance.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 10 };

function placed(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlasFace(mat, x, y, z, w, h, facing, cell) {
  const part = decal(mat, x, y, z, w, h, facing);
  const [u, v, cw, ch] = cell.map(n => n / 256);
  part.uvs = [u, v + ch, u + cw, v + ch, u + cw, v, u, v];
  return part;
}

async function houseAtlas() {
  const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, ink(c)]));
  const oak = ink(WOODS.oak.base), birch = ink(WOODS.birch.base);
  const curtain = (x) => `<path d="M${x},0 h18 l-3,92 -15,11z" fill="${C.ivory}"/>
    <path d="M${x + 5},0 l-2,88 m8,-88 -3,82" stroke="${C.sand}" stroke-width="2"/>`;
  const glass = `<path d="M25,8 100,0 30,106 17,105z M109,16 124,21 77,109 65,105z" fill="${C.white}" opacity=".19"/>
    <rect width="128" height="144" fill="${C.sky}" opacity=".14"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="250" height="58" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
    <text x="128" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" font-weight="bold" fill="${C.navy}">뒤뜰 별채</text>
    <text x="128" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${C.navy}">부속 주거동 · ADU</text>
    <rect x="2" y="66" width="92" height="44" rx="6" fill="${C.navy}"/>
    <text x="48" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${C.ivory}">12-3</text>
    <text x="136" y="97" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${C.navy}">우편</text>
    <text x="216" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${C.navy}">분리수거</text>
    <g transform="translate(0 112)">
      <rect width="128" height="144" fill="${C.teal}"/>
      <rect x="15" y="12" width="98" height="110" fill="${C.cream}"/>
      <rect x="29" y="32" width="69" height="5" rx="2" fill="${oak}"/>
      <rect x="33" y="15" width="9" height="17" fill="${C.blush}"/>
      <rect x="44" y="11" width="7" height="21" fill="${C.navy}"/>
      <rect x="53" y="17" width="9" height="15" fill="${C.butter}"/>
      <rect x="64" y="12" width="6" height="20" fill="${C.sky}"/>
      <rect x="28" y="100" width="75" height="8" rx="2" fill="${oak}"/>
      <path d="M34,108 v29 m62,-29 v29" stroke="${oak}" stroke-width="6"/>
      <rect x="43" y="83" width="29" height="16" rx="2" fill="${C.navy}"/>
      <rect x="47" y="87" width="21" height="10" fill="${C.sky}"/>
      <path d="M85,97 v-23" stroke="${C.charcoal}" stroke-width="3"/>
      <path d="M74,77 80,64 h12 l6,13z" fill="${C.butter}"/>
      <rect x="22" y="88" width="13" height="12" rx="3" fill="${C.clay}"/>
      <path d="M28,90 v-20 m0,12 -9,-7 m9,1 10,-10" stroke="${C.sage}" stroke-width="5"/>
      ${curtain(0)}<g transform="translate(128 0) scale(-1 1)">${curtain(0)}</g>${glass}
    </g>
    <g transform="translate(128 112)">
      <rect width="128" height="144" fill="${C.teal}"/>
      <rect x="14" y="10" width="100" height="127" fill="${C.cream}"/>
      <path d="M18,49 h92 M18,66 h92 M18,82 h92 M39,39 v49 M63,39 v49 M87,39 v49" stroke="${C.sand}" stroke-width="1.3"/>
      <rect x="26" y="22" width="76" height="8" rx="2" fill="${oak}"/>
      <path d="M36,22 a8,8 0 0 1 16,0 M58,22 a8,8 0 0 1 16,0" fill="${C.ivory}" stroke="${C.sky}" stroke-width="3"/>
      <rect x="21" y="97" width="87" height="7" fill="${birch}"/>
      <rect x="25" y="104" width="79" height="38" fill="${C.mint}"/>
      <path d="M64,105 v37 M30,120 h70" stroke="${C.teal}" stroke-width="2"/>
      <path d="M38,96 v-12 a9,9 0 0 1 18,0" fill="none" stroke="${C.steel}" stroke-width="4"/>
      <rect x="78" y="80" width="17" height="17" rx="5" fill="${C.ivory}"/>
      <path d="M95,83 q12,4 0,10" fill="none" stroke="${C.ivory}" stroke-width="3"/>
      <path d="M81,78 h10 l-3,-4 h-4z" fill="${C.navy}"/>
      ${curtain(0)}<g transform="translate(128 0) scale(-1 1)">${curtain(0)}</g>${glass}
    </g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const textureMat = async (name, image) => {
    const texture = textures.push(await image) - 1;
    return materials.push({ name, texture }) - 1;
  };
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const wall = await textureMat('Warm cream lime render', plasterTexture(P.cream, { size: 128, seed: 117 }));
  const roof = await textureMat('Blue slate shingles', roofTexture(P.navy, { size: 256, rows: 5, seed: 123 }));
  const wood = await textureMat('Oiled oak porch and bench', woodTexture('oak', { size: 128, seed: 71, marks: false }));
  const stone = await textureMat('Sandy concrete foundation and steps', concreteTexture(P.sand, { size: 128, seed: 95 }));
  const glass = await textureMat('Opaque blue glass with curtain reflections', glassTexture({ tint: P.teal, size: 128 }));
  const atlas = await textureMat('Korean plaques and furnished rooms', houseAtlas());
  const trim = color('Ivory window joinery', P.ivory);
  const dark = color('Blue grey metal and recesses', P.navy, .72);
  const teal = color('Sage teal painted entrance', P.teal);
  const clay = color('Terracotta pots', P.clay);
  const green = color('Sage leaves', P.sage);
  const flower = color('Blush flowers', P.blush);
  const brass = color('Warm brass fittings', P.brass);
  const light = color('Warm porch lantern glass', P.butter);
  const steel = color('Weathered steel equipment', P.steel);

  const centerZ = -.2625, front = .9875, back = -1.5125;
  const entranceX = row.entrance.x, entranceZ = row.entrance.z;
  roundedBox(stone, 0, .08, centerZ, 2.68, .16, 2.58, .025, { ...soft, uv: 1.2 });
  roundedBox(wall, 0, 1.05, centerZ, 2.60, 1.78, 2.50, .024, { seg: 1, res: .65, uv: 1.25 });
  box(trim, 0, .205, centerZ, 2.625, .085, 2.525, { uv: 1 });

  // The roof retains the original transverse ridge, deep eaves and dark silhouette.
  const roofParts = prism(roof, wall, 0, 1.94, centerZ, 2.90, 2.80, .59, { ridge: 'x', slab: .05, uv: 1.7, res: .7 });
  for (const part of roofParts) if (part.positions.length === 9) {
    transform(part, { move: [part.positions[0] > 0 ? -.15 : .15, 0, 0] });
  }
  roundedBox(dark, 0, row.h - .0225, centerZ, 2.90, .045, .12, .014, soft);
  for (const z of [-1.6525, 1.1275]) box(trim, 0, 1.908, z, 2.88, .065, .065);
  cylinder(dark, 0, 1.914, -1.6725, .035, 2.90, { axis: 'x', seg: 8, res: 10 });
  cylinder(dark, 0, 1.914, 1.1575, .035, 2.90, { axis: 'x', seg: 8, res: 10 });
  const pitch = Math.atan2(.59, 1.40) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    // Narrow rake boards finish both gables without changing their silhouette.
    for (const slope of [-1, 1]) {
      const z = centerZ + slope * .70;
      const board = box(trim, s * 1.315, 2.205, z, .045, .045, Math.hypot(1.40, .59));
      transform(board, { rotX: slope * pitch, about: [s * 1.315, 2.205, z] });
    }
    placed(s * 1.30, 2.15, centerZ, s * 90, () => {
      roundedBox(trim, 0, 0, .025, .31, .18, .06, .022, soft);
      box(dark, 0, 0, .060, .25, .12, .02);
      for (const y of [-.04, 0, .04]) box(wood, 0, y, .074, .24, .017, .022);
    });
  }

  function window(x, y, z, angle, w, h, room) {
    placed(x, y, z, angle, () => {
      box(trim, 0, 0, .025, w + .14, h + .14, .05);
      box(dark, 0, 0, .053, w + .014, h + .014, .018);
      decal(glass, 0, 0, .063, w, h, '+z');
      atlasFace(atlas, 0, 0, .064, w * .91, h * .93, '+z', [room * 128, 112, 128, 144]);
      for (const s of [-1, 1]) {
        box(trim, s * (w / 2 + .027), 0, .077, .047, h + .10, .055);
        box(trim, 0, s * (h / 2 + .027), .077, w + .10, .047, .055);
      }
      box(trim, 0, 0, .083, .032, h, .035);
      box(trim, 0, -.08, .083, w, .026, .035);
      roundedBox(stone, 0, -h / 2 - .08, .075, w + .23, .065, .21, .012, soft);
    });
  }
  window(1.30, 1.13, centerZ, 90, .66, .84, 0);
  window(-1.30, 1.13, centerZ, -90, .66, .84, 1);
  window(-.45, 1.13, back, 180, .62, .84, 0);
  window(.45, 1.13, back, 180, .62, .84, 1);

  // A shallow glazed porch keeps the original canopy's outline; the door faces +z.
  roundedBox(stone, 0, .04, 1.3825, 1.34, .08, .65, .014, soft);
  box(stone, 0, .12, 1.4125, 1.12, .08, .43);
  for (const s of [-1, 1]) {
    box(wall, s * .445, .935, 1.29, .09, 1.55, .60);
    decal(glass, s * .491, 1.20, 1.29, .37, .64, s > 0 ? '+x' : '-x');
    for (const z of [1.085, 1.495]) box(trim, s * .50, 1.20, z, .035, .71, .04);
    for (const y of [.86, 1.54]) box(trim, s * .50, y, 1.29, .035, .04, .45);
    box(wood, s * .62, .96, 1.60, .065, 1.76, .065);
    box(trim, s * .62, .12, 1.60, .09, .08, .09);
  }
  box(trim, entranceX, .975, entranceZ - .078, .96, 1.63, .09);
  roundedBox(teal, entranceX, .945, entranceZ - .028, .79, 1.53, .056, .012, soft);
  for (const s of [-1, 1]) box(trim, entranceX + s * .44, .965, entranceZ - .020, .065, 1.59, .06);
  decal(glass, entranceX, 1.275, entranceZ + .0005, .60, .61, '+z');
  atlasFace(atlas, entranceX, 1.275, entranceZ + .0015, .55, .57, '+z', [0, 112, 128, 144]);
  for (const x of [-.317, .317]) box(trim, x, 1.275, entranceZ + .008, .025, .65, .018);
  for (const y of [.9575, 1.5925]) box(trim, 0, y, entranceZ + .008, .66, .025, .018);
  box(teal, 0, .58, entranceZ + .006, .61, .48, .025);
  for (const x of [-.22, 0, .22]) box(wood, x, .58, entranceZ + .020, .012, .42, .006);
  cylinder(brass, .29, .89, entranceZ + .030, .024, .025, { axis: 'z', seg: 8, res: 10 });
  box(brass, .29, .83, entranceZ + .010, .034, .095, .025);
  for (const y of [.45, .94, 1.52]) box(brass, -.385, y, entranceZ + .008, .025, .075, .018);
  roundedBox(dark, .44, 1.26, entranceZ + .018, .052, .115, .022, .008, soft);
  cylinder(brass, .44, 1.24, entranceZ + .032, .014, .012, { axis: 'z', seg: 8, res: 10 });
  box(dark, 0, .17, entranceZ - .015, .90, .02, .09);
  box(wood, 0, 1.817, 1.59, 1.35, .095, .085);
  const canopy = box(roof, 0, 1.89, 1.3075, 1.44, .055, .697, { uv: .9 });
  transform(canopy, { rotX: 5, about: [0, 1.89, 1.3075] });
  // Recess the canopy behind its name plaque, inside the original porch depth.
  box(dark, 0, 1.845, 1.6525, 1.44, .115, .06);
  roundedBox(wood, 0, 1.832, 1.6895, 1.27, .245, .028, .018, soft);
  atlasFace(atlas, 0, 1.832, 1.705, 1.23, .219, '+z', [0, 0, 256, 64]);

  // House number, post box and a shaded warm lantern beside the entrance.
  box(dark, -.99, 1.40, front + .015, .30, .16, .04);
  roundedBox(trim, -.99, 1.40, front + .045, .37, .21, .05, .018, soft);
  atlasFace(atlas, -.99, 1.40, front + .071, .34, .18, '+z', [0, 64, 96, 48]);
  box(dark, -.99, .98, front + .005, .28, .24, .04);
  roundedBox(teal, -.99, .98, front + .09, .34, .31, .16, .018, soft);
  box(dark, -.99, 1.07, front + .174, .24, .023, .008);
  atlasFace(atlas, -.99, .94, front + .171, .22, .10, '+z', [96, 64, 80, 48]);
  box(dark, .65, 1.58, 1.622, .12, .23, .07);
  roundedBox(light, .65, 1.59, 1.671, .095, .145, .06, .013, soft);
  box(dark, .65, 1.68, 1.667, .15, .035, .08);

  // Rainwater reaches the ground; its lower shoe stays within the original footprint.
  for (const x of [-1.37, 1.37]) {
    cylinder(dark, x, .98, -1.626, .025, 1.86, { seg: 8, res: 10 });
    for (const y of [.32, 1.56]) box(steel, Math.sign(x) * 1.335, y, -1.565, .12, .035, .14);
    cylinder(dark, x, .065, -1.65, .026, .09, { axis: 'z', seg: 8, res: 10 });
  }
  const flash = box(steel, .82, 2.294, -.90, .30, .025, .28);
  transform(flash, { rotX: -22.85, about: [.82, 2.294, -.90] });
  cylinder(steel, .82, 2.342, -.90, .072, .22, { seg: 8, res: 10 });
  cylinder(dark, .82, 2.465, -.90, .117, .04, { seg: 8, res: 10 });

  // A small condenser sits on real brackets, below the side window.
  roundedBox(steel, 1.385, .43, .48, .15, .37, .62, .018, soft);
  for (const z of [.25, .71]) {
    box(dark, 1.383, .218, z, .16, .045, .045);
    box(dark, 1.323, .29, z, .035, .19, .045);
  }
  cylinder(dark, 1.464, .44, .36, .142, .008, { axis: 'x', seg: 12, res: 10 });
  cylinder(steel, 1.471, .44, .36, .105, .008, { axis: 'x', seg: 12, res: 10 });
  for (const y of [.35, .40, .45, .50, .55]) box(trim, 1.477, y, .36, .006, .009, .25);
  for (const y of [.32, .37, .42, .47, .52]) box(dark, 1.466, y, .68, .012, .012, .12);
  cylinder(trim, 1.331, .61, .79, .018, .59, { seg: 8, res: 10 });
  cylinder(trim, 1.306, .905, .79, .018, .065, { axis: 'x', seg: 8, res: 10 });

  function plant(x, ground, z, r, tall, bloom = false) {
    cylinder(clay, x, ground + r * .78, z, r, r * 1.56, { seg: 8, res: 10 });
    cylinder(clay, x, ground + r * 1.54, z, r * 1.10, .035, { seg: 8, res: 10 });
    cylinder(dark, x, ground + r * 1.56, z, r * .82, .012, { seg: 8, res: 10 });
    const start = ground + r * 1.58;
    cylinder(green, x, start + tall / 2, z, .012, tall, { seg: 6, res: 10 });
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, y = start + tall * (.20 + i * .13);
      const part = cylinder(green, x, y, z, r * .67, .018, { seg: 6, res: 10 });
      for (let k = 0; k < part.positions.length; k += 3) part.positions[k] = x + (part.positions[k] - x) * .43;
      transform(part, { rotY: a * 180 / Math.PI, rotZ: 25, about: [x, y, z], move: [Math.sin(a) * r * .44, 0, Math.cos(a) * r * .44] });
    }
    if (bloom) for (let i = 0; i < 3; i++) {
      cylinder(flower, x + (i - 1) * .05, start + tall - Math.abs(i - 1) * .035, z, .044, .045, { seg: 6, res: 10 });
    }
  }
  plant(1.035, 0, 1.32, .145, .40, true);
  plant(1.15, 0, .93, .10, .27);

  // A narrow garden bench fits beside the porch without blocking its centre line.
  for (const x of [-1.23, -.77]) {
    for (const z of [1.16, 1.43]) box(dark, x, .17, z, .035, .34, .035);
    box(dark, x, .45, 1.15, .03, .34, .035);
  }
  for (let i = 0; i < 3; i++) box(wood, -1, .35, 1.18 + i * .105, .57, .045, .085, { uv: .7 });
  for (const y of [.46, .56]) box(wood, -1, y, 1.14, .57, .07, .035, { uv: .7 });

  // Rear herb boxes attach immediately below the original paired windows.
  for (const x of [-.45, .45]) {
    roundedBox(wood, x, .515, -1.605, .79, .17, .175, .015, soft);
    box(dark, x, .597, -1.602, .70, .012, .13);
    for (const dx of [-.28, .28]) box(dark, x + dx, .43, -1.5625, .035, .18, .10);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * .23, py = .70 + (i % 2) * .055;
      cylinder(green, px, (.60 + py) / 2, -1.60, .009, py - .60, { seg: 5, caps: false, res: 10 });
      for (const s of [-1, 1]) {
        const leaf = cylinder(green, px + s * .032, py - .045, -1.60, .049, .017, { seg: 5, res: 10 });
        transform(leaf, { rotZ: s * 28, about: [px + s * .032, py - .045, -1.60] });
      }
      cylinder(i === 1 ? light : flower, px, py, -1.60, .041, .037, { seg: 6, res: 10 });
    }
  }

  // Two compact household sorting bins on the less prominent side of the cottage.
  for (const [i, z] of [[0, .54], [1, .87]]) {
    roundedBox(i ? teal : steel, -1.385, .185, z, .17, .37, .26, .015, soft);
    roundedBox(dark, -1.386, .379, z, .18, .035, .28, .009, soft);
    box(trim, -1.473, .28, z, .012, .11, .20);
    atlasFace(atlas, -1.4795, .28, z, .19, .10, '-x', [176, 64, 80, 48]);
  }

  return { materials, textures, bake: { rays: 48, far: 1.05, strength: .39 } };
}
