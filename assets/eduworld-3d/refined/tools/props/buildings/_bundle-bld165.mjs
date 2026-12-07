// Preserve the original hip-roof A and two-storey, posted-canopy / rooftop-gable B.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sourceComponents, importComponent } from './_bundle-bld165-source.mjs';
import { bundleTextures, SIGN_TILES, LABEL_TILES, DISPLAY_TILES } from './_bundle-bld165-art.mjs';

const linear = (c, scale = 1) => [...c.map(v => { const s = v * scale / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const same = (c, r) => r.every((v, i) => Math.abs(c[i] - v) < 0.001);
const C = {
  wall: [0.8632, 0.7758, 0.6038], trim: [0.9473, 0.8714, 0.7084], stone: [0.5776, 0.521, 0.4125],
  teal: [0.1384, 0.2623, 0.227], glass: [0.3467, 0.624, 0.5583], roof: [0.1221, 0.1779, 0.2016],
  canopy: [0.2831, 0.3663, 0.1812], clayCanopy: [0.4851, 0.159, 0.0887],
  wood: [0.6172, 0.402, 0.1651], brass: [0.6584, 0.4397, 0.147], chimney: [0.5089, 0.2874, 0.2016],
};

function stamp(material, x, y, z, w, h, facing, tile, atlasW = 512, atlasH = 256) {
  const part = decal(material, x, y, z, w, h, facing), [tx, ty, tw, th] = tile;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (tx + part.uvs[i] * tw) / atlasW;
    part.uvs[i + 1] = (ty + part.uvs[i + 1] * th) / atlasH;
  }
  return part;
}

function compact() {
  for (const p of allParts()) {
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...at, ...n, ...uv].map(v => v.toFixed(7)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...at); normals.push(...n); uvs.push(...uv); }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), gelato = row.short.includes('-08-'), index = (gelato ? 2 : 0) + (B ? 1 : 0);
  const original = sourceComponents(row.short);
  const body = original.find(c => same(c.color, C.wall) && c.size[1] > 2);
  const front = body.max[2], back = body.min[2], left = body.min[0], right = body.max[0], ex = row.entrance.x, ez = row.entrance.z;
  const sign = original.find(c => same(c.color, C.teal) && Math.abs(c.size[1] - 0.75) < 0.01);
  const canopy = original.find(c => same(c.color, B ? C.clayCanopy : C.canopy));
  const doorColor = B && !gelato ? linear(P.navy, 0.64) : [...C.teal, 1];
  const wallColor = B ? linear(gelato ? P.butter : P.peach) : (gelato ? linear(P.cream) : linear(P.butter.map((v, i) => (v + P.cream[i]) / 2)));
  const roofFactor = C.roof.map((v, i) => v / (linear(P.steel)[i] * 0.87));
  const materials = [
    { name: 'Clear warm shop render', color: wallColor },
    { name: 'Original cream window mouldings', color: [...C.trim, 1] },
    { name: 'Warm original plinth and thresholds', color: [...C.stone, 1] },
    { name: 'Original flat turquoise glass', color: [...C.glass, 1] },
    { name: 'Original slate roof with fine slate courses', color: [...roofFactor, 1], texture: 3 },
    { name: 'Original full-width sage canopy', color: [...C.canopy, 1] },
    { name: 'Original terracotta canopy and side return', color: [...C.clayCanopy, 1] },
    { name: 'Dark saturated entrance and service doors', color: doorColor },
    { name: 'Oak table, stools, bench and posts', texture: 2 },
    { name: 'Original brass hardware', color: [...C.brass, 1] },
    { name: 'Original terracotta chimney', color: [...C.chimney, 1] },
    { name: 'Korean shop signs and neighbourhood labels', texture: 0 },
    { name: 'Goods and curtains behind shop glazing', texture: 1 },
    { name: 'Sage foliage', color: linear(P.sage, 0.83) },
    { name: 'Mint foliage', color: linear(P.mint, 0.76) },
    { name: 'Strawberry painted pots', color: linear(B ? P.clay : P.blush) },
    { name: 'Warm lamp lenses', color: linear(P.butter) },
    { name: 'Grey service equipment', color: linear(P.steel, 0.80) },
    { name: 'Deep fan, soil and rubber', color: linear(P.charcoal, 0.70) },
    { name: 'Mint and butter shop accents', color: linear(gelato ? P.mint : P.blush) },
    { name: 'Original smooth slate gutters, ridge and flat roof deck', color: [...C.roof, 1] },
  ];
  const M = { wall: 0, trim: 1, stone: 2, glass: 3, roof: 4, canopy: 5, clayCanopy: 6, door: 7, wood: 8, brass: 9, chimney: 10,
    art: 11, display: 12, leaf: 13, mintLeaf: 14, pot: 15, light: 16, metal: 17, dark: 18, accent: 19, roofEdge: 20 };
  const b = (m, x, y, z, w, h, d, opts) => box(M[m], x, y, z, w, h, d, opts);
  const soft = (m, x, y, z, w, h, d, radius = 0.02) => roundedBox(M[m], x, y, z, w, h, d, radius, { seg: 1, res: 3 });
  const tube = (m, x, y, z, radius, len, axis = 'y', seg = 8) => cylinder(M[m], x, y, z, radius, len, { axis, seg, res: 5 });
  const art = (x, y, z, w, h, facing, tile) => stamp(M.art, x, y, z, w, h, facing, tile);
  const display = (c, tile, facing = '+z') => stamp(M.display, c.center[0], c.center[1], c.max[2] + 0.003, c.size[0], c.size[1], facing, tile, 256, 256);

  for (const c of original) {
    const [x, y, z] = c.center;
    // Replace the little front door in the original by a supported recess at the catalog entrance.
    const oldFrontDoor = z > front && Math.abs(x - ex) < 0.46 && c.max[1] < 1.91 && c.size[0] < 0.95;
    const signGlyph = z > sign.min[2] && y > sign.min[1] && c.max[1] < sign.max[1] && Math.abs(x - ex) < 0.85;
    const buried = B && (same(c.color, C.chimney) || (same(c.color, C.trim) && y > 3.4 && y < 3.6 && z < 0));
    const buriedFeet = c.max[1] < 0.4 && z < back + 0.3 && z > back;
    if (c === sign || oldFrontDoor || signGlyph || buried || buriedFeet) continue;
    let key = Object.keys(C).find(key => same(c.color, C[key]));
    if (key === 'teal') key = 'door';
    if (!key && c.color[0] < 0.13 && c.color[1] < 0.19) key = 'roof';
    if (key === 'roof' && c.size[1] < 0.20) key = 'roofEdge';
    const part = importComponent(c, M[key || 'trim']);
    if (key === 'roof') {
      for (let i = 0; i < part.positions.length; i += 3) {
        const n = part.normals.slice(i, i + 3), p = part.positions.slice(i, i + 3), v = i / 3;
        const sideSlope = Math.abs(n[0]) > 0.2 && Math.abs(n[2]) < 0.1;
        part.uvs[v * 2] = (sideSlope ? p[2] : p[0]) / 1.9;
        part.uvs[v * 2 + 1] = (Math.abs(n[1]) > 0.5 ? (sideSlope ? p[0] : p[2]) : p[1]) / 1.9;
      }
    }
    // Window drawings keep the full, opaque, original-colour glass behind the original thin mullions.
    if (key === 'glass' && c.size[2] < 0.06) display(c, c.center[1] > 3 ? DISPLAY_TILES.curtain : (gelato ? DISPLAY_TILES.gelato : DISPLAY_TILES.ice));
    if (key === 'glass' && c.size[0] < 0.06)
      stamp(M.display, c.max[0] + 0.003, y, z, c.size[2], c.size[1], '+x', DISPLAY_TILES.shelf, 256, 256);
    // The original cafe stools and table acquire feet rather than hovering above the pavement.
    if (c.min[1] > 0.09 && c.max[1] < 0.75 && z > front + 0.3) {
      if (c.size[0] > 0.5) tube('wood', x, 0.06, z, 0.255, 0.12, 'y', 12);
      else for (const s of [-1, 1]) b('wood', x + s * 0.075, 0.05, z, 0.045, 0.10, 0.19);
    }
  }

  // A shallow, roofed entrance recess links the catalog's offset door plane back to the shop wall.
  const depth = ez - front;
  for (const s of [-1, 1]) b('wall', ex + s * 0.435, 1.005, front + depth / 2, 0.10, 1.65, depth);
  b('trim', ex, 1.87, front + depth / 2, 0.97, 0.10, depth + 0.03);
  b('trim', ex, 1.925, front + depth / 2, 1.01, 0.05, depth + 0.04);
  for (const s of [-1, 1]) b('trim', ex + s * 0.405, 1.015, ez - 0.015, 0.07, 1.73, 0.07);
  b('trim', ex, 1.845, ez - 0.015, 0.88, 0.07, 0.07);
  b('door', ex, 1.00, ez - 0.0275, 0.74, 1.64, 0.055);
  for (const dx of [-0.23, 0, 0.23]) b('brass', ex + dx, 0.94, ez + 0.008, 0.018, 1.31, 0.012);
  for (const dx of [-0.10, 0.10]) b('brass', ex + dx, 1.00, ez + 0.035, 0.025, 0.025, 0.055);
  b('brass', ex, 1.00, ez + 0.066, 0.25, 0.035, 0.025);
  b('stone', ex, 0.09, ez - 0.07, 0.98, 0.18, 0.35);
  b('stone', ex, 0.045, ez + 0.145, 1.03, 0.09, 0.20);
  art(ex, 1.40, ez + 0.019, 0.39, 0.20, '+z', LABEL_TILES.open);
  b('door', ex - 0.63, 1.47, front + 0.039, 0.23, 0.145, 0.078);
  art(ex - 0.63, 1.47, front + 0.081, 0.21, 0.13, '+z', LABEL_TILES.number);
  b('metal', ex + 0.64, 1.76, front + 0.08, 0.12, 0.09, 0.16);
  soft('light', ex + 0.64, 1.75, front + 0.18, 0.14, 0.12, 0.075);

  // The sign retains the original elevated position and is braced to its full-width canopy.
  const sy = sign.center[1], sz = sign.center[2];
  soft('accent', ex, sy, sz, 2.28, 0.75, 0.10, 0.035);
  art(ex, sy, sz + 0.055, 2.20, 0.69, '+z', SIGN_TILES[index]);
  for (const s of [-1, 1]) b('metal', ex + s * 0.71, (canopy.max[1] + sy - 0.375) / 2, sz, 0.045, sy - 0.375 - canopy.max[1], 0.07);
  // Subtle stripes decorate a small valance while retaining the canopy's sage / terracotta slab.
  const span = canopy.size[0], pieces = 20, stripeW = span / pieces;
  for (let i = 0; i < pieces; i++) b(i % 2 ? 'trim' : (B ? 'clayCanopy' : 'canopy'), canopy.min[0] + stripeW * (i + 0.5), canopy.min[1] - 0.04,
    canopy.max[2] - 0.025, stripeW - 0.005, 0.08, 0.045);

  // Slatted waiting bench and a compact A-frame flavour menu beside the entrance.
  const benchX = right - 0.91, benchZ = front + 0.45;
  for (const x of [benchX - 0.44, benchX + 0.44]) for (const dz of [-0.11, 0.11]) b('door', x, 0.20, benchZ + dz, 0.055, 0.40, 0.055);
  for (const dz of [-0.115, 0, 0.115]) b('wood', benchX, 0.425, benchZ + dz, 1.16, 0.06, 0.095);
  for (const x of [benchX - 0.44, benchX + 0.44]) b('door', x, 0.56, benchZ - 0.16, 0.045, 0.43, 0.045);
  for (const y of [0.58, 0.72]) b('wood', benchX, y, benchZ - 0.16, 1.16, 0.105, 0.045);
  const mx = ex + 0.82, mz = front + 0.64;
  const menuCenterY = 0.43 * Math.cos(Math.PI / 15) + 0.0225 * Math.sin(Math.PI / 15);
  for (const dz of [-0.12, 0.12]) {
    const p = b('wood', mx, menuCenterY, mz + dz, 0.48, 0.86, 0.045);
    transform(p, { rotX: dz < 0 ? 12 : -12, about: [mx, menuCenterY, mz + dz] });
  }
  b('brass', mx, menuCenterY + 0.41, mz, 0.49, 0.035, 0.10);
  const menu = art(mx, menuCenterY + 0.11, mz + 0.15, 0.42, 0.54, '+z', gelato ? LABEL_TILES.gelatoMenu : LABEL_TILES.iceMenu);
  transform(menu, { rotX: -12, about: [mx, menuCenterY, mz + 0.12] });

  function plant(x, z, scale = 1, baseY = 0) {
    tube('pot', x, baseY + 0.13 * scale, z, 0.15 * scale, 0.26 * scale, 'y', 10);
    tube('pot', x, baseY + 0.255 * scale, z, 0.17 * scale, 0.045 * scale, 'y', 10);
    tube('dark', x, baseY + 0.28 * scale, z, 0.136 * scale, 0.012 * scale, 'y', 10);
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.085 * scale;
      tube('leaf', x + dx, baseY + 0.40 * scale, z, 0.012 * scale, 0.27 * scale);
      soft(i === 1 ? 'mintLeaf' : 'leaf', x + dx, baseY + (i === 1 ? 0.56 : 0.46) * scale, z, 0.20 * scale, 0.16 * scale, 0.19 * scale, 0.075 * scale);
    }
  }
  plant(right - 0.23, front + 0.62, 0.87);
  plant(left + 0.22, front + 0.42, 0.72);

  if (B) {
    // Small flower boxes rest on the original outer upper sills; the middle window stays unobstructed.
    const upper = original.filter(c => same(c.color, C.glass) && c.center[1] > 3 && c.size[2] < 0.06).sort((a, b) => a.center[0] - b.center[0]);
    for (const c of [upper[0], upper[2]]) {
      const x = c.center[0], z = front + 0.22, y = 3.20;
      for (const dx of [-0.33, 0.33]) b('metal', x + dx, y - 0.035, front + 0.14, 0.035, 0.10, 0.26);
      soft('pot', x, y + 0.07, z, 0.93, 0.15, 0.21, 0.02);
      b('dark', x, y + 0.15, z, 0.84, 0.012, 0.15);
      for (let i = 0; i < 5; i++) {
        const xx = x + (i - 2) * 0.16;
        soft(i % 2 ? 'mintLeaf' : 'leaf', xx, y + 0.22, z, 0.22, 0.16, 0.19, 0.065);
        tube(gelato ? 'light' : 'accent', xx + 0.03, y + 0.32, z + 0.025, 0.044, 0.06, 'y', 6);
      }
    }
  }

  // Rear door, service light, refuse bin and bracket-mounted condenser, all within the original outline.
  const rearDoor = original.find(c => same(c.color, C.teal) && c.center[2] < back && c.size[1] > 1);
  b('stone', rearDoor.center[0], 0.045, back - 0.12, 0.81, 0.09, 0.22);
  b('metal', rearDoor.center[0] + 0.48, 1.80, back - 0.05, 0.12, 0.08, 0.10);
  soft('light', rearDoor.center[0] + 0.48, 1.80, back - 0.12, 0.13, 0.11, 0.055);
  art(rearDoor.center[0], 1.39, rearDoor.min[2] - 0.005, 0.50, 0.16, '-z', LABEL_TILES.staff);
  const acX = right - 1.24, acY = B ? 2.90 : 1.65, acZ = back - 0.12;
  for (const x of [acX - 0.30, acX + 0.30]) b('metal', x, acY - 0.29, back - 0.10, 0.045, 0.06, 0.20);
  soft('metal', acX, acY, acZ, 0.85, 0.52, 0.18, 0.025);
  tube('dark', acX - 0.17, acY, back - 0.216, 0.18, 0.013, 'z', 12);
  for (let i = 0; i < 4; i++) {
    const p = b('metal', acX - 0.17, acY, back - 0.229, 0.33, 0.025, 0.01);
    transform(p, { rotZ: i * 45, about: [acX - 0.17, acY, back - 0.229] });
  }
  for (let i = 0; i < 5; i++) b('dark', acX + 0.23, acY - 0.15 + i * 0.065, back - 0.215, 0.19, 0.016, 0.01);
  tube('trim', acX + 0.46, acY - 0.24, back - 0.07, 0.025, 0.48);
  b('metal', acX + 0.445, acY - 0.20, back - 0.07, 0.10, 0.05, 0.05);
  tube('metal', acX + 0.48, (acY - 0.49 + 0.16) / 2, back - 0.043, 0.018, acY - 0.65);
  for (const y of [0.33, acY - 0.56]) b('metal', acX + 0.48, y, back - 0.04, 0.065, 0.025, 0.08);
  const bx = ex + 0.39;
  soft('door', bx, 0.245, back - 0.105, 0.39, 0.49, 0.18, 0.02);
  b('metal', bx, 0.495, back - 0.105, 0.43, 0.045, 0.21);
  art(bx, 0.275, back - 0.199, 0.34, 0.12, '-z', LABEL_TILES.return);
  // Meter cabinet and cable sit to the side of the service doorway, clear of its leaf.
  const meterX = ex - 0.52;
  b('metal', meterX, 1.06, back - 0.065, 0.24, 0.34, 0.13);
  tube('dark', meterX, 1.11, back - 0.138, 0.068, 0.012, 'z', 10);
  tube('metal', meterX, 0.59, back - 0.032, 0.017, 0.60);
  for (const y of [0.34, 0.82]) b('metal', meterX, y, back - 0.033, 0.055, 0.025, 0.066);
  b('brass', meterX + 0.076, 0.98, back - 0.14, 0.018, 0.045, 0.018);

  if (B) {
    // Modest upper service windows animate the rear wall with the same clean source-colour glazing.
    for (const x of [ex - 1.65, ex + 0.02]) {
      const z = back - 0.029, y = 3.48, w = 0.99, h = 0.69;
      b('trim', x, y, z, w + 0.12, h + 0.12, 0.058);
      decal(M.glass, x, y, back - 0.062, w, h, '-z');
      stamp(M.display, x, y, back - 0.065, w, h, '-z', DISPLAY_TILES.curtain, 256, 256);
      b('trim', x, y, back - 0.079, 0.035, h, 0.026);
      b('trim', x, y - 0.07, back - 0.079, w, 0.035, 0.026);
      b('trim', x, y - h / 2 - 0.06, back - 0.10, w + 0.20, 0.07, 0.18);
    }
  }

  // Thin downpipes and wall straps visibly meet the retained roof gutters.
  for (const rear of [false, true]) {
    const x = rear ? right - 0.13 : left + 0.13, z = rear ? back - 0.045 : front + 0.045, top = B ? 4.21 : 2.61;
    tube('metal', x, (top + 0.14) / 2, z, 0.026, top - 0.14);
    for (const y of [0.40, 1.45, top - 0.15]) b('metal', x, y, z, 0.09, 0.035, 0.10);
    const out = rear ? -1 : 1, end = rear ? (B ? -row.d / 2 + 0.09 : back - 0.17) : front + 0.18;
    tube('metal', x, top, (z + end) / 2, 0.026, Math.abs(end - z), 'z');
    tube('metal', x, 0.14, z + out * 0.035, 0.026, 0.07, 'z');
  }
  art(right + 0.004, 1.30, (front + back) / 2, 0.59, 0.42, '+x', LABEL_TILES.poster);

  if (B) {
    // Roof-deck water tank sits beside, and below, the source's untouched gabled roof room.
    const tx = ex + 1.30, tz = back + 1.03, floor = 4.26;
    for (const s of [-1, 1]) b('metal', tx + s * 0.27, floor + 0.075, tz, 0.07, 0.15, 0.72);
    tube('metal', tx, floor + 0.52, tz, 0.40, 0.74, 'y', 12);
    for (const y of [floor + 0.20, floor + 0.50, floor + 0.84]) tube('trim', tx, y, tz, 0.414, 0.035, 'y', 12);
    tube('metal', tx, floor + 0.91, tz, 0.43, 0.06, 'y', 12);
    tube('metal', tx, floor + 0.97, tz, 0.08, 0.06, 'y', 8);
    tube('metal', tx + 0.45, floor + 0.27, tz, 0.035, 0.54);
    tube('metal', tx + 0.40, floor + 0.53, tz, 0.035, 0.12, 'x');
    const room = original.find(c => same(c.color, C.wall) && c.min[1] > 4 && c.size[1] > 0.5);
    b('door', room.center[0], 4.58, room.max[2] + 0.016, 0.45, 0.49, 0.032);
    for (let i = 0; i < 4; i++) b('metal', room.center[0], 4.42 + i * 0.105, room.max[2] + 0.04, 0.35, 0.027, 0.022);
    art(ex + 0.95, 2.71, front + 0.008, 0.36, 0.38, '+z', LABEL_TILES.upstairs);
  }

  compact();
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
