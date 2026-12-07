import { cylinder, roundedBox } from '../../kit.mjs';
import { modelSource } from './_bundle-prp128-models.mjs';
import { M, materialsFor } from './_bundle-prp128-materials.mjs';
import { soft, slab, stamp, fitExactly } from './_bundle-prp128-geometry.mjs';

const center = b => b.min.map((v, k) => (v + b.max[k]) / 2);
const dimensions = b => b.min.map((v, k) => b.max[k] - v);
const screw = (x, y, z, facing = '+z', size = 0.014) => stamp(M.print, 4, x, y, z, size, size, facing);

function legsAndPanels(source) {
  for (let i = 0; i < source.frame.length; i++) {
    const b = source.frame[i], [x, y, z] = center(b), [w, h, d] = dimensions(b);
    const upright = b.min[1] < 0.001;
    if (upright) {
      const foot = 0.014;
      roundedBox(M.frame, x, (h + foot) / 2, z, w, h - foot, d, Math.min(w, d) * 0.12, { seg: 1, res: 0.24, uv: 0.3 });
      if (d > 0.2) {
        for (const sz of [-1, 1]) soft(M.rubber, x, foot / 2, sz * (d / 2 - 0.034), w - 0.007, foot, 0.058);
        const sx = x < 0 ? -1 : 1;
        stamp(M.print, 6, x + sx * (w / 2 + 0.0003), h * 0.56, z, d - 0.037, h - 0.06, sx > 0 ? '+x' : '-x');
        for (const sz of [-1, 1]) screw(x + sx * (w / 2 + 0.0007), h - 0.037, sz * (d / 2 - 0.037), sx > 0 ? '+x' : '-x');
      } else {
        soft(M.rubber, x, foot / 2, z, w - 0.001, foot, d - 0.001, 0.003);
        soft(M.frame, x, 0.043, z, w + 0.002, 0.009, d + 0.002, 0.002);
        screw(x, h - 0.032, z + d / 2 + 0.0006, '+z', 0.011);
        screw(x, 0.055, z + d / 2 + 0.0006, '+z', 0.008);
      }
      soft(M.frame, x, h - 0.008, z, w + 0.005, 0.016, Math.min(d, 0.07), 0.002);
    } else {
      soft(M.frame, x, y, z, w, h, d, 0.003);
      if (d > w * 2) {
        const sx = x < 0 ? -1 : 1;
        for (const sz of [-1, 1]) screw(x + sx * (w / 2 + 0.0004), y, z + sz * (d / 2 - 0.026), sx > 0 ? '+x' : '-x', 0.012);
      } else for (const sx of [-1, 1]) screw(x + sx * (w / 2 - 0.025), y, z + d / 2 + 0.0004, '+z', 0.013);
    }
  }
}

function seminarDetails(source, row) {
  for (const b of source.bars) {
    const [x, y, z] = center(b), [w, , d] = dimensions(b);
    cylinder(M.frame, x, y, z, w / 2, d, { axis: 'z', seg: 12, bevel: 0.0015, res: 1, uv: 0.3 });
    for (const sz of [-1, 1]) {
      cylinder(M.metal, x, y, sz * (d / 2 + 0.001), w * 0.32, 0.004, { axis: 'z', seg: 10, res: 1 });
      const yy = (y + source.top.min[1]) / 2;
      soft(M.frame, x, yy, sz * (d / 2 - 0.025), 0.018, source.top.min[1] - y, 0.028, 0.004);
      soft(M.rubber, x, source.top.min[1] - 0.002, sz * (d / 2 - 0.025), 0.033, 0.004, 0.035, 0.0015);
      screw(x, y, sz * (d / 2 + 0.0034), sz > 0 ? '+z' : '-z', 0.015);
    }
  }
  const hingeY = source.top.min[1] - 0.012;
  soft(M.frame, 0, hingeY, 0, row.w * 0.81, 0.024, 0.026, 0.006);
  for (const b of source.tabs) {
    const [x, y, z] = center(b), [w, h, d] = dimensions(b);
    soft(M.accent, x, y, z, w, h, d, 0.007);
    soft(M.metal, x, y + h * 0.23, z - d * 0.62, w * 0.38, 0.018, 0.014, 0.003);
    for (let i = -1; i <= 1; i++) soft(M.accent, x + i * w * 0.2, y - h * 0.18, z + d / 2 + 0.0006, 0.002, h * 0.32, 0.002, 0.0006);
  }
  stamp(M.print, 1, 0.22, source.top.min[1] - 0.024, row.d / 2 - 0.032, 0.047, 0.044);
  stamp(M.print, 3, -row.w * 0.22, hingeY - 0.003, 0.014, 0.1, 0.033);
}

