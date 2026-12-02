// Greenhouse teaching models: preserve each original's lesson, coloured parts, and part dimensions.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { readOriginal, bounds } from './_bundle-prp309-source.mjs';

const TAU = Math.PI * 2;
const SMALL = { seg: 1, res: 2, uv: 0.22 };
const ATLAS = 512;
const LABELS = {
  title: [0, 0, 512, 56], globe: [0, 64, 512, 56], chambers: [0, 128, 512, 56], diagram: [0, 192, 512, 56],
  solar: [0, 256, 256, 48], heat: [256, 256, 256, 48], left: [0, 312, 256, 48], right: [256, 312, 256, 48],
  atmosphere: [0, 368, 256, 48], ground: [256, 368, 256, 48], instrument: [0, 424, 256, 40], service: [256, 424, 256, 40],
  units: [0, 472, 128, 32],
};

function label(partMat, key, cx, cy, cz, w, h, facing = '+z') {
  const p = decal(partMat, cx, cy, cz, w, h, facing), [x, y, sw, sh] = LABELS[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (x + p.uvs[i] * sw) / ATLAS;
    p.uvs[i + 1] = (y + p.uvs[i + 1] * sh) / ATLAS;
  }
  return p;
}

function addMesh(material, positions, normals, indices, uvs) {
  const p = { material, positions, normals, indices, uvs: uvs || positions.flatMap((v, i) => i % 3 === 0 ? [v * 4, positions[i + 1] * 4] : []), box: bounds(positions) };
  allParts().push(p);
  return p;
}

// Fine moulded rims; their entire outside stays within the original acrylic cylinder.
function hoop(mat, cx, cy, cz, radius, tube = 0.003, steps = 40) {
  const p = [], n = [], u = [], ix = [];
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= 4; j++) {
    const a = i / steps * TAU, b = j / 4 * TAU, r = radius - tube + tube * Math.cos(b);
    p.push(cx + Math.cos(a) * r, cy + Math.sin(b) * tube, cz + Math.sin(a) * r);
    n.push(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    u.push(i / steps, j / 4);
    if (i < steps && j < 4) { const k = i * 5 + j; ix.push(k, k + 1, k + 6, k, k + 6, k + 5); }
  }
  return addMesh(mat, p, n, ix, u);
}

function screw(mat, x, y, z, facing = '+z', radius = 0.0042) {
  const axis = facing === 'up' ? 'y' : 'z';
  cylinder(mat, x, y, z, radius, 0.0017, { axis, seg: 8, res: 1 });
}

function sleeveReflection(mat, cx, cz, radius, a0, a1, lo, hi) {
  const P = [], N = [], I = [], steps = 5;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps;
    for (const y of [lo, hi]) { P.push(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius); N.push(Math.cos(a), 0, Math.sin(a)); }
    if (i < steps) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  return addMesh(mat, P, N, I);
}

async function sharedTextures() {
  const text = (key, value, colour = '#365157', font = 24, sub = '') => {
    const [x, y, w, h] = LABELS[key];
    return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="7" fill="#fff8df"/>
      <path d="M12 ${h - 5}H${w - 12}" stroke="#b5b9a2" stroke-width="1"/>
      <text x="${w / 2}" y="${sub ? h * 0.47 : h * 0.77}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${font}" fill="${colour}">${value}</text>
      ${sub ? `<text x="${w / 2}" y="${h * 0.84}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#667876">${sub}</text>` : ''}</g>`;
  };
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff8df"/>
    ${text('title', '온실 효과', '#365157', 45)}
    ${text('globe', '지구와 대기', '#365157', 41)}
    ${text('chambers', '온도 비교 실험', '#365157', 41)}
    ${text('diagram', '에너지의 이동', '#365157', 41)}
    ${text('solar', '태양빛', '#a57022', 35)} ${text('heat', '지구의 열', '#a34f40', 35)}
    ${text('left', '온도계 ①', '#365157', 32)} ${text('right', '온도계 ②', '#365157', 32)}
    ${text('atmosphere', '대기', '#365157', 36)} ${text('ground', '지표면', '#365157', 36)}
    ${text('instrument', '관찰 모형', '#365157', 21)} ${text('service', '과학 교구', '#365157', 23)}
    ${text('units', '°C', '#365157', 25)}
    </svg>`;
  const grid = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="white"/>
    <g fill="none" stroke="#cedee5" stroke-width="0.65" opacity="0.7">
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 256 / 12} 0V128"/>`).join('')}
    ${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${(i + 1) * 128 / 6}H256"/>`).join('')}</g></svg>`;
  // Neutral texture layers multiply the actual source RGB; they never replace a variant's colours.
  return [await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 309 }),
    await metalTexture([255, 255, 255], { size: 128, seed: 309 }), await drawing(atlas, 512, 512), await drawing(grid, 256, 128)];
}

