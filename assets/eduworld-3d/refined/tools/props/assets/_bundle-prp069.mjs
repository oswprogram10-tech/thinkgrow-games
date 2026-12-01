// prp069: retain the catalog's tan upright panels, ivory boards, shelf counts,
// central divider on double-sided cases, and closed backs/casters on rolling cases.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

// Sampled independently from COLOR_0 in each original GLB. Their base-color
// material factors are white: these vertex colors carry the actual finish.
const SOURCES = {
  'interior-200-double-sided-bookshelf-001-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tiers: 2, cols: 1 },
  'interior-200-double-sided-bookshelf-003-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tiers: 4, cols: 1 },
  'interior-200-double-sided-bookshelf-002-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tiers: 3, cols: 1 },
  'interior-200-rolling-shelf-001-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tire: [0.22323, 0.31399, 0.32778], caster: [0.36131, 0.46208, 0.48515], tiers: 3, cols: 1 },
  'interior-200-rolling-shelf-003-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tire: [0.22323, 0.31399, 0.32778], caster: [0.36131, 0.46208, 0.48515], tiers: 5, cols: 3 },
  'interior-200-rolling-shelf-002-v1': { wood: [0.63076, 0.45641, 0.27468], ivory: [0.8388, 0.78354, 0.66539], tire: [0.22323, 0.31399, 0.32778], caster: [0.36131, 0.46208, 0.48515], tiers: 4, cols: 2 },
};
const colors = ['sky', 'blush', 'butter', 'sage', 'peach', 'navy', 'mint', 'lilac'];
const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const toSRGB = c => c.map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const linear = c => c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const opts = { seg: 1, res: 3, uv: 0.7 };
const WOOD = 0, IVORY = 1, METAL = 2, TIRE = 3, PAPER = 4, ATLAS = 5, FIRST = 6;
function soft(m, x, y, z, w, h, d, r = 0.005) {
  const part = roundedBox(m, x, y, z, w, h, d, r, m === WOOD ? { ...opts, uv: 1.65 } : opts);
  // Paint uses a continuous, low-contrast coordinate field, allowing the kit's
  // identical bevel vertices to be welded without changing rounded silhouettes.
  if (m !== WOOD) {
    part.uvs = [];
    for (let i = 0; i < part.positions.length; i += 3) part.uvs.push((part.positions[i] + part.positions[i + 2]) / 0.7, part.positions[i + 1] / 0.7);
  }
  const keys = new Map(), P = [], N = [], U = [], remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), u = part.uvs.slice(i * 2, i * 2 + 2);
    const key = [...p, ...n, ...u].map(v => v.toFixed(7)).join(',');
    if (!keys.has(key)) { keys.set(key, P.length / 3); P.push(...p); N.push(...n); U.push(...u); }
    remap.push(keys.get(key));
  }
  part.positions = P; part.normals = N; part.uvs = U;
  part.indices = part.indices.map(i => remap[i]);
  return part;
}

