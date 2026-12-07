import { allParts, decal } from '../../kit.mjs';
import { B, C, slab, label, bolt, fit } from './_bundle-prp035-geometry.mjs';
import { M, look } from './_bundle-prp035-materials.mjs';

function cart(variant) {
  const shelves = variant === 3 ? 5 : variant === 2 ? 4 : 3;
  const levels = Array.from({ length: shelves }, (_, i) => .1778 + .67 * i / (shelves - 1));
  for (const [i, y] of levels.entries()) {
    slab(M.tray, M.tray, .07, y, 0, .75, .035, .48, .02, .005);
    for (const sign of [-1, 1]) {
      B(M.accent, .07, y + .040, sign * .225, .75, .045, .025, .007);
      label(M.label, i === levels.length - 1 ? 0 : i % 2 ? 1 : 2, .09, y + .040, sign * .2378, .218, .032, sign > 0 ? '+z' : '-z');
    }
    // Shallow end lips retain supplies while keeping the original open side layout.
    if (i === levels.length - 1) for (const x of [-.295, .435]) B(M.accent, x, y + .028, 0, .012, .022, .42, .005);
    label(M.label, [12, 13, 14, 3, 7][i], -.215, y + .040, .2379, .051, .024);
  }
  for (const x of [-.255, .395]) for (const z of [-.19, .19]) {
    B(M.frame, x, .5078, z, .0312, .78, .036, .008);
    bolt(M.steel, M.ink, x, .83, z + Math.sign(z) * .019, z > 0 ? '+z' : '-z', .0055);
  }
  for (const x of [-.245, .385]) for (const z of [-.18, .18]) {
    C(M.rubber, x, .0428, z, .0428, .036, 'x', 12);
    C(M.steel, x, .0428, z, .022, .038, 'x', 8);
    C(M.frame, x, .116, z, .0105, .09, 'y', 8);
    B(M.steel, x, .079, z, .047, .060, .019, .005);
    if (z > 0) {
      B(M.accent, x, .082, z + .028, .036, .009, .032, .004);
      label(M.label, 15, x, .0867, z + .028, .027, .014, 'up');
    }
  }
  // The catalogue's short handle projects to the left, along x, rather than across the back.
  B(M.steel, -.375, .8978, 0, .14, .019, .022, .007);
  C(M.rubber, -.385, .8978, 0, .0156, .10, 'x', 12);
  B(M.steel, -.284, .885, 0, .078, .020, .029, .007);
  B(M.frame, -.255, .872, 0, .027, .028, .34, .006);
  // A low instrument tray and sealed dressings fit below the existing upper guard rails.
  const top = levels.at(-1) + .0175;
  slab(M.steel, M.steel, .245, top + .007, -.035, .21, .014, .13, .030, .004);
  slab(M.ink, M.ink, .245, top + .014, -.035, .178, .003, .098, .026, .001);
  B(M.steel, .227, top + .020, -.035, .105, .007, .012, .003);
  B(M.steel, .250, top + .025, -.008, .104, .006, .010, .003);
  B(M.white, -.10, top + .016, .015, .185, .032, .128, .008);
  label(M.label, 10, -.10, top + .0322, .015, .125, .043, 'up');
  B(M.peach, -.085, top + .035, .020, .155, .006, .105, .003);
  label(M.label, 9, -.085, top + .0382, .020, .105, .033, 'up');
  const middle = levels.at(-2) + .0175;
  B(M.mint, -.10, middle + .040, -.025, .19, .080, .17, .010);
  B(M.tray, -.10, middle + .085, -.025, .203, .012, .18, .005);
  label(M.label, 1, -.10, middle + .044, .0602, .137, .036);
  C(M.mint, .205, middle + .041, -.075, .032, .082, 'y', 12);
  C(M.tray, .205, middle + .087, -.075, .021, .012, 'y', 10);
  B(M.steel, .205, middle + .101, -.075, .014, .018, .014, .004);
  B(M.tray, .222, middle + .111, -.075, .049, .008, .018, .003);
  label(M.label, 8, .205, middle + .043, -.0427, .045, .028);
  const bottom = levels[0] + .0175;
  for (let i = 0; i < 2; i++) {
    B(i ? M.peach : M.white, .015 + i * .18, bottom + .028, -.025, .16, .056, .19, .007);
    label(M.label, i ? 9 : 10, .015 + i * .18, bottom + .032, .0702, .115, .030);
  }
  if (variant === 1) {
    B(M.sand, -.11, top + .0045, -.15, .19, .009, .11, .008);
    B(M.tray, -.11, top + .010, -.15, .174, .002, .092, .001);
    label(M.label, 11, -.11, top + .0112, -.13, .15, .033, 'up');
    B(M.steel, -.11, top + .014, -.193, .038, .006, .016, .002);
    for (const z of [-.160, -.171, -.182]) decal(M.ink, -.11, top + .0113, z, .128, .0012, 'up');
  } else if (variant === 2) {
    const linen = levels[1] + .0175;
    for (const z of [-.055, .055]) {
      C(M.white, .07, linen + .029, z, .029, .24, 'x', 12);
      C(M.sand, .191, linen + .029, z, .011, .002, 'x', 8);
    }
    B(M.mint, .07, linen + .0315, 0, .032, .063, .173, .014);
  } else {
    const stock = levels[2] + .0175;
    slab(M.accent, M.tray, .07, stock + .008, 0, .43, .016, .245, .018, .004);
    for (let i = 0; i < 2; i++) {
      B(i ? M.peach : M.white, -.04 + .22 * i, stock + .045, 0, .17, .058, .19, .009);
      label(M.label, i ? 9 : 10, -.04 + .22 * i, stock + .0742, 0, .12, .037, 'up');
    }
    B(M.accent, .07, stock + .045, 0, .009, .058, .225, .003);
  }
}

