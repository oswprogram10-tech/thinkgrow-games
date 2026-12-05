import { allParts, cylinder, decal, transform } from '../../kit.mjs';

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

export function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), n = cross.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

export function foliage(material, x, y, z, rx, ry, rz) {
  const ring = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  for (let i = 0; i < 4; i++) {
    face(material, [ring[i], ring[(i + 1) % 4], [x, y + ry, z]]);
    face(material, [ring[(i + 1) % 4], ring[i], [x, y - ry, z]]);
  }
}

export function tube(material, x, y, z, radius, length, axis = 'y', seg = 8) {
  const p = cylinder(material, x, y, z, radius, length, { axis, seg, res: 10 });
  // The kit's z-axis placement mirrors the cylinder; restore outward winding.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3)
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

// Joined wings remain complete solids. Their invisible internal fittings and
// faces are removed, rather than producing dark, buried window/door assemblies.
export function omitBuriedFaces(solids) {
  for (const p of allParts()) {
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const tri = p.indices.slice(i, i + 3);
      const buried = solids.some(s => s !== p && tri.every(v => [0, 1, 2].every(k =>
        p.positions[v * 3 + k] > s.box.min[k] + .001 && p.positions[v * 3 + k] < s.box.max[k] - .001)));
      if (!buried) indices.push(...tri);
    }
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
    p.positions = P; p.normals = N; p.uvs = U; p.indices = indices;
  }
  const parts = allParts();
  for (let i = parts.length - 1; i >= 0; i--) if (!parts[i].indices.length) parts.splice(i, 1);
}
