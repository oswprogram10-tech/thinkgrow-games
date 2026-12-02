// Source-fitted refinements for the leopard and tiger. Their own GLBs remain the
// authority for every silhouette, body-part bound, and coat colour.
import { readFileSync } from 'node:fs';
import { allParts, texture } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const FORMAT = {
  5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767],
  5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
};

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

function readOriginal(short) {
  const file = readFileSync(ORIGINALS + short + '.glb');
  if (file.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB: ' + short);
  const jsonLength = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + jsonLength));
  const bin = file.subarray(28 + jsonLength);
  const accessor = (id) => {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView], [bytes, method, denominator] = FORMAT[a.componentType];
    const width = WIDTH[a.type], stride = view.byteStride || width * bytes, start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = bin[method](start + i * stride + k * bytes);
      return a.normalized ? Math.max(-1, value / denominator) : value;
    }));
  };
  const components = [];
  for (const node of json.nodes.filter((n) => n.mesh !== undefined)) {
    if (node.rotation || node.scale || node.matrix || node.translation?.some((v) => v !== 0)) throw Error('Unexpected source transform: ' + short);
    for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION), indices = accessor(primitive.indices).flat();
      const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
      const sourceColors = primitive.attributes.COLOR_0 !== undefined
        ? accessor(primitive.attributes.COLOR_0)
        : positions.map(() => [1, 1, 1, 1]);
      const vertices = [], ids = new Map();
      const remap = positions.map((p, i) => {
        const key = p.map((v) => Math.round(v * 1e6)).join(',');
        if (!ids.has(key)) {
          ids.set(key, vertices.length);
          vertices.push({ p, color: sourceColors[i].slice(0, 3).map((v, k) => v * factor[k]) });
        }
        return ids.get(key);
      });
      const parent = vertices.map((_, i) => i);
      const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
      const triangles = [];
      for (let i = 0; i < indices.length; i += 3) {
        const tri = indices.slice(i, i + 3).map((v) => remap[v]);
        if (new Set(tri).size !== 3) continue;
        parent[find(tri[1])] = find(tri[0]); parent[find(tri[2])] = find(tri[0]); triangles.push(tri);
      }
      const groups = new Map();
      for (const tri of triangles) {
        const root = find(tri[0]);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(tri);
      }
      for (const faces of groups.values()) {
        const used = [...new Set(faces.flat())], map = new Map(used.map((id, i) => [id, i]));
        const P = used.flatMap((id) => vertices[id].p), C = used.map((id) => vertices[id].color);
        const histogram = new Map();
        for (const c of C) { const key = c.map((v) => v.toFixed(6)).join(','); histogram.set(key, (histogram.get(key) || 0) + 1); }
        const base = [...histogram].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
        components.push({ index: components.length, positions: P, colors: C, indices: faces.flatMap((tri) => tri.map((id) => map.get(id))), base, colorCount: histogram.size, box: bounds(P) });
      }
    }
  }
  return { components, box: bounds(components.flatMap((c) => c.positions)) };
}

function smoothNormals(positions, indices) {
  const N = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((id) => positions.slice(id * 3, id * 3 + 3));
    const n = cross(sub(b, a), sub(c, a));
    for (const id of indices.slice(i, i + 3)) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  return N;
}

function cylindricalUV(positions, box) {
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const angle = Math.atan2(positions[i + 1] - box.center[1], positions[i] - box.center[0]);
    uvs.push((angle / (Math.PI * 2) + 0.5 + 1) % 1, (positions[i + 2] - box.min[2]) / box.size[2]);
  }
  return uvs;
}

const srgb = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const channel = (v) => Math.round(Math.max(0, Math.min(1, srgb(v))) * 255);

