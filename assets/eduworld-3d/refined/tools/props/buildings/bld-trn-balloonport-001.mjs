// A compact Korean neighbourhood balloon port: keep the original two-storey
// cream-and-navy hut, rooftop striped balloon, side windsock and front apron,
// then make the little flight office feel inhabited and ready for visitors.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const shade = (a, k) => a.map((v) => v * k);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

const C = {
  wall: mix(P.cream, P.ivory, 0.24),
  navy: shade(mix(P.navy, P.charcoal, 0.18), 0.85),
  teal: shade(mix(P.teal, P.navy, 0.18), 0.86),
  red: mix(P.blush, P.clay, 0.38),
  gold: mix(P.butter, P.brass, 0.25),
  leaf: shade(mix(P.sage, P.teal, 0.24), 0.82),
  soil: shade(WOODS.walnut.base, 0.57),
};

const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, atlas: 4, frame: 5, ivory: 5,
  navy: 6, teal: 7, brass: 8, wood: 9, steel: 10, dark: 11,
  balloonRed: 12, balloonGold: 13, balloonTeal: 14, sage: 15,
  leaf: 16, soil: 17, light: 18,
};

const CELL = {
  sign: [0, 0, 512, 124],
  roomA: [0, 130, 248, 184],
  roomB: [256, 130, 256, 184],
  route: [0, 300, 210, 92],
  open: [220, 300, 132, 92],
  number: [362, 300, 150, 92],
  side: [0, 402, 512, 110],
};

