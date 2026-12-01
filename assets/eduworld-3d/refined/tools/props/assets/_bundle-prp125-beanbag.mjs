import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, fabricTexture, labelTexture } from '../../style.mjs';

// Sampled from each original GLB's COLOR_0. Keep the upholstery on the same body.
const SOURCE = {
  'interior-200-beanbag-001-v1': [121 / 255, 152 / 255, 163 / 255, 1],
  'interior-200-beanbag-003-v1': [171 / 255, 128 / 255, 146 / 255, 1],
  'interior-200-beanbag-002-v1': [136 / 255, 152 / 255, 100 / 255, 1],
};

const profileFor = (row, variant) => {
  const H = row.h;
  const source = variant === 3
    ? [[.006, .38], [.04, .43], [.18, .49], [.32, .50], [.39, .49], [.405, .50], [.55, .485], [.73, .50], [.83, .47], [.91, .42], [.97, .36], [1, .32], [.96, .29], [.84, .25], [.80, .22], [.80, .21]]
    : variant === 2
      ? [[.006, .38], [.04, .44], [.20, .48], [.36, .50], [.39, .49], [.41, .50], [.63, .50], [.66, .49], [.68, .50], [.79, .48], [.90, .42], [.96, .36], [1, .32], [.95, .285], [.84, .245], [.80, .215], [.80, .205]]
      : [[.006, .38], [.04, .43], [.20, .49], [.36, .50], [.59, .50], [.73, .48], [.86, .43], [.95, .37], [1, .32], [.96, .29], [.83, .25], [.79, .215], [.79, .21]];
  return source.map(([y, r]) => ({ y: y * H, r: r * 2 }));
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

function profileNormal(profile, j, angle) {
  const a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
  const dy = b.y - a.y, dr = b.r - a.r;
  return norm([dy * Math.cos(angle), -dr, dy * Math.sin(angle)]);
}

function surfacePoint(profile, row, j, angle, lift = 0) {
  const q = profile[j], n = profileNormal(profile, j, angle);
  const p = [Math.cos(angle) * row.w * q.r / 2, q.y, Math.sin(angle) * row.d * q.r / 2];
  return { p: add(p, scale(n, lift)), n };
}

function outerRadiusAt(profile, y) {
  const rim = profile.reduce((best, q, i) => q.y > profile[best].y ? i : best, 0);
  for (let i = 0; i < rim; i++) {
    const a = profile[i], b = profile[i + 1];
    if (y >= a.y && y <= b.y) return a.r + (b.r - a.r) * ((y - a.y) / (b.y - a.y));
  }
  return profile[rim].r;
}

function shell(row, profile) {
  const positions = [], normals = [], uvs = [], indices = [], segments = 32;
  for (let j = 0; j < profile.length; j++) {
    const q = profile[j];
    const along = q.y / row.h;
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const n = profileNormal(profile, j, angle);
      positions.push(Math.cos(angle) * row.w * q.r / 2, q.y, Math.sin(angle) * row.d * q.r / 2);
      normals.push(...n);
      uvs.push((i / segments) * 4, along * 5);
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
  const outerPanels = variant === 3 ? 12 : variant === 2 ? 10 : 8;
  const gores = [];
  for (let i = 0; i < outerPanels; i++) {
    const angle = (i / outerPanels) * Math.PI * 2;
    gores.push({ points: profile.slice(1, rim).map((_, k) => surfacePoint(profile, row, k + 1, angle, .0015)) });
  }
  ribbonPaths(1, gores, .0022, row);

  const seatPanels = variant === 3 ? 12 : 8;
  const seat = [];
  for (let i = 0; i < seatPanels; i++) {
    const angle = (i / seatPanels) * Math.PI * 2;
    seat.push({ points: profile.slice(rim - 1).map((_, k) => surfacePoint(profile, row, rim - 1 + k, angle, .0018)) });
  }
  ribbonPaths(1, seat, .002, row);

  const bandIndex = variant === 3 ? 4 : variant === 2 ? 6 : 2;
  const band = [];
  for (let i = 0; i < 48; i++) band.push(surfacePoint(profile, row, bandIndex, (i / 48) * Math.PI * 2, .002));
  ribbonPaths(2, [{ points: band, closed: true }], variant === 3 ? .006 : .0045, row);

  const zipper = [];
  const backAngle = -Math.PI / 2;
  for (let j = 1; j <= Math.min(4, rim); j++) zipper.push(surfacePoint(profile, row, j, backAngle, .003));
  ribbonPaths(3, [{ points: zipper }], .004, row);
  return { rim };
}

const rb = (m, x, y, z, w, h, d, r = .003, res = .6) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: .3 });

export async function makeBeanbag(row) {
  const variant = row.short.endsWith('-003-v1') ? 3 : row.short.endsWith('-002-v1') ? 2 : 1;
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Missing source colors for ${row.short}`);
  const profile = profileFor(row, variant);
  shell(row, profile);
  seamDetails(row, profile, variant);

  const frontY = row.h * .22;
  const labelZ = row.d * outerRadiusAt(profile, frontY) / 2;
  // Sewn carry loop, care label, back zip and reinforced loop ends stay within the source silhouette.
  const handleY = row.h * .927, handleSurface = -row.d * outerRadiusAt(profile, handleY) / 2;
  rb(2, 0, handleY, handleSurface - .001, .085, .041, .009, .006, .34);
  rb(1, 0, row.h * .22, labelZ + .002, .125, .047, .004, .003, .4);
  decal(5, 0, row.h * .22, labelZ + .0043, .112, .038, '+z');
  const zipY = row.h * .188, zipSurface = -row.d * outerRadiusAt(profile, zipY) / 2;
  rb(4, 0, zipY, zipSurface + .003, .014, .030, .010, .003, .3);
  cylinder(4, 0, zipY, zipSurface - .0015, .006, .009, { axis: 'z', seg: 8, res: 1 });
  for (const x of [-.034, .034]) {
    const anchorZ = -row.d * outerRadiusAt(profile, row.h * .90) / 2;
    cylinder(3, x, row.h * .90, anchorZ - .0015, .004, .003, { axis: 'z', seg: 8, res: 1 });
  }
  // Small washable foot patches at the underside echo the original soft, low beanbag base.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    roundedBox(2, x * row.w * .19, .004, z * row.d * .19, .035, .008, .035, .005, { seg: 1, res: .5, uv: .3 });
  }
  // A discreet front catch stitch above the label makes the seam readable at room scale.
  for (const x of [-.058, .058]) rb(1, x, frontY + .032, labelZ + .004, .003, .012, .002, .001, .2);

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
