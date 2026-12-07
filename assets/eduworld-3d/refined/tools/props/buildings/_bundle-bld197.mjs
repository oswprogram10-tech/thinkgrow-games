// C09 décor shops. The measured shells, roofs, canopies, posts, sills and standing
// sign locations follow the originals; both catalog entrances get a shallow entry
// under the existing canopy. Coordinates are metres, up +y, street +z.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, drawing } from '../../style.mjs';

const M = {
  WALL: 0, TRIM: 1, STONE: 2, ROOF: 3, EDGE: 4, CANOPY: 5, STRIPE: 6,
  DOOR: 7, BRASS: 8, GLASS: 9, WOOD: 10, SIGN: 11, LABEL: 12,
  CLAY: 13, LEAF: 14, MINT: 15, PEACH: 16, INK: 17, LIGHT: 18, STEEL: 19,
};
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (rgb) => [...rgb.map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];
const colour = (name, rgb) => ({ name, color: linear(rgb) });
const solid = (m, x0, y0, z0, x1, y1, z1) => box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

function face(material, vertices, indices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); for (let k = 0; k < 3; k++) n[k] /= len;
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap((p) => [p[0], p[2]]), indices };
  p.box = { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) };
  allParts().push(p); return p;
}

function beam(material, from, to, width, depth = width) {
  const mid = from.map((v, k) => (v + to[k]) / 2), d = to.map((v, k) => v - from[k]);
  const len = Math.hypot(...d), part = box(material, 0, 0, 0, width, len, depth);
  const z = -Math.atan2(d[0], d[1]) * 180 / Math.PI;
  transform(part, { rotZ: z });
  if (Math.abs(d[2]) > 1e-9) {
    const horizontal = Math.hypot(d[0], d[2]);
    const inclination = Math.atan2(horizontal, d[1]) * 180 / Math.PI;
    const azimuth = Math.atan2(d[0], d[2]) * 180 / Math.PI;
    const p = box(material, 0, 0, 0, width, len, depth);
    allParts().splice(allParts().indexOf(part), 1);
    transform(p, { rotX: inclination }); transform(p, { rotY: azimuth, move: mid }); return p;
  }
  transform(part, { move: mid }); return part;
}

function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => i % 2 ? rect[1] + v * rect[3] : rect[0] + v * rect[2]);
  return p;
}

function onWall(facing, u, y, surface, fn) {
  const start = allParts().length; fn();
  for (const p of allParts().slice(start)) {
    if (facing === '+x') transform(p, { rotY: 90, move: [surface, y, u] });
    else if (facing === '-z') transform(p, { rotY: 180, move: [u, y, surface] });
    else transform(p, { move: [u, y, surface] });
  }
}

function picture(x, y, z, w, h, art = M.PEACH) {
  box(M.WOOD, x, y, z, w, h, 0.025, { uv: 0.8 });
  box(M.TRIM, x, y, z + 0.016, w - 0.035, h - 0.035, 0.009);
  box(art, x, y - 0.012, z + 0.022, w - 0.075, h - 0.09, 0.006);
  cyl(M.BRASS, x + w * 0.13, y + h * 0.12, z + 0.029, w * 0.085, 0.006, 'z', 8);
}

function vase(x, y, z, r, h, material = M.CLAY) {
  cyl(material, x, y + h * 0.34, z, r, h * 0.68, 'y', 8);
  cyl(material, x, y + h * 0.83, z, r * 0.57, h * 0.3, 'y', 8);
  cyl(M.INK, x, y + h * 0.985, z, r * 0.37, 0.006, 'y', 8);
}

function lamp(x, y, z, h = 0.35) {
  cyl(M.BRASS, x, y + 0.012, z, 0.075, 0.024, 'y', 8);
  cyl(M.BRASS, x, y + h * 0.44, z, 0.012, h * 0.8, 'y', 8);
  soft(M.LIGHT, x, y + h * 0.8, z, 0.18, h * 0.34, 0.13, 0.018);
}

