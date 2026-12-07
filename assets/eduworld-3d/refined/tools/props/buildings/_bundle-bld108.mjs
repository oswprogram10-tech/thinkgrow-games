// bld108: classical neighbourhood museums. The original roof silhouettes, portico
// dimensions and 15 x 16 cm columns are retained; B keeps its long narrow gable.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c) => [...c.map((v) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const smallRound = { seg: 1, res: 4 };

async function museumTextures() {
  const titles = ['종합역사박물관', '고고학박물관', '고고학박물관'];
  const accents = [P.teal, P.brass, P.clay];
  const headings = titles.map((name, i) => {
    const y = i * 72, col = hex(accents[i]);
    return `<g transform="translate(0 ${y})"><rect width="512" height="72" fill="${hex(P.ivory)}"/>
      <path d="M12 9H500V63H12Z" fill="none" stroke="${col}" stroke-width="3"/>
      <path d="M32 29L55 15L78 29Z M34 51H76V55H34Z M38 32H43V49H38Z M52 32H57V49H52Z M66 32H71V49H66Z" fill="${col}"/>
      <text x="290" y="43" font-size="39" text-anchor="middle" fill="${hex(P.charcoal)}">${name}</text>
      <text x="290" y="57" font-size="10" letter-spacing="2" text-anchor="middle" fill="${hex(P.navy)}">${i ? 'ARCHAEOLOGY MUSEUM' : 'HISTORY MUSEUM'}</text></g>`;
  }).join('');
  const numbers = ['11-1', '11-2', '11-3', '09:00 — 18:00'].map((name, i) =>
    `<g transform="translate(${i * 128} 216)"><rect width="128" height="40" fill="${hex(P.navy)}"/><rect x="4" y="4" width="120" height="32" rx="3" fill="none" stroke="${hex(P.ivory)}"/><text x="64" y="27" text-anchor="middle" font-size="${i === 3 ? 15 : 23}" fill="${hex(P.ivory)}">${name}</text></g>`).join('');
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${headings}${numbers}</g></svg>`, 512, 256);
  const exhibits = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.ivory)}"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${hex(P.charcoal)}">
    <rect x="7" y="7" width="114" height="114" fill="${hex(P.mint)}"/>
    <text x="64" y="25" font-size="13">상설 전시</text><path d="M56 41V35H72V41L82 48L88 91Q64 102 40 91L46 48Z" fill="${hex(P.brass)}" stroke="${hex(P.navy)}" stroke-width="2"/><path d="M47 59H81M45 78H84M56 50V88M70 50V88" fill="none" stroke="${hex(P.sand)}" stroke-width="3"/><text x="64" y="114" font-size="9">우리 동네의 오랜 이야기</text>
    <rect x="135" y="7" width="114" height="114" fill="${hex(P.butter)}"/>
    <text x="192" y="25" font-size="13">발굴 이야기</text><path d="M179 38H205L201 51C224 62 225 91 207 98H177C158 88 163 60 183 51Z" fill="${hex(P.clay)}" stroke="${hex(P.charcoal)}" stroke-width="2"/><path d="M171 69H213M170 77H214M178 45H205" stroke="${hex(P.cream)}" stroke-width="3"/><text x="192" y="114" font-size="9">토기에 담긴 시간</text>
    <rect x="7" y="135" width="114" height="114" fill="${hex(P.sky)}"/><text x="64" y="155" font-size="14">관람 안내</text>
    <text x="64" y="176" font-size="10">09:00 ~ 18:00</text><text x="64" y="193" font-size="10">월요일 휴관</text><path d="M25 208H101M25 216H90M25 224H97" stroke="${hex(P.ivory)}" stroke-width="5"/><text x="64" y="241" font-size="9">함께 지키는 우리 문화</text>
    <rect x="135" y="135" width="114" height="114" fill="${hex(P.peach)}"/><text x="192" y="155" font-size="14">문화 산책</text><path d="M146 185L164 168L184 188L207 171L236 184V231L210 219L189 234L169 216L146 231Z" fill="${hex(P.cream)}" stroke="${hex(P.sage)}" stroke-width="2"/><path d="M156 215L174 186L194 213L220 190" fill="none" stroke="${hex(P.teal)}" stroke-width="3" stroke-dasharray="4 3"/><circle cx="194" cy="213" r="5" fill="${hex(P.clay)}"/></g></svg>`, 256, 256);
  return [signs, exhibits, await woodTexture('birch', { size: 128, marks: false })];
}

