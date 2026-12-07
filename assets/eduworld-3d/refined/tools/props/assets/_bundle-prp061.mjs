// The three closed mirror cabinets and three radial coat trees retain the original layouts.
// Shared recipes deliberately produce the same six small, opaque textures for the whole bundle.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';
import { CABINET_FINISHES, cabinetFrameColor, cabinetMirrorTexture } from './_bundle-prp061-materials.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const small = { seg: 1, res: 2, uv: 0.55 };
const R = (m, x, y, z, w, h, d, r = 0.004, opts = small) => roundedBox(m, x, y, z, w, h, d, r, opts);
const C = (m, x, y, z, radius, length, opts = {}) => cylinder(m, x, y, z, radius, length, { seg: 10, res: 2, ...opts });
const M = { wood: 0, paint: 1, metal: 2, mirror: 3, print: 4, fabric: 5, rubber: 6, ivory: 7, dark: 8, trim: 9 };
const LOOKS = {
  '001': { frame: P.mint, accent: P.teal, shelves: 3, hooks: 5, label: 0 },
  '003': { frame: P.blush, accent: P.clay, shelves: 5, hooks: 7, label: 1 },
  '002': { frame: P.sage, accent: P.teal, shelves: 4, hooks: 6, label: 2 },
};

// Atlas tiles are all opaque. UV cropping lets labels, screw heads and stitching share one image.
function tile(index, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const col = index % 4, row = Math.floor(index / 4);
  const strip = [0, 1, 2, 3, 7, 8, 9, 10, 11].includes(index);
  p.uvs = p.uvs.map((v, i) => (i % 2 ? row + (strip ? 0.25 + v * 0.5 : 0.01 + v * 0.98) : col + 0.01 + v * 0.98) / 4);
  return p;
}

async function surfaces(look, cabinetFinish) {
  const cells = [
    ['외출 준비', P.mint], ['차곡차곡', P.blush], ['오늘도 반가워', P.sage], ['옷걸이', P.butter],
    ['01', P.mint], ['02', P.blush], ['03', P.sage], ['가볍게 걸어요', P.cream],
    ['수건 · 소품', P.cream], ['정리함', P.cream], ['통풍', P.cream], ['원목 가구', P.cream],
  ];
  let art = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex(P.ivory)}"/>`;
  for (let i = 0; i < 12; i++) {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128, [text, color] = cells[i];
    art += `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="122" rx="12" fill="${hex(color)}"/><rect x="9" y="9" width="110" height="110" rx="8" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/><text x="64" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 6 ? 17 : text.length > 3 ? 21 : 38}" fill="${hex(P.navy)}">${text}</text></g>`;
  }
  art += `<g transform="translate(0 384)"><rect width="128" height="128" fill="${hex(P.steel)}"/><circle cx="64" cy="64" r="43" fill="none" stroke="${hex(P.warmGrey)}" stroke-width="7"/><path d="M43 43L85 85M85 43L43 85" stroke="${hex(P.charcoal)}" stroke-width="9"/></g>`;
  art += `<g transform="translate(128 384)"><rect width="128" height="128" fill="${hex(P.teal)}"/><path d="M12 12H116V116H12Z" fill="none" stroke="${hex(P.cream)}" stroke-width="3" stroke-dasharray="8 6"/><path d="M20 40H108M20 88H108" stroke="${hex(P.mint)}" stroke-width="3"/></g>`;
  art += `<g transform="translate(256 384)"><rect width="128" height="128" fill="${hex(WOODS.oak.base)}"/><path d="M12 40Q64 28 116 40M12 66Q64 54 116 66M12 92Q64 80 116 92" fill="none" stroke="${hex(P.clay)}" stroke-width="3"/></g>`;
  art += `<g transform="translate(384 384)"><rect width="128" height="128" fill="${hex(P.cream)}"/><path d="M43 21L28 31L15 53L33 62L39 51V81H89V51L95 62L113 53L100 31L85 21Q64 42 43 21Z" fill="${hex(P.mint)}" stroke="${hex(P.teal)}" stroke-width="4" stroke-linejoin="round"/><text x="64" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${hex(P.navy)}">단정하게</text></g></svg>`;
  const mirror = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512"><defs><linearGradient id="m" x2="0.25" y2="1"><stop stop-color="${hex(P.sky)}"/><stop offset="0.55" stop-color="${hex(P.mint)}"/><stop offset="1" stop-color="${hex(P.teal)}"/></linearGradient></defs><rect width="256" height="512" fill="url(#m)"/><path d="M-60 325L245 -30L298 -30L-10 325Z" fill="${hex(P.ivory)}" opacity=".24"/><path d="M15 512L305 165L305 193L41 512Z" fill="${hex(P.white)}" opacity=".18"/><path d="M9 120V15H100M247 392V497H156" fill="none" stroke="${hex(P.white)}" stroke-opacity=".5" stroke-width="2"/></svg>`;
  return {
    materials: [
      { name: 'Shared warm oak grain', texture: 0 },
      { name: cabinetFinish ? 'Original sampled pastel door frame' : 'Variant satin paint', texture: 1, color: cabinetFinish ? cabinetFrameColor(cabinetFinish) : rgba(look.frame) },
      { name: 'Brushed nickel hardware', texture: 2 },
      { name: cabinetFinish ? 'Pale neutral blue-grey opaque mirror' : 'Opaque blue mint mirror', texture: 3 },
      { name: 'Korean labels and small fittings', texture: 4 },
      { name: 'Variant woven scarf', texture: 5, color: rgba([P.teal, P.clay, P.navy][look.label]) },
      { name: 'Rubber contact pads', color: rgba(P.charcoal) },
      { name: 'Warm ivory edge band', color: rgba(P.ivory) },
      { name: 'Recess shadow', color: rgba(P.navy) },
      { name: 'Variant detail paint', texture: 1, color: rgba(look.accent) },
    ],
    textures: [
      await woodTexture('oak', { size: 128, seed: 61, marks: true }),
      await paintTexture(P.white, { size: 128, seed: 61, chips: 0.999 }),
      await metalTexture(P.steel, { size: 64, seed: 61 }),
      cabinetFinish ? await cabinetMirrorTexture() : await drawing(mirror, 128, 256),
      await drawing(art, 512, 512),
      await fabricTexture(P.white, { size: 128, seed: 61 }),
    ],
  };
}

