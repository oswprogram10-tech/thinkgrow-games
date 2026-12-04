import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, brickTexture, drawing } from '../../style.mjs';

// L11 sports halls. The dimensions below follow the original hall, projecting
// entrance, parapets, canopy and (B) shallow gable, including its hexagonal ridge.
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const css = c => `rgb(${c.join(',')})`;
const ORIGINAL = {
  glass: [0.3467, 0.624, 0.5583, 1],
  roof: [0.1221, 0.1779, 0.2016, 1],
  canopy: [0.2831, 0.3663, 0.1812, 1],
};

function registry() {
  const materials = [], textures = [], id = {};
  return {
    materials, textures, id,
    color(key, c, scale = 1) {
      id[key] = materials.push({ name: key, color: rgb(c, scale) }) - 1;
    },
    original(key, c) { id[key] = materials.push({ name: key, color: c }) - 1; },
    async texture(key, tex, tint) {
      const index = textures.push(await tex) - 1;
      id[key] = materials.push({ name: key, texture: index, ...(tint ? { color: rgb(tint) } : {}) }) - 1;
    },
  };
}

// Both atlases are identical in all four GLBs. Walls and glazing remain flat.
async function signAtlas() {
  const signs = [
    ['검도장', 'KENDO · 예의와 집중', P.teal],
    ['검도장', 'KENDO · 함께 수련해요', P.navy],
    ['펜싱장', 'FENCING · 한 걸음씩', P.navy],
    ['펜싱장', 'FENCING · 꿈을 향해', P.teal],
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signs.map(([name, sub, color], i) => {
    const y = i * 64;
    return `<rect x="0" y="${y}" width="256" height="64" fill="${css(color)}"/>
      <rect x="4" y="${y + 4}" width="248" height="56" rx="3" fill="none" stroke="${css(P.cream)}" stroke-width="1.5"/>
      <text x="128" y="${y + 47}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="52" font-weight="bold" fill="${css(P.ivory)}">${name}</text>
      <text x="128" y="${y + 59}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${css(P.butter)}">${sub}</text>`;
  }).join('')}</svg>`, 256, 256);
}

async function neighbourhoodAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    <g stroke="${css(P.navy)}" fill="none" stroke-width="3">
      <rect x="5" y="5" width="118" height="118" rx="5"/><rect x="133" y="5" width="118" height="118" rx="5"/>
      <path d="M38 75 L83 30 M43 82 L88 37 M36 67 L53 83 M29 79 L40 90" stroke="${css(P.brass)}" stroke-width="5"/>
      <path d="M163 75 L215 27 M159 69 L174 83 M150 87 L160 78 M207 75 L164 32 M203 83 L216 69 M216 78 L224 87"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(P.navy)}">
      <text x="64" y="106" font-size="16">함께 수련해요</text><text x="192" y="106" font-size="16">오늘도 한 걸음</text>
      <rect x="0" y="128" width="128" height="64" fill="${css(P.teal)}"/>
      <text x="64" y="154" font-size="19" fill="${css(P.ivory)}">수련중</text>
      <text x="64" y="177" font-size="11" fill="${css(P.ivory)}">평일 14:00–21:00</text>
      <rect x="128" y="128" width="128" height="64" fill="${css(P.navy)}"/>
      <text x="192" y="158" font-size="25" fill="${css(P.ivory)}">11–08</text><text x="192" y="180" font-size="10" fill="${css(P.butter)}">우리 동네</text>
      <text x="64" y="220" font-size="25">11–09</text><text x="64" y="243" font-size="10">우리 동네</text>
      <rect x="128" y="192" width="128" height="64" fill="${css(P.sage)}"/>
      <text x="192" y="218" font-size="15">분리수거</text><text x="192" y="242" font-size="13">장비 보관실</text>
    </g></svg>`, 256, 256);
}

