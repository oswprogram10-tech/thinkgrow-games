import { ellipsoid, tubePath, membrane, fitToCatalog } from './_bundle-prp239-geometry.mjs';
import { sourcePalette, sourceMaterial } from './_bundle-prp239-materials.mjs';
import { allParts } from '../../kit.mjs';

const E = ellipsoid;
const T = tubePath;
const scaled = (color, factor) => color.map(value => Math.min(1, value * factor));

function eyePair(dark, glint, positions, size = .014) {
  for (const [x, y, z] of positions) {
    const side = Math.sign(x || 1);
    E(dark, x, y, z, size, size * .95, size * .62, 7, 10);
    E(glint, x - side * size * .22, y + size * .24, z + size * .55, size * .25, size * .23, size * .15, 5, 8);
  }
}

function paw(material, x, y, z, sx, sy, sz, noseMat, claws = 3) {
  E(material, x, y, z, sx, sy, sz, 7, 10);
  for (let i = 0; i < claws; i++) {
    const dx = (i - (claws - 1) / 2) * sx * .72;
    E(noseMat, x + dx, y - sy * .12, z + sz * .72, sx * .16, sy * .14, sz * .22, 5, 8);
  }
}

function anteater(row, p) {
  const [coat, muzzle, tail, ink, eye, glint] = [p.body[0], p.body[1], p.body[3], p.body[2], p.eyes[0], p.eyes[1]];
  // Long, low body; the broad, tapered brush tail stays behind the shoulders.
  E(0, 0, .405, .12, .142, .162, .47, 9, 14);
  E(0, 0, .61, .66, .112, .115, .16, 8, 12);
  E(2, 0, .285, -.66, .226, .215, .557, 9, 14);
  // The signature tapering muzzle points straight toward +Z.
  T(1, [[0, .59, .755], [0, .55, .88], [0, .47, 1.055], [0, .405, 1.205]], [.086, .064, .036, .012], 10);
  E(3, 0, .402, 1.213, .018, .018, .012, 6, 8);
  for (const side of [-1, 1]) {
    E(0, side * .086, .704, .61, .042, .05, .035, 7, 10);
    E(3, side * .099, .686, .656, .008, .008, .006, 5, 8);
    const legs = [
      [[side * .105, .34, .39], [side * .115, .20, .43], [side * .125, .075, .455]],
      [[side * .095, .32, -.20], [side * .11, .17, -.27], [side * .12, .065, -.30]],
    ];
    for (const path of legs) {
      T(0, path, [.052, .037, .026], 8);
      paw(0, path[2][0], .035, path[2][2] + .018, .035, .026, .055, 3, 2);
    }
  }
  eyePair(4, 5, [[-.077, .648, .748], [.077, .648, .748]], .014);
  // Small fur creases on the brush and soft belly folds give the broad surfaces scale.
  for (const z of [-.96, -.82, -.68, -.54, -.40]) {
    const y = .285 + .212 * Math.sqrt(Math.max(.08, 1 - ((z + .66) / .557) ** 2));
    T(3, [[-.11, y, z], [0, y + .006, z + .012], [.11, y, z]], [.0032, .0032, .0032], 6);
  }
  T(0, [[-.108, .29, -.02], [-.11, .275, .15], [-.105, .29, .31]], .003, 6);
}

function sloth(row, p) {
  const fur = p.body[1], pawColor = p.body[0], eye = p.eyes[0], glint = p.eyes[1];
  // Face hangs below the compact chest; four long limbs reach up and curl around a branch.
  E(0, 0, .448, -.012, .125, .285, .125, 9, 14);
  E(0, 0, .142, .226, .132, .142, .132, 8, 12);
  E(2, 0, .426, .119, .075, .14, .03, 7, 10);
  eyePair(3, 4, [[-.057, .186, .348], [.057, .186, .348]], .014);
  E(2, 0, .136, .36, .022, .016, .009, 6, 8);
  T(2, [[-.027, .108, .354], [0, .097, .363], [.027, .108, .354]], [.003, .003, .003], 6);
  // Clinging limbs make the original hanging pose unmistakable, with a short curved claw on each paw.
  const arms = [
    [[-.078, .62, .04], [-.14, .70, .12], [-.255, .775, .20], [-.316, .81, .28], [-.286, .77, .337]],
    [[.078, .62, .04], [.14, .70, .12], [.255, .775, .20], [.316, .81, .28], [.286, .77, .337]],
    [[-.08, .60, -.05], [-.145, .69, -.14], [-.26, .77, -.23], [-.316, .81, -.31], [-.282, .76, -.34]],
    [[.08, .60, -.05], [.145, .69, -.14], [.26, .77, -.23], [.316, .81, -.31], [.282, .76, -.34]],
  ];
  for (const path of arms) {
    T(0, path, [.036, .032, .029, .026, .022], 8);
    E(0, ...path[4], .031, .029, .031, 6, 9);
    const sign = Math.sign(path[4][0]);
    T(1, [path[4], [path[4][0] - sign * .018, path[4][1] - .025, path[4][2] + Math.sign(path[4][2]) * .018], [path[4][0] - sign * .032, path[4][1] - .046, path[4][2] + Math.sign(path[4][2]) * .030]], [.012, .008, .002], 7);
  }
  // Fine fur ridges follow the torso and the little rounded feet touch the low edge of the source silhouette.
  for (const z of [-.072, -.034, .004, .042]) {
    T(2, [[-.075, .44, z], [-.09, .45, z + .018], [-.075, .46, z + .035]], [.0025, .0025, .0025], 6);
  }
  for (const side of [-1, 1]) {
    E(1, side * .072, .018, -.018, .045, .018, .04, 6, 8);
    T(1, [[side * .09, .04, -.025], [side * .12, .02, -.035], [side * .135, .004, -.04]], [.010, .007, .002], 6);
  }
}

