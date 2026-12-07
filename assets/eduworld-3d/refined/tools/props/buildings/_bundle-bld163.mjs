// C05 tea houses and bakeries. The two storeys, hipped roofs, rooftop gables,
// canopy extents, slender posts and offset roof rooms follow the source meshes.
import { allParts, box, roundedBox, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE, woodTexture, roofTexture, brickTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, k = 1) => [...c.map((v, i) => v / 255 * (Array.isArray(k) ? k[i] : k)), 1];
const hex = (c, k = 1) => '#' + c.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
const small = { res: 2, seg: 1 };
const tube = { seg: 8, res: 4 };

// All four files embed identical small texture images, also reused by their parts.
async function bundleTextures() {
  const cream = hex(PALETTE.cream), ink = hex(PALETTE.charcoal);
  const signRows = [
    ['전통차관', '따뜻한 차 한 잔', mix(PALETTE.teal, PALETTE.charcoal, .35)],
    ['전통차관', '차와 다과 · 이층 찻방', PALETTE.navy],
    ['베이커리', '매일 아침 구운 빵', mix(PALETTE.teal, PALETTE.charcoal, .25)],
    ['베이커리', '천천히 발효한 동네 빵', mix(PALETTE.clay, PALETTE.charcoal, .25)],
  ].map(([name, sub, c], i) => `<g transform="translate(0 ${i * 64})">
    <rect width="256" height="64" fill="${hex(c)}"/>
    <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="${cream}" stroke-width="1.5"/>
    ${i < 2 ? `<path d="M18 26h24v14q-12 7-24 0z M42 28q14-1 9 8h-9 M23 19v-7m9 7v-9m8 9v-7" fill="${cream}" stroke="${cream}" stroke-width="2"/>` : `<path d="M14 42q-4-23 16-24h8q18 0 15 24z" fill="${cream}"/><path d="m23 22 5 12m5-14 5 12m5-10 4 11" fill="none" stroke="${hex(c)}" stroke-width="2.5"/>`}
    <text x="153" y="31" text-anchor="middle" font-size="29" fill="${cream}" font-family="WenQuanYi Zen Hei">${name}</text>
    <text x="153" y="51" text-anchor="middle" font-size="12" fill="${cream}" font-family="WenQuanYi Zen Hei">${sub}</text>
  </g>`).join('');
  const utility = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    ${['12-3', '12-4', '16-1', '16-2'].map((n, i) => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="60" rx="3" fill="${hex(PALETTE.navy)}"/><text x="32" y="25" font-size="10" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei">동네길</text><text x="32" y="49" font-size="22" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei">${n}</text></g>`).join('')}
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${cream}">
      <rect x="1" y="65" width="126" height="62" fill="${hex(PALETTE.teal, .55)}"/>
      <text x="64" y="85" font-size="16">오늘의 차</text><text x="64" y="104" font-size="12">대추차 · 유자차</text><text x="64" y="120" font-size="11">따뜻하게 쉬어 가요</text>
      <rect x="129" y="65" width="126" height="62" fill="${hex(PALETTE.clay, .65)}"/>
      <text x="192" y="85" font-size="16">갓 구운 빵</text><text x="192" y="104" font-size="12">소금빵 · 단팥빵</text><text x="192" y="120" font-size="11">오전 9시 문 열어요</text>
    </g>
    <rect x="1" y="129" width="94" height="46" fill="${hex(PALETTE.teal, .65)}"/>
    <text x="48" y="159" font-size="23" text-anchor="middle" fill="${cream}" font-family="WenQuanYi Zen Hei">영업중</text>
    <text x="144" y="158" font-size="19" text-anchor="middle" fill="${ink}" font-family="WenQuanYi Zen Hei">직원 출입</text>
    <rect x="193" y="129" width="62" height="46" fill="${hex(PALETTE.sage)}"/>
    <text x="224" y="157" font-size="13" text-anchor="middle" fill="${ink}" font-family="WenQuanYi Zen Hei">분리수거</text>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">
      <text x="64" y="199" font-size="16">차를 나누는 시간</text><path d="M35 213h44v23H35z M79 215q20 0 12 15H79" fill="${hex(PALETTE.teal)}"/><path d="M45 210v-9m13 9v-12m12 12v-9" stroke="${hex(PALETTE.clay)}" stroke-width="3"/>
      <text x="192" y="199" font-size="16">우리밀 · 매일 반죽</text><path d="M146 232q-2-25 30-25h34q28 0 27 25z" fill="${hex(PALETTE.brass)}"/><path d="m166 215 6 12m12-15 6 14m12-14 6 13m12-10 5 11" stroke="${cream}" stroke-width="3"/>
    </g>
  </svg>`;
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(mix(PALETTE.navy, PALETTE.teal, .28), { size: 128, rows: 8 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signRows}</svg>`, 256, 256),
    await drawing(utility, 256, 256),
    await brickTexture(PALETTE.clay, { size: 128, rows: 8, mortar: PALETTE.sand }),
  ];
}

function atlas(mat, x, y, z, w, h, crop, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, sw, sh] = crop;
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? sh : sw)) / 256);
  return p;
}

function face(origin, direction, draw) {
  const start = allParts().length;
  draw();
  const rotY = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[direction];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: origin });
}

// A planar roof face, with its actual plane used for the normal and bounds.
function polygon(mat, vertices, uv = 1) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]), b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n); n.forEach((v, i) => n[i] = v / len);
  const indices = []; for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(([x, y, z]) => [x / uv, (z + y * .3) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function hipRoof(M, w, d, cz) {
  const x = (w - .1) / 2, z = (d - .75) / 2, ridge = x / 2, y = 2.63, top = 3.33;
  polygon(M.roof, [[-x, y, cz + z], [x, y, cz + z], [ridge, top, cz], [-ridge, top, cz]], 1.8);
  polygon(M.roof, [[x, y, cz - z], [-x, y, cz - z], [-ridge, top, cz], [ridge, top, cz]], 1.8);
  polygon(M.roof, [[x, y, cz + z], [x, y, cz - z], [ridge, top, cz]], 1.8);
  polygon(M.roof, [[-x, y, cz - z], [-x, y, cz + z], [-ridge, top, cz]], 1.8);
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, 2.63, cz + s * z, w - .1, .12, .1);
    box(M.roofEdge, s * x, 2.63, cz, .1, .12, d - .75);
  }
  box(M.roofEdge, 0, 3.33, cz, ridge * 2 + .06, .06, .1);
}

function jar(M, x, y, z, color = M.teal, r = .08, h = .15) {
  cylinder(color, x, y + h / 2, z, r, h, tube);
  cylinder(M.brass, x, y + h + .012, z, r + .008, .025, tube);
}

function cup(M, x, y, z, r = .055) {
  cylinder(M.trim, x, y + .045, z, r, .09, tube);
  cylinder(M.tea, x, y + .091, z, r * .76, .004, tube);
  box(M.trim, x + r + .012, y + .05, z, .035, .04, .025);
}

function display(M, w, cy, bakery) {
  box(M.wood, 0, cy - .31, .081, w - .12, .045, .065);
  if (bakery) {
    for (const [i, x] of [-.3, 0, .3].entries()) {
      roundedBox(i % 2 ? M.bread : M.brass, x * w, cy - .21, .083, w * .22, .17, .09, .043, small);
      for (const dx of [-.045, .045]) {
        const p = box(M.trim, x * w + dx, cy - .19, .132, .018, .08, .006);
        transform(p, { rotZ: -25, about: [x * w + dx, cy - .19, .132] });
      }
    }
  } else {
    for (const [i, x] of [-.31, .01, .32].entries()) {
      jar(M, x * w, cy - .286, .083, [M.teal, M.clay, M.brass][i], .065, .17 + (i % 2) * .05);
      box(M.trim, x * w, cy - .19, .151, .073, .055, .008);
    }
    cup(M, -.13 * w, cy + .02, .083, .045);
    cup(M, .16 * w, cy + .02, .083, .045);
    box(M.wood, 0, cy + .002, .08, w * .55, .035, .065);
  }
}

function window(M, origin, dir, w, h, cy, { shop = false, bakery = false, curtains = false } = {}) {
  face(origin, dir, () => {
    box(M.glass, 0, cy, .025, w - .13, h - .13, .035);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), cy, .043, .065, h, .075);
      box(M.trim, 0, cy + s * (h / 2 - .0325), .043, w - .13, .065, .075);
    }
    box(M.trim, 0, cy, .087, .035, h - .13, .024);
    box(M.trim, 0, cy - .045, .087, w - .13, .035, .024);
    box(M.trim, 0, cy - h / 2 - .005, .065, w + .09, .07, .19);
    if (shop) {
      const start = allParts().length;
      display(M, w - .13, cy, bakery);
      // Shallow display relief lies behind the joinery, leaving the broad jade
      // glass flat and clean, like the source's opaque shop-window treatment.
      for (const p of allParts().slice(start)) {
        for (let i = 2; i < p.positions.length; i += 3) p.positions[i] = .052 + (p.positions[i] - .083) * .12;
        for (let i = 0; i < p.normals.length; i += 3) {
          const n = p.normals.slice(i, i + 3); n[2] /= .12;
          const len = Math.hypot(...n); n.forEach((v, k) => p.normals[i + k] = v / len);
        }
        p.box.min[2] = .052 + (p.box.min[2] - .083) * .12;
        p.box.max[2] = .052 + (p.box.max[2] - .083) * .12;
      }
    }
    if (curtains) for (const s of [-1, 1]) {
      box(M.curtain, s * (w / 2 - .14), cy + .05, .048, .14, h - .25, .008);
      box(M.brass, s * (w / 2 - .14), cy - .08, .054, .145, .025, .006);
    }
  });
}

function light(M, origin, dir, y) {
  face(origin, dir, () => {
    box(M.dark, 0, y, .023, .11, .23, .045);
    box(M.dark, 0, y + .07, .079, .035, .035, .11);
    roundedBox(M.lamp, 0, y - .01, .11, .13, .18, .12, .015, small);
    box(M.dark, 0, y + .095, .11, .18, .045, .15);
    box(M.dark, 0, y - .105, .11, .16, .025, .14);
  });
}

function door(M, origin, dir, height, width, front = false) {
  face(origin, dir, () => {
    const base = .14;
    box(M.door, 0, base + height / 2, -.027, width - .12, height, .054);
    for (const s of [-1, 1]) box(M.trim, s * (width / 2 - .03), base + height / 2, .005, .06, height + .08, .085);
    box(M.trim, 0, base + height + .02, .005, width, .06, .085);
    box(M.glass, 0, base + height * .68, .008, width - .28, height * .33, .012);
    box(M.door, 0, base + height * .25, .013, width - .28, height * .28, .012);
    box(M.brass, 0, base + height * .41, .022, width - .28, .015, .01);
    for (const s of [-1, 1]) box(M.brass, s * (width / 2 - .16), base + height / 2, .017, .025, height - .16, .014);
    box(M.brass, width * .28, 1.01, .035, .028, .22, .04);
    box(M.wood, 0, .145, .015, width + .1, .025, .1);
    box(M.stone, 0, .045, front ? .12 : .08, width + .2, .09, front ? .26 : .2);
    box(M.stone, 0, .1075, .015, width + .09, .065, .19);
    if (front) atlas(M.utility, 0, 1.31, .021, width * .5, .16, [1, 129, 94, 46]);
    else atlas(M.utility, 0, 1.37, .021, width * .72, .16, [97, 129, 94, 46]);
  });
}

function plant(M, x, z, base = 0, color = M.clay, tall = false) {
  cylinder(color, x, base + .13, z, .14, .26, tube);
  cylinder(color, x, base + .255, z, .16, .045, tube);
  cylinder(M.earth, x, base + .281, z, .132, .008, tube);
  box(M.green, x, base + .38, z, .026, .2, .026);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39996, r = i % 2 ? .065 : .085;
    const p = roundedBox(i % 2 ? M.green : M.leaf, x + Math.cos(a) * r, base + .38 + (i % 3) * (tall ? .08 : .035), z + Math.sin(a) * r, .18, .075, .105, .03, small);
    transform(p, { rotY: i * 56, rotZ: (i % 2 ? 1 : -1) * 32, about: [x + Math.cos(a) * r, base + .38 + (i % 3) * (tall ? .08 : .035), z + Math.sin(a) * r] });
  }
}

function bench(M, x, z) {
  for (const dz of [-.09, 0, .09]) box(M.wood, x, .43, z + dz, 1.05, .065, .08);
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .4, .205, z, .045, .41, .23);
    box(M.dark, x + s * .4, .58, z - .125, .045, .47, .035);
  }
  for (const y of [.62, .76]) box(M.wood, x, y, z - .13, 1.05, .1, .045);
}

function pavementLife(M, q, bakery, expanded, index) {
  const { cx, front, wallW } = q, tx = cx - wallW * .32, tz = front + .58;
  cylinder(M.wood, tx, .66, tz, .32, .08, { seg: 12, res: 2 });
  cylinder(M.wood, tx, .34, tz, .14, .56, tube);
  cylinder(M.brass, tx, .03, tz, .24, .06, tube);
  for (const s of [-1, 1]) {
    box(M.trim, tx + s * .53, .195, tz, .25, .39, .28);
    box(M.wood, tx + s * .53, .405, tz, .27, .03, .29);
  }
  if (bakery) {
    box(M.trim, tx, .713, tz, .29, .025, .18);
    roundedBox(M.bread, tx, .76, tz, .22, .08, .13, .035, small);
  } else {
    cup(M, tx - .12, .7, tz + .03);
    jar(M, tx + .09, .7, tz - .01, M.teal, .075, .12);
    const spout = box(M.teal, tx + .203, .77, tz - .01, .11, .045, .045);
    transform(spout, { rotZ: 24, about: [tx + .203, .77, tz - .01] });
    box(M.teal, tx - .04, .77, tz - .01, .026, .1, .03);
    for (const y of [.732, .808]) box(M.teal, tx - .006, y, tz - .01, .07, .025, .03);
  }
  bench(M, cx + wallW * .31, front + .46);
  plant(M, cx + wallW / 2 - .22, front + .7, 0, expanded ? M.teal : M.clay, true);
  const mx = cx + .75, mz = front + (expanded ? 1.1 : .65);
  for (const s of [-1, 1]) {
    const p = box(M.wood, mx, .34, mz + s * .075, .38, .68, .04);
    transform(p, { rotX: s * -9, about: [mx, .34, mz + s * .075] });
  }
  box(M.wood, mx, .66, mz, .43, .055, .17);
  const menu = atlas(M.utility, mx, .42, mz + .099, .32, .36, [bakery ? 129 : 1, 65, 126, 62]);
  transform(menu, { rotX: -9, about: [mx, .34, mz + .075] });
  const px = cx - .64;
  box(M.door, px, 1.6, front + .028, .24, .21, .05);
  atlas(M.utility, px, 1.6, front + .056, .22, .19, [index * 64 + 2, 2, 60, 60]);
}

function services(M, q, expanded, bakery) {
  const { cx, back, front, wallW, wallD, right, left } = q;
  const yTop = expanded ? 4.14 : 2.62;
  // Gutters/drains retain a light 7 cm profile and attach with visible wall clips.
  for (const x of [left + .1, right - .1]) {
    cylinder(M.pipe, x, (yTop + .18) / 2, back - .068, .035, yTop - .18, tube);
    for (const y of [.35, 1.45, yTop - .2]) box(M.brass, x, y, back - .052, .09, .04, .104);
    cylinder(M.pipe, x, .18, back - .13, .035, .13, { ...tube, axis: 'z' });
  }
  const ax = cx + wallW * .23;
  face([ax, 0, back], '-z', () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .29, 1.3, .105, .045, .16, .21);
      box(M.dark, s * .29, 1.21, .105, .18, .04, .21);
    }
    roundedBox(M.trim, 0, 1.58, .108, .78, .48, .18, .035, small);
    cylinder(M.pipe, -.11, 1.58, .209, .16, .02, { ...tube, seg: 12, axis: 'z' });
    for (let i = -2; i <= 2; i++) box(M.trim, -.11, 1.58 + i * .045, .225, .27, .012, .012);
    for (let i = -2; i <= 2; i++) box(M.pipe, .24, 1.58 + i * .055, .205, .12, .013, .012);
    box(M.pipe, .44, 1.47, .045, .045, .34, .07);
    box(M.pipe, .406, 1.33, .09, .09, .045, .09);
    box(M.teal, 0, .26, .11, .42, .52, .18);
    box(M.dark, 0, .53, .11, .45, .05, .2);
    atlas(M.utility, 0, .31, .204, .3, .15, [193, 129, 62, 46]);
  });
  door(M, [cx - wallW * .29, 0, back - .04], '-z', 1.58, .81);
  light(M, [cx - wallW * .29 + .6, 0, back], '-z', 1.94);
  plant(M, right - .27, back - .05, 0, M.teal);
  if (expanded) {
    // Upper floor keeps the same blank rear wall, with a small useful wall poster.
    face([cx + wallW * .08, 0, back], '-z', () => {
      box(M.wood, 0, 2.68, .014, .64, .68, .028);
      atlas(M.utility, 0, 2.68, .033, .56, .6, [bakery ? 128 : 0, 176, 128, 80]);
    });
  }
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const bakery = /c05-04/.test(row.short || row.id || '') || /베이커리/.test(row.name);
  const index = (bakery ? 2 : 0) + (expanded ? 1 : 0);
  const materials = [], M = {};
  const mat = (key, name, color, texture) => {
    M[key] = materials.length; materials.push({ name, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) });
  };
  const wall = expanded ? (bakery ? mix(PALETTE.butter, PALETTE.clay, .48) : PALETTE.peach) : (bakery ? mix(PALETTE.butter, PALETTE.peach, .25) : PALETTE.butter);
  mat('wall', 'Clear warm plaster', tint(wall));
  mat('trim', 'Cream joinery and cut stone', [.9473, .8714, .7084, 1]);
  mat('stone', 'Warm sandstone thresholds', tint(PALETTE.sand, .8));
  mat('door', 'Saturated painted doors', tint(expanded ? (bakery ? PALETTE.clay : PALETTE.navy) : PALETTE.teal, expanded ? (bakery ? .3 : .45) : [.3, .4, .34]));
  mat('glass', 'Original clean opaque jade glazing', [.3467, .624, .5583, 1]);
  mat('wood', 'Oak grain', null, 0);
  mat('roof', 'Small slate courses', null, 1);
  mat('sign', 'Shared Korean shop signs', null, 2);
  mat('utility', 'Shared Korean neighbourhood labels', null, 3);
  mat('brick', 'Terracotta plinth brick', null, 4);
  mat('roofEdge', 'Slate edge and ridge', tint(mix(PALETTE.navy, PALETTE.teal, .28), .43));
  mat('canopy', 'Original green or terracotta canopy', tint(expanded ? PALETTE.clay : PALETTE.sage, expanded ? [.6, .28, .2] : [.39, .46, .28]));
  mat('teal', 'Glazed green ceramics', tint(PALETTE.teal, .62));
  mat('clay', 'Terracotta pots', tint(PALETTE.clay, .72));
  mat('brass', 'Warm brass hardware', tint(PALETTE.brass, .8));
  mat('pipe', 'Dark grey utility metal', tint(PALETTE.charcoal, .7));
  mat('dark', 'Dark painted brackets', tint(PALETTE.charcoal, .28));
  mat('lamp', 'Warm porch light glass', tint(PALETTE.butter));
  mat('bread', 'Golden bread crust', tint(mix(PALETTE.brass, PALETTE.clay, .25)));
  mat('earth', 'Potting soil', tint(PALETTE.charcoal, .25));
  mat('green', 'Sage foliage', tint(PALETTE.sage, [.34, .46, .25]));
  mat('leaf', 'Fresh foliage', tint(PALETTE.sage, [.5, .65, .35]));
  mat('tea', 'Tea in cups', tint(PALETTE.clay, [.5, .35, .2]));
  mat('curtain', 'Warm indoor curtains', tint(bakery ? PALETTE.peach : PALETTE.cream, .9));

  const { w: W, d: D, h: H } = row, cx = expanded ? -.1375 : 0, cz = expanded ? -.5375 : -.325;
  const wallW = W - (expanded ? .775 : .5), wallD = D - (expanded ? 1.575 : 1.15);
  const front = cz + wallD / 2, back = cz - wallD / 2, left = cx - wallW / 2, right = cx + wallW / 2;
  const q = { cx, cz, wallW, wallD, front, back, left, right };
  const top = expanded ? 4.13 : 2.63;
  box(M.stone, cx, .09, cz, wallW + .15, .18, wallD + .15);
  box(M.wall, cx, (.18 + top) / 2, cz, wallW, top - .18, wallD);
  // Texture is confined to the low plinth; large plaster walls remain flat colour.
  box(M.brick, cx, .31, front + .012, wallW, .26, .024, { uv: 1.7 });
  box(M.brick, right + .012, .31, cz, .024, .26, wallD, { uv: 1.7 });
  for (const x of [left + .045, right - .045]) box(M.trim, x, (.18 + top) / 2, front + .025, .09, top - .18, .05);

  if (!expanded) {
    hipRoof(M, W, D, cz);
    const x = cx - wallW * .3, z = cz - wallD * .2;
    const roofY = 2.63 + .7 * (1 - Math.abs(z - cz) / ((D - .75) / 2));
    box(M.clay, x, (roofY - .025 + 3.45) / 2, z, .25, 3.45 - roofY + .025, .3);
    box(M.trim, x, H - .04, z, .36, .08, .4);
  } else {
    const rw = wallW + .5, rd = wallD + .5;
    box(M.roofEdge, cx, 4.195, cz, rw - .1, .13, rd - .1);
    for (const s of [-1, 1]) {
      box(M.wall, cx + s * (rw / 2 - .05), 4.27, cz, .1, .28, rd - .1);
      box(M.wall, cx, 4.27, cz + s * (rd / 2 - .05), rw - .1, .28, .1);
      box(M.trim, cx + s * (rw / 2 - .05), 4.407, cz, .1, .025, rd - .1);
      box(M.trim, cx, 4.407, cz + s * (rd / 2 - .05), rw - .1, .025, .1);
    }
    const rx = cx - wallW * .25, rz = cz - wallD * .2, roomW = wallW * .36, roomD = wallD * .55;
    box(M.stone, rx, 4.22, rz, roomW + .15, .16, roomD + .15);
    box(M.wall, rx, 4.625, rz, roomW, .65, roomD);
    prism(M.roof, M.wall, rx, 4.95, rz, roomW + .4, roomD + .4, .7, { ridge: 'x', slab: .08, res: 0, uv: 1.5 });
    for (const s of [-1, 1]) box(M.roofEdge, rx, 4.95, rz + s * ((roomD + .4) / 2), roomW + .4, .13, .09);
    box(M.roofEdge, rx, (5.65 + H) / 2, rz, roomW + .44, H - 5.65, .11);
    window(M, [rx, 0, rz + roomD / 2], '+z', .62, .4, 4.62, { curtains: true });
    const tankX = cx + wallW * .28, tankZ = cz - wallD * .14;
    for (const dx of [-.18, .18]) box(M.dark, tankX + dx, 4.34, tankZ, .055, .16, .34);
    cylinder(M.teal, tankX, 4.62, tankZ, .27, .44, { ...tube, seg: 12 });
    for (const y of [4.43, 4.8]) cylinder(M.brass, tankX, y, tankZ, .278, .025, { ...tube, seg: 12 });
    cylinder(M.teal, tankX, 4.86, tankZ, .29, .06, { ...tube, seg: 12 });
    cylinder(M.pipe, tankX + .34, 4.51, tankZ, .032, .5, tube);
    cylinder(M.pipe, tankX + .17, 4.74, tankZ, .032, .34, { ...tube, axis: 'x' });
    box(M.trim, cx + wallW * .28, 2.85, front + .014, .94, .65, .028);
    atlas(M.utility, cx + wallW * .28, 2.85, front + .033, .84, .55, [bakery ? 128 : 0, 176, 128, 80]);
  }

  // Same canopy depths, heights and colours as the originals; B wraps the side.
  const canopyBottom = expanded ? 2.15 : 1.95, canopyD = expanded ? 1.35 : .9;
  const canopyW = wallW + (expanded ? .45 : .2), canopyZ = front - .025 + canopyD / 2;
  box(M.canopy, cx, canopyBottom + .065, canopyZ - .004, canopyW, .13, canopyD - .008);
  if (expanded) {
    box(M.canopy, right + .2, canopyBottom + .065, cz, .65, .13, wallD + .25);
    for (const s of [-1, 1]) box(M.wood, cx + s * (canopyW / 2 - .1), canopyBottom / 2, front + 1.225, .1, canopyBottom, .1);
  }
  // Narrow alternating fabric folds sit wholly within the original canopy slab.
  const n = Math.floor(canopyW / .38);
  for (let i = 0; i < n; i++) if (i % 2 === 0) box(M.trim, cx - canopyW / 2 + (i + .5) * canopyW / n, canopyBottom + .035, canopyZ + canopyD / 2 - .004, canopyW / n, .055, .008);

  const signY = expanded ? 2.705 : 2.545, signZ = front + .395;
  for (const dx of [-.55, .55]) box(M.door, cx + dx, (canopyBottom + .13 + signY) / 2, signZ, .045, signY - canopyBottom - .13, .055);
  roundedBox(M.door, cx, signY, signZ, 1.65, .75, .09, .025, small);
  atlas(M.sign, cx, signY, signZ + .05, 1.57, .67, [0, index * 64, 256, 64]);

  for (const f of [-.31, .3]) {
    const x = cx + wallW * f;
    window(M, [x, 0, front], '+z', (wallW * .24) + .13, 1.21, 1.155, { shop: true, bakery });
  }
  for (const z of [cz - wallD * .27, cz + wallD * .22]) window(M, [right, 0, z], '+x', .78, .98, 1.14, { curtains: true });
  if (expanded) for (const f of [-.31, 0, .3]) window(M, [cx + wallW * f, 0, front], '+z', wallW * .2 + .13, .75, 3.555, { curtains: true });

  // The catalog entrance is in front of the old door: a modest vestibule fits
  // beneath the existing canopy instead of moving the canopy or footprint.
  const entrance = row.entrance || { x: cx, z: D / 2 - (expanded ? .425 : .25), nx: 0, nz: 1 };
  const doorZ = entrance.z, ex = entrance.x, vestibuleD = doorZ - front, doorH = expanded ? 1.84 : 1.75;
  for (const s of [-1, 1]) {
    box(M.door, ex + s * .44, .14 + doorH / 2, front + vestibuleD / 2, .055, doorH, vestibuleD);
    window(M, [ex + s * .469, 0, front + vestibuleD / 2], s > 0 ? '+x' : '-x', vestibuleD - .08, .95, 1.17);
  }
  box(M.door, ex, .14 + doorH + .015, front + vestibuleD / 2, .94, .08, vestibuleD);
  door(M, [ex, 0, doorZ], '+z', doorH, .88, true);
  light(M, [ex - .55, 0, front], '+z', 1.68);
  pavementLife(M, q, bakery, expanded, index);
  services(M, q, expanded, bakery);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
