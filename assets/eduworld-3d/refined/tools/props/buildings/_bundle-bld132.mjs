import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';
import { loadOriginal, components, bounds } from './_bundle-bld132-source.mjs';

// The source meshes are the structural template. Their separate solids, exact roofs,
// window frames, narrow roof strips, stair treads and open sides remain in place.
// Only surface finishes and attached details differ between the four neighbours.
const linear = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const color = (rgb, k = 1) => [...rgb.map((v) => linear(v) * k), 1];
const rgb = (c) => `rgb(${c.join(',')})`;
const title = (s, x, y, size, fill = rgb(P.ivory)) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${s}</text>`;
let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="80" fill="${rgb(P.teal)}"/>
      <rect y="80" width="256" height="80" fill="${rgb(P.navy)}"/>
      <g fill="none" stroke="${rgb(P.butter)}" stroke-width="2"><rect x="3" y="3" width="250" height="74" rx="3"/><rect x="3" y="83" width="250" height="74" rx="3"/></g>
      ${title('축구장 관람석동', 128, 20, 22)}${title('야구장 본관', 128, 100, 22)}
      ${title('우리 동네  ·  함께 응원해요', 128, 73, 11)}${title('우리 동네  ·  즐거운 야구', 128, 153, 11)}
      <rect y="160" width="96" height="48" fill="${rgb(P.ivory)}"/>
      ${title('매표소', 48, 187, 23, rgb(P.navy))}
      <path d="M0 201H96" stroke="${rgb(P.teal)}" stroke-width="12" stroke-dasharray="12 12"/>
      <rect x="96" y="160" width="64" height="48" fill="${rgb(P.steel)}"/>
      <circle cx="128" cy="184" r="19" fill="${rgb(P.warmGrey)}" stroke="${rgb(P.ivory)}" stroke-width="2"/>
      <g stroke="${rgb(P.charcoal)}" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<path d="M128 184l${(Math.cos(i * Math.PI / 4) * 15).toFixed(2)} ${(Math.sin(i * Math.PI / 4) * 15).toFixed(2)}"/>`).join('')}</g><circle cx="128" cy="184" r="4" fill="${rgb(P.charcoal)}"/>
      <rect x="160" y="160" width="96" height="48" fill="${rgb(P.ivory)}"/>
      ${title('경기 안내', 208, 173, 12, rgb(P.navy))}${title('주말 10:00 / 14:00', 208, 188, 8, rgb(P.charcoal))}${title('입장권 · 관람 문의', 208, 201, 9, rgb(P.teal))}
      <rect y="208" width="64" height="48" fill="${rgb(P.navy)}"/>${title('15-2', 32, 238, 21)}
      <rect x="64" y="208" width="64" height="48" fill="${rgb(P.teal)}"/>${title('출입구', 96, 238, 17)}
      <rect x="128" y="208" width="64" height="48" fill="${rgb(P.mint)}"/>${title('재활용', 160, 228, 12, rgb(P.navy))}${title('↻', 160, 250, 22, rgb(P.teal))}
      <rect x="192" y="208" width="64" height="48" fill="${rgb(P.ivory)}"/>
      <circle cx="208" cy="224" r="14" fill="${rgb(P.ivory)}" stroke="${rgb(P.navy)}"/>
      <path d="M208 218l6 4-2 7h-8l-2-7zM199 213l3 5-5 5-3-1M217 213l-3 5 5 5 3-1M203 236l1-6m8 0 1 6" fill="${rgb(P.navy)}" stroke="${rgb(P.navy)}"/>
      <circle cx="240" cy="224" r="14" fill="${rgb(P.ivory)}" stroke="${rgb(P.clay)}"/>
      <path d="M233 211q12 13 0 26m14-26q-12 13 0 26" fill="none" stroke="${rgb(P.clay)}" stroke-width="1.5" stroke-dasharray="2 1"/>
      <rect x="192" y="240" width="64" height="16" fill="${rgb(P.charcoal)}"/>${title('HOME  2 : 1', 224, 252, 10, rgb(P.butter))}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    brickTexture(P.clay, { size: 128, rows: 8, mortar: P.cream }),
  ]);
  return sharedTextures;
}
function atlas(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, du, dv] = rect.map((n) => n / 256);
  p.uvs = [u, v + dv, u + du, v + dv, u + du, v, u, v];
  return p;
}
function compact(part) {
  const remap = new Map(), indices = [], positions = [], normals = [], uvs = [];
  for (const i of part.indices) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
    const key = [...p, ...n, ...uv].map((v) => v.toFixed(6)).join(',');
    if (!remap.has(key)) { remap.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv); }
    indices.push(remap.get(key));
  }
  return { material: part.material, positions, normals, uvs, indices, box: bounds(positions) };
}
const center = (p) => p.box.min.map((v, i) => (v + p.box.max[i]) / 2);
const size = (p) => p.box.max.map((v, i) => v - p.box.min[i]);
const near = (a, b) => Math.abs(a - b) < 0.001;
function move(part, delta) {
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] += delta[k];
  part.box = bounds(part.positions);
}

