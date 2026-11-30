// Neighbourhood self-parking garage: keep its broad flat canopy, exposed decks, teal rails and column rhythm.
import { box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, plasterTexture, concreteTexture, paintTexture, glassTexture, labelTexture } from '../../style.mjs';

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const WALL = 0, CONCRETE = 1, RAIL = 2, GLASS = 3, MAIN_SIGN = 4, WAYFINDING = 5;
  const B = (m, x, y, z, w, h, d, opt = {}) => box(m, x, y, z, w, h, d, opt);
  const slab = (y, thickness, material = CONCRETE, width = W - 0.3, depth = D - 0.3) => B(material, 0, y, 0, width, thickness, depth, { uv: 1.7, res: 0.65 });

  // Original's full-width flat canopy and two open parking decks.
  slab(0.14, 0.28, CONCRETE, W - 0.22, D - 0.22);
  slab(1.62, 0.18, CONCRETE, W - 0.34, D - 0.34);
  B(11, 0, H - 0.13, 0, W, 0.26, D, { uv: 1.5 });

  const cx = [-3.08, 0, 3.08], cz = [-2.66, 2.66];
  // Cream structural piers, split at deck joints to retain the original open-frame silhouette.
  for (const x of cx) for (const z of cz) {
    B(WALL, x, 0.91, z, 0.22, 1.26, 0.22);
    B(WALL, x, 2.43, z, 0.22, 1.48, 0.22);
    B(RAIL, x, 1.58, z, 0.30, 0.10, 0.30);
  }
  // A few intermediate supports keep the long street elevations plausible without closing the garage.
  for (const x of [-1.54, 1.54]) for (const z of cz) {
    B(WALL, x, 0.89, z, 0.13, 1.22, 0.13);
    B(WALL, x, 2.39, z, 0.13, 1.42, 0.13);
  }
  for (const z of [-2.66, 2.66]) {
    for (const y of [0.94, 2.72]) B(RAIL, 0, y, z, W - 0.48, 0.13, 0.16);
    // Fine safety balusters below the strong teal beams echo the original long horizontal rails.
    for (let x = -2.35; x <= 2.36; x += 0.59) {
      B(RAIL, x, 0.67, z, 0.045, 0.40, 0.07);
      B(RAIL, x, 2.44, z, 0.045, 0.46, 0.07);
    }
  }
  for (const x of [-3.08, 3.08]) {
    for (const y of [0.94, 2.72]) B(RAIL, x, y, 0, 0.16, 0.13, D - 0.56);
    for (let z = -2.08; z <= 2.09; z += 0.58) {
      B(RAIL, x, 0.67, z, 0.07, 0.40, 0.045);
      B(RAIL, x, 2.44, z, 0.07, 0.46, 0.045);
    }
  }
  // A thin cream fascia under the oversized flat roof, like the source model.
  B(WALL, 0, 3.17, 0, W - 0.16, 0.12, D - 0.16);

  // Front-left glazed lift/stair lobby and its real street-facing door at the catalog entrance.
  const doorX = row.entrance.x, front = D / 2 - 0.22, lobbyZ = 2.20;
  B(WALL, -2.00, 1.56, 1.51, 1.78, 2.42, 0.12); // rear lobby wall
  for (const x of [-2.84, -1.16]) B(WALL, x, 1.56, lobbyZ, 0.12, 2.42, 1.48);
  // Front wall is interrupted for the door; a window on each side lights the lobby.
  B(WALL, -2.65, 1.47, front, 0.38, 2.24, 0.12);
  B(WALL, -1.31, 1.47, front, 0.30, 2.24, 0.12);
  B(WALL, doorX, 2.70, front, 0.96, 0.28, 0.12);
  B(GLASS, -2.37, 1.83, front + 0.075, 0.16, 0.88, 0.035);
  B(GLASS, -1.31, 1.83, front + 0.075, 0.20, 0.88, 0.035);
  // Door leaf, glass upper lite, push bar and a warm porch light.
  B(RAIL, doorX, 1.27, front + 0.165, 0.76, 1.94, 0.075);
  B(GLASS, doorX, 1.62, front + 0.20, 0.60, 1.08, 0.025);
  B(WALL, doorX, 0.73, front + 0.18, 0.60, 0.72, 0.04);
  B(RAIL, doorX + 0.22, 1.24, front + 0.19, 0.29, 0.045, 0.06);
  B(9, doorX - 0.48, 2.16, front + 0.18, 0.085, 0.12, 0.055);
  // Door landing and shallow accessible step, all kept within the original footprint.
  B(CONCRETE, doorX, 0.32, 2.80, 1.12, 0.08, 0.42);
  B(CONCRETE, doorX, 0.18, 2.91, 1.12, 0.08, 0.20);
  // Compact canopy and Korean garage sign, directly above the entry.
  B(RAIL, doorX, 2.91, 2.88, 1.72, 0.09, 0.29);
  B(WALL, doorX, 2.63, 2.99, 1.94, 0.40, 0.055);
  decal(MAIN_SIGN, doorX, 2.63, 3.018, 1.86, 0.34, '+z');
  B(RAIL, doorX - 0.60, 2.20, front + 0.13, 0.07, 0.12, 0.05); // warm LED sconce
  // Original's prominent P marker retained at the left front, now a legible parking sign.
  B(RAIL, -2.63, 1.05, 2.80, 0.64, 0.68, 0.09);
  decal(WAYFINDING, -2.63, 1.05, 2.852, 0.56, 0.60, '+z');

  // Painted parking bays and directional guidance on both open decks.
  for (const y of [0.286, 1.716]) {
    for (const x of [-2.12, -0.70, 0.72, 2.14]) B(RAIL, x, y, -0.05, 0.035, 0.012, 4.85);
    B(RAIL, 0, y, -2.38, 4.62, 0.012, 0.035);
    B(RAIL, 0, y, 2.28, 4.62, 0.012, 0.035);
    // Simple white directional chevrons in the driving aisle.
    for (const x of [-0.12, 0.18]) B(WAYFINDING, x, y + 0.008, 0.42, 0.06, 0.012, 0.48);
  }
  // Two small pastel compact cars, parked behind the rails on the decks.
  const car = (x, yBase, z, bodyColor) => {
    const baseY = yBase;
    B(bodyColor, x, baseY + 0.36, z, 1.40, 0.52, 2.28);
    B(bodyColor, x, baseY + 0.70, z - 0.12, 1.12, 0.36, 1.18);
    B(GLASS, x, baseY + 0.72, z - 0.12, 1.00, 0.26, 1.06);
    B(12, x, baseY + 0.15, z + 1.12, 0.92, 0.11, 0.04); // red rear light strip
    B(9, x, baseY + 0.15, z - 1.12, 0.92, 0.11, 0.04); // warm front lamps
    for (const dx of [-0.71, 0.71]) for (const dz of [-0.72, 0.72])
      cylinder(8, x + dx, baseY + 0.23, z + dz, 0.23, 0.13, { axis: 'x', seg: 10, res: 0.3 });
    for (const dx of [-0.70, 0.70]) {
      B(WALL, x + dx, baseY + 0.37, z - 1.08, 0.075, 0.12, 0.035);
      B(WALL, x + dx, baseY + 0.37, z + 1.08, 0.075, 0.12, 0.035);
    }
  };
  car(1.22, 0.28, 0.52, 6);
  car(-1.42, 1.71, -0.28, 7);

  // Entrance barrier, ticket post and an easy-to-read floor guide beside the drive aisle.
  B(RAIL, 0.45, 0.64, 2.38, 0.26, 0.70, 0.28);
  B(WALL, 0.45, 1.05, 2.38, 0.20, 0.10, 0.22);
  B(WALL, 1.30, 0.99, 2.38, 1.58, 0.075, 0.075);
  for (const x of [0.72, 1.12, 1.52, 1.92]) B(WALL, x, 1.00, 2.38, 0.11, 0.078, 0.08);
  B(RAIL, -0.24, 1.23, 2.45, 0.48, 0.46, 0.12);
  decal(WAYFINDING, -0.24, 1.23, 2.52, 0.40, 0.36, '+z');

  // Back-corner drainpipe and discreet ventilation grille on the right return wall.
  cylinder(RAIL, 3.18, 1.71, -2.70, 0.055, 3.10, { axis: 'y', seg: 8, res: 0.5 });
  for (const y of [0.38, 1.42, 2.55]) B(WALL, 3.04, y, -2.70, 0.10, 0.12, 0.32);
  B(RAIL, 3.12, 2.18, -1.25, 0.16, 0.48, 0.68); // compact AC condenser
  for (let y = 2.02; y <= 2.34; y += 0.10) B(WALL, 3.205, y, -1.25, 0.025, 0.025, 0.50);

  // Small entry-side planter, low bin and a modest bicycle hoop; the street door stays clear.
  B(RAIL, 2.72, 0.19, 2.42, 0.72, 0.32, 0.42);
  B(WALL, 2.72, 0.39, 2.42, 0.60, 0.10, 0.32);
  for (let x = 2.48; x <= 2.96; x += 0.16) cylinder(10, x, 0.72, 2.42, 0.10, 0.54, { axis: 'y', seg: 8, res: 0.4 });
  B(RAIL, 3.13, 0.40, 1.88, 0.34, 0.72, 0.32); // recycling bin
  B(WALL, 3.13, 0.80, 1.88, 0.20, 0.08, 0.20);
  for (const z of [1.55, 1.92]) cylinder(RAIL, 2.10, 0.38, z, 0.035, 0.55, { axis: 'y', seg: 8, res: 0.3 });
  B(RAIL, 2.10, 0.64, 1.735, 0.055, 0.055, 0.39); // bicycle rack crossbar

  // Roof-level vents and a narrow tank/service enclosure sit below the established canopy silhouette.
  B(WALL, 2.53, 3.03, -2.26, 0.66, 0.32, 0.56);
  B(RAIL, 2.53, 3.20, -2.26, 0.72, 0.06, 0.62);
  for (const z of [-2.38, -2.14]) cylinder(RAIL, 1.98, 3.08, z, 0.085, 0.32, { axis: 'y', seg: 8, res: 0.3 });

  return {
    materials: [
      { name: 'Warm cream render', texture: 0 },
      { name: 'Deck concrete', texture: 1 },
      { name: 'Muted teal steel', texture: 2 },
      { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean garage sign', texture: 4 },
      { name: 'Parking wayfinding', texture: 5 },
      { name: 'Mint compact', color: [0.62, 0.76, 0.65, 1] },
      { name: 'Apricot compact', color: [0.90, 0.48, 0.31, 1] },
      { name: 'Rubber and dark trim', color: [0.22, 0.25, 0.25, 1] },
      { name: 'Golden light', color: [0.98, 0.76, 0.38, 1] },
      { name: 'Leaf green', color: [0.38, 0.57, 0.38, 1] },
      { name: 'Soft ivory canopy', color: [0.95, 0.92, 0.83, 1] },
      { name: 'Tail lamp', color: [0.78, 0.30, 0.25, 1] },
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { seed: 321, size: 128 }),
      await concreteTexture([190, 188, 176], { joint: 3, seed: 322, size: 128 }),
      await paintTexture([100, 151, 151], { seed: 323, size: 128 }),
      await glassTexture({ tint: [167, 199, 210], seed: 324, size: 128 }),
      await labelTexture([{ text: '주차빌딩', size: 58, color: '#fffaf0' }, { text: '24시간 운영  ·  12-3', size: 22, color: '#f6dfad' }], { width: 360, height: 140, paper: '#527e80', border: '#eee2c5', radius: 8, out: [256, 112] }),
      await labelTexture([{ text: 'P', size: 84, color: '#fffaf0' }, { text: '1F · 2F', size: 23, color: '#e8f0dd' }], { width: 240, height: 180, paper: '#5c8888', border: '#eee2c5', radius: 12, out: [128, 96] }),
    ],
    bake: { rays: 40, far: 0.8, strength: 0.50 },
  };
}
