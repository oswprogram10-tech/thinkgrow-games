// Smooth pet and small-mammal models, using each source GLB's coat colours and anatomy markers.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import makeMeasuredAnimal from './_bundle-prp253-anatomy.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const M = { coat: 0, dark: 1, cream: 2, rose: 3, accessory: 4, brass: 5, iris: 6 };
const TAU = Math.PI * 2;

const SHAPES = {
  dog: {
    body: [.46, .24, .26], hip: [.34, .16, .14], shoulder: [.34, .16, .14],
    head: [.34, .145, .105], neck: [.31, .15, .13], ear: [.11, .055, .035],
    leg: .125, paw: .105, eye: [.030, .035, .032], muzzle: [.22, .065, .075],
  },
  cat: {
    body: [.44, .25, .25], hip: [.34, .16, .15], shoulder: [.33, .15, .14],
    head: [.40, .13, .10], neck: [.31, .13, .12], ear: [.145, .105, .042],
    leg: .12, paw: .105, eye: [.045, .05, .04], muzzle: [.17, .048, .055],
  },
  'guinea-pig': {
    body: [.44, .33, .32], hip: [.33, .24, .20], shoulder: [.31, .21, .18],
    head: [.30, .25, .20], neck: [.26, .18, .12], ear: [.105, .10, .05],
    leg: .10, paw: .105, eye: [.040, .045, .036], muzzle: [.11, .06, .08],
  },
  'house-mouse': {
    body: [.43, .28, .25], hip: [.30, .18, .16], shoulder: [.29, .17, .15],
    head: [.32, .27, .12], neck: [.25, .16, .10], ear: [.15, .15, .065],
    leg: .09, paw: .095, eye: [.050, .06, .04], muzzle: [.10, .06, .07],
  },
  chinchilla: {
    body: [.43, .31, .27], hip: [.39, .25, .22], shoulder: [.30, .18, .16],
    head: [.31, .18, .11], neck: [.27, .16, .13], ear: [.12, .12, .065],
    leg: .105, paw: .105, eye: [.035, .04, .034], muzzle: [.12, .055, .07],
  },
  rabbit: {
    body: [.45, .30, .31], hip: [.45, .28, .21], shoulder: [.30, .19, .15],
    head: [.32, .18, .17], neck: [.28, .15, .13], ear: [.10, .31, .075],
    leg: .115, paw: .105, eye: [.045, .048, .04], muzzle: [.16, .075, .08],
  },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const d = Math.hypot(...v) || 1; return v.map((x) => x / d); };

function readGlb(short) {
  const bytes = readFileSync(`${ORIGINALS}/${short}.glb`);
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

function attributeValues(json, binary, accessorIndex) {
  const accessor = json.accessors[accessorIndex], view = json.bufferViews[accessor.bufferView];
  const count = Number(accessor.type.replace('VEC', '')) || 1;
  const componentBytes = ({ 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 })[accessor.componentType];
  const stride = view.byteStride || count * componentBytes;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const read = accessor.componentType === 5126 ? (at) => binary.readFloatLE(at) :
    accessor.componentType === 5121 ? (at) => binary.readUInt8(at) :
      accessor.componentType === 5123 ? (at) => binary.readUInt16LE(at) :
        accessor.componentType === 5125 ? (at) => binary.readUInt32LE(at) : null;
  if (!read) throw new Error(`Unsupported source attribute type ${accessor.componentType}`);
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: count }, (_, k) => read(start + i * stride + k * componentBytes)));
}

function sourceColors(json, binary, materialIndex) {
  const frequency = new Map();
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives || []) {
    if (primitive.material !== materialIndex || primitive.attributes.COLOR_0 === undefined) continue;
    for (const color of attributeValues(json, binary, primitive.attributes.COLOR_0)) {
      const rgb = color.slice(0, 3).map((v) => Math.round(v * (json.accessors[primitive.attributes.COLOR_0].componentType === 5126 ? 255 : 1)));
      const key = rgb.join(',');
      frequency.set(key, (frequency.get(key) || 0) + 1);
    }
  }
  return [...frequency].map(([key, count]) => ({ rgb: key.split(',').map(Number), count }));
}

