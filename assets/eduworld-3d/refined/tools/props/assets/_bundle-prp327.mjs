// Three wave demonstration benches. Original colors, rods, paths, coil spacing,
// and direction arrows are read separately from each asset, never a sibling.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing } from '../../style.mjs';
import { sourceGroups, components, bounds } from './_bundle-prp327-source.mjs';

const TITLES = ['마주 오는 파형 비교', '막대 배열 횡파', '압축 간격 종파 코일'];
const NOTES = ['두 파형의 진행 방향을 관찰해요', '막대 끝의 높이 변화를 관찰해요', '용수철의 촘촘한 간격을 관찰해요'];
const LOOKUP = { '003': 0, '001': 1, '002': 2 };
const HEX = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

async function labelAtlas() {
  const ink = HEX(PALETTE.charcoal), paper = HEX(PALETTE.ivory), rule = HEX(PALETTE.warmGrey);
  const rows = TITLES.map((title, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" rx="9" fill="${paper}"/><rect x="4" y="4" width="504" height="56" rx="7" stroke="${rule}" stroke-width="1.5" fill="none"/><text x="256" y="42" font-size="31" text-anchor="middle" fill="${ink}">${title}</text></g>`).join('');
  const notes = NOTES.map((note, i) => `<g transform="translate(0 ${192 + i * 64})"><rect width="512" height="64" fill="${paper}"/><text x="256" y="27" font-size="23" text-anchor="middle" fill="${ink}">${note}</text><path d="M18 46H494" stroke="${rule}" stroke-width="1"/>${Array.from({ length: 19 }, (_, k) => `<path d="M${18 + k * 476 / 18} 46v${k % 3 ? 6 : 11}" stroke="${ink}" stroke-width="1.2"/>`).join('')}</g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${rows}${notes}<rect x="0" y="384" width="512" height="64" fill="${paper}"/><text x="256" y="411" text-anchor="middle" font-size="22" fill="${ink}">과학 교구 · 파동 관찰</text><text x="256" y="437" text-anchor="middle" font-size="18" fill="${ink}">사용 후 제자리에 · 손을 조심해요</text><rect x="0" y="448" width="256" height="64" fill="${paper}"/><text x="128" y="489" text-anchor="middle" font-size="26" fill="${ink}">SCIENCE LAB</text><rect x="256" y="448" width="256" height="64" fill="${paper}"/><path d="M278 480h212" stroke="${rule}" stroke-width="2"/><text x="384" y="471" text-anchor="middle" font-size="15" fill="${ink}">점검 완료</text></g></svg>`, 512, 512);
}

function sticker(material, x, y, z, w, h, facing, rect) {
  const p = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512;
  }
  return p;
}

function addSource(group, material) {
  // Weld only coincident vertices. No lesson vertex moves and no triangle is
  // removed: this reduces the original triangle soup while smoothing tubes.
  const positions = [], sums = [], indices = [], map = new Map();
  const remap = group.positions.map(p => {
    const key = p.map(v => v.toFixed(6)).join(',');
    if (!map.has(key)) { map.set(key, positions.length); positions.push(p); sums.push([0, 0, 0]); }
    return map.get(key);
  });
  for (let i = 0; i < group.indices.length; i += 3) {
    const tri = group.indices.slice(i, i + 3).map(v => remap[v]);
    const [a, b, c] = tri.map(v => positions[v]);
    const u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const j of tri) for (let k = 0; k < 3; k++) sums[j][k] += n[k];
    indices.push(...tri);
  }
  const normals = sums.flatMap(n => { const l = Math.hypot(...n) || 1; return n.map(v => v / l); });
  const p = { material, positions: positions.flat(), normals, indices, uvs: positions.flatMap(p => [p[0] + p[2], p[1] + p[2]]), box: { min: group.min, max: group.max } };
  allParts().push(p);
  return p;
}

function softenBox(material, component, radius = 0.003) {
  const [x, y, z] = component.center, [w, h, sourceDepth] = component.size;
  // Recess the fascia 0.2 mm so surface plates finish at the catalog envelope;
  // fitting the final model never needs to compress the lesson along z.
  const d = w > 1.19 && sourceDepth > .56 ? .5696 : sourceDepth;
  if (w < .02 && d > .3) return chamferBar(material, component, Math.min(radius, w * .18, h * .18));
  return roundedBox(material, x, y, z, w, h, d, Math.min(radius, w * .18, h * .18, d * .18), { seg: 1, res: 2, uv: .18 });
}

