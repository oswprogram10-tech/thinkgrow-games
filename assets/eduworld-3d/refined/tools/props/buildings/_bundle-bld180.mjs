// Shared corner-shop family for the convenience and fresh-grocery variants.
// A keeps the original low, four-sided roof; B keeps its two floors, parapet,
// rooftop room and supported wrap-front awning.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing, labelTexture, roofTexture } from '../../style.mjs';

const sRGB = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const steelwork = { seg: 8, res: 0.16 };

const SCHEMES = {
  convenience: {
    title: '동네 편의점', sub: '24시 · 간편식 · 생활용품', promo: ['24시', '영업중'],
    wallA: [242, 222, 181], wallB: [227, 236, 205], roof: [100, 119, 125],
    roofEdge: [60, 79, 86], canopyA: [117, 157, 84], canopyB: [196, 95, 65],
    canopyLight: [247, 224, 165], signA: [53, 104, 83], signB: [50, 79, 119],
    doorA: [24, 91, 73], doorB: [43, 58, 111], trim: [250, 241, 212],
  },
  grocery: {
    title: '신선 식료품', sub: '우리 동네 신선가게', promo: ['오늘', '산지직송'],
    wallA: [240, 219, 172], wallB: [241, 211, 167], roof: [92, 118, 111],
    roofEdge: [55, 82, 76], canopyA: [72, 151, 99], canopyB: [43, 137, 146],
    canopyLight: [249, 222, 155], signA: [49, 111, 75], signB: [42, 79, 94],
    doorA: [37, 94, 70], doorB: [113, 48, 66], trim: [252, 239, 205],
  },
};

function boundsOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min, max };
}

function roofFace(material, corners) {
  const [a, b, c] = corners, u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1; n = n.map((q) => q / len);
  const positions = corners.flat(), normals = corners.flatMap(() => n), uvs = [0, 1, 1, 1, 1, 0, 0, 0];
  // Both windings make these roof planes visible from either side of the thin shell.
  const indices = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2];
  allParts().push({ material, positions, normals, uvs, indices, box: boundsOf(corners) });
}

function hipRoof(mat, edge, cx, cz, w, d, eaveY, topY, ridgeW, ridgeD) {
  const ew = w / 2, ed = d / 2, rw = ridgeW / 2, rd = ridgeD / 2;
  const p = (x, y, z) => [cx + x, y, cz + z];
  roofFace(mat, [p(-ew, eaveY, ed), p(ew, eaveY, ed), p(rw, topY, rd), p(-rw, topY, rd)]);
  roofFace(mat, [p(ew, eaveY, -ed), p(-ew, eaveY, -ed), p(-rw, topY, -rd), p(rw, topY, -rd)]);
  roofFace(mat, [p(ew, eaveY, ed), p(ew, eaveY, -ed), p(rw, topY, -rd), p(rw, topY, rd)]);
  roofFace(mat, [p(-ew, eaveY, -ed), p(-ew, eaveY, ed), p(-rw, topY, rd), p(-rw, topY, -rd)]);
  const t = 0.105;
  box(edge, cx, eaveY - t / 2, cz + ed - t / 2, w, t, t);
  box(edge, cx, eaveY - t / 2, cz - ed + t / 2, w, t, t);
  box(edge, cx + ew - t / 2, eaveY - t / 2, cz, t, t, d - 2 * t);
  box(edge, cx - ew + t / 2, eaveY - t / 2, cz, t, t, d - 2 * t);
  // A narrow, level ridge cap joins the four slopes without changing the silhouette.
  box(mat, cx, topY - 0.022, cz, ridgeW, 0.044, ridgeD);
}

