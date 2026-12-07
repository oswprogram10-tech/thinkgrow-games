// T05 rail workshops: preserve the original three open bays, narrow columns,
// transverse gable (A), elliptical barrel roof and attached staff office (B).
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, brickTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const LOOKS = {
  '02a': { wall: P.butter, roof: P.teal, roofK: .48, accent: P.teal, door: P.teal, office: P.cream },
  '02b': { wall: P.peach, roof: P.navy, roofK: .62, accent: P.navy, door: P.navy, office: P.butter },
  '03a': { wall: P.sky, roof: P.navy, roofK: .64, accent: P.navy, door: P.navy, office: P.ivory },
  '03b': { wall: P.mint, roof: P.teal, roofK: .46, accent: P.teal, door: P.teal, office: P.peach },
};

// All four models reuse the same detail atlas, brick and birch textures.
async function textures(fast) {
  const name = fast ? '고속열차 정비동' : '기관차고';
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="160">
    <rect width="512" height="160" rx="7" fill="#fff3d4"/>
    <rect x="5" y="5" width="502" height="150" rx="6" fill="none" stroke="#527a75" stroke-width="6"/>
    <path d="M126 20V140" stroke="#b8c9b1" stroke-width="3"/>
    <text x="316" y="83" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${fast ? 46 : 70}" fill="#345c62">${name}</text>
    <text x="316" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#6e7d67">차량관리 · 안전제일</text>
  </svg>`, 512, 160);
  const labels = ['01', '02', '03', '정비중', '안전 제일', '직원 출입', '소화기', '공구함',
    '52-1', '52-2', '53-1', '53-2', '점검 기록', '전원', '분리수거', '철도 정비'];
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#fff4d9"/>
    ${labels.map((text, i) => {
      const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
      return `<rect x="${x + 2}" y="${y + 2}" width="60" height="60" rx="4" fill="${i === 6 ? '#a95e56' : i < 3 ? '#476c76' : '#fff4d9'}"/>
      <rect x="${x + 5}" y="${y + 5}" width="54" height="54" rx="2" fill="none" stroke="${i < 3 || i === 6 ? '#dce8df' : '#779692'}" stroke-width="2"/>
      <text x="${x + 32}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 3 ? 32 : i >= 8 && i <= 11 ? 21 : 12}" fill="${i < 3 || i === 6 ? '#fff4d9' : '#46676a'}">${text}</text>`;
    }).join('')}
  </svg>`, 256, 256);
  return [sign, atlas,
    await brickTexture(P.clay, { rows: 7, mortar: P.sand, size: 128, seed: 840 }),
    await woodTexture('birch', { size: 128, marks: false, seed: 841 })];
}

function label(mat, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const u = tile % 4, v = Math.floor(tile / 4);
  p.uvs = p.uvs.map((t, i) => ((i % 2 ? v : u) + .025 + t * .95) / 4);
  return p;
}

// Local facade axes: horizontal u, vertical y, outward n. No stacked coplanar panes.
function faceBox(mat, f, u, y, n, w, h, depth) {
  const p = box(mat, u, y, n, w, h, depth);
  transform(p, { rotY: Math.atan2(f.nx, f.nz) * 180 / Math.PI, move: [f.x, 0, f.z] });
  return p;
}

// The back of a window surround is buried in the reveal. One continuous ring
// retains the original frame depth with half the points of four complete boxes.
function windowRing(mat, f, y, w, h, frame) {
  const positions = [], normals = [], uvs = [], indices = [];
  const outer = [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]];
  const inner = [[-w / 2 + frame, y - h / 2 + frame], [w / 2 - frame, y - h / 2 + frame], [w / 2 - frame, y + h / 2 - frame], [-w / 2 + frame, y + h / 2 - frame]];
  const quad = (ps, normal) => {
    const offset = positions.length / 3;
    positions.push(...ps.flat()); normals.push(...normal, ...normal, ...normal, ...normal);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1); indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
  };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = outer[i], b = outer[j], c = inner[i], d = inner[j];
    quad([[...a, .0375], [...b, .0375], [...d, .0375], [...c, .0375]], [0, 0, 1]);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    quad([[...a, -.0375], [...b, -.0375], [...b, .0375], [...a, .0375]], [dy / l, -dx / l, 0]);
    quad([[...c, .0375], [...d, .0375], [...d, -.0375], [...c, -.0375]], [-dy / l, dx / l, 0]);
  }
  const p = { material: mat, positions, normals, uvs, indices };
  allParts().push(p);
  transform(p, { rotY: Math.atan2(f.nx, f.nz) * 180 / Math.PI, move: [f.x, 0, f.z] });
}

