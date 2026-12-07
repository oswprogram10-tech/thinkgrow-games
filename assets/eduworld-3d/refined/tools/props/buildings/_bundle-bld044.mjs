// Four open transport dioramas. Dimensions and landmark coordinates were measured
// from the originals; the missing front wall and uncovered front roof stay open.
import { allParts, box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, woodTexture, drawing } from '../../style.mjs';

// Mixing the shared navy and teal reproduces the original blue-teal roof paint.
const ROOF = P.navy.map((v, i) => v * 0.45 + P.teal[i] * 0.55);
const LOOKS = {
  control: { cx: 0, back: -2.5885, accent: P.teal, roof: ROOF, trim: P.mint, index: 0 },
  workshop: { cx: 0.0817, back: -2.445, accent: P.clay, roof: ROOF, trim: P.peach, index: 1 },
  deicing: { cx: 0.1592, back: -2.445, accent: P.teal, roof: ROOF, trim: P.sky, index: 2 },
  recovery: { cx: 0.0677, back: -2.445, accent: P.teal, roof: ROOF, trim: P.sage, index: 3 },
};
const rgb = c => [...c.map(v => v / 255), 1];
const linearRgb = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const css = c => `rgb(${c.join(',')})`;
const SOFT = { seg: 1, res: 10 };
const CYL = { seg: 10, res: 10 };

// The kit's z-axis coordinate swap reverses winding. Correct it only here so
// spray arms, camera lenses and fan grilles have their outer faces visible.
function cylinder(material, x, y, z, radius, length, options = {}) {
  const part = kitCylinder(material, x, y, z, radius, length, options);
  if (options.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// A flat-shaded annular band, with a real hole, used for equipment wheels and
// pipe collars. Unlike a filled cylinder it leaves the original openings visible.
function ring(material, x, y, z, outer, inner, length, axis = 'y', segments = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  const place = (a, b, c) => axis === 'z' ? [a, c, b] : [a, b, c];
  const quad = (points, normal) => {
    const base = positions.length / 3;
    for (let i = 0; i < 4; i++) {
      const p = place(...points[i]), n = place(...normal);
      positions.push(x + p[0], y + p[1], z + p[2]);
      normals.push(...n); uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < segments; i++) {
    const a = i * 2 * Math.PI / segments, b = (i + 1) * 2 * Math.PI / segments;
    const at = (r, angle, h) => [r * Math.cos(angle), h, r * Math.sin(angle)];
    const mid = (a + b) / 2;
    quad([at(outer, a, -length / 2), at(outer, b, -length / 2), at(outer, b, length / 2), at(outer, a, length / 2)], [Math.cos(mid), 0, Math.sin(mid)]);
    quad([at(inner, b, -length / 2), at(inner, a, -length / 2), at(inner, a, length / 2), at(inner, b, length / 2)], [-Math.cos(mid), 0, -Math.sin(mid)]);
    quad([at(inner, a, length / 2), at(outer, a, length / 2), at(outer, b, length / 2), at(inner, b, length / 2)], [0, 1, 0]);
    quad([at(inner, b, -length / 2), at(outer, b, -length / 2), at(outer, a, -length / 2), at(inner, a, -length / 2)], [0, -1, 0]);
  }
  // The coordinate swap reverses winding for an annulus facing z.
  if (axis === 'y') for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

function pipe(material, a, b, radius = 0.028, segments = 8) {
  const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v);
  const part = cylinder(material, ...a.map((n, i) => (n + b[i]) / 2), radius, len, { axis: 'y', seg: segments, res: 10 });
  const positions = part.positions, normals = part.normals;
  const y = v.map(n => n / len), ref = Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let x = [y[1] * ref[2] - y[2] * ref[1], y[2] * ref[0] - y[0] * ref[2], y[0] * ref[1] - y[1] * ref[0]];
  const xl = Math.hypot(...x); x = x.map(n => n / xl);
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const mid = a.map((n, i) => (n + b[i]) / 2);
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.slice(i, i + 3).map((n, k) => n - mid[k]), n = normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      positions[i + k] = mid[k] + p[0] * x[k] + p[1] * y[k] + p[2] * z[k];
      normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k];
    }
  }
  part.box = bounds(positions); return part;
}

function atlas(material, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const part = decal(material, x, y, z, w, h, facing);
  const left = (index % cols + 0.015) / cols, right = (index % cols + 0.985) / cols;
  const top = (Math.floor(index / cols) + 0.015) / rows, bottom = (Math.floor(index / cols) + 0.985) / rows;
  part.uvs = [left, bottom, right, bottom, right, top, left, top];
  return part;
}

