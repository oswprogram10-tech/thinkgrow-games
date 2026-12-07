// A single raised seodang hall, paljak roof and walled front courtyard, as in the original.
// The gate's outer door plane is the catalog entrance: (0, 0, +2.45), facing +z.
import { allParts, box as kitBox, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
function box(...args) { const p = kitBox(...args); p.solidBox = true; return p; }

// Drop only rectangular faces completely enclosed by another opaque, axis-aligned solid.
function omitBuriedFaces() {
  const solids = allParts().filter(p => p.solidBox);
  for (const p of solids) {
    if (p.positions.length !== 72) continue;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let face = 0; face < 6; face++) {
      const start = face * 4, n = p.normals.slice(start * 3, start * 3 + 3);
      const pts = Array.from({ length: 4 }, (_, i) => p.positions.slice((start + i) * 3, (start + i) * 3 + 3));
      const center = [0, 1, 2].map(k => pts.reduce((s, v) => s + v[k] / 4, 0));
      const hidden = solids.some(q => q !== p && pts.every(v => v.every((x, k) => {
        const sample = x * 0.9999 + center[k] * 0.0001 + n[k] * 0.0003;
        return sample >= q.box.min[k] && sample <= q.box.max[k];
      })));
      if (hidden) continue;
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(...pts[i]); normals.push(...p.normals.slice((start + i) * 3, (start + i) * 3 + 3));
        uvs.push(...p.uvs.slice((start + i) * 2, (start + i) * 2 + 2));
      }
      const original = p.indices.slice(face * 6, face * 6 + 6);
      indices.push(...original.map(i => i - start + base));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  }
}

// Solid-colour bevels, foliage poles and cylinder caps can share identical vertices.
// Textured surfaces keep their face-specific UVs untouched.
function weldSolidColors(materials) {
  for (const p of allParts()) {
    if (materials[p.material].texture !== undefined) continue;
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < p.positions.length / 3; i++) {
      const v = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...v, ...n].map(x => Math.round(x * 1e6)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...v); normals.push(...n); uvs.push(0, 0); }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  }
}

// Small local mesh helpers let the hipped, gently swept tiled roof retain its original silhouette.
function patch(material, nu, nv, at, uvScale = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = at(u, v), e = 0.0001;
    const a = at(Math.min(1, u + e), v), b = at(Math.max(0, u - e), v);
    const c = at(u, Math.min(1, v + e)), d = at(u, Math.max(0, v - e));
    let n = unit(cross(a.map((x, k) => x - b[k]), c.map((x, k) => x - d[k])));
    if (n[1] < 0) n = n.map(x => -x);
    positions.push(...p); normals.push(...n); uvs.push(u * uvScale, v * uvScale);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1;
    const p = positions.slice(a * 3, a * 3 + 3), q = positions.slice(b * 3, b * 3 + 3), r = positions.slice(c * 3, c * 3 + 3);
    const normal = cross(q.map((x, k) => x - p[k]), r.map((x, k) => x - p[k]));
    indices.push(...(normal[1] >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

function beam(material, a, b, width, depth = width) {
  const v = b.map((x, k) => x - a[k]), length = Math.hypot(...v);
  const p = box(material, 0, 0, 0, width, length, depth, { uv: 0.8 });
  const direction = unit(v), axis = unit(cross([0, 1, 0], direction));
  const co = direction[1], si = Math.sqrt(Math.max(0, 1 - co * co));
  const rotate = v => {
    const cr = cross(axis, v), dot = axis.reduce((s, x, k) => s + x * v[k], 0);
    return v.map((x, k) => x * co + cr[k] * si + axis[k] * dot * (1 - co));
  };
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = rotate(p.positions.slice(i, i + 3)), n = rotate(p.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) { p.positions[i + k] = v[k] + (a[k] + b[k]) / 2; p.normals[i + k] = n[k]; }
  }
  transform(p, {}); p.solidBox = false; return p;
}

function atlasDecal(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v]; return p;
}

function crown(material, x, y, z, w, h, d) {
  const p = patch(material, 8, 5, (u, v) => {
    const a = u * Math.PI * 2, b = v * Math.PI;
    return [x + Math.cos(a) * Math.sin(b) * w / 2, y + Math.cos(b) * h / 2, z + Math.sin(a) * Math.sin(b) * d / 2];
  });
  // Spherical foliage needs radial normals and outward winding rather than roof normals.
  p.normals = p.positions.flatMap((_, i) => i % 3 ? [] : unit([(p.positions[i] - x) / w ** 2, (p.positions[i + 1] - y) / h ** 2, (p.positions[i + 2] - z) / d ** 2]));
  p.indices = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const a = j * 9 + i; p.indices.push(a, a + 1, a + 10, a, a + 10, a + 9); }
}

