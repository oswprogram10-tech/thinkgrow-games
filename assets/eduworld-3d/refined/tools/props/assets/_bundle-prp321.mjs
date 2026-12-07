// All three lever experiments retain their own source colors and teaching geometry.
// The shared refinements add real workshop hardware without changing the lesson.
import { allParts, roundedBox, cylinder, decal, transform, box } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { loadGlb, components, bounds, SOURCE_DIR } from './_bundle-prp321-source.mjs';

const UNIT = { seg: 1, res: 10, uv: 0.35 };
const WHITE = [1, 1, 1, 1];
const INDEX = {
  '001': { legs: [8, 9, 10, 11], pivot: 12, beam: [7], weights: [14, 16], cords: [13, 15], title: 0 },
  '002': { legs: [8, 9, 10, 11], pivot: 13, beam: [7], weights: [24, 26], cords: [23, 25], title: 1 },
  '003': { legs: [9, 10, 11, 12], pivot: 13, beam: [7, 8], weights: [15], cords: [14], title: 2 },
};

function copyPart(source, material) {
  const p = { material, positions: [...source.positions], normals: [...source.normals],
    uvs: source.positions.flatMap((_, i) => i % 3 === 0 ? [source.positions[i] / 0.4, source.positions[i + 1] / 0.4] : []),
    indices: [...source.indices], box: { min: [...source.box.min], max: [...source.box.max] } };
  allParts().push(p); return p;
}

// Only the truly rectangular source components are rounded. The triangular
// fulcrum, original lesson ticks, suspension lines and force arrow stay exact.
function roundedSource(source, material, radius = 0.003) {
  const b = source.box;
  return roundedBox(material, ...b.center, ...b.size, radius, UNIT);
}

function roundedBeam(source, material) {
  // The long-axis normal is read from this original beam, not inferred from
  // another variant. Keep both original ends, slope, depth and bounding box.
  let axis = [1, 0, 0];
  for (let i = 0; i < source.normals.length; i += 3) {
    if (source.normals[i] > 0.8 && Math.abs(source.normals[i + 2]) < 0.001) {
      axis = source.normals.slice(i, i + 3); break;
    }
  }
  const angle = Math.atan2(axis[1], axis[0]), c = Math.cos(angle), s = Math.sin(angle);
  const local = [];
  for (let i = 0; i < source.positions.length; i += 3) {
    const x = source.positions[i] - source.box.center[0], y = source.positions[i + 1] - source.box.center[1];
    local.push(c * x + s * y, -s * x + c * y, source.positions[i + 2] - source.box.center[2]);
  }
  const b = bounds(local), p = roundedBox(material, 0, 0, 0, ...b.size, 0.0018, UNIT);
  transform(p, { rotZ: angle * 180 / Math.PI, move: source.box.center });
  const actual = bounds(p.positions);
  p.positions = p.positions.map((v, i) => source.box.center[i % 3] + (v - actual.center[i % 3]) * source.box.size[i % 3] / actual.size[i % 3]);
  p.box = { min: [...source.box.min], max: [...source.box.max] };
  return p;
}

function washer(material, x, y, z, outer, inner, depth, axis = 'z', seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  const place = (a, b, c) => axis === 'y' ? [a, c, b] : [a, b, c];
  const push = (p, n, u, v) => {
    const q = place(...p), nn = place(...n);
    positions.push(x + q[0], y + q[1], z + q[2]); normals.push(...nn); uvs.push(u, v);
  };
  for (const sign of [-1, 1]) {
    const base = positions.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (const r of [inner, outer]) push([r * c, r * s, sign * depth / 2], [0, 0, sign], i / seg, r / outer);
    }
    for (let i = 0; i < seg; i++) {
      const k = base + i * 2;
      indices.push(...(sign > 0 ? [k, k + 1, k + 3, k, k + 3, k + 2] : [k, k + 3, k + 1, k, k + 2, k + 3]));
    }
  }
  for (const r of [inner, outer]) {
    const base = positions.length / 3, sign = r === inner ? -1 : 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      for (const end of [-1, 1]) push([r * c, r * s, end * depth / 2], [sign * c, sign * s, 0], i / seg, (end + 1) / 2);
    }
    for (let i = 0; i < seg; i++) {
      const k = base + i * 2;
      indices.push(...(sign > 0 ? [k, k + 1, k + 3, k, k + 3, k + 2] : [k, k + 3, k + 1, k, k + 2, k + 3]));
    }
  }
  if (axis === 'y') for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

