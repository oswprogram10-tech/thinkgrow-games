// Twelve bedding annuals, each in a compact and a spreading asymmetric flowering clump.
// Opaque, gently folded geometry: no cards, alpha cutouts, soil plates, or labels.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const tint = (name, channels) => PALETTE[name].map((v, k) => Math.min(1, v * channels[k] / 255));
const material = (name, color, tex) => ({ name, color: [...color, 1], texture: tex });

function seeded(text) {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let n = Math.imul(state ^ state >>> 15, 1 | state);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

// All colours are channel-tinted members of the shared style palette. Deeper green
// and floral tints retain their natural chroma after the game's bright room light.
const SPECIES = {
  '클라키아': { key: 'clarkia-amoena', kind: 'cup', leaf: 'lance', stems: 5, petals: 4, radius: .155, leafScale: .94, flower: tint('blush', [1, .28, .57]), light: tint('blush', [1, .40, .67]), throat: tint('lilac', [.61, .12, .48]), green: tint('sage', [.30, .59, .21]), phase: .38 },
  '일년생 안개초': { key: 'gypsophila-elegans', kind: 'spray', leaf: 'linear', stems: 5, petals: 5, radius: .045, leafScale: .91, flower: tint('white', [1, 1, .96]), light: tint('ivory', [1, 1, 1]), throat: tint('butter', [.9, .81, .36]), green: tint('sage', [.37, .64, .24]), phase: 1.54 },
  '아프리칸데이지': { key: 'osteospermum-ecklonis', kind: 'daisy', leaf: 'toothed', stems: 4, petals: 14, radius: .179, leafScale: .83, flower: tint('butter', [1, .76, .12]), light: tint('butter', [1, .89, .24]), throat: tint('lilac', [.23, .13, .40]), green: tint('sage', [.28, .57, .22]), phase: 2.48 },
  '가자니아': { key: 'gazania-rigens', kind: 'daisy', leaf: 'strap', stems: 4, petals: 12, radius: .192, leafScale: 1.1, flower: tint('butter', [1, .68, .07]), light: tint('butter', [1, .80, .16]), throat: tint('clay', [.57, .22, .10]), green: tint('sage', [.29, .53, .18]), phase: 4.52 },
  '꽃쑥갓': { key: 'glebionis-coronaria', kind: 'daisy', leaf: 'pinnate', stems: 5, petals: 11, radius: .165, leafScale: 1.15, flower: tint('butter', [1, .84, .13]), light: tint('butter', [1, .93, .26]), throat: tint('brass', [1, .74, .13]), green: tint('sage', [.37, .65, .13]), phase: 3.32 },
  '스카비오사': { key: 'scabiosa-atropurpurea', kind: 'cushion', leaf: 'lyrate', stems: 4, petals: 10, radius: .161, leafScale: .91, flower: tint('lilac', [.67, .35, 1]), light: tint('lilac', [.84, .49, 1]), throat: tint('lilac', [.48, .23, .72]), green: tint('sage', [.34, .59, .16]), phase: 5.38 },
  '라바테라': { key: 'lavatera-trimestris', kind: 'cup', leaf: 'palmate', stems: 5, petals: 5, radius: .183, leafScale: 1.12, flower: tint('blush', [1, .37, .69]), light: tint('blush', [1, .50, .77]), throat: tint('lilac', [.59, .17, .53]), green: tint('sage', [.36, .64, .18]), phase: .91 },
  '꼬리맨드라미': { key: 'amaranthus-caudatus', kind: 'tassel', leaf: 'ovate', stems: 5, petals: 0, radius: .09, leafScale: 1.7, flower: tint('blush', [.74, .18, .36]), light: tint('blush', [.92, .25, .47]), throat: tint('clay', [.49, .20, .26]), green: tint('sage', [.27, .55, .17]), phase: 2.73 },
  '리시안셔스': { key: 'eustoma-grandiflorum', kind: 'rose', leaf: 'elliptic', stems: 4, petals: 6, radius: .176, leafScale: 1.03, flower: tint('lilac', [.94, .38, .92]), light: tint('blush', [1, .57, 1]), throat: tint('lilac', [.42, .16, .52]), green: tint('sage', [.30, .55, .25]), phase: 1.93 },
  '토레니아': { key: 'torenia-fournieri', kind: 'trumpet', leaf: 'serrate', stems: 5, petals: 5, radius: .135, leafScale: 1.08, flower: tint('lilac', [.43, .25, .95]), light: tint('lilac', [.67, .47, 1]), throat: tint('lilac', [.20, .10, .36]), green: tint('sage', [.26, .57, .17]), phase: 4.05 },
  '네메시아': { key: 'nemesia-strumosa', kind: 'trumpet', leaf: 'lance', stems: 6, petals: 5, radius: .108, leafScale: .97, flower: tint('lilac', [.68, .32, .96]), light: tint('lilac', [.85, .51, 1]), throat: tint('lilac', [.34, .13, .47]), green: tint('sage', [.40, .65, .17]), phase: .23 },
  '디아시아': { key: 'diascia-barberae', kind: 'trumpet', leaf: 'heart', stems: 5, petals: 5, radius: .124, leafScale: .92, flower: tint('lilac', [.81, .34, .97]), light: tint('lilac', [.96, .51, 1]), throat: tint('lilac', [.49, .12, .37]), green: tint('sage', [.31, .61, .17]), phase: 5.79 },
};

let sharedTextures;
function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .016) ** 2));
      const veinPhase = (v * 7 - Math.abs(u - .5) * 3.7) % 1;
      const veins = Math.exp(-(((veinPhase - .5) / .065) ** 2)) * (1 - Math.abs(u - .5));
      const k = .90 + .065 * Math.sin(v * Math.PI) + midrib * .035 - veins * .065;
      return PALETTE.white.map(c => c * k);
    }, { png: true }),
    texture(128, (u, v) => {
      const vein = Math.cos((u - .5) * (14 + 12 * v)) ** 18;
      const k = .98 - .045 * vein * (1 - v * .65) - .035 * (1 - v) ** 2;
      return PALETTE.white.map(c => c * k);
    }, { png: true }),
    texture(128, (u, v) => {
      const x = (u * 12 + .5 * (Math.floor(v * 14) % 2)) % 1, y = (v * 14) % 1;
      const pit = Math.exp(-(((x - .5) / .22) ** 2 + ((y - .5) / .24) ** 2));
      return PALETTE.ivory.map(c => c * (.99 - .15 * pit));
    }, { png: true }),
  ]);
  return sharedTextures;
}

