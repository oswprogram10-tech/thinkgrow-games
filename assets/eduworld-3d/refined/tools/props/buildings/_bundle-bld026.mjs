// Four Korean industrial cutaways. Original walls, roofs, equipment, posts and braces stay in place.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, brickTexture, woodTexture, drawing } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld026-source.mjs';

const M = { wall: 0, inner: 1, ivory: 2, roof: 3, accent: 4, glass: 5, floor: 6, wood: 7,
  steel: 8, brass: 9, dark: 10, leaf: 11, pot: 12, sign: 13, ui: 14, brick: 15, mint: 16, butter: 17, clay: 18 };
const mix = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
const linear = rgb => [...rgb.map(x => { const c = x / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];
const LOOKS = {
  19: { wall: P.cream, accent: P.teal, tank: mix(P.cream, P.butter, 0.38), roof: mix(P.teal, P.navy, 0.45), main: '산업용 합금 제조동', sub: '합금 · 소재 연구', silo: [-2.4375, 0.0725], work: [2.197, 0.522], roofY: 3.37 },
  20: { wall: mix(P.cream, P.butter, 0.14), accent: mix(P.sky, P.teal, 0.40), tank: mix(P.cream, P.mint, 0.24), roof: mix(P.teal, P.navy, 0.45), main: '희토류 분리 정제동', sub: '분리 · 정제 · 품질 관리', silo: [-2.00415, 0.065], work: [1.98865, 0.499], roofY: 2.98 },
  21: { wall: mix(P.cream, P.peach, 0.16), accent: P.teal, tank: mix(P.cream, P.butter, 0.34), roof: mix(P.teal, P.navy, 0.45), main: '시멘트 소성 공장', sub: '원료 · 소성 · 품질 관리', silo: [-2.015, 0.0425], roofY: 2.38 },
  22: { wall: mix(P.cream, P.butter, 0.20), accent: P.teal, tank: P.cream, roof: mix(P.teal, P.navy, 0.45), main: '레미콘 배치 플랜트', sub: '계량 · 혼합 · 출하', roofY: 1.98 },
};
const R = { safe: [0, 0, 0.5, 0.25], recycle: [0.5, 0, 1, 0.25], screen: [0, 0.25, 0.5, 0.5], hot: [0.5, 0.25, 1, 0.5],
  dial: [0, 0.75, 0.25, 1], one: [0.25, 0.75, 0.5, 1], two: [0.5, 0.75, 0.75, 1], open: [0.75, 0.75, 1, 1] };

function label(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u0, v0, u1, v1] = region;
  p.uvs = p.uvs.map((v, i) => i % 2 ? v0 + v * (v1 - v0) : u0 + v * (u1 - u0));
  return p;
}
function soft(mat, x, y, z, w, h, d, radius = 0.025) {
  return roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 10 });
}
function tube(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
}
function bar(mat, a, b, thickness = 0.035) {
  const mid = a.map((v, k) => (v + b[k]) / 2), delta = b.map((v, k) => v - a[k]);
  const p = box(mat, 0, 0, 0, thickness, Math.hypot(...delta), thickness);
  const rx = Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI;
  const rz = -Math.atan2(delta[0], delta[1]) * 180 / Math.PI;
  transform(p, { rotX: rx, rotZ: rz, move: mid });
  return p;
}
function sign(n, x, y, z, w, h, facing = '+z') {
  const side = facing.startsWith('-') ? -1 : 1, across = facing.endsWith('x');
  soft(M.roof, x, y, z, across ? 0.065 : w + 0.10, h + 0.08, across ? w + 0.10 : 0.065);
  label(M.sign, x + (across ? side * 0.035 : 0), y, z + (across ? 0 : side * 0.035), w, h,
    [0, (n - 19) / 4, 1, (n - 18) / 4], facing);
}
function plant(x, y, z, scale = 1) {
  soft(M.pot, x, y + 0.14 * scale, z, 0.32 * scale, 0.28 * scale, 0.32 * scale);
  box(M.dark, x, y + 0.283 * scale, z, 0.25 * scale, 0.012, 0.25 * scale);
  for (const [dx, dz, h] of [[-0.07, 0, 0.38], [0.07, 0.04, 0.46], [0, -0.07, 0.40]]) {
    tube(M.leaf, x + dx * scale, y + (0.28 + h / 2) * scale, z + dz * scale, 0.07 * scale, h * scale, 'y', 5);
  }
}
function bench(x, z, y = 0.12, w = 1.05) {
  for (const dx of [-w * 0.34, w * 0.34]) box(M.roof, x + dx, y + 0.20, z, 0.065, 0.40, 0.32);
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, y + 0.42, z + dz, w, 0.055, 0.105, { uv: 0.8 });
  for (const dx of [-w * 0.34, w * 0.34]) box(M.roof, x + dx, y + 0.64, z - 0.17, 0.055, 0.45, 0.055);
  for (const dy of [0.64, 0.79]) box(M.wood, x, y + dy, z - 0.17, w, 0.11, 0.045, { uv: 0.8 });
}
function bin(x, z, y = 0.12) {
  soft(M.accent, x, y + 0.28, z, 0.36, 0.56, 0.34);
  box(M.roof, x, y + 0.57, z, 0.39, 0.055, 0.36);
  box(M.dark, x, y + 0.44, z + 0.173, 0.20, 0.06, 0.01);
  label(M.ui, x, y + 0.25, z + 0.176, 0.25, 0.14, R.recycle);
}
function gauge(x, y, z, size = 0.18) {
  tube(M.roof, x, y, z, size / 2 + 0.018, 0.035, 'z', 12);
  label(M.ui, x, y, z + 0.021, size, size, R.dial);
}
function ladder(x, z, low, high) {
  for (const dx of [-0.16, 0.16]) box(M.steel, x + dx, (low + high) / 2, z, 0.034, high - low, 0.04);
  for (let y = low + 0.1; y < high; y += 0.25) box(M.steel, x, y, z + 0.006, 0.32, 0.03, 0.04);
}

