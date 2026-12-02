import { allParts, roundedBox, cylinder } from '../../kit.mjs';
import { original, components, bounds } from './_bundle-prp227-source.mjs';
import { textures as makeTextures, violinArtwork, neutral, TILES } from './_bundle-prp227-textures.mjs';

const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const tint = (c, k) => c.map(v => Math.min(1, v * k));

function layout(short) {
  const v2 = short.includes('-002-');
  if (short.includes('dancer')) return { kind: 'dance', torso: 19, hips: 18, shoes: [0, 9], legs: [1, 10], neck: 44, head: 45, hair: v2 ? [48, 49, 50, 51, 52, 53, 54, 55] : [48, 49, 50], ribbon: v2 ? 60 : 55, trim: v2 ? [57, 58, 59] : [52, 53, 54], badge: v2 ? 68 : 63, pupils: v2 ? [62, 64] : [57, 59], hands: [26, 38] };
  if (short.includes('violin-player')) return { kind: 'violin', torso: 13, hips: 12, shoes: [0, 6], legs: [1, 7], neck: 36, head: 37, hair: v2 ? [40, 41, 42, 43, 44, 45, 46, 47] : [40, 41, 42], body: v2 ? 54 : 49, bow: v2 ? 55 : 50, fingerboard: v2 ? 56 : 51, strings: v2 ? [57, 58, 59] : [52, 53, 54], trim: v2 ? [49, 50] : [44, 45], badge: v2 ? 67 : 62, pupils: v2 ? [61, 63] : [56, 58], hands: [19, 30] };
  return { kind: 'theatre', torso: 13, hips: 12, shoes: [0, 6], legs: [1, 7], neck: 36, head: 37, hair: v2 ? [40] : [40, 41, 42, 43], trim: v2 ? [42, 43] : [45, 46], hat: v2 ? 45 : 48, brim: v2 ? 46 : 49, pouch: v2 ? 47 : 50, board: v2 ? 48 : 51, paper: v2 ? 49 : 52, rules: v2 ? [50, 51, 52] : [53, 54], badge: v2 ? 60 : 62, pupils: v2 ? [54, 56] : [56, 58], hands: [19, 30] };
}

// Weld the original triangle soup, averaging only within its own connected
// anatomical component. No vertex moves: head, neck, arms, fingers and feet
// retain the original's exact size, centre, contact and pose.
function copy(source, material, { uvScale = 0.2, tile, smooth = true, frontMaterial, limb } = {}) {
  const buckets = new Map();
  for (let t = 0; t < source.indices.length; t += 3) {
    const tri = source.indices.slice(t, t + 3), front = frontMaterial !== undefined && tri.reduce((n, i) => n + source.normals[i * 3 + 2], 0) / 3 > 0.52;
    const mat = front ? frontMaterial : material;
    if (!buckets.has(mat)) buckets.set(mat, { material: mat, positions: [], normals: [], uvs: [], indices: [], map: new Map(), sums: [] });
    const p = buckets.get(mat);
    for (const i of tri) {
      const pos = source.positions.slice(i * 3, i * 3 + 3);
      let n = source.normals.slice(i * 3, i * 3 + 3);
      // Continuous trouser-fabric lighting over the original overlapping knee
      // pieces avoids a dark horizontal ring, while every vertex stays put.
      if (limb) {
        const t = Math.max(0, Math.min(1, (pos[1] - limb[0][1]) / (limb[1][1] - limb[0][1]))), c = mix(limb[0], limb[1], t);
        const radial = [pos[0] - c[0], 0, pos[2] - c[2]];
        if (Math.hypot(...radial) > 0.0005) n = unit(mix(n, unit(radial), 0.9));
      }
      const key = pos.map(v => v.toFixed(7)).join(',') + (smooth ? '' : ':' + n.map(v => v.toFixed(5)).join(','));
      let j = p.map.get(key);
      if (j === undefined) {
        j = p.positions.length / 3; p.map.set(key, j); p.positions.push(...pos); p.sums.push([0, 0, 0]);
        if (tile || front) {
          const u = (pos[0] - source.box.min[0]) / source.box.size[0], v = 1 - (pos[1] - source.box.min[1]) / source.box.size[1], rect = tile || [0, 0, 512, 512];
          p.uvs.push((rect[0] + u * rect[2]) / 512, (rect[1] + v * rect[3]) / 512);
        } else p.uvs.push(pos[0] / uvScale, pos[1] / uvScale + pos[2] * 0.37 / uvScale);
      }
      for (let k = 0; k < 3; k++) p.sums[j][k] += n[k];
      p.indices.push(j);
    }
  }
  for (const p of buckets.values()) { p.normals = p.sums.flatMap(unit); p.box = bounds(p.positions); delete p.sums; delete p.map; allParts().push(p); }
}

