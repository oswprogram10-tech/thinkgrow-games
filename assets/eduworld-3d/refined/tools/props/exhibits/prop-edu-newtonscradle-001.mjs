// Newton's cradle (뉴턴의 요람): a wooden base with a mint mat, a square steel frame (4 posts, 2 top rails along x,
// 2 end bars), five EQUAL steel balls in a row just touching (centres exactly 2r apart), each hung by a V of two
// strings (front rail and back rail), as in the real toy, so the balls swing only along the row. Front +z: nameplate on the base, a printed
// diagram of "1 lifted -> 1 flies off" on the mat. Bake note: strings and rods are left out of the shade occluders.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';
import { sphere, tube, flat } from './_sci.mjs';

export default async function make({ w: W, d: D, h: H }) {
  const WOOD = 0, MAT = 1, STEEL = 2, BALL = 3, STRING = 4, RUBBER = 5, PLATE = 6, DIAGRAM = 7, BRASS = 8;
  const foot = 0.012, bh = 0.055, yb = foot + bh; // base top
  // base on four rubber feet; a mint mat inset on top
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(RUBBER, sx * (W / 2 - 0.05), foot / 2, sz * (D / 2 - 0.05), 0.02, foot, { seg: 10, bevel: 0.003, res: 1 });
  roundedBox(WOOD, 0, foot + bh / 2, 0, W, bh, D, 0.012, { seg: 3, res: 0.3, uv: 0.5 });
  roundedBox(MAT, 0, yb + 0.002, 0, W - 0.1, 0.004, D - 0.08, 0.0015, { seg: 1, res: 0.5, uv: 0.3 });
  decal(PLATE, 0, foot + bh / 2, D / 2 + 0.0008, 0.3, 0.042, '+z');
  decal(DIAGRAM, 0, yb + 0.0043, 0.128, 0.64, 0.085, 'up');

  // frame: posts, rails along x, end bars along z, rounded corner joints, post flanges with screws, string eyes
  const px = 0.4, pz = 0.17, rr = 0.011, ry = H - rr, r = 0.05, yc = yb + 0.04 + r;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(STEEL, sx * px, yb + (ry - yb) / 2 + 0.003, sz * pz, 0.0105, ry - yb - 0.006, { seg: 12, res: 1 });
    cylinder(STEEL, sx * px, yb + 0.003, sz * pz, 0.026, 0.006, { seg: 14, bevel: 0.0015, res: 1 });
    for (const a of [0.8, 3.9]) cylinder(BRASS, sx * px + Math.cos(a) * 0.018, yb + 0.0075, sz * pz + Math.sin(a) * 0.018, 0.0033, 0.003, { seg: 7, res: 1 });
    roundedBox(STEEL, sx * px, ry, sz * pz, 0.032, 0.032, 0.032, 0.011, { seg: 2, res: 1 });
  }
  for (const sz of [-1, 1]) cylinder(STEEL, 0, ry, sz * pz, rr, 2 * px, { axis: 'x', seg: 12, res: 1 });
  for (const sx of [-1, 1]) cylinder(STEEL, sx * px, ry, 0, 0.0095, 2 * pz, { axis: 'z', seg: 10, res: 1 });
  // balls: five equal, touching; V strings to the two rails
  const ys = ry - rr - 0.004, top = yc + r + 0.007;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2 * r;
    sphere(BALL, x, yc, 0, r, r, r, { seg: 18, rings: 12 });
    cylinder(STEEL, x, yc + r + 0.001, 0, 0.0045, 0.008, { seg: 8, res: 1 });
    for (const sz of [-1, 1]) {
      cylinder(STEEL, x, ry - rr - 0.002, sz * pz, 0.0028, 0.008, { seg: 6, res: 1 });
      flat(tube(STRING, [[x, top, 0], [x, ys, sz * pz]], 0.0018, { seg: 4, caps: false }));
    }
  }
  return {
    materials: [
      { name: 'Base', texture: 0 }, { name: 'Mat', texture: 1 }, { name: 'Steel', texture: 2 }, { name: 'Ball', texture: 3 },
      { name: 'String', color: [0.2, 0.22, 0.27, 1] }, { name: 'Rubber', color: [0.32, 0.31, 0.3, 1] }, { name: 'Plate', texture: 4 }, { name: 'Diagram', texture: 5 }, { name: 'Screw', color: [0.81, 0.69, 0.44, 1] },
    ],
    textures: [
      await woodTexture('oak', { size: 256 }), await paintTexture(PALETTE.mint), await metalTexture([200, 206, 212]),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset="0.35" stop-color="#c3cad2"/><stop offset="0.75" stop-color="#8e98a4"/><stop offset="0.92" stop-color="#b6bec7"/><stop offset="1" stop-color="#9aa4af"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><ellipse cx="19" cy="20" rx="7" ry="5" fill="#ffffff"/></svg>`, 64, 64),
      await labelTexture([{ text: '뉴턴의 요람', size: 44, color: '#4a4036' }], { width: 300, height: 62, out: [300, 62], radius: 10, paper: '#f6e7b8', border: '#c9a45a' }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="68"><rect width="512" height="68" rx="10" fill="#fffaf0"/>
        <g fill="#b9c4cd" stroke="#6f7c89" stroke-width="2"><circle cx="58" cy="30" r="13"/><circle cx="84" cy="30" r="13"/><circle cx="110" cy="30" r="13"/><circle cx="136" cy="30" r="13"/><circle cx="162" cy="30" r="13"/></g>
        <path d="M36 14 L24 8" stroke="#d9887f" stroke-width="3" fill="none"/><circle cx="20" cy="20" r="13" fill="#f2b8ad" stroke="#d9887f" stroke-width="2"/><path d="M26 48 Q48 62 70 50" stroke="#d9887f" stroke-width="3" fill="none"/>
        <text x="215" y="36" font-family="WenQuanYi Zen Hei" font-size="19" fill="#5d5144">1개를 놓으면 → 1개가 튀어요!</text>
        <text x="215" y="56" font-family="WenQuanYi Zen Hei" font-size="13" fill="#8a7d6c">공 5개의 크기가 같아서 힘이 그대로 전달돼요</text></svg>`, 512, 68),
    ],
  };
}
