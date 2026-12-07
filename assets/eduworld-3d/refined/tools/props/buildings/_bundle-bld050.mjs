// Four open transport dioramas. Keep every source landmark and the narrow rear
// roofs; additions sit inside the measured envelope, without a surrounding plaza.
import { allParts, box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, tileTexture, woodTexture } from '../../style.mjs';
import { sourceParts } from './_bundle-bld050-source.mjs';

const SOFT = { seg: 1, res: 10 };
const LOOKS = {
  'fac-mf-423-v1': { index: 0, cx: 0.1931, w: 9.6, d: 4.1, top: 3.12, accent: P.teal, trim: P.mint },
  'fac-mf-424-v1': { index: 1, cx: -0.3146, w: 6.2, d: 4.0, top: 3.12, accent: P.clay, trim: P.butter },
  'fac-mf-425-v1': { index: 2, cx: 0, w: 7.2, d: 4.6, top: 3.12, accent: P.navy, trim: P.sky },
  'fac-mf-426-v1': { index: 3, cx: 0.0961, w: 7.2, d: 4.6, top: 4.22, accent: P.teal, trim: P.peach },
};
const css = c => `rgb(${c.join(',')})`;
const rgb = c => [...c.map(v => v / 255), 1];
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];

function cylinder(mat, x, y, z, radius, length, options = {}) {
  const p = kitCylinder(mat, x, y, z, radius, length, { seg: 8, res: 10, ...options });
  // The kit's z-axis coordinate swap reverses its winding; fix it locally.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function pipe(mat, a, b, radius = 0.022) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const p = cylinder(mat, 0, 0, 0, radius, length, { seg: 6 });
  transform(p, { rotZ: -Math.atan2(Math.hypot(v[0], v[2]), v[1]) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(v[2], v[0]) * 180 / Math.PI });
  return transform(p, { move: a.map((n, k) => (n + b[k]) / 2) });
}

function ring(mat, x, y, z, radius, tube, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= 4; j++) {
    const a = i / segments * Math.PI * 2, b = j / 4 * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    positions.push(x + (radius + tube * cb) * c, y + (radius + tube * cb) * s, z + tube * sb);
    normals.push(c * cb, s * cb, sb); uvs.push(i / segments, j / 4);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < 4; j++) {
    const a = i * 5 + j, b = a + 5;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - radius - tube, y - radius - tube, z - tube], max: [x + radius + tube, y + radius + tube, z + tube] } });
}

