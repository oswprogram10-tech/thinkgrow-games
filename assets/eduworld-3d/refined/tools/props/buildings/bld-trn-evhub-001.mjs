// Preserve the original two-storey block, banded rooftop cylinder, twin-pipe
// cabinet, and small charging canopy with an EV on its right. Front is +z.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((n) => n / 255), 1];
const ink = (key) => `rgb(${P[key].join(',')})`;
const soft = { seg: 1, res: 10 };
const tube = { seg: 8, res: 10 };

// Opaque room illustrations retain reflections; there is no alpha glass.
function atlasSvg() {
  const c = ink;
  const room = (x, cafe) => `<g transform="translate(${x},0)">
    <rect width="128" height="128" fill="${c('sky')}"/>
    <rect x="9" y="17" width="110" height="94" fill="${c('cream')}"/>
    <path d="M9 87H119V111H9Z" fill="${c('sand')}"/>
    <rect x="70" y="25" width="34" height="29" rx="2" fill="${c('navy')}"/>
    <path d="M75 45L81 37L88 42L98 31" fill="none" stroke="${c('mint')}" stroke-width="3"/>
    ${cafe ? `<rect x="18" y="69" width="51" height="25" fill="${c('clay')}"/>
      <rect x="15" y="65" width="58" height="7" fill="${c('ivory')}"/>
      <rect x="24" y="43" width="27" height="22" rx="3" fill="${c('charcoal')}"/>
      <rect x="29" y="48" width="15" height="8" fill="${c('steel')}"/>
      <path d="M56 56H64V65H56Z M85 74H105V80H85Z M89 80V103M101 80V103" stroke="${c('navy')}" stroke-width="4" fill="${c('butter')}"/>`
    : `<rect x="19" y="65" width="53" height="28" rx="7" fill="${c('teal')}"/>
      <rect x="15" y="75" width="11" height="23" rx="4" fill="${c('mint')}"/>
      <rect x="64" y="75" width="11" height="23" rx="4" fill="${c('mint')}"/>
      <rect x="28" y="69" width="16" height="13" rx="2" fill="${c('peach')}"/>
      <path d="M82 89H109M88 89V105M103 89V105" stroke="${c('clay')}" stroke-width="5"/>
      <rect x="89" y="81" width="7" height="8" rx="1" fill="${c('white')}"/>`}
    <path d="M108 77V99" stroke="${c('clay')}" stroke-width="4"/>
    <path d="M108 83Q90 69 107 61Q125 68 108 83Z" fill="${c('sage')}"/>
    <path d="M5 0H17V113H5Z M112 0H123V113H112Z" fill="${c('ivory')}"/>
    <path d="M12 17H119L12 92Z M61 111L119 54V78L87 111Z" fill="${c('white')}" opacity=".16"/>
    <path d="M24 22L49 22 M21 27H39" stroke="${c('sky')}" stroke-width="2"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c('ivory')}"/>
    ${room(0, false)}${room(128, true)}
    <g transform="translate(0,128)">
      <rect width="64" height="96" rx="5" fill="${c('navy')}"/>
      <text x="32" y="20" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${c('ivory')}">충전 중</text>
      <rect x="11" y="30" width="39" height="21" rx="3" fill="none" stroke="${c('mint')}" stroke-width="3"/>
      <path d="M52 37V44" stroke="${c('mint')}" stroke-width="4"/>
      <rect x="15" y="34" width="27" height="13" fill="${c('mint')}"/>
      <text x="32" y="72" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="18" fill="${c('butter')}">82%</text>
      <path d="M11 83H53" stroke="${c('steel')}" stroke-width="2"/>
    </g>
    <g transform="translate(64,128)">
      <rect width="64" height="48" rx="5" fill="${c('teal')}"/>
      <text x="32" y="20" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${c('white')}">영업중</text>
      <text x="32" y="37" text-anchor="middle" font-family="sans-serif" font-size="10" fill="${c('ivory')}">06–24</text>
    </g>
    <g transform="translate(64,176)">
      <rect width="64" height="32" rx="4" fill="${c('navy')}"/>
      <text x="32" y="23" text-anchor="middle" font-family="sans-serif" font-size="22" fill="${c('ivory')}">12-3</text>
    </g>
    <g transform="translate(128,128)">
      <rect width="64" height="128" rx="4" fill="${c('navy')}"/>
      <text x="32" y="22" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="19" fill="${c('mint')}">EV</text>
      <path d="M33 29L22 49H32L27 65L44 42H33Z" fill="${c('butter')}"/>
      <text x="32" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${c('ivory')}">급속충전</text>
      <text x="32" y="106" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${c('mint')}">잠시 쉬어요</text>
    </g>
    <g transform="translate(192,128)">
      <rect width="64" height="64" rx="3" fill="${c('cream')}"/>
      <text x="32" y="24" text-anchor="middle" font-family="sans-serif" font-size="19" fill="${c('navy')}">01</text>
      <path d="M34 30L24 46H32L28 59L42 41H34Z" fill="${c('teal')}"/>
      <rect y="64" width="64" height="32" fill="${c('navy')}"/>
      <text x="32" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${c('ivory')}">EV 충전</text>
    </g>
    <g transform="translate(0,224)">
      <rect width="64" height="32" fill="${c('ivory')}"/>
      <text x="32" y="23" text-anchor="middle" font-family="sans-serif" font-size="22" fill="${c('navy')}">EV 01</text>
    </g>
    <g transform="translate(64,208)">
      <rect width="64" height="48" fill="${c('mint')}"/>
      <text x="32" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${c('navy')}">분리수거</text>
    </g>
    <g transform="translate(192,224)">
      <rect width="64" height="32" fill="${c('navy')}"/>
      <path d="M1 8H63M1 16H63M1 24H63M16 0V32M32 0V32M48 0V32" stroke="${c('sky')}" stroke-width=".7"/>
    </g>
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [];
  const color = (name, p) => materials.push({ name, color: rgb(p) }) - 1;
  const tex = async (name, promise) => {
    textures.push(await promise);
    return materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const WALL = await tex('Warm mineral render', plasterTexture(P.ivory, { size: 128 }));
  const PAVING = await tex('Jointed concrete', concreteTexture(P.warmGrey, { size: 128, joint: 0.5 }));
  const GLASS = await tex('Opaque sky and curtain glass', glassTexture({ tint: P.sky, size: 128 }));
  const WOOD = await tex('Oak bench and door trim', woodTexture('oak', { size: 128 }));
  const ART = await tex('Lounge rooms and neighbourhood details', drawing(atlasSvg(), 256, 256));
  const SIGN = await tex('Korean EV lounge sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="9" fill="${ink('charcoal')}"/>
    <rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="${ink('mint')}" stroke-width="3"/>
    <text x="256" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${ink('mint')}">자율주행 EV</text>
    <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" fill="${ink('ivory')}">스마트 충전 라운지</text>
  </svg>`, 512, 128));
  const MINT = color('Soft mint powdercoat', P.mint);
  const TEAL = color('Quiet teal trim', P.teal);
  const NAVY = color('Slate blue enamel', P.navy);
  const DARK = color('Charcoal rubber and recesses', P.charcoal);
  const CREAM = color('Cream ceramic and trim', P.cream);
  const WHITE = color('Warm white metal', P.white);
  const STEEL = color('Brushed steel', P.steel);
  const BUTTER = color('Warm lamps and reflectors', P.butter);
  const CLAY = color('Terracotta planters', P.clay);
  const SAGE = color('Sage foliage', P.sage);

  const art = (rect, x, y, z, w, h, face = '+z') => {
    const [u, v, a, b] = rect;
    const p = decal(ART, x, y, z, w, h, face);
    p.uvs = [u / 256, (v + b) / 256, (u + a) / 256, (v + b) / 256,
      (u + a) / 256, v / 256, u / 256, v / 256];
    return p;
  };
  const roomArt = [0, 0, 128, 128], coffeeArt = [128, 0, 128, 128];
  const framedWindow = (face, x, y, z, w, h, scene) => {
    const axis = face.endsWith('z') ? 'z' : 'x';
    const s = face.startsWith('-') ? -1 : 1;
    const block = (m, across, yy, out, ww, hh, dd) => axis === 'z'
      ? box(m, x + across, y + yy, z + s * out, ww, hh, dd)
      : box(m, x + s * out, y + yy, z + across, dd, hh, ww);
    block(NAVY, 0, 0, 0.025, w + 0.12, h + 0.12, 0.07);
    const px = x + (axis === 'x' ? s * 0.065 : 0), pz = z + (axis === 'z' ? s * 0.065 : 0);
    if (scene) art(scene, px, y, pz, w, h, face);
    else decal(GLASS, px, y, pz, w, h, face);
    block(WHITE, 0, 0, 0.079, 0.035, h, 0.035);
    block(CREAM, 0, -h / 2 - 0.075, 0.08, w + 0.23, 0.09, 0.22);
    block(WHITE, 0, h / 2 + 0.045, 0.05, w + 0.15, 0.045, 0.09);
  };
  const link = (m, a, b, radius = 0.025) => {
    const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v), mid = a.map((n, i) => (n + b[i]) / 2);
    const part = cylinder(m, ...mid, radius, len, tube);
    transform(part, { rotX: Math.asin(v[2] / len) * 180 / Math.PI,
      rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI, about: mid });
  };
  const plant = (x, z, r = 0.16) => {
    cylinder(CLAY, x, 0.44, z, r, 0.32, tube);
    cylinder(CREAM, x, 0.59, z, r + 0.018, 0.055, tube);
    cylinder(DARK, x, 0.62, z, r - 0.025, 0.015, tube);
    box(WOOD, x, 0.77, z, 0.035, 0.3, 0.035);
    for (const [dx, dy, dz] of [[0, 0.96, 0], [-0.07, 0.86, 0.04], [0.08, 0.9, -0.025]]) {
      roundedBox(SAGE, x + dx, dy, z + dz, r * 1.25, 0.24, r * 1.15, 0.075, soft);
    }
  };

  // Exact catalogue footprint. Its kerb and raised pad retain the original base.
  box(PAVING, 0, 0.075, 0, row.w, 0.15, row.d, { uv: 1.4 });
  box(PAVING, 0, 0.215, 0, 4.98, 0.13, 4.58, { uv: 1.4 });
  box(TEAL, 0, 0.19, 2.355, 1.14, 0.08, 0.09);
  box(PAVING, 0, 0.24, 2.28, 1.2, 0.08, 0.24);

  // Same 2.96 x 3.26 main block. A slightly taller ground floor fits a usable door.
  box(WALL, -0.8, 1.86, -0.15, 2.96, 3.16, 3.26, { uv: 1.4, res: 0.75 });
  box(NAVY, -0.8, 0.46, -0.15, 3.04, 0.36, 3.34);
  box(TEAL, -0.8, 2.13, -0.15, 3.04, 0.095, 3.34);
  box(MINT, -0.8, 2.215, -0.15, 3.04, 0.075, 3.34);
  roundedBox(NAVY, -0.8, 3.475, -0.15, 3.18, 0.15, 3.48, 0.035, soft);
  box(DARK, -0.8, 3.565, -0.15, 3.02, 0.045, 3.32);
  for (const x of [-2.23, 0.63]) box(CREAM, x, 1.36, 1.501, 0.085, 1.45, 0.065);

  framedWindow('+z', -1.58, 1.42, 1.49, 1.02, 1.08, roomArt);
  for (const x of [-1.78, 0.05]) framedWindow('+z', x, 3.125, 1.49, 0.65, 0.45);
  for (const z of [-1.04, 0.35]) framedWindow('-x', -2.285, 1.44, z, 0.76, 0.86, z < 0 ? coffeeArt : roomArt);
  framedWindow('+x', 0.685, 1.46, -0.15, 0.88, 0.93, coffeeArt);
  framedWindow('+x', 0.685, 2.94, -0.25, 1.3, 0.63);
  box(WHITE, 0.769, 2.94, -0.58, 0.035, 0.63, 0.035);
  box(WHITE, 0.769, 2.94, 0.08, 0.035, 0.63, 0.035);
  for (const x of [-1.7, 0.02]) framedWindow('-z', x, 2.92, -1.785, 0.71, 0.57);
  framedWindow('-z', -1.63, 1.43, -1.785, 0.86, 0.83, roomArt);

  // Glazed vestibule places the door precisely on the catalogue entrance plane.
  for (const x of [-0.52, 0.52]) {
    box(NAVY, x, 1.24, 1.94, 0.065, 1.92, 0.92);
    decal(GLASS, x + Math.sign(x) * 0.034, 1.24, 1.94, 0.79, 1.68, x < 0 ? '-x' : '+x');
    box(CREAM, x, 0.38, 1.94, 0.085, 0.18, 0.92);
  }
  box(NAVY, 0, 1.23, 2.31, 1.05, 1.9, 0.08);
  for (const x of [-0.5, 0.5]) box(WHITE, x, 1.23, 2.35, 0.05, 1.9, 0.1);
  box(WHITE, 0, 2.155, 2.35, 1.05, 0.05, 0.1);
  decal(GLASS, 0, 1.23, 2.355, 0.88, 1.72, '+z');
  box(WHITE, 0, 0.49, 2.359, 0.9, 0.13, 0.008);
  // Physical push bar projects from the recessed leaf to the entrance plane.
  for (const x of [-0.28, 0.28]) box(STEEL, x, 1.18, 2.37, 0.045, 0.055, 0.04);
  box(STEEL, 0, 1.18, 2.39, 0.62, 0.045, 0.02);
  art([64, 128, 64, 48], 0.02, 1.66, 2.36, 0.35, 0.265);
  roundedBox(MINT, 0, 2.235, 1.94, 1.29, 0.13, 0.92, 0.025, soft);
  box(TEAL, 0, 2.155, 2.37, 1.25, 0.055, 0.06);
  box(BUTTER, 0, 2.157, 2.13, 0.48, 0.025, 0.13);
  box(DARK, -0.8, 2.51, 1.56, 2.98, 0.55, 0.1);
  decal(SIGN, -0.8, 2.51, 1.616, 2.91, 0.53, '+z');
  // Address plate is on the exposed cheek of the entrance, next to the door.
  box(NAVY, 0.62, 1.96, 2.35, 0.22, 0.13, 0.07);
  art([64, 176, 64, 32], 0.62, 1.96, 2.39, 0.2, 0.1);
  for (const x of [-1.93, 0.32]) {
    box(NAVY, x, 2.81, 1.6, 0.07, 0.08, 0.17);
    box(BUTTER, x, 2.776, 1.66, 0.16, 0.025, 0.12);
  }

  // Familiar rooftop cylinder with four mint bars, lid, and warning beacon.
  cylinder(NAVY, -1.32, 4.49, -0.15, 0.59, 1.81, { ...tube, seg: 12, res: 0.6 });
  for (const y of [3.65, 5.36]) cylinder(CREAM, -1.32, y, -0.15, 0.615, 0.07, { ...tube, seg: 12 });
  for (const y of [3.9, 4.3, 4.7, 5.1]) roundedBox(MINT, -1.32, y, 0.432, 0.69, 0.245, 0.14, 0.025, soft);
  cylinder(STEEL, -1.32, 5.54, -0.15, 0.27, 0.29, tube);
  cylinder(WHITE, -1.32, 5.71, -0.15, 0.3, 0.05, tube);
  cylinder(BUTTER, -1.32, 5.785, -0.15, 0.19, 0.11, tube);
  cylinder(NAVY, -0.03, 3.91, -0.15, 0.2, 0.65, tube);
  roundedBox(CREAM, -0.03, 4.56, -0.15, 0.67, 0.69, 0.55, 0.025, soft);
  box(MINT, -0.03, 4.94, -0.15, 0.84, 0.08, 0.65);
  for (const x of [-0.23, 0.17]) {
    cylinder(STEEL, x, 5.255, -0.15, 0.075, 0.55, tube);
    cylinder(DARK, x, 5.536, -0.15, 0.056, 0.012, tube);
  }
  box(BUTTER, -0.03, 4.58, 0.135, 0.19, 0.32, 0.025);
  for (let i = 0; i < 4; i++) box(STEEL, 0.314, 4.43 + i * 0.08, -0.15, 0.025, 0.028, 0.36);
  for (const z of [-1.35, 1.02]) box(STEEL, -0.7, 3.61, z, 2.53, 0.025, 0.045);
  cylinder(STEEL, 0.32, 3.74, -1.32, 0.12, 0.3, tube);
  cylinder(NAVY, 0.32, 3.91, -1.32, 0.2, 0.055, tube);

  // Canopy is in its original right-rear position, with a legible solar roof.
  for (const z of [-1.42, 0.54]) {
    box(STEEL, 2.22, 1.3, z, 0.12, 2.04, 0.12);
    box(NAVY, 2.22, 0.36, z, 0.21, 0.16, 0.21);
    box(TEAL, 1.48, 2.29, z, 1.6, 0.1, 0.09);
  }
  roundedBox(WHITE, 1.61, 2.365, -0.44, 1.52, 0.12, 2.31, 0.025, soft);
  box(NAVY, 1.61, 2.44, -0.44, 1.41, 0.055, 2.19);
  for (const x of [1.265, 1.955]) for (const z of [-0.98, 0.1]) {
    art([192, 224, 64, 32], x, 2.471, z, 0.65, 1.02, 'up');
  }
  box(BUTTER, 1.61, 2.296, 0.35, 0.72, 0.025, 0.12);
  art([192, 128, 64, 64], 2.22, 1.91, 0.607, 0.16, 0.16);
  box(NAVY, 1.61, 2.245, 0.742, 0.96, 0.24, 0.05);
  art([192, 192, 64, 32], 1.61, 2.245, 0.77, 0.91, 0.205);
  box(MINT, 1.6, 0.293, 0.9, 1.14, 0.025, 1.92);
  for (const x of [1.04, 2.16]) box(WHITE, x, 0.31, 0.9, 0.035, 0.018, 1.92);
  box(WHITE, 1.6, 0.31, 1.84, 1.12, 0.018, 0.035);
  box(NAVY, 1.6, 0.37, -0.02, 0.69, 0.14, 0.12);

  // Charge pedestal, display, card reader, dock, and a connected flexible cable.
  roundedBox(CREAM, 1.61, 1.05, -1.1, 0.47, 1.54, 0.34, 0.045, soft);
  box(TEAL, 1.61, 0.43, -1.1, 0.5, 0.3, 0.37);
  box(MINT, 1.61, 1.79, -1.1, 0.41, 0.04, 0.35);
  art([0, 128, 64, 96], 1.61, 1.37, -0.925, 0.34, 0.51);
  box(NAVY, 1.61, 0.98, -0.919, 0.11, 0.12, 0.025);
  cylinder(BUTTER, 1.73, 1.02, -0.896, 0.025, 0.025, { ...tube, axis: 'z' });
  for (const x of [1.12, 2.22]) {
    cylinder(NAVY, x, 0.325, -0.67, 0.085, 0.09, tube);
    cylinder(BUTTER, x, 0.595, -0.67, 0.045, 0.54, tube);
    cylinder(NAVY, x, 0.745, -0.67, 0.047, 0.07, tube);
  }
  const cable = [[1.86, 1.47, -0.96], [2.04, 1.22, -0.79], [2.08, 0.68, -0.58],
    [1.99, 0.49, -0.29], [1.98, 0.61, 0.05], [1.98, 0.72, 0.3]];
  for (let i = 1; i < cable.length; i++) link(DARK, cable[i - 1], cable[i], 0.027);
  box(TEAL, 1.98, 0.73, 0.32, 0.1, 0.09, 0.14);

  // Small autonomous EV: real wheels, reflective glazing, lamps, lidar, no logo.
  roundedBox(CREAM, 1.56, 0.625, 0.94, 0.86, 0.32, 1.47, 0.07, soft);
  roundedBox(MINT, 1.56, 0.77, 0.94, 0.83, 0.12, 1.4, 0.035, soft);
  roundedBox(NAVY, 1.56, 0.96, 0.83, 0.7, 0.3, 0.76, 0.045, soft);
  decal(GLASS, 1.56, 0.96, 1.214, 0.61, 0.23, '+z');
  decal(GLASS, 1.916, 0.96, 0.83, 0.63, 0.23, '+x');
  box(CREAM, 1.56, 1.126, 0.82, 0.65, 0.045, 0.67);
  cylinder(STEEL, 1.56, 1.18, 0.83, 0.083, 0.08, tube);
  cylinder(TEAL, 1.56, 1.23, 0.83, 0.07, 0.025, tube);
  for (const x of [1.11, 2.01]) for (const z of [0.42, 1.39]) {
    cylinder(DARK, x, 0.445, z, 0.15, 0.09, { ...tube, seg: 10, axis: 'x' });
    cylinder(STEEL, x + (x > 1.5 ? 0.047 : -0.047), 0.445, z, 0.075, 0.012, { ...tube, axis: 'x' });
  }
  box(NAVY, 1.56, 0.57, 1.681, 0.63, 0.105, 0.025);
  for (const x of [1.27, 1.85]) box(BUTTER, x, 0.71, 1.683, 0.13, 0.07, 0.025);
  art([0, 224, 64, 32], 1.56, 0.579, 1.697, 0.26, 0.1);
  box(STEEL, 1.92, 0.8, 0.89, 0.02, 0.028, 0.16);

  // Street furniture: oak bench, planters, a small charging information board.
  for (const x of [-2.01, -1.25]) {
    box(NAVY, x, 0.48, 1.99, 0.065, 0.4, 0.32);
    box(NAVY, x, 0.77, 1.85, 0.045, 0.55, 0.045);
  }
  for (const z of [1.88, 2.01, 2.14]) box(WOOD, -1.63, 0.69, z, 1.1, 0.06, 0.105);
  for (const y of [0.86, 1.01]) box(WOOD, -1.63, y, 1.85, 1.1, 0.115, 0.045);
  plant(-2.29, 2.03, 0.145);
  plant(0.77, 2.1, 0.14);
  for (const x of [0.73, 0.98]) box(WOOD, x, 0.66, 1.4, 0.035, 0.76, 0.035);
  box(WOOD, 0.855, 0.77, 1.42, 0.38, 0.74, 0.075);
  art([128, 128, 64, 128], 0.855, 0.77, 1.462, 0.32, 0.65);

  // Back service details are finished too: AC, louvers, brackets, bins and pipe.
  for (const x of [-0.77, -0.19]) {
    box(STEEL, x, 0.78, -1.97, 0.05, 0.08, 0.43);
    box(STEEL, x, 0.94, -1.81, 0.05, 0.35, 0.06);
  }
  roundedBox(CREAM, -0.48, 1.08, -1.99, 0.89, 0.52, 0.34, 0.025, soft);
  cylinder(NAVY, -0.62, 1.09, -2.167, 0.19, 0.02, { ...tube, seg: 12, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(STEEL, -0.62, 1.09 + i * 0.06, -2.182, 0.35, 0.018, 0.018);
  for (let i = 0; i < 4; i++) box(STEEL, -0.17, 0.95 + i * 0.075, -2.17, 0.12, 0.025, 0.02);
  link(CREAM, [-0.05, 1.04, -1.99], [0.12, 0.77, -1.81], 0.035);
  cylinder(STEEL, -2.34, 1.91, -1.65, 0.044, 3.25, tube);
  cylinder(STEEL, -0.8, 3.46, -1.92, 0.05, 3.14, { ...tube, axis: 'x' });
  link(STEEL, [-2.34, 3.47, -1.65], [-2.34, 3.47, -1.92], 0.044);
  for (const y of [0.65, 1.8, 3.17]) box(NAVY, -2.34, y, -1.65, 0.11, 0.045, 0.11);
  link(STEEL, [-2.34, 0.29, -1.65], [-2.43, 0.29, -1.94], 0.044);
  for (const [x, m] of [[-2.02, MINT], [-1.53, CREAM]]) {
    box(m, x, 0.57, -2.04, 0.38, 0.58, 0.35);
    roundedBox(NAVY, x, 0.885, -2.04, 0.42, 0.06, 0.39, 0.018, soft);
    box(DARK, x, 0.79, -2.224, 0.2, 0.055, 0.025);
    art([64, 208, 64, 48], x, 0.58, -2.222, 0.3, 0.225, '-z');
  }
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.4 } };
}
