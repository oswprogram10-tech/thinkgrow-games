// Bus bundle prp162: articulated buses and matching village minibuses.
// The proportions and the three paint schemes follow the supplied library models;
// the extra geometry is deliberately small, rounded, and kept inside the catalog box.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { paintTexture, glassTexture, metalTexture, labelTexture } from '../../style.mjs';

// These are the dominant COLOR_0 values read from the six original GLBs.  The
// roof, glazing, frame, lamps, and the three body colours stay on their original
// faces and are not shared between variants.
const ORIGINAL = {
  body: [
    [0.4507857859, 0.5972017646, 0.64447969198], // sky-blue 001
    [0.6866853237, 0.5028864741, 0.57758045197], // blush 003
    [0.5457244515, 0.6172065735, 0.39675521851], // sage 002
  ],
  roof: [0.8549926281, 0.8069522381, 0.6866853237],
  window: [0.5583403707, 0.7758222222, 0.8227857351],
  frame: [0.1169706658, 0.1844749898, 0.2269658744],
  frameHighlight: [0.3324515224, 0.4072402120, 0.4396571815],
  headlamp: [1, 0.8713670969, 0.5457244515],
  taillamp: [0.65837484598, 0.3467040658, 0.3185467720],
};

// GLB vertex colours are linear, while the bundled textures are sRGB-encoded.
// Convert original material values before baking those colours into textures.
const rgb = (c) => c.map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255);
const ro = (mat, x, y, z, w, h, d, r = 0.018, opts = {}) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, ...opts, res: Math.max(0.88, opts.res ?? 0.48) });

function variantOf(row) {
  if (row.short.includes('003')) return 1;
  if (row.short.includes('002')) return 2;
  return 0;
}

function addWheel(matTire, matHub, matFrame, x, y, z, W) {
  // Original anchor centres are at y=.273 and the visible tyres reach the road;
  // retain their tall profile instead of letting the skirts swallow them.
  const tireR = 0.273, tireW = 0.20;
  cylinder(matTire, x, y, z, tireR, tireW, { axis: 'x', seg: 10, bevel: 0.012, res: 0.2 });
  const side = x > 0 ? 1 : -1, outer = side * (W / 2 - 0.013);
  cylinder(matHub, outer, y, z, 0.145, 0.024, { axis: 'x', seg: 8, bevel: 0.008, res: 0.2 });
  cylinder(matFrame, side * (W / 2 - 0.004), y, z, 0.072, 0.012, { axis: 'x', seg: 8, bevel: 0.004, res: 0.2 });
  // Four small lug heads are enough to make the wheels read at room scale.
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2);
    cylinder(matFrame, side * (W / 2 - 0.003), y + Math.sin(a) * 0.104, z + Math.cos(a) * 0.104,
      0.012, 0.008, { axis: 'x', seg: 5, bevel: 0, res: 0.2 });
  }
}

function windowPane(matFrame, matGlass, W, side, y, z, h = 0.42, d = 0.47) {
  // Slightly recessed body sides leave a narrow reveal so frames and glass sit on top,
  // not buried behind the opaque body surface.
  box(matFrame, side * (W / 2 - 0.020), y, z, 0.034, h + 0.10, d + 0.10, { uv: 0.6, res: 0 });
  box(matGlass, side * (W / 2 - 0.004), y, z, 0.006, h, d, { uv: 0.6, res: 0 });
}

function windowCenters(a, b, minCount = 3) {
  const margin = Math.min(0.38, (b - a) * 0.16), usable = Math.max(0.8, b - a - 2 * margin);
  const count = Math.max(minCount, Math.floor(usable / 0.58));
  const step = usable / count;
  return Array.from({ length: count }, (_, i) => a + margin + step * (i + 0.5));
}

