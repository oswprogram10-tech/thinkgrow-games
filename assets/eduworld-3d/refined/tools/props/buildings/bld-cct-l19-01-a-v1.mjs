import { box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k, 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

// A compact one-storey 온천휴양관: the original's broad gabled hall and deep front porch
// remain the main read, while the trim and small service details make it feel occupied.
export default async function make({ w: W, d: D, h: H, entrance }) {
  const WALL = 0, ROOF = 1, GLASS = 2, SIGN = 3, ROOM = 4, TILE = 5;
  const TRIM = 6, WOOD = 7, DOOR = 8, METAL = 9, DARK = 10, LIGHT = 11, GREEN = 12, POT = 13, BIN = 14, AC = 15, TOWEL = 16;

  const textures = [
    await plasterTexture(P.cream, { seed: 183, size: 128 }),
    await roofTexture(P.navy, { rows: 7, seed: 193, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 203, size: 128 }),
    await labelTexture([
      { text: '온천휴양관', size: 86, color: hex(P.charcoal) },
    ], { width: 560, height: 114, paper: hex(P.ivory), border: hex(P.brass), radius: 10, out: [512, 104] }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${hex(P.ivory)}"/>
      <rect width="256" height="144" fill="${hex(P.sky)}"/>
      <rect x="16" y="25" width="224" height="107" fill="${hex(P.sand)}"/>
      <path d="M16 56h224M16 92h224M16 128h224" stroke="${hex(P.clay)}" stroke-width="7"/>
      <g fill="${hex(P.ivory)}"><rect x="28" y="32" width="47" height="17" rx="5"/><rect x="31" y="69" width="42" height="15" rx="5"/>
      <rect x="87" y="33" width="45" height="16" rx="5"/><rect x="84" y="66" width="51" height="18" rx="5"/></g>
      <g fill="${hex(P.mint)}"><rect x="151" y="34" width="30" height="15" rx="4"/><rect x="146" y="69" width="42" height="15" rx="4"/></g>
      <rect x="194" y="24" width="38" height="62" rx="4" fill="${hex(P.ivory)}"/>
      <g stroke="${hex(P.teal)}" stroke-width="2.5" fill="none" stroke-linecap="round">
        <path d="M200 66c0 12 26 12 26 0m-22-4c-6-9 7-12 1-22m8 22c-6-9 7-12 1-22m8 22c-6-9 7-12 1-22"/>
      </g>
      <rect x="193" y="96" width="25" height="27" fill="${hex(P.clay)}"/><path d="M205 100V68m0 20-17-15m17 8 15-15" stroke="${hex(P.sage)}" stroke-width="8"/>
      <path d="M0 0h18v144H0zM238 0h18v144h-18z" fill="${hex(P.cream)}"/>
      <path d="m32 10 80 132M154 0l74 122" stroke="${hex(P.white)}" stroke-width="9" opacity=".28"/>
      <rect y="150" width="100" height="48" fill="${hex(P.navy)}"/>
      <rect x="104" y="150" width="152" height="48" fill="${hex(P.ivory)}"/>
      <rect y="206" width="128" height="50" fill="${hex(P.mint)}"/>
      <rect x="132" y="206" width="124" height="50" fill="${hex(P.cream)}"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <text x="50" y="183" font-size="30" fill="${hex(P.ivory)}">12-3</text>
        <text x="180" y="183" font-size="29" fill="${hex(P.teal)}">영업중</text>
        <text x="64" y="239" font-size="24" fill="${hex(P.charcoal)}">재활용</text>
        <text x="194" y="237" font-size="21" fill="${hex(P.charcoal)}">09–21시</text>
      </g>
    </svg>`, 256, 256),
    await woodTexture('oak', { seed: 213, size: 128, marks: false }),
  ];

  const materials = [
    { name: 'Warm plaster', texture: 0 },
    { name: 'Blue grey roof tiles', texture: 1 },
    { name: 'Opaque window glass', texture: 2 },
    { name: 'Korean signboard', texture: 3 },
    { name: 'Room behind glass', texture: 4 },
    { name: 'Warm stone', color: rgb(P.warmGrey) },
    { name: 'Ivory trim', color: rgb(P.ivory) },
    { name: 'Oiled porch timber', texture: 5 },
    { name: 'Teal door', color: rgb(P.teal) },
    { name: 'Powder coated metal', color: rgb(P.steel) },
    { name: 'Dark hardware', color: rgb(P.charcoal) },
    { name: 'Warm lamp', color: rgb(P.butter, 1.08) },
    { name: 'Leaf green', color: rgb(P.sage) },
    { name: 'Terracotta pot', color: rgb(P.clay) },
    { name: 'Recycling bins', color: rgb(P.mint) },
    { name: 'Air conditioner', color: rgb(P.white) },
    { name: 'Peach bath towel', color: rgb(P.peach) },
  ];

  // Keep the original hall and its separate full-width porch inside the same envelope.
  // The catalog entrance is an approach point 0.175 m beyond the front bound; the
  // doorway remains on its x-axis, behind the porch, exactly as in the source.
  const wallFront = 1.98, wallBack = -2.84, wallX = W / 2 - 0.285;
  const doorX = entrance?.x ?? 0, front = D / 2, porchY = 0.28;
  box(WALL, 0, 1.45, (wallFront + wallBack) / 2, wallX * 2, 2.58, wallFront - wallBack, { uv: 1.5, res: 0.85 });
  box(TILE, 0, 0.09, -0.43, wallX * 2 + 0.12, 0.18, 4.94);
  box(TRIM, 0, 0.28, -0.43, wallX * 2 + 0.06, 0.10, 4.88);
  const mainRoof = prism(ROOF, WALL, 0, 2.62, -0.45, W, 5.24, H - 2.62 - 0.065, { ridge: 'x', slab: 0.075, uv: 1.9, res: 1.4 });
  // Recess gable walls beneath the overhang; keep their flat bounds exact.
  for (const p of mainRoof) if (p.positions.length === 9) {
    const x = Math.sign(p.positions[0]) * wallX;
    for (let i = 0; i < p.positions.length; i += 3) p.positions[i] = x;
    p.box.min[0] = p.box.max[0] = x;
  }
  box(ROOF, 0, H - 0.035, -0.45, W, 0.07, 0.17, { uv: 1.9 });
  for (const z of [-front + 0.04, 2.18]) box(METAL, 0, 2.60, z, W - 0.10, 0.09, 0.08);

  // Timber 툇마루, not a wall filling the porch. The central notch accommodates
  // two grounded stone steps without adding anything beyond the footprint.
  const deckW = W - 0.30;
  box(WOOD, 0, 0.14, 2.235, deckW, 0.28, 0.67, { uv: 1.1 });
  for (const s of [-1, 1]) box(WOOD, s * (deckW / 4 + 0.35), 0.14, (2.57 + front) / 2, deckW / 2 - 0.70, 0.28, front - 2.57, { uv: 1.1 });
  for (let x = -2.8; x < 2.9; x += 0.24) {
    const end = Math.abs(x) < 0.72 ? 2.57 : front;
    box(WOOD, x, porchY + 0.002, (1.90 + end) / 2, 0.012, 0.004, end - 1.90);
  }
  box(TILE, doorX, 0.05, front - 0.115, 1.38, 0.10, 0.23);
  box(TILE, doorX, 0.095, front - 0.38, 1.38, 0.19, 0.30);

  // A genuine lean-to roof, with its front edge lower than the wall attachment.
  transform(box(ROOF, 0, 2.48, 2.465, W - 0.08, 0.085, 1.23, { uv: 1.9, res: 1.4 }), { rotX: 16.5, about: [0, 2.48, 2.465] });
  box(WOOD, 0, 2.255, 2.99, W - 0.20, 0.14, 0.13, { uv: 1.2 });
  box(TRIM, 0, 2.285, 3.056, W - 0.16, 0.09, 0.055);
  for (const x of [-2.50, -1.65, -0.82, 0, 0.82, 1.65, 2.50]) {
    transform(box(WOOD, x, 2.42, 2.46, 0.065, 0.075, 1.06, { uv: 1.1 }), { rotX: 16.5, about: [x, 2.42, 2.46] });
  }
  for (const x of [-2.80, 2.80]) {
    box(WOOD, x, (porchY + 2.26) / 2, 2.98, 0.09, 2.26 - porchY, 0.09, { uv: 1.1 });
    box(TILE, x, 0.31, 2.98, 0.15, 0.06, 0.15);
    transform(box(WOOD, x - Math.sign(x) * 0.12, 2.10, 2.98, 0.055, 0.40, 0.055), { rotZ: Math.sign(x) * 43, about: [x - Math.sign(x) * 0.12, 2.10, 2.98] });
  }

  // One large, high-contrast title on the porch edge; no small second line.
  roundedBox(TRIM, 0, 2.43, 3.047, 3.35, 0.50, 0.07, 0.025, { res: 10, seg: 1 });
  decal(SIGN, 0, 2.43, 3.084, 3.22, 0.43, '+z');

  function card(x, y, z, w, h, crop, facing = '+z') {
    const p = decal(ROOM, x, y, z, w, h, facing);
    const [u, v, a, b] = crop.map((n) => n / 256);
    p.uvs = [u, b, a, b, a, v, u, v];
  }

  // Windows are built as four opaque panes with a substantial sill and frame. The small
  // room illustration sits on the lower panes so the building reads as staffed, not hollow.
  function frontWindow(x, y = 1.66, w = 1.06, h = 1.12) {
    const z = wallFront + 0.06;
    box(DARK, x, y, z - 0.045, w + 0.10, h + 0.10, 0.06);
    decal(GLASS, x, y, z - 0.012, w, h, '+z');
    card(x, y - 0.29, z - 0.008, w - 0.08, 0.43, [0, 0, 256, 144]);
    for (const s of [-1, 1]) {
      box(TRIM, x + s * w / 2, y, z, 0.075, h + 0.15, 0.08);
      box(TRIM, x, y + s * h / 2, z, w + 0.15, 0.075, 0.08);
    }
    box(TRIM, x, y, z + 0.01, 0.045, h, 0.06);
    box(TRIM, x, y, z + 0.01, w, 0.045, 0.06);
    box(TILE, x, y - h / 2 - 0.08, z + 0.015, w + 0.24, 0.10, 0.22);
  }
  for (const x of [-1.82, 1.82]) frontWindow(x);

  // Recessed teal door, a clear path from the centered approach and two porch lights.
  const dz = wallFront + 0.065;
  box(DOOR, doorX, 1.28, dz, 1.02, 2.00, 0.085);
  box(TRIM, doorX - 0.56, 1.32, dz, 0.10, 2.08, 0.12);
  box(TRIM, doorX + 0.56, 1.32, dz, 0.10, 2.08, 0.12);
  box(TRIM, doorX, 2.36, dz, 1.22, 0.10, 0.12);
  decal(GLASS, doorX, 1.65, dz + 0.045, 0.76, 0.85, '+z');
  box(TRIM, doorX, 1.65, dz + 0.055, 0.045, 0.85, 0.025);
  box(METAL, doorX + 0.30, 1.15, dz + 0.10, 0.035, 0.30, 0.035);
  for (const y of [1.02, 1.28]) box(METAL, doorX + 0.30, y, dz + 0.065, 0.035, 0.035, 0.07);
  box(METAL, doorX, 0.32, dz, 1.12, 0.08, 0.18);
  for (const x of [-0.31, 0, 0.31]) box(TRIM, doorX + x, 0.73, dz + 0.05, 0.018, 0.61, 0.015);
  box(DOOR, doorX, 0.288, 2.31, 0.86, 0.016, 0.37);
  for (const x of [-0.77, 0.77]) {
    box(DARK, x, 2.17, dz + 0.035, 0.17, 0.27, 0.10);
    box(LIGHT, x, 2.17, dz + 0.095, 0.12, 0.18, 0.035);
    box(DARK, x, 2.32, dz + 0.06, 0.21, 0.045, 0.18);
  }
  card(0.82, 1.79, dz + 0.025, 0.36, 0.17, [0, 150, 100, 198]);
  card(0.0, 1.42, dz + 0.063, 0.51, 0.16, [104, 150, 256, 198]);
  card(-0.83, 1.63, dz + 0.025, 0.31, 0.15, [132, 206, 256, 256]);
  box(WOOD, 2.80, 1.77, 3.036, 0.25, 0.42, 0.045);
  card(2.80, 1.77, 3.061, 0.21, 0.36, [194, 24, 232, 86]);

  // Two rear windows, matching the source's quiet back facade.
  function rearWindow(x, y = 1.50, w = 0.92, h = 1.08) {
    const z = wallBack - 0.055;
    box(DARK, x, y, z + 0.045, w + 0.10, h + 0.10, 0.06);
    decal(GLASS, x, y, z + 0.012, w, h, '-z');
    for (const s of [-1, 1]) {
      box(TRIM, x + s * w / 2, y, z, 0.07, h + 0.14, 0.08);
      box(TRIM, x, y + s * h / 2, z, w + 0.14, 0.07, 0.08);
    }
    box(TRIM, x, y, z - 0.01, 0.045, h, 0.055);
    box(TRIM, x, y, z - 0.01, w, 0.045, 0.055);
    box(TILE, x, y - h / 2 - 0.08, z - 0.02, w + 0.22, 0.10, 0.22);
  }
  for (const x of [-1.55, 1.55]) rearWindow(x);

  // Two small windows on each side retain the original rhythm beneath the gables.
  function sideWindow(x, z, facing) {
    const s = facing === '+x' ? 1 : -1;
    decal(GLASS, x, 1.55, z, 0.88, 1.10, facing);
    for (const q of [-1, 1]) {
      box(TRIM, x + s * 0.02, 1.55 + q * 0.55, z, 0.08, 0.07, 1.02);
      box(TRIM, x + s * 0.02, 1.55, z + q * 0.44, 0.08, 1.24, 0.07);
    }
    box(TRIM, x + s * 0.03, 1.55, z, 0.055, 1.10, 0.045);
    box(TRIM, x + s * 0.03, 1.55, z, 0.055, 0.045, 0.88);
    box(TILE, x + s * 0.04, 0.92, z, 0.24, 0.10, 1.12);
    if (z > 0) card(x + s * 0.008, 1.28, z, 0.78, 0.43, [0, 0, 256, 144], facing);
  }
  for (const z of [0.95, -1.85]) {
    sideWindow(wallX + 0.025, z, '+x');
    sideWindow(-wallX - 0.025, z, '-x');
  }

  // Small louvred gable vents belong to a warm, humid bathhouse.
  for (const s of [-1, 1]) {
    const x = s * (wallX + 0.016);
    cylinder(TRIM, x, 3.10, -0.45, 0.17, 0.035, { axis: 'x', seg: 12, res: 1 });
    cylinder(DARK, x + s * 0.022, 3.10, -0.45, 0.13, 0.015, { axis: 'x', seg: 12, res: 1 });
    for (const dy of [-0.075, -0.025, 0.025, 0.075]) box(METAL, x + s * 0.035, 3.10 + dy, -0.45, 0.018, 0.016, 0.20);
  }

  // Drainpipes sit tight to the corners, with a little elbow at the eaves.
  for (const [x, z, top] of [[2.73, -2.96, 2.60], [-2.95, 2.95, 2.28]]) {
    cylinder(METAL, x, (top + 0.10) / 2, z, 0.035, top - 0.10, { seg: 8, res: 3 });
    cylinder(METAL, x, top, z + (z > 0 ? 0.025 : -0.05), 0.035, 0.18, { axis: 'z', seg: 8, res: 1 });
    for (const y of [0.55, 1.83]) {
      box(DARK, x, y, z, 0.09, 0.045, 0.09);
      if (z < 0) box(METAL, x, y, z + 0.065, 0.055, 0.035, 0.20);
      else box(METAL, x + 0.075, y, z, 0.20, 0.035, 0.045);
    }
    box(DARK, x, 0.07, z, 0.11, 0.14, 0.11);
  }

  // Rooftop vents are planted into the two slopes, below the catalog height.
  for (const [x, z] of [[-1.35, -1.02], [1.65, 0.85]]) {
    const y = H - 0.065 - Math.abs(z + 0.45) * (H - 2.685) / 2.62;
    cylinder(DARK, x, y + 0.025, z, 0.15, 0.08, { seg: 10, res: 1 });
    cylinder(METAL, x, y + 0.10, z, 0.085, 0.38, { seg: 10, res: 1 });
    box(DARK, x, y + 0.30, z, 0.28, 0.05, 0.25);
  }

  // A compact AC outdoor unit and visible grille on the sunny right wall.
  const acX = wallX + 0.12;
  roundedBox(AC, acX, 1.64, -0.43, 0.24, 0.48, 0.70, 0.03, { res: 10, seg: 1 });
  cylinder(DARK, acX + 0.125, 1.64, -0.55, 0.17, 0.018, { axis: 'x', seg: 12, res: 1 });
  for (let i = -2; i <= 2; i++) box(METAL, acX + 0.14, 1.64 + i * 0.065, -0.55, 0.016, 0.016, 0.30);
  for (const z of [-0.71, -0.15]) {
    box(METAL, acX, 1.37, z, 0.28, 0.06, 0.065);
    box(METAL, wallX + 0.035, 1.44, z, 0.055, 0.20, 0.065);
  }
  box(TRIM, wallX + 0.035, 1.79, -0.90, 0.055, 0.58, 0.055);

  // Porch seating faces the street, with all four legs resting on the deck.
  for (const z of [2.22, 2.33, 2.44]) box(WOOD, -1.84, 0.75, z, 1.33, 0.07, 0.09, { uv: 1.1 });
  for (const y of [0.91, 1.08]) box(WOOD, -1.84, y, 2.16, 1.33, 0.12, 0.06, { uv: 1.1 });
  for (const x of [-2.35, -1.33]) for (const z of [2.20, 2.44]) box(DARK, x, 0.50, z, 0.055, 0.44, 0.055);
  for (const x of [-2.35, -1.33]) box(DARK, x, 0.91, 2.16, 0.045, 0.48, 0.045);
  roundedBox(TOWEL, -1.62, 0.815, 2.33, 0.35, 0.06, 0.24, 0.022, { res: 10, seg: 1 });
  roundedBox(TRIM, -1.64, 0.87, 2.33, 0.30, 0.05, 0.22, 0.018, { res: 10, seg: 1 });
  for (const x of [1.94, 2.36]) {
    roundedBox(BIN, x, 0.57, 2.26, 0.30, 0.58, 0.32, 0.025, { res: 10, seg: 1 });
    box(TRIM, x, 0.88, 2.26, 0.34, 0.06, 0.36);
    box(DARK, x, 0.916, 2.26, 0.15, 0.012, 0.13);
    card(x, 0.63, 2.423, 0.25, 0.12, [0, 206, 128, 256]);
  }
  for (const x of [-2.49, 2.48]) {
    cylinder(POT, x, 0.43, 2.76, 0.16, 0.30, { seg: 10, res: 1 });
    cylinder(POT, x, 0.57, 2.76, 0.18, 0.06, { seg: 10, res: 1 });
    cylinder(DARK, x, 0.603, 2.76, 0.14, 0.012, { seg: 10, res: 1 });
    for (const dx of [-0.09, 0, 0.09]) {
      roundedBox(GREEN, x + dx, 0.73 + (dx === 0 ? 0.10 : 0), 2.76, 0.21, 0.32, 0.24, 0.09, { res: 10, seg: 1 });
    }
  }

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.40 } };
}
