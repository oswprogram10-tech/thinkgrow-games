// Shared by the two performance venues and their A/B variants. Dimensions below follow
// the original meshes: A has a transverse gable; B a longitudinal elliptical barrel.
import { allParts, box, roundedBox, cylinder, prism, transform, decal } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const saturate = (c, amount) => c.map((v) => Math.max(c[0], c[1], c[2]) - (Math.max(c[0], c[1], c[2]) - v) * amount);
const rgb = (c) => [...c.map((v) => v / 255), 1];
const linear = (c) => [...c.map((v) => v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const put = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2 });
const MAT = {
  wall: 0, plinth: 1, roof: 2, seam: 3, cream: 4, glass: 5, dark: 6, door: 7,
  canopy: 8, accent: 9, tower: 10, metal: 11, leaf: 12, flower: 13, wood: 14,
  sign: 15, atlas: 16, light: 17, paper: 18,
};

const THEMES = {
  '02': {
    a: { wall: mix(PALETTE.butter, PALETTE.cream, 0.12), door: saturate(PALETTE.teal, 2).map((v) => v * 0.58), accent: PALETTE.brass, flower: PALETTE.blush },
    b: { wall: saturate(mix(PALETTE.mint, PALETTE.teal, 0.12), 1.6), door: saturate(PALETTE.lilac, 2.4).map((v) => v * 0.45), accent: PALETTE.clay, flower: PALETTE.butter },
  },
  '03': {
    a: { wall: mix(PALETTE.butter, PALETTE.cream, 0.38), door: saturate(PALETTE.blush, 2.8).map((v) => v * 0.52), accent: PALETTE.teal, flower: PALETTE.peach },
    b: { wall: saturate(PALETTE.sky, 1.75), door: saturate(PALETTE.navy, 2).map((v) => v * 0.70), accent: PALETTE.brass, flower: PALETTE.blush },
  },
};

// Every output embeds these same three small images, including the same sign atlas.
async function sharedTextures() {
  const navy = hex(PALETTE.navy.map((v) => v * 0.60)), cream = hex(PALETTE.cream), teal = hex(PALETTE.teal);
  const brass = hex(PALETTE.brass), clay = hex(PALETTE.clay), white = hex(PALETTE.ivory);
  const text = (x, y, s, t, fill = navy) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s}" font-weight="600" fill="${fill}">${t}</text>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <path d="M8 8H504V120H8Z M8 136H504V248H8Z" fill="none" stroke="${brass}" stroke-width="4"/>
    ${text(256, 64, 42, '종합공연예술센터')}${text(256, 101, 19, '공연 · 전시 · 우리 동네 예술')}
    ${text(256, 196, 53, '콘서트홀')}${text(256, 232, 21, '음악이 흐르는 우리 동네')}
    <path d="M51 175V208C25 214 27 191 48 194V171L77 165V200C52 207 52 184 74 187V165" fill="${teal}"/>
    <path d="M434 170L451 183L468 170V208H434Z" fill="${clay}"/>
  </svg>`;
  const details = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    <rect x="0" y="0" width="128" height="64" fill="${navy}"/>
    ${text(64, 26, 13, '문화로', white)}${text(64, 53, 25, '12-3', white)}
    <rect x="128" y="0" width="128" height="64" fill="${teal}"/>
    ${text(192, 27, 21, '매표소', white)}${text(192, 51, 13, '어서 오세요', white)}
    <rect x="4" y="69" width="118" height="181" rx="4" fill="${navy}"/>
    ${text(63, 94, 19, '오늘의 공연', white)}${text(63, 116, 10, '우리 동네 예술제', white)}
    <path d="M21 136Q63 115 105 136V211H21Z" fill="${clay}"/>
    <path d="M25 139Q55 137 44 194L25 203Z M101 139Q71 137 82 194L101 203Z" fill="${brass}"/>
    <circle cx="63" cy="164" r="13" fill="${cream}"/><path d="M48 204L58 179H68L80 204Z" fill="${teal}"/>
    ${text(63, 238, 13, '토 · 일  15:00', white)}
    <rect x="133" y="69" width="118" height="181" rx="4" fill="${teal}"/>
    ${text(192, 94, 20, '동네 음악회', white)}${text(192, 115, 10, '함께 듣는 작은 선율', white)}
    <circle cx="192" cy="166" r="38" fill="${cream}"/>
    <path d="M186 146V184C156 196 152 167 181 171V140L214 133V175C184 190 183 161 209 162V139" fill="${navy}"/>
    ${text(192, 238, 13, '저녁 7시 · 초대', white)}
  </svg>`;
  return [await drawing(signs, 512, 256), await drawing(details, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}

function sticker(material, x, y, z, w, h, facing, rect = [0, 0, 1, 1]) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, uw, vh] = rect;
  p.uvs = p.uvs.map((value, i) => i % 2 ? v + value * vh : u + value * uw);
  return p;
}

