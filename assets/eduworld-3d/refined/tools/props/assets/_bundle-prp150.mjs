// Public-service vehicles. The supplied originals are the authority for every
// component, vertex colour, and orientation, including the cab at negative Z.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const Q = { seg: 1, res: 20 };
const srgb = c => c.map(v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
const key = c => c.slice(0, 3).map(x => x.toFixed(5)).join(',');
const bounds = p => ({ min: [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k))) });
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = a => { const n = Math.hypot(...a); return a.map(x => x / n); };

function original(short) {
  const b = readFileSync(ORIGINALS + short + '.glb'), n = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + n)), bin = 28 + n, components = [];
  function values(i) {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], dim = { VEC3: 3, VEC4: 4, VEC2: 2, SCALAR: 1 }[a.type];
    const size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], off = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, t) => Array.from({ length: dim }, (_, k) => {
      const at = off + t * (v.byteStride || dim * size) + k * size;
      return a.componentType === 5126 ? b.readFloatLE(at) : a.componentType === 5123 ? b.readUInt16LE(at) : a.componentType === 5125 ? b.readUInt32LE(at) : b.readUInt8(at);
    }));
  }
  for (const prim of j.meshes[0].primitives) {
    const P = values(prim.attributes.POSITION), N = values(prim.attributes.NORMAL), C = values(prim.attributes.COLOR_0);
    const I = prim.indices === undefined ? P.map((_, i) => i) : values(prim.indices).flat();
    const parent = P.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { parent[root(a)] = root(b); }, seen = new Map();
    P.forEach((p, i) => { const s = p.map(x => x.toFixed(5)).join(','); if (seen.has(s)) join(i, seen.get(s)); else seen.set(s, i); });
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    P.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const ids of groups.values()) {
      const group = new Set(ids), tris = I.filter(i => group.has(i)), p = ids.flatMap(i => P[i]), bb = bounds(p);
      const center = bb.min.map((v, k) => (v + bb.max[k]) / 2), size = bb.min.map((v, k) => bb.max[k] - v);
      components.push({ ids, P, N, tris, color: C[ids[0]].slice(0, 3), primitive: prim.material, ...bb, center, size });
    }
  }
  return components;
}

// Weld the source triangles without changing any source surfaces or topology.
function copyComponent(c, material) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
  const axis = c.size[0] < c.size[2] * .2 ? 2 : 0;
  for (const id of c.tris) {
    const p = c.P[id], n = c.N[id], s = [...p, ...n].map(v => v.toFixed(6)).join(',');
    if (!seen.has(s)) {
      seen.set(s, positions.length / 3); positions.push(...p); normals.push(...n);
      uvs.push((p[axis] - c.min[axis]) / (c.size[axis] || 1), 1 - (p[1] - c.min[1]) / (c.size[1] || 1));
    }
    indices.push(seen.get(s));
  }
  const part = { material, positions, normals, uvs, indices, box: { min: c.min.slice(), max: c.max.slice() } };
  allParts().push(part); return part;
}

// Round ordinary boxes in their actual local frame; never replace a sloped cab
// with an axis-aligned cuboid. Thin hardware retains its original exact shape.
function softened(c, material) {
  if (c.ids.length !== 36 || Math.min(...c.size) < .035) return copyComponent(c, material);
  const axes = [];
  for (const i of c.ids) {
    let n = c.N[i].slice(); const nonzero = n.find(v => Math.abs(v) > .001); if (nonzero < 0) n = n.map(v => -v);
    if (!axes.some(a => Math.abs(dot(a, n)) > .999)) axes.push(n);
  }
  if (axes.length !== 3 || axes.some((a, i) => axes.some((b, k) => i !== k && Math.abs(dot(a, b)) > .002))) return bevelCab(c, material);
  const cross = [axes[0][1] * axes[1][2] - axes[0][2] * axes[1][1], axes[0][2] * axes[1][0] - axes[0][0] * axes[1][2], axes[0][0] * axes[1][1] - axes[0][1] * axes[1][0]];
  if (dot(cross, axes[2]) < 0) axes[2] = axes[2].map(v => -v);
  const dims = axes.map(a => { const p = c.ids.map(i => dot(c.P[i], a)); return Math.max(...p) - Math.min(...p); });
  const r = Math.min(.021, Math.min(...dims) * .20), part = roundedBox(material, 0, 0, 0, ...dims, r, Q);
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { part.positions[i + k] = c.center[k] + axes.reduce((s, a, j) => s + a[k] * p[j], 0); part.normals[i + k] = axes.reduce((s, a, j) => s + a[k] * n[j], 0); }
  }
  part.box = bounds(part.positions); return part;
}

