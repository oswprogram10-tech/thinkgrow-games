// Measured C24 village halls and welfare centres. Their source roof envelopes,
// storey heights, offset rooftop rooms, glazing and sage canopies are retained.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, CELLS } from './_bundle-bld145-art.mjs';

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

function hip(material, x, z, w, d, eave, top) {
  const a = [x - w / 2, eave, z + d / 2], b = [x + w / 2, eave, z + d / 2];
  const c = [x + w / 2, eave, z - d / 2], q = [x - w / 2, eave, z - d / 2];
  const l = [x - w / 4, top, z], r = [x + w / 4, top, z];
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (const [face, points] of [[a, b, r, l], [b, c, r], [c, q, l, r], [q, a, l]].entries()) {
    const u = points[1].map((v, i) => v - points[0][i]), v = points[2].map((v, i) => v - points[0][i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n), start = part.positions.length / 3;
    for (const p of points) {
      part.positions.push(...p); part.normals.push(...n.map((v) => v / length));
      part.uvs.push((face % 2 ? p[2] : p[0]) / 2.2, (eave - p[1]) / 1.05);
    }
    for (let i = 1; i < points.length - 1; i++) part.indices.push(start, start + i, start + i + 1);
  }
  part.box = { min: [x - w / 2, eave, z - d / 2], max: [x + w / 2, top, z + d / 2] };
  allParts().push(part);
}

export async function makeBuilding(row, kind) {
  const care = kind === 'care', expanded = /-b-v1$/.test(row.short || '') || /·\s*B\s*·/.test(row.name);
  const { w: W, d: D, h: H } = row, side = W / 2 - 0.25, cz = -0.35;
  const front = D / 2 - 0.95, back = -D / 2 + 0.25, wallTop = expanded ? 3.08 : 3.28;
  const materials = [], M = {}, textures = await bundleTextures();
  function solid(key, color) { M[key] = materials.push({ name: key, color: linear(color) }) - 1; }
  function textured(key, texture, color) { M[key] = materials.push({ name: key, texture, ...(color ? { color: linear(color) } : {}) }) - 1; }
  solid('wall', expanded ? mix(P.peach, P.ivory, 0.36) : mix(P.ivory, P.butter, 0.10));
  solid('trim', P.ivory); solid('plinth', P.sand);
  solid('accent', expanded ? care ? mix(P.teal, P.navy, 0.3) : P.clay : care ? P.navy : P.teal);
  solid('door', expanded ? mix(P.teal, P.navy, 0.35) : P.teal);
  // The source's canopy colour and flat teal glass are kept in linear RGB.
  M.canopy = materials.push({ name: 'original sage canopy', color: [0.28315, 0.36625, 0.18116, 1] }) - 1;
  M.glass = materials.push({ name: 'original opaque teal glazing', color: [0.3467, 0.62396, 0.55834, 1] }) - 1;
  solid('edge', mix(P.navy, P.teal, expanded ? 0.18 : 0.35));
  textured('roof', 0, mix(P.navy, P.teal, expanded ? 0.18 : 0.35));
  textured('wood', 1); textured('brick', 2); textured('sign', 3); textured('atlas', 4);
  for (const [key, c] of Object.entries({ metal: P.warmGrey, dark: P.charcoal, steel: P.steel, brass: P.brass, lamp: P.butter, pot: P.clay, leaf: P.sage, leafLight: P.mint, soil: WOODS.walnut.base, peach: P.peach, blush: P.blush, sky: P.sky })) solid(key, c);
  const B = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 20 });
  const C = (m, x, y, z, r, h, opt = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 20, ...opt });
  function tile(key, x, y, z, w, h, facing = '+z') {
    const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, tw, th] = CELLS[key];
    p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * th : u + n * tw) / 256);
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
  function windowAt(x, y, z, w, h, facing, content, mullion = true) {
    const f = face(x, z, facing), t = 0.065;
    // A shallow reveal joins the projecting original sash to the masonry.
    f.b('edge', 0, y, 0.03, w + 0.10, h + 0.10, 0.06);
    f.b('glass', 0, y, 0.073, w, h, 0.025);
    if (content) f.a(content, 0, y, 0.0885, w, h);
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
  function light(x, y, z, facing = '+z') {
    const f = face(x, z, facing);
    f.b('edge', 0, y, 0.045, 0.15, 0.25, 0.09);
    f.b('brass', 0, y + 0.10, 0.095, 0.20, 0.045, 0.16);
    f.b('lamp', 0, y - 0.015, 0.104, 0.10, 0.13, 0.07);
  }
  function vent(x, y, z, facing, width = 0.62) {
    const f = face(x, z, facing);
    f.b('trim', 0, y, 0.03, width + 0.12, 0.40, 0.06);
    f.b('dark', 0, y, 0.068, width, 0.29, 0.018);
    for (let i = -2; i <= 2; i++) f.b('metal', 0, y + i * 0.052, 0.087, width, 0.022, 0.026);
  }
  function roof(x, z, w, d, eave, top) {
    hip(M.roof, x, z, w, d, eave, top);
    for (const s of [-1, 1]) {
      B('edge', x, eave, z + s * d / 2, w, 0.12, 0.10);
      B('edge', x + s * w / 2, eave, z, 0.10, 0.12, d);
    }
  }

  B('plinth', 0, 0.09, cz, W - 0.35, 0.18, D - 1.05);
  B('wall', 0, (wallTop + 0.18) / 2, cz, W - 0.50, wallTop - 0.18, D - 1.20, { res: 1.25 });
  B(expanded ? 'plinth' : 'brick', 0, 0.34, cz, W - 0.475, 0.32, D - 1.175, { uv: 1.7 });
  B('trim', 0, 0.515, cz, W - 0.45, 0.035, D - 1.15);
  for (const x of [-side + 0.042, side - 0.042]) for (const z of [back - 0.012, front + 0.012]) B('trim', x, (wallTop + 0.55) / 2, z, 0.084, wallTop - 0.55, 0.055);
  if (!expanded) {
    roof(0, cz, W - 0.10, D - 0.80, 3.28, H);
  } else {
    B('edge', 0, 3.145, cz, W - 0.10, 0.13, D - 0.80);
    for (const s of [-1, 1]) {
      B('wall', s * (W / 2 - 0.05), 3.22, cz, 0.10, 0.28, D - 0.80);
      B('wall', 0, 3.22, cz + s * (D - 0.80) / 2, W - 0.10, 0.28, 0.10);
      B('trim', s * (W / 2 - 0.05), 3.345, cz, 0.10, 0.03, D - 0.80);
      B('trim', 0, 3.345, cz + s * (D - 0.80) / 2, W - 0.10, 0.03, 0.10);
    }
    const [rx, rz, rw, rd] = care ? [-1.36320, -1.074755, 3.74880, 2.89902] : [-1.61408, -1.055225, 4.43872, 2.82090];
    B('plinth', rx, 3.185, rz, rw + 0.10, 0.07, rd + 0.10);
    B('wall', rx, 3.845, rz, rw, 1.25, rd);
    roof(rx, rz, rw + 0.40, rd + 0.40, 4.47, H);
    windowAt(rx - rw * 0.22, 3.85, rz + rd / 2, 0.90, 0.58, '+z', care ? 'care' : 'hall');
    windowAt(rx + rw * 0.22, 3.85, rz + rd / 2, 0.90, 0.58, '+z', care ? 'lounge' : 'library');
    vent(rx, 3.90, rz - rd / 2, '-z', 0.95);
    const tx = W / 2 - 1.10, tz = -1.52;
    for (const s of [-1, 1]) B('metal', tx + s * 0.25, 3.28, tz, 0.08, 0.14, 0.53);
    B('metal', tx, 3.365, tz, 0.70, 0.03, 0.58);
    C('steel', tx, 3.73, tz, 0.31, 0.70, { seg: 12 });
    for (const y of [3.40, 3.72, 4.05]) C('trim', tx, y, tz, 0.316, 0.025, { seg: 12, caps: false });
    C('metal', tx, 4.11, tz, 0.27, 0.06, { seg: 12 });
    C('steel', tx, 4.18, tz, 0.04, 0.08);
    C('metal', tx + 0.33, 3.42, tz, 0.022, 0.25, { axis: 'x' });
    C('metal', tx + 0.44, 3.30, tz, 0.022, 0.24);
  }

  const paneW = (W - 0.50) / 4;
  windowAt(-(W - 0.50) * 0.30, 1.44, front, paneW, 1.65, '+z', care ? 'care' : 'hall');
  windowAt((W - 0.50) * 0.30, 1.44, front, paneW, 1.65, '+z', care ? 'lounge' : 'library');
  windowAt(side, 1.80, -0.60, 1.22, 1.03, '+x', care ? 'lounge' : 'hall');
  windowAt(-side, 1.80, -0.12, 1.22, 1.03, '-x', care ? 'care' : 'library');
  vent(side, 2.75, -1.95, '+x');
  vent(-side, 2.75, 1.05, '-x');

  // The source navigation marker is 20 cm beyond the model. Its centreline
  // leads to the original recessed doorway; the landing ends at the exact bound.
  const ex = row.entrance?.x || 0, door = face(ex, front + 0.13);
  B('trim', ex, 1.135, front + 0.055, 1.06, 2.01, 0.11);
  door.b('trim', 0, 1.135, 0, 1.06, 2.01, 0.08);
  door.b('door', 0, 1.125, 0.055, 0.90, 1.95, 0.055);
  door.b('glass', 0, 1.44, 0.09, 0.70, 1.12, 0.022);
  for (const s of [-1, 1]) door.b('trim', s * 0.37, 1.44, 0.113, 0.032, 1.19, 0.024);
  for (const y of [0.85, 2.00]) door.b('trim', 0, y, 0.113, 0.76, 0.035, 0.024);
  door.b('door', 0, 0.52, 0.09, 0.72, 0.49, 0.025);
  door.b('brass', 0.27, 1.07, 0.135, 0.03, 0.23, 0.04);
  door.b('brass', 0, 1.09, 0.145, 0.72, 0.028, 0.032);
  door.a('welcome', 0, 1.79, 0.116, 0.42, 0.19);
  const approachBack = front + 0.075, approachFront = D / 2;
  B('plinth', ex, 0.04, (approachBack + approachFront) / 2, 1.16, 0.08, approachFront - approachBack);
  B('trim', ex, 0.11, front + 0.28, 1.06, 0.06, 0.43);
  B('dark', ex, 0.145, front + 0.30, 0.76, 0.01, 0.26);
  light(ex + 0.77, 1.94, front);
  B('accent', ex - 0.78, 1.94, front + 0.045, 0.34, 0.20, 0.08);
  tile(care ? 'numberB' : 'numberA', ex - 0.78, 1.94, front + 0.088, 0.29, 0.15);
  B('trim', ex - 0.82, 1.39, front + 0.045, 0.39, 0.55, 0.08);
  tile(care ? 'careHours' : 'hallHours', ex - 0.82, 1.39, front + 0.088, 0.34, 0.50);

  const aw = (W - 0.50) * 0.55, awZ = D / 2 - 0.50;
  B('canopy', 0, 2.215, awZ, aw, 0.13, 1.00);
  for (let i = 0; i < 9; i++) B('trim', -aw / 2 + (i + 0.5) * aw / 9, 2.283, awZ, 0.065, 0.006, 0.99);
  B('canopy', 0, 2.145, D / 2 - 0.025, aw, 0.06, 0.05);
  for (const x of [-aw * 0.43, aw * 0.43]) {
    B('door', x, 2.055, front + 0.025, 0.045, 0.29, 0.055);
    const p = [x, 2.065, front + 0.30];
    transform(B('door', ...p, 0.035, 0.035, 0.61), { rotX: -19, about: p });
  }
  const signW = care ? 3.32 : 3.10, signY = 2.79;
  R('trim', 0, signY, front + 0.085, signW + 0.10, 0.69, 0.17, 0.025);
  const sign = decal(M.sign, 0, signY, front + 0.173, signW, 0.59, '+z');
  const slot = (care ? 2 : 0) + (expanded ? 1 : 0);
  sign.uvs = [0, (slot + 1) / 4, 1, (slot + 1) / 4, 1, slot / 4, 0, slot / 4];
  // The classical hall / welfare cross remain in the source signboard position.
  const ix = -signW * 0.34, iz = front + 0.195;
  if (care) {
    B('trim', ix, signY, iz, 0.105, 0.37, 0.028);
    B('trim', ix, signY, iz + 0.003, 0.35, 0.11, 0.028);
  } else {
    B('trim', ix, signY - 0.15, iz, 0.39, 0.045, 0.028);
    for (const x of [-0.12, 0, 0.12]) B('trim', ix + x, signY - 0.015, iz, 0.04, 0.23, 0.028);
    B('trim', ix, signY + 0.11, iz, 0.39, 0.04, 0.028);
    for (const s of [-1, 1]) transform(B('trim', ix + s * 0.09, signY + 0.19, iz, 0.23, 0.04, 0.028), { rotZ: -s * 25, about: [ix + s * 0.09, signY + 0.19, iz] });
  }

  function plant(x, z, small = false, flowers = false) {
    const r = small ? 0.125 : 0.17, ph = small ? 0.24 : 0.31;
    C('pot', x, ph / 2, z, r, ph);
    C('plinth', x, ph - 0.015, z, r + 0.012, 0.04, { caps: false });
    C('soil', x, ph + 0.008, z, r * 0.86, 0.018);
    B('leaf', x, ph + 0.16, z, 0.025, 0.30, 0.025);
    for (let i = 0; i < 4; i++) {
      const y = ph + 0.10 + i * 0.08;
      transform(B(i % 2 ? 'leafLight' : 'leaf', x, y, z, r * 1.9, 0.065, 0.12), { rotY: i * 67, rotZ: i % 2 ? -24 : 24, about: [x, y, z] });
    }
    if (flowers) for (let i = -1; i <= 1; i++) {
      const fx = x + i * 0.075, fy = ph + 0.42 - Math.abs(i) * 0.04;
      B('leaf', fx, ph + 0.27, z, 0.012, 0.30, 0.012);
      C(i ? 'blush' : 'lamp', fx, fy, z, 0.045, 0.025, { seg: 6 });
    }
  }
  function bench(x, z) {
    for (const s of [-1, 1]) {
      B('edge', x + s * 0.47, 0.22, z, 0.055, 0.44, 0.31);
      B('edge', x + s * 0.47, 0.60, z - 0.14, 0.04, 0.40, 0.045);
    }
    for (let i = -1; i <= 1; i++) B('wood', x, 0.46, z + i * 0.11, 1.22, 0.06, 0.095);
    for (const y of [0.65, 0.79]) B('wood', x, y, z - 0.13, 1.22, 0.10, 0.045);
  }
  bench(W * 0.29, D / 2 - 0.26);
  plant(-W * 0.43, D / 2 - 0.24, false, true);
  plant(W * 0.43, D / 2 - 0.24, true, expanded);
  const bx = -W * 0.275, bz = D / 2 - 0.23;
  B('edge', bx, 0.54, bz, 0.56, 0.96, 0.10);
  B('trim', bx, 0.57, bz + 0.06, 0.49, 0.76, 0.025);
  tile(care ? 'careHours' : 'hallHours', bx, 0.57, bz + 0.075, 0.44, 0.70);
  for (const s of [-1, 1]) B('edge', bx + s * 0.20, 0.055, bz, 0.05, 0.11, 0.24);
  B(expanded ? 'peach' : 'canopy', bx, 1.045, bz, 0.64, 0.07, 0.18);

  if (expanded) {
    // B has a bracketed side-window flower box; the original pane stays clear.
    const f = face(side, -0.60, '+x'), y = 1.075, n = 0.145;
    for (const u of [-0.39, 0.39]) {
      f.b('metal', u, 0.94, 0.102, 0.045, 0.06, 0.204);
      f.b('metal', u, 1.005, 0.025, 0.045, 0.19, 0.05);
    }
    f.b('wood', 0, y - 0.09, n, 1.10, 0.03, 0.19);
    f.b('wood', 0, y, n + 0.085, 1.10, 0.20, 0.02);
    f.b('wood', 0, y, n - 0.085, 1.10, 0.20, 0.02);
    for (const u of [-0.54, 0.54]) f.b('wood', u, y, n, 0.02, 0.20, 0.15);
    f.b('soil', 0, y + 0.075, n, 1.05, 0.02, 0.15);
    for (let i = -2; i <= 2; i++) {
      const u = i * 0.19, fy = 1.28 + (i % 2 ? 0.025 : 0);
      f.b('leaf', u, 1.22, n, 0.015, 0.17, 0.015);
      f.b(i % 2 ? 'leafLight' : 'leaf', u + 0.025, 1.24, n, 0.115, 0.035, 0.055);
      f.c(care ? 'blush' : 'lamp', u, fy, n, 0.042, 0.022, { axis: 'z', seg: 6 });
    }
  }

  const rear = face(0, back, '-z');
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
  light(0.78, 2.03, back, '-z');
  windowAt(-W * 0.28, 1.98, back, 1.20, 0.84, '-z', care ? 'care' : 'library');
  windowAt(W * 0.28, 1.98, back, 1.20, 0.84, '-z', care ? 'lounge' : 'hall');
  const ac = face(W * 0.28, back, '-z');
  ac.b('trim', 0, 1.04, 0.105, 0.94, 0.55, 0.21);
  ac.a('fan', 0, 1.04, 0.214, 0.86, 0.48);
  for (const x of [-0.34, 0.34]) {
    ac.b('metal', x, 0.74, 0.10, 0.045, 0.055, 0.22);
    ac.b('metal', x, 0.67, 0.026, 0.045, 0.18, 0.05);
  }
  ac.b('trim', 0.65, 1.38, 0.023, 0.055, 1.00, 0.045);
  ac.b('trim', 0.49, 0.91, 0.023, 0.32, 0.055, 0.045);
  for (const [x, m] of [[-W * 0.34, 'door'], [-W * 0.255, 'canopy']]) {
    const f = face(x, back, '-z');
    f.b(m, 0, 0.30, 0.12, 0.43, 0.60, 0.24);
    f.b('trim', 0, 0.63, 0.12, 0.47, 0.06, 0.24);
    f.a('recycle', 0, 0.37, 0.243, 0.33, 0.165);
  }
  for (const x of [-side + 0.09, side - 0.09]) {
    C('metal', x, 1.685, back - 0.09, 0.032, 3.19);
    C('metal', x, 3.28, back - 0.155, 0.032, 0.13, { axis: 'z' });
    C('metal', x, 0.09, back - 0.13, 0.032, 0.08, { axis: 'z' });
    for (const y of [0.40, 1.55, 2.80]) B('steel', x, y, back - 0.045, 0.085, 0.035, 0.09);
  }
  const vx = expanded ? W / 2 - 1.30 : W / 2 - 1.55, vz = expanded ? 0.40 : -1.70;
  const vy = expanded ? 3.21 : 3.28 + (H - 3.28) * (1 - Math.abs(vz - cz) / ((D - 0.80) / 2));
  if (expanded) B('metal', vx, vy + 0.015, vz, 0.25, 0.03, 0.25);
  else {
    const at = [vx, vy + 0.006, vz], pitch = -Math.atan2(H - 3.28, (D - 0.80) / 2) * 180 / Math.PI;
    transform(B('metal', ...at, 0.25, 0.018, 0.25), { rotX: pitch, about: at });
  }
  C('metal', vx, vy + 0.15, vz, 0.065, 0.28);
  C('edge', vx, vy + 0.30, vz, 0.10, 0.035);
  C('metal', vx, vy + 0.35, vz, 0.13, 0.065);

  return { materials, textures, bake: { strength: 0.15 } };
}

export const makeVillage = (row) => makeBuilding(row, 'village');
export const makeCare = (row) => makeBuilding(row, 'care');
