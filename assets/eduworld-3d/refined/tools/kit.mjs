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

/** A flat quad facing +y (lying on a surface) or +z, for stickers and labels; uv 0..1 over it. */
export function decal(material, cx, cy, cz, w, h, facing = 'up') {
  const P = facing === 'up'
    ? [cx - w / 2, cy, cz + h / 2, cx + w / 2, cy, cz + h / 2, cx + w / 2, cy, cz - h / 2, cx - w / 2, cy, cz - h / 2]
    : [cx - w / 2, cy - h / 2, cz, cx + w / 2, cy - h / 2, cz, cx + w / 2, cy + h / 2, cz, cx - w / 2, cy + h / 2, cz];
  const n = facing === 'up' ? [0, 1, 0] : [0, 0, 1];
  const part = { material, positions: P, normals: [...n, ...n, ...n, ...n], uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3], decal: true,
    box: { min: [cx - w / 2, cy - 0.001, cz - 0.001], max: [cx + w / 2, cy + 0.001, cz + 0.001] } };
  parts.push(part); return part;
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
        if ((floor && d[1] < 0 && -o[1] / d[1] < far) || boxes.some((box) => hits(o, d, box, far))) shut++;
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
