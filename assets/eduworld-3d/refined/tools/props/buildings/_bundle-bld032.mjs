// Four Korean manufacturing landmarks. The original shells, roof meshes and equipment are retained.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, concreteTexture } from '../../style.mjs';
import { sourceParts } from './_bundle-bld032-source.mjs';

const mix = (a, b, t) => a.map((x, k) => x * (1 - t) + b[k] * t);
const linear = c => [...c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }), 1];
const M = { wall: 0, inner: 1, trim: 2, roof: 3, accent: 4, glass: 5, floor: 6, wood: 7, steel: 8,
  brass: 9, dark: 10, leaf: 11, pot: 12, sign: 13, ui: 14, brick: 15, mint: 16, butter: 17, peach: 18, sky: 19, door: 20, white: 21 };
const LOOKS = {
  53: { name: '자동차 최종조립 공장', sub: '차체 조립 · 최종 검사', wall: mix(P.cream, P.butter, 0.12), accent: P.teal,
    roofY: 2.92, sign: [-0.45, 2.77, -0.188, 3.85, 0.48], press: [-4.371, 0.005] },
  54: { name: '농기계 제조 공장', sub: '트랙터 · 농업의 든든한 동반자', wall: mix(P.cream, P.butter, 0.22), accent: mix(P.teal, P.sage, 0.35),
    roofY: 3.32, sign: [0.20, 3.04, -0.190, 3.40, 0.48], press: [-2.6226, 0.05] },
  55: { name: '건설기계 제조 공장', sub: '유압 장치 · 조립 · 품질 검사', wall: mix(P.cream, P.peach, 0.10), accent: mix(P.teal, P.sky, 0.20),
    roofY: 3.82, sign: [0.00, 3.64, -0.232, 3.65, 0.49], press: [-3.1062, 0.0875] },
  56: { name: '철도차량 제작 공장', sub: '차륜 · 차체 · 철도차량 제작', wall: mix(P.cream, P.butter, 0.10), accent: mix(P.teal, P.sky, 0.35),
    roofY: 3.52, sign: [-0.35, 3.77, -0.218, 4.00, 0.48] },
};
const UI = { number: n => [(n - 53) / 4, 0, (n - 52) / 4, 0.25], safe: [0, 0.25, 0.5, 0.5],
  recycle: [0.5, 0.25, 1, 0.5], screen: [0, 0.5, 0.5, 0.75], gauge: [0.5, 0.5, 0.75, 0.75],
  stop: [0.75, 0.5, 1, 0.75], stock: [0, 0.75, 0.25, 1], open: [0.25, 0.75, 0.5, 1],
  parts: [0.5, 0.75, 0.75, 1], check: [0.75, 0.75, 1, 1] };

