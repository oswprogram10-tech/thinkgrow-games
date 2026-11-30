// Preserve the original oasis caravanserai: a square earthen courtyard block,
// turquoise domed roof room, gold finials, front portal and little oasis basin.
// The refinement makes it read as a lived-in Korean neighbourhood landmark.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, brickTexture, roofTexture, glassTexture,
  concreteTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const C = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const hex = (a) => `#${a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const EARTH = mix(P.clay, P.sand, 0.38);
const TEAL = shade(mix(P.teal, P.navy, 0.18), 0.82);
const TEAL_DARK = shade(mix(P.teal, P.navy, 0.40), 0.72);
const WOOD = shade(WOODS.walnut.base, 0.78);
const CREAM = P.ivory;

// Six shared textures: adobe, paving, roof tiles, opaque glass, sign atlas,
// and small room/goods scenes seen through the windows.
const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, signs: 4, scenes: 5,
  trim: 6, teal: 7, tealDark: 8, door: 9, wood: 10, cream: 11,
  brass: 12, dark: 13, warm: 14, leaf: 15, pot: 16, soil: 17,
  water: 18, steel: 19, sand: 20,
};

function tile(mat, x, y, z, w, h, facing, rect, atlasW = 512, atlasH = 256) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * rw) / atlasW;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * rh) / atlasH;
  }
  return p;
}

const sign = (x, y, z, w, h, rect, face = '+z') => tile(M.signs, x, y, z, w, h, face, rect);
const scene = (x, y, z, w, h, quadrant, face = '+z') => {
  const p = decal(M.scenes, x, y, z, w, h, face);
  p.uvs = p.uvs.map((n, i) => (n + (i % 2 ? Math.floor(quadrant / 2) : quadrant % 2)) / 2);
  return p;
};

function rgb(a) { return hex(a); }

async function signTexture() {
  const ink = rgb(P.charcoal), cream = rgb(P.ivory), teal = rgb(TEAL_DARK);
  const gold = rgb(P.brass), blush = rgb(P.clay), sage = rgb(P.sage);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="256" fill="${cream}"/>
    <rect x="4" y="4" width="504" height="78" rx="10" fill="${teal}" stroke="${gold}" stroke-width="5"/>
    <text x="256" y="37" font-size="21" text-anchor="middle" fill="${cream}">사막 오아시스 · 교역과 쉼</text>
    <text x="256" y="70" font-size="35" font-weight="bold" text-anchor="middle" fill="${cream}">카라반사라이</text>
    <rect x="4" y="88" width="148" height="43" rx="6" fill="${sage}"/><text x="78" y="117" font-size="25" text-anchor="middle" fill="${ink}">영업중</text>
    <rect x="160" y="88" width="100" height="43" rx="6" fill="${teal}"/><text x="210" y="117" font-size="25" text-anchor="middle" fill="${cream}">12-3</text>
    <rect x="268" y="88" width="244" height="43" rx="6" fill="${blush}"/><text x="390" y="117" font-size="23" text-anchor="middle" fill="${cream}">오아시스 안내소</text>
    <rect x="4" y="140" width="124" height="47" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="66" y="171" font-size="24" text-anchor="middle" fill="${teal}">객실</text>
    <rect x="136" y="140" width="124" height="47" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="198" y="171" font-size="21" text-anchor="middle" fill="${teal}">차와 향신료</text>
    <rect x="268" y="140" width="244" height="47" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="390" y="171" font-size="21" text-anchor="middle" fill="${teal}">사막길 · 물 보충</text>
    <rect x="4" y="196" width="508" height="56" rx="8" fill="${P.sand ? rgb(P.sand) : '#ded0b0'}"/>
    <text x="256" y="232" font-size="24" text-anchor="middle" fill="${ink}">천천히 머물다 가세요</text>
  </svg>`, 512, 256);
}

