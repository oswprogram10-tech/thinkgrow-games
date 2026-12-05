import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const color = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const bx = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);

function addPoly(material, verts) {
  const P = verts.flat(), U = [];
  for (const [x, y, z] of verts) U.push(x, z + y);
  const a = verts[1].map((v, i) => v - verts[0][i]), b = verts[2].map((v, i) => v - verts[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, N = Array(verts.length).fill(0).flatMap(() => n.map((v) => v / len));
  const I = [];
  for (let i = 1; i < verts.length - 1; i++) I.push(0, i, i + 1);
  const xs = verts.map((v) => v[0]), ys = verts.map((v) => v[1]), zs = verts.map((v) => v[2]);
  return { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] } };
}

function polygons(material, faces) {
  // Custom landmark faces enter the common part list, so they are baked and written like kit shapes.
  for (const f of faces) allParts().push(addPoly(material, f));
}

function triPyramid(material, cx, cz, w, d, baseY, peakY) {
  const x = w / 2, z = d / 2, a = [cx - x, baseY, cz + z], b = [cx + x, baseY, cz + z],
    c = [cx + x, baseY, cz - z], e = [cx - x, baseY, cz - z], tip = [cx, peakY, cz];
  polygons(material, [[a, b, tip], [b, c, tip], [c, e, tip], [e, a, tip]]);
}

function pyramidCourses(material, cx, cz, w, d, baseY, peakY, count, ridgeMaterial) {
  const h = peakY - baseY;
  for (let i = 1; i <= count; i++) {
    const y = baseY + (h * i) / (count + 1), low = baseY + (h * (i - 0.12)) / (count + 1),
      k0 = 1 - (low - baseY) / h, k1 = 1 - (y - baseY) / h;
    for (const s of [-1, 1]) {
      const z0 = cz + s * (d / 2) * k0 + s * 0.012, z1 = cz + s * (d / 2) * k1 + s * 0.012;
      const frontFace = s > 0
        ? [[cx - (w / 2) * k0, low, z0], [cx + (w / 2) * k0, low, z0], [cx + (w / 2) * k1, y, z1], [cx - (w / 2) * k1, y, z1]]
        : [[cx + (w / 2) * k0, low, z0], [cx - (w / 2) * k0, low, z0], [cx - (w / 2) * k1, y, z1], [cx + (w / 2) * k1, y, z1]];
      polygons(ridgeMaterial, [frontFace]);
      const x0 = cx + s * (w / 2) * k0 + s * 0.012, x1 = cx + s * (w / 2) * k1 + s * 0.012;
      const side = s > 0
        ? [[x0, low, cz + (d / 2) * k0], [x0, low, cz - (d / 2) * k0], [x1, y, cz - (d / 2) * k1], [x1, y, cz + (d / 2) * k1]]
        : [[x0, low, cz - (d / 2) * k0], [x0, low, cz + (d / 2) * k0], [x1, y, cz + (d / 2) * k1], [x1, y, cz - (d / 2) * k1]];
      polygons(ridgeMaterial, [side]);
    }
  }
}

function roofHip(material, cx, cz, w, d, eaveY, ridgeY, ridgeMaterial = material) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const rx = Math.max(0, (w - d) / 2), l = [cx - rx, ridgeY, cz], r = [cx + rx, ridgeY, cz];
  polygons(material, [
    [[x0, eaveY, z1], [x1, eaveY, z1], r, l],
    [[x1, eaveY, z0], [x0, eaveY, z0], l, r],
    [[x0, eaveY, z0], [x0, eaveY, z1], l],
    [[x1, eaveY, z1], [x1, eaveY, z0], r],
  ]);
  bx(ridgeMaterial, cx, ridgeY - 0.045, cz, Math.max(0.12, 2 * rx), 0.09, 0.12);
  bx(ridgeMaterial, cx, eaveY - 0.035, z1 - 0.035, w, 0.1, 0.12);
  bx(ridgeMaterial, cx, eaveY - 0.035, z0 + 0.035, w, 0.1, 0.12);
}