function window(facing, u, y, surface, w, h, display = 0) {
  onWall(facing, u, y, surface, () => {
    // Original 65 mm perimeter, 35 mm crossbars and 75 mm frame depth.
    for (const sx of [-1, 1]) box(M.TRIM, sx * (w / 2 - 0.0325), 0, 0.045, 0.065, h, 0.075);
    for (const sy of [-1, 1]) box(M.TRIM, 0, sy * (h / 2 - 0.0325), 0.045, w - 0.13, 0.065, 0.075);
    // A single clean, opaque pane retains the original mint glass colour.
    box(M.GLASS, 0, 0, 0.088, w - 0.13, h - 0.13, 0.036);
    box(M.TRIM, 0, 0, 0.145, 0.035, h - 0.13, 0.024);
    box(M.TRIM, 0, -0.0475, 0.145, w - 0.13, 0.035, 0.024);
    box(M.TRIM, 0, -h / 2 - 0.005, 0.105, w + 0.09, 0.07, 0.19);
    if (display) {
      // Goods sit inside the frame's depth, against the flat glass backdrop.
      const shelf = -h / 2 + 0.13;
      box(M.WOOD, 0, shelf, 0.129, w - 0.17, 0.035, 0.06, { uv: 0.7 });
      if (display === 1) {
        vase(-w * 0.27, shelf + 0.02, 0.13, 0.064, 0.23, M.CLAY);
        vase(-w * 0.12, shelf + 0.02, 0.13, 0.043, 0.17, M.TRIM);
        picture(w * 0.24, shelf + 0.14, 0.12, 0.25, 0.26, M.PEACH);
      } else if (display === 2) {
        lamp(w * 0.26, shelf + 0.02, 0.13, 0.29);
        for (let i = 0; i < 3; i++) box([M.PEACH, M.TRIM, M.MINT][i], -w * 0.22, shelf + 0.04 + i * 0.035, 0.133, 0.23 - i * 0.02, 0.031, 0.07);
      } else if (display === 3) {
        picture(-w * 0.2, shelf + 0.13, 0.12, 0.22, 0.24, M.MINT);
        vase(w * 0.25, shelf + 0.02, 0.13, 0.053, 0.18, M.PEACH);
      } else {
        box(M.PEACH, -w * 0.24, shelf + 0.09, 0.131, 0.24, 0.14, 0.07);
        box(M.MINT, w * 0.23, shelf + 0.11, 0.131, 0.23, 0.18, 0.07);
      }
    }
  });
}

function entry(c, entrance) {
  const x = entrance.x, z = entrance.z;
  // Connect the catalog door plane to the shop, entirely below its canopy.
  solid(M.WALL, x - 0.44, 0.18, c.front - 0.012, x + 0.44, 1.70, z - 0.065);
  for (const s of [-1, 1]) box(M.TRIM, x + s * 0.4, 0.94, z - 0.018, 0.08, 1.52, 0.08);
  box(M.TRIM, x, 1.66, z - 0.018, 0.72, 0.08, 0.08);
  box(M.DOOR, x, 0.88, z - 0.03, 0.72, 1.4, 0.06);
  for (const dx of [-0.21, 0, 0.21]) box(M.BRASS, x + dx, 0.88, z + 0.009, 0.018, 1.2, 0.012);
  box(M.BRASS, x + 0.215, 0.89, z + 0.035, 0.022, 0.19, 0.035);
  box(M.BRASS, x + 0.191, 0.8, z + 0.022, 0.055, 0.035, 0.018);
  box(M.STONE, x, 0.045, z + 0.01, 0.94, 0.09, 0.29);
  box(M.TRIM, x, 0.135, z - 0.025, 0.84, 0.09, 0.19);
  atlas(M.LABEL, x - 0.213, 1.39, z + 0.018, 0.24, 0.12, [0, 0.5, 0.5, 0.25]);
  box(M.DOOR, x, 1.745, z - 0.016, 0.13, 0.09, 0.075);
  soft(M.LIGHT, x, 1.815, z + 0.012, 0.20, 0.13, 0.09, 0.018);
  box(M.BRASS, x, 1.89, z + 0.015, 0.22, 0.025, 0.11);
  // The address is mounted on the existing front wall, next to the entry.
  box(M.DOOR, x + 0.67, 1.64, c.front + 0.035, 0.25, 0.16, 0.05);
  atlas(M.LABEL, x + 0.67, 1.64, c.front + 0.065, 0.23, 0.14, c.b ? [0.5, 0, 0.5, 0.25] : [0, 0, 0.5, 0.25]);
}

