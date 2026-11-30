import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

// One storey, a shallow hipped slate roof, the original central entrance and
// rear service door. All pavement furniture stays inside the catalog envelope.
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const text = (x, y, size, fill, value) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;

function patch(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, a, b] = rect.map(n => n / 256);
  p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v];
  return p;
}

// Four real hip faces rather than a gable or a flat replacement roof.
function hipRoof(mat, w, d, eave, peak) {
  const a = w / 2, b = d / 2, ridge = 0.35;
  const corners = [[-a, eave, -b], [a, eave, -b], [a, eave, b], [-a, eave, b]];
  const l = [-ridge, peak, 0], r = [ridge, peak, 0];
  const faces = [[corners[0], l, r, corners[1]], [corners[1], r, corners[2]], [corners[2], r, l, corners[3]], [corners[3], l, corners[0]]];
  const positions = [], normals = [], uvs = [], indices = [];
  function face(verts, underside = false) {
    const q = underside ? verts.slice().reverse().map(p => [p[0], p[1] - 0.065, p[2]]) : verts;
    const ab = q[1].map((v, k) => v - q[0][k]), ac = q[2].map((v, k) => v - q[0][k]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const length = Math.hypot(...n); n = n.map(v => v / length);
    const start = positions.length / 3;
    for (const p of q) { positions.push(...p); normals.push(...n); uvs.push(p[0] / 1.5, p[2] / 1.5); }
    for (let i = 1; i < q.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  for (const f of faces) { face(f); face(f, true); }
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    face([a, b, [b[0], b[1] - 0.065, b[2]], [a[0], a[1] - 0.065, a[2]]]);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [-w / 2, eave - 0.065, -d / 2], max: [w / 2, peak, d / 2] } });
}

