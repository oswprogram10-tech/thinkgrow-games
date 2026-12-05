// Korean-neighbourhood Japanese and Italian restaurants. A retains its hipped
// slate roof; B retains its two-storey terrace, wraparound canopy and rooftop
// gable. The four catalog variants share this construction and sign atlas.
import { box, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, labelTexture, drawing } from '../../style.mjs';

const rgba = (c) => [...c, 1];
const clampHex = (v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
const hex = (c) => `#${c.map(clampHex).join('')}`;

function face(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map((v) => v / len);
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const P = points.flat();
  allParts().push({ material, positions: P, normals: points.flatMap(() => normal),
    uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } });
}

// Build a wall as panels around genuine openings. Every pane and frame is a
// separate, slightly stepped surface so no coplanar layers streak in renders.
function wallZ(mat, cx, z, width, y0, y1, holes, depth = 0.16) {
  const lo = cx - width / 2, hi = cx + width / 2;
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let yi = 1; yi < ys.length; yi++) {
    const bottom = ys[yi - 1], top = ys[yi];
    if (top <= y0 || bottom >= y1) continue;
    const cuts = holes.filter((h) => h.y0 < top && h.y1 > bottom).sort((a, b) => a.lo - b.lo);
    let x = lo;
    for (const h of [...cuts, { lo: hi, hi }]) {
      const end = Math.min(hi, h.lo);
      if (end > x + 1e-4) box(mat, (x + end) / 2, (bottom + top) / 2, z, end - x, top - bottom, depth);
      x = Math.max(x, h.hi);
      if (x >= hi) break;
    }
  }
}

function wallX(mat, x, cz, depth, y0, y1, holes, thickness = 0.16) {
  const lo = cz - depth / 2, hi = cz + depth / 2;
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let yi = 1; yi < ys.length; yi++) {
    const bottom = ys[yi - 1], top = ys[yi];
    if (top <= y0 || bottom >= y1) continue;
    const cuts = holes.filter((h) => h.y0 < top && h.y1 > bottom).sort((a, b) => a.lo - b.lo);
    let z = lo;
    for (const h of [...cuts, { lo: hi, hi }]) {
      const end = Math.min(hi, h.lo);
      if (end > z + 1e-4) box(mat, x, (bottom + top) / 2, (z + end) / 2, thickness, top - bottom, end - z);
      z = Math.max(z, h.hi);
      if (z >= hi) break;
    }
  }
}

function cropPanel(material, x, y, z, w, h, crop) {
  const p = decal(material, x, y, z, w, h, '+z');
  const [u, v, rw, rh] = crop;
  p.uvs = p.uvs.map((value, i) => i % 2 ? v + value * rh : u + value * rw);
  return p;
}

function hipRoof(m, cx, cz, w, d, eave, peak, ridgeLength) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const rx = ridgeLength / 2;
  const r0 = [cx - rx, peak, cz], r1 = [cx + rx, peak, cz];
  face(m.slate, [[x0, eave, z1], [x1, eave, z1], r1, r0]);
  face(m.slate, [[x1, eave, z0], [x0, eave, z0], r0, r1]);
  face(m.slate, [[x0, eave, z0], [x0, eave, z1], r0]);
  face(m.slate, [[x1, eave, z1], [x1, eave, z0], r1]);
  // Narrow eave and ridge caps sit within the original roof silhouette.
  for (const z of [z0 + 0.055, z1 - 0.055]) box(m.roofEdge, cx, eave - 0.035, z, w - 0.12, 0.09, 0.085);
  for (const x of [x0 + 0.055, x1 - 0.055]) box(m.roofEdge, x, eave - 0.035, cz, 0.085, 0.09, d - 0.12);
  box(m.roofEdge, cx, peak - 0.025, cz, ridgeLength, 0.075, 0.085);
}

