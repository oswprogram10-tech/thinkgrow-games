// Healthcare cutaway rooms. Original floor plans and equipment centres are retained.
// All six assets use the same six deterministic textures, including one label atlas.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, fabricTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const M = { ivory: 0, teal: 1, fabric: 2, wood: 3, metal: 4, atlas: 5, cream: 6, navy: 7, rubber: 8, butter: 9, mint: 10, peach: 11 };
const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const R = (m, x, y, z, w, h, d, r = .012, detail = false) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: detail ? 10 : 1.2, uv: .8 });
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .7 });
const Y = (m, x, y, z, r, len, axis = 'y', seg = 12) => cylinder(m, x, y, z, r, len, { axis, seg, res: 5 });

function sticker(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col * 256 + 1 + p.uvs[i] * 254) / 512;
    p.uvs[i + 1] = (row * 64 + 1 + p.uvs[i + 1] * 62) / 512;
  }
  return p;
}

async function atlas() {
  const names = [
    ['뇌자도 검사실', '조용히 편안하게'], ['뇌파 장기검사실', '편안히 쉬어요'],
    ['보행 재활실', '한 걸음씩 천천히'], ['로봇 수술실', '깨끗하고 안전하게'],
    ['모유 수유 지원실', '아기와 함께 쉬어요'], ['방사선 치료실', '준비 상태 확인'],
  ];
  let content = '';
  const cell = (i, inner, bg = C.ivory) => {
    content += `<g transform="translate(${(i % 2) * 256},${Math.floor(i / 2) * 64})"><rect width="256" height="64" fill="${bg}"/>${inner}</g>`;
  };
  const text = (s, x, y, size = 20, fill = C.navy) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${fill}">${s}</text>`;
  names.forEach(([name, sub], i) => cell(i, `<rect x="4" y="4" width="248" height="56" rx="7" fill="none" stroke="${C.teal}" stroke-width="3"/>` + text(name, 13, 29, 24) + text(sub, 14, 49, 13)));
  cell(6, text('EEG  ·  01', 9, 17, 12, C.mint) + `<path d="M8 39H38l7-13 7 25 8-16 8 4h18l7-13 7 25 8-16 9 4h20l7-13 7 25 8-16 8 4h18l7-13 7 25 8-16 9 4h33" fill="none" stroke="${C.mint}" stroke-width="2"/>` + text('준비 완료', 185, 17, 11, C.ivory), C.navy);
  cell(7, text('준비 완료', 14, 22, 17, C.ivory) + `<rect x="13" y="33" width="140" height="5" rx="2" fill="${C.mint}"/><circle cx="178" cy="42" r="8" fill="${C.butter}"/><circle cx="205" cy="42" r="8" fill="${C.mint}"/><circle cx="232" cy="42" r="8" fill="${C.peach}"/>`, C.navy);
  cell(8, `<path d="M14 50L36 11l23 39Z" fill="${C.butter}" stroke="${C.navy}" stroke-width="2"/>` + text('!', 32, 44, 27) + text('안전 확인', 77, 29, 24) + text('출입 전 확인해요', 77, 49, 13));
  cell(9, `<rect x="16" y="24" width="29" height="29" rx="6" fill="${C.mint}"/><path d="M26 23V12h23v6H36v6" fill="none" stroke="${C.teal}" stroke-width="5"/>` + text('손 소독', 75, 31, 25) + text('깨끗한 손으로', 76, 49, 13));
  cell(10, text('사용 후 정리', 18, 30, 25) + text('고맙습니다', 20, 49, 14) + `<path d="M209 17v28m-14-14h28" stroke="${C.teal}" stroke-width="7"/>`);
  cell(11, text('관찰 기록', 14, 19, 14) + `<path d="M14 29h225M14 39h225M14 49h225M85 25v30M172 25v30" stroke="${C.teal}" stroke-width="2"/><path d="M25 34l5 5 9-11m62 18l5 5 9-11m72-6l5 5 9-11" fill="none" stroke="${C.navy}" stroke-width="2"/>`);
  cell(12, `<circle cx="34" cy="31" r="19" fill="${C.mint}"/><path d="M23 31l8 8 15-17" fill="none" stroke="${C.teal}" stroke-width="5"/>` + text('준비 완료', 76, 37, 25));
  cell(13, text('모유 보관', 18, 29, 23) + text('이름  /  날짜', 20, 50, 14) + `<rect x="204" y="20" width="28" height="33" rx="6" fill="${C.mint}"/><rect x="209" y="11" width="18" height="10" rx="3" fill="${C.teal}"/>`);
  cell(14, text('천천히 걸어요', 17, 31, 24) + text('발을 한 칸씩 놓아요', 18, 50, 13) + `<path d="M223 22v25m-8-12 8 12 8-12" fill="none" stroke="${C.teal}" stroke-width="4"/>`);
  cell(15, text('점검 완료', 12, 23, 19) + text('CARE  ·  003', 12, 46, 15) + `<path d="M155 12v39m6-39v39m8-39v39m4-39v39m9-39v39m11-39v39m4-39v39m7-39v39m12-39v39m5-39v39m8-39v39m10-39v39" stroke="${C.navy}" stroke-width="2"/>`);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${content}</svg>`, 512, 512);
}

// A round-headed fastener with an actual recessed slot, inexpensive at this scale.
function screw(x, y, z, facing = '+z') {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  Y(M.metal, x, y, z, .013, .008, axis, 8);
  if (axis === 'z') B(M.navy, x, y, z + (facing === '+z' ? .0045 : -.0045), .014, .003, .001);
  else B(M.navy, x + (facing === '+x' ? .0045 : -.0045), y, z, .001, .003, .014);
}

function rod(m, a, b, radius = .017, seg = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), p = Y(m, 0, 0, 0, radius, length, 'y', seg);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI, rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  // The native transform applies X before Z; the angles above align its Y axis exactly.
  return p;
}

function room(row, sign, options = {}) {
  const { width = row.w, depth = row.d, cx = 0, cz = 0, signX = -.95 } = options;
  const back = cz - depth / 2;
  R(M.cream, cx, .05, cz, width, .1, depth, .018);
  R(M.cream, cx, .875, back + .05, width, 1.55, .1, .016);
  R(M.cream, cx - width / 2 + .05, .875, cz, .1, 1.55, depth, .016);
  R(M.cream, cx + width / 2 - .05, .875, back + depth / 4, .1, 1.55, depth / 2, .016);
  // Washable skirting and narrow wall protection strips follow the same three walls.
  R(M.teal, cx, .16, back + .104, width - .2, .10, .018, .006, true);
  R(M.teal, cx - width / 2 + .104, .16, cz, .018, .10, depth - .2, .006, true);
  R(M.teal, cx + width / 2 - .104, .16, back + depth / 4, .018, .10, depth / 2 - .1, .006, true);
  B(M.mint, cx, .79, back + .102, width - .2, .045, .008);
  B(M.mint, cx - width / 2 + .102, .79, cz, .008, .045, depth - .2);
  sticker(sign, signX, 1.36, back + .104, 1.02, .255);
  // Front-facing wall sanitizer, with pump and a small instruction plate.
  const sx = cx - width / 2 + .28;
  R(M.ivory, sx, .94, back + .16, .12, .20, .10, .022, true);
  B(M.teal, sx, .96, back + .214, .035, .08, .008);
  R(M.teal, sx, 1.055, back + .18, .09, .025, .08, .006, true);
  sticker(9, sx, 1.14, back + .106, .35, .0875);
  // Fine joints, rather than a busy tile texture, keep the warm floor legible.
  for (let i = 1; i < 4; i++) B(M.ivory, cx - width / 2 + width * i / 4, .1005, cz, .006, .001, depth - .12);
  for (let i = 1; i < 3; i++) B(M.ivory, cx, .1005, back + depth * i / 3, width - .12, .001, .006);
  return { back };
}

function chair(x, z, upholstered = false) {
  R(M.teal, x, .51, z, .6, .12, .6, .035, true);
  R(upholstered ? M.fabric : M.ivory, x, .584, z + .015, .55, .045, .53, .022, true);
  R(M.ivory, x, .91, z - .26, .6, .70, .10, .028, true);
  if (upholstered) R(M.fabric, x, .94, z - .198, .53, .54, .035, .017, true);
  for (const side of [-1, 1]) {
    R(M.teal, x + side * .24, .295, z, .045, .35, .5, .01, true);
    for (const zz of [-.20, .20]) R(M.rubber, x + side * .24, .115, z + zz, .055, .03, .065, .008, true);
    screw(x + side * .24, .92, z - .201);
  }
  if (upholstered) {
    R(M.peach, x + .10, .72, z - .10, .28, .18, .19, .045, true);
    for (const side of [-1, 1]) {
      R(M.teal, x + side * .31, .69, z, .045, .045, .46, .017, true);
      R(M.teal, x + side * .31, .62, z + .16, .035, .13, .035, .008, true);
    }
  }
}

function bed(z = .2, x = 0, rails = true) {
  R(M.teal, x, .45, z, .75, .18, 1.45, .024, true);
  R(M.fabric, x, .562, z, .698, .026, 1.34, .012, true);
  R(M.ivory, x, .622, z, .68, .10, 1.32, .034, true);
  R(M.cream, x, .725, z - .43, .56, .11, .32, .045, true);
  R(M.fabric, x, .695, z + .34, .67, .048, .48, .022, true);
  B(M.ivory, x, .721, z + .22, .63, .003, .014);
  B(M.ivory, x, .721, z + .24, .63, .003, .004);
  B(M.fabric, x, .622, z + .661, .60, .004, .003);
  B(M.fabric, x, .72, z - .268, .44, .003, .003);
  for (const xx of [-.30, .30]) for (const zz of [-.60, .60]) {
    R(M.teal, x + xx, .28, z + zz, .05, .22, .05, .009, true);
    R(M.metal, x + xx, .18, z + zz, .038, .08, .032, .007, true);
    Y(M.rubber, x + xx, .15, z + zz, .05, .042, 'x', 8);
    Y(M.metal, x + xx + .024, .15, z + zz, .018, .006, 'x', 8);
  }
  if (rails) for (const side of [-1, 1]) {
    rod(M.metal, [x + side * .39, .77, z - .30], [x + side * .39, .77, z + .30], .016);
    for (const zz of [-.30, .30]) rod(M.metal, [x + side * .39, .56, z + zz], [x + side * .39, .77, z + zz], .014);
  }
  R(M.navy, x, .43, z + .737, .25, .15, .022, .008, true);
  sticker(11, x, .43, z + .750, .225, .12);
  screw(x - .29, .45, z + .73);
  screw(x + .29, .45, z + .73);
}

function vents(x, y, z, width = .22, count = 4) {
  for (let i = 0; i < count; i++) B(M.navy, x, y + (i - (count - 1) / 2) * .026, z, width, .009, .003);
}

function cabinet(x, z) {
  R(M.teal, x, .78, z, .40, 1.40, .40, .026, true);
  R(M.ivory, x, .97, z + .207, .35, .89, .028, .012, true);
  sticker(6, x, 1.28, z + .225, .30, .13);
  sticker(7, x, 1.08, z + .225, .30, .085);
  R(M.metal, x + .115, .80, z + .24, .022, .14, .025, .008, true);
  vents(x, .66, z + .225, .23);
  R(M.ivory, x, .40, z + .209, .35, .19, .03, .009, true);
  R(M.metal, x, .42, z + .237, .14, .018, .024, .006, true);
  sticker(15, x, .21, z + .202, .28, .07);
  for (const side of [-1, 1]) screw(x + side * .14, 1.45, z + .205);
  R(M.ivory, x + .205, .93, z, .018, .58, .31, .008, true);
  sticker(15, x + .216, 1.09, z, .245, .061, '+x');
  for (let i = 0; i < 4; i++) B(M.navy, x + .216, .79 + i * .032, z, .002, .009, .20);
}

function lathe(m, cx, cz, profile, seg = 20) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [] };
  for (let i = 0; i < profile.length; i++) {
    const [y, r] = profile[i], lo = profile[Math.max(0, i - 1)], hi = profile[Math.min(profile.length - 1, i + 1)];
    const dy = hi[0] - lo[0], dr = hi[1] - lo[1], len = Math.hypot(dy, dr) || 1;
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      p.positions.push(cx + r * c, y, cz + r * s);
      p.normals.push(c * dy / len, -dr / len, s * dy / len);
      p.uvs.push(j / seg, i / (profile.length - 1));
    }
  }
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < seg; j++) {
    const k = i * (seg + 1) + j;
    p.indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push(p);
  updateBounds(p);
  return p;
}

function meg(row) {
  room(row, 0, { signX: -.94 });
  chair(0, 0);
  // Original mint privacy divider, still to the patient's right.
  R(M.teal, .72, .825, -.69, .09, 1.45, 1.35, .022);
  R(M.fabric, .665, .88, -.69, .018, 1.15, 1.16, .008, true);
  R(M.fabric, .775, .88, -.69, .018, 1.15, 1.16, .008, true);
  for (const zz of [-1.24, -.14]) {
    R(M.metal, .72, .15, zz, .28, .08, .10, .018, true);
    screw(.659, .32, zz, '-x');
  }
  sticker(12, .664, 1.28, -.50, .25, .075, '-x');
  // Rounded sensor helmet above the original chair, with its teal lower collar.
  lathe(M.ivory, 0, -.1, [[1.39, .43], [1.57, .45], [1.73, .37], [1.87, .24], [1.95, 0]], 20);
  lathe(M.teal, 0, -.1, [[1.719, .377], [1.730, .371]], 20);
  lathe(M.teal, 0, -.1, [[1.16, .19], [1.24, .34], [1.38, .435], [1.42, .435]], 20);
  lathe(M.fabric, 0, -.1, [[1.15, .19], [1.18, .23], [1.23, .26]], 16);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const p = R(M.metal, Math.sin(a) * .425, 1.46, -.1 + Math.cos(a) * .425, .055, .085, .018, .007, true);
    transform(p, { rotY: a * 180 / Math.PI, about: [Math.sin(a) * .425, 1.46, -.1 + Math.cos(a) * .425] });
  }
  R(M.ivory, 0, 1.10, -.47, .16, .45, .11, .022, true);
  R(M.teal, 0, .89, -.46, .28, .08, .18, .018, true);
  R(M.ivory, 0, 1.60, .345, .21, .072, .025, .01, true);
  sticker(15, 0, 1.60, .359, .195, .049);
  R(M.teal, 1.296, .113, .30, .55, .024, .65, .02, true);
  B(M.mint, 1.296, .126, .30, .40, .002, .48);
  sticker(10, 1.296, .128, .30, .34, .085, 'up');
}

function eeg(row) {
  room(row, 1, { signX: -.83 });
  bed(.2);
  cabinet(1, -.5);
  // Three fine electrode leads keep the original diagonal route from the cabinet.
  for (let i = 0; i < 3; i++) {
    const x = -.18 + i * .16;
    rod(M.teal, [1.02, 1.43, -.50 + i * .025], [.63, 1.48 - i * .05, -.49], .009, 6);
    rod(M.teal, [.63, 1.48 - i * .05, -.49], [x, .80, -.28 + i * .035], .009, 6);
    Y(M.mint, x, .79, -.28 + i * .035, .025, .02, 'y', 8);
  }
  R(M.navy, -.47, .58, .53, .10, .16, .035, .01, true);
  sticker(7, -.47, .58, .55, .08, .13);
  rod(M.navy, [-.47, .49, .53], [-.40, .41, .40], .008, 6);
}

function rehab(row) {
  room(row, 2, { width: 3.6, depth: 3, cz: -.18, signX: .97 });
  const posts = [-1.47, .03];
  for (const x of posts) for (const z of [-1.26, -.06]) {
    R(M.teal, x, 1.05, z, .09, 2.1, .09, .016);
    R(M.metal, x, .17, z, .15, .10, .15, .012, true);
    screw(x, .27, z + .052);
  }
  R(M.ivory, -.72, 2.16, -.66, 1.65, .12, 1.35, .035);
  R(M.teal, -.72, 2.085, -.66, 1.39, .025, 1.11, .012, true);
  sticker(14, -.72, 2.16, .018, 1.18, .083);
  R(M.teal, -.72, .80, -.66, .9, .4, .6, .045, true);
  R(M.fabric, -.72, 1.015, -.66, .81, .05, .53, .022, true);
  for (const z of [-1.26, -.06]) {
    rod(M.metal, [-1.46, .20, z], [.02, 1.95, z], .023, 8);
    rod(M.metal, [.02, .20, z], [-1.46, 1.95, z], .023, 8);
  }
  // Suspension belts and upholstered supports make the existing hoist readable.
  for (const side of [-1, 1]) {
    B(M.navy, -.72 + side * .26, 1.57, -.66, .06, .95, .035);
    R(M.fabric, -.72 + side * .28, 1.10, -.66, .13, .17, .32, .025, true);
    R(M.metal, -.72 + side * .26, 1.38, -.637, .085, .085, .018, .009, true);
  }
  machine(.828, -.72);
  // Original long rails and all seven warm wooden cross-treads.
  for (const x of [-.38, .38]) {
    R(M.teal, x, .17, .48, .06, .10, 2.4, .015);
    B(M.metal, x, .223, .48, .022, .006, 2.32);
    R(M.rubber, x, .06, 1.48, .095, .12, .12, .012, true);
  }
  for (let i = 0; i < 7; i++) {
    const z = -.62 + i * 2.2 / 6;
    R(M.wood, 0, .12, z, 1.1, .04, .10, .012, true);
    for (const x of [-.44, .44]) B(M.navy, x, .141, z, .025, .002, .025);
  }
  R(M.ivory, .70, .275, .48, .25, .35, .6, .028, true);
  R(M.rubber, .70, .459, .48, .20, .025, .49, .012, true);
  for (const z of [.34, .42, .50, .58, .66]) B(M.metal, .70, .473, z, .17, .003, .009);
  sticker(14, 0, .145, 1.18, .62, .15, 'up');
}

// This stepped equipment base appears in both originals; its shape and orientation stay shared.
function machine(x, z) {
  R(M.teal, x, .20, z, 1.4, .4, 1.1, .035, true);
  R(M.ivory, x - .45, .95, z, .30, 1.1, .80, .028, true);
  R(M.cream, x + .30, .725, z, .70, .65, .65, .035, true);
  Y(M.teal, x + .30, .80, z + .35, .22, .06, 'z', 20);
  Y(M.mint, x + .30, .80, z + .386, .155, .018, 'z', 20);
  Y(M.ivory, x + .30, .80, z + .399, .125, .009, 'z', 16);
  Y(M.metal, x + .30, .80, z + .408, .033, .014, 'z', 8);
  sticker(7, x - .45, 1.22, z + .409, .235, .12);
  sticker(15, x - .45, .63, z + .409, .235, .059);
  vents(x + .30, .52, z + .33, .34, 3);
  for (const xx of [-.59, .59]) screw(x + xx, .27, z + .555);
  B(M.mint, x, .14, z + .553, 1.15, .018, .006);
  B(M.teal, x - .45, .91, z + .407, .245, .006, .003);
  B(M.teal, x - .45, .79, z + .407, .245, .006, .003);
  R(M.metal, x - .35, .86, z + .423, .018, .09, .025, .006, true);
}

function consoleDesk(x, z, milk = false) {
  const width = milk ? 1.5 : .8;
  R(M.ivory, x, .765, z, width, .09, .68, .025, true);
  for (const side of [-1, 1]) {
    R(M.teal, x + side * width * .40, .36, z, .07, .72, .54, .012, true);
    R(M.rubber, x + side * width * .40, .115, z, .09, .03, .56, .008, true);
  }
  R(M.teal, x, milk ? 1.12 : 1.045, z - (milk ? .25 : .18), milk ? .70 : .75, milk ? .60 : .45, .06, .019, true);
  if (!milk) {
    sticker(6, x, 1.045, z - .144, .63, .32);
    R(M.navy, x, .825, z + .08, .47, .028, .17, .008, true);
    for (let i = 0; i < 5; i++) B(M.metal, x - .17 + i * .085, .841, z + .08, .055, .003, .08);
    Y(M.peach, x + .29, .83, z + .10, .033, .026, 'y', 8);
  } else {
    sticker(13, x, 1.20, z - .214, .57, .15);
    sticker(10, x, .99, z - .214, .53, .13);
  }
}

function surgery(row) {
  room(row, 3, { signX: -1.41 });
  bed(0, 0, false);
  consoleDesk(-1.6, 1);
  const arms = [
    [[-1, .45, -.7], [-1.2, 1.35, -.7], [-.25, 1.75, -.35], [-.2, .95, -.14]],
    [[1, .45, -.7], [1.2, 1.35, -.7], [.25, 1.75, -.35], [.2, .95, -.14]],
    [[.9, .45, .7], [1.08, 1.35, .7], [.225, 1.75, .35], [.18, .95, .14]],
  ];
  for (let i = 0; i < arms.length; i++) {
    const pts = arms[i], [x, , z] = pts[0];
    pts[2][1] = row.h - .10;
    Y(M.teal, x, .275, z, .23, .35, 'y', 16);
    Y(M.navy, x, .125, z, .225, .045, 'y', 16);
    Y(M.metal, x, .45, z, .17, .035, 'y', 12);
    sticker(15, x, .27, z + .232, .25, .063);
    for (let j = 0; j < 3; j++) rod(M.ivory, pts[j], pts[j + 1], j === 2 ? .050 : .067, 12);
    for (let j = 0; j < 2; j++) {
      const a = pts[j], b = pts[j + 1];
      const at = t => a.map((v, k) => v + (b[k] - v) * t);
      rod(M.teal, at(.14), at(.21), .073, 10);
    }
    for (let j = 1; j < 3; j++) {
      const [jx, jy, jz] = pts[j];
      Y(M.teal, jx, jy, jz, .10, .15, 'z', 12);
      Y(M.metal, jx, jy, jz + .08, .060, .018, 'z', 12);
      screw(jx, jy, jz + .094);
      Y(M.teal, jx, jy, jz - .081, .061, .018, 'z', 10);
    }
    const tip = pts[3];
    Y(M.teal, ...tip, .066, .10, 'y', 10);
    rod(M.metal, [tip[0], tip[1] - .05, tip[2]], [tip[0], .83, tip[2]], .012, 8);
    // Short external cable follows each original elbow, with a soft teal cuff.
    rod(M.navy, [pts[0][0] + .09, .49, z], [pts[1][0] + .09, 1.28, z], .012, 6);
    Y(M.mint, x, .47, z, .08, .035, 'y', 10);
  }
  sticker(8, .95, 1.34, -1.895, .69, .173);
}

function milk(row) {
  room(row, 4, { signX: .78 });
  chair(-.72, -.48, true);
  consoleDesk(.828, -.54, true);
  machine(0, .66);
  for (let i = 0; i < 3; i++) {
    const x = .378 + i * .45;
    // Preserve all three mint containers on the rear worktop.
    Y(M.mint, x, .935, -.54, .09, .23, 'y', 12);
    Y(M.teal, x, 1.055, -.54, .093, .025, 'y', 12);
    sticker(13, x, .94, -.447, .128, .065);
    for (let j = 0; j < 3; j++) B(M.ivory, x + .049, .90 + j * .035, -.45, .025, .004, .003);
  }
  R(M.ivory, 1.22, .85, -.33, .32, .06, .18, .016, true);
  B(M.mint, 1.22, .883, -.33, .27, .004, .13);
  sticker(13, .30, 1.066, .66, .45, .1125, 'up');
}

function radiation(row) {
  room(row, 5, { width: 3.6, cx: -.0625, signX: .86 });
  bed(.3, -.0625);
  R(M.ivory, -1.0625, 1, -.5, .45, 1.8, .55, .035);
  R(M.teal, -.3625, 1.75, -.5, 1.2, .30, .40, .038, true);
  R(M.ivory, .1875, 1.40, -.5, .40, .40, .40, .035, true);
  R(M.fabric, .1875, 1.176, -.5, .28, .045, .28, .014, true);
  Y(M.metal, -.806, 1.64, -.5, .115, .055, 'x', 16);
  Y(M.teal, -.773, 1.64, -.5, .071, .018, 'x', 12);
  sticker(7, -1.0625, 1.21, -.219, .32, .125);
  sticker(8, -1.0625, .93, -.219, .32, .125);
  vents(-1.0625, .48, -.219, .29, 5);
  for (const x of [-1.20, -.93]) screw(x, 1.80, -.219);
  sticker(15, -.40, 1.75, -.293, .49, .1225);
  // Original massive shield wall at the right, now with panel joints and an access pull.
  R(M.cream, 1.6375, .9, 0, .45, 1.6, 2, .025);
  B(M.ivory, 1.409, .90, 0, .008, 1.43, .012);
  B(M.teal, 1.407, .22, 0, .012, .12, 1.82);
  R(M.metal, 1.394, .85, .62, .03, .28, .035, .01, true);
  sticker(8, 1.402, 1.30, .42, .68, .17, '-x');
  sticker(12, 1.6375, 1.22, 1.003, .33, .10);
  B(M.butter, .1875, .105, -.5, .012, .003, .70);
  B(M.butter, -.0625, .105, .68, .65, .003, .012);
}

function updateBounds(p) {
  p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
    p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
  }
}

function exactCatalogBounds(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solid.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solid.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], centre = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  const scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      let nlen = 0;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        nlen += p.normals[i + k] ** 2;
      }
      nlen = Math.sqrt(nlen) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= nlen;
    }
    updateBounds(p);
  }
}

export default async function make(row) {
  const model = { 'fac-mf-440-v1': meg, 'fac-mf-441-v1': eeg, 'fac-mf-243-v1': rehab, 'fac-mf-434-v1': surgery, 'fac-mf-214-v1': milk, 'fac-mf-194-v1': radiation }[row.short];
  if (!model) throw new Error('Unknown prp003 model: ' + row.short);
  model(row);
  exactCatalogBounds(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds 10000`);
  return {
    materials: [
      { name: 'Ivory enamel', texture: 0 }, { name: 'Teal powder coat', texture: 1, color: P.navy.map((v, i) => v / P.teal[i]).concat(1) },
      { name: 'Mint upholstery', texture: 2 }, { name: 'Oak rehabilitation treads', texture: 3 },
      { name: 'Brushed steel', texture: 4 }, { name: 'Shared Korean healthcare atlas', texture: 5 },
      { name: 'Warm washable floor', texture: 0, color: P.cream.map((v, i) => v / P.ivory[i]).concat(1) },
      { name: 'Navy instrumentation', color: rgb(P.navy) }, { name: 'Rubber', color: rgb(P.charcoal) },
      { name: 'Butter safety marking', color: rgb(P.butter) }, { name: 'Mint details', texture: 0, color: rgb(P.mint) },
      { name: 'Peach support cushion', texture: 0, color: rgb(P.peach) },
    ],
    textures: [
      await paintTexture(P.ivory, { size: 128, chips: .999, seed: 303 }),
      await paintTexture(P.teal, { size: 128, chips: .993, under: P.mint, seed: 304 }),
      await fabricTexture(P.mint, { size: 128, seed: 305 }),
      await woodTexture('oak', { size: 128, seed: 306, marks: false }),
      await metalTexture(P.steel, { size: 128, seed: 307 }), await atlas(),
    ],
    bake: { rays: 40, far: .26, strength: .38 },
  };
}
