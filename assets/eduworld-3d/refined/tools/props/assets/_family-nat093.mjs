// Twelve fallen-tree forms: warm textured bark, visible end grain, and each catalog's own broken silhouette.
// All small textures are family-shared; the form and branching are deterministically seeded by short id.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c, gain = [1, 1, 1]) => [...c.map((v, i) => Math.min(1, v * gain[i] / 255)), 1];

function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

// A softly irregular low-poly sweep, with tangent frames stable around both horizontal and upright limbs.
function frame(tangent) {
  const t = unit(tangent), ref = Math.abs(t[1]) > .91 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(t, ref)); return { t, u, v: unit(cross(t, u)) };
}
function sweep(path, radii, { sides = 10, seed = 0, startCap = true, endCap = true, barkMaterial = 0, capMaterial = 2, capRadius = 1 } = {}) {
  const P = [], N = [], U = [], I = [], frames = [], lengths = [0];
  for (let j = 0; j < path.length; j++) {
    const tangent = sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(j - 1, 0)]);
    frames.push(frame(tangent));
    if (j) lengths.push(lengths[j - 1] + Math.hypot(...sub(path[j], path[j - 1])));
  }
  for (let j = 0; j < path.length; j++) for (let i = 0; i <= sides; i++) {
    const a = i / sides * TAU, radial = add(mul(frames[j].u, Math.cos(a)), mul(frames[j].v, Math.sin(a)));
    const rib = .025 * Math.cos(a * 6 + seed) + .012 * Math.sin(a * 3 - seed * .7);
    const swell = 1 + rib + .012 * Math.sin(j * 1.7 + seed);
    P.push(...add(path[j], mul(radial, radii[j] * swell))); N.push(...radial);
    U.push(i / sides, lengths[j] / .62);
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + 1, c = a + sides + 2, d = a + sides + 1;
    const p0 = P.slice(a * 3, a * 3 + 3), p1 = P.slice(b * 3, b * 3 + 3), p2 = P.slice(c * 3, c * 3 + 3);
    const outward = add(add(N.slice(a * 3, a * 3 + 3), N.slice(b * 3, b * 3 + 3)), N.slice(c * 3, c * 3 + 3));
    const forward = dot(cross(sub(p1, p0), sub(p2, p0)), outward) >= 0;
    I.push(...(forward ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  mesh(barkMaterial, P, N, U, I);
  if (startCap) disk(path[0], frames[0], radii[0] * capRadius, capMaterial, -1, 12);
  if (endCap) disk(path.at(-1), frames.at(-1), radii.at(-1) * capRadius, capMaterial, 1, 12);
  return { path, radii, frames };
}

// Concentric rings are painted into a radial UV map; the multiple rings add a readable rounded cut edge.
function disk(center, fr, radius, material = 2, direction = 1, segments = 12, inner = 0) {
  const P = [], N = [], U = [], I = [], rings = inner ? [inner, .58, .78, 1] : [0, .35, .68, 1];
  for (let ri = 0; ri < rings.length; ri++) for (let j = 0; j <= segments; j++) {
    const a = j / segments * TAU, r = rings[ri], radial = add(mul(fr.u, Math.cos(a)), mul(fr.v, Math.sin(a)));
    P.push(...add(center, mul(radial, radius * r))); N.push(...mul(fr.t, direction)); U.push(.5 + .5 * r * Math.cos(a), .5 + .5 * r * Math.sin(a));
  }
  for (let ri = 0; ri < rings.length - 1; ri++) for (let j = 0; j < segments; j++) {
    const a = ri * (segments + 1) + j, b = a + 1, c = a + segments + 2, d = a + segments + 1;
    I.push(...(direction > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  }
  return mesh(material, P, N, U, I);
}

function interpolate(path, radii, t) {
  const f = t * (path.length - 1), j = Math.min(path.length - 2, Math.floor(f)), q = f - j;
  return { point: mix(path[j], path[j + 1], q), radius: radii[j] * (1 - q) + radii[j + 1] * q, fr: frame(sub(path[j + 1], path[j])) };
}

// Narrow raised bark ribbons are useful on peeled sections, and never use alpha or thin texture cards.
function barkPatch(swept, t0, t1, angle, widthAngle, material = 5, rows = 6, across = 4) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rows; j++) {
    const t = t0 + (t1 - t0) * j / rows, { point, radius, fr } = interpolate(swept.path, swept.radii, t);
    const taper = .22 + .78 * Math.sin(Math.PI * j / rows) ** .45;
    for (let i = 0; i <= across; i++) {
      const a = angle + (i / across - .5) * widthAngle * taper, radial = add(mul(fr.u, Math.cos(a)), mul(fr.v, Math.sin(a)));
      P.push(...add(point, mul(radial, radius * 1.035))); N.push(...radial); U.push(i / across, t);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) {
    const a = j * (across + 1) + i, b = a + 1, c = a + across + 2, d = a + across + 1;
    const p0 = P.slice(a * 3, a * 3 + 3), p1 = P.slice(b * 3, b * 3 + 3), p2 = P.slice(c * 3, c * 3 + 3);
    const outward = add(add(N.slice(a * 3, a * 3 + 3), N.slice(b * 3, b * 3 + 3)), N.slice(c * 3, c * 3 + 3));
    I.push(...(dot(cross(sub(p1, p0), sub(p2, p0)), outward) >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  mesh(material, P, N, U, I);
}

function ellipsoid(material, center, radii, phase = 0, sides = 8, rings = 4) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const a = i / sides * TAU, b = j / rings * Math.PI, ripple = 1 + .035 * Math.sin(a * 3 + phase) * Math.sin(b) ** 2;
    const q = [Math.sin(b) * Math.cos(a) * ripple, Math.cos(b), Math.sin(b) * Math.sin(a) * ripple];
    P.push(...q.map((v, k) => center[k] + v * radii[k])); N.push(...unit(q.map((v, k) => v / radii[k]))); U.push(i / sides, j / rings);
    if (i < sides && j < rings) { const k = j * (sides + 1) + i; I.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1); }
  }
  return mesh(material, P, N, U, I);
}

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - mid[k]) * scale[k]; p.normals[i + k] = normal[k]; }
    }
    p.box = bounds(p.positions);
  }
}