function backDoor(c) {
  const x = c.b ? -1.768 : -1.4558;
  onWall('-z', x, 0, c.back, () => {
    for (const s of [-1, 1]) box(M.TRIM, s * 0.365, 0.965, 0.04, 0.08, 1.57, 0.08);
    box(M.TRIM, 0, 1.71, 0.04, 0.65, 0.08, 0.08);
    box(M.DOOR, 0, 0.905, 0.105, 0.65, 1.45, 0.06);
    for (const dx of [-0.195, 0, 0.195]) box(M.BRASS, dx, 0.905, 0.143, 0.016, 1.25, 0.012);
    box(M.BRASS, 0.2, 0.92, 0.17, 0.025, 0.15, 0.03);
    box(M.STONE, 0, 0.09, 0.16, 0.84, 0.18, 0.18);
    box(M.DOOR, 0, 1.815, 0.025, 0.14, 0.13, 0.05);
    box(M.LIGHT, 0, 1.815, 0.056, 0.095, 0.075, 0.02);
  });
}

function hipRoof() {
  const x = 2.71, front = 1.765, back = -2.395, y = 2.63, top = 3.315, ridge = 1.355, z = -0.315;
  face(M.ROOF, [[-x, y, front], [x, y, front], [ridge, top, z], [-ridge, top, z]], [0, 1, 2, 0, 2, 3]);
  face(M.ROOF, [[x, y, back], [-x, y, back], [-ridge, top, z], [ridge, top, z]], [0, 1, 2, 0, 2, 3]);
  face(M.ROOF, [[x, y, front], [x, y, back], [ridge, top, z]], [0, 1, 2]);
  face(M.ROOF, [[-x, y, back], [-x, y, front], [-ridge, top, z]], [0, 1, 2]);
  for (const z of [front, back]) box(M.EDGE, 0, 2.63, z, 5.42, 0.12, 0.10);
  for (const s of [-1, 1]) box(M.EDGE, s * 2.71, 2.63, -0.315, 0.10, 0.12, 4.16);
  box(M.EDGE, 0, 3.3175, -0.315, 2.71, 0.025, 0.05);
  for (const s of [-1, 1]) for (const zEnd of [front, back]) beam(M.EDGE, [s * 2.70, 2.65, zEnd], [s * 1.355, 3.305, -0.315], 0.024, 0.017);
  // Fine horizontal slate courses follow all four slopes, clear of each face.
  for (const t of [0.22, 0.48, 0.74]) {
    const sy = y + (top - y) * t + 0.004;
    for (const ze of [front, back]) box(M.EDGE, 0, sy, ze + (z - ze) * t, 5.42 - 2.71 * t, 0.008, 0.012);
    for (const s of [-1, 1]) box(M.EDGE, s * (2.71 - 1.355 * t), sy, z, 0.012, 0.008, 4.16 * (1 - t));
  }
  // Small working vent meets the back slope; its cap stays below the ridge.
  cyl(M.STEEL, 0.58, 3.001, -1.38, 0.085, 0.16, 'y', 10);
  cyl(M.EDGE, 0.58, 3.088, -1.38, 0.13, 0.035, 'y', 10);
}

