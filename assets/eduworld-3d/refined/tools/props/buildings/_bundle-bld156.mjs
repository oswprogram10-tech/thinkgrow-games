import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, drawing, woodTexture } from '../../style.mjs';

// T14 freight buildings: the original shallow transverse gable (A), or the
// original 16-panel elliptical barrel running front-to-back (B). All dimensions
// include the original individual loading docks, rather than a new ground plate.
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgb = (c, k = 1, a = 1) => [...c.map((v) => v * k / 255), a];
const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

function polygon(material, vertices, normal) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
  const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const flip = cross.reduce((s, v, k) => s + v * normal[k], 0) < 0;
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(...(flip ? [0, i + 1, i] : [0, i, i + 1]));
  return mesh(material, vertices.flat(), vertices.flatMap(() => normal), vertices.flatMap((v) => [v[0] + v[2], v[1]]), indices);
}

function roofShell(material, edge, profile, axis, lo, hi, thickness = 0.065) {
  const at = (u, y, t) => axis === 'x' ? [t, y, u] : [u, y, t];
  for (let i = 0; i < profile.length - 1; i++) {
    const [u0, y0] = profile[i], [u1, y1] = profile[i + 1];
    const du = u1 - u0, dy = y1 - y0, len = Math.hypot(du, dy);
    const n = axis === 'x' ? [0, Math.abs(du) / len, -dy * Math.sign(du) / len] : [-dy * Math.sign(du) / len, Math.abs(du) / len, 0];
    polygon(material, [at(u0, y0, lo), at(u0, y0, hi), at(u1, y1, hi), at(u1, y1, lo)], n);
    polygon(edge, [at(u0, y0 - thickness, lo), at(u1, y1 - thickness, lo), at(u1, y1 - thickness, hi), at(u0, y0 - thickness, hi)], n.map((v) => -v));
    for (const t of [lo, hi]) {
      const normal = axis === 'x' ? [t === lo ? -1 : 1, 0, 0] : [0, 0, t === lo ? -1 : 1];
      polygon(edge, [at(u0, y0, t), at(u1, y1, t), at(u1, y1 - thickness, t), at(u0, y0 - thickness, t)], normal);
    }
  }
}

function cell(material, x, y, z, w, h, index, cols = 4, rows = 4, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const u = index % cols / cols, v = Math.floor(index / cols) / rows;
  // An inset keeps the neighbouring atlas cell out of the mipmapped edges.
  const pad = 0.002;
  p.uvs = [u + pad, v + 1 / rows - pad, u + 1 / cols - pad, v + 1 / rows - pad,
    u + 1 / cols - pad, v + pad, u + pad, v + pad];
  return p;
}

function face(origin, rotation, draw, depthScale = 1) {
  const start = allParts().length;
  draw();
  for (const p of allParts().slice(start)) {
    if (depthScale !== 1) for (let i = 2; i < p.positions.length; i += 3) p.positions[i] *= depthScale;
    transform(p, { rotY: rotation, move: origin });
  }
}

