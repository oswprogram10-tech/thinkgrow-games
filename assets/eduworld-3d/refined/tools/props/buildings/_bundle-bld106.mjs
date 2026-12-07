import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c, scale = 1) => [...c.map(v => {
  const s = v * scale / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const glazing = mix(P.teal, P.mint, .68);
const forest = P.teal.map((v, i) => v * [.87, .79, .75][i]);

// The same oak and sign/window atlas are embedded in every member of this bundle.
// Most of each window drawing is a single flat teal colour; the little objects occupy only its bottom corner.
function atlasArt() {
  const green = hex(forest), cream = hex(P.ivory), gold = hex(P.brass), glass = hex(glazing);
  const titles = ['펜션', '솔바람 펜션', '전통가옥 숙박동', '전통가옥 숙박동'];
  const subtitles = ['A동 · 편안한 쉼', 'B동 · 객실 안내', 'A동 · 온돌방', 'B동 · 마루와 뜰'];
  const signs = titles.map((title, i) => `<g transform="translate(0 ${i * 80})">
    <rect width="512" height="80" fill="${green}"/>
    <rect x="5" y="5" width="502" height="70" rx="5" fill="none" stroke="${gold}" stroke-width="3"/>
    <text x="256" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i > 1 ? 47 : i === 1 ? 54 : 60}" fill="${cream}">${title}</text>
    <text x="256" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${cream}">${subtitles[i]}</text>
  </g>`).join('');
  const plates = ['12-3', '12-5', '14-1', '14-2'].map((text, i) => `<g transform="translate(${i * 128} 320)">
    <rect width="128" height="64" fill="${green}"/><rect x="4" y="4" width="120" height="56" rx="5" fill="none" stroke="${gold}" stroke-width="2"/>
    <text x="64" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="${cream}">${text}</text></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${green}"/>${signs}${plates}
    <g transform="translate(0 384)"><rect width="128" height="128" fill="${glass}"/>
      <path d="M0 0H8L11 98H0Z" fill="${cream}"/>
      <rect x="69" y="110" width="23" height="14" rx="2" fill="${hex(P.clay)}"/>
      <path d="M80 112V87M80 103Q59 87 65 82Q82 82 80 99M80 96Q99 78 102 85Q98 100 80 104" fill="${hex(P.sage)}" stroke="${hex(P.teal)}" stroke-width="3"/>
    </g>
    <g transform="translate(128 384)"><rect width="128" height="128" fill="${glass}"/>
      <path d="M121 0H128V98H118Z" fill="${cream}"/>
      <rect x="30" y="104" width="10" height="19" fill="${hex(P.navy)}"/>
      <rect x="41" y="99" width="9" height="24" fill="${hex(P.clay)}"/>
      <rect x="51" y="106" width="12" height="17" fill="${hex(P.butter)}"/>
      <path d="M31 109H39M42 104H49M53 111H61" stroke="${cream}" stroke-width="2"/>
    </g>
    <g transform="translate(256 384)"><rect width="128" height="128" fill="${cream}"/>
      <rect x="5" y="5" width="118" height="118" rx="5" fill="none" stroke="${gold}" stroke-width="4"/>
      <text x="64" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${green}">어서 오세요</text>
      <text x="64" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${green}">객실 · 예약</text>
      <text x="64" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${green}">안내실 →</text>
    </g>
    <g transform="translate(384 384)"><rect width="128" height="128" fill="${green}"/>
      <path d="M47 39L64 28L81 39V60H47ZM50 94L64 67L78 94ZM44 98H84" fill="none" stroke="${cream}" stroke-width="5"/>
      <text x="64" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${cream}">분리수거</text>
    </g>
  </svg>`;
}

function mesh(material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  const quad = (points, normal) => {
    const base = part.positions.length / 3;
    part.positions.push(...points.flat());
    part.normals.push(...normal, ...normal, ...normal, ...normal);
    part.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    const a = points[1].map((v, i) => v - points[0][i]);
    const b = points[2].map((v, i) => v - points[0][i]);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const order = cross.reduce((s, v, i) => s + v * normal[i], 0) < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    part.indices.push(...order.map(i => base + i));
  };
  const finish = () => {
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
    allParts().push(part);
    return part;
  };
  return { part, quad, finish };
}

function roofGrid(material, xs, zs, height, underside = false) {
  const { part, finish } = mesh(material);
  for (const z of zs) for (const x of xs) {
    const x0 = Math.max(xs[0], x - .001), x1 = Math.min(xs.at(-1), x + .001);
    const z0 = Math.max(zs[0], z - .001), z1 = Math.min(zs.at(-1), z + .001);
    const dx = (height(x1, z) - height(x0, z)) / (x1 - x0 || 1);
    const dz = (height(x, z1) - height(x, z0)) / (z1 - z0 || 1);
    const normal = [-dx, 1, -dz], len = Math.hypot(...normal), sign = underside ? -1 : 1;
    part.positions.push(x, height(x, z), z);
    part.normals.push(...normal.map(v => sign * v / len));
    part.uvs.push(x, z);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const k = j * xs.length + i;
    const order = underside ? [k, k + 1, k + xs.length + 1, k, k + xs.length + 1, k + xs.length] : [k, k + xs.length + 1, k + 1, k, k + xs.length, k + xs.length + 1];
    part.indices.push(...order);
  }
  return finish();
}

export default async function makeC17(row) {
  const short = row.short || row.id;
  const isB = /-b-v1$/.test(short), traditional = /c17-11/.test(short);
  const { w, d, h } = row, floors = isB ? 3 : 2, index = (traditional ? 2 : 0) + (isB ? 1 : 0);
  const wall = traditional ? (isB ? mix(P.sage, P.butter, .16) : mix(P.sand, P.cream, .48)) : (isB ? P.peach : mix(P.cream, P.butter, .45));
  const textures = [await woodTexture('oak', { seed: 106, size: 128, marks: false }), await drawing(atlasArt(), 512, 512)];
  const materials = [
    { name: 'flat clean painted render', color: rgba(wall) },
    { name: traditional ? 'original ridged metal roof' : 'original plain gable roof', color: [.122, .178, .202, 1] },
    { name: 'shared warm oak', texture: 0 },
    { name: 'clean teal glass', color: rgba(glazing) },
    { name: 'ivory window frames', color: rgba(P.ivory) },
    { name: 'dark green double doors', color: rgba(forest) },
    { name: 'original green porch canopy', color: [.283, .366, .181, 1] },
    { name: 'warm stone foundation and steps', color: rgba(P.sand, .93) },
    { name: 'charcoal fittings', color: rgba(P.charcoal) },
    { name: 'brass handles', color: rgba(P.brass) },
    { name: 'warm porch lights', color: rgba(P.butter) },
    { name: 'garden foliage', color: rgba(P.sage, .83) },
    { name: 'terracotta pots', color: rgba(P.clay) },
    { name: 'shared Korean signs and small window contents', texture: 1 },
    { name: 'painted service equipment', color: rgba(mix(P.steel, P.sky, .25)) },
    { name: 'metal roof seam edges', color: [.108, .161, .183, 1] },
    { name: 'walnut accents', color: rgba(mix(P.clay, P.charcoal, .32)) },
    { name: 'small seasonal blossoms', color: rgba(isB ? P.butter : P.blush) },
  ];
  const M = { wall: 0, roof: 1, wood: 2, glass: 3, trim: 4, door: 5, canopy: 6, stone: 7, metal: 8, brass: 9, light: 10, leaf: 11, pot: 12, atlas: 13, ac: 14, seam: 15, walnut: 16, flower: 17 };
  const B = box;
  const C = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 20 });
  const atlas = (x, y, z, width, height, rect, face = '+z') => {
    const p = decal(M.atlas, x, y, z, width, height, face), [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 512);
  };
  const facingBox = (face, x, y, z, width, height, depth, mat, out = 0) => {
    const side = face.includes('x'), sign = face.startsWith('+') ? 1 : -1;
    return B(mat, x + (side ? sign * out : 0), y, z + (side ? 0 : sign * out), side ? depth : width, height, side ? width : depth);
  };

  // The entrance is an approach marker 20 cm outside the catalog footprint.
  // Retain the original inset door and the complete one-metre porch connecting it to that approach.
  const ex = row.entrance.x, porchFront = Math.min(row.entrance.z - .2, d / 2);
  const bodyTop = isB ? 4.43 : 3.18, bodyW = w - .4, bodyD = d - 1.245;
  const halfX = bodyW / 2, zc = -.3775, front = porchFront - 1, back = -d / 2 + .245;
  const step = (bodyTop - .18) / floors, frontXs = [-bodyW * .28, bodyW * .28];
  B(M.stone, 0, .09, zc, w - .25, .18, bodyD + .15);
  B(M.wall, 0, (.18 + bodyTop) / 2, zc, bodyW, bodyTop - .18, bodyD);

  function window(face, x, y, z, width, height, contents = -1) {
    // The glass front, frame and mullions have distinct depths, so no surfaces fight.
    facingBox(face, x, y, z, width, height, .018, M.glass, .080);
    for (const s of [-1, 1]) {
      facingBox(face, x + (face.includes('z') ? s * (width / 2 + .0325) : 0), y, z + (face.includes('x') ? s * (width / 2 + .0325) : 0), .065, height + .13, .075, M.trim, .0475);
      facingBox(face, x, y + s * (height / 2 + .0325), z, width, .065, .075, M.trim, .0475);
    }
    facingBox(face, x, y, z, .035, height, .027, M.trim, .099);
    facingBox(face, x, y - .0475, z, width, .035, .027, M.trim, .099);
    facingBox(face, x, y - height / 2 - .07, z, width + .22, .07, .19, M.trim, .09);
    if (contents >= 0) {
      const side = face.includes('x'), sign = face.startsWith('+') ? 1 : -1;
      atlas(x + (side ? sign * .092 : 0), y, z + (side ? 0 : sign * .092), width, height, [contents * 128, 384, 128, 128], face);
    }
  }
  for (let level = 0; level < floors; level++) {
    const y = .795 + level * step + step / 4;
    for (let k = 0; k < frontXs.length; k++) window('+z', frontXs[k], y, front, .64, step / 2, level === floors - 1 ? k : -1);
    for (const sign of [-1, 1]) for (const end of [-1, 1]) {
      window(sign > 0 ? '+x' : '-x', sign * halfX, 1.145 + level * step, zc + end * bodyD * .27, .60, .70, level === 0 && end === 1 ? 0 : -1);
    }
  }
  for (const sign of [-1, 1]) window('-z', sign * bodyW / 4, 1.22, back, .60, .65, sign > 0 ? 1 : -1);

  // Original roof extents: its rear gutter sets -d/2; the porch sets +d/2.
  // The traditional pair retains the subtle upsweep at the two gable ends.
  const run = (d - .845) / 2, roofBack = zc - run, roofFront = zc + run;
  const xs = Array.from({ length: 9 }, (_, i) => -w / 2 + w * i / 8);
  const zs = Array.from({ length: 9 }, (_, i) => roofBack + 2 * run * i / 8);
  const crest = x => h - .0683 - (traditional ? .18 * (1 - Math.abs(2 * x / w) ** 3) : 0);
  const profile = [0, .2564, .5393, .813, 1.07];
  const roofY = (x, z) => {
    const t = Math.max(0, Math.min(1, 1 - Math.abs(z - zc) / run));
    if (!traditional) return crest(x) - 1.25 * (1 - t);
    const f = t * 4, i = Math.min(3, Math.floor(f));
    return crest(x) - 1.07 + profile[i] + (profile[i + 1] - profile[i]) * (f - i);
  };
  for (const half of [zs.slice(0, 5), zs.slice(4)]) {
    roofGrid(M.roof, xs, half, roofY);
    roofGrid(M.roof, xs, half, (x, z) => roofY(x, z) - .10, true);
  }
  const edges = mesh(M.roof);
  for (const x of [-w / 2, w / 2]) for (let j = 0; j < zs.length - 1; j++) {
    edges.quad([[x, bodyTop - .10, zs[j]], [x, bodyTop - .10, zs[j + 1]], [x, roofY(x, zs[j + 1]), zs[j + 1]], [x, roofY(x, zs[j]), zs[j]]], [Math.sign(x), 0, 0]);
  }
  for (const z of [roofBack, roofFront]) for (let i = 0; i < xs.length - 1; i++) {
    edges.quad([[xs[i], roofY(xs[i], z) - .10, z], [xs[i + 1], roofY(xs[i + 1], z) - .10, z], [xs[i + 1], roofY(xs[i + 1], z), z], [xs[i], roofY(xs[i], z), z]], [0, 0, z < zc ? -1 : 1]);
  }
  edges.finish();
  if (traditional) {
    const ribs = Math.floor((w - .18) / .22);
    for (let i = 0; i <= ribs; i++) {
      const x = -w / 2 + .10 + (w - .20) * i / ribs;
      for (const half of [zs.slice(0, 5), zs.slice(4)]) roofGrid(M.seam, [x - .012, x, x + .012], half, (u, z) => roofY(u, z) + .009 + .015 * (1 - Math.abs(u - x) / .012));
    }
  }
  const cap = mesh(M.roof);
  for (let i = 0; i < xs.length - 1; i++) for (const sign of [-1, 1]) {
    cap.quad([[xs[i], crest(xs[i]) - .045, zc + sign * .09], [xs[i + 1], crest(xs[i + 1]) - .045, zc + sign * .09], [xs[i + 1], crest(xs[i + 1]) + .0683, zc], [xs[i], crest(xs[i]) + .0683, zc]], [0, .7, sign * .7]);
  }
  cap.finish();
  for (const end of [-1, 1]) {
    const z = end < 0 ? roofBack : roofFront, gutter = mesh(M.roof);
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1], y0 = roofY(x0, z) - .05, y1 = roofY(x1, z) - .05;
      gutter.quad([[x0, y0 - .06, z + end * .045], [x1, y1 - .06, z + end * .045], [x1, y1 + .06, z + end * .045], [x0, y0 + .06, z + end * .045]], [0, 0, end]);
      gutter.quad([[x0, y0 + .06, z - end * .045], [x1, y1 + .06, z - end * .045], [x1, y1 + .06, z + end * .045], [x0, y0 + .06, z + end * .045]], [0, 1, 0]);
    }
    gutter.finish();
  }

  // Keep the original dark green double door, with two real leaves, a central stile and paired handles.
  const doorZ = front + .05, doorW = .78;
  for (const sign of [-1, 1]) {
    B(M.trim, ex + sign * (doorW / 2 + .045), .945, front + .035, .07, 1.53, .09);
    B(M.door, ex + sign * .193, .92, doorZ, .378, 1.48, .10);
    B(M.wood, ex + sign * .25, .92, doorZ + .055, .018, 1.20, .012);
    B(M.brass, ex + sign * .063, .91, doorZ + .065, .022, .16, .035);
    for (const y of [.35, 1.39]) B(M.brass, ex + sign * .37, y, doorZ + .056, .027, .055, .014);
  }
  B(M.trim, ex, 1.70, front + .035, .94, .075, .09);
  B(M.wood, ex, .92, doorZ + .057, .025, 1.48, .014);
  B(M.stone, ex, .07, front + .27, 1.04, .14, .36);
  B(M.stone, ex, .035, front + .48, 1.22, .07, .30);

  const canopyW = bodyW * .65;
  B(M.canopy, ex, 2.065, front + .50, canopyW, .13, 1.00);
  for (const x of [ex - canopyW / 2 + .10, ex + canopyW / 2 - .10]) {
    B(M.stone, x, .035, porchFront - .10, .16, .07, .16);
    B(M.wood, x, 1.035, porchFront - .10, .10, 1.93, .10);
    B(M.wood, x, 1.93, porchFront - .22, .065, .08, .24);
  }
  for (const x of [ex - canopyW * .28, ex + canopyW * .28]) {
    B(M.metal, x, 1.9875, front + .42, .16, .025, .16);
    B(M.light, x, 1.9675, front + .42, .12, .025, .12);
  }
  B(M.door, ex, 2.29, front + .05, 1.86, .32, .10);
  atlas(ex, 2.29, front + .105, 1.80, .29, [0, index * 80, 512, 80]);

  // Attached entrance accessories remain readable under the deep porch.
  const wallFace = front + .03;
  B(M.door, ex + .69, 1.55, wallFace, .34, .20, .07);
  atlas(ex + .69, 1.55, wallFace + .039, .32, .16, [index * 128, 320, 128, 64]);
  B(M.metal, ex - .65, 1.64, wallFace, .18, .26, .075);
  B(M.light, ex - .65, 1.64, wallFace + .048, .115, .17, .025);
  B(M.metal, ex - .65, 1.79, wallFace + .025, .23, .05, .12);
  B(M.metal, ex + .56, 1.05, wallFace, .09, .14, .06);
  B(M.brass, ex + .56, 1.06, wallFace + .035, .035, .035, .018);
  B(M.wood, ex + .98, .90, front + .0325, .31, .38, .065);
  atlas(ex + .98, .90, front + .070, .27, .33, [256, 384, 128, 128]);

  // A small bench and plants stand in the existing porch setback; no surrounding base plate.
  const benchX = -bodyW * .32, benchZ = porchFront - .43;
  for (const x of [benchX - .38, benchX + .38]) {
    B(M.metal, x, .205, benchZ, .055, .41, .27);
    B(M.metal, x, .55, benchZ - .13, .045, .52, .045);
  }
  for (const dz of [-.09, 0, .09]) B(M.wood, benchX, .43, benchZ + dz, .94, .055, .075);
  for (const y of [.61, .75]) B(M.wood, benchX, y, benchZ - .13, .94, .09, .045);
  for (const x of [benchX - .43, benchX + .43]) {
    B(M.metal, x, .53, benchZ + .05, .035, .20, .035);
    B(M.wood, x, .64, benchZ, .06, .045, .30);
  }
  function plant(x, z, tall = false) {
    C(M.pot, x, .135, z, .145, .27);
    C(M.pot, x, .277, z, .16, .04);
    C(M.walnut, x, .30, z, .13, .012);
    for (const [dx, dz, dy] of [[0, 0, .12], [-.10, .025, 0], [.10, -.025, .03]]) {
      B(M.wood, x + dx / 2, tall ? .48 : .38, z + dz, .02, tall ? .36 : .16, .02);
      C(M.leaf, x + dx, .43 + dy + (tall ? .18 : 0), z + dz, .115, .20, 'y', 6);
    }
    C(M.flower, x, .66 + (tall ? .18 : 0), z, .041, .035, 'y', 6);
    C(M.flower, x - .10, .54 + (tall ? .18 : 0), z + .025, .038, .035, 'y', 6);
  }
  plant(-bodyW * .43, porchFront - .38);
  plant(bodyW * .35, porchFront - .28, isB);
  if (isB) {
    const x = frontXs[1], y = .795 + (floors - 1) * step - .16;
    B(M.wood, x, y, front + .13, .69, .14, .19);
    B(M.walnut, x, y + .075, front + .13, .60, .012, .13);
    for (const dx of [-.23, 0, .23]) B(M.leaf, x + dx, y + .15, front + .13, .16, .14, .14);
    for (const dx of [-.24, .24]) B(M.metal, x + dx, y - .08, front + .08, .035, .18, .16);
    // The larger form gets a freestanding booking notice beside its door.
    const nx = ex + .73, nz = porchFront - .34;
    for (const dx of [-.17, .17]) {
      B(M.wood, nx + dx, .31, nz, .035, .62, .05);
      B(M.wood, nx + dx, .025, nz, .07, .05, .27);
    }
    B(M.wood, nx, .40, nz, .42, .45, .055);
    B(M.wood, nx, .64, nz, .45, .035, .085);
    atlas(nx, .40, nz + .031, .37, .40, [256, 384, 128, 128]);
  } else {
    // A compact wall mailbox leaves the smaller porch clear.
    B(M.door, ex - .65, .99, front + .07, .27, .27, .14);
    B(M.metal, ex - .65, 1.14, front + .08, .30, .035, .17);
    B(M.brass, ex - .65, 1.05, front + .146, .17, .018, .014);
  }
  for (let i = 0; i < 2; i++) {
    const x = bodyW * .40 + i * .30, z = front + .24;
    roundedBox(i ? M.canopy : M.ac, x, .23, z, .25, .46, .27, .025, { seg: 1, res: 10 });
    B(M.metal, x, .475, z, .27, .035, .29);
    B(M.metal, x, .33, z + .148, .08, .025, .018);
    atlas(x, .21, z + .141, .15, .18, [384, 384, 128, 128]);
  }

  // Condenser case, fan, grille and wall brackets all fit inside the original eaves.
  const acY = .8325, acZ = zc;
  B(M.ac, halfX + .085, acY, acZ, .15, .50, .67);
  for (const z of [acZ - .24, acZ + .24]) B(M.metal, halfX + .085, .555, z, .17, .065, .055);
  C(M.metal, halfX + .167, acY, acZ - .12, .165, .014, 'x', 10);
  C(M.ac, halfX + .178, acY, acZ - .12, .115, .012, 'x', 8);
  for (let i = 0; i < 4; i++) B(M.metal, halfX + .167, acY - .13 + i * .085, acZ + .21, .012, .018, .17);
  C(M.ac, halfX + .045, .31, acZ + .30, .018, .58, 'y', 6);
  B(M.metal, halfX + .017, .31, acZ + .30, .04, .045, .07);

  // Four rain leaders meet the gutters through short horizontal necks; wall clips hold them in place.
  for (const sign of [-1, 1]) for (const end of [-1, 1]) {
    const x = sign * (halfX - .09), wallZ = end > 0 ? front : back, z = wallZ + end * .04;
    const roofZ = end > 0 ? roofFront : roofBack, y = roofY(x, roofZ) - .065;
    C(M.roof, x, (.12 + y) / 2, z, .027, y - .12);
    C(M.roof, x, y, (z + roofZ) / 2, .027, Math.abs(z - roofZ), 'z');
    for (const cy of [.40, y - .28]) B(M.metal, x, cy, wallZ + end * .025, .08, .035, .065);
  }
  // Low exhaust on the rear roof slope, with a flashing plate tilted to touch the roof.
  const vx = -.78, vz = -1.13, vy = roofY(vx, vz);
  const slope = (roofY(vx, vz + .001) - roofY(vx, vz - .001)) / .002;
  const flashing = B(M.roof, 0, 0, 0, .29, .035, .29);
  transform(flashing, { rotX: -Math.atan(slope) * 180 / Math.PI, move: [vx, vy + .02, vz] });
  C(M.metal, vx, vy + .105, vz, .07, .21);
  B(M.roof, vx, vy + .225, vz, .20, .035, .20);
  for (const x of [-bodyW * .25, bodyW * .25]) {
    B(M.trim, x, bodyTop - .39, back - .025, .40, .18, .055);
    for (let i = 0; i < 3; i++) B(M.metal, x, bodyTop - .44 + i * .05, back - .058, .32, .018, .014);
  }
  if (traditional) {
    // A compact shoe rack and a timber lintel distinguish the lodging pair without changing the massing.
    B(M.walnut, .87, .31, front + .22, .46, .40, .34);
    B(M.wood, .87, .53, front + .22, .49, .045, .36);
    for (const y of [.20, .32, .44]) B(M.wood, .87, y, front + .397, .39, .025, .016);
    for (const x of [.71, 1.03]) B(M.walnut, x, .055, front + .22, .055, .11, .26);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds the 10000-point town budget`);
  return { materials, textures, bake: { strength: .15 } };
}
