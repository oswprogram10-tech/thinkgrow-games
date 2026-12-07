// C24 postal outlet A and welfare centres A/B. The measured original envelopes,
// hip ridges, canopy dimensions and offset rooftop room are retained exactly.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, CELLS } from './_bundle-bld144-art.mjs';

const mix = (a, b, t) => a.map((v, k) => Math.round(v * (1 - t) + b[k] * t));
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

function hip(material, cx, cz, w, d, eave, top, ridgeHalf) {
  const a = [cx - w / 2, eave, cz + d / 2], b = [cx + w / 2, eave, cz + d / 2];
  const c = [cx + w / 2, eave, cz - d / 2], q = [cx - w / 2, eave, cz - d / 2];
  const l = [cx - ridgeHalf, top, cz], r = [cx + ridgeHalf, top, cz];
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (const [fi, pts] of [[a, b, r, l], [b, c, r], [c, q, l, r], [q, a, l]].entries()) {
    const u = pts[1].map((v, k) => v - pts[0][k]), v = pts[2].map((v, k) => v - pts[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n), start = part.positions.length / 3;
    for (const p of pts) {
      part.positions.push(...p); part.normals.push(...n.map((v) => v / len));
      part.uvs.push((fi % 2 ? p[2] : p[0]) / 2, (eave - p[1]) / 0.85);
    }
    for (let i = 1; i < pts.length - 1; i++) part.indices.push(start, start + i, start + i + 1);
  }
  part.box = { min: [cx - w / 2, eave, cz - d / 2], max: [cx + w / 2, top, cz + d / 2] };
  allParts().push(part);
}

function materialsFor(post, expanded) {
  const materials = [], M = {};
  const solid = (k, c) => { M[k] = materials.push({ name: k, color: linear(c) }) - 1; };
  const textured = (k, texture, c) => { M[k] = materials.push({ name: k, texture, ...(c ? { color: linear(c) } : {}) }) - 1; };
  solid('wall', expanded ? mix(P.peach, P.ivory, 0.28) : mix(P.ivory, P.butter, post ? 0.18 : 0.12));
  solid('trim', P.ivory); solid('plinth', P.sand);
  solid('accent', expanded ? P.clay : post ? P.teal : P.navy);
  solid('door', post ? P.teal : expanded ? mix(P.teal, P.navy, 0.25) : P.navy);
  solid('canopy', P.sage); solid('stripe', P.cream);
  solid('edge', mix(P.navy, P.teal, 0.23));
  textured('roof', 0, mix(P.navy, P.teal, expanded ? 0.32 : 0.18));
  textured('wood', 1); textured('brick', 2);
  textured('sign', 3); textured('atlas', 4);
  solid('glass', [159, 207, 197]);
  solid('metal', P.warmGrey); solid('dark', P.charcoal); solid('steel', P.steel);
  solid('brass', P.brass); solid('lamp', P.butter); solid('pot', P.clay);
  solid('leaf', P.sage); solid('leafLight', P.mint); solid('soil', WOODS.walnut.base);
  solid('peach', P.peach); solid('blush', P.blush); solid('sand', P.sand);
  return { materials, M };
}

export async function makeBuilding(row, kind = 'civic') {
  const post = kind === 'post', expanded = /-b-v1$/.test(row.short || '') || /·\s*B\s*·/.test(row.name);
  const { materials, M } = materialsFor(post, expanded), textures = await bundleTextures();
  const { w: W, d: D, h: H } = row, side = W / 2 - 0.25, cz = -0.35;
  const front = D / 2 - 0.95, back = -D / 2 + 0.25, wallTop = expanded ? 3.08 : 3.28;
  const B = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const C = (m, x, y, z, r, h, opt = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 10, ...opt });
  function tile(key, x, y, z, w, h, facing = '+z') {
    const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, tw, th] = CELLS[key];
    p.uvs = p.uvs.map((q, i) => (i % 2 ? v + q * th : u + q * tw) / 256);
    return p;
  }
  function face(x, z, facing = '+z') {
    const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
    const put = (p) => transform(p, { rotY, move: [x, 0, z] });
    return {
      b: (m, u, y, n, w, h, d) => put(B(m, u, y, n, w, h, d)),
      c: (m, u, y, n, r, h, opt) => put(C(m, u, y, n, r, h, opt)),
      a: (key, u, y, n, w, h) => put(tile(key, u, y, n, w, h)),
    };
  }
  function windowAt(x, y, z, w, h, facing = '+z', content, mullion = true) {
    const f = face(x, z, facing), t = 0.065;
    // A complete pane always fills the opening. Trim projects in front by 17 mm.
    f.b('glass', 0, y, 0.073, w, h, 0.025);
    if (content) f.a(content, 0, y, 0.088, w, h);
    for (const s of [-1, 1]) {
      f.b('trim', s * (w + t) / 2, y, 0.075, t, h + 2 * t, 0.075);
      f.b('trim', 0, y + s * (h + t) / 2, 0.075, w, t, 0.075);
    }
    if (mullion) {
      f.b('trim', 0, y, 0.123, 0.035, h, 0.024);
      f.b('trim', 0, y - 0.0475, 0.123, w, 0.035, 0.024);
    }
    f.b('plinth', 0, y - h / 2 - 0.07, 0.105, w + 0.22, 0.07, 0.19);
  }
  function ventAt(x, y, z, facing = '+z', width = 0.65) {
    const f = face(x, z, facing);
    f.b('trim', 0, y, 0.027, width + 0.12, 0.42, 0.065);
    f.b('dark', 0, y, 0.066, width, 0.30, 0.018);
    for (let i = -2; i <= 2; i++) f.b('metal', 0, y + i * 0.053, 0.085, width, 0.022, 0.026);
  }
  function light(x, y, z, facing = '+z') {
    const f = face(x, z, facing);
    f.b('edge', 0, y, 0.045, 0.16, 0.24, 0.09);
    f.b('brass', 0, y + 0.10, 0.095, 0.21, 0.045, 0.16);
    f.b('lamp', 0, y - 0.015, 0.102, 0.11, 0.12, 0.065);
  }

  // The foundation follows the original walls; no surrounding paved base.
  B('plinth', 0, 0.10, cz, W - 0.35, 0.16, D - 1.05);
  B('wall', 0, (0.18 + wallTop) / 2, cz, W - 0.50, wallTop - 0.18, D - 1.20, { res: 1.25 });
  B(expanded ? 'plinth' : 'brick', 0, 0.34, cz, W - 0.475, 0.32, D - 1.175, { uv: 1.65 });
  B('trim', 0, 0.505, cz, W - 0.45, 0.035, D - 1.15);
  for (const x of [-side + 0.042, side - 0.042]) for (const z of [back - 0.012, front + 0.012]) {
    B('trim', x, (0.54 + wallTop) / 2, z, 0.084, wallTop - 0.54, 0.055);
  }

  function roofAt(x, z, w, d, eave, top, ridgeHalf) {
    hip(M.roof, x, z, w, d, eave, top, ridgeHalf);
    for (const s of [-1, 1]) {
      B('edge', x, eave, z + s * d / 2, w, 0.12, 0.10);
      B('edge', x + s * w / 2, eave, z, 0.10, 0.12, d);
    }
  }
  if (!expanded) {
    roofAt(0, cz, W - 0.10, D - 0.80, 3.28, H, (W - 0.10) / 4);
  } else {
    // Exact low terrace and the original large, left/back offset service room.
    B('edge', 0, 3.145, cz, W - 0.10, 0.13, D - 0.80);
    for (const s of [-1, 1]) {
      B('wall', s * (W / 2 - 0.05), 3.22, cz, 0.10, 0.28, D - 0.80);
      B('wall', 0, 3.22, cz + s * (D - 0.80) / 2, W - 0.10, 0.28, 0.10);
      B('trim', s * (W / 2 - 0.05), 3.345, cz, 0.10, 0.03, D - 0.80);
      B('trim', 0, 3.345, cz + s * (D - 0.80) / 2, W - 0.10, 0.03, 0.10);
    }
    const rx = -1.56032, rz = -1.113815, rw = 4.29088, rd = 3.05525;
    B('plinth', rx, 3.14, rz, rw + 0.15, 0.16, rd + 0.15);
    B('wall', rx, 3.845, rz, rw, 1.25, rd);
    roofAt(rx, rz, rw + 0.40, rd + 0.40, 4.47, H, (rw + 0.40) / 4);
    windowAt(rx - 0.75, 3.85, rz + rd / 2, 1.05, 0.60, '+z', 'waiting');
    windowAt(rx + 0.70, 3.85, rz + rd / 2, 0.78, 0.60, '+z', 'reception');
    ventAt(rx, 3.91, rz - rd / 2, '-z', 1.15);
    // Tank stays below the original rooftop-room ridge.
    const tx = 2.55, tz = -1.48;
    for (const x of [tx - 0.26, tx + 0.26]) B('metal', x, 3.28, tz, 0.10, 0.14, 0.55);
    B('metal', tx, 3.36, tz, 0.70, 0.04, 0.61);
    C('steel', tx, 3.73, tz, 0.32, 0.70, { seg: 12 });
    for (const y of [3.42, 3.72, 4.04]) C('trim', tx, y, tz, 0.325, 0.023, { seg: 12, caps: false });
    C('metal', tx, 4.10, tz, 0.28, 0.06, { seg: 12 });
    C('steel', tx, 4.17, tz, 0.045, 0.08);
    C('metal', tx + 0.32, 3.39, tz, 0.022, 0.24, { axis: 'x' });
    C('metal', tx + 0.43, 3.29, tz, 0.022, 0.20);
  }

  // Source shop windows, same height, width and narrow frame/mullion thickness.
  const paneW = (W - 0.50) / 4;
  windowAt(-(W - 0.50) * 0.30, 1.44, front, paneW, 1.65, '+z', post ? 'postal' : 'reception');
  windowAt((W - 0.50) * 0.30, 1.44, front, paneW, 1.65, '+z', post ? 'parcels' : 'waiting');
  windowAt(side, 1.78, -0.70, 1.16, 1.05, '+x', post ? 'parcels' : 'waiting');
  windowAt(-side, 1.80, -0.20, 1.12, 1.02, '-x', post ? 'postal' : 'reception');

  // Entrance navigation points are 0.20 m beyond the centered bounds. The
  // original recess faces that point, with its approach ending at the footprint.
  const ex = row.entrance?.x ?? 0, doorZ = front + 0.13;
  const door = face(ex, doorZ);
  door.b('trim', 0, 1.135, 0, 1.06, 2.01, 0.08);
  door.b('door', 0, 1.125, 0.055, 0.90, 1.95, 0.055);
  door.b('glass', 0, 1.43, 0.09, 0.70, 1.13, 0.022);
  for (const s of [-1, 1]) door.b('trim', s * 0.37, 1.43, 0.112, 0.032, 1.19, 0.024);
  for (const y of [0.84, 1.98]) door.b('trim', 0, y, 0.112, 0.76, 0.035, 0.024);
  door.b('door', 0, 0.52, 0.09, 0.72, 0.49, 0.025);
  door.b('brass', 0.27, 1.07, 0.132, 0.03, 0.23, 0.04);
  door.b('brass', 0, 1.09, 0.14, 0.72, 0.028, 0.032);
  door.a('welcome', 0, 1.79, 0.116, 0.35, 0.175);
  const approachBack = front + 0.075, approachFront = D / 2;
  B('plinth', ex, 0.04, (approachBack + approachFront) / 2, 1.16, 0.08, approachFront - approachBack);
  B('trim', ex, 0.11, front + 0.28, 1.06, 0.06, 0.43);
  B('dark', ex, 0.145, front + 0.30, 0.76, 0.01, 0.26);
  light(ex + 0.78, 1.94, front);
  B('accent', ex - 0.81, 1.94, front + 0.045, 0.34, 0.20, 0.08);
  tile(expanded ? 'numberB' : 'numberA', ex - 0.81, 1.94, front + 0.088, 0.29, 0.15);
  B('trim', ex - 0.88, 1.38, front + 0.045, 0.43, 0.58, 0.08);
  tile(post ? 'postHours' : 'civicHours', ex - 0.88, 1.38, front + 0.088, 0.38, 0.53);

  // The original broad sage canopy is flat, 1 m deep and 13 cm thick.
  const aw = (W - 0.50) * 0.55, awZ = D / 2 - 0.50;
  B('canopy', 0, 2.215, awZ, aw, 0.13, 1.0);
  for (let i = 0; i < 9; i++) B('stripe', -aw / 2 + (i + 0.5) * aw / 9, 2.283, awZ, 0.075, 0.006, 0.99);
  B('canopy', 0, 2.145, D / 2 - 0.025, aw, 0.06, 0.05);
  for (const x of [-aw * 0.43, aw * 0.43]) {
    B('door', x, 2.065, front + 0.025, 0.045, 0.27, 0.055);
    const p = [x, 2.075, front + 0.30];
    transform(B('door', ...p, 0.035, 0.035, 0.62), { rotX: -19, about: p });
  }
  const signW = post ? 3.25 : 3.35, signY = 2.79;
  R('trim', 0, signY, front + 0.095, signW + 0.10, 0.69, 0.15, 0.025);
  const sign = decal(M.sign, 0, signY, front + 0.173, signW, 0.59, '+z');
  const slot = post ? 0 : expanded ? 2 : 1;
  sign.uvs = [0, (slot + 1) / 3, 1, (slot + 1) / 3, 1, slot / 3, 0, slot / 3];

  function plant(x, z, small = false, flowers = false) {
    const r = small ? 0.13 : 0.17, ph = small ? 0.25 : 0.32;
    C('pot', x, ph / 2, z, r, ph);
    C('sand', x, ph - 0.015, z, r + 0.012, 0.045, { caps: false });
    C('soil', x, ph + 0.009, z, r * 0.86, 0.018);
    B('leaf', x, ph + 0.15, z, 0.025, 0.28, 0.025);
    for (let i = 0; i < 4; i++) {
      const y = ph + 0.10 + i * 0.08;
      transform(B(i % 2 ? 'leafLight' : 'leaf', x, y, z, r * 1.8, 0.065, 0.12), { rotY: i * 67, rotZ: i % 2 ? -24 : 24, about: [x, y, z] });
    }
    if (flowers) for (let i = -1; i <= 1; i++) {
      const fx = x + i * 0.08, fy = ph + 0.44 - Math.abs(i) * 0.05;
      B('leaf', fx, ph + 0.27, z, 0.012, 0.32, 0.012);
      C(i ? 'blush' : 'lamp', fx, fy, z, 0.045, 0.025, { seg: 6 });
    }
  }
  function bench(x, z) {
    for (const sx of [-1, 1]) {
      B('edge', x + sx * 0.52, 0.22, z, 0.055, 0.44, 0.31);
      B('edge', x + sx * 0.52, 0.59, z - 0.14, 0.04, 0.40, 0.045);
    }
    for (let i = -1; i <= 1; i++) B('wood', x, 0.46, z + i * 0.11, 1.34, 0.06, 0.095);
    for (const y of [0.65, 0.79]) B('wood', x, y, z - 0.13, 1.34, 0.10, 0.045);
  }
  bench(W * 0.29, D / 2 - 0.25);
  plant(-W * 0.43, D / 2 - 0.24, false, true);
  plant(W * 0.43, D / 2 - 0.24, true, expanded);
  if (post) {
    const mx = -2.44, mz = D / 2 - 0.24;
    B('edge', mx, 0.27, mz, 0.16, 0.54, 0.18);
    R('pot', mx, 0.85, mz, 0.55, 0.77, 0.35, 0.035);
    R('pot', mx, 1.255, mz, 0.62, 0.08, 0.42, 0.025);
    B('dark', mx, 1.10, mz + 0.182, 0.38, 0.045, 0.016);
    B('trim', mx, 1.145, mz + 0.202, 0.43, 0.025, 0.055);
    tile('mail', mx, 0.85, mz + 0.179, 0.38, 0.19);
    B('metal', mx + 0.15, 0.63, mz + 0.19, 0.025, 0.04, 0.025);
  } else {
    // A keeps a blue public-notice board; B has a brochure stand and flower box.
    const ix = -2.40, iz = D / 2 - 0.23;
    B('edge', ix, 0.53, iz, 0.62, 0.92, 0.11);
    B('trim', ix, 0.56, iz + 0.064, 0.53, 0.73, 0.025);
    tile('civicHours', ix, 0.56, iz + 0.080, 0.48, 0.66);
    for (const x of [ix - 0.23, ix + 0.23]) B('edge', x, 0.07, iz, 0.055, 0.14, 0.24);
    B(expanded ? 'peach' : 'door', ix, 1.025, iz, 0.69, 0.07, 0.18);
  }

  // Rear staff entrance has a frame, real leaf, glazing, handle and two steps.
  const rear = face(0.10, back, '-z');
  rear.b('trim', 0, 1.12, 0.035, 1.04, 2.04, 0.075);
  rear.b('door', 0, 1.10, 0.09, 0.86, 1.94, 0.045);
  rear.b('glass', 0, 1.49, 0.125, 0.62, 0.68, 0.018);
  rear.b('trim', 0, 1.49, 0.145, 0.032, 0.68, 0.023);
  rear.b('brass', 0.29, 1.04, 0.145, 0.028, 0.22, 0.035);
  rear.b('metal', 0, 0.39, 0.125, 0.68, 0.25, 0.018);
  rear.a('staff', 0, 1.94, 0.116, 0.55, 0.17);
  rear.b('plinth', 0, 0.045, 0.12, 1.16, 0.09, 0.24);
  rear.b('trim', 0, 0.115, 0.075, 1.03, 0.05, 0.15);
  rear.b('canopy', 0, 2.21, 0.08, 1.20, 0.075, 0.16);
  light(0.84, 2.03, back, '-z');
  windowAt(-2.30, 1.98, back, 1.35, 0.84, '-z', post ? 'parcels' : 'reception');
  windowAt(2.35, 1.98, back, 1.28, 0.84, '-z', post ? 'postal' : 'waiting');
  // Condenser is shallow enough to fit the source's rear eave; brackets meet wall.
  const ac = face(2.35, back, '-z');
  ac.b('trim', 0, 1.05, 0.105, 0.94, 0.55, 0.21);
  ac.a('fan', 0, 1.05, 0.214, 0.86, 0.48);
  for (const x of [-0.34, 0.34]) {
    ac.b('metal', x, 0.74, 0.10, 0.045, 0.055, 0.22);
    ac.b('metal', x, 0.67, 0.026, 0.045, 0.18, 0.05);
  }
  ac.b('trim', 0.65, 1.38, 0.023, 0.055, 1.00, 0.045);
  ac.b('trim', 0.49, 0.91, 0.023, 0.32, 0.055, 0.045);
  for (const [x, m] of [[-2.72, 'door'], [-2.15, 'canopy']]) {
    const f = face(x, back, '-z');
    f.b(m, 0, 0.30, 0.12, 0.43, 0.60, 0.24);
    f.b('trim', 0, 0.63, 0.12, 0.47, 0.06, 0.24);
    f.a('recycle', 0, 0.37, 0.243, 0.33, 0.165);
  }
  ventAt(side, 2.75, -1.92, '+x');
  ventAt(-side, 2.75, 1.03, '-x');
  // Original-thickness gutter and rainwater pipes, clamped to the rear wall.
  const pipeTop = expanded ? 3.28 : 3.28;
  for (const x of [-side + 0.09, side - 0.09]) {
    C('metal', x, (0.09 + pipeTop) / 2, back - 0.09, 0.032, pipeTop - 0.09);
    C('metal', x, pipeTop, back - 0.155, 0.032, 0.13, { axis: 'z' });
    C('metal', x, 0.09, back - 0.13, 0.032, 0.08, { axis: 'z' });
    for (const y of [0.40, 1.55, 2.80]) B('steel', x, y, back - 0.045, 0.085, 0.035, 0.09);
  }
  // A small capped roof vent, safely below the main roof's original ridge.
  const vx = expanded ? 1.30 : 2.55, vz = expanded ? 0.44 : -1.72;
  const vy = expanded ? 3.21 : 3.28 + (H - 3.28) * (1 - Math.abs(vz - cz) / ((D - 0.8) / 2));
  B('metal', vx, vy + 0.015, vz, 0.27, 0.03, 0.27);
  C('metal', vx, vy + 0.15, vz, 0.070, 0.28);
  C('edge', vx, vy + 0.30, vz, 0.11, 0.035);
  C('metal', vx, vy + 0.35, vz, 0.14, 0.065);

  return { materials, textures };
}

export const makePost = (row) => makeBuilding(row, 'post');
export const makeCivic = (row) => makeBuilding(row, 'civic');
