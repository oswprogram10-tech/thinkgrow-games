import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, tileTexture, labelTexture, drawing } from '../style.mjs';

// ---- helpers (this file only) -------------------------------------------------------------------------------------
const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
/** Materials and textures in the order the GLB wants them; R.id.<key> is the material index. */
function registry() {
  const materials = [], textures = [], id = {};
  return {
    id,
    color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; },
    out: () => ({ materials, textures }),
  };
}
/** Small seeded random. */
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A plain box with 24 vertices, for books, packs and other small things where a bevel would not show. */
function box(mat, cx, cy, cz, w, h, d, uv = 0.3) {
  const Pp = [], N = [], U = [], I = [], half = [w / 2, h / 2, d / 2], c = [cx, cy, cz];
  for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3, base = Pp.length / 3;
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [0, 0, 0]; p[axis] = sign * half[axis]; p[a] = sa * half[a]; p[b] = sb * half[b];
      Pp.push(c[0] + p[0], c[1] + p[1], c[2] + p[2]); const n = [0, 0, 0]; n[axis] = sign; N.push(...n); U.push((c[a] + p[a]) / uv, (c[b] + p[b]) / uv);
    }
    I.push(...(sign > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - half[0], cy - half[1], cz - half[2]], max: [cx + half[0], cy + half[1], cz + half[2]] } };
  allParts().push(part); return part;
}
/** A decal showing cell `i` of a texture laid out as cols x rows cells. */
function cell(mat, cx, cy, cz, w, h, facing, i, cols = 1, rows = 1) {
  const p = decal(mat, cx, cy, cz, w, h, facing), col = i % cols, row = Math.floor(i / cols), u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
/** A tube handle: two posts and a bar. dir 'y' (vertical) or 'x' (horizontal), on the face at z (pointing +z, or -z with s = -1). */
function handle(mat, x, y, z, len, dir = 'y', s = 1) {
  const r = 0.007, out = 0.02;
  cylinder(mat, x, y, z + s * out, r, len, { axis: dir, seg: 8, bevel: 0.003, res: 5 });
  for (const k of [-1, 1]) cylinder(mat, dir === 'y' ? x : x + k * (len / 2 - 0.012), dir === 'y' ? y + k * (len / 2 - 0.012) : y, z + s * out / 2, 0.0055, out, { axis: 'z', seg: 8, res: 5 });
}
/** A screw head (a small flat disc) on a face. */
const screw = (mat, x, y, z, s = 1, face = 'z') => cylinder(mat, x, y, z, 0.006, 0.004, { axis: face, seg: 8, res: 5 });
/** A cheap upright cylinder (no bottom face): mat, centre, radius, height. About 28 vertices at seg 8. */
function cyl(mat, cx, cy, cz, r, h, seg = 8, uv = 0.3) {
  const Pp = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    Pp.push(cx + r * c, cy - h / 2, cz + r * s, cx + r * c, cy + h / 2, cz + r * s); N.push(c, 0, s, c, 0, s); U.push(i / seg * 2 * Math.PI * r / uv, 0, i / seg * 2 * Math.PI * r / uv, h / uv); }
  for (let i = 0; i < seg; i++) { const k = i * 2; I.push(k, k + 3, k + 1, k, k + 2, k + 3); }
  const base = Pp.length / 3; Pp.push(cx, cy + h / 2, cz); N.push(0, 1, 0); U.push(0.5, 0.5);
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; Pp.push(cx + r * Math.cos(a), cy + h / 2, cz + r * Math.sin(a)); N.push(0, 1, 0); U.push(0.5 + Math.cos(a) * r / uv, 0.5 + Math.sin(a) * r / uv); }
  for (let i = 0; i < seg; i++) I.push(base, base + 2 + i, base + 1 + i);
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - r, cy - h / 2, cz - r], max: [cx + r, cy + h / 2, cz + r] } };
  allParts().push(part); return part;
}

