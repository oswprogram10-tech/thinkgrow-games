// C07 clothing shops. Dimensions below follow the original shell, hip roof, canopy,
// upper parapet and rooftop gable, rather than fitting a different building to its box.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const soft = { seg: 1, res: 10 };
const thinCylinder = { seg: 8, res: 10 };

// All four models embed the same four small, deterministic images.
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    roofTexture(P.navy, { size: 256, rows: 9 }),
    woodTexture('oak', { size: 128, marks: false }),
    brickTexture(P.clay, { size: 128, rows: 8, mortar: P.cream }),
    drawing(signAtlas(), 512, 256),
  ]);
  return sharedTextures;
}

function signAtlas() {
  const panels = [
    ['빈티지 의류점', 'VINTAGE · 고른 옷', P.teal],
    ['빈티지 의류점', '빈티지 셀렉트 · 2층 쇼룸', P.clay],
    ['맞춤양복점', 'BESPOKE · 정성으로 짓는 옷', P.navy],
    ['맞춤양복점', '맞춤 · 수선 · 2층 작업실', mix(P.teal, P.navy, 0.3)],
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${hex(P.ivory)}"/><g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">`;
  for (let i = 0; i < panels.length; i++) {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 96;
    const [name, subtitle, color] = panels[i];
    svg += `<g transform="translate(${x},${y})"><rect width="256" height="96" fill="${hex(color)}"/><rect x="5" y="5" width="246" height="86" rx="4" fill="none" stroke="${hex(P.cream)}" stroke-width="2"/><path d="M19 25 L29 19 L36 25 L45 20 L55 29 L49 38 L44 35 L44 53 L25 53 L25 35 L20 38 L14 30 Z" fill="${hex(P.ivory)}"/><text x="151" y="49" font-size="${i < 2 ? 28 : 31}" fill="${hex(P.ivory)}">${name}</text><path d="M30 67 H226" stroke="${hex(P.brass)}"/><text x="128" y="83" font-size="12" fill="${hex(P.ivory)}">${subtitle}</text></g>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 64;
    svg += `<rect x="${x + 2}" y="194" width="60" height="28" rx="3" fill="${hex(P.navy)}"/><text x="${x + 32}" y="215" font-size="20" fill="${hex(P.ivory)}">0${i < 2 ? 6 : 7}-${i % 2 + 1}</text>`;
  }
  svg += `<rect x="258" y="194" width="124" height="28" rx="3" fill="${hex(P.teal)}"/><text x="320" y="215" font-size="22" fill="${hex(P.ivory)}">영업중</text><text x="448" y="215" font-size="21" fill="${hex(P.navy)}">수선 · 맞춤</text><text x="448" y="247" font-size="21" fill="${hex(P.navy)}">새로 온 옷</text><text x="320" y="247" font-size="19" fill="${hex(P.navy)}">분리수거</text><text x="128" y="247" font-size="20" fill="${hex(P.navy)}">천천히 고르는 즐거움</text></g></svg>`;
  return svg;
}

function atlas(mat, x, y, z, w, h, region, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  p.uvs = p.uvs.flatMap((n, i) => [(i % 2 ? v + n * rh : u + n * rw) / (i % 2 ? 256 : 512)]);
  return p;
}

function face(mat, vertices, normal = [0, 0, 1], uv = 1) {
  const p = {
    material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(([x, y, z]) => Math.abs(normal[1]) > 0.2 ? [x / uv, z / uv] : [x / uv, -y / uv]),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) },
  };
  allParts().push(p);
  return p;
}

function slope(mat, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[1] < 0) { vertices = [...vertices].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n);
  return face(mat, vertices, n.map((v) => v / len), uv);
}

