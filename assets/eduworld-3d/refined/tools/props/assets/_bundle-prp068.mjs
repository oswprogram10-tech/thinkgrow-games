// prp068: the original ivory wall and leaning ladder shelves, furnished for a school library.
// All six originals were decoded independently. Their material factors are white; the
// actual part colours are stored in COLOR_0, in linear RGB, recorded per asset below.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';

const ORIGINALS = {
  'interior-200-wall-shelf-001-v1': {
    family: 'wall', count: 2, step: .36, base: .15055, originalHeight: .56055,
    shelf: [.8388, .78354, .66539], frame: [.36131, .46208, .48515], variant: 0,
  },
  'interior-200-wall-shelf-003-v1': {
    family: 'wall', count: 4, step: .36, base: .15055, originalHeight: 1.28055,
    shelf: [.8388, .78354, .66539], frame: [.36131, .46208, .48515], variant: 2,
  },
  'interior-200-wall-shelf-002-v1': {
    family: 'wall', count: 3, step: .36, base: .15055, originalHeight: .92055,
    shelf: [.8388, .78354, .66539], frame: [.36131, .46208, .48515], variant: 1,
  },
  'interior-200-ladder-shelf-001-v1': {
    family: 'ladder', count: 3, step: .6, base: .13307, originalHeight: 1.461143,
    shelf: [.8388, .78354, .66539], frame: [.63076, .45641, .27468], variant: 0,
  },
  'interior-200-ladder-shelf-003-v1': {
    family: 'ladder', count: 5, step: .36, base: .13231, originalHeight: 1.69961,
    shelf: [.8388, .78354, .66539], frame: [.63076, .45641, .27468], variant: 2,
  },
  'interior-200-ladder-shelf-002-v1': {
    family: 'ladder', count: 4, step: .44, base: .13266, originalHeight: 1.58032,
    shelf: [.8388, .78354, .66539], frame: [.63076, .45641, .27468], variant: 1,
  },
};

const M = { ivory: 0, frame: 1, paper: 2, metal: 3, rubber: 4, print: 5,
  navy: 6, blush: 7, sage: 8, butter: 9, sky: 10, clay: 11, green: 12, joinery: 13 };
const SOFT = { seg: 1, res: 2, uv: .4 };
const linear = rgb => [...rgb.map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1];
const srgb = rgb => rgb.map(c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055));
const hex = rgb => '#' + rgb.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');

// One 512px atlas is shared by all six props: spines, shelf category cards, storage labels.
let atlasPromise;
function atlas() {
  return atlasPromise ??= (() => {
    const colors = [PALETTE.navy, PALETTE.blush, PALETTE.sage, PALETTE.butter,
      PALETTE.sky, PALETTE.clay, PALETTE.teal, PALETTE.peach];
    const names = ['우리 이야기', '그림책', '자연 관찰', '상상 여행', '하늘과 별', '작은 발견', '함께 읽기', '마음 일기'];
    let cells = '';
    for (let i = 0; i < 8; i++) {
      const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
      const ink = i === 0 ? '#f8f4e8' : '#56585c';
      cells += `<g transform="translate(${x},${y})"><rect width="128" height="128" fill="${hex(colors[i])}"/>
        <path d="M12 9H116M12 17H116M12 109H116M12 117H116" stroke="${ink}" stroke-width="2" opacity=".7"/>
        <rect x="25" y="83" width="78" height="17" rx="3" fill="#f8f4e8"/>
        <text x="64" y="45" fill="${ink}" font-size="15" text-anchor="middle">${names[i].split(' ')[0]}</text>
        <text x="64" y="66" fill="${ink}" font-size="15" text-anchor="middle">${names[i].split(' ')[1] || ''}</text>
        <text x="64" y="96" fill="#56585c" font-size="13" text-anchor="middle">${i < 2 ? '813' : '400'} · 0${i + 1}</text></g>`;
    }
    const cards = ['그림책', '자연·과학', '함께 읽어요', '이야기', '독서 기록', '모음 상자', '우리 도서관', '책을 제자리에'];
    for (let i = 0; i < 8; i++) {
      const x = i % 4 * 128, y = 256 + Math.floor(i / 4) * 128;
      cells += `<g transform="translate(${x},${y})"><rect width="128" height="128" fill="#f8f4e8"/>
        <rect x="5" y="5" width="118" height="118" rx="8" fill="none" stroke="${hex(colors[i])}" stroke-width="6"/>
        <path d="M50 26q14 -8 14 0q14 -8 14 0v15q-14 -7 -14 0q-14 -7 -14 0z" fill="none" stroke="#56585c" stroke-width="2"/>
        <text x="64" y="76" font-size="${cards[i].length > 5 ? 17 : 21}" text-anchor="middle" fill="#56585c">${cards[i]}</text>
        <text x="64" y="104" font-size="12" text-anchor="middle" fill="#78716a">LIBRARY · 0${i + 1}</text></g>`;
    }
    return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei,sans-serif">${cells}</g></svg>`, 512, 512);
  })();
}

