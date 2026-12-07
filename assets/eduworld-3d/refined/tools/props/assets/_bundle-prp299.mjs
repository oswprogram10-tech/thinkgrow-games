import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const NAVY = rgb(9, 18, 32);
const IVORY = rgb(255, 239, 188);
// The source brass and steel are metallic. Darker non-metallic colours retain their warm/cool identity in the game.
const BRASS = rgb(179, 119, 38);
const METALLIC_BRASS = rgb(93, 62, 20);
const STEEL = rgb(44, 54, 63);
const TEAL = rgb(42, 154, 159);
const FEET = [rgb(42, 154, 159), rgb(55, 121, 80)];
const BASE_BLUE = rgb(23, 88, 161);

function makeMesh(material) {
  return { material, positions: [], normals: [], uvs: [], indices: [], box: null };
}

function glbChunks(file) {
  const bytes = readFileSync(file);
  let offset = 12, json, binary;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset + 8, offset + 8 + length));
    if (type === 0x004e4942) binary = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  if (!json || !binary) throw new Error(`Invalid source GLB: ${file}`);
  return { json, binary };
}

function readAccessor(json, binary, index) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const components = {
    5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'],
    5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'],
  }[accessor.componentType];
  if (!dimensions || !components) throw new Error(`Unsupported source accessor ${index}`);
  const [bytesPerComponent, read] = components;
  const stride = view.byteStride || dimensions * bytesPerComponent;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: dimensions }, (_, j) =>
    binary[read](start + i * stride + j * bytesPerComponent)));
}

function copyOriginalConstellation(short, meshes) {
  const file = `/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/${short}.glb`;
  const { json, binary } = glbChunks(file);
  const targets = new Map([['ivory', meshes[3]], ['gold', meshes[4]]]);
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    if (primitive.material !== 2 || primitive.indices === undefined) continue;
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const normals = readAccessor(json, binary, primitive.attributes.NORMAL);
    const colors = readAccessor(json, binary, primitive.attributes.COLOR_0);
    const uvs = primitive.attributes.TEXCOORD_0 === undefined
      ? positions.map(() => [0, 0]) : readAccessor(json, binary, primitive.attributes.TEXCOORD_0);
    const indices = readAccessor(json, binary, primitive.indices).flat();
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const vertex = indices[i], color = colors[vertex];
      const kind = color[0] > 0.95 && color[1] > 0.85 && color[2] > 0.65 ? 'ivory'
        : color[0] > 0.60 && color[0] < 0.80 && color[1] > 0.35 && color[2] < 0.25 ? 'gold' : null;
      if (!kind) continue;
      const target = targets.get(kind), base = target.positions.length / 3;
      for (let j = 0; j < 3; j++) {
        const source = indices[i + j];
        target.positions.push(...positions[source]);
        target.normals.push(...normals[source]);
        target.uvs.push(...uvs[source]);
        target.indices.push(base + j);
      }
    }
  }
}

function addRod(mesh, a, b, radius, sides = 7) {
  const d = b.map((v, i) => v - a[i]);
  const length = Math.hypot(...d) || 1;
  const axis = d.map((v) => v / length);
  const ref = Math.abs(axis[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const u = unit(cross(axis, ref)), v = cross(axis, u);
  const base = mesh.positions.length / 3;
  for (let end = 0; end < 2; end++) for (let i = 0; i < sides; i++) {
    const t = (i / sides) * Math.PI * 2;
    const n = u.map((x, k) => x * Math.cos(t) + v[k] * Math.sin(t));
    const c = end ? b : a;
    mesh.positions.push(...c.map((x, k) => x + n[k] * radius));
    mesh.normals.push(...n);
    mesh.uvs.push(i / sides, end);
  }
  const capA = mesh.positions.length / 3;
  mesh.positions.push(...a); mesh.normals.push(...axis.map((x) => -x)); mesh.uvs.push(0.5, 0);
  const capB = mesh.positions.length / 3;
  mesh.positions.push(...b); mesh.normals.push(...axis); mesh.uvs.push(0.5, 1);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, a0 = base + i, a1 = base + j, b0 = base + sides + i, b1 = base + sides + j;
    mesh.indices.push(a0, a1, b1, a0, b1, b0, capA, a1, a0, capB, b0, b1);
  }
}

function addEllipsoid(mesh, center, rx, ry, rz, latitudes = 7, longitudes = 10) {
  const base = mesh.positions.length / 3;
  for (let lat = 0; lat <= latitudes; lat++) {
    const phi = Math.PI * lat / latitudes;
    for (let lon = 0; lon <= longitudes; lon++) {
      const theta = Math.PI * 2 * lon / longitudes;
      const x = Math.sin(phi) * Math.cos(theta), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(theta);
      mesh.positions.push(center[0] + rx * x, center[1] + ry * y, center[2] + rz * z);
      const nx = x / rx, ny = y / ry, nz = z / rz, n = Math.hypot(nx, ny, nz);
      mesh.normals.push(nx / n, ny / n, nz / n);
      mesh.uvs.push(lon / longitudes, lat / latitudes);
    }
  }
  for (let lat = 0; lat < latitudes; lat++) for (let lon = 0; lon < longitudes; lon++) {
    const a = base + lat * (longitudes + 1) + lon, b = a + longitudes + 1, c = b + 1, d = a + 1;
    mesh.indices.push(a, c, b, a, d, c);
  }
}

function addCurve(mesh, points, radius, sides = 7) {
  for (let i = 0; i < points.length - 1; i++) addRod(mesh, points[i], points[i + 1], radius, sides);
}

function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function flush(meshes) {
  for (const mesh of meshes) if (mesh.positions.length) {
    mesh.box = boundsOf(mesh.positions);
    allParts().push(mesh);
  }
}

function ellipsePoints(cx, cy, cz, rx, ry, count, phase = 0) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = (i / count) * Math.PI * 2 + phase;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, cz];
  });
}