function booksOnShelf(source) {
  const shelf = source.shelf, [x, y, z] = center(shelf), [w, h, d] = dimensions(shelf);
  slab(M.wood, x, y, z, w, h, d, { radius: 0.025, bevel: 0.003 });
  // Two thin picture books leave the original shelf, side panels and bracing legible.
  for (let i = 0; i < 2; i++) {
    const bw = 0.23 - i * 0.018, bd = Math.min(0.17, d * 0.42), bx = -w * 0.18 + i * 0.016, bz = d * 0.12 - i * 0.012;
    const by = shelf.max[1] + 0.013 + i * 0.026, mat = i ? M.sky : M.blush;
    soft(mat, bx, by - 0.009, bz, bw + 0.004, 0.004, bd + 0.004, 0.0015);
    soft(M.paper, bx + 0.003, by, bz - 0.002, bw - 0.008, 0.014, bd - 0.007, 0.0015);
    soft(mat, bx, by + 0.009, bz, bw + 0.004, 0.004, bd + 0.004, 0.0015);
    stamp(M.print, i ? 10 : 8, bx, by + 0.0113, bz, bw - 0.012, bd - 0.008, 'up');
    stamp(M.print, 9, bx + 0.003, by, bz + bd / 2 - 0.0052, bw - 0.014, 0.011);
  }
  for (const sx of [-1, 1]) {
    const xx = sx * (w / 2 - 0.016);
    soft(M.metal, xx, shelf.min[1] - 0.006, 0, 0.024, 0.012, d * 0.65, 0.003);
    screw(xx, y, shelf.max[2] + 0.0004, '+z', 0.01);
    // A modest folded support angle joins the inset shelf to the main frame.
    soft(M.frame, sx * (w / 2 + 0.022), shelf.min[1] - 0.009, 0, 0.09, 0.016, 0.075, 0.003);
    screw(xx, shelf.max[1] + 0.0003, -d * 0.18, 'up', 0.012);
  }
}

function coffeeDetails(source, row) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const b = source.frame.find(b => b.min[1] < 0.001 && Math.sign(center(b)[0]) === sx && (dimensions(b)[2] > 0.2 || Math.sign(center(b)[2]) === sz));
    const [x] = center(b), z = sz * (row.d / 2 - 0.072), yy = source.top.min[1] - 0.009;
    soft(M.frame, x - sx * 0.027, yy, z, 0.062, 0.018, 0.061, 0.004);
    screw(x, yy, z + sz * 0.031, sz > 0 ? '+z' : '-z', 0.012);
  }
  if (source.shelf) booksOnShelf(source);
}

export default async function make(row) {
  const source = modelSource(row), [w, h, d] = dimensions(source.top), [, y] = center(source.top);
  const edgeHeight = 0.007;
  slab(M.top, 0, y + edgeHeight / 2, 0, w, h - edgeHeight, d, { oval: source.oval, radius: 0.026, bevel: 0.004 });
  slab(M.edge, 0, source.top.min[1] + (edgeHeight - 0.0004) / 2, 0, w - 0.0006, edgeHeight - 0.0004, d - 0.0006, { oval: source.oval, radius: 0.026, bevel: 0.0012 });
  legsAndPanels(source);
  if (source.coffee) coffeeDetails(source, row); else seminarDetails(source, row);
  stamp(M.print, source.coffee ? 2 : 0, row.w * 0.29, row.h + 0.00025, row.d * 0.32, 0.108, 0.038, 'up');
  if (source.coffee) {
    const b = source.frame[0], [x] = center(b);
    stamp(M.print, 13, x, source.top.min[1] - 0.055, b.min[2] - 0.0004, 0.033, 0.037, '-z');
  } else stamp(M.print, 13, -row.w * 0.25, source.top.min[1] - 0.012, -0.0135, 0.052, 0.021, '-z');
  stamp(M.print, 15, row.w * 0.37, row.h + 0.00025, row.d * 0.32, 0.031, 0.031, 'up');
  stamp(M.print, 11, -row.w * 0.31, row.h + 0.0002, -row.d * 0.31, 0.042, 0.025, 'up');
  fitExactly(row);
  return { ...await materialsFor(source), bake: { strength: 0.23, far: 0.15 } };
}
