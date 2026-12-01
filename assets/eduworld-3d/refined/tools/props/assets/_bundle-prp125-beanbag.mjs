import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';
import { PALETTE as P, fabricTexture, labelTexture } from '../../style.mjs';

// Sampled from each original GLB's COLOR_0. Keep the upholstery on the same body.
const SOURCE = {
  'interior-200-beanbag-001-v1': [121 / 255, 152 / 255, 163 / 255, 1],
  'interior-200-beanbag-003-v1': [171 / 255, 128 / 255, 146 / 255, 1],
  'interior-200-beanbag-002-v1': [136 / 255, 152 / 255, 100 / 255, 1],
};

const profileFor = (row) => {
  // Every source has the same four construction rings: a .29 m floor radius,
  // .46 m belly at y=.22, .38 m lip at y=.43, and .22 m seat at y=.35.
  // Only the rear half of the lip rises, by .16 m. Keep those source landmarks
  // while rounding the transitions instead of revolving a tall, level rim.
  const source = [
    [0, .630435, 0], [.025, .70, 0], [.105, .86, 0],
    [.18, .97, 0], [.22, 1, 0], [.267, .99, .08],
    [.335, .953, .30], [.395, .89, .65], [.425, .845, .91],
    [.43, .826087, 1], [.429, .794, .99], [.415, .75, .88],
    [.385, .66, .62], [.357, .555, .25], [.35, .478261, 0],
    [.346, .30, 0], [.346, .12, 0],
  ];
  const knots = source.map(([y, r, lift]) => ({ y, r, rise: lift * (row.h - .43) }));
  // Monotone Hermite interpolation rounds the cloth without overshooting the
  // source belly radius, low front, high back, or catalog bounding box.
  const slope = (index, key) => {
    if (index === 0) return knots[1][key] - knots[0][key];
    if (index === knots.length - 1) return knots[index][key] - knots[index - 1][key];
    const a = knots[index][key] - knots[index - 1][key];
    const b = knots[index + 1][key] - knots[index][key];
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  const profile = [];
  for (let i = 0; i < knots.length - 1; i++) for (let step = 0; step < 3; step++) {
    const t = step / 3, t2 = t * t, t3 = t2 * t, q = {};
    for (const key of ['y', 'r', 'rise']) q[key] =
      (2 * t3 - 3 * t2 + 1) * knots[i][key] + (t3 - 2 * t2 + t) * slope(i, key) +
      (-2 * t3 + 3 * t2) * knots[i + 1][key] + (t3 - t2) * slope(i + 1, key);
    profile.push(q);
  }
  profile.push(knots[knots.length - 1]);
  return profile;
};

const addMesh = (material, positions, normals, uvs, indices, overlay = false) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...(overlay ? { decal: true } : {}) };
  allParts().push(part);
  return part;
};

const norm = (v) => {
  const length = Math.hypot(...v) || 1;
  return v.map((x) => x / length);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, k) => a.map((v) => v * k);

function rearWeight(angle) {
  const t = Math.max(0, -Math.sin(angle)), e = .12;
  return t < e ? 2 * t * t / e - t * t * t / (e * e) : t;
}

function rearDerivative(angle) {
  const t = -Math.sin(angle), e = .12;
  if (t <= 0) return 0;
  return -Math.cos(angle) * (t < e ? 4 * t / e - 3 * t * t / (e * e) : 1);
}

function profilePosition(profile, row, j, angle) {
  const q = profile[j];
  return [Math.cos(angle) * row.w * q.r / 2,
    q.y + q.rise * rearWeight(angle),
    Math.sin(angle) * row.d * q.r / 2];
}

function profileNormal(profile, row, j, angle) {
  const a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
  const q = profile[j], cs = Math.cos(angle), sn = Math.sin(angle);
  const dy = b.y - a.y + (b.rise - a.rise) * rearWeight(angle), dr = b.r - a.r;
  const along = [cs * row.w * dr / 2, dy, sn * row.d * dr / 2];
  const around = [-sn * row.w * q.r / 2, rearDerivative(angle) * q.rise, cs * row.d * q.r / 2];
  return norm(cross(along, around));
}

function surfacePoint(profile, row, j, angle, lift = 0) {
  const n = profileNormal(profile, row, j, angle);
  const p = profilePosition(profile, row, j, angle);
  return { p: add(p, scale(n, lift)), n };
}

function outerSurfaceAt(profile, row, y, angle) {
  const rim = profile.reduce((best, q, i) => q.y > profile[best].y ? i : best, 0);
  const back = rearWeight(angle);
  for (let i = 0; i < rim; i++) {
    const a = profile[i], b = profile[i + 1];
    const ay = a.y + a.rise * back, by = b.y + b.rise * back;
    if (y >= ay && y <= by) {
      const t = (y - ay) / (by - ay), radius = a.r + (b.r - a.r) * t;
      const na = profileNormal(profile, row, i, angle), nb = profileNormal(profile, row, i + 1, angle);
      return { p: [Math.cos(angle) * row.w * radius / 2, y, Math.sin(angle) * row.d * radius / 2],
        n: norm(na.map((v, k) => v + (nb[k] - v) * t)) };
    }
  }
  return surfacePoint(profile, row, rim, angle);
}

