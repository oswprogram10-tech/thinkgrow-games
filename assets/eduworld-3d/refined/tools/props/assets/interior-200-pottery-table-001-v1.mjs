// The original pottery bench: 60 mm timber slab, four straight legs, and one low shelf.
// All supplies sit below the worktop so the catalog's usable height and silhouette stay intact.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const WOOD = 0, FRAME = 1, IVORY = 2, CLAY = 3, CLOTH = 4, METAL = 5, RUBBER = 6, ART = 7, TOWEL = 8;
const rgb = (name) => [...PALETTE[name].map((v) => v / 255), 1];
const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const little = { seg: 1, res: 1, uv: 0.5 };

function print(cx, cy, cz, w, h, facing, region) {
  const part = decal(ART, cx, cy, cz, w, h, facing);
  const [x, y, width, height] = region;
  part.uvs = part.uvs.map((v, i) => ((i % 2 ? y : x) + v * (i % 2 ? height : width)) / 256);
  return part;
}

// A continuous outer wall, rounded lip, inner wall and solid floor: no dark disc pretending to be a bowl.
function pottery(material, x, y, z, radius, height) {
  const profile = [
    [0, 0], [0.52, 0], [0.61, 0.05], [0.63, 0.15], [0.77, 0.32],
    [0.84, 0.44], [0.835, 0.46], [0.865, 0.49],
    [0.925, 0.63], [0.918, 0.65], [0.95, 0.68],
    [1, 0.92], [0.99, 0.99], [0.94, 1], [0.89, 0.94],
    [0.84, 0.66], [0.68, 0.32], [0.48, 0.17], [0, 0.17],
  ].map(([r, h]) => [r * radius, h * height]);
  const seg = 16, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j];
    const prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, y + h, z + r * s);
      normals.push(dy / len * c, -dr / len, dy / len * s);
      uvs.push(i / seg, h / 0.2);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius, y, z - radius], max: [x + radius, y + height, z + radius] } });
}

async function artwork() {
  const ticks = Array.from({ length: 18 }, (_, i) => {
    const x = 17 + i * 0.05 * 256 / 1.014;
    return `<path d="M${x} 156v${i % 4 ? -4 : -8}"/>`;
  }).join('');
  const numbers = Array.from({ length: 5 }, (_, i) =>
    `<text x="${15 + i * 0.2 * 256 / 1.014}" y="165">${i * 20}</text>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><pattern id="weave" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill="${hex('cream')}"/><path d="M0 0h4M0 0v4" stroke="${hex('sand')}" stroke-width="0.3" opacity="0.45"/>
    </pattern></defs>
    <rect width="256" height="256" fill="${hex('ivory')}"/>
    <rect width="256" height="176" fill="url(#weave)"/>
    <rect x="5" y="5" width="246" height="166" rx="7" fill="none" stroke="${hex('warmGrey')}" stroke-width="1.4" stroke-dasharray="3 3"/>
    <g fill="none" stroke="${hex('sand')}" stroke-width="1.3" opacity="0.9">
      <ellipse cx="126" cy="81" rx="47" ry="45"/><ellipse cx="126" cy="81" rx="43" ry="41"/>
      <path d="M84 115q34 17 65 4M99 43q20-9 40-2"/>
    </g>
    <g stroke="${hex('navy')}" stroke-width="0.85">${ticks}</g>
    <g fill="${hex('navy')}" font-family="sans-serif" font-size="6">
      ${numbers}<text x="237" y="165">cm</text>
    </g>
    <rect x="1" y="193" width="254" height="34" rx="7" fill="${hex('ivory')}" stroke="${hex('teal')}" stroke-width="2"/>
    <g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="${hex('navy')}">
      <text x="128" y="217" font-size="22" font-weight="600">도예 작업대</text>
      <text x="64" y="250" font-size="15">찰흙</text><text x="192" y="250" font-size="15">도구</text>
    </g>
  </svg>`, 256, 256);
}