// All five images are shared byte for byte by all four models.
async function textures() {
  const signs = Object.values(LOOKS).map((l, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" rx="5" fill="#f8f4e8"/>
    <rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#78b2b0" stroke-width="3"/>
    <text x="256" y="34" text-anchor="middle" font-size="31" font-weight="bold" fill="#5c708c">${l.name}</text>
    <text x="256" y="53" text-anchor="middle" font-size="13" fill="#5c708c">${l.sub}</text></g>`).join('');
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei,sans-serif">${signs}</svg>`, 512, 256);
  const ui = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    ${[53, 54, 55, 56].map((n, i) => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="60" rx="5" fill="#5c708c"/><text x="32" y="33" font-size="28" fill="#f8f4e8">${n}-1</text><text x="32" y="53" font-size="12" fill="#b2decd">산업로</text></g>`).join('')}
    <rect x="2" y="66" width="124" height="60" rx="4" fill="#f0dea0"/><text x="64" y="94" font-size="24" font-weight="bold" fill="#5c708c">안전제일</text><text x="64" y="115" font-size="14" fill="#5c708c">보호구 착용</text>
    <rect x="130" y="66" width="124" height="60" rx="4" fill="#b2decd"/><path d="M184 74L199 82L191 86M206 89L208 106L200 102M194 112L176 107L182 101" fill="none" stroke="#5c708c" stroke-width="3"/><text x="192" y="122" font-size="15" fill="#5c708c">분리수거</text>
    <rect x="2" y="130" width="124" height="60" rx="3" fill="#5c708c"/><path d="M12 179H115M12 179V140M16 172L33 160L49 168L70 148L90 154L114 140" fill="none" stroke="#b2decd" stroke-width="3"/><rect x="19" y="140" width="31" height="5" fill="#f0dea0"/>
    <circle cx="160" cy="160" r="28" fill="#f8f4e8" stroke="#5c708c" stroke-width="3"/><path d="M139 165A22 22 0 0 1 179 146" fill="none" stroke="#78b2b0" stroke-width="4"/><path d="M160 160L173 142" stroke="#ce9678" stroke-width="3"/><circle cx="160" cy="160" r="3" fill="#5c708c"/>
    <rect x="194" y="130" width="60" height="60" fill="#f0dea0"/><path d="M224 135L246 172H202Z" fill="#ce9678"/><text x="224" y="167" font-size="24" fill="#f8f4e8">!</text><text x="224" y="186" font-size="12" fill="#5c708c">작업 주의</text>
    <rect x="2" y="194" width="60" height="60" fill="#f8f4e8"/><text x="32" y="214" font-size="14" fill="#5c708c">검사완료</text><path d="M10 224H54M10 230H54M10 236H54M10 242H54" stroke="#5c708c" stroke-width="2"/>
    <rect x="66" y="194" width="60" height="60" rx="3" fill="#b2decd"/><text x="96" y="218" font-size="17" fill="#5c708c">가동중</text><text x="96" y="240" font-size="12" fill="#5c708c">출입문</text>
    <rect x="130" y="194" width="60" height="60" fill="#f0dea0"/><text x="160" y="218" font-size="16" fill="#5c708c">부품</text><text x="160" y="240" font-size="12" fill="#5c708c">A-01</text>
    <rect x="194" y="194" width="60" height="60" fill="#f8f4e8"/><text x="224" y="215" font-size="14" fill="#5c708c">품질검사</text><path d="M207 235L218 244L241 225" fill="none" stroke="#78b2b0" stroke-width="5"/>
    </svg>`, 256, 256);
  return [sign, ui, await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.clay, { size: 128, rows: 6, mortar: P.cream }),
    await concreteTexture(P.sand, { size: 128, joint: 0.5 })];
}

const soft = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
function label(m, region, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u0, v0, u1, v1] = region;
  p.uvs = p.uvs.map((v, i) => i % 2 ? v0 + 0.003 + v * (v1 - v0 - 0.006) : u0 + 0.003 + v * (u1 - u0 - 0.006));
  return p;
}
function bar(m, a, b, thickness = 0.035) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(m, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), thickness);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}
function plant(x, z, floor = 0.12, scale = 1) {
  cyl(M.pot, x, floor + 0.13 * scale, z, 0.145 * scale, 0.26 * scale, 'y', 8);
  cyl(M.pot, x, floor + 0.25 * scale, z, 0.16 * scale, 0.05 * scale, 'y', 8);
  cyl(M.dark, x, floor + 0.278 * scale, z, 0.125 * scale, 0.006, 'y', 8);
  for (const [dx, dz, h] of [[-0.06, 0.02, 0.27], [0.07, 0.025, 0.32], [0, -0.04, 0.43]]) {
    const p = soft(M.leaf, x + dx * scale, floor + (0.27 + h / 2) * scale, z + dz * scale, 0.105 * scale, h * scale, 0.08 * scale, 0.035 * scale);
    transform(p, { rotZ: dx * 120, about: [x + dx * scale, floor + 0.27 * scale, z + dz * scale] });
  }
}
function bench(x, z, w = 1.15) {
  for (const dx of [-w * 0.34, w * 0.34]) {
    box(M.roof, x + dx, 0.32, z, 0.055, 0.40, 0.33);
    box(M.roof, x + dx, 0.68, z - 0.14, 0.045, 0.43, 0.045);
  }
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, 0.55, z + dz, w, 0.06, 0.105, { uv: 0.8 });
  for (const y of [0.74, 0.88]) box(M.wood, x, y, z - 0.17, w, 0.105, 0.05, { uv: 0.8 });
}
function bin(x, z) {
  soft(M.mint, x, 0.38, z, 0.34, 0.52, 0.34);
  soft(M.roof, x, 0.66, z, 0.37, 0.05, 0.37);
  box(M.dark, x, 0.56, z + 0.175, 0.17, 0.045, 0.012);
  label(M.ui, UI.recycle, x, 0.39, z + 0.176, 0.27, 0.135);
}