function upperRoof(c, h) {
  solid(M.ROOF, -3.1487, 4.13, -2.4859, 2.8737, 4.26, 1.4109);
  solid(M.WALL, -3.1987, 4.13, -2.4859, -3.0987, 4.41, 1.4109);
  solid(M.WALL, 2.8237, 4.13, -2.4859, 2.9237, 4.41, 1.4109);
  solid(M.WALL, -3.1487, 4.13, -2.5359, 2.8737, 4.41, -2.4359);
  solid(M.WALL, -3.1487, 4.13, 1.3609, 2.8737, 4.41, 1.4609);
  const x = -1.5431, z = -1.23685;
  box(M.STONE, x, 4.22, z, 2.174, 0.16, 2.0733);
  box(M.WALL, x, 4.625, z, 2.024, 0.65, 1.9233);
  prism(M.ROOF, M.ROOF, x, 4.95, z, 2.424, 2.3233, 0.70, { ridge: 'x', slab: 0.10, res: 0 });
  for (const s of [-1, 1]) box(M.EDGE, x, 4.925, z + s * 1.16165, 2.424, 0.17, 0.09);
  box(M.EDGE, x, h - 0.035, z, 2.424, 0.07, 0.115);
  const roofTopOffset = 0.05 / Math.cos(Math.atan2(0.70, 1.16165));
  for (const t of [0.18, 0.40, 0.62, 0.84]) for (const s of [-1, 1]) {
    box(M.EDGE, x, 4.95 + 0.7 * t + roofTopOffset + 0.004, z + s * 1.16165 * (1 - t), 2.424, 0.008, 0.012);
  }
  box(M.TRIM, x, 4.64, -0.2562, 0.55, 0.3, 0.038);
  for (let i = 0; i < 4; i++) box(M.EDGE, x, 4.55 + i * 0.055, -0.2302, 0.45, 0.025, 0.024);
  // Compact water tank on four feet, beside the original full-sized rooftop block.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.EDGE, 1.63 + sx * 0.22, 4.31, -1.55 + sz * 0.2, 0.035, 0.10, 0.035);
  cyl(M.STEEL, 1.63, 4.62, -1.55, 0.31, 0.52, 'y', 12);
  for (const y of [4.4, 4.62, 4.84]) cyl(M.EDGE, 1.63, y, -1.55, 0.318, 0.022, 'y', 12);
  cyl(M.STEEL, 1.63, 4.895, -1.55, 0.20, 0.03, 'y', 12);
  beam(M.STEEL, [1.86, 4.4, -1.55], [2.05, 4.4, -1.55], 0.035);
  box(M.STEEL, 2.05, 4.33, -1.55, 0.035, 0.14, 0.035);
}

function canopy(c) {
  if (c.b) {
    solid(M.CANOPY, -3.1737, 2.15, 1.1859, 2.8987, 2.28, 2.5289);
    solid(M.CANOPY, 2.5487, 2.15, -2.4109, 3.1987, 2.28, 1.3359);
    for (const x of [-3.0737, 2.7987]) {
      box(M.WOOD, x, 1.075, 2.4359, 0.10, 2.15, 0.10, { uv: 0.8 });
      box(M.DOOR, x, 0.055, 2.4359, 0.105, 0.11, 0.105);
    }
    for (let i = 0; i < 17; i++) box(M.STRIPE, -3.00 + i * 0.35, 2.20, 2.5329, 0.075, 0.07, 0.006);
  } else {
    solid(M.CANOPY, -2.61, 1.95, 1.545, 2.61, 2.08, 2.438);
    for (let i = 0; i < 15; i++) box(M.STRIPE, -2.45 + i * 0.35, 2.005, 2.442, 0.075, 0.07, 0.006);
  }
  const x = c.cx, y = c.b ? 2.705 : 2.545, z = c.b ? 1.6059 : 1.96, bottom = y - 0.375;
  for (const dx of [-0.57, 0.57]) box(M.DOOR, x + dx, (c.canopyTop + bottom) / 2, z, 0.05, bottom - c.canopyTop + 0.015, 0.07);
  soft(M.DOOR, x, y, z, 1.65, 0.75, 0.09, 0.018);
  decal(M.SIGN, x, y, z + 0.051, 1.59, 0.69, '+z');
  const underside = c.canopyTop - 0.13;
  for (const dx of [-1.55, 1.55]) {
    box(M.EDGE, c.cx + dx, underside - 0.02, c.front + 0.31, 0.27, 0.04, 0.12);
    box(M.LIGHT, c.cx + dx, underside - 0.044, c.front + 0.31, 0.22, 0.012, 0.09);
  }
}