function sideDoor(matBody, matFrame, matGlass, matMetal, W, D, side) {
  // Entry reference is on x=-.671, close to the -z driver end.
  const z = side === -1 ? -D * (D > 4 ? 0.274 : 0.268) : -D * 0.274;
  ro(matFrame, side * (W / 2 - 0.020), 0.98, z, 0.034, 1.03, 0.64, 0.018, { res: 0.3 });
  ro(matGlass, side * (W / 2 - 0.004), 1.40, z + 0.015, 0.006, 0.40, 0.51, 0.012, { res: 0.4 });
  ro(matBody, side * (W / 2 - 0.004), 0.76, z - 0.015, 0.006, 0.30, 0.51, 0.012, { res: 0.4 });
  ro(matMetal, side * (W / 2 - 0.004), 1.08, z - 0.285, 0.006, 0.045, 0.018, 0.006, { res: 1 });
  ro(matMetal, side * (W / 2 - 0.003), 1.12, z - 0.285, 0.006, 0.012, 0.06, 0.004, { res: 1 });
  for (const y of [0.60, 1.35]) ro(matMetal, side * (W / 2 - 0.003), y, z + 0.27, 0.006, 0.045, 0.026, 0.006, { res: 1 });
}

function frontAndRear(matBody, matFrame, matGlass, matMetal, matHead, matTail, W, D) {
  // Driver front (-z): windshield, central pillar, destination board, grille, lamps and bumper.
  const front = -D / 2;
  // The body ends are inset; these parts form the proper broad, visible front face.
  ro(matFrame, 0, 1.29, front + 0.020, 1.30, 0.76, 0.040, 0.035, { res: 0.28, seg: 2 });
  ro(matGlass, 0, 1.29, front + 0.002, 1.18, 0.64, 0.012, 0.026, { res: 0.4 });
  ro(matFrame, 0, 1.29, front - 0.006, 0.022, 0.60, 0.012, 0.006, { res: 0.3 });
  ro(matFrame, 0, 1.785, front + 0.020, 0.54, 0.15, 0.040, 0.018, { res: 0.28 });
  for (const side of [-1, 1]) {
    ro(matFrame, side * (W / 2 - 0.09), 1.46, front + 0.020, 0.055, 0.13, 0.035, 0.012, { res: 0.25 });
    ro(matMetal, side * (W / 2 - 0.09), 1.58, front + 0.020, 0.04, 0.018, 0.045, 0.006, { res: 0.5 });
  }
  ro(matFrame, 0, 0.57, front + 0.020, 0.46, 0.14, 0.030, 0.018, { res: 0.2 });
  for (const y of [0.525, 0.555, 0.585, 0.615]) ro(matMetal, 0, y, front + 0.008, 0.34, 0.009, 0.012, 0.004, { res: 0.5 });
  ro(matMetal, 0, 0.34, front + 0.045, W - 0.18, 0.10, 0.09, 0.025, { res: 0.25 });
  for (const x of [-0.43, 0.43]) ro(matHead, x, 0.64, front + 0.008, 0.17, 0.12, 0.035, 0.022, { res: 0.2 });
  // Rear (+z): plain body end with red tail lamps and its bumper.
  const rear = D / 2;
  ro(matMetal, 0, 0.34, rear - 0.045, W - 0.18, 0.10, 0.09, 0.025, { res: 0.25 });
  for (const x of [-0.43, 0.43]) ro(matTail, x, 0.64, rear - 0.008, 0.17, 0.12, 0.035, 0.022, { res: 0.2 });
}

function roofEquipment(matRoof, matMetal, matFrame, W, D, H, variant, articulated) {
  const sectionCenters = [-(D + 0.18) / 4, (D + 0.18) / 4];
  const positions = articulated
    ? (variant === 1 ? [sectionCenters[0] - 0.32, sectionCenters[0] + 0.32, sectionCenters[1]] : sectionCenters)
    : (variant === 1 ? [-0.67, 0, 0.67] : variant === 2 ? [-0.48, 0.48] : [0.28]);
  for (const z of positions) ro(matMetal, 0, H - 0.025, z, 0.34, 0.05, 0.16, 0.025, { res: 0.1 });
  if (variant === 2) {
    // Reinforced-frame variant: two short roof rails, flush with the catalog top.
    for (const z of [-0.56, 0.56]) ro(matFrame, 0, H - 0.020, z, W - 0.20, 0.04, 0.035, 0.012, { res: 0.15 });
  }
}

