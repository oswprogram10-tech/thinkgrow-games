import { box, transform } from '../../kit.mjs';
import { components } from './_bundle-prp124-source.mjs';
import { surfaces } from './_bundle-prp124-materials.mjs';
import { M, soft, pin, cord, welt, patch, panelFrame, onPanel, exactSize } from './_bundle-prp124-geometry.mjs';

const near = (a, b) => Math.abs(a - b) < .0002;
const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < .00001);

// Each variant reads its own source colours and component measurements. No sibling colour lookup is used.
function sourceOf(row) {
  const parts = components(row), recliner = row.short.includes('recliner'), variant = +row.short.match(/-(\d+)-v1$/)[1];
  const seat = parts.find(p => p.material === 'Upholstery'), base = parts.find(p => near(p.center[1], recliner ? .34 : .28));
  const arm = parts.find(p => near(p.center[1], .64)), leg = parts.find(p => Math.abs(p.min[1]) < .00001);
  return { parts, recliner, variant, colors: { cloth: seat.color, wood: base.color, ...(arm ? { ivory: arm.color } : {}), ...(recliner ? { frame: leg.color } : {}) } };
}

function originalMaterial(c, s) {
  if (same(c.color, s.colors.cloth)) return M.cloth;
  if (same(c.color, s.colors.wood)) return M.wood;
  if (s.colors.ivory && same(c.color, s.colors.ivory)) return M.ivory;
  if (s.colors.frame && same(c.color, s.colors.frame)) return M.frame;
  throw Error(`Unmapped original material ${c.material}: ${c.color}`);
}

function screw(x, y, z, r = .007, axis = 'z', side = 1) {
  pin(M.brass, x, y, z, r, .003, axis);
  if (axis === 'z') cord(M.felt, [[x - r * .4, y - r * .4, z + side * .0018], [x + r * .4, y + r * .4, z + side * .0018]], .0006);
  else cord(M.felt, [[x + side * .0018, y - r * .4, z - r * .4], [x + side * .0018, y + r * .4, z + r * .4]], .0006);
}

function originalParts(s) {
  for (const c of s.parts) {
    const m = originalMaterial(c, s), [x, y, z] = c.center, [w, h, d] = c.size;
    if (s.recliner && h > .4) {
      const f = panelFrame(c), isBack = m === M.cloth;
      onPanel(soft(m, 0, 0, 0, w, f.t, f.length, isBack ? .03 : .008, { seg: isBack ? 2 : 1, res: isBack ? .34 : 10 }), f);
      if (isBack) s.back = f;
      continue;
    }
    if (s.recliner && c.material === 'FrameAndDetails' && near(y, .3)) {
      pin(M.frame, x, y, z, w / 2, d, 'z'); continue;
    }
    const floor = Math.abs(c.min[1]) < .00001, cap = floor ? .007 : 0;
    const cushion = m === M.cloth, arm = m === M.ivory, base = m === M.wood && h > .09 && w > .4;
    const opts = { seg: cushion || arm ? 2 : 1, res: cushion ? .34 : 10, uv: base ? .8 : .4 };
    soft(m, x, y + cap / 2, z, w, h - cap, d, cushion ? .031 : arm ? .023 : base ? .014 : .006, opts);
    if (floor) box(M.felt, x, cap / 2, z, w - .002, cap, d - .002);
  }
}

function apron(c, index, sofa = false) {
  const [x, y, z] = c.center, [w, h, d] = c.size, front = z + d / 2 + .001;
  cord(M.woodJoint, [[x - w / 2 + .022, y + h * .28, front], [x + w / 2 - .022, y + h * .28, front]], .002);
  for (const side of [-1, 1]) screw(x + side * (w / 2 - .043), y - h * .10, front + .0007);
  patch(M.print, sofa ? 8 + index : 5, x, y - h * .05, front + .002, sofa ? .052 : .095, sofa ? .060 : .047);
}

function seatDetails(c, s) {
  const [x, y, z] = c.center, [w, h, d] = c.size;
  welt(M.welt, x, y + .005, z, w - .009, d - .009, .032);
  patch(M.stitch, s.recliner ? 1 : 0, x, y + h / 2 + .0007, z + (s.recliner ? 0 : .035), w - .077, d - (s.recliner ? .07 : .19), 'up');
}