function windowPlanter(c) {
  const x = 1.54925, z = c.front + 0.115;
  box(M.WOOD, x, 3.065, z, 0.68, 0.13, 0.24, { uv: 0.7 });
  box(M.INK, x, 3.133, z, 0.59, 0.008, 0.17);
  for (const dx of [-0.23, 0.23]) box(M.EDGE, x + dx, 2.99, c.front + 0.04, 0.035, 0.16, 0.09);
  for (const dx of [-0.20, 0, 0.20]) {
    box(M.LEAF, x + dx, 3.18, z + 0.025, 0.014, 0.09, 0.014);
    soft(M.LEAF, x + dx, 3.22, z + 0.025, 0.16, 0.15, 0.14, 0.035);
    box(M.PEACH, x + dx + 0.015, 3.292, z + 0.025, 0.035, 0.018, 0.035);
  }
}

function loveseat(c) {
  const x = c.b ? -1.9367 : -1.6064, z = c.b ? 1.7909 : 2.145;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.WOOD, x + sx * 0.39, 0.15, z + sz * 0.17, 0.07, 0.30, 0.07, { uv: 0.7 });
  box(M.WOOD, x, 0.36, z, 0.95, 0.12, 0.50, { uv: 0.7 });
  soft(c.b ? M.MINT : M.PEACH, x, 0.47, z + 0.015, 0.79, 0.12, 0.39, 0.035);
  box(M.WOOD, x, 0.64, z - 0.20, 0.95, 0.36, 0.10, { uv: 0.7 });
  soft(c.b ? M.MINT : M.PEACH, x, 0.65, z - 0.135, 0.79, 0.26, 0.07, 0.022);
  for (const sx of [-1, 1]) box(M.WOOD, x + sx * 0.435, 0.555, z, 0.08, 0.29, 0.50, { uv: 0.7 });
  soft(M.TRIM, x + (c.b ? -0.19 : 0.19), 0.60, z - 0.045, 0.22, 0.19, 0.07, 0.025);
}

function plant(x, z, scale = 1, material = M.CLAY) {
  const h = 0.22 * scale, r = 0.115 * scale;
  cyl(material, x, h / 2, z, r, h, 'y', 8);
  cyl(material, x, h - 0.015, z, r * 1.08, 0.035 * scale, 'y', 8);
  cyl(M.INK, x, h + 0.002, z, r * 0.80, 0.012, 'y', 8);
  box(M.LEAF, x, h + 0.13 * scale, z, 0.016, 0.25 * scale, 0.016);
  for (const [dx, dz, angle] of [[-0.07, 0, -32], [0.065, 0.025, 35], [0, -0.065, -15]]) {
    const p = soft(M.LEAF, x + dx * scale, h + 0.16 * scale, z + dz * scale, 0.095 * scale, 0.19 * scale, 0.06 * scale, 0.02);
    transform(p, { rotZ: angle, about: [x + dx * scale, h + 0.16 * scale, z + dz * scale] });
  }
}