async function signatureCoatTexture(component, species) {
  const size = 512, base = component.base.map(channel);
  const dark = component.colors.filter((c) => c.some((v, k) => Math.abs(v - component.base[k]) > 0.08))
    .sort((a, b) => a.reduce((n, v) => n + v, 0) - b.reduce((n, v) => n + v, 0))[0] || [24 / 255, 32 / 255, 37 / 255];
  const ink = dark.map(channel);
  return texture(size, (u, v) => {
    if (species === 'tiger') {
      for (let i = 0; i < 8; i++) {
        const center = 0.11 + i * 0.105;
        const wave = 0.0055 * Math.sin(u * Math.PI * 6 + i * 1.8) + 0.0025 * Math.sin(u * Math.PI * 18 - i);
        const width = 0.044 + 0.006 * Math.sin(u * Math.PI * 4 + i * 1.2);
        if (Math.abs(v - center - wave) < width / 2) return ink;
      }
      return base;
    }
    for (let row = 0; row < 7; row++) for (let around = 0; around < 7; around++) {
      const phase = (row * 7 + around) * 1.71;
      const centerU = (((around + (row % 2) * 0.5) / 7 + 0.012 * Math.sin(phase) + 1) % 1);
      const centerV = 0.12 + row * 0.125 + 0.008 * Math.cos(phase * 0.7);
      let du = Math.abs(u - centerU); du = Math.min(du, 1 - du);
      const ru = 0.034 + 0.003 * Math.sin(phase), rv = 0.042 + 0.003 * Math.cos(phase * 0.7);
      const distance = Math.hypot(du / ru, (v - centerV) / rv);
      if ((distance > 0.58 && distance < 1.05) || distance < 0.18) return ink;
    }
    return base;
  }, { png: true });
}

// Transfer the source's vertex-painted rosettes/stripes into a compact coat
// texture. UVs wrap around the body's long z axis; colors are rasterized from
// the original triangles and encoded for the GLB's sRGB base-colour texture.
async function patternTexture(component) {
  const size = 512, pixels = new Uint8Array(size * size * 3), base = component.base.map(channel);
  for (let i = 0; i < pixels.length; i += 3) pixels.set(base, i);
  const P = component.positions, I = component.indices, C = component.colors, uv = cylindricalUV(P, component.box);
  for (let i = 0; i < I.length; i += 3) {
    const ids = I.slice(i, i + 3), points = ids.map((id) => [uv[id * 2], uv[id * 2 + 1]]);
    const us = points.map((p) => p[0]);
    if (Math.max(...us) - Math.min(...us) > 0.5) for (const p of points) if (p[0] < 0.5) p[0] += 1;
    const [a, b, c] = points, denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denom) < 1e-10) continue;
    const minX = Math.floor(Math.min(...points.map((p) => p[0])) * size), maxX = Math.ceil(Math.max(...points.map((p) => p[0])) * size);
    const minY = Math.max(0, Math.floor(Math.min(...points.map((p) => p[1])) * size)), maxY = Math.min(size - 1, Math.ceil(Math.max(...points.map((p) => p[1])) * size));
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = (x + 0.5) / size, py = (y + 0.5) / size;
      const wa = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / denom;
      const wb = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / denom, wc = 1 - wa - wb;
      if (wa < -1e-5 || wb < -1e-5 || wc < -1e-5) continue;
      const index = ((y * size + ((x % size) + size) % size) * 3), colors = ids.map((id) => C[id]);
      for (let k = 0; k < 3; k++) pixels[index + k] = channel(wa * colors[0][k] + wb * colors[1][k] + wc * colors[2][k]);
    }
  }
  const map = pixels;
  return texture(size, (u, v) => {
    const x = Math.min(size - 1, Math.floor(u * size)), y = Math.min(size - 1, Math.floor(v * size)), i = (y * size + x) * 3;
    return [map[i], map[i + 1], map[i + 2]];
  }, { png: true });
}

function registerPart(material, positions, indices, uvs) {
  const part = { material, positions, indices, uvs, normals: smoothNormals(positions, indices), box: bounds(positions) };
  allParts().push(part);
  return part;
}