function makeTextures(scheme, kind, variant) {
  const bg = scheme[variant ? 'signB' : 'signA'];
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="12" fill="#${bg.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}"/><rect x="7" y="7" width="498" height="114" rx="9" fill="none" stroke="#fff1cf" stroke-width="5"/><circle cx="58" cy="64" r="34" fill="#f4d57c"/><path d="M43 49h30v31H43zM49 42h18v7H49z" fill="#fff9e9"/><text x="304" y="70" font-family="WenQuanYi Zen Hei" font-size="49" font-weight="bold" fill="#fff8e7" text-anchor="middle">${scheme.title}</text><text x="303" y="104" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f5dfac" text-anchor="middle">${scheme.sub}</text></svg>`;
  const promoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" rx="12" fill="#f3d574"/><rect x="5" y="5" width="246" height="118" rx="9" fill="none" stroke="#fff6dc" stroke-width="5"/><text x="128" y="55" font-family="WenQuanYi Zen Hei" font-size="34" fill="#9c4d3e" text-anchor="middle">${scheme.promo[0]}</text><text x="128" y="99" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="#77583c" text-anchor="middle">${scheme.promo[1]}</text></svg>`;
  return Promise.all([
    roofTexture(scheme.roof, { rows: 4, seed: 180, size: 256 }),
    drawing(signSvg, 512, 128),
    drawing(promoSvg, 256, 128),
    labelTexture([{ text: kind === 'grocery' ? '12-5' : '12-3', size: 48, color: '#36575a' }], {
      width: 160, height: 88, paper: '#fff4d6', border: '#c98b55', radius: 12, out: [160, 88],
    }),
  ]);
}

function addFrontWindow(B, m, x, y, z, w, h) {
  const paneZ = z + 0.025, trimZ = z + 0.085, t = 0.075;
  B(m.glass, x, y, paneZ, w - 0.12, h - 0.12, 0.026);
  B(m.trim, x - w / 2 - t / 2, y, trimZ, t, h + 0.12, 0.13);
  B(m.trim, x + w / 2 + t / 2, y, trimZ, t, h + 0.12, 0.13);
  B(m.trim, x, y - h / 2 - t / 2, trimZ, w + 2 * t, t, 0.13);
  B(m.trim, x, y + h / 2 + t / 2, trimZ, w + 2 * t, t, 0.13);
  B(m.trim, x, y, trimZ + 0.035, 0.035, h, 0.04);
  B(m.stone, x, y - h / 2 - 0.10, z + 0.09, w + 0.20, 0.075, 0.20);
  B(m.trim, x, y + h / 2 + 0.13, z + 0.08, w + 0.14, 0.075, 0.16);
}

function addSideWindow(B, m, side, xFace, y, z, w, h) {
  const paneX = side * (xFace + 0.025), trimX = side * (xFace + 0.09), t = 0.07;
  B(m.glass, paneX, y, z, 0.026, h - 0.12, w - 0.12);
  for (const dz of [-1, 1]) B(m.trim, trimX, y, z + dz * (w / 2 + t / 2), 0.13, h + 0.12, t);
  for (const dy of [-1, 1]) B(m.trim, trimX, y + dy * (h / 2 + t / 2), z, 0.13, t, w + 2 * t);
  B(m.trim, trimX + side * 0.035, y, z, 0.04, h, 0.035);
  B(m.stone, side * (xFace + 0.06), y - h / 2 - 0.09, z, 0.14, 0.07, w + 0.18);
}

function addDoor(B, F, m, x, y, plane, facing = '+z', width = 0.88, height = 2.08) {
  const sign = facing === '+z' ? 1 : -1;
  const front = plane + sign * 0.055;
  const bottom = y - height / 2;
  B(m.trim, x - width / 2 - 0.07, y, plane + sign * 0.045, 0.12, height + 0.16, 0.12);
  B(m.trim, x + width / 2 + 0.07, y, plane + sign * 0.045, 0.12, height + 0.16, 0.12);
  B(m.trim, x, y + height / 2 + 0.08, plane + sign * 0.045, width + 0.28, 0.13, 0.12);
  B(m.door, x, y, front, width, height, 0.075);
  B(m.glass, x, y + 0.48, front + sign * 0.043, width * 0.52, 0.46, 0.024);
  B(m.doorTrim, x, y + 0.48, front + sign * 0.062, width * 0.56, 0.035, 0.03);
  B(m.doorTrim, x, y + 0.48, front + sign * 0.062, 0.035, 0.50, 0.03);
  B(m.metal, x + sign * 0.22, y - 0.09, front + sign * 0.055, 0.035, 0.20, 0.035);
  B(m.metal, x, bottom + 0.24, front + sign * 0.055, width * 0.58, 0.045, 0.025);
}