function chamferBar(material, component, radius) {
  // A 24-vertex soft bevel keeps the original rectangular 15 x 18 mm bars;
  // extra subdivisions on their long, flat faces add no visible information.
  const positions = [], normals = [], uvs = [], indices = [], lookup = new Map();
  const half = component.size.map(v => v / 2), inner = half.map(v => v - radius);
  const vertex = (axis, signs) => {
    const key = axis + ':' + signs.join(',');
    if (!lookup.has(key)) {
      lookup.set(key, positions.length / 3);
      const p = signs.map((s, k) => component.center[k] + s * (k === axis ? half[k] : inner[k]));
      positions.push(...p); normals.push(...signs.map((s, k) => k === axis ? s : 0)); uvs.push(p[0] + p[2], p[1]);
    }
    return lookup.get(key);
  };
  const face = (vs, normal) => {
    for (let i = 1; i < vs.length - 1; i++) {
      const tri = [vs[0], vs[i], vs[i + 1]], [a, b, c] = tri.map(v => positions.slice(v * 3, v * 3 + 3));
      const u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      indices.push(...(n.reduce((s, v, k) => s + v * normal[k], 0) < 0 ? [tri[0], tri[2], tri[1]] : tri));
    }
  };
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const others = [0, 1, 2].filter(k => k !== axis);
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(pair => {
      const s = [0, 0, 0]; s[axis] = sign; others.forEach((k, i) => { s[k] = pair[i]; }); return vertex(axis, s);
    }), [0, 1, 2].map(k => k === axis ? sign : 0));
  }
  for (let free = 0; free < 3; free++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const axes = [0, 1, 2].filter(k => k !== free), s = [0, 0, 0]; s[axes[0]] = a; s[axes[1]] = b;
    const v = (axis, sign) => { const t = [...s]; t[free] = sign; return vertex(axis, t); };
    face([v(axes[0], -1), v(axes[0], 1), v(axes[1], 1), v(axes[1], -1)], s);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const s = [x, y, z]; face([0, 1, 2].map(axis => vertex(axis, s)), s);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: component.min, max: component.max } });
}

function annulus(material, x, y, z, outer, inner, segments = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const r of [inner, outer]) for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments;
    positions.push(x + r * Math.cos(a), y, z + r * Math.sin(a)); normals.push(0, 1, 0); uvs.push(i / segments, r / outer);
  }
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    indices.push(i, segments + j, segments + i, i, j, segments + j);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - outer, y - .0001, z - outer], max: [x + outer, y + .0001, z + outer] } });
}

function screw(material, slot, x, y, z, facing = '+z', radius = .0045) {
  cylinder(material, x, y, z, radius, .0013, { axis: facing === 'up' ? 'y' : 'z', seg: 6, res: 2 });
  const p = decal(slot, x, y + (facing === 'up' ? .0007 : 0), z + (facing === '+z' ? .0007 : facing === '-z' ? -.0007 : 0), radius * 1.35, radius * .22, facing);
  return p;
}

