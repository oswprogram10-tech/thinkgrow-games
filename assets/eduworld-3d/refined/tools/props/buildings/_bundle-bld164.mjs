// Bundle 164: the measured hipped-roof cake shop and two shops with a rooftop gable.
// All three share the same six texture images. Main walls and glass keep flat colours.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

const P = PALETTE;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const dark = (a, k) => a.map(v => v * k);
const linear = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
const rgba = c => [...linear(c), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const ink = hex(dark(P.teal, 0.58)), milk = hex(P.cream), berry = hex(mix(P.clay, P.navy, 0.48));
const GLASS = [159, 207, 197];
const ROOF = mix(mix(P.navy, P.charcoal, 0.34), P.teal, 0.2);
const FACES = {
  '+z': { nx: 0, nz: 1, rx: 1, rz: 0 }, '-z': { nx: 0, nz: -1, rx: -1, rz: 0 },
  '+x': { nx: 1, nz: 0, rx: 0, rz: -1 }, '-x': { nx: -1, nz: 0, rx: 0, rz: 1 },
};

// Local wall coordinates: u along the wall, n out from it. No coplanar layers.
function at(x, z, face, u, n) {
  const f = FACES[face];
  return [x + f.rx * u + f.nx * n, z + f.rz * u + f.nz * n];
}
function wallBox(mat, x, y, z, u, n, w, h, depth, face = '+z') {
  const q = at(x, z, face, u, n);
  return face.endsWith('z') ? box(mat, q[0], y, q[1], w, h, depth) : box(mat, q[0], y, q[1], depth, h, w);
}
function atlas(mat, x, y, z, w, h, region, face = '+z', size = [256, 256]) {
  const part = decal(mat, x, y, z, w, h, face);
  const [px, py, pw, ph] = region, [tw, th] = size;
  const u0 = px / tw, u1 = (px + pw) / tw, v0 = py / th, v1 = (py + ph) / th;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}
function wallLabel(mat, x, y, z, u, n, w, h, cell, face = '+z') {
  const q = at(x, z, face, u, n);
  return atlas(mat, q[0], y, q[1], w, h, [(cell % 2) * 128, Math.floor(cell / 2) * 64, 128, 64], face);
}

function polygon(mat, vertices, uvScale = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((v, i) => v - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n); n.forEach((v, i) => { n[i] = v / length; });
  const indices = vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
  const part = {
    material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / uvScale, (Math.abs(n[1]) > 0.8 ? p[2] : p[1]) / uvScale]),
    indices, box: { min, max },
  };
  allParts().push(part); return part;
}
function bud(mat, x, y, z, w, h, d) {
  const a = [[x, y + h / 2, z], [x, y - h / 2, z], [x - w / 2, y, z], [x, y, z - d / 2], [x + w / 2, y, z], [x, y, z + d / 2]];
  for (const [i, j] of [[2, 3], [3, 4], [4, 5], [5, 2]]) {
    polygon(mat, [a[0], a[j], a[i]]); polygon(mat, [a[1], a[i], a[j]]);
  }
}
function ring(mat, x, y, z, radius, tube) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 12, cross = 6;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= cross; j++) {
    const a = i / seg * Math.PI * 2, b = j / cross * Math.PI * 2;
    const r = radius + Math.cos(b) * tube;
    positions.push(x + r * Math.cos(a), y + Math.sin(b) * tube, z + r * Math.sin(a));
    normals.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
    uvs.push(i / seg, j / cross);
    if (i < seg && j < cross) { const k = i * (cross + 1) + j; indices.push(k, k + 1, k + cross + 2, k, k + cross + 2, k + cross + 1); }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - radius - tube, y - tube, z - radius - tube], max: [x + radius + tube, y + tube, z + radius + tube] } });
}