function card(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const u = cell % 4 / 4, v = Math.floor(cell / 4) / 4;
  for (let i = 0; i < p.uvs.length; i += 2) {
    // Inset by a pixel to avoid neighbouring atlas cells bleeding into tiny signs.
    p.uvs[i] = u + 1 / 512 + p.uvs[i] * (1 / 4 - 2 / 512);
    p.uvs[i + 1] = v + 1 / 512 + p.uvs[i + 1] * (1 / 4 - 2 / 512);
  }
  return p;
}

function screw(x, y, z, facing = 'z') {
  cylinder(M.metal, x, y, z, .006, .0024, { axis: facing, seg: 8, res: 1 });
  if (facing === 'z') box(M.rubber, x, y, z + .0013, .0065, .0012, .0003);
  else box(M.rubber, x + (x < 0 ? -.0013 : .0013), y, z, .0003, .0012, .0065);
}

function beam(mat, a, b, width, depth, radius = .003) {
  const mid = a.map((x, i) => (x + b[i]) / 2), dy = b[1] - a[1], dz = b[2] - a[2];
  const p = roundedBox(mat, 0, 0, 0, width, Math.hypot(dy, dz), depth, radius, { ...SOFT, res: .45, uv: .65 });
  return transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, move: mid });
}

function standingBooks(x, shelfY, z, depth, n, variant, height = .208) {
  let left = x;
  const heights = [1, .87, 1.12, .95, .81, 1.05];
  for (let i = 0; i < n; i++) {
    const cell = (i + variant * 2) % 8, mat = [M.navy, M.blush, M.sage, M.butter, M.sky, M.clay, M.sage, M.blush][cell];
    const w = [.037, .046, .032, .041, .035, .048][i % 6], h = height * heights[i % 6];
    const zz = z - (i % 2) * .01, d = depth - (i % 3) * .008;
    roundedBox(mat, left + w / 2, shelfY + h / 2, zz, w, h, d, .003, SOFT);
    // A separate inset page block exposes the book's top and its fore-edge at the back.
    box(M.paper, left + w / 2, shelfY + h / 2, zz - .003, w - .007, h - .009, d - .009);
    card(cell, left + w / 2, shelfY + h / 2, zz + d / 2 + .0004, w - .003, h - .006);
    left += w + .007;
  }
  return left;
}

function bookend(x, y, z, depth) {
  roundedBox(M.metal, x, y + .004, z, .075, .008, depth, .003, SOFT);
  roundedBox(M.metal, x - .033, y + .066, z, .009, .128, depth * .8, .004, SOFT);
}

function flatBooks(x, y, z, variant, scale = 1) {
  for (let i = 0; i < 2; i++) {
    const w = (.19 - i * .014) * scale, d = (.145 + i * .008) * scale, h = .028 * scale;
    const yy = y + (i + .5) * h;
    roundedBox(i % 2 ? M.clay : M.sky, x + i * .009, yy, z, w, h, d, .003, SOFT);
    box(M.paper, x + i * .009, yy, z + .002, w - .009, h - .008, d - .004);
    for (const off of [-.003, .003]) box(M.ivory, x + i * .009, yy + off, z + d / 2 + .0003, w - .014, .0009, .0006);
  }
}

function storage(x, y, z, variant, scale = 1) {
  const w = .225 * scale, h = .13 * scale, d = .185 * scale;
  roundedBox(M.sage, x, y + h / 2, z, w, h, d, .008, SOFT);
  roundedBox(M.sage, x, y + h + .006, z, w + .009, .014, d + .009, .004, SOFT);
  card(12 + variant % 2, x, y + h * .45, z + d / 2 + .0005, w * .66, h * .45);
  roundedBox(M.rubber, x, y + h * .83, z + d / 2 + .0008, .044 * scale, .012 * scale, .0015, .005, SOFT);
  // Fine folded-board corner seams and a shallow shadow below the separate lid.
  for (const side of [-1, 1]) box(M.joinery, x + side * (w / 2 - .009), y + h * .47, z + d / 2 + .00035, .0012, h * .77, .0006);
  box(M.rubber, x, y + h - .001, z + d / 2 + .0004, w - .006, .0012, .0005);
}

