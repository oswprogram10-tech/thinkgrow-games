import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, labelTexture, drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const hex = c => `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;

function polygon(material, vertices) {
  const [a, b, c] = vertices;
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const length = Math.hypot(...n) || 1, normal = n.map(v => v / length);
  const positions = vertices.flat(), normals = vertices.flatMap(() => normal);
  const uvs = vertices.flatMap(([x, y, z]) => [x, z]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function hipRoof(material, width, depth, eaveY, ridgeY, ridgeHalf, cz = 0) {
  const x = width / 2, z = depth / 2, rx = ridgeHalf;
  const lf = [-x, eaveY, z], rf = [x, eaveY, z], rb = [x, eaveY, -z], lb = [-x, eaveY, -z];
  const lr = [-rx, ridgeY, cz], rr = [rx, ridgeY, cz];
  const faces = [[lf, rf, rr, lr], [rb, lb, lr, rr], [lf, lr, lb], [rf, rb, rr]];
  const thickness = 0.085;
  for (const face of faces) {
    polygon(material, face);
    polygon(material, face.map(([px, py, pz]) => [px, py - thickness, pz]).reverse());
    for (let i = 0; i < face.length; i++) {
      const a = face[i], b = face[(i + 1) % face.length];
      polygon(material, [a, b, [b[0], b[1] - thickness, b[2]], [a[0], a[1] - thickness, a[2]]]);
    }
  }
}

function crop(mat, x, y, z, w, h, facing, [u, v, tw, th]) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [a, b] = [(u + tw) / 256, (v + th) / 256];
  p.uvs = [u / 256, b, a, b, a, v / 256, u / 256, v / 256];
  return p;
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row;
  const WALL = 0, ROOF = 1, GLASS = 2, SIGN = 3, ROOM = 4, WOOD = 5, TRIM = 6, STONE = 7;
  const DOOR = 8, METAL = 9, DARK = 10, LIGHT = 11, LEAF = 12, POT = 13, AC = 14, TILE = 15;
  const BRASS = 16, PEACH = 17, MINT = 18, PORCH = 19;
  const ink = c => `rgb(${c.join(',')})`;

  const textures = [
    await plasterTexture(P.sand.map((v, i) => Math.round((v + P.cream[i]) / 2)), { seed: 121, size: 128 }),
    await roofTexture(P.navy.map((v, i) => Math.round(v * 0.6 + P.warmGrey[i] * 0.4)), { seed: 129, rows: 5, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 137, size: 128 }),
    await labelTexture([
      { text: '온천휴양관', size: 84, color: hex(P.charcoal) },
      { text: '따뜻한 쉼 · 온천과 휴식', size: 28, color: hex(P.teal) },
    ], { width: 560, height: 132, paper: hex(P.ivory), border: hex(P.brass), radius: 14, out: [512, 120] }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${ink(P.ivory)}"/>
      <rect x="0" y="0" width="128" height="156" fill="${ink(P.sky)}"/>
      <rect x="8" y="10" width="112" height="139" rx="4" fill="${ink(P.navy)}"/>
      <path d="M10 52h108M10 99h108M10 143h108" stroke="${ink(P.sand)}" stroke-width="6"/>
      <g fill="${ink(P.peach)}"><rect x="18" y="20" width="37" height="26" rx="4"/><rect x="67" y="20" width="44" height="26" rx="4"/><rect x="25" y="65" width="43" height="25" rx="4"/><rect x="76" y="65" width="35" height="25" rx="4"/></g>
      <g fill="${ink(P.mint)}"><rect x="20" y="108" width="40" height="27" rx="4"/><rect x="69" y="108" width="42" height="27" rx="4"/></g>
      <rect x="136" y="0" width="120" height="156" fill="${ink(P.cream)}"/>
      <rect x="145" y="12" width="102" height="128" rx="5" fill="${ink(P.teal)}"/>
      <path d="M158 65h76M167 59q-15-18 0-35m27 35q-15-18 0-35m27 35q-15-18 0-35M162 76q34 25 67 0" fill="none" stroke="${ink(P.ivory)}" stroke-width="6" stroke-linecap="round"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect y="163" width="124" height="38" rx="4" fill="${ink(P.teal)}"/><text x="62" y="190" font-size="24" fill="${ink(P.ivory)}">영업중</text>
        <rect x="132" y="163" width="124" height="38" rx="4" fill="${ink(P.navy)}"/><text x="194" y="190" font-size="24" fill="${ink(P.ivory)}">12-3</text>
        <rect y="210" width="124" height="43" rx="4" fill="${ink(P.sand)}"/><text x="62" y="237" font-size="20" fill="${ink(P.charcoal)}">수건 반납</text>
        <rect x="132" y="210" width="124" height="43" rx="4" fill="${ink(P.peach)}"/><text x="194" y="237" font-size="20" fill="${ink(P.charcoal)}">온천 안내</text>
      </g>
    </svg>`, 256, 256),
  ];

  const materials = [
    { name: 'Warm cream plaster', texture: 0 },
    { name: 'Blue-grey hip roof tiles', texture: 1 },
    { name: 'Opaque spa glass', texture: 2 },
    { name: '온천휴양관 signboard', texture: 3 },
    { name: 'Bathhouse room and notices', texture: 4 },
    { name: 'Oak porch timber', color: rgba(WOODS.oak.base) },
    { name: 'Ivory window trim', color: rgba(P.ivory) },
    { name: 'Warm grey stone', color: rgba(P.warmGrey) },
    { name: 'Teal entrance door', color: rgba(P.teal) },
    { name: 'Galvanized metal', color: rgba(P.steel) },
    { name: 'Charcoal fittings', color: rgba(P.charcoal) },
    { name: 'Warm entrance lamps', color: rgba(P.butter, 1.08) },
    { name: 'Sage leaves', color: rgba(P.sage) },
    { name: 'Terracotta pots', color: rgba(P.clay) },
    { name: 'White AC casing', color: rgba(P.white) },
    { name: 'Sandstone tiles', color: rgba(P.sand) },
    { name: 'Brass handles', color: rgba(P.brass) },
    { name: 'Peach towel', color: rgba(P.peach) },
    { name: 'Mint recycling bins', color: rgba(P.mint) },
    { name: 'Dark walnut porch timber', color: rgba(WOODS.walnut.base) },
  ];

  // A broad two-storey neighbourhood bathhouse, preserving the hipped roof and deep timber porch.
  const front = D / 2, wallFront = 2.54, wallBack = -2.56, wallW = W - 0.62;
  const wallDepth = wallFront - wallBack, doorX = entrance?.x ?? 0;
  box(STONE, 0, 0.09, 0, W - 0.08, 0.18, D);
  box(TILE, 0, 0.20, 0, wallW + 0.12, 0.08, wallDepth + 0.12);
  box(WALL, 0, 1.64, (wallFront + wallBack) / 2, wallW, 2.88, wallDepth, { uv: 1.7, res: 0.82 });
  box(STONE, 0, 0.37, 0, wallW + 0.08, 0.27, wallDepth + 0.08);
  box(TRIM, 0, 2.10, wallFront + 0.045, wallW, 0.085, 0.07);
  box(TRIM, 0, 3.095, wallFront + 0.045, wallW + 0.05, 0.075, 0.07);

  // The hipped roof sits over the bathhouse body, leaving the street porch visible in front.
  const roofD = D - 0.98, roofZ = -0.04, roofFront = roofZ + roofD / 2, roofBack = roofZ - roofD / 2;
  hipRoof(ROOF, W, roofD, 3.17, H, 1.47, roofZ);
  box(ROOF, 0, 4.405, roofZ, 3.00, 0.05, 0.10);
  box(DARK, 0, 3.125, roofFront - 0.055, W - 0.08, 0.10, 0.10);
  box(DARK, 0, 3.125, roofBack + 0.055, W - 0.08, 0.10, 0.10);
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) box(DARK, x, 3.125, roofZ, 0.10, 0.10, roofD - 0.08);

  function window(facing, x, y, z, w, h, withRoom = false) {
    const side = facing.endsWith('x'), sign = facing[0] === '+' ? 1 : -1;
    const right = facing === '+z' ? [1, 0] : facing === '-z' ? [-1, 0] : facing === '+x' ? [0, -1] : [0, 1];
    const put = (mat, u, yy, ww, hh, depth, offset) => {
      const bx = x + right[0] * u + (side ? sign * offset : 0);
      const bz = z + right[1] * u + (side ? 0 : sign * offset);
      box(mat, bx, yy, bz, side ? depth : ww, hh, side ? ww : depth);
    };
    const at = offset => [x + (side ? sign * offset : 0), z + (side ? 0 : sign * offset)];
    const darkAt = at(0.038), glassAt = at(0.089), trimAt = at(0.105);
    put(DARK, 0, y, w + 0.13, h + 0.14, 0.075, 0.038);
    const [gx, gz] = glassAt;
    decal(GLASS, gx, y, gz, w, h, facing);
    if (withRoom) crop(ROOM, gx + (side ? sign * 0.004 : 0), y - h * 0.16,
      gz + (side ? 0 : sign * 0.004), w - 0.12, h * 0.53, facing, [0, 0, 128, 156]);
    for (const u of [-w / 2, w / 2]) put(TRIM, u, y, 0.075, h + 0.14, 0.08, 0.105);
    for (const yy of [y - h / 2, y + h / 2]) put(TRIM, 0, yy, w + 0.13, 0.075, 0.08, 0.105);
    put(TRIM, 0, y, 0.045, h, 0.075, 0.108);
    put(TRIM, 0, y - 0.02, w, 0.045, 0.075, 0.108);
    put(STONE, 0, y - h / 2 - 0.095, w + 0.24, 0.12, 0.20, 0.11);
  }

  // Repeated upper and lower front windows retain the source's two-level rhythm.
  for (const x of [-2.18, 2.18]) window('+z', x, 1.40, wallFront, 1.08, 1.05, true);
  for (const x of [-2.12, 2.12]) window('+z', x, 2.64, wallFront, 0.94, 0.78, true);
  for (const x of [-1.48, 1.48]) window('-z', x, 1.55, wallBack, 1.05, 1.05);
  for (const x of [-1.48, 1.48]) window('-z', x, 2.72, wallBack, 0.85, 0.62);
  for (const z of [-1.38, 1.38]) {
    window('+x', wallW / 2, 1.42, z, 0.98, 1.02);
    window('+x', wallW / 2, 2.72, z, 0.82, 0.60);
    window('-x', -wallW / 2, 1.42, z, 0.98, 1.02);
  }

  // Central glazed entrance, aligned with the catalog approach point.
  const dz = wallFront + 0.105;
  box(DARK, doorX, 1.23, wallFront + 0.065, 1.22, 2.18, 0.12);
  box(TRIM, doorX - 0.60, 1.25, dz, 0.09, 2.12, 0.12);
  box(TRIM, doorX + 0.60, 1.25, dz, 0.09, 2.12, 0.12);
  box(TRIM, doorX, 2.32, dz, 1.26, 0.10, 0.12);
  box(DOOR, doorX, 1.20, wallFront + 0.135, 1.03, 1.94, 0.085);
  decal(GLASS, doorX, 1.66, wallFront + 0.181, 0.75, 0.80, '+z');
  box(TRIM, doorX, 1.66, wallFront + 0.19, 0.045, 0.82, 0.03);
  box(TRIM, doorX, 1.20, wallFront + 0.19, 0.94, 0.045, 0.03);
  box(WOOD, doorX, 0.63, wallFront + 0.19, 0.87, 0.49, 0.025);
  for (const x of [-0.32, 0, 0.32]) box(TRIM, doorX + x, 0.63, wallFront + 0.207, 0.016, 0.43, 0.012);
  box(BRASS, doorX + 0.34, 1.13, wallFront + 0.205, 0.035, 0.29, 0.035);
  box(METAL, doorX + 0.34, 1.27, wallFront + 0.218, 0.08, 0.035, 0.025);
  crop(ROOM, doorX, 1.82, wallFront + 0.202, 0.48, 0.15, '+z', [0, 163, 124, 38]);
  box(TILE, doorX, 0.17, wallFront + 0.23, 1.32, 0.12, 0.36);
  box(STONE, doorX, 0.115, wallFront + 0.46, 1.52, 0.23, 0.28);
  box(STONE, doorX, 0.055, wallFront + 0.53, 1.70, 0.11, 0.19);
  for (const x of [-0.78, 0.78]) {
    box(DARK, doorX + x, 2.05, wallFront + 0.11, 0.17, 0.29, 0.10);
    roundedBox(LIGHT, doorX + x, 2.06, wallFront + 0.17, 0.105, 0.17, 0.035, 0.012, { seg: 1, res: 0.5 });
  }

  // Raised, board-planked visitor deck links the central door to the long porch.
  const porchZ = front - 0.50, deckZ0 = front - 0.89;
  box(WOOD, 0, 0.245, porchZ, W - 0.34, 0.15, 0.88);
  for (const z of [front - 0.79, front - 0.20]) box(DARK, 0, 0.16, z, W - 0.48, 0.12, 0.075);
  for (let i = 0; i < 8; i++) box(WOOD, 0, 0.333, deckZ0 + 0.105 + i * 0.105, W - 0.48, 0.035, 0.09);

  // A long, pitched lean-to shades the central and right-hand porch on slim timber posts.
  const leanTo = box(ROOF, 0.38, 2.53, porchZ, 5.68, 0.105, 0.98);
  transform(leanTo, { rotX: 10, about: [0.38, 2.53, porchZ] });
  box(PORCH, 0.38, 2.43, front - 0.055, 5.72, 0.09, 0.075);
  for (const x of [-2.36, 0.38, 3.10]) {
    box(PORCH, x, 1.34, front - 0.19, 0.095, 2.18, 0.095);
    box(STONE, x, 0.205, front - 0.19, 0.20, 0.11, 0.20);
    box(PORCH, x, 2.38, front - 0.19, 0.15, 0.10, 0.15);
  }

  // Open pergola at the left end: spaced cross-rafters, two rails and its own light posts.
  const pergolaCx = -2.84;
  for (const z of [front - 0.88, front - 0.08]) box(PORCH, pergolaCx, 2.48, z, 1.08, 0.075, 0.075);
  for (const x of [-3.30, -3.08, -2.86, -2.64, -2.42]) {
    const rafter = box(PORCH, x, 2.49, porchZ, 0.065, 0.075, 0.94);
    transform(rafter, { rotX: 8, about: [x, 2.49, porchZ] });
  }
  for (const x of [-3.27, -2.43]) {
    box(PORCH, x, 1.35, front - 0.18, 0.09, 2.16, 0.09);
    box(STONE, x, 0.20, front - 0.18, 0.19, 0.10, 0.19);
    box(PORCH, x, 2.41, front - 0.18, 0.14, 0.10, 0.14);
  }

  // The bathhouse title remains high on the porch edge, clearly above the lean-to.
  roundedBox(TRIM, 0, 2.91, front - 0.052, 3.62, 0.42, 0.075, 0.022, { seg: 1, res: 0.45 });
  decal(SIGN, 0, 2.91, front - 0.008, 3.48, 0.34, '+z');
  box(WOOD, doorX + 1.12, 1.75, wallFront + 0.10, 0.38, 0.48, 0.10);
  crop(ROOM, doorX + 1.12, 1.75, wallFront + 0.16, 0.30, 0.36, '+z', [132, 163, 124, 38]);
  box(METAL, doorX - 1.13, 1.86, wallFront + 0.11, 0.37, 0.38, 0.08);
  crop(ROOM, doorX - 1.13, 1.86, wallFront + 0.16, 0.31, 0.29, '+z', [0, 210, 124, 43]);

  // Bench and tidy recycling bins occupy the porch corners, clear of the entrance.
  for (const y of [0.57, 0.93]) box(WOOD, -1.78, y, front - 0.22, 1.20, y === 0.57 ? 0.08 : 0.12, 0.16);
  for (const x of [-2.25, -1.31]) for (const z of [front - 0.31, front - 0.13]) box(DARK, x, 0.34, z, 0.045, 0.46, 0.045);
  box(PEACH, -1.78, 0.63, front - 0.22, 0.36, 0.05, 0.15);
  for (const x of [2.05, 2.44]) {
    roundedBox(MINT, x, 0.49, front - 0.20, 0.31, 0.62, 0.34, 0.025, { seg: 1, res: 0.5 });
    box(TRIM, x, 0.82, front - 0.20, 0.34, 0.07, 0.37);
    crop(ROOM, x, 0.51, front - 0.023, 0.25, 0.14, '+z', [0, 210, 124, 43]);
  }

  function plant(x, z, scale = 1) {
    cylinder(POT, x, 0.31, z, 0.15 * scale, 0.29, { seg: 8, res: 1 });
    cylinder(STONE, x, 0.465, z, 0.145 * scale, 0.025, { seg: 8, res: 1 });
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.09 * scale, y = 0.67 + (i % 2) * 0.12;
      const leaf = box(LEAF, x + dx, y, z + (i % 2 ? 0.035 : -0.035), 0.11 * scale, 0.43, 0.09 * scale);
      transform(leaf, { rotZ: (i - 1) * 10, about: [x + dx, y, z] });
    }
  }
  plant(-2.75, front - 0.20, 0.78);
  plant(2.82, front - 0.20, 0.80);

  // AC condenser, rear drainpipes, and vents planted into the hipped roof.
  const sideX = wallW / 2;
  box(METAL, sideX + 0.09, 1.40, -0.23, 0.20, 0.07, 0.83);
  box(AC, sideX + 0.16, 1.72, -0.23, 0.24, 0.53, 0.72);
  cylinder(DARK, sideX + 0.292, 1.72, -0.23, 0.17, 0.025, { axis: 'x', seg: 12, res: 1 });
  cylinder(TRIM, sideX + 0.27, 1.72, -0.23, 0.125, 0.012, { axis: 'x', seg: 12, res: 1 });
  for (let i = -2; i <= 2; i++) box(METAL, sideX + 0.27, 1.72 + i * 0.045, -0.23, 0.014, 0.015, 0.29);
  for (const z of [-2.45, 2.40]) {
    const x = z < 0 ? W / 2 - 0.18 : -W / 2 + 0.18;
    cylinder(METAL, x, 1.62, z, 0.035, 2.92, { seg: 8, res: 0.8 });
    cylinder(METAL, x, 3.08, z + (z < 0 ? -0.04 : 0.04), 0.035, 0.13, { axis: 'z', seg: 8, res: 1 });
    for (const y of [0.62, 1.82, 2.80]) box(DARK, x, y, z, 0.075, 0.045, 0.075);
  }
  for (const [x, z] of [[-1.95, -2.15], [1.52, 2.06]]) {
    const roofY = 3.17 + (1 - Math.abs(z) / (D / 2)) * (H - 3.17);
    cylinder(DARK, x, roofY + 0.035, z, 0.14, 0.07, { seg: 8, res: 1 });
    cylinder(METAL, x, roofY + 0.15, z, 0.075, 0.23, { seg: 8, res: 1 });
    box(DARK, x, roofY + 0.275, z, 0.24, 0.035, 0.22);
  }
  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.42 } };
}