function bat(row, p) {
  const body = p.body[0], wing = p.body[1], rib = p.body[2], inner = p.body[3], eye = p.eyes[0], glint = p.eyes[1];
  E(0, 0, .232, -.008, .092, .15, .165, 8, 12);
  E(0, 0, .357, .084, .074, .076, .077, 8, 12);
  // Broad scalloped membranes, fanned from the shoulders, with dark finger-bone supports.
  const outline = [[.075, .315, .005], [.205, .445, .015], [.515, .315, .035], [.485, .155, .030], [.402, .19, .025], [.35, .088, .018], [.28, .155, .014], [.205, .055, .008], [.14, .145, .006], [.075, .17, .002]];
  membrane(1, outline, [.19, .245, .025], 1);
  membrane(1, outline, [.19, .245, .025], -1);
  const ribs = [
    [[.07, .30, .04], [.19, .39, .055], [.515, .315, .06]],
    [[.07, .28, .03], [.17, .28, .045], [.402, .19, .05]],
    [[.065, .25, .02], [.14, .22, .035], [.35, .088, .045]],
    [[.055, .22, .01], [.11, .20, .025], [.205, .055, .035]],
  ];
  for (const path of ribs) for (const side of [-1, 1]) T(0, path.map(q => [q[0] * side, q[1], q[2]]), [.016, .012, .004], 7);
  // The small body feet hang below the wing roots; pink inner ears and muzzle stay near the face.
  for (const side of [-1, 1]) {
    T(0, [[side * .055, .17, .005], [side * .075, .10, -.015], [side * .08, .025, -.025]], [.024, .018, .012], 7);
    paw(0, side * .08, .012, -.038, .033, .015, .038, 2, 2);
    T(3, [[side * .042, .405, .103], [side * .064, .454, .105], [side * .078, .475, .105]], [.028, .020, .006], 7);
    E(3, side * .038, .399, .15, .022, .025, .008, 6, 8);
  }
  eyePair(4, 5, [[-.034, .373, .157], [.034, .373, .157]], .012);
  E(2, 0, .324, .159, .021, .015, .011, 6, 8);
  // Tiny membrane edge folds follow the scallops without obscuring the silhouette.
  for (const side of [-1, 1]) {
    T(2, [[side * .26, .17, .037], [side * .325, .13, .041], [side * .35, .088, .045]], [.003, .003, .002], 6);
    T(2, [[side * .41, .205, .033], [side * .455, .18, .038], [side * .485, .155, .04]], [.003, .003, .002], 6);
  }
}