function hipRoof(M, W, D, cx, cz, H) {
  const rx = (W + 0.4) / 2, rz = (D + 0.4) / 2, ridge = rx / 2;
  const l = [cx - ridge, H, cz], r = [cx + ridge, H, cz];
  slope(M.roof, [[cx - rx, 2.63, cz + rz], [cx + rx, 2.63, cz + rz], r, l], 1.5);
  slope(M.roof, [[cx + rx, 2.63, cz - rz], [cx - rx, 2.63, cz - rz], l, r], 1.5);
  slope(M.roof, [[cx - rx, 2.63, cz - rz], [cx - rx, 2.63, cz + rz], l], 1.5);
  slope(M.roof, [[cx + rx, 2.63, cz + rz], [cx + rx, 2.63, cz - rz], r], 1.5);
  // The original 100 mm wide, 120 mm deep eaves set the exact A envelope.
  for (const s of [-1, 1]) {
    box(M.roofEdge, cx, 2.63, cz + s * rz, W + 0.4, 0.12, 0.1);
    box(M.roofEdge, cx + s * rx, 2.63, cz, 0.1, 0.12, D + 0.4);
  }
}

function rooftop(M, W, D, cx, cz, H) {
  box(M.roofEdge, cx, 4.195, cz, W + 0.4, 0.13, D + 0.4);
  for (const s of [-1, 1]) {
    box(M.trim, cx + s * (W + 0.4) / 2, 4.27, cz, 0.1, 0.28, D + 0.4);
    box(M.trim, cx, 4.27, cz + s * (D + 0.4) / 2, W + 0.4, 0.28, 0.1);
  }
  const x = cx - W * 0.25, z = cz - D * 0.2, w = W * 0.36, d = D * 0.55;
  box(M.stone, x, 4.22, z, w + 0.15, 0.16, d + 0.15);
  box(M.wall, x, 4.625, z, w, 0.65, d);
  const eave = 4.95, peak = H - 0.02, rx = (w + 0.4) / 2, rz = (d + 0.4) / 2;
  for (const s of [-1, 1]) {
    const top = slope(M.roof, [[x - rx, eave, z + s * rz], [x + rx, eave, z + s * rz], [x + rx, peak, z], [x - rx, peak, z]], 1.5);
    const underside = Array.from({ length: 4 }, (_, i) => [top.positions[i * 3], top.positions[i * 3 + 1] - 0.1, top.positions[i * 3 + 2]]).reverse();
    face(M.roofEdge, underside, top.normals.slice(0, 3).map((v) => -v), 1.5);
    box(M.roofEdge, x, eave - 0.025, z + s * rz, w + 0.4, 0.12, 0.075);
    const vertices = [[x + s * w / 2, eave, z - d / 2], [x + s * w / 2, eave, z + d / 2], [x + s * w / 2, peak - 0.05, z]];
    if (s > 0) vertices.reverse();
    face(M.trim, vertices, [s, 0, 0]);
    for (const end of [-1, 1]) {
      const edge = [[x + end * rx, eave, z + s * rz], [x + end * rx, peak, z], [x + end * rx, peak - 0.1, z], [x + end * rx, eave - 0.1, z + s * rz]];
      if (end * s > 0) edge.reverse();
      face(M.roofEdge, edge, [end, 0, 0]);
    }
  }
  box(M.roofEdge, x, H - 0.02, z, w + 0.4, 0.04, 0.065);
  // Small louvered window in the original rooftop room.
  box(M.trim, x, 4.635, z + d / 2 + 0.018, 0.54, 0.37, 0.035);
  box(M.glass, x, 4.635, z + d / 2 + 0.04, 0.43, 0.27, 0.012);
  for (let i = 0; i < 4; i++) box(M.wood, x, 4.535 + i * 0.065, z + d / 2 + 0.052, 0.43, 0.023, 0.018);
  const tx = cx + W * 0.29, tz = cz - D * 0.18;
  for (const s of [-1, 1]) box(M.metal, tx + s * 0.17, 4.32, tz, 0.055, 0.12, 0.4);
  cylinder(M.metal, tx, 4.62, tz, 0.265, 0.48, { seg: 12, res: 10 });
  for (const y of [4.405, 4.81]) cylinder(M.trim, tx, y, tz, 0.278, 0.028, { seg: 12, res: 10 });
  cylinder(M.metal, tx, 4.878, tz, 0.14, 0.04, thinCylinder);
  cylinder(M.pipe, tx + 0.27, 4.46, tz, 0.022, 0.4, thinCylinder);
}

