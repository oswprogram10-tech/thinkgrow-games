import { allParts, box, decal, transform } from '../../kit.mjs';

export function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), normal = cross.map(n => n / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

export function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

export function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// The source roofs have straight ridges along x, solid slate gable ends,
// a 9 cm eave fascia and a slightly raised ridge cap. No tile texture.
export function gable(M, x, z, w, d, eave, rise, peak, fascia = .09) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2, h = eave + rise;
  face(M.roof, [[l, eave, f], [r, eave, f], [r, h, z], [l, h, z]]);
  face(M.roof, [[r, eave, b], [l, eave, b], [l, h, z], [r, h, z]]);
  face(M.roof, [[l, eave - .11, b], [l, eave - .11, f], [l, eave, f], [l, h, z], [l, eave, b]]);
  face(M.roof, [[r, eave - .11, f], [r, eave - .11, b], [r, eave, b], [r, h, z], [r, eave, f]]);
  for (const s of [-1, 1]) box(M.roof, x, eave - .035, z + s * d / 2, w, .13, fascia);
  box(M.roof, x, (peak + h - .018) / 2, z, w, peak - h + .018, .09);
}

export function foliage(material, x, y, z, rx, ry, rz) {
  const ring = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  for (let i = 0; i < 4; i++) {
    face(material, [ring[i], ring[(i + 1) % 4], [x, y + ry, z]]);
    face(material, [ring[(i + 1) % 4], ring[i], [x, y - ry, z]]);
  }
}

// Remove faces wholly inside a structural block. This also avoids baking shade
// from the original corner wing's invisible, overlapping internal windows.
export function omitBuriedFaces(solids) {
  for (const p of allParts()) {
    if (p.decal) continue;
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const tri = p.indices.slice(i, i + 3);
      const buried = solids.some(s => s !== p && tri.every(v => [0, 1, 2].every(k =>
        p.positions[v * 3 + k] > s.box.min[k] + .001 && p.positions[v * 3 + k] < s.box.max[k] - .001)));
      if (!buried) indices.push(...tri);
    }
    p.indices = indices;
    if (!indices.length) continue;
    const map = new Map(), P = [], N = [], U = [];
    for (let i = 0; i < indices.length; i++) {
      const old = indices[i];
      if (!map.has(old)) {
        map.set(old, P.length / 3);
        P.push(...p.positions.slice(old * 3, old * 3 + 3));
        N.push(...p.normals.slice(old * 3, old * 3 + 3));
        U.push(...p.uvs.slice(old * 2, old * 2 + 2));
      }
      indices[i] = map.get(old);
    }
    p.positions = P; p.normals = N; p.uvs = U;
  }
  const parts = allParts();
  for (let i = parts.length - 1; i >= 0; i--) if (!parts[i].indices.length) parts.splice(i, 1);
}
