import { allParts } from '../../kit.mjs';
import { originalParts, softenPart, bounds } from './_bundle-prp236-source.mjs';

const SOURCE = {
  deerCoat: [0.545724452, 0.407240212, 0.262250662, 1],
  foxCoat: [0.571124852, 0.356400132, 0.194617838, 1],
  ivory: [0.806952238, 0.760524511, 0.651405632, 1],
  detail: [0.0930589661, 0.124771819, 0.147027269, 1],
  eye: [0.0612460524, 0.0865004584, 0.104616486, 1],
  rose: [0.672443151, 0.439657182, 0.407240212, 1],
  glint: [0.921581864, 0.838799, 0.715693474, 1],
};

function pushMesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, cx, cy, cz, rx, ry, rz, sides = 12, rings = 8) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= rings; i++) {
    const theta = Math.PI * i / rings, sy = Math.cos(theta), sr = i === 0 || i === rings ? 0 : Math.sin(theta);
    for (let j = 0; j <= sides; j++) {
      const phi = 2 * Math.PI * j / sides, sx = sr * Math.cos(phi), sz = sr * Math.sin(phi);
      P.push(cx + rx * sx, cy + ry * sy, cz + rz * sz);
      const nx = sx / rx, ny = sy / ry, nz = sz / rz, n = Math.hypot(nx, ny, nz) || 1;
      N.push(nx / n, ny / n, nz / n);
      U.push(j / sides, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return pushMesh(material, P, N, U, I);
}

function unit(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return v.map((x) => x / l);
}

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

function tapered(material, from, to, r0, r1, sides = 9, bands = 3) {
  const axis = unit(to.map((v, i) => v - from[i]));
  const ref = Math.abs(axis[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = cross(axis, u), P = [], N = [], U = [], I = [];
  for (let row = 0; row <= bands; row++) {
    const t = row / bands, radius = r0 + (r1 - r0) * t;
    for (let j = 0; j <= sides; j++) {
      const a = 2 * Math.PI * j / sides, radial = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)];
      P.push(...from.map((x, k) => x + (to[k] - x) * t + radial[k] * radius));
      const slope = (r0 - r1) / Math.max(1e-6, Math.hypot(...to.map((x, k) => x - from[k])));
      const normal = unit(radial.map((x, k) => x + axis[k] * slope));
      N.push(...normal); U.push(j / sides, t);
    }
  }
  for (let row = 0; row < bands; row++) for (let j = 0; j < sides; j++) {
    const a = row * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  const startCenter = P.length / 3;
  P.push(...from); N.push(...axis.map((x) => -x)); U.push(0.5, 0.5);
  const endCenter = P.length / 3;
  P.push(...to); N.push(...axis); U.push(0.5, 0.5);
  for (let j = 0; j < sides; j++) {
    I.push(startCenter, j + 1, j);
    const last = bands * (sides + 1) + j;
    I.push(endCenter, last, last + 1);
  }
  return pushMesh(material, P, N, U, I);
}

function eyePair({ white, pupil, glint, x, y, z, scale = 1 }) {
  for (const side of [-1, 1]) {
    ellipsoid(white, side * x, y, z, 0.021 * scale, 0.026 * scale, 0.013 * scale, 10, 6);
    ellipsoid(pupil, side * x, y, z + 0.010 * scale, 0.013 * scale, 0.017 * scale, 0.009 * scale, 10, 6);
    ellipsoid(glint, side * (x - 0.003 * scale), y + 0.006 * scale, z + 0.017 * scale, 0.004 * scale, 0.005 * scale, 0.003 * scale, 8, 4);
  }
}

function sourcePart(source, id, material, subdivisions = 0, relaxation = 0.12) {
  const original = source.parts[id];
  if (!original) throw new Error(`Missing original animal part ${id}`);
  const mesh = softenPart(original, subdivisions, relaxation);
  const part = pushMesh(material, mesh.positions, mesh.normals, mesh.uvs, mesh.indices);
  part.sourcePart = id;
  return part;
}

function originalColour(source, id) { return [...source.parts[id].palette[0].color, 1]; }

// Project small sculpted fur details onto the actual surface, so details touch
// their host part and never replace its source silhouette with an approximation.
function onSurface(part, axis, side, uv, lift = 0) {
  const plane = [0, 1, 2].filter((k) => k !== axis), P = part.positions, I = part.indices;
  let hit = null;
  for (let i = 0; i < I.length; i += 3) {
    const ids = I.slice(i, i + 3), tri = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const a = tri[0], b = tri[1], c = tri[2], [u, v] = plane;
    const det = (b[v] - c[v]) * (a[u] - c[u]) + (c[u] - b[u]) * (a[v] - c[v]);
    if (Math.abs(det) < 1e-14) continue;
    const w0 = ((b[v] - c[v]) * (uv[0] - c[u]) + (c[u] - b[u]) * (uv[1] - c[v])) / det;
    const w1 = ((c[v] - a[v]) * (uv[0] - c[u]) + (a[u] - c[u]) * (uv[1] - c[v])) / det, w2 = 1 - w0 - w1;
    if (Math.min(w0, w1, w2) < -1e-7) continue;
    const weights = [w0, w1, w2], point = [0, 1, 2].map((k) => tri.reduce((sum, p, j) => sum + p[k] * weights[j], 0));
    const normal = unit([0, 1, 2].map((k) => ids.reduce((sum, id, j) => sum + part.normals[id * 3 + k] * weights[j], 0)));
    if (!hit || point[axis] * side > hit.point[axis] * side) hit = { point, normal };
  }
  return hit && hit.point.map((v, k) => v + hit.normal[k] * lift);
}

function furStroke(material, part, axis, side, path, radius) {
  const points = path.map((uv) => onSurface(part, axis, side, uv, radius * 0.35));
  if (points.some((p) => !p)) throw new Error('Fur detail misses its source surface');
  for (let i = 1; i < points.length; i++) {
    const detail = tapered(material, points[i - 1], points[i], radius * (i === 1 ? 0.7 : 1), radius * (i === points.length - 1 ? 0.05 : 1), 6, 1);
    detail.surfaceDetail = true;
  }
}

function catalogFit(row) {
  const parts = allParts(), box = bounds(parts.filter((p) => !p.surfaceDetail).flatMap((p) => p.positions));
  const target = [row.w, row.h, row.d], origin = [-row.w / 2, 0, -row.d / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      const position = part.surfaceDetail ? Math.max(box.min[k], Math.min(box.max[k], part.positions[i + k])) : part.positions[i + k];
      part.positions[i + k] = origin[k] + (position - box.min[k]) * target[k] / box.size[k];
      part.normals[i + k] *= box.size[k] / target[k];
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
    }
    const b = bounds(part.positions); part.box = { min: b.min, max: b.max };
  }
}

function deer(row) {
  const coat = 0, ivory = 1, hoof = 2, rose = 3, dark = 4, glint = 5;
  const source = originalParts(row.short);
  const materials = [
    { name: 'original deer coat', color: originalColour(source, 0) },
    { name: 'original ivory antlers', color: originalColour(source, 29) },
    { name: 'original dark hoof details', color: originalColour(source, 3) },
    { name: 'original rose inner ears', color: originalColour(source, 25) },
    { name: 'original dark eyes', color: originalColour(source, 37) },
    { name: 'original warm eye glints', color: originalColour(source, 38) },
  ];

  // Source-measured level body, moderate neck and broad, boxy head/snout.
  const body = sourcePart(source, 0, coat, 1, 0.15);
  sourcePart(source, 17, coat, 1, 0.15);
  const head = sourcePart(source, 18, coat, 1, 0.1);
  const muzzle = sourcePart(source, 19, coat, 1, 0.1);
  for (const id of [20, 21, 22, 23]) sourcePart(source, id, hoof, 1, 0.1);
  for (const id of [24, 26]) sourcePart(source, id, coat, 1, 0.1);
  const earInserts = [25, 27].map((id) => sourcePart(source, id, rose, 2, 0.18));
  for (const id of [37, 39]) sourcePart(source, id, dark, 0, 0.08);
  for (const id of [38, 40]) sourcePart(source, id, glint, 0, 0.08);

  // Forked, tapering antlers: ivory remains confined to the antlers as on the source animal.
  for (const side of [-1, 1]) {
    tapered(ivory, [side * 0.075, 1.625, 0.595], [side * 0.135, 2.09, 0.62], 0.037, 0.024, 8, 4);
    tapered(ivory, [side * 0.135, 2.09, 0.62], [side * 0.195, row.h, 0.64], 0.024, 0, 8, 3);
    tapered(ivory, [side * 0.103, 1.82, 0.61], [side * 0.178, 1.94, 0.61], 0.027, 0.014, 8, 2);
    tapered(ivory, [side * 0.178, 1.94, 0.61], [side * row.w / 2, 2.04, 0.61], 0.014, 0, 8, 2);
    tapered(ivory, [side * 0.125, 2.00, 0.62], [side * 0.085, 2.15, 0.62], 0.02, 0, 8, 2);
  }

  // Four fine legs meet the body and end in split, dark hooves above the floor.
  for (const xSide of [-1, 1]) for (const front of [false, true]) {
    const x = xSide * 0.145, z = front ? 0.255 : -0.43;
    const kneeY = front ? 0.36 : 0.34, kneeZ = z + (front ? -0.015 : 0.02);
    if (!front) ellipsoid(coat, xSide * 0.085, 0.75, -0.36, 0.105, 0.19, 0.18, 12, 8);
    tapered(coat, [x, front ? 0.74 : 0.62, z], [xSide * 0.15, kneeY, kneeZ], 0.031, 0.023, 8, 3);
    tapered(coat, [xSide * 0.15, kneeY, kneeZ], [xSide * 0.155, 0.075, z + (front ? -0.02 : 0.035)], 0.024, 0.015, 8, 4);
    ellipsoid(hoof, xSide * 0.155, 0.034, z + (front ? -0.02 : 0.035), 0.043, 0.034, 0.063, 10, 6);
    // A narrow central cleft gives each hoof a readable cloven profile.
    ellipsoid(coat, xSide * 0.155, 0.033, z + (front ? -0.02 : 0.035) + 0.046, 0.003, 0.021, 0.015, 8, 4);
  }

  // Restore the original downturned tail instead of an upward-pointing spike.
  sourcePart(source, 28, coat, 1, 0.1);

  // Fine coat relief, eyelid folds, muzzle creases and ear cartilage stay on
  // their original-colour surfaces; they add animal detail without accessories.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 0.96 - i * 0.045, z = 0.21 - i * 0.075;
      furStroke(coat, body, 0, side, [[y, z], [y - 0.012, z - 0.018], [y - 0.018, z - 0.04]], 0.0018);
    }
    furStroke(coat, head, 2, 1, [[side * 0.092, 1.474], [side * 0.108, 1.480], [side * 0.124, 1.471]], 0.0023);
    furStroke(coat, head, 2, 1, [[side * 0.094, 1.383], [side * 0.11, 1.373], [side * 0.118, 1.358]], 0.0017);
    furStroke(hoof, muzzle, 2, 1, [[side * 0.035, 1.283], [side * 0.047, 1.280], [side * 0.061, 1.282]], 0.0014);
  }
  for (const inset of earInserts) {
    const x = (inset.box.min[0] + inset.box.max[0]) / 2;
    furStroke(rose, inset, 2, 1, [[x, 1.571], [x, 1.594], [x, 1.622]], 0.0013);
  }
  catalogFit(row);
  return { materials, textures: [], bake: { strength: 0.06, far: Math.max(0.16, row.h * 0.08) } };
}

