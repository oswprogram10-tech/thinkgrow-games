// Railway and airport facilities: preserve the original equipment coordinates and site pads.
// All four assets use exactly the same six procedural textures and the same print atlas.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

const M = { teal: 0, cream: 1, wood: 2, steel: 3, concrete: 4, print: 5, navy: 6, rubber: 7, butter: 8, mint: 9, clay: 10, ivory: 11 };
const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const TILES = {
  rack: [0, 0, 256, 64], shelf: [256, 0, 128, 64], crate: [384, 0, 128, 64],
  sand: [0, 64, 256, 64], dry: [256, 64, 128, 64], scale: [384, 64, 128, 64],
  display: [0, 128, 256, 128], keys: [256, 128, 128, 64], caution: [384, 128, 128, 64],
  sensor: [256, 192, 128, 64], lens: [384, 192, 128, 128],
  tread: [0, 256, 256, 128], dial: [256, 256, 128, 128],
  service: [384, 320, 128, 64], drain: [0, 384, 128, 64],
  tx: [128, 384, 64, 64], rx: [192, 384, 64, 64], approach: [256, 384, 256, 64],
  safe: [0, 448, 256, 64], vent: [256, 448, 128, 64],
  screw: [384, 448, 64, 64], endgrain: [448, 448, 64, 64],
};

