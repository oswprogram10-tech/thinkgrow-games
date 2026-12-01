// Marine training equipment. Dimensions, silhouettes and +z fronts follow the library originals.
// All six assets share the same five material textures and one Korean equipment-label atlas.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { deck: 0, teal: 1, cream: 2, gold: 3, steel: 4, rubber: 5, navy: 6, mint: 7, peach: 8, sky: 9, ink: 10 };
const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const rects = {};

const tiles = [
  ['fender', '공기식 방현재', '거치대 · MF-524'],
  ['davit', '구명정 진수훈련', '데빗 · MF-528'],
  ['dock', '레이저 접안 보조', '거리 확인 · MF-522'],
  ['tower', '비상탈출 훈련', '천천히 한 명씩'],
  ['room', '손상제어 훈련', '격실 · MF-530'],
  ['comms', '육상 통신 접속함', '통신 전용 · MF-525'],
  ['pressure', '공기압 0.05 MPa', '밸브를 확인해요'],
  ['hoist', '상승 ↑   하강 ↓', '체결 후 작동'],
  ['climb', '안전고리 체결', '발판을 확인해요'],
  ['drain', '배수 밸브', '훈련 후 잠가요'],
  ['connect', '전원 확인', '연결 후 잠가요'],
  ['safe', '안전 거리 유지', '훈련 중 접근 금지'],
  ['left', '', ''], ['right', '', ''], ['speed', '', ''], ['ports', '', ''],
  ['checked', '점검 완료  ✓', '2026. 10'], ['order', '훈련 순서', '① 확인 ② 체결 ③ 시작'],
  ['gauge', '', ''], ['hazard', '', ''], ['bayA', '격실 A', '누수 보수 연습'], ['bayB', '격실 B', '배수 밸브 연습'],
  ['reel', '통신 케이블', '사용 후 감아 주세요'], ['rated', '허용하중 500 kg', '2인 훈련용'],
  ['service', '정기 점검', '볼트 · 케이블 · 밸브'], ['laser', '레이저 주의', '눈을 가까이 대지 마세요'],
  ['step', '01  →  02  →  03', '안전하게 이동해요'], ['training', '해양 안전 교실', '체험 · 훈련 장비'],
  ['hatch', '탈출구 ↑', '미끄럼 주의'], ['power', '통신 연결  ●', 'VHF · LAN · 전화'],
  ['patch', '보수 패치', '체결 상태 확인'], ['earth', '접지', '연결 확인  ✓'],
];