function fox(row) {
  const coat = 0, ivory = 1, dark = 2, rose = 3, eye = 4, glint = 5;
  const materials = [
    { name: 'original fox russet coat', color: SOURCE.foxCoat },
    { name: 'original ivory tail tip and eye accents', color: SOURCE.ivory },
    { name: 'original dark muzzle details', color: SOURCE.detail },
    { name: 'original rose inner ears and mouth', color: SOURCE.rose },
    { name: 'original dark eyes', color: SOURCE.eye },
    { name: 'original warm eye glints', color: SOURCE.glint },
  ];

  ellipsoid(coat, 0, 0.275, 0.12, row.w / 2, 0.18, 0.34, 16, 10);
  ellipsoid(coat, 0, 0.31, 0.355, 0.105, 0.145, 0.16, 12, 8);
  tapered(coat, [0, 0.335, 0.39], [0, 0.435, 0.51], 0.084, 0.075, 11, 3);
  ellipsoid(coat, 0, 0.452, 0.535, 0.094, 0.096, 0.108, 12, 8);
  ellipsoid(coat, 0, 0.425, 0.647, 0.053, 0.039, 0.049, 12, 6);
  ellipsoid(dark, 0, 0.427, row.d / 2 - 0.005, 0.013, 0.011, 0.005, 12, 6);
  ellipsoid(rose, 0, 0.398, 0.687, 0.018, 0.007, 0.012, 9, 5);
  eyePair({ white: ivory, pupil: eye, glint, x: 0.066, y: 0.466, z: 0.603, scale: 0.74 });

  // Pointed ears and visibly inset pink inner fur.
  for (const side of [-1, 1]) {
    tapered(coat, [side * 0.052, 0.493, 0.50], [side * 0.071, row.h, 0.49], 0.036, 0, 9, 3);
    ellipsoid(rose, side * 0.062, 0.531, 0.522, 0.014, 0.036, 0.006, 9, 5);
    ellipsoid(coat, side * 0.065, 0.412, 0.575, 0.026, 0.04, 0.045, 10, 6);
  }

  // The long rear brush remains russet with the source's pale terminal tip.
  tapered(coat, [0, 0.29, -0.13], [0, 0.30, -0.36], 0.098, 0.096, 10, 4);
  tapered(coat, [0, 0.30, -0.36], [0, 0.335, -0.545], 0.096, 0.069, 10, 4);
  tapered(coat, [0, 0.335, -0.545], [0, 0.355, -row.d / 2 + 0.074], 0.069, 0.052, 10, 4);
  ellipsoid(ivory, 0, 0.365, -row.d / 2 + 0.041, 0.048, 0.052, 0.041, 12, 8);

  // Short legs and softly rounded paws stay clearly below the belly.
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const x = side * 0.079, z = front ? 0.345 : -0.055, pawZ = z + (front ? 0.018 : -0.008);
    tapered(coat, [x, 0.22, z], [x * 1.04, 0.055, pawZ], 0.025, 0.017, 8, 3);
    ellipsoid(coat, x * 1.04, 0.032, pawZ, 0.038, 0.032, 0.057, 9, 5);
  }
  return { materials, textures: [], bake: { strength: 0.06, far: Math.max(0.12, row.h * 0.18) } };
}