function horizontalCircle(cx, y, cz, radius, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = (i / count) * Math.PI * 2;
    return [cx + Math.cos(t) * radius, y, cz + Math.sin(t) * radius];
  });
}

function domeArc(a, b, radius, center, segments = 4) {
  const va = a.map((v, i) => v - center[i]), vb = b.map((v, i) => v - center[i]);
  const ua = va.map((v) => v / radius), ub = vb.map((v) => v / radius);
  const angle = Math.acos(Math.max(-1, Math.min(1, ua.reduce((sum, v, i) => sum + v * ub[i], 0))));
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const dir = angle < 1e-5 ? ua : ua.map((v, k) =>
      (v * Math.sin((1 - t) * angle) + ub[k] * Math.sin(t * angle)) / Math.sin(angle));
    return center.map((v, k) => v + dir[k] * radius);
  });
}

function boardMounts(W, H) {
  const x = Math.min(0.32, W * 0.34), footW = Math.min(0.18, W * 0.2), footH = 0.07778;
  for (const sx of [-1, 1]) {
    roundedBox(1, sx * x, footH / 2, 0, footW, footH, 0.4, 0.014, { seg: 2, res: 0.18 });
    roundedBox(0, sx * x, 0.13889, -0.01667, 0.04444, 0.12222, 0.04444, 0.006, { seg: 1, res: 0.16 });
    // Small dark foot-end insets read as rubber pads while keeping the original stand colour unmistakable.
    roundedBox(0, sx * x, 0.006, -0.145, footW * 0.72, 0.012, 0.065, 0.004, { seg: 1, res: 0.16 });
  }
  roundedBox(0, 0, H * 0.16, -0.036, W * 0.68, 0.018, 0.012, 0.004, { seg: 1, res: 0.16 });
}

async function uprightChart(row, meshes) {
  const W = row.w, H = row.h, D = row.d, variant = row.variant;
  const panelBottom = 0.16667, panelTop = H, panelH = panelTop - panelBottom;
  const faceZ = 0.00833;
  const chartZ = 0.047;
  boardMounts(W, H);
  roundedBox(0, 0, (panelBottom + panelTop) / 2, -0.01667, W, panelH, 0.05, 0.012, { seg: 2, res: 0.11 });
  // A narrow dark edge bead and small brass fasteners finish the original single-panel silhouette.
  for (const sx of [-1, 1]) for (const sy of [0.205, 1.067]) {
    addEllipsoid(meshes[4], [sx * 0.455, sy, faceZ + 0.008], 0.009, 0.009, 0.004, 5, 8);
    addEllipsoid(meshes[3], [sx * 0.455, sy, faceZ + 0.012], 0.0035, 0.0035, 0.0018, 4, 6);
  }

  if (variant === 0) {
    // The first source's turquoise oval remains its signature front-face orbit.
    addCurve(meshes[2], ellipsePoints(0, 0.6333, 0.039, 0.435, 0.465, 40), 0.0078, 7);
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const p = [Math.cos(t) * 0.418, 0.6333 + Math.sin(t) * 0.447, 0.042];
      const q = [Math.cos(t) * 0.399, 0.6333 + Math.sin(t) * 0.426, 0.042];
      addRod(meshes[2], p, q, 0.0019, 5);
    }
  }

  // Fine coordinate marks and a few mapped companion stars make the panel read as a teaching instrument.
  for (let i = 0; i < 15; i++) {
    const x = -0.32 + i * (0.64 / 14), y = 0.265 + (i % 2) * 0.006;
    addRod(meshes[4], [x, y, chartZ], [x, y + 0.012, chartZ], 0.0014, 5);
  }
  for (const [x, y] of [[-.31,.61],[.30,.57],[-.25,.91],[.28,.91]]) {
    addEllipsoid(meshes[3], [x, y, chartZ], 0.0065, 0.0065, 0.0045, 5, 7);
  }

  const text = variant === 0 ? '별자리 탐구' : '별자리 지도';
  const caption = variant === 0 ? '하늘의 별을 이어 보아요' : '반짝이는 별의 길 찾기';
  const label = await labelTexture([{ text, size: 38 }, { text: caption, size: 24, color: '#785c37' }],
    { paper: '#fff3d4', border: '#b78239', radius: 12, out: [256, 112] });
  roundedBox(3, 0, 1.052, 0.0525, 0.30, 0.082, 0.005, 0.004, { seg: 2, res: 0.1 });
  decal(6, 0, 1.052, 0.0555, 0.288, 0.073, '+z');
  return label;
}

