import { box, decal, transform } from '../../kit.mjs';
import { M, makeMaterials } from './_bundle-prp065-materials.mjs';
import { annulus, beam, cy, ellipse, finishTop, print, rb, scalePart, screw, welt } from './_bundle-prp065-geometry.mjs';

const VARIANTS = {
  '001': { braces: 3, sx: 1, sz: 1, baseW: .65, baseD: .65, seatInsetX: .03, seatInsetZ: .02, lx: .355, lz: .12, legW: .045, legD: .045 },
  '002': { braces: 4, sx: .96, sz: 1.05, baseW: .624, baseD: .6825, seatInsetX: .0288, seatInsetZ: .021, lx: .3696, lz: .1155, legW: .0432, legD: .04725 },
  '003': { braces: 5, sx: 1.06, sz: .97, baseW: .689, baseD: .6305, seatInsetX: .0318, seatInsetZ: .0194, lx: .4399, lz: .12, legW: .0583, legD: .291, panels: true },
};

function turntable(row, look, code) {
  const { w: W, d: D, h: H } = row;
  // Original base, six-sided column, radial braces, and ivory rotating disk.
  ellipse(M.rubber, 0, .005, 0, look.baseW - .018, look.baseD - .018, .01, .002, 40);
  ellipse(M.frame, 0, .049, 0, look.baseW, look.baseD, .082, .007, 48);
  ellipse(M.frame, 0, .09, 0, look.baseW - .018, look.baseD - .018, .006, .002, 40);
  const column = cy(M.frame, 0, .414, 0, .065, .652, { seg: 6, bevel: .0025 });
  transform(column, { rotY: 90 }); scalePart(column, look.sx, 1, look.sz);
  for (let i = 0; i < look.braces; i++) {
    const angle = i / look.braces * Math.PI * 2;
    const endpoint = [.28 * Math.cos(angle) * look.sx, .101, .28 * Math.sin(angle) * look.sz];
    beam(M.frame, [0, .35, 0], endpoint, .021, .024);
    const boltX = endpoint[0] * .88, boltZ = endpoint[2] * .88;
    ellipse(M.frame, boltX, .101, boltZ, .037, .037, .014, .002, 12);
    screw(boltX, .109, boltZ, 'up', .006);
  }
  // Bearing flanges and a visible narrow running seam beneath the top.
  cy(M.frame, 0, .705, 0, .09, .048, { seg: 24, bevel: .004 });
  cy(M.frame, 0, .668, 0, .074, .021, { seg: 20, bevel: .002 });
  cy(M.metal, 0, .68, 0, .076, .003, { seg: 24 });
  cy(M.dark, 0, .729, 0, .111, .009, { seg: 28 });
  cy(M.metal, 0, .738, 0, .13, .011, { seg: 32, bevel: .002 });
  const top = ellipse(M.wood, 0, H - .04, 0, W, D, .08, .009, 56);
  finishTop(top, W, D);
  annulus(M.woodline, 0, H - .013, 0, W / 2 - .0017, D / 2 - .0017, .0012, 56);
  // Front-facing equipment plate follows the original +z convention.
  const front = look.baseD / 2 + .007;
  rb(M.metal, 0, .049, front - .005, .151, .034, .009, .004);
  print(3, 0, .049, front + .0001, .133, .029);
  for (const side of [-1, 1]) screw(side * .069, .049, front + .001, '+z', .003);
  rb(M.metal, 0, .501, .0665 * look.sz, .061, .039, .004, .003);
  print(code + 3, 0, .501, .069 * look.sz, .054, .03);
  // Rounded locking lever: collar, pivot washer, stem, and tactile rubber grip.
  cy(M.frame, 0, .625, .075, .022, .03, { axis: 'z', seg: 16, bevel: .003 });
  cy(M.metal, 0, .625, .096, .014, .016, { axis: 'z', seg: 12 });
  rb(M.metal, .038, .625, .105, .084, .01, .011, .003);
  rb(M.rubber, .078, .625, .105, .035, .026, .028, .008, { seg: 2 });
  for (let i = 0; i < 3; i++) box(M.dark, .069 + i * .008, .639, .105, .0013, .0005, .014);
  print(7, -.032, .591, .068 * look.sz, .059, .025);
}

