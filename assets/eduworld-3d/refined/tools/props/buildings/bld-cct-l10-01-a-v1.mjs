// 도예공방 · A: retain the one-storey, shallow gable, left door and kiln chimney.
// Everything, including the little porch and service equipment, stays under the original eaves.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = c => [...c.map(v => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, roof: 1, wood: 2, glass: 3, atlas: 4, display: 5, cream: 6,
  teal: 7, clay: 8, dark: 9, metal: 10, sage: 11, mint: 12, butter: 13, soil: 14, navy: 15 };
const soft = { seg: 1, res: 10 };

function crop(mat, x, y, z, w, h, face, u0, v0, u1, v1) {
  const p = decal(mat, x, y, z, w, h, face);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u0 + p.uvs[i] * (u1 - u0);
    p.uvs[i + 1] = v0 + p.uvs[i + 1] * (v1 - v0);
  }
  return p;
}

// Low-poly turned clay: an open lip and a recessed dark mouth, rather than stacked cylinders.
function pot(mat, x, y, z, r = .13, h = .3, kind = 'vase') {
  const profile = kind === 'bowl'
    ? [[.42, 0], [.54, .12], [.83, .5], [1, .9], [1, 1], [.82, 1], [.73, .76], [.25, .42]]
    : [[.58, 0], [.73, .08], [1, .38], [.92, .65], [.5, .82], [.47, .94], [.57, 1], [.37, 1], [.34, .82]];
  const positions = [], normals = [], uvs = [], indices = [], seg = 8;
  for (let j = 0; j < profile.length; j++) {
    const [rr, yy] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = (next[0] - prev[0]) * r, dy = (next[1] - prev[1]) * h, len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      positions.push(x + ca * rr * r, y + yy * h, z + sa * rr * r);
      normals.push(ca * dy / len, -dr / len, sa * dy / len); uvs.push(i / seg, yy);
      if (j < profile.length - 1 && i < seg) {
        const a0 = j * (seg + 1) + i, a1 = a0 + seg + 1;
        indices.push(a0, a1, a0 + 1, a0 + 1, a1, a1 + 1);
      }
    }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - r, y, z - r], max: [x + r, y + h, z + r] } });
  cylinder(M.soil, x, y + h * (kind === 'bowl' ? .43 : .82), z,
    r * (kind === 'bowl' ? .27 : .34), .008, { seg: 8, res: 10 });
}