function clothes(M, x, y, z, width, height, tailored, color) {
  // Flat merchandise silhouettes sit inside the frame recess, on an unpatterned
  // pane of the original turquoise. Each layer has its own depth.
  const outline = tailored
    ? [[-0.25, 0.5], [-0.5, 0.32], [-0.39, -0.32], [-0.25, -0.27], [-0.27, -0.5], [0.27, -0.5], [0.25, -0.27], [0.39, -0.32], [0.5, 0.32], [0.25, 0.5], [0, 0.3]]
    : [[-0.23, 0.5], [-0.5, 0.28], [-0.34, 0.1], [-0.22, 0.2], [-0.4, -0.5], [0.4, -0.5], [0.22, 0.2], [0.34, 0.1], [0.5, 0.28], [0.23, 0.5], [0, 0.37]];
  const points = outline.map(([u, v]) => [x + u * width, y + v * height, z]);
  const p = face(color, points);
  p.indices = [];
  // Fan around a point inside the garment, preserving the neckline indentation.
  p.positions.push(x, y, z); p.normals.push(0, 0, 1); p.uvs.push(0.5, 0.5);
  for (let i = 0; i < points.length; i++) p.indices.push(points.length, i, (i + 1) % points.length);
  if (tailored) {
    for (const s of [-1, 1]) {
      const q = box(M.trim, x + s * width * 0.105, y + height * 0.18, z + 0.004, width * 0.11, height * 0.38, 0.005);
      transform(q, { rotZ: s * 24, about: [x + s * width * 0.105, y + height * 0.18, z] });
    }
    box(M.brass, x + 0.012, y - height * 0.08, z + 0.009, 0.014, 0.014, 0.006);
    box(M.brass, x + 0.012, y - height * 0.2, z + 0.009, 0.014, 0.014, 0.006);
  } else box(M.trim, x, y - height * 0.02, z + 0.006, width * 0.53, 0.022, 0.005);
}

function frontWindow(M, x, y, F, width, height, tailored, upper = false) {
  const frame = 0.065, z = F + 0.095;
  box(M.glass, x, y, F + 0.092, width, height, 0.036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (width + frame) / 2, y, z, frame, height + 2 * frame, 0.075);
    box(M.trim, x, y + s * (height + frame) / 2, z, width, frame, 0.075);
  }
  box(M.trim, x, y - height / 2 - 0.07, F + 0.105, width + 0.22, 0.07, 0.19);
  box(M.trim, x, y, F + 0.139, 0.035, height, 0.024);
  box(M.trim, x, y - 0.0475, F + 0.139, width, 0.035, 0.024);
  for (const s of [-1, 1]) box(M.curtain, x + s * (width / 2 - 0.055), y, F + 0.117, 0.095, height - 0.03, 0.008);
  if (upper) {
    box(M.wood, x + width * 0.23, y - height * 0.3, F + 0.121, width * 0.24, 0.13, 0.009);
    for (let i = 0; i < 3; i++) box([M.accent, M.peach, M.navy][i], x + width * 0.23, y - height * 0.21 + i * 0.035, F + 0.128, width * 0.19, 0.026, 0.008);
  } else {
    const yy = y + height * 0.14;
    for (const s of [-1, 1]) clothes(M, x + s * width * 0.24, yy, F + 0.119, width * 0.29, height * 0.55, tailored, tailored ? M.navy : s < 0 ? M.peach : M.accent);
    box(M.wood, x, y - height * 0.34, F + 0.125, width * 0.77, 0.055, 0.012);
    for (let i = 0; i < 3; i++) box([M.peach, M.curtain, M.accent][i], x + width * 0.22, y - height * 0.27 + i * 0.035, F + 0.134, width * 0.2, 0.027, 0.009);
  }
}

function sideWindow(M, X, y, z) {
  const width = 0.65, height = 0.85;
  box(M.glass, X + 0.087, y, z, 0.036, height, width);
  for (const s of [-1, 1]) {
    box(M.trim, X + 0.105, y + s * (height + 0.065) / 2, z, 0.075, 0.065, width + 0.13);
    box(M.trim, X + 0.105, y, z + s * (width + 0.065) / 2, 0.075, height, 0.065);
  }
  box(M.trim, X + 0.1, y - height / 2 - 0.07, z, 0.19, 0.07, 0.87);
  box(M.trim, X + 0.146, y, z, 0.024, height, 0.035);
  box(M.trim, X + 0.146, y - 0.0475, z, 0.024, 0.035, width);
  for (let i = 0; i < 3; i++) box([M.accent, M.peach, M.curtain][i], X + 0.115, y + 0.08, z - 0.2 + i * 0.2, 0.009, 0.43, 0.13);
}

