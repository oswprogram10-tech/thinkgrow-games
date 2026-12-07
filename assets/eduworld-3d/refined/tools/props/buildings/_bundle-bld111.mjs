// City life and agriculture museums. A retains the low hipped roof and full
// front veranda; B keeps the parapet roof pavilion and its distinct entry form.
import { allParts, box, roundedBox, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const css = c => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 100 };

let atlasPromise;
let displayPromise;
let woodPromise;
function displayAtlas() {
  displayPromise ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="rgb(159,207,197)"/>
    <g fill="${css(P.ivory)}" opacity=".65"><path d="M0 0h9v128H0zM119 0h9v128h-9zM128 0h9v128h-9zM247 0h9v128h-9z"/></g>
    <g stroke="${css(P.teal)}" stroke-width="2" opacity=".8">
      <path d="M15 103h98v8H15z" fill="${css(P.clay)}"/>
      <path d="M22 65h17v36H22z" fill="${css(P.peach)}"/><path d="M42 72h13v29H42z" fill="${css(P.butter)}"/>
      <path d="M58 57h17v44H58z" fill="${css(P.lilac)}"/><path d="M78 69h11v32H78z" fill="${css(P.ivory)}"/>
      <path d="M92 61h13v40H92z" fill="${css(P.sky)}"/>
      <path d="M29 49V32h21v17m-25-17 15-13 15 13" fill="${css(P.sand)}"/>
      <path d="M35 39h8v10h-8" fill="${css(P.mint)}"/>
      <path d="M142 103h100v8H142z" fill="${css(P.clay)}"/>
      <path d="M152 82h32l-5 20h-22zM202 85h26l-4 17h-18z" fill="${css(P.butter)}"/>
      <path d="M168 84V34m-8 48-5-35m22 35 7-37M215 86V51m-5 35-8-25m19 25 8-29" fill="none"/>
      <g fill="${css(P.butter)}"><ellipse cx="168" cy="40" rx="5" ry="12"/><ellipse cx="155" cy="50" rx="5" ry="10"/><ellipse cx="183" cy="47" rx="5" ry="11"/><ellipse cx="215" cy="55" rx="5" ry="10"/><ellipse cx="203" cy="63" rx="5" ry="10"/><ellipse cx="228" cy="59" rx="5" ry="10"/></g>
    </g>
  </svg>`, 256, 128);
  return displayPromise;
}

function museumAtlas() {
  atlasPromise ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${css(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <g transform="translate(0 0)"><rect x="3" y="3" width="506" height="82" rx="9" fill="${css(P.teal)}" stroke="${css(P.brass)}" stroke-width="5"/><path d="M24 62h54M42 60l12-36 14 36m-19-15h17" fill="none" stroke="${css(P.butter)}" stroke-width="5" stroke-linecap="round"/><text x="302" y="42" font-size="37" font-weight="bold" fill="${css(P.ivory)}">도시생활박물관</text><text x="302" y="68" font-size="16" fill="${css(P.butter)}">도시의 하루와 이웃의 이야기</text></g>
      <g transform="translate(0 96)"><rect x="3" y="3" width="506" height="82" rx="9" fill="${css(P.navy)}" stroke="${css(P.ivory)}" stroke-width="5"/><path d="M24 62h54M42 60l12-36 14 36m-19-15h17" fill="none" stroke="${css(P.butter)}" stroke-width="5" stroke-linecap="round"/><text x="302" y="42" font-size="37" font-weight="bold" fill="${css(P.ivory)}">도시생활박물관</text><text x="302" y="68" font-size="16" fill="${css(P.butter)}">확장전시 · 생활자료실</text></g>
      <g transform="translate(0 192)"><rect x="3" y="3" width="506" height="82" rx="9" fill="${css(P.clay)}" stroke="${css(P.butter)}" stroke-width="5"/><path d="M24 62h54M30 56q13-19 27 0t27 0M42 54V35m15 19V29" fill="none" stroke="${css(P.ivory)}" stroke-width="4" stroke-linecap="round"/><text x="302" y="42" font-size="42" font-weight="bold" fill="${css(P.ivory)}">농업박물관</text><text x="302" y="68" font-size="16" fill="${css(P.butter)}">논밭에서 식탁까지</text></g>
      <g transform="translate(0 288)"><rect x="3" y="3" width="506" height="82" rx="9" fill="${css(P.teal)}" stroke="${css(P.peach)}" stroke-width="5"/><path d="M24 62h54M30 56q13-19 27 0t27 0M42 54V35m15 19V29" fill="none" stroke="${css(P.ivory)}" stroke-width="4" stroke-linecap="round"/><text x="302" y="42" font-size="42" font-weight="bold" fill="${css(P.ivory)}">농업박물관</text><text x="302" y="68" font-size="16" fill="${css(P.peach)}">확장전시 · 농촌기록관</text></g>
      <g transform="translate(8 392)"><rect width="238" height="108" rx="9" fill="${css(P.butter)}" stroke="${css(P.teal)}" stroke-width="5"/><text x="119" y="45" font-size="31" font-weight="bold" fill="${css(P.navy)}">12-7</text><text x="119" y="76" font-size="18" fill="${css(P.charcoal)}">관람안내 · 10–18시</text></g>
      <g transform="translate(266 392)"><rect width="238" height="108" rx="9" fill="${css(P.sage)}" stroke="${css(P.clay)}" stroke-width="5"/><text x="119" y="45" font-size="31" font-weight="bold" fill="${css(P.navy)}">12-8</text><text x="119" y="76" font-size="18" fill="${css(P.charcoal)}">전시관 · 모두 환영</text></g>
    </g>
  </svg>`, 512, 512);
  return atlasPromise;
}