async function equipmentAtlas() {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  tiles.forEach(([key, a, b], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    rects[key] = [x, y, 128, 64];
    svg += `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="60" rx="5" fill="${C.ivory}" stroke="${C.teal}" stroke-width="2"/><path d="M8 9H120" stroke="${C.brass}" stroke-width="4"/>`;
    if (a) svg += `<text x="64" y="31" font-family="WenQuanYi Zen Hei" font-size="14" font-weight="bold" text-anchor="middle" fill="${C.navy}">${a}</text><text x="64" y="49" font-family="WenQuanYi Zen Hei" font-size="10" text-anchor="middle" fill="${C.navy}">${b}</text>`;
    if (key === 'left' || key === 'right') {
      svg += `<rect x="5" y="5" width="118" height="54" rx="4" fill="${C.navy}"/><text x="12" y="20" font-family="WenQuanYi Zen Hei" font-size="11" fill="${C.ivory}">${key === 'left' ? '좌현' : '우현'}  DISTANCE</text><text x="64" y="45" font-family="monospace" font-size="26" font-weight="bold" text-anchor="middle" fill="${C.mint}">${key === 'left' ? '12.8' : '12.6'}<tspan font-size="12"> m</tspan></text><path d="M12 53H116" stroke="${C.teal}" stroke-width="2"/>`;
    } else if (key === 'speed') {
      svg += `<rect x="5" y="5" width="118" height="54" rx="4" fill="${C.navy}"/><text x="64" y="19" font-family="WenQuanYi Zen Hei" font-size="11" text-anchor="middle" fill="${C.ivory}">접안 속도 · 양호</text><text x="64" y="44" font-family="monospace" font-size="24" text-anchor="middle" fill="${C.mint}">0.2 m/s</text><path d="M16 52H112" stroke="${C.brass}" stroke-width="3"/>`;
    } else if (key === 'ports') {
      svg += `<text x="64" y="23" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${C.navy}">VHF   LAN   전화</text>`;
      for (const px of [26, 64, 102]) svg += `<rect x="${px - 12}" y="31" width="24" height="18" rx="3" fill="${C.navy}"/><path d="M${px - 6} 36H${px + 6}M${px - 6} 41H${px + 6}" stroke="${C.brass}" stroke-width="2"/>`;
    } else if (key === 'gauge') {
      svg += `<circle cx="64" cy="32" r="27" fill="${C.ivory}" stroke="${C.steel}" stroke-width="4"/><path d="M44 43A23 23 0 1 1 85 43" fill="none" stroke="${C.teal}" stroke-width="4"/>`;
      for (let j = 0; j < 9; j++) {
        const a = (-220 + j * 32) * Math.PI / 180;
        svg += `<path d="M${64 + 19 * Math.cos(a)} ${32 + 19 * Math.sin(a)}L${64 + 23 * Math.cos(a)} ${32 + 23 * Math.sin(a)}" stroke="${C.navy}" stroke-width="1.4"/>`;
      }
      svg += `<path d="M64 32L77 17" stroke="${C.clay}" stroke-width="3"/><circle cx="64" cy="32" r="3" fill="${C.navy}"/><text x="64" y="48" font-family="sans-serif" font-size="6" text-anchor="middle" fill="${C.navy}">MPa</text>`;
      rects.gauge = [x + 32, y, 64, 64];
    } else if (key === 'hazard') {
      svg += `<rect x="2" y="2" width="124" height="60" fill="${C.brass}"/>`;
      for (let px = -40; px < 170; px += 28) svg += `<path d="M${px} 2h14l-34 60h-14Z" fill="${C.charcoal}"/>`;
    }
    svg += '</g>';
  });
  return drawing(svg + '</svg>', 512, 512);
}

function B(m, x, y, z, w, h, d, r = .012, options = {}) {
  return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1.2, uv: .65, ...options });
}
function Q(m, x, y, z, w, h, d) { return box(m, x, y, z, w, h, d); }
function cy(m, x, y, z, r, length, axis = 'y', seg = 10, bevel = 0) {
  return cylinder(m, x, y, z, r, length, { axis, seg, bevel, res: 3, uv: .5 });
}
function rod(m, a, b, radius = .02, seg = 8) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]), length = Math.hypot(dx, dy, dz);
  return transform(cy(m, 0, 0, 0, radius, length, 'y', seg), {
    rotX: Math.asin(dz / length) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}
function label(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.ink, x, y, z, w, h, facing), [sx, sy, sw, sh] = rects[key];
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? sy : sx) + .6 + v * ((i % 2 ? sh : sw) - 1.2)) / 512);
  return p;
}

