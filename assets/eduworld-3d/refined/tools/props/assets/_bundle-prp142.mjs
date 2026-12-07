// PRP142: original wagon / SUV proportions, pane counts, racks and rear spare.
// All six originals were sampled separately. Their colours live in COLOR_0,
// not in the (white) GLB material factors. These are those linear RGB values.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'v96-roofrack-wagon-001-v1': { body: [0.45079, 0.59720, 0.64448], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
  'v96-roofrack-wagon-003-v1': { body: [0.68669, 0.50289, 0.57758], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
  'v96-roofrack-wagon-002-v1': { body: [0.54572, 0.61721, 0.39676], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
  'v96-suv-001-v1': { body: [0.45079, 0.59720, 0.64448], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
  'v96-suv-003-v1': { body: [0.68669, 0.50289, 0.57758], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
  'v96-suv-002-v1': { body: [0.54572, 0.61721, 0.39676], tyre: [0.12477, 0.16513, 0.19462], frame: [0.33245, 0.40724, 0.43966], hub: [0.85499, 0.80695, 0.68669], glass: [0.55834, 0.77582, 0.82279], handle: [0.90466, 0.86316, 0.76052], head: [1, 0.87137, 0.54572], tail: [0.65837, 0.34670, 0.31855] },
};
const M = { body: 0, tyre: 1, frame: 2, hub: 3, glass: 4, handle: 5, head: 6, tail: 7, seam: 8, plate: 9, grille: 10, badge: 11, hubPrint: 12, tyreSide: 13 };
const small = { seg: 1, res: 10, uv: 0.4 };
const tiles = { glass: [0, 0, 256, 160], plate: [0, 160, 256, 80], hub: [256, 0, 256, 160], grille: [256, 160, 256, 80], lens: [0, 240, 128, 64], badge: [128, 240, 128, 64], screw: [256, 240, 64, 64], tread: [0, 320, 512, 192] };
const vec = (a, b) => b.map((v, k) => v - a[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

function polygon(material, vertices, tile, normal) {
  const winding = unit(cross(vec(vertices[0], vertices[1]), vec(vertices[0], vertices[2])));
  const n = normal || winding;
  let uvPairs = tile ? [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => [(tile[0] + u * tile[2]) / 512, (tile[1] + v * tile[3]) / 512]) : vertices.map(v => [v[2], v[1]]);
  if (winding.reduce((s, v, k) => s + v * n[k], 0) < 0) { vertices = [...vertices].reverse(); uvPairs.reverse(); }
  const uv = uvPairs.flat();
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: uv, indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2] };
  p.box = { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])) - 0.0001), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])) + 0.0001) };
  p.decal = Boolean(tile);
  allParts().push(p);
  return p;
}
function sticker(material, tile, x, y, z, w, h, facing) {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => (tile[i % 2] + v * tile[2 + i % 2]) / 512);
  return p;
}
function beam(material, a, b, diameter = 0.022) {
  const d = vec(a, b), length = Math.hypot(...d), middle = a.map((v, k) => (v + b[k]) / 2);
  const p = cylinder(material, 0, 0, 0, diameter / 2, length, { axis: 'y', seg: 6, res: 10 });
  transform(p, { rotX: Math.acos(d[1] / length) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: middle });
}
// Ear clipping keeps wheel wells genuinely open and avoids overlapping boxes.
function triangulate(P) {
  const area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const direction = Math.sign(area), remaining = P.map((_, i) => i), result = [];
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  let guard = 0;
  while (remaining.length > 3 && guard++ < 2000) {
    let found = false;
    for (let i = 0; i < remaining.length; i++) {
      const a = remaining[(i + remaining.length - 1) % remaining.length], b = remaining[i], c = remaining[(i + 1) % remaining.length];
      if (turn(P[a], P[b], P[c]) * direction < 1e-10) continue;
      if (remaining.some(k => k !== a && k !== b && k !== c && turn(P[a], P[b], P[k]) * direction >= -1e-10 && turn(P[b], P[c], P[k]) * direction >= -1e-10 && turn(P[c], P[a], P[k]) * direction >= -1e-10)) continue;
      result.push([a, b, c]); remaining.splice(i, 1); found = true; break;
    }
    if (!found) throw Error('PRP142 profile triangulation failed');
  }
  result.push(remaining);
  return { triangles: result, direction };
}
function extrude(material, width, profile, bevel = 0.012) {
  const { triangles, direction } = triangulate(profile);
  const inward = profile.map((p, i) => {
    const prev = profile[(i + profile.length - 1) % profile.length], next = profile[(i + 1) % profile.length];
    const a = unit([-(p[1] - prev[1]) * direction, (p[0] - prev[0]) * direction]);
    const b = unit([-(next[1] - p[1]) * direction, (next[0] - p[0]) * direction]);
    const n = unit(a.map((v, k) => v + b[k])), scale = bevel / Math.max(0.35, n[0] * b[0] + n[1] * b[1]);
    return p.map((v, k) => v + n[k] * scale);
  });
  for (const side of [-1, 1]) for (const tri of triangles) {
    const v = tri.map(i => [side * width / 2, inward[i][1], inward[i][0]]);
    if (unit(cross(vec(v[0], v[1]), vec(v[0], v[2])))[0] * side < 0) v.reverse();
    polygon(material, v, null, [side, 0, 0]);
  }
  const rings = [[-width / 2, inward], [-width / 2 + bevel, profile], [width / 2 - bevel, profile], [width / 2, inward]];
  for (let r = 0; r < 3; r++) for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    const v = [[rings[r][0], rings[r][1][i][1], rings[r][1][i][0]], [rings[r][0], rings[r][1][j][1], rings[r][1][j][0]], [rings[r + 1][0], rings[r + 1][1][j][1], rings[r + 1][1][j][0]], [rings[r + 1][0], rings[r + 1][1][i][1], rings[r + 1][1][i][0]]];
    if (direction > 0) v.reverse();
    polygon(material, v);
  }
}
function tyre(x, y, z, radius, width) {
  const profile = [[0, -width / 2], [radius * 0.86, -width / 2], [radius, -width * 0.28], [radius, width * 0.28], [radius * 0.86, width / 2], [0, width / 2]];
  const p = { material: M.tyreSide, positions: [], normals: [], uvs: [], indices: [] };
  const seg = 16;
  profile.forEach(([r, xx], ring) => {
    const edge = ring === 0 || ring === 5, n = ring < 3 ? -1 : 1;
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI * 2 * i / seg, sn = Math.sin(a), co = Math.cos(a);
      p.positions.push(x + xx, y + co * r, z + sn * r);
      p.normals.push(...(edge ? [n, 0, 0] : unit([ring === 1 || ring === 4 ? n * 0.7 : 0, co, sn])));
      p.uvs.push(i / seg, (320 + 192 * (xx / width + 0.5)) / 512);
    }
  });
  for (let r = 0; r < profile.length - 1; r++) for (let i = 0; i < seg; i++) { if (r === 2) continue; const a = r * (seg + 1) + i, b = a + seg + 1; p.indices.push(a, a + 1, b, a + 1, b + 1, b); }
  p.box = { min: [x - width / 2, y - radius, z - radius], max: [x + width / 2, y + radius, z + radius] };
  allParts().push(p);
  const begin = 2 * (seg + 1), end = 4 * (seg + 1);
  const tread = { material: M.tyre, positions: p.positions.slice(begin * 3, end * 3), normals: p.normals.slice(begin * 3, end * 3), uvs: p.uvs.slice(begin * 2, end * 2), indices: [], box: { min: [...p.box.min], max: [...p.box.max] } };
  for (let i = 0; i < seg; i++) tread.indices.push(i, i + 1, i + seg + 1, i + 1, i + seg + 2, i + seg + 1);
  allParts().push(tread);
}
async function textures() {
  const white = PALETTE.white;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    <rect width="256" height="160" fill="#f4f6f6"/><path d="M12 157L110 0H150L52 160ZM170 160L256 20V49L188 160Z" fill="#fff"/>
    <path d="M0 147H256" stroke="#dce3e6" stroke-width="6"/>
    <rect x="5" y="166" width="246" height="68" rx="9" fill="#f8f4e8" stroke="#697a80" stroke-width="3"/>
    <text x="128" y="211" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="37" fill="#364b54">12가 1420</text>
    <circle cx="17" cy="199" r="3" fill="#8c999a"/><circle cx="239" cy="199" r="3" fill="#8c999a"/>
    <rect x="256" width="256" height="160" fill="#fff"/>
    <g transform="translate(384 80) scale(1.6 1)" fill="none" stroke="#829094"><circle r="69" stroke-width="4"/><circle r="52" stroke-width="2"/><circle r="15" stroke-width="4"/>
      ${Array.from({ length: 5 }, (_, i) => `<g transform="rotate(${i * 72})"><path d="M-7 -25L-14 -48Q0 -57 14 -48L7 -25Z" fill="#a2aca8" stroke-width="2"/><circle cx="0" cy="-22" r="3" fill="#6b8085"/></g>`).join('')}
    </g>
    <rect x="256" y="160" width="256" height="80" rx="10" fill="#677b80"/>
    ${[176, 191, 206, 221].map(y => `<path d="M266 ${y}H502" stroke="#b9c4c5" stroke-width="4"/>`).join('')}
    <rect y="240" width="128" height="64" fill="#fff"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 11} 243V301" stroke="#dbe0df" stroke-width="2"/>`).join('')}
    <rect x="128" y="240" width="128" height="64" rx="5" fill="#f8f4e8"/>
    <text x="192" y="264" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#657c7c">TOURING</text>
    <text x="192" y="291" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#4f686c">안전운전</text>
    <circle cx="288" cy="272" r="25" fill="#c9cecc" stroke="#7a8b8f" stroke-width="3"/><path d="M275 272H301M288 259V285" stroke="#788a91" stroke-width="4"/>
    <rect y="320" width="512" height="192" fill="#f5f5f2"/>
    ${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 32 - 20} 324L${i * 32 + 9} 366L${i * 32 - 20} 410M${i * 32 + 12} 415L${i * 32 + 40} 456L${i * 32 + 12} 505" fill="none" stroke="#b9c4c6" stroke-width="5"/>`).join('')}
  </svg>`;
  return [await paintTexture(white, { size: 128, chips: 1, seed: 142 }), await metalTexture(white, { size: 64, seed: 142 }), await drawing(atlas, 512, 512)];
}

export default async function make(row) {
  const c = ORIGINAL[row.short];
  if (!c) throw Error(`Unknown PRP142 vehicle ${row.short}`);
  const suv = row.short.includes('-suv-'), variant = Number(row.short.match(/-(\d{3})-v1$/)[1]) - 1;
  const L = (suv ? 2.75 : 2.8) + variant * 0.11, BW = 1.04 + variant * 0.025, CW = BW * 0.91;
  const offset = suv ? -0.10625 : 0, nose = offset - L / 2, tail = offset + L / 2;
  const axleY = suv ? 0.2827290945 : 0.2437319780, R = axleY;
  const wheelZ = [offset - L * 0.32, offset + L * 0.32];
  const bottom = suv ? 0.3427290945 : 0.343731978, top = bottom + 0.39;
  const cb = suv ? 0.7927290945 : 0.693731978, ch = (suv ? 0.51 : 0.47) + variant * 0.025, ct = cb + ch;
  const cf = offset - L * 0.26, cr = offset + L * (suv ? 0.23 : 0.36), rearSlope = suv ? 0.23 : 0.12;
  const frontAt = y => cf + 0.24 * ((y - cb) / ch), rearAt = y => cr - rearSlope * ((y - cb) / ch);
  const bodyProfile = [[nose, bottom], [nose, top - 0.15], [nose + L * 0.12, top], [tail - L * 0.1, top], [tail, top - 0.11], [tail, bottom]];
  const archR = R + 0.022, angle = Math.asin((bottom - axleY) / archR);
  for (const z of [...wheelZ].reverse()) for (let i = 0; i <= 8; i++) { const a = angle + (Math.PI - 2 * angle) * i / 8; bodyProfile.push([z + archR * Math.cos(a), axleY + archR * Math.sin(a)]); }
  extrude(M.body, BW, bodyProfile, 0.016);
  extrude(M.body, CW, [[cf, cb], [cf + 0.24, ct], [cr - rearSlope, ct], [cr, cb]], 0.018);
  // Original SUV has a raised deck and a short, taller passenger cabin.
  if (suv) roundedBox(M.body, 0, top + 0.025, offset, BW * 0.98, 0.08, L * 0.88, 0.025, small);
  roundedBox(M.seam, 0, bottom - 0.031, offset, BW * 0.74, 0.085, L * 0.84, 0.014, small);

  // Satin ivory hubs stay ivory. Painted bodies and mirrors keep each own hue.
  for (const xSide of [-1, 1]) for (const z of wheelZ) {
    const x = xSide * BW / 2;
    tyre(x, axleY, z, R, 0.16);
    const hx = xSide * (BW / 2 + 0.089);
    cylinder(M.hub, hx, axleY, z, R * 0.61, 0.02, { axis: 'x', seg: 16, res: 10 });
    sticker(M.hubPrint, tiles.hub, hx + xSide * 0.0105, axleY, z, R * 1.17, R * 1.17, xSide > 0 ? '+x' : '-x');
    cylinder(M.frame, hx + xSide * 0.014, axleY, z, R * 0.13, 0.014, { axis: 'x', seg: 8, res: 10 });
    // Narrow tyre moulding bead, plus geometric fender lip over the opening.
    for (let i = 0; i < 8; i++) {
      const a = angle + (Math.PI - 2 * angle) * i / 8, b = angle + (Math.PI - 2 * angle) * (i + 1) / 8;
      polygon(M.body, [[xSide * (BW / 2 + 0.001), axleY + Math.sin(a) * archR, z + Math.cos(a) * archR], [xSide * (BW / 2 + 0.001), axleY + Math.sin(b) * archR, z + Math.cos(b) * archR], [xSide * (BW / 2 + 0.001), axleY + Math.sin(b) * (archR + 0.016), z + Math.cos(b) * (archR + 0.016)], [xSide * (BW / 2 + 0.001), axleY + Math.sin(a) * (archR + 0.016), z + Math.cos(a) * (archR + 0.016)]], null, [xSide, 0, 0]);
    }
  }
  // Body-coloured mirror shells with recessed reflective inserts.
  for (const s of [-1, 1]) {
    roundedBox(M.seam, s * (CW / 2 + 0.04), cb + 0.08, cf + 0.17, 0.105, 0.025, 0.024, 0.008, small);
    roundedBox(M.body, s * (CW / 2 + 0.12), cb + 0.1, cf + 0.17, 0.11, 0.08, 0.1, 0.017, small);
    sticker(M.glass, tiles.glass, s * (CW / 2 + 0.12), cb + 0.1, cf + 0.221, 0.077, 0.052, '+z');
  }

  // Three side panes / doors on wagon, two on SUV, as in the catalog originals.
  const paneCount = suv ? 2 : 3, gl = cb + 0.07, gh = ct - 0.06;
  const start = cf + 0.055, end = cr - 0.055, step = (end - start) / paneCount;
  for (const s of [-1, 1]) for (let i = 0; i < paneCount; i++) {
    const left = start + i * step + (i ? 0.025 : 0), right = start + (i + 1) * step - (i < paneCount - 1 ? 0.025 : 0);
    const lt = left + (i === 0 ? 0.21 : 0), rt = right - (i === paneCount - 1 ? (suv ? 0.2 : 0.09) : 0);
    const x = s * (CW / 2 + 0.006);
    const pane = [[x, gl, left], [x, gl, right], [x, gh, rt], [x, gh, lt]];
    const zc = (left + right + lt + rt) / 4, yc = (gl + gh) / 2;
    const gasket = pane.map(([xx, y, z]) => [xx - s * 0.001, yc + (y - yc) * 1.045, zc + (z - zc) * 1.045]);
    polygon(M.seam, s > 0 ? gasket : gasket.reverse(), null, [s, 0, 0]);
    polygon(M.glass, s > 0 ? pane : pane.reverse(), tiles.glass, [s, 0, 0]);
    const seamX = s * (BW / 2 + 0.0012), seamZ = left - 0.02;
    decal(M.seam, seamX, (bottom + cb) / 2 + 0.035, seamZ, 0.006, cb - bottom - 0.02, s > 0 ? '+x' : '-x');
    const hz = right - 0.13;
    roundedBox(M.seam, s * (BW / 2 + 0.003), top - 0.098, hz, 0.007, 0.044, 0.15, 0.003, small);
    roundedBox(M.handle, s * (BW / 2 + 0.015), top - 0.094, hz, 0.024, 0.025, 0.13, 0.01, small);
  }
  // Windscreen and rear window follow the actual slanted cabin faces.
  for (const rear of [false, true]) {
    const at = rear ? rearAt : frontAt, sign = rear ? 1 : -1, width = CW * 0.86;
    const a = [[-width / 2, gl, at(gl) + sign * 0.006], [width / 2, gl, at(gl) + sign * 0.006], [width / 2, gh, at(gh) + sign * 0.006], [-width / 2, gh, at(gh) + sign * 0.006]];
    if (!rear) a.reverse();
    const centre = [(gl + gh) / 2, (at(gl) + at(gh)) / 2];
    const gasket = a.map(([x, y, z]) => [x * 1.035, centre[0] + (y - centre[0]) * 1.045, centre[1] + (z - centre[1]) * 1.045 - sign * 0.001]);
    polygon(M.seam, gasket);
    polygon(M.glass, a, tiles.glass);
    const wiperY = gl + 0.027, wz = at(wiperY) + sign * 0.014;
    for (const x of rear ? [0] : [-CW * 0.22, CW * 0.2]) beam(M.seam, [x - 0.105, wiperY, wz], [x + 0.09, wiperY + 0.025, at(wiperY + 0.025) + sign * 0.014], 0.009);
  }

  // Original grey roof rack: raised perimeter, feet, fasteners, 1 / 2 / 3 slats.
  const rackHalf = BW * (suv ? 0.325 : 0.335), rackZ = offset + (suv ? 0.25 : 0.24), rackD = suv ? 0.75 : 1.05;
  const rackY = row.h - 0.012;
  for (const s of [-1, 1]) for (const end of [-1, 1]) {
    const x = s * rackHalf, z = rackZ + end * rackD / 2;
    const footZ = Math.min(z, cr - rearSlope - 0.045), footX = suv && end > 0 ? s * (CW / 2 - 0.04) : x;
    roundedBox(M.frame, footX, ct + 0.006, footZ, 0.068, 0.022, 0.077, 0.009, small);
    beam(M.frame, [footX, ct + 0.011, footZ], [x, rackY, z], 0.018);
    sticker(M.frame, tiles.screw, footX, ct + 0.018, footZ, 0.028, 0.028, 'up');
  }
  for (const s of [-1, 1]) beam(M.frame, [s * rackHalf, rackY, rackZ - rackD / 2], [s * rackHalf, rackY, rackZ + rackD / 2], 0.024);
  for (const end of [-1, 1]) beam(M.frame, [-rackHalf, rackY, rackZ + end * rackD / 2], [rackHalf, rackY, rackZ + end * rackD / 2], 0.024);
  for (let i = 1; i <= variant + 1; i++) beam(M.frame, [-rackHalf, rackY - 0.005, rackZ - rackD / 2 + rackD * i / (variant + 2)], [rackHalf, rackY - 0.005, rackZ - rackD / 2 + rackD * i / (variant + 2)], 0.021);

  // Bumpers, small fluted lenses and number plates retain original positions.
  const lampY = (suv ? 0.6727290945 : 0.573731978), bumperY = suv ? 0.5227290945 : 0.423731978;
  for (const rear of [false, true]) {
    const sign = rear ? 1 : -1, z = rear ? tail : nose;
    roundedBox(M.frame, 0, bumperY, z + sign * 0.025, BW * 0.9, 0.08, 0.07, 0.018, small);
    for (const s of [-1, 1]) {
      const x = s * (BW * 0.32), lm = rear ? M.tail : M.head;
      roundedBox(lm, x, lampY, z + sign * 0.055, 0.17, 0.09, 0.025, 0.014, small);
      sticker(lm, tiles.lens, x, lampY, z + sign * 0.06755, 0.147, 0.066, rear ? '+z' : '-z').decal = false;
    }
    sticker(M.plate, tiles.plate, 0, bumperY + 0.001, z + sign * 0.0605, 0.285, 0.087, rear ? '+z' : '-z');
    if (!rear) sticker(M.grille, tiles.grille, 0, lampY, z - 0.068, 0.36, 0.086, '-z').decal = false;
  }
  // Fine shut lines on the bonnet and rear deck, with a small touring badge.
  const hoodY = z => top - 0.15 + ((z - nose) / (L * 0.12)) * 0.15;
  for (const s of [-1, 1]) {
    const x = s * BW * 0.38, z0 = nose + 0.13, z1 = cf - 0.03;
    const ya = z0 < nose + L * 0.12 ? hoodY(z0) : top;
    polygon(M.seam, [[x - 0.002, ya + 0.001, z0], [x + 0.002, ya + 0.001, z0], [x + 0.002, top + 0.001, z1], [x - 0.002, top + 0.001, z1]]);
    const between = wheelZ[1] - wheelZ[0] - R * 2.08;
    roundedBox(M.frame, s * (BW / 2 + 0.012), bottom + 0.002, offset, 0.055, 0.035, between, 0.011, small);
  }
  sticker(M.badge, tiles.badge, BW * 0.26, top + 0.0018 + (suv ? 0.065 : 0), cf - 0.15, 0.16, 0.08, 'up');
  const lidZ = tail - L * 0.057, lidY = top - 0.11 * (1 - (tail - lidZ) / (L * 0.1));
  polygon(M.seam, [[-BW * 0.37, lidY + 0.001, lidZ - 0.002], [BW * 0.37, lidY + 0.001, lidZ - 0.002], [BW * 0.37, lidY + 0.003, lidZ + 0.002], [-BW * 0.37, lidY + 0.003, lidZ + 0.002]], null, [0, 1, 0]);
  roundedBox(M.handle, 0, lampY + 0.027, tail + 0.009, 0.125, 0.017, 0.018, 0.006, small);
  cylinder(M.frame, 0.094, lampY + 0.025, tail + 0.004, 0.011, 0.009, { axis: 'z', seg: 6, res: 10 });
  // A flush fuel flap and key slot on the right rear quarter.
  sticker(M.frame, tiles.screw, BW / 2 + 0.002, top - 0.069, wheelZ[1] + 0.31, 0.072, 0.072, '+x');
  if (suv) {
    // Preserve the unusual x-axis, edge-on spare wheel used by the original.
    const spareZ = tail + 0.05, spareY = 0.6927290945;
    roundedBox(M.frame, 0, spareY - 0.065, tail + 0.007, 0.16, 0.15, 0.09, 0.015, small);
    tyre(0, spareY, spareZ, 0.23, 0.12);
    cylinder(M.hub, 0.064, spareY, spareZ, 0.125, 0.012, { axis: 'x', seg: 12, res: 10 });
    sticker(M.hubPrint, tiles.hub, 0.0705, spareY, spareZ, 0.234, 0.234, '+x');
  }

  // Match catalog to floating-point precision, not merely build's 4% tolerance.
  const parts = allParts();
  const min = [0, 1, 2].map(k => Math.min(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => (v - centre[i % 3]) * scale[i % 3]);
    p.normals = p.normals.flatMap((_, i) => i % 3 ? [] : unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const color = (key, factor = 1) => [...c[key].map(v => v * factor), 1];
  const coat = 1 / Math.pow(PALETTE.white[0] / 255, 2.2);
  return {
    materials: [
      { name: 'Original body enamel', color: color('body', coat), texture: 0 },
      { name: 'Original blue charcoal tyre rubber', color: color('tyre', 1.05), texture: 2 },
      { name: 'Original grey roof rack and bumpers', color: color('frame', coat), texture: 1 },
      { name: 'Original ivory wheel hubs', color: color('hub', coat), texture: 1 },
      { name: 'Original blue opaque glass', color: color('glass', 1.06), texture: 2 },
      { name: 'Original ivory door handles', color: color('handle', coat), texture: 1 },
      { name: 'Original warm headlamps', color: color('head'), texture: 2 },
      { name: 'Original red tail lamps', color: color('tail'), texture: 2 },
      { name: 'Recessed panel gaps and window seals', color: [0.11697, 0.18447, 0.22697, 1] },
      { name: 'Korean number plate', texture: 2 },
      { name: 'Recessed radiator grille', color: color('frame'), texture: 2 },
      { name: 'Touring safety badge', texture: 2 },
      { name: 'Ivory hub stamped spokes and lug nuts', color: color('hub'), texture: 2 },
      { name: 'Smooth original charcoal tyre sidewalls', color: color('tyre', coat), texture: 0 },
    ],
    textures: await textures(),
    bake: { strength: 0.16, far: 0.14 },
  };
}
