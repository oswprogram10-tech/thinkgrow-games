// Marine mammals from their individual source GLBs. The source's connected
// organic parts, bounds and vertex-colour swatches are retained and smoothed.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const ACCESSOR_WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT = {
  5120: { bytes: 1, read: 'readInt8', max: 127 },
  5121: { bytes: 1, read: 'readUInt8', max: 255 },
  5122: { bytes: 2, read: 'readInt16LE', max: 32767 },
  5123: { bytes: 2, read: 'readUInt16LE', max: 65535 },
  5125: { bytes: 4, read: 'readUInt32LE', max: 4294967295 },
  5126: { bytes: 4, read: 'readFloatLE', max: 1 },
};

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, n) => a.map((v) => v * n);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const keyOf = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
const bounds = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};

function unpackGlb(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(offset + 8, offset + 8 + length).toString().trim());
    if (type === 0x004e4942) binary = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  if (!json || !binary) throw new Error(`${short}: source GLB is missing a JSON or binary chunk`);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], info = COMPONENT[a.componentType];
    if (!a || !view || !info || a.sparse) throw new Error(`${short}: unsupported accessor ${index}`);
    const width = ACCESSOR_WIDTH[a.type], stride = view.byteStride || width * info.bytes;
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), divisor = a.normalized ? info.max : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[info.read](start + i * stride + k * info.bytes);
      if (!a.normalized) return value;
      return a.componentType === 5120 || a.componentType === 5122
        ? Math.max(-1, value / divisor) : value / divisor;
    }));
  };
  return { json, accessor };
}

function connectedComponents(positions, indices, colors, primitiveIndex) {
  const welded = new Map(), vertices = [], remap = [];
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i], key = p.map((v) => Math.round(v * 1e6)).join(',');
    if (!welded.has(key)) { welded.set(key, vertices.length); vertices.push(p); }
    remap.push(welded.get(key));
  }
  const faces = [];
  for (let i = 0; i < indices.length; i += 3) {
    const raw = indices.slice(i, i + 3), ids = raw.map((id) => remap[id]);
    if (new Set(ids).size !== 3) continue;
    const rgb = [0, 1, 2].map((k) => raw.reduce((sum, id) => sum + (colors?.[id]?.[k] ?? 1), 0) / 3);
    const colorKey = rgb.map((v) => v.toFixed(7)).join(',');
    faces.push({ ids, color: rgb, colorKey });
  }
  const parent = faces.map((_, i) => i);
  const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
  const edgeFaces = new Map();
  for (let i = 0; i < faces.length; i++) {
    const ids = faces[i].ids;
    for (let j = 0; j < 3; j++) {
      const key = keyOf(ids[j], ids[(j + 1) % 3]);
      if (!edgeFaces.has(key)) edgeFaces.set(key, []);
      edgeFaces.get(key).push(i);
    }
  }
  for (const touching of edgeFaces.values()) for (let i = 1; i < touching.length; i++) join(touching[0], touching[i]);
  const groups = new Map();
  for (let i = 0; i < faces.length; i++) {
    const id = root(i);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(faces[i]);
  }
  return [...groups.values()].map((component, componentIndex) => {
    const used = [...new Set(component.flatMap((f) => f.ids))], local = new Map(used.map((id, i) => [id, i]));
    const P = used.map((id) => vertices[id]);
    return {
      primitiveIndex, componentIndex, positions: P, faces: component.map((f) => ({ ids: f.ids.map((id) => local.get(id)), color: f.color, colorKey: f.colorKey })),
      originalBox: bounds(P.flat()),
    };
  });
}

