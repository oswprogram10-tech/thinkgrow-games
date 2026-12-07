// Floor coding mazes: preserve each source's actual colours, tile route and toy positions.
// The three variants deliberately share their geometry builder and neutral texture atlas.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const SMALL = { seg: 1, res: 2, uv: 0.3 };
const ATLAS = {
  title: [0, 0, 384, 64],
  level1: [0, 64, 128, 64], level2: [128, 64, 128, 64], level3: [256, 64, 128, 64],
  commands: [384, 64, 128, 64],
  control: [0, 128, 128, 96], service: [128, 128, 128, 96],
  barrier: [256, 128, 128, 96], tyre: [384, 128, 128, 96],
  start: [320, 272, 96, 48], goal: [416, 272, 96, 48],
  grip: [0, 320, 96, 128], bolt: [96, 320, 64, 64],
  smile: [160, 320, 96, 64], card: [256, 320, 128, 64], power: [384, 320, 64, 64],
  side: [0, 448, 512, 64],
};
for (let i = 0; i < 20; i++) ATLAS['coord' + i] = [(i % 10) * 32, 224 + Math.floor(i / 10) * 24, 32, 24];
for (let i = 0; i < 5; i++) ATLAS['card' + i] = [i * 64, 272, 64, 40];

function source(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  function accessor(id) {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const stride = view.byteStride || width * 4;
    if (a.componentType !== 5126) throw new Error('Unexpected maze source accessor');
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * 4)));
  }
  const groups = json.meshes[0].primitives.map((p) => ({
    positions: accessor(p.attributes.POSITION), colours: accessor(p.attributes.COLOR_0),
    metallic: json.materials[p.material].pbrMetallicRoughness.metallicFactor || 0,
  }));
  function part(group, start, count) {
    const g = groups[group], points = g.positions.slice(start, start + count);
    const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
    const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
    return {
      min, max, c: min.map((n, k) => (n + max[k]) / 2), size: min.map((n, k) => max[k] - n),
      color: g.colours[start].map((n, k) => k < 3 && g.metallic > 0.3 ? n * (1 - g.metallic) : n),
    };
  }
  let arrowEnd = 720;
  const colour = groups[2].colours[720];
  while (groups[2].colours[arrowEnd].every((v, k) => Math.abs(v - colour[k]) < 1e-6)) arrowEnd++;
  function arrow(start) {
    const shape = part(2, start, 132), stem = part(2, start, 84);
    const axis = stem.size[0] > stem.size[2] ? 0 : 2;
    const first = groups[2].positions[start][axis];
    const end = Math.abs(shape.min[axis] - first) > Math.abs(shape.max[axis] - first) ? shape.min[axis] : shape.max[axis];
    const tail = [...shape.c]; tail[axis] = first;
    return { ...shape, tail, direction: axis === 0 ? [Math.sign(end - first), 0] : [0, Math.sign(end - first)], length: Math.abs(end - first) };
  }
  return {
    base: part(0, 0, 36), barriers: [36, 72, 108].map((i) => part(0, i, 36)),
    robot: part(0, 144, 36), wheels: [180, 324].map((i) => part(0, i, 144)),
    cards: [468, 504, 540, 576, 612].map((i) => part(0, i, 36)),
    pole: part(1, 0, groups[1].positions.length),
    tiles: Array.from({ length: 20 }, (_, i) => part(2, i * 36, 36)),
    arrows: Array.from({ length: (arrowEnd - 720) / 132 }, (_, i) => arrow(720 + i * 132)),
    eyes: [0, 288].map((i) => ({ white: part(2, arrowEnd + i, 144), pupil: part(2, arrowEnd + i + 144, 144) })),
    flag: part(2, arrowEnd + 576, 36),
    cardArrows: Array.from({ length: 5 }, (_, i) => arrow(groups[2].positions.length - 660 + i * 132)),
  };
}

