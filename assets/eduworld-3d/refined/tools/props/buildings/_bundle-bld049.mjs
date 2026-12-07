import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, tileTexture } from '../../style.mjs';

// All four dioramas retain their original three-wall shells and rear roof strips.
// Coordinates are measured from the originals, including the small rooflights,
// loading deck, 108 mm equipment posts, and 35 mm window crossbars.
const LOOKS = {
  419: { cx: 0.07545, back: -2.445, front: 2.155, bw: 7.2, wall: 3.12,
    rooflight: true, wallColor: 'sand', accent: 'peach', title: 0, number: 8 },
  420: { cx: 0.2381, back: -2.6618, front: 1.4382, bw: 9.6, wall: 4.22,
    wallColor: 'sand', accent: 'butter', title: 1, number: 9 },
  421: { cx: 0.1142, back: -2.445, front: 2.155, bw: 7.2, wall: 3.12,
    rooflight: true, wallColor: 'sand', accent: 'sky', title: 2, number: 10 },
  422: { cx: 0.2381, back: -2.195, front: 1.905, bw: 9.6, wall: 3.12,
    wallColor: 'sand', accent: 'mint', title: 3, number: 11 },
};

const TITLES = ['반품 회수·검수센터', '대형화물 도로 중계기지',
  '자전거 입체주차 자동입출고동', '화물자전거 배송거점'];
const LABELS = ['접수 · 검수', '반품 보관', '자동 입출고', '배송 접수',
  '평일 09:00 – 18:00', '안전 제일', '반품 · 회수', '자전거 보관',
  '419-1', '420-1', '421-1', '422-1', '검수 완료', '충전 중', '화물 인계', '운영 중'];
const INK = '#315962', PAPER = '#f8f4e8';
let sharedTextures;