function addFrontSign(B, F, m, row, signTexture, variant) {
  const { x, z } = row.entrance;
  const signW = variant ? 2.55 : 2.05, signH = variant ? 0.52 : 0.47;
  const y = variant ? 3.08 : 2.91;
  const signZ = variant ? z - 0.015 : row.d / 2 - 0.045;
  B(m.signBack, x, y, signZ - 0.036, signW + 0.10, signH + 0.09, 0.10);
  F(signTexture, x, y, signZ + 0.018, signW, signH, '+z');
  if (variant) {
    for (const sx of [-1, 1]) B(m.metal, x + sx * (signW / 2 - 0.12), y, signZ - 0.055, 0.055, 0.16, 0.08);
  }
}

function addShopfront(B, F, C, m, row, scheme, variant, textures) {
  const { x: ex, z: ez } = row.entrance;
  const front = ez - 0.15;
  const canopyY = variant ? 2.53 : 2.48;
  const edgeZ = row.d / 2 - 0.02;
  const backZ = front + 0.08;
  const depth = Math.max(0.22, edgeZ - backZ);
  const centreZ = (edgeZ + backZ) / 2;
  const canopyW = row.w - 0.08;
  B(m.canopy, 0, canopyY, centreZ, canopyW, 0.13, depth);
  B(m.canopyEdge, 0, canopyY - 0.005, edgeZ - 0.035, canopyW, 0.17, 0.075);
  // Alternating cloth panels retain the original broad, full-width canopy.
  for (let i = 0; i < 12; i++) {
    const sw = canopyW / 12;
    B(i % 2 ? m.canopyLight : m.canopy, -canopyW / 2 + sw * (i + 0.5), canopyY + 0.071, centreZ,
      sw + 0.003, 0.009, depth - 0.045);
    B(i % 2 ? m.canopy : m.canopyLight, -canopyW / 2 + sw * (i + 0.5), canopyY - 0.008, edgeZ - 0.016,
      sw + 0.003, 0.14, 0.012);
  }
  if (variant) {
    for (const side of [-1, 1]) {
      const px = side * (row.w / 2 - 0.20), pz = edgeZ - 0.12;
      B(m.post, px, canopyY / 2, pz, 0.13, canopyY, 0.13);
      B(m.trim, px, 0.075, pz, 0.22, 0.15, 0.22);
      // Short side returns touch the canopy and echo the original wrap at its corners.
      B(m.canopy, side * (row.w / 2 - 0.12), canopyY, centreZ - depth * 0.23, 0.16, 0.12, Math.min(0.82, depth * 0.45));
    }
  }

  addFrontSign(B, F, m, row, textures.sign, variant);

  const frontSurface = front;
  addDoor(B, F, m, ex, 1.12, frontSurface, '+z', 0.88, 2.06);
  if (variant) {
    addFrontWindow(B, m, -1.95, 1.42, frontSurface, 1.35, 0.98);
    addFrontWindow(B, m, 1.75, 1.42, frontSurface, 1.45, 0.98);
    for (const wx of [-1.95, 0, 1.95]) addFrontWindow(B, m, wx, 3.90, frontSurface, 1.02, 0.87);
  } else {
    addFrontWindow(B, m, -1.38, 1.43, frontSurface, 1.34, 1.04);
    addFrontWindow(B, m, 1.40, 1.43, frontSurface, 1.38, 1.04);
  }

  // Warm wall lamps, a separate number plaque, and a real sill/step at the door.
  for (const side of [-1, 1]) {
    const lx = ex + side * 0.66;
    B(m.trim, lx, 1.92, frontSurface + 0.12, 0.13, 0.19, 0.09);
    B(m.lamp, lx, 1.92, frontSurface + 0.18, 0.07, 0.12, 0.035);
  }
  const nx = ex + 0.63, ny = 1.63, nz = frontSurface + 0.20;
  B(m.trim, nx, ny, nz - 0.018, 0.39, 0.22, 0.055);
  F(textures.number, nx, ny, nz + 0.013, 0.34, 0.18, '+z');
  B(m.stone, ex, 0.105, ez + 0.065, 1.20, 0.15, 0.16);
  B(m.stone, ex, 0.045, ez + 0.15, 1.40, 0.075, 0.10);

  // An A-frame special board sits just off the doorway, with its print offset from the backing.
  const boardX = Math.min(row.w / 2 - 0.57, ex + 1.25), boardZ = ez + 0.13;
  B(m.wood, boardX, 0.43, boardZ, 0.52, 0.68, 0.10);
  B(m.trim, boardX, 0.47, boardZ + 0.058, 0.44, 0.46, 0.025);
  F(textures.promo, boardX, 0.47, boardZ + 0.076, 0.40, 0.42, '+z');
  for (const side of [-1, 1]) B(m.wood, boardX + side * 0.19, 0.24, boardZ - 0.015, 0.055, 0.46, 0.08);

  // Planters and a small steel cycle stand give the frontage a lived-in street edge.
  for (const side of [-1, 1]) {
    const px = side * (row.w / 2 - 0.37), pz = ez - 0.10;
    C(m.pot, px, 0.15, pz, 0.14, 0.30, steelwork);
    C(m.soil, px, 0.305, pz, 0.11, 0.025, steelwork);
    for (const [dx, dy, dz] of [[-0.05, 0.42, 0], [0.04, 0.48, 0.03], [0.07, 0.37, -0.04]])
      B(m.leaf, px + dx, dy, pz + dz, 0.14, 0.15, 0.13);
  }
  for (const dx of [-0.12, 0, 0.12]) {
    const bikeX = row.w / 2 - 1.05 + dx;
    C(m.metal, bikeX, 0.33, ez + 0.07, 0.018, 0.24, { ...steelwork, axis: 'z' });
    C(m.metal, bikeX, 0.48, ez + 0.07, 0.018, 0.24, { ...steelwork, axis: 'z' });
  }

  if (scheme === SCHEMES.grocery) {
    const crateX = -row.w / 2 + 0.57, crateZ = ez - 0.02;
    for (let i = 0; i < 2; i++) {
      const bx = crateX + i * 0.52;
      B(m.crate, bx, 0.23, crateZ, 0.47, 0.42, 0.38);
      B(m.wood, bx, 0.44, crateZ, 0.51, 0.055, 0.41);
      for (let k = 0; k < 3; k++) {
        const fruitMat = [m.fruitA, m.fruitB, m.fruitC][(i + k) % 3];
        C(fruitMat, bx - 0.14 + k * 0.14, 0.49, crateZ, 0.085, 0.10, steelwork);
      }
      for (const y of [0.12, 0.25, 0.36]) B(m.wood, bx, y, crateZ + 0.202, 0.43, 0.025, 0.018);
    }
  } else {
    // Small delivery baskets are separate from the vending cabinet on the side wall.
    for (let i = 0; i < 3; i++) {
      const bx = -row.w / 2 + 0.48 + i * 0.18;
      B(i % 2 ? m.crate : m.promoPanel, bx, 0.16 + i * 0.09, ez - 0.02, 0.28, 0.15, 0.23);
    }
    addVending(B, F, C, m, row, variant);
  }
}

