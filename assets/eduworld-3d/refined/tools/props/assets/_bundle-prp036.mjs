// prp036: examination couches and cantilever overbed tables.
// Preserve each catalog variant's original front, support layout and dimensions.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const M = { wood: 0, vinyl: 1, cloth: 2, frame: 3, steel: 4, rubber: 5, welt: 6, ink: 7, print: 8, accent: 9 };
// glTF factors are linear, while the shared palette is explicitly sRGB.
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const col = a => [...a.map(v => linear(v / 255)), 1];
const hex = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
const little = { seg: 1, res: 4, uv: 0.6 };
const medium = { seg: 1, res: 0.28, uv: 0.8 };
const round = (m, x, y, z, w, h, d, r = 0.004, opt = little) => roundedBox(m, x, y, z, w, h, d, r, opt);
const tube = (m, x, y, z, r, length, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, length, { axis, seg, res: 4, uv: 0.3 });

// A compact, closed rounded rim: useful for a molded table edge and stitched hems.
function rim(m, x, y, z, w, d, r, band, height = 0.0015) {
  const path = (width, depth, rad) => {
    const out = [];
    for (const [cx, cz, start] of [[width / 2 - rad, depth / 2 - rad, 0], [-width / 2 + rad, depth / 2 - rad, 90], [-width / 2 + rad, -depth / 2 + rad, 180], [width / 2 - rad, -depth / 2 + rad, 270]]) {
      for (let j = 0; j <= 3; j++) {
        const a = (start + j * 30) * Math.PI / 180;
        out.push([x + cx + Math.cos(a) * rad, z + cz + Math.sin(a) * rad]);
      }
    }
    return out;
  };
  const outer = path(w, d, r), inner = path(w - 2 * band, d - 2 * band, Math.max(0.001, r - band));
  const positions = [], normals = [], uvs = [], indices = [];
  const quad = (ps, ns) => {
    const b = positions.length / 3;
    positions.push(...ps.flat()); normals.push(...ns.flat()); uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length, a = outer[i], b = outer[j], c = inner[j], e = inner[i];
    quad([[a[0], y, a[1]], [e[0], y, e[1]], [c[0], y, c[1]], [b[0], y, b[1]]], Array(4).fill([0, 1, 0]));
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = [dz / len, 0, -dx / len];
    quad([[a[0], y - height, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y - height, b[1]]], Array(4).fill(n));
    quad([[e[0], y, e[1]], [e[0], y - height, e[1]], [c[0], y - height, c[1]], [c[0], y, c[1]]], Array(4).fill(n.map(v => -v)));
  }
  const part = { material: m, positions, normals, uvs, indices, box: { min: [x - w / 2, y - height, z - d / 2], max: [x + w / 2, y, z + d / 2] } };
  allParts().push(part);
  return part;
}

// Every printed detail shares the same 512px atlas, including Korean lettering.
function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), c = tile % 4, r = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (c + 0.006 + p.uvs[i] * 0.988) / 4;
    p.uvs[i + 1] = (r + 0.006 + p.uvs[i + 1] * 0.988) / 4;
  }
  return p;
}

