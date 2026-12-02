// Three equation balances. All original components and their individual colours
// are measured from the corresponding source GLB, including the tilted beam.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, metalTexture, drawing } from '../../style.mjs';
import { original } from './_bundle-prp298-source.mjs';

const small = { seg: 1, res: 2, uv: 0.3 };
const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const css = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));

async function printAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${css.ivory}"/>
  <g fill="${css.navy}" font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
    <rect x="3" y="3" width="506" height="90" rx="13" fill="${css.ivory}" stroke="${css.teal}" stroke-width="3"/>
    <text x="256" y="66" font-size="50">방정식 저울</text>
    <rect x="4" y="103" width="504" height="111" rx="12" fill="${css.cream}" stroke="${css.sand}" stroke-width="2"/>
    <text x="256" y="145" font-size="28">양쪽의 무게를 비교해요</text>
    <rect x="8" y="232" width="80" height="104" rx="10" fill="${css.ivory}" stroke="${css.teal}" stroke-width="3"/>
    <text x="48" y="306" font-family="sans-serif" font-size="68" font-style="italic">x</text>
    <rect x="104" y="232" width="80" height="104" rx="10" fill="${css.ivory}" stroke="${css.brass}" stroke-width="3"/>
    <text x="144" y="306" font-family="sans-serif" font-size="66">1</text>
    <text x="240" y="276" font-size="22">수학 교구</text><text x="240" y="310" font-size="20">조심조심</text>
    <text x="393" y="280" font-size="24">영점 조절</text><text x="393" y="310" font-size="20">0</text>
    <rect x="0" y="352" width="512" height="128" fill="${css.cream}"/>
    <text x="128" y="401" font-family="sans-serif" font-size="47">x + x = 4</text>
    <text x="384" y="401" font-family="sans-serif" font-size="47">x &lt; 3</text>
    <text x="128" y="465" font-family="sans-serif" font-size="47">2x = 4</text>
    <text x="256" y="494" font-size="23">사용 후 제자리에 놓아요</text>
  </g></svg>`, 512, 512);
}

function label(mat, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing);
  const [u, v, width, height] = rect;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * width) / 512;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * height) / 512;
  }
  return part;
}

function torus(material, x, y, z, radius, tube, axis = 'y', seg = 24) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 4;
  const orient = p => axis === 'z' ? [p[0], p[2], p[1]] : p;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2;
    const n = orient([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]);
    const p = orient([Math.cos(a) * (radius + tube * Math.cos(b)), tube * Math.sin(b), Math.sin(a) * (radius + tube * Math.cos(b))]);
    positions.push(p[0] + x, p[1] + y, p[2] + z); normals.push(...n); uvs.push(i / seg, j / sides);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(...(axis === 'z' ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
  }
  const part = { material, positions, normals, uvs, indices };
  part.box = bounds(positions); allParts().push(part); return part;
}

function bounds(p) {
  return { min: [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k))) };
}

function between(material, a, b, radius, seg = 8) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const part = cylinder(material, 0, 0, 0, radius, length, { seg, axis: 'y', res: 2 });
  return transform(part, { rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
}

// Replace only the central flat face under a flush printed plate. Its four
// surrounding quads retain the original frame colour and outer dimensions.
function flushPlate(base, frame, print, rect, p, w, h, side) {
  const kept = [];
  for (let i = 0; i < base.indices.length; i += 3) {
    const triangle = base.indices.slice(i, i + 3);
    if (!triangle.every(v => side * base.normals[v * 3 + 2] > 0.99999)) kept.push(...triangle);
  }
  base.indices = kept;
  const outerW = p.size[0] - 0.018, outerH = p.size[1] - 0.018, z = side > 0 ? p.max[2] : p.min[2];
  const facing = side > 0 ? '+z' : '-z';
  for (const sign of [-1, 1]) {
    decal(frame, sign * (outerW + w) / 4, p.centre[1], z, (outerW - w) / 2, outerH, facing);
    decal(frame, 0, p.centre[1] + sign * (outerH + h) / 4, z, w, (outerH - h) / 2, facing);
  }
  label(print, rect, 0, p.centre[1], z, w, h, facing);
}

function fit(row) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - centre[k]) * scale[k];
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / len;
    }
    part.box = bounds(part.positions);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp298 geometry budget: ${points} points`);
}