function retain(row) {
  const originals = sourceParts(row);
  for (const p of originals) {
    const r = Math.round(p.color[0] * 255), g = Math.round(p.color[1] * 255);
    if (p.sourceMaterial === 2 || r === 88) p.material = M.glass;
    else if (r === 220) p.material = M.wall;
    else if (r === 242) p.material = M.trim;
    else if (r === 147) p.material = M.floor;
    else if (r === 157) p.material = p.sourceMaterial === 1 ? M.brass : M.wood;
    else if (r === 168) p.material = M.brass;
    else if (r === 35 && g === 67) p.material = M.door;
    else p.material = M.roof;
    allParts().push(p);
  }
  const floor = originals.find(p => p.sourceMaterial === 0 && p.sourceStart === 0), b = floor.box;
  for (const p of originals.filter(p => p.sourceMaterial === 0 && p.sourceStart >= 36 && p.sourceStart < 144)) {
    const q = p.box, w = q.max[0] - q.min[0], h = q.max[1] - q.min[1], d = q.max[2] - q.min[2];
    if (w > d) box(M.inner, 0, (q.min[1] + q.max[1]) / 2, q.max[2] + 0.004, w - 0.36, h - 0.04, 0.006);
    else box(M.inner, q.max[0] < 0 ? q.max[0] + 0.004 : q.min[0] - 0.004,
      (q.min[1] + q.max[1]) / 2, (q.min[2] + q.max[2]) / 2, 0.006, h - 0.04, d - 0.20);
  }
  return { originals, b };
}

function entry(row, n, { originals, b }) {
  const x = row.entrance.x, front = b.max[2];
  const door = originals.find(p => p.material === M.door), z = door.box.max[2];
  // Entrance is an approach point 75 mm outside d/2; retain the original door axis and porch.
  for (const dx of [-0.445, 0.445]) box(M.trim, x + dx, 0.80, z + 0.017, 0.045, 1.60, 0.055);
  box(M.trim, x, 1.585, z + 0.017, 0.935, 0.055, 0.055);
  for (const dx of [-0.13, 0.13]) {
    box(M.glass, x + dx, 1.19, z + 0.009, 0.21, 0.43, 0.014);
    for (const yy of [0.968, 1.412]) box(M.brass, x + dx, yy, z + 0.022, 0.226, 0.022, 0.018);
  }
  box(M.brass, x, 0.77, z + 0.044, 0.64, 0.025, 0.028);
  label(M.ui, UI.open, x - 0.12, 0.56, z + 0.008, 0.25, 0.22);
  box(M.trim, x, 0.073, front + 0.20, 1.10, 0.056, 0.28);
  box(M.roof, x, 0.048, row.d / 2 - 0.115, 0.72, 0.006, 0.20);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.trim : M.accent, x - 0.57 + i * 0.19, 1.806, front + 0.19, 0.19, 0.010, 0.48);
  box(M.accent, x, 1.708, front + 0.448, 1.35, 0.11, 0.018);
  for (const dx of [-0.47, 0.47]) bar(M.roof, [x + dx, 1.55, front + 0.025], [x + dx, 1.695, front + 0.39]);
  box(M.roof, x - 0.41, 1.44, front + 0.105, 0.11, 0.20, 0.08);
  soft(M.butter, x - 0.41, 1.44, front + 0.17, 0.085, 0.15, 0.06, 0.012);
  box(M.roof, x + 0.385, 1.51, front + 0.102, 0.22, 0.16, 0.035);
  label(M.ui, UI.number(n), x + 0.385, 1.51, front + 0.125, 0.20, 0.145);
  plant(x + 0.93, front - 0.23, 0.12, 0.84);
  // A floor-standing workshop extinguisher beside the entrance, with its handle and hose.
  cyl(M.pot, x + 0.62, 0.29, front + 0.04, 0.065, 0.34, 'y', 10);
  cyl(M.brass, x + 0.62, 0.48, front + 0.04, 0.023, 0.05, 'y', 8);
  box(M.dark, x + 0.64, 0.515, front + 0.04, 0.105, 0.025, 0.035);
  box(M.dark, x + 0.69, 0.37, front + 0.04, 0.018, 0.28, 0.024);
  label(M.ui, UI.stop, x + 0.62, 0.30, front + 0.110, 0.075, 0.095);
}