function readSource(short) {
  const { json, binary } = readGlb(short);
  const nodes = Object.fromEntries((json.nodes || []).filter((n) => n.name && n.translation).map((n) => [n.name, n.translation]));
  const bounds = [Infinity, Infinity, Infinity].map((v) => v);
  const max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives || []) {
    const p = json.accessors[primitive.attributes.POSITION];
    if (!p.min || !p.max) continue;
    for (let k = 0; k < 3; k++) { bounds[k] = Math.min(bounds[k], p.min[k]); max[k] = Math.max(max[k], p.max[k]); }
  }
  const coat = sourceColors(json, binary, 0).sort((a, b) => b.count - a.count);
  const eyeColors = sourceColors(json, binary, 2).sort((a, b) => b.count - a.count);
  if (!coat.length || !eyeColors.length) throw new Error(`Source has no vertex colours: ${short}`);
  const luminance = ({ rgb: [r, g, b] }) => r * .2126 + g * .7152 + b * .0722;
  const base = coat[0].rgb;
  const faceColors = coat.filter((c) => c.rgb.some((v, k) => v !== base[k]));
  const dark = [...eyeColors].sort((a, b) => luminance(a) - luminance(b))[0].rgb;
  const light = [...eyeColors].sort((a, b) => luminance(b) - luminance(a))[0].rgb;
  const iris = eyeColors.map((c) => c.rgb).find((c) => c.join(',') !== dark.join(',') && c.join(',') !== light.join(',')) || dark;
  const rose = faceColors.find(({ rgb: [r, g, b] }) => r > 65 && r > g * 1.22 && r > b * 1.2)?.rgb || PALETTE.blush;
  const nose = [...faceColors].sort((a, b) => luminance(a) - luminance(b))[0]?.rgb || dark;
  return { nodes, bounds, max, colors: { base, dark, light, iris, rose, nose } };
}

function linearRgb(rgb) {
  return [...rgb.map((v) => {
    const c = v / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  }), 1];
}

function sourceRgb(rgb) { return [...rgb.map((v) => v / 255), 1]; }

function register(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function rotate(v, { rotX = 0, rotY = 0, rotZ = 0 } = {}) {
  let [x, y, z] = v;
  const [rx, ry, rz] = [rotX, rotY, rotZ].map((d) => d * Math.PI / 180);
  [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
  return [x, y, z];
}

function ellipsoid(material, center, radii, rotation = {}, segments = 12, rings = 8) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const theta = Math.PI * j / rings;
    for (let i = 0; i <= segments; i++) {
      const phi = TAU * i / segments;
      const local = [radii[0] * Math.sin(theta) * Math.cos(phi), radii[1] * Math.cos(theta), radii[2] * Math.sin(theta) * Math.sin(phi)];
      const p = rotate(local, rotation), n = unit(rotate([local[0] / (radii[0] ** 2), local[1] / (radii[1] ** 2), local[2] / (radii[2] ** 2)], rotation));
      P.push(center[0] + p[0], center[1] + p[1], center[2] + p[2]);
      N.push(...n); U.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, d = a + segments + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

function taperedEar(material, center, rx, ry, rz, rotation = {}) {
  const sides = 12, rings = 9, P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, width = Math.max(.015, (1 - t) ** .86);
    for (let i = 0; i <= sides; i++) {
      const phi = TAU * i / sides;
      const local = [rx * width * Math.cos(phi), (2 * t - 1) * ry, rz * Math.sqrt(width) * Math.sin(phi)];
      const p = rotate(local, rotation), n = unit(rotate([Math.cos(phi), .30 * width, Math.sin(phi)], rotation));
      P.push(center[0] + p[0], center[1] + p[1], center[2] + p[2]); N.push(...n); U.push(i / sides, t);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, c, b, a, d, c);
  }
  return register(material, P, N, U, I);
}

function ellipsoidAlong(material, a, b, radiusX, radiusZ, extra = 0) {
  const delta = b.map((v, i) => v - a[i]), length = Math.hypot(...delta);
  const center = a.map((v, i) => (v + b[i]) / 2);
  return ellipsoid(material, center, [radiusX, length / 2 + extra, radiusZ], {
    rotX: Math.asin(clamp01(Math.abs(delta[2]) / (length || 1))) * Math.sign(delta[2]) * 180 / Math.PI,
    rotZ: Math.atan2(-delta[0], delta[1]) * 180 / Math.PI,
  });
}

function tube(material, points, radii, sides = 8, closed = false) {
  const P = [], N = [], U = [], I = [], n = points.length;
  for (let i = 0; i < n; i++) {
    const prev = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const next = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const tangent = unit(next.map((v, k) => v - prev[k]));
    const reference = Math.abs(tangent[1]) < .88 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(cross(tangent, reference)), v = unit(cross(tangent, u));
    for (let j = 0; j < sides; j++) {
      const a = TAU * j / sides, normal = u.map((x, k) => x * Math.cos(a) + v[k] * Math.sin(a));
      const p = points[i].map((x, k) => x + normal[k] * radii[i]);
      P.push(...p); N.push(...normal); U.push(i / Math.max(1, n - 1), j / sides);
    }
  }
  const sections = closed ? n : n - 1;
  for (let i = 0; i < sections; i++) for (let j = 0; j < sides; j++) {
    const ni = (i + 1) % n, nj = (j + 1) % sides;
    const a = i * sides + j, b = i * sides + nj, c = ni * sides + nj, d = ni * sides + j;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

function fitCatalogBounds(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], part.positions[i + k]); hi[k] = Math.max(hi[k], part.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const part of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] + offset[k]) * scale[k];
        min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
      }
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = { min, max };
  }
}