function bevelCab(c, material) {
  const yz = new Map(); for (const i of c.ids) yz.set(c.P[i].slice(1).map(x => x.toFixed(5)).join(','), c.P[i].slice(1));
  if (yz.size !== 4 || new Set(c.ids.map(i => c.P[i][0].toFixed(5))).size !== 2) return copyComponent(c, material);
  const mid = [c.center[1], c.center[2]], poly = [...yz.values()].sort((a, b) => Math.atan2(a[1] - mid[1], a[0] - mid[0]) - Math.atan2(b[1] - mid[1], b[0] - mid[0]));
  const r = .018, outline = [];
  for (let i = 0; i < 4; i++) { const p = poly[i]; for (const next of [poly[(i + 3) % 4], poly[(i + 1) % 4]]) { const u = unit(next.map((v, k) => v - p[k])); outline.push(p.map((v, k) => v + u[k] * r)); } }
  const rings = [c.min[0], c.min[0] + r, c.max[0] - r, c.max[0]], pts = rings.map((x, i) => outline.map(p => [x, ...p.map((v, k) => i === 0 || i === 3 ? v + (mid[k] - v) / Math.hypot(...p.map((v, k) => v - mid[k])) * r : v)]));
  const positions = [], normals = [], uvs = [], indices = [];
  function tri(a, b, d, outward) {
    let ab = b.map((v, k) => v - a[k]), ad = d.map((v, k) => v - a[k]);
    let n = unit([ab[1] * ad[2] - ab[2] * ad[1], ab[2] * ad[0] - ab[0] * ad[2], ab[0] * ad[1] - ab[1] * ad[0]]);
    if (dot(n, outward) < 0) { [b, d] = [d, b]; n = n.map(x => -x); }
    const at = positions.length / 3; for (const p of [a, b, d]) { positions.push(...p); normals.push(...n); uvs.push(p[0], p[1]); } indices.push(at, at + 1, at + 2);
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8, a = pts[i][j], b = pts[i][k], d = pts[i + 1][j], e = pts[i + 1][k], out = [0, (a[1] + b[1]) / 2 - mid[0], (a[2] + b[2]) / 2 - mid[1]];
    tri(a, b, e, out); tri(a, e, d, out);
  }
  for (const i of [0, 3]) for (let j = 1; j < 7; j++) tri(pts[i][0], pts[i][j], pts[i][j + 1], [i === 0 ? -1 : 1, 0, 0]);
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) }; allParts().push(part); return part;
}

