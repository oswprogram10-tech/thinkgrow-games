import { round, box, cylinder, transform, mesh, ellipsoid, tube, ring, star, stamp, polygon } from './_bundle-prp105-geometry.mjs';
import { components } from './_bundle-prp105-source.mjs';
import { glyphCell } from './_bundle-prp105-textures.mjs';

function tiedCord(model, M) {
  const mounting = model.json.nodes.find(n => n.name === 'mount.left').translation[1];
  const low = mounting - 0.5;
  const path = Array.from({ length: 33 }, (_, i) => {
    const x = -1.5 + 3 * i / 32;
    return [x, low + 0.5 * Math.pow(x / 1.5, 2), 0];
  });
  tube(M.cloth0, path, 0.015, 8);
  // A second fine strand follows the same brown cord, with small winding marks.
  for (let i = 0; i < 24; i++) {
    const x = -1.44 + i * 2.88 / 23, y = low + 0.5 * Math.pow(x / 1.5, 2);
    tube(M.shade0, [[x - 0.004, y - 0.011, 0.008], [x + 0.003, y + 0.011, 0.008]], 0.0008, 4);
  }
  // Whipped cord ends remain within the original mounting span.
  for (const x of [-1.47, 1.47]) {
    const y = low + 0.5 * Math.pow(x / 1.5, 2);
    for (let j = 0; j < 3; j++) {
      const xx = x + (j - 1) * 0.009, yy = low + 0.5 * Math.pow(xx / 1.5, 2);
      ring(M.shade0, xx, yy, 0.014, 0.012, 0.008, '+z', 8);
    }
  }
  return low;
}

function tie(M, x, y) {
  // A flat twine loop at the folded hem, and a short knot tail.
  const path = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI * 2 / 8;
    return [x + 0.011 * Math.cos(a), y + 0.008 * Math.sin(a), 0.010];
  });
  tube(M.cloth0, path, 0.0022, 4);
  tube(M.cloth0, [[x + 0.006, y - 0.004, 0.011], [x + 0.015, y - 0.023, 0.011]], 0.002, 4);
}

function stitches(material, start, end, z, count = 8) {
  const P = [], N = [], U = [], I = [], dx = end[0] - start[0], dy = end[1] - start[1];
  const len = Math.hypot(dx, dy), nx = -dy / len * 0.0008, ny = dx / len * 0.0008;
  for (let i = 0; i < count; i++) {
    const a = (i + 0.18) / count, b = (i + 0.68) / count, base = P.length / 3;
    for (const [t, s] of [[a, -1], [b, -1], [b, 1], [a, 1]]) {
      P.push(start[0] + dx * t + nx * s, start[1] + dy * t + ny * s, z);
      N.push(0, 0, z > 0 ? 1 : -1); U.push(0.5, 0.5);
    }
    I.push(...(z > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3]
      : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  mesh(material, P, N, U, I, { decal: true });
}

export function flags(row, model, M, paper = false) {
  tiedCord(model, M);
  const cs = components(model).slice(1).sort((a, b) => a.min[0] - b.min[0]);
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i], x = (c.min[0] + c.max[0]) / 2, top = c.max[1], bottom = c.min[1];
    const colorIndex = 1 + i % 3, cloth = M['cloth' + colorIndex], base = M['source' + colorIndex];
    if (paper) {
      round(base, x, (top + bottom) / 2, 0, 0.12, top - bottom, 0.025, 0.003, { uv: 0.18 });
      // A pinched fold at the upper edge and an actual centre crease.
      round(base, x, top - 0.009, 0.001, 0.116, 0.016, 0.027, 0.004);
      for (const side of [-1, 1]) {
        stamp(M.print, glyphCell(i), x, (top + bottom) / 2 - 0.006, side * 0.0134, 0.105, 0.168, side > 0 ? '+z' : '-z');
        box(M['shade' + colorIndex], x + 0.035, (top + bottom) / 2 - 0.006, side * 0.0137, 0.0007, top - bottom - 0.036, 0.0005);
        box(M['shade' + colorIndex], x, bottom + 0.006, side * 0.0132, 0.103, 0.0012, 0.0005);
        // Small folded lower corners use the same paper colour on both sides.
        const dx = side > 0 ? 1 : -1;
        const outline = [
          [x + dx * 0.035, bottom + 0.004], [x + dx * 0.055, bottom + 0.004], [x + dx * 0.055, bottom + 0.024],
        ];
        if (dx < 0) outline.reverse();
        polygon(base, outline, side * 0.0138, 0.0012, 0.0003);
      }
    } else {
      // The original has eight upright triangular pennants, in this exact colour order.
      const w = 0.2, tip = 0.003;
      const pennant = polygon(cloth, [
        [x - w / 2 + 0.003, top], [x - w / 2, top - 0.004],
        [x - tip, bottom + 0.003], [x, bottom], [x + tip, bottom + 0.003],
        [x + w / 2, top - 0.004], [x + w / 2 - 0.003, top],
      ], 0, 0.024, 0.0015);
      // A pinched centre gives each cloth pennant a soft fold.
      pennant.positions[pennant.positions.length - 1] += 0.0015;
      round(base, x, top - 0.008, 0, 0.194, 0.014, 0.026, 0.003);
      // Fine cream stitching follows the two sides and the folded top hem.
      for (const z of [-0.0127, 0.0127]) {
        stitches(M.ivory, [x - 0.083, top - 0.019], [x, bottom + 0.027], z);
        stitches(M.ivory, [x, bottom + 0.027], [x + 0.083, top - 0.019], z);
        tube(M.ivory, [[x - 0.083, top - 0.023, z], [x + 0.083, top - 0.023, z]], 0.0008, 4);
        star(M.ivory, x, top - 0.070, z + (z > 0 ? 0.0006 : -0.0006), 0.015);
      }
    }
    // Cord-coloured punched eyelets and tying loops, rather than new coloured flag panels.
    for (const dx of [-0.035, 0.035]) ring(M.shade0, x + dx, top - 0.010, 0.014, 0.005, 0.0024, '+z', 8);
    tie(M, x, top + 0.001);
  }
}