function addVending(B, F, C, m, row, variant) {
  const wallX = row.w / 2 - 0.19, x = wallX + 0.04, z = -0.98;
  B(m.vend, x, 1.05, z, 0.14, 1.95, 0.72);
  B(m.vendFace, x + 0.075, 1.12, z, 0.018, 1.43, 0.58);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const c = [m.fruitA, m.fruitB, m.fruitC][(i + j) % 3];
    B(c, x + 0.087, 0.60 + j * 0.40, z - 0.20 + i * 0.19, 0.026, 0.20, 0.14);
  }
  B(m.metal, x + 0.08, 0.34, z + 0.24, 0.02, 0.18, 0.08);
}

function addBackDoor(B, F, m, row) {
  const z = -row.d / 2 + 0.20;
  addDoor(B, F, m, row.entrance.x, 1.08, z, '-z', 0.82, 1.98);
  B(m.stone, row.entrance.x, 0.09, z - 0.085, 1.12, 0.14, 0.15);
  // A compact sorting bin rests beside the rear service door, not as a floor base.
  const bx = row.w / 2 - 0.67, bz = -row.d / 2 + 0.09;
  B(m.bin, bx, 0.32, bz, 0.42, 0.64, 0.16);
  B(m.binLid, bx, 0.66, bz, 0.46, 0.08, 0.17);
  B(m.binSlot, bx, 0.48, bz - 0.078, 0.22, 0.16, 0.015);
  B(m.trim, bx, 0.25, bz - 0.078, 0.17, 0.08, 0.015);
}