// The same two label atlases, timber and concrete images are reused by all four
// models. Main walls, the metal roof, and every pane remain clean flat colours.
async function registry(rail, expanded) {
  const materials = [], textures = [], id = {};
  const color = (name, c, k = 1) => id[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const texture = async (name, image) => {
    textures.push(await image);
    id[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const wall = rail ? (expanded ? mix(P.mint, P.butter, 0.16) : mix(P.butter, P.cream, 0.30))
    : (expanded ? P.peach : mix(P.butter, P.cream, 0.22));
  color('warm flat render', wall);
  id.wall = id['warm flat render'];
  color('roof', expanded && !rail ? P.teal : P.navy, expanded ? 0.48 : 0.45);
  color('roof edge', expanded && !rail ? P.teal : P.navy, expanded ? 0.42 : 0.39);
  id.edge = id['roof edge'];
  color('cream', P.cream);
  color('trim', expanded ? P.brass : P.teal, rail ? 0.80 : 0.90);
  color('door', expanded ? P.navy : P.teal, expanded ? 0.34 : 0.35);
  color('shutter', expanded && !rail ? P.teal : P.navy, expanded ? 0.52 : 0.50);
  color('shutter rib', expanded ? P.butter : P.cream, 0.90);
  id.rib = id['shutter rib'];
  color('dark', P.charcoal, 0.34);
  color('steel', P.steel, 0.48);
  color('brass', P.brass, 0.75);
  color('clay', P.clay, 0.88);
  color('sand', P.sand);
  color('leaf', P.sage, 0.55);
  color('mint', P.mint, 0.80);
  color('peach', P.peach);
  color('lamp', P.butter);
  color('interior', mix(P.navy, P.charcoal, 0.5), 0.55);
  id.glass = materials.push({ name: 'clean flat blue glass', color: rgb(P.sky, 1, 0.40), alpha: 'blend' }) - 1;

  const signs = [
    ['대형 택배 허브', '동네 택배 · 접수 / 분류 / 배송', P.navy, false],
    ['대형 택배 허브', '확장 물류동 · 전국 당일 출고', P.teal, false],
    ['철도 화물역사', '철도 물류 · 화물 접수', P.navy, true],
    ['철도 화물역사', '철도 물류 · 통합 관제', P.charcoal, true],
  ];
  await texture('main signs', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">` + signs.map(([title, sub, c, train], i) => {
    const y = i * 64;
    return `<rect x="0" y="${y}" width="512" height="64" fill="${css(c, 0.48)}"/>` +
      `<rect x="5" y="${y + 5}" width="502" height="54" rx="3" fill="none" stroke="${css(P.brass)}" stroke-width="2"/>` +
      (train ? `<path d="M25 ${y + 19}h32v22H25z M29 ${y + 14}h24 M28 ${y + 46}l-5 8 M54 ${y + 46}l5 8 M23 ${y + 51}h36" fill="none" stroke="${css(P.butter)}" stroke-width="3"/><path d="M29 ${y + 24}h24v8H29z" fill="${css(P.sky)}"/>`
        : `<path d="M22 ${y + 22}l20-10 20 10v25L42 ${y + 56} 22 ${y + 47}z M22 ${y + 22}l20 10 20-10 M42 ${y + 32}v24 M32 ${y + 17}l20 10" fill="none" stroke="${css(P.butter)}" stroke-width="2.5"/>`) +
      `<text x="291" y="${y + 33}" fill="${css(P.ivory)}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold">${title}</text>` +
      `<text x="291" y="${y + 51}" fill="${css(P.butter)}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13">${sub}</text>`;
  }).join('') + '</svg>', 512, 256));
  id.sign = id['main signs'];

  const words = [['01', '도착'], ['02', '분류'], ['03', '출발'], ['12-3', '물류동'],
    ['영업중', '접수 안내'], ['접수', '택배'], ['반출입', '화물'], ['사무실', '안내'],
    ['안전제일', '서행'], ['택배', '↑ ↑'], ['재활용', '분리수거'], ['일반', '쓰레기'],
    ['', ''], ['철도', '화물'], ['배송', '허브'], ['직원출입', '전용']];
  await texture('small labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` + words.map(([a, b], i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    if (i === 12) return `<rect x="${x}" y="${y}" width="64" height="64" fill="${css(P.cream)}"/><circle cx="${x + 32}" cy="${y + 32}" r="29" fill="${css(P.ivory)}" stroke="${css(P.navy, 0.5)}" stroke-width="4"/>` +
      Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; return `<circle cx="${x + 32 + Math.sin(a) * 23}" cy="${y + 32 - Math.cos(a) * 23}" r="1.7" fill="${css(P.navy, 0.5)}"/>`; }).join('') +
      `<path d="M${x + 32} ${y + 16}v16l13 7" fill="none" stroke="${css(P.navy, 0.4)}" stroke-width="3"/>`;
    const dark = i < 4 || i === 13 || i === 14;
    return `<rect x="${x}" y="${y}" width="64" height="64" fill="${css(dark ? P.navy : P.cream, dark ? 0.45 : 1)}"/><rect x="${x + 3}" y="${y + 3}" width="58" height="58" rx="3" fill="none" stroke="${css(P.brass)}" stroke-width="2"/>` +
      `<text x="${x + 32}" y="${y + 31}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 3 ? 28 : a.length > 3 ? 12 : 16}" fill="${css(dark ? P.ivory : P.navy, dark ? 1 : 0.5)}" font-weight="bold">${a}</text>` +
      `<text x="${x + 32}" y="${y + 49}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${css(dark ? P.butter : P.navy, dark ? 1 : 0.6)}">${b}</text>`;
  }).join('') + '</svg>', 256, 256));
  id.label = id['small labels'];
  await texture('service boards', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">` + [false, true].map((train, i) => {
    const x = i * 128;
    return `<rect x="${x}" width="128" height="128" fill="${css(P.cream)}"/><rect x="${x + 5}" y="5" width="118" height="118" fill="none" stroke="${css(P.brass)}" stroke-width="3"/>` +
      `<rect x="${x + 8}" y="8" width="112" height="30" fill="${css(P.navy, 0.48)}"/><text x="${x + 64}" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${css(P.ivory)}">${train ? '화물 안내' : '택배 접수'}</text>` +
      `<text x="${x + 64}" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${css(P.navy, 0.48)}">09:00 - 18:00</text>` +
      `<text x="${x + 64}" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${css(P.navy, 0.48)}">${train ? '반입 · 반출 창구' : '송장 · 포장 안내'}</text>` +
      `<path d="M${x + 23} 98h82" stroke="${css(P.teal, 0.7)}" stroke-width="4"/>` +
      [25, 64, 103].map((dx) => `<circle cx="${x + dx}" cy="98" r="5" fill="${css(P.brass)}" stroke="${css(P.navy, 0.48)}" stroke-width="2"/>`).join('') +
      `<text x="${x + 64}" y="117" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="${css(P.navy, 0.48)}">${train ? '안전한 철도 운송' : '우리 동네 안전 배송'}</text>`;
  }).join('') + '</svg>', 256, 128));
  id.service = id['service boards'];
  await texture('wood', woodTexture('oak', { size: 128, marks: false, seed: 156 }));
  await texture('concrete', concreteTexture(P.sand, { size: 128, seed: 156 }));
  return { id, materials, textures };
}