async function sceneTexture() {
  const sky = rgb(mix(P.sky, P.teal, 0.10)), cream = rgb(P.cream), ivory = rgb(P.ivory);
  const wood = rgb(WOODS.oak.base), walnut = rgb(WOODS.walnut.base), teal = rgb(TEAL);
  const clay = rgb(P.clay), sage = rgb(P.sage), brass = rgb(P.brass), ink = rgb(P.charcoal);
  const reflection = `<path d="M4 48L46 7H59L5 65ZM72 118L119 71V89L90 120Z" stroke="${ivory}" stroke-width="7" opacity=".28"/>`;
  const goods = `<rect width="128" height="128" fill="${cream}"/><rect x="10" y="12" width="108" height="103" fill="${wood}"/>
    <path d="M14 42H114M14 75H114" stroke="${walnut}" stroke-width="7"/>
    ${[25, 45, 65, 85, 105].map((x, i) => `<rect x="${x}" y="23" width="11" height="17" rx="3" fill="${i % 2 ? clay : sage}"/><circle cx="${x + 5}" cy="65" r="7" fill="${i % 2 ? brass : P.butter}"/><rect x="${x - 3}" y="88" width="17" height="17" rx="3" fill="${i % 2 ? teal : clay}"/>`).join('')}
    <rect x="7" y="108" width="114" height="12" fill="${teal}"/>${reflection}`;
  const room = `<rect width="128" height="128" fill="${ivory}"/><path d="M10 10H118V115H10Z" fill="${cream}" stroke="${wood}" stroke-width="7"/>
    <rect x="21" y="74" width="58" height="24" rx="3" fill="${teal}"/><rect x="26" y="65" width="48" height="13" rx="3" fill="${ivory}"/>
    <path d="M31 97V113M69 97V113" stroke="${walnut}" stroke-width="6"/><rect x="89" y="39" width="17" height="40" fill="${clay}"/>
    <circle cx="97" cy="33" r="13" fill="${brass}"/><path d="M97 19V9M88 25L81 18M106 25L113 18" stroke="${teal}" stroke-width="4"/>${reflection}`;
  const tea = `<rect width="128" height="128" fill="${sky}"/><path d="M12 90H116V111H12Z" fill="${wood}"/><path d="M16 89H112" stroke="${walnut}" stroke-width="7"/>
    <rect x="25" y="48" width="23" height="32" rx="4" fill="${clay}"/><rect x="54" y="55" width="24" height="25" rx="3" fill="${sage}"/><path d="M82 80V50Q93 38 104 50V80" fill="${cream}" stroke="${teal}" stroke-width="5"/>
    <path d="M94 47Q87 30 94 19M99 47Q109 31 101 20" fill="none" stroke="${brass}" stroke-width="4"/>${reflection}`;
  const courtyard = `<rect width="128" height="128" fill="${sky}"/><path d="M0 81Q34 58 67 79T128 72V128H0Z" fill="${sage}"/>
    <rect x="12" y="71" width="104" height="11" rx="3" fill="${wood}"/><path d="M27 82V106M102 82V106" stroke="${walnut}" stroke-width="6"/>
    <circle cx="64" cy="54" r="22" fill="${teal}"/><circle cx="64" cy="54" r="14" fill="${P.sky ? rgb(P.sky) : '#b0d0e0'}"/><path d="M30 44Q43 22 59 38M98 44Q85 22 69 38" fill="none" stroke="${teal}" stroke-width="7"/>${reflection}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><svg width="128" height="128">${goods}</svg><svg x="128" width="128" height="128">${room}</svg><svg y="128" width="128" height="128">${tea}</svg><svg x="128" y="128" width="128" height="128">${courtyard}</svg></svg>`, 256, 256);
}

function bounds(p) {
  p.box = {
    min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
  };
  return p;
}

// A low-poly profile of revolution keeps the dome and its small roof ornaments
// rounded without spending town-building vertex budget on spheres.
function lathe(mat, x, y, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [py, r] = profile[j], lo = profile[Math.max(0, j - 1)], hi = profile[Math.min(profile.length - 1, j + 1)];
    const slope = (hi[1] - lo[1]) / Math.max(0.001, hi[0] - lo[0]);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), len = Math.hypot(c, slope, s);
      positions.push(x + c * r, y + py, z + s * r); normals.push(c / len, -slope / len, s / len); uvs.push(i / seg, py);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  const part = bounds({ material: mat, positions, normals, uvs, indices });
  allParts().push(part); return part;
}