// Give the inside face its own light plaster, with the exterior face removed.
function insideFace(part, nx, nz, mat) {
  const vertices = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    if (part.normals[3 * i] === nx && part.normals[3 * i + 1] === 0 && part.normals[3 * i + 2] === nz) vertices.push(i);
  }
  const set = new Set(vertices), map = new Map(vertices.map((v, i) => [v, i]));
  const chosen = [], kept = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3);
    if (tri.every(v => set.has(v))) chosen.push(...tri.map(v => map.get(v)));
    else kept.push(...tri);
  }
  part.indices = kept;
  allParts().push({ material: mat, positions: vertices.flatMap(i => part.positions.slice(i * 3, i * 3 + 3)),
    normals: vertices.flatMap(i => part.normals.slice(i * 3, i * 3 + 3)),
    uvs: vertices.flatMap(i => part.uvs.slice(i * 2, i * 2 + 2)), indices: chosen, box: part.box });
}

// Extrude the original roof profiles. The cap polygons are fans from a point on
// the flat underside, while every curved roof strip has its own outward normal.
function roofProfile(topMat, endMat, profile, length, cx, cz, axis) {
  const map = (a, y, t) => axis === 'x' ? [cx + a, y, cz + t] : [cx + t, y, cz + a];
  const add = (material, positions, normals, uvs, indices) => {
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
  };
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i], b = profile[(i + 1) % profile.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const normal = axis === 'x' ? [-dy / l, dx / l, 0] : [0, dx / l, -dy / l];
    const pos = [map(a[0], a[1], -length / 2), map(b[0], b[1], -length / 2), map(b[0], b[1], length / 2), map(a[0], a[1], length / 2)].flat();
    add(topMat, pos, [...normal, ...normal, ...normal, ...normal], [0, 0, l, 0, l, length, 0, length],
      axis === 'x' ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
  }
  for (const side of [-1, 1]) {
    const origin = map(0, profile[0][1], side * length / 2);
    const pos = [...origin, ...profile.flatMap(p => map(p[0], p[1], side * length / 2))];
    const normal = axis === 'x' ? [0, 0, side] : [side, 0, 0], indices = [];
    for (let i = 0; i < profile.length; i++) {
      const a = i + 1, b = (i + 1) % profile.length + 1;
      const forward = axis === 'x' ? side < 0 : side > 0;
      indices.push(...(forward ? [0, a, b] : [0, b, a]));
    }
    add(endMat, pos, Array.from({ length: profile.length + 1 }, () => normal).flat(),
      [0, 0, ...profile.flatMap(p => [p[0], p[1]])], indices);
  }
}

