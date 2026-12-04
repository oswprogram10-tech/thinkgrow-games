// Four T11 aviation-maintenance buildings.  The main workshop stays open at
// the street end; A keeps its mono-pitch roof, while B keeps its barrel roof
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

function monoRoof(material, w, d, top, frontY, thickness) {
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  const topPts = [[x0, top, z0], [x1, top, z0], [x1, frontY, z1], [x0, frontY, z1]];
  const lowPts = topPts.map(([x, y, z]) => [x, y - thickness, z]);
  const slope = (top - frontY) / d, n = norm([0, 1, slope]);
  mesh(material, [
    quad(topPts[0], topPts[3], topPts[2], topPts[1], n),
    quad(lowPts[0], lowPts[1], lowPts[2], lowPts[3], [0, -1, -slope]),
    quad(topPts[0], topPts[1], lowPts[1], lowPts[0], [0, 0, -1]),
    quad(topPts[3], lowPts[3], lowPts[2], topPts[2], [0, 0, 1]),
    quad(topPts[0], lowPts[0], lowPts[3], topPts[3], [-1, 0, 0]),
    quad(topPts[1], topPts[2], lowPts[2], lowPts[1], [1, 0, 0]),
  ]);
}

function barrelRoof(material, left, right, z0, z1, eave, peak, thickness) {
  const cx = (left + right) / 2, rx = (right - left) / 2, ry = peak - eave, segments = 18;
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
      quad(outer[0], inner[0], inner[3], outer[3], [-1, 0, 0]),
      quad(outer[1], outer[2], inner[2], inner[1], [1, 0, 0]),
    ]);
  }
  return { cx, rx, ry, eave, yAt(x) {
    const u = Math.max(-0.999, Math.min(0.999, (x - cx) / rx));
    return eave + ry * Math.sqrt(1 - u * u);
  } };
}

function extrudedPolygon(material, outline, delta) {
  const center = outline.reduce((a, p) => a.map((v, k) => v + p[k] / outline.length), [0, 0, 0]);
  const normal = norm(cross(outline[1].map((v, k) => v - outline[0][k]), outline[2].map((v, k) => v - outline[0][k])));
  const shifted = outline.map((p) => p.map((v, k) => v + delta[k]));
  const shiftedCenter = center.map((v, k) => v + delta[k]);
  const faces = [];
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    faces.push(face([center, outline[i], outline[j]], normal));
    faces.push(face([shiftedCenter, shifted[j], shifted[i]], normal.map((v) => -v)));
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
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, px = x + Math.cos(a) * 0.095 * scale, pz = z + Math.sin(a) * 0.095 * scale;
    const leaf = box(i % 2 ? M.leaf2 : M.leaf, px, y + 0.39 * scale, pz, 0.22 * scale, 0.07 * scale, 0.11 * scale);
    transform(leaf, { rotY: i * 72, rotZ: i % 2 ? -24 : 24, about: [px, y + 0.39 * scale, pz] });
  }
}

function windowAt(M, side, xFace, y, z, w, h) {
  // On side elevations, window width runs along z.  The clean pane sits a few
  // millimetres proud of its backing, with the separate painted frame outside it.
  const out = side * 0.055, frame = M.trim;
  box(M.dark, xFace + side * 0.012, y, z, 0.035, h + 0.12, w + 0.12);
  decal(M.glass, xFace + side * 0.039, y, z, h * 0.95, w * 0.95, side > 0 ? '+x' : '-x');
  box(frame, xFace + side * out, y - h / 2 - 0.045, z, 0.055, 0.055, w + 0.11);
  box(frame, xFace + side * out, y + h / 2 + 0.045, z, 0.055, 0.055, w + 0.11);
  for (const s of [-1, 1]) box(frame, xFace + side * out, y, z + s * (w / 2 + 0.045), 0.055, h + 0.055, 0.055);
  box(frame, xFace + side * (out + 0.015), y, z, 0.032, h * 0.90, 0.032);
  box(M.steel, xFace + side * (out + 0.025), y - h / 2 - 0.09, z, 0.13, 0.06, w + 0.18);
}

