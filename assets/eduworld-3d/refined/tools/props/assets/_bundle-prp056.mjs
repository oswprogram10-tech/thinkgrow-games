// Toy storage benches and toy organizers. The layouts retain the original
// proportions and fronts; the shared finish adds child-safe joinery, labels,
// handles, soft edges, and a few tidy toys that explain how each piece is used.
import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const M = { wood: 0, paint: 1, accent: 2, fabric: 3, metal: 4, label: 5, rubber: 6, ink: 7 };
const broad = { seg: 1, res: 0.28, uv: 2.8 };
const trim = { seg: 1, res: 1.5, uv: 1.7 };
const tiny = { seg: 1, res: 3, uv: 0.20 };

const rgba = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const keyOf = short => short.match(/-(00[123])-v1$/)?.[1] || '001';

const LOOKS = {
  '001': { wood: 'birch', top: P.sky, paint: P.sky, accent: P.mint, label: 0, bins: 3 },
  '003': { wood: 'birch', top: P.blush, paint: P.blush, accent: P.clay, label: 2, bins: 5 },
  '002': { wood: 'oak', top: P.sage, paint: P.sage, accent: P.teal, label: 4, bins: 3 },
};

function rb(mat, x, y, z, w, h, d, r = 0.005, opt = trim) {
  return roundedBox(mat, x, y, z, w, h, d, Math.min(r, w / 2 - 0.0002, h / 2 - 0.0002, d / 2 - 0.0002), opt);
}