function armadillo(row, p) {
  const body = p.body[0], shell = p.body[1], bands = p.body[2], nose = p.body[3], eye = p.eyes[0], glint = p.eyes[1];
  E(0, 0, .178, .105, .132, .145, .438, 9, 14);
  // Six overlapping dome plates create the armadillo's unmistakable banded carapace.
  const centers = [-.012, .064, .14, .216, .292, .368, .444];
  for (const z of centers) E(1, 0, .238, z, .19, .161, .056, 7, 12);
  for (const z of centers.slice(0, -1).map(v => v + .038)) {
    const arch = [];
    for (let i = 0; i <= 6; i++) {
      const x = -.18 + i * .36 / 6;
      const y = .238 + .161 * Math.sqrt(Math.max(.015, 1 - (x / .19) ** 2)) + .002;
      arch.push([x, y, z]);
    }
    T(2, arch, .0034, 6);
    for (const side of [-1, 1]) E(2, side * .141, .227, z, .006, .007, .009, 5, 7);
  }
  // Long tapering rear tail and the small pointed head at the front are aligned to +Z.
  T(0, [[0, .145, -.23], [0, .135, -.39], [0, .11, -.57], [0, .085, -.748]], [.055, .038, .020, .005], 8);
  E(2, 0, .267, .535, .104, .095, .13, 8, 12);
  T(2, [[0, .275, .60], [0, .252, .66], [0, .225, .735], [0, .207, .758]], [.073, .052, .026, .010], 8);
  E(3, 0, .211, .758, .014, .013, .009, 5, 8);
  eyePair(4, 5, [[-.073, .343, .675], [.073, .343, .675]], .014);
  // Four short, splayed legs and blunt claws show beneath the low shell.
  for (const side of [-1, 1]) for (const z of [-.17, .37]) {
    const path = [[side * .085, .17, z], [side * .125, .10, z + .025], [side * .13, .045, z + .035]];
    T(0, path, [.043, .032, .022], 7);
    paw(0, side * .13, .025, z + .05, .035, .022, .055, 3, 3);
  }
  // Fine edge piping emphasizes each plate and the low rim of the shell.
  T(2, [[-.17, .18, -.005], [-.19, .25, .15], [-.17, .37, .34]], [.003, .003, .003], 6);
  T(2, [[.17, .18, -.005], [.19, .25, .15], [.17, .37, .34]], [.003, .003, .003], 6);
}

function monkey(row, p) {
  const coat = p.body[0], shade = p.body[0].map(v => v * .88), eye = p.eyes[0], glint = p.eyes[1];
  // Seated torso and round head preserve the original small-bodied, large-headed proportions.
  E(0, 0, .535, .004, .158, .245, .153, 9, 14);
  E(0, 0, .735, .075, .092, .10, .092, 8, 12);
  E(0, 0, .862, .265, .158, .164, .139, 9, 14);
  for (const side of [-1, 1]) {
    E(0, side * .145, .944, .253, .052, .057, .047, 7, 10);
    E(1, side * .145, .944, .294, .025, .03, .010, 6, 8);
    const arm = [[side * .105, .68, .11], [side * .18, .57, .17], [side * .214, .43, .22], [side * .195, .344, .28]];
    T(0, arm, [.045, .034, .028, .023], 8);
    E(0, ...arm[3], .035, .028, .04, 6, 9);
    const leg = [[side * .095, .39, -.018], [side * .18, .28, .075], [side * .232, .16, .21], [side * .205, .06, .337]];
    T(0, leg, [.072, .055, .037, .027], 8);
    E(0, side * .205, .047, .365, .063, .034, .095, 7, 10);
    for (let toe = -1; toe <= 1; toe++) {
      T(1, [[side * .205 + toe * .029, .047, .405], [side * .205 + toe * .03, .039, .444], [side * .205 + toe * .03, .034, .454]], [.012, .008, .003], 6);
    }
  }
  // A long, curling tail sweeps behind to the right, as in the source pose.
  T(0, [[0, .39, -.105], [.055, .32, -.24], [.16, .31, -.375], [.275, .43, -.422], [.305, .60, -.365], [.29, .70, -.29]], [.035, .030, .024, .021, .017, .008], 8);
  eyePair(3, 4, [[-.075, .879, .394], [.055, .879, .397]], .016);
  E(2, -.01, .835, .398, .044, .035, .020, 6, 9);
  E(3, -.01, .824, .416, .010, .008, .006, 5, 7);
  // Tiny forehead tufts, palm pads and knee dimples add expression without enlarging the figure.
  E(0, 0, 1.008, .256, .034, .023, .032, 6, 8);
  for (const side of [-1, 1]) {
    E(1, side * .19, .348, .30, .018, .016, .009, 5, 7);
    E(1, side * .232, .162, .24, .015, .015, .009, 5, 7);
  }
}

