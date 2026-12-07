// Rocket teaching exhibits: the original 270-degree cutaways, tanks, fins,
// boosters and separated stages share one builder. Colours and dimensions
// are sampled independently from each variant's source GLB.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const TAU = Math.PI * 2;
const small = { seg: 1, res: 3 };

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function sourceParts(short) {
  const glb = readFileSync(`${ORIGINALS}/${short}.glb`), length = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + length)), binary = glb.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      let value = a.componentType === 5126 ? binary.readFloatLE(at) : a.componentType === 5125 ? binary.readUInt32LE(at) : a.componentType === 5123 ? binary.readUInt16LE(at) : binary.readUInt8(at);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295;
      return value;
    }));
  };
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const byColor = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3), key = colors[tri[0]].map((v) => v.toFixed(6)).join(',');
      if (!byColor.has(key)) byColor.set(key, []);
      byColor.get(key).push(tri);
    }
    for (const triangles of byColor.values()) {
      const parent = triangles.map((_, i) => i), seen = new Map();
      const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
      triangles.forEach((tri, ti) => tri.forEach((vi) => {
        const key = positions[vi].map((v) => v.toFixed(5)).join(',');
        if (seen.has(key)) parent[root(ti)] = root(seen.get(key));
        else seen.set(key, ti);
      }));
      const connected = new Map();
      triangles.forEach((tri, i) => {
        const key = root(i);
        if (!connected.has(key)) connected.set(key, []);
        connected.get(key).push(...tri);
      });
      for (const ids of connected.values()) {
        const points = ids.flatMap((i) => positions[i]), box = bounds(points);
        const size = box.min.map((v, k) => box.max[k] - v), center = box.min.map((v, k) => (v + box.max[k]) / 2);
        const pbr = json.materials[primitive.material].pbrMetallicRoughness;
        const color = colors[ids[0]].slice(0, 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
        result.push({ ...box, size, center, points, color, originalMaterial: primitive.material, metallic: pbr.metallicFactor || 0 });
      }
    }
  }
  return result;
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Sweep a closed radius/height profile. The shell's open quadrant is exactly
// the original +x/+z quadrant; the two cut edges get real, ivory end faces.
function lathe(material, cx, cz, profile, { segments = 24, start = 0, end = TAU, ellipse = 1, capCut = false } = {}) {
  const positions = [], normals = [], uvs = [], indices = [], columns = segments + 1;
  for (let j = 0; j < profile.length; j++) {
    const previous = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - previous[0], dy = next[1] - previous[1], length = Math.hypot(dr, dy) || 1;
    for (let s = 0; s <= segments; s++) {
      const theta = start + (end - start) * s / segments, c = Math.cos(theta), sn = Math.sin(theta);
      positions.push(cx + profile[j][0] * c * ellipse, profile[j][1], cz + profile[j][0] * sn);
      const nx = dy / length * c / ellipse, ny = -dr / length, nz = dy / length * sn, normalLength = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / normalLength, ny / normalLength, nz / normalLength);
      uvs.push(s / segments, profile[j][1] * 2);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < segments; s++) {
    const k = j * columns + s;
    indices.push(k, k + columns + 1, k + 1, k, k + columns, k + columns + 1);
  }
  if (capCut) for (const [theta, sign] of [[start, -1], [end, 1]]) {
    const base = positions.length / 3, normal = [-Math.sin(theta) * sign, 0, Math.cos(theta) * sign];
    const middle = profile.reduce((a, p) => [a[0] + p[0] / profile.length, a[1] + p[1] / profile.length], [0, 0]);
    for (const p of [middle, ...profile]) {
      positions.push(cx + p[0] * Math.cos(theta) * ellipse, p[1], cz + p[0] * Math.sin(theta));
      normals.push(...normal); uvs.push(p[0] * 4, p[1] * 2);
    }
    for (let j = 1; j < profile.length; j++) indices.push(...(sign > 0 ? [base, base + j + 1, base + j] : [base, base + j, base + j + 1]));
  }
  return mesh(material, positions, normals, uvs, indices);
}

