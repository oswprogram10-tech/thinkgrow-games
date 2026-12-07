import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allParts, box, cylinder, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { PATCH, roverTextures } from './_bundle-prp286-textures.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const key = (values) => values.map((v) => v.toFixed(5)).join(',');
const rgbKey = (values) => values.map(Math.round).join(',');
const width = (p, k) => p.box.max[k] - p.box.min[k];
const at = (p, k) => (p.box.min[k] + p.box.max[k]) / 2;
const isColour = (p, rgb) => p.rgb.every((v, k) => Math.abs(v - rgb[k]) < 2);
const bounds = (P) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
};

export function parseGlb(file) {
  const data = readFileSync(file);
  let json, binary;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), kind = data.readUInt32LE(offset + 4), start = offset + 8;
    if (kind === 0x4e4f534a) json = JSON.parse(data.subarray(start, start + length).toString().trim());
    if (kind === 0x004e4942) binary = data.subarray(start, start + length);
    offset = start + length;
  }
  if (!json || !binary) throw new Error(`Invalid source GLB: ${file}`);
  return { json, binary, bytes: data.length };
}

export function readAccessor(gltf, binary, index) {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const arity = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 })[a.type];
  const bytes = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
  const method = ({ 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' })[a.componentType];
  const stride = view.byteStride || arity * bytes, base = (view.byteOffset || 0) + (a.byteOffset || 0), values = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < arity; k++) {
    let value = binary[method](base + i * stride + k * bytes);
    if (a.normalized && a.componentType === 5121) value /= 255;
    if (a.normalized && a.componentType === 5123) value /= 65535;
    values.push(value);
  }
  return { values, count: a.count, arity };
}

// These source GLBs are triangle soup: adjacent triangles do not share indices.
// Weld by position AND source colour to recover each actual original part, then
// keep hard normals when deduplicating its render vertices.
export function sourceComponents(short) {
  const { json, binary } = parseGlb(join(ORIGINALS, `${short}.glb`));
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const pos = readAccessor(json, binary, primitive.attributes.POSITION).values;
    const normal = readAccessor(json, binary, primitive.attributes.NORMAL).values;
    const colours = readAccessor(json, binary, primitive.attributes.COLOR_0);
    const indices = readAccessor(json, binary, primitive.indices).values;
    const sourceMaterial = json.materials[primitive.material], pbr = sourceMaterial.pbrMetallicRoughness;
    const vertexRGB = (i) => colours.values.slice(i * colours.arity, i * colours.arity + 3).map((v, k) => v * 255 * (pbr.baseColorFactor?.[k] ?? 1));
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i);
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const firstFace = new Map();
    for (let face = 0; face < parent.length; face++) for (let q = 0; q < 3; q++) {
      const vertex = indices[face * 3 + q], vertexKey = `${rgbKey(vertexRGB(vertex))}:${key(pos.slice(vertex * 3, vertex * 3 + 3))}`;
      if (firstFace.has(vertexKey)) parent[root(face)] = root(firstFace.get(vertexKey)); else firstFace.set(vertexKey, face);
    }
    const groups = new Map();
    for (let face = 0; face < parent.length; face++) {
      const groupKey = root(face);
      if (!groups.has(groupKey)) groups.set(groupKey, {
        rgb: vertexRGB(indices[face * 3]), sourceMaterial: primitive.material,
        metallic: pbr.metallicFactor ?? 1, sourceName: sourceMaterial.name,
        positions: [], normals: [], uvs: [], indices: [], vertices: new Map(),
      });
      const part = groups.get(groupKey);
      for (let q = 0; q < 3; q++) {
        const vertex = indices[face * 3 + q], P = pos.slice(vertex * 3, vertex * 3 + 3), N = normal.slice(vertex * 3, vertex * 3 + 3);
        const vertexKey = key([...P, ...N]);
        if (!part.vertices.has(vertexKey)) {
          part.vertices.set(vertexKey, part.vertices.size);
          part.positions.push(...P); part.normals.push(...N); part.uvs.push(P[0], P[2]);
        }
        part.indices.push(part.vertices.get(vertexKey));
      }
    }
    for (const part of groups.values()) {
      part.box = bounds(part.positions); delete part.vertices;
      components.push(part);
    }
  }
  return { json, components };
}

function croppedDecal(material, patch, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (patch[0] + part.uvs[i] * patch[2]) / 512;
    part.uvs[i + 1] = (patch[1] + part.uvs[i + 1] * patch[3]) / 512;
  }
  return part;
}

