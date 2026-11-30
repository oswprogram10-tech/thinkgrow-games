import { box, cylinder, decal, prism } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, sidingTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => (v / 255) ** 2.2), 1];
const FACES = {
  '+z': { r: [1, 0, 0], n: [0, 0, 1], z: true }, '-z': { r: [-1, 0, 0], n: [0, 0, -1], z: true },
  '+x': { r: [0, 0, -1], n: [1, 0, 0], z: false }, '-x': { r: [0, 0, 1], n: [-1, 0, 0], z: false },
};
const T = (x, y, size, color, text, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" text-anchor="middle" ${extra}>${text}</text>`;

function makeAtlas() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <g transform="translate(0,0)"><rect width="512" height="128" rx="14" fill="#fbf4df"/><rect x="5" y="5" width="502" height="118" rx="12" fill="none" stroke="#5d9f99" stroke-width="7"/>
      <circle cx="64" cy="64" r="46" fill="#d9eee1"/><g fill="#d27e6d"><ellipse cx="64" cy="74" rx="19" ry="16"/><circle cx="43" cy="49" r="10"/><circle cx="62" cy="39" r="10"/><circle cx="82" cy="43" r="10"/><circle cx="96" cy="58" r="9"/></g>
      ${T(307, 58, 39, '#426e70', '반려동물 병원', 'font-weight="700"')}${T(307, 101, 25, '#b4675d', '&amp; 놀이터 · 진료')}</g>
    <g transform="translate(0,128)"><rect width="256" height="128" fill="#d8e9e9"/><path d="M0 23 Q70 8 130 24 T256 20 V0 H0Z" fill="#eff6ec"/><rect x="12" y="65" width="232" height="12" rx="4" fill="#bb9b78"/><rect x="12" y="107" width="232" height="10" rx="4" fill="#bb9b78"/>
      ${T(128, 48, 25, '#587b79', '간식 · 용품', 'font-weight="700"')}
      <rect x="30" y="78" width="36" height="28" rx="4" fill="#edc978"/><rect x="36" y="71" width="24" height="8" rx="3" fill="#f8eed5"/><path d="M40 88 Q48 79 56 88 L56 101 H40Z" fill="#b66f5d"/>
      <rect x="83" y="83" width="34" height="23" rx="4" fill="#8dbab1"/><rect x="89" y="76" width="22" height="8" rx="3" fill="#f8eed5"/><circle cx="100" cy="94" r="6" fill="#f7f0df"/>
      <rect x="137" y="76" width="34" height="30" rx="5" fill="#d88773"/><rect x="143" y="70" width="22" height="7" rx="3" fill="#f8eed5"/><path d="M145 91h18" stroke="#fff4d8" stroke-width="4"/>
      <rect x="190" y="81" width="36" height="25" rx="5" fill="#aaa2c4"/><rect x="196" y="74" width="24" height="8" rx="3" fill="#f8eed5"/><circle cx="208" cy="92" r="5" fill="#fff4d8"/></g>
    <g transform="translate(256,128)"><rect width="256" height="128" fill="#eaf1df"/><rect x="11" y="12" width="234" height="104" rx="10" fill="#fff8e8" stroke="#82a989" stroke-width="5"/>
      ${T(128, 55, 30, '#557c62', '멍멍 놀이터', 'font-weight="700"')}${T(128, 88, 18, '#9a6858', '목줄 · 배변봉투 챙기기')}
      <path d="M100 101h56v-19h-56z M108 82l20-18 20 18" fill="#c87e69" stroke="#a86458" stroke-width="3"/><circle cx="119" cy="91" r="3" fill="#fff4d8"/><circle cx="137" cy="91" r="3" fill="#fff4d8"/></g>
    <g transform="translate(0,256)"><rect width="256" height="128" rx="10" fill="#fffaf0" stroke="#76aaa1" stroke-width="5"/>
      ${T(128, 39, 26, '#477c78', '진료 안내', 'font-weight="700"')}${T(128, 72, 18, '#62594e', '월-토 09:00 - 20:00')}${T(128, 99, 18, '#b4675d', '예방접종 · 건강검진')}</g>
    <g transform="translate(256,256)"><circle cx="64" cy="64" r="59" fill="#d9eee1" stroke="#fbf4df" stroke-width="6"/><g fill="#d27e6d"><ellipse cx="64" cy="78" rx="22" ry="18"/><circle cx="39" cy="51" r="12"/><circle cx="61" cy="37" r="12"/><circle cx="84" cy="42" r="11"/><circle cx="101" cy="58" r="10"/></g></g>
    <g transform="translate(384,256)"><rect width="128" height="64" rx="8" fill="#f7e3ae" stroke="#b6885e" stroke-width="4"/>${T(64, 44, 30, '#634e42', '12-7')}</g>
    <g transform="translate(0,384)"><rect width="192" height="96" rx="12" fill="#fffaf0" stroke="#78aaa0" stroke-width="5"/>${T(96, 44, 30, '#527c73', '영업중', 'font-weight="700"')}${T(96, 73, 17, '#b4675d', '어서오세요')}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function facePoint(face, plane, u, y, off = 0) {
  const f = FACES[face];
  return [f.r[0] * u + f.n[0] * (plane + off), y, f.r[2] * u + f.n[2] * (plane + off)];
}
function faceBox(face, mat, plane, u, y, off, w, h, thick, options) {
  const f = FACES[face], p = facePoint(face, plane, u, y, off);
  return box(mat, p[0], p[1], p[2], f.z ? w : thick, h, f.z ? thick : w, options);
}
function faceDecal(face, mat, plane, u, y, off, w, h) {
  const p = facePoint(face, plane, u, y, off);
  return decal(mat, p[0], p[1], p[2], w, h, face);
}
function atlasDecal(face, mat, plane, u, y, off, w, h, [x, top, sw, sh]) {
  const p = faceDecal(face, mat, plane, u, y, off, w, h);
  p.uvs = [x / 512, (top + sh) / 512, (x + sw) / 512, (top + sh) / 512, (x + sw) / 512, top / 512, x / 512, top / 512];
  return p;
}

function window(R, face, plane, u, y, w, h, { display = false, mullion = true } = {}) {
  const I = R.I, f = FACES[face], frame = I.ivory;
  faceDecal(face, I.glass, plane, u, y, 0.018, w, h);
  faceBox(face, frame, plane, u - w / 2 - 0.027, y, 0.035, 0.055, h + 0.12, 0.055);
  faceBox(face, frame, plane, u + w / 2 + 0.027, y, 0.035, 0.055, h + 0.12, 0.055);
  faceBox(face, frame, plane, u, y + h / 2 + 0.027, 0.035, w + 0.11, 0.055, 0.055);
  faceBox(face, frame, plane, u, y - h / 2 - 0.027, 0.035, w + 0.11, 0.055, 0.055);
  faceBox(face, I.teal, plane, u, y - h / 2 - 0.085, 0.075, w + 0.19, 0.065, 0.14);
  if (mullion) {
    faceBox(face, frame, plane, u, y, 0.042, 0.035, h, 0.04);
    faceBox(face, frame, plane, u, y - h * 0.12, 0.042, w, 0.03, 0.04);
  }
  if (display) atlasDecal(face, I.atlas, plane, u, y, 0.058, w * 0.85, h * 0.78, [0, 128, 256, 128]);
  void f;
}

export default async function make(row) {
  const materials = [], textures = [], I = {};
  const color = (key, c) => { I[key] = materials.push({ name: key, color: linear(c) }) - 1; };
  const tex = async (key, recipe) => { textures.push(await recipe); I[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; };

  await tex('lower plaster', plasterTexture(P.cream, { seed: 731, size: 256 }));
  await tex('mint siding', sidingTexture(P.mint, { boards: 9, seed: 733, size: 256 }));
  await tex('clay roof tiles', roofTexture(P.clay, { rows: 11, seed: 735, size: 256 }));
  await tex('opaque window glass', glassTexture({ tint: P.sky, curtain: P.ivory, seed: 737, size: 128 }));
  await tex('stone paving', concreteTexture(P.sand, { joint: 0.55, seed: 739, size: 256 }));
  await tex('clinic and play signs', makeAtlas());

  for (const [key, value] of Object.entries({
    ivory: P.ivory, teal: P.teal, sage: P.sage, green: [136, 176, 126], leaf: [145, 180, 132],
    coral: P.clay, red: [194, 120, 104], dark: P.charcoal, metal: P.steel, brass: P.brass,
    wood: WOODS.oak.base, woodDark: [158, 120, 92], sand: P.sand, blue: P.sky,
    peach: P.peach, butter: P.butter, lilac: P.lilac, white: P.white,
  })) color(key, value);
  const R = { I };
  const { w: W, d: D, h: H } = row;
  const floor = 0.16, bodyX = -0.35, bodyZ = -0.05, bodyW = 3.65, bodyD = 3.75;
  const bodyFront = bodyZ + bodyD / 2, bodyBack = bodyZ - bodyD / 2;
  const roofEave = 3.56, roofRise = 1.09, roofZ = -0.025, roofD = 4.75, roofW = 4.4;

  // A complete, low paved plot keeps the original compact village footprint and gives the dog run a clear edge.
  box(I.sand, 0, floor / 2, 0, W, floor, D, { uv: 2, res: 1.1 });
  box(I.green, 0, floor + 0.012, 0, W - 0.12, 0.024, 0.11);
  box(I.green, 0, floor + 0.012, -D / 2 + 0.06, W - 0.12, 0.024, 0.11);
  box(I.green, -W / 2 + 0.06, floor + 0.012, 0, 0.11, 0.024, D - 0.22);

  // Main two-storey clinic, plinth, floor band and gable roof retain the original silhouette.
  box(I.ivory, bodyX, 0.29, bodyZ, bodyW + 0.12, 0.26, bodyD + 0.12, { uv: 1.4 });
  box(I['lower plaster'], bodyX, 1.19, bodyZ, bodyW, 1.98, bodyD, { uv: 2, res: 1.05 });
  box(I['mint siding'], bodyX, 2.88, bodyZ, bodyW, 1.38, bodyD, { uv: 2, res: 1.05 });
  box(I.ivory, bodyX, 2.2, bodyZ, bodyW + 0.1, 0.1, bodyD + 0.1, { uv: 1.2 });
  box(I.ivory, bodyX, roofEave - 0.045, bodyZ, bodyW + 0.1, 0.09, bodyD + 0.1, { uv: 1.2 });
  prism(I['clay roof tiles'], I['mint siding'], bodyX, roofEave, roofZ, roofW, roofD, roofRise, { ridge: 'x', slab: 0.1, uv: 1.4, res: 0.9 });

  // A tiny roof vent cupola echoes the original roof ornament without raising the catalog height.
  box(I.ivory, bodyX, 4.82, roofZ, 0.4, 0.34, 0.42, { uv: 0.5 });
  prism(I['clay roof tiles'], I.coral, bodyX, 4.99, roofZ, 0.57, 0.55, 0.17, { ridge: 'x', slab: 0.035, uv: 0.6, res: 1 });
  cylinder(I.brass, bodyX, 5.15, roofZ, 0.035, 0.18, { seg: 8, res: 5 });

  // Soft eaves, gutters, and a rain leader at the left corner.
  box(I.ivory, bodyX, 3.53, roofZ + roofD / 2 - 0.025, roofW, 0.07, 0.07);
  box(I.ivory, bodyX, 3.53, roofZ - roofD / 2 + 0.025, roofW, 0.07, 0.07);
  box(I.ivory, bodyX - roofW / 2 + 0.025, 3.53, roofZ, 0.07, 0.07, roofD);
  box(I.ivory, bodyX + roofW / 2 - 0.025, 3.53, roofZ, 0.07, 0.07, roofD);
  cylinder(I.metal, -2.29, 1.83, 1.4, 0.035, 3.35, { seg: 8, caps: false, res: 8 });
  box(I.metal, -2.29, 3.47, 1.4, 0.09, 0.06, 0.09);
  cylinder(I.metal, 1.59, 1.83, -1.55, 0.03, 3.35, { seg: 8, caps: false, res: 8 });

  // Two front windows upstairs and a warmly lit, stocked shop window at street level.
  window(R, '+z', bodyFront, -1.32, 3.18, 0.76, 0.64);
  window(R, '+z', bodyFront, 0.73, 3.18, 0.72, 0.64);
  window(R, '+z', bodyFront, -1.3, 1.22, 0.9, 0.9, { display: true });
  window(R, '+z', bodyFront, 0.93, 1.2, 0.66, 0.86, { display: true });

  // A framed Korean sign above the canopy, plus the clinic badge on the front gable.
  box(I.teal, -0.34, 2.65, bodyFront + 0.065, 2.84, 0.48, 0.12);
  box(I.ivory, -0.34, 2.65, bodyFront + 0.13, 2.72, 0.39, 0.025);
  atlasDecal('+z', I.atlas, bodyFront, -0.34, 2.65, 0.148, 2.67, 0.36, [0, 0, 512, 128]);
  cylinder(I.teal, bodyX, 4.15, roofZ + roofD / 2 + 0.035, 0.34, 0.07, { axis: 'z', seg: 12, bevel: 0.015, res: 4 });
  atlasDecal('+z', I.atlas, roofZ + roofD / 2 + 0.035, bodyX, 4.15, 0.045, 0.44, 0.44, [256, 256, 128, 128]);

  // A short covered entry porch puts the door right at the marked +z entrance.
  for (const sx of [-1, 1]) {
    box(I.ivory, sx * 0.57, 1.18, bodyFront + 0.27, 0.13, 2.08, 0.56);
    box(I.teal, sx * 0.57, 0.33, bodyFront + 0.28, 0.19, 0.11, 0.59);
  }
  box(I.ivory, 0, 2.22, bodyFront + 0.27, 1.26, 0.18, 0.56);
  // Door jamb, blue glazed leaf, push bar, brass handle and a discreet lantern.
  const doorFace = bodyFront + 0.53;
  faceBox('+z', I.ivory, doorFace, -0.5, 1.18, 0.035, 0.08, 2.04, 0.07);
  faceBox('+z', I.ivory, doorFace, 0.5, 1.18, 0.035, 0.08, 2.04, 0.07);
  faceBox('+z', I.ivory, doorFace, 0, 2.2, 0.035, 1.08, 0.08, 0.07);
  faceBox('+z', I.teal, doorFace, 0, 1.12, 0.052, 0.88, 1.82, 0.045);
  faceDecal('+z', I.glass, doorFace, 0, 1.58, 0.078, 0.56, 0.63);
  faceBox('+z', I.ivory, doorFace, 0, 1.12, 0.083, 0.025, 1.78, 0.025);
  faceBox('+z', I.brass, doorFace, 0.31, 1.08, 0.09, 0.035, 0.17, 0.03);
  faceBox('+z', I.brass, doorFace, 0.25, 1.04, 0.09, 0.12, 0.025, 0.025);
  faceBox('+z', I.ivory, doorFace, 0, floor + 0.06, 0.085, 1.12, 0.08, 0.15);
  // Door threshold and two shallow steps lead to the paved street edge without extending beyond the plot.
  box(I.sand, 0, floor + 0.065, 2.32, 1.22, 0.09, 0.16, { uv: 0.5 });
  box(I.sand, 0, 0.205, 2.18, 1.28, 0.09, 0.24, { uv: 0.5 });
  box(I.sand, 0, 0.18, 2.0, 1.42, 0.04, 0.28, { uv: 0.5 });
  // Canopy with a teal fascia and a warm pair of underside lights.
  box(I.ivory, 0, 2.45, bodyFront + 0.36, 1.78, 0.11, 0.42);
  box(I.teal, 0, 2.39, bodyFront + 0.55, 1.78, 0.08, 0.045);
  for (const sx of [-0.55, 0.55]) box(I.butter, sx, 2.38, bodyFront + 0.31, 0.12, 0.025, 0.12);
  faceBox('+z', I.dark, doorFace, 0.7, 2.06, 0.045, 0.07, 0.14, 0.07);
  faceBox('+z', I.butter, doorFace, 0.7, 2.06, 0.087, 0.09, 0.11, 0.035);
  atlasDecal('+z', I.atlas, bodyFront, 1.08, 2.0, 0.06, 0.34, 0.19, [0, 384, 192, 96]);
  atlasDecal('+z', I.atlas, bodyFront, 0.93, 0.55, 0.06, 0.43, 0.22, [384, 256, 128, 64]);

  // Left side clinic windows, bracket-mounted AC and simple vent grilles.
  window(R, '-x', -2.175, 0.05, 1.28, 0.78, 0.78);
  window(R, '-x', -2.175, -0.9, 3.02, 0.68, 0.57);
  faceBox('-x', I.ivory, -2.175, 0.83, 2.67, 0.16, 0.58, 0.39, 0.24);
  faceBox('-x', I.dark, -2.175, 0.83, 2.67, 0.291, 0.38, 0.24, 0.018);
  cylinder(I.metal, -2.47, 2.67, 0.83, 0.105, 0.022, { axis: 'x', seg: 10, res: 4 });
  for (const u of [0.72, 0.94]) faceBox('-x', I.metal, -2.175, u, 2.43, 0.17, 0.035, 0.06, 0.23);
  cylinder(I.metal, -2.29, 1.83, -1.55, 0.03, 3.35, { seg: 8, caps: false, res: 8 });

  // Roof vents sit directly on the rear slope; collars and caps keep them readable at street scale.
  const roofAt = (z) => roofEave + roofRise * Math.max(0, 1 - Math.abs(z - roofZ) / (roofD / 2));
  for (const [x, z] of [[-1.25, -1.38], [0.62, -1.52]]) {
    const y = roofAt(z);
    cylinder(I.ivory, x, y + 0.16, z, 0.07, 0.32, { seg: 8, res: 5 });
    cylinder(I.metal, x, y + 0.31, z, 0.105, 0.045, { seg: 8, res: 5 });
  }

  // A small garden bench and planters enliven the front, leaving the entrance clear.
  box(I.wood, -1.62, 0.42, 2.04, 0.82, 0.08, 0.28);
  box(I.wood, -1.62, 0.68, 1.91, 0.82, 0.34, 0.07);
  for (const sx of [-1, 1]) {
    box(I.dark, -1.62 + sx * 0.31, 0.28, 2.04, 0.055, 0.29, 0.23);
    box(I.dark, -1.62 + sx * 0.31, 0.56, 2.04, 0.055, 0.42, 0.06);
  }
  for (const [x, z] of [[1.26, 2.04], [-2.27, 2.02]]) {
    cylinder(I.coral, x, 0.29, z, 0.16, 0.28, { seg: 8, bevel: 0.025, res: 5 });
    cylinder(I.green, x, 0.48, z, 0.18, 0.13, { seg: 8, res: 4 });
    for (const [dx, dy, c] of [[-0.07, 0.6, I.peach], [0.04, 0.64, I.butter], [0.1, 0.58, I.lilac]])
      cylinder(c, x + dx, dy, z, 0.045, 0.08, { seg: 6, res: 4 });
  }
  // Two tidy bins tucked at the left edge of the shopfront.
  for (const [x, mat] of [[-2.22, I.sage], [-1.92, I.blue]]) {
    box(mat, x, 0.39, 1.9, 0.25, 0.46, 0.28);
    box(I.dark, x, 0.64, 1.9, 0.28, 0.06, 0.31);
    box(I.ivory, x, 0.4, 2.045, 0.12, 0.11, 0.012);
  }

  // The original side yard becomes a compact, fenced play strip with a gate and Korean notice.
  const xL = 1.59, xR = 2.48, zFront = 1.63, zBack = -1.96;
  box(I.sage, 2.03, floor + 0.035, (zFront + zBack) / 2, 0.91, 0.07, zFront - zBack, { uv: 1.1 });
  for (const x of [xL, xR]) {
    for (let i = 0; i <= 5; i++) {
      const z = zBack + (i / 5) * (zFront - zBack);
      box(I.wood, x, 0.53, z, 0.075, 0.74, 0.075);
      box(I.ivory, x, 0.91, z, 0.11, 0.07, 0.11);
    }
    box(I.ivory, x, 0.39, (zFront + zBack) / 2, 0.055, 0.055, zFront - zBack);
    box(I.teal, x, 0.76, (zFront + zBack) / 2, 0.055, 0.07, zFront - zBack);
  }
  for (const z of [zBack, zFront]) {
    const segments = z === zBack ? [[2.03, 0.89]] : [[1.73, 0.28], [2.33, 0.28]];
    for (const [x, w] of segments) {
      box(I.ivory, x, 0.39, z, w, 0.055, 0.055);
      box(I.teal, x, 0.76, z, w, 0.07, 0.055);
    }
  }
  // A playful kennel at the back of the run, with a dark arched-looking doorway.
  box(I.peach, 2.03, 0.42, -1.31, 0.56, 0.48, 0.56);
  prism(I['clay roof tiles'], I.peach, 2.03, 0.66, -1.31, 0.68, 0.66, 0.28, { ridge: 'x', slab: 0.055, uv: 0.5, res: 1 });
  box(I.dark, 2.03, 0.34, -1.018, 0.23, 0.32, 0.025);
  box(I.ivory, 2.03, 0.18, -1.0, 0.35, 0.05, 0.11);
  // A short tunnel, hoop and ball give the playground an unmistakable purpose.
  cylinder(I.teal, 2.03, 0.4, 0.11, 0.23, 0.56, { axis: 'z', seg: 12, bevel: 0.025, res: 4 });
  for (const z of [-0.19, 0.41]) cylinder(I.coral, 2.03, 0.4, z, 0.238, 0.055, { axis: 'z', seg: 12, res: 4 });
  const hoopX = 2.03, hoopZ = 0.94, hoopY = 0.47;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = hoopX + Math.cos(a) * 0.24, y = hoopY + Math.sin(a) * 0.24;
    const rod = box(i % 2 ? I.butter : I.coral, x, y, hoopZ, 0.07, 0.2, 0.055);
    // The eight short slats sit tangent to a rounded agility hoop.
    const { transform } = await import('../../kit.mjs');
    transform(rod, { rotZ: -a * 180 / Math.PI, about: [x, y, hoopZ] });
  }
  cylinder(I.butter, 2.25, 0.32, 0.45, 0.15, 0.23, { seg: 12, bevel: 0.09, res: 4 });
  cylinder(I.blue, 2.35, 0.22, 0.84, 0.12, 0.08, { seg: 10, bevel: 0.025, res: 4 });
  cylinder(I.ivory, 1.76, 0.22, 0.72, 0.11, 0.08, { seg: 10, bevel: 0.02, res: 4 });

  // A tall gate placard faces the street; its lettering and doghouse illustration share the sign atlas.
  box(I.wood, 2.03, 1.06, zFront, 0.78, 0.42, 0.075);
  atlasDecal('+z', I.atlas, zFront + 0.04, 2.03, 1.06, 0.04, 0.71, 0.34, [256, 128, 256, 128]);
  // Utility plate on the side and a pair of compact wall lamps complete the everyday details.
  faceBox('-x', I.ivory, -2.175, -1.7, 1.11, 0.045, 0.33, 0.3, 0.08);
  atlasDecal('-x', I.atlas, -2.175, -1.7, 1.11, 0.09, 0.27, 0.24, [0, 256, 256, 128]);
  faceBox('+z', I.dark, bodyFront, -1.85, 2.1, 0.06, 0.055, 0.12, 0.06);
  faceBox('+z', I.butter, bodyFront, -1.85, 2.1, 0.095, 0.075, 0.09, 0.025);

  // The source row supplies the exact bounds; keep the last tiny finial at the catalog roof height.
  void H;
  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.42 } };
}
