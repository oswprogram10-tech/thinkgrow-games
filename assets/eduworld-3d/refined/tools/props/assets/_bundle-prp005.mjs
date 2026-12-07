// Healthcare room sections. Furniture centres, wall extents, and +z fronts follow the original meshes.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { healthcareTextures, TILE } from './_bundle-prp005-textures.mjs';

const M = { WALL: 0, WHITE: 1, WOOD: 2, TEAL: 3, METAL: 4, FABRIC: 5, SOFT: 6,
  ACCENT: 7, NAVY: 8, RUBBER: 9, MINT: 10, BUTTER: 11, SKY: 12, PEACH: 13, SAGE: 14, PRINT: 15 };
// glTF factors multiply linear light. Convert the supplied sRGB palette so cushions and plastics
// retain their intended colour instead of being washed out by a second gamma conversion.
const linear = (n) => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
const rgb = (name) => [...PALETTE[name].map((n) => linear(n / 255)), 1];
const tint = (name) => [...PALETTE[name].map((n, k) => Math.min(1, linear(n / 255) / linear(PALETTE.ivory[k] / 255))), 1];
const small = { seg: 1, res: 3, uv: .45 };
const round = (m, x, y, z, w, h, d, r = .01, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...small, ...opts });
const slab = (m, x, y, z, w, h, d, opts = {}) => box(m, x, y, z, w, h, d, { uv: .5, ...opts });
const cyl = (m, x, y, z, radius, length, axis = 'y', seg = 10) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 3 });

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing);
  const col = tile % 4, row = Math.floor(tile / 4);
  // A half-pixel inset keeps the mipmapped atlas tiles from bleeding into each other.
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col * 128 + .6 + p.uvs[i] * 126.8) / 512;
    p.uvs[i + 1] = (row * 64 + .6 + p.uvs[i + 1] * 62.8) / 512;
  }
  return p;
}

function beam(m, a, b, t = .015, rounded = false) {
  const [dx, dy, dz] = b.map((n, k) => n - a[k]), len = Math.hypot(dx, dy, dz);
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
  const p = rounded ? round(m, 0, 0, 0, t, len, t, t / 3) : slab(m, 0, 0, 0, t, len, t);
  transform(p, { rotX: Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI,
    rotY: 0, about: [0, 0, 0] });
  transform(p, { rotY: Math.atan2(dx, dz) * 180 / Math.PI, about: [0, 0, 0], move: [x, y, z] });
  return p;
}

function screw(x, y, z, facing = '+z') {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  cyl(M.METAL, x, y, z, .009, .004, axis, 6);
  if (axis === 'z') slab(M.NAVY, x, y, z + (facing === '+z' ? .0025 : -.0025), .009, .0017, .001);
}

function wallPicture(tile, x, y, z, w = .57, h = .32) {
  round(M.WOOD, x, y, z, w, h, .03, .012);
  sticker(tile, x, y, z + .016, w - .035, h - .035);
}

