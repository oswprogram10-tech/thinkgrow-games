// Source-colour-faithful detailing for the six V96 rail-car variants.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const COLOR = {
  blue: [0.451, 0.597, 0.644],
  pink: [0.687, 0.503, 0.578],
  olive: [0.546, 0.617, 0.397],
  under: [0.125, 0.165, 0.195],
  dark: [0.117, 0.184, 0.227],
  steel: [0.332, 0.407, 0.440],
  ivory: [0.855, 0.807, 0.687],
  glass: [0.558, 0.776, 0.823],
  glassHighlight: [0.515, 0.716, 0.768],
};

function cheapBox(material, cx, cy, cz, w, h, d) {
  // Eight shared corners are enough for the many small rails, fasteners and equipment labels.
  // The corner normals retain a soft read while keeping the bundle comfortably below its point budget.
  const P = [], N = [], U = [], I = [];
  for (const y of [-1, 1]) for (const z of [-1, 1]) for (const x of [-1, 1]) {
    P.push(cx + x * w / 2, cy + y * h / 2, cz + z * d / 2);
    N.push(...norm([x, y, z])); U.push(x * 0.5 + 0.5, z * 0.5 + 0.5);
  }
  const faces = [[0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3], [0, 1, 3, 2], [4, 6, 7, 5]];
  for (const q of faces) I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part); allParts().push(part); return part;
}
const softBox = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 8, uv: 0.5 });
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

function beam(material, a, b, width, depth = width) {
  const axis = norm(b.map((v, i) => v - a[i]));
  const right = norm(cross(Math.abs(axis[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], axis));
  const up = cross(axis, right), mid = a.map((v, i) => (v + b[i]) * 0.5);
  const p = cheapBox(material, 0, 0, 0, width, depth, Math.hypot(...b.map((v, i) => v - a[i])));
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = mid[k] + right[k] * q[0] + up[k] * q[1] + axis[k] * q[2];
      p.normals[i + k] = right[k] * n[0] + up[k] * n[1] + axis[k] * n[2];
    }
  }
  updateBounds(p);
  return p;
}

function updateBounds(part) {
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
}

function surface(material, points) {
  const P = points.flat(), e1 = points[1].map((v, k) => v - points[0][k]), e2 = points[2].map((v, k) => v - points[0][k]);
  const n = norm(cross(e1, e2));
  const part = { material, positions: P, normals: [...n, ...n, ...n, ...n], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] };
  updateBounds(part); allParts().push(part); return part;
}

function fitCatalog(row) {
  const solids = allParts().filter((part) => !part.decal);
  const min = [0, 1, 2].map((k) => Math.min(...solids.map((part) => part.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...solids.map((part) => part.box.max[k])));
  const target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    updateBounds(part);
  }
}

function profileBody(material, halfWidth, outline) {
  const P = [], N = [], U = [], I = [];
  const centre = [outline.reduce((s, p) => s + p[0], 0) / outline.length, outline.reduce((s, p) => s + p[1], 0) / outline.length];
  const vertex = (x, z, y, n, u, v) => { P.push(x, y, z); N.push(...n); U.push(u, v); return P.length / 3 - 1; };
  for (const side of [-1, 1]) {
    const base = P.length / 3, nx = [side, 0, 0];
    vertex(side * halfWidth, centre[0], centre[1], nx, centre[0], centre[1]);
    outline.forEach(([z, y]) => vertex(side * halfWidth, z, y, nx, z, y));
    for (let i = 0; i < outline.length; i++) {
      let tri = [base, base + 1 + i, base + 1 + ((i + 1) % outline.length)];
      const a = tri.slice(1).map((idx) => P.slice(idx * 3, idx * 3 + 3));
      const b = P.slice(tri[0] * 3, tri[0] * 3 + 3);
      const cr = cross(a[0].map((v, k) => v - b[k]), a[1].map((v, k) => v - b[k]));
      if (dot(cr, nx) < 0) [tri[1], tri[2]] = [tri[2], tri[1]];
      I.push(...tri);
    }
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let points = [[-halfWidth, a[0], a[1]], [halfWidth, a[0], a[1]], [halfWidth, b[0], b[1]], [-halfWidth, b[0], b[1]]];
    const e1 = points[1].map((v, k) => v - points[0][k]), e2 = points[2].map((v, k) => v - points[0][k]);
    let n = norm(cross(e1, e2)), outward = [0, mid[1] - centre[1], mid[0] - centre[0]];
    if (dot(n, outward) < 0) { points = points.reverse(); n = n.map((v) => -v); }
    const base = P.length / 3;
    points.forEach(([x, z, y]) => vertex(x, z, y, n, z, y));
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part);
  allParts().push(part);
  return part;
}

