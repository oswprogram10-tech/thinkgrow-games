// prp193: preserve each character's original mesh, pose and independently read colours.
// Shared mesh welding and crease-aware smoothing leave room for small uniform/equipment details.
import { readFile } from 'node:fs/promises';
import { allParts, roundedBox, decal } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgb = c => [...c.map(linear), 1];
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const key = v => v.map(x => x.toFixed(5)).join(',');
const bounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

async function source(short) {
  const data = await readFile(ORIGINALS + short + '.glb');
  const len = data.readUInt32LE(12), gltf = JSON.parse(data.subarray(20, 20 + len));
  const bin = data.subarray(28 + len), colours = [], components = [];
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = bin[read](offset + i * (v.byteStride || bytes * n) + k * bytes);
      return a.normalized ? value / (2 ** (bytes * 8) - 1) : value;
    }));
  }
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const vertexColours = accessor(primitive.attributes.COLOR_0);
    const factor = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const ids = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const vertices = [], map = new Map();
    const indices = positions.map((p, i) => {
      const colour = vertexColours[i].slice(0, 3).map((x, k) => x * factor[k]);
      let material = colours.findIndex(c => key(c) === key(colour));
      if (material < 0) { material = colours.length; colours.push(colour); }
      const k = material + ':' + key(p);
      if (!map.has(k)) { map.set(k, vertices.length); vertices.push({ p, material, adjacent: [], links: new Set() }); }
      return map.get(k);
    });
    const triangles = [];
    for (let i = 0; i < ids.length; i += 3) {
      const t = ids.slice(i, i + 3).map(i => indices[i]);
      const [a, b, c] = t.map(i => vertices[i].p);
      const raw = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k]));
      if (Math.hypot(...raw) < 1e-12) continue;
      const ti = triangles.length;
      triangles.push({ ids: t, normal: norm(raw) });
      for (const i of t) { vertices[i].adjacent.push(ti); for (const j of t) vertices[i].links.add(j); }
    }
    const seen = new Set();
    for (let i = 0; i < vertices.length; i++) {
      if (seen.has(i)) continue;
      const queue = [i], vs = [], ts = new Set(); seen.add(i);
      while (queue.length) {
        const j = queue.pop(); vs.push(vertices[j]);
        for (const t of vertices[j].adjacent) ts.add(t);
        for (const k of vertices[j].links) if (!seen.has(k)) { seen.add(k); queue.push(k); }
      }
      const box = bounds(vs.flatMap(v => v.p));
      components.push({ vertices, triangles, ts: [...ts], vs, material: vs[0].material, box,
        c: box.min.map((v, k) => (v + box.max[k]) / 2), size: box.min.map((v, k) => box.max[k] - v) });
    }
  }
  return { components, colours, nodes: gltf.nodes };
}

function preserveComponent(component) {
  const { vertices, triangles, ts, box, material, c, size, vs } = component;
  const alignedBox = ts.length === 12 && vs.length === 8 && [0, 1, 2].every(k => new Set(vs.map(v => v.p[k].toFixed(5))).size === 2);
  if (alignedBox) {
    const radius = Math.min(0.011, ...size.map(x => x * 0.17));
    return roundedBox(material, ...c, size[0], size[1], size[2], radius, { seg: 1, res: 2, uv: 0.16 });
  }
  const part = { material, positions: [], normals: [], uvs: [], indices: [], box }, map = new Map();
  for (const ti of ts) {
    const t = triangles[ti];
    for (const vi of t.ids) {
      const v = vertices[vi], sum = [0, 0, 0];
      for (const ni of v.adjacent) {
        const normal = triangles[ni].normal;
        if (normal.reduce((s, n, k) => s + n * t.normal[k], 0) > 0.55) {
          // Angle weights avoid diagonal triangulation bias on the large faces.
          const adjacent = triangles[ni].ids.filter(i => i !== vi).map(i => norm(vertices[i].p.map((x, k) => x - v.p[k])));
          const weight = adjacent.length === 2 ? Math.acos(Math.max(-1, Math.min(1, adjacent[0].reduce((s, x, k) => s + x * adjacent[1][k], 0)))) : 1;
          normal.forEach((x, k) => sum[k] += x * weight);
        }
      }
      const n = norm(sum), k = key(v.p) + '/' + n.map(x => x.toFixed(3)).join(',');
      if (!map.has(k)) {
        map.set(k, part.positions.length / 3); part.positions.push(...v.p); part.normals.push(...n);
        part.uvs.push(v.p[0] / 0.13, v.p[1] / 0.13);
      }
      part.indices.push(map.get(k));
    }
  }
  allParts().push(part); return part;
}