function atlas(material, rect, size, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / size[0];
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / size[1];
  }
  return part;
}

// A small mesh utility keeps hipped roofs genuinely hipped, without the kit's
// gable conversion or a second overlapping roof surface.
function face(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n); n.forEach((q, k) => { n[k] = q / length; });
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: min.map((q, k) => q - (max[k] - q < 0.002 ? 0.001 : 0)),
      max: max.map((q, k) => q + (q - min[k] < 0.002 ? 0.001 : 0)) } });
}

function strut(material, a, b, width = 0.04, depth = width) {
  const v = b.map((q, k) => q - a[k]), length = Math.hypot(...v);
  const part = box(material, 0, 0, 0, width, length, depth);
  transform(part, { rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((q, k) => (q + b[k]) / 2) });
}

function hipRoof(M, x, y, z, w, d, rise) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const r0 = [x - w / 4, y + rise, z], r1 = [x + w / 4, y + rise, z];
  face(M.roof, [[x0, y, z1], [x1, y, z1], r1, r0]);
  face(M.roof, [[x1, y, z0], [x0, y, z0], r0, r1]);
  face(M.roof, [[x0, y, z0], [x0, y, z1], r0]);
  face(M.roof, [[x1, y, z1], [x1, y, z0], r1]);
  // Original 10 cm gutter edges; ridge cap sits below the catalog ridge top.
  for (const sx of [-1, 1]) box(M.roofEdge, x + sx * w / 2, y, z, 0.1, 0.12, d);
  for (const sz of [-1, 1]) box(M.roofEdge, x, y, z + sz * d / 2, w, 0.12, 0.1);
  box(M.roofEdge, x, y + rise - 0.025, z, w / 2, 0.05, 0.075);
  // Light standing seams follow each original roof plane.
  for (const sx of [-1, 1]) {
    strut(M.roofSeam, [x + sx * w * 0.25, y + rise - 0.012, z], [x + sx * w * 0.25, y + 0.008, z1], 0.014);
    strut(M.roofSeam, [x + sx * w * 0.25, y + rise - 0.012, z], [x + sx * w * 0.25, y + 0.008, z0], 0.014);
  }
}

function gabledCanopy(M, rear, front) {
  const eave = 3.15, ridge = 3.7, half = 0.55;
  face(M.roof, [[-half, eave, front], [0, ridge, front], [0, ridge, rear], [-half, eave, rear]]);
  face(M.roof, [[0, ridge, front], [half, eave, front], [half, eave, rear], [0, ridge, rear]]);
  for (const sx of [-1, 1]) {
    box(M.roofEdge, sx * half, 3.10, (rear + front) / 2, 0.09, 0.12, front - rear);
    strut(M.roofEdge, [sx * half, eave - 0.02, front - 0.035], [0, ridge + 0.015, front - 0.035], 0.065, 0.07);
  }
  box(M.roofEdge, 0, ridge + 0.025, (rear + front) / 2, 0.085, 0.05, front - rear);
}

function onSurface(material, side, fixed, u, y, off, w, h, depth) {
  const sign = side.startsWith('-') ? -1 : 1;
  return side.endsWith('z') ? box(material, u, y, fixed + sign * off, w, h, depth)
    : box(material, fixed + sign * off, y, u, depth, h, w);
}

function pointOn(side, fixed, u, y, off) {
  const sign = side.startsWith('-') ? -1 : 1;
  return side.endsWith('z') ? [u, y, fixed + sign * off] : [fixed + sign * off, y, u];
}

