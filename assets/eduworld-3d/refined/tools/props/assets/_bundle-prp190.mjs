// Korean neighbourhood residents and family visitors. The source colours below
// are read per GLB variant and stay on the same garment/accessory parts.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'c132-caregiver-with-infant-001-v1': {
    kind: 'caregiver', skin: [.5841, .3005, .1714], cloth: [.5333, .5089, .7011],
    hair: [.1651, .1500, .1274], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], head: [0, 1.59367, -.02569],
  },
  'c132-caregiver-with-infant-002-v1': {
    kind: 'caregiver', skin: [.4910, .2623, .1651], cloth: [.4397, .6038, .5457],
    hair: [.2582, .1441, .0802], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], pony: true, head: [0, 1.62492, -.04012],
  },
  'c132-shopping-resident-001-v1': {
    kind: 'shopper', skin: [.3968, .1878, .1095], cloth: [.5333, .5089, .7011],
    hair: [.1195, .0865, .0723], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], bag: [.4621, .5972, .6514], produce: [.5333, .6038, .3968],
     pose: 'bag', head: [-.03268, 1.52810, -.04186],
  },
  'c132-shopping-resident-002-v1': {
    kind: 'shopper', skin: [.6867, .4125, .2623], cloth: [.4397, .6038, .5457],
    hair: [.0762, .0704, .0648], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], bag: [.4621, .5972, .6514], produce: [.5333, .6038, .3968],
     produce2: [.6724, .4910, .5776], pose: 'guide', pony: true, head: [.02097, 1.55929, -.04028],
  },
  'c132-teen-neighbourhood-visitor-001-v1': {
    kind: 'teen', skin: [.6867, .4125, .2623], cloth: [.5333, .5089, .7011],
    hair: [.3763, .2582, .1620], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], pose: 'bag', head: [-.03506, 1.42065, .02003],
  },
  'c132-teen-neighbourhood-visitor-002-v1': {
    kind: 'teen', skin: [.3968, .1878, .1095], cloth: [.4397, .6038, .5457],
    hair: [.1195, .0865, .0723], dark: [.0976, .1500, .1946], pale: [.8550, .7991, .6867],
    metal: [.3325, .4287, .4621], pose: 'guide', pony: true, head: [.01504, 1.45676, .02116],
  },
};

const M = { SKIN: 0, CLOTH: 1, DARK: 2, HAIR: 3, PALE: 4, METAL: 5, BAG: 6, PRODUCE: 7, PRODUCE2: 8,
  CLOTHSEAM: 9, DARKSEAM: 10, PRINT: 11, BAGSEAM: 12 };
const lin = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
const tint = rgb => [...rgb.map((v, i) => v / lin(PALETTE.white[i] / 255)), 1];
const neutral = [1, 1, 1, 1];

function rb(mat, x, y, z, w, h, d, r = .012, res = .22) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res, uv: .24 });
}
function rb2(mat, x, y, z, w, h, d, r = .012, res = .22) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 2, res, uv: .24 });
}
function flat(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d, { uv: .25 }); }
function beam(mat, a, b, w, d = w, r = .01) {
  const v = b.map((q, i) => q - a[i]), length = Math.hypot(...v);
  const p = rb(mat, 0, 0, 0, w, length, d, r, .25);
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((q, i) => (q + b[i]) / 2),
  });
}
function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing);
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (p.uvs[i] + col) / 2;
    p.uvs[i + 1] = (p.uvs[i + 1] + row) / 2;
  }
  return p;
}
function capTexture() {
  const ivory = `rgb(${PALETTE.ivory.join(',')})`, navy = `rgb(${PALETTE.navy.join(',')})`, steel = `rgb(${PALETTE.steel.join(',')})`;
  const tile = (x, y, title, sub) => `<g transform="translate(${x},${y})"><rect x="4" y="4" width="248" height="120" rx="16" fill="${ivory}" stroke="${steel}" stroke-width="5"/><text x="128" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="32" fill="${navy}">${title}</text><text x="128" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="19" fill="${navy}">${sub}</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${tile(0, 0, '함께 돌봄', '가족과 나란히')}${tile(256, 0, '우리 동네', '장을 봐요')}${tile(0, 128, '동네 친구', '즐겁게 인사해요')}${tile(256, 128, '안전 약속', '천천히 함께')}</svg>`, 512, 256);
}

