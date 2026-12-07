import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';
import { original, components, bounds } from './_bundle-bld417-source.mjs';

// Preserve the original landmark architecture, including each individual shell,
// petal, seam, ground plate and canopy. Welding removes duplicated triangle vertices
// without changing any architectural position or member thickness.
const SOFT = { seg: 1, res: 20 };
const NAMES = ['빌바오 구겐하임 미술관', '루브르 피라미드', '헤이다르 알리예프 센터', '로터스 템플'];
const COLORS = ['#286170', '#355b70', '#42665b', '#78503b'];
let TEXTURE;
const tint = (rgb, k = 1) => [...rgb.map(v => v / 255 * k), 1];

export async function sharedTexture() {
  if (TEXTURE) return TEXTURE;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f6edcf"/>';
  for (let i = 0; i < 4; i++) {
    const y = i * 44;
    svg += `<rect x="3" y="${y + 2}" width="506" height="40" rx="5" fill="${COLORS[i]}" stroke="#e9ce92" stroke-width="2"/>`;
    svg += `<text x="256" y="${y + 30}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i % 2 === 0 ? 27 : 30}" fill="#fff9df">${NAMES[i]}</text>`;
    const x = i * 128;
    svg += `<rect x="${x + 3}" y="180" width="122" height="32" rx="4" fill="#f6edcf" stroke="#806747" stroke-width="2"/><text x="${x + 64}" y="204" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#335348">12-${i + 1}</text>`;
  }
  svg += '<rect x="3" y="218" width="166" height="35" rx="4" fill="#f5edd3"/><text x="86" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#345850">관람 안내</text>';
  svg += '<rect x="173" y="218" width="166" height="35" rx="4" fill="#31594f"/><text x="256" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff6dc">분리수거</text>';
  svg += '<rect x="343" y="218" width="166" height="35" rx="4" fill="#edddba"/><text x="426" y="243" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#6b4b35">입구 · OPEN</text></svg>';
  TEXTURE = await drawing(svg, 512, 256);
  return TEXTURE;
}

export function materialsFor(kind) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.push({ name: `bld417 ${key}`, color, ...extra }) - 1; };
  add('ivory', [.94731, .87137, .70838, 1]);
  add('glass', [.37626, .59720, .63076, 1]);
  add('door', kind === 3 ? [.21586, .12744, .06480, 1] : [.18447, .33716, .37626, 1]);
  add('frame', [.63076, .72306, .69387, 1]);
  add('dark', tint(PALETTE.charcoal, .45));
  add('brass', [.65837, .43966, .14703, 1]);
  add('stone', [.71, .63, .46, 1]);
  add('wood', tint(WOODS.oak.base, .68));
  add('pot', tint(PALETTE.clay, .72));
  add('soil', tint(WOODS.walnut.base, .33));
  add('green', tint(PALETTE.sage, .43));
  add('leaf', tint(PALETTE.mint, .55));
  add('teal', tint(PALETTE.teal, .43));
  add('lamp', [1, .72, .29, 1]);
  add('artRed', tint(PALETTE.clay, .66));
  add('artBlue', tint(PALETTE.sky, .66));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