function addUtilities(B, C, m, row, variant) {
  const side = 1, wallX = row.w / 2 - 0.19;
  // Corner downpipe and collars sit on the exterior face without exceeding the footprint.
  const pipeX = wallX + 0.035, pipeZ = -row.d / 2 + 0.55;
  C(m.metal, pipeX, variant ? 2.36 : 1.33, pipeZ, 0.027, variant ? 4.56 : 2.48, steelwork);
  for (const y of (variant ? [0.52, 1.8, 3.1, 4.25] : [0.48, 1.30, 2.18]))
    B(m.trim, pipeX, y, pipeZ, 0.08, 0.035, 0.06);
  // Wall-mounted AC condenser with a visible fan and narrow grille slots.
  const acX = wallX + 0.07, acZ = -row.d / 2 + 1.12, acY = variant ? 1.62 : 1.68;
  B(m.metal, acX, acY, acZ, 0.14, 0.48, 0.78);
  C(m.dark, wallX + 0.15, acY, acZ, 0.14, 0.02, { ...steelwork, axis: 'x', seg: 10 });
  for (const dz of [-0.28, -0.14, 0, 0.14, 0.28]) B(m.metal, wallX + 0.16, acY, acZ + dz, 0.02, 0.32, 0.022);
  B(m.metal, wallX + 0.07, acY - 0.27, acZ, 0.18, 0.045, 0.85);
}

function buildA(B, C, m, row, scheme) {
  const wallW = row.w - 0.38, back = -row.d / 2 + 0.17, front = row.entrance.z - 0.15;
  const wallD = front - back;
  B(m.foundation, 0, 0.13, (back + front) / 2, wallW + 0.10, 0.26, wallD + 0.10);
  B(m.wallA, 0, 1.37, (back + front) / 2, wallW, 2.48, wallD);
  B(m.baseCourse, 0, 0.34, (back + front) / 2, wallW + 0.04, 0.18, wallD + 0.04);
  // Eaves define the original one-storey mass; the low hip roof remains four-sided.
  hipRoof(m.roof, m.roofEdge, 0, 0, row.w, row.d, 2.68, row.h, row.w * 0.70, row.d * 0.63);
  // Two low, wide roof vents, set into the rear slope below the original roof line.
  for (const x of [-0.42, 0.42]) {
    B(m.vent, x, 3.086, -row.d * 0.41, 0.44, 0.18, 0.34);
    B(m.ventDark, x, 3.191, -row.d * 0.41, 0.30, 0.03, 0.13);
  }
  addShopfront(B, (mi, x, y, z, w, h, f) => decal(mi, x, y, z, w, h, f), C, m, row, scheme, false, m.textures);
  for (const side of [-1, 1]) {
    const fx = wallW / 2 + 0.01;
    addSideWindow(B, m, side, fx, 1.40, -0.48, 0.90, 0.98);
    addSideWindow(B, m, side, fx, 1.42, 0.92, 0.90, 0.98);
  }
  addBackDoor(B, (mi, x, y, z, w, h, f) => decal(mi, x, y, z, w, h, f), m, row);
  addUtilities(B, C, m, row, false);
}

