import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgb = (r, g, b) => [r, g, b, 1];
const soft = { seg: 1, res: 5 };
let sharedTextures;

async function textures() {
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f1e6c9"/>
      <rect x="5" y="5" width="502" height="118" rx="8" fill="#315849"/>
      <rect x="13" y="13" width="486" height="102" rx="5" fill="none" stroke="#e6cf91" stroke-width="5"/>
      <text x="256" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="43" font-weight="bold" fill="#fff5dc">항만 여객출입국동</text>
      <rect x="5" y="133" width="502" height="118" rx="8" fill="#24546a"/>
      <rect x="13" y="141" width="486" height="102" rx="5" fill="none" stroke="#efd39b" stroke-width="5"/>
      <text x="256" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="40" font-weight="bold" fill="#fff4d9">항만 국제여객터미널</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">
      <rect width="256" height="192" fill="#f1e7cf"/>
      <g font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" text-anchor="middle" font-weight="bold">
        <rect x="2" y="2" width="124" height="44" rx="4" fill="#315849"/><text x="64" y="32" font-size="20" fill="#fff4d9">여객 안내</text>
        <rect x="130" y="2" width="124" height="44" rx="4" fill="#315849"/><text x="192" y="32" font-size="20" fill="#fff4d9">입국 · ARRIVAL</text>
        <rect x="2" y="50" width="124" height="44" rx="4" fill="#24546a"/><text x="64" y="80" font-size="20" fill="#fff4d0">출국 · DEPARTURE</text>
        <rect x="130" y="50" width="124" height="44" rx="4" fill="#24546a"/><text x="192" y="80" font-size="20" fill="#fff4d0">출입국 심사</text>
        <rect x="2" y="98" width="124" height="44" rx="4" fill="#d8ba7d"/><text x="64" y="128" font-size="21" fill="#3e4e47">12-10</text>
        <rect x="130" y="98" width="124" height="44" rx="4" fill="#d8ba7d"/><text x="192" y="128" font-size="19" fill="#3e4e47">여객 출입구</text>
        <rect x="2" y="146" width="124" height="44" rx="4" fill="#dce8d9"/><text x="64" y="176" font-size="18" fill="#315849">안내 INFORMATION</text>
        <rect x="130" y="146" width="124" height="44" rx="4" fill="#dce8d9"/><text x="192" y="176" font-size="20" fill="#24546a">항만시설</text>
      </g>
    </svg>`, 256, 192),
  ]);
  return sharedTextures;
}

function polygon(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross) || 1, normal = cross.map(q => q / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat();
  const part = {
    material, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) },
  };
  allParts().push(part);
}

function atlasLabel(material, x, y, z, w, h, rect, atlasW, atlasH, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / atlasW, (v + rh) / atlasH, (u + rw) / atlasW, (v + rh) / atlasH,
    (u + rw) / atlasW, v / atlasH, u / atlasW, v / atlasH];
  return p;
}

function addWindow(M, x, y, z, w, h) {
  const paneW = w - 0.13, paneH = h - 0.13;
  // The clean flat pane sits behind the independent, original-thickness frame.
  box(M.glass, x, y, z + 0.038, paneW, paneH, 0.018);
  const frameZ = z + 0.105;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - 0.0325), y, frameZ, 0.065, h, 0.075);
    box(M.trim, x, y + s * (h / 2 - 0.0325), frameZ, w - 0.13, 0.065, 0.075);
  }
  box(M.trim, x, y, frameZ + 0.041, 0.035, paneH, 0.025);
  box(M.trim, x, y - 0.05, frameZ + 0.041, paneW, 0.035, 0.025);
  box(M.stone, x, y - h / 2 - 0.055, z + 0.11, w + 0.12, 0.095, 0.20);
  // A narrow display ledge and travel notices sit inside the terminal glazing.
  box(M.wood, x, y - 0.27, z - 0.13, w - 0.18, 0.045, 0.19);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * (w - 0.28) * 0.30;
    box(i === 1 ? M.paper : M.teal, px, y - 0.10, z - 0.19, 0.12, 0.20 + (i % 2) * 0.04, 0.08);
    box(M.cream, px, y - 0.04, z - 0.145, 0.07, 0.018, 0.012);
  }
}

function frontWall(M, f, top, windows, doorX) {
  const z = f.front - 0.065, depth = 0.13, bottom = 0.18, sill = 0.79, head = 2.15;
  box(M.wall, f.cx, (bottom + sill) / 2, z, f.bw, sill - bottom, depth);
  box(M.wall, f.cx, (head + top) / 2, z, f.bw, top - head, depth);
  const openings = [...windows.map(q => ({ left: q.x - q.w / 2, right: q.x + q.w / 2 })),
    { left: doorX - 0.66, right: doorX + 0.66 }].sort((a, b) => a.left - b.left);
  let edge = f.cx - f.bw / 2;
  for (const opening of openings) {
    const left = Math.max(edge, opening.left), right = Math.min(f.cx + f.bw / 2, opening.right);
    if (left > edge + 0.01) box(M.wall, (edge + left) / 2, (sill + head) / 2, z, left - edge, head - sill, depth);
    edge = Math.max(edge, right);
  }
  if (edge < f.cx + f.bw / 2 - 0.01) box(M.wall, (edge + f.cx + f.bw / 2) / 2, (sill + head) / 2, z,
    f.cx + f.bw / 2 - edge, head - sill, depth);
}

function mainRoof(M, f, row, B, eave) {
  const roofW = f.bw + (B ? 0.50 : 0.35), roofD = f.bd + 0.50;
  const x = roofW / 2, z = roofD / 2, cx = f.cx, cz = f.cz, y = row.h;
  const front = cz + z, back = cz - z;
  if (B) {
    // B's altered roof is a full-width low gable, with intact triangular end walls.
    polygon(M.roof, [[cx - x, eave, front], [cx + x, eave, front], [cx + x, y, cz], [cx - x, y, cz]]);
    polygon(M.roof, [[cx + x, eave, back], [cx - x, eave, back], [cx - x, y, cz], [cx + x, y, cz]]);
    polygon(M.wall, [[cx - x, eave, back], [cx - x, eave, front], [cx - x, y, cz]]);
    polygon(M.wall, [[cx + x, eave, front], [cx + x, eave, back], [cx + x, y, cz]]);
    for (const side of [-1, 1]) box(M.roofEdge, cx, eave - 0.025, cz + side * z, roofW, 0.085, 0.10);
    for (const side of [-1, 1]) box(M.roofEdge, cx + side * (x - 0.035), eave - 0.025, cz, 0.07, 0.085, roofD);
    box(M.roofEdge, cx, y - 0.025, cz, roofW, 0.05, 0.075);
    return { roofD, roofW };
  }
  // A keeps its measured shallow hip roof and short left-to-right ridge.
  const ridgeHalf = roofW * 0.25;
  polygon(M.roof, [[cx - x, eave, front], [cx + x, eave, front], [cx + ridgeHalf, y, cz], [cx - ridgeHalf, y, cz]]);
  polygon(M.roof, [[cx + x, eave, back], [cx - x, eave, back], [cx - ridgeHalf, y, cz], [cx + ridgeHalf, y, cz]]);
  polygon(M.roof, [[cx - x, eave, back], [cx - x, eave, front], [cx - ridgeHalf, y, cz]]);
  polygon(M.roof, [[cx + x, eave, front], [cx + x, eave, back], [cx + ridgeHalf, y, cz]]);
  // Thin slate eaves, hip edges, and ridge cap give the roof a finished thickness.
  for (const side of [-1, 1]) {
    const eaveZ = cz + side * z;
    box(M.roofEdge, cx, eave - 0.025, eaveZ + (side > 0 ? 0.025 : -0.02), roofW + 0.10, 0.085, side > 0 ? 0.05 : 0.04);
    box(M.roofEdge, cx + side * (x + 0.025), eave - 0.025, cz, 0.05, 0.085, roofD);
  }
  box(M.roofEdge, cx, y - 0.025, cz, ridgeHalf * 2, 0.05, 0.075);
  return { roofD, roofW };
}

function mainSign(M, f, row, B, canopyY, edge) {
  const y = B ? canopyY + 0.40 : canopyY + 0.37, z = edge - 0.08;
  const w = B ? 2.68 : 2.48, h = B ? 0.40 : 0.36;
  box(M.signBack, row.entrance.x, y, z, w, h, 0.105);
  for (const s of [-1, 1]) box(M.signFrame, row.entrance.x + s * (w / 2 - 0.035), y, z + 0.061, 0.07, h, 0.025);
  for (const s of [-1, 1]) box(M.signFrame, row.entrance.x, y + s * (h / 2 - 0.035), z + 0.061, w, 0.07, 0.025);
  atlasLabel(M.sign, row.entrance.x, y, z + 0.064, w - 0.13, h - 0.12,
    B ? [0, 128, 512, 128] : [0, 0, 512, 128], 512, 256);
  // Two short brackets rise from the canopy edge and meet the standing name panel.
  for (const s of [-1, 1]) box(M.metal, row.entrance.x + s * 0.84, canopyY + 0.18, z - 0.025, 0.055, 0.22, 0.07);
  void f;
}

function entrance(M, row, f, B, edge, wallTop) {
  const x = row.entrance.x, doorW = 1.12, doorH = 1.98, doorY = 0.18 + doorH / 2;
  const doorZ = edge - 0.10;
  const corridorStart = f.front + 0.01, corridorEnd = doorZ - 0.07, corridorD = corridorEnd - corridorStart;
  const corridorZ = (corridorStart + corridorEnd) / 2;
  // Glazed vestibule returns bring the door out to the catalog entrance beneath the deep canopy.
  for (const s of [-1, 1]) {
    const px = x + s * 0.67;
    const paneX = px + s * 0.035, frameX = px + s * 0.085;
    box(M.glass, paneX, 1.15, corridorZ, 0.018, 1.72, Math.max(0.1, corridorD - 0.15));
    for (const dz of [-1, 1]) box(M.trim, frameX, 1.15, corridorZ + dz * (corridorD / 2 - 0.035), 0.07, 1.82, 0.07);
    for (const yy of [0.24, 2.06]) box(M.trim, frameX, yy, corridorZ, 0.07, 0.08, Math.max(0.1, corridorD));
    box(M.trim, px, 1.15, doorZ, 0.09, 1.98, 0.13);
  }
  box(M.trim, x, 2.13, corridorZ, 1.39, 0.10, Math.max(0.1, corridorD));
  box(M.trim, x, 2.16, doorZ, 1.40, 0.10, 0.15);
  // Deeply coloured paired leaves meet the entrance point, with clean upper lights and separate pulls.
  const leafW = (doorW - 0.045) / 2;
  for (const s of [-1, 1]) {
    const dx = x + s * (leafW / 2 + 0.0225);
    box(M.door, dx, doorY, doorZ, leafW, doorH, 0.085);
    box(M.glass, dx, 1.72, doorZ + 0.050, leafW - 0.16, 0.48, 0.018);
    for (const sx of [-1, 1]) box(M.trim, dx + sx * (leafW / 2 - 0.035), 1.72, doorZ + 0.075, 0.045, 0.56, 0.045);
    box(M.trim, dx, 2.00, doorZ + 0.075, leafW - 0.06, 0.045, 0.045);
    const handleX = dx - s * 0.17;
    box(M.brass, handleX, 1.11, doorZ + 0.060, 0.026, 0.38, 0.03);
    box(M.brass, handleX, 1.10, doorZ + 0.083, 0.075, 0.035, 0.03);
  }
  for (const s of [-1, 1]) box(M.trim, x + s * (doorW / 2 + 0.07), 1.18, doorZ, 0.105, 2.10, 0.15);
  box(M.stone, x, 0.09, edge - 0.17, 1.70, 0.18, 0.31);
  box(M.cream, x, 0.19, edge - 0.18, 1.55, 0.04, 0.28);
  box(M.stone, x, 0.055, edge - 0.405, 1.84, 0.11, 0.20);
  // Warm wall lamps and compact arrival labels attach to the entrance returns.
  box(M.metal, x + 0.83, 1.97, doorZ - 0.16, 0.16, 0.20, 0.19);
  box(M.lamp, x + 0.83, 1.97, doorZ - 0.055, 0.105, 0.125, 0.035);
  box(M.signBack, x - 0.91, 1.91, f.front + 0.035, 0.57, 0.25, 0.075);
  atlasLabel(M.labels, x - 0.91, 1.91, f.front + 0.077, 0.52, 0.20,
    B ? [128, 0, 128, 48] : [0, 0, 128, 48], 256, 192);
  void wallTop;
}

function frontCanopy(M, row, f, B, canopyY, edge) {
  const start = f.front - 0.06, depth = edge - start, z = (start + edge) / 2;
  // The original full-width entrance canopy remains a solid slab on slender posts.
  box(M.canopy, 0, canopyY, z, row.w, 0.18, depth);
  box(M.canopyEdge, 0, canopyY - 0.15, edge - 0.08, row.w - 0.12, 0.12, 0.10);
  const postXs = B ? [-0.47, -0.25, 0.25, 0.47].map(q => q * row.w) : [-1, 1].map(q => q * (row.w / 2 - 0.10));
  for (const px of postXs) {
    box(M.post, px, (canopyY - 0.09) / 2, edge - 0.16, 0.12, canopyY - 0.09, 0.12);
    box(M.brass, px, canopyY - 0.20, edge - 0.16, 0.15, 0.10, 0.15);
  }
  // Narrow alternating valance marks enrich the edge while the canopy top stays solid green.
  const count = Math.floor(row.w / 0.52);
  for (let i = 1; i < count; i += 2) {
    const px = -row.w / 2 + i * row.w / count;
    box(M.canopyStripe, px, canopyY - 0.15, edge - 0.021, row.w / count * 0.36, 0.078, 0.012);
  }
  if (B) {
    // The expanded variant's right-hand canopy wraps the corner, with a second row of supports.
    const right = f.cx + f.bw / 2, sideX = right + 0.205, sideW = 0.41;
    box(M.canopy, sideX, canopyY, f.cz, sideW, 0.18, f.bd * 0.74);
    for (const zPost of [f.cz - f.bd * 0.30, f.cz, f.cz + f.bd * 0.30]) {
      box(M.post, right + 0.37, (canopyY - 0.09) / 2, zPost, 0.10, canopyY - 0.09, 0.10);
    }
  }
  // A short, lower service cover is visible from the rear, as on both originals.
  const rearD = 0.34, rearZ = -row.d / 2 + rearD / 2;
  box(M.canopy, 0, B ? 2.34 : 2.08, rearZ, B ? row.w * 0.70 : row.w * 0.56, 0.13, rearD);
  for (const s of [-1, 1]) {
    const px = s * (B ? row.w * 0.33 : row.w * 0.265);
    box(M.post, px, (B ? 2.27 : 2.01) / 2, -row.d / 2 + 0.13, 0.10, B ? 2.27 : 2.01, 0.10);
  }
}

function frontRailing(M, row, f, B, edge) {
  const z = edge - 0.69, gap = 0.92, end = row.w / 2 - 0.28, center = row.entrance.x;
  for (const [left, right] of [[-end, center - gap / 2], [center + gap / 2, end]]) {
    if (right <= left) continue;
    const width = right - left, cx = (left + right) / 2, count = Math.max(2, Math.floor(width / 0.55));
    box(M.rail, cx, 0.75, z, width, 0.12, 0.095);
    box(M.rail, cx, 0.40, z, width, 0.07, 0.07);
    for (let i = 0; i <= count; i++) {
      const px = left + width * i / count;
      box(M.railPost, px, 0.38, z, B ? 0.085 : 0.075, 0.76, 0.085);
      box(M.railPost, px, 0.065, z, 0.15, 0.13, 0.15);
    }
    if (B) for (let i = 0; i < count; i += 2) {
      const px = left + width * (i + 0.5) / count;
      box(M.brass, px, 0.57, z, 0.035, 0.20, 0.045);
    }
  }
}

function planter(M, x, z, B, scale = 1) {
  const radius = 0.18 * scale, h = 0.32 * scale;
  cylinder(M.pot, x, h / 2, z, radius, h, { seg: 8, res: 0.5 });
  cylinder(M.potRim, x, h - 0.018 * scale, z, radius + 0.025 * scale, 0.05 * scale, { seg: 8, res: 0.4 });
  cylinder(M.soil, x, h + 0.009, z, radius * 0.82, 0.012, { seg: 8, res: 0.4 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.35, yy = h + (0.14 + (i % 2) * 0.08) * scale;
    roundedBox(i % 2 ? M.leaf : (B ? M.leafLight : M.leaf), x + Math.cos(a) * 0.10 * scale, yy,
      z + Math.sin(a) * 0.08 * scale, 0.18 * scale, 0.20 * scale, 0.14 * scale, 0.035 * scale, soft);
  }
}

function bench(M, x, z, width = 0.92) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * 0.36, 0.20, z, 0.055, 0.40, 0.30);
    box(M.metal, x + s * width * 0.36, 0.53, z - 0.12, 0.045, 0.42, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.42, z - 0.10 + i * 0.095, width, 0.055, 0.08);
  for (const y of [0.59, 0.69]) box(M.wood, x, y, z - 0.12, width, 0.07, 0.035);
}

function wasteBin(M, x, z, B) {
  roundedBox(B ? M.teal : M.sage, x, 0.30, z, 0.36, 0.58, 0.34, 0.035, soft);
  box(M.metal, x, 0.60, z, 0.39, 0.06, 0.37);
  box(M.dark, x, 0.635, z, 0.13, 0.018, 0.12);
  box(M.signFrame, x, 0.34, z + 0.175, 0.21, 0.13, 0.018);
  atlasLabel(M.labels, x, 0.34, z + 0.187, 0.19, 0.105, [0, 144, 128, 48], 256, 192);
}

function utilities(M, row, f, B, eave) {
  const right = f.cx + f.bw / 2, left = f.cx - f.bw / 2, back = f.back;
  // Rear downpipes are fixed to the wall with clips and short outlets.
  for (const x of [left + 0.035, right - 0.035]) {
    const pipeX = x + (x < 0 ? -0.035 : 0.035), pz = back + 0.16;
    cylinder(M.pipe, pipeX, eave / 2, pz, 0.035, eave, { seg: 8, res: 0.75 });
    for (const yy of [0.48, eave * 0.53, eave - 0.20]) box(M.metal, pipeX, yy, pz + 0.025, 0.10, 0.045, 0.075);
    box(M.pipe, pipeX, 0.055, pz + 0.09, 0.055, 0.09, 0.18);
  }
  // A real condenser touches the right side wall; its fan, grille, bracket, and drain remain separate.
  const acx = right + 0.175, acy = B ? 1.72 : 1.48, acz = f.cz - 0.55;
  for (const dz of [-0.27, 0.27]) box(M.metal, right + 0.015, acy - 0.25, acz + dz, 0.13, 0.045, 0.08);
  roundedBox(M.ac, acx, acy, acz, 0.40, 0.48, 0.72, 0.035, soft);
  cylinder(M.dark, acx + 0.207, acy, acz - 0.12, 0.15, 0.026, { axis: 'x', seg: 12, res: 0.35 });
  cylinder(M.metal, acx + 0.224, acy, acz - 0.12, 0.055, 0.018, { axis: 'x', seg: 8, res: 0.3 });
  for (let i = 0; i < 5; i++) box(M.metal, acx + 0.207, acy - 0.16 + i * 0.075, acz + 0.24, 0.018, 0.025, 0.30);
  cylinder(M.pipe, right + 0.045, 0.75, acz + 0.31, 0.02, 1.42, { seg: 6, res: 0.5 });

  // A low, wide rooftop ventilation unit sits on the rear roof slope without becoming a chimney.
  const roofD = f.bd + 0.50;
  const vz = f.cz - f.bd * 0.28, roofY = eave + (row.h - eave) * (1 - Math.abs(vz - f.cz) / roofD * 2);
  const ventY = roofY + 0.02;
  box(M.ac, 0.48, ventY + 0.07, vz, 1.05, 0.14, 0.56);
  box(M.roofEdge, 0.48, ventY + 0.15, vz, 1.12, 0.03, 0.61);
  for (let i = 0; i < 5; i++) box(M.metal, 0.48, ventY + 0.025 + i * 0.024, vz + 0.29, 0.79, 0.012, 0.018);

  // Side address plate and an inset service notice sit proud of the painted wall.
  box(M.signBack, right + 0.035, 1.02, f.cz + 0.55, 0.085, 0.34, 0.58);
  atlasLabel(M.labels, right + 0.082, 1.02, f.cz + 0.55, 0.24, 0.29, [0, 96, 128, 48], 256, 192, '+x');
  void row;
}

export default async function makeTerminal(row) {
  const B = row.name.includes('B ·') || row.h > 3.6;
  const W = row.w, D = row.d, H = row.h, e = row.entrance;
  if (e.nx !== 0 || e.nz !== 1) throw new Error('Port terminal entrance must face +z');
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', 'Warm pale cream port terminal render', B ? [0.96, 0.885, 0.70, 1] : [0.94, 0.86, 0.68, 1]);
  add('inside', 'Light warm interior wall paint', B ? [0.98, 0.93, 0.80, 1] : [0.98, 0.92, 0.78, 1]);
  add('trim', 'Cream window frames and fascia', [0.96, 0.90, 0.75, 1]);
  add('cream', 'Warm ivory door lights and accents', [0.97, 0.91, 0.76, 1]);
  add('stone', 'Soft sandstone plinths and steps', [0.62, 0.54, 0.40, 1]);
  add('roof', 'Original dark blue slate hip roof', [0.13, 0.205, 0.225, 1]);
  add('roofEdge', 'Dark slate eaves, ridge, and vent edges', [0.105, 0.165, 0.185, 1]);
  add('canopy', 'A olive / B deep harbour green solid canopy', B ? [0.12, 0.34, 0.25, 1] : [0.283, 0.366, 0.181, 1]);
  add('canopyEdge', 'Canopy front fascia', B ? [0.16, 0.43, 0.31, 1] : [0.36, 0.45, 0.23, 1]);
  add('canopyStripe', 'Light canopy valance detail', B ? [0.70, 0.78, 0.57, 1] : [0.77, 0.77, 0.48, 1]);
  add('post', 'Original slender honey wood canopy posts', [0.53, 0.31, 0.13, 1]);
  add('glass', 'Clean flat jade terminal glazing', [0.347, 0.624, 0.558, 1]);
  add('door', 'Saturated terminal entrance enamel', B ? [0.055, 0.14, 0.25, 1] : [0.055, 0.22, 0.15, 1]);
  add('metal', 'Dark painted port service metal', [0.22, 0.27, 0.27, 1]);
  add('dark', 'Deep fan and shadow details', [0.10, 0.14, 0.15, 1]);
  add('brass', 'Warm brass handles and post collars', [0.66, 0.45, 0.17, 1]);
  add('lamp', 'Warm entrance lights', [0.97, 0.78, 0.40, 1]);
  add('wood', 'Honey oak display ledges and benches', [0.55, 0.35, 0.17, 1]);
  add('rail', 'A painted timber queue rail', B ? [0.20, 0.37, 0.33, 1] : [0.63, 0.40, 0.19, 1]);
  add('railPost', 'Queue rail posts', B ? [0.14, 0.24, 0.23, 1] : [0.44, 0.27, 0.13, 1]);
  add('ac', 'Muted blue green ventilation equipment', B ? [0.40, 0.55, 0.53, 1] : [0.48, 0.56, 0.51, 1]);
  add('pipe', 'Green grey rainwater pipes', [0.24, 0.34, 0.29, 1]);
  add('pot', 'Terracotta street planters', [0.53, 0.24, 0.15, 1]);
  add('potRim', 'Planter rims', [0.66, 0.34, 0.20, 1]);
  add('soil', 'Planter soil', [0.17, 0.12, 0.07, 1]);
  add('leaf', 'Living leafy green plants', [0.24, 0.43, 0.18, 1]);
  add('leafLight', 'Fresh lighter foliage', [0.43, 0.61, 0.23, 1]);
  add('sage', 'Recycling bin enamel', [0.24, 0.41, 0.31, 1]);
  add('teal', 'Travel display accents', B ? [0.16, 0.39, 0.47, 1] : [0.27, 0.49, 0.40, 1]);
  add('paper', 'Cream travel tickets', [0.88, 0.78, 0.56, 1]);
  add('signBack', 'Standing port name and service sign casing', B ? [0.10, 0.24, 0.32, 1] : [0.16, 0.31, 0.22, 1]);
  add('signFrame', 'Cream and brass sign borders', [0.82, 0.67, 0.39, 1]);
  M.sign = materials.push({ name: 'Shared Korean port terminal signs', color: [1, 1, 1, 1], texture: 0 }) - 1;
  M.labels = materials.push({ name: 'Shared Korean arrivals and address plates', color: [1, 1, 1, 1], texture: 1 }) - 1;

  const bodyW = W - (B ? 1.15 : 0.85), bodyD = D - (B ? 2.58 : 2.37);
  const cx = B ? e.x : 0, front = B ? 1.79 : 1.83, back = front - bodyD;
  const f = { cx, bw: bodyW, bd: bodyD, front, back, cz: (front + back) / 2 };
  const wallTop = B ? 3.13 : 2.78, eave = wallTop, edge = Math.min(D / 2, e.z);
  const canopyY = B ? 2.59 : 2.27;
  const windows = [-0.365, -0.18, 0.18, 0.365].map(q => ({ x: cx + q * bodyW, w: Math.min(1.10, bodyW * 0.125) }));

  // Only the original narrow terminal plinth sits under the walls.
  box(M.stone, cx, 0.10, f.cz, bodyW + 0.12, 0.20, bodyD + 0.12);
  // Solid rear and end walls; the glazed front is built as real openings around each pane and door.
  box(M.wall, cx, (wallTop + 0.18) / 2, back + 0.065, bodyW, wallTop - 0.18, 0.13);
  for (const side of [-1, 1]) box(M.wall, cx + side * (bodyW / 2 - 0.065), (wallTop + 0.18) / 2, f.cz,
    0.13, wallTop - 0.18, bodyD);
  frontWall(M, f, wallTop, windows, e.x);
  box(M.stone, cx, 0.30, f.front + 0.018, bodyW - 0.10, 0.22, 0.10);
  for (const w of windows) addWindow(M, w.x, 1.47, f.front + 0.015, w.w, 1.34);
  // Low interior counters and information trays refine the rooms visible behind the glazing.
  box(M.wood, cx - bodyW * 0.26, 1.00, f.front - 0.23, 1.35, 0.08, 0.30);
  box(M.inside, cx - bodyW * 0.26, 1.20, f.front - 0.28, 0.72, 0.31, 0.20);
  box(M.wood, cx + bodyW * 0.25, 1.00, f.front - 0.23, 1.28, 0.08, 0.30);
  box(M.inside, cx + bodyW * 0.25, 1.18, f.front - 0.28, 0.48, 0.28, 0.20);

  mainRoof(M, f, row, B, eave);
  frontCanopy(M, row, f, B, canopyY, edge);
  mainSign(M, f, row, B, canopyY, edge);
  entrance(M, row, f, B, edge, wallTop);

  // Four framed bays preserve the original continuous glazed front band.
  const railZ = edge - 0.69;
  frontRailing(M, row, f, B, edge);
  planter(M, cx - bodyW * 0.43, f.front + 0.47, B, B ? 1.04 : 0.92);
  planter(M, cx + bodyW * 0.43, f.front + 0.47, B, 0.84);
  bench(M, cx - bodyW * 0.32, f.front + 0.62, 0.90);
  if (B) {
    // A short bicycle hoop and two lit bollards distinguish the extended terminal entrance.
    const rackX = cx - bodyW * 0.34, rackZ = f.front + 1.16;
    box(M.metal, rackX, 0.045, rackZ, 0.92, 0.07, 0.18);
    for (const s of [-1, 1]) {
      box(M.metal, rackX + s * 0.31, 0.24, rackZ, 0.045, 0.40, 0.045);
      box(M.metal, rackX + s * 0.31, 0.42, rackZ, 0.045, 0.055, 0.17);
    }
    for (const s of [-1, 1]) {
      cylinder(M.brass, e.x + s * 0.98, 0.39, edge - 0.22, 0.11, 0.72, { seg: 8, res: 0.3 });
      cylinder(M.cream, e.x + s * 0.98, 0.755, edge - 0.22, 0.115, 0.035, { seg: 8, res: 0.25 });
    }
  } else {
    wasteBin(M, cx + bodyW * 0.36, f.front + 1.15, false);
  }
  // Entrance direction board, wall lamps, rear utilities, and a small low roof vent finish both variants.
  box(M.metal, cx + bodyW * 0.40, 2.39, f.front + 0.08, 0.12, 0.18, 0.14);
  box(M.lamp, cx + bodyW * 0.40, 2.39, f.front + 0.16, 0.08, 0.105, 0.035);
  box(M.signBack, cx - bodyW * 0.40, 2.38, f.front + 0.04, 0.78, 0.40, 0.09);
  atlasLabel(M.labels, cx - bodyW * 0.40, 2.38, f.front + 0.091, 0.72, 0.34,
    B ? [0, 48, 128, 48] : [128, 48, 128, 48], 256, 192);
  utilities(M, row, f, B, eave);

  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