function emit(source, material, smooth = false, crease = false) {
  if (!smooth) {
    allParts().push({ material, positions: [...source.positions], normals: [...source.normals], uvs: [...source.uvs], indices: [...source.indices], box: bounds(source.positions) });
    return;
  }
  const positions = [], normals = [], uvs = [], indices = [], map = new Map();
  for (const v of source.indices) {
    const p = source.positions.slice(v * 3, v * 3 + 3), key = p.map(x => x.toFixed(5)).join(',');
    const n = source.normals.slice(v * 3, v * 3 + 3);
    if (!map.has(key)) map.set(key, []);
    const matches = map.get(key);
    let match = matches.find(item => !crease || item.normal.reduce((dot, a, k) => dot + a * n[k], 0) > .70);
    if (!match) {
      match = { index: positions.length / 3, normal: n }; matches.push(match);
      positions.push(...p); normals.push(0, 0, 0); uvs.push(0, 0);
    }
    const q = match.index; indices.push(q);
    for (let k = 0; k < 3; k++) normals[q * 3 + k] += source.normals[v * 3 + k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function architecture(row, materials, kind) {
  const groups = original(row.short), palette = new Map();
  groups.forEach((g, i) => {
    const key = `${g.color}:${g.alpha ?? ''}`;
    if (!palette.has(key)) {
      const color = g.color.map((v, k) => k === 3 ? v : v * (g.metallic > .3 ? 1 - g.metallic : 1));
      palette.set(key, materials.push({ name: `bld417 preserved original colour ${i}`, color, ...(g.alpha === 'BLEND' ? { alpha: 'blend' } : {}) }) - 1);
    }
    for (const [ci, c] of components(g).entries()) {
      // Only weld the repeated smooth-curve samples. Flat panes, walls, structural
      // members and all 27 individual Lotus petals retain their original normals.
      const smooth = kind === 0 ? (i === 3 || (i === 5 && ci < 6) || (i === 4 && ci === 2))
        : kind === 2 ? (i === 1 || (i === 4 && ci === 0) || i === 3)
          : kind === 3 && i === 4;
      const crease = (kind === 0 && i === 5 && ci < 6) || (kind === 2 && i === 4 && ci === 0);
      emit(c, palette.get(key), smooth, crease);
    }
  });
  return groups;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length; fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256, (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}

function nameboard(M, kind, x, y, z, w, h = .27) {
  box(M.dark, x, y, z - .027, w + .07, h + .06, .055);
  atlas(M, [0, kind * 44, 512, 44], x, y, z + .006, w, h);
}

function address(M, kind, x, y, z) {
  box(M.ivory, x, y, z - .018, .29, .16, .035);
  atlas(M, [kind * 128, 178, 128, 36], x, y, z + .006, .27, .135);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .028, .12, .19, .055);
    box(M.dark, 0, .045, .10, .045, .045, .16);
    roundedBox(M.lamp, 0, -.035, .15, .10, .14, .075, .012, SOFT);
    box(M.dark, 0, .05, .15, .14, .025, .11);
  });
}

function plant(M, x, z, floor = .16, scale = 1) {
  cylinder(M.pot, x, floor + .14 * scale, z, .16 * scale, .28 * scale, { seg: 8, res: 20 });
  cylinder(M.ivory, x, floor + .285 * scale, z, .17 * scale, .035 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, floor + .307 * scale, z, .135 * scale, .012, { seg: 8, res: 20 });
  box(M.wood, x, floor + .42 * scale, z, .028, .27 * scale, .028);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    roundedBox(i % 2 ? M.leaf : M.green, x + Math.cos(a) * .075 * scale, floor + (.52 + .04 * i) * scale, z + Math.sin(a) * .065 * scale, .24 * scale, .21 * scale, .20 * scale, .045 * scale, SOFT);
  }
}

function slimPlanter(M, x, z, floor = .16) {
  roundedBox(M.pot, x, floor + .11, z, .42, .22, .13, .015, SOFT);
  box(M.soil, x, floor + .226, z, .37, .012, .10);
  for (const dx of [-.13, 0, .13]) roundedBox(dx ? M.green : M.leaf, x + dx, floor + .32, z, .15, .19, .10, .025, SOFT);
}

function bench(M, x, z, floor = .16, w = 1.15, angle = 0, depth = .28) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * w * .35, .21, 0, .045, .42, depth * .80);
      box(M.dark, s * w * .35, .54, -depth * .39, .035, .40, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .44, -depth * .33 + i * depth / 3, w, .05, depth * .29);
    for (let i = 0; i < 2; i++) box(M.wood, 0, .61 + i * .11, -depth * .39, w, .075, .035);
  });
}