async function textures() {
  return [
    await fabricTexture(PALETTE.white, { seed: 1901, size: 128 }),
    await paintTexture(PALETTE.white, { seed: 1902, size: 128, chips: 1, under: PALETTE.white }),
    await metalTexture(PALETTE.white, { seed: 1903, size: 128 }),
    await capTexture(),
  ];
}

function materials(c) {
  const darker = rgb => [...rgb.map((v, i) => v * .84 / lin(PALETTE.white[i] / 255)), 1];
  return [
    { name: 'Original skin tone', texture: 0, color: tint(c.skin) },
    { name: 'Original garment colour', texture: 0, color: tint(c.cloth) },
    { name: 'Original trousers and footwear', texture: 1, color: tint(c.dark) },
    { name: 'Original hair colour', texture: 1, color: tint(c.hair) },
    { name: 'Original pale trim and badges', texture: 0, color: tint(c.pale) },
    { name: 'Original blue-grey fittings', texture: 2, color: tint(c.metal) },
    { name: 'Original shopping carrier colour', texture: 0, color: tint(c.bag || c.cloth) },
    { name: 'Original produce accent', texture: 0, color: tint(c.produce || c.cloth) },
    { name: 'Original second produce accent', texture: 0, color: tint(c.produce2 || c.cloth) },
    { name: 'Garment seams in the original hue', texture: 1, color: darker(c.cloth) },
    { name: 'Dark seams and hair detail', texture: 1, color: darker(c.dark) },
    { name: 'Small Korean printed labels', texture: 3, color: neutral },
    { name: 'Bag seams in the original bag hue', texture: 1, color: darker(c.bag || c.cloth) },
  ];
}

function face(c, x, cy, z, w, hh, d) {
  rb2(M.SKIN, x, cy, z, w, hh, d, Math.min(.070, w * .38, hh * .31, d * .40), .34);
  const front = z + d / 2 + .002, eyeY = cy + hh * .11;
  // tiny readable eyes, eyebrows, nose, a gentle smile, and rounded ears
  for (const s of [-1, 1]) {
    flat(M.PALE, x + s * w * .19, eyeY, front, .031, .021, .006);
    flat(M.HAIR, x + s * w * .19, eyeY, front + .004, .011, .015, .005);
    flat(M.HAIR, x + s * w * .19, eyeY + .030, front, .034, .007, .005);
    rb(M.SKIN, x + s * (w / 2 + .002), cy + .005, z, .023, .050, .045, .009, .2);
  }
  flat(M.SKIN, x, cy - .005, front + .006, .018, .028, .012);
  flat(M.HAIR, x, cy - hh * .20, front + .004, .030, .006, .005);
}

function hair(c, x, headY, z, w, hh, d) {
  const capY = headY + hh * .43;
  rb(M.HAIR, x, capY, z - .006, w * 1.04, hh * .27, d * 1.04, .032, .18);
  // soft fringe across the forehead, split into two locks rather than a hard helmet
  for (const s of [-1, 1]) rb(M.HAIR, x + s * w * .20, headY + hh * .29, z + d * .37, w * .40, hh * .16, d * .28, .012, .18);
  if (c.pony) {
    rb(M.HAIR, x + w * .34, headY - hh * .10, z - d * .51, w * .38, hh * .76, d * .43, .028, .42);
    rb(M.HAIR, x + w * .38, headY - hh * .43, z - d * .53, w * .27, .028, d * .30, .012, .42);
    rb(M.HAIR, x + w * .34, headY - hh * .31, z - d * .51, w * .29, .012, d * .22, .004, .42);
  } else {
    rb(M.HAIR, x, headY - hh * .15, z - d * .39, w * .92, hh * .58, d * .28, .023, .18);
  }
}

function shoe(x, z, teen) {
  // The original shoes are compact rounded trainers.  Keep their generous toe
  // and visible sole, but let the slim lower leg show above them.
  rb(M.DARK, x, .054, z, teen ? .112 : .122, .102, .190, .027, .17);
  flat(M.DARKSEAM, x, .024, z + .008, teen ? .105 : .115, .012, .166);
  for (const s of [-1, 1]) flat(M.DARKSEAM, x + s * .017, .091, z + .052, .006, .004, .064);
  for (let i = 0; i < 3; i++) flat(M.PALE, x + (i - 1) * .013, .079, z + .044 - i * .016, .009, .004, .009);
}

