// Six healthcare cutaways: the original walls, opening, furniture positions, and equipment silhouettes are retained.
import { transform, allParts } from '../../kit.mjs';
import { M, makeMaterials } from './_bundle-prp013-materials.mjs';
import { rb, cyl, sticker, local, hose, arc, ring, screw, handle, wheel, clipboard, room, desk, chair, port } from './_bundle-prp013-geometry.mjs';

function booth() {
  // 1.10 m booth, open at +z, under its original 1.20 m square cap.
  for (const s of [-1, 1]) {
    rb(M.ivory, s * .55, 1, 0, .05, 1.8, 1.1, .012, { res: .7 });
    rb(M.glass, s * .579, 1.25, -.035, .009, .96, .87, .004);
    rb(M.mint, s * .579, .765, -.035, .012, .025, .91, .004);
    rb(M.teal, s * .55, 1, .545, .052, 1.78, .035, .008);
    for (const y of [.25, 1.72]) cyl(M.metal, s * .585, y, .44, .012, .009, 'x', 8);
  }
  rb(M.glass, 0, 1, -.55, 1.1, 1.8, .05, .012, { res: .7 });
  rb(M.mint, 0, .72, -.519, 1.04, .025, .012, .004);
  rb(M.ivory, 0, 1.94, 0, 1.2, .08, 1.2, .023, { seg: 2 });
  rb(M.teal, 0, 1.925, .594, 1.12, .043, .012, .005);
  rb(M.ivory, 0, 1.83, .542, .70, .14, .026, .014);
  sticker('443', 0, 1.83, .557, .66, .12);
  for (let i = 0; i < 5; i++) rb(M.navy, -.22 + i * .11, 1.947, .603, .062, .008, .003, .002);
  rb(M.teal, 0, .119, .53, 1.05, .038, .09, .012);
  chair(0, 0, { extended: false, side: false });
  // Spirometry handset and its supported flexible breathing hose stay beside the seat.
  rb(M.metal, .414, .72, .04, .20, .025, .30, .008);
  rb(M.teal, .426, .987, -.015, .17, .25, .06, .016);
  sticker('breath', .426, 1.007, .018, .145, .15);
  cyl(M.ivory, .395, .773, .10, .036, .09, 'y', 12);
  cyl(M.mint, .395, .829, .10, .026, .032, 'y', 12);
  cyl(M.ivory, .350, .833, .10, .016, .08, 'x', 10);
  cyl(M.mint, .304, .833, .10, .019, .018, 'x', 10);
  hose(M.ivory, [[.398, .79, .13], [.44, .70, .23], [.44, .50, .28], [.33, .37, .29], [.20, .43, .29], [.20, .61, .24]], .017);
  rb(M.metal, .503, 1.10, .45, .022, .23, .023, .008);
  for (const y of [1, 1.20]) rb(M.metal, .513, y, .43, .025, .025, .07, .005);
  sticker('calm', 0, 1.45, -.521, .70, .25);
}

