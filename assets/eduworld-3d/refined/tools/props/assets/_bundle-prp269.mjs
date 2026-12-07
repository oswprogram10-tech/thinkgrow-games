// Four street bins, measured from their individual originals. Shared neutral
// finishes modulate the original paint; no colour is borrowed from another bin.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { originalOf, copyOriginal, centerAtCatalog } from './_bundle-prp269-originals.mjs';

const small = { seg: 1, res: 1 };
const rb = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, small);
const bolt = (m, x, y, z, axis = 'z', radius = 0.0035) => cylinder(m, x, y, z, radius, 0.0025, { axis, seg: 6, res: 1 });

let sharedTextures;
function texturesOfBundle() {
  sharedTextures ??= (async () => {
    const neutralPaint = Array(3).fill(PALETTE.white[0]);
    const neutralSteel = Array(3).fill(PALETTE.steel.reduce((a, b) => a + b) / 3);
    const neutralWood = neutralPaint.map((value) => value / neutralPaint[0] * 255);
    const labels = [['캔', '깨끗하게'], ['플라스틱', '비우고 넣어요'], ['종이', '차곡차곡'], ['스마트 압축', '태양광으로 쾌적하게'],
      ['재활용', '분리배출'], ['일반', '쓰레기'], ['공원', '함께 깨끗하게'], ['안전 사용', '손을 넣지 마세요'],
      ['정상 · 확인 · 점검', '상태 표시'], ['태양광', 'SOLAR'], ['관리 01', '정기 점검'], ['발로 살짝', '발판']];
    const ink = `rgb(${PALETTE.charcoal.join(',')})`, paper = `rgb(${PALETTE.ivory.join(',')})`;
    const tiles = labels.map(([title, subtitle], i) => {
      const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
      return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${paper}"/><rect x="3" y="3" width="122" height="58" rx="5" fill="none" stroke="${ink}" stroke-width="1"/><text x="64" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${title.length > 8 ? 13 : title.length > 5 ? 18 : 24}" fill="${ink}">${title}</text><text x="64" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">${subtitle}</text></g>`;
    }).join('');
    return [await paintTexture(neutralPaint, { size: 128, chips: 1, seed: 269 }),
      await metalTexture(neutralSteel, { size: 128, seed: 269 }),
      await woodTexture({ ...WOODS.oak, base: neutralWood, grain: 0.035 }, { size: 128, seed: 269, marks: false }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">${tiles}</svg>`, 512, 192)];
  })();
  return sharedTextures;
}

function materialsOf() {
  const materials = [], cache = new Map();
  const material = (color, finish = 'paint', name = 'Original paint') => {
    const key = `${color.join(',')}|${finish}`;
    if (!cache.has(key)) {
      cache.set(key, materials.length);
      materials.push({ name, color, ...(finish === 'plain' ? {} : { texture: { paint: 0, metal: 1, wood: 2, label: 3 }[finish] }) });
    }
    return cache.get(key);
  };
  const label = material([1, 1, 1, 1], 'label', 'Shared Korean waste and maintenance labels');
  return { materials, material, label };
}

function sticker(material, tile, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), u = tile % 4, v = Math.floor(tile / 4);
  part.uvs = part.uvs.map((value, i) => i % 2 ? (v + value) / 3 : (u + value) / 4);
  return part;
}

function measuredBox(mat, part, radius = 0.003) {
  return rb(mat, ...part.center, ...part.size, radius);
}

// A real hollow hoop: the liner and ground remain visible through its opening.
function hoop(material, radius, y0, y1, thickness, segments = 12) {
  const profile = [[radius, y0], [radius, y1], [radius - thickness, y1], [radius - thickness, y0], [radius, y0]];
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i + 1) * Math.PI * 2 / segments, mid = (a + b) / 2;
    const [r0, y0p] = profile[j], [r1, y1p] = profile[j + 1], dr = r1 - r0, dy = y1p - y0p, length = Math.hypot(dr, dy);
    const normal = [Math.cos(mid) * dy / length, -dr / length, Math.sin(mid) * dy / length], base = P.length / 3;
    for (const [angle, r, y] of [[a, r0, y0p], [b, r0, y0p], [b, r1, y1p], [a, r1, y1p]]) {
      P.push(Math.cos(angle) * r, y, Math.sin(angle) * r); N.push(...normal); U.push(angle / (Math.PI * 2), y * 3);
    }
    I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-radius, y0, -radius], max: [radius, y1, radius] } };
  allParts().push(part);
  return part;
}

