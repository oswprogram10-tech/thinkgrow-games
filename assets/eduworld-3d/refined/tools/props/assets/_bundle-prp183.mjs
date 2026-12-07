// Preserve each source model's geometry, orientation, vertex colors, and wheel locations.
// Its large box panels are rounded; the mechanical parts are welded and detailed.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, fabricTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { readGlb, readAccessor, components, ORIGINALS } from './_bundle-prp183-audit.mjs';

const small = { seg: 1, res: 10, uv: 0.3 };
const linear = n => n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4;
const neutral = PALETTE.white.map(linear);
const hex = c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const near = (a, b) => Math.abs(a - b) < 1e-5;
const bounds = P => ({ min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) });

async function atlas() {
  const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), amber = hex(PALETTE.butter);
  const labels = [
    ['배달', '따뜻하게 전해요'], ['화물 운반', '천천히 안전하게'], ['안전 운행', '우리 동네'], ['동네 배달', 'DELIVERY'],
    ['안전 운반', 'CARGO'], ['정기 점검', '브레이크 · 타이어'], ['동네 01', '안전 운행'], ['동네 02', '안전 운행'],
    ['동네 03', '안전 운행'], ['잠금', 'LOCK'], ['적재 주의', '20 kg'], ['점검 완료', 'CHECK'],
  ];
  let content = '';
  labels.forEach(([a, b], i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    content += `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${paper}"/><rect x="5" y="5" width="118" height="118" rx="13" fill="none" stroke="${ink}" stroke-width="3"/><text x="64" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${a.length > 4 ? 22 : 30}" font-weight="bold" fill="${ink}">${a}</text><path d="M20 74H108" stroke="${amber}" stroke-width="4"/><text x="64" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${ink}">${b}</text></g>`;
  });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>${content}</svg>`, 512, 512);
}

function sticker(mat, tile, x, y, z, w, h, facing) {
  const p = decal(mat, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (col + 0.025 + p.uvs[i] * 0.95) / 4; p.uvs[i + 1] = (row + 0.025 + p.uvs[i + 1] * 0.95) / 4; }
  return p;
}

function copyComponent(glb, c, ids, material) {
  const positions = readAccessor(glb, c.primitive.attributes.POSITION);
  const normals = readAccessor(glb, c.primitive.attributes.NORMAL);
  const originalIndices = c.primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(glb, c.primitive.indices).flat();
  const wanted = new Set(ids), map = new Map(), bySource = new Map();
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (const i of ids) {
    const p = positions[i], n = normals[i];
    const k = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
    const uv = k === 0 ? [p[2] / 0.25, p[1] / 0.25] : k === 1 ? [p[0] / 0.25, p[2] / 0.25] : [p[0] / 0.25, p[1] / 0.25];
    const key = [...p, ...n, ...uv].map(v => Math.round(v * 1e6)).join(',');
    if (!map.has(key)) { map.set(key, part.positions.length / 3); part.positions.push(...p); part.normals.push(...n); part.uvs.push(...uv); }
    bySource.set(i, map.get(key));
  }
  for (let i = 0; i < originalIndices.length; i += 3) {
    if (wanted.has(originalIndices[i]) && wanted.has(originalIndices[i + 1]) && wanted.has(originalIndices[i + 2])) part.indices.push(...originalIndices.slice(i, i + 3).map(n => bySource.get(n)));
  }
  part.box = bounds(part.positions);
  allParts().push(part);
}

function sourceModels(glb, materials) {
  const cs = components(glb), mats = new Map();
  const primary = cs.find(c => c.primitive.material === 0 && near(c.min[0], -0.14));
  const seat = cs.find(c => c.primitive.material === 0 && near(c.min[0], -0.21));
  const wood = cs.find(c => c.primitive.material === 0 && near(c.max[1] - c.min[1], 0.05) && c.min[2] > 0.2);
  const keyOf = c => c.map(n => n.toFixed(6)).join(',');
  const bodyKey = keyOf(primary.color), seatKey = keyOf(seat.color), woodKey = keyOf(wood.color);
  function material(c) {
    const key = keyOf(c.color);
    if (mats.has(key)) return mats.get(key);
    const isBody = key === bodyKey, isSeat = key === seatKey, isWood = key === woodKey;
    const texture = isWood ? 3 : isSeat || c.color[0] < 0.15 ? 1 : c.primitive.material === 1 ? 2 : 0;
    const color = c.color.slice(0, 3).map((v, i) => Math.min(1, v / neutral[i]));
    const id = materials.length;
    const m = { name: isBody ? 'Original body paint' : isSeat ? 'Original dark saddle and grips' : isWood ? 'Original warm tan wood' : 'Original hardware finish', color: [...color, 1], texture };
    // The original lamp is already at full red-channel intensity: preserve its color directly.
    if (c.primitive.material === 2 && c.color[0] > 0.99) { m.color = c.color; delete m.texture; m.name = 'Original warm headlamp'; }
    materials.push(m); mats.set(key, id); return id;
  }
  for (const c of cs) {
    const mat = material(c);
    const ids = c.ids;
    const chunks = c.primitive.material === 0 && keyOf(c.color) === bodyKey && ids.length === 144
      ? Array.from({ length: 4 }, (_, i) => ids.slice(i * 36, i * 36 + 36)) : [ids];
    for (const selected of chunks) {
      const positions = readAccessor(glb, c.primitive.attributes.POSITION), ps = selected.map(i => positions[i]);
      const lo = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
      const axisBox = selected.length === 36 && ps.every(p => p.every((v, k) => near(v, lo[k]) || near(v, hi[k])));
      if (axisBox) {
        const dims = hi.map((v, k) => v - lo[k]), center = hi.map((v, k) => (v + lo[k]) / 2);
        const radius = Math.min(0.018, Math.min(...dims) * 0.22);
        const rearPanel = keyOf(c.color) === bodyKey && dims[2] < 0.04 && lo[2] > 0.75 && dims[0] > 0.4;
        if (rearPanel) {
          rb(mat, center[0], center[1], center[2] - 0.006, dims[0], dims[1], dims[2] - 0.012, 0.004);
          for (const sign of [-1, 1]) {
            rb(mat, center[0], center[1] + sign * (dims[1] / 2 - 0.011), hi[2] - 0.008, dims[0], 0.022, 0.016, 0.004);
            rb(mat, center[0] + sign * (dims[0] / 2 - 0.014), center[1], hi[2] - 0.008, 0.028, dims[1], 0.016, 0.004);
          }
        } else if (Math.min(...dims) < 0.052) rb(mat, ...center, dims[0], dims[1], dims[2], radius);
        else roundedBox(mat, ...center, dims[0], dims[1], dims[2], radius, { ...small, res: 0.4 });
      } else copyComponent(glb, c, selected, mat);
    }
  }
  return { cs, body: mats.get(bodyKey), seat: mats.get(seatKey), wood: mats.get(woodKey), primary, seatBox: seat, woodBox: wood,
    metal: material(cs.find(c => c.primitive.material === 1 && c.color[0] > 0.3)),
    ivory: material(cs.find(c => c.color[0] > 0.8 && c.color[0] < 0.9)),
    lamp: material(cs.find(c => c.primitive.material === 2 && c.color[0] > 0.99)) };
}

// Small fittings use a shared-vertex rounded chamfer, rather than tessellated faces.
function rb(material, x, y, z, w, h, d, radius = 0.004) {
  const half = [w / 2, h / 2, d / 2], center = [x, y, z], r = Math.min(radius, ...half.map(n => n * 0.85));
  const part = { material, positions: [], normals: [], uvs: [], indices: [] }, ids = new Map();
  const key = (axis, signs) => axis + '/' + signs.join(',');
  for (let axis = 0; axis < 3; axis++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const signs = [sx, sy, sz], id = part.positions.length / 3;
    const p = half.map((n, k) => center[k] + signs[k] * (n - (k === axis ? 0 : r)));
    ids.set(key(axis, signs), id); part.positions.push(...p);
    part.normals.push(...signs.map((s, k) => k === axis ? s : 0));
    part.uvs.push((p[0] + p[2]) / 0.3, p[1] / 0.3);
  }
  function face(vertices) {
    const ps = vertices.slice(0, 3).map(i => part.positions.slice(i * 3, i * 3 + 3));
    const a = ps[1].map((n, k) => n - ps[0][k]), b = ps[2].map((n, k) => n - ps[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const middle = ps[0].map((_, k) => ps.reduce((s, p) => s + p[k], 0) / 3 - center[k]);
    if (n.reduce((s, v, k) => s + v * middle[k], 0) < 0) vertices.reverse();
    for (let i = 1; i < vertices.length - 1; i++) part.indices.push(vertices[0], vertices[i], vertices[i + 1]);
  }
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const others = [0, 1, 2].filter(k => k !== axis);
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(pair => {
      const signs = [0, 0, 0]; signs[axis] = sign; others.forEach((k, i) => signs[k] = pair[i]); return ids.get(key(axis, signs));
    }));
  }
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const c = 3 - a - b, signs = [0, 0, 0]; signs[a] = sa; signs[b] = sb;
    signs[c] = -1; const a0 = ids.get(key(a, signs)), b0 = ids.get(key(b, signs));
    signs[c] = 1; face([a0, b0, ids.get(key(b, signs)), ids.get(key(a, signs))]);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) face([0, 1, 2].map(axis => ids.get(key(axis, [sx, sy, sz]))));
  part.box = { min: center.map((n, k) => n - half[k]), max: center.map((n, k) => n + half[k]) };
  allParts().push(part); return part;
}
function bolt(m, x, y, z, axis = 'x', radius = 0.008) { return cylinder(m, x, y, z, radius, 0.004, { axis, seg: 6, res: 10 }); }

function initialDetails(row, s, ink, label, red) {
  const scooter = row.short.includes('delivery'), v = Number(row.short.match(/-(00[123])-v1/)[1]) - 1;
  const zShift = scooter ? 0 : row.d > 1.8 ? -0.0525 : -0.0475;
  const z = n => n + zShift;
  const handleY = 0.92939827 + v * 0.035;
  // Perforated grips, brake levers, a speedometer, and a warm ribbed headlamp lens.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) cylinder(s.metal, sign * (0.166 + i * 0.013), handleY, z(-0.4103), 0.021, 0.003, { axis: 'x', seg: 8, res: 10 });
    rb(s.metal, sign * 0.174, handleY - 0.024, z(-0.4403), 0.09, 0.008, 0.009, 0.003);
    bolt(s.metal, sign * 0.12, handleY - 0.007, z(-0.421), 'y', 0.007);
  }
  rb(ink, 0, handleY + 0.006, z(-0.411), 0.08, 0.018, 0.048, 0.007);
  rb(s.ivory, 0, handleY + 0.016, z(-0.411), 0.056, 0.003, 0.031, 0.003);
  rb(s.seat, 0, handleY + 0.018, z(-0.411), 0.026, 0.002, 0.003, 0.001);
  for (const dx of [-0.055, -0.028, 0, 0.028, 0.055]) rb(s.ivory, dx, 0.718, z(-0.433), 0.003, 0.067, 0.002, 0.0007);
  sticker(label, 2, 0, 0.548, z(-0.4015), 0.16, 0.075, '-z');
  // Saddle welting and stitched top panels stay within the original seat footprint.
  const sc = s.seatBox, seatZ = (sc.min[2] + sc.max[2]) / 2;
  for (const sign of [-1, 1]) {
    rb(s.metal, sign * 0.208, 0.695, seatZ, 0.003, 0.004, 0.43, 0.001);
    for (const dz of [-0.14, 0, 0.14]) rb(ink, sign * 0.14, 0.740, seatZ + dz, 0.034, 0.002, 0.003, 0.0008);
  }
  // Body service hatches, fasteners, and a small maker badge, on both original colored sides.
  for (const sign of [-1, 1]) {
    rb(s.body, sign * 0.201, 0.492, z(0.13), 0.008, 0.23, 0.36, 0.004);
    for (const dz of [-0.008, 0.268]) for (const yy of [0.407, 0.577]) bolt(s.metal, sign * 0.207, yy, z(dz), 'x', 0.006);
    sticker(label, scooter ? 3 : 4, sign * 0.206, 0.501, z(0.12), 0.14, 0.067, sign > 0 ? '+x' : '-x');
  }
  const rear = s.cs.filter(c => c.primitive.material === 0 && near(c.color[0], s.primary.color[0]) && c.min[2] > 0.2 && c.max[1] > 0.78)[0];
  const lo = rear.min, hi = rear.max, cargoZ = (lo[2] + hi[2]) / 2;
  // Inset rear panels leave the original silhouette and rearward extent intact.
  const rearSurface = hi[2] - 0.0105;
  if (scooter) {
    sticker(label, 0, 0, row.h - 0.19, rearSurface, 0.235, 0.11, '+z');
    for (const dx of [-0.145, 0.145]) rb(red, dx, 0.767, rearSurface + 0.002, 0.065, 0.019, 0.003, 0.003);
    sticker(label, 6 + v, 0, 0.439, z(0.571), 0.114, 0.055, '+z');
  } else {
    sticker(label, 6 + v, 0, 0.574, rearSurface, 0.20, 0.088, '+z');
    for (const dx of [-0.258, 0.258]) {
      rb(s.metal, dx, 0.704, hi[2] - 0.006, 0.035, 0.074, 0.008, 0.004);
      rb(ink, dx, 0.707, hi[2] - 0.0015, 0.014, 0.022, 0.002, 0.001);
      cylinder(s.metal, dx, 0.487, hi[2] - 0.005, 0.0045, 0.09, { axis: 'x', seg: 8, res: 10 });
      rb(red, dx, 0.554, rearSurface + 0.002, 0.063, 0.028, 0.004, 0.004);
    }
  }
  if (scooter) {
    // Delivery box seam, latch, carrying handles, hinges, and corner protector plates.
    const top = row.h - 0.035;
    for (const sign of [-1, 1]) {
      box(ink, sign * 0.2304, top - 0.011, cargoZ, 0.002, 0.008, 0.367);
      rb(s.metal, sign * 0.232, top - 0.11, cargoZ, 0.004, 0.017, 0.117, 0.002);
      for (const dz of [-0.063, 0.063]) rb(s.metal, sign * 0.232, top - 0.1, cargoZ + dz, 0.007, 0.034, 0.014, 0.003);
      sticker(label, 0, sign * 0.2317, top - 0.204, cargoZ, 0.19, 0.105, sign > 0 ? '+x' : '-x');
      for (const dz of [-0.175, 0.175]) rb(s.metal, sign * 0.231, 0.78, cargoZ + dz, 0.005, 0.047, 0.026, 0.003);
    }
    rb(s.metal, 0, top - 0.038, hi[2] + 0.003, 0.05, 0.065, 0.006, 0.003);
    rb(ink, 0, top - 0.036, hi[2] + 0.0065, 0.025, 0.014, 0.002, 0.001);
    for (const dx of [-0.13, 0.13]) rb(s.metal, dx, top - 0.012, lo[2] - 0.003, 0.055, 0.033, 0.006, 0.003);
    rb(red, 0, 0.585, z(0.574), 0.10, 0.033, 0.008, 0.004);
  } else {
    // Open/covered cargo bed, side reinforcing ribs, tie-down fittings, and wooden floor joints.
    for (const sign of [-1, 1]) {
      for (const dz of [-0.205, 0.205]) {
        rb(s.body, sign * 0.361, 0.622, cargoZ + dz, 0.012, 0.282, 0.026, 0.004);
        for (const yy of [0.505, 0.735]) bolt(s.metal, sign * 0.370, yy, cargoZ + dz, 'x', 0.007);
      }
      sticker(label, 1, sign * 0.3617, 0.62, cargoZ, 0.23, 0.105, sign > 0 ? '+x' : '-x');
      for (const dz of [-0.26, 0.26]) {
        rb(s.metal, sign * 0.365, 0.737, cargoZ + dz, 0.02, 0.035, 0.043, 0.004);
        rb(ink, sign * 0.378, 0.737, cargoZ + dz, 0.004, 0.014, 0.022, 0.002);
      }
    }
    for (const dx of [-0.24, -0.08, 0.08, 0.24]) box(ink, dx, 0.480, cargoZ, 0.002, 0.001, 0.59);
  }
}

function serviceDetails(row, s, ink, label) {
  const shift = row.short.includes('delivery') ? 0 : row.d > 1.8 ? -0.0525 : -0.0475;
  rb(s.seat, 0, 0.3128, -0.397 + shift, 0.235, 0.005, 0.245, 0.006);
  for (let i = 0; i < 5; i++) box(ink, 0, 0.316, -0.488 + shift + i * 0.041, 0.209, 0.002, 0.004);
  for (const sign of [-1, 1]) {
    rb(s.seat, sign * 0.22, 0.326, 0.12 + shift, 0.029, 0.022, 0.13, 0.006);
    for (let i = 0; i < 4; i++) box(ink, sign * 0.2056, 0.36 + i * 0.018, 0.358 + shift, 0.002, 0.005, 0.105 - i * 0.008);
    sticker(label, 5, sign * 0.2069, 0.585, -0.058 + shift, 0.061, 0.036, sign > 0 ? '+x' : '-x');
  }
}

function rim(material, cx, cy, cz) {
  const segments = 20, rings = 4, radius = 0.187, tube = 0.0045;
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let i = 0; i < segments; i++) for (let j = 0; j < rings; j++) {
    const a = i / segments * Math.PI * 2, b = j / rings * Math.PI * 2;
    const r = radius + tube * Math.sin(b);
    p.positions.push(cx + tube * Math.cos(b), cy + r * Math.cos(a), cz + r * Math.sin(a));
    p.normals.push(Math.cos(b), Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a));
    p.uvs.push(i / segments, j / rings);
    const k = i * rings + j, n = i * rings + (j + 1) % rings;
    const k1 = ((i + 1) % segments) * rings + j, n1 = ((i + 1) % segments) * rings + (j + 1) % rings;
    p.indices.push(k, n, n1, k, n1, k1);
  }
  p.box = bounds(p.positions); allParts().push(p);
}

function finishingDetails(row, s, ink, label) {
  const scooter = row.short.includes('delivery'), v = Number(row.short.match(/-(00[123])-v1/)[1]) - 1;
  const tires = s.cs.filter(c => c.primitive.material === 0 && c.ids.length > 1000);
  for (const tire of tires) {
    const y = (tire.min[1] + tire.max[1]) / 2, z = (tire.min[2] + tire.max[2]) / 2;
    for (const sign of [-1, 1]) {
      rim(s.metal, sign * 0.0105, y, z);
      bolt(s.metal, sign * 0.067, y, z, 'x', 0.011);
    }
  }
  const cargo = s.cs.find(c => c.primitive.material === 0 && c.ids.length === 144 && near(c.color[0], s.primary.color[0]));
  const z = (cargo.min[2] + cargo.max[2]) / 2;
  if (scooter) {
    if (v === 1) {
      for (const sign of [-1, 1]) for (const dz of [-0.172, 0.172]) rb(s.metal, sign * 0.231, row.h - 0.076, z + dz, 0.005, 0.046, 0.027, 0.003);
    } else if (v === 2) {
      for (const sign of [-1, 1]) {
        box(ink, sign * 0.2311, 0.903, z, 0.002, 0.003, 0.374);
        rb(s.metal, sign * 0.232, 0.903, z - 0.147, 0.006, 0.035, 0.023, 0.003);
      }
    }
  } else if (v === 2) {
    // The pink variant retains its ivory lid, with hardware beneath the overhang.
    for (const dx of [-0.23, 0.23]) {
      rb(s.metal, dx, 0.773, cargo.max[2] + 0.003, 0.07, 0.026, 0.005, 0.003);
      rb(s.metal, dx, 0.780, cargo.min[2] - 0.003, 0.055, 0.028, 0.005, 0.003);
    }
    sticker(label, 10, 0.3618, 0.736, z, 0.09, 0.032, '+x');
  } else {
    // Folded tie-down webbing and its buckle sit inside the existing open cargo bed.
    rb(s.ivory, -0.10, 0.495, z + 0.18, 0.24, 0.03, 0.118, 0.008);
    rb(s.ivory, -0.10, 0.518, z + 0.18, 0.222, 0.019, 0.103, 0.006);
    rb(ink, -0.10, 0.529, z + 0.18, 0.021, 0.003, 0.108, 0.001);
    rb(s.metal, -0.10, 0.532, z + 0.169, 0.039, 0.006, 0.025, 0.002);
    if (v === 1) {
      rb(s.ivory, 0.154, 0.504, z + 0.186, 0.118, 0.047, 0.092, 0.007);
      rb(s.metal, 0.154, 0.530, z + 0.186, 0.045, 0.006, 0.023, 0.002);
    }
  }
}

function fitCatalog(row) {
  const parts = allParts(), min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const glb = readGlb(`${ORIGINALS}/${row.short}.glb`), materials = [];
  const s = sourceModels(glb, materials);
  const ink = materials.push({ name: 'Recesses and seams', color: [...PALETTE.charcoal.map(n => linear(n)), 1] }) - 1;
  const label = materials.push({ name: 'Shared Korean vehicle markings', texture: 4 }) - 1;
  const red = materials.push({ name: 'Rear safety reflector', color: [...PALETTE.blush.map(n => linear(n)), 1] }) - 1;
  initialDetails(row, s, ink, label, red);
  serviceDetails(row, s, ink, label);
  finishingDetails(row, s, ink, label);
  fitCatalog(row);
  const textures = [
    await paintTexture(PALETTE.white, { size: 128, seed: 183, chips: 1 }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 183 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 183 }),
    await woodTexture({ base: PALETTE.white, grain: WOODS.oak.grain }, { size: 128, seed: 183, marks: false }),
    await atlas(),
  ];
  return { materials, textures, bake: { far: 0.12, strength: 0.24, rays: 32 } };
}
