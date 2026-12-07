// Four T11 aviation-maintenance buildings.  The main workshop stays open at
// the street end; A keeps its measured low gable, while B keeps its barrel roof
// and attached low office wing.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

let atlasPromise;
async function signAtlas() {
  atlasPromise ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs><linearGradient id="glow" x2="0" y2="1"><stop stop-color="#e8f5ed"/><stop offset="1" stop-color="#b7d7d5"/></linearGradient></defs>
    ${[
      { y: 0, accent: '#397d80', edge: '#f0dea0', title: '항공기 중정비고', sub: '우리동네 항공정비 · 02-A', code: '11-02', safety: '기체 점검 · 정비 중' },
      { y: 128, accent: '#b86f5f', edge: '#b2decd', title: '항공기 중정비고', sub: '우리동네 항공정비 · 02-B', code: '11-02B', safety: '확장 정비구역 · 안전제일' },
      { y: 256, accent: '#4f8878', edge: '#f2c47a', title: '항공엔진 정비동', sub: '우리동네 항공정비 · 03-A', code: '11-03', safety: '엔진 시험 · 보호구 착용' },
      { y: 384, accent: '#a46f54', edge: '#9ccac0', title: '항공엔진 정비동', sub: '우리동네 항공정비 · 03-B', code: '11-03B', safety: '확장 시험실 · 안전제일' },
    ].map((s) => `<g transform="translate(0 ${s.y})">
      <rect x="4" y="4" width="504" height="82" rx="9" fill="${s.accent}" stroke="${s.edge}" stroke-width="5"/>
      <circle cx="48" cy="45" r="31" fill="#f8f4e8"/>
      <path d="m24 47 24-6 13-16 5 2-5 18 22 6-2 5-23-2-15 12-5-2 5-15-19 3Z" fill="#5c708c"/>
      <text x="292" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="30" font-weight="bold" fill="#fffaf0">${s.title}</text>
      <text x="292" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#fffaf0">${s.sub}</text>
      <rect x="8" y="94" width="122" height="27" rx="4" fill="#5c708c" stroke="${s.edge}" stroke-width="2"/>
      <text x="69" y="114" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="bold" fill="#fffaf0">${s.code}</text>
      <rect x="140" y="94" width="364" height="27" rx="4" fill="url(#glow)" stroke="${s.accent}" stroke-width="2"/>
      <text x="322" y="113" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="16" fill="#405b63">${s.safety}</text>
    </g>`).join('')}
  </svg>`, 512, 512);
  return atlasPromise;
}

function bounds(Ps) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...Ps.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...Ps.filter((_, i) => i % 3 === k))),
  };
}

function mesh(material, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { points, normal: want } of faces) {
    if (points.length < 3) continue;
    const n = norm(want);
    const ordered = [...points];
    if (dot(cross(ordered[1].map((v, i) => v - ordered[0][i]), ordered[2].map((v, i) => v - ordered[0][i])), n) < 0)
      ordered.reverse();
    const base = positions.length / 3;
    for (const p of ordered) {
      positions.push(...p); normals.push(...n); uvs.push(p[0], p[2]);
    }
    for (let i = 1; i < ordered.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function face(points, normal) { return { points, normal }; }
function quad(a, b, c, d, normal) { return face([a, b, c, d], normal); }

function gableRoof(M, row) {
  // The source POSITION coordinates put the ridge along x at z=-0.046.
  // Its roof rise is 0.8 m; the small raised ridge cap reaches catalog height.
  const W = row.w, z0 = -row.d / 2 + 0.045, z1 = row.d / 2 - 0.137;
  const cz = (z0 + z1) / 2, peak = row.h - 0.0683, eave = 3.33, thickness = 0.10;
  for (const z of [z0, z1]) {
    const upper = [[-W / 2, eave, z], [W / 2, eave, z], [W / 2, peak, cz], [-W / 2, peak, cz]];
    const lower = upper.map(([x, y, zz]) => [x, y - thickness, zz]);
    const n = norm([0, 1, (peak - eave) / (z - cz)]);
    mesh(M.roof, [
      quad(...upper, n), quad(...lower, n.map((v) => -v)),
      quad(upper[0], upper[1], lower[1], lower[0], [0, 0, Math.sign(z - cz)]),
      quad(upper[0], lower[0], lower[3], upper[3], [-1, 0, 0]),
      quad(upper[1], upper[2], lower[2], lower[1], [1, 0, 0]),
    ]);
  }
  extrudedPolygon(M.roof, [
    [-W / 2, row.h - 0.0866, cz - 0.05],
    [-W / 2, row.h - 0.0866, cz + 0.05],
    [-W / 2, row.h, cz],
  ], [W, 0, 0]);
  for (const z of [z0, z1]) box(M.roof, 0, 3.28, z, W, 0.12, 0.09);
  return { z0, z1, cz, peak, eave, yAt: (z) => peak - (peak - eave) * Math.abs(z - cz) / ((z1 - z0) / 2) };
}

function barrelRoof(material, left, right, z0, z1, eave, peak, thickness) {
  const cx = (left + right) / 2, rx = (right - left) / 2, ry = peak - eave, segments = 16;
  const point = (a, z, lower = false) => [
    cx + rx * Math.cos(a),
    eave + ry * Math.sin(a) - (lower ? thickness : 0),
    z,
  ];
  for (let i = 0; i < segments; i++) {
    const a = Math.PI - i * Math.PI / segments, b = Math.PI - (i + 1) * Math.PI / segments;
    const outer = [point(a, z0), point(a, z1), point(b, z1), point(b, z0)];
    const inner = [point(a, z0, true), point(a, z1, true), point(b, z1, true), point(b, z0, true)];
    const mid = (a + b) / 2;
    const radial = norm([Math.cos(mid) / rx, Math.sin(mid) / ry, 0]);
    mesh(material, [
      quad(outer[0], outer[1], outer[2], outer[3], radial),
      quad(inner[0], inner[3], inner[2], inner[1], radial.map((v) => -v)),
      quad(outer[0], outer[3], inner[3], inner[0], [0, 0, -1]),
      quad(outer[1], inner[1], inner[2], outer[2], [0, 0, 1]),
      ...(i === 0 ? [quad(outer[0], inner[0], inner[1], outer[1], [-1, 0, 0])] : []),
      ...(i === segments - 1 ? [quad(outer[3], outer[2], inner[2], inner[3], [1, 0, 0])] : []),
    ]);
  }
  return { cx, rx, ry, eave, yAt(x) {
    const u = Math.max(-1, Math.min(1, (x - cx) / rx));
    return eave + ry * Math.sqrt(1 - u * u);
  } };
}

function extrudedPolygon(material, outline, delta) {
  const same = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])) < 1e-8;
  outline = outline.filter((p, i) => i === 0 || !same(p, outline[i - 1]));
  if (same(outline[0], outline.at(-1))) outline.pop();
  const center = outline.reduce((a, p) => a.map((v, k) => v + p[k] / outline.length), [0, 0, 0]);
  let normal = norm(cross(outline[1].map((v, k) => v - outline[0][k]), outline[2].map((v, k) => v - outline[0][k])));
  if (dot(normal, delta) > 0) normal = normal.map((v) => -v);
  const shifted = outline.map((p) => p.map((v, k) => v + delta[k]));
  const faces = [face(outline, normal), face(shifted, normal.map((v) => -v))];
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const edge = outline[j].map((v, k) => v - outline[i][k]);
    let sideN = norm(cross(edge, delta));
    const midpoint = outline[i].map((v, k) => (v + outline[j][k] + shifted[i][k] + shifted[j][k]) / 4);
    const prismCenter = center.map((v, k) => v + delta[k] / 2);
    if (dot(sideN, midpoint.map((v, k) => v - prismCenter[k])) < 0) sideN = sideN.map((v) => -v);
    faces.push(quad(outline[i], outline[j], shifted[j], shifted[i], sideN));
  }
  mesh(material, faces);
}

function archEndWall(material, left, right, z, thickness, baseY, roof) {
  const outline = [[left, baseY, z], [right, baseY, z]];
  const samples = 18;
  for (let i = samples; i >= 0; i--) {
    const x = left + (right - left) * i / samples;
    outline.push([x, roof.yAt(x) - 0.10, z]);
  }
  extrudedPolygon(material, outline, [0, 0, thickness]);
}

function atlasDecal(mat, x, y, z, w, h, facing, region) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

function plant(M, x, y, z, scale = 1) {
  cylinder(M.clay, x, y + 0.12 * scale, z, 0.17 * scale, 0.24 * scale, { seg: 8, res: 0.2 });
  cylinder(M.sand, x, y + 0.238 * scale, z, 0.175 * scale, 0.024 * scale, { seg: 8, res: 0.2 });
  cylinder(M.leaf, x, y + 0.31 * scale, z, 0.025 * scale, 0.20 * scale, { seg: 6, res: 1 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, px = x + Math.cos(a) * 0.095 * scale, pz = z + Math.sin(a) * 0.095 * scale;
    const leaf = box(i % 2 ? M.leaf2 : M.leaf, px, y + 0.39 * scale, pz, 0.22 * scale, 0.07 * scale, 0.11 * scale);
    transform(leaf, { rotY: i * 72, rotZ: i % 2 ? -24 : 24, about: [px, y + 0.39 * scale, pz] });
  }
}

function windowAt(M, side, xFace, y, z, w, h) {
  // On side elevations, window width runs along z.  The clean pane sits a few
  // millimetres proud of its backing, with the separate painted frame outside it.
  const out = 0.035, frame = M.trim;
  box(M.dark, xFace + side * 0.012, y, z, 0.035, h + 0.12, w + 0.12);
  decal(M.glass, xFace + side * 0.039, y, z, w + 0.05, h + 0.05, side > 0 ? '+x' : '-x');
  box(frame, xFace + side * out, y - h / 2 - 0.045, z, 0.055, 0.055, w + 0.11);
  box(frame, xFace + side * out, y + h / 2 + 0.045, z, 0.055, 0.055, w + 0.11);
  for (const s of [-1, 1]) box(frame, xFace + side * out, y, z + s * (w / 2 + 0.045), 0.055, h + 0.055, 0.055);
  box(frame, xFace + side * (out + 0.015), y, z, 0.032, h * 0.90, 0.032);
  box(M.steel, xFace + side * (out + 0.005), y - h / 2 - 0.09, z, 0.09, 0.06, w + 0.18);
}

function rearWindow(M, zFace, x, y, w, h) {
  box(M.dark, x, y, zFace - 0.012, w + 0.12, h + 0.12, 0.04);
  decal(M.glass, x, y, zFace - 0.036, w + 0.05, h + 0.05, '-z');
  for (const xx of [-1, 1]) box(M.trim, x + xx * (w / 2 + 0.045), y, zFace - 0.038, 0.055, h + 0.06, 0.05);
  for (const yy of [-1, 1]) box(M.trim, x, y + yy * (h / 2 + 0.045), zFace - 0.038, w + 0.11, 0.055, 0.05);
  box(M.trim, x, y, zFace - 0.044, 0.04, h + 0.05, 0.028);
  box(M.steel, x, y - h / 2 - 0.09, zFace - 0.035, w + 0.18, 0.06, 0.10);
}

function makeMaterials(look) {
  const materials = [], M = {};
  const add = (key, color) => { M[key] = materials.length; materials.push({ name: key, color: linear(color) }); };
  add('wall', mix(P.cream, P.sand, 0.12));
  add('wallLight', P.ivory);
  add('roof', mix(P.charcoal, P.teal, 0.32));
  add('roofUnder', mix(P.charcoal, P.teal, 0.32));
  add('roofRib', mix(P.charcoal, P.teal, 0.37));
  add('floor', mix(P.sand, P.cream, 0.18));
  add('floorLine', P.butter);
  add('trim', P.ivory);
  add('accent', look.accent);
  add('accent2', look.accent2);
  add('door', look.door);
  add('glass', mix(P.sky, P.white, 0.18));
  add('dark', P.charcoal);
  add('steel', mix(P.steel, P.navy, 0.22));
  add('wood', look.wood);
  add('clay', P.clay);
  add('sand', P.sand);
  add('brass', P.brass);
  add('leaf', P.sage);
  add('leaf2', P.mint);
  add('engine', look.engine);
  add('rubber', P.charcoal);
  add('light', P.ivory);
  add('sign', [255, 255, 255]);
  // Original opaque green panes, kept flat and free of reflection streaks.
  materials[M.glass].color = [0.3467, 0.62396, 0.55834, 1];
  materials[M.door].color = [0.13843, 0.26225, 0.22697, 1];
  return { materials, M };
}

function addDoor(M, row, isB, signRegion) {
  const { x: ex, z: ez } = row.entrance;
  const dw = isB ? 0.42 : 0.65, dh = isB ? 1.40 : 1.60, bottom = 0.18, mid = bottom + dh / 2;
  // Frames are separate jambs. A full cream rectangle used to cover the leaf.
  box(M.dark, ex, mid + 0.025, ez - 0.105, dw + 0.15, dh + 0.14, 0.10);
  box(M.door, ex, mid, ez - 0.037, dw, dh, 0.05);
  for (const side of [-1, 1]) box(M.trim, ex + side * (dw / 2 + 0.04), mid + 0.02, ez - 0.07, 0.07, dh + 0.12, 0.17);
  box(M.trim, ex, bottom + dh + 0.06, ez - 0.07, dw + 0.15, 0.08, 0.17);
  box(M.trim, ex, bottom + 0.02, ez - 0.07, dw + 0.15, 0.04, 0.17);
  const glassY = bottom + dh - 0.30;
  decal(M.glass, ex, glassY, ez - 0.006, dw - 0.17, 0.28, '+z');
  for (const dx of [-0.22, 0, 0.22]) box(M.brass, ex + dx * dw, bottom + 0.51, ez - 0.004, 0.014, 0.72, 0.012);
  box(M.steel, ex + dw * 0.29, mid, ez - 0.012, 0.07, 0.11, 0.016);
  cylinder(M.brass, ex + dw * 0.29, mid, ez + 0.020, 0.027, 0.054, { axis: 'z', seg: 8, res: 0.1 });
  const stepZ = isB ? ez + 0.15 : ez - 0.10;
  box(M.floor, ex, 0.05, stepZ, 0.90, 0.10, 0.28);
  box(M.floor, ex, 0.14, stepZ - 0.08, 0.80, 0.08, 0.20);

  const canopyZ = ez - 0.19, canopyY = isB ? 1.95 : 2.18, canopyW = isB ? 0.85 : 1.04;
  box(M.accent, ex, canopyY, canopyZ, canopyW, 0.08, 0.45);
  box(M.accent2, ex, canopyY - 0.055, canopyZ + 0.18, canopyW, 0.035, 0.08);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.trim : M.accent2, ex + (i - 2.5) * canopyW / 6, canopyY - 0.08, canopyZ + 0.18, canopyW / 12, 0.025, 0.08);
  for (const dx of [-canopyW * 0.38, canopyW * 0.38]) {
    const brace = box(M.steel, ex + dx, canopyY - 0.12, canopyZ - 0.07, 0.025, 0.20, 0.025);
    transform(brace, { rotX: -34, about: [ex + dx, canopyY - 0.12, canopyZ - 0.07] });
  }
  const lampY = isB ? 1.80 : 2.01, lampX = ex - (isB ? 0.48 : 0.44);
  box(M.dark, lampX, lampY, ez - 0.11, 0.10, 0.16, 0.10);
  box(M.light, lampX, lampY, ez - 0.053, 0.065, 0.10, 0.014);
  const plateY = isB ? 2.23 : 2.57;
  box(M.accent, ex, plateY, ez - 0.135, 0.62, 0.22, 0.065);
  atlasDecal(M.sign, ex, plateY, ez - 0.097, 0.57, 0.13, '+z', signRegion);
}

function bench(M, x, z, floorY = 0.18) {
  const start = allParts().length;
  for (const dx of [-0.39, 0.39]) for (const dz of [-0.14, 0.14])
    box(M.steel, x + dx, 0.29, z + dz, 0.055, 0.54, 0.055);
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.57, z + (i - 1) * 0.105, 0.90, 0.065, 0.09);
  for (const dx of [-0.39, 0.39]) box(M.wood, x + dx, 0.78, z - 0.14, 0.055, 0.45, 0.055);
  box(M.wood, x, 0.82, z - 0.14, 0.90, 0.08, 0.055);
  for (const p of allParts().slice(start)) transform(p, { move: [0, floorY - 0.02, 0] });
}

function bin(M, x, z, tint, floorY = 0.18) {
  const body = roundedBox(tint, x, floorY + 0.26, z, 0.32, 0.52, 0.34, 0.025, { seg: 1, res: 10 });
  box(M.trim, x, floorY + 0.53, z, 0.35, 0.055, 0.37);
  box(M.dark, x, floorY + 0.56, z + 0.04, 0.13, 0.018, 0.10);
  return body;
}

function airframeTrolley(M, x, z) {
  const start = allParts().length;
  // A low towable inspection stand leaves the clear central floor stripe open.
  for (const sx of [-0.52, 0.52]) {
    cylinder(M.rubber, x + sx, 0.28, z, 0.16, 0.11, { axis: 'x', seg: 10, res: 0.2 });
    cylinder(M.steel, x + sx + Math.sign(sx) * 0.06, 0.28, z, 0.075, 0.025, { axis: 'x', seg: 8, res: 0.2 });
    box(M.steel, x + sx * 0.65, 0.56, z, 0.055, 0.56, 0.055);
  }
  box(M.accent, x, 0.83, z - 0.05, 1.34, 0.12, 1.05);
  box(M.trim, x, 0.93, z - 0.05, 1.12, 0.08, 0.78);
  box(M.accent2, x, 1.12, z - 0.10, 0.72, 0.30, 0.18);
  box(M.dark, x, 1.31, z - 0.10, 0.44, 0.06, 0.17);
  for (const p of allParts().slice(start)) transform(p, { move: [0, 0.06, 0] });
  // A wing inspection jig distinguishes the airframe shop from the engine bay.
  extrudedPolygon(M.trim, [[x - 1.00, 1.40, z - 0.35], [x + 1.00, 1.40, z - 0.35],
    [x + 0.78, 1.40, z + 0.20], [x - 0.78, 1.40, z + 0.20]], [0, 0.06, 0]);
  box(M.accent2, x, 1.465, z - 0.22, 1.78, 0.012, 0.035);
}

function engineStand(M, x, z) {
  const y = 0.93;
  box(M.steel, x, 0.22, z - 0.06, 1.25, 0.07, 0.82);
  for (const sx of [-0.48, 0.48]) for (const sz of [-0.28, 0.28])
    cylinder(M.rubber, x + sx, 0.30, z + sz, 0.12, 0.09, { axis: 'x', seg: 8, res: 0.2 });
  for (const sx of [-0.34, 0.34]) box(M.accent, x + sx, 0.60, z, 0.07, 0.70, 0.07);
  cylinder(M.engine, x, y, z, 0.49, 0.90, { axis: 'z', seg: 14, res: 0.2 });
  cylinder(M.dark, x, y, z + 0.46, 0.40, 0.07, { axis: 'z', seg: 14, res: 0.2 });
  cylinder(M.steel, x, y, z + 0.505, 0.31, 0.025, { axis: 'z', seg: 12, res: 0.2 });
  cylinder(M.dark, x, y, z + 0.522, 0.10, 0.035, { axis: 'z', seg: 10, res: 0.2 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, bx = x + Math.cos(a) * 0.195, by = y + Math.sin(a) * 0.195;
    const blade = box(M.accent2, bx, by, z + 0.54, 0.045, 0.23, 0.018);
    transform(blade, { rotZ: i * 45 + 30, about: [bx, by, z + 0.54] });
  }
  cylinder(M.accent, x, y, z + 0.55, 0.08, 0.055, { axis: 'z', seg: 10, res: 0.2 });
  for (const a of [-1, 1]) box(M.steel, x + a * 0.60, 0.57, z + 0.18, 0.07, 0.72, 0.07);
  box(M.wood, x, 1.52, z - 0.74, 1.25, 0.08, 0.48);
  box(M.accent, x, 1.68, z - 0.74, 0.86, 0.24, 0.10);
}

function interior(M, row, type, isB, center, coreLeft, coreRight, frontZ, rearZ, roofAt) {
  const floorY = 0.181, bay = (coreRight - coreLeft - 0.30) / 4;
  for (const x of [center - bay, center + bay]) {
    decal(M.floorLine, x, floorY, (frontZ + rearZ) / 2, 0.045, frontZ - rearZ - 0.35, 'up');
    decal(M.floorLine, x, floorY + 0.001, frontZ - 0.175, 0.18, 0.04, 'up');
  }
  decal(M.floorLine, center, floorY, rearZ + 1.40, 0.06, 1.5, 'up');

  // Interior columns and shallow roof purlins frame, but do not close, the opening.
  const rows = isB ? [-2.7, 0.05, 2.75] : [-2.45, 0.25, 2.90];
  for (const z of rows) {
    const ceiling = roofAt(center, z);
    if (!isB) {
      for (const x of [coreLeft + 0.28, center, coreRight - 0.28])
        box(M.trim, x, ceiling - 0.16, z, 0.07, 0.10, 0.11);
      box(M.steel, center, ceiling - 0.15, z, coreRight - coreLeft - 0.48, 0.06, 0.06);
    }
    for (const x of [center - 2.1, center + 2.1]) {
      const lightY = roofAt(x, z) - 0.14;
      box(M.dark, x, lightY, z + 0.03, 0.88, 0.085, 0.14);
      box(M.light, x, lightY - 0.045, z + 0.03, 0.75, 0.025, 0.10);
    }
  }

  // Storage benches, readable tools and colored service cases line the rear
  // wall without filling the hangar bay.
  const benchZ = rearZ + 0.65;
  for (const x of [center - 3.45, center + 3.45]) {
    box(M.wood, x, 0.96, benchZ, 1.55, 0.09, 0.72);
    for (const dx of [-0.58, 0.58]) for (const dz of [-0.23, 0.23]) box(M.steel, x + dx, 0.55, benchZ + dz, 0.06, 0.78, 0.06);
    for (let i = 0; i < 5; i++) {
      const bx = x - 0.59 + i * 0.295;
      box(i % 2 ? M.accent : M.accent2, bx, 1.18 + (i % 2) * 0.06, benchZ - 0.05, 0.20, 0.34 + (i % 2) * 0.12, 0.32);
      box(M.trim, bx, 1.30 + (i % 2) * 0.06, benchZ + 0.12, 0.11, 0.025, 0.018);
    }
    box(M.dark, x, 1.56, benchZ - 0.38, 1.35, 0.72, 0.045);
    for (let i = 0; i < 6; i++) box(M.steel, x - 0.55 + i * 0.22, 1.57, benchZ - 0.345, 0.035, 0.45, 0.025);
  }
  if (type === '02') airframeTrolley(M, center + 1.65, frontZ - 1.65);
  else engineStand(M, center + 1.65, frontZ - 1.80);
  serviceDesk(M, coreLeft + 1.30, frontZ - 1.85);
}

function serviceDesk(M, x, z) {
  box(M.wood, x, 1.02, z, 1.04, 0.08, 0.56);
  for (const dx of [-0.42, 0.42]) for (const dz of [-0.19, 0.19])
    box(M.steel, x + dx, 0.59, z + dz, 0.045, 0.82, 0.045);
  box(M.steel, x + 0.10, 1.12, z - 0.06, 0.19, 0.12, 0.16);
  box(M.dark, x + 0.10, 1.31, z - 0.06, 0.44, 0.31, 0.065);
  decal(M.glass, x + 0.10, 1.31, z - 0.023, 0.36, 0.23, '+z');
  box(M.light, x + 0.01, 1.32, z - 0.018, 0.12, 0.018, 0.005);
  box(M.light, x + 0.06, 1.26, z - 0.018, 0.22, 0.018, 0.005);
  box(M.steel, x + 0.10, 1.069, z + 0.15, 0.36, 0.018, 0.13);
  box(M.accent2, x - 0.32, 1.13, z, 0.19, 0.14, 0.23);
  box(M.light, x - 0.32, 1.205, z, 0.14, 0.012, 0.17);
  for (const dx of [-0.13, 0.13]) for (const dz of [-0.12, 0.12])
    box(M.steel, x + dx, 0.40, z + 0.48 + dz, 0.035, 0.44, 0.035);
  roundedBox(M.accent, x, 0.64, z + 0.48, 0.36, 0.06, 0.34, 0.025, { seg: 1, res: 10 });
  for (const dx of [-0.14, 0.14]) box(M.steel, x + dx, 0.82, z + 0.61, 0.025, 0.35, 0.025);
  box(M.accent, x, 0.94, z + 0.61, 0.34, 0.16, 0.035);
}

function gableRibs(M, w, roof) {
  for (let x = -w / 2 + 0.44; x <= w / 2 - 0.42; x += 0.70) {
    for (const zEnd of [roof.z0 + 0.10, roof.z1 - 0.10]) {
      const z = (zEnd + roof.cz) / 2, y = roof.yAt(z) + 0.008;
      const rise = roof.peak - roof.yAt(zEnd), run = roof.cz - zEnd;
      const rib = box(M.roofRib, x, y, z, 0.018, 0.012, Math.hypot(run, rise));
      transform(rib, { rotX: -Math.atan(rise / run) * 180 / Math.PI, about: [x, y, z] });
    }
  }
}

function curvedRibs(M, roof, z0, z1) {
  const profiles = 16;
  for (const z of [z0 + 0.42, (z0 + z1) / 2, z1 - 0.42]) {
    for (let i = 2; i < profiles - 2; i++) {
      const a = Math.PI - i * Math.PI / profiles, b = Math.PI - (i + 1) * Math.PI / profiles;
      const p = (t) => {
        const y = roof.eave + roof.ry * Math.sin(t);
        return [roof.cx + roof.rx * Math.cos(t), y + Math.min(0.006, (roof.eave + roof.ry - y) / 2), z];
      };
      const p0 = p(a), p1 = p(b), dx = p1[0] - p0[0], dy = p1[1] - p0[1];
      mesh(M.roofRib, [quad([p0[0], p0[1], z - 0.0175], [p1[0], p1[1], z - 0.0175],
        [p1[0], p1[1], z + 0.0175], [p0[0], p0[1], z + 0.0175], [-dy, dx, 0])]);
    }
  }
}

function roofVent(M, x, z, baseY) {
  box(M.steel, x, baseY + 0.025, z, 0.62, 0.05, 0.52);
  box(M.roofUnder, x, baseY + 0.065, z, 0.48, 0.035, 0.39);
  cylinder(M.steel, x, baseY + 0.17, z, 0.13, 0.20, { seg: 10, res: 0.2 });
  cylinder(M.accent, x, baseY + 0.285, z, 0.22, 0.045, { seg: 10, res: 0.2 });
  for (let i = 0; i < 4; i++) box(M.dark, x + (i - 1.5) * 0.055, baseY + 0.17, z + 0.132, 0.025, 0.13, 0.018);
}

function exteriorUtilities(M, row, isB, coreLeft, coreRight, roofAt) {
  const W = row.w, D = row.d, sideTop = isB ? 3.73 : 3.28;
  const pipes = isB ? [[coreLeft + 0.10, -D / 2 + 0.36, sideTop], [W / 2 - 0.20, -row.entrance.z + 0.40, 2.46]]
    : [[-W / 2 + 0.10, -D / 2 + 0.36, sideTop], [W / 2 - 0.10, -D / 2 + 0.36, sideTop]];
  for (const [x, z, top] of pipes) {
    const bottom = 0.28, h = top - bottom;
    cylinder(M.steel, x, (top + bottom) / 2, z, 0.035, h, { seg: 8, res: 10 });
    for (const y of [0.56, 1.55, top - 0.32]) box(M.accent2, x, y, z + 0.035, 0.12, 0.045, 0.11);
    box(M.steel, x, 0.24, z + 0.09, 0.045, 0.08, 0.24);
  }
  // Rear mounting fits between the original wall and its roof overhang.
  // The earlier large side unit was almost completely buried in the side wall.
  const acX = isB ? row.entrance.x : 3.35, wallZ = isB ? -row.entrance.z + 0.06 : -D / 2 + 0.18;
  const acY = isB ? 2.0 : 1.02;
  box(M.trim, acX, acY, wallZ - 0.075, 0.86, 0.60, 0.14);
  cylinder(M.dark, acX - 0.15, acY, wallZ - 0.153, 0.20, 0.018, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.steel, acX - 0.15, acY, wallZ - 0.167, 0.065, 0.018, { axis: 'z', seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) box(M.steel, acX + 0.26, acY - 0.18 + i * 0.105, wallZ - 0.151, 0.18, 0.025, 0.012);
  for (const x of [acX - 0.28, acX + 0.28]) box(M.steel, x, acY - 0.33, wallZ - 0.065, 0.055, 0.06, 0.16);

  const ventXs = isB ? [coreLeft + 0.70, coreRight - 0.70] : [-2.35, 2.35];
  const ventZ = isB ? -1.30 : -2.30;
  for (const x of ventXs) {
    const roofY = roofAt(x, ventZ);
    roofVent(M, x, ventZ, roofY - 0.05);
  }
}

function outsideLife(M, row, isB, index) {
  const { x: ex, z: ez } = row.entrance;
  if (!isB) {
    bench(M, ex + 1.16, ez - 0.56);
    bin(M, ex + 2.10, ez - 0.48, M.accent);
    bin(M, ex + 2.50, ez - 0.48, M.accent2);
    plant(M, row.w / 2 - 0.60, 0.18, row.d / 2 - 0.55, 0.90);
  } else {
    bench(M, -row.w / 2 + 0.85, row.d / 2 - 0.68);
    bin(M, ex - 0.65, ez + 0.30, M.accent, 0);
    bin(M, ex + 0.65, ez + 0.30, M.accent2, 0);
    plant(M, ex + 0.65, 0, ez + 0.76, 0.82);
  }
  // A small steel bicycle hoop sits beside the approach, entirely within the site.
  const rackX = isB ? -row.w / 2 + 2.00 : ex + 2.95;
  const rackZ = isB ? row.d / 2 - 0.79 : ez - 0.55;
  bicycle(M, rackX, rackZ);
}

function beam(M, a, b, width = 0.025) {
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
  const part = box(M, x, y, z, Math.hypot(b[0] - a[0], b[1] - a[1]), width, width);
  transform(part, { rotZ: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, about: [x, y, z] });
}

function bicycle(M, x, z) {
  for (const dx of [-0.30, 0.30]) box(M.steel, x + dx, 0.39, z, 0.045, 0.42, 0.045);
  box(M.steel, x, 0.60, z, 0.64, 0.045, 0.045);
  const wheelY = 0.38, frameZ = z + 0.12;
  for (const dx of [-0.34, 0.34]) {
    cylinder(M.rubber, x + dx, wheelY, frameZ, 0.20, 0.035, { axis: 'z', seg: 10, res: 1 });
    cylinder(M.steel, x + dx, wheelY, frameZ + 0.021, 0.148, 0.012, { axis: 'z', seg: 10, res: 1 });
    cylinder(M.dark, x + dx, wheelY, frameZ + 0.030, 0.052, 0.012, { axis: 'z', seg: 8, res: 1 });
  }
  const rear = [x - 0.34, wheelY, frameZ + 0.04], front = [x + 0.34, wheelY, frameZ + 0.04];
  const crank = [x - 0.02, wheelY + 0.02, frameZ + 0.04], saddle = [x - 0.15, 0.69, frameZ + 0.04];
  const head = [x + 0.21, 0.70, frameZ + 0.04];
  for (const [a, b] of [[rear, saddle], [saddle, crank], [rear, crank], [saddle, head], [head, crank], [head, front]]) beam(M.accent, a, b);
  beam(M.steel, saddle, [saddle[0], 0.76, saddle[2]]);
  box(M.dark, saddle[0], 0.78, saddle[2], 0.18, 0.045, 0.11);
  beam(M.steel, head, [head[0] + 0.03, 0.81, head[2]]);
  box(M.steel, head[0] + 0.03, 0.81, head[2], 0.04, 0.025, 0.24);
  box(M.trim, head[0] + 0.05, 0.75, head[2] + 0.035, 0.05, 0.05, 0.035);
}

function addWindowsAndFurnishings(M, row, isB, coreLeft, coreRight, rearZ) {
  const xFaceL = coreLeft + 0.15;
  const xFaceR = coreRight - 0.15;
  const zs = isB ? [-2.55, 0.08, 2.62] : [-2.45, 0.20, 2.70];
  for (const z of [zs[0], zs[2]]) {
    windowAt(M, -1, xFaceL, 2.10, z, 1.22, 0.82);
    if (!isB) windowAt(M, 1, xFaceR, 2.10, z, 1.22, 0.82);
  }
  const rearFace = rearZ - 0.015;
  for (const x of [coreLeft + (coreRight - coreLeft) * 0.24, (coreLeft + coreRight) / 2, coreRight - (coreRight - coreLeft) * 0.24])
    rearWindow(M, rearFace, x, 2.25, 1.18, 0.78);
  // Compact shelves, labeled cases and a row of engine tools are physically
  // behind the glazing and remain visible through the open hangar mouth.
  for (const x of [coreLeft + 0.72, coreRight - 0.72]) {
    for (const y of [0.82, 1.28, 1.74]) {
      box(M.wood, x, y, rearZ + 0.60, 0.94, 0.045, 0.32);
      for (let i = 0; i < 4; i++) box(i % 2 ? M.accent : M.accent2, x - 0.34 + i * 0.22, y + 0.15, rearZ + 0.59, 0.16, 0.25, 0.24);
    }
  }
}

function buildA(row, M, type, index, atlasIndex, roofY) {
  const W = row.w, D = row.d, backZ = -D / 2 + 0.195, frontZ = D / 2 - 0.287;
  // Only the original enclosed floor, with the eaves overhanging it.
  box(M.floor, 0, 0.09, -0.046, W - 0.30, 0.18, D - 0.482);
  const roof = gableRoof(M, row);
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.15);
    box(M.wall, x - side * 0.08, 1.755, -0.046, 0.16, 3.15, D - 0.482);
    extrudedPolygon(M.wall, [[x, 3.33, backZ], [x, 3.33, frontZ], [x, roof.peak - 0.10, roof.cz]], [-side * 0.16, 0, 0]);
  }
  box(M.wall, 0, 1.755, backZ + 0.06, W - 0.30, 3.15, 0.15);
  box(M.wallLight, 0, 0.32, backZ + 0.15, W - 0.62, 0.20, 0.035);
  gableRibs(M, W, roof);
  // Source posts stay 140 mm thick, below the restored 450 mm cream beam.
  for (const x of [-W / 2 + 0.15, 0, W / 2 - 0.15]) {
    box(M.trim, x, 1.755, frontZ - 0.07, 0.14, 3.15, 0.14);
    box(M.accent2, x, 0.38, frontZ + 0.01, 0.14, 0.30, 0.035);
  }
  box(M.wall, 0, 3.225, frontZ - 0.05, W - 0.30, 0.45, 0.15);
  for (const y of [2.935, 3.055, 3.175]) {
    for (const side of [-1, 1]) box(M.roof, side * ((W - 0.55) / 4 + 0.0625), y, frontZ + 0.03, (W - 0.55) / 2, 0.07, 0.07);
  }
  box(M.accent, W / 2 - 1.15, 3.29, frontZ + 0.04, 1.40, 0.12, 0.035);
  atlasDecal(M.sign, W / 2 - 1.15, 3.29, frontZ + 0.0625, 1.32, 0.095, '+z', [140, atlasIndex * 128 + 94, 364, 27]);

  // Original far-left personnel wall; the rest of the front remains open.
  box(M.wall, row.entrance.x, 1.53, row.entrance.z - 0.24, 1.06, 2.70, 0.26);
  addDoor(M, row, false, [0, atlasIndex * 128 + 94, 122, 27]);
  const signZ = frontZ + 0.13;
  box(M.accent, 0, 3.36, signZ, 3.72, 0.68, 0.095);
  atlasDecal(M.sign, 0, 3.36, signZ + 0.0525, 3.58, 0.61, '+z', [0, atlasIndex * 128 + 3, 506, 80]);

  addWindowsAndFurnishings(M, row, false, -W / 2, W / 2, backZ);
  interior(M, row, type, false, 0, -W / 2, W / 2, frontZ, backZ, roofY);
  exteriorUtilities(M, row, false, -W / 2, W / 2, roofY);
  outsideLife(M, row, false, index);
}

function buildB(row, M, type, index, atlasIndex, roofY) {
  const W = row.w, D = row.d, H = row.h, left = -W / 2, right = W / 2 - 1.40;
  const coreCenter = (left + right) / 2, backZ = -D / 2 + 0.15, frontZ = D / 2 - 0.24;
  const roof = barrelRoof(M.roof, left, right, -D / 2, D / 2 - 0.09, 3.83, H, 0.08);
  box(M.floor, coreCenter, 0.09, -0.045, right - left - 0.30, 0.18, D - 0.39);
  const sideLeft = left + 0.23, sideRight = right - 0.23;
  for (const x of [sideLeft, sideRight]) box(M.wall, x, 2.005, -0.045, 0.16, 3.65, D - 0.39);
  archEndWall(M.wall, left + 0.15, right - 0.15, backZ - 0.015, 0.15, 0.18, roof);
  archEndWall(M.wall, left, right, D / 2 - 0.17, 0.08, 3.73, roof);
  // Open main frontage, with the source's characteristic outer posts and
  // centre support left visible beneath the arch.
  for (const x of [left + 0.15, coreCenter, right - 0.15]) {
    box(M.trim, x, 2.005, frontZ - 0.07, 0.14, 3.65, 0.14);
    box(M.accent2, x, 0.38, frontZ + 0.01, 0.14, 0.30, 0.035);
  }
  box(M.wall, coreCenter, 3.725, frontZ - 0.05, right - left - 0.30, 0.45, 0.15);
  for (const y of [3.435, 3.555, 3.675]) {
    for (const side of [-1, 1]) box(M.roof, coreCenter + side * ((right - left - 0.55) / 4 + 0.0625), y, frontZ + 0.03, (right - left - 0.55) / 2, 0.07, 0.07);
  }
  box(M.accent, right - 1.15, 3.79, frontZ + 0.04, 1.40, 0.12, 0.035);
  atlasDecal(M.sign, right - 1.15, 3.79, frontZ + 0.0625, 1.32, 0.095, '+z', [140, atlasIndex * 128 + 94, 364, 27]);
  curvedRibs(M, roof, -D / 2 + 0.36, D / 2 - 0.36);

  // Measured low office annex, with its opaque slate roof and cream parapet.
  const ex = row.entrance.x, ez = row.entrance.z, wingLeft = ex - 0.70, wingRight = ex + 0.70;
  const wingBack = -ez + 0.06, wingFront = ez - 0.15;
  const wingCx = (wingLeft + wingRight) / 2, wingW = wingRight - wingLeft;
  box(M.floor, wingCx, 0.10, -0.045, 1.55, 0.16, 2 * ez - 0.06);
  for (const x of [wingLeft + 0.07, wingRight - 0.07]) box(M.wall, x, 1.28, -0.045, 0.14, 2.20, wingFront - wingBack);
  box(M.wall, wingCx, 1.28, wingBack + 0.07, wingW, 2.20, 0.14);
  box(M.wall, wingCx, 1.28, wingFront - 0.07, wingW, 2.20, 0.14);
  box(M.roof, wingCx, 2.445, -0.045, 1.80, 0.13, 2 * ez + 0.19);
  for (const x of [ex - 0.90, ex + 0.90]) box(M.wall, x, 2.52, -0.045, 0.10, 0.28, 2 * ez + 0.19);
  for (const z of [-ez - 0.14, ez + 0.05]) box(M.wall, ex, 2.52, z, 1.80, 0.28, 0.10);
  for (const x of [wingLeft, wingRight]) box(M.accent, x, 0.32, -0.045, 0.035, 0.28, wingFront - wingBack);
  // Office windows and a real framed door; the opening to the main hangar is untouched.
  for (const z of [-0.045 - (wingFront - wingBack) * 0.27, -0.045 + (wingFront - wingBack) * 0.27])
    windowAt(M, 1, wingRight, 1.145, z, 0.60, 0.70);
  for (const x of [ex - 0.35, ex + 0.35]) rearWindow(M, wingBack, x, 1.22, 0.266, 0.65);
  addDoor(M, row, true, [0, atlasIndex * 128 + 94, 122, 27]);
  const signZ = D / 2 - 0.10;
  box(M.accent, coreCenter, 3.86, signZ, 3.94, 0.72, 0.14);
  atlasDecal(M.sign, coreCenter, 3.86, signZ + 0.075, 3.80, 0.65, '+z', [0, atlasIndex * 128 + 3, 506, 80]);
  box(M.dark, coreCenter, 4.245, D / 2 - 0.025, 0.60, 0.055, 0.05);
  box(M.light, coreCenter, 4.215, D / 2 - 0.026, 0.48, 0.018, 0.04);

  // Rear room windows and the maintenance fit-out remain visible from the
  // open entrance; the low office wing keeps its long windowed elevation.
  addWindowsAndFurnishings(M, row, true, left, right, backZ);
  interior(M, row, type, true, coreCenter, left, right, frontZ, backZ, roofY);
  exteriorUtilities(M, row, true, left, right, roofY);
  outsideLife(M, row, true, index);
}

export default async function make(row) {
  const short = row.short || row.id || '';
  const match = short.match(/t11-(02|03)-([ab])-v1$/i);
  if (!match) throw new Error(`Unexpected T11 bundle model: ${short}`);
  const type = match[1], isB = match[2].toLowerCase() === 'b', index = Number(type) - 2, atlasIndex = index * 2 + (isB ? 1 : 0);
  const look = [
    { accent: P.teal, accent2: P.butter, door: mix(P.teal, P.navy, 0.42), wood: [214, 184, 144], engine: P.steel },
    { accent: mix(P.clay, P.peach, 0.45), accent2: P.mint, door: mix(P.navy, P.charcoal, 0.18), wood: [150, 108, 78], engine: P.steel },
    { accent: P.mint, accent2: P.clay, door: mix(P.teal, P.navy, 0.46), wood: [214, 184, 144], engine: P.steel },
    { accent: P.butter, accent2: P.teal, door: mix(P.navy, P.charcoal, 0.20), wood: [150, 108, 78], engine: P.clay },
  ][atlasIndex];
  const { materials, M } = makeMaterials(look), textures = [await signAtlas()];
  materials[M.sign].texture = 0;
  const roofAt = isB
    ? (x) => {
      const rx = (row.w - 1.40) / 2, cx = -0.70;
      const q = Math.max(-1, Math.min(1, (x - cx) / rx));
      return row.h - 0.90 + 0.90 * Math.sqrt(1 - q * q);
    }
    : (_x, z) => row.h - 0.0683 - 0.80 * Math.abs(z + 0.046) / ((row.d - 0.182) / 2);
  if (!row.entrance || row.entrance.nx !== 0 || row.entrance.nz !== 1)
    throw new Error(`Unexpected entrance for ${short}`);
  if (isB) buildB(row, M, type, atlasIndex, atlasIndex, roofAt);
  else buildA(row, M, type, atlasIndex, atlasIndex, roofAt);
  return { materials, textures, bake: { strength: 0.15 } };
}