function room(row, cfg) {
  const W = row.w, D = row.d, wallH = 1.65, back = -D / 2;
  // The asymmetric shell is deliberate: a full left wall, back wall, and half-length right wall.
  round(M.WOOD, 0, .05, 0, W, .1, D, .018, { res: .65, uv: 1.3 });
  round(M.WALL, 0, .875, back + .056, W, 1.55, .088, .015, { res: .65, uv: 1.2 });
  round(M.WALL, -W / 2 + .056, .875, 0, .088, 1.55, D, .015, { res: .65, uv: 1.2 });
  round(M.WALL, W / 2 - .056, .875, -D / 4, .088, 1.55, D / 2, .015, { res: .65, uv: 1.2 });
  // Washable coloured lower panels, coved baseboards, and continuous protective rails.
  slab(M.ACCENT, 0, .39, back + .104, W - .2, .49, .012, { res: .7, uv: 1 });
  slab(M.ACCENT, -W / 2 + .104, .39, 0, .012, .49, D - .2, { res: .7, uv: 1 });
  slab(M.ACCENT, W / 2 - .104, .39, -D / 4, .012, .49, D / 2 - .1, { res: .7, uv: 1 });
  round(M.TEAL, 0, .64, back + .116, W - .22, .045, .025, .008);
  round(M.TEAL, -W / 2 + .116, .64, .02, .025, .045, D - .24, .008);
  round(M.TEAL, W / 2 - .116, .64, -D / 4, .025, .045, D / 2 - .12, .008);
  slab(M.WHITE, 0, .15, back + .116, W - .22, .1, .025);
  slab(M.WHITE, -W / 2 + .116, .15, 0, .025, .1, D - .22);
  slab(M.WHITE, W / 2 - .116, .15, -D / 4, .025, .1, D / 2 - .12);
  // Rounded wall caps stay inside the original 1.65 m envelope.
  round(M.WHITE, 0, wallH - .018, back + .05, W - .01, .036, .1, .011);
  round(M.WHITE, -W / 2 + .05, wallH - .018, 0, .1, .036, D - .01, .011);
  round(M.WHITE, W / 2 - .05, wallH - .018, -D / 4, .1, .036, D / 2 - .01, .011);
  round(M.TEAL, -W / 2 + .055, .88, D / 2 - .014, .075, 1.48, .026, .008);
  round(M.TEAL, W / 2 - .055, .88, -.012, .075, 1.48, .026, .008);
  // A coloured front floor inset makes the miniature room boundary clear.
  slab(M.TEAL, 0, .083, D / 2 - .007, W - .08, .022, .014);
  const signY = 1.42;
  round(M.TEAL, .04, signY, back + .116, 1.16, .29, .032, .018);
  sticker(cfg.sign, .04, signY, back + .134, 1.1, .26);
  // Exterior trim and a room plaque also finish the reverse view.
  slab(M.ACCENT, 0, .36, back + .004, W - .08, .44, .008, { res: .8 });
  slab(M.ACCENT, -W / 2 + .004, .36, 0, .008, .44, D - .08, { res: .8 });
  slab(M.ACCENT, W / 2 - .004, .36, -D / 4, .008, .44, D / 2 - .08, { res: .8 });
  round(M.WALL, .14, 1.17, back + .008, .87, .22, .014, .006);
  sticker(cfg.sign, .14, 1.17, back + .0001, .83, .19, '-z');
  // Power outlets and a small wall-mounted pump are everyday hospital details.
  round(M.WHITE, W / 2 - .48, .43, back + .132, .16, .09, .018, .008);
  for (const x of [W / 2 - .52, W / 2 - .44]) {
    slab(M.NAVY, x - .009, .436, back + .143, .004, .018, .002);
    slab(M.NAVY, x + .009, .436, back + .143, .004, .018, .002);
  }
  const sx = -W / 2 + .135, sz = .5;
  round(M.TEAL, sx, 1.05, sz, .07, .25, .19, .015);
  round(M.WHITE, sx + .048, 1.04, sz, .07, .19, .13, .013);
  slab(M.METAL, sx + .063, 1.16, sz, .026, .038, .055);
  slab(M.METAL, sx + .09, 1.18, sz, .065, .018, .038);
  sticker(TILE.CLEAN, sx + .085, 1.04, sz, .1, .075, '+x');
  sticker(TILE.HANDS, -W / 2 + .103, 1.36, sz, .36, .19, '+x');
  return { back: back + .115 };
}

function caster(x, z) {
  round(M.TEAL, x, .278, z, .048, .205, .048, .008);
  slab(M.METAL, x, .187, z, .027, .06, .035);
  cyl(M.RUBBER, x, .156, z, .054, .041, 'x', 10);
  cyl(M.METAL, x + .023, .156, z, .022, .006, 'x', 8);
  slab(M.PEACH, x, .188, z + .04, .05, .012, .04);
}

