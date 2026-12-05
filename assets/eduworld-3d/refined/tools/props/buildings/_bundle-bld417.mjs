import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

// Shared, deliberately low-poly architectural vocabulary for this landmark bundle.
// The original models are already iconic silhouettes, so the helper adds colour, real
// thresholds and street furniture without replacing those silhouettes with boxes.
const SOFT = { seg: 1, res: .24 };
let ATLAS;

const NAMES = [
  ['빌바오 구겐하임', '미술관 · 현대 문화'],
  ['루브르 피라미드', '유리 전시관'],
  ['헤이다르 센터', '문화예술의 집'],
  ['로터스 템플', '평화와 명상'],
];

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

export function fitToRow(row) {
  const solid = allParts().filter(p => !p.decal), P = solid.flatMap(p => p.positions);
  const b = bounds(P), center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  const scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k] + (k === 1 ? 0 : 0);
      if (p.normals?.length) {
        const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], l = Math.hypot(...n) || 1;
        p.normals[i] = n[0] / l; p.normals[i + 1] = n[1] / l; p.normals[i + 2] = n[2] / l;
      }
    }
    p.box = bounds(p.positions);
  }
}

export function materialsFor(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name: `bld417 ${name}`, color, ...extra }) - 1; };
  add('ground', 'original taupe ground plate', [.57, .51, .40, 1]);
  add('cream', 'warm ivory landmark shell', [.81, .86, .78, 1]);
  add('cream2', 'sunlit shell highlight', [.88, .91, .82, 1]);
  add('aqua', 'clear architectural aqua', [.29, .53, .56, 1]);
  add('glass', 'flat blue green glass', [.27, .56, .61, 1]);
  add('glassDark', 'deep gallery glass', [.14, .31, .35, 1]);
  add('frame', 'soft ivory window frames', [.88, .92, .86, 1]);
  add('darkFrame', 'charcoal metal frames', [.13, .18, .20, 1]);
  add('door', 'saturated entrance doors', kind === 3 ? [.24, .12, .075, 1] : [.075, .22, .24, 1]);
  add('doorInset', 'door inset panels', kind === 3 ? [.38, .20, .11, 1] : [.12, .34, .37, 1]);
  add('brass', 'warm brass handles', [.72, .48, .16, 1]);
  add('stone', 'pale entrance stone', [.80, .74, .59, 1]);
  add('gold', 'warm ochre rear gallery mass', [.84, .62, .36, 1]);
  add('wood', 'warm neighbourhood wood', rgb([177, 125, 72]));
  add('green', 'street planting green', [.18, .42, .19, 1]);
  add('leaf', 'fresh leaf tips', [.36, .61, .23, 1]);
  add('pot', 'terracotta planters', rgb([194, 104, 63], .85));
  add('bin', 'recycling bin', [.18, .39, .36, 1]);
  add('pipe', 'rainwater pipe', [.18, .34, .34, 1]);
  add('signBack', 'deep teal sign enamel', [.10, .27, .29, 1]);
  add('sign', 'Korean landmark sign lettering', [1, 1, 1, 1], { texture: 0 });
  add('light', 'warm entry light', [1, .70, .25, 1]);
  // Slightly different cream and aqua are useful for the two pale sculptural landmarks.
  if (kind === 1) M.cream = materials.push({ name: 'bld417 pyramid mullion ivory', color: [.82, .88, .82, 1] }) - 1;
  if (kind === 2) {
    materials[M.cream].color = [.99, .91, .74, 1];
    materials[M.cream2].color = [1, .95, .80, 1];
  }
  if (kind === 3) {
    materials[M.cream].color = [.99, .94, .74, 1];
    materials[M.cream2].color = [1, .98, .84, 1];
  }
  return { materials, M };
}