function torsoAndLegs(row, c, teen) {
  // Match the source's height split: long, narrow legs overlap the hip of a
  // longer torso.  The overlap is intentional so no empty seam appears at the
  // waist in either the front or rear view.
  const h = row.h, top = h - .37, bottom = h - (teen ? .86 : .84), bodyH = top - bottom, bodyY = (top + bottom) / 2;
  rb(M.CLOTH, 0, bodyY, 0, teen ? .30 : .34, bodyH, teen ? .205 : .215, .068, .20);
  // collar, badge, pocket, seam, buttons, sleeve-cuff details
  beam(M.PALE, [-.052, top - .014, .104], [0, top - .060, .112], .022, .015, .006);
  beam(M.PALE, [.052, top - .014, .104], [0, top - .060, .112], .022, .015, .006);
  rb(M.CLOTHSEAM, .090, bodyY - .005, .112, .078, .082, .012, .008, .12);
  flat(M.PALE, .090, bodyY + .018, .120, .060, .008, .006);
  // Tiny shirt studs are flat-backed so they read clearly without spending
  // rounded-mesh detail on geometry smaller than the face's printed eyes.
  for (let i = 0; i < 3; i++) flat(M.METAL, .006, top - .12 - i * .055, .113, .012, .012, .008);
  flat(M.CLOTHSEAM, 0, bottom + .025, .109, teen ? .19 : .22, .008, .008);
  for (const s of [-1, 1]) {
    rb(M.CLOTH, s * .076, bodyY - bodyH * .03, 0, .142, .112, .172, .034, .18);
    // a same-hue cuff seam and one pale cuff pip
    flat(M.CLOTHSEAM, s * .076, bodyY - bodyH * .03 - .048, .091, .130, .008, .007);
    flat(M.PALE, s * .076, bodyY - bodyH * .03 - .037, .095, .018, .012, .008);
  }

  if (teen) {
    for (const s of [-1, 1]) {
      // Shorts overlap both the shirt hem and the bare calf, as on the
      // original, instead of hovering between the two.
      rb(M.CLOTH, s * .068, .585, -.006, .116, .350, .145, .026, .17);
      flat(M.CLOTHSEAM, s * .068, .414, .082, .108, .008, .007);
      flat(M.CLOTHSEAM, s * .068, .760, .083, .100, .006, .007);
      rb(M.SKIN, s * .068, .260, 0, .073, .350, .102, .024, .17);
      // small knee seams and ankle turn-ups keep the shorts/calf break clear
      flat(M.PALE, s * .068, .436, .066, .011, .010, .008);
      shoe(s * .072, .014, true);
    }
    flat(M.CLOTHSEAM, 0, .748, .086, .010, .235, .006);
  } else {
    // Separate slim trouser legs retain the original long-trouser silhouette.
    // Their tops pass into the shirt's lower edge rather than ending below it.
    for (const s of [-1, 1]) {
      rb(M.DARK, s * .073, .535, -.006, .092, .850, .118, .027, .18);
      flat(M.DARKSEAM, s * .073, .112, .079, .078, .009, .007);
      flat(M.DARKSEAM, s * .073, .960, .079, .072, .007, .006);
      shoe(s * .076, .014, false);
    }
    flat(M.DARKSEAM, 0, .965, .074, .220, .020, .009);
  }

  // The head is deliberately wider and taller than the first pass.  A short
  // neck overlaps the shoulder line and the face, making the figure read as a
  // continuous body rather than three floating blocks.
  // Position the head at its source GLB head-node origin for each original;
  // this also preserves the slight pose-specific offsets of the shoppers and
  // visitors rather than centring every face on a generic mannequin.
  const [headX, headY, headZ] = c.head;
  const headH = teen ? .270 : .290, headW = teen ? .220 : .245, headD = teen ? .190 : .220;
  rb(M.SKIN, headX, headY - .115, headZ, .112, .150, .112, .024, .18);
  face(c, headX, headY, headZ, headW, headH, headD);
  hair(c, headX, headY, headZ, headW, headH, headD);
  return { h, top, bottom, bodyY, bodyH, headY, headH, headW, headD };
}