function mesh(mat, points, indices, uvs, preferred) {
  const normals = points.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    let [a, b, c] = indices.slice(i, i + 3);
    let n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    if (preferred && dot(n, preferred) < 0) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
      [b, c] = [c, b]; n = mul(n, -1);
    }
    for (const k of [a, b, c]) normals[k] = add(normals[k], n);
  }
  const p = { material: mat, positions: points.flat(), normals: normals.flatMap(unit), uvs: uvs.flat(), indices };
  p.box = bounds(p.positions);
  allParts().push(p);
  return p;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function frame(normal) {
  const n = unit(normal), u = unit(cross(Math.abs(n[1]) > .96 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, u, v: cross(n, u) };
}

// A curved tube with five sides, smooth shared normals, and closed ends.
function tube(mat, path, radii, sides = 5) {
  const points = [], uv = [], indices = [];
  path.forEach((center, j) => {
    const f = frame(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU;
      points.push(add(center, add(mul(f.u, Math.cos(a) * radii[j]), mul(f.v, Math.sin(a) * radii[j]))));
      uv.push([k / sides, j / (path.length - 1)]);
      if (j) {
        const a0 = (j - 1) * sides + k, b0 = (j - 1) * sides + (k + 1) % sides, a1 = j * sides + k, b1 = j * sides + (k + 1) % sides;
        indices.push(a0, b0, a1, b0, b1, a1);
      }
    }
  });
  const bottom = points.length; points.push(path[0]); uv.push([.5, 0]);
  const top = points.length; points.push(path.at(-1)); uv.push([.5, 1]);
  for (let k = 0; k < sides; k++) {
    indices.push(bottom, (k + 1) % sides, k);
    const a = (path.length - 1) * sides; indices.push(top, a + k, a + (k + 1) % sides);
  }
  return mesh(mat, points, indices, uv);
}

function ellipsoid(mat, center, radii, sides = 8, rings = 3, normal = [0, 1, 0]) {
  const f = frame(normal), points = [], uv = [], indices = [];
  const at = (x, y, z) => add(center, add(mul(f.u, x * radii[0]), add(mul(f.n, y * radii[1]), mul(f.v, z * radii[2]))));
  points.push(at(0, -1, 0)); uv.push([.5, 0]);
  for (let j = 1; j <= rings; j++) {
    const latitude = -Math.PI / 2 + j / (rings + 1) * Math.PI;
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU;
      points.push(at(Math.cos(a) * Math.cos(latitude), Math.sin(latitude), Math.sin(a) * Math.cos(latitude))); uv.push([k / sides, j / (rings + 1)]);
    }
  }
  const top = points.length; points.push(at(0, 1, 0)); uv.push([.5, 1]);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides;
    indices.push(0, 1 + k, 1 + next);
    for (let j = 0; j < rings - 1; j++) {
      const a = 1 + j * sides + k, b = 1 + j * sides + next;
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
    indices.push(top, 1 + (rings - 1) * sides + next, 1 + (rings - 1) * sides + k);
  }
  for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  return mesh(mat, points, indices, uv);
}