function atlas(mat, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const p = decal(mat, x, y, z, w, h, facing);
  const u0 = (index % cols + 0.02) / cols, u1 = (index % cols + 0.98) / cols;
  const v0 = (Math.floor(index / cols) + 0.02) / rows, v1 = (Math.floor(index / cols) + 0.98) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

let cachedTextures;
async function sharedTextures() {
  if (cachedTextures) return cachedTextures;
  const names = ['지하철 자전거 승강 지원동', '경사형 엘리베이터 승강장', '도시 옥외 에스컬레이터 승강장', '강삭철도 구동기계실'];
  const subtitles = ['자전거와 함께 · 안전한 이동', '편안한 승강 · 교통약자 우선', '손잡이를 잡고 · 천천히 이용해요', '매일 점검 · 안전한 운행'];
  const inks = [P.teal, P.clay, P.navy, P.teal];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${css(inks[i])}"/><rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/><text x="256" y="34" font-family="WenQuanYi Zen Hei" font-size="${i === 2 ? 27 : 31}" text-anchor="middle" fill="${css(P.ivory)}">${name}</text><text x="256" y="54" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="${css(P.ivory)}">${subtitles[i]}</text></g>`).join('')}</svg>`, 512, 256);
  const text = ['50-1', '50-2', '50-3', '50-4', '운영중', '재활용', '승강 안내', '안전 점검'];
  const cell = i => {
    if (i < 8) return `<rect x="3" y="4" width="58" height="56" rx="4" fill="${css(i < 4 ? P.navy : P.ivory)}" stroke="${css(P.teal)}" stroke-width="2"/><text x="32" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 4 ? 18 : 12}" fill="${css(i < 4 ? P.ivory : P.navy)}">${text[i]}</text>`;
    if (i === 8) return `<rect width="64" height="64" fill="${css(P.ivory)}"/><g fill="none" stroke="${css(P.teal)}" stroke-width="3"><circle cx="17" cy="44" r="11"/><circle cx="48" cy="44" r="11"/><path d="M17 44 L27 25 38 44 H17 L29 36 25 23 H19 M38 44 L43 19 H50 M25 20 H34"/></g>`;
    if (i === 9) return `<rect width="64" height="64" fill="${css(P.ivory)}"/><g fill="none" stroke="${css(P.navy)}" stroke-width="3"><circle cx="26" cy="14" r="5"/><path d="M25 22 V36 H40 L47 49 M25 30 H39 M34 24 V14 M29 41 A15 15 0 1 1 18 27"/></g>`;
    if (i === 10) return `<rect width="64" height="64" fill="${css(P.ivory)}"/><path d="M8 49 H20 L43 22 H56 V31 H48 L25 58 H8 Z" fill="${css(P.teal)}"/><path d="M18 37 L34 19 M24 19 H34 V29" fill="none" stroke="${css(P.navy)}" stroke-width="4"/>`;
    if (i === 11) return `<rect width="64" height="64" fill="${css(P.navy)}"/><path d="M8 42 H19 L25 23 33 38 42 17 49 31 H57" fill="none" stroke="${css(P.mint)}" stroke-width="3"/><text x="32" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${css(P.ivory)}">정상 운행</text><circle cx="52" cy="9" r="3" fill="${css(P.butter)}"/>`;
    if (i === 12) return `<rect width="64" height="64" fill="${css(P.ivory)}"/><path d="M12 50 L23 36 33 42 49 18 M12 16 H35 V29 H53" fill="none" stroke="${css(P.teal)}" stroke-width="4"/><g fill="${css(P.clay)}"><circle cx="12" cy="50" r="4"/><circle cx="23" cy="36" r="4"/><circle cx="33" cy="42" r="4"/><circle cx="49" cy="18" r="4"/></g><text x="32" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${css(P.navy)}">우리 동네 노선도</text>`;
    if (i === 13) return `<rect width="64" height="64" fill="${css(P.ivory)}"/><circle cx="32" cy="32" r="25" fill="none" stroke="${css(P.navy)}" stroke-width="3"/>${Array.from({ length: 12 }, (_, n) => `<path d="M32 10 V14" transform="rotate(${n * 30} 32 32)" stroke="${css(P.navy)}" stroke-width="2"/>`).join('')}<path d="M32 16 V32 L43 38" fill="none" stroke="${css(P.clay)}" stroke-width="3"/>`;
    if (i === 14) return `<rect width="64" height="64" fill="${css(P.steel)}"/><circle cx="32" cy="32" r="23" fill="${css(P.navy)}"/>${[0, 90, 180, 270].map(a => `<path d="M32 32 Q17 22 23 13 Q42 10 33 29" transform="rotate(${a} 32 32)" fill="${css(P.steel)}"/>`).join('')}<circle cx="32" cy="32" r="5" fill="${css(P.ivory)}"/>`;
    return `<rect width="64" height="64" fill="${css(P.butter)}"/><path d="M32 8 L58 54 H6Z" fill="none" stroke="${css(P.clay)}" stroke-width="4"/><path d="M32 22 V37 M32 43 V47" stroke="${css(P.navy)}" stroke-width="5"/>`;
  };
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${cell(i)}</g>`).join('')}</svg>`, 256, 256);
  cachedTextures = [signs, labels, await tileTexture(P.cream, { size: 128, count: 4, grout: P.sand, seed: 150 }), await woodTexture('oak', { size: 128, marks: false })];
  return cachedTextures;
}

function registry(look) {
  const materials = [], m = { materials };
  const add = (key, color, convert = linear) => { m[key] = materials.push({ name: key, color: convert(color) }) - 1; };
  add('inside', P.cream, rgb); add('ivory', P.ivory, rgb);
  add('accent', look.accent); add('trim', look.trim); add('navy', P.navy);
  add('mint', P.mint); add('butter', P.butter); add('clay', P.clay);
  add('steel', P.steel); add('charcoal', P.charcoal); add('sage', P.sage); add('sky', P.sky);
  m.glass = materials.push({ name: 'Original clean opaque green glass', color: [0.346704, 0.62396, 0.55834, 1] }) - 1;
  for (const [key, texture] of [['sign', 0], ['labels', 1], ['floor', 2], ['wood', 3]]) m[key] = materials.push({ name: key, texture }) - 1;
  return m;
}

