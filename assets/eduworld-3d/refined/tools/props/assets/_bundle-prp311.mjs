import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, metalTexture, paintTexture, woodTexture } from '../../style.mjs';
import { bounds, cross, dot, originalParts, unit } from './_bundle-prp311-source.mjs';

const add = (a, b) => a.map((x, k) => x + b[k]);
const mul = (a, s) => a.map((x) => x * s);
const OPTIONS = { seg: 1, res: 2, uv: 0.45 };

function place(part, axes, center) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = center[k] + axes.reduce((s, a, j) => s + a[k] * p[j], 0);
      part.normals[i + k] = axes.reduce((s, a, j) => s + a[k] * n[j], 0);
    }
  }
  part.box = bounds(part.positions);
  return part;
}

// Recover a cylinder's actual axis and radial phase from its source vertices.
// The 12-sided base and original pin diameters are retained, including the pin
// that fixes the catalog height. Only the sharp rim receives a small bevel.
function cylinderFrame(source) {
  if (source.faceNormals.length !== 14) return null;
  let axis = source.faceNormals.find((n) => source.faceNormals.every((m) => Math.abs(dot(n, m)) < 1e-5 || Math.abs(dot(n, m)) > 0.99999));
  if (!axis) return null;
  axis = unit(axis);
  if (axis.find((x) => Math.abs(x) > 1e-5) < 0) axis = mul(axis, -1);
  const center = source.center;
  let radial, radius = 0, lo = Infinity, hi = -Infinity;
  for (let i = 0; i < source.positions.length; i += 3) {
    const p = source.positions.slice(i, i + 3).map((x, k) => x - center[k]);
    const t = dot(p, axis), v = p.map((x, k) => x - t * axis[k]), r = Math.hypot(...v);
    lo = Math.min(lo, t); hi = Math.max(hi, t);
    if (r > radius + 1e-6) { radius = r; radial = unit(v); }
  }
  return { center, axis, radial, axes: [radial, axis, unit(cross(radial, axis))], radius, length: hi - lo };
}

function sourceShape(source, material) {
  if (source.obb) {
    const { size, axes, center } = source.obb;
    const thin = Math.min(...size), table = source.id === '0:4';
    const radius = Math.min(table ? 0.007 : 0.004, thin * 0.17);
    return place(roundedBox(material, 0, 0, 0, ...size, radius, OPTIONS), axes, center);
  }
  const frame = cylinderFrame(source);
  if (frame) {
    const bevel = frame.radius < 0.018 || frame.length < 0.006 ? 0 : Math.min(0.0028, frame.radius * 0.12, frame.length * 0.12);
    return place(cylinder(material, 0, 0, 0, frame.radius, frame.length,
      { axis: 'y', seg: 12, bevel, res: 2, uv: 0.3 }), frame.axes, frame.center);
  }
  const part = { ...source, material, positions: [...source.positions], normals: [...source.normals],
    indices: [...source.indices], uvs: [...source.uvs], box: { min: [...source.box.min], max: [...source.box.max] } };
  if (source.id === '2:3' && source.color[0] > 0.78 && source.color[1] < 0.2) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit(part.positions.slice(i, i + 3).map((x, k) => x - source.center[k]));
      part.normals.splice(i, 3, ...n);
    }
  }
  allParts().push(part);
  return part;
}

function shaft(material, a, b, radius, { seg = 8, bevel = 0, caps = true } = {}) {
  const axis = unit(b.map((x, k) => x - a[k])), center = mul(add(a, b), 0.5);
  const tangent = unit(cross(Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0], axis));
  return place(cylinder(material, 0, 0, 0, radius, Math.hypot(...b.map((x, k) => x - a[k])),
    { axis: 'y', seg, bevel, res: 2, caps }), [tangent, axis, unit(cross(tangent, axis))], center);
}