export default async function make(row) {
  const fast = row.short.includes('-03-'), expanded = row.short.includes('-b-');
  const kind = fast ? '03' : '02', look = LOOKS[kind + (expanded ? 'b' : 'a')];
  const M = { wall: 0, inner: 1, trim: 2, roof: 3, seam: 4, accent: 5, door: 6, glass: 7,
    floor: 8, steel: 9, dark: 10, yellow: 11, clay: 12, green: 13, brick: 14, wood: 15,
    sign: 16, label: 17, office: 18, red: 19 };
  const materials = [
    { name: 'Clear coloured workshop render', color: rgb(look.wall) },
    { name: 'Light interior plaster', color: rgb(P.ivory) },
    { name: 'Original-width ivory columns and frames', color: rgb(P.ivory) },
    { name: 'Slate painted metal roof', color: rgb(look.roof, look.roofK) },
    { name: 'Standing seams and gutter edges', color: rgb(look.roof, look.roofK * 1.22) },
    { name: 'Railway painted fittings', color: rgb(look.accent, .67) },
    { name: 'Staff door', color: rgb(look.door, .43) },
    { name: 'Original clean flat green glazing', color: [.347, .624, .558, 1] },
    { name: 'Warm concrete workshop floor', color: rgb(P.sand, .9) },
    { name: 'Matte steel', color: rgb(P.steel, .7) },
    { name: 'Original narrow dark rail steel', color: [.122, .178, .202, 1] },
    { name: 'Safety ochre', color: rgb(P.butter, .84) },
    { name: 'Terracotta pots', color: rgb(P.clay) },
    { name: 'Plant foliage', color: rgb(P.sage, .66) },
    { name: 'Warm brick plinth', texture: 2 },
    { name: 'Birch workbench and seats', texture: 3 },
    { name: 'Korean railway signboard', texture: 0 },
    { name: 'Shared workshop labels', texture: 1 },
    { name: 'Office render', color: rgb(look.office) },
    { name: 'Fire and first aid red', color: rgb(P.clay, .72) },
  ];
  const { w: W, d: D, h: H } = row;
  const cx = expanded ? -.7 : 0, cz = expanded ? -.065 : -.046;
  const bodyW = W - (expanded ? 1.7 : .3), bodyD = D - (expanded ? .43 : .482);
  const left = cx - bodyW / 2, right = cx + bodyW / 2;
  const back = cz - bodyD / 2, front = cz + bodyD / 2, top = expanded ? 3.83 : 3.33;
  const bayW = bodyW / 3, bayXs = [-1, 0, 1].map(i => cx + i * bayW);

  // The only ground slab is the original building's 18 cm floor.
  box(M.floor, cx, .09, cz, bodyW, .18, bodyD);
  const rear = box(M.wall, cx, (.18 + top) / 2, back + .06, bodyW, top - .18, .15);
  insideFace(rear, 0, 1, M.inner);
  box(M.brick, cx, .35, back - .02, bodyW - .08, .34, .04, { uv: 2 });

  function window(f, y, w, h, office = false) {
    const frame = office ? .065 : .055;
    const facing = f.nx > 0 ? '+x' : f.nx < 0 ? '-x' : f.nz < 0 ? '-z' : '+z';
    decal(M.glass, f.x - f.nx * .036, y, f.z - f.nz * .036, w - frame * 2, h - frame * 2, facing);
    windowRing(M.trim, f, y, w, h, frame);
    faceBox(M.trim, f, 0, y, .008, .035, h - frame * 2, .065);
    faceBox(M.trim, f, 0, y - h * .09, .008, w - frame * 2, .035, .065);
    faceBox(M.trim, f, 0, y - h / 2 - .025, .025, w + .12, .07, .14);
    // Real small shelves, rolled plans and curtains behind the original opaque pane.
    faceBox(M.wood, f, 0, y - h / 2 + .08, -.15, w * .75, .035, .15);
    faceBox(M.inner, f, -w * .34, y, -.09, .09, h * .8, .025);
    if (office) for (let j = 0; j < 2; j++) faceBox(j === 1 ? M.yellow : M.accent, f, -.12 + j * .11, y - h * .32, -.12, .065, .15 + j * .025, .06);
  }

  function sideWall(s) {
    const x = s < 0 ? left + .08 : right - .08;
    const wy = expanded ? 2.58 : 2.18, wh = .78, ww = 1.22;
    const centers = [cz - bodyD * .255, cz + bodyD * .19];
    const panel = (z, y, d, h) => {
      const p = box(M.wall, x, y, z, .16, h, d);
      insideFace(p, -s, 0, M.inner);
    };
    panel(cz, (.18 + wy - wh / 2) / 2, bodyD, wy - wh / 2 - .18);
    panel(cz, (wy + wh / 2 + top) / 2, bodyD, top - wy - wh / 2);
    const limits = [back, centers[0] - ww / 2, centers[0] + ww / 2, centers[1] - ww / 2, centers[1] + ww / 2, front];
    for (let i = 0; i < 6; i += 2) panel((limits[i] + limits[i + 1]) / 2, wy, limits[i + 1] - limits[i], wh);
    for (const z of centers) window({ x: s < 0 ? left : right, z, nx: s, nz: 0 }, wy, ww, wh);
    box(M.brick, x + s * .086, .35, cz, .025, .34, bodyD - .08, { uv: 2 });
  }
  sideWall(-1); sideWall(1);

  // Four original 14 cm posts and the original low header/roller rails.
  for (let i = 0; i <= 3; i++) {
    const x = left + i * bayW;
    box(M.trim, x, (.18 + top) / 2, front - .07, .14, top - .18, .14);
    box(M.accent, x, .37, front - .069, .143, .38, .143);
  }
  box(M.wall, cx, top - .105, front - .05, bodyW, .45, .15);
  for (const x of bayXs) for (let i = 0; i < 3; i++) box(M.dark, x, top - .155 - i * .12, front + .03, bayW - .25, .07, .07);
  for (let i = 0; i < 3; i++) {
    const x = bayXs[i] + bayW * .33;
    box(M.accent, x, top - .43, front + .082, .34, .2, .04);
    label(M.label, i, x, top - .43, front + .105, .30, .17);
  }

  // Original roof outlines, including the ridge cap and the B office parapet.
  if (expanded) {
    const half = (W - 1.4) / 2;
    const profile = Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI - i * Math.PI / 16;
      return [half * Math.cos(a), 3.83 + .9 * Math.sin(a)];
    });
    roofProfile(M.roof, M.trim, profile, D - .13, cx, cz, 'x');
    for (let i = 1; i < 16; i++) if (i !== 8) {
      const a = Math.PI - i * Math.PI / 16;
      box(M.seam, cx + half * Math.cos(a), 3.836 + .9 * Math.sin(a), cz, .018, .012, D - .23);
    }
    for (const x of [cx - half + .045, cx + half - .045]) box(M.seam, x, 3.83, cz, .09, .07, D - .13);
  } else {
    const half = (D - .182) / 2;
    roofProfile(M.roof, M.roof, [[-half, 3.23], [-half, 3.33], [0, 4.13], [half, 3.33], [half, 3.23]], W, cx, cz, 'z');
    for (const z of [-D / 2 + .045, D / 2 - .137]) box(M.seam, cx, 3.28, z, W, .12, .09);
    cylinder(M.seam, cx, H - .05, cz, .05, W, { axis: 'x', seg: 6, res: 20 });
    const slope = Math.atan2(.8, half) * 180 / Math.PI;
    for (let x = -W / 2 + .42; x < W / 2 - .2; x += .82) for (const s of [-1, 1]) {
      const p = box(M.seam, 0, 0, 0, .017, .012, Math.hypot(half, .8) - .035);
      transform(p, { rotX: s * slope, move: [x, 3.739, cz + s * half / 2] });
    }
  }

  // Thin rails keep their original width, height, gauge and slightly offset centres.
  for (let i = 0; i < 3; i++) {
    const x = cx + (bayXs[i] - cx) * .9;
    for (const dx of [-.22, .22]) box(M.dark, x + dx, .2175, cz, .04, .035, bodyD - .1);
    box(M.yellow, bayXs[i], .2, cz, .06, .02, bodyD - .35);
    for (let z = back + .4; z < front - .3; z += .68) box(M.steel, x, .19, z, .61, .018, .09);
  }
  if (!fast) {
    const stopX = expanded ? cx - bodyW * .34 : -2.6;
    for (const dx of [-.12, .12]) {
      box(M.floor, stopX + dx, .16, back + .12, .16, .32, .2);
      box(M.red, stopX + dx, .29, back + .11, .17, .06, .22);
    }
  }

  // Ceiling lights and full-depth utility trunking, hung from the original roof.
  for (const x of bayXs) {
    box(M.steel, x, top - .16, cz - .8, .035, .36, .035);
    box(M.accent, x, top - .37, cz - .8, 1.05, .07, .20);
    box(M.trim, x, top - .412, cz - .8, .91, .018, .15);
  }
  box(M.steel, cx, top - .12, back + .22, bodyW - .4, .055, .055);

  function plant(x, z, base = .18, flowers = false) {
    cylinder(M.clay, x, base + .14, z, .14, .28, { seg: 8, res: 2 });
    cylinder(M.clay, x, base + .275, z, .16, .055, { seg: 8, res: 2 });
    cylinder(M.dark, x, base + .301, z, .125, .012, { seg: 8, res: 2 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const p = box(M.green, 0, 0, 0, .09, .29, .065);
      transform(p, { rotZ: 22, rotY: i * 72, move: [x + Math.cos(a) * .08, base + .43 + (i % 2) * .04, z + Math.sin(a) * .08] });
      if (flowers && i % 2) box(M.yellow, x + Math.cos(a) * .11, base + .59, z + Math.sin(a) * .11, .09, .055, .08);
    }
  }

  function bench(x, z, side = false) {
    const made = allParts().length;
    for (const dx of [-.42, .42]) {
      box(M.accent, dx, .37, 0, .055, .38, .36);
      box(M.accent, dx, .68, -.17, .045, .51, .045);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .57, -.15 + i * .13, 1.08, .055, .105);
    for (const y of [.73, .88]) box(M.wood, 0, y, -.185, 1.08, .10, .045);
    for (const p of allParts().slice(made)) transform(p, { rotY: side ? 90 : 0, move: [x, 0, z] });
  }

  // Original bays remain empty enough to see the floor, tracks and rear tools.
  for (let i = 0; i < 3; i++) {
    const start = allParts().length;
    const x = bayXs[i], z = back + .51;
    for (const dx of [-.5, .5]) box(M.accent, x + dx, .56, z, .055, .76, .42);
    box(M.wood, x, .965, z, 1.25, .075, .5, { uv: 1.2 });
    box(M.accent, x + .35, .62, z, .39, .62, .39);
    for (let j = 0; j < 3; j++) box(M.steel, x + .35, .44 + j * .18, z + .203, .23, .025, .025);
    box(M.wood, x, 1.04, back + .125, 1.36, .095, .16);
    box(M.accent, x, 1.65, back + .15, 1.2, .68, .08);
    for (let j = 0; j < 4; j++) {
      box(M.steel, x - .42 + j * .22, 1.68 - (j % 2) * .07, back + .203, .035, .29, .028);
      box(M.steel, x - .42 + j * .22, 1.82 - (j % 2) * .07, back + .204, .11, .045, .03);
    }
    box(i === 1 ? M.red : M.yellow, x - .28, 1.08, z, .29, .17, .22);
    box(M.dark, x + .23, 1.2, z - .08, .38, .28, .055);
    box(M.glass, x + .23, 1.2, z - .047, .31, .21, .012);
    box(M.steel, x + .23, 1.04, z - .08, .20, .08, .15);
    if (i === 0) for (const p of allParts().slice(start)) {
      transform(p, { rotY: 90, about: [x, 0, z], move: [left + .50 - x, 0, front - 1.5 - z] });
    }
  }
  // A wheeled tool trolley and extinguisher are tucked against the side wall.
  const trolleyX = bayXs[2] - .90, trolleyZ = front - 1.25;
  box(fast ? M.accent : M.red, trolleyX, .54, trolleyZ, .52, .59, .48);
  for (let i = 0; i < 3; i++) box(M.steel, trolleyX, .38 + i * .17, trolleyZ + .249, .35, .023, .025);
  for (const x of [trolleyX - .19, trolleyX + .19]) for (const z of [trolleyZ - .16, trolleyZ + .16]) cylinder(M.dark, x, .225, z, .045, .045, { axis: 'x', seg: 6, res: 2 });
  box(M.wood, trolleyX, .86, trolleyZ, .59, .05, .53);
  if (fast) {
    box(M.steel, trolleyX, .96, trolleyZ - .07, .10, .16, .10);
    box(M.dark, trolleyX, 1.11, trolleyZ - .07, .36, .26, .07);
    box(M.glass, trolleyX, 1.11, trolleyZ - .028, .29, .19, .012);
    box(M.dark, trolleyX, .897, trolleyZ + .12, .32, .025, .10);
  } else {
    box(M.yellow, trolleyX, .99, trolleyZ, .36, .20, .28);
    box(M.accent, trolleyX, 1.095, trolleyZ, .39, .035, .30);
    box(M.dark, trolleyX, 1.14, trolleyZ, .13, .055, .045);
  }
  cylinder(M.red, left + .27, .49, front - .5, .09, .47, { seg: 8, res: 2 });
  box(M.dark, left + .27, .76, front - .5, .13, .06, .08);
  box(M.steel, left + .195, .46, front - .5, .11, .06, .16);
  bench(right - .38, front - .98, true);
  plant(right - .35, front - .28, .18, true);
  box(M.accent, right - .31, .47, front - 2.91, .36, .58, .32);
  box(M.trim, right - .31, .78, front - 2.91, .38, .06, .34);
  label(M.label, 14, right - .31, .55, front - 2.742, .25, .20);

  // Shared staff entry: its door face is exactly on row.entrance, facing +z.
  const entry = row.entrance, doorW = expanded ? .42 : .65, doorH = expanded ? 1.4 : 1.6;
  const f = { x: entry.x, z: entry.z, nx: entry.nx, nz: entry.nz };
  if (!expanded) {
    const pz = front - .04, outer = 1.06, frameW = .81;
    for (const s of [-1, 1]) box(M.wall, entry.x + s * (frameW / 2 + (outer - frameW) / 4), 1.53, pz, (outer - frameW) / 2, 2.7, .18);
    box(M.wall, entry.x, 2.39, pz, frameW, .98, .18);
  } else {
    const ox = entry.x, oz = cz, ow = 1.4, od = 2 * (entry.z - .15 - oz), ob = oz - od / 2, of = oz + od / 2;
    box(M.floor, ox, .1, oz, 1.55, .16, od + .15);
    const sideWindows = [oz - od * .27, oz + od * .27];
    for (const s of [-1, 1]) {
      const x = ox + s * .63;
      box(M.office, x, .455, oz, .14, .55, od);
      box(M.office, x, 1.97, oz, .14, .82, od);
      const cuts = [ob, sideWindows[0] - .365, sideWindows[0] + .365, sideWindows[1] - .365, sideWindows[1] + .365, of];
      for (let i = 0; i < 6; i += 2) box(M.office, x, 1.145, (cuts[i] + cuts[i + 1]) / 2, .14, .83, cuts[i + 1] - cuts[i]);
      for (const z of sideWindows) window({ x: ox + s * .7, z, nx: s, nz: 0 }, 1.145, .73, .83, true);
    }
    // Leave actual holes behind the rear panes as well as the side panes.
    box(M.office, ox, .505, ob + .07, ow, .65, .14);
    box(M.office, ox, 1.995, ob + .07, ow, .77, .14);
    box(M.office, ox, 1.22, ob + .07, .304, .78, .14);
    for (const s of [-1, 1]) box(M.office, ox + s * .624, 1.22, ob + .07, .152, .78, .14);
    for (const x of [ox - .35, ox + .35]) window({ x, z: ob, nx: 0, nz: -1 }, 1.22, .396, .78, true);
    for (const s of [-1, 1]) box(M.office, ox + s * .495, 1.28, of - .07, .41, 2.2, .14);
    box(M.office, ox, 2.04, of - .07, .58, .68, .14);
    box(M.roof, ox, 2.445, oz, 1.8, .13, od + .4);
    for (const s of [-1, 1]) box(M.office, ox + s * .9, 2.52, oz, .1, .28, od + .4);
    for (const z of [oz - (od + .4) / 2, oz + (od + .4) / 2]) box(M.office, ox, 2.52, z, 1.8, .28, .1);
    box(M.wood, ox, .82, oz + .4, .9, .065, .44);
    box(M.accent, ox, .485, oz + .4, .65, .61, .35);
    for (const [z, y, depth] of [[entry.z + .15, .04, .33], [entry.z + .045, .11, .26]]) box(M.floor, ox, y, z, .9, .08, depth);
    plant(ox + .52, entry.z + .19, 0, true);
    box(M.accent, ox - .53, .29, entry.z + .25, .30, .58, .29);
    box(M.trim, ox - .53, .6, entry.z + .25, .32, .05, .31);
  }
  faceBox(M.door, f, 0, .18 + doorH / 2, -.025, doorW, doorH, .05);
  for (const s of [-1, 1]) faceBox(M.trim, f, s * (doorW / 2 + .04), .18 + doorH / 2, -.085, .08, doorH + .12, .20);
  faceBox(M.trim, f, 0, .18 + doorH + .04, -.085, doorW + .16, .08, .20);
  for (const u of [-doorW * .30, 0, doorW * .30]) faceBox(M.yellow, f, u, .18 + doorH / 2, .008, .018, doorH - .2, .012);
  faceBox(M.steel, f, doorW * .28, .18 + doorH * .51, .023, .04, .16, .035);
  faceBox(M.floor, f, 0, .13, -.10, doorW + .30, .10, expanded ? .28 : .28);
  // Compact striped canopy fits inside the catalog envelope, with visible wall brackets.
  const canopyD = expanded ? .44 : .20, canopyFront = expanded ? entry.z + .28 : D / 2 - .006;
  const canopyZ = canopyFront - canopyD / 2, canopyY = .18 + doorH + .24;
  box(M.accent, entry.x, canopyY, canopyZ, doorW + .32, .06, canopyD);
  for (let i = 0; i < 5; i++) box(i % 2 ? M.trim : M.yellow, entry.x - (doorW + .32) / 2 + (i + .5) * (doorW + .32) / 5,
    canopyY + .034, canopyZ, (doorW + .32) / 5 - .006, .008, canopyD - .008);
  for (const s of [-1, 1]) box(M.accent, entry.x + s * (doorW / 2 + .06), canopyY - .11, canopyZ - canopyD * .24, .04, .20, canopyD * .46);
  faceBox(M.accent, f, doorW / 2 + .15, .18 + doorH * .85, -.14, .12, .26, .34);
  faceBox(M.yellow, f, doorW / 2 + .15, .18 + doorH * .85, .034, .09, .16, .025);
  const addr = 8 + (fast ? 2 : 0) + (expanded ? 1 : 0);
  const numberZ = expanded ? entry.z - .15 : front + .05;
  box(M.accent, entry.x, canopyY + .19, numberZ + .018, .32, .18, .035);
  label(M.label, addr, entry.x, canopyY + .19, numberZ + .038, .29, .15);

  // Main sign stays in the original header position; its raised train emblem
  // also preserves the original frontmost extent of the B variants.
  const sy = top + .025, signZ = D / 2 - .127;
  for (const x of [cx - .85, cx + .85]) box(M.accent, x, sy - .14, (front + .025 + signZ - .05) / 2, .08, .35, signZ - .05 - front - .025 + .012);
  roundedBox(M.accent, cx, sy, signZ, 2.52, .75, .10, .025, { seg: 1, res: 10 });
  decal(M.sign, cx, sy, signZ + .053, 2.45, .69, '+z');
  const iconX = cx - .91;
  box(M.trim, iconX, sy + .045, D / 2 - .055, .35, .39, .078);
  box(M.glass, iconX, sy + .10, D / 2 - .009, .25, .13, .012);
  box(M.yellow, iconX, sy - .065, D / 2 - .009, .18, .045, .012);
  for (const dx of [-.11, .11]) cylinder(M.dark, iconX + dx, sy - .19, D / 2 - .0175, .047, .035, { axis: 'z', seg: 8, res: 2 });

  // Slim AC units and brackets fit the original 15 cm eave margin.
  const acZ = cz + bodyD * .28, ac = { x: right, z: acZ, nx: 1, nz: 0 };
  faceBox(M.trim, ac, 0, 1.08, .055, .77, .47, .11);
  cylinder(M.dark, right + .119, 1.08, acZ, .155, .014, { axis: 'x', seg: 10, res: 2 });
  for (let i = 0; i < 4; i++) faceBox(M.steel, ac, 0, .97 + i * .073, .132, .53, .014, .014);
  for (const u of [-.26, .26]) faceBox(M.accent, ac, u, .805, .06, .04, .11, .12);
  for (const s of [-1, 1]) {
    const x = s < 0 ? left - .075 : right + .075;
    cylinder(M.seam, x, (top + .2) / 2, back + .24, .032, top - .2, { seg: 8, res: 10 });
    for (const y of [.6, 2.5]) box(M.steel, x - s * .035, y, back + .24, .14, .045, .08);
    box(M.seam, x, .23, back + .29, .064, .065, .16);
  }
  // Roof vents sit on the slope, below the retained ridge/crown height.
  for (const z of [cz - 1.10, cz + 1.05]) {
    const x = expanded ? cx - (W - 1.4) * .365 : cx - 2.2;
    const roofY = expanded ? 3.83 + .9 * Math.sqrt(1 - .73 ** 2) : 4.13 - Math.abs(z - cz) * .8 / ((D - .182) / 2);
    cylinder(M.steel, x, roofY + .08, z, .12, .18, { seg: 8, res: 2 });
    cylinder(M.seam, x, roofY + .185, z, .17, .04, { seg: 8, res: 2 });
  }
  // Rear service louvre and inspection notice are mounted clear of the render.
  const rearFace = { x: cx + bodyW * .26, z: back - .015, nx: 0, nz: -1 };
  faceBox(M.accent, rearFace, 0, 1.86, .022, 1.05, .62, .04);
  for (let i = 0; i < 5; i++) faceBox(M.steel, rearFace, 0, 1.63 + i * .115, .05, .95, .045, .035);
  const noticeX = cx - bodyW * .29, noticeZ = back - .015;
  box(M.accent, noticeX, 1.58, noticeZ - .021, .47, .36, .04);
  label(M.label, 12, noticeX, 1.58, noticeZ - .044, .43, .32, '-z');
  return { materials, textures: await textures(fast), bake: { strength: .15 } };
}