function buildB(B, C, m, row, scheme) {
  const wallW = row.w - 0.38, back = -row.d / 2 + 0.17, front = row.entrance.z - 0.15;
  const wallD = front - back;
  B(m.foundation, 0, 0.13, (back + front) / 2, wallW + 0.10, 0.26, wallD + 0.10);
  B(m.wallB, 0, 2.40, (back + front) / 2, wallW, 4.50, wallD);
  B(m.baseCourse, 0, 0.34, (back + front) / 2, wallW + 0.04, 0.18, wallD + 0.04);
  // Flat roof deck and the high, thin parapet retain the expanded block silhouette.
  B(m.roofDeck, 0, 4.68, 0, row.w - 0.25, 0.10, row.d - 0.25);
  const ph = 0.30, py = 4.80, t = 0.13;
  for (const side of [-1, 1]) {
    B(m.parapet, 0, py, side * (row.d / 2 - t / 2), row.w, ph, t);
    B(m.parapet, side * (row.w / 2 - t / 2), py, 0, t, ph, row.d - 2 * t);
    B(m.trim, 0, 4.96, side * (row.d / 2 - t / 2), row.w, 0.035, t);
    B(m.trim, side * (row.w / 2 - t / 2), 4.96, 0, t, 0.035, row.d - 2 * t);
  }
  // Raised service room, with its own compact four-sided roof and no extra tower height.
  const shedZ = -0.08, shedW = 2.48, shedD = 1.70;
  B(m.wallA, 0, 4.99, shedZ, shedW, 0.48, shedD);
  B(m.trim, 0, 4.77, shedZ, shedW + 0.10, 0.08, shedD + 0.10);
  hipRoof(m.roof, m.roofEdge, 0, shedZ, shedW + 0.12, shedD + 0.12, 5.22, row.h, 1.72, 1.08);
  // A small clean glazed louvre on the service room's front face.
  B(m.glass, 0, 5.02, shedZ + shedD / 2 + 0.02, 0.48, 0.20, 0.025);
  for (const x of [-0.28, 0.28]) B(m.trim, x, 5.02, shedZ + shedD / 2 + 0.06, 0.035, 0.26, 0.055);
  B(m.trim, 0, 5.02, shedZ + shedD / 2 + 0.06, 0.56, 0.035, 0.055);
  // Two low rooftop ventilation boxes stay below the raised room's eaves.
  for (const x of [-1.66, 1.66]) {
    for (const dz of [-0.14, 0.14]) B(m.metal, x, 4.84, -1.38 + dz, 0.42, 0.22, 0.045);
    B(m.vent, x, 5.07, -1.38, 0.54, 0.24, 0.44);
    B(m.ventDark, x, 5.205, -1.38, 0.34, 0.03, 0.22);
  }
  addShopfront(B, (mi, x, y, z, w, h, f) => decal(mi, x, y, z, w, h, f), C, m, row, scheme, true, m.textures);
  const faceX = wallW / 2 + 0.01;
  for (const side of [-1, 1]) {
    addSideWindow(B, m, side, faceX, 1.40, -0.62, 0.92, 0.96);
    addSideWindow(B, m, side, faceX, 1.42, 0.78, 0.92, 0.96);
    addSideWindow(B, m, side, faceX, 3.77, -0.42, 0.88, 0.78);
  }
  addBackDoor(B, (mi, x, y, z, w, h, f) => decal(mi, x, y, z, w, h, f), m, row);
  addUtilities(B, C, m, row, true);
}

