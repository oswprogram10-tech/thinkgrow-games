// Mexican and Middle Eastern neighbourhood restaurants. The original hipped
// roofs, terrace parapets, gabled roof rooms and solid canopies are retained.
import { allParts, box, cylinder, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, drawing, woodTexture, tileTexture } from '../../style.mjs';
import { loadSource } from './_bundle-bld219-source.mjs';

const bounds = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)))
});
function section(part, start, count) {
  const positions = part.positions.slice(start * 3, (start + count) * 3);
  return { ...part, positions, normals: part.normals.slice(start * 3, (start + count) * 3),
    uvs: part.uvs.slice(start * 2, (start + count) * 2),
    indices: part.indices.filter(i => i >= start && i < start + count).map(i => i - start), box: bounds(positions) };
}
function panel(mat, x, y, z, w, h, facing = '+z', crop) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (crop) for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = crop[0] + p.uvs[i] * crop[2];
    p.uvs[i + 1] = crop[1] + p.uvs[i + 1] * crop[3];
  }
  return p;
}
function wall(mat, axis, fixed, lo, hi, y0, y1, holes) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].filter(v => v >= y0 && v <= y1).sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    const openings = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let cursor = lo;
    for (const h of [...openings, { lo: hi, hi }]) {
      if (h.lo > cursor + 1e-5) {
        const mid = (cursor + h.lo) / 2;
        if (axis === 'z') box(mat, mid, (a + b) / 2, fixed, h.lo - cursor, b - a, .15);
        else box(mat, fixed, (a + b) / 2, mid, .15, b - a, h.lo - cursor);
      }
      cursor = Math.max(cursor, h.hi);
    }
  }
}

async function sharedTextures() {
  const names = ['멕시코요리점', '멕시코요리점', '중동요리점', '중동요리점'];
  const sub = ['타코 · 부리토', '타코 · 가족 식당', '케밥 · 후무스', '케밥 · 따뜻한 한 끼'];
  const backgrounds = ['#285e48', '#933c25', '#25656a', '#624374'];
  const signs = names.map((name, i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
    const icon = i < 2
      ? '<path d="M14 51Q39 12 64 51Z" fill="#f0c76a" stroke="#fff2cf" stroke-width="3"/><path d="M20 43L29 34L37 39L46 30L57 43" fill="none" stroke="#90b55c" stroke-width="6"/><circle cx="32" cy="42" r="3" fill="#db6e49"/><circle cx="47" cy="43" r="3" fill="#db6e49"/>'
      : '<path d="M13 44Q37 64 63 44" fill="none" stroke="#f0c76a" stroke-width="7"/><path d="M19 43Q27 20 38 22Q53 22 59 43Z" fill="#e5b56c"/><path d="M27 33L34 27M42 28L49 34" stroke="#79955e" stroke-width="5"/><path d="M26 17Q21 10 27 4M39 16Q34 10 40 4" fill="none" stroke="#fff2cf" stroke-width="2"/>';
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${backgrounds[i]}"/><rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#e9c789" stroke-width="2"/><g transform="translate(0 13)">${icon}</g><text x="158" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff4d9">${name}</text><path d="M77 78H238" stroke="#e9c789"/><text x="155" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#f3d491">${sub[i]}</text></g>`;
  }).join('');
  const labels = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f4e7ca"/><rect x="0" y="0" width="128" height="64" rx="7" fill="#285e48"/><text x="64" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#fff4d9">영업중</text><rect x="128" y="0" width="128" height="64" rx="7" fill="#31586a"/><text x="192" y="44" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="33" fill="#fff4d9">24-8</text><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff4d9"><rect x="0" y="64" width="128" height="192" fill="#285e48"/><rect x="128" y="64" width="128" height="192" fill="#624374"/><text x="64" y="97" font-size="25">오늘의 메뉴</text><text x="192" y="97" font-size="25">오늘의 메뉴</text><path d="M12 109H116M140 109H244" stroke="#e9c789" stroke-width="2"/><text x="64" y="139" font-size="24">타코</text><text x="64" y="170" font-size="22">부리토</text><text x="64" y="205" font-size="18">신선한 재료</text><text x="192" y="139" font-size="24">케밥</text><text x="192" y="170" font-size="22">후무스</text><text x="192" y="205" font-size="18">매일 정성껏</text><text x="64" y="239" font-size="18">어서오세요</text><text x="192" y="239" font-size="18">어서오세요</text></g></svg>';
  return Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    drawing(labels, 256, 256),
    woodTexture({ base: WOODS.oak.base, grain: .025 }, { size: 128, marks: false }),
    tileTexture(PALETTE.teal, { count: 4, grout: PALETTE.cream, size: 128 })
  ]);
}