const point = (source, key, fallback) => source.nodes[key] || fallback;
const scaleVec = (row, f) => [row.w * f[0], row.h * f[1], row.d * f[2]];

function addLegs(row, source, shape) {
  const pawR = Math.min(row.w * shape.paw, row.w * .11), pawH = Math.min(row.h * .04, pawR * .65);
  const segments = [
    { name: 'front.left', front: true }, { name: 'front.right', front: true },
    { name: 'hind.left', front: false }, { name: 'hind.right', front: false },
  ];
  for (const leg of segments) {
    const root = source.nodes[`${leg.name}.root`], knee = source.nodes[`${leg.name}.knee`], hock = source.nodes[`${leg.name}.hock`], tip = source.nodes[`${leg.name}.tip`];
    if (!root || !knee || !hock || !tip) continue;
    const r = row.w * shape.leg;
    ellipsoidAlong(M.coat, root, knee, r * 1.05, r * .98, row.h * .025);
    ellipsoidAlong(M.coat, knee, hock, r * .73, r * .75, row.h * .02);
    ellipsoidAlong(M.coat, hock, tip, r * .56, r * .57, row.h * .014);
    const paw = [tip[0], pawH, tip[2] + (leg.front ? row.d * .008 : 0)];
    ellipsoid(M.coat, paw, [pawR, pawH, Math.min(row.d * .042, pawR * 1.5)]);
    for (const toe of [-1, 1]) {
      const toeX = paw[0] + toe * pawR * .36, toeZ = paw[2] + Math.min(row.d * .025, pawR * .82);
      ellipsoid(M.coat, [toeX, pawH * .78, toeZ], [pawR * .38, pawH * .72, pawR * .35], {}, 8, 6);
      ellipsoid(M.cream, [toeX, pawH * 1.13, toeZ + pawR * .25], [pawR * .10, pawH * .15, pawR * .12], {}, 8, 6);
    }
  }
}