function band(material, cx, cz, radius, y, height, { start = 0, end = TAU, ellipse = 1, segments = 20 } = {}) {
  return lathe(material, cx, cz, [[radius - 0.001, y - height / 2], [radius + 0.0008, y - height / 2], [radius + 0.0014, y - height / 2 + 0.001], [radius + 0.0014, y + height / 2 - 0.001], [radius + 0.0008, y + height / 2], [radius - 0.001, y + height / 2]], { start, end, ellipse, segments, capCut: end - start < TAU - 0.1 });
}

const tileUV = (tile, u, v) => [(tile % 2 + 0.018 + u * 0.964) / 2, (Math.floor(tile / 2) + 0.035 + v * 0.93) / 8];
function label(material, tile, x, y, z, width, height, facing = '+z') {
  const part = decal(material, x, y, z, width, height, facing);
  part.uvs = [0, 1, 1, 1, 1, 0, 0, 0].flatMap((_, i, a) => i % 2 ? [] : tileUV(tile, a[i], a[i + 1]));
  return part;
}

function dial(material, cx, cy, cz, radius, rotY) {
  const positions = [cx, cy, cz], normals = [0, 0, 1], uvs = tileUV(14, 0.5, 0.5), indices = [];
  for (let i = 0; i <= 16; i++) {
    const angle = i * TAU / 16, x = Math.cos(angle), y = Math.sin(angle);
    positions.push(cx + x * radius, cy + y * radius, cz);
    normals.push(0, 0, 1); uvs.push(...tileUV(14, 0.5 + x * 0.5, 0.5 - y * 0.5));
    if (i) indices.push(0, i, i + 1);
  }
  return transform(mesh(material, positions, normals, uvs, indices), { rotY, about: [cx, cy, cz] });
}