function surface(part, origin, direction, lift = 0) {
  if (!part) return null;
  const ray = unit(direction), P = part.positions;
  let best = Infinity, point = null, normal = null;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), determinant = dot(e1, h);
    if (Math.abs(determinant) < 1e-10) continue;
    const f = 1 / determinant, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    const weights = [1 - u - v, u, v];
    normal = unit(ids.reduce((n, id, j) => add(n, mul(part.normals.slice(id * 3, id * 3 + 3), weights[j])), [0, 0, 0]));
    point = add(add(origin, mul(ray, t)), mul(normal, lift));
  }
  return point ? { point, normal } : null;
}

function tube(material, path, radius, sides = 4) {
  if (path.length < 2) return null;
  const P = [], I = [], U = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(tangent, u);
    for (let i = 0; i < sides; i++) {
      const angle = Math.PI * 2 * i / sides, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(path[j], mul(n, radius))); U.push(0, 0);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  return registerPart(material, P, I, U);
}

function addDetails(source, parts, material, scale) {
  const byIndex = new Map(parts.map((p, i) => [i, p])), tiger = source.components[0].box.size[1] > 0.5;
  const coat = material.coat, dark = material.dark, pale = material.pale;
  const muzzle = byIndex.get(27), head = byIndex.get(26);
  const frontHit = (target, x, y, lift = 0.00025) => {
    for (const part of [target, head]) {
      if (!part) continue;
      const hit = surface(part, [x, y, part.box.max[2] + 0.04], [0, 0, -1], lift);
      if (hit) return hit.point;
    }
    return null;
  };

  // Fine whiskers follow the muzzle instead of changing the cat's outline.
  const halfMuzzle = muzzle.box.size[0] * (tiger ? 0.42 : 0.40);
  for (const side of [-1, 1]) for (let whisker = 0; whisker < 3; whisker++) {
    const path = [];
    for (let j = 0; j < 4; j++) {
      const t = j / 3, x = side * halfMuzzle * (0.12 + t * 0.78);
      const fan = (whisker - 1) * muzzle.box.size[1] * 0.20;
      const y = muzzle.box.center[1] + fan * (0.28 + t * 0.72);
      const point = frontHit(muzzle, x, y);
      if (point) path.push(point);
    }
    tube(pale, path, 0.00075 * (scale[0] + scale[1] + scale[2]) / 3);
  }

  // A short curved mouth seam sits below the nose on the source muzzle.
  const mouth = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6 - 0.5, x = t * muzzle.box.size[0] * 0.65;
    const y = muzzle.box.center[1] - muzzle.box.size[1] * (0.25 - 0.07 * 4 * t * t);
    const point = frontHit(muzzle, x, y, 0.00035);
    if (point) mouth.push(point);
  }
  tube(dark, mouth, 0.0011 * (scale[0] + scale[1] + scale[2]) / 3);

  // Soft coat-coloured upper lids accent the source eyes without enlarging them.
  const eyeParts = parts.filter((p) => {
    const b = p.box, c = source.components[p.sourceIndex];
    return c && c.base[0] < 0.2 && b.size[0] > 0.012 && b.size[0] < 0.045 && b.center[1] > head.box.center[1] && b.center[2] > head.box.center[2];
  });
  for (const eye of eyeParts) {
    const path = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4 * 2 - 1, x = eye.box.center[0] + t * eye.box.size[0] * 0.34;
      const y = eye.box.center[1] + eye.box.size[1] * (0.16 + 0.15 * (1 - t * t));
      const hit = surface(eye, [x, y, eye.box.max[2] + 0.01], [0, 0, -1], 0.0002);
      if (hit) path.push(hit.point);
    }
    tube(coat, path, 0.00085 * (scale[0] + scale[1] + scale[2]) / 3);
  }

  // One inset crease on each small ear, using the original warm dark detail tone.
  for (const ear of [31, 32].map((i) => byIndex.get(i)).filter(Boolean)) {
    const path = [];
    for (let j = 0; j < 4; j++) {
      const t = j / 3 - 0.5, x = ear.box.center[0] + t * ear.box.size[0] * 0.22;
      const y = ear.box.center[1] + t * ear.box.size[1] * 0.36;
      const hit = surface(ear, [x, y, ear.box.max[2] + 0.01], [0, 0, -1], 0.00015);
      if (hit) path.push(hit.point);
    }
    tube(dark, path, 0.00065 * (scale[0] + scale[1] + scale[2]) / 3);
  }

  // The source has three separate toe tips on each paw; add a tiny claw mark to each.
  for (const toe of parts.filter((p) => p.box.min[1] < 0.04 && p.box.size[1] < 0.05 && p.box.size[2] < 0.07 && p.box.size[0] < 0.05)) {
    const b = toe.box, z = b.max[2] - b.size[2] * 0.08, y = b.center[1] + b.size[1] * 0.08;
    tube(dark, [[b.center[0], y, z], [b.center[0], y, z - b.size[2] * 0.22]], 0.00055 * (scale[0] + scale[1] + scale[2]) / 3);
  }
}

