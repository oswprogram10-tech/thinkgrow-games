// Pedestrian ramps and bridges. Original layout and linear vertex colours were
// read independently from all six original GLBs; neutral shared textures retain
// those colours instead of replacing them with a sibling's palette.
import { allParts, roundedBox, box, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, concreteTexture, woodTexture, metalTexture, paintTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'path-ramp-001': { deck: [0.7379103899, 0.8148465753, 0.8148465753] },
  'path-ramp-002': { deck: [0.7379103899, 0.8148465753, 0.8148465753] },
  'path-ramp-003': { deck: [0.7379103899, 0.8148465753, 0.8148465753] },
  'path-bridge-001': { deck: [0.5840784311, 0.3139887154, 0.1247718185], rail: [0.5840784311, 0.3139887154, 0.1247718185], feet: [0.5840784311, 0.3139887154, 0.1247718185] },
  'path-bridge-002': { deck: [0.7379103899, 0.8148465753, 0.8148465753], rail: [0.0343398079, 0.0703600943, 0.1247718185], feet: [0.3762621284, 0.4178850651, 0.3915724754], stripe: [0.8069522381, 0.6653872728, 0.3515326083] },
  'path-bridge-003': { deck: [0.7379103899, 0.8148465753, 0.8148465753], rail: [0.0343398079, 0.0703600943, 0.1247718185], feet: [0.5840784311, 0.3139887154, 0.1247718185], brace: [0.3324515224, 0.4072402120, 0.4735314846] },
};

const M = { deck: 0, rail: 1, feet: 2, brace: 3, stripe: 4, seam: 5, edge: 6, hardware: 7, print: 8, grip: 9, endgrain: 10, footJoint: 11 };
const tint = (c, k = 1) => [...c.map(v => Math.min(1, v * k)), 1];
const css = c => `rgb(${c.join(',')})`;
const coarse = { seg: 1, res: 20, uv: 0.85 };
function block(m, x, y, z, w, h, d, r = 0.008, options = {}) {
  return roundedBox(m, x, y, z, w, h, d, r, { ...coarse, ...options });
}

// One 512px opaque atlas, byte-identical in every bundle member. Hardware heads
// are circular mesh patches, so their printed slots need no alpha blending.
async function atlas() {
  const cream = css(PALETTE.ivory), ink = css(PALETTE.navy), border = css(PALETTE.sand);
  const cards = [
    ['천천히', '안전 보행'], ['나무다리', '함께 건너요'],
    ['돌다리', '천천히 걸어요'], ['안전다리', '차례로 건너요'],
    ['경사로', '발밑 조심'], ['보행로', '안전 점검'],
    ['BR 01', '점검 완료'], ['BR 02', '점검 완료'],
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${cream}"/>`;
  cards.forEach(([title, sub], i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    svg += `<g transform="translate(${x} ${y})"><rect x="4" y="20" width="120" height="88" rx="9" fill="${cream}" stroke="${border}" stroke-width="3"/><text x="64" y="61" font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle" font-size="25" fill="${ink}">${title}</text><text x="64" y="88" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="15" fill="${ink}">${sub}</text></g>`;
  });
  svg += '<g transform="translate(0 256)"><rect width="128" height="128" fill="white"/><circle cx="64" cy="64" r="57" fill="#e4e4e4" stroke="#777" stroke-width="7"/><circle cx="64" cy="64" r="40" fill="#fafafa" stroke="#b5b5b5" stroke-width="4"/><path d="M39 64h50M64 39v50" stroke="#777" stroke-width="8" stroke-linecap="round"/></g>';
  svg += `<g transform="translate(128 256)"><rect width="128" height="128" fill="${cream}"/><path d="M24 76h65M69 49l28 27-28 27" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  svg += `<g transform="translate(256 256)"><rect width="128" height="128" fill="${cream}"/><path d="M26 95V51q0-16 16-16h51M74 16l20 19-20 20" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  svg += '<g transform="translate(384 256)"><rect width="128" height="128" fill="#fdfdfd"/>';
  for (let r = 12; r < 110; r += 13) svg += `<ellipse cx="48" cy="71" rx="${r}" ry="${r * 0.76}" fill="none" stroke="#d9d9d9" stroke-width="1.4"/>`;
  svg += '</g>';
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

function patch(cell, x, y, z, w, h, facing = 'up') {
  const part = decal(M.print, x, y, z, w, h, facing);
  part.decal = false; // An opaque physical label is part of the final envelope.
  const u = cell % 4 / 4, v = Math.floor(cell / 4) / 4;
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v : u) + n / 4);
  return part;
}

