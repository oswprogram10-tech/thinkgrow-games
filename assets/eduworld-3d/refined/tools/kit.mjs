// A small kit for refined props (soft pastel, rounded, lightly worn; docs/plans/eduworld-3d-refined-props-2026-11-30.md):
// rounded boxes, ambient occlusion baked into vertex colours, procedural textures, and a GLB writer the game's
// loader reads (one buffer, base colour textures, COLOR_0). No dependencies but sharp (textures).
import sharp from 'sharp';

// ---- shapes: each part is {material, positions, normals, uvs, indices, box} in metres, y up, front +z
const parts = [];
export const allParts = () => parts;
export function reset() { parts.length = 0; }

// rows along one side of a face: the bevel (seg steps), the flat middle (about `res` apart), the other bevel
function rows(half, r, seg, res) {
  const inner = half - r, out = [];
  for (let i = 0; i < seg; i++) out.push(-half + (r * i) / seg);
  const n = Math.max(1, Math.ceil((2 * inner) / res));
  for (let i = 0; i <= n; i++) out.push(-inner + (2 * inner * i) / n);
  for (let i = 1; i <= seg; i++) out.push(inner + (r * i) / seg);
  return out;
}

/** A box with rounded edges and corners, centred at (cx, cy, cz). `uv`: metres per texture repeat (planar, per face). */
export function roundedBox(material, cx, cy, cz, w, h, d, r, { seg = 3, res = 0.06, uv = 1 } = {}) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const half = [w / 2, h / 2, d / 2], inner = half.map((v) => v - r);
  const P = [], N = [], U = [], I = [];
  // faces: normal axis, sign, the two in-face axes
  for (const [axis, sign, a, b] of [[1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1], [0, 1, 2, 1], [0, -1, 2, 1]]) {
    const ra = rows(half[a], r, seg, res), rb = rows(half[b], r, seg, res), base = P.length / 3;
    for (const vb of rb) for (const va of ra) {
      const p = [0, 0, 0]; p[axis] = sign * half[axis]; p[a] = va; p[b] = vb;
      const q = p.map((v, k) => Math.max(-inner[k], Math.min(inner[k], v))), dir = p.map((v, k) => v - q[k]);
      const len = Math.hypot(...dir) || 1, n = dir.map((v) => v / len), at = q.map((v, k) => v + n[k] * r);
      P.push(cx + at[0], cy + at[1], cz + at[2]); N.push(...n);
      // (planar: the face's own two axes, so the grain runs the same way over the bevel)
      U.push((at[a] + [cx, cy, cz][a]) / uv, (at[b] + [cx, cy, cz][b]) / uv);
    }
    const na = ra.length;
    for (let j = 0; j < rb.length - 1; j++) for (let i = 0; i < na - 1; i++) {
      const k = base + j * na + i, quad = [k, k + 1, k + na + 1, k + na];
      // (wound so the face looks out along its normal)
      const flip = (axis === 1 && sign > 0) || (axis === 2 && sign < 0) || (axis === 0 && sign > 0);
      I.push(...(flip ? [quad[0], quad[2], quad[1], quad[0], quad[3], quad[2]] : [quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]]));
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: [cx - w / 2, cy - h / 2, cz - d / 2], max: [cx + w / 2, cy + h / 2, cz + d / 2] } };
  parts.push(part); return part;
}

/** A flat quad for stickers, labels, signs and printed faces; uv 0..1 over it (the image upright as you face it).
 * facing: 'up' (lying on a surface, read from the front), '+z' (or 'front'), '-z', '+x', '-x'. */