function hands(x, y, z, spread = 0) {
  rb(M.SKIN, x, y, z, .075, .070, .062, .018, .16);
  if (spread) for (let i = 0; i < 3; i++) {
    const yy = y + (i - 1) * .018;
    rb(M.SKIN, x + spread * (.045 + i * .005), yy, z + .004, .050, .012, .020, .005, .16);
  }
}

function regularArms(row, c, teen, mode) {
  const h = row.h, shY = h - .47;
  const shoulderX = teen ? .137 : .153;
  // The carried-bag hand is on the original +x side; the other hand is relaxed
  // or extended in the two activity/guide variants.
  for (const s of [-1, 1]) {
    const shoulder = [s * shoulderX, shY, 0];
    let elbow, wrist, hand;
    const bagSide = s > 0;
    if (mode === 'guide' && !bagSide) {
      const endX = teen ? -.405 : -.417;
      elbow = [s * (teen ? .275 : .295), shY - .145, .006];
      wrist = [endX + .07, shY - .135, .035];
      hand = [endX, shY - .135, .040];
    } else if (bagSide) {
      const endX = teen ? .300 : (mode === 'guide' ? .355 : .300);
      elbow = [s * (teen ? .220 : .235), shY - .19, .022];
      wrist = [endX, .960, .105];
      hand = [endX, .948, .116];
    } else {
      elbow = [s * .215, shY - .17, .010];
      wrist = [s * .265, shY - .35, .040];
      hand = [s * .278, shY - .36, .045];
    }
    beam(M.CLOTH, shoulder, elbow, teen ? .105 : .118, .132, .034);
    beam(M.CLOTH, elbow, wrist, teen ? .092 : .105, .116, .029);
    flat(M.CLOTHSEAM, wrist[0], wrist[1] + .026, wrist[2] + .048, .087, .008, .006);
    hands(hand[0], hand[1], hand[2], mode === 'guide' && !bagSide ? -1 : 0);
  }
}

function shoppingBag(row, c, teen) {
  const guide = c.pose === 'guide', x = teen ? (guide ? .335 : .275) : (guide ? .345 : .285);
  const cy = teen ? .735 : .755, z = .115, w = teen ? .210 : .205, hh = teen ? .192 : .235, d = teen ? .142 : .125;
  rb(M.BAG, x, cy, z, w, hh, d, teen ? .052 : .027, .17);
  if (teen) {
    // The teen originals carry a soft rounded hip pouch rather than grocery bags.
    rb(M.BAG, x, cy + .028, z + d / 2 + .003, w * .76, .074, .012, .026, .16);
    flat(M.BAGSEAM, x, cy - .028, z + d / 2 + .010, w * .64, .007, .006);
    rb(M.PALE, x + w * .28, cy + .018, z + d / 2 + .012, .024, .022, .008, .005, .14);
  }
  // gusset and top edge, reinforced corners, stitched front panel and printed tag
  flat(M.BAGSEAM, x, cy + hh * .34, z + d / 2 + .002, w * .84, .009, .006);
  flat(M.BAGSEAM, x - w * .40, cy, z + d / 2 + .002, .006, hh * .65, .006);
  flat(M.BAGSEAM, x + w * .40, cy, z + d / 2 + .002, .006, hh * .65, .006);
  for (const s of [-1, 1]) rb(M.METAL, x + s * w * .36, cy + hh * .39, z + d / 2 + .006, .012, .018, .008, .004, .12);
  if (!teen) {
    rb(M.PALE, x, cy - .005, z + d / 2 + .008, w * .58, hh * .38, .012, .009, .16);
    label(1, x, cy - .005, z + d / 2 + .014, w * .54, hh * .34);
  }
  // paired soft handles curve up to meet the holder's hand
  const handleTopY = teen ? .936 : .955;
  for (const s of [-1, 1]) {
    beam(M.METAL, [x + s * w * .34, cy + hh * .40, z], [x + s * w * .25, handleTopY, z], .018, .017, .006);
    beam(M.METAL, [x + s * w * .25, handleTopY, z], [x - s * w * .08, handleTopY + .012, z], .018, .017, .006);
  }
  // a few groceries peek above the rim in the source's own green / pink accents
  if (!teen) {
    rb(M.PRODUCE, x - .042, cy + hh * .50, z, .055, .050, .050, .020, .16);
    rb(M.PRODUCE, x + .020, cy + hh * .49, z + .010, .046, .058, .043, .020, .16);
    if (c.produce2) rb(M.PRODUCE2, x + .055, cy + hh * .49, z - .006, .040, .052, .040, .018, .16);
  }
}

