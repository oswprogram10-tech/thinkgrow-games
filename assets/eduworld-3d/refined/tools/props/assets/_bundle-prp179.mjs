// Medical/rescue vehicles: preserve each original's own parts, colours and -z cab.
// All six variants share this refinement, including one deterministic texture set.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing, metalTexture } from '../../style.mjs';
import { loadSource, sourceParts, accessorData } from './_bundle-prp179-source.mjs';

const avg = (a, b) => a.map((v, k) => (v + b[k]) / 2);
const diff = (a, b) => a.map((v, k) => v - b[k]);
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const opts = { seg: 1, res: 10, uv: 0.7 };
const TILES = {
  ambulance: [0, 0, 256, 64], transfer: [256, 0, 256, 64],
  transferStrip: [256, 0, 256, 38],
  emergency: [0, 64, 256, 64], caution: [256, 64, 256, 64],
  plate: [0, 128, 128, 64], service: [128, 128, 128, 64],
  vent: [256, 128, 128, 64], tread: [384, 128, 128, 64],
  oxygen: [0, 192, 128, 64], ramp: [128, 192, 128, 64],
  grille: [256, 192, 256, 64],
  unit1: [0, 256, 128, 64], unit2: [128, 256, 128, 64], unit3: [256, 256, 128, 64],
  warning: [0, 320, 256, 64], lens: [256, 320, 128, 64], reflector: [384, 320, 128, 64],
};