export async function sharedTexture() {
  if (ATLAS) return ATLAS;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" fill="none">';
  const inks = ['#285f67', '#2b596b', '#49645c', '#80533c'];
  NAMES.forEach(([title, sub], i) => {
    const y = i * 88;
    svg += `<rect x="6" y="${y + 6}" width="500" height="76" rx="12" fill="${inks[i]}" stroke="#f4dfab" stroke-width="5"/>`;
    svg += `<text x="256" y="${y + 43}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff9e7">${title}</text>`;
    svg += `<text x="256" y="${y + 68}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#f3dca8">${sub}</text>`;
  });
  ['12-1', '12-2', '12-3', '12-4'].forEach((n, i) => {
    const x = i * 128;
    svg += `<rect x="${x + 6}" y="${x ? 408 : 408}" width="116" height="82" rx="9" fill="#f6edcf" stroke="#765d43" stroke-width="4"/>`;
    svg += `<text x="${x + 64}" y="458" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" fill="#403b34">${n}</text>`;
  });
  svg += '</svg>';
  ATLAS = await drawing(svg, 512, 512);
  return ATLAS;
}

export function label(M, kind, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing);
  const v = kind * 88;
  p.uvs = [0, (v + 88) / 512, 1, (v + 88) / 512, 1, v / 512, 0, v / 512];
  return p;
}

export function numberPlate(M, kind, x, y, z, facing = '+z') {
  const p = decal(M.sign, x, y, z, .34, .23, facing);
  const u = kind * 128;
  p.uvs = [u / 512, 490 / 512, (u + 128) / 512, 490 / 512, (u + 128) / 512, 408 / 512, u / 512, 408 / 512];
  return p;
}

function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

/** A solid-looking polygon with a back face, useful for landmark shells and glass. */
export function face(material, points, both = true) {
  const P = points.flat(), a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const U = points.flatMap(p => [p[0], p[1] + p[2]]), I = [];
  for (let i = 1; i < points.length - 1; i++) I.push(0, i, i + 1);
  const ns = points.flatMap(() => n);
  if (both) { const base = P.length / 3; P.push(...P); ns.push(...points.flatMap(() => n.map(v => -v))); U.push(...U); for (let i = 1; i < points.length - 1; i++) I.push(base, base + i + 1, base + i); }
  return part(material, P, ns, U, I);
}

export function rod(material, a, b, width = .035, depth = width) {
  const len = Math.hypot(...b.map((v, i) => v - a[i])) || .001;
  const dir = b.map((v, i) => (v - a[i]) / len), mid = a.map((v, i) => (v + b[i]) / 2);
  const p = box(material, 0, 0, 0, width, len, depth);
  transform(p, { rotZ: -Math.asin(dir[0]) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(dir[2], dir[1]) * 180 / Math.PI, move: mid });
  return p;
}

export function local(x, y, z, angle, fn) {
  const start = allParts().length; fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

export function plate(M, row) { box(M.ground, 0, .08, 0, row.w, .16, row.d); }

export function entry(M, row, kind, options = {}) {
  const { canopy = true, doorWidth = 1.05, doorHeight = 1.82 } = options;
  const { x, z } = row.entrance;
  // Keep the threshold on the catalog marker. Its tiny depth prevents a marker that is
  // just beyond the original plate edge from changing the landmark's footprint.
  const cy = .16 + doorHeight / 2;
  if (z > row.d / 2) {
    // Some catalog entry markers lie just outside the nominal footprint. Keep the leaf
    // exactly on that marker while leaving the dimension-measured structure centered.
    decal(M.frame, x, cy, z - .004, doorWidth + .17, doorHeight + .14, '+z');
    decal(M.door, x, cy, z, doorWidth, doorHeight, '+z');
    decal(M.doorInset, x, cy, z + .002, .035, doorHeight * .78, '+z');
    decal(M.brass, x + doorWidth * .28, cy, z + .004, .035, .19, '+z');
  } else {
    box(M.door, x, cy, z - .012, doorWidth, doorHeight, .024);
    for (const s of [-1, 1]) box(M.frame, x + s * (doorWidth / 2 + .055), cy, z - .026, .085, doorHeight + .14, .07);
    box(M.frame, x, .16 + doorHeight + .04, z - .026, doorWidth + .20, .08, .07);
    box(M.doorInset, x, cy, z + .009, .035, doorHeight * .78, .018);
    box(M.brass, x + doorWidth * .28, cy, z + .023, .03, .19, .022);
  }
  box(M.stone, x, .205, Math.min(row.d / 2 - .12, z - .10), doorWidth + .34, .09, .25);
  box(M.stone, x, .255, Math.min(row.d / 2 - .08, z - .24), doorWidth + .20, .07, .18);
  if (canopy && z <= row.d / 2) {
    box(M.cream2, x, .16 + doorHeight + .33, z - .05, doorWidth + .55, .12, .40);
    for (const s of [-1, 1]) box(M.frame, x + s * (doorWidth / 2 + .22), .16 + doorHeight + .12, z - .05, .05, .40, .05);
  }
  const side = x < 0 ? 1 : -1;
  const sx = options.signX ?? Math.max(-row.w / 2 + .85, Math.min(row.w / 2 - .85, x + side * .95));
  const sz = options.signZ ?? Math.min(row.d / 2 - .08, z + .04), sy = options.signY ?? Math.min(row.h - .65, 2.55);
  const signW = options.signWidth ?? Math.min(1.90, row.w * .30);
  box(M.signBack, sx, sy, sz - .03, signW, .43, .055);
  label(M, kind, sx, sy, sz + .002, Math.min(signW - .12, 1.70), .28);
  numberPlate(M, kind, sx + side * .65, 1.42, sz + .032);
  const lampZ = Math.min(sz + .055, row.d / 2 - .055);
  box(M.darkFrame, sx - side * .56, 1.83, lampZ, .12, .18, .05);
  roundedBox(M.light, sx - side * .56, 1.78, lampZ + .04, .065, .11, .025, .01, SOFT);
}

export function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .16 + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.stone, x, .16 + .25 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  for (const [dx, dy, dz] of [[-.08, .39, 0], [.07, .43, .02], [0, .51, -.02]]) {
    const p = roundedBox(M.leaf, x + dx * scale, .16 + dy * scale, z + dz * scale, .16 * scale, .20 * scale, .13 * scale, .025 * scale, SOFT);
    transform(p, { rotZ: dx < 0 ? -14 : 14, about: [x + dx * scale, .16 + dy * scale, z + dz * scale] });
  }
}