function frontWindow(m, x, y, w, h, wallFace, show = 'dining') {
  const glassZ = wallFace + 0.012, frameZ = wallFace + 0.055;
  box(m.glass, x, y, glassZ, w - 0.12, h - 0.12, 0.028);
  for (const side of [-1, 1]) box(m.trim, x + side * (w / 2 - 0.038), y, frameZ, 0.076, h + 0.015, 0.085);
  for (const side of [-1, 1]) box(m.trim, x, y + side * (h / 2 - 0.038), frameZ, w - 0.07, 0.076, 0.085);
  box(m.trim, x, y, frameZ + 0.012, 0.038, h - 0.12, 0.045);
  box(m.trim, x, y - 0.03, frameZ + 0.014, w - 0.12, 0.034, 0.045);
  box(m.stone, x, y - h / 2 - 0.075, wallFace + 0.065, w + 0.18, 0.09, 0.20);
  box(m.wood, x, y + h / 2 + 0.08, wallFace + 0.025, w + 0.14, 0.09, 0.13);
  // A shallow counter, plates and food sit inside the room just behind the
  // original's opaque mint glazing, matching the catalog's closed shop front.
  const innerZ = wallFace - 0.26;
  box(m.inside, x, 0.88, innerZ, Math.min(w * 0.78, 0.95), 0.07, 0.40);
  for (const dx of [-0.29, 0.29]) box(m.wood, x + dx, 0.48, innerZ, 0.055, 0.76, 0.34);
  for (let i = -1; i <= 1; i++) {
    const px = x + i * Math.min(0.24, w * 0.22);
    cylinder(m.plate, px, 0.99, innerZ + 0.01, 0.105, 0.024, { seg: 8, res: 10 });
    cylinder(i === 0 ? m.food : m.veg, px, 1.06, innerZ + 0.01, 0.065, 0.11, { seg: 8, res: 10 });
  }
  if (show === 'upstairs') {
    box(m.inside, x, y - 0.04, innerZ, w * 0.55, 0.09, 0.16);
    box(m.wood, x, y + 0.1, innerZ, w * 0.5, 0.035, 0.10);
  }
}

function sideWindow(m, z, y, w, h, wallFace) {
  box(m.glass, wallFace + 0.012, y, z, 0.028, h - 0.12, w - 0.12);
  for (const side of [-1, 1]) box(m.trim, wallFace + 0.055, y, z + side * (w / 2 - 0.038), 0.085, h + 0.015, 0.076);
  for (const side of [-1, 1]) box(m.trim, wallFace + 0.055, y + side * (h / 2 - 0.038), z, 0.085, 0.076, w - 0.07);
  box(m.trim, wallFace + 0.067, y, z, 0.045, h - 0.12, 0.038);
  box(m.stone, wallFace + 0.065, y - h / 2 - 0.075, z, 0.20, 0.09, w + 0.17);
  box(m.wood, wallFace + 0.025, y + h / 2 + 0.08, z, 0.13, 0.09, w + 0.12);
}

function door(m, x, surface, width, height, outward = 1, stepDepth = 0.30) {
  const bottom = 0.13, top = bottom + height, centerY = (bottom + top) / 2;
  const centerZ = surface - outward * 0.045;
  box(m.door, x, centerY, centerZ, width, height, 0.09);
  for (const side of [-1, 1]) box(m.trim, x + side * (width / 2 + 0.055), (top + bottom) / 2, surface - outward * 0.035, 0.09, height + 0.16, 0.14);
  box(m.trim, x, top + 0.08, surface - outward * 0.035, width + 0.20, 0.10, 0.14);
  // Two recessed-looking raised panels and a solid brass pull, stepped away
  // from the teal/oxblood door leaf rather than coplanar with its face.
  for (const sy of [0.58, 1.28]) {
    const panelH = sy < 1 ? 0.42 : 0.46;
    box(m.doorInset, x, sy, surface + outward * 0.012, width * 0.62, panelH, 0.025);
    for (const side of [-1, 1]) box(m.brass, x + side * width * 0.31, sy, surface + outward * 0.03, 0.016, panelH, 0.012);
  }
  box(m.brass, x + width * 0.30, 0.98, surface + outward * 0.045, 0.035, 0.15, 0.035);
  box(m.stone, x, 0.075, surface + outward * (stepDepth / 2 - 0.025), width + 0.30, 0.15, stepDepth);
  box(m.wood, x, 0.17, surface + outward * 0.04, width + 0.16, 0.035, 0.16);
  // A little wall lantern and a Korean open-hours tag flank the entrance.
  const sideX = x + width / 2 + 0.23;
  box(m.dark, sideX, 1.72, surface - outward * 0.065, 0.16, 0.22, 0.13);
  box(m.lamp, sideX, 1.72, surface + outward * 0.012, 0.11, 0.14, 0.025);
  cropPanel(m.label, sideX, 1.38, surface + outward * 0.055, 0.25, 0.14, [0, 0, 0.5, 1]);
}

