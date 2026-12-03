import { allParts, box, roundedBox, cylinder, transform } from '../../kit.mjs';

const pivot = [0, 1.021, 0];
const pitch = 26.565;
const cPitch = Math.cos(pitch * Math.PI / 180);
const sPitch = Math.sin(pitch * Math.PI / 180);

function topSurface(part) {
  transform(part, { rotX: pitch, about: pivot });
  return part;
}

function reversePage(material, cx, width, depth) {
  const local = [
    [cx - width / 2, pivot[1] + 0.018, -depth / 2],
    [cx + width / 2, pivot[1] + 0.018, -depth / 2],
    [cx + width / 2, pivot[1] + 0.018, depth / 2],
    [cx - width / 2, pivot[1] + 0.018, depth / 2],
  ];
  const positions = local.flatMap(([x, y, z]) => [x, pivot[1] + (y - pivot[1]) * cPitch - z * sPitch, (y - pivot[1]) * sPitch + z * cPitch]);
  const normal = [0, -cPitch, -sPitch];
  const ys = positions.filter((_, i) => i % 3 === 1), zs = positions.filter((_, i) => i % 3 === 2);
  const part = { material, positions, normals: [...normal, ...normal, ...normal, ...normal], uvs: [0, 0, 1, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3], box: { min: [cx - width / 2, Math.min(...ys), Math.min(...zs)], max: [cx + width / 2, Math.max(...ys), Math.max(...zs)] } };
  allParts().push(part);
}

function cone(material, cx, baseY, cz, radius, height, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.cos(a), z = Math.sin(a), len = Math.hypot(height, radius);
    positions.push(cx + radius * x, baseY, cz + radius * z);
    normals.push((height * x) / len, radius / len, (height * z) / len);
    uvs.push(i / seg, 0);
  }
  const tip = positions.length / 3;
  positions.push(cx, baseY + height, cz);
  normals.push(0, 1, 0);
  uvs.push(0.5, 1);
  for (let i = 0; i < seg; i++) indices.push(i, i + 1, tip);
  const cap = positions.length / 3;
  positions.push(cx, baseY, cz);
  normals.push(0, -1, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i < seg; i++) indices.push(cap, i + 1, i);
  const part = { material, positions, normals, uvs, indices,
    box: { min: [cx - radius, baseY, cz - radius], max: [cx + radius, baseY + height, cz + radius] } };
  // Register this small custom mesh with the shared kit so it receives the same bake and export.
  allParts().push(part);
}