const woodBase = mix(WOODS.walnut.base, WOODS.oak.base, .43);
const cutBase = mix(WOODS.birch.base, PALETTE.butter, .18);
let sharedTextures;
function getTextures() {
  return sharedTextures ??= Promise.all([
    texture(192, (u, v) => {
      const warp = fbm(u, v, 5, 931) * .025, grain = .5 + .5 * Math.sin((u + warp) * TAU * 15 + fbm(u, v, 9, 932) * 2.4);
      const fleck = fbm(u, v, 18, 933), groove = Math.max(0, Math.cos((u + warp) * TAU * 9)) ** 14;
      const k = .91 + fleck * .16 - groove * .115 + (noise(u, v, 56, 934) - .5) * .08 + grain * .025;
      return woodBase.map(c => c * k);
    }),
    texture(192, (u, v) => {
      const r = Math.hypot(u - .5, v - .5) * 2, a = Math.atan2(v - .5, u - .5);
      const rings = .5 + .5 * Math.cos(r * TAU * 8 + .55 * Math.sin(a * 3 + r * 5));
      const grain = (fbm(u, v, 7, 941) - .5) * .09, rays = Math.sin(a * 11 + r * 8) * .022;
      const k = .78 + .16 * rings + grain + rays - Math.max(0, r - .90) * .10;
      return cutBase.map(c => c * k);
    }),
    texture(128, (u, v) => {
      const line = .5 + .5 * Math.sin(u * TAU * 10 + Math.sin(v * TAU * 3) * .25);
      const k = .96 - Math.max(0, line - .87) * .25 + (fbm(u, v, 6, 951) - .5) * .07;
      return mix(WOODS.pine.base, PALETTE.sand, .24).map(c => c * k);
    }),
  ]);
}

