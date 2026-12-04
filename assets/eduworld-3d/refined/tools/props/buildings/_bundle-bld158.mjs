import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const wallBase = [242, 234, 214], roofBase = [110, 130, 140];
const rgb = c => c.map(v => v / 255);
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const lin = v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const tint = (target, base) => [...target.map((v, i) => lin(v) / lin(base[i])), 1];
const around = (n, digits = 3) => Number(n.toFixed(digits));

const SETS = {
  '06': {
    A: { wall: [234, 219, 181], roof: [76, 105, 112], frame: [98, 76, 55], gold: [193, 141, 60], door: [29, 91, 79], sign: [47, 100, 98], paper: [248, 235, 199], trim: [249, 235, 204], pot: [183, 107, 75] },
    B: { wall: [190, 218, 201], roof: [62, 83, 111], frame: [68, 88, 98], gold: [214, 151, 62], door: [32, 74, 99], sign: [48, 75, 105], paper: [226, 237, 215], trim: [235, 238, 217], pot: [204, 121, 91] },
  },
  '07': {
    A: { wall: [235, 214, 163], roof: [79, 103, 127], frame: [95, 78, 53], gold: [199, 143, 55], door: [29, 87, 91], sign: [63, 111, 125], paper: [249, 236, 195], trim: [248, 232, 190], pot: [185, 105, 75] },
    B: { wall: [230, 190, 164], roof: [76, 105, 84], frame: [91, 67, 59], gold: [208, 125, 74], door: [75, 69, 107], sign: [113, 73, 63], paper: [247, 222, 200], trim: [242, 224, 202], pot: [179, 99, 89] },
  },
};

const SOURCE_COLORS = {
  wall: '242,222,181,255', foundation: '147,133,105,255',
  roof: '31,45,51,255', roofEdge: '30,44,50,255',
  originalDoor: '35,67,58,255', timber: '157,103,42,255', ochre: '168,112,37,255',
};

