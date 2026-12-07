import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, sidingTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => (v / 255) ** 2.2), 1];
const FACES = {
  '+z': { r: [1, 0, 0], n: [0, 0, 1], z: true }, '-z': { r: [-1, 0, 0], n: [0, 0, -1], z: true },
  '+x': { r: [0, 0, -1], n: [1, 0, 0], z: false }, '-x': { r: [0, 0, 1], n: [-1, 0, 0], z: false },
};
const T = (x, y, size, color, text, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" text-anchor="middle" ${extra}>${text}</text>`;

function makeAtlas() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fbf4df"/>
    <g transform="translate(0,0)"><rect width="512" height="128" rx="14" fill="#fbf4df"/><rect x="5" y="5" width="502" height="118" rx="12" fill="none" stroke="#5d9f99" stroke-width="7"/>
      <circle cx="64" cy="64" r="46" fill="#d9eee1"/><g fill="#d27e6d"><ellipse cx="64" cy="74" rx="19" ry="16"/><circle cx="43" cy="49" r="10"/><circle cx="62" cy="39" r="10"/><circle cx="82" cy="43" r="10"/><circle cx="96" cy="58" r="9"/></g>
      ${T(307, 58, 44, '#426e70', '반려동물 병원', 'font-weight="700"')}${T(307, 102, 29, '#b4675d', '&amp; 놀이터', 'font-weight="700"')}</g>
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
    <g transform="translate(256,256)"><circle cx="64" cy="64" r="59" fill="#5d9f99" stroke="#fbf4df" stroke-width="6"/><g fill="#edc978"><ellipse cx="64" cy="78" rx="22" ry="18"/><circle cx="39" cy="51" r="12"/><circle cx="61" cy="37" r="12"/><circle cx="84" cy="42" r="11"/><circle cx="101" cy="58" r="10"/></g></g>
    <g transform="translate(384,256)"><rect width="128" height="64" rx="8" fill="#f7e3ae" stroke="#b6885e" stroke-width="4"/>${T(64, 44, 30, '#634e42', '12-7')}</g>
    <g transform="translate(0,384)"><rect width="192" height="96" rx="12" fill="#fffaf0" stroke="#78aaa0" stroke-width="5"/>${T(96, 44, 30, '#527c73', '영업중', 'font-weight="700"')}${T(96, 73, 17, '#b4675d', '어서오세요')}</g>
  </svg>`;
  const paletteHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  const colors = {
    ivory: ['#fbf4df', '#fff8e8', '#f8eed5', '#fff4d8', '#fffaf0', '#eff6ec', '#f7f0df'],
    teal: ['#5d9f99', '#82a989', '#76aaa1', '#78aaa0', '#78aaa1', '#8dbab1'],
    navy: ['#426e70', '#587b79', '#557c62', '#477c78', '#527c73'],
    clay: ['#d27e6d', '#b4675d', '#b66f5d', '#d88773', '#9a6858', '#c87e69', '#a86458'],
    sage: ['#d9eee1', '#eaf1df'], sky: ['#d8e9e9'], butter: ['#edc978', '#f7e3ae'],
    lilac: ['#aaa2c4'], charcoal: ['#62594e', '#634e42'], sand: ['#bb9b78', '#b6885e'],
  };
  let painted = svg;
  for (const [key, values] of Object.entries(colors)) for (const c of values) painted = painted.replaceAll(c, paletteHex(P[key]));
  return drawing(painted, 512, 512);
}

// The source has a five-sided barn gable: a steep lower slope and a shallow upper slope.
function gambrel(roof, wall, trim, cx, eave, cz, w, d, kneeY, ridgeY) {
  const half = w / 2, knee = half * 0.63;
  const outline = [[-half, eave], [half, eave], [knee, kneeY], [0, ridgeY], [-knee, kneeY]];
  for (const end of [-1, 1]) {
    const z = cz + end * (d / 2 - 0.045);
    const part = {
      material: wall,
      positions: outline.flatMap(([x, y]) => [cx + x, y, z]),
      normals: outline.flatMap(() => [0, 0, end]),
      uvs: outline.flatMap(([x, y]) => [(cx + x) / 2, y / 2]),
      indices: end > 0 ? [0, 1, 2, 0, 2, 3, 0, 3, 4] : [0, 2, 1, 0, 3, 2, 0, 4, 3],
      box: { min: [cx - half, eave, z - 0.001], max: [cx + half, ridgeY, z + 0.001] },
    };
    allParts().push(part);
  }
  for (const side of [-1, 1]) {
    const path = [[side * half, eave], [side * knee, kneeY], [0, ridgeY]];
    for (let i = 0; i < 2; i++) {
      const [a, b] = [path[i], path[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1];
      const angle = Math.atan2(dy, dx) * 180 / Math.PI, mx = cx + (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const slope = box(roof, mx, my, cz, Math.hypot(dx, dy) + 0.045, 0.075, d, { uv: 1.25, res: 0.8 });
      transform(slope, { rotZ: angle, about: [mx, my, cz] });
      for (const end of [-1, 1]) {
        const z = cz + end * (d / 2 + 0.006);
        const fascia = box(trim, mx, my - 0.018, z, Math.hypot(dx, dy) + 0.065, 0.065, 0.065);
        transform(fascia, { rotZ: angle, about: [mx, my - 0.018, z] });
      }
    }
  }
}

// A real open tunnel: reverse the inner shell and close only the annular rims.
function playTunnel(outer, inner, rim, x, y, z, radius, length) {
  cylinder(outer, x, y, z, radius, length, { axis: 'z', seg: 12, caps: false, res: 4 });
  const inside = cylinder(inner, x, y, z, radius - 0.055, length, { axis: 'z', seg: 12, caps: false, res: 4 });
  inside.normals = inside.normals.map((n) => -n);
  for (let i = 0; i < inside.indices.length; i += 3) [inside.indices[i + 1], inside.indices[i + 2]] = [inside.indices[i + 2], inside.indices[i + 1]];
  for (const end of [-1, 1]) {
    const positions = [], normals = [], uvs = [], indices = [], zz = z + end * (length / 2 + 0.001);
    for (let i = 0; i <= 12; i++) for (const r of [radius, radius - 0.055]) {
      const a = i / 12 * Math.PI * 2;
      positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, zz);
      normals.push(0, 0, end); uvs.push(i / 12, r === radius ? 0 : 1);
    }
    for (let i = 0; i < 12; i++) {
      const k = i * 2, q = [k, k + 2, k + 3, k + 1];
      indices.push(...(end > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
    }
    allParts().push({ material: rim, positions, normals, uvs, indices,
      box: { min: [x - radius, y - radius, zz - 0.001], max: [x + radius, y + radius, zz + 0.001] } });
  }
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

function pawMedallion(mat, x, y, z, radius) {
  const positions = [x, y, z], normals = [0, 0, 1], uvs = [320 / 512, 320 / 512], indices = [];
  for (let i = 0; i <= 20; i++) {
    const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + radius * c, y + radius * s, z); normals.push(0, 0, 1);
    uvs.push((320 + 64 * c) / 512, (320 - 64 * s) / 512);
    if (i < 20) indices.push(0, i + 1, i + 2);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, y - radius, z - 0.001], max: [x + radius, y + radius, z + 0.001] } });
}

function cupolaRoof(material, x, y, z) {
  const corners = [[x - 0.29, y, z - 0.29], [x + 0.29, y, z - 0.29], [x + 0.29, y, z + 0.29], [x - 0.29, y, z + 0.29]];
  const apex = [x, y + 0.18, z];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], u = b.map((v, k) => v - a[k]), v = apex.map((p, k) => p - a[k]);
    const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], length = Math.hypot(...n);
    const normal = n.map((p) => p / length), positions = [...a, ...b, ...apex];
    allParts().push({ material, positions, normals: [...normal, ...normal, ...normal], uvs: [0, 1, 1, 1, 0.5, 0], indices: [0, 2, 1],
      box: { min: [Math.min(a[0], b[0], x), y, Math.min(a[2], b[2], z)], max: [Math.max(a[0], b[0], x), y + 0.18, Math.max(a[2], b[2], z)] } });
  }
}

function window(R, face, plane, u, y, w, h, { display = false, mullion = true } = {}) {
  const I = R.I, frame = I.ivory;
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
  I.glass = I['opaque window glass'];
  I.atlas = I['clinic and play signs'];
  materials[I['clay roof tiles']].color = [1, 0.72, 0.76, 1];

  for (const [key, value] of Object.entries({
    ivory: P.ivory, teal: P.teal, sage: P.sage, green: P.sage, leaf: P.sage,
    coral: P.clay, red: P.clay, dark: P.charcoal, metal: P.steel, brass: P.brass,
    wood: WOODS.oak.base, woodDark: WOODS.walnut.base, sand: P.sand, blue: P.sky,
    peach: P.peach, butter: P.butter, lilac: P.lilac, white: P.white,
  })) color(key, value);
  const R = { I };
  const { w: W, d: D } = row;
  const floor = 0.16, bodyX = -0.5, bodyZ = -0.35, bodyW = 3.15, bodyD = 3.15;
  const bodyFront = bodyZ + bodyD / 2, bodyBack = bodyZ - bodyD / 2;
  const bodyLeft = -(bodyX - bodyW / 2), bodyRight = bodyX + bodyW / 2;
  const roofEave = 3.08, roofKnee = 4.22, roofRidge = 4.65, roofZ = bodyZ, roofD = 3.5, roofW = 3.5;

  // A complete, low paved plot keeps the original compact village footprint and gives the dog run a clear edge.
  box(I['stone paving'], 0, floor / 2, 0, W, floor, D, { uv: 2, res: 1.1 });
  box(I.green, 0, floor + 0.012, D / 2 - 0.06, W - 0.12, 0.024, 0.11);
  box(I.green, 0, floor + 0.012, -D / 2 + 0.06, W - 0.12, 0.024, 0.11);
  box(I.green, -W / 2 + 0.06, floor + 0.012, 0, 0.11, 0.024, D - 0.22);

  // Keep the original two storeys, tall barn roof, cupola and generous front forecourt.
  box(I.ivory, bodyX, 0.29, bodyZ, bodyW + 0.12, 0.26, bodyD + 0.12, { uv: 1.4 });
  box(I['lower plaster'], bodyX, 1.03, bodyZ, bodyW, 1.66, bodyD, { uv: 2, res: 1.05 });
  box(I['mint siding'], bodyX, 2.46, bodyZ, bodyW, 1.24, bodyD, { uv: 2, res: 1.05 });
  box(I.ivory, bodyX, 1.86, bodyZ, bodyW + 0.1, 0.1, bodyD + 0.1, { uv: 1.2 });
  box(I.ivory, bodyX, roofEave - 0.045, bodyZ, bodyW + 0.1, 0.09, bodyD + 0.1, { uv: 1.2 });
  gambrel(I['clay roof tiles'], I['lower plaster'], I.ivory, bodyX, roofEave, roofZ, roofW, roofD, roofKnee, roofRidge);

  // A tiny roof vent cupola echoes the original roof ornament without raising the catalog height.
  box(I.ivory, bodyX, 4.82, roofZ, 0.4, 0.34, 0.42, { uv: 0.5 });
  cupolaRoof(I['clay roof tiles'], bodyX, 4.99, roofZ);
  for (const y of [4.75, 4.82, 4.89]) {
    box(I.teal, bodyX, y, roofZ + 0.215, 0.27, 0.028, 0.018);
    box(I.teal, bodyX + 0.205, y, roofZ, 0.018, 0.028, 0.27);
  }
  cylinder(I.brass, bodyX, 5.15, roofZ, 0.035, 0.18, { seg: 8, res: 5 });

  // Gutters follow the two eaves rather than cutting across the front gable.
  for (const side of [-1, 1]) box(I.ivory, bodyX + side * roofW / 2, 3.03, roofZ, 0.075, 0.085, roofD);
  for (const x of [-2.19, 1.19]) {
    cylinder(I.metal, x, 1.61, -1.64, 0.035, 2.9, { seg: 8, caps: false, res: 8 });
    const wall = x < 0 ? -bodyLeft : bodyRight;
    for (const y of [0.55, 1.65, 2.73]) box(I.metal, (x + wall) / 2, y, -1.64, Math.abs(x - wall) + 0.075, 0.04, 0.07);
  }

  // Two front windows upstairs and a warmly lit, stocked shop window at street level.
  window(R, '+z', bodyFront, -1.39, 2.66, 0.66, 0.61);
  window(R, '+z', bodyFront, 0.35, 2.66, 0.66, 0.61);
  window(R, '+z', bodyFront, -1.4, 1.13, 0.83, 0.88, { display: true, mullion: false });
  window(R, '+z', bodyFront, 0.87, 1.2, 0.25, 0.76, { mullion: false });

  // A framed Korean sign above the canopy, plus the clinic badge on the front gable.
  roundedBox(I.teal, -0.25, 2.43, 2.32, 2.85, 0.48, 0.14, 0.035, { seg: 1, res: 5 });
  atlasDecal('+z', I.atlas, 2.32, -0.25, 2.43, 0.076, 2.73, 0.39, [0, 0, 512, 128]);
  cylinder(I.teal, bodyX, 3.88, roofZ + roofD / 2 - 0.018, 0.43, 0.075, { axis: 'z', seg: 16, res: 4 });
  pawMedallion(I.atlas, bodyX, 3.88, roofZ + roofD / 2 + 0.024, 0.412);

  // A short covered entry porch puts the door right at the marked +z entrance.
  for (const sx of [-1, 1]) {
    box(I.ivory, sx * 0.57, 1.18, (bodyFront + 2.32) / 2, 0.13, 2.04, 2.32 - bodyFront);
    box(I.teal, sx * 0.57, 0.33, (bodyFront + 2.32) / 2, 0.19, 0.11, 2.32 - bodyFront);
  }
  box(I.ivory, 0, 2.18, (bodyFront + 2.32) / 2, 1.26, 0.12, 2.32 - bodyFront);
  // Door jamb, blue glazed leaf, push bar, brass handle and a discreet lantern.
  const doorFace = row.entrance.z - 0.105;
  faceBox('+z', I.ivory, doorFace, -0.5, 1.18, 0.035, 0.08, 2.04, 0.07);
  faceBox('+z', I.ivory, doorFace, 0.5, 1.18, 0.035, 0.08, 2.04, 0.07);
  faceBox('+z', I.ivory, doorFace, 0, 2.2, 0.035, 1.08, 0.08, 0.07);
  faceBox('+z', I.teal, doorFace, 0, 1.12, 0.052, 0.88, 1.82, 0.045);
  faceDecal('+z', I.glass, doorFace, 0, 1.55, 0.09, 0.7, 0.88);
  faceBox('+z', I.ivory, doorFace, 0, 1.12, 0.083, 0.025, 1.78, 0.025);
  faceBox('+z', I.brass, doorFace, 0.31, 1.08, 0.09, 0.035, 0.17, 0.03);
  faceBox('+z', I.brass, doorFace, 0.25, 1.04, 0.09, 0.12, 0.025, 0.025);
  faceBox('+z', I.ivory, doorFace, 0, floor + 0.06, 0.055, 1.12, 0.08, 0.1);
  // The threshold and shallow step finish flush with the marked street entrance.
  box(I.sand, 0, floor + 0.065, 2.32, 1.22, 0.13, 0.16, { uv: 0.5 });
  box(I.sand, 0, 0.2, 2.17, 1.28, 0.08, 0.24, { uv: 0.5 });
  // Canopy with a teal fascia and a warm pair of underside lights.
  roundedBox(I.ivory, -0.25, 2.19, (bodyFront + 2.37) / 2, 2.94, 0.1, 2.37 - bodyFront, 0.025, { seg: 1, res: 5 });
  for (let i = 0; i < 9; i++) box(i % 2 ? I.ivory : I.teal, -1.53 + i * 0.32, 2.245, (bodyFront + 2.37) / 2, 0.32, 0.015, 2.37 - bodyFront);
  for (const sx of [-0.45, 0.45]) box(I.butter, sx, 2.13, 2.1, 0.12, 0.025, 0.12);
  faceBox('+z', I.dark, doorFace, 0.56, 1.96, 0.045, 0.07, 0.14, 0.07);
  faceBox('+z', I.butter, doorFace, 0.56, 1.96, 0.087, 0.09, 0.11, 0.035);
  atlasDecal('+z', I.atlas, doorFace, 0, 1.54, 0.092, 0.43, 0.215, [0, 384, 192, 96]);
  atlasDecal('+z', I.atlas, doorFace, -0.55, 1.64, 0.091, 0.22, 0.11, [384, 256, 128, 64]);

  // Left side clinic windows, bracket-mounted AC and simple vent grilles.
  window(R, '-x', bodyLeft, 0.45, 1.15, 0.74, 0.78);
  window(R, '-x', bodyLeft, -1.05, 2.53, 0.68, 0.65);
  faceBox('-x', I.ivory, bodyLeft, 0.55, 2.5, 0.16, 0.65, 0.43, 0.24);
  faceBox('-x', I.dark, bodyLeft, 0.55, 2.5, 0.291, 0.4, 0.29, 0.018);
  cylinder(I.metal, -bodyLeft - 0.315, 2.5, 0.55, 0.12, 0.025, { axis: 'x', seg: 10, res: 4 });
  for (const u of [0.35, 0.75]) faceBox('-x', I.metal, bodyLeft, u, 2.25, 0.135, 0.035, 0.07, 0.3);
  window(R, '+x', bodyRight, 0.9, 2.52, 0.7, 0.7);
  window(R, '+x', bodyRight, -0.6, 2.52, 0.7, 0.7);
  window(R, '+x', bodyRight, 0.5, 1.13, 1.1, 0.83, { display: true, mullion: false });
  window(R, '-z', -bodyBack, -0.3, 2.52, 0.7, 0.7);
  window(R, '-z', -bodyBack, 1.05, 2.52, 0.7, 0.7);
  window(R, '-z', -bodyBack, 0.45, 1.15, 0.86, 0.72);
  // Roof vents sit directly on the rear slope; collars and caps keep them readable at street scale.
  const roofAt = (x) => {
    const r = Math.abs(x - bodyX), knee = roofW / 2 * 0.63;
    return r <= knee ? roofRidge - (roofRidge - roofKnee) * r / knee : roofKnee - (roofKnee - roofEave) * (r - knee) / (roofW / 2 - knee);
  };
  for (const [x, z] of [[-1.25, -1.35], [0.55, -1.38]]) {
    const y = roofAt(x);
    cylinder(I.ivory, x, y + 0.16, z, 0.07, 0.32, { seg: 8, res: 5 });
    cylinder(I.metal, x, y + 0.31, z, 0.105, 0.045, { seg: 8, res: 5 });
  }

  // A small garden bench and planters enliven the front, leaving the entrance clear.
  box(I.wood, -1.03, 0.45, 1.58, 0.67, 0.08, 0.29);
  box(I.wood, -1.03, 0.69, 1.44, 0.67, 0.32, 0.065);
  for (const sx of [-1, 1]) {
    box(I.dark, -1.03 + sx * 0.24, 0.3, 1.58, 0.055, 0.28, 0.23);
    box(I.dark, -1.03 + sx * 0.24, 0.58, 1.44, 0.055, 0.49, 0.06);
  }
  for (const [x, z] of [[0.95, 2.12], [-0.9, 2.1]]) {
    cylinder(I.coral, x, 0.29, z, 0.16, 0.28, { seg: 8, bevel: 0.025, res: 5 });
    cylinder(I.green, x, 0.48, z, 0.18, 0.13, { seg: 8, res: 4 });
    for (const [dx, dy, c] of [[-0.07, 0.6, I.peach], [0.04, 0.64, I.butter], [0.1, 0.58, I.lilac]]) {
      cylinder(I.green, x + dx, (0.48 + dy) / 2, z, 0.012, dy - 0.48, { seg: 6, res: 4 });
      cylinder(c, x + dx, dy, z, 0.045, 0.08, { seg: 6, res: 4 });
    }
  }
  // Two tidy bins sit against the rear wall, leaving the forecourt open.
  for (const [x, mat] of [[-1.2, I.sage], [-0.84, I.blue]]) {
    box(mat, x, 0.39, -2.16, 0.27, 0.46, 0.3);
    box(I.dark, x, 0.64, -2.16, 0.3, 0.06, 0.33);
    box(I.ivory, x, 0.4, -2.315, 0.12, 0.11, 0.012);
  }

  // The original side yard becomes a compact, fenced play strip with a gate and Korean notice.
  const xL = 1.27, xR = 2.42, zFront = 2.12, zBack = -1.8, yardX = (xL + xR) / 2;
  box(I.sage, yardX, floor + 0.035, (zFront + zBack) / 2, xR - xL, 0.07, zFront - zBack, { uv: 1.1 });
  for (const x of [xL, xR]) {
    for (let i = 0; i <= 5; i++) {
      const z = zBack + (i / 5) * (zFront - zBack);
      box(I.wood, x, 0.49, z, 0.075, 0.66, 0.075);
      box(I.ivory, x, 0.84, z, 0.11, 0.055, 0.11);
    }
    box(I.ivory, x, 0.39, (zFront + zBack) / 2, 0.055, 0.055, zFront - zBack);
    box(I.ivory, x, 0.71, (zFront + zBack) / 2, 0.055, 0.065, zFront - zBack);
  }
  for (const z of [zBack, zFront]) {
    const segments = z === zBack ? [[yardX, xR - xL]] : [[1.41, 0.28], [2.28, 0.28]];
    for (const [x, w] of segments) {
      box(I.ivory, x, 0.39, z, w, 0.055, 0.055);
      box(I.ivory, x, 0.71, z, w, 0.065, 0.055);
    }
  }
  // The little dog house stays on the front left as in the original model.
  box(I.ivory, -1.83, 0.43, 1.81, 0.66, 0.54, 0.65);
  prism(I['clay roof tiles'], I.ivory, -1.83, 0.7, 1.81, 0.8, 0.78, 0.29, { ridge: 'z', slab: 0.055, uv: 0.55, res: 1 });
  box(I.woodDark, -1.83, 0.3425, 2.145, 0.29, 0.315, 0.025);
  cylinder(I.woodDark, -1.83, 0.5, 2.147, 0.145, 0.025, { axis: 'z', seg: 12, res: 4 });
  box(I.wood, -1.83, 0.19, 2.17, 0.4, 0.06, 0.15);
  // A short tunnel, hoop and ball give the playground an unmistakable purpose.
  playTunnel(I.blue, I.teal, I.butter, yardX, 0.55, -0.36, 0.32, 1.04);
  for (const z of [-0.64, -0.08]) cylinder(I.teal, yardX, 0.55, z, 0.327, 0.045, { axis: 'z', seg: 12, caps: false, res: 4 });
  for (const x of [yardX - 0.2, yardX + 0.2]) box(I.wood, x, 0.255, -0.36, 0.12, 0.05, 0.94);
  const hoopX = yardX, hoopZ = 1.25, hoopY = 0.56;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = hoopX + Math.cos(a) * 0.29, y = hoopY + Math.sin(a) * 0.29;
    const rod = box(i % 2 ? I.butter : I.coral, x, y, hoopZ, 0.07, 0.26, 0.07);
    // The eight short slats sit tangent to a rounded agility hoop.
    transform(rod, { rotZ: a * 180 / Math.PI, about: [x, y, hoopZ] });
  }
  for (const x of [hoopX - 0.29, hoopX + 0.29]) {
    box(I.teal, x, 0.39, hoopZ, 0.06, 0.32, 0.06);
    box(I.wood, x, 0.25, hoopZ, 0.13, 0.04, 0.26);
  }
  cylinder(I.butter, 2.15, 0.34, 0.67, 0.12, 0.22, { seg: 8, bevel: 0.07, res: 4 });
  cylinder(I.blue, 2.15, 0.28, 1.69, 0.11, 0.1, { seg: 10, bevel: 0.02, res: 4 });
  cylinder(I.ivory, 1.55, 0.28, 1.69, 0.11, 0.1, { seg: 10, bevel: 0.02, res: 4 });

  // The outer-fence notice leaves the street view into the tunnel and hoop unobstructed.
  box(I.wood, xR, 0.82, 0.76, 0.075, 0.38, 0.84);
  atlasDecal('+x', I.atlas, xR, -0.76, 0.82, 0.043, 0.78, 0.34, [256, 128, 256, 128]);
  // Utility plate on the side and a pair of compact wall lamps complete the everyday details.
  faceBox('+z', I.ivory, bodyFront, -1.4, 1.76, 0.045, 0.81, 0.31, 0.08);
  atlasDecal('+z', I.atlas, bodyFront, -1.4, 1.76, 0.09, 0.75, 0.27, [0, 256, 256, 128]);
  faceBox('+z', I.dark, bodyFront, -1.85, 2.1, 0.06, 0.055, 0.12, 0.06);
  faceBox('+z', I.butter, bodyFront, -1.85, 2.1, 0.095, 0.075, 0.09, 0.025);

  // The plot, flush entrance and cupola finial supply the exact catalog bounds.
  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.42 } };
}
