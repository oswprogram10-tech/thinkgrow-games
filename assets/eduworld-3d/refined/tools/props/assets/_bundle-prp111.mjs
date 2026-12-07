// Bundle prp111: retain each original's silhouette, joinery positions and colour assignment.
// The original materials are white; their actual linear colours are stored in COLOR_0.
// Each entry below was read independently from that model's original GLB.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = {
  'interior-200-bar-stool-003-v1': {
    type: 'timber-stool', panel: [0.67244, 0.50289, 0.57112],
    wood: [0.63076, 0.45641, 0.27468], frame: [0.36131, 0.46208, 0.48515],
    seat: [0.4452, 0.388, 0.716], back: 'vertical',
  },
  'interior-200-bar-stool-002-v1': {
    type: 'metal-stool', panel: [0.53328, 0.5972, 0.39157],
    frame: [0.36131, 0.46208, 0.48515], seat: [0.4032, 0.42, 0.674097453],
  },
  'interior-200-sled-chair-001-v1': {
    type: 'chair', panel: [0.47353, 0.5972, 0.63760],
    wood: [0.63076, 0.45641, 0.27468], frame: [0.36131, 0.46208, 0.48515],
    seat: [0.46, 0.46, 0.345552573], back: 'panel',
  },
  'interior-200-sled-chair-003-v1': {
    type: 'chair', panel: [0.67244, 0.50289, 0.57112],
    wood: [0.63076, 0.45641, 0.27468], frame: [0.36131, 0.46208, 0.48515],
    seat: [0.5406, 0.4462, 0.345552573], back: 'vertical',
  },
  'interior-200-sled-chair-002-v1': {
    type: 'chair', panel: [0.53328, 0.5972, 0.39157],
    wood: [0.63076, 0.45641, 0.27468], frame: [0.36131, 0.46208, 0.48515],
    seat: [0.4656, 0.483, 0.345552573], back: 'horizontal',
  },
};

const M = { paint: 0, edge: 1, wood: 2, frame: 3, rubber: 4, steel: 5, slot: 6, label: 7 };
const small = { seg: 1, res: 1, uv: 0.32 };
const fine = { seg: 2, res: 0.18, uv: 0.5 };
const linear = (c) => c.map((v) => (v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const rgba = (c, gain = 1) => [...c.map((v) => Math.min(1, v * gain)), 1];
const textureTint = (c, base, gain = 1) => [...c.map((v, i) => Math.min(1, v * gain / linear(base)[i])), 1];

function beam(material, a, b, width, depth = width, radius = width * 0.24) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  return transform(roundedBox(material, 0, 0, 0, width, length, depth, radius, small), {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

function screw(x, y, z, facing = '+z', radius = 0.0046) {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  cylinder(M.steel, x, y, z, radius, 0.0018, { axis, seg: 8, res: 1 });
  const sign = facing.startsWith('-') ? -1 : 1;
  const p = decal(M.slot, x + (axis === 'x' ? sign * 0.00105 : 0), y,
    z + (axis === 'z' ? sign * 0.00105 : 0), radius * 1.05, 0.0008, facing);
  return p;
}

function sticker(x, y, z, width, height, facing, row) {
  const p = decal(M.label, x, y, z, width, height, facing);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (v + row) / 4 : v);
  return p;
}

// A low-poly elliptical tubular footrest: 287 points, with smooth radial normals.
function footRing(width, depth, y) {
  const r = 0.0104, rx = width / 2 - r, rz = depth / 2 - r;
  const P = [], N = [], U = [], I = [], around = 40, sides = 6;
  for (let i = 0; i <= around; i++) {
    const t = i / around * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    const nx = ct / rx, nz = st / rz, nl = Math.hypot(nx, nz);
    for (let j = 0; j <= sides; j++) {
      const q = j / sides * Math.PI * 2, cq = Math.cos(q), sq = Math.sin(q);
      P.push(rx * ct + r * cq * nx / nl, y + r * sq, rz * st + r * cq * nz / nl);
      N.push(cq * nx / nl, sq, cq * nz / nl);
      U.push(i / around * 3, j / sides);
      if (i < around && j < sides) {
        const k = i * (sides + 1) + j;
        I.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1);
      }
    }
  }
  const p = { material: M.frame, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-width / 2, y - r, -depth / 2], max: [width / 2, y + r, depth / 2] } };
  allParts().push(p);
}