export default async function make(row) {
  const short = row.short || row.id.replace('model:ew3d-', '');
  const B = short.includes('-b-'), mexican = short.includes('-08-');
  const source = loadSource(short), materials = [], textures = await sharedTextures();
  const material = (name, color, extras = {}) => { materials.push({ name, color, ...extras }); return materials.length - 1; };
  const rgba = c => [...c.map(v => v / 255), 1];
  const M = {
    wall: material('Warm clear cream plaster', mexican ? (B ? [.86, .73, .52, 1] : [.90, .80, .60, 1]) : (B ? [.84, .76, .57, 1] : [.89, .81, .64, 1])),
    trim: material('Cream limestone', [.9473, .8714, .7084, 1]),
    roof: material('Original dark slate', [.1221, .1779, .2016, 1]),
    door: material('Deep saturated painted door', mexican ? (B ? [.15, .25, .15, 1] : [.085, .24, .16, 1]) : (B ? [.20, .105, .25, 1] : [.08, .25, .26, 1])),
    canopy: material('Original solid olive or terracotta canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]),
    brass: material('Aged brass', [.6172, .402, .1651, 1]),
    wood: material('Oiled oak', [1, 1, 1, 1], { texture: 2 }),
    glass: material('Clean original green glazing', [.3467, .624, .5583, .58], { alpha: 'blend' }),
    tile: material('Teal glazed ceramic tiles', [1, 1, 1, 1], { texture: 3 }),
    sign: material('Shared Korean restaurant sign atlas', [1, 1, 1, 1], { texture: 0 }),
    labels: material('Shared menu and number atlas', [1, 1, 1, 1], { texture: 1 }),
    steel: material('Matte zinc utilities', rgba(PALETTE.warmGrey)),
    clay: material('Terracotta plant pots', rgba(PALETTE.clay)),
    leaf: material('Fresh herb leaves', [.22, .37, .10, 1]),
    soil: material('Potting soil', [.16, .10, .055, 1]),
    lamp: material('Warm lamp glass', rgba(PALETTE.butter)),
    food: material('Golden tortillas and flatbread', rgba(PALETTE.butter)),
    red: material('Peppers and tomatoes', [.66, .15, .075, 1]),
    interior: material('Warm display recess', [.37, .29, .18, 1])
  };
  const body = section(source.parts[0], 36, 36).box;
  const g = { B, mexican, W: row.w, D: row.d, H: row.h, left: body.min[0], right: body.max[0], back: body.min[2], front: body.max[2], top: body.max[1], M };
  g.cx = (g.left + g.right) / 2; g.cz = (g.back + g.front) / 2;
  const entrance = row.entrance;
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('Unexpected catalog entrance orientation');
  const originalDoor = section(source.parts[1], 0, 36).box;
  const doorMove = entrance.z - originalDoor.max[2];
  const originalMaterials = new Map();
  function sourceMaterial(color) {
    const key = color.map(v => v.toFixed(4)).join(',');
    if (originalMaterials.has(key)) return originalMaterials.get(key);
    let mat;
    if (Math.abs(color[0] - .8632) < .003) mat = M.wall;
    else if (Math.abs(color[0] - .9473) < .003) mat = M.trim;
    else if (Math.abs(color[0] - .1384) < .003) mat = M.door;
    else if (Math.abs(color[0] - .2831) < .003 || Math.abs(color[0] - .4851) < .003) mat = M.canopy;
    else if (Math.abs(color[0] - .6172) < .003) mat = M.wood;
    else mat = material('Preserved original surface', color);
    originalMaterials.set(key, mat); return mat;
  }
  // Retain all roof faces, eave rims, parapets, rooftop rooms, side/back frames,
  // canopy posts and the original little outdoor table. Only wall openings,
  // the relocated entry frame and the obsolete cup emblem are rebuilt.
  for (let mi = 0; mi < 2; mi++) {
    const p = source.parts[mi], channels = p.sourceColors.length / (p.positions.length / 3);
    let start = 0;
    while (start < p.positions.length / 3) {
      const skipped = mi === 0 && ((start >= 36 && start < 108) || (B ? start >= 252 && start < 324 : start >= 108 && start < 180));
      const boundary = mi === 0 ? [36, 72, 108, 180, 252, 324] : [240];
      const color = p.sourceColors.slice(start * channels, start * channels + 4);
      let end = start + 1;
      while (end < p.positions.length / 3 && !boundary.includes(end) && color.every((v, k) => Math.abs(v - p.sourceColors[end * channels + k]) < 1e-5)) end++;
      if (!skipped) {
        const s = section(p, start, end - start); s.material = sourceMaterial(color);
        if (mi === 1 && start < 240) transform(s, { move: [entrance.x - (originalDoor.min[0] + originalDoor.max[0]) / 2, 0, doorMove] });
        allParts().push(s);
      }
      start = end;
    }
  }
  const panes = [];
  for (let start = 0; start < source.parts[2].positions.length / 3; start += start === 72 ? 114 : 36) {
    if (start === 72) continue;
    const b = section(source.parts[2], start, 36).box;
    const side = b.max[0] - b.min[0] < .1;
    panes.push({ side, c: side ? (b.min[2] + b.max[2]) / 2 : (b.min[0] + b.max[0]) / 2,
      fixed: side ? b.max[0] : b.max[2], w: side ? b.max[2] - b.min[2] : b.max[0] - b.min[0],
      y: (b.min[1] + b.max[1]) / 2, h: b.max[1] - b.min[1] });
  }
  const hole = p => ({ lo: p.c - p.w / 2, hi: p.c + p.w / 2, y0: p.y - p.h / 2, y1: p.y + p.h / 2 });
  const backDoor = section(source.parts[1], B ? 456 : 474, 36).box;
  const backX = (backDoor.min[0] + backDoor.max[0]) / 2;
  wall(M.wall, 'z', g.front - .075, g.left, g.right, .18, g.top, [...panes.filter(p => !p.side).map(hole), { lo: entrance.x - .36, hi: entrance.x + .36, y0: .18, y1: 1.7 }]);
  wall(M.wall, 'z', g.back + .075, g.left, g.right, .18, g.top, [{ lo: backX - .325, hi: backX + .325, y0: .18, y1: 1.63 }]);
  wall(M.wall, 'x', g.right - .075, g.back, g.front, .18, g.top, panes.filter(p => p.side).map(hole));
  wall(M.wall, 'x', g.left + .075, g.back, g.front, .18, g.top, []);
  box(M.trim, g.cx, .205, g.cz, g.right - g.left - .3, .05, g.front - g.back - .3);
  box(M.trim, g.cx, g.top - .055, g.cz, g.right - g.left - .3, .11, g.front - g.back - .3);

  // Window alcoves keep the old 65 mm frames and 35 mm glazing bars. Furnished
  // recesses are behind one clean pane, with no coincident glass/frame faces.
  panes.forEach((p, index) => {
    const b = (mat, u, y, v, w, h, d) => p.side
      ? box(mat, p.fixed + v, y, p.c - u, d, h, w)
      : box(mat, p.c + u, y, p.fixed + v, w, h, d);
    b(M.interior, 0, p.y, -.36, p.w, p.h, .025);
    b(M.trim, 0, p.y - p.h / 2 + .025, -.17, p.w, .05, .38);
    for (const s of [-1, 1]) b(M.trim, s * (p.w / 2 - .018), p.y, -.17, .035, p.h, .38);
    if (p.y > 3) {
      b(M.brass, 0, p.y + p.h / 2 - .04, -.075, p.w - .06, .025, .03);
      for (const s of [-1, 1]) b(B && !mexican ? M.clay : M.canopy, s * p.w * .38, p.y, -.08, p.w * .2, p.h - .08, .025);
      b(M.wood, 0, p.y - p.h / 2 + .08, -.12, p.w - .12, .045, .26);
      b(M.lamp, 0, p.y + .08, -.22, .16, .08, .12);
    } else {
      b(M.wood, 0, p.y - .32, -.12, p.w - .08, .055, .3);
      const count = p.side ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * p.w * .27;
        b(M.trim, u, p.y - .265, -.10, p.w * .2, .035, .21);
        b(M.food, u, p.y - .20, -.1, .15, mexican ? .10 : .065, .13);
        b(i % 2 ? M.red : M.leaf, u, p.y - .13, -.095, .12, .035, .08);
      }
      b(M.wood, 0, p.y + .18, -.18, p.w - .12, .035, .23);
      for (let i = 0; i < (p.side ? 2 : 4); i++) b(i % 2 ? M.clay : M.door, (i - (p.side ? .5 : 1.5)) * p.w * .19, p.y + .28, -.18, .08, .16, .08);
    }
    if (p.side) panel(M.glass, p.fixed, p.y, p.c, p.w, p.h, '+x');
    else panel(M.glass, p.c, p.y, p.fixed, p.w, p.h);
  });

  // The leaf's front face is exactly the catalog entrance, under the original
  // full-depth canopy. Short returns connect it to the original facade.
  for (const s of [-1, 1]) {
    box(M.trim, entrance.x + s * .405, .94, entrance.z - .045, .09, 1.52, .13);
    box(M.wall, entrance.x + s * .405, .94, (entrance.z + g.front) / 2 - .035, .09, 1.52, entrance.z - g.front + .07);
  }
  box(M.trim, entrance.x, 1.665, entrance.z - .045, .9, .07, .13);
  box(M.trim, entrance.x, 1.665, (entrance.z + g.front) / 2 - .035, .9, .07, entrance.z - g.front + .07);
  box(M.steel, entrance.x, .035, entrance.z + .035, .94, .07, .27);
  box(M.trim, entrance.x, .105, entrance.z - .045, .83, .07, .20);
  panel(M.labels, entrance.x, 1.30, entrance.z + .006, .28, .14, '+z', [0, 0, .5, .25]);
  box(M.roof, entrance.x + .57, 1.59, g.front + .08, .20, .23, .16);
  box(M.lamp, entrance.x + .57, 1.59, g.front + .169, .13, .15, .025);
  panel(M.labels, entrance.x - .61, 1.47, g.front + .009, .29, .145, '+z', [.5, 0, .5, .25]);
  const sign = section(source.parts[1], B ? 276 : 402, 36).box;
  panel(M.sign, (sign.min[0] + sign.max[0]) / 2, (sign.min[1] + sign.max[1]) / 2, sign.max[2] + .007, 1.59, .69, '+z', [B ? .5 : 0, mexican ? 0 : .5, .5, .5]);
  // Thin decorative tile skirting, never a paved base around the shop.
  for (const p of panes.filter(p => !p.side && p.y < 2)) {
    box(M.tile, p.c, .34, g.front + .009, p.w + .12, .25, .018, { uv: .48 });
  }
  const canopy = section(source.parts[1], B ? 312 : 438, 36).box;
  const canopyFront = canopy.max[2];
  for (const s of [-1, 1]) box(M.brass, g.cx + s * .52, (canopy.max[1] + sign.min[1]) / 2,
    (sign.min[2] + sign.max[2]) / 2, .035, sign.min[1] - canopy.max[1] + .04, .035);
  box(M.canopy, g.cx, canopy.min[1] - .035, canopyFront - .022, canopy.max[0] - canopy.min[0], .07, .032);
  for (let i = 0; i < 14; i += 2) panel(M.trim, canopy.min[0] + (i + .5) * (canopy.max[0] - canopy.min[0]) / 14,
    canopy.min[1] - .035, canopyFront - .003, (canopy.max[0] - canopy.min[0]) / 14, .065);
  if (mexican) {
    const y = canopy.min[1] - .075, z = canopyFront - .014, span = (g.right - g.left) * .8;
    box(M.brass, g.cx, y, z - .006, span, .014, .014);
    for (let i = 0; i < 11; i++) {
      const x = g.cx + (i / 10 - .5) * (span - .15), w = .16, h = .135;
      const positions = [x - w / 2, y, z, x, y - h, z, x + w / 2, y, z];
      allParts().push({ material: [M.red, M.food, M.leaf][i % 3], positions,
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, .5, 1, 1, 0],
        indices: [0, 1, 2], box: bounds(positions) });
    }
  } else {
    for (const offset of [-.32, 0, .32]) {
      const x = g.cx + offset * (g.right - g.left), z = canopyFront - .11;
      const top = canopy.min[1] - .07;
      box(M.brass, x, canopy.min[1] - .035, z, .02, .07, .02);
      box(M.lamp, x, top - .075, z, .09, .15, .09);
      for (const yy of [top, top - .15]) box(M.brass, x, yy, z, .13, .025, .13);
      for (const s of [-1, 1]) box(M.brass, x + s * .05, top - .075, z + .05, .014, .15, .014);
    }
  }

  function plant(x, z, cactus = false, size = 1) {
    cylinder(M.clay, x, .11 * size, z, .12 * size, .22 * size, { seg: 8, res: 10 });
    cylinder(M.brass, x, .21 * size, z, .125 * size, .035 * size, { seg: 8, res: 10, caps: false });
    panel(M.soil, x, .224 * size, z, .15 * size, .15 * size, 'up');
    if (cactus) {
      cylinder(M.leaf, x, .42 * size, z, .052 * size, .4 * size, { seg: 6, res: 10 });
      box(M.leaf, x + .07 * size, .39 * size, z, .15 * size, .055 * size, .055 * size);
      cylinder(M.leaf, x + .12 * size, .46 * size, z, .033 * size, .18 * size, { seg: 6, res: 10 });
      box(M.red, x, .63 * size, z, .07 * size, .055 * size, .065 * size);
    } else {
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2, xx = x + Math.cos(a) * .055 * size, zz = z + Math.sin(a) * .055 * size;
        const leaf = box(M.leaf, xx, (.31 + (i % 2) * .07) * size, zz, .15 * size, .09 * size, .045 * size);
        transform(leaf, { rotY: i * 90, rotZ: i % 2 ? 25 : -25, about: [xx, .34 * size, zz] });
      }
      box(M.leaf, x, .32 * size, z, .025 * size, .23 * size, .025 * size);
    }
  }
  const benchX = g.right - .54, benchZ = g.front + .36;
  for (const s of [-1, 1]) {
    box(M.roof, benchX + s * .30, .16, benchZ, .055, .32, .27);
    box(M.roof, benchX + s * .30, .40, benchZ - .1, .035, .30, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, .34, benchZ - .09 + i * .09, .82, .045, .07);
  for (const y of [.45, .54]) box(M.wood, benchX, y, benchZ - .1, .82, .06, .04);
  plant(g.right - .13, g.front + (B ? .94 : .68), mexican, 1.04);
  plant(entrance.x + .73, g.front + .30, false, .85);
  // The original little pavement table stays in place and gains a meal.
  const table = section(source.parts[1], B ? 948 : 714, 144).box;
  const tx = (table.min[0] + table.max[0]) / 2, tz = (table.min[2] + table.max[2]) / 2;
  cylinder(M.trim, tx, .713, tz, .20, .026, { seg: 10, res: 10 });
  if (mexican) {
    for (let i = -1; i <= 1; i++) {
      box(M.food, tx + i * .10, .772, tz, .068, .09, .19);
      box(i ? M.leaf : M.red, tx + i * .10, .821, tz, .052, .022, .15);
    }
  } else {
    cylinder(M.clay, tx - .03, .755, tz, .12, .055, { seg: 10, res: 10 });
    cylinder(M.food, tx - .03, .787, tz, .105, .014, { seg: 10, res: 10 });
    box(M.leaf, tx - .03, .801, tz, .065, .018, .045);
    box(M.food, tx + .13, .751, tz + .05, .09, .045, .13);
  }
  if (B) {
    for (const p of panes.filter(p => !p.side && p.y > 3 && Math.abs(p.c - g.cx) > .5)) {
      const y = p.y - p.h / 2 - .14, z = p.fixed + .07, w = p.w * .64;
      box(M.clay, p.c, y, z, w, .16, .20);
      box(M.soil, p.c, y + .083, z, w - .04, .012, .15);
      for (let i = -1; i <= 1; i++) {
        box(M.leaf, p.c + i * w * .27, y + .16, z, .12, .15, .11);
        box(mexican ? M.red : M.lamp, p.c + i * w * .27, y + .25, z, .07, .055, .065);
      }
    }
  }
  // Menu board placed beside the original outdoor table, clear of the door.
  const menuX = g.left + .40, menuZ = g.front + .48;
  for (const s of [-1, 1]) {
    const leg = box(M.wood, menuX + s * .205, .34, menuZ, .045, .68, .055);
    transform(leg, { rotX: s * 10, about: [menuX, .64, menuZ] });
  }
  box(M.wood, menuX, .46, menuZ + .055, .48, .57, .055);
  panel(M.labels, menuX, .46, menuZ + .087, .40, .49, '+z', [mexican ? 0 : .5, .25, .5, .75]);
  // Wall-mounted condenser, downpipes, recycling and a back-door lamp.
  const acX = g.left - .10, acZ = g.cz + .25;
  for (const s of [-1, 1]) box(M.steel, g.left - .055, 1.15, acZ + s * .18, .14, .05, .05);
  roundedBox(M.trim, acX, 1.37, acZ, .19, .40, .56, .023, { seg: 1, res: 2 });
  cylinder(M.steel, acX - .105, 1.37, acZ + .06, .135, .018, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.roof, acX - .12, 1.37 + i * .045, acZ + .06, .012, .014, .21);
  for (const x of [g.left + .12, g.right - .12]) {
    cylinder(M.roof, x, (g.top + .18) / 2, g.back - .065, .03, g.top - .18, { seg: 8, res: 10 });
    for (const y of [.40, 1.48, g.top - .18]) box(M.brass, x, y, g.back - .025, .07, .035, .11);
  }
  for (let i = 0; i < 2; i++) {
    const x = g.right - .35 - .27 * i, z = g.back - .09;
    box(i ? M.canopy : M.door, x, .18, z, .21, .36, .18);
    box(M.roof, x, .365, z, .23, .035, .20);
    panel(M.trim, x, .24, z - .096, .08, .055, '-z');
  }
  box(M.roof, backX + .49, 1.57, g.back - .075, .15, .18, .15);
  box(M.lamp, backX + .49, 1.57, g.back - .159, .10, .11, .02);
  if (B) {
    const roofBody = section(source.parts[0], 1116, 36).box;
    const rx = (roofBody.min[0] + roofBody.max[0]) / 2;
    box(M.door, rx + .24, 4.61, roofBody.max[2] + .016, .47, .54, .032);
    for (const s of [-1, 1]) box(M.trim, rx + .24 + s * .265, 4.61, roofBody.max[2] + .02, .06, .62, .05);
    box(M.brass, rx + .39, 4.60, roofBody.max[2] + .044, .03, .05, .03);
    const x = g.right - .65, z = g.back + .75, y = 4.26;
    for (const s of [-1, 1]) box(M.steel, x + s * .14, y + .05, z, .055, .10, .28);
    cylinder(M.steel, x, y + .34, z, .24, .48, { seg: 10, res: 10 });
    cylinder(M.roof, x, y + .60, z, .255, .04, { seg: 10, res: 10 });
    for (const yy of [y + .15, y + .52]) cylinder(M.brass, x, yy, z, .246, .025, { seg: 10, res: 10, caps: false });
    box(M.steel, g.cx + .20, y + .10, g.cz + .40, .57, .20, .42);
    for (let i = 0; i < 4; i++) box(M.roof, g.cx - .01 + i * .14, y + .207, g.cz + .40, .06, .014, .33);
  }
  return { materials, textures, bake: { strength: .15 } };
}