let textureCache;
async function sharedTextures() {
  if (textureCache) return textureCache;
  const names = ['자율주행차 시험관제소', '교통약자 특장차 정비동', '항공기 제빙 패드', '제빙액 회수 처리동'];
  const descriptions = ['자율주행 · 시험운행 관제', '이동의 자유를 위한 정비', '안전한 비행을 준비합니다', '깨끗하게 회수하고 다시 사용'];
  const colors = [P.teal, P.navy, P.teal, P.teal];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${css(colors[i])}"/><rect x="4" y="4" width="504" height="56" rx="5" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/><text x="256" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${css(P.ivory)}">${name}</text><text x="256" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${css(P.ivory)}">${descriptions[i]}</text></g>`).join('')}</svg>`, 512, 256);
  const labels = ['44-1', '44-2', '44-3', '44-4', '운영중', '안전제일', '재활용', '보호구 착용', '', '', '', '', '정비중', '회수조', '급수', '제빙'];
  const icon = i => {
    if (i === 8) return `<rect x="5" y="5" width="54" height="54" rx="3" fill="${css(P.navy)}"/><path d="M12 45 L24 45 24 20 51 20 M13 33 H50 M37 10 V54" fill="none" stroke="${css(P.sky)}" stroke-width="3"/><circle cx="37" cy="33" r="6" fill="${css(P.butter)}"/>`;
    if (i === 9) return `<rect x="5" y="5" width="54" height="54" rx="3" fill="${css(P.navy)}"/><path d="M13 36 H25 V22 H44 V45 H53 M25 36 V49" fill="none" stroke="${css(P.mint)}" stroke-width="3"/><circle cx="13" cy="36" r="5" fill="${css(P.sky)}"/><rect x="34" y="14" width="17" height="20" rx="3" fill="${css(P.mint)}"/>`;
    if (i === 10) return `<path d="M30 5 H34 L37 26 57 37 V42 L36 37 35 53 43 58 V61 L32 58 21 61 V58 L29 53 28 37 7 42 V37 L27 26Z" fill="${css(P.ivory)}"/><path d="M8 12 V7 H18 M46 7 H56 V17 M56 47 V57 H46 M18 57 H8 V47" fill="none" stroke="${css(P.butter)}" stroke-width="2"/>`;
    if (i === 11) return `<circle cx="32" cy="32" r="24" fill="${css(P.ivory)}" stroke="${css(P.navy)}" stroke-width="3"/><path d="M32 15 V32 L45 38" fill="none" stroke="${css(P.navy)}" stroke-width="4"/><circle cx="32" cy="32" r="3" fill="${css(P.clay)}"/>`;
    if (i === 12) return `<rect x="3" y="3" width="58" height="58" rx="5" fill="${css(P.navy)}"/><circle cx="28" cy="13" r="5" fill="${css(P.ivory)}"/><path d="M27 23 L29 36 H42 L49 48 M28 27 H39 M22 31 A13 13 0 1 0 40 43" fill="none" stroke="${css(P.ivory)}" stroke-width="4" stroke-linecap="round"/><text x="32" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${css(P.ivory)}">정비중</text>`;
    return `<rect x="3" y="5" width="58" height="54" rx="5" fill="${css(i < 4 ? P.navy : P.ivory)}" stroke="${css(P.teal)}" stroke-width="2"/><text x="32" y="37" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${labels[i].length > 4 ? 11 : 15}" fill="${css(i < 4 ? P.ivory : P.navy)}">${labels[i]}</text>`;
  };
  const labelsTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.teal)}"/>${labels.map((_, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${icon(i)}</g>`).join('')}</svg>`, 256, 256);
  textureCache = [signs, labelsTexture, await concreteTexture(P.sand, { size: 128, seed: 144 }), await woodTexture('oak', { size: 128, marks: false })];
  return textureCache;
}

function registry(look) {
  const materials = [], id = {};
  const add = (key, color) => { id[key] = materials.push({ name: key, color: rgb(color) }) - 1; };
  add('wall', P.sand); add('inside', P.cream); add('ivory', P.ivory);
  add('accent', look.accent); add('trim', look.trim);
  // glTF factors are linear: keep the measured blue cast of the source roofs.
  id.roof = materials.push({ name: 'Original blue-teal roof paint', color: linearRgb(look.roof) }) - 1;
  add('navy', P.navy); add('mint', P.mint); add('butter', P.butter);
  add('clay', P.clay); add('steel', P.steel); add('charcoal', P.charcoal);
  add('sage', P.sage); add('peach', P.peach);
  // Original glazing colour, kept as a clean opaque pane (all source alpha = 1).
  id.glass = materials.push({ name: 'Original flat green glass', color: [0.347, 0.624, 0.558, 1] }) - 1;
  for (const [key, texture] of [['sign', 0], ['labels', 1], ['paving', 2], ['wood', 3]]) id[key] = materials.push({ name: key, texture }) - 1;
  return { materials, ...id };
}