function leaf(mat, x, y, z, scale, turn, tilt) {
  // A folded diamond silhouette catches light at street distance without dense spheres.
  const vertices = [[0, 0, 0], [-.086, .23, 0], [0, .46, .04], [.086, .23, 0], [0, .23, .035], [0, .23, -.018]];
  const faces = [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0], [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const vs = face.map(i => vertices[i].map(v => v * scale));
    const a = vs[1].map((v, i) => v - vs[0][i]), b = vs[2].map((v, i) => v - vs[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n);
    for (const v of vs) { indices.push(positions.length / 3); positions.push(x + v[0], y + v[1], z + v[2]); normals.push(...n.map(c => c / len)); uvs.push(0, 0); }
  }
  const p = { material: mat, positions, normals, uvs, indices };
  allParts().push(p);
  transform(p, { rotZ: tilt, about: [x, y, z] });
  transform(p, { rotY: turn, about: [x, y, z] });
}

function plant(x, z, scale = 1) {
  const y = .17, h = .36 * scale;
  pot(M.clay, x, y, z, .19 * scale, h, 'bowl');
  cylinder(M.soil, x, y + h * .92, z, .15 * scale, .02, { seg: 8, res: 10 });
  for (let i = 0; i < 7; i++) {
    leaf(i % 2 ? M.sage : M.teal, x, y + h * .90, z, scale, i * 137.5, 24 + i % 3 * 12);
  }
}

function framedWindow(x, y, z, w, h, face = '+z') {
  const lateral = face === '+x' || face === '-x', sign = face[0] === '-' ? -1 : 1;
  const plane = (mat, cx, cy, cz, ww, hh) => decal(mat, cx, cy, cz, ww, hh, face);
  plane(M.dark, x, y, z, w + .12, h + .12);
  plane(M.glass, x + (lateral ? sign * .008 : 0), y, z + (lateral ? 0 : sign * .008), w, h);
  const beam = (a, b, ww, hh, dd = .09) => {
    if (lateral) box(M.cream, x + sign * .025, y + b, z - a, dd, hh, ww);
    else box(M.cream, x + a, y + b, z + sign * .025, ww, hh, dd);
  };
  for (const a of [-w / 2, 0, w / 2]) beam(a, 0, .06, h + .11);
  for (const b of [-h / 2, h / 2]) beam(0, b, w + .14, .075);
  if (lateral) box(M.clay, x + sign * .065, y - h / 2 - .065, z, .19, .09, w + .24);
  else box(M.clay, x, y - h / 2 - .065, z + sign * .065, w + .24, .09, .19);
}

function artwork(glazing) {
  const vessel = (x, y, s, color, bowl = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${bowl ? 'M-24-20 Q-21 4 0 6 Q21 4 24-20Z' : 'M-8-40 L8-40 L8-28 C26-15 24 5 13 9 L-13 9 C-24 5-26-15-8-28Z'}" fill="${color}"/><ellipse cy="${bowl ? -20 : -40}" rx="${bowl ? 24 : 9}" ry="3.8" fill="${C.cream}"/><ellipse cy="${bowl ? -20 : -40}" rx="${bowl ? 19 : 6}" ry="2" fill="${C.charcoal}"/><path d="M-12-12 Q-4-7 9-12" fill="none" stroke="${C.ivory}" stroke-width="2" opacity=".65"/></g>`;
  let pots = '';
  for (const [i, x] of [31, 79, 132, 180, 227].entries()) {
    pots += vessel(x, 115, .7 + i % 2 * .18, [C.clay, C.teal, C.cream, C.sage, C.peach][i], i % 3 === 1);
    pots += vessel(x, 201, .67 + i % 3 * .13, [C.butter, C.cream, C.clay, C.teal, C.ivory][i], i % 2 === 0);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256"><rect width="256" height="256" fill="${C.navy}"/><rect x="5" y="5" width="246" height="246" fill="${C.warmGrey}"/><path d="M5 5H251V63H5Z" fill="${C.sky}" opacity=".68"/><path d="M5 14H251M5 26H251" stroke="${C.ivory}" opacity=".27"/><rect x="9" y="62" width="238" height="180" fill="${C.charcoal}"/><rect x="15" y="67" width="226" height="171" fill="${C.navy}"/>${pots}<path d="M10 126H246M10 213H246" stroke="${hex(WOODS.oak.base)}" stroke-width="9"/><path d="M15 66V241M241 66V241" stroke="${hex(WOODS.walnut.base)}" stroke-width="5"/><image xlink:href="data:${glazing.mime};base64,${glazing.data.toString('base64')}" width="256" height="256" opacity=".17"/><path d="M20 3L69 3L18 254H5Z M126 3H142L87 254H71Z" fill="${C.white}" opacity=".12"/><path d="M5 7Q18 19 19 65V240H5Z M251 7Q237 19 237 65V240H251Z" fill="${C.cream}" opacity=".55"/></svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const ex = row.entrance.x, ez = row.entrance.z;
  // Foundation and original cream rectangular mass.
  box(M.cream, 0, .08, 0, 7.50, .16, 5.56);
  box(M.clay, 0, .265, -.11, 7.4, .21, 5.04);
  box(M.wall, 0, 1.825, -.11, 7.32, 3.01, 4.94, { uv: 2.2, res: .85 });
  for (const x of [-3.61, 3.61]) box(M.cream, x, 1.82, 2.39, .14, 3.02, .15);

  // Shallow slate roof and capped kiln flue preserve the original silhouette.
  // The kit pads zero-thickness gable bounds by 1 mm at either end.
  prism(M.roof, M.wall, 0, 3.32, 0, W - .002, D - .028, .82, { ridge: 'x', slab: .1, uv: 2.2, res: 1.1 });
  roundedBox(M.navy, 0, 4.16, 0, W, .095, .16, .025, soft);
  for (const z of [-2.77, 2.77]) {
    box(M.navy, 0, 3.29, z, 7.58, .11, .112);
    box(M.cream, 0, 3.205, z, 7.50, .05, .10);
  }
  box(M.clay, -1.8, 4.30, -.46, .29, .90, .31);
  box(M.cream, -1.8, 4.714, -.46, .37, .055, .39);
  box(M.dark, -1.8, 4.755, -.46, .24, .06, .25);
  roundedBox(M.cream, -1.8, H - .035, -.46, .42, .07, .43, .015, soft);

  // Far-left door, located at the catalog entrance rather than the centre of the shop.
  box(M.wall, ex, 1.48, 2.52, 1.12, 2.60, .37);
  box(M.dark, ex, 1.31, ez - .055, .98, 2.22, .035);
  roundedBox(M.teal, ex, 1.31, ez - .04, .89, 2.16, .065, .025, soft);
  decal(M.glass, ex, 1.54, ez - .004, .66, 1.32, '+z');
  for (const x of [ex - .48, ex + .48]) box(M.cream, x, 1.33, ez - .035, .075, 2.27, .09);
  box(M.cream, ex, 2.43, ez - .035, 1.04, .075, .09);
  box(M.wood, ex, .47, ez - .002, .73, .35, .045, { uv: .75 });
  box(M.metal, ex + .25, 1.17, ez + .012, .036, .34, .028);
  box(M.metal, ex, 1.05, ez + .013, .57, .032, .028);
  box(M.cream, ex, .115, 2.60, 1.21, .23, .452);
  box(M.clay, ex, .239, 2.665, 1.07, .018, .25);
  crop(M.atlas, ex, 1.87, ez + .002, .49, .21, '+z', 0, .5, .375, .72);
  box(M.dark, -2.55, 2.32, 2.48, .14, .23, .17);
  roundedBox(M.butter, -2.55, 2.32, 2.575, .10, .16, .055, .015, soft);
  box(M.navy, ex, 2.73, 2.74, .60, .21, .055);
  crop(M.atlas, ex, 2.73, 2.772, .55, .17, '+z', .375, .5, .75, .72);

  // Two broad glazed display bays and an oak sill, framed in muted teal.
  for (const [x, w] of [[-1.08, 2.52], [1.83, 2.66]]) {
    box(M.dark, x, 1.73, 2.382, w + .09, 1.95, .035);
    decal(M.display, x, 1.73, 2.407, w, 1.83, '+z');
    for (const xx of [x - w / 2, x, x + w / 2]) box(M.teal, xx, 1.73, 2.45, .065, 1.97, .09);
    for (const y of [.78, 2.68]) box(M.teal, x, y, 2.45, w + .13, .075, .11);
    box(M.cream, x, 2.31, 2.46, w, .045, .075);
    roundedBox(M.wood, x, .71, 2.50, w + .22, .105, .30, .02, { ...soft, uv: 1.1 });
  }
  box(M.cream, .355, 1.75, 2.41, .16, 2.08, .18);

  // Short striped canvas hood, following the old dark shopfront band.
  box(M.navy, .46, 2.99, 2.39, 5.91, .14, .16);
  for (let i = 0; i < 15; i++) {
    const x = -2.495 + (i + .5) * .394;
    const stripe = box(i % 2 ? M.cream : M.sage, x, 2.84, 2.56, .394, .045, .51);
    transform(stripe, { rotX: 12, about: [x, 2.84, 2.56] });
    box(i % 2 ? M.cream : M.sage, x, 2.73, 2.795, .394, .15, .045);
  }
  // Prominent original-position sign with a hand-thrown bowl symbol and Korean name.
  for (const x of [-1.2, 1.2]) box(M.wood, x, 3.45, 2.64, .075, .75, .20);
  roundedBox(M.teal, .08, 3.60, 2.76, 3.64, .64, .12, .055, soft);
  crop(M.atlas, .08, 3.60, 2.824, 3.48, .53, '+z', 0, 0, 1, .5);

  // Real ceramic objects on the outside sill complement the opaque illustrated interior shelves.
  for (const [x, r, h, mat, kind] of [
    [-2.00, .12, .24, M.clay, 'vase'], [-1.60, .15, .17, M.mint, 'bowl'], [-.82, .105, .31, M.cream, 'vase'],
    [.83, .15, .29, M.clay, 'vase'], [1.31, .115, .22, M.teal, 'vase'], [1.83, .17, .17, M.butter, 'bowl'], [2.47, .13, .32, M.cream, 'vase']
  ]) pot(mat, x, .765, 2.49, r, h, kind);

  // Low craft display bench: grounded legs, boards, bowls and a clay crate.
  for (const z of [2.29, 2.51]) box(M.wood, 1.67, .49, z, 1.76, .085, .18, { uv: .8 });
  for (const x of [.94, 2.4]) for (const z of [2.28, 2.56]) box(M.navy, x, .305, z, .065, .37, .065);
  pot(M.teal, 1.17, .534, 2.43, .17, .17, 'bowl');
  pot(M.clay, 2.09, .534, 2.43, .14, .24, 'vase');
  box(M.wood, 1.65, .27, 2.45, .49, .24, .29);
  for (const y of [.22, .31]) box(M.dark, 1.65, y, 2.603, .39, .02, .008);
  plant(3.24, 2.46, .9);
  plant(-2.54, 2.53, .65);

  // A small freestanding class board, with visible splayed supports.
  for (const dx of [-.23, .23]) for (const s of [-1, 1]) {
    const p = box(M.wood, -.10 + dx, .48, 2.45 + s * .105, .045, .67, .045);
    transform(p, { rotX: s * -10, about: [-.10 + dx, .80, 2.45] });
  }
  box(M.wood, -.10, .57, 2.59, .56, .72, .055);
  crop(M.atlas, -.10, .58, 2.624, .46, .60, '+z', .75, .5, 1, 1);

  // Side and rear retain the simple workshop mass but acquire useful service details.
  framedWindow(3.673, 2.08, -.25, 1.50, 1.30, '+x');
  framedWindow(-3.673, 2.08, -.25, 1.50, 1.30, '-x');
  framedWindow(-.78, 2.12, -2.593, 1.92, 1.13, '-z');
  box(M.wood, 3.696, 3.00, -.25, .07, .34, 1.85);
  crop(M.atlas, 3.735, 3.00, -.25, 1.76, .29, '+x', 0, 0, 1, .5);
  // A shallow herb trough fits entirely inside the eave footprint.
  roundedBox(M.clay, 3.735, 1.255, -.25, .18, .21, 1.31, .025, soft);
  box(M.soil, 3.737, 1.365, -.25, .145, .016, 1.19);
  for (let i = 0; i < 5; i++) {
    leaf(i % 2 ? M.sage : M.teal, 3.74, 1.37, -.72 + i * .235, .38, 90, -24);
    leaf(M.sage, 3.74, 1.37, -.72 + i * .235, .33, 90, 27);
  }
  for (const x of [-3.48, 3.48]) {
    cylinder(M.teal, x, 1.76, -2.68, .045, 2.98, { seg: 8, res: 10 });
    for (const y of [.67, 2.53]) box(M.metal, x, y, -2.678, .13, .045, .12);
    cylinder(M.teal, x, .25, -2.72, .045, .20, { axis: 'z', seg: 8, res: 10 });
  }
  // The AC faces the lane; pale louvers and fan sit inside its housing.
  for (const x of [1.67, 2.53]) box(M.navy, x, .72, -2.68, .055, .18, .25);
  roundedBox(M.cream, 2.10, 1.10, -2.66, 1.16, .69, .25, .045, soft);
  cylinder(M.navy, 1.92, 1.10, -2.795, .245, .015, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.metal, 1.92, 1.10, -2.809, .075, .014, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.metal, 1.92, .92 + i * .09, -2.818, .44, .018, .014);
  for (let i = 0; i < 6; i++) box(M.navy, 2.48, .90 + i * .075, -2.792, .19, .021, .015);
  box(M.cream, 2.83, 1.72, -2.647, .06, 1.29, .08);
  box(M.metal, -.76, 2.91, -2.629, .82, .27, .085);
  for (let i = 0; i < 5; i++) box(M.dark, -.76, 2.824 + i * .043, -2.678, .68, .018, .015);
  // Clay reclaim bin, with a tight lid and feet on the foundation.
  roundedBox(M.sage, -2.54, .505, -2.43, .52, .69, .49, .04, soft);
  box(M.cream, -2.54, .865, -2.43, .58, .065, .54);
  box(M.navy, -2.54, .705, -2.708, .18, .035, .032);
  crop(M.atlas, -2.54, .49, -2.682, .31, .28, '-z', 0, .72, .25, 1);

  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.teal}"/>
    <rect x="4" y="4" width="504" height="120" rx="9" fill="${C.teal}" stroke="${C.cream}" stroke-width="3"/>
    <path d="M27 57H101Q94 92 64 92Q34 92 27 57Z" fill="${C.cream}"/>
    <path d="M41 48Q31 33 45 20M63 48Q53 33 67 20M84 48Q74 33 88 20" fill="none" stroke="${C.cream}" stroke-width="4" stroke-linecap="round"/>
    <text x="301" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="66" fill="${C.ivory}">도예공방</text>
    <text x="304" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${C.cream}">흙으로 빚는 작은 일상</text>
    <rect x="0" y="128" width="192" height="56" fill="${C.ivory}"/>
    <text x="96" y="167" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" fill="${C.teal}">영업중</text>
    <rect x="192" y="128" width="192" height="56" fill="${C.navy}"/>
    <text x="288" y="167" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" fill="${C.ivory}">12-3</text>
    <rect x="0" y="184" width="128" height="72" fill="${C.ivory}"/>
    <text x="64" y="237" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" fill="${C.clay}">흙</text>
    <rect x="384" y="128" width="128" height="128" fill="${C.navy}"/>
    <rect x="389" y="133" width="118" height="118" rx="2" fill="none" stroke="${C.cream}" stroke-width="2"/>
    <text x="448" y="156" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${C.ivory}">원데이</text>
    <text x="448" y="180" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${C.butter}">도자기</text>
    <path d="M425 192H471Q468 218 448 218Q428 218 425 192Z" fill="${C.clay}"/><ellipse cx="448" cy="192" rx="23" ry="5" fill="${C.cream}"/>
    <text x="448" y="241" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${C.ivory}">수업 문의</text>
  </svg>`;
  const glazing = await glassTexture({ size: 128, tint: P.sky });
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 }, { name: 'Shallow slate tile roof', texture: 1 },
      { name: 'Oak sills and craft bench', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean workshop sign and notices', texture: 4 }, { name: 'Opaque pottery display behind glass', texture: 5 },
      ...[['cream', P.ivory], ['teal', P.teal], ['clay', P.clay], ['dark', P.charcoal], ['metal', P.steel],
        ['sage', P.sage], ['mint', P.mint], ['butter', P.butter], ['soil', WOODS.walnut.base], ['navy', P.navy]]
        .map(([name, color]) => ({ name, color: rgb(color) }))
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }), await roofTexture(P.navy, { size: 256, rows: 7 }),
      await woodTexture('oak', { size: 128, marks: false }), glazing,
      await drawing(sign, 512, 256), await drawing(artwork(glazing), 256, 256)],
    bake: { rays: 48, far: .85, strength: .42 }
  };
}