export default async function make(row) {
  const baseball = row.short.includes('-03-'), expanded = row.short.includes('-b-');
  const source = loadOriginal(row.short), original = source.parts.flatMap(components), b = bounds(original.flatMap((p) => p.positions));
  const scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  for (const p of original) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? b.min[k] : (b.max[k] + b.min[k]) / 2)) * scale[k];
    p.box = bounds(p.positions);
  }
  const materials = [], ids = {};
  const add = (name, c, extra = {}) => (ids[name] = materials.push({ name, color: c, ...extra }) - 1);
  const flat = (name, c, k = 1) => add(name, color(c, k));
  flat('warm plaster', P.cream); flat('ivory frames', P.ivory); flat('sandstone', P.sand);
  flat('ticket room', baseball ? (expanded ? P.sky : P.peach) : (expanded ? P.mint : P.butter));
  flat('team seats', baseball ? (expanded ? P.navy : P.sky) : (expanded ? P.teal : P.sage));
  flat('alternate seats', baseball ? P.peach : P.butter); flat('teal trim', expanded ? P.navy : P.teal);
  flat('brass', P.brass); flat('steel', P.steel); flat('charcoal', P.charcoal); flat('terracotta', P.clay);
  flat('leaf', P.sage, 0.75); flat('mint', P.mint); flat('butter', P.butter); flat('navy roof', P.navy, 1.12);
  add('original flat mint glazing', [...original.find((p) => p.material === 2).sourceColor, 1]);
  add('original sage canopy', [...original.find((p) => p.material === 1 && near(p.sourceColor[0], 0.2831487)).sourceColor, 1]);
  add('original slate roof strips', [...original.find((p) => p.material === 1 && near(p.sourceColor[0], 0.1221388)).sourceColor, 1]);
  add('shared signs and sports atlas', [1, 1, 1, 1], { texture: 0 });
  add('oak bench slats', [1, 1, 1, 1], { texture: 1 });
  add('brick foundation band', [1, 1, 1, 1], { texture: 2 });
  const M = ids, atlasMat = M['shared signs and sports atlas'], hall = original[1], booth = original[15];
  const ex = row.entrance.x, ez = row.entrance.z;
  const seats = [], roofParts = [], glassParts = [];
  let mainDoor, sign;
  for (let i = 0; i < original.length; i++) {
    const p = original[i], [w, h, d] = size(p), [x, y, z] = center(p), c = p.sourceColor[0];
    let mat;
    if (p.material === 0) {
      mat = near(c, 0.5775804) ? M.sandstone : near(c, 0.8631573) ? M['warm plaster'] : M['ivory frames'];
      if (i === 15) mat = M['ticket room'];
      if (i >= 3 && i <= 6) mat = M['ivory frames'];
    } else if (p.material === 1) {
      if (near(c, 0.2831487)) {
        if (w < 0.6 && h < 0.2) { seats.push(p); mat = Math.round((x + row.w / 2) * 1.08) % 3 === 0 ? M['alternate seats'] : M['team seats']; }
        else { mat = M['original sage canopy']; roofParts.push(p); }
      } else if (near(c, 0.1221388)) { mat = expanded && y > 4.3 ? M['navy roof'] : M['original slate roof strips']; if (y > 4.3) roofParts.push(p); }
      else if (near(c, 0.6172066) || near(c, 0.6583748)) mat = M.brass;
      else { mat = M['teal trim']; if (w > 1.5 && y > 2.0) sign = p; if (x < -1 && h > 1) mainDoor = p; }
    } else {
      mat = near(c, 0.3467041) ? M['original flat mint glazing'] : near(c, 0.9473065) ? M['ivory frames'] : M['teal trim'];
      if (near(c, 0.3467041)) glassParts.push(p);
    }
    p.material = mat;
  }
  if (!sign || !mainDoor || roofParts.length < 1) throw new Error('Unexpected stadium template');
  // The catalog entrance is just ahead of the original leaf. Move the leaf,
  // reveals, applied stiles and handle together to put its face on that plane.
  const doorFront = mainDoor.box.max[2], dz = ez - doorFront;
  for (const p of original) {
    const [x, y, z] = center(p), [w, h] = size(p);
    if (Math.abs(x - ex) < 0.31 && y < 1.8 && z > booth.box.max[2] - 0.01 && h > 0.025 && w < 0.65) move(p, [0, 0, dz]);
  }
  // More room for the Korean name, with the same central landmark and mounting
  // location; do not stretch or replace the original circular medallion.
  for (let i = 0; i < sign.positions.length; i += 3) sign.positions[i] *= 1.5;
  sign.box = bounds(sign.positions);
  for (const p of original) allParts().push(compact(p));
  const tube = (mat, x, y, z, r, length, axis = 'y') => cylinder(mat, x, y, z, r, length, { axis, seg: 8, res: 9 });
  const soft = (mat, x, y, z, w, h, d, radius = 0.012) => roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 20 });

  // Separate seat bases retain their full original thickness and spacing.
  // Small plinths bridge the original two-centimetre gap to each terrace.
  for (const p of seats) {
    const [x, y, z] = center(p), [w, h, d] = size(p);
    if (z > hall.box.max[2] + 0.1 && x > booth.box.max[0] + 0.3) {
      box(M['teal trim'], x, p.box.min[1] - 0.01, z, w * 0.58, 0.02, d * 0.6);
      if (y > 1.9) soft(p.material, x, p.box.max[1] + 0.105, z - d / 2 + 0.022, w, 0.21, 0.044, 0.008);
      else box(p.material, x, p.box.max[1] + 0.105, z - d / 2 + 0.022, w, 0.21, 0.044);
    }
  }
  // Crisp stair nosings stop at the exposed, unclosed edges of the diorama.
  for (const p of original.slice(9, 14)) {
    const z = p.box.max[2] + 0.004, y = p.box.max[1] - 0.025;
    box(M.butter, (booth.box.max[0] + hall.box.max[0]) / 2, y, z, hall.box.max[0] - booth.box.max[0], 0.026, 0.014);
  }

  // The existing central sign and round medallion remain in their exact places.
  const [sx, sy] = center(sign), sz = sign.box.max[2];
  atlas(atlasMat, sx, sy, sz + 0.006, 2.37, 0.72, '+z', [0, baseball ? 80 : 0, 256, 80]);
  const medallion = original.find((p) => size(p)[0] > 0.4 && size(p)[0] < 0.5 && size(p)[1] > 0.4 && center(p)[1] > 2.4);
  const ball = cylinder(atlasMat, 0, 2.67, medallion.box.max[2] + 0.006, 0.2125, 0.008, { axis: 'z', seg: 16, res: 9 });
  for (let i = 0; i < ball.positions.length; i += 3) {
    ball.uvs[i / 3 * 2] = ((baseball ? 224 : 192) + (ball.positions[i] / 0.425 + 0.5) * 32) / 256;
    ball.uvs[i / 3 * 2 + 1] = (208 + (0.5 - (ball.positions[i + 1] - 2.67) / 0.425) * 32) / 256;
  }
  const terraceFront = original[13].box.max[2];
  for (const x of [-0.65, 0.65]) {
    box(M['teal trim'], x, 2.105, sign.box.min[2] + 0.02, 0.055, 0.59, 0.055);
    box(M['teal trim'], x, 1.845, (terraceFront + sign.box.min[2]) / 2, 0.055, 0.055, sign.box.min[2] - terraceFront + 0.055);
  }
  for (const x of [-0.55, 0.55]) {
    box(M['teal trim'], x, 3.085, sz - 0.025, 0.06, 0.07, 0.13);
    box(M.butter, x, 3.051, sz + 0.032, 0.11, 0.025, 0.07);
  }
  // A readable little scoreboard is bolted to the existing rear hall wall.
  const scoreX = row.w * 0.255, scoreZ = hall.box.max[2];
  box(M['ivory frames'], scoreX, 2.59, scoreZ + 0.025, 1.54, 0.46, 0.05);
  box(M.charcoal, scoreX, 2.59, scoreZ + 0.058, 1.45, 0.37, 0.026);
  atlas(atlasMat, scoreX, 2.59, scoreZ + 0.077, 1.36, 0.34, '+z', [192, 240, 64, 16]);

  // Ticket canopy/fascia is the original one, with an attached striped valance.
  const fascia = original[44], fz = fascia.box.max[2];
  atlas(atlasMat, ex, 2.62, fz + 0.006, 1.30, 0.245, '+z', [0, 160, 96, 48]);
  box(M['teal trim'], ex, 2.45, fz - 0.025, 1.68, 0.055, 0.14);
  for (let k = 0; k < 12; k++) box(k % 2 ? M['ivory frames'] : M['teal trim'], ex - 0.77 + k * 0.14, 2.415, fz + 0.025, 0.14, 0.06, 0.06);
  // Door reveals join the displaced frame back to the ticket room wall.
  const joinDepth = ez - booth.box.max[2];
  for (const x of [ex - 0.275, ex + 0.275]) box(M['ivory frames'], x, 0.94, booth.box.max[2] + joinDepth / 2, 0.045, 1.52, joinDepth);
  box(M['ivory frames'], ex, 1.71, booth.box.max[2] + joinDepth / 2, 0.59, 0.055, joinDepth);
  box(M.sandstone, ex, 0.16, ez + 0.02, 0.55, 0.04, 0.12);
  box(M.brass, ex + 0.08, 0.91, ez + 0.025, 0.13, 0.026, 0.025);
  atlas(atlasMat, ex, 1.42, ez + 0.007, 0.30, 0.12, '+z', [64, 208, 64, 48]);
  const wallZ = booth.box.max[2];
  box(M['teal trim'], ex + 0.43, 1.97, wallZ + 0.025, 0.16, 0.07, 0.05);
  box(M.butter, ex + 0.43, 1.86, wallZ + 0.075, 0.13, 0.18, 0.10);
  box(M['teal trim'], ex + 0.43, 1.965, wallZ + 0.075, 0.18, 0.035, 0.13);
  box(M['teal trim'], ex - 0.46, 1.44, wallZ + 0.02, 0.24, 0.18, 0.04);
  atlas(atlasMat, ex - 0.46, 1.44, wallZ + 0.044, 0.22, 0.16, '+z', [0, 208, 64, 48]);
  // Lower masonry band follows the booth rather than creating a surrounding plaza.
  box(M['brick foundation band'], booth.box.max[0] + 0.008, 0.34, center(booth)[2], 0.016, 0.30, size(booth)[2]);
  box(M['brick foundation band'], booth.box.min[0] - 0.008, 0.34, center(booth)[2], 0.016, 0.30, size(booth)[2]);

  // Opaque original mint panes stay clean and flat. A blind roll and small sill
  // objects sit outside the glass plane, offset from the original framed pane.
  for (const p of glassParts.slice(0, 4)) {
    const [x, y, z] = center(p), side = x < ex ? -1 : 1, face = side < 0 ? p.box.min[0] : p.box.max[0];
    box(M.sandstone, face + side * 0.008, p.box.max[1] - 0.035, z, 0.016, 0.045, size(p)[2] - 0.03);
    if (z > 0 && side > 0) {
      box(M['oak bench slats'], face + 0.045, p.box.min[1] - 0.035, z, 0.12, 0.035, 0.52);
      box(M.butter, face + 0.025, p.box.min[1] + 0.07, z - 0.15, 0.06, 0.14, 0.07);
    }
  }

  // Waiting bench, framed match timetable, recycling bin, and two planters.
  const benchX = ex + 1.75, benchZ = Math.min(ez - 0.22, row.d / 2 - 0.32);
  for (const dx of [-0.43, 0.43]) for (const dz of [-0.12, 0.12]) box(M['teal trim'], benchX + dx, 0.215, benchZ + dz, 0.045, 0.43, 0.045);
  for (let j = 0; j < 3; j++) box(M['oak bench slats'], benchX, 0.455, benchZ - 0.13 + j * 0.13, 1.08, 0.07, 0.11, { uv: 0.8 });
  for (const dx of [-0.43, 0.43]) box(M['teal trim'], benchX + dx, 0.66, benchZ - 0.15, 0.045, 0.46, 0.045);
  for (let j = 0; j < 2; j++) box(M['oak bench slats'], benchX, 0.65 + j * 0.17, benchZ - 0.15, 1.08, 0.125, 0.04, { uv: 0.8 });
  box(M['teal trim'], ex + 0.43, 1.07, wallZ + 0.028, 0.28, 0.43, 0.056);
  atlas(atlasMat, ex + 0.43, 1.07, wallZ + 0.061, 0.26, 0.40, '+z', [160, 160, 96, 48]);
  const binX = row.w / 2 - 1.02, binZ = benchZ;
  soft(M['teal trim'], binX, 0.32, binZ, 0.36, 0.64, 0.36, 0.025);
  soft(M['ivory frames'], binX, 0.665, binZ, 0.40, 0.05, 0.40, 0.018);
  box(M.charcoal, binX, 0.52, binZ + 0.184, 0.23, 0.09, 0.014);
  atlas(atlasMat, binX, 0.28, binZ + 0.186, 0.27, 0.22, '+z', [128, 208, 64, 48]);
  function plant(x, z, height = 0.7) {
    tube(M.terracotta, x, 0.13, z, 0.15, 0.26);
    tube(M.sandstone, x, 0.267, z, 0.158, 0.035);
    tube(M['oak bench slats'], x, 0.37, z, 0.018, 0.22);
    for (const [dx, dy, dz, a] of [[-0.10, -0.06, 0, -30], [0.10, 0.02, 0, 25], [0, 0.09, 0.03, -8]]) {
      const p = soft(M.leaf, x + dx, height - 0.11 + dy, z + dz, 0.19, 0.28, 0.12, 0.05);
      transform(p, { rotZ: a, about: [x + dx, height - 0.11 + dy, z + dz] });
    }
  }
  plant(ex - 0.77, Math.min(ez + 0.02, row.d / 2 - 0.18));
  plant(binX + 0.58, binZ, expanded ? 0.83 : 0.72);

  // Small shared-equipment trolley. Balls sit on its shelf, bats in a real
  // retaining rack; the football/baseball equipment makes the two uses distinct.
  const cartX = row.w * 0.245, cartZ = Math.min(1.65, ez - 0.24);
  for (const dx of [-0.38, 0.38]) for (const dz of [-0.16, 0.16]) {
    tube(M.charcoal, cartX + dx, 0.075, cartZ + dz, 0.075, 0.045, 'x');
    box(M['teal trim'], cartX + dx, 0.375, cartZ + dz, 0.035, 0.60, 0.035);
  }
  box(M['oak bench slats'], cartX, 0.25, cartZ, 0.84, 0.08, 0.40, { uv: 0.8 });
  for (const dz of [-0.16, 0.16]) box(M['teal trim'], cartX, 0.59, cartZ + dz, 0.80, 0.04, 0.035);
  for (const dx of [-0.38, 0.38]) box(M['teal trim'], cartX + dx, 0.59, cartZ, 0.035, 0.04, 0.35);
  function sportsBall(x, y, z, radius) {
    const positions = [], normals = [], uvs = [], indices = [], seg = 10, rings = 5;
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
      const a = j * Math.PI / rings, t = i * 2 * Math.PI / seg;
      const nx = Math.sin(a) * Math.cos(t), ny = Math.cos(a), nz = Math.sin(a) * Math.sin(t);
      positions.push(x + nx * radius, y + ny * radius, z + nz * radius); normals.push(nx, ny, nz);
      uvs.push(((baseball ? 224 : 192) + (nx / 2 + 0.5) * 32) / 256, (208 + (0.5 - ny / 2) * 32) / 256);
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const n = j * (seg + 1) + i; indices.push(n, n + 1, n + seg + 2, n, n + seg + 2, n + seg + 1);
    }
    allParts().push({ material: atlasMat, positions, normals, uvs, indices, box: bounds(positions) });
  }
  if (baseball) {
    for (const dx of [-0.25, 0, 0.25]) {
      tube(M['oak bench slats'], cartX + dx, 0.39, cartZ - 0.08, 0.017, 0.20);
      tube(M['oak bench slats'], cartX + dx, 0.705, cartZ - 0.08, 0.034, 0.43);
      tube(M.brass, cartX + dx, 0.30, cartZ - 0.08, 0.025, 0.02);
    }
    sportsBall(cartX - 0.12, 0.36, cartZ + 0.09, 0.07);
    sportsBall(cartX + 0.12, 0.36, cartZ + 0.09, 0.07);
  } else {
    for (const dx of [-0.25, 0, 0.25]) sportsBall(cartX + dx, 0.405, cartZ, 0.115);
  }

  // Utilities touch the rear hall wall and remain inside the original bounds.
  const backZ = hall.box.min[2], acX = row.w * 0.29;
  for (const dx of [-0.29, 0.29]) box(M.steel, acX + dx, 1.96, backZ - 0.09, 0.045, 0.10, 0.18);
  soft(M['ivory frames'], acX, 2.18, backZ - 0.11, 0.78, 0.44, 0.20, 0.025);
  atlas(atlasMat, acX - 0.11, 2.18, backZ - 0.216, 0.42, 0.35, '-z', [96, 160, 64, 48]);
  for (let i = 0; i < 5; i++) box(M.steel, acX + 0.24, 2.04 + i * 0.06, backZ - 0.216, 0.13, 0.012, 0.012);
  for (const x of [hall.box.min[0] + 0.19, hall.box.max[0] - 0.19]) {
    tube(M['teal trim'], x, 1.53, backZ - 0.044, 0.033, 2.86);
    for (const y of [0.35, 1.55, 2.73]) box(M.steel, x, y, backZ - 0.023, 0.10, 0.035, 0.055);
  }
  box(M['teal trim'], center(hall)[0], 2.975, backZ - 0.035, size(hall)[0] - 0.24, 0.07, 0.09);
  const backRoofY = 3.11, backRoofZ = center(hall)[2];
  for (const x of [row.w * 0.27, row.w * 0.37]) {
    box(M.steel, x, backRoofY + 0.10, backRoofZ, 0.21, 0.20, 0.21);
    soft(M['ivory frames'], x, backRoofY + 0.235, backRoofZ, 0.31, 0.07, 0.31, 0.018);
    for (let i = 0; i < 2; i++) box(M.charcoal, x, backRoofY + 0.07 + i * 0.065, backRoofZ + 0.108, 0.16, 0.018, 0.008);
  }
  // The central service entrance keeps its original leaf, stiles and steps.
  const serviceZ = hall.box.max[2];
  box(M['teal trim'], 0, 1.81, serviceZ + 0.031, 0.39, 0.13, 0.055);
  atlas(atlasMat, 0, 1.81, serviceZ + 0.064, 0.35, 0.11, '+z', [64, 208, 64, 48]);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Stadium point budget exceeded: ${points}`);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