// The shallow elliptical barrel is open at both ends, as in the source. Its
// original 12-segment outline is retained; the added underside gives a real edge.
function barrel(material, cx, back, thickness = 0.05) {
  const positions = [], normals = [], uvs = [], indices = [];
  const front = back + 2.208;
  const quad = (p, n) => {
    const base = positions.length / 3;
    p.forEach((v, i) => { positions.push(...v); normals.push(...n); uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); });
    indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
    const x0 = cx + 3.6 * Math.cos(a), x1 = cx + 3.6 * Math.cos(b);
    const y0 = 3 + 0.75 * Math.sin(a), y1 = 3 + 0.75 * Math.sin(b);
    const n = [Math.cos((a + b) / 2) * 0.75, Math.sin((a + b) / 2) * 3.6, 0], len = Math.hypot(...n);
    quad([[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]], n.map(v => v / len));
    quad([[x1, y1 - thickness, back], [x1, y1 - thickness, front], [x0, y0 - thickness, front], [x0, y0 - thickness, back]], n.map(v => -v / len));
    quad([[x0, y0, front], [x0, y0 - thickness, front], [x1, y1 - thickness, front], [x1, y1, front]], [0, 0, 1]);
    quad([[x1, y1, back], [x1, y1 - thickness, back], [x0, y0 - thickness, back], [x0, y0, back]], [0, 0, -1]);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
}

function sign(m, look, x, y, z, w = 4.3, h = 0.43) {
  roundedBox(m.ivory, x, y, z, w + 0.10, h + 0.08, 0.09, 0.025, SOFT);
  atlas(m.sign, x, y, z + 0.048, w, h, '+z', look.index, 1, 4);
}

function hall(row, look, m, type) {
  const { cx, back } = look, front = back + 4.6;
  box(m.paving, cx, 0.06, back + 2.3, 7.2, 0.12, 4.6, { uv: 2 });
  // Separate height bands avoid coplanar overlays on the big flat walls.
  for (const [mat, y, h] of [[m.trim, 0.2775, 0.315], [m.wall, 1.7475, 2.625], [m.ivory, 3.09, 0.06]]) {
    box(mat, cx, y, back + 0.09, 7.2, h, 0.18, { res: mat === m.wall ? 1.2 : 0 });
    for (const side of [-1, 1]) box(mat, cx + side * 3.51, y, back + 2.3, 0.18, h, 4.6, { res: mat === m.wall ? 1.2 : 0 });
  }
  decal(m.inside, cx, 1.65, back + 0.184, 6.84, 2.94, '+z');
  for (const side of [-1, 1]) {
    decal(m.inside, cx + side * 3.416, 1.65, back + 2.39, 4.41, 2.94, side < 0 ? '+x' : '-x');
    decal(m.trim, cx + side * 3.412, 0.2775, back + 2.39, 4.40, 0.315, side < 0 ? '+x' : '-x');
  }
  decal(m.trim, cx, 0.2775, back + 0.188, 6.84, 0.315, '+z');
  if (type === 'workshop' || type === 'deicing') barrel(m.roof, cx, back);
  else {
    box(m.roof, cx, 3.195, back + 1.104, 7.38, 0.15, 2.208);
    box(m.glass, cx, 3.495, back + 1.104, 3.24, 0.45, 1.656);
    box(m.ivory, cx, 3.78, back + 1.104, 3.6, 0.12, 1.8768);
    for (const x of [-1.59, -0.54, 0.54, 1.59]) {
      box(m.ivory, cx + x, 3.495, back + 1.936, 0.035, 0.45, 0.026);
      box(m.ivory, cx + x, 3.495, back + 0.272, 0.035, 0.45, 0.026);
    }
  }
  const roofEdge = back + 2.208;
  sign(m, look, cx, 2.995, roofEdge + 0.048, 4.65, 0.44);
  if (type === 'workshop' || type === 'deicing') {
    for (const x of [-2.12, 2.12]) pipe(m.steel, [cx + x, 3.245, roofEdge + 0.012], [cx + x, 3.548, roofEdge + 0.012], 0.022);
  }
  // Interior strip lights, directly fixed to the underside of the existing roof.
  for (const x of [-2.4, 2.4]) {
    const curved = type === 'workshop' || type === 'deicing';
    const y = curved ? 3.45 : 3.145;
    box(m.navy, cx + x, y - 0.065, back + 1.2, 0.82, 0.08, 0.17);
    box(m.ivory, cx + x, y - 0.109, back + 1.2, 0.74, 0.015, 0.13);
    if (curved) pipe(m.steel, [cx + x, y - 0.025, back + 1.2], [cx + x, 3.509, back + 1.2], 0.022);
  }
  return { front, roofEdge };
}

