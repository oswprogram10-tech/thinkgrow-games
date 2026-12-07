import { round, box, cylinder, transform, ellipsoid, tube, ring, dishRim, star, stamp, polygon } from './_bundle-prp105-geometry.mjs';
import { CELLS } from './_bundle-prp105-textures.mjs';

function screw(M, x, y, z, facing = '+z', size = 0.012) {
  stamp(M.print, CELLS.screw, x, y, z, size, size, facing);
}

function plaque(M, text, x, y, z, w, h, facing = '+z', base = M.ivory) {
  round(base, x, y, z - (facing === '-z' ? -0.001 : 0.001), w + 0.014, h + 0.012, 0.006, 0.0025);
  stamp(M.print, CELLS[text], x, y, z + (facing === '-z' ? -0.0022 : 0.0022), w, h, facing);
}

function flatLeaf(M, x, y, z, length = 0.08) {
  const p = ellipsoid(M.sage, x, y, z, length * 0.38, 0.003, length * 0.57, 8, 4);
  transform(p, { rotY: -28, about: [x, y, z] });
  tube(M.navy, [[x - 0.014, y + 0.0035, z + length * 0.4], [x, y + 0.004, z], [x + 0.016, y + 0.003, z - length * 0.4]], 0.0008, 4);
}

export function stepped(row, M) {
  const C = M.source0, shade = M.shade0;
  // Same three ivory blocks as the original: shallowest in front, tallest at the rear.
  const levels = [{ z: 0.25, h: 0.15 }, { z: 0, h: 0.33 }, { z: -0.25, h: 0.51 }];
  for (let i = 0; i < levels.length; i++) {
    const { z, h } = levels[i];
    round(C, 0, h / 2, z, 1.8, h, 0.32, 0.012, { seg: 2, res: 0.24, uv: 0.75 });
    // A narrow rolled nosing and a recessed joint make the treads feel manufactured.
    round(C, 0, h - 0.015, z + 0.152, 1.77, 0.024, 0.016, 0.006, { res: 0.4 });
    box(shade, 0, h - 0.032, z + 0.1601, 1.735, 0.002, 0.0008);
    for (const x of [-0.6, 0, 0.6]) {
      ring(shade, x, h + 0.0003, z - 0.015, 0.073, 0.069, 'up', 18);
      // Registration dots are useful when children put collections back on their spots.
      for (const dx of [-0.085, 0.085]) box(C, x + dx, h + 0.0005, z - 0.015, 0.007, 0.001, 0.007);
      stamp(M.print, CELLS[['n1', 'n2', 'n3'][i]], x, h + 0.0007, z + 0.099, 0.082, 0.028, 'up');
    }
    plaque(M, ['adventure', 'collection', 'observe'][i], 0, h - 0.087, z + 0.1602, 0.31, 0.063, '+z', C);
    for (const x of [-0.82, 0.82]) screw(M, x, h - 0.077, z + 0.1608, '+z', 0.011);
    // The original is ivory on its sides too: the construction joints use the same colour.
    for (const x of [-0.72, 0.72]) box(shade, x, h / 2, z + 0.1602, 0.0014, h * 0.65, 0.0005);
  }
  // Small discoveries on the two lower treads leave the back shelf and its height intact.
  round(C, -0.6, 0.153, 0.235, 0.13, 0.006, 0.11, 0.002);
  stamp(M.print, CELLS.map, -0.6, 0.1562, 0.235, 0.122, 0.102, 'up');
  box(M.steel, -0.646, 0.157, 0.194, 0.022, 0.0015, 0.012);
  cylinder(M.brass, 0, 0.157, 0.235, 0.041, 0.012, { seg: 16, bevel: 0.002, res: 1 });
  ring(M.navy, 0, 0.1632, 0.235, 0.033, 0.029, 'up', 16);
  const needle = polygon(M.navy, [[-0.007, 0.14], [0.007, 0.14], [0, 0.191]], 0.235, 0.001, 0.0001);
  transform(needle, { rotX: -90, about: [0, 0.164, 0.235] });
  for (let i = 0; i < 3; i++) {
    const x = 0.56 + i * 0.035;
    cylinder(M.brass, x, 0.155 + i * 0.002, 0.245, 0.027, 0.006, { seg: 12, bevel: 0, res: 1 });
    star(C, x, 0.159 + i * 0.002, 0.245, 0.012, 'up');
  }
  ellipsoid(M.sky, -0.61, 0.351, -0.018, 0.041, 0.021, 0.034, 8, 4);
  ellipsoid(C, -0.564, 0.343, -0.012, 0.024, 0.013, 0.023, 8, 4);
  round(C, 0, 0.338, -0.02, 0.11, 0.016, 0.09, 0.003);
  stamp(M.print, CELLS.story, 0, 0.3462, -0.02, 0.1, 0.048, 'up');
  cylinder(M.clay, 0.028, 0.349, -0.016, 0.0028, 0.09, { axis: 'x', seg: 8, res: 1 });
  cylinder(C, -0.022, 0.349, -0.016, 0.0025, 0.012, { axis: 'x', seg: 6, res: 1 });
  flatLeaf(M, 0.59, 0.334, -0.02, 0.08);
  // Recessed rear handholds, their end screws, and discreet floor pads.
  for (const x of [-0.57, 0.57]) {
    round(shade, x, 0.245, -0.4103, 0.20, 0.043, 0.002, 0.0008);
    round(C, x, 0.25, -0.412, 0.165, 0.013, 0.006, 0.004);
    for (const dx of [-0.09, 0.09]) screw(M, x + dx, 0.245, -0.412, '-z', 0.01);
  }
  for (const x of [-0.76, 0.76]) for (const z of [-0.31, 0.31]) box(shade, x, 0.004, z, 0.09, 0.008, 0.07);
}