function surgery(row) {
  rb(M.navy, 0, .45, .20, .75, .18, 1.45, .035, { seg: 2 });
  // The table keeps its low four-leg layout, with a segmented, cleanable mattress.
  for (const [z, length] of [[-.29, .30], [.12, .48], [.61, .42]]) {
    rb(M.cloth, 0, .615, z, .68, .11, length, .028, { seg: 2 });
  }
  rb(M.cloth, 0, .725, -.23, .56, .11, .32, .035, { seg: 2 });
  rb(M.mint, 0, .784, -.23, .40, .006, .012, .002);
  rb(M.skyCloth, 0, .686, .64, .64, .028, .30, .012, { seg: 2 });
  rb(M.cloth, 0, .702, .764, .57, .006, .012, .002);
  for (const x of [-.30, .30]) for (const z of [-.40, .80]) {
    rb(M.navy, x, .26, z, .05, .30, .05, .008);
    wheel(x, z, .045);
  }
  for (const x of [-.405, .405]) {
    rb(M.metal, x, .535, .18, .023, .023, 1.05, .008);
    for (const z of [-.25, .54]) cyl(M.metal, x, .502, z, .021, .045, 'x', 8);
  }
  clipboard(.406, .31, .37, '+x', .75);
  // Smooth the original C-arm without changing which side its opening faces.
  const outer = row.h - 1.10;
  arc(M.ivory, 0, 1.10, -.30, .90, 2 * (outer - .90), .18, -125, 125, 50, .018);
  arc(M.teal, 0, 1.10, -.202, .844, .018, .008, -121, 121, 44, .002);
  for (const a of [-105, -60, 0, 60, 105]) {
    const t = a * Math.PI / 180;
    const p = rb(M.mint, .90 * Math.cos(t), 1.10 + .90 * Math.sin(t), -.202, .13, .025, .012, .006);
    transform(p, { rotZ: a, about: [.90 * Math.cos(t), 1.10 + .90 * Math.sin(t), -.202] });
  }
  for (const a of [-125, 125]) {
    const t = a * Math.PI / 180, x = .90 * Math.cos(t), y = 1.10 + .90 * Math.sin(t);
    rb(M.teal, x, y, -.30, .18, .16, .23, .028);
    rb(M.ivory, x, y, -.172, .13, .10, .025, .014);
    for (const dx of [-.042, .042]) screw(x + dx, y, -.156);
  }
  // Original left generator tower, now with a control screen, drawer, vents, and castors.
  rb(M.teal, -1.10, .62, -.30, .45, .94, .60, .038, { seg: 2 });
  rb(M.ivory, -1.10, 1.10, -.30, .46, .045, .60, .018);
  rb(M.navy, -1.10, .91, .007, .34, .23, .02, .014);
  sticker('rehab', -1.10, .91, .019, .29, .18);
  handle(-1.10, .65, .006, .20);
  for (let i = 0; i < 4; i++) rb(M.navy, -1.10, .32 + i * .045, .004, .28, .011, .006, .004);
  for (const x of [-1.25, -.95]) for (const z of [-.51, -.09]) wheel(x, z, .04);
  hose(M.navy, [[-.875, .35, -.28], [-.70, .23, -.45], [-.40, .20, -.45], [-.28, .30, -.35]], .018);
  desk(1.60, -.70, 1.10);
  // Small sterile packs, a chart clip, and a ready light finish the workstation.
  rb(M.mint, 1.97, .84, -.75, .14, .055, .18, .010);
  sticker('sterile', 1.97, .869, -.75, .12, .15, 'up');
  clipboard(2.386, 1.12, -.44, '-x', .85);
  sticker('rest', .94, 1.38, -1.896, .64, .30);
}

function ivStand(x, z) {
  cyl(M.metal, x, .89, z, .016, 1.50, 'y', 10);
  rb(M.teal, x, .145, z, .31, .07, .28, .022);
  rb(M.metal, x, 1.53, z, .31, .018, .022, .006);
  for (const sx of [-1, 1]) rb(M.metal, x + sx * .14, 1.50, z, .017, .06, .017, .005);
  rb(M.sky, x + .09, 1.35, z, .15, .25, .055, .023);
  sticker('sterile', x + .09, 1.36, z + .029, .105, .12);
  cyl(M.ivory, x + .09, 1.206, z, .018, .042, 'y', 10);
  hose(M.ivory, [[x + .09, 1.185, z], [x + .11, 1.02, z + .04], [x + .17, .90, z + .14], [x + .29, .85, z + .23]], .008, 6);
}

