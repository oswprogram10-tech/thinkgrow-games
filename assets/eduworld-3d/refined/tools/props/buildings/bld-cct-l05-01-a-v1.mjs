// 종합미술관 A: the original one-storey cream gallery, hipped slate roof,
// green entrance canopy, paired exhibition windows and little brass sculpture.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, roofTexture, concreteTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const color = (c) => [...c.map((v) => v / 255), 1];
const soft = { seg: 1, res: 10 };
const low = { seg: 8, res: 10 };

function print(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rect;
  const u0 = sx / 512, u1 = (sx + sw) / 512;
  const v0 = sy / 512, v1 = (sy + sh) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

// Convex polygons, kept deliberately small; flat normals give the sculpture
// and foliage the same softly faceted character as the original street prop.
function polygon(mat, points, uv = 1.8, flip = false) {
  const q = flip ? [...points].reverse() : points;
  const a = q[1].map((v, k) => v - q[0][k]);
  const b = q[2].map((v, k) => v - q[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n); n = n.map((v) => v / length);
  const positions = q.flat(), normals = q.flatMap(() => n);
  const uvs = q.flatMap((p) => Math.abs(n[0]) > Math.abs(n[2]) ? [p[2] / uv, p[0] / uv] : [p[0] / uv, p[2] / uv]);
  const indices = [];
  for (let i = 1; i < q.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...q.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...q.map((p) => p[k])));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

function leafBall(mat, x, y, z, rx, ry, rz) {
  const top = [x, y + ry, z], bottom = [x, y - ry, z];
  const ring = [[x + rx, y, z], [x, y, z - rz], [x - rx, y, z], [x, y, z + rz]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    polygon(mat, [top, ring[i], ring[j]]);
    polygon(mat, [bottom, ring[j], ring[i]]);
  }
}

function foldedSculpture(mat, side, x, z) {
  const a = [[x - 0.19, 0.43, z + 0.075], [x + 0.17, 0.43, z + 0.075], [x - 0.035, 1.13, z + 0.075]];
  const b = a.map(([xx, yy]) => [xx, yy, z - 0.075]);
  polygon(mat, a); polygon(side, b, 1, true);
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    polygon(i === 1 ? side : mat, [a[j], a[i], b[i], b[j]]);
  }
}

async function signage() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="0" width="512" height="112" rx="8" fill="${c.teal}"/>
      <rect x="6" y="6" width="500" height="100" rx="6" fill="none" stroke="${c.cream}" stroke-width="3"/>
      <path d="M25 79 L49 30 L75 79Z" fill="${c.cream}"/>
      <circle cx="73" cy="34" r="12" fill="${c.brass}"/>
      <text x="296" y="69" font-size="62" fill="${c.ivory}">종합미술관</text>
      <text x="296" y="94" font-size="16" letter-spacing="4" fill="${c.cream}">NEIGHBOURHOOD ART</text>
      <rect x="0" y="112" width="128" height="208" fill="${c.peach}"/>
      <circle cx="64" cy="171" r="33" fill="${c.brass}"/>
      <path d="M20 251 Q54 160 108 248Z" fill="${c.teal}"/>
      <path d="M17 249 Q77 212 111 269 L111 282 L17 282Z" fill="${c.lilac}"/>
      <text x="64" y="306" font-size="23" fill="${c.navy}">오늘의 전시</text>
      <rect x="128" y="112" width="128" height="208" fill="${c.lilac}"/>
      <circle cx="192" cy="164" r="30" fill="${c.cream}"/>
      <path d="M155 236 L184 159 L214 236Z" fill="${c.teal}"/>
      <rect x="175" y="208" width="59" height="56" rx="2" fill="${c.peach}"/>
      <text x="192" y="287" font-size="23" fill="${c.navy}">동네의 색</text>
      <text x="192" y="309" font-size="18" fill="${c.navy}">기획전</text>
      <rect x="256" y="112" width="256" height="208" fill="${c.ivory}"/>
      <rect x="266" y="122" width="236" height="188" rx="6" fill="none" stroke="${c.teal}" stroke-width="4"/>
      <text x="384" y="154" font-size="27" fill="${c.navy}">우리 동네, 작은 전시</text>
      <path d="M282 247 L317 186 L358 246Z" fill="${c.teal}"/>
      <circle cx="367" cy="201" r="28" fill="${c.peach}"/>
      <rect x="402" y="183" width="76" height="65" rx="4" fill="${c.lilac}"/>
      <text x="384" y="280" font-size="23" fill="${c.navy}">그림 · 조각 · 이야기</text>
      <text x="384" y="300" font-size="17" fill="${c.teal}">10:00 — 18:00  /  월요일 휴관</text>
      <rect x="0" y="320" width="128" height="64" fill="${c.navy}"/>
      <text x="64" y="364" font-size="44" fill="${c.ivory}">24-1</text>
      <rect x="128" y="320" width="192" height="64" fill="${c.ivory}"/>
      <text x="224" y="348" font-size="25" fill="${c.teal}">관람중</text>
      <text x="224" y="374" font-size="22" fill="${c.navy}">10:00 – 18:00</text>
      <rect x="320" y="320" width="192" height="64" fill="${c.sage}"/>
      <text x="416" y="360" font-size="29" fill="${c.navy}">직원 전용</text>
      <rect x="0" y="384" width="256" height="128" fill="${c.ivory}"/>
      <text x="128" y="417" font-size="29" fill="${c.teal}">종합미술관</text>
      <text x="128" y="449" font-size="24" fill="${c.navy}">오늘도, 예술 한 걸음</text>
      <path d="M48 473 H208 M80 488 H176" stroke="${c.brass}" stroke-width="6"/>
      <rect x="256" y="384" width="128" height="64" fill="${c.teal}"/>
      <text x="320" y="426" font-size="27" fill="${c.ivory}">재활용</text>
      <rect x="384" y="384" width="128" height="64" fill="${c.navy}"/>
      <text x="448" y="426" font-size="27" fill="${c.ivory}">일반</text>
      <rect x="256" y="448" width="256" height="64" fill="${c.cream}"/>
      <text x="384" y="488" font-size="25" fill="${c.navy}">작품명 · 동네의 빛</text>
    </g></svg>`, 512, 512);
}

async function exhibitionGlass() {
  const g = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  // A completely opaque exhibition-room drawing, with the standard glass
  // recipe providing the reflected sky and streaks over its upper panes.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">
    <image xlink:href="data:${g.mime};base64,${g.data.toString('base64')}" width="256" height="256"/>
    <path d="M19 49 H237 V216 H19Z" fill="${c.cream}"/>
    <path d="M19 216 L58 187 H218 L237 216Z" fill="${c.sand}"/>
    <path d="M19 49 L48 67 V194 L19 216Z" fill="${c.ivory}"/>
    <rect x="54" y="83" width="97" height="89" rx="2" fill="${c.navy}"/>
    <rect x="60" y="89" width="85" height="77" fill="${c.ivory}"/>
    <rect x="67" y="96" width="71" height="63" fill="${c.lilac}"/>
    <circle cx="116" cy="114" r="14" fill="${c.peach}"/>
    <path d="M69 155 L93 111 L122 155Z" fill="${c.teal}"/>
    <rect x="169" y="160" width="39" height="40" fill="${c.ivory}"/>
    <path d="M177 158 Q169 146 180 132 Q194 125 199 141 Q204 154 193 158Z" fill="${c.clay}"/>
    <path d="M180 133 L179 126 H192 L192 135" fill="${c.clay}"/>
    <path d="M65 68 H135 M177 68 H212" stroke="${c.white}" stroke-width="7"/>
    <path d="M62 76 L59 187 M172 76 L176 180" stroke="${c.white}" stroke-width="2" opacity=".22"/>
    <rect x="64" y="177" width="36" height="7" fill="${c.white}"/>
    <path d="M0 0 H18 V256 H0Z M239 0 H256 V256 H239Z" fill="${c.ivory}"/>
    <path d="M16 16 L157 256 M101 0 L249 242" stroke="${c.white}" stroke-width="15" opacity=".19"/>
    <path d="M33 0 L184 256" stroke="${c.sky}" stroke-width="2" opacity=".55"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const tex = async (name, recipe) => {
    textures.push(await recipe);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const solid = (name, c) => { M[name] = materials.push({ name, color: color(c) }) - 1; };
  await tex('Cream lime render', plasterTexture(P.cream, { size: 256, seed: 105 }));
  await tex('Blue grey slate', roofTexture(P.navy, { rows: 8, size: 256, seed: 105 }));
  await tex('Warm dressed stone', concreteTexture(P.sand, { size: 128, seed: 105 }));
  await tex('Oak joinery', woodTexture('oak', { size: 128, marks: false, seed: 105 }));
  await tex('Opaque gallery glazing', exhibitionGlass());
  await tex('Museum sign and exhibition prints', signage());
  for (const k of ['ivory', 'cream', 'sage', 'teal', 'mint', 'navy', 'charcoal', 'brass', 'steel', 'clay', 'peach', 'lilac', 'butter']) solid(k, P[k]);
  const WALL = M['Cream lime render'], ROOF = M['Blue grey slate'];
  const STONE = M['Warm dressed stone'], OAK = M['Oak joinery'];
  const GLASS = M['Opaque gallery glazing'], INK = M['Museum sign and exhibition prints'];

  // The original facade stands at z=1.95, behind its projecting canopy and
  // sculpture forecourt. The catalog entrance is the approach at (0, 3.1).
  const front = 1.95, back = -2.55;
  box(STONE, 0, 0.10, -0.31, 6.70, 0.20, 4.72, { uv: 1.4 });
  roundedBox(WALL, 0, 1.71, -0.30, 6.54, 3.06, 4.50, 0.045, { seg: 1, res: 0.9, uv: 2 });
  box(M.ivory, 0, 3.18, -0.30, 6.65, 0.10, 4.62);
  for (const x of [-3.20, 3.20]) box(M.ivory, x, 1.68, front + 0.012, 0.13, 2.94, 0.065);
  box(M.cream, 0, 0.34, front + 0.025, 6.52, 0.16, 0.07);

  // Four roof slopes and a genuine fascia retain the broad shallow hip.
  const rx = row.w / 2, z0 = -row.d / 2, z1 = 2.20, ridgeZ = -0.35;
  const eave = 3.31, ridge = row.h - 0.035, ridgeX = 1.15;
  box(M.navy, 0, 3.265, ridgeZ, row.w, 0.09, z1 - z0);
  const FL = [-rx, eave, z1], FR = [rx, eave, z1];
  const BL = [-rx, eave, z0], BR = [rx, eave, z0];
  const RL = [-ridgeX, ridge, ridgeZ], RR = [ridgeX, ridge, ridgeZ];
  polygon(ROOF, [FR, FL, RL, RR], 1.8, true);
  polygon(ROOF, [BL, BR, RR, RL], 1.8, true);
  polygon(ROOF, [FL, BL, RL], 1.8, true);
  polygon(ROOF, [BR, FR, RR], 1.8, true);
  roundedBox(M.navy, 0, row.h - 0.0375, ridgeZ, 2.38, 0.075, 0.12, 0.025, soft);
  for (const z of [z0 + 0.04, z1 - 0.04]) box(M.navy, 0, 3.265, z, 6.98, 0.08, 0.075);

  function displayWindow(x) {
    const y = 1.43, w = 1.82, h = 1.74;
    box(M.navy, x, y, 1.992, w + 0.13, h + 0.12, 0.075);
    decal(GLASS, x, y, 2.034, w, h, '+z');
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * (w / 2 + 0.018), y, 2.058, 0.075, h + 0.14, 0.085);
      box(M.ivory, x, y + s * (h / 2 + 0.025), 2.058, w + 0.12, 0.075, 0.085);
    }
    box(M.ivory, x, y, 2.084, 0.045, h, 0.050);
    box(M.ivory, x, 1.48, 2.084, w, 0.043, 0.050);
    roundedBox(STONE, x, 0.49, 2.065, w + 0.23, 0.095, 0.25, 0.022, soft);
    box(M.cream, x, 2.40, 2.005, w + 0.15, 0.07, 0.14);
  }
  displayWindow(-1.98); displayWindow(1.98);

  // Central double door, low stone steps, brass push bars and an opening sign.
  box(M.navy, 0, 1.17, 2.006, 1.13, 2.02, 0.10);
  for (const x of [-0.56, 0.56]) box(M.ivory, x, 1.17, 2.070, 0.095, 2.05, 0.12);
  box(M.ivory, 0, 2.18, 2.070, 1.21, 0.10, 0.12);
  for (const s of [-1, 1]) {
    box(M.teal, s * 0.258, 1.16, 2.08, 0.49, 1.91, 0.065);
    box(M.mint, s * 0.258, 1.28, 2.117, 0.372, 1.30, 0.012);
    box(M.navy, s * 0.258, 0.38, 2.12, 0.37, 0.16, 0.012);
    box(M.brass, s * 0.10, 1.06, 2.165, 0.024, 0.30, 0.035);
    for (const y of [0.925, 1.195]) box(M.brass, s * 0.10, y, 2.14, 0.04, 0.025, 0.06);
  }
  box(M.ivory, 0, 1.17, 2.123, 0.040, 1.98, 0.04);
  print(INK, [128, 320, 192, 64], 0, 1.64, 2.135, 0.68, 0.227);
  roundedBox(STONE, 0, 0.045, 2.60, 1.48, 0.09, 0.60, 0.018, soft);
  roundedBox(STONE, 0, 0.12, 2.30, 1.28, 0.12, 0.60, 0.018, soft);
  box(M.navy, 0, 0.184, 2.32, 0.94, 0.008, 0.26);
  for (const x of [-0.32, 0, 0.32]) box(M.steel, x, 0.189, 2.32, 0.015, 0.002, 0.22);

  // A green, lightly striped metal awning, still the original flat canopy.
  roundedBox(M.sage, 0, 2.37, 2.40, 3.64, 0.12, 1.00, 0.025, soft);
  for (let x = -1.60; x <= 1.61; x += 0.40) box(M.cream, x, 2.433, 2.40, 0.14, 0.006, 0.94);
  box(M.teal, 0, 2.31, 2.855, 3.62, 0.09, 0.065);
  for (const x of [-1.52, 1.52]) {
    box(M.sage, x, 2.23, 2.04, 0.07, 0.25, 0.12);
    const strut = box(M.sage, x, 2.23, 2.22, 0.055, 0.055, 0.48);
    transform(strut, { rotX: -24, about: [x, 2.23, 2.22] });
  }
  roundedBox(OAK, 0, 2.91, 1.992, 3.16, 0.63, 0.15, 0.028, soft);
  print(INK, [0, 0, 512, 112], 0, 2.91, 2.071, 3.06, 0.57);
  for (const x of [-0.88, 0.88]) {
    box(M.navy, x, 1.99, 2.025, 0.11, 0.26, 0.09);
    roundedBox(M.butter, x, 1.99, 2.092, 0.085, 0.17, 0.075, 0.02, soft);
    box(M.navy, x, 2.09, 2.095, 0.14, 0.035, 0.11);
  }
  box(M.navy, 0.84, 1.50, 2.018, 0.36, 0.18, 0.045);
  print(INK, [0, 320, 128, 64], 0.84, 1.50, 2.045, 0.33, 0.15);

  for (const [x, sx] of [[-3.07, 0], [3.07, 128]]) {
    box(M.navy, x, 2.10, 2.028, 0.32, 1.26, 0.045);
    print(INK, [sx, 112, 128, 208], x, 2.10, 2.055, 0.30, 1.22);
    box(M.brass, x, 2.74, 2.045, 0.37, 0.028, 0.045);
    box(M.brass, x, 1.46, 2.045, 0.37, 0.028, 0.045);
  }

  // The front-left brass artwork and its engraved plinth are recognisable.
  roundedBox(STONE, -2.33, 0.13, 2.58, 0.66, 0.26, 0.62, 0.025, soft);
  box(M.ivory, -2.33, 0.335, 2.58, 0.51, 0.15, 0.49);
  box(M.brass, -2.33, 0.42, 2.58, 0.28, 0.04, 0.16);
  foldedSculpture(M.brass, M.butter, -2.33, 2.58);
  cylinder(M.brass, -2.21, 1.15, 2.58, 0.092, 0.10, { ...low, axis: 'z' });
  box(M.brass, -2.25, 1.02, 2.58, 0.023, 0.18, 0.045);
  print(INK, [256, 448, 256, 64], -2.33, 0.335, 2.829, 0.46, 0.10);

  // A small, braced exhibition easel leaves the whole entrance clear.
  const easelX = -1.07, easelY = 0.61, easelZ = 2.55;
  const easelTilt = -Math.atan2(0.29, 0.975) * 180 / Math.PI;
  for (const x of [easelX - 0.235, easelX + 0.235]) {
    for (const z of [2.16, 2.74]) {
      box(M.navy, x, 0.025, z, 0.085, 0.05, 0.09);
      const cy = 0.5125, cz = (z + 2.45) / 2;
      const leg = box(OAK, x, cy, cz, 0.047, Math.hypot(0.975, 2.45 - z), 0.047);
      transform(leg, { rotX: Math.atan2(2.45 - z, 0.975) * 180 / Math.PI, about: [x, cy, cz] });
    }
    box(M.brass, x, 0.40, 2.45, 0.024, 0.024, 0.43);
  }
  const easel = roundedBox(OAK, easelX, easelY, easelZ, 0.54, 0.74, 0.055, 0.012, soft);
  transform(easel, { rotX: easelTilt, about: [easelX, easelY, easelZ] });
  const easelPrint = print(INK, [128, 112, 128, 208], easelX, easelY, easelZ + 0.029, 0.46, 0.66);
  transform(easelPrint, { rotX: easelTilt, about: [easelX, easelY, easelZ] });
  box(OAK, easelX, 0.22, 2.66, 0.59, 0.045, 0.11);

  // Oak bench under the right exhibition window.
  for (const x of [1.52, 2.42]) {
    for (const z of [2.17, 2.47]) box(M.navy, x, 0.23, z, 0.055, 0.46, 0.055);
    box(M.navy, x, 0.65, 2.14, 0.055, 0.56, 0.055);
    box(M.navy, x, 0.41, 2.32, 0.065, 0.065, 0.40);
  }
  for (const z of [2.20, 2.32, 2.44]) roundedBox(OAK, 1.97, 0.47, z, 1.32, 0.065, 0.105, 0.012, soft);
  for (const y of [0.67, 0.84]) box(OAK, 1.97, y, 2.15, 1.32, 0.12, 0.045, { uv: 0.7 });

  function plant(x, z, height = 0.64) {
    cylinder(M.clay, x, 0.16, z, 0.175, 0.32, low);
    cylinder(M.peach, x, 0.31, z, 0.195, 0.065, low);
    cylinder(M.charcoal, x, 0.346, z, 0.153, 0.012, low);
    cylinder(M.sage, x, 0.42, z, 0.025, 0.18, { ...low, seg: 6 });
    leafBall(M.sage, x - 0.09, height - 0.10, z - 0.035, 0.16, 0.18, 0.14);
    leafBall(M.teal, x + 0.075, height - 0.045, z + 0.035, 0.14, 0.20, 0.14);
    leafBall(M.sage, x, height + 0.05, z - 0.035, 0.14, 0.18, 0.12);
  }
  plant(-3.00, 2.36, 0.70); plant(3.00, 2.36, 0.64);

  // Side exhibition notice, mounted to a wall rather than floating.
  box(OAK, 3.286, 1.72, 0.27, 0.045, 1.17, 1.29);
  print(INK, [256, 112, 256, 208], 3.312, 1.72, 0.27, 1.21, 1.10, '+x');
  box(M.navy, 3.33, 2.38, 0.27, 0.10, 0.06, 1.36);
  box(M.butter, 3.339, 2.34, 0.27, 0.08, 0.025, 0.98);

  // The opposite wall has a quieter art panel and a narrow herb trough.
  box(OAK, -3.286, 1.82, -0.38, 0.045, 1.40, 1.02);
  print(INK, [0, 112, 128, 208], -3.312, 1.82, -0.38, 0.93, 1.30, '-x');
  box(M.ivory, -3.291, 2.79, -0.38, 0.05, 0.38, 1.40);
  print(INK, [0, 384, 256, 128], -3.319, 2.79, -0.38, 1.34, 0.34, '-x');
  roundedBox(M.clay, -3.38, 0.15, -0.38, 0.23, 0.30, 1.25, 0.018, soft);
  box(M.charcoal, -3.38, 0.304, -0.38, 0.18, 0.012, 1.13);
  for (const z of [-0.78, -0.38, 0.02]) {
    leafBall(M.sage, -3.38, 0.43, z, 0.105, 0.17, 0.17);
    leafBall(M.teal, -3.38, 0.46, z + 0.08, 0.09, 0.14, 0.12);
  }

  // Conservation-room windows, a staff door, recycling bins and an AC unit
  // give the previously blank back a plausible neighbourhood service side.
  for (const x of [-1.36, 0.32]) {
    box(M.navy, x, 2.02, back - 0.024, 1.05, 0.95, 0.065);
    decal(GLASS, x, 2.02, back - 0.060, 0.93, 0.83, '-z');
    for (const dx of [-0.51, 0, 0.51]) box(M.ivory, x + dx, 2.02, back - 0.081, 0.055, 0.97, 0.06);
    for (const y of [1.56, 2.48]) box(M.ivory, x, y, back - 0.081, 1.07, 0.055, 0.06);
    box(STONE, x, 1.52, back - 0.10, 1.15, 0.075, 0.19);
  }
  box(M.navy, 2.13, 1.10, back - 0.028, 0.90, 1.88, 0.07);
  box(OAK, 2.13, 1.10, back - 0.075, 0.78, 1.78, 0.06);
  for (const x of [1.69, 2.57]) box(M.ivory, x, 1.10, back - 0.11, 0.065, 1.94, 0.055);
  box(M.ivory, 2.13, 2.04, back - 0.11, 0.94, 0.075, 0.055);
  print(INK, [320, 320, 192, 64], 2.13, 1.60, back - 0.109, 0.62, 0.206, '-z');
  box(M.brass, 1.84, 1.09, back - 0.14, 0.04, 0.20, 0.035);
  for (let y = 0.44; y < 0.76; y += 0.07) box(M.navy, 2.13, y, back - 0.112, 0.53, 0.024, 0.014);
  roundedBox(STONE, 2.13, 0.09, -2.68, 1.06, 0.18, 0.39, 0.02, soft);

  box(M.steel, -2.38, 0.96, -2.70, 1.00, 0.61, 0.28);
  for (const x of [-2.75, -2.01]) {
    box(M.navy, x, 0.61, -2.69, 0.065, 0.10, 0.29);
    box(M.navy, x, 0.69, -2.565, 0.065, 0.24, 0.04);
  }
  cylinder(M.navy, -2.52, 0.96, -2.85, 0.215, 0.025, { ...low, seg: 12, axis: 'z' });
  cylinder(M.steel, -2.52, 0.96, -2.869, 0.160, 0.012, { ...low, seg: 12, axis: 'z' });
  cylinder(M.navy, -2.52, 0.96, -2.878, 0.048, 0.012, { ...low, axis: 'z' });
  for (let x = -2.68; x <= -2.35; x += 0.065) box(M.navy, x, 0.96, -2.887, 0.013, 0.32, 0.01);
  for (let y = 0.79; y < 1.15; y += 0.07) box(M.navy, -2.06, y, -2.848, 0.18, 0.021, 0.015);
  cylinder(M.ivory, -2.95, 1.42, -2.665, 0.035, 0.92, low);
  cylinder(M.ivory, -2.86, 1.87, -2.665, 0.035, 0.18, { ...low, axis: 'x' });

  for (const [x, mat, rect] of [[-0.57, M.teal, [256, 384, 128, 64]], [-0.04, M.navy, [384, 384, 128, 64]]]) {
    roundedBox(mat, x, 0.39, -2.68, 0.40, 0.57, 0.34, 0.025, soft);
    box(mat, x, 0.70, -2.68, 0.44, 0.07, 0.38);
    for (const dx of [-0.12, 0.12]) cylinder(M.charcoal, x + dx, 0.055, -2.68, 0.055, 0.04, { ...low, axis: 'x' });
    print(INK, rect, x, 0.48, -2.854, 0.33, 0.165, '-z');
  }
  for (const x of [-3.16, 3.16]) {
    cylinder(M.teal, x, 1.69, -2.66, 0.035, 3.02, low);
    cylinder(M.teal, x, 3.16, -2.72, 0.035, 0.19, { ...low, axis: 'z' });
    cylinder(M.teal, x, 0.19, -2.72, 0.035, 0.18, { ...low, axis: 'z' });
    for (const y of [0.52, 1.74, 2.90]) box(M.steel, x, y, -2.63, 0.12, 0.035, 0.035);
  }
  // The vent neck penetrates the hip; its cap stays below the catalog ridge.
  cylinder(M.steel, 2.20, 3.89, -1.55, 0.12, 0.34, { ...low, seg: 10 });
  cylinder(M.navy, 2.20, 4.055, -1.55, 0.18, 0.055, { ...low, seg: 10 });
  cylinder(M.steel, 2.20, 4.095, -1.55, 0.21, 0.045, { ...low, seg: 10 });

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.47 } };
}