function rearWindows(M, W, D, cx, cz, B, tailored) {
  const back = cz - D / 2;
  const add = (x, y, width, height, flowerBox) => {
    // Build with the front-window helper, then turn this group onto the rear wall.
    const first = allParts().length;
    frontWindow(M, x, y, 0, width, height, tailored, true);
    for (const p of allParts().slice(first)) transform(p, { rotY: 180, about: [x, 0, 0], move: [0, 0, back] });
    if (flowerBox) {
      box(M.wood, x, y - height / 2 - 0.16, back - 0.14, width * 0.7, 0.15, 0.18);
      for (const s of [-1, 1]) {
        box(M.metal, x + s * width * 0.24, y - height / 2 - 0.22, back - 0.08, 0.035, 0.18, 0.16);
        for (let i = 0; i < 3; i++) {
          box(M.leaf, x + s * width * 0.23 + (i - 1) * 0.07, y - height / 2 - 0.055 + (i % 2) * 0.035, back - 0.14, 0.07, 0.09, 0.07);
          if (i === 1) box(M.peach, x + s * width * 0.23, y - height / 2 + 0.015, back - 0.14, 0.065, 0.045, 0.065);
        }
      }
    }
  };
  if (B) {
    add(cx - W * 0.24, 3.48, 0.95, 0.66, true);
    add(cx + W * 0.23, 3.48, 0.95, 0.66, false);
  } else add(cx + W * 0.27, 2.04, 0.8, 0.36, false);
}

function entrance(M, row, F, canopyY, panel) {
  const { x, z } = row.entrance, top = canopyY - 0.105, bottom = 0.15, dh = top - bottom;
  const length = z - F;
  box(M.stone, x, 0.1, (F + z) / 2, 0.94, 0.1, length);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * 0.405, (top + bottom) / 2, (F + z) / 2, 0.07, dh, length);
    box(M.trim, x + s * 0.405, (top + bottom) / 2, z - 0.0275, 0.075, dh + 0.05, 0.055);
  }
  box(M.trim, x, top + 0.015, (F + z) / 2, 0.88, 0.07, length);
  box(M.door, x, (top + bottom) / 2, z - 0.03, 0.735, dh, 0.06);
  // The outer door plane is exactly row.entrance.z and faces +z.
  for (const s of [-1, 1]) box(M.wood, x + s * 0.295, (top + bottom) / 2, z + 0.005, 0.027, dh - 0.11, 0.01);
  box(M.glass, x, bottom + dh * 0.64, z + 0.008, 0.46, dh * 0.45, 0.012);
  for (const s of [-1, 1]) box(M.brass, x + s * 0.24, bottom + dh * 0.64, z + 0.019, 0.018, dh * 0.45 + 0.03, 0.01);
  box(M.brass, x, bottom + dh * 0.39, z + 0.047, 0.39, 0.028, 0.025);
  box(M.brass, x - 0.17, bottom + dh * 0.39, z + 0.026, 0.022, 0.06, 0.04);
  box(M.brass, x + 0.17, bottom + dh * 0.39, z + 0.026, 0.022, 0.06, 0.04);
  box(M.stone, x, 0.04, z + 0.05, 1.01, 0.08, 0.32);
  box(M.trim, x, 0.105, z - 0.02, 0.92, 0.05, 0.22);
  atlas(M.labels, x, bottom + dh * 0.7, z + 0.017, 0.27, 0.072, [256, 192, 128, 32]);
  atlas(M.labels, x, top - 0.045, z + 0.005, 0.28, 0.105, [panel * 64, 192, 64, 32]);
  // The lamp bracket reaches the vestibule corner and stays under the canopy.
  box(M.brass, x + 0.435, top - 0.21, z - 0.025, 0.09, 0.18, 0.075);
  roundedBox(M.light, x + 0.472, top - 0.21, z + 0.026, 0.105, 0.135, 0.06, 0.013, soft);
  box(M.brass, x + 0.472, top - 0.29, z + 0.026, 0.14, 0.025, 0.09);
}