// Folded, opaque leaf/petal. The two surfaces share an outline but have separate
// normals and a small physical thickness, so the back remains readable in rows.
function blade(mat, start, direction, normal, length, width, { bend = .03, shape = 'oval', segments = 3, notch = 0 } = {}) {
  const along = unit(direction), side = unit(cross(along, normal)), up = unit(cross(side, along));
  if (shape === 'petal') {
    // Eight rounded outline points and two softly domed faces give each petal a
    // thick, smooth edge while using fewer points than a folded rectangular grid.
    const outline = [[0, 0], [.25, -.76], [.72, -1], [.94, -.48], [1, 0], [.94, .48], [.72, 1], [.25, .76]];
    const at = (t, s, dome = 0) => add(start, add(mul(along, length * t), add(mul(side, width * .5 * s), mul(up, bend * t * t + dome))));
    const points = outline.map(([t, s]) => at(t, s));
    const uv = outline.map(([t, s]) => [s * .48 + .5, t]);
    points.push(at(.55, 0, width * .11)); uv.push([.5, .55]);
    points.push(at(.55, 0, -width * .075)); uv.push([.5, .55]);
    const indices = [];
    for (let k = 0; k < 8; k++) {
      const next = (k + 1) % 8;
      // outline is clockwise as seen from above for this side/along frame
      indices.push(8, next, k, 9, k, next);
    }
    return mesh(mat, points, indices, uv);
  }
  const points = [], uv = [], indices = [], rows = [];
  for (let j = 0; j <= segments; j++) {
    const t = j / segments;
    const envelope = shape === 'petal' ? Math.sin(Math.PI * t) ** .58 : shape === 'heart' ? Math.sin(Math.PI * t ** .58) ** .70 : Math.sin(Math.PI * t) ** .9;
    const lobes = shape === 'palmate' ? 1 + .28 * Math.cos(t * 6 * Math.PI) : shape === 'serrate' || shape === 'toothed' ? 1 + .14 * Math.sin(t * 7 * Math.PI) : shape === 'lyrate' ? .65 + t * .65 : 1;
    const half = width * .5 * envelope * lobes;
    const center = add(start, add(mul(along, t * length), mul(up, bend * Math.sin(t * Math.PI / 2))));
    rows.push([]);
    for (const s of j === 0 || j === segments ? [0] : [-1, 0, 1]) {
      const tipNotch = j === segments ? -notch : 0;
      const pos = add(center, add(mul(side, half * s), add(mul(up, width * .105 * (1 - Math.abs(s)) * Math.sin(Math.PI * t)), mul(along, tipNotch))));
      rows[j].push(points.length); points.push(pos); uv.push([s * .48 + .5, t]);
    }
  }
  for (let j = 0; j < segments; j++) {
    const a = rows[j], b = rows[j + 1];
    if (a.length === 1) indices.push(a[0], b[0], b[1], a[0], b[1], b[2]);
    else if (b.length === 1) indices.push(a[0], b[0], a[1], a[1], b[0], a[2]);
    else indices.push(a[0], b[0], a[1], a[1], b[0], b[1], a[1], b[1], a[2], a[2], b[1], b[2]);
  }
  const front = mesh(mat, points, indices, uv, up), count = points.length;
  const back = points.map(p => sub(p, mul(up, .0018)));
  const backIndices = [];
  for (let i = 0; i < front.indices.length; i += 3) backIndices.push(front.indices[i] + count, front.indices[i + 2] + count, front.indices[i + 1] + count);
  front.positions.push(...back.flat()); front.normals.push(...front.normals.map(n => -n)); front.uvs.push(...uv.flat()); front.indices.push(...backIndices);
  // Close the leaf rim with the existing surface vertices.
  const outline = [rows[0][0], ...rows.slice(1, -1).map(r => r[0]), rows.at(-1)[0], ...rows.slice(1, -1).reverse().map(r => r[2])];
  for (let k = 0; k < outline.length; k++) {
    const a = outline[k], b = outline[(k + 1) % outline.length];
    front.indices.push(a, a + count, b, b, a + count, b + count);
  }
  front.box = bounds(front.positions);
  return front;
}