function squareBand(material, y, width = 0.51, height = 0.03, thickness = 0.015) {
  for (const sign of [-1, 1]) {
    rb(material, 0, y, sign * (width - thickness) / 2, width, height, thickness, 0.002);
    rb(material, sign * (width - thickness) / 2, y, 0, thickness, height, width - thickness * 2, 0.002);
  }
}

function makeThreeStream(row, source, bank) {
  const [shell, metal, mouths] = source, { material: mat, label } = bank;
  const yellow = mat(shell[0].color), blue = mat(shell[1].color), white = mat(shell[2].color, 'plain');
  const green = mat(shell[3].color), black = mat(metal[4].color), foot = mat(metal[0].color);
  const steel = mat(metal[8].color, 'metal', 'Original silver-grey metal hood and hardware');
  const dark = mat(mouths[0].color, 'plain');
  copyOriginal(shell[0], () => yellow);
  for (let i = 0; i < 4; i++) measuredBox(foot, metal[i], 0.003);
  // Continuous black base ring; the small feet sit under it, never out on stalks.
  cylinder(black, 0, 0.08, 0, 0.24, 0.08, { seg: 8, bevel: 0.002, res: 1 });
  for (let i = 5; i <= 7; i++) measuredBox(black, metal[i], 0.003);
  for (const [index, color, tile, facing] of [[1, blue, 1, '+z'], [3, green, 0, '+z'], [5, yellow, 2, '-z']]) {
    const p = shell[index], sign = facing === '+z' ? 1 : -1, x = p.center[0];
    measuredBox(color, p, 0.006); measuredBox(white, shell[index + 1], 0.002);
    sticker(label, tile, x, 0.579, sign * 0.247, 0.107, 0.044, facing);
    for (const y of [0.354, 0.592]) rb(steel, x - 0.061, y, sign * 0.244, 0.014, 0.027, 0.009, 0.002);
    for (const dx of [-0.055, 0.055]) bolt(steel, x + dx, 0.333, sign * 0.247, 'z', 0.003);
    rb(dark, x + 0.051, 0.469, sign * 0.246, 0.009, 0.016, 0.004, 0.002);
    rb(dark, x, 0.615, sign * 0.2456, 0.11, 0.0018, 0.0012, 0.0003);
  }
  // The measured twelve-sided silver hood has no square or flared white brim.
  copyOriginal(metal[8], () => steel, 12);
  for (const mouth of mouths) copyOriginal(mouth, () => dark);
  for (const x of [-0.095, 0.095]) bolt(steel, x, 0.801, 0.241, 'z', 0.0035);
}

