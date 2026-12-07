// Juncus, Luzula, and cotton-grass models: paired/spreading clumps with species-led leaves and seedheads.
// Geometry is deliberately light; each species has its own silhouette, palette, inflorescence, and random stream.
import { allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, s) => a.map(v => v * s);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const natural = (c, saturation = 1.55, shade = 0.80) => {
  const luma = c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
  return c.map(v => Math.max(0, Math.min(255, (luma + (v - luma) * saturation) * shade * 1.06)));
};
const green = (a, b, t, shade = .78) => natural(mix(P[a], P[b], t), 1.55, shade);
const warm = (a, b, t, shade = .84) => natural(mix(P[a], P[b], t), 1.38, shade);
const linear = c => [...c.map(v => {
  const s = Math.max(0, Math.min(1, v / 255));
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

const SPECIES = {
  'juncus-ensifolius': {
    leaves: 17, stems: 4, leaf: green('sage', 'teal', .22, .78), alt: green('sage', 'mint', .48, .80),
    width: .052, reach: .29, droop: .12, branching: 'cluster', flower: warm('sand', 'brass', .30), flowerSize: .010,
    layout: 'paired', angle: .45, stemHeight: .91, stemRadius: .0060, headCount: 4,
  },
  'juncus-articulatus': {
    leaves: 15, stems: 4, leaf: green('sage', 'teal', .32, .75), alt: green('sage', 'mint', .38, .78),
    width: .014, reach: .26, droop: .19, section: 'round', branching: 'cyme', flower: warm('sand', 'clay', .42), flowerSize: .009,
    layout: 'arc', angle: 1.30, stemHeight: .94, stemRadius: .0065, headCount: 3, nodes: true,
  },
  'juncus-acutiflorus': {
    leaves: 18, stems: 4, leaf: green('sage', 'mint', .34, .77), alt: green('sage', 'teal', .14, .78),
    width: .016, reach: .30, droop: .12, branching: 'panicle', flower: warm('clay', 'brass', .30), flowerSize: .0085,
    layout: 'fan', angle: 2.20, stemHeight: .96, stemRadius: .0055, headCount: 3,
  },
  'juncus-bufonius': {
    leaves: 12, stems: 3, leaf: green('mint', 'sage', .40, .84), alt: green('sage', 'butter', .08, .83),
    width: .014, reach: .23, droop: .24, branching: 'loose', flower: warm('sand', 'sage', .32, .88), flowerSize: .0075,
    layout: 'scatter', angle: 3.00, stemHeight: .74, stemRadius: .0044, headCount: 3,
  },
  'juncus-acutus': {
    leaves: 16, stems: 4, leaf: green('sage', 'teal', .15, .69), alt: green('sage', 'mint', .26, .74),
    width: .013, reach: .25, droop: .035, section: 'round', branching: 'terminal', flower: warm('clay', 'charcoal', .18, .82), flowerSize: .010,
    layout: 'tight', angle: .88, stemHeight: .98, stemRadius: .0070, headCount: 5,
  },
  'juncus-maritimus': {
    leaves: 16, stems: 4, leaf: green('teal', 'sage', .42, .73), alt: green('sage', 'mint', .36, .76),
    width: .014, reach: .30, droop: .27, section: 'round', branching: 'cluster', flower: warm('sand', 'clay', .26), flowerSize: .009,
    layout: 'arc', angle: 4.10, stemHeight: .91, stemRadius: .0060, headCount: 4,
  },
  'juncus-roemerianus': {
    leaves: 17, stems: 4, leaf: green('navy', 'teal', .44, .72), alt: green('sage', 'teal', .48, .72),
    width: .011, reach: .23, droop: .08, section: 'round', branching: 'terminal', flower: warm('charcoal', 'clay', .32, .78), flowerSize: .010,
    layout: 'paired', angle: 5.22, stemHeight: .98, stemRadius: .0067, headCount: 4,
  },
  'luzula-sylvatica': {
    leaves: 19, stems: 4, leaf: green('sage', 'mint', .32, .79), alt: green('sage', 'butter', .11, .80),
    width: .044, reach: .32, droop: .30, branching: 'panicle', flower: warm('sand', 'brass', .26), flowerSize: .008,
    layout: 'fan', angle: 1.82, stemHeight: .88, stemRadius: .0052, headCount: 3,
  },
  'luzula-nivea': {
    leaves: 16, stems: 4, leaf: green('sage', 'teal', .19, .76), alt: green('sage', 'mint', .34, .79),
    width: .027, reach: .27, droop: .22, branching: 'white-panicle', flower: natural(mix(P.ivory, P.cream, .48), 1.08, .95), flowerSize: .0085,
    layout: 'loose', angle: 3.86, stemHeight: .93, stemRadius: .0054, headCount: 3,
  },
  'luzula-pilosa': {
    leaves: 14, stems: 3, leaf: green('sage', 'mint', .38, .81), alt: green('sage', 'teal', .13, .80),
    width: .031, reach: .24, droop: .28, branching: 'loose', flower: warm('clay', 'sand', .42), flowerSize: .0075,
    layout: 'paired', angle: 2.80, stemHeight: .84, stemRadius: .0048, headCount: 3,
  },
  'luzula-luzuloides': {
    leaves: 17, stems: 4, leaf: green('teal', 'sage', .20, .75), alt: green('sage', 'mint', .43, .78),
    width: .024, reach: .29, droop: .18, branching: 'white-panicle', flower: warm('cream', 'sand', .32, .92), flowerSize: .008,
    layout: 'scatter', angle: 5.38, stemHeight: .91, stemRadius: .0051, headCount: 4,
  },
  'eriophorum-angustifolium': {
    leaves: 17, stems: 4, leaf: green('teal', 'sage', .31, .78), alt: green('sage', 'mint', .28, .78),
    width: .016, reach: .30, droop: .24, branching: 'cotton', flower: natural(mix(P.ivory, P.cream, .44), 1.05, .97), flowerSize: .022,
    layout: 'fan', angle: 4.76, stemHeight: .95, stemRadius: .0050, headCount: 2,
  },
};

let atlasTexture;
async function leafAtlas() {
  if (atlasTexture) return atlasTexture;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="#fffefa"/>
    <g fill="none" stroke="#e5ecdb" stroke-width="2.2" stroke-linecap="round">
      <path d="M64 8Q59 63 64 120M64 26L34 14M63 43L20 30M62 61L12 49M63 79L20 68M64 97L35 86M64 26L94 14M65 43L108 30M66 61L116 49M65 79L108 68M64 97L93 86"/>
      <path d="M192 6V120M171 14L213 33M171 43L213 62M171 72L213 91" stroke="#eef1e6" stroke-width="3"/>
    </g>
    <g fill="#e6dfc8"><circle cx="19" cy="150" r="3"/><circle cx="45" cy="175" r="2.5"/><circle cx="80" cy="151" r="2"/><circle cx="107" cy="194" r="3"/><circle cx="27" cy="224" r="2"/><circle cx="72" cy="218" r="3"/><circle cx="111" cy="238" r="2.2"/><circle cx="40" cy="201" r="1.8"/></g>
    <g fill="none" stroke="#f0eee7" stroke-width="2"><path d="M139 138Q188 181 238 139M139 157Q188 202 238 157M139 177Q188 221 238 177M148 127Q178 183 205 240M169 127Q199 183 226 240"/></g>
    <g fill="none" stroke="#f5f1e6" stroke-width="1.3"><path d="M8 132L120 248M15 128L128 241M132 128L248 248M140 128L256 240"/></g>
  </svg>`;
  atlasTexture = await drawing(svg, 256, 256);
  return atlasTexture;
}

function randomFor(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function range(random, a, b) { return a + random() * (b - a); }
function mesh(material) { return { material, positions: [], normals: [], uvs: [], indices: [] }; }
function vertex(m, p, n, uv) {
  const i = m.positions.length / 3;
  m.positions.push(...p); m.normals.push(...n); m.uvs.push(...uv);
  return i;
}
function triangle(m, a, b, c, twoSided = true) {
  m.indices.push(a, b, c);
  if (twoSided) m.indices.push(c, b, a);
}
function quad(m, a, b, c, d, twoSided = true) {
  triangle(m, a, b, c, twoSided); triangle(m, a, c, d, twoSided);
}
function tileUv(tile, u, v) {
  return [((tile % 2) + .06 + .88 * u) / 2, (Math.floor(tile / 2) + .06 + .88 * v) / 2];
}

function addBlade(m, root, angle, height, reach, width, droop, bend, sway, random) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], lateral = [-radial[2], 0, radial[0]];
  const path = t => add(root, add(mul(radial, reach * Math.pow(t, 1.24)), add(mul(lateral, sway * Math.sin(Math.PI * t)), [0, height * (t - droop * t * t), 0])));
  const rings = 6, front = [], back = [], tile = 0;
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), center = path(t), tangent = unit(sub(path(Math.min(1, t + .006)), path(Math.max(0, t - .006))));
    const normal = unit(cross(lateral, tangent));
    const taper = Math.pow(Math.max(.04, Math.sin(Math.PI * (.08 + .84 * t))), .72);
    const half = width * taper * (.91 + random() * .14) / 2;
    const ridge = width * .12 * Math.sin(Math.PI * t);
    const pts = [add(center, mul(lateral, -half)), add(center, mul(normal, ridge)), add(center, mul(lateral, half))];
    for (let k = 0; k < 3; k++) {
      const uv = tileUv(tile, k / 2, t);
      front.push(vertex(m, pts[k], normal, uv));
      back.push(vertex(m, add(pts[k], mul(normal, -.0006)), mul(normal, -1), uv));
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let k = 0; k < 2; k++) {
    const a = front[j * 3 + k], b = front[j * 3 + k + 1], c = front[(j + 1) * 3 + k + 1], d = front[(j + 1) * 3 + k];
    quad(m, a, b, c, d, false);
    const ab = back[j * 3 + k], bb = back[j * 3 + k + 1], cb = back[(j + 1) * 3 + k + 1], db = back[(j + 1) * 3 + k];
    quad(m, db, cb, bb, ab, false);
  }
}

// Cylindrical rush leaves contrast with the folded, ribbon-like Luzula blades.
function addRoundBlade(m, root, angle, height, reach, width, droop, sway, random) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], lateral = [-radial[2], 0, radial[0]];
  const path = t => add(root, add(mul(radial, reach * Math.pow(t, 1.20)), add(mul(lateral, sway * Math.sin(Math.PI * t)), [0, height * (t - droop * t * t), 0])));
  const rings = 7, sides = 6, base = m.positions.length / 3;
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), center = path(t), tangent = unit(sub(path(Math.min(1, t + .006)), path(Math.max(0, t - .006))));
    const u = unit(cross(tangent, Math.abs(tangent[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), v = unit(cross(tangent, u));
    const taper = .10 + .90 * Math.pow(Math.max(0, Math.sin(Math.PI * (.06 + .88 * t))), .58);
    const radius = width * taper * range(random, .46, .54);
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides, normal = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      vertex(m, add(center, mul(normal, radius)), normal, tileUv(1, i / sides, t));
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) {
    const a = base + j * sides + i, b = base + j * sides + (i + 1) % sides;
    const c = base + (j + 1) * sides + (i + 1) % sides, d = base + (j + 1) * sides + i;
    quad(m, a, b, c, d);
  }
}

function addTube(m, start, end, radius, random, bend = [0, 0, 0], sides = 5) {
  const axis = unit(sub(end, start)), ref = Math.abs(axis[1]) > .91 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = unit(cross(axis, u)), rings = 4, base = m.positions.length / 3;
  const taper = [.72, 1, .82, .48];
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), center = add(add(start, mul(sub(end, start), t)), mul(bend, Math.sin(Math.PI * t)));
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides, radial = unit(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))));
      const r = radius * taper[j] * (j === 1 ? 1 + (random() - .5) * .06 : 1);
      const id = vertex(m, add(center, mul(radial, r)), radial, tileUv(1, i / sides, t));
      if (id !== base + j * sides + i) throw new Error('tube vertex ordering error');
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) {
    const a = base + j * sides + i, b = base + j * sides + (i + 1) % sides;
    const c = base + (j + 1) * sides + (i + 1) % sides, d = base + (j + 1) * sides + i;
    quad(m, a, b, c, d);
  }
}

function frame(axis) {
  const a = unit(axis), ref = Math.abs(a[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(a, ref));
  return [u, unit(cross(a, u)), a];
}
function addPod(m, center, radius, length, axis = [0, 1, 0], sides = 5) {
  const [u, v, a] = frame(axis), rings = [[-.50, .12], [-.25, .76], [.12, 1], [.43, .65]], base = m.positions.length / 3;
  for (let j = 0; j < rings.length; j++) {
    const [t, scale] = rings[j], c = add(center, mul(a, length * t));
    for (let i = 0; i < sides; i++) {
      const phi = TAU * i / sides, radial = add(mul(u, Math.cos(phi)), mul(v, Math.sin(phi)));
      const n = unit(add(mul(radial, .8), mul(a, (j < 2 ? -.25 : .20))));
      vertex(m, add(c, mul(radial, radius * scale)), n, tileUv(2, i / sides, j / (rings.length - 1)));
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
    const x = base + j * sides + i, y = base + j * sides + (i + 1) % sides;
    const z = base + (j + 1) * sides + (i + 1) % sides, w = base + (j + 1) * sides + i;
    quad(m, x, y, z, w);
  }
}

function addPuff(m, center, radius, axis = [0, 1, 0]) {
  const [u, v, a] = frame(axis), sides = 7, rings = [[-.5, .12], [-.28, .70], [0, 1], [.29, .76], [.5, .08]], base = m.positions.length / 3;
  for (let j = 0; j < rings.length; j++) {
    const [t, scale] = rings[j], c = add(center, mul(a, radius * 1.50 * t));
    for (let i = 0; i < sides; i++) {
      const phi = TAU * i / sides, radial = add(mul(u, Math.cos(phi)), mul(v, Math.sin(phi)));
      const n = unit(add(mul(radial, .8), mul(a, t * .65)));
      vertex(m, add(c, mul(radial, radius * scale)), n, tileUv(3, i / sides, j / (rings.length - 1)));
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
    const x = base + j * sides + i, y = base + j * sides + (i + 1) % sides;
    const z = base + (j + 1) * sides + (i + 1) % sides, w = base + (j + 1) * sides + i;
    quad(m, x, y, z, w);
  }
}

function clusterCenters(count, profile, random, wide) {
  const spread = wide ? .255 : .165, points = [];
  for (let i = 0; i < count; i++) {
    const phase = profile.angle + TAU * i / count + range(random, -.16, .16);
    const radial = count === 1 ? 0 : spread * (i % 2 ? 1 : .78) * range(random, .88, 1.10);
    let x = Math.cos(phase) * radial, z = Math.sin(phase) * radial;
    if (profile.layout === 'paired') z *= .45;
    if (profile.layout === 'arc') { x *= 1.12; z = Math.sin(phase) * radial * .68 + spread * .12; }
    if (profile.layout === 'tight') { x *= .70; z *= .70; }
    if (profile.layout === 'fan') { x += (i - (count - 1) / 2) * .035; z *= .85; }
    if (profile.layout === 'scatter') { x += range(random, -.035, .035); z += range(random, -.035, .035); }
    if (profile.layout === 'loose') { x *= 1.1; z *= .82; }
    points.push([x, 0, z]);
  }
  return points;
}

function addFloweringTip(profile, random, stemMesh, headMesh, cottonMesh, root, tip, height) {
  const branch = profile.branching, centerY = height * .88;
  if (branch === 'cotton') {
    const puffCount = 1 + (random() < .38 ? 1 : 0);
    for (let i = 0; i < puffCount; i++) {
      const a = random() * TAU, p = add(tip, [Math.cos(a) * .027, range(random, -.012, .018), Math.sin(a) * .027]);
      addTube(stemMesh, add(root, [0, centerY, 0]), p, .0023, random);
      addPuff(cottonMesh, p, profile.flowerSize * 1.17 * range(random, .78, 1.06), unit([Math.cos(a) * .2, 1, Math.sin(a) * .2]));
    }
    return;
  }
  const pod = (at, direction, scale = 1) => addPod(headMesh, at, profile.flowerSize * 1.24 * scale, profile.flowerSize * range(random, 1.65, 2.25) * scale, direction);
  if (branch === 'cyme') {
    const side = Math.cos(random() * TAU), front = Math.sin(random() * TAU);
    const node = add(root, [side * .015, height * .76, front * .015]);
    const crown = add(node, [side * .085, height * .11, front * .055]);
    addTube(stemMesh, node, crown, .0026, random, [side * .012, 0, front * .01]);
    for (let i = 0; i < 3; i++) {
      const a = profile.angle + i * TAU / 3 + range(random, -.22, .22);
      const end = add(crown, [Math.cos(a) * .037, range(random, -.006, .016), Math.sin(a) * .037]);
      addTube(stemMesh, crown, end, .0020, random);
      pod(end, [Math.cos(a) * .2, 1, Math.sin(a) * .2], range(random, .75, 1.0));
    }
    pod(crown, [0, 1, 0], .82);
    return;
  }
  if (branch === 'panicle' || branch === 'white-panicle' || branch === 'loose') {
    const branches = branch === 'loose' ? 2 : 3;
    for (let i = 0; i < branches; i++) {
      const t = .73 + i * .075, base = add(root, [0, height * t, 0]);
      const a = profile.angle + i * 2.38 + range(random, -.24, .24), reach = range(random, .045, .072);
      const end = add(base, [Math.cos(a) * reach, range(random, .025, .055), Math.sin(a) * reach]);
      addTube(stemMesh, base, end, .0021, random);
      const pods = branch === 'loose' ? 2 : 2 + (i === 1 ? 1 : 0);
      for (let j = 0; j < pods; j++) {
        const spread = (j - (pods - 1) / 2) * .012;
        const at = add(end, [Math.cos(a + 1.5) * spread, range(random, -.006, .008), Math.sin(a + 1.5) * spread]);
        pod(at, [Math.cos(a) * .14, 1, Math.sin(a) * .14], range(random, .72, .96));
      }
    }
    return;
  }
  if (branch === 'cluster') {
    for (let i = 0; i < profile.headCount; i++) {
      const a = profile.angle + i * 2.4 + range(random, -.2, .2), r = range(random, .016, .043);
      const at = add(tip, [Math.cos(a) * r, range(random, -.012, .014), Math.sin(a) * r]);
      if (i > 1) addTube(stemMesh, add(root, [0, height * .87, 0]), at, .0019, random);
      pod(at, [Math.cos(a) * .12, 1, Math.sin(a) * .12], range(random, .75, 1));
    }
    return;
  }
  if (branch === 'terminal') {
    const count = profile.headCount;
    for (let i = 0; i < count; i++) {
      const a = profile.angle + i * TAU / count + range(random, -.12, .12), r = range(random, .008, .026);
      pod(add(tip, [Math.cos(a) * r, range(random, -.01, .01), Math.sin(a) * r]), [Math.cos(a) * .16, 1, Math.sin(a) * .16], range(random, .82, 1.10));
    }
    return;
  }
  // A toad-rush-like open, tiny flower group: a few spaced, pale capsules on fine branchlets.
  for (let i = 0; i < profile.headCount; i++) {
    const a = profile.angle + i * 2.22 + range(random, -.26, .26), t = .78 + (i % 2) * .06;
    const base = add(root, [0, height * t, 0]), end = add(base, [Math.cos(a) * .033, .025, Math.sin(a) * .033]);
    addTube(stemMesh, base, end, .0018, random);
    pod(end, [0, 1, 0], .65);
  }
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function fitToRow(parts, row) {
  const points = parts.flatMap(part => part.positions), box = bounds(points);
  const span = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]];
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / span[k]);
  const center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
        part.normals[i + k] = n[k];
      }
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(name => row.short.includes(name));
  const profile = SPECIES[key];
  if (!profile) throw new Error(`Unknown nat010 species: ${row.name} (${row.short})`);
  const wide = /-002(?:-v1)?$/.test(row.short) || row.name.includes('넓게 퍼진');
  const random = randomFor(`${key}|${wide ? 'wide-spread' : 'paired-clump'}`);
  const group = Array.from({ length: 6 }, (_, material) => mesh(material));
  const [leafMesh, altLeafMesh, stemMesh, nodeMesh, flowerMesh, cottonMesh] = group;
  const centers = clusterCenters(wide ? 3 : 2, profile, random, wide);
  const leafTotal = profile.leaves + (wide ? Math.ceil(profile.leaves * .20) : 0);
  for (let i = 0; i < leafTotal; i++) {
    const root = centers[i % centers.length], angle = profile.angle + i * 2.399963 + range(random, -.29, .29);
    const radial = range(random, .006, .038), start = add(root, [Math.cos(angle) * radial, range(random, .002, .018), Math.sin(angle) * radial]);
    const height = range(random, .65, .84) * (1 - profile.droop * .16);
    const reach = profile.reach * range(random, .77, 1.22) * (wide ? 1.04 : 1);
    const width = profile.width * range(random, .77, 1.20);
    const targetMesh = i % 5 === 0 ? altLeafMesh : leafMesh;
    if (profile.section === 'round') addRoundBlade(targetMesh, start, angle, height, reach, width, profile.droop * range(random, .72, 1.16), range(random, -.018, .018), random);
    else addBlade(targetMesh, start, angle, height, reach, width, profile.droop * range(random, .72, 1.16), range(random, -.028, .028), range(random, -.018, .018), random);
  }

  const stemCount = profile.stems + (wide ? 1 : 0);
  for (let i = 0; i < stemCount; i++) {
    const rootBase = centers[i % centers.length], a = profile.angle + i * 2.399963 + range(random, -.32, .32);
    const root = add(rootBase, [range(random, -.022, .022), .004, range(random, -.022, .022)]);
    const lean = range(random, .012, .060), top = add(root, [Math.cos(a) * lean, profile.stemHeight * range(random, .90, 1.02), Math.sin(a) * lean]);
    addTube(stemMesh, root, top, profile.stemRadius * range(random, .84, 1.14), random, [range(random, -.014, .014), 0, range(random, -.014, .014)]);
    if (profile.nodes) for (const t of [.34, .61, .82]) {
      const at = add(root, mul(sub(top, root), t));
      addPod(nodeMesh, at, profile.stemRadius * 1.05, .010, unit(sub(top, root)), 5);
    }
    addFloweringTip(profile, random, stemMesh, flowerMesh, cottonMesh, root, top, profile.stemHeight);
  }

  fitToRow(group, row);
  for (const part of group) allParts().push(part);
  const points = group.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${key} exceeds 2500 points: ${points}`);
  const leafAlt = mix(profile.leaf, profile.alt, .35), stemColour = green('teal', 'sage', .20, .70);
  const nodeColour = mix(stemColour, profile.leaf, .38);
  return {
    materials: [
      { name: `${key} · foliage`, texture: 0, color: linear(profile.leaf) },
      { name: `${key} · young blades`, texture: 0, color: linear(leafAlt) },
      { name: `${key} · culms`, texture: 0, color: linear(stemColour) },
      { name: `${key} · culm nodes`, texture: 0, color: linear(nodeColour) },
      { name: `${key} · seedheads`, texture: 0, color: linear(profile.flower) },
      { name: `${key} · cotton tufts`, texture: 0, color: linear(profile.flower) },
    ],
    textures: [await leafAtlas()],
    bake: { rays: 28, far: row.h * .055, strength: .27 },
  };
}