function utilities(c) {
  const pipeY = c.b ? 4.25 : 2.58, px = c.right - 0.14, pz = c.back - 0.07;
  cyl(M.EDGE, px, (pipeY + 0.08) / 2, pz, 0.032, pipeY - 0.08, 'y', 8);
  for (const y of [0.38, 1.35, c.b ? 3.6 : 2.27]) box(M.STEEL, px, y, pz + 0.009, 0.09, 0.035, 0.12);
  box(M.EDGE, px, pipeY, (c.roofBack + pz) / 2, 0.064, 0.064, Math.abs(c.roofBack - pz) + 0.065);
  box(M.EDGE, px, 0.08, pz - 0.025, 0.064, 0.064, 0.11);
  const x = c.b ? 1.15 : 0.96, y = c.b ? 2.85 : 1.30;
  for (const dx of [-0.25, 0.25]) {
    box(M.EDGE, x + dx, y - 0.23, c.back - 0.085, 0.035, 0.035, 0.17);
    box(M.EDGE, x + dx, y - 0.17, c.back - 0.02, 0.035, 0.15, 0.035);
  }
  soft(M.TRIM, x, y, c.back - 0.095, 0.72, 0.44, 0.18, 0.023);
  cyl(M.EDGE, x + 0.13, y, c.back - 0.194, 0.145, 0.014, 'z', 12);
  cyl(M.STEEL, x + 0.13, y, c.back - 0.204, 0.11, 0.01, 'z', 12);
  for (let i = 0; i < 4; i++) box(M.STEEL, x - 0.20, y - 0.10 + i * 0.065, c.back - 0.191, 0.16, 0.018, 0.014);
  box(M.STEEL, x + 0.39, y - 0.3, c.back - 0.04, 0.025, 0.62, 0.025);
  for (let i = 0; i < (c.b ? 2 : 1); i++) {
    const bx = c.cx + 0.28 + i * 0.34;
    soft(i ? M.CLAY : M.DOOR, bx, 0.22, c.back - 0.105, 0.27, 0.44, 0.19, 0.018);
    box(M.EDGE, bx, 0.45, c.back - 0.105, 0.29, 0.04, 0.205);
    box(M.TRIM, bx, 0.29, c.back - 0.204, 0.12, 0.065, 0.012);
  }
}

