// T14 cold stores and neighbourhood distribution depots. The dimensions below retain
// the originals' three loading docks, low x-ridge gables (A), elliptical z-ridge
// barrel roofs (B), roof vents, and the cold stores' side-mounted condenser bank.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const rgb = (c, k = 1, alpha = 1) => [...c.map(v => v / 255 * k), alpha];
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };

// Identical embedded texture bytes are used by every member of this bundle.
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="160">
      <rect width="512" height="160" fill="#f2ead6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#344858">
        <text x="256" y="53" font-size="54">냉동물류창고</text>
        <text x="256" y="73" font-size="14">신선한 온도 그대로 · COLD CHAIN</text>
        <text x="263" y="133" font-size="48">소형 도시물류거점</text>
        <text x="263" y="153" font-size="14">우리 동네 빠른 배송 · LOCAL DELIVERY</text>
      </g>
      <g fill="none" stroke="#78999b" stroke-width="3">
        <path d="M39 13V51M22 22L56 42M22 42L56 22M34 17L39 22L44 17M34 47L39 42L44 47"/>
        <path d="M14 106L29 98L44 106V129L29 137L14 129ZM14 106L29 114L44 106M29 114V137"/>
      </g></svg>`, 512, 160),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${[
        ['01', '입고'], ['02', '분류'], ['03', '출고'], ['❄', '−18°C'],
        ['택배', '배송'], ['14-10', '물류로'], ['14-11', '물류로'], ['직원', '출입'],
        ['안전', '제일'], ['사무실', 'OFFICE'], ['분리', '수거'], ['택배', '접수'],
        ['24H', '냉동'], ['24H', '배송'], ['소화기', 'FIRE'], ['충전', '전기 배송'],
      ].map(([a, b], i) => {
        const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
        return `<rect x="${x + 3}" y="${y + 3}" width="58" height="58" rx="5" fill="#f2ead6" stroke="#78999b" stroke-width="2"/>
          <text x="${x + 32}" y="${y + 31}" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${a.length > 3 ? 17 : 23}" text-anchor="middle" fill="#344858">${a}</text>
          <text x="${x + 32}" y="${y + 49}" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="#526f70">${b}</text>`;
      }).join('')}</svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 160 }),
  ]);
  return sharedTextures;
}

function mesh(material, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const [a, b, c] = face, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...cross) || 1, normal = cross.map(n => n / length), offset = positions.length / 3;
    face.forEach((p, i) => { positions.push(...p); normals.push(...normal); uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); });
    indices.push(offset, offset + 1, offset + 2);
    if (face.length === 4) indices.push(offset, offset + 2, offset + 3);
  }
  const bounds = [0, 1, 2].map(k => positions.filter((_, i) => i % 3 === k));
  const part = { material, positions, normals, uvs, indices,
    box: { min: bounds.map(a => Math.min(...a)), max: bounds.map(a => Math.max(...a)) } };
  allParts().push(part);
  return part;
}

function cell(mat, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const part = decal(mat, x, y, z, w, h, facing);
  const col = index % cols, row = Math.floor(index / cols);
  part.uvs = [col / cols, (row + 1) / rows, (col + 1) / cols, (row + 1) / rows,
    (col + 1) / cols, row / rows, col / cols, row / rows];
  return part;
}

function gableRoof(m, g) {
  const { cx, cz, roofW: w, roofD: d } = g, xl = cx - w / 2, xr = cx + w / 2;
  const zb = cz - d / 2, zf = cz + d / 2, eave = 3.63, ridge = 4.13;
  mesh(m.roof, [
    [[xl, eave, zf], [xr, eave, zf], [xr, ridge, cz], [xl, ridge, cz]],
    [[xl, ridge, cz], [xr, ridge, cz], [xr, eave, zb], [xl, eave, zb]],
    [[xl, 3.53, zb], [xr, 3.53, zb], [xr, 3.53, zf], [xl, 3.53, zf]],
    [[xl, 3.53, zf], [xr, 3.53, zf], [xr, eave, zf], [xl, eave, zf]],
    [[xr, 3.53, zb], [xl, 3.53, zb], [xl, eave, zb], [xr, eave, zb]],
    [[xl, 3.53, zb], [xl, 3.53, zf], [xl, eave, zf], [xl, ridge, cz]],
    [[xl, 3.53, zb], [xl, ridge, cz], [xl, eave, zb]],
    [[xr, 3.53, zf], [xr, 3.53, zb], [xr, eave, zb], [xr, ridge, cz]],
    [[xr, 3.53, zf], [xr, ridge, cz], [xr, eave, zf]],
  ]);
  const angle = Math.atan2(ridge - eave, d / 2) * 180 / Math.PI;
  for (let i = 1; i < 11; i++) {
    const x = xl + w * i / 11;
    for (const side of [-1, 1]) {
      const p = box(m.seam, x, (eave + ridge) / 2 + 0.012, cz + side * d / 4,
        0.019, 0.023, Math.hypot(d / 2, ridge - eave));
      transform(p, { rotX: side * angle, about: [x, (eave + ridge) / 2 + 0.012, cz + side * d / 4] });
    }
  }
  box(m.seam, cx, 4.155, cz, w, 0.06, 0.10);
  for (const z of [zb, zf]) box(m.roof, cx, 3.58, z, w, 0.12, 0.09);
}

function barrelRoof(m, g) {
  const { cx, cz, roofW: w, roofD: d, H } = g, zb = cz - d / 2, zf = cz + d / 2;
  const eave = H - 1.1 - 0.012, count = 24;
  const at = (i, z, lower = 0) => {
    const a = Math.PI * i / count;
    return [cx + w / 2 * Math.cos(a), eave + 1.1 * Math.sin(a) - lower, z];
  };
  const roof = [], ends = [];
  for (let i = 0; i < count; i++) {
    roof.push([at(i, zb), at(i + 1, zb), at(i + 1, zf), at(i, zf)]);
    roof.push([at(i, zf, 0.075), at(i + 1, zf, 0.075), at(i + 1, zb, 0.075), at(i, zb, 0.075)]);
    roof.push([at(i, zf), at(i + 1, zf), at(i + 1, zf, 0.075), at(i, zf, 0.075)]);
    roof.push([at(i + 1, zb), at(i, zb), at(i, zb, 0.075), at(i + 1, zb, 0.075)]);
    for (const [z, reverse] of [[zb, true], [zf, false]]) {
      const a = at(i, z, 0.075), b = at(i + 1, z, 0.075);
      const face = [[a[0], 4.14, z], [b[0], 4.14, z], b, a];
      ends.push(reverse ? face : face.reverse());
    }
  }
  mesh(m.roof, roof);
  mesh(m.wall, ends);
  // Fine transverse standing seams, including the original front and rear edges.
  for (let s = 0; s <= 4; s++) {
    const z = zb + 0.014 + (d - 0.028) * s / 4, faces = [];
    for (let i = 0; i < count; i++) {
      const a = at(i, z - 0.012), b = at(i + 1, z - 0.012), c = at(i + 1, z + 0.012), e = at(i, z + 0.012);
      for (const p of [a, b, c, e]) p[1] += 0.012;
      faces.push([a, b, c, e]);
    }
    mesh(m.seam, faces);
  }
  for (const side of [-1, 1]) box(m.roof, cx + side * (w / 2 - 0.012), eave - 0.025, cz, 0.024, 0.075, d);
}

function roofVents(m, g) {
  const z = g.cz - g.bodyD * 0.15;
  for (const side of [-1, 1]) {
    const x = g.cx + side * g.bodyW * 0.38;
    const heightAt = (xx, zz = z) => {
      if (!g.B) return 4.13 - Math.abs(zz - g.cz) / (g.roofD / 2) * 0.5;
      const t = Math.acos(Math.max(-1, Math.min(1, (xx - g.cx) / (g.roofW / 2)))) * 24 / Math.PI;
      const i = Math.min(23, Math.floor(t)), f = t - i;
      return g.H - 1.1 - 0.012 + 1.1 * (Math.sin(i * Math.PI / 24) * (1 - f) + Math.sin((i + 1) * Math.PI / 24) * f);
    };
    const top = g.B ? g.H - 0.05 : g.H;
    const bottom = Math.max(...[-0.45, 0.45].flatMap(dx => [-0.2925, 0.2925].map(dz => heightAt(x + dx, z + dz)))) + 0.015;
    const curb = [], steps = g.B ? 4 : 1, xl = x - 0.42, xr = x + 0.42, zb = z - 0.26, zf = z + 0.26;
    curb.push([[xl, bottom, zb], [xl, bottom, zf], [xr, bottom, zf], [xr, bottom, zb]]);
    for (let i = 0; i < steps; i++) {
      const a = xl + (xr - xl) * i / steps, b = xl + (xr - xl) * (i + 1) / steps;
      curb.push([[a, heightAt(a, zf) - 0.004, zf], [b, heightAt(b, zf) - 0.004, zf], [b, bottom, zf], [a, bottom, zf]]);
      curb.push([[b, heightAt(b, zb) - 0.004, zb], [a, heightAt(a, zb) - 0.004, zb], [a, bottom, zb], [b, bottom, zb]]);
    }
    curb.push([[xl, heightAt(xl, zb) - 0.004, zb], [xl, heightAt(xl, zf) - 0.004, zf], [xl, bottom, zf], [xl, bottom, zb]]);
    curb.push([[xr, heightAt(xr, zf) - 0.004, zf], [xr, heightAt(xr, zb) - 0.004, zb], [xr, bottom, zb], [xr, bottom, zf]]);
    mesh(m.steel, curb);
    roundedBox(m.trim, x, (bottom + top - 0.035) / 2, z, 0.90, top - bottom - 0.035, 0.585, 0.018, soft);
    box(m.trim, x, top - 0.0175, z, 0.90, 0.035, 0.585);
    const face = z + 0.295;
    for (let i = 0; i < 3; i++) box(m.dark, x, bottom + 0.045 + i * (top - bottom - 0.10) / 3, face, 0.72, 0.025, 0.024);
  }
}

function window(m, g, z, index) {
  const x = g.right, y = g.windowY, w = 1.22, h = 0.86;
  box(m.interior, x - 0.285, y, z, 0.035, h, w);
  for (const dz of [-1, 1]) box(m.trim, x - 0.12, y, z + dz * w / 2, 0.29, h + 0.08, 0.045);
  for (const dy of [-1, 1]) box(m.trim, x - 0.11, y + dy * h / 2, z, 0.31, 0.045, w + 0.09);
  box(m.wood, x - 0.14, y - 0.12, z, 0.23, 0.035, w - 0.08);
  for (let i = 0; i < 3; i++) {
    const zz = z - 0.37 + i * 0.36, height = 0.19 + (i % 2) * 0.08;
    box(i === 1 ? m.accent : m.parcel, x - 0.13, y - 0.10 + height / 2, zz, 0.16, height, 0.25);
    box(m.tape, x - 0.043, y - 0.10 + height / 2, zz, 0.010, height, 0.037);
  }
  decal(m.glass, x + 0.012, y, z, w - 0.045, h - 0.045, '+x');
  box(m.trim, x + 0.028, y, z, 0.04, h - 0.025, 0.035);
  box(m.base, x + 0.020, y - h / 2 - 0.055, z, 0.10, 0.07, w + 0.15);
  if (index === 1) cell(m.labels, x + 0.006, y + 0.59, z, 0.36, 0.24, '+x', 9);
}

function shell(m, g) {
  box(m.base, g.cx, 0.09, g.cz, g.foundationW, 0.18, g.foundationD);
  const wallH = g.wallTop - 0.18, y = 0.18 + wallH / 2;
  box(m.wall, g.cx, y, g.back + 0.06, g.bodyW, wallH, 0.12);
  box(m.wall, g.cx, y, g.front - 0.06, g.bodyW, wallH, 0.12);
  box(m.wall, g.left + 0.06, y, g.cz, 0.12, wallH, g.bodyD - 0.24);
  const low = g.windowY - 0.43, high = g.windowY + 0.43;
  box(m.wall, g.right - 0.06, (0.18 + low) / 2, g.cz, 0.12, low - 0.18, g.bodyD - 0.24);
  box(m.wall, g.right - 0.06, (high + g.wallTop) / 2, g.cz, 0.12, g.wallTop - high, g.bodyD - 0.24);
  const zs = [g.cz + 0.25, g.front - 1.03].sort((a, b) => a - b);
  let start = g.back + 0.12;
  for (const z of zs) {
    const end = z - 0.61;
    if (end > start) box(m.wall, g.right - 0.06, g.windowY, (start + end) / 2, 0.12, 0.86, end - start);
    start = z + 0.61;
  }
  const end = g.front - 0.12;
  if (end > start) box(m.wall, g.right - 0.06, g.windowY, (start + end) / 2, 0.12, 0.86, end - start);
  zs.forEach((z, i) => window(m, g, z, i));
  for (const side of [-1, 1]) {
    const x = side < 0 ? g.left + 0.015 : g.right - 0.015;
    box(m.accent, x, 0.42, g.cz, 0.05, 0.16, g.bodyD + 0.012);
    for (const z of [g.back + 0.025, g.front - 0.025]) box(m.trim, x, y, z, 0.06, wallH, 0.075);
  }
  box(m.accent, g.cx, 0.42, g.front + 0.012, g.bodyW, 0.16, 0.04);
  box(m.accent, g.cx, 0.42, g.back - 0.012, g.bodyW, 0.16, 0.04);
  if (g.cold) for (let i = 1; i <= 9; i++) {
    const x = g.left + g.bodyW * i / 10;
    box(m.seal, x, 1.775, g.back - 0.039, 0.04, 3.15, 0.045);
  }
  // Sparse regular joints give the side insulation panels a manufactured finish.
  for (let i = 1; i <= 7; i++) {
    const z = g.back + g.bodyD * i / 8;
    box(m.seal, g.left - 0.014, y, z, 0.022, wallH - 0.08, 0.027);
  }
}

function frontDoor(m, g, entrance) {
  const x = entrance.x, z = entrance.z, wall = g.front;
  const depth = z - wall;
  // The original personnel door is retained at the catalog entrance; its shallow
  // reveal physically joins the main wall, including the recess behind the leaf.
  for (const dx of [-0.365, 0.365]) box(m.trim, x + dx, 1.04, wall + depth / 2, 0.08, 1.72, depth + 0.055);
  box(m.trim, x, 1.86, wall + depth / 2, 0.81, 0.08, depth + 0.055);
  box(m.door, x, 0.98, z - 0.035, 0.65, 1.60, 0.07);
  for (const dx of [-0.195, 0, 0.195]) box(m.brass, x + dx, 0.73, z + 0.013, 0.018, 0.90, 0.012);
  box(m.dark, x, 1.405, z + 0.012, 0.44, 0.47, 0.018);
  box(m.parcel, x - 0.08, 1.30, z + 0.025, 0.16, 0.11, 0.015);
  decal(m.glass, x, 1.405, z + 0.041, 0.41, 0.44, '+z');
  for (const dx of [-0.22, 0.22]) box(m.trim, x + dx, 1.405, z + 0.048, 0.027, 0.49, 0.02);
  for (const yy of [1.16, 1.65]) box(m.trim, x, yy, z + 0.048, 0.46, 0.027, 0.02);
  for (const yy of [0.82, 1.09]) box(m.steel, x + 0.235, yy, z + 0.035, 0.018, 0.018, 0.07);
  box(m.steel, x + 0.235, 0.955, z + 0.070, 0.022, 0.29, 0.025);
  box(m.base, x, 0.07, wall + 0.18, 0.90, 0.14, 0.40);
  box(m.base, x, 0.035, z + 0.14, 0.90, 0.07, 0.25);
  const canopyZ = (wall + z + 0.23) / 2, canopyD = z + 0.23 - wall;
  box(m.accent, x, 2.015, canopyZ, 1.01, 0.085, canopyD);
  for (let i = 0; i < 5; i++) box(m.trim, x - 0.405 + i * 0.202, 2.060, canopyZ, 0.085, 0.009, canopyD - 0.01);
  for (const dx of [-0.39, 0.39]) box(m.steel, x + dx, 1.925, wall + 0.12, 0.035, 0.14, 0.25);
  box(m.dark, x + 0.48, 1.97, wall + 0.045, 0.14, 0.28, 0.085);
  roundedBox(m.light, x + 0.48, 1.97, wall + 0.097, 0.10, 0.17, 0.065, 0.018, soft);
  box(m.accent, x + 0.52, 1.57, wall + 0.023, 0.31, 0.31, 0.046);
  cell(m.labels, x + 0.52, 1.57, wall + 0.051, 0.27, 0.27, '+z', g.cold ? 5 : 6);
  box(m.trim, x, 0.51, z + 0.012, 0.32, 0.29, 0.024);
  cell(m.labels, x, 0.51, z + 0.030, 0.30, 0.27, '+z', 7);
}

function loadingBays(m, g) {
  const spacing = g.bodyW * 0.32, z = g.front;
  for (let i = 0; i < 3; i++) {
    const x = g.cx + (i - 1) * spacing;
    box(m.dark, x, 1.45, z + 0.055, 1.52, 1.92, 0.10);
    box(m.shutter, x, 1.45, z + 0.111, 1.40, 1.80, 0.075);
    for (const dx of [-0.745, 0.745]) box(m.trim, x + dx, 1.47, z + 0.12, 0.065, 1.92, 0.11);
    for (let k = 0; k < 5; k++) box(m.trim, x, 0.7175 + k * 0.3625, z + 0.164, 1.30, 0.035, 0.025);
    roundedBox(m.accent, x, 2.445, z + 0.11, 1.60, 0.16, 0.25, 0.02, soft);
    box(m.steel, x, 2.54, z + 0.14, 1.66, 0.045, 0.31);
    box(m.accent, x, 2.74, z + 0.045, 0.44, 0.31, 0.08);
    cell(m.labels, x, 2.74, z + 0.091, 0.39, 0.27, '+z', i);
    // Preserve the original 1.65 x .90 raised platform, adding real supports.
    box(m.base, x, 0.54, z + 0.50, 1.65, 0.18, 0.896);
    for (const dx of [-0.56, 0.56]) box(m.base, x + dx, 0.225, z + 0.35, 0.21, 0.45, 0.54);
    box(m.accent, x, 0.575, z + 0.944, 1.65, 0.09, 0.012);
    for (let k = 0; k < 6; k++) {
      const xx = x - 0.63 + k * 0.252;
      const stripe = decal(k % 2 ? m.tape : m.dark, xx, 0.634, z + 0.82, 0.11, 0.16, 'up');
      transform(stripe, { rotY: -25, about: [xx, 0.634, z + 0.82] });
    }
    for (const dx of [-0.64, 0.64]) roundedBox(m.dark, x + dx, 0.35, z + 0.9125, 0.16, 0.20, 0.075, 0.018, soft);
    if (i === 1) {
      box(m.trim, x, 1.31, z + 0.179, 0.82, 1.44, 0.045);
      box(m.door, x, 1.30, z + 0.209, 0.72, 1.34, 0.036);
      for (const dx of [-0.216, 0, 0.216]) box(m.brass, x + dx, 1.30, z + 0.234, 0.018, 1.16, 0.012);
      box(m.steel, x + 0.25, 1.31, z + 0.256, 0.025, 0.23, 0.04);
      box(m.trim, x, 1.70, z + 0.240, 0.30, 0.26, 0.028);
      cell(m.labels, x, 1.70, z + 0.260, 0.28, 0.24, '+z', 8);
    }
  }
  const signY = g.B ? 3.70 : 3.13, signW = g.cold ? 4.95 : 5.30;
  roundedBox(m.accent, g.cx + 0.15, signY, z + 0.055, signW + 0.15, 0.72, 0.12, 0.027, soft);
  cell(m.names, g.cx + 0.15, signY, z + 0.122, signW, 0.62, '+z', g.cold ? 0 : 1, 1, 2);
  for (const dx of [-signW * 0.36, signW * 0.36]) {
    box(m.steel, g.cx + 0.15 + dx, signY + 0.40, z + 0.095, 0.035, 0.16, 0.19);
    box(m.dark, g.cx + 0.15 + dx, signY + 0.36, z + 0.19, 0.22, 0.06, 0.15);
    box(m.light, g.cx + 0.15 + dx, signY + 0.325, z + 0.19, 0.17, 0.012, 0.11);
  }
}

function condenser(m, g) {
  if (!g.cold) return;
  const x = g.right + 0.30, z = g.cz - g.bodyD * 0.20, d = g.bodyD * 0.45;
  roundedBox(m.trim, x, 0.83, z, 0.70, 1.34, d, 0.035, soft);
  for (const dz of [-d * 0.35, d * 0.35]) box(m.steel, x, 0.09, z + dz, 0.50, 0.18, 0.16);
  const face = g.right + 0.70;
  for (let i = 0; i < 3; i++) {
    const zz = z + (i - 1) * d / 3;
    box(m.trim, g.right + 0.66, 0.85, zz, 0.04, 0.50, 0.52);
    cylinder(m.dark, face, 0.85, zz, 0.23, 0.06, { ...tube, axis: 'x', seg: 12 });
    cylinder(m.steel, face + 0.045, 0.85, zz, 0.16, 0.04, { ...tube, axis: 'x', seg: 12 });
    cylinder(m.dark, face + 0.071, 0.85, zz, 0.044, 0.014, { ...tube, axis: 'x' });
    for (const angle of [0, 60, 120]) {
      const p = box(m.dark, face + 0.074, 0.85, zz, 0.012, 0.37, 0.016);
      transform(p, { rotX: angle, about: [face + 0.074, 0.85, zz] });
    }
  }
  for (let i = 0; i < 4; i++) box(m.seal, face - 0.035, 0.28 + i * 0.07, z, 0.026, 0.024, d - 0.20);
  box(m.steel, g.right + 0.04, 1.00, z + d / 2 + 0.10, 0.075, 1.20, 0.07);
  box(m.steel, g.right + 0.21, 0.45, z + d / 2 + 0.10, 0.38, 0.07, 0.07);
  cell(m.labels, g.right + 0.656, 1.30, z, 0.44, 0.26, '+x', 3);
}

function rearDoor(m, g) {
  const x = g.cx + g.bodyW * 0.21, z = g.back;
  box(m.trim, x, 1.13, z - 0.027, 0.96, 1.90, 0.07);
  box(m.door, x, 1.10, z - 0.071, 0.81, 1.76, 0.045);
  box(m.steel, x - 0.27, 1.08, z - 0.112, 0.025, 0.26, 0.05);
  box(m.base, x, 0.08, z - 0.045, 1.02, 0.16, 0.18);
  box(m.accent, x, 2.15, z - 0.045, 1.10, 0.08, 0.21);
  cell(m.labels, x, 1.56, z - 0.099, 0.32, 0.29, '-z', 7);
  box(m.dark, x + 0.63, 1.94, z - 0.038, 0.13, 0.22, 0.08);
  box(m.light, x + 0.63, 1.94, z - 0.085, 0.085, 0.15, 0.035);
  const vx = g.cx - g.bodyW * 0.15;
  box(m.trim, vx, 2.63, z - 0.018, 0.90, 0.63, 0.07);
  box(m.dark, vx, 2.63, z - 0.063, 0.79, 0.51, 0.035);
  for (let i = 0; i < 6; i++) box(m.steel, vx, 2.42 + i * 0.085, z - 0.088, 0.76, 0.032, 0.035);
}

function drainpipes(m, g) {
  const top = g.B ? 4.20 : 3.58;
  for (const side of [-1, 1]) for (const front of [false, true]) {
    // Cold stores have a narrow gap beside the condenser; all pipes remain inside
    // the catalog envelope and are held to the wall by two visible collars.
    const x = side < 0 ? g.left + 0.13 : g.right - 0.13;
    const z = front ? g.front + 0.085 : g.back - 0.083;
    cylinder(m.steel, x, (top + 0.14) / 2, z, 0.035, top - 0.14, tube);
    for (const y of [0.63, top - 0.50]) box(m.accent, x, y, z, 0.105, 0.04, 0.095);
    box(m.steel, x, 0.14, z + (front ? 0.034 : -0.022), 0.072, 0.075, front ? 0.12 : 0.085);
  }
  if (g.B) for (const side of [-1, 1]) box(m.roof, g.cx + side * (g.roofW / 2 - 0.034), 4.20, g.cz, 0.068, 0.10, g.roofD);
}

function plant(m, x, z, base = 0) {
  cylinder(m.clay, x, base + 0.15, z, 0.17, 0.30, tube);
  cylinder(m.clay, x, base + 0.285, z, 0.188, 0.055, tube);
  cylinder(m.dark, x, base + 0.315, z, 0.151, 0.016, tube);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const p = box(i % 2 ? m.leaf : m.leafLight, x + Math.sin(a) * 0.065, base + 0.47 + (i % 2) * 0.04,
      z + Math.cos(a) * 0.065, 0.14, 0.32, 0.09);
    transform(p, { rotZ: Math.sin(a) * 24, rotY: i * 72, about: [x, base + 0.34, z] });
  }
}

function bench(m, x, z, rotation = 0) {
  const first = allParts().length;
  for (const dx of [-0.35, 0.35]) for (const dz of [-0.15, 0.15]) box(m.steel, x + dx, 0.235, z + dz, 0.055, 0.47, 0.06);
  for (let i = 0; i < 3; i++) box(m.wood, x, 0.48, z - 0.16 + i * 0.16, 0.95, 0.055, 0.135, { uv: 1.3 });
  for (const dx of [-0.35, 0.35]) box(m.steel, x + dx, 0.71, z - 0.20, 0.05, 0.47, 0.05);
  for (const y of [0.68, 0.88]) box(m.wood, x, y, z - 0.20, 0.95, 0.15, 0.045, { uv: 1.3 });
  allParts().slice(first).forEach(part => transform(part, { rotY: rotation, about: [x, 0, z] }));
}

function bin(m, x, z, variant = 0) {
  roundedBox(variant ? m.accent : m.shutter, x, 0.37, z, 0.34, 0.65, 0.30, 0.027, soft);
  box(m.trim, x, 0.725, z, 0.37, 0.06, 0.32);
  box(m.dark, x, 0.757, z + 0.02, 0.20, 0.012, 0.10);
  for (const dx of [-0.12, 0.12]) box(m.dark, x + dx, 0.035, z - 0.08, 0.055, 0.07, 0.065);
  cell(m.labels, x, 0.46, z + 0.157, 0.22, 0.23, '+z', 10);
}

function parcel(m, x, y, z, w, h, d) {
  box(m.parcel, x, y + h / 2, z, w, h, d);
  box(m.tape, x, y + h + 0.004, z, 0.055, 0.008, d);
  box(m.tape, x, y + h / 2, z + d / 2 + 0.004, 0.055, h, 0.008);
  box(m.trim, x + w * 0.22, y + h * 0.58, z + d / 2 + 0.009, w * 0.25, h * 0.31, 0.007);
}

function streetDetails(m, g) {
  const z = g.front;
  plant(m, g.left + 0.23, z + 0.75);
  const gapX = g.cx + g.bodyW * 0.16;
  plant(m, g.right - 0.24, z + 0.75);
  // The compact bench fits the gap between the original loading platforms.
  bench(m, gapX, z + 0.41);
  bin(m, g.right - 0.24, z + 0.18, g.B ? 1 : 0);
  const px = g.cx - g.bodyW * 0.16, pz = z + 0.46;
  for (const dx of [-0.23, 0, 0.23]) box(m.wood, px + dx, 0.07, pz, 0.09, 0.14, 0.48, { uv: 1.3 });
  for (const dz of [-0.18, 0, 0.18]) box(m.wood, px, 0.16, pz + dz, 0.64, 0.045, 0.10, { uv: 1.3 });
  parcel(m, px - 0.13, 0.185, pz - 0.03, 0.28, 0.28, 0.31);
  parcel(m, px + 0.17, 0.185, pz + 0.02, 0.25, 0.34, 0.30);
  if (g.B) parcel(m, px - 0.10, 0.465, pz - 0.03, 0.25, 0.21, 0.26);
  // A small extinguisher and its cabinet sit on the wall between loading bays.
  const fx = g.cx - g.bodyW * 0.16;
  box(m.trim, fx, 1.15, z + 0.050, 0.31, 0.58, 0.13);
  box(m.clay, fx, 1.12, z + 0.13, 0.20, 0.38, 0.10);
  box(m.dark, fx, 1.34, z + 0.13, 0.14, 0.05, 0.10);
  cell(m.labels, fx, 1.62, z + 0.006, 0.30, 0.20, '+z', 14);
  if (!g.cold) {
    // Shallow rear parcel lockers fit inside the original roof overhang.
    const lx = g.left + 1.20, lz = g.back - 0.055;
    box(m.accent, lx, 0.92, lz, 1.65, 1.48, 0.105);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const xx = lx + (i - 1) * 0.51, yy = 0.44 + j * 0.46;
      box((i + j) % 2 ? m.shutter : m.trim, xx, yy, lz - 0.059, 0.47, 0.41, 0.025);
      box(m.dark, xx + 0.14, yy + 0.02, lz - 0.079, 0.08, 0.035, 0.018);
    }
    box(m.accent, lx, 1.72, lz, 1.80, 0.09, 0.15);
    box(m.accent, lx, 1.94, g.back - 0.031, 0.58, 0.31, 0.06);
    cell(m.labels, lx, 1.94, lz - 0.012, 0.52, 0.26, '-z', 11);
    // An outdoor AC with proper wall brackets and a clean circular grille.
    const acx = g.right - 0.48;
    roundedBox(m.trim, acx, 2.82, z + 0.15, 0.73, 0.49, 0.30, 0.025, soft);
    cylinder(m.dark, acx, 2.82, z + 0.317, 0.185, 0.035, { ...tube, axis: 'z', seg: 12 });
    cylinder(m.steel, acx, 2.82, z + 0.341, 0.135, 0.015, { ...tube, axis: 'z', seg: 12 });
    for (const dx of [-0.25, 0.25]) box(m.steel, acx + dx, 2.54, z + 0.12, 0.055, 0.07, 0.31);
  }
}

export async function makeWarehouse(row, cold) {
  const B = row.short.includes('-b-'), W = row.w, D = row.d, H = row.h;
  const roofW = W - (cold ? (B ? 0.63 : 0.705) : 0), cx = cold ? -(B ? 0.315 : 0.3525) : 0;
  const cz = B ? -0.4 : -0.3775, foundationW = roofW - (B ? 0.15 : 0), foundationD = D - (B ? 0.95 : 0.995);
  const g = { cold, B, W, D, H, cx, cz, roofW, roofD: D - (B ? 0.80 : 0.845), foundationW, foundationD,
    bodyW: foundationW - 0.15, bodyD: foundationD - 0.15, wallTop: B ? 4.23 : 3.63, windowY: B ? 2.92 : 2.48 };
  g.left = cx - g.bodyW / 2; g.right = cx + g.bodyW / 2;
  g.front = cz + g.bodyD / 2; g.back = cz - g.bodyD / 2;
  const materials = [], m = {};
  const color = (name, c, factor = 1) => { m[name] = materials.push({ name, color: rgb(c, factor) }) - 1; };
  const textured = (name, texture) => { m[name] = materials.push({ name, texture }) - 1; };
  const wall = cold ? (B ? P.butter : mix(P.cream, P.butter, 0.40))
    : (B ? mix(P.butter, P.peach, 0.42) : mix(P.cream, P.butter, 0.67));
  color('wall', wall);
  color('trim', P.cream);
  color('base', P.sand, 0.86);
  color('accent', cold ? (B ? P.navy : P.teal) : (B ? P.clay : P.teal), cold && B ? 0.67 : 0.80);
  color('roof', cold ? (B ? P.navy : mix(P.charcoal, P.teal, 0.45)) : (B ? P.navy : mix(P.navy, P.teal, 0.35)), B ? 0.48 : 0.46);
  color('seam', cold ? (B ? P.navy : mix(P.charcoal, P.teal, 0.45)) : (B ? P.navy : mix(P.navy, P.teal, 0.35)), B ? 0.55 : 0.51);
  color('shutter', cold ? (B ? P.navy : P.teal) : (B ? P.clay : P.navy), 0.46);
  color('door', cold && !B ? P.teal : (B && !cold ? P.clay : P.navy), 0.34);
  color('seal', mix(P.sand, wall, 0.58), 0.82);
  color('steel', P.steel, 0.62);
  color('brass', P.brass, 0.74);
  color('dark', P.charcoal, 0.40);
  color('light', P.butter);
  color('interior', P.cream, 0.79);
  color('parcel', P.clay, 0.86);
  color('tape', P.butter);
  color('clay', P.clay, 0.66);
  color('leaf', P.teal, 0.51);
  color('leafLight', P.sage, 0.62);
  m.glass = materials.push({ name: 'clean blue glass', color: rgb(P.sky, 0.74, 0.48), alpha: 'blend' }) - 1;
  textured('names', 0); textured('labels', 1); textured('wood', 2);
  shell(m, g);
  if (B) barrelRoof(m, g); else gableRoof(m, g);
  roofVents(m, g);
  loadingBays(m, g);
  frontDoor(m, g, row.entrance);
  condenser(m, g);
  rearDoor(m, g);
  drainpipes(m, g);
  streetDetails(m, g);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
