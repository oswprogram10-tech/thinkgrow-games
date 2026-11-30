// Planter (화단·플랜터): a round terracotta pot (a turned profile: saucer, foot, flaring body, lip) with a painted band, a name
// plaque with two screws, soil with pebbles, bark chips and moss, a plant stake with a label, daisies and tulips on bent
// stems among a ring of leaves, a ladybug on the rim and a butterfly on a stick. One variant (catalog single model).
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, paintTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1]; // linear, like the textures decode
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// ---- own cheap parts (pushed into the kit's list): a turned shape, flat two-sided polygons
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
const push = (material, positions, normals, uvs, indices, decalLike = false) => { const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) }; if (decalLike) part.decal = true; allParts().push(part); return part; };
/** A surface of revolution about y. prof: [r, y, smooth?] bottom to top, outside facing out; smooth points share a normal. uv: [turns around, v from y]. */
function lathe(material, prof, cx, cy, cz, { seg = 24, turns = 1, vScale = 1 } = {}) {
  const P = [], N = [], U = [], I = [], nseg = prof.length - 1, norm = (i) => { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1; return [(y1 - y0) / l, -(r1 - r0) / l]; };
  const y0 = prof[0][1], span = prof[nseg][1] - y0 || 1;
  for (let i = 0; i < nseg; i++) {
    const n = norm(i), np = i > 0 ? norm(i - 1) : n, nn = i < nseg - 1 ? norm(i + 1) : n;
    const mix = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const nA = prof[i][2] ? mix(np, n) : n, nB = prof[i + 1][2] ? mix(n, nn) : n;
    for (const [pt, nr] of [[prof[i], nA], [prof[i + 1], nB]]) for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      P.push(cx + pt[0] * c, cy + pt[1], cz + pt[0] * sn); N.push(nr[0] * c, nr[1], nr[0] * sn); U.push((s / seg) * turns, ((pt[1] - y0) / span) * vScale);
    }
    const base = i * 2 * (seg + 1);
    for (let s = 0; s < seg; s++) { const k = base + s, q = [k, k + 1, k + seg + 2, k + seg + 1]; I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  }
  return push(material, P, N, U, I);
}
/** A flat two-sided polygon (outline in x, z; y = 0, upright normal +y on the top side), centred at (cx, cy, cz). */
function flat(material, outline, cx, cy, cz, decalLike = true) {
  const n = outline.length, P = [], N = [], U = [], I = [], area = outline.reduce((s, [x, z], i) => s + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * z, 0);
  for (const side of [1, -1]) {
    const base = P.length / 3;
    P.push(cx, cy, cz); N.push(0, side, 0); U.push(0.5, 0.5);
    for (const [x, z] of outline) { P.push(cx + x, cy, cz + z); N.push(0, side, 0); U.push(0.5, 0.5); }
    for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + ((i + 1) % n); I.push(...((side > 0) === (area < 0) ? [base, a, b] : [base, b, a])); }
  }
  return push(material, P, N, U, I, decalLike);
}
const leafOutline = (l, w) => [[-l / 2, 0], [-l / 6, w / 2], [l / 4, w * 0.44], [l / 2, 0], [l / 4, -w * 0.44], [-l / 6, -w / 2]];
const starOutline = (n, ro, ri) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2; const r = i % 2 ? ri : ro; return [Math.cos(a) * r, Math.sin(a) * r]; });
const bump = (prof) => prof.map((p, i) => (p.length > 2 ? p : [p[0], p[1], i > 0 && i < prof.length - 1 ? 1 : 0]));