function rearDoor(m, x, wallBack, minZ) {
  const width = 0.72, h = 1.62, bottom = 0.13, surface = wallBack - 0.012;
  box(m.door, x, bottom + h / 2, wallBack + 0.045, width, h, 0.09);
  for (const side of [-1, 1]) box(m.trim, x + side * (width / 2 + 0.05), 0.96, wallBack + 0.025, 0.08, 1.78, 0.14);
  box(m.trim, x, 1.88, wallBack + 0.025, width + 0.18, 0.09, 0.14);
  for (const side of [-1, 1]) box(m.brass, x + side * 0.19, 0.91, wallBack - 0.008, 0.018, 1.20, 0.018);
  box(m.brass, x + 0.23, 0.93, wallBack - 0.015, 0.035, 0.14, 0.035);
  const depth = Math.min(0.22, Math.max(0.11, wallBack - minZ - 0.035));
  box(m.stone, x, 0.07, wallBack - depth / 2, 0.94, 0.14, depth);
  box(m.dark, x, 1.83, surface - 0.035, 0.15, 0.13, 0.12);
  box(m.lamp, x, 1.83, surface - 0.10, 0.10, 0.075, 0.018);
}

function signboard(m, g, title, subtitle) {
  const y = g.B ? 2.55 : 2.45, h = g.B ? 0.52 : 0.56;
  const x = g.entrance.x - (g.B ? 0.18 : 0.43), w = g.B ? 1.72 : 1.58;
  const front = g.maxZ - 0.075, z = front - 0.065;
  box(m.signBase, x, y, z, w, h, 0.13);
  for (const side of [-1, 1]) {
    const depth = z - g.front + 0.08;
    box(m.brass, x + side * w * 0.34, y, (z - 0.06 + g.front) / 2, 0.035, 0.06, depth);
  }
  decal(m.brand, x, y, front, w - 0.07, h - 0.06, '+z');
  // Small warm bulbs on the lower sign rail, not overlapping its lettering.
  for (const side of [-1, 1]) cylinder(m.lamp, x + side * (w / 2 - 0.10), y - h / 2 + 0.065, front + 0.006, 0.025, 0.035, { seg: 8, res: 10 });
}

function canopy(m, g) {
  const maxZ = g.maxZ, front = maxZ - 0.08;
  const depth = front - g.front + 0.06, centerZ = (front + g.front - 0.06) / 2;
  const y = g.B ? 2.16 : 2.10, width = g.W - (g.B ? 0.18 : 0.14);
  box(m.awning, g.cx, y, centerZ, width, 0.16, depth);
  const valanceY = y - 0.13, stripeZ = front - 0.035;
  box(m.trim, g.cx, valanceY, stripeZ, width - 0.04, 0.075, 0.045);
  const count = 14, sw = (width - 0.06) / count;
  for (let i = 0; i < count; i += 2) box(m.awning, g.cx - (width - 0.06) / 2 + (i + 0.5) * sw, valanceY, stripeZ + 0.027, sw, 0.075, 0.018);
  if (g.B) {
    const postZ = front - 0.09, postH = y - 0.08;
    for (const side of [-1, 1]) box(m.wood, g.cx + side * (width / 2 - 0.16), postH / 2, postZ, 0.11, postH, 0.11);
    // The terracotta side return wraps the right-hand corner like the original.
    const rightEdge = g.cx + g.bodyW / 2, outerX = g.cx + g.W / 2 - 0.07, sideW = outerX - rightEdge + 0.06;
    const sideD = g.front - g.bodyBack + 0.06;
    box(m.awning, rightEdge + sideW / 2 - 0.025, y, (g.front + g.bodyBack) / 2, sideW, 0.16, sideD);
  }
}