function leaf(mat, base, tip, width) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], dz = tip[2] - base[2];
  const l = Math.hypot(dx, dz) || 1, side = [-dz / l * width / 2, 0, dx / l * width / 2];
  const mid = base.map((v, k) => v + [dx, dy, dz][k] * 0.52);
  const one = [...base, ...mid.map((v, k) => v + side[k]), ...tip, ...mid.map((v, k) => v - side[k]), mid[0], mid[1] + width * 0.15, mid[2]];
  const positions = [...one, ...one], normals = [1, -1].flatMap((s) => Array.from({ length: 5 }, () => [0, s, 0]).flat());
  const indices = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 5, 9, 6, 6, 9, 7, 7, 9, 8, 8, 9, 5];
  const uv = [0.5, 1, 0, 0.5, 0.5, 0, 1, 0.5, 0.5, 0.5];
  allParts().push(bounds({ material: mat, positions, normals, uvs: [...uv, ...uv], indices }));
}

function beam(mat, a, b, thickness = 0.06) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), p = box(mat, 0, 0, 0, thickness, length, thickness);
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function windowZ(x, y, z, w, h, quadrant, face = '+z') {
  const s = face === '+z' ? 1 : -1;
  box(M.trim, x, y, z, w + 0.16, h + 0.16, 0.12);
  box(M.dark, x, y, z + s * 0.068, w + 0.03, h + 0.03, 0.018);
  decal(M.glass, x, y, z + s * 0.080, w, h, face);
  scene(x, y, z + s * 0.083, w - 0.05, h - 0.05, quadrant, face);
  for (const dx of [-w / 2, w / 2]) box(M.cream, x + dx, y, z + s * 0.092, 0.055, h + 0.08, 0.025);
  for (const dy of [-h / 2, h / 2]) box(M.cream, x, y + dy, z + s * 0.092, w + 0.08, 0.055, 0.025);
  box(M.cream, x, y, z + s * 0.102, 0.045, h, 0.028);
  box(M.sand, x, y - h / 2 - 0.075, z + s * 0.045, w + 0.24, 0.09, 0.25);
}

function windowX(x, y, z, w, h, quadrant, face = '+x') {
  const s = face === '+x' ? 1 : -1;
  box(M.trim, x, y, z, 0.12, h + 0.16, w + 0.16);
  box(M.dark, x + s * 0.068, y, z, 0.018, h + 0.03, w + 0.03);
  decal(M.glass, x + s * 0.080, y, z, w, h, face);
  scene(x + s * 0.083, y, z, w - 0.05, h - 0.05, quadrant, face);
  for (const dz of [-w / 2, w / 2]) box(M.cream, x + s * 0.092, y, z + dz, 0.025, h + 0.08, 0.055);
  for (const dy of [-h / 2, h / 2]) box(M.cream, x + s * 0.092, y + dy, z, 0.025, 0.055, w + 0.08);
  box(M.cream, x + s * 0.102, y, z, 0.028, h, 0.045);
  box(M.sand, x + s * 0.045, y - h / 2 - 0.075, z, 0.25, 0.09, w + 0.24);
}

function awning(x, y, z, w, d = 0.40, count = 5) {
  roundedBox(M.teal, x, y, z, w, 0.075, d, 0.025, { seg: 1, res: 0.12 });
  for (let i = 0; i < count; i++) {
    const sx = x - w / 2 + (i + 0.5) * w / count;
    const p = box(i % 2 ? M.cream : M.tealDark, sx, y - 0.045, z + 0.02, w / count - 0.012, 0.07, d + 0.025);
    transform(p, { rotX: 13, about: [sx, y - 0.045, z + 0.02] });
  }
  box(M.cream, x, y - 0.12, z + d / 2 + 0.025, w, 0.08, 0.045);
}

function doorAndStreet(row) {
  const front = row.entrance.z;
  // Two masonry steps meet the raised platform and tuck below the portal.
  box(M.paving, 0, 0.25, 2.08, 1.26, 0.10, 0.28);
  box(M.sand, 0, 0.36, 2.00, 1.10, 0.10, 0.22);
  roundedBox(M.tealDark, 0, 1.40, 2.16, 1.28, 2.50, 0.20, 0.045, { seg: 1, res: 0.16 });
  box(M.cream, 0, 1.40, 2.265, 1.02, 2.25, 0.035);
  box(M.door, 0, 1.38, 2.276, 0.79, 1.91, 0.030);
  box(M.wood, 0, 1.38, 2.297, 0.69, 1.80, 0.012);
  box(M.brass, 0.19, 1.36, 2.306, 0.22, 0.035, 0.014);
  box(M.brass, 0.32, 1.23, 2.306, 0.035, 0.22, 0.014);
  box(M.cream, 0, 2.34, 2.205, 1.12, 0.09, 0.17);
  // Warm lantern and room number are legible beside the +z door.
  box(M.dark, 0.76, 2.16, 2.195, 0.18, 0.27, 0.14);
  box(M.warm, 0.76, 2.14, 2.275, 0.11, 0.15, 0.025);
  sign(0.78, 1.83, 2.302, 0.25, 0.11, [160, 88, 100, 43]);
  sign(0, 2.57, 2.299, 0.40, 0.14, [4, 88, 148, 43]);
  // The old broad portal canopy remains, now a striped canvas shade.
  awning(0, 2.59, 2.08, 1.52, 0.40, 6);
  for (const sx of [-0.63, 0.63]) beam(M.wood, [sx, 2.30, 2.14], [sx, 2.56, 2.20], 0.045);
  // Keep the catalog entrance coordinate visually exact: the front of the portal is on the footprint edge.
  if (Math.abs(front - 2.28) > 0.01) box(M.dark, 0, 0.01, front, 0.01, 0.01, 0.01);
}