async function textures() {
  const rows = Object.entries(LOOKS).map(([n, look], i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" rx="5" fill="#fff4d5"/><rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#78b2b0" stroke-width="3"/><text x="256" y="32" text-anchor="middle" font-size="29" font-family="sans-serif" font-weight="bold" fill="#415f69">${look.main}</text><text x="256" y="51" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#5c708c">${look.sub}</text></g>`).join('');
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${rows}</svg>`, 512, 256);
  const ui = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="sans-serif" text-anchor="middle">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <rect x="2" y="2" width="124" height="60" rx="6" fill="#78b2b0"/><text x="64" y="30" font-size="22" font-weight="bold" fill="#f8f4e8">안전제일</text><text x="64" y="49" font-size="13" fill="#f8f4e8">보호구 착용</text>
    <text x="192" y="30" font-size="26" fill="#5c708c">♻</text><text x="192" y="52" font-size="16" fill="#5c708c">자원순환</text>
    <rect x="3" y="67" width="122" height="58" rx="4" fill="#344951"/><path d="M12 115 L12 78 M12 115 H115 M16 105 L34 95 L51 101 L70 82 L89 89 L110 76" fill="none" stroke="#b2decd" stroke-width="3"/><rect x="18" y="76" width="25" height="5" fill="#f0dea0"/>
    <path d="M192 68 L222 112 H162Z" fill="#f0dea0" stroke="#5c708c" stroke-width="3"/><text x="192" y="104" font-size="26" fill="#5c708c">!</text><text x="192" y="124" font-size="11" fill="#5c708c">고온 주의</text>
    ${[19, 20, 21, 22].map((n, i) => `<rect x="${i * 64 + 3}" y="132" width="58" height="54" rx="5" fill="#5c708c"/><text x="${i * 64 + 32}" y="166" font-size="25" fill="#f8f4e8">${n}</text><text x="${i * 64 + 32}" y="180" font-size="9" fill="#b2decd">산업로</text>`).join('')}
    <circle cx="32" cy="224" r="28" fill="#f8f4e8" stroke="#5c708c" stroke-width="3"/><path d="M12 229 A22 22 0 0 1 51 210" fill="none" stroke="#78b2b0" stroke-width="5"/><path d="M32 224 L44 208" stroke="#ce9678" stroke-width="3"/><circle cx="32" cy="224" r="3" fill="#5c708c"/>
    <text x="96" y="232" font-size="36" fill="#5c708c">01</text><text x="160" y="232" font-size="36" fill="#5c708c">02</text><rect x="194" y="199" width="60" height="50" rx="4" fill="#b2decd"/><text x="224" y="221" font-size="15" fill="#5c708c">가동중</text><text x="224" y="238" font-size="10" fill="#5c708c">출입구 →</text>
    </svg>`, 256, 256);
  return [signs, await concreteTexture(P.sand, { size: 128, seed: 126 }),
    await brickTexture(P.clay, { size: 128, rows: 6, mortar: P.cream }),
    await woodTexture('oak', { size: 128, marks: false }), ui];
}

function addOriginal(row, look) {
  const originals = sourceParts(row.short), shell = [];
  for (const p of originals) {
    const [r, g] = p.color;
    if (p.sourceMaterial === 2 || (r > 0.34 && r < 0.35)) p.material = M.glass;
    else if (r > 0.85 && r < 0.88) p.material = M.wall;
    else if (r > 0.94) p.material = M.ivory;
    else if (r > 0.57 && r < 0.59) p.material = M.floor;
    else if (r > 0.61 && g > 0.39) p.material = M.brass;
    else if (r < 0.14) p.material = M.accent;
    else p.material = M.roof;
    if (p.sourceMaterial === 0 && p.sourceStart >= 36 && p.sourceStart < 144) shell.push(p);
    // Retain the original, clean, flat opaque glass colour on windows and the control monitor.
    allParts().push(p);
  }
  const floor = originals.find(p => p.sourceMaterial === 0 && p.sourceStart === 0);
  const b = floor.box, cx = (b.min[0] + b.max[0]) / 2;
  for (const p of shell) {
    const q = p.box, dx = q.max[0] - q.min[0], dz = q.max[2] - q.min[2];
    // Light interior render is a surface on each existing wall, never a wall across a cutaway.
    if (dz < dx) {
      const z = q.max[2] + 0.004;
      box(M.inner, (q.min[0] + q.max[0]) / 2, (q.min[1] + q.max[1]) / 2, z, dx - 0.04, q.max[1] - q.min[1] - 0.04, 0.006);
    } else {
      const side = (q.min[0] + q.max[0]) / 2 < cx ? 1 : -1;
      const x = side > 0 ? q.max[0] + 0.004 : q.min[0] - 0.004;
      box(M.inner, x, (q.min[1] + q.max[1]) / 2, (q.min[2] + q.max[2]) / 2, 0.006, q.max[1] - q.min[1] - 0.04, dz - 0.04);
    }
  }
  return { originals, floor, body: b, cx };
}

function entrance(row, n, body) {
  const x = row.entrance.x, wallZ = body.max[2] + 0.08, z = wallZ + 0.061;
  // The supplied entrance is the approach point 7.5 cm outside the doorstep; preserve that porch.
  box(M.ivory, x - 0.45, 0.78, wallZ + 0.04, 0.055, 1.56, 0.07);
  box(M.ivory, x + 0.45, 0.78, wallZ + 0.04, 0.055, 1.56, 0.07);
  box(M.ivory, x, 1.53, wallZ + 0.04, 0.95, 0.06, 0.07);
  box(M.brass, x, 0.70, z + 0.026, 0.62, 0.024, 0.025);
  box(M.brass, x + 0.28, 0.70, z + 0.008, 0.035, 0.07, 0.04);
  label(M.ui, x - 0.20, 1.09, z + 0.015, 0.25, 0.25, R.open);
  const maxZ = row.d / 2;
  box(M.floor, x, 0.07, maxZ - 0.22, 1.18, 0.14, 0.38);
  box(M.ivory, x, 0.144, maxZ - 0.26, 1.18, 0.012, 0.30);
  for (const dx of [-0.48, 0.48]) box(M.roof, x + dx, 1.65, wallZ + 0.04, 0.035, 0.12, 0.10);
  // Stripes and a rolled edge refine the existing canopy in its original location.
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.accent, x - 0.57 + i * 0.19, 1.803, body.max[2] + 0.19, 0.19, 0.009, 0.48);
  box(M.accent, x, 1.703, body.max[2] + 0.438, 1.35, 0.12, 0.024);
  box(M.roof, x + 0.53, 1.30, wallZ, 0.12, 0.05, 0.12);
  soft(M.butter, x + 0.53, 1.25, wallZ + 0.07, 0.105, 0.14, 0.09, 0.015);
  soft(M.roof, x - 0.52, 1.24, wallZ + 0.02, 0.20, 0.22, 0.035, 0.012);
  label(M.ui, x - 0.52, 1.24, wallZ + 0.041, 0.18, 0.19, [(n - 19) / 4, 0.5, (n - 18) / 4, 0.75]);
  plant(x + 0.93, 0.12, body.max[2] - 0.18, 0.9);
}

