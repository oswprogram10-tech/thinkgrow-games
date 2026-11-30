// 기하 입체도형 진열대: a mint cabinet with a pegboard back and three birch shelves showing twelve solids in pastel colours:
// 둥근 입체 (원기둥, 원뿔, 구, 반구), 기둥 (정육면체, 직육면체, 삼각기둥, 오각기둥), 뿔 (삼각뿔, 사각뿔, 오각뿔, 육각뿔).
// The cube carries a marked vertex, edge and face; the apron has the face / edge / vertex table (Euler: V - E + F = 2);
// a ruler, set square and protractor hang on the pegboard. Front +z.
import { roundedBox, cylinder, decal, transform, box, allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE as P, paintTexture, woodTexture, drawing } from '../../style.mjs';

const c = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const FONT = 'font-family="WenQuanYi Zen Hei"';
const grp = (fn, opt) => { const n = allParts().length; fn(); for (const p of allParts().slice(n)) transform(p, opt); };

// ---- custom solids (flat or smooth shaded), pushed straight into the kit's part list
const bounds = (Pz) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < Pz.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], Pz[i + k]); max[k] = Math.max(max[k], Pz[i + k]); } return { min, max }; };
const pushPart = (mat, Pz, N, I) => { const part = { material: mat, positions: Pz, normals: N, uvs: new Array((Pz.length / 3) * 2).fill(0.5), indices: I }; part.box = bounds(Pz); allParts().push(part); return part; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** Flat-shaded convex solid from polygons (any winding: each is turned to face away from `centre`), then placed at (x,y,z). */
function solid(mat, polys, centre, [x, y, z]) {
  const Pz = [], N = [], I = [];
  for (let poly of polys) {
    const cen = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length, a[2] + p[2] / poly.length], [0, 0, 0]);
    let n = nrm(crs(sub(poly[1], poly[0]), sub(poly[2], poly[0])));
    if (dot(n, sub(cen, centre)) < 0) { poly = [...poly].reverse(); n = n.map((v) => -v); }
    const base = Pz.length / 3;
    for (const p of poly) { Pz.push(p[0] + x, p[1] + y, p[2] + z); N.push(...n); }
    for (let i = 1; i < poly.length - 1; i++) I.push(base, base + i, base + i + 1);
  }
  return pushPart(mat, Pz, N, I);
}
/** Regular n-gon in the xy plane with a flat bottom edge on y = 0 (circumradius R), as [x, y]. */
const ngon = (n, R) => Array.from({ length: n }, (_, k) => { const a = -Math.PI / 2 + Math.PI / n + (2 * Math.PI * k) / n; return [R * Math.cos(a), R * Math.sin(a) + R * Math.cos(Math.PI / n)]; });
/** A prism lying on a side face, the polygon facing front (+z); length L along z. */
function prismLying(mat, n, R, L, pos) {
  const poly = ngon(n, R), top = Math.max(...poly.map((p) => p[1])), polys = [poly.map(([x, y]) => [x, y, L / 2]), poly.map(([x, y]) => [x, y, -L / 2])];
  for (let k = 0; k < n; k++) { const a = poly[k], b = poly[(k + 1) % n]; polys.push([[a[0], a[1], -L / 2], [b[0], b[1], -L / 2], [b[0], b[1], L / 2], [a[0], a[1], L / 2]]); }
  return solid(mat, polys, [0, top / 2, 0], pos);
}
/** A pyramid standing on an n-gon base (circumradius R) with an edge toward the front. */
function pyramid(mat, n, R, h, pos) {
  const base = Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 + Math.PI / n + (2 * Math.PI * k) / n; return [R * Math.cos(a), 0, R * Math.sin(a)]; });
  const polys = [base]; for (let k = 0; k < n; k++) polys.push([base[k], base[(k + 1) % n], [0, h, 0]]);
  return solid(mat, polys, [0, h / 4, 0], pos);
}
/** A body of revolution from a profile [[r, y, nr, ny], ...] (own normals per point so edges can stay crisp). */
function lathe(mat, prof, seg, [x, y, z]) {
  const Pz = [], N = [], I = [];
  for (const [r, h, nr, nh] of prof) for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, co = Math.cos(a), si = Math.sin(a); Pz.push(x + r * co, y + h, z + r * si); N.push(nr * co, nh, nr * si); }
  for (let j = 0; j < prof.length - 1; j++) for (let s = 0; s < seg; s++) { const k = j * (seg + 1) + s; I.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
  return pushPart(mat, Pz, N, I);
}
const cone = (mat, r, h, pos, seg = 24) => { const l = Math.hypot(r, h), nr = h / l, ny = r / l; return lathe(mat, [[0, 0, 0, -1], [r, 0, 0, -1], [r, 0, nr, ny], [0, h, nr, ny]], seg, pos); };
const sphere = (mat, R, pos, seg = 22, lat = 11) => lathe(mat, Array.from({ length: lat + 1 }, (_, i) => { const f = -Math.PI / 2 + (Math.PI * i) / lat; return [R * Math.cos(f), R + R * Math.sin(f), Math.cos(f), Math.sin(f)]; }), seg, pos);
const dome = (mat, R, pos, seg = 22, lat = 7) => lathe(mat, [[0, 0, 0, -1], [R, 0, 0, -1], ...Array.from({ length: lat + 1 }, (_, i) => { const f = (Math.PI / 2) * (i / lat); return [R * Math.cos(f), R * Math.sin(f), Math.cos(f), Math.sin(f)]; })], seg, pos);
/** A flat extruded convex polygon (xy, thickness t along z), centred at pos. */
function slab(mat, pts, t, pos) {
  const polys = [pts.map(([x, y]) => [x, y, t / 2]), pts.map(([x, y]) => [x, y, -t / 2])];
  for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; polys.push([[a[0], a[1], -t / 2], [b[0], b[1], -t / 2], [b[0], b[1], t / 2], [a[0], a[1], t / 2]]); }
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return solid(mat, polys, [cx, cy, 0], pos);
}

