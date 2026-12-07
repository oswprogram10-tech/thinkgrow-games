// Accessibility and care transport. Dimensions, ends, and colour assignments were
// measured independently from all six original GLBs, including their COLOR_0 data.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import { stretcher } from './_bundle-prp188-stretcher.mjs';
import { wheelchair } from './_bundle-prp188-wheelchair.mjs';

// Keep individual source records: variants must never inherit a sibling's colour.
const ORIGINAL = {
  'v96-wheeled-patient-stretcher-001-v1': { colour: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], railPosts: 4 },
  'v96-wheeled-patient-stretcher-003-v1': { colour: [0.68668532371521, 0.5028864741325378, 0.577580451965332], railPosts: 6 },
  'v96-wheeled-patient-stretcher-002-v1': { colour: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], railPosts: 5 },
  'v96-powered-wheelchair-001-v1': { colour: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], seatWidth: 0.49, backHeight: 0.5 },
  'v96-powered-wheelchair-003-v1': { colour: [0.68668532371521, 0.5028864741325378, 0.577580451965332], seatWidth: 0.54, backHeight: 0.36, basket: true },
  'v96-powered-wheelchair-002-v1': { colour: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], seatWidth: 0.515, backHeight: 0.6, headrest: true },
};
const SOURCE = {
  frame: [0.3324515223503113, 0.40724021196365356, 0.43965718150138855],
  ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
  tyre: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
  dark: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
  wood: [0.6038273572921753, 0.4507857859134674, 0.28744083642959595],
};
export const M = { PAINT: 0, CLOTH: 1, IVORY: 2, FRAME: 3, TYRE: 4, DARK: 5, RIM: 6, SEAM: 7, HEM: 8, PRINT: 9, WOOD: 10 };
const coarse = { seg: 1, res: 10, uv: 0.28 };
export const rb = (mat, x, y, z, w, h, d, r = 0.006, options = {}) => roundedBox(mat, x, y, z, w, h, d, r, { ...coarse, ...options });
export const cy = (mat, x, y, z, radius, length, axis = 'y', seg = 10, bevel = 0) => cylinder(mat, x, y, z, radius, length, { axis, seg, bevel, res: 10, uv: 0.2 });

// A rounded rectangular beam or a tube between two measured endpoints.
export function link(mat, a, b, width, square = false, depth = width) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const p = square ? rb(mat, 0, 0, 0, width, length, depth, Math.min(width, depth) * 0.16) : cy(mat, 0, 0, 0, width / 2, length, 'y', 8);
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2),
  });
}

