import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Original vertex colours, read independently from the three source GLBs.
// The only frame colour that varies is the broad table apron/deck.
const COLOR = {
  foot: [10, 14, 17], post: [9, 18, 32], ivory: [255, 239, 188],
  floor: [33, 91, 51], wall: [55, 121, 80], cyan: [42, 154, 159],
  purple: [104, 73, 144], pink: [208, 90, 104], blue: [23, 88, 161],
  ochre: [229, 149, 28], orange: [212, 96, 35], gold: [179, 119, 38],
};
const TABLE = {
  'prop-edu-plantcell-001': [42, 154, 159],
  'prop-edu-plantcell-002': [55, 121, 80],
  'prop-edu-plantcell-003': [23, 88, 161],
};
const RGB = (c) => [...c.map((v) => v / 255), 1];
const MAT = { foot: 0, post: 1, table: 2, ivory: 3, floor: 4, wall: 5, cyan: 6, purple: 7,
  pink: 8, blue: 9, ochre: 10, orange: 11, gold: 12, label: 13, legend: 14 };
const materialsFor = (frame) => [
  { name: 'Original charcoal feet', color: RGB(COLOR.foot) },
  { name: 'Original midnight table posts', color: RGB(COLOR.post) },
  { name: 'Original variant table colour', color: RGB(frame) },
  { name: 'Original warm ivory surface', color: RGB(COLOR.ivory) },
  { name: 'Original deep green cell base', color: RGB(COLOR.floor) },
  { name: 'Original sage cell walls', color: RGB(COLOR.wall) },
  { name: 'Original turquoise cytoplasm', color: RGB(COLOR.cyan) },
  { name: 'Original violet nucleus', color: RGB(COLOR.purple) },
  { name: 'Original coral nucleolus', color: RGB(COLOR.pink) },
  { name: 'Original blue membrane detail', color: RGB(COLOR.blue) },
  { name: 'Original golden organelles', color: RGB(COLOR.ochre) },
  { name: 'Original orange sample jar', color: RGB(COLOR.orange) },
  { name: 'Original antique-gold filament', color: RGB(COLOR.gold) },
  { name: 'Printed Korean specimen label', texture: 0 },
  { name: 'Printed Korean cell-structure legend', texture: 1 },
];

function softBlock(material, x, y, z, w, h, d, radius = 0.004, res = 0.24) {
  return roundedBox(material, x, y, z, w, h, d, radius, { seg: 1, res, uv: 0.5 });
}

// Low-poly UV ellipsoids keep the organelles rounded while retaining their source bounds.
function ellipsoid(material, cx, cy, cz, w, h, d, latitudes = 8, longitudes = 12) {
  const rx = w / 2, ry = h / 2, rz = d / 2;
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= latitudes; i++) {
    const phi = Math.PI * i / latitudes;
    for (let j = 0; j <= longitudes; j++) {
      const theta = Math.PI * 2 * j / longitudes;
      const sp = Math.sin(phi), cp = Math.cos(phi), ct = Math.cos(theta), st = Math.sin(theta);
      positions.push(cx + rx * sp * ct, cy + ry * cp, cz + rz * sp * st);
      const n = [sp * ct / rx, cp / ry, sp * st / rz], nl = Math.hypot(...n);
      normals.push(n[0] / nl, n[1] / nl, n[2] / nl);
      uvs.push(j / longitudes, i / latitudes);
    }
  }
  for (let i = 0; i < latitudes; i++) for (let j = 0; j < longitudes; j++) {
    const a = i * (longitudes + 1) + j, b = a + longitudes + 1, c = b + 1, e = a + 1;
    indices.push(a, e, b, e, c, b);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] } };
  allParts().push(part);
  return part;
}

function between(material, a, b, radius, segments = 10) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), center = a.map((v, i) => (v + b[i]) / 2);
  const part = cylinder(material, 0, 0, 0, radius, length, { axis: 'y', seg: segments, res: 1 });
  const rotX = Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI;
  const rotZ = Math.atan2(-dx, dy) * 180 / Math.PI;
  transform(part, { rotX, rotZ, move: center });
  return part;
}

function stud(material, x, y, z, radius, depth, axis = 'z') {
  return cylinder(material, x, y, z, radius, depth, { axis, seg: 10, res: 1 });
}