function plant(M, x, z, size = 1, baseY = 0) {
  cylinder(M.pot, x, baseY + 0.13 * size, z, 0.12 * size, 0.26 * size, thinCylinder);
  cylinder(M.soil, x, baseY + 0.263 * size, z, 0.104 * size, 0.009, thinCylinder);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.8;
    const p = box(i % 2 ? M.leaf : M.accent, x + Math.cos(a) * 0.06 * size, baseY + (0.34 + i % 2 * 0.045) * size, z + Math.sin(a) * 0.06 * size, 0.07 * size, 0.22 * size, 0.025 * size);
    transform(p, { rotZ: Math.cos(a) * 25, rotX: Math.sin(a) * 25, about: [x, baseY + 0.26 * size, z] });
  }
}

function street(M, W, D, cx, cz, F, tailored, B) {
  // Keep the original outside clothes rail and its three hanging pieces.
  const rx = cx - W * 0.32, rz = F + 0.58;
  for (const s of [-1, 1]) {
    cylinder(M.wood, rx + s * 0.49, 0.75, rz, 0.026, 1.5, thinCylinder);
    box(M.wood, rx + s * 0.49, 0.035, rz, 0.065, 0.07, 0.26);
  }
  cylinder(M.wood, rx, 1.45, rz, 0.03, 1.03, { ...thinCylinder, axis: 'x' });
  for (let i = 0; i < 3; i++) {
    const x = rx - 0.3 + i * 0.3;
    cylinder(M.brass, x, 1.37, rz, 0.009, 0.13, { seg: 6, res: 10 });
    clothes(M, x, 1.005, rz + 0.04, 0.29, 0.64, tailored, [M.peach, M.curtain, M.accent][i]);
  }
  plant(M, cx + W * 0.37, F + 0.54, 0.86);
  plant(M, cx + W * 0.23, F + 0.46, 0.62);
  // A small A-frame occupies the porch, without paving beyond the footprint.
  const ax = cx + W * 0.18, az = F + (B ? 0.98 : 0.68);
  for (const s of [-1, 1]) {
    const leg = box(M.wood, ax + s * 0.19, 0.33, az, 0.035, 0.66, 0.045);
    transform(leg, { rotX: -8, about: [ax, 0.6, az] });
    box(M.wood, ax + s * 0.19, 0.32, az - 0.12, 0.035, 0.64, 0.045);
  }
  roundedBox(M.trim, ax, 0.4, az + 0.025, 0.45, 0.4, 0.04, 0.015, soft);
  atlas(M.labels, ax, 0.4, az + 0.048, 0.4, 0.13, [384, tailored ? 192 : 224, 128, 32]);
  box(M.accent, ax, 0.29, az + 0.052, 0.26, 0.025, 0.008);
  // A narrow bench alongside the original blank left wall.
  const lx = cx - W / 2 - 0.14, bz = cz + 0.15;
  for (const s of [-1, 1]) box(M.metal, lx, 0.18, bz + s * 0.35, 0.17, 0.36, 0.045);
  for (let i = 0; i < 3; i++) box(M.wood, lx - 0.07 + i * 0.07, 0.39, bz, 0.058, 0.045, 0.86);
  for (const s of [-1, 1]) box(M.metal, lx + 0.09, 0.51, bz + s * 0.35, 0.025, 0.38, 0.035);
  for (let i = 0; i < 2; i++) box(M.wood, lx + 0.08, 0.55 + i * 0.1, bz, 0.04, 0.07, 0.86);
  const back = cz - D / 2;
  for (let i = 0; i < 2; i++) {
    const x = cx + W * 0.22 + i * 0.34;
    roundedBox(i ? M.accent : M.navy, x, 0.23, back - 0.115, 0.27, 0.46, 0.2, 0.018, soft);
    box(M.metal, x, 0.475, back - 0.115, 0.29, 0.03, 0.21);
    atlas(M.labels, x, 0.29, back - 0.219, 0.23, 0.065, [256, 224, 128, 32], '-z');
  }
}