function readGlb(row) {
  const file = readFileSync(`${ORIGINALS}/${row.short}.glb`);
  let offset = 12, json, binary;
  while (offset < file.length) {
    const length = file.readUInt32LE(offset), type = file.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(file.subarray(offset + 8, offset + 8 + length).toString());
    if (type === 0x004e4942) binary = file.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  if (!json || !binary) throw new Error(`Could not read original GLB for ${row.short}`);
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const componentBytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const componentRead = { 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], c = components[a.type], bytes = componentBytes[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || c * bytes;
    const dv = new DataView(binary.buffer, binary.byteOffset + start, view.byteLength - (a.byteOffset || 0));
    const result = new Array(a.count * c), read = componentRead[a.componentType];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < c; k++) {
      result[i * c + k] = dv[read](i * stride + k * bytes, true);
    }
    return { values: result, count: a.count, components: c, type: a.type };
  }

  const sourceBounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const primitive of json.meshes.flatMap(mesh => mesh.primitives)) {
    const positions = accessor(primitive.attributes.POSITION).values;
    for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
      sourceBounds.min[k] = Math.min(sourceBounds.min[k], positions[i + k]);
      sourceBounds.max[k] = Math.max(sourceBounds.max[k], positions[i + k]);
    }
  }
  const target = [row.w, row.h, row.d], scales = [0, 1, 2].map(k => target[k] / (sourceBounds.max[k] - sourceBounds.min[k]));

  const sourceWall = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  const roofTriangles = [], pending = new Map();
  const classFor = (sourceMat, colorKey, centerY) => {
    if (sourceMat === 0) return colorKey === SOURCE_COLORS.foundation ? 'foundation' : 'wall';
    if (colorKey === SOURCE_COLORS.roof) return centerY < 2.0 ? 'shutter' : 'roof';
    if (colorKey === SOURCE_COLORS.roofEdge) return 'roofEdge';
    if (colorKey === SOURCE_COLORS.originalDoor) return 'originalDoor';
    if (colorKey === SOURCE_COLORS.timber) return 'timber';
    if (colorKey === SOURCE_COLORS.ochre) return 'ochre';
    throw new Error(`Unexpected original colour ${colorKey} in ${row.short}`);
  };

  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const position = accessor(primitive.attributes.POSITION), normal = accessor(primitive.attributes.NORMAL);
    for (let i = 0; i < position.values.length; i += 3) {
      position.values[i] = (position.values[i] - (sourceBounds.min[0] + sourceBounds.max[0]) / 2) * scales[0];
      position.values[i + 1] = (position.values[i + 1] - sourceBounds.min[1]) * scales[1];
      position.values[i + 2] = (position.values[i + 2] - (sourceBounds.min[2] + sourceBounds.max[2]) / 2) * scales[2];
    }
    const color = primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? Array.from({ length: position.count }, (_, i) => i) : accessor(primitive.indices).values;
    for (let t = 0; t + 2 < indices.length; t += 3) {
      const ids = indices.slice(t, t + 3), cy = ids.reduce((sum, id) => sum + position.values[id * 3 + 1], 0) / 3;
      const rgba = color ? Array.from(color.values.slice(ids[0] * 4, ids[0] * 4 + 4), v => Math.round(v * 255)) : [255, 255, 255, 255];
      const colorKey = rgba.join(','), category = classFor(primitive.material, colorKey, cy);
      const key = `${primitive.material}:${category}`;
      let group = pending.get(key);
      if (!group) { group = { category, positions: [], normals: [], uvs: [], indices: [], remap: new Map() }; pending.set(key, group); }
      const out = ids.map(id => {
        if (group.remap.has(id)) return group.remap.get(id);
        const n = group.positions.length / 3, x = position.values[id * 3], y = position.values[id * 3 + 1], z = position.values[id * 3 + 2];
        const nx = normal.values[id * 3], ny = normal.values[id * 3 + 1], nz = normal.values[id * 3 + 2];
        group.positions.push(x, y, z); group.normals.push(nx, ny, nz);
        if (Math.abs(ny) > 0.55) group.uvs.push(x / 1.4, z / 1.4);
        else if (Math.abs(nx) > 0.55) group.uvs.push(z / 1.4, y / 1.4);
        else group.uvs.push(x / 1.4, y / 1.4);
        group.remap.set(id, n);
        if (category === 'wall') for (let a = 0; a < 3; a++) {
          sourceWall.min[a] = Math.min(sourceWall.min[a], [x, y, z][a]);
          sourceWall.max[a] = Math.max(sourceWall.max[a], [x, y, z][a]);
        }
        return n;
      });
      group.indices.push(...out);
      if (category === 'roof') roofTriangles.push(ids.map(id => [0, 1, 2].map(k => position.values[id * 3 + k])));
    }
  }
  const materialFor = { wall: 0, foundation: 1, roof: 2, roofEdge: 3, shutter: 7, originalDoor: 6, timber: 4, ochre: 5 };
  for (const group of pending.values()) {
    const Pts = group.positions, min = [0, 1, 2].map(k => Math.min(...Pts.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...Pts.filter((_, i) => i % 3 === k)));
    allParts().push({ material: materialFor[group.category], positions: Pts, normals: group.normals, uvs: group.uvs,
      indices: group.indices, box: { min, max } });
  }
  return { wallFront: sourceWall.max[2], wallBack: sourceWall.min[2], roofTriangles };
}

function roofHeight(triangles, x, z, fallback) {
  let highest = -Infinity;
  for (const [a, b, c] of triangles) {
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-8) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) highest = Math.max(highest, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return Number.isFinite(highest) ? highest : fallback;
}

function artDecal(material, x, y, z, w, h, facing, cell) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, sw, sh] = cell;
  part.uvs = [u / 512, (v + sh) / 256, (u + sw) / 512, (v + sh) / 256,
    (u + sw) / 512, v / 256, u / 512, v / 256];
  return part;
}