function windows(m, look) {
  const { cx, back } = look;
  for (const dx of [-1.656, 0, 1.656]) {
    const x = cx + dx, z = back - 0.115;
    // Original .83 x .73 frame, .035 muntins, .70 x .60 glazing and .92 sill.
    box(m.glass, x, 2.015, z - 0.002, 0.70, 0.60, 0.036);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, 2.015, z + 0.045, 0.065, 0.73, 0.075);
      box(m.ivory, x, 2.015 + s * 0.3325, z + 0.045, 0.70, 0.065, 0.075);
    }
    box(m.ivory, x, 2.015, z - 0.028, 0.035, 0.60, 0.024);
    box(m.ivory, x, 1.9675, z - 0.028, 0.70, 0.035, 0.024);
    box(m.ivory, x, 1.645, back - 0.13, 0.92, 0.07, 0.19);
    // Narrow blind edges are recessed behind the projecting muntins.
    for (const s of [-1, 1]) box(m.trim, x + s * 0.301, 2.035, z - 0.022, 0.052, 0.51, 0.007);
    box(m.wood, x + 0.19, 1.718, back - 0.144, 0.20, 0.076, 0.09);
    box(m.sage, x + 0.19, 1.798, back - 0.144, 0.12, 0.086, 0.064);
    // Matching indoor frame: the glazing remains flat, in the original green.
    box(m.glass, x, 2.015, back + 0.198, 0.70, 0.60, 0.014);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, 2.015, back + 0.209, 0.065, 0.73, 0.045);
      box(m.ivory, x, 2.015 + s * 0.3325, back + 0.209, 0.70, 0.065, 0.045);
    }
    box(m.ivory, x, 2.015, back + 0.224, 0.035, 0.60, 0.024);
    box(m.ivory, x, 1.9675, back + 0.224, 0.70, 0.035, 0.024);
  }
}

function entrance(row, look, m) {
  const x = row.entrance.x;
  // These three catalog walk points lie .075 m outside the bounding box. Keep
  // the corresponding threshold on the front edge, preserving centered bounds.
  const z = Math.min(row.entrance.z, row.d / 2 - 0.050);
  box(m.paving, x, 0.0225, row.d / 2 - 0.275, 1.5, 0.045, 0.55);
  box(m.ivory, x, 0.81, z - 0.075, 1.01, 1.62, 0.08);
  roundedBox(m.accent, x, 0.80, z - 0.014, 0.85, 1.50, 0.042, 0.016, SOFT);
  box(m.glass, x, 1.10, z + 0.010, 0.61, 0.55, 0.009);
  for (const side of [-1, 1]) {
    box(m.ivory, x + side * 0.331, 1.10, z + 0.020, 0.024, 0.59, 0.016);
    box(m.ivory, x, 1.10 + side * 0.284, z + 0.020, 0.64, 0.020, 0.016);
  }
  for (const dx of [-0.25, 0, 0.25]) box(m.butter, x + dx, 0.425, z + 0.012, 0.018, 0.54, 0.012);
  box(m.steel, x + 0.28, 0.80, z + 0.034, 0.038, 0.25, 0.028);
  for (const y of [0.70, 0.90]) box(m.steel, x + 0.28, y, z + 0.023, 0.028, 0.025, 0.024);
  const canopyZ = Math.min(z - 0.12, row.d / 2 - 0.26);
  roundedBox(m.roof, x, 1.75, canopyZ, 1.35, 0.10, 0.50, 0.022, SOFT);
  for (const dx of [-0.48, 0.48]) box(m.navy, x + dx, 1.663, canopyZ - 0.15, 0.045, 0.12, 0.21);
  // Alternating pale stripes sit above the awning, away from its base plane.
  for (const dx of [-0.48, 0, 0.48]) box(m.trim, x + dx, 1.804, canopyZ, 0.19, 0.007, 0.45);
  box(m.navy, x - 0.29, 1.59, z - 0.014, 0.16, 0.07, 0.12);
  box(m.butter, x - 0.29, 1.566, z + 0.027, 0.125, 0.025, 0.045);
  atlas(m.labels, x - 0.31, 1.48, z + 0.023, 0.20, 0.13, '+z', look.index);
  atlas(m.labels, x, 1.105, z + 0.023, 0.24, 0.15, '+z', 4);
}

function plant(m, x, z, size = 0.27) {
  cylinder(m.clay, x, 0.12 + size * 0.40, z, size * 0.44, size * 0.8, { seg: 8, res: 10 });
  cylinder(m.inside, x, 0.12 + size * 0.80, z, size * 0.47, 0.035, { seg: 8, res: 10 });
  for (const [dx, dz, h] of [[0, 0, 1.12], [0.08, 0.025, 0.85], [-0.07, -0.04, 0.92]]) {
    const leaf = roundedBox(m.sage, x + dx, 0.12 + size * (0.8 + h / 2), z + dz, size * 0.37, size * h, size * 0.30, 0.03, SOFT);
    transform(leaf, { rotZ: dx * -100, about: [x, 0.12 + size * 0.8, z] });
  }
}