function careBed(x, z, cfg) {
  round(M.TEAL, x, .45, z, .75, .18, 1.45, .025, { res: .55 });
  round(M.WHITE, x, .552, z, .71, .035, 1.38, .015);
  round(M.FABRIC, x, .615, z, .68, .11, 1.32, .045, { seg: 2, res: .6 });
  round(M.FABRIC, x, .725, z - .43, .56, .11, .32, .05, { seg: 2 });
  // Folded blanket with piping and two deliberately loose stitch lines.
  round(M.SOFT, x, .687, z + .17, .65, .032, .62, .014);
  round(M.SOFT, x, .71, z - .085, .64, .024, .105, .011);
  slab(M.WHITE, x, .725, z - .045, .6, .004, .008);
  for (let i = 0; i < 6; i++) slab(M.WHITE, x - .255 + i * .102, .707, z + .438, .04, .003, .005);
  for (const side of [-1, 1]) {
    slab(M.TEAL, x + side * .29, .704, z + .18, .006, .003, .46);
    slab(M.SOFT, x + side * .235, .781, z - .43, .008, .003, .19);
  }
  for (const side of [-1, 1]) for (const end of [-1, 1]) caster(x + side * .3, z + end * .6);
  round(M.TEAL, x, .64, z - .715, .75, .37, .055, .018);
  round(M.WHITE, x, .64, z - .681, .64, .23, .018, .008);
  slab(M.MINT, x, .68, z - .67, .21, .026, .006);
  // Low care rails retain the bed silhouette, with release sleeves and a call remote.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      round(M.METAL, x + side * .377, .665, z + end * .43, .026, .25, .026, .008);
      slab(M.TEAL, x + side * .377, .58, z + end * .43, .043, .043, .045);
    }
    round(M.METAL, x + side * .377, .79, z, .028, .028, .91, .012);
    round(M.TEAL, x + side * .377, .79, z + .3, .037, .039, .13, .011);
  }
  round(M.NAVY, x, .47, z + .74, .31, .19, .025, .01);
  sticker(TILE.CHART, x, .48, z + .754, .27, .15);
  slab(M.WHITE, x, .39, z + .763, .31, .025, .03);
  round(M.WHITE, x + .405, .68, z + .18, .055, .12, .045, .014);
  cyl(M.PEACH, x + .405, .704, z + .205, .014, .006, 'z', 8);
  beam(M.NAVY, [x + .41, .62, z + .18], [x + .41, .43, z + .05], .009);
  if (cfg.icu) {
    // Bedside oxygen connection and short tidy lead, tucked beside the original bed.
    round(M.SKY, x - .43, .48, z - .25, .06, .1, .1, .012);
    beam(M.METAL, [x - .43, .43, z - .25], [x - .43, .24, z - .43], .012);
  }
}

function bottle(x, z, index, cfg) {
  const mats = [M.MINT, M.SKY, M.PEACH], m = mats[index];
  cyl(m, x, .94, z, .088, .24, 'y', 12);
  cyl(M.WHITE, x, 1.063, z, .09, .023, 'y', 12);
  cyl(index === 1 ? M.BUTTER : M.TEAL, x, 1.083, z, .06, .021, 'y', 10);
  const milk = cfg.postpartum;
  sticker(milk ? TILE.MILK : index === 0 ? TILE.CLEAN : index === 1 ? TILE.WATER : TILE.BOTTLE,
    x, .945, z + .0885, .12, .09);
  for (let n = 0; n < 2; n++) slab(M.TEAL, x + .059, .905 + n * .053, z + .066, .019, .005, .005);
  if (milk) {
    cyl(M.PEACH, x, 1.11, z, .024, .033, 'y', 10);
  } else if (index === 0) {
    slab(M.WHITE, x, 1.113, z, .025, .045, .025);
    round(M.WHITE, x + .024, 1.134, z, .095, .02, .035, .006);
  }
}

function station(x, z, cfg, width = 1.5) {
  round(M.WHITE, x, .765, z, width, .09, .68, .028, { res: .65 });
  slab(M.WOOD, x, .737, z + .341, width - .08, .025, .009);
  for (const side of [-1, 1]) {
    round(M.TEAL, x + side * width * .4, .41, z, .07, .62, .54, .014);
    round(M.NAVY, x + side * width * .4, .125, z, .09, .05, .56, .01);
  }
  slab(M.TEAL, x, .67, z - .24, width * .76, .06, .04);
  round(M.MINT, x, .635, z + .23, width * .65, .11, .19, .01);
  round(M.METAL, x, .636, z + .337, .2, .022, .025, .008);
  for (const dx of [-.24, .24]) screw(x + dx, .635, z + .329);
  // Low shelf with neatly folded linen and a supply label.
  round(M.TEAL, x, .315, z, width * .8, .035, .42, .012);
  for (let n = 0; n < 2; n++) round(n ? M.SOFT : M.FABRIC, x - width * .21, .35 + n * .027, z + .01, .32, .025, .27, .01);
  sticker(TILE.TOWELS, x - width * .21, .352, z + .15, .22, .05);
  round(M.TEAL, x, 1.12, z - .25, .7, .6, .06, .025, { res: .5 });
  round(M.NAVY, x, 1.18, z - .213, .63, .4, .014, .01);
  sticker(cfg.icu ? TILE.VITALS : TILE.MOTHER, x, 1.18, z - .204, .59, .36);
  sticker(TILE.CONTROLS, x, .916, z - .217, .52, .065);
  // Cooling vents and a maintenance tag on the monitor reverse.
  for (let n = 0; n < 4; n++) slab(M.NAVY, x + (n - 1.5) * .045, 1.19, z - .282, .018, .13, .003);
  sticker(TILE.SERVICE, x, 1.015, z - .282, .23, .09, '-z');
  slab(M.METAL, x, .83, z - .25, .12, .055, .04);
  beam(M.NAVY, [x + .26, .87, z - .286], [x + .26, .67, z - .31], .009);
  beam(M.NAVY, [x + .26, .67, z - .31], [x + width * .4, .36, z - .28], .009);
  for (let n = 0; n < 3; n++) bottle(x + (n - 1) * .45, z, n, cfg);
  round(M.NAVY, x + .16, .819, z + .21, .26, .013, .15, .006);
  sticker(cfg.postpartum ? TILE.BOOK : TILE.CHART, x + .16, .827, z + .21, .24, .13, 'up');
  slab(M.TEAL, x + .33, .831, z + .21, .014, .014, .13);
}

