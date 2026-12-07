// Preserve the original's four straight legs, two rear posts, broad painted
// panels and circular footrest. Metres, floor y=0, sitter facing +z.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture } from '../../style.mjs';

const rgb = (name) => [...PALETTE[name].map((v) => v / 255), 1];
const SMALL = { seg: 1, res: 1, uv: 0.35 };

// Give upright timber lengthwise grain, rather than wrapping it horizontally.
function uprightWood(cx, cy, cz, w, h, d, r) {
  const p = roundedBox(0, cx, cy, cz, w, h, d, r, { seg: 1, res: 0.23 });
  for (let i = 0; i < p.positions.length / 3; i++) {
    const [x, y, z] = p.positions.slice(3 * i, 3 * i + 3);
    const ny = Math.abs(p.normals[3 * i + 1]);
    p.uvs[2 * i] = ny > 0.8 ? x / 0.32 : y / 0.65;
    p.uvs[2 * i + 1] = ny > 0.8 ? z / 0.32 : (Math.abs(p.normals[3 * i]) > 0.5 ? z : x) / 0.18;
  }
  return p;
}

// Only 5 mm of bow: the original solid panel reads as shaped furniture.
function bowBack(part, width) {
  for (let i = 0; i < part.positions.length / 3; i++) {
    const x = part.positions[3 * i], slope = 0.04 * x / (width * width);
    part.positions[3 * i + 2] -= 0.005 * (1 - (2 * x / width) ** 2);
    const n = part.normals.slice(3 * i, 3 * i + 3);
    n[0] -= slope * n[2];
    const length = Math.hypot(...n);
    for (let k = 0; k < 3; k++) part.normals[3 * i + k] = n[k] / length;
  }
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
}

// A very shallow dished seat retains the original slab's overall dimensions.
function dishSeat(part, width, depth, bottom, height) {
  const hx = width / 2, hz = depth / 2, dish = 0.0035;
  for (let i = 0; i < part.positions.length / 3; i++) {
    const [x, y, z] = part.positions.slice(3 * i, 3 * i + 3);
    const a = 1 - (x / hx) ** 2, b = 1 - (z / hz) ** 2;
    const t = Math.max(0, Math.min(1, (y - bottom) / height));
    part.positions[3 * i + 1] -= dish * a * b * t;
    const gx = dish * 2 * x / (hx * hx) * b * t;
    const gz = dish * 2 * z / (hz * hz) * a * t;
    const gy = 1 - dish * a * b / height;
    const n = part.normals.slice(3 * i, 3 * i + 3);
    n[1] /= gy;
    n[0] -= gx * n[1];
    n[2] -= gz * n[1];
    const length = Math.hypot(...n);
    for (let k = 0; k < 3; k++) part.normals[3 * i + k] = n[k] / length;
  }
  return part;
}

// Short mesh arcs keep the AO bounds local, so the open hoop stays airy.
function footrest(material, gripMaterial, rx, rz, y, tube) {
  const segments = 48, sides = 8, arcSteps = 4;
  for (let start = 0; start < segments; start += arcSteps) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let j = 0; j <= arcSteps; j++) {
      const a = (start + j) / segments * Math.PI * 2;
      for (let k = 0; k <= sides; k++) {
        const b = k / sides * Math.PI * 2;
        const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
        positions.push(rx * Math.cos(a) + tube * n[0], y + tube * n[1], rz * Math.sin(a) + tube * n[2]);
        normals.push(...n);
        uvs.push((start + j) / segments * 3, k / sides);
      }
    }
    for (let j = 0; j < arcSteps; j++) for (let k = 0; k < sides; k++) {
      const i = j * (sides + 1) + k;
      indices.push(i, i + 1, i + sides + 2, i, i + sides + 2, i + sides + 1);
    }
    const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
    const isFrontGrip = start >= 8 && start < 16;
    allParts().push({ material: isFrontGrip ? gripMaterial : material, positions, normals, uvs, indices, box: { min, max } });
  }
}

