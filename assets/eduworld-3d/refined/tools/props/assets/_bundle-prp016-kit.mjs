import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, concreteTexture, woodTexture, drawing } from '../../style.mjs';

// One material family and the same six deterministic textures for all six facilities.
export const M = { base: 0, cream: 1, teal: 2, steel: 3, navy: 4, butter: 5, mint: 6, clay: 7, ivory: 8, rubber: 9, sky: 10, wood: 11, print: 12, joint: 13 };
export const hex = c => '#' + c.map(n => n.toString(16).padStart(2, '0')).join('');
const tint = (c, base = P.ivory) => [...c.map((v, i) => Math.min(1, (v / base[i]) ** 2.2)), 1];

export function soft(m, x, y, z, w, h, d, r = .012, opts = {}) {
  return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .75, ...opts });
}
export function slab(m, x, y, z, w, h, d) { return box(m, x, y, z, w, h, d, { uv: .65 }); }
export function cyl(m, x, y, z, r, length, opts = {}) {
  const part = cylinder(m, x, y, z, r, length, { seg: 16, res: 10, uv: .6, ...opts });
  // The kit reflects y into z for this axis; restore outward triangle winding locally.
  if (opts.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
}
export function rod(m, a, b, radius = .02, seg = 10) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const part = cyl(m, 0, 0, 0, radius, length, { seg });
  return transform(part, { rotX: Math.asin(v[2] / length) * 180 / Math.PI, rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, move: a.map((n, k) => (n + b[k]) / 2) });
}
export function screw(x, y, z, axis = 'y', r = .017) { return cyl(M.steel, x, y, z, r, .012, { axis, seg: 6 }); }
export function foot(x, z, w = .17, d = .17, y = .08) {
  soft(M.teal, x, y + .018, z, w, .036, d, .012);
  screw(x - w * .28, y + .04, z - d * .28);
  screw(x + w * .28, y + .04, z + d * .28);
}

export function ring(m, x, y, z, radius, tube = .012, axis = 'y', seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [], cross = 5;
  const place = (a, b, c) => axis === 'z' ? [a, c, b] : axis === 'x' ? [b, a, c] : [a, b, c];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= cross; j++) {
    const a = i / seg * Math.PI * 2, b = j / cross * Math.PI * 2;
    const n = place(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    const p = place(Math.cos(a) * (radius + tube * Math.cos(b)), tube * Math.sin(b), Math.sin(a) * (radius + tube * Math.cos(b)));
    positions.push(p[0] + x, p[1] + y, p[2] + z); normals.push(...n); uvs.push(i / seg, j / cross);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < cross; j++) {
    const a = i * (cross + 1) + j, b = a + cross + 1;
    indices.push(...(axis === 'y' ? [a, a + 1, b + 1, a, b + 1, b] : [a, b + 1, a + 1, a, b, b + 1]));
  }
  // Exclude the hollow torus from solid-box occluders: its empty centre cannot cast a solid shadow.
  const part = { material: m, positions, normals, uvs, indices, box: bounds(positions), decal: true }; allParts().push(part); return part;
}
export function roof(x, z, radius, y0, y1) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 24;
  const rise = y1 - y0, norm = Math.hypot(rise, radius), nr = rise / norm, ny = radius / norm;
  const profile = [[0, y0, 0, -1], [radius - .008, y0, 0, -1], [radius, y0 + .012, nr, ny], [.025, y1 - .018, nr, ny], [0, y1, 0, 1]];
  for (const [r, h, a, b] of profile) for (let i = 0; i <= seg; i++) {
    const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    positions.push(x + r * c, h, z + r * s); normals.push(a * c, b, a * s); uvs.push(i / seg * 2, h);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1; indices.push(a, b + 1, a + 1, a, b, b + 1);
  }
  allParts().push({ material: M.teal, positions, normals, uvs, indices, box: bounds(positions) });
}
function bounds(p) {
  return { min: [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k))) };
}
export function foundation(row, z = 0, depth = row.d) {
  soft(M.base, 0, .04, z, row.w, .08, depth, .025, { seg: 2, res: .8, uv: 1.15 });
  // Restrained cast-concrete joints and four flush lifting sockets.
  for (const x of [-.83, .83]) slab(M.joint, x, .0805, z, .007, .001, depth - .08);
  for (const x of [-2.34, 2.34]) for (const zz of [z - depth / 2 + .15, z + depth / 2 - .15]) {
    cyl(M.steel, x, .083, zz, .035, .005, { seg: 8 });
    slab(M.rubber, x, .086, zz, .033, .002, .008);
  }
}