function bench(variant) {
  // Model in the base catalogue size; fit() retains each variant's original proportions.
  const W = 1.65, D = .60, H = .52;
  const panel = variant === 3;
  const lx = panel ? .735 : variant === 2 ? .745 : .755;
  const lz = panel ? .20 : variant === 2 ? .22 : .23;
  slab(M.tray, M.tray, 0, H - .055, 0, W - .018, .010, D - .018, .028, .003);
  slab(M.fabric, M.fabric, 0, H - .0515, 0, W - .006, .007, D - .006, .035, .002);
  slab(M.fabric, M.seam, 0, H - .025, 0, W, .050, D, .038, .011);
  if (panel) {
    for (const x of [-lx, lx]) {
      B(M.frame, x, .24, 0, .055, .44, .52, .012);
      B(M.rubber, x, .012, 0, .059, .024, .524, .006);
      for (const sign of [-1, 1]) for (const y of [.007, .013, .019]) decal(M.ink, x, y, sign * .2622, .037, .0015, sign > 0 ? '+z' : '-z');
      for (const z of [-.19, .19]) for (const y of [.10, .405]) C(M.steel, x + Math.sign(x) * .0285, y, z, .006, .003, 'x', 8);
    }
  } else {
    for (const x of [-lx, lx]) for (const z of [-lz, lz]) {
      B(M.frame, x, (.46 + .022) / 2, z, .045, .46 - .022, .045, .007);
      B(M.rubber, x, .014, z, .053, .028, .053, .007);
      B(M.steel, x, .034, z, .046, .009, .046, .003);
      for (const y of [.007, .013, .019]) decal(M.ink, x, y, z + Math.sign(z) * .0267, .035, .0015, z > 0 ? '+z' : '-z');
      for (const y of [.18, .405]) bolt(M.steel, M.ink, x, y, z + Math.sign(z) * .0237, z > 0 ? '+z' : '-z');
    }
  }
  for (const z of [-lz, lz]) B(M.frame, 0, .18, z, lx * 2, .021, .024, .006);
  for (const z of [-D / 2 + .060, D / 2 - .060]) B(M.frame, 0, H - .074, z, lx * 2, .034, .027, .006);
  for (const x of [-lx, lx]) B(M.frame, x, H - .074, 0, .025, .034, lz * 2, .006);
  if (variant === 2) {
    for (const x of [-lx, lx]) B(M.frame, x, .13, 0, .045, .035, .50, .007);
    B(M.frame, 0, .3128, -.198, 1.49, .055, .04, .007);
  } else if (variant === 3) {
    B(M.frame, 0, .3128, -.228, 1.49, .065, .04, .007);
  }
  // Fixed front plate sits on the front apron, below the padded work surface.
  B(M.tray, 0, H - .078, D / 2 - .043, .318, .041, .011, .005);
  label(M.label, 4, 0, H - .078, D / 2 - .0372, .302, .034);
  B(M.tray, 0, H - .078, -D / 2 + .043, .318, .041, .011, .005);
  label(M.label, 5, 0, H - .078, -D / 2 + .0372, .302, .034, '-z');
  // Folded exercise strap hangs from the underside of the apron, clear of the floor.
  B(M.peach, -.46, .355, .242, .038, .145, .009, .004);
  B(M.peach, -.46, .292, .255, .038, .021, .030, .007);
  B(M.steel, -.46, .411, .249, .048, .026, .014, .004);
  decal(M.ink, -.46, .411, .2562, .030, .008, '+z');
}

export default async function make(row) {
  const variant = +(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const isCart = row.short.includes('treatment-cart');
  const result = await look(variant);
  if (isCart) cart(variant); else bench(variant);
  fit(row, isCart ? [.89, .48, .9134] : [1.65, .60, .52]);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return result;
}