function bin(M, x, z, floor = .16, width = .32, depth = width) {
  roundedBox(M.teal, x, floor + .25, z, width, .50, depth, .02, SOFT);
  box(M.dark, x, floor + .52, z, width + .025, .045, depth + .02);
  box(M.dark, x, floor + .40, z + depth / 2 + .006, width * .61, .045, .012);
  atlas(M, [173, 218, 166, 35], x, floor + .22, z + depth / 2 + .014, width * .87, .075);
}

function info(M, kind, x, z, floor = .16) {
  for (const s of [-1, 1]) box(M.dark, x + s * .24, floor + .42, z, .04, .84, .04);
  box(M.ivory, x, floor + .99, z, .67, .72, .08);
  atlas(M, [0, kind * 44, 512, 44], x, floor + 1.19, z + .047, .62, .12);
  atlas(M, [0, 218, 170, 35], x, floor + 1.01, z + .048, .52, .12);
  // A tiny architectural diagram keeps the information board richer than an empty card.
  for (let i = 0; i < 3; i++) box(i % 2 ? M.artRed : M.artBlue, x - .18 + .18 * i, floor + .80, z + .049, .12, .11 + i * .025, .012);
}

function aircon(M, x, y, z, angle = 0, scale = 1) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.dark, s * .22 * scale, -.25 * scale, .08 * scale, .04, .10 * scale, .22 * scale);
    roundedBox(M.ivory, 0, 0, .12 * scale, .60 * scale, .41 * scale, .24 * scale, .02 * scale, SOFT);
    cylinder(M.dark, -.11 * scale, 0, .249 * scale, .125 * scale, .018, { axis: 'z', seg: 10, res: 20 });
    for (let i = -2; i <= 2; i++) box(M.frame, -.11 * scale, i * .04 * scale, .263 * scale, .20 * scale, .012, .012);
    for (let i = -2; i <= 2; i++) box(M.dark, .18 * scale, i * .047 * scale, .25 * scale, .12 * scale, .012, .012);
  });
}

function pipe(M, x, z, floor, top) {
  cylinder(M.frame, x, (top + floor) / 2, z, .025, top - floor, { seg: 8, res: 20 });
  for (const y of [floor + .25, top - .22]) box(M.dark, x, y, z, .06, .024, .07);
}

function vent(M, x, y, z, w = .38) {
  box(M.frame, x, y + .08, z, w, .16, .34);
  box(M.dark, x, y + .171, z, w * .85, .022, .27);
  for (let i = -1; i <= 1; i++) box(M.ivory, x + i * w / 4, y + .189, z, .02, .015, .27);
}

function galleryWindow(M, x, y, z, w = .95, h = .70, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .021, w, h, .032);
    for (const s of [-1, 1]) {
      box(M.frame, s * (w / 2 + .025), 0, .043, .05, h + .10, .065);
      box(M.frame, 0, s * (h / 2 + .025), .043, w, .05, .065);
    }
    box(M.frame, 0, 0, .064, .025, h, .028);
    box(M.wood, 0, -h * .31, .045, w * .76, .035, .012);
    for (const s of [-1, 1]) {
      box(s > 0 ? M.artRed : M.artBlue, s * w * .27, -.04, .045, .13, .20, .012);
      box(M.ivory, s * w * .27, .09, .045, .16, .025, .012);
    }
  });
}

function serviceDoor(M, x, z, floor, angle = 0) {
  local(x, floor, z, angle, () => {
    box(M.frame, 0, .89, .032, .93, 1.82, .065);
    box(M.door, 0, .88, .079, .78, 1.70, .035);
    box(M.brass, .23, .91, .108, .025, .16, .025);
    box(M.stone, 0, .025, .15, 1.02, .05, .30);
    for (let i = 0; i < 4; i++) box(M.dark, 0, .43 + .065 * i, .103, .48, .017, .012);
  });
}

