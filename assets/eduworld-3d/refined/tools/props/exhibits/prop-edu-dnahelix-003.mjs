// DNA double helix model (DNA 이중 나선 조형물): a right-handed B-DNA helix, two sugar-phosphate backbones (navy)
// with cream beads, 35 base pairs (A-T with 2 hydrogen-bond dots, G-C with 3; purines are the longer half), 10 pairs
// per turn, an offset between the strands that leaves a wide and a narrow groove. Stands on a plinth with a
// sloped legend plate (the four bases and their colours), a title plaque and two flag signs (염기쌍, 뼈대).
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, labelTexture, drawing } from '../../style.mjs';
// ---- local helpers (own copy; the kit has no spheres, swept tubes or extruded outlines)
const addPart = (material, P, N, U, I) => {
  for (let i = 0; i < I.length; i += 3) { // wind every triangle to face along its vertex normal
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * N[a] + n[1] * N[a + 1] + n[2] * N[a + 2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  }
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part); return part;
};
/** An ellipsoid (a sphere when rx = ry = rz), u around, v pole to pole (0..1 over the whole surface). */
function ellipsoid(material, cx, cy, cz, rx, ry, rz, { seg = 10, rings = 6 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let s = 0; s <= seg; s++) {
    const t = (j / rings) * Math.PI, a = (s / seg) * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a);
    P.push(cx + rx * x, cy + ry * y, cz + rz * z);
    const n = [x / rx, y / ry, z / rz], l = Math.hypot(...n) || 1; N.push(n[0] / l, n[1] / l, n[2] / l); U.push(s / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let s = 0; s < seg; s++) { const k = j * (seg + 1) + s; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  return addPart(material, P, N, U, I);
}
/** A tube swept along points `pts` (radius a number or r(i, t01)); one part per `chunk` segments so baked shade stays local. */
function tube(material, pts, radius, { seg = 8, chunk = 1, caps = true, uv = 0.1 } = {}) {
  const n = pts.length, rad = typeof radius === 'function' ? radius : () => radius, T = [], Nn = [], B = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a) || 1, unit = (a) => a.map((v) => v / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < n; i++) T.push(unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  let ref = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], nrm = unit(crs(crs(T[0], ref), T[0]));
  for (let i = 0; i < n; i++) { // parallel transport
    if (i) { nrm = nrm.map((v, k) => v - T[i][k] * (nrm[0] * T[i][0] + nrm[1] * T[i][1] + nrm[2] * T[i][2])); nrm = unit(nrm); }
    Nn.push(nrm); B.push(crs(T[i], nrm));
  }
  const ring = (i, P, N, U, v) => {
    const r = rad(i, i / (n - 1));
    for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), d = [0, 1, 2].map((k) => Nn[i][k] * c + B[i][k] * sn);
      P.push(pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r); N.push(...d); U.push((s / seg) * 2 * Math.PI * r / uv, v); }
  };
  let along = 0;
  for (let i0 = 0; i0 < n - 1; i0 += chunk) {
    const i1 = Math.min(n - 1, i0 + chunk), P = [], N = [], U = [], I = []; let v = along;
    for (let i = i0; i <= i1; i++) { if (i > i0) v += len(sub(pts[i], pts[i - 1])) / uv; ring(i, P, N, U, v); }
    along = v; const rows = i1 - i0 + 1;
    for (let j = 0; j < rows - 1; j++) for (let s = 0; s < seg; s++) { const k = j * (seg + 1) + s; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
    const cap = (i, sgn) => { const base = P.length / 3, c = pts[i]; P.push(...c); N.push(...T[i].map((x) => x * sgn)); U.push(0.5, 0.5);
      for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, d = [0, 1, 2].map((k) => Nn[i][k] * Math.cos(a) + B[i][k] * Math.sin(a)), r = rad(i, i / (n - 1));
        P.push(c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r); N.push(...T[i].map((x) => x * sgn)); U.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }
      for (let s = 0; s < seg; s++) I.push(base, base + 1 + s, base + 2 + s); };
    if (caps && i0 === 0) cap(0, -1); if (caps && i1 === n - 1) cap(n - 1, 1);
    addPart(material, P, N, U, I);
  }
}
/** A straight round bar from a to b. */
const bar = (material, a, b, r, o = {}) => tube(material, [a, b], r, { seg: 8, ...o });
/** A flat extruded outline (x, z points around a centre that sees them all: a fan) `thick` tall from y0; `map` = [minX, minZ, maxX, maxZ] for the texture. */
function slab(material, outline, y0, thick, map, { sideMaterial = material } = {}) {
  const [x0, z0, x1, z1] = map, uvOf = (x, z) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)];
  const cx = outline.reduce((a, p) => a + p[0], 0) / outline.length, cz = outline.reduce((a, p) => a + p[1], 0) / outline.length;
  const mk = (y, ny, flip) => { const P = [cx, y, cz], N = [0, ny, 0], U = [...uvOf(cx, cz)], I = [];
    outline.forEach((p) => { P.push(p[0], y, p[1]); N.push(0, ny, 0); U.push(...uvOf(p[0], p[1])); });
    for (let i = 0; i < outline.length; i++) { const a = 1 + i, b = 1 + ((i + 1) % outline.length); I.push(0, flip ? b : a, flip ? a : b); }
    return [P, N, U, I]; };
  const top = mk(y0 + thick, 1, true), bot = mk(y0, -1, false);
  addPart(material, ...top); addPart(material, ...bot);
  const P = [], N = [], U = [], I = [], m = outline.length;
  outline.forEach((p, i) => { const q = outline[(i + 1) % m], e = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...e) || 1, nn = [e[1] / l, 0, -e[0] / l], k = P.length / 3;
    P.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y0 + thick, q[1], p[0], y0 + thick, p[1]); for (let t = 0; t < 4; t++) { N.push(...nn); U.push(0.5, 0.5); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  addPart(sideMaterial, P, N, U, I);
}
const lin = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];   // sRGB palette colour as a linear factor


