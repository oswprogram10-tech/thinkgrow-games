// Wooden inclined-plane bead experiment tables. Geometry and lesson markings retain the
// original +z-facing layout; the two catalog variants keep their individually sampled colours.
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const M = { ivory: 0, trim: 1, wood: 2, rail: 3, support: 4, frame: 5, rubber: 6, red: 7, blue: 8, label: 9, grain: 10 };
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const smooth = { seg: 1, res: 0.18, uv: 0.6 };
const theta = Math.atan2(0.2689, 0.7808) * 180 / Math.PI;
const radians = theta * Math.PI / 180;
const ramp = { x: -0.01735, y: 0.3817, length: 0.8258, thick: 0.039 };

function b(mat, x, y, z, w, h, d, r = 0.004, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { ...smooth, ...options });
}

function tilted(mat, x, y, z, w, h, d, r = 0.003, options = {}) {
  const part = b(mat, x, y, z, w, h, d, r, options);
  transform(part, { rotZ: theta, about: [x, y, z] });
  return part;
}

function bead(mat, cx, cy, cz, rx, ry, rz) {
  const rings = 8, around = 12, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / rings;
    const ring = Math.cos(phi), yy = Math.sin(phi);
    for (let i = 0; i <= around; i++) {
      const a = 2 * Math.PI * i / around, xx = ring * Math.cos(a), zz = ring * Math.sin(a);
      positions.push(cx + rx * xx, cy + ry * yy, cz + rz * zz);
      const n = [xx / rx, yy / ry, zz / rz], l = Math.hypot(...n);
      normals.push(n[0] / l, n[1] / l, n[2] / l);
      uvs.push(i / around, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, c = a + around + 1;
    // Outward winding keeps the complete bead visible with the game's back-face culling.
    indices.push(a, c + 1, a + 1, a, c, c + 1);
  }
  const part = { material: mat, positions, normals, uvs, indices };
  part.box = { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] };
  allParts().push(part);
  return part;
}

function screw(mat, x, y, z, axis = 'y', radius = 0.006, length = 0.003) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 8, res: 0.2 });
}

