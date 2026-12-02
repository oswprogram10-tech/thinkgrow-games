import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function parseGlb(file) {
  const data = readFileSync(file);
  let json, binary;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), kind = data.readUInt32LE(offset + 4), start = offset + 8;
    if (kind === 0x4e4f534a) json = JSON.parse(data.subarray(start, start + length).toString().replace(/\0+\s*$/, ''));
    if (kind === 0x004e4942) binary = data.subarray(start, start + length);
    offset = start + length;
  }
  if (!json || !binary) throw new Error(`Invalid source GLB: ${file}`);
  return { json, binary };
}

function readAccessor(gltf, binary, index) {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const arity = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 })[a.type];
  const bytes = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
  const method = ({ 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' })[a.componentType];
  const stride = view.byteStride || arity * bytes, base = (view.byteOffset || 0) + (a.byteOffset || 0), values = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < arity; k++) {
    let value = binary[method](base + i * stride + k * bytes);
    if (a.normalized && a.componentType === 5121) value /= 255;
    if (a.normalized && a.componentType === 5123) value /= 65535;
    values.push(value);
  }
  return { values, count: a.count, arity };
}

const rgbKey = (rgb) => rgb.map((n) => Math.max(0, Math.min(255, Math.round(n)))).join(',');
const clampBox = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

function copyOriginalGeometry(gltf, binary, materials, components) {
  const materialMap = new Map(), triangleParts = [];
  const originalMaterials = gltf.materials || [];
  const sourceParts = allParts();
  for (const [primitiveIndex, primitive] of gltf.meshes[0].primitives.entries()) {
    const pos = readAccessor(gltf, binary, primitive.attributes.POSITION).values;
    const norm = primitive.attributes.NORMAL === undefined ? null : readAccessor(gltf, binary, primitive.attributes.NORMAL).values;
    const uv = primitive.attributes.TEXCOORD_0 === undefined ? null : readAccessor(gltf, binary, primitive.attributes.TEXCOORD_0).values;
    const colorAccessor = primitive.attributes.COLOR_0 === undefined ? null : readAccessor(gltf, binary, primitive.attributes.COLOR_0);
    const indices = readAccessor(gltf, binary, primitive.indices).values;
    const materialIndex = primitive.material || 0, sourceMat = originalMaterials[materialIndex] || {};
    const metallic = sourceMat.pbrMetallicRoughness?.metallicFactor || 0;
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i);
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const unite = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
    const firstFace = new Map();
    for (let face = 0; face < parent.length; face++) for (let j = 0; j < 3; j++) {
      const vertex = indices[face * 3 + j];
      if (firstFace.has(vertex)) unite(face, firstFace.get(vertex)); else firstFace.set(vertex, face);
    }
    const groups = new Map();
    for (let face = 0; face < parent.length; face++) {
      const verts = [indices[face * 3], indices[face * 3 + 1], indices[face * 3 + 2]];
      let rgb = sourceMat.pbrMetallicRoughness?.baseColorFactor?.slice(0, 3).map((v) => v * 255) || [255, 255, 255];
      if (colorAccessor) rgb = [0, 1, 2].map((channel) => verts.reduce((sum, vertex) => sum + colorAccessor.values[vertex * colorAccessor.arity + channel] * (colorAccessor.values[vertex * colorAccessor.arity + channel] <= 1 ? 255 : 1), 0) / 3);
      const color = rgb.map((v) => Math.round(v));
      const groupKey = `${root(face)}:${rgbKey(color)}`;
      let group = groups.get(groupKey);
      if (!group) {
        const key = `${materialIndex}:${rgbKey(color)}`;
        if (!materialMap.has(key)) {
          const factor = 1 - metallic;
          const rgbOut = color.map((v) => Math.round(v * factor));
          const materialId = materials.length;
          materials.push({ name: `${sourceMat.name || `Original ${materialIndex}`} ${rgbKey(color)}`, color: [...rgbOut.map((v) => v / 255), 1] });
          materialMap.set(key, materialId);
        }
        group = { material: materialMap.get(key), component: root(face), primitiveIndex, rgb: color, vertices: new Map(), positions: [], normals: [], uvs: [], indices: [] };
        groups.set(groupKey, group);
      }
      for (const vertex of verts) {
        let local = group.vertices.get(vertex);
        if (local === undefined) {
          local = group.vertices.size; group.vertices.set(vertex, local);
          group.positions.push(pos[vertex * 3], pos[vertex * 3 + 1], pos[vertex * 3 + 2]);
          if (norm) group.normals.push(norm[vertex * 3], norm[vertex * 3 + 1], norm[vertex * 3 + 2]);
          else group.normals.push(0, 1, 0);
          if (uv) group.uvs.push(uv[vertex * 2], uv[vertex * 2 + 1]); else group.uvs.push(0, 0);
        }
        group.indices.push(local);
      }
    }
    for (const group of groups.values()) {
      const part = { material: group.material, positions: group.positions, normals: group.normals, uvs: group.uvs, indices: group.indices };
      part.box = clampBox(part.positions);
      sourceParts.push(part);
      const meta = { materialIndex, primitiveIndex, rgb: group.rgb, box: part.box, triangles: group.indices.length / 3 };
      components.push(meta); triangleParts.push(meta);
    }
  }
  return { materialMap, sourceParts, triangleParts };
}