function preserveSource(row, look, m) {
  const parts = sourceParts(row.short), known = new Map();
  for (const [i, p] of parts.entries()) {
    const key = p.color.map(n => n.toFixed(6)).join(',');
    if (!known.has(key)) known.set(key, m.materials.push({ name: 'Preserved source ' + key, color: p.color }) - 1);
    if (i === 1) {
      // The touching source walls form one connected mesh. Three separate boxes
      // retain their exact geometry, while the AO no longer treats the room as solid.
      const { cx, w, d, top } = look, mat = known.get(key), y = (top + 0.12) / 2;
      box(mat, cx, y, -0.145 - d / 2 + 0.09, w, top - 0.12, 0.18, { res: 0.9 });
      for (const s of [-1, 1]) box(mat, cx + s * (w / 2 - 0.09), y, -0.145, 0.18, top - 0.12, d, { res: 0.9 });
      continue;
    }
    allParts().push({ material: known.get(key), positions: p.positions, normals: p.normals, indices: p.indices, uvs: p.positions.flatMap((_, i) => i % 3 ? [] : [p.positions[i], p.positions[i + 1]]), box: { min: p.min, max: p.max } });
  }
}

function interior(look, m) {
  const { cx, w, d, top } = look, back = -0.145 - d / 2, front = -0.145 + d / 2;
  // Room-side linings are offset from the existing walls, without closing the cutaway.
  decal(m.inside, cx, (top + 0.12) / 2, back + 0.184, w - 0.36, top - 0.128, '+z');
  for (const s of [-1, 1]) {
    decal(m.inside, cx + s * (w / 2 - 0.184), (top + 0.12) / 2, -0.145, d - 0.18, top - 0.128, s < 0 ? '+x' : '-x');
    decal(m.trim, cx + s * (w / 2 - 0.188), 0.32, -0.145, d - 0.18, 0.38, s < 0 ? '+x' : '-x');
    decal(m.trim, cx + s * (w / 2 + 0.004), 0.32, -0.145, d, 0.38, s < 0 ? '-x' : '+x');
  }
  decal(m.trim, cx, 0.32, back + 0.188, w - 0.36, 0.38, '+z');
  decal(m.trim, cx, 0.32, back - 0.004, w, 0.38, '-z');
  const finish = decal(m.floor, cx, 0.124, -0.145, w - 0.365, d - 0.185, 'up');
  finish.uvs = [0, d / 1.8, w / 1.8, d / 1.8, w / 1.8, 0, 0, 0];
  for (const dx of [-w * 0.31, w * 0.31]) {
    box(m.navy, cx + dx, top - 0.031, back + 0.90, 0.86, 0.062, 0.20);
    box(m.ivory, cx + dx, top - 0.067, back + 0.90, 0.79, 0.010, 0.15);
  }
  return { back, front };
}