function archRing(material, cx, spring, cz, inner, outer, thickness, segments = 10) {
  const faces = [];
  for (let i = 0; i < segments; i++) {
    const a0 = Math.PI - (Math.PI * i) / segments, a1 = Math.PI - (Math.PI * (i + 1)) / segments;
    const pt = (r, a, z) => [cx + r * Math.cos(a), spring + r * Math.sin(a), z];
    const zf = cz + thickness / 2, zb = cz - thickness / 2;
    const f = [pt(inner, a0, zf), pt(inner, a1, zf), pt(outer, a1, zf), pt(outer, a0, zf)];
    const back = [...f].reverse().map((p) => [p[0], p[1], zb]);
    faces.push(f, back);
    for (let j = 0; j < 4; j++) faces.push([f[j], f[(j + 1) % 4], back[(3 - j + 4) % 4], back[(4 - j + 4) % 4]]);
  }
  polygons(material, faces);
}

function signTex(text, { paper = '#f0dfae', ink = '#4e3024', border = '#8c5636' } = {}) {
  return labelTexture([{ text, size: 52, color: ink }], { width: 360, height: 140, paper, border, radius: 12, out: [256, 112] });
}

export async function makeGate(row) {
  const [STONE, WALLCAP, RED, GOLD, ROOF, DOOR, DARK, SIGN] = [0, 1, 2, 3, 4, 5, 6, 7];
  const W = row.w, D = row.d, H = row.h, front = D / 2, wallZ = front - 0.34;
  // Broad masonry base, with the same open central passage on both faces as the original gate.
  bx(STONE, 0, 0.13, 0, W, 0.26, D);
  for (const s of [-1, 1]) bx(STONE, s * (W / 2 - 0.32), 2.29, 0, 0.64, 4.58, D);
  for (const z of [-1, 1]) {
    const faceZ = z * wallZ;
    for (const s of [-1, 1]) bx(STONE, s * 3.72, 1.78, faceZ, 4.56, 3.56, 0.68);
    bx(STONE, 0, 3.68, faceZ, 2.88, 1.8, 0.68);
    archRing(WALLCAP, 0, 1.27, faceZ, 1.21, 1.52, 0.14, 12);
    // Pale corner quoins and a projecting cap course around the gateway.
    for (const s of [-1, 1]) {
      for (let y = 0.5; y <= 3.15; y += 0.67) bx(WALLCAP, s * 5.72, y, faceZ + z * 0.29, 0.18, 0.28, 0.06);
      bx(WALLCAP, s * 3.75, 3.62, faceZ + z * 0.29, 4.5, 0.1, 0.1);
    }
    // crenellations retain the original fortified wall crown
    for (let x = -5.55; x <= 5.56; x += 0.72) {
      if (Math.abs(x) < 1.58) continue;
      bx(WALLCAP, x, 4.38, faceZ + z * 0.1, 0.38, 0.42, 0.3);
    }
  }
  // The rear elevation repeats the open arched passage; do not turn the historic gate into a sealed block.
  for (const s of [-1, 1]) bx(STONE, s * 3.72, 1.78, -wallZ, 4.56, 3.56, 0.68);
  bx(STONE, 0, 3.68, -wallZ, 2.88, 1.8, 0.68);
  // Open stone passage and shallow paving; hinged leaves sit at the recorded entrance without closing the arch.
  bx(WALLCAP, 0, 0.06, 0, 2.35, 0.12, D - 0.68);
  // Lower and upper timber halls: vermilion pillars, deep ochre beams, and open lattice bays.
  bx(GOLD, 0, 4.69, 0, 10.6, 0.24, 5.35);
  const levels = [
    { bottom: 4.81, top: 5.62, w: 10.15, d: 4.82, roof: 5.79, peak: 6.42 },
    { bottom: 6.3, top: 7.68, w: 9.86, d: 4.62, roof: 7.82, peak: H },
  ];
  for (const [li, level] of levels.entries()) {
    const halfW = level.w / 2 - 0.15, halfD = level.d / 2 - 0.14;
    for (const zsign of [-1, 1]) {
      const z = zsign * halfD;
      for (let x = -halfW; x <= halfW + 0.01; x += 1.91) {
        bx(RED, x, (level.bottom + level.top) / 2, z, 0.17, level.top - level.bottom, 0.18);
        bx(GOLD, x, level.bottom + 0.08, z + zsign * 0.12, 0.32, 0.12, 0.16);
      }
      bx(GOLD, 0, level.bottom + 0.1, z, level.w, 0.15, 0.24);
      bx(GOLD, 0, level.top - 0.06, z, level.w, 0.18, 0.28);
      for (let x = -halfW + 0.88; x < halfW; x += 1.91) {
        bx(RED, x, (level.bottom + level.top) / 2, z + zsign * 0.075, 1.16, 0.56, 0.045);
        bx(GOLD, x, (level.bottom + level.top) / 2, z + zsign * 0.108, 0.035, 0.56, 0.03);
      }
    }
    for (const xsign of [-1, 1]) {
      const x = xsign * halfW;
      for (const z of [-halfD, 0, halfD]) bx(RED, x, (level.bottom + level.top) / 2, z, 0.18, level.top - level.bottom, 0.18);
      bx(GOLD, x + xsign * 0.08, level.top - 0.06, 0, 0.25, 0.18, level.d);
    }
    roofHip(ROOF, 0, 0, level.w + 1.65, level.d + 1, level.roof, level.peak, GOLD);
  }
  // Brackets under the eaves and modest roof-ridge caps keep the silhouette Korean and layered.
  for (const z of [-2.25, 2.25]) for (let x = -4.6; x <= 4.61; x += 1.14) {
    bx(RED, x, 5.63, z, 0.13, 0.3, 0.12);
    bx(RED, x, 7.75, z, 0.13, 0.28, 0.12);
  }
  // Hanging sign, lanterns and a small engraved number plate sit proud of the front timber wall.
  bx(GOLD, 0, 7.16, 2.47, 1.7, 0.58, 0.1);
  bx(DARK, 0, 7.16, 2.535, 1.5, 0.43, 0.035);
  decal(SIGN, 0, 7.16, 2.559, 1.38, 0.35, '+z');
  for (const x of [-4.75, 4.75]) {
    bx(GOLD, x, 5.03, 2.55, 0.24, 0.34, 0.2);
    bx(DARK, x, 4.79, 2.55, 0.34, 0.12, 0.3);
    bx(WALLCAP, x, 3.84, 3.028, 0.58, 0.32, 0.04);
  }

  const texture = await signTex('숭례문', { paper: '#6c3022', ink: '#f5d78e', border: '#cf9b4b' });
  return {
    materials: [
      { name: 'Warm buff stone', color: color(202, 177, 129) }, { name: 'Pale carved stone', color: color(239, 222, 178) },
      { name: 'Vermilion dancheong timber', color: color(158, 55, 37) }, { name: 'Honey gold joinery', color: color(214, 164, 76) },
      { name: 'Deep slate roof', color: color(60, 78, 83) }, { name: 'Dark lacquered gate leaves', color: color(85, 38, 27) },
      { name: 'Door inlay', color: color(126, 70, 40) }, { name: 'Name board', texture: 0 },
    ], textures: [texture], bake: { strength: 0.15 },
  };
}