async function textures() {
  const text = (x, y, s, value, color = '#40615d') => `<text x="${x}" y="${y}" fill="${color}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle">${value}</text>`;
  const panel = (x, y, w, h, body) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="6" fill="#f9f5e9"/><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="5" fill="none" stroke="#b5c5bb" stroke-width="2"/>${body}</g>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff"/>';
  svg += panel(0, 0, 256, 64, text(128, 31, 31, '119 구급') + text(128, 52, 12, '응급의료 · 안전운행'));
  svg += panel(256, 0, 256, 64, text(128, 31, 28, '환자 이송') + text(128, 52, 12, '안전하고 편안하게'));
  svg += panel(0, 64, 256, 64, text(128, 31, 27, '119 구급차') + text(128, 51, 12, '생명을 지키는 이웃'));
  svg += panel(256, 64, 256, 64, text(128, 30, 26, '환자 이송중') + text(128, 51, 12, '안전거리 지켜요'));
  svg += panel(0, 128, 128, 64, text(64, 25, 13, '안전운행') + text(64, 50, 26, '119'));
  svg += panel(128, 128, 128, 64, text(64, 28, 19, '구급 장비') + text(64, 49, 13, '점검 완료'));
  svg += '<g transform="translate(256 128)"><rect width="128" height="64" rx="6" fill="#fff"/>';
  for (let i = 0; i < 5; i++) svg += `<rect x="10" y="${8 + i * 10}" width="108" height="4" rx="2" fill="#7f8e8e"/><path d="M12 ${12 + i * 10}h104" stroke="#eef0e8"/>`;
  svg += '</g><g transform="translate(384 128)"><rect width="128" height="64" fill="#cbd0cc"/>';
  for (let y = 4; y < 64; y += 14) for (let x = 2; x < 128; x += 18) svg += `<path d="M${x} ${y + 5}l6 -4m2 4l6 4" stroke="#8b9998" stroke-width="2" stroke-linecap="round"/>`;
  svg += '</g>';
  svg += panel(0, 192, 128, 64, text(64, 27, 21, '산소 O₂') + text(64, 48, 12, '화기 주의'));
  svg += panel(128, 192, 128, 64, text(64, 28, 19, '발판 주의') + text(64, 49, 12, '천천히 타요'));
  svg += '<g transform="translate(256 192)"><rect width="256" height="64" rx="9" fill="#6b8084"/>';
  for (let i = 0; i < 4; i++) svg += `<rect x="9" y="${9 + i * 13}" width="238" height="7" rx="3" fill="#324a50"/><path d="M14 ${9 + i * 13}h228" stroke="#a7b5b1" stroke-width="2"/>`;
  svg += '</g>';
  for (let i = 0; i < 3; i++) svg += panel(i * 128, 256, 128, 64, text(64, 22, 12, '차량번호') + text(64, 51, 29, `0${i + 1}`));
  svg += panel(0, 320, 256, 64, text(128, 28, 23, '문 열림 주의') + text(128, 50, 13, '주변을 살펴요'));
  svg += '<g transform="translate(256 320)"><rect width="128" height="64" fill="#fff"/>';
  for (let i = 8; i < 128; i += 12) svg += `<path d="M${i} 4v56" stroke="#cfd2ce" stroke-width="2"/>`;
  svg += '<path d="M6 13h116M6 50h116" stroke="#eee" stroke-width="3"/></g>';
  svg += '<g transform="translate(384 320)"><rect width="128" height="64" fill="#fff"/>';
  for (let i = -50; i < 140; i += 14) svg += `<path d="M${i} 64l64 -64" stroke="#c5c9c3" stroke-width="4"/>`;
  svg += '</g></svg>';
  return [
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M3 27h6m48 61h4m32 -70h3M39 112h5" stroke="#fcfcfc" stroke-width="1"/></svg>', 128, 128),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M5 0h35L0 52V9zM67 0h12L0 102V85z" fill="#f3f8f9"/><path d="M124 6v116H5" stroke="#e5f0f1" stroke-width="2" fill="none"/></svg>', 128, 128),
    await metalTexture(PALETTE.white, { size: 128, seed: 179 }),
    await drawing(svg, 512, 512),
  ];
}

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max }; return part;
}
function pushPart(material, positions, normals, uvs, indices, isDecal = false) {
  const p = bounds({ material, positions, normals, uvs, indices, ...(isDecal ? { decal: true } : {}) });
  allParts().push(p); return p;
}
function quad(material, corners, uv = [0, 1, 1, 1, 1, 0, 0, 0], isDecal = true) {
  const n = unit(cross(diff(corners[1], corners[0]), diff(corners[2], corners[0])));
  return pushPart(material, corners.flat(), Array(4).fill(n).flat(), uv, [0, 1, 2, 0, 2, 3], isDecal);
}
function atlas(p, name) {
  const [x, y, w, h] = TILES[name];
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? y + v * h : x + v * w)) / 512);
  p.keepUV = true; return p;
}
function sticker(mat, tile, x, y, z, w, h, facing) {
  return atlas(decal(mat, x, y, z, w, h, facing), tile);
}
// A small rounded/chamfered solid needs only 24 shared vertices. Interpolated
// normals soften its twelve edge strips and eight triangular corner patches.
function smallBox(mat, c, s, radius) {
  const half = s.map(v => v / 2), r = Math.min(radius, ...half.map(v => v * 0.85));
  const P = [], N = [], U = [], I = [], ids = new Map();
  const key = (signs, axis) => `${signs.join(',')}:${axis}`;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const signs = [x, y, z];
    for (let axis = 0; axis < 3; axis++) {
      ids.set(key(signs, axis), P.length / 3);
      for (let k = 0; k < 3; k++) { P.push(c[k] + signs[k] * (half[k] - (k === axis ? 0 : r))); N.push(k === axis ? signs[k] : 0); }
      U.push(0, 0);
    }
  }
  function face(vertices, normal) {
    const at = i => P.slice(i * 3, i * 3 + 3);
    if (dot(cross(diff(at(vertices[1]), at(vertices[0])), diff(at(vertices[2]), at(vertices[0]))), normal) < 0) vertices.reverse();
    for (let i = 1; i < vertices.length - 1; i++) I.push(vertices[0], vertices[i], vertices[i + 1]);
  }
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3, vertices = [];
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const signs = [0, 0, 0]; signs[axis] = side; signs[a] = sa; signs[b] = sb; vertices.push(ids.get(key(signs, axis)));
    }
    const n = [0, 0, 0]; n[axis] = side; face(vertices, n);
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const k = 3 - a - b, lo = [0, 0, 0], hi = [0, 0, 0];
    lo[a] = hi[a] = sa; lo[b] = hi[b] = sb; lo[k] = -1; hi[k] = 1;
    const n = [0, 0, 0]; n[a] = sa; n[b] = sb;
    face([ids.get(key(lo, a)), ids.get(key(hi, a)), ids.get(key(hi, b)), ids.get(key(lo, b))], n);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const signs = [x, y, z]; face([0, 1, 2].map(axis => ids.get(key(signs, axis))), signs);
  }
  return pushPart(mat, P, N, U, I);
}
function bevel(mat, c, s, radius = 0.007, segments = 1) {
  return segments === 1 ? smallBox(mat, c, s, radius) : roundedBox(mat, ...c, ...s, radius, { ...opts, seg: segments });
}
function tube(mat, a, b, radius = 0.006, segments = 6) {
  const d = diff(b, a), length = Math.hypot(...d), c = avg(a, b);
  const p = cylinder(mat, ...c, radius, length, { axis: 'y', seg: segments, res: 10 });
  // General basis avoids accumulated rotations on the sloping windscreen.
  const v = unit(d), u = unit(cross(Math.abs(v[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1], v)), w = cross(u, v);
  for (let i = 0; i < p.positions.length; i += 3) {
    // The original cylinder is regenerated in its own local basis below.
    const ring = Math.floor(i / 3 / (segments + 1)), s = (i / 3) % (segments + 1), angle = s / segments * Math.PI * 2;
    const r = (ring === 0 || ring === 5) ? 0 : radius;
    const h = ring < 3 ? -length / 2 : length / 2;
    const radial = u.map((q, k) => q * Math.cos(angle) + w[k] * Math.sin(angle));
    const n = ring < 2 ? v.map(q => -q) : ring > 3 ? v : radial;
    for (let k = 0; k < 3; k++) { p.positions[i + k] = c[k] + radial[k] * r + v[k] * h; p.normals[i + k] = n[k]; }
  }
  return bounds(p);
}
function ring(mat, x, y, z, radius, width, side, segments = 20) {
  const pos = [], normals = [], uv = [], indices = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i < segments; i++) {
    const a = i * 2 * Math.PI / segments, r = radius - k * width;
    pos.push(x, y + Math.cos(a) * r, z + Math.sin(a) * r); normals.push(side, 0, 0); uv.push(i / segments, k);
  }
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments, a = [i, j, segments + j, segments + i];
    indices.push(...(side > 0 ? [a[0], a[2], a[1], a[0], a[3], a[2]] : [a[0], a[1], a[2], a[0], a[2], a[3]]));
  }
  return pushPart(mat, pos, normals, uv, indices, true);
}
function boltFace(mat, c, r, axis, side) {
  const a = (axis + 1) % 3, b = (axis + 2) % 3, corners = [];
  for (let i = 0; i < 6; i++) { const p = [...c], angle = i * Math.PI / 3; p[a] += r * Math.cos(angle); p[b] += r * Math.sin(angle); corners.push(p); }
  const normal = [0, 0, 0]; normal[axis] = side;
  if (dot(cross(diff(corners[1], corners[0]), diff(corners[2], corners[0])), normal) < 0) corners.reverse();
  const indices = []; for (let i = 1; i < 5; i++) indices.push(0, i, i + 1);
  return pushPart(mat, corners.flat(), Array(6).fill(normal).flat(), Array(12).fill(0), indices, true);
}
function reflection(mat, corners, normal) {
  const at = (u, v) => corners[0].map((q, k) => (q * (1 - u) + corners[1][k] * u) * (1 - v) + (corners[3][k] * (1 - u) + corners[2][k] * u) * v + normal[k] * 0.001);
  const p = [[0.13, 0.20], [0.17, 0.20], [0.52, 0.91], [0.48, 0.91]].map(([u, v]) => at(u, v));
  if (dot(cross(diff(p[1], p[0]), diff(p[2], p[0])), normal) < 0) p.reverse();
  return quad(mat, p);
}
function weld(part) {
  const keys = new Map(), remap = [], P = [], N = [], U = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const uv = part.keepUV ? part.uvs.slice(i * 2, i * 2 + 2) : [p[0] + p[2], p[1] + p[2] * 0.37];
    const key = [...p, ...n, ...uv].map(v => v.toFixed(6)).join(',');
    if (!keys.has(key)) { keys.set(key, P.length / 3); P.push(...p); N.push(...n); U.push(...uv); }
    remap.push(keys.get(key));
  }
  part.positions = P; part.normals = N; part.uvs = U; part.indices = part.indices.map(i => remap[i]);
}

