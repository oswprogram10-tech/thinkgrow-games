// The three bridge teaching models share their support assemblies and detail atlas.
// All structural positions, cross sections, and colors come from each model's own GLB.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { ORIGINALS, readGlb, components } from './_bundle-prp285-source.mjs';

const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
const normalize = a => { const l = Math.hypot(...a); return l < 1e-12 ? [0, 1, 0] : a.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rgb = c => `rgb(${c.join(',')})`;
const ink = rgb(PALETTE.navy), paper = rgb(PALETTE.ivory), grey = rgb(PALETTE.warmGrey);
const ATLAS_W = 512, ATLAS_H = 512;
const REGIONS = {
  title0: [0, 0, 256, 64], title1: [0, 64, 256, 64], title2: [0, 128, 256, 64],
  ruler: [0, 192, 512, 48], target: [256, 0, 128, 128],
  weight: [384, 0, 128, 64], caution: [384, 64, 128, 64],
  bearing: [256, 128, 128, 64], scale: [384, 128, 128, 64],
  instructions: [0, 256, 256, 128], diagram0: [256, 256, 256, 80],
  diagram1: [256, 336, 256, 80], diagram2: [256, 416, 256, 80],
};

async function atlas() {
  const names = ['삼각 트러스', '아치 지지', '케이블 현수'];
  const titles = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect x="2" y="2" width="252" height="60" rx="6" fill="${paper}" stroke="${grey}" stroke-width="2"/><text x="14" y="24" font-size="12" letter-spacing="1">BRIDGE LAB · 0${i + 1}</text><text x="14" y="49" font-size="22" font-weight="bold">${name}</text><circle cx="235" cy="33" r="8" fill="none" stroke="${ink}" stroke-width="2"/><path d="M231 33h8m-4 -4v8" stroke="${ink}"/></g>`).join('');
  const ticks = Array.from({ length: 51 }, (_, i) => `<path d="M${10 + i * 9.84} 198v${i % 5 === 0 ? 18 : 9}" stroke="${ink}" stroke-width="1.4"/>${i % 10 === 0 ? `<text x="${10 + i * 9.84}" y="233" font-size="12" text-anchor="middle">${i * 2}</text>` : ''}`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/><g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" fill="${ink}">
    ${titles}<rect x="0" y="192" width="512" height="48" fill="${paper}"/>${ticks}
    <g transform="translate(256 0)"><rect x="3" y="3" width="122" height="122" rx="10" fill="${paper}" stroke="${grey}" stroke-width="2"/><circle cx="64" cy="56" r="29" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="64" cy="56" r="14" fill="none" stroke="${grey}"/><path d="M64 16v80m-40 -40h80" stroke="${ink}" stroke-width="2"/><text x="64" y="115" font-size="17" text-anchor="middle">하중 지점</text></g>
    <g transform="translate(384 0)"><rect x="3" y="5" width="122" height="54" rx="6" fill="${paper}"/><text x="64" y="28" font-size="18" text-anchor="middle">시험 추</text><text x="64" y="47" font-size="12" text-anchor="middle">LOAD</text></g>
    <g transform="translate(384 64)"><path d="M14 49L35 11l21 38Z" fill="${rgb(PALETTE.butter)}" stroke="${ink}" stroke-width="2"/><text x="35" y="41" font-size="24" text-anchor="middle">!</text><text x="90" y="29" font-size="16" text-anchor="middle">천천히</text><text x="90" y="48" font-size="14" text-anchor="middle">놓아요</text></g>
    <g transform="translate(256 128)"><rect x="2" y="2" width="124" height="60" rx="6" fill="${paper}" stroke="${grey}"/><text x="64" y="25" font-size="16" text-anchor="middle">지지점</text><path d="M18 47h92m-70 -8v16m47 -16v16m-23 -18v20" stroke="${ink}" stroke-width="2"/></g>
    <g transform="translate(384 128)"><rect x="4" y="4" width="120" height="56" rx="5" fill="${paper}" stroke="${grey}"/><text x="12" y="25" font-size="13">기준선</text><path d="M13 47h101m-81 -9v17m20 -11v11m20 -17v17m20 -11v11" stroke="${ink}" stroke-width="2"/></g>
    <g transform="translate(0 256)"><rect x="4" y="4" width="248" height="120" rx="10" fill="${paper}" stroke="${grey}" stroke-width="2"/><text x="128" y="35" text-anchor="middle" font-size="21">교량 하중 실험</text><text x="18" y="63" font-size="17">① 가운데에 추를 걸어요</text><text x="18" y="89" font-size="17">② 다리 모양을 살펴요</text><text x="18" y="113" font-size="15">관찰 · 비교 · 기록</text></g>
    <g fill="none" stroke="${ink}" stroke-width="2.5"><path d="M272 312h222m-222 -5l37 -40 37 40 37 -40 37 40 37 -40 37 40m-222 -44h222"/><path d="M272 361h222m-222 38Q383 315 494 399m-195 -17v-21m168 21v-21"/><path d="M272 470h222m-180 0v-42m138 42v-42m-138 0Q383 492 452 428m-138 0h-33m171 0h33m-153 15v27m25 -16v16m26 -12v12m26 -16v16m25 -27v27"/></g>
  </g></svg>`, ATLAS_W, ATLAS_H);
}

