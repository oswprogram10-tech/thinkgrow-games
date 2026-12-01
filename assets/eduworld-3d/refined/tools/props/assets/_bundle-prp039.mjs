// Closed school shoe cabinets and hinged wardrobes. All original door counts,
// right-hand pulls, shelf levels and concealed hanging fittings are retained.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(n => n.toString(16).padStart(2, '0')).join('');
const color = c => [...c.map(n => n / 255), 1];
const paintColor = c => [...c.map(n => {
  const v = n / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}), 1];
const small = { seg: 1, res: 10, uv: 0.4 };
const ids = { WOOD: 0, PAINT: 1, METAL: 2, DARK: 3, IVORY: 4, BRASS: 5, ATLAS: 6, RUBBER: 7 };
const { WOOD, PAINT, METAL, DARK, IVORY, BRASS, ATLAS, RUBBER } = ids;

// The exact same four texture images are embedded by all six variants.
async function sharedTextures() {
  const cells = [];
  const text = (x, y, s, t, fill = P.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${hex(fill)}" ${extra}>${t}</text>`;
  const tile = (i, content, bg = P.ivory) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    cells.push(`<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${hex(bg)}"/>${content}</g>`);
  };
  const shoe = `<path d="M12 28q11 1 14-12l9 8 3 11 19 7q5 3 2 9H10q-3-8 2-23Z" fill="${hex(P.teal)}"/><path d="M10 50h49M33 29l9 3m-7 3 9 3" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/>`;
  const shirt = `<path d="m10 22 16-11q7 8 14 0l16 11-8 12-7-4v24H25V30l-7 4Z" fill="${hex(P.teal)}"/><path d="M26 11q7 18 14 0" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/>`;
  for (let i = 0; i < 3; i++) {
    tile(i, shoe + text(70, 45, 36, `0${i + 1}`));
    tile(4 + i, shirt + text(70, 45, 36, `0${i + 1}`));
  }
  tile(3, text(64, 42, 31, '신발장', P.navy, 'text-anchor="middle"'));
  tile(7, text(64, 40, 26, '우리 반 옷장', P.navy, 'text-anchor="middle"'));
  tile(8, text(64, 26, 17, '안전 확인', P.navy, 'text-anchor="middle"') + text(64, 48, 13, '모서리 · 나사', P.navy, 'text-anchor="middle"'), P.sand);
  tile(9, `<ellipse cx="64" cy="32" rx="46" ry="23" fill="${hex(P.steel)}" stroke="${hex(P.warmGrey)}" stroke-width="2"/><path d="M38 32h52M64 19v26" stroke="${hex(P.navy)}" stroke-width="4"/>`, P.steel);
  tile(10, `<circle cx="64" cy="32" r="10" fill="${hex(P.charcoal)}"/><path d="M60 32h8v17h-8Z" fill="${hex(P.charcoal)}"/>`, P.brass);
  tile(11, `<path d="M0 18h128M0 46h128" stroke="${hex(P.warmGrey)}" stroke-width="2"/>`, P.steel);
  tile(12, text(64, 41, 23, '신발은 나란히', P.navy, 'text-anchor="middle"'));
  tile(13, text(64, 41, 23, '외투 · 체육복', P.navy, 'text-anchor="middle"'));
  tile(14, text(64, 40, 23, '개인 보관', P.navy, 'text-anchor="middle"'));
  tile(15, `<path d="m17 27 18-2m40 18 22-2m5-17 10 1" stroke="${hex(P.cream)}" stroke-width="2"/>`, P.sand);
  return [
    await woodTexture('oak', { seed: 39, size: 128, marks: false }),
    await paintTexture(P.white, { seed: 39, size: 128, chips: 0.999, under: P.sand }),
    await metalTexture(P.steel, { seed: 39, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex(P.ivory)}"/>${cells.join('')}</svg>`, 512, 512),
  ];
}

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(ATLAS, x, y, z, w, h, facing);
  const u = (tile % 4) * 128, v = Math.floor(tile / 4) * 64;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + 1 + p.uvs[i] * 126) / 512;
    p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * 62) / 512;
  }
  return p;
}

function screw(x, y, z, facing = '+z', size = 0.009) {
  sticker(9, x, y, z, size, size, facing);
}

function plate(tile, x, y, front, w, h) {
  roundedBox(IVORY, x, y, front + 0.0025, w + 0.008, h + 0.007, 0.005, 0.002, small);
  sticker(tile, x, y, front + 0.0052, w, h);
  for (const s of [-1, 1]) screw(x + s * (w / 2 - 0.005), y, front + 0.0054, '+z', 0.005);
}

