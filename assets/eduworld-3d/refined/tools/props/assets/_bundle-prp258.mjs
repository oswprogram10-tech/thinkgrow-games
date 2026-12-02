// Tree squirrel: source-anchored, smooth forms with the original vertex colours and named anatomy markers.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const M = { coat: 0, shade: 1, ink: 2, rose: 3, ivory: 4 };
const TAU = Math.PI * 2;

function readGlb(short) {
  const bytes = readFileSync(`${SOURCE}/${short}.glb`);
  let offset = 12, json, binary;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset, offset + length));
    if (type === 0x004e4942) binary = bytes.subarray(offset, offset + length);
    offset += length;
  }
  if (!json || !binary) throw new Error(`Could not read source GLB: ${short}`);
  return { json, binary };
}

function accessor(json, binary, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView];
  const n = Number(a.type.replace('VEC', '')) || 1;
  const componentBytes = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
  const stride = v.byteStride || n * componentBytes;
  const start = (v.byteOffset || 0) + (a.byteOffset || 0);
  const read = a.componentType === 5126 ? (at) => binary.readFloatLE(at) :
    a.componentType === 5121 ? (at) => binary.readUInt8(at) :
      a.componentType === 5123 ? (at) => binary.readUInt16LE(at) :
        a.componentType === 5125 ? (at) => binary.readUInt32LE(at) : null;
  if (!read) throw new Error(`Unsupported source component type: ${a.componentType}`);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => read(start + i * stride + k * componentBytes)));
}

function sourceData(short) {
  const { json, binary } = readGlb(short), nodes = {};
  for (const n of json.nodes || []) if (n.name && n.translation) nodes[n.name] = n.translation;
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }, colors = new Map();
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives || []) {
    if (primitive.attributes.POSITION === undefined) continue;
    const p = json.accessors[primitive.attributes.POSITION];
    for (let k = 0; k < 3; k++) {
      bounds.min[k] = Math.min(bounds.min[k], p.min[k]);
      bounds.max[k] = Math.max(bounds.max[k], p.max[k]);
    }
    if (primitive.attributes.COLOR_0 === undefined) continue;
    const ci = primitive.attributes.COLOR_0, ca = json.accessors[ci];
    for (const color of accessor(json, binary, ci)) {
      const rgb = color.slice(0, 3).map((v) => Math.round(v * (ca.componentType === 5126 ? 255 : 1)));
      const key = rgb.join(','); colors.set(key, (colors.get(key) || 0) + 1);
    }
  }
  const sorted = [...colors].map(([key, count]) => ({ rgb: key.split(',').map(Number), count })).sort((a, b) => b.count - a.count);
  const luminance = ({ rgb: [r, g, b] }) => r * .2126 + g * .7152 + b * .0722;
  const coat = sorted[0]?.rgb;
  const other = sorted.filter((c) => c.rgb.join(',') !== coat?.join(','));
  const pink = other.find(({ rgb: [r, g, b] }) => r > g * 1.35 && r > b * 1.35)?.rgb;
  const ink = [...other].sort((a, b) => luminance(a) - luminance(b))[0]?.rgb;
  const ivory = [...other].sort((a, b) => luminance(b) - luminance(a))[0]?.rgb;
  const reserved = new Set([coat, pink, ink, ivory].filter(Boolean).map((rgb) => rgb.join(',')));
  const shade = other.filter((c) => !reserved.has(c.rgb.join(','))).sort((a, b) => b.count - a.count)[0]?.rgb;
  if (!coat || !pink || !ink || !ivory || !shade) throw new Error(`Source colours incomplete: ${short}`);
  return { nodes, bounds, colors: { coat, shade, ink, pink, ivory } };
}

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function register(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

// A smooth rounded organic volume, including the orientation-correct normal for rotated forms.
function ellipsoid(material, center, radii, segments = 18, rings = 12, basis = null) {
  const P = [], N = [], U = [], I = [];
  const axes = basis || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let j = 0; j <= rings; j++) {
    const theta = Math.PI * j / rings;
    for (let i = 0; i <= segments; i++) {
      const phi = TAU * i / segments;
      const local = [radii[0] * Math.sin(theta) * Math.cos(phi), radii[1] * Math.cos(theta), radii[2] * Math.sin(theta) * Math.sin(phi)];
      const p = [0, 1, 2].map((k) => axes[0][k] * local[0] + axes[1][k] * local[1] + axes[2][k] * local[2]);
      const q = [0, 1, 2].map((k) => axes[0][k] * local[0] / (radii[0] ** 2) + axes[1][k] * local[1] / (radii[1] ** 2) + axes[2][k] * local[2] / (radii[2] ** 2));
      const n = unit(q);
      P.push(center[0] + p[0], center[1] + p[1], center[2] + p[2]); N.push(...n); U.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, d = a + segments + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

function ellipsoidAlong(material, a, b, rx, rz, extra = .003, segments = 12, rings = 8) {
  const axis = unit(b.map((v, k) => v - a[k]));
  const ref = Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
  const x = unit(cross(ref, axis)), z = unit(cross(axis, x));
  const center = a.map((v, k) => (v + b[k]) / 2);
  const len = Math.hypot(...b.map((v, k) => v - a[k]));
  return ellipsoid(material, center, [rx, len / 2 + extra, rz], segments, rings, [x, axis, z]);
}

function tube(material, points, radii, sides = 6) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < points.length; i++) {
    const tangent = unit(points[Math.min(points.length - 1, i + 1)].map((v, k) => v - points[Math.max(0, i - 1)][k]));
    const ref = Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(cross(tangent, ref)), v = unit(cross(tangent, u));
    for (let j = 0; j < sides; j++) {
      const a = TAU * j / sides, c = Math.cos(a), s = Math.sin(a), n = u.map((x, k) => x * c + v[k] * s);
      P.push(...points[i].map((x, k) => x + n[k] * radii[i])); N.push(...n); U.push(i / (points.length - 1), j / sides);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < sides; j++) {
    const nj = (j + 1) % sides, a = i * sides + j, b = i * sides + nj, c = (i + 1) * sides + nj, d = (i + 1) * sides + j;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

function catmull(points, t) {
  const q = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q)), f = q - i;
  const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
  return [0, 1, 2].map((k) => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f * f * f));
}

function smoothProfile(keys, t) {
  const q = t * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(q)), f = q - i;
  const s = f * f * (3 - 2 * f);
  return keys[i] + (keys[i + 1] - keys[i]) * s;
}