function foliage(spec, rand, stems, wide) {
  const leafMat = i => i % 4 === 0 ? 1 : 0;
  const count = spec.leaf === 'linear' ? 16 : spec.leaf === 'pinnate' ? 9 : spec.leaf === 'palmate' ? (wide ? 18 : 15) : spec.kind === 'tassel' ? 12 : wide ? 23 : 20;
  for (let i = 0; i < count; i++) {
    const a = spec.phase + i * 2.39996 + (rand() - .5) * .3;
    const low = i < Math.floor(count * .48), stem = stems[i % stems.length];
    const t = low ? .07 + .16 * rand() : .25 + .31 * rand();
    const start = mix(stem[0], stem[1], t);
    const direction = [Math.cos(a), low ? .22 + .32 * rand() : .35 + .45 * rand(), Math.sin(a)];
    const length = (.21 + rand() * .09) * spec.leafScale * (low ? 1.1 : .79);
    const narrow = ['linear', 'lance', 'strap'].includes(spec.leaf);
    const width = length * (spec.leaf === 'linear' ? .25 : spec.leaf === 'strap' ? .22 : narrow ? .35 : spec.leaf === 'palmate' ? .91 : spec.leaf === 'heart' ? .78 : .55);
    if (spec.leaf === 'pinnate') {
      const axis = mul(unit(direction), length);
      tube(2, [start, add(start, axis)], [.006, .002], 4);
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
        const at = add(start, mul(axis, .25 + k * .23));
        const side = [Math.cos(a + s * .78), .24, Math.sin(a + s * .78)];
        blade(leafMat(i + k), at, side, [0, 1, 0], length * (.43 - k * .07), width * .34, { bend: .025, shape: 'toothed' });
      }
    } else if (spec.leaf === 'palmate') {
      for (let lobe = -1; lobe <= 1; lobe++) {
        const dir = [Math.cos(a + lobe * .50), direction[1], Math.sin(a + lobe * .50)];
        blade(leafMat(i), start, dir, [0, 1, 0], length * (lobe === 0 ? 1 : .79), width * .42, { bend: .035, shape: 'palmate', segments: 4 });
      }
    } else {
      blade(leafMat(i), start, direction, [0, 1, 0], length, width, { bend: low ? .035 : .025, shape: spec.leaf, segments: narrow ? 3 : 4 });
    }
  }
}