// Small custom surfaces let the barrel remain one continuous, thin roof, with solid
// arched end walls. They use the kit's ordinary parts, bake and GLB writer.
function surface(material, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { points, normal } of faces) {
    const a = points[0], b = points[1], c = points[2];
    const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
    const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const verts = cross.reduce((sum, v, i) => sum + v * normal[i], 0) < 0 ? [...points].reverse() : points;
    const offset = positions.length / 3;
    for (const p of verts) { positions.push(...p); normals.push(...normal); uvs.push(p[0], p[2]); }
    for (let i = 1; i < verts.length - 1; i++) indices.push(offset, offset + i, offset + i + 1);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function barrel(cx, cz, width, depth, eave) {
  const segments = 24, rise = 1.5, thickness = 0.085, back = cz - depth / 2, front = cz + depth / 2;
  const curve = Array.from({ length: segments + 1 }, (_, i) => {
    const a = i * Math.PI / segments;
    return [cx - width / 2 * Math.cos(a), eave + rise * Math.sin(a)];
  });
  const shell = [], ends = [[], []];
  for (let i = 0; i < segments; i++) {
    const [x0, y0] = curve[i], [x1, y1] = curve[i + 1], dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy);
    const normal = [-dy / length, dx / length, 0];
    shell.push({ points: [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]], normal });
    shell.push({ points: [[x0, y0 - thickness, back], [x1, y1 - thickness, back], [x1, y1 - thickness, front], [x0, y0 - thickness, front]], normal: normal.map((v) => -v) });
    for (const [j, z, nz] of [[0, back, -1], [1, front, 1]]) {
      ends[j].push({ points: [[x0, eave - thickness, z], [x1, eave - thickness, z], [x1, y1, z], [x0, y0, z]], normal: [0, 0, nz] });
    }
  }
  for (const [i, nx] of [[0, -1], [segments, 1]]) {
    const [x, y] = curve[i];
    shell.push({ points: [[x, y, back], [x, y, front], [x, y - thickness, front], [x, y - thickness, back]], normal: [nx, 0, 0] });
  }
  surface(MAT.roof, shell);
  for (const faces of ends) surface(MAT.cream, faces);
}

// u is horizontal as seen from outside; n is the distance out from the wall.
function wallPart(facing, m, x, y, z, u, v, n, w, h, depth) {
  if (facing === '+z') return put(m, x + u, y + v, z + n, w, h, depth);
  if (facing === '-z') return put(m, x - u, y + v, z - n, w, h, depth);
  if (facing === '+x') return put(m, x + n, y + v, z - u, depth, h, w);
  return put(m, x - n, y + v, z + u, depth, h, w);
}