function catmullValue(values, t) {
  const q = t * (values.length - 1), i = Math.min(values.length - 2, Math.floor(q)), f = q - i;
  const p0 = values[Math.max(0, i - 1)], p1 = values[i], p2 = values[i + 1], p3 = values[Math.min(values.length - 1, i + 2)];
  return .5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
}

function torso() {
  // One longitudinal loft keeps the chest, shoulders and haunches in a continuous animal silhouette.
  const stations = [
    [-.118, .132, .0015, .002], [-.105, .134, .032, .035], [-.066, .14, .074, .065],
    [-.018, .149, .094, .078], [.033, .153, .092, .078], [.080, .163, .076, .070],
    [.116, .178, .062, .060], [.146, .197, .049, .052], [.171, .216, .034, .040],
    [.190, .231, .019, .027], [.201, .237, .0015, .002],
  ];
  const sections = 30, sides = 20, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= sections; i++) {
    const t = i / sections, z = catmullValue(stations.map((s) => s[0]), t);
    const cy = catmullValue(stations.map((s) => s[1]), t), rx = Math.max(.001, catmullValue(stations.map((s) => s[2]), t));
    const ry = Math.max(.001, catmullValue(stations.map((s) => s[3]), t));
    const before = Math.max(0, t - .002), after = Math.min(1, t + .002);
    const dz = catmullValue(stations.map((s) => s[0]), after) - catmullValue(stations.map((s) => s[0]), before);
    const dy = catmullValue(stations.map((s) => s[1]), after) - catmullValue(stations.map((s) => s[1]), before);
    const drx = catmullValue(stations.map((s) => s[2]), after) - catmullValue(stations.map((s) => s[2]), before);
    const dry = catmullValue(stations.map((s) => s[3]), after) - catmullValue(stations.map((s) => s[3]), before);
    for (let j = 0; j <= sides; j++) {
      const a = TAU * j / sides, c = Math.cos(a), s = Math.sin(a);
      const theta = [-rx * s, ry * c, 0], longitudinal = [drx * c, dy + dry * s, dz];
      const n = unit(cross(theta, longitudinal));
      P.push(rx * c, cy + ry * s, z); N.push(...n); U.push(j / sides, t);
    }
  }
  for (let i = 0; i < sections; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return register(M.coat, P, N, U, I);
}

