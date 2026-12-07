// Six neighbourhood residents: retain every original part, pose and colour.
// Shared neutral material textures and one small detail atlas serve every variant.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import { sourceOf, addSource, fitExactly, updateBox } from './_bundle-prp189-geometry.mjs';

const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 0.0021);
const mid = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.min.map((v, k) => p.box.max[k] - v);
const rgb = c => c.map(v => v / 255);
const white = PALETTE.white.map(() => 255);
const rough = { seg: 1, res: 10, uv: 0.15 };

async function detailAtlas() {
  const dark = '#687078', stitch = '#b5b5b5', faint = '#dedede';
  const text = (x, y, t, n = 21) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${n}" fill="${dark}">${t}</text>`;
  const seam = (d, dashed = false, color = stitch, width = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dashed ? ' stroke-dasharray="4 4"' : ''}/>`;
  const tiles = [
    // Tailored same-colour collar, with fold shading and two rows of stitching.
    `<path d="M12 4L34 9L64 61L94 9L116 4L99 82L64 61L29 82Z" fill="#e8e8e8"/>${seam('M15 7L31 77L63 57L97 77L113 7')}${seam('M24 4L64 64L104 4', true, '#cacaca')}`,
    `${seam('M18 11H110V89Q110 113 64 119Q18 113 18 89Z')}${seam('M24 19H104V88Q104 107 64 113Q24 107 24 88Z', true)}${seam('M19 28H109', false, '#d0d0d0', 4)}`,
    `${seam('M44 0V128M84 0V128', true, '#bdbdbd', 2)}${seam('M61 0V128M67 0V128', false, '#b2b2b2', 3)}${Array.from({ length: 16 }, (_, i) => `<path d="M58 ${i * 8 + 2}h12" stroke="#9b9b9b" stroke-width="2"/>`).join('')}`,
    `${seam('M0 34H128M0 94H128', false, '#d0d0d0', 4)}${seam('M0 49H128M0 79H128', true, '#b9b9b9', 2)}`,
    `<rect x="8" y="8" width="112" height="112" rx="9" fill="none" stroke="#b3b3b3" stroke-width="3"/><path d="M41 46L64 26L87 46V66H41Z" fill="none" stroke="${dark}" stroke-width="4"/>${text(64, 99, '이웃', 25)}`,
    `<rect x="6" y="6" width="116" height="116" rx="8" fill="none" stroke="#b8b8b8" stroke-width="3"/><path d="M64 19L47 44H56L43 61H85L72 44H81Z" fill="#88938a"/>${text(64, 94, '나들이', 24)}${seam('M22 108H106', true, '#9a9a9a')}`,
    `<rect x="6" y="6" width="116" height="116" rx="8" fill="none" stroke="#bababa" stroke-width="3"/><ellipse cx="64" cy="52" rx="19" ry="14" fill="${dark}"/><circle cx="39" cy="32" r="8" fill="${dark}"/><circle cx="58" cy="23" r="8" fill="${dark}"/><circle cx="78" cy="26" r="8" fill="${dark}"/><circle cx="91" cy="42" r="7" fill="${dark}"/>${text(64, 99, '산책', 25)}`,
    `${seam('M9 9H119V101Q119 118 100 118H28Q9 118 9 101Z', true)}<path d="M42 61L64 32L86 61M49 54V78H79V54" fill="none" stroke="#89998d" stroke-width="4"/>${text(64, 102, '함께 나들이', 16)}`,
    `${text(64, 21, '동네 산책', 19)}<path d="M18 44H112M18 75H112M38 32V115M88 32V115" fill="none" stroke="#dedede" stroke-width="6"/><path d="M24 103L53 49L103 67L77 104" fill="none" stroke="#718f8c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="103" r="5" fill="#8b7761"/><path d="M94 42L104 27L114 42Z" fill="#899e8c"/><path d="M101 40V49" stroke="#899e8c" stroke-width="3"/>${text(100, 92, '공원', 12)}${text(24, 119, '출발', 12)}`,
    `<path d="M64 14C48 34 36 44 36 63A28 28 0 0092 63C92 44 80 34 64 14Z" fill="none" stroke="#81989d" stroke-width="4"/>${text(64, 110, '물', 26)}${seam('M49 65Q64 76 79 65', false, '#81989d', 3)}`,
    `${Array.from({ length: 11 }, (_, i) => `<path d="M0 ${i * 12}H128M${i * 12} 0V128" stroke="#d7d7d7" stroke-width="3"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<path d="M${(i % 2) * 12} ${i * 12 + 6}h12m12 0h12m12 0h12m12 0h12m12 0h12" stroke="#b7b7b7" stroke-width="2"/>`).join('')}`,
    `<rect x="7" y="7" width="114" height="114" rx="10" fill="none" stroke="#bdbdbd" stroke-width="3"/><path d="M38 33H90L83 66H45Z" fill="none" stroke="#93958b" stroke-width="3"/>${text(64, 104, '간식', 23)}`,
    `${seam('M15 0V128M113 0V128', true, '#b8b8b8')}${seam('M64 0V128', false, '#dedede', 3)}${seam('M16 6Q35 26 18 46M112 6Q94 26 110 46', false, '#bababa')}`,
    `${seam('M64 0V128', false, '#cacaca', 3)}${seam('M55 0V128M73 0V128', true, '#c3c3c3')}${seam('M0 110H128', true, '#bebebe')}`,
    `${seam('M11 111V51Q11 12 64 12Q117 12 117 51V111', true, '#a5a5a5', 2)}${seam('M27 63L101 71M27 81L101 88M27 98L101 105', false, '#c9c9c9', 5)}`,
    `${seam('M8 7H120V107Q120 120 106 120H22Q8 120 8 107Z', true, '#b4b4b4')}${seam('M9 17Q64 43 119 17', false, '#bdbdbd', 3)}<circle cx="64" cy="42" r="6" fill="#bdbdbd"/>${text(64, 94, '산책', 21)}`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>${tiles.map((t, i) => `<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 128})">${t}</g>`).join('')}</svg>`, 512, 512);
}

function atlasUV(tile, u, v) {
  return [((tile % 4) * 128 + 2 + u * 124) / 512, (Math.floor(tile / 4) * 128 + 2 + v * 124) / 512];
}

function flat(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [0, 1, 1, 1, 1, 0, 0, 0].flatMap((_, i, a) => i % 2 ? [] : atlasUV(tile, a[i], a[i + 1]));
  return updateBox(p);
}

function surfaceAt(part, a, b, facing) {
  const axis = facing === 'up' ? 1 : 2, axes = axis === 1 ? [0, 2] : [0, 1];
  const sign = facing === '-z' ? -1 : 1;
  let best = -Infinity, normal = axis === 1 ? [0, 1, 0] : [0, 0, sign];
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), p = ids.map(j => part.positions.slice(j * 3, j * 3 + 3));
    const [ax, ay] = axes, [p0, p1, p2] = p;
    const den = (p1[ay] - p2[ay]) * (p0[ax] - p2[ax]) + (p2[ax] - p1[ax]) * (p0[ay] - p2[ay]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((p1[ay] - p2[ay]) * (a - p2[ax]) + (p2[ax] - p1[ax]) * (b - p2[ay])) / den;
    const v = ((p2[ay] - p0[ay]) * (a - p2[ax]) + (p0[ax] - p2[ax]) * (b - p2[ay])) / den;
    const w = 1 - u - v;
    if (Math.min(u, v, w) < -0.00001) continue;
    const at = p0[axis] * u + p1[axis] * v + p2[axis] * w;
    if (at * sign > best) {
      best = at * sign;
      normal = [0, 1, 2].map(k => ids.reduce((sum, j, q) => sum + part.normals[j * 3 + k] * [u, v, w][q], 0));
    }
  }
  return { at: best === -Infinity ? part.box[sign > 0 ? 'max' : 'min'][axis] : best * sign, normal };
}

function patch(material, tile, part, x, y, w, h, facing = '+z', n = 3) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  const axis = facing === 'up' ? 1 : 2, axes = axis === 1 ? [0, 2] : [0, 1], sign = facing === '-z' ? -1 : 1;
  const welded = new Map();
  const clip = (polygon, coordinate, edge, keepGreater) => {
    const out = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const inside = v => keepGreater ? v.p[coordinate] >= edge : v.p[coordinate] <= edge;
      if (inside(a)) out.push(a);
      if (inside(a) !== inside(b)) {
        const t = (edge - a.p[coordinate]) / (b.p[coordinate] - a.p[coordinate]);
        out.push({ p: a.p.map((v, k) => v + (b.p[k] - v) * t), n: a.n.map((v, k) => v + (b.n[k] - v) * t) });
      }
    }
    return out;
  };
  // Clip against actual triangles, so a sewn pattern never bridges open space beside a limb.
  for (let i = 0; i < part.indices.length; i += 3) {
    let polygon = part.indices.slice(i, i + 3).map(j => ({ p: part.positions.slice(j * 3, j * 3 + 3), n: part.normals.slice(j * 3, j * 3 + 3) }));
    const a = polygon[1].p.map((v, k) => v - polygon[0].p[k]), b = polygon[2].p.map((v, k) => v - polygon[0].p[k]);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (cross[axis] * sign <= 1e-10) continue;
    for (const [coordinate, edge, greater] of [[axes[0], x - w / 2, true], [axes[0], x + w / 2, false], [axes[1], y - h / 2, true], [axes[1], y + h / 2, false]]) {
      if (!polygon.length) break;
      polygon = clip(polygon, coordinate, edge, greater);
    }
    if (polygon.length < 3) continue;
    const ids = polygon.map(v => {
      const pos = [...v.p]; pos[axis] += sign * 0.0011;
      const normLength = Math.hypot(...v.n) || 1, normal = v.n.map(k => k / normLength);
      const u = (v.p[axes[0]] - x) / w + 0.5, vv = (v.p[axes[1]] - y) / h + 0.5;
      const uv = atlasUV(tile, facing === '-z' ? 1 - u : u, facing === 'up' ? vv : 1 - vv);
      const key = [...pos, ...normal, ...uv].map(k => k.toFixed(6)).join(',');
      let index = welded.get(key);
      if (index === undefined) { index = p.positions.length / 3; welded.set(key, index); p.positions.push(...pos); p.normals.push(...normal); p.uvs.push(...uv); }
      return index;
    });
    for (let j = 1; j < ids.length - 1; j++) p.indices.push(ids[0], ids[j], ids[j + 1]);
  }
  if (!p.positions.length) return null;
  updateBox(p); allParts().push(p); return p;
}

function bar(material, a, b, radius = 0.0025, seg = 6) {
  const length = Math.hypot(...a.map((v, k) => b[k] - v));
  const p = cylinder(material, 0, 0, 0, radius, length, { seg, res: 10 });
  const dy = b[1] - a[1], dx = b[0] - a[0], dz = b[2] - a[2];
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function ring(material, cx, cy, cz, rx, rz, band = 0.0018) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  for (let i = 0; i <= 24; i++) for (const d of [0, -band]) {
    const angle = i * Math.PI / 12;
    p.positions.push(cx + (rx + d) * Math.cos(angle), cy, cz + (rz + d) * Math.sin(angle));
    p.normals.push(0, 1, 0); p.uvs.push(i / 24, d ? 1 : 0);
  }
  for (let i = 0; i < 24; i++) { const k = i * 2; p.indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  updateBox(p); allParts().push(p);
}

function shoeBand(material, shoe) {
  const c = mid(shoe), s = size(shoe), p = { material, positions: [], normals: [], uvs: [], indices: [] };
  // The source soles are ellipsoids, not rectangular blocks. Match their twelve-sided section.
  for (const fraction of [0.22, 0.32]) for (let i = 0; i <= 12; i++) {
    const a = i * Math.PI / 6, radius = 0.618034 + (fraction - 0.095492) / 0.25 * 0.381966;
    p.positions.push(c[0] + (s[0] * 0.5 * radius + 0.0007) * Math.cos(a), s[1] * fraction,
      c[2] + (s[2] * 0.5 * radius + 0.0007) * Math.sin(a));
    const nx = Math.cos(a) / s[0], nz = Math.sin(a) / s[2], d = Math.hypot(nx, nz);
    p.normals.push(nx / d, 0, nz / d); p.uvs.push(i / 12, fraction);
  }
  for (let i = 0; i < 12; i++) p.indices.push(i, i + 13, i + 1, i + 1, i + 13, i + 14);
  updateBox(p); allParts().push(p);
}

export default async function make(row) {
  const source = sourceOf(row.short), family = row.short.includes('family-outing'), older = row.short.includes('older-walking');
  const active = row.short.includes('-002-'), pet = !family && !older, cs = source.components;
  const torso = cs[pet ? 19 : 13], tc = mid(torso), ts = size(torso);
  const materials = [], byMaterial = new Map();
  const mat = (name, color, texture) => {
    const key = [...color].join(',') + ':' + texture;
    if (byMaterial.has(key)) return byMaterial.get(key);
    const id = materials.length; materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) }); byMaterial.set(key, id); return id;
  };
  const cloth = mat('Original clothing — fine woven fabric', torso.color, 0);
  const stitch = mat('Clothing stitches — original hue', torso.color.map(v => v * 0.81));
  const atlas = (color, name = 'Shared detail atlas') => mat(name, color, 2);
  const uniformPrint = atlas(torso.color, 'Same-colour tailored seams');
  const cream = cs.find(p => same(p.color, rgb([218, 204, 175]))).color;
  const ivory = mat('Original ivory details', cream);
  const ivoryPrint = atlas(cream, 'Original ivory labels and paper');
  const steelColor = cs.find(p => same(p.color, rgb([85, 109, 118]))).color;
  const steel = mat('Original blue-grey hardware', steelColor);
  const dark = cs.find(p => same(p.color, rgb([25, 38, 50]))).color;
  const sole = mat('Same navy rubber sole', dark.map(v => v * 0.8));
  addSource(source, p => {
    const isUniform = same(p.color, torso.color);
    const isWood = same(p.color, rgb([154, 108, 62]));
    const isHat = older && same(p.color, rgb([177, 144, 82]));
    const isPants = same(p.color, dark) && p.box.max[1] < 1.1;
    return mat('Source ' + p.sourceMaterial + ' — ' + p.color.map(v => Math.round(v * 255)).join('/'), p.color, isWood || isHat ? 1 : isUniform || isPants || (family && same(p.color, steelColor)) ? 0 : undefined);
  });

  // Collar, stitched opening, sewn hem and shoulder seams follow the original torso surface.
  patch(uniformPrint, 0, torso, tc[0], torso.box.max[1] - 0.048, ts[0] * 0.46, 0.105);
  for (const side of [-1, 1]) {
    const x = tc[0] + side * 0.052, y = torso.box.max[1] - 0.038;
    const z = surfaceAt(torso, x, y, '+z').at + 0.003;
    const lapel = roundedBox(cloth, x, y, z, 0.054, 0.078, 0.009, 0.004, rough);
    transform(lapel, { rotZ: side * 25, about: [x, y, z] });
  }
  patch(uniformPrint, 2, torso, tc[0] + 0.012, tc[1] - 0.023, 0.024, ts[1] * 0.58);
  for (const face of ['+z', '-z']) patch(uniformPrint, 3, torso, tc[0], torso.box.min[1] + 0.032, ts[0] * 0.78, 0.026, face, 2);
  patch(uniformPrint, 13, torso, tc[0], tc[1] + 0.02, 0.034, ts[1] * 0.74, '-z', 2);
  patch(uniformPrint, 3, torso, tc[0], torso.box.max[1] - 0.11, ts[0] * 0.77, 0.018, '-z', 2);
  if (!pet) patch(uniformPrint, 1, torso, tc[0] + ts[0] * 0.25, tc[1] + 0.04, 0.076, 0.092, '+z', 2);
  for (let i = 0; i < 3; i++) {
    const y = torso.box.max[1] - 0.14 - i * 0.082, x = tc[0] + 0.012, z = surfaceAt(torso, x, y, '+z').at;
    cylinder(ivory, x, y, z + 0.003, 0.0043, 0.0035, { axis: 'z', seg: 6, res: 10 });
  }
  const sleeveIndices = pet ? [22, 34] : [16, 28];
  for (const index of sleeveIndices) {
    const p = cs[index], c = mid(p), s = size(p);
    patch(uniformPrint, 3, p, c[0], c[1], s[0] * 0.69, 0.028, '+z', 2);
  }

  // Original ivory name patches stay ivory, with a small Korean emblem and edge stitching.
  const badge = cs.find(p => same(p.color, cream) && p.box.min[1] > 1.16 && p.box.max[1] < 1.34 && size(p)[0] > 0.07);
  if (badge) { const c = mid(badge), s = size(badge); patch(ivoryPrint, family ? 5 : pet ? 6 : 4, badge, c[0], c[1], s[0] * 0.94, s[1] * 0.87, '+z', 1); }
  if (pet) {
    const pocket = cs[active ? 59 : 54], c = mid(pocket), s = size(pocket);
    patch(ivoryPrint, 1, pocket, c[0], c[1], s[0] * 0.95, s[1] * 0.96, '+z', 1);
    for (const index of active ? [57, 58] : [52, 53]) {
      const p = cs[index], c = mid(p), s = size(p);
      patch(ivoryPrint, 13, p, c[0], c[1], s[0] * 0.68, s[1] * 0.93, '+z', 1);
      roundedBox(steel, c[0], p.box.max[1] - 0.033, p.box.max[2] + 0.002, s[0] * 0.78, 0.021, 0.004, 0.0015, rough);
    }
  }

  // Front creases and short hems; shoe toes have stitch lines, laces and heel pull tabs.
  const legs = pet ? [cs[1], cs[10]] : [cs[1], cs[7]];
  for (const leg of legs) {
    const c = mid(leg), s = size(leg), print = atlas(leg.color, 'Trousers and shorts — original colour');
    patch(print, 12, leg, c[0], c[1], s[0] * 0.64, s[1] * 0.74, '+z', 4);
    if (pet) patch(print, 3, leg, c[0], leg.box.min[1] + 0.025, s[0] * 0.7, 0.025, '+z', 1);
  }
  for (const footName of ['foot.left', 'foot.right']) {
    const node = source.nodes.find(n => n.name === footName), x = node.translation[0], z = node.translation[2];
    const shoe = cs.find(p => p.box.min[1] === 0 && x > p.box.min[0] && x < p.box.max[0]);
    const c = mid(shoe), s = size(shoe), print = atlas(shoe.color, 'Embossed shoe stitching');
    patch(print, 14, shoe, c[0], c[2] + s[2] * 0.12, s[0] * 0.7, s[2] * 0.56, 'up', 3);
    shoeBand(sole, shoe);
    for (let i = 0; i < 2; i++) {
      const lz = z + 0.012 + i * 0.024, y = surfaceAt(shoe, x, lz, 'up').at + 0.002;
      bar(steel, [x - 0.026, y, lz], [x + 0.026, y, lz + 0.005], 0.0021);
    }
    patch(print, 13, shoe, x, s[1] * 0.69, 0.023, 0.026, '-z', 2);
  }

  // Keep faces friendly and the original glasses open: only add tiny eye glints.
  for (const p of cs.filter(p => same(p.color, dark) && p.box.min[1] > 1.5 && size(p)[0] < 0.018)) {
    const c = mid(p); flat(ivory, 4, c[0] - 0.002, c[1] + 0.004, p.box.max[2] + 0.0005, 0.003, 0.004);
    // This material has no texture, so the atlas coordinates are harmless.
  }
  const hat = cs.find(p => p.box.max[1] > row.h - 0.003 && p.box.min[1] > 1.5);
  if (hat) {
    const c = mid(hat), s = size(hat), hp = atlas(hat.color, 'Hat panel stitches — original colour');
    patch(hp, 13, hat, c[0], c[2], s[0] * 0.53, s[2] * 0.65, 'up', 3);
    const band = mat('Hat stitched band — original hue', hat.color.map(v => v * 0.88));
    if (older) {
      const brim = cs.find(p => same(p.color, hat.color) && size(p)[0] > s[0] * 1.25 && size(p)[1] < 0.04);
      const bc = mid(brim), bs = size(brim);
      for (const f of [0.86, 0.94]) ring(band, bc[0], brim.box.max[1] + 0.0005, bc[2], bs[0] * 0.5 * f, bs[2] * 0.5 * f);
    } else {
      const y = hat.box.min[1] + s[1] * 0.35;
      patch(hp, 3, hat, c[0], y, s[0] * 0.65, 0.016, '+z', 3);
    }
  }

  if (family) {
    // A real woven picnic basket, with the source's coloured containers in the same order.
    const basketIndex = active ? 51 : 48, basket = cs[basketIndex], c = mid(basket), s = size(basket);
    const wood = mat('Original warm tan basket', basket.color, 1), woven = atlas(basket.color, 'Woven basket — original warm tan');
    for (const face of ['+z', '-z']) flat(woven, 10, c[0], c[1], basket.box[face === '+z' ? 'max' : 'min'][2] + (face === '+z' ? 0.0012 : -0.0012), s[0] * 0.91, s[1] * 0.82, face);
    for (const side of [-1, 1]) flat(woven, 10, c[0] + side * (s[0] / 2 + 0.0008), c[1], c[2], s[2] * 0.84, s[1] * 0.82, side > 0 ? '+x' : '-x');
    for (const sz of [-1, 1]) roundedBox(wood, c[0], basket.box.max[1] - 0.006, c[2] + sz * (s[2] / 2 - 0.008), s[0] * 0.99, 0.017, 0.017, 0.006, rough);
    for (const sx of [-1, 1]) roundedBox(wood, c[0] + sx * (s[0] / 2 - 0.009), basket.box.max[1] - 0.006, c[2], 0.017, 0.017, s[2] * 0.96, 0.006, rough);
    const containers = cs.slice(active ? 54 : 51, active ? 58 : 54);
    containers.forEach((p, i) => {
      const c = mid(p), s = size(p), m = mat('Container lid — its own original colour', p.color, 0);
      cylinder(m, c[0], p.box.max[1] - 0.004, c[2], s[0] * 0.43, 0.009, { seg: 10, res: 10 });
      flat(ivoryPrint, i % 2 ? 9 : 11, c[0], c[1] + 0.008, p.box.max[2] + 0.0015, s[0] * 0.47, s[1] * 0.45);
    });
    // Retained backpack: zipper, pocket embroidery, pull, strap adjusters and sewn edges.
    const pack = cs[active ? 49 : 46], pc = mid(pack), ps = size(pack);
    patch(uniformPrint, 1, pack, pc[0], pc[1], ps[0] * 0.92, ps[1] * 0.9, '-z', 2);
    const backPocket = cs[active ? 50 : 47], bc = mid(backPocket), bs = size(backPocket);
    patch(ivoryPrint, 7, backPocket, bc[0], bc[1], bs[0] * 0.92, bs[1] * 0.88, '-z', 1);
    bar(steel, [pc[0] - ps[0] * 0.36, pack.box.max[1] - 0.038, pack.box.min[2] - 0.001], [pc[0] + ps[0] * 0.36, pack.box.max[1] - 0.038, pack.box.min[2] - 0.001], 0.0025);
    box(steel, pc[0] + ps[0] * 0.3, pack.box.max[1] - 0.055, pack.box.min[2] - 0.003, 0.009, 0.025, 0.004);
    for (const p of cs.slice(active ? 58 : 54, active ? 60 : 56)) {
      const c = mid(p); roundedBox(steel, c[0], p.box.min[1] + 0.1, p.box.max[2] + 0.002, 0.031, 0.023, 0.006, 0.002, rough);
    }
  } else if (older) {
    if (active) {
      const paper = cs[46], c = mid(paper), s = size(paper);
      // The original clipboard, clip and route layout remain on the forward-facing end.
      flat(ivoryPrint, 8, c[0], c[1] - 0.018, cs[64].box.max[2] + 0.001, s[0] * 0.86, s[1] * 0.78);
      for (const sx of [-1, 1]) cylinder(steel, c[0] + sx * 0.046, paper.box.max[1] - 0.014, cs[47].box.max[2] + 0.001, 0.003, 0.002, { axis: 'z', seg: 6, res: 10 });
      flat(ivoryPrint, 13, c[0], c[1], paper.box.min[2] - 0.001, s[0] * 0.86, s[1] * 0.84, '-z');
    } else {
      const flask = cs[49], c = mid(flask), s = size(flask), cap = cs[50];
      flat(ivoryPrint, 9, c[0], c[1], flask.box.max[2] + 0.001, s[0] * 0.57, s[1] * 0.43);
      const capRim = mat('Flask cap ribbing — original lilac', cap.color.map(v => v * 0.86));
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        bar(capRim, [c[0] + Math.cos(a) * 0.027, cap.box.min[1] + 0.007, c[2] + Math.sin(a) * 0.028], [c[0] + Math.cos(a) * 0.027, cap.box.max[1] - 0.007, c[2] + Math.sin(a) * 0.028], 0.0014, 4);
      }
      cylinder(steel, c[0], flask.box.min[1] + 0.009, c[2], s[0] * 0.43, 0.007, { seg: 10, res: 10 });
    }
  } else {
    const bag = cs[active ? 62 : 57], c = mid(bag), s = size(bag);
    const bagPrint = atlas(bag.color, 'Original tan walk pouch — edge stitching');
    flat(bagPrint, 15, c[0], c[1], bag.box.max[2] + 0.0013, s[0] * 0.94, s[1] * 0.95);
    flat(bagPrint, 13, bag.box.max[0] + 0.0008, c[1], c[2], s[2] * 0.75, s[1] * 0.9, '+x');
    cylinder(steel, c[0], c[1] + s[1] * 0.21, bag.box.max[2] + 0.0024, 0.005, 0.003, { axis: 'z', seg: 8, res: 10 });
    // A folded bag peeks out of the existing pouch; the leash and its open clip are retained.
    box(ivory, c[0] - 0.025, bag.box.max[1] + 0.005, c[2], 0.033, 0.022, 0.008);
    const clip = cs[active ? 65 : 60], cc = mid(clip);
    bar(steel, [cc[0] + 0.015, cc[1] - 0.012, clip.box.max[2] + 0.001], [cc[0] + 0.019, cc[1] + 0.012, clip.box.max[2] + 0.001], 0.002);
    const handle = cs[active ? 63 : 58], hc = mid(handle);
    for (let i = 0; i < 3; i++) box(steel, hc[0] - 0.017 + i * 0.016, handle.box.min[1] + 0.009, handle.box.max[2] + 0.0005, 0.004, 0.007, 0.002);
  }

  fitExactly(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp189 point budget exceeded: ${points}`);
  return {
    materials,
    textures: [await fabricTexture(white, { size: 128, seed: 189 }), await woodTexture({ base: white, grain: WOODS.oak.grain }, { size: 128, seed: 189, marks: false }), await detailAtlas()],
    bake: { far: 0.105, strength: 0.24, rays: 32 },
  };
}