function verticalGrain(part) {
  for (let i = 0; i < part.uvs.length; i += 2) [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  return part;
}

// A compact two-row print sheet is shared by labels, bin tags, and rear service marks.
function labelSvg() {
  const words = [
    ['장난감', 'mint'], ['블록', 'sky'], ['인형', 'peach'], ['자동차', 'butter'],
    ['정리해요', 'teal'], ['그림책', 'lilac'], ['친구들', 'sage'], ['놀이방', 'blush'],
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${words.map(([text, color], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const bg = hex(P.ivory), edge = hex(P[color]);
    const icon = i % 3 === 0
      ? `<circle cx="64" cy="${y + 69}" r="19" fill="${edge}"/><circle cx="57" cy="${y + 65}" r="3" fill="${hex(P.navy)}"/><circle cx="71" cy="${y + 65}" r="3" fill="${hex(P.navy)}"/>`
      : i % 3 === 1
        ? `<rect x="39" y="${y + 53}" width="50" height="31" rx="6" fill="${edge}"/><path d="M47 ${y + 53}V${y + 42}h11v11m12 0V${y + 39}h11v14" fill="none" stroke="${hex(P.navy)}" stroke-width="5"/>`
        : `<path d="M35 ${y + 82}V${y + 54}h58v28Z" fill="${edge}"/><path d="m35 ${y + 54} 29-19 29 19" fill="${hex(P.cream)}" stroke="${hex(P.navy)}" stroke-width="3"/>`;
    return `<g><rect x="${x + 3}" y="${y + 3}" width="122" height="122" rx="12" fill="${bg}" stroke="${edge}" stroke-width="6"/>${icon}<text x="${x + 64}" y="${y + 112}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${hex(P.navy)}">${text}</text></g>`;
  }).join('')}</svg>`;
}

function atlas(part, index = 0) {
  const col = index % 4, row = Math.floor(index / 4);
  part.uvs = [(col + 0.025) / 4, (row + 0.975) / 2, (col + 0.975) / 4, (row + 0.975) / 2,
    (col + 0.975) / 4, (row + 0.025) / 2, (col + 0.025) / 4, (row + 0.025) / 2];
  return part;
}

function label(index, x, y, z, w, h, facing = '+z') {
  return atlas(decal(M.label, x, y, z, w, h, facing), index);
}

function screw(x, y, z, facing = '+z', radius = 0.004) {
  const axis = facing === 'up' ? 'y' : facing.endsWith('x') ? 'x' : 'z';
  const p = cylinder(M.metal, x, y, z, radius, 0.002, { axis, seg: 6, res: 4 });
  const slot = axis === 'y'
    ? box(M.ink, x, y + 0.0012, z, radius * 1.25, 0.0007, 0.0015)
    : axis === 'z'
      ? box(M.ink, x, y, z + (facing === '-z' ? -0.0012 : 0.0012), radius * 1.25, 0.0015, 0.0007)
      : box(M.ink, x + (facing === '-x' ? -0.0012 : 0.0012), y, z, 0.0007, 0.0015, radius * 1.25);
  return [p, slot];
}

function pull(x, y, z, length, vertical = true) {
  if (vertical) {
    cylinder(M.metal, x, y, z, 0.0055, length, { axis: 'y', seg: 6, res: 4 });
    for (const yy of [y - length / 2, y + length / 2]) cylinder(M.metal, x, yy, z, 0.0065, 0.012, { axis: 'z', seg: 6, res: 4 });
  } else {
    cylinder(M.metal, x, y, z, 0.0055, length, { axis: 'x', seg: 6, res: 4 });
    for (const xx of [x - length / 2, x + length / 2]) cylinder(M.metal, xx, y, z, 0.0065, 0.012, { axis: 'z', seg: 6, res: 4 });
  }
}

function hinge(x, y, z) {
  cylinder(M.metal, x, y, z, 0.006, 0.035, { axis: 'y', seg: 6, res: 4 });
  screw(x, y - 0.022, z, '+z', 0.003);
  screw(x, y + 0.022, z, '+z', 0.003);
}

function bench(row, look, variant) {
  const { w: W, d: D, h: H } = row;
  // Bring the colored door skins forward of the carcass face so the full-height
  // panels read clearly from +z; keep their outer faces inside the seat footprint.
  const topH = Math.min(0.066, H * 0.18), front = D / 2 - 0.018;
  const count = variant === '001' ? 2 : variant === '003' ? 4 : 3;
  const bodyTop = H - topH - 0.015, bottom = 0.035, doorH = bodyTop - bottom;

  // The exact outer top is the original soft seat slab; the wood case tucks under it.
  // Let the carcass support the new door plane from behind instead of leaving
  // the colored fronts as a thin floating overlay at the bench's front edge.
  rb(M.wood, 0, (bottom + bodyTop) / 2, 0, W - 0.045, bodyTop - bottom, D - 0.020, 0.009, broad);
  rb(M.fabric, 0, H - topH / 2, 0, W, topH, D, 0.014, { seg: 2, res: 0.22, uv: 0.7 });
  rb(M.accent, 0, bodyTop - 0.012, D / 2 - 0.038, W - 0.038, 0.018, 0.018, 0.004, trim);

  const pitch = (W - 0.045) / count;
  for (let i = 1; i < count; i++) rb(M.wood, -W / 2 + 0.0225 + pitch * i, (bottom + bodyTop) / 2, front - 0.010, 0.014, doorH, 0.025, 0.003, trim);
  for (let i = 0; i < count; i++) {
    const x = -W / 2 + 0.0225 + pitch * (i + 0.5), dw = pitch - 0.014;
    rb(M.paint, x, bottom + doorH / 2, front, dw, doorH, 0.030, 0.006, { ...trim, res: 0.8 });
    // Recessed-looking outline, lower ventilation slots, and a friendly category sticker.
    box(M.accent, x, bottom + doorH - 0.023, front + 0.0155, dw - 0.035, 0.003, 0.002);
    box(M.ink, x, bottom + 0.045, front + 0.0155, Math.min(0.075, dw * 0.48), 0.003, 0.002);
    label(look.label + i, x - dw * 0.12, bottom + doorH * 0.28, front + 0.016, Math.min(0.14, dw * 0.68), 0.050);
    pull(x + dw * 0.25, bottom + doorH * 0.57, D / 2 - 0.010, Math.min(0.075, doorH * 0.38), true);
    for (const yy of [bottom + 0.045, bodyTop - 0.022]) hinge(x - dw * 0.36, yy, D / 2 - 0.010);
    if (variant === '002' && i === 1) {
      // The reinforced version keeps its central strengthening strap.
      rb(M.accent, x, bottom + doorH / 2, front + 0.016, 0.009, doorH - 0.045, 0.004, 0.002, tiny);
      label(6, x, bodyTop - 0.055, front + 0.019, 0.050, 0.024);
    }
  }

  // Piped upholstery seams and a small top label are readable in the overhead view.
  rb(M.accent, 0, H - 0.004, -D * 0.16, W * 0.80, 0.003, 0.003, 0.001, tiny);
  rb(M.accent, -W * 0.35, H - 0.004, 0, 0.003, 0.003, D * 0.56, 0.001, tiny);
  label(look.label, -W * 0.27, H, -D * 0.03, Math.min(0.30, W * 0.27), 0.060, 'up');

  // Four non-slip feet, rear panel screws, and a side maker plate finish the case.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(M.rubber, sx * (W / 2 - 0.10), 0.010, sz * (D / 2 - 0.075), 0.070, 0.020, 0.055, 0.005, tiny);
  for (const sx of [-1, 1]) for (const yy of [0.075, bodyTop - 0.045]) screw(sx * (W / 2 - 0.035), yy, -D / 2 + 0.004, '-z', 0.0035);
  label(7, W / 2 - 0.001, H * 0.50, 0.01, 0.14, 0.055, '+x');
  if (variant === '003') for (let i = 1; i < count; i++) rb(M.accent, -W / 2 + 0.0225 + pitch * i, H - topH - 0.003, 0, 0.006, 0.006, D * 0.70, 0.001, tiny);
}

function toyBlock(x, y, z, size, mat, turn = 0) {
  const part = rb(mat, x, y, z, size, size, size, 0.006, tiny);
  if (turn) {
    // A slight offset in z is enough to make the pile feel hand-placed without changing its footprint.
    part.uvs = part.uvs.map((v, i) => i % 2 ? v + turn * 0.001 : v);
  }
}

function organizerOpen(row, look, variant) {
  const { w: W, d: D, h: H } = row;
  const side = 0.032, front = D / 2 - 0.046;
  const drawers = variant === '002' ? 0.215 : 0.255;
  const tiers = 2;
  const columns = variant === '002' ? 4 : 3;
  const innerW = W - side * 2;
  const openTop = H - 0.047, openBottom = drawers + 0.015;

  // Exact-width top and bottom boards establish the catalog envelope and a stable floor contact.
  rb(M.wood, 0, 0.024, 0, W, 0.048, D, 0.010, broad);
  rb(M.wood, 0, H - 0.024, 0, W, 0.048, D, 0.010, broad);
  for (const sx of [-1, 1]) verticalGrain(rb(M.wood, sx * (W / 2 - side / 2), H / 2, -0.004, side, H - 0.085, D - 0.045, 0.006, broad));
  rb(M.wood, 0, H / 2, -D / 2 + 0.017, W - side * 2, H - 0.085, 0.034, 0.004, broad);

  // The original cubby grid remains open at the front, with a visible shelf lip at every level.
  const cellPitch = innerW / columns;
  for (let i = 1; i < columns; i++) verticalGrain(rb(M.wood, -W / 2 + side + cellPitch * i, (openBottom + openTop) / 2, -0.004, 0.025, openTop - openBottom, D - 0.050, 0.004, trim));
  for (let tier = 0; tier <= tiers; tier++) {
    const y = openBottom + (openTop - openBottom) * tier / tiers;
    rb(M.wood, 0, y, -0.004, innerW, 0.033, D - 0.050, 0.004, trim);
    if (tier < tiers) {
      rb(M.accent, 0, y + 0.017, front - 0.006, innerW - 0.012, 0.009, 0.012, 0.002, tiny);
      label(tier === 0 ? look.label + 4 : look.label + 1, 0, y + 0.017, front + 0.001, Math.min(0.24, W * 0.26), 0.042);
    }
  }

  // Three pull-out toy trays occupy the low bank shown in the original front.
  const binH = drawers - 0.075;
  for (let i = 0; i < columns; i++) {
    const x = -W / 2 + side + cellPitch * (i + 0.5), bw = cellPitch - 0.036;
    rb(M.paint, x, 0.048 + binH / 2, front - 0.008, bw, binH, 0.080, 0.008, trim);
    rb(M.accent, x, 0.048 + binH - 0.018, front + 0.034, bw - 0.035, 0.006, 0.004, 0.001, tiny);
    pull(x, 0.048 + binH * 0.53, D / 2 - 0.010, Math.min(0.075, bw * 0.47), false);
    label(look.bins + i, x, 0.048 + binH * 0.25, front + 0.035, Math.min(0.11, bw * 0.62), 0.044);
    for (const xx of [x - bw * 0.35, x + bw * 0.35]) screw(xx, 0.062, D / 2 - 0.006, '+z', 0.0028);
  }

  // Small, varied contents make each open bay read as a toy shelf rather than an empty grid.
  for (let tier = 0; tier < tiers; tier++) {
    const y0 = openBottom + (openTop - openBottom) * tier / tiers;
    const cellH = (openTop - openBottom) / tiers;
    for (let i = 0; i < columns; i++) {
      const x = -W / 2 + side + cellPitch * (i + 0.5), z = D / 2 - 0.135;
      const yy = y0 + cellH * 0.40;
      toyBlock(x - cellPitch * 0.19, yy, z, Math.min(0.048, cellPitch * 0.22), (i + tier) % 2 ? M.accent : M.paint, i);
      if ((i + tier) % 2 === 0) cylinder(M.fabric, x + cellPitch * 0.12, yy + 0.028, z, Math.min(0.022, cellPitch * 0.1), 0.052, { axis: 'y', seg: 8, res: 4 });
      else rb(M.accent, x + cellPitch * 0.16, yy + 0.035, z, Math.min(0.042, cellPitch * 0.20), 0.072, 0.040, 0.009, tiny);
    }
  }

  // Top panels, feet, side fasteners, and a rear assembly label keep the back as finished as the front.
  for (let i = 1; i < 3; i++) box(M.accent, -W / 2 + W * i / 3, H - 0.002, 0, 0.004, 0.003, D * 0.74);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(M.rubber, sx * (W / 2 - 0.075), 0.009, sz * (D / 2 - 0.065), 0.055, 0.018, 0.050, 0.004, tiny);
  for (const sx of [-1, 1]) for (const yy of [0.080, H - 0.090]) screw(sx * (W / 2 - 0.035), yy, -D / 2 + 0.004, '-z', 0.0035);
  for (const yy of [drawers + 0.012, H * 0.51, H * 0.76]) box(M.accent, 0, yy, -D / 2 + 0.0015, W - 0.085, 0.005, 0.003);
  label(6, -W * 0.25, H * 0.16, -D / 2, 0.18, 0.050, '-z');
}

function organizerClosed(row, look) {
  const { w: W, d: D, h: H } = row;
  const side = 0.032, front = D / 2 - 0.046, count = 5;
  const pitch = (W - 0.050) / count, bottom = 0.045, top = H - 0.050, doorH = top - bottom;
  rb(M.wood, 0, 0.024, 0, W, 0.048, D, 0.010, broad);
  rb(M.wood, 0, H - 0.024, 0, W, 0.048, D, 0.010, broad);
  for (const sx of [-1, 1]) verticalGrain(rb(M.wood, sx * (W / 2 - side / 2), H / 2, -0.004, side, H - 0.085, D - 0.045, 0.006, broad));
  rb(M.wood, 0, H / 2, -D / 2 + 0.017, W - side * 2, H - 0.085, 0.034, 0.004, broad);

  for (let i = 0; i < count; i++) {
    const x = -W / 2 + 0.025 + pitch * (i + 0.5), dw = pitch - 0.012;
    rb(M.paint, x, bottom + doorH / 2, front, dw, doorH, 0.030, 0.007, { ...trim, res: 0.8 });
    // Shallow inset panel and lower ventilation marks preserve the original tall-module rhythm.
    rb(M.paint, x, bottom + doorH * 0.56, front + 0.016, dw - 0.032, doorH * 0.66, 0.004, 0.003, tiny);
    box(M.ink, x, bottom + 0.055, front + 0.0185, dw * 0.43, 0.003, 0.002);
    box(M.ink, x, bottom + 0.068, front + 0.0185, dw * 0.43, 0.003, 0.002);
    label(look.label + i, x, top - 0.078, front + 0.0185, Math.min(0.14, dw * 0.68), 0.050);
    pull(x + dw * 0.25, bottom + doorH * 0.57, D / 2 - 0.010, Math.min(0.080, doorH * 0.38), true);
    hinge(x - dw * 0.36, bottom + 0.048, D / 2 - 0.010);
    hinge(x - dw * 0.36, top - 0.045, D / 2 - 0.010);
    screw(x, top - 0.032, front + 0.017, '+z', 0.003);
  }
  for (let i = 1; i < count; i++) box(M.accent, -W / 2 + 0.025 + pitch * i, H - 0.002, 0, 0.004, 0.003, D * 0.74);
  // Rear shelf lines and fasteners echo the original back's horizontal modules.
  for (const yy of [0.23, 0.45, 0.67]) {
    rb(M.accent, 0, yy, -D / 2 + 0.037, W - 0.080, 0.012, 0.010, 0.002, tiny);
    for (const sx of [-1, 1]) screw(sx * (W / 2 - 0.070), yy, -D / 2 + 0.055, '-z', 0.003);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(M.rubber, sx * (W / 2 - 0.075), 0.009, sz * (D / 2 - 0.065), 0.055, 0.018, 0.050, 0.004, tiny);
  label(7, W * 0.22, 0.13, -D / 2, 0.18, 0.050, '-z');
}

export default async function make(row) {
  const variant = keyOf(row.short), look = LOOKS[variant] || LOOKS['001'];
  if (row.short.includes('toy-storage-bench')) bench(row, look, variant);
  else if (variant === '003') organizerClosed(row, look);
  else organizerOpen(row, look, variant);
  return {
    materials: [
      { name: 'Warm wood carcass', texture: 0 },
      { name: 'Pastel painted panels', texture: 1 },
      { name: 'Contrasting edge and trim', texture: 2 },
      { name: 'Soft washable upholstery and toys', texture: 3 },
      { name: 'Brushed child-safe hardware', texture: 4 },
      { name: 'Korean toy-category labels', texture: 5 },
      { name: 'Quiet charcoal rubber', color: rgba(P.charcoal) },
      { name: 'Recessed shadow seams', color: rgba(P.navy) },
    ],
    textures: [
      await woodTexture(look.wood, { size: 128, seed: 56, marks: true }),
      await paintTexture(look.paint, { size: 128, seed: 56, chips: 0.998, under: P.cream }),
      await paintTexture(look.accent, { size: 96, seed: 58, chips: 0.998, under: P.cream }),
      await fabricTexture(look.top, { size: 128, seed: 59 }),
      await metalTexture(P.steel, { size: 64, seed: 60 }),
      await drawing(labelSvg(), 256, 128),
    ],
    bake: { strength: 0.46, far: 0.22 },
  };
}
