// PRP102: the catalog's stepped corner cabinets and open-front storage trunks.
// Both families retain +z access, their original footprints, and their variant-specific divisions.
import { roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { M, CELLS, materialsFor } from './_bundle-prp102-materials.mjs';

const small = { seg: 1, res: 2, uv: 0.3 };
const slab = { seg: 1, res: 0.58, uv: 0.9 };
const rb = (m, x, y, z, w, h, d, r = 0.004, opts = small) =>
  roundedBox(m, x, y, z, w, h, d, r, opts);

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, cw, ch] = CELLS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * ch : u + n * cw) / 512);
  return p;
}

function screw(x, y, z, facing = '+z', size = 0.009) {
  print('screw', x, y, z, size, size, facing);
}

function plate(key, x, y, z, w = 0.19, h = 0.047) {
  rb(M.metal, x, y, z, w + 0.012, h + 0.012, 0.006, 0.005);
  print(key, x, y, z + 0.0036, w, h);
}

function handle(x, y, z, length = 0.14) {
  // A compact two-post pull keeps the original vertical hardware silhouette.
  for (const sy of [-1, 1]) {
    rb(M.metal, x, y + sy * length / 2, z + 0.002, 0.018, 0.018, 0.006, 0.002);
    screw(x, y + sy * (length / 2 + 0.006), z + 0.006, '+z', 0.007);
  }
  rb(M.accent, x, y, z + 0.021, 0.017, length + 0.014, 0.013, 0.004);
}

function hinge(x, y, z) {
  rb(M.metal, x, y, z, 0.026, 0.041, 0.006, 0.002);
  for (const sy of [-1, 1]) screw(x - 0.009, y + sy * 0.014, z + 0.0036, '+z', 0.007);
}

function feet(x0, x1, z0, z1, h = 0.024) {
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, z1 - 0.05]) {
    rb(M.rubber, x, h / 2, z, 0.047, h, 0.047, 0.006);
  }
}

// The kit's cylinder currently ignores its documented `inner` option. Keep hollow paper rolls local.
function paperTube(x, y, z, radius, inner, h) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 10;
  const rings = [
    [radius, -h / 2, 1, 0], [radius, h / 2, 1, 0],
    [radius, h / 2, 0, 1], [inner, h / 2, 0, 1],
    [inner, h / 2, -1, 0], [inner, -h / 2, -1, 0],
    [inner, -h / 2, 0, -1], [radius, -h / 2, 0, -1],
  ];
  for (const [r, yy, nr, ny] of rings) for (let n = 0; n <= seg; n++) {
    const angle = n / seg * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
    positions.push(x + c * r, y + yy, z + s * r);
    normals.push(c * nr, ny, s * nr); uvs.push(n / seg, (yy + h / 2) / h);
  }
  for (let ring = 0; ring < 8; ring += 2) for (let n = 0; n < seg; n++) {
    const a = ring * (seg + 1) + n, b = a + 1, c = b + seg + 1, d = a + seg + 1;
    indices.push(a, c, b, a, d, c);
  }
  allParts().push({ material: M.edge, positions, normals, uvs, indices,
    box: { min: [x - radius, y - h / 2, z - radius], max: [x + radius, y + h / 2, z + radius] } });
}

