// Sorting conveyor family: original footprints, stepped/parallel layouts, colour
// assignments and component thicknesses, with small classroom-machine details.
import { allParts, roundedBox, cylinder, box, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing } from '../../style.mjs';
import { originalParts } from './_bundle-prp300-original.mjs';

const simple = { seg: 1, res: 10, uv: 0.16 };
const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

async function detailAtlas() {
  const ivory = hex(PALETTE.ivory), ink = hex(PALETTE.navy), line = hex(PALETTE.warmGrey);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/><g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="${ink}">`;
  svg += `<rect x="5" y="5" width="502" height="54" rx="10" fill="none" stroke="${line}" stroke-width="2"/><text x="256" y="42" font-size="32" font-weight="bold">분류 알고리즘 · 탐구 교실</text>`;
  svg += `<text x="256" y="99" font-size="24">크기를 비교하고 차례대로 놓아요</text><path d="M38 116H474" stroke="${line}" stroke-width="2"/>`;
  const symbols = ['●', '▲', '■', '◆', '★'];
  for (let i = 0; i < 5; i++) {
    const x = i * 80;
    svg += `<rect x="${x + 4}" y="132" width="72" height="56" rx="9" fill="none" stroke="${line}" stroke-width="2"/><text x="${x + 40}" y="173" font-size="39" font-weight="bold">${i + 1}</text>`;
    svg += `<text x="${x + 40}" y="234" font-size="28">${symbols[i]}</text>`;
  }
  for (const [i, text] of ['작은 것', '중간', '큰 것'].entries()) {
    svg += `<rect x="${i * 170 + 4}" y="260" width="162" height="52" rx="6" fill="none" stroke="${line}" stroke-width="2"/><text x="${i * 170 + 85}" y="296" font-size="29">${text}</text>`;
  }
  svg += `<text x="128" y="351" font-size="26">시작 ▷</text><text x="384" y="351" font-size="26">비교 → 정렬</text>`;
  svg += `<text x="128" y="400" font-size="23">ROLLER · 점검</text><text x="384" y="400" font-size="22">손 조심 · 천천히</text>`;
  svg += `<path d="M25 440H200L176 420M200 440L176 460M285 440H460L436 420M460 440L436 460" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Reused hex fastener and slotted screw sprites. All pixels are opaque.
  svg += `<path d="M10 480L18 466H34L42 480L34 494H18Z" fill="${line}"/><path d="M19 480H33" stroke="${ink}" stroke-width="3"/><circle cx="79" cy="480" r="14" fill="${line}"/><path d="M71 480H87M79 472V488" stroke="${ink}" stroke-width="2"/></g></svg>`;
  return drawing(svg, 512, 512);
}

// Crop a rectangle of the one shared, opaque detail atlas onto a native decal.
function sticker(material, rect, x, y, z, w, h, face = '+z') {
  const p = decal(material, x, y, z, w, h, face);
  const [u, v, rw, rh] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * rw) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * rh) / 512;
  }
  return p;
}

function trayShell(material, p) {
  const [cx, , cz] = p.center, [w, , d] = p.size, wall = 0.008;
  const outline = (inset, y) => {
    const hx = w / 2 - inset, hz = d / 2 - inset, r = Math.max(0.003, 0.011 - inset);
    const points = [];
    for (let corner = 0; corner < 4; corner++) {
      const a = corner * Math.PI / 2;
      const ox = Math.cos(a + Math.PI / 4) > 0 ? hx - r : -hx + r;
      const oz = Math.sin(a + Math.PI / 4) > 0 ? hz - r : -hz + r;
      for (let j = 0; j < 3; j++) {
        const angle = a + j * Math.PI / 4;
        points.push({ p: [cx + ox + Math.cos(angle) * r, y, cz + oz + Math.sin(angle) * r], n: [Math.cos(angle), 0, Math.sin(angle)] });
      }
    }
    return points;
  };
  const loops = [outline(0.002, p.min[1]), outline(0, p.min[1] + 0.003), outline(0, p.max[1] - 0.003), outline(0.003, p.max[1]), outline(wall, p.max[1]), outline(wall, p.min[1] + 0.009)];
  const positions = [], normals = [], uvs = [], indices = [];
  const vertex = (v, n) => {
    const index = positions.length / 3;
    positions.push(...v); normals.push(...n); uvs.push(v[0] * 6, v[2] * 6);
    return index;
  };
  const triangle = (a, b, c, n) => {
    const A = positions.slice(a * 3, a * 3 + 3), B = positions.slice(b * 3, b * 3 + 3), C = positions.slice(c * 3, c * 3 + 3);
    const u = B.map((v, k) => v - A[k]), v = C.map((v, k) => v - A[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    indices.push(...(cross.reduce((s, v, k) => s + v * n[k], 0) >= 0 ? [a, b, c] : [a, c, b]));
  };
  for (let strip = 0; strip < 5; strip++) {
    const normal = (n) => strip === 3 ? [0, 1, 0] : strip === 4 ? [-n[0], 0, -n[2]] : strip === 0 ? [n[0] * 0.7071, -0.7071, n[2] * 0.7071] : strip === 2 ? [n[0] * 0.7071, 0.7071, n[2] * 0.7071] : n;
    const a = loops[strip].map((v) => vertex(v.p, normal(v.n)));
    const b = loops[strip + 1].map((v) => vertex(v.p, normal(v.n)));
    for (let i = 0; i < a.length; i++) {
      const next = (i + 1) % a.length, n = normal(loops[strip][i].n);
      triangle(a[i], a[next], b[next], n); triangle(a[i], b[next], b[i], n);
    }
  }
  for (const [loop, ny] of [[loops[0], -1], [loops[5], 1]]) {
    const n = [0, ny, 0], center = vertex([cx, loop[0].p[1], cz], n), ring = loop.map((v) => vertex(v.p, n));
    ring.forEach((index, i) => triangle(center, index, ring[(i + 1) % ring.length], n));
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [...p.min], max: [...p.max] } });
}