function screw(x, y, z, radius = 0.012, facing = 'up') {
  const frames = { up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]], '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]], '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]] };
  const [right, up, normal] = frames[facing], positions = [x, y, z], normals = [...normal], uvs = [0.125, 0.625], indices = [];
  for (let i = 0; i <= 10; i++) {
    const a = i / 10 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(...[x, y, z].map((p, k) => p + radius * (right[k] * c + up[k] * s)));
    normals.push(...normal); uvs.push(0.125 + c * 0.112, 0.625 - s * 0.112);
    if (i < 10) indices.push(0, i + 1, i + 2);
  }
  const p = { material: M.hardware, positions, normals, uvs, indices, box: { min: [x - radius, y - radius, z - radius], max: [x + radius, y + radius, z + radius] } };
  allParts().push(p); return p;
}

function recalc(part) {
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
}

function rampRun({ length: L, width: W = 1.8, low, high, x = 0, z = 0, turn = false, sign = true }) {
  const from = allParts().length, slope = (high - low) / L;
  const surfaceY = u => low + (u / L + 0.5) * (high - low);
  const body = block(M.deck, 0, 0.5, 0, L, 1, W, 0.014, { seg: 2, res: 0.65, uv: 0.8 });
  for (let i = 0; i < body.positions.length; i += 3) {
    const u = body.positions[i], v = body.positions[i + 1], h = surfaceY(u);
    body.positions[i + 1] = v * h;
    const n = body.normals.slice(i, i + 3), nn = [n[0] - v * slope / h * n[1], n[1] / h, n[2]], len = Math.hypot(...nn);
    body.normals.splice(i, 3, ...nn.map(a => a / len));
  }
  recalc(body);
  const onTop = (m, u, v, len, width, offset = 0.0008) => {
    const p = decal(m, u, 0, v, len, width);
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i + 1] = surfaceY(p.positions[i]) + offset;
      const n = Math.hypot(slope, 1); p.normals.splice(i, 3, -slope / n, 1 / n, 0);
      p.uvs.splice(i / 3 * 2, 2, p.positions[i] / 0.8, p.positions[i + 2] / 0.8);
    }
    recalc(p); return p;
  };
  // Flush side bands and a fine transverse broom finish, all in the original hue.
  for (const side of [-1, 1]) onTop(M.edge, 0, side * (W / 2 - 0.055), L - 0.06, 0.035);
  const count = Math.floor(L / 0.22);
  for (let i = 1; i < count; i++) onTop(M.grip, -L / 2 + i * L / count, 0, 0.009, W - 0.19);
  for (const end of [-1, 1]) {
    onTop(M.edge, end * (L / 2 - 0.055), 0, 0.075, W - 0.08, 0.0011).decal = false;
    for (const side of [-1, 1]) screw(end * (L / 2 - 0.055), surfaceY(end * (L / 2 - 0.055)) + 0.0018, side * (W / 2 - 0.17), 0.012);
  }
  // Anchors lie on the incline, not on a horizontal floating plane.
  for (const u of [-L * 0.28, L * 0.28]) for (const side of [-1, 1]) {
    const y = surfaceY(u) + 0.0016, v = side * (W / 2 - 0.055);
    transform(screw(u, y, v, 0.013), { rotZ: Math.atan(slope) * 180 / Math.PI, about: [u, y, v] });
  }
  // Precast joints, a small inspection cover, and drainage weeps on the high end.
  const jointCount = Math.max(2, Math.round(L));
  for (let i = 1; i < jointCount; i++) for (const side of [-1, 1]) {
    const u = -L / 2 + i * L / jointCount, h = surfaceY(u) - 0.035;
    box(M.seam, u, h / 2 + 0.008, side * (W / 2 - 0.0005), 0.006, h, 0.001);
  }
  for (let i = 1; i < jointCount; i++) onTop(M.seam, -L / 2 + i * L / jointCount, 0, 0.014, W - 0.10, 0.0012);
  for (let i = 0; i < 4; i++) block(M.seam, L / 2 - 0.001, 0.055, (i - 1.5) * 0.16, 0.002, 0.014, 0.065, 0.0009);
  block(M.edge, L / 2 - 0.001, high * 0.48, 0, 0.003, Math.min(0.14, high * 0.40), 0.32, 0.001);
  for (const s of [-1, 1]) screw(L / 2 + 0.0008, high * 0.48, s * 0.13, 0.012, '+x');
  if (sign) {
    const u = L / 2 - 0.42;
    patch(0, u, surfaceY(u) * 0.60, W / 2 + 0.0006, 0.44, 0.17, '+z');
  }
  for (const p of allParts().slice(from)) transform(p, { rotY: turn ? -90 : 0, move: [x, 0, z] });
}