function rooftop() {
  // Turquoise domed roof room and its ochre drum match the original massing.
  const dx = -0.38, dz = -0.26;
  box(M.sand, dx, 4.26, dz, 1.48, 0.74, 1.42);
  box(M.wall, dx, 4.49, dz, 1.39, 0.23, 1.34);
  box(M.tealDark, dx, 4.61, dz, 1.55, 0.10, 1.49);
  lathe(M.teal, dx, 4.66, dz, [[0, 0.66], [0.10, 0.71], [0.34, 0.69], [0.59, 0.55], [0.78, 0.34], [0.87, 0.08]], 14);
  cylinder(M.brass, dx, 5.64, dz, 0.038, 0.28, { seg: 8, res: 10 });
  lathe(M.brass, dx, 5.82, dz, [[0, 0.075], [0.05, 0.095], [0.13, 0.025]], 8);
  // Four little roof corner ornaments make the silhouette read from the rear too.
  for (const [x, z] of [[-1.60, 1.42], [1.60, 1.42], [-1.60, -1.42], [1.60, -1.42]]) {
    box(M.tealDark, x, 4.00, z, 0.43, 0.18, 0.43);
    cylinder(M.brass, x, 4.20, z, 0.13, 0.28, { seg: 8, res: 10 });
    lathe(M.brass, x, 4.37, z, [[0, 0.13], [0.08, 0.10], [0.18, 0.035]], 8);
  }
  // A compact Korean rooftop water tank and a vent share the flat roof.
  box(M.paving, 1.38, 3.99, -1.18, 0.72, 0.08, 0.72);
  cylinder(M.steel, 1.38, 4.27, -1.18, 0.25, 0.50, { seg: 10, res: 10 });
  for (const y of [4.03, 4.49]) cylinder(M.cream, 1.38, y, -1.18, 0.265, 0.035, { seg: 10, res: 10 });
  cylinder(M.steel, 1.38, 4.57, -1.18, 0.19, 0.06, { seg: 10, res: 10 });
  cylinder(M.tealDark, 1.88, 4.22, -1.18, 0.16, 0.52, { seg: 8, res: 10 });
  box(M.brass, 1.88, 4.50, -1.18, 0.25, 0.04, 0.25);
  // Short masonry roof vents echo the original gold side fixtures.
  for (const x of [-1.80, -1.80]) {
    box(M.sand, x, 4.12, -0.25, 0.30, 0.30, 0.30);
    box(M.tealDark, x, 4.29, -0.25, 0.36, 0.035, 0.36);
  }
}

function palmAndPool() {
  const x = 1.48, z = 1.22;
  cylinder(M.paving, x, 0.29, z, 0.58, 0.16, { seg: 8, res: 10 });
  cylinder(M.water, x, 0.39, z, 0.47, 0.055, { seg: 8, res: 10 });
  box(M.cream, x, 0.425, z, 0.68, 0.018, 0.035);
  cylinder(M.pot, x, 1.32, 0.55, 0.10, 1.84, { seg: 8, res: 10 });
  for (const [dx, dz, dy] of [[-0.30, 0.02, 0.10], [-0.12, 0.25, 0.18], [0.15, 0.24, 0.10], [0.31, 0.02, 0.18], [0.03, -0.30, 0.12], [-0.24, -0.18, 0.04]])
    leaf(dx % 2 ? M.leaf : M.teal, [x, 2.25, 0.55], [x + dx, 2.25 + dy, 0.55 + dz], 0.20);
  // A small clay planter beside the basin grounds the tree to the plinth.
  cylinder(M.pot, 2.00, 0.39, 1.03, 0.17, 0.28, { seg: 8, res: 10 });
  cylinder(M.soil, 2.00, 0.545, 1.03, 0.13, 0.025, { seg: 8, res: 10 });
  for (const [dx, dz] of [[-0.13, 0.02], [0.10, 0.05], [0, -0.12]]) leaf(M.leaf, [2.00, 0.56, 1.03], [2.00 + dx, 0.78, 1.03 + dz], 0.12);
}