export default async function make(row) {
  const wood = 0, brass = 1, page = 2, spine = 3, ink = 4, blue = 5;
  const materials = [
    { name: 'original oak', color: [0.147, 0.058, 0.019, 1] },
    // The source brass material was 45% metallic; reduce its base colour for the non-metallic output.
    { name: 'warm brass', color: [0.550, 0.330, 0.026, 1] },
    { name: 'ivory pages', color: [0.922, 0.880, 0.761, 1] },
    { name: 'oxblood binding', color: [0.332, 0.009, 0.010, 1] },
    { name: 'deep blue ink', color: [0.019, 0.042, 0.089, 1] },
    { name: 'blue emblem', color: [0.021, 0.168, 0.604, 1] },
  ];
  const rbox = (mat, x, y, z, w, h, d, r = 0.008, opts = {}) =>
    roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.24, ...opts });

  // Four braced feet and their rounded brass shoes retain the original wide, low stance.
  cylinder(wood, 0, 0.102, 0, 0.13, 0.116, { seg: 16, bevel: 0.008, res: 0.08 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const angle = -Math.atan2(sz * 0.285, sx * 0.41) * 180 / Math.PI;
    const leg = rbox(wood, 0.29, 0.061, 0, 0.42, 0.052, 0.054, 0.013, { res: 0.25 });
    transform(leg, { rotY: angle });
    rbox(brass, sx * 0.41, 0.02, sz * 0.285, 0.08, 0.04, 0.08, 0.014, { res: 0.2 });
  }

  // Solid central column, original three adjustment bands, and the lower swivel hub.
  cylinder(wood, 0, 0.214, 0, 0.083, 0.112, { seg: 18, bevel: 0.006, res: 0.08 });
  for (const [y, h] of [[0.435, 0.25], [0.705, 0.23], [0.885, 0.07]])
    cylinder(wood, 0, y, 0, 0.083, h, { seg: 18, bevel: 0.006, res: 0.08 });
  for (const y of [0.295, 0.575, 0.835])
    cylinder(brass, 0, y, 0, 0.098, 0.03, { seg: 20, bevel: 0.004, res: 0.05 });
  cylinder(wood, 0, 0.945, 0, 0.137, 0.05, { seg: 20, bevel: 0.008, res: 0.06 });
  cylinder(brass, 0, 0.973, 0, 0.103, 0.012, { seg: 20, bevel: 0.003, res: 0.05 });

  // A small front-facing adjustment screw and its inset are kept close to the post.
  cylinder(brass, 0, 0.706, 0.087, 0.025, 0.018, { axis: 'z', seg: 12, bevel: 0.003, res: 0.04 });
  cylinder(wood, 0, 0.706, 0.098, 0.008, 0.004, { axis: 'z', seg: 10, res: 0.04 });

  // Tilted oak reading board. Its printed reading surface remains oak; the ivory leaves are on the reverse.
  topSurface(rbox(wood, 0, pivot[1], 0, 0.80, 0.03, 0.40, 0.012, { res: 0.28 }));
  topSurface(rbox(wood, 0, pivot[1] - 0.014, -0.172, 0.80, 0.022, 0.026, 0.008, { res: 0.24 }));
  topSurface(rbox(brass, 0, pivot[1] + 0.020, 0.20, 0.78, 0.06, 0.032, 0.01, { res: 0.24 }));

  // The open book keeps its warm ivory leaves, separate halves, red centre binding, and exact five-rule lesson mark.
  for (const x of [-0.19, 0.19]) {
    reversePage(page, x, 0.34, 0.36);
    // Fine ivory page edges remain distinct at the near leaf edge.
    topSurface(box(page, x, pivot[1] - 0.021, 0.145, 0.325, 0.0012, 0.008));
    topSurface(box(page, x, pivot[1] - 0.023, 0.145, 0.316, 0.0012, 0.006));
  }
  topSurface(rbox(spine, 0, pivot[1] + 0.023, 0, 0.04, 0.014, 0.385, 0.005, { res: 0.20 }));
  for (const z of [-0.12, -0.06, 0, 0.06, 0.12]) {
    const rule = rbox(ink, 0.195, pivot[1] + 0.023, z, 0.25, 0.012, 0.006, 0.002, { res: 0.16 });
    topSurface(rule);
  }

  // Original small blue-and-brass reading emblem, kept on the left page.
  topSurface(cylinder(blue, -0.19, pivot[1] + 0.019, 0, 0.09, 0.004, { seg: 24, bevel: 0.002, res: 0.04 }));
  topSurface(cylinder(brass, -0.19, pivot[1] + 0.023, 0, 0.045, 0.008, { seg: 20, bevel: 0.002, res: 0.04 }));
  topSurface(cylinder(blue, -0.19, pivot[1] + 0.028, 0, 0.031, 0.006, { seg: 20, bevel: 0.002, res: 0.04 }));
  topSurface(cylinder(brass, -0.19, pivot[1] + 0.032, 0, 0.009, 0.004, { seg: 12, res: 0.04 }));

  // Rounded brass stop fasteners, slightly proud of the front rail to avoid z-fighting.
  for (const x of [-0.345, 0.345])
    topSurface(cylinder(brass, x, pivot[1] + 0.050, 0.199, 0.012, 0.006, { seg: 12, bevel: 0.002, res: 0.03 }));

  // The upright pencil/bookstop at the back keeps the original 1.25 m top point and wood/gold colours.
  cone(wood, 0, 1.06, -0.207, 0.052, 0.15, 14);
  cone(brass, 0, 1.21, -0.207, 0.027, 0.04, 14);

  // Restore the catalog footprint from the exact original shoe bounds if values are ever adjusted.
  // Dimensions are intentionally expressed in catalog metres; these outer shoes set x=±0.45, z=±0.325, y=0.
  return { materials, textures: [], bake: { strength: 0.12 } };
}