async function atlasTexture() {
  const words = ['우리 이야기', '숲과 나무', '작은 우주', '동물 친구', '오늘의 발견', '그림 여행', '마음 한 뼘', '함께 읽기'];
  let s = '';
  for (let i = 0; i < 8; i++) {
    const x = i * 64, c = rgb(PALETTE[colors[i]]), ink = rgb(PALETTE[i === 5 ? 'ivory' : 'navy']);
    s += `<g transform="translate(${x},0)"><rect width="64" height="256" fill="${c}"/>` +
      `<path d="M7 0V256M57 0V256" stroke="${ink}" stroke-opacity=".18" stroke-width="2"/>` +
      `<path d="M6 20H58M6 26H58M6 215H58" stroke="${ink}" stroke-width="2"/>` +
      `<text x="32" y="44" font-family="WenQuanYi Zen Hei,sans-serif" font-size="20" text-anchor="middle" fill="${ink}" writing-mode="tb">${words[i]}</text>` +
      `<rect x="13" y="222" width="38" height="25" rx="3" fill="${rgb(PALETTE.ivory)}"/>` +
      `<text x="32" y="239" font-family="sans-serif" font-size="12" text-anchor="middle" fill="${rgb(PALETTE.navy)}">${i + 1}0${i + 2}</text></g>`;
  }
  const labels = [['이야기', '함께 읽어요'], ['과학 · 자연', '새로운 발견'], ['그림책', '마음이 자라요'], ['만들기', '차곡차곡'], ['우리 책장', '읽는 즐거움'], ['제자리에', '모두의 약속'], ['도서 반납', '고마워요'], ['이동 후 잠금', '안전하게 써요']];
  labels.forEach(([a, b], i) => {
    const x = (i % 4) * 128, y = 256 + Math.floor(i / 4) * 128;
    s += `<g transform="translate(${x},${y})"><rect width="128" height="128" fill="${rgb(PALETTE.ivory)}"/>` +
      `<rect x="4" y="4" width="120" height="120" rx="12" fill="none" stroke="${rgb(PALETTE[colors[i]])}" stroke-width="6"/>` +
      `<g transform="translate(64,0) scale(.26,1)"><text x="0" y="54" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="${rgb(PALETTE.navy)}" font-size="42">${a}</text></g>` +
      `<path d="M26 67H102" stroke="${rgb(PALETTE[colors[i]])}" stroke-width="3"/>` +
      `<g transform="translate(64,0) scale(.3,1)"><text x="0" y="99" font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="${rgb(PALETTE.navy)}" font-size="28">${b}</text></g>` +
      `<text x="64" y="115" font-family="sans-serif" text-anchor="middle" fill="${rgb(PALETTE.navy)}" font-size="9">TG LIBRARY · 0${i + 1}</text></g>`;
  });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${s}</svg>`, 512, 512);
}
function tile(part, u0, v0, u1, v1) {
  part.uvs = part.uvs.map((v, i) => i % 2 ? v0 + v * (v1 - v0) : u0 + v * (u1 - u0));
  return part;
}
function label(which, x, y, z, w, h, facing = '+z') {
  const u = (which % 4) / 4, v = 0.5 + Math.floor(which / 4) / 4;
  return tile(decal(ATLAS, x, y, z, w, h, facing), u + 0.002, v + 0.002, u + 0.248, v + 0.248);
}
function spine(which, x, y, z, w, h, sign) {
  return tile(decal(ATLAS, x, y, z, w, h, sign > 0 ? '+z' : '-z'), which / 8 + 0.001, 0.001, (which + 1) / 8 - 0.001, 0.499);
}

function book(x, bottom, z, w, h, d, color, sign = 1, lean = 0) {
  const made = [], y = bottom + h / 2;
  // Rounded binding with a recessed page block: the cover overhang remains visible.
  made.push(soft(FIRST + color, x, y, z, w, h, d, 0.003));
  made.push(decal(PAPER, x, bottom + h + 0.00025, z - sign * 0.003, w - 0.008, d - 0.014, 'up'));
  // Expose the paper at the fore edge, opposite the colored spine.
  made.push(decal(PAPER, x, y, z - sign * (d / 2 + 0.0003), w - 0.008, h - 0.01, sign > 0 ? '-z' : '+z'));
  made.push(spine(color, x, y, z + sign * (d / 2 + 0.0004), w - 0.001, h - 0.004, sign));
  if (lean) {
    for (const p of made) transform(p, { rotZ: lean, about: [x, bottom, z] });
    // Correct the tilted binding's lowest corner to sit on the shelf.
    const lift = bottom - Math.min(...made.filter(p => !p.decal).map(p => p.box.min[1]));
    for (const p of made) transform(p, { move: [0, lift, 0] });
  }
}
function bookGroup(x, bottom, front, count, height, depth, seed, sign = 1) {
  const widths = Array.from({ length: count }, (_, i) => 0.031 + ((i + seed) % 3) * 0.008);
  let at = x - widths.reduce((a, v) => a + v, 0) / 2;
  for (let i = 0; i < count; i++) {
    const w = widths[i], h = height * [0.93, 1, 0.83, 0.96, 0.88][(i + seed) % 5];
    const d = depth - ((i + seed) % 3) * 0.008;
    const lean = i === count - 1 && seed % 2 === 0 ? 7 : 0;
    // Leave the exact clearance required for a resting, tilted last volume.
    if (lean) at += h * Math.sin(lean * Math.PI / 180) + 0.003;
    book(at + w / 2, bottom, front - sign * d / 2, w, h, d, (i + seed) % 8, sign, lean);
    at += w + 0.003;
  }
  // A folded steel L bookend, visible beside the last book.
  const end = at + 0.004;
  box(METAL, end, bottom + height * 0.28, front - sign * depth * 0.48, 0.008, height * 0.56, depth * 0.65);
  box(METAL, end - 0.018, bottom + 0.003, front - sign * depth * 0.48, 0.045, 0.006, depth * 0.65);
}
function stack(x, bottom, front, width, depth, seed, sign = 1, count = 2) {
  for (let i = 0; i < count; i++) {
    const h = 0.027 + (i % 2) * 0.008, y = bottom + h / 2;
    const dx = i % 2 ? 0.014 : 0;
    soft(FIRST + (seed + i) % 8, x + dx, y, front - sign * depth / 2, width, h, depth, 0.004);
    box(PAPER, x + dx, y, front - sign * depth / 2, width - 0.009, h - 0.009, depth + 0.0005, { uv: 0.15 });
    bottom += h;
  }
}
function basket(x, bottom, front, w, h, d, color, sign = 1) {
  const z = front - sign * d / 2;
  soft(FIRST + color, x, bottom + h / 2, z, w, h, d, 0.009);
  box(FIRST + color, x, bottom + h - 0.012, z, w + 0.007, 0.018, d + 0.007);
  // Finger pull: dark recessed slot with a pale interior, and a readable label.
  soft(METAL, x, bottom + h - 0.04, front + sign * 0.0006, w * 0.24, 0.015, 0.003, 0.004);
  label(3, x, bottom + h * 0.37, front + sign * 0.0023, w * 0.55, h * 0.36, sign > 0 ? '+z' : '-z');
}
function plant(x, bottom, z, scale = 1) {
  cylinder(FIRST + 4, x, bottom + 0.035 * scale, z, 0.041 * scale, 0.07 * scale, { seg: 10, res: 2 });
  cylinder(WOOD, x, bottom + 0.071 * scale, z, 0.035 * scale, 0.004 * scale, { seg: 10, res: 2 });
  box(FIRST + 3, x, bottom + 0.11 * scale, z, 0.006 * scale, 0.08 * scale, 0.006 * scale);
  for (const [side, yy, zz] of [[-1, 0.115, 0], [1, 0.15, 0.006], [-1, 0.18, -0.005]]) {
    const p = soft(FIRST + (side < 0 ? 3 : 6), x + side * 0.022 * scale, bottom + yy * scale, z + zz * scale, 0.065 * scale, 0.019 * scale, 0.03 * scale, 0.008 * scale);
    transform(p, { rotZ: side * 25, about: [x + side * 0.022 * scale, bottom + yy * scale, z] });
  }
}
function pins(x, bottom, z, height, sign = 1) {
  for (const dy of [0.11, Math.max(0.16, height - 0.09)]) {
    // Discrete flush cam-lock heads: eight-sided, with screwdriver slots.
    cylinder(METAL, x, bottom + dy, z, 0.0055, 0.002, { axis: 'z', seg: 8, res: 2 });
    box(TIRE, x, bottom + dy, z + sign * 0.0011, 0.006, 0.0013, 0.0004);
  }
}
function casters(W, D, base) {
  const radius = 0.043, z0 = D * 0.3;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * W * 0.416, z = sz * z0;
    cylinder(TIRE, x, radius, z, radius, 0.036, { axis: 'x', seg: 12, res: 2 });
    cylinder(METAL, x + sx * 0.019, radius, z, 0.016, 0.004, { axis: 'x', seg: 8, res: 2 });
    for (const s of [-1, 1]) box(METAL, x + s * 0.024, 0.076, z, 0.007, 0.067, 0.037);
    box(METAL, x, base - 0.004, z, 0.071, 0.018, 0.065);
    cylinder(METAL, x, 0.111, z, 0.016, 0.025, { seg: 8, res: 2 });
    if (sz > 0) soft(TIRE, x, 0.078, z + 0.032, 0.03, 0.008, 0.024, 0.003);
  }
}

export default async function make(row) {
  const source = SOURCES[row.short];
  if (!source) throw new Error(`No original finish recorded for ${row.short}`);
  const { w: W, d: D, h: H } = row, { tiers, cols } = source;
  const rolling = !!source.tire, variant = +row.short.match(/-(00\d)-v1$/)[1] - 1;
  const base = rolling ? 0.1278 : 0, bodyH = H - base, t = 0.045;
  const step = (bodyH - t) / tiers;
  const bodyD = D - 0.004;
  const metalBase = linear(PALETTE.steel);
  const materials = [
    { name: 'Original warm tan upright wood', texture: 0 },
    { name: 'Original ivory horizontal boards and edge bands', texture: 1 },
    { name: 'Original blue-grey caster steel and fittings', texture: 4,
      color: [...(source.caster || [0.36131, 0.46208, 0.48515]).map((v, k) => v / metalBase[k]), 1] },
    { name: 'Original blue-grey rubber wheels', color: [...(source.tire || [0.22323, 0.31399, 0.32778]), 1] },
    { name: 'Fine cream paper edges', texture: 3 },
    { name: 'Shared Korean spine and shelf label atlas', texture: 2 },
    ...colors.map(k => ({ name: `Accessory ${k}`, texture: 5, color: [...linear(PALETTE[k]).map(v => v / linear(PALETTE.white)[0]), 1] })),
  ];
  const textures = [
    await woodTexture({ base: toSRGB(source.wood), grain: WOODS.oak.grain * 0.45 }, { size: 256, seed: 69, marks: true }),
    await paintTexture(toSRGB(source.ivory), { size: 128, seed: 69, chips: 0.998, under: toSRGB(source.ivory) }),
    await atlasTexture(),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(PALETTE.ivory)}"/><path d="${Array.from({ length: 24 }, (_, i) => `M0 ${i * 5 + 2}H128`).join(' ')}" stroke="${rgb(PALETTE.sand)}" stroke-width=".6"/></svg>`, 128, 128),
    await metalTexture(PALETTE.steel, { size: 64, seed: 69 }),
    await paintTexture(PALETTE.white, { size: 64, seed: 69, chips: 1 }),
  ];

  // Full-size ivory top and base establish the exact catalog footprint.
  for (let i = 0; i <= tiers; i++) {
    const y = base + t / 2 + i * step;
    // The top retains the full depth. Shelf fronts sit 2 mm behind their labels,
    // keeping the labels visible while every vertex stays inside the footprint.
    soft(IVORY, 0, y, 0, W, t, i === tiers ? D : D - 0.004, 0.006);
  }
  for (const sx of [-1, 1]) {
    soft(WOOD, sx * (W / 2 - t / 2), base + bodyH / 2, 0, t, bodyH, bodyD, 0.007);
    // Upright front edges stay the original tan wood, on both usable faces.
    for (const sign of rolling ? [1] : [1, -1]) {
      soft(WOOD, sx * (W / 2 - 0.009), base + bodyH / 2, sign * (D / 2 - 0.006), 0.018, bodyH, 0.012, 0.003);
      pins(sx * (W / 2 - 0.009), base, sign * (D / 2 - 0.0018), bodyH, sign);
    }
    // Shelf-end edge banding is ivory on the originals, rather than new paint.
    for (let i = 1; i < tiers; i++) {
      box(IVORY, sx * (W / 2 - 0.0016), base + t / 2 + i * step, 0, 0.0024, 0.009, D - 0.007);
    }
  }
  if (rolling) {
    // Inset back panel with original pale shelf joints visible from the back.
    soft(WOOD, 0, base + bodyH / 2, -D / 2 + 0.013, W - 0.009, bodyH - 0.009, 0.022, 0.004);
    for (let i = 1; i < tiers; i++) box(IVORY, 0, base + t / 2 + i * step, -D / 2 + 0.0015, W - 0.02, 0.006, 0.002);
    for (let i = 1; i < cols; i++) {
      const x = -W / 2 + i * W / cols;
      soft(WOOD, x, base + bodyH / 2, 0, 0.029, bodyH - t, D - 0.014, 0.005);
      box(WOOD, x, base + bodyH / 2, D / 2 - 0.004, 0.014, bodyH - t, 0.006);
    }
    casters(W, D, base);
    label(7, 0, base + bodyH * 0.78, -D / 2 + 0.001, 0.23, 0.105, '-z');
    label(5, -W * 0.27, base + 0.023, D / 2 - 0.001, 0.15, 0.032);
  } else {
    // The original spine panel separates two independently usable shelf faces.
    soft(WOOD, 0, H / 2, 0, W - 0.01, H - 0.01, D * 0.04615, 0.004);
  }

  if (!rolling) {
    for (const sign of [1, -1]) for (let tier = 0; tier < tiers; tier++) {
      const bottom = t + tier * step, free = step - t;
      const front = sign * (D / 2 - 0.028);
      const bh = Math.min(0.275, free * 0.69), depth = Math.min(0.19, D / 2 - 0.04);
      const count = tiers === 2 ? 5 : tiers === 3 ? 4 : 3;
      const x = (tier + (sign < 0 ? 1 : 0)) % 2 ? W * 0.22 : -W * 0.23;
      bookGroup(x, bottom, front, count, bh, depth, tier + variant + (sign < 0 ? 3 : 0), sign);
      if (tier === 0) {
        basket(-x * 0.85, bottom, front - sign * 0.005, 0.23, Math.min(0.16, free * 0.5), depth * 0.86, (variant + (sign > 0 ? 0 : 4)) % 8, sign);
      } else if (tier === tiers - 1 && sign > 0) {
        plant(-x * 0.9, bottom, front - sign * 0.12, 0.8);
      } else if (tier === 1 && sign < 0) {
        stack(-x * 0.8, bottom, front, 0.22, depth * 0.95, variant + 2, sign);
      }
      label(tier % 4, x, bottom - t / 2, sign * (D / 2 - 0.0008), 0.15, 0.032, sign > 0 ? '+z' : '-z');
    }
  } else {
    for (let tier = 0; tier < tiers; tier++) for (let col = 0; col < cols; col++) {
      const bottom = base + t + tier * step, free = step - t, cellW = W / cols;
      const x = -W / 2 + cellW * (col + 0.5), front = D / 2 - 0.027;
      const bh = Math.min(0.275, free * 0.77), depth = Math.min(0.2, D - 0.08), seed = tier + col + variant;
      const type = cols === 1 ? tier : (tier * 2 + col) % 5;
      if (cols === 1) {
        bookGroup(x - W * 0.22, bottom, front, 5, bh, depth, seed);
        if (tier === 0) basket(W * 0.23, bottom, front, 0.27, 0.17, depth, 0);
        if (tier === 1) stack(W * 0.19, bottom, front, 0.27, depth, 2, 1, 3);
        if (tier === 2) plant(W * 0.24, bottom, -0.02, 0.88);
      } else if (type === 0 || type === 3) {
        bookGroup(x - 0.01, bottom, front, cols === 3 ? 3 : 4, bh, depth, seed);
      } else if (type === 1) {
        basket(x, bottom, front, Math.min(cellW * 0.67, 0.28), free * 0.58, depth, (seed + 3) % 8);
      } else if (type === 2) {
        stack(x - 0.008, bottom, front, Math.min(0.245, cellW * 0.67), depth, seed, 1, 2);
      } else if (tier === tiers - 1) {
        plant(x, bottom, -0.015, 0.76);
      }
      if ((tier + col) % 2 === 0) label(seed % 4, x, bottom - t / 2, D / 2 - 0.0008, Math.min(0.14, cellW * 0.4), 0.032);
    }
  }
  const points = allParts().reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceed the 6000-point limit`);
  return { materials, textures, bake: { far: 0.18, strength: 0.24 } };
}