function wall(M, side, fixed, start, end, bottom, top, openings = []) {
  const ys = [...new Set([bottom, top, ...openings.flatMap((o) => [o[2], o[3]])])].sort((a, b) => a - b);
  for (let j = 0; j < ys.length - 1; j++) {
    const y = (ys[j] + ys[j + 1]) / 2;
    const holes = openings.filter((o) => y > o[2] && y < o[3]).sort((a, b) => a[0] - b[0]);
    let left = start;
    for (const hole of [...holes, [end, end]]) {
      if (hole[0] > left) onSurface(M.wall, side, fixed, (left + hole[0]) / 2, y,
        -0.09, hole[0] - left, ys[j + 1] - ys[j], 0.18);
      left = Math.max(left, hole[1]);
    }
  }
}

function window(M, side, fixed, u, y, w = 0.8, h = 1.15) {
  onSurface(M.glass, side, fixed, u, y, 0.022, w, h, 0.018);
  for (const s of [-1, 1]) {
    onSurface(M.trim, side, fixed, u + s * (w / 2 + 0.035), y, 0.047, 0.07, h + 0.14, 0.09);
    onSurface(M.trim, side, fixed, u, y + s * (h / 2 + 0.035), 0.047, w, 0.07, 0.09);
  }
  onSurface(M.trim, side, fixed, u, y, 0.06, 0.035, h, 0.04);
  onSurface(M.trim, side, fixed, u, y - 0.04, 0.06, w, 0.035, 0.04);
  onSurface(M.stone, side, fixed, u, y - h / 2 - 0.085, 0.075, w + 0.22, 0.07, 0.19);
  // Roller shade and display silhouettes sit in the recess, below the outer frame.
  onSurface(M.curtain, side, fixed, u - w * 0.38, y + h * 0.15, 0.037, w * 0.13, h * 0.65, 0.008);
  onSurface(M.wood, side, fixed, u, y - h * 0.37, 0.042, w * 0.86, 0.03, 0.025);
  for (let i = 0; i < 3; i++) onSurface(i === 1 ? M.terracotta : M.accent, side, fixed,
    u + 0.1 + i * 0.075, y - h * 0.29, 0.044, 0.052, 0.12 + (i % 2) * 0.04, 0.024);
}

function poster(M, side, fixed, u, y, tile, w = 0.72, h = 1.0) {
  onSurface(M.accent, side, fixed, u, y, 0.035, w + 0.09, h + 0.09, 0.06);
  atlas(M.exhibits, [tile % 2 * 128, Math.floor(tile / 2) * 128, 128, 128], [256, 256],
    ...pointOn(side, fixed, u, y, 0.069), w, h, side);
}

function lamp(M, x, y, z) {
  box(M.metal, x, y, z - 0.023, 0.12, 0.28, 0.04);
  roundedBox(M.light, x, y, z + 0.017, 0.105, 0.18, 0.055, 0.012, smallRound);
  for (const sy of [-1, 1]) box(M.accent, x, y + sy * 0.11, z + 0.015, 0.15, 0.045, 0.095);
}

function entrance(M, front, requestedZ, maxZ) {
  const z = Math.min(requestedZ, maxZ), rear = front - 0.035;
  const depth = z - rear;
  // A transparent-looking framed entrance vestibule, kept entirely under the
  // original portico. Its perimeter is inside the exact catalog bounds.
  box(M.floor, 0, 0.145, (rear + z) / 2, 1.3, 0.09, depth);
  for (const sx of [-1, 1]) {
    for (const y of [0.25, 2.16]) box(M.trim, sx * 0.63, y, (rear + z) / 2, 0.075, 0.14, depth);
    for (const ez of [rear + 0.04, z - 0.045]) box(M.trim, sx * 0.63, 1.2, ez, 0.075, 2.04, 0.08);
    box(M.glass, sx * 0.637, 1.25, (rear + z) / 2, 0.018, 1.55, Math.max(0.1, depth - 0.16));
    box(M.accent, sx * 0.655, 0.46, (rear + z) / 2, 0.025, 0.045, depth);
    box(M.trim, sx * 0.58, 1.2, z - 0.045, 0.075, 2.04, 0.09);
  }
  box(M.trim, 0, 2.23, (rear + z) / 2, 1.38, 0.1, depth);
  box(M.accent, 0, 2.12, z - 0.047, 1.09, 0.08, 0.075);
  for (const sx of [-1, 1]) {
    box(M.glass, sx * 0.272, 1.135, z - 0.05, 0.495, 1.87, 0.034);
    box(M.accent, sx * 0.272, 0.28, z - 0.024, 0.5, 0.16, 0.025);
    box(M.brass, sx * 0.026, 1.14, z - 0.021, 0.026, 1.87, 0.02);
    box(M.brass, sx * 0.11, 1.13, z - 0.011, 0.022, 0.32, 0.02);
    for (const sy of [-1, 1]) box(M.brass, sx * 0.11, 1.13 + sy * 0.135, z - 0.024, 0.022, 0.025, 0.035);
  }
  box(M.stone, 0, 0.055, z - 0.18, 1.55, 0.11, 0.36);
  box(M.stone, 0, 0.135, z - 0.145, 1.37, 0.07, 0.29);
  box(M.mat, 0, 0.178, z - 0.18, 0.85, 0.016, 0.26);
  for (const sx of [-1, 1]) box(M.metal, sx * 0.68, 1.95, z - 0.105, 0.16, 0.07, 0.055);
  lamp(M, -0.72, 1.95, z - 0.09);
  lamp(M, 0.72, 1.95, z - 0.09);
  return z;
}