export async function makeGiza(row) {
  const [PLINTH, SAND, COURSE, CAP, FRAME, SIGN] = [0, 1, 2, 3, 4, 5];
  const baseY = 0.16, peakY = row.h - 0.58, w = row.w - 0.36, d = row.d - 0.36;
  bx(PLINTH, 0, 0.08, 0, row.w, 0.16, row.d);
  triPyramid(SAND, 0, 0, w, d, baseY, peakY);
  pyramidCourses(SAND, 0, 0, w, d, baseY, peakY, 11, COURSE);
  triPyramid(CAP, 0, 0, 0.42, 0.42, peakY - 0.02, row.h);
  // A restrained, sloped museum plaque reads clearly from the street without interrupting the pyramid face.
  const plaqueY = 1.42, plaqueZ = (d / 2) * (1 - (plaqueY - baseY) / (peakY - baseY));
  const plate = bx(FRAME, 0, plaqueY, plaqueZ + 0.045, 1.9, 0.7, 0.08);
  const face = decal(SIGN, 0, plaqueY, plaqueZ + 0.092, 1.68, 0.48, '+z');
  const slopeAngle = -Math.atan((d / 2) / (peakY - baseY)) * 180 / Math.PI;
  transform(plate, { rotX: slopeAngle, about: [0, plaqueY, plaqueZ + 0.045] });
  transform(face, { rotX: slopeAngle, about: [0, plaqueY, plaqueZ + 0.092] });
  const texture = await signTex('기자의 대피라미드', { paper: '#76502e', ink: '#ffdf9a', border: '#d5ae69' });
  return {
    materials: [
      { name: 'Limestone foundation', color: color(218, 181, 122) }, { name: 'Golden limestone faces', color: color(244, 203, 132) },
      { name: 'Course edges', color: color(219, 171, 96) }, { name: 'Capstone', color: color(255, 225, 150) },
      { name: 'Bronze plaque frame', color: color(119, 82, 48) }, { name: 'Korean landmark plaque', texture: 0 },
    ], textures: [texture], bake: { strength: 0.15 },
  };
}