// Shallow window recesses sit proud of the wall by only 5 cm, within the
// original eaves. Physical parcels and a shelf are visible behind flat glass.
function window(M, origin, rotation, w = 1.35, h = 0.78, parcels = true) {
  face(origin, rotation, () => {
    box(M.interior, 0, 0, 0.006, w, h, 0.012);
    if (parcels) {
      box(M.wood, 0, -h * 0.18, 0.020, w - 0.10, 0.035, 0.022);
      for (const [x, material, bh] of [[-w * 0.28, M.sand, h * 0.40], [0.03, M.peach, h * 0.30], [w * 0.28, M.mint, h * 0.46]]) {
        box(material, x, -h * 0.18 + 0.0175 + bh / 2, 0.023, w * 0.19, bh, 0.014);
      }
    }
    decal(M.glass, 0, 0, 0.034, w - 0.045, h - 0.045, '+z');
    for (const x of [-w / 2, 0, w / 2]) box(M.cream, x, 0, 0.032, 0.042, h + 0.07, 0.038);
    for (const y of [-h / 2, h / 2]) box(M.cream, 0, y, 0.032, w, 0.045, 0.038);
    box(M.trim, 0, -h / 2 - 0.046, 0.020, w + 0.13, 0.055, 0.075);
  });
}

function light(M, x, y, z) {
  box(M.dark, x, y, z + 0.035, 0.20, 0.19, 0.07);
  box(M.lamp, x, y - 0.025, z + 0.082, 0.14, 0.08, 0.027);
  box(M.edge, x, y + 0.085, z + 0.08, 0.26, 0.045, 0.17);
}

function loadingBay(M, x, z, far, index) {
  // Three original 1.65 x .90 docks, with added piers supporting their caps.
  box(M.concrete, x, 0.225, far - 0.44, 1.48, 0.45, 0.80, { uv: 0.8 });
  box(M.concrete, x, 0.54, far - 0.45, 1.65, 0.18, 0.90, { uv: 0.8 });
  box(M.trim, x, 0.605, far - 0.015, 1.53, 0.045, 0.03);
  for (const s of [-1, 1]) box(M.dark, x + s * 0.54, 0.355, far - 0.005, 0.12, 0.26, 0.01);
  const dx = index === 0 ? 0.115 : 0, gate = x + dx;
  box(M.dark, gate, 1.475, z + 0.024, 1.38, 1.85, 0.048);
  box(M.shutter, gate, 1.475, z + 0.055, 1.27, 1.79, 0.036);
  for (const s of [-1, 1]) box(M.steel, gate + s * 0.677, 1.475, z + 0.062, 0.045, 1.89, 0.052);
  for (let i = 0; i < 5; i++) box(M.rib, gate, 0.7175 + i * 0.3625, z + 0.079, 1.27, 0.035, 0.014);
  box(M.trim, gate, 2.43, z + 0.055, 1.47, 0.12, 0.11);
  box(M.edge, gate, 2.58, z + 0.052, 0.41, 0.25, 0.104);
  cell(M.label, gate, 2.58, z + 0.108, 0.37, 0.225, index);
  light(M, gate + 0.56, 2.62, z);
  if (index === 1) {
    // Keep the original central green wicket door, now above the dock level.
    box(M.cream, gate, 1.32, z + 0.102, 0.72, 1.39, 0.035);
    box(M.door, gate, 1.32, z + 0.129, 0.64, 1.31, 0.025);
    for (const sx of [-1, 1]) box(M.brass, gate + sx * 0.18, 1.34, z + 0.146, 0.018, 1.08, 0.009);
    box(M.brass, gate + 0.21, 1.31, z + 0.172, 0.025, 0.24, 0.045);
  }
}