function fastener(material, groove, x, y, z, face, diameter) {
  const frames = {
    '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  };
  const [right, up, normal] = frames[face], center = [x, y, z];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + Math.PI / 6;
    positions.push(...center.map((v, k) => v + diameter / 2 * (right[k] * Math.cos(a) + up[k] * Math.sin(a))));
    normals.push(...normal); uvs.push(0, 0);
  }
  for (let i = 1; i < 5; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions, normals, uvs, indices, decal: true, box: { min: center.map((v) => v - diameter / 2), max: center.map((v) => v + diameter / 2) } });
  const slot = center.map((v, k) => v + normal[k] * 0.00015);
  decal(groove, ...slot, diameter * 0.52, diameter * 0.10, face);
}

export default async function make(row) {
  const source = originalParts(row.short), variant = Number(row.short.slice(-3));
  const materials = [], materialCache = new Map();
  const material = (name, color, texture = 0) => {
    const key = `${color.join(',')}/${texture}`;
    if (!materialCache.has(key)) {
      materialCache.set(key, materials.length);
      materials.push({ name, color: [...color.slice(0, 3), 1], ...(texture === null ? {} : { texture }) });
    }
    return materialCache.get(key);
  };
  const matching = (p, name, texture = 0) => {
    // Original steel uses metallic .48: preserve its diffuse grey in the matte
    // kit exporter rather than allowing it to become nearly white.
    const factor = p.metallic > 0.3 ? 1 - p.metallic : 1;
    return material(name, p.color.slice(0, 3).map((v) => v * factor), texture);
  };
  const paint = source.filter((p) => p.material === 0);
  const metal = source.filter((p) => p.material === 1);
  const learning = source.filter((p) => p.material === 2);
  const feet = paint.slice(0, 4), frame = paint[4], top = paint[5];
  const belts = paint.slice(6, variant === 2 ? 9 : variant === 3 ? 8 : 7);
  const trays = variant === 2 ? paint.slice(9) : [];
  const blocks = learning.filter((p) => p.count === 36);
  const rollerParts = metal.filter((p) => p.count === 144);
  const steelSource = rollerParts[0];
  const steel = matching(steelSource, 'Original steel · matte compensation');
  const groove = material('Engraved steel screw slot', steelSource.color.slice(0, 3).map((v) => v * (1 - steelSource.metallic) * 0.46), null);
  const dark = matching(belts[0], 'Original navy drive housings');
  const frameMat = matching(frame, 'Original variant apron enamel');
  const atlas = material('Shared classroom labels, arrows and fixings', [1, 1, 1, 1], 2);
  const footMat = matching(feet[0], 'Original charcoal rubber feet');
  const round = (p, name, radius = 0.005, opts = simple) => roundedBox(matching(p, name), ...p.center, ...p.size, radius, opts);
  const bolt = (x, y, z, face = '+z', diameter = 0.011) => fastener(steel, groove, x, y, z, face, diameter);

  feet.forEach((p) => {
    round(p, 'Original rubber foot', 0.008);
    // Shallow moulding groove around the foot, matching its own rubber colour.
    for (const sign of [-1, 1]) {
      decal(dark, p.center[0], p.min[1] + 0.014, p.center[2] + sign * (p.size[2] / 2 + 0.0002), p.size[0] - 0.008, 0.002, sign > 0 ? '+z' : '-z');
    }
  });
  metal.filter((p) => p.count === 36).forEach((p, i) => {
    round(p, i < 4 ? 'Original square steel leg' : 'Original stepped-belt pedestal', 0.0035);
    bolt(p.center[0], p.max[1] - 0.016, p.max[2] + 0.0004);
  });
  round(frame, 'Original coloured apron', 0.011);
  round(top, 'Original warm ivory laminate', 0.005);
  // A small laminate seam and four flush tabletop corner screws.
  for (const sign of [-1, 1]) {
    box(frameMat, 0, top.min[1] - 0.001, sign * (top.size[2] / 2 - 0.002), top.size[0] - 0.028, 0.002, 0.002);
    for (const sx of [-1, 1]) bolt(sx * (top.size[0] / 2 - 0.034), top.max[1] + 0.0005, sign * (top.size[2] / 2 - 0.029), 'up');
  }
  sticker(atlas, [0, 0, 512, 64], 0, frame.center[1] + 0.002, frame.max[2] + 0.0005, 0.46, 0.048);
  sticker(atlas, [0, 64, 512, 64], 0, frame.center[1] + 0.002, frame.min[2] - 0.0005, 0.52, 0.05, '-z');
  for (const sign of [-1, 1]) for (const sx of [-1, 1]) bolt(sx * 0.615, frame.center[1], sign * (frame.max[2] + 0.0005), sign > 0 ? '+z' : '-z');

  belts.forEach((p) => {
    round(p, 'Original navy belt housing', 0.008);
    const beltRubber = matching(p, 'Fine ribbed conveyor rubber', 1);
    decal(beltRubber, p.center[0], p.max[1] + 0.0004, p.center[2], p.size[0] - 0.016, p.size[2] - 0.014, 'up');
    // Small hidden saddles connect the original hovering flat beds to the top.
    if (variant !== 2) for (const sx of [-1, 1]) {
      const y0 = top.max[1] - 0.001, y1 = p.min[1] + 0.004;
      box(dark, p.center[0] + sx * p.size[0] * 0.32, (y0 + y1) / 2, p.center[2], 0.065, y1 - y0, p.size[2] * 0.52);
    }
    for (const sign of [-1, 1]) {
      const z = p.center[2] + sign * (p.size[2] / 2 + 0.0006), face = sign > 0 ? '+z' : '-z';
      sticker(atlas, [0, 364, 256, 46], p.center[0], p.center[1] + 0.012, z, Math.min(0.13, p.size[0] * 0.35), 0.022, face);
      for (const sx of [-1, 1]) bolt(p.center[0] + sx * (p.size[0] / 2 - 0.019), p.center[1] + 0.015, z, face, 0.01);
    }
    // Direction graphics on the original belt surface, visible between blocks.
    const gapX = p.center[0] + 0.10;
    sticker(atlas, [4, 414, 223, 52], gapX, p.max[1] + 0.0009, p.center[2], 0.065, 0.018, 'up');
  });
  rollerParts.forEach((p) => {
    const roller = cylinder(steel, ...p.center, p.size[0] / 2, p.size[2], { axis: 'z', seg: 12, res: 10 });
    // The kit's z-axis permutation reverses handedness; correct locally.
    for (let i = 0; i < roller.indices.length; i += 3) [roller.indices[i + 1], roller.indices[i + 2]] = [roller.indices[i + 2], roller.indices[i + 1]];
    // The original full-width rollers remain intact; axle ends get tiny slots.
    for (const sign of [-1, 1]) {
      const z = p.center[2] + sign * (p.size[2] / 2 + 0.0006);
      bolt(p.center[0], p.center[1], z, sign > 0 ? '+z' : '-z', 0.012);
    }
  });

  const heights = [...new Set(blocks.map((p) => p.size[1].toFixed(4)))].sort((a, b) => Number(a) - Number(b));
  blocks.forEach((p, i) => {
    round(p, 'Original coloured sorting block', 0.007);
    const rank = variant === 2 ? i : heights.indexOf(p.size[1].toFixed(4));
    const labelY = p.center[1] - Math.min(0.009, p.size[1] * 0.1);
    for (const sign of [-1, 1]) sticker(atlas, [rank * 80, 128, 80, 64], p.center[0], labelY, p.center[2] + sign * (p.size[2] / 2 + 0.0006), 0.037, 0.029, sign > 0 ? '+z' : '-z');
    sticker(atlas, [rank * 80, 196, 80, 48], p.center[0], p.max[1] + 0.0005, p.center[2], 0.032, 0.022, 'up');
    // Quiet injection-mould seam in the block's own colour, no colour swapping.
    const seam = material('Mould seam · original block hue', p.color.slice(0, 3).map((v) => v * 0.92), null);
    decal(seam, p.center[0], p.min[1] + 0.009, p.max[2] + 0.0003, p.size[0] - 0.012, 0.0014, '+z');
    const bed = belts.reduce((best, b) => Math.abs(b.center[0] - p.center[0]) + Math.abs(b.center[2] - p.center[2]) < Math.abs(best.center[0] - p.center[0]) + Math.abs(best.center[2] - p.center[2]) ? b : best, belts[0]);
    const y0 = bed.max[1] - 0.002, y1 = p.min[1] + 0.002;
    if (y1 > y0) box(footMat, p.center[0], (y0 + y1) / 2, p.center[2], p.size[0] * 0.76, y1 - y0, p.size[2] * 0.76);
  });

  trays.forEach((p, i) => {
    const mat = matching(p, 'Original green sorting tray');
    const base = 0.009;
    trayShell(mat, p);
    sticker(atlas, [i * 170, 256, 170, 64], p.center[0], p.center[1], p.max[2] + 0.0005, 0.113, 0.039);
    // Recessed finger-grip on the front and a numbered card on the inner floor.
    box(dark, p.center[0], p.max[1] - 0.012, p.max[2] + 0.0003, 0.034, 0.004, 0.0008);
    sticker(atlas, [i * 80, 128, 80, 64], p.center[0], p.min[1] + base + 0.0005, p.center[2], 0.045, 0.036, 'up');
  });

  // Preserve the original arrows including cone shape, diameter and direction.
  for (const p of learning.filter((p) => p.count !== 36)) {
    allParts().push({ material: matching(p, 'Original directional arrow'), positions: [...p.positions], normals: [...p.normals], uvs: p.positions.flatMap((_, i) => i % 3 === 0 ? [0, 0] : []), indices: [...p.indices], box: { min: [...p.min], max: [...p.max] } });
  }
  const shaft = learning.find((p) => p.count === 84);
  if (shaft) for (const sign of [-1, 1]) {
    const x = shaft.center[0] + sign * shaft.size[0] * 0.42;
    const y0 = top.max[1] - 0.001, y1 = shaft.center[1];
    box(steel, x, (y0 + y1) / 2, shaft.center[2], 0.014, y1 - y0, 0.014);
    roundedBox(steel, x, top.max[1] + 0.003, shaft.center[2], 0.037, 0.006, 0.033, 0.002, simple);
    bolt(x, top.max[1] + 0.0065, shaft.center[2], 'up');
  }

  // Low control pad on the available ivory tabletop margin.
  const controlX = variant === 2 ? -0.555 : 0.50;
  const controlZ = variant === 2 ? 0.291 : 0.367;
  roundedBox(dark, controlX, top.max[1] + 0.009, controlZ, 0.086, 0.018, 0.053, 0.005, simple);
  sticker(atlas, [0, 320, 256, 40], controlX - 0.009, top.max[1] + 0.0185, controlZ, 0.056, 0.022, 'up');
  cylinder(frameMat, controlX + 0.029, top.max[1] + 0.020, controlZ, 0.008, 0.007, { seg: 12, res: 10 });

  // Include sticker/engraving offsets in the true geometry envelope as well:
  // both the printed build check and the exported POSITION bounds are exact.
  const built = allParts();
  const bounds = (p) => ({
    min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
  });
  built.forEach((p) => { p.box = bounds(p); });
  const min = [0, 1, 2].map((k) => Math.min(...built.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...built.map((p) => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of built) {
    const boundary = [0, 1, 2].some((k) => Math.abs(p.box.min[k] - min[k]) < 1e-9 || Math.abs(p.box.max[k] - max[k]) < 1e-9);
    if (p.decal && boundary) p.decal = false;
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]), max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
  return {
    materials,
    textures: [
      await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 300 }),
      await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fcfcfc"/><path d="M0 8H128M0 24H128M0 40H128M0 56H128M0 72H128M0 88H128M0 104H128M0 120H128" stroke="#e8e8e8" stroke-width="2"/></svg>', 128, 128),
      await detailAtlas(),
    ],
    bake: { strength: 0.12 },
  };
}