function rearDoor(M, rear) {
  onSurface(M.accent, '-z', rear, 0, 1.12, 0.018, 0.82, 1.88, 0.04);
  for (const sx of [-1, 1]) onSurface(M.trim, '-z', rear, sx * 0.455, 1.14, 0.05, 0.07, 2.0, 0.09);
  onSurface(M.trim, '-z', rear, 0, 2.13, 0.05, 0.98, 0.08, 0.09);
  onSurface(M.glass, '-z', rear, 0, 1.6, 0.046, 0.53, 0.5, 0.016);
  onSurface(M.brass, '-z', rear, 0.19, 1.03, 0.068, 0.22, 0.025, 0.027);
  box(M.stone, 0, 0.055, rear - 0.12, 1.07, 0.11, 0.23);
  box(M.stone, 0, 0.145, rear - 0.075, 0.92, 0.07, 0.14);
}

function bench(M, x, z, width = 1.18) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.metal, x + sx * (width / 2 - 0.12), 0.21, z + sz * 0.14, 0.045, 0.42, 0.045);
  for (let i = 0; i < 4; i++) box(M.wood, x, 0.445, z - 0.15 + i * 0.1, width, 0.045, 0.082);
  for (const sx of [-1, 1]) box(M.metal, x + sx * (width / 2 - 0.12), 0.66, z - 0.15, 0.045, 0.47, 0.045);
  for (const y of [0.64, 0.81]) box(M.wood, x, y, z - 0.12, width, 0.115, 0.055);
}

function plant(M, x, z, blossoms = false, scale = 1) {
  const r = 0.16 * scale;
  cylinder(M.terracotta, x, 0.14 * scale, z, r, 0.28 * scale, { seg: 8, res: 2 });
  cylinder(M.stone, x, 0.265 * scale, z, r + 0.02, 0.045 * scale, { seg: 8, res: 2 });
  cylinder(M.soil, x, 0.287 * scale, z, r * 0.82, 0.012, { seg: 8, res: 2 });
  box(M.leaf, x, 0.42 * scale, z, 0.025, 0.3 * scale, 0.025);
  for (const [dx, dy, dz] of [[-0.09, 0.44, 0], [0.08, 0.53, 0.04], [0, 0.66, -0.015]]) {
    roundedBox(M.leaf, x + dx * scale, dy * scale, z + dz * scale, 0.25 * scale, 0.2 * scale, 0.22 * scale, 0.07 * scale, smallRound);
    if (blossoms) cylinder(M.flower, x + dx * scale, (dy + 0.1) * scale, z + dz * scale, 0.045 * scale, 0.027, { seg: 7, res: 2 });
  }
}