// ---- drawings
const NAMES = [[['원기둥', '밑면 2개'], ['원뿔', '꼭짓점 1개'], ['구', '어디서 봐도 원'], ['반구', '구의 반쪽']],
  [['정육면체', '정사각형 6개'], ['직육면체', '직사각형 6개'], ['삼각기둥', '밑면 삼각형'], ['오각기둥', '밑면 오각형']],
  [['삼각뿔', '밑면 삼각형'], ['사각뿔', '밑면 사각형'], ['오각뿔', '밑면 오각형'], ['육각뿔', '밑면 육각형']]];
const GROUP = ['둥근 입체도형', '기둥 모양', '뿔 모양'];
const stripSvg = (names, k) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><rect width="512" height="64" fill="#fffaf0"/><rect x="2" y="2" width="508" height="60" rx="8" fill="none" stroke="#e2d6bd" stroke-width="3"/>
${names.map(([n, s], i) => `<text x="${71 + i * 123}" y="29" ${FONT} font-size="${n.length > 3 ? 23 : 26}" fill="#4f4438" text-anchor="middle">${n}</text><text x="${71 + i * 123}" y="52" ${FONT} font-size="13" fill="#8a7a66" text-anchor="middle">${s}</text>`).join('')}
${[0, 1, 2].map((i) => `<line x1="${132 + i * 123}" y1="10" x2="${132 + i * 123}" y2="54" stroke="#e2d6bd" stroke-width="2"/>`).join('')}</svg>`;
const titleSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><rect width="512" height="64" rx="12" fill="#fffaf0"/><rect x="3" y="3" width="506" height="58" rx="10" fill="none" stroke="#9ccbbd" stroke-width="4"/>
<circle cx="40" cy="32" r="14" fill="#9fd3c0"/><polygon points="436,46 458,46 447,18" fill="#f2c6ab" transform="translate(-3 0)"/><rect x="474" y="19" width="26" height="26" rx="3" fill="#f0de9c" transform="translate(-8 0)"/>
<text x="256" y="44" ${FONT} font-size="36" fill="#4f4438" text-anchor="middle">기하 입체도형 진열대</text></svg>`;
const tableSvg = () => {
  const rows = [['정육면체', 6, 12, 8], ['삼각기둥', 5, 9, 6], ['오각기둥', 7, 15, 10], ['삼각뿔', 4, 6, 4], ['사각뿔', 5, 8, 5], ['오각뿔', 6, 10, 6], ['육각뿔', 7, 12, 7]];
  const col = (x0, items) => `<g ${FONT} font-size="17" fill="#4f4438" text-anchor="middle"><text x="${x0 + 50}" y="46" font-size="14" fill="#7a6d5e">도형</text><text x="${x0 + 128}" y="46" font-size="14" fill="#d8665c">면</text><text x="${x0 + 168}" y="46" font-size="14" fill="#4a7fb5">모서리</text><text x="${x0 + 214}" y="46" font-size="14" fill="#5a9a6a">꼭짓점</text>
${items.map(([n, f, e, v], i) => `<line x1="${x0}" y1="${56 + i * 21}" x2="${x0 + 236}" y2="${56 + i * 21}" stroke="#e5dac2" stroke-width="1.5"/><text x="${x0 + 50}" y="${74 + i * 21}">${n}</text><text x="${x0 + 128}" y="${74 + i * 21}" fill="#d8665c">${f}</text><text x="${x0 + 168}" y="${74 + i * 21}" fill="#4a7fb5">${e}</text><text x="${x0 + 214}" y="${74 + i * 21}" fill="#5a9a6a">${v}</text>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="14" fill="#fffaf0"/><rect x="4" y="4" width="504" height="120" rx="12" fill="none" stroke="#9ccbbd" stroke-width="4"/>
<text x="256" y="28" ${FONT} font-size="19" fill="#4f4438" text-anchor="middle">면 · 모서리 · 꼭짓점 세어 보기</text>${col(12, rows.slice(0, 4))}${col(264, rows.slice(4))}<text x="386" y="150" ${FONT} font-size="12" fill="#7a6d5e" text-anchor="middle"></text></svg>`;
};

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], tx = [];
  const tex = (name, t) => { materials.push({ name, texture: tx.push(t) - 1 }); return materials.length - 1; };
  const col = (name, color) => { materials.push({ name, color }); return materials.length - 1; };
  const MINT = tex('Frame', paintTexture(P.mint, { seed: 21 })), BIRCH = tex('Shelf', woodTexture('birch', { seed: 23 }));
  const PEG = tex('Pegboard', texture(256, (u, v) => { const fu = (u * 16) % 1, fv = (v * 16) % 1, d = Math.hypot(fu - 0.5, fv - 0.5), k = 1 + (fbm(u, v, 6, 3) - 0.5) * 0.05; return d < 0.11 ? [176, 160, 134] : [P.cream[0] * k, P.cream[1] * k, P.cream[2] * k]; }));
  const TITLE = tex('Title', drawing(titleSvg(), 512, 64)), TABLE = tex('Table', drawing(tableSvg(), 512, 128));
  const STRIPS = NAMES.map((n, i) => tex('Strip' + i, drawing(stripSvg(n, i), 512, 64)));
  const C = (n, a, k = 1) => col(n, c(a, k));
  const CREAM = C('Mat', P.cream), CHAR = C('Rubber', P.charcoal, 0.8), STEEL = C('Steel', P.steel), CLAY = C('Coral', P.clay), WHITE = C('White', P.white), BRASS = C('Brass', P.brass);
  const SC = (n, a) => col(n, c(a));
  const S_MINT = SC('SMint', [132, 208, 176]), S_PEACH = SC('SPeach', [244, 172, 132]), S_SKY = SC('SSky', [132, 188, 226]), S_LILAC = SC('SLilac', [182, 160, 220]), S_BUTTER = SC('SButter', [242, 212, 112]), S_BLUSH = SC('SBlush', [238, 156, 170]), S_SAGE = SC('SSage', [158, 198, 134]);
  const RED = col('Red', [0.88, 0.36, 0.32, 1]), BLUE = col('Blue', [0.36, 0.55, 0.78, 1]), NOTCH = col('Notch', [0.45, 0.4, 0.34, 1]);
  const px = W / 2 - 0.0375, iw = 2 * px - 0.045, S = [0.34, 0.62, 0.9], XS = [-0.33, -0.11, 0.11, 0.33], Z0 = -0.015;
  // --- base, side panels, pegboard back, apron, header
  roundedBox(CHAR, 0, 0.012, 0, W - 0.06, 0.024, D - 0.06, 0.008, { seg: 1, res: 0.6 });
  roundedBox(MINT, 0, 0.05, 0, W, 0.06, D, 0.02, { seg: 2, res: 0.5, uv: 0.5 });
  for (const sx of [-1, 1]) {
    roundedBox(MINT, sx * px, 0.66, 0, 0.045, 1.18, 0.5, 0.012, { seg: 1, res: 0.6, uv: 0.5 });
    roundedBox(CHAR, sx * (px + 0.0225), 1.02, 0, 0.006, 0.02, 0.14, 0.003, { seg: 1, res: 1 });
    for (const y of [0.2, 0.55, 0.85]) cylinder(STEEL, sx * (px + 0.023), y, 0.2, 0.007, 0.004, { axis: 'x', seg: 6, uv: 0.1 });
  }
  roundedBox(PEG, 0, 0.66, -0.255, iw, 1.16, 0.02, 0.004, { seg: 1, res: 0.6, uv: 0.4 });
  roundedBox(MINT, 0, 0.175, 0.0, iw, 0.21, 0.5, 0.012, { seg: 1, res: 0.6, uv: 0.5 });
  decal(TABLE, 0, 0.175, 0.2515, 0.78, 0.195, '+z');
  roundedBox(MINT, 0, 1.2, 0.205, W, 0.1, 0.08, 0.02, { seg: 2, res: 0.5, uv: 0.5 });
  roundedBox(MINT, 0, 1.2, -0.22, W, 0.1, 0.05, 0.015, { seg: 1, res: 0.5, uv: 0.5 });
  decal(TITLE, 0, 1.2, 0.2455, 0.62, 0.0775, '+z');
  for (const sx of [-1, 1]) cylinder(STEEL, sx * 0.4, 1.2, 0.2455, 0.008, 0.004, { axis: 'z', seg: 6, uv: 0.1 });
  // --- shelves
  S.forEach((ty, k) => {
    roundedBox(BIRCH, 0, ty - 0.015, -0.005, iw, 0.03, 0.48, 0.008, { seg: 1, res: 0.5, uv: 0.6 });
    roundedBox(BIRCH, 0, ty - 0.03, 0.2325, iw, 0.06, 0.02, 0.006, { seg: 1, res: 0.5, uv: 0.6 });
    decal(STRIPS[2 - k], 0, ty - 0.03, 0.2430, iw - 0.03, 0.05, '+z');
    for (const sx of [-1, 1]) roundedBox(MINT, sx * (iw / 2 - 0.012), ty - 0.065, -0.05, 0.02, 0.03, 0.3, 0.006, { seg: 1, res: 0.5 });
    XS.forEach((x) => roundedBox(CREAM, x, ty + 0.003, Z0, 0.17, 0.006, 0.17, 0.003, { seg: 1, res: 1 }));
  });
  // ===== top shelf: round solids
  { const y0 = S[2] + 0.006, B = y0;
    cylinder(S_MINT, XS[0], B + 0.075, Z0, 0.05, 0.15, { seg: 26, bevel: 0.006, uv: 0.2, res: 0.5 });
    cone(S_PEACH, 0.058, 0.17, [XS[1], B, Z0]);
    sphere(S_SKY, 0.07, [XS[2], B, Z0]);
    dome(S_LILAC, 0.072, [XS[3], B, Z0]);
  }
  // ===== middle shelf: cube (with a marked vertex, edge and face), cuboid, triangular and pentagonal prisms
  { const B = S[1] + 0.006;
    roundedBox(S_BUTTER, XS[0], B + 0.06, Z0, 0.12, 0.12, 0.12, 0.005, { seg: 1, res: 1 });
    roundedBox(WHITE, XS[0], B + 0.1205, Z0, 0.1, 0.003, 0.1, 0.0015, { seg: 1, res: 1 });
    box(BLUE, XS[0], B + 0.12, Z0 + 0.06, 0.12, 0.009, 0.009);
    roundedBox(RED, XS[0] + 0.06, B + 0.12, Z0 + 0.06, 0.024, 0.024, 0.024, 0.012, { seg: 2, res: 1 });
    roundedBox(S_BLUSH, XS[1], B + 0.075, Z0, 0.1, 0.15, 0.075, 0.005, { seg: 1, res: 1 });
    prismLying(S_SAGE, 3, 0.082, 0.13, [XS[2], B, Z0]);
    prismLying(S_SKY, 5, 0.068, 0.12, [XS[3], B, Z0]);
  }
  // ===== bottom shelf: pyramids with 3, 4, 5, 6 sides
  { const B = S[0] + 0.006;
    pyramid(S_LILAC, 3, 0.085, 0.15, [XS[0], B, Z0 + 0.01]); pyramid(S_MINT, 4, 0.085, 0.15, [XS[1], B, Z0]);
    pyramid(S_PEACH, 5, 0.075, 0.15, [XS[2], B, Z0]); pyramid(S_BUTTER, 6, 0.07, 0.15, [XS[3], B, Z0]);
  }
  // --- tools on the pegboard (top band): ruler, set square, protractor on pegs
  const ty = 1.07;
  grp(() => { roundedBox(S_BUTTER, 0, 0, 0, 0.2, 0.026, 0.005, 0.002, { seg: 1, res: 1 }); for (let i = 0; i < 12; i++) box(NOTCH, -0.09 + i * 0.0165, 0.0095, 0.0027, 0.0014, i % 5 ? 0.007 : 0.011, 0.001); }, { move: [-0.05, ty + 0.025, -0.241] });
  slab(S_LILAC, [[-0.04, -0.03], [0.04, -0.03], [-0.04, 0.04]], 0.005, [-0.31, ty + 0.025, -0.241]);
  grp(() => { slab(S_SKY, Array.from({ length: 13 }, (_, i) => [Math.cos((Math.PI * i) / 12) * 0.045, Math.sin((Math.PI * i) / 12) * 0.045 - 0.022]), 0.004, [0, 0, 0]); }, { move: [0.27, ty + 0.03, -0.241] });
  for (const [x, y] of [[-0.14, 0], [0.04, 0], [-0.33, 0.02], [0.27, 0.02]]) cylinder(STEEL, x, ty + 0.025 + y, -0.243, 0.004, 0.012, { axis: 'z', seg: 6, uv: 0.1 });
  return { materials, textures: await Promise.all(tx), bake: { strength: 0.45, far: 0.28 } };
}
