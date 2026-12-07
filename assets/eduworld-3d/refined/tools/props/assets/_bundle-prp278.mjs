// The three prp278 drain covers retain their own source part bounds and colours.
// Geometry is cast metal: rounded arrises, recessed fasteners, casting marks,
// lifting fittings, slip-resistant ribs, lid seams and lightly rubbed edges.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, metalTexture, drawing } from '../../style.mjs';
import { readOriginal, bounds } from './_bundle-prp278-source.mjs';

const METAL = 0, DARK = 1, BASE = 2, MARK = 3;
const soft = { seg: 1, res: 10, uv: 0.22 };
const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const TILES = {
  grip: [0, 0, 128, 64], screw: [128, 0, 64, 64], wear: [192, 0, 128, 64],
  water: [0, 64, 256, 64], drain: [0, 128, 256, 64], inspect: [256, 64, 256, 64],
  number: [256, 128, 256, 64], flow: [320, 0, 128, 64],
};

let textureSet;
async function sharedTextures() {
  if (!textureSet) {
    // The source iron has metallicFactor .48; the shared writer is matte.
    // A neutral exposure calibration preserves its colour in the room light.
    const exposure = rgb => rgb.map(v => v * 0.8);
    const light = hex(exposure(PALETTE.white)), ink = hex(exposure(PALETTE.charcoal)), softInk = hex(exposure(PALETTE.steel));
    textureSet = [
      await metalTexture(exposure(PALETTE.white), { size: 128, seed: 278 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
        <rect width="512" height="256" fill="${light}"/>
        <g fill="none" stroke="${softInk}" stroke-width="3" stroke-linecap="round">
          <path d="M18 47L42 17M49 47L73 17M80 47L104 17"/>
          <path d="M205 37L251 30M217 43L280 34M275 25L303 21" stroke-width="1.5"/>
        </g>
        <g transform="translate(160 32)" fill="none" stroke="${ink}">
          <circle r="25" stroke-width="2"/><circle r="19" stroke="${softInk}" stroke-width="2"/>
          <path d="M-11 8L11-8" stroke-width="4" stroke-linecap="round"/>
        </g>
        <path d="M343 32H416M403 21L417 32L403 43" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}" font-size="38">
          <text x="128" y="110" letter-spacing="14">우수</text>
          <text x="128" y="174" letter-spacing="7">배수구</text>
          <text x="384" y="109" font-size="31" letter-spacing="3">안전점검</text>
          <text x="384" y="173" font-size="31" letter-spacing="3">빗물 전용</text>
        </g>
      </svg>`, 512, 256),
    ];
  }
  return textureSet;
}

function stamp(tile, x, y, z, w, d) {
  const p = decal(MARK, x, y + 0.00012, z, w, d, 'up');
  const [tx, ty, tw, th] = TILES[tile];
  p.uvs = p.uvs.map((v, i) => (i % 2 ? ty + 1 + v * (th - 2) : tx + 1 + v * (tw - 2)) / (i % 2 ? 256 : 512));
  return p;
}

// A softly bevelled annulus; the kit's cylinder intentionally has no inner wall.
function ring(material, outer, inner, low, high, bevel = 0.0018, segments = 48) {
  const b = Math.min(bevel, (high - low) / 3, (outer - inner) / 3);
  const profile = [[outer - b, low], [outer, low + b], [outer, high - b], [outer - b, high], [inner + b, high], [inner, high - b], [inner, low + b], [inner + b, low], [outer - b, low]];
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], length = Math.hypot(r1 - r0, y1 - y0);
    const nr = (y1 - y0) / length, ny = (r0 - r1) / length, start = P.length / 3;
    for (const [r, y] of [profile[j], profile[j + 1]]) for (let s = 0; s <= segments; s++) {
      const a = s * 2 * Math.PI / segments, c = Math.cos(a), sn = Math.sin(a);
      P.push(r * c, y, r * sn); N.push(nr * c, ny, nr * sn); U.push(r * c / 0.22, r * sn / 0.22);
    }
    for (let s = 0; s < segments; s++) {
      const a = start + s, b = a + segments + 1;
      I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(p);
  return p;
}

function bolt(x, top, z, radius = 0.008) {
  // Both rings are sunk into the original frame; the head is not floating above it.
  cylinder(DARK, x, top - 0.00035, z, radius * 1.18, 0.0008, { seg: 10, res: 10 });
  cylinder(METAL, x, top - 0.00004, z, radius, 0.0008, { seg: 8, res: 10 });
  stamp('screw', x, top + 0.00037, z, radius * 1.85, radius * 1.85);
}

function castGrip(x, top, z, w, d) {
  // Sub-millimetre rounded moulding, sitting partly inside the parent slat.
  roundedBox(METAL, x, top + 0.00018, z, w, 0.0006, d, 0.00025, soft);
}

function fitCatalog(row) {
  const ps = allParts(), before = bounds(ps.flatMap(p => p.positions));
  const scale = [row.w / before.size[0], row.h / before.size[1], row.d / before.size[2]];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = (p.positions[i] - (k === 1 ? before.min[k] : before.center[k])) * scale[k];
    }
    p.box = bounds(p.positions);
    if (p.sourceSize && p.box.size.some((v, k) => Math.abs(v / p.sourceSize[k] - 1) > 0.03)) throw Error('Original part thickness changed by more than 3%');
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
  }
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp278 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const source = readOriginal(row.short), circular = row.short.endsWith('001'), square = row.short.endsWith('003');
  const scale = [row.w / source.box.size[0], row.h / source.box.size[1], row.d / source.box.size[2]];
  const cs = source.components.map(c => ({ ...c, box: { center: c.box.center.map((v, k) => v * scale[k]), size: c.box.size.map((v, k) => v * scale[k]), min: c.box.min.map((v, k) => v * scale[k]), max: c.box.max.map((v, k) => v * scale[k]) } }));
  // Read every colour from THIS model. Neutral source materials use COLOR_0.
  const metal = cs.find(c => c.index > 0 && c.color[0] > 0.2).color;
  const dark = circular ? cs[0].histogram.find(([key]) => key.startsWith('0.034')).at(0).split(',').map(Number) : cs[0].color;
  const base = circular ? cs[0].histogram.find(([key]) => key.startsWith('0.063')).at(0).split(',').map(Number) : dark;

  if (!circular) {
    for (const c of cs) {
      const [x, y, z] = c.box.center, [w, h, d] = c.box.size;
      const part = roundedBox(c.color[0] > 0.2 ? METAL : DARK, x, y, z, w, h, d, Math.min(0.0027, h * 0.14, Math.min(w, d) * 0.12), soft);
      part.sourceSize = c.box.size;
    }
    if (square) {
      // The two removable panels sit on ledges that join the original outer rim
      // and centre spine. The 18 slats keep exactly their source cross-sections.
      for (const x of [-0.402, -0.026, 0.026, 0.402]) box(METAL, x * scale[0], 0.0365 * scale[1], 0, 0.029 * scale[0], 0.020 * scale[1], 0.833 * scale[2], { uv: 0.22 });
      for (const c of cs.slice(6, 24)) {
        const [x, , z] = c.box.center, top = c.box.max[1];
        for (const dx of [-0.10, 0, 0.10]) stamp('grip', x + dx, top, z, 0.052, 0.019);
        if (c.index % 2 === 0) castGrip(x + 0.058, top, z, 0.031, 0.004);
      }
      // Preserve the source's dark front lifting tabs and their original size.
      for (const c of cs.slice(24)) {
        const [x, , z] = c.box.center, top = c.box.max[1];
        box(DARK, x, 0.066 * scale[1], z + 0.013 * scale[2], 0.083 * scale[0], 0.011 * scale[1], 0.057 * scale[2]);
        roundedBox(BASE, x, top + 0.00005, z, 0.071, 0.0005, 0.016, 0.0002, soft);
        for (const dx of [-0.044, 0.044]) bolt(x + dx, top, z, 0.0043);
      }
      for (const x of [-0.43, 0.43]) for (const z of [-0.376, 0.376]) bolt(x * scale[0], row.h, z * scale[2]);
      for (const z of [-0.425, 0.425]) bolt(0, row.h, z * scale[2], 0.007);
      stamp('water', -0.218, row.h, 0.430 * scale[2], 0.175, 0.024);
      stamp('drain', 0.218, row.h, 0.430 * scale[2], 0.190, 0.024);
      stamp('inspect', -0.218, row.h, -0.430 * scale[2], 0.185, 0.022);
      stamp('number', 0.218, row.h, -0.430 * scale[2], 0.185, 0.022);
      // Narrow lid/frame joins and rubbed corner arrises, all on existing metal.
      for (const x of [-0.407, -0.023, 0.023, 0.407]) box(DARK, x * scale[0], 0.046 * scale[1], 0, 0.0012 * scale[0], 0.0015 * scale[1], 0.80 * scale[2]);
      stamp('wear', 0.35, row.h, 0.430 * scale[2], 0.065, 0.018);
    } else {
      for (const z of [-0.174, 0.174]) box(METAL, 0, 0.0345 * scale[1], z * scale[2], 1.331 * scale[0], 0.013 * scale[1], 0.029 * scale[2], { uv: 0.22 });
      for (const c of cs.slice(5)) {
        const [x, , z] = c.box.center;
        for (const dz of [-0.092, 0.092]) stamp('grip', x, c.box.max[1], z + dz, 0.024, 0.072);
        if (c.index % 2 === 1) castGrip(x, c.box.max[1], 0, 0.006, 0.049);
      }
      for (const x of [-0.678, 0.678]) for (const z of [-0.144, 0.144]) bolt(x * scale[0], row.h, z * scale[2], 0.0074);
      for (const x of [-0.42, 0.42]) {
        bolt(x * scale[0], row.h, 0.194 * scale[2], 0.0065);
        // A recessed key socket, kept in the original back rim rather than
        // adding handles or changing the clean slatted silhouette.
        roundedBox(DARK, x, row.h - 0.0002, -0.194 * scale[2], 0.033, 0.0012, 0.012, 0.0004, soft);
        box(METAL, x, row.h + 0.0001, -0.194 * scale[2], 0.008, 0.0007, 0.013);
      }
      stamp('water', -0.13, row.h, 0.194 * scale[2], 0.16, 0.023);
      stamp('drain', 0.13, row.h, 0.194 * scale[2], 0.19, 0.023);
      stamp('inspect', -0.17, row.h, -0.194 * scale[2], 0.20, 0.023);
      stamp('number', 0.18, row.h, -0.194 * scale[2], 0.18, 0.023);
      stamp('flow', 0.32, row.h, 0.194 * scale[2], 0.063, 0.021);
      for (const x of [-0.54, 0.54]) stamp('wear', x, row.h, 0.194 * scale[2], 0.075, 0.024);
    }
  } else {
    cylinder(BASE, 0, 0.010125 * scale[1], 0, row.w / 2, 0.02025 * scale[1], { seg: 48, res: 10 });
    ring(METAL, row.w / 2, 0.388125 * scale[0], 0.02025 * scale[1], row.h);
    cylinder(DARK, 0, 0.0275625 * scale[1], 0, 0.38475 * scale[0], 0.014625 * scale[1], { seg: 48, res: 10 });
    for (const c of cs.slice(1)) {
      const [x, y, z] = c.box.center, [w, h, d] = c.box.size;
      const part = roundedBox(METAL, x, y, z, w, h, d, 0.0015, soft);
      part.sourceSize = c.box.size;
      if (c.index <= 7) {
        for (const sign of [-1, 1]) stamp('grip', x, c.box.max[1], sign * Math.min(d * 0.28, 0.135), 0.019, 0.055);
        if (c.index % 2 === 1) castGrip(x, c.box.max[1], 0.035, 0.005, 0.041);
      }
    }
    // Concentric casting seam on the original wide rim; no filled-in cover.
    ring(DARK, 0.3981, 0.3967, row.h - 0.0005, row.h + 0.00008, 0.0001);
    for (const angle of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) bolt(Math.sin(angle) * 0.421, row.h, Math.cos(angle) * 0.421, 0.0082);
    stamp('water', 0, row.h, 0.422, 0.145, 0.027);
    stamp('drain', 0, row.h, -0.422, 0.145, 0.027);
    for (const x of [-0.422, 0.422]) {
      roundedBox(DARK, x, row.h - 0.0001, 0, 0.013, 0.001, 0.039, 0.00045, soft);
      box(METAL, x, row.h + 0.0001, 0, 0.013, 0.0007, 0.008);
    }
    for (const x of [-0.10125, 0.10125]) for (const z of [-0.21375, 0.21375]) stamp('screw', x, row.h, z, 0.012, 0.012);
    stamp('wear', 0.16, row.h, 0.390, 0.061, 0.018);
  }

  fitCatalog(row);
  return {
    materials: [
      { name: 'Original grey cast iron', color: [...metal, 1], texture: 0 },
      { name: 'Original blue-black recesses and lifting tabs', color: [...dark, 1], texture: 0 },
      { name: 'Original lower casting', color: [...base, 1], texture: 0 },
      { name: 'Cast lettering, bolt slots, slip-resistant marks', color: [...metal, 1], texture: 1 },
    ],
    textures: await sharedTextures(),
    bake: { strength: 0.12 },
  };
}