// A hollow, bevelled annulus. The originals' fender and cable coil both have a real open centre.
function ring(m, x, y, z, outer, inner, depth, seg = 28, bevel = .015) {
  const half = depth / 2, b = Math.min(bevel, (outer - inner) * .4, half * .7);
  const profile = [[inner + b, -half], [outer - b, -half], [outer, -half + b], [outer, half - b], [outer - b, half], [inner + b, half], [inner, half - b], [inner, -half + b]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const a = profile[j], q = profile[(j + 1) % profile.length], dr = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dr, dz), base = positions.length / 3;
    for (const [r, zz] of [a, q]) for (let i = 0; i <= seg; i++) {
      const theta = i * Math.PI * 2 / seg, c = Math.cos(theta), s = Math.sin(theta);
      positions.push(x + r * c, y + r * s, z + zz);
      normals.push(c * dz / len, s * dz / len, -dr / len);
      uvs.push(i / seg * 3, zz / .5 + .5);
    }
    for (let i = 0; i < seg; i++) {
      const k = base + i;
      indices.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
    }
  }
  const p = { material: m, positions, normals, uvs, indices, box: { min: [x - outer, y - outer, z - half], max: [x + outer, y + outer, z + half] } };
  allParts().push(p);
  return p;
}
function bolt(x, y, z, axis = 'y', r = .017) { cy(M.steel, x, y, z, r, .012, axis, 6); }
function screws(x, y, z, w, h, facing = '+z') {
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(x + sx * (w / 2 - .035), y + sy * (h / 2 - .035), z, 'z', .012);
}
function foot(x, z, size = .24) {
  B(M.steel, x, .098, z, size, .036, size, .014);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(x + sx * (size / 2 - .043), .124, z + sz * (size / 2 - .043));
}
function handle(x, y, z, w = .15, h = .08, m = M.steel) {
  rod(m, [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], .012);
  rod(m, [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], .012);
  rod(m, [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], .012);
}
function deck({ w, d }) {
  B(M.deck, 0, .04, 0, w, .08, d, .034, { res: 1.25 });
  Q(M.gold, 0, .035, d / 2 - .006, w - .12, .014, .012);
  for (const sz of [-1, 1]) Q(M.cream, 0, .081, sz * (d / 2 - .22), w - .45, .002, .025);
  for (const sx of [-1, 1]) Q(M.cream, sx * (w / 2 - .22), .081, 0, .025, .002, d - .45);
  for (const sx of [-1, 1]) label('hazard', sx * 1.91, .083, 1.1, .52, .13, 'up');
  label('training', -1.64, .083, -1.1, .94, .31, 'up');
}
function serviceBack(x, y, z, w, h) {
  B(M.steel, x, y, z, w, h, .012, .012);
  label('service', x, y, z - .008, w * .86, h * .75, '-z');
  screws(x, y, z - .013, w, h);
}
function gauge(x, y, z, r = .075) {
  cy(M.steel, x, y, z, r + .011, .03, 'z', 16);
  label('gauge', x, y, z + .016, r * 2, r * 2);
}

function makeFender(row) {
  deck(row);
  for (const x of [-1.2, 1.2]) for (const z of [-.75, .75]) {
    foot(x, z, .23);
    B(M.teal, x, .94, z, .09, 1.72, .09, .017);
    B(M.steel, x, 1.74, z, .115, .07, .115, .012);
  }
  B(M.cream, 0, row.h - .06, 0, 2.55, .12, 1.65, .035, { seg: 2 });
  B(M.gold, 0, 1.802, .801, 2.4, .024, .035, .008);
  for (const z of [-.75, .75]) {
    rod(M.cream, [-1.2, .2, z], [1.2, 1.65, z], .023, 8);
    rod(M.steel, [-.13, .847, z], [.13, 1.004, z], .038, 8);
    bolt(-1.2, .2, z + .052, 'z', .025);
    bolt(1.2, 1.65, z + .052, 'z', .025);
  }
  ring(M.teal, 0, .9, 0, .8, .48, .9, 32, .047);
  for (const z of [-.31, .02, .34]) ring(M.navy, 0, .9, z, .807, .789, .027, 24, .006);
  for (const x of [-.8, .8]) {
    rod(M.gold, [x, .2, .4], [x, 1.7, .4], .034, 10);
    B(M.steel, x, 1.51, .435, .085, .14, .025, .014);
    bolt(x, 1.51, .456, 'z');
  }
  // Air valve, pressure dial, lifting eye and an inspection plate.
  rod(M.steel, [.67, 1.06, .45], [.9, 1.06, .45], .022);
  rod(M.steel, [.9, 1.06, .45], [.9, 1.15, .45], .019);
  gauge(.9, 1.16, .466, .07);
  cy(M.gold, .88, 1.045, .5, .045, .035, 'z', 10);
  ring(M.steel, 0, 1.74, .06, .073, .043, .03, 16, .006);
  label('fender', 0, 1.86, .827, 1.06, .105);
  label('pressure', 0, .28, .452, .42, .14);
  label('checked', 0, .28, -.452, .40, .13, '-z');
  label('checked', 0, 1.86, -.827, .66, .105, '-z');
  B(M.cream, -1.2, .81, .815, .21, .29, .022, .018);
  label('safe', -1.2, .81, .828, .19, .265);
}