function roundedNose(material, halfWidth, halfZ) {
  const controls = [
    [0.00, 0.690, 0.105, 0.230], [0.08, 0.700, 0.150, 0.315],
    [0.18, 0.755, 0.235, 0.420], [0.30, 0.865, 0.345, 0.520],
    [0.44, 1.010, 0.485, 0.590], [0.58, 1.155, 0.605, 0.635],
    [0.70, 1.225, 0.575, 0.646], [0.82, 1.145, 0.655, halfWidth * 0.995],
  ];
  const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  const sections = [];
  for (let i = 0; i < controls.length - 1; i++) {
    const prev = controls[Math.max(0, i - 1)], a = controls[i], b = controls[i + 1], next = controls[Math.min(controls.length - 1, i + 2)];
    for (let step = 0; step < 3; step++) {
      const t = step / 3;
      sections.push(a.map((_, k) => catmull(prev[k], a[k], b[k], next[k], t)));
    }
  }
  sections.push(controls.at(-1));

  const ringCount = 24, exponent = 4, rings = sections.map(([offset, cy, ry, rx]) => Array.from({ length: ringCount }, (_, i) => {
    const angle = (Math.PI * 2 * i) / ringCount, c = Math.cos(angle), s = Math.sin(angle);
    return [rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / exponent), cy + ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / exponent), -halfZ + offset];
  }));
  const P = [], N = [], U = [], I = [];
  for (const ring of rings) for (const [x, y, z] of ring) { P.push(x, y, z); U.push(x / (halfWidth * 2) + 0.5, (z + halfZ) / (halfZ * 2)); }
  const at = (r, i) => (r * ringCount + (i + ringCount) % ringCount) * 3;
  for (let r = 0; r < rings.length; r++) for (let i = 0; i < ringCount; i++) {
    const curr = at(r, i), before = at(r, i - 1), after = at(r, i + 1);
    const prevStation = at(Math.max(0, r - 1), i), nextStation = at(Math.min(rings.length - 1, r + 1), i);
    const tangent = [0, 1, 2].map((k) => P[after + k] - P[before + k]);
    const longitudinal = [0, 1, 2].map((k) => P[nextStation + k] - P[prevStation + k]);
    N.push(...norm(cross(tangent, longitudinal)));
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < ringCount; i++) {
    const a = r * ringCount + i, b = r * ringCount + (i + 1) % ringCount;
    const c = (r + 1) * ringCount + (i + 1) % ringCount, d = (r + 1) * ringCount + i;
    I.push(a, b, c, a, c, d);
  }
  const center = P.length / 3;
  P.push(0, sections[0][1], -halfZ); N.push(0, 0, -1); U.push(0.5, 0.5);
  for (let i = 0; i < ringCount; i++) I.push(center, (i + 1) % ringCount, i);
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part); allParts().push(part);
  return sections;
}