function streetFurniture(m, g, cuisine) {
  const doorX = g.entrance.x, z = g.maxZ - 0.29;
  // Folded menu easel just left of the entrance, sized to remain in the lot.
  const mx = Math.max(g.cx - g.W * 0.32, doorX - 1.34);
  for (const side of [-1, 1]) box(m.wood, mx + side * 0.19, 0.28, z, 0.045, 0.55, 0.16);
  box(m.signBase, mx, 0.56, z - 0.01, 0.44, 0.50, 0.10);
  box(m.dark, mx, 0.56, z + 0.047, 0.36, 0.40, 0.015);
  cropPanel(m.label, mx, 0.56, z + 0.057, 0.34, 0.35, cuisine === 'japanese' ? [0, 0, 0.5, 1] : [0.5, 0, 0.5, 1]);
  for (const x of [g.cx - g.W * 0.40, g.cx + g.W * 0.40]) {
    const pz = g.maxZ - 0.24;
    cylinder(m.pot, x, 0.14, pz, 0.14, 0.28, { seg: 8, res: 10, caps: false });
    cylinder(m.brass, x, 0.27, pz, 0.15, 0.035, { seg: 8, res: 10, caps: false });
    cylinder(m.soil, x, 0.285, pz, 0.115, 0.018, { seg: 8, res: 10 });
    box(m.leaf, x, 0.49, pz, 0.07, 0.42, 0.07);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4, px = x + Math.cos(a) * 0.10, pz2 = pz + Math.sin(a) * 0.10;
      const leaf = box(i % 2 ? m.veg : m.leaf, px, 0.48 + (i % 2) * 0.06, pz2, 0.13, 0.07, 0.055);
      transform(leaf, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 24 : -24, about: [px, 0.48, pz2] });
    }
  }
  // A slatted timber bench and a lidded recycling bin beside the storefront.
  const bx = g.cx + g.W * 0.30, bz = g.maxZ - 0.24;
  for (const side of [-1, 1]) {
    box(m.dark, bx + side * 0.36, 0.23, bz, 0.055, 0.42, 0.22);
    box(m.dark, bx + side * 0.36, 0.55, bz - 0.09, 0.055, 0.40, 0.06);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, 0.43, bz - 0.07 + i * 0.07, 0.88, 0.055, 0.06);
  const binX = doorX + 0.78, binZ = g.maxZ - 0.26;
  box(m.sage, binX, 0.24, binZ, 0.27, 0.44, 0.24);
  box(m.dark, binX, 0.48, binZ, 0.30, 0.055, 0.26);
  box(m.trim, binX, 0.28, binZ + 0.126, 0.18, 0.09, 0.012);
}