function entryLeaf(M, row, originalFace, w, h, floor) {
  const { x, z } = row.entrance, depth = z - originalFace;
  for (const s of [-1, 1]) box(M.door, x + s * (w / 2 + .035), floor + h / 2, (z + originalFace) / 2, .07, h + .06, Math.max(.08, depth));
  box(M.door, x, floor + h / 2, z - .025, w, h, .05);
  box(M.frame, x, floor + h / 2, z + .016, .04, h, .028);
  box(M.frame, x, floor + h * .70, z + .022, w, .030, .025);
  for (const s of [-1, 1]) box(M.brass, x + s * .15, floor + h * .49, z + .045, .025, .30, .025);
  atlas(M, [343, 218, 166, 35], x, floor + h * .82, z + .029, .52, .09);
  // A real threshold joins the forward door leaf to the preserved original step.
  box(M.ivory, x, (floor + .16) / 2, z - .055, w + .20, floor - .16, .23);
  if (row.short.includes('cul-04')) box(M.stone, x, .08, z - .055, w + .22, .16, .23);
}

function originalCurveMullions(M, comp, front) {
  const byX = new Map();
  for (let i = 0; i < comp.positions.length; i += 3) {
    const x = comp.positions[i], y = comp.positions[i + 1], key = x.toFixed(4);
    byX.set(key, { x, y: Math.max(y, byX.get(key)?.y ?? 0) });
  }
  const curve = [...byX.values()].sort((a, b) => a.x - b.x);
  const sample = x => {
    const hi = curve.findIndex(v => v.x >= x);
    if (hi <= 0) return curve[Math.max(hi, 0)].y;
    const a = curve[hi - 1], b = curve[hi];
    return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
  };
  const z = comp.box.min[2] + (front ? .012 : -.012);
  for (let x = -5.9; x < 6; x += 1.18) {
    const top = sample(x) - .07;
    if (top < .40 || (front && Math.abs(x) < 1.2)) continue;
    box(M.frame, x, (.18 + top) / 2, z, .027, top - .18, .026);
    if (top > 1.65 && sample(x + 1.15) > 1.46) box(M.frame, x + .59, 1.35, z, 1.15, .023, .026);
    // Small gallery display silhouettes retain the glass's clean flat colour.
    if (front && top > 1.10 && Math.abs(x) > 1.8 && x < 4.5) {
      box(M.wood, x + .24, .40, z + .010, .30, .035, .010);
      box(M.ivory, x + .24, .56, z + .011, .16, .27, .010);
      box(x < 0 ? M.artBlue : M.artRed, x + .24, .74, z + .012, .22, .12, .010);
    }
  }
}

export function addGuggenheim(M, row, kind = 0, materials) {
  architecture(row, materials, kind);
  entryLeaf(M, row, 5.23734, 1.65, 1.90, .25);
  nameboard(M, kind, 0, 2.35, 5.524, 2.10, .25);
  // The standing sign is bolted to the existing curved entrance fascia.
  for (const x of [-.83, .83]) box(M.dark, x, 2.29, 5.492, .045, .19, .075);
  address(M, kind, .936, 1.72, 5.337);
  lamp(M, -1.01, 1.91, 5.255);
  bench(M, -4.78, 4.96); plant(M, 2.10, 5.45, .16, 1.05); bin(M, -5.65, 5.14);
  info(M, kind, -2.10, 5.57);
  // Services attach to the original solid ochre gallery wing at the rear.
  aircon(M, -1.30, 1.61, -5.305, 180);
  pipe(M, -5.64, -5.329, .16, 3.23);
  serviceDoor(M, -3.04, -5.306, .16, 180);
  galleryWindow(M, -4.65, 2.27, -5.306, 1.08, .71, 180);
  galleryWindow(M, -1.25, 2.65, -5.306, .83, .42, 180);
  vent(M, -4.80, 3.26, -4.50, .43);
  vent(M, -3.88, 3.26, -4.50, .48);
}