function signsAndRoof(look, m) {
  const { cx, w, d, top, index } = look, back = -0.145 - d / 2, roofFront = back + d * 0.48;
  const sx = cx + (index === 0 ? -0.50 : 0.28), sw = index === 0 ? 5.7 : 5.0;
  roundedBox(m.ivory, sx, top - 0.11, roofFront + 0.025, sw, 0.56, 0.085, 0.025, SOFT);
  atlas(m.sign, sx, top - 0.11, roofFront + 0.071, sw - 0.12, 0.48, '+z', index, 1, 4);
  for (const dx of [-sw * 0.39, sw * 0.39]) {
    box(m.navy, sx + dx, top + 0.03, roofFront - 0.015, 0.055, 0.23, 0.09);
    box(m.navy, sx + dx, top + 0.135, roofFront + 0.045, 0.24, 0.055, 0.17);
    box(m.butter, sx + dx, top + 0.103, roofFront + 0.090, 0.18, 0.008, 0.065);
  }
  // The original glazed lantern remains a clean, flat green volume.
  const lanternW = w * 0.45, lanternD = d * 0.36, lanternZ = back + d * 0.24;
  for (const s of [-1, 1]) for (const dx of [-lanternW / 2 + 0.025, 0, lanternW / 2 - 0.025]) box(m.ivory, cx + dx, top + 0.375, lanternZ + s * (lanternD / 2 + 0.009), 0.025, 0.45, 0.018);
  for (const dx of [-w * 0.37, w * 0.37]) {
    cylinder(m.steel, cx + dx, top + 0.245, back + 0.48, 0.10, 0.19);
    cylinder(m.ivory, cx + dx, top + 0.36, back + 0.48, 0.14, 0.04);
  }
  cylinder(m.navy, cx, top + 0.015, back - 0.036, 0.031, w, { axis: 'x' });
  for (const dx of [-w / 2 + 0.20, w / 2 - 0.20]) {
    const x = cx + dx, z = back - 0.04;
    cylinder(m.navy, x, (top + 0.015 + 0.18) / 2, z, 0.025, top + 0.015 - 0.18);
    for (const y of [0.55, top - 0.40]) box(m.steel, x, y, back - 0.015, 0.075, 0.045, 0.05);
  }
}

function windowsAndAc(look, m) {
  const { cx, w, d, top } = look, back = -0.145 - d / 2, y = top > 4 ? 2.62 : 2.015;
  for (const dx of [-w * 0.23, 0, w * 0.23]) {
    const x = cx + dx, z = back + 0.195;
    // Connect the original projecting outer window frames to their wall.
    box(m.ivory, x, y, back - 0.016, 0.83, 0.73, 0.04);
    box(m.glass, x, y, z, 0.70, 0.60, 0.012);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, y, z + 0.014, 0.065, 0.73, 0.035);
      box(m.ivory, x, y + s * 0.3325, z + 0.014, 0.70, 0.065, 0.035);
    }
    box(m.ivory, x, y, z + 0.037, 0.026, 0.60, 0.014);
    box(m.ivory, x, y - 0.370, z + 0.05, 0.91, 0.07, 0.17);
    box(m.clay, x + 0.21, y - 0.28, z + 0.09, 0.16, 0.11, 0.13);
    box(m.sage, x + 0.21, y - 0.16, z + 0.09, 0.13, 0.14, 0.11);
    for (const [i, mat] of [[0, m.trim], [1, m.accent]]) box(mat, x - 0.23 + i * 0.09, y - 0.23, z + 0.085, 0.065, 0.21, 0.10);
  }
  const x = cx + w * 0.395, z = back - 0.100;
  roundedBox(m.ivory, x, 1.38, z, 0.73, 0.48, 0.18, 0.025, SOFT);
  atlas(m.labels, x + 0.15, 1.38, z - 0.094, 0.35, 0.35, '-z', 14);
  for (let i = 0; i < 5; i++) box(m.steel, x - 0.23, 1.24 + i * 0.06, z - 0.096, 0.19, 0.018, 0.012);
  for (const dx of [-0.24, 0.24]) {
    box(m.navy, x + dx, 1.118, back - 0.10, 0.045, 0.045, 0.20);
    box(m.navy, x + dx, 1.17, back - 0.014, 0.045, 0.15, 0.028);
  }
  pipe(m.ivory, [x - 0.36, 1.45, back - 0.12], [x - 0.48, 1.45, back - 0.12], 0.016);
  pipe(m.ivory, [x - 0.48, 0.30, back - 0.12], [x - 0.48, 1.45, back - 0.12], 0.016);
}