function atlasDecal(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

function polygon(material, points, outward) {
  let q = points.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  if (n.reduce((s, v, i) => s + v * outward[i], 0) < 0) {
    q = [q[0], ...q.slice(1).reverse()];
    n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  }
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len);
  const positions = q.flat(), normals = q.flatMap(() => normal), uvs = q.flatMap(p => [p[0], p[2]]), indices = [];
  for (let i = 1; i < q.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...q.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...q.map(p => p[k])));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function hipRoof(M, cx, z0, z1, width, eaveY, peakY, ridgeRatio = 0.46) {
  const x0 = cx - width / 2, x1 = cx + width / 2, cz = (z0 + z1) / 2;
  const rx0 = cx - width * ridgeRatio / 2, rx1 = cx + width * ridgeRatio / 2;
  const d = z1 - z0;
  box(M.roof, cx, eaveY - 0.055, (z0 + z1) / 2, width - 0.10, 0.11, d - 0.10);
  polygon(M.roof, [[x0, eaveY, z1], [x1, eaveY, z1], [rx1, peakY, cz], [rx0, peakY, cz]], [0, 1, 1]);
  polygon(M.roof, [[x1, eaveY, z0], [x0, eaveY, z0], [rx0, peakY, cz], [rx1, peakY, cz]], [0, 1, -1]);
  polygon(M.roof, [[x0, eaveY, z0], [x0, eaveY, z1], [rx0, peakY, cz]], [-1, 1, 0]);
  polygon(M.roof, [[x1, eaveY, z1], [x1, eaveY, z0], [rx1, peakY, cz]], [1, 1, 0]);
  for (const z of [z0, z1]) box(M.roofEdge, cx, eaveY - 0.015, z + (z0 === z ? 0.045 : -0.045), width, 0.12, 0.09);
  for (const x of [x0 + 0.045, x1 - 0.045]) box(M.roofEdge, x, eaveY - 0.015, cz, 0.09, 0.12, d - 0.08);
  box(M.roof, cx, peakY - 0.025, cz, width * ridgeRatio, 0.05, 0.06);
}

function roundDome(M, cx, cz, radius, eaveY, topY) {
  const rings = [[radius, eaveY], [radius * 0.97, eaveY + 0.11], [radius * 0.82, eaveY + 0.30],
    [radius * 0.59, eaveY + 0.47], [radius * 0.31, eaveY + 0.58], [0, topY]];
  const seg = 16, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < rings.length; j++) {
    const [r, y] = rings[j], lo = rings[Math.max(0, j - 1)], hi = rings[Math.min(rings.length - 1, j + 1)];
    const dr = hi[0] - lo[0], dy = hi[1] - lo[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, y, cz + r * s);
      normals.push(dy * c / len, -dr / len, dy * s / len);
      uvs.push(i / seg, j / (rings.length - 1));
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min: [cx - radius, eaveY, cz - radius], max: [cx + radius, topY, cz + radius] } });
}

function frontWindow(M, x, faceZ, w, h = 1.12, cy = 1.82, facing = 1) {
  const start = allParts().length;
  box(M.trim, x, cy, faceZ + 0.037, w + 0.16, h + 0.16, 0.075);
  box(M.glass, x, cy, faceZ + 0.086, w - 0.08, h - 0.08, 0.026);
  atlasDecal(M.display, [M.farm ? 256 : 0, 0, 256, 512], x, cy, faceZ + 0.103, w - 0.10, h - 0.10);
  const railZ = faceZ + 0.116;
  for (const s of [-1, 1]) box(M.ivory, x + s * (w / 2 - 0.025), cy, railZ, 0.07, h + 0.15, 0.055);
  for (const s of [-1, 1]) box(M.ivory, x, cy + s * (h / 2 - 0.025), railZ, w + 0.15, 0.07, 0.055);
  box(M.trim, x, cy, railZ + 0.035, 0.045, h - 0.08, 0.04);
  box(M.trim, x, cy - 0.04, railZ + 0.036, w - 0.08, 0.04, 0.04);
  box(M.stone, x, cy - h / 2 - 0.12, faceZ + 0.09, w + 0.22, 0.10, 0.20);
  if (facing < 0) for (const part of allParts().slice(start)) transform(part, { rotY: 180, about: [x, cy, faceZ] });
}