export function specimen(row, M) {
  const foot = M.source0, edge = M.source1, ivory = M.source2, frame = M.source3;
  // Original turquoise edge, ivory cover, navy square legs, and four dark rubber feet.
  round(edge, 0, 0.65, 0, 1.4, 0.065, 0.6, 0.011, { seg: 2, res: 0.24, uv: 0.5 });
  round(ivory, 0, 0.689, 0, 1.375, 0.012, 0.575, 0.004, { seg: 2, res: 0.28 });
  for (const x of [-0.645, 0.645]) for (const z of [-0.245, 0.245]) {
    round(foot, x, 0.0275, z, 0.085, 0.055, 0.085, 0.009);
    round(frame, x, 0.33, z, 0.045, 0.58, 0.045, 0.006, { res: 0.3 });
    round(frame, x, 0.592, z, 0.059, 0.045, 0.059, 0.005);
    box(M.shade0, x, 0.046, z, 0.087, 0.004, 0.087);
    screw(M, x, 0.594, z + (z > 0 ? 0.031 : -0.031), z > 0 ? '+z' : '-z', 0.012);
  }
  for (const z of [-0.245, 0.245]) round(frame, 0, 0.602, z, 1.245, 0.026, 0.025, 0.004, { res: 0.6 });
  for (const x of [-0.645, 0.645]) round(frame, x, 0.602, 0, 0.025, 0.026, 0.44, 0.004);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.45;
    cylinder(ivory, x, 0.73, 0, 0.15, 0.06, { seg: 20, bevel: 0.004, res: 1, uv: 0.35 });
    // Real shallow dishes: the three-dimensional specimens sit below the original 0.79 m rim.
    dishRim(ivory, x, 0.76, 0);
    ring(M.shade2, x, 0.7603, 0, 0.124, 0.120, 'up', 24);
    stamp(M.print, CELLS[['leaf', 'shell', 'crystal'][i]], x, 0.7604, 0, 0.17, 0.17, 'up');
    stamp(M.print, CELLS[['leafLabel', 'shellLabel', 'rockLabel'][i]], x, 0.6955, 0.226, 0.20, 0.074, 'up');
    for (const dx of [-0.114, 0.114]) screw(M, x + dx, 0.696, 0.226, 'up', 0.009);
    if (i === 0) flatLeaf(M, x + 0.018, 0.765, -0.006, 0.12);
    if (i === 1) {
      ellipsoid(M.peach, x, 0.773, 0, 0.056, 0.015, 0.041, 12, 4);
      for (const dx of [-0.035, -0.018, 0, 0.018, 0.035]) {
        tube(M.clay, [[x, 0.776, 0.035], [x + dx * 0.7, 0.788, 0], [x + dx, 0.778, -0.030]], 0.0012, 4);
      }
    }
    if (i === 2) {
      polygon(M.sky, [[x - 0.041, 0.761], [x - 0.004, 0.761], [x - 0.011, 0.785], [x - 0.030, 0.782]], -0.008, 0.033, 0.001);
      polygon(M.sky, [[x + 0.003, 0.761], [x + 0.041, 0.761], [x + 0.029, 0.782], [x + 0.014, 0.787]], 0.012, 0.030, 0.001);
      tube(M.ivory, [[x - 0.022, 0.763, 0.009], [x - 0.020, 0.783, 0.009]], 0.001, 4);
    }
  }
  stamp(M.print, CELLS.observe, 0, 0.651, 0.3007, 0.25, 0.043, '+z');
  // Fine steel tweezers rest on the clear rear margin of the specimen tabletop.
  for (const side of [-1, 1]) {
    const p = box(M.steel, -0.225, 0.696, -0.216 + side * 0.005, 0.114, 0.002, 0.003);
    transform(p, { rotY: side * 4, about: [-0.278, 0.696, -0.216] });
  }
  box(M.steel, -0.278, 0.696, -0.216, 0.012, 0.002, 0.013);
  for (const x of [-0.66, 0.66]) screw(M, x, 0.648, 0.301, '+z', 0.012);
  // Rear care card and a fine rolled edge around the turquoise apron.
  stamp(M.print, CELLS.care, 0.51, 0.652, -0.3008, 0.036, 0.036, '-z');
  box(M.shade1, 0, 0.628, 0.3005, 1.31, 0.0018, 0.0008);
  box(M.shade1, 0, 0.628, -0.3005, 1.31, 0.0018, 0.0008);
}