function serviceDetails(row, look, m) {
  const { cx, back } = look;
  // Wall-mounted rear AC, feet and drain stay within the original sill bounds.
  box(m.ivory, cx + 2.80, 1.15, back - 0.102, 0.67, 0.49, 0.19);
  cylinder(m.navy, cx + 2.82, 1.15, back - 0.201, 0.17, 0.009, { ...CYL, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(m.steel, cx + 2.82, 1.15 + i * 0.053, back - 0.211, 0.30, 0.012, 0.009);
  for (const dx of [-0.23, 0.23]) box(m.navy, cx + 2.80 + dx, 0.87, back - 0.10, 0.045, 0.075, 0.18);
  pipe(m.ivory, [cx + 3.14, 1.07, back - 0.09], [cx + 3.14, 0.20, back - 0.09], 0.021);
  for (const side of [-1, 1]) {
    const x = cx + side * 3.19;
    pipe(m.accent, [x, 0.16, back - 0.068], [x, 3.05, back - 0.068], 0.036);
    for (const y of [0.56, 1.50, 2.50]) box(m.steel, x, y, back - 0.067, 0.11, 0.035, 0.083);
    pipe(m.accent, [x, 3.05, back - 0.068], [x, 3.05, back + 0.14], 0.036);
  }
  // Vent cowls are below the preserved roof's tallest point.
  for (const dx of [-2.65, 2.65]) {
    const barrelRoof = look.index === 1 || look.index === 2;
    const y = barrelRoof ? 3.50 : 3.27;
    cylinder(m.steel, cx + dx, y + 0.07, back + 0.74, 0.10, 0.18, CYL);
    cylinder(m.ivory, cx + dx, y + 0.175, back + 0.74, 0.16, 0.06, CYL);
  }
  // Bench, sorted bins and potted planting live inside the open side of the hall.
  const bx = cx + (look.index === 1 ? -0.25 : look.index === 0 ? 2.06 : 2.37), bz = 1.57;
  const benchRise = look.index === 0 ? 0.097 : 0;
  for (const side of [-1, 1]) box(m.navy, bx + side * 0.49, 0.30 + benchRise, bz, 0.055, 0.36, 0.34);
  for (const dz of [-0.11, 0, 0.11]) box(m.wood, bx, 0.49 + benchRise, bz + dz, 1.15, 0.055, 0.09);
  for (const y of [0.68, 0.83]) box(m.wood, bx, y + benchRise, bz - 0.18, 1.15, 0.11, 0.04);
  for (const dx of [-0.49, 0.49]) box(m.navy, bx + dx, 0.68 + benchRise, bz - 0.18, 0.04, 0.39, 0.04);
  for (const [dx, mat] of [[0, m.trim], [0.42, m.mint]]) {
    roundedBox(mat, cx + 2.53 + dx, 0.43, back + 0.52, 0.32, 0.61, 0.32, 0.025, SOFT);
    box(m.navy, cx + 2.53 + dx, 0.75, back + 0.52, 0.35, 0.055, 0.35);
    box(m.charcoal, cx + 2.53 + dx, 0.65, back + 0.687, 0.19, 0.055, 0.008);
    atlas(m.labels, cx + 2.53 + dx, 0.40, back + 0.686, 0.19, 0.19, '+z', 6);
  }
  plant(m, cx + 3.0, 1.91, 0.24);
  plant(m, cx - 3.01, 1.51, 0.25);
}

function roomDetails(look, m) {
  const { cx, back, index } = look;
  // Wall clock, safety notice, a connected conduit and a small wall shelf.
  const clockZ = back + 0.212;
  box(m.navy, cx + 2.65, 2.37, clockZ, 0.46, 0.46, 0.055);
  atlas(m.labels, cx + 2.65, 2.37, clockZ + 0.030, 0.41, 0.41, '+z', 11);
  box(m.wood, cx - 2.66, 2.10, back + 0.212, 0.76, 0.70, 0.055);
  atlas(m.labels, cx - 2.66, 2.22, back + 0.244, 0.62, 0.28, '+z', 5);
  atlas(m.labels, cx - 2.66, 1.96, back + 0.244, 0.62, 0.19, '+z', 7);
  pipe(m.ivory, [cx + 3.20, 0.44, back + 0.214], [cx + 3.20, 2.80, back + 0.214], 0.024);
  pipe(m.ivory, [cx + 3.20, 2.80, back + 0.214], [cx + 1.5, 2.80, back + 0.214], 0.024);
  box(m.navy, cx + 3.20, 0.73, back + 0.234, 0.13, 0.20, 0.07);
  // Each floor retains its landmark, with a clear service aisle beside it.
  if (index === 0) {
    for (let i = 0; i < 4; i++) box(m.ivory, 0, 0.222, -0.64 + i * 0.20, 0.075, 0.006, 0.105);
    for (const x of [-2.36, 2.36]) for (const z of [-0.59, 2.51]) {
      box(m.butter, x, 0.222, z, 0.38, 0.006, 0.055);
      box(m.butter, x + (x < 0 ? -0.16 : 0.16), 0.222, z + (z < 0 ? 0.16 : -0.16), 0.055, 0.006, 0.35);
    }
  }
  if (index === 1) {
    for (const x of [1.26, 3.30]) box(m.butter, x, 0.125, 0.36, 0.06, 0.008, 2.20);
    for (const z of [-0.72, 1.45]) box(m.butter, 2.28, 0.125, z, 2.10, 0.008, 0.06);
    for (let i = 0; i < 5; i++) box(m.ivory, 0.62, 0.125, -0.95 + i * 0.55, 0.045, 0.008, 0.25);
  }
  if (index === 2) {
    for (const z of [-1.24, 1.64]) box(m.butter, 0.50, 0.142, z, 3.17, 0.008, 0.055);
    for (const x of [-1.10, 2.09]) box(m.butter, x, 0.142, 0.20, 0.055, 0.008, 2.90);
  }
  if (index === 3) {
    for (let i = 0; i < 5; i++) box(m.ivory, 0.10, 0.125, -0.90 + i * 0.56, 0.065, 0.008, 0.26);
    box(m.butter, 1.13, 0.125, -0.30, 1.75, 0.008, 0.055);
  }
}

function control(m, look) {
  const z = 0.9535;
  box(m.roof, 0, 0.186, z, 5.425, 0.062, 3.72);
  ring(m.ivory, 0, 0.239, z, 1.395, 1.3485, 0.044, 'y', 32);
  // Original full-height gantry and its large portrait board.
  box(m.roof, 2.325, 1.9375, -0.1315, 0.2325, 3.875, 0.2325);
  roundedBox(m.ivory, 2.325, 2.945, -0.1315, 1.4725, 1.86, 0.279, 0.022, SOFT);
  atlas(m.labels, 2.325, 2.81, 0.011, 1.19, 1.10, '+z', 8);
  box(m.navy, 2.325, 3.57, 0.014, 1.20, 0.25, 0.02);
  atlas(m.labels, 2.325, 3.57, 0.027, 0.36, 0.22, '+z', 0);
  box(m.mint, 2.325, 2.17, 0.013, 1.13, 0.07, 0.02);
  box(m.navy, 2.88, 3.49, 0.10, 0.25, 0.17, 0.18);
  cylinder(m.glass, 2.88, 3.49, 0.195, 0.048, 0.016, { ...CYL, axis: 'z' });
  // The source's console stays at the left of the circular test pad.
  roundedBox(m.ivory, -2.17, 1.18575, -0.1315, 1.395, 0.1395, 1.054, 0.023, SOFT);
  for (const x of [-2.728, -1.612]) box(m.roof, x, 0.558, -0.1315, 0.1085, 1.116, 0.837);
  box(m.navy, -2.17, 1.61975, -0.4105, 1.1625, 0.6975, 0.124);
  atlas(m.labels, -2.17, 1.581, -0.344, 0.93, 0.465, '+z', 8);
  box(m.steel, -2.17, 1.274, 0.03, 0.64, 0.026, 0.21);
  for (const dx of [-0.20, -0.10, 0, 0.10, 0.20]) box(m.navy, -2.17 + dx, 1.29, 0.045, 0.067, 0.008, 0.08);
  roundedBox(m.trim, -2.17, 0.68, 0.67, 0.55, 0.12, 0.45, 0.028, SOFT);
  box(m.trim, -2.17, 0.97, 0.87, 0.55, 0.48, 0.075);
  pipe(m.navy, [-2.17, 0.12, 0.67], [-2.17, 0.62, 0.67], 0.042);
  box(m.navy, -2.17, 0.14, 0.67, 0.48, 0.04, 0.40);
}

function workshop(m) {
  // Wheelchair/accessible-vehicle service machine at its original position.
  box(m.roof, -2.5967, 0.31, 0.0275, 2.17, 0.62, 1.705);
  box(m.ivory, -3.2942, 1.4725, 0.0275, 0.465, 1.705, 1.24);
  roundedBox(m.trim, -2.1317, 1.12375, 0.0275, 1.085, 1.0075, 1.0075, 0.025, SOFT);
  ring(m.navy, -2.1317, 1.24, 0.57, 0.341, 0.255, 0.093, 'z');
  cylinder(m.steel, -2.1317, 1.24, 0.58, 0.065, 0.08, { ...CYL, axis: 'z' });
  for (const angle of [0, 60, 120]) {
    const spoke = box(m.steel, -2.1317, 1.24, 0.593, 0.55, 0.023, 0.018);
    transform(spoke, { rotZ: angle, about: [-2.1317, 1.24, 0.593] });
  }
  atlas(m.labels, -2.1317, 0.82, 0.536, 0.43, 0.23, '+z', 12);
  box(m.navy, -3.2942, 1.82, 0.656, 0.35, 0.46, 0.022);
  atlas(m.labels, -3.2942, 1.82, 0.670, 0.29, 0.35, '+z', 9);
  // Four .1395 m columns, the overhead cap, low platform and crossing lift rods.
  for (const x of [1.5294, 3.5444]) for (const z of [-0.391, 1.159]) {
    box(m.roof, x, 1.86, z, 0.1395, 3.72, 0.1395);
    box(m.steel, x, 0.138, z, 0.24, 0.036, 0.24);
    box(m.butter, x, 0.36, z + 0.075, 0.12, 0.30, 0.014);
  }
  box(m.ivory, 2.5369, 3.813, 0.384, 2.2475, 0.186, 1.7825);
  box(m.ivory, 2.5369, 0.7595, 0.384, 1.705, 0.279, 1.395);
  for (const z of [-0.391, 1.159]) {
    pipe(m.steel, [1.5294, 0.31, z], [3.5444, 3.4875, z], 0.03875);
    pipe(m.steel, [3.5444, 0.31, z], [1.5294, 3.4875, z], 0.03875);
  }
  cylinder(m.roof, 1.7619, 1.7825, -0.236, 0.093, 3.565, CYL);
  for (const x of [1.94, 3.12]) box(m.charcoal, x, 0.905, 0.384, 0.18, 0.012, 1.18);
  atlas(m.labels, 2.5369, 3.80, 1.278, 0.41, 0.15, '+z', 1);
  // Accessible service bay and a wheeled drawer cabinet, beneath the windows.
  atlas(m.labels, 0.05, 0.128, -0.40, 0.72, 0.72, 'up', 12);
  box(m.navy, 0.08, 0.635, -1.82, 1.10, 0.77, 0.46);
  box(m.ivory, 0.08, 1.05, -1.82, 1.18, 0.06, 0.52);
  for (const x of [-0.34, 0.50]) for (const z of [-1.99, -1.65]) {
    cylinder(m.charcoal, x, 0.185, z, 0.065, 0.06, { ...CYL, axis: 'z', seg: 8 });
    box(m.steel, x, 0.238, z, 0.055, 0.04, 0.055);
  }
  for (const y of [0.40, 0.61, 0.82]) {
    box(m.trim, 0.08, y, -1.582, 0.99, 0.17, 0.016);
    box(m.steel, 0.08, y + 0.04, -1.565, 0.29, 0.025, 0.025);
  }
  box(m.ivory, 0.08, 1.35, -2.025, 0.98, 0.54, 0.045);
  for (const [x, y, h] of [[-0.22, 1.34, 0.29], [0.08, 1.38, 0.21], [0.37, 1.34, 0.29]]) {
    box(m.navy, x, y, -1.989, 0.035, h, 0.022);
    box(m.steel, x, y + h / 2 - 0.02, -1.988, 0.11, 0.06, 0.027);
  }
}

function deicing(m) {
  box(m.roof, -2.5192, 0.93, 0.0275, 0.186, 1.86, 0.186);
  // Three original L-shaped spray arms, including the span projecting left.
  for (const y of [0.6975, 1.1625, 1.6275]) {
    cylinder(m.ivory, -2.7517, y, -0.4375, 0.06975, 2.015, { ...CYL, axis: 'x', seg: 8 });
    cylinder(m.ivory, -1.7442, y, 0.26, 0.06975, 1.395, { ...CYL, axis: 'z', seg: 8 });
    box(m.roof, -2.5192, y, -0.20, 0.09, 0.09, 0.465);
    cylinder(m.steel, -1.7442, y - 0.105, 0.87, 0.045, 0.12, { ...CYL, seg: 8 });
    cylinder(m.butter, -1.7442, y - 0.178, 0.87, 0.065, 0.026, { ...CYL, seg: 8 });
    pipe(m.navy, [-2.48, y - 0.06, -0.4375], [-1.80, y - 0.06, -0.4375], 0.018);
  }
  box(m.ivory, -2.50, 0.55, -1.26, 0.82, 0.86, 0.55);
  box(m.navy, -2.50, 0.73, -0.976, 0.65, 0.36, 0.026);
  atlas(m.labels, -2.50, 0.73, -0.960, 0.52, 0.28, '+z', 9);
  pipe(m.navy, [-2.50, 0.44, -0.965], [-2.50, 0.44, 0.0275], 0.032);
  // Aircraft guide mark is a flat floor graphic, not a new model in the hall.
  box(m.roof, 0.5, 0.128, 0.20, 3.17, 0.016, 2.83);
  atlas(m.labels, 0.5, 0.139, 0.20, 2.22, 2.22, 'up', 10);
  box(m.navy, 1.90, 0.132, 0.20, 0.20, 0.024, 3.22);
  for (let i = 0; i < 15; i++) box(m.steel, 1.90, 0.147, -1.25 + i * 0.205, 0.18, 0.008, 0.035);
  // A connected hose reel serves the pad; its feet sit on the floor slab.
  for (const z of [-1.03, -0.63]) {
    box(m.navy, 2.81, 0.40, z, 0.055, 0.52, 0.055);
    box(m.navy, 2.81, 0.138, z, 0.55, 0.036, 0.12);
  }
  cylinder(m.steel, 2.81, 0.63, -0.83, 0.09, 0.53, { ...CYL, axis: 'z' });
  ring(m.roof, 2.81, 0.63, -0.83, 0.265, 0.13, 0.18, 'z', 12);
  cylinder(m.trim, 2.81, 0.63, -0.83, 0.115, 0.20, { ...CYL, axis: 'z' });
  pipe(m.roof, [2.81, 0.38, -0.83], [2.81, 0.17, -0.42], 0.025);
  pipe(m.roof, [2.81, 0.17, -0.42], [2.23, 0.17, 0.16], 0.025);
  pipe(m.roof, [2.23, 0.17, 0.16], [2.06, 0.17, 0.16], 0.025);
  box(m.ivory, 2.81, 1.10, -0.90, 0.48, 0.26, 0.055);
  box(m.navy, 2.81, 0.91, -0.90, 0.045, 0.17, 0.045);
  atlas(m.labels, 2.81, 1.10, -0.869, 0.40, 0.20, '+z', 15);
}

function recovery(m) {
  for (const [x, z, r, height] of [[-2.6107, 0.0275, 1.023, 2.325], [-1.2932, 0.4925, 0.465, 1.55]]) {
    cylinder(m.paving, x, 0.093, z, r + 0.124, 0.186, { ...CYL, seg: 16 });
    cylinder(m.ivory, x, 0.186 + height / 2, z, r, height, { ...CYL, seg: 16 });
    cylinder(m.roof, x, 0.186 + height + 0.05425, z, r * 0.92, 0.1085, { ...CYL, seg: 16 });
    for (const y of r > 0.5 ? [0.6975, 1.705] : [0.6975]) ring(m.roof, x, y, z, r + 0.0279, r - 0.004, 0.062, 'y', 16);
    box(m.navy, x, 1.16, z + r + 0.018, r > 0.5 ? 0.62 : 0.39, 0.31, 0.045);
    atlas(m.labels, x, 1.16, z + r + 0.043, r > 0.5 ? 0.54 : 0.33, 0.25, '+z', r > 0.5 ? 13 : 14);
    pipe(m.steel, [x + r * 0.48, 0.45, z + r * 0.85], [x + r * 0.48, 0.45, z + r + 0.20], 0.045);
    pipe(m.steel, [x + r * 0.48, 0.45, z + r + 0.17], [x + r * 0.48, 0.537, z + r + 0.17], 0.022);
    cylinder(m.clay, x + r * 0.48, 0.55, z + r + 0.17, 0.09, 0.026, CYL);
    pipe(m.steel, [x, 1.60, z + r - 0.03], [x, 1.60, z + r + 0.13], 0.025);
    cylinder(m.navy, x, 1.60, z + r + 0.145, 0.105, 0.05, { ...CYL, axis: 'z' });
    atlas(m.labels, x, 1.60, z + r + 0.173, 0.18, 0.18, '+z', 11);
  }
  pipe(m.roof, [-2.12, 0.45, 1.25], [-2.12, 0.32, 1.48], 0.045);
  pipe(m.roof, [-2.12, 0.32, 1.48], [-0.36, 0.32, 1.48], 0.045);
  pipe(m.roof, [-0.36, 0.32, 1.48], [-0.36, 0.32, -0.84], 0.045);
  pipe(m.roof, [-0.36, 0.32, -0.84], [0.51, 0.32, -0.84], 0.045);
  pipe(m.roof, [0.51, 0.32, -0.84], [0.51, 0.53, -0.84], 0.045);
  pipe(m.roof, [-1.07, 0.45, 1.12], [-1.07, 0.32, 1.48], 0.035);
  for (const x of [-2.12, -1.07, -0.36]) box(m.steel, x, 0.20, 1.48, 0.14, 0.16, 0.14);
  // Compact recovery pump and filter equipment on the formerly empty right.
  box(m.navy, 1.12, 0.20, -0.84, 1.55, 0.16, 0.90);
  for (const x of [0.64, 0.92]) box(m.steel, x, 0.315, -0.84, 0.13, 0.07, 0.39);
  cylinder(m.trim, 0.77, 0.53, -0.84, 0.22, 0.51, { ...CYL, axis: 'x' });
  cylinder(m.navy, 1.13, 0.53, -0.84, 0.17, 0.28, { ...CYL, axis: 'x' });
  for (const x of [1.48, 1.75]) cylinder(m.ivory, x, 0.675, -0.84, 0.10, 0.79, CYL);
  pipe(m.steel, [1.25, 0.53, -0.84], [1.75, 0.53, -0.84], 0.035);
  pipe(m.steel, [1.48, 0.98, -0.84], [1.75, 0.98, -0.84], 0.035);
  box(m.ivory, 0.90, 1.52, -1.70, 0.87, 0.85, 0.25);
  box(m.navy, 0.90, 1.66, -1.563, 0.71, 0.43, 0.02);
  atlas(m.labels, 0.90, 1.66, -1.55, 0.61, 0.35, '+z', 9);
  for (const x of [0.66, 0.88, 1.10]) cylinder(m.mint, x, 1.26, -1.552, 0.035, 0.018, { ...CYL, axis: 'z' });
  pipe(m.steel, [0.90, 0.28, -1.70], [0.90, 1.095, -1.70], 0.030);
}

export async function makeTransport(row, type) {
  const look = LOOKS[type], m = registry(look);
  const textures = await sharedTextures();
  hall(row, look, m, type);
  windows(m, look);
  entrance(row, look, m);
  serviceDetails(row, look, m);
  if (type === 'control') control(m, look);
  if (type === 'workshop') workshop(m);
  if (type === 'deicing') deicing(m);
  if (type === 'recovery') recovery(m);
  roomDetails(look, m);
  return { materials: m.materials, textures, bake: { strength: 0.15 } };
}