let commonTextures;
async function textures() {
  if (commonTextures) return commonTextures;
  const cake = `<g fill="${milk}"><rect x="31" y="99" width="91" height="61" rx="8"/><rect x="46" y="66" width="61" height="43" rx="7"/><rect x="24" y="164" width="105" height="9" rx="4"/></g><path d="M37 111q13 24 25 0t25 0t29 0" fill="none" stroke="${hex(P.blush)}" stroke-width="9"/><g fill="${hex(P.clay)}"><circle cx="59" cy="65" r="8"/><circle cx="93" cy="65" r="8"/></g>`;
  const donut = `<circle cx="77" cy="123" r="51" fill="${hex(P.brass)}"/><circle cx="77" cy="123" r="42" fill="${hex(P.blush)}"/><circle cx="77" cy="123" r="18" fill="${berry}"/><g stroke="${milk}" stroke-width="5" stroke-linecap="round"><path d="M50 95l9 5m33-11l-4 10m26 26l-10 2m-15 26l-8-5m-32-19l9-4"/></g>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="256" fill="${ink}"/><rect x="8" y="8" width="496" height="240" rx="12" fill="none" stroke="${hex(P.brass)}" stroke-width="4"/>
    ${cake}<g font-family="WenQuanYi Zen Hei" fill="${milk}" text-anchor="middle"><text x="324" y="119" font-size="55">케이크 전문점</text><text x="324" y="174" font-size="25">오늘도 달콤한 하루</text><text x="324" y="210" font-size="19" letter-spacing="4">CAKE · DAILY BAKE</text></g>
    <g transform="translate(0 256)"><rect width="512" height="256" fill="${berry}"/><rect x="8" y="8" width="496" height="240" rx="12" fill="none" stroke="${hex(P.brass)}" stroke-width="4"/>${donut}<g font-family="WenQuanYi Zen Hei" fill="${milk}" text-anchor="middle"><text x="324" y="121" font-size="70">도넛가게</text><text x="324" y="176" font-size="25">매일 아침 갓 구운</text><text x="324" y="211" font-size="19" letter-spacing="4">DONUT · FRESH DAILY</text></g></g></svg>`;
  const displays = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(GLASS)}"/>
    <g fill="${hex(P.sand)}"><rect x="7" y="96" width="114" height="7"/><rect x="135" y="96" width="114" height="7"/><rect x="7" y="55" width="114" height="5"/><rect x="135" y="55" width="114" height="5"/></g>
    <g fill="${milk}" stroke="${hex(P.peach)}" stroke-width="2"><rect x="15" y="75" width="27" height="19" rx="3"/><rect x="50" y="67" width="27" height="27" rx="3"/><rect x="87" y="76" width="26" height="18" rx="3"/><rect x="24" y="36" width="27" height="17" rx="3"/><rect x="73" y="31" width="27" height="22" rx="3"/></g>
    <g fill="${hex(P.clay)}"><circle cx="27" cy="73" r="4"/><circle cx="63" cy="65" r="4"/><circle cx="99" cy="74" r="4"/><circle cx="37" cy="34" r="4"/><circle cx="85" cy="29" r="4"/></g>
    <g stroke="${hex(P.brass)}" stroke-width="5" fill="${hex(P.blush)}"><circle cx="150" cy="83" r="10"/><circle cx="180" cy="83" r="10"/><circle cx="214" cy="83" r="10"/><circle cx="235" cy="42" r="9"/><circle cx="196" cy="42" r="9"/><circle cx="156" cy="42" r="9"/></g>
    <g fill="${hex(GLASS)}"><circle cx="150" cy="83" r="3"/><circle cx="180" cy="83" r="3"/><circle cx="214" cy="83" r="3"/><circle cx="235" cy="42" r="3"/><circle cx="196" cy="42" r="3"/><circle cx="156" cy="42" r="3"/></g>
    <g fill="${milk}"><rect x="12" y="107" width="27" height="7"/><rect x="49" y="107" width="27" height="7"/><rect x="86" y="107" width="27" height="7"/><rect x="143" y="107" width="27" height="7"/><rect x="178" y="107" width="27" height="7"/><rect x="215" y="107" width="27" height="7"/></g>
    <g transform="translate(0 128)"><path d="M4 0h24l-5 95-20 20zm100 0h24v115l-19-20z" fill="${milk}"/><path d="M12 0l-2 90m9-90l-4 92m96-92l4 92" fill="none" stroke="${hex(P.sand)}" stroke-width="3"/><rect x="39" y="91" width="50" height="8" fill="${hex(P.sand)}"/><rect x="50" y="70" width="27" height="21" fill="${hex(P.blush)}"/><path d="M60 70V43m7 27V38m-5 20Q35 40 49 33q20 5 13 25m3-8q27-24 23-7-7 17-23 7" fill="${hex(P.sage)}"/></g>
    <g transform="translate(128 128)"><rect x="9" y="36" width="109" height="5" fill="${hex(P.sand)}"/><rect x="9" y="84" width="109" height="6" fill="${hex(P.sand)}"/><g fill="${milk}"><rect x="17" y="16" width="20" height="20" rx="3"/><rect x="48" y="10" width="24" height="26" rx="3"/><rect x="82" y="17" width="24" height="19" rx="3"/><rect x="20" y="62" width="33" height="22" rx="3"/><rect x="75" y="57" width="26" height="27" rx="3"/></g><g fill="${hex(P.blush)}"><rect x="17" y="23" width="20" height="4"/><rect x="48" y="20" width="24" height="4"/><rect x="82" y="25" width="24" height="4"/><rect x="20" y="71" width="33" height="4"/><rect x="75" y="68" width="26" height="4"/></g></g></svg>`;
  const cells = [
    ['영업중', ink, milk], ['12-3', hex(P.navy), milk], ['오늘의 케이크', ink, milk], ['따끈한 도넛', berry, milk],
    ['매일 09–20', milk, ink], ['분리수거', hex(P.sage), ink], ['주문 · 픽업', milk, ink], ['BAKERY', hex(P.sand), ink],
  ];
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells.map(([text, bg, fg], i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 64})"><rect width="128" height="64" fill="${bg}"/><rect x="3" y="3" width="122" height="58" rx="4" fill="none" stroke="${fg}" stroke-width="2"/><text x="64" y="41" font-family="WenQuanYi Zen Hei" font-size="${text.length > 6 ? 18 : 23}" text-anchor="middle" fill="${fg}">${text}</text></g>`).join('')}</svg>`;
  commonTextures = [
    await drawing(signs, 512, 512), await drawing(displays, 256, 256), await drawing(labels, 256, 256),
    await roofTexture(ROOF, { size: 256, rows: 6, seed: 164 }),
    await woodTexture('oak', { size: 128, seed: 164, marks: false }),
    await brickTexture(mix(P.peach, P.clay, 0.45), { size: 128, rows: 6, seed: 164, mortar: P.sand }),
  ];
  return commonTextures;
}

export default async function make(row) {
  const extended = row.short.includes('-b-v1'), donut = row.short.includes('-06-');
  const cx = extended ? -0.1375 : 0, cz = extended ? -0.5375 : -0.325;
  const bw = extended ? row.w - 0.775 : 5.1, bd = extended ? row.d - 1.575 : 3.2;
  const front = cz + bd / 2, back = cz - bd / 2, left = cx - bw / 2, right = cx + bw / 2;
  const top = extended ? 4.13 : 2.63;
  const canopyY = extended ? 2.215 : 2.015, canopyDepth = extended ? 1.35 : 0.9;
  const canopyFront = extended ? row.d / 2 : 2.155, canopyBack = canopyFront - canopyDepth;
  const canopyW = bw + (extended ? 0.45 : 0.2);
  const outerWall = donut ? mix(P.butter, P.cream, 0.16) : extended ? mix(P.peach, P.cream, 0.42) : mix(P.butter, P.cream, 0.4);
  const accent = extended ? [200, 104, 72] : P.sage.map((v, i) => v * [0.8, 0.8, 0.7][i]);
  const doorColor = donut ? dark(mix(P.navy, P.lilac, 0.18), 0.66) : extended ? dark(P.teal, 0.67) : dark(P.teal, 0.76);
  const materials = [];
  const solid = (name, color) => { materials.push({ name, color: rgba(color) }); return materials.length - 1; };
  const textured = (name, texture) => { materials.push({ name, texture }); return materials.length - 1; };
  const WALL = solid('Flat warm painted plaster', outerWall), TRIM = solid('Butter cream window surrounds', mix(P.butter, P.cream, 0.65));
  const BASE = solid('Honey stone plinth and steps', P.sand), CANOPY = solid('Original green or terracotta canopy', accent);
  const DOOR = solid('Saturated painted door leaves', doorColor), GLASS_MAT = solid('Original clean flat mint glass', GLASS);
  const BRASS = solid('Warm brass handles', P.brass), STEEL = solid('Muted grey service metal', dark(P.steel, 0.72));
  const DARK = solid('Dark brackets and fan grilles', dark(P.charcoal, 0.72));
  const LEAF = solid('Garden leaves', dark(P.sage, 0.7)), FLOWER = solid('Flower and icing pink', P.blush);
  const CLAY = solid('Terracotta pots', P.clay), CREAM = solid('Cream pastry icing and canvas', P.cream);
  const ROOF_EDGE = solid('Slate gutters and ridge caps', ROOF), SIGN = textured('Shared Korean shop sign atlas', 0);
  const DISPLAY = textured('Goods and curtains behind clean glass', 1), LABEL = textured('Shared neighbourhood labels', 2);
  const ROOF_MAT = textured('Small matte slate shingles', 3), WOOD = textured('Oak furniture and display table', 4);
  const BRICK = textured('Low warm brick dado', 5);
  const glassRegion = kind => kind === 'cake' ? [0, 0, 128, 128] : kind === 'donut' ? [128, 0, 128, 128] : kind === 'room' ? [0, 128, 128, 128] : [128, 128, 128, 128];

  function window(x, y, z, w, h, face, kind) {
    // The original 65 mm surrounds, 35 mm mullions and 70 mm sills stay substantial.
    for (const s of [-1, 1]) {
      wallBox(TRIM, x, y, z, s * (w / 2 - 0.0325), 0.07, 0.065, h, 0.075, face);
      wallBox(TRIM, x, y + s * (h / 2 - 0.0325), z, 0, 0.07, w - 0.13, 0.065, 0.075, face);
    }
    wallBox(GLASS_MAT, x, y, z, 0, 0.098, w - 0.13, h - 0.13, 0.018, face);
    const q = at(x, z, face, 0, 0.109);
    atlas(DISPLAY, q[0], y, q[1], w - 0.13, h - 0.13, glassRegion(kind), face);
    wallBox(TRIM, x, y, z, 0, 0.118, 0.035, h - 0.13, 0.024, face);
    wallBox(TRIM, x, y - 0.0475, z, 0, 0.118, w - 0.13, 0.035, 0.024, face);
    wallBox(TRIM, x, y - h / 2 - 0.005, z, 0, 0.105, w + 0.09, 0.07, 0.19, face);
    if (kind !== 'room') wallBox(CANOPY, x, y + h / 2 + 0.045, z, 0, 0.075, w + 0.03, 0.065, 0.1, face);
  }
  function plant(x, z, size = 1, flower = true, y = 0) {
    cylinder(CLAY, x, y + 0.115 * size, z, 0.135 * size, 0.23 * size, { seg: 8, res: 2 });
    cylinder(BASE, x, y + 0.227 * size, z, 0.146 * size, 0.034 * size, { seg: 8, res: 2 });
    for (let i = 0; i < 3; i++) {
      const angle = i * Math.PI * 2 / 3, px = x + Math.cos(angle) * 0.064 * size, pz = z + Math.sin(angle) * 0.064 * size;
      box(LEAF, px, y + 0.30 * size, pz, 0.015 * size, 0.18 * size, 0.015 * size);
      bud(LEAF, px + 0.025 * size, y + 0.31 * size, pz, 0.14 * size, 0.11 * size, 0.1 * size);
      if (flower) bud(FLOWER, px, y + (0.395 + 0.025 * (i % 2)) * size, pz, 0.085 * size, 0.075 * size, 0.085 * size);
    }
  }
  function lamp(x, y, z, face = '+z') {
    wallBox(DARK, x, y, z, 0, 0.018, 0.13, 0.21, 0.036, face);
    wallBox(BRASS, x, y + 0.074, z, 0, 0.075, 0.16, 0.035, 0.13, face);
    wallBox(CREAM, x, y - 0.007, z, 0, 0.064, 0.095, 0.12, 0.074, face);
  }

  // The original compact footing belongs to the building, with no surrounding plaza.
  box(BASE, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(WALL, cx, (top + 0.18) / 2, cz, bw, top - 0.18, bd);
  box(BRICK, cx, 0.35, front + 0.012, bw - 0.06, 0.32, 0.024, { uv: 1.1 });
  box(BRICK, cx, 0.35, back - 0.012, bw - 0.06, 0.32, 0.024, { uv: 1.1 });
  for (const x of [left, right]) box(BRICK, x + (x === left ? -0.012 : 0.012), 0.35, cz, 0.024, 0.32, bd, { uv: 1.1 });
  for (const x of [left + 0.055, right - 0.055]) box(TRIM, x, (top + 0.18) / 2, front + 0.023, 0.11, top - 0.18, 0.046);

  const wx = extended ? [cx - bw * 0.31, cx + bw * 0.30] : [-1.581, 1.53];
  const groundWW = extended ? bw * 0.24 + 0.13 : 1.354;
  for (const x of wx) window(x, 1.155, front, groundWW, 1.21, '+z', donut ? 'donut' : 'cake');
  if (extended) for (const x of [wx[0], cx, wx[1]]) window(x, 3.555, front, bw * 0.20 + 0.13, 0.75, '+z', 'room');
  if (extended) for (const x of wx) {
    const width = donut ? 0.64 : 0.74;
    // Open planter boxes with a real bottom, soil, and brackets reaching the wall.
    wallBox(DOOR, x, 3.015, front, 0, 0.17, width, 0.03, 0.22);
    for (const n of [0.075, 0.265]) wallBox(DOOR, x, 3.085, front, 0, n, width, 0.11, 0.03);
    for (const s of [-1, 1]) {
      wallBox(DOOR, x, 3.085, front, s * (width / 2 - 0.015), 0.17, 0.03, 0.11, 0.16);
      wallBox(DARK, x, 2.98, front, s * (width / 2 - 0.10), 0.14, 0.035, 0.04, 0.28);
    }
    wallBox(DARK, x, 3.04, front, 0, 0.17, width - 0.06, 0.015, 0.16);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * width * 0.28, z = front + 0.17;
      box(LEAF, px, 3.145, z, 0.015, 0.20, 0.015);
      bud(LEAF, px, 3.18, z, 0.18, 0.10, 0.13);
      bud(donut && i === 1 ? BRASS : FLOWER, px, 3.275, z, 0.105, 0.095, 0.095);
    }
  }
  const sideZs = extended ? [cz - bd * 0.27, cz + bd * 0.22] : [-1.189, 0.379];
  for (const z of sideZs) window(right, 1.14, z, 0.78, 0.98, '+x', 'shelf');

  // Full original canopy, with the front 12 mm divided into coloured canvas bands.
  box(CANOPY, cx, canopyY, (canopyBack + canopyFront - 0.012) / 2, canopyW, 0.13, canopyDepth - 0.012);
  const bands = 24, bandW = canopyW / bands;
  for (let i = 0; i < bands; i++) box(i % 4 === 0 ? TRIM : CANOPY, cx - canopyW / 2 + (i + 0.5) * bandW, canopyY, canopyFront - 0.006, bandW, 0.13, 0.012);
  if (extended) {
    for (const x of [cx - canopyW / 2 + 0.10, cx + canopyW / 2 - 0.10]) {
      box(WOOD, x, 1.075, canopyFront - 0.10, 0.10, 2.15, 0.10);
      box(BRASS, x, 0.065, canopyFront - 0.10, 0.10, 0.13, 0.10);
    }
    // Preserve the narrow side strip, rather than widening it into another roof.
    box(CANOPY, right + 0.20, canopyY, cz, 0.65, 0.13, bd + 0.25);
  } else {
    for (const x of [left + 0.15, right - 0.15]) {
      box(DARK, x, 1.875, front + 0.19, 0.035, 0.10, 0.38);
      transform(box(DARK, x, 1.79, front + 0.23, 0.035, 0.035, 0.42), { rotX: -29, about: [x, 1.79, front + 0.23] });
    }
  }

  // A narrow glazed connection puts the working door exactly at the catalog entrance.
  const e = row.entrance, entryZ = e.z, entryX = e.x, vestibuleD = entryZ - front;
  for (const s of [-1, 1]) {
    const x = entryX + s * 0.405;
    box(TRIM, x, 0.98, (front + entryZ) / 2, 0.07, 1.64, vestibuleD);
    box(GLASS_MAT, x + s * 0.038, 1.11, (front + entryZ) / 2, 0.012, 1.20, vestibuleD - 0.13);
    box(TRIM, x + s * 0.048, 1.11, (front + entryZ) / 2, 0.018, 1.20, 0.035);
    box(BASE, x, 0.31, (front + entryZ) / 2, 0.083, 0.26, vestibuleD);
  }
  box(TRIM, entryX, 1.84, (front + entryZ) / 2, 0.88, 0.12, vestibuleD + 0.04);
  for (const s of [-1, 1]) box(TRIM, entryX + s * 0.405, 1.00, entryZ - 0.025, 0.07, 1.64, 0.09);
  box(DOOR, entryX, 1.00, entryZ - 0.0225, 0.72, 1.64, 0.045);
  for (const x of [-0.216, 0, 0.216]) box(BRASS, entryX + x, 0.98, entryZ + 0.008, 0.018, 1.36, 0.012);
  box(GLASS_MAT, entryX, 1.47, entryZ + 0.010, 0.31, 0.30, 0.006);
  wallLabel(LABEL, entryX, 1.08, entryZ, 0, 0.017, 0.28, 0.14, 0);
  box(BRASS, entryX + 0.245, 0.94, entryZ + 0.046, 0.032, 0.24, 0.036);
  for (const y of [0.845, 1.035]) box(BRASS, entryX + 0.245, y, entryZ + 0.022, 0.032, 0.028, 0.045);
  box(BASE, entryX, 0.04, entryZ + 0.11, 0.92, 0.08, 0.28);
  box(BASE, entryX, 0.10, entryZ - 0.01, 0.92, 0.08, 0.28);
  box(WOOD, entryX, 0.16, entryZ - 0.04, 0.78, 0.04, 0.13);
  lamp(entryX + 0.37, 1.80, entryZ - 0.012);
  wallLabel(LABEL, entryX, 1.87, front, 0.69, 0.049, 0.32, 0.16, 1);
  wallBox(CANOPY, entryX, 1.25, front, -0.64, 0.070, 0.21, 0.29, 0.14);
  wallBox(DARK, entryX, 1.31, front, -0.64, 0.143, 0.15, 0.016, 0.008);

  // Original high sign position; two brackets meet the wall behind it.
  const signY = extended ? 2.705 : 2.545, signZ = extended ? front + 0.395 : 1.67;
  const signBack = signZ - 0.045;
  for (const sx of [-0.60, 0.60]) box(DARK, cx + sx, signY - 0.15, (front + signBack) / 2, 0.055, 0.055, signBack - front + 0.008);
  roundedBox(DOOR, cx, signY, signZ, 1.65, 0.75, 0.09, 0.025, { seg: 1, res: 10 });
  atlas(SIGN, cx, signY, signZ + 0.047, 1.58, 0.69, [0, donut ? 256 : 0, 512, 256], '+z', [512, 512]);

  // Keep the small round outdoor table and its two separate original stools.
  const tx = extended ? cx - bw * 0.32 : -1.632, tz = extended ? front + 0.58 : 1.855;
  cylinder(WOOD, tx, 0.37, tz, 0.305, 0.62, { seg: 12, res: 2 });
  cylinder(BASE, tx, 0.045, tz, 0.29, 0.09, { seg: 12, res: 2 });
  cylinder(WOOD, tx, 0.68, tz, 0.32, 0.04, { seg: 12, res: 2 });
  for (const s of [-1, 1]) {
    box(TRIM, tx + s * 0.53, 0.19, tz, 0.25, 0.38, 0.28);
    box(WOOD, tx + s * 0.53, 0.40, tz, 0.27, 0.04, 0.30);
  }
  cylinder(CREAM, tx, 0.715, tz, 0.225, 0.025, { seg: 12, res: 2 });
  if (donut) {
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      const dx = tx + Math.cos(a) * 0.104, dz = tz + Math.sin(a) * 0.104;
      ring(BRASS, dx, 0.76, dz, 0.052, 0.027);
      ring(i === 1 ? CREAM : FLOWER, dx, 0.771, dz, 0.052, 0.022);
    }
  } else {
    cylinder(CREAM, tx, 0.795, tz, 0.17, 0.13, { seg: 12, res: 2 });
    cylinder(FLOWER, tx, 0.817, tz, 0.172, 0.035, { seg: 12, res: 2 });
    cylinder(CREAM, tx, 0.899, tz, extended ? 0.135 : 0.11, 0.085, { seg: 12, res: 2 });
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; bud(CLAY, tx + Math.cos(a) * 0.061, 0.965, tz + Math.sin(a) * 0.061, 0.05, 0.055, 0.05); }
  }

  // A small slatted bench fits under the canopy, opposite the original round table.
  const benchX = wx[1], benchZ = canopyFront - 0.29, benchW = donut ? 0.94 : 1.05;
  for (const s of [-1, 1]) {
    box(DOOR, benchX + s * (benchW / 2 - 0.10), 0.20, benchZ, 0.06, 0.40, 0.29);
    box(DOOR, benchX + s * (benchW / 2 - 0.10), 0.54, benchZ - 0.13, 0.045, 0.40, 0.045);
  }
  for (let i = 0; i < 3; i++) box(WOOD, benchX, 0.415, benchZ - 0.10 + i * 0.10, benchW, 0.035, 0.085);
  for (const y of [0.55, 0.68]) box(WOOD, benchX, y, benchZ - 0.145, benchW, 0.075, 0.035);
  plant(right - 0.18, canopyFront - 0.20, 0.90, true);
  plant(left + 0.08, canopyFront - 0.18, 0.83, false);

  // A-frame menu with a hinge and two visibly grounded sets of legs.
  const menuX = cx + 0.72, menuZ = front + 0.47;
  for (const s of [-1, 1]) for (const dx of [-0.16, 0.16]) {
    const p = box(WOOD, menuX + dx, 0.29, menuZ + s * 0.10, 0.035, 0.58, 0.035);
    transform(p, { rotX: s * 17, about: [menuX + dx, 0.29, menuZ + s * 0.10] });
    // Exact ground contact after the leg is tilted.
    transform(p, { move: [0, -p.box.min[1], 0] });
  }
  box(DOOR, menuX, 0.42, menuZ + 0.15, 0.37, 0.40, 0.035);
  wallLabel(LABEL, menuX, 0.45, menuZ + 0.17, 0, 0.002, 0.33, 0.165, donut ? 3 : 2);
  wallLabel(LABEL, menuX, 0.315, menuZ + 0.17, 0, 0.002, 0.29, 0.11, 4);
  cylinder(BRASS, menuX, 0.60, menuZ, 0.023, 0.41, { axis: 'x', seg: 6, res: 2 });

  // The back entrance remains a complete framed leaf, with relief, handle, lamp and steps.
  const rearX = extended ? cx - bw * 0.29 : -1.479;
  for (const u of [-0.365, 0.365]) wallBox(TRIM, rearX, 0.965, back, u, 0.075, 0.08, 1.57, 0.08, '-z');
  for (const y of [0.215, 1.71]) wallBox(TRIM, rearX, y, back, 0, 0.075, 0.81, 0.08, 0.08, '-z');
  wallBox(DOOR, rearX, 0.905, back, 0, 0.115, 0.65, 1.45, 0.05, '-z');
  for (const u of [-0.195, 0, 0.195]) wallBox(BRASS, rearX, 0.905, back, u, 0.146, 0.018, 1.25, 0.012, '-z');
  wallBox(BRASS, rearX, 0.94, back, 0.215, 0.18, 0.033, 0.16, 0.035, '-z');
  box(BASE, rearX, 0.04, back - 0.11, 0.86, 0.08, 0.28);
  box(BASE, rearX, 0.115, back - 0.065, 0.73, 0.07, 0.20);
  lamp(rearX + 0.52, 1.57, back, '-z');
  wallLabel(LABEL, rearX, 1.88, back, 0, 0.027, 0.30, 0.15, 6, '-z');

  // Bins and delivery crates sit on the ground beside the back door.
  const binX = rearX + 0.85;
  box(DOOR, binX, 0.24, back - 0.10, 0.28, 0.48, 0.23);
  box(CANOPY, binX, 0.49, back - 0.10, 0.30, 0.04, 0.25);
  wallLabel(LABEL, binX, 0.28, back - 0.218, 0, 0.001, 0.21, 0.105, 5, '-z');
  for (let i = 0; i < 2; i++) {
    const x = binX + 0.50 + i * 0.28;
    box(WOOD, x, 0.14 + i * 0.02, back - 0.10, 0.24, 0.28 + i * 0.04, 0.20);
    for (const y of [0.075, 0.20]) box(BASE, x, y, back - 0.204, 0.215, 0.018, 0.012);
  }

  // Original-gauge drainpipe and a bracketed outdoor AC, inside the roof's outline.
  const drainX = left - 0.10, drainZ = back + 0.08;
  cylinder(ROOF_EDGE, drainX, (top + 0.12) / 2, drainZ, 0.027, top - 0.12, { seg: 8, res: 4 });
  cylinder(ROOF_EDGE, left - 0.15, top - 0.035, drainZ, 0.027, 0.10, { axis: 'x', seg: 8, res: 4 });
  for (const y of [0.40, top - 0.30]) box(STEEL, left - 0.055, y, drainZ, 0.11, 0.035, 0.065);
  box(ROOF_EDGE, drainX, 0.11, drainZ + 0.045, 0.054, 0.054, 0.13);
  const acZ = cz + 0.20;
  wallBox(STEEL, left, 1.38, acZ, 0, 0.13, 0.74, 0.48, 0.21, '-x');
  for (const u of [-0.27, 0.27]) wallBox(DARK, left, 1.105, acZ, u, 0.12, 0.05, 0.07, 0.24, '-x');
  cylinder(DARK, left - 0.241, 1.38, acZ + 0.13, 0.155, 0.012, { axis: 'x', seg: 12, res: 2 });
  cylinder(STEEL, left - 0.248, 1.38, acZ + 0.13, 0.043, 0.003, { axis: 'x', seg: 8, res: 2 });
  for (const y of [1.23, 1.30, 1.37, 1.44, 1.51]) wallBox(DARK, left, y, acZ, -0.22, 0.239, 0.14, 0.017, 0.008, '-x');
  wallBox(STEEL, left, 0.70, acZ, 0.29, 0.035, 0.023, 0.86, 0.07, '-x');

  if (extended) {
    // Original flat roof, 100 mm parapets, and the separate small gable at the back-left.
    box(ROOF_EDGE, cx, 4.195, cz, bw + 0.40, 0.13, bd + 0.40);
    for (const s of [-1, 1]) {
      box(TRIM, cx + s * (bw / 2 + 0.20), 4.27, cz, 0.10, 0.28, bd + 0.40);
      box(TRIM, cx, 4.27, cz + s * (bd / 2 + 0.20), bw + 0.40, 0.28, 0.10);
    }
    const rw = bw * 0.36, rd = bd * 0.55, rx = cx - bw * 0.25, rz = cz - bd * 0.20;
    box(BASE, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
    box(WALL, rx, 4.625, rz, rw, 0.65, rd);
    prism(ROOF_MAT, ROOF_EDGE, rx, 4.95, rz, rw + 0.40, rd + 0.40, 0.70, { ridge: 'x', slab: 0.035, uv: 1.15, res: 10 });
    for (const s of [-1, 1]) box(ROOF_EDGE, rx, 4.90, rz + s * (rd / 2 + 0.20), rw + 0.40, 0.12, 0.09);
    roundedBox(ROOF_EDGE, rx, row.h - 0.0433, rz, rw + 0.40, 0.0866, 0.10, 0.018, { res: 10, seg: 1 });
    // Small vent and Korean rooftop tank occupy the original flat roof, below its gable ridge.
    const tankX = cx + bw * 0.29, tankZ = cz - bd * 0.19;
    for (const sx of [-0.17, 0.17]) for (const sz of [-0.16, 0.16]) box(DARK, tankX + sx, 4.33, tankZ + sz, 0.04, 0.14, 0.04);
    cylinder(STEEL, tankX, 4.67, tankZ, 0.27, 0.58, { seg: 10, res: 2 });
    for (const y of [4.42, 4.90]) cylinder(ROOF_EDGE, tankX, y, tankZ, 0.277, 0.035, { seg: 10, res: 2 });
    cylinder(STEEL, tankX, 4.995, tankZ, 0.11, 0.07, { seg: 8, res: 2 });
    box(STEEL, tankX + 0.32, 4.57, tankZ, 0.04, 0.58, 0.04);
    box(STEEL, tankX + 0.18, 4.84, tankZ, 0.28, 0.04, 0.04);
    cylinder(ROOF_EDGE, cx + 0.20, 4.40, cz + bd * 0.24, 0.10, 0.28, { seg: 8, res: 2 });
    cylinder(STEEL, cx + 0.20, 4.55, cz + bd * 0.24, 0.15, 0.04, { seg: 8, res: 2 });
  } else {
    // Exact original hip: 5.5 x 3.6, a 2.75 m ridge, and 0.70 m rise.
    const x0 = -2.75, x1 = 2.75, z0 = -2.125, z1 = 1.475, y = 2.63, peak = 3.33;
    polygon(ROOF_MAT, [[x0, y, z1], [x1, y, z1], [1.375, peak, cz], [-1.375, peak, cz]], 1.15);
    polygon(ROOF_MAT, [[x1, y, z0], [x0, y, z0], [-1.375, peak, cz], [1.375, peak, cz]], 1.15);
    polygon(ROOF_MAT, [[x0, y, z0], [x0, y, z1], [-1.375, peak, cz]], 1.15);
    polygon(ROOF_MAT, [[x1, y, z1], [x1, y, z0], [1.375, peak, cz]], 1.15);
    for (const z of [z0, z1]) box(ROOF_EDGE, 0, 2.63, z, 5.5, 0.12, 0.10);
    for (const x of [x0, x1]) box(ROOF_EDGE, x, 2.63, cz, 0.10, 0.12, 3.6);
    box(ROOF_EDGE, 0, 3.33, cz, 2.75, 0.035, 0.045);
    // Original 250 x 300 mm chimney and its 360 x 400 mm cap set the height.
    box(CLAY, -1.53, 3.075, -0.965, 0.25, 0.75, 0.30);
    box(TRIM, -1.53, row.h - 0.04, -0.965, 0.36, 0.08, 0.40);
    cylinder(STEEL, 1.70, 3.265, -0.50, 0.08, 0.20, { seg: 8, res: 2 });
    cylinder(ROOF_EDGE, 1.70, 3.38, -0.50, 0.12, 0.04, { seg: 8, res: 2 });
  }

  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