function servicesAndStreet() {
  // Downpipes have brackets, lower elbows and a visible roof outlet.
  for (const [x, z] of [[-2.14, -1.72], [2.14, -1.72]]) {
    cylinder(M.tealDark, x, 2.00, z, 0.035, 3.10, { seg: 8, res: 10 });
    for (const y of [0.70, 1.62, 2.55, 3.42]) box(M.steel, x, y, z, 0.09, 0.028, 0.09);
    box(M.tealDark, x, 0.43, z - 0.05, 0.07, 0.08, 0.16);
    box(M.tealDark, x, 3.57, z, 0.10, 0.08, 0.18);
  }
  // Side-mounted AC, safely supported on the +x wall.
  box(M.steel, 2.20, 0.86, -0.60, 0.43, 0.055, 0.055);
  box(M.steel, 2.20, 0.86, -0.03, 0.43, 0.055, 0.055);
  box(M.steel, 2.06, 1.00, -0.60, 0.055, 0.24, 0.055);
  box(M.steel, 2.06, 1.00, -0.03, 0.055, 0.24, 0.055);
  roundedBox(M.cream, 2.25, 1.28, -0.31, 0.38, 0.48, 0.78, 0.035, { seg: 1, res: 0.14 });
  cylinder(M.dark, 2.455, 1.29, -0.31, 0.17, 0.018, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, 2.467, 1.29, -0.31, 0.045, 0.020, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, 2.478, 1.29 + i * 0.052, -0.31, 0.014, 0.014, 0.29 - Math.abs(i) * 0.025);
  box(M.cream, 2.12, 0.71, -1.10, 0.055, 1.00, 0.055);
  // A low bench and paired bins are useful street props, especially in the rear view.
  for (const z of [-0.44, 0.38]) for (const x of [-1.78, -1.28]) box(M.steel, x, 0.43, z, 0.05, 0.40, 0.05);
  for (const z of [-0.44, 0.38]) box(M.wood, -1.53, 0.69, z, 1.12, 0.09, 0.08);
  box(M.wood, -1.53, 0.88, -0.03, 1.12, 0.10, 0.08);
  for (const [x, mat, rect] of [[-0.38, M.leaf, [4, 140, 124, 47]], [0.22, M.cream, [136, 140, 124, 47]]]) {
    roundedBox(mat, x, 0.55, -2.08, 0.43, 0.66, 0.38, 0.035, { seg: 1, res: 0.14 });
    box(M.dark, x, 0.88, -2.08, 0.46, 0.075, 0.41);
    sign(x, 0.57, -2.292, 0.31, 0.13, rect, '-z');
  }
  // A simple supported bicycle rack fills the quiet left front corner.
  cylinder(M.steel, -1.88, 0.43, 1.38, 0.26, 0.045, { axis: 'x', seg: 10, res: 10 });
  cylinder(M.steel, -1.88, 0.43, 1.38, 0.26, 0.045, { axis: 'z', seg: 10, res: 10 });
  box(M.steel, -1.88, 0.58, 1.38, 0.045, 0.30, 0.045);
  // A-frame welcome board is planted on the paving, not left hovering.
  const board = box(M.wood, -1.45, 0.90, 1.88, 0.62, 0.76, 0.065);
  transform(board, { rotX: -7, about: [-1.45, 0.90, 1.88] });
  const front = sign(-1.45, 0.90, 1.918, 0.52, 0.62, [268, 140, 244, 47]);
  transform(front, { rotX: -7, about: [-1.45, 0.90, 1.88] });
  for (const x of [-1.70, -1.20]) {
    const leg = box(M.wood, x, 0.66, 1.88, 0.045, 0.88, 0.05);
    transform(leg, { rotX: x < -1.4 ? -7 : 7, about: [x, 0.66, 1.88] });
  }
}