function rug(x, z, w, d) {
  round(M.SAGE, x, .112, z, w, .024, d, .011);
  // Border stitches along the two exposed front corners.
  for (const side of [-1, 1]) for (let n = 0; n < 3; n++) slab(M.FABRIC, x + side * (w / 2 - .08 - n * .065), .125, z + d / 2 - .055, .035, .002, .009);
}

function teaCarton(x, z, eating) {
  round(M.TEAL, x, 1.02, z, .3, .4, .3, .017);
  round(M.WHITE, x, 1.219, z, .31, .025, .31, .008);
  sticker(eating ? TILE.MEAL : TILE.TEA, x, 1.029, z + .153, .255, .24);
  round(M.WOOD, x, 1.243, z, .09, .026, .065, .008);
  // Small side handle (three pieces, genuinely open in the middle).
  slab(M.METAL, x - .174, 1.115, z, .045, .022, .045);
  slab(M.METAL, x - .174, .955, z, .045, .022, .045);
  round(M.METAL, x - .195, 1.035, z, .025, .18, .045, .009);
}

function bowl(x, z, eating) {
  cyl(M.BUTTER, x, .9, z, .2, .16, 'y', 16);
  cyl(M.WHITE, x, .981, z, .173, .008, 'y', 16);
  cyl(eating ? M.BUTTER : M.PEACH, x, .987, z, .145, .006, 'y', 14);
  for (let n = 0; n < 3; n++) round(n === 0 ? M.SAGE : n === 1 ? M.PEACH : M.BUTTER,
    x + (n - 1) * .072, 1.008, z + (n % 2 ? .028 : -.025), .075, .047, .066, .02);
}

function dining(x, z, eating = false) {
  rug(x, z, 1.8, 1.4);
  round(M.WHITE, x, .765, z, .9, .09, .68, .022);
  slab(M.WOOD, x, .735, z + .341, .84, .028, .008);
  for (const side of [-1, 1]) {
    round(M.TEAL, x + side * .36, .42, z, .07, .6, .54, .012);
    // Original long side blocks become padded bench ends, without moving or enlarging them.
    round(M.WOOD, x + side * .7, .405, z, .18, .57, 1.1, .018);
    round(M.SOFT, x + side * .7, .697, z, .18, .045, 1.08, .019);
    slab(M.NAVY, x + side * .7, .141, z, .16, .04, 1.02);
    slab(M.FABRIC, x + side * .7, .711, z + .49, .13, .003, .007);
  }
  teaCarton(x - .35, z, eating);
  round(M.MINT, x + .28, .815, z + .01, .43, .01, .46, .004);
  bowl(x + .3, z, eating);
  slab(M.METAL, x + .06, .829, z + .17, .018, .012, .19);
  cyl(M.METAL, x + .06, .833, z + .055, .027, .009, 'y', 10);
  round(M.FABRIC, x - .19, .821, z + .23, .19, .018, .14, .006);
  if (!eating) {
    round(M.NAVY, x - .035, .818, z + .23, .24, .014, .14, .005);
    sticker(TILE.JOURNAL, x - .035, .826, z + .23, .22, .12, 'up');
    slab(M.TEAL, x + .108, .824, z + .23, .012, .012, .13);
  }
}