export default async function make({ w: W, d: D, h: H }) {
  seed = 7;
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const CLAY = tex('Terracotta', await paintTexture(PALETTE.clay, { seed: 81, chips: 0.9, under: [232, 196, 168], size: 256 }));
  let b = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect width="256" height="64" fill="${hex(PALETTE.cream)}"/>`;
  b += `<path d="M0 24L16 44 32 24 48 44 64 24 80 44 96 24 112 44 128 24 144 44 160 24 176 44 192 24 208 44 224 24 240 44 256 24" fill="none" stroke="${hex(PALETTE.teal)}" stroke-width="7" stroke-linejoin="round"/>`;
  for (let i = 0; i < 8; i++) b += `<circle cx="${16 + i * 32}" cy="54" r="4" fill="${hex(PALETTE.blush, 0.95)}"/><circle cx="${16 + i * 32}" cy="8" r="3.5" fill="${hex(PALETTE.blush, 0.95)}"/>`;
  const BAND = tex('Band', await drawing(b + '</svg>', 256, 64));
  const PLAQUE = tex('Plaque', await labelTexture([{ text: '우리 반 꽃밭', size: 44, color: '#4f7f78' }, { text: '물 주기 당번 3모둠', size: 22, color: '#8b7d70' }], { width: 340, height: 130, border: '#7fb0a8', out: [256, 98] }));
  const LABEL = tex('Stake', await labelTexture([{ text: '튤립', size: 46, color: '#c0605a' }], { width: 160, height: 110, border: '#e7a3a3', out: [128, 88] }));
  const SOIL = col('Soil', PALETTE.clay, 0.5), PEB = col('Pebble', PALETTE.warmGrey, 0.95), PEB2 = col('Pebble2', PALETTE.sand, 0.9), BARK = col('Bark', PALETTE.clay, 0.66);
  const MOSS = col('Moss', PALETTE.sage, 0.78), STEM = col('Stem', PALETTE.sage, 0.78), LEAF = col('Leaf', PALETTE.sage, 0.92), LEAF2 = col('Leaf2', PALETTE.teal, 0.95), LEAF3 = col('Leaf3', PALETTE.sage, 1.0);
  const WOOD = col('Stake', PALETTE.sand, 0.95), RED = col('Red', [226, 130, 124]), DARK = col('Dark', [84, 78, 74]), CREAM = col('Cream', PALETTE.cream);
  const petals = [col('Butter', PALETTE.butter), col('Blush', PALETTE.blush, 0.97), col('White', PALETTE.white), col('Peach', PALETTE.peach), col('Lilac', PALETTE.lilac)];
  const CENTRE = col('Centre', PALETTE.brass, 0.95), TULIPS = [col('TulipPink', PALETTE.blush, 0.9), col('TulipLilac', PALETTE.lilac, 0.95), col('TulipPeach', PALETTE.peach, 0.97), col('TulipButter', PALETTE.butter, 0.97)];

  // ---- pot: saucer, then foot + flaring body + lip as one turned profile
  lathe(CLAY, bump([[0, 0], [0.34, 0, 0], [0.39, 0.01], [0.415, 0.03], [0.42, 0.05], [0.405, 0.062], [0.36, 0.058, 0], [0.31, 0.05, 0], [0, 0.05, 0]]), 0, 0, 0, { seg: 28, vScale: 1, turns: 3 });
  lathe(CLAY, [[0, 0.04, 0], [0.3, 0.04, 0], [0.305, 0.075, 1], [0.33, 0.09, 1], [0.345, 0.1, 0], [0.37, 0.18, 1], [0.4, 0.3, 1], [0.425, 0.44, 1], [0.44, 0.58, 1], [0.445, 0.612, 0], [0.46, 0.618, 0], [0.49, 0.632, 1], [0.5, 0.66, 1], [0.5, 0.72, 1], [0.49, 0.752, 1], [0.468, 0.763, 1], [0.43, 0.762, 0], [0, 0.762, 0]], 0, 0, 0, { seg: 30, turns: 4, vScale: 2 });
  lathe(BAND, [[0.386, 0.318, 0], [0.4, 0.328, 1], [0.404, 0.35, 1], [0.4, 0.372, 1], [0.386, 0.382, 0]], 0, 0, 0, { seg: 30, turns: 6, vScale: 1 });
  lathe(BAND, [[0.435, 0.545, 0], [0.446, 0.553, 1], [0.447, 0.565, 1], [0.442, 0.575, 0]], 0, 0, 0, { seg: 30, turns: 6, vScale: 0.2 });
  // name plaque on the front (+z), screws
  bx(CREAM, [-0.12, 0.12], [0.4, 0.51], [0.405, 0.446], 0.012, { seg: 2 });
  decal(PLAQUE, 0, 0.455, 0.4472, 0.21, 0.08, '+z');
  for (const sx of [-1, 1]) cylinder(CLAY, sx * 0.108, 0.485, 0.449, 0.005, 0.006, { axis: 'z', seg: 6, res: 1 });
  // ---- soil, mulch, pebbles, moss
  lathe(SOIL, [[0.436, 0.752, 0], [0.4, 0.773, 1], [0.34, 0.785, 1], [0.2, 0.795, 1], [0, 0.8]], 0, 0, 0, { seg: 28 });
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.283, r = 0.12 + rnd() * 0.3, s = 0.018 + rnd() * 0.02, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.8 - 0.4 * r * 0.1;
    const p = lathe(i % 3 ? PEB : PEB2, [[0, 0], [s, 0.2 * s, 1], [s * 1.05, 0.55 * s, 1], [s * 0.6, 0.95 * s, 1], [0, s]], x, y - 0.1 * r * 0.2, z, { seg: 6 });
    transform(p, { rotY: rnd() * 180, about: [x, y, z] });
  }
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.283, r = 0.08 + rnd() * 0.34; const p = flat(BARK, leafOutline(0.05 + rnd() * 0.02, 0.02), Math.cos(a) * r, 0.803 - r * 0.1, Math.sin(a) * r, true); transform(p, { rotY: rnd() * 360, about: [Math.cos(a) * r, 0.803, Math.sin(a) * r] }); }
  lathe(MOSS, [[0, 0.79], [0.06, 0.794, 1], [0.075, 0.808, 1], [0.05, 0.822, 1], [0, 0.828]], -0.28, 0, 0.22, { seg: 8 });
  lathe(MOSS, [[0, 0.79], [0.04, 0.794, 1], [0.05, 0.806, 1], [0.03, 0.816, 1], [0, 0.82]], -0.2, 0, 0.29, { seg: 8 });
  // ---- plant stake with a label
  bx(WOOD, [0.3 - 0.008, 0.3 + 0.008], [0.78, 0.99], [0.22 - 0.004, 0.22 + 0.004], 0.003);
  bx(CREAM, [0.2, 0.4], [0.9, 0.99], [0.2255, 0.2335], 0.01);
  decal(LABEL, 0.3, 0.945, 0.2345, 0.17, 0.073, '+z');
  // ---- flowers on bent stems (phyllotaxis spread), daisies and tulips
  const N = 30, R = 0.36, leafBase = [];
  for (let i = 0; i < N; i++) {
    const rr = R * Math.sqrt((i + 0.5) / N), a = i * 2.39996 + 0.3, x = Math.cos(a) * rr, z = Math.sin(a) * rr, k = rr / R;
    const tilt = 4 + 34 * k * (0.8 + rnd() * 0.4), ax = tilt * Math.sin(a), az = -tilt * Math.cos(a), L = 0.245 + 0.06 * (1 - k) + rnd() * 0.02, y0 = 0.79, about = [x, y0, z];
    const rot = (p) => transform(p, { rotX: ax, rotZ: az, about });
    const stem = cylinder(STEM, x, y0 + L / 2, z, 0.0095, L, { seg: 5, res: 2 }); rot(stem);
    { const q = stem.positions, n = q.length / 3, c = [0, 1, 2].map((k) => { let a = 0; for (let j = n - 6; j < n; j++) a += q[j * 3 + k]; return a / 6; }); stem.box = { min: c.map((v) => v - 0.012), max: c.map((v) => v + 0.012) }; } // (a small box at the tip: stems must not shade each other)
    const top = y0 + L;
    if (i % 4 === 1) { // tulip: a rounded bud on a little cup
      const tm = TULIPS[(i >> 2) % 4];
      rot(lathe(tm, [[0, 0], [0.026, 0.006, 1], [0.04, 0.03, 1], [0.036, 0.055, 1], [0.02, 0.078, 1], [0, 0.084]], x, top - 0.012, z, { seg: 8 }));
      rot(lathe(STEM, [[0, 0], [0.016, 0.004, 1], [0.012, 0.02, 1], [0, 0.026]], x, top - 0.022, z, { seg: 6 }));
    } else {
      const pm = petals[(i + (i >> 3)) % 5], head = flat(pm, starOutline(9, 0.066, 0.034), x, top + 0.004, z, true);
      rot(head);
      const ctr = cylinder(CENTRE, x, top + 0.008, z, 0.021, 0.014, { seg: 7, res: 1 }); rot(ctr); ctr.decal = true; // (too small to shade the petals around it)
    }
    leafBase.push({ x, z, a, L });
  }
  // leaves: a ring around the stems tilted up and out, an inner ring, and a few over the rim
  const leaf = (m, a, r, y, len, pitch, wid) => {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, p = flat(m, leafOutline(len, wid), x, y, z, true);
    transform(p, { rotZ: pitch, about: [x, y, z] }); transform(p, { rotY: (-a * 180) / Math.PI, about: [x, y, z] });
  };
  for (let i = 0; i < 24; i++) leaf([LEAF, LEAF2, LEAF3][i % 3], (i / 24) * 6.283 + rnd() * 0.2, 0.32 + rnd() * 0.07, 0.83 + rnd() * 0.05, 0.2 + rnd() * 0.05, 20 + rnd() * 22, 0.075);
  for (let i = 0; i < 16; i++) leaf([LEAF2, LEAF, LEAF3][i % 3], (i / 16) * 6.283 + 0.2 + rnd() * 0.3, 0.17 + rnd() * 0.07, 0.88 + rnd() * 0.07, 0.17, 38 + rnd() * 26, 0.06);
  for (const a of [0.7, 2.4, 4.0, 5.4]) leaf(LEAF, a, 0.46, 0.79, 0.15, -22, 0.06);
  for (const f of leafBase.filter((_, i) => i % 3 === 0)) leaf(LEAF2, f.a + 1.6, Math.hypot(f.x, f.z) + 0.04, 0.79 + f.L * 0.35, 0.12, 52, 0.04);
  // ---- ladybug on the rim, a butterfly on a stick
  const lx = -0.2, lz = 0.472, ly = 0.763;
  lathe(RED, [[0, 0], [0.022, 0.002, 1], [0.024, 0.008, 1], [0.014, 0.016, 1], [0, 0.019]], lx, ly, lz, { seg: 8 });
  lathe(DARK, [[0, 0], [0.011, 0.002, 1], [0.011, 0.008, 1], [0, 0.012]], lx, ly, lz + 0.026, { seg: 6 });
  bx(DARK, [lx - 0.0007, lx + 0.0007], [ly + 0.0155, ly + 0.0195], [lz - 0.02, lz + 0.02], 0.0003);
  for (const [dx, dz] of [[-0.011, -0.008], [0.011, 0.004], [-0.008, 0.012], [0.008, -0.012]]) cylinder(DARK, lx + dx, ly + 0.0155, lz + dz, 0.0032, 0.003, { seg: 5, res: 1 });
  const bflyX = 0.12, bflyZ = -0.12;
  bx(WOOD, [bflyX - 0.004, bflyX + 0.004], [0.78, 0.95], [bflyZ - 0.004, bflyZ + 0.004], 0.002);
  cylinder(DARK, bflyX, 0.96, bflyZ, 0.0045, 0.04, { axis: 'z', seg: 6, res: 1 });
  for (const s of [-1, 1]) {
    for (const [ol, cx, cz, rz] of [[leafOutline(0.05, 0.036), 0.026, -0.006, 32], [leafOutline(0.036, 0.026), 0.02, 0.014, 18]]) {
      const wg = flat(s > 0 ? petals[4] : petals[4], ol, bflyX + s * cx, 0.966, bflyZ + cz, true);
      transform(wg, { rotY: s > 0 ? 0 : 180, about: [bflyX + s * cx, 0.966, bflyZ + cz] }); transform(wg, { rotZ: s * rz * (s > 0 ? 1 : -1), about: [bflyX, 0.96, bflyZ] });
    }
  }
  return { materials, textures, bake: { strength: 0.35, far: 0.22 } };
}