function entrance(row, look, m) {
  const x = row.entrance.x, front = -0.145 + look.d / 2, face = front + 0.15;
  // The catalog point is the approach outside the step. Preserve the source door
  // on that same x axis, facing +z, instead of extending the measured footprint.
  box(m.glass, x, 1.15, face + 0.006, 0.59, 0.48, 0.014);
  for (const s of [-1, 1]) {
    box(m.ivory, x + s * 0.307, 1.15, face + 0.020, 0.025, 0.53, 0.018);
    box(m.ivory, x, 1.15 + s * 0.252, face + 0.020, 0.59, 0.025, 0.018);
  }
  box(m.steel, x, 0.83, face + 0.032, 0.52, 0.035, 0.027);
  for (const dx of [-0.23, 0.23]) box(m.steel, x + dx, 0.83, face + 0.017, 0.023, 0.04, 0.03);
  atlas(m.labels, x - 0.19, 0.60, face + 0.030, 0.23, 0.15, '+z', 4);
  atlas(m.labels, x + 0.30, 1.48, face + 0.030, 0.22, 0.15, '+z', look.index);
  for (const dx of [-0.46, 0.46]) {
    box(m.navy, x + dx, 1.65, front + 0.04, 0.042, 0.10, 0.10);
    box(m.navy, x + dx, 1.689, front + 0.13, 0.042, 0.025, 0.26);
  }
  box(m.navy, x - 0.24, 1.625, face + 0.025, 0.15, 0.07, 0.12);
  box(m.butter, x - 0.24, 1.584, face + 0.055, 0.11, 0.012, 0.05);
  // A thin striped fabric finish follows the existing little door canopy.
  for (const dx of [-0.50, -0.25, 0, 0.25, 0.50]) box(m.trim, x + dx, 1.8035, front + 0.19, 0.11, 0.007, 0.47);
  box(m.butter, x, 0.052, row.d / 2 - 0.13, 1.05, 0.014, 0.21);
  for (const dx of [-0.38, -0.19, 0, 0.19, 0.38]) box(m.ivory, x + dx, 0.061, row.d / 2 - 0.13, 0.035, 0.004, 0.16);
}

function plant(m, x, z, floor = 0.125, scale = 1) {
  cylinder(m.clay, x, floor + 0.14 * scale, z, 0.18 * scale, 0.28 * scale);
  cylinder(m.ivory, x, floor + 0.275 * scale, z, 0.19 * scale, 0.04 * scale);
  cylinder(m.sage, x, floor + 0.48 * scale, z, 0.14 * scale, 0.35 * scale, { seg: 6 });
  roundedBox(m.mint, x + 0.10 * scale, floor + 0.47 * scale, z, 0.19 * scale, 0.23 * scale, 0.17 * scale, 0.07 * scale, SOFT);
}

function bench(m, x, z) {
  for (const dz of [-0.14, 0, 0.14]) box(m.wood, x, 0.59, z + dz, 1.30, 0.055, 0.115, { uv: 0.8 });
  for (const y of [0.83, 1.00]) box(m.wood, x, y, z - 0.19, 1.30, 0.12, 0.055, { uv: 0.8 });
  for (const dx of [-0.48, 0.48]) {
    box(m.navy, x + dx, 0.35, z, 0.065, 0.46, 0.34);
    box(m.navy, x + dx, 0.80, z - 0.19, 0.045, 0.47, 0.05);
  }
}

function bin(m, x, z) {
  roundedBox(m.accent, x, 0.40, z, 0.36, 0.56, 0.34, 0.025, SOFT);
  box(m.ivory, x, 0.698, z, 0.39, 0.055, 0.37);
  box(m.navy, x, 0.732, z, 0.21, 0.012, 0.12);
  atlas(m.labels, x, 0.44, z + 0.174, 0.23, 0.18, '+z', 5);
}

function information(look, m) {
  const x = look.cx + (look.index === 0 ? 0.50 : 0.75), z = -0.145 - look.d / 2 + 0.22;
  roundedBox(m.accent, x, 1.12, z, 0.94, 0.94, 0.08, 0.02, SOFT);
  atlas(m.labels, x, 1.19, z + 0.045, 0.77, 0.69, '+z', 12);
  atlas(m.labels, x, 0.74, z + 0.045, 0.70, 0.15, '+z', 6);
  const cx = look.cx + look.w * 0.37;
  cylinder(m.navy, cx, look.top - 0.72, z - 0.0125, 0.22, 0.055, { axis: 'z', seg: 12 });
  atlas(m.labels, cx, look.top - 0.72, z + 0.019, 0.38, 0.38, '+z', 13);
}