export async function makeShop(row, kind) {
  const scheme = SCHEMES[kind];
  const variant = /-b-v1$/.test(row.short);
  if (!row.entrance || Math.abs(row.entrance.nx) > 1e-5 || Math.abs(row.entrance.nz - 1) > 1e-5)
    throw new Error(`Unexpected shop entrance: ${JSON.stringify(row.entrance)}`);
  const textures = await makeTextures(scheme, kind, variant);
  const materials = [], m = {};
  const solid = (key, name, color) => { m[key] = materials.push({ name, color: sRGB(color) }) - 1; };
  const textured = (key, name, texture) => { m[key] = materials.push({ name, texture }) - 1; };
  const B = (material, x, y, z, w, h, d) => box(material, x, y, z, w, h, d);
  const C = (material, x, y, z, radius, length, options = {}) => cylinder(material, x, y, z, radius, length, { seg: 8, res: 0.16, ...options });
  const F = (material, x, y, z, w, h, facing = '+z') => decal(material, x, y, z, w, h, facing);

  // Plaster stays a broad, even colour; only the slate roofing carries a texture.
  solid('wallA', variant ? 'Clear pastel upper-shop render' : 'Warm cream shop render', variant ? scheme.wallB : scheme.wallA);
  solid('wallB', 'Expanded-shop upper render', variant ? scheme.wallB : scheme.wallA);
  solid('foundation', 'Sandstone foundation', [206, 181, 132]);
  solid('baseCourse', 'Warm ivory lower course', scheme.trim);
  textured('roof', 'Blue-slate roofing', 0);
  solid('roofEdge', 'Dark slate roof edge', scheme.roofEdge);
  solid('roofDeck', 'Matte rooftop deck', [99, 121, 118]);
  solid('parapet', 'Cream parapet walls', scheme.trim);
  solid('trim', 'Ivory window and door trim', scheme.trim);
  solid('stone', 'Cut-stone sills and entrance steps', [222, 204, 170]);
  solid('glass', 'Clean flat aqua shop glass', [103, 177, 168]);
  solid('door', 'Saturated shop door', variant ? scheme.doorB : scheme.doorA);
  solid('doorTrim', 'Contrasting door glass bars', variant ? [239, 204, 135] : [224, 186, 108]);
  solid('metal', 'Matte steel and door hardware', [120, 135, 139]);
  solid('dark', 'Vent and AC fan recess', [48, 57, 60]);
  solid('lamp', 'Warm entrance lights', [255, 221, 128]);
  solid('canopy', 'Original-colour striped canopy', variant ? scheme.canopyB : scheme.canopyA);
  solid('canopyLight', 'Canopy cream stripes', scheme.canopyLight);
  solid('canopyEdge', 'Canopy edge and fascia', variant ? scheme.canopyB : scheme.canopyA);
  solid('post', 'Square canopy supports', [151, 106, 77]);
  solid('signBack', 'Painted signboard frame', variant ? scheme.signB : scheme.signA);
  textured('sign', 'Korean shop name sign', 1);
  textured('promo', 'Korean shop-hours and offer panel', 2);
  textured('number', 'Neighbourhood number plate', 3);
  solid('wood', 'Timber stall and display edges', [185, 136, 83]);
  solid('crate', 'Golden produce baskets', [203, 151, 87]);
  solid('fruitA', 'Bright red apples and packaged goods', [215, 93, 72]);
  solid('fruitB', 'Leaf-green produce', [118, 166, 79]);
  solid('fruitC', 'Golden citrus and snacks', [245, 190, 67]);
  solid('promoPanel', 'Convenience-store basket colour', [79, 141, 155]);
  solid('vend', 'Vending machine body', [48, 95, 106]);
  solid('vendFace', 'Vending display background', [193, 224, 213]);
  solid('bin', 'Street and service sorting bins', [72, 125, 101]);
  solid('binLid', 'Bin lid and raised rim', [53, 93, 77]);
  solid('binSlot', 'Dark sorting slot', [43, 58, 51]);
  solid('pot', 'Terracotta flower pots', [185, 105, 78]);
  solid('soil', 'Potting soil', [92, 68, 48]);
  solid('leaf', 'Leafy street plants', [89, 147, 75]);
  m.textures = { sign: m.sign, promo: m.promo, number: m.number };

  if (variant) buildB(B, C, m, row, scheme);
  else buildA(B, C, m, row, scheme);
  return { materials, textures, bake: { strength: 0.15 } };
}