// A clipped circular decal for hubs and lenses; square stickers would repaint
// the surrounding tire or camera housing.
function disc(material, patch, cx, cy, cz, radius, facing, seg = 20) {
  const frame = facing === '+z' ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : facing === '+x' ? [[0, 0, -1], [0, 1, 0], [1, 0, 0]] : [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
  const P = [cx, cy, cz], N = [...frame[2]], U = [(patch[0] + patch[2] / 2) / 512, (patch[1] + patch[3] / 2) / 512], I = [];
  for (let i = 0; i <= seg; i++) {
    const a = i * 2 * Math.PI / seg, c = Math.cos(a), s = Math.sin(a);
    P.push(...[cx, cy, cz].map((v, k) => v + radius * (frame[0][k] * c + frame[1][k] * s)));
    N.push(...frame[2]); U.push((patch[0] + (c + 1) * patch[2] / 2) / 512, (patch[1] + (1 - s) * patch[3] / 2) / 512);
    if (i) I.push(0, i, i + 1);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

function line(material, from, to, thick = 0.006) {
  const delta = to.map((v, k) => v - from[k]), len = Math.hypot(...delta), mid = from.map((v, k) => (v + to[k]) / 2);
  const part = cylinder(material, ...mid, thick / 2, len, { axis: 'y', seg: 6, res: 1 });
  // First tilt y into the yz plane, then rotate about y into the target direction.
  transform(part, { rotX: Math.acos(Math.max(-1, Math.min(1, delta[1] / len))) * 180 / Math.PI, about: mid });
  transform(part, { rotY: Math.atan2(delta[0], delta[2]) * 180 / Math.PI, about: mid });
  return part;
}

function fitCatalog(row) {
  const parts = allParts(), solids = parts.filter((p) => !p.decal), b = bounds(solids.flatMap((p) => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  const origin = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      part.normals[i + k] /= scale[k];
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const len = Math.hypot(...part.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) part.normals[i + k] /= len || 1;
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const { json, components } = sourceComponents(row.short), materials = [], materialMap = new Map();
  const body = components.find((p) => isColour(p, [255, 239, 188]));
  const wheels = components.filter((p) => isColour(p, [10, 14, 17]));
  const navyParts = components.filter((p) => isColour(p, [9, 18, 32]));
  const panel = navyParts.find((p) => width(p, 1) < 0.04);
  const camera = navyParts.find((p) => p.box.min[1] > 0.65);
  const green = components.find((p) => isColour(p, [55, 121, 80]));
  const mast = components.find((p) => isColour(p, [85, 104, 121]) && width(p, 1) > 0.3 && width(p, 0) > 0.03 && width(p, 0) < 0.05);
  const sensors = components.filter((p) => isColour(p, [42, 154, 159]) && p.box.min[1] > 0.7);
  const metalPart = components.find((p) => isColour(p, [85, 104, 121]));
  const brassPart = components.find((p) => isColour(p, [179, 119, 38]));
  if (!body || wheels.length !== (row.short.endsWith('001') ? 6 : 4)) throw new Error(`Missing original rover parts: ${row.short}`);

  const material = (name, rgb, metallic = 0, texture) => {
    // The runner emits matte nonmetallic materials. Compensate actual source
    // metal only; paint's 0.03 metalness must not wash out its original ivory.
    const factor = metallic > 0.3 ? 1 - metallic : 1;
    const id = materials.length;
    materials.push({ name, color: [...rgb.map((v) => v * factor / 255), 1], ...(texture === undefined ? {} : { texture }) });
    return id;
  };
  for (const part of components) {
    const texture = part.sourceMaterial === 1 ? 1 : isColour(part, [10, 14, 17]) ? undefined : row.short.endsWith('003') && isColour(part, [9, 18, 32]) ? 3 : 0;
    const materialKey = `${part.sourceMaterial}:${rgbKey(part.rgb)}:${texture}`;
    if (!materialMap.has(materialKey)) materialMap.set(materialKey, material(`${part.sourceName} ${rgbKey(part.rgb)}`, part.rgb, part.metallic, texture));
    part.material = materialMap.get(materialKey);
    const axisAlignedBox = part.indices.length === 36 && part.normals.every((n) => Math.abs(n) < 0.0001 || Math.abs(Math.abs(n) - 1) < 0.0001);
    if (axisAlignedBox && Math.min(...[0, 1, 2].map((k) => width(part, k))) < 0.009) {
      // Original 5 mm photovoltaic strips already read as soft, thin seams.
      // Keep their full source widths without spending bevel rings on them.
      box(part.material, at(part, 0), at(part, 1), at(part, 2), width(part, 0), width(part, 1), width(part, 2));
    } else if (axisAlignedBox) {
      const dims = [0, 1, 2].map((k) => width(part, k));
      const r = Math.min(part === body ? 0.012 : isColour(part, [9, 18, 32]) ? 0.008 : 0.004, Math.min(...dims) * 0.22);
      roundedBox(part.material, at(part, 0), at(part, 1), at(part, 2), ...dims, r, { seg: part === body ? 2 : 1, res: 1, uv: 0.22 });
    } else allParts().push({ material: part.material, positions: [...part.positions], normals: [...part.normals], uvs: [...part.uvs], indices: [...part.indices], box: { min: [...part.box.min], max: [...part.box.max] } });
  }
  const atlas = material('Shared rover markings atlas', [255, 255, 255], 0, 2);
  const metal = metalPart.material, brass = brassPart.material;
  const navy = navyParts[0].material;
  const darkRubber = material('Moulded tire tread', wheels[0].rgb.map((v) => v * 1.17));
  const seam = material('Ivory panel edge', body.rgb.map((v) => v * 0.8));
  const subtleSteel = material('Screw recess', metalPart.rgb.map((v) => v * 0.7), metalPart.metallic);
  const cheap = { seg: 1, res: 1 }, smallCylinder = { axis: 'z', seg: 6, res: 1 };
  const mission = PATCH.missions[Number(row.short.slice(-3)) - 1];

  // Ivory hull: a real equipment case, with a separate lid seam, flush hardware,
  // service panels, and a restrained mission sticker on the original +z front.
  const bx = at(body, 0), by = at(body, 1), bz = at(body, 2), top = body.box.max[1];
  const front = body.box.max[2], rear = body.box.min[2], bodyW = width(body, 0), bodyD = width(body, 2);
  croppedDecal(atlas, mission, bx, by + 0.003, front + 0.0004, bodyW * 0.5, 0.074, '+z');
  for (const s of [-1, 1]) {
    const side = s < 0 ? '-x' : '+x', x = s < 0 ? body.box.min[0] : body.box.max[0];
    croppedDecal(atlas, PATCH.service, x + s * 0.0004, by - 0.008, bz - bodyD * 0.06, 0.19, 0.083, side);
    box(seam, x, top - 0.025, bz, 0.001, 0.0015, bodyD - 0.035);
    for (const z of [rear + 0.075, front - 0.075]) {
      roundedBox(body.material, x + s * 0.0008, top - 0.046, z, 0.006, 0.026, 0.018, 0.002, cheap);
      box(subtleSteel, x + s * 0.004, top - 0.046, z, 0.001, 0.008, 0.007);
    }
  }
  box(seam, bx, top - 0.025, front - 0.0002, bodyW - 0.03, 0.0015, 0.001);
  box(seam, bx, top - 0.025, rear + 0.0002, bodyW - 0.03, 0.0015, 0.001);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = bx + sx * bodyW * 0.43, y = by + sy * width(body, 1) * 0.32;
    cylinder(metal, x, y, front - 0.0004, 0.004, 0.0016, smallCylinder);
    box(subtleSteel, x, y, front + 0.0005, 0.004, 0.0008, 0.0004);
  }
  // Rear identification and a small recessed handle do not turn the rear into
  // another camera/front end.
  croppedDecal(atlas, mission, bx + bodyW * 0.2, by - 0.018, rear - 0.0004, 0.15, 0.056, '-z');
  roundedBox(seam, bx - bodyW * 0.22, by + 0.008, rear, 0.09, 0.024, 0.002, 0.004, cheap);
  roundedBox(body.material, bx - bodyW * 0.22, by + 0.011, rear - 0.001, 0.066, 0.01, 0.008, 0.003, cheap);

  // Retain every original tire, hub and angled brass suspension link. Treads are
  // sunk slightly into the original wheel envelope; ground clearance is intact.
  const hubs = components.filter((p) => isColour(p, [85, 104, 121]) && p.box.min[1] < 0.08 && width(p, 0) > 0.07);
  for (const wheel of wheels) {
    const cx = at(wheel, 0), cy = at(wheel, 1), cz = at(wheel, 2), radius = width(wheel, 1) * 0.483;
    for (let i = 0; i < 10; i++) {
      const a = i * 2 * Math.PI / 10;
      const lug = box(darkRubber, cx, cy + Math.cos(a) * radius, cz + Math.sin(a) * radius, width(wheel, 0) * 0.82, 0.007, 0.025);
      transform(lug, { rotX: a * 180 / Math.PI, about: [cx, cy + Math.cos(a) * radius, cz + Math.sin(a) * radius] });
      const tread = croppedDecal(atlas, PATCH.tread, cx, cy + Math.cos(a) * radius + 0.0036, cz + Math.sin(a) * radius, width(wheel, 0) * 0.8, 0.023, 'up');
      transform(tread, { rotX: a * 180 / Math.PI, about: [cx, cy + Math.cos(a) * radius, cz + Math.sin(a) * radius] });
    }
    const hub = hubs.find((p) => Math.abs(at(p, 0) - cx) < 0.005 && Math.abs(at(p, 2) - cz) < 0.005);
    if (hub) {
      const s = cx < bx ? -1 : 1, x = s < 0 ? hub.box.min[0] : hub.box.max[0];
      disc(atlas, PATCH.hub, x + s * 0.0002, cy, cz, width(hub, 1) * 0.48, s < 0 ? '-x' : '+x');
    }
  }

  if (panel) {
    // Short ivory mounting blocks bridge the source panel's deliberate gap
    // above the deck without changing its position or its dark navy face.
    const gap = panel.box.min[1] - top;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      roundedBox(body.material, at(panel, 0) + sx * width(panel, 0) * 0.37, top + gap / 2, at(panel, 2) + sz * width(panel, 2) * 0.35, 0.023, gap + 0.002, 0.026, 0.003, cheap);
    }
    croppedDecal(atlas, PATCH.solar, at(panel, 0), panel.box.max[1] + 0.0002, at(panel, 2), width(panel, 0) - 0.021, width(panel, 2) - 0.021, 'up');
    // Preserve the five thick original silver strips and transverse teal bus.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = at(panel, 0) + sx * (width(panel, 0) / 2 - 0.017), z = at(panel, 2) + sz * (width(panel, 2) / 2 - 0.017);
      cylinder(metal, x, panel.box.max[1] + 0.001, z, 0.004, 0.002, { axis: 'y', seg: 6, res: 1 });
    }
    // A short attached lead exits the panel and joins the mast foot.
    const pz = panel.box.max[2] + 0.008;
    line(navy, [bx + 0.05, top + 0.006, pz - 0.015], [bx + 0.05, top + 0.006, at(mast, 2)], 0.007);
    line(navy, [bx + 0.05, top + 0.006, at(mast, 2)], [bx, top + 0.006, at(mast, 2)], 0.007);
  }

  if (mast && camera) {
    // Keep the measured 37 mm mast; collars and its cable are additions.
    cylinder(metal, at(mast, 0), top + 0.009, at(mast, 2), width(mast, 0) * 0.67, 0.022, { axis: 'y', seg: 10, res: 1 });
    for (const fraction of [0.23, 0.76]) cylinder(metal, at(mast, 0), mast.box.min[1] + width(mast, 1) * fraction, at(mast, 2), width(mast, 0) * 0.59, 0.007, { axis: 'y', seg: 10, res: 1 });
    line(navy, [at(mast, 0), top + 0.006, at(mast, 2) - width(mast, 2) * 0.53], [at(mast, 0), camera.box.min[1] + 0.012, at(mast, 2) - width(mast, 2) * 0.53], 0.004);
    for (const sensor of sensors) disc(atlas, PATCH.lens, at(sensor, 0), at(sensor, 1), sensor.box.max[2] + 0.0002, width(sensor, 1) * 0.46, '+z');
    croppedDecal(atlas, PATCH.camera, at(camera, 0), at(camera, 1), camera.box.min[2] - 0.0003, width(camera, 0) * 0.7, width(camera, 1) * 0.58, '-z');
    for (const side of [-1, 1]) {
      const x = side < 0 ? camera.box.min[0] - 0.0002 : camera.box.max[0] + 0.0002;
      croppedDecal(atlas, PATCH.camera, x, at(camera, 1), at(camera, 2), width(camera, 2) * 0.74, width(camera, 1) * 0.64, side < 0 ? '-x' : '+x');
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) disc(atlas, PATCH.hub, at(camera, 0) + sx * width(camera, 0) * 0.43, at(camera, 1) + sy * width(camera, 1) * 0.33, camera.box.max[2] + 0.0002, 0.0025, '+z', 6);
  }

  if (green) {
    const y = green.box.max[1] - 0.022;
    const greenSeam = material('Original green case lid seam', green.rgb.map((v) => v * 0.76));
    for (const s of [-1, 1]) box(greenSeam, at(green, 0), y, at(green, 2) + s * width(green, 2) * 0.497, width(green, 0) * 0.86, 0.0017, 0.001);
    box(seam, at(green, 0), y - 0.012, green.box.max[2] + 0.0005, 0.022, 0.022, 0.003);
    box(metal, at(green, 0), y - 0.012, green.box.max[2] + 0.002, 0.009, 0.013, 0.002);
    croppedDecal(atlas, mission, at(green, 0), at(green, 1) - 0.013, green.box.max[2] + 0.001, 0.082, 0.031, '+z');
    // Folded handle stays tight to the original green lid.
    for (const s of [-1, 1]) box(green.material, at(green, 0) + s * 0.026, green.box.max[1] + 0.003, at(green, 2), 0.008, 0.008, 0.012);
    roundedBox(green.material, at(green, 0), green.box.max[1] + 0.006, at(green, 2), 0.06, 0.006, 0.01, 0.002, cheap);
    const tool = components.find((p) => isColour(p, [85, 104, 121]) && width(p, 1) > 0.23 && width(p, 1) < 0.25);
    if (tool) for (const yy of [tool.box.min[1] + 0.032, tool.box.max[1] - 0.018]) cylinder(metal, at(tool, 0), yy, at(tool, 2), width(tool, 0) * 0.57, 0.009, { axis: 'y', seg: 8, res: 1 });
  }

  if (row.short.endsWith('003')) {
    const cushion = navyParts.find((p) => width(p, 1) < 0.2), back = navyParts.find((p) => width(p, 1) > 0.2);
    croppedDecal(atlas, PATCH.seat, at(back, 0), at(back, 1), back.box.max[2] + 0.0003, width(back, 0) - 0.018, width(back, 1) - 0.022, '+z');
    croppedDecal(atlas, PATCH.seat, at(cushion, 0), cushion.box.max[1] + 0.0003, at(cushion, 2), width(cushion, 0) - 0.018, width(cushion, 2) - 0.02, 'up');
    const ring = components.find((p) => isColour(p, [85, 104, 121]) && p.indices.length > 600);
    if (ring) {
      const cx = at(ring, 0), cy = at(ring, 1), cz = at(ring, 2);
      cylinder(metal, cx, cy, cz, 0.018, 0.018, { axis: 'z', seg: 12, res: 1 });
      for (const a of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) line(metal, [cx, cy, cz], [cx + Math.cos(a) * 0.088, cy + Math.sin(a) * 0.088, cz], 0.008);
    }
    const column = components.find((p) => isColour(p, [85, 104, 121]) && width(p, 1) > 0.24 && width(p, 1) < 0.25 && width(p, 0) < 0.03);
    if (column) cylinder(metal, at(column, 0), top + 0.018, at(column, 2), 0.015, 0.04, { axis: 'y', seg: 8, res: 1 });
    const posts = components.filter((p) => isColour(p, [179, 119, 38]) && width(p, 1) > 0.4);
    for (const post of posts) for (const y of [post.box.min[1] + 0.025, post.box.max[1] - 0.025]) {
      roundedBox(brass, at(post, 0), y, at(post, 2), width(post, 0) * 1.25, 0.013, width(post, 2) * 1.25, 0.003, cheap);
    }
    const canopy = components.find((p) => isColour(p, [231, 220, 194]));
    const canopyStitch = material('Original ivory canopy stitching', canopy.rgb.map((v) => v * 0.83));
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      box(canopyStitch, canopy.box.min[0] + 0.055 + i * (width(canopy, 0) - 0.11) / 5, canopy.box.max[1] - 0.0003, at(canopy, 2) + side * width(canopy, 2) * 0.4, 0.025, 0.0006, 0.0013);
    }
    // A small route console sits on the original forward deck, below the wheel.
    const y = top + 0.025, z = front - 0.08;
    roundedBox(navy, bx + 0.12, y, z, 0.09, 0.05, 0.032, 0.006, cheap);
    croppedDecal(atlas, PATCH.controls, bx + 0.12, y + 0.001, z + 0.0162, 0.08, 0.035, '+z');
  }

  fitCatalog(row);
  const textures = await roverTextures({
    ivory: body.rgb, navy: navyParts[0].rgb,
    steel: metalPart.rgb, metalFactor: 1 - metalPart.metallic,
    teal: sensors[0]?.rgb ?? PALETTE.teal,
    rubber: wheels[0].rgb,
    neutral: json.materials[0].pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((v) => v * 255),
  });
  return { materials, textures, bake: { strength: 0.08 } };
}