function sourceModel(short) {
  const { json, accessor } = unpackGlb(short), components = [], allPositions = [];
  for (const [primitiveIndex, primitive] of json.meshes[0].primitives.entries()) {
    const rawPositions = accessor(primitive.attributes.POSITION);
    const rawColors = primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const colors = rawColors?.map((color) => color.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined
      ? Array.from({ length: rawPositions.length }, (_, i) => i)
      : accessor(primitive.indices).map(([v]) => v);
    allPositions.push(...rawPositions.flat());
    components.push(...connectedComponents(rawPositions, indices, colors, primitiveIndex));
  }
  const anchors = Object.fromEntries((json.nodes || []).filter((n) => n.translation).map((n) => [n.name, n.translation]));
  return { components, sourceBox: bounds(allPositions), anchors };
}

function loop(component, scale) {
  let P = component.positions.map((p) => p.map((v, k) => (v - (k === 0 || k === 2 ? scale.source.center[k] : scale.source.min[k])) * scale.factor[k]));
  let faces = component.faces.map((f) => ({ ...f, ids: [...f.ids] }));
  const original = bounds(P.flat());
  const edgeMap = (currentFaces, vertexCount) => {
    const edges = new Map(), neighbors = Array.from({ length: vertexCount }, () => new Set());
    for (const face of currentFaces) for (let j = 0; j < 3; j++) {
      const a = face.ids[j], b = face.ids[(j + 1) % 3], opposite = face.ids[(j + 2) % 3], key = keyOf(a, b);
      neighbors[a].add(b); neighbors[b].add(a);
      if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
      edges.get(key).opposite.push(opposite);
    }
    return { edges, neighbors };
  };
  const { edges, neighbors } = edgeMap(faces, P.length);
  const boundary = Array.from({ length: P.length }, () => []);
  for (const edge of edges.values()) if (edge.opposite.length === 1) {
    boundary[edge.a].push(edge.b); boundary[edge.b].push(edge.a);
  }
  const next = P.map((p, i) => {
    if (boundary[i].length === 2) return add(mul(p, .75), mul(add(P[boundary[i][0]], P[boundary[i][1]]), .125));
    const n = neighbors[i].size;
    if (!n) return [...p];
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    const sum = [...neighbors[i]].reduce((acc, id) => add(acc, P[id]), [0, 0, 0]);
    return add(mul(p, 1 - n * beta), mul(sum, beta));
  });
  for (const edge of edges.values()) {
    const ends = add(P[edge.a], P[edge.b]);
    const point = edge.opposite.length === 2
      ? add(mul(ends, .375), mul(add(P[edge.opposite[0]], P[edge.opposite[1]]), .125))
      : mul(ends, .5);
    edge.id = next.length; next.push(point);
  }
  const refined = [];
  for (const face of faces) {
    const [a, b, c] = face.ids, ab = edges.get(keyOf(a, b)).id, bc = edges.get(keyOf(b, c)).id, ca = edges.get(keyOf(c, a)).id;
    refined.push(
      { ...face, ids: [a, ab, ca] }, { ...face, ids: [ab, b, bc] },
      { ...face, ids: [ca, bc, c] }, { ...face, ids: [ab, bc, ca] },
    );
  }
  P = next;
  faces = refined;
  const rounded = bounds(P.flat());
  P = P.map((p) => p.map((v, k) => original.min[k] + (v - rounded.min[k]) * original.size[k] / (rounded.size[k] || 1)));
  const normals = vertexNormals(P, faces);
  const indices = faces.flatMap((f) => f.ids);
  return { positions: P, normals, faces, indices, box: original };
}

function vertexNormals(P, faces) {
  const N = new Array(P.length * 3).fill(0);
  for (const face of faces) {
    const [a, b, c] = face.ids, p = P[a], q = P[b], r = P[c];
    const n = cross(sub(q, p), sub(r, p));
    for (const id of face.ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const n = unit(N.slice(i, i + 3));
    for (let k = 0; k < 3; k++) N[i + k] = n[k];
  }
  return N;
}

function record(material, positions, normals, indices) {
  const flatP = positions.flat(), box = bounds(flatP), uvs = [];
  for (const p of positions) uvs.push(p[0] / .12, p[2] / .12);
  const part = { material, positions: flatP, normals: normals.flat(), uvs, indices, box: { min: box.min, max: box.max } };
  allParts().push(part);
  return part;
}

function addRefinedComponent(refined, materials, materialMap, surfaces) {
  const surface = { positions: refined.positions, normals: refined.normals, indices: refined.indices, box: refined.box };
  surfaces.push(surface);
  const groups = new Map();
  for (const face of refined.faces) {
    if (!groups.has(face.colorKey)) groups.set(face.colorKey, { color: face.color, faces: [] });
    groups.get(face.colorKey).faces.push(face.ids);
  }
  for (const [colorKey, group] of groups) {
    if (!materialMap.has(colorKey)) {
      materialMap.set(colorKey, materials.length);
      materials.push({ name: `Original source swatch ${colorKey}`, color: [...group.color, 1] });
    }
    const used = [...new Set(group.faces.flat())], remap = new Map(used.map((id, i) => [id, i]));
    const positions = used.map((id) => refined.positions[id]), normals = used.map((id) => refined.normals.slice(id * 3, id * 3 + 3));
    const indices = group.faces.flatMap((face) => face.map((id) => remap.get(id)));
    const part = record(materialMap.get(colorKey), positions, normals, indices);
    part.sourceComponent = surfaces.length - 1;
  }
  return surface;
}

function raySurface(surface, origin, direction, lift = 0) {
  const ray = unit(direction), P = surface.positions;
  let nearest = Infinity, found = null;
  for (let i = 0; i < surface.indices.length; i += 3) {
    const ids = surface.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P[id]);
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), determinant = dot(e1, h);
    if (Math.abs(determinant) < 1e-10) continue;
    const inv = 1 / determinant, s = sub(origin, a), u = inv * dot(s, h), q = cross(s, e1), v = inv * dot(ray, q), t = inv * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= nearest) continue;
    nearest = t;
    let normal = unit(ids.reduce((acc, id, j) => add(acc, mul(surface.normals.slice(id * 3, id * 3 + 3), [1 - u - v, u, v][j])), [0, 0, 0]));
    const hit = add(origin, mul(ray, t));
    if (dot(normal, sub(origin, hit)) < 0) normal = mul(normal, -1);
    found = { point: add(hit, mul(normal, lift)), normal };
  }
  return found;
}