export async function makeCastillo(row) {
  const [STONE, EDGE, LIGHT, GOLD, DOOR, GLASS, SIGN] = [0, 1, 2, 3, 4, 5, 6];
  const W = row.w, D = row.d, base = 0.18, stepH = 0.68, levels = 9;
  bx(STONE, 0, base / 2, 0, W, base, D);
  for (let i = 0; i < levels; i++) {
    const size = W - 1.61 * i, y0 = base + stepH * i;
    bx(i % 2 ? LIGHT : STONE, 0, y0 + stepH / 2, 0, size, stepH, size);
    // Crisp pale coping on each terrace edge, with a modest warm shadow course below it.
    bx(EDGE, 0, y0 + stepH - 0.055, 0, size, 0.08, size);
  }
  const topY = base + stepH * levels;
  bx(LIGHT, 0, topY + 0.13, -1.55, 4.4, 0.26, 4.25);
  // Temple box stands fully on the summit; its front face is aligned to the supplied entrance marker.
  const cz = -1.72, tw = 3.7, td = 3.35, wallBottom = topY + 0.26, wallTop = row.h - 0.3, fz = cz + td / 2;
  bx(STONE, 0, (wallBottom + wallTop) / 2, cz - td / 2 + 0.12, tw, wallTop - wallBottom, 0.24);
  for (const s of [-1, 1]) bx(STONE, s * (tw / 2 - 0.12), (wallBottom + wallTop) / 2, cz, 0.24, wallTop - wallBottom, td);
  const doorW = 0.86, doorH = 1.45, doorY = wallBottom + doorH / 2 + 0.12;
  bx(STONE, -tw / 4 - doorW / 4, doorY, fz, tw / 2 - doorW / 2, doorH, 0.24);
  bx(STONE, tw / 4 + doorW / 4, doorY, fz, tw / 2 - doorW / 2, doorH, 0.24);
  bx(STONE, 0, wallTop - 0.3, fz, tw, Math.max(0.2, wallTop - doorY - doorH / 2), 0.24);
  bx(LIGHT, 0, row.h - 0.15, cz, tw + 0.25, 0.3, td + 0.25);
  // Dark double-leaf portal, set at row.entrance and framed by pale stone jambs.
  bx(DOOR, 0, doorY, row.entrance.z + 0.07, doorW, doorH, 0.07);
  for (const s of [-1, 1]) bx(GOLD, s * (doorW / 2 + 0.11), doorY, row.entrance.z + 0.13, 0.15, doorH + 0.22, 0.13);
  bx(GOLD, 0, doorY + doorH / 2 + 0.12, row.entrance.z + 0.13, doorW + 0.36, 0.16, 0.13);
  bx(GLASS, 0, doorY + 0.58, row.entrance.z + 0.12, 0.08, 0.7, 0.02);

  // Four steep, centered processional stairways climb the original nine-tier silhouette.
  for (let i = 0; i < levels; i++) {
    const y = base + stepH * (i + 1) - 0.045, pos = (W / 2 - 0.45) - (i + 0.5) * 0.86;
    bx(LIGHT, 0, y + 0.045, pos, 1.48, 0.18, 0.92);
    bx(LIGHT, 0, y + 0.045, -pos, 1.48, 0.18, 0.92);
    bx(LIGHT, pos, y + 0.045, 0, 0.92, 0.18, 1.48);
    bx(LIGHT, -pos, y + 0.045, 0, 0.92, 0.18, 1.48);
    // Narrow darker risers articulate the stair rhythm without turning it into a railing.
    bx(EDGE, 0, y - 0.14, pos + 0.42, 1.48, 0.34, 0.08);
    bx(EDGE, pos + 0.42, y - 0.14, 0, 0.08, 0.34, 1.48);
  }
  // Upper landing and a horizontal bilingual-look Korean name plaque above the portal.
  bx(LIGHT, 0, topY + 0.04, 1.12, 4.25, 0.18, 2.35);
  bx(GOLD, 0, wallTop - 0.35, fz + 0.17, 1.95, 0.52, 0.08);
  decal(SIGN, 0, wallTop - 0.35, fz + 0.22, 1.72, 0.38, '+z');

  const texture = await signTex('엘 카스티요', { paper: '#76552d', ink: '#ffe6a8', border: '#d8ab57' });
  return {
    materials: [
      { name: 'Sun-warmed limestone', color: color(219, 177, 112) }, { name: 'Terrace coping', color: color(196, 144, 78) },
      { name: 'Pale carved stone', color: color(245, 220, 170) }, { name: 'Carved gold trim', color: color(192, 139, 58) },
      { name: 'Dark turquoise wooden door', color: color(39, 83, 77) }, { name: 'Door jewel', color: color(48, 119, 112) },
      { name: 'Temple title plaque', texture: 0 },
    ], textures: [texture], bake: { strength: 0.15 },
  };
}