function cabinet({ w: W, d: D, h: H }, variant) {
  // Ratios come from the source: a wide shallow left cupboard beside a narrow deep right cupboard.
  // The back notch and the .13 m front setback are part of the source silhouette.
  const modules = [
    { x0: -W / 2, x1: W * 0.16055, z0: -D * 0.02116, z1: D * 0.42428, door: D / 2 - 0.031, label: 'supplies' },
    { x0: W * 0.13303, x1: W / 2, z0: -D / 2, z1: D * 0.27951, door: D * 0.31236, label: 'ready' },
  ];
  const t = 0.029, bottom = 0.024, top = H - 0.034;
  for (const a of modules) {
    const w = a.x1 - a.x0, d = a.z1 - a.z0, x = (a.x0 + a.x1) / 2, z = (a.z0 + a.z1) / 2;
    feet(a.x0, a.x1, a.z0, a.z1, bottom);
    rb(M.wood, x, H - 0.017, z, w, 0.034, d, 0.011, slab);
    rb(M.wood, x, bottom + 0.022, z, w, 0.044, d, 0.009, slab);
    for (const sx of [-1, 1]) {
      rb(M.wood, x + sx * (w - t) / 2, (bottom + top) / 2, z, t - 0.004, top - bottom, d, 0.008, slab);
    }
    rb(M.wood, x, (bottom + top) / 2, a.z0 + 0.019, w - t, top - bottom, 0.022, 0.005, slab);
    // Real shelf count: one, two, or three internal shelves in each variant.
    const shelfCount = variant + 1;
    for (let j = 1; j <= shelfCount; j++) {
      const y = bottom + (top - bottom) * j / (shelfCount + 1);
      rb(M.edge, x, y, z, w - t * 2, 0.021, d - t, 0.005, { ...small, res: 0.35 });
    }
    // A slightly inset panel surrounded by softly rounded stiles, with a quiet lower kick strip.
    const doorW = w - 0.026, doorH = H - 0.098, doorY = H / 2 + 0.005;
    const face = a.door;
    rb(M.paint, x, doorY, face - 0.016, doorW, doorH, 0.032, 0.012, slab);
    rb(M.paint, x, doorY + 0.01, face + 0.001, doorW - 0.057, doorH - 0.068, 0.005, 0.002, small);
    rb(M.edge, x, bottom + 0.045, face - 0.001, doorW - 0.015, 0.022, 0.006, 0.003);
    const hx = a.x1 - 0.09;
    handle(hx, H * 0.51, face);
    for (const y of [H * 0.23, H * 0.79]) {
      // The return leaf physically connects the surface knuckle to the recessed carcass.
      rb(M.metal, a.x0 + 0.018, y, (a.z1 + face) / 2, 0.012, 0.041, face - a.z1 + 0.018, 0.003);
      hinge(a.x0 + 0.026, y, face + 0.001);
    }
    cylinder(M.metal, hx, H * 0.38, face + 0.006, 0.013, 0.006, { axis: 'z', seg: 10, res: 1 });
    print('key', hx, H * 0.38, face + 0.0095, 0.021, 0.021);
    const labelW = Math.min(0.19, doorW * 0.68);
    plate(a.label, x, H * 0.86, face + 0.007, labelW, labelW / 4);
    print('n' + (variant + 1), a.x0 + 0.065, H * 0.65, face + 0.004, 0.044, 0.044);
    print('vents', x, H * 0.18, face + 0.004, Math.min(0.17, doorW * 0.6), 0.056);
    // Two tiny inspection marks reinforce the joinery without changing the clean panel colour.
    print('screw', x - doorW * 0.31, H * 0.28, face + 0.004, 0.009, 0.009);
    print('screw', x + doorW * 0.31, H * 0.28, face + 0.004, 0.009, 0.009);
    // Back service panel, cabinet joinery and shelf-level fasteners also finish the unseen sides.
    rb(M.wood, x, H * 0.49, a.z0 + 0.0045, w - 0.068, H - 0.17, 0.007, 0.003, { ...small, res: 0.35, uv: 0.9 });
    for (const sx of [-1, 1]) for (const y of [0.12, H - 0.12]) {
      screw(x + sx * (w / 2 - 0.055), y, a.z0 + 0.0004, '-z');
    }
    print('care', x, H * 0.18, a.z0 + 0.0004, Math.min(0.16, w * 0.5), 0.048, '-z');
  }
}

