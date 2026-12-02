import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

export function roundedPart(g, material, radius = 0.006, seg = 1) {
  return roundedBox(material, ...g.center, g.size[0], g.size[1], g.size[2], radius, { seg, res: 2, uv: 0.35 });
}

export function smallBox(material, x, y, z, w, h, d, radius = 0.003) {
  return roundedBox(material, x, y, z, w, h, d, radius, { seg: 1, res: 2, uv: 0.25 });
}

export function atlasDecal(material, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const col = cell % 4, row = Math.floor(cell / 4);
  p.uvs = p.uvs.map((v, i) => (v * 126 + 1 + (i % 2 ? row : col) * 128) / 512);
  return p;
}

export function outline(material, x, y, z, w, h, line = 0.0025, facing = '+z') {
  for (const side of [-1, 1]) {
    decal(material, x + side * (w - line) / 2, y, z, line, h, facing);
    decal(material, x, y + side * (h - line) / 2, z, w, line, facing);
  }
}

export function screw(material, x, y, z, radius = 0.007, axis = 'z') {
  return cylinder(material, x, y, z, radius, 0.003, { axis, seg: 8, res: 2 });
}

export function hinge(material, x, y, z, length = 0.035) {
  return cylinder(material, x, y, z, 0.006, length, { axis: 'y', seg: 6, res: 2 });
}

export function beam(material, a, b, width, depth) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const p = smallBox(material, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], Math.hypot(dx, dy), width, depth, width / 2.5);
  return transform(p, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]] });
}

export function fitParts(parts, target) {
  const lo = [0, 1, 2].map(k => Math.min(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const hi = [0, 1, 2].map(k => Math.max(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = lo.map((v, k) => target.size[k] / (hi[k] - v));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = target.min[k] + (p.positions[i + k] - lo[k]) * scale[k];
        p.normals[i + k] = normal[k] / length;
      }
    }
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
  }
  return parts;
}

export function sourceCylinder(g, material, options = {}) {
  const axis = options.axis || 'y', radialAxis = axis === 'x' ? 1 : 0;
  const lengthAxis = { x: 0, y: 1, z: 2 }[axis];
  const p = cylinder(material, ...g.center, g.size[radialAxis] / 2, g.size[lengthAxis], { seg: 12, res: 2, ...options });
  fitParts([p], g);
  return p;
}

// A softly edged half-barrel, keeping the source roof's exact arch and depth.
export function archRoof(g, material) {
  const [cx, , cz] = g.center, radius = g.size[0] / 2, eave = g.min[1];
  const profile = [[-radius, 0], [radius, 0]];
  const steps = 20;
  for (let i = 1; i < steps; i++) {
    const a = i * Math.PI / steps;
    profile.push([Math.cos(a) * radius, Math.sin(a) * g.size[1]]);
  }
  const n = profile.length, bevel = 0.005, z0 = cz - g.size[2] / 2, z1 = cz + g.size[2] / 2;
  const normals = profile.map((p, i) => {
    const before = profile[(i + n - 1) % n], after = profile[(i + 1) % n];
    const edge = q => { const dx = q[0], dy = q[1], len = Math.hypot(dx, dy); return [dy / len, -dx / len]; };
    const a = edge([p[0] - before[0], p[1] - before[1]]), b = edge([after[0] - p[0], after[1] - p[1]]);
    const len = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / len, (a[1] + b[1]) / len];
  });
  const P = [], N = [], U = [], I = [];
  const rings = [[z0, bevel, -1, 0], [z0 + bevel * 0.3, bevel * 0.3, -0.7071, 0.7071], [z0 + bevel, 0, 0, 1],
    [z1 - bevel, 0, 0, 1], [z1 - bevel * 0.3, bevel * 0.3, 0.7071, 0.7071], [z1, bevel, 1, 0]];
  for (const [z, inset, nz, side] of rings) for (let i = 0; i < n; i++) {
    const [nx, ny] = normals[i], [x, y] = profile[i];
    P.push(cx + x - nx * inset, eave + y - ny * inset, z);
    N.push(nx * side, ny * side, nz);
    U.push((x + radius) / 0.35, (y + z) / 0.35);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n, c = b + n, d = a + n;
    I.push(a, b, c, a, c, d);
  }
  for (const end of [-1, 1]) {
    const start = P.length / 3, z = end < 0 ? z0 : z1;
    P.push(cx, eave + g.size[1] * 0.35, z); N.push(0, 0, end); U.push(0.5, 0.5);
    for (let i = 0; i < n; i++) {
      const [x, y] = profile[i], [nx, ny] = normals[i];
      P.push(cx + x - nx * bevel, eave + y - ny * bevel, z); N.push(0, 0, end); U.push(x / 0.35, y / 0.35);
    }
    for (let i = 0; i < n; i++) {
      const a = start + 1 + i, b = start + 1 + (i + 1) % n;
      I.push(...(end > 0 ? [start, a, b] : [start, b, a]));
    }
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: [...g.min], max: [...g.max] } };
  allParts().push(p);
  return p;
}
