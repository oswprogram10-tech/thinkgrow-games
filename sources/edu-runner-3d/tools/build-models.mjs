// Turns the CC0 models in ../models into server-games/tg-edu-runner-3d/public/js/models.js (npm run build:models).
// Each vertex gets the colour of its spot on the kit's palette image (no texture at run time), each model is scaled to
// its size in the game, and a smoothed normal per vertex is added for the black outline (an inverted hull). The game
// builds its meshes from these arrays: nothing is fetched at run time (the game runs in a sandboxed frame).
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '..', 'models');
const OUT = join(HERE, '..', '..', '..', 'server-games', 'tg-edu-runner-3d', 'public', 'js', 'models.js');

// name: file, how big in the game (fit: the axis and its length in metres), parts: keep the nodes (to animate them)
const MODELS = {
  runner: { file: 'platformer/character.glb', fit: ['y', 1.3], parts: true, turn: true },
  bush: { file: 'platformer/grass.glb', fit: ['y', 1.1] },
  // the chaser: the flying robot without its blasters (no weapons in a children's game)
  chaser: { file: 'fps/enemy-flying.glb', fit: ['y', 1.3], parts: true, turn: true, skip: ['blaster-left', 'blaster-right'] },
  column: { file: 'basic/column.glb', fit: ['y', 3.6] },
  coin: { file: 'platformer/coin.glb', fit: ['y', 0.75], turn: true },
  wall: { file: 'fps/wall-low.glb', fit: ['x', 1.8] },
  bricks: { file: 'basic/bricks.glb', fit: ['z', 1.3] },
  tree: { file: 'basic/tree.glb', fit: ['y', 4.2] },
  // the obstacle to slide under: the inflatable arch of a race track, without the piece of track it stands on
  hoop: { file: 'racing/track-finish.glb', fit: ['x', 2.3], clipY: 0.11 },
  // the finish: the same arch at its own size (over the whole road), so its outline stays as thin as the others'
  finishArch: { file: 'racing/track-finish.glb', fit: ['x', 9.6], clipY: 0.11 },
  // the walls at a corner (tiled)
  wallHigh: { file: 'fps/wall-high.glb', fit: ['x', 2.3] },
  // roadside, by theme: desert (rocks, sandstone blocks), space (asteroids, floating discs)
  rock: { file: 'platformer/brick-particle.glb', fit: ['y', 1.6] },
  block: { file: 'basic/block.glb', fit: ['x', 1.4] },
  asteroid: { file: 'platformer/dust.glb', fit: ['y', 1.2] },
  disc: { file: 'platformer/platform-grass-large-round.glb', fit: ['x', 3.2] },
};

// ---------- a PNG (8-bit RGB/RGBA, not interlaced: the kits' palettes) as RGBA pixels
function readPng(file) {
  const b = readFileSync(file);
  let at = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (at < b.length) {
    const len = b.readUInt32BE(at), name = b.toString('latin1', at + 4, at + 8), data = b.subarray(at + 8, at + 8 + len);
    if (name === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; if (data[8] !== 8 || data[12] !== 0 || ![2, 6].includes(type)) throw new Error(`${file}: unsupported PNG`); }
    if (name === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), bpp = type === 6 ? 4 : 3, stride = w * bpp;
  const px = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      line[i] = (line[i] + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f]) & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) px[(y * w + x) * 4 + k] = k < bpp ? line[x * bpp + k] : 255;
    prev = line;
  }
  return { w, h, px };
}

// ---------- glTF: nodes, meshes, accessors
function readGlb(file) {
  const b = readFileSync(file);
  const jlen = b.readUInt32LE(12);
  const json = JSON.parse(b.toString('utf8', 20, 20 + jlen));
  const bin = b.subarray(20 + jlen + 8);
  const read = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    const stride = v.byteStride || n * T.BYTES_PER_ELEMENT, base = (v.byteOffset || 0) + (a.byteOffset || 0);
    const out = new Float64Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
      const off = base + k * stride + c * T.BYTES_PER_ELEMENT;
      out[k * n + c] = T === Float32Array ? bin.readFloatLE(off) : T === Uint16Array ? bin.readUInt16LE(off) : T === Uint32Array ? bin.readUInt32LE(off) : bin[off];
    }
    return out;
  };
  return { json, read };
}

