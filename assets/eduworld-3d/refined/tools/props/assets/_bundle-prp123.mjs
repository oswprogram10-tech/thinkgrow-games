import { transform } from '../../kit.mjs';
import { M, soft, pin, cord, welt, patch, backFrame, onBack, exactSize } from './_bundle-prp123-geometry.mjs';
import { surfaces } from './_bundle-prp123-surfaces.mjs';

// Measurements and linear COLOR_0 values read independently from each of the six original GLBs.
// The source materials are white multipliers; COLOR_0 carries their actual wood, ivory, frame and cloth colours.
const SOURCES = {
  'lounge-chair-001': { kind: 'chair', variant: 1, colors: { wood: [.63076, .45641, .27468], ivory: [.8388, .78354, .66539], fabric: [.47353, .5972, .6376] }, w: .8, d: .8, z: .0025, seatW: .775, seatD: .74, seatZ: .0175, armW: .13, armX: .35, backD: .15, backZ: -.3275, legs: [[-.3525, 0, -.35, -.3075, .2, -.305], [-.3525, 0, .31, -.3075, .2, .355], [.3075, 0, -.35, .3525, .2, -.305], [.3075, 0, .31, .3525, .2, .355]] },
  'lounge-chair-003': { kind: 'chair', variant: 3, colors: { wood: [.63076, .45641, .27468], ivory: [.8388, .78354, .66539], fabric: [.67244, .50289, .57112] }, w: .9222, d: .776, z: .002425, seatW: .8957, seatD: .7178, seatZ: .016975, armW: .1378, armX: .4081, backD: .1455, backZ: -.317675, legs: [[-.39485, 0, -.346775, -.33655, .2, .351625], [.33655, 0, -.346775, .39485, .2, .351625], [-.3763, .1035, -.311855, .3763, .1685, -.273055]] },
  'lounge-chair-002': { kind: 'chair', variant: 2, colors: { wood: [.63076, .45641, .27468], ivory: [.8388, .78354, .66539], fabric: [.53328, .5972, .39157] }, w: .8016, d: .84, z: .002625, seatW: .7776, seatD: .777, seatZ: .018375, armW: .1248, armX: .3528, backD: .1575, backZ: -.343875, legs: [[-.3456, 0, -.357, -.3024, .2, -.30975], [-.3456, 0, .315, -.3024, .2, .36225], [-.3456, .1125, -.364875, -.3024, .1475, .370125], [.3024, 0, -.357, .3456, .2, -.30975], [.3024, 0, .315, .3456, .2, .36225], [.3024, .1125, -.364875, .3456, .1475, .370125], [-.324, .1085, -.295575, .324, .1635, -.253575]] },
  'chaise-longue-001': { kind: 'chaise', variant: 1, colors: { wood: [.63076, .45641, .27468], frame: [.36131, .46208, .48515], fabric: [.47353, .5972, .6376] }, w: .8, d: 1.1, z: .30906, seatW: .77, back: { y: .39611, z: -.23728, ty: .10778, tz: .07269, dy: .4194, dz: -.62178 }, legs: [[-.3525, 0, -.14344, -.3075, .31, -.09844], [-.3525, 0, .71656, -.3075, .31, .76156], [.3075, 0, -.14344, .3525, .31, -.09844], [.3075, 0, .71656, .3525, .31, .76156]] },
  'chaise-longue-003': { kind: 'chaise', variant: 3, colors: { wood: [.63076, .45641, .27468], frame: [.36131, .46208, .48515], fabric: [.67244, .50289, .57112] }, w: .848, d: 1.067, z: .22939, seatW: .8162, back: { y: .40998, z: -.315, ty: .08004, tz: .09937, dy: .59101, dz: -.44789 }, legs: [[-.35775, 0, -.21681, -.29945, .31, .67559], [.29945, 0, -.21681, .35775, .31, .67559], [-.3392, .1783, -.15861, .3392, .2433, -.11981]] },
  'chaise-longue-002': { kind: 'chaise', variant: 2, colors: { wood: [.63076, .45641, .27468], frame: [.36131, .46208, .48515], fabric: [.53328, .5972, .39157] }, w: .768, d: 1.155, z: .29024, seatW: .7392, back: { y: .40246, z: -.2918, ty: .09508, tz: .09309, dy: .5115, dz: -.57594 }, legs: [[-.3288, 0, -.17438, -.2856, .31, -.12713], [-.3288, 0, .70762, -.2856, .31, .75487], [-.3288, .1125, -.18226, -.2856, .1475, .76274], [.2856, 0, -.17438, .3288, .31, -.12713], [.2856, 0, .70762, .3288, .31, .75487], [.2856, .1125, -.18226, .3288, .1475, .76274], [-.3072, .1833, -.07726, .3072, .2383, -.03526]] },
};