function mirrorCabinet({ w: W, d: D, h: H }, look, finish) {
  const front = D / 2, back = -D / 2, carcassFront = front - 0.068;
  const depth = carcassFront - back, cz = (carcassFront + back) / 2;
  const broad = { seg: 1, res: 0.55, uv: 0.65 };
  // Original full-height oak carcass, closed door and 3/5/4 shelf arrangement.
  for (const s of [-1, 1]) R(M.wood, s * (W / 2 - 0.0235), H / 2, cz, 0.045, H, depth, 0.009, broad);
  R(M.wood, 0, H / 2, back + 0.013, W - 0.075, H - 0.036, 0.024, 0.005, broad);
  for (const y of [0.0225, H - 0.0225]) R(M.wood, 0, y, cz, W, 0.045, depth, 0.008, broad);
  for (let i = 1; i < look.shelves; i++) {
    const y = 0.0225 + i * (H - 0.045) / look.shelves;
    R(M.wood, 0, y, cz, W - 0.018, 0.038, depth - 0.008, 0.006, broad);
    // Proud shelf joints visible on the original's side and rear; discreet dowel covers.
    for (const s of [-1, 1]) {
      C(M.metal, s * (W / 2 - 0.002), y, front - 0.118, 0.006, 0.004, { axis: 'x', seg: 8 });
      decal(M.ivory, s * (W / 2 - 0.0004), y, cz, depth - 0.018, 0.008, s > 0 ? '+x' : '-x');
    }
    decal(M.ivory, 0, y, back + 0.0004, W - 0.10, 0.008, '-z');
  }
  // The original pastel door and mirror bounds preserve each frame's rail width.
  R(M.dark, 0, H / 2, front - 0.049, finish.doorWidth - 0.006, H - 0.031, 0.018, 0.004, broad);
  R(M.paint, 0, H / 2, front - 0.035, finish.doorWidth, H - 0.025, 0.025, 0.004, broad);
  const mw = finish.mirrorWidth, mh = H - 0.20, my = 0.125 + mh / 2;
  // A nearly flush mirror preserves the flat coloured rails instead of shadowing them.
  const glass = R(M.mirror, 0, my, front - 0.024, mw, mh, 0.006, 0.001, broad);
  for (let i = 0; i < glass.positions.length; i += 3) {
    glass.uvs[i / 3 * 2] = (glass.positions[i] + mw / 2) / mw;
    glass.uvs[i / 3 * 2 + 1] = (my + mh / 2 - glass.positions[i + 1]) / mh;
  }
  // Two-standoff metal pull, in the original right-hand location.
  const hx = W * 0.269, hy = H / 2;
  for (const y of [hy - 0.075, hy + 0.075]) C(M.metal, hx, y, front - 0.012, 0.010, 0.024, { axis: 'z', seg: 8 });
  C(M.metal, hx, hy, front - 0.011, 0.011, 0.15, { seg: 12, bevel: 0.003 });
  // Hinge counts follow the original variants (one, three, two visible hinges).
  const hingeYs = look.shelves === 3 ? [0.45] : look.shelves === 5 ? [0.45, 0.72, 0.99] : [0.45, 0.72];
  for (const y of hingeYs) {
    const x = W / 2 - 0.03;
    R(M.metal, x, y, front - 0.012, 0.026, 0.060, 0.015, 0.004);
    C(M.metal, x + 0.010, y, front - 0.011, 0.006, 0.064, { seg: 8, bevel: 0.002 });
    tile(12, x - 0.005, y + 0.018, front - 0.0042, 0.009, 0.009);
    tile(12, x - 0.005, y - 0.018, front - 0.0042, 0.009, 0.009);
  }
  // Small lock, readable upper rail label, bottom badge, and inset ventilation slots.
  C(M.metal, hx, 0.17, front - 0.009, 0.012, 0.010, { axis: 'z', seg: 12 });
  box(M.dark, hx, 0.17, front - 0.0035, 0.002, 0.009, 0.001);
  tile(look.label, 0, H - 0.045, front - 0.0218, 0.165, 0.034);
  tile(4 + look.label, -W * 0.32, 0.066, front - 0.0218, 0.036, 0.037);
  R(M.ivory, -W * 0.29, 0.37, front - 0.0195, 0.085, 0.105, 0.003, 0.0013);
  tile(15, -W * 0.29, 0.37, front - 0.0178, 0.081, 0.101);
  C(M.trim, -W * 0.29, 0.416, front - 0.0163, 0.006, 0.003, { axis: 'z', seg: 10, bevel: 0.001 });
  for (let i = 0; i < 5; i++) R(M.dark, -0.070 + i * 0.030, 0.063, front - 0.0215, 0.018, 0.004, 0.002, 0.0008);
  // A replaceable lower edge protector and high side vents suit an entryway cabinet.
  R(M.metal, 0, 0.022, front - 0.021, W - 0.10, 0.008, 0.003, 0.0013);
  for (const s of [-1, 1]) {
    tile(12, s * (W / 2 - 0.075), 0.022, front - 0.0193, 0.005, 0.005);
    for (let i = 0; i < 3; i++) decal(M.dark, s * (W / 2 - 0.0004), H - 0.14 - i * 0.016, cz, 0.085, 0.004, s > 0 ? '+x' : '-x');
  }
  // Back remains an oak panel; screws, anti-tip bracket, and a small maker's plate.
  for (const sx of [-1, 1]) for (const y of [0.08, H - 0.08]) tile(12, sx * (W / 2 - 0.065), y, back + 0.0005, 0.012, 0.012, '-z');
  R(M.metal, 0, H - 0.07, back + 0.005, 0.065, 0.060, 0.008, 0.004);
  tile(12, 0, H - 0.07, back + 0.0004, 0.013, 0.013, '-z');
  tile(11, 0, 0.13, back + 0.0005, 0.11, 0.043, '-z');
  // All physical fittings are inside the catalog envelope, including the pull at +D/2.
}