function arcDome(row, meshes) {
  const H = row.h, baseY = 0.246, domeH = H - baseY - 0.00777, domeR = 0.4;
  roundedBox(1, 0, 0.03889, 0, row.w, 0.07778, row.d, 0.016, { seg: 2, res: 0.13 });
  cylinder(5, 0, 0.122225, 0, 0.03889, 0.08889, { axis: 'y', seg: 16, bevel: 0.004, res: 0.12 });
  cylinder(0, 0, 0.194445, 0, 0.4, 0.05556, { axis: 'y', seg: 32, bevel: 0.006, res: 0.12 });
  // The source's bright blue square platform, dark circular well and brass lip remain in the same order.
  const rim = horizontalCircle(0, 0.233, 0, 0.411, 64);
  for (let i = 0; i < rim.length - 1; i++) addRod(meshes[7], rim[i], rim[i + 1], 0.012, 7);
  // Four curved meridian ribs retain the open, skeletal planetarium dome.
  const azimuths = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4];
  const arcAt = (theta, t) => [domeR * Math.cos(t) * Math.cos(theta), baseY + domeH * Math.sin(t), domeR * Math.cos(t) * Math.sin(theta)];
  for (const theta of azimuths) {
    const points = Array.from({ length: 19 }, (_, i) => arcAt(theta, Math.PI * i / 18));
    addCurve(meshes[2], points, 0.008, 7);
    const anchor = arcAt(theta, 0);
    addEllipsoid(meshes[2], anchor, 0.012, 0.009, 0.012, 5, 7);
  }
  // Small graduations around the rim are part of the circular instrument's scale.
  for (let i = 0; i < 40; i++) {
    const t = i * Math.PI * 2 / 40, long = i % 5 === 0 ? 0.022 : 0.011;
    const a = [Math.cos(t) * 0.405, 0.249, Math.sin(t) * 0.405];
    const b = [Math.cos(t) * (0.405 - long), 0.249, Math.sin(t) * (0.405 - long)];
    addRod(meshes[4], a, b, 0.0017, 5);
  }
}

export default async function make(row) {
  const suffix = Number(row.short?.match(/-(\d+)$/)?.[1]);
  const variant = Number.isFinite(suffix) && suffix > 0 ? suffix - 1 : (row.variant || 0);
  row = { ...row, variant };
  const meshes = Array.from({ length: 8 }, (_, material) => makeMesh(material));
  let textures;
  if (row.variant < 2) {
    const label = await uprightChart(row, meshes);
    textures = [label];
  } else {
    arcDome(row, meshes);
    const label = await labelTexture([{ text: '별자리 투영 돔', size: 31 }, { text: '우주의 별을 찾아요', size: 22, color: '#785c37' }],
      { paper: '#fff3d4', border: '#b78239', radius: 12, out: [256, 112] });
    roundedBox(3, 0, 0.038, row.d / 2 - 0.002, 0.36, 0.056, 0.004, 0.003, { seg: 2, res: 0.1 });
    addEllipsoid(meshes[4], [-0.162, 0.038, row.d / 2 - 0.0015], 0.0045, 0.0045, 0.0015, 5, 7);
    addEllipsoid(meshes[4], [0.162, 0.038, row.d / 2 - 0.0015], 0.0045, 0.0045, 0.0015, 5, 7);
    decal(6, 0, 0.038, row.d / 2 + 0.00001, 0.34, 0.05, '+z');
    textures = [label];
  }
  copyOriginalConstellation(row.short, meshes);
  flush(meshes);
  return {
    materials: [
      { name: 'Original deep navy', color: NAVY },
      { name: row.variant === 2 ? 'Original clear blue platform' : 'Original stand colour', color: row.variant === 2 ? BASE_BLUE : FEET[row.variant] },
      { name: 'Original turquoise details', color: TEAL },
      { name: 'Original warm ivory stars', color: IVORY },
      { name: 'Darkened warm brass', color: BRASS },
      { name: 'Darkened grey steel', color: STEEL },
      { name: 'Korean instrument label', texture: 0 },
      { name: 'Metallic source brass, toned down', color: METALLIC_BRASS },
    ],
    textures,
    bake: { strength: 0.12 },
  };
}