function rearWindow(M, zFace, x, y, w, h) {
  box(M.dark, x, y, zFace - 0.01, w + 0.12, h + 0.12, 0.04);
  decal(M.glass, x, y, zFace - 0.036, w * 0.95, h * 0.94, '-z');
  for (const xx of [-1, 1]) box(M.trim, x + xx * (w / 2 + 0.045), y, zFace - 0.06, 0.055, h + 0.06, 0.055);
  for (const yy of [-1, 1]) box(M.trim, x, y + yy * (h / 2 + 0.045), zFace - 0.06, w + 0.11, 0.055, 0.055);
  box(M.trim, x, y, zFace - 0.064, 0.04, h * 0.90, 0.035);
  box(M.steel, x, y - h / 2 - 0.09, zFace - 0.075, w + 0.18, 0.06, 0.14);
}

function makeMaterials(look) {
  const materials = [], M = {};
  const add = (key, color) => { M[key] = materials.length; materials.push({ name: key, color: linear(color) }); };
  add('wall', mix(P.cream, P.sand, 0.12));
  add('wallLight', P.ivory);
  add('roof', mix(P.navy, P.teal, 0.30));
  add('roofUnder', mix(P.navy, P.sky, 0.28));
  add('roofRib', mix(P.navy, P.teal, 0.53));
  add('floor', mix(P.sand, P.cream, 0.18));
  add('floorLine', P.butter);
  add('trim', P.ivory);
  add('accent', look.accent);
  add('accent2', look.accent2);
  add('door', look.door);
  add('glass', mix(P.sky, P.teal, 0.12));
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
  return { materials, M };
}

function addDoor(M, row, index, signRegion, canopyLimit) {
  const { x: ex, z: ez } = row.entrance;
  const plane = ez - 0.07;
  const dw = index === 1 ? 0.82 : 0.76;
  box(M.dark, ex, 1.105, plane + 0.02, dw + 0.16, 2.25, 0.09);
  box(M.trim, ex, 1.13, plane + 0.052, dw + 0.10, 2.16, 0.045);
  box(M.door, ex, 1.12, plane + 0.03, dw, 2.04, 0.035);
  // Upper light and lower enamel panels stay distinct from the dark, saturated leaf.
  box(M.trim, ex, 1.68, plane + 0.052, dw - 0.15, 0.77, 0.025);
  decal(M.glass, ex, 1.68, ez - 0.004, dw - 0.23, 0.65, '+z');
  box(M.accent2, ex, 0.52, plane + 0.052, dw - 0.16, 0.36, 0.025);
  cylinder(M.brass, ex + dw * 0.29, 1.06, ez - 0.015, 0.025, 0.05, { axis: 'z', seg: 8, res: 0.1 });
  for (const dx of [-1, 1]) box(M.trim, ex + dx * (dw / 2 + 0.08), 1.13, plane + 0.045, 0.08, 2.22, 0.08);
  box(M.trim, ex, 2.25, plane + 0.045, dw + 0.20, 0.09, 0.08);
  box(M.floor, ex, 0.055, ez - 0.17, 1.08, 0.11, 0.28);
  box(M.floor, ex, 0.12, ez - 0.22, 0.96, 0.12, 0.18);

  const canopyZ = Math.min(ez - 0.11, canopyLimit - 0.24);
  const canopyY = 2.48;
  box(M.accent, ex, canopyY, canopyZ, 1.18, 0.10, 0.42);
  box(M.accent2, ex, canopyY - 0.077, canopyZ + 0.145, 1.18, 0.045, 0.09);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.trim : M.accent2, ex - 0.48 + i * 0.192, canopyY - 0.08, canopyZ + 0.17, 0.095, 0.035, 0.08);
  for (const dx of [-0.43, 0.43]) {
    const brace = box(M.steel, ex + dx, 2.34, canopyZ - 0.07, 0.035, 0.23, 0.035);
    transform(brace, { rotX: -34, about: [ex + dx, 2.34, canopyZ - 0.07] });
  }
  box(M.dark, ex - 0.60, 2.13, ez - 0.035, 0.11, 0.20, 0.06);
  box(M.light, ex - 0.60, 2.13, ez - 0.003, 0.075, 0.13, 0.012);
  const plateX = ex < 0 ? ex + 0.57 : ex - 0.57;
  box(M.accent, plateX, 1.80, ez - 0.035, 0.53, 0.30, 0.05);
  atlasDecal(M.sign, plateX, 1.80, ez - 0.005, 0.49, 0.13, '+z', signRegion);
  box(M.dark, plateX, 2.02, ez - 0.035, 0.18, 0.07, 0.05);
  box(M.light, plateX, 2.02, ez - 0.004, 0.12, 0.035, 0.012);
}