export default async function make(row) {
  const source = loadSource(row.short), originals = sourceParts(source), parts = allParts();
  const materialList = [], materialMap = new Map();
  function material(color, name, texture = 0) {
    const key = JSON.stringify([color, texture]);
    if (!materialMap.has(key)) { materialMap.set(key, materialList.length); materialList.push({ name, color, texture }); }
    return materialMap.get(key);
  }
  const originalMat = (p, label, tex = 0) => material(p.palette[0], label, tex);
  const body = originalMat(originals[5], 'Original body paint'), ivory = originalMat(originals[13], 'Original ivory trim');
  const dark = originalMat(originals[4], 'Original chassis dark'), rubber = originalMat(originals[0], 'Original tire rubber');
  const steelPart = originals.find(p => p.palette[0][0] > 0.33 && p.palette[0][0] < 0.34);
  const steel = originalMat(steelPart, 'Original latch and bumper metal', 2);
  const navyPart = originals.find(p => p.palette[0][0] < 0.04), navy = originalMat(navyPart, 'Original lamp base and window seals');
  const paper = material([1, 1, 1, 1], 'Shared Korean safety labels', 3);
  const bodyPrint = material(originals[5].palette[0], 'Body-tone vent printing', 3);
  const patient = row.short.includes('patient-transfer'), variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  const cargo = originals[12], base = originals[5];
  const ribs = originals.filter(p => p.material === 0 && p.min[0] > 0.54 && p.max[1] - p.min[1] > 0.5 && p.max[2] - p.min[2] < 0.04 && p.palette[0].every((v, k) => v === originals[13].palette[0][k])).map(p => (p.min[2] + p.max[2]) / 2).sort((a, b) => a - b);
  const rearBayStart = ribs.at(-1), rearBayZ = (rearBayStart + cargo.max[2]) / 2;
  const ventWidth = Math.min(0.23, cargo.max[2] - rearBayStart - 0.065);
  const glassParts = originals.filter(p => Math.abs(p.palette[0][0] - 0.55834) < 0.00001);
  const glassStreak = material(glassParts[0].palette[0].map((v, i) => i < 3 ? Math.min(1, v * 1.09) : v), 'Soft reflection in original glass hue', 1);

  for (let pi = 0; pi < originals.length; pi++) {
    const p = originals[pi], positions = accessorData(source, p.primitive.attributes.POSITION), normals = accessorData(source, p.primitive.attributes.NORMAL);
    const isGlass = glassParts.includes(p), mat = originalMat(p, `Original ${pi}`, isGlass ? 1 : 0);
    const s = diff(p.max, p.min), c = avg(p.min, p.max);
    const axisBox = p.count === 36 && p.ids.every(i => positions[i].every((v, k) => Math.min(Math.abs(v - p.min[k]), Math.abs(v - p.max[k])) < 0.000002));
    let made;
    if (axisBox || pi === 7) {
      const big = [5, 6, 7, 12].includes(pi), radius = Math.min(...s) * (big ? 0.075 : 0.18);
      // The original cargo top and ivory roof-cap top are coplanar. Tuck the
      // concealed body top 2 mm under the same ivory cap to prevent z-fighting.
      const boxCentre = pi === 12 ? [c[0], c[1] - 0.001, c[2]] : c;
      const boxSize = pi === 12 ? [s[0], s[1] - 0.002, s[2]] : s;
      made = bevel(mat, boxCentre, boxSize, Math.min(big ? 0.032 : 0.009, radius), big ? 2 : 1);
      if (pi === 7) {
        const ymin = p.min[1], height = s[1], zmin = p.min[2], depth = s[2];
        for (let i = 0; i < made.positions.length; i += 3) {
          const t = (made.positions[i + 1] - ymin) / height, f = (made.positions[i + 2] - zmin) / depth;
          made.positions[i + 2] = zmin + 0.19 * t + f * (depth - 0.27 * t);
          const derivY = (0.19 - f * 0.27) / height, derivZ = (depth - 0.27 * t) / depth;
          const n = unit([made.normals[i], made.normals[i + 1] - derivY / derivZ * made.normals[i + 2], made.normals[i + 2] / derivZ]);
          for (let k = 0; k < 3; k++) made.normals[i + k] = n[k];
        }
        bounds(made);
      }
    } else {
      const ids = new Set(p.ids), order = p.primitive.indices === undefined ? positions.map((_, i) => i) : accessorData(source, p.primitive.indices).flat();
      const local = new Map(p.ids.map((id, i) => [id, i])), indices = [];
      for (let i = 0; i < order.length; i += 3) if (ids.has(order[i])) indices.push(local.get(order[i]), local.get(order[i + 1]), local.get(order[i + 2]));
      made = pushPart(mat, p.ids.flatMap(i => positions[i]), p.ids.flatMap(i => normals[i]), p.ids.flatMap(() => [0, 0]), indices, p.count === 6);
    }
    if (isGlass) {
      // Opaque glazing, with the same pale-blue colour on the same original panes.
      const axis = s[0] < 0.04 ? 2 : 0;
      made.uvs = [];
      for (let i = 0; i < made.positions.length; i += 3) made.uvs.push((made.positions[i + axis] - p.min[axis]) / s[axis], 1 - (made.positions[i + 1] - p.min[1]) / s[1]);
      made.keepUV = true;
      if (p.count === 6) {
        const unique = [];
        for (const i of p.ids) if (!unique.some(v => Math.hypot(...diff(v, positions[i])) < 0.000001)) unique.push(positions[i]);
        if (unique.length === 4) {
          const n = normals[p.ids[0]], cp = avg(p.min, p.max);
          const outer = unique.map(v => v.map((q, k) => cp[k] + (q - cp[k]) * (k === 1 ? 1.018 : 1.014) - n[k] * 0.0006));
          quad(steel, outer);
          const low = unique.filter(v => v[1] < cp[1]).sort((a, b) => a[axis] - b[axis]);
          const high = unique.filter(v => v[1] > cp[1]).sort((a, b) => a[axis] - b[axis]);
          reflection(glassStreak, [low[0], low[1], high[1], high[0]], n);
        }
      } else {
        // A narrow ivory gasket, leaving each patient-compartment window open.
        const side = Math.sign(c[0]), x = side * (Math.abs(c[0]) + s[0] / 2 + 0.0005), edge = 0.011;
        const outer = [[x, p.min[1] - edge, p.min[2] - edge], [x, p.min[1] - edge, p.max[2] + edge], [x, p.max[1] + edge, p.max[2] + edge], [x, p.max[1] + edge, p.min[2] - edge]];
        const inner = [[x, p.min[1] + 0.004, p.min[2] + 0.004], [x, p.min[1] + 0.004, p.max[2] - 0.004], [x, p.max[1] - 0.004, p.max[2] - 0.004], [x, p.max[1] - 0.004, p.min[2] + 0.004]];
        for (let k = 0; k < 4; k++) { const next = (k + 1) % 4; const corners = [outer[k], outer[next], inner[next], inner[k]]; if (side < 0) corners.reverse(); quad(ivory, corners); }
        reflection(glassStreak, inner, [side, 0, 0]);
      }
    }
    made.sourceIndex = pi;
  }

  // A pair of actual wipers follows the original sloping front glass.
  const windshield = glassParts.find(p => p.count === 6 && p.min[0] < 0 && p.max[0] > 0 && p.min[2] < -0.6);
  if (!windshield) throw Error('Original windscreen not found: ' + row.short);
  const screenZ = y => windshield.min[2] + (y - windshield.min[1]) / (windshield.max[1] - windshield.min[1]) * (windshield.max[2] - windshield.min[2]) - 0.008;
  for (const sign of [-1, 1]) {
    const y = windshield.min[1] + 0.045;
    tube(navy, [sign * 0.24, y, screenZ(y)], [sign * 0.20, y + 0.11, screenZ(y + 0.11)], 0.006);
    tube(navy, [sign * 0.10, y + 0.115, screenZ(y + 0.115)], [sign * 0.36, y + 0.15, screenZ(y + 0.15)], 0.008);
  }
  // Original mirror housings remain the width extremities; inset opaque mirror faces.
  for (const side of [-1, 1]) {
    const mirror = originals[side > 0 ? 8 : 9], c = avg(mirror.min, mirror.max);
    bevel(steel, [c[0], c[1], mirror.max[2] + 0.001], [0.071, 0.052, 0.006], 0.006);
  }
  // Lightbar mount feet fill the original mounting gap without changing its height.
  const bar = originals.find(p => p.palette[0][0] < 0.04 && p.max[1] > cargo.max[1]);
  for (const side of [-1, 1]) bevel(navy, [side * 0.25, (cargo.max[1] + bar.min[1]) / 2, -0.42], [0.045, bar.min[1] - cargo.max[1] + 0.005, 0.095], 0.006);
  for (const lamp of originals.filter(p => Math.abs(p.palette[0][0] - 0.7991) < 0.00001 || Math.abs(p.palette[0][0] - 0.08866) < 0.00001)) {
    const c = avg(lamp.min, lamp.max), s = diff(lamp.max, lamp.min), mat = originalMat(lamp, 'Original red-blue lens grooves', 3);
    sticker(mat, 'lens', c[0], c[1], lamp.min[2] - 0.0006, s[0] * 0.82, s[1] * 0.66, '-z');
    sticker(mat, 'lens', c[0], c[1], lamp.max[2] + 0.0006, s[0] * 0.82, s[1] * 0.66, '+z');
  }

  // Keep the four original tire circles, axle centres, hub sizes and spoke variants.
  for (const wheel of source.json.nodes.filter(n => n.extras?.kind === 'static-wheel-reference')) {
    const [x, y, z] = wheel.translation, side = Math.sign(x);
    ring(rubber, side * 0.626, y, z, 0.211, 0.008, side);
    ring(ivory, side * 0.643, y, z, 0.14, 0.006, side);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      boltFace(steel, [side * 0.6705, y + Math.cos(a) * 0.071, z + Math.sin(a) * 0.071], 0.009, 0, side);
    }
  }

  // Short Korean labels; these avoid the original crosses, glass and ivory ribs.
  const labelY = cargo.max[1] - (patient ? 0.088 : 0.12);
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x';
    sticker(paper, patient ? 'transferStrip' : 'ambulance', side * 0.582, labelY, 0.44, patient ? 0.46 : 0.52, patient ? 0.068 : 0.13, face);
    sticker(paper, `unit${variant}`, side * 0.583, cargo.max[1] - 0.32, rearBayZ, 0.115, 0.0575, face);
    // Flush equipment locker with a real pull, key cylinder and service label.
    const z = cargo.min[2] + 0.20;
    bevel(steel, [side * 0.567, 0.752, z], [0.012, 0.18, 0.22], 0.009);
    bevel(body, [side * 0.576, 0.752, z], [0.012, 0.16, 0.20], 0.008);
    sticker(paper, patient ? 'ramp' : 'oxygen', side * 0.583, 0.773, z, 0.155, 0.0775, face);
    bevel(ivory, [side * 0.59, 0.698, z], [0.022, 0.016, 0.09], 0.004);
    // Side access latch and two inset hinge leaves.
    bevel(navy, [side * 0.583, 0.935, 0.03], [0.014, 0.043, 0.11], 0.007);
    bevel(steel, [side * 0.595, 0.94, 0.03], [0.023, 0.015, 0.082], 0.004);
    for (const y of [0.76, cargo.max[1] - 0.24]) bevel(steel, [side * 0.585, y, cargo.max[2] - 0.105], [0.024, 0.052, 0.025], 0.004);
    sticker(bodyPrint, 'vent', side * 0.562, cargo.max[1] - 0.48, rearBayZ, ventWidth, ventWidth / 2, face);
    // A small amber side marker stays clear of the exposed wheels.
    const light = originals.find(p => p.palette[0][0] === 1 && p.palette[0][1] < 0.9);
    bevel(originalMat(light, 'Original amber marker colour'), [side * 0.567, 0.49, cargo.max[2] - 0.05], [0.014, 0.033, 0.065], 0.005);
  }

  // Rear twin-door hardware follows the existing seam and locking rods.
  const rearZ = cargo.max[2], rearRodTop = cargo.max[1] - 0.12;
  sticker(paper, patient ? 'caution' : 'emergency', 0, cargo.max[1] - 0.17, rearZ + 0.022, 0.43, 0.1075, '+z');
  sticker(paper, 'warning', 0, 0.685, rearZ + 0.024, 0.39, 0.0975, '+z');
  for (const side of [-1, 1]) {
    for (const y of [0.8, rearRodTop - 0.12]) {
      bevel(steel, [side * 0.47, y, rearZ + 0.016], [0.063, 0.034, 0.025], 0.005);
      for (const dx of [-0.019, 0.019]) boltFace(ivory, [side * 0.47 + dx, y, rearZ + 0.034], 0.005, 2, 1);
    }
    for (const y of [0.77, rearRodTop - 0.025]) bevel(ivory, [side * 0.2464, y, rearZ + 0.035], [0.04, 0.028, 0.022], 0.004);
    bevel(navy, [side * 0.2464, 0.96, rearZ + 0.039], [0.065, 0.046, 0.016], 0.005);
    bevel(steel, [side * 0.21, 0.96, rearZ + 0.052], [0.09, 0.018, 0.018], 0.005);
  }
  const backBumper = originals.find(p => p.material === 1 && p.count === 36 && p.max[2] > rearZ && p.min[1] < 0.4);
  sticker(paper, 'tread', 0, backBumper.max[1] + 0.0005, (backBumper.min[2] + backBumper.max[2]) / 2, 0.83, 0.052, 'up');
  sticker(paper, 'plate', 0, 0.522, base.max[2] + 0.002, 0.18, 0.09, '+z');
  sticker(paper, 'grille', 0, 0.575, base.min[2] - 0.0015, 0.46, 0.115, '-z');
  sticker(paper, 'plate', 0, 0.416, base.min[2] - 0.061, 0.17, 0.065, '-z');

  // Weld coincident bevel/cylinder vertices and retain native smooth normals.
  for (const p of parts) weld(p);
  // Exact catalog fit, including the tiny source-height rounding discrepancy.
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((size, k) => size / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
    bounds(p);
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials: materialList, textures: await textures(), bake: { rays: 32, far: 0.17, strength: 0.24 } };
}