function rosette(spec, center, normal, radius, count, rand, { inner = false, width = .68, cup = .17 } = {}) {
  const f = frame(normal), phase = rand() * TAU;
  for (let k = 0; k < count; k++) {
    const a = phase + k / count * TAU;
    const radial = add(mul(f.u, Math.cos(a)), mul(f.v, Math.sin(a)));
    const start = add(center, add(mul(radial, radius * .09), mul(f.n, inner ? radius * .08 : 0)));
    blade(k % 3 === 0 ? 4 : 3, start, add(radial, mul(f.n, cup)), f.n, radius * (.91 + rand() * .12), radius * width, { bend: radius * cup, shape: 'petal', segments: spec.kind === 'spray' ? 2 : 3 });
  }
}

function flower(spec, center, normal, rand, scale = 1) {
  const r = spec.radius * scale, f = frame(normal);
  if (spec.kind !== 'spray') ellipsoid(0, sub(center, mul(f.n, r * .10)), [r * .32, r * .17, r * .32], 6, 2, normal);
  if (spec.kind === 'daisy') {
    rosette(spec, center, normal, r, spec.petals, rand, { width: spec.key.startsWith('osteospermum') ? .31 : .37, cup: .07 });
    if (spec.key.startsWith('gazania')) {
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU, dir = add(mul(f.u, Math.cos(a)), mul(f.v, Math.sin(a)));
        blade(5, add(center, mul(f.n, .003)), dir, f.n, r * .45, r * .15, { bend: .006, shape: 'petal' });
      }
    }
    ellipsoid(5, add(center, mul(f.n, r * .085)), [r * .29, r * .16, r * .29], 10, 2, normal);
    ellipsoid(6, add(center, mul(f.n, r * .20)), [r * .16, r * .04, r * .16], 8, 1, normal);
  } else if (spec.kind === 'cushion') {
    rosette(spec, center, normal, r, 8, rand, { width: .74, cup: .10 });
    rosette(spec, add(center, mul(f.n, r * .10)), normal, r * .62, 6, rand, { inner: true, width: .85, cup: .36 });
    ellipsoid(5, add(center, mul(f.n, r * .18)), [r * .39, r * .25, r * .39], 8, 2, normal);
    for (let k = 0; k < 7; k++) {
      const a = k * 2.39996, radial = mul(add(mul(f.u, Math.cos(a)), mul(f.v, Math.sin(a))), r * .30 * Math.sqrt(k / 6));
      const p = add(center, add(radial, mul(f.n, r * .39)));
      ellipsoid(7, p, [r * .048, r * .07, r * .048], 5, 1, normal);
    }
  } else if (spec.kind === 'cup' || spec.kind === 'rose') {
    rosette(spec, center, normal, r, spec.petals, rand, { width: spec.petals === 4 ? 1.12 : .95, cup: .24 });
    ellipsoid(5, add(center, mul(f.n, r * .06)), [r * .21, r * .08, r * .21], 8, 1, normal);
    if (spec.kind === 'rose') {
      rosette(spec, add(center, mul(f.n, r * .12)), normal, r * .65, 5, rand, { inner: true, width: 1.04, cup: .45 });
      rosette(spec, add(center, mul(f.n, r * .24)), normal, r * .34, 4, rand, { inner: true, width: 1.12, cup: .60 });
    } else {
      if (spec.petals === 4) {
        for (let k = 0; k < 4; k++) {
          const a = k / 4 * TAU + .4, dir = add(mul(f.u, Math.cos(a)), mul(f.v, Math.sin(a)));
          blade(5, add(center, mul(f.n, r * .10)), dir, f.n, r * .43, r * .26, { bend: r * .08, shape: 'petal' });
        }
      }
      tube(6, [center, add(center, mul(f.n, r * .37))], [r * .045, r * .031], 5);
      ellipsoid(6, add(center, mul(f.n, r * .40)), [r * .12, r * .08, r * .12], 7, 1, normal);
    }
  } else if (spec.kind === 'spray') {
    rosette(spec, center, normal, r, 5, rand, { width: .78, cup: .13 });
    ellipsoid(6, add(center, mul(f.n, r * .14)), [r * .18, r * .10, r * .18], 5, 1, normal);
  } else if (spec.kind === 'trumpet') {
    const root = sub(center, mul(f.n, r * .7));
    tube(4, [root, sub(center, mul(f.n, r * .29)), center], [r * .13, r * .32, r * .46], 7);
    const lip = add(center, mul(f.n, r * .12));
    const nemesia = spec.key.startsWith('nemesia'), torenia = spec.key.startsWith('torenia');
    const angles = nemesia ? [.35, 1.05, 1.99, 2.79, 4.71] : [.86, 2.28, 3.67, 4.71, 5.75];
    angles.forEach((a, k) => {
      const dir = add(mul(f.u, Math.cos(a)), mul(f.v, Math.sin(a)));
      const bottom = nemesia ? k === 4 : k === 3;
      const size = nemesia ? (bottom ? 1.11 : .70) : bottom ? 1.13 : k < 2 ? .81 : .91;
      const width = nemesia ? (bottom ? 1.48 : .60) : bottom ? 1.13 : .84;
      blade(k % 2 ? 4 : 3, add(lip, mul(dir, r * .16)), add(dir, mul(f.n, .18)), f.n, r * size, r * width, { bend: r * .09, shape: 'petal' });
    });
    if (torenia) ellipsoid(7, add(center, mul(f.n, r * .22)), [r * .36, r * .045, r * .32], 8, 1, normal);
    ellipsoid(5, add(center, mul(f.n, r * .28)), [r * .20, r * .035, r * .18], 8, 1, normal);
    const patch = add(center, add(mul(f.v, -r * .35), mul(f.n, r * .31)));
    ellipsoid(6, patch, [r * .14, r * .035, r * .13], 7, 1, normal);
    if (spec.key.startsWith('diascia')) for (const side of [-1, 1]) {
      const p = add(root, mul(f.u, side * r * .25));
      tube(3, [p, add(p, mul(f.n, -r * .42)), add(p, add(mul(f.n, -r * .55), mul(f.v, r * .17)))], [r * .075, r * .06, r * .02], 4);
    }
  }
}

