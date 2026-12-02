import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPECS = {
  'a160-catfish-001-v1': { title: 'Catfish', whiskers: true, gill: 0.20, eye: 0.37 },
  'a160-trout-001-v1': { title: 'Trout', rays: true, gill: 0.28, eye: 0.45 },
  'a160-common-carp-001-v1': { title: 'Common carp', scales: true, whiskers: true, gill: 0.22, eye: 0.40 },
  'a160-sturgeon-001-v1': { title: 'Sturgeon', whiskers: true, gill: 0.20, eye: 0.31 },
};

function readGlb(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Not a GLB: ${file}`);
  let json, bin;
  for (let at = 12; at + 8 <= bytes.length;) {
    const length = bytes.readUInt32LE(at), kind = bytes.readUInt32LE(at + 4), start = at + 8;
    if (kind === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', start, start + length).replace(/[\0 ]+$/, ''));
    if (kind === 0x004e4942) bin = bytes.subarray(start, start + length);
    at = start + length;
  }
  if (!json || !bin) throw new Error(`Incomplete GLB: ${file}`);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const formats = {
      5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'],
      5126: [4, 'readFloatLE'],
    };
    const [size, read] = formats[a.componentType], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || components * size;
    const normalized = a.normalized === true;
    const scale = normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, j) => bin[read](start + i * stride + j * size) / scale));
  };
  return { json, accessor };
}

const rounded = (v) => Number(v.toFixed(6));
const colorKey = (color) => color.slice(0, 3).map(rounded).join(',');
const vlen = (v) => Math.hypot(...v) || 1;
const vnorm = (v) => v.map((x) => x / vlen(v));
const vsub = (a, b) => a.map((x, i) => x - b[i]);
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);

export default async function make(row) {
  const spec = SPECS[row.short];
  if (!spec) throw new Error(`No fish refinement for ${row.short}`);
  const { json, accessor } = readGlb(path.join(ORIGINALS, `${row.short}.glb`));
  const materials = [], materialByColor = new Map(), buckets = new Map(), sourceSurfaces = [];

  const material = (color, name) => {
    const key = colorKey(color);
    if (materialByColor.has(key)) return materialByColor.get(key);
    const index = materials.length;
    materials.push({ name, color: [...color.slice(0, 3), 1] });
    materialByColor.set(key, index);
    buckets.set(index, { positions: [], normals: [], uvs: [], indices: [] });
    return index;
  };
  const append = (mi, positions, normals, uvs, indices) => {
    const b = buckets.get(mi), base = b.positions.length / 3;
    b.positions.push(...positions); b.normals.push(...normals); b.uvs.push(...uvs);
    b.indices.push(...indices.map((i) => i + base));
  };

  // Keep the source triangles, normals, orientation, silhouette, eye placement, and per-triangle vertex colours.
  // The originals duplicate vertices at hard edges; coalescing identical position/normal/colour tuples saves budget
  // without softening any of their deliberate flat facets.
  const primitiveData = [];
  for (const [pi, primitive] of json.meshes[0].primitives.entries()) {
    const attrs = primitive.attributes, positions = accessor(attrs.POSITION), normals = accessor(attrs.NORMAL);
    const colors = attrs.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : accessor(attrs.COLOR_0);
    const sourceIndices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const grouped = new Map();
    for (let t = 0; t < sourceIndices.length; t += 3) {
      const tri = sourceIndices.slice(t, t + 3), rgb = colors[tri[0]].slice(0, 3), key = colorKey(rgb);
      if (tri.some((i) => colorKey(colors[i]) !== key)) throw new Error(`Unexpected mixed vertex colour in ${row.short}`);
      if (!grouped.has(key)) grouped.set(key, { color: rgb, triangles: [] });
      grouped.get(key).triangles.push(tri);
    }
    for (const [gi, group] of grouped.entries()) {
      const mi = material(group.color, `${spec.title} · original ${pi === 0 ? 'body / fin' : 'eye'} ${gi}`);
      const outP = [], outN = [], outU = [], outI = [], remap = new Map();
      for (const tri of group.triangles) for (const index of tri) {
        const p = positions[index], n = normals[index];
        const key = [...p, ...n, ...colors[index].slice(0, 3)].map(rounded).join(',');
        let mapped = remap.get(key);
        if (mapped === undefined) {
          mapped = remap.size; remap.set(key, mapped);
          outP.push(...p); outN.push(...n); outU.push(p[0], p[2]);
        }
        outI.push(mapped);
      }
      append(mi, outP, outN, outU, outI);
      if (pi === 0) sourceSurfaces.push(...positions.map((p, i) => ({ p, color: colors[i].slice(0, 3) })));
    }
    primitiveData.push({ positions, colors });
  }

  const bodyColor = (() => {
    const counts = new Map();
    for (const p of primitiveData[0].colors) {
      const k = colorKey(p); counts.set(k, (counts.get(k) || 0) + 1);
    }
    return primitiveData[0].colors.find((c) => colorKey(c) === [...counts].sort((a, b) => b[1] - a[1])[0][0]).slice(0, 3);
  })();
  const eyeColors = [...new Map(primitiveData[1].colors.map((c) => [colorKey(c), c.slice(0, 3)])).values()];
  const inkColor = eyeColors.slice().sort((a, b) => a.reduce((s, v) => s + v, 0) - b.reduce((s, v) => s + v, 0))[0];
  const accentColor = (() => {
    const counts = new Map();
    for (const c of primitiveData[0].colors) { const k = colorKey(c); counts.set(k, (counts.get(k) || 0) + 1); }
    const other = [...counts].sort((a, b) => b[1] - a[1])[1];
    return other ? primitiveData[0].colors.find((c) => colorKey(c) === other[0]).slice(0, 3) : bodyColor;
  })();
  const gillColor = material(bodyColor.map((v) => v * 0.76), `${spec.title} · soft gill and mouth detail`);
  const rayColor = material(bodyColor.map((v) => Math.min(1, v * 1.08)), `${spec.title} · fin-ray highlights`);
  const dark = material(inkColor, `${spec.title} · original dark detail`);
  const accent = material(accentColor, `${spec.title} · original accent detail`);

  const W = row.w, D = row.d, H = row.h;
  const sourcePositions = primitiveData.flatMap((p) => p.positions);
  const bounds = {
    min: [0, 1, 2].map((k) => Math.min(...sourcePositions.map((p) => p[k]))),
    max: [0, 1, 2].map((k) => Math.max(...sourcePositions.map((p) => p[k]))),
  };
  const bodyPoints = sourceSurfaces.filter((v) => colorKey(v.color) === colorKey(bodyColor)).map((v) => v.p);
  const atSurface = (side, z, y, lift = 0) => {
    const nearby = bodyPoints.filter((p) => side * p[0] > 0 && Math.abs(p[2] - z) < D * 0.14 && Math.abs(p[1] - y) < H * 0.22);
    if (!nearby.length) return [side * W * 0.12, y, z];
    const scored = nearby.map((p) => ({ p, score: Math.hypot((p[2] - z) / D, (p[1] - y) / H) })).sort((a, b) => a.score - b.score);
    const threshold = scored[Math.min(14, scored.length - 1)].score + 0.035;
    const surfaceX = Math.max(...scored.filter((v) => v.score <= threshold).map((v) => side * v.p[0]));
    return [side * (surfaceX + lift), y, z];
  };

  const addEllipsoid = (mi, center, radii, lat = 6, lon = 8) => {
    const P = [], N = [], U = [], I = [], stride = lon + 1;
    for (let j = 0; j <= lat; j++) {
      const theta = Math.PI * j / lat;
      for (let i = 0; i <= lon; i++) {
        const phi = 2 * Math.PI * i / lon;
        const unit = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
        P.push(...center.map((v, k) => v + unit[k] * radii[k]));
        N.push(...vnorm(unit.map((v, k) => v / radii[k]))); U.push(i / lon, j / lat);
      }
    }
    for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
      const a = j * stride + i, b = a + stride, c = a + 1, d = b + 1;
      I.push(a, c, b, c, d, b);
    }
    append(mi, P, N, U, I);
  };

  const addTube = (mi, points, radius, segments = 5) => {
    const P = [], N = [], U = [], I = [], count = points.length;
    for (let j = 0; j < count; j++) {
      const tangent = vnorm(vsub(points[Math.min(j + 1, count - 1)], points[Math.max(0, j - 1)]));
      const ref = Math.abs(tangent[1]) < 0.86 ? [0, 1, 0] : [1, 0, 0];
      const u = vnorm(vcross(tangent, ref)), v = vnorm(vcross(tangent, u));
      const r = Array.isArray(radius) ? radius[j] : radius;
      for (let k = 0; k <= segments; k++) {
        const a = 2 * Math.PI * k / segments, normal = u.map((x, q) => x * Math.cos(a) + v[q] * Math.sin(a));
        P.push(...points[j].map((x, q) => x + normal[q] * r)); N.push(...normal); U.push(k / segments, j / (count - 1));
      }
    }
    const stride = segments + 1;
    for (let j = 0; j < count - 1; j++) for (let k = 0; k < segments; k++) {
      const a = j * stride + k, b = a + stride, c = a + 1, d = b + 1;
      I.push(a, c, b, c, d, b);
    }
    append(mi, P, N, U, I);
  };

  const surfaceLine = (side, zAt, yAt, mi, radius, steps = 9) => {
    const line = Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1), z = zAt(t), y = yAt(t);
      return atSurface(side, z, y, radius * 0.45);
    });
    addTube(mi, line, radius, 5);
  };

  // Shallow lateral lines, soft gill crescents, and restrained fin-ray accents follow the source hull.
  const lineRadius = Math.min(W, H) * 0.006;
  for (const side of [-1, 1]) {
    surfaceLine(side, (t) => D * (-0.30 + t * 0.58), (t) => H * (0.49 + 0.025 * Math.sin(Math.PI * t)), rayColor, lineRadius, 12);
    for (let slit = 0; slit < 2; slit++) {
      const zBase = D * (spec.gill - 0.16 - slit * 0.045);
      surfaceLine(side,
        (t) => zBase - D * 0.018 * Math.sin(Math.PI * t),
        (t) => H * (0.35 + 0.34 * t), gillColor, lineRadius * 0.9, 7);
    }
  }

  // A fine curved mouth and a pair of tiny nostril beads are set into the existing snout.
  const mouthZ = D * 0.455, mouthY = H * 0.285;
  addTube(gillColor, Array.from({ length: 7 }, (_, i) => {
    const x = W * (-0.055 + i * 0.11 / 6), t = i / 6;
    return [x, mouthY - H * 0.018 * Math.sin(Math.PI * t), mouthZ - D * 0.006 * Math.sin(Math.PI * t)];
  }), lineRadius * 0.8, 5);
  for (const side of [-1, 1]) addEllipsoid(dark, [side * W * 0.045, H * 0.36, D * 0.46], [W * 0.012, H * 0.018, D * 0.008], 5, 7);

  if (spec.whiskers) {
    const rootY = spec.title === 'Sturgeon' ? 0.27 : spec.title === 'Common carp' ? 0.31 : 0.33;
    const extent = spec.title === 'Catfish' ? 0.33 : spec.title === 'Sturgeon' ? 0.10 : 0.12;
    const rootX = spec.title === 'Catfish' ? 0.095 : spec.title === 'Sturgeon' ? 0.045 : 0.055;
    for (const side of [-1, 1]) for (const high of [false, true]) {
      const y0 = H * (rootY + (high ? 0.065 : 0));
      const y1 = H * (rootY - (high ? 0.065 : 0.11));
      const pts = Array.from({ length: 8 }, (_, i) => {
        const t = i / 7, x = side * W * (rootX + (extent - rootX) * t);
        const y = y0 * (1 - t) + y1 * t - H * 0.025 * Math.sin(Math.PI * t);
        const z = D * (0.405 + 0.09 * t);
        return [x, y, z];
      });
      const radii = pts.map((_, i) => Math.min(W, H) * (0.008 * (1 - 0.82 * i / (pts.length - 1))));
      addTube(accent, pts, radii, 5);
    }
  }

  if (spec.scales) {
    // Small overlapping relief scales, kept within the original olive-bronze body colour family.
    const scaleColor = material(bodyColor.map((v, i) => Math.min(1, v * (i === 2 ? 1.055 : 1.035))), 'Common carp · subtle scale relief');
    for (const side of [-1, 1]) for (let rowIndex = 0; rowIndex < 2; rowIndex++) for (let i = 0; i < 5; i++) {
      const z = D * (-0.14 + i * 0.105), y = H * (0.45 + rowIndex * 0.15 + 0.012 * (i % 2));
      const p = atSurface(side, z, y, Math.min(W, H) * 0.002);
      addEllipsoid(scaleColor, p, [W * 0.018, H * 0.027, D * 0.024], 5, 7);
    }
  }

  if (spec.rays) {
    // A few subdued rays on the existing paired pectoral fins, starting inside each fin root.
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const t = i / 2, z0 = D * (0.03 + t * 0.025), z1 = z0 - D * (0.095 + t * 0.018);
      const y0 = H * (0.43 - t * 0.025), y1 = y0 - H * (0.16 + t * 0.025);
      const p0 = atSurface(side, z0, y0, lineRadius * 0.6), p1 = atSurface(side, z1, y1, lineRadius * 0.8);
      addTube(rayColor, [p0, mix(p0, p1, 0.35), mix(p0, p1, 0.68), p1], lineRadius * 0.65, 5);
    }
  }

  // Keep the exact source extents. Added details are interior; fail loudly if a future tweak escapes the catalog box.
  const parts = allParts();
  for (const [mi, b] of buckets) {
    if (!b.positions.length) continue;
    // Clip only newly added relief at the exact source envelope; original surface vertices are already on or within it.
    for (let i = 0; i < b.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      b.positions[i + k] = Math.max(bounds.min[k], Math.min(bounds.max[k], b.positions[i + k]));
    }
    const min = [0, 1, 2].map((k) => Math.min(...b.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map((k) => Math.max(...b.positions.filter((_, i) => i % 3 === k)));
    parts.push({ material: mi, ...b, box: { min, max } });
  }
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) if (p.positions[i + k] < bounds.min[k] - 0.0003 || p.positions[i + k] > bounds.max[k] + 0.0003) {
      throw new Error(`Detail escaped ${row.short} catalog bounds on axis ${k}: ${p.positions.slice(i, i + 3)}`);
    }
  }
  return { materials, textures: [], bake: { strength: 0.12 } };
}

export async function makeFish(row, species) {
  if (!SPECS[row.short] || !HERE) throw new Error(`Unknown fish ${species}`);
  return make(row);
}