function rabbit(row) {
  const ivory = 0, dark = 1, rose = 2, glint = 3, nose = 4;
  const source = originalParts(row.short);
  const materials = [
    { name: 'original ivory rabbit coat', color: originalColour(source, 0) },
    { name: 'original dark eyes', color: originalColour(source, 26) },
    { name: 'original rose inner ears', color: originalColour(source, 22) },
    { name: 'original warm eye glints', color: originalColour(source, 27) },
    { name: 'original charcoal nose and mouth', color: originalColour(source, 18) },
  ];

  // Each haunch, tucked limb, paw, head, upright ear and round puff keeps its
  // original centre and size. The thin triangular ears remain tall and splayed.
  const meshes = new Map();
  for (const original of source.parts) {
    const id = original.id;
    const material = [18, 19, 20].includes(id) ? nose : [22, 24].includes(id) ? rose : [26, 28].includes(id) ? dark : [27, 29].includes(id) ? glint : ivory;
    const ears = [21, 22, 23, 24].includes(id);
    const subdivision = ears ? 2 : [0, 4, 11, 15, 16, 17, 25].includes(id) ? 1 : 0;
    // Keep the ear's thin front plane coplanar with its inset: rounding that
    // plane buries the pink triangle and produces a jagged border at its tip.
    meshes.set(id, sourcePart(source, id, material, subdivision, ears ? 0 : 0.15));
  }
  for (const side of [-1, 1]) {
    // Cheek follicles and a split lip, using the source's own muzzle colour.
    for (const [x, y] of [[0.032, 0.291], [0.045, 0.284], [0.030, 0.279]]) {
      const p = onSurface(meshes.get(17), 2, 1, [side * x, y], 0.00015);
      if (!p) throw new Error('Rabbit whisker follicle misses its cheek');
      ellipsoid(nose, ...p, 0.00085, 0.00065, 0.0005, 6, 4).surfaceDetail = true;
    }
    furStroke(ivory, meshes.get(16), 2, 1, [[side * 0.012, 0.335], [side * 0.018, 0.329], [side * 0.022, 0.322]], 0.00075);
    const haunch = meshes.get(side < 0 ? 4 : 11);
    furStroke(ivory, haunch, 0, side, [[0.155, -0.16], [0.147, -0.17], [0.135, -0.172]], 0.0008);
    furStroke(ivory, meshes.get(25), 2, -1, [[side * 0.012, 0.222], [side * 0.019, 0.212], [side * 0.021, 0.201]], 0.00085);
  }
  furStroke(nose, meshes.get(17), 2, 1, [[0, 0.284], [0, 0.276], [-0.007, 0.272]], 0.0007);
  furStroke(nose, meshes.get(17), 2, 1, [[0, 0.276], [0.007, 0.272]], 0.0007);
  // Shallow toe seams are coat-coloured relief rather than black claws.
  for (const id of [3, 7, 10, 14]) {
    const paw = meshes.get(id), b = bounds(paw.positions);
    for (const offset of [-0.009, 0.009]) furStroke(ivory, paw, 1, 1, [[b.center[0] + offset, b.max[2] - 0.029], [b.center[0] + offset, b.max[2] - 0.012]], 0.0006);
  }
  catalogFit(row);
  return { materials, textures: [], bake: { strength: 0.06, far: Math.max(0.12, row.h * 0.18) } };
}

export default async function make(row) {
  if (row.short === 'animals-forestanimal-003') return deer(row);
  if (row.short === 'animals-forestanimal-002') return fox(row);
  if (row.short === 'animals-forestanimal-001') return rabbit(row);
  throw new Error(`unknown prp236 animal: ${row.short}`);
}