function sticker(material, region, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, a, b] = REGIONS[region];
  p.uvs = [u / ATLAS_W, (v + b) / ATLAS_H, (u + a) / ATLAS_W, (v + b) / ATLAS_H, (u + a) / ATLAS_W, v / ATLAS_H, u / ATLAS_W, v / ATLAS_H];
  return p;
}

function setBounds(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
}

function sourceNormal(source, index) {
  const n = source.normals.slice(index * 3, index * 3 + 3), m = source.matrix;
  return normalize([0, 1, 2].map(k => m[k] * n[0] + m[4 + k] * n[1] + m[8 + k] * n[2]));
}

function softenBox(source, c, material, radius) {
  const axes = [];
  for (const i of c.vertices) {
    const n = sourceNormal(source, i);
    if (axes.every(a => Math.abs(dot(a, n)) < 0.99)) axes.push(n);
    if (axes.length === 2) break;
  }
  if (axes.length < 2) throw Error('Cannot recover original box axes.');
  axes.push(normalize(cross(axes[0], axes[1])));
  const projected = axes.map(a => c.vertices.map(i => dot(a, source.positions.slice(i * 3, i * 3 + 3))));
  const lows = projected.map(p => Math.min(...p)), highs = projected.map(p => Math.max(...p));
  const sizes = lows.map((x, k) => highs[k] - x), center = [0, 1, 2].map(k => axes.reduce((s, a, j) => s + a[k] * (lows[j] + highs[j]) / 2, 0));
  const p = roundedBox(material, 0, 0, 0, ...sizes, Math.min(radius, ...sizes.map(x => x * 0.12)), { seg: 1, res: 10, uv: 0.25 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const at = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = center[k] + axes.reduce((s, a, j) => s + a[k] * at[j], 0);
      p.normals[i + k] = axes.reduce((s, a, j) => s + a[k] * n[j], 0);
    }
  }
  setBounds(p);
  return p;
}

function keepCurved(source, c, material) {
  const remap = new Map(c.vertices.map((i, j) => [i, j]));
  const p = { material, positions: [...c.positions], normals: c.vertices.flatMap(i => sourceNormal(source, i)),
    uvs: c.vertices.flatMap(i => [source.positions[i * 3] * 5, source.positions[i * 3 + 1] * 5]),
    indices: source.indices.filter((_, i) => remap.has(source.indices[Math.floor(i / 3) * 3])).map(i => remap.get(i)),
  };
  // The source cable is a continuous tube exported with separate triangle normals.
  // Weld its coincident points to give it the smooth, round surface of a real cable.
  p.smooth = c.vertices.length > 500;
  setBounds(p); allParts().push(p); return p;
}

// Remove duplicate triangle vertices while retaining hard edges. The tiny material
// textures are deliberately seamless, so their bevel UVs can share vertices.
function weld(part) {
  const seen = new Map(), remap = [], positions = [], normals = [], uvs = [], used = new Set(part.indices);
  for (let i = 0; i < part.positions.length / 3; i++) {
    if (!used.has(i)) continue;
    const pos = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const key = (part.smooth ? pos : [...pos, ...n]).map(x => x.toFixed(7)).join(',');
    if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...pos); normals.push(...n); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2)); }
    else if (part.smooth) for (let k = 0; k < 3; k++) normals[seen.get(key) * 3 + k] += n[k];
    remap.push(seen.get(key));
  }
  if (part.smooth) for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...normalize(normals.slice(i, i + 3)));
  part.positions = positions; part.normals = normals; part.uvs = uvs; part.indices = part.indices.map(i => remap[i]);
}

