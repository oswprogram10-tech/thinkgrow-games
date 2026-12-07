// Preserve the original oasis caravanserai: a square earthen courtyard block,
// turquoise domed roof room, gold finials, front portal and little oasis basin.
// The refinement makes it read as a lived-in Korean neighbourhood landmark.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, paintTexture, glassTexture,
  concreteTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const C = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const hex = (a) => `#${a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const EARTH = mix(P.sand, P.clay, 0.40);
const TEAL = shade(mix(P.teal, P.navy, 0.12), 0.88);
const TEAL_DARK = shade(mix(P.teal, P.navy, 0.40), 0.72);
const WOOD = shade(WOODS.walnut.base, 0.78);
const CREAM = P.ivory;

// Six shared textures: smooth adobe render, paving, dome paint, opaque glass, sign atlas,
// and small room/goods scenes seen through the windows.
const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, signs: 4, scenes: 5,
  trim: 6, teal: 7, tealDark: 8, door: 9, wood: 10, cream: 11,
  brass: 12, dark: 13, warm: 14, leaf: 15, pot: 16, soil: 17,
  water: 18, steel: 19, sand: 20, palm: 21,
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
    <text x="256" y="37" font-size="23" text-anchor="middle" fill="${cream}">사막 오아시스 흙벽돌</text>
    <text x="256" y="70" font-size="35" font-weight="bold" text-anchor="middle" fill="${cream}">카라반사라이</text>
    <rect x="4" y="88" width="148" height="43" rx="6" fill="${sage}"/><text x="78" y="117" font-size="25" text-anchor="middle" fill="${ink}">영업중</text>
    <rect x="160" y="88" width="100" height="43" rx="6" fill="${teal}"/><text x="210" y="117" font-size="25" text-anchor="middle" fill="${cream}">12-3</text>
    <rect x="268" y="88" width="244" height="43" rx="6" fill="${blush}"/><text x="390" y="117" font-size="23" text-anchor="middle" fill="${cream}">오아시스 안내소</text>
    <rect x="4" y="140" width="124" height="47" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="66" y="171" font-size="23" text-anchor="middle" fill="${teal}">분리수거</text>
    <rect x="136" y="140" width="124" height="47" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="198" y="171" font-size="20" text-anchor="middle" fill="${teal}">일반쓰레기</text>
    <rect x="268" y="112" width="128" height="140" rx="5" fill="${teal}" stroke="${gold}" stroke-width="4"/>
    <text x="332" y="144" font-size="23" text-anchor="middle" fill="${cream}">차와 쉼</text>
    <path d="M309 173H347V193Q328 204 309 193ZM347 178Q371 175 351 193M306 204H355" fill="none" stroke="${gold}" stroke-width="5"/>
    <path d="M324 170Q315 160 324 154M336 170Q344 160 336 154" fill="none" stroke="${cream}" stroke-width="3"/>
    <text x="332" y="225" font-size="20" text-anchor="middle" fill="${cream}">물 보충</text>
    <text x="332" y="246" font-size="17" text-anchor="middle" fill="${cream}">객실 안내</text>
    <rect x="4" y="196" width="256" height="56" rx="8" fill="${rgb(P.sand)}"/>
    <text x="132" y="232" font-size="17" text-anchor="middle" fill="${ink}">천천히 머물다 가세요</text>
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

function leaf(mat, base, tip, width, lift = 0) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], dz = tip[2] - base[2];
  const l = Math.hypot(dx, dz) || 1, side = [-dz / l * width / 2, 0, dx / l * width / 2];
  const mid = base.map((v, k) => v + [dx, dy, dz][k] * 0.52);
  mid[1] += lift;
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
  roundedBox(M.teal, x, y, z, w, 0.075, d, 0.025, { seg: 1, res: 10 });
  for (let i = 0; i < count; i++) {
    const sx = x - w / 2 + (i + 0.5) * w / count;
    const p = box(i % 2 ? M.cream : M.tealDark, sx, y - 0.045, z + 0.02, w / count - 0.012, 0.07, d + 0.025);
    transform(p, { rotX: 13, about: [sx, y - 0.045, z + 0.02] });
  }
  box(M.cream, x, y - 0.12, z + d / 2 + 0.025, w, 0.08, 0.045);
}

function doorAndStreet(row) {
  const front = row.entrance.z, spring = 1.78, rx = 0.52, ry = 0.65;
  box(M.paving, 0, 0.24, front - 0.08, 1.34, 0.08, 0.16);
  box(M.sand, 0, 0.34, front - 0.16, 1.20, 0.12, 0.24);
  // A shallow projecting adobe gateway joins the original left-hand block.
  roundedBox(M.wall, 0, 1.50, 1.95, 1.64, 2.36, 0.58, 0.045, { seg: 1, res: 0.8, uv: 1.4 });
  box(M.door, 0, 1.09, front - 0.030, 1.04, 1.38, 0.035);
  // A filled half ellipse makes the wooden leaves follow the curved blue arch.
  const positions = [0, spring, front - 0.011], normals = [0, 0, 1], uvs = [0.5, 1], indices = [];
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI / 16;
    positions.push(rx * Math.cos(a), spring + ry * Math.sin(a), front - 0.011);
    normals.push(0, 0, 1); uvs.push((1 + Math.cos(a)) / 2, 1 - Math.sin(a));
    if (i) indices.push(0, i, i + 1);
  }
  allParts().push(bounds({ material: M.door, positions, normals, uvs, indices }));
  for (const x of [-0.60, 0.60]) {
    box(M.tealDark, x, 1.08, front - 0.06, 0.16, 1.40, 0.12);
    box(M.cream, x, 0.43, front - 0.06, 0.22, 0.10, 0.12);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i + 0.5) * Math.PI / 14;
    const tangent = Math.hypot((rx + 0.08) * Math.sin(a), (ry + 0.08) * Math.cos(a)) * Math.PI / 14;
    const p = box(i % 3 ? M.tealDark : M.teal, (rx + 0.08) * Math.cos(a), spring + (ry + 0.08) * Math.sin(a), front - 0.06, tangent * 1.08, 0.16, 0.12);
    transform(p, { rotZ: a * 180 / Math.PI + 90, about: [(rx + 0.08) * Math.cos(a), spring + (ry + 0.08) * Math.sin(a), front - 0.06] });
  }
  for (const x of [-0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39]) box(M.wood, x, 1.08, front - 0.006, 0.012, 1.32, 0.008);
  for (const x of [-0.26, 0.26]) {
    box(M.brass, x, 1.02, front - 0.006, 0.34, 0.035, 0.010);
    box(M.brass, x < 0 ? -0.08 : 0.08, 1.28, front - 0.010, 0.035, 0.20, 0.020);
  }
  cylinder(M.brass, 0, 2.65, front - 0.018, 0.11, 0.03, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.teal, 0, 2.65, front - 0.002, 0.075, 0.004, { axis: 'z', seg: 8, res: 10 });
  // The light is bracketed to the gateway; the entrance stays on x=0, +z.
  box(M.dark, 0.74, 2.00, front - 0.11, 0.16, 0.26, 0.20);
  box(M.warm, 0.74, 1.99, front - 0.007, 0.10, 0.15, 0.014);
  sign(0.74, 1.70, front - 0.002, 0.18, 0.10, [160, 88, 100, 43]);
  sign(0, 1.62, front - 0.001, 0.40, 0.14, [4, 88, 148, 43]);
}

function rooftop() {
  // The tall front roof tower carries a large, pinched-neck onion dome.
  const dx = -0.54, dz = 0.24;
  cylinder(M.wall, dx, 3.49, dz, 0.70, 0.90, { seg: 12, res: 0.55, uv: 1.4 });
  cylinder(M.tealDark, dx, 3.94, dz, 0.74, 0.13, { seg: 16, res: 10 });
  cylinder(M.brass, dx, 3.995, dz, 0.755, 0.035, { seg: 16, res: 10 });
  lathe(M.roof, dx, 4.01, dz, [[0, 0.69], [0.12, 0.82], [0.34, 0.91], [0.58, 0.89], [0.80, 0.78], [1.00, 0.58], [1.16, 0.34], [1.30, 0.11], [1.35, 0.035]], 20);
  lathe(M.brass, dx, 5.34, dz, [[0, 0.07], [0.08, 0.10], [0.18, 0.055]], 8);
  cylinder(M.brass, dx, 5.64, dz, 0.035, 0.34, { seg: 8, res: 10 });
  lathe(M.brass, dx, 5.78, dz, [[0, 0.065], [0.055, 0.085], [0.12, 0]], 8);
  // Original rear wind tower, with sheltered louvres and a broad earthen cap.
  box(M.wall, -1.68, 3.73, -1.40, 0.66, 1.38, 0.66, { res: 0.65, uv: 1.4 });
  box(M.dark, -1.68, 3.88, -1.055, 0.39, 0.66, 0.025);
  for (let i = 0; i < 5; i++) box(M.sand, -1.68, 3.62 + i * 0.13, -1.03, 0.43, 0.055, 0.06);
  box(M.trim, -1.68, 4.45, -1.40, 0.80, 0.16, 0.80);
  // The original small brass roof lantern remains at the opposite front corner.
  box(M.tealDark, -1.65, 3.14, 0.88, 0.55, 0.18, 0.55);
  cylinder(M.brass, -1.65, 3.49, 0.88, 0.18, 0.53, { seg: 8, res: 10 });
  lathe(M.brass, -1.65, 3.75, 0.88, [[0, 0.23], [0.10, 0.16], [0.24, 0.035]], 8);
  for (const x of [-1.90, -1.40]) box(M.brass, x, 3.49, 0.88, 0.24, 0.07, 0.10);
  // A small working water tank sits on the flat roof behind the dome.
  box(M.paving, -0.17, 3.10, -1.25, 0.65, 0.10, 0.65);
  cylinder(M.steel, -0.17, 3.42, -1.25, 0.25, 0.54, { seg: 10, res: 10 });
  for (const y of [3.18, 3.66]) cylinder(M.cream, -0.17, y, -1.25, 0.265, 0.035, { seg: 10, res: 10 });
  cylinder(M.steel, -0.17, 3.73, -1.25, 0.17, 0.07, { seg: 10, res: 10 });
}

function palmAndPool() {
  const x = 1.52, z = 0.86;
  cylinder(M.tealDark, x, 0.51, z, 0.63, 0.18, { seg: 8, res: 10 });
  cylinder(M.water, x, 0.610, z, 0.545, 0.020, { seg: 8, res: 10 });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4, cx = x + Math.cos(a) * 0.575, cz = z + Math.sin(a) * 0.575;
    const p = box(M.cream, cx, 0.63, cz, 0.065, 0.06, 0.475);
    transform(p, { rotY: -a * 180 / Math.PI, about: [cx, 0.63, cz] });
  }
  for (const [dx, dz, w] of [[-0.13, 0.10, 0.22], [0.14, -0.08, 0.16]]) box(M.cream, x + dx, 0.622, z + dz, w, 0.003, 0.014);
  const px = 1.50, pz = -1.05;
  cylinder(M.pot, px, 0.49, pz, 0.27, 0.14, { seg: 8, res: 10 });
  cylinder(M.soil, px, 0.565, pz, 0.23, 0.016, { seg: 8, res: 10 });
  lathe(M.wood, px, 0.56, pz, [[0, 0.14], [0.42, 0.13], [1.0, 0.11], [1.60, 0.105], [2.34, 0.14]], 8);
  for (let i = 0; i < 9; i++) cylinder(M.pot, px, 0.72 + i * 0.24, pz, 0.135 - i * 0.002, 0.035, { seg: 8, res: 10 });
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9, length = i % 2 ? 0.88 : 0.96;
    const tipY = 2.79 + (i % 3) * 0.07, mat = i % 2 ? M.leaf : M.palm;
    leaf(mat, [px, 2.90, pz], [px + Math.cos(a) * length, tipY, pz + Math.sin(a) * length], 0.22, 0.35);
    // Paired leaflets give the fronds a recognisable feathered silhouette.
    for (const t of [0.34, 0.55, 0.73]) {
      const base = [px + Math.cos(a) * length * t, 2.90 + (tipY - 2.90) * t + Math.sin(Math.PI * t) * 0.35, pz + Math.sin(a) * length * t];
      for (const s of [-1, 1]) leaf(mat, base, [base[0] + Math.cos(a) * 0.13 - Math.sin(a) * s * 0.15, base[1] - 0.10, base[2] + Math.sin(a) * 0.13 + Math.cos(a) * s * 0.15], 0.075, 0.035);
    }
  }
  // A flowering pot by the front window sits on the raised paving.
  cylinder(M.pot, -1.96, 0.49, 1.93, 0.18, 0.34, { seg: 8, res: 10 });
  cylinder(M.soil, -1.96, 0.665, 1.93, 0.14, 0.02, { seg: 8, res: 10 });
  for (const [dx, dz] of [[-0.13, 0.02], [0.10, 0.05], [0, -0.12]]) leaf(M.leaf, [-1.96, 0.67, 1.93], [-1.96 + dx, 0.94, 1.93 + dz], 0.14);
}

function servicesAndStreet() {
  // Downpipes have brackets, lower elbows and a visible roof outlet.
  for (const [x, z] of [[-2.19, -1.76], [0.79, -1.76]]) {
    cylinder(M.tealDark, x, 1.63, z, 0.035, 2.44, { seg: 8, res: 10 });
    for (const y of [0.65, 1.57, 2.55]) box(M.steel, x + (x > 0 ? -0.045 : 0.015), y, z, x > 0 ? 0.18 : 0.09, 0.028, 0.09);
    box(M.tealDark, x, 0.43, z - 0.05, 0.07, 0.08, 0.16);
    box(M.tealDark, x, 2.88, z, 0.10, 0.08, 0.18);
  }
  // Side-mounted AC, safely supported on the +x wall.
  for (const z of [-0.64, -0.06]) {
    box(M.steel, 0.92, 1.08, z, 0.46, 0.055, 0.055);
    box(M.steel, 0.73, 1.20, z, 0.08, 0.24, 0.055);
  }
  roundedBox(M.cream, 0.94, 1.40, -0.35, 0.38, 0.48, 0.78, 0.035, { seg: 1, res: 10 });
  cylinder(M.dark, 1.135, 1.41, -0.35, 0.17, 0.018, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, 1.147, 1.41, -0.35, 0.045, 0.020, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, 1.158, 1.41 + i * 0.052, -0.35, 0.014, 0.014, 0.29 - Math.abs(i) * 0.025);
  box(M.cream, 0.716, 0.84, -0.90, 0.055, 1.00, 0.055);
  // A low bench and paired bins are useful street props, especially in the rear view.
  for (const z of [-0.57, 0.07]) for (const x of [1.95, 2.21]) box(M.steel, x, 0.59, z, 0.045, 0.34, 0.045);
  for (const x of [1.94, 2.08, 2.22]) box(M.wood, x, 0.79, -0.25, 0.10, 0.075, 0.90);
  for (const z of [-0.57, 0.07]) box(M.steel, 2.24, 0.93, z, 0.045, 0.40, 0.045);
  for (const y of [1.00, 1.15]) box(M.wood, 2.24, y, -0.25, 0.07, 0.10, 0.90);
  for (const [x, mat, rect] of [[-1.27, M.leaf, [4, 140, 124, 47]], [-0.67, M.cream, [136, 140, 124, 47]]]) {
    roundedBox(mat, x, 0.65, -2.01, 0.40, 0.66, 0.33, 0.035, { seg: 1, res: 10 });
    box(M.dark, x, 1.01, -2.01, 0.43, 0.075, 0.36);
    sign(x, 0.68, -2.179, 0.31, 0.13, rect, '-z');
  }
  // A-frame welcome board is planted on the paving, not left hovering.
  const board = box(M.wood, -1.15, 0.94, 1.97, 0.54, 0.66, 0.065);
  transform(board, { rotX: -7, about: [-1.15, 0.94, 1.97] });
  const front = sign(-1.15, 0.94, 2.008, 0.46, 0.54, [268, 112, 128, 140]);
  transform(front, { rotX: -7, about: [-1.15, 0.94, 1.97] });
  for (const x of [-1.37, -0.93]) {
    for (const tilt of [-10, 10]) {
      const leg = box(M.wood, x, 0.76, 1.97, 0.045, 0.89, 0.045);
      transform(leg, { rotX: tilt, about: [x, 0.76, 1.97] });
    }
  }
}

export default async function make(row) {
  // Exact outer plinth establishes the catalog footprint and floor.
  roundedBox(M.paving, 0, 0.10, 0, row.w, 0.20, row.d, 0.035, { seg: 1, res: 10, uv: 1.2 });
  box(M.paving, 0, 0.26, 0, 4.68, 0.12, 4.28, { uv: 1.2, res: 0.8 });
  box(M.trim, 1.51, 0.37, -0.04, 1.46, 0.10, 3.82, { uv: 1.2 });
  // The original block occupies the LEFT of the plinth; the right stays an open oasis court.
  box(M.wall, -0.73, 1.63, -0.10, 2.86, 2.62, 3.48, { uv: 1.35, res: 0.72 });
  box(M.trim, -0.73, 0.48, -0.10, 2.96, 0.32, 3.58, { uv: 1.1 });
  box(M.tealDark, -0.73, 2.77, -0.10, 2.98, 0.12, 3.60, { uv: 1.1 });
  roundedBox(M.trim, -0.73, 2.95, -0.10, 3.06, 0.20, 3.68, 0.035, { seg: 1, res: 10, uv: 1.1 });
  // Low crenellated parapets frame the flat roof rather than adding another storey.
  for (const z of [-1.86, 1.66]) box(M.wall, -0.73, 3.12, z, 3.00, 0.16, 0.15);
  for (const x of [-2.18, 0.72]) box(M.wall, x, 3.12, -0.10, 0.15, 0.16, 3.42);
  for (const x of [-1.93, -0.86, 0.35]) for (const z of [-1.86, 1.66]) roundedBox(M.wall, x, 3.30, z, 0.35, 0.22, 0.24, 0.025, { seg: 1, res: 10, uv: 1.4 });
  for (const z of [-0.96, 0.45]) for (const x of [-2.18, 0.72]) box(M.wall, x, 3.29, z, 0.24, 0.20, 0.35);

  // Front glazing, with frames, sills, striped awnings and visible interiors.
  windowZ(-1.52, 1.55, 1.655, 0.66, 1.02, 0, '+z');
  awning(-1.52, 2.19, 1.87, 0.92, 0.42, 5);
  box(M.wood, -1.52, 2.16, 1.66, 0.94, 0.08, 0.08);
  for (const x of [-1.90, -1.14]) beam(M.wood, [x, 1.97, 1.63], [x, 2.14, 2.04], 0.035);
  // Rear and side windows make the building finished from both comparison views.
  windowZ(-1.51, 1.72, -1.855, 0.70, 0.90, 2, '-z');
  windowZ(-0.13, 1.72, -1.855, 0.70, 0.90, 1, '-z');
  windowX(-2.175, 1.55, -0.55, 0.92, 0.92, 1, '-x');
  windowX(0.715, 1.83, 0.78, 0.72, 0.80, 2, '+x');
  // Korean signboard under the roof belt.
  for (const x of [-1.78, 0.26]) box(M.wood, x, 2.95, 1.77, 0.09, 0.30, 0.24);
  roundedBox(M.wood, -0.73, 2.95, 1.85, 2.88, 0.52, 0.10, 0.025, { seg: 1, res: 10 });
  sign(-0.73, 2.95, 1.906, 2.76, 0.44, [0, 0, 512, 84]);
  for (const x of [-2.03, 0.57]) cylinder(M.brass, x, 2.95, 1.912, 0.022, 0.012, { axis: 'z', seg: 6, res: 10 });
  box(M.wood, -0.73, 2.56, -1.885, 2.54, 0.45, 0.10);
  sign(-0.73, 2.56, -1.941, 2.43, 0.37, [0, 0, 512, 84], '-z');

  doorAndStreet(row);
  rooftop();
  palmAndPool();
  servicesAndStreet();

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Caravanserai exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Smooth sandy ochre adobe plaster', texture: 0 },
      { name: 'Warm oasis paving and sills', texture: 1 },
      { name: 'Muted turquoise painted onion dome', texture: 2 },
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
      { name: 'Oasis foliage', color: C(P.sage, 0.65) },
      { name: 'Terracotta planters', color: C(P.clay) },
      { name: 'Dark planting soil', color: C(WOODS.walnut.base, 0.52) },
      { name: 'Clear turquoise basin water', color: C(P.teal, 0.57) },
      { name: 'AC and rack steel', color: C(P.steel) },
      { name: 'Kraft shade and sign backing', color: C(P.sand) },
      { name: 'Deep green palm fronds', color: C(mix(P.sage, P.teal, 0.25), 0.56) },
    ],
    textures: [
      await plasterTexture(EARTH, { seed: 910031, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.42), { joint: 0.50, seed: 121031, size: 128 }),
      await paintTexture(TEAL, { chips: 0.995, under: P.teal, seed: 310031, size: 256 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.10), curtain: P.ivory, seed: 111031, size: 128 }),
      await signTexture(), await sceneTexture(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.40 },
  };
}