export function bench(M, x, z, scale = 1) {
  for (const s of [-1, 1]) box(M.darkFrame, x + s * .31 * scale, .38, z, .045 * scale, .42, .22 * scale);
  for (let i = 0; i < 3; i++) box(M.wood, x, .53, z - .07 * scale + i * .07 * scale, .88 * scale, .05, .065 * scale);
  box(M.wood, x, .71, z - .075 * scale, .88 * scale, .055, .04 * scale);
}

export function bin(M, x, z) {
  roundedBox(M.bin, x, .43, z, .34, .54, .34, .03, SOFT);
  box(M.darkFrame, x, .72, z, .37, .045, .36);
  box(M.frame, x, .60, z + .177, .18, .05, .012);
}

export function pipe(M, x, z, height) {
  cylinder(M.pipe, x, .16 + height / 2, z, .028, height, { seg: 8, res: 8 });
  for (const y of [.38, height - .12]) box(M.darkFrame, x, .16 + y, z, .06, .025, .07);
}

export function aircon(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    roundedBox(M.frame, 0, 0, 0, .62, .42, .20, .025, SOFT);
    cylinder(M.darkFrame, -.13, 0, .112, .12, .018, { axis: 'z', seg: 10, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.darkFrame, .18, i * .045, .118, .14, .014, .012);
    for (const s of [-1, 1]) box(M.darkFrame, s * .22, -.25, .02, .05, .10, .18);
  });
}

export function shell(M, cx, cz, w, d, h, material, lean = 0) {
  const seg = 24, rings = [
    [.16, 1.00, 1.00], [.38, 1.00, 1.04], [.62, .95, .98], [.82, .78, .82], [.94, .54, .58], [1, .08, .08],
  ];
  const P = [], N = [], U = [], I = [];
  for (const [t, sx, sz] of rings) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, drift = lean * t;
    const rx = w / 2 * sx, rz = d / 2 * sz, y = .16 + (h - .16) * t;
    P.push(cx + drift + rx * Math.cos(a), y, cz + rz * Math.sin(a));
    const nn = [Math.cos(a) / Math.max(rx, .01), .35, Math.sin(a) / Math.max(rz, .01)], nl = Math.hypot(...nn); N.push(...nn.map(v => v / nl)); U.push(i / seg, t);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) { const k = r * (seg + 1) + i; I.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2); }
  return part(material, P, N, U, I);
}