function ramp(row) {
  if (row.short === 'path-ramp-003') {
    rampRun({ length: 3, low: 0.04, high: 0.35, x: -0.9, z: -1.05 });
    block(M.deck, 1.5, 0.175, -1.05, 1.8, 0.35, 1.8, 0.012, { seg: 2, res: 0.65 });
    rampRun({ length: 2.1, low: 0.35, high: 0.75, x: 1.5, z: 0.9, turn: true, sign: false });
    patch(10, 1.5, 0.351, -1.05, 0.34, 0.34);
    patch(4, 1.5, 0.52, 1.9508, 0.40, 0.18, '+z');
  } else {
    rampRun({ length: row.w, width: row.d, low: 0.04, high: row.h });
  }
}

function beam(mat, x, a, b, w = 0.105, thick = 0.09) {
  const dy = b[0] - a[0], dz = b[1] - a[1];
  const p = block(mat, 0, 0, 0, w, thick, Math.hypot(dy, dz), 0.012);
  transform(p, { rotX: -Math.atan2(dy, dz) * 180 / Math.PI, move: [x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
}

function bridge(row) {
  const wood = row.short === 'path-bridge-001', metal = row.short === 'path-bridge-003';
  const W = 2.1, D = row.d, Y = metal ? 0.975 : 0.775, railX = 0.94, legH = Y - 0.135;
  const deckOpts = { seg: 2, res: 1.5, uv: 0.85 };
  block(M.deck, 0, Y - (wood ? 0.095 : 0.075), 0, W, wood ? 0.11 : 0.15, D, 0.014, deckOpts);
  if (wood) {
    const boards = 12, step = D / boards;
    // Real open joints and individual eased planks above the structural deck.
    for (let i = 0; i < boards; i++) {
      const z = -D / 2 + (i + 0.5) * step;
      block(M.deck, 0, Y - 0.021, z, W, 0.042, step - 0.007, 0.008);
      for (const s of [-1, 1]) screw(s * 0.79, Y + 0.0008, z, 0.013);
      for (const side of [-1, 1]) patch(11, side * (W / 2 + 0.0003), Y - 0.021, z, step - 0.017, 0.030, side > 0 ? '+x' : '-x').material = M.endgrain;
      if (i > 0) decal(M.seam, 0, Y - 0.035, z - step / 2, W - 0.035, 0.009);
    }
    for (const s of [-1, 1]) block(M.deck, s * 0.76, Y - 0.19, 0, 0.11, 0.12, D - 0.12, 0.014);
  } else {
    const slabCount = 6;
    for (let i = 1; i < slabCount; i++) {
      const z = -D / 2 + i * D / slabCount;
      decal(M.seam, 0, Y + 0.0006, z, W - 0.10, 0.008);
      for (const side of [-1, 1]) box(M.seam, side * (W / 2 + 0.0002), Y - 0.074, z, 0.0005, 0.11, 0.006);
    }
    decal(M.seam, 0, Y + 0.0007, 0, 0.007, D - 0.08);
    if (!metal) for (const z of [-2, -1, 0, 1, 2]) block(M.stripe, 0, Y + 0.006, z, 1.8, 0.012, 0.055, 0.003);
  }
  // Eased deck fascia, flush end nosings and the original four supporting legs.
  for (const side of [-1, 1]) {
    block(M.edge, side * (W / 2 - 0.016), Y - 0.064, 0, 0.026, 0.085, D - 0.045, 0.008);
    const z = side * (D / 2 - 0.026);
    block(M.edge, 0, Y - 0.004, z, W - 0.055, 0.012, 0.038, 0.005);
    for (const sx of [-1, 1]) screw(sx * 0.72, Y + 0.0026, z, 0.012);
    for (const sx of [-1, 1]) {
      const x = sx * 0.85, lz = side * (D / 2 - 0.20);
      block(M.feet, x, legH / 2, lz, 0.18, legH, 0.23, 0.014);
      if (!wood && !metal) {
        for (const y of [legH * 0.33, legH * 0.66]) block(M.footJoint, x, y, lz + side * 0.1151, 0.155, 0.008, 0.0015, 0.0005);
      } else {
        block(M.feet, x, legH - 0.065, lz, 0.205, 0.08, 0.25, 0.012);
        screw(x, legH - 0.065, lz + side * 0.126, 0.017, side > 0 ? '+z' : '-z');
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = side * railX, railY = row.h - 0.0325;
    block(M.rail, x, railY, 0, 0.065, 0.065, D, 0.022, { seg: 2, res: 2 });
    if (wood) for (const end of [-1, 1]) patch(11, x, railY, end * (D / 2 + 0.0003), 0.048, 0.048, end > 0 ? '+z' : '-z').material = M.endgrain;
    else block(M.rail, x, row.h - 0.038, D * 0.12, 0.074, 0.074, 0.085, 0.012);
    for (let i = 0; i < 5; i++) {
      const z = -(D / 2 - 0.12) + i * (D - 0.24) / 4;
      block(M.rail, x, Y + 0.325, z, 0.055, 0.80, 0.055, 0.009);
      block(M.rail, x, row.h - 0.093, z, 0.066, 0.025, 0.066, 0.005);
      block(M.rail, x, Y + 0.011, z, 0.115, 0.020, 0.12, 0.008);
      for (const dz of [-0.039, 0.039]) screw(x + side * 0.029, Y + 0.0218, z + dz, 0.010);
      screw(x + side * 0.0282, row.h - 0.108, z, 0.010, side > 0 ? '+x' : '-x');
    }
  }
  if (metal) {
    for (const side of [-1, 1]) {
      const x = side;
      beam(M.brace, x, [0.90, -2.9], [0.45, 0]);
      beam(M.brace, x, [0.45, 0], [0.90, 2.9]);
      beam(M.brace, x, [0.90, -2.9], [0.90, 2.9]);
      block(M.brace, side * 1.035, 0.49, 0, 0.025, 0.14, 0.25, 0.008);
      for (const z of [-0.075, 0.075]) screw(side * 1.0525, 0.53, z, 0.016, side > 0 ? '+x' : '-x');
      for (const z of [-2.76, 0, 2.76]) {
        const y = z === 0 ? 0.46 : 0.90;
        screw(side * 1.0526, y, z, 0.025, side > 0 ? '+x' : '-x');
      }
    }
  }
  // Small enamel plaques mount on the rail, leaving the walkway unobstructed.
  const card = wood ? 1 : metal ? 3 : 2;
  for (const side of [-1, 1]) {
    const x = side * (railX - 0.19), z = D / 2 - 0.12;
    block(M.rail, x, row.h - 0.20, z + 0.020, 0.34, 0.20, 0.018, 0.010);
    block(M.rail, side * (railX - 0.045), row.h - 0.20, z + 0.010, 0.09, 0.025, 0.025, 0.006);
    patch(card, x, row.h - 0.20, z + 0.030, 0.33, 0.19, '+z');
  }
}

function fit(row) {
  const ps = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n);
      p.normals.splice(i, 3, ...n.map(v => v / len));
    }
    recalc(p);
  }
}

export default async function make(row) {
  const original = ORIGINAL[row.short];
  if (!original) throw new Error(`Not a prp089 asset: ${row.short}`);
  const wood = row.short === 'path-bridge-001';
  const deck = original.deck, rail = original.rail || deck, feet = original.feet || deck;
  const materials = [
    { name: 'Original deck colour / fine material', color: tint(deck), texture: wood ? 1 : 0 },
    { name: 'Original rail colour', color: tint(rail), texture: wood ? 1 : 2 },
    { name: 'Original support colour', color: tint(feet), texture: row.short === 'path-bridge-002' ? 0 : 1 },
    { name: 'Original blue steel bracing', color: tint(original.brace || rail), texture: 2 },
    { name: 'Original ochre guidance strips', color: tint(original.stripe || deck), texture: 3 },
    { name: 'Fine joints / same hue', color: tint(deck, 0.79), texture: wood ? 1 : 0 },
    { name: 'Eased matching edge trim', color: tint(deck, 0.98), texture: wood ? 1 : 2 },
    { name: 'Recessed screw heads', texture: 4, color: tint(PALETTE.steel.map(v => v / 255), 0.85) },
    { name: 'Korean safety plaque atlas', texture: 4 },
    { name: 'Fine broom finish / same original hue', color: tint(deck, 0.93), texture: 0 },
    { name: 'Sawn end grain / original wood tone', color: tint(deck), texture: 4 },
    { name: 'Stone support joints / original support tone', color: tint(feet, 0.75), texture: 0 },
  ];
  const textures = [
    await concreteTexture([255, 255, 255], { size: 128, seed: 891 }),
    await woodTexture({ ...WOODS.oak, base: [255, 255, 255] }, { size: 128, seed: 892, marks: false }),
    await metalTexture([255, 255, 255], { size: 128, seed: 893 }),
    await paintTexture([255, 255, 255], { size: 128, seed: 894, chips: 1 }),
    await atlas(),
  ];
  if (row.short.includes('ramp')) ramp(row); else bridge(row);
  fit(row);
  return { materials, textures, bake: { far: 0.13, strength: 0.26 } };
}
