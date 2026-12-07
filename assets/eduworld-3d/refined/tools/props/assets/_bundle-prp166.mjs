// Construction equipment: retain each source's individual geometry and linear vertex palette.
// In particular the blade/cab end remains -z, as it is in these six library originals.
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { glb, components, ORIGINALS } from './_bundle-prp166-inspect.mjs';

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const key = a => a.map(v => v.toFixed(5)).join(',');
const center = g => mul(add(g.min, g.max), .5);
const dims = g => sub(g.max, g.min);
const rgb = c => c.slice(0, 3).map(v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)));

function bounds(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  return p;
}
function mesh(material) { return { material, positions: [], normals: [], uvs: [], indices: [] }; }
function face(p, vertices, normals, uv) {
  const n = Array.isArray(normals[0]) ? normals : vertices.map(() => normals), base = p.positions.length / 3;
  vertices.forEach((v, i) => { p.positions.push(...v); p.normals.push(...n[i]); p.uvs.push(...(uv?.[i] || [v[0] + v[2] * .37, v[1] + v[2] * .23])); });
  for (let i = 1; i < vertices.length - 1; i++) {
    const reverse = dot(cross(sub(vertices[i], vertices[0]), sub(vertices[i + 1], vertices[0])), n[0]) < 0;
    p.indices.push(base, base + (reverse ? i + 1 : i), base + (reverse ? i : i + 1));
  }
}
function polygon(g) {
  const verts = new Map();
  for (let i = 0; i < g.positions.length; i += 3) { const v = g.positions.slice(i, i + 3); verts.set(key(v), v); }
  const v = [...verts.values()], n = unit(g.normals.slice(0, 3)), c = mul(v.reduce(add, [0, 0, 0]), 1 / v.length);
  const u = unit(sub(v[0], c)), up = cross(n, u);
  return v.sort((a, b) => Math.atan2(dot(sub(a, c), up), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), up), dot(sub(b, c), u)));
}