function tassels(spec, rand, stems) {
  for (let i = 0; i < stems.length; i++) {
    const head = stems[i][1], a = spec.phase + i * 1.7, reach = .22 + .09 * rand();
    const hook = add(head, [Math.cos(a) * reach, .07, Math.sin(a) * reach]);
    tube(2, [mix(stems[i][0], head, .73), head, hook], [.013, .010, .006], 5);
    const paths = i % 2 ? 2 : 1;
    for (let branch = 0; branch < paths; branch++) {
      const start = add(hook, [branch * -.08, branch * -.04, branch * .07]);
      if (branch) tube(2, [hook, start], [.005, .003], 4);
      const length = .29 + rand() * .17;
      const path = [], radii = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        path.push(add(start, [Math.sin(t * 2.8 + i) * .045, -length * t, Math.sin(t * 2.1) * .038]));
        radii.push(.045 * (1 - t * .72) * (k % 2 ? .84 : 1.08));
      }
      radii[0] *= .74; radii[14] *= .24;
      tube(i % 3 ? 3 : 4, path, radii, 7);
    }
  }
}

function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.box.min[k]); max[k] = Math.max(max[k], part.box.max[k]);
  }
  const extent = [row.w, row.h, row.d], scale = extent.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const speciesName = row.name.split(' · ')[0], spec = SPECIES[speciesName];
  if (!spec) throw Error(`nat031: unknown species ${row.name} (${row.short})`);
  const wide = row.name.includes('비대칭') || /-002-v1$/.test(row.short);
  const rand = seeded(spec.key + (wide ? ':spreading' : ':compact'));
  const count = spec.stems + (wide ? 1 : 0), stems = [];
  for (let i = 0; i < count; i++) {
    const a = spec.phase + i * 2.39996 + (rand() - .5) * .5;
    const spread = (wide ? .23 : .18) * (.63 + rand() * .6);
    const height = .68 + rand() * .23 + (i === 0 ? .10 : 0) - (wide && i > count * .6 ? .15 : 0);
    const base = [Math.cos(a) * .047, .006, Math.sin(a) * .047];
    const head = [Math.cos(a) * spread + (wide ? .045 * height : 0), height, Math.sin(a) * spread];
    const mid = mix(base, head, .49); mid[0] += Math.cos(a + 1) * .026;
    tube(2, [base, mid, head], [spec.kind === 'tassel' ? .017 : .010, .008, .005], 5);
    stems.push([base, head]);
  }
  foliage(spec, rand, stems, wide);
  if (spec.kind === 'tassel') tassels(spec, rand, stems);
  else for (let i = 0; i < stems.length; i++) {
    const [base, head] = stems[i];
    const a = spec.phase + i * 1.81;
    const normal = unit([Math.cos(a) * .29, spec.kind === 'trumpet' ? .43 : .77, .40 + Math.sin(a) * .24]);
    if (spec.kind === 'spray') {
      for (let k = 0; k < 4; k++) {
        const b = a + k * 2.39996, p = add(head, [Math.cos(b) * .10, (rand() - .5) * .13, Math.sin(b) * .10]);
        tube(2, [mix(base, head, .67), head, p], [.004, .003, .0017], 4);
        flower(spec, p, unit([Math.cos(b) * .3, .83, .35]), rand, .80 + rand() * .28);
      }
    } else {
      flower(spec, head, normal, rand, .88 + rand() * .18);
      if (spec.kind === 'trumpet' && i % 2 === 0) {
        const branchBase = mix(base, head, .64), p = add(head, [Math.cos(a) * .10, -.18, Math.sin(a) * .10]);
        tube(2, [branchBase, p], [.004, .003], 4);
        flower(spec, p, unit([Math.cos(a) * .35, .49, .65]), rand, .72);
      }
      if (i < 2 && spec.kind !== 'cushion') {
        const from = mix(base, head, .68), bud = add(head, [-.06, -.12, -.055]);
        tube(2, [from, bud], [.004, .002], 4);
        ellipsoid(1, bud, [.021, .040, .021], 6, 2, normal);
      }
    }
  }
  fitCatalog(row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat031 vertex budget: ${row.short} has ${points} points`);
  return {
    materials: [
      material('Veined living green leaves', spec.green, 0),
      material('Young green leaf tips and unopened buds', spec.green.map((v, k) => v * (k === 1 ? 1.13 : 1.10)), 0),
      material('Soft green branching stems', spec.green.map((v, k) => v * (k === 1 ? .83 : .88)), 0),
      material('Species petals with fine veins', spec.flower, spec.kind === 'tassel' ? 2 : 1),
      material('Petal colour variation', spec.light, spec.kind === 'tassel' ? 2 : 1),
      material('Flower throat and basal markings', spec.throat, 2),
      material('Warm pollen and nectar guides', tint('butter', [1, .79, .18]), 2),
      material('Pincushion pollen tips', tint('ivory', [1, .96, .77]), 2),
    ],
    textures: await textures(),
    bake: { strength: .23, far: Math.max(.018, row.h * .065), rays: 24 },
  };
}