function window(facing, x, y, z, w, h, notice = false, type = '02') {
  const p = (m, u, v, n, ww, hh, dd) => wallPart(facing, m, x, y, z, u, v, n, ww, hh, dd);
  p(MAT.glass, 0, 0, 0.087, w, h, 0.036);
  for (const side of [-1, 1]) {
    p(MAT.cream, side * (w + 0.065) / 2, 0, 0.04, 0.065, h + 0.13, 0.08);
    p(MAT.cream, 0, side * (h + 0.065) / 2, 0.04, w, 0.065, 0.08);
  }
  p(MAT.cream, 0, 0, 0.113, 0.035, h, 0.024);
  p(MAT.cream, 0, -h * 0.045, 0.113, w, 0.035, 0.024);
  p(MAT.cream, 0, -h / 2 - 0.07, 0.10, w + 0.22, 0.07, 0.19);
  if (notice && facing === '+z') {
    p(MAT.paper, -w * 0.23, -h * 0.23, 0.107, w * 0.27, h * 0.35, 0.004);
    sticker(MAT.atlas, x - w * 0.23, y - h * 0.23, z + 0.112, w * 0.24, h * 0.32, '+z', [type === '02' ? 0 : 0.5, 0.25, 0.5, 0.75]);
  }
}

function parapet(x, z, w, d, bottom) {
  put(MAT.roof, x, bottom + 0.065, z, w - 0.10, 0.13, d - 0.10);
  for (const sx of [-1, 1]) put(MAT.cream, x + sx * (w / 2 - 0.05), bottom + 0.14, z, 0.10, 0.28, d - 0.10);
  for (const sz of [-1, 1]) put(MAT.cream, x, bottom + 0.14, z + sz * (d / 2 - 0.05), w - 0.10, 0.28, 0.10);
}

function planter(x, z, look) {
  cylinder(MAT.accent, x, 0.18, z, 0.205, 0.36, { seg: 10, res: 1 });
  cylinder(MAT.cream, x, 0.345, z, 0.22, 0.055, { seg: 10, res: 1 });
  cylinder(MAT.dark, x, 0.376, z, 0.18, 0.012, { seg: 10, res: 1 });
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.8, px = x + Math.cos(angle) * 0.11, pz = z + Math.sin(angle) * 0.11, height = 0.30 + (i % 3) * 0.07;
    put(MAT.leaf, px, 0.37 + height / 2, pz, 0.025, height, 0.025);
    const leaf = put(MAT.leaf, px + 0.035, 0.47 + height * 0.30, pz, 0.13, 0.055, 0.065);
    transform(leaf, { rotZ: i % 2 ? 30 : -30, about: [px, 0.47 + height * 0.30, pz] });
    soft(MAT.flower, px, 0.39 + height, pz, 0.13, 0.075, 0.13, 0.02);
  }
}

function bench(x, z) {
  for (const sx of [-1, 1]) {
    put(MAT.seam, x + sx * 0.57, 0.22, z, 0.065, 0.44, 0.32);
    put(MAT.seam, x + sx * 0.57, 0.58, z - 0.14, 0.055, 0.66, 0.06);
  }
  for (const dz of [-0.12, 0, 0.12]) soft(MAT.wood, x, 0.465, z + dz, 1.52, 0.065, 0.10, 0.018);
  for (const y of [0.66, 0.83]) soft(MAT.wood, x, y, z - 0.16, 1.52, 0.12, 0.045, 0.016);
}

function noticeBoard(x, z, type) {
  const angle = 12 * Math.PI / 180, thickness = 0.045, height = 0.94;
  const length = (height - thickness * Math.sin(angle)) / Math.cos(angle);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = x + sx * 0.25, pz = z + sz * length * Math.sin(angle) / 2;
    const leg = put(MAT.wood, px, height / 2, pz, thickness, length, thickness);
    transform(leg, { rotX: -sz * 12, about: [px, height / 2, pz] });
  }
  cylinder(MAT.metal, x, 0.92, z, 0.020, 0.60, { axis: 'x', seg: 8, res: 2 });
  const cy = 0.55, cz = z + (height / 2 - cy) * Math.tan(angle) + 0.028;
  const panel = soft(MAT.accent, x, cy, cz, 0.59, 0.70, 0.05, 0.015);
  transform(panel, { rotX: -12, about: [x, cy, cz] });
  const bill = sticker(MAT.atlas, x, cy, cz + 0.030, 0.51, 0.62, '+z', [type === '02' ? 0 : 0.5, 0.25, 0.5, 0.75]);
  transform(bill, { rotX: -12, about: [x, cy, cz] });
  put(MAT.wood, x, 0.24, z + (height / 2 - 0.24) * Math.tan(angle), 0.54, 0.045, 0.045);
}