function basket(x, y, z, w, h, d, key) {
  const cloth = { ...small, uv: 0.21 };
  // A low, open-front caddy keeps the contents visible while using a light frame.
  rb(M.fabric, x, y + 0.007, z, w - 0.012, 0.014, d - 0.012, 0.004, cloth);
  rb(M.fabric, x, y + h / 2, z - d / 2 + 0.006, w, h, 0.012, 0.004, cloth);
  rb(M.fabric, x - w / 2 + 0.006, y + h / 2, z, 0.012, h, d - 0.016, 0.004, cloth);
  rb(M.fabric, x + w / 2 - 0.006, y + h / 2, z, 0.012, h, d - 0.016, 0.004, cloth);
  rb(M.accent, x, y + h * 0.72, z + d / 2 + 0.003, 0.067, 0.015, 0.009, 0.004);
  print(key, x, y + h * 0.35, z + d / 2 + 0.001, Math.min(0.14, w * 0.65), Math.min(0.14, w * 0.65) / 4);
  const floor = y + 0.014;
  if (key === 'blocks') {
    // Four rounded wooden learning blocks, supported by the basket floor and one another.
    const s = Math.min(0.07, w * 0.26);
    rb(M.wood, x - s * 0.5, floor + s / 2, z, s, s, s, 0.006);
    rb(M.paint, x + s * 0.5, floor + s / 2, z, s, s, s, 0.006);
    rb(M.accent, x, floor + s * 1.5, z, s, s, s, 0.006);
    rb(M.edge, x, floor + s * 2.5, z, s, s, s, 0.006);
  } else if (key === 'puzzle') {
    // Three puzzle folders stand on their bottom edges, exposing their short printed spines.
    for (let i = 0; i < 3; i++) {
      const bx = x - 0.035 + i * 0.034, bh = h + 0.015 - (i % 2) * 0.024;
      rb(i % 2 ? M.paint : M.accent, bx, floor + bh / 2, z + 0.018, 0.027, bh, d * 0.64, 0.004);
      print('book', bx, floor + bh * 0.6, z + 0.018 + d * 0.32 + 0.0005, 0.022, 0.065);
    }
  } else if (key === 'art') {
    // One rolled activity sheet rests on the bottom of the art caddy.
    paperTube(x, floor + (h + 0.028) / 2, z, 0.021, 0.014, h + 0.028);
    cylinder(M.accent, x, floor + h * 0.65, z, 0.022, 0.012, { seg: 6, res: 1 });
  }
}