function spire(material, x, z, y0, radius, top, sides = 8) {
  const rings = [
    [y0, radius], [y0 + 0.34, radius * 1.04], [y0 + (top - y0) * 0.42, radius * 0.78],
    [y0 + (top - y0) * 0.7, radius * 0.62], [top - 0.75, radius * 0.35], [top - 0.12, radius * 0.11], [top, 0.015],
  ];
  const faces = [];
  const ring = ([y, r], i) => Array.from({ length: sides }, (_, j) => {
    const a = (j / sides) * Math.PI * 2 + Math.PI / sides;
    return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  });
  const R = rings.map((r, i) => ring(r, i));
  for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < sides; j++) {
    const n = (j + 1) % sides;
    faces.push([R[k][n], R[k][j], R[k + 1][j], R[k + 1][n]]);
  }
  polygons(material, faces);
}

export async function makeSagrada(row) {
  const [STONE, LIGHT, EDGE, ROOF, GLASS, DOOR, GOLD, SIGN] = [0, 1, 2, 3, 4, 5, 6, 7];
  const W = row.w, D = row.d, front = row.entrance.z;
  // Solid cruciform basilica body and its broad low plinth; the original's mass remains below its forest of towers.
  bx(STONE, 0, 0.08, 0, W, 0.16, D);
  bx(STONE, 0, 2.31, 0.92, 8.45, 4.62, 10.76);
  bx(STONE, 0, 2.32, -1.08, 10.55, 4.64, 4.25);
  bx(LIGHT, 0, 4.66, 0.92, 8.62, 0.28, 10.86);
  bx(LIGHT, 0, 4.68, -1.08, 10.72, 0.28, 4.34);
  // Side buttresses and corner piers are chunky stone, not thin sticks.
  for (const s of [-1, 1]) for (const z of [-3.65, -1.1, 1.45, 4.02]) {
    bx(LIGHT, s * 4.32, 2.28, z, 0.55, 4.5, 0.68);
    bx(EDGE, s * 4.32, 4.58, z, 0.72, 0.26, 0.82);
  }
  // Front entrance portal aligns with the catalog marker, with a real dark leaf, frame and threshold.
  const fz = front, doorW = 1.72;
  bx(STONE, -2.48, 2.35, fz - 0.08, 3.44, 4.7, 0.32);
  bx(STONE, 2.48, 2.35, fz - 0.08, 3.44, 4.7, 0.32);
  bx(STONE, 0, 3.98, fz - 0.08, 1.52, 1.44, 0.32);
  bx(LIGHT, -doorW / 2 - 0.13, 1.48, fz + 0.13, 0.22, 2.72, 0.2);
  bx(LIGHT, doorW / 2 + 0.13, 1.48, fz + 0.13, 0.22, 2.72, 0.2);
  bx(LIGHT, 0, 2.89, fz + 0.13, doorW + 0.48, 0.2, 0.2);
  bx(DOOR, 0, 1.37, fz + 0.19, doorW, 2.43, 0.09);
  bx(GOLD, 0, 1.3, fz + 0.25, 0.05, 2.25, 0.03);
  bx(GOLD, 0, 0.4, fz + 0.25, 1.58, 0.06, 0.03);
  bx(LIGHT, 0, 0.16, fz + 0.45, 2.65, 0.18, 0.85);
  // A warm rose window and a clean blue-green clerestory window are inset in the facade.
  cylinder(GLASS, 0, 4.38, fz + 0.115, 0.52, 0.035, { axis: 'z', seg: 12, res: 1 });
  cylinder(GOLD, 0, 4.38, fz + 0.15, 0.63, 0.08, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, spoke = bx(GOLD, Math.sin(a) * 0.27, 4.38 + Math.cos(a) * 0.27, fz + 0.19, 0.035, 0.54, 0.025);
    transform(spoke, { rotZ: -a, about: [Math.sin(a) * 0.27, 4.38 + Math.cos(a) * 0.27, fz + 0.19] });
  }
  bx(SIGN, 0, 3.36, fz + 0.18, 1.66, 0.35, 0.025);
  decal(SIGN, 0, 3.36, fz + 0.201, 1.56, 0.28, '+z');
  for (const s of [-1, 1]) for (const x of [s * 2.05, s * 3.43]) {
    bx(GLASS, x, 2.42, fz + 0.11, 0.5, 1.5, 0.035);
    bx(LIGHT, x - 0.3, 2.42, fz + 0.16, 0.09, 1.72, 0.08);
    bx(LIGHT, x + 0.3, 2.42, fz + 0.16, 0.09, 1.72, 0.08);
    bx(LIGHT, x, 1.56, fz + 0.16, 0.65, 0.09, 0.08);
    bx(LIGHT, x, 3.28, fz + 0.16, 0.65, 0.09, 0.08);
  }
  // Repeated opaque lancet windows along the nave sides, offset from the stone face to avoid coplanar streaking.
  for (const s of [-1, 1]) for (const z of [-3.6, -1.1, 1.45, 4.0]) {
    bx(GLASS, s * 4.252, 2.9, z, 0.035, 1.55, 0.46);
    bx(LIGHT, s * 4.29, 2.9, z - 0.28, 0.08, 1.72, 0.08);
    bx(LIGHT, s * 4.29, 2.9, z + 0.28, 0.08, 1.72, 0.08);
    bx(LIGHT, s * 4.29, 2.05, z, 0.08, 0.08, 0.64);
    bx(LIGHT, s * 4.29, 3.75, z, 0.08, 0.08, 0.64);
  }
  // The basilica's clustered needle towers keep their slender profiles and original height distribution.
  const towers = [
    [0, -0.45, 5.0, 0.55, 20],
    [-1.75, -1.65, 4.8, 0.43, 15.2], [1.75, -1.65, 4.8, 0.43, 15.2],
    [-1.75, 1.15, 4.8, 0.43, 14.2], [1.75, 1.15, 4.8, 0.43, 14.2],
    [0, -3.3, 4.45, 0.39, 13.0], [0, 3.05, 4.45, 0.39, 12.8],
    [-3.62, -3.75, 3.55, 0.34, 10.4], [3.62, -3.75, 3.55, 0.34, 10.4],
    [-4.02, -1.3, 3.55, 0.32, 11.6], [4.02, -1.3, 3.55, 0.32, 11.6],
    [-4.03, 1.55, 3.55, 0.32, 11.0], [4.03, 1.55, 3.55, 0.32, 11.0],
    [-3.78, 4.48, 3.45, 0.31, 10.0], [3.78, 4.48, 3.45, 0.31, 10.0],
    [-2.0, 5.78, 3.28, 0.3, 9.6], [2.0, 5.78, 3.28, 0.3, 9.6],
    [-4.35, 0.15, 3.6, 0.3, 9.9], [4.35, 0.15, 3.6, 0.3, 9.9],
  ];
  for (let i = 0; i < towers.length; i++) {
    const [x, z, y0, r, top] = towers[i];
    bx(LIGHT, x, y0 + 0.27, z, r * 2.3, 0.54, r * 2.3);
    spire(i === 0 ? EDGE : STONE, x, z, y0, r, top, 8);
    // A small turquoise lancet on each front-facing tower shaft and carved collar bands.
    const slitY = y0 + Math.max(0.68, (top - y0) * 0.34);
    bx(GLASS, x, slitY, z + r * 0.82, Math.min(0.13, r * 0.32), Math.min(0.9, (top - y0) * 0.11), 0.035);
    cylinder(GOLD, x, top - 0.62, z, r * 0.42, 0.11, { seg: 8, res: 1 });
  }
  // Stone ribs, small ceramic finials, and a discreet information plaque beside the entry.
  for (const s of [-1, 1]) for (const z of [-4.3, -2.1, 0.2, 2.5, 4.7]) {
    bx(EDGE, s * 4.78, 2.4, z, 0.32, 4.45, 0.36);
  }
  for (const x of [-2.48, 2.48]) {
    bx(GOLD, x, 4.92, fz + 0.16, 0.24, 0.5, 0.16);
    bx(EDGE, x, 5.23, fz + 0.16, 0.52, 0.14, 0.28);
  }
  const texture = await signTex('사그라다 파밀리아', { paper: '#79432e', ink: '#ffe6aa', border: '#d5a15c' });
  return {
    materials: [
      { name: 'Warm ivory basilica stone', color: color(220, 201, 160) }, { name: 'Sunlit carved stone', color: color(241, 219, 174) },
      { name: 'Pale stone tracery', color: color(244, 230, 193) }, { name: 'Roof slate', color: color(92, 106, 107) },
      { name: 'Opaque blue-green glass', color: color(69, 128, 129) }, { name: 'Dark walnut entrance doors', color: color(87, 38, 30) },
      { name: 'Ceramic and brass details', color: color(191, 128, 54) }, { name: 'Heritage sign', texture: 0 },
    ], textures: [texture], bake: { strength: 0.15 },
  };
}