function curvedWindshield(material, sections, halfZ, steel, highlight) {
  const exponent = 4;
  const topAt = (section, x) => {
    const [offset, cy, ry, rx] = section, u = Math.min(1, Math.abs(x) / rx);
    return cy + ry * Math.pow(Math.max(0, 1 - Math.pow(u, exponent)), 1 / exponent);
  };
  const point = (heightT, across) => {
    const y = 1.035 + heightT * 0.50, width = 0.29 + heightT * 0.18, x = -across * width;
    let before = null, offset = sections.at(-1)[0];
    for (const section of sections) {
      if (Math.abs(x) > section[3]) continue;
      const top = topAt(section, x);
      if (top >= y) {
        if (!before || top - before.top < 1e-5) offset = section[0];
        else offset = before.section[0] + (section[0] - before.section[0]) * Math.max(0, Math.min(1, (y - before.top) / (top - before.top)));
        break;
      }
      before = { section, top };
    }
    return [x, y + 0.006, -halfZ + offset - 0.008 * (1 - across * across)];
  };
  const rows = 7, cols = 9, grid = [];
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    grid.push(Array.from({ length: cols }, (_, c) => point(t, -1 + (2 * c) / (cols - 1))));
  }
  const P = grid.flat(2), N = [], U = [], I = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const at = (rr, cc) => grid[Math.max(0, Math.min(rows - 1, rr))][Math.max(0, Math.min(cols - 1, cc))];
    const horizontal = at(r, c + 1).map((v, k) => v - at(r, c - 1)[k]);
    const vertical = at(r + 1, c).map((v, k) => v - at(r - 1, c)[k]);
    N.push(...norm(cross(horizontal, vertical))); U.push(c / (cols - 1), r / (rows - 1));
  }
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, d = (r + 1) * cols + c, e = d + 1;
    I.push(a, b, e, a, e, d);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part); allParts().push(part);
  for (let c = 0; c < cols - 1; c++) {
    beam(steel, grid[0][c], grid[0][c + 1], 0.024, 0.018);
    beam(steel, grid[rows - 1][c], grid[rows - 1][c + 1], 0.024, 0.018);
  }
  for (let r = 0; r < rows - 1; r++) {
    beam(steel, grid[r][0], grid[r + 1][0], 0.022, 0.018);
    beam(steel, grid[r][cols - 1], grid[r + 1][cols - 1], 0.022, 0.018);
  }
  beam(highlight, point(0.71, -0.57), point(0.71, 0.57), 0.012, 0.008);
}

async function decalAtlas() {
  const cells = [
    ['고속열차', '서울행', '#647f88'],
    ['KTX', '안전 운행', '#c8798a'],
    ['도시철도', '새봄선', '#728d63'],
    ['출입문', '안전 확인', '#657983'],
  ];
  const panels = cells.map(([top, bottom, accent], i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x},${y})"><rect x="5" y="5" width="118" height="118" rx="13" fill="#f4ead2" stroke="${accent}" stroke-width="6"/><path d="M17 32H111" stroke="${accent}" stroke-width="5"/><text x="64" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" fill="#35434a">${top}</text><text x="64" y="102" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#35434a">${bottom}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eee2c8"/>${panels}</svg>`, 256, 256);
}

function stamp(material, cell, x, y, z, w, h, facing) {
  const p = decal(material, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + 0.035 + p.uvs[i] * 0.93) / 2;
    p.uvs[i + 1] = (row + 0.035 + p.uvs[i + 1] * 0.93) / 2;
  }
  return p;
}

function sidePlate(material, side, x, y, z, depthX, height, length, round = 0.006) {
  return cheapBox(material, side * x, y, z, depthX, height, length);
}

function sideGlass(materials, side, x, y, z, height, length) {
  sidePlate(materials.DARK, side, x, y, z, 0.026, height + 0.045, length + 0.05, 0.012);
  sidePlate(materials.GLASS, side, x + 0.019, y, z, 0.012, height, length, 0.012);
  cheapBox(materials.HIGHLIGHT, side * (x + 0.027), y + height * 0.31, z - length * 0.23, 0.004, 0.012, length * 0.35);
}

