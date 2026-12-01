// Six related library chairs: shared joinery, seats, fabrics and fasteners, with
// each catalog model retaining its own frame construction and +z sitting side.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { materialsFor, M } from './_bundle-prp112-materials.mjs';
import { panel, tube, welt, beam, rod, screw, curved, stitchLine, fit } from './_bundle-prp112-geometry.mjs';

const small = { seg: 1, res: 1, uv: 0.4 };
const box = (mat, x, y, z, w, h, d, r = 0.004) => roundedBox(mat, x, y, z, w, h, d, r, small);

function seat(w, d, top, { padded = false } = {}) {
  panel(M.edge, 0, top - (padded ? 0.052 : 0.034), 0, w - 0.006, d - 0.006, 0.025, 0.041, { up: true });
  // The fine birch lamination remains visible around the painted or upholstered top.
  welt(M.wood, 0, top - (padded ? 0.054 : 0.037), 0, w - 0.007, d - 0.007, 0.04, { radius: 0.0012 });
  panel(M.seat, 0, top - (padded ? 0.024 : 0.012), 0, w, d, padded ? 0.048 : 0.024, 0.045,
    { up: true, bevel: padded ? 0.012 : 0.005 });
  if (padded) {
    welt(M.trim, 0, top - 0.016, 0, w - 0.008, d - 0.008, 0.042);
    stitchLine(M.trim, 0, top + 0.0004, d / 2 - 0.026, w - 0.075);
    for (const s of [-1, 1]) stitchLine(M.trim, s * (w / 2 - 0.026), top + 0.0004, 0, d - 0.075, { vertical: true, count: 12 });
  }
}

function back(h, { mat = M.wood, w = 0.46, padded = false, posts = M.frame, top = h, slats = false } = {}) {
  const bottom = top - (slats ? 0.23 : 0.26), z = -0.177;
  for (const s of [-1, 1]) {
    box(posts, s * 0.18, 0.583, -0.192, 0.031, 0.43, 0.032, 0.008);
    box(M.rubber, s * 0.18, 0.456, -0.211, 0.034, 0.024, 0.013, 0.005);
  }
  const start = allParts().length;
  if (slats) {
    for (const y of [top - 0.199, top - 0.11, top - 0.025]) {
      curved(panel(M.edge, 0, y, z - 0.005, w - 0.012, 0.052, 0.034, 0.018), w, 0.012);
      curved(panel(mat, 0, y, z + 0.006, w - 0.008, 0.049, 0.018, 0.018), w, 0.012);
      for (const s of [-1, 1]) screw(M.metal, M.rubber, s * 0.18, y, z + 0.0238, { radius: 0.0042 });
    }
    decal(M.label, 0, top - 0.11, z - 0.023, 0.087, 0.032, '-z');
  } else {
    curved(panel(padded ? M.edge : mat, 0, (top + bottom) / 2, z - 0.007, w, top - bottom, 0.035, 0.034), w);
    if (padded) {
      curved(panel(mat, 0, (top + bottom) / 2, z + 0.013, w - 0.006, top - bottom - 0.006, 0.048, 0.036,
        { bevel: 0.012 }), w);
      curved(welt(M.trim, 0, (top + bottom) / 2, z + 0.033, w - 0.018, top - bottom - 0.018, 0.032, { up: false }), w);
      stitchLine(M.trim, 0, top - 0.025, z + 0.039, w - 0.082, { up: false, count: 16 });
      for (const x of [-0.067, 0.067]) cylinder(M.seat, x, top - 0.127, z + 0.041, 0.007, 0.003, { axis: 'z', seg: 12, res: 1 });
    }
    for (const s of [-1, 1]) for (const y of [bottom + 0.038, top - 0.035]) {
      screw(M.metal, M.rubber, s * 0.18, y, z + (padded ? 0.046 : 0.0195), { radius: 0.0045 });
      cylinder(M.wood, s * 0.18, y, z - 0.0175, 0.007, 0.0025, { axis: 'z', seg: 10, res: 1 });
    }
    decal(M.label, 0, top - 0.06, z - 0.025, 0.101, 0.037, '-z');
  }
  // A slight recline, shared by the shell, its fasteners, the welting and the label.
  for (const part of allParts().slice(start)) transform(part, { rotX: -5, about: [0, bottom, z] });
}

function fourLegs(mat, { top = 0.365, x = 0.165, z = 0.157 } = {}) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(mat, [sx * (x + 0.005), 0.02, sz * (z + 0.005)], [sx * x, top, sz * z], 0.034, 0.035, 0.006);
    box(M.rubber, sx * (x + 0.005), 0.01, sz * (z + 0.005), 0.038, 0.02, 0.039, 0.006);
  }
  for (const s of [-1, 1]) {
    box(mat, 0, top - 0.013, s * z, 2 * x, 0.037, 0.025, 0.007);
    box(mat, s * x, top - 0.013, 0, 0.025, 0.037, 2 * z, 0.007);
  }
}