export function classDisplay(row, M) {
  const blue = M.source0, ivory = M.source1;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.7, h = [0.65, 0.95, 0.75][i], top = h + 0.07;
    round(blue, x, h / 2, 0, 0.52, h, 0.52, 0.014, { seg: 2, res: 0.22, uv: 0.5 });
    round(ivory, x, h + 0.035, 0, 0.57, 0.07, 0.57, 0.012, { seg: 2, res: 0.28, uv: 0.5 });
    // Same blue on the bead, corner stiles, and toe; the ivory stays on the cap.
    round(blue, x, 0.024, 0, 0.522, 0.048, 0.522, 0.008, { res: 0.5 });
    for (const dx of [-0.235, 0.235]) {
      box(M.shade0, x + dx, h * 0.49, 0.2603, 0.002, h - 0.11, 0.0008);
      box(M.shade0, x + dx, h * 0.49, -0.2603, 0.002, h - 0.11, 0.0008);
    }
    box(M.shade0, x, h - 0.041, 0.2603, 0.46, 0.002, 0.0008);
    box(M.shade0, x, 0.062, 0.2603, 0.46, 0.0016, 0.0008);
    box(M.shade1, x, h + 0.014, 0.2852, 0.52, 0.0018, 0.0005);
    plaque(M, ['n1', 'n2', 'n3'][i], x, h - 0.16, 0.262, 0.24, 0.09, '+z', ivory);
    for (const dx of [-0.142, 0.142]) screw(M, x + dx, h - 0.16, 0.266, '+z', 0.011);
    for (const dx of [-0.205, 0.205]) screw(M, x + dx, 0.081, 0.261, '+z', 0.008);
    // Recessed rear lift handle and a small inventory card.
    round(M.shade0, x, h - 0.13, -0.2605, 0.15, 0.035, 0.002, 0.0008);
    round(blue, x, h - 0.124, -0.261, 0.124, 0.01, 0.006, 0.003);
    stamp(M.print, CELLS.care, x + 0.19, 0.10, -0.261, 0.03, 0.03, '-z');
    for (const dx of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) box(M.shade0, x + dx, 0.003, z, 0.055, 0.006, 0.055);
    // Flat project sheets keep the centre plinth at its original height.
    stamp(M.print, CELLS[['map', 'crystal', 'leaf'][i]], x, top + 0.0004, -0.018, 0.25, 0.25, 'up');
    for (const dx of [-0.105, 0.105]) {
      // Discreet sheet clips sit along the original ivory cap.
      box(M.steel, x + dx, top + 0.0008, -0.129, 0.018, 0.001, 0.032);
      box(M.shade1, x + dx, top + 0.0014, -0.132, 0.009, 0.0005, 0.016);
    }
    for (const z of [-0.215, 0.215]) screw(M, x + 0.215, top + 0.0005, z, 'up', 0.009);
  }
  // Two modest student projects occupy only the shorter plinths.
  round(ivory, -0.80, 0.732, 0.12, 0.16, 0.023, 0.11, 0.003);
  stamp(M.print, CELLS.story, -0.80, 0.744, 0.12, 0.148, 0.075, 'up');
  box(M.shade1, -0.80, 0.736, 0.176, 0.14, 0.0015, 0.001);
  // Folded paper house, low enough that the three-column silhouette stays clear.
  round(ivory, 0.77, 0.855, 0.11, 0.09, 0.07, 0.075, 0.003);
  const roof = polygon(ivory, [[0.708, 0.883], [0.832, 0.883], [0.77, 0.927]], 0.11, 0.084, 0.001);
  box(M.shade1, 0.77, 0.85, 0.148, 0.022, 0.036, 0.001);
  box(M.shade1, 0.74, 0.863, 0.148, 0.014, 0.015, 0.001);
}