export default async function make(row) {
  const M = { wood: 0, wall: 1, roof: 2, stone: 3, glass: 4, art: 5, ridge: 6, oak: 7, brass: 8, cream: 9, leaf: 10, mint: 11, clay: 12, dark: 13, sage: 14, gate: 15, peach: 16, steel: 17, paper: 18 };
  const materials = [
    { name: 'Warm walnut timber', texture: 0 }, { name: 'Lime plaster', texture: 1 },
    { name: 'Muted blue-grey giwa tiles', texture: 2 }, { name: 'Warm dressed granite', texture: 3 },
    { name: 'Opaque reflected classroom glass', texture: 4 }, { name: 'Korean signs and classroom drawing', texture: 5 },
    { name: 'Raised ceramic tile rolls', color: rgb(P.navy) }, { name: 'Oiled oak trim', color: rgb(WOODS.oak.base) },
    { name: 'Brass hardware', color: rgb(P.brass) }, { name: 'Linen and paper lanterns', color: rgb(P.cream) },
    { name: 'Sage tree foliage', color: rgb(P.sage) }, { name: 'Mint garden paint', color: rgb(P.mint) },
    { name: 'Terracotta garden pots', color: rgb(P.clay) }, { name: 'Charcoal ironwork', color: rgb(P.charcoal) },
    { name: 'Sage foliage', color: rgb(P.sage) }, { name: 'Front entrance gate doors', texture: 0 },
    { name: 'Peach blossoms and book covers', color: rgb(P.peach) }, { name: 'Matte steel service fittings', color: rgb(P.steel) },
    { name: 'Warm hanji panels', color: rgb(P.ivory) },
  ];
  const H = hex, oak = H(WOODS.oak.base), walnut = H(WOODS.walnut.base), ivory = H(P.ivory), navy = H(P.navy), teal = H(P.teal), sand = H(P.sand), cream = H(P.cream), clay = H(P.clay);
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    <rect x="1" y="1" width="254" height="77" rx="5" fill="${walnut}"/>
    <rect x="6" y="6" width="244" height="67" rx="3" fill="${cream}" stroke="${oak}" stroke-width="2"/>
    <text x="128" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="${walnut}">전통 한옥 서당</text>
    <text x="128" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${navy}">배움과 예절이 자라는 곳</text>
    <rect x="0" y="83" width="160" height="106" fill="${sand}"/>
    <rect x="4" y="88" width="152" height="70" fill="${cream}"/>
    <rect x="10" y="99" width="52" height="48" fill="${walnut}"/>
    <path d="M12 119H60M12 141H60" stroke="${oak}" stroke-width="3"/>
    <path d="M18 102V116M27 100V116M36 104V116M45 100V116M54 103V116M18 124V138M27 122V138M38 125V138M48 122V138" stroke="${teal}" stroke-width="6"/>
    <rect x="86" y="91" width="30" height="47" fill="${ivory}" stroke="${oak}" stroke-width="2"/>
    <text x="101" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${walnut}">배</text>
    <text x="101" y="127" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${walnut}">움</text>
    <path d="M0 165H160M0 179H160M30 157V189M84 157V189M137 157V189" stroke="${oak}" stroke-width="2"/>
    <path d="M25 157H134M34 159V176M125 159V176" stroke="${walnut}" stroke-width="7"/>
    <path d="M57 152L78 149L100 152V158L78 155L57 158Z" fill="${ivory}"/>
    <path d="M78 149V155" stroke="${oak}"/><rect x="113" y="140" width="10" height="11" rx="2" fill="${teal}"/>
    <path d="M115 141L111 129M119 141V127M122 141L126 130" stroke="${walnut}" stroke-width="2"/>
    <rect x="164" y="83" width="92" height="43" rx="5" fill="${navy}"/>
    <text x="210" y="113" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${ivory}">12-3</text>
    <rect x="164" y="131" width="92" height="58" rx="4" fill="${teal}"/>
    <text x="210" y="154" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${ivory}">서당 수업</text>
    <text x="210" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${ivory}">한글 · 서예</text>
    <rect x="0" y="195" width="160" height="61" fill="${navy}"/>
    <text x="80" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${ivory}">오늘의 배움</text>
    <text x="80" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${ivory}">가 · 나 · 다</text>
    <rect x="165" y="196" width="91" height="60" fill="${clay}"/>
    <text x="210" y="221" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ivory}">분리수거</text>
    <path d="M196 239H224M202 231L196 239L202 247M218 231L224 239L218 247" fill="none" stroke="${ivory}" stroke-width="2"/>
  </svg>`;
  const textures = [await woodTexture('walnut', { size: 256, marks: false }), await plasterTexture(P.cream, { size: 128 }), await roofTexture(P.navy, { size: 256, rows: 10 }), await concreteTexture(P.sand, { size: 128, joint: 0.65 }), await glassTexture({ tint: P.sky, size: 128 }), await drawing(artwork, 256, 256)];
  const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 1 });
  const tube = (m, x, y, z, r, h, axis = 'y') => cylinder(m, x, y, z, r, h, { axis, seg: 8, res: 10, uv: 1 });

  // Exact catalog footprint; a low garden curb and stone paving support every courtyard object.
  soft(M.stone, 0, 0.045, 0, row.w, 0.09, row.d, 0.025);
  box(M.sage, 0, 0.101, 0, 5.01, 0.022, 4.71);
  box(M.stone, 0, 0.125, 0.12, 4.78, 0.03, 4.38, { uv: 1.25 });
  // Raised granite foundation, exposed wooden maru porch, and courtyard-facing stairs.
  box(M.stone, 0, 0.275, -0.61, 4.17, 0.27, 3.17, { uv: 1, res: 0.9 });
  box(M.stone, 0, 0.465, -0.61, 4.06, 0.11, 3.07);
  box(M.wood, 0, 0.567, -0.58, 3.99, 0.095, 3.02);
  for (let i = 0; i < 15; i++) decal(M.oak, -1.86 + i * 0.266, 0.622, 0.73, 0.245, 0.39, 'up');
  for (const [z, y, w, d] of [[1.385, 0.23, 1.36, 0.45], [1.16, 0.355, 1.28, 0.39], [0.97, 0.485, 1.21, 0.31]]) box(M.stone, 0, y, z, w, 0.18, d);
  // One-storey cream hall with exposed timber posts and beams.
  box(M.wall, 0, 1.72, -0.65, 3.85, 2.20, 2.88, { res: 0.72, uv: 1.7 });
  for (const x of [-1.97, -0.68, 0.68, 1.97]) {
    box(M.wood, x, 1.73, 0.845, 0.13, 2.27, 0.14, { uv: 0.8 });
    box(M.wood, x, 1.73, -2.07, 0.13, 2.27, 0.14, { uv: 0.8 });
    box(M.stone, x, 0.66, 0.845, 0.22, 0.14, 0.22);
  }
  for (const z of [-1.23, -0.21]) for (const x of [-1.97, 1.97]) box(M.wood, x, 1.73, z, 0.13, 2.27, 0.13);
  for (const z of [-2.08, 0.85]) for (const y of [0.76, 2.59, 2.83]) box(M.wood, 0, y, z, 4.10, 0.13, 0.15);
  for (const x of [-1.97, 1.97]) for (const y of [0.76, 2.59, 2.83]) box(M.wood, x, y, -0.61, 0.14, 0.13, 3.02);

  function window(x, z, width, facing, room = false) {
    const start = allParts().length;
    box(M.wood, 0, 1.80, 0, width + 0.12, 1.43, 0.08);
    decal(M.glass, 0, 1.80, 0.045, width, 1.29, '+z');
    if (room) atlasDecal(M.art, 0, 1.68, 0.048, width - 0.04, 0.90, '+z', [0, 83 / 256, 160 / 256, 106 / 256]);
    for (const sx of [-1, 1]) box(M.oak, sx * width / 2, 1.80, 0.072, 0.045, 1.34, 0.035);
    for (const y of [1.15, 1.57, 2.02, 2.45]) decal(M.wood, 0, y, 0.098, width + 0.03, 0.041, '+z');
    for (let i = 1; i < 5; i++) decal(M.wood, width * (i / 5 - 0.5), 1.80, 0.099, 0.025, 1.30, '+z');
    box(M.oak, 0, 1.095, 0.055, width + 0.20, 0.075, 0.18);
    for (const part of allParts().slice(start)) transform(part, { rotY: facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0, move: [x, 0, z] });
  }
  for (const x of [-1.32, 1.32]) window(x, 0.94, 1.03, '+z', true);
  for (const x of [-1.31, 1.31]) window(x, -2.15, 1.02, '-z');
  for (const x of [-2.035, 2.035]) for (const z of [-1.48, -0.34]) window(x, z, 0.80, x > 0 ? '+x' : '-x', x > 0 && z > -1);
  // Two sliding hanji classroom doors above the maru, with brass pulls and lower timber panels.
  for (const x of [-0.29, 0.29]) {
    box(M.wood, x, 1.63, 0.96, 0.55, 1.95, 0.09);
    box(M.paper, x, 1.98, 1.009, 0.44, 1.11, 0.012);
    for (const dx of [-0.145, 0, 0.145]) box(M.wood, x + dx, 1.98, 1.026, 0.024, 1.12, 0.024);
    for (const y of [1.43, 1.79, 2.16, 2.54]) box(M.wood, x, y, 1.027, 0.47, 0.026, 0.024);
    box(M.oak, x, 0.98, 1.01, 0.41, 0.48, 0.015);
    box(M.brass, x + (x < 0 ? 0.19 : -0.19), 1.48, 1.033, 0.035, 0.16, 0.02);
  }
  for (const x of [-1.15, 1.15]) box(M.wood, x, 2.72, 1.03, 0.08, 0.12, 0.31);
  box(M.wood, 0, 2.70, 1.15, 2.74, 0.40, 0.10);
  atlasDecal(M.art, 0, 2.70, 1.203, 2.64, 0.37, '+z', [0, 0, 1, 78 / 256]);
  // Bracket capitals and short exposed rafters under all four eaves.
  for (const z of [-2.07, 0.85]) for (const x of [-1.97, -0.68, 0.68, 1.97]) {
    box(M.oak, x, 2.85, z, 0.31, 0.08, 0.23);
    box(M.wood, x, 2.92, z, 0.43, 0.07, 0.31);
  }
  for (let i = 0; i < 12; i++) for (const z of [-2.18, 1.02]) box(M.oak, -2.30 + i * 0.418, 2.94, z, 0.06, 0.08, 0.45);
  for (let i = 0; i < 7; i++) for (const x of [-2.30, 2.30]) box(M.oak, x, 2.94, -2.03 + i * 0.47, 0.42, 0.08, 0.06);

  // Original paljak form: broad lower hip, steep upper gable, restrained upturned corners.
  const cz = -0.58;
  function hipAt(side, u, t) {
    const along = side < 2 ? 2.55 + (1.76 - 2.55) * t : 1.83 + (0.73 - 1.83) * t;
    const out = side < 2 ? 1.83 + (0.73 - 1.83) * t : 2.55 + (1.76 - 2.55) * t;
    const v = (u * 2 - 1) * along, y = 2.98 + 0.60 * t ** 1.6 + 0.085 * Math.abs(u * 2 - 1) ** 6 * (1 - t);
    return side === 0 ? [v, y, cz + out] : side === 1 ? [-v, y, cz - out] : side === 2 ? [out, y, cz - v] : [-out, y, cz + v];
  }
  for (let side = 0; side < 4; side++) {
    patch(M.roof, side < 2 ? 10 : 7, 3, (u, t) => hipAt(side, u, t), 3);
    // Eave thickness is a continuous dark ceramic skirt, not a floating sheet.
    patch(M.ridge, side < 2 ? 16 : 10, 1, (u, t) => { const p = hipAt(side, u, 0); return [p[0], p[1] - t * 0.085, p[2]]; }, 3);
    const n = side < 2 ? 22 : 12;
    for (let i = 0; i <= n; i++) patch(M.ridge, 2, 3, (a, t) => {
      const u = Math.max(0, Math.min(1, i / n + (a - 0.5) * 0.013));
      const p = hipAt(side, u, t); p[1] += Math.sin(a * Math.PI) * 0.023 + 0.002; return p;
    }, 1);
  }
  for (const side of [-1, 1]) {
    const upper = (u, t) => [(u * 2 - 1) * 1.79, 3.58 + 0.91 * t ** 1.18, cz + side * 0.73 * (1 - t)];
    patch(M.roof, 10, 3, upper, 2);
    for (let i = 0; i <= 17; i++) patch(M.ridge, 2, 3, (a, t) => { const p = upper(Math.max(0, Math.min(1, i / 17 + (a - 0.5) * 0.014)), t); p[1] += 0.021 * Math.sin(a * Math.PI) + 0.002; return p; });
  }
  // Cream triangular gable end infill, plus the original timber king-post motif.
  for (const s of [-1, 1]) {
    const x = s * 1.765, Pts = [x, 3.57, cz - 0.73, x, 3.57, cz + 0.73, x, 4.48, cz];
    allParts().push({ material: M.wall, positions: Pts, normals: [s, 0, 0, s, 0, 0, s, 0, 0], uvs: [0, 1, 1, 1, 0.5, 0], indices: s > 0 ? [0, 2, 1] : [0, 1, 2], box: { min: [x - 0.001, 3.57, cz - 0.73], max: [x + 0.001, 4.48, cz + 0.73] } });
    beam(M.wood, [x + s * 0.012, 3.58, cz - 0.73], [x + s * 0.012, 4.49, cz], 0.055);
    beam(M.wood, [x + s * 0.012, 3.58, cz + 0.73], [x + s * 0.012, 4.49, cz], 0.055);
    box(M.wood, x + s * 0.018, 3.94, cz, 0.06, 0.73, 0.055);
    box(M.wood, x + s * 0.018, 3.60, cz, 0.07, 0.075, 1.47);
  }
  soft(M.ridge, 0, 4.53, cz, 3.91, 0.12, 0.16, 0.025);
  for (const x of [-1.91, 1.91]) box(M.ridge, x, 4.595, cz, 0.13, 0.11, 0.19);
  for (let i = 0; i < 15; i++) decal(M.roof, -1.75 + i * 0.25, 4.594, cz, 0.026, 0.15, 'up');

  // Courtyard wall and compact tiled entrance gate retained from the source.
  for (const x of [-1.60, 1.60]) {
    box(M.stone, x, 0.24, 2.22, 1.39, 0.22, 0.30);
    box(M.wall, x, 0.59, 2.22, 1.34, 0.54, 0.23);
    soft(M.ridge, x, 0.90, 2.22, 1.47, 0.11, 0.39, 0.025);
    for (let i = 0; i < 7; i++) box(M.roof, x - 0.63 + i * 0.21, 0.966, 2.22, 0.035, 0.023, 0.40);
  }
  for (const x of [-0.70, 0.70]) {
    box(M.stone, x, 0.24, 2.26, 0.25, 0.21, 0.29);
    box(M.wood, x, 1.14, 2.27, 0.15, 1.93, 0.21);
  }
  box(M.stone, 0, 0.18, 2.325, 1.38, 0.08, 0.25);
  for (const x of [-0.32, 0.32]) {
    box(M.gate, x, 1.12, row.entrance.z - 0.055, 0.62, 1.80, 0.07);
    decal(M.oak, x, 1.13, 2.431, 0.46, 1.53, '+z');
    for (const y of [0.47, 1.56]) box(M.gate, x, y, 2.435, 0.55, 0.06, 0.03);
    for (const dx of [-0.25, 0.25]) box(M.gate, x + dx, 1.12, 2.435, 0.035, 1.75, 0.03);
    box(M.brass, x + (x < 0 ? 0.20 : -0.20), 1.12, 2.44, 0.05, 0.13, 0.02);
  }
  box(M.wood, 0, 2.055, 2.25, 1.60, 0.15, 0.24);
  for (const side of [-1, 1]) patch(M.roof, 7, 3, (u, t) => [(u * 2 - 1) * 0.92, 2.09 + 0.27 * t, 2.06 + side * 0.38 * (1 - t)], 1.5);
  soft(M.ridge, 0, 2.38, 2.06, 1.96, 0.07, 0.10, 0.015);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) beam(M.ridge, [-0.86 + i * 0.215, 2.105, 2.06 + side * 0.38], [-0.86 + i * 0.215, 2.375, 2.06], 0.026);
  atlasDecal(M.art, -1.05, 0.64, 2.346, 0.38, 0.20, '+z', [164 / 256, 83 / 256, 92 / 256, 43 / 256]);
  atlasDecal(M.art, 1.38, 0.62, 2.346, 0.61, 0.38, '+z', [164 / 256, 131 / 256, 92 / 256, 58 / 256]);

  // Original stone garden lantern, with a warm paper light, and the tree in its stone planter.
  const lx = 1.00, lz = 1.54;
  soft(M.stone, lx, 0.22, lz, 0.37, 0.16, 0.37);
  tube(M.stone, lx, 0.51, lz, 0.085, 0.44);
  box(M.stone, lx, 0.77, lz, 0.31, 0.11, 0.31);
  box(M.cream, lx, 0.97, lz, 0.19, 0.31, 0.19);
  for (const dx of [-0.115, 0.115]) for (const dz of [-0.115, 0.115]) box(M.stone, lx + dx, 0.97, lz + dz, 0.045, 0.34, 0.045);
  soft(M.stone, lx, 1.18, lz, 0.40, 0.11, 0.40);
  tube(M.stone, lx, 1.28, lz, 0.085, 0.13);
  const tx = 1.91, tz = 1.57;
  soft(M.stone, tx, 0.225, tz, 0.67, 0.17, 0.68);
  box(M.sage, tx, 0.319, tz, 0.55, 0.02, 0.56);
  tube(M.wood, tx, 0.95, tz, 0.085, 1.27);
  beam(M.wood, [tx, 1.11, tz], [tx - 0.24, 1.61, tz - 0.06], 0.075);
  crown(M.leaf, tx, 1.79, tz, 0.88, 0.99, 0.83);
  crown(M.mint, tx - 0.27, 1.72, tz + 0.02, 0.60, 0.66, 0.66);
  crown(M.leaf, tx + 0.21, 1.70, tz - 0.05, 0.56, 0.69, 0.61);

  // Quiet teaching courtyard: bench, lesson board, brush/books tray and pots.
  soft(M.wood, -1.42, 0.57, 1.45, 1.15, 0.09, 0.35, 0.025);
  for (const x of [-1.82, -1.02]) box(M.wood, x, 0.35, 1.45, 0.09, 0.40, 0.27);
  for (const x of [-1.82, -1.02]) box(M.wood, x, 0.77, 1.58, 0.07, 0.40, 0.06);
  box(M.oak, -1.42, 0.88, 1.58, 1.17, 0.16, 0.06);
  for (const [dx, y, mat] of [[0, 0.645, M.mint], [0.03, 0.70, M.peach]]) box(mat, -1.55 + dx, y, 1.43, 0.28, 0.045, 0.19);
  box(M.cream, -1.55, 0.675, 1.43, 0.26, 0.015, 0.18);
  box(M.wood, -2.20, 0.85, 1.03, 0.47, 0.63, 0.08);
  atlasDecal(M.art, -2.20, 0.85, 1.073, 0.42, 0.55, '+z', [0, 195 / 256, 160 / 256, 61 / 256]);
  for (const x of [-2.38, -2.02]) beam(M.wood, [x, 0.14, 0.90], [x, 1.18, 1.05], 0.045);
  function pot(x, z, h, bloom = false) {
    tube(M.clay, x, 0.14 + h / 2, z, h * 0.42, h);
    tube(M.oak, x, 0.14 + h, z, h * 0.45, 0.035);
    crown(M.sage, x, 0.14 + h * 1.65, z, h * 1.8, h * 1.45, h * 1.65);
    if (bloom) for (const dx of [-0.09, 0.07]) crown(M.peach, x + dx, 0.14 + h * 2.18, z + dx * 0.2, 0.13, 0.11, 0.13);
  }
  pot(-2.17, 1.82, 0.25, true); pot(2.24, 0.61, 0.23);

  // Modest modern fittings tucked below the rear eaves, not on the historic roof.
  soft(M.cream, -1.42, 0.95, -2.25, 0.67, 0.47, 0.31, 0.025);
  decal(M.dark, -1.51, 0.96, -2.409, 0.33, 0.31, '-z');
  for (let i = 0; i < 6; i++) box(M.steel, -1.51, 0.83 + i * 0.05, -2.418, 0.35, 0.018, 0.012);
  for (const x of [-1.67, -1.16]) box(M.dark, x, 0.68, -2.24, 0.045, 0.15, 0.33);
  for (const x of [-2.075, 2.075]) {
    tube(M.steel, x, 1.55, -1.99, 0.029, 2.65);
    for (const y of [0.58, 1.49, 2.42]) box(M.dark, x, y, -1.99, 0.22, 0.035, 0.09);
    beam(M.steel, [x, 2.85, -1.99], [x, 2.95, -2.26], 0.06);
  }
  tube(M.steel, 0.77, 2.48, -2.16, 0.12, 0.05, 'z');
  for (let i = 0; i < 3; i++) box(M.dark, 0.77, 2.42 + i * 0.055, -2.195, 0.17, 0.019, 0.015);
  soft(M.mint, 2.24, 0.41, -1.39, 0.40, 0.55, 0.40, 0.025);
  box(M.dark, 2.24, 0.66, -1.39, 0.43, 0.055, 0.43);
  atlasDecal(M.art, 2.447, 0.42, -1.39, 0.29, 0.25, '+x', [165 / 256, 196 / 256, 91 / 256, 60 / 256]);
  // Gate light and a rear wall light have visible mounting arms.
  for (const [x, y, z] of [[-0.79, 1.64, 2.28], [1.50, 2.44, -2.19]]) {
    box(M.dark, x, y + 0.15, z, 0.07, 0.06, 0.18);
    box(M.cream, x, y, z + 0.04, 0.16, 0.24, 0.15);
    box(M.dark, x, y + 0.13, z + 0.04, 0.20, 0.035, 0.18);
    box(M.dark, x, y - 0.13, z + 0.04, 0.18, 0.025, 0.16);
  }
  omitBuriedFaces();
  weldSolidColors(materials);
  return { materials, textures, bake: { rays: 48, far: 0.80, strength: 0.38 } };
}