function services(row, look, data, n) {
  const { body: b } = data, right = b.max[0], back = b.min[2], wallH = look.roofY - 0.16;
  // A low brick plinth gives the large flat render a believable base.
  box(M.brick, (b.min[0] + b.max[0]) / 2, 0.26, back - 0.025, b.max[0] - b.min[0], 0.27, 0.045, { uv: 1.2 });
  box(M.brick, right + 0.023, 0.26, (back + b.max[2]) / 2, 0.043, 0.27, b.max[2] - back, { uv: 1.2 });
  const pipeX = b.min[0] + 0.17, pipeZ = back - 0.05;
  tube(M.accent, pipeX, wallH / 2, pipeZ, 0.038, wallH - 0.16);
  for (const y of [0.50, wallH - 0.40]) box(M.brass, pipeX, y, pipeZ + 0.02, 0.105, 0.045, 0.08);
  box(M.accent, pipeX, wallH - 0.04, back + 0.01, 0.08, 0.08, 0.20);
  // Shallow rear-wall AC and brackets fit inside the original sill's depth allowance.
  const acY = Math.min(wallH - 0.47, 1.75), acX = right - 0.42;
  for (const dx of [-0.21, 0.21]) box(M.roof, acX + dx, acY - 0.245, back - 0.09, 0.05, 0.055, 0.20);
  soft(M.ivory, acX, acY, back - 0.10, 0.60, 0.46, 0.18);
  for (let i = 0; i < 6; i++) box(M.steel, acX, acY - 0.16 + i * 0.062, back - 0.196, 0.47, 0.022, 0.014);
  tube(M.ivory, acX - 0.35, acY / 2 + 0.1, back - 0.035, 0.021, acY - 0.10);
  // A shallow louvred vent and electrical hatch articulate the original blank side wall.
  const vz = back + 0.72, vy = wallH - 0.44;
  box(M.accent, right + 0.022, vy, vz, 0.042, 0.40, 0.76);
  for (let i = 0; i < 5; i++) box(M.ivory, right + 0.048, vy - 0.14 + i * 0.07, vz, 0.014, 0.025, 0.65);
  box(M.accent, right + 0.020, 0.81, back + 1.54, 0.038, 0.51, 0.43);
  box(M.brass, right + 0.044, 0.81, back + 1.66, 0.016, 0.10, 0.025);
  // Drip edge is attached to the front lip of the retained partial roof.
  const mainRoof = data.originals.find(p => p.sourceMaterial === 0 && p.sourceStart === 144);
  const rq = mainRoof.box;
  box(M.accent, (rq.min[0] + rq.max[0]) / 2, rq.min[1] + 0.017, rq.max[2] + 0.017,
    rq.max[0] - rq.min[0], 0.045, 0.034);
  // Roof vent remains lower than the original roof landmark or maximum height.
  const ventH = Math.min(0.32, row.h - look.roofY - 0.04);
  if (ventH > 0.12) {
    const vx = right - 0.56, vz = back + 0.55;
    box(M.roof, vx, look.roofY + 0.025, vz, 0.46, 0.05, 0.40);
    tube(M.steel, vx, look.roofY + ventH / 2, vz, 0.13, ventH);
    box(M.accent, vx, look.roofY + ventH, vz, 0.35, 0.035, 0.32);
  }
  // The original rear glazing stays flat and untextured; add separate indoor silhouettes.
  for (const p of data.originals.filter(p => p.sourceMaterial === 2)) {
    const q = p.box, x = (q.min[0] + q.max[0]) / 2, y = (q.min[1] + q.max[1]) / 2;
    box(M.wood, x, q.min[1] + 0.14, q.max[2] + 0.016, 0.42, 0.025, 0.06);
    for (const [dx, h, mat] of [[-0.13, 0.13, M.butter], [0, 0.18, M.mint], [0.13, 0.10, M.clay]]) {
      box(mat, x + dx, q.min[1] + 0.16 + h / 2, q.max[2] + 0.015, 0.075, h, 0.035);
    }
    // Two narrow outer frame rails sit proud of the original glass, away from its plane.
    for (const dx of [-0.37, 0.37]) box(M.ivory, x + dx, y, q.min[2] - 0.025, 0.035, 0.66, 0.032);
  }
  const bx = Math.min(right - 0.87, 0.15), bz = b.max[2] - 0.30;
  bench(bx, bz, 0.12, n === 22 ? 0.85 : 1.05);
  bin(right - 0.32, b.max[2] - 0.28);
  // A modest clear aisle and loading-zone marks sit on the existing slab.
  for (const x of [-0.10, 0.66]) box(M.butter, x, 0.123, b.max[2] - 1.30, 0.035, 0.005, 1.58);
  for (let i = 0; i < 3; i++) {
    const p = box(M.butter, right - 0.65 + i * 0.14, 0.123, b.max[2] - 0.72, 0.035, 0.005, 0.32);
    transform(p, { rotY: -35, about: [right - 0.65 + i * 0.14, 0.123, b.max[2] - 0.72] });
  }
  // A light is fixed under the retained partial roof.
  box(M.roof, 0.25, look.roofY - 0.20, back + 0.75, 0.92, 0.035, 0.18);
  box(M.butter, 0.25, look.roofY - 0.225, back + 0.75, 0.80, 0.02, 0.12);
}