function print(material, region, x, y, z, w, h, face = 'up') {
  const part = decal(material, x, y, z, w, h, face);
  const [sx, sy, sw, sh] = ATLAS[region];
  part.uvs = part.uvs.map((v, i) => i % 2 ? (sy + v * sh) / 512 : (sx + v * sw) / 512);
  return part;
}

// Print directly on the existing flat fascia: no floating overlay or change to the board's bounds.
function fasciaPrint(board, material, sign) {
  const positions = [], normals = [], indices = [], uvs = [], remap = new Map(), retained = [];
  const z = sign > 0 ? board.box.max[2] : board.box.min[2];
  for (let i = 0; i < board.indices.length; i += 3) {
    const triangle = board.indices.slice(i, i + 3);
    if (!triangle.every((v) => Math.abs(board.positions[v * 3 + 2] - z) < 1e-7 && board.normals[v * 3 + 2] * sign > 0.999)) {
      retained.push(...triangle); continue;
    }
    for (const v of triangle) {
      if (!remap.has(v)) {
        remap.set(v, positions.length / 3);
        positions.push(...board.positions.slice(v * 3, v * 3 + 3));
        normals.push(...board.normals.slice(v * 3, v * 3 + 3));
      }
      indices.push(remap.get(v));
    }
  }
  if (!indices.length) throw new Error('Missing board fascia');
  const xs = positions.filter((_, i) => i % 3 === 0), ys = positions.filter((_, i) => i % 3 === 1);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const [sx, sy, sw, sh] = ATLAS.side;
  for (let i = 0; i < positions.length; i += 3) {
    const u = sign > 0 ? (positions[i] - x0) / (x1 - x0) : (x1 - positions[i]) / (x1 - x0);
    uvs.push((sx + u * sw) / 512, (sy + (y1 - positions[i + 1]) / (y1 - y0) * sh) / 512);
  }
  board.indices = retained;
  allParts().push({ material, positions, normals, uvs, indices, decal: true,
    box: { min: [x0, y0, z - 0.001], max: [x1, y1, z + 0.001] } });
}

// An opaque, gently rounded printed arrow. It lies on the tile/card instead of hovering above it.
function arrowPrint(material, arrow, y, shaft = 0.014, head = 0.0392, headLength = 0.045) {
  const L = arrow.length, shoulder = L - headLength;
  const corners = [[0, -shaft / 2], [shoulder, -shaft / 2], [shoulder, -head / 2], [L, 0],
    [shoulder, head / 2], [shoulder, shaft / 2], [0, shaft / 2]];
  const points = [];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[(i + corners.length - 1) % corners.length], b = corners[i], c = corners[(i + 1) % corners.length];
    const cut = (p) => {
      const d = Math.hypot(p[0] - b[0], p[1] - b[1]), t = Math.min(0.22, 0.0018 / d);
      return [b[0] + (p[0] - b[0]) * t, b[1] + (p[1] - b[1]) * t];
    };
    const entry = cut(a), exit = cut(c);
    points.push(entry, [0.25 * entry[0] + 0.5 * b[0] + 0.25 * exit[0], 0.25 * entry[1] + 0.5 * b[1] + 0.25 * exit[1]], exit);
  }
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= -1e-10 && cross(b, c, p) >= -1e-10 && cross(c, a, p) >= -1e-10;
  const left = points.map((_, i) => i), triangles = [];
  while (left.length > 3) {
    let found = false;
    for (let i = 0; i < left.length; i++) {
      const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
      if (cross(points[a], points[b], points[c]) <= 1e-10) continue;
      if (left.some((j) => j !== a && j !== b && j !== c && inside(points[j], points[a], points[b], points[c]))) continue;
      triangles.push(a, b, c); left.splice(i, 1); found = true; break;
    }
    if (!found) throw new Error('Maze arrow triangulation failed');
  }
  triangles.push(...left);
  const [dx, dz] = arrow.direction;
  const positions = points.flatMap(([u, v]) => [arrow.tail[0] + dx * u - dz * v, y, arrow.tail[2] + dz * u + dx * v]);
  // A positive 2D winding in x/z faces down, so reverse it for the visible top.
  const indices = [];
  for (let i = 0; i < triangles.length; i += 3) indices.push(triangles[i], triangles[i + 2], triangles[i + 1]);
  allParts().push({ material, positions, normals: points.flatMap(() => [0, 1, 0]),
    uvs: points.flatMap(() => [0, 0]), indices, decal: true,
    box: { min: [Math.min(...positions.filter((_, i) => i % 3 === 0)), y - 0.001, Math.min(...positions.filter((_, i) => i % 3 === 2))],
      max: [Math.max(...positions.filter((_, i) => i % 3 === 0)), y + 0.001, Math.max(...positions.filter((_, i) => i % 3 === 2))] } });
}

