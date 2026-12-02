import { ellipsoid, tubePath, membrane, fitToCatalog } from './_bundle-prp239-geometry.mjs';
import { sourcePalette, sourceMaterial } from './_bundle-prp239-materials.mjs';
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { sourceAnatomy, roundedSource, surfacePoint } from './_bundle-prp239-source.mjs';

const E = ellipsoid;
const T = tubePath;
const scaled = (color, factor) => color.map(value => Math.min(1, value * factor));
let furTexture;

function sharedFurTexture() {
  // One neutral nap texture is shared by both repaired animals. Multiplying the
  // source colours by neutral fibres preserves their original hues and placement.
  return furTexture ??= texture(128, (u, v) => {
    const strand = Math.cos(u * Math.PI * 98 + fbm(u, v, 4, 239) * 2);
    const value = 254.6 + (noise(u, v, 64, 239) - .5) * 1.6 - (strand > .95 ? 3.1 : 0);
    return [value, value, value];
  }, { png: true });
}

function surfaceCrease(material, part, path, radius = .0018, facing = {}) {
  return T(material, path.map(point => surfacePoint(part, point, { ...facing, offset: radius * .12 })), radius, 6);
}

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
  // Fine same-coat grooves let the broad, original brown brush read as layered fur.
  for (const z of [-.96, -.82, -.68, -.54, -.40]) {
    const y = .285 + .212 * Math.sqrt(Math.max(.08, 1 - ((z + .66) / .557) ** 2));
    T(2, [[-.11, y, z], [0, y + .006, z + .012], [.11, y, z]], [.0032, .0032, .0032], 6);
  }
  T(0, [[-.108, .29, -.02], [-.11, .275, .15], [-.105, .29, .31]], .003, 6);
}

