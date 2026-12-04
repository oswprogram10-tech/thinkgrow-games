// Geometry helpers owned by the T14-08 / T14-09 warehouse bundle.
import { allParts, box, decal, transform } from '../../kit.mjs';

export function mesh(material, points, normal) {
  const p = points.filter((v, i) => !i || v.some((n, k) => Math.abs(n - points[i - 1][k]) > 1e-9));
  if (p.length > 3 && p[0].every((v, k) => Math.abs(v - p[p.length - 1][k]) < 1e-9)) p.pop();
  if (p.length < 3) return;
  const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (cross.reduce((v, n, k) => v + n * normal[k], 0) < 0) p.reverse();
  const len = Math.hypot(...normal), n = normal.map(v => v / len);
  const indices = [];
  for (let i = 1; i < p.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: p.flat(), normals: p.flatMap(() => n),
    uvs: p.flatMap(v => [v[0] + v[2], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) },
  };
  allParts().push(part);
  return part;
}

export function beam(material, a, b, thickness = 0.03, depth = thickness) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]), center = a.map((v, i) => (v + b[i]) / 2);
  const part = box(material, ...center, Math.hypot(dx, dy, dz), thickness, depth);
  transform(part, { rotZ: Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI, about: center });
  transform(part, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, about: center });
  return part;
}

const FACES = {
  '+z': { n: [0, 0, 1], r: [1, 0, 0] }, '-z': { n: [0, 0, -1], r: [-1, 0, 0] },
  '+x': { n: [1, 0, 0], r: [0, 0, -1] }, '-x': { n: [-1, 0, 0], r: [0, 0, 1] },
};

export function facade(origin, facing) {
  const { n, r } = FACES[facing];
  const at = (u, y, out) => [origin[0] + r[0] * u + n[0] * out, y, origin[2] + r[2] * u + n[2] * out];
  return {
    facing, at,
    box(m, u, y, out, w, h, d) {
      return box(m, ...at(u, y, out), n[0] ? d : w, h, n[0] ? w : d);
    },
    pane(m, u, y, out, w, h) { return decal(m, ...at(u, y, out), w, h, facing); },
  };
}

// An actual opening through a thin wall, so glass has real objects behind it.
export function wall(material, face, u0, u1, bottom, top, holes = [], thickness = 0.15) {
  const us = [...new Set([u0, u1, ...holes.flatMap(h => [h.u - h.w / 2, h.u + h.w / 2])])]
    .filter(v => v >= u0 && v <= u1).sort((a, b) => a - b);
  const ys = [...new Set([bottom, top, ...holes.flatMap(h => [h.y - h.h / 2, h.y + h.h / 2])])]
    .filter(v => v >= bottom && v <= top).sort((a, b) => a - b);
  for (let j = 0; j < ys.length - 1; j++) {
    const y = (ys[j] + ys[j + 1]) / 2, h = ys[j + 1] - ys[j], spans = [];
    for (let i = 0; i < us.length - 1; i++) {
      const u = (us[i] + us[i + 1]) / 2;
      if (holes.some(hole => Math.abs(u - hole.u) < hole.w / 2 && Math.abs(y - hole.y) < hole.h / 2)) continue;
      const last = spans[spans.length - 1];
      if (last && Math.abs(last[1] - us[i]) < 1e-8) last[1] = us[i + 1];
      else spans.push([us[i], us[i + 1]]);
    }
    for (const [a, b] of spans) face.box(material, (a + b) / 2, y, -thickness / 2, b - a, h, thickness);
  }
}

export function dimensions(row) {
  const expanded = row.short.includes('-b-'), cold = row.short.includes('-09-');
  const hw = row.w / 2, front = row.d / 2 - 0.95;
  const back = -row.d / 2 + (expanded ? 0.15 : 0.195);
  return {
    ...row, expanded, cold, hw, front, back, left: -hw + (expanded ? 0.15 : 0.075), right: hw - (expanded ? 0.15 : 0.075),
    roofBack: -row.d / 2 + (expanded ? 0 : 0.045), roofFront: row.d / 2 - 0.8,
    top: expanded ? 4.23 : 3.63, ridge: expanded ? 5.33 : 4.13,
    bayX: expanded ? (cold ? 3.2512 : 3.050496) : (cold ? 3.04 : 2.8608),
  };
}