export function decal(material, cx, cy, cz, w, h, facing = 'up') {
  // corners as (right, up) in the quad's own plane, then placed by facing
  const frames = {
    up: { r: [1, 0, 0], u: [0, 0, -1], n: [0, 1, 0] }, '+z': { r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, front: { r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] },
    '-z': { r: [-1, 0, 0], u: [0, 1, 0], n: [0, 0, -1] }, '+x': { r: [0, 0, -1], u: [0, 1, 0], n: [1, 0, 0] }, '-x': { r: [0, 0, 1], u: [0, 1, 0], n: [-1, 0, 0] },
  };
  const f = frames[facing]; if (!f) throw Error('decal facing ' + facing);
  const at = (a, b) => [0, 1, 2].map((k) => [cx, cy, cz][k] + f.r[k] * a * w / 2 + f.u[k] * b * h / 2);
  const P = [...at(-1, -1), ...at(1, -1), ...at(1, 1), ...at(-1, 1)];
  const part = { material, positions: P, normals: [...f.n, ...f.n, ...f.n, ...f.n], uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3], decal: true };
  part.box = boundsOf(P); parts.push(part); return part;
}

/** A cylinder (or a tube with `inner`), centred at (cx, cy, cz), along `axis` ('y', 'x' or 'z'); `bevel` rounds the
 * rims; `caps` closes the ends. uv: around (0..1 per circumference / uv metres) and along. */
export function cylinder(material, cx, cy, cz, radius, length, { axis = 'y', seg = 20, bevel = 0, caps = true, uv = 1, res = 0.1 } = {}) {
  const P = [], N = [], U = [], I = [], half = length / 2, b = Math.min(bevel, radius * 0.9, half * 0.9);
  // the profile from the bottom centre to the top centre: (radius, height, normal r, normal h)
  const prof = [];
  if (caps) prof.push([0, -half, 0, -1]);
  if (b > 0) { for (let i = 0; i <= 3; i++) { const a = (Math.PI / 2) * (i / 3); prof.push([radius - b + Math.sin(a) * b, -half + b - Math.cos(a) * b, Math.sin(a), -Math.cos(a)]); } }
  else { if (caps) prof.push([radius, -half, 0, -1]); prof.push([radius, -half, 1, 0]); }
  const n = Math.max(1, Math.ceil((length - 2 * b) / res));
  for (let i = b > 0 ? 1 : 1; i < n; i++) prof.push([radius, -half + b + ((length - 2 * b) * i) / n, 1, 0]);
  if (b > 0) { for (let i = 0; i <= 3; i++) { const a = (Math.PI / 2) * (i / 3); prof.push([radius - b + Math.cos(a) * b, half - b + Math.sin(a) * b, Math.cos(a), Math.sin(a)]); } }
  else { prof.push([radius, half, 1, 0]); if (caps) prof.push([radius, half, 0, 1]); }
  if (caps) prof.push([0, half, 0, 1]);
  const place = (x, y, z) => (axis === 'y' ? [x, y, z] : axis === 'x' ? [y, x, z] : [x, z, y]);
  for (const [r, h, nr, nh] of prof) for (let s = 0; s <= seg; s++) {
    const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), p = place(r * c, h, r * sn), q = place(nr * c, nh, nr * sn);
    P.push(cx + p[0], cy + p[1], cz + p[2]); N.push(...q);
    U.push(nh !== 0 && nr === 0 ? (r * c) / uv + 0.5 : (s / seg) * (2 * Math.PI * radius) / uv, nh !== 0 && nr === 0 ? (r * sn) / uv + 0.5 : h / uv);
  }
  for (let j = 0; j < prof.length - 1; j++) for (let s = 0; s < seg; s++) {
    const k = j * (seg + 1) + s, quad = [k, k + 1, k + seg + 2, k + seg + 1];
    I.push(...(axis === 'x' ? [quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]] : [quad[0], quad[2], quad[1], quad[0], quad[3], quad[2]]));
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I }; part.box = boundsOf(P); parts.push(part); return part;
}

/** A plain box (no rounding): 24 points, or each face cut into cells about `res` apart so the baked shade can vary
 * across a big wall. Cheap: use it for walls, slabs, books, products and anything with many copies. */