function kangaroo(row, p) {
  const coat = p.body[0], pink = p.body[1], shade = p.body[0].map(v => v * .84), eye = p.eyes[0], glint = p.eyes[1];
  // Upright torso, long ears, forearms, powerful bent hind legs, and the grounded tapering tail.
  E(0, 0, .782, .005, .195, .348, .172, 9, 14);
  E(0, 0, 1.055, .104, .13, .19, .12, 8, 12);
  E(0, 0, 1.183, .456, .117, .131, .119, 8, 12);
  for (const side of [-1, 1]) {
    const ear = [[side * .064, 1.27, .444], [side * .086, 1.355, .444], [side * .108, 1.445, .438], [side * .126, 1.522, .43]];
    T(0, ear, [.047, .040, .029, .009], 8);
    const ix = side * .094;
    membrane(1, [[ix - side * .020, 1.292, .450], [ix + side * .018, 1.30, .450], [side * .127, 1.415, .449], [side * .119, 1.471, .447]], [ix, 1.37, .450], 1);
    const arm = [[side * .13, .99, .13], [side * .17, .88, .22], [side * .14, .77, .265], [side * .105, .712, .285]];
    T(0, arm, [.046, .035, .027, .021], 8);
    paw(0, ...arm[3], .027, .023, .034, 2, 2);
    const thigh = [[side * .18, .55, -.035], [side * .24, .42, .12], [side * .235, .25, .30], [side * .195, .10, .48]];
    T(0, thigh, [.078, .078, .061, .035], 9);
    E(0, side * .245, .39, .13, .092, .15, .105, 7, 10);
    E(0, side * .195, .047, .535, .092, .041, .145, 7, 10);
    for (let toe = -1; toe <= 1; toe++) {
      T(2, [[side * .195 + toe * .038, .052, .60], [side * .195 + toe * .04, .041, .657], [side * .195 + toe * .04, .035, .674]], [.014, .009, .003], 6);
    }
  }
  eyePair(3, 4, [[-.061, 1.189, .574], [.053, 1.189, .577]], .014);
  E(3, 0, 1.16, .574, .018, .013, .012, 5, 8);
  // Distinct pouch rim, fine seam, and a joey peeking over the opening.
  E(0, 0, .692, .157, .125, .102, .027, 7, 10);
  T(2, [[-.112, .735, .177], [-.08, .775, .18], [0, .786, .181], [.08, .775, .18], [.112, .735, .177]], [.004, .004, .004, .004, .004], 7);
  E(0, 0, .77, .196, .050, .055, .029, 7, 9);
  eyePair(3, 4, [[-.018, .78, .222], [.018, .78, .222]], .006);
  T(2, [[0, .49, -.08], [0, .36, -.28], [0, .23, -.49], [0, .085, -.669]], [.092, .075, .049, .010], 9);
  // Soft shoulder and belly creases break up the broad coat while retaining its original camel tone.
  for (const side of [-1, 1]) {
    T(2, [[side * .155, .91, .12], [side * .17, .88, .18], [side * .15, .85, .23]], [.003, .003, .003], 6);
    T(2, [[side * .08, .56, .16], [side * .10, .54, .17], [side * .12, .56, .16]], [.003, .003, .003], 6);
  }
}

function buildMaterials(name, source) {
  const body = source.body, eyes = source.eyes;
  if (name.includes('anteater')) return [
    sourceMaterial('Anteater warm taupe coat', body[0]), sourceMaterial('Original slate-blue long muzzle', body[1]),
    sourceMaterial('Original brown brush tail', body[3]), sourceMaterial('Original charcoal nose markings', body[2]),
    sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  if (name.includes('sloth')) return [
    sourceMaterial('Original sloth fur', body[1]), sourceMaterial('Original pale claw tips', body[0]),
    sourceMaterial('Soft fur shadow', scaled(body[1], .88)), sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  if (name.includes('bat')) return [
    sourceMaterial('Original deep brown body and fingers', body[0]), sourceMaterial('Original warm tan wing membranes', body[1]),
    sourceMaterial('Original brown facial accents', body[2]), sourceMaterial('Original rose inner ears', body[3]),
    sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  if (name.includes('armadillo')) return [
    sourceMaterial('Original blue-grey body and legs', body[0]), sourceMaterial('Original warm shell plates', body[1]),
    sourceMaterial('Original shell bands and face', body[2]), sourceMaterial('Original charcoal nose', body[3]),
    sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  if (name.includes('monkey')) return [
    sourceMaterial('Original warm brown coat', body[0]), sourceMaterial('Soft coat markings', scaled(body[0], .88)),
    sourceMaterial('Warm face and muzzle', scaled(body[0], 1.04)), sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  if (name.includes('kangaroo')) return [
    sourceMaterial('Original camel coat', body[0]), sourceMaterial('Original rose inner ears', body[1]),
    sourceMaterial('Subtle coat seam shade', scaled(body[0], .84)), sourceMaterial('Original dark eyes', eyes[0]), sourceMaterial('Original ivory eye glints', eyes[1]),
  ];
  throw new Error(`Unknown prp239 animal ${name}`);
}

export default async function make(row) {
  const source = await sourcePalette(row);
  const materials = buildMaterials(row.short, source);
  if (row.short.includes('anteater')) anteater(row, source);
  else if (row.short.includes('sloth')) sloth(row, source);
  else if (row.short.includes('bat')) bat(row, source);
  else if (row.short.includes('armadillo')) armadillo(row, source);
  else if (row.short.includes('monkey')) monkey(row, source);
  else if (row.short.includes('kangaroo')) kangaroo(row, source);
  else throw new Error(`Unknown prp239 animal ${row.short}`);
  fitToCatalog(row);
  const points = allParts().reduce((total, part) => total + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} vertices exceeds 6000`);
  return { materials, textures: [], bake: { strength: .28, far: .14 } };
}