function printed(material, tile, ...args) {
  const p = patch(material, tile, ...args), sewn = material === M.stitch || material === M.ivoryStitch || material === M.pillowStitch;
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (p.uvs[i] + (sewn ? 1 : 0)) / 2;
  return p;
}

function screw(x, y, z, radius, length, axis) {
  pin(M.brass, x, y, z, radius, length, axis);
  const half = radius * .46;
  if (axis === 'x') {
    const face = x + Math.sign(x) * (length / 2 + .00025);
    cord(M.felt, [[face, y - half, z - half], [face, y + half, z + half]], .00065);
  } else {
    const face = z + length / 2 + .00025;
    cord(M.felt, [[x - half, y - half, face], [x + half, y + half, face]], .00065);
  }
}

function legs(source) {
  for (const a of source.legs) {
    const floor = a[1] === 0, cap = floor ? .008 : 0, w = a[3] - a[0], h = a[4] - a[1], d = a[5] - a[2], x = (a[0] + a[3]) / 2, z = (a[2] + a[5]) / 2;
    soft(source.kind === 'chair' ? M.wood : M.frame, x, a[1] + cap + (h - cap) / 2, z, w, h - cap, d, .006);
    if (floor) soft(M.felt, x, cap / 2, z, w - .002, cap, d - .002, .003);
  }
}

function apron(s, chair) {
  const y = chair ? .28 : .34, h = chair ? .2 : .1;
  soft(M.wood, 0, y, s.z, s.w, h, s.d, .014, { seg: 2, res: .45, uv: .8 });
  // Narrow recessed edge band, plugged joinery and a real woven identification tab.
  cord(M.woodEdge, [[-s.w / 2 + .026, y + h * .28, s.z + s.d / 2 + .0008], [s.w / 2 - .026, y + h * .28, s.z + s.d / 2 + .0008]], .002);
  for (const side of [-1, 1]) screw(side * (s.w / 2 - .049), y - h * .08, s.z + s.d / 2 + .0018, .007, .003, 'z');
  printed(M.print, chair ? 0 : 1, s.w * .18, y - .006, s.z + s.d / 2 + .0035, .112, .047, '+z');
}

function chair(s) {
  legs(s); apron(s, true);
  soft(M.fabric, 0, .4, s.seatZ, s.seatW, .12, s.seatD, .032, { seg: 2, res: .32 });
  welt(M.piping, 0, .408, s.seatZ, s.seatW - .002, s.seatD - .002, .037);
  const inner = s.armX * 2 - s.armW;
  printed(M.stitch, 0, 0, .4608, s.seatZ + .055, inner - .025, s.seatD - .18, 'up');
  soft(M.fabric, 0, .66, s.backZ, s.w, .52, s.backD, .031, { seg: 2, res: .27 });
  const front = s.backZ + s.backD / 2;
  welt(M.piping, 0, .66, front + .001, s.w - .058, .459, .026, '+z');
  printed(M.stitch, 0, 0, .681, front + .0015, inner - .014, .379, '+z');
  for (const side of [-1, 1]) {
    pin(M.piping, side * inner * .225, .775, front + .0018, .013, .004, 'z');
    pin(M.fabric, side * inner * .225, .775, front + .004, .009, .003, 'z');
  }
  for (const side of [-1, 1]) {
    soft(M.ivory, side * s.armX, .5, s.z, s.armW, .34, s.d, .026, { seg: 2, res: .4 });
    const outside = side * (s.armX + s.armW / 2);
    printed(M.ivoryStitch, 0, outside + side * .0009, .506, s.z, s.d - .085, .255, side > 0 ? '+x' : '-x');
    printed(M.ivoryStitch, 0, side * s.armX, .6706, s.z, s.armW - .051, s.d - .065, 'up');
    screw(outside + side * .001, .365, s.z + s.d * .34, .009, .004, 'x');
  }
  // A small embroidered lumbar pillow, resting against the original back and seat.
  const pillowX = -inner * .13, pillowY = .581, pillowZ = front + .071;
  const pillow = soft(M.pillow, pillowX, pillowY, pillowZ, .305, .245, .105, .039, { seg: 2 });
  transform(pillow, { rotX: -11, rotZ: -6, about: [pillowX, pillowY, pillowZ] });
  const embroidery = printed(M.pillowStitch, 2, pillowX, pillowY, pillowZ + .0532, .239, .183, '+z');
  transform(embroidery, { rotX: -11, rotZ: -6, about: [pillowX, pillowY, pillowZ] });
  const pillowWelt = welt(M.pillow, pillowX, pillowY, pillowZ + .049, .258, .198, .029, '+z', .0024);
  transform(pillowWelt, { rotX: -11, rotZ: -6, about: [pillowX, pillowY, pillowZ] });
  printed(M.stitch, 3, 0, .597, s.backZ - s.backD / 2 - .001, s.w * .63, .065, '-z');
  const zipX = s.w * .20, zipZ = s.backZ - s.backD / 2 - .0058;
  pin(M.brass, zipX, .608, zipZ + .0015, .0037, .004, 'z');
  cord(M.brass, Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * Math.PI * 2; return [zipX + Math.cos(a) * .0052, .596 + Math.sin(a) * .011, zipZ];
  }), .0012, true);
  printed(M.print, 2, s.w * .30, .466, s.backZ - s.backD / 2 - .0013, .077, .052, '-z');
}