async function atlas() {
  const tiles = [];
  const tile = (name, body, bg = C.ivory) => {
    const [x, y, w, h] = TILES[name];
    tiles.push(`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`);
  };
  const text = (x, y, value, size, color = C.navy, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${color}" ${extra}>${value}</text>`;
  const label = (name, title, sub) => {
    const [, , w, h] = TILES[name];
    tile(name, `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="6" fill="none" stroke="${C.teal}" stroke-width="3"/>${text(w / 2, 30, title, w > 128 ? 25 : 20)}${text(w / 2, 51, sub, 12)}`);
  };
  label('rack', '침목 정비 · 교체', '부품 보관대  /  A-01');
  label('shelf', '체결 부품', '정리 · 점검');
  label('crate', '침목 부품', 'PARTS  /  01');
  label('sand', '트램 모래 보급', '마른 모래  /  SAND-01');
  label('dry', '건조 유지', '사용 후 잠가요');
  label('scale', '화차 계근', 'WEIGH  /  01');
  label('sensor', '시정 관측', 'VISIBILITY');
  label('service', '점검 완료', '2026. 12  /  01');
  label('tx', '송신', 'TX · 01');
  label('rx', '수신', 'RX · 02');
  label('approach', '천천히 진입', 'WEIGHBRIDGE  /  5 km/h');
  label('safe', '안전 거리', '설비 주변을 비워 주세요');
  tile('display', `<rect x="6" y="6" width="244" height="116" rx="9" fill="none" stroke="${C.teal}" stroke-width="3"/>${text(128, 26, '계근 완료', 16, C.mint)}${text(114, 84, '24.60', 58, C.mint, 'font-weight="bold"')}${text(226, 83, 't', 25, C.mint)}<path d="M18 96H238" stroke="${C.teal}" stroke-width="2"/>${text(66, 114, '영점 0.00', 12, C.ivory)}${text(194, 114, '안정 ●', 12, C.mint)}`, C.navy);
  tile('keys', [0, 1, 2].map((i) => `<rect x="${7 + i * 41}" y="9" width="33" height="46" rx="6" fill="${[C.mint, C.butter, C.peach][i]}"/>${text(23 + i * 41, 37, ['영점', '저장', '인쇄'][i], 11)}`).join(''), C.cream);
  tile('caution', `<path d="M13 42L30 9L47 42Z" fill="${C.navy}"/>${text(30, 35, '!', 23, C.butter)}${text(87, 32, '주의', 23)}${text(83, 51, '천천히', 12)}`, C.butter);
  tile('lens', `<circle cx="64" cy="64" r="54" fill="${C.charcoal}"/><circle cx="64" cy="64" r="44" fill="${C.navy}"/><circle cx="64" cy="64" r="30" fill="${C.sky}"/><circle cx="64" cy="64" r="20" fill="${C.teal}"/><path d="M43 45L68 36M43 56L81 42" stroke="${C.ivory}" stroke-width="5" stroke-linecap="round"/><circle cx="68" cy="70" r="10" fill="${C.navy}"/>`, C.steel);
  let ticks = '';
  for (let i = 0; i < 11; i++) {
    const a = (-140 + i * 28) * Math.PI / 180;
    ticks += `<path d="M${64 + Math.sin(a) * 40} ${64 - Math.cos(a) * 40}L${64 + Math.sin(a) * 49} ${64 - Math.cos(a) * 49}" stroke="${C.navy}" stroke-width="3"/>`;
  }
  tile('dial', `<circle cx="64" cy="64" r="59" fill="${C.steel}"/><circle cx="64" cy="64" r="53" fill="${C.ivory}"/>${ticks}<path d="M64 65L88 37" stroke="${C.clay}" stroke-width="5"/><circle cx="64" cy="64" r="6" fill="${C.navy}"/>${text(64, 92, 'bar', 13)}`, C.cream);
  let diamonds = '';
  for (let y = 9; y < 128; y += 18) for (let x = 8; x < 256; x += 21) diamonds += `<path d="M${x} ${y}l6 -4M${x + 8} ${y + 6}l6 -4" stroke="${C.mint}" stroke-width="1.6" opacity=".47"/>`;
  tile('tread', diamonds, C.teal);
  tile('drain', Array.from({ length: 8 }, (_, i) => `<rect x="${8 + i * 15}" y="9" width="7" height="46" rx="3" fill="${C.charcoal}"/>`).join(''), C.steel);
  tile('vent', Array.from({ length: 5 }, (_, i) => `<rect x="10" y="${9 + i * 10}" width="108" height="5" rx="2" fill="${C.navy}"/>`).join(''), C.cream);
  tile('screw', `<circle cx="32" cy="32" r="27" fill="${C.steel}"/><path d="M17 32H47M32 17V47" stroke="${C.navy}" stroke-width="5"/>`, C.teal);
  tile('endgrain', [24, 19, 13, 7].map((r) => `<ellipse cx="30" cy="31" rx="${r}" ry="${r * .65}" fill="none" stroke="${hex(WOODS.walnut.base)}" stroke-width="1" opacity=".35"/>`).join(''), hex(WOODS.oak.base));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>${tiles.join('')}</svg>`, 512, 512);
}

function rb(mat, x, y, z, w, h, d, r = .012, seg = 1, res = 2) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg, res, uv: .65 });
}
function cy(mat, x, y, z, r, h, axis = 'y', seg = 12, bevel = 0) {
  return cylinder(mat, x, y, z, r, h, { axis, seg, bevel, res: 2, uv: .65 });
}
function print(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, tw, th] = TILES[name];
  p.uvs = p.uvs.map((q, i) => (i % 2 ? v + .6 + q * (th - 1.2) : u + .6 + q * (tw - 1.2)) / 512);
  return p;
}
function bolt(x, y, z, facing = '+z', r = .012) {
  const axis = facing === 'up' ? 'y' : facing.includes('x') ? 'x' : 'z';
  cy(M.steel, x, y, z, r, .008, axis, 6);
  const n = facing === 'up' ? [0, .0045, 0] : facing === '+x' ? [.0045, 0, 0] : facing === '-x' ? [-.0045, 0, 0] : facing === '-z' ? [0, 0, -.0045] : [0, 0, .0045];
  print('screw', x + n[0], y + n[1], z + n[2], r * 1.7, r * 1.7, facing);
}
function beam(mat, a, b, width, depth = width, radius = width * .3) {
  const delta = b.map((q, k) => q - a[k]);
  const length = Math.hypot(...delta);
  const p = rb(mat, 0, 0, 0, width, length, depth, radius);
  transform(p, { rotX: Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI });
  transform(p, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: a.map((q, k) => (q + b[k]) / 2) });
  return p;
}
function pipe(mat, a, b, r, seg = 12) {
  const d = b.map((q, k) => q - a[k]);
  const p = cy(mat, 0, 0, 0, r, Math.hypot(...d), 'y', seg, .004);
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: a.map((q, k) => (q + b[k]) / 2) });
  return p;
}
// A profile of [radius,y] pairs, including the inside return where a ring is hollow.
function lathe(mat, x, z, profile, seg = 32) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dy = next[1] - prev[1], dr = next[0] - prev[0], len = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, y, z + r * s); normals.push(c * dy / len, -dr / len, s * dy / len); uvs.push(i / seg, y / .65);
      if (j && i) { const k = j * (seg + 1) + i; indices.push(k - seg - 2, k, k - seg - 1, k - seg - 2, k - 1, k); }
    }
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p); return p;
}
function curvedPrint(name, x, y, z, radius, width, height) {
  const positions = [], normals = [], uvs = [], indices = [], n = 12;
  const [u, v, tw, th] = TILES[name];
  for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) {
    const a = (i / n - .5) * width / radius;
    positions.push(x + Math.sin(a) * radius, y + (j - .5) * height, z + Math.cos(a) * radius);
    normals.push(Math.sin(a), 0, Math.cos(a)); uvs.push((u + .6 + i / n * (tw - 1.2)) / 512, (v + .6 + (1 - j) * (th - 1.2)) / 512);
    if (j && i) { const k = j * (n + 1) + i; indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1); }
  }
  allParts().push({ material: M.print, positions, normals, uvs, indices, decal: true, box: { min: [x - width / 2, y - height / 2, z], max: [x + width / 2, y + height / 2, z + radius] } });
}

function site(row) {
  rb(M.concrete, 0, .04, 0, row.w, .08, row.d, .018, 1, .8);
  // Recessed-looking expansion joints, edge repairs, and a small drain remain on the original pad.
  for (const x of [-.03, 1.98]) box(M.cream, x, .0802, 0, .008, .0004, row.d - .06);
  box(M.cream, 0, .0802, .91, row.w - .06, .0004, .008);
  rb(M.steel, 2.08, .083, -1.14, .36, .006, .16, .009);
  print('drain', 2.08, .0868, -1.14, .34, .14, 'up');
}

function rack() {
  // Original: two full-depth uprights, three shelves, and nine ochre parts crates.
  for (const x of [-1.95, -.45]) {
    rb(M.teal, x, .9, -.45, .07, 1.8, .6, .013, 2, .5);
    for (const z of [-.7, -.2]) {
      rb(M.steel, x, .101, z, .15, .042, .14, .01);
      bolt(x + .052, .126, z, 'up', .015);
    }
    for (const y of [.185, .785, 1.385]) bolt(x, y, -.142, '+z');
  }
  for (const [tier, y] of [.185, .785, 1.385].entries()) {
    rb(M.cream, -1.2, y, -.45, 1.5, .07, .6, .014, 1, .5);
    rb(M.teal, -1.2, y - .02, -.139, 1.42, .033, .018, .006);
    print('shelf', -1.2, y - .018, -.1288, .27, .033);
    for (const [i, x] of [-1.62, -1.2, -.78].entries()) {
      const bottom = y + .045, cy = bottom + .17;
      rb(M.wood, x, cy, -.45, .35, .34, .42, .012);
      for (const z of [-.663, -.237]) {
        // Light board joints and inset carrying grips are also present on the back.
        for (const dx of [-.058, .058]) box(M.clay, x + dx, cy, z, .003, .31, .002);
        const face = z > -.45 ? '+z' : '-z';
        box(M.rubber, x, cy + .045, z, .113, .031, .004);
        rb(M.cream, x, cy + .043, z + (z > -.45 ? .004 : -.004), .083, .012, .009, .004);
        print('crate', x, cy - .082, z + (z > -.45 ? .004 : -.004), .18, .067, face);
      }
      for (const dx of [-.13, .13]) {
        for (const z of [-.664, -.236]) box(M.steel, x + dx, cy, z, .019, .335, .004);
        box(M.steel, x + dx, bottom + .342, -.45, .019, .004, .42);
        bolt(x + dx, cy + .125, -.231, '+z', .007);
        print('screw', x + dx, cy + .125, -.667, .012, .012, '-z');
      }
      print('endgrain', x + .176, cy, -.45, .28, .24, '+x');
      // Tiny colour tabs make the shelf contents easy to sort.
      box([M.butter, M.mint, M.clay][(i + tier) % 3], x + .145, cy - .12, -.232, .035, .035, .005);
    }
  }
  beam(M.steel, [-1.87, .25, -.762], [-.53, 1.7, -.762], .022, .012, .004);
  beam(M.teal, [-1.87, 1.7, -.776], [-.53, .25, -.776], .022, .012, .004);
  rb(M.teal, -1.2, 1.78, -.45, 1.43, .038, .03, .008);
  // Nameplate is on the outer side rather than covering the top row of crates.
  print('rack', -.412, 1.02, -.45, .5, .16, '+x');
  print('safe', -1.2, .0815, .15, 1.18, .2, 'up');
}

function sand() {
  cy(M.concrete, -.5, .06, 0, .78, .12, 'y', 32, .012);
  cy(M.cream, -.5, 1.17, 0, .7, 2.1, 'y', 32, .014);
  lathe(M.teal, -.5, 0, [[.69, 2.215], [.704, 2.23], [.68, 2.255], [.085, 2.605], [0, 2.64]], 32);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    beam(M.teal, [-.5 + .681 * Math.cos(a), 2.259, .681 * Math.sin(a)], [-.5 + .083 * Math.cos(a), 2.61, .083 * Math.sin(a)], .012, .014, .004);
  }
  for (const y of [.45, 1.1, 1.75]) {
    lathe(M.teal, -.5, 0, [[.702, y - .02], [.713, y - .02], [.721, y - .012], [.721, y + .012], [.713, y + .02], [.702, y + .02]], 32);
    for (const a of [.45, 1.57, 2.7, 3.9, 5.1]) {
      const x = -.5 + Math.cos(a) * .724, z = Math.sin(a) * .724;
      const p = cy(M.steel, 0, 0, 0, .012, .01, 'z', 6);
      transform(p, { rotY: (Math.PI / 2 - a) * 180 / Math.PI, move: [x, y, z] });
    }
  }
  for (const x of [-1.2, .2]) {
    rb(M.teal, x, .475, 0, .08, .75, .08, .014);
    rb(M.steel, x, .13, 0, .18, .034, .18, .012);
    bolt(x, .151, .057, 'up');
  }
  // Preserve the rightward rigid pipe and its downward, forward delivery leg.
  pipe(M.teal, [-.46, .6, 0], [.8, .6, 0], .06, 16);
  pipe(M.teal, [.8, .6, 0], [.8, .2, .5], .06, 16);
  for (const x of [.28, .66]) {
    cy(M.steel, x, .6, 0, .083, .04, 'x', 12, .005);
    for (const z of [-.06, .06]) bolt(x + .023, .6, z, '+x', .008);
  }
  rb(M.steel, .48, .665, 0, .05, .13, .05, .008);
  lathe(M.clay, .48, 0, [[.083, .725], [.1, .725], [.1, .745], [.083, .745], [.083, .725]], 20);
  for (const rotY of [0, 90]) transform(rb(M.clay, .48, .735, 0, .18, .014, .022, .005), { rotY, about: [.48, .735, 0] });
  const nozzle = cy(M.steel, 0, 0, 0, .075, .06, 'y', 16, .005);
  transform(nozzle, { rotX: 128.66, move: [.8, .2, .5] });
  curvedPrint('sand', -.5, 1.44, 0, .704, .78, .21);
  curvedPrint('dry', -.5, .91, 0, .705, .31, .16);
  const levelAt = [-.001, 1.415, .499];
  transform(rb(M.teal, ...levelAt, .096, .47, .022, .012), { rotY: 45, about: levelAt });
  const levelFace = [.009, 1.415, .509];
  transform(rb(M.navy, ...levelFace, .06, .43, .004, .004), { rotY: 45, about: levelFace });
  const levelFill = [.011, 1.313, .511];
  transform(box(M.butter, ...levelFill, .044, .214, .003), { rotY: 45, about: levelFill });
  for (let i = 0; i < 5; i++) {
    const at = [.014, 1.24 + i * .085, .514];
    transform(box(M.ivory, ...at, .02, .006, .002), { rotY: 45, about: at });
  }
  // A small inspection gauge, a bottom clean-out hatch, and a rear service cover.
  cy(M.steel, -.81, .9, .64, .09, .032, 'z', 20);
  print('dial', -.81, .9, .658, .157, .157);
  cy(M.teal, -.5, .265, .7, .1, .018, 'z', 20, .003);
  cy(M.steel, -.5, .265, .714, .074, .014, 'z', 16);
  for (const x of [-.57, -.43]) bolt(x, .265, .726, '+z', .009);
  rb(M.teal, -.5, .83, -.702, .32, .3, .024, .022);
  print('service', -.5, .85, -.716, .25, .12, '-z');
  for (const x of [-.632, -.368]) bolt(x, .72, -.72, '-z', .011);
  for (const y of [.76, .94]) rb(M.steel, -.654, y, -.72, .035, .046, .017, .006);
  rb(M.steel, -.371, .84, -.725, .025, .083, .021, .007);
  rb(M.navy, -.371, .84, -.738, .009, .026, .003, .002);
  print('caution', .39, .0815, .8, .38, .19, 'up');
}

function weighbridge() {
  // Original deck, seven sleepers, two longitudinal underbeams, and two cream rail heads.
  for (let i = 0; i < 7; i++) rb(M.wood, 0, .1, -1.1 + i * 2.2 / 6, 1.1, .08, .1, .01);
  for (const x of [-.38, .38]) rb(M.teal, x, .17, 0, .06, .1, 2.4, .012);
  rb(M.teal, 0, .175, 0, 2.4, .15, 2.1, .023, 2, .55);
  print('tread', 0, .2512, 0, 2.3, 2.0, 'up');
  box(M.navy, 0, .252, 0, 2.27, .0015, .008);
  for (const x of [-.8, .8]) {
    rb(M.steel, x, .268, 0, .12, .03, 2.0, .008);
    rb(M.cream, x, .295, 0, .1, .03, 2.0, .008);
    for (const z of [-.78, -.26, .26, .78]) {
      rb(M.navy, x, .258, z, .24, .012, .09, .004);
      for (const dx of [-.084, .084]) {
        box(M.steel, x + dx, .275, z, .034, .025, .046);
        bolt(x + dx, .29, z, 'up', .01);
      }
    }
  }
  for (const z of [-1.046, 1.046]) for (const x of [-1.05, 1.05]) {
    rb(M.butter, x, .181, z, .17, .065, .009, .006);
    for (const dx of [-.047, .047]) box(M.navy, x + dx, .181, z + Math.sign(z) * .006, .019, .059, .004);
  }
  rb(M.cream, .7, .275, 0, .25, .35, .6, .022);
  print('vent', .7, .34, .302, .18, .08);
  box(M.clay, .788, .33, .305, .024, .055, .012);
  print('service', .7, .453, -.08, .18, .09, 'up');
  pipe(M.rubber, [.81, .14, .22], [1.36, .14, .22], .012, 8);
  // Side console remains in the original +x position, with its screen facing +z.
  for (const x of [1.36, 1.84]) {
    rb(M.teal, x, .4, 0, .07, .64, .54, .012);
    rb(M.rubber, x, .096, 0, .105, .032, .57, .011);
    for (const z of [-.2, .2]) bolt(x + (x > 1.6 ? .042 : -.042), .18, z, x > 1.6 ? '+x' : '-x');
  }
  rb(M.cream, 1.6, .765, 0, .6, .09, .68, .018, 2);
  rb(M.teal, 1.6, 1.045, -.18, .75, .45, .08, .025, 2);
  print('display', 1.6, 1.035, -.1385, .636, .318);
  rb(M.steel, 1.6, .816, .105, .45, .012, .15, .009);
  print('keys', 1.6, .823, .105, .405, .126, 'up');
  rb(M.teal, 1.765, .843, .255, .174, .062, .135, .014);
  box(M.navy, 1.765, .875, .259, .126, .003, .012);
  rb(M.ivory, 1.765, .879, .296, .1, .007, .063, .003);
  print('service', 1.765, .8835, .296, .092, .05, 'up');
  cy(M.butter, 1.41, .819, .25, .038, .014, 'y', 16);
  cy(M.clay, 1.41, .833, .25, .027, .022, 'y', 16, .004);
  print('scale', 1.6, .765, .342, .31, .055);
  print('vent', 1.6, 1.04, -.222, .37, .16, '-z');
  for (const x of [1.27, 1.93]) for (const y of [.87, 1.22]) bolt(x, y, -.227, '-z');
  pipe(M.rubber, [1.6, .861, -.219], [1.6, .861, -.241], .009, 8);
  pipe(M.rubber, [1.6, .861, -.241], [1.6, .37, -.241], .009, 8);
  pipe(M.rubber, [1.6, .37, -.241], [1.84, .37, -.241], .009, 8);
  rb(M.steel, 1.83, .37, -.247, .024, .034, .015, .005);
  print('approach', 0, .0815, 1.31, 1.12, .17, 'up');
}

function visibility() {
  for (const [i, x] of [-1.1, 1.1].entries()) {
    rb(M.steel, x, .102, 0, .26, .044, .26, .014);
    for (const dx of [-.087, .087]) for (const z of [-.087, .087]) bolt(x + dx, .129, z, 'up', .014);
    rb(M.cream, x, .85, 0, .1, 1.5, .1, .012, 2, .45);
    rb(M.steel, x, .18, 0, .13, .07, .13, .013);
    rb(M.steel, x, 1.57, 0, .14, .06, .14, .01);
    rb(M.teal, x, 1.588, 0, .205, .043, .235, .012);
    bolt(x, 1.585, .124, '+z', .014);
    // Head dimensions and the top at 1.850 match the original exactly.
    rb(M.teal, x, 1.725, 0, .3, .25, .45, .022, 2);
    rb(M.navy, x, 1.715, .226, .243, .176, .008, .015);
    print('sensor', x, 1.733, .231, .218, .09);
    cy(M.mint, x - .077, 1.653, .233, .01, .007, 'z', 10);
    rb(M.cream, x + .038, 1.655, .233, .09, .018, .008, .004);
    rb(M.teal, x, 1.829, .038, .318, .033, .48, .012);
    // Transmitter and receiver look towards one another across the original baseline.
    const inner = i === 0 ? 1 : -1, facing = inner > 0 ? '+x' : '-x';
    cy(M.steel, x + inner * .114, 1.58, .025, .03, .033, 'x', 12);
    cy(M.butter, x + inner * .135, 1.58, .025, .025, .018, 'x', 12, .003);
    cy(M.steel, x + inner * .152, 1.716, -.017, .083, .02, 'x', 20, .003);
    cy(M.navy, x + inner * .166, 1.716, -.017, .067, .02, 'x', 20);
    print('lens', x + inner * .178, 1.716, -.017, .125, .125, facing);
    print(i === 0 ? 'tx' : 'rx', x, .92, .052, .073, .073);
    rb(M.butter, x, .285, .054, .092, .032, .008, .005);
    for (const dx of [-.101, .101]) print('screw', x + dx, 1.79, .232, .014, .014);
    // Rear access plate, catch, cable gland, and a clipped conduit down the mast.
    rb(M.cream, x, 1.714, -.228, .225, .157, .009, .012);
    print('service', x, 1.735, -.234, .19, .075, '-z');
    for (const dx of [-.091, .091]) bolt(x + dx, 1.66, -.239, '-z', .009);
    pipe(M.navy, [x, .17, -.071], [x, 1.61, -.071], .009, 8);
    for (const y of [.37, .79, 1.21]) rb(M.steel, x, y, -.058, .115, .018, .034, .004);
    rb(M.cream, x, .49, -.083, .147, .19, .071, .015);
    print('caution', x, .49, -.121, .112, .066, '-z');
  }
  // Flush cable route, with small service caps at each end.
  box(M.cream, 0, .081, -.35, 2.22, .002, .06);
  for (const x of [-1.1, 1.1]) {
    box(M.navy, x, .0822, -.207, .014, .002, .25);
    rb(M.steel, x, .084, -.35, .12, .008, .12, .008);
    bolt(x, .092, -.35, 'up', .012);
  }
  print('safe', 0, .0815, .54, 1.06, .2, 'up');
}

export default async function make(row) {
  site(row);
  const makers = { 'fac-mf-367-v1': rack, 'fac-mf-515-v1': sand, 'fac-mf-362-v1': weighbridge, 'fac-mf-400-v1': visibility };
  if (!makers[row.short]) throw new Error(`Unknown prp026 asset: ${row.short}`);
  makers[row.short]();
  return {
    materials: [
      { name: 'Teal powder coat', texture: 0 }, { name: 'Warm cream enamel', texture: 1 },
      { name: 'Oak crates and sleepers', texture: 2, color: rgb(PALETTE.butter) }, { name: 'Brushed fittings', texture: 3 },
      { name: 'Warm concrete', texture: 4 }, { name: 'Shared Korean labels and instrument faces', texture: 5 },
      { name: 'Navy recesses', color: rgb(PALETTE.navy) }, { name: 'Rubber seals', color: rgb(PALETTE.charcoal) },
      { name: 'Safety butter', color: rgb(PALETTE.butter) }, { name: 'Status mint', color: rgb(PALETTE.mint) },
      { name: 'Valve clay', color: rgb(PALETTE.clay) }, { name: 'Ivory markings', color: rgb(PALETTE.ivory) },
    ],
    textures: [
      await paintTexture(PALETTE.teal, { seed: 260, size: 128, chips: .985, under: PALETTE.steel }),
      await paintTexture(PALETTE.cream, { seed: 261, size: 128, chips: .994, under: PALETTE.sand }),
      await woodTexture('oak', { seed: 262, size: 128 }),
      await metalTexture(PALETTE.steel, { seed: 263, size: 128 }),
      await concreteTexture(PALETTE.sand, { seed: 264, size: 128 }),
      await atlas(),
    ],
    bake: { strength: .4, far: .24 },
  };
}