function seat(look) {
  const [w, d, y] = look.seat;
  // A painted, eased seat edge and a narrow matching lower edge band; no colour changes of part.
  roundedBox(M.edge, 0, y + 0.008, 0, w - 0.003, 0.016, d - 0.003, 0.007, fine);
  roundedBox(M.paint, 0, y + 0.037, 0, w, 0.054, d, 0.014, fine);
  sticker(w * 0.245, y + 0.036, d / 2 + 0.00035, 0.072, 0.022, '+z', look.type === 'chair' ? 0 : 1);
}

function sledFrame(look) {
  const [w, d, y] = look.seat, isStool = look.type === 'metal-stool';
  const topX = w * 0.34, floorX = w * 0.376, floorZ = d * 0.40;
  for (const sx of [-1, 1]) {
    beam(M.frame, [sx * floorX, 0.016, -floorZ], [sx * floorX, 0.016, floorZ], 0.024, 0.024, 0.007);
    roundedBox(M.frame, sx * topX, y - 0.005, 0, 0.024, 0.018, d * 0.64, 0.005, small);
    for (const sz of [-1, 1]) {
      beam(M.frame, [sx * floorX, 0.022, sz * floorZ], [sx * topX, y + 0.004, sz * d * 0.32], 0.027, 0.027, 0.006);
      roundedBox(M.rubber, sx * floorX, 0.006, sz * (floorZ - 0.017), 0.032, 0.012, 0.052, 0.005, small);
      roundedBox(M.frame, sx * topX, y - 0.005, sz * d * 0.32, 0.055, 0.014, 0.044, 0.004, small);
      screw(sx * topX, y - 0.005, sz * d * 0.32 + 0.022, '+z', 0.0042);
    }
    // The protective stacking stops sit beneath the seat, away from the painted face.
    roundedBox(M.rubber, sx * topX, y - 0.019, -d * 0.13, 0.034, 0.019, 0.033, 0.006, small);
  }
  if (isStool) footRing(0.4069, 0.4384, 0.283097453);
}

function timberBase(look) {
  const [, , seatY] = look.seat;
  for (const sx of [-1, 1]) {
    const x = sx * 0.1272;
    roundedBox(M.wood, x, (seatY + 0.008) / 2, 0, 0.0583, seatY - 0.008, 0.3104, 0.0065, fine);
    for (const sz of [-1, 1]) {
      roundedBox(M.rubber, x, 0.004, sz * 0.126, 0.049, 0.008, 0.05, 0.003, small);
      screw(sx * 0.1574, seatY - 0.048, sz * 0.12, sx > 0 ? '+x' : '-x', 0.005);
    }
    screw(sx * 0.1574, 0.48688, -0.14744, sx > 0 ? '+x' : '-x', 0.005);
  }
  roundedBox(M.wood, 0, 0.48688, -0.14744, 0.2756, 0.065, 0.0388, 0.005, fine);
  footRing(0.4493, 0.4113, 0.3);
}