export function addGuggenheim(M, row, kind = 0) {
  plate(M, row);
  // The original's cluster of four rounded, asymmetrical titanium/plaster volumes.
  shell(M, -2.9, -.05, 3.25, 5.8, 4.65, M.cream, -.25);
  shell(M, .25, -.55, 4.30, 6.35, 6.45, M.cream2, .28);
  shell(M, 3.85, -.25, 3.05, 5.2, 5.10, M.aqua, -.18);
  shell(M, -1.0, -3.25, 3.35, 3.5, 5.55, M.glassDark, .12);
  // A low sculptural connector keeps the rear mass legible from the back.
  roundedBox(M.gold, 1.95, 1.32, -3.90, 3.60, 2.30, 1.45, .22, { seg: 2, res: .45 });
  // Low glazed foyer connects the exact entrance marker to the signature shell cluster.
  const e = row.entrance, foyerBack = 2.30, foyerDepth = Math.max(.45, e.z - foyerBack - .08), foyerZ = (e.z + foyerBack) / 2;
  roundedBox(M.cream, -.15, 1.08, foyerZ, 3.85, 1.84, foyerDepth, .15, { seg: 2, res: .40 });
  box(M.glassDark, -.15, 1.06, foyerZ + foyerDepth / 2 + .01, 3.48, 1.48, .035);
  for (const x of [-1.70, -.85, 0, .85, 1.40]) rod(M.frame, [x, .30, foyerZ + foyerDepth / 2 + .04], [x, 1.83, foyerZ + foyerDepth / 2 + .04], .04, .035);
  // Blue glazed entry drum/portal at the exact original front marker.
  entry(M, row, kind, { doorWidth: .95, doorHeight: 1.82, signX: row.entrance.x, signY: 2.42, signZ: row.entrance.z - .04, signWidth: 2.05 });
  box(M.glass, row.entrance.x, 1.18, row.entrance.z - .045, .79, 1.58, .026);
  for (const s of [-1, 1]) box(M.frame, row.entrance.x + s * .43, 1.18, row.entrance.z - .08, .065, 1.78, .08);
  for (let i = 0; i < 3; i++) rod(M.frame, [row.entrance.x - .38 + i * .38, .30, row.entrance.z - .10], [row.entrance.x - .38 + i * .38, 2.08, row.entrance.z - .10], .035, .025);
  // A visible gallery light and a small bench make the entry read at street distance.
  cylinder(M.light, row.entrance.x, 2.27, row.entrance.z - .20, .10, .025, { axis: 'z', seg: 10, res: 8 });
  bench(M, -4.75, 4.85, .8); plant(M, 4.85, 4.72, .85); bin(M, -5.45, 5.18);
  pipe(M, 6.35, -2.75, 2.8); aircon(M, 6.10, 2.15, -1.55, 90);
}

function lerp(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }

export function addPyramid(M, row, kind = 1) {
  plate(M, row);
  const base = [[-6.02, .16, 6.46], [6.02, .16, 6.46], [6.02, .16, -6.46], [-6.02, .16, -6.46]], apex = [0, row.h, 0];
  for (let i = 0; i < 4; i++) {
    const a = base[i], b = base[(i + 1) % 4];
    face(M.glass, [a, b, apex], true);
    // Mullions follow the original clean triangular grid, lifted a few millimetres from glass.
    const edge = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], outward = i === 0 ? [0, 0, .045] : i === 1 ? [.045, 0, 0] : i === 2 ? [0, 0, -.045] : [-.045, 0, 0];
    rod(M.cream, a.map((v, k) => v + outward[k]), b.map((v, k) => v + outward[k]), .065, .04);
    rod(M.cream, a.map((v, k) => v + outward[k]), apex.map((v, k) => v + outward[k]), .065, .04);
    for (const t of [.24, .48, .72]) {
      const left = lerp(apex, a, t), right = lerp(apex, b, t);
      rod(M.frame, left.map((v, k) => v + outward[k]), right.map((v, k) => v + outward[k]), .038, .025);
    }
    for (const t of [.25, .50, .75]) {
      const p = lerp(a, b, t), q = lerp(p, apex, .55);
      rod(M.frame, p.map((v, k) => v + outward[k]), q.map((v, k) => v + outward[k]), .032, .022);
    }
  }
  // The small projecting entry box is intentionally not a new wing: it is the original door landmark.
  entry(M, row, kind, { canopy: false, doorWidth: 1.12, doorHeight: 1.84, signX: row.entrance.x, signY: 2.55, signZ: row.d / 2 - .03, signWidth: 1.62 });
  const vestibuleZ = row.entrance.z - .80;
  box(M.cream, row.entrance.x, 1.30, vestibuleZ, 1.72, 2.10, .22);
  box(M.glassDark, row.entrance.x, 1.18, vestibuleZ - .125, .92, 1.66, .028);
  for (const s of [-1, 1]) box(M.cream, row.entrance.x + s * .52, 1.18, vestibuleZ - .17, .075, 1.88, .08);
  box(M.cream, row.entrance.x, 2.14, vestibuleZ - .17, 1.18, .09, .30);
  bench(M, -4.75, 5.85, .76); plant(M, 4.85, 5.85, .82); bin(M, -5.35, 5.73);
}