function sloth(row, p, anatomy) {
  // The source's substantial 0.4 x 0.6 x 0.56 torso stays below its closely raised grips.
  // Component IDs come from the original GLB, including four limbs and all twelve claws.
  const claws = new Set([5, 6, 7, 8, 9, 10, 14, 15, 16, 17, 18, 19]);
  const parts = anatomy.body.map((source, i) => roundedSource(claws.has(i) ? 1 : 0, source, {
    iterations: claws.has(i) ? 0 : 1,
    name: i === 0 ? 'sloth torso' : i === 1 ? 'sloth head' : source.name,
  }));
  anatomy.eyes.forEach((source, i) => roundedSource(i % 2 ? 4 : 3, source, { iterations: 0 }));
  const face = [parts[0], parts[1]];
  // Small muzzle, smiling mouth, brow creases, and individually curved pale claws.
  const nose = surfacePoint(face, [0, .139, 0], { offset: -.004 });
  E(2, ...nose, .021, .012, .009, 5, 8);
  surfaceCrease(2, face, [[-.027, .116, 0], [0, .107, 0], [.027, .116, 0]], .0018);
  for (const side of [-1, 1]) {
    surfaceCrease(2, face, [[side * .034, .205, 0], [side * .060, .216, 0], [side * .084, .207, 0]], .0022);
  }
  // Soft palm webs connect all three claws to each wrist without extending the source pose.
  const grips = [
    [-.164, .786, .2170647, .057, .021, .031],
    [-.148, .780, -.3329353, .044, .019, .030],
    [.190, .786, .2170647, .038, .021, .031],
    [.177, .780, -.3329353, .042, .019, .030],
  ];
  for (const [x, y, z, rx, ry, rz] of grips) {
    const palm = E(0, x, y, z, rx, ry, rz, 6, 10);
    surfaceCrease(5, palm, [[x - rx * .45, 0, z], [x, 0, z + .006], [x + rx * .45, 0, z]], .0015, { axis: 1 });
  }
  // Short, coat-coloured fur strokes follow both faces of the rounded torso.
  for (const side of [-1, 1]) for (const y of [.31, .39, .47]) {
    const x = side * (.095 - (y - .31) * .15);
    surfaceCrease(5, parts[0], [[x, y, 0], [x + side * .008, y - .014, 0], [x + side * .003, y - .030, 0]], .0014);
  }
  for (const x of [-.09, 0, .09]) {
    surfaceCrease(5, parts[0], [[x, .34, 0], [x + .006, .31, 0], [x, .28, 0]], .0015, { side: -1 });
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

function kangaroo(row, p, anatomy) {
  // Reconstruct the original connected, seated pose part by part: upright pear torso,
  // head immediately above it, small forearms, bent hind legs, flat feet and support tail.
  const innerEars = new Set([3, 9]), ears = new Set([2, 3, 8, 9]);
  const parts = anatomy.body.map((source, i) => roundedSource(innerEars.has(i) ? 1 : 0, source, {
    triangle: ears.has(i),
    name: i === 0 ? 'kangaroo torso' : i === 1 ? 'kangaroo head' : source.name,
  }));
  anatomy.eyes.forEach((source, i) => roundedSource(i % 2 ? 4 : 3, source, { iterations: 0 }));
  const nose = surfacePoint(parts[1], [0, 1.118, 0], { offset: -.003 });
  E(2, ...nose, .018, .011, .010, 5, 8);
  for (const side of [-1, 1]) E(3, nose[0] + side * .008, nose[1] + .001, nose[2] + .008, .0028, .0023, .002, 4, 6);
  surfaceCrease(2, parts[1], [[-.025, 1.096, 0], [0, 1.087, 0], [.025, 1.096, 0]], .0017);
  // A curved pouch opening and a light lower seam sit directly against the belly.
  surfaceCrease(2, parts[0], [[-.105, .648, 0], [-.055, .627, 0], [0, .620, 0], [.055, .627, 0], [.105, .648, 0]], .003);
  surfaceCrease(2, parts[0], [[-.105, .631, 0], [-.106, .557, 0], [-.062, .503, 0], [0, .488, 0], [.062, .503, 0], [.106, .557, 0], [.105, .631, 0]], .0014);
  for (const [side, hand, foot, ear] of [[-1, 5, 7, 3], [1, 11, 13, 9]]) {
    // Forepaw knuckles and toe separations respect the original small hands and flat feet.
    for (const dx of [-.013, .013]) {
      const x = side * .17 + dx;
      surfaceCrease(2, parts[hand], [[x, .602, 0], [x, .592, 0], [x, .582, 0]], .0013);
    }
    for (const dx of [-.025, .025]) {
      const x = side * .19 + dx;
      surfaceCrease(2, parts[foot], [[x, 0, .578], [x, 0, .615], [x, 0, .646]], .0016, { axis: 1 });
    }
    surfaceCrease(2, parts[ear], [[side * .1196, 1.235, 0], [side * .1196, 1.30, 0], [side * .1196, 1.37, 0]], .0012);
    for (const y of [.81, .89]) {
      surfaceCrease(5, parts[0], [[side * .14, y, 0], [side * .148, y - .018, 0], [side * .144, y - .035, 0]], .0012);
    }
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
    sourceMaterial('Subtle original fur relief', scaled(body[1], .97)),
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
    sourceMaterial('Subtle original coat relief', scaled(body[0], .97)),
  ];
  throw new Error(`Unknown prp239 animal ${name}`);
}

export default async function make(row) {
  const source = await sourcePalette(row);
  const materials = buildMaterials(row.short, source);
  const anatomy = /sloth|kangaroo/.test(row.short) ? await sourceAnatomy(row) : null;
  if (anatomy) for (const index of [0, 2, 5]) materials[index].texture = 0;
  if (row.short.includes('anteater')) anteater(row, source);
  else if (row.short.includes('sloth')) sloth(row, source, anatomy);
  else if (row.short.includes('bat')) bat(row, source);
  else if (row.short.includes('armadillo')) armadillo(row, source);
  else if (row.short.includes('monkey')) monkey(row, source);
  else if (row.short.includes('kangaroo')) kangaroo(row, source, anatomy);
  else throw new Error(`Unknown prp239 animal ${row.short}`);
  fitToCatalog(row);
  if (anatomy) for (const part of allParts().filter(part => part.sourceBox)) {
    for (let k = 0; k < 3; k++) {
      const originalSize = part.sourceBox.max[k] - part.sourceBox.min[k];
      const size = part.box.max[k] - part.box.min[k];
      const centerShift = ((part.box.min[k] + part.box.max[k]) - (part.sourceBox.min[k] + part.sourceBox.max[k])) / 2;
      if (Math.abs(size - originalSize) > originalSize * .03 || Math.abs(centerShift) > originalSize * .03) {
        throw new Error(`${part.name}: changed original anatomical size or position by over 3%`);
      }
    }
  }
  const points = allParts().reduce((total, part) => total + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} vertices exceeds 6000`);
  return { materials, textures: anatomy ? [await sharedFurTexture()] : [], bake: { strength: .28, far: .14 } };
}
