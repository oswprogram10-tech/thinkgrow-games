import { allParts, box as kitBox, decal, transform } from '../../kit.mjs';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };

export function box(...args) {
  const part = kitBox(...args);
  part.solidBox = true;
  return part;
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(part);
  return part;
}

export function face(material, vertices, normal, uv = 1) {
  const n = normal || unit(cross(vertices[1].map((v, k) => v - vertices[0][k]), vertices[2].map((v, k) => v - vertices[0][k])));
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) {
    const actual = cross(vertices[i].map((v, k) => v - vertices[0][k]), vertices[i + 1].map((v, k) => v - vertices[0][k]));
    indices.push(...(actual.reduce((s, v, k) => s + v * n[k], 0) > 0 ? [0, i, i + 1] : [0, i + 1, i]));
  }
  return mesh(material, vertices.flat(), vertices.flatMap(() => n), vertices.flatMap(v => [v[axes[0]] / uv, v[axes[1]] / uv]), indices);
}

export function patch(material, nu, nv, at, uv = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, e = 0.0001, p = at(u, v);
    const du = at(Math.min(1, u + e), v).map((x, k) => x - at(Math.max(0, u - e), v)[k]);
    const dv = at(u, Math.min(1, v + e)).map((x, k) => x - at(u, Math.max(0, v - e))[k]);
    let n = unit(cross(du, dv));
    if (n[1] < 0) n = n.map(x => -x);
    positions.push(...p); normals.push(...n); uvs.push(u * uv, v * uv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1;
    const p = positions.slice(a * 3, a * 3 + 3), q = positions.slice(b * 3, b * 3 + 3), r = positions.slice(c * 3, c * 3 + 3);
    const n = cross(q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k]));
    indices.push(...(n[1] >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  return mesh(material, positions, normals, uvs, indices);
}

export function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) {
    transform(part, { rotY, move: [x, y, z] });
    // Rotated solids must not be used as axis-aligned occluders for face removal.
    if (rotY % 90 !== 0) part.solidBox = false;
  }
}

export function atlas(material, x, y, z, w, h, facing, rect) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return part;
}

// A 6.5 cm border with the original 7.5 cm depth. Its back is inside the wall;
// the eight exposed reveals are modelled, rather than a coplanar frame sticker.
export function windowFrame(material, w, h) {
  const outer = [[-(w + .13) / 2, -(h + .13) / 2], [(w + .13) / 2, -(h + .13) / 2],
    [(w + .13) / 2, (h + .13) / 2], [-(w + .13) / 2, (h + .13) / 2]];
  const inner = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const vertices = [...outer, ...inner].map(p => [...p, .0675]);
  const indices = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; indices.push(i, j, j + 4, i, j + 4, i + 4); }
  mesh(material, vertices.flat(), vertices.flatMap(() => [0, 0, 1]), vertices.flatMap(p => [p[0], p[1]]), indices);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    for (const [points, sign] of [[outer, 1], [inner, -1]]) {
      const a = points[i], b = points[j], n = unit([sign * (b[1] - a[1]), sign * (a[0] - b[0]), 0]);
      face(material, [[...a, -.0075], [...b, -.0075], [...b, .0675], [...a, .0675]], n);
    }
  }
}

// A batten exposes three faces; the fourth is against the plaster, and its ends
// terminate in the foundation/eaves. The 2.5 x 3 cm original section is retained.
export function batten(material, x, z) {
  const a = x - .0125, b = x + .0125, back = z + .015, front = z - .015;
  face(material, [[a, .15, front], [b, .15, front], [b, 2.25, front], [a, 2.25, front]], [0, 0, -1]);
  for (const [xx, n] of [[a, -1], [b, 1]]) face(material,
    [[xx, .15, back], [xx, .15, front], [xx, 2.25, front], [xx, 2.25, back]], [n, 0, 0]);
}

// These cross-sections are sampled directly from the original, including the
// unusual left-right ridges on the long side wings. Nothing is replaced by a hip.
export const ROOFS = [
  { x: 0, z: -2.4125, w: 7.4, d: 1.8, e: 2.43, base: 2.15, profile: [0, .05845, .19473, .33638, .47] },
  { x: -2.8, z: .5875, w: 1.8, d: 5, e: 2.43, base: 2.15, profile: [0, .00897, .10858, .21722, .32] },
  { x: 2.8, z: .5875, w: 1.8, d: 5, e: 2.43, base: 2.15, profile: [0, .00897, .10858, .21722, .32] },
  { x: -2.02, z: 2.1875, w: 3.36, d: 1.8, e: 2.43, base: 2.15, profile: [0, .00897, .10858, .21722, .32] },
  { x: 2.02, z: 2.1875, w: 3.36, d: 1.8, e: 2.43, base: 2.15, profile: [0, .00897, .10858, .21722, .32] },
  { x: 0, z: 2.1875, w: 1.45, d: 1.7, e: 2.46, base: 2.18, profile: [0, .00897, .10858, .21722, .32] },
  { x: 0, z: 2.6875, w: 1.55, d: 1.25, e: 2.90, base: 2.62, profile: [0, .07494, .22345, .37610, .52] },
];