function sideDetails(look, m) {
  const right = look.cx + look.w / 2, left = look.cx - look.w / 2;
  // These slim wall-mounted panels fit beneath the existing 9 cm roof overhang.
  roundedBox(m.ivory, right + 0.027, 1.88, 0.05, 0.054, 0.96, 0.73, 0.018, SOFT);
  const icon = look.index === 3 ? 15 : 8 + look.index;
  atlas(m.labels, right + 0.058, 2.01, 0.05, 0.59, 0.59, '+x', icon);
  atlas(m.labels, right + 0.058, 1.57, 0.05, 0.60, 0.17, '+x', look.index === 3 ? 7 : 6);
  roundedBox(m.ivory, left - 0.027, 1.12, 0.16, 0.054, 0.72, 0.94, 0.018, SOFT);
  for (let i = 0; i < 6; i++) box(m.accent, left - 0.060, 0.91 + i * 0.085, 0.16, 0.014, 0.035, 0.76);
  for (const dz of [-0.39, 0.39]) box(m.steel, left - 0.059, 1.12, 0.16 + dz, 0.012, 0.62, 0.022);
}

function bicycle(m, x, z, floor) {
  const y = floor + 0.285;
  for (const dx of [-0.46, 0.46]) {
    ring(m.charcoal, x + dx, y, z, 0.26, 0.025);
    ring(m.steel, x + dx, y, z + 0.004, 0.225, 0.010);
    for (const a of [0, Math.PI / 2]) pipe(m.steel, [x + dx - Math.cos(a) * 0.22, y - Math.sin(a) * 0.22, z], [x + dx + Math.cos(a) * 0.22, y + Math.sin(a) * 0.22, z], 0.007);
  }
  const left = [x - 0.46, y, z], middle = [x - 0.06, y + 0.03, z], saddle = [x - 0.17, y + 0.46, z], head = [x + 0.30, y + 0.43, z], right = [x + 0.46, y, z];
  for (const [a, b] of [[left, middle], [left, saddle], [middle, saddle], [saddle, head], [middle, head], [head, right]]) pipe(m.accent, a, b, 0.018);
  box(m.charcoal, x - 0.17, y + 0.51, z, 0.24, 0.055, 0.15);
  pipe(m.steel, head, [x + 0.31, y + 0.63, z], 0.017);
  pipe(m.navy, [x + 0.31, y + 0.63, z - 0.16], [x + 0.31, y + 0.63, z + 0.16], 0.022);
  box(m.steel, x - 0.06, y + 0.03, z + 0.06, 0.08, 0.04, 0.21);
}

function bikeLift(m) {
  // Original tall four-post lift, cap and platform stay untouched.
  bicycle(m, 3.4667, 0.48, 0.899);
  for (const x of [2.4592, 4.4742]) {
    box(m.butter, x, 0.35, 1.175, 0.145, 0.38, 0.020);
    box(m.steel, x, 1.27, 1.186, 0.15, 0.27, 0.05);
    cylinder(m.mint, x, 1.31, 1.217, 0.032, 0.015, { axis: 'z' });
    cylinder(m.clay, x, 1.22, 1.217, 0.027, 0.015, { axis: 'z' });
  }
  box(m.butter, 3.4667, 0.907, 0.982, 1.63, 0.015, 0.075);
  atlas(m.labels, 3.4667, 3.814, 1.222, 0.30, 0.15, '+z', 8);
  // Timber work surface and repair tray on the original low left platform.
  box(m.wood, -3.3781, 0.813, 0.00875, 3.30, 0.015, 1.75, { uv: 1.0 });
  box(m.accent, -3.3781, 0.65, 0.948, 1.12, 0.23, 0.025);
  atlas(m.labels, -3.3781, 0.65, 0.964, 0.29, 0.21, '+z', 8);
  box(m.navy, -2.32, 0.88, 0.30, 0.50, 0.12, 0.28);
  pipe(m.steel, [-2.50, 0.945, 0.30], [-2.16, 0.945, 0.30], 0.015);
  for (const x of [-0.55, 0.20]) {
    pipe(m.steel, [x - 0.22, 0.13, 1.13], [x - 0.22, 0.72, 1.13], 0.026);
    pipe(m.steel, [x + 0.22, 0.13, 1.13], [x + 0.22, 0.72, 1.13], 0.026);
    pipe(m.steel, [x - 0.22, 0.72, 1.13], [x + 0.22, 0.72, 1.13], 0.026);
  }
}