export function warehouseRoof(M, s) {
  if (s.expanded) {
    // Sixteen elliptical facets, exactly the original barrel, including its two cream end walls.
    const depth = s.roofFront - s.roofBack;
    const joints = [0.25, 0.50, 0.75].map(t => s.roofBack + depth * t);
    const cuts = [s.roofBack, ...joints.flatMap(z => [z - 0.009, z + 0.009]), s.roofFront];
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
      const x0 = s.hw * Math.cos(a), x1 = s.hw * Math.cos(b);
      const y0 = s.top + 1.1 * Math.sin(a), y1 = s.top + 1.1 * Math.sin(b);
      const normal = [(x0 + x1) / (2 * s.hw * s.hw), ((y0 + y1) / 2 - s.top) / (1.1 * 1.1), 0];
      // Adjacent strips share only edges: sheet joints add no overlaid surface,
      // roof thickness or height above the original 5.33 m crown.
      for (let j = 0; j < cuts.length - 1; j++) {
        const z0 = cuts[j], z1 = cuts[j + 1];
        mesh(j % 2 ? M.seam : M.roof, [[x1, y1, z0], [x1, y1, z1], [x0, y0, z1], [x0, y0, z0]], normal);
      }
      for (const [z, nz] of [[s.roofBack, -1], [s.roofFront, 1]]) {
        mesh(M.gable, [[x0, s.top, z], [x1, s.top, z], [x1, y1, z], [x0, y0, z]], [0, 0, nz]);
      }
    }
    // Folded side edges have the source's 75 mm overhang, with no wider replacement roof.
    for (const side of [-1, 1]) box(M.roof, side * (s.hw - 0.025), s.top - 0.035, (s.roofFront + s.roofBack) / 2, 0.05, 0.07, s.roofFront - s.roofBack);
  } else {
    const ridgeZ = -0.3775, eave = s.top, rise = 0.5;
    for (const [edgeZ, nz] of [[s.roofBack, -1], [s.roofFront, 1]]) {
      const run = Math.abs(edgeZ - ridgeZ), normal = [0, 1, nz * rise / run];
      mesh(M.roof, [[-s.hw, eave, edgeZ], [s.hw, eave, edgeZ], [s.hw, eave + rise, ridgeZ], [-s.hw, eave + rise, ridgeZ]], normal);
      mesh(M.roof, [[-s.hw, eave - 0.10, edgeZ], [s.hw, eave - 0.10, edgeZ], [s.hw, eave, edgeZ], [-s.hw, eave, edgeZ]], [0, 0, nz]);
      for (const side of [-1, 1]) mesh(M.gable,
        [[side * s.hw, eave, edgeZ], [side * s.hw, eave + rise, ridgeZ], [side * s.hw, eave, ridgeZ]], [side, 0, 0]);
      for (let x = -s.hw + 0.55; x < s.hw - 0.2; x += 1.35)
        beam(M.seam, [x, eave + 0.010, edgeZ], [x, eave + rise + 0.010, ridgeZ], 0.014, 0.018);
    }
    for (const z of [s.roofBack, s.roofFront]) box(M.roof, 0, 3.58, z, s.w, 0.12, 0.09);
    // Source ridge flashing remains lower than the two 4.30 m roof vents.
    mesh(M.roof, [[-s.hw, 4.155, ridgeZ - 0.05], [s.hw, 4.155, ridgeZ - 0.05], [s.hw, 4.198301, ridgeZ], [-s.hw, 4.198301, ridgeZ]], [0, 1, -1]);
    mesh(M.roof, [[-s.hw, 4.198301, ridgeZ], [s.hw, 4.198301, ridgeZ], [s.hw, 4.155, ridgeZ + 0.05], [-s.hw, 4.155, ridgeZ + 0.05]], [0, 1, 1]);
  }
}

export function roofY(s, x, z) {
  if (!s.expanded) return 4.13 - Math.abs(z + 0.3775) * 0.5 / ((s.roofFront - s.roofBack) / 2);
  // Interpolate the same facets, rather than putting equipment through the curved roof.
  const theta = Math.acos(Math.max(-1, Math.min(1, x / s.hw))), t = theta / Math.PI * 16;
  const i = Math.min(15, Math.floor(t)), a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
  const x0 = s.hw * Math.cos(a), x1 = s.hw * Math.cos(b), f = (x - x0) / (x1 - x0);
  return s.top + 1.1 * (Math.sin(a) * (1 - f) + Math.sin(b) * f);
}

export function compactGeometry() {
  for (const p of allParts()) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < p.positions.length / 3; i++) {
      const pos = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...pos, ...n, ...uv].map(v => v.toFixed(8)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...pos); normals.push(...n); uvs.push(...uv); }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  }
}