function wooden(h) {
  const top = 0.41;
  fourLegs(M.wood);
  // Low side stretchers and a rear stretcher make the small timber frame credible.
  for (const s of [-1, 1]) {
    box(M.wood, s * 0.165, 0.158, 0, 0.019, 0.025, 0.313, 0.005);
    cylinder(M.edge, s * 0.165, 0.342, 0.172, 0.006, 0.002, { axis: 'z', seg: 10, res: 1 });
  }
  box(M.wood, 0, 0.158, -0.157, 0.33, 0.024, 0.02);
  seat(0.46, 0.45, top);
  back(h, { posts: M.wood });
  // Rubber stacking pads below the rear seat corners; no hard wood-to-wood knocks.
  for (const s of [-1, 1]) box(M.rubber, s * 0.183, 0.352, -0.114, 0.03, 0.019, 0.048, 0.006);
}

function sled(h) {
  const top = h - 0.44;
  for (const s of [-1, 1]) {
    const x = s * 0.191, points = [[x, 0.02, -0.195], [x, 0.02, 0.115]];
    for (let j = 1; j <= 6; j++) {
      const a = j / 6 * Math.PI / 2;
      points.push([x, 0.065 - 0.045 * Math.cos(a), 0.115 + 0.045 * Math.sin(a)]);
    }
    points.push([x, 0.315, 0.16]);
    for (let j = 1; j <= 5; j++) {
      const a = j / 5 * Math.PI / 2;
      points.push([x, 0.315 + 0.035 * Math.sin(a), 0.125 + 0.035 * Math.cos(a)]);
    }
    points.push([x, 0.35, -0.16]);
    tube(M.frame, points, 0.013, { seg: 10 });
    for (const z of [-0.145, 0.085]) box(M.rubber, x, 0.009, z, 0.032, 0.018, 0.064, 0.006);
    box(M.rubber, x, 0.02, -0.195, 0.029, 0.029, 0.018, 0.007);
    box(M.metal, x, 0.351, -0.09, 0.043, 0.009, 0.065);
    screw(M.metal, M.rubber, x + 0.015, 0.32, 0.16, { axis: 'x' });
  }
  rod(M.frame, [-0.191, 0.35, -0.145], [0.191, 0.35, -0.145], 0.011);
  seat(0.46, 0.45, top);
  back(h, { mat: M.seat });
}

function armchair(h) {
  fourLegs(M.frame);
  seat(0.46, 0.45, 0.41, { padded: true });
  back(h, { mat: M.seat, padded: true });
  for (const s of [-1, 1]) {
    for (const z of [-0.145, 0.145]) {
      beam(M.frame, [s * 0.18, 0.373, z], [s * 0.27, 0.565, z], 0.024, 0.026, 0.007);
      screw(M.metal, M.rubber, s * 0.269, 0.554, z, { axis: 'x', radius: 0.005 });
    }
    panel(M.wood, s * 0.27, 0.582, 0, 0.07, 0.4, 0.044, 0.031, { up: true, bevel: 0.007 });
    box(M.metal, s * 0.27, 0.555, 0, 0.039, 0.009, 0.3, 0.004);
  }
  // A short sewn manufacturer tab tucked into the right seat seam.
  box(M.trim, 0.231, 0.384, 0.11, 0.009, 0.022, 0.033, 0.002);
}

function swivel(h) {
  const top = h - 0.44;
  const hubY = 0.119, radius = 0.236;
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 2 / 5, sx = Math.sin(a), sz = Math.cos(a);
    const x = sx * radius, z = sz * radius * 1.07;
    beam(M.frame, [sx * 0.025, hubY, sz * 0.025], [x, 0.07, z], 0.035, 0.027, 0.009);
    cylinder(M.metal, x, 0.062, z, 0.009, 0.039, { seg: 10, res: 1 });
    const caster = [];
    const make = (fn) => { const start = allParts().length; fn(); caster.push(...allParts().slice(start)); };
    make(() => {
      box(M.frame, 0, 0.045, 0, 0.048, 0.027, 0.026, 0.007);
      for (const s of [-1, 1]) {
        cylinder(M.rubber, s * 0.018, 0.025, 0, 0.025, 0.014, { axis: 'x', seg: 14, bevel: 0.003, res: 1 });
        cylinder(M.metal, s * 0.0255, 0.025, 0, 0.0105, 0.0015, { axis: 'x', seg: 12, res: 1 });
      }
    });
    for (const p of caster) transform(p, { rotY: a * 180 / Math.PI, move: [x, 0, z] });
  }
  cylinder(M.frame, 0, 0.118, 0, 0.047, 0.057, { seg: 20, bevel: 0.006, res: 1 });
  cylinder(M.rubber, 0, 0.158, 0, 0.031, 0.062, { seg: 16, bevel: 0.003, res: 1 });
  cylinder(M.metal, 0, 0.233, 0, 0.022, 0.118, { seg: 16, bevel: 0.003, res: 0.1 });
  for (const y of [0.187, 0.204, 0.221]) cylinder(M.frame, 0, y, 0, 0.0225, 0.003, { seg: 16, res: 1 });
  box(M.frame, 0, top - 0.083, 0, 0.19, 0.033, 0.185, 0.009);
  rod(M.metal, [0.058, top - 0.084, 0.035], [0.185, top - 0.072, 0.06], 0.006, 8);
  panel(M.rubber, 0.189, top - 0.068, 0.061, 0.048, 0.072, 0.014, 0.014, { up: true, bevel: 0.003 });
  for (const z of [0.044, 0.06, 0.076]) box(M.trim, 0.191, top - 0.059, z, 0.022, 0.002, 0.002, 0.0007);
  seat(0.46, 0.45, top, { padded: true });
  back(h, { mat: M.seat, padded: true });
}