function services(m, g) {
  const pipeTop = g.B ? 4.08 : 2.63;
  for (const side of [-1, 1]) {
    const x = g.cx + side * (g.bodyW / 2 - 0.12), z = g.bodyBack + 0.08;
    cylinder(m.dark, x, pipeTop / 2, z, 0.032, pipeTop, { seg: 8, res: 10 });
    for (const y of [0.38, pipeTop - 0.22]) box(m.steel, x, y, z + 0.035, 0.075, 0.035, 0.06);
    box(m.dark, x + side * 0.03, pipeTop - 0.04, z + 0.015, 0.07, 0.045, 0.12);
  }
  // One compact condenser on the right wall, with brackets contacting render.
  const right = g.cx + g.bodyW / 2, acZ = g.bodyBack + 0.72, acY = g.B ? 1.42 : 1.38;
  for (const dz of [-0.18, 0.18]) box(m.steel, right + 0.055, acY - 0.24, acZ + dz, 0.11, 0.045, 0.055);
  box(m.dark, right + 0.08, acY, acZ, 0.16, 0.43, 0.53);
  cylinder(m.steel, right + 0.15, acY, acZ + 0.07, 0.13, 0.020, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(m.trim, right + 0.159, acY + i * 0.045, acZ + 0.07, 0.018, 0.014, 0.22);
  // Shallow gutter below the eave and a drain shoe at the foot of each pipe.
  if (!g.B) {
    for (const x of [g.cx - g.W * 0.38, g.cx + g.W * 0.38]) box(m.roofEdge, x, 2.64, g.bodyBack + 0.08, 0.06, 0.08, 0.12);
  }
}

function rooftop(m, g) {
  const deckY = 4.18;
  box(m.stone, g.cx, 4.13, 0, g.W - 0.24, 0.14, g.D - 0.24);
  // Low coping walls trace the original rooftop terrace perimeter.
  const edgeX = g.cx + g.W / 2, edgeL = g.cx - g.W / 2, edgeZ = g.D / 2, edgeBack = -g.D / 2;
  for (const z of [edgeZ - 0.06, edgeBack + 0.06]) box(m.trim, g.cx, 4.31, z, g.W, 0.24, 0.12);
  for (const x of [edgeX - 0.06, edgeL + 0.06]) box(m.trim, x, 4.31, 0, 0.12, 0.24, g.D);
  // Full-size rooftop service room with its own original gable, ridge and
  // cream triangular ends; the roof is adjusted to the catalog's exact top.
  const rx = g.cx + 0.02, rz = -0.13, rw = 2.70, rd = 2.42;
  box(m.stone, rx, 4.245, rz, rw + 0.12, 0.13, rd + 0.12);
  box(m.wall, rx, 4.66, rz, rw, 0.72, rd);
  const front = rz + rd / 2;
  const roofStart = allParts().length;
  prism(m.slate, m.wall, rx, 5.01, rz, rw + 0.30, rd + 0.28, 0.71,
    { ridge: 'z', slab: 0.075, uv: 1.5, res: 0 });
  const roofParts = allParts().slice(roofStart);
  const maxRoof = Math.max(...roofParts.flatMap((p) => p.box.max[1]));
  const shift = g.H - maxRoof;
  for (const part of roofParts) transform(part, { move: [0, shift, 0] });
  // Dark rake and eave trim touches the gable roof without flattening its form.
  const eave = 5.01 + shift;
  for (const side of [-1, 1]) box(m.roofEdge, rx, eave - 0.035, rz + side * (rd / 2 + 0.12), rw + 0.24, 0.085, 0.075);
  // A small circular vent in the front gable and simple louvre bars.
  cylinder(m.dark, rx, 5.30 + shift, front + 0.035, 0.12, 0.04, { axis: 'z', seg: 10, res: 10 });
  for (let i = -1; i <= 1; i++) box(m.trim, rx, 5.30 + shift + i * 0.045, front + 0.06, 0.16, 0.014, 0.012);
  // Low wide condenser and squat water tank remain below the roof ridge.
  box(m.dark, rx - 1.78, deckY + 0.13, rz - 0.97, 0.68, 0.25, 0.47);
  box(m.steel, rx - 1.78, deckY + 0.265, rz - 0.97, 0.73, 0.035, 0.51);
  const tx = rx + 1.78, tz = rz - 0.98;
  for (const dx of [-0.12, 0.12]) box(m.steel, tx + dx, 4.32, tz, 0.035, 0.20, 0.035);
  cylinder(m.steel, tx, 4.54, tz, 0.22, 0.40, { seg: 10, res: 10 });
  cylinder(m.roofEdge, tx, 4.75, tz, 0.23, 0.035, { seg: 10, res: 10 });
  box(m.dark, tx, 4.82, tz, 0.30, 0.10, 0.30);
}

async function textures(cuisine, B, palette) {
  const japanese = cuisine === 'japanese';
  const title = japanese ? '일식당' : '이탈리아 요리';
  const sub = japanese ? (B ? '초밥 · 덮밥 · 정식' : '초밥 · 정식') : (B ? '파스타 · 피자 · 와인' : '파스타 · 피자');
  const bg = hex(palette.sign), lettering = '#fff4df', gold = '#e3bd70';
  const icon = japanese
    ? '<path d="M44 82H123Q117 125 83 136Q50 126 44 82Z" fill="#f1c98c"/><path d="M39 78H128M65 64H102" stroke="#fff4df" stroke-width="8" stroke-linecap="round"/><path d="M67 99Q84 91 101 99" fill="none" stroke="#ba6950" stroke-width="7"/>'
    : '<path d="M50 119L78 53L119 120Z" fill="#e9bd63" stroke="#fff4df" stroke-width="5"/><circle cx="83" cy="91" r="6" fill="#b84f38"/><circle cx="99" cy="108" r="5" fill="#b84f38"/><path d="M67 104L106 103" stroke="#658a58" stroke-width="5"/>';
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192"><rect width="512" height="192" rx="14" fill="${bg}"/><rect x="7" y="7" width="498" height="178" rx="10" fill="none" stroke="${gold}" stroke-width="5"/>${icon}<text x="320" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${japanese ? 62 : 48}" fill="${lettering}">${title}</text><path d="M154 111H477" stroke="${gold}" stroke-width="2"/><text x="320" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#f2d895">${sub}</text></svg>`, 512, 192);
  const label = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="128" height="128" rx="9" fill="#f8f1dc"/><rect x="3" y="3" width="122" height="122" rx="8" fill="none" stroke="#c89f55" stroke-width="5"/><text x="64" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#315b50">영업중</text><rect x="128" width="128" height="128" rx="9" fill="#f8f1dc"/><rect x="131" y="3" width="122" height="122" rx="8" fill="none" stroke="#c89f55" stroke-width="5"/><text x="192" y="72" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="35" fill="#315b50">12-3</text></svg>', 256, 128);
  return [sign, label];
}

export default async function makeShop(row, cuisine) {
  const B = /-b-v1$/.test(row.short || row.id || ''), W = row.w, D = row.d, H = row.h;
  const entrance = row.entrance || { x: 0, z: D / 2 - 0.25, nx: 0, nz: 1 };
  if (entrance.nx !== 0 || entrance.nz !== 1) throw new Error('C04 restaurant entrance must face +z');
  const cx = B ? -0.1375 : 0, maxX = cx + W / 2, minX = cx - W / 2, maxZ = D / 2, minZ = -D / 2;
  const bodyW = W - (B ? 0.52 : 0.36), bodyFront = B ? 1.34 : 1.82, bodyBack = B ? -1.98 : -1.98;
  const bodyD = bodyFront - bodyBack, bodyZ = (bodyFront + bodyBack) / 2, side = bodyW / 2;
  const wallTop = B ? 4.08 : 2.70, frontFace = bodyFront + 0.08, rightFace = cx + side + 0.08;
  const g = { B, W, D, H, cx, maxX, minX, maxZ, minZ, bodyW, bodyFront, bodyBack, bodyD, bodyZ, wallTop, entrance, front: bodyFront };
  const wall = cuisine === 'japanese'
    ? (B ? [0.80, 0.64, 0.39] : [0.78, 0.66, 0.43])
    : (B ? [0.87, 0.73, 0.56] : [0.87, 0.79, 0.63]);
  const palette = {
    wall,
    trim: [0.96, 0.88, 0.72], stone: [0.58, 0.52, 0.41], slate: [0.12, 0.18, 0.20],
    roofEdge: [0.09, 0.13, 0.15], awning: B ? [0.49, 0.16, 0.09] : [0.29, 0.37, 0.18],
    door: cuisine === 'japanese' ? (B ? [0.10, 0.19, 0.26] : [0.10, 0.24, 0.20])
      : (B ? [0.22, 0.11, 0.13] : [0.10, 0.21, 0.27]),
    sign: cuisine === 'japanese' ? (B ? [0.10, 0.22, 0.28] : [0.10, 0.27, 0.21])
      : (B ? [0.12, 0.24, 0.20] : [0.28, 0.16, 0.17]),
  };
  const materials = [], m = {};
  const add = (key, name, color, extra = {}) => { m[key] = materials.length; materials.push({ name, color: rgba(color), ...extra }); };
  add('wall', 'Warm restaurant plaster', palette.wall);
  add('trim', 'Cream painted window frames', palette.trim);
  add('stone', 'Warm stone sill and threshold', palette.stone);
  add('slate', 'Original dark slate roof', palette.slate);
  add('roofEdge', 'Slate fascia and roof fittings', palette.roofEdge);
  add('awning', 'Original olive or terracotta canopy', palette.awning);
  add('door', 'Saturated restaurant entrance', palette.door);
  add('doorInset', 'Raised door panels', cuisine === 'japanese' ? [0.16, 0.31, 0.26] : [0.30, 0.16, 0.16]);
  add('glass', 'Flat original mint glazing', [0.347, 0.624, 0.558]);
  add('inside', 'Warm dining-room surfaces', [0.93, 0.75, 0.45]);
  add('wood', 'Oak shutters, posts and furniture', [0.48, 0.30, 0.16]);
  add('dark', 'Matte charcoal metalwork', [0.20, 0.23, 0.24]);
  add('steel', 'Dull condenser and tank steel', [0.40, 0.43, 0.42]);
  add('brass', 'Warm brass fittings', [0.66, 0.45, 0.16]);
  add('signBase', 'Painted Korean signboard casing', palette.sign);
  add('brand', 'Restaurant sign artwork', [1, 1, 1], { texture: 0 });
  add('label', 'Shop hours, menu and number plate', [1, 1, 1], { texture: 1 });
  add('lamp', 'Warm doorway and sign lamps', [0.98, 0.72, 0.30]);
  add('food', 'Menu and display accents', cuisine === 'japanese' ? [0.78, 0.31, 0.18] : [0.78, 0.25, 0.14]);
  add('plate', 'Ceramic serving plates', [0.94, 0.83, 0.60]);
  add('veg', 'Fresh herb and vegetable green', [0.28, 0.48, 0.23]);
  add('sage', 'Neighbourhood recycling bin', [0.31, 0.43, 0.30]);
  add('pot', 'Terracotta planters', [0.63, 0.31, 0.19]);
  add('soil', 'Planter soil', [0.22, 0.16, 0.10]);
  const tex = await textures(cuisine, B, palette);

  // Narrow footing only: no paved base or plaza. Wall and roof massing stay
  // within the original footprint and the roof/terrace establishes the bounds.
  box(m.stone, cx, 0.055, bodyZ, bodyW + 0.16, 0.11, bodyD + 0.16);
  const frontWindows = B
    ? [{ x: cx - 1.72, y: 1.32, w: 1.17, h: 0.88 }, { x: cx + 1.72, y: 1.32, w: 1.17, h: 0.88 }]
    : [{ x: cx - 1.40, y: 1.34, w: 1.16, h: 0.88 }, { x: cx + 1.40, y: 1.34, w: 1.22, h: 0.88 }];
  const doorHole = { lo: entrance.x - 0.47, hi: entrance.x + 0.47, y0: 0.12, y1: 2.03 };
  const frontHoles = [...frontWindows.map((win) => ({ lo: win.x - win.w / 2, hi: win.x + win.w / 2,
    y0: win.y - win.h / 2, y1: win.y + win.h / 2 })), doorHole];
  const upperWindows = B ? [-1.78, 0, 1.78].map((offset) => ({ x: cx + offset, y: 3.22, w: 0.91, h: 0.67 })) : [];
  const allFrontHoles = [...frontHoles, ...upperWindows.map((win) => ({ lo: win.x - win.w / 2, hi: win.x + win.w / 2,
    y0: win.y - win.h / 2, y1: win.y + win.h / 2 }))];
  wallZ(m.wall, cx, bodyFront, bodyW, 0.12, wallTop, allFrontHoles);
  const sideHoles = B
    ? [{ lo: -0.96, hi: -0.20, y0: 0.88, y1: 1.80 }, { lo: 0.45, hi: 1.19, y0: 2.78, y1: 3.47 }]
    : [{ lo: -1.20, hi: -0.38, y0: 0.91, y1: 1.78 }, { lo: 0.38, hi: 1.18, y0: 0.91, y1: 1.78 }];
  wallX(m.wall, cx + side - 0.08, bodyZ, bodyD, 0.12, wallTop, sideHoles);
  wallX(m.wall, cx - side + 0.08, bodyZ, bodyD, 0.12, wallTop, []);
  const rearX = cx - 0.58;
  wallZ(m.wall, cx, bodyBack, bodyW, 0.12, wallTop,
    [{ lo: rearX - 0.42, hi: rearX + 0.42, y0: 0.12, y1: 1.80 }]);

  // Window mullions, deep sills, shutter boxes and service details.
  for (const win of frontWindows) frontWindow(m, win.x, win.y, win.w, win.h, frontFace);
  for (const win of upperWindows) frontWindow(m, win.x, win.y, win.w, win.h, frontFace, 'upstairs');
  const rightSurface = cx + side;
  for (const hole of sideHoles) sideWindow(m, (hole.lo + hole.hi) / 2, (hole.y0 + hole.y1) / 2,
    hole.hi - hole.lo, hole.y1 - hole.y0, rightSurface);
  // Simple pilaster bands and a second-storey floor-line cornice.
  for (const x of [cx - side + 0.07, cx + side - 0.07]) {
    box(m.trim, x, B ? 2.10 : 1.35, frontFace + 0.025, 0.10, B ? 3.80 : 2.30, 0.065);
  }
  if (B) box(m.stone, cx, 2.28, frontFace + 0.02, bodyW - 0.15, 0.10, 0.08);

  if (!B) {
    hipRoof(m, cx, 0, W, D, 2.72, 3.39, 1.08);
    // Original rear-left chimney: clay shaft, cream cap, and a short slate
    // flashing collar that follows the hipped roof rather than replacing it.
    box(m.roofEdge, cx - 1.48, 2.965, -1.48, 0.40, 0.10, 0.40);
    box(m.pot, cx - 1.48, 3.20, -1.48, 0.29, 0.42, 0.29);
    box(m.trim, cx - 1.48, 3.47, -1.48, 0.39, 0.12, 0.39);
    box(m.roofEdge, cx + 0.95, 2.98, -1.42, 0.25, 0.08, 0.25);
    box(m.dark, cx + 0.95, 3.09, -1.42, 0.12, 0.17, 0.12);
    box(m.roofEdge, cx + 0.95, 3.19, -1.42, 0.20, 0.045, 0.20);
  } else {
    // Flat accessible terrace/parapet and the rooftop room's own gable roof.
    rooftop(m, g);
  }

  // Genuine recessed front doorway returns from the facade to the catalog
  // entrance point, with the door's exterior plane exactly at row.entrance.
  const reveal = entrance.z - bodyFront;
  for (const s of [-1, 1]) box(m.wall, entrance.x + s * 0.49, 1.04, (entrance.z + bodyFront) / 2, 0.08, 1.84, reveal);
  box(m.trim, entrance.x, 2.01, (entrance.z + bodyFront) / 2, 1.04, 0.10, reveal);
  door(m, entrance.x, entrance.z, 0.78, B ? 1.82 : 1.78, 1, B ? 0.30 : 0.25);
  rearDoor(m, rearX, bodyBack, minZ);
  canopy(m, g);
  signboard(m, g, cuisine === 'japanese' ? '일식당' : '이탈리아 요리', cuisine === 'japanese' ? '초밥 · 정식' : '파스타 · 피자');
  streetFurniture(m, g, cuisine);
  services(m, g);
  // A visible Korean street number plate by the entrance and address-sized
  // plate on the upper wall; every label is stepped forward from its backing.
  box(m.signBase, entrance.x + 0.73, 1.84, frontFace + 0.035, 0.32, 0.15, 0.07);
  cropPanel(m.label, entrance.x + 0.73, 1.84, frontFace + 0.076, 0.28, 0.12, [0.5, 0, 0.5, 1]);
  if (B) {
    box(m.signBase, cx + bodyW * 0.33, 3.77, frontFace + 0.035, 0.29, 0.14, 0.07);
    cropPanel(m.label, cx + bodyW * 0.33, 3.77, frontFace + 0.076, 0.25, 0.11, [0.5, 0, 0.5, 1]);
  }
  return { materials, textures: tex, bake: { strength: 0.15 } };
}