function shell(row, profile) {
  const positions = [], normals = [], uvs = [], indices = [], segments = 48;
  for (let j = 0; j < profile.length; j++) {
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const n = profileNormal(profile, row, j, angle);
      positions.push(...profilePosition(profile, row, j, angle));
      normals.push(...n);
      uvs.push((i / segments) * 4, (j / (profile.length - 1)) * 5);
    }
  }
  const ringCount = profile.length;
  for (let j = 0; j < ringCount - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * segments + i, b = j * segments + (i + 1) % segments;
    const c = (j + 1) * segments + (i + 1) % segments, d = (j + 1) * segments + i;
    indices.push(a, c, b, a, d, c);
  }
  const bottom = positions.length / 3;
  positions.push(0, 0, 0); normals.push(0, -1, 0); uvs.push(.5, .5);
  for (let i = 0; i < segments; i++) indices.push(bottom, (i + 1) % segments, i);
  const end = (ringCount - 1) * segments, center = positions.length / 3;
  positions.push(0, profile[ringCount - 1].y, 0); normals.push(0, 1, 0); uvs.push(.5, .5);
  for (let i = 0; i < segments; i++) indices.push(center, end + (i + 1) % segments, end + i);
  addMesh(0, positions, normals, uvs, indices);
}

function ribbonPaths(material, paths, width, row) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { points, closed = false } of paths) {
    const start = positions.length / 3, count = points.length;
    for (let i = 0; i < count; i++) {
      const prev = points[closed ? (i - 1 + count) % count : Math.max(0, i - 1)].p;
      const next = points[closed ? (i + 1) % count : Math.min(count - 1, i + 1)].p;
      const tangent = norm(next.map((v, k) => v - prev[k]));
      const n = points[i].n, side = norm(cross(tangent, n));
      const center = add(points[i].p, scale(n, .0012));
      const low = add(center, scale(side, -width / 2)), high = add(center, scale(side, width / 2));
      for (const point of [low, high]) {
        point[0] = Math.max(-row.w / 2, Math.min(row.w / 2, point[0]));
        point[1] = Math.max(0, Math.min(row.h, point[1]));
        point[2] = Math.max(-row.d / 2, Math.min(row.d / 2, point[2]));
        positions.push(...point);
      }
      normals.push(...n, ...n);
      uvs.push(i / Math.max(1, count - 1), 0, i / Math.max(1, count - 1), 1);
    }
    const edges = closed ? count : count - 1;
    for (let i = 0; i < edges; i++) {
      const a = start + i * 2, b = a + 1, c = start + ((i + 1) % count) * 2 + 1, d = c - 1;
      indices.push(a, b, c, a, c, d);
    }
  }
  if (positions.length) addMesh(material, positions, normals, uvs, indices, true);
}

function seamDetails(row, profile, variant) {
  const rim = profile.reduce((best, q, i) => q.y > profile[best].y ? i : best, 0);
  const seatEdge = profile.findIndex((q, i) => i > rim && q.r <= .478262);
  const outerPanels = variant === 3 ? 12 : variant === 2 ? 10 : 8;
  const gores = [];
  for (let i = 0; i < outerPanels; i++) {
    const angle = (i / outerPanels) * Math.PI * 2;
    gores.push({ points: profile.slice(3, seatEdge + 1).map((_, k) => surfacePoint(profile, row, k + 3, angle, .0012)) });
  }
  ribbonPaths(1, gores, .0016, row);

  // A single inset seat panel is sewn to the gores, rather than making their
  // seams meet in a decorative star in the middle of the sitting surface.
  const seat = Array.from({ length: 48 }, (_, i) => surfacePoint(profile, row, seatEdge, i * Math.PI / 24, .0013));
  ribbonPaths(1, [{ points: seat, closed: true }], .0018, row);

  const bandY = variant === 3 ? .22 : variant === 2 ? .335 : .105;
  const bandIndex = profile.findIndex((q) => Math.abs(q.y - bandY) < 1e-6);
  const band = [];
  for (let i = 0; i < 48; i++) band.push(surfacePoint(profile, row, bandIndex, (i / 48) * Math.PI * 2, .002));
  ribbonPaths(2, [{ points: band, closed: true }], variant === 3 ? .006 : .0045, row);

  const zipper = [];
  const backAngle = -Math.PI / 2;
  const zipEnd = profile.findIndex((q) => Math.abs(q.y - .18) < 1e-6);
  for (let j = 3; j <= zipEnd; j++) zipper.push(surfacePoint(profile, row, j, backAngle, .002));
  ribbonPaths(3, [{ points: zipper }], .004, row);
  const teeth = [];
  for (let i = 0; i < 17; i++) {
    const at = outerSurfaceAt(profile, row, .034 + i * .008, backAngle);
    const p = add(at.p, scale(at.n, .003));
    teeth.push({ points: [-1, 1].map((side) => ({ p: add(p, [side * .0025, 0, 0]), n: at.n })) });
  }
  ribbonPaths(4, teeth, .0011, row);
  return { rim };
}