function bench(M, x, z) {
  for (const dx of [-0.39, 0.39]) for (const dz of [-0.14, 0.14])
    box(M.steel, x + dx, 0.29, z + dz, 0.055, 0.54, 0.055);
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.57, z + (i - 1) * 0.105, 0.90, 0.065, 0.09);
  for (const dx of [-0.39, 0.39]) box(M.wood, x + dx, 0.78, z - 0.14, 0.055, 0.45, 0.055);
  box(M.wood, x, 0.82, z - 0.14, 0.90, 0.08, 0.055);
}

function bin(M, x, z, tint) {
  const body = roundedBox(tint, x, 0.29, z, 0.32, 0.52, 0.34, 0.025, { seg: 1, res: 10 });
  box(M.trim, x, 0.56, z, 0.35, 0.055, 0.37);
  box(M.dark, x, 0.59, z + 0.04, 0.13, 0.018, 0.10);
  return body;
}

function airframeTrolley(M, x, z) {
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
}

function engineStand(M, x, z) {
  const y = 0.93;
  box(M.steel, x, 0.22, z - 0.06, 1.25, 0.07, 0.82);
  for (const sx of [-0.48, 0.48]) for (const sz of [-0.28, 0.28])
    cylinder(M.rubber, x + sx, 0.25, z + sz, 0.12, 0.09, { axis: 'x', seg: 8, res: 0.2 });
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
  const floorY = 0.19;
  for (const x of [center - 2.35, center + 2.35]) {
    box(M.floorLine, x, floorY + 0.008, 0.45, 0.045, 0.015, Math.min(5.9, frontZ - rearZ - 0.5));
    box(M.floorLine, x, floorY + 0.009, frontZ - 0.32, 0.06, 0.016, 0.40);
  }
  box(M.floorLine, center, floorY + 0.008, rearZ + 1.40, 0.06, 0.015, 1.5);

  // Interior columns and shallow roof purlins frame, but do not close, the opening.
  const rows = isB ? [-2.7, 0.05, 2.75] : [-2.45, 0.25, 2.90];
  for (const z of rows) {
    const ceiling = roofAt(center, z);
    for (const x of [coreLeft + 0.28, center, coreRight - 0.28])
      box(M.trim, x, Math.max(1.9, ceiling - 0.18), z, 0.07, 0.10, 0.11);
    if (!isB) box(M.steel, center, ceiling - 0.29, z, coreRight - coreLeft - 0.48, 0.06, 0.06);
    for (const x of [center - 2.1, center + 2.1]) {
      const lightY = roofAt(x, z) - (isB ? 0.28 : 0.43);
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
  if (type === '02') airframeTrolley(M, center - 0.25, rearZ + (isB ? 3.40 : 3.10));
  else engineStand(M, center + 0.85, rearZ + (isB ? 3.35 : 3.0));
}

function sideRoofRibs(M, w, d, frontY, rearY) {
  const angle = Math.atan2(rearY - frontY, d) * 180 / Math.PI;
  for (let x = -w / 2 + 0.44; x <= w / 2 - 0.42; x += 0.64) {
    const rib = box(M.roofRib, x, (frontY + rearY) / 2 - 0.02, 0, 0.027, 0.025, d - 0.24);
    transform(rib, { rotX: angle, about: [x, (frontY + rearY) / 2 - 0.02, 0] });
  }
}

function curvedRibs(M, roof, z0, z1) {
  const profiles = 16;
  for (const z of [z0 + 0.42, (z0 + z1) / 2, z1 - 0.42]) {
    for (let i = 0; i < profiles; i++) {
      const a = Math.PI - i * Math.PI / profiles, b = Math.PI - (i + 1) * Math.PI / profiles;
      const p = (t) => [roof.cx + roof.rx * Math.cos(t), roof.eave + roof.ry * Math.sin(t) - 0.05, z];
      const p0 = p(a), p1 = p(b), dx = p1[0] - p0[0], dy = p1[1] - p0[1];
      const rib = box(M.roofRib, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z, Math.hypot(dx, dy) + 0.018, 0.025, 0.035);
      transform(rib, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z] });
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
  const W = row.w, D = row.d, sideTop = isB ? 3.73 : 3.18;
  const pipes = isB ? [[coreLeft + 0.10, -D / 2 + 0.36, sideTop], [W / 2 - 0.08, -D / 2 + D * 0.17, 2.34]]
    : [[-W / 2 + 0.12, -D / 2 + 0.36, sideTop], [W / 2 - 0.12, -D / 2 + 0.36, sideTop]];
  for (const [x, z, top] of pipes) {
    const bottom = 0.28, h = top - bottom;
    cylinder(M.steel, x, (top + bottom) / 2, z, 0.035, h, { seg: 8, res: 0.2 });
    for (const y of [0.56, 1.55, top - 0.32]) box(M.accent2, x, y, z + 0.035, 0.12, 0.045, 0.11);
    box(M.steel, x, 0.24, z + 0.09, 0.045, 0.08, 0.24);
  }
  // Fan-coil unit is fixed to the right wall and held within the catalog envelope.
  const acX = W / 2 - 0.29, acZ = isB ? -1.45 : -1.55;
  box(M.trim, acX, 1.16, acZ, 0.44, 0.68, 0.83);
  box(M.wallLight, acX + 0.015, 1.16, acZ, 0.42, 0.54, 0.73);
  cylinder(M.dark, W / 2 - 0.065, 1.16, acZ, 0.20, 0.035, { axis: 'x', seg: 12, res: 0.2 });
  cylinder(M.steel, W / 2 - 0.04, 1.16, acZ, 0.065, 0.025, { axis: 'x', seg: 10, res: 0.2 });
  for (let i = 0; i < 4; i++) box(M.steel, W / 2 - 0.045, 0.94 + i * 0.105, acZ + 0.30, 0.025, 0.028, 0.18);
  for (const z of [acZ - 0.28, acZ + 0.28]) box(M.steel, acX, 0.78, z, 0.31, 0.06, 0.06);

  const ventXs = isB ? [coreLeft + 0.70, coreRight - 0.70] : [-2.35, 2.35];
  const ventZ = isB ? -1.30 : 0.65;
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
    bench(M, row.w / 2 - 0.72, 1.32);
    bin(M, ex - 0.98, ez - 0.42, M.accent);
    bin(M, ex + 0.68, ez - 0.45, M.accent2);
    plant(M, row.w / 2 - 0.43, 0.18, Math.min(ez - 0.15, row.d / 2 - 0.72), 0.82);
  }
  // A small steel bicycle hoop sits beside the approach, entirely within the site.
  const rackX = isB ? row.w / 2 - 0.42 : ex + 2.95;
  const rackZ = isB ? ez - 0.62 : ez - 0.55;
  for (const dx of [-0.30, 0.30]) box(M.steel, rackX + dx, 0.22, rackZ, 0.045, 0.42, 0.045);
  box(M.steel, rackX, 0.43, rackZ, 0.64, 0.045, 0.045);
  // A colored wheel and frame make the small rack read as a lived-in workplace.
  for (const dx of [-0.38, 0.38]) cylinder(M.dark, rackX + dx, 0.38, rackZ + 0.12, 0.18, 0.035, { axis: 'x', seg: 10, res: 0.2 });
  box(M.accent, rackX, 0.67, rackZ + 0.12, 0.50, 0.04, 0.04);
  box(M.accent2, rackX - 0.10, 0.78, rackZ + 0.12, 0.05, 0.25, 0.04);
  if (index === 1) box(M.trim, rackX, 0.90, rackZ + 0.12, 0.08, 0.035, 0.24);
}

function addWindowsAndFurnishings(M, row, isB, coreLeft, coreRight, rearZ) {
  const sideOuterLeft = isB ? coreLeft + 0.10 : -row.w / 2 + 0.10;
  const sideOuterRight = isB ? coreRight - 0.10 : row.w / 2 - 0.10;
  const xFaceL = sideOuterLeft - 0.08, xFaceR = sideOuterRight + 0.08;
  const zs = isB ? [-2.55, 0.08, 2.62] : [-2.45, 0.20, 2.70];
  for (const z of [zs[0], zs[2]]) {
    windowAt(M, -1, xFaceL, 2.10, z, 1.22, 0.82);
    windowAt(M, 1, xFaceR, 2.10, z, 1.22, 0.82);
  }
  const rearFace = rearZ + 0.08;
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
  const W = row.w, D = row.d, H = row.h, backZ = -D / 2 + 0.16, frontZ = D / 2 - 0.17;
  const frontY = 3.18;
  // A monolithic floor inside the walls is the aircraft-bay slab, not a plaza.
  box(M.floor, 0, 0.09, 0, W, 0.18, D);
  // Side walls follow the original mono-pitch roof line, leaving the broad
  // street opening unobstructed.
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.16), x0 = x - 0.08;
    const outline = [[x0, 0.18, backZ], [x0, 0.18, frontZ], [x0, frontY - 0.10, frontZ], [x0, H - 0.16, backZ]];
    extrudedPolygon(M.wall, outline, [0.16, 0, 0]);
  }
  box(M.wall, 0, (H - 0.18) / 2, backZ, W - 0.32, H - 0.36, 0.16);
  box(M.wallLight, 0, 0.32, backZ + 0.09, W - 0.48, 0.20, 0.035);
  monoRoof(M.roof, W, D, H, frontY, 0.09);
  sideRoofRibs(M, W, D, frontY, H);
  // Front edge beams and the original slim bay divider read as the open frame.
  for (const x of [-W / 2 + 0.16, 0, W / 2 - 0.16]) {
    box(M.trim, x, 1.68, frontZ - 0.10, 0.14, 3.0, 0.15);
    box(M.accent2, x, 0.42, frontZ - 0.015, 0.19, 0.36, 0.05);
  }
  box(M.trim, 0, 3.05, frontZ - 0.08, W - 0.20, 0.16, 0.14);
  box(M.roofRib, 0, 3.15, frontZ + 0.015, W - 0.12, 0.045, 0.045);

  // The door is limited to the far-left personnel bay; no front wall is added
  // across the aircraft opening.
  addDoor(M, row, index, [0, atlasIndex * 128 + 94, 122, 27], D / 2);
  const signZ = frontZ + 0.105;
  box(M.accent, 0, 3.45, signZ - 0.028, 3.72, 0.61, 0.095);
  atlasDecal(M.sign, 0, 3.45, signZ + 0.024, 3.58, 0.57, '+z', [0, atlasIndex * 128 + 3, 506, 80]);

  addWindowsAndFurnishings(M, row, false, -W / 2 + 0.16, W / 2 - 0.16, backZ);
  interior(M, row, type, false, 0, -W / 2 + 0.16, W / 2 - 0.16, frontZ, backZ, roofY);
  exteriorUtilities(M, row, false, -W / 2 + 0.16, W / 2 - 0.16, roofY);
  outsideLife(M, row, false, index);
}