function addEyes(row, source, shape, catLike) {
  // The source eye meshes are tiny relative to the heads; all three axes follow the model's width.
  const eyeR = shape.eye.map((v) => row.w * v);
  for (const side of [-1, 1]) {
    const id = side < 0 ? 'eye.left' : 'eye.right';
    const center = source.nodes[id];
    if (!center) continue;
    ellipsoid(M.cream, center, [eyeR[0], eyeR[1], eyeR[2]], {}, 10, 7);
    ellipsoid(M.iris, [center[0], center[1], center[2] + eyeR[2] * .65], [eyeR[0] * .54, eyeR[1] * .61, eyeR[2] * .48], {}, 10, 7);
    ellipsoid(M.dark, [center[0], center[1], center[2] + eyeR[2] * 1.05], [eyeR[0] * .30, eyeR[1] * .43, eyeR[2] * .34], {}, 8, 6);
    ellipsoid(M.cream, [center[0] - side * eyeR[0] * .12, center[1] + eyeR[1] * .25, center[2] + eyeR[2] * 1.30], [eyeR[0] * .12, eyeR[1] * .13, eyeR[2] * .12], {}, 8, 6);
  }
}

function addEars(row, source, shape, kind, head) {
  const halfTop = row.h - row.h * .006;
  const rx = row.w * shape.ear[0], ry = row.h * shape.ear[1], rz = row.d * shape.ear[2];
  const headZ = row.d * shape.head[2];
  const z = head[2] + headZ * (kind === 'rabbit' ? .30 : .40);
  for (const side of [-1, 1]) {
    let centerY = halfTop - ry;
    const spread = { dog: .29, cat: .29, 'guinea-pig': .22, 'house-mouse': .22, chinchilla: .24, rabbit: .115 }[kind];
    const centerX = side * row.w * spread;
    const tilt = kind === 'rabbit' ? side * -8 : kind === 'cat' ? side * -13 : side * -5;
    const rotation = { rotZ: tilt };
    if (kind === 'cat') taperedEar(M.coat, [centerX, centerY, z], rx, ry, rz, rotation);
    else ellipsoid(M.coat, [centerX, centerY, z], [rx, ry, rz], rotation, 12, 8);
    if (source.colors.rose && source.colors.rose !== PALETTE.blush) {
      ellipsoid(M.rose, [centerX, centerY - ry * .04, z + rz * .76], [rx * .57, ry * .68, Math.max(.0012, rz * .15)], rotation, 10, 7);
    }
  }
}

function addWhiskers(row, head, muzzle, kind) {
  const reachFactor = kind === 'dog' || kind === 'chinchilla' ? .12 : kind === 'house-mouse' ? .22 : .25;
  const reach = Math.min(row.w * reachFactor, row.d * .08);
  const count = kind === 'dog' || kind === 'chinchilla' ? 2 : 3;
  const radius = Math.max(.00055, Math.min(row.w * .006, .0018));
  for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
    const y = muzzle[1] + (i - 1) * row.h * .025;
    tube(M.dark, [
      [side * row.w * .075, y, muzzle[2] + row.d * .006],
      [side * (row.w * .075 + reach * .45), y + (i - 1) * row.h * .012, muzzle[2] + row.d * .018],
      [side * (row.w * .075 + reach), y + (i - 1) * row.h * .023, muzzle[2] + row.d * .015],
    ], [radius, radius * .76, radius * .35], 5);
  }
  void head;
}

function addPetCollar(row, body, head, shape) {
  const neckCenter = [0, body[1] + (head[1] - body[1]) * .76, body[2] + (head[2] - body[2]) * .74];
  const pts = Array.from({ length: 20 }, (_, i) => {
    const a = i / 20 * TAU;
    return [Math.cos(a) * row.w * .30, neckCenter[1] + Math.sin(a) * row.h * .038, neckCenter[2]];
  });
  tube(M.accessory, pts, Array(pts.length).fill(Math.max(.0018, row.w * .017)), 6, true);
  const tagY = neckCenter[1] - row.h * .045;
  ellipsoid(M.brass, [0, tagY, neckCenter[2] + row.d * .035], [row.w * .045, row.h * .034, row.d * .014], {}, 10, 7);
  ellipsoid(M.accessory, [0, tagY, neckCenter[2] + row.d * .049], [row.w * .014, row.h * .011, row.d * .004], {}, 8, 6);
  void shape;
}

