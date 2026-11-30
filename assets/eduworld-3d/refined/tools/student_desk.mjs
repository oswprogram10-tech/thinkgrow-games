// The student desk (library model:ew3d-interior-200-student-desk-001-v1) refined: the same place in a room (1.1 x 0.65,
// 0.74 high, front +z where the student sits), drawn as a Korean classroom desk in the soft pastel style:
// a birch top with rounded edges and a worn edge, a mint steel frame, an open book box toward the student, rubber
// feet, a bag hook, and a name sticker. Ambient occlusion is baked into the vertex colours. (A soft contact shadow on
// the floor was tried: an alpha PNG drawn by the game's loader did not show in a room, and the desk top hides most of it.)
//   node student_desk.mjs <out.glb>
import { writeFileSync } from 'node:fs';
import { roundedBox, decal, bakeOcclusion, texture, svgTexture, fbm, noise, writeGlb, reset } from './kit.mjs';

const out = process.argv[2] || 'ew3d-refined-student-desk-v1.glb';
reset();
const W = 1.1, D = 0.65, H = 0.74;
const WOOD = 0, PAINT = 1, RUBBER = 2, STEEL = 3, LABEL = 4;

// ---- top: birch laminate, 3 cm, rounded edge
roundedBox(WOOD, 0, H - 0.015, 0, W, 0.03, D, 0.012, { uv: 1.2, res: 0.09, seg: 3 });
// ---- frame: square tube legs, an apron under the top, a low rail on each side and a foot bar between them
const lx = W / 2 - 0.06, lz = D / 2 - 0.06, tube = 0.032, legTop = H - 0.03, foot = 0.022;
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  roundedBox(PAINT, sx * lx, foot + (legTop - foot) / 2, sz * lz, tube, legTop - foot, tube, 0.008, { uv: 0.3, res: 0.12, seg: 1 });
  roundedBox(RUBBER, sx * lx, foot / 2, sz * lz, tube + 0.008, foot, tube + 0.008, 0.007, { uv: 0.3, res: 1, seg: 1 });
}
for (const sz of [-1, 1]) roundedBox(PAINT, 0, legTop - 0.022, sz * lz, 2 * lx - tube, 0.026, 0.02, 0.006, { uv: 0.3, res: 0.16, seg: 1 });
for (const sx of [-1, 1]) {
  roundedBox(PAINT, sx * lx, legTop - 0.022, 0, 0.02, 0.026, 2 * lz - tube, 0.006, { uv: 0.3, res: 0.16, seg: 1 });
  roundedBox(PAINT, sx * lx, 0.15, 0, 0.022, 0.022, 2 * lz - tube, 0.007, { uv: 0.3, res: 0.16, seg: 1 });
}
roundedBox(PAINT, 0, 0.15, -0.06, 2 * lx - tube, 0.022, 0.022, 0.007, { uv: 0.3, res: 0.16, seg: 1 });
// ---- the book box under the top, open toward the student (+z)
const bx = 0.86, bz0 = -lz + 0.02, bz1 = lz - 0.06, by0 = 0.535, bh = 0.13, t = 0.012, bd = bz1 - bz0, bc = (bz0 + bz1) / 2;
roundedBox(PAINT, 0, by0 + t / 2, bc, bx, t, bd, 0.004, { uv: 0.3, res: 0.1, seg: 1 });
roundedBox(PAINT, 0, by0 + bh / 2, bz0 + t / 2, bx, bh, t, 0.004, { uv: 0.3, res: 0.1, seg: 1 });
for (const sx of [-1, 1]) roundedBox(PAINT, sx * (bx / 2 - t / 2), by0 + bh / 2, bc, t, bh, bd, 0.004, { uv: 0.3, res: 0.1, seg: 1 });
roundedBox(PAINT, 0, by0 + 0.022, bz1 - t / 2, bx, 0.032, t, 0.005, { uv: 0.3, res: 0.1, seg: 1 }); // the lip
// ---- a bag hook on the right side and a name sticker on the top, front left
roundedBox(STEEL, lx + 0.03, legTop - 0.06, lz - 0.04, 0.03, 0.014, 0.014, 0.005, { res: 1, seg: 1 });
roundedBox(STEEL, lx + 0.043, legTop - 0.085, lz - 0.04, 0.012, 0.05, 0.012, 0.005, { res: 1, seg: 1 });
roundedBox(STEEL, lx + 0.052, legTop - 0.105, lz - 0.04, 0.026, 0.012, 0.012, 0.005, { res: 1, seg: 1 });
decal(LABEL, 0.3, H + 0.0012, D / 2 - 0.1, 0.24, 0.105);

bakeOcclusion({ rays: 64, far: 0.32, strength: 0.6 });

// ---- textures
// birch: pale warm laminate, fine grain along x, a softer patch where arms rest, faint pencil marks
const wood = await texture(512, (u, v) => {
  const warp = fbm(u, v, 4, 3) * 0.06, grain = Math.sin((v + warp) * 2 * Math.PI * 22 + fbm(u, v, 12, 5) * 2.5) * 0.5 + 0.5;
  const ring = Math.pow(grain, 8), tone = fbm(u, v, 3, 9) - 0.5, wear = Math.max(0, 1 - Math.hypot((u - 0.3) * 1.6, (v - 0.7) * 2.6)) * 0.035;
  const k = 1 - ring * 0.035 + tone * 0.035 + wear;
  let c = [238 * k, 224 * k, 196 * k];
  if (noise(u, v, 64, 21) > 0.988 && Math.abs(Math.sin((u * 9 + v * 3) * 40)) < 0.12) c = c.map((x) => x * 0.9);
  return c;
});
// mint steel: soft powder coat, slight mottling, a few chips
const paint = await texture(256, (u, v) => {
  const m = (fbm(u, v, 8, 31) - 0.5) * 0.05, chip = noise(u, v, 48, 41) > 0.93 && noise(u, v, 96, 43) > 0.6;
  return chip ? [226, 230, 226] : [178 * (1 + m), 222 * (1 + m), 205 * (1 + m)];
});
// the name sticker: a paper label, 3학년 2반 14번
const label = await svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="140" viewBox="0 0 320 140">
  <rect width="320" height="140" fill="#fbf4e2"/><rect x="6" y="6" width="308" height="128" rx="14" fill="#fffaf0" stroke="#e7a3a3" stroke-width="5"/>
  <text x="160" y="62" font-family="WenQuanYi Zen Hei" font-size="40" fill="#5d5144" text-anchor="middle">3학년 2반</text>
  <text x="160" y="112" font-family="WenQuanYi Zen Hei" font-size="38" fill="#c0605a" text-anchor="middle">14번</text></svg>`, 256, 112);

const materials = [
  { name: 'BirchTop', texture: 0 },
  { name: 'MintSteel', texture: 1 },
  { name: 'RubberFeet', color: [0.32, 0.31, 0.30, 1] },
  { name: 'BagHook', color: [0.72, 0.73, 0.74, 1] },
  { name: 'NameSticker', texture: 2 },
];
const glb = writeGlb(materials, [wood, paint, label], { name: 'student-desk', extras: { refines: 'model:ew3d-interior-200-student-desk-001-v1', style: 'refined pastel v1' } });
writeFileSync(out, glb);
console.log(out, glb.length + ' bytes');