function sideWindow(M, sideX, z, w = 0.94, h = 1.05, cy = 1.85) {
  const s = Math.sign(sideX), x = sideX + s * 0.035;
  box(M.trim, x, cy, z, 0.075, h + 0.15, w + 0.15);
  box(M.glass, x + s * 0.048, cy, z, 0.026, h - 0.08, w - 0.08);
  atlasDecal(M.display, [M.farm ? 256 : 0, 0, 256, 512], x + s * 0.064, cy, z, w - 0.10, h - 0.10, s > 0 ? '+x' : '-x');
  for (const t of [-1, 1]) box(M.ivory, x + s * 0.084, cy, z + t * (w / 2 - 0.025), 0.055, h + 0.14, 0.07);
  for (const t of [-1, 1]) box(M.ivory, x + s * 0.084, cy + t * (h / 2 - 0.025), z, 0.055, 0.07, w + 0.14);
  box(M.trim, x + s * 0.112, cy, z, 0.035, h - 0.08, 0.04);
  box(M.stone, sideX + s * 0.10, cy - h / 2 - 0.12, z, 0.20, 0.10, w + 0.22);
}

function address(M, x, y, z, farm = false) {
  box(M.accent, x, y, z, 0.62, 0.34, 0.055);
  atlasDecal(M.atlas, farm ? [266, 392, 238, 108] : [8, 392, 238, 108], x, y, z + 0.031, 0.55, 0.27);
}

function sign(M, x, y, z, width, type, variant) {
  const rowY = type === 'city' ? (variant ? 99 : 3) : (variant ? 291 : 195);
  box(M.wood, x, y, z, width + 0.14, 0.61, 0.12);
  box(M.accent, x, y, z + 0.067, width + 0.02, 0.49, 0.026);
  atlasDecal(M.atlas, [0, rowY, 512, 82], x, y, z + 0.083, width, 0.43);
}

function door(M, x, faceZ, { width = 1.18, height = 2.02, signY = 2.52, nameWidth = 3.0, type, variant, farm } = {}) {
  // Outer face stays on the entrance line. Separate jamb, leaf, glass and pulls
  // leave visible depth at the threshold instead of a single flat panel.
  for (const sx of [-1, 1]) box(M.trim, x + sx * (width / 2 + 0.055), height / 2 + 0.18, faceZ - 0.025, 0.11, height + 0.12, 0.12);
  box(M.trim, x, height + 0.20, faceZ - 0.025, width, 0.12, 0.12);
  box(M.door, x, height / 2 + 0.18, faceZ - 0.012, width, height, 0.075);
  for (const sx of [-1, 1]) {
    box(M.glass, x + sx * width * 0.23, 1.42, faceZ + 0.033, width * 0.34, 0.78, 0.018);
    box(M.brass, x + sx * width * 0.37, 1.04, faceZ + 0.06, 0.035, 0.26, 0.04);
    box(M.trim, x + sx * width * 0.23, 0.51, faceZ + 0.045, width * 0.34, 0.30, 0.025);
  }
  box(M.ivory, x, 1.42, faceZ + 0.051, 0.035, 0.81, 0.024);
  box(M.brass, x, 0.19, faceZ - 0.03, width + 0.18, 0.07, 0.12);
  sign(M, x, signY, faceZ - 0.03, nameWidth, type, variant);
  box(M.trim, x - width * 0.85, 1.62, faceZ - 0.10, 0.64, 0.36, 0.10);
  address(M, x - width * 0.85, 1.62, faceZ - 0.03, farm);
  // A warm wall lamp beside the door, with a short hood and a glowing lens.
  box(M.metal, x + width * 0.59, 2.10, faceZ - 0.04, 0.16, 0.24, 0.08);
  box(M.butter, x + width * 0.59, 2.08, faceZ + 0.014, 0.105, 0.13, 0.035);
  box(M.metal, x + width * 0.59, 2.19, faceZ + 0.005, 0.20, 0.035, 0.095);
}