export default async function make(row) {
  const { components: parts } = readOriginal(row), variant = Number(row.short.slice(-3));
  const materials = [], cache = new Map();
  const mat = (name, rgb, texture = 0) => {
    const key = rgb.map(n => n.toFixed(6)).join(',') + '/' + texture;
    if (!cache.has(key)) { cache.set(key, materials.length); materials.push({ name, color: [...rgb, 1], texture }); }
    return cache.get(key);
  };
  const originalMaterial = (p, texture) => {
    const metal = p.sourceMaterial.pbrMetallicRoughness.metallicFactor;
    const rgb = p.rgb.map(n => n * (metal > 0.3 ? 1 - metal : 1));
    return mat(p.sourceMaterial.name + '-' + p.rgb.map(n => n.toFixed(3)).join('-'), rgb, texture ?? (metal > 0.3 ? 1 : 0));
  };
  const putOriginal = (p, { smooth = false, grid = false } = {}) => {
    let normals = [...p.normals], uvs;
    if (smooth) normals = p.positions.flatMap((_, i) => {
      if (i % 3) return [];
      const n = p.positions.slice(i, i + 3).map((x, k) => (x - p.center[k]) / (p.size[k] * p.size[k]));
      const len = Math.hypot(...n); return n.map(x => x / len);
    });
    if (grid) uvs = p.positions.flatMap((_, i) => {
      if (i % 3) return [];
      const x = p.positions[i] - p.center[0], y = p.positions[i + 1] - p.center[1], z = p.positions[i + 2] - p.center[2];
      return [0.5 + Math.atan2(z, x) / TAU, Math.acos(Math.max(-1, Math.min(1, y / (p.size[1] / 2)))) / Math.PI];
    });
    return addMesh(originalMaterial(p, grid ? 3 : undefined), [...p.positions], normals, [...p.indices], uvs);
  };
  const softOriginal = (p, radius = 0.004) => roundedBox(originalMaterial(p), ...p.center, ...p.size, radius, SMALL);
  const LABEL = materials.length;
  materials.push({ name: 'Shared Korean instrument labels', texture: 2 });

  // The same four feet, 45 mm posts, coloured apron, and ivory work surface as each source model.
  const feet = parts.filter(p => p.primitiveIndex === 0 && p.max[1] < 0.06);
  feet.forEach(p => softOriginal(p, 0.006));
  const apron = parts.find(p => p.size[0] > 1.09), top = parts.find(p => p.size[0] > 1.07 && p.size[0] < 1.09);
  // Set the face 0.2 mm behind the label planes so the exported decals also fit the catalogue depth exactly.
  roundedBox(originalMaterial(apron), ...apron.center, apron.size[0], apron.size[1], row.d - 0.0004, 0.007, SMALL);
  softOriginal(top, 0.003);
  const legs = parts.filter(p => p.primitiveIndex === 1 && p.size[1] > 0.17 && p.size[1] < 0.19);
  legs.forEach(p => softOriginal(p, 0.004));
  const frameMat = originalMaterial(apron), footMat = originalMaterial(feet[0]);
  const sourceSteel = parts.find(p => p.primitiveIndex === 1 && p.size[1] > 0.3);
  const steelMat = sourceSteel ? originalMaterial(sourceSteel) : mat('Fasteners', PALETTE.steel.map(n => n / 255 * 0.32), 1);
  const seamMat = mat('Subtle colour-matched apron seam', apron.rgb.map(n => n * 0.79));
  // Recessed banding leaves all four original apron faces in their own variant's colour.
  for (const s of [-1, 1]) {
    box(seamMat, 0, 0.227, s * 0.3491, 1.067, 0.0022, 0.001);
    box(seamMat, s * 0.5491, 0.227, 0, 0.001, 0.0022, 0.668);
  }
  for (const leg of legs) {
    const [x, , z] = leg.center;
    roundedBox(frameMat, x, 0.211, z, 0.071, 0.017, 0.071, 0.003, SMALL);
    screw(steelMat, x, 0.187, z + 0.0236, '+z', 0.0034);
    box(footMat, x, 0.047, z + 0.0426, 0.059, 0.002, 0.0005);
  }
  label(LABEL, 'title', 0, 0.254, row.d / 2, 0.38, 0.042);
  label(LABEL, variant === 1 ? 'globe' : variant === 2 ? 'chambers' : 'diagram', 0, 0.2955, 0.254, 0.45, 0.058, 'up');
  label(LABEL, 'service', 0, 0.252, -row.d / 2, 0.206, 0.028, '-z');
  for (const x of [-0.462, 0.462]) screw(steelMat, x, 0.296, 0.256, 'up', 0.0034);
  const already = new Set([...feet, apron, top, ...legs]);

  if (variant === 1) {
    for (const p of parts) {
      if (already.has(p)) continue;
      putOriginal(p, { smooth: p.primitiveIndex === 2 && p.size[0] > 0.07 && p.size[0] < 0.37 && p.size[1] > 0.07,
        grid: p.primitiveIndex === 2 && p.size[2] > 0.35 });
    }
    const post = parts.find(p => p.primitiveIndex === 1 && p.size[1] > 0.3 && p.size[0] < 0.04);
    cylinder(steelMat, 0, 0.301, 0, 0.039, 0.012, { seg: 16, res: 1 });
    for (const x of [-0.025, 0.025]) screw(steelMat, x, 0.3076, 0, 'up', 0.003);
    cylinder(steelMat, 0, post.min[1] + 0.032, 0, 0.021, 0.011, { seg: 12, res: 1 });
    const outerRing = parts.find(p => p.primitiveIndex === 1 && p.size[0] > 0.6);
    const rimInk = mat('Engraved atmosphere-ring marks', outerRing.rgb.map(n => n * 0.34), 1);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, x = 0.29 * Math.cos(a), y = 0.605 + 0.29 * Math.sin(a);
        const tick = decal(rimInk, x, y, side * 0.01045, 0.0065, 0.0015, side > 0 ? '+z' : '-z');
        transform(tick, { rotZ: a * 180 / Math.PI, about: [x, y, side * 0.01045] });
      }
      screw(steelMat, 0, 0.315, side * 0.0106, '+z', 0.0035);
    }
    label(LABEL, 'solar', -0.321, 0.2956, 0.154, 0.21, 0.039, 'up');
    label(LABEL, 'heat', 0.322, 0.2956, 0.154, 0.21, 0.039, 'up');
  } else if (variant === 2) {
    const acrylic = parts.filter(p => p.primitiveIndex === 3);
    for (const p of parts) {
      if (already.has(p) || p.primitiveIndex === 3) continue;
      if (p.primitiveIndex === 0) softOriginal(p, 0.003);
      else putOriginal(p, { smooth: p.primitiveIndex === 2 && p.center[1] > 0.8 });
    }
    for (const p of acrylic) {
      const [x, , z] = p.center, radius = p.size[0] / 2;
      const clearMat = originalMaterial(p), green = originalMaterial(parts.find(q => q.primitiveIndex === 2 && Math.abs(q.center[0] - x) < 0.01 && q.size[0] > 0.35));
      // No alpha: perimeter rims and narrow curved reflection facets leave the lesson visible through the sleeve.
      hoop(clearMat, x, p.max[1] - 0.003, z, radius, 0.003, 32);
      hoop(clearMat, x, p.min[1] + 0.003, z, radius, 0.003, 32);
      for (const a of [-Math.PI / 2, 0, Math.PI]) {
        cylinder(clearMat, x + Math.cos(a) * (radius - 0.0025), p.center[1], z + Math.sin(a) * (radius - 0.0025), 0.0025, p.size[1] - 0.007, { seg: 5, res: 2 });
      }
      // Opaque reflections are attached to the side wall, away from the thermometer's red column and six ticks.
      for (const side of [-1, 1]) {
        const a0 = side < 0 ? 2.67 : 0.35, a1 = a0 + 0.065, lo = p.min[1] + 0.067, hi = p.max[1] - 0.061;
        const P = [a0, a1, a1, a0].flatMap((a, i) => [x + Math.cos(a) * radius, i < 2 ? lo : hi, z + Math.sin(a) * radius]);
        const N = [a0, a1, a1, a0].flatMap(a => [Math.cos(a), 0, Math.sin(a)]);
        addMesh(clearMat, P, N, [0, 1, 2, 0, 2, 3]);
        const a = side < 0 ? Math.PI - 0.17 : -0.17;
        sleeveReflection(clearMat, x, z, radius - 0.0002, a, a + 0.34, p.min[1] + 0.01, p.max[1] - 0.01);
      }
      for (const offset of [-0.1, 0.1]) screw(steelMat, x + offset, 0.316, -0.08, 'up', 0.0032);
      label(LABEL, x < 0 ? 'left' : 'right', x, 0.296, 0.205, 0.202, 0.039, 'up');
      // Small moulded footing pads touch the original green circular plinth.
      for (const s of [-1, 1]) roundedBox(green, x + s * 0.13, 0.312, 0.07, 0.027, 0.006, 0.025, 0.002, SMALL);
      const plate = parts.find(q => q.primitiveIndex === 0 && Math.abs(q.center[0] - x) < 0.01 && q.size[1] > 0.3);
      roundedBox(originalMaterial(plate), x, 0.325, 0.12, 0.036, 0.025, 0.025, 0.003, SMALL);
      roundedBox(originalMaterial(plate), x, 0.652, 0.12, 0.075, 0.006, 0.026, 0.002, SMALL);
      label(LABEL, 'units', x, 0.639, 0.1332, 0.043, 0.018);
      for (const s of [-1, 1]) screw(steelMat, x + s * 0.028, 0.641, 0.1334, '+z', 0.0025);
    }
    cylinder(steelMat, 0, 0.3, -0.22, 0.031, 0.01, { seg: 12, res: 1 });
  } else {
    for (const p of parts) {
      if (already.has(p)) continue;
      if (p.primitiveIndex === 0) softOriginal(p, 0.005);
      else putOriginal(p);
    }
    // On the original blocks and ivory board: no extra arrows, paths, or numbers are introduced.
    label(LABEL, 'atmosphere', 0, 0.796, 0.0755, 0.151, 0.031);
    label(LABEL, 'ground', 0, 0.418, 0.1306, 0.164, 0.035);
    for (const x of [-0.377, 0.377]) {
      screw(steelMat, x, 0.795, 0.076, '+z', 0.0038);
      screw(steelMat, x, 0.416, 0.131, '+z', 0.0038);
    }
    for (const x of [-0.345, 0.345]) {
      cylinder(steelMat, x, 0.795, -0.058, 0.009, 0.106, { axis: 'z', seg: 8, res: 1 });
      cylinder(steelMat, x, 0.415, -0.078, 0.009, 0.063, { axis: 'z', seg: 8, res: 1 });
    }
    for (const x of [-0.2944, 0.2944]) {
      screw(steelMat, x - 0.048, 0.366, -0.245, 'up', 0.0033);
      screw(steelMat, x + 0.048, 0.366, -0.245, 'up', 0.0033);
    }
    label(LABEL, 'solar', -0.332, 0.2957, 0.167, 0.205, 0.036, 'up');
    label(LABEL, 'heat', 0.326, 0.2957, 0.167, 0.205, 0.036, 'up');
    label(LABEL, 'instrument', 0, 0.864, -0.1531, 0.21, 0.034, '-z');
    label(LABEL, 'title', -0.13, 0.891, -0.1071, 0.29, 0.038);
    const board = parts.find(p => p.primitiveIndex === 0 && p.size[1] > 0.6);
    const boardEdge = mat('Ivory board edge binding', board.rgb.map(n => n * 0.9));
    for (const s of [-1, 1]) {
      box(boardEdge, s * 0.451, 0.625, -0.1531, 0.0013, 0.596, 0.0005);
      box(boardEdge, 0, 0.625 + s * 0.298, -0.1531, 0.902, 0.0013, 0.0005);
      for (const y of [0.344, 0.906]) {
        screw(steelMat, s * 0.429, y, -0.1535, '+z', 0.0031);
        screw(steelMat, s * 0.429, y, -0.1069, '+z', 0.0031);
      }
    }
  }

  // Match the rounded catalogue height, including the 0.02 mm rounding in the first original.
  const maxY = Math.max(...allParts().filter(p => !p.decal).map(p => p.box.max[1]));
  const yScale = row.h / maxY;
  for (const p of allParts()) {
    for (let i = 1; i < p.positions.length; i += 3) p.positions[i] *= yScale;
    p.box = bounds(p.positions);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the bundle limit`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.12 } };
}