function plant(x, y, z) {
  // A compact ceramic pot, inset soil, and six closed, softly faceted leaves.
  cylinder(M.clay, x, y + .032, z, .042, .064, { seg: 10, res: 1 });
  cylinder(M.clay, x, y + .063, z, .046, .012, { seg: 10, res: 1 });
  cylinder(M.rubber, x, y + .0692, z, .038, .001, { seg: 10, res: 1 });
  cylinder(M.green, x, y + .104, z, .003, .07, { seg: 6, res: 1 });
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI * 2 / 6, a = [Math.cos(angle), 0, Math.sin(angle)];
    const b = [-a[2], 0, a[0]], len = .044 + i % 2 * .011, yy = y + .092 + i % 3 * .012;
    const verts = [[x, yy, z], [x + a[0] * len, yy + .028, z + a[2] * len],
      [x + a[0] * len * .51 + b[0] * .014, yy + .021, z + a[2] * len * .51 + b[2] * .014],
      [x + a[0] * len * .51 - b[0] * .014, yy + .021, z + a[2] * len * .51 - b[2] * .014],
      [x + a[0] * len * .49, yy + .027, z + a[2] * len * .49],
      [x + a[0] * len * .49, yy + .014, z + a[2] * len * .49]];
    const indices = [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5];
    const positions = [], normals = [], uvs = [];
    for (let j = 0; j < indices.length; j += 3) {
      const ps = indices.slice(j, j + 3).map(k => verts[k]);
      const ab = ps[1].map((v, k) => v - ps[0][k]), ac = ps[2].map((v, k) => v - ps[0][k]);
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const length = Math.hypot(...n);
      for (const p of ps) { positions.push(...p); normals.push(...n.map(v => v / length)); uvs.push(0, 0); }
    }
    allParts().push({ material: M.green, positions, normals, uvs, indices: positions.map((_, k) => k).slice(0, positions.length / 3),
      box: { min: [0, 1, 2].map(k => Math.min(...verts.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...verts.map(p => p[k]))) } });
  }
}

function furnish(shelves, row, look) {
  const { w: W } = row, isWall = look.family === 'wall';
  for (let i = 0; i < shelves.length; i++) {
    const s = shelves[i];
    // Furniture, including its empty top tier, retains the original silhouette and height.
    box(M.joinery, (i % 2 ? .18 : -.17) * W, s.y - .021,
      s.d / 2 + .000245, .118, .035, .00049);
    card(8 + i % 4, (i % 2 ? .18 : -.17) * W, s.y - .021,
      s.d / 2 + .0005, .115, .033);
    if (i === shelves.length - 1) continue;
    const z = Math.min(.035, s.d * .09), depth = Math.min(.155, s.d * .64);
    const bookHeight = isWall ? .208 : [.255, .228, .208][look.variant];
    if (i % 3 === 0) {
      const right = standingBooks(-W * .34, s.y, z, depth, 5, look.variant + i, bookHeight);
      bookend(right + .032, s.y, z, depth * .92);
      flatBooks(W * .27, s.y, z + .015, look.variant);
      if (i === 0) plant(W * .095, s.y, -.023);
    } else if (i % 3 === 1) {
      storage(-W * .265, s.y, -.005, look.variant, isWall ? .88 : 1);
      const right = standingBooks(W * .10, s.y, z, depth, 4, look.variant + i, bookHeight * .905);
      bookend(right + .027, s.y, z, depth * .92);
    } else {
      flatBooks(-W * .265, s.y, z, look.variant, 1.12);
      storage(W * .255, s.y, -.012, look.variant, .87);
    }
  }
}

function wall(row, look) {
  const { w: W, d: D, h: H } = row, sy = H / look.originalHeight, shelves = [];
  for (let i = 0; i < look.count; i++) {
    const bottom = (look.base + i * look.step) * sy, t = .05 * sy;
    roundedBox(M.ivory, 0, bottom + t / 2, 0, W, t, D, .016, { seg: 2, res: .6, uv: .55 });
    shelves.push({ y: bottom + t, d: D });
    for (const side of [-1, 1]) {
      const x = side * W * (.36 / 1.05), zScale = D / .3;
      beam(M.frame, [x, (i * .36 + .010546) * sy, -.12 * zScale],
        [x, (i * .36 + .150546) * sy, .10 * zScale], .025 * W / 1.05, .025, .0015);
      // Small attachment shoes and a visible fixing at each original diagonal bracket.
      roundedBox(M.frame, x, bottom - .003, .075 * zScale, .047, .009, .052, .003, SOFT);
      screw(x, bottom - .018, .102 * zScale + .009);
    }
  }
  furnish(shelves, row, look);
}