function buildTable(frame) {
  // Measured 1.05 x 0.75 table: full-width coloured deck and warm ivory top.
  softBlock(MAT.table, 0, 0.25, 0, 1.05, 0.065, 0.75, 0.012, 0.32);
  softBlock(MAT.ivory, 0, 0.289, 0, 1.025, 0.012, 0.725, 0.004, 0.3);

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.47, z = sz * 0.32;
    // Keep the source square-post thickness and the chunky visible ground feet.
    softBlock(MAT.foot, x, 0.0275, z, 0.085, 0.055, 0.085, 0.012, 0.15);
    softBlock(MAT.post, x, 0.13, z, 0.045, 0.18, 0.045, 0.004, 0.2);
    // Recessed post fixing heads sit within the original post width.
    stud(MAT.gold, x, 0.132, z + sz * 0.021, 0.0042, 0.003, 'z');
  }

  // Small flush apron fasteners; their bounds stay within the original deck.
  for (const x of [-0.43, 0.43]) stud(MAT.gold, x, 0.25, 0.373, 0.006, 0.003, 'z');
  for (const z of [-0.28, 0.28]) stud(MAT.gold, 0.523, 0.25, z, 0.006, 0.003, 'x');
}

function buildTray() {
  // Deep lower pan and four separate high sides reproduce the open specimen box.
  softBlock(MAT.floor, 0, 0.365, 0, 0.82, 0.12, 0.57, 0.012, 0.23);
  softBlock(MAT.wall, 0, 0.485, -0.27, 0.82, 0.20, 0.04, 0.008, 0.20);
  softBlock(MAT.wall, 0, 0.485, 0.27, 0.82, 0.20, 0.04, 0.008, 0.20);
  softBlock(MAT.wall, -0.395, 0.485, 0, 0.045, 0.20, 0.57, 0.006, 0.20);
  softBlock(MAT.wall, 0.395, 0.485, 0, 0.045, 0.20, 0.57, 0.006, 0.20);

  // Two low runners close the small source clearance under the pan without altering its outline.
  for (const z of [-0.205, 0.205]) softBlock(MAT.floor, 0, 0.300, z, 0.68, 0.01, 0.035, 0.003, 0.3);

  // Fine top edging and corner seam strips are all inset into the wall bounds.
  softBlock(MAT.wall, 0, 0.581, -0.27, 0.80, 0.008, 0.032, 0.003, 0.25);
  softBlock(MAT.wall, 0, 0.581, 0.27, 0.80, 0.008, 0.032, 0.003, 0.25);
  softBlock(MAT.wall, -0.395, 0.581, 0, 0.032, 0.008, 0.55, 0.003, 0.25);
  softBlock(MAT.wall, 0.395, 0.581, 0, 0.032, 0.008, 0.55, 0.003, 0.25);

  // Compact front service badge, four screw heads, and subtle panel joins.
  softBlock(MAT.ivory, 0, 0.55, 0.295, 0.26, 0.06, 0.01, 0.004, 0.2);
  decal(MAT.label, 0, 0.55, 0.301, 0.245, 0.053, '+z');
  for (const x of [-0.375, 0.375]) {
    for (const y of [0.405, 0.48]) stud(MAT.gold, x, y, 0.292, 0.0048, 0.004, 'z');
    softBlock(MAT.floor, x, 0.49, 0.291, 0.006, 0.14, 0.002, 0.0008, 1);
  }

  // A second, inset Korean structure legend faces into the open tray.
  softBlock(MAT.ivory, 0.075, 0.548, -0.245, 0.28, 0.056, 0.01, 0.004, 0.2);
  decal(MAT.legend, 0.075, 0.548, -0.239, 0.268, 0.05, '+z');
}