// Tile IDs in a 2 x 8 label atlas. UV crops keep every label on a single shared image.
export const T = { exit: 0, hand: 1, brine: 2, mix: 3, water: 4, grain: 5, load: 6, traffic: 7, radar: 8, emas: 9, hazard: 10, gauge: 11, count: 12, scan: 13, tags: 14, vent: 15 };
export function print(tile, x, y, z, w, h, facing = '+z', crop = [0, 0, 1, 1]) {
  const part = decal(M.print, x, y, z, w, h, facing), col = tile % 2, row = Math.floor(tile / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + .006 + (crop[0] + part.uvs[i] * crop[2]) * .988) / 2;
    part.uvs[i + 1] = (row + .025 + (crop[1] + part.uvs[i + 1] * crop[3]) * .95) / 8;
  }
  return part;
}
export function sign(tile, x, y, z, w, h, facing = '+z') {
  if (facing === 'up') { soft(M.teal, x, y - .008, z, w + .035, .016, h + .025, .008); return print(tile, x, y + .001, z, w, h, facing); }
  soft(M.teal, x, y, z - (facing === '-z' ? -.006 : .006), w + .035, h + .025, .016, .007);
  return print(tile, x, y, z + (facing === '-z' ? -.004 : .004), w, h, facing);
}
export function tag(number, x, y, z, w = .12, h = .075, face = '+z') {
  return print(T.tags, x, y, z, w, h, face, [(number - 1) / 3, 0, 1 / 3, 1]);
}
export function valve(x, y, z, radius = .095) {
  cyl(M.steel, x, y, z - .03, .027, .12, { axis: 'z', seg: 10 });
  ring(M.clay, x, y, z + .035, radius, .014, 'z', 16);
  slab(M.clay, x, y, z + .035, radius * 1.65, .019, .019);
  slab(M.clay, x, y, z + .035, .019, radius * 1.65, .019);
  screw(x, y, z + .05, 'z', .025);
}
export function ladder(x, z, y0, y1, w = .24) {
  for (const s of [-1, 1]) rod(M.steel, [x + s * w / 2, y0, z], [x + s * w / 2, y1, z], .012, 8);
  for (let y = y0 + .08; y < y1; y += .22) rod(M.steel, [x - w / 2, y, z], [x + w / 2, y, z], .012, 8);
}
export function levelGauge(x, y, z, h = .57) {
  soft(M.steel, x, y, z, .11, h + .06, .04, .014);
  soft(M.navy, x, y, z + .026, .065, h, .02, .012);
  slab(M.mint, x, y - h * .14, z + .038, .039, h * .67, .007);
  for (let i = 0; i < 5; i++) slab(M.ivory, x + .039, y - h * .37 + i * h * .185, z + .04, .021, .008, .005);
}
export function exactSize(row) {
  // Include printed faces too: even the topmost EMAS identification tag must fit the catalog envelope.
  const solids = allParts(), min = [0, 1, 2].map(k => Math.min(...solids.map(p => bounds(p.positions).min[k]))), max = [0, 1, 2].map(k => Math.max(...solids.map(p => bounds(p.positions).max[k])));
  const scale = [row.w, row.h, row.d].map((n, k) => n / (max[k] - min[k])), origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k]; part.normals[i + k] = n[k] / length; }
    }
    part.box = bounds(part.positions);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`prp016 geometry budget: ${points} > 10000`);
}

