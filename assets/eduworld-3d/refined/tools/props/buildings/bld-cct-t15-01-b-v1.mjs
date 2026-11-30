// Expanded cable-car lower station. Keep the low, broad roof and raised barrel-roof
// passenger hall of the source, with a more legible forecourt and attached east wing.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, metalTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const SOFT = { seg: 1, res: 0.42, uv: 1 };

function atlasPatch(mat, x, y, z, w, h, facing, region, tw = 512, th = 512) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

async function stationAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.cream}"/>
    <rect x="4" y="4" width="504" height="94" rx="15" fill="${c.navy}" stroke="${c.mint}" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <g fill="none" stroke="${c.ivory}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M28 31h66M40 31l-9 37m56-37 10 37M34 69h61M47 73v15m35-15v15"/>
        <path d="M55 88h20v8H55z" fill="${c.teal}" stroke-width="3"/>
      </g>
      <text x="309" y="53" text-anchor="middle" font-size="39" font-weight="bold" fill="${c.ivory}">케이블카 하부역사</text>
      <text x="309" y="82" text-anchor="middle" font-size="19" letter-spacing="3" fill="${c.mint}">산마루 전망노선 · 12-3</text>
      <rect x="4" y="111" width="158" height="78" rx="9" fill="${c.teal}"/><text x="83" y="160" text-anchor="middle" font-size="29" fill="${c.ivory}">매표소</text>
      <rect x="174" y="111" width="160" height="78" rx="9" fill="${c.navy}"/><text x="254" y="160" text-anchor="middle" font-size="25" fill="${c.ivory}">하부 승강장</text>
      <rect x="346" y="111" width="162" height="78" rx="9" fill="${c.butter}"/><text x="427" y="148" text-anchor="middle" font-size="20" fill="${c.navy}">운행중</text><text x="427" y="173" text-anchor="middle" font-size="17" fill="${c.navy}">10분 간격</text>
      <rect x="4" y="204" width="245" height="128" rx="8" fill="${c.sky}" stroke="${c.ivory}" stroke-width="4"/>
      <path d="M8 303 57 253l41 32 52-57 95 75v25H8z" fill="${c.sage}"/>
      <path d="m25 228 44 62 48-31 54 55 57-62" fill="none" stroke="${c.ivory}" stroke-width="7"/>
      <circle cx="25" cy="228" r="9" fill="${c.peach}" stroke="${c.navy}" stroke-width="3"/><circle cx="228" cy="252" r="9" fill="${c.butter}" stroke="${c.navy}" stroke-width="3"/>
      <text x="17" y="325" font-size="15" fill="${c.navy}">하부역</text><text x="173" y="304" font-size="15" fill="${c.navy}">전망대</text>
      <rect x="264" y="204" width="111" height="128" rx="8" fill="${c.navy}" stroke="${c.teal}" stroke-width="4"/><text x="319" y="232" text-anchor="middle" font-size="17" fill="${c.mint}">역 번호</text><text x="319" y="291" text-anchor="middle" font-size="53" font-weight="bold" fill="${c.ivory}">12</text><text x="319" y="318" text-anchor="middle" font-size="15" fill="${c.ivory}">산길로</text>
      <rect x="385" y="204" width="123" height="128" rx="8" fill="${c.ivory}" stroke="${c.teal}" stroke-width="4"/><text x="446" y="232" text-anchor="middle" font-size="17" fill="${c.navy}">이용 안내</text><path d="M404 254h83m-83 18h67m-67 18h76m-76 18h56" stroke="${c.teal}" stroke-width="5" stroke-linecap="round"/>
      <g transform="translate(0 344)">
        <rect width="256" height="164" fill="${c.sky}"/><rect y="100" width="256" height="64" fill="${c.cream}"/>
        <rect x="16" y="24" width="91" height="62" rx="4" fill="${c.teal}"/><path d="m24 72 25-26 18 18 20-24 15 16" fill="none" stroke="${c.ivory}" stroke-width="4"/><text x="61" y="117" text-anchor="middle" font-size="15" fill="${c.navy}">탑승권 · 노선도</text>
        <rect x="130" y="48" width="105" height="60" rx="5" fill="${c.sand}"/><rect x="141" y="57" width="83" height="35" fill="${c.navy}"/><rect x="150" y="64" width="65" height="20" rx="3" fill="${c.butter}"/><path d="M143 108v28m80-28v28m-80-1h80" stroke="${c.navy}" stroke-width="7"/><rect x="22" y="127" width="73" height="25" rx="4" fill="${c.peach}"/><path d="M19 153h79" stroke="${c.navy}" stroke-width="5"/>
      </g>
      <g transform="translate(256 344)">
        <rect width="256" height="164" fill="${c.sky}"/><rect y="101" width="256" height="63" fill="${c.sand}"/><path d="M0 100h256" stroke="${c.ivory}" stroke-width="7"/>
        <rect x="22" y="44" width="83" height="48" rx="6" fill="${c.teal}"/><path d="M34 57h58m-58 12h58m-58 12h58" stroke="${c.ivory}" stroke-width="4"/>
        <rect x="140" y="34" width="81" height="57" rx="7" fill="${c.navy}"/><rect x="150" y="42" width="61" height="41" rx="5" fill="${c.mint}"/><path d="M171 83v13m20-13v13m-42 0h64" stroke="${c.navy}" stroke-width="5"/>
        <circle cx="52" cy="124" r="13" fill="${c.peach}"/><path d="M52 137v19m-17 0h34m115-37h48" stroke="${c.navy}" stroke-width="6"/>
      </g>
    </g></svg>`;
  return drawing(svg, 512, 512);
}

function hipRoof(material, cx, cz, w, d, eave, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r = Math.max(0, (w - d) / 2), a = [cx - r, eave + rise, cz], b = [cx + r, eave + rise, cz];
  const faces = [
    [[x0, eave, z1], [x1, eave, z1], b, a],
    [[x1, eave, z0], [x0, eave, z0], a, b],
    [[x0, eave, z0], [x0, eave, z1], a],
    [[x1, eave, z1], [x1, eave, z0], b],
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const u = face[1].map((v, k) => v - face[0][k]), v = face[2].map((q, k) => q - face[0][k]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n); n = n.map(q => q / len);
    const start = positions.length / 3;
    for (const p of face) { positions.push(...p); normals.push(...n); uvs.push(p[0] / 2, p[2] / 2); }
    for (let i = 1; i < face.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x0, eave, z0], max: [x1, eave + rise, z1] } });
}

function curvedGable(material, z, facing, radius, bottom, arch) {
  const positions = [], normals = [], uvs = [], indices = [], slices = 18;
  const sign = facing === '+z' ? 1 : -1;
  for (let i = 0; i < slices; i++) {
    const xa = -radius + (2 * radius * i) / slices, xb = -radius + (2 * radius * (i + 1)) / slices;
    const ya = Math.max(bottom, arch(xa) - 0.045), yb = Math.max(bottom, arch(xb) - 0.045), base = positions.length / 3;
    for (const [x, y] of [[xa, bottom], [xb, bottom], [xb, yb], [xa, ya]]) {
      positions.push(x, y, z); normals.push(0, 0, sign); uvs.push(x / 1.6, y / 1.6);
    }
    indices.push(...(sign > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [-radius, bottom, z], max: [radius, 5.15, z] } });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, ex = row.entrance?.x ?? 0;
  const materials = [], textures = [], M = {};
  const color = (key, value) => { M[key] = materials.push({ name: key, color: rgba(value) }) - 1; };
  const texture = async (key, image) => { textures.push(await image); M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; };

  await texture('Warm station plaster', plasterTexture(P.cream, { seed: 251, size: 128 }));
  await texture('Pale platform concrete', concreteTexture(P.sand, { seed: 253, joint: 1.2, size: 128 }));
  await texture('Blue slate station roof', metalTexture(P.navy, { seed: 257, size: 128 }));
  await texture('Opaque sky-reflective glazing', glassTexture({ tint: P.sky, curtain: P.ivory, seed: 259, size: 128 }));
  await texture('Korean cable-car route and room signs', stationAtlas());
  color('Warm ivory trim', P.ivory); color('Station teal', P.teal); color('Mint green canopy', P.mint);
  color('Deep navy wayfinding', P.navy); color('Muted steel', P.steel); color('Warm oak', WOODS.oak.base);
  color('Brass fittings', P.brass); color('Safety amber', P.butter); color('Lamp glow', P.butter);
  color('Clay planters', P.clay); color('Sage leaves', P.sage); color('Deep foliage', P.teal);
  color('Dark inset', P.charcoal); color('Roof seam', [120, 143, 158]);
  const WALL = M['Warm station plaster'], CON = M['Pale platform concrete'], ROOF = M['Blue slate station roof'];
  const GLASS = M['Opaque sky-reflective glazing'], PRINT = M['Korean cable-car route and room signs'];
  const IV = M['Warm ivory trim'], TE = M['Station teal'], MINT = M['Mint green canopy'];
  const NAVY = M['Deep navy wayfinding'], STEEL = M['Muted steel'], OAK = M['Warm oak'];
  const BRASS = M['Brass fittings'], AMBER = M['Safety amber'], LAMP = M['Lamp glow'];
  const PLANT = M['Sage leaves'], POT = M['Clay planters'], DARK = M['Dark inset'];
  const front = D / 2;

  // The full, low roof remains the station's broad defining silhouette.
  box(CON, 0, 0.10, 0, W, 0.20, D, { uv: 1.6 });
  box(WALL, 0, 1.46, -0.045, W - 0.42, 2.58, D - 0.62, { uv: 2, res: 1.1 });
  box(CON, 0, 0.34, -0.045, W - 0.39, 0.32, D - 0.58, { uv: 1.5 });
  box(IV, 0, 0.55, -0.045, W - 0.38, 0.055, D - 0.56);
  const lowRoofD = 6.10, lowRoofZ = -0.90;
  box(ROOF, 0, 2.91, lowRoofZ, W, 0.16, lowRoofD, { uv: 2.3 });
  hipRoof(ROOF, 0, lowRoofZ, W - 0.09, lowRoofD - 0.09, 2.98, 0.31);
  for (const z of [lowRoofZ - lowRoofD / 2 + 0.055, lowRoofZ + lowRoofD / 2 - 0.055]) {
    box(NAVY, 0, 2.96, z, W - 0.05, 0.18, 0.07);
    box(IV, 0, 3.055, z, W - 0.13, 0.035, 0.045);
  }
  for (const x of [-W / 2 + 0.055, W / 2 - 0.055]) box(NAVY, x, 2.96, lowRoofZ, 0.07, 0.18, lowRoofD - 0.11);

  // The projecting forecourt canopy and its visible timber/steel supports.
  box(MINT, 0, 2.70, 3.57, W - 0.34, 0.13, 1.16, { uv: 1.6 });
  box(TE, 0, 2.78, 4.12, W - 0.40, 0.23, 0.10);
  box(IV, 0, 2.91, 4.12, W - 0.52, 0.025, 0.025);
  for (const x of [-3.86, -1.42, 1.42, 3.86]) {
    box(TE, x, 1.38, 4.00, 0.105, 2.60, 0.105);
    box(CON, x, 0.09, 4.00, 0.22, 0.18, 0.22);
    const brace = box(IV, x * 0.985, 2.54, 3.82, 0.045, 0.045, 0.46);
    transform(brace, { rotX: -35, about: [x * 0.985, 2.54, 3.82] });
  }
  for (const x of [-3.35, -2.30, -1.25, -0.20, 0.85, 1.90, 2.95]) box(IV, x, 2.775, 3.57, 0.022, 0.018, 1.08);

  // Raised barrel-roof passenger/machinery hall, shifted west to expose the expanded east wing.
  const hallX = -0.62, radius = 2.32, hallZ = -0.05, eaveY = 4.08, crownY = 5.075;
  const hallFront = 2.78, hallBack = -2.88, hallDepth = hallFront - hallBack;
  const arch = x => eaveY + (crownY - eaveY) * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2));
  box(WALL, hallX, 3.57, hallZ, radius * 2, 1.02, hallDepth, { uv: 1.6, res: 0.85 });
  for (const z of [hallFront + 0.025, hallBack - 0.025]) {
    box(IV, hallX, 3.105, z, radius * 2 + 0.06, 0.09, 0.07);
    box(TE, hallX, 4.07, z, radius * 2 - 0.10, 0.065, 0.05);
  }
  const panels = 8;
  for (const side of [-1, 1]) for (let i = 0; i < panels; i++) {
    const xa = radius * i / panels, xb = radius * (i + 1) / panels;
    const ya = arch(xa), yb = arch(xb), dx = xb - xa, dy = yb - ya;
    const length = Math.hypot(dx, dy) + 0.018, cx = hallX + side * (xa + xb) / 2, cy = (ya + yb) / 2;
    const p = box(ROOF, cx, cy, hallZ, length, 0.105, hallDepth + 0.15, { uv: 1.2 });
    transform(p, { rotZ: side * Math.atan2(dy, dx) * 180 / Math.PI, about: [cx, cy, hallZ] });
  }
  for (let i = 0; i <= panels; i++) {
    const x = radius * i / panels, y = arch(x) + 0.016;
    for (const side of i === 0 ? [1] : [-1, 1]) box(NAVY, hallX + side * x, y, hallZ, 0.024, 0.022, hallDepth + 0.06);
  }
  roundedBox(TE, hallX, 5.12, hallZ, 0.12, 0.055, hallDepth + 0.02, 0.018, SOFT);
  curvedGable(WALL, hallFront + 0.055, '+z', radius, eaveY, x => arch(x));
  curvedGable(WALL, hallBack - 0.055, '-z', radius, eaveY, x => arch(x));

  // Front route name, main glazed door and ticket/waiting-room windows.
  const signRegion = [0, 0, 512, 98];
  roundedBox(NAVY, 0, 2.77, 4.075, 5.45, 0.59, 0.115, 0.035, SOFT);
  atlasPatch(PRINT, 0, 2.77, 4.139, 5.27, 0.46, '+z', signRegion);
  roundedBox(NAVY, hallX, 4.47, hallFront + 0.105, 2.76, 0.40, 0.11, 0.025, SOFT);
  atlasPatch(PRINT, hallX, 4.47, hallFront + 0.168, 2.58, 0.28, '+z', [174, 111, 160, 78]);

  const doorZ = front - 0.095;
  box(NAVY, ex, 1.19, doorZ - 0.045, 1.72, 2.20, 0.10);
  box(TE, ex, 1.19, doorZ + 0.005, 1.59, 2.08, 0.045);
  decal(GLASS, ex, 1.43, doorZ + 0.034, 1.38, 1.49, '+z');
  for (const x of [ex - 0.80, ex, ex + 0.80]) box(IV, x, 1.19, doorZ + 0.064, 0.045, 2.10, 0.035);
  for (const y of [0.14, 2.24]) box(IV, ex, y, doorZ + 0.064, 1.68, 0.06, 0.035);
  for (const x of [ex - 0.34, ex + 0.34]) {
    box(BRASS, x, 1.20, doorZ + 0.084, 0.026, 0.34, 0.018);
    box(BRASS, x + 0.035, 1.36, doorZ + 0.087, 0.085, 0.026, 0.018);
  }
  atlasPatch(PRINT, ex + 0.93, 1.78, doorZ + 0.07, 0.36, 0.24, '+z', [264, 204, 111, 128]);
  box(CON, ex, 0.075, front - 0.21, 1.92, 0.15, 0.28);
  box(IV, ex, 0.17, front - 0.10, 1.74, 0.08, 0.19);
  box(CON, ex, 0.025, front - 0.39, 2.14, 0.05, 0.20);
  box(NAVY, ex, 0.026, front - 0.19, 1.06, 0.016, 0.14);
  for (const x of [-0.40, -0.20, 0, 0.20, 0.40]) box(STEEL, ex + x, 0.038, front - 0.19, 0.018, 0.008, 0.11);
  box(IV, ex - 1.02, 2.10, doorZ + 0.04, 0.16, 0.28, 0.07);
  roundedBox(LAMP, ex - 1.02, 2.10, doorZ + 0.083, 0.085, 0.17, 0.025, 0.01, SOFT);

  function window(facing, x, y, z, w, h, region = [0, 344, 256, 164]) {
    const onX = facing.endsWith('x'), side = facing.startsWith('-') ? -1 : 1;
    const dx = onX ? side * 0.045 : 0, dz = onX ? 0 : side * 0.045;
    box(NAVY, x, y, z, onX ? 0.105 : w + 0.14, h + 0.14, onX ? w + 0.14 : 0.105);
    decal(GLASS, x + dx, y, z + dz, w, h, facing);
    atlasPatch(PRINT, x + dx + (onX ? side * 0.009 : 0), y - h * 0.08, z + dz + (onX ? 0 : side * 0.009), w - 0.075, h * 0.72, facing, region);
    const fx = x + (onX ? side * 0.076 : 0), fz = z + (onX ? 0 : side * 0.076);
    for (const s of [-1, 1]) {
      box(IV, fx + (onX ? 0 : s * (w / 2 + 0.028)), y, fz + (onX ? s * (w / 2 + 0.028) : 0), onX ? 0.052 : 0.06, h + 0.16, onX ? 0.06 : 0.052);
      box(IV, fx, y + s * (h / 2 + 0.028), fz, onX ? 0.06 : w + 0.16, 0.06, onX ? w + 0.16 : 0.06);
    }
    box(IV, fx, y, fz, onX ? 0.04 : 0.035, h - 0.035, onX ? 0.035 : 0.04);
    box(CON, fx, y - h / 2 - 0.10, fz, onX ? 0.18 : w + 0.26, 0.12, onX ? w + 0.26 : 0.18);
  }
  window('+z', -2.22, 1.48, 3.912, 1.54, 1.25, [0, 344, 256, 164]);
  window('+z', 2.22, 1.48, 3.912, 1.54, 1.25, [256, 344, 256, 164]);
  atlasPatch(PRINT, -2.22, 2.24, 3.985, 1.14, 0.23, '+z', [4, 111, 158, 78]);
  atlasPatch(PRINT, 2.22, 2.24, 3.985, 1.28, 0.23, '+z', [346, 111, 162, 78]);
  // Upper glazed arrival lobby panels, sheltered under the barrel crown.
  for (const x of [hallX - 1.40, hallX, hallX + 1.40]) {
    box(NAVY, x, 3.66, hallFront + 0.105, 1.08, 0.58, 0.09);
    decal(GLASS, x, 3.66, hallFront + 0.158, 0.94, 0.43, '+z');
    for (const dx of [-0.51, 0, 0.51]) box(IV, x + dx, 3.66, hallFront + 0.19, 0.04, 0.58, 0.045);
    for (const y of [3.37, 3.95]) box(IV, x, y, hallFront + 0.19, 1.08, 0.045, 0.045);
  }
  for (const z of [1.36, -1.44]) window('+x', 4.02, 1.65, z, 1.28, 0.94, [256, 344, 256, 164]);
  for (const z of [1.26, -1.52]) window('-x', -4.02, 1.63, z, 1.22, 0.92, [0, 344, 256, 164]);
  for (const x of [-2.42, -0.72, 1.44]) window('-z', x, 1.61, -3.90, 1.30, 0.92, [256, 344, 256, 164]);

  // The east-side addition is a clear glazed waiting/queue wing under the old roof line.
  box(TE, 2.77, 1.70, -0.18, 0.075, 2.08, 5.70);
  box(IV, 2.73, 2.76, -0.18, 0.12, 0.09, 5.76);
  for (const z of [-2.70, -1.35, 0, 1.35, 2.70]) {
    box(TE, 2.78, 1.61, z, 0.075, 1.95, 0.075);
    box(IV, 2.70, 2.62, z, 0.14, 0.055, 0.14);
  }
  box(TE, 3.70, 1.28, -0.18, 0.06, 1.52, 5.74);
  for (const z of [-2.30, 0, 2.30]) box(IV, 3.70, 1.28, z, 0.08, 1.60, 0.08);
  for (const z of [-1.42, 1.42]) window('+x', 4.02, 1.69, z, 1.32, 1.00, [0, 344, 256, 164]);
  // A simple lean-to edge and fascia make the enlarged waiting wing read as a later addition.
  box(MINT, 3.55, 2.88, -0.18, 1.56, 0.10, 5.92);
  box(NAVY, 4.30, 2.84, -0.18, 0.06, 0.18, 5.84);
  for (const z of [-2.55, -0.85, 0.85, 2.55]) {
    box(TE, 4.18, 1.40, z, 0.075, 2.72, 0.075);
    box(CON, 4.18, 0.08, z, 0.18, 0.16, 0.18);
  }

  // Rear passenger information and a quiet service entrance.
  box(NAVY, -2.58, 1.50, -3.975, 1.25, 1.48, 0.09);
  atlasPatch(PRINT, -2.58, 1.50, -4.03, 1.10, 1.31, '-z', [4, 204, 245, 128]);
  box(NAVY, 0.56, 1.17, -3.93, 1.12, 2.04, 0.10);
  box(TE, 0.56, 1.16, -3.995, 0.98, 1.90, 0.045);
  box(IV, 0.56, 1.17, -4.025, 0.80, 1.72, 0.025);
  box(BRASS, 0.86, 1.17, -4.05, 0.032, 0.32, 0.026);
  box(CON, 0.56, 0.08, -4.015, 1.36, 0.16, 0.25);
  atlasPatch(PRINT, 2.45, 2.12, -3.955, 1.28, 0.48, '-z', [174, 111, 160, 78]);

  // Gutters, four grounded downpipes, and restrained roof ventilation.
  for (const [x, z] of [[-4.14, -3.65], [4.14, -3.62], [-4.14, 3.58], [4.14, 3.52]]) {
    cylinder(TE, x, 1.60, z, 0.034, 2.64, { seg: 8, res: 2.8 });
    box(IV, x, 2.94, z, 0.10, 0.08, 0.10);
    for (const y of [0.48, 1.48, 2.48]) box(NAVY, x, y, z, 0.09, 0.032, 0.09);
    cylinder(TE, x, 0.17, z + (z > 0 ? 0.07 : -0.07), 0.04, 0.20, { axis: 'z', seg: 8, res: 2 });
  }
  for (const x of [2.9, 3.8]) {
    box(NAVY, x, 3.12, -2.72, 0.52, 0.10, 0.52);
    box(IV, x, 3.22, -2.72, 0.38, 0.10, 0.38);
    cylinder(STEEL, x, 3.43, -2.72, 0.145, 0.30, { seg: 10, res: 1.5 });
    cylinder(NAVY, x, 3.59, -2.72, 0.19, 0.05, { seg: 10, res: 1.5 });
    for (let y = 3.30; y <= 3.51; y += 0.07) box(IV, x, y, -2.51, 0.31, 0.02, 0.025);
  }

  // Side-mounted AC condenser with a visible fan and support brackets.
  for (const z of [-2.36, -1.70]) {
    box(STEEL, 4.17, 0.56, z, 0.38, 0.055, 0.055);
    box(STEEL, 4.00, 0.75, z, 0.055, 0.36, 0.055);
  }
  roundedBox(IV, 4.16, 1.10, -2.03, 0.44, 0.61, 0.78, 0.035, SOFT);
  cylinder(NAVY, 4.388, 1.10, -2.03, 0.215, 0.022, { axis: 'x', seg: 10, res: 1.5 });
  cylinder(STEEL, 4.402, 1.10, -2.03, 0.06, 0.025, { axis: 'x', seg: 8, res: 1.5 });
  for (const a of [0, 60, 120]) {
    const grille = box(STEEL, 4.394, 1.10, -2.03, 0.018, 0.39, 0.022);
    transform(grille, { rotX: a, about: [4.394, 1.10, -2.03] });
  }

  // Small street furniture: route board, slatted bench, sorting bins, flower pots and a cycle rail.
  box(NAVY, -3.34, 1.14, 4.02, 0.62, 1.78, 0.11);
  box(TE, -3.34, 1.14, 4.085, 0.54, 1.66, 0.055);
  atlasPatch(PRINT, -3.34, 1.17, 4.12, 0.46, 1.40, '+z', [4, 204, 245, 128]);
  for (const x of [2.72, 3.42]) {
    for (const z of [2.38, 2.74]) box(NAVY, x, 0.24, z, 0.05, 0.48, 0.05);
    for (let i = 0; i < 4; i++) box(OAK, 3.07, 0.49, 2.35 + i * 0.13, 0.78, 0.055, 0.105, { uv: 1.6 });
    box(NAVY, x, 0.61, 2.35, 0.045, 0.40, 0.045);
  }
  for (const y of [0.68, 0.82]) box(OAK, 3.07, y, 2.35, 0.78, 0.075, 0.055, { uv: 1.5 });
  for (const [x, mat] of [[-2.66, TE], [-2.04, NAVY]]) {
    roundedBox(mat, x, 0.37, 3.90, 0.42, 0.68, 0.34, 0.045, SOFT);
    box(IV, x, 0.74, 3.90, 0.46, 0.07, 0.38);
    box(DARK, x, 0.48, 4.075, 0.23, 0.08, 0.018);
    box(STEEL, x, 0.20, 4.077, 0.15, 0.06, 0.018);
  }
  function planter(x, z) {
    cylinder(POT, x, 0.16, z, 0.18, 0.32, { seg: 9, res: 1.5 });
    cylinder(IV, x, 0.32, z, 0.195, 0.055, { seg: 9, res: 1.5 });
    cylinder(DARK, x, 0.35, z, 0.155, 0.012, { seg: 8, res: 1.5 });
    cylinder(M['Deep foliage'], x, 0.54, z, 0.025, 0.36, { seg: 7, res: 1.5 });
    for (const [dx, dy, dz, angle] of [[0, 0.54, 0, 0], [0.10, 0.49, 0.035, -26], [-0.09, 0.51, -0.04, 24]]) {
      const leaf = box(PLANT, x + dx, dy, z + dz, 0.14, 0.30, 0.09);
      transform(leaf, { rotZ: angle, about: [x + dx, dy, z + dz] });
    }
  }
  planter(-3.48, 3.90); planter(2.06, 3.91);
  // The bicycle rail is tucked beside, not across, the entrance approach.
  for (const x of [-1.75, -1.25]) {
    for (const z of [3.22, 3.62]) box(STEEL, x, 0.28, z, 0.035, 0.56, 0.035);
    box(STEEL, x, 0.55, 3.42, 0.035, 0.035, 0.44);
  }

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.43 } };
}