function folding(h, d) {
  const top = h - 0.425, x = 0.17, lowZ = d / 2 - 0.026;
  for (const s of [-1, 1]) {
    for (const direction of [-1, 1]) {
      const a = [s * x, 0.018, direction * lowZ], b = [s * x, top - 0.015, -direction * 0.16];
      beam(M.frame, a, b, 0.028, 0.03, 0.008);
      const t = 0.055, end = a.map((v, k) => v + (b[k] - v) * t);
      beam(M.rubber, a, end, 0.035, 0.038, 0.007);
    }
    cylinder(M.metal, s * 0.189, 0.212, 0, 0.018, 0.008, { axis: 'x', seg: 16, bevel: 0.002, res: 1 });
    screw(M.brass, M.rubber, s * 0.195, 0.212, 0, { axis: 'x', radius: 0.007 });
    beam(M.metal, [s * 0.188, 0.282, -0.072], [s * 0.188, 0.302, 0.014], 0.013, 0.006, 0.002);
    beam(M.metal, [s * 0.188, 0.302, 0.014], [s * 0.188, 0.286, 0.071], 0.013, 0.006, 0.002);
    screw(M.brass, M.rubber, s * 0.193, 0.302, 0.014, { axis: 'x', radius: 0.004 });
    for (const z of [-0.155, 0.155]) box(M.frame, s * x, top - 0.054, z, 0.037, 0.045, 0.043, 0.005);
  }
  for (const z of [-0.155, 0.155]) rod(M.frame, [-x, top - 0.049, z], [x, top - 0.049, z], 0.011);
  seat(0.46, 0.45, top);
  back(h, { mat: M.seat, slats: true, w: 0.45 });
  for (const s of [-1, 1]) for (const z of [-0.145, 0.145]) screw(M.metal, M.rubber, s * 0.17, top + 0.001, z, { axis: 'y', radius: 0.004 });
}

function stool(h) {
  const top = h;
  cylinder(M.edge, 0, top - 0.038, 0, 0.257, 0.032, { seg: 48, bevel: 0.006, res: 1, uv: 0.7 });
  cylinder(M.seat, 0, top - 0.015, 0, 0.26, 0.03, { seg: 48, bevel: 0.008, res: 1, uv: 0.7 });
  const circle = (r, y, count = 48) => Array.from({ length: count + 1 }, (_, i) => {
    const a = i / count * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r];
  });
  tube(M.wood, circle(0.257, top - 0.043), 0.0012, { seg: 6, trim: true });
  tube(M.frame, circle(0.239, top - 0.0008), 0.0011, { seg: 6, trim: true });
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i / 3 * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
    const low = [sx * 0.225, 0.018, sz * 0.225], high = [sx * 0.15, top - 0.047, sz * 0.15];
    beam(M.wood, low, high, 0.035, 0.038, 0.007);
    beam(M.rubber, low, low.map((v, k) => v + (high[k] - v) * 0.07), 0.041, 0.043, 0.007);
    const start = allParts().length;
    box(M.wood, 0, top - 0.059, 0.151, 0.058, 0.026, 0.067, 0.007);
    for (const s of [-1, 1]) screw(M.metal, M.rubber, s * 0.017, top - 0.075, 0.145, { axis: 'y', radius: 0.004 });
    for (const p of allParts().slice(start)) transform(p, { rotY: a * 180 / Math.PI });
    box(M.frame, sx * 0.195, 0.141, sz * 0.195, 0.022, 0.028, 0.022, 0.006);
    cylinder(M.wood, sx * 0.15, top + 0.0004, sz * 0.15, 0.005, 0.0015, { seg: 10, res: 1 });
  }
  // The closed ring meets all three splayed legs at the same height.
  tube(M.frame, circle(0.197, 0.141), 0.008, { seg: 8 });
  decal(M.label, 0, top + 0.0014, 0.182, 0.082, 0.03, 'up');
}

export default async function make(row) {
  const match = row.short.match(/chair-00([1-6])-v1$/);
  if (!match) throw new Error(`Unknown prp112 chair: ${row.short}`);
  const kind = Number(match[1]);
  const result = await materialsFor(kind);
  if (kind === 1) wooden(row.h);
  else if (kind === 2) sled(row.h);
  else if (kind === 3) armchair(row.h);
  else if (kind === 4) swivel(row.h);
  else if (kind === 5) folding(row.h, row.d);
  else stool(row.h);
  fit(row);
  return result;
}