function pedestrianDoor(M, x, z, wall, expanded) {
  const bottom = 0.18, height = 1.60, frameDepth = z - wall + 0.02;
  for (const s of [-1, 1]) box(M.cream, x + s * 0.355, bottom + height / 2, wall + frameDepth / 2, 0.065, height + 0.12, frameDepth);
  box(M.cream, x, bottom + height + 0.035, wall + frameDepth / 2, 0.775, 0.075, frameDepth);
  // The outer leaf face is exactly row.entrance.z, centred at row.entrance.x.
  box(M.door, x, bottom + height / 2, z - 0.0225, 0.65, height, 0.045);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * 0.19, 0.99, z + 0.007, 0.015, 1.37, 0.012);
  box(M.brass, x + 0.215, 0.99, z + 0.038, 0.027, 0.24, 0.055);
  box(M.concrete, x, 0.09, z + 0.035, 0.86, 0.18, 0.35);
  box(M.concrete, x, 0.045, z + 0.235, 0.86, 0.09, 0.22);
  const start = allParts().length;
  box(M.edge, x, 1.995, wall + 0.22, 0.78, 0.075, 0.44);
  for (let i = 0; i < 4; i++) box(i % 2 ? M.cream : M.trim, x - 0.2925 + i * 0.195, 2.039, wall + 0.22, 0.188, 0.012, 0.435);
  for (const p of allParts().slice(start)) transform(p, { rotX: 9, about: [x, 2.0, wall] });
  for (const s of [-1, 1]) box(M.steel, x + s * 0.28, 1.91, wall + 0.07, 0.035, 0.20, 0.14);
  light(M, x - 0.47, 1.72, wall);
  box(M.edge, x + 0.03, 2.23, wall + 0.035, 0.48, 0.22, 0.07);
  cell(M.label, x + 0.03, 2.23, wall + 0.074, 0.45, 0.20, 3);
  cell(M.label, x, 1.44, z + 0.015, 0.23, 0.17, expanded ? 7 : 4);
}

function backDoor(M, origin) {
  face(origin, 180, () => {
    for (const x of [-0.38, 0.38]) box(M.cream, x, 1.13, 0.035, 0.065, 1.90, 0.07);
    box(M.cream, 0, 2.08, 0.035, 0.82, 0.07, 0.07);
    box(M.door, 0, 1.12, 0.039, 0.69, 1.84, 0.032);
    box(M.trim, 0, 0.66, 0.060, 0.56, 0.055, 0.012);
    box(M.brass, 0.25, 1.13, 0.079, 0.028, 0.21, 0.040);
    box(M.concrete, 0, 0.09, 0.065, 0.91, 0.18, 0.15);
    cell(M.label, 0, 1.66, 0.061, 0.37, 0.24, 15);
    light(M, 0, 2.31, 0);
  }, 0.82);
}