// Place fabric markings directly on the original surface rather than floating in front of it.
function surface(component, x, y, side = 1) {
  let hit = side > 0 ? -Infinity : Infinity;
  for (const ti of component.ts) {
    const [a, b, c] = component.triangles[ti].ids.map(i => component.vertices[i].p);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) {
      const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
      hit = side > 0 ? Math.max(hit, z) : Math.min(hit, z);
    }
  }
  return Number.isFinite(hit) ? hit : component.c[2];
}

function patch(material, component, x, y, w, h, { side = 1, tile, lift = 0.0016, nx = 1, ny = 1 } = {}) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const px = x + (i / nx - 0.5) * w, py = y + (j / ny - 0.5) * h;
    part.positions.push(px, py, surface(component, px, py, side) + side * lift);
    part.normals.push(0, 0, side);
    part.uvs.push(tile ? (tile[0] + tile[2] * i / nx) / 512 : i / nx,
      tile ? (tile[1] + tile[3] * (1 - j / ny)) / 512 : 1 - j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1;
    part.indices.push(...(side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  part.box = bounds(part.positions); allParts().push(part); return part;
}

function seam(material, component, points, width = 0.0018, side = 1) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  points.forEach(([x, y], i) => {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const dx = -(next[1] - prev[1]) / len * width / 2, dy = (next[0] - prev[0]) / len * width / 2;
    for (const s of [-1, 1]) {
      const px = x + s * dx, py = y + s * dy;
      part.positions.push(px, py, surface(component, px, py, side) + side * 0.002);
      part.normals.push(0, 0, side); part.uvs.push((s + 1) / 2, i / Math.max(1, points.length - 1));
    }
    if (i) { const a = i * 2 - 2; part.indices.push(...(side > 0 ? [a, a + 2, a + 3, a, a + 3, a + 1] : [a, a + 3, a + 2, a, a + 1, a + 3])); }
  });
  part.box = bounds(part.positions); allParts().push(part);
}

function stud(material, x, y, z, radius = 0.0045) {
  const part = { material, positions: [x, y, z + radius * 0.25], normals: [0, 0, 1], uvs: [0.5, 0.5], indices: [] };
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n; part.positions.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius, z);
    part.normals.push(0, 0, 1); part.uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    part.indices.push(0, i + 1, (i + 1) % n + 1);
  }
  part.box = bounds(part.positions); allParts().push(part);
}

function shoeTop(component, x, z) {
  let hit = -Infinity;
  for (const ti of component.ts) {
    const [a, b, c] = component.triangles[ti].ids.map(i => component.vertices[i].p);
    const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) hit = Math.max(hit, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return Number.isFinite(hit) ? hit : component.c[1];
}

function lace(material, shoe, x, z, width, depth) {
  const part = { material, positions: [], normals: [], uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 2, 1, 0, 3, 2], decal: true };
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const px = x + sx * width / 2, pz = z + sz * depth / 2;
    part.positions.push(px, shoeTop(shoe, px, pz) + 0.0015, pz); part.normals.push(0, 1, 0);
  }
  part.box = bounds(part.positions); allParts().push(part);
}

const atlasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><style>text{font-family:'WenQuanYi Zen Hei';fill:#526873}.tiny{font-size:13px}.label{font-size:31px;font-weight:bold}</style></defs>
<rect width="512" height="512" fill="#eee7d8"/>
<g fill="none" stroke="#9dadb5" stroke-width="2"><rect x="5" y="5" width="246" height="54" rx="6"/><rect x="5" y="69" width="246" height="54" rx="6"/><rect x="5" y="133" width="246" height="54" rx="6"/></g>
<g class="label" text-anchor="middle"><text x="128" y="43">객실 승무원</text><text x="128" y="107">버스 기사</text><text x="128" y="171">선박 선장</text></g>
<g transform="translate(256,0)"><rect x="8" y="8" width="240" height="112" rx="12" fill="#eee7d8" stroke="#9dadb5" stroke-width="3"/><path d="M36 47L93 53L144 25L157 28L127 56L195 61L203 70L120 70L103 94L93 94L101 69L41 61Z" fill="#9dadb5"/><text x="220" y="103" text-anchor="end" font-size="23">안전 여행</text></g>
<g transform="translate(256,128)"><rect x="12" y="8" width="232" height="112" rx="10" fill="#eee7d8" stroke="#9dadb5" stroke-width="2"/><text x="128" y="48" text-anchor="middle" font-size="27">여행 안내</text><text x="128" y="87" text-anchor="middle" font-size="20">SEOUL · 01</text></g>
<g transform="translate(0,256)"><rect x="6" y="6" width="244" height="244" rx="5" fill="#eee7d8" stroke="#c8bfae" stroke-width="2"/><text x="128" y="39" text-anchor="middle" font-size="28" font-weight="bold">안전 운행</text><text x="25" y="65" class="tiny">출발 전 함께 확인해요</text><g stroke="#9dadb5" stroke-width="2"><path d="M28 93H226M28 137H226M28 181H226M28 222H226"/><path d="M47 83V222"/></g><g fill="none" stroke="#9aab82" stroke-width="4"><path d="M27 111L33 117L42 101M27 155L33 161L42 145M27 199L33 205L42 189"/></g><g font-size="19"><text x="58" y="119">안전띠 · 좌석</text><text x="58" y="163">정류장 안내</text><text x="58" y="207">출입문 확인</text></g><text x="128" y="241" text-anchor="middle" class="tiny">천천히 · 안전하게</text></g>
<g transform="translate(256,256)"><rect x="6" y="6" width="244" height="244" rx="5" fill="#eee7d8" stroke="#c8bfae" stroke-width="2"/><text x="128" y="39" text-anchor="middle" font-size="28" font-weight="bold">항해 안내</text><path d="M24 68H232M24 226H232M37 78V214M88 78V214M139 78V214M190 78V214M24 94H232M24 134H232M24 174H232M24 214H232" stroke="#b7c3c0" fill="none" stroke-width="1.5"/><path d="M220 150V115M213 126L220 115L227 126" stroke="#526873" stroke-width="2" fill="none"/><text x="220" y="109" text-anchor="middle" class="tiny">N</text><text x="128" y="243" text-anchor="middle" class="tiny">함께 떠나는 바다 여행</text></g>
</svg>`;

export default async function make(row) {
  const { components: cs, colours, nodes } = await source(row.short);
  const cabin = row.short.includes('cabin-attendant'), captain = row.short.includes('ship-captain');
  const role = cabin ? 0 : captain ? 2 : 1;
  const main = 1, navy = 0, ivory = 4, metal = 5, tan = 6;
  const clothWhite = PALETTE.white.map(linear);
  const materials = colours.map((colour, i) => ({ name: ['Original navy', 'Original uniform', 'Original skin', 'Original hair', 'Original ivory', 'Original blue metal', 'Original tan leather'][i],
    color: [...colour.map((c, k) => [main, navy].includes(i) ? c / clothWhite[k] : c), 1],
    ...([main, navy].includes(i) ? { texture: 0 } : {}) }));
  const add = m => { materials.push(m); return materials.length - 1; };
  const stitch = add({ name: 'Uniform seam, original hue', color: [...colours[main].map(v => v * 0.76), 1] });
  const trouserSeam = add({ name: 'Navy seam, original hue', color: [...colours[navy].map(v => v * 1.25), 1] });
  const brass = add({ name: 'Small brass hardware', color: rgb(PALETTE.brass) });
  const print = add({ name: 'Shared Korean travel labels', texture: 2 });
  const dark = add({ name: 'Navy rubber and fine edging', color: [...colours[navy].map(v => v * 0.7), 1] });
  const hardware = add({ name: 'Blue-grey fittings, original hue', color: [...colours[metal].map((c, k) => c / clothWhite[k]), 1], texture: 1 });
  const hairSeam = add({ name: 'Hair strands, original hue', color: [...colours[3].map(v => v * 0.82), 1] });
  if (!cabin && materials[tan]) {
    materials[tan].texture = 1;
    materials[tan].color = [...colours[tan].map((c, k) => c / clothWhite[k]), 1];
  }
  for (const c of cs) preserveComponent(c);

  const torso = cs.find(c => c.material === main && c.ts.length === 92);
  if (!torso) throw Error('Original uniform torso was not found: ' + row.short);
  const [cx, cy, cz] = torso.c, [tw, th] = torso.size;
  const s = row.h / 1.75;
  const y0 = torso.box.min[1], y1 = torso.box.max[1];
  // Placket, small buttons, curved hem, pocket seam and pen.
  seam(stitch, torso, [[cx, y0 + 0.045 * s], [cx, cy], [cx, y1 - 0.025 * s]], 0.0024);
  for (const y of [y0 + 0.075 * s, y0 + 0.128 * s, y0 + 0.181 * s]) {
    stud(brass, cx + 0.014 * s, y, surface(torso, cx + 0.014 * s, y) + 0.002, 0.0034 * s);
  }
  seam(stitch, torso, [-0.36, -0.18, 0, 0.18, 0.36].map(t => [cx + tw * t, y0 + 0.023 * s + Math.abs(t) * 0.012]), 0.0022);
  const px = cx + tw * 0.245, py = cy + th * 0.12, pw = tw * 0.19, ph = th * 0.17;
  seam(stitch, torso, [[px - pw / 2, py + ph / 2], [px - pw / 2, py - ph / 2], [px, py - ph * 0.63], [px + pw / 2, py - ph / 2], [px + pw / 2, py + ph / 2]], 0.002);
  patch(stitch, torso, px, py + ph * 0.28, pw, 0.003 * s);
  patch(metal, torso, px + pw * 0.21, py + ph * 0.32, 0.006 * s, 0.042 * s);
  // Tailoring on the back, and shoulder epaulettes with rank bars.
  seam(stitch, torso, [[cx, y0 + 0.028 * s], [cx, cy], [cx, y1 - 0.055 * s]], 0.002, -1);
  seam(stitch, torso, [-0.36, -0.18, 0, 0.18, 0.36].map(t => [cx + tw * t, y1 - 0.087 * s + Math.abs(t) * 0.022]), 0.002, -1);
  const shoulders = cs.filter(c => c.material === main && c.ts.length === 60 && c.c[1] > y1 - 0.12 && Math.abs(c.c[0] - cx) > tw * 0.4);
  for (const shoulder of shoulders) {
    const x = shoulder.c[0], y = shoulder.c[1] + 0.022 * s;
    patch(stitch, shoulder, x, y, 0.065 * s, 0.027 * s);
    for (let i = 0; i < (captain ? 3 : 2); i++) patch(brass, shoulder, x - 0.02 * s + i * 0.016 * s, y, 0.005 * s, 0.019 * s, { lift: 0.0021 });
  }
  const grips = nodes.filter(n => n.name === 'grip.left' || n.name === 'grip.right');
  for (let i = 0; i < grips.length; i++) {
    const grip = grips[i].translation;
    const cuff = cs.find(c => c.material === main && c.ts.length === 60 && Math.hypot(...c.c.map((v, k) => v - grip[k])) < 0.006);
    if (!cuff) continue;
    const x = cuff.c[0], y = cuff.c[1] + cuff.size[1] * 0.29;
    seam(stitch, cuff, [-0.3, -0.15, 0, 0.15, 0.3].map(t => [x + cuff.size[0] * t, y]), 0.0022);
    if (i === 0) {
      // A small watch sits on the wrist; its face uses the existing blue-grey metal tone.
      const wy = y - 0.006 * s, wz = surface(cuff, x, wy) + 0.0023;
      stud(brass, x, wy, wz, 0.011 * s); stud(metal, x, wy, wz + 0.0031, 0.008 * s);
    }
  }
  for (const hair of cs.filter(c => c.material === 3 && c.size[1] > 0.17 && c.c[1] > row.h * 0.8)) {
    for (const t of [-0.14, 0.14]) seam(hairSeam, hair,
      [0.2, 0.4, 0.6, 0.8].map(u => [hair.c[0] + hair.size[0] * (t + 0.05 * Math.sin(u * Math.PI)), hair.box.min[1] + hair.size[1] * u]), 0.0016, -1);
  }
  // Print on the original ivory name plate.
  const badge = cs.find(c => c.material === ivory && c.size[0] > 0.075 && c.size[0] < 0.1 && c.size[1] > 0.05 && c.size[1] < 0.08);
  if (badge) patch(print, badge, badge.c[0], badge.c[1], badge.size[0] * 0.91, badge.size[1] * 0.55, { tile: [0, role * 64, 256, 64] });
  const tie = cs.find(c => c.material === metal && c.size[0] < 0.05 && c.size[1] > 0.18);
  if (tie) {
    roundedBox(metal, tie.c[0], tie.box.max[1] - 0.003 * s, tie.c[2] + 0.003 * s, tie.size[0] * 1.18, 0.024 * s, tie.size[2] * 1.12, 0.004, { seg: 1, res: 1 });
    patch(brass, tie, tie.c[0], tie.c[1] - tie.size[1] * 0.19, tie.size[0] * 0.8, 0.005 * s, { lift: 0.003 });
  }
  // Individual trouser creases follow the original stance, including stepped active variants.
  const legs = cs.filter(c => c.material === navy && c.ts.length === 80 && c.c[1] < 0.7);
  for (const leg of legs) {
    const lo = leg.box.min[1] + 0.045 * s, hi = leg.box.max[1] - 0.07 * s;
    const points = Array.from({ length: 7 }, (_, i) => {
      const y = lo + (hi - lo) * i / 6;
      const foot = nodes.filter(n => n.name === 'foot.left' || n.name === 'foot.right').sort((a, b) => Math.abs(a.translation[0] - leg.c[0]) - Math.abs(b.translation[0] - leg.c[0]))[0];
      return [foot.translation[0] + (cx + Math.sign(leg.c[0] - cx) * tw * 0.24 - foot.translation[0]) * ((y - lo) / (hi - lo)), y];
    });
    seam(trouserSeam, leg, points, 0.0018);
  }
  // Shoe stitching, low sole edge and lace rows stay on the original footwear.
  for (const shoe of cs.filter(c => c.material === navy && c.c[1] < 0.08 && c.size[0] > 0.1)) {
    const sx = shoe.c[0], sy = shoe.c[1], [sw, sh, sd] = shoe.size;
    seam(dark, shoe, [-0.32, -0.16, 0, 0.16, 0.32].map(t => [sx + sw * t, sy - sh * 0.24]), 0.004 * s);
    seam(trouserSeam, shoe, [-0.26, -0.13, 0, 0.13, 0.26].map(t => [sx + sw * t, sy + sh * 0.1 - Math.abs(t) * 0.045]), 0.0015);
    for (let i = 0; i < 3; i++) {
      lace(trouserSeam, shoe, sx, shoe.c[2] + sd * (0.04 + i * 0.09), sw * 0.28, 0.0026);
    }
    seam(trouserSeam, shoe, [[sx - sw * 0.21, sy - sh * 0.2], [sx, sy - sh * 0.23], [sx + sw * 0.21, sy - sh * 0.2]], 0.002, -1);
  }
  // Tiny eye highlights leave the original expression and eye placement intact.
  for (const eye of cs.filter(c => c.material === navy && c.ts.length === 24 && c.c[1] > row.h * 0.85)) {
    stud(ivory, eye.c[0] - 0.002 * s, eye.c[1] + 0.004 * s, eye.box.max[2] + 0.0008, 0.0015 * s);
  }

  if (cabin) {
    const luggage = cs.find(c => c.material === main && c.size[1] > 0.3 && c.c[1] < 0.8 && c.size[0] > 0.25);
    if (!luggage) throw Error('Original cabin luggage was not found');
    const [x, y] = luggage.c, [w, h, d] = luggage.size;
    // Same coloured case panels, now with piping, a zipper, pull, tag and inset ribs.
    for (const side of [1, -1]) {
      seam(stitch, luggage, [[x - w * 0.42, y - h * 0.38], [x - w * 0.42, y + h * 0.38], [x + w * 0.42, y + h * 0.38], [x + w * 0.42, y - h * 0.38], [x - w * 0.42, y - h * 0.38]], 0.0022, side);
    }
    for (const t of [-0.25, 0, 0.25]) patch(stitch, luggage, x + w * t, y - h * 0.12, 0.003 * s, h * 0.48);
    const zipZ = luggage.c[2] + d * 0.14;
    lace(metal, luggage, x, zipZ, w * 0.86, 0.0028 * s);
    for (let i = 0; i < 13; i++) lace(hardware, luggage, x + w * (-0.38 + i * 0.76 / 12), zipZ, 0.0016 * s, 0.0055 * s);
    patch(print, luggage, x, y + h * 0.24, w * 0.67, h * 0.19, { tile: [256, 0, 256, 128], lift: 0.0026 });
    const front = luggage.box.max[2];
    roundedBox(hardware, x + w * 0.32, y + h * 0.43, front + 0.003, 0.012, 0.027, 0.007, 0.002, { seg: 1, res: 1 });
    for (const t of [-0.34, 0.34]) roundedBox(dark, x + w * t, y - h * 0.43, front - d * 0.08, w * 0.14, h * 0.07, 0.024, 0.005, { seg: 1, res: 1 });
    const tag = roundedBox(ivory, x - w * 0.32, luggage.box.max[1] + 0.026, luggage.c[2] + 0.024, 0.045, 0.065, 0.006, 0.004, { seg: 1, res: 1 });
    const mark = decal(print, x - w * 0.32, luggage.box.max[1] + 0.026, luggage.c[2] + 0.0275, 0.039, 0.057, '+z');
    mark.uvs = [268/512,248/512,500/512,248/512,500/512,136/512,268/512,136/512];
    stud(metal, tag.box.min[0] + 0.0225, tag.box.max[1] - 0.008, tag.box.max[2] + 0.001, 0.0025);
    for (const wheel of cs.filter(c => c.material === navy && c.c[1] > 0.35 && c.c[1] < 0.5 && c.size[0] < 0.07)) {
      stud(hardware, wheel.c[0], wheel.c[1] - 0.008 * s, wheel.box.max[2] + 0.001, 0.007 * s);
      stud(dark, wheel.c[0], wheel.c[1] - 0.008 * s, wheel.box.max[2] + 0.003, 0.0025 * s);
    }
  } else {
    const board = cs.find(c => c.material === ivory && c.size[0] > 0.3 && c.size[1] > 0.25);
    if (!board) throw Error('Original clipboard was not found');
    const [x, y] = board.c, [w, h] = board.size;
    // The paper, clip, original line layout and tan pouch retain their original locations.
    patch(print, board, x, y - h * 0.015, w * 0.92, h * 0.88, { tile: [captain ? 256 : 0, 256, 256, 256], lift: 0.016 * s });
    const clip = cs.find(c => c.material === metal && c.size[0] > 0.11 && c.size[0] < 0.15 && c.size[1] > 0.02);
    if (clip) {
      for (const t of [-0.33, 0.33]) stud(brass, clip.c[0] + clip.size[0] * t, clip.c[1], clip.box.max[2] + 0.001, 0.0033 * s);
      seam(hardware, board, [[x - w * 0.4, y - h * 0.44], [x + w * 0.4, y - h * 0.44]], 0.0018);
    }
    const pouch = cs.find(c => c.material === tan);
    if (pouch) {
      const [px, py] = pouch.c, [pw, ph] = pouch.size;
      seam(dark, pouch, [[px - pw * 0.4, py + ph * 0.25], [px - pw * 0.34, py - ph * 0.32], [px + pw * 0.34, py - ph * 0.32], [px + pw * 0.4, py + ph * 0.25]], 0.0016);
      seam(dark, pouch, [[px - pw * 0.4, py + ph * 0.12], [px, py - ph * 0.02], [px + pw * 0.4, py + ph * 0.12]], 0.0018);
      stud(brass, px, py + ph * 0.01, pouch.box.max[2] + 0.002, 0.004 * s);
    }
    const crown = cs.find(c => c.material === main && c.c[1] > row.h * 0.92 && c.size[1] > 0.13);
    if (crown) {
      const [hx, hy] = crown.c;
      seam(stitch, crown, [-0.36, -0.18, 0, 0.18, 0.36].map(t => [hx + crown.size[0] * t, hy - crown.size[1] * 0.24]), 0.003);
      const ey = hy + crown.size[1] * 0.025, er = 0.0115 * s;
      if (captain) {
        const ringY = ey + er * 0.65;
        seam(brass, crown, Array.from({ length: 13 }, (_, i) => {
          const a = i * Math.PI * 2 / 12; return [hx + Math.cos(a) * er * 0.28, ringY + Math.sin(a) * er * 0.28];
        }), 0.0017 * s);
        seam(brass, crown, [[hx, ringY - er * 0.2], [hx, ey - er * 0.85]], 0.0022 * s);
        seam(brass, crown, [[hx - er * 0.52, ey + er * 0.13], [hx + er * 0.52, ey + er * 0.13]], 0.002 * s);
        seam(brass, crown, [[hx - er * 0.8, ey - er * 0.32], [hx - er * 0.54, ey - er * 0.75], [hx, ey - er * 0.97], [hx + er * 0.54, ey - er * 0.75], [hx + er * 0.8, ey - er * 0.32]], 0.0021 * s);
      } else {
        seam(brass, crown, Array.from({ length: 17 }, (_, i) => {
          const a = i * Math.PI * 2 / 16; return [hx + Math.cos(a) * er, ey + Math.sin(a) * er];
        }), 0.002 * s);
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3 + Math.PI / 2;
          seam(brass, crown, [[hx, ey], [hx + Math.cos(a) * er * 0.93, ey + Math.sin(a) * er * 0.93]], 0.0018 * s);
        }
      }
      // Cap construction seams on the back retain the original cap colour on every panel.
      for (const t of [-0.25, 0.25]) seam(stitch, crown,
        [0.25, 0.45, 0.65, 0.8].map(u => [hx + crown.size[0] * t * (1 - u * 0.65), crown.box.min[1] + crown.size[1] * u]), 0.0015, -1);
    }
  }

  // Exact catalog extents, genuine floor contact and geometric centring, including every small detail.
  const overall = bounds(allParts().flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((target, k) => target / (overall.max[k] - overall.min[k]));
  const origin = overall.min.map((v, k) => k === 1 ? v : (v + overall.max[k]) / 2);
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the 6000 point limit`);
  return { materials, textures: [
    await fabricTexture(PALETTE.white, { size: 128, seed: 193 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 193, chips: 1 }),
    await drawing(atlasSvg, 512, 512),
  ], bake: { far: 0.075, strength: 0.22 } };
}
