import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, TAG } from './_bundle-prp031-textures.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.018, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.7, ...opts });
export const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.6 });
export const cy = (m, x, y, z, r, l, axis = 'y', seg = 12, bevel = 0) => cylinder(m, x, y, z, r, l, { axis, seg, bevel, res: 3, uv: 0.6 });
const degrees = r => r * 180 / Math.PI;

export function beam(m, a, b, w = 0.045, d = w) {
  const v = b.map((n, k) => n - a[k]), l = Math.hypot(...v);
  return transform(rb(m, 0, 0, 0, w, l, d, Math.min(w, d) * 0.22), {
    rotX: degrees(Math.asin(v[2] / l)), rotZ: -degrees(Math.atan2(v[0], v[1])),
    move: a.map((n, k) => (n + b[k]) / 2),
  });
}

export function rod(m, a, b, r = 0.025, seg = 10) {
  const v = b.map((n, k) => n - a[k]), l = Math.hypot(...v);
  return transform(cy(m, 0, 0, 0, r, l, 'y', seg), {
    rotX: degrees(Math.asin(v[2] / l)), rotZ: -degrees(Math.atan2(v[0], v[1])),
    move: a.map((n, k) => (n + b[k]) / 2),
  });
}

const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

export function hose(m, path, r = 0.018, sides = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  let distance = 0;
  for (let i = 0; i < path.length; i++) {
    const before = path[Math.max(0, i - 1)], after = path[Math.min(path.length - 1, i + 1)];
    const t = unit(after.map((v, k) => v - before[k]));
    const a = unit(cross(t, Math.abs(t[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0])), b = cross(t, a);
    if (i) distance += Math.hypot(...path[i].map((v, k) => v - path[i - 1][k]));
    for (let s = 0; s <= sides; s++) {
      const ang = s * Math.PI * 2 / sides, n = a.map((v, k) => v * Math.cos(ang) + b[k] * Math.sin(ang));
      positions.push(...path[i].map((v, k) => v + n[k] * r)); normals.push(...n); uvs.push(s / sides, distance / 0.5);
      if (i && s < sides) {
        const q = i * (sides + 1) + s, p = q - sides - 1;
        indices.push(p, q + 1, q, p, p + 1, q + 1);
      }
    }
  }
  const min = [0,1,2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0,1,2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material: m, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p); return p;
}

export function ring(m, x, y, z, radius, tube = 0.018, axis = 'y', segments = 20, start = 0, end = Math.PI * 2) {
  const p = Array.from({length: segments + 1}, (_, i) => {
    const a = start + (end - start) * i / segments, c = Math.cos(a) * radius, s = Math.sin(a) * radius;
    return axis === 'y' ? [x + c, y, z + s] : axis === 'z' ? [x + c, y + s, z] : [x, y + c, z + s];
  });
  return hose(m, p, tube, 6);
}

export function tag(index, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face), u = (index % 4) / 4, v = Math.floor(index / 4) / 8;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u + (1 + p.uvs[i] * 126) / 512;
    p.uvs[i + 1] = v + (1 + p.uvs[i + 1] * 62) / 512;
  }
  return p;
}

export function bolt(x, y, z, axis = 'y', r = 0.021) {
  cy(M.steel, x, y, z, r, 0.014, axis, 6);
  if (axis === 'y') small(M.navy, x, y + 0.0075, z, r * 1.1, 0.001, 0.004);
  else if (axis === 'z') small(M.navy, x, y, z + 0.0075, r * 1.1, 0.004, 0.001);
}

export function foot(x, z, w = 0.22, d = 0.22, y = 0.08) {
  rb(M.steel, x, y + 0.018, z, w, 0.036, d, 0.012);
  for (const s of [-1, 1]) bolt(x + s * w * 0.32, y + 0.042, z, 'y', 0.017);
}

