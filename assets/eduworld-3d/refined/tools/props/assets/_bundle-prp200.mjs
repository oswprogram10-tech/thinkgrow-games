// Security guards, railway safety workers and school safety supporters.
// Each original is sampled independently; source silhouettes, poses, skin,
// hair, uniforms, hats, reflective strips and equipment remain in place.
import { allParts, transform } from '../../kit.mjs';
import { readOriginal, sourcePart, colorKey } from './_bundle-prp200-source.mjs';
import { soft, surface, seam, outline, patch, stud, ring, finish } from './_bundle-prp200-geometry.mjs';
import { BASES, TILES, bundleTextures } from './_bundle-prp200-textures.mjs';

const same = (a, b) => colorKey(a) === colorKey(b);
const shade = (c, k) => c.map(v => v * k);

export default async function make(row) {
  const source = readOriginal(row.short), cs = source.components;
  const role = row.short.includes('facility-security') ? 'guard' : row.short.includes('railway') ? 'rail' : 'school';
  const S = row.h / 1.77;
  const torso = cs[13], [X, Y] = torso.center, [TW, TH] = torso.size;
  const uniformC = torso.color, navyC = cs[0].color;
  const head = cs.find(c => c.size[0] > .25 && c.size[1] > .30 && c.center[1] > row.h * .8 && c.center[1] < row.h * .93);
  const skinC = head.color;
  const hair = cs.find(c => c.center[1] > row.h * .92 && c.size[0] > .25 && c.size[1] > .09 && c.size[1] < .14);
  const hairC = hair.color;
  const ivoryC = cs.find(c => c.color[0] > .8 && c.color[1] > .75 && c.color[2] > .65).color;
  const slateC = cs.find(c => c.color[0] > .32 && c.color[0] < .34 && c.color[1] > .42 && c.color[1] < .44)?.color || cs[0].color;
  const tanC = cs.find(c => c.color[0] > .60 && c.color[0] < .61 && c.color[1] > .42 && c.color[1] < .43).color;
  const hat = cs.find(c => c.center[1] > row.h * .92 && c.size[0] > .30 && c.size[1] > .15);
  const materials = [], cache = new Map();
  function mat(c, texture, name = 'original component') {
    const key = `${colorKey(c)}:${texture ?? 'matte'}`;
    if (cache.has(key)) return cache.get(key);
    const factor = c.map((v, k) => v / (texture === undefined ? 1 : BASES[texture][k]));
    const index = materials.length;
    materials.push({ name: `${name} (${colorKey(c)})`, color: [...factor, 1], ...(texture === undefined ? {} : { texture }) });
    cache.set(key, index); return index;
  }
  function printMat(name, tint) {
    const index = materials.length;
    materials.push({ name, texture: 4, ...(tint ? { color: [...tint.map((v, k) => v / BASES[1][k]), 1] } : {}) });
    return index;
  }
  const uniform = mat(uniformC, 0, 'source uniform fabric');
  const thread = mat(shade(uniformC, .76), undefined, 'matching uniform topstitch');
  const edge = mat(shade(uniformC, 1.045), undefined, 'matching uniform edge');
  const navyThread = mat(shade(navyC, 1.20), undefined, 'navy pressed seams');
  const rubber = mat(shade(navyC, .70), undefined, 'thin navy sole and controls');
  const ivory = mat(ivoryC, 1, 'source warm ivory trim');
  const ivoryThread = mat(shade(ivoryC, .82), undefined, 'ivory reflective band stitching');
  const slate = mat(slateC, 2, 'source blue grey fittings');
  const slateDark = mat(shade(slateC, .65), undefined, 'blue grey grille slots');
  const tan = mat(tanC, 0, 'source tan pouch');
  const tanThread = mat(shade(tanC, .74), undefined, 'tan pouch stitching');
  const woodLine = mat(shade(tanC, .78), undefined, 'wood grip bands');
  const hatThread = mat(shade(hat.color, .76), undefined, 'hat seams in source hat hue');
  const print = printMat('shared Korean IDs and safety labels');
  const clothPrint = printMat('same colour safety printing on uniform and flags', uniformC);
  const tanPrint = printMat('debossed safety mark in source tan', tanC);

  // Bevel the source's simple boxes and smoothly shade curved source parts.
  // No original component is removed or relocated, including fingers and hair.
  for (const c of cs) {
    const isUniform = same(c.color, uniformC), isNavy = same(c.color, navyC), isTan = same(c.color, tanC);
    const shaft = isTan && c.size[1] > .30 && c.size[0] < .04;
    const fabric = isUniform && c.center[1] < row.h * .82 || isNavy && c.center[1] > .16 && c.center[1] < row.h * .60;
    const texture = shaft ? 3 : fabric || isTan ? 0 : same(c.color, slateC) ? 2 : same(c.color, skinC) || same(c.color, hairC) ? undefined : 1;
    const m = mat(c.color, texture, `source ${shaft ? 'wood' : fabric ? 'fabric' : 'surface'}`);
    if (c.uniquePositions === 8) soft(m, ...c.center, ...c.size, Math.min(.006, Math.min(...c.size) * .20));
    else allParts().push(sourcePart(c, m, .48));
  }

  // Tailored same-colour collar, placket, tiny buttons, hem and back yoke.
  for (const s of [-1, 1]) {
    const x = X + s * .043 * S, y = torso.max[1] - .029 * S, z = surface(torso, x, y) + .004;
    const collar = soft(uniform, x, y, z, .061 * S, .029 * S, .009 * S, .0035);
    transform(collar, { rotZ: s * 24, about: [x, y, z] });
  }
  seam(thread, torso, [[X, torso.max[1] - .074 * S], [X, Y - .030 * S], [X, torso.min[1] + .035 * S]], .0021 * S);
  for (const dy of [-.065, -.116, -.167]) {
    const y = Y + dy * S;
    stud(slate, X + .009 * S, y, surface(torso, X + .009 * S, y) + .002, .0031 * S);
  }
  for (const side of [-1, 1]) {
    seam(thread, torso, [-.36, -.18, 0, .18, .36].map(t => [X + TW * t, torso.min[1] + (.027 + Math.abs(t) * .014) * S]), .0018 * S, side);
    seam(thread, torso, [-.34, -.17, 0, .17, .34].map(t => [X + TW * t, torso.max[1] - (.061 + Math.abs(t) * .026) * S]), .0019 * S, side);
  }
  seam(thread, torso, [[X, torso.min[1] + .047 * S], [X, Y - .02 * S], [X, torso.max[1] - .073 * S]], .0017 * S, -1);
  // Two shaped back seams make the uniform read as sewn workwear.
  for (const s of [-1, 1]) seam(thread, torso, [[X + s * TW * .28, torso.max[1] - .087 * S], [X + s * TW * .25, Y], [X + s * TW * .27, torso.min[1] + .045 * S]], .0022 * S, -1);

  // Original front vest panels and ivory bands retain their original colours.
  const panels = cs.filter(c => same(c.color, uniformC) && c.uniquePositions === 8 && c.size[1] > .33 && c.size[1] < .39 && c.size[0] < .15);
  for (const panel of panels) {
    outline(thread, panel, ...panel.center.slice(0, 2), panel.size[0] * .87, panel.size[1] * .94, 1, .0017 * S);
  }
  const bands = cs.filter(c => same(c.color, ivoryC) && c.uniquePositions === 8 && c.size[0] > .35 && c.size[1] < .027);
  for (const band of bands) for (const s of [-1, 1]) {
    seam(ivoryThread, band, [[band.min[0] + .009 * S, band.center[1] + s * band.size[1] * .31], [band.center[0], band.center[1] + s * band.size[1] * .31], [band.max[0] - .009 * S, band.center[1] + s * band.size[1] * .31]], .0012 * S);
  }

  // A sewn chest pocket and a clipped short pen sit between the existing bands.
  const pocketX = X + .112 * S, pocketY = Y - .008 * S;
  const pocketSurface = panels.find(c => c.center[0] > X) || torso;
  const pocketZ = surface(pocketSurface, pocketX, pocketY) + .004 * S;
  soft(uniform, pocketX, pocketY, pocketZ, .073 * S, .058 * S, .008 * S, .004);
  const pocket = { center: [pocketX, pocketY, pocketZ], min: [pocketX - .0365 * S, pocketY - .029 * S, pocketZ - .004 * S], max: [pocketX + .0365 * S, pocketY + .029 * S, pocketZ + .004 * S] };
  // The small pocket's source is a plane, so its seam remains an inexpensive quad.
  const pocketComponent = { ...pocket, positions: [[pocket.min[0], pocket.min[1], pocket.max[2]], [pocket.max[0], pocket.min[1], pocket.max[2]], [pocket.max[0], pocket.max[1], pocket.max[2]], [pocket.min[0], pocket.max[1], pocket.max[2]]], sourceIndices: [0, 1, 2, 0, 2, 3] };
  outline(thread, pocketComponent, pocketX, pocketY, .062 * S, .047 * S, 1, .0016 * S);
  soft(rubber, pocketX + .017 * S, pocketY + .029 * S, pocketZ + .004 * S, .0055 * S, .044 * S, .005 * S, .0017);
  soft(slate, pocketX + .020 * S, pocketY + .029 * S, pocketZ + .008 * S, .0027 * S, .020 * S, .0028 * S, .001);

  // Reuse each original's pale badge; school characters also keep the larger ID card.
  const badge = cs.find(c => same(c.color, ivoryC) && c.uniquePositions === 8 && c.size[0] > .08 && c.size[0] < .10 && c.size[1] > .06 && c.size[1] < .08);
  patch(print, badge, badge.center[0], badge.center[1], badge.size[0] * .94, badge.size[1] * .90, { tile: TILES[role] });
  stud(slate, badge.center[0], badge.max[1] - .004 * S, badge.max[2] + .001, .003 * S);
  patch(print, torso, X, Y + TH * .21, .192 * S, .049 * S, { tile: TILES[role === 'guard' ? 'backGuard' : role === 'rail' ? 'backRail' : 'backSchool'], side: -1, nx: 4, ny: 2 });

  // Shoulder epaulettes and cuffs follow this source's relaxed or raised arm.
  const shoulders = cs.filter(c => same(c.color, uniformC) && c.size[0] > .13 && c.size[0] < .16 && c.size[1] > .13 && c.size[1] < .16 && c.center[1] > row.h * .72);
  for (const c of shoulders) {
    const shoulderY = surface(c, c.center[0], c.center[2], 1, true);
    soft(uniform, c.center[0], shoulderY + .001 * S, c.center[2], .068 * S, .008 * S, .027 * S, .0025);
    seam(thread, c, [[c.center[0] - .032 * S, c.center[2]], [c.center[0], c.center[2]], [c.center[0] + .032 * S, c.center[2]]], .006 * S, 1, true);
    stud(slate, c.center[0], c.center[1] + c.size[1] * .18, surface(c, c.center[0], c.center[1] + c.size[1] * .18) + .0015, .0032 * S);
  }
  const cuffs = cs.filter(c => same(c.color, uniformC) && c.size[0] > .104 && c.size[0] < .117 && c.size[1] > .10 && c.size[1] < .13);
  for (const cuff of cuffs) {
    seam(thread, cuff, [-.28, 0, .28].map(t => [cuff.center[0] + cuff.size[0] * t, cuff.center[1] - cuff.size[1] * .19]), .0019 * S);
    stud(slate, cuff.center[0] + .014 * S, cuff.center[1] - .012 * S, surface(cuff, cuff.center[0] + .014 * S, cuff.center[1] - .012 * S) + .001, .0031 * S);
  }

  // Pressed trousers, small belt loops, low shoe soles, toe seams and laces.
  for (const i of [1, 7]) {
    const leg = cs[i], shoe = cs[i - 1], x = leg.center[0];
    for (const side of [-1, 1]) seam(navyThread, leg, [[x, leg.min[1] + .075 * S], [x, leg.center[1]], [x, leg.max[1] - .045 * S]], .0015 * S, side);
    seam(rubber, shoe, [-.31, -.15, 0, .15, .31].map(t => [shoe.center[0] + shoe.size[0] * t, shoe.min[1] + .020 * S]), .0032 * S);
    seam(navyThread, shoe, [-.29, -.14, 0, .14, .29].map(t => [shoe.center[0] + shoe.size[0] * t, shoe.center[2] + (.075 - Math.abs(t) * .025) * S]), .0016 * S, 1, true);
    for (const dz of [.012, .035, .058]) seam(slate, shoe, [[shoe.center[0] - .021 * S, shoe.center[2] + dz * S], [shoe.center[0] + .021 * S, shoe.center[2] + dz * S]], .0023 * S, 1, true);
    patch(navyThread, shoe, shoe.center[0], shoe.max[1] - .033 * S, .016 * S, .022 * S, { side: -1 });
  }
  const hips = cs[12], beltY = torso.min[1] - .022 * S;
  for (const side of [-1, 1]) {
    seam(navyThread, hips, [-.36, 0, .36].map(t => [X + hips.size[0] * t, beltY]), .0028 * S, side);
    for (const s of [-1, 1]) patch(navyThread, hips, X + s * .102 * S, beltY, .007 * S, .025 * S, { side });
  }
  outline(slate, hips, X, beltY, .025 * S, .017 * S, 1, .0025 * S);
  for (const s of [-1, 1]) {
    outline(navyThread, hips, X + s * .084 * S, beltY - .054 * S, .061 * S, .044 * S, -1, .0017 * S);
    stud(slate, X + s * .084 * S, beltY - .039 * S, surface(hips, X + s * .084 * S, beltY - .039 * S, -1) - .0014, .0028 * S, -1);
  }

  // Original cap / railway hat: stitched band, crown seams, little eyelets,
  // front shield and rear adjustment. Keep tan shells tan and caps uniform-coloured.
  for (const side of [-1, 1]) {
    seam(hatThread, hat, [-.33, -.17, 0, .17, .33].map(t => [hat.center[0] + hat.size[0] * t, hat.center[1] - .028 * S]), .0022 * S, side);
    seam(hatThread, hat, [[hat.center[0], hat.center[1] - .026 * S], [hat.center[0], hat.center[1] + .020 * S], [hat.center[0], hat.max[1] - .012 * S]], .0017 * S, side);
  }
  patch(print, hat, hat.center[0], hat.center[1] + .008 * S, .032 * S, .025 * S, { tile: TILES.hat, nx: 2, ny: 2 });
  for (const s of [-1, 1]) stud(hatThread, hat.center[0] + s * .091 * S, hat.center[1] - .006 * S, surface(hat, hat.center[0] + s * .091 * S, hat.center[1] - .006 * S) + .001, .0027 * S);
  patch(hatThread, hat, hat.center[0], hat.center[1] - .024 * S, .061 * S, .010 * S, { side: -1, nx: 3 });
  patch(slate, hat, hat.center[0] + .015 * S, hat.center[1] - .024 * S, .012 * S, .014 * S, { side: -1 });
  const brim = cs.find(c => same(c.color, hat.color) && c.center[1] > row.h * .90 && c.size[0] > .20 && c.size[1] < .027);
  seam(hatThread, brim, [-.36, -.18, 0, .18, .36].map(t => [brim.center[0] + t * brim.size[0], brim.center[2] + brim.size[2] * (.30 - Math.abs(t) * .24)]), .0022 * S, 1, true);
  // The source eyes, smile, ears and individual hair styles remain intact.
  for (const eye of source.nodes.filter(n => n.name.startsWith('eye.'))) {
    stud(ivory, eye.translation[0] - .0023 * S, eye.translation[1] + .0036 * S, eye.translation[2] + .0012, .0015 * S, 1, 6);
  }

  const pouch = cs.find(c => c.uniquePositions === 8 && c.size[0] > .12 && c.size[0] < .15 && c.size[1] > .16 && c.size[1] < .19 && c.center[1] > row.h * .51 && c.center[1] < row.h * .57);
  const shaft = cs.find(c => same(c.color, tanC) && c.size[1] > .30 && c.size[0] < .04);
  if (role !== 'rail') {
    // Warm tan waist pouch: folded flap, stitches, snap, rivets and a small deboss.
    for (const s of [-1, 1]) {
      soft(tan, pouch.center[0] + s * pouch.size[0] * .29, pouch.max[1] + .007 * S, pouch.min[2] + .010 * S, .016 * S, .039 * S, .009 * S, .003);
    }
    soft(tan, pouch.center[0], pouch.max[1] - .022 * S, pouch.max[2] + .002 * S, pouch.size[0] * .88, .035 * S, .008 * S, .004);
    outline(tanThread, pouch, pouch.center[0], pouch.center[1] - .008 * S, pouch.size[0] * .83, pouch.size[1] * .81, 1, .0017 * S);
    for (const s of [-1, 1]) stud(slate, pouch.center[0] + s * pouch.size[0] * .32, pouch.max[1] - .020 * S, pouch.max[2] + .007 * S, .0033 * S);
    stud(slate, pouch.center[0], pouch.max[1] - .031 * S, pouch.max[2] + .007 * S, .004 * S);
    patch(tanPrint, pouch, pouch.center[0], pouch.center[1] - .026 * S, .047 * S, .022 * S, { tile: TILES.pouch });
  }

  if (role === 'guard') {
    // The original tie, flashlight, key ring and three dangling keys stay on their own sides.
    const tie = cs.find(c => same(c.color, slateC) && c.uniquePositions === 8 && c.size[1] > .20 && c.size[0] < .04);
    soft(slate, tie.center[0], tie.max[1] - .011 * S, tie.max[2] + .001, .031 * S, .029 * S, .007 * S, .004);
    seam(slateDark, tie, [[tie.center[0], tie.min[1] + .012 * S], [tie.center[0], tie.max[1] - .035 * S]], .0017 * S);
    const torch = cs.find(c => same(c.color, navyC) && c.size[0] > .07 && c.size[0] < .09 && c.size[1] > .14 && c.size[1] < .16);
    patch(slate, torch, torch.center[0], torch.center[1] + .027 * S, .018 * S, .027 * S, { nx: 2, ny: 2, lift: .0024 });
    stud(rubber, torch.center[0], torch.center[1] + .027 * S, surface(torch, torch.center[0], torch.center[1] + .027 * S) + .0032, .0047 * S);
    for (const dy of [-.038, -.014, .010, .034]) seam(rubber, torch, [-.29, 0, .29].map(t => [torch.center[0] + t * torch.size[0], torch.center[1] + dy * S]), .0032 * S);
    for (const dy of [-.052, -.025, .002, .029]) seam(woodLine, shaft, [[shaft.center[0] - .009 * S, shaft.center[1] + dy * S], [shaft.center[0] + .009 * S, shaft.center[1] + dy * S]], .0024 * S);
    const lens = cs.find(c => same(c.color, ivoryC) && c.size[0] > .10 && c.size[1] < .024 && Math.abs(c.center[0] - torch.center[0]) < .01);
    const loop = Array.from({ length: 17 }, (_, i) => { const a = i * Math.PI / 8; return [lens.center[0] + Math.cos(a) * .032 * S, lens.center[2] + Math.sin(a) * .032 * S]; });
    seam(ivoryThread, lens, loop, .0022 * S, 1, true);
    for (const key of cs.filter(c => same(c.color, slateC) && c.uniquePositions === 8 && c.size[0] < .014 && c.size[1] > .05 && c.size[1] < .065)) {
      for (const dy of [.009, .019]) soft(slate, key.max[0] + .001 * S, key.min[1] + dy * S, key.center[2], .009 * S, .005 * S, .008 * S, .0014);
    }
    const keyring = cs.find(c => same(c.color, slateC) && c.size[0] > .08 && c.size[0] < .09 && c.size[1] > .08 && c.size[1] < .09);
    if (keyring) {
      soft(tan, keyring.center[0] + .021 * S, keyring.center[1] + .030 * S, keyring.center[2], .017 * S, .031 * S, .007 * S, .003);
      stud(slate, keyring.center[0] + .021 * S, keyring.center[1] + .039 * S, keyring.max[2] + .001, .0025 * S);
    }
  } else if (role === 'rail') {
    // The flat hand flag keeps the original ochre / light-blue face and wooden pole.
    const flag = cs.find(c => same(c.color, uniformC) && c.uniquePositions === 8 && c.size[0] > .24 && c.size[1] > .14 && c.size[1] < .17);
    outline(thread, flag, flag.center[0], flag.center[1], flag.size[0] * .92, flag.size[1] * .87, 1, .0022 * S);
    outline(thread, flag, flag.center[0], flag.center[1], flag.size[0] * .92, flag.size[1] * .87, -1, .0018 * S);
    patch(clothPrint, flag, flag.center[0] + .006 * S, flag.center[1], flag.size[0] * .82, .046 * S, { tile: TILES.flag });
    for (const s of [-1, 1]) patch(edge, flag, flag.min[0] + .012 * S, flag.center[1] + s * .043 * S, .015 * S, .005 * S);
    // Original blue-grey radio: inset display, speaker grille, controls, case seam and antenna.
    outline(slateDark, pouch, pouch.center[0], pouch.center[1], pouch.size[0] * .88, pouch.size[1] * .90, 1, .0018 * S);
    patch(print, pouch, pouch.center[0], pouch.center[1] + .031 * S, .081 * S, .051 * S, { tile: TILES.radio });
    for (const dy of [-.013, -.025, -.037, -.049]) patch(slateDark, pouch, pouch.center[0] - .006 * S, pouch.center[1] + dy * S, .067 * S, .003 * S);
    for (const s of [-1, 1]) stud(ivory, pouch.center[0] + s * .037 * S, pouch.min[1] + .018 * S, pouch.max[2] + .002, .004 * S);
    for (const s of [-1, 1]) stud(slateDark, pouch.center[0] + s * .049 * S, pouch.max[1] - .014 * S, pouch.max[2] + .002, .0028 * S);
    soft(slate, pouch.max[0] - .014 * S, pouch.max[1] + .007 * S, pouch.center[2], .019 * S, .024 * S, .020 * S, .003);
    const antenna = cs.find(c => same(c.color, navyC) && c.size[1] > .15 && c.size[0] < .02 && c.center[1] > 1.0);
    seam(rubber, antenna, [[antenna.center[0], antenna.min[1] + .010 * S], [antenna.center[0], antenna.max[1] - .008 * S]], .0022 * S);
    for (const dy of [-.04, -.01, .02]) seam(woodLine, shaft, [[shaft.center[0] - .009 * S, shaft.center[1] + dy * S], [shaft.center[0] + .009 * S, shaft.center[1] + dy * S]], .0022 * S);
  } else {
    // Original circular school safety paddle, ivory centre strip and wooden handle.
    const sign = cs.find(c => same(c.color, uniformC) && c.size[0] > .28 && c.size[1] > .28 && c.size[2] < .04);
    const stripe = cs.find(c => same(c.color, ivoryC) && c.size[0] > .17 && c.size[1] > .03 && c.size[1] < .04 && Math.abs(c.center[0] - sign.center[0]) < .01);
    for (const side of [-1, 1]) ring(thread, sign, sign.size[0] * .447, .0038 * S, side);
    patch(print, stripe, stripe.center[0], stripe.center[1], stripe.size[0] * .95, stripe.size[1] * .89, { tile: TILES.sign });
    patch(clothPrint, sign, sign.center[0], sign.center[1], .095 * S, .035 * S, { tile: TILES.sleeve, side: -1 });
    for (const s of [-1, 1]) stud(slate, sign.center[0], sign.center[1] + s * .092 * S, surface(sign, sign.center[0], sign.center[1] + s * .092 * S) + .001, .0035 * S);
    soft(uniform, sign.center[0], sign.center[1] - .077 * S, sign.min[2] - .002 * S, .075 * S, .038 * S, .008 * S, .004);
    for (const s of [-1, 1]) stud(slate, sign.center[0] + s * .026 * S, sign.center[1] - .077 * S, sign.min[2] - .0065 * S, .0032 * S, -1);
    for (const dy of [-.038, -.010, .018]) seam(woodLine, shaft, [[shaft.center[0] - .008 * S, shaft.center[1] + dy * S], [shaft.center[0] + .008 * S, shaft.center[1] + dy * S]], .0022 * S);
    const card = cs.find(c => same(c.color, ivoryC) && c.uniquePositions === 8 && c.size[0] > .10 && c.size[0] < .12 && c.size[1] > .10 && c.size[1] < .13);
    patch(print, card, card.center[0], card.center[1], card.size[0] * .92, card.size[1] * .93, { tile: TILES.schoolCard });
    outline(ivoryThread, card, card.center[0], card.center[1], card.size[0] * .95, card.size[1] * .95, 1, .0014 * S);
    soft(slate, card.center[0], card.max[1] + .001 * S, card.max[2] + .001, .019 * S, .010 * S, .004 * S, .002);
  }

  finish(row);
  const textures = await bundleTextures(ivoryC);
  if (textures.length > 6) throw Error(`${row.short}: texture budget exceeded`);
  return { materials, textures, bake: { strength: .12, far: .12, rays: 32 } };
}