function entrance(row, entryW, entryD, type) {
  const E = row.entrance, front = E.z - 0.20, back = front - entryD, mid = (back + front) / 2;
  // The original low projecting block, roof, cream parapet and full green canopy.
  put(MAT.plinth, E.x, 0.09, mid, entryW + 0.15, 0.18, entryD + 0.15);
  put(MAT.cream, E.x, 1.23, mid, entryW, 2.10, entryD);
  parapet(E.x, E.z - entryD / 2 - 0.20, entryW + 0.50, entryD + 0.50, 2.28);
  put(MAT.canopy, E.x, 2.115, E.z + 0.10, entryW + 0.25, 0.13, 0.70);
  put(MAT.canopy, E.x, 2.045, E.z + 0.425, entryW + 0.25, 0.045, 0.05);

  // Original thin window frames and aqua panes; the small papers are event notices.
  for (const side of [-1, 1]) window('+z', E.x + side * entryW * 0.30, 1.165, front, entryW * 0.23, 1.10, true, type);

  // Two dark leaves terminate at the catalog's actual entrance plane, including B's offset.
  for (const sx of [-1, 1]) {
    put(MAT.cream, E.x + sx * 0.40, 1.00, front + 0.09, 0.08, 1.70, 0.18);
    soft(MAT.door, E.x + sx * 0.178, 0.99, E.z - 0.0275, 0.345, 1.62, 0.055, 0.012);
    put(MAT.metal, E.x + sx * 0.19, 0.99, E.z + 0.006, 0.018, 1.30, 0.012);
    put(MAT.metal, E.x + sx * 0.06, 1.00, E.z + 0.020, 0.026, 0.22, 0.040);
  }
  put(MAT.cream, E.x, 1.87, front + 0.09, 0.88, 0.08, 0.18);
  for (const [w, depth, height, z] of [[0.98, 0.48, 0.06, E.z + 0.01], [0.92, 0.33, 0.12, E.z - 0.035], [0.86, 0.22, 0.18, E.z - 0.07]])
    put(MAT.plinth, E.x, height / 2, z, w, height, depth);
  for (const sx of [-1, 1]) {
    put(MAT.seam, E.x + sx * 0.59, 1.91, front + 0.025, 0.13, 0.24, 0.05);
    soft(MAT.light, E.x + sx * 0.59, 1.91, front + 0.075, 0.085, 0.17, 0.06, 0.015);
    put(MAT.metal, E.x + sx * 0.59, 2.01, front + 0.075, 0.14, 0.035, 0.095);
  }
  put(MAT.dark, E.x + 0.59, 1.66, front + 0.023, 0.26, 0.17, 0.046);
  sticker(MAT.atlas, E.x + 0.59, 1.66, front + 0.050, 0.24, 0.15, '+z', [0, 0, 0.5, 0.25]);
  put(MAT.dark, E.x, 1.70, E.z + 0.008, 0.29, 0.13, 0.016);
  sticker(MAT.atlas, E.x, 1.70, E.z + 0.020, 0.27, 0.115, '+z', [0.5, 0, 0.5, 0.25]);

  // Mounted in the same position as the original rooftop entrance sign, behind its parapet.
  const signW = type === '02' ? 2.25 : 1.86;
  for (const sx of [-1, 1]) put(MAT.metal, E.x + sx * signW * 0.36, 2.58, E.z - 0.10, 0.055, 0.35, 0.07);
  soft(MAT.accent, E.x, 2.78, E.z - 0.10, signW, 0.63, 0.10, 0.025);
  sticker(MAT.sign, E.x, 2.78, E.z - 0.045, signW - 0.075, 0.55, '+z', [0, type === '02' ? 0 : 0.5, 1, 0.5]);
}

