import { allParts, roundedBox, decal } from '../../kit.mjs';

export const soft = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.45 });

// A rounded laminate slab with separately shaded bevel rings. Elliptical tops keep
// their original elliptical footprint rather than becoming a rounded rectangle.
export function slab(material, cx, cy, cz, w, h, d, { oval = false, radius = 0.025, bevel = 0.004 } = {}) {
  const contour = (inset) => {
    const points = [];
    if (oval) {
      for (let i = 0; i < 48; i++) {
        const a = -i * Math.PI * 2 / 48;
        points.push([(w / 2 - inset) * Math.cos(a), (d / 2 - inset) * Math.sin(a)]);
      }
    } else {
      const r = Math.max(0.001, radius - inset), hx = w / 2 - radius, hz = d / 2 - radius;
      for (let corner = 0; corner < 4; corner++) {
        const a0 = -corner * Math.PI / 2;
        const x = corner === 0 || corner === 3 ? hx : -hx;
        const z = corner < 2 ? -hz : hz;
        for (let i = 0; i <= 5; i++) {
          const a = a0 - i * Math.PI / 10;
          points.push([x + r * Math.cos(a), z + r * Math.sin(a)]);
        }
      }
    }
    return points;
  };
  const b = Math.min(bevel, h * 0.24), rings = [
    [-h / 2, b, -1, 0], [-h / 2 + b * 0.3, b * 0.3, -0.7071, 0.7071],
    [-h / 2 + b, 0, 0, 1], [h / 2 - b, 0, 0, 1],
    [h / 2 - b * 0.3, b * 0.3, 0.7071, 0.7071], [h / 2, b, 1, 0],
  ];
  const positions = [], normals = [], uvs = [], indices = [], outside = contour(0), n = outside.length;
  for (const [y, inset, ny, lateral] of rings) {
    const points = contour(inset);
    for (let i = 0; i <= n; i++) {
      const [x, z] = points[i % n], prev = outside[(i + n - 1) % n], next = outside[(i + 1) % n];
      let nx = -(next[1] - prev[1]), nz = next[0] - prev[0];
      const len = Math.hypot(nx, nz); nx /= len; nz /= len;
      positions.push(cx + x, cy + y, cz + z); normals.push(nx * lateral, ny, nz * lateral); uvs.push((cx + x) / 0.6, (cz + z) / 0.6);
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const k = j * (n + 1) + i;
    indices.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
  }
  for (const top of [false, true]) {
    const y = cy + (top ? h / 2 : -h / 2), points = contour(b), center = positions.length / 3;
    positions.push(cx, y, cz); normals.push(0, top ? 1 : -1, 0); uvs.push(cx / 0.6, cz / 0.6);
    points.forEach(([x, z]) => { positions.push(cx + x, y, cz + z); normals.push(0, top ? 1 : -1, 0); uvs.push((cx + x) / 0.6, (cz + z) / 0.6); });
    for (let i = 0; i < n; i++) {
      const a = center + i + 1, c = center + (i + 1) % n + 1;
      indices.push(...(top ? [center, a, c] : [center, c, a]));
    }
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [cx - w / 2, cy - h / 2, cz - d / 2], max: [cx + w / 2, cy + h / 2, cz + d / 2] } };
  allParts().push(part);
  return part;
}

export function stamp(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), tx = tile % 4, ty = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (tx + 0.035 + p.uvs[i] * 0.93) / 4; p.uvs[i + 1] = (ty + 0.035 + p.uvs[i + 1] * 0.93) / 4; }
  return p;
}

// Decal clearance is included in the final bounds, with no invisible sizing box.
export function fitExactly(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), len = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) { const v = (p.positions[i + k] - center[k]) * scale[k]; p.positions[i + k] = v; p.normals[i + k] = normal[k] / len; lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
    }
    p.box = { min: lo, max: hi };
  }
}
