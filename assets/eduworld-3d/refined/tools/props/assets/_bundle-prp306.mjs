// Source-measured heart / circulation demonstrations. Each variant reads its OWN
// original: positions, lesson paths, part widths and vertex/material colours.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, labelTexture, drawing } from '../../style.mjs';
import { original } from './_bundle-prp306-source.mjs';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
function mesh(material, vertices, indices, normals) {
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const part = { material, positions: vertices.flat(), indices, normals: normals.flat(),
    uvs: vertices.flatMap(v => [v[0] * 3, v[1] * 3]), box: { min, max } };
  allParts().push(part);
  return part;
}
// Reuse the precise original path triangulation for all lesson tubes and arrows.
function sourcePart(c, material, smooth = true) {
  const vertices = [], indices = [], found = new Map();
  for (const i of c.indices) {
    const p = c.positions[i], key = smooth ? p.map(v => v.toFixed(7)).join(',') : String(indices.length);
    if (!found.has(key)) { found.set(key, vertices.length); vertices.push(p); }
    indices.push(found.get(key));
  }
  const normals = vertices.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.slice(i, i + 3), [a, b, c] = tri.map(k => vertices[k]);
    const n = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k]));
    for (const j of tri) for (let k = 0; k < 3; k++) normals[j][k] += n[k];
  }
  return mesh(material, vertices, indices, normals.map(norm));
}
// Rounded organ forms keep each original part's exact centre and bounding box.
function ellipsoid(c, material, segments = 16, rings = 12) {
  const vertices = [], normals = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const latitude = j * Math.PI / rings;
    for (let i = 0; i <= segments; i++) {
      const longitude = i * 2 * Math.PI / segments;
      const v = [Math.sin(latitude) * Math.cos(longitude), Math.cos(latitude), Math.sin(latitude) * Math.sin(longitude)];
      vertices.push(v.map((n, k) => c.center[k] + n * c.size[k] / 2));
      normals.push(norm(v.map((n, k) => n / c.size[k])));
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    if (j > 0) indices.push(a, a + 1, b);
    if (j < rings - 1) indices.push(a + 1, b + 1, b);
  }
  return mesh(material, vertices, indices, normals);
}
function torus(material, center, rx, rz, tube, { segments = 16, sides = 4 } = {}) {
  const vertices = [], normals = [], indices = [];
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= sides; j++) {
    const a = i * 2 * Math.PI / segments, b = j * 2 * Math.PI / sides;
    vertices.push([center[0] + (rx + tube * Math.cos(b)) * Math.cos(a), center[1] + tube * Math.sin(b), center[2] + (rz + tube * Math.cos(b)) * Math.sin(a)]);
    normals.push([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, vertices, indices, normals);
}
function rounded(c, material, radius = 0.004, seg = 1) {
  return roundedBox(material, ...c.center, ...c.size, radius, { seg, res: 1, uv: 0.35 });
}
function title(material, y = 0.3253) {
  return decal(material, 0, y, 0.278, 0.235, 0.037, 'up');
}
function screw(material, groove, x, y, z, facing = 'up', radius = 0.006) {
  cylinder(material, x, y, z, radius, 0.0018, { axis: facing === 'up' ? 'y' : 'z', seg: 8, res: 1 });
  // A recessed-looking printed slot needs four points rather than a tiny box.
  decal(groove, x, y + (facing === 'up' ? 0.001 : 0), z + (facing === 'up' ? 0 : 0.001), radius, 0.0013, facing);
}
function chamberMark(c, material, index) {
  const vertices = [], normals = [], indices = [], uvs = [], nx = 4, ny = 2;
  const w = c.size[0] * 0.52, h = c.size[1] * 0.085;
  const centerY = c.center[1] + (index < 2 ? 0.12 : -0.13) * c.size[1];
  const col = index % 2, row = Math.floor(index / 2);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = c.center[0] + (i / nx - 0.5) * w, y = centerY + (j / ny - 0.5) * h;
    const ux = (x - c.center[0]) * 2 / c.size[0], uy = (y - c.center[1]) * 2 / c.size[1];
    const uz = Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy));
    vertices.push([x, y, c.center[2] + uz * c.size[2] / 2 + 0.0004]);
    normals.push(norm([ux / c.size[0], uy / c.size[1], uz / c.size[2]]));
    uvs.push((col + i / nx) / 2, (row + 1 - j / ny) / 2);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const p = mesh(material, vertices, indices, normals);
  p.uvs = uvs; p.decal = true;
}
function jar(c, material, liquid, scaleMaterial) {
  const [x, y, z] = c.center, radius = c.size[0] / 2, bottom = c.min[1], top = c.max[1];
  // Source-sized acrylic outlines suggest clear walls without alpha, leaving
  // both original coloured liquid columns visible from the front AND rear.
  for (const yy of [bottom + 0.0025, top - 0.0025])
    torus(material, [x, yy, z], radius - 0.0025, radius - 0.0025, 0.0025, { segments: 16, sides: 4 });
  for (const side of [-1, 1]) {
    roundedBox(material, x + side * (radius - 0.0018), y, z, 0.003, c.size[1] - 0.009, 0.003, 0.001, { seg: 1, res: 1 });
    roundedBox(material, x + side * 0.025, y + 0.059, z + side * 0.047, 0.0024, 0.061, 0.0024, 0.001, { seg: 1, res: 1 });
  }
  torus(liquid, [x, 0.4745, z], 0.0428, 0.0428, 0.0011, { segments: 12, sides: 4 });
  cylinder(material, x, top + 0.002, z, 0.017, 0.005, { seg: 12, res: 1 });
  // A narrow printed graduation strip stays against the front-right barrel wall.
  const label = decal(scaleMaterial, x + 0.023, y + 0.005, z + radius * 0.90, 0.020, 0.173, '+z');
  label.uvs = [0.75, 1, 1, 1, 1, 0, 0.75, 0];
}