export default async function make(row) {
  const source = readGlb(`${ORIGINALS}/${row.short}.glb`), variant = Number(row.short.slice(-3)) - 1;
  const materials = [], materialMap = new Map(), sourceComponents = source.parts.map(p => components(p));
  function material(c, texture) {
    const pbr = source.json.materials[c.material].pbrMetallicRoughness;
    const metallic = pbr.metallicFactor || 0, correction = metallic > 0.3 ? 1 - metallic : 1;
    const color = c.color.map((v, i) => v * (pbr.baseColorFactor?.[i] ?? 1) * correction);
    const key = `${texture}:${color.join(',')}`;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `Original-${row.short}-${c.material}-${materials.length}`, color: [...color, 1], texture });
    }
    return materialMap.get(key);
  }
  const colored = sourceComponents[0], metal = sourceComponents[1], weight = sourceComponents[2][0];
  const accent = material(colored[0], 0), wood = material(colored[1], 1), ivory = material(colored[4], 0);
  const navy = material(metal[0], 2), steel = material(metal[metal.length - 1], 2), red = material(weight, 0);
  const label = materials.length; materials.push({ name: 'Shared Korean bridge laboratory detail atlas', texture: 3 });
  const weightSeam = materials.length; materials.push({ name: 'Red load weight witness rings', color: [...weight.color.map(v => v * 0.78), 1], texture: 0 });
  for (let si = 0; si < source.parts.length; si++) {
    const p = source.parts[si];
    for (const [ci, c] of sourceComponents[si].entries()) {
      const isWood = si === 0 && (ci === 1 || ci === 3);
      const mat = material(c, isWood ? 1 : si === 1 ? 2 : 0);
      if (variant === 1 && si === 1 && ci >= 4 && ci < 18) keepCurved(p, c, mat);
      else if (c.vertices.length === 36) softenBox(p, c, mat, isWood ? 0.004 : si === 0 && ci < 5 ? 0.004 : 0.0014);
      else keepCurved(p, c, mat);
    }
  }

  const S = row.w / 1.5, deck = colored[4], deckTop = deck.max[1], deckFront = deck.max[2];
  const rb = (mat, x, y, z, w, h, d, r = 0.0015) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.22 });
  const bolt = (x, y, z, facing = 1, size = 0.008) => {
    const p = cylinder(steel, x, y, z, size * S, 0.002 * S, { axis: 'z', seg: 6, res: 10 });
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const tri = p.indices.slice(i, i + 3);
      if (!tri.every(j => p.normals[j * 3 + 2] * facing < -0.99)) indices.push(...tri);
    }
    p.indices = indices; return p;
  };

  // Bearing block joinery, paired fixing heads, and original-color foot mouldings.
  for (const ci of [0, 2]) {
    const foot = colored[ci], bearing = colored[ci + 1];
    for (const zsign of [-1, 1]) {
      const faceZ = zsign * (bearing.size[2] / 2 + 0.0008);
      for (const dx of [-0.102, 0.102]) bolt(bearing.center[0] + dx * S, bearing.center[1], faceZ, zsign, 0.006);
      sticker(label, ci === 0 ? `title${variant}` : 'caution', bearing.center[0], bearing.center[1], faceZ + zsign * 0.0006, (ci === 0 ? 0.174 : 0.12) * S, 0.044 * S, zsign > 0 ? '+z' : '-z');
    }
    for (const zsign of [-1, 1]) {
      const z = zsign * (bearing.size[2] / 2 - 0.035 * S);
      rb(navy, bearing.center[0], bearing.max[1] + 0.003 * S, z, 0.10 * S, 0.006 * S, 0.040 * S);
    }
  }

  // The deck remains ivory: printed measuring scales and one load target.
  for (const side of [-1, 1]) {
    sticker(label, 'ruler', 0, deckTop + 0.0006, side * (deckFront - 0.026 * S), 0.92 * S, 0.034 * S, 'up');
    sticker(label, `diagram${variant}`, 0.30 * S, deck.center[1], side * (deckFront + 0.0007), 0.25 * S, 0.054 * S, side > 0 ? '+z' : '-z');
    sticker(label, 'scale', -0.37 * S, deck.center[1], side * (deckFront + 0.0007), 0.105 * S, 0.05 * S, side > 0 ? '+z' : '-z');
  }
  sticker(label, 'target', 0, deckTop + 0.0008, 0, 0.112 * S, 0.112 * S, 'up');
  sticker(label, 'instructions', -0.30 * S, deckTop + 0.0008, 0, 0.205 * S, 0.103 * S, 'up');
  if (variant === 1) for (const x of [-0.56, 0.56]) for (const z of [-0.12, 0.12]) {
    cylinder(steel, x * S, deckTop - 0.0002, z * S, 0.004 * S, 0.002, { seg: 6, res: 10 });
  }

  // Captive collars connect the original load rod to the deck and to the weight.
  const wr = weight.size[0] / 2, wh = weight.size[1];
  rb(steel, 0, deck.min[1] - 0.001 * S, 0, 0.055 * S, 0.004 * S, 0.055 * S);
  cylinder(steel, 0, deck.min[1] - 0.002 * S, 0, 0.021 * S, 0.014 * S, { seg: 10, res: 10 });
  cylinder(steel, 0, weight.max[1] + 0.002 * S, 0, 0.020 * S, 0.007 * S, { seg: 10, res: 10 });
  for (const y of [weight.min[1] + wh * 0.08, weight.max[1] - wh * 0.08]) {
    cylinder(weightSeam, 0, y, 0, wr * 1.002, 0.0028 * S, { seg: 12, res: 10 });
  }
  for (const side of [-1, 1]) sticker(label, 'weight', 0, weight.center[1], side * (wr + 0.0004), 0.063 * S, 0.033 * S, side > 0 ? '+z' : '-z');

  // The four stout legs keep the source cross section; visible fasteners sit on it.
  for (const leg of metal.slice(0, 4)) {
    const sign = Math.sign(leg.center[2]);
    for (const y of [leg.min[1] + 0.045 * S, leg.max[1] - 0.037 * S]) bolt(leg.center[0], y, leg.center[2] + sign * (leg.size[2] / 2 + 0.0005), sign, 0.006);
    rb(navy, leg.center[0], leg.min[1] + 0.012 * S, leg.center[2], leg.size[0] + 0.003 * S, 0.014 * S, leg.size[2] + 0.003 * S);
  }

  if (variant === 0) {
    // Small joint washers follow the six Warren truss panels on both sides.
    const orange = material(colored[6], 0);
    for (const side of [-1, 1]) for (let i = 0; i <= 6; i++) {
      const x = (-0.576923 + i * 0.19230767) * S, y = i % 2 ? 0.958 * S : 0.675 * S;
      if (i > 0 && i < 6) rb(orange, x, y, side * 0.2017 * S, 0.026 * S, 0.021 * S, 0.002 * S, 0.003 * S);
      bolt(x, y, side * 0.2034 * S, side, 0.006);
    }
  } else if (variant === 1) {
    // Arch segment joints and the springing pins remain on the two green arches.
    for (const side of [-1, 1]) for (const ci of [5, 9, 13, 17, 21, 25, 28]) {
      const c = colored[ci + (side > 0 ? 24 : 0)];
      bolt(c.center[0], c.center[1], c.center[2] + side * (c.size[2] / 2 + 0.0008), side, 0.0055);
    }
  } else {
    // Short ferrules bridge the tiny export gap beneath each suspension hanger.
    for (const hanger of metal.slice(5, 20).filter(c => c.vertices.length === 84)) {
      cylinder(steel, hanger.center[0], deckTop + 0.002 * S, hanger.center[2], 0.008 * S, 0.010 * S, { seg: 8, res: 10 });
    }
    // Tower clamp collars retain the original blue and the original tower width.
    for (const tower of colored.slice(5)) {
      rb(accent, tower.center[0], tower.max[1] - 0.022 * S, tower.center[2], tower.size[0] + 0.004 * S, 0.020 * S, tower.size[2] + 0.004 * S);
      const sign = Math.sign(tower.center[2]);
      bolt(tower.center[0], tower.max[1] - 0.022 * S, tower.center[2] + sign * (tower.size[2] / 2 + 0.003 * S), sign, 0.0045);
    }
  }

  // Match catalog extents exactly (the originals differ by a few exporter microns).
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solid.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...solid.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = normalize([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k]; part.normals[i + k] = n[k]; }
    }
    weld(part); setBounds(part);
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Bridge point budget exceeded: ${points}`);
  return { materials, textures: [
    await paintTexture([255, 255, 255], { seed: 285, size: 128, chips: 1 }),
    await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { seed: 285, size: 128, marks: true }),
    await metalTexture([255, 255, 255], { seed: 285, size: 128 }),
    await atlas(),
  ], bake: { strength: 0.12 } };
}