function buildCellContents() {
  // Main membrane, four chloroplast bodies, nucleus and nucleolus retain source bounds.
  ellipsoid(MAT.cyan, 0.08, 0.48, 0, 0.44, 0.10, 0.30, 9, 14);
  for (const [x, y, z] of [
    [-0.24, 0.485, -0.15], [0.28, 0.485, -0.14],
    [0.27, 0.485, 0.16], [-0.24, 0.485, 0.17],
  ]) ellipsoid(MAT.floor, x, y, z, 0.11, 0.054, 0.054, 7, 12);
  ellipsoid(MAT.purple, -0.21, 0.505, 0.06, 0.20, 0.15, 0.17, 9, 14);
  ellipsoid(MAT.pink, -0.209, 0.57, 0.07, 0.048, 0.052, 0.049, 8, 12);

  // The four narrow blue structures and their paired gold markings remain clustered inside the cell.
  for (let i = 0; i < 4; i++) {
    const x = 0.028 + i * 0.025, z = -0.074 + i * 0.02;
    ellipsoid(MAT.blue, x, 0.51, z, 0.072, 0.025, 0.121, 6, 10);
  }
  const beads = [
    [0.300, 0, 0], [-0.219, 0.13, 0], [0.020, -0.19, 0],
    [0.190, 0.147, 0], [-0.297, -0.026, 0], [0.245, -0.11, 0],
  ];
  for (const [x, z] of beads) ellipsoid(MAT.ochre, x, 0.47, z, 0.024, 0.024, 0.021, 6, 10);
  for (const [x, y, z] of [
    [-0.26, 0.512, -0.15], [-0.24, 0.512, -0.15], [-0.22, 0.512, -0.15],
    [0.26, 0.512, -0.14], [0.28, 0.512, -0.14], [0.30, 0.512, -0.14],
    [0.25, 0.512, 0.16], [0.27, 0.512, 0.16], [0.29, 0.512, 0.16],
    [-0.26, 0.512, 0.17], [-0.24, 0.512, 0.17], [-0.22, 0.512, 0.17],
  ]) box(MAT.ochre, x, y, z, 0.008, 0.008, 0.035);
}

function buildRaisedVariant() {
  // Variant 002's raised violet sample is on its original back-right support.
  softBlock(MAT.wall, 0.29, 0.4, -0.27, 0.12, 0.20, 0.11, 0.006, 0.18);
  softBlock(MAT.wall, 0.29, 0.5, -0.27, 0.035, 0.01, 0.035, 0.003, 0.2);
  ellipsoid(MAT.purple, 0.29, 0.565, -0.27, 0.18, 0.12, 0.14, 9, 14);

  // Short joined golden segments follow the original diagonal connecting filament.
  const path = [
    [-0.103, 0.57, 0.005], [0.095, 0.57, -0.10], [0.293, 0.57, -0.205],
  ];
  between(MAT.gold, path[0], path[1], 0.011, 10);
  between(MAT.gold, path[1], path[2], 0.011, 10);
}

function buildJar(x, capMaterial) {
  // The three miniature front-edge sample jars preserve their original 120 mm footprint.
  cylinder(MAT.blue, x, 0.3175, 0.29, 0.06, 0.045, { axis: 'y', seg: 12, bevel: 0.006, res: 0.2 });
  ellipsoid(capMaterial, x, 0.37, 0.29, 0.11, 0.07, 0.07, 7, 12);
  // Tiny coloured lid seal and a fine band sit within the original jar cap bounds.
  ellipsoid(MAT.ivory, x, 0.402, 0.29, 0.026, 0.006, 0.026, 5, 8);
}

export default async function make(row) {
  const frame = TABLE[row.short];
  if (!frame) throw new Error(`Unsupported plant-cell prop: ${row.short}`);

  buildTable(frame);
  buildTray();
  buildCellContents();
  if (row.short === 'prop-edu-plantcell-002') buildRaisedVariant();
  if (row.short === 'prop-edu-plantcell-003') {
    buildJar(-0.30, MAT.purple);
    buildJar(-0.02, MAT.cyan);
    buildJar(0.26, MAT.orange);
  }

  const textures = [
    await labelTexture([
      { text: '식물 세포', size: 44, color: '#214b35' },
      { text: '단면 관찰 표본', size: 27, color: '#5d5144' },
    ], { paper: '#fff1c8', border: '#377950', radius: 12, out: [192, 84] }),
    await labelTexture([
      { text: '세포 구조', size: 38, color: '#214b35' },
      { text: '핵 · 엽록체 · 액포', size: 26, color: '#5d5144' },
    ], { paper: '#fff1c8', border: '#377950', radius: 10, out: [192, 84] }),
  ];
  return { materials: materialsFor(frame), textures, bake: { strength: 0.12 } };
}