function buildB(row, M, type, index, atlasIndex, roofY) {
  const W = row.w, D = row.d, H = row.h, left = -W / 2, right = W / 2 - 1.55;
  const coreCenter = (left + right) / 2, backZ = -D / 2 + 0.15, frontZ = D / 2 - 0.15;
  const roof = barrelRoof(M.roof, left, right, -D / 2, D / 2, H - 0.90, H, 0.08);
  box(M.floor, 0, 0.09, 0, W, 0.18, D);
  const sideLeft = left + 0.16, sideRight = right - 0.16;
  for (const x of [sideLeft, sideRight]) box(M.wall, x, (0.18 + H - 0.90) / 2, 0, 0.16, H - 0.90 - 0.18, D - 0.34);
  archEndWall(M.wall, sideLeft + 0.08, sideRight - 0.08, backZ, 0.16, 0.18, roof);
  // Open main frontage, with the source's characteristic outer posts and
  // centre support left visible beneath the arch.
  for (const x of [sideLeft, coreCenter, sideRight]) {
    box(M.trim, x, 1.99, frontZ - 0.09, 0.15, 3.62, 0.18);
    box(M.accent2, x, 0.38, frontZ + 0.01, 0.19, 0.30, 0.06);
  }
  box(M.trim, coreCenter, 3.62, frontZ - 0.065, right - left - 0.20, 0.24, 0.16);
  curvedRibs(M, roof, -D / 2 + 0.36, D / 2 - 0.36);

  // Narrow office annex at the right, set back from the open aircraft mouth.
  const ex = row.entrance.x, ez = row.entrance.z, wingLeft = right - 0.05, wingRight = W / 2 - 0.15;
  const wingBack = -D / 2 + D * 0.125, wingFront = ez;
  const wingCx = (wingLeft + wingRight) / 2, wingW = wingRight - wingLeft;
  box(M.wall, wingLeft + 0.08, 1.25, (wingBack + wingFront) / 2, 0.16, 2.14, wingFront - wingBack);
  box(M.wall, wingRight - 0.08, 1.25, (wingBack + wingFront) / 2, 0.16, 2.14, wingFront - wingBack);
  box(M.wall, wingCx, 1.25, wingBack + 0.06, wingW - 0.20, 2.14, 0.12);
  // Break the office front around the entrance, preserving its own lower roof.
  const fw = wingW, faceZ = wingFront - 0.045, doorW = 0.82;
  const doorL = ex - doorW / 2 - 0.13, doorR = ex + doorW / 2 + 0.13;
  if (doorL > wingLeft) box(M.wall, (wingLeft + doorL) / 2, 1.25, faceZ, doorL - wingLeft, 2.14, 0.12);
  if (doorR < wingRight) box(M.wall, (doorR + wingRight) / 2, 1.25, faceZ, wingRight - doorR, 2.14, 0.12);
  box(M.wall, ex, 2.25, faceZ, doorR - doorL, 0.14, 0.12);
  box(M.accent, wingCx, 0.34, faceZ + 0.07, fw + 0.05, 0.32, 0.12);
  box(M.trim, wingCx, 0.54, faceZ + 0.075, fw + 0.08, 0.055, 0.13);
  box(M.roofUnder, wingCx, 2.48, (wingBack + wingFront) / 2, Math.min(1.78, wingW + 0.10), 0.14, wingFront - wingBack + 0.20);
  box(M.trim, wingLeft + 0.06, 2.48, (wingBack + wingFront) / 2, 0.08, 0.25, wingFront - wingBack + 0.20);
  box(M.trim, wingRight - 0.04, 2.48, (wingBack + wingFront) / 2, 0.08, 0.25, wingFront - wingBack + 0.20);
  // Office windows and a real framed door; the opening to the main hangar is untouched.
  const wingSideFace = wingRight;
  for (const z of [wingBack + 1.55, wingBack + 3.45, wingBack + 5.35])
    windowAt(M, 1, wingSideFace, 1.45, z, 0.90, 0.76);
  addDoor(M, row, index, [0, atlasIndex * 128 + 94, 122, 27], D / 2);
  const signZ = frontZ + 0.075;
  box(M.accent, coreCenter, 4.02, signZ - 0.06, 4.08, 0.68, 0.11);
  atlasDecal(M.sign, coreCenter, 4.02, signZ + 0.001, 3.92, 0.62, '+z', [0, atlasIndex * 128 + 3, 506, 80]);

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
      const rx = (row.w - 1.55) / 2, cx = (-row.w / 2 + row.w / 2 - 1.55) / 2;
      const q = Math.max(-0.999, Math.min(0.999, (x - cx) / rx));
      return row.h - 0.90 + 0.90 * Math.sqrt(1 - q * q);
    }
    : (_x, z) => row.h - ((row.h - 3.18) * (z + row.d / 2)) / row.d;
  if (!row.entrance || row.entrance.nx !== 0 || row.entrance.nz !== 1)
    throw new Error(`Unexpected entrance for ${short}`);
  if (isB) buildB(row, M, type, atlasIndex, atlasIndex, roofAt);
  else buildA(row, M, type, atlasIndex, atlasIndex, roofAt);
  return { materials, textures, bake: { strength: 0.15 } };
}