function inclinedLift(m) {
  // A compact car sits over the original exposed rail bed. Its panes keep the
  // original green glass colour, and the track remains visible at both ends.
  const x = -2.621, z = -0.67;
  box(m.accent, x, 0.41, z, 0.94, 0.14, 1.02);
  box(m.glass, x, 0.98, z, 0.84, 0.98, 0.87);
  for (const dx of [-0.43, 0.43]) for (const dz of [-0.45, 0.45]) box(m.ivory, x + dx, 0.99, z + dz, 0.04, 1.02, 0.04);
  box(m.trim, x, 1.525, z, 0.98, 0.07, 1.04);
  box(m.ivory, x, 0.82, z + 0.455, 0.85, 0.035, 0.018);
  atlas(m.labels, x, 1.16, z + 0.456, 0.31, 0.31, '+z', 9);
  for (const x of [-3.21, -2.032]) for (const z of [-1.65, 1.60]) box(m.butter, x, 0.348, z, 0.12, 0.015, 0.20);
  box(m.accent, -1.536, 0.709, 0.005, 0.33, 0.025, 0.84);
  atlas(m.labels, -1.536, 0.44, 0.474, 0.22, 0.22, '+z', 9);
  // Refine the separate right-hand platform without joining it to the wall.
  box(m.wood, 1.7996, 0.814, 0.315, 3.30, 0.016, 1.75, { uv: 1 });
  box(m.butter, 1.7996, 0.828, 1.15, 2.99, 0.012, 0.06);
  for (const x of [0.4046, 3.1946]) box(m.ivory, x, 1.39, 1.1675, 0.055, 0.58, 0.055);
}

function escalator(m) {
  for (let i = 0; i < 10; i++) {
    const z = 0.0275 - i * 0.2015, y = 0.341 + i * 0.31;
    box(m.butter, -2.6784, y + 0.006, z + 0.087, 1.16, 0.012, 0.055);
    for (const dx of [-0.36, 0, 0.36]) box(m.steel, -2.6784 + dx, y + 0.005, z - 0.025, 0.018, 0.009, 0.16);
  }
  box(m.steel, -2.6784, 0.14, 0.36, 1.24, 0.028, 0.40);
  for (let i = 0; i < 6; i++) box(m.butter, -3.16 + i * 0.19, 0.158, 0.37, 0.08, 0.008, 0.30);
  box(m.navy, -1.90, 0.60, 0.37, 0.10, 0.95, 0.12);
  box(m.trim, -1.90, 1.10, 0.37, 0.25, 0.12, 0.20);
  atlas(m.labels, -1.90, 1.105, 0.475, 0.17, 0.10, '+z', 10);
  cylinder(m.clay, -1.90, 0.90, 0.438, 0.035, 0.015, { axis: 'z' });
  // Small attendant's workstation fits in the otherwise empty right-hand room.
  const x = 1.57, z = -0.80;
  roundedBox(m.wood, x, 0.91, z, 1.13, 0.09, 0.59, 0.02, { ...SOFT, uv: 0.8 });
  for (const dx of [-0.46, 0.46]) box(m.accent, x + dx, 0.515, z, 0.065, 0.70, 0.44);
  box(m.navy, x, 1.22, z - 0.14, 0.58, 0.39, 0.07);
  box(m.navy, x, 0.99, z - 0.14, 0.08, 0.13, 0.08);
  atlas(m.labels, x, 1.22, z - 0.100, 0.51, 0.31, '+z', 11);
  box(m.steel, x, 0.965, z + 0.17, 0.47, 0.025, 0.17);
  roundedBox(m.trim, x, 0.57, z + 0.64, 0.43, 0.09, 0.40, 0.035, SOFT);
  box(m.navy, x, 0.325, z + 0.64, 0.07, 0.40, 0.07);
  box(m.navy, x, 0.15, z + 0.64, 0.39, 0.05, 0.34);
}