export function box(material, cx, cy, cz, w, h, d, { uv = 1, res = 0 } = {}) {
  const P = [], N = [], U = [], I = [], half = [w / 2, h / 2, d / 2], c = [cx, cy, cz];
  for (const [axis, sign, a, b] of [[1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1], [0, 1, 2, 1], [0, -1, 2, 1]]) {
    const na = res ? Math.max(1, Math.ceil((2 * half[a]) / res)) : 1, nb = res ? Math.max(1, Math.ceil((2 * half[b]) / res)) : 1, base = P.length / 3;
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
      const p = [0, 0, 0]; p[axis] = sign * half[axis]; p[a] = -half[a] + (2 * half[a] * i) / na; p[b] = -half[b] + (2 * half[b] * j) / nb;
      P.push(c[0] + p[0], c[1] + p[1], c[2] + p[2]); const n = [0, 0, 0]; n[axis] = sign; N.push(...n);
      U.push((p[a] + c[a]) / uv, (p[b] + c[b]) / uv);
    }
    const flip = (axis === 1 && sign > 0) || (axis === 2 && sign < 0) || (axis === 0 && sign > 0);
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const k = base + j * (na + 1) + i, q = [k, k + 1, k + na + 2, k + na + 1];
      I.push(...(flip ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: c.map((v, k) => v - half[k]), max: c.map((v, k) => v + half[k]) } };
  parts.push(part); return part;
}

/** A gable roof: a ridge `h` above the eaves, running along x (ridge: 'x') or z, over a w x d footprint centred at
 * (cx, eaveY, cz). `slab`: the roof's thickness (its underside follows it), so the eaves read as a real edge.
 * The two slopes take `roofMat` (uv along the slope), the two gable ends `gableMat` (null: open). */
export function prism(roofMat, gableMat, cx, eaveY, cz, w, d, h, { ridge = 'x', slab = 0.08, uv = 1, res = 0.5 } = {}) {
  const along = ridge === 'x' ? w : d, across = ridge === 'x' ? d : w, made = [];
  // one slope: a thin box from the eave up to the ridge, turned about the ridge line
  const run = across / 2, len = Math.hypot(run, h), angle = (Math.atan2(h, run) * 180) / Math.PI;
  for (const side of [-1, 1]) {
    const p = ridge === 'x' ? box(roofMat, 0, 0, 0, along, slab, len, { uv, res }) : box(roofMat, 0, 0, 0, len, slab, along, { uv, res });
    // (laid flat along the slope's direction, then tilted up to the ridge)
    if (ridge === 'x') { transform(p, { rotX: side * angle, about: [0, 0, 0] }); transform(p, { move: [cx, eaveY + h / 2, cz + side * run / 2] }); }
    else { transform(p, { rotZ: -side * angle, about: [0, 0, 0] }); transform(p, { move: [cx + side * run / 2, eaveY + h / 2, cz] }); }
    made.push(p);
  }
  if (gableMat !== null && gableMat !== undefined) for (const end of [-1, 1]) {
    // a triangle at each end, facing out
    const e = (end * along) / 2, tri = ridge === 'x'
      ? [[cx + e, eaveY, cz - run], [cx + e, eaveY, cz + run], [cx + e, eaveY + h, cz]]
      : [[cx - run, eaveY, cz + e], [cx + run, eaveY, cz + e], [cx, eaveY + h, cz + e]];
    const n = ridge === 'x' ? [end, 0, 0] : [0, 0, end], P = tri.flat();
    const U = ridge === 'x' ? tri.flatMap((t) => [t[2] / uv, t[1] / uv]) : tri.flatMap((t) => [t[0] / uv, t[1] / uv]);
    const order = (ridge === 'x' ? end > 0 : end < 0) ? [0, 2, 1] : [0, 1, 2];
    const part = { material: gableMat, positions: P, normals: [...n, ...n, ...n], uvs: U, indices: order }; part.box = boundsOf(P); parts.push(part); made.push(part);
  }
  return made;
}

