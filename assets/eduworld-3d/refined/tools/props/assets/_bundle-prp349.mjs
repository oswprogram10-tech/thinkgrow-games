import { allParts, box, cylinder, decal, roundedBox, svgTexture, transform } from '../../kit.mjs';

const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

function strandPoint(y, phase, variant, H) {
  const start = 0.296, end = H - 0.010;
  const omega = variant === 1 ? 13.0 : 9.65;
  const angle = omega * (y - start) + phase;
  const t = (y - start) / (end - start);
  const centerX = variant === 1 ? 0 : 0.14 * Math.sin(Math.PI * t);
  return [centerX + 0.151 * Math.cos(angle), y, 0.151 * Math.sin(angle)];
}

function addStrand(material, phase, variant, H) {
  const rings = 160, sides = 8, tube = 0.0185, start = 0.296, end = H - 0.010;
  const P = [], N = [], U = [], I = [];
  const center = (i) => strandPoint(start + ((end - start) * i) / rings, phase, variant, H);
  for (let i = 0; i <= rings; i++) {
    const p = center(i), before = center(Math.max(0, i - 1)), after = center(Math.min(rings, i + 1));
    const tangent = unit(after.map((v, k) => v - before[k]));
    const y = p[1], omega = variant === 1 ? 13.0 : 9.65, angle = omega * (y - start) + phase;
    let outward = [Math.cos(angle), 0, Math.sin(angle)];
    const projection = tangent.reduce((sum, v, k) => sum + v * outward[k], 0);
    outward = unit(outward.map((v, k) => v - tangent[k] * projection));
    const side = unit(cross(tangent, outward));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const normal = unit(outward.map((v, k) => v * ca + side[k] * sa));
      P.push(...p.map((v, k) => v + normal[k] * tube));
      N.push(...normal); U.push(j / sides, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const startCap = P.length / 3;
  P.push(...center(0)); N.push(...unit(center(1).map((v, k) => center(0)[k] - v))); U.push(0.5, 0);
  const endCap = P.length / 3;
  P.push(...center(rings)); N.push(...unit(center(rings).map((v, k) => v - center(rings - 1)[k]))); U.push(0.5, 1);
  for (let j = 0; j < sides; j++) {
    I.push(startCap, j + 1, j);
    const last = rings * (sides + 1);
    I.push(endCap, last + j, last + j + 1);
  }
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function addCrossRung(y, firstMaterial, secondMaterial, variant, H) {
  const a = strandPoint(y, 0.16, variant, H), b = strandPoint(y, 0.16 + Math.PI, variant, H);
  const mid = a.map((v, k) => (v + b[k]) / 2), delta = b.map((v, k) => v - a[k]);
  const length = Math.hypot(delta[0], delta[2]), angle = Math.atan2(delta[2], delta[0]) * 180 / Math.PI;
  const half = length / 2 + 0.003;
  const left = cylinder(firstMaterial, (a[0] + mid[0]) / 2, y, (a[2] + mid[2]) / 2, 0.0105, half, { axis: 'x', seg: 10, res: 0.24 });
  transform(left, { rotY: -angle, about: [(a[0] + mid[0]) / 2, y, (a[2] + mid[2]) / 2] });
  const right = cylinder(secondMaterial, (mid[0] + b[0]) / 2, y, (mid[2] + b[2]) / 2, 0.0105, half, { axis: 'x', seg: 10, res: 0.24 });
  transform(right, { rotY: -angle, about: [(mid[0] + b[0]) / 2, y, (mid[2] + b[2]) / 2] });
}

function fitHeight(height) {
  const solid = allParts().filter((p) => !p.decal);
  const minY = Math.min(...solid.map((p) => p.box.min[1]));
  const maxY = Math.max(...solid.map((p) => p.box.max[1]));
  const scale = height / (maxY - minY);
  for (const part of allParts()) {
    for (let i = 1; i < part.positions.length; i += 3) part.positions[i] = (part.positions[i] - minY) * scale;
    const min = [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k)));
    part.box = { min, max };
  }
}

export default async function make(row) {
  const variant = row.short.endsWith('-002') ? 2 : 1;
  const H = row.h, base = variant === 1 ? '2a9a9f' : '377950';
  // The original post is metallic (0.48); this non-metallic equivalent keeps it visibly charcoal grey.
  const materials = [
    { name: 'Original painted base', color: [...rgb(base), 1] },
    { name: 'Teal DNA strand', color: [...rgb('2a9a9f'), 1] },
    { name: 'Orange DNA strand', color: [...rgb('d46023'), 1] },
    { name: 'Darkened original steel', color: [...rgb('2c363f'), 1] },
    { name: 'Rung amber', color: [...rgb('e5951c'), 1] },
    { name: 'Rung blue', color: [...rgb('1758a1'), 1] },
    { name: 'Rung red', color: [...rgb('cc271e'), 1] },
    { name: 'Rung green', color: [...rgb('377950'), 1] },
    { name: 'Printed label', texture: 0 },
  ];

  roundedBox(0, 0, 0.07538 / 2, 0, row.w, 0.07538, row.d, 0.014, { seg: 2, res: 0.22 });
  // Four recessed-looking fasteners preserve the colored slab while giving its corners a finished scale detail.
  for (const x of [-0.285, 0.285]) for (const z of [-0.218, 0.218]) {
    cylinder(3, x, 0.0715, z, 0.010, 0.00776, { axis: 'y', seg: 10, res: 0.1 });
    box(3, x, 0.07525, z, 0.010, 0.00022, 0.0018, { res: 0 });
    box(3, x, 0.07525, z, 0.0018, 0.00022, 0.010, { res: 0 });
  }

  const postBottom = 0.07538, postTop = variant === 1 ? 1.43231 : 1.44701;
  cylinder(3, 0, (postBottom + postTop) / 2, 0, 0.03769, postTop - postBottom, { axis: 'y', seg: 16, res: 0.32 });
  cylinder(3, 0, 0.0845, 0, 0.046, 0.018, { axis: 'y', seg: 16, res: 0.08 });
  cylinder(3, 0, 0.095, 0, 0.042, 0.004, { axis: 'y', seg: 16, res: 0.05 });
  cylinder(3, 0, postTop - 0.012, 0, 0.041, 0.006, { axis: 'y', seg: 12, res: 0.04 });

  addStrand(1, 0.16, variant, H);
  addStrand(2, 0.16 + Math.PI, variant, H);
  const rungYs = variant === 1
    ? [0.323, 0.444, 0.565, 0.685, 0.805, 0.928, 1.047, 1.169, 1.289, 1.409]
    : [0.323, 0.483, 0.643, 0.803, 0.963, 1.103, 1.243, 1.403];
  rungYs.forEach((y, i) => {
    const first = i % 2 === 0 ? 5 : 7;
    const second = i % 2 === 0 ? 4 : 6;
    addCrossRung(y, first, second, variant, H);
  });

  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96" viewBox="0 0 512 96"><rect x="3" y="3" width="506" height="90" rx="16" fill="#244c50"/><rect x="9" y="9" width="494" height="78" rx="12" fill="none" stroke="#e5951c" stroke-width="4"/><text x="256" y="63" text-anchor="middle" font-family="sans-serif" font-size="42" font-weight="bold" fill="#fff4d2">DNA 이중 나선</text></svg>`;
  const textures = [await svgTexture(labelSvg, 256, 48)];
  decal(8, 0, 0.038, row.d / 2 + 0.0002, 0.340, 0.043, '+z');

  fitHeight(H);
  return { materials, textures, bake: { strength: 0.02 } };
}