function makeLabelSvg(variant, trim) {
  const text = variant === 0 ? '경사면 실험 · 단일' : '경사면 실험 · 마찰';
  const rgb = trim.map((v) => Math.round(v)).join(',');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="64"><rect x="3" y="3" width="506" height="58" rx="12" fill="#ffefbc" stroke="rgb(${rgb})" stroke-width="6"/><path d="M23 14v36" stroke="rgb(${rgb})" stroke-width="7" stroke-linecap="round"/><text x="275" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="34" font-weight="bold" fill="#091220">${text}</text></svg>`;
}

export default async function make(row) {
  const variant = row.short?.endsWith('002') ? 1 : 0;
  // These are the original GLB vertex colours, sampled independently from each bundle model.
  const trim = variant ? [55, 121, 80] : [42, 154, 159];
  const track = variant ? [55, 121, 80] : [149, 80, 32];
  const rail = variant ? [229, 149, 28] : [212, 96, 35];
  const cream = [255, 239, 188];
  const frame = [9, 18, 32].map((v) => v * (1 - 0.48));
  const support = [85, 104, 121].map((v) => v * (1 - 0.48));
  const rubber = [10, 14, 17];

  // Thick table fascia and its very thin ivory top face reproduce the source's layered top.
  b(M.trim, 0, (0.1453 + 0.2017) / 2, 0, row.w, 0.2017 - 0.1453, row.d, 0.009, { res: 0.7 });
  b(M.ivory, 0, (0.2017 + 0.2127) / 2, 0, row.w, 0.011, row.d, 0.003, { res: 0.8 });

  // Four short dark legs, each still visibly separate from its broad rubber foot.
  const legX = 0.4728, legZ = 0.2343;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b(M.frame, sx * legX, (0.035 + 0.147) / 2, sz * legZ, 0.039, 0.112, 0.039, 0.006, { res: 0.3 });
    b(M.rubber, sx * 0.473, 0.024, sz * 0.234, 0.074, 0.048, 0.074, 0.009, { res: 0.5 });
  }

  // The low-end cross stop and the original upright steel plate(s) at the high end.
  b(M.trim, -0.42505, (0.2256 + 0.2950) / 2, 0, 0.0607, 0.0694, 0.4684, 0.006, { res: 0.25 });
  const supportZ = variant ? [-0.1125, 0.1125] : [0];
  for (const z of supportZ) b(M.support, 0.3735, (0.213 + 0.516) / 2, z, 0.039, 0.303, 0.139, 0.004, { res: 0.12 });

  // The source plank is a 19-degree, 0.826 m board. Its dimensions and centre follow its
  // original eight corners, with the two double-track lanes kept distinct in z.
  const lanes = variant
    ? [{ z: -0.11275, d: 0.1735, mat: M.wood }, { z: 0.11275, d: 0.1735, mat: M.trim }]
    : [{ z: 0, d: 0.2082, mat: M.wood }];
  for (const lane of lanes) {
    tilted(lane.mat, ramp.x, ramp.y, lane.z, ramp.length, ramp.thick, lane.d, 0.004, { res: 0.095 });
    if (lane.mat === M.wood) {
      // Fine, subdued grain strokes enrich the original warm wood without shifting its hue.
      for (const dz of [-0.035, 0.037]) {
        const z = lane.z + dz, y = ramp.y + Math.cos(radians) * (ramp.thick / 2) + 0.0007;
        const grain = decal(M.grain, ramp.x, y, z, 0.49, 0.0032, 'up');
        transform(grain, { rotZ: theta, about: [ramp.x, y, z] });
      }
    }
    // Raised side guides are the original orange / amber strips, not a colour swap.
    const edge = lane.d / 2 - 0.00435;
    for (const side of [-1, 1]) {
      const nx = ramp.x - Math.sin(radians) * (ramp.thick / 2);
      const ny = ramp.y + Math.cos(radians) * (ramp.thick / 2);
      tilted(M.rail, nx, ny, lane.z + side * edge, 0.825, 0.015, 0.0139, 0.003, { res: 0.12 });
    }
  }

  // Original loose wooden balls (their centres, sizes and lane assignment are retained).
  if (!variant) bead(M.red, 0.1388, 0.50055, 0, 0.0482, 0.04945, 0.0482);
  else {
    bead(M.red, 0.1388, 0.50055, -0.11275, 0.0482, 0.04945, 0.0482);
    bead(M.blue, -0.07135, 0.4275, 0.11275, 0.0482, 0.0496, 0.0482);
    // Eleven transverse dark lesson marks on the green lane: original x/y sequence and spacing.
    for (let i = 0; i < 11; i++) {
      const x = -0.291 + i * 0.05465;
      const y = 0.3155 + (x + 0.291) * 0.3437;
      tilted(M.frame, x, y, 0.113, 0.0062, 0.0022, 0.122, 0.0007, { res: 0.4 });
    }
  }

  // Small rounded hardware: tabletop fasteners, stop screws, and the exposed support pivot.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(M.support, sx * 0.486, 0.2142, sz * 0.246, 'y', 0.006, 0.002);
  for (const x of [-0.444, -0.406]) screw(M.support, x, 0.2603, 0.236, 'z', 0.0055, 0.004);
  for (const z of supportZ) {
    screw(M.support, 0.3735, 0.489, z + Math.sign(z || 1) * 0.073, 'z', 0.008, 0.005);
    screw(M.support, 0.3735, 0.463, z + Math.sign(z || 1) * 0.073, 'z', 0.005, 0.005);
  }
  for (const lane of lanes) for (const x of [-0.355, 0.315]) {
    const lineY = ramp.y + Math.tan(radians) * (x - ramp.x) + Math.cos(radians) * (ramp.thick / 2);
    for (const side of [-1, 1]) {
      const z = lane.z + side * (lane.d / 2 + 0.002);
      screw(M.support, x, lineY, z, 'z', 0.0045, 0.003);
    }
  }

  // A restrained Korean face label sits on the table fascia, clear of the experimental lane.
  decal(M.label, 0, 0.1735, row.d / 2 + 0.00035, 0.42, 0.046, '+z');
  const label = await drawing(makeLabelSvg(variant, trim), 256, 32);
  const materials = [
    { name: 'Ivory test-table surface', color: rgba(cream) },
    { name: variant ? 'Original deep green lane and fascia' : 'Original turquoise fascia', color: rgba(trim) },
    { name: 'Original warm brown wood', color: rgba([149, 80, 32]) },
    { name: variant ? 'Original amber lane rails' : 'Original orange wood guides', color: rgba(rail) },
    { name: 'Steel support, metallic tint compensated', color: rgba(support) },
    { name: 'Dark metal legs and lesson marks', color: rgba(frame) },
    { name: 'Dark rubber feet', color: rgba(rubber) },
    { name: 'Original red experiment bead', color: rgba([204, 39, 30]) },
    { name: 'Original blue experiment bead', color: rgba([23, 88, 161]) },
    { name: 'Small Korean experiment label', texture: 0 },
    { name: 'Fine darker wood grain', color: rgba([139, 72, 29]) },
  ];
  return { materials, textures: [label], bake: { strength: 0.12 } };
}
