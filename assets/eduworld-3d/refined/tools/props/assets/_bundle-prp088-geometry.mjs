import { allParts, roundedBox, decal, cylinder, transform } from '../../kit.mjs';
import { M, REGIONS } from './_bundle-prp088-materials.mjs';

const normal = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const TAU = Math.PI * 2;

function part(material, positions, normals, uvs, indices, isDecal = false) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const p = { material, positions, normals, uvs, indices, box: { min, max }, ...(isDecal ? { decal: true } : {}) };
  allParts().push(p); return p;
}

function inset(poly, amount) {
  return poly.map((p, i) => {
    const prev = poly[(i + poly.length - 1) % poly.length], next = poly[(i + 1) % poly.length];
    const a = normal([p[0] - prev[0], p[1] - prev[1]]), b = normal([next[0] - p[0], next[1] - p[1]]);
    const na = [-a[1], a[0]], nb = [-b[1], b[0]], dot = 1 + na[0] * nb[0] + na[1] * nb[1];
    return [p[0] + amount * (na[0] + nb[0]) / dot, p[1] + amount * (na[1] + nb[1]) / dot];
  });
}

// A bevelled horizontal polygon. Our cross, broad road bend, and small annular
// pavers all have a visible centre, so their top can use this economical fan.
export function slab(material, poly, y0, y1, bevel = .004, uv = 1) {
  const P = [], N = [], U = [], I = [], inner = inset(poly, bevel), n = poly.length;
  const add = (p, norm) => { const i = P.length / 3; P.push(...p); N.push(...norm); U.push(p[0] / uv, p[2] / uv); return i; };
  const center = inner.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const top = add([center[0], y1, center[1]], [0, 1, 0]), bottom = add([center[0], y0, center[1]], [0, -1, 0]);
  const rings = [[inner, y0], [poly, y0 + bevel], [poly, y1 - bevel], [inner, y1]];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ta = add([inner[i][0], y1, inner[i][1]], [0, 1, 0]), tb = add([inner[j][0], y1, inner[j][1]], [0, 1, 0]);
    I.push(top, tb, ta);
    const ba = add([inner[i][0], y0, inner[i][1]], [0, -1, 0]), bb = add([inner[j][0], y0, inner[j][1]], [0, -1, 0]);
    I.push(bottom, ba, bb);
    const out = normal([poly[j][1] - poly[i][1], 0, poly[i][0] - poly[j][0]]);
    for (let r = 0; r < 3; r++) {
      const [pa, ya] = rings[r], [pb, yb] = rings[r + 1];
      const norm = r === 1 ? out : normal([out[0], r === 0 ? -1 : 1, out[2]]);
      const a = add([pa[i][0], ya, pa[i][1]], norm), b = add([pa[j][0], ya, pa[j][1]], norm);
      const c = add([pb[j][0], yb, pb[j][1]], norm), d = add([pb[i][0], yb, pb[i][1]], norm);
      I.push(a, c, b, a, d, c);
    }
  }
  return part(material, P, N, U, I);
}

export function sector(material, cx, cz, ri, ro, a0, a1, y0, y1, { steps = 32, bevel = .003, uv = 1 } = {}) {
  const poly = [];
  // CCW in x/z, from the inner start to the outer start and around the arc.
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps; poly.push([cx + ro * Math.cos(a), cz + ro * Math.sin(a)]);
  }
  if (ri) for (let i = steps; i >= 0; i--) {
    const a = a0 + (a1 - a0) * i / steps; poly.push([cx + ri * Math.cos(a), cz + ri * Math.sin(a)]);
  }
  else poly.push([cx, cz]);
  return slab(material, poly, y0, y1, bevel, uv);
}

export function band(material, cx, cz, radius, width, a0, a1, y, steps = 48) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps;
    for (const r of [radius - width / 2, radius + width / 2]) {
      const x = cx + r * Math.cos(a), z = cz + r * Math.sin(a);
      P.push(x, y, z); N.push(0, 1, 0); U.push(x, z);
    }
    if (i < steps) { const k = i * 2; I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
  }
  return part(material, P, N, U, I, true);
}

export function line(material, x0, z0, x1, z1, y, width) {
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l * width / 2, nz = dx / l * width / 2;
  const P = [x0 + nx, y, z0 + nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x0 - nx, y, z0 - nz];
  return part(material, P, [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, l, 0, l, width, 0, width], [0, 1, 2, 0, 2, 3], true);
}

export function stamp(region, x, y, z, w, d, rotation = 0) {
  const rect = REGIONS[region], p = decal(M.art, x, y, z, w, d);
  p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / 512);
  if (rotation) transform(p, { rotY: rotation, about: [x, y, z] });
  return p;
}