function sideWindows(row, m, highSpeed, variant, halfZ, bodyHalfX) {
  const doors = highSpeed
    ? (variant === 0 ? [0.72] : variant === 1 ? [-0.86, 0.95] : [-0.93, 0.94])
    : (variant === 0 ? [-0.87, 0.89] : variant === 1 ? [-1.0, 1.0] : [-0.94, 0.94]);
  const slotCount = highSpeed ? (variant === 0 ? 7 : 8) : 8;
  const slots = highSpeed
    ? Array.from({ length: slotCount }, (_, i) => -halfZ + 1.10 + i * ((row.d - 1.62) / (slotCount - 1)))
    : Array.from({ length: 8 }, (_, i) => -halfZ + 0.48 + i * ((row.d - 0.96) / 7));
  const windowY = highSpeed ? 1.39 : 1.30, windowH = highSpeed ? 0.30 : 0.36, windowL = highSpeed ? 0.31 : 0.34;
  for (const side of [-1, 1]) {
    const x = bodyHalfX + 0.016;
    for (const z of slots) {
      if (doors.some((d) => Math.abs(d - z) < 0.39)) continue;
      sideGlass(m, side, x, windowY, z, windowH, windowL);
      cheapBox(m.STEEL, side * (x + 0.024), windowY - windowH / 2 - 0.026, z, 0.012, 0.012, windowL + 0.055);
    }
    for (let i = 0; i < doors.length; i++) {
      const z = doors[i], doorY = highSpeed ? 1.00 : 1.02, doorH = highSpeed ? 0.79 : 0.81, doorL = highSpeed ? 0.42 : 0.45;
      sidePlate(m.DARK, side, x, doorY, z, 0.036, doorH, doorL, 0.016);
      sidePlate(m.STEEL, side, x + 0.021, doorY + doorH / 2 - 0.025, z, 0.014, 0.035, doorL * 0.88, 0.008);
      sideGlass(m, side, x + 0.029, doorY + doorH * 0.30, z, 0.20, doorL * 0.65);
      cheapBox(m.STEEL, side * (x + 0.043), doorY - 0.04, z + doorL * 0.29, 0.01, 0.08, 0.018);
      // Small sill and flush fasteners keep each sliding panel grounded in the side skin.
      cheapBox(m.DARK, side * (x + 0.024), doorY - doorH / 2 - 0.014, z, 0.01, 0.018, doorL + 0.06);
      for (const dz of [-doorL * 0.42, doorL * 0.42]) {
        cheapBox(m.STEEL, side * (bodyHalfX + 0.035), doorY - doorH / 2 + 0.035, z + dz, 0.012, 0.018, 0.018);
        cheapBox(m.STEEL, side * (bodyHalfX + 0.035), doorY + doorH / 2 - 0.035, z + dz, 0.012, 0.018, 0.018);
      }
    }

    // Fine body-side seam and a concise Korean route mark, kept above the underframe.
    cheapBox(m.STEEL, side * (bodyHalfX + 0.013), highSpeed ? 1.67 : 1.77, 0.18, 0.012, 0.012, row.d - 0.75);
    const nameCell = highSpeed ? 0 : 2;
    stamp(m.LABEL, nameCell, side * (bodyHalfX + 0.044), highSpeed ? 0.82 : 0.86, 0.14, 0.26, 0.105, side > 0 ? '+x' : '-x');
    stamp(m.LABEL, highSpeed ? 1 : 3, side * (bodyHalfX + 0.044), highSpeed ? 1.69 : 1.77, row.d * 0.34, 0.20, 0.085, side > 0 ? '+x' : '-x');
    // Lapped service hatch, its pull and four visible fastening heads.
    sidePlate(m.BODY, side, bodyHalfX + 0.012, 0.77, -row.d * 0.29, 0.022, 0.20, 0.30, 0.012);
    cheapBox(m.STEEL, side * (bodyHalfX + 0.027), 0.77, -row.d * 0.29, 0.01, 0.035, 0.11);
    for (const dz of [-0.11, 0.11]) for (const yy of [0.70, 0.84])
      cheapBox(m.STEEL, side * (bodyHalfX + 0.026), yy, -row.d * 0.29 + dz, 0.01, 0.014, 0.014);
  }
  return doors;
}