function makeCompactor(row, source, bank) {
  const [housing, metal, lamps] = source, { material: mat, label } = bank;
  const ivory = mat(housing[0].color), teal = mat(housing[1].color);
  const frame = mat(metal[0].color), steel = mat(metal[1].color, 'metal'), dark = mat(metal[3].color, 'plain');
  const solar = mat(metal[6].color), lampsMat = lamps.map((p) => mat(p.color, 'plain'));
  measuredBox(ivory, housing[0], 0.012); measuredBox(teal, housing[1], 0.004);
  measuredBox(frame, metal[0], 0.004); measuredBox(steel, metal[1], 0.003);
  measuredBox(steel, metal[2], 0.006); measuredBox(dark, metal[3], 0.003);
  measuredBox(dark, metal[4], 0.002); measuredBox(frame, metal[5], 0.004); measuredBox(solar, metal[6], 0.004);
  lamps.forEach((p, i) => measuredBox(lampsMat[i], p, 0.001));
  // Flush service hinges, a keyway and a narrow gasket retain the original door.
  for (const y of [0.22, 0.61]) {
    rb(steel, -0.202, y, 0.247, 0.012, 0.05, 0.006, 0.002);
    bolt(steel, -0.202, y, 0.251, 'z', 0.0025);
  }
  rb(dark, 0.176, 0.48, 0.247, 0.014, 0.029, 0.005, 0.002);
  bolt(steel, 0.176, 0.487, 0.251, 'z', 0.004);
  sticker(label, 3, 0, 0.62, 0.246, 0.15, 0.075);
  sticker(label, 8, 0, 0.902, 0.253, 0.114, 0.024);
  sticker(label, 11, 0, 0.0508, 0.263, 0.12, 0.025, 'up');
  for (const x of [-0.06, 0, 0.06]) rb(frame, x, 0.0503, 0.268, 0.0018, 0.0006, 0.026, 0.0002);
  // Separate solar tiles and fine bus lines stay navy, on the original top panel.
  for (const x of [-0.145, 0, 0.145]) rb(dark, x, 1.0602, 0, 0.002, 0.0004, 0.414, 0.0001);
  for (const z of [-0.14, 0, 0.14]) rb(frame, 0, 1.0602, z, 0.414, 0.0004, 0.0018, 0.0001);
  for (const z of [-0.165, -0.11, -0.055]) rb(frame, 0.2305, 0.9, z, 0.0015, 0.007, 0.028, 0.0005);
  sticker(label, 10, 0, 0.18, -0.231, 0.075, 0.037, '-z');
  rb(frame, 0, 0.1, -0.2305, 0.34, 0.002, 0.001, 0.0003);
}

function makeTwinBin(row, source, bank) {
  const [shell, metal, throat] = source, { material: mat, label } = bank;
  const blue = mat(shell[0].color), green = mat(shell[1].color), white = mat(shell[2].color, 'plain');
  const foot = mat(metal[0].color), black = mat(metal[4].color), steel = mat(metal[6].color, 'metal');
  const post = mat(metal[8].color), dark = mat(throat[0].color, 'plain');
  measuredBox(blue, shell[0], 0.006); measuredBox(green, shell[1], 0.006);
  for (let i = 2; i < shell.length; i++) copyOriginal(shell[i], () => white);
  for (let i = 0; i < 4; i++) measuredBox(foot, metal[i], 0.002);
  measuredBox(black, metal[4], 0.004); measuredBox(foot, metal[5], 0.002);
  squareBand(steel, 0.195); squareBand(steel, 0.715);
  // The 4 cm square posts and square pyramid canopy retain their source sizes.
  for (let i = 8; i < 12; i++) measuredBox(post, metal[i], 0.003);
  copyOriginal(metal[12], (color) => mat(color, color[0] > 0.5 ? 'metal' : 'paint'));
  copyOriginal(throat[0], () => dark);
  for (const [x, tile] of [[-0.12, 4], [0.12, 5]]) for (const sign of [-1, 1]) {
    sticker(label, tile, x, 0.323, sign * 0.241, 0.116, 0.055, sign > 0 ? '+z' : '-z');
    for (const y of [0.28, 0.64]) rb(steel, x - 0.084, y, sign * 0.241, 0.011, 0.032, 0.006, 0.002);
    bolt(steel, x + 0.083, 0.44, sign * 0.243, 'z', 0.003);
    rb(dark, x + 0.083, 0.433, sign * 0.242, 0.0018, 0.009, 0.002, 0.0003);
    rb(dark, x, 0.748, sign * 0.2408, 0.188, 0.0016, 0.0016, 0.0003);
  }
  for (const y of [0.195, 0.715]) for (const x of [-0.223, 0.223]) for (const sign of [-1, 1]) bolt(steel, x, y, sign * 0.255, 'z', 0.0035);
}