function infusion() {
  chair(-.72, -.48);
  desk(.828, -.54, 1.50);
  ivStand(-1.20, -1.05);
  rb(M.sage, 0, .11, .66, 1.80, .04, 1.40, .025, { res: .7 });
  desk(0, .66, .90, { monitor: false });
  for (const x of [-.70, .70]) {
    rb(M.ivory, x, .42, .66, .18, .60, 1.10, .026, { seg: 2 });
    rb(M.mint, x, .726, .66, .185, .025, 1.04, .009);
    rb(M.teal, x, .245, 1.207, .10, .11, .012, .007);
    screw(x, .57, 1.216);
  }
  // Keep the original tall pump on the left and circular butter-coloured supply tub on the right.
  rb(M.teal, -.35, 1.02, .66, .30, .40, .30, .025, { seg: 2 });
  sticker('pump', -.35, 1.065, .812, .245, .245);
  rb(M.ivory, -.35, 1.23, .66, .20, .035, .13, .012);
  handle(-.35, 1.20, .644, .15);
  hose(M.ivory, [[-.48, .96, .79], [-.57, .88, .84], [-.57, .78, .97], [-.35, .72, 1.05], [-.20, .80, 1.01]], .010, 6);
  cyl(M.teal, .30, .831, .66, .207, .029, 'y', 20);
  cyl(M.brass, .30, .90, .66, .20, .14, 'y', 20);
  cyl(M.butter, .30, .978, .66, .21, .025, 'y', 20);
  rb(M.ivory, .30, 1.001, .66, .12, .025, .055, .009);
  sticker('sterile', .30, .993, .71, .15, .10, 'up');
  sticker('wipes', .30, .903, .861, .11, .09);
  rb(M.skyCloth, .70, .751, .46, .21, .025, .30, .010);
  rb(M.skyCloth, .802, .657, .46, .018, .19, .30, .008);
  rb(M.paper, .93, .825, -.40, .26, .022, .19, .006);
  sticker('chart', .93, .838, -.40, .23, .16, 'up');
  sticker('rest', -.08, 1.39, -1.396, .56, .28);
}

function privacyScreen() {
  rb(M.glass, .72, .825, -.69, .09, 1.45, 1.35, .018, { res: .7 });
  for (const z of [-1.35, -.03]) rb(M.ivory, .72, .825, z, .104, 1.45, .035, .010);
  for (const y of [.12, 1.53]) rb(M.metal, .72, y, -.69, .11, .036, 1.32, .009);
  // Slim strips suggest the folded mint privacy panel without making the glass transparent.
  for (let i = 0; i < 5; i++) rb(M.mint, .771, .83, -1.22 + i * .22, .008, 1.30, .012, .003);
  sticker('number', .777, 1.30, -.80, .29, .145, '+x');
}

function bloodTreatment(plasma) {
  privacyScreen();
  chair(-.50, .20, { accent: plasma ? M.navy : M.teal });
  // The one large chamber and three small chambers remain distinct original machine forms.
  rb(M.ivory, .70, .785, -.20, .55, 1.23, .50, .035, { seg: 2 });
  rb(plasma ? M.sky : M.mint, .70, .208, -.20, .56, .075, .51, .017);
  for (const x of [.49, .91]) for (const z of [-.37, -.03]) wheel(x, z, .045);
  if (plasma) {
    for (const [i, y] of [.45, .80, 1.10].entries()) {
      port(.70, y, .08, .12, i === 1 ? M.peach : M.teal);
      rb(M.navy, .917, y, .061, .025, .065, .012, .004);
    }
    sticker('rehab', .70, 1.305, .054, .34, .12);
  } else {
    port(.70, .90, .08, .23);
    sticker('pump', .70, 1.24, .054, .33, .19);
    for (let i = 0; i < 4; i++) rb(M.navy, .70, .35 + i * .04, .055, .31, .010, .008, .003);
  }
  handle(.70, .245, .057, .24);
  for (const x of [.47, .93]) screw(x, 1.366, .055);
  sticker('service', .982, .48, -.24, .25, .125, '+x');
  // Original tall arm: its upper hose, including its radius, sets the exact 1.725 m catalog height.
  hose(M.teal, [[.70, 1.40, -.20], [.70, 1.65, -.20], [.66, 1.70, -.187], [.48, 1.70, -.127], [-.45, 1.70, .183], [-.50, 1.70, .20]], .025, 8);
  cyl(M.metal, .70, 1.412, -.20, .036, .035, 'y', 12);
  cyl(M.ivory, -.50, 1.675, .20, .035, .065, 'y', 12);
  const upper = plasma ? 1.10 : .90;
  cyl(M.peach, .59, upper, .153, .021, .033, 'z', 10);
  cyl(M.mint, .82, plasma ? .80 : .86, .153, .021, .033, 'z', 10);
  hose(M.peach, [[.59, upper, .157], [.39, upper + .03, .20], [.28, .74, .25], [.28, .57, .35], [.06, .52, .43], [-.17, .66, .40]], .012, 8);
  hose(M.ivory, [[.82, plasma ? .80 : .86, .157], [1.02, .70, .19], [1.04, .45, .28], [.86, .32, .35], [.58, .40, .35]], .011, 8);
  for (const x of [.39, .88]) rb(M.mint, x, .67, .273, .027, .05, .023, .005);
  clipboard(-.80, .45, .16, '-x', .70);
  rb(M.navy, 1.296, .115, .30, .55, .03, .65, .018);
  for (const z of [.15, .30, .45]) rb(M.sky, 1.296, .132, z, .40, .004, .013, .002);
  sticker('calm', -.83, 1.02, -1.396, .67, .30);
}