function utilities(M, W, D, cx, cz, B, panel) {
  const back = cz - D / 2, x = cx + W * 0.2, pipeX = cx + W / 2 - 0.14;
  const py = B ? 4.23 : 2.57;
  cylinder(M.pipe, pipeX, (py + 0.13) / 2, back - 0.135, 0.03, py - 0.13, thinCylinder);
  cylinder(M.pipe, pipeX, py, back - 0.19, 0.03, 0.12, { ...thinCylinder, axis: 'z' });
  for (const y of [0.3, 1.45, py - 0.2]) box(M.metal, pipeX, y, back - 0.075, 0.09, 0.035, 0.15);
  // Original rear service door, at its original size and position.
  const dx = cx - W * 0.29;
  box(M.trim, dx, 0.965, back - 0.04, 0.81, 1.57, 0.08);
  box(M.door, dx, 0.905, back - 0.105, 0.65, 1.45, 0.06);
  for (const s of [-1, 1]) box(M.wood, dx + s * 0.2, 0.905, back - 0.145, 0.022, 1.25, 0.014);
  box(M.brass, dx - 0.19, 0.95, back - 0.17, 0.035, 0.1, 0.035);
  box(M.stone, dx, 0.09, back - 0.11, 0.85, 0.18, 0.22);
  atlas(M.labels, dx, 1.82, back - 0.005, 0.28, 0.105, [panel * 64, 192, 64, 32], '-z');
  // AC cabinet, grille, fan and wall brackets.
  for (const s of [-1, 1]) box(M.metal, x + s * 0.22, 1.1, back - 0.095, 0.045, 0.13, 0.19);
  roundedBox(M.trim, x, 1.36, back - 0.1, 0.7, 0.43, 0.18, 0.025, soft);
  cylinder(M.metal, x - 0.12, 1.36, back - 0.198, 0.135, 0.018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.pipe, x - 0.12, 1.36, back - 0.21, 0.029, 0.012, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.pipe, x + 0.17, 1.24 + i * 0.075, back - 0.198, 0.17, 0.018, 0.012);
  cylinder(M.curtain, x + 0.36, 1.32, back - 0.055, 0.025, 0.45, thinCylinder);
  if (!B) {
    const vz = cz - 0.8, roofY = 2.63 + 0.7 * (1 - 0.8 / ((D + 0.4) / 2));
    cylinder(M.metal, cx + 0.2, roofY + 0.05, vz, 0.075, 0.22, thinCylinder);
    box(M.roofEdge, cx + 0.2, roofY + 0.17, vz, 0.25, 0.045, 0.21);
  }
}