function pillow(x, y, z, w, h, angle = -8, recline = -9) {
  const group = [], d = .103;
  group.push(soft(M.pillow, x, y, z, w, h, d, .037, { seg: 2, res: 10 }));
  group.push(welt(M.pillow, x, y, z + d * .43, w - .043, h - .043, .027, '+z', .0025));
  group.push(patch(M.pillowStitch, 2, x, y, z + d / 2 + .0005, w - .07, h - .07));
  for (const p of group.flat()) transform(p, { rotZ: angle, rotX: recline, about: [x, y, z] });
}

function zipper(x, y, z, width, rear = true) {
  patch(M.stitch, 3, x, y, z, width, .042, rear ? '-z' : '+z');
  const zipX = x + width * .34, out = rear ? -.004 : .004;
  pin(M.brass, zipX, y + .002, z + out, .0038, .003, 'z');
  cord(M.brass, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return [zipX + Math.cos(a) * .005, y - .008 + Math.sin(a) * .009, z + out * 1.5]; }), .001, true);
}

function sofa(s) {
  const bases = s.parts.filter(c => originalMaterial(c, s) === M.wood && near(c.center[1], .28)).sort((a, b) => a.center[0] - b.center[0]);
  const seats = s.parts.filter(c => c.material === 'Upholstery' && c.size[1] < .2).sort((a, b) => a.center[0] - b.center[0]);
  const backs = s.parts.filter(c => c.material === 'Upholstery' && c.size[1] > .4).sort((a, b) => a.center[0] - b.center[0]);
  bases.forEach((c, i) => apron(c, i, true));
  seats.forEach(c => seatDetails(c, s));
  backs.forEach((c, i) => {
    const [x, y, z] = c.center, [w, h, d] = c.size, face = z + d / 2;
    welt(M.welt, x, y, face + .001, w - .059, h - .058, .025, '+z');
    patch(M.stitch, 0, x, y + .016, face + .0014, w - .096, h - .115);
    for (const side of [-1, 1]) {
      pin(M.welt, x + side * w * .205, y + .095, face + .0027, .013, .002, 'z');
      pin(M.cloth, x + side * w * .205, y + .095, face + .0048, .0085, .004, 'z');
    }
    zipper(x, y - .088, z - d / 2 - .001, w * .62);
    if (i === 0 || i === backs.length - 1) {
      patch(M.print, 6, x + w * .29, .457, z - d / 2 - .0015, .062, .045, '-z');
    }
    if (i === 0 || (backs.length > 2 && i === backs.length - 1)) {
      pillow(x + (i === 0 ? -.085 : .075), .590, face + .077, .285, .253, i === 0 ? -9 : 10, -11);
    }
    // Metal coupling plates fit the original gap between individual wooden modules.
    if (i < backs.length - 1) {
      const nx = (x + backs[i + 1].center[0]) / 2, rz = bases[i].min[2] - .001;
      soft(M.frame, nx, .245, rz, .083, .035, .008, .004);
      for (const sign of [-1, 1]) screw(nx + sign * .024, .245, rz - .0055, .005, 'z', -1);
    }
  });
}