function tail() {
  const path = [[0, .151, -.088], [0, .182, -.139], [0, .252, -.205], [0, .337, -.247], [0, .415, -.237], [0, .482, -.184], [0, .517, -.128], [0, .532, -.108]];
  const width = [.017, .032, .046, .054, .052, .043, .027, .002];
  const depth = [.019, .033, .041, .046, .045, .037, .024, .002];
  const sections = 28, sides = 18, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= sections; i++) {
    const t = i / sections, c = catmull(path, t);
    const tangent = unit(catmull(path, Math.min(1, t + .002)).map((v, k) => v - catmull(path, Math.max(0, t - .002))[k]));
    const xAxis = [1, 0, 0], profileAxis = unit([0, -tangent[2], tangent[1]]);
    const rx = smoothProfile(width, t), rp = smoothProfile(depth, t);
    for (let j = 0; j <= sides; j++) {
      const a = TAU * j / sides, ca = Math.cos(a), sa = Math.sin(a);
      const p = [c[0] + ca * rx, c[1] + profileAxis[1] * sa * rp, c[2] + profileAxis[2] * sa * rp];
      const n = unit([xAxis[0] * ca / Math.max(.001, rx), profileAxis[1] * sa / Math.max(.001, rp), profileAxis[2] * sa / Math.max(.001, rp)]);
      P.push(...p); N.push(...n); U.push(j / sides, t);
    }
  }
  for (let i = 0; i < sections; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, c, b, a, d, c);
  }
  const tip = P.length / 3, endpoint = catmull(path, 1), endTangent = unit(catmull(path, 1).map((v, k) => v - catmull(path, .998)[k]));
  P.push(...endpoint); N.push(...endTangent); U.push(.5, 1);
  const endRing = sections * (sides + 1);
  for (let j = 0; j < sides; j++) I.push(tip, endRing + j + 1, endRing + j);
  return register(M.coat, P, N, U, I);
}

function sourceNode(source, name, fallback) { return source.nodes[name] || fallback; }

function feetAndLegs(source) {
  for (const [name, front] of [['front.left', true], ['front.right', true], ['hind.left', false], ['hind.right', false]]) {
    const root = sourceNode(source, `${name}.root`, [front ? -.04 : -.04, .14, front ? .128 : -.019]);
    const knee = sourceNode(source, `${name}.knee`, [root[0], .095, front ? .128 : .034]);
    const hock = sourceNode(source, `${name}.hock`, [root[0], .045, front ? .128 : -.038]);
    const tip = sourceNode(source, `${name}.tip`, [root[0] * 1.32, .018, front ? .128 : .058]);
    const r = front ? .013 : .016;
    ellipsoidAlong(M.coat, root, knee, r * 1.02, r * .9, .007);
    ellipsoidAlong(M.coat, knee, hock, r * .72, r * .68, .006);
    ellipsoidAlong(M.coat, hock, tip, r * .56, r * .58, .005);
    const paw = [tip[0], .0105, tip[2] + (front ? .006 : .004)];
    ellipsoid(M.coat, paw, [front ? .016 : .018, .0105, front ? .022 : .020], 12, 8);
    // Three tucked toes give each small paw a readable edge without changing its silhouette.
    for (let toe = -1; toe <= 1; toe++) {
      ellipsoid(M.shade, [paw[0] + toe * .006, .008, paw[2] + .014], [.0015, .0024, .006], 8, 5);
    }
  }
}