function turnedArtifact(material, x, y, z, profile, caps = true) {
  const segments = 10, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [height, radius] = profile[j];
    const a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const slope = (b[1] - a[1]) / (b[0] - a[0]), length = Math.hypot(1, slope);
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2, co = Math.cos(angle), si = Math.sin(angle);
      positions.push(x + co * radius, y + height, z + si * radius);
      normals.push(co / length, -slope / length, si / length);
      uvs.push(i / segments, height);
      if (j && i < segments) {
        const k = j * (segments + 1) + i, p = k - segments - 1;
        indices.push(p, k, k + 1, p, k + 1, p + 1);
      }
    }
  }
  if (caps) for (const end of [0, profile.length - 1]) {
    const [height, radius] = profile[end], sign = end ? 1 : -1, center = positions.length / 3;
    positions.push(x, y + height, z); normals.push(0, sign, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      positions.push(x + Math.cos(angle) * radius, y + height, z + Math.sin(angle) * radius);
      normals.push(0, sign, 0); uvs.push((Math.cos(angle) + 1) / 2, (Math.sin(angle) + 1) / 2);
      if (i < segments) indices.push(...(sign > 0 ? [center, center + i + 2, center + i + 1] : [center, center + i + 1, center + i + 2]));
    }
  }
  const radius = Math.max(...profile.map((p) => p[1]));
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius, y + profile[0][0], z - radius], max: [x + radius, y + profile.at(-1)[0], z + radius] } });
}

function artifactDisplay(M, x, z, look) {
  box(M.stone, x, 0.055, z, 0.47, 0.11, 0.43);
  box(M.trim, x, 0.3, z, 0.35, 0.38, 0.33);
  box(M.stone, x, 0.505, z, 0.43, 0.045, 0.41);
  const profile = look === 0
    ? [[0, 0.19], [0.045, 0.2], [0.09, 0.16], [0.3, 0.135], [0.4, 0.11], [0.455, 0.055], [0.49, 0.045], [0.53, 0.045]]
    : [[0, 0.08], [0.04, 0.12], [0.1, 0.17], [0.28, 0.21], [0.37, 0.15], [0.4, 0.075], [0.5, 0.075], [0.525, 0.105]];
  turnedArtifact(look === 0 ? M.brass : M.terracotta, x, 0.528, z, profile);
  if (look === 0) {
    for (const h of [0.12, 0.29]) turnedArtifact(M.stone, x, 0.528, z,
      [[h, 0.164 - (h - 0.09) * 0.119], [h + 0.02, 0.164 - (h + 0.02 - 0.09) * 0.119]], false);
  } else {
    for (const h of [0.18, 0.24]) turnedArtifact(M.stone, x, 0.528, z,
      [[h, 0.174 + (h - 0.1) * 0.2222], [h + 0.024, 0.174 + (h + 0.024 - 0.1) * 0.2222]], false);
  }
  box(M.brass, x, 0.3, z + 0.172, 0.24, 0.13, 0.014);
  atlas(M.exhibits, [7, 10, 114, 20], [256, 256], x, 0.3, z + 0.183, 0.22, 0.09);
}

function informationBoard(M, x, z, tile) {
  const y = 0.61;
  box(M.wood, x, y, z, 0.58, 0.78, 0.055);
  atlas(M.exhibits, [tile % 2 * 128, Math.floor(tile / 2) * 128, 128, 128], [256, 256], x, y, z + 0.031, 0.49, 0.68);
  for (const sx of [-1, 1]) {
    strut(M.wood, [x + sx * 0.25, 0.015, z + 0.14], [x + sx * 0.25, 1.02, z - 0.02], 0.04);
    strut(M.wood, [x + sx * 0.25, 0.015, z - 0.23], [x + sx * 0.25, 1.02, z - 0.02], 0.04);
    box(M.brass, x + sx * 0.25, 0.39, z - 0.05, 0.025, 0.025, 0.28);
  }
}

