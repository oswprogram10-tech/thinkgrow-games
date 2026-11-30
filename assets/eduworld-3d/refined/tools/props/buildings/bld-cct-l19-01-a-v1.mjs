import { box, roundedBox, cylinder, decal, prism } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, tileTexture, labelTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k, 1];

// A compact one-storey 온천휴양관: the original's broad gabled hall and deep front porch
// remain the main read, while the trim and small service details make it feel occupied.
export default async function make({ w: W, d: D, h: H }) {
  const WALL = 0, ROOF = 1, GLASS = 2, SIGN = 3, ROOM = 4, TILE = 5;
  const TRIM = 6, WOOD = 7, DOOR = 8, METAL = 9, DARK = 10, LIGHT = 11, GREEN = 12, POT = 13, BIN = 14, AC = 15;

  const textures = [
    await plasterTexture(P.sand, { seed: 183, size: 128 }),
    await roofTexture(P.navy, { rows: 9, seed: 193, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 203, size: 96 }),
    await labelTexture([
      { text: '온천휴양관', size: 55, color: '#5d5144' },
      { text: '따뜻한 쉼 · 마을 목욕문화', size: 21, color: '#8a6d58' },
    ], { width: 520, height: 150, paper: '#fffaf0', border: '#d6b47b', radius: 18, out: [320, 92] }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="128">
      <rect width="192" height="128" fill="#f4dfb0"/><rect y="85" width="192" height="43" fill="#d8b987"/>
      <rect x="18" y="30" width="47" height="55" rx="3" fill="#b98962"/><path d="M25 39h33M25 49h33M25 59h33M25 69h33" stroke="#f7e5bc" stroke-width="5"/>
      <rect x="82" y="43" width="43" height="42" rx="5" fill="#b8d9d0"/><circle cx="103" cy="40" r="16" fill="#8ebf9e"/><path d="M103 55v30M103 69l-13 12M103 69l14 12" stroke="#718d6e" stroke-width="5"/>
      <rect x="144" y="51" width="27" height="34" rx="2" fill="#e3a989"/><circle cx="157" cy="60" r="5" fill="#fff7d7"/><path d="M149 72h17" stroke="#9d6b5a" stroke-width="4"/>
    </svg>`, 192, 128),
    await tileTexture(P.cream, { count: 5, grout: P.warmGrey, seed: 213, size: 128 }),
  ];

  const materials = [
    { name: 'Warm plaster', texture: 0 },
    { name: 'Blue grey roof tiles', texture: 1 },
    { name: 'Opaque window glass', texture: 2 },
    { name: 'Korean signboard', texture: 3 },
    { name: 'Room behind glass', texture: 4 },
    { name: 'Stone and tile', texture: 5 },
    { name: 'Ivory trim', color: rgb(P.ivory) },
    { name: 'Birch wood', color: rgb(P.sand) },
    { name: 'Teal door', color: rgb(P.teal) },
    { name: 'Powder coated metal', color: rgb(P.steel) },
    { name: 'Dark hardware', color: rgb(P.charcoal) },
    { name: 'Warm lamp', color: rgb(P.butter, 1.08) },
    { name: 'Leaf green', color: rgb(P.sage) },
    { name: 'Terracotta pot', color: rgb(P.clay) },
    { name: 'Recycling bins', color: rgb(P.mint) },
    { name: 'Air conditioner', color: rgb(P.white) },
  ];

  // Main mass and the original broad gable. The roof is the catalog envelope; its slight
  // slab allowance is kept inside the viewer's size tolerance.
  roundedBox(WALL, 0, 1.45, 0, W - 0.18, 2.82, D - 0.20, 0.075, { uv: 1.1, res: 0.85, seg: 3 });
  box(TILE, 0, 0.055, 0, W - 0.10, 0.11, D - 0.12, { uv: 0.8 });
  prism(ROOF, WALL, 0, 2.84, 0, W, D, H - 2.84 - 0.035, { ridge: 'x', slab: 0.08, uv: 1.25, res: 0.7 });

  // Front porch canopy: a broad, low echo of the source model's projecting awning.
  roundedBox(ROOF, 0, 2.43, 2.82, 5.72, 0.13, 0.54, 0.035, { uv: 0.8, res: 0.35, seg: 2 });
  roundedBox(TRIM, 0, 2.34, 3.075, 5.70, 0.11, 0.055, 0.018, { uv: 0.5, res: 0.4, seg: 2 });
  for (let i = -2; i <= 2; i++) box(LIGHT, i * 0.95, 2.35, 3.108, 0.47, 0.075, 0.008, { uv: 0.3 });
  for (const x of [-2.68, 2.68]) {
    roundedBox(WOOD, x, 1.24, 3.00, 0.075, 2.15, 0.075, 0.018, { uv: 0.35, res: 0.3, seg: 2 });
    box(TRIM, x, 2.33, 3.00, 0.15, 0.08, 0.15, { uv: 0.3 });
  }

  // Sign, mounted above the canopy and facing the street.
  roundedBox(TRIM, 0, 2.72, 3.025, 3.38, 0.41, 0.065, 0.025, { uv: 0.7, res: 0.35, seg: 2 });
  decal(SIGN, 0, 2.72, 3.061, 3.18, 0.33, '+z');

  // Windows are built as four opaque panes with a substantial sill and frame. The small
  // room illustration sits on the lower panes so the building reads as staffed, not hollow.
  function frontWindow(x, y = 1.62, w = 1.05, h = 1.22) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const px = x + sx * w * 0.245, py = y + sy * h * 0.245;
      box(GLASS, px, py, 3.005, w * 0.43, h * 0.43, 0.045, { uv: 0.6 });
    }
    box(TRIM, x - w / 2, y, 3.035, 0.075, h + 0.16, 0.09, { uv: 0.35 });
    box(TRIM, x + w / 2, y, 3.035, 0.075, h + 0.16, 0.09, { uv: 0.35 });
    box(TRIM, x, y - h / 2, 3.035, w + 0.15, 0.075, 0.09, { uv: 0.35 });
    box(TRIM, x, y + h / 2, 3.035, w + 0.15, 0.075, 0.09, { uv: 0.35 });
    box(TRIM, x, y, 3.047, 0.055, h + 0.02, 0.06, { uv: 0.35 });
    box(TRIM, x, y, 3.047, w + 0.02, 0.055, 0.06, { uv: 0.35 });
    box(TILE, x, y - h / 2 - 0.105, 3.005, w + 0.30, 0.12, 0.25, { uv: 0.35 });
    decal(ROOM, x, y - 0.20, 3.052, w * 0.39, h * 0.32, '+z');
  }
  for (const x of [-2.02, 2.02]) frontWindow(x);

  // Short window hoods add shade without changing the original porch silhouette.
  for (const x of [-2.02, 2.02]) {
    roundedBox(ROOF, x, 2.31, 3.00, 1.32, 0.10, 0.28, 0.025, { uv: 0.55, res: 0.35, seg: 2 });
    box(TRIM, x, 2.26, 3.125, 1.30, 0.065, 0.035, { uv: 0.3 });
  }

  // Door at the catalog entrance: face remains on the +z frontage, with a threshold,
  // two low steps, glazing, handle and a lit wall sconce.
  box(DOOR, 0, 1.08, 3.025, 0.98, 1.98, 0.085, { uv: 0.5 });
  box(TRIM, -0.54, 1.12, 3.045, 0.10, 2.15, 0.12, { uv: 0.35 });
  box(TRIM, 0.54, 1.12, 3.045, 0.10, 2.15, 0.12, { uv: 0.35 });
  box(TRIM, 0, 2.17, 3.045, 1.18, 0.10, 0.12, { uv: 0.35 });
  box(GLASS, 0, 1.57, 3.085, 0.62, 0.68, 0.025, { uv: 0.5 });
  box(DARK, 0, 1.57, 3.105, 0.045, 0.70, 0.018, { uv: 0.25 });
  cylinder(METAL, 0.33, 1.10, 3.10, 0.035, 0.12, { axis: 'z', seg: 10, bevel: 0.006, res: 0.2 });
  box(TILE, 0, 0.085, 3.00, 1.25, 0.17, 0.22, { uv: 0.3 });
  box(TILE, 0, 0.19, 2.91, 1.45, 0.12, 0.18, { uv: 0.3 });
  roundedBox(LIGHT, 0.77, 2.05, 3.095, 0.18, 0.24, 0.06, 0.028, { uv: 0.25, res: 0.3, seg: 2 });
  cylinder(METAL, 0.77, 2.24, 3.08, 0.025, 0.12, { axis: 'z', seg: 8, res: 0.2 });
  decal(SIGN, 0.78, 1.54, 3.10, 0.30, 0.14, '+z');

  // Rear facade: three windows and a small service plaque preserve the source's quiet back.
  function rearWindow(x, y = 1.56, w = 0.92, h = 1.12) {
    box(GLASS, x, y, -3.005, w, h, 0.045, { uv: 0.6 });
    box(TRIM, x - w / 2, y, -3.035, 0.07, h + 0.14, 0.08, { uv: 0.35 });
    box(TRIM, x + w / 2, y, -3.035, 0.07, h + 0.14, 0.08, { uv: 0.35 });
    box(TRIM, x, y - h / 2, -3.035, w + 0.14, 0.07, 0.08, { uv: 0.35 });
    box(TRIM, x, y + h / 2, -3.035, w + 0.14, 0.07, 0.08, { uv: 0.35 });
    box(TRIM, x, y, -3.047, 0.05, h + 0.02, 0.055, { uv: 0.3 });
    box(TILE, x, y - h / 2 - 0.10, -3.005, w + 0.25, 0.11, 0.22, { uv: 0.35 });
  }
  for (const x of [-2.05, 0, 2.05]) rearWindow(x);
  decal(SIGN, -2.05, 2.25, -3.06, 1.18, 0.26, '-z');

  // Side windows: the original has one on each side; each gets a sill and a light frame.
  function sideWindow(x, z, facing) {
    box(GLASS, x, 1.58, z, 0.045, 1.13, 0.92, { uv: 0.6 });
    box(TRIM, x, 1.58 - 0.565, z, 0.08, 0.07, 1.07, { uv: 0.35 });
    box(TRIM, x, 1.58 + 0.565, z, 0.08, 0.07, 1.07, { uv: 0.35 });
    box(TRIM, x, 1.58, z - 0.50, 0.08, 1.27, 0.07, { uv: 0.35 });
    box(TRIM, x, 1.58, z + 0.50, 0.08, 1.27, 0.07, { uv: 0.35 });
    box(TRIM, x, 1.58, z, 0.055, 1.14, 0.055, { uv: 0.3 });
    box(TILE, x, 0.91, z, 0.25, 0.11, 1.20, { uv: 0.35 });
    // A thin room card gives side windows a little visual life without transparency.
    decal(ROOM, x + (facing === '+x' ? 0.045 : -0.045), 1.52, z, 0.66, 0.27, facing);
  }
  sideWindow(3.04, 1.22, '+x');
  sideWindow(-3.04, 1.15, '-x');

  // Drainpipes sit tight to the corners, with a little elbow at the eaves.
  for (const [x, z] of [[2.99, -2.65], [-2.99, 2.70]]) {
    cylinder(METAL, x, 1.40, z, 0.035, 2.75, { axis: 'y', seg: 8, bevel: 0.005, res: 0.25 });
    cylinder(METAL, x, 2.79, z + (z > 0 ? 0.06 : -0.06), 0.035, 0.18, { axis: 'z', seg: 8, res: 0.25 });
    box(DARK, x, 0.13, z, 0.12, 0.08, 0.12, { uv: 0.25 });
  }

  // Rooftop vents are planted into the two slopes, below the catalog height.
  for (const z of [-1.02, 1.02]) {
    cylinder(METAL, -1.35, 3.45, z, 0.12, 0.26, { axis: 'y', seg: 10, bevel: 0.02, res: 0.12 });
    roundedBox(DARK, -1.35, 3.60, z, 0.30, 0.045, 0.18, 0.018, { uv: 0.25, res: 0.2, seg: 2 });
  }

  // A compact AC outdoor unit and visible grille on the sunny right wall.
  roundedBox(AC, 3.00, 1.62, -0.82, 0.19, 0.48, 0.68, 0.035, { uv: 0.4, res: 0.22, seg: 2 });
  for (let i = -2; i <= 2; i++) box(METAL, 3.105, 1.62 + i * 0.065, -0.82, 0.012, 0.025, 0.52, { uv: 0.2 });
  box(METAL, 3.00, 1.34, -0.82, 0.30, 0.06, 0.78, { uv: 0.3 });

  // Front seating, plants and bins make the porch usable. All sit behind the 3.10 m envelope.
  roundedBox(WOOD, -2.05, 0.62, 2.83, 1.28, 0.12, 0.34, 0.035, { uv: 0.35, res: 0.25, seg: 2 });
  roundedBox(WOOD, -2.05, 0.95, 2.98, 1.28, 0.55, 0.08, 0.028, { uv: 0.35, res: 0.25, seg: 2 });
  for (const x of [-2.55, -1.55]) roundedBox(DARK, x, 0.32, 2.83, 0.07, 0.55, 0.10, 0.018, { uv: 0.25, res: 0.25, seg: 2 });
  for (const x of [2.18, 2.58]) {
    roundedBox(BIN, x, 0.38, 2.83, 0.30, 0.58, 0.30, 0.035, { uv: 0.3, res: 0.2, seg: 2 });
    roundedBox(TRIM, x, 0.70, 2.83, 0.34, 0.08, 0.34, 0.025, { uv: 0.3, res: 0.2, seg: 2 });
  }
  for (const x of [-2.92, 2.92]) {
    cylinder(POT, x, 0.27, 2.77, 0.18, 0.30, { axis: 'y', seg: 10, bevel: 0.025, res: 0.12 });
    for (const dx of [-0.08, 0, 0.08]) {
      cylinder(GREEN, x + dx, 0.53 + Math.abs(dx) * 0.5, 2.77, 0.045, 0.45 + Math.abs(dx), { axis: 'y', seg: 7, bevel: 0.01, res: 0.1 });
    }
  }

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.55 } };
}
