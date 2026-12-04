// Four accessible care dioramas. Coordinates retain the original 5.6 x 4.2 room,
// three rear windows, narrow hipped rear roof, furniture and care-lift landmarks.
// The front stays open; the low enclosed garden is specific to 233.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, woodTexture, tileTexture, roofTexture } from '../../style.mjs';

const CONFIG = {
  233: { cx: -0.370625, cz: -0.3345, wall: 'cream', accent: 'sage', soft: 'peach', number: '23-3' },
  234: { cx: -0.242575, cz: -0.145, wall: 'cream', accent: 'sky', soft: 'mint', number: '23-4' },
  235: { cx: 0, cz: -0.29575, wall: 'butter', accent: 'peach', soft: 'mint', number: '23-5' },
  236: { cx: 0.261175, cz: -0.145, wall: 'cream', accent: 'lilac', soft: 'sky', number: '23-6' },
};
const TITLES = ['치매전담 요양시설', '장애인 단기거주시설', '장애인 자립생활 체험주택', '중증장애인 거주시설'];
const SUBTITLES = ['기억을 잇는 따뜻한 돌봄', '편안한 쉼 · 함께하는 하루', '스스로 해보는 우리 집', '안전한 일상 · 함께하는 돌봄'];
const LINEAR = c => c.map(v => v / 255 <= 0.04045 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const HEX = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const SOFT = { seg: 1, res: 10 };

async function sharedTextures() {
  const navy = HEX(P.navy), teal = HEX(P.teal), ivory = HEX(P.ivory);
  let labels = '';
  for (let i = 0; i < 4; i++) {
    const y = i * 72;
    labels += `<rect x="2" y="${y + 2}" width="508" height="68" rx="8" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
      <rect x="10" y="${y + 10}" width="9" height="50" rx="3" fill="${teal}"/>
      <text x="268" y="${y + 35}" text-anchor="middle" fill="${navy}" font-size="${i === 2 ? 30 : 33}" font-weight="bold">${TITLES[i]}</text>
      <text x="268" y="${y + 58}" text-anchor="middle" fill="${navy}" font-size="17">${SUBTITLES[i]}</text>`;
  }
  const small = [
    ['23-3', '23-4', '23-5', '23-6'],
    ['환영합니다', '상담 · 안내', '손 씻기', '안심 돌봄'],
    ['기억 정원', '세탁실', '우리 집 부엌', '건강 관리'],
    ['OPEN', '휴지통', '재활용', '천천히'],
  ];
  small.forEach((row, r) => row.forEach((text, c) => {
    const y = 288 + r * 56;
    labels += `<rect x="${c * 128 + 3}" y="${y + 3}" width="122" height="50" rx="6" fill="${ivory}" stroke="${teal}" stroke-width="3"/>
      <text x="${c * 128 + 64}" y="${y + 36}" text-anchor="middle" font-size="${r === 0 ? 32 : 23}" fill="${navy}" font-weight="bold">${text}</text>`;
  }));
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei,sans-serif">${labels}</g></svg>`, 512, 512);
  const notices = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ivory}"/><g font-family="WenQuanYi Zen Hei,sans-serif" fill="${navy}">
    <rect x="7" y="7" width="242" height="242" rx="6" fill="none" stroke="${teal}" stroke-width="5"/>
    <text x="128" y="38" text-anchor="middle" font-size="25" font-weight="bold">오늘도 함께</text>
    <text x="128" y="68" text-anchor="middle" font-size="18">산책 · 식사 · 휴식</text>
    <rect x="27" y="87" width="202" height="112" rx="4" fill="${HEX(P.sky)}"/>
    <circle cx="186" cy="110" r="13" fill="${HEX(P.butter)}"/>
    <path d="M27 174L83 115L134 163L177 132L229 174V199H27Z" fill="${HEX(P.sage)}"/>
    <path d="M118 199Q168 171 130 159" fill="none" stroke="${HEX(P.sand)}" stroke-width="14"/>
    <text x="128" y="228" text-anchor="middle" font-size="20">편안한 우리 동네</text></g></svg>`, 256, 256);
  return [atlas, await woodTexture('birch', { size: 256, marks: false }),
    await tileTexture(P.ivory, { size: 256, count: 4, grout: P.sand }),
    await roofTexture(mix(P.teal, P.navy, 0.2), { size: 256, rows: 5 }), notices];
}

export default async function make(row) {
  const id = Number(row.short.match(/mf-(\d+)/)[1]), cfg = CONFIG[id];
  if (!cfg) throw Error('Unknown bld055 model ' + row.short);
  const { cx, cz } = cfg, back = cz - 2.1, front = cz + 2.1;
  const M = {}, materials = [];
  const mat = (key, colour, extra = {}) => {
    M[key] = materials.length;
    materials.push({ name: key, ...(colour ? { color: [...LINEAR(colour), 1] } : {}), ...extra });
  };
  mat('wall', P[cfg.wall]); mat('inside', P.ivory); mat('accent', P[cfg.accent]);
  mat('soft', P[cfg.soft]); mat('trim', P.cream); mat('white', P.white);
  mat('teal', P.teal); mat('roofEdge', mix(P.teal, P.navy, 0.2)); mat('navy', P.navy);
  mat('metal', P.steel); mat('dark', P.charcoal); mat('brass', P.brass);
  mat('green', P.sage); mat('leaf', mix(P.sage, P.teal, 0.4)); mat('pot', P.clay);
  mat('soil', WOODS.walnut.base); mat('cream', P.cream); mat('sand', P.sand);
  mat('glass', null, { color: [0.3467, 0.624, 0.5583, 1] });
  mat('label', null, { texture: 0 }); mat('wood', null, { texture: 1 });
  mat('tile', null, { texture: 2 }); mat('roof', null, { texture: 3 });
  mat('notice', null, { texture: 4 });
  const b = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const r = (m, x, y, z, w, h, d, bevel = 0.02) => roundedBox(M[m], x, y, z, w, h, d, bevel, SOFT);
  const c = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(M[m], x, y, z, radius, length, { axis, seg, res: 10 });
  const face = (m, x, y, z, w, h, side = '+z') => decal(M[m], x, y, z, w, h, side);
  const label = (region, x, y, z, w, h, side = '+z') => {
    const p = face('label', x, y, z, w, h, side);
    const [u, v, rw, rh] = region;
    p.uvs = p.uvs.map((n, k) => (k % 2 ? v + n * rh : u + n * rw) / 512);
    return p;
  };
  const smallLabel = (r, col, x, y, z, w, h, side) => label([col * 128, 288 + r * 56, 128, 56], x, y, z, w, h, side);
  const beam = (m, a, e, thickness) => {
    const dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2];
    const p = b(m, 0, 0, 0, thickness, Math.hypot(dx, dy, dz), thickness);
    const rz = -Math.atan2(dx, dy) * 180 / Math.PI;
    if (Math.abs(dz) < 1e-6) transform(p, { rotZ: rz, move: a.map((v, i) => (v + e[i]) / 2) });
    else transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI, rotZ: rz, move: a.map((v, i) => (v + e[i]) / 2) });
    return p;
  };
  const polygon = (m, points) => {
    const a = points[0], q = points[1].map((v, k) => v - a[k]), s = points[2].map((v, k) => v - a[k]);
    let n = [q[1] * s[2] - q[2] * s[1], q[2] * s[0] - q[0] * s[2], q[0] * s[1] - q[1] * s[0]];
    const len = Math.hypot(...n); n = n.map(v => v / len);
    const indices = points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    const part = { material: M[m], positions: points.flat(), normals: points.flatMap(() => n),
      uvs: points.flatMap(p => [p[0] / 2, (p[2] + p[1]) / 2]), indices,
      box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
    allParts().push(part); return part;
  };
  const plant = (x, z, floor = 0.12, scale = 1, flowers = false) => {
    c('pot', x, floor + 0.15 * scale, z, 0.16 * scale, 0.3 * scale);
    c('soil', x, floor + 0.305 * scale, z, 0.136 * scale, 0.015 * scale);
    for (const [dx, dz, hy] of [[0, 0, 0.57], [-0.11, 0.06, 0.5], [0.1, -0.06, 0.61]]) {
      b('leaf', x + dx * scale, floor + 0.4 * scale, z + dz * scale, 0.025 * scale, 0.3 * scale, 0.025 * scale);
      r('green', x + dx * scale, floor + hy * scale, z + dz * scale, 0.22 * scale, 0.19 * scale, 0.19 * scale, 0.06 * scale);
      if (flowers) c('soft', x + dx * scale, floor + (hy + 0.1) * scale, z + dz * scale, 0.055 * scale, 0.07 * scale);
    }
  };
  const bench = (x, z, floor = 0.12, width = 0.95) => {
    for (const dx of [-width * 0.36, width * 0.36]) b('navy', x + dx, floor + 0.2, z, 0.055, 0.4, 0.35);
    for (const dz of [-0.12, 0, 0.12]) r('wood', x, floor + 0.43, z + dz, width, 0.065, 0.105, 0.012);
    for (const dx of [-width * 0.36, width * 0.36]) b('navy', x + dx, floor + 0.63, z - 0.15, 0.04, 0.44, 0.04);
    for (const y of [0.65, 0.79]) b('wood', x, floor + y, z - 0.155, width, 0.1, 0.04);
  };
  const floorAt = (x, z) => x > cx - 2.6 && x < cx + 2.6 && z > back + 0.18 && z < front ? 0.132 : 0;
  const bed = (x, z, blanket = true) => {
    // Original 1.1625 x 2.2475 frame, four 77.5 mm legs and distinct mattress/pillow.
    r('teal', x, 0.6975, z, 1.1625, 0.279, 2.2475, 0.025);
    r('white', x, 0.95325, z, 1.054, 0.1705, 2.046, 0.035);
    r('cream', x, 1.12375, z - 0.6665, 0.868, 0.1705, 0.496, 0.035);
    for (const dx of [-0.465, 0.465]) for (const dz of [-0.93, 0.93]) {
      const floor = floorAt(x + dx, z + dz);
      b('teal', x + dx, (0.6045 + floor) / 2, z + dz, 0.0775, 0.6045 - floor, 0.0775);
      b('dark', x + dx, floor + 0.015, z + dz, 0.082, 0.03, 0.082);
    }
    if (blanket) {
      b('soft', x, 1.045, z + 0.34, 1.055, 0.025, 1.18);
      b('accent', x, 1.062, z - 0.16, 1.055, 0.012, 0.09);
    }
    for (const dx of [-0.51, 0.51]) {
      for (const dz of [-0.35, 0.3]) b('metal', x + dx, 1.016, z + dz, 0.026, 0.398, 0.026);
      b('metal', x + dx, 1.205, z - 0.025, 0.032, 0.035, 0.68);
    }
    b('white', x, 1.055, z + 1.1, 0.72, 0.25, 0.04);
    b('accent', x, 1.08, z + 1.124, 0.45, 0.065, 0.012);
  };
  const careDesk = (x, z) => {
    b('cream', x, 1.18575, z, 0.93, 0.1395, 1.054);
    for (const dx of [-0.372, 0.372]) b('teal', x + dx, 0.558, z, 0.1085, 1.116, 0.837);
    b('teal', x, 1.265, z - 0.279, 0.24, 0.04, 0.1);
    b('teal', x, 1.61975, z - 0.279, 1.1625, 0.6975, 0.124);
    // Original turquoise care monitor remains a flat, clean pane.
    b('glass', x, 1.581, z - 0.186, 0.93, 0.465, 0.03875);
    b('white', x, 1.286, z + 0.22, 0.48, 0.035, 0.18);
    for (let i = 0; i < 4; i++) b('navy', x - 0.16 + i * 0.1, 1.307, z + 0.22, 0.055, 0.008, 0.08);
    b('soft', x + 0.34, 1.3, z + 0.29, 0.13, 0.08, 0.16);
  };
  const chair = (x, z) => {
    r('accent', x, 0.7905, z, 0.93, 0.186, 0.93, 0.025);
    r('cream', x, 1.4105, z - 0.403, 0.93, 1.085, 0.155, 0.035);
    for (const dx of [-0.372, 0.372]) {
      const floor = floorAt(x + dx, z);
      b('teal', x + dx, (0.7285 + floor) / 2, z, 0.06975, 0.7285 - floor, 0.775);
    }
    for (const dx of [-0.43, 0.43]) {
      b('teal', x + dx, 1.04, z + 0.05, 0.055, 0.055, 0.66);
      for (const dz of [-0.22, 0.32]) b('teal', x + dx, 0.95, z + dz, 0.035, 0.14, 0.035);
    }
  };

  // Floor and original side walls; never add a front wall or an overall roof.
  b('sand', cx, 0.06, cz, 5.6, 0.12, 4.2);
  b('tile', cx, 0.126, cz, 5.24, 0.012, 4.15, { uv: 2 });
  b('wall', cx - 2.71, 1.37, cz, 0.18, 2.5, 4.2);
  b('wall', cx + 2.71, 1.37, cz, 0.18, 2.5, 4.2);
  b('inside', cx - 2.616, 1.42, cz, 0.012, 2.4, 4.12);
  b('inside', cx + 2.616, 1.42, cz, 0.012, 2.4, 4.12);
  for (const dx of [-2.71, 2.71]) {
    b('trim', cx + dx, 2.6, cz, 0.19, 0.04, 4.2);
    b('accent', cx + dx, 0.32, cz, 0.19, 0.4, 4.2);
  }
  // Rear wall with actual window apertures, not glass stacked onto a solid wall.
  b('wall', cx, 0.78, back + 0.09, 5.6, 1.32, 0.18);
  b('wall', cx, 2.33, back + 0.09, 5.6, 0.58, 0.18);
  let edge = cx - 2.8;
  for (const wx of [cx - 1.288, cx, cx + 1.288]) {
    const left = wx - 0.35;
    b('wall', (edge + left) / 2, 1.74, back + 0.09, left - edge, 0.6, 0.18);
    edge = wx + 0.35;
    const plane = back - 0.117;
    // 65 mm casings, 35 mm mullions and a 70 mm projecting sill match the source.
    for (const dx of [-0.3825, 0.3825]) b('trim', wx + dx, 1.74, back + 0.022, 0.065, 0.73, 0.32);
    for (const y of [1.4075, 2.0725]) b('trim', wx, y, back + 0.022, 0.7, 0.065, 0.32);
    b('glass', wx, 1.74, plane, 0.7, 0.6, 0.036);
    b('trim', wx, 1.74, plane - 0.026, 0.035, 0.6, 0.024);
    b('trim', wx, 1.6925, plane - 0.026, 0.7, 0.035, 0.024);
    b('trim', wx, 1.37, -row.d / 2 + 0.125, 0.92, 0.07, 0.25);
    // Curtain folds and interior sill objects sit on the room side of the glass.
    for (const dx of [-0.278, 0.278]) b('soft', wx + dx, 1.75, back + 0.176, 0.12, 0.53, 0.025);
    b('wood', wx, 1.385, back + 0.19, 0.77, 0.04, 0.17);
    for (const [i, h] of [0.16, 0.21, 0.14].entries()) b(i === 1 ? 'accent' : 'soft', wx - 0.11 + i * 0.07, 1.405 + h / 2, back + 0.24, 0.055, h, 0.085);
  }
  b('wall', (edge + cx + 2.8) / 2, 1.74, back + 0.09, cx + 2.8 - edge, 0.6, 0.18);
  b('inside', cx, 0.8, back + 0.188, 5.21, 1.33, 0.012);
  b('accent', cx, 0.32, back - 0.006, 5.6, 0.4, 0.012);

  // Exact original hipped strip: 5.78 x 2.016, 450 mm rise, 2.89 m ridge.
  const rz = cz - 1.117, z0 = rz - 1.008, z1 = rz + 1.008, xl = cx - 2.89, xr = cx + 2.89;
  const a = [xl, 2.62, z1], bb = [xr, 2.62, z1], cc = [xr, 2.62, z0], dd = [xl, 2.62, z0];
  const l = [cx - 1.445, 3.07, rz], rr = [cx + 1.445, 3.07, rz];
  polygon('roof', [a, bb, rr, l]); polygon('roof', [cc, dd, l, rr]);
  polygon('roof', [dd, a, l]); polygon('roof', [bb, cc, rr]);
  for (const z of [z0, z1]) b('roofEdge', cx, 2.62, z, 5.78, 0.12, 0.1);
  for (const x of [xl, xr]) b('roofEdge', x, 2.62, rz, 0.1, 0.12, 2.016);
  b('roofEdge', cx, 3.049, rz, 2.9, 0.032, 0.085);
  // Low ventilation caps stay below the original ridge height.
  b('metal', cx - 2.18, 2.827, rz, 0.22, 0.17, 0.22);
  b('roofEdge', cx - 2.18, 2.918, rz, 0.29, 0.03, 0.29);
  for (const z of [rz - 0.116, rz + 0.116]) b('dark', cx - 2.18, 2.84, z, 0.14, 0.027, 0.009);
  // Name board hangs from the existing fascia on two short metal straps.
  for (const dx of [-1.08, 1.08]) b('metal', cx + dx, 2.49, z1 + 0.025, 0.035, 0.29, 0.06);
  r('teal', cx, 2.36, z1 + 0.068, 3.12, 0.43, 0.09, 0.025);
  label([0, (id - 233) * 72, 512, 72], cx, 2.36, z1 + 0.118, 3.02, 0.41);
  // Two slim ceiling fixtures under the rear strip, supported by their housings.
  for (const dx of [-1.8, 1.8]) {
    b('metal', cx + dx, 2.773, rz + 0.28, 0.018, 0.346, 0.018);
    b('metal', cx + dx, 2.565, rz + 0.28, 0.66, 0.07, 0.16);
    b('white', cx + dx, 2.52, rz + 0.28, 0.59, 0.025, 0.125);
  }

  // Original compact front-left entrance with low accessible threshold.
  // 234/236 approach markers are 75 mm outside their catalog footprint.
  const dx = row.entrance.x, doorZ = Math.min(row.entrance.z, row.d / 2 - 0.018);
  for (const sx of [-0.465, 0.465]) b('trim', dx + sx, 0.87, doorZ - 0.04, 0.08, 1.62, 0.08);
  b('trim', dx, 1.64, doorZ - 0.04, 1.01, 0.08, 0.08);
  r('teal', dx, 0.88, doorZ - 0.045, 0.85, 1.5, 0.06, 0.015);
  for (const sx of [-0.255, 0, 0.255]) b('wood', dx + sx, 0.88, doorZ - 0.008, 0.018, 1.3, 0.012);
  b('brass', dx + 0.26, 0.92, doorZ - 0.01, 0.035, 0.27, 0.035);
  smallLabel(1, 0, dx, 1.22, doorZ - 0.0005, 0.43, 0.188);
  const canopyZ = Math.min(doorZ - 0.2, row.d / 2 - 0.25);
  b('roofEdge', dx, 1.75, canopyZ, 1.35, 0.1, 0.5);
  for (const x of [dx - 0.53, dx + 0.53]) beam('metal', [x, 1.36, doorZ - 0.08], [x, 1.7, canopyZ + 0.13], 0.035);
  for (let i = 0; i < 5; i++) b('accent', dx - 0.54 + i * 0.27, 1.806, canopyZ, 0.125, 0.012, 0.47);
  b('white', dx, 1.689, canopyZ + 0.02, 0.36, 0.018, 0.12);
  const landingFront = Math.min(row.d / 2, doorZ + 0.22), landingBack = front - 0.08;
  b('sand', dx, 0.045, (landingFront + landingBack) / 2, 1.5, 0.09, landingFront - landingBack);
  b('cream', dx, 0.108, doorZ - 0.11, 1.02, 0.036, 0.22);
  for (let i = 0; i < 3; i++) b('brass', dx - 0.29 + i * 0.29, 0.094, landingFront - 0.06, 0.19, 0.008, 0.045);
  b('navy', dx - 0.5, 1.42, doorZ - 0.008, 0.25, 0.125, 0.025);
  smallLabel(0, id - 233, dx - 0.5, 1.42, doorZ + 0.008, 0.24, 0.105);

  // Rear drainpipes and low exterior AC leave the roof silhouette intact.
  for (const x of [cx - 2.58, cx + 2.58]) {
    c('roofEdge', x, 1.355, back - 0.08, 0.03, 2.41);
    for (const y of [0.5, 1.8]) b('metal', x, y, back - 0.035, 0.085, 0.04, 0.1);
    b('roofEdge', x, 0.16, back - 0.115, 0.06, 0.06, 0.12);
  }
  const acx = cx + 1.58, acz = back - 0.08;
  r('white', acx, 0.84, acz, 0.72, 0.43, 0.14, 0.025);
  c('navy', acx - 0.14, 0.84, acz - 0.076, 0.145, 0.012, 'z', 12);
  c('metal', acx - 0.14, 0.84, acz - 0.086, 0.12, 0.008, 'z', 12);
  for (let i = 0; i < 5; i++) b('navy', acx + 0.2, 0.72 + i * 0.055, acz - 0.076, 0.18, 0.018, 0.012);
  for (const x of [acx - 0.25, acx + 0.25]) b('metal', x, 0.59, acz + 0.015, 0.05, 0.09, 0.14);
  b('cream', acx + 0.38, 0.66, back - 0.025, 0.025, 0.46, 0.03);
  // Interior wall notice and a small clock on a fixed wall.
  b('wood', cx + 1.92, 1.77, back + 0.205, 0.5, 0.64, 0.04);
  face('notice', cx + 1.92, 1.77, back + 0.229, 0.45, 0.59);
  c('navy', cx - 1.98, 2.17, back + 0.215, 0.16, 0.05, 'z', 12);
  c('cream', cx - 1.98, 2.17, back + 0.244, 0.132, 0.012, 'z', 12);
  b('navy', cx - 1.98, 2.21, back + 0.254, 0.015, 0.09, 0.008);
  b('navy', cx - 1.94, 2.17, back + 0.255, 0.09, 0.015, 0.008);

  if (id === 233) {
    // Enclosed memory garden, original low walls and raised turf remain open above.
    const gz = 0.7995, gardenFloor = 0.2325;
    b('green', cx, 0.0775, gz, 4.65, 0.155, 3.72);
    b('green', cx, 0.19375, gz, 4.65, 0.0775, 3.72);
    for (const x of [cx - 2.015, cx + 2.015]) {
      b('cream', x, 0.775, gz, 0.155, 1.085, 3.41);
      b('sand', x, 1.3325, gz, 0.18, 0.03, 3.42);
    }
    for (const z of [gz - 1.55, gz + 1.55]) {
      b('cream', cx, 0.775, z, 4.03, 1.085, 0.155);
      b('sand', cx, 1.3325, z, 4.05, 0.03, 0.18);
    }
    r('wood', cx, 0.39525, gz, 1.085, 0.3255, 1.085, 0.025);
    b('cream', cx - 0.12, 0.567, gz, 0.65, 0.018, 0.65);
    for (let i = 0; i < 6; i++) b(['soft', 'accent', 'teal'][i % 3], cx - 0.29 + (i % 3) * 0.17, 0.581, gz - 0.13 + Math.floor(i / 3) * 0.26, 0.13, 0.01, 0.17);
    c('cream', cx + 0.36, 0.617, gz - 0.29, 0.065, 0.118);
    for (const x of [cx - 1.47, cx + 1.47]) plant(x, gz - 0.9, gardenFloor, 0.75, true);
    bench(cx, gz - 1.1, gardenFloor, 1.08);
    for (const dz of [0.3, 0.8]) b('sand', cx + 0.95, gardenFloor + 0.008, gz + dz, 0.42, 0.016, 0.31);
    smallLabel(2, 0, cx, 1.07, gz + 1.635, 0.85, 0.372);
    bed(2.729375, 1.1095);
    b('wood', 2.84, 0.72, -0.42, 0.58, 0.18, 0.48);
    b('teal', 2.84, 0.425, -0.42, 0.5, 0.41, 0.43);
    for (const x of [2.65, 3.03]) for (const z of [-0.57, -0.27]) b('teal', x, 0.11, z, 0.055, 0.22, 0.055);
    c('white', 2.94, 0.86, -0.4, 0.055, 0.1);
  } else if (id === 234) {
    // Accessible laundry plinth, tall divider and original round-door washing machine.
    b('teal', -2.325775, 0.31, 0.0125, 2.17, 0.62, 1.705);
    b('cream', -3.023275, 1.4725, 0.0125, 0.465, 1.705, 1.24);
    r('white', -1.860775, 1.12375, 0.0125, 1.085, 1.0075, 1.0075, 0.025);
    c('roofEdge', -1.860775, 1.24, 0.553, 0.341, 0.093, 'z', 16);
    c('glass', -1.860775, 1.24, 0.604, 0.251, 0.018, 'z', 16);
    b('cream', -1.57, 1.24, 0.607, 0.05, 0.18, 0.04);
    c('metal', -1.54, 1.53, 0.535, 0.05, 0.025, 'z');
    b('navy', -1.96, 1.55, 0.526, 0.28, 0.07, 0.014);
    for (let i = 0; i < 3; i++) b(i % 2 ? 'soft' : 'accent', -1.87, 1.6475 + i * 0.04, 0.02, 0.62, 0.04, 0.54);
    b('soft', -2.78, 0.78, -0.37, 0.14, 0.32, 0.16);
    b('cream', -2.78, 0.96, -0.37, 0.1, 0.04, 0.11);
    smallLabel(2, 1, -3.023275, 1.98, 0.638, 0.4, 0.175);
    bed(1.667025, 0.338);
    b('cream', 2.597025, 1.1625, -0.282, 0.1395, 2.015, 1.085);
    chair(0.659525, 0.648);
    careDesk(2.829525, 0.958);
    plant(cx + 0.25, back + 0.65, 0.132, 0.72);
    bench(cx + 0.1, front - 0.32, 0.132, 0.78);
  } else if (id === 235) {
    // Original open accessible kitchenette, centre knee space and front ottoman.
    b('cream', 0, 1.085, -0.24675, 3.1, 0.155, 1.0075);
    for (const x of [-1.085, 1.085]) {
      b('teal', x, 0.58125, -0.24675, 0.93, 0.8525, 0.93);
      for (const dx of [-0.215, 0.215]) {
        b('accent', x + dx, 0.585, 0.225, 0.4, 0.77, 0.025);
        b('brass', x + dx + 0.125, 0.72, 0.244, 0.027, 0.17, 0.02);
      }
      b('navy', x, 0.2, 0.225, 0.84, 0.07, 0.028);
      b('navy', x, 0.1435, -0.24675, 0.84, 0.023, 0.84);
    }
    // Flat inset sink and a faucet anchored into the countertop.
    b('metal', -0.87, 1.1665, -0.23, 0.64, 0.018, 0.5);
    b('navy', -0.87, 1.179, -0.23, 0.51, 0.008, 0.37);
    b('metal', -0.87, 1.305, -0.56, 0.035, 0.28, 0.035);
    b('metal', -0.87, 1.44, -0.46, 0.035, 0.035, 0.2);
    b('metal', -0.87, 1.41, -0.36, 0.035, 0.07, 0.035);
    b('navy', 1, 1.172, -0.25, 0.62, 0.02, 0.52);
    for (const x of [0.86, 1.15]) c('metal', x, 1.19, -0.25, 0.1, 0.012);
    c('pot', 1.12, 1.27, -0.25, 0.095, 0.15);
    b('wood', 0.18, 1.174, -0.16, 0.37, 0.024, 0.41);
    b('soft', 0.18, 1.192, -0.16, 0.12, 0.025, 0.13);
    // Hand towel hangs over a shallow rail fixed to the cabinet face.
    for (const x of [1.19, 1.4]) b('metal', x, 0.92, 0.254, 0.025, 0.035, 0.04);
    b('metal', 1.295, 0.92, 0.278, 0.25, 0.026, 0.026);
    b('soft', 1.295, 0.81, 0.29, 0.17, 0.235, 0.012);
    b('accent', 1.295, 0.71, 0.298, 0.17, 0.025, 0.006);
    r('soft', 0, 0.34875, 2.07825, 1.55, 0.3875, 1.085, 0.035);
    b('accent', 0, 0.549, 2.07825, 1.45, 0.012, 0.98);
    for (const x of [-0.64, 0.64]) for (const z of [1.65, 2.5]) {
      const floor = floorAt(x, z);
      b('wood', x, (0.17 + floor) / 2, z, 0.075, 0.17 - floor, 0.075);
    }
    // Original handrail: 124 mm post and rail retain their exact silhouette.
    c('teal', 1.55, 0.8525, 0.83825, 0.062, 1.395, 'y', 10);
    c('teal', 1.55, 1.55, 1.38075, 0.062, 1.085, 'z', 10);
    b('metal', 1.55, 0.147, 0.83825, 0.21, 0.03, 0.21);
    smallLabel(2, 2, -1.085, 0.54, 0.245, 0.65, 0.284);
    plant(cx + 2.03, front - 0.45, 0.132, 0.8);
    bench(cx - 1.7, back + 0.75, 0.132, 0.9);
  } else {
    // Tall four-post care lift is the landmark: original 139.5 mm posts,
    // 3.906 m canopy, diagonal tension rods, centre cylinder and platform.
    bed(-1.822025, 0.0125);
    b('cream', -0.892025, 1.1625, -0.6075, 0.1395, 2.015, 1.085);
    chair(-2.829525, 0.3225);
    careDesk(-0.659525, 0.6325);
    const hx = 2.170775, hz = 0.338;
    for (const x of [hx - 1.0075, hx + 1.0075]) for (const z of [hz - 0.775, hz + 0.775]) {
      b('teal', x, 1.86, z, 0.1395, 3.72, 0.1395);
      b('metal', x, 0.055, z, 0.2, 0.11, 0.2);
    }
    b('cream', hx, 3.813, hz, 2.2475, 0.186, 1.7825);
    b('white', hx, 0.7595, hz, 1.705, 0.279, 1.395);
    b('soft', hx, 0.907, hz, 1.55, 0.016, 1.25);
    for (const z of [hz - 0.775, hz + 0.775]) beam('cream', [hx - 1.0075, 0.31, z], [hx + 1.0075, 3.4875, z], 0.0775);
    c('teal', 1.395775, 1.7825, -0.282, 0.093, 3.565, 'y', 10);
    b('navy', hx - 1.0075, 2.68, hz + 0.875, 0.21, 0.3, 0.11);
    for (const y of [2.61, 2.75]) c(y > 2.7 ? 'soft' : 'green', hx - 1.0075, y, hz + 0.936, 0.031, 0.014, 'z');
    for (const z of [hz - 0.56, hz + 0.56]) {
      b('metal', hx, 1.05, z, 1.45, 0.035, 0.035);
      for (const x of [hx - 0.65, hx + 0.65]) b('metal', x, 0.9775, z, 0.035, 0.145, 0.035);
    }
    plant(cx + 0.68, front - 0.3, 0.132, 0.62);
    bench(cx - 0.1, front - 0.32, 0.132, 0.72);
  }

  // Modest freestanding neighbourhood details fit in the existing room footprint.
  const binX = cx + (id === 233 ? -2.4 : 2.25), binZ = back + 0.5;
  r('accent', binX, 0.36, binZ, 0.3, 0.46, 0.3, 0.025);
  b('roofEdge', binX, 0.6, binZ, 0.32, 0.035, 0.32);
  smallLabel(3, 2, binX, 0.43, binZ + 0.154, 0.24, 0.105);

  // Fit only numerical export rounding, retaining exact centred catalog bounds.
  const parts = allParts(), bounds = parts.filter(p => !p.decal).map(p => p.box);
  const lo = [0, 1, 2].map(k => Math.min(...bounds.map(p => p.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...bounds.map(p => p.max[k])));
  const expected = [row.w, row.h, row.d], scale = expected.map((v, k) => v / (hi[k] - lo[k]));
  if (scale.some(v => Math.abs(1 - v) > 0.004)) throw Error('Detail escaped original catalog bounds: ' + JSON.stringify({ lo, hi, scale }));
  const center = lo.map((v, k) => k === 1 ? v : (v + hi[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - center[i % 3]) * scale[i % 3];
    p.box = { min: p.box.min.map((v, k) => (v - center[k]) * scale[k]), max: p.box.max.map((v, k) => (v - center[k]) * scale[k]) };
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