export default async function make({ w: W, d: D, h: H }) {
  // Keep the original leg and shelf locations, including equal access from front and back.
  const lx = W / 2 - 0.07, lz = D / 2 - 0.07;
  const topBottom = H - 0.06, shelfY = 0.19, shelfTop = shelfY + 0.0225;
  roundedBox(WOOD, 0, topBottom + 0.029, 0, W, 0.058, D, 0.018,
    { seg: 2, res: 0.3, uv: 1.5 });
  roundedBox(IVORY, 0, shelfY, 0, W - 0.25, 0.045, D - 0.2, 0.012,
    { seg: 1, res: 0.28, uv: 0.7 });

  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * lx, z = sz * lz;
    roundedBox(FRAME, x, (topBottom + 0.02) / 2, z, 0.045, topBottom - 0.02, 0.045, 0.005,
      { seg: 1, res: 0.25, uv: 0.5 });
    roundedBox(RUBBER, x, 0.012, z, 0.052, 0.024, 0.052, 0.006, little);
    box(FRAME, x, topBottom - 0.043, z, 0.051, 0.06, 0.051, { uv: 0.5 });
    // Two visible fasteners, with one broad slot each rather than tiny crossed geometry.
    for (const yy of [topBottom - 0.035, shelfY]) {
      cylinder(METAL, x, yy, z + sz * 0.0262, 0.006, 0.002, { axis: 'z', seg: 8, res: 1 });
      box(RUBBER, x, yy, z + sz * 0.0273, 0.0065, 0.0014, 0.0005);
    }
  }
  for (const sz of [-1, 1]) {
    roundedBox(FRAME, 0, topBottom - 0.021, sz * lz, 2 * lx - 0.042, 0.038, 0.032, 0.004, little);
    box(FRAME, 0, shelfY - 0.028, sz * (D / 2 - 0.12), 2 * lx, 0.018, 0.02, { uv: 0.5 });
  }
  for (const sx of [-1, 1]) {
    roundedBox(FRAME, sx * lx, topBottom - 0.021, 0, 0.032, 0.038, 2 * lz - 0.04, 0.004, little);
    box(FRAME, sx * lx, shelfY - 0.028, 0, 0.02, 0.018, 2 * lz, { uv: 0.5 });
  }
  print(0, topBottom - 0.02, lz + 0.0162, 0.255, 0.034, '+z', [0, 192, 256, 36]);

  // A flat canvas wedging mat is kept within the original 760 mm overall envelope.
  roundedBox(CLOTH, -0.11, H - 0.0016, 0.015, 1.02, 0.0028, 0.58, 0.001, little);
  print(-0.11, H, 0.015, 1.014, 0.574, 'up', [0, 0, 256, 176]);

  // Clay, supported by stacked drying boards, with its short paper sleeve facing the front.
  for (let i = 0; i < 2; i++) {
    roundedBox(WOOD, -0.445 + i * 0.006, shelfTop + 0.007 + i * 0.014, -0.045 - i * 0.007,
      0.31, 0.014, 0.37, 0.004, little);
  }
  roundedBox(CLAY, -0.445, shelfTop + 0.072, -0.055, 0.235, 0.088, 0.245, 0.014, little);
  box(IVORY, -0.445, shelfTop + 0.073, 0.068, 0.11, 0.06, 0.002);
  box(IVORY, -0.445, shelfTop + 0.1162, -0.055, 0.11, 0.0012, 0.221);
  box(IVORY, -0.445, shelfTop + 0.073, -0.178, 0.11, 0.06, 0.002);
  print(-0.445, shelfTop + 0.073, 0.0692, 0.108, 0.04, '+z', [0, 232, 128, 24]);

  // One larger unfired bowl and a smaller bisque bowl, both resting on removable bats.
  for (const [x, z, r, h, material] of [[-0.10, 0.025, 0.108, 0.105, CLAY], [0.15, -0.09, 0.079, 0.082, IVORY]]) {
    cylinder(WOOD, x, shelfTop + 0.007, z, r + 0.021, 0.014, { seg: 16, res: 1 });
    pottery(material, x, shelfTop + 0.014, z, r, h);
  }

  // Folded wiping cloth, two visible hems, and a shallow removable modelling-tool tray.
  roundedBox(TOWEL, 0.45, shelfTop + 0.018, -0.16, 0.25, 0.036, 0.25, 0.01, little);
  roundedBox(TOWEL, 0.459, shelfTop + 0.043, -0.163, 0.232, 0.018, 0.228, 0.006, little);
  for (const z of [-0.078, -0.092]) box(IVORY, 0.459, shelfTop + 0.0522, z, 0.22, 0.0008, 0.005);
  roundedBox(TOWEL, 0.459, shelfTop + 0.035, -0.048, 0.225, 0.028, 0.01, 0.003, little);
  const trayX = 0.435, trayZ = 0.17, trayY = shelfTop;
  box(WOOD, trayX, trayY + 0.006, trayZ, 0.34, 0.012, 0.20, { uv: 0.5 });
  for (const s of [-1, 1]) {
    roundedBox(WOOD, trayX + s * 0.164, trayY + 0.025, trayZ, 0.012, 0.04, 0.20, 0.003, little);
    box(WOOD, trayX, trayY + 0.025, trayZ + s * 0.094, 0.32, 0.04, 0.012, { uv: 0.5 });
  }
  // Two blunt wooden modelling sticks and a small brush lie across the tray's floor.
  for (const [x, z, angle] of [[0.38, 0.16, -13], [0.49, 0.17, 9]]) {
    const stick = roundedBox(WOOD, x, trayY + 0.021, z, 0.016, 0.014, 0.145, 0.005, little);
    transform(stick, { rotY: angle, about: [x, trayY + 0.021, z] });
  }
  cylinder(WOOD, 0.435, trayY + 0.023, 0.17, 0.0055, 0.13, { axis: 'z', seg: 8, res: 1 });
  box(METAL, 0.435, trayY + 0.023, 0.105, 0.015, 0.014, 0.022);
  roundedBox(CLAY, 0.435, trayY + 0.023, 0.083, 0.019, 0.014, 0.025, 0.004, little);
  const rib = roundedBox(WOOD, 0.535, trayY + 0.025, 0.19, 0.047, 0.014, 0.073, 0.006, little);
  transform(rib, { rotY: -17, about: [0.535, trayY + 0.025, 0.19] });
  print(trayX, trayY + 0.025, trayZ + 0.1002, 0.09, 0.026, '+z', [128, 232, 128, 24]);

  return {
    materials: [
      { name: 'Pine timber and removable bats', texture: 0 },
      { name: 'Mint powder-coated steel', texture: 1 },
      { name: 'Warm ivory shelf and bisque', texture: 2 },
      { name: 'Soft terracotta clay', texture: 2, color: rgb('clay') },
      { name: 'Unbleached woven canvas', texture: 3 },
      { name: 'Brushed steel fasteners', texture: 4 },
      { name: 'Charcoal protective foot caps', color: rgb('charcoal') },
      { name: 'Canvas guide and Korean workshop labels', texture: 5 },
      { name: 'Sky blue folded wiping towel', texture: 3, color: rgb('sky') },
    ],
    textures: [
      await woodTexture('pine', { size: 256, seed: 105, marks: false }),
      await paintTexture(PALETTE.mint, { size: 256, seed: 106, chips: 1 }),
      await paintTexture(PALETTE.ivory, { size: 128, seed: 107, chips: 1 }),
      await fabricTexture(PALETTE.ivory, { size: 128, seed: 108 }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 109 }),
      await artwork(),
    ],
  };
}