function makeDavit(row) {
  deck(row);
  for (const x of [-1.2, 1.2]) {
    foot(x, -.5, .38);
    cy(M.cream, x, 1.2, -.5, .12, 2.2, 'y', 12, .016);
    rod(M.cream, [x, 2.3, -.5], [x, 2.5, .7], .12, 12);
    cy(M.cream, x, 1.9, .7, .12, 1.2, 'y', 12, .016);
    B(M.cream, x, row.h - .009, .68, .15, .018, .10, .007);
    cy(M.steel, x, 2.29, -.5, .075, .275, 'x', 12);
    cy(M.gold, x, 2.45, .65, .092, .27, 'x', 12);
    for (const side of [-1, 1]) rod(M.navy, [x + side * .035, 1.31, .7], [x + side * .035, .85, .7], .012, 6);
    ring(M.steel, x, 1.14, .7, .075, .046, .035, 16, .008);
    rod(M.steel, [x, 1.05, .7], [x * .78, .78, .69], .021);
    B(M.gold, x, .34, -.5, .26, .09, .28, .016);
    label('hazard', x, .35, -.351, .22, .075);
  }
  // Retain the original low ochre training hull and central cream seating block.
  B(M.gold, 0, .475, .5, 2.3, .55, .85, .105, { seg: 2, res: .8 });
  B(M.navy, 0, .754, .5, 2.02, .016, .66, .06);
  B(M.cream, 0, .9, .5, 1.3, .3, .6, .06, { seg: 2 });
  for (const x of [-.39, .39]) Q(M.gold, x, 1.052, .5, .018, .003, .49);
  B(M.cream, 0, .72, .922, 2.13, .06, .035, .014);
  for (const z of [.071, .929]) B(M.navy, 0, .34, z, 2.09, .041, .018, .007);
  for (const x of [-.80, .80]) {
    B(M.gold, x, .50, .932, .022, .24, .012, .005);
    for (const y of [.40, .59]) bolt(x, y, .944, 'z', .012);
  }
  for (const x of [-.86, .86]) {
    handle(x, .76, .938, .23, .11);
    B(M.rubber, x, .17, .5, .22, .18, .62, .026);
    bolt(x, .76, .78);
  }
  cy(M.navy, -1.2, .72, -.38, .15, .32, 'x', 14);
  for (const x of [-1.39, -1.01]) cy(M.gold, x, .72, -.38, .18, .038, 'x', 14);
  rod(M.steel, [-1.4, .72, -.38], [-1.4, .91, -.38], .02);
  rod(M.rubber, [-1.4, .91, -.38], [-1.56, .91, -.38], .03);
  B(M.teal, 1.2, .79, -.335, .3, .4, .10, .035);
  label('hoist', 1.2, .875, -.278, .25, .15);
  for (const [x, m] of [[1.12, M.mint], [1.27, M.peach]]) cy(m, x, .70, -.27, .033, .026, 'z', 10);
  rod(M.navy, [1.34, .65, -.33], [1.34, .65, -.52], .014);
  rod(M.navy, [1.34, .65, -.52], [1.34, 2.22, -.52], .014);
  for (const y of [.86, 1.46, 2.07]) B(M.steel, 1.32, y, -.52, .073, .033, .048, .008);
  label('davit', 0, .48, .93, .95, .24);
  label('rated', 0, 1.055, .5, .63, .25, 'up');
  label('safe', 0, .48, .071, .72, .24, '-z');
}