// Bevel the original hexahedra in place, including the tilted boom and sloping cab.
// No box replacement of the distinctive track, wheel, hydraulic, or hook shapes.
function bevel(g, material) {
  if (g.positions.length !== 108) return null;
  const verts = new Map(), faces = new Map();
  for (let i = 0; i < g.positions.length; i += 3) {
    const v = g.positions.slice(i, i + 3), n = g.normals.slice(i, i + 3), vk = key(v), nk = key(n);
    verts.set(vk, v);
    if (!faces.has(nk)) faces.set(nk, { n, v: new Set() });
    faces.get(nk).v.add(vk);
  }
  if (verts.size !== 8 || faces.size !== 6 || [...faces.values()].some(f => f.v.size !== 4)) return null;
  const size = dims(g), radius = Math.min(.018, Math.min(...size) * .16), p = mesh(material), edgeMap = new Map(), corners = new Map();
  for (const f of faces.values()) {
    const points = [...f.v].map(k => verts.get(k)), c = mul(points.reduce(add, [0, 0, 0]), .25), u = unit(sub(points[0], c)), up = cross(f.n, u);
    points.sort((a, b) => Math.atan2(dot(sub(a, c), up), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), up), dot(sub(b, c), u)));
    const inset = points.map((v, i) => add(v, mul(add(unit(sub(points[(i + 3) % 4], v)), unit(sub(points[(i + 1) % 4], v))), radius)));
    face(p, inset, f.n);
    for (let i = 0; i < 4; i++) {
      const k = key(points[i]), k2 = key(points[(i + 1) % 4]), ek = [k, k2].sort().join('/');
      if (!edgeMap.has(ek)) edgeMap.set(ek, []);
      edgeMap.get(ek).push({ n: f.n, points: new Map([[k, inset[i]], [k2, inset[(i + 1) % 4]]]) });
      if (!corners.has(k)) corners.set(k, []);
      corners.get(k).push({ point: inset[i], n: f.n });
    }
  }
  for (const pair of edgeMap.values()) {
    if (pair.length !== 2) return null;
    const [a, b] = pair, [k0, k1] = [...a.points.keys()];
    face(p, [a.points.get(k0), a.points.get(k1), b.points.get(k1), b.points.get(k0)], [a.n, a.n, b.n, b.n]);
  }
  for (const corner of corners.values()) face(p, corner.map(c => c.point), corner.map(c => c.n));
  allParts().push(bounds(p));
  return p;
}
function retain(g, material, glass = false, wood = false) {
  const p = mesh(material), seen = new Map(), span = dims(g);
  for (let i = 0; i < g.positions.length; i += 3) {
    const v = g.positions.slice(i, i + 3), n = g.normals.slice(i, i + 3), k = key(v) + '/' + key(n);
    if (!seen.has(k)) {
      seen.set(k, p.positions.length / 3); p.positions.push(...v); p.normals.push(...n);
      let u, t;
      if (glass) {
        u = (Math.abs(n[0]) > .5 ? v[2] - g.min[2] : v[0] - g.min[0]) / (Math.abs(n[0]) > .5 ? span[2] : span[0]);
        t = 1 - (v[1] - g.min[1]) / span[1];
      } else if (wood) { u = v[2] * 1.7; t = v[0] * 1.4; }
      else { u = Math.abs(n[0]) > .5 ? v[2] : v[0]; t = Math.abs(n[1]) > .5 ? v[2] : v[1]; }
      p.uvs.push(u, t);
    }
    p.indices.push(seen.get(k));
  }
  if (glass) p.decal = true;
  allParts().push(bounds(p));
  return p;
}
function pipe(material, a, b, radius = .006, segments = 6) {
  const dir = unit(sub(b, a)), u = unit(cross(dir, Math.abs(dir[0]) < .8 ? [1, 0, 0] : [0, 0, 1])), v = cross(dir, u), p = mesh(material);
  for (const end of [a, b]) for (let i = 0; i < segments; i++) {
    const angle = i / segments * Math.PI * 2, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    p.positions.push(...add(end, mul(n, radius))); p.normals.push(...n); p.uvs.push(i / segments, end === a ? 0 : 1);
  }
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    p.indices.push(i, j, j + segments, i, j + segments, i + segments);
  }
  allParts().push(bounds(p)); return p;
}
function sticker(material, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [cx, cy, cw = 1, ch = 1] = cell;
  p.uvs = p.uvs.map((v, i) => (i % 2 ? cy + .02 + v * (ch - .04) : cx + .02 + v * (cw - .04)) / 4);
  return p;
}
async function textures() {
  const colour = c => `rgb(${c.join(',')})`, ivory = colour(PALETTE.ivory), ink = colour(PALETTE.navy), warm = colour(PALETTE.butter);
  const cell = (x, y, content, bg = ivory) => `<g transform="translate(${128 * x} ${128 * y})"><rect width="128" height="128" fill="${bg}"/>${content}</g>`;
  const text = (value, size = 24, y = 72, fill = ink) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` +
    cell(0, 0, '<path d="M-40 128L24 0H54L-10 128M20 128L84 0H114L50 128M80 128L144 0H174L110 128" fill="#596774"/>', warm) +
    cell(1, 0, text('안전 제일', 24, 64) + text('천천히 · 조심', 14, 93) + '<path d="M10 15H118M10 112H118" stroke="#a7b28e" stroke-width="5"/>') +
    cell(2, 0, text('작업 중', 27, 65) + text('가까이 오지 않기', 12, 93)) +
    cell(3, 0, text('장비 점검', 21, 40) + text('✓ 오일  ✓ 브레이크', 11, 70) + text('매일 확인해요', 13, 99)) +
    cell(0, 1, '<rect x="7" y="9" width="114" height="110" rx="9" fill="#596d78"/>' + Array.from({ length: 7 }, (_, i) => `<path d="M18 ${22 + i * 14}H110" stroke="#b9c3bf" stroke-width="4"/>`).join('')) +
    cell(1, 1, '<circle cx="64" cy="64" r="51" fill="#a8b6b8" stroke="#778590" stroke-width="5"/><circle cx="64" cy="64" r="18" fill="#75838a"/>' + Array.from({ length: 6 }, (_, i) => `<circle cx="${64 + 35 * Math.cos(i * Math.PI / 3)}" cy="${64 + 35 * Math.sin(i * Math.PI / 3)}" r="5" fill="#596c7a"/>`).join(''), '#a8b6b8') +
    cell(2, 1, '<circle cx="64" cy="64" r="45" fill="#b8b7aa" stroke="#687e89" stroke-width="7"/><path d="M40 64H88M64 40V88" stroke="#687e89" stroke-width="5"/>') +
    cell(3, 1, text('정격 3 t', 24, 48) + text('수평 확인', 18, 85)) +
    cell(0, 2, text('건설 01', 24, 54) + text('안전 운전', 18, 86)) +
    cell(1, 2, text('급유', 28, 53) + '<path d="M46 100V72H80V100M78 73L91 84V99" fill="none" stroke="#667e89" stroke-width="5"/>') +
    cell(2, 2, '<rect x="8" y="8" width="112" height="112" rx="9" fill="#bcc9c9"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M15 ${20 + i * 13}L112 ${12 + i * 13}" stroke="#ecede0" stroke-width="3"/>`).join('')) +
    cell(3, 2, '<rect x="13" y="12" width="102" height="103" rx="8" fill="#5b6e7b"/><circle cx="41" cy="44" r="19" fill="#d7e5de"/><path d="M41 44L50 32" stroke="#c88a7b" stroke-width="4"/><circle cx="86" cy="44" r="14" fill="#e5dbc3"/><path d="M24 87H104M24 101H82" stroke="#e0e7df" stroke-width="5"/>') +
    cell(0, 3, text('고정', 26, 58) + text('잠금 확인', 17, 88)) +
    cell(1, 3, text('불도저', 25, 50) + text('힘차게 · 안전하게', 12, 85)) +
    cell(2, 3, text('인양', 27, 53) + text('주변을 살펴요', 15, 87)) +
    cell(3, 3, '<path d="M18 64H110M64 18V110" stroke="#6a7d88" stroke-width="9"/><circle cx="64" cy="64" r="16" fill="#b5b6aa"/>') + '</svg>';
  return [
    await paintTexture([255, 255, 255], { size: 128, seed: 166, chips: .998, under: PALETTE.ivory }),
    await metalTexture([255, 255, 255], { size: 128, seed: 167 }),
    await woodTexture({ base: [255, 255, 255], grain: .045 }, { size: 128, seed: 168, marks: false }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fcfcfc"/><path d="M8 128L85 0H98L21 128M60 128L128 16V25L69 128" fill="#fff"/></svg>', 128, 128),
    await drawing(atlas, 512, 512),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fafafa"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 20 - 16}L64 ${i * 20 + 4}L128 ${i * 20 - 16}" fill="none" stroke="#dfe3e3" stroke-width="3"/>`).join('') + '</svg>', 128, 128),
  ];
}

function finish(row) {
  const parts = allParts();
  // Share face/bevel endpoints and cylinder cap centres without changing the surface.
  for (const p of parts) {
    const seen = new Map(), pos = [], norm = [], uv = [], index = [], remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const v = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), t = p.uvs.slice(i * 2, i * 2 + 2), k = [...v, ...n, ...t].map(x => x.toFixed(6)).join('/');
      if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(...v); norm.push(...n); uv.push(...t); }
      remap[i] = seen.get(k);
    }
    for (const i of p.indices) index.push(remap[i]);
    p.positions = pos; p.normals = norm; p.uvs = uv; p.indices = index;
  }
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k))))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const scale = [row.w, row.h, row.d].map((s, k) => s / (max[k] - min[k])), origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - origin[i % 3]) * scale[i % 3];
    for (let i = 0; i < p.normals.length; i += 3) { const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])); p.normals.splice(i, 3, ...n); }
    bounds(p);
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds bundle budget`);
}