function waveY(row, x, z) {
  const xn = (x + 1.8) / 5.4, zn = z / (row.d / 2);
  const xShape = Math.max(.30, 1 - xn * xn), zShape = .18 + .82 * (1 - .76 * zn * zn);
  return .16 + (row.h - .16) * Math.max(.02, Math.min(1, xShape * zShape));
}

function waveRoof(M, row) {
  const nx = 24, nz = 14, P = [], N = [], U = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = -row.w / 2 + row.w * i / nx, z = -row.d / 2 + row.d * j / nz, y = waveY(row, x, z);
    P.push(x, y, z); U.push(i / nx, j / nz);
    const dx = waveY(row, x + .03, z) - waveY(row, x - .03, z), dz = waveY(row, x, z + .03) - waveY(row, x, z - .03), n = [-dx, 2, -dz], nl = Math.hypot(...n); N.push(...n.map(v => v / nl));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + nx + 1, k + nx + 2, k, k + nx + 2, k + 1); }
  part(M.cream, P, N, U, I);
  // The original has a closed sculptural envelope. A thin matching inner skin
  // prevents the back-facing roof from reading as an empty black cut-away.
  const underP = [], underN = [], underI = [];
  for (let i = 0; i < P.length; i += 3) { underP.push(P[i], Math.max(.16, P[i + 1] - .12), P[i + 2]); underN.push(-N[i], -N[i + 1], -N[i + 2]); }
  for (let i = 0; i < I.length; i += 3) underI.push(I[i], I[i + 2], I[i + 1]);
  part(M.cream2, underP, underN, [...U], underI);
  // Build the enclosing curved curtain walls as individual quads. Triangulating a
  // concave silhouette in one fan can produce visible holes in a flowing roof.
  const wallStrip = (mat, top) => {
    for (let i = 0; i < top.length - 1; i++) {
      const a = top[i], b = top[i + 1], ba = [a[0], .16, a[2]], bb = [b[0], .16, b[2]];
      face(mat, [a, b, bb, ba], true);
    }
  };
  const front = [], back = [], left = [], right = [];
  for (let i = 0; i <= nx; i++) {
    const x = -row.w / 2 + row.w * i / nx;
    front.push([x, waveY(row, x, row.d / 2), row.d / 2]);
    back.push([x, waveY(row, x, -row.d / 2), -row.d / 2]);
  }
  for (let j = 0; j <= nz; j++) {
    const z = -row.d / 2 + row.d * j / nz;
    left.push([-row.w / 2, waveY(row, -row.w / 2, z), z]);
    right.push([row.w / 2, waveY(row, row.w / 2, z), z]);
  }
  wallStrip(M.aqua, front); wallStrip(M.cream2, back); wallStrip(M.aqua, left); wallStrip(M.aqua, right);
  // Narrow warm roof-edge trim makes the flowing boundary readable without adding a new roof.
  for (const x of [-row.w / 2, row.w / 2]) rod(M.frame, [x, waveY(row, x, -row.d / 2), -row.d / 2], [x, waveY(row, x, row.d / 2), row.d / 2], .045, .035);
}