function armchair(x, z) {
  round(M.TEAL, x, .51, z, .6, .12, .6, .025);
  round(M.SOFT, x, .569, z + .018, .55, .035, .53, .016);
  round(M.TEAL, x, .91, z - .26, .6, .7, .1, .027);
  round(M.SOFT, x, .93, z - .203, .53, .55, .022, .01);
  slab(M.FABRIC, x, .701, z - .188, .45, .005, .003);
  for (const side of [-1, 1]) {
    round(M.TEAL, x + side * .24, .295, z, .045, .35, .5, .009);
    slab(M.NAVY, x + side * .24, .132, z, .06, .025, .49);
    round(M.WOOD, x + side * .3, .738, z + .03, .054, .045, .43, .014);
    slab(M.METAL, x + side * .3, .64, z + .11, .018, .17, .018);
    screw(x + side * .242, .514, z + .304);
  }
}

function consultation(x, z) {
  rug(x, z, 1.5, 1.2);
  round(M.MINT, x - .75, .69, z, .08, 1.18, 1.2, .017);
  round(M.MINT, x, .69, z - .6, 1.5, 1.18, .08, .017);
  slab(M.TEAL, x - .75, .67, z, .084, .032, 1.17);
  slab(M.TEAL, x, .67, z - .6, 1.47, .032, .084);
  round(M.WOOD, x - .75, 1.271, z, .084, .018, 1.19, .007);
  round(M.WOOD, x, 1.271, z - .6, 1.49, .018, .084, .007);
  for (const zz of [-.44, .44]) screw(x - .704, 1.18, z + zz, '+x');
  round(M.WHITE, x, .765, z, .9, .09, .68, .022);
  for (const side of [-1, 1]) round(M.TEAL, x + side * .36, .42, z, .07, .6, .54, .012);
  round(M.TEAL, x, 1.045, z - .18, .75, .45, .08, .02);
  round(M.SKY, x, 1.02, z - .12, .6, .3, .025, .009);
  sticker(TILE.MEAL, x, 1.02, z - .106, .57, .27);
  sticker(TILE.CONTROLS, x, .855, z - .137, .36, .035);
  round(M.NAVY, x - .12, .825, z + .19, .26, .016, .16, .005);
  sticker(TILE.CHART, x - .12, .834, z + .19, .235, .14, 'up');
  slab(M.TEAL, x + .08, .836, z + .19, .013, .013, .14);
}

function gaitCapture(x, side) {
  round(M.TEAL, x, 1.3, 0, .15, 2.4, .15, .018, { res: .65 });
  round(M.WHITE, x, 1.9, 0, .95, 1.2, .18, .028, { res: .6, seg: 2 });
  round(M.TEAL, x, 1.91, .097, .85, 1.04, .018, .008);
  round(M.WHITE, x, 1.91, .109, .79, .97, .012, .005);
  sticker(TILE.GAIT_GRAPH, x, 1.92, .117, .72, .56);
  sticker(TILE.GAIT, x, 2.287, .117, .7, .13);
  sticker(TILE.CONTROLS, x, 1.485, .117, .65, .095);
  cyl(M.NAVY, x + side * .28, 2.355, .122, .043, .025, 'z', 12);
  cyl(M.SKY, x + side * .28, 2.355, .137, .023, .007, 'z', 10);
  for (const dx of [-.415, .415]) for (const dy of [-.51, .51]) screw(x + dx, 1.9 + dy, .093);
  // Rear access panel, cooling slots, captive hinges, and the pole clamp.
  round(M.WALL, x, 1.91, -.097, .8, 1.01, .018, .008);
  for (const dx of [-.34, .34]) for (const dy of [-.43, .43]) screw(x + dx, 1.9 + dy, -.109, '-z');
  for (let n = 0; n < 5; n++) slab(M.TEAL, x - .17 + n * .085, 2.2, -.108, .045, .008, .004);
  sticker(TILE.SERVICE, x, 1.62, -.11, .47, .16, '-z');
  slab(M.METAL, x, 1.83, -.13, .24, .065, .065);
  slab(M.METAL, x, 2.09, -.13, .24, .065, .065);
  beam(M.NAVY, [x, 1.83, -.163], [x, 1.05, -.1], .013);
  round(M.NAVY, x, .13, 0, .3, .06, .33, .012);
  for (let n = 0; n < 3; n++) slab(M.BUTTER, x + side * .077, .53 + n * .15, .01, .007, .013, .09);
}