function zAt(part, x, y, front = true) {
  let z = front ? -Infinity : Infinity;
  const P = part.positions, I = part.indices;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const den = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / den;
    const v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / den;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const at = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2];
    z = front ? Math.max(z, at) : Math.min(z, at);
  }
  return Number.isFinite(z) ? z : null;
}

function stroke(part, material, path, width = 0.002, front = true, lift = 0.00065) {
  const positions = [], normals = [], uvs = [], indices = [], sign = front ? 1 : -1;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue;
    const dx = -(b[1] - a[1]) / len * width / 2, dy = (b[0] - a[0]) / len * width / 2;
    const q = [[a[0] - dx, a[1] - dy], [b[0] - dx, b[1] - dy], [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]];
    const zz = q.map(([x, y]) => zAt(part, x, y, front)); if (zz.some(z => z === null)) continue;
    const base = positions.length / 3;
    q.forEach(([x, y], j) => { positions.push(x, y, zz[j] + sign * lift); normals.push(0, 0, sign); uvs.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); });
    indices.push(...(front ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  if (positions.length) allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions), decal: true });
}

function line(part, material, a, b, width = 0.002, front = true, pieces = 12) {
  stroke(part, material, Array.from({ length: pieces + 1 }, (_, i) => mix(a, b, i / pieces)), width, front);
}
function patch(part, material, tile, inset = 0.002) {
  const [x, y] = part.box.center, [w, h] = part.box.size, z = part.box.max[2] + 0.00025;
  const P = [x - w / 2 + inset, y - h / 2 + inset, z, x + w / 2 - inset, y - h / 2 + inset, z, x + w / 2 - inset, y + h / 2 - inset, z, x - w / 2 + inset, y + h / 2 - inset, z];
  const [u, v, tw, th] = tile.map(n => n / 512);
  allParts().push({ material, positions: P, normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [u, v + th, u + tw, v + th, u + tw, v, u, v], indices: [0, 1, 2, 0, 2, 3], box: bounds(P), decal: true });
}
function spot(part, material, x, y, rx, ry = rx, front = true) {
  const z = zAt(part, x, y, front); if (z === null) return;
  const positions = [x, y, z + (front ? 1 : -1) * 0.0009], indices = [], normals = [0, 0, front ? 1 : -1], uvs = [0.5, 0.5];
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; positions.push(x + Math.cos(a) * rx, y + Math.sin(a) * ry, positions[2]); normals.push(0, 0, front ? 1 : -1); uvs.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)); if (i) indices.push(...(front ? [0, i, i + 1] : [0, i + 1, i])); }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions), decal: true });
}

