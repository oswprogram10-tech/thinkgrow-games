// The six originals were inspected separately. Their material factors are white;
// COLOR_0 stores these linear colours. Every source colour stays on its own part.
import { PALETTE } from '../../style.mjs';
import { soft, round, beam, ring, cup, stamp, topArt, curveBack, scoopSeat, box, transform, verifyGeometry } from './_bundle-prp108-geometry.mjs';
import { bundleTextures } from './_bundle-prp108-textures.mjs';

const SOURCE = {
  'interior-workbench-001': {
    edge: [.16513219475746155, .6038273572921753, .6239603757858276, 1],
    ivory: [1, .9386857151985168, .7379103899002075, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
    rubber: [.039546236395835876, .05448027700185776, .06847816705703735, 1],
    metal: [.3324515223503113, .40724021196365356, .47353148460388184, 1],
  },
  'interior-workbench-003': {
    edge: [.5840784311294556, .31398871541023254, .12477181851863861, 1],
    ivory: [1, .9386857151985168, .7379103899002075, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
    rubber: [.039546236395835876, .05448027700185776, .06847816705703735, 1],
    metal: [.3324515223503113, .40724021196365356, .47353148460388184, 1],
    brass: [.7011018991470337, .4677838087081909, .14995978772640228, 1],
  },
  'interior-workbench-002': {
    edge: [.5840784311294556, .31398871541023254, .12477181851863861, 1],
    ivory: [1, .9386857151985168, .7379103899002075, 1],
    mat: [.7379103899002075, .8148465752601624, .8148465752601624, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
    rubber: [.039546236395835876, .05448027700185776, .06847816705703735, 1],
  },
  'interior-chair-001': {
    seat: [.16513219475746155, .6038273572921753, .6239603757858276, 1],
    back: [.5840784311294556, .31398871541023254, .12477181851863861, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
  },
  'interior-chair-002': {
    seat: [.2158605009317398, .47353148460388184, .31398871541023254, 1],
    back: [.2158605009317398, .47353148460388184, .31398871541023254, 1],
    ivory: [1, .9386857151985168, .7379103899002075, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
  },
  'interior-chair-003': {
    seat: [.08865558356046677, .34670406579971313, .6307571530342102, 1],
    frame: [.03433980792760849, .07036009430885315, .12477181851863861, 1],
    metal: [.3324515223503113, .40724021196365356, .47353148460388184, 1],
  },
};

const shade = (c, k) => c.map((v, i) => i === 3 ? v : v * k);
const linear = c => [...c.map(v => { const a = v / 255; return a <= .04045 ? a / 12.92 : ((a + .055) / 1.055) ** 2.4; }), 1];
const P = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, linear(v)]));

function materialsFor(source) {
  const materials = [], M = {};
  const add = (name, color, texture) => {
    const id = materials.length;
    materials.push({ name, color, ...(texture !== undefined ? { texture } : {}) });
    M[name] = id; return id;
  };
  for (const [name, color] of Object.entries(source)) {
    add(name, color, name === 'edge' && source.brass || name === 'edge' && source.mat || name === 'back' && !source.ivory ? 1 : name === 'metal' || name === 'brass' ? 2 : 0);
  }
  if (M.metal === undefined) add('metal', P.steel, 2);
  if (M.rubber === undefined) add('rubber', shade(source.frame, .65), 0);
  if (M.ivory === undefined) add('ivory', P.ivory, 0);
  if (M.brass === undefined) add('brass', P.brass, 2);
  add('print', [1, 1, 1, 1], 3);
  add('glass', P.sky, 0);
  add('teal', P.teal, 0);
  add('peach', P.peach, 0);
  add('blush', P.blush, 0);
  add('butter', P.butter, 0);
  add('navy', P.navy, 0);
  add('inset', shade(source.seat || source.ivory, .72), 0);
  if (source.mat) add('matPrint', source.mat, 3);
  if (source.ivory) add('ivoryPrint', source.ivory, 3);
  return { materials, M };
}

function screw(M, x, y, z, radius = .006, axis = 'z') {
  round(M.metal, x, y, z, radius, .0025, axis, 8);
  if (axis === 'z') box(M.frame, x, y, z + .0014, radius * 1.05, .0014, .0005);
  else if (axis === 'y') box(M.frame, x, y + .0014, z, radius * 1.05, .0005, .0014);
}

function tableBase(row, M, woodworking) {
  const z = woodworking ? -.125 : 0;
  // The woodworking top is only .8 m deep, offset behind the projecting vise.
  soft(M.edge, 0, .78, z, row.w, .065, .8, .011, { seg: 2, res: .35, uv: 1.2 });
  soft(M.ivory, 0, .81825, z, row.w - .025, .0135, .775, .005, { seg: 2, res: .35 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * .995, lz = z + sz * .345;
    soft(M.frame, x, .395, lz, .045, .71, .045, .006, { res: .4 });
    soft(M.rubber, x, .0275, lz, .085, .055, .085, .009);
    soft(M.metal, x, .056, lz, .052, .012, .052, .003);
    soft(M.frame, x, .724, lz, .058, .045, .058, .004);
    screw(M, x, .72, lz + sz * .030, .005);
  }
  for (const sz of [-1, 1]) soft(M.frame, 0, .728, z + sz * .327, 1.975, .025, .025, .004, { res: 2 });
  for (const sx of [-1, 1]) soft(M.frame, sx * .979, .728, z, .025, .025, .66, .004);
  // A narrow lamination seam leaves the original edge colour on all four sides.
  soft(M.ivory, 0, .8095, z + .397, 2.066, .003, .002, .0006);
  return z;
}

function beaker(M, x, z, radius, height) {
  const y = .825;
  cup(M.glass, x, y, z, radius, height);
  round(M.teal, x, y + height - .023, z, radius - .0053, .002, 'y', 14);
  stamp(M.print, 'scale', x, y + height * .51, z + radius + .0004, radius * .8, height * .67);
}

function tableTag(M, cell, front) {
  soft(M.ivory, -.58, .717, front - .043, .275, .047, .006, .004);
  stamp(M.print, cell, -.58, .717, front - .0396, .269, .043);
}

function science(row, M) {
  tableBase(row, M, false);
  tableTag(M, 'science', .4);
  // The two source service pedestals stay at the original back-left/back-right.
  for (const x of [-.85, .85]) {
    soft(M.metal, x, .831, -.3, .108, .012, .108, .004);
    soft(M.metal, x, .9125, -.3, .08, .175, .08, .009);
    screw(M, x - .034, .838, -.258, .004, 'y');
  }
  round(M.metal, -.85, 1.025, -.3, .014, .091, 'y', 12);
  round(M.metal, -.775, row.h - .016, -.3, .016, .15, 'x', 12);
  round(M.metal, -.711, 1.055, -.3, .012, .033, 'y', 10);
  round(M.frame, -.711, 1.037, -.3, .013, .005, 'y', 10);
  soft(M.teal, -.847, .999, -.247, .052, .013, .021, .004);
  stamp(M.print, 'water', -.85, .931, -.2596, .069, .032);
  // Small opaque socket insert, switch, and recessed contacts on the right post.
  soft(M.ivory, .85, .932, -.257, .056, .079, .006, .007);
  for (const dx of [-.012, .012]) for (const dy of [-.014, .014]) round(M.frame, .85 + dx, .938 + dy, -.2532, .0045, .001, 'z', 8);
  soft(M.blush, .85, .983, -.255, .021, .009, .006, .002);
  stamp(M.print, 'power', .85, .861, -.2593, .070, .026);
  // A little drip tray, not a new sink cut into the original tabletop.
  soft(M.metal, -.693, .832, -.247, .226, .014, .166, .010);
  soft(M.glass, -.693, .840, -.247, .195, .003, .136, .001);
  for (let i = 0; i < 3; i++) soft(M.metal, -.72 + i * .027, .842, -.244, .007, .002, .067, .0005);
  beaker(M, -.27, -.16, .043, .125);
  beaker(M, -.10, -.16, .033, .087);
  soft(M.ivory, .21, .827, .08, .33, .004, .22, .001);
  stamp(M.print, 'worksheet', .21, .8294, .08, .33, .22, 'up');
  const pencil = round(M.teal, .35, .835, .19, .005, .21, 'x', 8);
  transform(pencil, { rotY: -7, about: [.35, .835, .19] });
  soft(M.metal, .59, .832, -.16, .16, .014, .11, .008);
  round(M.ivory, .59, .843, -.16, .045, .008, 'y', 12);
  round(M.peach, .58, .849, -.16, .014, .006, 'y', 10);
}

function woodworking(row, M) {
  tableBase(row, M, true);
  tableTag(M, 'wood', .275);
  // Fixed jaw, moving navy jaw and brass lead screw retain the source layout.
  soft(M.metal, .75, .848, .235, .25, .136, .18, .010, { seg: 2 });
  soft(M.metal, .75, .916, .296, .25, .008, .038, .002);
  soft(M.frame, .75, .89, .385, .25, .055, .055, .007);
  soft(M.metal, .75, .916, .384, .244, .008, .044, .002);
  round(M.brass, .75, .89, .445, .018, .16, 'z', 12);
  for (let i = 0; i < 4; i++) ring(M.brass, .75, .89, .433 + i * .015, .018, .0016, { axis: 'z', steps: 10, sides: 4 });
  round(M.brass, .75, .89, .50, .009, .145, 'x', 10);
  round(M.brass, .68, .89, .50, .013, .009, 'x', 10);
  round(M.brass, .82, .89, .50, .013, .009, 'x', 10);
  stamp(M.print, 'caution', .75, .89, .413, .104, .026);
  for (const x of [.653, .847]) screw(M, x, .846, .3255, .007);
  // Bench-dog holes are neutral printed insets, preserving the ivory laminate.
  for (let i = 0; i < 6; i++) stamp(M.ivoryPrint, 'hole', -.67 + i * .19, .8251, .17, .026, .026, 'up');
  soft(M.edge, -.39, .839, -.31, .32, .028, .11, .005, { uv: .45 });
  const offcut = soft(M.edge, -.28, .863, -.31, .25, .020, .075, .003, { uv: .45 });
  transform(offcut, { rotY: -12, about: [-.28, .863, -.31] });
  // A low mallet, measured ruler, plan, pencil and a few clean curls of wood.
  soft(M.edge, -.69, .868, -.20, .085, .074, .12, .010, { seg: 2 });
  round(M.brass, -.565, .842, -.20, .012, .25, 'x', 10);
  soft(M.ivory, .16, .827, -.20, .35, .004, .22, .001);
  stamp(M.print, 'plan', .16, .8294, -.20, .35, .22, 'up');
  stamp(M.print, 'ruler', -.24, .8253, .07, .47, .055, 'up');
  const pencil = round(M.teal, .255, .836, -.065, .0055, .19, 'x', 8);
  transform(pencil, { rotY: -12, about: [.255, .836, -.065] });
  for (const [x, z, r] of [[-.08, -.35, .018], [-.15, -.37, .014]]) {
    ring(M.edge, x, .836, z, r, .0025, { steps: 8, sides: 4, start: .2, end: 5.3 });
  }
}

function artCabinet(M, x) {
  // Original ivory hanging boxes, now with inset fronts and recessed pulls.
  for (const sx of [-1, 1]) soft(M.ivory, x + sx * .09, .60, .1, .02, .28, .6, .004);
  soft(M.ivory, x, .469, .1, .18, .018, .6, .004);
  box(M.ivory, x, .60, -.191, .18, .26, .018);
  for (const y of [.535, .665]) {
    soft(M.ivory, x, y, .380, .174, .117, .012, .005);
    box(M.inset, x, y + .056, .387, .15, .0015, .001);
    for (const dx of [-.027, .027]) box(M.metal, x + dx, y + .021, .391, .008, .010, .010);
    soft(M.metal, x, y + .021, .397, .068, .009, .005, .002);
  }
  stamp(M.print, x < 0 ? 'tools' : 'materials', x, .643, .3864, .095, .024);
}

function art(row, M) {
  tableBase(row, M, false);
  tableTag(M, 'art', .4);
  artCabinet(M, -.85); artCabinet(M, .85);
  topArt(soft(M.matPrint, 0, .84, 0, .9, .022, .5, .007, { seg: 2, res: .35 }), 'grid', 0, 0, .9, .5);
  soft(M.ivory, -.67, .8265, -.02, .29, .003, .30, .001);
  stamp(M.print, 'sketch', -.67, .8282, -.02, .29, .30, 'up');
  // Every art supply is flat: this variant has only 26 mm above its tabletop.
  round(M.ivory, .665, .831, -.22, .092, .012, 'y', 20);
  round(M.inset, .69, .8375, -.182, .014, .001, 'y', 10);
  for (const [dx, dz, mat] of [[-.052, -.024, M.teal], [-.018, -.049, M.blush], [.026, -.039, M.butter], [.052, -.005, M.navy]]) {
    round(mat, .665 + dx, .839, -.22 + dz, .013, .004, 'y', 10);
  }
  soft(M.edge, .69, .830, .17, .29, .010, .105, .004);
  for (let i = 0; i < 3; i++) {
    const x = .61 + i * .068;
    round(i === 1 ? M.teal : M.brass, x, .841, .165, .0045, .17, 'z', 8);
    round(M.metal, x, .841, .072, .0055, .029, 'z', 8);
    soft(M.ivory, x, .841, .048, .011, .009, .024, .003);
  }
  for (let i = 0; i < 2; i++) {
    const x = -.56 + i * .1;
    soft(M.ivory, x, .833, .29, .073, .016, .027, .005);
    soft(i ? M.blush : M.teal, x, .842, .29, .028, .0015, .025, .0005);
    round(M.metal, x - .04, .833, .29, .008, .012, 'x', 8);
  }
  topArt(soft(M.print, .63, .831, .32, .18, .012, .09, .004), 'cloth', .63, .32, .18, .09);
}

function chairFrame(M) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * .16, z = sz * .16;
    soft(M.frame, x, .206, z, .042, .388, .042, .006);
    soft(M.rubber, x, .012, z, .048, .024, .048, .007);
    soft(M.frame, x, .359, z, .062, .019, .062, .004);
    screw(M, x, .351, z + .032, .005);
  }
  for (const sz of [-1, 1]) soft(M.frame, 0, .345, sz * .16, .31, .026, .025, .004);
  for (const sx of [-1, 1]) soft(M.frame, sx * .16, .345, 0, .025, .026, .31, .004);
}

function chair(row, M) {
  const stool = row.short.endsWith('003'), arms = row.short.endsWith('002');
  chairFrame(M);
  scoopSeat(soft(M.seat, 0, .4, 0, .42, .065, .43, .022, { seg: 2, res: .09, uv: .45 }));
  // A subtle moulded lip under the seat, in the seat's own colour.
  soft(M.seat, 0, .374, 0, .408, .013, .417, .006, { res: .5 });
  soft(M.ivory, 0, .344, .1745, .139, .029, .004, .003);
  stamp(M.print, stool ? 'stool' : arms ? 'arm' : 'class', 0, .344, .1769, .135, .027);
  if (stool) {
    // The source stool really has both four legs AND a steel central pedestal.
    round(M.metal, 0, .19, 0, .035, .38, 'y', 14);
    round(M.metal, 0, .309, 0, .044, .030, 'y', 14);
    round(M.frame, 0, .328, 0, .037, .009, 'y', 14);
    ring(M.metal, 0, .18, 0, .182, .013, { steps: 24, sides: 6 });
    for (const sx of [-1, 1]) beam(M.metal, [sx * .035, .18, 0], [sx * .174, .18, 0], .016);
    for (const sx of [-1, 1]) soft(M.rubber, sx * .119, .19, .119, .041, .008, .021, .003);
    screw(M, .038, .308, .029, .005);
  } else {
    for (const sx of [-1, 1]) {
      soft(M.frame, sx * .16, .61, -.17, .04, .42, .04, .006, { res: .4 });
      soft(M.rubber, sx * .16, .535, -.145, .030, .027, .014, .004);
    }
    curveBack(soft(M.back, 0, .74, -.171, .42, .22, .06, .015,
      { seg: 2, res: .1, uv: .55 }), .42);
    for (const sx of [-1, 1]) for (const y of [.67, .803]) {
      const x = sx * .157;
      const z = -.141 + .016 * (x / .21) ** 2 - .006 * (y - .63) / .22;
      screw(M, x, y, z + .001, .006);
    }
    soft(M.ivory, 0, .735, -.140, .153, .035, .010, .004);
    stamp(M.print, arms ? 'arm' : 'class', 0, .735, -.1347, .147, .030);
    // Back-facing fastening plates and a small maintenance tag read from behind.
    for (const sx of [-1, 1]) {
      soft(M.frame, sx * .16, .671, -.195, .049, .035, .009, .004);
      round(M.metal, sx * .16, .671, -.200, .006, .002, 'z', 8);
    }
    if (arms) {
      for (const sx of [-1, 1]) {
        beam(M.frame, [sx * .18, .42, .14], [sx * .25, .57, .14], .028);
        beam(M.frame, [sx * .16, .61, -.17], [sx * .25, .57, -.17], .028);
        soft(M.ivory, sx * .25, .57, 0, .05, .05, .4, .012, { seg: 2, res: .2 });
        for (const z of [-.14, .14]) screw(M, sx * .25, .596, z, .005, 'y');
      }
    }
  }
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw Error(`prp108: unknown asset ${row.short}`);
  const { materials, M } = materialsFor(source);
  if (row.short === 'interior-workbench-001') science(row, M);
  else if (row.short === 'interior-workbench-003') woodworking(row, M);
  else if (row.short === 'interior-workbench-002') art(row, M);
  else chair(row, M);
  const count = verifyGeometry(row);
  console.log(`  prp108 geometry: ${count} points; source colours retained`);
  const textures = await bundleTextures();
  if (textures.length > 6) throw Error('prp108 texture budget exceeded');
  // Keep the source colours clear; a short AO reach shades joints without
  // turning a broad ivory top or coloured seat grey.
  return { materials, textures, bake: { far: .12, strength: .27 } };
}
