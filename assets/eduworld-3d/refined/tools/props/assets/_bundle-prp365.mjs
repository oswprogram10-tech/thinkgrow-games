// Chemistry set: keep the source layout, glassware dimensions and lesson colours.
import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, drawing } from '../../style.mjs';

const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-flaskset-001.glb';
const ATLAS_W = 512, ATLAS_H = 256;
const LABELS = {
  rack: [0, 0, 256, 64], tray: [256, 0, 256, 64],
  bottle: [0, 64, 128, 96], bulb: [128, 64, 128, 96],
  flask: [256, 64, 128, 96], cylinder: [384, 64, 128, 96],
  tubes: [0, 160, 320, 48], scale: [320, 160, 192, 96],
};

function originalData() {
  const file = readFileSync(ORIGINAL), length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length).toString());
  const binary = 28 + length;
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    if (a.componentType !== 5126) throw new Error('Expected source float attributes');
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) =>
      file.readFloatLE(binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || dimensions * 4) + k * 4)));
  };
  return json.meshes[0].primitives.map((p) => ({
    positions: accessor(p.attributes.POSITION), normals: accessor(p.attributes.NORMAL),
    colors: accessor(p.attributes.COLOR_0), material: json.materials[p.material],
  }));
}

function addMesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// Revolved profiles allow hollow mouths, rolled lips and softened bottle shoulders.
function lathe(mat, x, z, profile, { seg = 16, zScale = 1 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], length = Math.hypot(dr, dy) || 1;
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      P.push(x + r * c, y, z + r * sn * zScale);
      const normal = [dy / length * c, -dr / length, dy / length * sn / zScale];
      const nl = Math.hypot(...normal) || 1;
      N.push(...normal.map(v => v / nl)); U.push(s / seg, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const a = j * (seg + 1) + s, b = a + seg + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return addMesh(mat, P, N, U, I);
}

// A continuous wooden shelf with five actual round sockets, at the original height.
function rackShelf(mat) {
  const P = [], N = [], U = [], I = [];
  const quad = (pts, normal) => {
    const k = P.length / 3;
    for (const p of pts) { P.push(...p); N.push(...normal); U.push(p[0] / .35, p[2] / .35); }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (let t = 0; t < 5; t++) {
    const cx = .186 + .072 * t, ring = [];
    const corner = Math.atan2(.12, .036);
    const angles = [...Array.from({ length: 16 }, (_, s) => s / 16 * Math.PI * 2), corner, Math.PI - corner, Math.PI + corner, 2 * Math.PI - corner].sort((a, b) => a - b);
    for (const angle of angles) {
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const outer = Math.min(.036 / Math.abs(dx), .12 / Math.abs(dz));
      ring.push([cx + dx * .0274, dz * .0274, cx + dx * outer, dz * outer]);
    }
    for (let s = 0; s < ring.length; s++) {
      const a = ring[s], b = ring[(s + 1) % ring.length];
      quad([[a[0], .28, a[1]], [b[0], .28, b[1]], [b[2], .28, b[3]], [a[2], .28, a[3]]], [0, 1, 0]);
      quad([[a[2], .26, a[3]], [b[2], .26, b[3]], [b[0], .26, b[1]], [a[0], .26, a[1]]], [0, -1, 0]);
      const nx = cx - (a[0] + b[0]) / 2, nz = -(a[1] + b[1]) / 2, length = Math.hypot(nx, nz);
      quad([[a[0], .26, a[1]], [b[0], .26, b[1]], [b[0], .28, b[1]], [a[0], .28, a[1]]], [nx / length, 0, nz / length]);
    }
  }
  quad([[.15, .26, .12], [.51, .26, .12], [.51, .28, .12], [.15, .28, .12]], [0, 0, 1]);
  quad([[.51, .26, -.12], [.15, .26, -.12], [.15, .28, -.12], [.51, .28, -.12]], [0, 0, -1]);
  quad([[.15, .26, -.12], [.15, .26, .12], [.15, .28, .12], [.15, .28, -.12]], [-1, 0, 0]);
  quad([[.51, .26, .12], [.51, .26, -.12], [.51, .28, -.12], [.51, .28, .12]], [1, 0, 0]);
  return addMesh(mat, P, N, U, I);
}

function label(mat, region, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [sx, sy, sw, sh] = region;
  p.uvs = p.uvs.map((v, i) => i % 2 ? (sy + v * sh) / ATLAS_H : (sx + v * sw) / ATLAS_W);
  return p;
}

// Stickers follow the vessel instead of hovering on a tangent plane.
function vesselLabel(mat, region, x, y, z, w, h, radiusAt, zScale = 1) {
  const P = [], N = [], U = [], I = [], columns = 6, rows = 3;
  const [sx, sy, sw, sh] = region;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
    const yy = y + (j / rows - .5) * h, dx = (i / columns - .5) * w;
    const r = radiusAt(yy), radialZ = Math.sqrt(Math.max(0, r * r - dx * dx));
    const derivative = (radiusAt(yy + .0001) - radiusAt(yy - .0001)) / .0002;
    const n = [dx / r, -derivative, radialZ / (r * zScale)], length = Math.hypot(...n);
    const normal = n.map(v => v / length);
    P.push(x + dx + normal[0] * .0015, yy + normal[1] * .0015, z + radialZ * zScale + normal[2] * .0015);
    N.push(...normal); U.push((sx + i / columns * sw) / ATLAS_W, (sy + (1 - j / rows) * sh) / ATLAS_H);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + columns + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return addMesh(mat, P, N, U, I);
}

async function labelAtlas() {
  const paper = '#f8f4e8', ink = '#535b63', line = '#b4bfc0';
  const panels = Object.entries(LABELS).filter(([name]) => name !== 'scale').map(([, [x, y, w, h]]) =>
    `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="5" fill="${paper}" stroke="${line}" stroke-width="2"/>`).join('');
  const text = (x, y, words, size = 22, color = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${words}</text>`;
  const numbers = [1, 2, 3, 4, 5].map((n, i) => text(32 + i * 64, 192, String(n).padStart(2, '0'), 26)).join('');
  const scale = Array.from({ length: 15 }, (_, i) => `<path d="M${330 + (i % 5 ? 16 : 0)} ${166 + i * 5.6}h${i % 5 ? 18 : 34}" stroke="${paper}" stroke-width="2"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${panels}${text(128, 40, '시험관 · 5개', 28)}${text(384, 40, '기초 과학 실험', 27)}${text(64, 100, '시약', 26)}${text(64, 130, '관찰용', 18)}${text(192, 104, '플라스크', 20)}${text(192, 136, '100 mL', 21)}${text(320, 104, '삼각', 24)}${text(320, 136, '250 mL', 21)}${text(448, 104, '눈금', 24)}${text(448, 136, '100 mL', 20)}${numbers}${scale}${text(402, 184, '100', 14, paper)}${text(402, 212, '50', 14, paper)}</svg>`, ATLAS_W, ATLAS_H);
}

export default async function make(row) {
  const source = originalData(), materials = [], materialIds = new Map();
  const sourceMat = (primitive, vertex) => {
    const s = source[primitive], rgba = s.colors[vertex], pbr = s.material.pbrMetallicRoughness;
    const factor = pbr.baseColorFactor || [1, 1, 1, 1], metal = pbr.metallicFactor || 0;
    const color = rgba.map((v, k) => v * factor[k] * (k < 3 && metal > .3 ? 1 - metal : 1));
    const key = color.map(v => v.toFixed(7)).join(',');
    if (!materialIds.has(key)) {
      materialIds.set(key, materials.length);
      materials.push({ name: `Source-${primitive}-${vertex}`, color,
        ...(color[3] < .99 ? { alpha: 'blend' } : {}) });
    }
    return materialIds.get(key);
  };
  const WOOD = sourceMat(0, 0), IVORY = sourceMat(0, 174), CORK = sourceMat(0, 324), BLACK = sourceMat(0, 450);
  const GLASS = sourceMat(1, 0), RIM = sourceMat(1, 60), PRINT = sourceMat(1, 120);
  materials[WOOD].name = 'Original dark warm wood with fine grain'; materials[WOOD].texture = 0;
  const LABEL = materials.length; materials.push({ name: 'Korean lab labels and measurement print', texture: 1, alpha: 'mask' });
  const METAL = materials.length; materials.push({ name: 'Small recessed steel fasteners', color: [...PALETTE.steel.map(v => v / 255 * .45), 1] });
  const JOIN = materials.length; materials.push({ name: 'Fine tray joinery recess', color: materials[WOOD].color.map((v, k) => k < 3 ? v * .62 : v) });

  // Preserve source triangles for all coloured contents, including exact blue meniscus.
  const copy = (primitive, start, end, { top = false } = {}) => {
    const src = source[primitive], groups = new Map();
    for (let v = start; v < end; v += 3) {
      const mat = sourceMat(primitive, v);
      if (!groups.has(mat)) groups.set(mat, { P: [], N: [], U: [], I: [], keys: new Map() });
      const g = groups.get(mat);
      for (let k = v; k < v + 3; k++) {
        const p = src.positions[k].slice();
        if (top) p[1] -= .7812156677246094 - row.h;
        const n = src.normals[k], key = [...p, ...n].map(v => v.toFixed(7)).join(',');
        if (!g.keys.has(key)) { g.keys.set(key, g.P.length / 3); g.P.push(...p); g.N.push(...n); g.U.push(0, 0); }
        g.I.push(g.keys.get(key));
      }
    }
    for (const [mat, g] of groups) addMesh(mat, g.P, g.N, g.U, g.I);
  };

  const rounded = (mat, x, y, z, w, h, d, r = .003) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: .35 });
  // Original tray footprint and 30 mm lip; the ivory removable liner stays ivory.
  rounded(WOOD, 0, .015, 0, row.w, .03, row.d, .004);
  for (const s of [-1, 1]) {
    rounded(WOOD, s * .585, .045, 0, .03, .03, .64, .003);
    rounded(WOOD, 0, .045, s * .335, 1.2, .03, .03, .003);
    for (const x of [-.57, .57]) box(JOIN, x, .0601, s * .335, .0012, .0006, .024);
  }
  rounded(IVORY, 0, .031, 0, 1.14, .002, .64, .0006);
  // The rack retains 30 mm uprights, its two shelves and its original open sides.
  for (const x of [.135, .525]) rounded(WOOD, x, .196, 0, .03, .328, .30, .004);
  rounded(WOOD, .33, .07, 0, .36, .02, .24, .003);
  rackShelf(WOOD);

  for (let i = 0; i < 5; i++) {
    const x = .186 + .072 * i;
    lathe(GLASS, x, 0, [[0, .082], [.015, .082], [.023, .086], [.026, .095], [.026, .513], [.0255, .52]], { seg: 12, zScale: .9510565 });
    lathe(RIM, x, 0, [[.0255, .52], [.0225, .52]], { seg: 12, zScale: .9510565 });
    lathe(GLASS, x, 0, [[.0225, .52], [.0225, .098], [.018, .092], [0, .092]], { seg: 12, zScale: .9510565 });
    // Keep every source identification band at exactly its original position.
    copy(1, i * 126 + 120, i * 126 + 126);
    vesselLabel(LABEL, [i * 64, 160, 64, 48], x, .463, 0, .030, .023, () => .026, .9510565);
  }
  // Conical flask, original 360 mm body, 130 mm neck and 144 mm rim.
  lathe(GLASS, -.32, -.06, [[0, .034], [.171, .034], [.18, .041], [.179, .053], [.065, .39], [.065, .52], [.061, .52], [.061, .391], [.174, .052], [.171, .041], [0, .041]], { seg: 20 });
  lathe(GLASS, -.32, -.06, [[.064, .52], [.070, .52], [.072, .525], [.072, .54], [.068, .545], [.060, .545], [.060, .523]], { seg: 16 });
  copy(1, 1074, 1092); // The three source graduation bars are lesson geometry.
  // Round-bottom flask and its original separate cork rest and neck.
  cylinder(CORK, -.14, .0575, .18, .088, .045, { seg: 14, res: 2 });
  const bulb = [];
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + i / 12 * Math.PI;
    bulb.push([.11 * Math.cos(a), .18 + .11 * Math.sin(a)]);
  }
  lathe(GLASS, -.14, .18, bulb, { seg: 20 });
  lathe(GLASS, -.14, .18, [[.042, .28], [.042, .512], [.041, .52], [.0355, .52], [.0355, .284]], { seg: 16 });
  // Graduated cylinder's hexagonal foot and full-width cylinder are unchanged.
  cylinder(GLASS, -.44, .0475, .18, .075, .025, { seg: 6, res: 2 });
  lathe(GLASS, -.44, .18, [[0, .06], [.037, .06], [.042, .065], [.042, .714], [.0415, .72], [.0365, .72], [.0365, .068], [0, .068]], { seg: 16 });
  copy(1, 2226, 2298, { top: true }); // The original stirrer's lean and exact height.
  // Original amber dropper, glass collar and black rubber pipette at the front.
  const AMBER = sourceMat(2, 684);
  lathe(AMBER, .04, .22, [[0, .035], [.037, .035], [.044, .042], [.044, .17], [.039, .18], [0, .18]], { seg: 16 });
  lathe(GLASS, .04, .22, [[.020, .18], [.020, .225], [.018, .23], [0, .23]], { seg: 12 });
  lathe(BLACK, .04, .22, [[0, .23], [.025, .23], [.025, .24], [.019, .289], [.014, .30], [0, .30]], { seg: 12 });
  // Source liquid colours remain on the same vessels, with identical shape and fill levels.
  copy(2, 0, 684);

  // Small, practical surface details: labels, screws, cap grip and printed scale.
  label(LABEL, LABELS.rack, .33, .270, .1225, .21, .016);
  label(LABEL, LABELS.rack, .5418, .185, 0, .185, .046, '+x');
  label(LABEL, LABELS.tray, .315, .0335, .290, .22, .032, 'up');
  vesselLabel(LABEL, LABELS.bottle, .04, .110, .22, .050, .059, () => .044);
  vesselLabel(LABEL, LABELS.bulb, -.14, .221, .18, .064, .044, y => Math.sqrt(.11 ** 2 - (y - .18) ** 2));
  vesselLabel(LABEL, LABELS.cylinder, -.44, .131, .18, .048, .039, () => .042);
  for (const x of [.119, .541]) for (const y of [.07, .27]) for (const z of [-.085, .085]) {
    cylinder(METAL, x, y, z, .006, .002, { axis: 'x', seg: 8, res: 2 });
    decal(BLACK, x < .2 ? x - .0016 : x + .0016, y, z, .007, .0011, x < .2 ? '-x' : '+x');
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    cylinder(BLACK, .04 + .0235 * Math.cos(a), .24, .22 + .0235 * Math.sin(a), .0014, .014, { seg: 5, res: 2 });
  }
  for (let i = 0; i < 12; i++) {
    const y = .214 + i * .037;
    decal(PRINT, -.44, y, .2235, i % 3 === 0 ? .026 : .014, .0021, '+z');
  }

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Chemistry set exceeds 6000 points: ${points}`);
  return { materials, textures: [await woodTexture({ ...WOODS.walnut, base: [255, 255, 255], grain: .045 }, { size: 128, marks: false }), await labelAtlas()], bake: { strength: .06 } };
}