export function addPyramid(M, row, kind = 1, materials) {
  architecture(row, materials, kind);
  // The supplied Louvre marker is beyond the catalog footprint. Preserve the real
  // original enclosed porch and full-height doors rather than adding floating leaves.
  nameboard(M, kind, 0, 2.42, 6.055, 2.33, .24);
  address(M, kind, 1.13, 1.81, 6.067);
  lamp(M, -1.13, 2.00, 6.06);
  atlas(M, [343, 218, 166, 35], 0, 1.91, 5.995, .52, .09);
  // All furniture stands on the existing narrow projecting taupe entrance plate.
  plant(M, -1.43, 6.67, .075, .68); plant(M, 1.43, 6.67, .075, .68);
  bench(M, 1.43, 6.12, .075, .68, 90, .20);
  bin(M, -1.44, 6.13, .075, .19, .21);
  aircon(M, -1.205, .82, 5.56, -90, .62);
  pipe(M, -1.25, 5.82, .20, 2.36);
  vent(M, .67, 2.49, 5.73, .32);
  // A compact queue rail sits beside the approach, leaving the central route open.
  for (const x of [-.98, .98]) {
    for (const z of [6.38, 6.76]) cylinder(M.frame, x, .48, z, .025, .81, { seg: 6, res: 20 });
    box(M.frame, x, .88, 6.57, .035, .035, .43);
  }
}

export function addHeydar(M, row, kind = 2, materials) {
  const groups = architecture(row, materials, kind);
  entryLeaf(M, row, 5.455, 1.75, 1.90, .25);
  nameboard(M, kind, 0, 2.36, 5.721, 2.16, .25);
  for (const x of [-.88, .88]) box(M.dark, x, 2.30, 5.678, .04, .20, .08);
  address(M, kind, 1.00, 1.73, 5.55); lamp(M, -1.03, 1.91, 5.49);
  const panes = components(groups[5]);
  originalCurveMullions(M, panes[1], true); originalCurveMullions(M, panes[0], false);
  // Furniture uses the original shallow front curb, beyond the glass wall.
  bench(M, -4.65, 5.37, .16, 1.0, 0, .14);
  slimPlanter(M, 2.05, 5.38); slimPlanter(M, -2.08, 5.38);
  bin(M, 4.68, 5.37, .16, .30, .12);
  aircon(M, 1.052, 1.15, 5.32, 90, .57);
  pipe(M, 1.075, 5.34, .18, 2.28);
  // One shallow service vent rests on the original solid entrance roof at its rear.
  vent(M, -.60, 2.42, 5.21, .30);
}

export function addLotus(M, row, kind = 3, materials) {
  architecture(row, materials, kind);
  entryLeaf(M, row, 5.9825, 1.50, 1.95, .25);
  nameboard(M, kind, 0, 2.56, 6.187, 1.70, .23);
  for (const x of [-.66, .66]) box(M.dark, x, 2.49, 6.155, .035, .15, .07);
  address(M, kind, .854, 1.73, 6.077); lamp(M, -.89, 1.87, 6.037);
  plant(M, -1.42, 6.19, .16, .88); plant(M, 1.42, 6.19, .16, .88);
  bench(M, -4.46, 5.86); bin(M, -5.38, 5.93); info(M, kind, 3.46, 6.13);
  aircon(M, -.928, .87, 5.28, -90, .61);
  pipe(M, -.952, 5.43, .18, 2.27);
  // Compact paired rails follow the temple's original approach without adding a plaza.
  for (const x of [-1.03, 1.03]) {
    for (const z of [6.25, 6.66]) cylinder(M.brass, x, .60, z, .025, .88, { seg: 6, res: 20 });
    box(M.brass, x, 1.035, 6.455, .035, .035, .45);
  }
}

export function fitToRow(row) {
  // Only the original's few-millionths rounding error is corrected. New details
  // already fit the original bounds; this guard prevents hiding a misplaced part.
  const b = bounds(allParts().flatMap(p => p.positions));
  const got = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]], want = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(got[k] - want[k]) > .0002) throw new Error(`bld417 detail exceeds preserved envelope on axis ${k}: ${got[k]} vs ${want[k]}`);
  const scale = want.map((v, k) => v / got[k]);
  const center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    p.box = bounds(p.positions);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 15000) throw new Error(`bld417 point budget exceeded: ${points}`);
}