/** Turns a part about a point (degrees, about y then x then z) and moves it; its box follows. */
export function transform(part, { rotY = 0, rotX = 0, rotZ = 0, about = [0, 0, 0], move = [0, 0, 0] } = {}) {
  const [y, x, z] = [rotY, rotX, rotZ].map((d) => (d * Math.PI) / 180);
  const turn = (v) => {
    let [a, b, c] = v;
    [a, c] = [a * Math.cos(y) + c * Math.sin(y), -a * Math.sin(y) + c * Math.cos(y)];
    [b, c] = [b * Math.cos(x) - c * Math.sin(x), b * Math.sin(x) + c * Math.cos(x)];
    [a, b] = [a * Math.cos(z) - b * Math.sin(z), a * Math.sin(z) + b * Math.cos(z)];
    return [a, b, c];
  };
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = turn([0, 1, 2].map((k) => part.positions[i + k] - about[k]));
    for (let k = 0; k < 3; k++) part.positions[i + k] = p[k] + about[k] + move[k];
    const n = turn(part.normals.slice(i, i + 3)); for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
  }
  part.box = boundsOf(part.positions); return part;
}

function boundsOf(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  return { min, max };
}

/** The size of everything built so far against the catalog row's (width x, depth z, height y, metres); a line to print. */
export function sizeCheck(row) {
  const all = parts.filter((p) => !p.decal).map((p) => p.box);
  const min = [0, 1, 2].map((k) => Math.min(...all.map((b) => b.min[k]))), max = [0, 1, 2].map((k) => Math.max(...all.map((b) => b.max[k])));
  const got = { w: max[0] - min[0], h: max[1] - min[1], d: max[2] - min[2] }, f = (v) => v.toFixed(3);
  const off = ['w', 'd', 'h'].filter((k) => Math.abs(got[k] - row[k]) > Math.max(0.03, row[k] * 0.04));
  return { ok: !off.length && Math.abs(min[1]) < 0.005, line: `${f(got.w)} x ${f(got.d)} x ${f(got.h)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(min[1])}${off.length ? '  OFF: ' + off.join(',') : ''}` };
}

// ---- ambient occlusion: rays over each point's hemisphere against the parts' boxes and the floor
function hits(o, d, box, far) {
  let t0 = 0, t1 = far;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < box.min[k] || o[k] > box.max[k]) return false; continue; }
    let a = (box.min[k] - o[k]) / d[k], b = (box.max[k] - o[k]) / d[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false;
  }
  return true;
}
/** Bakes occlusion into each part's colours (1 open, down to 1-strength in a closed corner). */
export function bakeOcclusion({ rays = 48, far = 0.3, strength = 0.55, floor = true } = {}) {
  const dirs = [];
  for (let i = 0; i < rays; i++) { // cosine-weighted around +z, then turned to each normal
    const u = (i + 0.5) / rays, phi = i * 2.399963, r = Math.sqrt(u);
    dirs.push([r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(1 - u)]);
  }
  const boxes = parts.filter((p) => !p.decal).map((p) => p.box);
  for (const part of parts) {
    const C = [];
    for (let v = 0; v < part.positions.length / 3; v++) {
      const p = part.positions.slice(v * 3, v * 3 + 3), n = part.normals.slice(v * 3, v * 3 + 3);
      const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], x = norm(cross(t, n)), y = cross(n, x), o = p.map((c, k) => c + n[k] * 0.003);
      let shut = 0;
      for (const [a, b, c] of dirs) {
        const d = [0, 1, 2].map((k) => x[k] * a + y[k] * b + n[k] * c);
        if ((floor && d[1] < 0 && -o[1] / d[1] < far) || boxes.some((box) => box !== part.box && hits(o, d, box, far))) shut++; // (each part is convex: never its own shade)
      }
      const ao = 1 - strength * (shut / rays);
      C.push(ao, ao, ao);
    }
    part.colors = C;
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

// ---- textures (raw RGB pixels, then JPEG or PNG through sharp)
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
/** Tileable value noise at a scale of `cells` across the texture. */
export function noise(u, v, cells, seed = 1) {
  const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const g = (i, j) => hash(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, seed);
  const s = (t) => t * t * (3 - 2 * t), a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}
export function fbm(u, v, cells, seed = 1, octaves = 4) { let sum = 0, amp = 0.5, total = 0; for (let o = 0; o < octaves; o++) { sum += amp * noise(u, v, cells << o, seed + o); total += amp; amp /= 2; } return sum / total; }
/** A size x size texture from fn(u, v) -> [r, g, b] (0..255). */
export async function texture(size, fn, { png = false, quality = 86 } = {}) {
  const px = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const c = fn(x / size, y / size); px.set(c.map((v) => Math.max(0, Math.min(255, Math.round(v)))), (y * size + x) * 3); }
  const img = sharp(px, { raw: { width: size, height: size, channels: 3 } });
  return { mime: png ? 'image/png' : 'image/jpeg', data: await (png ? img.png({ palette: true, colours: 64 }) : img.jpeg({ quality })).toBuffer() };
}
/** A texture drawn as SVG (labels with Korean text: the system's WenQuanYi Zen Hei). */
export async function svgTexture(svg, width, height) {
  return { mime: 'image/png', data: await sharp(Buffer.from(svg)).resize(width, height).png({ palette: true, colours: 32 }).toBuffer() };
}