export default async function make({ w: W, d: D, h: H }) {
  const WOOD = 0, BLUE = 1, HOOP = 2, RUBBER = 3, METAL = 4, LABEL = 5, SLOT = 6;
  const seatW = W * (0.42 / 0.4238), seatD = D * (0.4 / 0.424);
  const seatTop = H * (0.73 / 1.0615), seatBottom = H * (0.666 / 1.0615);
  const legX = W * (0.14 / 0.4238), legZ = D * (0.13 / 0.424), legWidth = 0.045;
  const postX = W * (0.1596 / 0.4238), backZ = -D * (0.156 / 0.424);
  const backBottom = H * (0.8405 / 1.0615), backH = H - backBottom;

  // A small exposed plywood lip under the original thick painted seat.
  roundedBox(WOOD, 0, seatBottom + 0.005, 0, seatW - 0.003, 0.01, seatD - 0.003, 0.0045, { seg: 1, res: 0.18, uv: 0.55 });
  const paintBottom = seatBottom + 0.008, paintH = seatTop - paintBottom;
  dishSeat(roundedBox(BLUE, 0, (paintBottom + seatTop) / 2, 0, seatW, paintH, seatD, 0.018, { seg: 2, res: 0.07, uv: 0.4 }), seatW, seatD, paintBottom, paintH);

  // Rounded legs stay in exactly the original four positions, with quiet glides.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * legX, z = sz * legZ, glideH = 0.017;
    uprightWood(x, (glideH + seatBottom) / 2, z, legWidth, seatBottom - glideH, legWidth, 0.0045);
    roundedBox(RUBBER, x, glideH / 2, z, legWidth + 0.001, glideH, legWidth + 0.001, 0.005, SMALL);
    // Flush upper cap rim and a recessed glide sole are different from bare wood.
    box(SLOT, x, 0.003, z, 0.039, 0.005, 0.039);
  }

  // Shallow joinery under the seat: four aprons and small corner bearing blocks.
  for (const sz of [-1, 1]) roundedBox(WOOD, 0, seatBottom - 0.021, sz * legZ, 2 * legX - legWidth, 0.042, 0.019, 0.004, SMALL);
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * legX, seatBottom - 0.021, 0, 0.019, 0.042, 2 * legZ - legWidth, 0.004, SMALL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(WOOD, sx * (legX - 0.023), seatBottom - 0.014, sz * (legZ - 0.023), 0.025, 0.023, 0.025, { uv: 0.4 });

  // Original separate rear uprights, tucked into the broad solid back panel.
  for (const sx of [-1, 1]) uprightWood(sx * postX, (seatTop - 0.017 + H - 0.0425) / 2, backZ, 0.035, H - 0.0425 - (seatTop - 0.017), 0.034, 0.004);
  bowBack(roundedBox(BLUE, 0, backBottom + backH / 2, backZ, seatW * 0.96, backH, 0.045, 0.014, { seg: 2, res: 0.07, uv: 0.4 }), seatW * 0.96);
  bowBack(roundedBox(WOOD, 0, backBottom + 0.006, backZ, seatW * 0.96 - 0.018, 0.01, 0.043, 0.004, SMALL), seatW * 0.96);

  // Four visible recessed fasteners on both faces. Small, low-sided discs.
  for (const face of [-1, 1]) for (const sx of [-1, 1]) for (const y of [backBottom + 0.044, H - 0.044]) {
    const x = sx * postX, bow = 0.005 * (1 - (2 * x / (seatW * 0.96)) ** 2);
    const z = backZ + face * 0.0227 - bow;
    cylinder(HOOP, x, y, z, 0.0068, 0.0012, { axis: 'z', seg: 8, res: 1 });
    cylinder(METAL, x, y, z + face * 0.0006, 0.0048, 0.0018, { axis: 'z', seg: 8, res: 1 });
    box(SLOT, x, y, z + face * 0.0016, 0.0058, 0.0009, 0.0004);
  }

  // Full ring, as on the original, with four timber-to-hoop mounting shoes.
  const hoopY = H * (0.3 / 1.0615), tube = 0.0106;
  footrest(HOOP, RUBBER, W / 2 - tube, D / 2 - tube, hoopY, tube);
  for (const angle of [60, 120]) {
    const a = angle * Math.PI / 180;
    const collar = cylinder(METAL, 0, 0, 0, tube + 0.0008, 0.0045, { axis: 'x', seg: 8, res: 1 });
    transform(collar, { rotY: 90 - angle, move: [(W / 2 - tube) * Math.cos(a), hoopY, (D / 2 - tube) * Math.sin(a)] });
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.016, z = (D / 2 - tube) * Math.sqrt(1 - (x / (W / 2 - tube)) ** 2);
    box(SLOT, x, hoopY + tube - 0.0005, z, 0.0024, 0.0014, 0.014);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(HOOP, sx * (legX + 0.009), hoopY, sz * (legZ + 0.009), 0.031, 0.032, 0.029, 0.005, SMALL);
    cylinder(METAL, sx * legX, hoopY, sz * (legZ + 0.025), 0.0044, 0.002, { axis: 'z', seg: 8, res: 1 });
  }

  // A small inventory mark belongs on the rear, away from the sitter.
  const labelY = backBottom + 0.074, labelZ = backZ - 0.0285;
  roundedBox(METAL, 0, labelY, labelZ, 0.082, 0.033, 0.002, 0.003, SMALL);
  decal(LABEL, 0, labelY, labelZ - 0.0012, 0.077, 0.028, '-z');

  return {
    materials: [
      { name: 'Lengthwise pale oak', texture: 0 },
      { name: 'Matte powder blue painted wood', texture: 1 },
      { name: 'Muted teal footrest and mounting shoes', texture: 2 },
      { name: 'Warm grey protective glides', texture: 3 },
      { name: 'Warm satin brass recessed hardware', texture: 4 },
      { name: 'Korean inventory plate', texture: 5 },
      { name: 'Recessed sole and screw slots', color: rgb('charcoal') },
    ],
    textures: [
      await woodTexture('oak', { size: 256, seed: 13, marks: false }),
      await paintTexture(PALETTE.sky, { size: 256, seed: 21, chips: 0.999, under: PALETTE.cream }),
      await metalTexture(PALETTE.teal, { size: 128, seed: 31 }),
      await paintTexture(PALETTE.warmGrey, { size: 128, seed: 41, chips: 1 }),
      await metalTexture(PALETTE.brass, { size: 128, seed: 51 }),
      await labelTexture([{ text: '바 스툴 01', size: 32, color: '#5c708c' }], { width: 288, height: 100, paper: '#f8f4e8', border: '#b0d0e0', out: [256, 88] }),
    ],
  };
}