async function atlasTexture() {
  const bg = hex(P.ivory), ink = hex(P.navy), teal = hex(P.teal), soft = hex(P.mint), blush = hex(P.blush), sand = hex(P.sand);
  const tiles = [];
  const tile = (id, content, color = bg) => tiles.push(`<g transform="translate(${id % 4 * 128} ${Math.floor(id / 4) * 128})"><rect width="128" height="128" fill="${color}"/>${content}</g>`);
  const text = (s, y, size = 18, color = ink) => `<text x="64" y="${y}" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="${size}" fill="${color}">${s}</text>`;
  const cross = `<path d="M53 12h22v17h17v22H75v17H53V51H36V29h17z" fill="${teal}"/>`;
  tile(0, cross + text('안심 진료', 92, 23) + text('보건실 01', 116, 15));
  tile(1, text('건강 확인', 25, 23) + `<path d="M15 39h98M15 65h98M15 91h98M15 117h98M42 39v78" fill="none" stroke="${sand}" stroke-width="2"/>` + text('체온  맥박', 58, 13) + `<path d="M20 78l6 6 10-13m-16 35 6 6 10-13M54 80h43m-43 26h32" fill="none" stroke="${teal}" stroke-width="3"/>`);
  tile(2, text('높이 조절', 29, 21) + `<path d="M26 73l17-21 17 21H49v24H37V73zm45 4h12V53h12v24h11L89 98z" fill="${teal}"/>` + text('천천히', 119, 17));
  tile(3, text('깨끗이', 29, 23) + cross.replace('M53 12h22v17h17v22H75v17H53V51H36V29h17z', 'M54 42h20v15h15v20H74v15H54V77H39V57h15z') + text('사용해요', 120, 22));
  tile(4, `<path d="M34 8v112" stroke="${ink}" stroke-width="2"/>` + Array.from({ length: 21 }, (_, i) => `<path d="M34 ${12 + i * 5.1}h${i % 5 === 0 ? 29 : 15}" stroke="${ink}" stroke-width="2"/>`).join('') + [90, 80, 70, 60].map((n, i) => `<text x="77" y="${22 + i * 31}" font-family="sans-serif" font-size="18" fill="${ink}">${n}</text>`).join(''));
  tile(5, `<rect x="7" y="7" width="114" height="114" rx="12" fill="none" stroke="${teal}" stroke-width="3"/>` + text('잠금', 39, 25) + `<rect x="46" y="69" width="36" height="30" rx="5" fill="${teal}"/><path d="M51 69V56a13 13 0 0126 0v13" fill="none" stroke="${teal}" stroke-width="6"/>`);
  tile(6, text('보건실', 42, 26) + text('01', 98, 51, teal));
  tile(7, `<rect x="9" y="9" width="110" height="110" rx="18" fill="none" stroke="${teal}" stroke-width="3" stroke-dasharray="3 4"/>` + text('편히 쉬어요', 71, 19));
  tile(8, Array.from({ length: 6 }, (_, i) => `<path d="M8 ${14 + i * 20}h112" stroke="${sand}" stroke-width="2" stroke-dasharray="5 5"/>`).join(''));
  tile(9, `<path d="M28 20v86M63 20v86M98 20v86" stroke="${teal}" stroke-width="5"/><path d="M35 20v86M70 20v86M105 20v86" stroke="${blush}" stroke-width="2"/>`, hex(P.cream));
  tile(10, text('소독 완료', 54, 24) + text('감사합니다', 90, 18) + `<path d="M20 110h88" stroke="${teal}" stroke-width="3"/>`);
  tile(11, `<path d="M15 89h98M29 80V51h70v29M43 51V36h42v15" fill="none" stroke="${teal}" stroke-width="6"/>` + text('브레이크', 116, 18));
  tile(12, cross + text('안심 진료', 92, 23) + text('보건실 02', 116, 15));
  tile(13, cross + text('안심 진료', 92, 23) + text('보건실 03', 116, 15));
  tile(14, text('보건실', 42, 26) + text('02', 98, 51, teal));
  tile(15, text('보건실', 42, 26) + text('03', 98, 51, teal));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles.join('')}</svg>`, 512, 512);
}

async function surfaces(kind, variant) {
  const accent = [P.sky, P.sage, P.blush][variant - 1];
  const wood = [WOODS.oak, WOODS.oak, WOODS.pine][variant - 1].base;
  const woodTint = wood.map((v, i) => Math.min(1, linear(v / 255) / linear(WOODS.birch.base[i] / 255)));
  return {
    materials: [
      { name: 'Satin birch and timber grain', texture: 0, color: [...woodTint, 1] },
      { name: 'Wipe-clean ivory upholstery', texture: 1 },
      { name: 'Woven variant linen', texture: 2, color: col(accent) },
      { name: 'Teal powder coated mechanism', texture: 3 },
      { name: 'Brushed metal fasteners', texture: 4 },
      { name: 'Rubber feet and caster treads', color: col(P.charcoal) },
      { name: 'Ivory edge piping', color: col(P.cream) },
      { name: 'Navy mechanism recesses', color: col(P.navy) },
      { name: 'Shared Korean care labels', texture: 5 },
      { name: 'Variant protective trim', color: col(accent) },
    ],
    textures: [
      await woodTexture('birch', { size: 128, seed: 36, marks: true }),
      await paintTexture(P.ivory, { size: 128, seed: 136, chips: 1 }),
      await fabricTexture(P.white, { size: 128, seed: 236 }),
      await paintTexture(P.teal, { size: 128, seed: 336, chips: 0.997, under: P.mint }),
      await metalTexture(P.steel, { size: 64, seed: 436 }),
      await atlasTexture(),
    ],
    bake: { strength: kind === 'couch' ? 0.44 : 0.40, far: 0.24 },
  };
}

function bolt(x, y, z, axis = 'z', sign = 1) {
  tube(M.steel, x, y, z, 0.008, 0.003, axis, 8);
  if (axis === 'z') box(M.ink, x, y, z + sign * 0.0016, 0.008, 0.0015, 0.0005);
  else box(M.ink, x + sign * 0.0016, y, z, 0.0005, 0.0015, 0.008);
}

function couch({ w: W, d: D, h: H }, v) {
  const sx = W / 0.78, sz = D / 1.9, lx = (v === 1 ? 0.32 : v === 2 ? 0.31 : 0.30) * sx;
  const footZ = D / 2 - 0.07 * sz, frameZ = D / 2 - 0.006;
  // All three original bases: four legs, braced four legs, or two long slab legs.
  if (v === 3) {
    for (const sign of [-1, 1]) {
      round(M.wood, sign * lx, 0.2125, 0, 0.055 * sx, 0.405, D - 0.08 * sz, 0.010, medium);
      round(M.rubber, sign * lx, 0.009, 0, 0.058 * sx, 0.018, D - 0.09 * sz, 0.005, medium);
      round(M.wood, sign * lx, 0.055, 0, 0.060 * sx, 0.028, D - 0.08 * sz, 0.004, medium);
    }
    round(M.wood, 0, 0.2584, -D * 0.38, 2 * lx, 0.065, 0.039, 0.006, medium);
  } else {
    for (const sign of [-1, 1]) for (const end of [-1, 1]) {
      round(M.wood, sign * lx, 0.215, end * footZ, 0.045 * sx, 0.395, 0.045 * sz, 0.006, medium);
      round(M.rubber, sign * lx, 0.014, end * footZ, 0.049 * sx, 0.028, 0.049 * sz, 0.005);
    }
    if (v === 2) {
      for (const sign of [-1, 1]) round(M.wood, sign * lx, 0.13, 0, 0.045 * sx, 0.035, D - 0.10, 0.006, medium);
      round(M.wood, 0, 0.2584, -D * 0.33, 2 * lx, 0.055, 0.042, 0.006, medium);
    }
  }
  round(M.wood, 0, 0.45, 0, W - 0.012, 0.10, D - 0.012, 0.018, { seg: 2, res: 0.34, uv: 1.2 });
  // Small corner protectors define the exact original footprint.
  for (const sign of [-1, 1]) for (const end of [-1, 1]) round(M.accent, sign * (W / 2 - 0.028), 0.451, end * (D / 2 - 0.028), 0.056, 0.087, 0.056, 0.012);
  const mattressW = W - 0.04 * sx, mattressD = D - 0.04 * sz;
  round(M.welt, 0, 0.501, 0, mattressW + 0.004, 0.024, mattressD + 0.004, 0.011, medium);
  round(M.vinyl, 0, 0.548, 0, mattressW, 0.124, mattressD, 0.029, { seg: 2, res: 0.29, uv: 0.7 });
  // Head stays at -z. The pillow, rather than added decoration, defines catalog H.
  const pw = 0.70 * W, pd = 0.18421 * D, pz = -D * 0.35;
  round(M.welt, 0, H - 0.070, pz, pw, 0.010, pd, 0.005, medium);
  round(M.cloth, 0, H - 0.033, pz, pw - 0.006, 0.066, pd - 0.006, 0.022, { seg: 2, res: 0.3, uv: 0.18 });
  round(M.welt, pw / 2 - 0.022, H - 0.055, pz + pd / 2 - 0.018, 0.029, 0.002, 0.032, 0.0009);
  // A wipeable paper roll is tucked beneath the original head end, on real hangers.
  const rollZ = -D * 0.40;
  tube(M.steel, 0, 0.340, rollZ, 0.010, W * 0.70, 'x', 8);
  tube(M.vinyl, 0, 0.340, rollZ, 0.039, W * 0.62, 'x', 12);
  for (const sign of [-1, 1]) {
    round(M.frame, sign * W * 0.338, 0.377, rollZ, 0.018, 0.088, 0.028, 0.005);
    tube(M.accent, sign * W * 0.327, 0.340, rollZ, 0.015, 0.012, 'x', 8);
    bolt(sign * lx, 0.448, -frameZ - 0.0017, 'z', -1);
  }
  // A neat, folded textile at the foot; the surface remains usable for lying down.
  const bw = W * 0.84, bd = D * 0.235, bz = D * 0.29;
  round(M.cloth, 0, 0.617, bz, bw, 0.014, bd, 0.006, medium);
  round(M.cloth, 0, 0.627, bz - 0.007, bw - 0.014, 0.010, bd - 0.014, 0.004, medium);
  rim(M.welt, 0, 0.6324, bz - 0.007, bw - 0.033, bd - 0.033, 0.014, 0.0018, 0.001);
  for (const s of [-1, 1]) {
    round(M.welt, 0, 0.6324, bz + s * bd * 0.29, bw - 0.030, 0.0012, 0.009, 0.0005);
    round(M.frame, 0, 0.6325, bz + s * bd * 0.35, bw - 0.030, 0.001, 0.003, 0.0004);
  }
  // Real screw heads, a front number badge, and a hanging health-chart pocket.
  for (const sign of [-1, 1]) bolt(sign * lx, 0.448, frameZ + 0.0017);
  round(M.vinyl, 0, 0.45, frameZ + 0.0007, 0.18, 0.072, 0.004, 0.009);
  sticker(v === 1 ? 0 : v === 2 ? 12 : 13, 0, 0.45, frameZ + 0.0029, 0.169, 0.064);
  const cx = W / 2 - 0.010, cz = D * 0.15;
  for (const dz of [-0.062, 0.062]) round(M.steel, cx - 0.013, 0.368, cz + dz, 0.013, 0.13, 0.012, 0.003);
  round(M.frame, cx - 0.005, 0.329, cz, 0.013, 0.139, 0.18, 0.005);
  sticker(1, cx + 0.0018, 0.337, cz, 0.152, 0.112, '+x');
  round(M.frame, cx + 0.001, 0.274, cz, 0.018, 0.026, 0.188, 0.004);
  round(M.steel, cx + 0.001, 0.397, cz, 0.016, 0.013, 0.058, 0.003);
}

function caster(x, z, R, sx) {
  tube(M.rubber, x, R, z, R, 0.027 * sx, 'x', 12);
  tube(M.steel, x, R, z, R * 0.46, 0.029 * sx, 'x', 10);
  tube(M.frame, x, R, z, R * 0.20, 0.031 * sx, 'x', 8);
  for (const sign of [-1, 1]) box(M.frame, x + sign * 0.019 * sx, R + 0.022, z, 0.008 * sx, 0.046, 0.025);
  round(M.frame, x, 2 * R + 0.011, z, 0.047 * sx, 0.014, 0.034, 0.005);
}

function overbed({ w: W, d: D, h: H }, v) {
  const sx = W / 0.95, sz = D / 0.57, topD = 0.55 * sz;
  const px = -0.4 * sx, legW = 0.065 * sx, legD = 0.065 * sz;
  const R = 0.035 * sz, rz = D / 2 - R;
  // Original two parallel runners, four castors, and the left cantilever column.
  for (const end of [-1, 1]) {
    round(M.frame, -0.015 * sx, 0.071, end * rz, 0.83 * sx, 0.035, 0.040 * sz, 0.010, medium);
    for (const x of [px, 0.36 * sx]) caster(x, end * rz, R, sx);
    round(M.accent, 0.392 * sx, 0.071, end * rz, 0.026 * sx, 0.037, 0.044 * sz, 0.009);
  }
  round(M.frame, px, 0.087, 0, 0.058 * sx, 0.041, 2 * rz, 0.008, medium);
  round(M.frame, px, 0.365, 0, legW, 0.57, legD, 0.008, medium);
  round(M.steel, px, 0.751, 0, legW * 0.73, 0.278, legD * 0.73, 0.005, medium);
  round(M.accent, px, 0.625, 0, legW + 0.014, 0.054, legD + 0.014, 0.009);
  // The original front-facing release handle and the additional variant clamps.
  const front = legD / 2;
  round(M.frame, px, 0.654, front + 0.014, 0.101 * sx, 0.074, 0.026, 0.006);
  round(M.accent, px, 0.663, front + 0.030, 0.072 * sx, 0.031, 0.014, 0.005);
  sticker(2, px, 0.654, front + 0.0373, 0.061 * sx, 0.060);
  sticker(4, px, 0.755, legD * 0.365 + 0.0003, legW * 0.60, 0.192);
  // A small side locking dial and rear inspection badge finish the mechanism.
  const dialX = px + legW / 2 + 0.007;
  tube(M.accent, dialX, 0.568, 0.010, 0.020, 0.015, 'x', 12);
  box(M.ink, dialX + 0.0077, 0.568, 0.010, 0.0005, 0.003, 0.019);
  sticker(5, px, 0.535, -legD / 2 - 0.0004, 0.044, 0.059, '-z');
  if (v > 1) {
    for (const y of v === 3 ? [0.3233, 0.4733] : [0.3233]) {
      round(M.frame, px, y, 0.0534 * sz, 0.11 * sx, 0.057, 0.033 * sz, 0.006);
      bolt(px, y, 0.071 * sz);
    }
  }
  // Under-top bracket joins the narrow column to the tabletop.
  round(M.frame, -0.18 * sx, H - 0.078, 0, 0.48 * sx, 0.037, 0.10 * sz, 0.009, medium);
  for (const z of [-0.10, 0.10]) round(M.steel, px, H - 0.063, z * sz, 0.12 * sx, 0.012, 0.040, 0.004);
  // Rounded timber band and a slightly recessed wipe-clean laminate inset.
  round(M.wood, 0, H - 0.034, 0, W, 0.058, topD, 0.025, { seg: 2, res: 0.29, uv: 1.2 });
  rim(M.wood, 0, H, 0, W, topD, 0.030, 0.015, 0.008);
  rim(M.accent, 0, H - 0.001, 0, W - 0.027, topD - 0.027, 0.020, 0.004, 0.003);
  round(M.vinyl, 0, H - 0.005, 0, W - 0.030, 0.006, topD - 0.030, 0.018, { seg: 1, res: 0.32, uv: 0.6 });
  // A low, built-in pencil well keeps all details within the original height.
  const gx = W * 0.13, gz = -topD / 2 + 0.058;
  round(M.ink, gx, H - 0.005, gz, 0.242 * sx, 0.007, 0.023, 0.008);
  tube(M.accent, gx - 0.018, H - 0.004, gz, 0.0032, 0.165 * sx, 'x', 8);
  tube(M.steel, gx + 0.067 * sx, H - 0.004, gz, 0.0033, 0.012, 'x', 8);
  sticker(3, W / 2 - 0.091, H - 0.0015, topD / 2 - 0.068, 0.105, 0.072, 'up');
  // A paper health-check card sits within the shallow laminate recess.
  const cardX = -W * 0.23, cardZ = topD * 0.14;
  round(M.welt, cardX, H - 0.00165, cardZ, 0.148, 0.0006, 0.119, 0.0002);
  sticker(1, cardX, H - 0.0013, cardZ, 0.142, 0.112, 'up');
  // An under-edge handgrip lets a caregiver roll the table without a new support.
  const hx = W * 0.24, hz = topD / 2 - 0.038;
  for (const sign of [-1, 1]) round(M.frame, hx + sign * 0.078 * sx, H - 0.076, hz, 0.018, 0.037, 0.020, 0.005);
  tube(M.frame, hx, H - 0.092, hz, 0.010, 0.175 * sx, 'x', 10);
  tube(M.accent, hx, H - 0.092, hz, 0.0108, 0.101 * sx, 'x', 10);
  // Small column inspection sticker and a tactile front caster brake.
  sticker(v === 1 ? 6 : v === 2 ? 14 : 15, px, 0.447, front + 0.0004, 0.044, 0.073);
  const brakeX = 0.36 * sx, brakeZ = rz - 0.030;
  round(M.accent, brakeX, 0.082, brakeZ, 0.048, 0.010, 0.043, 0.004);
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const kind = row.short.includes('examination-couch') ? 'couch' : 'table';
  if (kind === 'couch') couch(row, variant); else overbed(row, variant);
  return surfaces(kind, variant);
}