function makeRaisedStroke(material, samples, radius, sides = 7) {
  if (samples.length < 3) return null;
  const positions = [], normals = [], indices = [];
  for (let j = 0; j < samples.length; j++) {
    const sample = samples[j], tangent = unit(sub(samples[Math.min(j + 1, samples.length - 1)].point, samples[Math.max(j - 1, 0)].point));
    let normal = sample.normal;
    if (Math.abs(dot(tangent, normal)) > .94) normal = unit(cross(tangent, [0, 0, 1]));
    const lateral = unit(cross(tangent, normal)), t = j / (samples.length - 1);
    const taper = .18 + .82 * Math.sin(Math.PI * t) ** .35;
    for (let i = 0; i < sides; i++) {
      const a = Math.PI * 2 * i / sides, height = Math.cos(a), across = Math.sin(a);
      const n = unit(add(mul(normal, height), mul(lateral, across)));
      const p = add(add(sample.point, mul(normal, radius * .56)), mul(add(mul(normal, height * radius * .44), mul(lateral, across * radius)), taper));
      positions.push(p); normals.push(n);
    }
  }
  for (let j = 0; j < samples.length - 1; j++) for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides, a = j * sides + i, b = j * sides + next, c = (j + 1) * sides + next, d = (j + 1) * sides + i;
    indices.push(a, b, c, a, c, d);
  }
  return record(material, positions, normals, indices);
}

function addSurfaceEllipsoid(material, hit, radii, longitude = 10, latitude = 6) {
  const n = hit.normal, tangent = unit(cross(Math.abs(n[1]) < .92 ? [0, 1, 0] : [1, 0, 0], n)), bitangent = unit(cross(n, tangent));
  const center = add(hit.point, mul(n, radii[2] * .34)), positions = [], normals = [], indices = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = Math.PI * 2 * i / longitude, x = cp * Math.cos(theta) * radii[0], y = sp * radii[1], z = cp * Math.sin(theta) * radii[2];
      const point = add(center, add(add(mul(tangent, x), mul(bitangent, y)), mul(n, z)));
      if (!point.every(Number.isFinite)) throw new Error(`Invalid surface detail: ${JSON.stringify({ hit, radii, n, tangent, bitangent, x, y, z })}`);
      positions.push(point);
      normals.push(unit(add(add(mul(tangent, x / (radii[0] * radii[0])), mul(bitangent, y / (radii[1] * radii[1]))), mul(n, z / (radii[2] * radii[2])))));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return record(material, positions, normals, indices);
}

function samplesAlong(surface, points, direction, lift) {
  const samples = [];
  for (const point of points) {
    const hit = raySurface(surface, point, direction, lift);
    if (hit) samples.push(hit);
  }
  return samples;
}