export default async function make(row) {
  const { components: c } = original(row.short);
  const materials = [], lookup = new Map();
  function material(name, p, texture) {
    // Original baseColorFactor is white: each part's actual hue lives in COLOR_0.
    // Match the apparent metal colour after the build removes metallic shading.
    const factor = p.metallic > 0.3 ? 1 - p.metallic : 1;
    const color = p.color.map((v, i) => i === 3 ? v : v * factor);
    const key = JSON.stringify([color, texture]);
    if (lookup.has(key)) return lookup.get(key);
    const index = materials.length; materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); lookup.set(key, index); return index;
  }
  const RUBBER = material('Original dark rubber feet', c[0]);
  const FRAME = material('Original variant frame and column', c[4]);
  const IVORY = material('Original warm ivory worktop and pans', c[5]);
  const LEGS = material('Original navy steel legs', c[9]);
  const BEAM = material('Original warm brass beam, fine grain', c[13], 0);
  const METAL = material('Original grey pivot and suspension', c[14], 1);
  const INK = materials.length; materials.push({ name: 'Fine charcoal markings', color: [...PALETTE.charcoal.map(v => v / 255), 1] });
  const PRINT = materials.length; materials.push({ name: 'Shared Korean teaching and weight-label atlas', texture: 2 });
  const boxPart = (mat, p, r, seg = 1) => roundedBox(mat, ...p.centre, ...p.size, r, { ...small, seg });

  // Keep every original foot, leg, slab and centre post at its measured size.
  for (let i = 0; i < 4; i++) {
    const foot = c[i], leg = c[i + 9];
    boxPart(RUBBER, foot, 0.006);
    boxPart(LEGS, leg, 0.0035);
    roundedBox(RUBBER, foot.centre[0], foot.max[1] - 0.003, foot.centre[2], leg.size[0] + 0.009, 0.009, leg.size[2] + 0.009, 0.0025, small);
    // A small flush bolt in each outward-facing upper leg.
    const side = Math.sign(leg.centre[2]);
    cylinder(METAL, leg.centre[0], leg.max[1] - 0.027, leg.centre[2] + side * (leg.size[2] / 2 + 0.0007), 0.004, 0.0018, { axis: 'z', seg: 6, res: 2 });
  }
  const apron = boxPart(FRAME, c[4], 0.009, 2);
  boxPart(IVORY, c[5], 0.004, 2);
  boxPart(FRAME, c[6], 0.0045, 2);
  const topY = c[5].max[1];
  // Top fixing screws are inset, well clear of the pan silhouette.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(METAL, sx * 0.501, topY + 0.0004, sz * 0.291, 0.0038, 0.0014, { seg: 8, res: 2 });
    box(INK, sx * 0.501, topY + 0.0012, sz * 0.291, 0.0044, 0.0006, 0.0007);
  }
  // A readable nameplate at the front and a small tabletop learning card.
  flushPlate(apron, FRAME, PRINT, [0, 0, 512, 96], c[4], 0.26, 0.04875, 1);
  label(PRINT, [0, 96, 512, 128], 0, topY + 0.0008, 0.20, 0.39, 0.0975, 'up');
  const example = Number(row.short.slice(-3)) - 1;
  const equations = [[0, 352, 256, 64], [256, 352, 256, 64], [0, 416, 256, 64]];
  label(PRINT, equations[example], 0, topY + 0.0010, 0.222, 0.164, 0.041, 'up');
  flushPlate(apron, FRAME, PRINT, [0, 0, 512, 96], c[4], 0.25, 0.046875, -1);
  label(PRINT, [192, 232, 96, 96], 0, 0.44, c[6].min[2] - 0.0006, 0.058, 0.058, '-z');

  // A small measured foot collar ties the upright to the table without thinning it.
  roundedBox(FRAME, 0, topY + 0.008, 0, c[6].size[0] + 0.02, 0.016, c[6].size[2] + 0.02, 0.004, small);
  label(PRINT, [300, 232, 184, 96], 0, 0.584, c[6].max[2] + 0.0006, 0.065, 0.034);
  cylinder(METAL, 0, 0.543, c[6].max[2] + 0.006, 0.011, 0.013, { seg: 12, axis: 'z', bevel: 0.001, res: 2 });
  box(INK, 0, 0.543, c[6].max[2] + 0.0128, 0.012, 0.0015, 0.0007);
  // The grey axle has its original diameter and full front-to-back length.
  const pivot = c[14];
  cylinder(METAL, ...pivot.centre, pivot.size[0] / 2, pivot.size[2], { axis: 'z', seg: 16, bevel: 0.0018, res: 2 });
  roundedBox(METAL, 0, (c[6].max[1] + pivot.centre[1]) / 2, 0, 0.039, pivot.centre[1] - c[6].max[1] + 0.003, 0.043, 0.003, small);
  for (const sign of [-1, 1]) {
    cylinder(METAL, 0, pivot.centre[1], sign * (pivot.size[2] / 2 + 0.0015), 0.019, 0.0035, { axis: 'z', seg: 12, res: 2 });
    cylinder(METAL, 0, pivot.centre[1], sign * (pivot.size[2] / 2 + 0.0045), 0.0105, 0.004, { axis: 'z', seg: 6, res: 2 });
    box(INK, 0, pivot.centre[1], sign * (pivot.size[2] / 2 + 0.0067), 0.011, 0.0015, 0.0006);
  }

  // Find the beam's original local axis instead of treating the tilted one as an AABB.
  const beam = c[13], axis = beam.normals.find(n => n[0] > 0.9 && Math.abs(n[2]) < 0.01);
  const angle = Math.atan2(axis[1], axis[0]), deg = angle * 180 / Math.PI;
  const projected = beam.points.map(p => { const x = p[0] - beam.centre[0], y = p[1] - beam.centre[1]; return [x * Math.cos(angle) + y * Math.sin(angle), -x * Math.sin(angle) + y * Math.cos(angle)]; });
  const beamW = Math.max(...projected.map(p => p[0])) - Math.min(...projected.map(p => p[0]));
  const beamH = Math.max(...projected.map(p => p[1])) - Math.min(...projected.map(p => p[1]));
  transform(roundedBox(BEAM, ...beam.centre, beamW, beamH, beam.size[2], 0.003, { ...small, seg: 2, uv: 0.48 }), { rotZ: deg, about: beam.centre });
  for (const face of [-1, 1]) for (let i = -8; i <= 8; i++) {
    if (Math.abs(i) < 2) continue;
    // Narrow etched ticks leave the brass face and wood grain visible.
    const height = i % 2 ? 0.008 : 0.013;
    const mark = decal(METAL, i * 0.0415, beam.centre[1] - 0.004, face * (beam.size[2] / 2 + 0.0005), 0.0022, height, face > 0 ? '+z' : '-z');
    transform(mark, { rotZ: deg, about: beam.centre });
  }

  // The first two versions have hanging V rods. The third keeps its short posts.
  for (let side = 0; side < 2; side++) {
    const pan = c[7 + side], support = c[15 + side], [x, y, z] = pan.centre;
    cylinder(IVORY, x, y, z, pan.size[0] / 2, pan.size[1], { seg: 32, bevel: 0.002, res: 2 });
    torus(IVORY, x, pan.max[1] - 0.0002, z, pan.size[0] / 2 - 0.009, 0.0015);
    if (support.size[2] > 0.1) {
      const upperY = pan.max[1] + 0.18857143;
      for (const sign of [-1, 1]) {
        between(METAL, [x, pan.max[1] - 0.001, sign * 0.07333333], [x, upperY, 0], support.size[0] / 2, 8);
        cylinder(METAL, x, pan.max[1] + 0.0007, sign * 0.07333333, 0.009, 0.002, { seg: 8, res: 2 });
      }
    } else {
      cylinder(METAL, ...support.centre, support.size[0] / 2, support.size[1], { seg: 12, res: 2 });
    }
  }
  // Keep the original number, position, dimensions and cyan/gold of all blocks.
  for (let i = 17; i < c.length; i++) {
    const p = c[i], unknown = p.size[1] > 0.08;
    const mat = material(unknown ? 'Original cyan unknown blocks' : 'Original gold unit weights', p);
    boxPart(mat, p, unknown ? 0.004 : 0.0023);
    for (const sign of [-1, 1]) label(PRINT, [unknown ? 0 : 96, 224, 96, 120], p.centre[0], p.centre[1], sign * (p.max[2] + 0.0004), unknown ? 0.038 : 0.022, unknown ? 0.0475 : 0.0275, sign > 0 ? '+z' : '-z');
    const seam = material('Subtle mould seam in original block hue', { ...p, color: p.color.map((v, k) => k < 3 ? v * 0.84 : v) });
    for (const sign of [-1, 1]) decal(seam, p.centre[0], p.min[1] + (unknown ? 0.009 : 0.005), sign * (p.max[2] + 0.00045), p.size[0] * 0.79, 0.0009, sign > 0 ? '+z' : '-z');
  }

  fit(row);
  return {
    materials,
    textures: [await woodTexture({ base: PALETTE.white, grain: WOODS.oak.grain }, { size: 128, seed: 298, marks: true }), await metalTexture(PALETTE.white, { size: 128, seed: 298 }), await printAtlas()],
    bake: { strength: 0.08 },
  };
}
