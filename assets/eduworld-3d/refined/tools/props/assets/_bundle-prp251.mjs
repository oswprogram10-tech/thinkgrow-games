// Six birds: original proportions, pose and per-part vertex colours; rounded plumage and fine anatomical detail.
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { loadOriginal, bounds } from './_bundle-prp251-source.mjs';
import { add, sub, mul, unit, cross, refinePart, ellipsoid, tube, surface, section, feather, roundedBill, normalizeToCatalog } from './_bundle-prp251-geometry.mjs';

let sharedTextures;
function textures() {
  if (!sharedTextures) sharedTextures = (async () => {
    // Neutral atlases multiply each bird's OWN original colour without changing its hue.
    let short = '', long = '', scales = '', bill = '';
    for (let j = -1; j < 8; j++) for (let i = -1; i < 6; i++) {
      const x = i * 52 + (j % 2 ? 26 : 0), y = j * 36;
      short += `<path d="M${x - 24} ${y} Q${x - 17} ${y + 19} ${x} ${y + 29} Q${x + 17} ${y + 19} ${x + 24} ${y}" fill="none" stroke="#eeeeee" stroke-width="1.15"/>`;
      short += `<path d="M${x} ${y + 6} L${x} ${y + 25}" stroke="#f5f5f5" stroke-width=".8"/>`;
    }
    for (let i = -1; i < 9; i++) {
      const x = i * 34;
      long += `<path d="M${x} 0 Q${x + 7} 128 ${x + 3} 256" fill="none" stroke="#e7e7e7" stroke-width="1.2"/>`;
      for (let j = -1; j < 16; j++) {
        const y = j * 19;
        long += `<path d="M${x - 14} ${y - 3} L${x + 4} ${y + 10} L${x + 17} ${y - 2}" fill="none" stroke="#f1f1f1" stroke-width=".75"/>`;
      }
    }
    for (let j = -1; j < 16; j++) for (let i = -1; i < 5; i++) {
      const x = i * 32 + (j % 2 ? 16 : 0), y = j * 10;
      scales += `<path d="M${x - 15} ${y} Q${x} ${y + 10} ${x + 15} ${y}" stroke="#e9e9e9" stroke-width=".9" fill="none"/>`;
    }
    for (let i = 0; i < 28; i++) {
      const y = i * 5;
      bill += `<path d="M0 ${y} Q64 ${y + 2.5} 128 ${y - 1}" stroke="#f6f6f6" stroke-width=".6" fill="none"/>`;
    }
    const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="white"/>${body}</svg>`;
    return [await drawing(svg(short, 256, 256), 256, 256), await drawing(svg(long, 256, 256), 256, 256), await drawing(svg(scales, 128, 128), 128, 128), await drawing(svg(bill, 128, 128), 128, 128)];
  })();
  return sharedTextures;
}

const colourKey = (c) => c.map((v) => v.toFixed(5)).join('/');
const scaled = (c, t) => [...c.map((v) => v * t), 1];

function fineShaft(part, axis, sign, mat, width, zFraction = [0.16, 0.83]) {
  const b = bounds(part.positions), path = [];
  let covariance = 0, variance = 0;
  const transverse = axis === 0 ? 1 : 0;
  for (let i = 0; i < part.positions.length; i += 3) {
    covariance += (part.positions[i + transverse] - b.center[transverse]) * (part.positions[i + 2] - b.center[2]);
    variance += (part.positions[i + 2] - b.center[2]) ** 2;
  }
  for (let i = 0; i < 5; i++) {
    const z = b.min[2] + b.size[2] * (zFraction[0] + (zFraction[1] - zFraction[0]) * i / 4), p = b.center.slice();
    p[2] = z; p[transverse] += (z - b.center[2]) * covariance / (variance || 1);
    const hit = surface(part, axis, sign, p, width * 0.35);
    if (hit) path.push(hit);
  }
  if (path.length > 1) tube(mat, path, path.map((_, i) => width * (0.55 + 0.45 * Math.sin(i / (path.length - 1) * Math.PI))), 4);
}

function featherBarbs(part, axis, sign, mat, count) {
  const b = bounds(part.positions), transverse = axis === 0 ? 1 : 0;
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const z = b.min[2] + b.size[2] * (0.3 + i * 0.18), path = [];
    for (let j = 0; j < 3; j++) {
      const t = j / 2, atZ = z - b.size[2] * 0.08 * t, cut = section(part, 2, atZ);
      if (!cut) continue;
      const p = cut.center.slice(); p[transverse] += side * cut.size[transverse] * 0.32 * t;
      const hit = surface(part, axis, sign, p, b.size[transverse] * 0.001);
      if (hit) path.push(hit);
    }
    const radius = b.size[transverse] * 0.006;
    if (path.length === 3) tube(mat, path, [radius, radius * 0.7, radius * 0.15], 4);
  }
}

function beakDetails(part, mat, horn, species) {
  const b = bounds(part.positions), lineRadius = b.size[1] * (species === 'toucan' ? 0.015 : 0.017);
  for (const side of [-1, 1]) {
    const path = [];
    for (let i = 0; i < 8; i++) {
      const z = b.min[2] + b.size[2] * (0.1 + i / 7 * 0.83), cut = section(part, 2, z);
      if (!cut) continue;
      const p = cut.center.slice(); p[1] = cut.min[1] + cut.size[1] * 0.35;
      const hit = surface(part, 0, side, p, lineRadius * 0.18);
      if (hit) path.push(hit);
    }
    tube(mat, path, lineRadius, 4);
    // Paired nares, flattened into the upper bill, with a tiny raised keratin rim.
    const z = b.min[2] + b.size[2] * (species === 'toucan' ? 0.14 : 0.23), cut = section(part, 2, z);
    if (cut) {
      const p = cut.center.slice(); p[1] = cut.min[1] + cut.size[1] * 0.70;
      const hit = surface(part, 0, side, p, 0);
      if (hit) {
        const sz = [b.size[0] * 0.04, b.size[1] * 0.075, b.size[2] * 0.065];
        ellipsoid(horn, hit, sz, { rings: 3, segments: 8 });
        ellipsoid(mat, add(hit, [side * sz[0] * 0.32, 0, 0]), mul(sz, 0.66), { rings: 3, segments: 8 });
      }
    }
  }
}

function eyeDetails(source, refined, bodyMat, eyeIndices) {
  for (let e = 0; e < eyeIndices.length; e++) {
    const i = eyeIndices[e], original = source.components[i], side = e ? 1 : -1;
    const reference = source.nodes.find((n) => n.name === (side < 0 ? 'eye.left' : 'eye.right'));
    const normal = reference.extras.normal, u = unit(cross([0, 1, 0], normal)), v = unit(cross(normal, u));
    const radius = original.size[1] * 0.59, center = add(original.center, mul(normal, original.size[2] * 0.08)), path = [];
    for (let j = 0; j <= 7; j++) {
      const a = Math.PI * (0.02 + j / 7 * 0.96);
      path.push(add(center, add(mul(u, Math.cos(a) * radius), mul(v, Math.sin(a) * radius * 0.90))));
    }
    tube(bodyMat, path, original.size[1] * 0.065, 5);
  }
}

function toeDetails(source, partIndex, mat, count, base) {
  const original = source.components[partIndex], unique = new Map();
  for (let i = 0; i < original.positions.length; i += 3) {
    const p = original.positions.slice(i, i + 3); unique.set(p.map((v) => v.toFixed(6)).join(','), p);
  }
  const pts = [...unique.values()], distance = (p) => Math.hypot(p[0] - base[0], p[2] - base[2]);
  const maxDistance = Math.max(...pts.map(distance)), distal = pts.filter((p) => distance(p) > maxDistance * 0.65);
  const sorted = distal.slice().sort((a, b) => Math.atan2(a[0] - base[0], a[2] - base[2]) - Math.atan2(b[0] - base[0], b[2] - base[2]));
  let centers = Array.from({ length: count }, (_, i) => sorted[Math.min(sorted.length - 1, Math.floor((i + 0.5) * sorted.length / count))]);
  let groups;
  for (let step = 0; step < 5; step++) {
    groups = centers.map(() => []);
    for (const p of distal) {
      const distances = centers.map((c) => Math.hypot(c[0] - p[0], c[2] - p[2]));
      groups[distances.indexOf(Math.min(...distances))].push(p);
    }
    centers = groups.map((g, i) => g.length ? g.reduce((s, p) => add(s, mul(p, 1 / g.length)), [0, 0, 0]) : centers[i]);
  }
  const height = original.size[1];
  for (const center of centers) {
    const tip = center.map((v, k) => base[k] + (v - base[k]) * 0.93); tip[1] = original.min[1] + height * 0.59;
    const length = Math.hypot(tip[0] - base[0], tip[2] - base[2]);
    ellipsoid(mat, tip, [height * 0.53, height * 0.48, length * 0.17], { rings: 3, segments: 8, rotY: Math.atan2(tip[0] - base[0], tip[2] - base[2]) });
  }
}

function faceDiscDetails(part, mat) {
  const b = bounds(part.positions), r = Math.min(b.size[0], b.size[1]) * 0.005;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, path = [];
    for (let j = 0; j < 3; j++) {
      const t = 0.65 + j * 0.11, p = [b.center[0] + Math.cos(a) * b.size[0] / 2 * t, b.center[1] + Math.sin(a) * b.size[1] / 2 * t, b.center[2]];
      const hit = surface(part, 2, 1, p, r * 0.25); if (hit) path.push(hit);
    }
    if (path.length > 1) tube(mat, path, r, 4);
  }
}

export default async function make(row) {
  const source = loadOriginal(row.short), species = row.short.split('-')[1], parts = source.components;
  const isOstrich = species === 'ostrich', isToucan = species === 'toucan', isOwl = species === 'owl';
  const bodyColour = parts[0].colour, hornColour = parts[isToucan ? 9 : 8].colour;
  const creamColour = parts[isToucan ? 6 : 5].colour;
  const eyeIndices = isOwl ? [23, 25] : isToucan ? [22, 24] : isOstrich ? [19, 21] : [21, 23];
  const materials = [], map = new Map();
  const material = (name, colour, texture) => { const id = materials.length; materials.push({ name, color: [...colour.slice(0, 3), 1], ...(texture === undefined ? {} : { texture }) }); return id; };
  for (const c of parts) if (!map.has(colourKey(c.colour))) {
    const isBody = colourKey(c.colour) === colourKey(bodyColour), isCream = colourKey(c.colour) === colourKey(creamColour);
    const isHorn = colourKey(c.colour) === colourKey(hornColour) || (isToucan && c.index === 3);
    map.set(colourKey(c.colour), material(`Original ${isBody ? 'plumage' : isCream ? 'ivory wing markings' : isHorn ? 'ochre keratin' : 'eye or bill detail'} ${c.colour.map((v) => v.toFixed(5)).join(' ')}`, c.colour, isBody || isCream ? 0 : isHorn ? 2 : undefined));
  }
  const bodyMat = map.get(colourKey(bodyColour)), hornMat = map.get(colourKey(hornColour)), creamMat = map.get(colourKey(creamColour));
  const quill = material('Fine recessed feather shafts — original plumage hue', scaled(bodyColour, 0.84));
  const paleQuill = material('Ivory feather rachis — original ivory hue', scaled(creamColour, 0.85));
  const hornSeam = material('Beak seam, nares and talon tips — original ochre hue', scaled(parts[3].colour, 0.62));
  const longBody = material('Layered flight feathers — original plumage', bodyColour, 1);
  const billMat = material('Fine smooth bill keratin — original bill colour', parts[3].colour, 3);
  const refined = new Map();
  const wingIndices = isToucan ? [5, 12] : isOstrich ? [4, 10] : [4, 11];
  const creamIndices = wingIndices.flatMap((i) => [i + 1, i + 2, i + 3]);
  const legIndices = isToucan ? [9, 16] : isOstrich ? [8, 14] : [8, 15];
  const tailIndices = isToucan ? [19, 20, 21] : isOstrich ? [16, 17, 18] : [18, 19, 20];

  for (const original of parts) {
    const i = original.index;
    if (isToucan && (i === 3 || i === 4)) continue;
    if ((isOwl || isOstrich) && i === 3) continue;
    const bigEllipsoid = i === 0 || i === 2 || (isOwl && (i === 21 || i === 22));
    const rounded = bigEllipsoid || i === 1 || i === 3 || wingIndices.includes(i) || creamIndices.includes(i) || tailIndices.includes(i);
    const mat = i === 3 ? billMat : wingIndices.includes(i) || tailIndices.includes(i) ? longBody : map.get(colourKey(original.colour));
    refined.set(i, refinePart(original, mat, { subdivision: rounded ? 1 : 0, ellipsoid: bigEllipsoid,
      uv: (p, b) => {
        if (wingIndices.includes(i) || creamIndices.includes(i) || tailIndices.includes(i)) return [(p[0] - b.min[0]) / (b.size[0] || 1) * 0.35 + (p[1] - b.min[1]) / (b.size[1] || 1), (p[2] - b.min[2]) / (b.size[2] || 1)];
        return [(p[0] - b.min[0]) / (b.size[0] || 1) * 1.5 + (p[2] - b.min[2]) / (b.size[2] || 1) * 0.35,
          1 - (p[1] - b.min[1]) / (b.size[1] || 1) * (i === 1 && isOstrich ? 3 : 1.25)];
      } }));
  }

  if (isToucan) {
    const original = parts[3], z0 = original.min[2], dz = original.size[2], y = original.center[1], h = original.size[1], w = original.size[0] / 2;
    const profiles = [[0, .85, -.41, .29], [.12, .95, -.45, .43], [.30, 1, -.47, .50], [.50, .91, -.49, .46], [.75, .66, -.50, .29], [.90, .34, -.49, -.01], [1, .12, -.48, -.29]];
    refined.set(3, roundedBill(original, billMat, map.get(colourKey(parts[4].colour)), profiles.map(([t, a, lo, hi]) => [z0 + dz * t, w * a, y + h * lo, y + h * hi])));
  } else if (isOwl || isOstrich) {
    const original = parts[3], z0 = original.min[2], dz = original.size[2], y = original.center[1], h = original.size[1], w = original.size[0] / 2;
    const profiles = [[0, 1, -.42, .39], [.18, .97, -.49, .50], [.38, .79, -.50, .48], [.60, .56, -.48, .36], [.80, .30, -.42, .16], [1, .025, -.22, -.08]];
    refined.set(3, roundedBill(original, billMat, billMat, profiles.map(([t, a, lo, hi]) => [z0 + dz * t, w * a, y + h * lo, y + h * hi])));
  }

  // Overlapping coverts lie on the original wings, well within their original silhouettes.
  for (let s = 0; s < 2; s++) {
    const part = refined.get(wingIndices[s]), b = bounds(part.positions), sign = s ? 1 : -1;
    for (let rowIndex = 0; rowIndex < 2; rowIndex++) for (let j = 0; j < 4; j++) {
      const cy = b.min[1] + b.size[1] * (0.46 + rowIndex * 0.19), cz = b.min[2] + b.size[2] * (0.30 + j * 0.115 + rowIndex * 0.025);
      const covert = feather(longBody, part, 0, sign, [b.center[0], cy + b.size[1] * 0.07, cz + b.size[2] * 0.13],
        [b.center[0], cy - b.size[1] * 0.13, cz - b.size[2] * 0.16], b.size[1] * 0.13, b.size[0] * 0.048);
      if (covert) fineShaft(covert, 0, sign, quill, b.size[1] * 0.0027, [0.15, 0.85]);
    }
    for (const i of creamIndices.slice(s * 3, s * 3 + 3)) {
      fineShaft(refined.get(i), 0, sign, paleQuill, parts[i].size[1] * 0.015);
      featherBarbs(refined.get(i), 0, sign, paleQuill, 1);
    }
  }
  for (const i of tailIndices) {
    fineShaft(refined.get(i), 1, 1, quill, parts[i].size[0] * 0.012);
    featherBarbs(refined.get(i), 1, 1, quill, 3);
  }

  // A few sculpted breast feathers supplement the fine tiled plumage.
  const breast = refined.get(0), b = bounds(breast.positions);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const x = b.center[0] + (i - 1) * b.size[0] * 0.19 + (j % 2 ? b.size[0] * 0.055 : 0), y = b.min[1] + b.size[1] * (0.29 + j * 0.14);
    feather(bodyMat, breast, 2, 1, [x, y + b.size[1] * 0.055, b.center[2]], [x, y - b.size[1] * 0.055, b.center[2]], b.size[0] * 0.12, b.size[0] * 0.003);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
    const x = b.center[0] + (i - 1) * b.size[0] * 0.18, z = b.center[2] + b.size[2] * (0.08 - j * 0.22);
    feather(bodyMat, breast, 1, 1, [x, b.center[1], z + b.size[2] * 0.10], [x, b.center[1], z - b.size[2] * 0.12], b.size[0] * 0.17, b.size[1] * 0.002);
  }

  beakDetails(refined.get(3), hornSeam, billMat, species);
  eyeDetails(source, refined, bodyMat, eyeIndices);

  // Scutes and rounded nail tips follow the original bent legs and the original toe spread.
  for (let side = 0; side < 2; side++) {
    const index = legIndices[side], part = refined.get(index), b = bounds(part.positions), foot = source.nodes.find((n) => n.name === `foot.${side ? 1 : -1}`).translation;
    for (let j = 0; j < 4; j++) {
      const y = b.min[1] + b.size[1] * (0.23 + j * 0.115), cut = section(part, 1, y);
      if (!cut) continue;
      const hit = surface(part, 2, 1, cut.center, 0);
      if (hit) ellipsoid(hornMat, hit, [cut.size[0] * 0.66, b.size[1] * 0.024, cut.size[2] * 0.11], { rings: 3, segments: 8 });
    }
    toeDetails(source, index + 1, hornSeam, isOstrich || species === 'parrot' ? 2 : 3, foot);
    if (!isOstrich) toeDetails(source, index + 2, hornSeam, species === 'parrot' ? 2 : 1, foot);
  }
  if (isOwl) for (const index of [21, 22]) faceDiscDetails(refined.get(index), paleQuill);
  if (isOstrich) {
    const neck = refined.get(1), b = bounds(neck.positions);
    for (let j = 0; j < 5; j++) {
      const y = b.min[1] + b.size[1] * (0.18 + j * 0.105), cut = section(neck, 1, y);
      if (cut) feather(bodyMat, neck, 2, 1, [cut.center[0], y + b.size[1] * .025, cut.center[2]], [cut.center[0], y - b.size[1] * .025, cut.center[2]], cut.size[0] * .20, cut.size[0] * .007);
    }
  }

  // Every anatomical replacement is fitted independently before the minute catalog correction.
  for (const [i, part] of refined) {
    const got = bounds(part.positions), original = parts[i];
    for (let k = 0; k < 3; k++) if (Math.abs(got.size[k] - original.size[k]) > Math.max(1e-6, original.size[k] * 0.03) ||
      Math.abs(got.center[k] - original.center[k]) > Math.max(1e-6, original.size[k] * 0.03)) throw Error(`${row.short}: original part ${i} changed its anatomical bounds`);
  }
  normalizeToCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the bundle limit`);
  console.log(`  Anatomical bounds and original colours retained; ${points} points; 4 shared neutral textures`);
  return { materials, textures: await textures(), bake: { strength: 0.10, far: Math.min(0.12, row.h * 0.075), rays: 32 } };
}
