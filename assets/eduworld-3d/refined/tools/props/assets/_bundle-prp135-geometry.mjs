import { allParts, decal } from '../../kit.mjs';

const bounds = (P) => ({
  min: [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k))),
});
const unit = ([x, z]) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

export function footprint(W, D, kind) {
  // Directly measured from all six source meshes. Their notches open toward +z.
  const polygon = kind === 'L'
    ? [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [W * 0.10, D / 2], [W * 0.10, -D * 0.05], [-W / 2, -D * 0.05]]
    : [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [W * 0.25, D / 2], [W * 0.25, -D * 0.10], [-W * 0.25, -D * 0.10], [-W * 0.25, D / 2], [-W / 2, D / 2]];
  const out = [];
  polygon.forEach((p, i) => {
    const prev = polygon[(i + polygon.length - 1) % polygon.length], next = polygon[(i + 1) % polygon.length];
    const u = unit([p[0] - prev[0], p[1] - prev[1]]), v = unit([next[0] - p[0], next[1] - p[1]]);
    const turn = u[0] * v[1] - u[1] * v[0], r = turn > 0 ? 0.024 : 0.035;
    const a = [p[0] - u[0] * r, p[1] - u[1] * r];
    const center = [a[0] + v[0] * r, a[1] + v[1] * r];
    const start = Math.atan2(a[1] - center[1], a[0] - center[0]);
    for (let j = 0; j <= 3; j++) {
      const angle = start + Math.sign(turn) * Math.PI / 2 * j / 3;
      out.push([center[0] + Math.cos(angle) * r, center[1] + Math.sin(angle) * r]);
    }
  });
  return out;
}

function triangles(poly) {
  const left = poly.map((_, i) => i), result = [];
  while (left.length > 3) {
    let found = false;
    for (let i = 0; i < left.length; i++) {
      const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
      if (cross(poly[a], poly[b], poly[c]) <= 1e-10) continue;
      if (left.some((j) => j !== a && j !== b && j !== c && cross(poly[a], poly[b], poly[j]) >= -1e-10 && cross(poly[b], poly[c], poly[j]) >= -1e-10 && cross(poly[c], poly[a], poly[j]) >= -1e-10)) continue;
      result.push([a, b, c]); left.splice(i, 1); found = true; break;
    }
    if (!found) throw Error('prp135: could not triangulate the rounded desktop');
  }
  result.push(left);
  return result;
}

function outward(poly, i) {
  const p = poly[i], a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
  const u = unit([p[0] - a[0], p[1] - a[1]]), v = unit([b[0] - p[0], b[1] - p[1]]);
  return unit([u[1] + v[1], -u[0] - v[0]]);
}

