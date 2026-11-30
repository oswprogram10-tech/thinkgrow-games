// A timber-framed neighbourhood workshop, its lumber yard, and the original roof's saw-and-mallet landmark.
// The entry is centred on +z; the whole composition stays inside the catalog footprint.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const FONT = 'WenQuanYi Zen Hei';
const soft = { seg: 1, res: 10 };

function cell(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect, a = u / 512, b = v / 256, c = (u + rw) / 512, d = (v + rh) / 256;
  p.uvs = [a, d, c, d, c, b, a, b];
  return p;
}

function placed(x, y, z, turn, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: turn, move: [x, y, z] });
}

function rod(mat, a, b, width = 0.045) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(mat, 0, 0, 0, width, Math.hypot(dx, dy, dz), width);
  transform(p, {
    rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
  return p;
}

// A closed, toothed annulus: the roof emblem has a real opening and a thin metal edge.
function saw(mat, x, y, z) {
  const positions = [], normals = [], uvs = [], indices = [], n = 32, inner = 0.245, thick = 0.13;
  const at = (r, i, dz) => [x + r * Math.cos(i * Math.PI * 2 / n), y + r * Math.sin(i * Math.PI * 2 / n), z + dz];
  const radius = i => i % 2 ? 0.775 : 0.84;
  const quad = (corners, normal) => {
    const base = positions.length / 3;
    for (let i = 0; i < 4; i++) { positions.push(...corners[i]); normals.push(...normal); uvs.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = at(radius(i), i, thick / 2), b = at(radius(j), j, thick / 2);
    const c = at(inner, j, thick / 2), d = at(inner, i, thick / 2);
    const am = at(radius(i), i, -thick / 2), bm = at(radius(j), j, -thick / 2);
    const cm = at(inner, j, -thick / 2), dm = at(inner, i, -thick / 2);
    quad([a, b, c, d], [0, 0, 1]); quad([bm, am, dm, cm], [0, 0, -1]);
    const nx = b[1] - a[1], ny = a[0] - b[0], len = Math.hypot(nx, ny);
    quad([am, bm, b, a], [nx / len, ny / len, 0]);
    const angle = (i + 0.5) * Math.PI * 2 / n;
    quad([d, c, cm, dm], [-Math.cos(angle), -Math.sin(angle), 0]);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - 0.84, y - 0.84, z - thick / 2], max: [x + 0.84, y + 0.84, z + thick / 2] } });
}

function hopper(mat, x, y, z, bottom, top, h) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 10;
  const slope = (top - bottom) / h, len = Math.hypot(1, slope);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, start = positions.length / 3;
    const n = [Math.cos((a + b) / 2) / len, -slope / len, Math.sin((a + b) / 2) / len];
    for (const [angle, radius, yy, uu, vv] of [[a, bottom, -h / 2, i / seg, 0], [a, top, h / 2, i / seg, 1], [b, top, h / 2, (i + 1) / seg, 1], [b, bottom, -h / 2, (i + 1) / seg, 0]]) {
      positions.push(x + Math.cos(angle) * radius, y + yy, z + Math.sin(angle) * radius);
      normals.push(...n); uvs.push(uu, vv);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  for (const sign of [-1, 1]) {
    const radius = sign > 0 ? top : bottom, start = positions.length / 3;
    positions.push(x, y + sign * h / 2, z); normals.push(0, sign, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i <= seg; i++) {
      const angle = i / seg * Math.PI * 2;
      positions.push(x + Math.cos(angle) * radius, y + sign * h / 2, z + Math.sin(angle) * radius);
      normals.push(0, sign, 0); uvs.push(0.5 + Math.cos(angle) / 2, 0.5 + Math.sin(angle) / 2);
    }
    for (let i = 0; i < seg; i++) indices.push(...(sign > 0 ? [start, start + i + 2, start + i + 1] : [start, start + i + 1, start + i + 2]));
  }
  const r = Math.max(bottom, top);
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - r, y - h / 2, z - r], max: [x + r, y + h / 2, z + r] } });
}