function workroom(look) {
  if (!look.work) return;
  const [x, z] = look.work;
  // Refine the source workbench, screen and two open partition walls.
  label(M.ui, x, 1.59, z - 0.162, 0.84, 0.40, R.screen);
  box(M.dark, x, 1.267, z + 0.22, 0.58, 0.018, 0.20);
  for (let i = 0; i < 5; i++) box(M.ivory, x - 0.20 + i * 0.10, 1.278, z + 0.20, 0.055, 0.006, 0.08);
  box(M.accent, x, 0.58, z + 0.56, 0.42, 0.07, 0.40);
  for (const dx of [-0.14, 0.14]) for (const dz of [-0.13, 0.13]) box(M.roof, x + dx, 0.335, z + 0.56 + dz, 0.035, 0.422, 0.035);
  for (const dx of [-0.14, 0.14]) box(M.roof, x + dx, 0.74, z + 0.74, 0.035, 0.40, 0.035);
  box(M.accent, x, 0.85, z + 0.74, 0.42, 0.42, 0.055);
  box(M.roof, x - 0.46, 1.28, z + 0.11, 0.14, 0.055, 0.16);
  tube(M.ivory, x - 0.46, 1.40, z + 0.11, 0.054, 0.20, 'y', 8);
  label(M.ui, x, 1.66, z - 0.861, 0.54, 0.28, R.safe);
}