function gaitRoom(row) {
  for (const side of [-1, 1]) gaitCapture(side * 1.1, side);
  round(M.WHITE, 0, .104, 0, .96, .008, 2.26, .003);
  for (let n = -4; n <= 4; n++) slab(M.TEAL, 0, .116, n * .25, .8, .02, .025);
  for (const z of [-.61, .39]) sticker(TILE.FOOT, 0, .128, z, .43, .29, 'up');
  sticker(TILE.START, 0, .11, 1.285, .58, .18, 'up');
  for (const side of [-1, 1]) {
    const x = side * .6;
    cyl(M.TEAL, x, .9, 0, .04, 2.08, 'z', 12);
    for (const end of [-1, 1]) {
      cyl(M.TEAL, x, .5, end, .031, .8, 'y', 10);
      round(M.NAVY, x, .119, end, .145, .038, .16, .012);
      cyl(M.METAL, x, .32, end, .038, .045, 'y', 10);
      for (const dx of [-.046, .046]) slab(M.METAL, x + dx, .14, end, .014, .006, .017);
      round(M.MINT, x, .9, end * .86, .086, .084, .17, .018);
    }
  }
  round(M.WHITE, 1.1, 1.06, .105, .21, .14, .055, .015);
  sticker(TILE.CALL, 1.1, 1.06, .134, .18, .11);
  wallPicture(TILE.BREATH, -.85, 1.18, -row.d / 2 + .115, .48, .28);
}

const CONFIG = {
  'fac-mf-242-v1': { kind: 'gait', sign: TILE.GAIT, color: 'mint', fabric: 'sky' },
  'fac-mf-211-v1': { kind: 'delivery', sign: TILE.DELIVERY, color: 'peach', fabric: 'peach' },
  'fac-mf-228-v1': { kind: 'mind', sign: TILE.MIND, color: 'lilac', fabric: 'lilac' },
  'fac-mf-213-v1': { kind: 'postpartum', sign: TILE.POSTPARTUM, color: 'blush', fabric: 'blush', postpartum: true },
  'fac-mf-224-v1': { kind: 'eating', sign: TILE.EATING, color: 'mint', fabric: 'mint' },
  'fac-mf-183-v1': { kind: 'icu', sign: TILE.ICU, color: 'sky', fabric: 'sky', icu: true },
};

export default async function make(row) {
  const cfg = CONFIG[row.short];
  if (!cfg) throw Error(`Unknown prp005 asset ${row.short}`);
  const shell = room(row, cfg);
  switch (cfg.kind) {
    case 'gait': gaitRoom(row); break;
    case 'delivery':
      careBed(-1, -.64, cfg); station(1.15, -.72, cfg);
      wallPicture(TILE.FLOWERS, -1.15, 1.16, shell.back, .66, .34);
      break;
    case 'mind':
      careBed(-.72, -.48, cfg); dining(.828, -.54);
      wallPicture(TILE.REST, -.85, 1.13, shell.back, .64, .32);
      break;
    case 'postpartum':
      station(-.72, -.48, cfg);
      wallPicture(TILE.FLOWERS, 1.02, 1.16, shell.back, .62, .36);
      break;
    case 'eating':
      armchair(-.72, -.48); consultation(.828, -.54); dining(0, .66, true);
      wallPicture(TILE.BREATH, -.92, 1.35, shell.back, .62, .23);
      break;
    case 'icu':
      careBed(-.72, -.48, cfg); station(.828, -.54, cfg);
      wallPicture(TILE.HANDS, -.85, 1.12, shell.back, .56, .28);
      break;
  }
  const count = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`${row.short}: ${count} points exceeds 10000`);
  return {
    materials: [
      { name: 'Warm butter washable wall paint', texture: 0, color: tint('butter') },
      { name: 'Rounded ivory enamel', texture: 0 },
      { name: 'Honey oak with fine grain', texture: 1 },
      { name: 'Teal powder coated frame', texture: 2 },
      { name: 'Brushed fittings', texture: 4 },
      { name: 'Clean woven linen', texture: 3 },
      { name: `${cfg.fabric} woven cushions`, texture: 3, color: rgb(cfg.fabric) },
      { name: `${cfg.color} washable panels`, texture: 0, color: tint(cfg.color) },
      { name: 'Navy controls and trim', color: rgb('navy') },
      { name: 'Charcoal caster rubber', color: rgb('charcoal') },
      { name: 'Mint moulded plastic', texture: 0, color: tint('mint') },
      { name: 'Butter ceramic', texture: 0, color: tint('butter') },
      { name: 'Sky blue opaque inset', texture: 0, color: tint('sky') },
      { name: 'Peach plastic', texture: 0, color: tint('peach') },
      { name: 'Sage woven mats', texture: 3, color: rgb('sage') },
      { name: 'Shared Korean healthcare graphics', texture: 5 },
    ],
    textures: await healthcareTextures(),
    bake: { strength: .43, far: .32, rays: 40 },
  };
}
