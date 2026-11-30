// Gallery bench (등받이 없는 실내 벤치): a backless bench with a seat of wooden slats or an upholstered pad with piping and
// buttons, painted legs with rubber feet, aprons and stretchers with bolt heads, a brass nameplate, and things left on it
// (a leaflet, a folded scarf). Variant 2 has a low shelf of guidebooks underneath.
// Variants: 0 oak slats + sky legs; 1 sage cushion + lilac slab-end legs (wide); 2 pine slats + butter splayed legs + book shelf.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, fabricTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { wood: 'oak', paint: PALETTE.sky, kind: 'slats', plate: '관람석 1' },
  { wood: 'walnut', paint: PALETTE.lilac, kind: 'cushion', cushion: PALETTE.sage, plate: '쉬어가요' },
  { wood: 'pine', paint: PALETTE.butter, kind: 'slats', shelf: true, plate: '관람석 3' },
];
const LEAFLET = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="140"><rect width="200" height="140" fill="#fff8ec"/><rect width="200" height="38" fill="#f2b6bf"/><text x="100" y="27" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff" text-anchor="middle">전시 안내</text>${[0, 1, 2, 3].map((i) => `<rect x="18" y="56${''}" width="0" height="0"/><rect x="18" y="${54 + i * 20}" width="${150 - (i % 2) * 40}" height="6" rx="3" fill="#a89a86"/>`).join('')}<circle cx="170" cy="100" r="16" fill="#b0d0e0"/></svg>`;

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length], s1 = { res: 1, seg: 1 };
  const WOOD = 0, PAINT = 1, RUBBER = 2, STEEL = 3, BRASS = 4, PLATE = 5, FAB = 6, PIPE = 7, LEAF = 8, SCARF = 9, B1 = 10, B2 = 11, B3 = 12, BUTTON = 13;
  const top = H - 0.02, o = { uv: 0.3, res: 0.2, seg: 1 }, lx = W / 2 - 0.06, lz = D / 2 - 0.05, leg = 0.04, foot = 0.016;
  let seatTop = top;
  if (look.kind === 'slats') {
    const n = 3, gap = 0.012, sw = (D - (n - 1) * gap) / n;
    for (let i = 0; i < n; i++) roundedBox(WOOD, 0, top - 0.017, -D / 2 + sw / 2 + i * (sw + gap), W, 0.034, sw, 0.01, { uv: 0.8, res: 0.15, seg: 2 });
    for (const sx of [-1, 1]) for (let i = 0; i < n; i++) cylinder(STEEL, sx * (lx), top + 0.0005, -D / 2 + sw / 2 + i * (sw + gap), 0.005, 0.002, { seg: 8, res: 1 }); // screw heads
  } else {
    roundedBox(WOOD, 0, top - 0.05, 0, W - 0.04, 0.03, D - 0.04, 0.008, { uv: 0.8, res: 0.15, seg: 2 });
    roundedBox(FAB, 0, top - 0.02, 0, W - 0.02, 0.04, D - 0.02, 0.018, { uv: 0.3, res: 0.12, seg: 3 }); // pad
    roundedBox(PIPE, 0, top - 0.04, 0, W - 0.012, 0.007, D - 0.012, 0.0033, { uv: 0.3, res: 0.2, seg: 1 }); // piping seam
    for (const sx of [-0.36, 0, 0.36]) for (const sz of [-0.1, 0.1]) cylinder(BUTTON, sx * W / 1.4, top + 0.0003, sz * D / 0.4 * 0.45, 0.012, 0.006, { seg: 10, bevel: 0.003, res: 1 }); // tufting buttons
  }
  // frame
  const apronY = (look.kind === 'slats' ? top - 0.034 : top - 0.065) - 0.02;
  if (variant === 1) { // two slab ends with a hand hole and a long beam
    for (const sx of [-1, 1]) {
      roundedBox(PAINT, sx * (W / 2 - 0.06), (apronY + foot) / 2 + 0.02, 0, 0.03, apronY - foot + 0.04, D - 0.1, 0.01, { uv: 0.5, res: 0.15, seg: 2 });
      roundedBox(RUBBER, sx * (W / 2 - 0.06), foot / 2, 0, 0.04, foot, D - 0.08, 0.007, s1);
      roundedBox(RUBBER, sx * (W / 2 - 0.0445), (apronY) / 2 + 0.03, 0, 0.002, 0.06, 0.14, 0.001, s1); // hand-hole inset
    }
    roundedBox(PAINT, 0, apronY + 0.01, 0, W - 0.2, 0.05, 0.02, 0.006, o); roundedBox(PAINT, 0, 0.17, 0, W - 0.2, 0.026, 0.024, 0.007, o);
    for (const sx of [-0.4, 0.4]) cylinder(STEEL, sx * (W - 0.2) / 2 * 1.0, apronY + 0.01, D * 0.0 + 0.0 + 0.0121, 0.006, 0.003, { axis: 'z', seg: 8, res: 1 });
  } else {
    const splay = variant === 2 ? 0.035 : 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const l = roundedBox(PAINT, sx * lx, foot + (apronY - foot) / 2 + 0.0, sz * lz, leg, apronY - foot + 0.02, leg, 0.009, o);
      if (splay) transform(l, { rotZ: -sx * 7, about: [sx * lx, apronY + 0.02, sz * lz], move: [sx * splay * 0.0, 0, 0] });
      roundedBox(RUBBER, sx * (lx + (splay ? sx * 0.045 : 0) * 0), foot / 2, sz * lz, leg + 0.008, foot, leg + 0.008, 0.006, s1);
    }
    for (const sz of [-1, 1]) roundedBox(PAINT, 0, apronY + 0.01, sz * lz, 2 * lx - leg, 0.05, 0.02, 0.006, o);
    for (const sx of [-1, 1]) roundedBox(PAINT, sx * lx, apronY + 0.01, 0, 0.02, 0.05, 2 * lz - leg, 0.006, o);
    for (const sx of [-1, 1]) roundedBox(PAINT, sx * lx, 0.17, 0, 0.02, 0.026, 2 * lz - leg, 0.007, o);
    roundedBox(PAINT, 0, 0.17, 0, 2 * lx - leg, 0.026, 0.02, 0.007, o);
    for (const sx of [-0.36, 0.36]) for (const sz of [-1, 1]) cylinder(STEEL, sx * W / 1.0 * 0.5, apronY + 0.01, sz * (lz + 0.0105), 0.0055, 0.003, { axis: 'z', seg: 8, res: 1 });
  }
  // nameplate on the front apron
  roundedBox(BRASS, 0, apronY + 0.01, lz + 0.0125, 0.14, 0.036, 0.003, 0.0012, s1); decal(PLATE, 0, apronY + 0.01, lz + 0.0147, 0.13, 0.0286, '+z');
  // book shelf under the seat (variant 2)
  if (look.shelf) {
    roundedBox(WOOD, 0, 0.1, 0, W - 0.2, 0.02, D - 0.14, 0.006, { uv: 0.6, res: 0.2, seg: 1 });
    let x = -W / 2 + 0.2; for (const [m, w, h, d] of [[B1, 0.03, 0.2, 0.25], [B2, 0.036, 0.22, 0.25], [B3, 0.026, 0.18, 0.24], [B1, 0.034, 0.21, 0.25], [B2, 0.03, 0.19, 0.24]]) { roundedBox(m, x + w / 2, 0.11 + h / 2 - 0.1 + 0.0, -0.01, w, Math.min(h, 0.12), d, 0.003, s1); x += w + 0.002; }
    for (const [m, w, h] of [[B3, 0.2, 0.02], [B1, 0.18, 0.018]]) roundedBox(m, W * 0.26, 0.11 + (m === B3 ? 0.01 : 0.029), -0.01, w, h, 0.22, 0.003, s1);
  }
  // left on the bench: a leaflet and a folded scarf (not more than 20 mm high)
  decal(LEAF, -W * 0.28, seatTop + 0.0012, 0.0, 0.2, 0.14, 'up');
  roundedBox(SCARF, W * 0.26, seatTop + 0.009, -0.02, 0.2, 0.018, 0.13, 0.007, { uv: 0.2, res: 0.1, seg: 2 });
  roundedBox(SCARF, W * 0.26, seatTop + 0.0092, -0.02, 0.202, 0.003, 0.132, 0.0015, s1);
  return {
    materials: [{ name: 'Wood', texture: 0 }, { name: 'Paint', texture: 1 }, { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] }, { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Brass', color: [0.84, 0.72, 0.46, 1] }, { name: 'Plate', texture: 2 },
      { name: 'Pad', texture: 3 }, { name: 'Piping', color: [0.95, 0.92, 0.84, 1] }, { name: 'Leaflet', texture: 4 }, { name: 'Scarf', texture: 5 }, { name: 'B1', color: [0.62, 0.74, 0.82, 1] }, { name: 'B2', color: [0.92, 0.72, 0.74, 1] }, { name: 'B3', color: [0.88, 0.82, 0.58, 1] }, { name: 'Button', color: [0.72, 0.8, 0.66, 1] }],
    textures: [await woodTexture(look.wood, { size: 256 }), await paintTexture(look.paint), await labelTexture([{ text: look.plate, size: 40 }], { width: 260, height: 60, border: '', paper: '#e8d49a', out: [160, 38] }), await fabricTexture(look.cushion || PALETTE.cream), await drawing(LEAFLET, 200, 140), await fabricTexture(PALETTE.blush, { seed: 77 })],
  };
}