function makeDock(row) {
  deck(row);
  for (const [x, screen] of [[-1.4, 'left'], [1.4, 'right']]) {
    foot(x, 0, .31);
    B(M.teal, x, 1.25, 0, .15, 2.5, .15, .019);
    B(M.cream, x, 1.9, 0, .95, 1.2, .18, .045, { seg: 2 });
    B(M.navy, x, 2.045, .102, .795, .68, .035, .035);
    label(screen, x, 2.075, .122, .735, .41);
    B(M.cream, x, row.h - .027, .05, 1.01, .054, .33, .02);
    cy(M.navy, x, 1.52, .112, .104, .044, 'z', 16);
    cy(M.sky, x, 1.52, .138, .062, .014, 'z', 16);
    Q(M.cream, x - .015, 1.535, .147, .016, .055, .002);
    for (const [dx, m] of [[-.285, M.mint], [.285, M.peach]]) cy(m, x + dx, 1.57, .11, .023, .02, 'z', 10);
    label('laser', x, 1.363, .101, .53, .075);
    screws(x, 1.9, .107, .87, 1.12);
    serviceBack(x, 1.94, -.102, .75, .49);
    for (let i = 0; i < 3; i++) Q(M.navy, x, 1.57 + i * .045, -.104, .50, .012, .008);
    B(M.cream, x, .49, .002, .166, .12, .166, .012);
    B(M.gold, x, .565, .002, .166, .026, .166, .006);
  }
  foot(0, 0, .28);
  B(M.cream, 0, .9, 0, .2, 1.8, .2, .02);
  B(M.teal, 0, 1.6, .08, .9, .6, .14, .035, { seg: 2 });
  B(M.navy, 0, 1.65, .162, .76, .39, .026, .025);
  label('speed', 0, 1.65, .177, .72, .35);
  for (const [x, m] of [[-.22, M.mint], [0, M.gold], [.22, M.peach]]) cy(m, x, 1.371, .162, .025, .025, 'z', 10);
  label('dock', 0, 1.60, .003, .76, .37, '-z');
  rod(M.navy, [0, .14, -.16], [0, 1.32, -.16], .015, 6);
  rod(M.navy, [0, 1.29, -.16], [0, 1.29, .08], .015, 6);
  for (const y of [.55, 1.12]) B(M.steel, 0, y, -.135, .11, .036, .08, .008);
  for (const x of [-1.4, 0, 1.4]) label('step', x, .083, .69, .62, .24, 'up');
}