function caregiver(row, c) {
  const parts = torsoAndLegs(row, c, false), h = row.h;
  // Soft structured infant carrier, with a matching rear pack as in both originals.
  rb(M.CLOTH, 0, 1.205, -.235, .326, .340, .128, .040, .18);
  rb(M.CLOTH, 0, 1.183, .230, .335, .355, .105, .038, .18);
  flat(M.CLOTHSEAM, 0, 1.015, .285, .270, .008, .006);
  rb(M.PALE, 0, 1.095, .289, .060, .036, .010, .008, .14);
  label(0, 0, 1.095, .294, .054, .030);
  // Infant in a small matching wrap, face and bib remain separate from the carrier.
  rb(M.CLOTH, 0, 1.235, .325, .240, .190, .100, .036, .17);
  face(c, 0, 1.437, .322, .132, .150, .116);
  for (const s of [-1, 1]) {
    flat(M.HAIR, s * .025, 1.447, .383, .008, .009, .004);
    beam(M.PALE, [s * .145, h - .34, .065], [s * .205, 1.045, .235], .035, .022, .010);
    // adult arms cradle the carrier at both sides
    const sh = [s * .151, h - .47, .006], elbow = [s * .214, 1.107, .105], wrist = [s * .170, 1.145, .260];
    beam(M.CLOTH, sh, elbow, .116, .135, .033);
    beam(M.CLOTH, elbow, wrist, .102, .122, .030);
    flat(M.CLOTHSEAM, s * .190, 1.105, .167, .076, .008, .006);
    hands(s * .155, 1.145, .285, 0);
    // buckles, webbing guides, and stitching on the carrier shoulder and waist
    rb(M.METAL, s * .174, 1.245, .293, .035, .027, .014, .007, .14);
    flat(M.PALE, s * .132, 1.006, .298, .042, .018, .006);
  }
  // Little wrap folds and a soft bib make the baby read at the same glance as the source.
  flat(M.PALE, 0, 1.262, .380, .088, .048, .008);
  flat(M.CLOTHSEAM, 0, 1.178, .380, .165, .008, .006);
  for (const s of [-1, 1]) flat(M.CLOTHSEAM, s * .060, 1.216, .380, .007, .078, .006);
  // backpack label, two zipper pulls, and low-profile back seams
  label(3, 0, 1.223, -.299, .140, .074, '-z');
  flat(M.CLOTHSEAM, 0, 1.040, -.304, .250, .008, .006);
  for (const s of [-1, 1]) {
    rb(M.METAL, s * .130, 1.048, -.304, .014, .025, .012, .004, .12);
    flat(M.CLOTHSEAM, s * .157, 1.205, -.169, .008, .220, .006);
  }
  // The source has a diagonally crossing pale strap, visible over each shoulder.
  beam(M.PALE, [-.139, h - .315, .090], [.088, 1.010, .289], .027, .018, .008);
  beam(M.PALE, [.139, h - .315, .090], [-.088, 1.010, .289], .027, .018, .008);
  return parts;
}

function personWithBag(row, c) {
  const teen = c.kind === 'teen';
  torsoAndLegs(row, c, teen);
  regularArms(row, c, teen, c.pose);
  shoppingBag(row, c, teen);
}

function fitExact(row) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const center = [(hi[0] + lo[0]) / 2, lo[1], (hi[2] + lo[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k] + (k === 1 ? 0 : 0);
      const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], l = Math.hypot(...n) || 1;
      p.normals[i] = n[0] / l; p.normals[i + 1] = n[1] / l; p.normals[i + 2] = n[2] / l;
    }
    const q = p.positions, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < q.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], q[i + k]); max[k] = Math.max(max[k], q[i + k]); }
    p.box = { min, max };
  }
}

export default async function make(row) {
  const c = ORIGINAL[row.short];
  if (!c) throw new Error(`Unknown prp190 model: ${row.short}`);
  if (c.kind === 'caregiver') caregiver(row, c); else personWithBag(row, c);
  fitExact(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points`);
  return { materials: materials(c), textures: await textures(), bake: { rays: 32, far: .16, strength: .22 } };
}