function leaf(M, x, y, z) {
  const P = [], N = [], U = [], I = [];
  const outline = [[0, 0], [0.025, -0.028], [0.075, -0.045], [0.125, -0.025], [0.15, 0], [0.125, 0.025], [0.075, 0.045], [0.025, 0.028]];
  // Top and bottom are folded gently around a central vein, as on a handmade fabric leaf.
  for (const side of [1, -1]) {
    const b = P.length / 3;
    P.push(x + 0.075, y + side * 0.010, z); N.push(0, side, 0); U.push(0.5, 0.5);
    for (const [dx, dz] of outline) {
      P.push(x + dx, y + side * 0.001, z + dz); N.push(0, side, 0); U.push(dx / 0.15, dz / 0.09 + 0.5);
    }
    for (let i = 0; i < outline.length; i++) I.push(...(side > 0
      ? [b, b + 1 + (i + 1) % outline.length, b + 1 + i]
      : [b, b + 1 + i, b + 1 + (i + 1) % outline.length]));
  }
  mesh(M.cloth1, P, N, U, I);
  tube(M.shade1, [[x + 0.005, y + 0.002, z], [x + 0.075, y + 0.011, z], [x + 0.145, y + 0.002, z]], 0.0009, 4);
  for (const s of [-1, 1]) tube(M.shade1, [[x + 0.062, y + 0.009, z], [x + 0.10, y + 0.003, z + s * 0.029]], 0.0007, 4);
}

function dot(material, x, y, z, r) {
  const P = [x, y, z], N = [0, 1, 0], U = [0.5, 0.5], I = [];
  for (let i = 0; i <= 7; i++) {
    const a = i / 7 * Math.PI * 2;
    P.push(x + r * Math.cos(a), y, z - r * Math.sin(a)); N.push(0, 1, 0); U.push(0.5, 0.5);
    if (i < 7) I.push(0, i + 1, i + 2);
  }
  mesh(material, P, N, U, I, { decal: true });
}

export function flowers(row, model, M) {
  tiedCord(model, M);
  // Flower heads face up, just as the original. Their stems hang down and leaves point right.
  const stems = components(model).filter(c => c.color?.[1] > c.color?.[0] * 1.5 && c.max[1] - c.min[1] > 0.1).sort((a, b) => a.min[0] - b.min[0]);
  for (const c of stems) {
    const x = (c.min[0] + c.max[0]) / 2, y = c.max[1];
    tube(M.cloth1, [[x, y - 0.13, 0], [x - 0.002, y - 0.065, 0], [x, y, 0]], 0.012, 6);
    leaf(M, x, y - 0.063, 0);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5, px = x + Math.cos(a) * 0.055, pz = Math.sin(a) * 0.055;
      ellipsoid(M.cloth2, px, y, pz, 0.045, 0.024, 0.044, 10, 4);
      // Short embossed petal seams, in the flower's own pink rather than a new hue.
      tube(M.shade2, [
        [x + Math.cos(a) * 0.039, y + 0.0235, Math.sin(a) * 0.039],
        [x + Math.cos(a) * 0.067, y + 0.0235, Math.sin(a) * 0.067],
      ], 0.0009, 4);
    }
    ellipsoid(M.source3, x, y + 0.016, 0, 0.031, 0.025, 0.031, 12, 4);
    ring(M.shade3, x, y + 0.039, 0, 0.015, 0.013, 'up', 12);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5;
      dot(M.shade3, x + 0.009 * Math.cos(a), y + 0.040, 0.009 * Math.sin(a), 0.0016);
    }
    // Two tiny pink thread passes hold the orange centre to the fabric petals.
    tube(M.cloth2, [[x - 0.006, y + 0.0405, -0.002], [x + 0.006, y + 0.0405, 0.002]], 0.0007, 4);
    tube(M.cloth2, [[x - 0.002, y + 0.0405, 0.006], [x + 0.002, y + 0.0405, -0.006]], 0.0007, 4);
    tie(M, x, y - 0.019);
  }
}