export default async function makeVenue(row, type) {
  const B = /·\s*B\s*·/.test(row.name), look = THEMES[type][B ? 'b' : 'a'];
  const E = row.entrance, cx = B ? -0.0225 : -0.06;
  const bodyW = row.w - (B ? 0.345 : 0.27), back = -row.d / 2 + (B ? 0.15 : 0.195), front = E.z - (B ? 1.25 : 0.975);
  const bodyD = front - back, cz = (front + back) / 2, wallTop = B ? 3.98 : 3.53;
  const left = cx - bodyW / 2, right = cx + bodyW / 2;
  const entryW = bodyW * (B ? 0.60 : 0.45), entryD = B ? 1.50 : 0.95;

  put(MAT.plinth, cx, 0.10, cz, bodyW + 0.15, 0.16, bodyD + 0.15);
  put(MAT.wall, cx, (wallTop + 0.18) / 2, cz, bodyW, wallTop - 0.18, bodyD);

  if (B) {
    barrel(cx, cz, bodyW + 0.30, bodyD + 0.30, wallTop);
    // Terminate gutters inside the arched end faces so their caps cannot fight the cream infill.
    for (const sx of [-1, 1]) put(MAT.roof, cx + sx * (bodyW / 2 + 0.11), wallTop - 0.035, cz, 0.08, 0.11, bodyD + 0.26);
  } else {
    const roof = prism(MAT.roof, MAT.cream, cx, wallTop, cz, bodyW + 0.10, bodyD + 0.30, 0.70, { ridge: 'x', slab: 0.10, res: 0 });
    // The triangular infill sits 4 mm inside the roof edge instead of sharing its end plane.
    for (const end of roof.slice(2)) transform(end, { move: [-end.normals[0] * 0.004, 0, 0] });
    cylinder(MAT.roof, cx, 4.2483, cz, 0.05, bodyW + 0.10, { axis: 'x', seg: 8, res: 20 });
    for (const sz of [-1, 1]) put(MAT.roof, cx, 3.48, cz + sz * (bodyD / 2 + 0.15), bodyW + 0.10, 0.12, 0.09);
    const run = (bodyD + 0.30) / 2, slope = Math.atan2(0.70, run), length = Math.hypot(run, 0.70);
    for (const x of [cx - bodyW / 6, cx + bodyW / 6]) for (const sz of [-1, 1]) {
      const p = put(MAT.seam, x, 0, 0, 0.018, 0.012, length);
      transform(p, { rotX: sz * slope * 180 / Math.PI, move: [0, wallTop + 0.35 + 0.055 * Math.cos(slope), cz + sz * (run / 2 + 0.055 * Math.sin(slope))] });
    }
  }

  // Exact original fly tower: 2.60 m of brick-red walls, on the back quarter of the hall.
  const tw = bodyW * 0.65, td = bodyD * 0.38, tz = cz - bodyD * 0.25;
  const towerBottom = wallTop + 0.07, towerTop = row.h - 0.28, towerFront = tz + td / 2;
  put(MAT.plinth, cx, wallTop - 0.01, tz, tw + 0.15, 0.16, td + 0.15);
  put(MAT.tower, cx, (towerBottom + towerTop) / 2, tz, tw, towerTop - towerBottom, td);
  parapet(cx, tz, tw + 0.50, td + 0.50, towerTop);
  for (const sx of [-1, 1]) {
    const vx = cx + sx * tw * 0.33;
    put(MAT.seam, vx, towerTop - 0.46, towerFront + 0.025, 0.68, 0.28, 0.05);
    for (let i = 0; i < 4; i++) put(MAT.metal, vx, towerTop - 0.55 + i * 0.06, towerFront + 0.059, 0.59, 0.018, 0.022);
  }

  // Low roof cowlings stay below the original parapet's maximum height.
  for (const sx of [-1, 1]) {
    const vx = cx + sx * tw * 0.25, vz = tz - td * 0.13;
    put(MAT.cream, vx, row.h - 0.1325, vz, 0.75, 0.035, 0.50);
    put(MAT.seam, vx, row.h - 0.085, vz, 0.68, 0.060, 0.42);
    put(MAT.cream, vx, row.h - 0.0425, vz, 0.76, 0.025, 0.48);
  }

  const ladderX = cx + tw * 0.35, ladderZ = tz - td / 2 - 0.09;
  const ladderRoof = B
    ? wallTop + 1.50 * Math.sqrt(1 - ((ladderX - 0.16 - cx) / ((bodyW + 0.30) / 2)) ** 2)
    : wallTop + 0.70 * (1 - Math.abs(ladderZ - cz) / ((bodyD + 0.30) / 2)) + 0.052;
  const ladderBottom = ladderRoof + 0.06, ladderTop = towerTop - 0.14;
  for (const sx of [-1, 1]) put(MAT.seam, ladderX + sx * 0.16, (ladderBottom + ladderTop) / 2, ladderZ, 0.035, ladderTop - ladderBottom, 0.035);
  for (let y = ladderBottom + 0.10; y < ladderTop - 0.05; y += 0.25) put(MAT.metal, ladderX, y, ladderZ - 0.008, 0.32, 0.030, 0.035);
  for (const y of [ladderBottom + 0.15, ladderTop - 0.12]) for (const sx of [-1, 1])
    put(MAT.seam, ladderX + sx * 0.16, y, tz - td / 2 - 0.045, 0.050, 0.040, 0.090);

  entrance(row, entryW, entryD, type);

  // The original three high windows, with the original 65 mm frames and 35 mm muntins.
  for (let i = 0; i < 3; i++) window('+x', right, 2.39, cz + (i - 1) * bodyD * 0.30, bodyD * 0.17, 0.65);

  // Drainpipes are fixed to the front corner; their upper elbow meets the roof gutter.
  const pipeX = right - 0.16, pipeZ = front + 0.055;
  cylinder(MAT.seam, pipeX, (wallTop - 0.10) / 2 + 0.10, pipeZ, 0.035, wallTop - 0.10, { seg: 8, res: 20 });
  for (const y of [0.35, 1.65, wallTop - 0.18]) put(MAT.metal, pipeX, y, front + 0.028, 0.105, 0.04, 0.056);
  put(MAT.seam, pipeX, wallTop - 0.02, front + 0.10, 0.07, 0.11, 0.15);

  const streetX = B ? right - 1.45 : left + 1.10;
  bench(streetX, front + 0.30);
  noticeBoard(B ? E.x + entryW / 2 + 0.95 : right - 0.90, E.z - 0.25, type);
  const posterX = streetX, posterZ = front + 0.045;
  put(MAT.accent, posterX, 2.05, posterZ, 0.77, 1.30, 0.09);
  sticker(MAT.atlas, posterX, 2.05, posterZ + 0.050, 0.67, 1.19, '+z', [type === '02' ? 0 : 0.5, 0.25, 0.5, 0.75]);
  planter(E.x + entryW / 2 + 0.40, E.z - 0.27, look);
  planter(B ? right - 0.32 : left + 0.32, E.z - 0.25, look);
  const binX = B ? E.x + entryW / 2 + 0.38 : E.x - entryW / 2 - 0.30;
  soft(MAT.canopy, binX, 0.29, front + 0.37, 0.31, 0.58, 0.29, 0.025);
  put(MAT.seam, binX, 0.59, front + 0.37, 0.34, 0.055, 0.32);
  put(MAT.cream, binX, 0.39, front + 0.521, 0.13, 0.12, 0.012);

  // Back service door, with actual jambs, a leaf, handle, step and attached shallow canopy.
  const rearX = cx - bodyW * 0.28, rearScale = B ? 0.78 : 1;
  const rear = (m, x, y, u, n, w, h, d) => wallPart('-z', m, x, y, back, u, 0, n * rearScale, w, h, d * rearScale);
  for (const sx of [-1, 1]) rear(MAT.cream, rearX, 1.08, sx * 0.49, 0.04, 0.08, 1.95, 0.08);
  rear(MAT.cream, rearX, 2.075, 0, 0.04, 1.06, 0.08, 0.08);
  rear(MAT.door, rearX, 1.08, 0, 0.075, 0.90, 1.88, 0.05);
  rear(MAT.metal, rearX, 1.12, -0.32, 0.127, 0.035, 0.19, 0.055);
  rear(MAT.plinth, rearX, 0.06, 0, 0.0925, 1.16, 0.12, 0.185);
  rear(MAT.canopy, rearX, 2.20, 0, 0.085, 1.22, 0.075, 0.17);
  rear(MAT.light, rearX, 1.92, -0.67, 0.05, 0.12, 0.20, 0.10);

  // Slim wall-mounted condenser, brackets, clean fan grille, and service cable.
  const acX = right - 1.02;
  for (const sx of [-1, 1]) rear(MAT.metal, acX, 1.10, sx * 0.40, 0.07, 0.065, 0.18, 0.14);
  rear(MAT.cream, acX, 1.49, 0, 0.075, 1.10, 0.64, 0.15);
  rear(MAT.dark, acX, 1.49, 0, 0.154, 0.96, 0.48, 0.008);
  cylinder(MAT.metal, acX + 0.20, 1.49, back - 0.164 * rearScale, 0.205, 0.014 * rearScale, { axis: 'z', seg: 12, res: 1 });
  cylinder(MAT.seam, acX + 0.20, 1.49, back - 0.177 * rearScale, 0.16, 0.012 * rearScale, { axis: 'z', seg: 12, res: 1 });
  for (let i = -2; i <= 2; i++) rear(MAT.metal, acX, 1.49 + i * 0.078, 0.30, 0.163, 0.30, 0.025, 0.018);
  rear(MAT.accent, acX - 0.62, 0.92, 0, 0.025, 0.025, 1.03, 0.05);

  return {
    bake: { strength: 0.15 },
    materials: [
      { name: 'Clean clear-coloured hall render', color: rgb(look.wall) },
      { name: 'Warm stone foundations and steps', color: linear(PALETTE.sand) },
      { name: 'Original dark slate roofs', color: linear(mix(PALETTE.charcoal, PALETTE.teal, 0.34)) },
      { name: 'Dark coated seams and brackets', color: linear(PALETTE.charcoal) },
      { name: 'Cream parapets gable ends and frames', color: rgb(mix(PALETTE.cream, PALETTE.butter, 0.17)) },
      { name: 'Original flat aqua glass', color: linear(mix(PALETTE.mint, PALETTE.teal, 0.28)) },
      { name: 'Dark vent interiors and soil', color: linear(mix(PALETTE.charcoal, PALETTE.teal, 0.12)) },
      { name: 'Dark saturated double doors', color: linear(look.door) },
      { name: 'Original full-width sage-green canopy', color: linear(PALETTE.sage.map((v) => v * 0.80)) },
      { name: 'Variant-coloured sign frames and pots', color: rgb(look.accent) },
      { name: 'Restored brick-red stage fly tower', color: linear(PALETTE.clay) },
      { name: 'Warm brass fittings', color: linear(PALETTE.brass) },
      { name: 'Healthy green foliage', color: linear(mix(PALETTE.sage, PALETTE.teal, 0.43).map((v) => v * 0.72)) },
      { name: 'Seasonal planter flowers', color: rgb(look.flower) },
      { name: 'Shared oak bench slats', texture: 2 },
      { name: 'Shared Korean venue signboard atlas', texture: 0 },
      { name: 'Shared event notices and address plates', texture: 1 },
      { name: 'Warm door lantern glass', color: rgb(PALETTE.butter) },
      { name: 'Window notice paper', color: rgb(PALETTE.ivory) },
    ],
    textures: await sharedTextures(),
  };
}
