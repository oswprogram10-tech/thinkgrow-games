// Fraction teaching props: the original table, upright fraction board, and the table with loose fraction bars.
// Main colours and placements are read from each source GLB's COLOR_0 positions.
import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, labelTexture, PALETTE } from '../../style.mjs';

const C = {
  feet: [10, 14, 17], frame: [9, 18, 32], ivory: [255, 239, 188],
  apronMint: [42, 154, 159], apronBlue: [23, 88, 161], wood: [149, 80, 32],
  orange: [212, 96, 35], yellow: [229, 149, 28], green: [55, 121, 80], red: [204, 39, 30],
};
const rgba = (rgb) => [...rgb.map((n) => n / 255), 1];
const hex = (rgb) => `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
const shade = (rgb, k = 0.68) => rgb.map((n) => Math.round(n * k));
const textureHex = (linearRgb) => hex(linearRgb.map((n) => {
  const linear = n / 255;
  return Math.round(255 * (linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055));
}));

function pieTexture(rgb, slices, fraction) {
  const paths = [];
  for (let i = 0; i < slices; i++) {
    const a = (Math.PI * 2 * i) / slices;
    const x = 64 + Math.cos(a) * 57, y = 64 + Math.sin(a) * 57;
    paths.push(`<path d="M64 64 L${x.toFixed(2)} ${y.toFixed(2)}"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${textureHex(rgb)}"/><circle cx="64" cy="64" r="59" fill="none" stroke="${textureHex(shade(rgb, 0.78))}" stroke-width="2"/><g fill="none" stroke="${textureHex(shade(rgb, 0.62))}" stroke-width="2.4" stroke-linecap="round">${paths.join('')}</g><circle cx="64" cy="64" r="2.5" fill="${textureHex(shade(rgb, 0.58))}"/><text x="64" y="70" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="${textureHex([255, 240, 196])}" stroke="${textureHex(shade(rgb, 0.55))}" stroke-width="0.7" paint-order="stroke">${fraction}</text></svg>`;
  return drawing(svg, 128, 128);
}

function barLabelTexture(rgb, fraction) {
  const bg = textureHex(rgb), edge = textureHex(shade(rgb, 0.82));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" fill="${bg}"/><rect x="2" y="2" width="124" height="60" rx="9" fill="none" stroke="${edge}" stroke-width="3"/><text x="64" y="45" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="700" fill="#172338">${fraction}</text></svg>`, 128, 64);
}

function topCap(material, cx, y, cz, radius, seg = 32) {
  const positions = [cx, y, cz], normals = [0, 1, 0], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
    positions.push(cx + x * radius, y, cz + z * radius);
    normals.push(0, 1, 0);
    uvs.push(0.5 + x * 0.5, 0.5 + z * 0.5);
  }
  for (let i = 0; i < seg; i++) indices.push(0, i + 2, i + 1);
  allParts().push({
    material, positions, normals, uvs, indices,
    box: { min: [cx - radius, y, cz - radius], max: [cx + radius, y, cz + radius] },
  });
}

function labelledPie(sideMaterial, topMaterial, x, z, rgb, slices, fraction) {
  const r = 0.15, bottom = 0.295, top = 0.33, bevel = 0.002;
  cylinder(sideMaterial, x, (bottom + top - 0.0002) / 2, z, r, top - bottom - 0.0002,
    { axis: 'y', seg: 32, bevel, caps: true, uv: 0.3, res: 0.08 });
  topCap(topMaterial, x, top, z, r - bevel, 32);
}

async function makeTable(row, extended) {
  const { w: W, d: D } = row, apron = extended ? C.apronBlue : C.apronMint;
  const textures = await Promise.all([
    pieTexture(C.orange, 2, '1/2'), pieTexture(C.yellow, 3, '1/3'), pieTexture(C.green, 4, '1/4'),
    awaitLabel(extended ? '분수 막대' : '분수 원판'),
  ]);
  const materials = [
    { name: 'Original dark feet', color: rgba(C.feet) },
    { name: 'Original dark steel posts', color: rgba(C.frame) },
    { name: 'Original coloured apron', color: rgba(apron) },
    { name: 'Original ivory worktop', color: rgba(C.ivory) },
    { name: 'Original warm wooden rail', color: rgba(C.wood) },
    { name: 'Original orange disc side', color: rgba(C.orange) },
    { name: 'Orange fraction face', texture: 0 },
    { name: 'Original yellow disc side', color: rgba(C.yellow) },
    { name: 'Yellow fraction face', texture: 1 },
    { name: 'Original green disc side', color: rgba(C.green) },
    { name: 'Green fraction face', texture: 2 },
    { name: 'Printed Korean table label', texture: 3 },
  ];
  const plain = { seg: 1, res: 0.08 };

  // Four dark corner shoes and square posts retain the source thickness and clear ground gap.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(0, sx * 0.495, 0.0275, sz * 0.3205, 0.086, 0.055, 0.085, 0.005, plain);
    roundedBox(1, sx * 0.4945, 0.13, sz * 0.3205, 0.045, 0.18, 0.045, 0.005, plain);
  }
  // The source has a full turquoise/blue apron beneath its inset ivory top.
  roundedBox(2, 0, 0.25, 0, W, 0.064, D, 0.004, plain);
  roundedBox(3, 0, 0.289, 0, W - 0.024, 0.012, D - 0.024, 0.004, { seg: 2, res: 0.08 });

  // The three original fraction circles keep their original stagger and colour assignments.
  labelledPie(5, 6, -0.3, -0.1, C.orange, 2, '1/2');
  labelledPie(7, 8, 0, 0.13, C.yellow, 3, '1/3');
  labelledPie(9, 10, 0.3, -0.1, C.green, 4, '1/4');

  if (extended) {
    // Original rear wooden rail and the 1-, 2-, and 4-piece fraction strips along the front edge.
    roundedBox(4, 0, 0.32, -0.3, 0.9, 0.05, 0.044, 0.004, plain);
    const addStrip = (material, cx, width) => roundedBox(material, cx, 0.32, 0.3, width, 0.05, 0.07, 0.003, plain);
    addStrip(5, -0.3, 0.234);
    for (const x of [-0.06, 0.06]) addStrip(7, x, 0.114);
    for (const x of [0.21, 0.27, 0.33, 0.39]) addStrip(9, x, 0.054);
  }

  // Flush, dark screw heads and a small Korean identifier finish the tabletop and front fascia.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(1, sx * 0.515, 0.2965, sz * 0.338, 0.005, 0.003,
      { axis: 'y', seg: 12, bevel: 0.0005, caps: true, res: 0.02 });
  }
  decal(11, 0, 0.25, D / 2, 0.3, 0.055, '+z');
  return { materials, textures, bake: { strength: 0 } };
}