function addFinRidges(row, fins, bodyMaterial, isWhale) {
  for (const fin of fins) {
    const b = fin.box, side = Math.sign(b.center[0]) || 1, tracks = isWhale ? [-.22, 0, .22] : [-.16, .16];
    for (const track of tracks) {
      const points = [];
      for (let j = 0; j < 13; j++) {
        const t = j / 12, x = b.center[0] + side * b.size[0] * (t * .66 - .32);
        const z = b.center[2] + track * (1 - .42 * t) + side * .07 * (t - .5);
        points.push([x, b.max[1] + row.h * .18, z]);
      }
      const path = samplesAlong(fin, points, [0, -1, 0], .0015);
      if (path.length >= 7) makeRaisedStroke(bodyMaterial, path, isWhale ? .012 : .0035, 7);
    }
  }
}

function whaleTubercles(row, head, bodyMaterial) {
  const b = head.box, s = row.w / 7.2438;
  for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
    const z = b.center[2] + b.size[2] * (.16 + j * .16), y = b.center[1] + b.size[1] * (.11 + (j % 2) * .09);
    const hit = raySurface(head, [side * (b.max[0] + .35), y, z], [-side, 0, 0], .0008);
    if (hit) addSurfaceEllipsoid(bodyMaterial, hit, [.078 * s, .054 * s, .043 * s], 9, 6);
  }
}

function makeMouthSeam(row, head, darkMaterial) {
  const b = head.box, points = [], half = b.size[0] * .29, zStart = b.max[2] + b.size[2] * .55;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, x = (t * 2 - 1) * half, curve = (t * 2 - 1) ** 2;
    const y = b.center[1] - b.size[1] * .20 + b.size[1] * .055 * curve;
    points.push([x, y, zStart]);
  }
  const path = samplesAlong(head, points, [0, 0, -1], .0014);
  if (path.length >= 9) makeRaisedStroke(darkMaterial, path, row.w * (row.short.includes('beluga') ? .0055 : .0016), 7);
}

function sourcePoint(point, source, scale) {
  return [point[0], point[1], point[2]].map((v, k) => (v - (k === 0 || k === 2 ? source.sourceBox.center[k] : source.sourceBox.min[k])) * scale.factor[k]);
}

function blowholeRim(source, scale, body, bodyMaterial) {
  const holes = source.components.filter((c) => c.primitiveIndex === 1 && c.originalBox.size[1] < .08 && c.originalBox.center[1] > source.sourceBox.size[1] * .55 && c.originalBox.size[2] < source.sourceBox.size[2] * .06);
  const sourceHoleBounds = holes.length ? holes.map((part) => part.originalBox) : [];
  const centers = sourceHoleBounds.length
    ? sourceHoleBounds.map((b) => b.center)
    : source.anchors.blowhole ? [source.anchors.blowhole] : [];
  const r = source.sourceBox.size[0] > 3 ? .12 : .042;
  for (const center of centers) {
    const c = sourcePoint(center, source, scale), path = [];
    for (let i = 0; i <= 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const hit = raySurface(body, [c[0] + Math.cos(a) * r * scale.factor[0], body.box.max[1] + .5, c[2] + Math.sin(a) * r * scale.factor[2]], [0, -1, 0], .0008);
      if (hit) path.push(hit);
    }
    if (path.length > 9) makeRaisedStroke(bodyMaterial, path, r * scale.factor[0] * .055, 6);
  }
  // The original dark insets remain untouched; this raised rim uses the
  // individual's own surrounding body colour.
}

function tailRidges(row, tails, bodyMaterial, isWhale) {
  for (const tail of tails) {
    const b = tail.box, sideCount = isWhale ? 3 : 2;
    for (let j = 0; j < sideCount; j++) {
      const offset = (j - (sideCount - 1) / 2) * b.size[0] * .23, points = [];
      for (let i = 0; i < 11; i++) {
        const t = i / 10, x = b.center[0] + offset + Math.sign(offset || 1) * b.size[0] * .18 * (t - .5);
        const z = b.center[2] + b.size[2] * (t - .5) * .52;
        points.push([x, b.max[1] + row.h * .07, z]);
      }
      const path = samplesAlong(tail, points, [0, -1, 0], .001);
      if (path.length >= 6) makeRaisedStroke(bodyMaterial, path, row.w * (isWhale ? .0026 : .0021), 6);
    }
  }
}