async function textures() {
  // Identical bytes and atlas layout across the bundle. Only the large sign
  // drawing is 512 px; floor and timber textures are 128 px.
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="${PAPER}"/>
      ${TITLES.map((name, i) => `<rect x="5" y="${i * 64 + 4}" width="502" height="56" rx="5" fill="${i === 0 ? '#f2c4aa' : i === 1 ? '#f0dea0' : i === 2 ? '#b0d0e0' : '#b2decd'}"/>
        <text x="256" y="${i * 64 + 41}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 2 ? 29 : 34}" font-weight="bold" fill="${INK}">${name}</text>`).join('')}
      ${LABELS.map((name, i) => { const x = i % 4 * 128, y = 256 + Math.floor(i / 4) * 64;
        return `<rect x="${x + 3}" y="${y + 3}" width="122" height="58" rx="5" fill="${i >= 8 && i <= 11 ? INK : PAPER}" stroke="#78b2b0" stroke-width="2"/>
          <text x="${x + 64}" y="${y + 38}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 4 ? 13 : 20}" font-weight="bold" fill="${i >= 8 && i <= 11 ? PAPER : INK}">${name}</text>`; }).join('')}
    </svg>`, 512, 512),
    woodTexture('birch', { size: 128, marks: false }),
    tileTexture(PALETTE.cream, { size: 128, count: 3, grout: PALETTE.cream }),
  ]);
  return sharedTextures;
}

function context(c) {
  const materials = [], M = {};
  function material(key, color, texture) {
    M[key] = materials.length;
    materials.push({ name: key, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) });
  }
  const rgb = key => [...PALETTE[key].map(v => v / 255), 1];
  material('wall', rgb(c.wallColor));
  material('inner', rgb('ivory'));
  material('trim', rgb('ivory'));
  material('accent', rgb(c.accent));
  material('roof', [0.14412847, 0.28744084, 0.34191442, 1]);
  material('teal', [0.21, 0.43, 0.43, 1]);
  material('glass', [0.34670407, 0.62396038, 0.55834037, 1]);
  material('dark', rgb('charcoal'));
  material('metal', rgb('steel'));
  material('gold', rgb('brass'));
  material('clay', rgb('clay'));
  material('green', rgb('sage'));
  material('mint', rgb('mint'));
  material('wood', null, 1);
  material('floor', null, 2);
  material('print', null, 0);
  const B = (m, ...args) => box(M[m], ...args);
  const C = (m, x, y, z, r, len, opts = {}) => cylinder(M[m], x, y, z, r, len,
    { seg: 8, res: 100, ...opts });
  const R = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(M[m], x, y, z, w, h, d, r,
    { seg: 1, res: 100 });

  function print(x, y, z, w, h, index, facing = '+z', title = false) {
    const p = decal(M.print, x, y, z, w, h, facing);
    const rect = title ? [0, index * 64, 512, 64]
      : [index % 4 * 128, 256 + Math.floor(index / 4) * 64, 128, 64];
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (rect[0] + (0.004 + p.uvs[i] * 0.992) * rect[2]) / 512;
      p.uvs[i + 1] = (rect[1] + (0.004 + p.uvs[i + 1] * 0.992) * rect[3]) / 512;
    }
    return p;
  }
  function rod(m, a, b, thick = 0.04) {
    const v = b.map((x, k) => x - a[k]), len = Math.hypot(...v);
    const p = B(m, 0, 0, 0, thick, len, thick);
    transform(p, { rotX: Math.acos(v[1] / len) * 180 / Math.PI,
      rotY: 0, about: [0, 0, 0] });
    // The first turn puts the rod in the y/z plane; rotate its z direction to x/z.
    transform(p, { rotY: Math.atan2(v[0], v[2]) * 180 / Math.PI,
      move: a.map((x, k) => (x + b[k]) / 2) });
    return p;
  }
  function ring(m, x, y, z, radius, tube, facing = '+z', segments = 16) {
    // Four-sided tube, so bicycle tyres and inspection rings remain inexpensive.
    const P = [], N = [], U = [], I = [];
    const place = (a, b, d) => facing === '-x' ? [x - d, y + b, z + a] : [x + a, y + b, z + d];
    for (let i = 0; i <= segments; i++) {
      const a = i * 2 * Math.PI / segments;
      for (let j = 0; j < 4; j++) {
        const t = j * Math.PI / 2, r = radius + Math.cos(t) * tube;
        P.push(...place(Math.cos(a) * r, Math.sin(a) * r, Math.sin(t) * tube));
        const n = [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)];
        N.push(...(facing === '-x' ? [-n[2], n[1], n[0]] : n)); U.push(i / segments, j / 4);
      }
    }
    for (let i = 0; i < segments; i++) for (let j = 0; j < 4; j++) {
      const a = i * 4 + j, b = (i + 1) * 4 + j, d = i * 4 + (j + 1) % 4, e = (i + 1) * 4 + (j + 1) % 4;
      I.push(a, b, e, a, e, d);
    }
    const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
    const p = { material: M[m], positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
    allParts().push(p); return p;
  }
  function plant(x, z, floor = 0.12) {
    C('clay', x, floor + 0.14, z, 0.15, 0.28);
    C('dark', x, floor + 0.278, z, 0.124, 0.012);
    for (const [dx, dz, h] of [[0, 0, 0.36], [-0.10, 0.04, 0.23], [0.08, -0.07, 0.28]]) {
      rod('green', [x, floor + 0.27, z], [x + dx, floor + 0.28 + h, z + dz], 0.025);
      C('green', x + dx, floor + 0.28 + h * 0.73, z + dz, 0.095, h * 0.54, { seg: 5 });
    }
  }
  function parcel(x, y, z, w = 0.42, h = 0.33, d = 0.36, label = 6) {
    B('gold', x, y + h / 2, z, w, h, d);
    B('trim', x, y + h + 0.002, z, 0.055, 0.008, d - 0.018);
    print(x, y + h * 0.56, z + d / 2 + 0.006, w * 0.64, h * 0.40, label);
  }
  function bench(x, z) {
    for (const dx of [-0.48, 0.48]) {
      B('teal', x + dx, 0.30, z, 0.07, 0.36, 0.42);
      B('teal', x + dx, 0.58, z - 0.19, 0.06, 0.62, 0.06);
    }
    for (const dz of [-0.13, 0.02, 0.17]) B('wood', x, 0.50, z + dz, 1.24, 0.055, 0.125, { uv: 1.1 });
    for (const y of [0.69, 0.84]) B('wood', x, y, z - 0.19, 1.24, 0.11, 0.045, { uv: 1.1 });
  }
  function bicycle(x, z, { cargo = false, floor = 0.12, color = 'accent' } = {}) {
    const r = 0.31, rear = x - 0.62, front = x + (cargo ? 0.91 : 0.62), y = floor + r;
    for (const wx of [rear, front]) {
      ring('dark', wx, y, z, r - 0.025, 0.025, '+z', 16);
      C('metal', wx, y, z, 0.048, 0.10, { axis: 'z' });
      for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) rod('metal',
        [wx - Math.cos(a) * 0.277, y - Math.sin(a) * 0.277, z],
        [wx + Math.cos(a) * 0.277, y + Math.sin(a) * 0.277, z], 0.014);
    }
    const crank = [x - 0.10, floor + 0.35, z], saddle = [x - 0.26, floor + 0.86, z];
    const fork = [x + (cargo ? 0.34 : 0.41), floor + 0.92, z];
    for (const [a, b] of [ [[rear, y, z], crank], [crank, saddle], [saddle, [rear, y, z]],
      [saddle, fork], [fork, crank], [fork, [front, y, z]] ]) rod(color, a, b, 0.037);
    B('dark', saddle[0], saddle[1] + 0.025, z, 0.30, 0.065, 0.19);
    rod('metal', fork, [fork[0] + 0.02, floor + 1.05, z], 0.035);
    B('dark', fork[0] + 0.02, floor + 1.05, z, 0.05, 0.04, 0.42);
    B('metal', x - 0.10, floor + 0.35, z, 0.08, 0.045, 0.34);
    rod('metal', [x - 0.18, floor + 0.37, z - 0.12], [x - 0.32, floor, z - 0.22], 0.026);
    if (cargo) {
      B('teal', x + 0.67, floor + 0.42, z, 0.89, 0.08, 0.70);
      R('mint', x + 0.67, floor + 0.76, z, 0.83, 0.60, 0.66);
      B('trim', x + 0.67, floor + 1.07, z, 0.87, 0.035, 0.70);
      print(x + 0.67, floor + 0.76, z + 0.337, 0.58, 0.22, 3);
    } else {
      B('teal', rear, floor + 0.73, z, 0.48, 0.045, 0.25);
      for (const dz of [-0.12, 0.12]) rod('metal', [rear - 0.10, y, z + dz], [rear, floor + 0.73, z + dz], 0.02);
    }
  }
  return { M, materials, B, C, R, print, rod, ring, plant, parcel, bench, bicycle };
}

function shell(row, c, k) {
  const { B, C, R, print, ring } = k;
  const left = c.cx - c.bw / 2, right = c.cx + c.bw / 2, top = c.wall;
  const wy = c.wall > 4 ? 2.62 : 2.015;
  B('floor', c.cx, 0.06, (c.back + c.front) / 2, c.bw, 0.12, c.front - c.back, { uv: 1.7 });
  // The window openings go right through the rear wall. Panes are a single clean
  // original-green material, with the frame crossbars 20 mm in front of them.
  const windows = [-0.23, 0, 0.23].map(f => c.cx + c.bw * f);
  B('wall', c.cx, (0.12 + wy - 0.365) / 2, c.back + 0.09, c.bw, wy - 0.365 - 0.12, 0.18);
  B('wall', c.cx, (top + wy + 0.365) / 2, c.back + 0.09, c.bw, top - wy - 0.365, 0.18);
  let prev = left;
  for (const x of windows) {
    B('wall', (prev + x - 0.415) / 2, wy, c.back + 0.09, x - 0.415 - prev, 0.73, 0.18);
    prev = x + 0.415;
    B('glass', x, wy, c.back - 0.115, 0.70, 0.60, 0.026);
    for (const dx of [-0.3825, 0.3825]) B('trim', x + dx, wy, c.back - 0.035, 0.065, 0.73, 0.23);
    for (const dy of [-0.3325, 0.3325]) B('trim', x, wy + dy, c.back - 0.035, 0.70, 0.065, 0.23);
    B('trim', x, wy, c.back - 0.145, 0.035, 0.60, 0.024);
    B('trim', x, wy - 0.0475, c.back - 0.145, 0.70, 0.035, 0.024);
    B('trim', x, wy - 0.37, c.back - 0.13, 0.92, 0.07, 0.19);
    // Shelf and folders are visible behind the pane from the open room.
    B('wood', x, wy - 0.30, c.back + 0.26, 0.76, 0.035, 0.32);
    for (const dx of [-0.22, -0.04, 0.16]) B(dx < 0 ? 'accent' : 'mint', x + dx, wy - 0.18, c.back + 0.28, 0.12, 0.20, 0.17);
  }
  B('wall', (prev + right) / 2, wy, c.back + 0.09, right - prev, 0.73, 0.18);
  for (const x of [left + 0.09, right - 0.09]) {
    B('wall', x, (top + 0.12) / 2, (c.back + c.front) / 2, 0.18, top - 0.12, c.front - c.back);
    B('trim', x, 0.28, c.front + 0.012, 0.18, 0.32, 0.025);
    B('accent', x, top - 0.025, (c.back + c.front) / 2, 0.18, 0.05, c.front - c.back);
  }
  for (const [x, facing] of [[left + 0.183, '+x'], [right - 0.183, '-x']]) {
    decal(k.M.inner, x, (top + 0.12) / 2, (c.back + c.front + 0.18) / 2,
      c.front - c.back - 0.18, top - 0.12, facing);
  }
  // Air conditioner fills the same small side projection as the original
  // equipment bounds, while the conveyor/rack now clears the side wall.
  const ext = left + row.w / 2, acx = left - ext / 2;
  R('trim', acx, 1.11, c.back + 0.77, ext, 0.50, 0.77, 0.012);
  C('dark', -row.w / 2 + 0.008, 1.11, c.back + 0.71, 0.17, 0.014, { axis: 'x', seg: 12 });
  ring('metal', -row.w / 2 + 0.018, 1.11, c.back + 0.71, 0.15, 0.016, '-x', 12);
  for (const dy of [-0.10, 0, 0.10]) B('metal', -row.w / 2 + 0.025, 1.11 + dy, c.back + 0.98, 0.015, 0.025, 0.17);
  for (const dz of [-0.26, 0.26]) B('teal', acx, 0.84, c.back + 0.77 + dz, ext, 0.04, 0.055);
  for (const x of [left + 0.10, right - 0.10]) {
    C('teal', x, top / 2 + 0.045, c.front + 0.045, 0.034, top - 0.15);
    for (const y of [0.45, top - 0.40]) B('metal', x, y, c.front + 0.018, 0.10, 0.03, 0.035);
    B('teal', x, 0.16, c.front + 0.09, 0.068, 0.06, 0.16);
  }
  return { left, right };
}

function roof(c, k) {
  const { B, print } = k;
  const rz = c.back + 1.104;
  let roofY;
  if (c.rooflight) {
    B('roof', c.cx, 3.195, rz, 7.38, 0.15, 2.208);
    B('glass', c.cx, 3.495, rz, 3.24, 0.45, 1.656);
    B('trim', c.cx, 3.78, rz, 3.60, 0.12, 1.8768);
    // Thin mullions stand proud of the green clerestory glazing.
    for (const x of [-1.60, -0.53, 0.53, 1.60]) B('trim', c.cx + x, 3.495, rz + 0.839, 0.035, 0.45, 0.028);
    for (const z of [-0.839, 0.839]) B('trim', c.cx, 3.285, rz + z, 3.24, 0.03, 0.028);
    roofY = () => 3.27;
  } else {
    // Original shallow curved roof, over only the rear 1.968 metres. The open
    // foreground is not covered by a replacement roof.
    const xs = [-4.8, -2.4, 0, 2.4, 4.8], ys = [c.wall - 0.02, c.wall + 0.53, c.wall + 0.63, c.wall + 0.53, c.wall - 0.02];
    const z0 = c.back, z1 = c.back + 1.968, P = [], N = [], U = [], I = [];
    const quad = (verts, normal) => { const start = P.length / 3; P.push(...verts.flat());
      for (let i = 0; i < 4; i++) { N.push(...normal); U.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }
      I.push(start, start + 1, start + 2, start, start + 2, start + 3); };
    for (let i = 0; i < 4; i++) {
      const a = c.cx + xs[i], b = c.cx + xs[i + 1], ya = ys[i], yb = ys[i + 1];
      const dy = yb - ya, len = Math.hypot(b - a, dy), nx = -dy / len, ny = (b - a) / len;
      quad([[a, ya, z0], [a, ya, z1], [b, yb, z1], [b, yb, z0]], [nx, ny, 0]);
      quad([[a, ya - 0.10, z1], [a, ya - 0.10, z0], [b, yb - 0.10, z0], [b, yb - 0.10, z1]], [-nx, -ny, 0]);
      quad([[a, ya - 0.10, z1], [b, yb - 0.10, z1], [b, yb, z1], [a, ya, z1]], [0, 0, 1]);
      quad([[b, yb - 0.10, z0], [a, ya - 0.10, z0], [a, ya, z0], [b, yb, z0]], [0, 0, -1]);
    }
    for (const i of [0, 4]) { const x = c.cx + xs[i], y = ys[i];
      const v = [[x, y - 0.10, z0], [x, y - 0.10, z1], [x, y, z1], [x, y, z0]];
      quad(i === 0 ? v : v.reverse(), [i === 0 ? -1 : 1, 0, 0]); }
    allParts().push({ material: k.M.roof, positions: P, normals: N, uvs: U, indices: I,
      box: { min: [c.cx - 4.8, c.wall - 0.12, z0], max: [c.cx + 4.8, c.wall + 0.63, z1] } });
    roofY = x => { const u = (x - c.cx + 4.8) / 2.4, i = Math.min(3, Math.max(0, Math.floor(u)));
      return ys[i] + (ys[i + 1] - ys[i]) * (u - i); };
  }
  const signz = c.back + (c.rooflight ? 2.208 : 1.968) + 0.033;
  const signy = c.rooflight ? 3.015 : c.wall + 0.07, signw = c.rooflight ? 4.85 : 5.05;
  B('teal', c.cx, signy, signz, signw, 0.46, 0.075);
  print(c.cx, signy, signz + 0.043, signw - 0.08, 0.40, c.title, '+z', true);
  for (const dx of [-signw * 0.38, signw * 0.38]) {
    const upper = roofY(c.cx + dx) - 0.06, lower = signy + 0.20;
    if (upper > lower) B('metal', c.cx + dx, (upper + lower) / 2, signz - 0.025, 0.05, upper - lower + 0.03, 0.055);
    else B('metal', c.cx + dx, 3.13, signz - 0.025, 0.045, 0.16, 0.055);
  }
  // Roof vent and wall-mounted ceiling luminaires stay below the original top.
  const vx = c.cx + (c.rooflight ? 2.80 : 3.35), vy = roofY(vx);
  B('metal', vx, vy + 0.09, c.back + 0.63, 0.30, 0.18, 0.32);
  B('trim', vx, vy + 0.20, c.back + 0.63, 0.38, 0.04, 0.39);
  for (const dy of [-0.035, 0.02, 0.075]) B('roof', vx, vy + 0.09 + dy, c.back + 0.794, 0.24, 0.014, 0.008);
  for (const dx of [-1.75, 1.75]) {
    const y = c.rooflight ? 3.10 : roofY(c.cx + dx) - 0.13;
    B('metal', c.cx + dx, y, c.back + 1.25, 0.78, 0.06, 0.16);
    B('trim', c.cx + dx, y - 0.039, c.back + 1.25, 0.69, 0.025, 0.12);
  }
}

function entrance(row, c, k) {
  const { B, R, print } = k, x = row.entrance.x;
  // The approach marker is 75 mm beyond the footprint for 419/421/422.
  // Place their threshold at the boundary, preserving the specified overall size.
  const z = Math.min(row.entrance.z, row.d / 2 - 0.09);
  const canopyFront = Math.min(row.d / 2, z + 0.16), jambDepth = z - c.front + 0.08;
  for (const dx of [-0.465, 0.465]) B('trim', x + dx, 0.87, (c.front + z) / 2, 0.08, 1.50, jambDepth);
  B('trim', x, 1.595, (c.front + z) / 2, 1.01, 0.09, jambDepth);
  B('teal', x, 0.87, z - 0.035, 0.85, 1.50, 0.06);
  B('glass', x, 1.10, z + 0.002, 0.65, 0.80, 0.014);
  for (const dx of [-0.35, 0, 0.35]) B('gold', x + dx, 0.88, z + 0.018, 0.025, 1.34, 0.022);
  B('gold', x + 0.265, 0.81, z + 0.045, 0.033, 0.24, 0.025);
  R('roof', x, 1.75, canopyFront - 0.25, 1.35, 0.10, 0.50, 0.012);
  for (let i = 0; i < 5; i++) B('accent', x - 0.52 + i * 0.26, 1.804, canopyFront - 0.25, 0.12, 0.008, 0.47);
  B('floor', x, 0.03, (c.front + canopyFront) / 2, 1.50, 0.06, canopyFront - c.front);
  B('trim', x, 0.09, z - 0.10, 1.06, 0.06, 0.24);
  B('gold', x - 0.49, 1.88, canopyFront - 0.36, 0.12, 0.15, 0.12);
  B('trim', x - 0.49, 1.887, canopyFront - 0.286, 0.08, 0.09, 0.022);
  B('teal', x + 0.46, 1.38, z + 0.021, 0.33, 0.18, 0.035);
  print(x + 0.46, 1.38, z + 0.044, 0.31, 0.15, c.number);
  print(x, 1.12, z + 0.025, 0.52, 0.16, 15);
}

function desk(k, x, z, width = 1.395, label = 0) {
  const { B, R, print } = k;
  R('trim', x, 1.18575, z, width, 0.1395, 1.054, 0.012);
  for (const dx of [-width * 0.40, width * 0.40]) {
    for (const dz of [-0.36, 0.36]) B('teal', x + dx, 0.618, z + dz, 0.1085, 0.996, 0.1085);
    B('teal', x + dx, 0.15, z, 0.1085, 0.06, 0.837);
  }
  B('teal', x, 1.62, z - 0.279, 1.1625, 0.6975, 0.124);
  B('glass', x, 1.581, z - 0.198, 0.93, 0.465, 0.03875);
  B('metal', x, 1.29, z - 0.279, 0.10, 0.13, 0.10);
  B('dark', x, 1.28, z + 0.17, 0.56, 0.035, 0.22);
  for (const dx of [-0.17, 0, 0.17]) B('metal', x + dx, 1.301, z + 0.17, 0.13, 0.009, 0.13);
  B('accent', x, 1.05, z + 0.38, width * 0.75, 0.20, 0.035);
  print(x, 1.05, z + 0.403, width * 0.71, 0.16, label);
  B('mint', x - 0.24, 1.61, z - 0.173, 0.14, 0.20, 0.012);
  for (const y of [1.50, 1.59, 1.68]) B('trim', x + 0.14, y, z - 0.173, 0.30, 0.024, 0.012);
}

function returns(c, k) {
  const { B, C, print, ring, parcel } = k;
  const x = c.cx - 2.29, z = 0.0275;
  desk(k, x, z, 2.17, 0);
  parcel(x + 0.69, 1.2555, z + 0.10, 0.43, 0.31, 0.37);
  B('dark', x - 0.79, 1.30, z + 0.10, 0.12, 0.09, 0.15);
  B('mint', x - 0.79, 1.42, z + 0.10, 0.08, 0.17, 0.08);
  const mx = c.cx + 2.45515, mz = 0.384;
  B('teal', mx, 0.37, mz, 2.17, 0.50, 1.705);
  B('trim', mx - 0.6975, 1.4725, mz, 0.465, 1.705, 1.24);
  B('accent', mx - 0.6975, 1.4725, mz + 0.629, 0.30, 1.51, 0.018);
  B('wall', mx + 0.465, 1.12375, mz, 1.085, 1.0075, 1.0075);
  ring('roof', mx + 0.465, 1.24, mz + 0.56, 0.296, 0.045, '+z', 20);
  C('dark', mx + 0.465, 1.24, mz + 0.515, 0.245, 0.018, { axis: 'z', seg: 16 });
  B('gold', mx - 0.6975, 2.16, mz + 0.649, 0.20, 0.09, 0.03);
  print(mx + 0.32, 0.38, mz + 0.86, 0.95, 0.22, 12);
  for (const dx of [-0.50, -0.25, 0, 0.25, 0.50]) B('metal', mx + dx, 0.19, mz + 0.861, 0.11, 0.035, 0.012);
  parcel(c.cx + 0.25, 0.12, -0.51, 0.50, 0.40, 0.47);
  parcel(c.cx + 0.25, 0.528, -0.51, 0.40, 0.30, 0.37, 12);
}

function conveyor(c, k) {
  const { B, C, print } = k, x = c.cx - 3.13, z = c.back + 2.20375, width = 2.70;
  for (const dx of [-1.14, 1.14]) for (const dz of [-0.40, 0.40]) B('teal', x + dx, 0.56375, z + dz, 0.1395, 0.8875, 0.1395);
  B('roof', x, 1.1005, z, width, 0.186, 0.961);
  for (let i = 0; i < 7; i++) C('trim', x - 1.16 + i * 0.3867, 1.23225, z, 0.0465, 0.93, { axis: 'z' });
  for (const dz of [-0.493, 0.493]) B('metal', x, 1.25, z + dz, width, 0.065, 0.045);
  print(x, 1.10, z + 0.487, 1.08, 0.14, 14);
}

function booth(c, k) {
  const { B, print } = k, x = c.cx + 3.2736, z = c.back + 2.52155;
  B('teal', x, 0.122, z, 2.325, 0.124, 1.86);
  B('mint', x - 1.1625, 1.054, z, 0.124, 1.86, 1.86);
  B('wall', x, 1.054, z - 0.93, 2.325, 1.86, 0.124);
  B('trim', x - 1.1625, 1.987, z, 0.13, 0.04, 1.86);
  desk(k, x, z, 1.395, c.title === 1 ? 14 : 3);
  // A grounded operator chair behind the desk; a slim back keeps the cut-away readable.
  B('accent', x + 0.43, 0.59, z - 0.68, 0.41, 0.075, 0.36);
  B('teal', x + 0.43, 0.34, z - 0.68, 0.08, 0.44, 0.08);
  B('teal', x + 0.43, 0.14, z - 0.68, 0.46, 0.045, 0.38);
  B('accent', x + 0.43, 0.85, z - 0.84, 0.41, 0.49, 0.06);
  print(x + 0.56, 1.67, z - 0.858, 0.58, 0.21, 4);
}

function loadingDeck(row, c, k) {
  const { B, print, parcel } = k, x = c.cx, z = row.d / 2 - 0.93;
  B('trim', x, 0.6355, z, 3.41, 0.341, 1.86);
  for (const dx of [-1.395, 1.395]) B('teal', x + dx, 0.2325, z, 0.2325, 0.465, 1.395);
  for (const dz of [-0.8525, 0.8525]) {
    B('roof', x, 1.705, z + dz, 2.79, 0.1085, 0.1085);
    for (const dx of [-1.34075, 1.34075]) B('roof', x + dx, 1.2555, z + dz, 0.1085, 0.899, 0.1085);
  }
  B('accent', x, 0.65, row.d / 2 + 0.001, 3.20, 0.13, 0.012);
  // Keep all physical geometry inside the depth boundary.
  const stripe = allParts().at(-1); transform(stripe, { move: [0, 0, -0.008] });
  print(x, 0.65, row.d / 2 - 0.0005, 1.20, 0.18, 14);
  parcel(x - 0.72, 0.806, z, 0.54, 0.44, 0.54);
  // Access stairs use the existing gap beside the deck, inside its front edge.
  for (let step = 0; step < 3; step++) {
    const width = 0.72 - step * 0.24, height = 0.20 + step * 0.20;
    const sx = x - 1.705 - width / 2;
    B('teal', sx, height / 2, z + 0.30, width, height, 0.66);
    B('wood', sx, height + 0.012, z + 0.30, width, 0.024, 0.66);
  }
  for (const [dx, y] of [[-2.355, 0.63], [-1.775, 1.03]]) B('roof', x + dx, y, z + 0.66, 0.05, 0.84, 0.05);
  k.rod('roof', [x - 2.355, 1.05, z + 0.66], [x - 1.775, 1.45, z + 0.66], 0.05);
}

function automatedStorage(c, k) {
  const { B, C, print, bicycle } = k, x = c.cx - 2.16, z = -0.515;
  B('teal', x, 0.25375, 0.0275, 2.48, 0.2675, 2.0155);
  for (const dx of [-1.085, 1.085]) B('roof', x + dx, 1.33875, z, 0.1085, 2.4375, 0.93);
  for (let level = 0; level < 3; level++) {
    const y = 0.287 + level * 0.93;
    B('trim', x, y + 0.12, z, 2.17, 0.1085, 0.93);
    for (let slot = -1; slot <= 1; slot++) {
      const bx = x + slot * 0.6076, bottom = y + 0.1895;
      B('gold', bx, bottom + 0.2635, z, 0.5425, 0.527, 0.651);
      B('accent', bx, bottom + 0.2635, z + 0.333, 0.45, 0.43, 0.016);
      B('metal', bx + 0.13, bottom + 0.25, z + 0.351, 0.035, 0.15, 0.025);
      print(bx - 0.04, bottom + 0.29, z + 0.347, 0.27, 0.12, 7);
    }
  }
  B('roof', x, 0.50375, 0.9575, 1.705, 0.2325, 0.62);
  print(x, 0.51, 1.2775, 1.20, 0.16, 2);
  // Preserve the original tall teal service feature on the left outside face.
  // Its shallow brackets meet the wall, and the panel keeps the original post
  // thickness rather than disappearing inside the replacement shell.
  const left = c.cx - c.bw / 2;
  B('roof', left - 0.163, 1.33875, z, 0.1085, 2.4375, 0.93);
  for (const y of [0.30, 2.35]) B('metal', left - 0.0545, y, z, 0.109, 0.045, 0.83);
  for (const y of [0.52, 1.35, 2.18]) B('trim', left - 0.225, y, z + 0.28, 0.018, 0.055, 0.13);
  print(left - 0.2225, 1.84, z, 0.52, 0.18, 2, '-x');
  // A bicycle on the automatic transfer rail makes the catalog role legible,
  // while the original three levels of nine storage cassettes remain in place.
  B('metal', c.cx + 1.47, 0.17, 0.56, 2.15, 0.10, 0.52);
  for (const dz of [-0.17, 0.17]) B('roof', c.cx + 1.47, 0.24, 0.56 + dz, 2.10, 0.06, 0.045);
  bicycle(c.cx + 1.47, 0.56, { floor: 0.27, color: 'teal' });
  B('teal', c.cx + 2.68, 0.69, 1.35, 0.36, 1.14, 0.30);
  B('glass', c.cx + 2.68, 0.97, 1.511, 0.27, 0.32, 0.018);
  print(c.cx + 2.68, 0.69, 1.512, 0.30, 0.15, 2);
  C('mint', c.cx + 2.68, 0.45, 1.529, 0.045, 0.022, { axis: 'z' });
}

function neighborhood(c, k) {
  const { B, print, plant, bench } = k;
  const x = c.cx + 0.03, z = c.front - 0.35;
  if (c.title === 1) bench(c.cx + 0.20, c.back + 0.60);
  else bench(c.title === 3 ? c.cx - 1.95 : x - 0.40, z);
  plant(c.cx + (c.title === 1 ? 1.90 : 0.84), c.front - 0.30);
  plant(c.cx - c.bw / 2 + 0.42, c.front - 0.25);
  for (let i = 0; i < 2; i++) {
    const bx = c.cx + c.bw / 2 - 0.45 - i * 0.40;
    B(i ? 'accent' : 'mint', bx, 0.41, c.front - 0.18, 0.32, 0.58, 0.31);
    B('teal', bx, 0.71, c.front - 0.18, 0.35, 0.05, 0.34);
    B('dark', bx, 0.70, c.front - 0.003, 0.17, 0.05, 0.012);
    print(bx, 0.44, c.front - 0.018, 0.23, 0.10, i ? 6 : 7);
  }
  // A wall timetable is fixed to the exposed inner right wall.
  const wallx = c.cx + c.bw / 2 - 0.182;
  B('teal', wallx - 0.024, 2.17, c.front - 0.70, 0.045, 0.52, 0.76);
  print(wallx - 0.051, 2.17, c.front - 0.70, 0.69, 0.42, 4, '-x');
}

export default async function make(row) {
  const id = Number(row.short.match(/mf-(\d+)/)[1]), c = LOOKS[id];
  if (!c) throw new Error(`Unsupported bld049 model: ${row.short}`);
  const k = context(c), tex = await textures();
  shell(row, c, k);
  roof(c, k);
  entrance(row, c, k);
  if (id === 419) returns(c, k);
  if (id === 420 || id === 422) { conveyor(c, k); booth(c, k); }
  if (id === 420) loadingDeck(row, c, k);
  if (id === 421) automatedStorage(c, k);
  if (id === 422) {
    k.bicycle(c.cx - 0.28, 0.89, { cargo: true, color: 'teal' });
    k.bicycle(c.cx + 0.40, -0.56, { color: 'gold' });
    k.parcel(c.cx - 1.00, 0.12, -0.55, 0.56, 0.42, 0.50, 3);
    k.B('teal', c.cx - 0.30, 0.63, c.back + 0.27, 0.39, 1.02, 0.24);
    k.print(c.cx - 0.30, 0.82, c.back + 0.397, 0.33, 0.18, 13);
    k.rod('dark', [c.cx - 0.10, 0.77, c.back + 0.28], [c.cx + 0.18, 0.20, c.back + 0.55], 0.035);
  }
  neighborhood(c, k);
  return { materials: k.materials, textures: tex, bake: { strength: 0.15 } };
}