const size = (b, axis) => b.max[axis] - b.min[axis];
const center = (b, axis) => (b.max[axis] + b.min[axis]) / 2;
const sameColor = (c, rgb) => c.rgb.every((v, i) => Math.abs(v - rgb[i]) < 3);

export default async function make(row) {
  const { json, binary } = parseGlb(join(ORIGINALS, `${row.short}.glb`));
  const materials = [], textures = [], components = [];
  const imported = copyOriginalGeometry(json, binary, materials, components);
  const solidMaterials = new Map();
  const addSolid = (name, rgb) => {
    const key = rgbKey(rgb);
    if (!solidMaterials.has(key)) {
      solidMaterials.set(key, materials.length);
      materials.push({ name, color: [...rgb.map((v) => v / 255), 1] });
    }
    return solidMaterials.get(key);
  };
  const pickOriginal = (predicate, fallback) => {
    for (const part of components) if (predicate(part)) {
      const id = imported.materialMap.get(`${part.materialIndex}:${rgbKey(part.rgb)}`);
      if (id !== undefined) return id;
    }
    return addSolid('Detail', fallback);
  };
  const metal = pickOriginal((p) => p.materialIndex === 1 && p.rgb[0] > 70 && p.rgb[0] < 120 && p.rgb[1] > p.rgb[0], [75, 85, 94]);
  const dark = pickOriginal((p) => p.materialIndex === 0 && p.rgb[0] < 25 && p.rgb[1] < 30 && p.rgb[2] < 40, [12, 18, 23]);
  const tire = pickOriginal((p) => p.rgb[0] < 20 && p.rgb[1] < 25 && p.rgb[2] < 30 && size(p.box, 1) > 0.14 && size(p.box, 0) > 0.05 && size(p.box, 0) < 0.12, [16, 21, 24]);
  const tireLugs = addSolid('Tread rubber', [18, 23, 26]);
  const labelMat = materials.length;
  materials.push({ name: 'Korean mission tag', texture: 0 });
  textures.push(await labelTexture([{ text: row.short.endsWith('001') ? '달 탐사 01' : row.short.endsWith('002') ? '달 탐사 02' : '달 탐사 03', size: 34 }, { text: '탐사 임무', size: 25, color: '#31516a' }], { paper: '#fff7df', border: '#bd9558', width: 320, height: 140, out: [256, 112] }));

  const dims = (p) => [size(p.box, 0), size(p.box, 1), size(p.box, 2)];
  const body = components.filter((p) => p.rgb[0] > 220 && p.rgb[1] > 190 && p.rgb[2] > 130 && p.box.min[1] > 0.1 && p.box.max[1] < 0.5 && size(p.box, 0) > 0.35).sort((a, b) => b.triangles - a.triangles)[0];
  const wheels = components.filter((p) => p.rgb[0] < 20 && p.rgb[1] < 28 && p.rgb[2] < 40 && p.box.min[1] < 0.002 && p.box.max[1] < 0.28 && size(p.box, 1) > 0.14 && size(p.box, 0) > 0.05 && size(p.box, 0) < 0.12).sort((a, b) => center(a.box, 0) - center(b.box, 0) || center(a.box, 2) - center(b.box, 2));
  const panel = components.filter((p) => p.rgb[0] < 25 && p.rgb[1] < 30 && p.rgb[2] < 45 && p.box.min[1] > 0.32 && p.box.min[1] < 0.46 && size(p.box, 0) > 0.35 && size(p.box, 2) > 0.25).sort((a, b) => b.triangles - a.triangles)[0];
  const sensors = components.filter((p) => p.rgb[1] > 120 && p.rgb[2] > 125 && p.rgb[0] < 80 && p.box.min[1] > 0.6).sort((a, b) => center(a.box, 0) - center(b.box, 0));
  const module = components.filter((p) => p.rgb[1] > p.rgb[0] * 1.6 && p.rgb[1] > p.rgb[2] * 1.25 && p.box.min[1] > 0.35 && p.box.max[1] < 0.6 && size(p.box, 0) > 0.08).sort((a, b) => b.triangles - a.triangles)[0];

  if (body) {
    const x = center(body.box, 0), y = body.box.min[1] + Math.min(0.055, size(body.box, 1) * 0.31), z = body.box.max[2];
    decal(labelMat, x + size(body.box, 0) * 0.22, y, z + 0.0005, Math.min(0.15, size(body.box, 0) * 0.31), 0.047, '+z');
    // Four flush rivets on the forward hull face.
    for (const sx of [-1, 1]) for (const sy of [0, 1]) {
      cylinder(metal, x + sx * size(body.box, 0) * 0.43, body.box.min[1] + size(body.box, 1) * (sy ? 0.76 : 0.24), z - 0.0015, 0.004, 0.002, { axis: 'z', seg: 6, res: 1 });
    }
  }

  // Preserve each source wheel shell and add quiet tire blocks and hub hardware to its side faces.
  for (const wheel of wheels) {
    const cx = center(wheel.box, 0), cy = center(wheel.box, 1), cz = center(wheel.box, 2), radius = Math.min(size(wheel.box, 1), size(wheel.box, 2)) * 0.44;
    const faceX = cx >= 0 ? wheel.box.max[0] - 0.001 : wheel.box.min[0] + 0.001;
    for (let n = 0; n < 6; n++) {
      const a = (n * Math.PI) / 3;
      const lug = box(tireLugs, cx, cy + Math.sin(a) * radius, cz + Math.cos(a) * radius, size(wheel.box, 0) * 0.7, 0.012, 0.009);
      transform(lug, { rotX: (-a * 180) / Math.PI, about: [cx, cy, cz] });
    }
    for (let n = 0; n < 4; n++) {
      const a = (Math.PI / 4) + (n * Math.PI) / 2;
      cylinder(metal, faceX, cy + Math.sin(a) * radius * 0.46, cz + Math.cos(a) * radius * 0.46, 0.0035, 0.0015, { axis: 'x', seg: 6, res: 1 });
    }
  }

  if (panel) {
    const left = panel.box.min[0] + 0.035, right = panel.box.max[0] - 0.035, front = panel.box.max[2] - 0.025, rear = panel.box.min[2] + 0.025, top = panel.box.max[1] + 0.0005;
    // Hairline perimeter and bus bars sit on, rather than replace, the original navy photovoltaic face.
    box(metal, left, top, center(panel.box, 2), 0.0025, 0.0012, rear - front);
    box(metal, right, top, center(panel.box, 2), 0.0025, 0.0012, rear - front);
    for (const f of [0.28, 0.5, 0.72]) box(metal, center(panel.box, 0), top, rear + (front - rear) * f, right - left, 0.0012, 0.0025);
    for (const f of [0.36, 0.64]) box(metal, left + (right - left) * f, top, center(panel.box, 2), 0.0015, 0.0012, rear - front);
  }

  // Instrument camera: retain the original teal sensor faces and give each lens a thin dark bezel.
  for (const sensor of sensors) {
    const x = center(sensor.box, 0), y = center(sensor.box, 1), z = sensor.box.max[2];
    cylinder(dark, x, y, z + 0.0004, Math.max(size(sensor.box, 0), size(sensor.box, 1)) * 0.51, 0.0015, { axis: 'z', seg: 10, res: 1 });
    cylinder(imported.materialMap.get(`${sensor.materialIndex}:${rgbKey(sensor.rgb)}`), x, y, z + 0.0015, Math.min(size(sensor.box, 0), size(sensor.box, 1)) * 0.34, 0.001, { axis: 'z', seg: 10, res: 1 });
  }

  if (row.short.endsWith('002') && module) {
    const z = module.box.max[2];
    decal(labelMat, center(module.box, 0), center(module.box, 1), z + 0.0005, Math.min(0.07, size(module.box, 0) * 0.58), 0.035, '+z');
    for (const sx of [-1, 1]) box(metal, center(module.box, 0) + sx * size(module.box, 0) * 0.4, module.box.min[1] + 0.008, center(module.box, 2), 0.004, 0.016, size(module.box, 2) * 0.75);
  }

  const mast = components.filter((p) => p.materialIndex === 1 && p.rgb[0] > 70 && p.rgb[0] < 120 && size(p.box, 1) > 0.25 && size(p.box, 0) < 0.06 && size(p.box, 2) < 0.06 && p.box.min[1] > 0.3 && p.box.max[1] < 0.78).sort((a, b) => b.triangles - a.triangles)[0];
  if (mast) for (const y of [mast.box.min[1] + size(mast.box, 1) * 0.18, mast.box.min[1] + size(mast.box, 1) * 0.78]) {
    cylinder(metal, center(mast.box, 0), y, center(mast.box, 2), Math.max(size(mast.box, 0), size(mast.box, 2)) * 0.68, 0.006, { axis: 'y', seg: 8, res: 1 });
  }

  if (row.short.endsWith('003')) {
    const seat = components.filter((p) => p.rgb[0] < 25 && p.rgb[1] < 30 && p.rgb[2] < 45 && p.box.min[1] > 0.35 && p.box.max[1] < 0.75 && size(p.box, 0) > 0.3).sort((a, b) => b.triangles - a.triangles)[0];
    if (seat) {
      // Piping follows the original seat and back panels without changing their outline.
      const forward = seat.box.max[2] + 0.0005;
      for (const f of [0.34, 0.52, 0.70]) box(metal, center(seat.box, 0), seat.box.min[1] + size(seat.box, 1) * f, forward, size(seat.box, 0) * 0.72, 0.0018, 0.001);
      const cushion = components.filter((p) => p.rgb[0] < 25 && p.box.min[1] > 0.34 && p.box.min[1] < 0.42 && size(p.box, 0) > 0.25 && size(p.box, 2) > 0.18).sort((a, b) => b.triangles - a.triangles)[0];
      if (cushion) for (const x of [center(cushion.box, 0) - size(cushion.box, 0) * 0.24, center(cushion.box, 0) + size(cushion.box, 0) * 0.24]) {
        box(metal, x, cushion.box.max[1] + 0.0005, center(cushion.box, 2), 0.0018, 0.001, size(cushion.box, 2) * 0.58);
      }
    }

    const goldPosts = components.filter((p) => p.materialIndex === 1 && p.rgb[0] > 130 && p.rgb[0] < 220 && p.rgb[1] > 80 && p.rgb[1] < 160 && size(p.box, 1) > 0.3 && size(p.box, 0) < 0.06 && size(p.box, 2) < 0.06);
    for (const post of goldPosts) {
      const y = post.box.min[1] + size(post.box, 1) * 0.84;
      box(metal, center(post.box, 0), y, center(post.box, 2), size(post.box, 0) * 1.15, 0.006, size(post.box, 2) * 1.15);
    }

    // Small reachable controls on the rover's forward deck, clear of the original seat and canopy.
    if (body) {
      const x = center(body.box, 0), y = body.box.max[1] + 0.026, z = body.box.max[2] * 0.48;
      box(dark, x, y, z, 0.13, 0.052, 0.035);
      box(metal, x, y + 0.012, z + 0.018, 0.088, 0.018, 0.0015);
      for (let n = 0; n < 3; n++) cylinder(metal, x - 0.038 + n * 0.038, y - 0.011, z + 0.019, 0.004, 0.002, { axis: 'z', seg: 6, res: 1 });
      decal(labelMat, x, y + 0.012, z + 0.019, 0.075, 0.014, '+z');
    }
  }

  return { materials, textures, bake: { strength: 0.12 } };
}