function packAndFit(row) {
  const ps = allParts();
  // The neutral microtexture can use one consistent world projection. Joining
  // duplicated bevel vertices preserves all surfaces and the separate parts.
  for (const p of ps) {
    if (p.decal) continue;
    const map = new Map(), positions = [], normals = [], uvs = [], remap = [];
    for (let i = 0; i < p.positions.length; i += 3) {
      const at = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
      const key = [...at, ...n].map(v => v.toFixed(6)).join(',');
      if (!map.has(key)) {
        map.set(key, positions.length / 3); positions.push(...at); normals.push(...n);
        uvs.push((at[0] + at[2]) / .15, (at[1] + at[2]) / .15);
      }
      remap.push(map.get(key));
    }
    p.indices = p.indices.map(i => remap[i]); p.positions = positions; p.normals = normals; p.uvs = uvs;
  }
  const extent = bounds(ps.flatMap(p => Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3))));
  const scales = [row.w / extent.size[0], row.h / extent.size[1], row.d / extent.size[2]];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (p.positions[i + k] - (k === 1 ? extent.min[1] : extent.center[k])) * scales[k];
    }
    const b = bounds(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)));
    p.box = { min: b.min, max: b.max };
  }
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Bundle prp327 exceeds its 6000-point limit: ${points}`);
}

export default async function make(row) {
  const suffix = row.short.slice(-3), variant = LOOKUP[suffix];
  if (variant === undefined) throw new Error('Not a prp327 asset: ' + row.short);
  const { groups, json } = sourceGroups(row.short);
  const materials = groups.map((g, i) => {
    const metal = json.materials[g.material].pbrMetallicRoughness.metallicFactor;
    return { name: `Original-${i}-${json.materials[g.material].name}`, color: g.color.map((v, k) => k < 3 ? v * (metal > .3 ? 1 - metal : 1) : v), texture: 0 };
  });
  const PRINT = materials.length, EDGE = PRINT + 1, SLOT = PRINT + 2;
  materials.push({ name: 'Shared-Korean-instrument-labels', texture: 1 });
  materials.push({ name: 'Ivory-edge-seam', color: groups[2].color.map((v, k) => k < 3 ? v * .86 : v), texture: 0 });
  materials.push({ name: 'Recessed-screw-slots', color: groups[0].color });

  // Original furniture dimensions: 45-mm legs, 85-mm feet, 65-mm fascia,
  // 12-mm ivory laminate. Do not thin the supports to fund more details.
  for (const index of [0, 1, 2, 3]) {
    for (const c of components(groups[index])) softenBox(index, c, index === 2 ? .002 : .004);
  }
  if (suffix === '002') {
    addSource(groups[4], 4); addSource(groups[5], 5);
    for (const side of [-1, 1]) {
      cylinder(4, side * .4765, .67, 0, .012, .008, { axis: 'x', seg: 8, res: 2 });
      for (const sign of [-1, 1]) for (const y of [.466, .646]) {
        screw(4, SLOT, side * .5, y, sign * .0903, sign > 0 ? '+z' : '-z', .0036);
      }
    }
  } else {
    for (const index of [4, 5, 6]) addSource(groups[index], index);
  }

  // Flush post grommets are individually anchored to the real stem positions.
  if (suffix !== '002') {
    for (const c of components(groups[4])) {
      annulus(0, c.center[0], .4453, c.center[2], .0145, .0085);
      if (suffix === '001') {
        // Small pivot washers sit on the existing transverse bars, not above
        // an invented support or at a different wave height.
        annulus(4, c.center[0], c.max[1] + .0091, c.center[2], .0062, .002, 6);
        decal(SLOT, c.center[0], c.max[1] + .0092, c.center[2], .0053, .0008, 'up');
      } else {
        cylinder(4, c.center[0], c.max[1] - .012, c.center[2], .0115, .016, { seg: 8, res: 2 });
      }
    }
  }
  // Four inset laminate fasteners and four fascia screws, all within the table.
  for (const x of [-.551, .551]) for (const z of [-.235, .235]) screw(4, SLOT, x, .44535, z, 'up', .0043);
  for (const x of [-.557, .557]) for (const sign of [-1, 1]) screw(4, SLOT, x, .402, sign * .2843, sign > 0 ? '+z' : '-z', .0043);

  // Laminated edge seam, moulded foot seam, a plate on each readable side,
  // and the small inspection/asset sticker give the bench everyday scale.
  for (const sign of [-1, 1]) {
    decal(EDGE, 0, .4342, sign * .27255, 1.145, .0012, sign > 0 ? '+z' : '-z');
    sticker(PRINT, 0, .401, sign * .285, .44, .05, sign > 0 ? '+z' : '-z', [0, variant * 64, 512, 64]);
  }
  for (const x of [-.545, .545]) for (const z of [-.23, .23]) {
    decal(3, x, .039, z + (z > 0 ? .04255 : -.04255), .068, .0015, z > 0 ? '+z' : '-z');
  }
  sticker(PRINT, 0, .4455, .217, .43, .05375, 'up', [0, 192 + variant * 64, 512, 64]);
  sticker(PRINT, -.421, .4455, .217, .16, .02, 'up', [0, 448, 256, 64]);
  sticker(PRINT, .425, .4455, .217, .12, .03, 'up', [256, 448, 256, 64]);
  sticker(PRINT, -.545, .312, .2527, .035, .0175, '+z', [0, 384, 512, 64]);

  packAndFit(row);
  return {
    materials,
    textures: [await paintTexture([255, 255, 255], { seed: 327, size: 128, chips: 1 }), await labelAtlas()],
    bake: { strength: .12 },
  };
}