export default async function make(row) {
  if (!['a160-leopard-001-v1', 'a160-tiger-001-v1'].includes(row.short)) throw Error('Not a prp246 animal: ' + row.short);
  const source = readOriginal(row.short), materials = [], textures = [], solidByColor = new Map(), parts = [];
  const scale = [row.w / source.box.size[0], row.h / source.box.size[1], row.d / source.box.size[2]];
  const sourceMaterial = (component) => {
    if (component.colorCount > 1) {
      const textureIndex = textures.length;
      textures.push(null);
      const index = materials.push({ name: `${row.short} source coat pattern ${component.index}`, color: [1, 1, 1, 1], texture: textureIndex }) - 1;
      textures[textureIndex] = component.index === 0
        ? signatureCoatTexture(component, row.short.includes('tiger') ? 'tiger' : 'leopard')
        : patternTexture(component);
      return index;
    }
    const key = component.base.join(',');
    if (!solidByColor.has(key)) solidByColor.set(key, materials.push({ name: `${row.short} source color ${key}`, color: [...component.base, 1] }) - 1);
    return solidByColor.get(key);
  };
  const point = (p) => [
    (p[0] - source.box.center[0]) * scale[0],
    (p[1] - source.box.min[1]) * scale[1],
    (p[2] - source.box.center[2]) * scale[2],
  ];
  for (const c of source.components) {
    const P = [];
    for (let i = 0; i < c.positions.length; i += 3) P.push(...point(c.positions.slice(i, i + 3)));
    const uv = cylindricalUV(c.positions, c.box), part = registerPart(sourceMaterial(c), P, c.indices.slice(), uv);
    part.sourceIndex = c.index;
    parts.push(part);
  }
  const exactColorMaterial = (color, name) => {
    const key = color.join(',');
    if (!solidByColor.has(key)) solidByColor.set(key, materials.push({ name: `${row.short} ${name}`, color: [...color, 1] }) - 1);
    return solidByColor.get(key);
  };
  const darkColor = source.components.find((c) => c.base[0] > 0.08 && c.base[0] < 0.11)?.base || [24 / 255, 32 / 255, 37 / 255];
  const paleColor = source.components.find((c) => c.base[0] > 0.85 && c.base[1] > 0.75)?.base || [235 / 255, 214 / 255, 183 / 255];
  const coatColor = source.components[0].base;
  const detailMaterials = {
    coat: exactColorMaterial(coatColor, 'source coat detail'),
    dark: exactColorMaterial(darkColor, 'source dark detail'),
    pale: exactColorMaterial(paleColor, 'source pale highlight'),
  };
  addDetails(source, parts, detailMaterials, scale);
  const pointCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 6000) throw Error(`prp246 point budget exceeded: ${pointCount}`);
  if (textures.length > 6) throw Error(`prp246 texture budget exceeded: ${textures.length}`);
  return { materials, textures: await Promise.all(textures), bake: { strength: 0.18, far: 0.10, rays: 32 } };
}
