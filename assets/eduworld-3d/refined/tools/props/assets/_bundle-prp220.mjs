// Sports figures keep the exact source pose, part bounds, and each model's own
// vertex palette. Fitted uniform and equipment details add a finished team look.
import { allParts, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, sourcePart, surfaceZ, rgbKey } from './_bundle-prp221-source.mjs';

const ORIGINALS = new Map([
  ['c132-baseball-player-001-v1', { sport: '야구', number: '08', style: 'baseball' }],
  ['c132-baseball-player-002-v1', { sport: '야구', number: '12', style: 'baseball' }],
  ['c132-athletics-runner-001-v1', { sport: '육상', number: '23', style: 'track' }],
  ['c132-athletics-runner-002-v1', { sport: '육상', number: '06', style: 'track' }],
  ['c132-football-player-001-v1', { sport: '축구', number: '10', style: 'football' }],
  ['c132-football-player-002-v1', { sport: '축구', number: '09', style: 'football' }],
]);

const ATLAS = [
  [0, 0, 170, 128], [170, 0, 170, 128], [340, 0, 170, 128],
  [0, 128, 170, 128], [170, 128, 170, 128], [340, 128, 170, 128],
  [0, 256, 170, 128], [170, 256, 170, 128], [340, 256, 170, 128],
];
const SPEC = [
  ['야구', '08', 'PLAYER'], ['야구', '12', 'TEAM'],
  ['육상', '23', 'RUN'], ['육상', '06', 'PACE'],
  ['축구', '10', 'PLAYER'], ['축구', '09', 'TEAM'],
  ['구단', 'SPORTS', '함께 뛰어요'], ['축구', 'BALL', 'PLAY'], ['육상', 'TEAM', '힘차게']
];
const linearHex = color => `#${color.map(value => {
  const c = Math.max(0, Math.min(1, value));
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(s * 255).toString(16).padStart(2, '0');
}).join('')}`;
const PRINT_IVORY = linearHex([218 / 255, 204 / 255, 175 / 255]);
const PRINT_INK = linearHex([25 / 255, 38 / 255, 50 / 255]);
let atlasPromise;
const backAtlases = new Map();