function compact(part, printed = false) {
  const P = [], N = [], U = [], I = [], seen = new Map();
  for (const index of part.indices) {
    const p = part.positions.slice(index * 3, index * 3 + 3), n = part.normals.slice(index * 3, index * 3 + 3);
    const uv = printed ? part.uvs.slice(index * 2, index * 2 + 2) : [p[0] * 2.4 + p[2] * 0.8, p[1] * 2.4 + p[2] * 1.2];
    const key = [...p, ...n, ...uv].map((x) => Math.round(x * 1e7)).join(',');
    if (!seen.has(key)) { seen.set(key, seen.size); P.push(...p); N.push(...n); U.push(...uv); }
    I.push(seen.get(key));
  }
  Object.assign(part, { positions: P, normals: N, uvs: U, indices: I });
}

// Cut the label rectangle out of the edge's flat front face. The label can then
// share that exact plane, keeping the complete GLB at the catalog depth without
// coplanar faces or a sticker protruding beyond its bounds.
function frontLabelOpening(part, cx, cy, width, height) {
  const z = part.box.max[2], flat = new Set();
  for (let i = 0; i < part.positions.length / 3; i++) {
    if (Math.abs(part.positions[i * 3 + 2] - z) < 1e-8 && part.normals[i * 3 + 2] > 0.999999) flat.add(i);
  }
  const x = [...flat].map((i) => part.positions[i * 3]), y = [...flat].map((i) => part.positions[i * 3 + 1]);
  const left = Math.min(...x), right = Math.max(...x), bottom = Math.min(...y), top = Math.max(...y);
  const x0 = cx - width / 2, x1 = cx + width / 2, y0 = cy - height / 2, y1 = cy + height / 2;
  if (x0 <= left || x1 >= right || y0 <= bottom || y1 >= top) throw new Error('Edge label exceeds the flat face');
  const indices = [];
  let removed = 0;
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3);
    if (tri.every((j) => flat.has(j))) removed++;
    else indices.push(...tri);
  }
  if (removed !== 2) throw new Error('Unexpected front edge tessellation');
  for (const [a, b, c, d] of [[left, x0, bottom, top], [x1, right, bottom, top],
    [x0, x1, bottom, y0], [x0, x1, y1, top]]) {
    const base = part.positions.length / 3;
    part.positions.push(a, c, z, b, c, z, b, d, z, a, d, z);
    part.normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
    part.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  part.indices = indices;
  return z;
}