function fitFinalBounds(row) {
  const parts = allParts(), total = bounds(parts.filter((p) => !p.decal).flatMap((p) => p.positions));
  const factors = [row.w / total.size[0], row.h / total.size[1], row.d / total.size[2]];
  for (const part of parts) {
    if (part.decal) continue;
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const center = k === 1 ? total.min[k] : total.center[k];
        part.positions[i + k] = (part.positions[i + k] - center) * factors[k];
        part.normals[i + k] /= factors[k];
      }
      const n = unit(part.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    const box = bounds(part.positions);
    part.box = { min: box.min, max: box.max };
  }
}

function sourcePalette(source) {
  const counts = new Map();
  for (const component of source.components) for (const face of component.faces) {
    const key = face.colorKey;
    if (!counts.has(key)) counts.set(key, { key, color: face.color, count: 0, byPrimitive: [0, 0] });
    const entry = counts.get(key); entry.count++; entry.byPrimitive[component.primitiveIndex]++;
  }
  const palette = [...counts.values()];
  const body = palette.filter((x) => x.byPrimitive[0]).sort((a, b) => b.byPrimitive[0] - a.byPrimitive[0])[0];
  const dark = palette.filter((x) => x.byPrimitive[1]).sort((a, b) => a.color.reduce((s, v) => s + v, 0) - b.color.reduce((s, v) => s + v, 0))[0];
  return { bodyKey: body.key, bodyColor: body.color, darkKey: dark?.key };
}

export default async function make(row) {
  const isWhale = row.short === 'a160-humpback-whale-001-v1';
  const isBeluga = row.short === 'a160-beluga-001-v1';
  if (!isWhale && !isBeluga) throw new Error(`Unsupported prp250 animal: ${row.short}`);
  const source = sourceModel(row.short), palette = sourcePalette(source), scale = {
    source: source.sourceBox,
    factor: [row.w / source.sourceBox.size[0], row.h / source.sourceBox.size[1], row.d / source.sourceBox.size[2]],
  };
  const materials = [], materialMap = new Map(), surfaces = [], made = [];
  for (const component of source.components) {
    const refined = loop(component, scale);
    const surface = addRefinedComponent(refined, materials, materialMap, surfaces);
    surface.primitiveIndex = component.primitiveIndex;
    surface.sourceBox = refined.box;
    surface.sourceFaceCount = component.faces.length;
    made.push(surface);
  }
  const bodyMaterial = materialMap.get(palette.bodyKey);
  const darkMaterial = palette.darkKey === undefined ? bodyMaterial : materialMap.get(palette.darkKey);
  const torso = made.filter((part) => part.primitiveIndex === 0).sort((a, b) => b.positions.length - a.positions.length)[0];
  const fins = made.filter((part) => part.primitiveIndex === 0 && Math.abs(part.box.center[0]) > row.w * (isWhale ? .15 : .20) && part.box.size[0] > row.w * (isWhale ? .28 : .24));
  addFinRidges(row, fins, bodyMaterial, isWhale);
  const tails = made.filter((part) => part.primitiveIndex === 0 && Math.abs(part.box.center[2]) > row.d * .36 && Math.abs(part.box.center[0]) < row.w * .12 && part.box.size[0] > row.w * .16 && part.box.size[1] < row.h * .10);
  tailRidges(row, tails, bodyMaterial, isWhale);

  if (isWhale) {
    const head = made.filter((part) => part.primitiveIndex === 0 && Math.abs(part.box.center[0]) < row.w * .08 && part.box.size[2] > row.d * .16).sort((a, b) => b.box.max[2] - a.box.max[2])[0];
    if (head) {
      whaleTubercles(row, head, bodyMaterial);
      makeMouthSeam(row, head, darkMaterial);
    }
    if (torso) blowholeRim(source, scale, torso, bodyMaterial);
  } else {
    const head = made.filter((part) => part.primitiveIndex === 0 && Math.abs(part.box.center[0]) < row.w * .08 && part.box.size[2] > row.d * .17).sort((a, b) => b.box.max[2] - a.box.max[2])[0];
    if (head) makeMouthSeam(row, head, darkMaterial);
    if (torso) blowholeRim(source, scale, torso, bodyMaterial);
  }

  fitFinalBounds(row);
  const pointCount = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (pointCount > 10000) throw new Error(`${row.short}: POSITION point budget exceeded (${pointCount})`);
  if (materials.length > 6) throw new Error(`${row.short}: texture/material palette unexpectedly expanded (${materials.length})`);
  return { materials, textures: [], bake: { strength: .16, far: .20, rays: 32 } };
}