function ladder(row, look) {
  const { w: W, d: D, h: H } = row, sy = H / look.originalHeight, sx = W / 1.015, sz = D / .54;
  const railWidth = .055 * sx, railDepth = .055 * sz;
  const bottom = [.0055715 * sy, .16 * sz], top = [(look.originalHeight - .0055715) * sy, -.14 * sz];
  const shelves = [];
  for (const side of [-1, 1]) {
    const x = side * (.48 * sx);
    const rail = beam(M.frame, [x, bottom[0], bottom[1]], [x, top[0], top[1]], railWidth, railDepth, .0035);
    // Grain follows the long axis of each leaning rail, including the side faces.
    for (let j = 0; j < rail.uvs.length; j += 2) [rail.uvs[j], rail.uvs[j + 1]] = [rail.uvs[j + 1], rail.uvs[j]];
  }
  for (let i = 0; i < look.count; i++) {
    const y = (look.base + i * look.step) * sy, t = .045 * sy, d = D - i * .06 * sz;
    roundedBox(M.ivory, 0, y + t / 2, 0, .95 * sx, t, d, .016, { seg: 2, res: .6, uv: .55 });
    shelves.push({ y: y + t, d });
    const z = bottom[1] + (top[1] - bottom[1]) * ((y + t / 2 - bottom[0]) / (top[0] - bottom[0]));
    for (const side of [-1, 1]) {
      const x = side * (.48 * sx);
      screw(x + side * (railWidth / 2 + .0008), y + t / 2, z, 'x');
      roundedBox(M.joinery, side * (.45 * sx), y - .007, z, .032, .014, .042, .003, SOFT);
    }
  }
  furnish(shelves, row, look);
}

function compactSolidParts(materials) {
  // A bevel's identical boundary vertices can be shared when a part is untextured.
  // Preserve hard normals and all textured UV seams; the visible shape is unchanged.
  for (const p of allParts()) {
    if (materials[p.material].texture !== undefined) continue;
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const key = [...p.positions.slice(i * 3, i * 3 + 3), ...p.normals.slice(i * 3, i * 3 + 3)].map(v => Math.round(v * 1e8)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3);
        positions.push(...p.positions.slice(i * 3, i * 3 + 3));
        normals.push(...p.normals.slice(i * 3, i * 3 + 3));
        uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
      }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = p.indices.map(i => remap[i]);
  }
}

// The originals' catalog dimensions differ slightly from their quantized GLB bounds.
// Fit to the exact catalog, including bevels, keeping the whole prop centred on x/z and at y=0.
function exactBounds({ w, d, h }) {
  const ps = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  }
  const scale = [w, h, d].map((v, k) => v / (max[k] - min[k]));
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : [w, h, d][k] / 2);
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
}

export default async function make(row) {
  const look = ORIGINALS[row.short];
  if (!look) throw new Error(`prp068 has no original reference for ${row.short}`);
  const shelf = srgb(look.shelf), frame = srgb(look.frame);
  const textures = [
    await paintTexture(shelf, { size: 128, seed: 68, chips: 1 }),
    look.family === 'ladder'
      ? await woodTexture({ base: frame, grain: WOODS.oak.grain * .55 }, { size: 256, seed: 68, marks: true })
      : await paintTexture(frame, { size: 128, seed: 69, chips: 1 }),
    await atlas(),
  ];
  const materials = [
    { name: 'Original ivory shelf lacquer', texture: 0 },
    { name: look.family === 'ladder' ? 'Original warm tan wood uprights' : 'Original blue-grey metal brackets', texture: 1 },
    { name: 'Warm book pages', color: linear(PALETTE.ivory) },
    { name: 'Satin brass fixings and bookends', color: linear(PALETTE.brass) },
    { name: 'Dark fixing slots', color: linear(PALETTE.charcoal) },
    { name: 'Shared Korean library print atlas', texture: 2 },
    ...['navy', 'blush', 'sage', 'butter', 'sky', 'clay', 'sage'].map(name => ({ name: `Accessory ${name}`, color: linear(PALETTE[name]) })),
    { name: 'Ivory small joinery and storage seams', color: [...look.shelf, 1] },
  ];
  if (look.family === 'wall') wall(row, look); else ladder(row, look);
  compactSolidParts(materials);
  exactBounds(row);
  return { materials, textures, bake: { strength: .32, far: .21 } };
}