function patch(mat, x, y, z, w, h, facing, u0, v0, u1, v1) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function rod(mat, a, b, thickness = 0.025) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, thickness, length, thickness);
  transform(p, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI });
  // The few sloped rods here lie on the front plane; drainpipes use boxes.
  transform(p, { move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function face(material, coords) {
  const [a, b, c] = coords;
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...normal);
  const min = [0, 1, 2].map(k => Math.min(...coords.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...coords.map(p => p[k])));
  const indices = coords.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  const part = { material, positions: coords.flat(), normals: coords.flatMap(() => normal.map(n => n / len)),
    uvs: coords.flatMap(p => [p[0], p[2]]), indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function gable(M, x0, x1, back, front, H) {
  const middle = (back + front) / 2, eave = 3.98, peak = 4.83;
  // Original sheet silhouette, rather than a larger tilted roof slab.
  for (let panel = 0; panel < 3; panel++) {
    const a = x0 + (x1 - x0) * panel / 3, b = x0 + (x1 - x0) * (panel + 1) / 3;
    face(M.roof, [[a, eave, back], [a, peak, middle], [b, peak, middle], [b, eave, back]]);
    face(M.roof, [[a, peak, middle], [a, eave, front], [b, eave, front], [b, peak, middle]]);
    if (panel > 0) {
      // Raised seam faces are separated from the roof by 8 mm, avoiding
      // the coplanar overlaps in the source's three roof sections.
      face(M.roofJoint, [[a - 0.012, eave + 0.008, back], [a - 0.012, peak + 0.008, middle], [a + 0.012, peak + 0.008, middle], [a + 0.012, eave + 0.008, back]]);
      face(M.roofJoint, [[a - 0.012, peak + 0.008, middle], [a - 0.012, eave + 0.008, front], [a + 0.012, eave + 0.008, front], [a + 0.012, peak + 0.008, middle]]);
    }
  }
  for (const [x, reverse] of [[x0, false], [x1, true]]) {
    const points = [[x, 3.88, back], [x, 3.88, front], [x, eave, front], [x, peak, middle], [x, eave, back]];
    for (let i = 1; i < points.length - 1; i++) face(M.roof, reverse ? [points[0], points[i + 1], points[i]] : [points[0], points[i], points[i + 1]]);
  }
  for (const z of [back, front]) box(M.roof, (x0 + x1) / 2, 3.93, z, x1 - x0, 0.12, 0.09);
  const ridgeY = H - Math.sqrt(3) * 0.025;
  const cap = cylinder(M.roof, (x0 + x1) / 2, ridgeY, middle, 0.05, x1 - x0, { axis: 'x', seg: 6, res: 20 });
  transform(cap, { rotX: 30, about: [(x0 + x1) / 2, ridgeY, middle] });
}

function bench(M, x, z, width = 1.15) {
  for (const side of [-1, 1]) {
    box(M.metal, x + side * (width / 2 - 0.13), 0.22, z, 0.065, 0.44, 0.34);
    box(M.metal, x + side * (width / 2 - 0.13), 0.65, z - 0.115, 0.05, 0.5, 0.055);
  }
  for (const offset of [-0.105, 0.01, 0.125]) roundedBox(M.wood, x, 0.465, z + offset, width, 0.065, 0.09, 0.012, { uv: 0.6, seg: 1, res: 20 });
  for (const y of [0.67, 0.82]) roundedBox(M.wood, x, y, z - 0.13, width, 0.11, 0.055, 0.009, { uv: 0.6, seg: 1, res: 20 });
}

function plant(M, x, z, scale = 1) {
  const y = 0.2 * scale;
  cylinder(M.pot, x, y, z, 0.17 * scale, 0.4 * scale, { seg: 8, res: 20 });
  cylinder(M.trim, x, 0.39 * scale, z, 0.185 * scale, 0.065 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, 0.428 * scale, z, 0.145 * scale, 0.012, { seg: 8, res: 20 });
  for (const [dx, dz, height] of [[0, 0, 0.64], [-0.1, 0.04, 0.49], [0.11, 0.03, 0.52]]) {
    box(M.stem, x + dx * scale, (0.43 + height / 2) * scale, z + dz * scale, 0.025, height * scale, 0.025);
    const leaf = box(M.leaf, x + dx * scale, (0.43 + height * 0.85) * scale, z + dz * scale, 0.18 * scale, 0.33 * scale, 0.13 * scale);
    transform(leaf, { rotZ: -dx * 160, about: [x + dx * scale, (0.43 + height * 0.85) * scale, z + dz * scale] });
  }
}

function light(M, x, y, wall, facing = '+z') {
  const side = facing === '-z' ? -1 : 1;
  box(M.metal, x, y, wall + side * 0.035, 0.15, 0.24, 0.07);
  box(M.lamp, x, y, wall + side * 0.09, 0.11, 0.17, 0.07);
  for (const dy of [-0.12, 0.12]) box(M.metal, x, y + dy, wall + side * 0.08, 0.2, 0.035, 0.16);
}

function frontWindow(M, x, E, glassW) {
  const outerW = glassW + 0.13, y = 1.165, z = E - 0.105;
  box(M.glass, x, y, E - 0.113, glassW, 1.1, 0.036);
  for (const dx of [-1, 1]) box(M.trim, x + dx * (outerW / 2 - 0.0325), y, z, 0.065, 1.23, 0.075);
  for (const dy of [-1, 1]) box(M.trim, x, y + dy * 0.5825, z, glassW, 0.065, 0.075);
  box(M.trim, x, y, E - 0.075, 0.035, 1.1, 0.024);
  box(M.trim, x, 1.1175, E - 0.075, glassW, 0.035, 0.024);
  box(M.trim, x, 0.545, E - 0.1, glassW + 0.22, 0.07, 0.19);
}

function sideWindow(M, xWall, z, glassW) {
  const outerW = glassW + 0.13;
  box(M.glass, xWall + 0.087, 2.39, z, 0.036, 0.65, glassW);
  for (const dz of [-1, 1]) box(M.trim, xWall + 0.04, 2.39, z + dz * (outerW / 2 - 0.0325), 0.075, 0.78, 0.065);
  for (const dy of [-1, 1]) box(M.trim, xWall + 0.04, 2.39 + dy * 0.3575, z, 0.075, 0.065, glassW);
  box(M.trim, xWall + 0.113, 2.39, z, 0.024, 0.65, 0.035);
  box(M.trim, xWall + 0.113, 2.3425, z, 0.024, 0.035, glassW);
  box(M.trim, xWall + 0.1, 1.995, z, 0.19, 0.07, glassW + 0.22);
}

function flowerBox(M, wall, z, width) {
  // Brackets meet the wall; the planter stays inside the existing sill's reach.
  for (const dz of [-width * 0.32, width * 0.32]) box(M.metal, wall + 0.075, 1.695, z + dz, 0.15, 0.03, 0.045);
  box(M.pot, wall + 0.115, 1.81, z, 0.14, 0.2, width);
  box(M.trim, wall + 0.115, 1.915, z, 0.15, 0.03, width + 0.025);
  box(M.soil, wall + 0.115, 1.934, z, 0.115, 0.008, width - 0.06);
  for (let i = 0; i < 5; i++) {
    const at = z + (i - 2) * width * 0.17, y = 2.01 + (i % 2) * 0.04;
    box(M.leaf, wall + 0.12, 1.98, at, 0.11, 0.09, 0.105);
    box(M.stem, wall + 0.12, y, at, 0.018, 0.15, 0.018);
    box(i % 2 ? M.flower : M.lamp, wall + 0.12, y + 0.075, at, 0.075, 0.065, 0.075);
  }
}

function clubEmblem(M, x, y, wall, kendo) {
  cylinder(M.trim, x, y, wall + 0.0225, 0.255, 0.045, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.accent, x, y, wall + 0.052, 0.21, 0.014, { axis: 'z', seg: 12, res: 20 });
  const z = wall + 0.069;
  for (const s of [-1, 1]) {
    const layer = z + (s > 0 ? 0.006 : 0);
    rod(kendo ? M.brass : M.steel, [x + s * 0.11, y - 0.13, layer], [x - s * 0.11, y + 0.13, layer], kendo ? 0.026 : 0.015);
    if (kendo) {
      rod(M.wood, [x + s * 0.11, y - 0.13, layer + 0.003], [x + s * 0.06, y - 0.07, layer + 0.003], 0.035);
    } else {
      cylinder(M.brass, x + s * 0.07, y - 0.08, layer + 0.012, 0.045, 0.015, { axis: 'z', seg: 8, res: 20 });
    }
  }
}

function door(M, x, front) {
  const y = 1.02;
  for (const side of [-1, 1]) box(M.trim, x + side * 0.4, y, front - 0.055, 0.08, 1.76, 0.16);
  box(M.trim, x, 1.94, front - 0.055, 0.88, 0.08, 0.16);
  box(M.door, x, 1.01, front - 0.024, 0.72, 1.66, 0.048);
  box(M.wood, x, 1.01, front + 0.007, 0.57, 1.46, 0.014, { uv: 0.7 });
  for (const dx of [-0.216, 0, 0.216]) box(M.brass, x + dx, 1.01, front + 0.02, 0.018, 1.41, 0.012);
  box(M.brass, x + 0.24, 1.01, front + 0.055, 0.035, 0.23, 0.055);
  box(M.stone, x, 0.045, front + 0.15, 1.0, 0.09, 0.34);
  box(M.stone, x, 0.115, front + 0.03, 0.95, 0.07, 0.32);
  box(M.metal, x, 0.157, front - 0.012, 0.77, 0.014, 0.13);
}

function rearDoor(M, x, back) {
  for (const dx of [-0.45, 0.45]) box(M.trim, x + dx, 1.07, back - 0.036, 0.075, 1.84, 0.085);
  box(M.trim, x, 2.025, back - 0.036, 0.975, 0.075, 0.085);
  box(M.door, x, 1.07, back - 0.035, 0.825, 1.81, 0.07);
  box(M.metal, x, 0.3, back - 0.074, 0.75, 0.16, 0.014);
  box(M.brass, x - 0.29, 1.05, back - 0.105, 0.04, 0.2, 0.045);
  box(M.stone, x, 0.08, back - 0.065, 1.04, 0.16, 0.24);
  box(M.roof, x, 2.24, back - 0.06, 1.18, 0.08, 0.25);
  light(M, x - 0.73, 1.94, back, '-z');
  patch(M.street, x, 1.61, back - 0.074, 0.57, 0.14, '-z', 0.5, 0.875, 1, 1);
}

function airConditioner(M, x, back) {
  for (const dx of [-0.4, 0.4]) {
    box(M.metal, x + dx, 1.18, back - 0.045, 0.055, 0.25, 0.09);
    box(M.metal, x + dx, 1.085, back - 0.07, 0.055, 0.055, 0.14);
  }
  roundedBox(M.trim, x, 1.44, back - 0.07, 1.04, 0.58, 0.12, 0.025, { seg: 1, res: 20 });
  cylinder(M.metal, x - 0.17, 1.44, back - 0.141, 0.215, 0.018, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.steel, x - 0.17, 1.44, back - 0.157, 0.17, 0.014, { axis: 'z', seg: 10, res: 20 });
  for (const y of [1.32, 1.4, 1.48, 1.56]) box(M.metal, x - 0.17, y, back - 0.174, 0.34, 0.022, 0.015);
  for (const y of [1.28, 1.37, 1.46, 1.55, 1.64]) box(M.metal, x + 0.31, y, back - 0.145, 0.19, 0.018, 0.02);
  box(M.trim, x + 0.57, 0.94, back - 0.04, 0.045, 0.98, 0.07);
}

function roofVent(M, x, z, y) {
  box(M.metal, x, y + 0.03, z, 0.6, 0.06, 0.56);
  cylinder(M.steel, x, y + 0.09, z, 0.18, 0.06, { seg: 10, res: 20 });
  cylinder(M.trim, x, y + 0.13, z, 0.26, 0.04, { seg: 10, res: 20 });
}

function display(M, x, E, type, alternate) {
  // Opaque original glazing: equipment silhouettes are inset behind the outer
  // frames, on the inside-display layer; the pane itself stays a flat green.
  const z = E - 0.087;
  box(M.wood, x, 0.72, z, 0.36, 0.05, 0.025);
  if (type === 'kendo') {
    if (alternate) {
      roundedBox(M.door, x, 0.91, z, 0.23, 0.25, 0.025, 0.055, { seg: 1, res: 20 });
      for (const dy of [-0.06, 0, 0.06]) box(M.steel, x, 0.91 + dy, z + 0.017, 0.2, 0.014, 0.012);
      box(M.steel, x, 0.91, z + 0.024, 0.014, 0.23, 0.012);
    } else {
      for (const dx of [-0.11, 0, 0.11]) {
        rod(M.brass, [x + dx - 0.04, 0.76, z], [x + dx + 0.03, 1.5, z], 0.021);
        box(M.door, x + dx - 0.025, 0.88, z + 0.014, 0.04, 0.2, 0.025);
      }
    }
  } else {
    if (alternate) {
      roundedBox(M.metal, x, 0.93, z, 0.25, 0.29, 0.025, 0.06, { seg: 1, res: 20 });
      for (const dy of [-0.06, 0, 0.06]) box(M.steel, x, 0.94 + dy, z + 0.017, 0.19, 0.012, 0.012);
    } else {
      rod(M.brass, [x - 0.13, 0.78, z], [x + 0.13, 1.5, z], 0.018);
      cylinder(M.brass, x - 0.09, 0.89, z + 0.008, 0.065, 0.018, { axis: 'z', seg: 8, res: 20 });
      box(M.door, x - 0.13, 0.79, z + 0.01, 0.04, 0.16, 0.02);
    }
  }
}

export default async function make(row, type) {
  const B = row.short.includes('-b-'), kendo = type === 'kendo';
  const R = registry();
  const body = kendo ? (B ? P.peach : P.butter) : (B ? P.lilac : P.mint);
  R.color('wall', body); R.color('vestibule', kendo ? P.cream : P.sky);
  R.color('trim', P.ivory); R.color('stone', P.sand); R.color('door', kendo ? P.teal : P.navy, 0.66);
  R.color('metal', P.navy, 0.59); R.color('steel', P.steel, 0.8);
  R.color('brass', P.brass, 0.76); R.color('lamp', P.butter); R.color('pot', kendo ? P.clay : P.peach);
  R.color('soil', P.charcoal, 0.53); R.color('leaf', P.sage, 0.64); R.color('stem', P.teal, 0.55);
  R.color('flower', kendo ? P.blush : P.peach);
  R.color('accent', B ? P.teal : P.navy, 0.8);
  R.color('roofJoint', P.navy, 0.49);
  R.original('glass', ORIGINAL.glass); R.original('roof', ORIGINAL.roof); R.original('canopy', ORIGINAL.canopy);
  await R.texture('wood', woodTexture('oak', { size: 128, marks: false }));
  await R.texture('masonry', brickTexture(P.cream, { mortar: P.ivory, rows: 8, size: 128 }), body);
  await R.texture('signs', signAtlas());
  await R.texture('street', neighbourhoodAtlas());
  const M = R.id, { w: W, d: D, h: H } = row;
  const E = row.entrance.z, EX = row.entrance.x;
  const hallW = W - (B ? 0.27 : 0.4), hallX = B ? -0.06 : 0;
  const back = -D / 2 + (B ? 0.195 : 0.2), front = E - (B ? 1.25 : 0.975);
  const hallD = front - back, mid = (back + front) / 2, wallTop = B ? 3.98 : 3.53;
  const left = hallX - hallW / 2, right = hallX + hallW / 2;
  const vestW = hallW * (B ? 0.6 : 0.45), vestFront = E - 0.2, vestBack = E - (B ? 1.7 : 1.15);
  const vestD = vestFront - vestBack, vestMid = (vestBack + vestFront) / 2;

  // Original foundations, with no surrounding pavement or enlarged footprint.
  box(M.stone, hallX, 0.1, mid, hallW + 0.15, 0.16, hallD + 0.15);
  box(M.wall, hallX, (wallTop + 0.18) / 2, mid, hallW, wallTop - 0.18, hallD);
  box(M.masonry, hallX, 0.36, mid, hallW + 0.012, 0.36, hallD + 0.012, { uv: 1.5 });
  box(M.stone, EX, 0.1, vestMid, vestW + 0.15, 0.16, vestD + 0.15);
  box(M.vestibule, EX, 1.23, vestMid, vestW, 2.1, vestD);

  if (!B) {
    box(M.roof, hallX, 3.595, mid, W - 0.1, 0.13, hallD + 0.3);
    for (const s of [-1, 1]) box(M.trim, s * (W / 2 - 0.05), 3.67, mid, 0.1, 0.28, hallD + 0.3);
    for (const z of [back - 0.15, front + 0.15]) box(M.trim, hallX, 3.67, z, W - 0.1, 0.28, 0.1);
    roofVent(M, left + 0.8, back + 0.85, 3.66);
  } else {
    gable(M, left - 0.05, right + 0.05, back - 0.15, front + 0.15, H);
    // Original roof louvre box remains at the same place and height.
    const vx = hallX - hallW * 0.32, vz = mid - hallD * 0.22;
    box(M.trim, vx, 4.25, vz, 0.9, 0.5, 0.585);
    for (let i = 0; i < 4; i++) box(M.roof, vx, 4.1 + i * (0.32 / 3), vz + 0.305, 0.72, 0.04, 0.03);
  }

  // Projecting entrance roof and its complete, original green canopy.
  box(M.roof, EX, 2.345, vestMid, vestW + 0.4, 0.13, vestD + 0.4);
  for (const s of [-1, 1]) box(M.trim, EX + s * (vestW / 2 + 0.2), 2.42, vestMid, 0.1, 0.28, vestD + 0.4);
  for (const z of [vestBack - 0.2, E]) box(M.trim, EX, 2.42, z, vestW + 0.4, 0.28, 0.1);
  roundedBox(M.canopy, EX, 2.115, E + 0.1, vestW + 0.25, 0.13, 0.7, 0.012, { seg: 1, res: 20 });
  // Wall-mounted triangular-looking brackets retain the canopy's clear span.
  for (const side of [-1, 1]) {
    const x = EX + side * (vestW / 2 - 0.15);
    box(M.canopy, x, 1.98, E - 0.14, 0.055, 0.2, 0.12);
    box(M.canopy, x, 2.005, E + 0.015, 0.055, 0.055, 0.28);
  }

  door(M, EX, E);
  light(M, EX + 0.56, 1.88, vestFront);
  box(M.accent, EX - 0.62, 1.85, vestFront + 0.055, 0.3, 0.19, 0.11);
  patch(M.street, EX - 0.62, 1.85, vestFront + 0.114, 0.27, 0.16, '+z', kendo ? 0.5 : 0, kendo ? 0.5 : 0.75, kendo ? 1 : 0.5, kendo ? 0.75 : 1);
  box(M.trim, EX, 1.39, E + 0.032, 0.42, 0.22, 0.014);
  patch(M.street, EX, 1.39, E + 0.043, 0.4, 0.2, '+z', 0, 0.5, 0.5, 0.75);

  // Keep the original signboard's location and size, with a readable club name.
  box(M.door, EX, 2.695, E - 0.12, 1.8, 0.75, 0.09);
  box(M.trim, EX, 2.695, E - 0.067, 1.76, 0.71, 0.022);
  const signIndex = (kendo ? 0 : 2) + (B ? 1 : 0);
  patch(M.signs, EX, 2.815, E - 0.052, 1.7, 0.44, '+z', 0, signIndex / 4, 1, (signIndex + 1) / 4);
  for (const side of [-1, 1]) {
    const x = EX + side * vestW * 0.3;
    frontWindow(M, x, E, vestW * 0.23);
    display(M, x, E, type, side > 0);
  }

  // Three original clerestory windows, with the original frame thickness.
  const sideGlassW = hallD * 0.17;
  for (const s of [-1, 0, 1]) sideWindow(M, right, mid + s * hallD * 0.3, sideGlassW);
  for (const s of B ? [-1, 1] : [0]) flowerBox(M, right, mid + s * hallD * 0.3, sideGlassW * 0.8);

  // A sports poster on the remaining front wall, rather than a new shop facade.
  const posterX = B ? right - 0.88 : right - 0.62;
  clubEmblem(M, posterX, B ? 3.3 : 3.04, front, kendo);
  box(M.trim, posterX, 1.8, front + 0.027, 0.86, 1.02, 0.054);
  patch(M.street, posterX, 1.8, front + 0.058, 0.78, 0.94, '+z', kendo ? 0 : 0.5, 0, kendo ? 0.5 : 1, 0.5);
  bench(M, B ? right - 0.8 : right - 0.67, front + 0.34, B ? 1.3 : 1.12);
  plant(M, EX + vestW / 2 + 0.3, E - 0.12, 0.8);

  // Drainpipes fit entirely inside the original eaves, and meet the wall.
  for (const x of [left + 0.12, right - 0.12]) {
    const yTop = B ? 3.88 : 3.52;
    box(M.steel, x, (yTop + 0.12) / 2, back - 0.052, 0.06, yTop - 0.12, 0.08);
    for (const y of [0.65, 2.65]) box(M.metal, x, y, back - 0.057, 0.11, 0.045, 0.09);
    box(M.steel, x, 0.13, back - 0.085, 0.06, 0.06, 0.13);
  }
  rearDoor(M, hallX - 0.72, back);
  airConditioner(M, hallX + 1.45, back);
  // Compact bins attach to the blank rear wall and never extend the footprint.
  for (const [dx, mat] of [[-2.55, M.accent], [-2.1, M.canopy]]) {
    box(mat, hallX + dx, 0.31, back - 0.055, 0.33, 0.62, 0.22);
    box(M.trim, hallX + dx, 0.645, back - 0.065, 0.37, 0.05, 0.24);
    patch(M.street, hallX + dx, 0.4, back - 0.179, 0.26, 0.1, '-z', 0.5, 0.75, 1, 0.875);
  }
  console.log(`  entrance (${EX}, ${E}) normal (${row.entrance.nx}, ${row.entrance.nz}); ${R.textures.length} shared textures`);
  return { materials: R.materials, textures: R.textures, bake: { strength: 0.15 } };
}