function articulate(matFrame, W, gap) {
  for (let i = 0; i < 5; i++) {
    const z = -gap / 2 + gap * (i + 0.5) / 5;
    ro(matFrame, 0, 1.02, z, W - 0.18, 1.38, gap / 7, 0.012, { res: 0.3 });
  }
  ro(matFrame, 0, 0.34, 0, W - 0.20, 0.10, gap + 0.02, 0.018, { res: 0.1 });
}

function normalizeToCatalog(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], part.positions[i + k]);
      max[k] = Math.max(max[k], part.positions[i + k]);
    }
  }
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const part of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], part.positions[i + k]);
        hi[k] = Math.max(hi[k], part.positions[i + k]);
      }
    }
    part.box = { min: lo, max: hi };
  }
}

function buildCommon(row, variant, mats) {
  const { BODY, ROOF, FRAME, GLASS, TIRE, METAL, HEAD, TAIL, LABEL } = mats;
  const W = row.w, D = row.d, H = row.h, articulated = row.short.includes('articulated');
  // Leave the source-sized tyres clearly exposed below the body skirt.
  const bodyBottom = 0.32, bodyTop = H - 0.065, bodyH = bodyTop - bodyBottom;
  const bodyRadius = 0.065;

  if (articulated) {
  const gap = 0.18, endInset = 0.04, depth = D / 2 - gap / 2 - endInset, center = D / 4 + gap / 4 - endInset / 2;
    for (const z of [-center, center]) {
      ro(BODY, 0, bodyBottom + bodyH / 2, z, W - 0.06, bodyH, depth, bodyRadius, { seg: 2, res: 0.82 });
      ro(ROOF, 0, H - 0.095, z, W - 0.08, 0.09, depth - 0.035, 0.028, { seg: 1, res: 0.75 });
    }
    articulate(FRAME, W, gap);
    // Windows on both sides, with the original left/front opening reserved for the door.
    const ranges = [[-D / 2, -gap / 2], [gap / 2, D / 2]];
    for (const [a, b] of ranges) for (const side of [-1, 1]) {
      for (const z of windowCenters(a, b, 3)) {
        if (side === -1 && Math.abs(z + D * 0.274) < 0.60) continue;
        windowPane(FRAME, GLASS, W, side, 1.39, z, 0.41, Math.min(0.47, (b - a) / 5));
      }
    }
    sideDoor(BODY, FRAME, GLASS, METAL, W, D, -1);
    const doorZ = -D * (D > 4 ? 0.274 : 0.268);
    for (const y of [0.32, 0.44]) ro(METAL, -W / 2 + 0.005, y, doorZ, 0.006, 0.028, 0.46, 0.004, { res: 0.5 });
    // A narrow horizontal rail ties the two carriages together visually.
    for (const side of [-1, 1]) ro(FRAME, side * (W / 2 - 0.012), 0.54, 0, 0.024, 0.07, D - 0.52, 0.012, { res: 0.2 });
  } else {
    ro(BODY, 0, bodyBottom + bodyH / 2, 0, W - 0.06, bodyH, D - 0.08, bodyRadius, { seg: 2, res: 0.82 });
    ro(ROOF, 0, H - 0.095, 0, W - 0.08, 0.09, D - 0.11, 0.028, { seg: 1, res: 0.75 });
    for (const side of [-1, 1]) {
      for (const z of windowCenters(-D / 2, D / 2, 4)) {
        if (side === -1 && Math.abs(z + D * 0.268) < 0.60) continue;
        windowPane(FRAME, GLASS, W, side, 1.39, z, 0.41, 0.43);
      }
    }
    sideDoor(BODY, FRAME, GLASS, METAL, W, D, -1);
    const doorZ = -D * 0.268;
    for (const y of [0.32, 0.44]) ro(METAL, -W / 2 + 0.005, y, doorZ, 0.006, 0.028, 0.46, 0.004, { res: 0.5 });
    if (variant === 1) {
      for (const side of [-1, 1]) {
        ro(FRAME, side * (W / 2 - 0.020), 0.66, -D / 2 + 0.48, 0.034, 0.34, 0.55, 0.014, { res: 0.25 });
        ro(METAL, side * (W / 2 - 0.004), 0.66, -D / 2 + 0.48, 0.006, 0.08, 0.16, 0.01, { res: 0.2 });
      }
    }
    if (variant === 2) {
      for (const side of [-1, 1]) ro(METAL, side * (W / 2 - 0.008), 0.84, 0, 0.016, 0.045, D - 0.44, 0.008, { res: 0.2 });
    }
  }

  // Underbody and axle hints remain inside the side skins.
  ro(FRAME, 0, 0.29, 0, W - 0.18, 0.10, D - 0.34, 0.024, { res: 0.25 });
  const wheelZ = articulated ? [-D * 0.3522, 0, D * 0.3522] : [-D * 0.3255, D * 0.3255];
  for (const z of wheelZ) for (const side of [-1, 1]) {
    const wheelY = 0.273, wheelX = side * (W / 2 - 0.10);
    addWheel(TIRE, METAL, FRAME, wheelX, wheelY, z, W);
    // A segmented, raised arch lip follows the top half of each source-sized tyre.
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI * i / 4, r = 0.282, x = side * (W / 2 - 0.022), y = wheelY + r * Math.sin(a), zz = z + r * Math.cos(a);
      const lip = box(FRAME, x, y, zz, 0.020, 0.026, 0.09, { uv: 0.2, res: 0 });
      transform(lip, { rotX: -90 - (a * 180 / Math.PI), about: [x, y, zz] });
    }
  }
  frontAndRear(BODY, FRAME, GLASS, METAL, HEAD, TAIL, W, D);
  roofEquipment(ROOF, METAL, FRAME, W, D, H, variant, articulated);

  // Short Korean route signage is natural on a bus and uses one texture on both faces.
  const route = articulated ? (variant === 1 ? '순환 96' : variant === 2 ? '마을 96' : '시내 96') :
    (variant === 1 ? '마을 3' : variant === 2 ? '마을 2' : '마을 1');
  decal(LABEL, 0, 1.785, -D / 2 - 0.005, 0.44, 0.105, '-z');
  decal(LABEL, -W / 2 + 0.001, 1.76, -D * (articulated ? 0.274 : 0.268), 0.28, 0.105, '-x');
  // The texture is produced with the caller-independent route above; keep the name
  // in the material factory below so the two decals share the same atlas entry.
  return route;
}