export default async function make(row) {
  const original = glb(`${ORIGINALS}/${row.short}.glb`), source = components(original), crane = row.short.includes('mobile-crane'), materials = [], matMap = new Map();
  const material = (name, color, texture = 0) => {
    const k = `${key(color)}/${texture}`;
    if (!matMap.has(k)) { matMap.set(k, materials.length); materials.push({ name, color: [...color.slice(0, 3), 1], texture }); }
    return matMap.get(k);
  };
  const cab = source.find(g => g.material === 0 && g.positions.length === 108 && dims(g)[1] > .6 && dims(g)[0] > .5);
  const bodyColor = cab.color, BODY = material('Original variant paint', bodyColor), STEEL = material('Original blue-grey metal', source.find(g => g.material === 1 && g.color[0] > .3 && g.color[0] < .4).color, 1);
  const INK = material('Original dark hardware', source.find(g => g.material === 1 && g.color[0] < .05).color, 1), IVORY = material('Original ivory fittings', source.find(g => g.material === 0 && g.color[0] > .8).color, 0);
  const SEAM = material('Paint in panel joints', bodyColor.map((v, i) => i < 3 ? v * .72 : v));
  const LABEL = materials.length; materials.push({ name: 'Shared Korean equipment atlas', texture: 4 });
  const panes = [];
  for (const g of source) {
    const isGlass = g.material === 2 && g.color[2] > .8 && g.color[0] > .5 && g.positions.length <= 18;
    const isWood = crane && g.material === 0 && g.color[0] > .59 && g.color[0] < .62;
    const isTyre = g.material === 0 && g.color[0] < .15 && (dims(g)[1] > .2 || dims(g)[1] < .05);
    const texture = isGlass ? 3 : isWood ? 2 : isTyre ? 5 : g.material === 1 ? 1 : 0;
    // The kit uses an AABB for its bake: the sloping cab's box encloses the glass.
    // Compensate that uniform false occlusion, keeping the source cyan channel ratios.
    const color = isGlass ? g.color.map((v, i) => i < 3 ? v / .86 : v) : g.color;
    const mi = material(isGlass ? 'Original opaque blue glass, slope bake compensated' : isWood ? 'Original warm tan deck' : `Source ${g.material} colour ${rgb(g.color).join('-')}`, color, texture);
    if (isGlass) { retain(g, mi, true); panes.push(g); }
    else if (isWood) retain(g, mi, false, true);
    else if (!bevel(g, mi)) retain(g, mi);
  }
  const little = (m, x, y, z, w, h, d, r = .005) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const bolt = (x, y, z, axis = 'x', radius = .014) => cylinder(STEEL, x, y, z, radius, .008, { axis, seg: 6, res: 10 });
  const [cabW, cabH, cabD] = dims(cab), [cabX, cabY, cabZ] = center(cab), cabBottom = crane ? .4585 : .46, baseSide = crane ? .6 : .375;

  // Soft rubber window gaskets, individual reflections and a working windscreen wiper.
  for (const pane of panes) {
    const points = polygon(pane), n = unit(pane.normals.slice(0, 3));
    for (let i = 0; i < points.length; i++) pipe(SEAM, add(points[i], mul(n, .002)), add(points[(i + 1) % points.length], mul(n, .002)), .005, 5);
    if (n[2] < -.6) {
      const c = center(pane), zAt = y => pane.min[2] + (y - pane.min[1]) / (pane.max[1] - pane.min[1]) * (pane.max[2] - pane.min[2]);
      const a = [c[0] - cabW * .12, pane.min[1] + .04, zAt(pane.min[1] + .04) - .009], b = [c[0] + cabW * .1, pane.min[1] + .21, zAt(pane.min[1] + .21) - .009];
      pipe(INK, a, b, .007); pipe(INK, add(b, [-.10, -.025, 0]), add(b, [.085, .02, 0]), .009);
    }
  }
  for (const side of [-1, 1]) {
    // Door seam, small hinge pins, silver handle mounts and a non-slip access step.
    const x = side * (baseSide + .004), z0 = cabZ - cabD * .36, z1 = cabZ + cabD * .36;
    for (const z of [z0, z1]) pipe(SEAM, [x, cabBottom + .035, z], [x, .742, z], .0035, 4);
    pipe(SEAM, [x, cabBottom + .035, z0], [x, cabBottom + .035, z1], .0035, 4);
    for (const y of [.51, .69]) cylinder(STEEL, x + side * .006, y, z1, .012, .058, { axis: 'y', seg: 6, res: 10 });
    little(STEEL, side * (baseSide + .027), cabBottom - .009, cabZ + .12, .15, .035, .37);
    sticker(LABEL, [2, 2], side * (baseSide + .104), cabBottom + .01, cabZ + .12, .30, .05, side > 0 ? '+x' : '-x');
    sticker(LABEL, [0, 2], side * (baseSide + .009), .594, cabZ - .14, crane ? .29 : .24, .105, side > 0 ? '+x' : '-x');
    // Mirror face remains on the same little original coloured casing.
    const mirror = source.find(g => g.material === 0 && g.color[0] === bodyColor[0] && dims(g)[0] < .12 && Math.sign(center(g)[0]) === side);
    if (mirror) { const c = center(mirror); little(STEEL, c[0], c[1], mirror.max[2] + .002, .075, .05, .006, .002); }
  }

  if (!crane) {
    const track = source.find(g => g.material === 0 && g.positions.length === 252), trackMin = track.min[2], trackMax = track.max[2], trackX = Math.abs(center(track)[0]);
    for (const side of [-1, 1]) {
      // Each upper track shoe has a narrow grouser and a pin on the exposed side.
      const count = row.short.includes('-003-') ? 15 : row.short.includes('-002-') ? 14 : 13;
      for (let i = 0; i < count; i++) {
        const z = trackMin + .19 + (trackMax - trackMin - .38) * i / (count - 1);
        box(STEEL, side * trackX, .402, z, .245, .012, .025);
        bolt(side * .634, .355, z, 'x', .009);
      }
      // Wrap shoes directly onto the source end planes, including its angled noses.
      const ends = new Map();
      for (let i = 0; i < track.positions.length; i += 3) {
        const n = track.normals.slice(i, i + 3), v = track.positions.slice(i, i + 3);
        if (Math.abs(n[0]) > .01 || Math.abs(n[2]) < .2) continue;
        const k = key(n);
        if (!ends.has(k)) ends.set(k, { n, yz: new Map() });
        ends.get(k).yz.set(key([v[1], v[2]]), [v[1], v[2]]);
      }
      for (const { n, yz } of ends.values()) {
        const [a, b] = [...yz.values()];
        if (!b) continue;
        for (const t of [.2, .5, .8]) {
          const y = a[0] + (b[0] - a[0]) * t + n[1] * .003, z = a[1] + (b[1] - a[1]) * t + n[2] * .003;
          pipe(STEEL, [side * trackX - .112, y, z], [side * trackX + .112, y, z], .008, 5);
        }
      }
      const wheels = source.filter(g => g.material === 1 && g.positions.length === 432 && Math.sign(center(g)[0]) === side);
      for (const wheel of wheels) {
        const c = center(wheel);
        cylinder(STEEL, side * .650, c[1], c[2], .050, .012, { axis: 'x', seg: 10, res: 10 });
        sticker(LABEL, [1, 1], side * .657, c[1], c[2], .087, .087, side > 0 ? '+x' : '-x');
      }
    }
    const blade = source.find(g => g.material === 0 && dims(g)[0] > 1.5), bladeZ = blade.min[2];
    // Rolled upper lip and three stiffeners on the inside of the existing blade.
    cylinder(BODY, 0, blade.max[1] - .014, blade.max[2] - .022, .014, row.w - .045, { axis: 'x', seg: 8, res: 10 });
    for (const x of [-.49, 0, .49]) {
      little(BODY, x, .37, blade.max[2] + .012, .034, .43, .032, .008);
      for (const y of [.19, .54]) bolt(x, y, blade.max[2] + .032, 'z', .012);
    }
    // Blade keeps its full original paint; only the thin cutting edge is metal.
    little(STEEL, 0, .09, bladeZ - .004, row.w - .05, .028, .018, .004);
    for (const x of [-.67, -.34, 0, .34, .67]) bolt(x, .092, bladeZ - .018, 'z', .014);
    for (const side of [-1, 1]) {
      bolt(side * .735, .58, bladeZ - .005, 'z', .012);
      // Two restrained rubbed marks, kept within the painted blade face.
      box(SEAM, side * .65, .18, bladeZ - .001, .055, .0025, .001);
      box(SEAM, side * .61, .19, bladeZ - .001, .035, .002, .001);
    }
    sticker(LABEL, [1, 0], .44, .51, bladeZ - .002, .30, .13, '-z');
    for (const x of [-.665, .665]) sticker(LABEL, [0, 0], x, .43, bladeZ - .002, .085, .16, '-z');
    // Rear maintenance grille, service sticker and a fuel filler on the neutral deck.
    sticker(LABEL, [0, 1], 0, .59, cabZ + .401, .42, .18, '+z');
    sticker(LABEL, [3, 0], -.24, .64, cabZ + .4015, .12, .12, '+z');
    little(STEEL, 0, .448, cabZ - .42, .60, .028, .20);
    for (let i = 0; i < 7; i++) box(INK, -.23 + i * .076, .464, cabZ - .42, .028, .003, .145);
    cylinder(IVORY, .25, .468, cabZ - .50, .037, .022, { seg: 10, res: 10 });
    for (const side of [-1, 1]) {
      // Hydraulic hose follows the existing blade push-arm rather than replacing it.
      const pts = [[side * .43, .36, cabZ - .2], [side * .58, .40, -.30], [side * .61, .38, blade.max[2] + .10]];
      pipe(INK, pts[0], pts[1], .009); pipe(INK, pts[1], pts[2], .009);
      cylinder(STEEL, side * .55, .31, blade.max[2] + .105, .038, .045, { axis: 'x', seg: 8, res: 10 });
    }
  } else {
    const deck = source.find(g => g.material === 0 && g.color[0] > .59 && g.color[0] < .62), end = row.d / 2;
    // Deck seams retain the source's warm wood/tan surface over its whole area.
    for (const x of [-.38, -.19, 0, .19, .38]) box(SEAM, x, deck.max[1] + .001, center(deck)[2], .003, .002, dims(deck)[2] - .035);
    for (const x of [-.475, -.285, -.095, .095, .285, .475]) for (const z of [deck.min[2] + .055, deck.max[2] - .055]) sticker(LABEL, [3, 3], x, deck.max[1] + .003, z, .025, .025, 'up');
    for (const side of [-1, 1]) {
      for (const z of [deck.min[2] + .18, deck.max[2] - .14]) {
        // Recessed lashing rings and their fasteners.
        little(STEEL, side * .50, deck.max[1] + .006, z, .09, .012, .085);
        pipe(INK, [side * .52, deck.max[1] + .015, z - .021], [side * .52, deck.max[1] + .05, z], .007);
        pipe(INK, [side * .52, deck.max[1] + .05, z], [side * .52, deck.max[1] + .015, z + .021], .007);
      }
      // Reflectors stay small so they never recolour the wooden bed edges.
      for (const z of [deck.min[2] + .16, deck.max[2] - .17]) sticker(LABEL, [0, 0], side * .576, .479, z, .12, .06, side > 0 ? '+x' : '-x');
      const wheels = original.json.nodes.filter(n => n.name?.startsWith('wheel-') && Math.sign(n.translation[0]) === side);
      for (const wheel of wheels) {
        const z = wheel.translation[2];
        for (let j = 0; j < 5; j++) {
          const a = j / 5 * Math.PI * 2;
          cylinder(STEEL, side * .706, .29 + Math.cos(a) * .106, z + Math.sin(a) * .106, .012, .012, { axis: 'x', seg: 6, res: 10 });
        }
        cylinder(IVORY, side * .71, .29, z, .045, .018, { axis: 'x', seg: 10, res: 10 });
        pipe(INK, [side * .708, .41, z + .09], [side * .722, .43, z + .10], .005, 5);
      }
      // Outrigger collars, exposed ram, lock pin and footpad hardware.
      little(STEEL, side * .96, .20, .65, .058, .22, .065);
      little(IVORY, side * .96, .29, .65, .077, .038, .084);
      bolt(side * 1.005, .29, .65, 'x', .018);
      for (const z of [.57, .73]) bolt(side * .96, .055, z, 'y', .012);
      sticker(LABEL, [0, 3], side * .82, .516, .65, .15, .10, 'up');
      pipe(INK, [side * .87, .47, .65], [side * .87, .545, .65], .008, 5);
      little(INK, side * .87, .548, .65, .045, .014, .016, .004);
    }
    // Small guarded beacon on the roof, clear of the original cable and boom.
    const AMBER = material('Original headlamp amber on beacon', source.find(g => g.material === 2 && g.color[0] > .99).color);
    cylinder(STEEL, .365, cab.max[1] + .009, cabZ + .25, .047, .018, { seg: 10, res: 10 });
    cylinder(AMBER, .365, cab.max[1] + .043, cabZ + .25, .035, .056, { seg: 12, bevel: .005, res: 10 });
    cylinder(IVORY, .365, cab.max[1] + .073, cabZ + .25, .027, .007, { seg: 10, res: 10 });
    // Radiator grille, number plate, bumper fasteners and ribbed headlamp lenses.
    sticker(LABEL, [0, 1], 0, .64, -end + .066, .48, .16, '-z');
    sticker(LABEL, [0, 2], 0, .443, -end + .006, .28, .065, '-z');
    sticker(LABEL, [2, 0], 0, .444, end - .006, .32, .065, '+z');
    for (const side of [-1, 1]) for (const z of [-end + .026, end - .026]) bolt(side * .49, .444, z, 'z', .014);
    // Boom warning, side serial plate and the pivot pin use original painted/metal areas.
    const boom = source.filter(g => g.material === 1 && g.color[0] === bodyColor[0]).sort((a, b) => dims(b)[1] - dims(a)[1])[0];
    const bc = center(boom), boomA = [0, boom.min[1] + .07, boom.max[2] - .07], boomB = [0, boom.max[1] - .07, boom.min[2] + .07];
    for (const side of [-1, 1]) {
      // Hydraulic oil hose and clamps follow the exact sloping source boom.
      pipe(INK, add(boomA, [side * .106, -.028, 0]), add(boomB, [side * .106, -.028, 0]), .008, 6);
      for (const t of [.16, .62]) {
        const c = add(boomA, mul(sub(boomB, boomA), t));
        bolt(side * .116, c[1] - .028, c[2], 'x', .016);
      }
      const plate = sticker(LABEL, [3, 1], side * .101, bc[1], bc[2], .32, .105, side > 0 ? '+x' : '-x');
      transform(plate, { rotX: Math.atan2(boomB[1] - boomA[1], boomA[2] - boomB[2]) * 180 / Math.PI, about: [side * .101, bc[1], bc[2]] });
      cylinder(IVORY, side * .136, 1.15, .35, .056, .016, { axis: 'x', seg: 10, res: 10 });
    }
    // Hook safety latch and a striped anti-collision sleeve at the hanging cable end.
    const cable = source.find(g => g.material === 1 && g.color[0] < .15 && dims(g)[1] > .7 && dims(g)[0] < .1);
    if (cable) {
      const c = center(cable), hookY = cable.min[1] + .055;
      pipe(IVORY, [.012, hookY - .018, cable.min[2] + .055], [.012, hookY + .032, cable.min[2] + .105], .006, 5);
      little(STEEL, 0, cable.max[1] - .06, c[2], .06, .09, .07);
    }
    sticker(LABEL, [3, 0], .31, deck.max[1] + .003, deck.min[2] + .35, .24, .16, 'up');
  }
  finish(row);
  return { materials, textures: await textures(), bake: { rays: 32, far: .12, strength: .12 } };
}
