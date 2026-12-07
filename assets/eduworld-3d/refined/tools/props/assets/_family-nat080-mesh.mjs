import { allParts } from '../../kit.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export function frame(n) {
  n = norm(n);
  const u = norm(cross(Math.abs(n[1]) < .9 ? [0, 1, 0] : [0, 0, 1], n));
  return [u, cross(n, u), n];
}
export function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices };
  p.box = bounds(positions);
  allParts().push(p);
  return p;
}
export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i+k]); max[k] = Math.max(max[k], P[i+k]);
  }
  return { min, max };
}
export function ellipsoid(mat, c, r, { seg = 10, lat = 6, lobes = 0, phase = 0, foliage = false } = {}) {
  const P = [], N = [], U = [], I = [];
  const point = (x, y, z, u, v, swell = 1) => {
    P.push(c[0]+x*r[0]*swell, c[1]+y*r[1], c[2]+z*r[2]*swell);
    N.push(...norm([x/r[0], y/r[1], z/r[2]])); U.push(foliage ? .5+u*.5 : u, v);
  };
  point(0, 1, 0, .5, 0);
  for (let j = 1; j < lat; j++) for (let i = 0; i < seg; i++) {
    const a = i/seg*Math.PI*2, b = j/lat*Math.PI;
    const swell = 1 + lobes*Math.cos(3*a+phase)*Math.sin(b)**2 + lobes*.45*Math.sin(5*a-phase);
    point(Math.cos(a)*Math.sin(b), Math.cos(b), Math.sin(a)*Math.sin(b), i/seg, j/lat, swell);
  }
  const bottom = P.length/3;
  point(0, -1, 0, .5, 1);
  for (let i = 0; i < seg; i++) {
    const a = 1+i, b = 1+(i+1)%seg;
    I.push(0, b, a);
    for (let j = 0; j < lat-2; j++) {
      const k = 1+j*seg+i, l = 1+j*seg+(i+1)%seg;
      I.push(k, l, l+seg, k, l+seg, k+seg);
    }
    I.push(bottom, a+(lat-2)*seg, b+(lat-2)*seg);
  }
  return part(mat, P, N, U, I);
}
export function branch(mat, a, b, r0, r1, seg = 7) {
  const [u, v, n] = frame(sub(b, a)), P = [], N = [], U = [], I = [];
  const len = Math.hypot(...sub(b, a));
  for (let j = 0; j < 3; j++) for (let i = 0; i < seg; i++) {
    const t = j/2, angle = i/seg*Math.PI*2, rad = r0*(1-t)+r1*t;
    const out = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    P.push(...add(add(a, mul(n, len*t)), mul(out, rad)));
    N.push(...norm(add(out, mul(n, (r0-r1)/len)))); U.push(i/seg, len*t/.7);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const a = j*seg+i, b = j*seg+(i+1)%seg;
    I.push(a, b, b+seg, a, b+seg, a+seg);
  }
  const bot = P.length/3, top = bot+1;
  P.push(...a, ...b); N.push(...mul(n, -1), ...n); U.push(.5, 0, .5, 1);
  for (let i = 0; i < seg; i++) {
    I.push(bot, (i+1)%seg, i, top, 2*seg+i, 2*seg+(i+1)%seg);
  }
  return part(mat, P, N, U, I);
}
// A closed folded blade, with separate soft normals on its upper and lower faces.
// The left half of the shared foliage atlas contains a single leaf's veins.
export function leaf(mat, c, length, width, normal, spin = 0, round = false) {
  const [u0, v0, n] = frame(normal), u = add(mul(u0, Math.cos(spin)), mul(v0, Math.sin(spin)));
  const v = cross(n, u), P = [], N = [], U = [], I = [], thick = length*.045;
  P.push(...add(c, mul(n, thick)), ...add(c, mul(n, -thick*.45)));
  N.push(...n, ...mul(n, -1)); U.push(.25, .5, .25, .5);
  for (const side of [1, -1]) for (let i = 0; i < 8; i++) {
    const a = i/8*Math.PI*2, x = Math.sin(a)*width*.5*(round ? 1 : .88+.12*Math.sin(a)**2), z = Math.cos(a)*length*.5;
    const out = norm(add(mul(u, x/width), mul(v, z/length)));
    P.push(...add(c, add(mul(u, x), mul(v, z))));
    N.push(...norm(add(mul(n, side*.9), mul(out, .22))));
    U.push((x/width+.5)*.5, z/length+.5);
  }
  for (let i = 0; i < 8; i++) {
    const a = 2+i, b = 2+(i+1)%8;
    I.push(0, b, a, 1, a+8, b+8);
  }
  return part(mat, P, N, U, I);
}
// A tiny solid rice-shaped petal hangs from each fringe panicle, six points only.
export function fringePetal(mat, c, length, width, normal) {
  const n = norm(normal), v = norm(add([0, -1, 0], mul(n, n[1]))), u = cross(v, n);
  const P = [...add(c, mul(n, width*.15)), ...add(c, mul(n, -width*.08))];
  const N = [...n, ...mul(n, -1)], U = [.5, .5, .5, .5], I = [];
  for (let i = 0; i < 4; i++) {
    const a = i*Math.PI/2;
    P.push(...add(c, add(mul(u, Math.sin(a)*width*.5), mul(v, Math.cos(a)*length*.5))));
    N.push(...n); U.push(.5+Math.sin(a)*.48, .5+Math.cos(a)*.48);
  }
  for (let i = 0; i < 4; i++) { const a = 2+i, b = 2+(i+1)%4; I.push(0, b, a, 1, a, b); }
  return part(mat, P, N, U, I);
}
// A single closed scalloped cup gives real petals without alpha planes.
export function flower(mat, centerMat, c, radius, normal, petals = 5, spin = 0, notch = .22) {
  const [u, v, n] = frame(normal), P = [], N = [], U = [], I = [], seg = petals*4;
  P.push(...add(c, mul(n, radius*.12)), ...add(c, mul(n, -radius*.1)));
  N.push(...n, ...mul(n, -1)); U.push(.5, .5, .5, .5);
  for (let i = 0; i < seg; i++) {
    const a = i/seg*Math.PI*2+spin, r = radius*(1-notch+notch*Math.cos(petals*(a-spin)));
    const out = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
    P.push(...add(c, add(mul(out, r), mul(n, radius*(.19+.05*Math.cos(petals*(a-spin)))))));
    N.push(...norm(add(mul(out, .22), n))); U.push(.5+.49*Math.cos(a)*r/radius, .5+.49*Math.sin(a)*r/radius);
  }
  for (let i = 0; i < seg; i++) { const a = 2+i, b = 2+(i+1)%seg; I.push(0, a, b, 1, b, a); }
  part(mat, P, N, U, I);
  if (centerMat !== null) {
    const pollen = radius*(petals === 5 ? .28 : .23);
    ellipsoid(centerMat, add(c, mul(n, radius*.21)), [pollen, pollen, pollen], { seg: 6, lat: 3 });
  }
}
export function bell(mat, centerMat, c, radius, normal, spin = 0) {
  const [u, v, n] = frame(normal), P = [], N = [], U = [], I = [], seg = 10;
  for (let j = 0; j < 3; j++) for (let i = 0; i < seg; i++) {
    const a = i/seg*Math.PI*2+spin, rad = radius*[.26, .57, 1][j];
    const depth = radius*[0, .85, 1.2][j] + (j === 2 ? radius*.16*Math.cos(5*(a-spin)) : 0);
    const out = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
    P.push(...add(c, add(mul(out, rad), mul(n, depth))));
    N.push(...norm(add(out, mul(n, j === 2 ? .6 : -.25)))); U.push(i/seg, j/2);
  }
  const inner = P.length/3; P.push(...add(c, mul(n, radius*.65))); N.push(...n); U.push(.5, .5);
  const top = P.length/3; P.push(...c); N.push(...mul(n, -1)); U.push(.5, 0);
  for (let i = 0; i < seg; i++) {
    const next = (i+1)%seg;
    for (let j = 0; j < 2; j++) { const a = j*seg+i, b = j*seg+next; I.push(a, b, b+seg, a, b+seg, a+seg); }
    I.push(inner, 2*seg+i, 2*seg+next);
    I.push(top, next, i);
  }
  part(mat, P, N, U, I);
  ellipsoid(centerMat, add(c, mul(n, radius*1.02)), [radius*.12, radius*.19, radius*.12], { seg: 5, lat: 2 });
}
// Fit actual geometry, not invisible extents, to the exact catalog box.
export function fit(row) {
  const ps = allParts(), boxes = ps.map(p => bounds(p.positions));
  const lo = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v/(hi[k]-lo[k]));
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i+k] = (p.positions[i+k]-(k === 1 ? lo[k] : (lo[k]+hi[k])/2))*scale[k];
      const n = norm(p.normals.slice(i, i+3).map((v, k) => v/scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}