function atlasTexture() {
  const cream = rgb(P.ivory), paper = rgb(P.cream), ink = rgb(P.charcoal);
  const navy = rgb(C.navy), teal = rgb(C.teal), gold = rgb(C.gold);
  const red = rgb(C.red), sky = rgb(P.sky), wood = rgb(WOODS.oak.base);
  const sage = rgb(P.sage), steel = rgb(P.steel);
  const text = (x, y, size, value, fill = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${value}</text>`;
  const balloon = (x, y, s = 1) => `<path d="M${x} ${y - 25 * s} Q${x - 38 * s} ${y - 19 * s} ${x - 31 * s} ${y + 20 * s} Q${x - 22 * s} ${y + 42 * s} ${x} ${y + 48 * s} Q${x + 22 * s} ${y + 42 * s} ${x + 31 * s} ${y + 20 * s} Q${x + 38 * s} ${y - 19 * s} ${x} ${y - 25 * s}Z" fill="${red}" stroke="${gold}" stroke-width="${3 * s}"/><path d="M${x - 29 * s} ${y - 2 * s} H${x + 29 * s} M${x - 24 * s} ${y + 17 * s} H${x + 24 * s}" stroke="${teal}" stroke-width="${9 * s}"/><path d="M${x - 26 * s} ${y - 12 * s} H${x + 26 * s}" stroke="${gold}" stroke-width="${8 * s}"/><path d="M${x - 11 * s} ${y + 46 * s} L${x - 8 * s} ${y + 58 * s} H${x + 8 * s} L${x + 11 * s} ${y + 46 * s}Z" fill="${wood}"/>`;
  const reflection = `<path d="M4 166 L74 96 H91 L14 188Z M151 250 L230 171 V193 L171 250Z" fill="${cream}" opacity=".28"/>`;
  const sceneWindow = (x, y, w, h, body) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${sky}"/><rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="${paper}" stroke="${navy}" stroke-width="5"/>${body}</g>`;
  const rope = (x, y, len) => `<path d="M${x} ${y} V${y + len}" stroke="${gold}" stroke-width="4"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
    <rect width="512" height="512" fill="${paper}"/>
    <g><rect x="4" y="4" width="504" height="116" rx="13" fill="${navy}" stroke="${gold}" stroke-width="5"/>
      ${balloon(55, 55, .78)}${text(306, 55, 39, '열기구 비행장', cream)}${text(306, 91, 21, '버너 런칭 타워  ·  BALLOON PORT', gold)}</g>
    ${sceneWindow(0, 130, 248, 184, `<path d="M23 131 H225 V158 H23Z" fill="${wood}"/><path d="M34 129 V64 M86 129 V64 M138 129 V64 M190 129 V64" stroke="${navy}" stroke-width="7"/><path d="M25 63 H223" stroke="${gold}" stroke-width="8"/><circle cx="58" cy="92" r="14" fill="${red}"/><circle cx="111" cy="89" r="14" fill="${P.butter ? rgb(P.butter) : '#f0de9c'}"/><circle cx="164" cy="92" r="14" fill="${teal}"/>${text(124, 178, 17, '예약 · 탑승 안내', navy)}${text(124, 202, 13, '오늘 09:00–18:00', ink)}${text(124, 230, 13, '어린이 체험 비행', teal)}`) }${reflection}
    ${sceneWindow(256, 130, 256, 184, `<rect x="22" y="34" width="212" height="28" rx="5" fill="${navy}"/>${text(128, 55, 16, '안전 점검실', cream)}<rect x="28" y="78" width="196" height="70" fill="${wood}"/><path d="M39 92 H213 M39 116 H213" stroke="${gold}" stroke-width="5"/>${[58, 93, 128, 163, 198].map((x, i) => `<rect x="${x - 10}" y="${i % 2 ? 97 : 73}" width="20" height="17" rx="3" fill="${[red, teal, gold, sky, sage][i]}"/>`).join('')}${text(128, 170, 15, '버너 · 연료 · 장비', navy)}${text(128, 198, 12, '출발 전 꼼꼼히 확인해요', ink)}`) }
    <g transform="translate(0 300)"><rect width="210" height="92" rx="8" fill="${teal}" stroke="${gold}" stroke-width="4"/>${text(105, 32, 21, '탑승 안내', cream)}${text(105, 61, 16, '줄을 서 주세요', gold)}${text(105, 81, 12, '예약 확인 · 안전 교육', cream)}</g>
    <g transform="translate(220 300)"><rect width="132" height="92" rx="8" fill="${cream}" stroke="${teal}" stroke-width="5"/>${text(66, 38, 29, '운영중', teal)}${text(66, 68, 14, '09:00–18:00', navy)}</g>
    <g transform="translate(362 300)"><rect width="150" height="92" rx="8" fill="${navy}" stroke="${gold}" stroke-width="4"/>${text(75, 35, 15, '비행장 번호', gold)}${text(75, 72, 34, '12-7', cream)}</g>
    <g transform="translate(0 402)"><rect width="512" height="110" rx="10" fill="${navy}" stroke="${gold}" stroke-width="4"/>${balloon(49, 52, .48)}${text(284, 48, 27, '하늘 가까이, 안전하게', cream)}${text(284, 80, 16, '우리 동네 열기구 체험 · WEATHER PERMIT CHECKED', gold)}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function atlas(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, sw, sh] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? (v + n * sh) / 512 : (u + n * sw) / 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    atlas(name, u, y, o, w, h) { return atlas(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null, split = true) {
  f.box(M.frame, u, y, 0.035, w + 0.16, h + 0.16, 0.075);
  f.box(M.ivory, u, y, 0.082, w, h, 0.042);
  if (scene) f.atlas(scene, u, y, 0.108, w - 0.028, h - 0.028);
  else f.glass(u, y, 0.108, w - 0.028, h - 0.028);
  if (split) {
    f.box(M.teal, u, y, 0.127, 0.034, h - 0.02, 0.026);
    f.box(M.teal, u, y, 0.127, w - 0.02, 0.034, 0.026);
  }
  f.box(M.paving, u, y - h / 2 - 0.075, 0.06, w + 0.20, 0.09, 0.18);
  f.box(M.ivory, u, y + h / 2 + 0.06, 0.055, w + 0.16, 0.06, 0.16);
}

function beam(material, a, b, width = 0.04) {
  const d = b.map((v, i) => v - a[i]), horizontal = Math.hypot(d[0], d[2]), length = Math.hypot(horizontal, d[1]);
  const p = box(material, 0, 0, 0, width, length, width);
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(d[2], horizontal || 1) * 180 / Math.PI });
  transform(p, { move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function downpipe(x, z, top) {
  cylinder(M.teal, x, (top + 0.22) / 2, z, 0.042, top - 0.22, { seg: 8, res: 10 });
  for (const y of [0.52, 1.34, 2.20, 3.08]) if (y < top - 0.10) box(M.ivory, x, y, z, 0.11, 0.045, 0.11);
  cylinder(M.teal, x, 0.25, z + 0.07, 0.042, 0.14, { axis: 'z', seg: 8, res: 10 });
}

function planter(x, z, height = 0.84) {
  roundedBox(M.brass, x, 0.32, z, 0.40, 0.38, 0.37, 0.045, { seg: 1, res: 0.14 });
  box(M.ivory, x, 0.525, z, 0.39, 0.045, 0.36);
  box(M.soil, x, 0.555, z, 0.30, 0.018, 0.28);
  for (const [dx, dz, dy, s, m] of [[-0.08, 0.01, 0.03, 0.22, M.leaf], [0.08, 0.03, 0.11, 0.24, M.sage], [0, -0.07, 0.08, 0.22, M.teal]]) {
    roundedBox(m, x + dx, height - dy, z + dz, s, 0.20, s, 0.06, { seg: 1, res: 0.18 });
  }
  cylinder(M.balloonRed, x - 0.08, height + 0.08, z + 0.02, 0.045, 0.025, { seg: 6, res: 10 });
}

function stripedBalloon(cx, cz, bottom, top) {
  const profile = [
    [bottom, 0.07], [bottom + 0.10, 0.32], [bottom + 0.23, 0.57],
    [bottom + 0.42, 0.73], [bottom + 0.64, 0.81], [bottom + 0.88, 0.81],
    [bottom + 1.10, 0.74], [bottom + 1.28, 0.57], [bottom + 1.40, 0.30], [top, 0.045],
  ];
  const seg = 12;
  const bandMaterial = (y) => y < bottom + 0.20 ? M.balloonTeal : y < bottom + 0.43 ? M.balloonGold : y < bottom + 0.67 ? M.balloonRed : y < bottom + 0.91 ? M.balloonGold : y < bottom + 1.15 ? M.balloonTeal : M.balloonRed;
  const addBand = (i) => {
    const [y0, r0] = profile[i], [y1, r1] = profile[i + 1], P = [], N = [], U = [], I = [];
    const slope = (r1 - r0) / Math.max(0.001, y1 - y0);
    for (const [y, r] of [[y0, r0], [y1, r1]]) for (let j = 0; j <= seg; j++) {
      const a = j * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a), n = Math.hypot(c, slope, s);
      P.push(cx + r * c, y, cz + r * s); N.push(c / n, slope / n, s / n); U.push(j / seg, (y - bottom) / (top - bottom));
    }
    for (let j = 0; j < seg; j++) {
      const a = j, b = j + 1, c = seg + 1 + j, d = seg + 1 + j + 1;
      I.push(a, c, d, a, d, b);
    }
    allParts().push({ material: bandMaterial((y0 + y1) / 2), positions: P, normals: N, uvs: U, indices: I,
      box: { min: [cx - Math.max(r0, r1), y0, cz - Math.max(r0, r1)], max: [cx + Math.max(r0, r1), y1, cz + Math.max(r0, r1)] } });
  };
  for (let i = 0; i < profile.length - 1; i++) addBand(i);
  const cap = (y, r, up) => {
    const P = [cx, y, cz], N = [0, up ? 1 : -1, 0], U = [0.5, 0.5], I = [];
    for (let j = 0; j <= seg; j++) {
      const a = j * Math.PI * 2 / seg;
      P.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a)); N.push(0, up ? 1 : -1, 0); U.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
    }
    for (let j = 0; j < seg; j++) I.push(0, j + 1, j + 2);
    if (up) for (let j = 0; j < I.length; j += 3) [I[j + 1], I[j + 2]] = [I[j + 2], I[j + 1]];
    allParts().push({ material: up ? M.balloonRed : M.balloonTeal, positions: P, normals: N, uvs: U, indices: I,
      box: { min: [cx - r, y, cz - r], max: [cx + r, y, cz + r] } });
  };
  cap(bottom, profile[0][1], false); cap(top, profile[profile.length - 1][1], true);
}

function compactParts() {
  for (const part of allParts()) {
    const unique = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!unique.has(key)) { unique.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv); }
      remap.push(unique.get(key));
    }
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map((v) => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.z !== 2.4 || row.entrance.nz !== 1) throw new Error('Expected centred +z balloonport entrance.');

  // Five shared textures: plaster, paving, roof, reflected windows, and a readable Korean atlas.
  const textures = [
    await plasterTexture(C.wall, { size: 256, seed: 910207 }),
    await concreteTexture(mix(P.sand, P.ivory, 0.42), { joint: 0.55, size: 128, seed: 121207 }),
    await roofTexture(C.navy, { rows: 8, size: 128, seed: 101207 }),
    await glassTexture({ tint: mix(P.sky, P.teal, 0.12), curtain: P.ivory, size: 128, seed: 111207 }),
    await atlasTexture(),
  ];

  // The exact apron preserves the original little side lawn and keeps the full catalog footprint.
  box(M.paving, 0, 0.08, 0, row.w, 0.16, row.d, { uv: 1.25, res: 0.72 });
  box(M.paving, 0, 0.175, 0, row.w - 0.16, 0.03, row.d - 0.16, { uv: 1.1 });
  box(M.sage, 2.22, 0.192, -0.22, 0.66, 0.025, 4.20);
  box(M.paving, 2.22, 0.21, -0.22, 0.48, 0.018, 4.10);
  for (const z of [-1.75, -0.85, 0.05, 0.95, 1.70]) box(M.ivory, 2.22, 0.213, 1.78, 0.26, 0.014, 0.014);

  // Original massing: a square two-storey flight office, navy foot, coloured belt and flat roof.
  const cx = 0, cz = -0.35, front = 1.31, rear = -2.01;
  box(M.navy, cx, 0.32, cz, 3.96, 0.32, 3.52);
  box(M.wall, cx, 1.17, cz, 3.78, 1.66, 3.32, { uv: 1.2, res: 0.70 });
  box(M.teal, cx, 2.04, cz, 3.88, 0.11, 3.42);
  box(M.brass, cx, 2.13, cz + 0.01, 3.88, 0.06, 3.42);
  box(M.wall, cx, 2.88, cz, 3.78, 1.50, 3.32, { uv: 1.2, res: 0.78 });
  box(M.ivory, cx, 3.64, cz, 3.94, 0.08, 3.48);
  box(M.navy, cx, 3.76, cz, 4.08, 0.17, 3.60);
  roundedBox(M.roof, cx, 3.88, cz, 4.13, 0.12, 3.66, 0.035, { seg: 1, res: 0.22, uv: 1.0 });
  box(M.teal, cx, 3.955, front + 0.015, 3.94, 0.035, 0.09);

  const f = face('+z', front), b = face('-z', rear), l = face('-x', -1.89), r = face('+x', 1.89);

  // Upper office windows and illustrated ground-floor rooms, with proper frames, top trim and sills.
  for (const x of [-1.20, 0.96]) windowAt(f, x, 2.91, 0.76, 0.60, null, true);
  windowAt(f, -1.32, 1.25, 0.78, 0.92, 'roomA', true);
  windowAt(f, 1.28, 1.25, 0.68, 0.92, 'roomB', false);
  windowAt(l, 0.95, 2.92, 0.78, 0.60, null, true);
  windowAt(l, -1.05, 1.26, 0.82, 0.90, null, true);
  windowAt(r, 1.10, 2.92, 0.78, 0.60, null, true);
  windowAt(r, -1.18, 1.25, 0.78, 0.90, null, true);
  windowAt(b, -1.12, 2.90, 0.78, 0.60, null, true);
  windowAt(b, 0.78, 2.90, 0.78, 0.60, null, true);
  windowAt(b, -0.78, 1.25, 0.82, 0.90, null, false);

  // Street-facing sign: a chunky framed board is legible at the viewer's 8–15 m distance.
  roundedBox(M.frame, 0, 3.37, front + 0.055, 3.16, 0.52, 0.14, 0.035, { seg: 1, res: 0.20 });
  atlas('sign', 0, 3.37, front + 0.132, 3.06, 0.44);
  for (const x of [-1.50, 1.50]) box(M.brass, x, 3.37, front + 0.145, 0.045, 0.38, 0.025);

  // The entrance is deliberately at the catalog marker on the +z edge, with a glazed vestibule.
  const doorZ = 2.355;
  box(M.frame, -0.62, 1.25, 1.83, 0.11, 2.08, 1.10);
  box(M.frame, 0.62, 1.25, 1.83, 0.11, 2.08, 1.10);
  decal(M.glass, -0.62, 1.32, 1.275, 0.88, 1.55, '-x');
  decal(M.glass, 0.62, 1.32, 1.275, 0.88, 1.55, '+x');
  box(M.ivory, 0, 1.30, doorZ, 1.16, 2.10, 0.06);
  box(M.teal, 0, 1.30, doorZ + 0.030, 1.04, 1.98, 0.025);
  decal(M.glass, 0, 1.54, doorZ + 0.041, 0.70, 1.35, '+z');
  box(M.teal, 0, 0.69, doorZ + 0.040, 0.88, 0.065, 0.008);
  box(M.brass, 0.34, 1.30, doorZ + 0.038, 0.035, 0.34, 0.010);
  box(M.brass, 0.34, 1.30, doorZ + 0.032, 0.10, 0.065, 0.020);
  atlas('open', -0.26, 1.99, doorZ + 0.042, 0.38, 0.22);
  atlas('number', 0.31, 1.78, doorZ + 0.042, 0.31, 0.18);
  box(M.paving, 0, 0.22, 2.18, 1.44, 0.10, 0.30);
  box(M.paving, 0, 0.30, 2.30, 1.30, 0.20, 0.20);
  box(M.ivory, 0, 0.41, 2.285, 1.32, 0.035, 0.20);
  roundedBox(M.frame, 0, 2.38, 2.10, 1.43, 0.10, 0.60, 0.025, { seg: 1, res: 0.18 });
  for (let i = 0; i < 7; i++) {
    const x = -0.60 + i * 0.20, mat = i % 2 ? M.ivory : M.teal;
    box(mat, x, 2.33, 2.12, 0.20, 0.08, 0.04);
  }
  box(M.brass, 0, 2.43, 2.10, 1.30, 0.025, 0.05);
  box(M.frame, -0.82, 2.04, 1.39, 0.15, 0.24, 0.08);
  box(M.brass, -0.82, 2.04, 1.44, 0.10, 0.13, 0.02);
  box(M.light, -0.82, 2.04, 1.455, 0.065, 0.075, 0.012);

  // Rooftop utility vents remain below the balloon envelope and give the flat roof a serviceable silhouette.
  for (const x of [-1.22, 1.22]) {
    box(M.paving, x, 4.01, -1.28, 0.47, 0.12, 0.40);
    cylinder(M.steel, x, 4.20, -1.28, 0.105, 0.36, { seg: 8, res: 10 });
    cylinder(M.ivory, x, 4.40, -1.28, 0.15, 0.055, { seg: 8, res: 10 });
    cylinder(M.steel, x, 4.445, -1.28, 0.075, 0.035, { seg: 8, res: 10 });
  }

  // Retained signature feature: a striped hot-air balloon in its small wooden basket.
  box(M.brass, 0, 3.99, -0.35, 0.76, 0.10, 0.68);
  box(M.wood, 0, 4.17, -0.35, 0.67, 0.34, 0.57);
  box(M.brass, 0, 4.34, -0.35, 0.73, 0.045, 0.63);
  for (const [dx, dz] of [[-0.26, -0.20], [0.26, -0.20], [-0.26, 0.20], [0.26, 0.20]]) {
    beam(M.brass, [dx, 4.35, -0.35 + dz], [dx * 0.68, 4.52, -0.35 + dz * 0.68], 0.028);
  }
  stripedBalloon(0, -0.35, 4.46, 5.92);

  // Gutter/downpipes, a compact condenser, and service brackets make the side walls feel occupied.
  cylinder(M.steel, 0, 3.79, front + 0.03, 0.04, 3.90, { axis: 'x', seg: 8, res: 10 });
  cylinder(M.steel, 0, 3.79, rear - 0.03, 0.04, 3.90, { axis: 'x', seg: 8, res: 10 });
  downpipe(-1.94, 1.09, 3.72);
  downpipe(1.94, -1.82, 3.72);
  box(M.steel, 2.04, 0.86, -1.18, 0.12, 0.06, 0.82);
  box(M.steel, 2.04, 1.56, -1.18, 0.12, 0.06, 0.82);
  roundedBox(M.ivory, 2.06, 1.22, -1.18, 0.34, 0.55, 0.86, 0.045, { seg: 1, res: 0.18 });
  box(M.steel, 2.245, 1.22, -1.18, 0.035, 0.43, 0.70);
  cylinder(M.dark, 2.27, 1.22, -1.18, 0.17, 0.035, { axis: 'x', seg: 10, res: 10 });
  for (const y of [1.08, 1.18, 1.30, 1.40]) box(M.dark, 2.29, y, -1.18, 0.025, 0.018, 0.62);
  box(M.ivory, 2.02, 0.70, -1.18, 0.05, 0.06, 0.60);

  // Side wind sock, planted strip, and a little safety marker preserve the original flight-field prop.
  const wx = 2.17, wz = -0.72;
  cylinder(M.steel, wx, 1.18, wz, 0.035, 2.10, { seg: 8, res: 10 });
  cylinder(M.navy, wx, 0.23, wz, 0.11, 0.14, { seg: 8, res: 10 });
  cylinder(M.steel, wx, 2.30, wz, 0.075, 0.07, { seg: 8, res: 10 });
  for (const [x, mat] of [[2.25, M.balloonGold], [2.37, M.balloonRed], [2.49, M.balloonGold]]) cylinder(mat, x, 2.28, wz, 0.052, 0.12, { axis: 'x', seg: 8, res: 10 });
  cylinder(M.steel, 2.37, 2.28, wz, 0.035, 0.42, { axis: 'x', seg: 8, res: 10 });
  cylinder(M.ivory, 2.58, 2.28, wz, 0.045, 0.04, { axis: 'x', seg: 8, res: 10, caps: false });
  beam(M.steel, [wx, 1.18, wz], [wx + 0.15, 2.19, wz], 0.022);
  box(M.brass, 2.18, 0.22, wz, 0.62, 0.025, 0.62);

  // A small, grounded burner-fuel rack explains the launch-tower role from the side street.
  box(M.wood, 2.18, 0.30, 0.50, 0.52, 0.08, 0.62);
  for (const z of [0.30, 0.70]) {
    cylinder(M.teal, 2.18, 0.64, z, 0.115, 0.60, { seg: 10, res: 10 });
    cylinder(M.brass, 2.18, 0.95, z, 0.13, 0.045, { seg: 10, res: 10 });
    cylinder(M.ivory, 2.18, 0.99, z, 0.075, 0.06, { seg: 8, res: 10 });
  }

  // Friendly street furniture: planters, a waiting bench, bins and a two-post bicycle rack.
  planter(-2.16, 1.88, 0.86);
  planter(1.48, 1.92, 0.76);
  box(M.sage, 1.94, 0.40, 1.85, 0.42, 0.44, 0.34);
  box(M.teal, 1.94, 0.64, 1.85, 0.45, 0.055, 0.36);
  atlas('route', 1.94, 0.42, 2.03, 0.31, 0.15);
  // Low bench on the back edge, clear of the building and vent service side.
  for (const x of [-1.45, -0.48]) for (const z of [-2.27, -2.04]) box(M.teal, x, 0.35, z, 0.055, 0.34, 0.055);
  box(M.wood, -0.965, 0.55, -2.15, 1.08, 0.08, 0.18);
  box(M.wood, -0.965, 0.77, -2.24, 1.08, 0.10, 0.06);
  box(M.brass, -0.965, 0.24, -2.15, 1.16, 0.035, 0.22);
  // Two simple rounded hoops suggest the bicycle rack without stealing the entrance view.
  for (const x of [1.04, 1.48]) {
    box(M.steel, x, 0.37, 1.64, 0.035, 0.30, 0.035);
    box(M.steel, x, 0.37, 1.92, 0.035, 0.30, 0.035);
    box(M.steel, x, 0.53, 1.78, 0.035, 0.035, 0.32);
  }

  // Front A-frame board gives arriving families a clear, human-scale queue marker.
  roundedBox(M.wood, -1.46, 0.86, 2.04, 0.58, 0.72, 0.07, 0.025, { seg: 1, res: 0.18 });
  atlas('route', -1.46, 0.86, 2.081, 0.49, 0.55);
  for (const x of [-1.69, -1.23]) for (const [z, angle] of [[1.94, -8], [2.16, 8]]) {
    const leg = box(M.wood, x, 0.52, z, 0.045, 0.60, 0.045);
    transform(leg, { rotX: angle, about: [x, 0.52, z] });
  }

  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Balloonport exceeds the town budget: ${points} points`);

  const materials = [
    { name: 'Warm plaster', texture: 0 }, { name: 'Paving and ceramic sills', texture: 1 },
    { name: 'Navy roof trim', texture: 2 }, { name: 'Opaque sky-reflecting glass', texture: 3 },
    { name: 'Balloonport Korean signs and rooms', texture: 4 },
    { name: 'Ivory frames and door trim', color: linear(P.ivory) },
    { name: 'Deep navy foundation', color: linear(C.navy) }, { name: 'Teal belts and awnings', color: linear(C.teal) },
    { name: 'Warm brass', color: linear(C.gold) }, { name: 'Basket and bench wood', color: linear(WOODS.oak.base) },
    { name: 'Galvanised steel', color: linear(P.steel) }, { name: 'Charcoal fittings', color: linear(P.charcoal) },
    { name: 'Balloon coral stripe', color: linear(C.red) }, { name: 'Balloon butter stripe', color: linear(P.butter) },
    { name: 'Balloon teal stripe', color: linear(C.teal) }, { name: 'Sage lawn and bins', color: linear(P.sage) },
    { name: 'Leaf green', color: linear(C.leaf) }, { name: 'Rich soil', color: linear(C.soil) },
    { name: 'Warm door light', color: linear(P.butter) },
  ];
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.38 } };
}