function hinge(x, y, front) {
  box(METAL, x + 0.006, y, front + 0.001, 0.022, 0.047, 0.003);
  cylinder(METAL, x, y, front + 0.005, 0.0048, 0.055, { seg: 6, res: 1 });
  for (const s of [-1, 1]) {
    screw(x + 0.011, y + s * 0.015, front + 0.0028, '+z', 0.006);
    box(DARK, x, y + s * 0.016, front + 0.0098, 0.006, 0.0013, 0.001);
  }
}

function pull(x, y, front, depth, height) {
  // Original slim vertical pulls are deliberately kept on each door's right.
  for (const s of [-1, 1]) {
    box(METAL, x, y + s * (height / 2 - 0.014), front + depth / 2, 0.017, 0.019, depth);
    screw(x, y + s * (height / 2 - 0.014), front + depth - 0.0002, '+z', 0.007);
  }
  roundedBox(METAL, x, y, front + depth - 0.008, 0.016, height, 0.016, 0.005, small);
}

function lock(x, y, front) {
  cylinder(BRASS, x, y, front + 0.002, 0.010, 0.004, { axis: 'z', seg: 10, res: 1 });
  sticker(10, x, y, front + 0.0042, 0.014, 0.014);
}

// Rounded recessed slots need only their visible face: the closed door behind
// them supplies the thickness. This keeps the many small louvers inexpensive.
function vent(x, y, z, w, h) {
  const r = h / 2, ring = [];
  for (const [cx, cy, start] of [
    [x + w / 2 - r, y + h / 2 - r, 0],
    [x - w / 2 + r, y + h / 2 - r, Math.PI / 2],
    [x - w / 2 + r, y - h / 2 + r, Math.PI],
    [x + w / 2 - r, y - h / 2 + r, Math.PI * 1.5],
  ]) for (let j = 0; j <= 2; j++) {
    const angle = start + j * Math.PI / 4;
    ring.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle), z]);
  }
  const positions = [x, y, z, ...ring.flat()], indices = [];
  for (let j = 0; j < ring.length; j++) indices.push(0, j + 1, (j + 1) % ring.length + 1);
  allParts().push({ material: DARK, positions, indices,
    normals: Array.from({ length: ring.length + 1 }, () => [0, 0, 1]).flat(),
    uvs: Array((ring.length + 1) * 2).fill(0), decal: true,
    box: { min: [x - w / 2, y - h / 2, z - 0.001], max: [x + w / 2, y + h / 2, z + 0.001] },
  });
}