function rod(material, a, b, radius, opts = {}) {
  const delta = b.map((v, i) => v - a[i]), length = Math.hypot(...delta);
  const p = C(material, 0, 0, 0, radius, length, opts);
  const radial = Math.hypot(delta[0], delta[2]);
  transform(p, { rotX: Math.atan2(radial, delta[1]) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(delta[0], delta[2]) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
}

function coatTree({ w: W, d: D, h: H }, look) {
  const first = allParts().length;
  // Low circular base and a straight central pole, preserving the original proportions.
  C(M.wood, 0, 0.038, 0, 0.325, 0.064, { seg: 40, bevel: 0.010, uv: 0.65 });
  C(M.trim, 0, 0.012, 0, 0.317, 0.016, { seg: 32, bevel: 0.004 });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    C(M.rubber, Math.cos(a) * 0.22, 0.004, Math.sin(a) * 0.22, 0.035, 0.008, { seg: 8 });
  }
  C(M.wood, 0, (H + 0.055) / 2, 0, 0.035, H - 0.055, { seg: 12, bevel: 0.006, res: 0.4, uv: 0.65 });
  C(M.trim, 0, 0.092, 0, 0.053, 0.042, { seg: 12, bevel: 0.005 });
  C(M.metal, 0, 0.113, 0, 0.046, 0.009, { seg: 12 });
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i * Math.PI * 2 / 3;
    tile(12, Math.cos(a) * 0.082, 0.0704, Math.sin(a) * 0.082, 0.012, 0.012, 'up');
  }
  C(M.trim, 0, H - 0.014, 0, 0.037, 0.028, { seg: 12, bevel: 0.009 });
  // Original radial sequence: 5 / 7 / 6 pegs, alternating the same two heights.
  for (let i = 0; i < look.hooks; i++) {
    const a = i * Math.PI * 2 / look.hooks, y = i % 2 ? 1.43 : 1.20;
    const at = (r, yy) => [Math.cos(a) * r, yy, Math.sin(a) * r];
    rod(M.wood, at(0.018, y), at(0.300, y + 0.10), 0.016, { seg: 10, uv: 0.65 });
    rod(M.trim, at(0.271, y + 0.0897), at(0.300, y + 0.10), 0.021, { seg: 10, bevel: 0.006 });
    rod(M.metal, at(0.025, y + 0.0025), at(0.046, y + 0.010), 0.020, { seg: 8 });
    // Small flush cross-head on the root of each branch.
    const head = tile(12, 0, 0, 0, 0.009, 0.009);
    transform(head, { rotY: 90 - a * 180 / Math.PI, move: at(0.049, y + 0.010) });
  }
  // Visible assembly collars and a numbered enamel tag on the front of the stem.
  for (const y of [0.63, 1.10]) C(M.metal, 0, y, 0, 0.0358, 0.008, { seg: 12 });
  R(M.paint, 0, 1.02, 0.039, 0.066, 0.087, 0.009, 0.009);
  tile(4 + look.label, 0, 1.02, 0.044, 0.056, 0.076);
  tile(3, 0, 0.071, 0.16, 0.145, 0.060, 'up');
  // A slim folded scarf draped over the forward peg; its tails stay inside the footprint.
  const a = Math.PI * 2 / look.hooks, y = 1.43, px = Math.cos(a) * 0.22, pz = Math.sin(a) * 0.22;
  const tail = [0.290, 0.320, 0.265][look.label], bottom = y + 0.09 - tail;
  R(M.fabric, px, y + 0.09 - tail / 2, pz + 0.022, 0.084, tail, 0.014, 0.006);
  R(M.fabric, px, y - 0.006, pz - 0.025, 0.084, 0.195, 0.014, 0.006);
  R(M.fabric, px, y + 0.089, pz - 0.001, 0.084, 0.022, 0.060, 0.008);
  for (const yy of [bottom + 0.029, bottom + 0.044]) decal(M.ivory, px, yy, pz + 0.0293, 0.074, 0.004, '+z');
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) decal(M.ivory, px + s * 0.034, bottom + 0.014 + i * (tail - 0.028) / 12, pz + 0.0293, 0.0015, 0.005, '+z');
  tile(13, px + 0.021, bottom + 0.015, pz + 0.0295, 0.021, 0.020);
  for (let i = 0; i < 5; i++) R(M.fabric, px - 0.034 + i * 0.017, bottom - 0.008, pz + 0.022, 0.006, 0.021, 0.010, 0.002);
  // The base defines the exact anisotropic catalog footprint, as in each original.
  for (const part of allParts().slice(first)) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] *= W / 0.65;
      part.positions[i + 2] *= D / 0.65;
      const n = [part.normals[i] * 0.65 / W, part.normals[i + 1], part.normals[i + 2] * 0.65 / D], l = Math.hypot(...n) || 1;
      n.forEach((v, k) => { part.normals[i + k] = v / l; });
    }
    transform(part, {});
  }
}

export default async function make(row) {
  const variant = /-(00[123])-v1$/.exec(row.short)?.[1];
  const look = LOOKS[variant];
  if (!look) throw new Error(`Unknown prp061 variant: ${row.short}`);
  const cabinetFinish = row.short.includes('mirror-cabinet') ? CABINET_FINISHES[variant] : undefined;
  if (cabinetFinish) mirrorCabinet(row, look, cabinetFinish);
  else if (row.short.includes('coat-tree')) coatTree(row, look);
  else throw new Error(`Unexpected prp061 model: ${row.short}`);
  return { ...await surfaces(look, cabinetFinish), bake: { far: 0.20, strength: 0.38 } };
}