function awaitLabel(text) {
  return labelTexture([{ text, size: 32, color: '#4b3825' }], {
    width: 256, height: 72, paper: '#fff0c4', border: '#bd8c4c', radius: 10, out: [256, 72],
  });
}

async function makeStand(row) {
  const { w: W, h: H, d: D } = row;
  const title = await awaitLabel('분수 막대');
  const textures = await Promise.all([
    barLabelTexture(C.red, '1/1'), barLabelTexture(C.orange, '1/2'),
    barLabelTexture(C.yellow, '1/3'), barLabelTexture(C.green, '1/4'), title,
  ]);
  const materials = [
    { name: 'Original ivory board', color: rgba(C.ivory) },
    { name: 'Original green feet', color: rgba(C.green) },
    { name: 'Original dark steel supports', color: rgba(C.frame) },
    { name: 'Original red fraction bar', color: rgba(C.red) },
    { name: 'Original orange fraction bar', color: rgba(C.orange) },
    { name: 'Original yellow fraction bar', color: rgba(C.yellow) },
    { name: 'Original green fraction bar', color: rgba(C.green) },
    { name: 'Soft ruler marks', color: rgba(PALETTE.warmGrey) },
    { name: 'Red fraction label', texture: 0 }, { name: 'Orange fraction label', texture: 1 },
    { name: 'Yellow fraction label', texture: 2 }, { name: 'Green fraction label', texture: 3 },
    { name: 'Korean title plaque', texture: 4 },
  ];
  const plain = { seg: 1, res: 0.08 };
  const boardBottom = H - 0.85653, boardCenterZ = -0.017;
  roundedBox(0, 0, (boardBottom + H) / 2, boardCenterZ, W, H - boardBottom, 0.052, 0.007,
    { seg: 2, res: 0.07 });

  // Twin green floor shoes and the two original dark mounting uprights.
  for (const sx of [-1, 1]) {
    roundedBox(1, sx * 0.352, 0.040525, 0, 0.186, 0.08105, D, 0.008, plain);
    roundedBox(2, sx * 0.352, (0.08105 + 0.20842) / 2, boardCenterZ,
      0.04632, 0.12737, 0.04632, 0.004, plain);
    cylinder(2, sx * 0.352, 0.082, 0, 0.005, 0.002,
      { axis: 'y', seg: 12, bevel: 0.0004, caps: true, res: 0.02 });
  }

  // Four source rows: whole, halves, thirds, quarters. Separated pieces remain separate objects.
  const bands = [
    { y: 0.8685, n: 1, material: 3, label: 8 },
    { y: 0.706, n: 2, material: 4, label: 9 },
    { y: 0.544, n: 3, material: 5, label: 10 },
    { y: 0.382, n: 4, material: 6, label: 11 },
  ];
  const stripWidth = 0.87, gap = 0.01, stripHeight = 0.105, stripDepth = 0.029;
  for (const band of bands) {
    const pieceWidth = (stripWidth - gap * (band.n - 1)) / band.n;
    for (let i = 0; i < band.n; i++) {
      const x = -stripWidth / 2 + pieceWidth / 2 + i * (pieceWidth + gap);
      roundedBox(band.material, x, band.y, 0.0265, pieceWidth, stripHeight, stripDepth, 0.006, plain);
      decal(band.label, x, band.y, 0.0425, // just in front of the bar face (z 0.041) to avoid z-fighting
        Math.min(0.16, pieceWidth * 0.68), 0.06, '+z');
    }
  }

  // Upper title, fractional scale marks in the open side margin, and visible panel fasteners.
  decal(12, 0, 0.978, 0.009, 0.42, 0.06, '+z');
  for (let i = 0; i < 9; i++) {
    const y = 0.35 + i * 0.068;
    const major = i % 2 === 0;
    roundedBox(7, -0.5, y, 0.008, major ? 0.04 : 0.025, 0.005, 0.002, 0.0008,
      { seg: 1, res: 0.02 });
  }
  for (const x of [-0.52, 0.52]) for (const y of [boardBottom + 0.035, H - 0.03]) {
    cylinder(2, x, y, 0.0085, 0.005, 0.001,
      { axis: 'z', seg: 12, bevel: 0.00025, caps: true, res: 0.02 });
  }
  return { materials, textures, bake: { strength: 0 } };
}

export default async function make(row) {
  if (row.short === 'prop-edu-fractions-002') return makeStand(row);
  return makeTable(row, row.short === 'prop-edu-fractions-003');
}
