import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

// The three museum shells reproduce the original mesh dimensions, including the
// offset rooftop pavilions and the folk museum's unusually long, narrow porch roof.
// A's entrance marker is outside its catalog bounds, so retain its original
// 0.9 m approach offset. Folk B receives an outer glazed door under its porch.
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const roofColor = mix(P.navy, P.charcoal, .35);

async function sharedTextures() {
  const ink = hex(P.charcoal), paper = hex(P.ivory), teal = hex(P.teal), clay = hex(P.clay);
  const text = (x, y, size, s, color = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}">${s}</text>`;
  // One shared sign/exhibition atlas; its 512 px side is used by the Korean signs.
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${paper}"/>
    <rect x="2" y="2" width="252" height="68" rx="5" fill="${teal}"/>
    <rect x="258" y="2" width="252" height="68" rx="5" fill="${clay}"/>
    ${text(128, 33, 29, '선사박물관', paper)}${text(128, 56, 13, '돌과 흙에 담긴 시간', paper)}
    ${text(384, 33, 29, '민속박물관', paper)}${text(384, 56, 13, '우리 동네 옛 생활', paper)}
    <rect x="3" y="76" width="122" height="119" rx="4" fill="${hex(P.butter)}"/>
    <path d="M65 88 91 133 77 154 40 145 34 120Z" fill="${hex(P.warmGrey)}" stroke="${ink}" stroke-width="2"/>
    <path d="m65 88 3 49-28 8m28-8 23-4m-23 4 9 17" fill="none" stroke="${paper}" stroke-width="2"/>
    ${text(64, 180, 17, '돌도끼 이야기')}
    <rect x="131" y="76" width="122" height="119" rx="4" fill="${hex(P.mint)}"/>
    <path d="M173 96h38v13c20 24 8 52-19 52s-39-28-19-52Z" fill="${clay}"/>
    <path d="m167 121 7 7 8-7 8 7 8-7 8 7 9-7m-43 17 8 7 8-7 8 7 8-7" stroke="${paper}" stroke-width="2" fill="none"/>
    ${text(192, 181, 17, '빗살무늬 토기')}
    <rect x="259" y="76" width="122" height="119" rx="4" fill="${hex(P.peach)}"/>
    <path d="M309 99h23v10c25 18 20 53-11 53s-36-35-12-53Z" fill="${hex(P.charcoal)}"/>
    <rect x="305" y="95" width="32" height="6" rx="3" fill="${clay}"/>
    <path d="M298 129h45m-45 8h45" stroke="${clay}" stroke-width="3"/>
    ${text(320, 181, 17, '옹기와 살림')}
    <rect x="387" y="76" width="122" height="119" rx="4" fill="${hex(P.sky)}"/>
    <path d="m442 95-18 16-13 26 17 5 9-22v21h29v-21l9 22 17-5-13-26-18-16Z" fill="${hex(P.ivory)}"/>
    <path d="m438 138-15 28h57l-15-28Z" fill="${hex(P.blush)}"/><path d="m440 108 21 16m-9-15v32" stroke="${clay}" stroke-width="3"/>
    ${text(448, 184, 17, '한복의 멋')}
    <rect x="3" y="201" width="122" height="52" rx="4" fill="${teal}"/>
    ${text(64, 221, 13, '관람 안내', paper)}${text(64, 242, 14, '09:00 ~ 18:00', paper)}
    <rect x="131" y="201" width="122" height="52" rx="4" fill="${ink}"/>
    ${text(192, 222, 13, '박물관길', paper)}${text(192, 244, 20, '12-3', paper)}
    <rect x="259" y="201" width="122" height="52" rx="4" fill="${teal}"/>
    ${text(320, 222, 13, '박물관길', paper)}${text(320, 244, 20, '12-5', paper)}
    <rect x="387" y="201" width="122" height="52" rx="4" fill="${clay}"/>
    ${text(448, 222, 13, '민속길', paper)}${text(448, 244, 20, '14-2', paper)}
  </svg>`;
  return [
    await drawing(atlas, 512, 256),
    await roofTexture(roofColor, { size: 256, rows: 8, seed: 109 }),
    await brickTexture(mix(P.sand, P.cream, .4), { size: 256, rows: 7, mortar: P.ivory, seed: 109 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 109 }),
  ];
}

function surface(mat, vertices, uv = 1.6) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
  const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const horizontal = Math.abs(normal[1]) > .5;
  const uvs = vertices.flatMap(v => horizontal ? [v[0] / uv, v[2] / uv] : [Math.hypot(v[0], v[2]) / uv, v[1] / uv]);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => normal), uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function hip(M, x, eave, z, w, d, rise = .7) {
  const nw = [x - w / 2, eave, z - d / 2], ne = [x + w / 2, eave, z - d / 2];
  const sw = [x - w / 2, eave, z + d / 2], se = [x + w / 2, eave, z + d / 2];
  const l = [x - w / 4, eave + rise, z], r = [x + w / 4, eave + rise, z];
  surface(M.roof, [sw, se, r, l]); surface(M.roof, [ne, nw, l, r]);
  surface(M.roof, [nw, sw, l]); surface(M.roof, [se, ne, r]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eave, z + s * d / 2, w, .12, .1);
    box(M.roofEdge, x + s * w / 2, eave, z, .1, .12, d);
  }
  // A narrow ridge cap follows the existing ridge without enlarging the roof.
  box(M.roofEdge, x, eave + rise - .013, z, w / 2, .026, .075);
}

function lathe(mat, x, z, profile, seg = 24) {
  for (let ring = 0; ring < profile.length - 1; ring++) {
    const [y0, r0] = profile[ring], [y1, r1] = profile[ring + 1];
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
      const at = (r, y, t) => [x + r * Math.cos(t), y, z + r * Math.sin(t)];
      surface(mat, [at(r0, y0, b), at(r0, y0, a), at(r1, y1, a), at(r1, y1, b)]);
    }
  }
}

// A local frame makes every attached detail follow its wall normal. In particular,
// glass, frame, printed face, and wall are always on distinct planes.
function facade(x, y, z, facing = '+z') {
  const angle = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  const s = Math.sin(angle * Math.PI / 180), c = Math.cos(angle * Math.PI / 180);
  const at = (u, v, n) => [x + c * u + s * n, y + v, z - s * u + c * n];
  return {
    b(mat, u, v, n, w, h, d) {
      return transform(box(mat, 0, 0, 0, w, h, d), { rotY: angle, move: at(u, v, n) });
    },
    label(mat, rect, u, v, n, w, h) {
      const q = decal(mat, ...at(u, v, n), w, h, facing);
      const [rx, ry, rw, rh] = rect;
      q.uvs = q.uvs.map((value, i) => i % 2 ? (ry + value * rh) / 256 : (rx + value * rw) / 512);
      return q;
    },
  };
}

const titleRect = folk => [folk ? 258 : 2, 2, 252, 68];
const posterRect = n => [3 + n * 128, 76, 122, 119];
const smallRect = n => [3 + n * 128, 201, 122, 52];

function sign(M, x, y, z, w, h, folk) {
  const F = facade(x, y, z);
  for (const u of [-w * .35, w * .35]) F.b(M.wood, u, 0, -.075, .07, h * .65, .16);
  F.b(M.wood, 0, 0, 0, w + .09, h + .09, .085);
  F.label(M.atlas, titleRect(folk), 0, 0, .047, w, h);
  for (const u of [-w * .35, w * .35]) {
    F.b(M.ink, u, h / 2 + .05, -.035, .035, .14, .12);
    F.b(M.ink, u, h / 2 + .11, .015, .15, .035, .19);
    F.b(M.lamp, u, h / 2 + .088, .065, .11, .018, .09);
  }
}

function poster(M, x, y, z, n, facing = '+z', w = .68, h = 1.06) {
  const F = facade(x, y, z, facing);
  F.b(M.wood, 0, 0, 0, w + .07, h + .07, .12);
  F.label(M.atlas, posterRect(n), 0, 0, .064, w, h);
}

function window(M, x, y, z, facing = '-z', display = false, w = .93, h = 1.28, folk = false) {
  const mount = facade(x, y, z, facing), frame = .052;
  // The original roof overhang is only 25 cm: keep the new cases inside it.
  const F = display ? { b: (mat, u, v, n, ww, hh, dd) => mount.b(mat, u, v, n * .38, ww, hh, dd * .38) } : mount;
  if (display) {
    // A shallow museum case is attached to the wall, with actual pottery/books
    // behind its new transparent cover. The two original rear panes stay opaque.
    F.b(M.ink, 0, 0, -.015, w, h, .075);
    F.b(M.sand, 0, 0, .057, w - .1, h - .1, .012);
    F.b(M.wood, 0, -h * .26, .16, w - .11, .045, .25);
    const pot = F;
    pot.b(M.clay, -.13, -h * .12, .14, .23, .28, .16);
    pot.b(M.clay, -.13, h * .01, .14, .13, .06, .13);
    pot.b(M.brass, .2, -h * .15, .12, .07, .26, .1);
    pot.b(folk ? M.blush : M.mint, .28, -h * .15, .12, .065, .25, .1);
    F.b(M.clear, 0, 0, .305, w - .09, h - .09, .012);
  } else {
    F.b(M.glass, 0, 0, .05, w - .1, h - .13, .028);
  }
  const front = display ? .34 : .088;
  const frameN = display ? .15 : front, frameDepth = display ? .4 : .075;
  for (const u of [-(w - frame) / 2, (w - frame) / 2]) F.b(M.trim, u, 0, frameN, frame, h, frameDepth);
  for (const v of [-(h - frame) / 2, (h - frame) / 2]) F.b(M.trim, 0, v, frameN, w, frame, frameDepth);
  F.b(M.trim, 0, 0, front + .008, .035, h - .1, .026);
  F.b(M.trim, 0, -.0475, front + .008, w - .1, .035, .026);
  F.b(M.trim, 0, -h / 2 - .012, front - .012, w + .09, .07, display ? .42 : .19);
  if (display) F.b(M.lamp, 0, h / 2 - .1, .20, w - .14, .028, .12);
}

function door(M, x, z, facing = '+z', { w = .88, h = 1.7, back = false } = {}) {
  const F = facade(x, .18 + h / 2, z, facing);
  F.b(M.door, 0, 0, -.025, w - .1, h - .045, .06);
  for (const u of [-(w - .065) / 2, (w - .065) / 2]) F.b(M.trim, u, .015, -.07, .065, h + .075, .16);
  F.b(M.trim, 0, h / 2 + .025, -.07, w, .08, .16);
  F.b(M.brass, 0, 0, .013, .022, h - .1, .014);
  for (const u of [-w * .24, w * .24]) {
    F.b(M.glass, u, .19, .016, w * .29, h * .37, .014);
    F.b(M.wood, u, -h * .28, .014, w * .3, .21, .015);
    F.b(M.brass, u * .38, -.1, .052, .023, .29, .045);
  }
  F.b(M.stone, 0, -h / 2 - .045, -.04, w + .17, .09, .23);
  F.b(M.ink, w / 2 + .18, h / 2 - .13, -.17, .045, .08, .33);
  F.b(M.ink, w / 2 + .18, h / 2 - .13, -.035, .13, .22, .11);
  F.b(M.lamp, w / 2 + .18, h / 2 - .13, .03, .09, .16, .045);
  if (!back) {
    F.b(M.trim, -w / 2 - .27, h / 2 - .32, -.035, .3, .16, .07);
    F.label(M.atlas, smallRect(0), -w / 2 - .27, h / 2 - .32, .005, .27, .13);
  }
}

function bench(M, x, z, w = 1.15) {
  for (const dx of [-w * .36, w * .36]) {
    box(M.ink, x + dx, .24, z, .055, .48, .3);
    box(M.ink, x + dx, .65, z - .125, .045, .55, .045);
  }
  for (const dz of [-.11, 0, .11]) box(M.wood, x, .47, z + dz, w, .055, .092);
  for (const y of [.69, .83]) box(M.wood, x, y, z - .13, w, .1, .045);
}

function pot(M, x, z, r = .17, tall = .4) {
  cylinder(M.clay, x, tall * .35, z, r, tall * .7, { seg: 8, res: 9 });
  cylinder(M.sand, x, tall * .7, z, r * 1.05, .045, { seg: 8, res: 9 });
  cylinder(M.soil, x, tall * .72, z, r * .87, .018, { seg: 8, res: 9 });
  box(M.sage, x, tall * .7 + .12, z, .035, .3, .035);
  for (const [dx, dz, lift] of [[-.065, 0, .09], [.065, .025, .15], [0, -.055, .24]]) {
    const p = box(M.sage, x + dx, tall * .7 + lift, z + dz, r * .65, .21, r * .65);
    transform(p, { rotY: dx * 480, rotZ: dx * 200, about: [x + dx, tall * .7 + lift, z + dz] });
  }
}

function pipe(M, x, rear, top) {
  box(M.pipe, x, top / 2 + .05, rear - .07, .065, top - .1, .065);
  for (const y of [.4, 1.65, 2.8]) box(M.ink, x, y, rear - .038, .105, .038, .1);
  box(M.pipe, x, .1, rear - .12, .065, .065, .16);
  box(M.pipe, x, top - .05, rear - .02, .065, .065, .16);
}

function ac(M, x, y, rear) {
  for (const dx of [-.25, .25]) box(M.ink, x + dx, y - .2375, rear - .114, .045, .045, .24);
  roundedBox(M.trim, x, y, rear - .108, .72, .43, .174, .02, { seg: 1, res: 4 });
  cylinder(M.pipe, x + .12, y, rear - .2004, .155, .011, { axis: 'z', seg: 12, res: 9 });
  for (const dx of [-.065, 0, .065]) box(M.trim, x + .12 + dx, y, rear - .2094, .014, .25, .007);
  for (const dy of [-.065, 0, .065]) box(M.trim, x + .12, y + dy, rear - .2112, .25, .014, .007);
  for (const dy of [-.1, -.05, 0, .05, .1]) box(M.pipe, x - .22, y + dy, rear - .1998, .16, .013, .01);
  box(M.trim, x + .44, y - .37, rear - .021, .035, .8, .033);
}

function services(M, C, kind) {
  const rear = C.z - C.wallD / 2;
  for (const x of [-C.wallW / 2 + .12, C.wallW / 2 - .12]) pipe(M, x, rear, C.eave);
  const wx = C.wallW * .34;
  for (const x of [-wx, wx]) window(M, x, 1.34, rear - .04);
  door(M, 0, rear - .065, '-z', { w: .86, h: 1.82, back: true });
  const back = facade(0, 0, rear, '-z');
  back.b(M.stone, 0, .045, .115, 1.02, .09, .25);
  back.b(M.trim, 0, 2.19, .05, 1.16, .075, .28);
  ac(M, 1.25, 2.55, rear);
  // Small wall-hung recycling bins and a mailbox: no surrounding pavement slab.
  for (const [x, mat] of [[-1.2, M.mint], [-1.64, M.sand]]) {
    const F = facade(x, 0, rear, '-z');
    F.b(M.ink, 0, .58, .02, .18, .12, .07);
    F.b(mat, 0, .43, .095, .33, .44, .19);
    F.b(M.ink, 0, .66, .11, .35, .045, .23);
    F.b(M.trim, 0, .52, .198, .13, .055, .014);
  }
  const F = facade(C.wallW / 2 - .62, 2.42, rear, '-z');
  F.b(M.trim, 0, 0, .055, .42, .2, .075);
  F.label(M.atlas, smallRect(kind), 0, 0, .097, .38, .16);
}

function pavilion(M, C) {
  const x = -1.9832, z = C.z - C.wallD * .12, w = 3.6214, d = C.wallD * .62;
  box(M.stone, x, 3.57, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.15, z, w, 1, d);
  hip(M, x, 4.65, z, w + .4, d + .4);
  for (const dx of [-.7, .7]) window(M, x + dx, 4.16, z + d / 2 + .012, '+z', false, .55, .43);
  // A compact service tank sits on its feet, below the pavilion's original ridge.
  const tx = 2.85, tz = C.z - 1.2;
  for (const dx of [-.23, .23]) box(M.ink, tx + dx, 3.89, tz, .08, .16, .42);
  cylinder(M.mint, tx, 4.25, tz, .4, .62, { seg: 12, res: 9 });
  cylinder(M.trim, tx, 4.57, tz, .42, .04, { seg: 12, res: 9 });
  for (const y of [4.05, 4.42]) cylinder(M.pipe, tx, y, tz, .407, .025, { seg: 12, res: 9 });
  box(M.pipe, tx + .37, 4.05, tz, .065, .45, .065);
  box(M.ink, 1.72, 4.02, C.z + .4, .25, .42, .25);
  box(M.trim, 1.72, 4.25, C.z + .4, .39, .055, .39);
}

function shell(M, C, basic) {
  box(M.stone, 0, .09, C.z, C.wallW + .15, .18, C.wallD + .15);
  box(M.wall, 0, (.18 + C.eave) / 2, C.z, C.wallW, C.eave - .18, C.wallD);
  // A quiet brick plinth; the large render surfaces above stay a flat colour.
  for (const s of [-1, 1]) {
    box(M.brick, 0, .38, C.z + s * (C.wallD / 2 + .011), C.wallW, .4, .022, { uv: 1.4 });
    box(M.brick, s * (C.wallW / 2 + .011), .38, C.z, .022, .4, C.wallD, { uv: 1.4 });
    box(M.trim, s * (C.wallW / 2 - .035), (C.eave + .6) / 2, C.z + C.wallD / 2 + .022, .07, C.eave - .6, .045);
  }
  if (basic) hip(M, 0, C.eave, C.z, C.wallW + .4, C.wallD + .4);
  else {
    const W = C.wallW + .4, D = C.wallD + .4;
    box(M.roofEdge, 0, 3.745, C.z, W, .13, D);
    for (const s of [-1, 1]) {
      box(M.wall, s * W / 2, 3.82, C.z, .1, .28, D);
      box(M.wall, 0, 3.82, C.z + s * D / 2, W, .28, .1);
      box(M.trim, s * W / 2, 3.95, C.z, .1, .02, D);
      box(M.trim, 0, 3.95, C.z + s * D / 2, W, .02, .1);
    }
    pavilion(M, C);
  }
}

function portico(M, C, folk, row) {
  const front = C.z + C.wallD / 2, postZ = front + .55;
  const span = C.wallW * .78;
  const nameX = folk ? 1.72 : 0, nameW = folk ? 1.42 : 2.06;
  const cutL = nameX - (nameW + .055) / 2, cutR = nameX + (nameW + .055) / 2;
  for (const [l, r] of [[-span / 2, cutL], [cutR, span / 2]]) {
    box(M.wall, (l + r) / 2, 3.05, front + .35, r - l, .2, 1.05);
  }
  // Recess the short section behind the sign by 35 mm: no coincident faces,
  // and the original canopy retains its full width, overall depth and height.
  box(M.wall, nameX, 3.05, front + .3325, nameW + .055, .2, 1.015);
  box(M.trim, 0, 2.962, front + .35, span, .024, 1.05);
  for (const t of [-.3, -.1, .1, .3]) {
    const x = C.wallW * t;
    box(M.trim, x, 1.55, postZ, .15, 2.8, .16);
    box(M.stone, x, .075, postZ, .15, .15, .16);
    box(M.sand, x, .23, postZ, .15, .065, .16);
    box(M.sand, x, 2.89, postZ, .15, .1, .16);
  }
  // A's external marker cannot be a door plane within the given depth. The folk
  // porch has room for a small glazed vestibule, keeping the original inner leaf.
  const doorZ = folk ? row.entrance.z : row.entrance.z - .9;
  if (folk) {
    const depth = doorZ - front, cz = (front + doorZ) / 2;
    box(M.door, 0, .88, front + .1, .72, 1.4, .06);
    for (const s of [-1, 1]) {
      box(M.trim, s * .43, .29, cz, .06, .22, depth + .06);
      // Leave the sides transparent between low rails and the lintel.
      box(M.clear, s * .466, 1.13, cz, .012, 1.36, depth - .09);
      for (const y of [.4, 1.84]) box(M.wood, s * .466, y, cz, .04, .065, depth + .025);
      for (const z of [front + .04, doorZ - .035]) box(M.trim, s * .466, 1.12, z, .05, 1.5, .06);
    }
    box(M.trim, 0, 1.92, cz, .99, .075, depth + .08);
    box(M.stone, 0, .09, cz, .99, .18, depth + .1);
  }
  door(M, row.entrance.x, doorZ, '+z', { w: .88, h: 1.7 });
  for (const [y, dz, d] of [[.045, .21, .4], [.115, .09, .27]]) box(M.stone, 0, y, doorZ + dz, 1.03, .09, d);
  sign(M, 0, 2.575, front + .1, 1.7, .69, folk);
  // Keep the original wall sign and add a readable, single-line canopy fascia.
  // Its face ends exactly at the original canopy edge, 4 mm ahead of its board.
  const NF = facade(nameX, 3.1, front + .875);
  NF.b(M.wood, 0, 0, -.0195, nameW + .055, .25, .031);
  NF.label(M.atlas, [folk ? 262 : 6, 7, 244, 34], 0, 0, 0, nameW, .195);
  for (const s of [-1, 1]) poster(M, s * 1.6, 1.82, front + .055, folk ? (s < 0 ? 2 : 3) : (s < 0 ? 0 : 1));
  bench(M, C.wallW / 2 - 1, front + .29, 1.1);
  pot(M, -C.wallW / 2 + .52, front + .3);
  pot(M, C.wallW / 2 - .4, front + .48, .14, .37);
  const F = facade(-.72, 1.91, front);
  F.b(M.ink, 0, 0, .067, .37, .18, .07);
  F.label(M.atlas, smallRect(folk ? 3 : 1), 0, 0, .106, .34, .145);
  if (folk) {
    const cz = front + .3, depth = row.d - 2 * cz;
    const porch = prism(M.roof, M.roofEdge, 0, 3.1, cz, 1.1, depth, .65, { ridge: 'z', slab: .06, res: 0, uv: 1.6 });
    // The kit pads a flat end triangle's bounds by 1 mm; the real end is exactly
    // at the catalog limit. Use its actual z extent for the size/AO box.
    for (const part of porch) {
      const zs = part.positions.filter((_, i) => i % 3 === 2);
      part.box.min[2] = Math.min(...zs); part.box.max[2] = Math.max(...zs);
    }
    for (const s of [-1, 1]) {
      box(M.roofEdge, s * .55, 3.1, cz, .09, .12, depth);
      // Slender supports make the retained long projecting porch roof believable.
      box(M.wood, s * .49, 1.5775, row.d / 2 - .24, .09, 3.155, .09);
      box(M.stone, s * .49, .08, row.d / 2 - .24, .14, .16, .14);
    }
    for (const z of [doorZ + .9, doorZ + 1.65, doorZ + 2.4]) box(M.stone, 0, .025, z, .77, .05, .42);
    for (const [x, r] of [[-2.13, .21], [-1.77, .15]]) {
      cylinder(M.clay, x, .29, front + .46, r, .42, { seg: 10, res: 9, bevel: .06 });
      cylinder(M.wood, x, .52, front + .46, r * .75, .05, { seg: 10, res: 9 });
    }
  } else {
    // A small vent is seated through the roof slope; its cap stays below the ridge.
    box(M.pipe, 2.7, 3.75, C.z, .19, .35, .19);
    box(M.roofEdge, 2.7, 3.935, C.z, .3, .035, .3);
  }
}

function rotunda(M, C, row) {
  const z = C.z + (C.wallD + .4) / 2, radius = 1.98316;
  lathe(M.trim, 0, z, [[.16, radius], [2.81, radius]]);
  lathe(M.stone, 0, z, [[.08, radius + .035], [.22, radius + .035]]);
  const profile = [[2.81, 2.10316]];
  for (let i = 1; i <= 6; i++) {
    const a = i * Math.PI / 12;
    profile.push([2.81 + Math.sin(a) * .75, Math.cos(a) * 2.10316]);
  }
  lathe(M.roof, 0, z, profile);
  lathe(M.roofEdge, 0, z, [[2.81, 2.10316], [2.85, 2.10316]]);
  // Original circular entrance stays distinct from the rectangular main block.
  for (const angle of [-.68, .68]) {
    const x = Math.sin(angle) * radius, zz = z + Math.cos(angle) * radius;
    const F = facade(x, 1.48, zz, '+z');
    F.b(M.sand, 0, 0, .004, .085, 2.22, .055);
  }
  box(M.trim, 0, 1.035, row.entrance.z - .18, 1.15, 1.79, .32);
  door(M, row.entrance.x, row.entrance.z, '+z', { w: 1.06, h: 1.6 });
  // The shallow original threshold reaches the catalog's furthest front edge.
  box(M.stone, 0, .045, row.d / 2 - .25, 1.25, .09, .5);
  sign(M, 0, 2.325, row.entrance.z - .08, 1.3, .69, false);
  const front = C.z + C.wallD / 2;
  for (const s of [-1, 1]) {
    poster(M, s * 2.85, 2.05, front + .055, s < 0 ? 0 : 1, '+z', .74, 1.2);
    pot(M, s * 3.8, front + .34, .18, s < 0 ? .49 : .4);
  }
  bench(M, 2.95, front + .3, 1.15);
  const F = facade(-2.85, 1.17, front + .015);
  F.b(M.wood, 0, 0, .025, .36, .18, .09);
  F.label(M.atlas, smallRect(2), 0, 0, .075, .33, .14);
}

export async function museum(row, folk = false) {
  const basic = row.short.includes('-03-a-');
  const wall = basic ? P.cream : folk ? mix(P.cream, P.butter, .32) : mix(P.cream, P.peach, .57);
  const materials = [], M = {};
  function mat(name, color, extra = {}) { M[name] = materials.length; materials.push({ name: `bld109 ${name}`, ...(color ? { color: linear(color) } : {}), ...extra }); }
  mat('wall', wall); mat('trim', P.ivory); mat('stone', P.sand);
  mat('roof', null, { texture: 1 }); mat('roofEdge', roofColor);
  mat('brick', null, { texture: 2 }); mat('wood', null, { texture: 3 });
  mat('atlas', null, { texture: 0 });
  mat('door', folk ? mix(P.clay, P.charcoal, .2) : basic ? mix(P.teal, P.charcoal, .2) : mix(P.navy, P.teal, .5));
  mat('glass', null, { color: [.347, .624, .558, 1] });
  mat('clear', null, { color: [.347, .624, .558, .26], alpha: 'blend' });
  mat('ink', P.charcoal); mat('pipe', P.warmGrey); mat('lamp', P.butter);
  for (const key of ['sand', 'clay', 'brass', 'blush', 'mint', 'sage']) mat(key, P[key]);
  mat('soil', mix(P.charcoal, P.clay, .4));
  const C = basic
    ? { z: -.3125, wallW: 8.02, wallD: 5.48, eave: 3.38 }
    : { z: -row.d / 2 + .05 + (folk ? 6.0921 : 5.6364) / 2, wallW: row.w - .5, wallD: folk ? 5.6921 : 5.2364, eave: 3.68 };
  shell(M, C, basic);
  services(M, C, basic ? 1 : folk ? 3 : 2);
  if (basic || folk) portico(M, C, folk, row); else rotunda(M, C, row);
  // Exhibit vitrines occupy the otherwise bare side walls. Original rear glazing
  // remains the same opaque green, with the original 35 mm crossbars.
  for (const s of [-1, 1]) for (const dz of [-1.15, 1.15]) {
    window(M, s * (C.wallW / 2 + .018), 1.76, C.z + dz, s > 0 ? '+x' : '-x', true, .96, 1.3, folk);
  }
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}