function utilities(M, wallW, rear, front, top) {
  const x = wallW / 2;
  const uz = rear + 1.4;
  onSurface(M.trim, '+x', x, uz, 0.76, 0.108, 0.78, 0.5, 0.19);
  const fanX = x + 0.215;
  cylinder(M.metal, fanX, 0.76, uz + 0.14, 0.185, 0.023, { axis: 'x', seg: 10, res: 2 });
  cylinder(M.steel, fanX + 0.014, 0.76, uz + 0.14, 0.12, 0.012, { axis: 'x', seg: 10, res: 2 });
  for (const dy of [-0.11, -0.035, 0.035, 0.11]) onSurface(M.steel, '+x', x, uz - 0.23, 0.76 + dy, 0.209, 0.19, 0.018, 0.013);
  for (const dz of [-0.26, 0.26]) onSurface(M.metal, '+x', x, uz + dz, 0.49, 0.11, 0.035, 0.07, 0.22);
  // Condensate pipe and both gutter downpipes are attached with wall clips.
  cylinder(M.trim, x + 0.045, 0.34, uz - 0.43, 0.018, 0.6, { seg: 7, res: 3 });
  for (const sx of [-1, 1]) {
    const px = sx * (x + 0.055), pz = rear + 0.18;
    cylinder(M.drain, px, (top + 0.19) / 2, pz, 0.034, top - 0.19, { seg: 8, res: 5 });
    for (const y of [0.35, 1.6, top - 0.25]) box(M.metal, sx * (x + 0.03), y, pz, 0.09, 0.035, 0.095);
    strut(M.drain, [px, 0.2, pz], [px, 0.13, pz + 0.12], 0.065);
    strut(M.drain, [px, top - 0.05, pz], [sx * (x + 0.16), top + 0.015, pz], 0.065);
  }
  // A lidded waste bin on the service side, inside the roof's footprint.
  const bx = -wallW * 0.32, bz = front + 0.22;
  roundedBox(M.accent, bx, 0.28, bz, 0.34, 0.56, 0.3, 0.025, smallRound);
  roundedBox(M.metal, bx, 0.575, bz, 0.38, 0.065, 0.34, 0.02, smallRound);
  box(M.stone, bx, 0.38, bz + 0.157, 0.15, 0.11, 0.014);
}

function tank(M, x, z, floor) {
  for (const sx of [-1, 1]) box(M.metal, x + sx * 0.23, floor + 0.07, z, 0.065, 0.14, 0.44);
  cylinder(M.sky, x, floor + 0.43, z, 0.33, 0.61, { seg: 12, res: 2 });
  for (const y of [floor + 0.18, floor + 0.65]) cylinder(M.steel, x, y, z, 0.343, 0.04, { seg: 12, res: 2 });
  cylinder(M.steel, x, floor + 0.75, z, 0.36, 0.045, { seg: 12, res: 2 });
  cylinder(M.drain, x + 0.4, floor + 0.25, z, 0.035, 0.5, { seg: 8, res: 2 });
  box(M.drain, x + 0.35, floor + 0.47, z, 0.15, 0.055, 0.055);
}