export function roofY(f, x, z) {
  const v = Math.max(0, Math.min(1, (z - f.z) / f.d + .5));
  const t = Math.min(v, 1 - v) * 8, i = Math.min(3, Math.floor(t));
  const along = Math.max(-1, Math.min(1, (x - f.x) * 2 / f.w));
  return f.e + f.profile[i] + (f.profile[i + 1] - f.profile[i]) * (t - i) + .12 * Math.abs(along) ** 7;
}

function ridge(material, f, height) {
  const positions = [], normals = [], uvs = [], indices = [], radius = (height - 3.565) / Math.sin(Math.PI / 3);
  for (let i = 0; i <= 8; i++) for (let s = 0; s <= 6; s++) {
    const x = f.x + (i / 8 - .5) * f.w, a = s / 6 * 2 * Math.PI, y = roofY(f, x, f.z) + .025;
    positions.push(x, y + Math.sin(a) * radius, f.z + Math.cos(a) * radius);
    normals.push(0, Math.sin(a), Math.cos(a)); uvs.push(i / 8, s / 6);
  }
  for (let i = 0; i < 8; i++) for (let s = 0; s < 6; s++) {
    const a = i * 7 + s, b = a + 7, c = b + 1, d = a + 1;
    indices.push(a, b, c, a, c, d);
  }
  mesh(material, positions, normals, uvs, indices);
  for (const end of [-1, 1]) {
    const x = f.x + end * f.w / 2, y = roofY(f, x, f.z) + .025;
    face(material, Array.from({ length: 6 }, (_, s) => [x, y + Math.sin(s / 6 * 2 * Math.PI) * radius, f.z + Math.cos(s / 6 * 2 * Math.PI) * radius]), [end, 0, 0]);
  }
}

export function roof(material, ribMaterial, f) {
  patch(material, 8, 8, (u, v) => { const x = f.x + (u - .5) * f.w, z = f.z + (v - .5) * f.d; return [x, roofY(f, x, z), z]; });
  for (const end of [-1, 1]) {
    const x = f.x + end * f.w / 2;
    for (let j = 0; j < 8; j++) {
      const a = f.z + (j / 8 - .5) * f.d, b = a + f.d / 8;
      face(material, [[x, f.base, a], [x, f.base, b], [x, roofY(f, x, b), b], [x, roofY(f, x, a), a]], [end, 0, 0]);
    }
  }
  for (const end of [-1, 1]) {
    const z = f.z + end * f.d / 2;
    // The full-depth eave fascias retain the source's 12 x 9 cm section.
    box(material, f.x, f.e - .05, z, f.w, .12, .09);
    for (let i = 0; i < 8; i++) {
      const a = f.x + (i / 8 - .5) * f.w, b = a + f.w / 8;
      face(material, [[a, f.base, z], [b, f.base, z], [b, roofY(f, b, z), z], [a, roofY(f, a, z), z]], [0, 0, end]);
    }
  }
  // Narrow, geometrically raised tile rolls, as on the source. The large roof
  // faces themselves remain an uninterrupted slate colour, without tile noise.
  for (let x = f.x - f.w / 2 + .10; x < f.x + f.w / 2 - .025; x += .22) {
    patch(ribMaterial, 2, 8, (u, v) => {
      const xx = x + (u - .5) * .036, z = f.z + (v - .5) * f.d;
      return [xx, roofY(f, xx, z) + .001 + .016 * Math.sin(Math.PI * u), z];
    });
  }
  ridge(material, f, 3.6083);
}

export function ellipsoid(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 8;
  for (let j = 1; j < 4; j++) for (let i = 0; i < seg; i++) {
    const a = -Math.PI / 2 + j * Math.PI / 4, b = i / seg * Math.PI * 2;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(i / seg, j / 4);
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    indices.push(0, 1 + j, 1 + i);
    for (let r = 0; r < 2; r++) {
      const a = 1 + r * seg + i, b = 1 + r * seg + j;
      indices.push(a, b, b + seg, a, b + seg, a + seg);
    }
    indices.push(1 + 2 * seg + i, 1 + 2 * seg + j, top);
  }
  return mesh(material, positions, normals, uvs, indices);
}

// Remove only a box face wholly inside another opaque box. Roofs, reveals,
// lattice decals and curved parts are never treated as rectangular solids.
export function omitBuriedFaces() {
  const solids = allParts().filter(p => p.solidBox);
  for (const p of solids) {
    if (p.positions.length !== 72) continue;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let f = 0; f < 6; f++) {
      const start = f * 4, n = p.normals.slice(start * 3, start * 3 + 3);
      const vertices = Array.from({ length: 4 }, (_, i) => p.positions.slice((start + i) * 3, (start + i) * 3 + 3));
      const center = [0, 1, 2].map(k => vertices.reduce((s, v) => s + v[k] / 4, 0));
      const hidden = solids.some(q => q !== p && vertices.every(v => v.every((x, k) => {
        const sample = x * .9999 + center[k] * .0001 + n[k] * .0003;
        return sample >= q.box.min[k] && sample <= q.box.max[k];
      })));
      if (hidden) continue;
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(...vertices[i]); normals.push(...n); uvs.push(...p.uvs.slice((start + i) * 2, (start + i) * 2 + 2));
      }
      indices.push(...p.indices.slice(f * 6, f * 6 + 6).map(i => i - start + base));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  }
}