function trunk({ w: W, d: D, h: H }, variant) {
  const bodyW = W * 0.9, bodyD = D * 0.89, base = 0.018, top = H - 0.072;
  const side = 0.03, z = -D * 0.012;
  feet(-bodyW / 2, bodyW / 2, z - bodyD / 2, z + bodyD / 2, base);
  rb(M.wood, 0, base + 0.021, z, bodyW, 0.042, bodyD, 0.009, slab);
  rb(M.wood, 0, base + 0.044, z, bodyW - side, 0.008, bodyD - 0.018, 0.003, small);
  for (const sx of [-1, 1]) {
    rb(M.wood, sx * (bodyW - side) / 2, (base + top) / 2, z, side, top - base, bodyD, 0.009, slab);
    // Side carry handles, attached to timber blocks, define the catalog width exactly.
    rb(M.wood, sx * (bodyW / 2 + 0.009), H * 0.46, z, 0.022, 0.186, 0.07, 0.008);
    for (const sy of [-1, 1]) {
      rb(M.metal, sx * (bodyW / 2 + 0.025), H * 0.46 + sy * 0.064, z, 0.034, 0.023, 0.036, 0.005);
    }
    rb(M.accent, sx * (W / 2 - 0.009), H * 0.46, z, 0.018, 0.148, 0.024, 0.007);
  }
  rb(M.wood, 0, (base + top) / 2, z - bodyD / 2 + 0.012, bodyW - side, top - base, 0.024, 0.007, slab);
  // The source has an open +z bay under a closed lid. Keep the broad opening visible.
  const front = z + bodyD / 2;
  rb(M.wood, 0, top - 0.028, front - 0.014, bodyW - side, 0.056, 0.028, 0.008, slab);
  rb(M.wood, 0, base + 0.035, front + 0.001, bodyW - side, 0.025, 0.009, 0.003);
  rb(M.wood, 0, top + 0.004, z, W * 0.94, 0.009, D * 0.95, 0.004, slab);
  rb(M.wood, 0, H - 0.034, 0, W * 0.947, 0.068, D, 0.018, slab);
  // Slim edge band, lid seam and metal safety hinges at the back.
  rb(M.wood, 0, H - 0.053, D / 2 - 0.004, W * 0.91, 0.014, 0.007, 0.003);
  for (const x of [-bodyW * 0.3, bodyW * 0.3]) {
    rb(M.metal, x, top - 0.003, z - bodyD / 2 - 0.003, 0.072, 0.055, 0.009, 0.004);
    cylinder(M.metal, x, top + 0.012, z - bodyD / 2 - 0.008, 0.008, 0.082, { axis: 'x', seg: 8, res: 1 });
    for (const sx of [-1, 1]) screw(x + sx * 0.022, top - 0.014, z - bodyD / 2 - 0.008, '-z');
  }
  // One / two / three hasps match the source variants. Each remains attached to the upper apron.
  const hasps = variant + 1;
  for (let n = 0; n < hasps; n++) {
    const x = (n - (hasps - 1) / 2) * bodyW * 0.19;
    rb(M.metal, x, top - 0.043, front + 0.005, 0.033, 0.105, 0.011, 0.006);
    rb(M.accent, x, top - 0.079, front + 0.015, 0.025, 0.032, 0.009, 0.004);
    print('key', x, top - 0.079, front + 0.02, 0.018, 0.021);
    screw(x, top - 0.004, front + 0.013, '+z', 0.008);
  }
  // Short removable dividers preserve the open bay while making the variants useful and distinct.
  if (variant) for (let n = 1; n <= variant; n++) {
    const x = -bodyW * 0.4 + bodyW * 0.8 * n / (variant + 1);
     rb(M.wood, x, base + 0.18, z - 0.018, 0.015, 0.27, bodyD * 0.77, 0.004, small);
  }
  if (variant === 0) {
    basket(-bodyW * 0.23, base + 0.049, 0.015, bodyW * 0.33, 0.19, bodyD * 0.68, 'blocks');
    for (const [i, m] of [M.paint, M.accent, M.edge].entries()) {
      rb(m, bodyW * 0.23 + (i % 2) * 0.011, base + 0.067 + i * 0.043, 0.015, bodyW * 0.31, 0.039, bodyD * 0.59, 0.006);
    }
    print('games', bodyW * 0.23, base + 0.11, 0.015 + bodyD * 0.295 + 0.001, bodyW * 0.22, bodyW * 0.055);
  } else {
    const count = variant + 1, bayW = bodyW * 0.8 / count;
    for (let n = 0; n < count; n++) {
      const x = -bodyW * 0.4 + bayW * (n + 0.5);
      basket(x, base + 0.049, 0.017, bayW - 0.025, 0.18 + (n % 2) * 0.025, bodyD * 0.69, ['blocks', 'puzzle', 'art'][n]);
    }
  }
  // Front-facing ID cards remain readable, and all geometry stays inside the exact catalog box.
  plate('tidy', -bodyW * 0.29, top - 0.028, front + 0.003, 0.15, 0.0375);
  print('n' + (variant + 1), bodyW * 0.39, top - 0.028, front + 0.001, 0.032, 0.032);
  for (const sx of [-1, 1]) {
    rb(M.paint, sx * (bodyW / 2 - 0.024), base + 0.08, front + 0.002, 0.043, 0.099, 0.008, 0.005);
    for (const y of [base + 0.048, top - 0.02]) screw(sx * (bodyW / 2 - 0.015), y, front + 0.003, '+z', 0.009);
  }
  print('care', 0, H * 0.3, z - bodyD / 2 - 0.001, 0.16, 0.05, '-z');
}

function fitCatalog(row) {
  const parts = allParts(), solid = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...solid.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...solid.map((p) => p.box.max[k])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  const map = (p) => [0, 1, 2].map((k) => (p[k] - center[k]) * scale[k]);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const q = map(p.positions.slice(i, i + 3));
      p.positions[i] = q[0]; p.positions[i + 1] = q[1]; p.positions[i + 2] = q[2];
    }
    const a = map(p.box.min), b = map(p.box.max);
    p.box = { min: a, max: b };
  }
}

export default async function make(row) {
  // --asset sets row.variant to zero; source short IDs are authoritative for these families.
  const variant = Number(row.short.match(/-(\d{3})-v1$/)?.[1] ?? 1) - 1;
  if (row.short.includes('corner-cabinet')) cabinet(row, variant);
  else if (row.short.includes('storage-trunk')) trunk(row, variant);
  else throw new Error(`PRP102 does not contain ${row.short}`);
  fitCatalog(row);
  return materialsFor(variant);
}