// Tall multipurpose cabinet / storage rack (키 큰 다목적장): wood carcass and top, painted doors with hinges, tube handles,
// ventilation slots, a key lock with a tag, label holders and number plates, a recessed toe-kick, items on top.
// Variants: 0 sky doors over two drawers, 1 three locker-style doors in blush, lilac and mint, 2 open cubbies with baskets over sage doors.
const LOOKS = [
  { wood: 'birch', body: P.cream, doors: [P.sky], kind: 'drawers', top: 'files' },
  { wood: 'walnut', body: P.ivory, doors: [P.blush, P.lilac, P.mint], kind: 'lockers', top: 'hatboxes' },
  { wood: 'oak', body: P.sand, doors: [P.sage], kind: 'cubbies', top: 'baskets' },
];
const LABELS = ['서류', '도구', '재고', '수건', '학용품', '리본', '1', '2', '3', '3번', '반짇고리', '청소'];

export default async function make({ w: W, d: D, h: H, variant }) {
  const L = LOOKS[variant % LOOKS.length], R = registry(), rnd = rng(5 + variant * 9);
  await R.tex('wood', woodTexture(L.wood, { size: 256, seed: 5 + variant }));
  await R.tex('body', paintTexture(L.body, { seed: 21 + variant }));
  L.doors.forEach((c, i) => {});
  for (let i = 0; i < L.doors.length; i++) await R.tex('door' + i, paintTexture(L.doors[i], { seed: 71 + i * 5 + variant }));
  await R.tex('labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="144">` + LABELS.map((t, i) => { const x = (i % 4) * 128, y = Math.floor(i / 4) * 48, num = t.length <= 2 && /\d/.test(t);
    return num ? `<rect x="${x + 4}" y="${y + 3}" width="120" height="42" rx="8" fill="#d8bf84"/><rect x="${x + 8}" y="${y + 7}" width="112" height="34" rx="5" fill="#ecd9a6"/><text x="${x + 64}" y="${y + 35}" font-family="WenQuanYi Zen Hei" font-size="30" fill="#6a5a3a" text-anchor="middle">${t}</text>`
      : `<rect x="${x + 4}" y="${y + 3}" width="120" height="42" rx="6" fill="#fffaf0" stroke="#d9cdb4" stroke-width="3"/><text x="${x + 64}" y="${y + 33}" font-family="WenQuanYi Zen Hei" font-size="${t.length > 3 ? 20 : 26}" fill="#5d5144" text-anchor="middle">${t}</text>`; }).join('') + '</svg>', 512, 144));
  R.color('steel', P.steel); R.color('rubber', [82, 80, 78]); R.color('kick', P.charcoal, 0.9); R.color('slot', [150, 150, 146]); R.color('inner', P.sand, 0.92);
  R.color('kraft', P.sand, 1.02); R.color('kraft2', P.clay, 1.05); R.color('green', P.sage, 0.95); R.color('pot', P.peach); R.color('p1', P.mint); R.color('p2', P.butter); R.color('p3', P.blush); R.color('p4', P.sky); R.color('p5', P.lilac); R.color('p6', P.cream);
  const WD = R.id.wood, BD = R.id.body, ST = R.id.steel, IN = R.id.inner;
  const Hc = H - 0.15, iw = W - 0.04, zf = D / 2 - 0.022, kick = 0.085, CZ = (-D / 2 + zf - 0.018) / 2, CD = zf - 0.018 + D / 2;
  // carcass: sides, wood top with a rounded edge, kick, back
  for (const sx of [-1, 1]) roundedBox(BD, sx * (W / 2 - 0.0125 - 0.005), kick + (Hc - 0.03 - kick) / 2, CZ, 0.025, Hc - 0.03 - kick, CD, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
  roundedBox(WD, 0, Hc - 0.015, 0, W, 0.03, D - 0.01, 0.012, { uv: 0.5, res: 0.18, seg: 2 });
  roundedBox(R.id.kick, 0, kick / 2, -0.012, iw - 0.02, kick, D - 0.075, 0.008, { res: 0.3, seg: 1 });
  roundedBox(IN, 0, kick + (Hc - 0.03 - kick) / 2, -D / 2 + 0.012, iw, Hc - 0.03 - kick, 0.014, 0.003, { res: 0.3, seg: 1 });
  roundedBox(BD, 0, kick + 0.01, CZ, iw - 0.03, 0.02, CD - 0.01, 0.004, { res: 0.3, seg: 1 }); // floor of the carcass
  roundedBox(BD, 0, Hc - 0.045, CZ, iw - 0.03, 0.02, CD - 0.01, 0.004, { res: 0.3, seg: 1 }); // underside of the top
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(R.id.rubber, sx * (W / 2 - 0.05), 0.006, sz * (D / 2 - 0.07), 0.018, 0.012, 8);
  // a door: panel, raised field, hinges, handle, slots; x centre, width, y bottom, height, door colour index, hinge side
  let numI = 0;
  const door = (cx, dw, y0, dh, di, hingeSide, opts = {}) => {
    const m = R.id['door' + di], cy = y0 + dh / 2;
    roundedBox(m, cx, cy, zf - 0.009, dw, dh, 0.018, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(m, cx, cy, zf + 0.0005, dw - 0.09, dh - 0.09, 0.006, 0.0025, { uv: 0.4, res: 0.3, seg: 1 }); // raised field
    for (let k = 0; k < 3; k++) { if (dh < 0.5 && k == 2) continue; const hy = k === 0 ? y0 + 0.1 : k === 1 ? y0 + dh - 0.1 : y0 + dh / 2; if (k === 2) continue;
      box(ST, cx + hingeSide * (dw / 2 - 0.004), hy, zf - 0.003, 0.012, 0.055, 0.008); }
    handle(ST, cx - hingeSide * (dw / 2 - 0.035), opts.hy ?? y0 + dh * 0.42, zf + 0.003, opts.hl ?? Math.min(0.24, dh * 0.3), 'y');
    if (opts.slots) for (let k = 0; k < 5; k++) box(R.id.slot, cx - (dw - 0.2) / 2 + k * ((dw - 0.2) / 4), y0 + dh - 0.045, zf + 0.0035, 0.07, 0.007, 0.004);
    if (opts.lock) { const lx = cx - hingeSide * (dw / 2 - 0.035), ly = (opts.hy ?? y0 + dh * 0.42) - 0.16;
      cylinder(ST, lx, ly, zf + 0.004, 0.014, 0.01, { axis: 'z', seg: 12, res: 1 }); box(R.id.kick, lx, ly - 0.002, zf + 0.0092, 0.003, 0.012, 0.003); cell(R.id.labels, lx, ly - 0.05, zf + 0.0145, 0.04, 0.045, '+z', 10, 4, 3).uvs; }
    if (opts.label !== undefined) { const lx = cx, ly = y0 + dh - 0.17; roundedBox(ST, lx, ly, zf + 0.0075, 0.116, 0.049, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.labels, lx, ly, zf + 0.0095, 0.108, 0.041, '+z', opts.label, 4, 3); }
    if (opts.num !== undefined) cell(R.id.labels, cx + hingeSide * 0.0, y0 + dh - 0.065, zf + 0.0095, 0.07, 0.026, '+z', opts.num, 4, 3);
  };
  const dr = (cx, dw, y0, dh, di, label) => { // a drawer front with a bar pull and a label holder
    roundedBox(R.id['door' + di], cx, y0 + dh / 2, zf - 0.009, dw, dh, 0.018, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
    roundedBox(R.id['door' + di], cx, y0 + dh / 2, zf + 0.0005, dw - 0.08, dh - 0.07, 0.006, 0.0025, { uv: 0.4, res: 0.3, seg: 1 });
    handle(ST, cx, y0 + dh * 0.72, zf + 0.003, Math.min(0.2, dw * 0.4), 'x');
    roundedBox(ST, cx, y0 + dh * 0.3, zf + 0.0075, 0.116, 0.049, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.labels, cx, y0 + dh * 0.3, zf + 0.0095, 0.108, 0.041, '+z', label, 4, 3);
  };
  const ya = kick + 0.02 + 0.002, yb = Hc - 0.045 - 0.003;
  if (L.kind === 'drawers') {
    const half = iw / 2;
    dr(-half / 2 - 0.002, half - 0.006, ya, 0.3, 0, 2); dr(half / 2 + 0.002, half - 0.006, ya, 0.3, 0, 1);
    roundedBox(BD, 0, ya + 0.31, CZ, iw - 0.03, 0.018, CD - 0.01, 0.004, { res: 0.3, seg: 1 });
    const y0 = ya + 0.325, dh = yb - y0;
    door(-half / 2 - 0.002, half - 0.006, y0, dh, 0, 1, { slots: true, label: 0, num: 6 }); door(half / 2 + 0.002, half - 0.006, y0, dh, 0, -1, { slots: true, lock: true, label: 3, num: 7 });
  } else if (L.kind === 'lockers') {
    const cw = iw / 3;
    for (let i = 0; i < 3; i++) {
      const cx = -iw / 2 + cw * (i + 0.5); dr(cx, cw - 0.006, ya, 0.2, i, [2, 1, 0][i]);
      door(cx, cw - 0.006, ya + 0.212, yb - ya - 0.212, i, i === 1 ? -1 : 1, { slots: true, lock: i !== 1, label: [4, 5, 11][i], num: 6 + i, hl: 0.3 });
    }
    for (const sx of [-1, 1]) roundedBox(BD, sx * cw / 2 * 0, ya + 0.205, CZ, iw - 0.03, 0.012, CD - 0.01, 0.003, { res: 0.4, seg: 1 });
    for (const x of [-cw / 2, cw / 2]) roundedBox(BD, x * 2 / 2 * (x / Math.abs(x)) * (cw / 2 + cw / 2) / cw * 0 + (x / Math.abs(x)) * cw / 2, (kick + Hc - 0.03) / 2 + 0.01, CZ, 0.012, Hc - 0.03 - kick - 0.03, CD - 0.01, 0.002, { res: 0.4, seg: 1 });
  } else { // cubbies with baskets above, two doors below
    const split = 0.92, half = iw / 2;
    roundedBox(BD, 0, split, CZ, iw - 0.03, 0.022, CD - 0.01, 0.004, { res: 0.3, seg: 1 });
    const mid = (Hc + split) / 2 - 0.02; roundedBox(BD, 0, mid, CZ, iw - 0.03, 0.02, CD - 0.01, 0.004, { res: 0.3, seg: 1 });
    roundedBox(BD, 0, (split + Hc - 0.045) / 2 + 0.01, CZ, 0.02, Hc - 0.045 - split - 0.012, CD - 0.01, 0.004, { res: 0.4, seg: 1 });
    const bays = [[-iw / 2 + 0.01, -0.01], [0.01, iw / 2 - 0.01]];
    const rows = [[split + 0.011, mid - 0.01], [mid + 0.01, Hc - 0.045]];
    let li = 0; for (const [x0, x1] of bays) for (const [y0, y1] of rows) {
      const bh = y1 - y0 - 0.03, bw = (x1 - x0) * 0.86, bcx = (x0 + x1) / 2, c = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'][Math.floor(rnd() * 6)];
      const bfz = 0.02 + (D - 0.12) / 2; roundedBox(R.id[c], bcx, y0 + bh / 2, 0.02, bw, bh, D - 0.12, 0.012, { res: 0.4, seg: 1 }); // a basket / bin
      roundedBox(BD, bcx, y0 + bh - 0.01, bfz - 0.003, bw * 0.98, 0.022, 0.006, 0.003, { res: 0.4, seg: 1 });
      roundedBox(ST, bcx, y0 + bh * 0.5, bfz + 0.0015, 0.116, 0.049, 0.003, 0.0012, { res: 1, seg: 1 }); cell(R.id.labels, bcx, y0 + bh * 0.5, bfz + 0.0032, 0.108, 0.041, '+z', [4, 3, 5, 0][li++ % 4], 4, 3);
      if (rnd() < 0.7) for (let k = 0; k < 3; k++) cylinder(R.id['p' + (1 + Math.floor(rnd() * 6))], bcx - bw * 0.25 + k * bw * 0.25, y0 + bh + 0.035, 0.04, 0.032, 0.18, { axis: 'z', seg: 9, res: 1 }); // rolled towels or cloth
    }
    const y0 = kick + 0.022, dh = split - 0.012 - y0;
    door(-half / 2 - 0.002, half - 0.006, y0, dh, 0, 1, { slots: true, label: 10, num: 8, hl: 0.34 }); door(half / 2 + 0.002, half - 0.006, y0, dh, 0, -1, { slots: true, lock: true, label: 11, num: 6, hl: 0.34 });
  }
  // things on top of the cabinet
  const ty = Hc;
  if (L.top === 'files') {
    for (let i = 0; i < 2; i++) { const bx = -W / 2 + 0.2 + i * 0.2; box(R.id.kraft, bx, ty + 0.055, -0.03, 0.17, 0.11, 0.3); box(R.id.kraft2, bx, ty + 0.113, -0.03, 0.18, 0.006, 0.31); roundedBox(ST, bx, ty + 0.06, 0.1, 0.07, 0.03, 0.004, 0.0015, { res: 1, seg: 1 }); cell(R.id.labels, bx, ty + 0.06, 0.1025, 0.064, 0.024, '+z', i ? 0 : 2, 4, 3); }
    cylinder(R.id.pot, W / 2 - 0.15, ty + 0.045, 0, 0.05, 0.09, { axis: 'y', seg: 12, res: 1 }); for (let k = 0; k < 5; k++) { const lf = box(R.id.green, W / 2 - 0.15, ty + 0.12, 0, 0.012, 0.07, 0.03); transform(lf, { rotZ: -50 + k * 25, rotY: k * 40, about: [W / 2 - 0.15, ty + 0.09, 0] }); }
  } else if (L.top === 'hatboxes') {
    for (let i = 0; i < 3; i++) { cylinder(R.id['p' + (i + 1)], -W / 2 + 0.22 + i * 0.31, ty + 0.055, -0.02, 0.12, 0.11, { axis: 'y', seg: 14, res: 1 }); cylinder(R.id['p' + (i + 4)], -W / 2 + 0.22 + i * 0.31, ty + 0.114, -0.02, 0.125, 0.012, { axis: 'y', seg: 14, res: 1 }); box(R.id.kraft, -W / 2 + 0.22 + i * 0.31, ty + 0.125, 0.09, 0.012, 0.01, 0.04); }
  } else {
    for (let i = 0; i < 2; i++) { cylinder(R.id.kraft, -W / 2 + 0.2 + i * 0.27, ty + 0.05, 0, 0.11, 0.1, { axis: 'y', seg: 14, res: 1 }); cylinder(R.id.kraft2, -W / 2 + 0.2 + i * 0.27, ty + 0.098, 0, 0.115, 0.012, { axis: 'y', seg: 14, res: 1 }); }
    const fx = W / 2 - 0.2; box(R.id.kraft2, fx, ty + 0.06, -0.12, 0.2, 0.12, 0.012); const fp = box(R.id.p6, fx, ty + 0.06, -0.113, 0.17, 0.09, 0.004); box(R.id.p4, fx - 0.02, ty + 0.065, -0.1105, 0.05, 0.04, 0.002); box(R.id.p3, fx + 0.04, ty + 0.055, -0.1105, 0.04, 0.05, 0.002); box(R.id.green, fx + 0.04, ty + 0.095, -0.1105, 0.018, 0.018, 0.002);
  }
  // back: two battens, hanging cleats and screw heads (the side against the wall)
  for (const yy of [0.35, Hc - 0.3]) { box(WD, 0, yy, -D / 2 + 0.002, iw - 0.04, 0.05, 0.012); for (const sx of [-1, 1]) cylinder(R.id.steel, sx * (iw / 2 - 0.05), yy, -D / 2 - 0.0045, 0.007, 0.004, { axis: 'z', seg: 8, res: 1 }); }
  box(R.id.kick, 0, Hc - 0.13, -D / 2 + 0.002, 0.14, 0.04, 0.012);
  return R.out();
}