async function atlas() {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const texts = [['피난계단', 'EXIT  →'], ['손잡이를 잡아요', '천천히 · 한 걸음씩'], ['염수 제조', 'BRINE  /  01'], ['혼합 탱크', 'MIX  /  02'], ['소금물', 'WATER  /  03'], ['곡물 저장', 'GRAIN  /  01'], ['곡물 적재', 'LOADING  →'], ['교통량 계측', 'COUNT  /  01'], ['공항 감시', 'RADAR  /  01'], ['EMAS 완충 구역', '진입 주의  /  KEEP CLEAR']];
  let art = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  const text = (x, y, str, size, color) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold" font-size="${size}" fill="${color}">${str}</text>`;
  for (let i = 0; i < texts.length; i++) {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64, dark = i === 0 || i === 7 || i === 8;
    art += `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="252" height="60" rx="6" fill="${dark ? C.teal : C.ivory}" stroke="${dark ? C.ivory : C.teal}" stroke-width="3"/>`;
    art += text(128, 29, texts[i][0], i === 9 ? 23 : 27, dark ? C.ivory : C.navy) + text(128, 51, texts[i][1], 14, dark ? C.ivory : C.teal) + '</g>';
  }
  art += `<g transform="translate(0 320)"><rect width="256" height="64" fill="${C.butter}"/>`;
  for (let x = -80; x < 300; x += 38) art += `<path d="M${x} 64l45-64h19l-45 64z" fill="${C.navy}"/>`;
  art += `</g><g transform="translate(256 320)"><rect width="256" height="64" rx="6" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/><circle cx="34" cy="32" r="25" fill="${C.white}" stroke="${C.steel}" stroke-width="4"/><path d="M15 36a20 20 0 0 1 37-13" fill="none" stroke="${C.teal}" stroke-width="4"/><path d="M34 32l12-14" stroke="${C.clay}" stroke-width="3"/><circle cx="34" cy="32" r="3" fill="${C.navy}"/>`;
  art += text(131, 28, '25.0', 27, C.navy) + text(131, 48, '농도  /  정상', 13, C.teal) + `<rect x="201" y="16" width="31" height="31" rx="8" fill="${C.mint}"/></g>`;
  art += `<g transform="translate(0 384)"><rect width="256" height="64" rx="5" fill="${C.navy}"/><path d="M15 13h132M15 29h132M15 45h132M38 7v49M75 7v49M112 7v49" stroke="${C.sky}" stroke-width="1"/><path d="M15 44l18-9 18 4 18-20 18 8 18-14 18 12 24-17" fill="none" stroke="${C.mint}" stroke-width="3"/>`;
  art += text(199, 29, '0328', 23, C.ivory) + text(199, 50, '계측 중', 15, C.mint) + '</g>';
  art += `<g transform="translate(256 384)"><rect width="256" height="64" fill="${C.navy}"/><circle cx="32" cy="32" r="27" fill="${C.teal}" stroke="${C.mint}"/><circle cx="32" cy="32" r="18" fill="none" stroke="${C.mint}"/><circle cx="32" cy="32" r="9" fill="none" stroke="${C.mint}"/><path d="M5 32h54M32 5v54M32 32l19-19" stroke="${C.ivory}" stroke-width="1.5"/><circle cx="44" cy="17" r="3" fill="${C.butter}"/>`;
  art += text(158, 29, '감시 중', 25, C.ivory) + text(158, 50, 'AIRPORT  /  01', 14, C.mint) + '</g>';
  art += `<g transform="translate(0 448)">`;
  for (let i = 0; i < 3; i++) art += `<rect x="${i * 256 / 3 + 3}" y="3" width="79" height="58" rx="5" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>` + text(i * 256 / 3 + 43, 45, '0' + (i + 1), 38, C.navy);
  art += `</g><g transform="translate(256 448)"><rect width="256" height="64" fill="${C.teal}"/>`;
  for (let j = 0; j < 5; j++) art += `<rect x="12" y="${8 + j * 10}" width="232" height="5" rx="2" fill="${C.navy}"/><path d="M14 ${14 + j * 10}h228" stroke="${C.mint}" stroke-width="1"/>`;
  return drawing(art + '</g></svg>', 512, 512);
}
export async function surfaces() {
  const materials = [
    { name: 'Warm cast concrete', texture: 2 },
    { name: 'Cream enamel', texture: 0, color: tint(P.cream) },
    { name: 'Teal powder coat', texture: 1, color: [...P.sky.map(v => v / 255), 1] },
    { name: 'Brushed fittings', texture: 3 },
    { name: 'Navy instrument coating', texture: 0, color: tint(P.navy) },
    { name: 'Safety butter enamel', texture: 0, color: tint(P.butter) },
    { name: 'Mint indicator', texture: 0, color: tint(P.mint) },
    { name: 'Clay valve handles', texture: 0, color: tint(P.clay) },
    { name: 'Ivory paint', texture: 0 },
    { name: 'Dark rubber seals', texture: 0, color: tint(P.charcoal) },
    { name: 'Sky inspection panels', texture: 0, color: tint(P.sky) },
    { name: 'Oak packing crate', texture: 4 },
    { name: 'Korean labels and instrument faces', texture: 5 },
    { name: 'Concrete expansion joints', texture: 2, color: tint(P.warmGrey, P.sand) },
  ];
  return { materials, textures: [await paintTexture(P.ivory, { seed: 160, size: 128, chips: .992, under: P.sand }), await paintTexture(P.teal, { seed: 161, size: 128, chips: .992, under: P.sky }), await concreteTexture(P.sand, { seed: 162, size: 128 }), await metalTexture(P.steel, { seed: 163, size: 128 }), await woodTexture('oak', { seed: 165, size: 128, marks: false }), await atlas()], bake: { far: .20, strength: .28 } };
}