function hanger(x, y, z, width) {
  const line = (a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const p = box(METAL, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, Math.hypot(dx, dy), 0.006, 0.009);
    transform(p, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z] });
  };
  line([x - width / 2, y - 0.055], [x, y + 0.017]);
  line([x, y + 0.017], [x + width / 2, y - 0.055]);
  line([x - width / 2, y - 0.055], [x + width / 2, y - 0.055]);
  box(METAL, x, y + 0.029, z, 0.006, 0.036, 0.009);
  box(METAL, x + 0.007, y + 0.046, z, 0.020, 0.006, 0.009);
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const wardrobe = short.includes('hinged-wardrobe');
  const variant = short.includes('-003-') ? 2 : short.includes('-002-') ? 1 : 0;
  const paint = [P.sky, P.sage, P.blush][variant];
  const doorCount = wardrobe ? variant + 1 : 2;
  const levels = [3, 4, 5][variant];
  const zx = D / (wardrobe ? 0.588 : 0.418);
  const bodyFront = D / 2 - 0.068 * zx;
  const back = -D / 2;
  const front = D / 2 - 0.0385 * zx;
  const bodyDepth = bodyFront - back;
  const centerZ = (bodyFront + back) / 2;
  const t = 0.027, doorThickness = 0.035 * zx;
  const pitch = W / doorCount;
  const opts = { seg: 1, res: 0.65, uv: 0.85 };

  // Warm wood case: exact catalog extents, with separately built inset back.
  for (const side of [-1, 1]) roundedBox(WOOD, side * (W / 2 - t / 2 - 0.001), H / 2, centerZ, t, H, bodyDepth, 0.006, opts);
  for (const y of [0.0225, H - 0.0225]) roundedBox(y > H / 2 ? IVORY : WOOD, 0, y, centerZ, W, 0.045, bodyDepth, 0.009, { ...opts, seg: 2 });
  box(WOOD, 0, H / 2, back + 0.012, W - 2 * t, H - 0.08, 0.018, { uv: 1.0, res: 0.30 });
  for (let i = 1; i < doorCount; i++) {
    roundedBox(WOOD, -W / 2 + i * pitch, H / 2, centerZ, wardrobe ? 0.034 : 0.045, H - 0.09, bodyDepth - 0.025, 0.003, small);
  }
  if (!wardrobe) {
    for (let i = 1; i < levels; i++) {
      const y = 0.0225 + (H - 0.045) * i / levels;
      roundedBox(WOOD, 0, y, centerZ, W - 2 * t, 0.045, bodyDepth - 0.013, 0.004, small);
      // Rear joints expose the same shelf rhythm as the original cabinet.
      box(WOOD, 0, y, back + 0.004, W - 0.07, 0.012, 0.004);
      for (const s of [-1, 1]) box(IVORY, s * (W / 2 - 0.0005), y, centerZ, 0.001, 0.010, bodyDepth - 0.055);
    }
  } else {
    cylinder(METAL, 0, 1.48, centerZ, 0.013, W * 0.84, { axis: 'x', seg: 8, res: 2 });
    const count = [3, 4, 5][variant];
    for (let i = 0; i < count; i++) hanger(-W / 4 + W / 2 * i / (count - 1), 1.405, centerZ, Math.min(0.21, pitch * 0.6));
  }

  for (let i = 0; i < doorCount; i++) {
    const x = -W / 2 + pitch * (i + 0.5);
    const dw = pitch - 0.025;
    roundedBox(PAINT, x, H / 2, front - doorThickness / 2, dw, H - 0.025, doorThickness, 0.009,
      { seg: 2, res: 0.30, uv: 0.22 });
    const pullX = x + (wardrobe && doorCount === 1 ? W * 0.2733 : pitch * 0.2673);
    pull(pullX, H / 2, front, D / 2 - front, 0.164);
    lock(pullX, H / 2 - 0.135, front);
    for (const f of (wardrobe ? [0.16, 0.5, 0.84] : [0.18, 0.82])) hinge(x - dw / 2 + 0.012, H * f, front);
    plate((wardrobe ? 4 : 0) + i, x, H - (wardrobe ? 0.22 : 0.235), front, wardrobe ? 0.153 : 0.150, 0.060);
    // Small louvers are shallow dark recesses, not transparent openings.
    const ventY = wardrobe ? 0.20 : 0.15;
    for (let j = 0; j < 3; j++) vent(x, ventY + j * 0.018, front + 0.0003, Math.min(0.14, dw * 0.40), 0.005);
    if (!wardrobe && i === 0) for (let j = 0; j <= variant; j++) {
      const vx = x - dw * 0.25 + j * dw * 0.28;
      vent(vx, 1.10, front + 0.0003, 0.080 * W / 1.1, 0.008);
    }
    // An understated wooden threshold protects the painted lower door edge.
    box(WOOD, x, 0.042, front + 0.001, dw - 0.02, 0.012, 0.002);
  }

  // One clear Korean category label and a short, friendly care reminder.
  plate(wardrobe ? 7 : 3, -W / 2 + pitch / 2, H - 0.065, front, wardrobe ? 0.25 : 0.19, 0.047);
  sticker(wardrobe ? 13 : 12, -W / 2 + pitch / 2, wardrobe ? 0.34 : 0.31, front + 0.0007, 0.19, 0.052);
  for (const side of [-1, 1]) for (const y of [0.07, H - 0.07]) {
    screw(side * (W / 2 - 0.055), y, back + 0.0028, '-z', 0.009);
    // Dowels on the sides remain inset within the original footprint.
    screw(side * W / 2, y, centerZ, side > 0 ? '+x' : '-x', 0.009);
  }
  sticker(8, W / 2 - 0.13, 0.13, back + 0.0028, 0.15, 0.058, '-z');
  // Two tiny clean scuffs, well below eye level, on each exposed side edge.
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) box(IVORY,
    s * (W / 2 - 0.0005), 0.08 + j * 0.017, centerZ + 0.05 - j * 0.025, 0.0007, 0.0013, 0.014 + j * 0.005);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(RUBBER,
    sx * (W / 2 - 0.055), 0.004, centerZ + sz * (bodyDepth / 2 - 0.045), 0.05, 0.008, 0.043);

  return {
    materials: [
      { name: 'Oak case and shelf edges', texture: 0 },
      { name: 'Soft painted doors', texture: 1, color: paintColor(paint) },
      { name: 'Brushed metal fittings', texture: 2 },
      { name: 'Recessed vents', color: paintColor(P.navy) },
      { name: 'Ivory laminated cap and enamel plates', texture: 1, color: paintColor(P.ivory) },
      { name: 'Brass key locks', color: paintColor(P.brass) },
      { name: 'Shared Korean labels and hardware atlas', texture: 3 },
      { name: 'Rubber contact pads', color: color(P.charcoal) },
    ],
    textures: await sharedTextures(),
    // Keep contact shade close to fittings instead of spreading it across a
    // broad, otherwise clean painted door through the low-poly vertex bake.
    bake: { far: 0.09, strength: 0.28 },
  };
}