function silo(look, n) {
  if (!look.silo) return;
  const [x, z] = look.silo, radius = n === 20 ? 1.023 : 0.6975, high = n === 20 ? 2.49 : 3.48;
  // Ladder sits on the front quadrant, leaving the original tank bands and conical cap intact.
  const front = z + radius + 0.075;
  ladder(x - 0.10, front, 0.28, high);
  for (const y of [0.46, high - 0.25]) for (const dx of [-0.26, 0.06]) box(M.roof, x + dx, y, front - 0.06, 0.045, 0.06, 0.16);
  gauge(x + 0.36, 1.25, z + Math.sqrt(radius ** 2 - 0.36 ** 2) + 0.012, 0.20);
  const plateZ = z + Math.sqrt(radius ** 2 - 0.29 ** 2);
  box(M.ivory, x + 0.29, 2.08, plateZ + 0.01, 0.31, 0.31, 0.035);
  label(M.ui, x + 0.29, 2.08, plateZ + 0.031, 0.28, 0.28, R.one);
  box(M.brass, x + radius - 0.04, 0.43, z + 0.22, 0.09, 0.07, 0.10);
  if (n === 20) {
    const tx = -0.68665, tz = 0.53;
    gauge(tx, 1.23, tz + 0.475, 0.17);
    box(M.ivory, tx, 1.52, tz + 0.468, 0.25, 0.20, 0.025);
    label(M.ui, tx, 1.52, tz + 0.483, 0.23, 0.18, R.two);
    bar(M.brass, [x + 0.72, 0.42, z + 0.35], [tx - 0.20, 0.42, tz + 0.32], 0.055);
  }
}