function makeTower(row) {
  deck(row);
  for (const x of [-.6, .6]) for (const z of [-.6, .6]) {
    foot(x, z, .23);
    B(M.teal, x, 1.73, z, .09, 3.34, .09, .017, { res: 1.4 });
    B(M.steel, x, 3.31, z, .12, .13, .12, .012);
  }
  B(M.teal, 0, 3.45, 0, 1.5, .10, 1.5, .027);
  B(M.cream, 0, row.h - .066, 0, 1.35, .108, 1.35, .025);
  for (const s of [-1, 1]) {
    B(M.cream, s * .656, row.h - .006, 0, .038, .012, 1.35, .005);
    B(M.cream, 0, row.h - .006, s * .656, 1.30, .012, .038, .005);
  }
  for (const z of [-.6, .6]) {
    rod(M.cream, [-.6, .2, z], [.6, 3.25, z], .023);
    rod(M.steel, [-.06, 1.573, z], [.06, 1.878, z], .033);
  }
  // The original's thirteen rungs stay at its right-front column.
  for (const x of [.35, .85]) {
    rod(M.cream, [x, .17, .65], [x, 3.39, .65], .025, 10);
    B(M.rubber, x, .14, .65, .077, .12, .09, .015);
  }
  for (const x of [.475, .725]) {
    B(M.steel, x, 3.35, .65, .31, .046, .11, .01);
    bolt(x, 3.35, .711, 'z', .016);
  }
  for (let i = 0; i < 13; i++) {
    const y = .2175 + i * (3.1 / 12);
    B(M.cream, .6, y, .65, .5, .035, .09, .012);
    Q(M.rubber, .6, y + .020, .65, .40, .006, .066);
    for (const x of [.38, .82]) bolt(x, y, .703, 'z', .012);
  }
  Q(M.navy, .40, row.h - .008, .36, .40, .004, .36);
  B(M.cream, .40, row.h - .005, .36, .35, .002, .31, .008);
  label('hatch', .40, row.h - .003, .36, .29, .21, 'up');
  for (const z of [-.37, -.18, .01]) Q(M.navy, -.20, row.h - .011, z, .52, .002, .016);
  // Fall-arrest line and slider beneath the existing top platform.
  rod(M.gold, [-.10, .2, .18], [-.10, 3.36, .18], .018);
  B(M.steel, -.10, .115, .18, .17, .07, .17, .012);
  rod(M.gold, [-.10, .14, .18], [-.10, .22, .18], .025);
  B(M.steel, -.10, 2.5, .18, .115, .17, .08, .022);
  ring(M.gold, -.10, 2.39, .22, .052, .028, .028, 12, .005);
  B(M.gold, -.10, 3.29, .18, .23, .12, .16, .025);
  B(M.cream, -.31, 3.25, .668, .63, .27, .035, .024);
  label('tower', -.31, 3.25, .689, .59, .23);
  B(M.cream, -.60, 1.15, .67, .28, .38, .032, .02);
  label('climb', -.60, 1.15, .689, .25, .34);
  label('checked', 0, 3.46, -.754, .65, .075, '-z');
}

function valve(x, y, z) {
  cy(M.steel, x, y, z - .045, .049, .13, 'z', 10);
  ring(M.peach, x, y, z + .035, .15, .111, .034, 20, .008);
  for (const a of [0, 90]) transform(Q(M.peach, x, y, z + .035, .255, .022, .025), { rotZ: a, about: [x, y, z + .035] });
  cy(M.gold, x, y, z + .061, .035, .026, 'z', 8);
}
function makeRoom(row) {
  deck(row);
  for (const x of [-.9, .9]) {
    B(M.rubber, x, .09, 0, 1.30, .02, 1.50, .008);
    B(M.deck, x, .16, 0, 1.4, .12, 1.6, .023);
    B(M.teal, x, .97, -.75, 1.4, 1.5, .1, .025, { res: .8 });
    for (const dx of [-.63, .63]) B(M.steel, x + dx, .96, -.686, .034, 1.39, .022, .006);
    for (const y of [.3, 1.64]) B(M.cream, x, y, -.685, 1.30, .031, .025, .007);
    Q(M.navy, x, 1.01, -.692, .012, 1.22, .009);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(x + sx * .62, .97 + sy * .6, -.66, 'z', .014);
    B(M.navy, x, .228, .34, .29, .012, .29, .024);
    for (let i = 0; i < 4; i++) Q(M.steel, x - .09 + i * .06, .237, .34, .025, .006, .23);
    label(x < 0 ? 'bayA' : 'bayB', x, .239, .61, .69, .24, 'up');
    label('hazard', x, .19, .804, 1.22, .06);
    for (const dx of [-.63, .63]) {
      B(M.steel, x + dx, .97, -.811, .027, 1.36, .022, .006);
      for (const y of [.35, 1.59]) bolt(x + dx, y, -.830, 'z', .014);
    }
    B(M.cream, x, .30, -.813, 1.28, .035, .026, .006);
  }
  B(M.cream, 0, .92, 0, .1, 1.4, 1.6, .02);
  B(M.gold, 0, 1.6, 0, .12, .04, 1.57, .01);
  rod(M.teal, [-1.4, .8, -.6], [1.4, .8, -.6], .07, 12);
  for (const x of [-1.29, -.26, .26, 1.29]) cy(M.steel, x, .8, -.6, .091, .056, 'x', 12);
  for (const x of [-1.13, 1.1]) {
    rod(M.teal, [x, .8, -.6], [x, .47, -.6], .052, 10);
    cy(M.steel, x, .47, -.6, .068, .045, 'y', 10);
  }
  valve(1.1, .8, -.47);
  rod(M.steel, [.65, .81, -.6], [.65, 1.16, -.6], .017);
  gauge(.65, 1.18, -.55, .10);
  label('drain', 1.10, 1.11, -.687, .62, .21);
  B(M.gold, -.93, 1.22, -.674, .50, .40, .035, .028);
  label('patch', -.93, 1.22, -.654, .40, .29);
  screws(-.93, 1.22, -.645, .49, .39);
  const water = cy(M.sky, -1.12, .225, -.31, .20, .008, 'y', 24);
  for (let i = 2; i < water.positions.length; i += 3) water.positions[i] = -.31 + (water.positions[i] + .31) * .65;
  water.box.min[2] = -.44;
  water.box.max[2] = -.18;
  B(M.gold, -.40, .26, .02, .17, .08, .42, .014);
  B(M.cream, -.40, .31, .08, .14, .018, .29, .007);
  handle(-.4, .34, .15, .1, .045);
  label('room', -.9, 1.53, -.691, .88, .16);
  label('order', .9, 1.5, -.691, .90, .20);
  serviceBack(.9, 1.28, -.808, .63, .28);
  serviceBack(-.9, 1.28, -.808, .63, .28);
  label('safe', .056, 1.1, .30, .61, .29, '+x');
}