function services(row, n, look, data) {
  const { b, originals } = data, back = b.min[2], front = b.max[2], right = b.max[0], left = b.min[0];
  const bodyH = n === 53 ? 2.92 : n === 54 ? 3.32 : n === 55 ? 3.82 : 3.52;
  // Rear masonry plinth and corner rainwater pipe lie inside the original sill allowance.
  box(M.brick, 0, 0.26, back - 0.022, right - left - 0.02, 0.25, 0.038, { uv: 1.2 });
  const px = left + 0.17;
  cyl(M.accent, px, bodyH / 2 + 0.06, back - 0.055, 0.034, bodyH - 0.12, 'y', 8);
  for (const y of [0.45, bodyH - 0.30]) box(M.brass, px, y, back - 0.028, 0.10, 0.04, 0.08);
  box(M.accent, px, bodyH - 0.045, back + 0.015, 0.07, 0.075, 0.18);
  box(M.accent, px, 0.17, back - 0.10, 0.07, 0.07, 0.14);
  if (n !== 56) {
    // A folded gutter connects directly to the pipe without changing the roof silhouette.
    box(M.roof, 0, bodyH - 0.055, back - 0.06, right - left - 0.20, 0.025, 0.13);
    box(M.accent, 0, bodyH - 0.005, back - 0.12, right - left - 0.20, 0.10, 0.025);
  }
  const ax = right - 0.62, ay = 0.69;
  for (const dx of [-0.22, 0.22]) box(M.roof, ax + dx, ay - 0.255, back - 0.085, 0.045, 0.06, 0.19);
  soft(M.trim, ax, ay, back - 0.09, 0.70, 0.46, 0.18);
  cyl(M.roof, ax - 0.14, ay, back - 0.187, 0.17, 0.016, 'z', 12);
  cyl(M.steel, ax - 0.14, ay, back - 0.199, 0.135, 0.012, 'z', 12);
  for (let i = -2; i <= 2; i++) box(M.roof, ax - 0.14 + i * 0.049, ay, back - 0.210, 0.012, 0.255, 0.012);
  for (let i = 0; i < 4; i++) box(M.accent, ax + 0.235, ay - 0.12 + i * 0.078, back - 0.188, 0.13, 0.022, 0.018);
  cyl(M.trim, ax - 0.41, 0.385, back - 0.05, 0.023, 0.53, 'y', 8);
  // Flat, original-colour panes are kept. The frames, sill shelves and objects are separate surfaces.
  for (const p of originals.filter(p => p.sourceMaterial === 2)) {
    const q = p.box, x = (q.min[0] + q.max[0]) / 2, y = (q.min[1] + q.max[1]) / 2;
    for (const dx of [-0.385, 0.385]) box(M.trim, x + dx, y, (back + q.max[2]) / 2, 0.055, 0.69, back - q.max[2] + 0.008);
    for (const yy of [q.min[1] - 0.035, q.max[1] + 0.035]) box(M.trim, x, yy, (back + q.max[2]) / 2, 0.80, 0.055, back - q.max[2] + 0.008);
    box(M.wood, x, q.min[1] - 0.025, back + 0.31, 0.79, 0.05, 0.23, { uv: 0.8 });
    for (const dx of [-0.29, 0.29]) box(M.roof, x + dx, q.min[1] - 0.13, back + 0.24, 0.03, 0.20, 0.10);
    for (let i = 0; i < 3; i++) box(i === 1 ? M.mint : M.butter, x - 0.22 + i * 0.065, q.min[1] + 0.11, back + 0.31, 0.045, 0.22, 0.13);
    plant(x + 0.20, back + 0.31, q.min[1], 0.42);
  }
  bench(n === 54 ? 0.05 : -0.25, front - 0.23, n === 54 ? 0.90 : 1.15);
  bin(right - 0.32, front - 0.25);
  // Fluorescent housings touch the underside of each source roof.
  const under = n === 53 ? 2.92 : n === 54 ? 3.22 : n === 55 ? 3.82 : 3.99;
  for (const x of [-0.80, 0.85]) {
    if (n === 56) cyl(M.roof, x, 4.064, back + 0.70, 0.022, 0.148, 'y', 8);
    box(M.roof, x, under - 0.035, back + 0.70, 0.90, 0.07, 0.18);
    box(M.butter, x, under - 0.078, back + 0.70, 0.80, 0.016, 0.12);
  }
  const [sx, sy, sz, sw, sh] = look.sign;
  soft(M.roof, sx, sy, sz, sw + 0.08, sh + 0.06, 0.075);
  label(M.sign, [0, (n - 53) / 4, 1, (n - 52) / 4], sx, sy, sz + 0.043, sw, sh);
  for (const dx of [-sw * 0.38, sw * 0.38]) {
    if (n === 56) box(M.roof, sx + dx, 4.005, sz - 0.065, 0.04, 0.24, 0.15);
    else box(M.roof, sx + dx, sy + sh * 0.30, sz - 0.065, 0.04, 0.19, 0.15);
  }
  // A smaller nameboard on the street-facing rear wall sits above the three original windows.
  const rearW = n === 54 ? 2.90 : 3.35;
  soft(M.roof, 0, bodyH - 0.48, back - 0.0325, rearW + 0.07, 0.40, 0.065, 0.012);
  label(M.sign, [0, (n - 53) / 4, 1, (n - 52) / 4], 0, bodyH - 0.48, back - 0.071, rearW, 0.35, '-z');
  box(M.trim, 0.1, 1.12, back + 0.198, 0.66, 0.36, 0.028);
  label(M.ui, UI.safe, 0.1, 1.12, back + 0.218, 0.62, 0.31);
  // A roofline extractor is mounted through the rear wall, below the catalog height.
  soft(M.trim, right - 0.64, bodyH - 0.39, back - 0.075, 0.60, 0.37, 0.15);
  for (let i = 0; i < 5; i++) box(M.roof, right - 0.64, bodyH - 0.51 + i * 0.06, back - 0.157, 0.48, 0.022, 0.015);
}