function hinge(x, back) {
  rb(M.metal, x, .451, back + .0015, .055, .029, .003, .002);
  cy(M.metal, x, .466, back + .0045, .0045, .059, { axis: 'x', seg: 10 });
  for (const side of [-1, 1]) screw(x + side * .018, .448, back + .0015, '-z', .0034);
}

function pianoBench(row, look, code) {
  const { w: W, d: D, h: H } = row;
  const CW = W - look.seatInsetX, CD = D - look.seatInsetZ;
  rb(M.wood, 0, .45, 0, W, .06, D - .004, .012, { seg: 2, res: .16, uv: .7 });
  // Inlaid lid join and gently rounded edge band keep the original wooden rail visible.
  for (const side of [-1, 1]) decal(M.woodline, 0, .438, side * (D / 2 - .0019), W - .045, .002, side > 0 ? '+z' : '-z');
  const cushion = rb(M.seat, 0, (H + .4625) / 2, 0, CW, H - .4625, CD, .014, { seg: 3, res: .12, uv: .34 });
  finishTop(cushion, CW, CD);
  welt(M.welt, CW + .001, CD + .001, .485, .023, .0016);
  // Original four-leg / reinforced / panel-end construction is preserved exactly.
  if (look.panels) {
    for (const side of [-1, 1]) {
      const x = side * look.lx;
      rb(M.frame, x, .216, 0, look.legW, .408, look.legD, .006, { res: .18 });
      rb(M.rubber, x, .008, 0, look.legW + .001, .016, look.legD - .006, .004);
      for (const z of [-.103, .103]) {
        rb(M.frame, x + side * .029, .384, z, .004, .048, .045, .003);
        screw(x + side * .032, .39, z, side > 0 ? '+x' : '-x', .0055);
      }
    }
    rb(M.frame, 0, .2856, -.140068, .901, .065, .0388, .005, { res: .3 });
    for (const side of [-1, 1]) screw(side * .417, .2856, -.1606, '-z', .0055);
  } else {
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const x = side * look.lx, z = end * look.lz;
      rb(M.frame, x, .216, z, look.legW, .408, look.legD, .005, { res: .3 });
      rb(M.rubber, x, .009, z, look.legW + .003, .018, look.legD + .003, .004);
      rb(M.frame, x, .394, z, look.legW + .005, .045, look.legD + .005, .004);
      screw(x, .397, z + end * (look.legD / 2 + .003), end > 0 ? '+z' : '-z', .0045);
    }
    if (code === 2) {
      for (const side of [-1, 1]) {
        rb(M.frame, side * look.lx, .13, 0, .0432, .035, .294, .004);
        for (const end of [-1, 1]) screw(side * (look.lx + .023), .13, end * .11, side > 0 ? '+x' : '-x', .0045);
      }
      rb(M.frame, 0, .2856, -.13167, .7392, .055, .042, .004, { res: .3 });
      for (const side of [-1, 1]) screw(side * .34, .2856, -.154, '-z', .0045);
    }
  }
  // Modest under-seat mounting cleats, rear piano hinges, and a front finger pull.
  for (const side of [-1, 1]) {
    rb(M.frame, side * look.lx, .414, 0, look.legW + .021, .019, D - .075, .004);
    hinge(side * W * .29, -D / 2);
  }
  const z = D / 2;
  rb(M.dark, 0, .451, z - .0015, .087, .012, .003, .004);
  rb(M.metal, 0, .445, z - .0015, .067, .004, .003, .0014);
  for (const side of [-1, 1]) screw(side * .036, .451, z - .0018, '+z', .0024);
  print(code - 1, -W * .29, .453, z - .00005, .112, .027);
}

export default async function make(row) {
  const match = row.short.match(/-(00[123])-v1$/), look = match && VARIANTS[match[1]];
  if (!look) throw new Error(`Unknown prp065 variant: ${row.short}`);
  const code = Number(match[1]);
  if (row.short.includes('sculpture-turntable')) turntable(row, look, code);
  else if (row.short.includes('piano-bench')) pianoBench(row, look, code);
  else throw new Error(`Unknown prp065 prop: ${row.short}`);
  const result = await makeMaterials(row);
  return { materials: result.materials, textures: result.textures, bake: { strength: .18, far: .1 } };
}