function makeWoodBarrel(row, source, bank) {
  const [slats, ironParts, brassParts] = source, { material: mat, label } = bank;
  const wood = mat(slats[0].color, 'wood', 'Original warm brown wood with fine grain');
  const iron = mat(ironParts[0].color), brass = mat(ironParts[7].color, 'paint'), liner = mat(brassParts[0].color, 'plain');
  // Each slat keeps the original unrotated 6 x 6 cm section and 62 cm height.
  for (const [index, slat] of slats.entries()) {
    const part = measuredBox(wood, slat, 0.0035);
    // The style recipe's grain runs along u: turn it to follow the long slat.
    for (let i = 0; i < part.positions.length / 3; i++) {
      const [x, y, z] = part.positions.slice(i * 3, i * 3 + 3);
      const [nx, ny] = part.normals.slice(i * 3, i * 3 + 3);
      part.uvs[i * 2] = Math.abs(ny) > 0.7 ? x * 6 : y / 0.44 + index * 0.137;
      part.uvs[i * 2 + 1] = Math.abs(ny) > 0.7 ? z * 6 : (Math.abs(nx) > 0.7 ? z : x) / 0.11 + index * 0.173;
    }
  }
  for (let i = 0; i < 4; i++) measuredBox(iron, ironParts[i], 0.003);
  hoop(iron, 0.22, 0.05, 0.12, 0.045);
  for (const part of [ironParts[5], ironParts[6], ironParts[8]]) hoop(iron, part.size[0] / 2, part.min[1], part.max[1], 0.016);
  measuredBox(brass, ironParts[7], 0.004);
  for (let i = 9; i < 13; i++) measuredBox(iron, ironParts[i], 0.003);
  // Annular source top, OPEN at its 24 cm centre. There is no cap or dome.
  copyOriginal(ironParts[13], () => iron);
  // Two narrow cross arms support the source hexagonal finial over that opening.
  for (const turn of [0, 90]) transform(rb(iron, 0, 0.988, 0, 0.244, 0.006, 0.011, 0.001), { rotY: turn });
  copyOriginal(brassParts[1], () => brass);
  copyOriginal(brassParts[0], () => liner);
  cylinder(liner, 0, 0.123, 0, 0.19, 0.004, { seg: 12, res: 1 });
  // Small fasteners, pedal grip and restrained park plaque leave the wood clear.
  for (const y of [0.366, 0.735]) for (const [x, z, axis] of [[0, 0.2412, 'z'], [0, -0.2412, 'z'], [0.2412, 0, 'x'], [-0.2412, 0, 'x']]) bolt(brass, x, y, z, axis, 0.003);
  for (const x of [-0.035, 0, 0.035]) rb(iron, x, 0.0605, 0.246, 0.003, 0.001, 0.05, 0.0003);
  rb(iron, 0, 0.639, 0.241, 0.114, 0.052, 0.004, 0.002);
  sticker(label, 6, 0, 0.639, 0.244, 0.106, 0.046);
  rb(iron, -0.028, 0.195, 0.239, 0.009, 0.075, 0.005, 0.002);
  rb(iron, -0.028, 0.665, 0.239, 0.009, 0.075, 0.005, 0.002);
  rb(iron, 0.026, 0.515, 0.241, 0.012, 0.033, 0.004, 0.002);
  bolt(brass, 0.026, 0.521, 0.244, 'z', 0.0035);
}

const makers = {
  'prop-street-trashbin-002': makeThreeStream,
  'prop-street-trashbin-004': makeCompactor,
  'prop-street-trashbin-001': makeTwinBin,
  'prop-street-trashbin-003': makeWoodBarrel,
};

export default async function make(row) {
  const maker = makers[row.short];
  if (!maker) throw Error(`No prp269 builder for ${row.short}`);
  const source = await originalOf(row), bank = materialsOf();
  maker(row, source, bank);
  centerAtCatalog(row);
  return { materials: bank.materials, textures: await texturesOfBundle(), bake: { strength: 0.04 } };
}