function labelAtlas() {
  atlasPromise ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
    <rect width="512" height="384" fill="${PRINT_IVORY}"/>
    ${SPEC.map(([ko, number, sub], i) => {
      const x = (i % 3) * 170, y = Math.floor(i / 3) * 128;
      return `<g transform="translate(${x} ${y})"><rect x="5" y="5" width="160" height="118" rx="16" fill="${PRINT_IVORY}" stroke="${PRINT_INK}" stroke-width="4"/><path d="M17 19h136M17 105h136" stroke="${PRINT_INK}" stroke-width="2"/><text x="85" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${ko.length > 3 ? 22 : 26}" font-weight="bold" fill="${PRINT_INK}">${ko}</text><text x="85" y="84" text-anchor="middle" font-family="sans-serif" font-size="${number.length > 4 ? 21 : 30}" font-weight="bold" fill="${PRINT_INK}">${number}</text><text x="85" y="101" text-anchor="middle" font-family="sans-serif" font-size="11" letter-spacing="2" fill="${PRINT_INK}">${sub}</text></g>`;
    }).join('')}
  </svg>`, 512, 384);
  return atlasPromise;
}

function backNumberAtlas(jersey) {
  const key = rgbKey(jersey);
  if (!backAtlases.has(key)) {
    const bg = linearHex(jersey);
    backAtlases.set(key, drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
      <rect width="512" height="384" fill="${bg}"/>
      ${SPEC.slice(0, 6).map(([ko, number], i) => {
        const x = (i % 3) * 170, y = Math.floor(i / 3) * 128;
        return `<g transform="translate(${x} ${y})"><path d="M17 19h136M17 109h136" stroke="${PRINT_IVORY}" stroke-width="2.5"/><text x="85" y="82" text-anchor="middle" font-family="sans-serif" font-size="62" font-weight="bold" fill="${PRINT_IVORY}" stroke="${PRINT_INK}" stroke-width="1.5" paint-order="stroke">${number}</text><text x="85" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${PRINT_IVORY}">${ko}</text></g>`;
      }).join('')}
    </svg>`, 512, 384));
  }
  return backAtlases.get(key);
}

const boxOf = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
});

function fitSource(row, components) {
  const arrays = [...new Set(components.map(c => c.positions))], original = components.map(c => ({ center: [...c.center], size: [...c.size] }));
  const points = arrays.flat(), min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  const center = min.map((v, k) => (v + max[k]) / 2), scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const positions of arrays) for (const p of positions) {
    p[0] = (p[0] - center[0]) * scale[0];
    p[1] = (p[1] - min[1]) * scale[1];
    p[2] = (p[2] - center[2]) * scale[2];
  }
  for (const normals of [...new Set(components.map(c => c.normals))]) for (const n of normals) {
    const q = [n[0] / scale[0], n[1] / scale[1], n[2] / scale[2]], length = Math.hypot(...q) || 1;
    for (let k = 0; k < 3; k++) n[k] = q[k] / length;
  }
  for (let i = 0; i < components.length; i++) {
    const c = components[i], ids = [...new Set(c.sourceIndices)];
    c.min = [0, 1, 2].map(k => Math.min(...ids.map(id => c.positions[id][k])));
    c.max = [0, 1, 2].map(k => Math.max(...ids.map(id => c.positions[id][k])));
    c.center = c.min.map((v, k) => (v + c.max[k]) / 2); c.size = c.min.map((v, k) => c.max[k] - v);
    for (let k = 0; k < 3; k++) {
      const before = original[i], expectedCenter = k === 1 ? (before.center[k] - min[k]) * scale[k] : (before.center[k] - center[k]) * scale[k];
      if (Math.abs(c.center[k] - expectedCenter) > 1e-5 || Math.abs(c.size[k] - before.size[k] * scale[k]) > 1e-5)
        throw new Error(`${row.short}: source part ${c.id} changed beyond catalog-fit tolerance`);
    }
  }
  return { min, max, scale };
}

function partSurface(material, component, x, y, w, h, { back = false, tile = null, cols = 3, rows = 3, offset = 0.00045 } = {}) {
  const part = decal(material, x, y, 0, w, h, back ? '-z' : '+z');
  part.positions = []; part.normals = []; part.uvs = []; part.indices = [];
  const [u0, v0, uw, vh] = tile === null ? [0, 0, 512, 384] : ATLAS[tile];
  const facing = back ? -1 : 1;
  for (let iy = 0; iy <= rows; iy++) for (let ix = 0; ix <= cols; ix++) {
    const u = ix / cols, v = iy / rows, px = x + (u - 0.5) * w, py = y + (v - 0.5) * h;
    part.positions.push(px, py, surfaceZ(component, px, py, back) + facing * offset);
    part.normals.push(0, 0, facing);
    part.uvs.push((u0 + u * uw) / 512, (v0 + (1 - v) * vh) / 384);
  }
  for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
    const a = iy * (cols + 1) + ix, b = a + 1, c = a + cols + 1, d = c + 1;
    part.indices.push(...(back ? [a, d, b, a, c, d] : [a, b, d, a, d, c]));
  }
  part.box = boxOf(part.positions);
  return part;
}

// A narrow sewn line follows a surface rather than floating in front of it.
function surfaceLine(material, component, points, width, { back = false, offset = 0.0008 } = {}) {
  const sign = back ? -1 : 1;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1], [x2, y2] = points[i], dx = x2 - x1, dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1, ox = -dy * width / length / 2, oy = dx * width / length / 2;
    const corners = [[x1 - ox, y1 - oy], [x2 - ox, y2 - oy], [x2 + ox, y2 + oy], [x1 + ox, y1 + oy]];
    const positions = corners.flatMap(([x, y]) => [x, y, surfaceZ(component, x, y, back) + sign * offset]);
    const n = [0, 0, sign];
    allParts().push({ material, positions, normals: [...n, ...n, ...n, ...n], uvs: [0, 0, 1, 0, 1, 1, 0, 1],
      indices: back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], decal: true, box: boxOf(positions) });
  }
}

function surfaceY(component, x, z) {
  let best = -Infinity;
  for (let i = 0; i < component.sourceIndices.length; i += 3) {
    const [a, b, c] = component.sourceIndices.slice(i, i + 3).map(j => component.positions[j]);
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    best = Math.max(best, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return Number.isFinite(best) ? best : component.max[1];
}

function shoeLine(material, shoe, a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
  const ox = -dz * width / len / 2, oz = dx * width / len / 2;
  const corners = [[a[0] - ox, a[1] - oz], [b[0] - ox, b[1] - oz], [b[0] + ox, b[1] + oz], [a[0] + ox, a[1] + oz]];
  const positions = corners.flatMap(([x, z]) => [x, surfaceY(shoe, x, z) + 0.0007, z]);
  const part = { material, positions, normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], uvs: [0, 0, 1, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3], decal: true, box: boxOf(positions) };
  allParts().push(part);
}

function uniqueMaterial(materials, map, color, texture) {
  const key = `${rgbKey(color)}/${texture === undefined ? '-' : texture}`;
  if (map.has(key)) return map.get(key);
  const index = materials.length;
  materials.push({ name: texture === undefined ? `Original colour ${rgbKey(color)}` : 'Ivory sports print atlas', color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
  map.set(key, index);
  return index;
}

function fitCaps(row, components, atlasMaterial, trimMaterial, style) {
  if (style !== 'baseball') return;
  const cap = components.filter(c => c.size[0] > 0.26 && c.center[1] > row.h * 0.90 && c.center[1] < row.h * 0.99 && c.center[2] < 0.02)
    .sort((a, b) => b.size[0] - a.size[0])[0];
  if (!cap) return;
  const w = Math.min(0.085, cap.size[0] * 0.43), h = Math.min(0.052, cap.size[1] * 0.45);
  partSurface(atlasMaterial, cap, cap.center[0], cap.center[1] - cap.size[1] * 0.04, w, h, { tile: 6, cols: 2, rows: 2, offset: 0.00055 });
  surfaceLine(trimMaterial, cap, [[cap.center[0] - cap.size[0] * 0.26, cap.center[1] - cap.size[1] * 0.32],
    [cap.center[0], cap.center[1] - cap.size[1] * 0.35], [cap.center[0] + cap.size[0] * 0.26, cap.center[1] - cap.size[1] * 0.32]], 0.0022);
}

function baseballDetails(components, equipment, dark) {
  const brown = components.filter(c => rgbKey(c.color) === rgbKey(equipment));
  for (const item of brown) {
    if (item.size[1] > 0.25 && item.size[0] < 0.06 && item.size[2] < 0.06) {
      // Tonal grip rings on the source bat/shaft, kept wholly on its existing face.
      for (const f of [0.18, 0.24, 0.30, 0.36]) {
        const y = item.min[1] + item.size[1] * f, x = item.center[0];
        surfaceLine(dark, item, [[x - item.size[0] * 0.42, y], [x + item.size[0] * 0.42, y]], Math.max(0.0018, item.size[0] * 0.09));
      }
    } else if (item.size[0] > 0.12 && item.size[1] > 0.14) {
      // A glove's two stitched panel curves and thumb-web reinforcement.
      const [x, y] = item.center, [w, h] = item.size;
      surfaceLine(dark, item, [[x - w * 0.33, y + h * 0.28], [x - w * 0.20, y + h * 0.05], [x, y - h * 0.08], [x + w * 0.30, y - h * 0.20]], 0.0024);
      surfaceLine(dark, item, [[x - w * 0.26, y - h * 0.28], [x - w * 0.02, y - h * 0.04], [x + w * 0.27, y + h * 0.25]], 0.0021);
    }
  }
}

function trackDetails(components, jersey, ivory) {
  // Fine side seams on the original running shorts and reflective hem piping.
  for (const leg of components.filter(c => rgbKey(c.color) === rgbKey(jersey) && c.center[1] > 0.48 && c.center[1] < 0.94 && c.size[1] > 0.10 && c.size[1] < 0.22)) {
    const x = leg.center[0], y = leg.center[1];
    surfaceLine(ivory, leg, [[x - leg.size[0] * 0.30, y - leg.size[1] * 0.32], [x, y - leg.size[1] * 0.36], [x + leg.size[0] * 0.30, y - leg.size[1] * 0.32]], 0.0035);
    surfaceLine(ivory, leg, [[x + Math.sign(x || 1) * leg.size[0] * 0.34, y - leg.size[1] * 0.25], [x + Math.sign(x || 1) * leg.size[0] * 0.34, y + leg.size[1] * 0.23]], 0.0028);
  }
  // Running baton grip bands follow the original tan shaft where present.
  for (const shaft of components.filter(c => c.size[1] > 0.28 && c.size[0] < 0.06 && c.center[1] > 0.75 && c.center[1] < 1.4)) {
    for (const f of [0.27, 0.32, 0.37]) {
      const y = shaft.min[1] + shaft.size[1] * f, x = shaft.center[0];
      surfaceLine(ivory, shaft, [[x - shaft.size[0] * 0.42, y], [x + shaft.size[0] * 0.42, y]], 0.0017);
    }
  }
}

function ballMark(components, atlasMaterial, navy) {
  const ball = components.filter(c => rgbKey(c.color) === '218/204/175' && c.size[0] > 0.23 && c.size[1] > 0.23 && c.size[2] > 0.23 && c.center[1] < 1.15)
    .sort((a, b) => b.size[0] - a.size[0])[0];
  if (!ball) return;
  partSurface(atlasMaterial, ball, ball.center[0], ball.center[1], ball.size[0] * 0.50, ball.size[1] * 0.34,
    { tile: 7, cols: 3, rows: 3, offset: 0.0006 });
  surfaceLine(navy, ball, [[ball.center[0] - ball.size[0] * 0.16, ball.center[1] - ball.size[1] * 0.28],
    [ball.center[0], ball.center[1] - ball.size[1] * 0.31], [ball.center[0] + ball.size[0] * 0.16, ball.center[1] - ball.size[1] * 0.28]], 0.0018);
}

export default async function make(row) {
  const kind = ORIGINALS.get(row.short);
  if (!kind) throw new Error(`No sports figure definition for ${row.short}`);
  const { components } = readOriginal(row.short);
  const fit = fitSource(row, components);
  const materials = [], materialMap = new Map(), baseParts = [];
  const baseMaterial = color => uniqueMaterial(materials, materialMap, color);
  for (const c of components) {
    const source = sourcePart(c, baseMaterial(c.color));
    source.sourceComponent = c.id;
    baseParts.push(source);
    allParts().push(source);
  }
  const findColor = rgb => components.find(c => rgbKey(c.color) === rgb)?.color;
  const shirtPart = components.filter(c => c.size[0] > 0.34 && c.size[1] > 0.35 && c.center[1] > 0.75 && c.center[1] < 1.35)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!shirtPart) throw new Error(`${row.short}: could not locate source jersey body`);
  const jersey = shirtPart.color, ivory = findColor('218/204/175'), navy = findColor('25/38/50');
  if (!ivory || !navy) throw new Error(`${row.short}: source ivory or navy detail colour missing`);
  const inkMaterial = baseMaterial(navy), ivoryMaterial = baseMaterial(ivory);
  const atlasMaterial = uniqueMaterial(materials, materialMap, [1, 1, 1], 0);

  // Existing ivory chest patch remains on the same original jersey face; only its
  // print is added. The two original vertical trims are left in their own colour.
  const chestPatch = components.filter(c => rgbKey(c.color) === '218/204/175' && c.size[0] > 0.075 && c.size[0] < 0.15 && c.size[1] > 0.06 && c.size[1] < 0.15 && c.center[1] > 0.95 && c.center[1] < 1.35 && c.center[2] > shirtPart.center[2])
    .sort((a, b) => Math.abs(a.center[0] - shirtPart.center[0]) - Math.abs(b.center[0] - shirtPart.center[0]))[0];
  if (chestPatch) partSurface(atlasMaterial, chestPatch, chestPatch.center[0], chestPatch.center[1], chestPatch.size[0] * 0.88, chestPatch.size[1] * 0.82,
    { tile: row.short.includes('baseball') ? row.short.endsWith('001-v1') ? 0 : 1 : row.short.includes('athletics') ? row.short.endsWith('001-v1') ? 2 : 3 : row.short.endsWith('001-v1') ? 4 : 5, cols: 3, rows: 3, offset: 0.0005 });

  // Tailored seams, back number, front fasteners and panel stitching. These are
  // paper-thin decals on the source shell and do not expand or recolour it.
  const [x, y] = shirtPart.center, [w, h] = shirtPart.size;
  const stitch = Math.max(0.0025, Math.min(0.0036, w * 0.008));
  for (const back of [false, true]) {
    surfaceLine(ivoryMaterial, shirtPart, [[x - w * 0.31, y + h * 0.29], [x - w * 0.17, y + h * 0.34], [x, y + h * 0.36], [x + w * 0.17, y + h * 0.34], [x + w * 0.31, y + h * 0.29]], stitch, { back });
    surfaceLine(ivoryMaterial, shirtPart, [[x - w * 0.34, y - h * 0.34], [x, y - h * 0.36], [x + w * 0.34, y - h * 0.34]], stitch, { back });
    surfaceLine(inkMaterial, shirtPart, [[x, y - h * 0.20], [x, y + h * 0.18]], Math.max(0.0014, stitch * 0.72), { back });
    for (const side of [-1, 1]) surfaceLine(ivoryMaterial, shirtPart,
      [[x + side * w * 0.37, y - h * 0.27], [x + side * w * 0.38, y - h * 0.04], [x + side * w * 0.36, y + h * 0.20]], stitch * 0.88, { back });
  }
  const badgeW = Math.min(w * 0.48, 0.20), badgeH = Math.min(h * 0.46, 0.21), badgeY = y + h * 0.03;
  const backMaterial = uniqueMaterial(materials, materialMap, [1, 1, 1], 1);
  partSurface(backMaterial, shirtPart, x, badgeY, badgeW, badgeH, { back: true,
    tile: row.short.includes('baseball') ? row.short.endsWith('001-v1') ? 0 : 1 : row.short.includes('athletics') ? row.short.endsWith('001-v1') ? 2 : 3 : row.short.endsWith('001-v1') ? 4 : 5,
    cols: 3, rows: 3, offset: 0.00045 });
  for (let i = 0; i < 3; i++) surfaceLine(ivoryMaterial, shirtPart,
    [[x - w * 0.045, y + h * (0.16 - i * 0.10)], [x + w * 0.045, y + h * (0.16 - i * 0.10)]], 0.003, { offset: 0.0012 });

  // Matching sleeve piping/cuff ticks stay inside the same sleeves and fabric.
  const sleeves = components.filter(c => rgbKey(c.color) === rgbKey(jersey) && c.id !== shirtPart.id &&
    Math.abs(c.center[0] - x) > w * 0.38 && c.center[1] > y - h * 0.20 && c.center[1] < y + h * 0.70 && c.size[0] > 0.075 && c.size[1] > 0.08 && c.size[1] < 0.36)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1]).slice(0, 4);
  for (const sleeve of sleeves) {
    const cy = sleeve.min[1] + sleeve.size[1] * 0.22;
    surfaceLine(ivoryMaterial, sleeve, [[sleeve.center[0] - sleeve.size[0] * 0.22, cy], [sleeve.center[0], cy + sleeve.size[1] * 0.018], [sleeve.center[0] + sleeve.size[0] * 0.22, cy]], stitch);
  }

  // Shoe welts, laces and small heel marks are placed on the original shoe tops.
  const shoes = components.filter(c => rgbKey(c.color) === '25/38/50' && c.center[1] < 0.18 && c.size[0] > 0.10 && c.size[1] < 0.15).sort((a, b) => a.center[0] - b.center[0]).slice(0, 2);
  for (const shoe of shoes) {
    const [sx, , sz] = shoe.center, [sw, sh, sd] = shoe.size;
    for (let i = 0; i < 3; i++) {
      const z = sz + sd * (0.10 + i * 0.12), ww = sw * (0.17 + i * 0.025);
      shoeLine(ivoryMaterial, shoe, [sx - ww, z], [sx + ww, z], Math.max(0.002, sh * 0.055));
    }
    shoeLine(inkMaterial, shoe, [sx - sw * 0.29, sz + sd * 0.36], [sx + sw * 0.29, sz + sd * 0.36], Math.max(0.0018, sh * 0.045));
  }

  if (kind.style === 'baseball') {
    const equipment = findColor('154/108/62');
    if (equipment) baseballDetails(components, equipment, inkMaterial);
    fitCaps(row, components, atlasMaterial, ivoryMaterial, kind.style);
  }
  if (kind.style === 'track') trackDetails(components, jersey, ivoryMaterial);
  if (kind.style === 'football') ballMark(components, atlasMaterial, inkMaterial);

  // Confirm every source shell retains its measured center and extents exactly.
  for (const component of components) {
    const made = baseParts.find(p => p.sourceComponent === component.id);
    if (!made || made.box.min.some((v, k) => Math.abs(v - component.min[k]) > 1e-6) || made.box.max.some((v, k) => Math.abs(v - component.max[k]) > 1e-6))
      throw new Error(`${row.short}: source component ${component.id} bounds changed`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  const textures = [await labelAtlas(), await backNumberAtlas(jersey)];
  if (textures.length > 6) throw new Error(`${row.short}: texture budget exceeded`);
  console.log(`${row.short}: ${components.length} original components preserved (catalog fit ${fit.scale.map(v => v.toFixed(7)).join(', ')}); ${points} POSITION points; ${textures.length} shared textures`);
  return { materials, textures, bake: { rays: 32, far: row.h * 0.035, strength: 0.20 } };
}