function backrest(look) {
  if (!look.back) return;
  const [w, d, seatY] = look.seat, stool = look.type === 'timber-stool';
  const start = allParts().length, postW = stool ? 0.0371 : look.back === 'horizontal' ? 0.0336 : look.back === 'vertical' ? 0.0371 : 0.035;
  const postX = stool ? 0.169176 : w * 0.38, z = -d * 0.39;
  const postBottom = seatY + 0.047, postTop = seatY + 0.353;
  for (const sx of [-1, 1]) {
    roundedBox(M.wood, sx * postX, (postBottom + postTop) / 2, z, postW, postTop - postBottom, d * 0.098, 0.0045, fine);
    screw(sx * postX, postBottom + 0.039, z + d * 0.049 + 0.0012);
    screw(sx * postX, postTop - 0.034, z + d * 0.049 + 0.0012);
  }
  if (look.back === 'panel') {
    // Both original faces show timber strips: let the posts stand proud of the blue panel.
    roundedBox(M.paint, 0, seatY + 0.285, z, w * 0.96, 0.221, 0.035, 0.013, fine);
    sticker(0, seatY + 0.272, z - 0.01785, 0.082, 0.022, '-z', 2);
    for (const sx of [-1, 1]) screw(sx * postX, postTop - 0.034, z - d * 0.049 - 0.0009, '-z');
  } else if (look.back === 'vertical') {
    const slatW = w * 0.12, slatZ = z - 0.001, slatBottom = seatY + 0.1677;
    // A slim rear crosspiece joins the three original vertical slats to the two timber posts.
    roundedBox(M.wood, 0, slatBottom + 0.026, slatZ - 0.024, postX * 2 + postW, 0.026, 0.019, 0.004, small);
    for (const sx of [-1, 0, 1]) {
      roundedBox(M.paint, sx * w * 0.30, slatBottom + 0.1105, slatZ, slatW, 0.221, 0.0388, 0.008, fine);
      screw(sx * w * 0.30, slatBottom + 0.026, slatZ - 0.021, '-z', 0.0042);
    }
  } else {
    for (const offset of [0.2068, 0.319]) {
      roundedBox(M.paint, 0, seatY + offset, z - 0.002, w * 0.96, 0.068, 0.042, 0.009, fine);
      for (const sx of [-1, 1]) screw(sx * postX, seatY + offset, z - 0.024, '-z', 0.0042);
    }
  }
  // A restrained ergonomic rake, keeping the original backrest configuration and front.
  for (const p of allParts().slice(start)) transform(p, { rotX: -2.5, about: [0, postBottom, z] });
}

function fitExactly(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  // The timber texture's grain runs along u: orient it along every upright's length.
  for (const p of parts.filter((p) => p.material === M.wood)) {
    for (let i = 0; i < p.uvs.length; i += 2) [p.uvs[i], p.uvs[i + 1]] = [p.uvs[i + 1], p.uvs[i]];
  }
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) {
        const v = (p.positions[i + k] - centre[k]) * scale[k];
        p.positions[i + k] = v; p.normals[i + k] = normal[k] / len;
        lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
      }
    }
    p.box = { min: lo, max: hi };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
}

let commonTextures;
async function textures() {
  commonTextures ??= Promise.all([
    paintTexture(PALETTE.white, { size: 128, seed: 111, chips: 1 }),
    woodTexture('oak', { size: 128, seed: 111, marks: false }),
    metalTexture(PALETTE.white, { size: 128, seed: 111 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${['교실 01', '휴게실 02', '바른 자세', '안전하게'].map((t, i) => `<rect x="0" y="${i * 32}" width="256" height="32" rx="5" fill="rgb(${PALETTE.ivory})"/><rect x="3" y="${i * 32 + 3}" width="250" height="26" rx="4" fill="none" stroke="rgb(${PALETTE.sand})" stroke-width="2"/><text x="128" y="${i * 32 + 23}" font-family="WenQuanYi Zen Hei" font-size="23" fill="rgb(${PALETTE.navy})" text-anchor="middle">${t}</text>`).join('')}</svg>`, 256, 128),
  ]);
  return commonTextures;
}

export default async function make(row) {
  const look = ORIGINALS[row.short];
  if (!look) throw Error(`Not a prp111 asset: ${row.short}`);
  seat(look);
  if (look.type === 'timber-stool') timberBase(look); else sledFrame(look);
  backrest(look);
  fitExactly(row);
  return {
    materials: [
      { name: 'Original-colour painted seat and back', texture: 0, color: textureTint(look.panel, PALETTE.white, 1.035) },
      { name: 'Matching painted lower edge band', texture: 0, color: textureTint(look.panel, PALETTE.white, 0.94) },
      { name: 'Original warm timber', texture: 1, color: look.wood ? textureTint(look.wood, WOODS.oak.base, 1.035) : [1, 1, 1, 1] },
      { name: 'Original blue-grey frame and footrest', texture: 2, color: textureTint(look.frame, PALETTE.white, 1.025) },
      { name: 'Small protective rubber pads', color: rgba(linear(PALETTE.charcoal), 1.16) },
      { name: 'Recessed screw heads', color: rgba(linear(PALETTE.steel)) },
      { name: 'Screw slots', color: rgba(linear(PALETTE.charcoal)) },
      { name: 'Shared Korean inventory labels', texture: 3 },
    ],
    textures: await textures(),
    bake: { strength: 0.28, far: 0.17 },
  };
}