function airConditioner(M, origin, rotation) {
  face(origin, rotation, () => {
    // Brackets reach the wall; the shallow unit stays inside the original bbox.
    for (const x of [-0.27, 0.27]) box(M.steel, x, -0.22, 0.029, 0.05, 0.09, 0.058);
    box(M.cream, 0, 0, 0.039, 0.82, 0.43, 0.066);
    cylinder(M.dark, -0.18, 0, 0.076, 0.145, 0.008, { axis: 'z', seg: 12, res: 2 });
    for (const a of [-45, 45]) transform(box(M.steel, -0.18, 0, 0.083, 0.27, 0.018, 0.009), { rotZ: a, about: [-0.18, 0, 0.083] });
    for (let i = 0; i < 4; i++) box(M.steel, 0.22, -0.12 + i * 0.08, 0.079, 0.21, 0.018, 0.01);
    box(M.cream, 0.37, -0.42, 0.017, 0.025, 0.44, 0.025);
  }, 0.78);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.clay, x, 0.13 * scale, z, 0.13 * scale, 0.26 * scale, { seg: 8, res: 1 });
  cylinder(M.sand, x, 0.255 * scale, z, 0.143 * scale, 0.04 * scale, { seg: 8, res: 1 });
  box(M.leaf, x, 0.43 * scale, z, 0.035 * scale, 0.34 * scale, 0.035 * scale);
  for (const [dx, dy, dz, angle] of [[-0.075, 0.43, 0, -28], [0.065, 0.53, 0.015, 27], [0, 0.65, -0.025, 5]]) {
    transform(roundedBox(M.leaf, x + dx * scale, dy * scale, z + dz * scale,
      0.15 * scale, 0.22 * scale, 0.10 * scale, 0.042 * scale, { seg: 1, res: 2 }),
    { rotZ: angle, about: [x + dx * scale, dy * scale, z] });
  }
}

function bench(M, x, z, expanded) {
  for (const dx of [-0.32, 0.32]) box(M.edge, x + dx, 0.22, z, 0.06, 0.44, 0.31);
  for (const dz of [-0.11, 0, 0.11]) box(M.wood, x, 0.455, z + dz, 0.83, 0.055, 0.095, { uv: 0.4 });
  for (const dx of [-0.32, 0.32]) box(M.edge, x + dx, 0.60, z - 0.13, 0.04, 0.36, 0.04);
  for (const y of [0.60, 0.74]) box(expanded ? M.trim : M.wood, x, y, z - 0.14, 0.83, 0.10, 0.04, { uv: 0.4 });
}

function parcels(M, x, z, rail, expanded) {
  for (const dx of [-0.23, 0.23]) box(M.wood, x + dx, 0.055, z, 0.08, 0.11, 0.49);
  for (const dx of [-0.25, 0, 0.25]) box(M.wood, x + dx, 0.13, z, 0.21, 0.05, 0.52);
  const boxes = expanded ? [[-0.14, 0.16, 0.25, 0.29], [0.16, 0.16, 0.26, 0.25], [-0.04, 0.45, 0.32, 0.28]]
    : [[-0.14, 0.16, 0.25, 0.30], [0.17, 0.16, 0.24, 0.23]];
  for (const [dx, bottom, w, h] of boxes) {
    box(rail ? M.wood : M.sand, x + dx, bottom + h / 2, z, w, h, 0.36);
    box(rail ? M.steel : M.brass, x + dx, bottom + h / 2, z + 0.183, 0.027, h, 0.006);
    cell(M.label, x + dx + w * 0.16, bottom + h * 0.64, z + 0.188, w * 0.37, h * 0.36, 9);
  }
}

function bins(M, rear, x) {
  for (const [dx, mat, label] of [[0, M.mint, 10], [0.35, M.sand, 11]]) {
    box(mat, x + dx, 0.255, rear - 0.067, 0.26, 0.51, 0.128);
    box(M.edge, x + dx, 0.53, rear - 0.067, 0.29, 0.04, 0.136);
    cell(M.label, x + dx, 0.34, rear - 0.135, 0.19, 0.20, label, 4, 4, '-z');
  }
}

function dispatchBox(M, x, z, rail, expanded) {
  const y = rail ? 1.43 : 1.30, h = rail ? 0.47 : 0.65;
  roundedBox(expanded ? M.trim : M.shutter, x, y, z + 0.085, 0.47, h, 0.17, 0.025, { seg: 1, res: 2 });
  box(M.dark, x, y + h * 0.26, z + 0.177, 0.34, 0.045, 0.014);
  box(M.cream, x, y - h * 0.10, z + 0.177, 0.34, h * 0.45, 0.014);
  cell(M.label, x, y - h * 0.10, z + 0.188, 0.30, h * 0.38, rail ? 6 : 5);
  box(M.brass, x + 0.145, y - h * 0.32, z + 0.19, 0.045, 0.018, 0.025);
  box(M.edge, x, y + h / 2 + 0.015, z + 0.10, 0.53, 0.04, 0.20);
}