// All six files share the same neutral finish maps and the same opaque print atlas.
// Neutral maps are tinted by the original linear colour, not by a replacement palette.
async function atlas() {
  const c = (key) => '#' + PALETTE[key].map(n => n.toString(16).padStart(2, '0')).join('');
  const tile = (i, content, bg = c('ivory')) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 64})"><rect width="128" height="64" fill="${bg}"/>${content}</g>`;
  const text = (s, y, size = 20, fill = c('navy')) => `<text x="64" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${s}</text>`;
  const border = `<rect x="3" y="3" width="122" height="58" rx="7" fill="none" stroke="${c('steel')}" stroke-width="2"/>`;
  const tiles = [
    tile(0, border + text('이동 들것', 29, 23) + text('보건실 · 안전 이동', 50, 13)),
    tile(1, border + text('안전 잠금', 29, 22) + text('딸깍! 확인해요', 49, 13)),
    tile(2, `<rect x="6" y="9" width="20" height="44" rx="6" fill="${c('clay')}"/>` + text('브레이크', 31, 18) + text('꾹 눌러요', 49, 12)),
    tile(3, border + text('전동 휠체어', 28, 20) + text('천천히 함께', 49, 15)),
    tile(4, `<rect x="4" y="4" width="120" height="56" rx="10" fill="${c('navy')}"/><rect x="16" y="13" width="36" height="16" rx="3" fill="${c('charcoal')}"/><path d="M21 17v8m9-8v8m9-8v8" stroke="${c('mint')}" stroke-width="5"/><circle cx="97" cy="21" r="10" fill="${c('sky')}"/><path d="M97 13v9m-5-6a7 7 0 1 0 10 0" stroke="${c('ivory')}" fill="none" stroke-width="2"/>` + text('저속', 50, 14, c('ivory')), c('navy')),
    tile(5, border + text('충전  24V', 29, 21) + `<path d="M37 41h54m-48-5v12m12-12v12m12-12v12m12-12v12" stroke="${c('teal')}" stroke-width="3"/>`),
    tile(6, border + text('돌봄 꾸러미', 28, 20) + text('차곡차곡 담아요', 49, 13)),
    tile(7, `<path d="M18 12h12v12h12v12H30v12H18V36H6V24h12z" fill="${c('sage')}"/>` + `<text x="82" y="29" font-family="WenQuanYi Zen Hei" font-size="21" fill="${c('navy')}" text-anchor="middle">보건실</text><text x="82" y="49" font-family="WenQuanYi Zen Hei" font-size="14" fill="${c('navy')}" text-anchor="middle">CARE 01</text>`),
    tile(8, border + text('손잡이', 30, 23) + text('함께 이동해요', 50, 13)),
    tile(9, `<path d="M8 18h112M8 32h112M8 46h112" stroke="${c('navy')}" stroke-width="5"/>`, c('steel')),
    tile(10, border + text('점검 완료', 29, 22) + text('매일 확인해요', 49, 13)),
    tile(11, `<path d="M18 18h92M18 32h92M18 46h92" stroke="${c('steel')}" stroke-width="2" stroke-dasharray="5 4"/>`),
    tile(12, border + text('01', 46, 40)),
    tile(13, border + text('02', 46, 40)),
    tile(14, border + text('03', 46, 40)),
    tile(15, border + text('발 받침', 30, 22) + text('발을 올려요', 50, 13)),
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${tiles.join('')}</svg>`, 512, 256);
}

export function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing), u = (tile % 4) * 128 + 1, v = Math.floor(tile / 4) * 64 + 1;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * 126) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * 62) / 256;
  }
  return p;
}

// Geometric seams stay the same hue as the upholstery or ivory mattress.
export function piping(mat, x, y, z, w, d, thickness = 0.003) {
  for (const s of [-1, 1]) {
    rb(mat, x + s * (w / 2 - thickness), y, z, thickness, thickness, d - 0.016, thickness / 3);
    rb(mat, x, y, z + s * (d / 2 - thickness), w - 0.016, thickness, thickness, thickness / 3);
  }
}

export function wheel(x, y, z, radius, outerX, small = false) {
  const s = Math.sign(x), yr = small ? 0.058495674730909414 : radius === 0.09 ? 0.08774351209636412 : 0.13648990770545533;
  const tire = cy(M.TYRE, x, y, z, radius, 0.13, 'x', 16, small ? 0.004 : 0.008);
  // Original 14-sided tyres have these exact vertical and longitudinal extents.
  for (let i = 0; i < tire.positions.length; i += 3) tire.positions[i + 1] = y + (tire.positions[i + 1] - y) * yr / radius;
  transform(tire, {});
  const rimX = s * (outerX - 0.027), hubX = s * (outerX - 0.01), rr = radius * 0.6;
  cy(M.RIM, rimX, y, z, rr, 0.018, 'x', 12);
  cy(M.DARK, hubX, y, z, radius * 0.32, 0.02, 'x', 10);
  cy(M.RIM, s * (outerX - 0.002), y, z, radius * 0.135, 0.004, 'x', 8);
  if (!small) for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3;
    cy(M.FRAME, s * (outerX - 0.016), y + Math.sin(a) * rr * 0.72, z + Math.cos(a) * rr * 0.72, 0.005, 0.004, 'x', 6);
  }
}

// Weld the coincident bevel vertices. The finish maps are deliberately neutral,
// so a common UV at a bevel corner has no visible directional seam.
function compactAndFit(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts.filter(p => !p.decal)) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const origin = [(hi[0] + lo[0]) / 2, lo[1], (hi[2] + lo[2]) / 2];
  for (const p of parts) {
    if (p.decal) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      if (p.positions[i + k] < lo[k] - 1e-6 || p.positions[i + k] > hi[k] + 1e-6) throw Error(`${row.short}: label exceeds catalog bounds`);
    }
    const pos = [], norm = [], uv = [], map = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = [0, 1, 2].map(k => (p.positions[i * 3 + k] - origin[k]) * scale[k]);
      const n = [0, 1, 2].map(k => p.normals[i * 3 + k] / scale[k]), len = Math.hypot(...n);
      const normal = n.map(v => v / len), key = [...at, ...normal].map(v => v.toFixed(7)).join(',');
      let j = p.decal ? undefined : map.get(key);
      if (j === undefined) { j = pos.length / 3; map.set(key, j); pos.push(...at); norm.push(...normal); uv.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
      remap[i] = j;
    }
    p.positions = pos; p.normals = norm; p.uvs = uv;
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(j => remap[j]);
      if (a === b || a === c || b === c) continue;
      const u = [0, 1, 2].map(k => pos[b * 3 + k] - pos[a * 3 + k]);
      const v = [0, 1, 2].map(k => pos[c * 3 + k] - pos[a * 3 + k]);
      const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      if (area > 1e-12) indices.push(a, b, c);
    }
    p.indices = indices;
    p.box = { min: [0, 1, 2].map(k => Math.min(...pos.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...pos.filter((_, i) => i % 3 === k))) };
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`${row.short}: ${count} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${count} POSITION points`);
}

export default async function make(row) {
  const look = ORIGINAL[row.short];
  if (!look) throw Error('Unknown prp188 model: ' + row.short);
  // The game decodes base-colour maps as sRGB, while the original COLOR_0
  // values and glTF factors are linear. Compensate each channel in linear space.
  const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const tint = (rgb, strength = 1) => [...rgb.map((v, k) => v * strength / linear(PALETTE.white[k] / 255)), 1];
  const materials = [
    { name: 'Original variant body colour', texture: 0, color: tint(look.colour) },
    { name: 'Original variant upholstery colour', texture: 2, color: tint(look.colour) },
    { name: 'Original warm ivory mattress', texture: 2, color: tint(SOURCE.ivory) },
    { name: 'Original steel frame', texture: 1, color: tint(SOURCE.frame) },
    { name: 'Original rubber tyres', texture: 0, color: tint(SOURCE.tyre) },
    { name: 'Original dark fittings', texture: 0, color: tint(SOURCE.dark) },
    { name: 'Original ivory wheel hubs', texture: 1, color: tint(SOURCE.ivory) },
    { name: 'Upholstery piping and stitching', texture: 2, color: tint(look.colour, 0.82) },
    { name: 'Ivory mattress edge stitching', texture: 2, color: tint(SOURCE.ivory, 0.82) },
    { name: 'Shared Korean labels and controls', texture: 3 },
  ];
  const textures = [
    await paintTexture(PALETTE.white, { seed: 188, size: 128, chips: 1 }),
    await metalTexture(PALETTE.white, { seed: 188, size: 128 }),
    await fabricTexture(PALETTE.white, { seed: 188, size: 128 }),
    await atlas(),
  ];
  if (look.basket) {
    materials.push({ name: 'Original warm tan basket base', texture: 4, color: tint(SOURCE.wood) });
    textures.push(await woodTexture({ base: PALETTE.white, grain: 0.035 }, { size: 128, seed: 188, marks: false }));
  }
  if (row.short.includes('stretcher')) stretcher(row, look);
  else wheelchair(row, look);
  compactAndFit(row);
  return { materials, textures, bake: { strength: 0.24, far: 0.20, rays: 32 } };
}