function animal(row, kind) {
  const source = readSource(row.short), shape = SHAPES[kind];
  const body = point(source, 'body-centre', [0, row.h * .35, 0]);
  const head = point(source, 'head', [0, row.h * .78, row.d * .28]);
  const [bodyX, bodyY, bodyZ] = scaleVec(row, shape.body);
  const [headX, headY, headZ] = scaleVec(row, shape.head);
  const bodyR = [bodyX, bodyY, bodyZ];
  const headR = [headX, headY, headZ];

  // A broad continuous torso carries the silhouette; only the rabbit keeps its characteristic paired haunches.
  ellipsoid(M.coat, body, bodyR, { rotX: kind === 'dog' ? -3 : kind === 'rabbit' ? 2 : 0 }, 16, 10);
  if (kind === 'rabbit') for (const side of [-1, 1]) {
    ellipsoid(M.coat, [body[0] + side * row.w * .17, body[1] - bodyY * .08, body[2] - bodyZ * .30],
      [row.w * .25, bodyY * .72, bodyZ * .29], {}, 14, 9);
  }
  if (kind === 'dog' || kind === 'cat') {
    const neck = [0, body[1] + (head[1] - body[1]) * .69, body[2] + (head[2] - body[2]) * .68];
    ellipsoid(M.coat, neck, [row.w * .25, row.h * .105, row.d * .11], {
      rotX: -Math.atan2(head[1] - body[1], Math.max(.001, head[2] - body[2])) * 18,
    }, 14, 9);
  }
  ellipsoid(M.coat, head, headR, { rotX: kind === 'dog' ? -5 : 0 }, 16, 10);

  addLegs(row, source, shape);
  addEars(row, source, shape, kind, head);
  addEyes(row, source, shape, kind === 'cat');

  const muzzle = [0, head[1] - headY * .35, head[2] + headZ * .62];
  const muzzleR = [row.w * shape.muzzle[0], row.h * shape.muzzle[1], row.d * shape.muzzle[2]];
  ellipsoid(M.coat, muzzle, muzzleR, {}, 12, 8);
  if (kind === 'dog' || kind === 'cat' || kind === 'rabbit') {
    for (const side of [-1, 1]) ellipsoid(M.coat, [side * muzzleR[0] * .60, muzzle[1] - muzzleR[1] * .17, muzzle[2] + muzzleR[2] * .22], [muzzleR[0] * .54, muzzleR[1] * .62, muzzleR[2] * .62], {}, 10, 7);
  }
  const noseR = [Math.max(row.w * .027, .002), Math.max(row.h * .022, .0018), Math.max(row.d * .012, .0015)];
  const nose = [0, muzzle[1] + muzzleR[1] * .20, Math.min(row.d * .5 - noseR[2], muzzle[2] + muzzleR[2] * .76)];
  ellipsoid(M.dark, nose, noseR, {}, 10, 7);
  // Fine nostril dots, mouth and chin crease are placed into the muzzle, not floating in front of it.
  for (const side of [-1, 1]) ellipsoid(M.dark, [side * noseR[0] * .43, nose[1] + noseR[1] * .14, nose[2] + noseR[2] * .69], [noseR[0] * .13, noseR[1] * .14, noseR[2] * .11], {}, 7, 5);
  const mouthY = muzzle[1] - muzzleR[1] * .47, mouthZ = muzzle[2] + muzzleR[2] * .73;
  tube(M.dark, [[0, nose[1] - noseR[1] * .5, nose[2] + noseR[2] * .28], [0, mouthY, mouthZ], [row.w * .026, mouthY - row.h * .012, mouthZ - row.d * .004]], [Math.max(.0008, row.w * .006), Math.max(.0008, row.w * .005), Math.max(.0005, row.w * .0035)], 5);
  tube(M.dark, [[0, mouthY, mouthZ], [-row.w * .026, mouthY - row.h * .012, mouthZ - row.d * .004]], [Math.max(.0008, row.w * .005), Math.max(.0005, row.w * .0035)], 5);
  addWhiskers(row, head, muzzle, kind);

  const tailBase = [0, body[1] - bodyY * .18, body[2] - bodyZ * .78];
  if (kind === 'dog') {
    tube(M.coat, [tailBase, [row.w * .045, body[1] + .02, body[2] - bodyZ * 1.12], [row.w * .075, body[1] + row.h * .07, -row.d * .34], [row.w * .045, body[1] + row.h * .18, -row.d * .43], [0, body[1] + row.h * .20, -row.d * .5 + .012]], [row.w * .07, row.w * .055, row.w * .037, row.w * .021, row.w * .008], 9);
  } else if (kind === 'cat') {
    tube(M.coat, [tailBase, [row.w * .04, body[1] - row.h * .11, body[2] - bodyZ * 1.2], [row.w * .10, body[1] - row.h * .015, -row.d * .31], [row.w * .12, body[1] + row.h * .15, -row.d * .42], [row.w * .09, body[1] + row.h * .20, -row.d * .5 + .014]], [row.w * .07, row.w * .055, row.w * .043, row.w * .029, row.w * .012], 9);
  } else if (kind === 'house-mouse') {
    tube(M.dark, [tailBase, [row.w * .02, row.h * .31, body[2] - bodyZ * 1.35], [row.w * .045, row.h * .23, -row.d * .31], [row.w * .025, row.h * .17, -row.d * .43], [0, row.h * .20, -row.d * .5 + .008]], [row.w * .045, row.w * .032, row.w * .022, row.w * .012, row.w * .005], 7);
  } else if (kind === 'chinchilla') {
    tube(M.coat, [tailBase, [-row.w * .035, body[1] - row.h * .08, body[2] - bodyZ * 1.08], [-row.w * .06, body[1] - row.h * .22, -row.d * .32], [-row.w * .03, body[1] - row.h * .23, -row.d * .42], [0, body[1] - row.h * .18, -row.d * .5 + .01]], [row.w * .19, row.w * .17, row.w * .12, row.w * .065, row.w * .018], 10);
  } else if (kind === 'rabbit') {
    ellipsoid(M.coat, [0, body[1] - bodyY * .22, -row.d * .5 + row.d * .055], [row.w * .12, row.h * .09, row.d * .065], {}, 12, 8);
    for (const side of [-1, 1]) ellipsoid(M.cream, [side * row.w * .045, body[1] - bodyY * .20, -row.d * .5 + row.d * .04], [row.w * .015, row.h * .012, row.d * .014], {}, 8, 6);
  } else {
    tube(M.coat, [tailBase, [0, body[1] - bodyY * .4, -row.d * .43], [0, body[1] - bodyY * .43, -row.d * .5 + .005]], [row.w * .045, row.w * .025, row.w * .008], 7);
  }

  if (kind === 'dog' || kind === 'cat') addPetCollar(row, body, head, shape);
  fitCatalogBounds(row);
  const pointCount = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short}: ${pointCount} points exceeds the bundle budget`);

  const materials = [
    { name: `Source ${row.name} coat`, color: sourceRgb(source.colors.base) },
    { name: 'Source dark eyes, nose and fine markings', color: sourceRgb(source.colors.dark) },
    { name: 'Source warm eye highlights and claws', color: sourceRgb(source.colors.light) },
    { name: 'Source rose inner-ear detail', color: sourceRgb(source.colors.rose) },
    { name: 'Soft teal pet collar', color: linearRgb(PALETTE.teal) },
    { name: 'Small warm brass pet tag', color: linearRgb(PALETTE.brass) },
    { name: 'Source eye iris', color: sourceRgb(source.colors.iris) },
  ];
  // The source bounding box and named body/head/eye/limb landmarks anchor the reconstruction.
  void source.bounds; void source.max;
  return { materials, textures: [], bake: { rays: 24, far: Math.max(.025, row.h * .16), strength: .16 } };
}

export default async function make(row) {
  const kind = row.short.replace(/^a160-/, '').replace(/-001-v1$/, '');
  if (!SHAPES[kind]) throw new Error(`Unknown prp253 animal: ${row.short}`);
  if (kind !== 'guinea-pig' && kind !== 'house-mouse') return makeMeasuredAnimal(row, { ellipsoid, tube });
  return animal(row, kind);
}
