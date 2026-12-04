import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, brickTexture } from '../../style.mjs';
import { sourceComponents, importSource } from './_bundle-bld135-source.mjs';

const linear = color => [...color.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const close = (a, b) => Math.abs(a - b) < 0.008;

// Identical atlases are shared by all four buildings; panes retain their source flat tint.
async function bundleTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#344d56"/><rect y="128" width="512" height="128" fill="#385e54"/>
    <g fill="none" stroke="#f8f4e8" stroke-width="3"><rect x="5" y="5" width="502" height="118" rx="7"/><rect x="5" y="133" width="502" height="118" rx="7"/>
    <path d="M29 91V58l16-21 20 4 14 24-15 2-10-13-10 20v17m-4-48 2-15 10 12m-8 20 22 31"/>
    <circle cx="48" cy="190" r="27"/><circle cx="48" cy="190" r="18"/><circle cx="48" cy="190" r="8"/><path d="m39 200 34-34m-9 0h10v10"/></g>
    <g font-family="WenQuanYi Zen Hei" fill="#f8f4e8" text-anchor="middle">
    <text x="293" y="66" font-size="44">승마장 실내마장</text><text x="293" y="99" font-size="19">안전한 승마 · 즐거운 배움</text>
    <text x="291" y="194" font-size="46">양궁장 관리동</text><text x="291" y="228" font-size="20">안내 · 장비 대여 · 안전 교육</text></g></svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <rect width="128" height="64" fill="#5c708c"/><rect x="128" width="128" height="64" fill="#78b2b0"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#f8f4e8"><text x="64" y="45" font-size="35">15-8</text><text x="192" y="45" font-size="35">15-9</text></g>
    <rect y="64" width="128" height="64" fill="#385e54"/><rect x="128" y="64" width="128" height="64" fill="#ce9678"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="64" y="105" font-size="28" fill="#f8f4e8">운영중</text><text x="192" y="104" font-size="25" fill="#f8f4e8">장비 반납</text>
    <text x="64" y="153" font-size="20" fill="#344d56">이용 안내</text><text x="64" y="181" font-size="15" fill="#344d56">09:00 – 18:00</text><text x="64" y="207" font-size="15" fill="#344d56">안전모 착용</text><text x="64" y="233" font-size="15" fill="#344d56">예약 · 접수</text>
    <text x="192" y="153" font-size="20" fill="#344d56">안전 수칙</text><text x="192" y="181" font-size="15" fill="#344d56">안내 후 입장</text><text x="192" y="207" font-size="15" fill="#344d56">장비 점검</text><text x="192" y="233" font-size="15" fill="#344d56">분리수거</text></g></svg>`, 256, 256);
  return [signs, labels, await woodTexture('oak', { size: 128, marks: false }), await brickTexture(PALETTE.clay, { size: 128, rows: 6 })];
}

export default async function make(row) {
  const arena = row.short.includes('-08-'), variantB = row.short.includes('-b-');
  const source = sourceComponents(row.short), textures = await bundleTextures(), materials = [], ids = new Map();
  function material(name, color, texture) {
    const key = name + '/' + (texture ?? '');
    if (!ids.has(key)) { ids.set(key, materials.length); materials.push({ name, color, ...(texture !== undefined ? { texture } : {}) }); }
    return ids.get(key);
  }
  const matte = (name, color) => material(name, linear(color));
  const M = {
    ivory: matte('ivory window joinery', PALETTE.ivory), metal: matte('painted charcoal metal', PALETTE.charcoal),
    accent: matte('variant accent', arena ? (variantB ? PALETTE.clay : PALETTE.teal) : (variantB ? PALETTE.teal : PALETTE.navy)),
    green: matte('sage foliage', PALETTE.sage), green2: matte('teal foliage', PALETTE.teal),
    pot: matte('terracotta pots', PALETTE.clay), butter: matte('warm doorway light', PALETTE.butter),
    peach: matte('book and flower accent', PALETTE.peach), navy: matte('navy equipment', PALETTE.navy),
    wood: material('oak bench slats', [1, 1, 1, 1], 2), brick: material('clay brick plinth', [1, 1, 1, 1], 3),
    sign: material('shared Korean name atlas', [1, 1, 1, 1], 0), label: material('shared neighborhood label atlas', [1, 1, 1, 1], 1),
  };
  const mainWall = matte('variant flat render', arena ? (variantB ? PALETTE.peach : PALETTE.cream) : (variantB ? PALETTE.butter : PALETTE.mint));
  const roof = arena && !variantB ? material('catalog blue-grey barrel roof', [0.1221, 0.1779, 0.2016, 1]) :
    matte('original-form roof', variantB ? PALETTE.navy : PALETTE.clay);
  const ex = row.entrance.x, ez = row.entrance.z;
  // Replace only the generic circular sign emblem, retaining its original supporting signboard.
  const oldEmblem = c => c.sourceMaterial === 2 && c.min[1] > (arena ? 2.4 : 1.9) &&
    c.min[0] > ex - 0.3 && c.max[0] < ex + 0.3 && c.min[2] > ez - 0.08;
  importSource(source, c => {
    const [r, g] = c.color, width = c.max[0] - c.min[0], height = c.max[1] - c.min[1], depth = c.max[2] - c.min[2];
    if (close(r, 0.1221) || close(r, 0.1179)) return roof;
    if ((close(r, 0.8632) || close(r, 0.9473)) && width > 3 && depth > 2 && height > 2) return mainWall;
    if (close(r, 0.2831)) return M.accent;
    if (close(r, 0.6172)) return M.wood;
    if (close(r, 0.6584)) return M.metal;
    if (close(r, 0.1384) && height > 1) return M.accent;
    return material('catalog ' + c.color.map(v => v.toFixed(4)).join(','), c.color);
  }, oldEmblem);

  function atlas(mat, x, y, z, w, h, uv, facing = '+z') {
    const part = decal(mat, x, y, z, w, h, facing);
    part.uvs = part.uvs.map((v, i) => uv[i % 2] + v * uv[2 + i % 2]);
    return part;
  }
  const label = (x, y, z, w, h, uv, facing = '+z') => atlas(M.label, x, y, z, w, h, uv, facing);
  function plant(x, z, size = 1, floor = 0) {
    cylinder(M.pot, x, floor + 0.14 * size, z, 0.17 * size, 0.28 * size, { seg: 8, res: 10 });
    cylinder(M.ivory, x, floor + 0.27 * size, z, 0.18 * size, 0.035 * size, { seg: 8, res: 10 });
    for (const [dx, dy, dz] of [[0, 0.46, 0], [-0.13, 0.4, 0.03], [0.12, 0.38, -0.04]]) {
      const p = box(dx > 0 ? M.green2 : M.green, x + dx * size, floor + dy * size, z + dz * size, 0.24 * size, 0.28 * size, 0.22 * size);
      transform(p, { rotZ: dx * 150, about: [x + dx * size, floor + dy * size, z + dz * size] });
    }
  }
  function bench(x, z, width = 1.25) {
    for (const dx of [-width * 0.34, width * 0.34]) {
      box(M.metal, x + dx, 0.22, z, 0.055, 0.44, 0.38);
      box(M.metal, x + dx, 0.57, z - 0.16, 0.045, 0.64, 0.045);
    }
    for (let i = 0; i < 3; i++) box(M.wood, x, 0.45, z - 0.14 + i * 0.14, width, 0.055, 0.12, { uv: 0.8 });
    for (const y of [0.67, 0.83]) box(M.wood, x, y, z - 0.16, width, 0.12, 0.045, { uv: 0.8 });
  }
  function bin(x, z, color = M.accent) {
    roundedBox(color, x, 0.29, z, 0.35, 0.58, 0.33, 0.025, { seg: 1, res: 10 });
    box(M.metal, x, 0.60, z, 0.38, 0.06, 0.35);
    box(M.metal, x, 0.46, z + 0.171, 0.19, 0.045, 0.015);
  }
  function ac(x, y, z, facing = '+z') {
    const start = [];
    // Construct on +z, then rotate as a group for a side or rear wall.
    function localBox(mat, a, b, c, w, h, d) { const p = box(mat, a, b, c * 0.5, w, h, d * 0.5); start.push(p); return p; }
    localBox(M.ivory, 0, 0, 0.19, 0.74, 0.46, 0.38);
    for (const dx of [-0.27, 0.27]) localBox(M.metal, dx, -0.27, 0.19, 0.045, 0.09, 0.42);
    start.push(cylinder(M.metal, -0.13, 0, 0.197, 0.15, 0.01, { axis: 'z', seg: 12, res: 10 }));
    for (const y of [-0.10, 0, 0.10]) localBox(M.ivory, -0.13, y, 0.411, 0.28, 0.018, 0.018);
    for (const y of [-0.12, -0.04, 0.04, 0.12]) localBox(M.metal, 0.23, y, 0.389, 0.16, 0.015, 0.02);
    const angle = facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
    for (const p of start) transform(p, { rotY: angle, move: [x, y, z] });
  }
  function backDoor(x, wallZ, y = 0.18) {
    box(M.ivory, x, y + 0.76, wallZ - 0.025, 0.88, 1.52, 0.06);
    box(M.accent, x, y + 0.71, wallZ - 0.065, 0.72, 1.42, 0.04);
    box(M.metal, x - 0.24, y + 0.73, wallZ - 0.095, 0.035, 0.18, 0.025);
    box(M.ivory, x, 0.09, wallZ - 0.065, 0.94, 0.18, 0.13);
    box(M.metal, x, 1.92, wallZ - 0.07, 1.01, 0.065, 0.14);
  }
  function drain(x, z, top, facing = '+z') {
    cylinder(M.accent, x, (top + 0.13) / 2, z, 0.035, top - 0.13, { seg: 8, res: 10 });
    for (const y of [0.5, top * 0.6, top - 0.15]) {
      box(M.metal, x, y, z, facing.includes('x') ? 0.09 : 0.11, 0.035, facing.includes('x') ? 0.11 : 0.09);
    }
  }

  // Small interior silhouettes sit inside the existing joinery, in front of the opaque source pane.
  for (const c of source.filter(c => close(c.color[0], 0.3467))) {
    const [cx, cy, cz] = c.min.map((v, i) => (v + c.max[i]) / 2);
    const dx = c.max[0] - c.min[0], dy = c.max[1] - c.min[1], dz = c.max[2] - c.min[2];
    const side = dx < dz, facing = side ? (cx > 0 ? '+x' : '-x') : (cz > 0 ? '+z' : '-z');
    const width = side ? dz : dx, face = side ? (cx > 0 ? c.max[0] + 0.006 : c.min[0] - 0.006) : (cz > 0 ? c.max[2] + 0.006 : c.min[2] - 0.006);
    function detail(mat, u, v, w, h) {
      return side ? decal(mat, face, cy + v, cz + u, w, h, facing) : decal(mat, cx + u, cy + v, face, w, h, facing);
    }
    detail(M.ivory, -width * 0.39, dy * 0.07, width * 0.13, dy * 0.84);
    detail(M.ivory, width * 0.39, dy * 0.07, width * 0.13, dy * 0.84);
    detail(M.wood, 0, -dy * 0.35, width * 0.59, 0.035);
    detail(M.peach, -width * 0.16, -dy * 0.22, width * 0.10, dy * 0.22);
    detail(M.navy, -width * 0.04, -dy * 0.24, width * 0.08, dy * 0.18);
  }

  // A Korean sign occupies the original sign's position, clear of the preserved canopy.
  const signY = arena ? 2.81 : 2.43, signW = arena ? (variantB ? 3.9 : 3.5) : 1.8, signH = arena ? 0.51 : 0.31;
  box(M.ivory, ex, signY, ez - 0.05, signW + 0.10, signH + 0.08, 0.13);
  atlas(M.sign, ex, signY, ez + 0.021, signW, signH, [0, arena ? 0 : 0.5, 1, 0.5]);
  const wallFront = arena ? ez - 0.20 : ez - 0.14;
  box(M.metal, ex - 0.58, 1.66, wallFront + 0.045, 0.14, 0.22, 0.12);
  box(M.butter, ex - 0.58, 1.66, wallFront + 0.111, 0.105, 0.15, 0.023);
  box(M.metal, ex - 0.58, 1.80, wallFront + 0.06, 0.19, 0.045, 0.17);
  box(M.ivory, ex + 0.57, 1.49, wallFront + 0.01, 0.32, 0.175, 0.02);
  label(ex + 0.57, 1.49, wallFront + 0.024, 0.29, 0.145, [arena ? 0 : 0.5, 0, 0.5, 0.25]);
  label(ex, 1.25, ez - 0.026, 0.30, 0.15, [0, 0.25, 0.5, 0.25]);
  // Small mailbox touches the wall, alongside the entry frame.
  box(M.accent, ex + 0.60, 0.85, wallFront + 0.095, 0.23, 0.27, 0.18);
  box(M.metal, ex + 0.60, 0.91, wallFront + 0.19, 0.16, 0.025, 0.015);

  // Stripe the original full-depth canopy without changing its shape or thickness.
  const canopy = source.find(c => close(c.color[0], 0.2831));
  if (canopy) {
    const min = canopy.min, max = canopy.max, span = max[0] - min[0];
    const n = Math.round(span / 0.34);
    for (let i = 0; i < n; i += 2) {
      const width = span / n * 0.72, x = min[0] + span / n * (i + 0.5);
      decal(M.ivory, x, max[1] + 0.006, (min[2] + max[2]) / 2 - 0.006, width, max[2] - min[2] - 0.012, 'up');
    }
  }

  const body = source.find(c => c.max[0] - c.min[0] > 3 && c.max[1] - c.min[1] > 2 && c.max[2] - c.min[2] > 2);
  const left = body.min[0], right = body.max[0], back = body.min[2], front = body.max[2], eave = body.max[1];
  drain(left + 0.10, front + 0.045, eave - 0.07);
  drain(right - 0.10, back - 0.045, eave - 0.07, '-z');
  ac(right * 0.51, arena ? 2.83 : 2.22, arena ? front : back, arena ? '+z' : '-z');
  if (arena) {
    // A low brick skirt and bonded pilasters enrich the long stable walls.
    for (const x of [left, right]) {
      box(M.brick, x + (x > 0 ? 0.015 : -0.015), 0.36, (back + front) / 2, 0.04, 0.35, front - back, { uv: 1.5 });
      for (let i = 1; i < 4; i++) box(M.ivory, x + (x > 0 ? 0.027 : -0.027), (eave + 0.55) / 2, back + (front - back) * i / 4, 0.055, eave - 0.55, 0.11);
    }
    box(M.brick, (left + right) / 2, 0.36, back - 0.02, right - left, 0.35, 0.04, { uv: 1.5 });
    backDoor((left + right) / 2, back);
    const lobby = source.find(c => close(c.color[0], 0.9473) && c.max[0] - c.min[0] > 4 && c.max[1] - c.min[1] > 2 && c.max[1] < 2.4);
    const l = lobby.min[0], r = lobby.max[0], z = ez + 0.08;
    plant(l + 0.31, z, 1.05);
    plant(r - 0.28, z, variantB ? 1.12 : 0.85);
    bench(variantB ? 3.65 : -3.85, front + 0.40, variantB ? 1.65 : 1.4);
    bin(variantB ? 5.05 : 3.15, front + 0.40);
    bin(variantB ? 4.61 : 3.60, front + 0.40, M.navy);
    // Stable-use notice board, fastened to the entrance annex.
    box(M.wood, variantB ? 3.25 : 3.55, 1.35, front + 0.025, 0.50, 0.72, 0.08);
    label(variantB ? 3.25 : 3.55, 1.35, front + 0.071, 0.44, 0.65, [0, 0.5, 0.5, 0.5]);
    // Wall-mounted high extraction vents; no added volume above either original roof.
    for (const x of [left + 1.2, right - 1.2]) {
      box(M.ivory, x, eave - 0.49, back - 0.035, 0.66, 0.43, 0.075);
      for (let i = 0; i < 4; i++) box(M.metal, x, eave - 0.63 + i * 0.085, back - 0.08, 0.52, 0.027, 0.025);
    }
    // Stable identity remains visible from the street along the long elevation.
    const bannerZ = (front + back) / 2, bannerY = eave - 0.33;
    box(M.ivory, right + 0.04, bannerY, bannerZ, 0.08, 0.40, 2.75);
    atlas(M.sign, right + 0.086, bannerY, bannerZ, 2.65, 0.32, [0, 0, 1, 0.5], '+x');
    // Two solid treads form a mounting block beside, and clear of, the entry steps.
    box(M.wood, ex - 0.76, 0.06, ez + 0.20, 0.45, 0.12, 0.34, { uv: 0.7 });
    box(M.accent, ex - 0.86, 0.20, ez + 0.20, 0.25, 0.16, 0.34);
    box(M.ivory, ex - 0.86, 0.285, ez + 0.20, 0.25, 0.01, 0.34);
  } else {
    plant(-1.88, ez + 0.43, variantB ? 1.1 : 0.92);
    plant(2.19, front + 0.37, variantB ? 0.86 : 1.05);
    bench(1.25, front + 0.38, 1.17);
    bin(2.19, front + 0.78);
    // A small return cabinet and archery target identify the building's use.
    box(M.accent, -1.00, 0.34, ez + 0.34, 0.40, 0.68, 0.39);
    box(M.ivory, -1.00, 0.61, ez + 0.548, 0.29, 0.08, 0.025);
    label(-1.00, 0.39, ez + 0.544, 0.33, 0.17, [0.5, 0.25, 0.5, 0.25]);
    // Equipment notice is mounted between the rear windows, away from the roof silhouette.
    box(M.wood, 0, 1.30, back - 0.035, 0.65, 0.94, 0.07);
    label(0, 1.30, back - 0.077, 0.57, 0.84, [0.5, 0.5, 0.5, 0.5], '-z');
    if (variantB) {
      // Keep the source's 5.2 m rooftop equipment and parapet unchanged.
      box(M.ivory, -0.98, 4.65, -0.96, 0.80, 0.08, 0.64);
      cylinder(M.accent, -0.98, 4.85, -0.96, 0.27, 0.34, { seg: 12, res: 10 });
      cylinder(M.ivory, -0.98, 5.04, -0.96, 0.29, 0.06, { seg: 12, res: 10 });
      box(M.metal, -0.98, 4.87, -0.96, 0.56, 0.035, 0.035);
    }
    // Thin storey string courses follow the existing two-/three-storey proportions.
    for (const y of variantB ? [1.71, 3.15] : [1.76]) {
      box(M.ivory, (left + right) / 2, y, front + 0.027, right - left, 0.055, 0.055);
      box(M.ivory, right + 0.027, y, (front + back) / 2, 0.055, 0.055, front - back);
      box(M.ivory, left - 0.027, y, (front + back) / 2, 0.055, 0.055, front - back);
    }
    // A mounted, five-colour archery target sits between the original window rows.
    const targetY = variantB ? 1.89 : 1.84, targetZ = (front + back) / 2;
    const targetColors = [M.ivory, M.metal, matte('target sky blue', PALETTE.sky), M.pot, M.butter];
    for (let i = 0; i < 5; i++) cylinder(targetColors[i], right + 0.018 + i * 0.014, targetY, targetZ,
      [0.30, 0.245, 0.19, 0.13, 0.065][i], i === 0 ? 0.036 : 0.014,
      { axis: 'x', seg: 16, res: 10 });
    if (variantB) {
      // B has a sheltered arrow stand and upper-front window boxes.
      const ax = -1.45, az = front + 0.67;
      cylinder(M.wood, ax, 0.17, az, 0.13, 0.34, { seg: 8, res: 10 });
      for (let i = 0; i < 4; i++) {
        const x = ax - 0.07 + i * 0.045;
        cylinder(M.metal, x, 0.59, az, 0.009, 0.60, { seg: 6, res: 10 });
        box(i % 2 ? M.butter : M.peach, x, 0.86, az, 0.025, 0.09, 0.045);
      }
      for (const x of [-1.424, 1.424]) {
        box(M.accent, x, 3.34, front + 0.08, 0.68, 0.14, 0.16);
        for (let i = 0; i < 3; i++) {
          box(M.green, x - 0.22 + i * 0.22, 3.45, front + 0.09, 0.18, 0.09, 0.12);
          box(M.peach, x - 0.22 + i * 0.22, 3.50, front + 0.09, 0.07, 0.04, 0.07);
        }
      }
    } else {
      // A's flower boxes occupy the clear side-wall strips below the second storey.
      for (const z of [-1.277, 0.527]) {
        box(M.accent, right + 0.09, 1.91, z, 0.18, 0.13, 0.65);
        for (let i = 0; i < 3; i++) {
          box(M.green, right + 0.09, 2.015, z - 0.21 + i * 0.21, 0.12, 0.08, 0.18);
          box(M.butter, right + 0.09, 2.06, z - 0.21 + i * 0.21, 0.07, 0.025, 0.07);
        }
      }
    }
  }
  return { materials, textures, bake: { strength: 0.15 } };
}