function kiln() {
  // Keep the horizontal drum, its circular teal rim, source foundation and both tall exhausts.
  label(M.ui, 1.55, 1.55, 1.369, 0.52, 0.30, R.hot);
  for (const a of [35, 85, 135, 185, 235, 285]) {
    const rad = a * Math.PI / 180;
    tube(M.brass, 1.55 + Math.cos(rad) * 1.20, 1.55 + Math.sin(rad) * 1.20, 1.445, 0.035, 0.025, 'z', 6);
  }
  box(M.roof, 0.47, 0.36, 1.05, 0.28, 0.38, 0.38);
  gauge(0.47, 0.58, 1.255, 0.18);
  for (const x of [-1.655, 0.945]) tube(M.steel, x, 3.52, -1.545, 0.184, 0.045);
  soft(M.accent, -0.46, 0.57, 0.12, 0.44, 0.90, 0.38);
  label(M.ui, -0.46, 0.72, 0.315, 0.34, 0.22, R.screen);
  gauge(-0.46, 0.38, 0.325, 0.14);
}

function alloyStock() {
  // Finished alloy bars on a low timber pallet, beside the retained control room.
  const x = 0.15, z = 0.43;
  for (const dx of [-0.29, 0.29]) box(M.wood, x + dx, 0.18, z, 0.09, 0.12, 0.59, { uv: 0.8 });
  for (const dz of [-0.21, 0, 0.21]) box(M.wood, x, 0.26, z + dz, 0.78, 0.055, 0.15, { uv: 0.8 });
  for (let i = 0; i < 3; i++) soft(M.steel, x - 0.23 + i * 0.23, 0.35, z, 0.18, 0.13, 0.42, 0.012);
  for (const dz of [-0.14, 0.14]) box(M.brass, x, 0.419, z + dz, 0.66, 0.012, 0.023);
}

function refiningPump() {
  const x = -0.03, z = 1.27;
  box(M.roof, x, 0.18, z, 0.48, 0.12, 0.37);
  tube(M.accent, x, 0.37, z, 0.14, 0.34, 'x', 10);
  tube(M.steel, x + 0.19, 0.37, z, 0.115, 0.08, 'x', 10);
  bar(M.brass, [-0.68665, 0.37, 0.98], [-0.68665, 0.37, z], 0.055);
  bar(M.brass, [-0.68665, 0.37, z], [x - 0.15, 0.37, z], 0.055);
  box(M.accent, -0.40, 0.42, z, 0.11, 0.10, 0.10);
  tube(M.clay, -0.40, 0.49, z, 0.075, 0.025, 'y', 8);
}

function batchPlant() {
  // All four 14 cm source columns and both diagonal braces retain their original thickness.
  for (const x of [-2.66095, -0.33595]) for (const z of [-0.94375, 0.91625]) {
    box(M.floor, x, 0.055, z, 0.205, 0.11, 0.205);
    box(M.brass, x, 0.13, z + 0.073, 0.135, 0.045, 0.025);
  }
  ladder(-0.60, 0.99, 0.20, 3.15);
  box(M.accent, -1.4984, 1.63, -0.01375, 1.42, 0.16, 0.95);
  box(M.roof, -1.4984, 1.24, 0.46, 0.26, 0.26, 0.04);
  gauge(-1.4984, 1.24, 0.48, 0.21);
  box(M.ivory, -1.87, 1.27, 0.46, 0.28, 0.28, 0.035);
  label(M.ui, -1.87, 1.27, 0.481, 0.25, 0.25, R.one);
  tube(M.steel, -1.4984, 0.75, -0.01375, 0.14, 0.36);
  tube(M.brass, -1.4984, 0.55, -0.01375, 0.16, 0.045);
  soft(M.accent, 1.57, 0.61, -0.22, 0.54, 0.98, 0.42);
  label(M.ui, 1.57, 0.77, -0.003, 0.42, 0.24, R.screen);
  label(M.ui, 1.57, 0.43, -0.003, 0.32, 0.20, R.safe);
  for (const x of [1.01, 2.15]) {
    box(M.wood, x, 0.20, -1.05, 0.65, 0.16, 0.55, { uv: 0.8 });
    for (const dx of [-0.17, 0.17]) soft(M.butter, x + dx, 0.39, -1.05, 0.29, 0.22, 0.43, 0.018);
  }
}

