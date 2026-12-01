// Five birches, three genuine growth habits each. All foliage is closed opaque geometry.
// Natural green shades are obtained by tinting the house sage; every image is shared.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const rgb = c => `rgb(${c.map(x => Math.round(x)).join(',')})`;
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, t) => a.map(v => v * t);

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let s = seed >>> 0;
  return () => { s += 0x6D2B79F5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = {
  platyphylla: { label: '자작나무', tint: [.50, .78, .28], bark: 0, barkTint: [1, 1, 1],
    leaf: [.05, .38, .51, .43, .26, .12, 0], length: .069, width: .046, crown: 1.02, spread: .99, lean: .025, phase: .37, lowCount: 8, highCount: 5, lowY: .655 },
  costata: { label: '거제수나무', tint: [.43, .72, .22], bark: 1, barkTint: [1, .97, .90],
    leaf: [.03, .27, .42, .49, .35, .16, 0], length: .083, width: .043, crown: 1.17, spread: .92, lean: -.018, phase: 1.91, lowCount: 7, highCount: 6, lowY: .68 },
  ermanii: { label: '사스래나무', tint: [.59, .77, .25], bark: 1, barkTint: [1, .92, .82],
    leaf: [.20, .49, .52, .43, .30, .13, 0], length: .069, width: .055, crown: .87, spread: 1.12, lean: .068, phase: 3.28, lowCount: 9, highCount: 5, lowY: .625 },
  schmidtii: { label: '박달나무', tint: [.32, .60, .24], bark: 2, barkTint: [.88, .89, .89],
    leaf: [.07, .35, .49, .47, .34, .16, 0], length: .079, width: .037, crown: .98, spread: .96, lean: -.032, phase: 5.10, lowCount: 8, highCount: 4, lowY: .665 },
  dahurica: { label: '물박달나무', tint: [.46, .72, .18], bark: 3, barkTint: [1, .95, .91],
    leaf: [.29, .51, .51, .42, .28, .12, 0], length: .067, width: .057, crown: .92, spread: 1.04, lean: .039, phase: 4.02, lowCount: 7, highCount: 4, lowY: .62 },
};

let shared;
async function sharedTextures() {
  if (shared) return shared;
  shared = (async () => {
    // Four bark types occupy one opaque 256px atlas; no species-specific image copies.
    const r = random(74074), chunks = [];
    const bases = [P.ivory, mix(P.cream, P.peach, .16), mix(WOODS.walnut.base, P.charcoal, .58), mix(WOODS.walnut.base, P.warmGrey, .36)];
    for (let q = 0; q < 4; q++) {
      const ox = q % 2 * 128, oy = Math.floor(q / 2) * 128;
      chunks.push(`<g transform="translate(${ox} ${oy})"><rect width="128" height="128" fill="${rgb(bases[q])}"/>`);
      for (let i = 0; i < 42; i++) {
        const x = 3 + r() * 115, y = 3 + r() * 120, w = 3 + r() * 17;
        const color = q < 2 ? (q === 0 ? P.charcoal : P.clay) : (i % 3 ? P.charcoal : P.sand);
        chunks.push(`<path d="M${x.toFixed(2)} ${y.toFixed(2)}q${(w * .45).toFixed(2)} -1.5 ${w.toFixed(2)} 0" fill="none" stroke="${rgb(color)}" stroke-width="${(q === 0 ? .7 + r() * 2.2 : .4 + r() * 1.0).toFixed(2)}" opacity="${q < 2 ? .50 : .43}"/>`);
      }
      for (let i = 0; i < 9; i++) {
        const x = 4 + r() * 108, y = 8 + r() * 100;
        if (q === 2) chunks.push(`<path d="M${x} 0q-4 31 1 62t-2 66" fill="none" stroke="${rgb(P.charcoal)}" stroke-width="2.2" opacity=".65"/>`);
        else chunks.push(`<path d="M${x} ${y}q12 -5 21 0l-2 6q-10 -5 -19 -1" fill="${rgb(q === 3 ? P.sand : P.cream)}" stroke="${rgb(q === 0 ? P.warmGrey : P.clay)}" stroke-width=".6" opacity=".57"/>`);
      }
      // A few characteristic branch scars, understated rather than polka-dot bark.
      for (const [x, y] of [[23, 47], [84, 89]]) chunks.push(`<path d="M${x - 4} ${y}q4 -6 8 0q-4 3 -8 0" fill="${rgb(P.charcoal)}" opacity="${q === 0 ? .59 : .28}"/>`);
      chunks.push('</g>');
    }
    const bark = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${chunks.join('')}</svg>`, 256, 256);
    const canopy = await texture(256, (u, v) => {
      const row = Math.floor(v * 10), x = ((u * 11 + (row % 2) * .5) % 1) - .5;
      const y = (v * 10) % 1 - .5;
      const leaf = Math.max(0, 1 - x * x * 6 - y * y * 4);
      const edge = Math.exp(-Math.pow(Math.abs(x) - .28 * Math.sqrt(Math.max(0, 1 - y * y * 4)), 2) * 1800);
      const k = .97 + leaf * .025 - edge * .012 + (noise(u, v, 7, 74) - .5) * .035;
      return P.sage.map(c => c * k);
    }, { quality: 86 });
    const leaf = await texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) * 90, 2));
      const veinAt = ((v * 7 + Math.abs(u - .5) * 4.4) % 1);
      const veins = Math.exp(-Math.pow((veinAt - .45) * 22, 2));
      const k = .94 + midrib * .14 + veins * .055 + (noise(u, v, 16, 174) - .5) * .025;
      return P.sage.map(c => c * k);
    }, { quality: 90 });
    return [bark, canopy, leaf];
  })();
  return shared;
}

function register(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}
function bounds(ps) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ps.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], ps[i + k]); max[k] = Math.max(max[k], ps[i + k]);
  }
  return { min, max };
}

// Soft, slightly scalloped leaf cushions. Smooth normals keep the few rings rounded.
function cushion(material, center, radius, phase, seg = 10, rings = 7, turn = 0) {
  const ps = [], ns = [], uv = [], ids = [], c = Math.cos(turn), s = Math.sin(turn);
  const rotate = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings * Math.PI, st = Math.sin(t), ct = Math.cos(t);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU;
      const lobe = 1 + .065 * Math.sin(a * 3 + phase) * st * st + .035 * Math.cos(a * 5 - phase + t * 2);
      const p = rotate([Math.cos(a) * st * radius[0] * lobe, ct * radius[1], Math.sin(a) * st * radius[2] * lobe]);
      const n = norm(rotate([Math.cos(a) * st / radius[0], ct / radius[1], Math.sin(a) * st / radius[2]]));
      ps.push(...add(p, center)); ns.push(...n); uv.push(i / seg * 2, j / rings * 1.7);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, d = a + seg + 1, c = d + 1;
    ids.push(a, b, c, a, c, d);
  }
  return register(material, ps, ns, uv, ids);
}

// Swept tapering branches, with a gently changing frame instead of intersecting cylinders.
function branch(path, slot, material = 0, seg = 7) {
  const ps = [], ns = [], uv = [], ids = [];
  for (let j = 0; j < path.length; j++) {
    const p = path[j], lo = path[Math.max(0, j - 1)], hi = path[Math.min(path.length - 1, j + 1)];
    const tangent = norm([hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]);
    const right = norm(cross(Math.abs(tangent[1]) < .94 ? [0, 1, 0] : [0, 0, 1], tangent));
    const forward = cross(tangent, right);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU, n = add(mul(right, Math.cos(a)), mul(forward, Math.sin(a)));
      ps.push(p[0] + n[0] * p[3], Math.max(0, p[1] + n[1] * p[3]), p[2] + n[2] * p[3]);
      ns.push(...n);
      uv.push((slot % 2 + .025 + .95 * i / seg) / 2, (Math.floor(slot / 2) + .025 + .95 * j / (path.length - 1)) / 2);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, d = a + seg + 1, c = d + 1;
    ids.push(a, c, b, a, d, c);
  }
  for (const end of [0, path.length - 1]) {
    const center = ps.length / 3, p = path[end], sign = end === 0 ? -1 : 1;
    ps.push(...p.slice(0, 3)); ns.push(0, sign, 0); uv.push(.25, .25);
    for (let i = 0; i < seg; i++) {
      const a = end * (seg + 1) + i;
      ids.push(...(end === 0 ? [center, a, a + 1] : [center, a + 1, a]));
    }
  }
  return register(material, ps, ns, uv, ids);
}

// A closed, folded leaf with a species-specific toothed outline, never an alpha card.
function leafShape(center, length, width, shape, yaw, pitch, material = 4) {
  const outline = [];
  for (let i = 0; i < shape.length; i++) outline.push([shape[i] * width, (i / (shape.length - 1) - .5) * length]);
  for (let i = shape.length - 2; i >= 0; i--) outline.push([-shape[i] * width, (i / (shape.length - 1) - .5) * length]);
  const rotate = p => {
    const y = p[1] * Math.cos(pitch) - p[2] * Math.sin(pitch), z = p[1] * Math.sin(pitch) + p[2] * Math.cos(pitch);
    return [p[0] * Math.cos(yaw) + z * Math.sin(yaw), y, -p[0] * Math.sin(yaw) + z * Math.cos(yaw)];
  };
  const ps = [], ns = [], uv = [], ids = [], n = outline.length;
  for (const side of [1, -1]) {
    const base = ps.length / 3;
    ps.push(...add(center, rotate([0, -.03 * length, side * length * .065])));
    ns.push(...rotate([0, 0, side])); uv.push(.5, .47);
    for (const [x, y] of outline) {
      const p = rotate([x, y, 0]); ps.push(...add(center, p));
      ns.push(...norm(rotate([x / width * .32, y / length * .18, side])));
      uv.push(.5 + x / width, .5 + y / length);
    }
    for (let i = 0; i < n; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % n;
      ids.push(...(side === 1 ? [base, a, b] : [base, b, a]));
    }
  }
  return register(material, ps, ns, uv, ids);
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.box.min[k]); max[k] = Math.max(max[k], part.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(s => row.short.includes(`betula-${s}-`));
  if (!key) throw Error('Unknown nat074 species: ' + row.short);
  const species = SPECIES[key];
  const form = /갈라진|비대칭/.test(row.name) ? 2 : /넓어진/.test(row.name) ? 1 : 0;
  // Species is the primary seed; forms change both topology and their own twig arrangement.
  const rand = random(hash(key) ^ Math.imul(form + 1, 74071));
  const first = allParts().length, slot = species.bark;
  const wide = form === 1, split = form === 2;
  const sway = species.lean + (split ? -.055 : 0);
  const forkY = split ? .285 : key === 'dahurica' ? .365 : .405;
  const trunk = [[0, 0, 0, .033], [-.008, .045, .004, .026], [.006, .19, -.003, .021],
    [sway * .32, forkY, .008, .017], [sway * .65, .60, .012, .012], [sway, .82, -.005, .004]];
  branch(trunk, slot, 0, 9);
  // Root flare is part of the tree, with no surrounding disc or planting mat.
  for (let i = 0; i < 5; i++) {
    const a = species.phase + i * TAU / 5 + rand() * .2, extent = .055 + rand() * .025;
    branch([[0, .045, 0, .017], [Math.cos(a) * extent * .45, .018, Math.sin(a) * extent * .45, .011],
      [Math.cos(a) * extent, .002, Math.sin(a) * extent, .003]], slot, 0, 6);
  }
  if (split) {
    branch([[sway * .28, forkY - .035, .006, .019], [.075, .45, -.028, .016],
      [.145, .64, -.043, .010], [.20, .845, -.025, .003]], slot, 0, 8);
  }

  const clusters = [];
  const addCluster = (center, radius, tier, a) => clusters.push({ center, radius, tier, a, phase: rand() * TAU });
  const lower = wide ? species.lowCount + 2 : species.lowCount;
  const upper = wide ? species.highCount + 1 : species.highCount;
  for (let i = 0; i < lower; i++) {
    const a = species.phase + i * TAU / lower + (rand() - .5) * .27;
    const spread = (wide ? .385 : .345) * species.spread * (.93 + rand() * .14);
    const x = Math.cos(a) * spread + sway * .7 + (split && Math.cos(a) > 0 ? .035 : 0);
    const z = Math.sin(a) * spread * (.94 + rand() * .12);
    const y = species.lowY + (rand() - .5) * .09 + (split ? Math.cos(a) * .055 : 0);
    const radius = [.151 + rand() * .026, (.127 + rand() * .023) * species.crown, .141 + rand() * .030];
    addCluster([x, y, z], radius, 0, a);
    const start = [sway * .35, forkY + rand() * .10, .008, .011 + rand() * .003];
    const mid = [x * .50, y - .13, z * .45, .008];
    branch([start, mid, [x * .91, y + .006, z * .91, .003]], slot, 0, 7);
    branch([[mid[0], mid[1], mid[2], .006], [x * .70 - Math.sin(a) * .06, y - .025, z * .70 + Math.cos(a) * .06, .0025]], slot, 0, 5);
  }
  for (let i = 0; i < upper; i++) {
    const a = species.phase + .55 + i * TAU / upper + (rand() - .5) * .30;
    const r = (wide ? .265 : .235) * species.spread;
    const c = [Math.cos(a) * r + sway, .805 + (rand() - .5) * .065, Math.sin(a) * r];
    addCluster(c, [.151 + rand() * .016, .133 * species.crown, .146 + rand() * .018], 1, a);
    branch([[sway * .65, .575, .01, .009], [c[0] * .71, c[1] - .10, c[2] * .68, .006],
      [c[0], c[1] + .035, c[2], .002]], slot, 0, 6);
  }
  addCluster([sway * .9, .905, -.012], [.162, .119 * species.crown, .16], 2, species.phase);
  addCluster([sway - .07, .736, .038], [.174, .153, .166], 2, species.phase + 1);
  if (split) addCluster([.15, .82, -.025], [.15, .138 * species.crown, .16], 2, species.phase - .5);

  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci], { center: c, radius: r, a } = cl;
    const mat = ci % 6 === 2 ? 2 : ci % 6 === 4 ? 3 : 1;
    cushion(mat, c, r, cl.phase, 10, 7, cl.phase * .2);
    // Smaller edge growth joins the principal mass and breaks the regular spherical outline.
    if (ci % 2 === 0) cushion(ci % 4 === 0 ? 2 : 1,
      [c[0] + Math.cos(a + .5) * r[0] * .65, c[1] - r[1] * .13, c[2] + Math.sin(a + .5) * r[2] * .65],
      [r[0] * .64, r[1] * .62, r[2] * .62], cl.phase + 1.4, 8, 5);
    // Three substantial leaves per cluster, placed on the surface, not floating confetti.
    for (let j = 0; j < 4; j++) {
      const theta = a + j * 1.52 + (rand() - .5) * .4, elevation = -.18 + rand() * .88;
      const surface = [c[0] + Math.cos(theta) * r[0] * .99 * Math.cos(elevation),
        c[1] + Math.sin(elevation) * r[1] * .97, c[2] + Math.sin(theta) * r[2] * .99 * Math.cos(elevation)];
      const len = species.length * (1.18 + rand() * .30), width = species.width * (1.17 + rand() * .24);
      leafShape(surface, len, width, species.leaf, theta + Math.PI / 2, -.42 + rand() * 1.4);
    }
  }

  // A few drooping seed catkins tuck under the outer crown. Their warm colour is house brass.
  for (let i = 0; i < 5; i++) {
    const cl = clusters[(i * 3 + Math.floor(species.phase)) % lower], a = cl.a;
    const p = [cl.center[0] + Math.cos(a) * cl.radius[0] * .60, cl.center[1] - cl.radius[1] * .75,
      cl.center[2] + Math.sin(a) * cl.radius[2] * .60];
    branch([[p[0], p[1] + .025, p[2], .002], [p[0] + .005, p[1] - .004, p[2], .001]], slot, 0, 5);
    cushion(5, [p[0] + .005, p[1] - .022, p[2]], [.006, .023, .006], i, 6, 5);
  }

  // Small lifted paper seams on pale or papery bark, attached directly to the trunk.
  if (key !== 'schmidtii') for (let i = 0; i < 5; i++) {
    const y = .095 + i * .051, a = species.phase + i * 2.36, rr = .022 + .003 * (1 - i / 5);
    const center = [sway * y * .65 + Math.cos(a) * rr, y, Math.sin(a) * rr];
    const flap = leafShape(center, .016 + rand() * .009, .016, [.14, .37, .49, .49, .4, .2, 0], a, Math.PI / 2, 0);
    // Constrain the flap UVs to the correct region of the same bark atlas.
    for (let k = 0; k < flap.uvs.length; k += 2) {
      flap.uvs[k] = (slot % 2 + .10 + flap.uvs[k] * .8) / 2;
      flap.uvs[k + 1] = (Math.floor(slot / 2) + .10 + flap.uvs[k + 1] * .8) / 2;
    }
  }

  const parts = allParts().slice(first);
  fit(parts, row);
  const tint = species.tint;
  return {
    materials: [
      { name: `${species.label} bark / lenticels and paper`, texture: 0, color: [...species.barkTint, 1] },
      { name: `${species.label} sage green canopy`, texture: 1, color: [...tint, 1] },
      { name: 'Sunlit new growth', texture: 1, color: [...tint.map((v, k) => Math.min(1, v * [1.12, 1.07, 1.10][k])), 1] },
      { name: 'Inner green foliage', texture: 1, color: [...tint.map(v => v * .88), 1] },
      { name: `${species.label} veined leaves`, texture: 2, color: [...tint.map((v, k) => Math.min(1, v * [1.09, 1.04, 1.06][k])), 1] },
      { name: 'Soft brass birch catkins', color: [...P.brass.map(v => v / 255 * .69), 1] },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, far: .24, strength: .24 },
  };
}