export function desktop(material, edgeMaterial, poly, top, thickness = 0.06) {
  const P = [], N = [], U = [], I = [], n = poly.length, bevel = 0.005;
  const dirs = poly.map((_, i) => outward(poly, i));
  const rings = [
    { y: top - thickness, inset: bevel, ny: -0.7071, radial: 0.7071 },
    { y: top - thickness + bevel, inset: 0, ny: 0, radial: 1 },
    { y: top - bevel, inset: 0, ny: 0, radial: 1 },
    { y: top, inset: bevel, ny: 0.7071, radial: 0.7071 },
  ];
  for (const ring of rings) poly.forEach((p, i) => {
    const [nx, nz] = dirs[i], x = p[0] - nx * ring.inset, z = p[1] - nz * ring.inset;
    P.push(x, ring.y, z); N.push(nx * ring.radial, ring.ny, nz * ring.radial); U.push(x / 0.7, z / 0.7);
  });
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = r * n + i, b = r * n + j, c = (r + 1) * n + j, d = (r + 1) * n + i;
    I.push(a, c, b, a, d, c);
  }

  const inset = poly.map((p, i) => [p[0] - dirs[i][0] * bevel, p[1] - dirs[i][1] * bevel]);
  const faces = triangles(inset), vertices = new Map();
  function point(p, y, ny) {
    const key = `${p[0].toFixed(7)},${y},${p[1].toFixed(7)}`;
    if (vertices.has(key)) return vertices.get(key);
    const index = P.length / 3; P.push(p[0], y, p[1]); N.push(0, ny, 0); U.push(p[0] / 0.7, p[1] / 0.7); vertices.set(key, index); return index;
  }
  function subdivide(a, b, c, level) {
    if (!level) { I.push(point(a, top, 1), point(c, top, 1), point(b, top, 1)); return; }
    const ab = a.map((v, k) => (v + b[k]) / 2), bc = b.map((v, k) => (v + c[k]) / 2), ca = c.map((v, k) => (v + a[k]) / 2);
    subdivide(a, ab, ca, level - 1); subdivide(ab, b, bc, level - 1); subdivide(ca, bc, c, level - 1); subdivide(ab, bc, ca, level - 1);
  }
  for (const [a, b, c] of faces) {
    subdivide(inset[a], inset[b], inset[c], 2);
    I.push(point(inset[a], top - thickness, -1), point(inset[b], top - thickness, -1), point(inset[c], top - thickness, -1));
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });

  // A narrow matching ABS edge-band seam, following the whole concave outline.
  const eP = [], eN = [], eU = [], eI = [];
  for (const y of [top - 0.045, top - 0.0425]) poly.forEach((p, i) => {
    eP.push(p[0] + dirs[i][0] * 0.00008, y, p[1] + dirs[i][1] * 0.00008);
    eN.push(dirs[i][0], 0, dirs[i][1]); eU.push(p[0], y);
  });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; eI.push(i, n + j, j, i, n + i, n + j); }
  // Keep the seam inside the catalog envelope at the straight edges.
  for (let i = 0; i < eP.length; i += 3) {
    eP[i] = Math.max(-Math.max(...poly.map((p) => p[0])), Math.min(Math.max(...poly.map((p) => p[0])), eP[i]));
    eP[i + 2] = Math.max(-Math.max(...poly.map((p) => p[1])), Math.min(Math.max(...poly.map((p) => p[1])), eP[i + 2]));
  }
  allParts().push({ material: edgeMaterial, positions: eP, normals: eN, uvs: eU, indices: eI, box: bounds(eP), decal: true });
}

function atlasUV(part, tile) {
  const x = tile % 4, y = Math.floor(tile / 4), pad = 1 / 512;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = x / 4 + pad + part.uvs[i] * (0.25 - 2 * pad);
    part.uvs[i + 1] = y / 4 + pad + part.uvs[i + 1] * (0.25 - 2 * pad);
  }
  return part;
}

export function printed(material, tile, x, y, z, w, h, facing = 'up') {
  return atlasUV(decal(material, x, y, z, w, h, facing), tile);
}

export function disc(material, tile, x, y, z, radius, facing = 'up', segments = 12) {
  const frames = {
    up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  };
  const [r, u, normal] = frames[facing], P = [x, y, z], N = [...normal], U = [0.5, 0.5], I = [];
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    P.push(...[x, y, z].map((v, k) => v + (r[k] * c + u[k] * s) * radius)); N.push(...normal); U.push(0.5 + c * 0.5, 0.5 - s * 0.5);
    if (i) I.push(0, i, i + 1);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P), decal: true };
  if (tile !== null) atlasUV(part, tile);
  allParts().push(part); return part;
}

export function fitEnvelope(W, D, H) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [W, H, D].map((v, k) => v / (hi[k] - lo[k]));
  const center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  // Include the sub-millimetre printed faces when centring the finished model.
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - center[i % 3]) * scale[i % 3];
    for (let i = 0; i < p.normals.length; i += 3) {
      const normal = [0, 1, 2].map((k) => p.normals[i + k] / scale[k]), length = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = normal[k] / length;
    }
    p.box = bounds(p.positions);
  }
}
