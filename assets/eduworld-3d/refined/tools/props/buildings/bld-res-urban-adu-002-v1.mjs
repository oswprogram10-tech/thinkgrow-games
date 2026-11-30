// 골목집: retain the original slender two-storey block, flat parapet, front balcony,
// three side-window bays and little post-supported teal entrance canopy.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE, plasterTexture, brickTexture, woodTexture, glassTexture,
  concreteTexture, drawing,
} from '../../style.mjs';

const rgba = (name, factor = 1) => [...PALETTE[name].map(v => v / 255 * factor), 1];
const hex = name => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 10 };

export default async function make(row) {
  const M = {
    plaster: 0, brick: 1, wood: 2, glass: 3, stone: 4, atlas: 5,
    ivory: 6, teal: 7, dark: 8, steel: 9, clay: 10, sage: 11,
    leaf: 12, blush: 13, brass: 14, lamp: 15, roof: 16, navy: 17,
  };
  const materials = [
    { name: 'Warm finely trowelled plaster', texture: 0 },
    { name: 'Terracotta running-bond brick skirt', texture: 1 },
    { name: 'Oak entrance and bench', texture: 2 },
    { name: 'Opaque sky glass and curtain edges', texture: 3 },
    { name: 'Pale speckled concrete', texture: 4 },
    { name: 'Korean house plaques and furnished rooms', texture: 5 },
    { name: 'Ivory window joinery and parapet coping', color: rgba('ivory') },
    { name: 'Dusty teal painted metal', color: rgba('teal') },
    { name: 'Recesses and rubber', color: rgba('charcoal', 0.8) },
    { name: 'Galvanised household fittings', color: rgba('steel') },
    { name: 'Earthenware pots', color: rgba('clay') },
    { name: 'Soft sage leaves', color: rgba('sage') },
    { name: 'Deep sage leaves', color: rgba('sage', 0.71) },
    { name: 'Pink flowers and laundry', color: rgba('blush') },
    { name: 'Brass handles and light housing', color: rgba('brass') },
    { name: 'Warm porch light diffuser', color: rgba('butter') },
    { name: 'Slate blue flat roof membrane', texture: 4, color: rgba('navy', 0.89) },
    { name: 'Muted blue utility paint', color: rgba('navy') },
  ];

  // One 256px atlas: the house name, number, mailbox label, and two small room scenes.
  // The room drawings are opaque lower-pane inserts over the shared glass recipe.
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex('ivory')}"/>
    <rect x="4" y="4" width="248" height="72" rx="8" fill="${hex('cream')}" stroke="${hex('teal')}" stroke-width="4"/>
    <text x="128" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="${hex('navy')}">골목집</text>
    <text x="128" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${hex('charcoal')}">부속 주거동 · ADU</text>
    <rect x="3" y="84" width="120" height="39" rx="5" fill="${hex('navy')}"/>
    <text x="63" y="114" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="${hex('ivory')}">12-3</text>
    <rect x="132" y="84" width="120" height="39" rx="4" fill="${hex('cream')}" stroke="${hex('teal')}" stroke-width="2"/>
    <text x="192" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${hex('navy')}">우편함</text>
    <g transform="translate(0 128)">
      <rect width="128" height="128" fill="${hex('sky')}"/>
      <rect y="82" width="128" height="46" fill="${hex('sand')}"/>
      <path d="M0 0H21L15 111H0ZM128 0H107L113 111H128Z" fill="${hex('ivory')}"/>
      <path d="M7 0L5 108M15 0L12 108M119 0L123 108M111 0L117 108" stroke="${hex('cream')}" stroke-width="3"/>
      <rect x="24" y="76" width="67" height="32" rx="8" fill="${hex('lilac')}"/>
      <rect x="20" y="89" width="76" height="22" rx="5" fill="${hex('navy')}"/>
      <rect x="33" y="79" width="18" height="16" rx="4" fill="${hex('blush')}"/>
      <rect x="69" y="80" width="15" height="15" rx="3" fill="${hex('cream')}"/>
      <path d="M100 106V49M89 107H112" stroke="${hex('brass')}" stroke-width="4"/>
      <path d="M88 52L93 33H107L113 52Z" fill="${hex('butter')}"/>
      <path d="M27 11L64 0H80L27 38Z" fill="${hex('white')}" opacity=".22"/>
    </g>
    <g transform="translate(128 128)">
      <rect width="128" height="128" fill="${hex('sky')}"/>
      <rect y="94" width="128" height="34" fill="${hex('sand')}"/>
      <rect x="28" y="16" width="71" height="92" rx="3" fill="${hex('clay')}"/>
      <path d="M33 45H94M33 74H94M33 102H94" stroke="${hex('cream')}" stroke-width="5"/>
      <path d="M39 41V24M48 41V19M58 41V26M69 41V21M80 41V22M88 41V28" stroke="${hex('navy')}" stroke-width="6"/>
      <path d="M39 69V53M48 69V50M58 69V56" stroke="${hex('butter')}" stroke-width="6"/>
      <rect x="68" y="58" width="19" height="13" rx="3" fill="${hex('mint')}"/>
      <rect x="44" y="88" width="19" height="13" rx="3" fill="${hex('teal')}"/>
      <path d="M51 88V76M51 84Q34 69 40 69Q51 70 51 84M52 82Q67 65 66 74Q63 81 52 82" fill="${hex('sage')}" stroke="${hex('sage')}" stroke-width="3"/>
      <path d="M0 0H20L14 117H0ZM128 0H110L114 117H128Z" fill="${hex('ivory')}"/>
      <path d="M23 9L55 0H70L23 31Z" fill="${hex('white')}" opacity=".2"/>
    </g>
  </svg>`;
  const textures = [
    await plasterTexture(PALETTE.cream, { size: 256, seed: 912 }),
    await brickTexture(PALETTE.clay, { rows: 9, size: 256, seed: 823 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 313 }),
    await glassTexture({ tint: PALETTE.sky, curtain: PALETTE.ivory, size: 128 }),
    await concreteTexture(PALETTE.sand, { size: 128, seed: 125 }),
    await drawing(atlas, 256, 256),
  ];

  function atlasDecal(x, y, z, w, h, facing, rect) {
    const p = decal(M.atlas, x, y, z, w, h, facing);
    const [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((a, i) => (i % 2 ? v + a * rh : u + a * rw) / 256);
    return p;
  }

  // Original main mass: 2.35 x 4.40m, set behind a shallow entrance porch.
  box(M.stone, 0, .085, -.26, 2.43, .17, 4.48, { uv: 1, res: .8 });
  box(M.plaster, 0, 1.815, -.26, 2.35, 3.29, 4.4, { uv: 1.65, res: .75 });
  box(M.brick, 0, .36, -.26, 2.385, .38, 4.435, { uv: 1.5 });
  box(M.ivory, 0, .56, -.26, 2.42, .055, 4.47);
  box(M.ivory, 0, 2.015, -.26, 2.44, .09, 4.49);
  box(M.roof, 0, 3.47, -.26, 2.65, .08, 4.7, { uv: 1.5, res: .85 });
  // Flat roof, raised parapets and soft individual coping stones retain the silhouette.
  for (const s of [-1, 1]) {
    box(M.plaster, s * 1.32, 3.59, -.26, .11, .26, 4.69, { uv: 1.6 });
    roundedBox(M.ivory, s * 1.315, 3.705, -.26, .12, .07, 4.69, .016, soft);
    box(M.plaster, 0, 3.59, -.26 + s * 2.345, 2.65, .26, .11, { uv: 1.6 });
    roundedBox(M.ivory, 0, 3.705, -.26 + s * 2.345, 2.75, .07, .11, .016, soft);
  }

  // A window is a recessed opaque pane, warm room insert, four frame pieces,
  // sliding mullion, transom and projecting sill. Local +depth faces outdoors.
  function windowAt(cx, cy, cz, w, h, facing, room = 0) {
    const r = facing === '+z' ? [1, 0] : facing === '-z' ? [-1, 0] : facing === '+x' ? [0, -1] : [0, 1];
    const n = facing === '+z' ? [0, 1] : facing === '-z' ? [0, -1] : facing === '+x' ? [1, 0] : [-1, 0];
    const point = (u, y, t) => [cx + r[0] * u + n[0] * t, cy + y, cz + r[1] * u + n[1] * t];
    const b = (mat, u, y, t, width, height, depth) => {
      const p = point(u, y, t);
      box(mat, ...p, n[0] ? depth : width, height, n[0] ? width : depth);
    };
    b(M.dark, 0, 0, .018, w + .10, h + .09, .045);
    decal(M.glass, ...point(0, 0, .047), w, h, facing);
    atlasDecal(...point(0, -.16 * h, .049), w * .94, h * .62, facing, [room % 2 * 128, 128, 128, 128]);
    for (const s of [-1, 1]) {
      b(M.ivory, s * (w / 2 + .018), 0, .062, .055, h + .075, .06);
      b(M.ivory, 0, s * (h / 2 + .014), .062, w + .09, .045, .06);
    }
    b(M.ivory, 0, 0, .073, .033, h, .045);
    b(M.ivory, 0, .13 * h, .073, w, .028, .043);
    b(M.stone, 0, -h / 2 - .058, .083, w + .18, .075, .18);
    if (facing.endsWith('z')) b(M.brass, .045, -.05, .103, .013, .10, .014);
  }
  for (const s of [-1, 1]) {
    for (let bay = 0; bay < 3; bay++) {
      const z = -1.70 + bay * 1.43;
      windowAt(s * 1.175, 1.225, z, .73, 1.05, s > 0 ? '+x' : '-x', bay);
      windowAt(s * 1.175, 2.79, z, .73, .96, s > 0 ? '+x' : '-x', bay + 1);
    }
  }
  windowAt(0, 2.84, 1.94, .90, 1.00, '+z', 0);
  windowAt(0, 1.22, -2.46, .91, 1.02, '-z', 1);
  windowAt(0, 2.79, -2.46, .91, .96, '-z', 0);

  // Compact porch vestibule brings the door to the catalog entrance, z=2.58.
  box(M.plaster, 0, 1.08, 2.225, 1.12, 1.84, .57, { uv: 1.5 });
  box(M.dark, 0, 1.045, 2.548, 1.005, 1.79, .05);
  box(M.wood, 0, 1.045, 2.5525, .89, 1.77, .055, { uv: .8 });
  decal(M.glass, 0, 1.29, 2.581, .64, 1.13, '+z');
  for (const s of [-1, 1]) {
    box(M.ivory, s * .487, 1.05, 2.568, .065, 1.86, .06);
    box(M.wood, s * .18, 1.29, 2.588, .027, 1.14, .025);
  }
  box(M.ivory, 0, 1.962, 2.568, 1.04, .075, .06);
  box(M.wood, 0, .702, 2.588, .72, .045, .025);
  box(M.brass, .34, 1.02, 2.615, .028, .31, .035);
  for (const y of [.90, 1.14]) box(M.brass, .34, y, 2.597, .04, .035, .04);
  box(M.brass, -.18, .47, 2.586, .26, .025, .013);
  box(M.navy, -.55, 1.28, 2.548, .045, .105, .11);
  box(M.steel, -.55, 1.29, 2.608, .022, .035, .012);
  box(M.stone, 0, .04, 2.32, 1.45, .08, .68);
  box(M.stone, 0, .115, 2.385, 1.16, .07, .43);
  box(M.navy, 0, .157, 2.49, .70, .014, .22);
  roundedBox(M.teal, 0, 2.055, 2.23, 1.50, .10, .86, .025, soft);
  box(M.teal, 0, 2.01, 2.646, 1.50, .10, .026);
  for (const s of [-1, 1]) {
    box(M.ivory, s * .665, 1.045, 2.55, .065, 1.99, .065);
    box(M.stone, s * .665, .075, 2.55, .11, .15, .11);
  }
  roundedBox(M.brass, .60, 1.72, 2.55, .13, .24, .12, .018, soft);
  roundedBox(M.lamp, .60, 1.72, 2.622, .105, .18, .04, .015, soft);
  box(M.dark, .57, 1.74, 2.48, .045, .10, .16);

  // The original balcony has cream infill and sparse teal uprights, rather than a new wing.
  roundedBox(M.stone, 0, 2.135, 2.205, 1.91, .11, .81, .02, soft);
  box(M.plaster, 0, 2.395, 2.59, 1.80, .41, .065);
  for (const s of [-1, 1]) {
    box(M.plaster, s * .90, 2.395, 2.25, .06, .41, .65);
    box(M.teal, s * .925, 2.405, 2.602, .045, .52, .045);
    box(M.ivory, s * .90, 2.645, 2.26, .075, .045, .73);
  }
  roundedBox(M.ivory, 0, 2.645, 2.603, 1.93, .055, .08, .018, soft);
  roundedBox(M.teal, 0, 2.395, 2.632, 1.62, .355, .035, .018, soft);
  atlasDecal(0, 2.395, 2.651, 1.57, .335, '+z', [0, 0, 256, 80]);
  // A towel folded over the return rail gives the small balcony a domestic use.
  box(M.blush, .90, 2.68, 2.14, .14, .025, .24);
  box(M.blush, .952, 2.568, 2.14, .027, .225, .24);
  for (const y of [2.49, 2.53]) box(M.ivory, .969, y, 2.14, .009, .013, .22);

  // House number and mailbox are beside the porch, readable from the street.
  roundedBox(M.navy, .91, 1.72, 1.9675, .34, .17, .065, .016, soft);
  atlasDecal(.91, 1.72, 2.001, .31, .148, '+z', [0, 80, 128, 48]);
  roundedBox(M.teal, -.91, 1.16, 2.025, .34, .34, .17, .025, soft);
  box(M.dark, -.91, 1.255, 2.115, .25, .021, .012);
  atlasDecal(-.91, 1.10, 2.113, .25, .085, '+z', [128, 80, 128, 48]);

  // Utility drainpipes follow the masonry and terminate at the foundation.
  for (const s of [-1, 1]) {
    const x = s * 1.255;
    cylinder(M.teal, x, 1.865, -2.40, .031, 3.21, { seg: 8, res: 5 });
    cylinder(M.teal, x, .27, -2.34, .031, .15, { axis: 'z', seg: 8, res: 5 });
    for (const y of [.66, 1.95, 3.17]) box(M.steel, s * 1.2225, y, -2.405, .16, .036, .09);
    box(M.teal, s * 1.27, 3.43, -.26, .075, .055, 4.43);
  }

  // Two shallow outdoor AC condensers fit inside the original roof's width.
  for (const s of [-1, 1]) {
    const z = -.95, x = s * 1.265;
    roundedBox(M.ivory, x, 2.07, z, .18, .33, .57, .026, soft);
    cylinder(M.dark, s * 1.361, 2.075, z - .07, .119, .012, { axis: 'x', seg: 12, res: 2 });
    cylinder(M.steel, s * 1.371, 2.075, z - .07, .035, .007, { axis: 'x', seg: 8, res: 2 });
    for (let k = -2; k <= 2; k++) box(M.steel, s * 1.371, 2.075 + k * .039, z - .07, .008, .009, .214);
    for (let k = 0; k < 3; k++) box(M.navy, s * 1.362, 2.02 + k * .043, z + .19, .009, .012, .09);
    for (const dz of [-.20, .20]) box(M.steel, s * 1.265, 1.878, z + dz, .20, .065, .035);
  }

  // Small herb and flower troughs, fixed to the front upper window sills.
  for (const s of [-1, 1]) {
    box(M.teal, s * 1.265, 2.16, 1.16, .18, .14, .86);
    box(M.dark, s * 1.27, 2.235, 1.16, .14, .012, .77);
    for (let k = -1; k <= 1; k++) {
      const leaf = box(k ? M.sage : M.leaf, s * 1.29, 2.31, 1.16 + k * .23, .12, .15, .18);
      transform(leaf, { rotX: k * 16, about: [s * 1.29, 2.31, 1.16 + k * .23] });
      if (k) cylinder(M.blush, s * 1.30, 2.39, 1.16 + k * .23, .043, .05, { seg: 6, res: 2 });
    }
  }

  // Low capped plumbing vents stay below the existing 3.74m parapet height.
  for (const [x, z] of [[-.69, -1.67], [.64, -.55]]) {
    box(M.steel, x, 3.52, z, .27, .045, .27);
    cylinder(M.steel, x, 3.60, z, .075, .15, { seg: 10, res: 2 });
    cylinder(M.navy, x, 3.69, z, .13, .035, { seg: 10, res: 2 });
  }

  // A small bench, terracotta greenery and a lidded recycling bin fill the porch shoulders.
  for (const x of [-1.16, -.79]) box(M.teal, x, .20, 2.29, .045, .40, .23);
  for (const z of [2.20, 2.29, 2.38]) box(M.wood, -.975, .415, z, .64, .055, .078, { uv: .6 });
  for (const y of [.56, .67]) box(M.wood, -.975, y, 2.17, .64, .075, .045, { uv: .6 });
  for (const x of [-1.16, -.79]) box(M.teal, x, .515, 2.17, .035, .37, .035);

  function pot(x, y, z, r, height, flower = false) {
    cylinder(M.clay, x, y + height / 2, z, r, height, { seg: 10, bevel: .014, res: 2 });
    cylinder(M.clay, x, y + height - .02, z, r + .018, .045, { seg: 10, res: 2 });
    cylinder(M.dark, x, y + height + .004, z, r * .82, .013, { seg: 10, res: 2 });
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3 + .3, dx = Math.cos(a) * r * .64, dz = Math.sin(a) * r * .64;
      box(M.leaf, x + dx, y + height + (flower ? .16 : .13), z + dz, .018, flower ? .31 : .25, .018);
      const leaf = roundedBox(i % 2 ? M.sage : M.leaf, x + dx, y + height + .18 + i % 2 * .05, z + dz, r * 1.25, .17, r * .72, .045, soft);
      transform(leaf, { rotZ: i % 2 ? 28 : -28, rotY: i * 90, about: [x + dx, y + height + .18 + i % 2 * .05, z + dz] });
      if (flower && i < 3) cylinder(M.blush, x + dx, y + height + .31, z + dz, .045, .055, { seg: 8, res: 2 });
    }
  }
  pot(.965, 0, 2.32, .16, .25, true);
  pot(.73, 2.19, 2.32, .105, .18);
  roundedBox(M.navy, -.98, .245, -2.55, .35, .49, .18, .025, soft);
  roundedBox(M.teal, -.98, .51, -2.55, .38, .055, .20, .016, soft);
  box(M.steel, -.98, .54, -2.55, .14, .025, .045);
  box(M.ivory, -.98, .31, -2.645, .17, .09, .012);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .48 } };
}
