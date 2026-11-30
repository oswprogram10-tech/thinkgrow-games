// The original two-storey workshop, roof robot arm and right-hand driving course.
// A glazed entry gallery connects the recessed workshop to the catalog entrance.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, sidingTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const css = (c) => `rgb(${c.join(',')})`;
const rgb = (c) => [...c.map((v) => v / 255), 1];
const soft = { seg: 1, res: 8 };
const font = 'WenQuanYi Zen Hei';

function patch(mat, x, y, z, w, h, face, rect) {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, a, b] = rect.map((n) => n / 256);
  p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v];
  return p;
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c) => (M[name] = materials.push({ name, color: rgb(c) }) - 1);
  const tex = async (name, t) => {
    textures.push(await t);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await tex('warm rendered walls', plasterTexture(P.cream, { size: 128 }));
  await tex('blue grey upper siding', sidingTexture(P.navy, { size: 128, boards: 7 }));
  await tex('stone paving', concreteTexture(P.steel, { size: 128, joint: 0.5 }));
  await tex('opaque reflected glass', glassTexture({ size: 128, tint: P.sky }));

  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  await tex('Korean makerspace sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="92">
    <rect width="512" height="92" rx="10" fill="${c.ivory}"/>
    <rect x="5" y="5" width="502" height="82" rx="8" fill="none" stroke="${c.teal}" stroke-width="5"/>
    <text x="256" y="61" font-family="${font}" font-size="42" font-weight="bold" text-anchor="middle" fill="${c.navy}">로봇·AI 메이커스페이스</text>
  </svg>`, 512, 92));

  // The opaque workshop views share one small atlas with every street label.
  // Pale reflections are drawn over the equipment, so no alpha is required.
  await tex('workrooms and neighborhood labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <g>
      <rect width="128" height="96" fill="${c.sky}"/>
      <rect x="7" y="12" width="114" height="67" rx="3" fill="${c.cream}"/>
      <path d="M10 26H118M10 39H118" stroke="${c.sand}" stroke-width="2"/>
      <rect x="9" y="68" width="110" height="8" fill="${c.clay}"/>
      <path d="M18 76V93M108 76V93" stroke="${c.navy}" stroke-width="5"/>
      <rect x="18" y="28" width="45" height="40" rx="3" fill="${c.navy}"/>
      <rect x="24" y="33" width="33" height="29" fill="${c.sky}"/>
      <path d="M40 32V48M30 50H50" stroke="${c.steel}" stroke-width="3"/>
      <path d="M33 60L37 49H45L49 60Z" fill="${c.peach}"/>
      <rect x="74" y="43" width="34" height="22" rx="2" fill="${c.charcoal}"/>
      <path d="M80 49L85 53L80 57M90 57H101" stroke="${c.mint}" fill="none" stroke-width="2"/>
      <path d="M91 65V69M72 70H110" stroke="${c.navy}" stroke-width="3"/>
      <rect x="72" y="21" width="10" height="13" fill="${c.mint}"/><rect x="85" y="18" width="10" height="16" fill="${c.peach}"/>
      <path d="M6 5L61 5L6 60M89 5L122 5L122 25L75 72" fill="${c.white}" opacity=".22"/>
      <rect x="1" y="1" width="126" height="94" fill="none" stroke="${c.ivory}" stroke-width="3"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="96" fill="${c.sky}"/>
      <rect x="8" y="12" width="112" height="64" fill="${c.cream}"/>
      <path d="M13 25H115M13 37H115" stroke="${c.sand}" stroke-width="2"/>
      <path d="M20 18V31M31 18V29M99 18V30" stroke="${c.navy}" stroke-width="3"/>
      <rect x="10" y="70" width="108" height="8" fill="${c.clay}"/>
      <path d="M20 78V94M107 78V94" stroke="${c.navy}" stroke-width="5"/>
      <rect x="29" y="48" width="31" height="22" rx="4" fill="${c.mint}"/>
      <rect x="31" y="30" width="27" height="21" rx="5" fill="${c.ivory}" stroke="${c.teal}" stroke-width="2"/>
      <circle cx="39" cy="40" r="3" fill="${c.navy}"/><circle cx="51" cy="40" r="3" fill="${c.navy}"/>
      <path d="M26 51L19 61M63 51L71 61" stroke="${c.teal}" stroke-width="6"/>
      <rect x="82" y="47" width="25" height="23" fill="${c.butter}"/>
      <path d="M88 46V33H105M99 40V57" stroke="${c.navy}" stroke-width="4" fill="none"/>
      <path d="M9 4L50 4L9 49M88 4L121 4L121 20L76 65" fill="${c.white}" opacity=".22"/>
      <rect x="1" y="1" width="126" height="94" fill="none" stroke="${c.ivory}" stroke-width="3"/>
    </g>
    <g transform="translate(0 96)">
      <rect width="64" height="64" fill="${c.navy}"/>
      <path d="M32 7V14" stroke="${c.brass}" stroke-width="3"/><circle cx="32" cy="7" r="3" fill="${c.butter}"/>
      <rect x="9" y="16" width="46" height="36" rx="9" fill="${c.ivory}"/>
      <rect x="16" y="24" width="32" height="16" rx="5" fill="${c.teal}"/>
      <circle cx="24" cy="32" r="3" fill="${c.ivory}"/><circle cx="40" cy="32" r="3" fill="${c.ivory}"/>
      <path d="M26 45H38" stroke="${c.navy}" stroke-width="3"/>
    </g>
    <rect x="64" y="96" width="96" height="48" rx="4" fill="${c.navy}"/>
    <text x="112" y="130" text-anchor="middle" font-size="30" font-family="${font}" fill="${c.ivory}">24-6</text>
    <rect x="160" y="96" width="96" height="48" fill="${c.mint}"/>
    <text x="208" y="116" text-anchor="middle" font-size="14" font-family="${font}" fill="${c.navy}">함께 만들어요</text>
    <text x="208" y="135" text-anchor="middle" font-size="13" font-family="${font}" fill="${c.navy}">10:00 — 18:00</text>
    <rect x="0" y="160" width="128" height="96" rx="5" fill="${c.navy}"/>
    <text x="64" y="184" text-anchor="middle" font-size="17" font-family="${font}" fill="${c.butter}">오늘의 메이킹</text>
    <path d="M13 192H115" stroke="${c.teal}" stroke-width="2"/>
    <text x="64" y="213" text-anchor="middle" font-size="17" font-family="${font}" fill="${c.ivory}">로봇 조립</text>
    <text x="64" y="238" text-anchor="middle" font-size="17" font-family="${font}" fill="${c.mint}">AI 코딩 교실</text>
    <rect x="128" y="144" width="128" height="48" fill="${c.navy}"/>
    <text x="192" y="174" text-anchor="middle" font-size="17" font-family="${font}" fill="${c.ivory}">자율주행 시험장</text>
    <rect x="128" y="192" width="128" height="32" fill="${c.ivory}"/>
    <text x="192" y="215" text-anchor="middle" font-size="20" font-family="${font}" fill="${c.navy}">들어오세요</text>
    <rect x="128" y="224" width="128" height="32" fill="${c.mint}"/>
    <text x="192" y="246" text-anchor="middle" font-size="17" font-family="${font}" fill="${c.navy}">2F AI 연구실</text>
  </svg>`, 256, 256));
  for (const key of ['ivory', 'navy', 'teal', 'mint', 'sky', 'peach', 'clay', 'butter', 'sage', 'charcoal', 'steel', 'brass', 'sand', 'warmGrey']) color(key, P[key]);
  const wall = M['warm rendered walls'], siding = M['blue grey upper siding'], paving = M['stone paving'];
  const glass = M['opaque reflected glass'], art = M['workrooms and neighborhood labels'];
  const b = (key, ...args) => box(M[key], ...args);
  const round = (key, ...args) => roundedBox(M[key], ...args, soft);
  const cy = (key, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(M[key], x, y, z, r, h, { axis, seg, res: 9 });

  // The original 5.2 x 4.9 plot; all street props stay inside its boundary.
  box(paving, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1.3 });
  b('sage', 0, 0.125, 0, 4.98, 0.05, 4.68);
  box(paving, 0, 0.16, 0, 4.72, 0.04, 4.42, { uv: 1.5 });
  b('charcoal', 1.55, 0.19, -0.05, 1.34, 0.035, 3.74);
  for (const x of [0.99, 2.11]) b('butter', x, 0.211, -0.05, 0.04, 0.008, 3.48);
  for (const z of [-1.79, 1.69]) b('butter', 1.55, 0.211, z, 1.16, 0.008, 0.04);
  for (const z of [-1.45, -1.07, -0.69, -0.31, 0.07, 1.37]) b('ivory', 1.55, 0.213, z, 0.035, 0.009, 0.17);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) b((i + j) % 2 ? 'ivory' : 'navy', 1.12 + i * 0.21, 0.2115, 1.07 + j * 0.10, 0.21, 0.008, 0.1);

  // Keep the main building's original outline, storeys and white flat roof.
  box(paving, -0.71, 0.29, -0.57, 2.98, 0.22, 2.58);
  box(wall, -0.71, 1.09, -0.57, 2.86, 1.38, 2.46, { res: 0.75, uv: 1.4 });
  box(siding, -0.71, 2.42, -0.57, 2.86, 1.28, 2.46, { res: 0.7, uv: 1.3 });
  round('clay', -0.71, 1.82, -0.57, 2.98, 0.14, 2.58, 0.025);
  round('ivory', -0.71, 3.15, -0.57, 3.06, 0.18, 2.66, 0.035);
  b('warmGrey', -0.71, 3.244, -0.57, 2.78, 0.008, 2.38);
  // Panel corners and a restrained rendered plinth.
  for (const x of [-2.095, 0.675]) b('ivory', x, 1.1, 0.686, 0.075, 1.3, 0.055);

  function frontWindow(x, y, w, h, rect, z = 0.70) {
    b('navy', x, y, z - 0.011, w + 0.12, h + 0.12, 0.07);
    b('ivory', x, y, z + 0.022, w + 0.06, h + 0.06, 0.05);
    decal(glass, x, y, z + 0.049, w, h, '+z');
    if (rect) patch(art, x, y, z + 0.051, w - 0.04, h - 0.04, '+z', rect);
    b('ivory', x, y, z + 0.058, 0.035, h, 0.035);
    b('sand', x, y - h / 2 - 0.05, z + 0.07, w + 0.18, 0.065, 0.18);
  }
  frontWindow(-1.45, 1.12, 1.02, 0.92, [0, 0, 128, 96]);
  frontWindow(-1.69, 2.29, 0.48, 0.66);
  frontWindow(0.28, 2.29, 0.48, 0.66);
  round('ivory', -0.71, 2.29, 0.72, 0.73, 0.60, 0.21, 0.055);
  patch(art, -0.71, 2.29, 0.828, 0.62, 0.54, '+z', [0, 96, 64, 64]);
  round('teal', -0.71, 2.90, 0.73, 2.98, 0.47, 0.20, 0.035);
  decal(M['Korean makerspace sign'], -0.71, 2.90, 0.834, 2.87, 0.40, '+z');
  // A small striped awning shades the printer display without hiding it.
  for (let i = 0; i < 5; i++) {
    const strip = b(i % 2 ? 'ivory' : 'peach', -1.91 + i * 0.23, 1.69, 0.95, 0.23, 0.045, 0.48);
    transform(strip, { rotX: 12, about: [-1.45, 1.69, 0.95] });
  }
  for (const x of [-1.92, -0.98]) b('navy', x, 1.57, 0.79, 0.035, 0.19, 0.19);

  function sideWindow(face, x, y, z, w, h, rect) {
    const side = face.endsWith('x'), s = face.startsWith('+') ? 1 : -1;
    const slab = (mat, offset, a, ht, dep) => box(mat, x + (side ? s * offset : 0), y, z + (side ? 0 : s * offset), side ? dep : a, ht, side ? a : dep);
    slab(M.navy, 0, w + 0.14, h + 0.14, 0.075);
    slab(M.ivory, 0.034, w + 0.07, h + 0.07, 0.04);
    decal(glass, x + (side ? s * 0.059 : 0), y, z + (side ? 0 : s * 0.059), w, h, face);
    if (rect) patch(art, x + (side ? s * 0.061 : 0), y, z + (side ? 0 : s * 0.061), w - 0.04, h - 0.04, face, rect);
    slab(M.ivory, 0.065, 0.035, h, 0.035);
    box(M.sand, x + (side ? s * 0.065 : 0), y - h / 2 - 0.05, z + (side ? 0 : s * 0.065), side ? 0.18 : w + 0.18, 0.065, side ? w + 0.18 : 0.18);
  }
  sideWindow('+x', 0.73, 1.1, -0.60, 1.24, 0.90, [128, 0, 128, 96]);
  sideWindow('+x', 0.73, 2.40, -0.57, 1.44, 0.65);
  sideWindow('-z', -1.4, 2.39, -1.81, 0.83, 0.68);
  sideWindow('-z', -0.10, 2.39, -1.81, 0.83, 0.68);
  sideWindow('-z', -1.42, 1.13, -1.81, 0.9, 0.83, [128, 0, 128, 96]);
  sideWindow('-x', -2.15, 1.12, -0.45, 1.12, 0.88, [0, 0, 128, 96]);
  sideWindow('-x', -2.15, 2.4, -0.45, 1.12, 0.65);

  // A glazed, flat-roof entry gallery ends at x=0, z=2.45, facing +z.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(paving, ex, 0.225, 1.52, 1.24, 0.09, 1.86);
  round('ivory', ex, 1.98, 1.52, 1.34, 0.12, 1.86, 0.025);
  b('teal', ex, 2.04, 1.52, 1.34, 0.045, 1.86);
  for (const x of [-0.55, 0.55]) {
    b('ivory', x, 1.105, ez - 0.045, 0.09, 1.73, 0.09);
    b('ivory', x, 1.105, 1.12, 0.065, 1.73, 0.07);
    b('navy', x, 1.10, 1.72, 0.05, 1.66, 1.33);
    for (const z of [1.34, 1.97]) {
      decal(glass, x + Math.sign(x) * 0.027, 1.14, z, 0.54, 1.40, x > 0 ? '+x' : '-x');
    }
    b('ivory', x, 1.14, 1.66, 0.075, 1.47, 0.035);
    b('ivory', x, 0.38, 1.69, 0.075, 0.10, 1.40);
  }
  b('navy', ex, 1.10, ez - 0.065, 1.02, 1.71, 0.055);
  decal(glass, ex, 1.10, ez - 0.035, 0.90, 1.60, '+z');
  b('ivory', ex, 0.71, ez - 0.022, 0.94, 0.055, 0.035);
  for (const x of [-0.47, 0.47]) b('ivory', x, 1.10, ez - 0.021, 0.045, 1.65, 0.035);
  b('ivory', ex, 1.93, ez - 0.035, 1.08, 0.07, 0.07);
  for (const x of [ex - 0.27, ex + 0.27]) b('brass', x, 1.01, ez - 0.026, 0.04, 0.04, 0.04);
  b('brass', ex, 1.01, ez - 0.013, 0.63, 0.04, 0.026);
  patch(art, ex - 0.05, 1.40, ez - 0.032, 0.64, 0.32, '+z', [160, 96, 96, 48]);
  patch(art, ex, 2.00, ez + 0.001, 0.91, 0.13, '+z', [128, 192, 128, 32]);
  box(paving, ex, 0.185, ez - 0.095, 1.25, 0.05, 0.19);
  b('sand', ex, 0.244, ez - 0.20, 1.10, 0.027, 0.18);
  b('navy', -0.54, 1.63, ez - 0.041, 0.30, 0.19, 0.07);
  patch(art, -0.54, 1.63, ez - 0.004, 0.28, 0.15, '+z', [64, 96, 96, 48]);
  // A warm porch light, with its short wall bracket.
  b('navy', 0.60, 1.68, ez - 0.11, 0.13, 0.24, 0.12);
  b('butter', 0.60, 1.68, ez - 0.04, 0.09, 0.16, 0.025);

  // The signature roof arm: warm painted links, dark joints, turquoise gripper.
  cy('navy', -1.32, 3.32, -0.57, 0.37, 0.16, 'y', 10);
  cy('clay', -1.32, 3.52, -0.57, 0.29, 0.28, 'y', 10);
  cy('butter', -1.32, 3.68, -0.57, 0.30, 0.06, 'y', 10);
  round('clay', -1.32, 4.23, -0.57, 0.31, 1.12, 0.31, 0.045);
  b('peach', -1.32, 4.23, -0.398, 0.15, 0.83, 0.035);
  for (const y of [3.78, 4.87]) {
    cy('navy', -1.32, y, -0.57, 0.21, 0.40, 'z', 10);
    cy('steel', -1.32, y, -0.355, 0.095, 0.035, 'z', 8);
  }
  round('clay', -0.82, 4.88, -0.57, 1.03, 0.25, 0.27, 0.04);
  b('peach', -0.82, 4.895, -0.421, 0.63, 0.12, 0.025);
  round('navy', -0.27, 4.86, -0.57, 0.25, 0.40, 0.37, 0.03);
  b('teal', -0.27, 4.60, -0.57, 0.20, 0.14, 0.26);
  for (const x of [-0.36, -0.18]) b('mint', x, 4.44, -0.57, 0.05, 0.21, 0.19);
  b('sky', -0.27, 4.43, -0.57, 0.13, 0.15, 0.14);
  // Exact catalog height, matching the original roof antenna.
  cy('brass', -1.32, row.h - 0.27, -0.57, 0.012, 0.54);
  // Original circuit demonstration plinth, beside the robot arm.
  round('teal', 0.12, 3.355, -0.57, 0.79, 0.23, 0.77, 0.035);
  b('butter', 0.12, 3.48, -0.57, 0.61, 0.025, 0.58);
  for (const [x, z] of [[-0.08, -0.76], [0.30, -0.76], [-0.08, -0.38], [0.30, -0.38]]) cy('mint', x, 3.56, z, 0.065, 0.15);
  b('navy', 0.12, 3.525, -0.57, 0.22, 0.08, 0.22);
  // Rear water tank and a small mushroom roof vent, both on visible feet.
  b('navy', -0.18, 3.29, -1.43, 0.52, 0.09, 0.48);
  cy('steel', -0.18, 3.55, -1.43, 0.235, 0.45, 'y', 10);
  cy('navy', -0.18, 3.55, -1.43, 0.239, 0.035, 'y', 10);
  cy('ivory', -0.18, 3.79, -1.43, 0.25, 0.045, 'y', 10);
  b('steel', 0.09, 3.41, -1.43, 0.15, 0.055, 0.055);
  b('steel', 0.15, 3.33, -1.43, 0.055, 0.20, 0.055);
  cy('navy', -1.81, 3.42, -1.43, 0.08, 0.35);
  cy('steel', -1.81, 3.61, -1.43, 0.15, 0.08, 'y', 8);

  // Course gantry and the original six-wheel teaching rover.
  for (const x of [1.02, 2.07]) {
    b('navy', x, 0.25, -0.83, 0.20, 0.08, 0.24);
    round('clay', x, 0.96, -0.83, 0.09, 1.38, 0.11, 0.017);
  }
  round('navy', 1.545, 1.67, -0.83, 1.29, 0.20, 0.19, 0.025);
  patch(art, 1.545, 1.67, -0.732, 1.17, 0.15, '+z', [128, 144, 128, 48]);
  for (const x of [1.06, 2.03]) b('mint', x, 1.47, -0.82, 0.10, 0.10, 0.13);
  const roverStart = allParts().length;
  for (const x of [1.22, 1.82]) for (const z of [0.26, 0.60, 0.94]) {
    cy('charcoal', x, 0.34, z, 0.125, 0.105, 'x', 8);
    cy('butter', x + (x < 1.5 ? -0.058 : 0.058), 0.34, z, 0.066, 0.018, 'x', 8);
  }
  round('ivory', 1.52, 0.52, 0.60, 0.60, 0.29, 0.92, 0.055);
  round('clay', 1.52, 0.735, 0.55, 0.40, 0.14, 0.46, 0.025);
  b('navy', 1.52, 0.82, 0.84, 0.045, 0.36, 0.045);
  round('mint', 1.52, 1.02, 0.84, 0.38, 0.16, 0.19, 0.025);
  for (const x of [1.42, 1.62]) cy('navy', x, 1.02, 0.944, 0.037, 0.024, 'z', 8);
  b('teal', 1.52, 0.50, 1.069, 0.27, 0.075, 0.023);
  // The wheel treads meet the course at y=0.2075.
  for (const part of allParts().slice(roverStart)) transform(part, { move: [0, -0.0075, 0] });

  // Korean neighborhood service details on the back wall.
  round('ivory', -0.12, 1.14, -1.98, 0.78, 0.47, 0.27, 0.035);
  cy('navy', -0.25, 1.14, -2.123, 0.16, 0.018, 'z', 10);
  cy('steel', -0.25, 1.14, -2.14, 0.125, 0.018, 'z', 10);
  for (const y of [1.04, 1.14, 1.24]) b('ivory', -0.25, y, -2.156, 0.30, 0.018, 0.015);
  for (const y of [1.02, 1.10, 1.18, 1.26]) b('warmGrey', 0.12, y, -2.122, 0.17, 0.018, 0.016);
  for (const x of [-0.44, 0.20]) {
    b('navy', x, 0.88, -1.99, 0.045, 0.055, 0.40);
    b('navy', x, 0.98, -1.838, 0.045, 0.25, 0.04);
  }
  cy('ivory', -2.20, 1.73, -1.72, 0.035, 2.98);
  for (const y of [0.53, 1.64, 2.75]) b('navy', -2.19, y, -1.72, 0.14, 0.045, 0.085);
  cy('ivory', -2.20, 0.25, -1.86, 0.035, 0.28, 'z');
  b('ivory', -0.71, 3.12, -1.91, 3.05, 0.075, 0.08);
  // The rear AI classroom has a bracketed flower box, clear of the bins.
  for (const x of [-1.73, -1.07]) b('navy', x, 1.86, -1.87, 0.045, 0.14, 0.24);
  b('clay', -1.40, 1.92, -1.97, 0.95, 0.14, 0.28);
  b('charcoal', -1.40, 1.992, -1.97, 0.85, 0.018, 0.21);
  for (const [x, shade] of [[-1.68, 'peach'], [-1.40, 'butter'], [-1.12, 'peach']]) {
    b('sage', x, 2.05, -1.97, 0.17, 0.13, 0.17);
    b(shade, x, 2.13, -1.97, 0.10, 0.055, 0.10);
  }
  for (const [x, key] of [[-1.60, 'teal'], [-1.02, 'navy']]) {
    round(key, x, 0.43, -2.11, 0.38, 0.49, 0.36, 0.035);
    round('ivory', x, 0.69, -2.11, 0.41, 0.05, 0.40, 0.018);
    b('steel', x, 0.55, -2.295, 0.16, 0.07, 0.02);
  }

  // Small street furniture grouped to keep the entrance clear.
  for (const x of [-2.10, -1.32]) {
    b('navy', x, 0.36, 1.38, 0.055, 0.36, 0.32);
    b('navy', x, 0.62, 1.22, 0.045, 0.48, 0.045);
  }
  for (const z of [1.26, 1.38]) b('sand', -1.71, 0.56, z, 1.08, 0.055, 0.10);
  round('sand', -1.71, 0.56, 1.50, 1.08, 0.055, 0.10, 0.015);
  for (const y of [0.72, 0.84]) round('sand', -1.71, y, 1.22, 1.08, 0.095, 0.055, 0.018);
  // A-frame class notice, leaning faces with feet resting on the paving.
  const board = round('sand', -1.50, 0.66, 2.13, 0.66, 0.87, 0.08, 0.023);
  const note = patch(art, -1.50, 0.66, 2.174, 0.57, 0.74, '+z', [0, 160, 128, 96]);
  for (const p of [board, note]) transform(p, { rotX: -9, about: [-1.50, 0.23, 2.13] });
  for (const x of [-1.77, -1.23]) {
    b('navy', x, 0.23, 2.13, 0.045, 0.10, 0.05);
    const leg = b('navy', x, 0.60, 1.84, 0.035, 0.84, 0.04);
    transform(leg, { rotX: 13, about: [x, 0.18, 1.84] });
  }

  function pot(x, z, size = 1) {
    const floor = 0.18;
    cy('clay', x, floor + 0.13 * size, z, 0.16 * size, 0.26 * size, 'y', 8);
    cy('sand', x, floor + 0.26 * size, z, 0.18 * size, 0.055 * size, 'y', 8);
    cy('charcoal', x, floor + 0.29 * size, z, 0.145 * size, 0.015 * size, 'y', 8);
    for (const [dx, dz, h] of [[0, 0, 0.35], [-0.09, 0.02, 0.25], [0.08, 0.03, 0.29]]) {
      const stem = b('sage', x + dx * size, floor + (0.28 + h / 2) * size, z + dz * size, 0.07 * size, h * size, 0.09 * size);
      transform(stem, { rotZ: dx * 130, about: [x + dx * size, floor + 0.28 * size, z] });
      round('mint', x + dx * size, floor + (0.30 + h) * size, z + dz * size, 0.15 * size, 0.13 * size, 0.15 * size, 0.05 * size);
    }
  }
  pot(-2.16, 0.75, 0.9);
  pot(0.72, 2.02, 0.8);
  pot(-2.13, 2.02, 0.8);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