function roofDetails(n, data) {
  if (n === 55) {
    // Original raised glass lantern and cream cap remain complete and unobstructed.
    for (const z of [-0.627, -2.887]) {
      for (const x of [-1.52, -0.76, 0, 0.76, 1.52]) box(M.trim, x, 4.195, z, 0.04, 0.43, 0.02);
      for (const y of [3.99, 4.405]) box(M.trim, 0, y, z, 4.30, 0.035, 0.02);
    }
    cyl(M.steel, 3.25, 4.105, -1.82, 0.15, 0.27, 'y', 10);
    cyl(M.roof, 3.25, 4.26, -1.82, 0.23, 0.06, 'y', 10);
  } else if (n === 56) {
    // Exact source barrel profile, with the front lip inset vertically to preserve its peak.
    const roof = data.originals.filter(p => p.sourceMaterial === 1 && p.box.min[1] > 3);
    const profile = [...new Map(roof.flatMap(p => {
      const a = []; for (let i = 0; i < p.positions.length; i += 3) if (Math.abs(p.positions[i + 2] + 0.251) < 0.001)
        a.push([p.positions[i].toFixed(5), [p.positions[i], p.positions[i + 1]]]); return a;
    })).values()].sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i], b = profile[i + 1];
      bar(M.accent, [a[0] * 0.993, a[1] - 0.036, -0.233], [b[0] * 0.993, b[1] - 0.036, -0.233], 0.035);
    }
  }
}

function press(look) {
  const [x, z] = look.press, face = z + 0.596;
  // The source wheel, spindle, full-thickness upright and plinth are all retained.
  cyl(M.brass, x, 1.24, face + 0.018, 0.11, 0.035, 'z', 10);
  for (const a of [0, 60, 120]) {
    const p = box(M.trim, x, 1.24, face + 0.039, 0.55, 0.035, 0.024);
    transform(p, { rotZ: a, about: [x, 1.24, face + 0.039] });
  }
  cyl(M.roof, x, 1.24, face + 0.062, 0.065, 0.03, 'z', 10);
  soft(M.trim, x - 0.69, 1.76, z + 0.645, 0.34, 0.36, 0.04);
  label(M.ui, UI.gauge, x - 0.69, 1.79, z + 0.672, 0.22, 0.22);
  box(M.roof, x - 0.69, 0.86, z + 0.658, 0.12, 1.40, 0.045);
  soft(M.accent, x + 0.39, 0.65, z + 0.74, 0.41, 0.24, 0.12);
  label(M.ui, UI.screen, x + 0.37, 0.68, z + 0.806, 0.25, 0.12);
  cyl(M.peach, x + 0.52, 0.60, z + 0.819, 0.030, 0.025, 'z', 8);
  for (let i = 0; i < 5; i++) box(M.brass, x - 0.79 + i * 0.32, 0.17, z + 0.865, 0.17, 0.11, 0.015);
}

function racks(data) {
  for (const p of data.originals.filter(p => p.material === M.wood && p.sourceMaterial === 0 && p.box.max[1] - p.box.min[1] > 0.4)) {
    const q = p.box, x = (q.min[0] + q.max[0]) / 2, y = (q.min[1] + q.max[1]) / 2;
    // Each source crate stays separate; tape, corner seams and labels give it scale.
    for (const dx of [-0.18, 0.18]) box(M.brass, x + dx, y, q.max[2] + 0.008, 0.021, q.max[1] - q.min[1] - 0.025, 0.012);
    label(M.ui, UI.stock, x, y + 0.04, q.max[2] + 0.017, 0.23, 0.16);
    box(M.trim, x, q.max[1] + 0.003, (q.min[2] + q.max[2]) / 2, 0.045, 0.006, q.max[2] - q.min[2] - 0.025);
  }
  const rack = data.originals.find(p => p.material === M.roof && p.box.min[0] > 1 && p.box.max[1] > 2.5 && p.box.max[1] < 2.7);
  if (rack) {
    const x = rack.box.min[0], z = rack.box.max[2];
    box(M.trim, x - 0.025, 1.32, z + 0.028, 0.18, 0.28, 0.04);
    label(M.ui, UI.parts, x - 0.025, 1.32, z + 0.054, 0.16, 0.25);
  }
}