function wrapLabel(material, tile, cx, cz, radius, y, width, height, { theta = 1.08, ellipse = 1 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [], segments = 10, arc = width / radius;
  for (let row = 0; row < 2; row++) for (let s = 0; s <= segments; s++) {
    const angle = theta + arc * (0.5 - s / segments), c = Math.cos(angle), sn = Math.sin(angle);
    positions.push(cx + radius * c * ellipse, y + (row - 0.5) * height, cz + radius * sn);
    normals.push(c, 0, sn); uvs.push(...tileUV(tile, s / segments, 1 - row));
  }
  for (let s = 0; s < segments; s++) indices.push(s, s + 1, s + segments + 2, s, s + segments + 2, s + segments + 1);
  return mesh(material, positions, normals, uvs, indices);
}

async function neutral(recipe, base) {
  const texture = await recipe;
  return { mime: 'image/png', data: await sharp(texture.data).linear(base.map((v) => 255 / v), [0, 0, 0]).png().toBuffer() };
}

async function sharedTextures() {
  const ink = `rgb(${PALETTE.charcoal.join(',')})`, paper = `rgb(${PALETTE.ivory.join(',')})`;
  const texts = ['로켓 단면', '연료 탱크', '산화제 탱크', '분사 노즐', '보조 로켓', '1단 로켓', '2단 로켓', '관찰 모형', '과학 탐구실', '위로 올라가요', '연결부', 'ROCKET  ·  SCIENCE', '연료 → 분사', '분리 과정을 관찰해요'];
  const tiles = texts.map((text, i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${paper}"/><rect x="7" y="6" width="242" height="52" rx="9" fill="none" stroke="${ink}" stroke-opacity=".30" stroke-width="2"/><text x="128" y="40" fill="${ink}" font-family="WenQuanYi Zen Hei" font-size="${text.length > 10 ? 22 : 29}" font-weight="600" text-anchor="middle">${text}</text></g>`;
  }).join('');
  // A 4:1 atlas cell is compressed onto a square dial: pre-stretch the artwork.
  const gauges = `<g transform="translate(0,448)"><rect width="256" height="64" fill="${paper}"/><g transform="translate(-384,0) scale(4,1)"><circle cx="128" cy="32" r="27" fill="${paper}" stroke="${ink}" stroke-width="4"/><path d="M109 32a19 19 0 0 1 38 0M109 29l-5 -2m24 -17v6m23 12l-5 2M128 34l13 -14" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="128" cy="34" r="4" fill="${ink}"/></g></g>`;
  const diagram = `<g transform="translate(256,448)"><rect width="256" height="64" fill="${paper}"/><path d="M30 45V24l8 -14 8 14v21m-22 3h28M90 17h116m-8 -8l10 8 -10 8M90 43h116m-8 -8l10 8 -10 8" stroke="${ink}" fill="none" stroke-width="3"/><text x="148" y="35" fill="${ink}" font-family="WenQuanYi Zen Hei" font-size="14" text-anchor="middle">단면 관찰</text></g>`;
  return [
    await neutral(paintTexture(PALETTE.white, { size: 64, chips: 1, seed: 292 }), PALETTE.white),
    await neutral(metalTexture(PALETTE.steel, { size: 64, seed: 292 }), PALETTE.steel),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles}${gauges}${diagram}</svg>`, 512, 512),
  ];
}

export default async function make(row) {
  const originals = sourceParts(row.short), materials = [], materialMap = new Map();
  const material = (name, color, metallic = 0, texture = 0, shade = 1) => {
    const corrected = color.map((v) => v * (metallic > 0.3 ? 1 - metallic : 1) * shade);
    const key = [...corrected, texture].join(',');
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name, color: [...corrected, 1], texture });
    }
    return materialMap.get(key);
  };
  const originalMat = (part, name, shade = 1) => material(name, part.color, part.metallic, part.metallic > 0.3 ? 1 : 0, shade);
  const LABEL = materials.length; materials.push({ name: 'Shared Korean exhibit labels and dials', texture: 2 });
  const base = originals.find((p) => p.min[1] < 0.001), BASE = originalMat(base, 'Original variant plinth enamel');
  const silver = originals.find((p) => p.originalMaterial === 1 && p.color[0] > 0.1), METAL = originalMat(silver, 'Original grey support metal');
  const DARK = material('Small recessed screw slots', PALETTE.charcoal.map((v) => v / 255 * 0.28), 0, 1);
  const baseTop = base.max[1];
  roundedBox(BASE, 0, baseTop / 2, 0, base.size[0], baseTop, base.size[2], 0.009, { seg: 2, res: 2 });
  label(LABEL, row.short.endsWith('003') ? 13 : 0, 0, baseTop + 0.0008, 0.235, 0.344, 0.085, 'up');
  label(LABEL, 8, -0.255, baseTop + 0.0008, -0.245, 0.18, 0.045, 'up');
  label(LABEL, 11, 0.255, baseTop + 0.0008, -0.245, 0.17, 0.04, 'up');
  for (const x of [-0.35, 0.35]) for (const z of [-0.29, 0.29]) {
    cylinder(METAL, x, baseTop + 0.001, z, 0.007, 0.003, { seg: 8, res: 2 });
    const slot = decal(DARK, x, baseTop + 0.0026, z, 0.007, 0.0014, 'up');
    transform(slot, { rotY: 35, about: [x, baseTop, z] });
  }

  const shells = originals.filter((p) => p.originalMaterial === 2 && p.color[0] > 0.99);
  const tanks = originals.filter((p) => p.originalMaterial === 2 && p.size[1] > 0.22 && p.size[1] < 0.25);
  for (const p of shells) {
    const mat = originalMat(p, 'Original ivory cutaway shell'), seam = originalMat(p, 'Ivory shell joints', 0.94);
    const [cx, , cz] = p.center, r = p.size[2] / 2, inner = r * 0.85, y0 = p.min[1], y1 = p.max[1], b = 0.002;
    lathe(mat, cx, cz, [[inner, y0], [r - b, y0], [r, y0 + b], [r, y1 - b], [r - b, y1], [inner, y1], [inner, y0]], { segments: 30, start: Math.PI / 2, end: TAU, capCut: true });
    for (const y of [y0 + 0.024, y1 - 0.024]) band(seam, cx, cz, r - 0.0005, y, 0.006, { start: Math.PI / 2, end: TAU, segments: 20 });
    for (const y of [y0 + 0.06, (y0 + y1) / 2, y1 - 0.06]) {
      cylinder(METAL, cx - inner * 0.03, y, cz + (r + inner) / 2, 0.0038, 0.002, { axis: 'x', seg: 6, res: 2 });
      cylinder(METAL, cx + (r + inner) / 2, y, cz + 0.001, 0.0038, 0.002, { axis: 'z', seg: 6, res: 2 });
    }
    wrapLabel(LABEL, row.short.endsWith('003') ? (cx < 0 ? 5 : 6) : 7, cx, cz, r + 0.0008, y1 - 0.09, 0.10, 0.028, { theta: Math.PI * 1.4 });
    wrapLabel(LABEL, 15, cx, cz, r + 0.0008, (y0 + y1) / 2 + 0.018, r * 0.95, 0.032, { theta: Math.PI * 1.28 });
    wrapLabel(LABEL, 12, cx, cz, r + 0.0008, (y0 + y1) / 2 - 0.025, r * 0.88, 0.026, { theta: Math.PI * 1.28 });
    // Short graduations follow both cut edges; they stay inside the ivory rim.
    for (let i = 1; i < 8; i++) {
      const y = y0 + (y1 - y0) * i / 8, length = i % 2 ? 0.006 : 0.011;
      decal(DARK, cx + 0.0011, y, cz + r - 0.009, length, 0.0012, '+x');
      decal(DARK, cx + r - 0.009, y, cz + 0.0011, length, 0.0012, '+z');
    }
  }

  for (const p of tanks) {
    const mat = originalMat(p, p.color[0] > 0.5 ? 'Original orange oxidizer tank' : 'Original turquoise fuel tank');
    const strap = originalMat(p, 'Tank retaining straps in matching enamel', 0.94), [cx, , cz] = p.center;
    const r = p.size[2] / 2, ellipse = p.size[0] / p.size[2], y0 = p.min[1], y1 = p.max[1], b = 0.004;
    lathe(mat, cx, cz, [[0, y0], [r - b, y0], [r - 0.001, y0 + 0.001], [r, y0 + b], [r, y1 - b], [r - 0.001, y1 - 0.001], [r - b, y1], [0, y1]], { segments: 20, ellipse });
    const dialAngle = 1.08, nx = Math.cos(dialAngle), nz = Math.sin(dialAngle), rotation = (Math.PI / 2 - dialAngle) * 180 / Math.PI;
    for (const y of [y0 + 0.018, y1 - 0.018]) {
      band(strap, cx, cz, r - 0.0005, y, 0.007, { segments: 16, ellipse });
      const x = cx + nx * (r + 0.001) * ellipse, z = cz + nz * (r + 0.001);
      const screw = cylinder(METAL, x, y, z, 0.0036, 0.003, { axis: 'z', seg: 6, res: 2 });
      transform(screw, { rotY: rotation, about: [x, y, z] });
    }
    wrapLabel(LABEL, p.color[0] > 0.5 ? 2 : 1, cx, cz, r + 0.001, (y0 + y1) / 2 - 0.018, r * 1.5, 0.033, { ellipse });
    const gx = cx + nx * (r + 0.0015) * ellipse, gz = cz + nz * (r + 0.0015), gy = y1 - 0.049;
    const gauge = cylinder(METAL, gx, gy, gz, 0.0125, 0.004, { axis: 'z', seg: 12, res: 2 });
    transform(gauge, { rotY: rotation, about: [gx, gy, gz] });
    dial(LABEL, gx + nx * 0.0021, gy, gz + nz * 0.0021, 0.0117, rotation);
    cylinder(METAL, cx + r * 0.45, y1 - 0.002, cz - r * 0.3, 0.009, 0.007, { seg: 8, res: 2 });
  }

  // Nose cones and booster fairings keep their individual original colours.
  const noses = originals.filter((p) => p.originalMaterial === 0 && p !== base && p.size[1] < 0.3).concat(originals.filter((p) => p.originalMaterial === 2 && p.color[0] > 0.7 && p.color[1] < 0.2));
  for (const p of noses) {
    const mat = originalMat(p, p.originalMaterial === 0 ? 'Original ivory nose fairing' : 'Original coral booster nose');
    const r = p.size[2] / 2, y0 = p.min[1], y1 = p.max[1];
    lathe(mat, p.center[0], p.center[2], [[0, y0], [r - 0.002, y0], [r, y0 + 0.002], [0.0012, y1 - 0.002], [0, y1]], { segments: 24 });
    band(mat, p.center[0], p.center[2], r - 0.0014, y0 + 0.005, 0.007, { segments: 20 });
  }

  for (const p of originals.filter((p) => p.originalMaterial === 0 && p !== base && p.size[1] > 0.3)) {
    const mat = originalMat(p, 'Original ivory side booster'), r = p.size[2] / 2, y0 = p.min[1], y1 = p.max[1];
    lathe(mat, p.center[0], p.center[2], [[0, y0], [r - 0.003, y0], [r, y0 + 0.003], [r, y1 - 0.002], [r - 0.002, y1], [0, y1]], { segments: 20 });
    for (const y of [y0 + 0.09, y1 - 0.08]) band(mat, p.center[0], p.center[2], r - 0.0006, y, 0.006, { segments: 16 });
    wrapLabel(LABEL, 4, p.center[0], p.center[2], r + 0.0008, y0 + p.size[1] * 0.65, 0.095, 0.026);
  }

  for (const p of originals.filter((p) => p.originalMaterial === 1)) {
    const mat = originalMat(p, p.color[0] < 0.1 ? 'Original dark blue engine metal' : 'Original grey mounting hardware');
    const [cx, cy, cz] = p.center;
    if (p.color[0] < 0.1) {
      const r = p.size[2] / 2, y0 = p.min[1], y1 = p.max[1], ellipse = p.size[0] / p.size[2];
      lathe(mat, cx, cz, [[r * 0.72, y0], [r, y0], [r, y0 + 0.005], [r * 0.55, y1 - 0.004], [r * 0.54, y1], [r * 0.40, y1], [r * 0.44, y1 - 0.009], [r * 0.71, y0 + 0.009], [r * 0.72, y0]], { segments: 24, ellipse });
      for (const t of [0.22, 0.43, 0.64, 0.85]) band(mat, cx, cz, r * (1 - t * 0.45) - 0.001, y0 + p.size[1] * t, 0.004, { segments: 16, ellipse });
      for (const angle of [Math.PI, Math.PI * 1.5, TAU]) {
        const rr = 0.094, support = cylinder(mat, cx + Math.cos(angle) * rr, y1 - 0.013, cz + Math.sin(angle) * rr, 0.005, 0.065, { axis: 'x', seg: 6, res: 2 });
        transform(support, { rotY: -angle * 180 / Math.PI, about: [cx + Math.cos(angle) * rr, y1 - 0.013, cz + Math.sin(angle) * rr] });
      }
    } else if (p.size[0] > p.size[1] * 2) {
      // The booster tie is two original arms meeting at the main body.
      const joins = [...new Set(p.points.filter((_, i) => i % 3 === 0))].sort((a, b) => a - b);
      for (let i = 0; i < joins.length - 1; i++) roundedBox(mat, (joins[i] + joins[i + 1]) / 2, cy, cz, joins[i + 1] - joins[i], p.size[1], p.size[2], 0.004, small);
    } else {
      const r = p.size[2] / 2, ellipse = p.size[0] / p.size[2], y0 = p.min[1], y1 = p.max[1];
      const squarePost = p.points.length === 108;
      const levels = [...new Set(p.points.filter((_, i) => i % 3 === 1))].sort((a, b) => a - b);
      if (squarePost) roundedBox(mat, cx, cy, cz, ...p.size, 0.002, small);
      else for (let j = 0; j < levels.length - 1; j++) {
        const lo = levels[j], hi = levels[j + 1];
        let intervalRadius = r;
        if (levels.length > 2) {
          // Read the stepped mounting spindle from its original side triangles,
          // keeping the narrow upper peg separate from the wider lower socket.
          intervalRadius = 0;
          for (let i = 0; i < p.points.length; i += 9) {
            const triangle = [p.points.slice(i, i + 3), p.points.slice(i + 3, i + 6), p.points.slice(i + 6, i + 9)];
            if (Math.abs(Math.min(...triangle.map((v) => v[1])) - lo) < 1e-6 && Math.abs(Math.max(...triangle.map((v) => v[1])) - hi) < 1e-6) {
              intervalRadius = Math.max(intervalRadius, ...triangle.map((v) => Math.hypot(v[0] - cx, v[2] - cz)));
            }
          }
        }
        const bevel = Math.min(0.001, intervalRadius * 0.12);
        lathe(mat, cx, cz, [[0, lo], [intervalRadius - bevel, lo], [intervalRadius, lo + 0.001], [intervalRadius, hi - 0.001], [intervalRadius - bevel, hi], [0, hi]], { segments: p.size[0] < 0.03 ? 8 : 12, ellipse });
      }
      if (y0 < 0.2) {
        // Close the original separated-stage display's gaps beneath its posts.
        if (y0 > baseTop + 0.002) {
          if (squarePost) roundedBox(mat, cx, (baseTop + y0) / 2, cz, p.size[0], y0 - baseTop + 0.001, p.size[2], 0.002, small);
          else cylinder(mat, cx, (baseTop + y0) / 2, cz, r, y0 - baseTop + 0.001, { seg: 8, res: 2 });
        }
        cylinder(mat, cx, baseTop + 0.003, cz, r + 0.008, 0.006, { seg: 12, res: 2 });
      } else {
        for (const y of [y0 + 0.035, y1 - 0.035]) band(mat, cx, cz, r + 0.0008, y, 0.009, { segments: 8, ellipse });
      }
    }
  }

  // The first variant's three thin triangular fins retain their radial layout.
  for (const p of originals.filter((p) => p.originalMaterial === 2 && p.size[1] > 0.20 && p.size[1] < 0.22)) {
    const mat = originalMat(p, 'Original turquoise stabilizing fins'), unique = new Map();
    for (let i = 0; i < p.points.length; i += 3) {
      const v = p.points.slice(i, i + 3); unique.set(v.map((n) => n.toFixed(5)).join(','), v);
    }
    const tri = [...unique.values()].slice(0, 3), positions = [], normals = [], uvs = [], indices = [];
    const dx = tri[1][0] - tri[0][0], dz = tri[1][2] - tri[0][2], length = Math.hypot(dx, dz), normal = [-dz / length, 0, dx / length];
    for (const sign of [-1, 1]) for (const v of tri) {
      positions.push(...v.map((n, k) => n + normal[k] * sign * 0.0015)); normals.push(...normal.map((n) => n * sign)); uvs.push(v[0] * 2, v[1] * 2);
    }
    indices.push(0, 2, 1, 3, 4, 5);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; indices.push(i, j, j + 3, i, j + 3, i + 3); }
    mesh(mat, positions, normals, uvs, indices);
  }

  // Preserve the original arrangement, then correct only source rounding to
  // achieve the exact catalog footprint and height, including the shorter #3.
  const height = Math.max(...originals.map((p) => p.max[1]));
  const scale = [row.w / base.size[0], row.h / height, row.d / base.size[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] *= scale[i % 3];
    part.box = bounds(part.positions);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Rocket bundle geometry budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.08 } };
}