function makeComms(row) {
  deck(row);
  B(M.navy, -.7, .12, 0, .76, .08, .57, .022);
  B(M.cream, -.7, .85, 0, .8, 1.46, .6, .043, { seg: 2, res: .8 });
  B(M.navy, -.7, .845, .307, .705, 1.285, .018, .025);
  B(M.cream, -.7, .845, .321, .675, 1.255, .026, .025);
  B(M.gold, -.7, row.h - .025, .008, .82, .05, .64, .018);
  label('comms', -.70, 1.33, .338, .59, .23);
  label('ports', -.7, 1.005, .339, .57, .11);
  for (const x of [-.88, -.70, -.52]) {
    cy(M.steel, x, .91, .35, .047, .028, 'z', 12);
    cy(M.navy, x, .91, .369, .034, .015, 'z', 12);
    for (const dx of [-.012, .012]) cy(M.gold, x + dx, .91, .380, .005, .009, 'z', 6);
  }
  B(M.teal, -.70, 1.111, .342, .55, .08, .02, .012);
  for (const [x, m] of [[-.88, M.mint], [-.7, M.mint], [-.52, M.gold]]) cy(m, x, 1.114, .36, .021, .02, 'z', 10);
  for (const y of [.62, 1.22]) B(M.steel, -1.045, y, .337, .051, .13, .045, .012);
  handle(-.448, .88, .371, .04, .19);
  cy(M.steel, -.45, .70, .346, .025, .022, 'z', 10);
  Q(M.navy, -.45, .70, .36, .004, .019, .003);
  for (let i = 0; i < 5; i++) B(M.navy, -.73, .35 + i * .042, .34, .41, .012, .013, .005);
  label('earth', -.7, .6, .339, .25, .11);
  serviceBack(-.7, 1.05, -.307, .58, .34);
  screws(-.7, .85, -.313, .70, 1.25);
  for (const z of [-.12, .12]) rod(M.steel, [-1.10, 1.20, z], [-1.16, 1.20, z], .014);
  rod(M.steel, [-1.16, 1.20, -.12], [-1.16, 1.20, .12], .014);
  for (let i = 0; i < 3; i++) B(M.navy, -1.106, .49 + i * .045, 0, .012, .012, .29, .004);
  for (let i = 0; i < 4; i++) Q(M.navy, -.7, .40 + i * .06, -.31, .49, .014, .012);
  for (const x of [-.91, -.7, -.49]) {
    cy(M.steel, x, .18, .21, .042, .08, 'y', 10);
    cy(M.rubber, x, .13, .21, .027, .06, 'y', 8);
  }
  // Original open cable coil and plinth, with flanged rims and its rightward loose lead.
  B(M.deck, .5, .16, 0, 1.2, .12, .8, .025);
  for (const x of [.12, .88]) B(M.steel, x, .25, 0, .17, .16, .56, .02);
  ring(M.teal, .5, .65, 0, .55, .43, .50, 32, .025);
  for (const z of [-.259, .259]) ring(M.steel, .5, .65, z, .565, .535, .026, 28, .008);
  ring(M.navy, .5, .65, .252, .494, .483, .005, 32, .001);
  for (const z of [-.16, -.05, .06, .17]) ring(M.navy, .5, .65, z, .555, .541, .022, 24, .005);
  rod(M.teal, [.5, .8, 0], [1.3, .8, 0], .035, 10);
  rod(M.teal, [1.3, .8, 0], [1.3, .2, .5], .035, 10);
  rod(M.rubber, [1.3, .2, .46], [1.3, .2, .66], .055, 12);
  cy(M.steel, 1.3, .2, .68, .046, .045, 'z', 10);
  for (const x of [1.28, 1.32]) cy(M.gold, x, .2, .707, .006, .027, 'z', 6);
  B(M.gold, .82, .89, .274, .12, .15, .03, .015);
  label('reel', .5, .18, .407, .76, .075);
  label('connect', -.7, .083, .7, .88, .27, 'up');
  bolt(.03, .225, .30);
  bolt(.97, .225, .30);
}