function workstation(row, n, look, { b }) {
  const x = n === 53 ? 0.25 : n === 54 ? 0.55 : n === 55 ? 0.10 : 0.10;
  const z = b.min[2] + 0.78, width = n === 54 ? 1.0 : 1.16;
  for (const dx of [-width * 0.40, width * 0.40]) for (const dz of [-0.20, 0.20])
    box(M.roof, x + dx, 0.495, z + dz, 0.045, 0.75, 0.045);
  soft(M.wood, x, 0.90, z, width, 0.06, 0.54, 0.015);
  box(M.steel, x + 0.05, 0.944, z - 0.09, 0.31, 0.025, 0.20);
  box(M.roof, x + 0.05, 1.045, z - 0.11, 0.045, 0.18, 0.045);
  soft(M.roof, x + 0.05, 1.25, z - 0.11, 0.56, 0.36, 0.05, 0.012);
  label(M.ui, UI.screen, x + 0.05, 1.25, z - 0.078, 0.49, 0.29);
  soft(M.trim, x + 0.03, 0.945, z + 0.15, 0.38, 0.028, 0.12, 0.006);
  for (let i = 0; i < 3; i++) box(M.roof, x + 0.03, 0.962, z + 0.115 + i * 0.033, 0.31, 0.005, 0.008);
  box(M.trim, x - 0.37, 0.938, z + 0.08, 0.20, 0.014, 0.27);
  label(M.ui, UI.check, x - 0.37, 0.949, z + 0.08, 0.18, 0.24, 'up');
  cyl(M.peach, x + width * 0.37, 0.99, z - 0.12, 0.045, 0.12, 'y', 8);
  // A chair facing the monitor, with all four legs on the retained slab.
  for (const dx of [-0.15, 0.15]) for (const dz of [-0.15, 0.15])
    box(M.roof, x + dx, 0.32, z + 0.61 + dz, 0.035, 0.40, 0.035);
  soft(M.accent, x, 0.54, z + 0.61, 0.41, 0.05, 0.41, 0.02);
  for (const dx of [-0.16, 0.16]) box(M.roof, x + dx, 0.72, z + 0.80, 0.03, 0.40, 0.035);
  soft(M.accent, x, 0.86, z + 0.81, 0.40, 0.19, 0.045, 0.015);
  // Painted floor guides and a rear-wall electrical conduit are flat, quiet details.
  if (look.press) {
    const [px, pz] = look.press;
    decal(M.butter, px - 0.465, 0.125, pz + 1.04, 2.0, 0.045, 'up');
    for (const dx of [-0.96, 0.96]) decal(M.butter, px - 0.465 + dx, 0.125, pz + 1.16, 0.045, 0.26, 'up');
  }
  const y = n === 53 ? 2.40 : n === 54 ? 2.78 : n === 55 ? 3.20 : 2.90;
  box(M.accent, 0, y, b.min[2] + 0.198, row.w * 0.68, 0.028, 0.028);
  for (const dx of [-row.w * 0.29, row.w * 0.29]) {
    box(M.trim, dx, y - 0.13, b.min[2] + 0.202, 0.14, 0.20, 0.04);
    box(M.accent, dx, y - 0.022, b.min[2] + 0.203, 0.035, 0.08, 0.035);
    for (const yy of [y - 0.18, y - 0.10]) cyl(M.dark, dx, yy, b.min[2] + 0.227, 0.017, 0.008, 'z', 8);
  }
}

