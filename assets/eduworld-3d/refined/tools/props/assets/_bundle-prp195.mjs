// Construction, road and painting figures. All six original poses and individual
// palettes are retained; the shared script adds small, practical work details.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, fabricTexture, paintTexture, woodTexture, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp195-source.mjs';

const key = c => c.map(v => Math.round(v * 255)).join('/');
const linear = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
const srgb = c => c.map(v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const tiny = { seg: 1, res: 2, uv: 0.12 };
const round = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, tiny);
const pin = (m, x, y, z, r = 0.004, axis = 'z') => cylinder(m, x, y, z, r, 0.0024, { axis, seg: 8, res: 2 });

// Intersect the original's triangles so patches sit on sloped cloth and helmets.
function surface(c, x, y, axis = 2, back = false) {
  const [uAxis, vAxis] = axis === 2 ? [0, 1] : [0, 2];
  const hits = [];
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[vAxis] - d[vAxis]) * (a[uAxis] - d[uAxis]) + (d[uAxis] - b[uAxis]) * (a[vAxis] - d[vAxis]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[vAxis] - d[vAxis]) * (x - d[uAxis]) + (d[uAxis] - b[uAxis]) * (y - d[vAxis])) / det;
    const v = ((d[vAxis] - a[vAxis]) * (x - d[uAxis]) + (a[uAxis] - d[uAxis]) * (y - d[vAxis])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) hits.push(u * a[axis] + v * b[axis] + (1 - u - v) * d[axis]);
  }
  return hits.length ? (back ? Math.min(...hits) : Math.max(...hits)) : (back ? c.min[axis] : c.max[axis]);
}
const surfaceZ = (c, x, y, back = false) => surface(c, x, y, 2, back);
const surfaceY = (c, x, z) => surface(c, x, z, 1);

async function atlasTexture(ivory) {
  // The ivory is read from the current original, and is identical in all six.
  const paper = hex(srgb(ivory)), ink = hex(PALETTE.navy), metal = hex(PALETTE.teal);
  let content = '';
  const labels = ['현장', '도로', '도장', '안전', '', '도로 안전', '도장 작업', '현장 기술', '안전 제일', '공구', '도로', '', '측정', '수성', '안전 확인', '도장'];
  for (let i = 0; i < 16; i++) {
    let g = `<rect width="128" height="128" fill="${paper}"/>`;
    if (i < 3) {
      g += `<rect x="6" y="6" width="116" height="116" rx="5" fill="none" stroke="${ink}" stroke-width="2"/><path d="M15 21h19v19H15zM42 24h67M42 35h49" fill="none" stroke="${metal}" stroke-width="4"/><text x="64" y="83" font-size="37" text-anchor="middle" fill="${ink}">${labels[i]}</text><text x="64" y="110" font-size="15" text-anchor="middle" fill="${ink}">작업팀 0${i + 1}</text>`;
    } else if (i === 3) {
      g += `<path d="M16 15h96v96H16z" fill="none" stroke="${ink}" stroke-width="4"/><path d="m28 41 12 12 23-27" fill="none" stroke="${metal}" stroke-width="6"/><text x="64" y="92" font-size="35" text-anchor="middle" fill="${ink}">안전</text>`;
    } else if (i === 4) {
      g += `<text x="64" y="15" font-size="12" text-anchor="middle" fill="${ink}">현장 도면</text><g stroke="${metal}" stroke-width="0.55" opacity=".3">`;
      for (let n = 17; n < 119; n += 10) g += `<path d="M${n} 20v90M12 ${n + 9}h104"/>`;
      g += `</g><g stroke="${ink}" stroke-width="1.2" fill="none"><path d="M12 104h101M12 101v6M113 101v6M119 29v63M116 29h6M116 92h6"/><path d="M14 116h57m7 0h34M88 109v13M102 109v13"/></g><text x="40" y="112" font-size="7" fill="${ink}">1 : 100</text><text x="110" y="123" font-size="7" text-anchor="end" fill="${ink}">확인 01</text>`;
    } else if (i === 11) {
      g += `<path d="M13 9v110" stroke="${ink}" stroke-width="2"/>`;
      for (let n = 0; n < 11; n++) g += `<path d="M13 ${12 + n * 10}h${n % 5 === 0 ? 36 : 21}" stroke="${ink}" stroke-width="2"/>`;
      g += `<text x="91" y="72" transform="rotate(-90 91 72)" text-anchor="middle" font-size="15" fill="${ink}">30 cm</text>`;
    } else {
      const size = i === 5 || i === 6 || i === 7 || i === 8 || i === 14 ? 24 : 34;
      g += `<rect x="6" y="28" width="116" height="72" rx="7" fill="none" stroke="${metal}" stroke-width="2"/><text x="64" y="73" text-anchor="middle" fill="${ink}" font-size="${size}">${labels[i]}</text>`;
    }
    content += `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})">${g}</g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${content}</g></svg>`, 512, 512);
}