export default async function make(row) {
  const source = original(row.short), C = components(source), L = layout(row.short), ratios = [row.w / source.bounds.size[0], row.h / source.bounds.size[1], row.d / source.bounds.size[2]];
  for (const p of C) { p.positions = p.positions.map((v, i) => (v - (i % 3 === 1 ? source.bounds.min[1] : source.bounds.center[i % 3])) * ratios[i % 3]); p.normals = p.normals.flatMap((_, i, a) => i % 3 ? [] : unit(a.slice(i, i + 3).map((v, k) => v / ratios[k]))); p.box = bounds(p.positions); }
  const materials = [], cache = new Map();
  function mat(name, color, texture) {
    const key = color.join(',') + ':' + texture;
    if (cache.has(key)) return cache.get(key);
    const index = materials.length;
    materials.push({ name, color: [...color.map((v, i) => texture !== undefined && texture < 3 ? v / neutral[i] : v), 1], ...(texture === undefined ? {} : { texture }) });
    cache.set(key, index); return index;
  }
  const top = C[L.torso].color, pants = C[L.legs[0]].color, hair = C[L.hair[0]].color, skin = C[L.head].color, ivory = C[L.trim[0]].color, ink = C.find(p => p.color[0] > 0.32 && p.color[0] < 0.34)?.color || C[L.shoes[0]].color;
  const tex = await makeTextures(ivory, ink), atlas = mat('Korean performance labels · original ivory', [1, 1, 1], 3);
  const seam = mat('Clothing tailoring · same original hue', tint(top, 0.72)), thread = mat('Tonal topstitch', tint(top, 1.12)), trouserSeam = mat('Original trouser seam', tint(pants, 0.67)), shoeStitch = mat('Original shoe stitching', tint(C[L.shoes[0]].color, 1.45)), hairLine = mat('Hair strand shade', tint(hair, 0.76)), hairLight = mat('Hair strand sheen', tint(hair, 1.16)), trim = mat('Original ivory thread', ivory), blue = mat('Original equipment blue', ink), dark = mat('Original shoe and eye dark', C[L.shoes[0]].color), nail = mat('Skin details · original skin hue', tint(skin, 1.1));
  let soundboard;
  if (L.kind === 'violin') { tex.push(await violinArtwork()); soundboard = mat('Warm wood soundboard · original wood hue', C[L.body].color.map((v, i) => v / neutral[i]), 4); }
  for (const [i, p] of C.entries()) {
    const start = allParts().length;
    const isSkin = p.color.every((v, k) => Math.abs(v - skin[k]) < 1e-5), isHair = L.hair.includes(i), isWood = [L.body, L.bow, L.pouch].includes(i);
    let texture = p.material === 2 || isSkin ? undefined : isWood ? 2 : isHair || L.shoes.includes(i) ? 1 : 0;
    if (L.strings?.includes(i) || i === L.fingerboard || L.rules?.includes(i)) texture = undefined;
    const m = mat(`Original component ${i}${isSkin ? ' · skin' : isHair ? ' · hair' : ''}`, p.color, texture);
    // The carried board, paper and other originally rectangular accessories
    // acquire tiny edge radii inside their exact original bounding boxes.
    if ([L.board, L.paper, L.pouch, L.brim, L.badge, ...L.trim].includes(i) && p.indices.length === 36) {
      const [x, y, z] = p.box.center, [w, h, d] = p.box.size;
      roundedBox(m, x, y, z, w, h, d, Math.min(0.005, Math.min(w, h, d) * 0.23), { seg: 1, res: 2, uv: 0.2 });
    } else {
      const legBase = L.kind !== 'dance' && ((i >= 1 && i <= 5) ? 0 : (i >= 7 && i <= 11) ? 6 : -1);
      const limb = typeof legBase === 'number' && legBase >= 0 ? [C[legBase + 5].box.center, C[legBase + 2].box.center] : undefined;
      copy(p, m, { frontMaterial: i === L.body ? soundboard : undefined, limb });
    }
    for (const result of allParts().slice(start)) result.sourceComponent = i;
  }

  // Tailoring follows the original surface, leaving silhouette and skin alone.
  const torso = C[L.torso], [cx, cy] = torso.box.center, [tw, th] = torso.box.size, y0 = torso.box.min[1], y1 = torso.box.max[1];
  stroke(torso, seam, Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i / 12 * Math.PI; return [cx + Math.cos(a) * tw * 0.155, y1 - 0.019 + Math.sin(a) * 0.045]; }), 0.004);
  line(torso, seam, [cx - tw * 0.32, y0 + th * 0.09], [cx + tw * 0.32, y0 + th * 0.09], 0.003);
  line(torso, thread, [cx - tw * 0.29, y0 + th * 0.105], [cx + tw * 0.29, y0 + th * 0.105], 0.0013);
  line(torso, seam, [cx, y0 + 0.04], [cx, y1 - 0.07], 0.0025, false, 16);
  stroke(torso, seam, [[cx - tw * 0.4, cy + th * 0.19], [cx - tw * 0.18, cy + th * 0.24], [cx, cy + th * 0.25], [cx + tw * 0.18, cy + th * 0.24], [cx + tw * 0.4, cy + th * 0.19]], 0.0025, false);
  for (const side of [-1, 1]) line(torso, seam, [cx + side * tw * 0.31, y0 + 0.065], [cx + side * tw * 0.37, cy + th * 0.1], 0.0023);
  patch(C[L.badge], atlas, TILES[L.kind]);
  // Arm details use each posed sleeve's own surface, including the raised arm.
  const shoulders = L.kind === 'dance' ? [21, 33] : [15, 26], cuffs = L.kind === 'dance' ? [22, 34] : [18, 29];
  for (const si of shoulders) {
    const p = C[si], [x, y] = p.box.center, [w, h] = p.box.size;
    stroke(p, seam, [[x - w * 0.3, y + h * 0.1], [x - w * 0.08, y + h * 0.27], [x + w * 0.18, y + h * 0.22]], 0.0023);
  }
  for (const ci of cuffs) {
    const p = C[ci], [x, y] = p.box.center, [w, h] = p.box.size;
    for (const off of [-0.12, 0.04]) line(p, seam, [x - w * 0.31, y + h * off], [x + w * 0.31, y + h * off], 0.0017, true, 6);
  }
  for (const pi of L.trim) {
    const p = C[pi], [x, y] = p.box.center, [w, h] = p.box.size;
    if (h > w * 1.5) { line(p, thread, [x - w * 0.3, y - h * 0.43], [x - w * 0.3, y + h * 0.43], 0.0012); line(p, thread, [x + w * 0.3, y - h * 0.43], [x + w * 0.3, y + h * 0.43], 0.0012); }
  }
  for (const li of L.legs) {
    const p = C[li], [x, y] = p.box.center, [w, h] = p.box.size;
    line(p, trouserSeam, [x - w * 0.12, y - h * 0.38], [x - w * 0.12, y + h * 0.36], 0.0018);
    line(p, trouserSeam, [x - w * 0.32, y - h * 0.38], [x + w * 0.32, y - h * 0.38], 0.0022);
    line(p, trouserSeam, [x, y - h * 0.34], [x, y + h * 0.32], 0.0018, false);
  }
  for (const si of L.shoes) {
    const p = C[si], [x] = p.box.center, [w, h] = p.box.size;
    const y = p.box.min[1] + h * 0.38;
    stroke(p, shoeStitch, [[x - w * 0.34, y + 0.007], [x - w * 0.22, y], [x, y - 0.004], [x + w * 0.22, y], [x + w * 0.34, y + 0.007]], 0.0021);
    for (let i = 0; i < 3; i++) line(p, shoeStitch, [x - w * 0.13, y + h * (0.16 + i * 0.085)], [x + w * 0.13, y + h * (0.16 + i * 0.085)], 0.0025, true, 4);
    line(p, dark, [x - w * 0.2, p.box.min[1] + h * 0.22], [x + w * 0.2, p.box.min[1] + h * 0.22], 0.003);
    stroke(p, shoeStitch, [[x - w * 0.21, y + h * 0.2], [x - w * 0.2, y - h * 0.04], [x + w * 0.2, y - h * 0.04], [x + w * 0.21, y + h * 0.2]], 0.0017, false);
  }
  // Pocket topstitch and corner bar tacks on the original rear hip panel.
  const hips = C[L.hips], [hipX, hipY] = hips.box.center, [hipW, hipH] = hips.box.size;
  for (const sign of [-1, 1]) {
    const x = hipX + sign * hipW * 0.235, y = hipY - hipH * 0.16, pw = hipW * 0.18, ph = hipH * 0.25;
    const pocket = [[x - pw / 2, y + ph / 2], [x - pw / 2, y - ph * 0.27], [x, y - ph / 2], [x + pw / 2, y - ph * 0.27], [x + pw / 2, y + ph / 2], [x - pw / 2, y + ph / 2]];
    stroke(hips, trouserSeam, pocket, 0.0018, false);
    for (const corner of [-1, 1]) line(hips, trouserSeam, [x + corner * pw * 0.43, y + ph * 0.48], [x + corner * pw * 0.43, y + ph * 0.28], 0.002, false, 1);
  }
  for (const hi of L.hair) {
    const p = C[hi], [x, y] = p.box.center, [w, h] = p.box.size;
    const small = h < 0.15 && w < 0.12, segments = small ? 4 : 8;
    for (const side of [true, false]) for (const t of small ? [-0.15, 0.15] : [-0.24, 0, 0.24]) {
      stroke(p, t === 0 ? hairLight : hairLine, Array.from({ length: segments + 1 }, (_, i) => { const f = i / segments; return [x + w * (t + Math.sin(f * Math.PI) * 0.065), y + h * (0.34 - f * 0.67)]; }), small ? 0.0013 : 0.0017, side);
    }
  }
  for (const pi of L.pupils) { const p = C[pi]; spot(p, trim, p.box.center[0] - p.box.size[0] * 0.16, p.box.center[1] + p.box.size[1] * 0.17, 0.0016, 0.0021); }
  for (const hi of L.hands) { const p = C[hi]; for (let i = -1; i <= 1; i++) spot(p, nail, p.box.center[0] + i * 0.014, p.box.center[1] + 0.02, 0.0021, 0.0031); }

  if (L.kind === 'dance') {
    const hip = C[L.hips], [x, y] = hip.box.center, [w, h] = hip.box.size;
    line(hip, seam, [x - w * 0.33, y + h * 0.1], [x + w * 0.33, y + h * 0.1], 0.003);
    patch(C[L.trim.at(-1)], atlas, TILES.rhythm);
    const cordY = y - h * 0.08;
    stroke(hip, trim, [[x, cordY], [x - 0.025, cordY + 0.011], [x - 0.033, cordY - 0.004], [x - 0.012, cordY - 0.009], [x, cordY], [x + 0.023, cordY + 0.01], [x + 0.032, cordY - 0.005], [x + 0.012, cordY - 0.009], [x, cordY]], 0.0022);
    for (const sign of [-1, 1]) line(hip, trim, [x, cordY], [x + sign * 0.013, cordY - 0.033], 0.0022, true, 4);
    const ribbon = C[L.ribbon];
    // A narrow centre stitch follows the original zigzag streamer.
    const unique = [], seen = new Set();
    for (let i = 0; i < ribbon.positions.length; i += 3) { const p = ribbon.positions.slice(i, i + 3), key = p.map(v => v.toFixed(6)).join(','); if (!seen.has(key)) { seen.add(key); unique.push(p); } }
    const centers = [];
    // Four eight-sided rings, with cap centres interleaved by the original
    // triangle ordering. Group their y-coordinates into four fixed ranges.
    for (let i = 0; i < 4; i++) {
      const target = ribbon.box.max[1] - ribbon.box.size[1] * i / 3;
      const near = unique.filter(p => Math.abs(p[1] - target) < ribbon.box.size[1] * 0.105);
      if (near.length) centers.push([near.reduce((s, p) => s + p[0], 0) / near.length, near.reduce((s, p) => s + p[1], 0) / near.length]);
    }
    stroke(ribbon, thread, centers, 0.003);
    // Stitched pocket opening on each original shorts panel.
    for (const li of L.legs) { const p = C[li], [lx, ly] = p.box.center; stroke(p, seam, [[lx - 0.035, ly + 0.105], [lx - 0.02, ly + 0.065], [lx + 0.022, ly + 0.045]], 0.0022); }
  } else if (L.kind === 'violin') {
    const body = C[L.body], [x, y] = body.box.center, [w, h] = body.box.size, wood = mat('Instrument bridge · original warm wood', tint(body.color, 1.12), 2);
    const z = zAt(body, x, y) + 0.002;
    roundedBox(wood, x, y, z, w * 0.31, 0.012, 0.008, 0.002, { seg: 1, res: 2 });
    const tail = mat('Instrument fittings · original fingerboard', C[L.fingerboard].color, 1);
    line(body, tail, [x, y - h * 0.33], [x, y - h * 0.19], w * 0.18);
    for (const dx of [-0.018, -0.006, 0.006, 0.018]) line(body, blue, [x + dx, y - h * 0.2], [x + dx * 0.55, y + h * 0.4], 0.00125);
    const neck = C[L.fingerboard];
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
      const yy = neck.box.max[1] - 0.025 - i * 0.028, xx = neck.box.center[0] + side * 0.023, zz = zAt(neck, neck.box.center[0], yy) || neck.box.center[2];
      cylinder(tail, xx, yy, zz, 0.005, 0.012, { axis: 'x', seg: 8, res: 1 });
    }
    const bow = C[L.bow], ends = [bow.box.min[1], bow.box.max[1]].map(target => {
      const pts = [];
      for (let i = 0; i < bow.positions.length; i += 3) if (Math.abs(bow.positions[i + 1] - target) < bow.box.size[1] * 0.045) pts.push(bow.positions.slice(i, i + 3));
      return [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    });
    const a = mix(ends[0], ends[1], 0.04), b = mix(ends[0], ends[1], 0.96);
    line(bow, trim, a, b, 0.0018, true, 30);
    const frog = mix(ends[0], ends[1], 0.11);
    roundedBox(tail, frog[0], frog[1], frog[2] + 0.002, 0.015, 0.014, 0.012, 0.002, { seg: 1, res: 2 });
    // Ivory cuffs remain ivory; the original blue tie keeps its own colour.
    for (const li of L.trim) { const p = C[li], [tx, ty] = p.box.center; line(p, seam, [tx - p.box.size[0] * 0.34, ty - p.box.size[1] * 0.3], [tx + p.box.size[0] * 0.34, ty - p.box.size[1] * 0.3], 0.0015); }
  } else {
    patch(C[L.paper], atlas, TILES.script, 0.003);
    const board = C[L.board], [x, y] = board.box.center, [w, h] = board.box.size;
    const clipZ = C[L.paper].box.max[2] + 0.001;
    roundedBox(blue, x, board.box.max[1] - 0.012, clipZ, w * 0.2, 0.021, 0.009, 0.003, { seg: 1, res: 2 });
    roundedBox(dark, x, board.box.max[1] - 0.01, clipZ + 0.0047, w * 0.09, 0.004, 0.001, 0.0004, { seg: 1, res: 2 });
    for (const yy of [-0.07, 0.045]) {
      cylinder(blue, x - w * 0.455, y + yy, C[L.paper].box.max[2] + 0.0003, 0.0045, 0.002, { axis: 'z', seg: 8, res: 1 });
    }
    const cap = C[L.hat], [hx, hy] = cap.box.center, [hw, hh] = cap.box.size;
    for (const front of [true, false]) {
      line(cap, seam, [hx - hw * 0.32, hy - hh * 0.12], [hx + hw * 0.32, hy - hh * 0.12], 0.003, front);
      for (const sign of [-1, 1]) stroke(cap, thread, [[hx + sign * hw * 0.1, hy + hh * 0.3], [hx + sign * hw * 0.18, hy + hh * 0.14], [hx + sign * hw * 0.24, hy - hh * 0.08]], 0.0016, front);
    }
    const brim = C[L.brim];
    line(brim, seam, [brim.box.center[0] - brim.box.size[0] * 0.38, brim.box.center[1]], [brim.box.center[0] + brim.box.size[0] * 0.38, brim.box.center[1]], 0.0016, true, 8);
    // Exposed page-edge rules remain inside the original ivory sheet.
    const paper = C[L.paper];
    for (const sign of [-1, 1]) line(paper, blue, [paper.box.center[0] + sign * paper.box.size[0] * 0.454, paper.box.min[1] + 0.015], [paper.box.center[0] + sign * paper.box.size[0] * 0.454, paper.box.max[1] - 0.026], 0.00065, true, 6);
    const pouch = C[L.pouch], [px, py] = pouch.box.center, [pw, ph] = pouch.box.size, stitch = mat('Pouch edge · original warm tan', tint(pouch.color, 0.72));
    stroke(pouch, stitch, [[px - pw * 0.37, py + ph * 0.3], [px, py + ph * 0.12], [px + pw * 0.37, py + ph * 0.3]], 0.002);
    spot(pouch, blue, px, py + ph * 0.14, 0.004);
    line(pouch, stitch, [px - pw * 0.36, py - ph * 0.38], [px + pw * 0.36, py - ph * 0.38], 0.0016);
  }

  // Surface stitches can meet the original's foremost shoe vertex. Confine
  // their submillimetre lift to the catalog envelope, without rescaling parts.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = Math.max(-row.w / 2, Math.min(row.w / 2, p.positions[i]));
      p.positions[i + 1] = Math.max(0, Math.min(row.h, p.positions[i + 1]));
      p.positions[i + 2] = Math.max(-row.d / 2, Math.min(row.d / 2, p.positions[i + 2]));
    }
    p.box = bounds(p.positions);
  }
  const pointCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`prp227 hard point budget: ${pointCount}`);
  if (tex.length > 6) throw new Error('prp227 texture budget');
  return { materials, textures: tex, bake: { rays: 24, far: 0.045, strength: 0.10 } };
}