// 4x4 matrices (column-major, as glTF)
const mul = (a, b) => { const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function trs(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const apply = (m, x, y, z, wv = 1) => [m[0] * x + m[4] * y + m[8] * z + m[12] * wv, m[1] * x + m[5] * y + m[9] * z + m[13] * wv, m[2] * x + m[6] * y + m[10] * z + m[14] * wv];

/** The triangles of a mesh, transformed by m: positions, normals, colours (from the palette) and indices. */
function meshData(glb, meshIndex, m, palette, clipY = null) {
  const out = { p: [], n: [], c: [], i: [] };
  for (const prim of glb.json.meshes[meshIndex].primitives) {
    let P = glb.read(prim.attributes.POSITION), N = glb.read(prim.attributes.NORMAL);
    let UV = prim.attributes.TEXCOORD_0 != null ? glb.read(prim.attributes.TEXCOORD_0) : null;
    let I = prim.indices != null ? glb.read(prim.indices) : Float64Array.from({ length: P.length / 3 }, (_, k) => k);
    if (clipY != null) {
      // leave out the triangles lying all at or below clipY (the model's own ground), and the vertices left unused
      const keep = [];
      for (let t = 0; t < I.length; t += 3) if (![0, 1, 2].every((c) => P[I[t + c] * 3 + 1] <= clipY)) keep.push(I[t], I[t + 1], I[t + 2]);
      const used = [...new Set(keep)], at = new Map(used.map((v, k) => [v, k]));
      P = Float64Array.from(used.flatMap((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]));
      N = Float64Array.from(used.flatMap((v) => [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]));
      if (UV) UV = Float64Array.from(used.flatMap((v) => [UV[v * 2], UV[v * 2 + 1]]));
      I = Float64Array.from(keep.map((v) => at.get(v)));
    }
    const f = glb.json.materials?.[prim.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const base = out.p.length / 3;
    for (let k = 0; k < P.length / 3; k++) {
      out.p.push(...apply(m, P[k * 3], P[k * 3 + 1], P[k * 3 + 2]));
      const nn = apply(m, N[k * 3], N[k * 3 + 1], N[k * 3 + 2], 0), l = Math.hypot(...nn) || 1;
      out.n.push(nn[0] / l, nn[1] / l, nn[2] / l);
      let rgb = [255, 255, 255];
      if (UV) {
        const u = ((UV[k * 2] % 1) + 1) % 1, v = ((UV[k * 2 + 1] % 1) + 1) % 1;
        const x = Math.min(palette.w - 1, Math.floor(u * palette.w)), y = Math.min(palette.h - 1, Math.floor(v * palette.h));
        rgb = [0, 1, 2].map((c) => palette.px[(y * palette.w + x) * 4 + c]);
      }
      // three.js takes vertex colours as linear: the palette is sRGB
      out.c.push(...rgb.map((v, c) => { const x = (v / 255) * f[c]; return Math.round(255 * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); }));
    }
    for (const k of I) out.i.push(base + k);
  }
  return out;
}

/** Smoothed normals (the average at each position), for an outline without cracks at the hard edges. */
function outlineNormals(p, n) {
  const sum = new Map(), key = (k) => `${p[k * 3].toFixed(4)},${p[k * 3 + 1].toFixed(4)},${p[k * 3 + 2].toFixed(4)}`;
  for (let k = 0; k < p.length / 3; k++) { const s = sum.get(key(k)) || [0, 0, 0]; s[0] += n[k * 3]; s[1] += n[k * 3 + 1]; s[2] += n[k * 3 + 2]; sum.set(key(k), s); }
  const o = [];
  for (let k = 0; k < p.length / 3; k++) { const s = sum.get(key(k)), l = Math.hypot(...s) || 1; o.push(s[0] / l, s[1] / l, s[2] / l); }
  return o;
}

const b64 = (T, a) => Buffer.from(new T(a).buffer).toString('base64');
function pack(d) {
  if (d.p.length / 3 > 65535) throw new Error('too many vertices');
  const q = (a) => a.map((v) => Math.max(-127, Math.min(127, Math.round(v * 127))));
  return { p: b64(Float32Array, d.p), n: b64(Int8Array, q(d.n)), o: b64(Int8Array, q(outlineNormals(d.p, d.n))), c: b64(Uint8Array, d.c), i: b64(Uint16Array, d.i), tris: d.i.length / 3 };
}

const out = {};
for (const [name, spec] of Object.entries(MODELS)) {
  const glb = readGlb(join(SRC, spec.file));
  const palette = readPng(join(SRC, dirname(spec.file), 'colormap.png'));
  const nodes = glb.json.nodes;
  const skip = new Set(spec.skip || []);
  const roots = glb.json.scenes[glb.json.scene || 0].nodes.filter((k) => !skip.has(nodes[k].name));
  // the turn: the kits face +z, the runner and the coin face the camera's way (-z) in the game
  const turn = spec.turn ? [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  // the bounds of the whole model, to scale and place it (feet on y = 0, centred across)
  const all = { p: [] };
  const kids = (k) => (nodes[k].children || []).filter((c) => !skip.has(nodes[c].name));
  const walk = (k, m) => { const w = mul(m, trs(nodes[k])); if (nodes[k].mesh != null) all.p.push(...meshData(glb, nodes[k].mesh, w, palette, spec.clipY).p); kids(k).forEach((c) => walk(c, w)); };
  roots.forEach((r) => walk(r, turn));
  const lo = [0, 1, 2].map((c) => Math.min(...all.p.filter((_, k) => k % 3 === c))), hi = [0, 1, 2].map((c) => Math.max(...all.p.filter((_, k) => k % 3 === c)));
  const axis = { x: 0, y: 1, z: 2 }[spec.fit[0]], s = spec.fit[1] / (hi[axis] - lo[axis]);
  const fitM = mul([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, -s * (lo[0] + hi[0]) / 2, -s * lo[1], -s * (lo[2] + hi[2]) / 2, 1], turn);
  if (!spec.parts) {
    const merged = { p: [], n: [], c: [], i: [] };
    const add = (k, m) => {
      const w = mul(m, trs(nodes[k]));
      if (nodes[k].mesh != null) { const d = meshData(glb, nodes[k].mesh, w, palette, spec.clipY), base = merged.p.length / 3; merged.p.push(...d.p); merged.n.push(...d.n); merged.c.push(...d.c); merged.i.push(...d.i.map((x) => x + base)); }
      kids(k).forEach((c) => add(c, w));
    };
    roots.forEach((r) => add(r, fitM));
    out[name] = { size: hi.map((v, c) => +((v - lo[c]) * s).toFixed(3)), ...pack(merged) };
  } else {
    // parts: each node keeps its own origin (the joint it turns about) and its mesh in its own space
    const parts = [];
    const add = (k, m, parent) => {
      const w = mul(m, trs(nodes[k]));
      const origin = apply(w, 0, 0, 0);
      const local = mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -origin[0], -origin[1], -origin[2], 1], w); // the mesh about the joint, in model axes
      const index = parts.length;
      parts.push({ name: nodes[k].name, parent, at: origin.map((v) => +v.toFixed(4)), ...(nodes[k].mesh != null ? pack(meshData(glb, nodes[k].mesh, local, palette, spec.clipY)) : {}) });
      kids(k).forEach((c) => add(c, w, index));
    };
    roots.forEach((r) => add(r, fitM, -1));
    out[name] = { size: hi.map((v, c) => +((v - lo[c]) * s).toFixed(3)), parts };
  }
}

const body = `// Generated by sources/edu-runner-3d/tools/build-models.mjs (npm run build:models). Do not edit.
// Models by Kenney (www.kenney.nl), CC0 1.0 (see sources/edu-runner-3d/models/CREDITS.md).
// p: positions (Float32), n: normals and o: smoothed normals for the outline (Int8, /127), c: colours (Uint8 RGB),
// i: triangles (Uint16), all base64. A model with parts keeps each node about its joint (at: where it is, in metres).
export default ${JSON.stringify(out)};
`;
writeFileSync(OUT, body);
console.log(`models.js: ${(body.length / 1024).toFixed(0)} KB`, Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.parts ? v.parts.map((p) => p.name).join('/') : v.tris + ' tris'])));
