// Long meeting tables (긴 회의 테이블): 0 straight legs with aprons and a cable duct, 1 slab end panels with a back beam,
// 2 boat-shaped (racetrack) top on trestle legs with stretchers. Symmetric front/back; people sit on both long sides (+z and -z).
// Items on the top are under 6 cm tall (the model keeps its catalog height): notepads with pens, name tents, cups, a
// speakerphone, a flip-up cable box, paper stacks, coasters, a remote.
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { wood: 'oak', frame: P.sky, trim: P.mint, cup: P.blush },
  { wood: 'birch', frame: P.butter, trim: P.cream, cup: P.sky },
  { wood: 'pine', frame: P.lilac, trim: P.blush, cup: P.mint },
];
const c = (rgb) => [...rgb.map((v) => v / 255), 1];
const FONT = 'font-family="WenQuanYi Zen Hei"';
const padSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="160"><rect width="128" height="160" fill="#fbf7ea"/><rect width="128" height="26" fill="#b0d0e0"/>
<text x="64" y="19" ${FONT} font-size="17" fill="#fff" text-anchor="middle">회의록</text>${Array.from({ length: 7 }, (_, i) => `<line x1="12" y1="${48 + i * 16}" x2="116" y2="${48 + i * 16}" stroke="#c9d6dd" stroke-width="2"/>`).join('')}
<path d="M14 40 L60 40" stroke="#c0605a" stroke-width="3"/></svg>`;
const speakerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#d8d4ca"/><circle cx="64" cy="64" r="58" fill="#cfcabd"/><circle cx="64" cy="64" r="30" fill="#bdb8aa"/>
${Array.from({ length: 6 }, (_, i) => `<circle cx="${64 + 44 * Math.cos(i * Math.PI / 3)}" cy="${64 + 44 * Math.sin(i * Math.PI / 3)}" r="8" fill="${i === 0 ? '#8fd0a0' : '#f6f3ec'}"/>`).join('')}<circle cx="64" cy="64" r="9" fill="#e7a3a3"/></svg>`;
const boxSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#cfd2d4"/><rect x="10" y="10" width="236" height="108" rx="10" fill="#dcdedf" stroke="#aeb2b5" stroke-width="4"/>
${[0, 1, 2].map((i) => `<rect x="${28 + i * 56}" y="36" width="44" height="30" rx="6" fill="#f3f1ea" stroke="#9c9a93" stroke-width="3"/><circle cx="${43 + i * 56}" cy="51" r="3" fill="#6b6a64"/><circle cx="${57 + i * 56}" cy="51" r="3" fill="#6b6a64"/>`).join('')}
<rect x="196" y="36" width="36" height="30" rx="6" fill="#b0d0e0"/><text x="214" y="57" ${FONT} font-size="15" fill="#fff" text-anchor="middle">USB</text><text x="128" y="100" ${FONT} font-size="15" fill="#6b6a64" text-anchor="middle">전원 콘센트</text></svg>`;


// a racetrack (boat-shaped) slab with rounded edges, as one part so the baked shade has no seams: length L2 between the two
// half-circle centres, depth D (the circles' diameter), thickness h
function stadium(material, cy, L2, D, h, bev, uv) {
  const r = D / 2, M = 25, out = [];
  for (let i = 0; i < M; i++) { const a = -Math.PI / 2 + (Math.PI * i) / (M - 1); out.push({ x: L2 / 2 + r * Math.cos(a), z: r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) }); }
  for (let i = 0; i < M; i++) { const a = Math.PI / 2 + (Math.PI * i) / (M - 1); out.push({ x: -L2 / 2 + r * Math.cos(a), z: r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) }); }
  const P = [], N = [], U = [], I = [], rings = [];
  const ring = (fn) => { const idx = []; for (const q of out) { const [x, y, z, nx, ny, nz] = fn(q); idx.push(P.length / 3); P.push(x, cy + y, z); N.push(nx, ny, nz); U.push(x / uv, z / uv); } rings.push(idx); };
  const prof = [], steps = 3;
  for (let a = 0; a <= steps; a++) { const t = (Math.PI / 2) * (a / steps); prof.push({ i: bev - bev * Math.sin(t), y: -h / 2 + bev - bev * Math.cos(t), nr: Math.sin(t), ny: -Math.cos(t) }); }
  for (let a = 0; a <= steps; a++) { const t = (Math.PI / 2) * (a / steps); prof.push({ i: bev - bev * Math.cos(t), y: h / 2 - bev + bev * Math.sin(t), nr: Math.cos(t), ny: Math.sin(t) }); }
  const cap = (y, ny, order) => { for (const sc of order) ring((q) => { const ix = q.x - q.nx * bev, iz = q.z - q.nz * bev; return [ix * sc, y, iz * sc, 0, ny, 0]; }); };
  cap(-h / 2, -1, [0, 0.2, 0.4, 0.6, 0.8]);
  for (const pr of prof) ring((q) => [q.x - q.nx * pr.i, pr.y, q.z - q.nz * pr.i, q.nx * pr.nr, pr.ny, q.nz * pr.nr]);
  cap(h / 2, 1, [0.8, 0.6, 0.4, 0.2, 0]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < out.length; i++) {
    const a = rings[j][i], b = rings[j][(i + 1) % out.length], c2 = rings[j + 1][(i + 1) % out.length], d = rings[j + 1][i];
    for (const tri of [[a, b, c2], [a, c2, d]]) {
      const v = tri.map((k) => P.slice(k * 3, k * 3 + 3)), e1 = v[1].map((q, k) => q - v[0][k]), e2 = v[2].map((q, k) => q - v[0][k]);
      const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (Math.hypot(...nrm) < 1e-12) continue;
      const vn = [0, 1, 2].map((k) => tri.reduce((acc, id) => acc + N[id * 3 + k], 0));
      const dot = nrm[0] * vn[0] + nrm[1] * vn[1] + nrm[2] * vn[2];
      I.push(...(dot >= 0 ? tri : [tri[0], tri[2], tri[1]]));
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: [-L2 / 2 - r, cy - h / 2, -r], max: [L2 / 2 + r, cy + h / 2, r] } };
  allParts().push(part); return part;
}

export default async function make({ w: W, d: D, h: H, variant }) {
  const style = variant % 3, L = LOOKS[style], TOP = H - 0.03, UNDER = TOP - 0.03, T = [], M = [];
  const tx = (p) => (T.push(p), T.length - 1), mt = (o) => (M.push(o), M.length - 1);
  const WOOD = mt({ name: 'Top', texture: tx(woodTexture(L.wood, { seed: 9 + variant })) });
  const PAINT = mt({ name: 'Frame', texture: tx(paintTexture(L.frame, { seed: 33 + variant })) });
  const TRIM = mt({ name: 'Trim', texture: tx(paintTexture(L.trim, { seed: 43 + variant })) });
  const METAL = mt({ name: 'Metal', texture: tx(metalTexture()) });
  const RUB = mt({ name: 'Rubber', color: [0.32, 0.31, 0.3, 1] });
  const DARK = mt({ name: 'Dark', color: [0.2, 0.2, 0.22, 1] });
  const col = (rgb) => mt({ name: 'Item', color: c(rgb) });
  const o1 = { res: 1, seg: 1 }, oS = { uv: 0.3, res: 0.25, seg: 1 };

  // ---- top
  if (style === 2) stadium(WOOD, TOP - 0.015, W - D, D, 0.03, 0.012, 1.2);
  else roundedBox(WOOD, 0, TOP - 0.015, 0, W, 0.03, D, 0.014, { uv: 1.2, res: 0.12, seg: 3 });

  const foot = 0.025, leg = (x, z, t = 0.06, top = UNDER) => {
    roundedBox(PAINT, x, foot + (top - foot) / 2, z, t, top - foot, t, 0.01, { uv: 0.3, res: 0.2, seg: 1 });
    roundedBox(RUB, x, foot / 2, z, t + 0.008, foot, t + 0.008, 0.008, o1);
    roundedBox(METAL, x, foot + 0.045, z, t + 0.006, 0.01, t + 0.006, 0.003, o1); // levelling collar
    roundedBox(METAL, x, top - 0.004, z, t + 0.02, 0.008, t + 0.02, 0.003, o1); // bracket plate under the slab
  };
  // ---- frame
  if (style === 0) {
    const lx = W / 2 - 0.12, lz = D / 2 - 0.1;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * lx, sz * lz);
    for (const sz of [-1, 1]) roundedBox(PAINT, 0, UNDER - 0.045, sz * lz, 2 * lx - 0.06, 0.09, 0.025, 0.007, oS);
    for (const sx of [-1, 1]) roundedBox(PAINT, sx * lx, UNDER - 0.045, 0, 0.025, 0.09, 2 * lz - 0.06, 0.007, oS);
    roundedBox(PAINT, 0, 0.2, -lz, 2 * lx - 0.06, 0.03, 0.025, 0.007, oS); // low rail
    // cable duct trough under the middle
    roundedBox(DARK, 0, UNDER - 0.035, 0, W * 0.6, 0.05, 0.12, 0.012, { res: 0.3, seg: 1 });
    for (let i = -4; i <= 4; i++) roundedBox(METAL, i * (W * 0.6 / 10), UNDER - 0.063, 0, 0.012, 0.005, 0.125, 0.002, o1);
  }
  if (style === 1) {
    const px = W / 2 - 0.12;
    for (const s of [-1, 1]) {
      roundedBox(PAINT, s * px, 0.045 + (UNDER - 0.045) / 2, 0, 0.04, UNDER - 0.045, D - 0.2, 0.01, oS);
      roundedBox(RUB, s * px, 0.0225, 0, 0.034, 0.045, D - 0.26, 0.006, o1);
      roundedBox(TRIM, s * px + s * 0.0215, UNDER / 2, 0, 0.004, UNDER - 0.2, D - 0.3, 0.002, o1); // inlay on the outside
      for (const z of [-0.2, 0.2]) roundedBox(METAL, s * px - s * 0.021, UNDER - 0.05, z, 0.004, 0.025, 0.07, 0.002, o1);
    }
    roundedBox(PAINT, 0, UNDER - 0.12, -D / 2 + 0.2, 2 * px - 0.04, 0.2, 0.025, 0.007, oS); // back beam
    roundedBox(DARK, 0, UNDER - 0.04, 0.05, 2 * px - 0.1, 0.055, 0.11, 0.012, { res: 0.3, seg: 1 }); // cable duct
    for (let i = -6; i <= 6; i++) roundedBox(METAL, i * (px / 6.5), UNDER - 0.069, 0.05, 0.012, 0.005, 0.115, 0.002, o1);
  }
  if (style === 2) {
    const ex = W / 2 - 0.3, lz = D / 2 - 0.3;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * ex, sz * lz, 0.055);
    for (const sx of [-1, 1]) {
      roundedBox(PAINT, sx * ex, UNDER - 0.03, 0, 0.05, 0.06, 2 * lz, 0.008, oS);
      roundedBox(PAINT, sx * ex, 0.15, 0, 0.04, 0.04, 2 * lz, 0.008, oS);
      roundedBox(RUB, sx * ex, 0.011, 0, 0.05, 0.022, 2 * lz + 0.06, 0.008, o1); // floor skid
    }
    // the long stretcher between the leg pairs, steel
    cylinder(METAL, 0, 0.15, 0, 0.018, 2 * ex, { axis: 'x', seg: 12, res: 0.3, bevel: 0.002 });
    for (const s of [-1, 1]) cylinder(METAL, s * ex, 0.15, 0, 0.026, 0.012, { axis: 'x', seg: 12, res: 1 });
    roundedBox(DARK, 0, UNDER - 0.03, 0, 2 * ex - 0.08, 0.04, 0.1, 0.01, { res: 0.3, seg: 1 });
  }

  // ---- items
  const pad = (x, z, rot, faceFront) => {
    const m = roundedBox(col(P.cream), x, TOP + 0.007, z, 0.15, 0.014, 0.21, 0.003, o1); transform(m, { rotY: rot, about: [x, TOP, z] });
    const d = decal(PADT, x, TOP + 0.0145, z, 0.14, 0.2, 'up'); transform(d, { rotY: rot, about: [x, TOP, z] });
    const p = cylinder(col([200, 90, 88]), x + 0.11, TOP + 0.005, z + 0.01, 0.004, 0.13, { axis: 'z', seg: 6, res: 1 }); transform(p, { rotY: rot + 10, about: [x, TOP, z] });
  };
  const PADT = mt({ name: 'Pad', texture: tx(drawing(padSvg, 128, 160)) });
  const TENT = mt({ name: 'Tent', texture: tx(labelTexture([{ text: '회의', size: 46, color: '#4d6a86' }], { width: 220, height: 90, out: [128, 52], border: '#9fb4c4', radius: 10 })) });
  const SPK = mt({ name: 'Speaker', texture: tx(drawing(speakerSvg, 128, 128)) });
  const BOX = mt({ name: 'CableBox', texture: tx(drawing(boxSvg, 256, 128)) });
  const cup = (x, z, rgb) => { cylinder(col(rgb), x, TOP + 0.025, z, 0.03, 0.05, { seg: 14, bevel: 0.004, res: 1 }); cylinder(col([120, 90, 70]), x, TOP + 0.049, z, 0.025, 0.002, { seg: 14, res: 1 }); roundedBox(col(rgb), x + 0.036, TOP + 0.026, z, 0.014, 0.03, 0.007, 0.003, o1); };
  const nSeats = Math.max(3, Math.floor((W - (style === 1 ? 0.6 : 0.5)) / 0.55)), span = nSeats * 0.55, zS = D / 2 - 0.2;
  for (let i = 0; i < nSeats; i++) {
    const x = -span / 2 + 0.275 + i * 0.55;
    for (const sz of [1, -1]) {
      pad(x - 0.04, sz * zS, sz * (i % 2 ? 4 : -3), true);
      cup(x + 0.12, sz * (zS + 0.02), (i + (sz > 0 ? 0 : 1)) % 2 ? L.cup : P.cream);
      // name tent facing the person on the other side
      const tz = sz * (D / 2 - 0.06);
      roundedBox(col(P.cream), x - 0.04, TOP + 0.02, tz, 0.13, 0.04, 0.012, 0.004, o1);
      decal(TENT, x - 0.04, TOP + 0.02, tz + 0.0062, 0.115, 0.034, '+z'); decal(TENT, x - 0.04, TOP + 0.02, tz - 0.0062, 0.115, 0.034, '-z');
      roundedBox(col(P.butter), x - 0.04, TOP + 0.002, tz, 0.15, 0.004, 0.03, 0.0015, o1);
    }
  }
  // middle strip: flip-up cable box, speakerphone, a paper stack, a remote, a tissue pack, coasters
  const bw = Math.min(0.26, D * 0.3);
  roundedBox(col(P.steel), 0, TOP + 0.006, 0, bw, 0.012, 0.15, 0.004, o1);
  decal(BOX, 0, TOP + 0.0128, 0, bw - 0.02, 0.13, 'up');
  roundedBox(col(P.steel), bw / 2 + 0.01, TOP + 0.003, 0, 0.012, 0.006, 0.06, 0.002, o1);
  const sx = Math.min(W / 2 - 0.45, 0.75);
  cylinder(col(P.warmGrey), -sx, TOP + 0.014, 0.0, 0.085, 0.028, { seg: 24, bevel: 0.008, res: 1 }); decal(SPK, -sx, TOP + 0.0283, 0.0, 0.15, 0.15, 'up');
  cylinder(col(P.charcoal), -sx - 0.0, TOP + 0.0012, -0.0, 0.088, 0.0025, { seg: 24, res: 1 });
  const st = [[P.cream, 0.0], [P.cream, 3], [P.cream, -4]]; st.forEach(([rgb, r], i) => { const q = roundedBox(col(rgb), sx, TOP + 0.003 + i * 0.006, 0.02, 0.21, 0.006, 0.297 > D / 3 ? 0.26 : 0.297, 0.001, o1); transform(q, { rotY: r, about: [sx, TOP, 0.02] }); });
  roundedBox(col(P.mint), sx, TOP + 0.028, 0.02, 0.1, 0.012, 0.05, 0.003, o1); // sticky tab on the papers
  const rc = roundedBox(col(P.charcoal), sx - 0.3, TOP + 0.01, 0.05, 0.045, 0.02, 0.16, 0.008, o1); transform(rc, { rotY: 12, about: [sx - 0.3, TOP, 0.05] });
  for (let k = 0; k < 3; k++) { const b = roundedBox(col([240, 236, 224]), sx - 0.3, TOP + 0.021, 0.0 + k * 0.035, 0.016, 0.003, 0.016, 0.0015, o1); transform(b, { rotY: 12, about: [sx - 0.3, TOP, 0.05] }); }
  roundedBox(col(P.sky), 0.45 > W / 2 - 0.1 ? 0.3 : 0.45, TOP + 0.02, -0.03, 0.12, 0.04, 0.07, 0.014, o1); // tissue pack
  const textures = await Promise.all(T);
  return { materials: M, textures };
}