export default async function make(row) {
  // Exact outer plinth establishes the catalog footprint and floor.
  roundedBox(M.paving, 0, 0.10, 0, row.w, 0.20, row.d, 0.035, { seg: 1, res: 0.22, uv: 1.2 });
  box(M.paving, 0, 0.29, 0, 4.60, 0.16, 4.20, { uv: 1.2, res: 0.8 });
  box(M.sand, 0, 0.47, 0, 4.38, 0.20, 4.08, { uv: 1.2 });
  // Main one-storey adobe mass, with the same flat-roofed square proportion.
  box(M.wall, 0, 2.02, 0, 4.24, 3.10, 4.00, { uv: 1.35, res: 0.72 });
  box(M.trim, 0, 3.58, 0, 4.30, 0.16, 4.06, { uv: 1.1 });
  box(M.tealDark, 0, 3.70, 0, 4.38, 0.16, 4.12, { uv: 1.1 });
  box(M.sand, 0, 3.84, 0, 4.25, 0.15, 4.00, { uv: 1.1 });

  // Front glazing, with frames, sills, striped awnings and visible interiors.
  windowZ(-1.52, 1.62, 2.015, 0.84, 1.00, 0, '+z');
  windowZ(1.53, 1.63, 2.015, 0.84, 1.00, 1, '+z');
  awning(-1.52, 2.22, 2.08, 1.05, 0.36, 5);
  awning(1.53, 2.23, 2.08, 1.05, 0.36, 5);
  // Rear and side windows make the building finished from both comparison views.
  windowZ(-1.28, 1.55, -2.015, 0.82, 0.92, 2, '-z');
  windowZ(1.28, 1.55, -2.015, 0.82, 0.92, 3, '-z');
  windowX(-2.125, 1.55, -0.78, 0.92, 0.92, 1, '-x');
  windowX(2.125, 2.15, 1.02, 0.72, 0.68, 0, '+x');
  // Korean signboard under the roof belt.
  roundedBox(M.wood, 0, 3.17, 2.045, 2.90, 0.52, 0.10, 0.025, { seg: 1, res: 0.14 });
  sign(0, 3.17, 2.101, 2.78, 0.43, [0, 0, 512, 84]);
  sign(0, 3.17, -2.101, 2.78, 0.43, [0, 0, 512, 84], '-z');

  doorAndStreet(row);
  rooftop();
  palmAndPool();
  servicesAndStreet();

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Caravanserai exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Sun-baked running-bond adobe', texture: 0 },
      { name: 'Warm oasis paving and sills', texture: 1 },
      { name: 'Muted turquoise roof tiles', texture: 2 },
      { name: 'Opaque sky glass', texture: 3 },
      { name: 'Korean caravanserai signs and number plates', texture: 4 },
      { name: 'Rooms, goods and oasis scenes behind glass', texture: 5 },
      { name: 'Soft clay trim', color: C(EARTH) },
      { name: 'Turquoise painted steel', color: C(TEAL) },
      { name: 'Deep teal shadow bands', color: C(TEAL_DARK) },
      { name: 'Walnut caravan door', color: C(WOOD) },
      { name: 'Dark walnut bench and rack', color: C(WOODS.walnut.base, 0.72) },
      { name: 'Ivory window frames', color: C(CREAM) },
      { name: 'Brass finials and handles', color: C(P.brass) },
      { name: 'Charcoal recesses and grilles', color: C(P.charcoal) },
      { name: 'Warm door and lantern light', color: C(P.butter) },
      { name: 'Oasis foliage', color: C(P.sage, 0.82) },
      { name: 'Terracotta planters', color: C(P.clay) },
      { name: 'Dark planting soil', color: C(WOODS.walnut.base, 0.52) },
      { name: 'Clear turquoise basin water', color: C(P.teal, 0.92) },
      { name: 'AC and rack steel', color: C(P.steel) },
      { name: 'Kraft shade and sign backing', color: C(P.sand) },
    ],
    textures: [
      await brickTexture(EARTH, { rows: 12, mortar: mix(P.cream, P.sand, 0.35), seed: 810031, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.42), { joint: 0.50, seed: 121031, size: 128 }),
      await roofTexture(TEAL, { rows: 8, seed: 101031, size: 256 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.10), curtain: P.ivory, seed: 111031, size: 128 }),
      await signTexture(), await sceneTexture(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.40 },
  };
}