function wheelsAndBogie(row, m) {
  const zPositions = [-0.3352 * row.d, -0.2569 * row.d, 0.2569 * row.d, 0.3352 * row.d];
  for (const z of zPositions) {
    // Low, paired wheelsets with layered steel rims, warm ivory hubs and simple bolt marks.
    for (const side of [-1, 1]) {
      const x = side * 0.5805, y = 0.205;
      cylinder(m.DARK, x, y, z, 0.205, 0.12, { axis: 'x', seg: 10, bevel: 0.016, res: 5, uv: 0.4 });
      cylinder(m.STEEL, side * 0.646, y, z, 0.139, 0.014, { axis: 'x', seg: 10, bevel: 0.004, res: 5, uv: 0.4 });
      cylinder(m.IVORY, side * 0.657, y, z, 0.096, 0.014, { axis: 'x', seg: 10, bevel: 0.003, res: 5, uv: 0.4 });
      cylinder(m.STEEL, side * 0.667, y, z, 0.035, 0.008, { axis: 'x', seg: 8, bevel: 0.002, res: 5, uv: 0.4 });
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * 2 * i / 4;
        cheapBox(m.STEEL, side * 0.670, y + Math.sin(a) * 0.064, z + Math.cos(a) * 0.064, 0.006, 0.012, 0.012);
      }
    }
    // A compact bogie cheek and suspension block sit directly above each wheel pair.
    for (const side of [-1, 1]) {
      sidePlate(m.UNDER, side, 0.625, 0.43, z, 0.09, 0.15, 0.58, 0.018);
      sidePlate(m.STEEL, side, 0.674, 0.43, z, 0.014, 0.072, 0.35, 0.008);
      for (const dz of [-0.18, 0.18]) {
        sidePlate(m.STEEL, side, 0.676, 0.43, z + dz, 0.018, 0.12, 0.048, 0.008);
        sidePlate(m.IVORY, side, 0.687, 0.43, z + dz, 0.008, 0.022, 0.022, 0.004);
      }
    }
  }
  for (const z of [-0.296 * row.d, 0, 0.296 * row.d])
    cylinder(m.STEEL, 0, 0.205, z, 0.035, 1.12, { axis: 'x', seg: 8, bevel: 0.004, res: 5, uv: 0.5 });

  // Continuous lower side rails and spaced equipment cabinets echo the original underframe layout.
  for (const side of [-1, 1]) {
    cheapBox(m.UNDER, side * 0.615, 0.39, 0, 0.12, 0.17, row.d * 0.54);
    for (const z of [-0.14 * row.d, 0.14 * row.d]) {
      sidePlate(m.DARK, side, 0.635, 0.48, z, 0.075, 0.20, 0.46, 0.014);
      sidePlate(m.STEEL, side, 0.676, 0.48, z, 0.01, 0.028, 0.34, 0.006);
      for (const dz of [-0.17, 0.17]) cheapBox(m.STEEL, side * 0.681, 0.48, z + dz, 0.01, 0.018, 0.018);
    }
  }
  cheapBox(m.UNDER, 0, 0.41, 0, 0.82, 0.18, row.d * 0.45);
}

function couplersAndEnds(row, m, halfZ, highSpeed) {
  for (const end of [-1, 1]) {
    const z = end * (halfZ - 0.055);
    const leadingNose = highSpeed && end < 0;
    softBox(m.STEEL, 0, 0.48, z, 0.68, 0.15, 0.08, 0.022);
    cheapBox(m.DARK, 0, 0.40, end * (halfZ - 0.12), 0.27, 0.12, 0.16);
    cheapBox(m.STEEL, 0, 0.43, end * (halfZ - 0.205), 0.13, 0.05, 0.12);
    for (const side of [-1, 1]) {
      const lightX = leadingNose ? 0.65 : 0.41;
      const lightZ = leadingNose ? -halfZ + 0.78 : end * (halfZ - 0.085);
      sidePlate(m.IVORY, side, lightX, 0.66, lightZ, 0.024, 0.075, 0.14, 0.012);
      sidePlate(m.DARK, side, lightX, 0.65, lightZ - (leadingNose ? 0 : end * 0.016), 0.028, 0.03, 0.06, 0.008);
    }
    if (!leadingNose) {
      const plaqueY = highSpeed ? 1.48 : 1.52;
      softBox(m.STEEL, 0, plaqueY, end * (halfZ - 0.055), 0.44, 0.18, 0.025, 0.018);
      stamp(m.LABEL, highSpeed ? 1 : 2, 0, plaqueY, end * (halfZ - 0.038), 0.38, 0.13, end > 0 ? '+z' : '-z');
    }
  }
}

