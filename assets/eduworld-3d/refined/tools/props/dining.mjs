// Dining tables (식탁): 0 round legs with aprons and a cutlery drawer, 1 slab end panels with a rear beam and leaf seams,
// 2 square legs with H stretchers and corner braces. Laid for a meal: placemats, rice and soup bowls, spoon and chopsticks,
// a stew pot on a trivet, side dishes, a fruit bowl, a runner, a tissue box, salt and pepper. Items are under 6 cm tall.
// Front (+z) is the side with the cutlery drawer.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, labelTexture, drawing, fabricTexture } from '../style.mjs';

const LOOKS = [
  { wood: 'oak', frame: P.mint, mat: P.blush, bowl: P.sky },
  { wood: 'pine', frame: P.butter, mat: P.sky, bowl: P.blush },
  { wood: 'birch', frame: P.peach, mat: P.sage, bowl: P.lilac },
];
const c = (rgb) => [...rgb.map((v) => v / 255), 1];
const runnerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect width="256" height="64" fill="#f6efe0"/><rect y="0" width="256" height="8" fill="#e7a3a3"/><rect y="56" width="256" height="8" fill="#e7a3a3"/>
${Array.from({ length: 10 }, (_, i) => `<circle cx="${14 + i * 25.5}" cy="32" r="8" fill="#b9d3c8"/><circle cx="${14 + i * 25.5}" cy="32" r="3" fill="#f0de9e"/>`).join('')}</svg>`;
const plateSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f4efe4"/><circle cx="64" cy="64" r="48" fill="none" stroke="#b9d3c8" stroke-width="6"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${64 + 56 * Math.cos(i * Math.PI / 5)}" cy="${64 + 56 * Math.sin(i * Math.PI / 5)}" r="5" fill="#e7a3a3"/>`).join('')}</svg>`;

export default async function make({ w: W, d: D, h: H, variant }) {
  const style = variant % 3, L = LOOKS[style], TOP = H - 0.03, UNDER = TOP - 0.03, T = [], M = [];
  const tx = (p) => (T.push(p), T.length - 1), mt = (o) => (M.push(o), M.length - 1);
  const WOOD = mt({ name: 'Top', texture: tx(woodTexture(L.wood, { seed: 12 + variant })) });
  const PAINT = mt({ name: 'Frame', texture: tx(paintTexture(L.frame, { seed: 35 + variant })) });
  const METAL = mt({ name: 'Metal', texture: tx(metalTexture()) });
  const MAT = mt({ name: 'Placemat', texture: tx(fabricTexture(L.mat, { seed: 91 + variant })) });
  const RUB = mt({ name: 'Rubber', color: [0.32, 0.31, 0.3, 1] });
  const DARK = mt({ name: 'Dark', color: [0.2, 0.2, 0.22, 1] });
  const col = (rgb) => mt({ name: 'Item', color: c(rgb) });
  const o1 = { res: 1, seg: 1 }, oS = { uv: 0.3, res: 0.25, seg: 1 };
  const CREAM = col([246, 242, 232]), CLAY = col(P.clay), RICE = col([252, 250, 244]), BROTH = col([212, 150, 100]), STEEL = col(P.steel);

  roundedBox(WOOD, 0, TOP - 0.015, 0, W, 0.03, D, 0.012, { uv: 1.2, res: 0.14, seg: 3 });
  const foot = 0.022;
  const sqLeg = (x, z, t = 0.055) => { roundedBox(PAINT, x, foot + (UNDER - foot) / 2, z, t, UNDER - foot, t, 0.009, { uv: 0.3, res: 0.2, seg: 1 }); roundedBox(RUB, x, foot / 2, z, t + 0.008, foot, t + 0.008, 0.007, o1); roundedBox(METAL, x, UNDER - 0.004, z, t + 0.016, 0.008, t + 0.016, 0.003, o1); };
  const rdLeg = (x, z) => { cylinder(PAINT, x, foot + (UNDER - foot) / 2, z, 0.03, UNDER - foot, { seg: 10, bevel: 0.004, res: 0.15, uv: 0.4 }); cylinder(RUB, x, foot / 2, z, 0.034, foot, { seg: 10, bevel: 0.006, res: 1 }); cylinder(METAL, x, foot + 0.028, z, 0.034, 0.008, { seg: 10, res: 1 }); roundedBox(METAL, x, UNDER - 0.004, z, 0.08, 0.008, 0.08, 0.003, o1); };
  const TAG = mt({ name: 'Tag', texture: tx(labelTexture([{ text: '수저', size: 46 }], { width: 200, height: 80, out: [128, 52], radius: 10 })) });
  const drawer = (x, wd, fz) => {
    roundedBox(PAINT, x, UNDER - 0.045, fz - 0.012, wd + 0.02, 0.09, 0.02, 0.005, oS);
    roundedBox(PAINT, x, UNDER - 0.045, fz + 0.0, wd, 0.075, 0.018, 0.005, oS);
    roundedBox(METAL, x, UNDER - 0.045, fz + 0.0155, 0.1, 0.011, 0.014, 0.005, o1);
    roundedBox(METAL, x - 0.15, UNDER - 0.045, fz + 0.0095, 0.062, 0.03, 0.003, 0.002, o1); decal(TAG, x - 0.15, UNDER - 0.045, fz + 0.0112, 0.054, 0.022, '+z');
  };
  const lx = W / 2 - 0.09, lz = D / 2 - 0.08;
  if (style === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) rdLeg(sx * lx, sz * lz);
    roundedBox(PAINT, 0, UNDER - 0.04, -lz, 2 * lx, 0.08, 0.02, 0.006, oS);
    for (const sx of [-1, 1]) roundedBox(PAINT, sx * lx, UNDER - 0.04, 0, 0.02, 0.08, 2 * lz, 0.006, oS);
    roundedBox(PAINT, 0, UNDER - 0.04, lz - 0.01, 2 * lx, 0.08, 0.02, 0.006, oS);
    drawer(0, Math.min(0.5, W * 0.4), lz + 0.006);
  }
  if (style === 1) {
    const px = W / 2 - 0.1;
    for (const s of [-1, 1]) {
      roundedBox(PAINT, s * px, 0.04 + (UNDER - 0.04) / 2, 0, 0.04, UNDER - 0.04, D - 0.16, 0.01, oS);
      roundedBox(RUB, s * px, 0.02, 0, 0.034, 0.04, D - 0.22, 0.006, o1);
      roundedBox(METAL, s * px - s * 0.021, UNDER - 0.05, 0, 0.004, 0.025, 0.08, 0.002, o1);
    }
    roundedBox(PAINT, 0, UNDER - 0.1, -D / 2 + 0.15, 2 * px - 0.04, 0.16, 0.022, 0.006, oS);
    roundedBox(PAINT, 0, UNDER - 0.025, D / 2 - 0.1, 2 * px - 0.04, 0.05, 0.02, 0.005, oS);
    // leaf seams across the top and the latches under it
    for (const s of [-1, 1]) { roundedBox(DARK, s * W / 3, TOP + 0.0006, 0, 0.003, 0.0012, D - 0.02, 0.0005, o1); for (const z of [-D / 4, D / 4]) roundedBox(METAL, s * W / 3, UNDER - 0.008, z, 0.06, 0.012, 0.04, 0.003, o1); }
  }
  if (style === 2) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) sqLeg(sx * lx, sz * lz);
    roundedBox(PAINT, 0, UNDER - 0.04, -lz, 2 * lx, 0.08, 0.02, 0.006, oS);
    roundedBox(PAINT, 0, UNDER - 0.04, lz - 0.01, 2 * lx, 0.08, 0.02, 0.006, oS);
    for (const sx of [-1, 1]) {
      roundedBox(PAINT, sx * lx, UNDER - 0.04, 0, 0.02, 0.08, 2 * lz, 0.006, oS);
      roundedBox(PAINT, sx * lx, 0.17, 0, 0.026, 0.026, 2 * lz, 0.007, oS);
      for (const sz of [-1, 1]) { const b = roundedBox(PAINT, sx * lx, UNDER - 0.11, sz * (lz - 0.1), 0.02, 0.02, 0.17, 0.006, oS); transform(b, { rotX: sz * 40, about: [sx * lx, UNDER - 0.11, sz * (lz - 0.1)] }); }
    }
    roundedBox(PAINT, 0, 0.17, 0, 2 * lx, 0.026, 0.026, 0.007, oS);
    drawer(W / 4, 0.4, lz + 0.006);
  }

  // ---- table settings
  const RUNNER = mt({ name: 'Runner', texture: tx(drawing(runnerSvg, 256, 64)) }), PLATE = mt({ name: 'PlateArt', texture: tx(drawing(plateSvg, 128, 128)) });
  const n = Math.max(2, Math.floor((W - 0.3) / 0.45)), step = Math.min(0.5, (W - 0.3) / n), zS = D / 2 - 0.15;
  for (let i = 0; i < n; i++) for (const sz of [1, -1]) {
    const x = -((n - 1) * step) / 2 + i * step, z = sz * zS, bowl = col((i + (sz > 0 ? 0 : 1)) % 2 ? L.bowl : [246, 242, 232]);
    roundedBox(MAT, x, TOP + 0.0025, z, 0.4, 0.005, 0.26, 0.002, { uv: 0.3, res: 1, seg: 1 });
    // rice bowl (far left) and soup bowl (far right), seen from the sitter; the sitter at +z looks toward -z so "back" is away
    const back = -sz * 0.05;
    cylinder(bowl, x - 0.1, TOP + 0.023, z + back, 0.044, 0.036, { seg: 10, bevel: 0.01, res: 1 }); cylinder(bowl, x - 0.1, TOP + 0.043, z + back, 0.047, 0.006, { seg: 10, res: 1 });
    cylinder(RICE, x - 0.1, TOP + 0.0445, z + back, 0.038, 0.004, { seg: 10, res: 1 }); roundedBox(RICE, x - 0.1, TOP + 0.046, z + back, 0.06, 0.012, 0.06, 0.006, { seg: 2, res: 1 });
    cylinder(bowl, x + 0.0, TOP + 0.025, z + back, 0.05, 0.04, { seg: 10, bevel: 0.01, res: 1 }); cylinder(bowl, x + 0.0, TOP + 0.045, z + back, 0.053, 0.006, { seg: 10, res: 1 });
    cylinder(BROTH, x + 0.0, TOP + 0.0445, z + back, 0.046, 0.004, { seg: 10, res: 1 });
    // spoon and chopsticks on the right
    const sp = roundedBox(STEEL, x + 0.14, TOP + 0.007, z + sz * 0.02, 0.01, 0.004, 0.13, 0.0018, o1); const hd = cylinder(STEEL, x + 0.14, TOP + 0.0065, z - sz * 0.075, 0.018, 0.004, { seg: 12, res: 1 });
    const c1 = cylinder(col([200, 130, 90]), x + 0.165, TOP + 0.0045, z + sz * 0.02, 0.0034, 0.16, { axis: 'z', seg: 6, res: 1 }), c2 = cylinder(col([200, 130, 90]), x + 0.177, TOP + 0.0045, z + sz * 0.02, 0.0034, 0.16, { axis: 'z', seg: 6, res: 1 });
    // water cup at the back right
    cylinder(col([200, 224, 232]), x + 0.15, TOP + 0.025, z + back * 1.8, 0.028, 0.05, { seg: 10, bevel: 0.004, res: 1 }); cylinder(col([156, 200, 220]), x + 0.15, TOP + 0.0495, z + back * 1.8, 0.0235, 0.002, { seg: 10, res: 1 });
  }
  // middle strip: runner, a stew pot on a trivet, side dishes, a fruit bowl, tissue box, salt and pepper
  roundedBox(RUNNER, 0, TOP + 0.002, 0, Math.min(W - 0.2, 1.1), 0.004, 0.2, 0.0015, { res: 1, seg: 1 });
  decal(RUNNER, 0, TOP + 0.0042, 0, Math.min(W - 0.2, 1.1) - 0.004, 0.196, 'up');
  const cx = -Math.min(W / 2 - 0.3, 0.4);
  roundedBox(WOOD, cx, TOP + 0.011, 0, 0.14, 0.012, 0.14, 0.004, { uv: 0.4, res: 1, seg: 1 }); // trivet
  cylinder(CLAY, cx, TOP + 0.03, 0, 0.056, 0.026, { seg: 10, bevel: 0.01, res: 1 }); cylinder(CLAY, cx, TOP + 0.045, 0, 0.049, 0.006, { seg: 10, bevel: 0.002, res: 1 }); cylinder(DARK, cx, TOP + 0.051, 0, 0.011, 0.008, { seg: 10, bevel: 0.002, res: 1 });
  for (const s of [-1, 1]) roundedBox(DARK, cx + s * 0.064, TOP + 0.034, 0, 0.018, 0.01, 0.026, 0.004, o1); // pot handles
  const dishes = [[0.17, 0.0, [214, 90, 80]], [0.3, 0.04, [140, 182, 120]], [0.3, -0.045, [245, 214, 110]]];
  dishes.forEach(([dx, dz, rgb], k) => {
    const x = cx + dx; cylinder(CREAM, x, TOP + 0.011, dz, 0.04, 0.014, { seg: 10, bevel: 0.004, res: 1 }); cylinder(col(rgb), x, TOP + 0.0215, dz, 0.032, 0.008, { seg: 10, bevel: 0.003, res: 1 });
    if (k === 0) for (const [a, b] of [[-0.008, 0.005], [0.01, -0.006]]) roundedBox(col([232, 120, 104]), x + a, TOP + 0.028, dz + b, 0.02, 0.006, 0.012, 0.002, o1);
  });
  const fx = Math.min(W / 2 - 0.3, 0.45);
  cylinder(col(P.butter), fx, TOP + 0.014, 0, 0.075, 0.026, { seg: 10, bevel: 0.01, res: 1 }); cylinder(col(P.cream), fx, TOP + 0.0265, 0, 0.065, 0.003, { seg: 10, res: 1 });
  for (const [dx, dz, rgb] of [[-0.025, 0.015, [226, 110, 100]], [0.025, 0.01, [160, 200, 120]], [0.0, -0.03, [244, 190, 100]]]) roundedBox(col(rgb), fx + dx, TOP + 0.039, dz, 0.044, 0.034, 0.044, 0.017, { seg: 2, res: 1 });
  roundedBox(col(P.sky), 0.0, TOP + 0.02, 0.0, 0.12, 0.04, 0.07, 0.012, o1); roundedBox(DARK, 0.0, TOP + 0.0405, 0.0, 0.06, 0.002, 0.014, 0.0008, o1); // tissue box and its slit
  for (const [dx, rgb] of [[0.0, [246, 246, 242]], [0.045, [90, 90, 94]]]) { cylinder(col(rgb), 0.12 + dx, TOP + 0.024, 0.0, 0.0165, 0.048, { seg: 12, bevel: 0.005, res: 1 }); cylinder(STEEL, 0.12 + dx, TOP + 0.0485, 0.0, 0.0125, 0.003, { seg: 12, res: 1 }); }
  const textures = await Promise.all(T);
  return { materials: M, textures };
}