export default async function make(row) {
  const source = original(row.short), parts = source.components;
  const variant = Number(row.short.slice(-3)), materials = [], byColor = new Map();
  const material = (c, name = `Original material ${c.id}`, multiplier = 1) => {
    const metal = c.metallic > 0.3 ? 1 - c.metallic : 1;
    const color = [...c.color.slice(0, 3).map(v => v * metal * multiplier), 1];
    const key = color.map(v => v.toFixed(7)).join(',');
    if (!byColor.has(key)) { byColor.set(key, materials.length); materials.push({ name, color, texture: 0 }); }
    return byColor.get(key);
  };
  const m = parts.map(c => material(c));
  const dark = material(parts[0], 'Rubber and engraved slots', 0.75);
  const fastenerSource = variant === 3 ? parts[11] : { ...parts[7], color: PALETTE.steel.map(v => v / 255).concat(1), metallic: 0.48 };
  const steel = material(fastenerSource, 'Brushed fasteners');
  const label = materials.push({ name: 'Korean lesson label', texture: 1 }) - 1;
  const scale = materials.push({ name: 'Reservoir graduations', texture: 2 }) - 1;
  const marks = materials.push({ name: 'Chamber names printed on original colours', texture: 3 }) - 1;
  const organs = variant === 1 ? [11, 12, 13, 14] : variant === 2 ? [15, 16, 17, 18] : [13, 14, 15, 16];
  const copiedLesson = variant === 1 ? [15, 16, 17, 18, 19, 20] : variant === 2 ? [19, 20, 23, 24] : [17, 18, 21, 24];
  const jarIds = variant === 3 ? [25, 26] : [];

  for (const c of parts) {
    const first = allParts().length;
    if (organs.includes(c.id)) {
      ellipsoid(c, m[c.id]);
      const seam = material(c, 'Moulded chamber seam', 0.94);
      torus(seam, c.center, c.size[0] / 2 - 0.0007, c.size[2] / 2 - 0.0007, 0.0011);
    } else if (variant === 2 && [21, 22].includes(c.id)) {
      ellipsoid(c, m[c.id], 20, 10);
    } else if (copiedLesson.includes(c.id)) {
      sourcePart(c, m[c.id], !(variant === 1 && [18, 20].includes(c.id)));
    } else if (jarIds.includes(c.id)) {
      jar(c, m[c.id], m[c.id === 25 ? 19 : 22], scale);
    } else if (variant === 3 && [11, 12, 19, 22].includes(c.id)) {
      sourcePart(c, m[c.id]);
    } else {
      const radius = c.id === 4 ? 0.008 : c.id === 5 ? 0.004 : c.size[1] > 0.4 ? 0.005 : 0.003;
      rounded(c, m[c.id], radius, [4, 5, 6].includes(c.id) ? 2 : 1);
    }
    for (let i = first; i < allParts().length; i++) allParts()[i].sourcePartId = c.id;
  }
  for (let i = 0; i < organs.length; i++) chamberMark(parts[organs[i]], marks, i);
  // Fine assembly details are added around, never in place of, the lesson.
  for (const x of [-0.445, 0.445]) for (const z of [-0.27, 0.27]) {
    screw(steel, dark, x, 0.3250, z);
    roundedBox(dark, x, 0.049, z, 0.078, 0.002, 0.078, 0.002, { seg: 1, res: 1 });
  }
  for (const x of [-0.445, 0.445]) screw(steel, dark, x, 0.221, 0.293, '+z', 0.005);
  roundedBox(material(parts[4], 'Edge-band joint', 0.94), 0, 0.3085, 0.3248, 0.955, 0.0015, 0.0004, 0.0001, { seg: 1, res: 1 });
  title(label);
  if (variant === 2) {
    for (const x of [-0.393, 0.393]) for (const y of [0.415, 1.015])
      screw(steel, dark, x, y, -0.1166, '+z', 0.005);
    decal(label, 0, 1.002, -0.1167, 0.24, 0.034, '+z');
  }
  // Keep the source bend and diameter; only add tiny moulding collars where the
  // two original vessel stems emerge from the chambers.
  for (const id of variant === 1 ? [15, 16] : variant === 2 ? [19, 20] : [17, 18]) {
    const c = parts[id], radius = c.size[2] / 2;
    torus(m[id], [Math.sign(c.center[0]) * Math.abs(parts[organs[c.center[0] < 0 ? 0 : 1]].center[0]),
      parts[organs[0]].max[1] - 0.012, parts[organs[0]].center[2]], radius * 0.92, radius * 0.92, 0.002, { segments: 10, sides: 4 });
  }
  // The source and catalog differ only by exporter rounding (<0.05 mm).
  // Correct that rounding once, preserving every part's relative position.
  const sy = row.h / source.bounds.size[1];
  for (const p of allParts()) {
    for (let i = 1; i < p.positions.length; i += 3) p.positions[i] *= sy;
    p.box.min[1] *= sy; p.box.max[1] *= sy;
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = norm([p.normals[i], p.normals[i + 1] / sy, p.normals[i + 2]]);
      p.normals.splice(i, 3, ...n);
    }
  }
  const paper = '#fff3cc';
  const textures = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/><g stroke="#fdfdfd" stroke-width="1">${Array.from({ length: 64 }, (_, i) => `<path d="M${(i * 37) % 128} ${(i * 53) % 128}h2"/>`).join('')}</g></svg>`, 128, 128),
    await labelTexture([{ text: '혈액 순환', size: 39, color: '#28577a' }], {
      width: 320, height: 78, paper, border: '#43879b', radius: 10, out: [256, 64],
    }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="${paper}"/><g fill="none" stroke="#53727b" stroke-width="2"><path d="M99 18v220"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i % 3 ? 107 : 101} ${22 + i * 19}h13"/>`).join('')}</g></svg>`, 128, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${organs.map((id, i) => {
      const rgb = parts[id].color.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
      return `<rect x="${x}" y="${y}" width="256" height="128" fill="rgb(${rgb.join(',')})"/><text x="${x + 128}" y="${y + 83}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="54" fill="#f8f4e8">${['우심방', '좌심방', '우심실', '좌심실'][i]}</text>`;
    }).join('')}</svg>`, 512, 256),
  ];
  return { materials, textures, bake: { strength: 0.018 } };
}