export function addHeydar(M, row, kind = 2) {
  plate(M, row); waveRoof(M, row);
  // Front wall glazing follows the low curved leading edge; it remains opaque flat glass.
  for (const x of [-4.5, -3.0, -1.5, 0, 1.5, 3.0, 4.5]) {
    const z = row.d / 2 - .075, y = Math.min(1.75, waveY(row, x, z) - .12);
    if (y > .45) {
      box(M.glass, x, .16 + y / 2, z + .024, 1.02, y - .10, .035);
      box(M.frame, x, .16 + y - .07, z + .052, 1.06, .065, .045);
    }
  }
  entry(M, row, kind, { doorWidth: 1.18, doorHeight: 1.84, signX: row.entrance.x, signY: 2.42, signZ: row.d / 2 + .035, signWidth: 2.05 });
  box(M.glassDark, row.entrance.x, 1.18, row.entrance.z - .05, 1.02, 1.62, .028);
  for (const s of [-1, 1]) box(M.frame, row.entrance.x + s * .53, 1.18, row.entrance.z - .085, .065, 1.80, .075);
  bench(M, -5.05, 4.72, .82); plant(M, 5.10, 4.74, .86); bin(M, -5.60, 5.05);
  pipe(M, 6.75, -3.65, 2.45); aircon(M, 6.42, 1.80, -2.35, 90);
  // A pair of shallow skylight ribbons gives the roof believable cultural-building services.
  for (const x of [-1.45, .05, 1.55]) box(M.glass, x, waveY(row, x, -.3) + .012, -.3, .42, .025, 1.30);
}

function petalPart(M, row, angle, material, index) {
  const rings = 7, across = 2, P = [], N = [], U = [], I = [], ca = Math.cos(angle), sa = Math.sin(angle);
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, r = 5.78 * (1 - t), base = .22 + (row.h - .22) * Math.pow(t, .76);
    const spread = (.32 - .12 * t), localR = r;
    for (let k = 0; k <= across; k++) {
      const q = (k / across - .5) * spread, rr = localR * Math.cos(q), x = rr * ca - localR * Math.sin(q) * sa, z = rr * sa + localR * Math.sin(q) * ca;
      const ridge = .10 * Math.sin(Math.PI * t) * (1 - Math.abs(k - 1) * .42);
      P.push(x, Math.min(row.h, base + ridge), z); U.push(k / across, t); N.push(x, .65, z);
    }
  }
  for (const n of [0, 1, 2]) for (let j = 0; j < rings; j++) { const k = j * 3 + n; I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
    N[i] /= l; N[i + 1] /= l; N[i + 2] /= l;
  }
  const p = part(material, P, N, U, I);
  // A thin warm underside and edge, kept above the plate, makes each petal a solid architectural wing.
  const side = [];
  for (const k of [0, 2]) for (let j = 0; j <= rings; j++) side.push(P[(j * 3 + k) * 3], P[(j * 3 + k) * 3 + 1] - .055, P[(j * 3 + k) * 3 + 2]);
  for (let j = 0; j < rings; j++) {
    const k = j * 3, q = (j + 1) * 3;
    face(M.cream2, [[P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], [P[q * 3] + 0, P[q * 3 + 1] - .055, P[q * 3 + 2]], [P[k * 3], P[k * 3 + 1] - .055, P[k * 3 + 2]]], true);
  }
  return p;
}

export function addLotus(M, row, kind = 3) {
  plate(M, row);
  // Fourteen separate pointed petals retain the original radial temple rather than becoming a cone.
  for (let i = 0; i < 12; i++) petalPart(M, row, i * Math.PI * 2 / 12, i % 3 === 0 ? M.cream2 : M.cream, i);
  const vestibuleZ = row.entrance.z - .80;
  box(M.cream, row.entrance.x, 1.25, vestibuleZ, 1.82, 2.18, 1.25);
  box(M.cream2, row.entrance.x, 2.37, vestibuleZ, 2.02, .12, 1.36);
  entry(M, row, kind, { doorWidth: 1.08, doorHeight: 1.84, signX: row.entrance.x, signY: 2.48, signZ: row.entrance.z - .055, signWidth: 1.82 });
  box(M.door, row.entrance.x, 1.20, row.entrance.z - .07, .88, 1.65, .03);
  for (const s of [-1, 1]) box(M.cream2, row.entrance.x + s * .52, 1.20, row.entrance.z - .11, .075, 1.84, .09);
  box(M.cream2, row.entrance.x, 2.16, row.entrance.z - .11, 1.20, .09, .30);
  bench(M, -4.95, 5.35, .80); plant(M, 4.90, 5.35, .86); bin(M, -5.45, 5.58);
  pipe(M, 5.65, -4.8, 2.4);
}