export default async function make(row) {
  const B = row.short.includes('-b-'), tailored = row.short.includes('-07-');
  const panel = (tailored ? 2 : 0) + (B ? 1 : 0);
  const W = row.w - (B ? 0.775 : 0.5), D = row.d - (B ? 1.575 : 1.13);
  const cx = B ? -0.1375 : 0, cz = B ? -0.5375 : -0.315, F = cz + D / 2;
  const wallColor = tailored ? (B ? P.mint : mix(P.sky, P.cream, 0.4)) : B ? mix(P.peach, P.cream, 0.22) : P.cream;
  const accentColor = tailored ? (B ? P.teal : P.navy) : B ? P.clay : P.sage;
  const materials = [], M = {};
  const mat = (name, c, texture) => {
    M[name] = materials.length;
    materials.push({ name, ...(c ? { color: rgb(c) } : {}), ...(texture !== undefined ? { texture } : {}) });
  };
  mat('wall', wallColor); mat('trim', P.ivory); mat('stone', P.sand);
  mat('roof', null, 0); mat('roofEdge', P.navy); mat('wood', null, 1);
  mat('brick', null, 2); mat('labels', null, 3); mat('accent', accentColor);
  mat('door', tailored ? mix(P.teal, P.navy, 0.38) : mix(P.teal, P.navy, B ? 0.4 : 0.17));
  mat('glass', null); materials[M.glass].color = [0.347, 0.624, 0.558, 1];
  mat('brass', P.brass); mat('metal', mix(P.steel, P.warmGrey, 0.25)); mat('pipe', P.warmGrey);
  mat('light', P.butter); mat('peach', P.peach); mat('navy', P.navy); mat('curtain', P.cream);
  mat('pot', B ? P.clay : P.peach); mat('soil', P.charcoal); mat('leaf', P.teal);

  box(M.stone, cx, 0.1, cz, W + 0.15, 0.16, D + 0.15);
  box(M.wall, cx, B ? 2.155 : 1.405, cz, W, B ? 3.95 : 2.45, D);
  box(M.brick, cx, 0.3, F + 0.008, W, 0.24, 0.016, { uv: 1.3 });
  for (const s of [-1, 1]) {
    box(M.brick, cx + s * (W / 2 + 0.008), 0.3, cz, 0.016, 0.24, D, { uv: 1.3 });
    box(M.trim, cx + s * (W / 2 - 0.045), B ? 2.18 : 1.41, F + 0.012, 0.09, B ? 3.9 : 2.4, 0.025);
  }
  if (B) rooftop(M, W, D, cx, cz, row.h);
  else hipRoof(M, W, D, cx, cz, row.h);

  const canopyY = B ? 2.215 : 2.015, canopyD = B ? 1.35 : 0.9;
  const canopyZ = F + (B ? 0.65 : 0.43), canopyW = W + (B ? 0.45 : 0.2);
  box(M.accent, cx, canopyY, canopyZ, canopyW, 0.13, canopyD);
  // Stripes are individual thin layers, clear of the canopy surface.
  for (let i = 0; i < 15; i++) {
    const sw = canopyW / 15;
    if (i % 2 === 0) {
      decal(M.trim, cx - canopyW / 2 + sw * (i + 0.5), canopyY + 0.0675, canopyZ, sw * 0.83, canopyD - 0.025, 'up');
      box(M.trim, cx - canopyW / 2 + sw * (i + 0.5), canopyY - 0.055, canopyZ + canopyD / 2 - 0.0135, sw * 0.83, 0.13, 0.025);
    }
  }
  if (B) {
    for (const s of [-1, 1]) box(M.wood, cx + s * (W + 0.25) / 2, 1.075, canopyZ + 0.575, 0.1, 2.15, 0.1);
    box(M.accent, cx + W / 2 + 0.2, canopyY, cz, 0.65, 0.13, D + 0.25);
  }
  const sy = B ? 2.705 : 2.545, sz = F + (B ? 0.395 : 0.395);
  // Original shirt sign stays in its original location and original 1.65 x .75 form.
  box(M.brass, cx, sy - 0.39, sz - 0.025, 0.06, 0.18, 0.1);
  for (const s of [-1, 1]) box(M.brass, cx + s * 0.55, sy - 0.11, F + 0.17, 0.035, 0.05, 0.36);
  roundedBox(M.door, cx, sy, sz, 1.65, 0.75, 0.09, 0.023, soft);
  atlas(M.labels, cx, sy, sz + 0.048, 1.58, 0.69, [(panel % 2) * 256, Math.floor(panel / 2) * 96, 256, 96]);
  for (const x of [cx - W * 0.31, cx + W * 0.3]) frontWindow(M, x, 1.155, F, W * 0.24, 1.08, tailored);
  if (B) for (const x of [cx - W * 0.31, cx, cx + W * 0.3]) frontWindow(M, x, 3.555, F, W * 0.2, 0.62, tailored, true);
  if (B && tailored) {
    // A compact sewing machine seen through the upstairs workshop window.
    box(M.wood, cx - 0.22, 3.36, F + 0.122, 0.32, 0.025, 0.01);
    box(M.navy, cx - 0.13, 3.43, F + 0.126, 0.065, 0.13, 0.009);
    box(M.navy, cx - 0.2, 3.485, F + 0.126, 0.19, 0.04, 0.009);
    box(M.brass, cx - 0.285, 3.43, F + 0.13, 0.009, 0.075, 0.006);
    box(M.peach, cx - 0.14, 3.53, F + 0.13, 0.035, 0.055, 0.007);
  }
  for (const z of [cz - D * 0.27, cz + D * 0.22]) sideWindow(M, cx + W / 2, 1.14, z);
  entrance(M, row, F, canopyY, panel);
  street(M, W, D, cx, cz, F, tailored, B);
  utilities(M, W, D, cx, cz, B, panel);
  rearWindows(M, W, D, cx, cz, B, tailored);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