export default async function make(row) {
  const start = allParts().length, idx = Number(row.short.match(/fallen-log-(\d+)/)?.[1] || 1), rng = random(`nat093:${row.short}:${row.name}`);
  // Natural bark stays distinctly warm; the modest per-form tint keeps a grouped set lively without looking painted.
  const tones = [
    [1.02, .98, .91], [.97, .88, .77], [1.04, .96, .84], [.91, .81, .69], [1.06, 1.00, .87],
    [.98, .88, .75], [1.05, .98, .86], [1.02, .94, .80], [.92, .84, .72], [1.02, .93, .81],
    [.90, .82, .73], [1.05, .97, .84],
  ][(idx - 1) % 12];
  const materials = [
    { name: 'Warm furrowed hardwood bark', texture: 0, color: [...tones, 1] },
    { name: 'Fresh warm split wood', texture: 1, color: [1.04, 1.01, .92, 1] },
    { name: 'Soft end grain', texture: 1, color: [1, 1, 1, 1] },
    { name: 'Deep hollow heartwood', color: rgba(mix(WOODS.walnut.base, PALETTE.clay, .17), [.68, .63, .58]) },
    { name: 'Fresh green moss', color: rgba(PALETTE.sage, [.58, .80, .48]) },
    { name: 'Sun-warmed exposed wood', texture: 2, color: [1.05, 1.03, .98, 1] },
    { name: 'Dark bark knot', color: rgba(WOODS.walnut.base, [.80, .63, .48]) },
    { name: 'Knot edge', color: rgba(PALETTE.clay, [.98, .80, .62]) },
    { name: 'Moss shadow', color: rgba(PALETTE.sage, [.42, .62, .34]) },
  ];
  const mainRadius = idx === 11 ? .365 : idx === 5 ? .425 : .44;
  const baseY = .49;
  // Lay out the centerlines in metres before sweeping a circular cross-section. Scaling a finished
  // unit-width log to a long catalog box was stretching its upright branches into flat blades.
  const tall = [3, 6, 10].includes(idx), radiusScale = tall ? 1 : Math.min(row.h, row.d) / .90;
  const layout = tall ? [row.w, row.h, row.d] : [row.w, radiusScale, radiusScale];
  const metricPath = path => path.map(p => p.map((v, k) => v * layout[k]));
  let trunk;
  const log = (path, rads, opts = {}) => sweep(metricPath(path), rads.map(r => r * radiusScale), { seed: rng() * TAU, ...opts });
  const main = (path, radii = null, opts = {}) => (trunk = log(path, radii || path.map((_, i) => mainRadius * (i === 0 || i === path.length - 1 ? .90 : 1)), opts));
  const branch = (path, scale = .31, opts = {}) => log(path, Array.isArray(scale) ? scale : path.map((_, i) => scale * (i === 0 ? .9 : i === path.length - 1 ? .65 : 1)), { startCap: false, ...opts });

  if (idx === 1) {
    main([[-.50, baseY, -.012], [-.27, .48, .012], [0, .50, -.008], [.25, .49, .018], [.50, .485, 0]]);
    // A couple of low, rounded broken nubs keep a straight bole from reading as a perfect manufactured cylinder.
    branch([[-.17, .80, 0], [-.13, .86, .035], [-.10, .93, .09]], .105, { startCap: false, endCap: true, barkMaterial: 0 });
    branch([[.18, .78, -.02], [.22, .86, -.06]], .085, { startCap: false });
  } else if (idx === 2) {
    main([[-.5, .47, -.13], [-.28, .49, -.18], [-.04, .54, -.07], [.18, .57, .12], [.39, .52, .20], [.5, .49, .17]], [.34, .40, .43, .39, .35, .29]);
    branch([[-.03, .78, -.05], [-.02, .84, -.06], [.04, .91, -.03]], .12, { startCap: false });
  } else if (idx === 3) {
    main([[-.5, .24, -.015], [-.25, .25, .015], [0, .23, 0], [.26, .25, -.02], [.5, .24, 0]], [.20, .205, .19, .20, .19]);
    branch([[-.03, .29, 0], [-.01, .52, -.02], [.025, .73, -.05], [.055, .91, -.10]], [.155, .145, .125, .115], { sides: 12, capMaterial: 1 });
    branch([[.01, .26, -.03], [.075, .28, -.23], [.15, .30, -.46], [.24, .32, -.72]], [.145, .135, .12, .105], { sides: 12, capMaterial: 1 });
  } else if (idx === 4) {
    const path = [[-.5, .49, 0], [-.26, .50, -.015], [0, .50, .008], [.26, .49, .018], [.5, .48, 0]], radii = [.43, .44, .44, .43, .41];
    const hollow = main(path, radii, { startCap: true, endCap: false });
    const tip = hollow.path.at(-1), fr = hollow.frames.at(-1), r = hollow.radii.at(-1);
    disk(tip, fr, r, 2, 1, 14, .47);
    const deep = add(tip, mul(fr.t, -.15));
    const innerIndex = allParts().length;
    sweep([deep, tip], [r * .46, r * .47], { sides: 12, barkMaterial: 3, startCap: false, endCap: false });
    const innerWall = allParts()[innerIndex];
    innerWall.normals = innerWall.normals.map(n => -n);
    for (let i = 0; i < innerWall.indices.length; i += 3) [innerWall.indices[i + 1], innerWall.indices[i + 2]] = [innerWall.indices[i + 2], innerWall.indices[i + 1]];
    disk(deep, fr, r * .46, 3, 1, 12);
    branch([[-.08, .82, -.01], [-.02, .88, .03], [.06, .92, .06]], .075, { startCap: false });
  } else if (idx === 5) {
    main([[-.5, .49, 0], [-.30, .48, .01], [-.08, .51, -.01], [.18, .50, .025], [.5, .49, 0]], [.42, .43, .43, .41, .39]);
    // A long opened split exposes pale fibers; this short broken piece has no upright branches.
    barkPatch(trunk, .35, .998, -Math.PI / 2, .62, 5, 7, 4);
    barkPatch(trunk, .57, .999, -Math.PI / 2, .065, 6, 6, 2);
  } else if (idx === 6) {
    main([[-.5, .22, 0], [-.25, .24, -.02], [0, .25, .01], [.26, .23, 0], [.5, .24, -.02]], [.19, .19, .18, .17, .15]);
    branch([[.12, .30, 0], [.14, .49, -.015], [.17, .72, -.045], [.20, .92, -.10]], [.145, .135, .12, .105], { sides: 12, capMaterial: 1 });
    branch([[-.23, .24, -.02], [-.27, .26, -.17], [-.30, .29, -.36], [-.33, .31, -.59]], [.12, .11, .095, .08], { sides: 10 });
  } else if (idx === 7) {
    main([[-.36, .51, 0], [-.19, .52, .015], [.02, .50, -.01], [.27, .49, 0], [.5, .51, -.02]], [.39, .42, .43, .41, .35]);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + .16, cy = Math.cos(a), sz = Math.sin(a);
      branch([[-.34, .51 + cy * .20, sz * .20], [-.43, .50 + cy * .34, sz * .48], [-.54 - (i % 2) * .02, .49 + cy * .37, sz * .84]], [.12, .075, .024], { sides: 8 });
    }
  } else if (idx === 8) {
    const path = [[-.5, .49, 0], [-.27, .50, .02], [0, .49, -.01], [.24, .51, .025], [.5, .49, 0]], radii = [.43, .44, .43, .42, .40];
    const peeled = main(path, radii, { barkMaterial: 5 });
    for (let j = 0; j < 5; j++) barkPatch(peeled, .08 + j * .15, .32 + j * .13, .55 + j * 1.31, .72 + (j % 2) * .2, 0);
    branch([[-.10, .83, .01], [-.05, .90, .05], [0, .94, .10]], .08, { startCap: false });
  } else if (idx === 9) {
    main([[-.5, .50, -.015], [-.25, .50, .02], [0, .51, -.015], [.27, .49, .02], [.5, .50, 0]], [.43, .44, .44, .42, .39]);
    // The crown straddles the top ridge, with green shoulders visible from both sides.
    const host = trunk;
    for (let i = 0; i < 10; i++) {
      const t = .065 + i * .096, { point, radius, fr } = interpolate(host.path, host.radii, t), a = -Math.PI / 2 + [-.46, .43, .02][i % 3] + (rng() - .5) * .12;
      const radial = add(mul(fr.u, Math.cos(a)), mul(fr.v, Math.sin(a))), c = add(point, mul(radial, radius * .995));
      ellipsoid(i % 4 === 0 ? 8 : 4, c, [.13 + rng() * .02, .030 + rng() * .010, .095 + rng() * .015], rng() * TAU, 8, 4);
    }
    barkPatch(host, .12, .42, -Math.PI / 2 + .40, .72, 4, 5, 3);
    barkPatch(host, .55, .85, -Math.PI / 2 - .42, .72, 4, 5, 3);
  } else if (idx === 10) {
    main([[-.5, .22, 0], [-.25, .24, -.015], [0, .23, 0], [.25, .24, .01], [.5, .22, -.01]], [.19, .19, .18, .18, .16]);
    branch([[-.11, .30, 0], [-.12, .51, .01], [-.13, .70, .04], [-.14, .91, .08]], [.15, .14, .12, .105], { sides: 12, capMaterial: 1 });
    branch([[.10, .28, -.01], [.17, .29, -.21], [.25, .30, -.42], [.33, .31, -.64]], [.145, .135, .12, .105], { sides: 12, capMaterial: 1 });
  } else if (idx === 11) {
    main([[-.5, .49, -.07], [-.26, .52, .05], [0, .46, -.025], [.24, .53, .08], [.5, .47, -.04]], [.31, .34, .30, .32, .25]);
    branch([[-.18, .70, .01], [-.13, .81, .10], [-.05, .93, .15]], [.11, .075, .018], { startCap: false });
    branch([[.24, .69, .02], [.31, .80, -.10], [.39, .87, -.20]], [.085, .052, .016], { startCap: false });
  } else {
    main([[-.5, .49, -.15], [-.27, .50, -.13], [-.04, .49, -.14], [.18, .50, -.13], [.5, .48, -.15]], [.41, .43, .42, .42, .39]);
    // The short log lies beside the main one; most of its circumference and its cut end are exposed.
    const second = log([[-.20, .39, .12], [-.03, .40, .30], [.15, .41, .52], [.36, .42, .79]], [.30, .31, .29, .26], { capMaterial: 1 });
    barkPatch(second, .24, .50, -.70, .38, 5, 4, 4);
  }

  // Surface knots follow the primary bole's real center and radius, so they remain visible on every form.
  if (trunk && idx !== 9) for (let i = 0; i < 3; i++) {
    const t = .20 + i * .23 + rng() * .07, angle = [-.42, .06, .43][i] + (rng() - .5) * .14;
    const { point, radius, fr } = interpolate(trunk.path, trunk.radii, t);
    const radial = add(mul(fr.u, Math.cos(angle)), mul(fr.v, Math.sin(angle)));
    const center = add(point, mul(radial, radius * 1.012)), r = .026 + rng() * .009;
    ellipsoid(7, center, [r * 1.7, r * .62, r * .62], rng() * TAU, 7, 3);
    ellipsoid(6, add(center, mul(radial, .005)), [r, r * .34, r * .30], rng() * TAU, 7, 3);
  }

  const parts = allParts().slice(start);
  if (!parts.length) throw new Error(`nat093: no geometry generated for ${row.short}`);
  fit(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 3000) throw new Error(`${row.short}: ${points} points exceeds the 3000-point budget`);
  for (const material of materials) if (material.color) material.color = material.color.map(v => Math.max(0, Math.min(1, v)));
  return { materials, textures: await getTextures(), bake: { rays: 32, far: Math.min(.28, row.h * .07), strength: .32 } };
}