export function pull(x, y, z, width = 0.13) {
  for (const s of [-1, 1]) small(M.steel, x + s * width / 2, y, z + 0.025, 0.022, 0.035, 0.05);
  rb(M.steel, x, y, z + 0.05, width + 0.025, 0.025, 0.025, 0.01);
}

export function gauge(x, y, z, r = 0.09) {
  cy(M.steel, x, y, z, r, 0.043, 'z', 16);
  const positions=[x,y,z+0.023],normals=[0,0,1],uvs=[0.125,0.5625],indices=[];
  const radius=r*0.90,segments=20;
  for(let i=0;i<=segments;i++) {
    const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a);
    positions.push(x+c*radius,y+s*radius,z+0.023);normals.push(0,0,1);
    uvs.push((64+c*28)/512,(288-s*28)/512);
    if(i<segments) indices.push(0,i+1,i+2);
  }
  allParts().push({material:M.print,positions,normals,uvs,indices,decal:true,
    box:{min:[x-radius,y-radius,z+0.022],max:[x+radius,y+radius,z+0.024]}});
}

export function panel(x, y, z, w = 0.36, h = 0.44, label = TAG.control) {
  rb(M.teal, x, y, z, w, h, 0.12, 0.025);
  rb(M.cream, x, y, z + 0.066, w - 0.035, h - 0.04, 0.024, 0.014);
  tag(label, x, y + h * 0.12, z + 0.081, w * 0.83, h * 0.40);
  cy(M.clay, x + w * 0.21, y - h * 0.25, z + 0.097, 0.036, 0.03, 'z', 10);
  cy(M.mint, x - w * 0.20, y - h * 0.25, z + 0.094, 0.021, 0.024, 'z', 8);
}

export function foundation(row, label, deck = false) {
  const depth = deck ? 3 : row.d;
  rb(M.concrete, 0, 0.04, 0, row.w, 0.08, depth, 0.027, { res: 1.1, uv: 1.7 });
  for (const x of [-2.15, 2.15]) {
    small(M.cream, x, 0.081, 1.19, 0.30, 0.002, 0.018);
    small(M.cream, x - Math.sign(x) * 0.14, 0.081, 1.06, 0.018, 0.002, 0.27);
  }
  small(M.navy, -2.18, 0.081, -1.06, 0.32, 0.002, 0.19);
  for (let k = 0; k < 5; k++) small(M.steel, -2.30 + k * 0.06, 0.084, -1.06, 0.022, 0.004, 0.17);
  rb(M.teal, -1.45, 0.091, 1.04, 1.08, 0.02, 0.32, 0.014);
  tag(label, -1.45, 0.102, 1.04, 1.04, 0.29, 'up');
}

export function manifold() {
  rb(M.teal, -1.2, 0.64, -0.45, 0.12, 1.12, 0.12, 0.025);
  foot(-1.2, -0.45);
  for (let n = 0; n < 3; n++) {
    const y = 0.45 + n * 0.30;
    hose(M.cream, [[-2, y, -0.75], [-0.82, y, -0.75], [-0.75, y, -0.72], [-0.70, y, -0.65], [-0.70, y, 0.15]], 0.045, 8);
    cy(M.steel, -1.77, y, -0.75, 0.067, 0.07, 'x', 10);
    cy(M.teal, -0.70, y, 0.07, 0.061, 0.065, 'z', 10);
    cy(M.teal, -1.43, y + 0.065, -0.75, 0.025, 0.11, 'y', 8);
    ring(M.clay, -1.43, y + 0.13, -0.75, 0.078, 0.013, 'y', 10);
    rod(M.clay, [-1.50,y+0.13,-0.75], [-1.36,y+0.13,-0.75], 0.011, 6);
    tag(TAG.one + n, -1.87, y + 0.003, -0.702, 0.14, 0.07);
  }
  tag(TAG.flow, -1.02, 0.81, -0.375, 0.21, 0.10);
}