async function atlasTexture() {
  const text = (x, y, size, value, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${value}</text>`;
  const group = (key, body) => { const [x, y] = ATLAS[key]; return `<g transform="translate(${x} ${y})">${body}</g>`; };
  const screw = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b9b9b9" stroke="#606060" stroke-width="1.5"/><path d="M${x - r * 0.6} ${y}h${r * 1.2}m${-r * 0.6} ${-r * 0.6}v${r * 1.2}" fill="none" stroke="#606060" stroke-width="1.5"/>`;
  let content = group('title', text(192, 29, 28, '로봇 코딩 미로', 'text-anchor="middle" font-weight="bold"') + text(192, 53, 15, '생각하고 · 순서대로', 'text-anchor="middle"'));
  for (let i = 1; i <= 3; i++) content += group('level' + i,
    `<rect x="4" y="4" width="120" height="56" rx="12" fill="none" stroke="#707070" stroke-width="2"/>` +
    text(22, 39, 23, '0' + i, 'font-weight="bold"') + text(76, 39, 20, ['순서', '반복', '선택'][i - 1], 'text-anchor="middle"'));
  content += group('commands', text(64, 27, 22, '명령 카드', 'text-anchor="middle" font-weight="bold"') + text(64, 51, 13, '순서대로 놓아요', 'text-anchor="middle"'));
  content += group('control', `<rect x="8" y="7" width="112" height="82" rx="13" fill="none" stroke="#727272" stroke-width="2"/>` +
    screw(18, 17, 3) + screw(110, 17, 3) + screw(18, 79, 3) + screw(110, 79, 3) +
    text(64, 34, 18, '코봇', 'text-anchor="middle" font-weight="bold"') +
    '<circle cx="43" cy="59" r="12" fill="#c5c5c5" stroke="#666" stroke-width="2"/><path d="M43 48v11m-7-8a10 10 0 1 0 14 0" fill="none" stroke="#555" stroke-width="2"/><path d="M74 57h28m-28 7h28m-28 7h28" stroke="#777" stroke-width="3"/>'
  );
  content += group('service', `<rect x="6" y="8" width="116" height="80" rx="9" fill="none" stroke="#737373" stroke-width="2"/>` +
    screw(15, 17, 3) + screw(113, 17, 3) + screw(15, 79, 3) + screw(113, 79, 3) +
    '<path d="M34 29h60m-60 10h60m-60 10h60" stroke="#777" stroke-width="4"/><rect x="48" y="57" width="32" height="10" rx="4" fill="#666"/>' + text(64, 81, 11, '충전 · 전원', 'text-anchor="middle"'));
  content += group('barrier', '<rect x="5" y="5" width="118" height="86" rx="9" fill="none" stroke="#888" stroke-width="2"/>' +
    screw(15, 16) + screw(113, 16) + screw(15, 80) + screw(113, 80) +
    '<path d="M64 22l19 31H45z" fill="none" stroke="#666" stroke-width="3"/>' + text(64, 48, 20, '!', 'text-anchor="middle" font-weight="bold"') + text(64, 77, 18, '장애물', 'text-anchor="middle"'));
  content += group('tyre', '<ellipse cx="64" cy="48" rx="43" ry="37" fill="none" stroke="#777" stroke-width="4"/><ellipse cx="64" cy="48" rx="28" ry="24" fill="none" stroke="#aaa" stroke-width="3"/><path d="M64 16v13m0 38v13M27 48h14m46 0h14M37 26l10 10m34 25l10 10M38 70l10-10m33-24l10-10" stroke="#666" stroke-width="4"/>');
  for (let i = 0; i < 20; i++) content += group('coord' + i, text(16, 18, 16, String.fromCharCode(65 + Math.floor(i / 4)) + (i % 4 + 1), 'text-anchor="middle" fill="#8b8b8b"'));
  for (let i = 0; i < 5; i++) content += group('card' + i, text(32, 28, 25, String(i + 1).padStart(2, '0'), 'text-anchor="middle" font-weight="bold"'));
  content += group('start', '<rect x="2" y="3" width="92" height="42" rx="9" fill="none" stroke="#888" stroke-width="2"/>' + text(48, 32, 25, '출발', 'text-anchor="middle" font-weight="bold"'));
  content += group('goal', '<path d="M5 6h9v9H5zm9 9h9v9h-9zm-9 9h9v9H5z" fill="#777"/>' + text(61, 32, 25, '도착', 'text-anchor="middle" font-weight="bold"'));
  content += group('grip', '<rect x="24" y="7" width="48" height="114" rx="22" fill="none" stroke="#888" stroke-width="3"/><rect x="34" y="24" width="28" height="80" rx="14" fill="#626262"/>' + screw(48, 16, 3) + screw(48, 112, 3));
  content += group('bolt', screw(32, 32, 19));
  content += group('smile', '<path d="M25 20q23 27 46 0" fill="none" stroke="#595959" stroke-width="7" stroke-linecap="round"/>');
  content += group('card', '<rect x="3" y="3" width="122" height="58" rx="9" fill="none" stroke="#888" stroke-width="1.5"/><path d="M13 12h12m78 0h12M13 52h12m78 0h12" stroke="#aaa" stroke-width="2"/>');
  content += group('power', '<path d="M32 9v24m-11-14a20 20 0 1 0 22 0" fill="none" stroke="#777" stroke-width="5" stroke-linecap="round"/>');
  content += group('side', text(256, 29, 27, '로봇 코딩 교실', 'text-anchor="middle" font-weight="bold"') + text(256, 53, 16, '움직임 카드를 차례대로 놓아요', 'text-anchor="middle"'));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/><g font-family="WenQuanYi Zen Hei" fill="#575757">${content}</g></svg>`, 512, 512);
}

export default async function make(row) {
  const s = source(row.short), variant = Number(row.short.slice(-3));
  const materials = [];
  const add = (name, color, texture) => {
    materials.push({ name, color, ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const paint = (name, color) => add(name, color, 1);
  const ink = (name, color) => add(name, color, 2);
  const body = variant === 1 ? add('Original warm tan wood', s.base.color, 0) : paint('Original coloured board', s.base.color);
  const bodyInk = ink('Engraved board lettering', s.base.color);
  const barrier = paint('Original obstacle and card colour', s.barriers[0].color);
  const barrierInk = ink('Obstacle and card markings', s.barriers[0].color);
  const robot = paint('Original robot cover colour', s.robot.color);
  const robotInk = ink('Robot panel seams and controls', s.robot.color);
  const rubber = add('Original dark rubber wheels', s.wheels[0].color);
  const tyreInk = ink('Rubber tread and hub rings', s.wheels[0].color.map((n, k) => k < 3 ? Math.min(n * 1.5, 1) : n));
  const ivory = add('Original ivory eyes and command arrows', s.eyes[0].white.color);
  const pupil = add('Original navy pupils', s.eyes[0].pupil.color);
  const route = add('Original route arrow colour', s.arrows[0].color);
  const pole = add('Source brass with metallic brightness compensation', s.pole.color);
  const flag = paint('Original green goal flag', s.flag.color);
  const flagInk = ink('Goal flag lettering', s.flag.color);
  const steel = add('Small inset screw heads', [...PALETTE.charcoal.map((n) => Math.pow((n / 255 + 0.055) / 1.055, 2.4)), 1]);
  const tileMaterials = new Map();
  function tileLook(color) {
    const key = color.join(',');
    if (!tileMaterials.has(key)) tileMaterials.set(key, { surface: paint('Source tile ' + tileMaterials.size, color), ink: ink('Tile coordinate print ' + tileMaterials.size, color) });
    return tileMaterials.get(key);
  }
  const roundSource = (mat, part, radius, options = SMALL) => roundedBox(mat, ...part.c, ...part.size, radius, options);

  // The main slab retains the exact footprint, original thickness and floor contact.
  const board = roundedBox(body, 0, s.base.size[1] / 2, 0, row.w, s.base.size[1], row.d, 0.014, { seg: 2, res: 1, uv: 1.1 });
  fasciaPrint(board, bodyInk, 1);
  fasciaPrint(board, bodyInk, -1);
  print(bodyInk, 'title', -0.06, 0.0904, -0.543, 0.58, 0.074);
  print(bodyInk, 'level' + variant, -0.669, 0.0904, -0.355, 0.114, 0.062);
  print(bodyInk, 'commands', -0.66, 0.0904, 0.518, 0.105, 0.054);
  for (const x of [-0.672, 0.672]) print(bodyInk, 'grip', x, 0.0904, 0.04, 0.055, 0.205);
  for (const x of [-0.699, 0.699]) for (const z of [-0.548, 0.548]) {
    print(bodyInk, 'bolt', x, 0.0904, z, 0.022, 0.022);
    cylinder(steel, x, 0.0908, z, 0.0045, 0.0014, { seg: 8, res: 1 });
  }

  for (const [i, tile] of s.tiles.entries()) {
    const mat = tileLook(tile.color);
    roundSource(mat.surface, tile, 0.004);
    print(mat.ink, 'coord' + i, tile.c[0] - 0.077, tile.max[1] + 0.00025, tile.c[2] + 0.081, 0.037, 0.022);
  }
  for (const arrow of s.arrows) arrowPrint(route, arrow, s.tiles[0].max[1] + 0.0005);
  const startTile = s.tiles.find((t) => Math.abs(t.c[0] - s.robot.c[0]) < 0.01 && Math.abs(t.c[2] - s.robot.c[2]) < 0.01);
  const goalTile = s.tiles.find((t) => Math.abs(t.c[0] - s.pole.c[0]) < 0.01 && Math.abs(t.c[2] - s.pole.c[2]) < 0.01);
  print(tileLook(startTile.color).ink, 'start', startTile.c[0], startTile.max[1] + 0.0003,
    startTile.c[2] + (variant === 2 ? 0.091 : -0.091), 0.074, 0.029);
  print(tileLook(goalTile.color).ink, 'goal', goalTile.c[0], goalTile.max[1] + 0.0003,
    goalTile.c[2] + (variant === 3 ? -0.081 : 0.081), 0.084, 0.035);

  for (const wall of s.barriers) {
    roundSource(barrier, wall, 0.006);
    print(barrierInk, 'barrier', wall.c[0], wall.c[1], wall.max[2] + 0.00025, 0.149, 0.081, '+z');
    print(barrierInk, 'barrier', wall.c[0], wall.c[1], wall.min[2] - 0.00025, 0.149, 0.081, '-z');
    for (const side of [-1, 1]) for (const x of [-0.057, 0.057]) {
      cylinder(steel, wall.c[0] + x, wall.c[1] + 0.027, wall.c[2] + side * (wall.size[2] / 2 + 0.0002),
        0.0025, 0.001, { axis: 'z', seg: 6, res: 1 });
    }
  }

  for (const [i, card] of s.cards.entries()) {
    roundSource(barrier, card, 0.005);
    print(barrierInk, 'card', card.c[0], card.max[1] + 0.0002, card.c[2], 0.157, 0.087);
    print(barrierInk, 'card' + i, card.c[0] - 0.06, card.max[1] + 0.0004, card.c[2] + 0.003, 0.022, 0.018);
    arrowPrint(ivory, s.cardArrows[i], card.max[1] + 0.0007, 0.009, 0.028, 0.025);
  }

  roundSource(robot, s.robot, 0.011, { seg: 2, res: 1, uv: 0.18 });
  print(robotInk, 'control', s.robot.c[0], s.robot.max[1] + 0.00025, s.robot.c[2], 0.134, 0.105);
  cylinder(pupil, s.robot.c[0] - 0.022, s.robot.max[1] + 0.0015, s.robot.c[2] + 0.012,
    0.009, 0.003, { seg: 12, res: 1 });
  cylinder(ivory, s.robot.c[0] - 0.022, s.robot.max[1] + 0.00315, s.robot.c[2] + 0.012,
    0.0018, 0.0004, { seg: 8, res: 1 });
  cylinder(flag, s.robot.c[0] + 0.034, s.robot.max[1] + 0.0008, s.robot.c[2] - 0.008,
    0.003, 0.0012, { seg: 8, res: 1 });
  print(robotInk, 'service', s.robot.c[0], s.robot.c[1], s.robot.min[2] - 0.00025, 0.128, 0.079, '-z');
  print(robotInk, 'smile', s.robot.c[0], 0.149, s.robot.max[2] + 0.0003, 0.046, 0.026, '+z');
  for (const wheel of s.wheels) {
    cylinder(rubber, ...wheel.c, wheel.size[1] / 2, wheel.size[0], { axis: 'x', seg: 16, res: 1 });
    const side = wheel.c[0] < s.robot.c[0] ? -1 : 1;
    print(tyreInk, 'tyre', wheel.c[0] + side * (wheel.size[0] / 2 + 0.0002), wheel.c[1], wheel.c[2], 0.064, 0.064, side < 0 ? '-x' : '+x');
    cylinder(steel, wheel.c[0] + side * wheel.size[0] / 2, wheel.c[1], wheel.c[2], 0.009, 0.001, { axis: 'x', seg: 10, res: 1 });
  }
  for (const eye of s.eyes) {
    for (const [piece, material] of [[eye.white, ivory], [eye.pupil, pupil]]) {
      cylinder(material, ...piece.c, piece.size[0] / 2, piece.size[2], { axis: 'z', seg: 16, res: 1 });
    }
  }

  cylinder(pole, ...s.pole.c, s.pole.size[0] / 2, s.pole.size[1], { seg: 12, res: 1 });
  cylinder(pole, s.pole.c[0], 0.108, s.pole.c[2], 0.014, 0.006, { seg: 12, res: 1 });
  roundSource(flag, s.flag, 0.003);
  for (const side of [-1, 1]) print(flagInk, 'goal', s.flag.c[0] + 0.002, s.flag.c[1], s.flag.c[2] + side * (s.flag.size[2] / 2 + 0.0002), 0.067, 0.037, side > 0 ? '+z' : '-z');

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error('Maze point budget exceeded: ' + points);
  return {
    materials,
    textures: [
      await woodTexture({ ...WOODS.oak, base: [255, 255, 255] }, { size: 128, seed: 297, marks: true }),
      await paintTexture([255, 255, 255], { size: 128, seed: 297, chips: 1 }),
      await atlasTexture(),
    ],
    bake: { strength: 0.12 },
  };
}