export async function makeMuseum(row, type) {
  const expanded = row.short.includes('-02-b-');
  const look = expanded ? 2 : type === 'history' ? 0 : 1;
  const wallColor = look === 0 ? P.cream : look === 1 ? mix(P.butter, P.cream, 0.38) : mix(P.peach, P.cream, 0.24);
  const accent = look === 0 ? mix(P.teal, P.charcoal, 0.2) : look === 1 ? mix(P.sage, P.teal, 0.45) : mix(P.clay, P.charcoal, 0.16);
  const roofColor = look === 1 ? mix(P.teal, P.navy, 0.5) : mix(P.navy, P.teal, look === 2 ? 0.12 : 0.25);
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.length; materials.push({ name: key, ...(color ? { color: linear(color) } : {}), ...extra }); };
  add('wall', wallColor); add('trim', P.ivory); add('stone', P.sand);
  add('floor', P.cream); add('accent', accent); add('roof', roofColor);
  add('roofEdge', mix(roofColor, P.charcoal, 0.18)); add('roofSeam', mix(roofColor, P.sky, 0.08));
  add('glass', mix(P.mint, P.teal, 0.3)); add('brass', P.brass); add('metal', P.charcoal);
  add('steel', P.steel); add('drain', mix(P.navy, P.steel, 0.4)); add('light', P.butter);
  add('curtain', P.ivory); add('terracotta', P.clay); add('leaf', mix(P.sage, P.teal, 0.38));
  add('flower', look === 1 ? P.blush : P.butter); add('soil', mix(P.charcoal, P.clay, 0.25));
  add('sky', P.sky); add('mat', mix(P.teal, P.charcoal, 0.35));
  add('signs', null, { texture: 0 }); add('exhibits', null, { texture: 1 }); add('wood', null, { texture: 2 });

  const W = row.w - 0.5, D = expanded ? 5.1062 : 5.34;
  const cz = expanded ? -1.5882 : -0.3125, front = cz + D / 2, rear = cz - D / 2;
  const top = expanded ? 3.68 : 3.38, canopyFront = front + 0.875;
  box(M.stone, 0, 0.09, cz, W + 0.15, 0.18, D + 0.15);
  box(M.floor, 0, 0.19, cz, W - 0.3, 0.04, D - 0.3);
  wall(M, '+z', front, -W / 2, W / 2, 0.18, top, [[-0.6, 0.6, 0.18, 2.25]]);
  const backWindows = [-W * 0.34, W * 0.34];
  wall(M, '-z', rear, -W / 2, W / 2, 0.18, top,
    [...backWindows.map((x) => [x - 0.4, x + 0.4, 0.765, 1.915]), [-0.43, 0.43, 0.18, 2.1]]);
  for (const sx of [-1, 1]) {
    const side = sx < 0 ? '-x' : '+x', windows = [rear + 1.15, front - 1.15];
    wall(M, side, sx * W / 2, rear + 0.18, front - 0.18, 0.18, top,
      windows.map((z) => [z - 0.4, z + 0.4, 1.075, 2.225]));
    for (const z of windows) window(M, side, sx * W / 2, z, 1.65);
    // Plinth line and the vertical corner quoins keep the big plaster faces flat.
    box(M.stone, sx * (W / 2 - 0.055), 0.33, cz, 0.12, 0.12, D);
    for (const z of [rear + 0.07, front - 0.07]) {
      box(M.trim, sx * (W / 2 - 0.035), (top + 0.3) / 2, z, 0.1, top - 0.3, 0.17);
      for (const y of [0.58, 1.15, 1.72, 2.29, 2.86]) box(M.stone, sx * (W / 2 + 0.017), y, z, 0.018, 0.018, 0.17);
    }
  }
  for (const x of backWindows) window(M, '-z', rear, x, 1.34);
  rearDoor(M, rear);

  // The original full-width portico and all four original slender columns.
  const canopyW = W * 0.78, canopyRear = front - 0.175;
  const beamFront = expanded ? canopyFront : canopyFront - 0.025;
  box(M.wall, 0, 3.05, (canopyRear + beamFront) / 2, canopyW, 0.2, beamFront - canopyRear);
  box(M.trim, 0, 3.16, (canopyRear + beamFront) / 2, canopyW + 0.035, 0.045, beamFront - canopyRear);
  for (const x of [-W * 0.3, -W * 0.1, W * 0.1, W * 0.3]) {
    const z = front + 0.55;
    box(M.stone, x, 0.075, z, 0.24, 0.15, 0.25);
    box(M.trim, x, 1.55, z, 0.15, 2.8, 0.16);
    box(M.stone, x, 0.2, z, 0.19, 0.1, 0.2);
    box(M.trim, x, 2.9, z, 0.2, 0.1, 0.21);
  }
  const signZ = beamFront + 0.008, signX = expanded ? 1.83 : 0;
  const signW = expanded ? 2.25 : 3.25, signH = expanded ? 0.4 : 0.47;
  box(M.brass, signX, 3.085, signZ, signW, signH, 0.018);
  atlas(M.signs, [0, look * 72, 512, 72], [512, 256], signX, 3.085, signZ + 0.012, signW - 0.08, signH - 0.05);
  // Original central dark plaque with triangular museum crest and bronze seal.
  box(M.accent, 0, 2.575, front + 0.1, 1.7, 0.75, 0.09);
  face(M.trim, [[-0.265, 2.358, front + 0.153], [0.265, 2.358, front + 0.153], [0, 2.835, front + 0.153]]);
  cylinder(M.brass, 0.1431, 2.729, front + 0.18, 0.09, 0.035, { axis: 'z', seg: 12, res: 2 });
  entrance(M, front, row.entrance.z, row.d / 2);
  box(M.accent, 0.94, 1.85, front + 0.034, 0.43, 0.17, 0.045);
  atlas(M.signs, [look * 128, 216, 128, 40], [512, 256], 0.94, 1.85, front + 0.06, 0.39, 0.125);
  for (const sx of [-1, 1]) poster(M, '+z', front, sx * W * 0.41, 1.55, sx < 0 ? (look === 0 ? 0 : 1) : 3, 0.7, 1.04);

  bench(M, -W * 0.2, front + 0.26, 1.14);
  artifactDisplay(M, W * 0.2, front + 0.26, look);
  plant(M, -W * 0.445, front + 0.35, true, 0.95);
  plant(M, W * 0.445, front + 0.35, false, 1.1);
  informationBoard(M, W * 0.37, front + 0.49, 2);
  utilities(M, W, rear, front, top - 0.08);

  if (expanded) {
    const roofRear = -4.3413, roofFront = 1.1649, roofD = roofFront - roofRear;
    box(M.roof, 0, 3.745, cz, row.w - 0.1, 0.13, roofD);
    for (const sx of [-1, 1]) box(M.wall, sx * (row.w / 2 - 0.05), 3.82, cz, 0.1, 0.28, roofD);
    for (const z of [roofRear, roofFront]) box(M.wall, 0, 3.82, z, row.w - 0.1, 0.28, 0.1);
    for (const sx of [-1, 1]) box(M.trim, sx * (row.w / 2 - 0.05), 3.95, cz, 0.1, 0.02, roofD);
    for (const z of [roofRear, roofFront]) box(M.trim, 0, 3.95, z, row.w - 0.1, 0.02, 0.1);
    const px = -1.79768, pz = -2.200945, pw = 3.28272, pd = 3.16585;
    box(M.stone, px, 3.84, pz, pw + 0.15, 0.06, pd + 0.15);
    const upperHoles = [-0.7, 0.7].map((x) => [px + x - 0.27, px + x + 0.27, 3.99, 4.47]);
    wall(M, '+z', pz + pd / 2, px - pw / 2, px + pw / 2, 3.87, 4.65, upperHoles);
    wall(M, '-z', pz - pd / 2, px - pw / 2, px + pw / 2, 3.87, 4.65);
    for (const sx of [-1, 1]) wall(M, sx < 0 ? '-x' : '+x', px + sx * pw / 2, pz - pd / 2 + 0.18, pz + pd / 2 - 0.18, 3.87, 4.65);
    for (const dx of [-0.7, 0.7]) window(M, '+z', pz + pd / 2, px + dx, 4.23, 0.54, 0.48);
    hipRoof(M, px, 4.65, pz, pw + 0.4, pd + 0.4, 0.7);
    // Only the visible section of the original six-metre gable is emitted;
    // its hidden rear lies inside the main block, below the flat roof deck.
    gabledCanopy(M, roofFront - 0.03, row.d / 2);
    for (const sx of [-1, 1]) {
      box(M.roofEdge, sx * 0.515, 3.13, (roofFront + row.d / 2) / 2,
        0.07, 0.12, row.d / 2 - roofFront);
    }
    const pendantZ = (roofFront + row.d / 2) / 2;
    box(M.metal, 0, 3.4, pendantZ, 0.023, 0.6, 0.023);
    cylinder(M.light, 0, 3.045, pendantZ, 0.095, 0.12, { seg: 8, res: 2 });
    cylinder(M.accent, 0, 3.12, pendantZ, 0.14, 0.045, { seg: 8, res: 2 });
    tank(M, 2.55, -3.25, 3.81);
    cylinder(M.drain, 1.7, 4.02, -2.9, 0.09, 0.42, { seg: 8, res: 2 });
    cylinder(M.steel, 1.7, 4.24, -2.9, 0.16, 0.05, { seg: 8, res: 2 });
  } else {
    hipRoof(M, 0, 3.38, cz, row.w - 0.1, 5.74, 0.7);
    const vx = (row.w - 0.1) * 0.35, vy = 3.8;
    cylinder(M.drain, vx, vy + 0.055, cz, 0.09, 0.19, { seg: 8, res: 2 });
    cylinder(M.steel, vx, vy + 0.17, cz, 0.15, 0.045, { seg: 8, res: 2 });
  }
  return { materials, textures: await museumTextures(), bake: { strength: 0.15 } };
}