const makers = {
  'fac-mf-524-v1': makeFender,
  'fac-mf-528-v1': makeDavit,
  'fac-mf-522-v1': makeDock,
  'fac-mf-532-v1': makeTower,
  'fac-mf-530-v1': makeRoom,
  'fac-mf-525-v1': makeComms,
};

export default async function make(row) {
  const textures = [
    await paintTexture(P.sand, { size: 128, seed: 270, chips: .998, under: P.cream }),
    await paintTexture(P.teal, { size: 128, seed: 271, chips: .994, under: P.steel }),
    await paintTexture(P.cream, { size: 128, seed: 272, chips: .998, under: P.steel }),
    await paintTexture(P.brass, { size: 128, seed: 273, chips: .996, under: P.steel }),
    await metalTexture(P.steel, { size: 128, seed: 274 }),
    await equipmentAtlas(),
  ];
  const materials = [
    { name: 'Sand painted training deck', texture: 0 },
    { name: 'Marine teal powder coat', texture: 1, color: rgb(P.sky) },
    { name: 'Cream enamel', texture: 2 },
    { name: 'Ochre safety enamel', texture: 3, color: rgb(P.butter) },
    { name: 'Brushed stainless hardware', texture: 4 },
    { name: 'Non-slip rubber', color: rgb(P.charcoal) },
    { name: 'Navy seals and cable bands', color: rgb(P.navy) },
    { name: 'Green status lamp', color: rgb(P.mint) },
    { name: 'Coral valve and stop button', color: rgb(P.clay) },
    { name: 'Opaque blue lens and practice water', color: rgb(P.sky) },
    { name: 'Shared Korean marine labels and instruments', texture: 5 },
  ];
  const maker = makers[row.short];
  if (!maker) throw Error('Unknown prp027 marine asset: ' + row.short);
  maker(row);
  return { materials, textures, bake: { strength: .42, far: .32 } };
}