function roofEquipment(row, m, highSpeed, variant, roofTop) {
  const halfZ = row.d / 2;
  if (highSpeed) {
    const count = variant + 1;
    const width = count === 1 ? 0.46 : 0.34, length = count === 1 ? 0.38 : 0.30;
    const gap = count === 1 ? 0 : 0.41;
    const bottom = roofTop + 0.012, top = row.h;
    const height = top - bottom;
    for (let i = 0; i < count; i++) {
      const z = (i - (count - 1) / 2) * gap + 0.12;
      softBox(m.STEEL, 0, bottom + height * 0.5, z, width, height, length, 0.035);
      cheapBox(m.DARK, 0, top - 0.026, z, width * 0.83, 0.012, length * 0.72);
      for (let slat = -1; slat <= 1; slat++)
        cheapBox(m.IVORY, 0, top - 0.018, z + slat * length * 0.22, width * 0.72, 0.008, 0.018);
      for (const side of [-1, 1]) {
        cheapBox(m.UNDER, side * width * 0.38, top - 0.05, z, 0.018, 0.055, length * 0.79);
        for (const end of [-1, 1]) cheapBox(m.IVORY, side * width * 0.43, bottom + 0.015, z + end * length * 0.38, 0.025, 0.025, 0.028);
      }
    }
    // Small roof access hatches and grab bars stay within the ivory deck.
    for (const z of [-halfZ * 0.30, halfZ * 0.52]) {
      softBox(m.IVORY, 0, roofTop + 0.008, z, 0.34, 0.018, 0.23, 0.012);
      for (const x of [-0.12, 0.12]) cheapBox(m.STEEL, x, roofTop + 0.02, z, 0.012, 0.018, 0.08);
    }
  } else {
    const base = roofTop + 0.035, topRailY = row.h - 0.018;
    for (const x of [-0.25, 0.25]) {
      softBox(m.IVORY, x, roofTop + 0.026, 0, 0.095, 0.05, 0.13, 0.012);
      beam(m.STEEL, [x, base, -0.25], [x * 0.68, topRailY, -0.12], 0.022, 0.022);
      beam(m.STEEL, [x, base, 0.25], [x * 0.68, topRailY, 0.12], 0.022, 0.022);
      beam(m.STEEL, [x, base, -0.25], [x, base, 0.25], 0.018, 0.018);
      beam(m.STEEL, [x * 0.68, topRailY, -0.12], [x * 0.68, topRailY, 0.12], 0.018, 0.018);
    }
    beam(m.STEEL, [-0.18, topRailY, 0], [0.18, topRailY, 0], 0.022, 0.022);
    // A straight contact bar is the very top catalog point; insulators and two braces finish the assembly.
    cheapBox(m.STEEL, 0, row.h - 0.009, 0, 0.54, 0.018, 0.035);
    for (const x of [-0.28, 0.28]) {
      beam(m.STEEL, [x, base + 0.03, -0.18], [-x * 0.46, topRailY - 0.045, 0.18], 0.016, 0.016);
      softBox(m.DARK, x, base, 0, 0.06, 0.032, 0.07, 0.01);
    }
    for (const z of [-halfZ * 0.48, halfZ * 0.48]) {
      softBox(m.STEEL, 0, roofTop + 0.018, z, 0.28, 0.026, 0.16, 0.012);
      cheapBox(m.IVORY, 0, roofTop + 0.04, z, 0.18, 0.022, 0.08);
    }
  }
}