function pot(M, x, z, scale = 1, flower = false) {
  const r = 0.17 * scale, h = 0.30 * scale;
  cylinder(M.clay, x, h / 2, z, r, h, { seg: 8, res: 0.25 });
  cylinder(M.ivory, x, h - 0.018 * scale, z, r + 0.025 * scale, 0.045 * scale, { seg: 8, res: 0.25 });
  cylinder(M.soil, x, h + 0.006, z, r * 0.82, 0.018, { seg: 8, res: 0.25 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.2, xx = x + Math.cos(a) * 0.09 * scale, zz = z + Math.sin(a) * 0.09 * scale;
    const leaf = roundedBox(M.leaf, xx, h + 0.12 * scale, zz, 0.17 * scale, 0.28 * scale, 0.10 * scale, 0.035, soft);
    transform(leaf, { rotZ: (i % 2 ? 1 : -1) * 24, about: [xx, h + 0.12 * scale, zz] });
    if (flower) cylinder(i % 2 ? M.butter : M.blush, xx, h + 0.27 * scale, zz, 0.055 * scale, 0.045, { seg: 8, res: 0.2 });
  }
}

function bench(M, x, z, width = 1.15) {
  for (const sx of [-1, 1]) {
    box(M.metal, x + sx * (width / 2 - 0.13), 0.21, z, 0.06, 0.42, 0.34);
    box(M.metal, x + sx * (width / 2 - 0.13), 0.52, z - 0.13, 0.045, 0.46, 0.045);
  }
  for (let i = 0; i < 3; i++) roundedBox(M.wood, x, 0.43, z - 0.11 + i * 0.11, width, 0.055, 0.10, 0.012, soft);
  for (let i = 0; i < 2; i++) box(M.wood, x, 0.60 + i * 0.13, z - 0.13, width, 0.095, 0.045);
}

function bin(M, x, z) {
  roundedBox(M.accent, x, 0.29, z, 0.38, 0.58, 0.34, 0.035, soft);
  box(M.metal, x, 0.61, z, 0.42, 0.065, 0.38);
  box(M.dark, x, 0.626, z + 0.055, 0.22, 0.026, 0.10);
  box(M.ivory, x, 0.37, z + 0.176, 0.22, 0.13, 0.016);
}

function bikeRack(M, x, z) {
  for (const sx of [-0.23, 0.23]) {
    box(M.metal, x + sx, 0.24, z, 0.035, 0.47, 0.04);
  }
  cylinder(M.metal, x, 0.49, z, 0.035, 0.46, { axis: 'x', seg: 8, res: 0.5 });
}

function guttersAndPipes(M, row, body, flat = false) {
  const { w, d } = row;
  const side = body.sideX, back = body.backZ;
  if (flat) {
    for (const sx of [-1, 1]) box(M.metal, sx * (w / 2 - 0.08), 3.77, (back + body.frontZ) / 2, 0.05, 0.05, body.frontZ - back);
  } else {
    for (const z of [body.roofBack + 0.045, body.roofFront - 0.045]) box(M.metal, 0, body.eaveY - 0.09, z, w - 0.04, 0.07, 0.07);
  }
  for (const sx of [-1, 1]) {
    const x = sx * (side - 0.08), z = back - 0.055;
    cylinder(M.metal, x, (body.wallTop + 0.22) / 2, z, 0.035, body.wallTop - 0.22, { seg: 8, res: 0.3 });
    for (const y of [0.58, 1.72, body.wallTop - 0.22]) box(M.ivory, x, y, z + 0.015, 0.10, 0.035, 0.14);
    if (!flat) box(M.metal, x, body.eaveY - 0.09, (z + body.roofBack + 0.045) / 2, 0.07, 0.07, z - body.roofBack + 0.025);
  }
}

function airConditioner(M, x, wallZ, y = 1.26) {
  // Compact condenser on a pair of brackets; the fan is a separate inset grille.
  for (const z of [wallZ - 0.30, wallZ + 0.30]) box(M.metal, x, y - 0.29, z, 0.25, 0.08, 0.10);
  roundedBox(M.ivory, x + 0.045, y, wallZ, 0.18, 0.52, 0.82, 0.025, soft);
  cylinder(M.metal, x + 0.15, y, wallZ, 0.20, 0.025, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(M.steel, x + 0.169, y, wallZ, 0.14, 0.014, { axis: 'x', seg: 10, res: 0.2 });
  for (let i = -2; i <= 2; i++) box(M.metal, x + 0.184, y + i * 0.045, wallZ, 0.014, 0.012, 0.32);
  box(M.metal, x + 0.13, y + 0.20, wallZ, 0.04, 0.04, 0.87);
}

function museumArtifacts(M, body, type) {
  if (type === 'city') {
    // A station-style clock recalls the museum's everyday-city collection.
    const x = body.sideX + 0.06, y = 2.58, z = body.bodyZ;
    cylinder(M.brass, x, y, z, 0.29, 0.12, { axis: 'x', seg: 16, res: 1 });
    cylinder(M.ivory, x + 0.068, y, z, 0.25, 0.02, { axis: 'x', seg: 16, res: 1 });
    box(M.door, x + 0.085, y + 0.065, z, 0.012, 0.14, 0.025);
    box(M.door, x + 0.087, y, z - 0.06, 0.012, 0.025, 0.14);
    for (const s of [-1, 1]) {
      box(M.brass, x + 0.085, y + s * 0.215, z, 0.012, 0.035, 0.025);
      box(M.brass, x + 0.085, y, z + s * 0.215, 0.012, 0.025, 0.035);
    }
  } else {
    // A real open-spoked harvest wheel hangs on a hub fixed into the side wall.
    const x = body.sideX + 0.07, y = 2.59, z = body.bodyZ, outer = 0.36, inner = 0.29;
    cylinder(M.brass, x, y, z, outer, 0.07, { axis: 'x', seg: 12, caps: false, res: 1 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2;
      polygon(M.wood, [[x + 0.035, y + Math.cos(a) * inner, z + Math.sin(a) * inner],
        [x + 0.035, y + Math.cos(a) * outer, z + Math.sin(a) * outer],
        [x + 0.035, y + Math.cos(b) * outer, z + Math.sin(b) * outer],
        [x + 0.035, y + Math.cos(b) * inner, z + Math.sin(b) * inner]], [1, 0, 0]);
    }
    for (const angle of [0, 60, 120]) {
      const spoke = box(M.wood, x + 0.018, y, z, 0.04, 0.04, inner * 2 + 0.025);
      transform(spoke, { rotX: angle, about: [x, y, z] });
    }
    cylinder(M.brass, body.sideX + 0.058, y, z, 0.065, 0.116, { axis: 'x', seg: 8, res: 1 });
    box(M.wood, body.sideX + 0.04, y - 0.46, z, 0.08, 0.12, 0.62);
    box(M.ivory, body.sideX + 0.087, y - 0.46, z, 0.014, 0.075, 0.53);
  }
}

function frontFacade(M, row, layout) {
  const { w, d } = row, { frontZ, bodyW, type, variant, farm, doorZ, doorWidth = 1.18 } = layout;
  const face = frontZ;
  const winW = variant ? 1.34 : 1.28;
  for (const x of [-bodyW * 0.29, bodyW * 0.29]) frontWindow(M, x, face, winW, 1.10, 1.73);
  if (variant && type === 'city') {
    // The original rounded museum entry projects in front of the planar hall.
    const zc = layout.roundZ, r = layout.roundR;
      cylinder(M.wall, row.entrance.x, 1.485, zc, r, 2.65, { seg: 20, res: 0.8 });
      cylinder(M.stone, row.entrance.x, 0.16, zc, r + 0.025, 0.16, { seg: 20, res: 0.8 });
      roundDome(M, row.entrance.x, zc, r + 0.12, 2.81, 3.56);
      const faceZ = doorZ;
      box(M.wall, row.entrance.x, 1.44, faceZ - 0.25, 1.58, 2.56, 0.42);
    door(M, row.entrance.x, faceZ, { width: 1.24, height: 2.01, signY: 2.48, nameWidth: 1.85, type, variant, farm });
      for (const sx of [-1, 1]) {
        const theta = sx * 47 * Math.PI / 180;
        const wx = row.entrance.x + Math.sin(theta) * r, wz = zc + Math.cos(theta) * r;
        const start = allParts().length;
        frontWindow(M, wx, wz, 0.52, 1.02, 1.48);
        for (const part of allParts().slice(start)) transform(part, { rotY: sx * 47, about: [wx, 1.48, wz] });
      }
  } else {
    const faceDoor = variant ? doorZ : doorZ;
    if (!variant || type === 'farm') {
      // A's door is at the canopy's outer edge; short side cheeks tie it back
      // to the original front wall while leaving the veranda open.
      const cheekBack = face + 0.01, cheekFront = faceDoor - 0.07, cheekD = Math.max(0.12, cheekFront - cheekBack);
      for (const sx of [-1, 1]) box(M.trim, row.entrance.x + sx * (doorWidth / 2 + 0.085), 1.14, (cheekBack + cheekFront) / 2, 0.13, 2.16, cheekD);
      box(M.wall, row.entrance.x, 2.52, (cheekBack + cheekFront) / 2, doorWidth + 0.30, 0.64, cheekD);
    }
    door(M, row.entrance.x, faceDoor, { width: doorWidth, height: 2.01, signY: 2.48, nameWidth: type === 'city' ? 3.0 : 2.65, type, variant, farm });
  }
}

function sharedStreetDetails(M, row, layout) {
  const { w, d } = row, z = layout.streetZ;
  const plantX = w / 2 - 0.62;
  pot(M, -plantX, z, 0.92, true);
  pot(M, plantX, z, 1.00, false);
  bench(M, w / 2 - 1.52, z - 0.08, 1.10);
  bin(M, -w / 2 + 1.35, z);
  bikeRack(M, -w / 2 + 2.20, z + 0.04);
  // Two actual shallow steps meet the door threshold and remain within bounds.
  const front = layout.doorZ, stairW = 1.44;
  box(M.stone, row.entrance.x, 0.075, front - 0.10, stairW, 0.15, 0.26);
  const stepFront = Math.min(d / 2, front + 0.10);
  const stepD = Math.max(0.10, stepFront - (front - 0.02));
  box(M.ivory, row.entrance.x, 0.15, front - 0.02 + stepD / 2, stairW, 0.12, stepD);
}

function exhibitPlaques(M, row, layout) {
  const { bodyW, frontZ, sideX, backZ, type, variant } = layout;
  // Small framed exhibit posters break up the long wall without mottling it.
  for (const side of [-1, 1]) {
    const x = side * (bodyW / 2 + 0.055), y = 2.76, z = frontZ - 0.58;
    box(M.wood, x, y, z, 0.10, 0.58, 0.84);
    box(M.accent, x + side * 0.057, y, z, 0.025, 0.48, 0.74);
    box(M.ivory, x + side * 0.076, y, z, 0.014, 0.38, 0.64);
    for (let i = 0; i < 4; i++) box(M.brass, x + side * 0.088, 2.65 + i * 0.07, z, 0.014, 0.018, 0.50);
  }
  const backY = 1.80;
  for (const x of [-bodyW * 0.34, bodyW * 0.34]) frontWindow(M, x, backZ, 0.80, 1.15, 1.34, -1);
  // Side gallery windows and caption strips.
  for (const s of [-1, 1]) {
    const sx = s * sideX;
    for (const z of [backZ + 1.42, frontZ - 1.34]) sideWindow(M, sx, z, 0.94, 1.03, 1.79);
  }
  // A discreet illustrated information panel sits beside the door.
  const px = row.entrance.x + (row.entrance.x >= 0 ? -1 : 1) * 1.20;
  const pz = frontZ + 0.075;
  box(M.wood, px, 1.82, pz, 0.58, 0.82, 0.07);
  box(M.ivory, px, 1.82, pz + 0.045, 0.48, 0.72, 0.018);
  for (let i = 0; i < 4; i++) box(M.accent, px, 2.06 - i * 0.13, pz + 0.061, 0.34 - (i % 2) * 0.07, 0.025, 0.014);
}

function rooftopDetails(M, row, variant, type, bounds) {
  const { w, d } = row, { backZ, frontZ } = bounds;
  if (!variant) {
    // Two compact capped vents sit on the rear roof slope and remain below the ridge.
    for (const x of [-w * 0.26, w * 0.26]) {
      const y = bounds.eaveY + 0.22, z = bounds.roofBack + 0.57;
      cylinder(M.metal, x, y, z, 0.11, 0.34, { seg: 8, res: 0.4 });
      cylinder(M.ivory, x, y + 0.19, z, 0.17, 0.055, { seg: 8, res: 0.4 });
    }
  } else {
    // Korean rooftop water tank and two short ventilation stacks on the flat deck.
    const x = w / 2 - 1.02, z = backZ + 1.10;
    box(M.stone, x, 3.87, z, 0.96, 0.12, 0.92);
    for (const sx of [-0.31, 0.31]) box(M.metal, x + sx, 4.07, z, 0.07, 0.28, 0.07);
    cylinder(M.tank, x, 4.45, z, 0.38, 0.48, { seg: 10, res: 0.6 });
    cylinder(M.ivory, x, 4.71, z, 0.39, 0.055, { seg: 10, res: 0.6 });
    cylinder(M.accent, x, 4.28, z, 0.39, 0.06, { seg: 10, res: 0.6 });
    for (const vx of [x - 0.72, x - 0.26]) {
      box(M.stone, vx, 3.87, z + 1.02, 0.27, 0.12, 0.28);
      cylinder(M.metal, vx, 4.07, z + 1.02, 0.085, 0.30, { seg: 8, res: 0.4 });
      cylinder(M.ivory, vx, 4.24, z + 1.02, 0.14, 0.045, { seg: 8, res: 0.4 });
    }
  }
}

function materialsFor(type, variant) {
  const palette = type === 'city'
    ? (variant ? { wall: P.peach, roof: P.navy, accent: P.lilac, door: P.teal, trim: P.ivory, stone: P.sand } : { wall: P.butter, roof: P.teal, accent: P.navy, door: P.navy, trim: P.ivory, stone: P.sand })
    : (variant ? { wall: P.sky, roof: P.teal, accent: P.clay, door: P.navy, trim: P.ivory, stone: P.sand } : { wall: P.sage, roof: P.clay, accent: P.teal, door: P.navy, trim: P.ivory, stone: P.sand });
  const materials = [], M = {};
  const put = (name, c) => { M[name] = materials.push({ name, color: linear(c) }) - 1; };
  for (const [name, color] of Object.entries({
    wall: palette.wall, roof: palette.roof, roofEdge: type === 'farm' && !variant ? P.navy : palette.accent,
    accent: palette.accent, door: palette.door, trim: palette.trim, ivory: P.ivory,
    glass: P.mint, stone: palette.stone, wood: P.clay, metal: P.charcoal,
    steel: P.steel, brass: P.brass, butter: P.butter, clay: P.clay,
    blush: P.blush, leaf: type === 'farm' ? P.sage : P.teal,
    soil: P.charcoal, dark: P.charcoal, tank: variant ? P.sage : P.mint,
  })) put(name, color);
  // Original opaque museum glazing, kept as a clean, flat mint pane.
  materials[M.glass].color = [0.347, 0.624, 0.558, 1];
  M.atlas = materials.push({ name: 'Korean museum signs and visitor labels', texture: 0 }) - 1;
  M.display = materials.push({ name: 'Museum exhibits behind clean opaque mint glazing', texture: 1 }) - 1;
  materials[M.wood].color = [1, 1, 1, 1];
  materials[M.wood].texture = 2;
  M.farm = type === 'farm';
  return { materials, M };
}

function bodyShell(M, row, variant, type) {
  const { w, d, h } = row;
  const bodyW = w - 0.50, sideX = bodyW / 2;
  const backZ = -d / 2 + 0.25;
  const frontZ = variant ? (type === 'city' ? 1.45294 : 0.80838) : d / 2 - 0.875;
  const wallBottom = 0.18, wallTop = variant ? 3.68 : 3.38;
  const bodyD = frontZ - backZ, bodyZ = (frontZ + backZ) / 2;
  box(M.stone, 0, 0.09, bodyZ, bodyW + 0.15, 0.18, bodyD + 0.15);
  box(M.wall, 0, (wallBottom + wallTop) / 2, bodyZ, bodyW, wallTop - wallBottom, bodyD, { res: 1.5 });
  // Narrow corner pilasters and a restrained plinth provide readable depth.
  for (const sx of [-1, 1]) for (const z of [backZ + 0.08, frontZ - 0.08]) {
    box(M.ivory, sx * (sideX - 0.06), wallTop / 2 + 0.08, z, 0.12, wallTop - 0.18, 0.11);
  }
  box(M.roofEdge, 0, 0.30, backZ + 0.08, bodyW + 0.04, 0.10, 0.08);
  box(M.roofEdge, 0, 0.30, frontZ - 0.06, bodyW + 0.04, 0.10, 0.08);
  for (const sx of [-1, 1]) box(M.roofEdge, sx * (sideX - 0.02), 0.30, bodyZ, 0.08, 0.10, bodyD - 0.12);
  return { bodyW, sideX, backZ, frontZ, bodyD, bodyZ, wallTop, wallBottom, eaveY: 3.38,
    roofBack: -d / 2, roofFront: frontZ + 0.25 };
}

function makeA(M, row, type, body) {
  const { w, d, h } = row, { bodyW, sideX, backZ, frontZ, wallTop } = body;
  // The original low hipped canopy is retained. Its ridge and eaves meet the
  // catalog height and footprint while the veranda fills the front projection.
  const roofFront = frontZ + 0.25;
  hipRoof(M, 0, body.roofBack, roofFront, w, wallTop, h, 0.52);
  const canopyFront = d / 2, canopyBack = canopyFront - 1.05, canopyD = 1.05;
  const canopyW = bodyW * 0.78, canopyZ = (canopyFront + canopyBack) / 2;
  box(M.wall, 0, 3.05, canopyZ, canopyW, 0.20, canopyD);
  box(M.ivory, 0, 2.97, canopyFront - 0.045, canopyW, 0.04, 0.09);
  for (const x of [-0.30, -0.10, 0.10, 0.30].map(k => k * bodyW)) {
    roundedBox(M.trim, x, 1.475, canopyFront - 0.325, 0.15, 2.95, 0.16, 0.012, soft);
    box(M.stone, x, 0.075, canopyFront - 0.325, 0.21, 0.15, 0.22);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * canopyW / 10;
    box(M.roofEdge, x, 2.91, canopyFront - 0.095, 0.025, 0.025, 0.13);
  }
  const doorZ = Math.min(row.entrance.z, d / 2 - 0.080);
  // A short, open sided portico connects the outer doorway to the original wall.
  frontFacade(M, row, { frontZ, bodyW, sideX, backZ, type, variant: false, farm: type === 'farm', doorZ });
  return { ...body, doorZ, flat: false, streetZ: d / 2 - 0.32 };
}

function flatRoof(M, row, type, body) {
  const { w } = row, { bodyW, backZ, frontZ, bodyD, bodyZ, wallTop } = body;
  box(M.roof, 0, wallTop + 0.065, bodyZ, w - 0.10, 0.13, bodyD + 0.40);
  // Raised parapet at the back and sides; the front edge stays open to the
  // original entrance pavilion or sloping agricultural canopy.
  const parapetY = 3.82;
  for (const sx of [-1, 1]) box(M.wall, sx * (w / 2 - 0.05), parapetY, bodyZ, 0.10, 0.28, bodyD + 0.40);
  for (const z of [backZ - 0.20, frontZ + 0.20]) box(M.wall, 0, parapetY, z, w - 0.10, 0.28, 0.10);
  for (const sx of [-1, 1]) box(M.ivory, sx * (w / 2 - 0.05), 3.96, bodyZ, 0.10, 0.035, bodyD + 0.40);
  for (const z of [backZ - 0.20, frontZ + 0.20]) box(M.ivory, 0, 3.96, z, w - 0.10, 0.035, 0.10);
  // Small raised hipped pavilion is the original B landmark and roof silhouette.
  const shedW = bodyW * 0.42, shedD = bodyD * 0.62;
  const shedX = -bodyW * 0.23, shedZ = bodyZ - bodyD * 0.12;
  const shedBottom = 3.65, shedEave = 4.65;
  box(M.wall, shedX, (shedBottom + shedEave) / 2, shedZ, shedW, shedEave - shedBottom, shedD);
  for (const sx of [-1, 1]) for (const z of [-1, 1]) {
    box(M.ivory, shedX + sx * (shedW / 2 - 0.06), (shedBottom + shedEave) / 2, shedZ + z * (shedD / 2 - 0.06), 0.10, shedEave - shedBottom, 0.10);
  }
  hipRoof(M, shedX, shedZ - shedD / 2 - 0.25, shedZ + shedD / 2 + 0.25, shedW + 0.50, shedEave, row.h, 0.48);
  return { ...body, flat: true, shedX, shedZ };
}

function makeB(M, row, type, body) {
  const { w, d, h } = row, base = flatRoof(M, row, type, body);
  if (type === 'city') {
    const roundZ = base.frontZ + 0.20, roundR = 1.8801;
    const doorZ = Math.min(row.entrance.z, d / 2 - 0.08);
    frontFacade(M, row, { ...base, type, variant: true, farm: false, doorZ, roundZ, roundR });
    // Two low steps meet the rounded pavilion door without extending the model.
    box(M.stone, 0, 0.08, doorZ - 0.15, 1.52, 0.16, 0.28);
    box(M.ivory, 0, 0.15, d / 2 - 0.09, 1.52, 0.12, 0.18);
    return { ...base, doorZ, roundZ, roundR, flat: true, streetZ: base.frontZ + 0.48 };
  }
  const doorZ = row.entrance.z;
  frontFacade(M, row, { ...base, type, variant: true, farm: true, doorZ });
  // Preserve both original roofs: the four-post transverse veranda and the
  // unusually long, narrow GABLED canopy, including its rearward penetration.
  const canopyW = base.bodyW * 0.78, canopyFront = base.frontZ + 0.875;
  box(M.wall, 0, 3.05, canopyFront - 0.525, canopyW, 0.20, 1.05);
  for (const x of [-0.30, -0.10, 0.10, 0.30].map(k => k * base.bodyW)) {
    roundedBox(M.ivory, x, 1.475, canopyFront - 0.325, 0.15, 2.95, 0.16, 0.012, soft);
    box(M.stone, x, 0.075, canopyFront - 0.325, 0.21, 0.15, 0.22);
  }
  const gableFront = d / 2, gableBack = -2.59148, gableZ = (gableFront + gableBack) / 2;
  const gable = prism(M.roof, M.roof, 0, 3.15, gableZ, 1.10, gableFront - gableBack, 0.55, { ridge: 'z', slab: 0.08, res: 100 });
  // Planar end caps need their true bounds rather than the kit's 1 mm ray pad.
  for (const part of gable.slice(2)) part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  for (const x of [-0.55, 0.55]) box(M.roofEdge, x, 3.10, gableZ, 0.09, 0.12, gableFront - gableBack);
  box(M.roofEdge, 0, 3.72, gableZ, 0.08, 0.06, gableFront - gableBack);
  box(M.stone, 0, 0.08, doorZ - 0.11, 1.52, 0.16, 0.24);
  box(M.ivory, 0, 0.15, doorZ + 0.04, 1.52, 0.12, 0.20);
  return { ...base, doorZ, flat: true, streetZ: canopyFront - 0.20 };
}

async function makeMuseum(row, type) {
  const variant = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name || '');
  const { materials, M } = materialsFor(type, variant);
  const body = bodyShell(M, row, variant, type);
  const bounds = variant ? makeB(M, row, type, body) : makeA(M, row, type, body);
  exhibitPlaques(M, row, { ...bounds, type, variant });
  guttersAndPipes(M, row, body, variant);
  rooftopDetails(M, row, variant, type, body);
  sharedStreetDetails(M, row, bounds);
  // An AC unit, conduit and service meter enliven the right hand elevation.
  const acX = body.sideX + 0.025;
  airConditioner(M, acX, body.backZ + 1.9, 0.65);
  box(M.metal, body.sideX + 0.05, 0.74, body.backZ + 2.83, 0.10, 0.42, 0.32);
  for (let i = 0; i < 4; i++) box(M.ivory, body.sideX + 0.113, 0.62 + i * 0.065, body.backZ + 2.83, 0.025, 0.018, 0.27);
  box(M.metal, body.sideX + 0.03, 0.67, body.backZ + 2.49, 0.05, 0.04, 0.40);
  museumArtifacts(M, body, type);
  // A narrow bicycle hoop and a low museum collection crate sit clear of the door.
  if (variant) {
    roundedBox(M.wood, row.entrance.x - 2.05, 0.17, bounds.streetZ, 0.54, 0.34, 0.42, 0.035, soft);
    for (let i = 0; i < 3; i++) box(M.brass, row.entrance.x - 2.22 + i * 0.17, 0.34, bounds.streetZ, 0.04, 0.18, 0.30);
  }
  woodPromise ??= woodTexture('oak', { size: 128, marks: false });
  return { materials, textures: [await museumAtlas(), await displayAtlas(), await woodPromise], bake: { strength: 0.15 } };
}

export const cityMuseum = row => makeMuseum(row, 'city');
export const agricultureMuseum = row => makeMuseum(row, 'farm');
