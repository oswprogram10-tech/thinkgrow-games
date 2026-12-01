// Farm utility carriers and tractors. Body and trim colours are sampled from each source asset.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const MAT = { body: 0, chassis: 1, steel: 2, wood: 3, ivory: 4, glass: 5, print: 6, tyre: 7, produce: 8, leaf: 9 };
const C = {
  chassis: [32, 42, 50], steel: [85, 104, 112], wood: [154, 115, 73], ivory: [218, 206, 175],
  glass: [142, 198, 210], tyre: [30, 47, 58], produce: [219, 132, 65], leaf: [91, 131, 71],
};
const rgb = (v) => [...v.map((n) => n / 255), 1];
const cube = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const soft = (m, x, y, z, w, h, d, r = 0.012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.42, uv: 0.35 });
const post = (m, x, y, z, w, h, d) => cube(m, x, y, z, w, h, d);

const PATCH = {
  carrier: [0.02, 0.04, 0.48, 0.42], safe: [0.51, 0.04, 0.47, 0.42],
  harvest: [0.02, 0.53, 0.48, 0.43], machine: [0.51, 0.53, 0.47, 0.43],
};
async function printTexture() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f5eedc"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="8" y="8" width="232" height="108" rx="17" fill="#d9e7e7" stroke="#6c8790" stroke-width="5"/>
      <text x="124" y="59" font-size="28" fill="#334852">영농 운반차</text><text x="124" y="91" font-size="17" fill="#526a70">농촌 작업용</text>
      <rect x="272" y="8" width="232" height="108" rx="17" fill="#f7e4c2" stroke="#927652" stroke-width="5"/>
      <text x="388" y="59" font-size="29" fill="#4b453a">안전 운행</text><text x="388" y="91" font-size="17" fill="#665b4c">천천히 · 살펴요</text>
      <rect x="8" y="136" width="232" height="108" rx="17" fill="#e2e8cb" stroke="#758064" stroke-width="5"/>
      <text x="124" y="187" font-size="29" fill="#414c35">수확물</text><text x="124" y="219" font-size="17" fill="#526044">소중히 싣기</text>
      <rect x="272" y="136" width="232" height="108" rx="17" fill="#dce9ed" stroke="#627e89" stroke-width="5"/>
      <text x="388" y="187" font-size="29" fill="#344a55">농기계</text><text x="388" y="219" font-size="17" fill="#526a70">출발 전 점검</text>
    </g></svg>`;
  return drawing(svg, 512, 256);
}

function label(id, x, y, z, w, h, facing = '+z') {
  const part = decal(MAT.print, x, y, z, w, h, facing), [u, v, du, dv] = PATCH[id];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = u + part.uvs[i] * du;
    part.uvs[i + 1] = v + part.uvs[i + 1] * dv;
  }
  return part;
}

function wheel(xSign, z, radius, material = MAT.tyre) {
  const x = xSign * 0.54;
  cylinder(MAT.chassis, 0, radius, z, 0.036, 0.98, { axis: 'x', seg: 10, res: 0.5 });
  cylinder(material, x, radius, z, radius, 0.14, { axis: 'x', seg: 16, bevel: 0.009, res: 0.5 });
  cylinder(MAT.ivory, xSign * 0.611, radius, z, radius * 0.54, 0.018, { axis: 'x', seg: 16, bevel: 0.004, res: 0.5 });
  cylinder(MAT.steel, xSign * 0.617, radius, z, radius * 0.30, 0.006, { axis: 'x', seg: 12, res: 0.5 });
  // Crossed hub spokes and four small lug heads, kept within the source wheel envelope.
  cube(MAT.steel, xSign * 0.616, radius, z, 0.008, radius * 0.72, 0.026);
  cube(MAT.steel, xSign * 0.616, radius, z, 0.008, 0.026, radius * 0.72);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    post(MAT.ivory, xSign * 0.615, radius + Math.sin(a) * radius * 0.39, z + Math.cos(a) * radius * 0.39,
      0.008, 0.022, 0.022);
  }
}

function carrier(row, bodyColor, variant, suffix) {
  const d = row.d, h = row.h;
  const bedZ0 = -0.15, bedZ1 = d / 2 - 0.105, bedLen = bedZ1 - bedZ0, bedZ = (bedZ0 + bedZ1) / 2;
  const floorY = 0.625, wallTop = 0.965, wallH = wallTop - floorY, wallY = (wallTop + floorY) / 2;

  // Low chassis, full-width bumpers and the two equal farm-cart axles.
  soft(MAT.chassis, 0, 0.345, 0, 0.94, 0.18, d * 0.83, 0.022);
  for (const z of [-d / 2 + 0.045, d / 2 - 0.045]) post(MAT.steel, 0, 0.255, z, 0.98, 0.10, 0.09);
  for (const s of [-1, 1]) for (const z of [-d * 0.315, d * 0.315]) wheel(s, z, 0.255);

  // Original tan cargo deck and coloured open bed, with the front tailgate still at +z.
  soft(MAT.wood, 0, floorY, bedZ, 0.96, 0.065, bedLen, 0.012);
  for (let i = 0; i < 3; i++) {
    const x = -0.30 + i * 0.30;
    cube(MAT.wood, x, floorY + 0.034, bedZ, 0.012, 0.006, bedLen - 0.07);
  }
  for (const s of [-1, 1]) {
    soft(MAT.body, s * 0.49, wallY, bedZ, 0.042, wallH, bedLen, 0.009);
    post(MAT.body, s * 0.49, wallTop - 0.008, bedZ, 0.054, 0.028, bedLen + 0.018);
  }
  for (const z of [bedZ0 + 0.02, bedZ1 - 0.02]) {
    soft(MAT.body, 0, wallY, z, 0.98, wallH, 0.042, 0.009);
    post(MAT.body, 0, wallTop - 0.008, z, 0.98, 0.028, 0.054);
  }
  label('carrier', 0, 0.84, bedZ1 + 0.022, 0.36, 0.14, '+z');
  label('harvest', 0.513, 0.81, bedZ + 0.28, 0.30, 0.12, '+x');

  // Corner tie-downs, repeating fasteners, reflective strips and a small harvest crate.
  for (const s of [-1, 1]) for (const z of [bedZ0 + 0.10, bedZ1 - 0.10]) {
    post(MAT.steel, s * 0.514, 0.69, z, 0.07, 0.018, 0.055);
    for (const y of [0.71, 0.94]) post(MAT.ivory, s * 0.514, y, z, 0.009, 0.022, 0.022);
  }
  const crateX = 0.27, crateZ = bedZ1 - 0.20;
  cube(MAT.wood, crateX, 0.745, crateZ, 0.24, 0.19, 0.25);
  for (const x of [0.17, 0.37]) post(MAT.wood, x, 0.845, crateZ, 0.022, 0.03, 0.27);
  for (const z of [crateZ - 0.11, crateZ + 0.11]) post(MAT.wood, crateX, 0.845, z, 0.22, 0.03, 0.022);
  label('harvest', crateX, 0.75, crateZ + 0.126, 0.12, 0.07, '+z');
  // Two visible produce pieces make the box read as a working farm vehicle without filling the bed.
  post(MAT.produce, 0.26, 0.855, bedZ1 - 0.16, 0.075, 0.068, 0.075);
  post(MAT.leaf, 0.30, 0.90, bedZ1 - 0.17, 0.035, 0.035, 0.035);
  post(MAT.produce, 0.17, 0.855, bedZ1 - 0.19, 0.065, 0.06, 0.065);

  // The source's raised control platform and dark equipment box remain behind the cargo bed.
  const consoleZ = -0.58;
  soft(MAT.body, 0, 0.70, consoleZ, 0.57, 0.24, 0.42, 0.025);
  soft(MAT.steel, 0, 0.865, consoleZ, 0.49, 0.15, 0.35, 0.018);
  soft(MAT.chassis, 0, 0.948, consoleZ + 0.018, 0.39, 0.018, 0.25, 0.006);
  for (const x of [-0.14, 0, 0.14]) post(MAT.ivory, x, 0.952, consoleZ + 0.018, 0.028, 0.018, 0.025);
  cylinder(MAT.steel, 0.20, 0.98, consoleZ - 0.025, 0.014, 0.18, { axis: 'y', seg: 10, res: 0.5 });
  post(MAT.steel, 0.20, Math.min(1.06, h - 0.014), consoleZ - 0.025, 0.28, 0.028, 0.025);
  post(MAT.ivory, 0.34, 1.02, consoleZ - 0.025, 0.045, 0.055, 0.045);
  label('safe', 0, 0.863, consoleZ + 0.181, 0.28, 0.082, '+z');

  if (variant) {
    // Two taller catalog variants keep their original square overhead utility frame.
    const zA = bedZ0 + 0.04, zB = bedZ1 - 0.04, topY = h - 0.017;
    for (const s of [-1, 1]) for (const z of [zA, zB]) {
      post(MAT.steel, s * 0.50, (wallTop + topY) / 2, z, 0.028, topY - wallTop, 0.028);
      post(MAT.steel, s * 0.50, 1.15, z, 0.034, 0.028, 0.034);
    }
    for (const s of [-1, 1]) post(MAT.steel, s * 0.50, topY, bedZ, 0.032, 0.034, bedLen - 0.06);
    for (const z of [zA, bedZ, zB]) post(MAT.steel, 0, topY, z, 1.0, 0.034, 0.032);
    for (const s of [-1, 1]) post(MAT.steel, s * 0.50, 1.15, bedZ, 0.026, 0.026, bedLen - 0.06);
    for (const z of [zA, bedZ, zB]) post(MAT.steel, 0, 1.15, z, 1.0, 0.026, 0.026);
  } else {
    // The short 001 carries the source's single steering bar as its highest feature.
    post(MAT.steel, 0.20, h - 0.018, consoleZ - 0.025, 0.30, 0.028, 0.026);
  }
  return suffix;
}

function tractor(row, bodyColor, suffix) {
  const d = row.d, h = row.h, rearZ = -d * 0.315, frontZ = d * 0.305;
  const rearR = 0.315, frontR = 0.205;
  soft(MAT.chassis, 0, 0.37, -0.015, 0.78, 0.19, d * 0.80, 0.022);
  for (const s of [-1, 1]) {
    wheel(s, rearZ, rearR);
    wheel(s, frontZ, frontR);
    // Body-coloured rear mudguards follow the large wheels from the source silhouette.
    soft(MAT.body, s * 0.49, 0.64, rearZ, 0.18, 0.18, 0.68, 0.04);
  }

  // Front engine hood at +z; rounded main panels retain the original per-model paint hue.
  const hoodFront = d / 2 - 0.16, hoodRear = -0.02, hoodLen = hoodFront - hoodRear;
  soft(MAT.body, 0, 0.60, (hoodFront + hoodRear) / 2, 0.84, 0.49, hoodLen, 0.045);
  soft(MAT.body, 0, 0.849, (hoodFront + hoodRear) / 2, 0.76, 0.055, hoodLen - 0.08, 0.018);
  // Nose grille, bright work lamps and fine horizontal bars.
  const noseZ = d / 2 - 0.13;
  soft(MAT.chassis, 0, 0.55, noseZ, 0.47, 0.28, 0.025, 0.012);
  for (let i = 0; i < 7; i++) post(MAT.steel, -0.15 + i * 0.05, 0.55, noseZ + 0.016, 0.016, 0.22, 0.013);
  for (const s of [-1, 1]) {
    soft(MAT.ivory, s * 0.30, 0.765, noseZ, 0.13, 0.08, 0.065, 0.018);
    cylinder(MAT.ivory, s * 0.30, 0.765, noseZ + 0.035, 0.027, 0.01, { axis: 'z', seg: 12, res: 0.5 });
    // Hood seams, service-panel screws, and the small side model label.
    post(MAT.steel, s * 0.426, 0.64, 0.40, 0.012, 0.19, 0.42);
    for (const z of [0.02, 0.38, 0.68]) cylinder(MAT.ivory, s * 0.43, 0.62, z, 0.011, 0.008, { axis: 'x', seg: 8, res: 0.5 });
    label('machine', s * 0.43, 0.69, 0.34, 0.23, 0.09, s > 0 ? '+x' : '-x');
  }
  for (let i = 0; i < 3; i++) post(MAT.ivory, -0.21 + i * 0.21, 0.40, 0.40, 0.018, 0.018, 0.12);

  // Operator cab: open window shapes, broad windshield, roof, pillars and visible controls.
  const cabFront = -0.06, cabBack = -0.82, cabMid = (cabFront + cabBack) / 2;
  const glassBottom = 0.98, glassTop = h - 0.19, glassH = glassTop - glassBottom, glassY = (glassBottom + glassTop) / 2;
  soft(MAT.body, 0, 0.84, cabMid, 0.78, 0.28, 0.80, 0.028);
  soft(MAT.body, 0, h - 0.055, cabMid, 0.88, 0.11, 0.88, 0.034);
  for (const s of [-1, 1]) for (const z of [cabFront, cabBack]) post(MAT.body, s * 0.36, glassY, z, 0.075, glassH + 0.06, 0.075);
  // Opaque pale-blue glass matches the source's glass part, not the body colour.
  cube(MAT.glass, 0, glassY, cabFront + 0.018, 0.56, glassH - 0.05, 0.014);
  cube(MAT.glass, 0, glassY, cabBack - 0.018, 0.56, glassH - 0.05, 0.014);
  for (const s of [-1, 1]) cube(MAT.glass, s * 0.365, glassY, cabMid, 0.014, glassH - 0.05, Math.abs(cabBack - cabFront) - 0.13);
  for (const s of [-1, 1]) {
    post(MAT.steel, s * 0.17, glassBottom + 0.10, cabFront + 0.030, 0.23, 0.012, 0.008);
    post(MAT.steel, s * 0.045, glassBottom + 0.07, cabFront + 0.032, 0.018, 0.07, 0.008);
  }
  // Door latches and lower seams remain small and body-adjacent.
  for (const s of [-1, 1]) {
    post(MAT.ivory, s * 0.405, 0.89, cabMid + 0.08, 0.035, 0.03, 0.09);
    post(MAT.steel, s * 0.402, 1.00, cabMid + 0.31, 0.025, 0.11, 0.025);
  }
  post(MAT.steel, 0, 0.98, cabMid - 0.03, 0.12, 0.08, 0.14);
  soft(MAT.ivory, 0, 1.04, cabMid - 0.14, 0.30, 0.075, 0.25, 0.02);
  cylinder(MAT.steel, 0.10, 1.10, cabMid + 0.06, 0.014, 0.20, { axis: 'y', seg: 10, res: 0.5 });
  cylinder(MAT.steel, 0.10, 1.197, cabMid + 0.06, 0.085, 0.014, { axis: 'x', seg: 12, res: 0.5 });

  // Exhaust stack, rear hitch, mirrors, and the source's variant-specific front tines.
  cylinder(MAT.steel, -0.27, 0.94, 0.20, 0.027, 0.39, { axis: 'y', seg: 12, bevel: 0.004, res: 0.5 });
  post(MAT.ivory, -0.27, 1.145, 0.20, 0.065, 0.022, 0.065);
  for (const s of [-1, 1]) {
    post(MAT.steel, s * 0.49, 1.10, -0.16, 0.12, 0.025, 0.035);
    post(MAT.ivory, s * 0.54, 1.13, -0.16, 0.055, 0.07, 0.11);
  }
  post(MAT.steel, 0, 0.25, -d / 2 + 0.05, 0.25, 0.10, 0.10);
  const tineCount = suffix === '001' ? 2 : suffix === '002' ? 3 : 4;
  const tineLength = 0.43, tineStart = d / 2 - tineLength;
  post(MAT.steel, 0, 0.31, tineStart + 0.01, 0.88, 0.10, 0.10);
  for (let i = 0; i < tineCount; i++) {
    const x = tineCount === 1 ? 0 : -0.30 + (0.60 * i) / (tineCount - 1);
    post(MAT.steel, x, 0.235, d / 2 - tineLength / 2, 0.047, 0.055, tineLength);
    post(MAT.steel, x, 0.275, tineStart + 0.025, 0.075, 0.035, 0.09);
  }
  label('safe', 0, 0.41, -d / 2 + 0.002, 0.27, 0.07, '-z');
}

export default async function make(row) {
  const match = row.short.match(/farm-(utility-carrier|tractor)-(\d{3})-v1$/);
  if (!match) throw new Error(`Unexpected prp157 asset ${row.short}`);
  const [, kind, suffix] = match;
  // These are each model's measured dominant body colours in the source vertex colours.
  const bodyColor = suffix === '001' ? [115, 152, 164] : suffix === '002' ? [139, 157, 101] : [175, 128, 147];
  const materials = [
    { name: 'Source-matched body paint', color: rgb(bodyColor) },
    { name: 'Source charcoal chassis', color: rgb(C.chassis) },
    { name: 'Source blue-steel hardware', color: rgb(C.steel) },
    { name: 'Source warm timber deck', color: rgb(C.wood) },
    { name: 'Source ivory fittings', color: rgb(C.ivory) },
    { name: 'Source pale-blue glass', color: rgb(C.glass) },
    { name: 'Printed farm labels', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Source charcoal tyres', color: rgb(C.tyre) },
    { name: 'Harvest produce', color: rgb(C.produce) },
    { name: 'Leaf green', color: rgb(C.leaf) },
  ];
  if (kind === 'utility-carrier') carrier(row, bodyColor, suffix !== '001', suffix);
  else tractor(row, bodyColor, suffix);
  return { materials, textures: [await printTexture()] };
}