const BASES = { A: PALETTE.blush, T: PALETTE.butter, G: PALETTE.lilac, C: PALETTE.mint };
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
const SEQ = 'GATTACAGCTTAGGCATCGATCCGTAAGCTGATAC';

export default async function make({ w: W, d: D, h: H }) {
  const SKY = 0, WOOD = 1, NAVY = 2, LEGEND = 3, TITLE = 4, FLAG1 = 5, FLAG2 = 6, RUBBER = 7, BEAD = 8, STEEL = 9, WHITE = 10, BA = 11, BT = 12, BG = 13, BC = 14;
  const baseMat = { A: BA, T: BT, G: BG, C: BC };
  const o = { seg: 2, res: 0.2, uv: 0.5 };
  // ---- plinth: lower slab with a rounded edge, a birch top slab, rubber feet, a hub disc the helix stands on
  const foot = 0.012, lowH = 0.058, upH = 0.042, topY = foot + lowH + upH;
  roundedBox(SKY, 0, foot + lowH / 2, 0, W, lowH, D, 0.016, { seg: 3, res: 0.2, uv: 0.4 });
  roundedBox(WOOD, 0, foot + lowH + upH / 2, 0, W - 0.07, upH, D - 0.07, 0.01, { seg: 2, res: 0.2, uv: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(RUBBER, sx * (W / 2 - 0.05), foot / 2, sz * (D / 2 - 0.05), 0.026, foot, { seg: 10, caps: false, res: 1 });
  const cz = -0.1, R = 0.145;
  cylinder(SKY, 0, topY + 0.011, cz, 0.2, 0.022, { seg: 28, bevel: 0.008, res: 1, uv: 0.4 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; cylinder(STEEL, Math.sin(a) * 0.18, topY + 0.0225, cz + Math.cos(a) * 0.18, 0.007, 0.004, { seg: 8, res: 1 }); } // screw heads on the hub
  // ---- the helix: right-handed (the strands climb to the right on the near side), 10 base pairs per turn
  const pitch = 0.337, y0 = topY + 0.03, y1 = H - 0.022, offset = (150 * Math.PI) / 180, turns = (y1 - y0) / pitch, step = pitch / 10;
  const at = (k, y) => { const th = (2 * Math.PI * (y - y0)) / pitch + 0.9 + k * offset; return [Math.sin(th) * R, y, cz + Math.cos(th) * R]; };
  for (let k = 0; k < 2; k++) {
    const pts = []; const n = Math.round(turns * 20);
    for (let i = 0; i <= n; i++) pts.push(at(k, y0 + (i / n) * (y1 - y0)));
    tube(NAVY, pts, 0.0145, { seg: 8, chunk: 1, uv: 0.1 });
  }
  const nPairs = 34;
  for (let i = 0; i < nPairs; i++) {
    const y = y0 + 0.045 + i * step, p1 = at(0, y), p2 = at(1, y), b1 = SEQ[i % SEQ.length], b2 = COMP[b1];
    const purine = b1 === 'A' || b1 === 'G', f = purine ? 0.56 : 0.44, joint = [0, 1, 2].map((q) => p1[q] + (p2[q] - p1[q]) * f);
    const dir = [p2[0] - p1[0], 0, p2[2] - p1[2]], L = Math.hypot(...dir), u = dir.map((v) => v / L), gap = 0.014;
    const j1 = joint.map((v, q) => v - u[q] * gap / 2), j2 = joint.map((v, q) => v + u[q] * gap / 2);
    bar(baseMat[b1], p1, j1, 0.0078, { seg: 6 }); bar(baseMat[b2], j2, p2, 0.0078, { seg: 6 });
    const nb = b1 === 'A' || b1 === 'T' ? 2 : 3;
    for (let q = 0; q < nb; q++) { const dy = (q - (nb - 1) / 2) * 0.0105; bar(WHITE, [j1[0], y + dy, j1[2]], [j2[0], y + dy, j2[2]], 0.0026, { seg: 4, caps: false }); }
    for (const p of [p1, p2]) ellipsoid(BEAD, p[0], p[1], p[2], 0.0215, 0.0215, 0.0215, { seg: 7, rings: 4 }); // sugar / phosphate beads
  }
  for (let k = 0; k < 2; k++) { const e = at(k, y1); ellipsoid(BEAD, e[0], e[1], e[2], 0.021, 0.021, 0.021, { seg: 7, rings: 4 }); }
  // ---- sloped legend console on the front, title plaque, flag signs
  const px = 0, pz = 0.215, py = topY + 0.036;
  roundedBox(SKY, 0, topY + 0.04, 0.125, 0.5, 0.08, 0.07, 0.012, { seg: 1, res: 0.3, uv: 0.4 });
  const slabC = [px, py, pz];
  const pl = roundedBox(SKY, px, py, pz, 0.52, 0.062, 0.19, 0.012, { seg: 1, res: 0.3, uv: 0.4 }); transform(pl, { rotX: 28, about: slabC });
  const lg = decal(LEGEND, px, py + 0.0315, pz, 0.46, 0.17, 'up'); transform(lg, { rotX: 28, about: slabC }); lg.box = pl.box; // (inside the plate's own box: no shade from it)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // four screws in the legend corners
    const s = cylinder(STEEL, sx * 0.235, py + 0.0325, pz + sz * 0.08, 0.0065, 0.004, { seg: 8, res: 1 }); transform(s, { rotX: 28, about: slabC }); s.box = pl.box;
  }
  decal(TITLE, 0, foot + lowH / 2, D / 2 + 0.0008, 0.4, 0.045, '+z');
  // flag signs: a thin steel pole standing on the plinth, a plate at the top, pointing at the helix part
  const flag = (mat, x, z, hgt, facingLeft) => {
    cylinder(STEEL, x, topY + hgt / 2, z, 0.0045, hgt, { seg: 8, res: 1 });
    cylinder(STEEL, x, topY + 0.006, z, 0.016, 0.012, { seg: 10, bevel: 0.004, res: 1 });
    roundedBox(WOOD, x + (facingLeft ? -0.085 : 0.085), topY + hgt - 0.02, z, 0.18, 0.064, 0.01, 0.004, { seg: 1, res: 0.2, uv: 0.5 });
    decal(mat, x + (facingLeft ? -0.085 : 0.085), topY + hgt - 0.02, z + 0.0055, 0.168, 0.055, '+z');
  };
  flag(FLAG1, 0.285, 0.0, 0.62, true);
  flag(FLAG2, -0.285, 0.0, 0.95, false);
  const col = (x, c, L, name) => `<circle cx="${x}" cy="66" r="17" fill="${c}"/><text x="${x}" y="73" font-size="22" text-anchor="middle">${L}</text><text x="${x}" y="108" font-size="20" text-anchor="middle">${name}</text>`;
  const legend = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="190"><rect width="512" height="190" fill="#fffaf0"/><rect x="4" y="4" width="504" height="182" rx="14" fill="none" stroke="#b0d0e0" stroke-width="5"/>
  <g font-family="WenQuanYi Zen Hei" fill="#5d5144"><text x="256" y="34" font-size="24" text-anchor="middle">염기는 짝이 정해져 있어요</text>
  ${col(72, '#ecbec4', 'A', '아데닌')}${col(184, '#f0dea0', 'T', '타이민')}${col(328, '#ccc0e2', 'G', '구아닌')}${col(440, '#b2decd', 'C', '사이토신')}
  <rect x="40" y="122" width="34" height="18" rx="8" fill="#ecbec4"/><rect x="74" y="122" width="34" height="18" rx="8" fill="#f0dea0"/><text x="118" y="138" font-size="18">A-T (2개 결합)</text>
  <rect x="270" y="122" width="34" height="18" rx="8" fill="#ccc0e2"/><rect x="304" y="122" width="34" height="18" rx="8" fill="#b2decd"/><text x="348" y="138" font-size="18">G-C (3개 결합)</text>
  <text x="256" y="172" font-size="18" text-anchor="middle" fill="#7a6a5a">오른쪽으로 감겨요 · 한 바퀴에 염기쌍 10개</text></g></svg>`;
  const flagSvg = (t, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="92"><rect width="280" height="92" fill="#fffaf0"/><rect x="4" y="4" width="272" height="84" rx="12" fill="none" stroke="${c}" stroke-width="5"/><text x="140" y="58" font-family="WenQuanYi Zen Hei" font-size="34" fill="#5d5144" text-anchor="middle">${t}</text></svg>`;
  return {
    materials: [
      { name: 'PlinthSky', texture: 0 }, { name: 'PlinthWood', texture: 1 }, { name: 'Backbone', texture: 2 }, { name: 'Legend', texture: 3 }, { name: 'Title', texture: 4 },
      { name: 'Flag1', texture: 5 }, { name: 'Flag2', texture: 6 }, { name: 'Rubber', color: [0.32, 0.31, 0.3, 1] }, { name: 'Bead', color: lin(PALETTE.ivory) }, { name: 'Steel', color: [0.72, 0.73, 0.74, 1] }, { name: 'HBond', color: lin(PALETTE.white) },
      { name: 'BaseA', color: lin(PALETTE.blush) }, { name: 'BaseT', color: lin(PALETTE.butter) }, { name: 'BaseG', color: lin(PALETTE.lilac) }, { name: 'BaseC', color: lin(PALETTE.mint) },
    ],
    textures: [await paintTexture(PALETTE.sky), await woodTexture('birch', { size: 256 }), await paintTexture(PALETTE.navy, { chips: 1.1, size: 128 }),
      await drawing(legend, 512, 190), await labelTexture([{ text: 'DNA 이중 나선', size: 40, color: '#4a6a82' }], { width: 480, height: 76, border: '#b0d0e0', out: [512, 80] }),
      await drawing(flagSvg('염기쌍 ▶', '#e7a3a3'), 280, 92), await drawing(flagSvg('◀ 뼈대 (당·인산)', '#b2decd').replace('font-size="34"', 'font-size="28"'), 280, 92)],
  };
}