function signAtlas() {
  const sage = css(P.sage), green = css(P.teal, 0.59), ivory = css(P.ivory), oak = css(WOODS.oak.base), clay = css(P.clay);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ivory}"/>
    <rect x="2" y="2" width="252" height="78" rx="7" fill="${green}"/>
    <rect x="6" y="6" width="244" height="70" rx="5" fill="none" stroke="${sage}" stroke-width="2"/>
    <path d="M20 26 Q8 14 11 9 Q27 10 25 27 M23 25 Q24 8 38 10 Q40 23 23 30" fill="${sage}"/>
    ${text(146, 45, 35, ivory, '채소가게')}${text(143, 65, 10, ivory, '매일 아침 신선한 우리 채소')}
    <rect x="2" y="86" width="124" height="53" rx="5" fill="${ivory}" stroke="${green}" stroke-width="3"/>
    ${text(64, 108, 19, green, '영업중')}${text(64, 128, 12, green, '08:00 — 20:00')}
    <rect x="132" y="86" width="122" height="53" rx="5" fill="${green}"/>
    ${text(193, 111, 24, ivory, '12-3')}${text(193, 129, 10, ivory, '우리동네')}
    <rect x="3" y="145" width="122" height="108" rx="4" fill="${green}" stroke="${oak}" stroke-width="6"/>
    ${text(64, 170, 15, ivory, '오늘의 채소')}${text(64, 196, 19, ivory, '배추 · 당근')}
    ${text(64, 223, 20, css(P.butter), '한 봉 2,000')}${text(64, 243, 11, ivory, '장바구니 환영')}
    <rect x="132" y="145" width="122" height="32" rx="3" fill="${ivory}" stroke="${oak}" stroke-width="2"/>
    ${text(193, 167, 19, green, '싱싱한 채소')}
    <rect x="132" y="183" width="122" height="32" fill="${ivory}"/>
    ${text(193, 206, 20, clay, '2,000원')}
    <rect x="132" y="222" width="122" height="32" fill="${ivory}"/>
    ${text(193, 245, 16, green, '분리수거')}
  </svg>`, 256, 256);
}

function shopWindow() {
  const sky = css(P.sky, 0.77), frame = css(WOODS.walnut.base), wood = css(WOODS.oak.base), ivory = css(P.ivory);
  let goods = '';
  for (let shelf = 0; shelf < 2; shelf++) for (let bin = 0; bin < 3; bin++) {
    const x = 13 + bin * 79, y = 113 + shelf * 81;
    goods += `<rect x="${x}" y="${y - 2}" width="72" height="25" rx="2" fill="${wood}"/><path d="M${x + 4} ${y + 6}h64m-64 8h64" stroke="${frame}" stroke-width="2"/>`;
    for (let j = 0; j < 4; j++) {
      const xx = x + 10 + j * 17;
      if (bin === 0) goods += `<ellipse cx="${xx}" cy="${y - 9}" rx="12" ry="13" fill="${css(P.sage)}"/><path d="M${xx} ${y - 20}q-7 11 0 22m0-22q8 11 0 22" fill="none" stroke="${css(P.teal, 0.7)}" stroke-width="2"/>`;
      else if (bin === 1) goods += `<path d="M${xx - 7} ${y - 22}l13 1-7 27z" fill="${css(P.clay)}"/><path d="M${xx} ${y - 20}l-6-12m6 12 5-12" stroke="${css(P.sage)}" stroke-width="3"/>`;
      else goods += `<ellipse cx="${xx}" cy="${y - 9}" rx="9" ry="11" fill="${css(P.butter)}"/><circle cx="${xx - 3}" cy="${y - 12}" r="1.3" fill="${css(P.sand, 0.7)}"/>`;
    }
    goods += `<rect x="${x + 21}" y="${y + 4}" width="31" height="13" rx="2" fill="${ivory}"/>${text(x + 36, y + 14, 8, frame, ['배추', '당근', '감자'][bin])}`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${sky}"/><rect x="7" y="54" width="242" height="181" fill="${css(P.teal, 0.48)}"/>
    <rect x="10" y="69" width="236" height="5" fill="${wood}"/>${goods}
    <path d="M12 126h232m-232 82h232" stroke="${frame}" stroke-width="7"/>
    <path d="M18 17h217M23 27h72" stroke="${ivory}" stroke-width="4" opacity=".55"/>
    <path d="M20 6L4 75M65 0L3 220M243 30l-64 220" stroke="${css(P.white)}" stroke-width="10" opacity=".14"/>
    <rect x="5" y="236" width="246" height="20" fill="${css(P.teal, 0.72)}"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], m = {};
  function color(name, c, k = 1) { m[name] = materials.push({ name, color: rgba(c, k) }) - 1; }
  async function tex(name, promise) { textures.push(await promise); m[name] = materials.push({ name, texture: textures.length - 1 }) - 1; }
  await tex('cream plaster', plasterTexture(P.cream, { size: 128, seed: 1001 }));
  await tex('slate hip roof', roofTexture(P.navy, { size: 128, rows: 7, seed: 1003 }));
  await tex('oak slats', woodTexture('oak', { size: 128, seed: 1005, marks: false }));
  await tex('opaque glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  await tex('stocked shop glazing', shopWindow());
  await tex('Korean shop signs', signAtlas());
  const [WALL, ROOF, WOOD, GLASS, GOODS, SIGN] = ['cream plaster', 'slate hip roof', 'oak slats', 'opaque glass', 'stocked shop glazing', 'Korean shop signs'].map(k => m[k]);
  color('ivory trim', P.ivory); color('sage canvas', P.sage); color('teal joinery', P.teal, 0.78);
  color('foundation', P.sand, 0.87); color('slate edging', P.navy, 0.72); color('steel fittings', P.steel);
  color('dark grille', P.charcoal, 0.76); color('warm lamp', P.butter); color('brass handle', P.brass);
  color('leaf green', P.sage, 0.83); color('leaf veins', P.teal, 0.65); color('carrots', P.clay, 0.85); color('terracotta', P.clay, 0.88);
  const IV = m['ivory trim'], SG = m['sage canvas'], TE = m['teal joinery'], ST = m['steel fittings'], DARK = m['dark grille'], EDGE = m['slate edging'];
  const cheapCyl = (mat, x, y, z, radius, height, axis = 'y', seg = 8) => cylinder(mat, x, y, z, radius, height, { axis, seg, res: 8 });
  const soft = (mat, x, y, z, w, h, d, r = 0.025) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const atlas = (rect, x, y, z, w, h, facing = '+z') => patch(SIGN, rect, x, y, z, w, h, facing);
  const doorZ = row.entrance.z;

  // Recessed display bays leave room for shallow crates without changing size.
  box(m.foundation, 0, 0.065, -0.07, 5.05, 0.13, 4.43);
  box(WALL, 0, 1.38, -0.07, 5, 2.5, 4.43, { res: 0.85, uv: 1.5 });
  box(m.foundation, 0, 0.24, 2.155, 4.99, 0.22, 0.045);
  for (const x of [-2.43, 2.43]) box(IV, x, 1.39, 2.21, 0.14, 2.5, 0.15);
  box(IV, 0, 2.55, 2.21, 5, 0.16, 0.15);
  for (const side of [-1, 1]) {
    box(IV, side * 2.505, 0.29, -0.1, 0.04, 0.16, 4.23);
    box(IV, side * 2.45, 1.44, -2.29, 0.12, 2.35, 0.08);
  }
  hipRoof(ROOF, row.w, row.d, 2.68, row.h);
  box(EDGE, 0, 2.65, 2.485, 5.52, 0.07, 0.06);
  box(EDGE, 0, 2.65, -2.485, 5.52, 0.07, 0.06);
  for (const side of [-1, 1]) box(EDGE, side * 2.73, 2.65, 0, 0.06, 0.07, 4.97);
  // A little vent follows the low roof silhouette, its stack enters the roof.
  box(EDGE, -1.65, 2.97, -1.28, 0.22, 0.37, 0.22);
  soft(ST, -1.65, 3.16, -1.28, 0.36, 0.075, 0.34, 0.015);
  for (const y of [3.04, 3.09]) box(DARK, -1.65, y, -1.161, 0.16, 0.018, 0.012);

  // The opaque window texture depicts the actual shop stock behind reflections.
  function frontWindow(x) {
    box(TE, x, 1.49, 2.166, 1.69, 1.38, 0.06);
    decal(GOODS, x, 1.49, 2.199, 1.55, 1.24, '+z');
    for (const sx of [-1, 1]) box(IV, x + sx * 0.814, 1.49, 2.21, 0.06, 1.38, 0.075);
    for (const sy of [-1, 1]) box(IV, x, 1.49 + sy * 0.66, 2.21, 1.69, 0.06, 0.075);
    box(IV, x, 1.49, 2.22, 0.042, 1.26, 0.065);
    box(IV, x, 1.64, 2.22, 1.6, 0.038, 0.065);
    soft(IV, x, 0.786, 2.24, 1.8, 0.09, 0.18, 0.02);
    box(TE, x, 2.235, 2.205, 1.81, 0.09, 0.105);
  }
  frontWindow(-1.47); frontWindow(1.47);

  // Door face remains exactly at the declared entrance, facing +z.
  box(IV, 0, 1.18, doorZ - 0.055, 1.04, 2.12, 0.11);
  box(TE, 0, 1.165, doorZ - 0.023, 0.86, 2.05, 0.046);
  decal(GLASS, 0, 1.46, doorZ + 0.002, 0.7, 1.29, '+z');
  box(TE, 0, 0.75, doorZ + 0.009, 0.77, 0.08, 0.025);
  box(IV, 0, 0.32, doorZ + 0.009, 0.66, 0.21, 0.018);
  box(m['brass handle'], 0.273, 1.02, doorZ + 0.045, 0.035, 0.34, 0.04);
  atlas([2, 86, 124, 53], 0, 1.68, doorZ + 0.006, 0.48, 0.205);
  for (const x of [-0.16, 0.16]) box(ST, x, 1.855, doorZ + 0.005, 0.012, 0.1, 0.012);
  box(m.foundation, 0, 0.07, 2.36, 1.16, 0.14, 0.31);
  box(IV, 0, 0.142, 2.365, 1.11, 0.014, 0.285);
  atlas([132, 86, 122, 53], 0, 2.135, doorZ + 0.014, 0.28, 0.122);
  box(EDGE, 0.64, 2.08, 2.21, 0.14, 0.2, 0.12);
  soft(m['warm lamp'], 0.64, 2.08, 2.286, 0.1, 0.145, 0.05, 0.015);

  // Continuous striped canvas, slim edge and two wall-fixed supports.
  for (let i = 0; i < 14; i++) {
    const x = -2.535 + (i + 0.5) * 5.07 / 14, mat = i % 2 ? IV : SG;
    const p = box(mat, x, 2.449, 2.21, 5.07 / 14, 0.035, 0.56);
    transform(p, { rotX: 13, about: [x, 2.449, 2.21] });
    soft(mat, x, 2.328, 2.486, 5.07 / 14, 0.145, 0.045, 0.016);
  }
  for (const x of [-2.28, 2.28]) {
    const brace = box(TE, x, 2.31, 2.295, 0.036, 0.036, 0.4);
    transform(brace, { rotX: -28, about: [x, 2.31, 2.295] });
  }
  for (const x of [-0.97, 0.97]) box(TE, x, 2.72, 2.385, 0.055, 0.76, 0.05);
  soft(WOOD, 0, 2.985, 2.44, 2.68, 0.585, 0.105, 0.035);
  atlas([0, 0, 256, 82], 0, 2.985, 2.495, 2.58, 0.535);

  // Shallow slatted produce stands, with chunky readable vegetables.
  function crate(x, width, kind) {
    const z = 2.335;
    for (const sx of [-1, 1]) box(WOOD, x + sx * (width / 2 - 0.045), 0.3, z, 0.075, 0.6, 0.28);
    box(WOOD, x, 0.45, z, width, 0.06, 0.3);
    for (const y of [0.5, 0.575, 0.65]) box(WOOD, x, y, 2.483, width, 0.055, 0.034);
    for (const sx of [-1, 1]) box(WOOD, x + sx * (width / 2 - 0.02), 0.57, z, 0.04, 0.25, 0.3);
    const count = Math.floor(width / 0.2);
    for (let i = 0; i < count; i++) {
      const xx = x + (i - (count - 1) / 2) * 0.195;
      if (kind === 'cabbage') {
        soft(m['leaf green'], xx, 0.755, z, 0.194, 0.205, 0.235, 0.065);
        const leaf = box(SG, xx - 0.048, 0.797, z, 0.095, 0.09, 0.19);
        transform(leaf, { rotZ: 24, about: [xx, 0.755, z] });
        box(m['leaf veins'], xx, 0.858, z + 0.025, 0.016, 0.012, 0.16);
      } else {
        for (const dx of [-0.035, 0.035]) {
          const carrot = cheapCyl(m.carrots, xx + dx, 0.753, z, 0.043, 0.23);
          // A tapered root, still derived from the kit's low-segment cylinder.
          for (let j = 0; j < carrot.positions.length; j += 3) {
            const t = (carrot.positions[j + 1] - 0.638) / 0.23;
            const taper = 0.24 + 0.76 * t;
            carrot.positions[j] = xx + dx + (carrot.positions[j] - xx - dx) * taper;
            carrot.positions[j + 2] = z + (carrot.positions[j + 2] - z) * taper;
            if (Math.abs(carrot.normals[j + 1]) < 0.5) {
              const ny = -0.76 * 0.043 / 0.23, length = Math.hypot(1, ny);
              carrot.normals[j] /= length; carrot.normals[j + 1] = ny / length; carrot.normals[j + 2] /= length;
            }
          }
          transform(carrot, { rotX: -18, about: [xx + dx, 0.69, z] });
          const leaf = box(m['leaf veins'], xx + dx, 0.891, z - 0.04, 0.023, 0.115, 0.035);
          transform(leaf, { rotZ: dx < 0 ? -21 : 21, about: [xx + dx, 0.85, z - 0.04] });
          box(m['leaf green'], xx + dx, 0.903, z - 0.045, 0.067, 0.045, 0.055);
        }
      }
    }
    atlas([132, 183, 122, 32], x, 0.548, 2.503, Math.min(width - 0.12, 0.46), 0.12);
  }
  crate(-1.49, 1.34, 'cabbage'); crate(1.67, 1.04, 'carrot');
  // A-board legs genuinely meet the ground within the narrow shop apron.
  const legY = (0.75 * Math.cos(Math.PI / 15) + 0.045 * Math.sin(Math.PI / 15)) / 2;
  for (const x of [0.737, 1.083]) {
    const a = box(WOOD, x, legY, 2.3, 0.04, 0.75, 0.045);
    transform(a, { rotX: -12, about: [x, legY, 2.3] });
    const b = box(WOOD, x, legY, 2.3, 0.04, 0.75, 0.045);
    transform(b, { rotX: 12, about: [x, legY, 2.3] });
  }
  box(WOOD, 0.91, 0.48, 2.385, 0.44, 0.56, 0.045);
  atlas([2, 144, 124, 112], 0.91, 0.48, 2.41, 0.413, 0.53);

  // Two original side windows per side, with proper projecting sills.
  function sideWindow(side, z) {
    box(TE, side * 2.514, 1.57, z, 0.045, 1.11, 0.86);
    decal(GLASS, side * 2.539, 1.57, z, 0.73, 0.98, side > 0 ? '+x' : '-x');
    for (const dz of [-0.415, 0.415]) box(IV, side * 2.55, 1.57, z + dz, 0.07, 1.15, 0.055);
    for (const dy of [-0.545, 0.545]) box(IV, side * 2.55, 1.57 + dy, z, 0.07, 0.06, 0.89);
    box(IV, side * 2.555, 1.57, z, 0.075, 1.04, 0.035);
    box(IV, side * 2.555, 1.61, z, 0.075, 0.035, 0.79);
    box(IV, side * 2.57, 0.966, z, 0.18, 0.09, 1.02);
  }
  for (const s of [-1, 1]) { sideWindow(s, 1.06); sideWindow(s, -1.05); }

  // A narrow waiting perch fits between the side windows and inside the eave.
  for (const z of [-0.34, 0.34]) for (const x of [2.54, 2.7]) box(EDGE, x, 0.2, z, 0.035, 0.4, 0.045);
  for (const x of [2.54, 2.62, 2.7]) box(WOOD, x, 0.42, 0, 0.07, 0.055, 0.9);
  for (const z of [-0.35, 0.35]) box(TE, 2.525, 0.56, z, 0.04, 0.32, 0.045);
  for (const y of [0.59, 0.71]) box(WOOD, 2.55, y, 0, 0.045, 0.085, 0.9);

  // Rear entry, utility details, bracketted condenser, and recycling.
  box(IV, 0.8, 1.09, -2.303, 0.93, 1.96, 0.055);
  box(TE, 0.8, 1.07, -2.339, 0.78, 1.88, 0.035);
  decal(GLASS, 0.8, 1.48, -2.36, 0.55, 0.76, '-z');
  box(IV, 0.8, 0.45, -2.361, 0.6, 0.42, 0.025);
  box(m['brass handle'], 0.54, 0.98, -2.38, 0.04, 0.2, 0.035);
  box(m.foundation, 0.8, 0.055, -2.39, 1.06, 0.11, 0.25);
  for (const x of [-2.25, 2.25]) {
    cheapCyl(ST, x, 1.4, -2.352, 0.036, 2.44);
    for (const y of [0.4, 1.32, 2.3]) box(EDGE, x, y, -2.34, 0.12, 0.035, 0.1);
    box(ST, x, 0.18, -2.39, 0.073, 0.07, 0.16);
  }
  for (const x of [-1.65, -0.94]) {
    box(EDGE, x, 0.72, -2.39, 0.055, 0.21, 0.16);
    box(EDGE, x, 0.64, -2.4, 0.06, 0.055, 0.2);
  }
  soft(IV, -1.295, 0.99, -2.399, 0.98, 0.57, 0.208, 0.025);
  cheapCyl(DARK, -1.39, 1, -2.506, 0.193, 0.01, 'z', 12);
  cheapCyl(ST, -1.39, 1, -2.511, 0.06, 0.008, 'z');
  for (const y of [0.86, 0.93, 1, 1.07, 1.14]) box(ST, -1.39, y, -2.509, 0.36, 0.017, 0.012);
  for (const y of [0.83, 0.9, 0.97, 1.04, 1.11]) box(DARK, -0.98, y, -2.509, 0.14, 0.018, 0.012);
  box(IV, -0.68, 0.62, -2.33, 0.045, 0.75, 0.055);
  box(IV, -0.76, 0.96, -2.33, 0.18, 0.045, 0.055);
  soft(TE, 1.81, 0.275, -2.39, 0.4, 0.55, 0.2, 0.025);
  box(EDGE, 1.81, 0.564, -2.39, 0.44, 0.045, 0.22);
  atlas([132, 222, 122, 32], 1.81, 0.35, -2.492, 0.32, 0.086, '-z');

  // One welcoming plant, with chunky leaves rather than tiny floating specks.
  cheapCyl(m.terracotta, -2.32, 0.14, 2.32, 0.145, 0.28, 'y', 10);
  cheapCyl(m.terracotta, -2.32, 0.27, 2.32, 0.16, 0.06, 'y', 10);
  cheapCyl(DARK, -2.32, 0.303, 2.32, 0.13, 0.015);
  for (const [dx, dz, a] of [[-0.07, 0, -25], [0.055, -0.045, 24], [0, 0.055, 5]]) {
    const leaf = soft(m['leaf green'], -2.32 + dx, 0.44, 2.32 + dz, 0.11, 0.28, 0.075, 0.025);
    transform(leaf, { rotZ: a, about: [-2.32, 0.31, 2.32] });
  }
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.44 } };
}