export default async function make(row) {
  const highSpeed = row.short.includes('highspeed-leading-car');
  const suffix = Number(row.short.match(/-(\d{3})-v1$/)?.[1] ?? 1);
  const variant = suffix === 3 ? 1 : suffix === 2 ? 2 : 0;
  const bodyColor = variant === 0 ? COLOR.blue : variant === 1 ? COLOR.pink : COLOR.olive;
  const materials = [];
  const add = (name, color, texture) => {
    materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const M = {
    BODY: add('Original variant body paint', bodyColor),
    UNDER: add('Original dark underframe', COLOR.under),
    DARK: add('Original deep blue charcoal', COLOR.dark),
    STEEL: add('Original blue grey steel', COLOR.steel),
    IVORY: add('Original warm ivory roof and hubs', COLOR.ivory),
    GLASS: add('Original pale blue glass', COLOR.glass),
    HIGHLIGHT: add('Original blue glass highlight', COLOR.glassHighlight),
    LABEL: add('Printed Korean destination signs', [1, 1, 1], 0),
  };
  const halfZ = row.d / 2, bodyHalfX = row.w * 0.46;
  const roofTop = highSpeed ? Math.min(1.885, row.h - 0.15) : 1.935;

  if (highSpeed) {
    const shoulderZ = -halfZ + 0.82;
    profileBody(M.BODY, bodyHalfX, [
      [shoulderZ, 0.49], [shoulderZ, 1.80], [halfZ, 1.80], [halfZ, 0.49],
    ]);
    // The coach body meets a swept, rounded cab that narrows in width and height toward the low coupler.
    const noseSections = roundedNose(M.BODY, bodyHalfX, halfZ);
    softBox(M.BODY, 0, 1.145, halfZ - 0.018, bodyHalfX * 2, 1.31, 0.04, 0.024);
    curvedWindshield(M.GLASS, noseSections, halfZ, M.STEEL, M.HIGHLIGHT);
    // Low paired headlamps sit on the rounded nose cap, above the central coupler gear.
    for (const x of [-0.16, 0.16]) {
      softBox(M.IVORY, x, 0.705, -halfZ + 0.007, 0.145, 0.074, 0.028, 0.018);
      softBox(M.GLASS, x, 0.705, -halfZ - 0.008, 0.112, 0.044, 0.01, 0.014);
      cheapBox(M.HIGHLIGHT, x, 0.718, -halfZ - 0.014, 0.066, 0.006, 0.004);
    }
  } else {
    softBox(M.BODY, 0, 1.16, 0, row.w * 0.92, 1.38, row.d - 0.12, 0.065);
    // A broad opaque end screen is positioned on the leading (+ train-forward) face in the original orientation.
    softBox(M.STEEL, 0, 1.48, -halfZ + 0.055, 0.93, 0.45, 0.035, 0.035);
    softBox(M.GLASS, 0, 1.48, -halfZ + 0.077, 0.84, 0.36, 0.016, 0.025);
    for (const side of [-1, 1]) {
      sidePlate(M.HIGHLIGHT, side, bodyHalfX + 0.02, 1.44, -halfZ + 0.13, 0.012, 0.025, 0.48, 0.008);
    }
  }

  const roofHeight = highSpeed ? 0.085 : 0.10;
  softBox(M.IVORY, 0, roofTop - roofHeight / 2, 0, row.w, roofHeight, row.d - 0.08, 0.035);

  // A narrow original-colour waist line, end frame lips and roof rails articulate the broad coach sides.
  for (const side of [-1, 1]) {
    const x = bodyHalfX + 0.009;
    cheapBox(M.STEEL, side * x, 0.55, 0, 0.018, 0.035, row.d - 0.48);
    cheapBox(M.IVORY, side * x, roofTop - 0.072, 0, 0.012, 0.026, row.d - 0.28);
    for (const z of [-halfZ + 0.14, halfZ - 0.14]) {
      cheapBox(M.STEEL, side * x, 0.75, z, 0.02, 0.36, 0.035);
      for (const y of [0.64, 0.85]) cheapBox(M.IVORY, side * (x + 0.01), y, z, 0.008, 0.022, 0.018);
    }
  }

  sideWindows(row, M, highSpeed, variant, halfZ, bodyHalfX);
  wheelsAndBogie(row, M);
  couplersAndEnds(row, M, halfZ, highSpeed);

  // Small end-side route lights and handholds, all flush to the car's original envelope.
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      sidePlate(M.IVORY, side, 0.39, 0.72, end * (halfZ - 0.12), 0.026, 0.09, 0.14, 0.014);
      sidePlate(M.GLASS, side, 0.39, 0.72, end * (halfZ - 0.105), 0.014, 0.052, 0.09, 0.01);
    }
    cheapBox(M.STEEL, 0, 0.92, end * (halfZ - 0.028), 0.34, 0.035, 0.02);
    for (const side of [-1, 1]) cheapBox(M.DARK, side * 0.55, 0.96, end * (halfZ - 0.03), 0.035, 0.11, 0.018);
  }

  roofEquipment(row, M, highSpeed, variant, roofTop);
  fitCatalog(row);
  const textures = [await decalAtlas()];
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds bundle limit`);
  return { materials, textures, bake: { far: 0.14, strength: 0.28 } };
}