function respiratory() {
  desk(-.72, -.48, 1.50, { monitor: false });
  // Original standing instruction panel and three tabletop spirometry vessels.
  rb(M.navy, -.72, 1.12, -.73, .70, .60, .06, .026, { seg: 2 });
  sticker('exercise', -.72, 1.12, -.698, .58, .49);
  for (const [i, x] of [-1.17, -.72, -.27].entries()) {
    cyl(M.teal, x, .839, -.48, .098, .028, 'y', 12);
    cyl(i === 1 ? M.sky : M.mint, x, .95, -.48, .09, .218, 'y', 16);
    cyl(M.ivory, x, 1.065, -.48, .096, .020, 'y', 16);
    cyl(M.teal, x, 1.082, -.48, .026, .019, 'y', 10);
    for (let j = 0; j < 3; j++) rb(M.ivory, x - .024, .89 + j * .047, -.389, .044, .007, .003, .002);
    sticker('cup', x + .023, .95, -.387, .045, .062);
    hose(M.ivory, [[x, 1.09, -.48], [x + .11, 1.07, -.44], [x + .13, .95, -.31], [x + .06, .843, -.23], [x - .025, .843, -.25]], .010, 6);
    cyl(M.teal, x - .055, .846, -.25, .016, .07, 'x', 10);
  }
  rb(M.teal, .828, .25, -.54, 1.40, .30, 1.10, .035, { seg: 2 });
  for (const x of [.23, 1.43]) for (const z of [-.96, -.12]) rb(M.rubber, x, .115, z, .10, .03, .10, .012);
  rb(M.ivory, .378, .95, -.54, .30, 1.10, .80, .029, { seg: 2 });
  rb(M.mint, .378, 1.507, -.54, .29, .016, .77, .006);
  sticker('rehab', .378, 1.285, -.137, .245, .26);
  for (let i = 0; i < 5; i++) rb(M.navy, .378, .66 + i * .055, -.136, .19, .012, .007, .003);
  rb(M.ivory, 1.128, .725, -.54, .70, .65, .65, .031, { seg: 2 });
  rb(M.butter, 1.128, 1.056, -.54, .69, .025, .63, .010);
  port(1.128, .80, -.19, .22);
  handle(1.128, .51, -.206, .23);
  sticker('service', 1.485, .65, -.58, .28, .14, '+x');
  rb(M.navy, 1.16, 1.082, -.58, .30, .026, .23, .012);
  sticker('rehab', 1.16, 1.097, -.58, .26, .19, 'up');
  // A reusable breathing circuit rests beside the blower, clear of the walking area.
  hose(M.mint, [[1.128, .80, -.104], [1.28, .78, .03], [1.38, .59, .11], [1.22, .45, .13], [.98, .47, .12], [.94, .66, .07], [1.01, .78, -.03]], .025, 8);
  for (const z of [-.76, -.36]) screw(1.484, .96, z, '+x');
  sticker('calm', .88, 1.39, -1.396, .68, .30);
  rb(M.mint, -1.28, .834, -.25, .24, .04, .13, .010);
  sticker('wipes', -1.28, .857, -.25, .20, .10, 'up');
}

export default async function make(row) {
  const id = row.short.match(/mf-(\d+)-/)[1];
  const result = await makeMaterials();
  room(row, id);
  if (id === '443') booth();
  else if (id === '435') surgery(row);
  else if (id === '196') infusion();
  else if (id === '450' || id === '451') bloodTreatment(id === '451');
  else if (id === '247') respiratory();
  else throw Error(`Unexpected prp013 asset: ${row.short}`);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds the bundle limit`);
  return result;
}