function patch(material, x, y, z, w, h, facing, region) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, uw, vh] = region;
  p.uvs = p.uvs.map((t, i) => i % 2 ? (v + t * vh) / 512 : (u + t * uw) / 512);
  return p;
}

async function labelAtlas() {
  const cream = `rgb(${PALETTE.ivory.join(',')})`, ink = '#344b55', brass = '#b98b45';
  const labels = ['중앙 받침점', '이동 받침점', '방향 전환'];
  const rows = labels.map((name, i) => `<g transform="translate(0,${i * 112})">
    <rect x="0" y="0" width="512" height="104" rx="10" fill="${cream}"/>
    <rect x="7" y="7" width="498" height="90" rx="7" fill="none" stroke="${brass}" stroke-width="3"/>
    <text x="256" y="47" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="43" fill="${ink}">지렛대 실험</text>
    <text x="256" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="${ink}">${name}</text>
    <circle cx="20" cy="52" r="3" fill="${brass}"/><circle cx="492" cy="52" r="3" fill="${brass}"/>
  </g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${cream}"/>${rows}
    <rect x="6" y="344" width="236" height="65" rx="8" fill="none" stroke="${brass}" stroke-width="3"/>
    <text x="124" y="389" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" fill="${ink}">받침점</text>
    <text x="365" y="392" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" fill="${ink}">실험용 추</text>
    <path d="M22 449h28m-14-14v28M82 449h28M152 449h28m-14-14v28" fill="none" stroke="${ink}" stroke-width="5"/>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const variant = row.short.slice(-3), look = INDEX[variant];
  if (!look) throw new Error(`Unknown lever experiment ${row.short}`);
  const original = loadGlb(`${SOURCE_DIR}/${row.short}.glb`), source = components(original);
  // Catalog values round the source to four decimals: scale only that rounding
  // difference, keeping every source component's proportions and location.
  const scale = [row.w / original.box.size[0], row.h / original.box.size[1], row.d / original.box.size[2]];
  for (const p of source) {
    p.positions = p.positions.map((n, i) => (n - (i % 3 === 1 ? original.box.min[1] : original.box.center[i % 3])) * scale[i % 3]);
    p.box = bounds(p.positions);
  }
  const materials = [], materialMap = new Map();
  function mat(name, color, texture) {
    const key = `${color.join(',')}/${texture}`;
    if (materialMap.has(key)) return materialMap.get(key);
    const index = materials.length;
    materials.push({ name, color: [...color.slice(0, 3), 1], ...(texture === undefined ? {} : { texture }) });
    materialMap.set(key, index); return index;
  }
  const originalMaterial = source.map((p, i) => {
    const isWood = (variant === '001' && i === 4) || (variant === '003' && look.beam.includes(i));
    const metalCompensation = p.metallic > 0.3 ? 1 - p.metallic : 1;
    return mat(`Source ${variant} part ${i}`, p.color.map(v => v * metalCompensation), isWood ? 0 : p.material === 1 ? 2 : 1);
  });
  const RUBBER = originalMaterial[0], LEG = originalMaterial[look.legs[0]], BRASS = originalMaterial[look.pivot];
  const INK = mat('Etched recess', [0.027, 0.044, 0.057], 1);
  const LABEL = mat('Korean experiment labels', WHITE, 3);
  const SOFT_METAL = mat('Small fastener steel', PALETTE.steel.map(v => Math.pow(v / 255, 2.2) * 0.48), 2);
  for (let i = 0; i < source.length; i++) {
    const p = source[i];
    if (look.beam.includes(i)) {
      roundedBeam(p, originalMaterial[i]);
    } else if (i <= 5 || look.legs.includes(i) || (i === 6 && variant !== '001') || (variant === '002' && i === 12)) {
      roundedSource(p, originalMaterial[i], i < 4 ? 0.005 : i === 5 ? 0.0017 : 0.003);
    } else {
      // Exact source geometry for bent/sloped arms, force arrow, triangular
      // fulcrum, ruler ticks and all hanging apparatus.
      copyPart(p, originalMaterial[i]);
    }
  }
  const top = source[5].box.max[1], apron = source[4].box, pivot = source[look.pivot].box;
  const pivotRadius = pivot.size[0] / 2;

  // Table: original-size rubber boots, molded inset seam, square-tube sockets,
  // inset corner screws and shallow joining plates under the colored apron.
  for (let j = 0; j < 4; j++) {
    const boot = source[j].box, leg = source[look.legs[j]].box;
    const [x, , z] = boot.center;
    roundedBox(LEG, x, boot.max[1] - 0.002, z, leg.size[0] + 0.006, 0.004, leg.size[2] + 0.006, 0.001, UNIT);
    const iy = apron.min[1] + 0.006;
    roundedBox(LEG, x, iy, z, leg.size[0] + 0.018, 0.02, leg.size[2] + 0.018, 0.002, UNIT);
    cylinder(SOFT_METAL, x, top + 0.0007, z, 0.006, 0.0012, { axis: 'y', seg: 8, res: 10 });
    box(INK, x, top + 0.00135, z, 0.007, 0.0003, 0.0012);
    // A shallow seam stays on the original boot, rather than widening it.
    for (const end of [-1, 1]) box(INK, x, boot.max[1] - 0.011, z + end * (boot.size[2] / 2 - 0.0005), boot.size[0] * 0.72, 0.0014, 0.001);
  }

  // The small instruction card lies in the clear front margin of the tabletop.
  box(originalMaterial[5], 0, top + 0.0005, row.d * 0.335, Math.min(0.37, row.w * 0.40), 0.001, 0.075);
  patch(LABEL, 0, top + 0.0012, row.d * 0.335, Math.min(0.37, row.w * 0.40), 0.075, 'up', [0, look.title * 112, 512, 104]);

  // Matching-color apron join plates and inset hex screws on both elevations.
  // All hardware is within the catalog footprint, below the top's edge band.
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const x = side * (row.w / 2 - 0.032), y = apron.center[1];
    const z = end * (row.d / 2 - 0.002);
    box(originalMaterial[4], x, y, z, 0.031, apron.size[1] * 0.55, 0.002);
    cylinder(SOFT_METAL, x, y, z + end * 0.0008, 0.0048, 0.0024, { axis: 'z', seg: 6, res: 10 });
    patch(LABEL, x, y, end * row.d / 2, 0.006, 0.006, end > 0 ? '+z' : '-z', [19, 432, 34, 34]);
  }

  // Pivot end washers and slotted retaining bolts. The original brass axle
  // keeps its diameter and length; the fittings are set into its end faces.
  for (const sign of [-1, 1]) {
    const z = pivot.center[2] + sign * (pivot.size[2] / 2 + 0.001);
    washer(BRASS, pivot.center[0], pivot.center[1], z, pivotRadius * 0.82, pivotRadius * 0.43, 0.003);
    cylinder(SOFT_METAL, pivot.center[0], pivot.center[1], z + sign * 0.002, pivotRadius * 0.38, 0.003, { axis: 'z', seg: 6, res: 10 });
    box(INK, pivot.center[0], pivot.center[1], z + sign * 0.0037, pivotRadius * 0.43, 0.0017, 0.0005);
  }

  // Fasten the original support to the tabletop/slider. These surface heads
  // add mechanical meaning while preserving its exact original thickness.
  const support = source[6].box;
  const mountY = support.min[1] + support.size[1] * 0.16;
  const mountX = support.center[0];
  const plateW = variant === '001' ? support.size[0] * 0.50 : support.size[0] * 0.77;
  for (const sign of [-1, 1]) {
    const z = support.center[2] + sign * (support.size[2] / 2 + 0.001);
    roundedBox(BRASS, mountX, mountY, z, plateW, 0.016, 0.0025, 0.001, UNIT);
    for (const side of [-1, 1]) cylinder(SOFT_METAL, mountX + side * plateW * 0.32, mountY, z + sign * 0.002, 0.0035, 0.002, { axis: 'z', seg: 6, res: 10 });
    const labelWidth = Math.min(0.086, support.size[0] * 0.76);
    patch(LABEL, mountX, mountY + 0.032, support.center[2] + sign * (support.size[2] / 2 + 0.0003), labelWidth, labelWidth * 0.265, sign > 0 ? '+z' : '-z', [0, 340, 248, 72]);
  }

  // Weight stacks: exactly the original silhouettes, with turned rim lines,
  // an inset Korean inventory tab and a suspension eye at the original cord.
  for (let i = 0; i < look.weights.length; i++) {
    const id = look.weights[i], b = source[id].box, cord = source[look.cords[i]].box;
    const weightMat = originalMaterial[id], radius = b.size[0] / 2;
    const SEAM = mat(`Turned rim ${variant}-${i}`, source[id].color.map(v => v * 0.82), 1);
    for (const fraction of [0.18, 0.80]) {
      washer(SEAM, b.center[0], b.min[1] + b.size[1] * fraction, b.center[2], radius * 1.002, radius * 0.94, 0.0013, 'y', 16);
    }
    washer(LEG, cord.center[0], b.max[1] + 0.0015, b.center[2], radius * 0.22, cord.size[0] * 0.52, 0.003, 'y', 10);
    patch(LABEL, b.center[0], b.max[1] + 0.0008, b.center[2] + radius * 0.47, radius * 0.91, radius * 0.28, 'up', [256, 342, 245, 72]);
    const beam = source[look.beam[0]].box;
    for (const sign of [-1, 1]) {
      const z = beam.center[2] + sign * (beam.size[2] / 2 + 0.0015);
      cylinder(BRASS, cord.center[0], cord.max[1], z, 0.008, 0.003, { axis: 'z', seg: 8, res: 10 });
      box(INK, cord.center[0], cord.max[1], z + sign * 0.0017, 0.0065, 0.0015, 0.0004);
    }
  }

  // Only the sliding experiment has the original nine scale marks. Copying
  // the source above preserves every mark; add a mechanical slider collar.
  if (variant === '002') {
    const rail = source[12].box;
    for (const sign of [-1, 1]) {
      roundedBox(originalMaterial[12], support.center[0], rail.max[1] + 0.004, sign * (support.size[2] / 2 - 0.009), support.size[0] + 0.012, 0.009, 0.018, 0.002, UNIT);
      cylinder(BRASS, support.center[0], rail.max[1] + 0.005, sign * (support.size[2] / 2 + 0.003), 0.009, 0.008, { axis: 'z', seg: 10, res: 10 });
    }
  }

  // Deterministic neutral recipes are reused by every variant. The model's
  // own original per-part vertex color supplies all principal hues.
  return { materials, textures: [
    await woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.04 }, { seed: 321, size: 128, marks: true }),
    await paintTexture([255, 255, 255], { seed: 321, size: 128, chips: 1 }),
    await metalTexture([255, 255, 255], { seed: 321, size: 128 }),
    await labelAtlas(),
  ], bake: { strength: 0.08 } };
}