function exactCatalogBounds(row) {
  const parts = allParts(), extent = bounds(parts.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], size = extent.max.map((v, k) => v - extent.min[k]);
  // Only correct the supplied GLBs' sub-millimetre rounding, never conceal an overhanging detail.
  if (size.some((v, k) => Math.abs(v - target[k]) > 0.0002)) throw Error(`Detail exceeds catalog bounds: ${size.join(' x ')}`);
  const scale = target.map((v, k) => v / size[k]);
  const center = [(extent.min[0] + extent.max[0]) / 2, extent.min[1], (extent.min[2] + extent.max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => (v - center[i % 3]) * scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const normal = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...normal) || 1;
      normal.forEach((v, k) => { p.normals[i + k] = v / length; });
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const n = Number(row.short.match(/mf-(\d+)/)[1]), look = LOOKS[n];
  if (!look) throw Error(`Unexpected bld026 model ${row.short}`);
  const data = addOriginal(row, look);
  entrance(row, n, data.body);
  services(row, look, data, n);
  workroom(look);
  silo(look, n);
  if (n === 19) alloyStock();
  if (n === 20) refiningPump();
  if (n === 21) kiln();
  if (n === 22) {
    batchPlant();
    sign(n, -1.4984, 3.21, 1.057, 2.30, 0.34);
  } else if (n === 21) {
    // Short roof-edge mounts lift the name above the retained drum without changing the roof.
    const roofFront = -0.245;
    for (const x of [-0.69, 1.29]) box(M.roof, x, 2.66, roofFront + 0.012, 0.045, 0.56, 0.055);
    sign(n, 0.30, 2.99, roofFront + 0.027, 2.40, 0.40);
  } else {
    const roof = data.originals.find(p => p.sourceMaterial === 0 && p.sourceStart === 144);
    sign(n, 0.42, look.roofY - 0.24, roof.box.max[2] + 0.027, 2.95, 0.39);
  }
  // Matching rear identification fits the existing wall, between the glazing and roof.
  sign(n, data.cx, look.roofY - 0.31, data.body.min[2] - 0.029, 2.30, 0.26, '-z');
  exactCatalogBounds(row);
  const materials = [
    { name: 'Flat warm exterior render', color: linear(look.wall) },
    { name: 'Light interior render', color: linear(P.ivory) },
    { name: 'Ivory equipment and frames', color: linear(look.tank) },
    { name: 'Retained teal roofs and steel', color: linear(look.roof) },
    { name: 'Painted industrial accent', color: linear(look.accent) },
    { name: 'Original clean opaque jade glazing', color: [0.346704, 0.623960, 0.558340, 1] },
    { name: 'Concrete floor and steps', texture: 1 },
    { name: 'Oak bench and work materials', texture: 3 },
    { name: 'Matte steel hardware', color: linear(P.steel) },
    { name: 'Brass hardware', color: linear(P.brass) },
    { name: 'Charcoal', color: linear(P.charcoal) },
    { name: 'Sage leaves', color: linear(P.sage) },
    { name: 'Clay plant pots', color: linear(P.clay) },
    { name: 'Shared Korean sign atlas', texture: 0 },
    { name: 'Shared controls safety and number atlas', texture: 4 },
    { name: 'Brick plinth', texture: 2 },
    { name: 'Mint material samples', color: linear(P.mint) },
    { name: 'Butter lamps and materials', color: linear(P.butter) },
    { name: 'Clay material samples', color: linear(P.clay) },
  ];
  // Source meshes include nested tank rings and open-room equipment: retain gentle light there.
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