function machineRoom(m) {
  // Keep the original basin, three cylinders, louvred cabinet and outboard drive arm.
  for (const x of [-3.82, -1.35]) box(m.steel, x, 0.803, 0.0275, 0.08, 0.10, 0.20);
  box(m.butter, -2.5823, 0.768, 1.035, 2.42, 0.016, 0.16);
  for (const x of [1.9313, 2.5513, 3.1713]) {
    cylinder(m.steel, x, 2.47, 0.384, 0.16, 0.025, { seg: 10 });
    cylinder(m.accent, x, 2.08, 0.384, 0.158, 0.05, { seg: 10 });
  }
  ring(m.clay, 2.5513, 1.02, 1.104, 0.38, 0.052);
  cylinder(m.steel, 2.5513, 1.02, 1.11, 0.095, 0.10, { axis: 'z', seg: 10 });
  for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) pipe(m.steel, [2.5513 - Math.cos(a) * 0.33, 1.02 - Math.sin(a) * 0.33, 1.12], [2.5513 + Math.cos(a) * 0.33, 1.02 + Math.sin(a) * 0.33, 1.12], 0.025);
  atlas(m.labels, 2.5513, 1.68, 1.012, 0.33, 0.25, '+z', 15);
  // Wall-mounted controls with conduit, indicator lights and a service clipboard.
  roundedBox(m.ivory, 0.06, 1.48, -2.19, 0.80, 1.05, 0.14, 0.025, SOFT);
  atlas(m.labels, 0.06, 1.66, -2.115, 0.59, 0.35, '+z', 11);
  for (const [dx, mat] of [[-0.23, m.mint], [0, m.butter], [0.23, m.clay]]) cylinder(mat, 0.06 + dx, 1.25, -2.104, 0.038, 0.025, { axis: 'z' });
  pipe(m.steel, [0.06, 2.005, -2.19], [0.06, 3.15, -2.19], 0.018);
  pipe(m.steel, [0.06, 3.15, -2.19], [2.5513, 3.15, -2.19], 0.018);
  pipe(m.steel, [2.5513, 1.86, -2.19], [2.5513, 3.15, -2.19], 0.018);
  pipe(m.steel, [2.5513, 1.86, -2.19], [2.5513, 1.86, -0.22], 0.018);
  for (const x of [0.06, 2.5513]) box(m.steel, x, 2.70, -2.2275, 0.055, 0.04, 0.075);
  box(m.clay, -0.72, 1.67, -2.249, 0.47, 0.43, 0.032);
  atlas(m.labels, -0.72, 1.67, -2.229, 0.43, 0.39, '+z', 7);
}

function finishEnvelope(row) {
  // Snap the source's five-decimal export to the catalog, including the 0.03 mm
  // rail-height rounding on 425. This never stretches details by a visible amount.
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.decal) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [row.w, row.h, row.d], scales = target.map((v, k) => v / (max[k] - min[k]));
  if (scales.some(v => Math.abs(v - 1) > 0.0001)) throw Error('Detail extends outside original building envelope: ' + scales.join(', '));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) { const k = i % 3; p.positions[i] = (p.positions[i] - min[k]) * scales[k] - (k === 1 ? 0 : target[k] / 2); }
    for (let k = 0; k < 3; k++) for (const side of ['min', 'max']) p.box[side][k] = (p.box[side][k] - min[k]) * scales[k] - (k === 1 ? 0 : target[k] / 2);
  }
}

export default async function make(row) {
  const look = LOOKS[row.short];
  if (!look) throw Error('Not a bld050 building: ' + row.short);
  const m = registry(look);
  preserveSource(row, look, m);
  const { front } = interior(look, m);
  signsAndRoof(look, m); windowsAndAc(look, m); entrance(row, look, m); information(look, m); sideDetails(look, m);
  if (look.index === 0) bikeLift(m);
  if (look.index === 1) inclinedLift(m);
  if (look.index === 2) escalator(m);
  if (look.index === 3) machineRoom(m);
  const bx = look.cx + (look.index === 0 ? 0.55 : 1.32);
  bench(m, bx, front - 0.36);
  bin(m, look.cx + look.w / 2 - 0.51, front - 0.30);
  plant(m, row.entrance.x + 0.94, front - 0.15, 0.124, 0.88);
  plant(m, look.cx + look.w / 2 - 0.43, -1.17, 0.124, 0.85);
  finishEnvelope(row);
  return { materials: m.materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