const rb = (m, x, y, z, w, h, d, r = .003, res = .6) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: .3 });

function frontPatch(material, row, profile, cx, cy, w, h, lift) {
  const positions = [], normals = [], uvs = [], indices = [], cols = 4, rows = 3;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = cx + (i / (cols - 1) - .5) * w, y = cy + (j / (rows - 1) - .5) * h;
    const center = outerSurfaceAt(profile, row, y, Math.PI / 2);
    const radius = center.p[2], angle = Math.acos(x / (radius * row.w / row.d));
    const at = outerSurfaceAt(profile, row, y, angle);
    positions.push(...add(at.p, scale(at.n, lift)));
    normals.push(...at.n); uvs.push(i / (cols - 1), 1 - j / (rows - 1));
    if (i < cols - 1 && j < rows - 1) {
      const a = j * cols + i, b = a + 1, c = b + cols, d = a + cols;
      indices.push(a, b, c, a, c, d);
    }
  }
  addMesh(material, positions, normals, uvs, indices, true);
}

function backFrame(row, profile, y) {
  const at = outerSurfaceAt(profile, row, y, -Math.PI / 2);
  return { rotX: Math.atan2(at.n[1], -at.n[2]) * 180 / Math.PI,
    move: add(at.p, scale(at.n, .003)) };
}

export async function makeBeanbag(row) {
  const variant = row.short.endsWith('-003-v1') ? 3 : row.short.endsWith('-002-v1') ? 2 : 1;
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Missing source colors for ${row.short}`);
  const profile = profileFor(row);
  shell(row, profile);
  seamDetails(row, profile, variant);

  const frontY = row.h * .22;
  // Sewn carry loop, care label, back zip and reinforced loop ends stay within the source silhouette.
  const loopFrame = backFrame(row, profile, row.h * .90);
  for (const x of [-.034, .034]) transform(rb(2, x, 0, -.004, .012, .036, .008, .003), loopFrame);
  transform(rb(2, 0, .014, -.007, .074, .010, .010, .004), loopFrame);
  frontPatch(1, row, profile, 0, frontY, .125, .047, .002);
  frontPatch(5, row, profile, 0, frontY, .112, .038, .0026);
  const zipFrame = backFrame(row, profile, row.h * .188);
  transform(rb(4, 0, 0, -.002, .014, .030, .008, .003), zipFrame);
  transform(cylinder(4, 0, -.007, -.005, .004, .007, { axis: 'z', seg: 8, res: 1 }), zipFrame);
  for (const x of [-.034, .034]) {
    transform(cylinder(3, x, -.012, -.008, .004, .003, { axis: 'z', seg: 8, res: 1 }), loopFrame);
  }
  // Small washable foot patches at the underside echo the original soft, low beanbag base.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    roundedBox(2, x * row.w * .19, .004, z * row.d * .19, .035, .008, .035, .005, { seg: 1, res: .5, uv: .3 });
  }
  // A discreet front catch stitch above the label makes the seam readable at room scale.
  for (const x of [-.058, .058]) frontPatch(1, row, profile, x, frontY + .026, .002, .010, .0028);

  const textures = [
    await fabricTexture([255, 255, 255], { seed: 125, size: 128 }),
    await labelTexture([{ text: '편안한 쉼', size: 48 }], { width: 256, height: 80, out: [256, 80], border: '#b9a98e', paper: '#fffaf0' }),
  ];
  const materials = [
    { name: 'Original beanbag upholstery', color: source, texture: 0 },
    { name: 'Warm ivory upholstery stitching', color: [238 / 255, 226 / 255, 202 / 255, 1] },
    { name: 'Soft reinforced piping and patches', color: [P.sand[0] / 255, P.sand[1] / 255, P.sand[2] / 255, 1] },
    { name: 'Back zipper tape and loop anchors', color: [83 / 255, 76 / 255, 68 / 255, 1] },
    { name: 'Brushed zipper pull', color: [184 / 255, 177 / 255, 160 / 255, 1] },
    { name: 'Korean washable care tag', color: [1, 1, 1, 1], texture: 1 },
  ];
  return { materials, textures, bake: { far: .12, strength: .22 } };
}
