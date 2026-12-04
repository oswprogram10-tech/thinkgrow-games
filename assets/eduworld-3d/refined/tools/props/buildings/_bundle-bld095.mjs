// 향신료 전문점: the original hip-roof shop and its two-storey, gabled-rooftop variant.
// Structural coordinates follow the source meshes; all street furniture fits inside the catalog bounds.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, roofTexture, labelTexture, drawing } from '../../style.mjs';

const mix = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const SOFT = { seg: 1, res: 10 };
const rotate = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function boundsBox(mat, x0, y0, z0, x1, y1, z1) {
  return box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
}

function faceGroup(facing, x, y, z, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: rotate[facing], move: [x, y, z] });
}

function facet(material, vertices, uv = 1.25) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n); n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => Math.abs(n[0]) > 0.5 ? [p[2] / uv, p[0] / uv] : [p[0] / uv, p[2] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

let sharedTextures;
async function textures() {
  // Identical texture bytes for both shops; the body, canopy, sign frame and door use variant colours.
  sharedTextures ??= Promise.all([
    woodTexture('oak', { size: 128, marks: false }),
    roofTexture(mix(PALETTE.navy, PALETTE.teal, 0.18), { size: 256, rows: 7, seed: 95 }),
    labelTexture([
      { text: '향신료 전문점', size: 57, color: '#345957' },
      { text: '고춧가루 · 참깨 · 허브', size: 24, color: '#806246' },
    ], { width: 512, height: 208, paper: '#f2ead6', border: '#ceb070', radius: 6, out: [512, 208] }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#345957">
        <text x="64" y="36" font-size="28">12-1</text><text x="192" y="36" font-size="28">12-2</text>
        <text x="64" y="98" font-size="23">영업중</text><text x="192" y="98" font-size="23">후문</text>
        <text x="64" y="163" font-size="21">향신료</text><text x="192" y="163" font-size="21">허브</text>
        <text x="64" y="228" font-size="20">재활용</text><text x="192" y="228" font-size="20">매일 신선</text>
      </g><g stroke="#ceb070" fill="none" stroke-width="3">
        <rect x="4" y="4" width="120" height="54" rx="7"/><rect x="132" y="4" width="120" height="54" rx="7"/>
        <rect x="4" y="68" width="120" height="54" rx="7"/><rect x="132" y="68" width="120" height="54" rx="7"/>
      </g></svg>`, 256, 256),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.h > 4;
  const materials = [];
  const material = (name, c, extra = {}) => { materials.push({ name, color: c, ...extra }); return materials.length - 1; };
  const WALL = material(B ? 'Peach painted render' : 'Warm butter painted render',
    B ? linear(mix(PALETTE.cream, PALETTE.peach, 0.63)) : [0.863, 0.776, 0.604, 1]);
  const TRIM = material('Ivory frames, original 65 mm borders and 35 mm mullions', [0.947, 0.871, 0.708, 1]);
  const INNER = material('Warm ivory curtain', linear(PALETTE.ivory));
  const STONE = material('Sandstone threshold and plinth', linear(PALETTE.sand));
  const DOOR = material(B ? 'Ink blue door and sign frame' : 'Deep green door and sign frame',
    B ? linear(PALETTE.navy) : [0.138, 0.262, 0.227, 1]);
  const CANOPY = material(B ? 'Original terracotta canopy' : 'Original sage canopy',
    B ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1]);
  const GLASS = material('Original clean jade glazing backdrop', [0.347, 0.624, 0.558, 1]);
  const CLEAR = material('Clean flat shopfront glass', [0.347, 0.624, 0.558, 0.16], { alpha: 'blend' });
  const WOOD = material('Oak counters, bench and canopy posts', [1, 1, 1, 1], { texture: 0 });
  const ROOF = material('Blue slate tiled roof', [1, 1, 1, 1], { texture: 1 });
  const SLATE = material('Slate roof edging and gutters', [0.122, 0.178, 0.202, 1]);
  const SIGN = material('Korean spice shop sign', [1, 1, 1, 1], { texture: 2 });
  const LABEL = material('Shared neighbourhood label atlas', [1, 1, 1, 1], { texture: 3 });
  const BRASS = material('Brass door hardware and jar lids', linear(PALETTE.brass));
  const METAL = material('Matte warm grey utility metal', linear(PALETTE.warmGrey));
  const DARK = material('Fan recess, soil and small hinges', linear(PALETTE.charcoal));
  const CLAY = material('Terracotta pots and red pepper', linear(PALETTE.clay));
  const HERB = material('Herbs, tea and sage leaves', linear(mix(PALETTE.sage, PALETTE.teal, 0.40)));
  const GOLD = material('Turmeric and sesame', linear(PALETTE.butter));
  const TEAL = material('Mint green painted water tank and recycling bin', linear(PALETTE.teal));
  const LIGHT = material('Warm porch light', linear(PALETTE.butter));

  const fx = B ? -0.1375 : 0, front = B ? 1.30855 : 1.67, back = B ? -2.38355 : -2.30;
  const left = B ? -2.6351 : -2.23, right = B ? 2.3601 : 2.23, eave = B ? 4.13 : 2.63;
  const bodyWidth = right - left, bodyDepth = front - back, zc = (front + back) / 2;
  const entrance = row.entrance || { x: fx, z: B ? 2.20855 : 2.32, nx: 0, nz: 1 };

  function tag(x, y, z, w, h, col, line, facing = '+z') {
    const p = decal(LABEL, x, y, z, w, h, facing);
    p.uvs = [col / 2, (line + 1) / 4, (col + 1) / 2, (line + 1) / 4,
      (col + 1) / 2, line / 4, col / 2, line / 4];
  }

  function window(facing, x, y, z, w, h, shop = false, plant = false) {
    faceGroup(facing, x, y, z, () => {
      const iw = w - 0.13, ih = h - 0.13;
      box(GLASS, 0, 0, 0.018, iw, ih, 0.022);
      for (const s of [-1, 1]) {
        box(TRIM, s * (w / 2 - 0.0325), 0, 0.1025, 0.065, h, 0.075);
        box(TRIM, 0, s * (h / 2 - 0.0325), 0.1025, iw, 0.065, 0.075);
      }
      box(TRIM, 0, -h / 2 - 0.005, 0.11, w + 0.09, 0.07, 0.19);
      if (shop) {
        // The opaque jade backing keeps the original window colour. Goods sit behind the full clear front pane.
        for (const yy of [-0.30, 0.17]) {
          box(WOOD, 0, yy - 0.075, 0.065, iw - 0.04, 0.035, 0.075);
          for (let i = 0; i < 5; i++) {
            const xx = (i - 2) * (iw - 0.15) / 5, hh = 0.13 + 0.025 * (i % 3);
            box([CLAY, GOLD, HERB][i % 3], xx, yy + hh / 2 - 0.05, 0.071, 0.105, hh, 0.046);
            box(BRASS, xx, yy + hh - 0.043, 0.071, 0.114, 0.018, 0.052);
            box(INNER, xx, yy + hh / 2 - 0.043, 0.097, 0.069, 0.038, 0.004);
          }
        }
      } else {
        for (const s of [-1, 1]) box(INNER, s * (iw / 2 - 0.09), 0.015, 0.065, 0.13, ih - 0.06, 0.025);
        if (plant) {
          box(CLAY, 0.19, -ih / 2 + 0.08, 0.065, 0.13, 0.13, 0.07);
          for (const s of [-1, 1]) transform(box(HERB, 0.19 + s * 0.045, -ih / 2 + 0.22, 0.07, 0.06, 0.18, 0.025),
            { rotZ: s * 30, about: [0.19, -ih / 2 + 0.14, 0.07] });
        }
      }
      decal(CLEAR, 0, 0, 0.122, iw, ih, '+z');
      box(TRIM, 0, 0, 0.142, 0.035, ih, 0.024);
      box(TRIM, 0, -0.0475, 0.142, iw, 0.035, 0.024);
    });
  }

  // Narrow shell walls retain every closed original face, avoiding buried nested boxes in the shade bake.
  boundsBox(STONE, left - 0.075, 0, back - 0.075, right + 0.075, 0.18, front + 0.075);
  box(WALL, fx, (0.18 + eave) / 2, back + 0.06, bodyWidth, eave - 0.18, 0.12);
  box(WALL, fx, (0.18 + eave) / 2, front - 0.06, bodyWidth, eave - 0.18, 0.12);
  for (const xx of [left + 0.06, right - 0.06]) box(WALL, xx, (0.18 + eave) / 2, zc, 0.12, eave - 0.18, bodyDepth - 0.24);
  box(INNER, fx, eave - 0.045, zc, bodyWidth - 0.24, 0.08, bodyDepth - 0.24);
  for (const xx of [left + 0.04, right - 0.04]) box(TRIM, xx, (eave + 0.18) / 2, front + 0.014, 0.08, eave - 0.18, 0.028);

  if (!B) {
    // Six original roof triangles: a true four-sided hip, with its 2.43 m ridge and unchanged 70 cm rise.
    const l = -2.43, r = 2.43, z0 = -2.5, z1 = 1.87, y = 2.63, h = row.h;
    facet(ROOF, [[l, y, z1], [r, y, z1], [1.215, h, -0.315], [-1.215, h, -0.315]]);
    facet(ROOF, [[r, y, z0], [l, y, z0], [-1.215, h, -0.315], [1.215, h, -0.315]]);
    facet(ROOF, [[r, y, z1], [r, y, z0], [1.215, h, -0.315]]);
    facet(ROOF, [[l, y, z0], [l, y, z1], [-1.215, h, -0.315]]);
    for (const zz of [z0, z1]) box(SLATE, 0, 2.63, zz, 4.86, 0.12, 0.10);
    for (const xx of [-2.43, 2.43]) box(SLATE, xx, 2.63, -0.315, 0.10, 0.12, 4.37);
    cylinder(SLATE, 0, row.h - 0.022, -0.315, 0.022, 2.43, { axis: 'x', seg: 8, res: 10 });
    box(CANOPY, 0, 2.015, 2.1, 4.66, 0.13, 0.90);
    // Low roof vent remains below the hip ridge.
    cylinder(METAL, 0.65, 2.91, -1.88, 0.07, 0.22, { seg: 8, res: 10 });
    box(SLATE, 0.65, 3.035, -1.88, 0.23, 0.05, 0.23);
  } else {
    boundsBox(SLATE, -2.8351, 4.13, -2.58355, 2.5601, 4.26, 1.50855);
    for (const xx of [-2.8351, 2.5601]) box(WALL, xx, 4.27, -0.5375, 0.10, 0.28, 4.0921);
    for (const zz of [-2.58355, 1.50855]) box(WALL, fx, 4.27, zz, 5.3952, 0.28, 0.10);
    boundsBox(STONE, -2.36044, 4.14, -2.36625, -0.41216, 4.30, -0.18559);
    boundsBox(WALL, -2.28544, 4.30, -2.29125, -0.48716, 4.95, -0.26059);
    prism(ROOF, SLATE, -1.3863, 4.95, -1.27592, 2.19828, 2.43066, 0.70, { ridge: 'x', slab: 0.06, res: 0, uv: 1.25 });
    for (const zz of [-2.49125, -0.06059]) box(SLATE, -1.3863, 4.90, zz, 2.19828, 0.12, 0.09);
    const ridge = cylinder(SLATE, -1.3863, 5.675, -1.27592, (row.h - 5.675) / Math.cos(Math.PI / 6), 2.19828,
      { axis: 'x', seg: 6, res: 10 });
    transform(ridge, { rotX: 30, about: [-1.3863, 5.675, -1.27592] });
    box(CANOPY, fx, 2.215, 1.95855, 5.4452, 0.13, 1.35);
    box(CANOPY, 2.5601, 2.215, -0.5375, 0.65, 0.13, 3.9421);
    for (const xx of [-2.7601, 2.4851]) {
      box(WOOD, xx, 1.075, 2.53355, 0.10, 2.15, 0.10);
      const braceZ = (2.53355 + 2.16) / 2, braceY = (1.78 + 2.15) / 2;
      transform(box(WOOD, xx, braceY, braceZ, 0.065, 0.065, Math.hypot(0.37, 0.37355)),
        { rotX: Math.atan2(0.37, 0.37355) * 180 / Math.PI, about: [xx, braceY, braceZ] });
    }
    for (const xx of [-1.68601, -0.1375, 1.36106]) window('+z', xx, 3.555, front, 1.12904, 0.75, false, xx > 0);
    for (const xx of [-1.68601, 1.36106]) {
      box(WOOD, xx, 3.095, front + 0.18, 0.66, 0.13, 0.18);
      box(DARK, xx, 3.163, front + 0.18, 0.60, 0.008, 0.14);
      for (const s of [-1, 1]) box(METAL, xx + s * 0.23, 3.065, front + 0.10, 0.04, 0.16, 0.21);
      for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
        const lx = xx + i * 0.20, ly = 3.225;
        transform(box(HERB, lx + s * 0.026, ly, front + 0.18, 0.06, 0.16, 0.055),
          { rotZ: s * 24, about: [lx, 3.16, front + 0.18] });
      }
    }
    // Small access hatch on the original rooftop structure, and a Korean rooftop water tank beside it.
    box(DOOR, -1.39, 4.60, -0.23859, 0.44, 0.53, 0.044);
    box(BRASS, -1.25, 4.59, -0.20759, 0.03, 0.07, 0.02);
    for (const xx of [1.20, 1.62]) box(METAL, xx, 4.33, -1.45, 0.07, 0.14, 0.48);
    cylinder(TEAL, 1.41, 4.67, -1.45, 0.34, 0.60, { seg: 12, res: 10 });
    for (const yy of [4.39, 4.94]) cylinder(TRIM, 1.41, yy, -1.45, 0.35, 0.035, { seg: 12, res: 10 });
    cylinder(TEAL, 1.41, 4.985, -1.45, 0.29, 0.045, { seg: 12, res: 10 });
    cylinder(METAL, 1.73, 4.42, -1.45, 0.027, 0.32, { seg: 8, res: 10 });
  }

  const windowX = B ? [-1.68601, 1.36106] : [-1.3826, 1.338];
  for (const xx of windowX) window('+z', xx, 1.155, front, B ? 1.32885 : 1.2004, 1.21, true);
  for (const zz of B ? [-1.53437, 0.27476] : [-1.3869, 0.5584]) window('+x', right, 1.14, zz, 0.78, 0.98, false, zz > 0);

  // The actual door leaf faces +z at the supplied entrance, connected to the original face by a glazed porch.
  const ex = entrance.x, ez = entrance.z, porchDepth = ez - front, canopyBottom = B ? 2.15 : 1.95;
  const porchTop = canopyBottom - 0.05, frameHeight = porchTop - 0.18;
  box(STONE, ex, 0.15, (front + ez) / 2, 0.90, 0.06, porchDepth);
  for (const s of [-1, 1]) {
    box(DOOR, ex + s * 0.421, 0.43, front + porchDepth / 2, 0.038, 0.50, porchDepth);
    for (const zz of [front + 0.0225, ez - 0.0225]) box(DOOR, ex + s * 0.421, 0.18 + frameHeight / 2, zz, 0.045, frameHeight, 0.045);
    box(GLASS, ex + s * 0.444, (0.705 + porchTop - 0.025) / 2, front + porchDepth / 2,
      0.008, porchTop - 0.73, porchDepth - 0.08);
    box(TRIM, ex + s * 0.444, 0.68, front + porchDepth / 2, 0.045, 0.05, porchDepth);
    box(TRIM, ex + s * 0.444, porchTop - 0.025, front + porchDepth / 2, 0.045, 0.05, porchDepth);
    box(TRIM, ex + s * 0.40, 0.18 + frameHeight / 2, ez + 0.013, 0.08, frameHeight, 0.07);
  }
  box(DOOR, ex, 0.88, ez - 0.03, 0.72, 1.40, 0.06);
  box(GLASS, ex, 1.30, ez + 0.004, 0.55, 0.39, 0.008);
  for (const s of [-1, 0, 1]) box(BRASS, ex + s * 0.216, 0.61, ez + 0.008, 0.018, 0.69, 0.012);
  box(TRIM, ex, porchTop - 0.025, ez + 0.013, 0.88, 0.05, 0.07);
  box(GLASS, ex, (1.6075 + porchTop - 0.05) / 2, ez - 0.003, 0.72, porchTop - 1.6575, 0.025);
  box(TRIM, ex, 1.59, ez + 0.013, 0.72, 0.035, 0.07);
  box(BRASS, ex + 0.25, 0.97, ez + 0.039, 0.026, 0.18, 0.045);
  tag(ex - 0.04, 1.30, ez + 0.014, 0.28, 0.14, 0, 1);
  box(CANOPY, ex, canopyBottom - 0.025, (front + ez) / 2, 0.97, 0.05, porchDepth + 0.035);
  const maxFront = row.d / 2;
  boundsBox(STONE, ex - 0.48, 0, ez - 0.06, ex + 0.48, 0.08, Math.min(ez + 0.23, maxFront));
  boundsBox(TRIM, ex - 0.45, 0.08, ez - 0.045, ex + 0.45, 0.15, Math.min(ez + 0.14, maxFront));
  box(DOOR, ex - 0.65, 1.78, front + 0.027, 0.31, 0.19, 0.054);
  tag(ex - 0.65, 1.78, front + 0.057, 0.285, 0.15, B ? 1 : 0, 0);
  box(METAL, ex + 0.64, 1.73, front + 0.03, 0.13, 0.22, 0.06);
  box(LIGHT, ex + 0.64, 1.73, front + 0.08, 0.095, 0.15, 0.05);
  box(SLATE, ex + 0.64, 1.85, front + 0.06, 0.18, 0.035, 0.13);

  // Sign stays at the original location, just above the full-width canopy; brackets reach the facade.
  const sy = B ? 2.705 : 2.545, sz = B ? 1.70355 : 2.065;
  for (const xx of [fx - 0.54, fx + 0.54]) box(DOOR, xx, sy - 0.13, (front + sz) / 2, 0.055, 0.09, sz - front);
  roundedBox(DOOR, fx, sy, sz, 1.65, 0.75, 0.09, 0.016, SOFT);
  decal(SIGN, fx, sy, sz + 0.049, 1.54, 0.64, '+z');

  // Real rear door: four separate frame bars, a panelled leaf, hardware, light and two shallow steps.
  const bx = B ? -1.58611 : -1.2934;
  faceGroup('-z', bx, 0, back, () => {
    for (const s of [-1, 1]) box(TRIM, s * 0.365, 0.965, 0.04, 0.08, 1.57, 0.08);
    box(TRIM, 0, 1.71, 0.04, 0.65, 0.08, 0.08);
    box(DOOR, 0, 0.905, 0.105, 0.65, 1.45, 0.06);
    for (const xx of [-0.195, 0, 0.195]) box(BRASS, xx, 0.905, 0.143, 0.018, 1.25, 0.012);
    box(BRASS, 0.21, 0.91, 0.168, 0.025, 0.12, 0.04);
    box(STONE, 0, 0.045, 0.125, 0.87, 0.09, 0.25);
    box(TRIM, 0, 0.135, 0.105, 0.78, 0.09, 0.19);
    box(METAL, 0, 1.91, 0.025, 0.13, 0.16, 0.05);
    box(LIGHT, 0, 1.91, 0.067, 0.09, 0.11, 0.04);
    tag(0.67, 1.44, 0.007, 0.32, 0.17, 1, 1);
  });

  // Original counter and four spice jars, refined with cupboard doors, labels and proper feet.
  const cx = B ? -1.73596 : -1.4272, cz = B ? 1.88855 : 2.25;
  box(WOOD, cx, 0.375, cz, 1.05, 0.55, 0.45);
  roundedBox(WOOD, cx, 0.65, cz, 1.08, 0.045, 0.47, 0.009, SOFT);
  for (const xx of [cx - 0.43, cx + 0.43]) for (const zz of [cz - 0.14, cz + 0.14]) box(WOOD, xx, 0.06, zz, 0.055, 0.12, 0.055);
  for (const xx of [cx - 0.26, cx + 0.26]) {
    box(TRIM, xx, 0.36, cz + 0.229, 0.45, 0.36, 0.012);
    box(WOOD, xx, 0.36, cz + 0.240, 0.39, 0.29, 0.014);
    box(BRASS, xx, 0.46, cz + 0.257, 0.07, 0.018, 0.018);
  }
  for (let i = 0; i < 4; i++) {
    const xx = cx - 0.375 + i * 0.25;
    cylinder([GOLD, HERB, CLAY, GOLD][i], xx, 0.735, cz, 0.08, 0.125, { seg: 8, res: 10 });
    cylinder(BRASS, xx, 0.807, cz, 0.083, 0.022, { seg: 8, res: 10 });
    box(INNER, xx, 0.738, cz + 0.077, 0.083, 0.047, 0.008);
  }
  tag(cx, 0.33, cz + 0.252, 0.39, 0.17, 0, 2);

  // Dried herbs hang from a hook under the original canopy beside the spice counter.
  const herbX = left + 0.16, herbZ = front + 0.22;
  box(BRASS, herbX, canopyBottom - 0.012, herbZ, 0.08, 0.024, 0.08);
  cylinder(BRASS, herbX, canopyBottom - 0.14, herbZ, 0.012, 0.26, { seg: 6, res: 10 });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, yy = canopyBottom - 0.34 - (i % 2) * 0.035;
    const sprig = box(i % 2 ? HERB : CLAY, herbX + Math.cos(a) * 0.046, yy, herbZ + Math.sin(a) * 0.046, 0.04, 0.22, 0.035);
    transform(sprig, { rotZ: i % 2 ? 14 : -14, about: [herbX, canopyBottom - 0.23, herbZ] });
  }

  function bench(x, z, width) {
    for (const xx of [x - width * 0.39, x + width * 0.39]) {
      for (const zz of [z - 0.10, z + 0.10]) box(DOOR, xx, 0.205, zz, 0.045, 0.41, 0.045);
      box(DOOR, xx, 0.545, z - 0.12, 0.04, 0.35, 0.04);
    }
    for (const zz of [-0.10, 0, 0.10]) box(WOOD, x, 0.43, z + zz, width, 0.045, 0.083);
    for (const yy of [0.58, 0.70]) box(WOOD, x, yy, z - 0.12, width, 0.085, 0.035);
  }
  bench(B ? 1.35 : 1.22, B ? 2.30 : 2.28, B ? 1.0 : 1.02);

  function plant(x, z, scale = 1) {
    cylinder(CLAY, x, 0.14 * scale, z, 0.135 * scale, 0.28 * scale, { seg: 8, res: 10 });
    cylinder(BRASS, x, 0.265 * scale, z, 0.144 * scale, 0.035 * scale, { seg: 8, res: 10 });
    cylinder(DARK, x, 0.279 * scale, z, 0.12 * scale, 0.008, { seg: 8, res: 10 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const leaf = box(HERB, x + Math.cos(a) * 0.06 * scale, 0.395 * scale, z + Math.sin(a) * 0.06 * scale,
        0.075 * scale, 0.26 * scale, 0.035 * scale);
      transform(leaf, { rotZ: 22, rotY: -i * 72, about: [x, 0.29 * scale, z] });
    }
  }
  plant(B ? 2.12 : 2.04, B ? 2.03 : 2.21);
  plant(B ? -2.41 : -2.10, B ? 1.91 : 2.11, 0.72);

  // Drainpipes join the original eaves/parapet. Each wall bracket reaches both wall and pipe.
  for (const xx of [left + 0.17, right - 0.16]) {
    const pz = back - 0.04;
    cylinder(METAL, xx, (eave + 0.10) / 2, pz, 0.031, eave - 0.10, { seg: 8, res: 10 });
    cylinder(METAL, xx, eave - 0.08, back - 0.10, 0.031, 0.18, { axis: 'z', seg: 8, res: 10 });
    for (const yy of B ? [0.42, 2.0, 3.69] : [0.42, 1.35, 2.35]) box(SLATE, xx, yy, back - 0.025, 0.085, 0.045, 0.09);
  }

  function ac(facing, x, y, z) {
    faceGroup(facing, x, y, z, () => {
      box(INNER, 0, 0, 0.10, 0.72, 0.46, 0.20);
      cylinder(DARK, -0.13, 0, 0.218, 0.155, 0.022, { axis: 'z', seg: 12, res: 10 });
      cylinder(METAL, -0.13, 0, 0.234, 0.035, 0.022, { axis: 'z', seg: 8, res: 10 });
      for (let i = -3; i <= 3; i++) box(INNER, -0.13, i * 0.038, 0.238, 0.28, 0.013, 0.012);
      for (let i = -2; i <= 2; i++) box(METAL, 0.235, i * 0.043, 0.207, 0.14, 0.016, 0.012);
      for (const xx of [-0.27, 0.27]) box(METAL, xx, -0.265, 0.095, 0.045, 0.07, 0.24);
      const drainBottom = 0.14 - y, drainTop = -0.23;
      cylinder(TRIM, 0.31, (drainBottom + drainTop) / 2, 0.04, 0.018, drainTop - drainBottom, { seg: 8, res: 10 });
      box(METAL, 0.31, 0.13 - y, 0.025, 0.10, 0.07, 0.05);
    });
  }
  if (B) ac('-z', 0.50, 2.72, back);
  else ac('-x', left, 1.55, -0.83);

  faceGroup('-z', B ? -0.41 : 0.18, 1.14, back, () => {
    box(METAL, 0, 0, 0.045, 0.32, 0.42, 0.09);
    box(INNER, 0, 0.055, 0.095, 0.25, 0.20, 0.014);
    for (const xx of [-0.07, 0, 0.07]) box(DARK, xx, 0.06, 0.106, 0.027, 0.054, 0.008);
    cylinder(METAL, 0, 0.57, 0.023, 0.014, 0.72, { seg: 6, res: 10 });
    box(METAL, 0, 0.94, 0.025, 0.08, 0.045, 0.05);
  });

  // Compact recycling bin at the service side, with a lid and a shared Korean label.
  const binX = B ? 1.64 : 1.50, binZ = back - 0.105;
  cylinder(TEAL, binX, 0.22, binZ, 0.13, 0.44, { seg: 8, res: 10 });
  cylinder(DOOR, binX, 0.455, binZ, 0.14, 0.035, { seg: 8, res: 10 });
  tag(binX, 0.24, binZ - 0.135, 0.20, 0.105, 0, 3, '-z');

  // Original/refined comparison: the default 0.55 bake darkened the walls under the roof bounds.
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