function wheel(x, y, z, radius, width, rim = M.trim) {
  cyl(M.dark, x, y, z, radius, width, 'z', 12);
  for (const s of [-1, 1]) {
    cyl(rim, x, y, z + s * (width / 2 + 0.008), radius * 0.58, 0.018, 'z', 10);
    cyl(M.brass, x, y, z + s * (width / 2 + 0.021), radius * 0.18, 0.014, 'z', 8);
  }
}
function car() {
  const x = 4.433, z = 0.315, floor = 0.806;
  // Add supports to the source's two alignment rails, at their original diameter.
  for (const dx of [-1.395, 1.395]) for (const dz of [-0.8525, 0.8525])
    cyl(M.roof, x + dx, 1.2555, z + dz, 0.05425, 0.899, 'y', 8);
  for (const dx of [-0.70, 0.70]) for (const dz of [-0.46, 0.46]) wheel(x + dx, floor + 0.20, z + dz, 0.20, 0.13);
  soft(M.mint, x, floor + 0.40, z, 2.12, 0.34, 0.91, 0.09);
  soft(M.mint, x - 0.15, floor + 0.67, z, 1.08, 0.32, 0.82, 0.07);
  for (const dz of [-0.419, 0.419]) {
    box(M.glass, x - 0.16, floor + 0.69, z + dz, 0.86, 0.22, 0.015);
    box(M.trim, x - 0.18, floor + 0.69, z + dz * 1.02, 0.035, 0.25, 0.015);
    box(M.brass, x - 0.42, floor + 0.44, z + dz * 1.11, 0.14, 0.028, 0.025);
  }
  for (const dx of [-1.07, 1.07]) box(M.steel, x + dx, floor + 0.29, z, 0.06, 0.09, 0.88);
  for (const dz of [-0.29, 0.29]) box(M.butter, x + 1.108, floor + 0.42, z + dz, 0.018, 0.095, 0.16);
  label(M.ui, UI.check, x - 0.15, floor + 0.52, z + 0.469, 0.22, 0.18);
}
function tractor() {
  const x = 1.25, z = 0.30;
  for (const dz of [-0.52, 0.52]) {
    wheel(x - 0.57, 0.55, z + dz, 0.43, 0.22, M.butter);
    wheel(x + 0.80, 0.385, z + dz, 0.265, 0.16, M.butter);
  }
  box(M.roof, x + 0.10, 0.60, z, 1.98, 0.18, 0.58);
  soft(M.butter, x + 0.46, 0.93, z, 1.10, 0.55, 0.66, 0.045);
  for (const dz of [-0.52, 0.52]) soft(M.accent, x - 0.57, 0.99, z + dz, 0.85, 0.09, 0.36);
  box(M.roof, x - 0.45, 0.86, z, 0.11, 0.40, 0.11);
  soft(M.dark, x - 0.45, 1.10, z, 0.36, 0.10, 0.39);
  soft(M.dark, x - 0.62, 1.29, z - 0.12, 0.08, 0.33, 0.35);
  for (const dz of [-0.35, 0.35]) box(M.accent, x - 0.70, 1.39, z + dz, 0.045, 0.87, 0.045);
  soft(M.accent, x - 0.45, 1.85, z, 0.91, 0.08, 0.91);
  cyl(M.dark, x + 0.63, 1.47, z - 0.18, 0.047, 0.65, 'y', 8);
  box(M.roof, x + 1.025, 0.91, z, 0.032, 0.37, 0.51);
  for (let i = 0; i < 6; i++) box(M.steel, x + 1.048, 0.91, z - 0.20 + i * 0.08, 0.02, 0.31, 0.026);
  for (const dz of [-0.23, 0.23]) cyl(M.trim, x + 1.060, 1.13, z + dz, 0.068, 0.06, 'x', 8);
  bar(M.roof, [x - 0.14, 0.79, z], [x + 0.03, 1.22, z], 0.035);
  cyl(M.dark, x + 0.03, 1.23, z, 0.115, 0.025, 'x', 10);
  box(M.steel, x - 0.38, 0.59, z + 0.42, 0.30, 0.06, 0.24);
  label(M.ui, UI.check, x + 0.45, 0.94, z + 0.341, 0.25, 0.18);
}
function construction() {
  const x = -0.20, z = 0.31;
  for (const dz of [-0.49, 0.49]) {
    soft(M.dark, x, 0.36, z + dz, 1.66, 0.44, 0.28, 0.16);
    for (const dx of [-0.54, 0, 0.54]) cyl(M.steel, x + dx, 0.37, z + dz + 0.153, 0.14, 0.025, 'z', 10);
    for (let i = 0; i < 7; i++) box(M.steel, x - 0.66 + i * 0.22, 0.585, z + dz, 0.052, 0.022, 0.25);
  }
  cyl(M.roof, x, 0.64, z, 0.38, 0.12, 'y', 10);
  soft(M.butter, x - 0.12, 0.89, z, 1.30, 0.40, 0.83, 0.05);
  soft(M.butter, x - 0.39, 1.35, z - 0.11, 0.60, 0.60, 0.62, 0.035);
  box(M.glass, x - 0.39, 1.40, z + 0.213, 0.47, 0.38, 0.016);
  box(M.trim, x - 0.39, 1.40, z + 0.228, 0.035, 0.39, 0.014);
  // A short hydraulic boom under assembly; its bucket rests on the floor.
  bar(M.butter, [x + 0.35, 0.99, z], [x + 0.82, 1.63, z], 0.17);
  bar(M.butter, [x + 0.82, 1.63, z], [x + 1.20, 0.40, z], 0.15);
  bar(M.steel, [x + 0.30, 1.00, z + 0.10], [x + 0.72, 1.49, z + 0.10], 0.055);
  soft(M.roof, x + 1.22, 0.26, z, 0.50, 0.28, 0.48, 0.035);
  label(M.ui, UI.check, x - 0.18, 0.94, z + 0.429, 0.24, 0.18);
}
function rail() {
  // Existing sleepers, full-thickness rails and the little inspection cabinet stay in place.
  const x = -5.022, z = 0.05375;
  for (const dx of [-0.589, 0.589]) {
    for (const zz of [-1.65125, -0.51458, 0.62208, 1.75875])
      cyl(M.steel, x + dx + 0.095, 0.20, zz, 0.030, 0.028, 'y', 8);
    box(M.pot, x + dx, 0.417, z + 1.77, 0.15, 0.15, 0.12);
  }
  for (const dz of [-0.62, 0.62]) {
    cyl(M.steel, x, 0.56, z + dz, 0.065, 1.30, 'x', 12);
    for (const dx of [-0.59, 0.59]) cyl(M.dark, x + dx, 0.56, z + dz, 0.22, 0.13, 'x', 10);
  }
  box(M.roof, x, 0.79, z, 1.35, 0.20, 1.65);
  for (const dx of [-0.43, 0.43]) for (const dz of [-0.54, 0.54]) {
    cyl(M.brass, x + dx, 0.96, z + dz, 0.11, 0.14, 'y', 8);
  }
  // Centre carriage section on low assembly trestles, clear of the source equipment.
  const cx = -0.20, cz = 0.23;
  for (const dx of [-1.22, 1.22]) {
    box(M.roof, cx + dx, 0.45, cz, 0.12, 0.66, 0.93);
    box(M.brass, cx + dx, 0.83, cz, 0.36, 0.10, 1.12);
  }
  soft(M.mint, cx, 1.43, cz, 3.35, 1.10, 1.12, 0.075);
  box(M.accent, cx, 1.15, cz + 0.572, 3.30, 0.13, 0.023);
  soft(M.trim, cx, 2.00, cz, 3.42, 0.09, 1.16, 0.03);
  for (const side of [-1, 1]) for (const dx of [-1.08, 0, 1.08]) {
    box(M.roof, cx + dx, 1.63, cz + side * 0.567, 0.80, 0.52, 0.028);
    box(M.glass, cx + dx, 1.63, cz + side * 0.587, 0.68, 0.41, 0.014);
  }
  label(M.ui, UI.check, cx, 1.19, cz + 0.590, 0.24, 0.18);
}

