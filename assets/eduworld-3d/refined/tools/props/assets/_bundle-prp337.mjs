import fs from 'node:fs';
import path from 'node:path';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const SPECS = {
  'a160-manta-ray-001-v1': { title: 'Manta ray', kind: 'manta', gills: 5 },
  'a160-great-white-shark-001-v1': { title: 'Great white shark', kind: 'shark', gills: 5 },
  'a160-tuna-001-v1': { title: 'Tuna', kind: 'tuna', gills: 4 },
};

const round = (v) => Number(v.toFixed(6));
const colorKey = (c) => c.slice(0, 3).map(round).join(',');
const length = (v) => Math.hypot(...v) || 1;
const normalize = (v) => v.map((x) => x / length(v));
const subtract = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function readGlb(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Not a GLB: ${file}`);
  let json, bin;
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = bytes.readUInt32LE(at), kind = bytes.readUInt32LE(at + 4), start = at + 8;
    if (kind === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', start, start + size).replace(/[\0 ]+$/, ''));
    if (kind === 0x004e4942) bin = bytes.subarray(start, start + size);
    at = start + size;
  }
  if (!json || !bin) throw new Error(`Incomplete GLB: ${file}`);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const formats = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
    const [size, method] = formats[a.componentType], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || components * size;
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, j) => bin[method](start + i * stride + j * size) / divisor));
  };
  return { json, accessor };
}

function partBounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export default async function make(row) {
  const spec = SPECS[row.short];
  if (!spec) throw new Error(`No prp337 fish refinement for ${row.short}`);
  const original = readGlb(path.join(ORIGINALS, `${row.short}.glb`));
  const materials = [], materialByColor = new Map(), buckets = new Map(), originalSurfaces = [];

  const material = (rgb, name) => {
    const key = colorKey(rgb);
    if (materialByColor.has(key)) return materialByColor.get(key);
    const index = materials.length;
    materials.push({ name, color: [...rgb.slice(0, 3), 1] });
    materialByColor.set(key, index);
    buckets.set(index, { positions: [], normals: [], uvs: [], indices: [] });
    return index;
  };
  const append = (mi, positions, normals, uvs, indices) => {
    const b = buckets.get(mi), base = b.positions.length / 3;
    b.positions.push(...positions); b.normals.push(...normals); b.uvs.push(...uvs);
    b.indices.push(...indices.map((i) => i + base));
  };

  // Copy every source face, retaining its exact position, normal, layout and own vertex colour.
  const sourcePrimitives = [];
  for (const [pi, primitive] of original.json.meshes[0].primitives.entries()) {
    const attrs = primitive.attributes;
    const positions = original.accessor(attrs.POSITION), normals = original.accessor(attrs.NORMAL);
    const colors = attrs.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : original.accessor(attrs.COLOR_0);
    const sourceIndices = primitive.indices === undefined ? positions.map((_, i) => i) : original.accessor(primitive.indices).flat();
    const grouped = new Map();
    for (let i = 0; i < sourceIndices.length; i += 3) {
      const tri = sourceIndices.slice(i, i + 3), rgb = colors[tri[0]].slice(0, 3), key = colorKey(rgb);
      if (tri.some((v) => colorKey(colors[v]) !== key)) throw new Error(`Mixed source vertex colours in ${row.short}`);
      if (!grouped.has(key)) grouped.set(key, { rgb, triangles: [] });
      grouped.get(key).triangles.push(tri);
    }
    for (const [key, group] of grouped) {
      const mi = material(group.rgb, `${spec.title} · original surface ${pi + 1} · ${key}`);
      const outP = [], outN = [], outU = [], outI = [], remap = new Map();
      for (const tri of group.triangles) for (const sourceIndex of tri) {
        const p = positions[sourceIndex], n = normals[sourceIndex];
        const vertexKey = [...p, ...n, ...colors[sourceIndex].slice(0, 3)].map(round).join(',');
        let index = remap.get(vertexKey);
        if (index === undefined) {
          index = remap.size; remap.set(vertexKey, index);
          outP.push(...p); outN.push(...n); outU.push(p[0], p[2]);
        }
        outI.push(index);
      }
      append(mi, outP, outN, outU, outI);
      if (pi === 0) originalSurfaces.push(...positions.map((p, i) => ({ p, rgb: colors[i].slice(0, 3) })));
    }
    sourcePrimitives.push({ positions, colors });
  }
  const sourceScalarCounts = new Map([...buckets].map(([mi, bucket]) => [mi, bucket.positions.length]));

  const dominant = (() => {
    const counts = new Map();
    for (const c of sourcePrimitives[0].colors) {
      const key = colorKey(c); counts.set(key, (counts.get(key) || 0) + 1);
    }
    const key = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    return sourcePrimitives[0].colors.find((c) => colorKey(c) === key).slice(0, 3);
  })();
  const basePoints = originalSurfaces.filter((v) => colorKey(v.rgb) === colorKey(dominant)).map((v) => v.p);
  const sourcePositions = sourcePrimitives.flatMap((p) => p.positions.flat());
  const sourceBounds = partBounds(sourcePositions);
  const W = row.w, D = row.d, H = row.h;
  const shade = material(dominant.map((v) => v * 0.70), `${spec.title} · soft gill seams`);
  const glint = material(dominant.map((v) => Math.min(1, v * 1.08)), `${spec.title} · satin highlights`);
  const finRay = material(dominant.map((v) => Math.min(1, v * 0.9)), `${spec.title} · fin detail`);

  const atSide = (side, z, y, lift = 0) => {
    const nearby = basePoints.filter((p) => side * p[0] > W * 0.018 && Math.abs(p[2] - z) < D * 0.14 && Math.abs(p[1] - y) < H * 0.23);
    if (!nearby.length) return [side * W * 0.15, y, z];
    const scored = nearby.map((p) => ({ p, score: Math.hypot((p[2] - z) / D, (p[1] - y) / H) })).sort((a, b) => a.score - b.score);
    const limit = scored[Math.min(12, scored.length - 1)].score + 0.035;
    const surfaceX = Math.max(...scored.filter((v) => v.score <= limit).map((v) => side * v.p[0]));
    return [side * (surfaceX + lift), y, z];
  };
  const topAt = (x, z, lift = 0) => {
    const nearby = basePoints.map((p) => ({ p, score: Math.hypot((p[0] - x) / W, (p[2] - z) / D) }))
      .sort((a, b) => a.score - b.score).slice(0, 12);
    const top = nearby.reduce((best, v) => v.p[1] > best.p[1] ? v : best, nearby[0]);
    return [x, top.p[1] + lift, z];
  };

  const addTube = (mi, points, radius, sides = 6) => {
    if (points.length < 2) return;
    const P = [], N = [], U = [], I = [];
    for (let j = 0; j < points.length; j++) {
      const tangent = normalize(subtract(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
      const ref = Math.abs(tangent[1]) < 0.86 ? [0, 1, 0] : [1, 0, 0];
      const u = normalize(cross(tangent, ref)), v = normalize(cross(tangent, u));
      const r = Array.isArray(radius) ? radius[j] : radius;
      for (let k = 0; k <= sides; k++) {
        const a = 2 * Math.PI * k / sides, n = u.map((q, i) => q * Math.cos(a) + v[i] * Math.sin(a));
        P.push(...points[j].map((q, i) => q + n[i] * r)); N.push(...n); U.push(k / sides, j / (points.length - 1));
      }
    }
    const stride = sides + 1;
    for (let j = 0; j < points.length - 1; j++) for (let k = 0; k < sides; k++) {
      const a = j * stride + k, b = a + stride, c = a + 1, d = b + 1;
      I.push(a, c, b, c, d, b);
    }
    append(mi, P, N, U, I);
  };
  const addEllipsoid = (mi, center, radii, lat = 4, lon = 6) => {
    const P = [], N = [], U = [], I = [], stride = lon + 1;
    for (let j = 0; j <= lat; j++) for (let i = 0; i <= lon; i++) {
      const theta = Math.PI * j / lat, phi = 2 * Math.PI * i / lon;
      const unit = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
      P.push(...center.map((v, k) => v + unit[k] * radii[k]));
      N.push(...normalize(unit.map((v, k) => v / radii[k]))); U.push(i / lon, j / lat);
    }
    for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
      const a = j * stride + i, b = a + stride, c = a + 1, d = b + 1;
      I.push(a, c, b, c, d, b);
    }
    append(mi, P, N, U, I);
  };
  const bodyLine = (side, zAt, yAt, mi, radius, steps = 9) => {
    const points = Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1), z = zAt(t), y = yAt(t);
      return atSide(side, z, y, radius * 0.5);
    });
    addTube(mi, points, radius, 6);
  };

  // Soft anatomy lines, mouth, and subdued relief stay inside the source silhouette.
  const lineRadius = Math.min(W, H) * (spec.kind === 'manta' ? 0.011 : 0.008);
  if (spec.kind === 'manta') {
    // Broad, short smile and narrow cephalic-lobe creases on the front of the disc.
    addTube(shade, Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, x = W * (-0.105 + t * 0.21), z = D * (0.438 - 0.025 * Math.sin(Math.PI * t));
      return topAt(x, z, lineRadius * 0.55);
    }), lineRadius * 0.72, 6);
    for (const side of [-1, 1]) {
      bodyLine(side, (t) => D * (0.32 + t * 0.13), (t) => H * (0.63 - 0.08 * t), shade, lineRadius * 0.82, 6);
      // Delicate rays trace the inner wing surfaces; the outer wing shape remains untouched.
      for (let ray = 0; ray < 4; ray++) {
        const x0 = side * W * (0.12 + ray * 0.018), x1 = side * W * (0.25 + ray * 0.045);
        const z0 = D * (0.20 - ray * 0.025), z1 = z0 - D * (0.055 + ray * 0.012);
        const points = Array.from({ length: 5 }, (_, i) => {
          const t = i / 4, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
          return topAt(x, z, lineRadius * 0.28);
        });
        addTube(glint, points, lineRadius * 0.48, 5);
      }
      // Five tiny vent marks on each half of the underside, plus visible pale dorsal speckles.
      for (let vent = 0; vent < spec.gills; vent++) {
        const x = side * W * (0.025 + vent * 0.016), z = D * (0.34 - vent * 0.018);
        const p = atSide(side, z, H * 0.47, lineRadius * 0.45);
        addEllipsoid(shade, p, [lineRadius * 0.55, lineRadius * 0.12, lineRadius * 0.28], 3, 5);
      }
      for (let spot = 0; spot < 4; spot++) {
        const x = side * W * (0.13 + spot * 0.035), z = D * (0.24 - spot * 0.035), p = topAt(x, z, lineRadius * 0.35);
        addEllipsoid(glint, p, [lineRadius * 0.55, lineRadius * 0.16, lineRadius * 0.43], 3, 5);
      }
    }
    // A slim highlight follows the tapering tail on the original central axis.
    addTube(glint, Array.from({ length: 7 }, (_, i) => {
      const t = i / 6, z = D * (0.05 - t * 0.43);
      return topAt(0, z, lineRadius * 0.28);
    }), lineRadius * 0.40, 5);
  } else {
    // Paired lateral lines, gill slits, and a curved lower-jaw seam follow the original hull.
    for (const side of [-1, 1]) {
      bodyLine(side, (t) => D * (-0.30 + t * 0.58), (t) => H * (0.49 + 0.018 * Math.sin(Math.PI * t)), glint, lineRadius * 0.64, 12);
      for (let slit = 0; slit < spec.gills; slit++) {
        const zBase = D * (spec.kind === 'shark' ? 0.15 : 0.30) - slit * D * 0.018;
        bodyLine(side,
          (t) => zBase - D * 0.014 * Math.sin(Math.PI * t),
          (t) => H * (0.34 + 0.30 * t), shade, lineRadius * 0.86, 7);
      }
      // Fine paired scale glints sit flush along the broad mid-body, not on the fins.
      const scaleCount = spec.kind === 'shark' ? 4 : 5;
      for (let i = 0; i < scaleCount; i++) {
        const z = D * (-0.17 + i * 0.052), y = H * (0.47 + 0.015 * (i % 2));
        const p = atSide(side, z, y, lineRadius * 0.35);
        addEllipsoid(glint, p, [lineRadius * 0.55, lineRadius * 0.35, lineRadius * 0.70], 3, 5);
      }
      // Three short pectoral-ray accents lead away from each fin root.
      for (let ray = 0; ray < 3; ray++) {
        const z0 = D * (0.045 - ray * 0.018), z1 = z0 - D * (0.07 + ray * 0.012);
        const y0 = H * (0.44 - ray * 0.022), y1 = y0 - H * (0.065 + ray * 0.012);
        const points = Array.from({ length: 4 }, (_, i) => {
          const t = i / 3;
          return atSide(side, z0 + (z1 - z0) * t, y0 + (y1 - y0) * t, lineRadius * 0.40);
        });
        addTube(finRay, points, lineRadius * 0.42, 5);
      }
    }
    const mouthZ = D * (spec.kind === 'shark' ? 0.455 : 0.46), mouthY = H * (spec.kind === 'shark' ? 0.285 : 0.30);
    addTube(shade, Array.from({ length: 9 }, (_, i) => {
      const t = i / 8, x = W * (-0.07 + t * 0.14);
      return [x, mouthY - H * 0.014 * Math.sin(Math.PI * t), mouthZ - D * 0.005 * Math.sin(Math.PI * t)];
    }), lineRadius * 0.85, 6);
    // A soft brow/cheek sweep adds readable facial structure without altering the source eyes.
    for (const side of [-1, 1]) {
      bodyLine(side, (t) => D * (0.43 - t * 0.035), (t) => H * (0.56 - t * 0.025), glint, lineRadius * 0.47, 5);
    }
    if (spec.kind === 'shark') {
      // Short highlight strokes at the dorsal fin's base emphasize its distinctive profile.
      for (const side of [-1, 1]) {
        addTube(finRay, Array.from({ length: 5 }, (_, i) => {
          const t = i / 4, x = side * W * (0.035 + t * 0.11), z = D * (0.26 + t * 0.025);
          return topAt(x, z, lineRadius * 0.3);
        }), lineRadius * 0.43, 5);
      }
    } else {
      // Fine gold-toned pinstripes echo the source tuna finlets without moving their colour.
      for (let i = 0; i < 4; i++) {
        const z = D * (-0.29 - i * 0.028);
        bodyLine(1, () => z, (t) => H * (0.56 + t * 0.025), glint, lineRadius * 0.4, 4);
        bodyLine(-1, () => z, (t) => H * (0.56 + t * 0.025), glint, lineRadius * 0.4, 4);
      }
    }
  }

  // Normalize the original envelope to the exact catalog size, centered on x/z and resting on y=0.
  const sx = W / (sourceBounds.max[0] - sourceBounds.min[0]);
  const sy = H / (sourceBounds.max[1] - sourceBounds.min[1]);
  const sz = D / (sourceBounds.max[2] - sourceBounds.min[2]);
  for (const [mi, b] of buckets) {
    if (!b.positions.length) continue;
    const firstDetail = sourceScalarCounts.get(mi) ?? 0;
    for (let i = 0; i < b.positions.length; i += 3) {
      b.positions[i] = (b.positions[i] - sourceBounds.min[0]) * sx - W / 2;
      b.positions[i + 1] = (b.positions[i + 1] - sourceBounds.min[1]) * sy;
      b.positions[i + 2] = (b.positions[i + 2] - sourceBounds.min[2]) * sz - D / 2;
      if (i >= firstDetail) {
        b.positions[i] = Math.max(-W / 2 + 0.00015, Math.min(W / 2 - 0.00015, b.positions[i]));
        b.positions[i + 1] = Math.max(0.00015, Math.min(H - 0.00015, b.positions[i + 1]));
        b.positions[i + 2] = Math.max(-D / 2 + 0.00015, Math.min(D / 2 - 0.00015, b.positions[i + 2]));
      }
    }
    const box = partBounds(b.positions);
    allParts().push({ material: mi, ...b, box });
  }
  const pointCount = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short} point budget exceeded: ${pointCount}`);
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i += 3) {
    if (p.positions[i] < -W / 2 - 0.0003 || p.positions[i] > W / 2 + 0.0003 ||
        p.positions[i + 1] < -0.0003 || p.positions[i + 1] > H + 0.0003 ||
        p.positions[i + 2] < -D / 2 - 0.0003 || p.positions[i + 2] > D / 2 + 0.0003) {
      throw new Error(`${row.short} detail outside catalog envelope: ${p.positions.slice(i, i + 3).map((v) => v.toFixed(4))}`);
    }
  }
  return { materials, textures: [], bake: { strength: 0.12 } };
}