function signAtlas(family, variant, c) {
  const inspection = family === '06';
  const title = inspection ? '항만 화물검사창고' : '컨테이너 화물집하장';
  const subtitle = inspection
    ? (variant === 'B' ? '확장 검사동 · 통관 · 안전 확인' : '항만 검수 · 접수 · 안전 확인')
    : (variant === 'B' ? '확장 집하동 · 컨테이너 접수' : '마을 항만 화물 접수 · 집하');
  const leftWindow = `<rect x="2" y="2" width="124" height="100" rx="5" fill="#c5e0e6" stroke="${hex(c.trim)}" stroke-width="4"/><path d="M10 18L66 3M30 44L94 4" stroke="#ffffff" stroke-width="6" opacity=".42"/><rect x="11" y="51" width="106" height="9" fill="${hex(c.frame)}"/><rect x="15" y="27" width="28" height="23" rx="2" fill="${hex(c.gold)}"/><rect x="48" y="30" width="25" height="20" rx="2" fill="${hex(c.paper)}"/><rect x="80" y="24" width="31" height="26" rx="2" fill="${hex(c.door)}"/><path d="M16 68H113M22 76H108" stroke="${hex(c.frame)}" stroke-width="5"/><text x="64" y="94" text-anchor="middle" font-size="14" fill="${hex(c.sign)}">${inspection ? '검수 대기 화물' : '분류된 화물 상자'}</text>`;
  const rightWindow = `<rect x="2" y="2" width="124" height="100" rx="5" fill="#c5e0e6" stroke="${hex(c.trim)}" stroke-width="4"/><path d="M12 18L72 3M39 43L110 8" stroke="#ffffff" stroke-width="6" opacity=".40"/><rect x="13" y="27" width="100" height="33" fill="#e8dfc4"/><path d="M18 37H108M18 50H108" stroke="${hex(c.frame)}" stroke-width="4"/><rect x="22" y="32" width="18" height="16" fill="${hex(c.door)}"/><rect x="46" y="34" width="21" height="14" fill="${hex(c.gold)}"/><rect x="75" y="31" width="28" height="18" fill="${hex(c.pot)}"/><rect x="12" y="63" width="104" height="7" fill="${hex(c.frame)}"/><text x="64" y="91" text-anchor="middle" font-size="13" fill="${hex(c.sign)}">${inspection ? '안전 검사 진행중' : '입고 · 분류 · 출고'}</text>`;
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei,sans-serif">
    <rect width="512" height="256" fill="${hex(c.paper)}"/>
    <rect x="4" y="4" width="504" height="112" rx="13" fill="${hex(c.sign)}" stroke="${hex(c.gold)}" stroke-width="6"/>
    <rect x="13" y="13" width="486" height="94" rx="9" fill="none" stroke="${hex(c.trim)}" stroke-width="2"/>
    <path d="M29 25V95M483 25V95" stroke="${hex(c.gold)}" stroke-width="4"/>
    <text x="256" y="65" text-anchor="middle" font-size="35" font-weight="bold" fill="${hex(c.trim)}">${title}</text>
    <text x="256" y="95" text-anchor="middle" font-size="18" fill="${hex(c.paper)}">${subtitle}</text>
    <g transform="translate(0 128)">${leftWindow}</g><g transform="translate(132 128)">${rightWindow}</g>
    <rect x="266" y="130" width="116" height="48" rx="7" fill="${hex(c.trim)}" stroke="${hex(c.sign)}" stroke-width="4"/><text x="324" y="161" text-anchor="middle" font-size="19" font-weight="bold" fill="${hex(c.sign)}">영업중</text>
    <rect x="392" y="130" width="112" height="48" rx="6" fill="${hex(c.sign)}" stroke="${hex(c.gold)}" stroke-width="3"/><text x="448" y="161" text-anchor="middle" font-size="22" font-weight="bold" fill="${hex(c.trim)}">${inspection ? '06-14' : '07-14'}</text>
    <rect x="4" y="188" width="252" height="62" rx="7" fill="${hex(c.trim)}" stroke="${hex(c.sign)}" stroke-width="3"/><text x="130" y="214" text-anchor="middle" font-size="17" fill="${hex(c.sign)}">${inspection ? '보호구 착용 · 안전 우선' : '화물 분류 · 정확한 인계'}</text><text x="130" y="237" text-anchor="middle" font-size="13" fill="${hex(c.frame)}">${inspection ? '검사 구역 안내' : '반입 화물 확인'}</text>
    <rect x="264" y="188" width="244" height="62" rx="7" fill="${hex(c.paper)}" stroke="${hex(c.gold)}" stroke-width="4"/><path d="M278 219H494" stroke="${hex(c.gold)}" stroke-width="3"/><text x="386" y="212" text-anchor="middle" font-size="17" fill="${hex(c.sign)}">${inspection ? '항만  ·  검수  ·  통관' : '부두  ·  집하  ·  출고'}</text><text x="386" y="239" text-anchor="middle" font-size="14" fill="${hex(c.frame)}">${inspection ? '관리동 12-6' : '관리동 12-7'}</text>
  </svg>`;
  return drawing(body, 512, 256);
}

function face(facing, plane, materials) {
  const sign = facing[0] === '+' ? 1 : -1, side = facing.endsWith('x');
  const at = (u, y, offset) => side ? [sign * (plane + offset), y, -sign * u] : [-sign * u, y, plane + sign * offset];
  return {
    box(key, u, y, offset, w, h, depth) {
      const p = at(u, y, offset), dims = side ? [depth, h, w] : [w, h, depth];
      return box(materials[key], ...p, ...dims);
    },
    art(u, y, offset, w, h, cell) { return artDecal(materials.art, ...at(u, y, offset), w, h, facing, cell); },
    glass(u, y, offset, w, h) { return decal(materials.glass, ...at(u, y, offset), w, h, facing); },
  };
}

function window(facing, plane, u, y, w, h, tile, M) {
  const f = face(facing, plane, M);
  if (facing.endsWith('x')) {
    const side = facing[0] === '+' ? 1 : -1;
    const at = (du, dy, offset) => side > 0
      ? [plane + offset, dy, -side * (u + du)]
      : [plane + offset, dy, -side * (u + du)];
    // Side walls already fill the catalog's exact x extent, so their finish is
    // a thin, millimetre-offset wall-mounted frame rather than a projecting box.
    decal(M.art, ...at(0, y, side * 0.002), w - 0.02, h - 0.02, facing);
    const rect = (material, du, dy, rw, rh, offset) => decal(material, ...at(du, dy, side * offset), rw, rh, facing);
    rect(M.ivory, -(w / 2 + 0.025), y, 0.055, h + 0.11, 0.004);
    rect(M.ivory, w / 2 + 0.025, y, 0.055, h + 0.11, 0.004);
    rect(M.ivory, 0, y - h / 2 - 0.025, w + 0.11, 0.055, 0.004);
    rect(M.ivory, 0, y + h / 2 + 0.025, w + 0.11, 0.055, 0.004);
    rect(M.frame, 0, y - 0.07, w - 0.02, 0.035, 0.006);
    rect(M.metal, 0, y - h / 2 - 0.105, w + 0.17, 0.035, 0.003);
    return;
  }
  f.box('dark', u, y, 0.022, w + 0.12, h + 0.12, 0.045);
  f.art(u, y, 0.050, w - 0.02, h - 0.02, tile);
  for (const sx of [-1, 1]) f.box('ivory', u + sx * (w / 2 + 0.03), y, 0.077, 0.06, h + 0.13, 0.045);
  for (const sy of [-1, 1]) f.box('ivory', u, y + sy * (h / 2 + 0.03), 0.077, w + 0.13, 0.06, 0.045);
  f.box('frame', u, y - h * 0.08, 0.081, 0.035, h - 0.02, 0.025);
  f.box('frame', u, y - 0.08, 0.084, w - 0.02, 0.035, 0.028);
  f.box('ivory', u, y - h / 2 - 0.10, 0.065, w + 0.22, 0.08, 0.16);
  f.box('metal', u, y - h / 2 - 0.155, 0.075, w + 0.23, 0.025, 0.17);
}

function addPlant(x, z, M, scale = 1) {
  const potW = 0.30 * scale;
  roundedBox(M.pot, x, 0.19 * scale, z, potW, 0.36 * scale, potW, 0.035 * scale, { seg: 1, res: 0.4 });
  box(M.gold, x, 0.36 * scale, z, potW + 0.035, 0.04 * scale, potW + 0.035);
  cylinder(M.leaf, x, 0.50 * scale, z, 0.022 * scale, 0.32 * scale, { seg: 8, res: 1 });
  for (const [dx, dz, dy] of [[-0.10, 0.015, 0], [0.07, -0.04, 0.04], [0.01, 0.09, -0.025]]) {
    box(M.leaf, x + dx * scale, 0.59 * scale + dy * scale, z + dz * scale, 0.18 * scale, 0.10 * scale, 0.065 * scale);
  }
  cylinder(M.bloom, x + 0.03 * scale, 0.73 * scale, z + 0.01 * scale, 0.055 * scale, 0.045 * scale, { seg: 8, res: 1 });
}

function addBench(x, z, M) {
  for (const dx of [-0.33, 0.33]) {
    box(M.metal, x + dx, 0.23, z, 0.055, 0.42, 0.24);
    box(M.metal, x + dx, 0.56, z - 0.10, 0.05, 0.46, 0.05);
  }
  for (const dz of [-0.075, 0, 0.075]) box(M.wood, x, 0.45, z + dz, 0.94, 0.055, 0.06);
  box(M.wood, x, 0.61, z - 0.12, 0.94, 0.08, 0.045);
}

export default async function makeWarehouse(row, family) {
  const variant = row.short.endsWith('-b-v1') ? 'B' : 'A';
  const c = SETS[family][variant], W = row.w, D = row.d, H = row.h;
  const M = {
    wall: 0, foundation: 1, roof: 2, roofEdge: 3, frame: 4, gold: 5, door: 6, shutter: 7,
    dark: 8, ivory: 9, glass: 10, art: 11, metal: 12, wood: 13, light: 14, leaf: 15,
    pot: 16, bloom: 17,
  };
  const cmat = (name, color) => ({ name, color: [...rgb(color), 1] });
  const materials = [
    { name: 'Soft harbour plaster', texture: 0, color: tint(c.wall, wallBase) },
    cmat('Warm concrete footings', [149, 132, 103]),
    { name: 'Original roof form · slate finish', texture: 1, color: tint(c.roof, roofBase) },
    cmat('Roof seams and eaves', c.roof.map(v => v * 0.76)),
    cmat('Enamelled timber and structural trim', c.frame),
    cmat('Golden safety edging', c.gold),
    cmat('Deep saturated personnel doors', c.door),
    cmat('Original ribbed loading shutters', c.roof.map(v => Math.min(255, v * 1.13))),
    cmat('Dark recesses and rubber', [52, 58, 59]),
    cmat('Ivory window frames', c.trim),
    { name: 'Flat opaque reflected glazing', texture: 2 },
    { name: 'Korean warehouse nameboard and interior display art', texture: 3 },
    cmat('Galvanized hardware', [158, 166, 159]),
    cmat('Oiled wood and crate slats', [151, 105, 67]),
    cmat('Warm entrance lamps', [255, 220, 125]),
    cmat('Green leaves', [105, 147, 82]),
    cmat('Terracotta planters', c.pot),
    cmat('Small flower centres', variant === 'B' ? [248, 190, 111] : [244, 178, 184]),
  ];

  const textures = [
    await plasterTexture(wallBase, { size: 128, seed: 15801 }),
    await roofTexture(roofBase, { size: 128, rows: 8, seed: 15802 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 15803 }),
    await signAtlas(family, variant, c),
  ];
  const source = readGlb(row);
  const b = (key, x, y, z, w, h, d) => box(M[key], x, y, z, w, h, d);
  const tube = (key, x, y, z, radius, length, axis = 'y', segments = 8) => cylinder(M[key], x, y, z, radius, length, { axis, seg: segments, res: 2 });
  const plane = source.wallFront;
  const depthMargin = Math.max(0.3, D / 2 - plane);
  const canopyY = variant === 'B' ? 2.48 : 2.20;
  const signY = canopyY + 0.67;
  const signW = variant === 'B' ? 5.65 : 5.15;

  // Retain every original wall, loading door, and roof triangle; new work is
  // mounted to the existing footprint and leaves the roof silhouette intact.
  const canopyDepth = Math.min(0.68, depthMargin - 0.10), canopyFront = D / 2 - 0.035;
  const canopyBack = canopyFront - canopyDepth, canopyZ = (canopyFront + canopyBack) / 2;
  b('frame', 0, canopyY, canopyZ, W - (variant === 'B' ? 1.45 : 1.62), 0.13, canopyDepth);
  b('gold', 0, canopyY - 0.10, canopyFront - 0.035, W - 1.50, 0.12, 0.07);
  const stripeCount = 14;
  for (let i = 0; i < stripeCount; i++) {
    const stripeW = (W - 1.56) / stripeCount, x = -(W - 1.56) / 2 + (i + 0.5) * stripeW;
    b(i % 2 ? 'ivory' : 'gold', x, canopyY + 0.065, canopyFront - 0.025, stripeW - 0.006, 0.018, 0.065);
  }
  for (const x of [-1, 1].map(s => s * Math.min(W / 2 - 0.64, variant === 'B' ? 3.56 : 3.35))) {
    b('frame', x, canopyY / 2, canopyFront - 0.07, 0.095, canopyY, 0.095);
    b('gold', x, 0.07, canopyFront - 0.07, 0.19, 0.12, 0.18);
    b('frame', x, canopyY - 0.10, canopyFront - 0.07, 0.15, 0.10, 0.15);
  }

  // A double-offset sign face stays clear of its mount and reads at street scale.
  roundedBox(M.frame, 0, signY, plane + 0.066, signW + 0.13, 0.75, 0.13, 0.025, { seg: 1, res: 1 });
  b('gold', 0, signY, plane + 0.137, signW + 0.03, 0.66, 0.028);
  artDecal(M.art, 0, signY, plane + 0.154, signW, 0.62, '+z', [0, 0, 512, 116]);
  for (const x of [-1, 1].map(s => s * (signW / 2 - 0.25))) {
    b('metal', x, signY - 0.40, plane + 0.08, 0.055, 0.18, 0.07);
  }

  // Clerestory display windows: their inset illustrations show the warehouse's
  // checked cargo and shelving, with separate sills and raised enamel frames.
  const upperY = Math.min(H - 0.70, variant === 'B' ? 4.15 : 3.56);
  window('+z', plane, -3.02, upperY, 0.92, 0.62, [0, 128, 128, 104], M);
  window('+z', plane, 3.03, upperY, 0.92, 0.62, [132, 128, 128, 104], M);

  // Proper dark, framed entrance leaf at the catalog entrance, with glass
  // transom, handle, light, house number, and a short two-level threshold.
  const { x: dx, z: dz } = row.entrance;
  b('dark', dx, 1.02, dz - 0.043, 0.83, 1.98, 0.11);
  b('ivory', dx, 1.02, dz - 0.018, 0.72, 1.88, 0.055);
  b('door', dx, 1.02, dz - 0.008, 0.61, 1.76, 0.035);
  decal(M.glass, dx, 1.57, dz + 0.012, 0.39, 0.46, '+z');
  b('ivory', dx, 1.32, dz + 0.014, 0.47, 0.035, 0.03);
  b('metal', dx + 0.21, 1.05, dz + 0.016, 0.035, 0.23, 0.04);
  b('gold', dx + 0.21, 1.04, dz + 0.04, 0.07, 0.07, 0.035);
  b('stone', dx, 0.075, dz + 0.18, 1.02, 0.15, 0.32);
  b('ivory', dx, 0.16, dz + 0.10, 0.90, 0.025, 0.17);
  b('stone', dx, 0.045, dz + 0.39, 1.16, 0.09, 0.20);
  b('dark', dx, 0.094, dz + 0.39, 0.77, 0.018, 0.12);
  b('dark', dx - 0.38, 2.12, plane + 0.08, 0.15, 0.23, 0.10);
  b('light', dx - 0.38, 2.12, plane + 0.14, 0.085, 0.13, 0.025);
  b('dark', dx + 0.70, 2.14, plane + 0.08, 0.37, 0.24, 0.06);
  artDecal(M.art, dx + 0.70, 2.14, plane + 0.114, 0.34, 0.21, '+z', [392, 130, 112, 48]);

  // Small trade notice and equipment plate balance the sign without crowding
  // the original three ribbed loading shutters.
  const noticeY = canopyY + 0.16;
  b('dark', -0.25, noticeY, plane + 0.075, 1.05, 0.18, 0.06);
  artDecal(M.art, -0.25, noticeY, plane + 0.110, 0.99, 0.15, '+z', [264, 188, 244, 62]);

  // Rear rain goods stay just inside the catalog envelope; brackets touch the wall.
  for (const side of [-1, 1]) {
    const px = side * (W / 2 - 0.10), z = source.wallBack + 0.10, pipeH = Math.max(1.6, H - 0.62);
    tube('metal', px, 0.31 + pipeH / 2, z, 0.034, pipeH);
    for (const y of [0.48, H * 0.48, H - 0.45]) b('frame', px, y, z + 0.035, 0.085, 0.035, 0.08);
    b('metal', px, 0.19, z - 0.025, 0.06, 0.10, 0.14);
  }

  // Side display panes, an attached condenser, and compact painted rail bands.
  const sideY = variant === 'B' ? 2.10 : 1.90;
  for (const side of [-1, 1]) {
    const facing = side > 0 ? '+x' : '-x', sidePlane = side * W / 2;
    for (const z of [-2.30, 1.75]) {
      const u = -side * z;
      window(facing, sidePlane, u, sideY, 0.92, 0.68, z < 0 ? [0, 128, 128, 104] : [132, 128, 128, 104], M);
    }
    const zc = -0.25, acx = side * (W / 2 - 0.15);
    b('ivory', acx, 1.55, zc, 0.30, 0.58, 0.74);
    b('metal', side * (W / 2 - 0.018), 1.55, zc, 0.036, 0.45, 0.55);
    tube('dark', side * (W / 2 - 0.0175), 1.55, zc, 0.18, 0.035, 'x', 10);
    tube('metal', side * (W / 2 - 0.005), 1.55, zc, 0.12, 0.01, 'x', 10);
    for (const dy of [-0.12, -0.04, 0.04, 0.12]) b('ivory', side * (W / 2 - 0.018), 1.55 + dy, zc + 0.23, 0.036, 0.016, 0.18);
    for (const yy of [0.42, 1.34, 1.80]) b('metal', side * (W / 2 - 0.15), yy, zc, 0.24, 0.035, 0.06);
    // A restrained colour stripe makes the expanded variant's side wall read
    // as a changed structure without replacing any of its original massing.
    if (variant === 'B') b('gold', side * (W / 2 - 0.018), 0.78, 0, 0.026, 0.13, D * 0.58);
  }

  // Two low, individually capped vents sit on the source roof surface. Their
  // height is fitted below the original silhouette rather than flattening it.
  for (const [vx, vz] of [[-2.05, -1.55], [2.00, -2.15]]) {
    const top = roofHeight(source.roofTriangles, vx, vz, H - 0.55), available = H - top - 0.025;
    if (available < 0.10) continue;
    const len = Math.min(0.28, available), baseY = top + 0.012;
    tube('roofEdge', vx, baseY + len / 2, vz, 0.10, len, 'y', 8);
    tube('metal', vx, baseY + len * 0.84, vz, 0.115, 0.035, 'y', 8);
    b('roofEdge', vx, baseY + len, vz, 0.28, 0.035, 0.25);
  }

  // A small neighbourhood forecourt: bicycle rail, sorting bin, crates and
  // two planters; every item stays within the original front apron.
  const apron = D / 2 - plane, apronZ = plane + apron * 0.70;
  const benchX = Math.min(W / 2 - 1.25, 2.38);
  addBench(benchX, apronZ, M);
  const binX = W / 2 - 0.48;
  roundedBox(M.door, binX, 0.29, apronZ, 0.36, 0.58, 0.34, 0.025, { seg: 1, res: 0.5 });
  b('ivory', binX, 0.59, apronZ, 0.39, 0.05, 0.37);
  b('dark', binX, 0.53, apronZ + 0.175, 0.20, 0.07, 0.02);
  artDecal(M.art, binX, 0.31, apronZ + 0.181, 0.28, 0.15, '+z', [0, 188, 252, 62]);
  for (const x of [-2.15, 1.32]) addPlant(x, apronZ - 0.10, M, 0.78);
  for (const z of [apronZ - 0.13, apronZ + 0.13]) {
    for (const x of [0.35, 0.68]) tube('metal', x, 0.27, z, 0.022, 0.48, 'y', 8);
    tube('metal', 0.515, 0.51, z, 0.022, 0.33, 'x', 8);
  }
  // One small export crate: visible slats and corner cleats, not a new base slab.
  const crateX = 1.77, crateZ = plane + apron * 0.55;
  b('wood', crateX, 0.24, crateZ, 0.42, 0.44, 0.34);
  for (const y of [0.13, 0.25, 0.37]) b('gold', crateX, y, crateZ + 0.176, 0.38, 0.025, 0.018);
  for (const x of [crateX - 0.18, crateX + 0.18]) b('frame', x, 0.24, crateZ + 0.18, 0.035, 0.43, 0.025);
  b('gold', crateX, 0.475, crateZ, 0.45, 0.05, 0.37);

  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.15 } };
}