async function signAtlas() {
  const cream = css(P.cream), dark = css(WOODS.walnut.base, 0.55), teal = css(P.teal, 0.66), brass = css(P.brass);
  const text = (x, y, size, value, fill = dark, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <rect x="5" y="5" width="502" height="102" rx="7" fill="${cream}" stroke="${brass}" stroke-width="4"/>
    <path d="M29 67V35h44v32M24 33h54M37 39v26M63 39v26" fill="none" stroke="${dark}" stroke-width="4"/>
    ${text(283, 52, 49, '목공소', dark, 'font-weight="bold"')}
    ${text(283, 91, 27, '전통 가구 제작 아틀리에', dark, 'font-weight="bold"')}
    <rect x="3" y="115" width="122" height="58" rx="6" fill="${teal}"/>
    ${text(64, 154, 28, '영업중', cream)}
    <rect x="131" y="115" width="90" height="58" rx="5" fill="${css(P.navy)}"/>
    ${text(176, 155, 30, '12-3', cream)}
    <rect x="228" y="116" width="280" height="56" rx="4" fill="${teal}"/>
    ${text(368, 153, 26, '맞춤 가구 · 수리', cream)}
    <rect x="1" y="177" width="62" height="78" rx="3" fill="${teal}"/>
    <rect x="4" y="180" width="56" height="72" rx="2" fill="none" stroke="${brass}"/>
    ${text(32, 196, 12, '맞춤가구', cream, 'font-weight="bold"')}
    ${text(32, 214, 12, '목공수업', cream)}
    <path d="M14 231h36m-30 1v14m24-14v14m-24-5h24" fill="none" stroke="${cream}" stroke-width="3"/>
    <rect x="65" y="177" width="126" height="78" rx="3" fill="${teal}"/>
    ${text(128, 209, 18, '소반 · 반닫이', cream)}
    ${text(128, 237, 18, '의자 · 수리', cream)}
    <rect x="195" y="179" width="186" height="74" rx="5" fill="${dark}"/>
    ${text(288, 209, 21, '손으로 빚는 나무', cream)}
    ${text(288, 236, 17, '동네 목공 아틀리에', brass)}
    <rect x="387" y="179" width="122" height="74" rx="5" fill="${css(P.sage)}"/>
    ${text(448, 208, 22, '목재', dark)}${text(448, 237, 20, '수거함', dark)}
  </svg>`, 512, 256);
}

async function workshopScene() {
  const oak = css(WOODS.oak.base), walnut = css(WOODS.walnut.base), dark = css(WOODS.walnut.base, 0.6);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.cream, 0.75)}"/>
    <rect y="177" width="256" height="79" fill="${css(P.sand, 0.8)}"/>
    <path d="M0 215h256M60 177l-24 79m99-79 8 79m64-79 45 79" stroke="${css(P.warmGrey)}" stroke-width="2"/>
    <rect x="11" y="16" width="234" height="108" rx="3" fill="${css(P.sand)}"/>
    <path d="M11 44h234M11 71h234M11 99h234" stroke="${css(WOODS.oak.base, 0.8)}" stroke-width="2"/>
    <rect x="21" y="106" width="212" height="10" fill="${dark}"/>
    <path d="M33 31v45m23-41v41m30-41v47m31-48v46m29-41v44" stroke="${walnut}" stroke-width="7"/>
    <path d="M23 32h22m4 5h21m7 0h18m11-2h20m11 5h20" stroke="${css(P.steel)}" stroke-width="10"/>
    <rect x="167" y="40" width="48" height="43" fill="${oak}" stroke="${walnut}" stroke-width="5"/>
    <path d="M191 42v39m-21-20h41" stroke="${dark}" stroke-width="3"/>
    <path d="M127 0v20" stroke="${dark}" stroke-width="4"/><path d="M106 30q21-29 42 0z" fill="${css(P.teal)}"/>
    <ellipse cx="127" cy="32" rx="19" ry="5" fill="${css(P.butter)}"/>
    <rect x="17" y="143" width="107" height="73" rx="3" fill="${walnut}" stroke="${dark}" stroke-width="4"/>
    <rect x="24" y="151" width="93" height="26" fill="${oak}" stroke="${dark}" stroke-width="3"/>
    <path d="M22 189h96M70 146v65" stroke="${dark}" stroke-width="3"/>
    <rect x="58" y="159" width="24" height="10" rx="3" fill="${css(P.brass)}"/>
    <path d="M27 217v13m88-13v13" stroke="${dark}" stroke-width="9"/>
    <rect x="146" y="155" width="100" height="12" rx="3" fill="${oak}"/>
    <path d="M156 166v54m78-54v54m-76-18h75" stroke="${walnut}" stroke-width="8"/>
    <rect x="172" y="141" width="40" height="13" fill="${walnut}"/><rect x="182" y="134" width="18" height="8" fill="${dark}"/>
    <path d="M-10 100L90 0h40L0 133zM86 256L256 86v17L104 256z" fill="${css(P.sky)}" opacity=".19"/>
    <rect x="1" y="1" width="254" height="254" fill="none" stroke="${css(P.sky)}" stroke-width="5" opacity=".65"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise, c) => {
    const texture = textures.push(await promise) - 1;
    M[name] = materials.push({ name, texture, ...(c ? { color: c } : {}) }) - 1;
  };
  await tex('plaster', plasterTexture(P.cream, { size: 256, seed: 191 }));
  await tex('oak', woodTexture('oak', { size: 256, seed: 93, marks: false }));
  M.timber = materials.push({ name: 'walnut-stained structural oak', texture: 1,
    color: [...WOODS.walnut.base.map((v, i) => v * 0.84 / WOODS.oak.base[i]), 1] }) - 1;
  M.pine = materials.push({ name: 'warm pine lumber', texture: 1,
    color: rgb(WOODS.pine.base) }) - 1;
  await tex('roof', roofTexture(P.clay, { size: 256, rows: 7, seed: 113 }));
  await tex('glass', glassTexture({ tint: P.sky, size: 128 }));
  await tex('signs', signAtlas());
  await tex('interior', workshopScene());
  color('stone', P.warmGrey); color('paving', P.sand); color('ivory', P.ivory);
  color('teal', P.teal); color('sage', P.sage); color('leaf', P.teal, 0.68);
  color('steel', P.steel); color('dark', P.charcoal); color('brass', P.brass);
  color('clay', P.clay); color('lamp', P.butter); color('navy', P.navy);
  color('hub', P.charcoal, 0.52); color('blossom', P.blush);

  // The unchanged composition: one gabled workshop on the left, an open timber/furniture yard on the right.
  roundedBox(M.stone, 0, 0.09, 0, row.w, 0.18, row.d, 0.035, soft);
  box(M.paving, 0, 0.205, 0, 5.02, 0.05, 4.38);
  box(M.plaster, -0.69, 1.57, 0.01, 3.28, 2.68, 3.90, { res: 0.95, uv: 2.2 });
  box(M.stone, -0.69, 0.34, 0.01, 3.34, 0.23, 3.96);
  box(M.oak, 1.63, 0.265, -0.05, 1.43, 0.07, 3.83, { uv: 1.6 });
  for (const z of [-1.55, -0.65, 0.25, 1.15]) box(M.timber, 1.63, 0.305, z, 1.42, 0.012, 0.014);
  for (const x of [-2.29, 0.91]) for (const z of [-1.91, 1.93]) box(M.timber, x, 1.61, z, 0.13, 2.62, 0.14, { uv: 1.2 });
  for (const z of [-1.97, 1.99]) {
    box(M.timber, -0.69, 2.86, z, 3.39, 0.13, 0.12);
    box(M.timber, -0.69, 0.76, z, 3.35, 0.075, 0.09);
  }
  for (const x of [-2.36, 0.98]) {
    box(M.timber, x, 1.36, 0.01, 0.075, 0.10, 3.83);
    box(M.timber, x, 2.86, 0.01, 0.10, 0.13, 4.0);
    box(M.timber, x, 1.61, -0.63, 0.10, 2.53, 0.12);
  }

  prism(M.roof, M.plaster, -0.69, 2.94, 0, 3.62, 4.22, 0.86, { ridge: 'z', slab: 0.09, uv: 1.65, res: 1.1 });
  for (const z of [-2.115, 2.115]) {
    rod(M.timber, [-2.50, 2.94, z], [-0.69, 3.80, z], 0.09);
    rod(M.timber, [-0.69, 3.80, z], [1.12, 2.94, z], 0.09);
    box(M.timber, -0.69, 3.36, z, 0.07, 0.83, 0.075);
    for (const x of [-1.04, -0.34]) {
      box(M.dark, x, 3.19, z, 0.41, 0.19, 0.05);
      for (const y of [3.12, 3.19, 3.26]) box(M.oak, x, y, z + Math.sign(z) * 0.028, 0.41, 0.025, 0.035);
    }
  }
  cylinder(M.clay, -0.69, 3.82, 0, 0.065, 4.27, { axis: 'z', seg: 8, res: 10 });
  // Gutters, connected downpipes, and their wall straps.
  for (const x of [-2.49, 1.11]) box(M.clay, x, 2.94, 0, 0.10, 0.11, 4.25);
  for (const x of [-2.40, 1.01]) {
    cylinder(M.steel, x, 1.65, -1.99, 0.042, 2.51, { seg: 8, res: 10 });
    rod(M.steel, [x, 2.90, -1.99], [x + (x < 0 ? -0.08 : 0.08), 2.94, -1.99], 0.07);
    for (const y of [0.59, 1.76, 2.66]) box(M.dark, x, y, -1.99, 0.105, 0.035, 0.105);
    box(M.stone, x, 0.30, -1.99, 0.15, 0.09, 0.17);
  }

  function windowAt(x, y, z, w, h, turn = 0, display = false) {
    placed(x, y, z, turn, () => {
      box(M.timber, 0, 0, -0.018, w + 0.15, h + 0.15, 0.065);
      decal(M.glass, 0, 0, 0.018, w, h, '+z');
      if (display) decal(M.interior, 0, 0, 0.020, w * 0.96, h * 0.95, '+z');
      for (const sx of [-1, 1]) box(M.oak, sx * (w / 2 + 0.018), 0, 0.04, 0.065, h + 0.10, 0.08);
      for (const sy of [-1, 1]) box(M.oak, 0, sy * (h / 2 + 0.018), 0.04, w + 0.10, 0.065, 0.08);
      box(M.oak, 0, 0.04, 0.05, 0.035, h, 0.07);
      box(M.oak, 0, h * 0.19, 0.055, w, 0.035, 0.07);
      box(M.ivory, 0, -h / 2 - 0.10, 0.075, w + 0.25, 0.09, 0.25);
    });
  }
  windowAt(-1.48, 1.71, 1.994, 1.15, 1.12, 0, true);
  windowAt(0.73, 1.69, 1.994, 0.29, 1.05);
  windowAt(0.99, 1.99, -0.13, 1.14, 0.91, 90, true);
  box(M.timber, 1.018, 1.18, -0.13, 0.04, 0.24, 1.17);
  cell(M.signs, 1.040, 1.18, -0.13, 1.10, 0.20, '+x', [224, 112, 288, 64]);
  windowAt(-0.63, 1.98, -1.98, 1.27, 0.90, 180);
  windowAt(-2.37, 1.95, 0.71, 1.00, 0.91, -90);

  // A shallow entrance portal reaches the footprint's +z entrance, with a two-metre joinery door.
  const entryZ = row.entrance.z;
  for (const x of [-0.53, 0.53]) box(M.timber, x, 1.30, entryZ - 0.15, 0.10, 2.10, 0.30);
  box(M.timber, 0, 2.32, entryZ - 0.15, 1.16, 0.13, 0.30);
  box(M.oak, 0, 1.28, entryZ - 0.09, 0.96, 2.00, 0.07);
  for (const x of [-0.32, -0.16, 0, 0.16, 0.32]) box(M.timber, x, 0.91, entryZ - 0.051, 0.012, 1.14, 0.009);
  box(M.timber, 0, 1.82, entryZ - 0.045, 0.75, 0.66, 0.022);
  decal(M.glass, 0, 1.82, entryZ - 0.031, 0.66, 0.55, '+z');
  for (const x of [-0.22, 0, 0.22]) box(M.oak, x, 1.82, entryZ - 0.020, 0.025, 0.57, 0.035);
  box(M.oak, 0, 1.82, entryZ - 0.020, 0.69, 0.025, 0.035);
  box(M.brass, 0.32, 1.19, entryZ - 0.020, 0.045, 0.29, 0.035);
  for (const y of [1.08, 1.30]) box(M.brass, 0.32, y, entryZ - 0.038, 0.05, 0.038, 0.065);
  roundedBox(M.stone, 0, 0.255, entryZ - 0.19, 1.22, 0.09, 0.38, 0.018, soft);
  box(M.paving, 0, 0.193, entryZ - 0.08, 1.42, 0.025, 0.16);
  cell(M.signs, -0.12, 1.40, entryZ - 0.029, 0.31, 0.15, '+z', [0, 112, 128, 64]);
  box(M.navy, -0.71, 2.18, 2.017, 0.29, 0.19, 0.025);
  cell(M.signs, -0.71, 2.18, 2.033, 0.27, 0.18, '+z', [128, 112, 96, 64]);
  box(M.dark, -0.64, 2.41, 2.12, 0.13, 0.08, 0.18);
  roundedBox(M.lamp, -0.64, 2.35, 2.17, 0.14, 0.11, 0.13, 0.018, soft);

  // A broad cream sign and a sage canvas awning over the furniture display.
  roundedBox(M.timber, -0.69, 2.66, 2.035, 3.09, 0.58, 0.15, 0.04, soft);
  cell(M.signs, -0.69, 2.66, 2.112, 2.98, 0.52, '+z', [0, 0, 512, 112]);
  const awning = box(M.sage, -1.48, 2.40, 2.10, 1.41, 0.045, 0.35);
  transform(awning, { rotX: 12, about: [-1.48, 2.40, 2.10] });
  box(M.sage, -1.48, 2.34, 2.258, 1.41, 0.13, 0.035);
  for (const x of [-2.02, -1.75, -1.48, -1.21, -0.94]) {
    const stripe = box(M.ivory, x, 2.424, 2.10, 0.12, 0.003, 0.35);
    transform(stripe, { rotX: 12, about: [-1.48, 2.40, 2.10] });
    box(M.ivory, x, 2.341, 2.278, 0.12, 0.125, 0.004);
  }
  for (const x of [-2.08, -0.88]) rod(M.timber, [x, 2.16, 1.99], [x, 2.36, 2.26], 0.035);

  // Low roof plinth, oversized toothed saw and carpenter's mallet retained from the original silhouette.
  box(M.navy, -0.69, 3.86, -0.08, 1.91, 0.68, 1.24);
  for (const z of [-0.715, 0.555]) box(M.timber, -0.69, 3.86, z, 1.94, 0.065, 0.035);
  roundedBox(M.timber, -0.69, 4.235, -0.08, 2.18, 0.15, 1.49, 0.035, soft);
  cell(M.signs, -0.69, 3.98, 0.557, 1.59, 0.40, '+z', [192, 176, 192, 80]);
  saw(M.steel, -1.03, row.h - 0.84, -0.08);
  cylinder(M.hub, -1.03, 5.02, -0.10, 0.238, 0.08, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.brass, -1.03, 5.02, -0.038, 0.07, 0.035, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.oak, 0.15, 4.99, -0.06, 0.075, 1.38, { seg: 8, res: 10 });
  roundedBox(M.oak, 0.15, 5.43, -0.06, 0.74, 0.45, 0.42, 0.045, soft);
  for (const x of [-0.22, 0.52]) box(M.clay, x, 5.43, -0.06, 0.055, 0.40, 0.37);
  const flashing = box(M.steel, 0.50, 3.258, -1.34, 0.38, 0.025, 0.36);
  transform(flashing, { rotZ: -Math.atan2(0.86, 1.81) * 180 / Math.PI, about: [0.50, 3.258, -1.34] });
  cylinder(M.steel, 0.50, 3.47, -1.34, 0.09, 0.48, { seg: 8, res: 10 });
  cylinder(M.dark, 0.50, 3.72, -1.34, 0.11, 0.045, { seg: 8, res: 10 });
  cylinder(M.steel, 0.50, 3.77, -1.34, 0.15, 0.06, { seg: 8, res: 10 });

  // Stickered lumber stacked on a low storage rack, in the same place as the original outdoor stock.
  for (const x of [1.24, 2.15]) for (const z of [-1.47, -0.55]) box(M.timber, x, 0.44, z, 0.10, 0.28, 0.13);
  for (let i = 0; i < 5; i++) {
    const y = 0.56 + i * 0.19, offset = i % 2 ? 0.045 : 0;
    box(i % 2 ? M.oak : M.pine, 1.70 + offset, y, -1.02, 1.25 - offset, 0.11, 1.34, { uv: 1.4 });
    for (const z of [-1.49, -0.57]) box(M.timber, 1.70, y + 0.08, z, 1.10, 0.05, 0.065);
  }
  for (const z of [-1.42, -0.62]) box(M.teal, 2.36, 0.99, z, 0.024, 1.01, 0.065);
  box(M.timber, 1.16, 1.05, -1.05, 0.07, 1.51, 1.43);
  for (let i = 0; i < 3; i++) {
    const p = box(M.oak, 1.34 + i * 0.17, 1.15, -1.76, 0.13, 1.70 - i * 0.16, 0.09, { uv: 1.4 });
    transform(p, { rotX: -8, about: [1.34 + i * 0.17, 0.30, -1.76] });
  }

  // A sample chair and a brass-fitted Korean bandaji chest make the yard unmistakably a furniture atelier.
  const chairX = 1.65, chairZ = 0.95;
  for (const x of [-0.25, 0.25]) for (const z of [-0.23, 0.23]) box(M.timber, chairX + x, 0.56, chairZ + z, 0.065, 0.52, 0.065);
  roundedBox(M.oak, chairX, 0.85, chairZ, 0.69, 0.10, 0.64, 0.025, soft);
  for (const x of [-0.27, 0.27]) box(M.timber, chairX + x, 1.24, chairZ - 0.24, 0.07, 0.78, 0.075);
  box(M.oak, chairX, 1.60, chairZ - 0.24, 0.63, 0.12, 0.10);
  for (const x of [-0.14, 0, 0.14]) box(M.oak, chairX + x, 1.30, chairZ - 0.24, 0.035, 0.49, 0.045);
  for (const z of [-0.23, 0.23]) box(M.timber, chairX, 0.51, chairZ + z, 0.54, 0.035, 0.045);

  placed(1.83, 0, -0.05, 90, () => {
    box(M.timber, 0, 0.65, 0, 0.95, 0.59, 0.57, { uv: 1.1 });
    roundedBox(M.oak, 0, 0.975, 0, 1.02, 0.08, 0.63, 0.025, soft);
    for (const x of [-0.37, 0.37]) for (const z of [-0.20, 0.20]) box(M.timber, x, 0.33, z, 0.10, 0.10, 0.10);
    box(M.oak, 0, 0.76, 0.289, 0.83, 0.25, 0.025);
    box(M.brass, 0, 0.76, 0.308, 0.15, 0.13, 0.019);
    for (const x of [-0.34, 0.34]) for (const y of [0.51, 0.89]) box(M.brass, x, y, 0.307, 0.09, 0.055, 0.02);
    for (const x of [-0.24, 0.24]) box(M.brass, x, 0.69, 0.31, 0.10, 0.028, 0.026);
  });

  // An A-frame outside the entry, with grounded rear legs and a little hinge.
  placed(1.91, 0.83, 1.79, 0, () => {
    roundedBox(M.timber, 0, 0, 0, 0.64, 0.82, 0.065, 0.025, soft);
    cell(M.signs, 0, 0.02, 0.035, 0.54, 0.65, '+z', [0, 176, 64, 80]);
    for (const x of [-0.25, 0.25]) {
      rod(M.timber, [x, -0.53, 0.12], [x, 0.43, -0.05], 0.06);
      rod(M.timber, [x, -0.53, -0.31], [x, 0.43, -0.05], 0.06);
    }
    box(M.brass, 0, 0.43, -0.05, 0.57, 0.04, 0.08);
  });

  // A small bench under the left display, leaving the central threshold clear.
  roundedBox(M.oak, -1.50, 0.62, 2.04, 0.97, 0.08, 0.34, 0.025, soft);
  for (const x of [-1.87, -1.13]) for (const z of [1.95, 2.13]) box(M.timber, x, 0.41, z, 0.055, 0.35, 0.055);

  function plant(x, z, r = 0.15) {
    cylinder(M.clay, x, 0.35, z, r, 0.25, { seg: 8, res: 10 });
    cylinder(M.clay, x, 0.48, z, r + 0.025, 0.055, { seg: 8, res: 10 });
    cylinder(M.dark, x, 0.505, z, r * 0.84, 0.015, { seg: 8, res: 10 });
    box(M.timber, x, 0.65, z, 0.025, 0.30, 0.025);
    for (let i = 0; i < 5; i++) {
      const angle = i * 137.5 * Math.PI / 180;
      const p = box(i % 2 ? M.leaf : M.sage, x + Math.cos(angle) * 0.075, 0.65 + i * 0.025, z + Math.sin(angle) * 0.075, 0.12, 0.23, 0.08);
      transform(p, { rotZ: i % 2 ? 30 : -32, rotY: i * 137.5, about: [x, 0.65, z] });
    }
  }
  plant(-2.23, 2.00, 0.14); plant(2.20, 1.00, 0.13);
  for (const [x, y, z] of [[-2.29, 0.87, 1.98], [-2.19, 0.92, 2.03], [-2.24, 0.86, 2.08]]) {
    rod(M.leaf, [x, 0.62, z], [x, y, z], 0.018);
    cylinder(M.blossom, x, y, z, 0.052, 0.035, { seg: 6, res: 10 });
    cylinder(M.lamp, x, y + 0.022, z, 0.022, 0.015, { seg: 6, res: 10 });
  }

  // The rear services: AC on brackets, slatted fan grille, recycling bin, and workshop dust extraction.
  for (const x of [-1.91, -1.30]) box(M.dark, x, 1.11, -2.08, 0.045, 0.15, 0.32);
  roundedBox(M.ivory, -1.60, 1.43, -2.10, 0.79, 0.50, 0.26, 0.035, soft);
  cylinder(M.dark, -1.77, 1.43, -2.238, 0.17, 0.018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, -1.77, 1.43, -2.251, 0.07, 0.018, { axis: 'z', seg: 8, res: 10 });
  for (const y of [1.27, 1.35, 1.43, 1.51, 1.59]) box(M.steel, -1.60, y, -2.266, 0.70, 0.018, 0.012);
  rod(M.ivory, [-1.17, 1.43, -2.08], [-1.09, 1.90, -1.97], 0.04);
  box(M.teal, 1.88, 0.59, -1.94, 0.44, 0.58, 0.43);
  roundedBox(M.sage, 1.88, 0.90, -1.94, 0.49, 0.07, 0.47, 0.02, soft);
  cell(M.signs, 1.88, 0.64, -2.159, 0.29, 0.25, '-z', [384, 176, 128, 80]);
  cylinder(M.steel, -2.41, 1.88, -1.03, 0.17, 0.95, { seg: 10, res: 10 });
  cylinder(M.navy, -2.41, 2.39, -1.03, 0.19, 0.07, { seg: 10, res: 10 });
  hopper(M.steel, -2.41, 1.18, -1.03, 0.06, 0.17, 0.45);
  cylinder(M.steel, -2.41, 0.76, -1.03, 0.065, 0.50, { seg: 8, res: 10 });
  roundedBox(M.ivory, -2.41, 0.39, -1.03, 0.30, 0.32, 0.32, 0.04, soft);
  rod(M.steel, [-2.41, 2.29, -1.03], [-2.24, 2.55, -1.03], 0.105);
  for (const y of [1.48, 2.13]) box(M.dark, -2.40, y, -1.03, 0.37, 0.045, 0.36);

  return { materials, textures, bake: { rays: 48, far: 1.10, strength: 0.46 } };
}