export default async function make(row) {
  const n = Number(row.short.match(/mf-(\d+)/)[1]), look = LOOKS[n];
  if (!look) throw Error('Not in bundle bld032: ' + row.short);
  const materials = [
    { name: 'Warm flat render', color: linear(look.wall) }, { name: 'Lighter interior render', color: linear(P.ivory) },
    { name: 'Cream window and door frames', color: linear(P.ivory) }, { name: 'Teal roof and equipment frames', color: linear(mix(P.teal, P.navy, 0.48)) },
    { name: 'Factory accent', color: linear(look.accent) },
    { name: 'Original clean green glazing', color: [88 / 255, 159 / 255, 142 / 255, 1] },
    { name: 'Concrete slab and steps', texture: 4 }, { name: 'Oak crates and bench', texture: 2 },
    { name: 'Matte steel', color: linear(P.steel) }, { name: 'Brass fasteners', color: linear(P.brass) },
    { name: 'Tyres and inset grilles', color: linear(P.charcoal) }, { name: 'Plants', color: linear(mix(P.sage, P.teal, 0.45)) },
    { name: 'Clay pots', color: linear(P.clay) }, { name: 'Shared Korean factory sign atlas', texture: 0 },
    { name: 'Shared workshop labels', texture: 1 }, { name: 'Brick plinth', texture: 3 },
    { name: 'Mint enamel', color: linear(P.mint) }, { name: 'Butter enamel and lamps', color: linear(P.butter) },
    { name: 'Peach stop buttons', color: linear(P.peach) }, { name: 'Sky enamel', color: linear(P.sky) },
    { name: 'Original green entrance door', color: [35 / 255, 67 / 255, 58 / 255, 1] }, { name: 'White', color: linear(P.white) },
  ];
  const data = retain(row);
  const glazing = data.originals.find(p => p.sourceMaterial === 2);
  materials[M.glass].color = [...glazing.color.slice(0, 3), glazing.color[3] ?? 1];
  if (glazing.sourceAlpha === 'BLEND') materials[M.glass].alpha = 'blend';
  entry(row, n, data); services(row, n, look, data); roofDetails(n, data);
  if (look.press) press(look);
  if (n === 53) car();
  if (n === 54) tractor();
  if (n === 55) { racks(data); construction(); }
  if (n === 56) { racks(data); rail(); }
  workstation(row, n, look, data);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