function recliner(s) {
  const seat = s.parts.find(c => c.material === 'Upholstery'), base = s.parts.find(c => near(c.center[1], .34));
  apron(base, 0); seatDetails(seat, s);
  const f = s.back;
  onPanel(welt(M.welt, 0, f.t / 2 + .0008, 0, f.w - .062, f.length - .061, .025), f);
  onPanel(patch(M.stitch, 1, 0, f.t / 2 + .0012, 0, f.w - .086, f.length - .085, 'up'), f);
  // A removable head cushion is strapped to the existing sloping back.
  onPanel(soft(M.cloth, 0, f.t / 2 + .006, -f.length * .20, f.w - .055, .009, .036, .004), f);
  for (const side of [-1, 1]) onPanel(pin(M.welt, side * f.w * .35, f.t / 2 + .012, -f.length * .20, .007, .004, 'y'), f);
  onPanel(soft(M.pillow, 0, f.t / 2 + .039, -f.length * .20, f.w * .54, .072, .191, .027, { seg: 2 }), f);
  onPanel(welt(M.pillow, 0, f.t / 2 + .045, -f.length * .20, f.w * .54 - .004, .187, .025), f);
  onPanel(patch(M.pillowStitch, 2, 0, f.t / 2 + .076, -f.length * .20, f.w * .45, .141, 'up'), f);
  const arms = s.parts.filter(c => originalMaterial(c, s) === M.ivory);
  for (const c of arms) {
    const [x, y, z] = c.center, [w, h, d] = c.size, side = Math.sign(x), outside = x + side * w / 2;
    patch(M.ivoryStitch, 0, outside + side * .001, y, z, d - .060, h - .061, side > 0 ? '+x' : '-x');
    patch(M.ivoryStitch, 13, x, y + h / 2 + .0008, z, w - .034, d - .065, 'up');
    screw(outside + side * .0018, y - .069, z + d * .31, .007, 'x', side);
  }
  const foot = s.parts.find(c => originalMaterial(c, s) === M.cloth && near(c.center[1], .36));
  welt(M.welt, foot.center[0], foot.center[1] + .006, foot.center[2], foot.size[0] - .009, foot.size[2] - .009, .031);
  patch(M.stitch, 0, foot.center[0], foot.max[1] + .0008, foot.center[2], foot.size[0] - .075, foot.size[2] - .075, 'up');
  // Pivot housings, a release paddle, and visible ratchet notches refine the existing mechanism.
  const pivotZ = seat.min[2] + .041, pivotX = base.size[0] / 2 - .034;
  for (const side of [-1, 1]) {
    soft(M.frame, side * pivotX, .378, pivotZ, .019, .101, .091, .008);
    screw(side * (pivotX + .014), .404, pivotZ, .022, 'x', side);
    const leg = s.parts.find(c => c.center[0] * side > 0 && Math.abs(c.min[1]) < .00001);
    if (leg) screw(side * Math.max(Math.abs(leg.min[0]), Math.abs(leg.max[0])), .26, leg.center[2], .008, 'x', side);
  }
  const leverX = arms[1].min[0] - .013;
  soft(M.frame, leverX, .493, pivotZ + .16, .017, .071, .025, .005);
  soft(M.ivory, leverX, .523, pivotZ + .184, .036, .029, .073, .010);
  patch(M.print, 7, leverX + .0188, .523, pivotZ + .184, .052, .022, '+x');
  onPanel(soft(M.wood, 0, -f.t / 2 - .041, .04, f.w * .76, .033, .046, .008), f);
  const trackX = f.w * .35;
  onPanel(soft(M.frame, trackX, -f.t / 2 - .042, .09, .024, .017, .28, .005), f);
  for (let i = 0; i < 4; i++) onPanel(soft(M.frame, trackX, -f.t / 2 - .057, -.015 + i * .056, .023, .017, .025, .004), f);
  // The back cover carries a zipper and a woven Korean care tab on its underside.
  const rear = patch(M.stitch, 3, 0, -f.t / 2 - .001, .04, f.w * .61, .045, 'up');
  transform(rear, { rotX: 180, about: [0, -f.t / 2 - .001, .04] }); onPanel(rear, f);
  const pullX = f.w * .23;
  onPanel(pin(M.brass, pullX, -f.t / 2 - .0035, .039, .004, .004, 'y'), f);
  onPanel(cord(M.brass, Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return [pullX + Math.cos(a) * .005, -f.t / 2 - .006, .049 + Math.sin(a) * .009]; }), .0012, true), f);
  const tab = patch(M.print, 6, -f.w * .27, -f.t / 2 - .0015, .20, .094, .058, 'up');
  transform(tab, { rotX: 180, about: [-f.w * .27, -f.t / 2 - .0015, .20] }); onPanel(tab, f);
}

export default async function make(row) {
  const s = sourceOf(row); originalParts(s);
  if (s.recliner) recliner(s); else sofa(s);
  exactSize(row);
  return surfaces(s);
}