export function printedTop(p, region, x, z, w, d) {
  // roundedBox places the top face first. Move just those triangles to the
  // atlas material, with no coplanar overlay or increase in catalog height.
  const firstSide = Math.floor(p.normals.findIndex((_, i) => i % 3 === 1 && p.normals[i] < -.001) / 3);
  const count = firstSide > 0 ? firstSide : 16, rect = REGIONS[region];
  const P = p.positions.slice(0, count * 3), N = p.normals.slice(0, count * 3), U = [];
  for (let i = 0; i < count; i++) U.push((rect[0] + ((P[i * 3] - x) / w + .5) * rect[2]) / 512, (rect[1] + ((P[i * 3 + 2] - z) / d + .5) * rect[3]) / 512);
  const top = p.indices.filter((_, i) => p.indices[Math.floor(i / 3) * 3] < count);
  p.indices = p.indices.filter((_, i) => p.indices[Math.floor(i / 3) * 3] >= count);
  return part(M.art, P, N, U, top, true);
}

export function edgeJoints(W, D, xs, zs) {
  for (const s of [-1, 1]) {
    for (const x of xs) decal(M.edge, x, .036, s * D / 2, .005, .046, s > 0 ? '+z' : '-z');
    for (const z of zs) decal(M.edge, s * W / 2, .036, z, .005, .046, s > 0 ? '+x' : '-x');
  }
}

export function arcEdgeJoint(cx, cz, radius, angle) {
  const a0 = angle - .003 / radius, a1 = angle + .003 / radius;
  const P = [cx + radius * Math.cos(a0), .014, cz + radius * Math.sin(a0), cx + radius * Math.cos(a1), .014, cz + radius * Math.sin(a1), cx + radius * Math.cos(a1), .061, cz + radius * Math.sin(a1), cx + radius * Math.cos(a0), .061, cz + radius * Math.sin(a0)];
  const n = [Math.cos(angle), 0, Math.sin(angle)];
  return part(M.edge, P, [...n, ...n, ...n, ...n], [0, 0, 1, 0, 1, 1, 0, 1], [0, 2, 1, 0, 3, 2], true);
}

export function pin(x, z, y, size = .035) {
  // The drawing is clipped to a disc, avoiding an opaque square on the stone.
  const P = [x, y, z], N = [0, 1, 0], U = [(288 + 32) / 512, 32 / 512], I = [];
  for (let i = 0; i <= 12; i++) {
    const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a);
    P.push(x + c * size / 2, y, z + s * size / 2); N.push(0, 1, 0); U.push((288 + 32 + c * 27) / 512, (32 + s * 27) / 512);
    if (i < 12) I.push(0, i + 2, i + 1);
  }
  return part(M.art, P, N, U, I, true);
}

export function drain(x, z, y, w = .32, d = .65, rotation = 0) {
  const p = roundedBox(M.metal, x, y - .003, z, w + .025, .01, d + .025, .004, { seg: 1, res: 10 });
  if (rotation) transform(p, { rotY: rotation, about: [x, y, z] });
  stamp('grate', x, y + .0021, z, w, d, rotation);
}

export function cover(x, z, y, radius = .36) {
  cylinder(M.metal, x, y - .0025, z, radius, .009, { seg: 32, res: 10 });
  const P = [x, y + .0021, z], N = [0, 1, 0], U = [80 / 512, 80 / 512], I = [];
  for (let i = 0; i <= 40; i++) {
    const a = i / 40 * TAU, c = Math.cos(a), s = Math.sin(a);
    P.push(x + c * radius, y + .0021, z + s * radius); N.push(0, 1, 0); U.push((80 + c * 77) / 512, (80 + s * 77) / 512);
    if (i < 40) I.push(0, i + 2, i + 1);
  }
  part(M.art, P, N, U, I, true);
}

export function bead(cx, cz, radius, cy, ry, width = .018, steps = 48) {
  // Short, separate sections give the box-based shade bake a local footprint.
  // A single quarter-circle's box incorrectly shades the whole fan below it.
  const made = [], around = 8, perSection = 6;
  for (let start = 0; start < steps; start += perSection) {
    const P = [], N = [], U = [], I = [], count = Math.min(perSection, steps - start);
    for (let i = 0; i <= count; i++) {
      const a = Math.PI / 2 * (start + i) / steps, c = Math.cos(a), s = Math.sin(a);
      for (let j = 0; j <= around; j++) {
        const t = j / around * TAU, r = radius + Math.cos(t) * width / 2;
        P.push(cx + r * c, cy + ry * Math.sin(t), cz + r * s);
        N.push(...normal([Math.cos(t) * c, Math.sin(t) * width / (2 * ry), Math.cos(t) * s]));
        U.push(a * radius, j / around);
        if (i < count && j < around) {
          const k = i * (around + 1) + j; I.push(k, k + 1, k + around + 2, k, k + around + 2, k + around + 1);
        }
      }
    }
    made.push(part(M.ivory, P, N, U, I));
  }
  return made;
}

export function tile(material, x0, z0, x1, z1, y0, y1, gap = .007) {
  return roundedBox(material, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0 - gap, y1 - y0, z1 - z0 - gap, .0035, { seg: 1, res: 10, uv: .55 });
}