async function textures() {
  const font = 'Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif';
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#50766a"/><rect x="7" y="7" width="498" height="242" rx="8" fill="none" stroke="#ceb070" stroke-width="5"/>
    <path d="M42 164L86 80l44 84z" fill="#f2ead6"/><circle cx="107" cy="92" r="15" fill="#ceb070"/><path d="M85 164v25m-25 0h50" fill="none" stroke="#ceb070" stroke-width="7"/>
    <g font-family="${font}" text-anchor="middle" fill="#f8f4e8"><text x="322" y="108" font-size="64">인테리어</text><text x="322" y="185" font-size="68">소품점</text></g>
    <path d="M177 211h285" stroke="#ceb070" stroke-width="3"/></svg>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/><g font-family="${font}" text-anchor="middle" fill="#50766a">
    <rect x="3" y="3" width="122" height="58" rx="5" fill="none" stroke="#ceb070" stroke-width="4"/><text x="64" y="43" font-size="34">12-3</text>
    <rect x="131" y="3" width="122" height="58" rx="5" fill="none" stroke="#ceb070" stroke-width="4"/><text x="192" y="43" font-size="34">12-5</text>
    <text x="64" y="156" font-size="24">영업중</text><text x="64" y="180" font-size="15">10:00 - 19:00</text>
    <text x="192" y="119" font-size="21">오늘의 소품</text><text x="192" y="152" font-size="18">화병 · 조명</text><text x="192" y="180" font-size="18">따뜻한 공간</text>
    <path d="M150 213h85m-60 0v21m37-21v21" fill="none" stroke="#ce9678" stroke-width="6"/><circle cx="154" cy="198" r="10" fill="#78b2b0"/>
    </g></svg>`;
  return [await woodTexture('oak', { size: 256, marks: false, seed: 197 }), await drawing(sign, 512, 256), await drawing(labels, 256, 256)];
}

export default async function make(row) {
  const b = /-b-v1$/.test(row.short || row.id || '') || row.h > 4;
  const c = b ? { b, cx: -0.1375, front: 1.2109, back: -2.2859, left: -2.9487, right: 2.6737, top: 4.13, canopyTop: 2.28, roofBack: -2.4859 }
    : { b, cx: 0, front: 1.565, back: -2.195, left: -2.51, right: 2.51, top: 2.63, canopyTop: 2.08, roofBack: -2.395 };
  const materials = [
    colour('Clear buttery render', mix(PALETTE.cream, PALETTE.butter, b ? 0.55 : 0.25)),
    colour('Cream painted joinery', mix(PALETTE.cream, PALETTE.butter, 0.20)),
    colour('Warm stone plinth and thresholds', PALETTE.sand),
    { name: 'Original dark slate', color: [0.1221, 0.1779, 0.2016, 1] },
    { name: 'Slate folded edges', color: [0.107, 0.158, 0.18, 1] },
    { name: b ? 'Original terracotta canopy' : 'Original sage canopy', color: b ? [0.4851, 0.159, 0.0887, 1] : [0.2831, 0.3663, 0.1812, 1] },
    colour('Canopy woven stripe', b ? PALETTE.peach : PALETTE.sage),
    { name: 'Deep forest painted doors', color: [0.1384, 0.2623, 0.227, 1] },
    colour('Matte warm brass', PALETTE.brass),
    { name: 'Original clean mint glass', color: [0.3467, 0.624, 0.5583, 1] },
    { name: 'Oak joinery', texture: 0 }, { name: 'Korean shop sign', texture: 1 }, { name: 'Address and shop labels', texture: 2 },
    colour('Terracotta ceramics', PALETTE.clay), colour('Garden leaves', PALETTE.sage.map((v) => v * 0.66)),
    colour('Mint cushions and ceramics', PALETTE.mint), colour('Peach cushions and ceramics', PALETTE.peach),
    colour('Shadow in vase and soil', PALETTE.charcoal), colour('Warm door and display lamps', PALETTE.butter), colour('Satin grey utilities', PALETTE.steel),
  ];
  solid(M.STONE, c.left - 0.075, 0.02, c.back - 0.075, c.right + 0.075, 0.18, c.front + 0.075);
  solid(M.WALL, c.left, 0.18, c.back, c.right, c.top, c.front);
  if (b) upperRoof(c, row.h); else hipRoof();
  const ground = b ? [[-1.88045, 1.4793], [1.5492, 1.4794]] : [[-1.5562, 1.3348], [1.506, 1.3348]];
  ground.forEach(([x, w], i) => window('+z', x, 1.155, c.front, w, 1.21, i + 1));
  const side = b ? [-1.4816, 0.2318] : [-1.3302, 0.5122];
  side.forEach((z, i) => window('+x', z, 1.14, c.right, 0.78, 0.98, i + 3));
  if (b) {
    for (const [i, x] of [-1.88045, -0.1375, 1.54925].entries()) window('+z', x, 3.555, c.front, 1.2545, 0.75, i === 1 ? 2 : 3);
    windowPlanter(c);
  }
  entry(c, row.entrance); backDoor(c); canopy(c); loveseat(c);
  plant(c.cx + 0.72, row.entrance.z - 0.04, 0.85);
  plant(c.right - 0.12, c.front + 0.43, 1.05, b ? M.MINT : M.CLAY);
  utilities(c);
  // A small poster on the otherwise blank left wall, fixed clear of its corner.
  box(M.WOOD, c.left - 0.02, 1.23, c.front - 0.57, 0.04, 0.68, 0.45, { uv: 0.8 });
  atlas(M.LABEL, c.left - 0.046, 1.23, c.front - 0.57, 0.40, 0.63, [0.5, 0.25, 0.5, 0.75], '-x');
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld197 point budget exceeded: ${points}`);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