// ---- GLB: one buffer; per material one primitive; COLOR_0 from the bake
export function writeGlb(materials, textures, { name = 'refined', extras = {} } = {}) {
  const chunks = [], views = [], accessors = [];
  const add = (buf, target) => { const pad = (4 - (chunks.reduce((a, c) => a + c.length, 0) % 4)) % 4; if (pad) chunks.push(Buffer.alloc(pad)); const offset = chunks.reduce((a, c) => a + c.length, 0); chunks.push(buf); views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, ...(target ? { target } : {}) }); return views.length - 1; };
  const floats = (arr, type, extra = {}) => { const view = add(Buffer.from(new Float32Array(arr).buffer), 34962); accessors.push({ bufferView: view, componentType: 5126, count: arr.length / { VEC2: 2, VEC3: 3 }[type], type, ...extra }); return accessors.length - 1; };
  const primitives = [];
  materials.forEach((m, mi) => {
    const ps = parts.filter((p) => p.material === mi); if (!ps.length) return;
    const P = [], N = [], U = [], C = [], I = [];
    for (const p of ps) { const base = P.length / 3; P.push(...p.positions); N.push(...p.normals); U.push(...p.uvs); C.push(...(p.colors || p.positions.map(() => 1))); I.push(...p.indices.map((i) => i + base)); }
    const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))), max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
    const position = floats(P, 'VEC3', { min, max }), normal = floats(N, 'VEC3'), uv = floats(U, 'VEC2');
    const cview = add(Buffer.from(Uint8Array.from(C.map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255))).buffer.slice(0)), 34962);
    accessors.push({ bufferView: cview, componentType: 5121, normalized: true, count: C.length / 3, type: 'VEC3' }); const color = accessors.length - 1;
    const big = P.length / 3 > 65535, iview = add(Buffer.from((big ? new Uint32Array(I) : new Uint16Array(I)).buffer), 34963);
    accessors.push({ bufferView: iview, componentType: big ? 5125 : 5123, count: I.length, type: 'SCALAR' });
    primitives.push({ attributes: { POSITION: position, NORMAL: normal, TEXCOORD_0: uv, COLOR_0: color }, indices: accessors.length - 1, material: mi });
  });
  const images = textures.map((t) => ({ bufferView: add(t.data), mimeType: t.mime }));
  const json = {
    asset: { version: '2.0', generator: 'eduworld-3d refined kit', extras },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }], meshes: [{ name, primitives }],
    materials: materials.map((m) => ({ name: m.name, pbrMetallicRoughness: { baseColorFactor: m.color || [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1, ...(m.texture !== undefined ? { baseColorTexture: { index: m.texture } } : {}) }, ...(m.alpha === 'blend' ? { alphaMode: 'BLEND' } : m.alpha ? { alphaMode: 'MASK', alphaCutoff: 0.5 } : {}) })),
    ...(textures.length ? { textures: textures.map((_, i) => ({ source: i, sampler: 0 })), images, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] } : {}),
    accessors, bufferViews: views, buffers: [{ byteLength: 0 }],
  };
  const bin = Buffer.concat(chunks), binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  json.buffers[0].byteLength = binPad.length;
  let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + text.length + 8 + binPad.length, 8);
  const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
  return Buffer.concat([header, ch(text.length, 0x4e4f534a), text, ch(binPad.length, 0x004e4942), binPad]);
}