async function atlas() {
  const cells = [
    '<rect x="9" y="14" width="110" height="99" rx="10" fill="#f8f4e8" stroke="#5c708c" stroke-width="4"/><path d="M24 58h64l12 21H22zM48 35h14v25H48z" fill="#5c708c"/><circle cx="39" cy="81" r="9" fill="#56585c"/><circle cx="86" cy="81" r="9" fill="#56585c"/><text x="64" y="105" font-size="21">안전 견인</text>',
    '<rect x="5" y="8" width="118" height="112" rx="10" fill="#f8f4e8"/><path d="M64 16l21 9v23L64 62 43 48V25z" fill="#5c708c"/><path d="M64 25l4 9 10 1-8 7 2 10-8-5-9 5 2-10-7-7 10-1z" fill="#f0dea0"/><text x="64" y="88" font-size="27">경찰</text><text x="64" y="109" font-size="16">POLICE</text>',
    '<rect width="128" height="128" fill="#f0dea0"/><path d="M0 90l40-40m-8 78l64-64m-8 64l40-40" stroke="#56585c" stroke-width="20"/><text x="64" y="32" font-size="21">안전 제일</text>',
    '<rect x="4" y="24" width="120" height="80" rx="10" fill="#f8f4e8" stroke="#5c708c" stroke-width="4"/><text x="64" y="55" font-size="18">서울 01</text><text x="64" y="89" font-size="30">1500</text>',
    '<rect x="4" y="24" width="120" height="80" rx="10" fill="#f8f4e8" stroke="#5c708c" stroke-width="4"/><text x="64" y="55" font-size="18">서울 02</text><text x="64" y="89" font-size="30">1120</text>',
    '<rect width="128" height="128" rx="9" fill="#56585c"/>' + Array.from({ length: 6 }, (_, i) => `<rect x="9" y="${10 + 20 * i}" width="110" height="7" rx="3" fill="#9cabb1"/>`).join(''),
    '<rect width="128" height="128" fill="#9cabb1"/>' + Array.from({ length: 36 }, (_, i) => `<path d="M${i % 6 * 24 - 6} ${Math.floor(i / 6) * 24 + 4}l9 9" stroke="#c5cbd0" stroke-width="4"/>`).join(''),
    '<rect width="128" height="128" fill="#f0dea0"/><path d="M-64 128L64 0M0 128L128 0M64 128L192 0" stroke="#56585c" stroke-width="25"/>',
    '<rect x="2" y="3" width="124" height="122" rx="8" fill="#f8f4e8" stroke="#9cabb1" stroke-width="5"/><circle cx="39" cy="43" r="24" fill="#5c708c"/><circle cx="39" cy="43" r="19" fill="#f8f4e8"/><path d="M39 43l10-12" stroke="#56585c" stroke-width="4"/><circle cx="92" cy="37" r="8" fill="#ce9678"/><circle cx="92" cy="68" r="8" fill="#78b2b0"/><text x="64" y="108" font-size="19">유압 조작</text>',
    '<rect x="6" y="10" width="116" height="108" rx="10" fill="#f8f4e8"/><text x="64" y="65" font-size="47">112</text><text x="64" y="99" font-size="20">안전 수송</text>',
    '<rect x="5" y="18" width="118" height="92" rx="8" fill="#f8f4e8" stroke="#9cabb1" stroke-width="3"/><path d="M44 51h40v28H44zM54 51v-9h20v9" stroke="#5c708c" stroke-width="6" fill="none"/><text x="64" y="100" font-size="20">장비함</text>',
    '<rect x="3" y="8" width="122" height="112" rx="8" fill="#f8f4e8" stroke="#9cabb1" stroke-width="3"/><path d="M52 51V37a12 12 0 0124 0v14M46 51h36v29H46z" stroke="#5c708c" stroke-width="6" fill="none"/><text x="64" y="105" font-size="16">문 잠금 확인</text>',
    '<rect width="128" height="128" fill="#dacfb5"/><circle cx="64" cy="64" r="46" fill="#9cabb1"/><circle cx="64" cy="64" r="32" fill="#c5cbd0"/><path d="M47 64h34M64 47v34" stroke="#5c708c" stroke-width="9"/>',
    '<rect width="128" height="128" fill="#d4a099"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M4 ${8 + i * 14}h120" stroke="#b87972" stroke-width="3"/>`).join(''),
    '<rect width="128" height="128" fill="#ffefd0"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M${8 + i * 16} 8v112" stroke="#e9d5a4" stroke-width="3"/>`).join(''),
    '<rect width="128" height="128" fill="#56585c"/><path d="M15 18l30 30-30 30m50-60l30 30-30 30M15 83l30 30m20-30l30 30" fill="none" stroke="#68747b" stroke-width="6"/>',
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g text-anchor="middle" font-family="WenQuanYi Zen Hei" fill="#5c708c">${cells.map((s, i) => `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})">${s}</g>`).join('')}</g></svg>`, 512, 512);
}

export default async function make(row) {
  const cs = original(row.short), tow = row.short.includes('tow-truck'), variant = +row.short.match(/-(00\d)-v1$/)[1];
  const body = cs.find(c => c.primitive === 0 && c.ids.length === 36 && c.size[0] > 1 && c.min[1] > .35);
  const tire = cs[0], metal = cs.find(c => c.primitive === 1 && c.ids.length === 120), glass = cs.find(c => c.primitive === 2 && c.ids.length === 6);
  const wood = tow ? cs.find(c => c.primitive === 0 && c.color[0] > .59 && c.color[0] < .62) : null;
  const textures = [await paintTexture(srgb(body.color), { size: 128, chips: 1, seed: 150 }), await metalTexture(srgb(metal.color), { size: 64 }), await atlas(), await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="rgb(${srgb(glass.color).join(',')})"/><path d="M-30 102L102-30M8 148L148 8" stroke="#f8f4e8" stroke-opacity=".22" stroke-width="8"/></svg>`, 128, 128), await paintTexture(srgb(tire.color), { size: 64, chips: 1, seed: 151 })];
  if (wood) textures.push(await woodTexture({ base: srgb(wood.color), grain: WOODS.oak.grain }, { size: 128, seed: 150, marks: true }));
  const materials = [], indices = new Map();
  for (const c of cs) if (!indices.has(key(c.color))) {
    const k = key(c.color); let texture;
    if (k === key(body.color)) texture = 0;
    else if (k === key(metal.color)) texture = 1;
    else if (k === key(glass.color)) texture = 3;
    else if (k === key(tire.color)) texture = 4;
    else if (wood && k === key(wood.color)) texture = 5;
    indices.set(k, materials.length); materials.push({ name: `Original-${k}`, ...(texture === undefined ? { color: [...c.color, 1] } : { texture }) });
  }
  const BODY = indices.get(key(body.color)), METAL = indices.get(key(metal.color)), RUBBER = indices.get(key(tire.color));
  const IVORY = indices.get(key(cs.find(c => c.color[0] > .85 && c.color[0] < .86).color));
  const ATLAS = materials.push({ name: 'Shared Korean service labels and hardware', texture: 2 }) - 1;
  const DARK = materials.push({ name: 'Matte rubber seals', color: [...PALETTE.charcoal.map(x => x / 255 * .5), 1] }) - 1;
  const JOINT = materials.push({ name: 'Warm recessed wood joints', color: [...(wood ? wood.color.map(x => x * .61) : PALETTE.charcoal.map(x => x / 255)), 1] }) - 1;
  const partsByComponent = new Map();
  for (const c of cs) {
    const part = softened(c, indices.get(key(c.color))); partsByComponent.set(c, part);
    if (wood && key(c.color) === key(wood.color)) part.uvs = part.positions.flatMap((_, i) => i % 3 ? [] : [part.positions[i + 2] / 1.4, part.positions[i] / 1.4]);
    // Original cargo and ivory cap are coplanar: separate only the cap surface.
    if (!tow && indices.get(key(c.color)) === IVORY && c.center[1] > 1.65 && c.size[0] > 1) transform(part, { move: [0, .0025, 0] });
  }
  function sticker(tile, x, y, z, w, h, face) {
    const p = decal(ATLAS, x, y, z, w, h, face), col = tile % 4, r = Math.floor(tile / 4), pad = .004;
    p.uvs = p.uvs.map((v, i) => (i % 2 ? r : col) / 4 + pad + v * (.25 - 2 * pad)); return p;
  }
  const rb = (m, x, y, z, w, h, d, r = .008) => roundedBox(m, x, y, z, w, h, d, r, Q);
  const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
  const bolt = (x, y, z, axis = 'x', radius = .012) => cylinder(METAL, x, y, z, radius, .007, { axis, seg: 6, res: 20 });
  function tieRing(x, y, z) {
    const positions = [], normals = [], uvs = [], indices = [], count = 10, radius = .025, wire = .005;
    for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) {
      const a = i / count * Math.PI * 2, b = k / 4 * Math.PI * 2, r = radius + Math.cos(b) * wire;
      positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + Math.sin(b) * wire);
      normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)); uvs.push(i / count, k / 4);
      const j = i * 4 + k, next = (i + 1) % count * 4 + k, j1 = i * 4 + (k + 1) % 4, n1 = (i + 1) % count * 4 + (k + 1) % 4;
      indices.push(j, next, n1, j, n1, j1);
    }
    allParts().push({ material: METAL, positions, normals, uvs, indices, box: bounds(positions) });
  }
  const cab = cs.find(c => c.primitive === 0 && c.ids.length === 36 && c.size[1] > .6 && c.min[2] < 0), lower = body;
  const frontZ = Math.min(...cs.map(c => c.min[2]));
  sticker(5, 0, lower.center[1] + .01, lower.min[2] - .001, .42, .095, '-z');
  sticker(tow ? 3 : 4, 0, lower.min[1] + .07, frontZ + .001, .27, .10, '-z');
  // Door perimeter, quarter-light division, mirror glass, and key-cylinder.
  for (const sign of [-1, 1]) {
    const x = sign * (lower.size[0] / 2 + .001), z0 = cab.min[2] + .13, z1 = cab.max[2] - .035, y = lower.center[1];
    bx(METAL, x, y, z1, .005, lower.size[1] * .73, .009);
    bx(METAL, x, lower.min[1] + .03, (z0 + z1) / 2, .005, .009, z1 - z0);
    const mirror = cs.find(c => c.primitive === 0 && c.ids.length === 36 && c.size[0] > .10 && c.size[0] < .12 && c.center[0] * sign > .5);
    if (mirror) { rb(METAL, mirror.center[0], mirror.center[1], mirror.max[2] + .001, .073, .049, .004, .002); }
    bolt(sign * (cab.size[0] / 2 + .023), lower.center[1] + .065, cab.center[2] + .09, 'x', .009);
  }
  // Two wipers lie on the source windshield slope rather than hovering upright.
  const windshield = cs.find(c => c.primitive === 2 && c.ids.length === 6 && c.size[0] > .7 && c.min[2] < cab.center[2]);
  if (windshield) {
    const slope = (windshield.max[2] - windshield.min[2]) / windshield.size[1], yy = windshield.min[1] + .075;
    for (const sign of [-1, 1]) { const p = bx(DARK, sign * .22, yy, windshield.min[2] + slope * .075 - .004, .29, .012, .012); transform(p, { rotZ: sign * 8, about: [sign * .22, yy, windshield.min[2] + slope * .075 - .004] }); }
  }
  // Original spoked wheels remain; little hexagonal lug nuts and tread marks
  // make their scale and their serviceable construction legible.
  for (const c of cs.filter(c => key(c.color) === key(tire.color))) {
    const s = Math.sign(c.center[0]), x = s * (tow ? .673 : .638);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; bolt(x, c.center[1] + Math.cos(a) * .064, c.center[2] + Math.sin(a) * .064, 'x', .009); }
    for (let i = -2; i <= 2; i++) { const angle = i * .24, y = c.center[1] + Math.cos(angle) * c.size[1] / 2, z = c.center[2] + Math.sin(angle) * c.size[2] / 2; const p = bx(DARK, c.center[0], y - .003, z, .095, .005, .009); transform(p, { rotX: -angle * 180 / Math.PI, about: [c.center[0], y, z] }); }
  }
  const rearBumper = cs.find(c => c.primitive === 1 && c.ids.length === 36 && c.size[0] > .9 && c.center[2] > 0);
  sticker(tow ? 3 : 4, 0, rearBumper.center[1], rearBumper.max[2] + .001, .25, .078, '+z');
  if (tow) {
    const bed = wood, by = bed.max[1], z0 = bed.min[2], z1 = bed.max[2], length = bed.size[2];
    // Plank seams, edge protectors, and recessed deck fasteners.
    for (const x of [-.39, -.195, 0, .195, .39]) bx(JOINT, x, by + .001, bed.center[2], .003, .002, length - .05);
    for (const s of [-1, 1]) {
      rb(METAL, s * .575, by + .009, bed.center[2], .018, .025, length - .018, .004);
      for (const z of [z0 + .12, z1 - .15]) {
        rb(METAL, s * .47, by + .006, z, .09, .012, .09, .005);
        sticker(12, s * .47, by + .0125, z, .049, .049, 'up');
        tieRing(s * .47, by + .036, z);
      }
      // A pair of small rubber wheel chocks stows within the flatbed outline.
      rb(RUBBER, s * .365, by + .031, z1 - .31, .082, .062, .13, .014);
      sticker(7, s * .365, by + .0625, z1 - .31, .066, .098, 'up');
    }
    // A compact electric winch with end cheeks, cable windings and controls.
    const wz = z0 + .37;
    rb(BODY, -.30, by + .085, wz, .22, .17, .22, .014);
    sticker(8, -.413, by + .09, wz, .17, .135, '-x');
    cylinder(METAL, 0, by + .12, wz, .07, .27, { axis: 'x', seg: 12, res: 20 });
    for (const s of [-1, 1]) cylinder(METAL, s * .145, by + .12, wz, .093, .018, { axis: 'x', seg: 12, res: 20 });
    for (let i = -3; i <= 3; i++) bx(DARK, i * .032, by + .184, wz, .011, .006, .055);
    const boom = cs.filter(c => c.primitive === 1 && key(c.color) === key(body.color)).sort((a, b) => b.center[2] - a.center[2])[0];
    if (boom) {
      for (const s of [-1, 1]) {
        const yy = boom.center[1], zz = boom.center[2], p = sticker(7, s * .071, yy, zz, .32, .064, s > 0 ? '+x' : '-x');
        transform(p, { rotX: 8, about: [s * .071, yy, zz] });
      }
    }
    for (const s of [-1, 1]) { bolt(s * .097, 1.412, .342, 'x', .031); sticker(0, s * (lower.size[0] / 2 + .002), lower.center[1] + .035, cab.center[2] + .04, .28, .17, s > 0 ? '+x' : '-x'); }
    // Rubber-capped towing stabilisers and a secure, labelled equipment locker.
    for (const s of [-1, 1]) rb(DARK, s * .43, .455, .36, .095, .034, .095, .009);
    const hook = cs.filter(c => c.primitive === 1 && c.center[2] > z1 && c.ids.length > 100).sort((a, b) => b.max[2] - a.max[2])[0];
    if (hook) {
      const latch = rb(METAL, .005, hook.min[1] + .12, hook.max[2] - .075, .014, .10, .012, .004);
      transform(latch, { rotX: -20, about: [.005, hook.min[1] + .12, hook.max[2] - .075] });
    }
    rb(BODY, .33, by + .083, z0 + .31, .25, .166, .34, .012);
    sticker(10, .457, by + .09, z0 + .31, .23, .12, '+x');
    rb(METAL, .462, by + .092, z0 + .30, .015, .025, .09, .004);
    if (variant > 1) {
      // Longer catalogue variants get a second restrained set of tie-downs.
      for (const s of [-1, 1]) sticker(12, s * .47, by + .002, bed.center[2], .04, .04, 'up');
    }
  } else {
    const cargo = cs.find(c => c.primitive === 0 && key(c.color) === key(body.color) && c.size[1] > 1), rear = cargo.max[2] + .022;
    const AMBER = indices.get(key(cs.find(c => c.primitive === 2 && c.color[0] > .99 && c.color[1] < .9).color));
    for (const s of [-1, 1]) {
      sticker(1, s * .571, .965, .56, .42, .26, s > 0 ? '+x' : '-x');
      sticker(9, s * .571, .965, cargo.max[2] - .23, .29, .25, s > 0 ? '+x' : '-x');
      rb(METAL, s * .573, 1.095, .27, .025, .025, .16, .006);
      rb(METAL, s * .576, .475, .35, .075, .05, .46, .008);
      sticker(6, s * .578, .501, .35, .065, .41, 'up');
      // Door hinges and clasp are independent of the original locking bars.
      for (const y of [.79, 1.46]) { rb(METAL, s * .455, y, rear, .105, .033, .022, .005); bolt(s * .484, y, rear + .014, 'z', .009); }
      rb(IVORY, s * .245, 1.04, rear + .01, .10, .058, .022, .007);
      rb(METAL, s * .245, 1.04, rear + .026, .071, .014, .012, .004);
      rb(DARK, s * .22, 1.761, -.35, .078, .052, .09, .008);
      sticker(7, s * .39, .684, rear + .001, .15, .038, '+z');
      rb(AMBER, s * .574, .703, cargo.max[2] - .11, .015, .033, .068, .005);
      for (const y of [.96, 1.13]) rb(METAL, s * .242, y, rear + .012, .055, .022, .018, .005);
    }
    sticker(11, 0, 1.36, rear + .001, .28, .21, '+z');
    // Clear lens ribs on the red/blue light bar, and roof inspection ventilator.
    for (const x of [-.26, -.21, -.16, .12, .17, .22, .27]) bx(IVORY, x, 1.899, -.421, .005, .035, .002);
    rb(IVORY, .27, cargo.max[1] + .014, cargo.max[2] - .28, .21, .028, .29, .012);
    for (let i = -2; i <= 2; i++) bx(METAL, .27, cargo.max[1] + .029, cargo.max[2] - .28 + i * .038, .14, .003, .008);
  }
  // Exact catalogue extents, floor at zero, centered X/Z. Source modelling has
  // submillimetre rounding; normalisation includes all added geometry and UVs.
  const ps = allParts(), bb = bounds(ps.flatMap(p => p.positions)), target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (bb.max[k] - bb.min[k]));
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? bb.min[k] : (bb.max[k] + bb.min[k]) / 2)) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])); for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  // A slanted cab cannot occlude as its full rectangular AABB: that would
  // engulf the windshield. Use its enclosed roof-width core for the AO rays.
  const cabPart = partsByComponent.get(cab), topCorners = cab.ids.map(i => cab.P[i]).filter(p => Math.abs(p[1] - cab.max[1]) < .0001);
  if (cabPart && topCorners.length) {
    const zmin = Math.min(...topCorners.map(p => p[2])), zmax = Math.max(...topCorners.map(p => p[2]));
    cabPart.box.min[2] = (zmin - (bb.max[2] + bb.min[2]) / 2) * scale[2];
    cabPart.box.max[2] = (zmax - (bb.max[2] + bb.min[2]) / 2) * scale[2];
  }
  return { materials, textures, bake: { strength: .28, far: .21 } };
}