export default async function make(row) {
  const variant = variantOf(row);
  const body = ORIGINAL.body[variant], roof = ORIGINAL.roof, glass = ORIGINAL.window;
  const BODY = 0, ROOF = 1, FRAME = 2, GLASS = 3, TIRE = 4, METAL = 5, HEAD = 6, TAIL = 7, LABEL = 8;
  const route = buildCommon(row, variant, { BODY, ROOF, FRAME, GLASS, TIRE, METAL, HEAD, TAIL, LABEL });
  normalizeToCatalog(row);
  return {
    materials: [
      { name: 'Original body paint', texture: 0 },
      { name: 'Original ivory roof', texture: 1 },
      { name: 'Deep blue frame', color: [...ORIGINAL.frame, 1] },
      { name: 'Opaque blue windows', texture: 2 },
      { name: 'Rubber tyres', color: [0.055, 0.063, 0.066, 1] },
      { name: 'Frame highlights and hubs', texture: 3 },
      { name: 'Warm headlights', color: [...ORIGINAL.headlamp, 1] },
      { name: 'Red tail lamps', color: [...ORIGINAL.taillamp, 1] },
      { name: 'Route labels', texture: 4 },
    ],
    textures: [
      await paintTexture(rgb(body), { seed: 162 + variant * 13, size: 128, chips: 0.992, under: rgb(body).map((v) => v * 0.90) }),
      await paintTexture(rgb(roof), { seed: 180 + variant * 7, size: 128, chips: 0.997, under: rgb(roof).map((v) => v * 0.93) }),
      await glassTexture({ tint: rgb(glass), seed: 205 + variant * 11, size: 128 }),
      await metalTexture(rgb(ORIGINAL.frameHighlight), { seed: 231 + variant * 5, size: 64 }),
      await labelTexture([{ text: route, size: 38 }, { text: variant === 1 ? '안전 운행' : '천천히', size: 27, color: '#6a5c4c' }], { out: [192, 72], width: 320, height: 120, border: '#d7b48e' }),
    ],
  };
}