async function labelAtlas() {
  const ink = '#455762', cream = '#fff4d9';
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <g fill="none" stroke="#b08e50" stroke-width="3">
      <rect x="5" y="5" width="502" height="86" rx="10"/>
      <rect x="5" y="101" width="246" height="54" rx="6"/>
      <rect x="261" y="101" width="246" height="54" rx="6"/>
      <rect x="5" y="165" width="502" height="86" rx="10"/>
    </g>
    <g fill="${ink}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="256" y="57" font-size="39">유압식 집게 팔</text>
      <text x="128" y="139" font-size="29">유압 펌프</text>
      <text x="384" y="139" font-size="29">천천히 조작</text>
      <text x="256" y="198" font-size="26">누르면 힘이 전해져요</text>
      <text x="256" y="234" font-size="23">관절과 집게를 관찰해요</text>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const originals = originalParts(row.short), byId = new Map(originals.map((p) => [p.id, p]));
  const materials = [], materialKeys = new Map();
  const materialFor = (source) => {
    const key = `${source.sourceMaterial}/${source.color.join(',')}`;
    if (!materialKeys.has(key)) {
      const metal = source.metallic > 0.3;
      // The runner writes matte, non-metallic materials: retain the apparent
      // original brass/steel rather than allowing their diffuse colour to whiten.
      const color = source.color.map((c, k) => k === 3 ? 1 : c * (metal ? 1 - source.metallic : 1));
      materialKeys.set(key, materials.length);
      materials.push({ name: `Source ${source.sourceMaterial} ${source.color.slice(0, 3).map((x) => x.toFixed(4)).join(' ')}`,
        color, texture: metal ? 1 : (source.id === '0:4' && row.short.endsWith('003') ? 2 : 0) });
    }
    return materialKeys.get(key);
  };
  const rebuilt = new Map();
  for (const source of originals) rebuilt.set(source.id, sourceShape(source, materialFor(source)));
  const M = Object.fromEntries([['frame', '0:6'], ['boom', '0:9'], ['trim', '0:4'], ['ivory', '0:5'],
    ['rubber', '0:0'], ['base', '1:5'], ['brass', '1:6'], ['steel', '1:17'], ['piston', '1:9'],
    ['ink', '2:2']].map(([name, id]) => [name, materialFor(byId.get(id))]));
  M.print = materials.length; materials.push({ name: 'Shared Korean classroom labels', texture: 3 });
  const softBox = (material, center, size, r = 0.002) => roundedBox(material, ...center, ...size, r, OPTIONS);
  const print = (center, width, height, facing, rect) => {
    const p = decal(M.print, ...center, width, height, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
      p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 256;
    }
    return p;
  };
  const screw = (center, axis = 'z', radius = 0.006, sign = 1) => {
    cylinder(M.steel, ...center, radius, 0.0025, { axis, seg: 6, res: 2 });
    if (axis === 'z') decal(M.ink, center[0], center[1], center[2] + sign * 0.0015, radius * 1.25, 0.0014, sign > 0 ? '+z' : '-z');
    else decal(M.ink, center[0], center[1] + 0.0015, center[2], radius * 1.25, 0.0014, 'up');
  };

  // Original pump housing stays at (-.29,.395,.13), almost touching the base.
  // Its lid and shallow seams are the same colour as the original painted case.
  softBox(M.frame, [-0.29, 0.4655, 0.13], [0.208, 0.003, 0.198], 0.001);
  for (const x of [-0.378, -0.202]) for (const z of [0.048, 0.212]) screw([x, 0.468, z], 'y', 0.0045);
  print([-0.29, 0.343, 0.236], 0.133, 0.024, '+z', [0, 96, 256, 64]);
  print([-0.29, 0.404, 0.0244], 0.145, 0.032, '-z', [256, 96, 256, 64]);
  const labelZ = frontLabelOpening(rebuilt.get('0:4'), 0.08, 0.281, 0.30, 0.048);
  print([0.08, 0.281, labelZ], 0.30, 0.048, '+z', [0, 0, 512, 96]);
  print([0.28, 0.3256, 0.185], 0.35, 0.090, 'up', [0, 160, 512, 96]);
  // A narrow lid joint follows the original case perimeter; it never changes
  // the housing's coloured faces or shifts it away from the turntable.
  decal(M.base, -0.29, 0.453, 0.2356, 0.200, 0.0018, '+z');
  decal(M.base, -0.4006, 0.453, 0.13, 0.190, 0.0018, '-x');

  // Fine grip cuts on the existing brass pump cap, not a new enlarged handle.
  const cap = byId.get('1:4');
  const capFaces = cap.faceNormals.filter((n) => Math.abs(n[1]) < 1e-5).filter((_, i) => i % 2 === 0);
  for (const normal of capFaces) {
    const center = add(cap.center, mul(normal, cap.size[0] / 2 * Math.cos(Math.PI / 12) + 0.0003));
    const mark = decal(M.base, 0, 0, 0, 0.0011, 0.020, '+z');
    place(mark, [[normal[2], 0, -normal[0]], [0, 1, 0], normal], center);
  }

  // Pressure scale surrounds, rather than replaces, the source needle and dial.
  const dial = byId.get('2:0');
  for (let i = 0; i < 9; i++) {
    const a = (-220 + i * 32) * Math.PI / 180, n = [Math.cos(a), Math.sin(a), 0];
    const a0 = add(dial.center, mul(n, i % 2 ? 0.035 : 0.032));
    const a1 = add(dial.center, mul(n, 0.040)); a0[2] = a1[2] = 0.2644;
    shaft(M.ink, a0, a1, 0.0008, { seg: 4 });
  }

  // Washer faces and recessed hex fixings stay within each original pivot cap.
  for (const id of ['1:6', '1:7', '1:8', '1:11', '1:12', '1:15', '1:16']) {
    const p = byId.get(id), radius = p.size[0] / 2;
    for (const sign of [-1, 1]) {
      const z = p.center[2] + sign * (p.size[2] / 2 + 0.001);
      cylinder(M.brass, p.center[0], p.center[1], z, radius * 0.67, 0.002, { axis: 'z', seg: 8, res: 2 });
      screw([p.center[0], p.center[1], z + sign * 0.0016], 'z', radius * 0.26, sign);
    }
  }

  // Ram glands and narrow bands make each stepped hydraulic cylinder legible.
  for (const id of ['1:9', '1:13']) {
    const p = byId.get(id), f = cylinderFrame(p);
    for (const end of [-1, 1]) {
      const center = add(f.center, mul(f.axis, end * (f.length / 2 - 0.006)));
      place(cylinder(M.steel, 0, 0, 0, f.radius + 0.001, 0.009,
        { axis: 'y', seg: 12, res: 2 }), f.axes, center);
    }
  }

  // Tread belongs on the inward gripping faces. The outer pad mould seams and
  // small pivot fasteners remain visible from the original front view as well.
  for (const id of ['0:12', '0:13']) {
    const p = byId.get(id);
    const inward = id === '0:12' ? 1 : -1;
    for (const dy of [-0.009, 0, 0.009]) decal(M.base, p.center[0] + inward * (p.size[0] / 2 + 0.0004),
      p.center[1] + dy, p.center[2], 0.034, 0.0014, inward > 0 ? '+x' : '-x');
    decal(M.base, p.center[0], p.center[1] + 0.012, p.box.max[2] + 0.0004, 0.024, 0.0012, '+z');
  }
  for (const id of ['1:17', '1:18', '1:19', '1:20']) {
    const p = byId.get(id); screw([p.center[0], p.center[1], p.box.max[2] + 0.001], 'z', 0.004);
  }

  // Retain both source syringe barrels and their orange handles; graduations
  // are printed on their existing front faces without changing their outlines.
  if (row.short.endsWith('003')) for (const id of ['2:3', '2:4']) {
    const p = byId.get(id);
    for (let k = 0; k < 6; k++) decal(M.ink, p.center[0] + 0.006, p.box.min[1] + 0.025 + k * 0.015,
      p.box.max[2] + 0.0005, k % 2 ? 0.009 : 0.014, 0.0014, '+z');
  }

  // Leg fixing heads and the mould seam on each broad rubber foot.
  for (const source of originals.filter((p) => /^0:[0-3]$/.test(p.id))) {
    const sign = Math.sign(source.center[2]);
    decal(M.base, source.center[0], 0.044, source.center[2] + sign * 0.0426,
      0.064, 0.0018, sign > 0 ? '+z' : '-z');
    screw([source.center[0], 0.227, source.center[2] + sign * 0.023], 'z', 0.005, sign);
  }

  // Remove duplicate vertices after shaping. Neutral paint/metal/wood recipes
  // are tinted by each source's own exact colour; all four images are reused.
  for (const part of allParts()) compact(part, part.material === M.print);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the bundle budget`);
  return {
    materials,
    textures: [
      await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 311 }),
      await metalTexture([255, 255, 255], { size: 128, seed: 311 }),
      await woodTexture({ base: [255, 255, 255], grain: 0.035 }, { size: 128, marks: false, seed: 311 }),
      await labelAtlas(),
    ],
    bake: { strength: 0.02 },
  };
}