function chaise(s) {
  legs(s); apron(s, false);
  soft(M.fabric, 0, .41, s.z, s.seatW, .12, s.d, .031, { seg: 2, res: .36 });
  welt(M.piping, 0, .414, s.z, s.seatW - .003, s.d - .003, .035);
  printed(M.stitch, 1, 0, .4708, s.z, s.seatW - .07, s.d - .08, 'up');
  const f = backFrame(s.back);
  onBack(soft(M.fabric, 0, 0, 0, s.w, f.t, f.length, .028, { seg: 2, res: .3 }), f);
  onBack(welt(M.piping, 0, f.t / 2 + .0008, 0, s.w - .058, f.length - .057, .025), f);
  onBack(printed(M.stitch, 1, 0, f.t / 2 + .001, 0, s.w - .083, f.length - .081, 'up'), f);
  for (const side of [-1, 1]) {
    onBack(soft(M.wood, side * s.w * .38, 0, 0, s.w * .05625, f.t * .045 / .13, f.length, .008), f, -.055);
    const hingeZ = s.z - s.d / 2 + .032;
    soft(M.frame, side * (s.w / 2 - .035), .387, hingeZ, .016, .091, .082, .008);
    screw(side * (s.w / 2 - .021), .422, hingeZ, .022, .01, 'x');
    const a = s.legs.find(p => p[0] * side > 0 && p[1] === 0);
    if (a) screw(side * Math.max(Math.abs(a[0]), Math.abs(a[3])), .265, (a[2] + a[5]) / 2, .009, .004, 'x');
  }
  onBack(soft(M.fabric, 0, f.t / 2 + .004, -f.length * .265, s.w - .055, .008, .038, .003), f);
  for (const side of [-1, 1]) onBack(pin(M.piping, side * s.w * .33, f.t / 2 + .009, -f.length * .265, .007, .003, 'y'), f);
  onBack(soft(M.pillow, 0, f.t / 2 + .037, -f.length * .265, s.w * .53, .07, .185, .027, { seg: 2 }), f);
  onBack(printed(M.pillowStitch, 2, 0, f.t / 2 + .073, -f.length * .265, s.w * .43, .135, 'up'), f);
  onBack(welt(M.pillow, 0, f.t / 2 + .04, -f.length * .265, s.w * .53 - .002, .183, .025, 'up', .0024), f);
  // The existing wooden back supports gain a cross tie, discreet ratchet teeth and a hand adjustment paddle.
  onBack(soft(M.wood, 0, -.016, .045, s.w * .76, .035, .045, .008), f, -.055);
  const trackX = s.w * .38 - .022;
  onBack(soft(M.frame, trackX, -.027, -.055, .026, .014, .28, .005), f, -.055);
  for (let i = 0; i < 4; i++) onBack(soft(M.frame, trackX, -.041, -.16 + i * .055, .025, .016, .022, .004), f, -.055);
  onBack(soft(M.frame, trackX - .016, -.04, .09, .075, .018, .05, .007), f, -.055);
  const care = printed(M.print, 3, 0, -f.t / 2 - .001, .10, .13, .078, 'up');
  transform(care, { rotX: 180, about: [0, -f.t / 2 - .001, .10] });
  onBack(care, f);
}

export default async function make(row) {
  const key = row.short.replace('interior-200-', '').replace('-v1', ''), source = SOURCES[key];
  if (!source) throw Error(`Unexpected prp123 asset: ${row.short}`);
  if (source.kind === 'chair') chair(source); else chaise(source);
  exactSize(row);
  return surfaces(source);
}