function face(source) {
  const head = sourceNode(source, 'head', [0, .2574, .20586]);
  ellipsoid(M.coat, head, [.045, .046, .055], 20, 14);
  // Soft cheek and muzzle pads overlap the head and sit behind the nose and whiskers.
  for (const side of [-1, 1]) {
    ellipsoid(M.coat, [side * .018, .238, .245], [.018, .013, .021], 12, 8);
    const eye = sourceNode(source, side < 0 ? 'eye.left' : 'eye.right', [side * .041, .266, .238]);
    ellipsoid(M.ivory, eye, [.0066, .0074, .0040], 12, 8);
    ellipsoid(M.ink, [eye[0] - side * .0012, eye[1], eye[2] + .0031], [.0034, .0045, .0024], 10, 7);
    ellipsoid(M.ivory, [eye[0] - side * .0020, eye[1] + .0021, eye[2] + .0050], [.0013, .0014, .0007], 8, 5);
  }
  ellipsoid(M.ink, [0, .245, .268], [.010, .0068, .0048], 12, 8);
  tube(M.ink, [[0, .240, .270], [0, .235, .270], [.004, .232, .268]], [.0012, .0010, .0007], 5);
  tube(M.ink, [[0, .235, .270], [-.004, .232, .268]], [.0010, .0007], 5);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = .237 + (i - 1) * .0045;
      tube(M.shade, [[side * .022, y, .251], [side * .039, y + (i - 1) * .003, .258], [side * .054, y + (i - 1) * .005, .257]], [.00085, .00062, .00035], 5);
    }
    // Short softly tapered pinnae match the small triangular ears in the source silhouette.
    const base = [side * .029, .286, .205], tip = [side * .043, .322, .201];
    ellipsoidAlong(M.coat, base, tip, .010, .012, .004, 12, 8);
    ellipsoid(M.rose, [side * .036, .304, .213], [.0053, .013, .0023], 10, 7);
  }
}

function coatDetails() {
  for (const side of [-1, 1]) {
    // Fine original-gray lowlights sit directly on the shoulder and flank coat surfaces.
    ellipsoid(M.shade, [side * .046, .216, .148], [.0042, .009, .018], 10, 7);
    tube(M.shade, [
      [side * .072, .182, .075], [side * .081, .192, .045], [side * .073, .200, .010],
    ], [.0020, .0026, .0011], 6);
    tube(M.shade, [
      [side * .068, .119, -.060], [side * .079, .126, -.034], [side * .079, .136, -.010],
    ], [.0016, .0021, .0008], 6);
  }
}

function fitCatalog(source, row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], originalSize = source.bounds.max.map((v, k) => v - source.bounds.min[k]);
  const scale = target.map((v, k) => v / (hi[k] - lo[k]));
  // The source itself establishes orientation and part scale; this small axis fit pins the final catalog bounds.
  if (originalSize.some((v, k) => Math.abs(v - target[k]) > .005)) throw new Error(`Source/catalog bounds disagree for ${row.short}`);
  for (const part of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const centeredOffset = k === 1 ? 0 : -target[k] / 2;
        part.positions[i + k] = (part.positions[i + k] - lo[k]) * scale[k] + centeredOffset;
        min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
      }
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k])); part.normals.splice(i, 3, ...n);
    }
    part.box = { min, max };
  }
}

const factor = (rgb) => [...rgb.map((v) => v / 255), 1];

export default async function make(row) {
  const source = sourceData(row.short);
  // The back haunches, long torso, sloping chest and head all overlap, keeping every organic part joined.
  torso();
  // Source's cooler secondary gray follows the shoulder/neck lowlight on the original coat.
  coatDetails();
  tail();
  feetAndLegs(source);
  face(source);
  fitCatalog(source, row);
  const pointCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short}: ${pointCount} points exceeds the bundle budget`);
  return {
    materials: [
      { name: 'Original squirrel coat · 91 107 111', color: factor(source.colors.coat) },
      { name: 'Original coat shade · 69 82 87', color: factor(source.colors.shade) },
      { name: 'Original eyes and muzzle · 24 32 37', color: factor(source.colors.ink) },
      { name: 'Original inner ear · 171 112 104', color: factor(source.colors.pink) },
      { name: 'Original eye glint · 235 214 183', color: factor(source.colors.ivory) },
    ],
    textures: [],
    bake: { rays: 28, far: Math.max(.025, row.h * .11), strength: .18 },
  };
}