function label(m, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => (v * 0.98 + 0.01 + (i % 2 ? Math.floor(tile / 4) : tile % 4)) / 4);
  return p;
}

function finish(row) {
  const parts = allParts();
  // Duplicate bevel-boundary vertices can be shared: all repeating surface
  // textures use the same small, neutral grain and need no separate UV seams.
  for (const p of parts) {
    if (p.decal) continue;
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const pos = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const k = [...pos, ...n].map(v => v.toFixed(6)).join('/');
      if (!seen.has(k)) { seen.set(k, positions.length / 3); positions.push(...pos); normals.push(...n); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
      remap.push(seen.get(k));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  }
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => (v - center[i % 3]) * scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp195 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const technician = row.short.includes('construction-site-technician');
  const painter = row.short.includes('painting-worker');
  const role = technician ? 0 : painter ? 2 : 1;
  const original = readOriginal(row.short), cs = original.components;
  const torso = cs[13], X = torso.center[0], Z = torso.center[2], S = row.h / 1.77;
  const uniformKey = key(torso.color), pantsKey = key(cs[1].color);
  const ivoryC = cs.find(c => key(c.color) === '218/204/175').color;
  const tanC = cs.find(c => key(c.color) === '154/108/62').color;
  const slateC = cs.find(c => key(c.color) === '85/109/118').color;
  const materials = [], materialMap = new Map();
  const bases = [linear(PALETTE.white), linear(PALETTE.white), linear(WOODS.oak.base)];
  function mat(c, texture) {
    const k = key(c) + ':' + (texture ?? 'matte');
    if (!materialMap.has(k)) {
      materialMap.set(k, materials.length);
      materials.push({ name: `original-${k}`, color: [...c.map((v, i) => v / (texture === undefined ? 1 : bases[texture][i])), 1], ...(texture === undefined ? {} : { texture }) });
    }
    return materialMap.get(k);
  }
  const uniform = mat(torso.color, 0), thread = mat(torso.color.map(v => v * 0.78));
  const dark = mat(cs[1].color), rubber = mat(cs[1].color.map(v => v * 0.64));
  const ivory = mat(ivoryC), tan = mat(tanC, 0), tanThread = mat(tanC.map(v => v * 0.72));
  const slate = mat(slateC, 1);
  const steel = mat(linear(PALETTE.steel));
  const atlas = materials.length; materials.push({ name: 'shared Korean work labels and scale markings', texture: 3 });

  // Work from each original separately: colour never comes from its sibling.
  cs.forEach(c => {
    const color = key(c.color);
    const cloth = (color === uniformKey && c.center[1] < row.h * 0.81) || (color === pantsKey && c.center[1] > 0.18 && c.center[1] < 1.05);
    const wood = color === key(tanC) && c.size[1] > 0.3 && c.size[0] < 0.05;
    const helmet = color === uniformKey && c.center[1] > row.h * 0.9 || color === '177/149/100';
    const roller = painter && color === key(ivoryC) && c.size[0] > 0.18 && c.size[1] > 0.07;
    const texture = wood ? 2 : cloth || color === key(tanC) || roller ? 0 : helmet ? 1 : undefined;
    const m = mat(c.color, texture);
    if (c.uniquePositions === 8) {
      const radius = Math.min(0.007, Math.min(...c.size) * 0.24);
      round(m, ...c.center, ...c.size, radius);
    } else allParts().push(sourcePart(c, m));
  });

  const front = torso.max[2] + 0.003;
  // Same-colour folded collar, central placket, zip pull and a pen in the vest.
  for (const side of [-1, 1]) {
    const x = X + side * 0.045 * S, y = torso.max[1] - 0.025 * S;
    const z = surfaceZ(torso, x, y) + 0.004;
    transform(round(uniform, x, y, z, 0.067 * S, 0.033 * S, 0.012, 0.005), { rotZ: side * 24, about: [x, y, z] });
  }
  round(thread, X, torso.center[1] + 0.006, front, 0.004, torso.size[1] * 0.78, 0.004, 0.001);
  round(slate, X + 0.005, torso.max[1] - 0.109 * S, front + 0.002, 0.015, 0.021, 0.007, 0.003);
  const badge = cs.find(c => key(c.color) === key(ivoryC) && c.uniquePositions === 8 && c.size[0] > 0.08 && c.size[0] < 0.1 && c.size[1] > 0.06 && c.size[1] < 0.08);
  if (badge) {
    label(atlas, role, badge.center[0], badge.center[1], badge.max[2] + 0.0005, badge.size[0] * 0.9, badge.size[1] * 0.87);
    round(slate, badge.center[0], badge.max[1] - 0.001, badge.max[2], 0.018, 0.007, 0.006, 0.002);
  }
  const panels = cs.filter(c => key(c.color) === uniformKey && c.uniquePositions === 8 && c.size[1] > 0.3 && c.size[0] < 0.16);
  for (const panel of panels) {
    const z = panel.max[2] + 0.0006;
    box(thread, panel.min[0] + 0.008, panel.center[1], z, 0.0016, panel.size[1] * 0.84, 0.0014);
    box(thread, panel.center[0], panel.min[1] + 0.01, z, panel.size[0] * 0.8, 0.0016, 0.0014);
  }
  const bands = cs.filter(c => key(c.color) === key(ivoryC) && c.uniquePositions === 8 && c.size[0] > 0.36 && c.size[1] < 0.03);
  const bandThread = mat(ivoryC.map(v => v * 0.77));
  for (const band of bands) for (const side of [-1, 1]) box(bandThread, band.center[0], band.center[1] + side * band.size[1] * 0.31, band.max[2] + 0.0003, band.size[0] * 0.96, 0.0012, 0.0012);
  const penX = X + 0.13 * S, penY = torso.max[1] - 0.13 * S;
  const pocketZ = Math.max(...panels.map(p => p.max[2])) + 0.005;
  round(uniform, penX, penY - 0.025, pocketZ, 0.075, 0.064, 0.012, 0.006);
  round(dark, penX - 0.016, penY + 0.019, pocketZ, 0.007, 0.049, 0.007, 0.002);
  round(steel, penX - 0.013, penY + 0.02, pocketZ + 0.005, 0.003, 0.022, 0.003, 0.001);
  box(thread, penX, penY - 0.001, pocketZ + 0.007, 0.065, 0.0016, 0.002);
  for (const side of [-1, 1]) box(thread, penX + side * 0.029, penY - 0.026, pocketZ + 0.006, 0.0015, 0.043, 0.0015);
  box(thread, penX, penY - 0.047, pocketZ + 0.006, 0.058, 0.0015, 0.0015);

  const backY = torso.max[1] - 0.11 * S, backZ = surfaceZ(torso, X, backY, true) - 0.0007;
  label(atlas, 5 + (role === 0 ? 2 : role === 1 ? 0 : 1), X, backY, backZ, 0.164 * S, 0.044 * S, '-z');
  box(thread, X, torso.max[1] - 0.055, torso.min[2] - 0.0006, torso.size[0] * 0.68, 0.0018, 0.0014);
  box(thread, X, torso.center[1] - 0.049, torso.min[2] - 0.0006, 0.0018, torso.size[1] * 0.45, 0.0014);

  // Original helmets stay tan for construction/road and uniform-coloured for painters.
  const helmet = cs.find(c => c.center[1] > row.h * 0.93 && c.size[0] > 0.3 && c.size[1] > 0.15);
  const helmetMat = mat(helmet.color, 1), vent = mat(helmet.color.map(v => v * 0.55));
  const hy = helmet.center[1] + 0.004 * S;
  label(atlas, 3, helmet.center[0], hy, surfaceZ(helmet, helmet.center[0], hy) + 0.001, 0.040, 0.040);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const x = helmet.center[0] + side * (0.073 + j * 0.021) * S, y = helmet.center[1] - 0.007;
      box(vent, x, y, surfaceZ(helmet, x, y) + 0.0005, 0.008, 0.011, 0.0018);
    }
    const x = helmet.center[0] + side * 0.054 * S, z = helmet.center[2] - 0.005;
    round(helmetMat, x, surfaceY(helmet, x, z) + 0.0005, z, 0.010, 0.005, 0.112, 0.002);
  }

  // A small rear ratchet and side attachment pins distinguish a work helmet
  // from a plain hat. The source-coloured shell remains fully visible.
  const ratchetY = helmet.center[1] - 0.011 * S;
  const ratchetZ = surfaceZ(helmet, helmet.center[0], ratchetY, true);
  round(vent, helmet.center[0], ratchetY, ratchetZ - 0.001, 0.078, 0.012, 0.004, 0.003);
  round(helmetMat, helmet.center[0], ratchetY, ratchetZ - 0.004, 0.029, 0.019, 0.008, 0.005);
  pin(steel, helmet.center[0], ratchetY, ratchetZ - 0.009, 0.0032);
  for (const side of [-1, 1]) {
    pin(steel, helmet.center[0] + side * helmet.size[0] * 0.464, helmet.center[1] - 0.026 * S, helmet.center[2] + 0.004, 0.004, 'x');
  }
  // Small cuff snaps follow the actual source sleeve, including raised arms.
  const cuffs = cs.filter(c => key(c.color) === uniformKey && c.uniquePositions === 32 && c.size[0] > 0.10 && c.size[0] < 0.12 && c.size[1] > 0.10 && c.size[1] < 0.13 && c.center[1] < 1.3 * S);
  cuffs.forEach(cuff => {
    pin(slate, cuff.center[0], cuff.center[1], cuff.max[2] + 0.0004, 0.0036);
  });

  // Add inset rubber soles and two short lace bars without changing shoe placement.
  for (const shoe of [cs[0], cs[6]]) {
    const sole = sourcePart(shoe, rubber);
    sole.positions = sole.positions.map((v, i) => i % 3 === 1 ? v * 0.22 : v);
    sole.box = { min: [...shoe.min], max: [shoe.max[0], shoe.max[1] * 0.22, shoe.max[2]] };
    allParts().push(sole);
    for (let j = 0; j < 2; j++) {
      const z = shoe.center[2] + 0.016 + j * 0.018;
      round(slate, shoe.center[0], surfaceY(shoe, shoe.center[0], z) + 0.0008, z, shoe.size[0] * 0.4, 0.003, 0.004, 0.001);
    }
    box(slate, shoe.center[0], 0.037, shoe.max[2] - 0.005, shoe.size[0] * 0.53, 0.002, 0.004);
    round(dark, shoe.center[0], shoe.max[1] - 0.027, shoe.min[2] + 0.009, 0.020, 0.030, 0.008, 0.003);
    box(slate, shoe.center[0], 0.038, shoe.min[2] + 0.003, shoe.size[0] * 0.48, 0.002, 0.003);
  }

  // Original waist pouches keep their own tan or slate colour and original position.
  const pouches = cs.filter(c => c.uniquePositions === 8 && c.center[1] > 0.88 * S && c.center[1] < 1.01 * S && c.size[0] > 0.12 && c.size[0] < 0.15 && c.size[1] > 0.16);
  for (const pouch of pouches) {
    const m = mat(pouch.color, key(pouch.color) === key(tanC) ? 0 : undefined);
    const seam = mat(pouch.color.map(v => v * 0.73));
    round(m, pouch.center[0], pouch.max[1] - 0.024, pouch.max[2] + 0.002, pouch.size[0] * 0.88, 0.035, 0.009, 0.006);
    for (const side of [-1, 1]) {
      box(seam, pouch.center[0] + side * pouch.size[0] * 0.38, pouch.center[1] - 0.01, pouch.max[2] + 0.0008, 0.002, pouch.size[1] * 0.65, 0.002);
      pin(steel, pouch.center[0] + side * pouch.size[0] * 0.30, pouch.max[1] - 0.023, pouch.max[2] + 0.007, 0.0033);
    }
    box(seam, pouch.center[0], pouch.min[1] + 0.012, pouch.max[2] + 0.001, pouch.size[0] * 0.74, 0.002, 0.002);
  }

  if (technician) {
    const clipboard = cs.find(c => key(c.color) === key(ivoryC) && c.uniquePositions === 8 && c.size[0] > 0.3 && c.size[1] > 0.25);
    label(atlas, 4, clipboard.center[0], clipboard.center[1], clipboard.max[2] + 0.0004, clipboard.size[0] * 0.95, clipboard.size[1] * 0.94);
    const clip = cs.find(c => key(c.color) === key(slateC) && c.size[0] > 0.12 && c.size[0] < 0.14 && c.size[1] < 0.03);
    round(steel, clip.center[0], clip.center[1] + 0.001, clip.max[2] + 0.001, clip.size[0] * 0.64, 0.007, 0.005, 0.002);
    for (const side of [-1, 1]) pin(steel, clip.center[0] + side * clip.size[0] * 0.38, clip.center[1], clip.max[2], 0.003);
    // Recessed tan tool loops, with a compact carpenter's pencil in the first one.
    const loops = cs.filter(c => key(c.color) === key(tanC) && c.uniquePositions === 8 && c.size[0] < 0.06);
    loops.forEach((loop, i) => {
      box(tanThread, loop.center[0], loop.max[1] - 0.01, loop.max[2] + 0.0006, loop.size[0] * 0.75, 0.002, 0.002);
      pin(steel, loop.center[0], loop.min[1] + 0.013, loop.max[2] + 0.001, 0.003);
      if (i === 0) round(slate, loop.center[0], loop.max[1] + 0.02, loop.center[2] + 0.004, 0.008, 0.077, 0.008, 0.002);
    });
    // Short dimension ticks sit along the ivory sheet's existing lower margin.
    for (let j = 0; j < 6; j++) box(slate, clipboard.center[0] - 0.095 + j * 0.034, clipboard.min[1] + 0.025, clipboard.max[2] + 0.001, 0.0013, j % 2 ? 0.007 : 0.011, 0.0013);
  } else if (!painter) {
    const shaft = cs.find(c => key(c.color) === key(tanC) && c.size[1] > 0.9);
    const blade = cs.find(c => key(c.color) === key(slateC) && c.uniquePositions === 8 && c.center[1] < 0.3);
    // Wooden shaft, sleeve, fasteners, rolled top edge and a stamped blade mark.
    cylinder(slate, shaft.center[0], blade.max[1] + 0.023, shaft.center[2], 0.022, 0.076, { seg: 10, res: 2 });
    pin(steel, shaft.center[0], blade.max[1] + 0.018, shaft.max[2] + 0.009, 0.004);
    round(slate, blade.center[0], blade.max[1] - 0.01, blade.center[2], blade.size[0] * 0.92, 0.017, blade.size[2] * 1.08, 0.005);
    round(slate, blade.center[0], blade.center[1] + 0.009, blade.max[2] + 0.0008, 0.016, blade.size[1] * 0.65, 0.004, 0.002);
    label(atlas, 10, blade.center[0] - 0.035, blade.center[1] + 0.016, blade.max[2] + 0.001, 0.041, 0.028);
    for (const side of [-1, 1]) {
      pin(steel, blade.center[0] + side * 0.033, blade.max[1] - 0.029, blade.max[2] + 0.001, 0.0035);
      box(mat(slateC.map(v => v * 0.76)), blade.center[0] + side * blade.size[0] * 0.42, blade.center[1] - 0.009, blade.max[2] + 0.0005, 0.0018, blade.size[1] * 0.69, 0.0016);
    }
    cylinder(tan, shaft.center[0], shaft.max[1] - 0.035, shaft.center[2], 0.0173, 0.065, { seg: 10, res: 2 });
    // The spare marking tool keeps its original dark handle; a narrow metal
    // ferrule and two grip seams make its purpose easier to read.
    const marker = cs.find(c => key(c.color) === pantsKey && c.size[0] < 0.022 && c.size[1] > 0.15 && c.center[1] > 1.1);
    if (marker) {
      cylinder(steel, marker.center[0], marker.min[1] + 0.016, marker.center[2], marker.size[0] * 0.52, 0.016, { seg: 8, res: 2 });
      for (const dy of [-0.018, 0.018]) cylinder(slate, marker.center[0], marker.center[1] + dy, marker.center[2], marker.size[0] * 0.52, 0.0024, { seg: 8, res: 2 });
    }
  } else {
    const roller = cs.find(c => key(c.color) === key(ivoryC) && c.size[0] > 0.18 && c.size[1] > 0.07);
    // The original sleeve itself is textured, avoiding coplanar overlay meshes.
    const cx = roller.center[0];
    for (const side of [-1, 1]) {
      cylinder(ivory, cx + side * (roller.size[0] / 2 - 0.002), roller.center[1], roller.center[2], roller.size[1] * 0.43, 0.004, { axis: 'x', seg: 12, res: 2 });
    }
    cylinder(slate, roller.min[0] + 0.0005, roller.center[1], roller.center[2], 0.010, 0.005, { axis: 'x', seg: 10, res: 2 });
    const grip = cs.find(c => key(c.color) === key(tanC) && c.size[1] > 0.3 && c.size[0] < 0.05);
    for (let j = 0; j < 3; j++) cylinder(tanThread, grip.center[0], grip.min[1] + 0.025 + j * 0.016, grip.center[2], grip.size[0] * 0.52, 0.003, { seg: 8, res: 2 });
    label(atlas, 13, grip.center[0], grip.max[1] - 0.045, grip.max[2] + 0.0005, 0.024, 0.029);
    // A short belt scale and tiny ivory paint specks stay on the existing belt.
    const belt = cs.find(c => key(c.color) === key(tanC) && c.size[0] > 0.36 && c.size[1] < 0.065);
    round(slate, belt.center[0] + 0.035, belt.center[1], belt.max[2] + 0.002, 0.034, 0.032, 0.006, 0.005);
    round(tan, belt.center[0] + 0.035, belt.center[1], belt.max[2] + 0.006, 0.023, 0.020, 0.003, 0.003);
    pin(ivory, belt.center[0] - 0.09, belt.center[1] + 0.008, belt.max[2] + 0.001, 0.003);
    pin(ivory, belt.center[0] - 0.08, belt.center[1] - 0.006, belt.max[2] + 0.001, 0.002);
    for (const edge of [-1, 1]) box(tanThread, belt.center[0], belt.center[1] + edge * belt.size[1] * 0.31, belt.max[2] + 0.0006, belt.size[0] * 0.95, 0.0015, 0.0015);
  }

  finish(row);
  const textures = [
    await fabricTexture(PALETTE.white, { size: 128, seed: 195 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 195, chips: 1 }),
    await woodTexture('oak', { size: 128, seed: 195, marks: false }),
    await atlasTexture(ivoryC),
  ];
  if (textures.length > 6) throw Error('prp195 texture budget exceeded');
  return { materials, textures, bake: { rays: 32, strength: 0.10, far: 0.035 } };
}