export default async function make(row) {
  const rail = row.short.includes('-03-'), expanded = row.short.includes('-b-');
  const R = await registry(rail, expanded), M = R.id;
  const W = row.w, D = row.d, H = row.h;
  const F = D / 2 - 0.85, rear = -D / 2 + (expanded ? 0.15 : 0.195);
  const half = W / 2 - (expanded ? 0.15 : 0.075);
  const eave = expanded ? 4.23 : 3.63;
  box(M.concrete, 0, 0.09, (rear - 0.075 + F - 0.025) / 2,
    W - (expanded ? 0.15 : 0), 0.18, F - 0.025 - (rear - 0.075), { uv: 1.2 });
  box(M.wall, 0, (0.18 + eave) / 2, (F + rear) / 2, half * 2, eave - 0.18, F - rear);
  for (const s of [-1, 1]) {
    box(M.trim, s * (half + 0.007), 0.32, (F + rear) / 2, 0.014, 0.22, F - rear);
    for (const z of [rear + 0.055, F - 0.055]) box(M.cream, s * (half + 0.018), (eave + 0.18) / 2, z, 0.035, eave - 0.18, 0.11);
  }
  for (const z of [F + 0.007, rear - 0.007]) box(M.trim, 0, 0.32, z, half * 2, 0.22, 0.014);

  let roofY;
  if (!expanded) {
    const rz0 = -D / 2 + 0.045, rz1 = F + 0.05, middle = (rz0 + rz1) / 2;
    roofY = (z) => 4.13 - Math.abs(z - middle) / ((rz1 - rz0) / 2) * 0.50;
    roofShell(M.roof, M.edge, [[rz0, eave], [middle, 4.13], [rz1, eave]], 'x', -W / 2, W / 2);
    for (const s of [-1, 1]) polygon(M.wall,
      [[s * half, eave, rear], [s * half, roofY(rear) - 0.025, rear], [s * half, 4.105, middle], [s * half, roofY(F) - 0.025, F], [s * half, eave, F]], [s, 0, 0]);
    for (const z of [-D / 2 + 0.045, F + 0.05]) box(M.edge, 0, 3.58, z, W, 0.12, 0.09);
    cylinder(M.edge, 0, 4.155, middle, 0.045, W, { axis: 'x', seg: 6, res: 20 });
    // Standing seams, on the roof rather than a new, overlarge roof slab.
    for (let x = -W / 2 + 0.75; x < W / 2 - 0.25; x += 0.95) {
      for (const [a, b] of [[rz0 + 0.08, middle - 0.03], [middle + 0.03, rz1 - 0.08]]) {
        const angle = Math.atan2(roofY(b) - roofY(a), b - a) * 180 / Math.PI;
        const p = box(M.edge, x, (roofY(a) + roofY(b)) / 2 + 0.006, (a + b) / 2, 0.018, 0.014, Math.hypot(b - a, roofY(b) - roofY(a)));
        transform(p, { rotX: -angle, about: [x, (roofY(a) + roofY(b)) / 2 + 0.006, (a + b) / 2] });
      }
    }
  } else {
    // Exactly the original ellipse: x = half-width cos(t), y = 4.23 + 1.10 sin(t).
    // Reserve 1 cm at the crown for the actual raised metal panel seams.
    roofY = (x) => eave + (H - 0.01 - eave) * Math.sqrt(Math.max(0, 1 - (x / (W / 2)) ** 2));
    const profile = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16; return [-W / 2 * Math.cos(a), eave + (H - 0.01 - eave) * Math.sin(a)]; });
    roofShell(M.roof, M.edge, profile, 'z', -D / 2, F + 0.05);
    for (const [z, s] of [[rear, -1], [F, 1]]) {
      const arch = [[-half, eave, z], [-half, roofY(-half) - 0.025, z],
        ...profile.filter(([x]) => Math.abs(x) < half).map(([x, y]) => [x, y - 0.025, z]),
        [half, roofY(half) - 0.025, z], [half, eave, z]];
      polygon(M.wall, arch, [0, 0, s]);
    }
    for (const z of [-D / 2 + 1.2, -D / 2 + 3.6, F - 0.08]) {
      roofShell(M.edge, M.edge, profile.map(([x, y]) => [x, y + 0.01]), 'z', z - 0.014, z + 0.014, 0.012);
    }
    for (const s of [-1, 1]) box(M.edge, s * (W / 2 - 0.035), eave - 0.045, (F + 0.05 - D / 2) / 2, 0.07, 0.11, D - 0.80);
  }

  // Preserve both rooftop ventilators, but seat their curbs on the roof instead
  // of leaving the B units almost entirely buried in its taller arch.
  const ventZ = -D * 0.175;
  for (const s of [-1, 1]) {
    const x = s * half * 0.76;
    const low = expanded ? roofY(Math.abs(x) + 0.44) : roofY(ventZ - 0.29);
    const high = expanded ? roofY(Math.abs(x) - 0.44) : roofY(ventZ + 0.29);
    const top = expanded ? Math.min(H - 0.035, high + 0.215) : H;
    box(M.edge, x, (low + high) / 2, ventZ, 0.84, high - low + 0.05, 0.55);
    box(M.cream, x, (high + top - 0.025) / 2, ventZ, 0.90, top - 0.025 - high, 0.585);
    box(M.cream, x, top - 0.0125, ventZ, 0.94, 0.025, 0.62);
    for (let i = 0; i < 3; i++) box(M.edge, x, high + 0.035 + i * (top - high - 0.07) / 3, ventZ + 0.298, 0.70, 0.025, 0.014);
  }

  // Drainpipes and their collars connect directly to the eaves and walls.
  for (const s of [-1, 1]) for (const z of [rear + 0.14, F - 0.14]) {
    const x = s * (half + 0.042);
    cylinder(M.steel, x, (eave - 0.05 + 0.18) / 2, z, 0.023, eave - 0.23, { seg: 8, res: 5 });
    for (const y of [0.65, 2.5]) box(M.edge, x, y, z, 0.060, 0.045, 0.065);
    box(M.edge, s * (half + 0.028), eave - 0.09, z, 0.08, 0.07, 0.07);
  }

  const baySpacing = half * 2 * 0.32;
  for (let i = 0; i < 3; i++) loadingBay(M, (i - 1) * baySpacing, F, D / 2, i);
  pedestrianDoor(M, row.entrance.x, row.entrance.z, F, expanded);
  const signY = expanded ? 3.30 : 3.00, signW = rail ? 4.55 : 4.85;
  roundedBox(M.trim, 0, signY, F + 0.053, signW + 0.14, 0.63, 0.106, 0.028, { res: 10, seg: 1 });
  cell(M.sign, 0, signY, F + 0.111, signW, 0.53, (rail ? 2 : 0) + (expanded ? 1 : 0), 1, 4);
  if (rail) {
    box(M.cream, -baySpacing, signY + 0.08, F + 0.05, 0.51, 0.51, 0.10);
    cell(M.label, -baySpacing, signY + 0.08, F + 0.105, 0.47, 0.47, 12);
  } else {
    box(M.trim, -baySpacing, signY + 0.05, F + 0.04, 0.48, 0.45, 0.08);
    cell(M.label, -baySpacing, signY + 0.05, F + 0.085, 0.43, 0.40, 14);
  }
  box(M.trim, 1.47, 1.64, F + 0.028, 0.76, 0.82, 0.056);
  cell(M.service, 1.47, 1.64, F + 0.060, 0.69, 0.75, rail ? 1 : 0, 2, 1);
  dispatchBox(M, -1.48, F, rail, expanded);

  if (expanded) {
    for (const x of [-1.65, 0, 1.65]) window(M, [x, 4.22, F], 0, 1.32, 0.40, false);
  }

  for (const s of [-1, 1]) {
    for (const z of [F - 1.30, rear + 1.50]) window(M, [s * half, expanded ? 2.85 : 2.63, z], s * 90, expanded ? 1.55 : 1.35);
  }
  window(M, [-0.25, 2.70, rear], 180, 1.55);
  window(M, [2.20, 2.70, rear], 180, 1.55);
  backDoor(M, [-half * 0.61, 0, rear]);
  airConditioner(M, [half, 1.10, rear + 2.15], 90);
  airConditioner(M, [2.20, 1.32, rear], 180);
  bins(M, rear, 0.60);
  bench(M, 1.46, F + 0.50, expanded);
  parcels(M, -1.48, F + 0.48, rail, expanded);
  plant(M, row.entrance.x - 0.50, F + 0.42, 0.93);
  plant(M, half - 0.27, F + 0.48, expanded ? 1.12 : 1.02);
  return { materials: R.materials, textures: R.textures, bake: { strength: 0.15 } };
}
