// Airport service buildings: keep the measured open shells, the narrow original
// roof strips, and every original workshop machine / tank / shelf in place.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld046-source.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const THEMES = {
  407: { title: 'ULD 항공화물 컨테이너 정비동', accent: P.teal, trim: P.butter, subtitle: 'ULD 정비 · 화물 점검' },
  408: { title: '공항 조류충돌 예방 장비동', accent: P.sage, trim: P.mint, subtitle: '조류 관찰 · 장비 점검' },
  409: { title: '공항 활주로 마찰시험 지원동', accent: P.navy, trim: P.sky, subtitle: '활주로 마찰 · 시료 분석' },
  410: { title: '항공기 소방훈련장', accent: P.clay, trim: P.butter, subtitle: '소방 훈련 · 안전 점검' },
};
const M = { wall: 0, inside: 1, frame: 2, accent: 3, roof: 4, trim: 5, glass: 6,
  dark: 7, steel: 8, wood: 9, tile: 10, atlas: 11, carton: 12, tape: 13,
  leaf: 14, green: 15, pot: 16, lamp: 17, screen: 18 };
const B = (m, ...args) => box(M[m], ...args);
const R = (m, x, y, z, w, h, d, r = .02) => roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 10 });
const C = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(M[m], x, y, z, r, h, { axis, seg, res: 10 });

// Every member embeds the exact same three textures, including a shared large
// Korean signboard atlas. No noisy texture is applied to a wall or a glass pane.
let texturePromise;
const textures = () => texturePromise ??= Promise.all([
  drawing(atlas(), 512, 512), woodTexture('oak', { size: 128, marks: false }),
  tileTexture(P.sand, { count: 8, size: 128, grout: P.cream }),
]);

function atlas() {
  const hex = (c, k = 1) => '#' + c.map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
  const text = (s, x, y, size, color = '#566577') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${color}">${s}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f8f4e8"/>';
  Object.values(THEMES).forEach((t, i) => {
    const y = i * 64;
    svg += `<rect x="1" y="${y + 1}" width="510" height="62" rx="5" fill="${hex(t.accent, .66)}"/><rect x="6" y="${y + 6}" width="500" height="52" rx="3" fill="none" stroke="${hex(t.trim)}" stroke-width="2"/>`;
    svg += text(t.title, 256, y + 43, i === 0 ? 27 : 30, '#fff8e9');
  });
  const icons = [
    '<path d="M10 25L25 12H48V51H10Z" fill="#dfc590" stroke="#5d8090" stroke-width="3"/><path d="M25 12V27H10M29 32H43M29 40H43" stroke="#5d8090" stroke-width="3" fill="none"/>',
    '<path d="M9 35Q21 14 31 30Q44 8 56 26Q42 24 33 39Q22 28 9 35Z" fill="#698f83"/><circle cx="45" cy="22" r="2" fill="#f8f4e8"/>',
    '<path d="M20 6H44L52 58H12Z" fill="#6e8fa6"/><path d="M32 10V20M32 27V37M32 44V54" stroke="#fff4d8" stroke-width="4"/>',
    '<path d="M33 5Q15 25 20 34Q8 31 12 45Q18 63 36 58Q62 51 48 29Q49 41 39 40Q43 24 33 5Z" fill="#ce9678"/><path d="M33 31Q15 49 30 55Q48 56 33 31Z" fill="#edcf8e"/>',
    '<rect x="8" y="9" width="48" height="36" rx="3" fill="#d5e7db" stroke="#63818c" stroke-width="3"/><path d="M17 35L27 25L37 29L48 18M32 46V55M20 56H44" fill="none" stroke="#63818c" stroke-width="3"/>',
    '<path d="M27 8H37V26H54V36H37V54H27V36H10V26H27Z" fill="#719b81"/>',
    '<path d="M32 8L57 53H7Z" fill="#edcf85" stroke="#998254" stroke-width="3"/><path d="M32 21V37M32 42V47" stroke="#7c715d" stroke-width="4"/>',
    '<path d="M12 32L26 46L53 15" fill="none" stroke="#669383" stroke-width="7"/>',
  ];
  icons.forEach((s, i) => { svg += `<g transform="translate(${i * 64} 256)"><rect x="2" y="2" width="60" height="60" rx="5" fill="#e2ede0"/>${s}</g>`; });
  const labels = ['출입', 'ULD', '조류 관찰', '마찰시험', '훈련중', '일반', '재활용', '소화기'];
  const numbers = ['407', '408', '409', '410', '01', '02', '점검', '안전'];
  const tags = ['취급주의', '조류예방', '시험시료', '훈련장비', '검사완료', '점검표', '장비대장', '안전수칙'];
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    svg += `<rect x="${x + 2}" y="322" width="60" height="60" rx="4" fill="#dce9df"/>` + text(labels[i], x + 32, 358, i === 2 ? 12 : 17);
    svg += `<rect x="${x + 2}" y="386" width="60" height="60" rx="5" fill="#5b7285"/>` + text(numbers[i], x + 32, 424, 24, '#fff6df');
    svg += `<rect x="${x + 2}" y="451" width="60" height="58" fill="#fff7e5" stroke="#a6b1a1"/>` + text(tags[i], x + 32, 470, 12);
    for (let j = 0; j < 11; j++) svg += `<rect x="${x + 9 + j * 4}" y="482" width="${j % 3 ? 1 : 3}" height="17" fill="#727c75"/>`;
  }
  return svg + '</svg>';
}

function mark(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = [u / 512, (v + b) / 512, (u + a) / 512, (v + b) / 512, (u + a) / 512, v / 512, u / 512, v / 512];
  return p;
}
const cell = (i, row) => [i * 64, row * 64, 64, 64];

function between(m, a, b, radius, seg = 8) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const p = C(m, 0, 0, 0, radius, length, 'y', seg);
  transform(p, { rotX: Math.asin(d[2] / length) * 180 / Math.PI, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  return transform(p, { move: a.map((v, k) => (v + b[k]) / 2) });
}

function cargoContainer(x, y, z) {
  // The clipped upper corner is the recognisable aircraft ULD profile.
  const outline = [[-.55,-.28],[.55,-.28],[.55,.28],[-.25,.28],[-.55,.03]];
  const positions = [], normals = [], uvs = [], indices = [];
  const face = (points, normal) => {
    const start = positions.length / 3;
    positions.push(...points.flat()); normals.push(...points.flatMap(() => normal));
    uvs.push(...points.flatMap(p => [p[0], p[1]]));
    for (let i = 1; i < points.length - 1; i++) indices.push(start, start + i, start + i + 1);
  };
  for (const side of [-1, 1]) {
    let points = outline.map(([a, b]) => [x + a, y + b, z + side * .37]);
    if (side < 0) points = points.reverse();
    face(points, [0, 0, side]);
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    face([[x+a[0],y+a[1],z+.37], [x+a[0],y+a[1],z-.37], [x+b[0],y+b[1],z-.37], [x+b[0],y+b[1],z+.37]], [dy/length,-dx/length,0]);
  }
  allParts().push({ material: M.steel, positions, normals, uvs, indices, box: bounds(positions) });
  for (const side of [-1, 1]) B('frame', x + side * .39, y - .055, z + .379, .045, .28, .018);
  B('frame', x + .02, y - .22, z + .379, .93, .035, .018);
  mark(cell(1, 5), x + .05, y + .02, z + .378, .45, .20);
  B('dark', x + .38, y - .04, z + .397, .09, .035, .023);
}

function hoseCoil(x, y, z) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const radius of [.12, .18, .24]) for (let i = 0; i < 16; i++) {
    const start = positions.length / 3;
    const angles = [i / 16 * Math.PI * 2, (i + 1) / 16 * Math.PI * 2];
    for (const [a, r] of [[angles[0],radius-.011], [angles[0],radius+.011], [angles[1],radius+.011], [angles[1],radius-.011]]) {
      positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z);
      normals.push(0,0,1); uvs.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    indices.push(start,start+1,start+2, start,start+2,start+3);
  }
  allParts().push({ material: M.trim, positions, normals, uvs, indices, box: bounds(positions) });
}

// Split the inward face off a wall box: no second surface over a wall, and no
// nested interior shell to make the ambient-occlusion bake unnecessarily dark.
function innerFace(part, axis, sign) {
  const outer = [], inside = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3);
    (part.normals[tri[0] * 3 + axis] * sign > .9 ? inside : outer).push(...tri);
  }
  if (!inside.length) return;
  const p = { material: M.inside, positions: [], normals: [], uvs: [], indices: [] }, seen = new Map();
  for (const v of inside) {
    if (!seen.has(v)) {
      seen.set(v, p.positions.length / 3);
      p.positions.push(...part.positions.slice(v * 3, v * 3 + 3));
      p.normals.push(...part.normals.slice(v * 3, v * 3 + 3));
      p.uvs.push(...part.uvs.slice(v * 2, v * 2 + 2));
    }
    p.indices.push(seen.get(v));
  }
  part.indices = outer; p.box = bounds(p.positions); allParts().push(p);
}

export default async function make(row, type) {
  const theme = THEMES[type], originals = originalParts(row.short), sourceFloor = originals[0].box;
  const cx = (sourceFloor.min[0] + sourceFloor.max[0]) / 2, bz = sourceFloor.min[2], front = bz + 4.6;
  const materials = [
    { name: 'Flat warm sand render', color: rgb(P.sand) },
    { name: 'Light workshop interior', color: rgb(P.ivory) },
    { name: 'Cream frames and equipment enamel', color: rgb(P.cream) },
    { name: 'Facility colour', color: rgb(theme.accent, .68) },
    { name: 'Original blue metal roof', color: [.144, .287, .342, 1] },
    { name: 'Facility trim', color: rgb(theme.trim) },
    { name: 'Original clean green glass', color: [.347, .624, .558, 1] },
    { name: 'Rubber and dark cables', color: rgb(P.charcoal, .52) },
    { name: 'Matte grey hardware', color: rgb(P.steel, .62) },
    { name: 'Oak bench and door slats', texture: 1 },
    { name: 'Workshop tile floor', texture: 2 },
    { name: 'Shared Korean signboard atlas', texture: 0 },
    { name: 'Kraft cartons', color: rgb(P.brass, .88) },
    { name: 'Packing tape', color: rgb(P.butter) },
    { name: 'Sage leaves', color: rgb(P.sage, .68) },
    { name: 'Teal leaves', color: rgb(P.teal, .62) },
    { name: 'Terracotta pots', color: rgb(P.clay) },
    { name: 'Warm lamp diffuser', color: rgb(P.butter) },
    { name: 'Control display', color: rgb(P.navy, .42) },
  ];

  const windowRange = type === 408 || type === 409 ? [8, 19] : [5, 16];
  const doorBody = type === 408 || type === 409 ? [5, 6, 7] : [2, 3, 4];
  for (const [i, p] of originals.entries()) {
    if (i === 1 || p.sourceMaterial === 2 || doorBody.includes(i) || i >= windowRange[0] && i <= windowRange[1]) continue;
    const [r, g, b] = p.originalColor, min = p.box.min, max = p.box.max;
    const sourceDoor = Math.abs(r - .138) < .005;
    const doorSlat = Math.abs(r - .617) < .005 && max[2] > front && max[1] < 1.5;
    const doorHandle = Math.abs(r - .658) < .005;
    if (sourceDoor || doorSlat || doorHandle) continue;
    let m = Math.abs(r - .947) < .005 ? 'frame' : Math.abs(r - .863) < .005 ? 'wall'
      : Math.abs(r - .347) < .005 ? 'glass' : Math.abs(r - .617) < .005 ? 'carton'
      : Math.abs(r - .578) < .005 ? 'steel' : 'accent';
    if (min[1] >= 3 && Math.abs(r - .144) < .005) m = 'roof';
    if (type === 410 && min[1] > .65 && max[1] - min[1] < .07) m = 'accent';
    p.material = M[m]; allParts().push(p);
  }

  // Original 18 cm perimeter walls, left open at the front. Windows are actual
  // openings, with clean opaque source panes and visible furnishings inside.
  function backPanel(x, y, w, h) {
    const p = B('wall', x, y, bz + .09, w, h, .18, { res: 1 });
    innerFace(p, 2, 1);
  }
  backPanel(cx, (.12 + 1.65) / 2, 7.2, 1.65 - .12);
  backPanel(cx, (2.38 + 3.12) / 2, 7.2, 3.12 - 2.38);
  let edge = cx - 3.6;
  for (const x of [cx - 1.656, cx, cx + 1.656]) {
    backPanel((edge + x - .415) / 2, 2.015, x - .415 - edge, .73);
    edge = x + .415;
  }
  backPanel((edge + cx + 3.6) / 2, 2.015, cx + 3.6 - edge, .73);
  const bays = type === 407 ? [[bz + 2.472, .98, 2.84], [bz + 2.829, 1.75, 1.67]]
    : type === 408 ? [[bz + 2.472, 1.75, 2.37], null]
    : type === 409 ? [[bz + 2.472, 1.10, 2.22], [bz + 2.829, 1.75, 1.67]]
    : [[.0275, 1.93, 3.0], null];
  for (const [i, side] of [-1, 1].entries()) {
    const x = cx + side * 3.51;
    const panel = (z, d, y = 1.62, h = 3) => {
      if (d <= 0 || h <= 0) return;
      const p = B('wall', x, y, z, .18, h, d, { res: 1 });
      innerFace(p, 0, -side);
    };
    if (!bays[i]) panel(bz + 2.3, 4.6);
    else {
      const [z, d, h] = bays[i], a = z - d / 2, b = z + d / 2;
      panel((bz + a) / 2, a - bz);
      panel((b + front) / 2, front - b);
      panel(z, d, (3.12 + h) / 2, 3.12 - h);
    }
    B('trim', x, 1.62, front - .012, .18, 3, .025);
    B('accent', x, .18, front - .042, .18, .12, .085);
  }
  B('tile', cx, .124, bz + 2.3, 7.17, .008, 4.57, { uv: 3 });

  for (const x of [cx - 1.656, cx, cx + 1.656]) {
    for (const side of [-1, 1]) {
      B('frame', x + side * .3825, 2.015, bz + .02, .065, .73, .30);
      B('frame', x, 2.015 + side * .3325, bz + .02, .70, .065, .30);
    }
    B('glass', x, 2.015, bz - .117, .70, .60, .036);
    B('frame', x, 2.015, bz - .167, .035, .60, .024);
    B('frame', x, 1.9675, bz - .167, .70, .035, .024);
    // Keep the original .92 x .19 sill, including its catalog depth extreme.
    B('frame', x, 1.645, bz - .13, .92, .07, .19);
    B('frame', x, 1.665, bz + .24, .80, .06, .30);
    B('wood', x - .20, 1.79, bz + .23, .14, .19, .16);
    B('trim', x + .03, 1.775, bz + .23, .10, .16, .15);
    B('accent', x + .18, 1.755, bz + .23, .10, .12, .15);
  }

  // Original roof surfaces remain untouched. Only a narrow folded edge and
  // attached sign are added at the FRONT EDGE OF THE BACK STRIP.
  const roofFront = bz + 2.208, curved = type === 407 || type === 410;
  if (!curved) {
    // Thin, projecting frames retain the full original solid-colour glass box.
    for (const side of [-1, 1]) {
      const z = bz + 1.104 + side * .838;
      for (const x of [cx - 1.60, cx - .54, cx + .54, cx + 1.60]) {
        B('frame', x, 3.495, z, .035, .45, .020);
      }
      for (const y of [3.285, 3.705]) B('frame', cx, y, z, 3.24, .03, .020);
    }
  }
  if (curved) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      const x0 = cx + 3.6 * Math.cos(a), x1 = cx + 3.6 * Math.cos(b);
      const y0 = 3 + .75 * Math.sin(a), y1 = 3 + .75 * Math.sin(b);
      const positions = [x0,y0,roofFront, x1,y1,roofFront, x1,y1-.045,roofFront, x0,y0-.045,roofFront];
      allParts().push({ material: M.roof, positions, normals: [0,0,1, 0,0,1, 0,0,1, 0,0,1],
        uvs: [0,0, 1,0, 1,1, 0,1], indices: [0,1,2, 0,2,3], box: bounds(positions) });
    }
  }
  const signY = curved ? 3.29 : 3.12;
  for (const side of [-1, 1]) {
    const top = curved ? 3 + .75 * Math.sqrt(1 - (1.85 / 3.6) ** 2) : 3.27;
    B('steel', cx + side * 1.85, (top + signY) / 2, roofFront - .025, .04, top - signY + .04, .06);
  }
  R('accent', cx, signY, roofFront + .015, 4.66, .46, .10, .025);
  mark([0, (type - 407) * 64, 512, 64], cx, signY, roofFront + .071, 4.53, .375);

  // The door is independent of the open room, just as in the originals. Its
  // 85 cm leaf, 18 mm slats, canopy and frontward normal are retained.
  const dx = row.entrance.x, dz = Math.min(row.entrance.z, row.d / 2 - .075);
  B('frame', dx, .81, dz - .10, 1.01, 1.62, .08);
  R('accent', dx, .79, dz - .033, .85, 1.50, .06, .012);
  for (const s of [-1, 0, 1]) B('wood', dx + s * .255, .76, dz + .008, .018, 1.30, .012);
  B('glass', dx, 1.24, dz + .018, .56, .34, .012);
  B('frame', dx, 1.24, dz + .030, .025, .34, .012);
  B('steel', dx + .25, .79, dz + .045, .035, .27, .05);
  B('steel', dx, .0225, dz - .20, 1.50, .045, .55);
  B('frame', dx, .075, dz - .10, 1.16, .06, .24);
  R('accent', dx, 1.75, dz - .19, 1.35, .10, .50, .016);
  for (let i = 0; i < 6; i++) B('trim', dx - .56 + i * .225, 1.754, dz - .19, .11, .103, .48);
  for (const side of [-1, 1]) B('steel', dx + side * .45, 1.63, dz - .12, .04, .20, .09);
  B('steel', dx, 1.61, dz - .065, .15, .16, .075);
  R('lamp', dx, 1.64, dz - .017, .18, .10, .06, .016);
  B('frame', dx + .61, 1.34, dz - .11, .28, .40, .10);
  B('accent', dx + .62, 1.40, dz - .045, .25, .22, .04);
  mark(cell(type - 407, 6), dx + .62, 1.40, dz - .020, .22, .18);
  mark(cell(0, 5), dx, .98, dz + .022, .20, .15);

  function plant(x, z, y = 0, size = 1) {
    C('pot', x, y + .12 * size, z, .14 * size, .24 * size);
    C('frame', x, y + .24 * size, z, .145 * size, .035 * size);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, px = x + .11 * Math.cos(a) * size, pz = z + .11 * Math.sin(a) * size;
      between('green', [x, y + .25 * size, z], [px, y + (.50 + i % 2 * .05) * size, pz], .018 * size, 5);
      R(i % 2 ? 'leaf' : 'green', px, y + (.48 + i % 2 * .05) * size, pz, .13 * size, .20 * size, .09 * size, .025 * size);
    }
  }
  plant(dx - .89, Math.min(front + .18, row.d / 2 - .20));
  R('trim', dx + .95, .38, front - .12, .30, .50, .33);
  B('accent', dx + .95, .65, front - .12, .33, .045, .36);
  mark(cell(6, 5), dx + .95, .41, front + .051, .21, .14);

  // Back-wall compressor stays inside the source window-sill depth envelope.
  const ax = cx - 2.77, az = bz - .086;
  R('frame', ax, 1.17, az, .66, .46, .16, .016);
  C('steel', ax - .12, 1.17, bz - .177, .16, .018, 'z', 10);
  C('dark', ax - .12, 1.17, bz - .190, .12, .012, 'z', 10);
  for (let j = -2; j <= 2; j++) B('steel', ax - .12, 1.17 + j * .045, bz - .204, .25, .012, .013);
  for (const x of [ax - .24, ax + .24]) B('steel', x, .90, bz - .045, .045, .08, .10);
  between('frame', [ax + .27, 1.36, bz - .08], [ax + .27, 1.70, bz - .08], .022);
  B('frame', ax + .27, 1.70, bz - .025, .045, .045, .13);
  for (const side of [-1, 1]) {
    C('accent', cx + side * 3.43, 1.57, bz - .05, .035, 2.86);
    B('steel', cx + side * 3.43, 2.995, bz + 1.06, .075, .06, 2.20);
    for (const y of [.34, 1.44, 2.54]) B('frame', cx + side * 3.43, y, bz - .03, .10, .035, .07);
  }
  const vx = cx + 2.75, vy = curved ? 3 + .75 * Math.sqrt(1 - (2.75 / 3.6) ** 2) : 3.27;
  C('steel', vx, vy + .075, bz + .53, .105, .17);
  C('frame', vx, vy + .17, bz + .53, .15, .025);

  // A light physically suspended under the retained roof; a small bench under
  // the back windows makes the room useful without hiding its original tools.
  B('accent', cx + .35, 2.91, bz + .73, 1.15, .09, .22);
  B('lamp', cx + .35, 2.855, bz + .73, 1.02, .02, .18);
  for (const x of [cx, cx + .70]) {
    const top = curved ? 3 + .75 * Math.sqrt(1 - ((x - cx) / 3.6) ** 2) : 3.12;
    B('steel', x, (top + 2.955) / 2, bz + .73, .025, top - 2.955, .025);
  }
  const benchX = type === 408 || type === 410 ? cx + 1.72 : cx + .08;
  for (let i = -1; i <= 1; i++) R('wood', benchX, .53, bz + .49 + i * .11, 1.18, .065, .095, .01);
  for (const x of [benchX - .44, benchX + .44]) {
    for (const z of [bz + .37, bz + .61]) B('accent', x, .315, z, .055, .37, .055);
    B('accent', x, .73, bz + .31, .04, .42, .04);
  }
  R('wood', benchX, .83, bz + .30, 1.18, .14, .055, .01);

  function screen(x, y, z, w = .45, h = .27) {
    R('steel', x, y, z, w + .06, h + .06, .07, .012);
    B('screen', x, y, z + .041, w, h, .012);
    mark(cell(4, 4), x, y, z + .050, w * .90, h * .90);
    B('steel', x, y - h * .77, z, .045, h * .55, .045);
  }
  function machinery(x, z) {
    // Original motor ring radius .341 and the 46.5 cm upright stay unchanged.
    C('steel', x + .465, 1.24, z + .584, .265, .025, 'z', 12);
    C('accent', x + .465, 1.24, z + .602, .075, .03, 'z');
    for (const a of [0, 60, 120]) {
      const blade = B('accent', x + .465, 1.24, z + .617, .42, .025, .012);
      transform(blade, { rotZ: a, about: [x + .465, 1.24, z + .617] });
    }
    for (let j = 0; j < 4; j++) B('steel', x - .6975, .97 + j * .13, z + .624, .30, .027, .014);
    B('trim', x - .6975, 1.90, z + .624, .32, .33, .018);
    mark(cell(type - 407, 4), x - .6975, 1.90, z + .639, .25, .25);
    B('frame', x + .13, .41, z + .863, .70, .19, .025);
    mark(cell(type - 407 + 1, 5), x + .13, .41, z + .881, .62, .14);
    for (let i = 0; i < 3; i++) C(i === 0 ? 'leaf' : 'trim', x - .28 + i * .13, .49, z + .886, .025, .015, 'z');
  }
  if (type !== 410) machinery(type === 408 ? cx - 2.6784 : cx + 2.4552, bz + (type === 408 ? 2.472 : 2.829));

  if (type === 407) {
    // Tape and individual shipping labels on all nine original shelf cartons.
    for (const p of originals.filter(p => Math.abs(p.originalColor[0] - .617) < .005 && p.box.max[1] > .8 && p.box.max[2] < front)) {
      const a = p.box.min, b = p.box.max, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
      B('tape', x, b[1] + .004, z, .08, .008, b[2] - a[2] - .02);
      B('tape', x, y, b[2] + .005, .08, b[1] - a[1], .01);
      B('carton', x, a[1] - .008, z, .41, .016, .53);
      mark(cell(0, 7), x + .12, y, b[2] + .012, .20, .17);
    }
  }
  if (type === 407 || type === 409) {
    // The source's two 108.5 mm rails gain feet, retaining their exact diameter.
    for (const z of [bz + 4.3294, bz + 6.0344]) for (const x of [cx - 1.30, cx + 1.30]) {
      C('accent', x, 1.23, z, .036, .85);
    }
    for (let i = 0; i < 6; i++) B('steel', cx - 1.18 + i * .47, .812, bz + 5.18, .055, .012, 1.54);
    mark(cell(type === 407 ? 1 : 3, 5), cx, 1.705, bz + 6.094, .72, .075);
    if (type === 407) {
      cargoContainer(cx - .28, 1.086, bz + 5.18);
    } else {
      // Three original green sample cylinders, with clean caps and paper tags.
      for (const x of [cx - 3.375, cx - 2.6775, cx - 1.98]) {
        C('steel', x, 1.263, bz + 2.472, .13, .016, 'y', 10);
        C('frame', x, 1.658, bz + 2.472, .145, .03, 'y', 10);
        B('frame', x, 1.44, bz + 2.612, .12, .13, .012);
        mark(cell(2, 7), x, 1.44, bz + 2.624, .10, .10);
      }
      mark(cell(2, 4), cx - 2.6775, 1.78, bz + 2.14, .46, .37);
      B('accent', cx + .12, .916, bz + 5.20, .70, .22, .51);
      B('accent', cx - .13, 1.04, bz + 5.20, .075, .26, .12);
      C('steel', cx - .37, 1.11, bz + 5.20, .035, .48, 'x');
      C('dark', cx - .58, 1.11, bz + 5.20, .26, .16, 'x', 12);
      C('steel', cx - .58, 1.11, bz + 5.20, .15, .175, 'x', 12);
      C('trim', cx - .58, 1.11, bz + 5.20, .055, .19, 'x');
      screen(cx + .77, 1.12, bz + 4.71, .35, .22);
    }
  }

  if (type === 408) {
    // A compact observation station beside the source deterrent equipment.
    B('frame', cx + .85, 1.01, bz + 2.45, 1.18, .09, .64);
    for (const x of [cx + .39, cx + 1.31]) B('accent', x, .55, bz + 2.45, .07, .85, .45);
    screen(cx + .60, 1.30, bz + 2.30, .42, .27);
    B('wood', cx + 1.14, 1.075, bz + 2.51, .28, .05, .26);
    mark(cell(1, 4), cx + 1.14, 1.104, bz + 2.51, .23, .23, 'up');
    for (const side of [-1, 1]) {
      C('dark', cx + .64 + side * .075, 1.117, bz + 2.64, .062, .18, 'z', 10);
      C('glass', cx + .64 + side * .075, 1.117, bz + 2.733, .050, .012, 'z', 10);
    }
    B('steel', cx + .64, 1.15, bz + 2.64, .10, .035, .06);
    R('trim', cx + .85, .63, bz + 3.13, .42, .08, .38, .025);
    B('accent', cx + .85, .36, bz + 3.13, .08, .46, .08);
    B('accent', cx + .85, .145, bz + 3.13, .40, .04, .40);
    B('frame', cx + 2.77, 1.99, bz + .205, .76, .64, .04);
    mark(cell(1, 4), cx + 2.77, 1.99, bz + .231, .61, .49);
  }
  if (type === 410) {
    // Two original tanks, all five bands, and their full-height pipework remain.
    const tx = -2.66645, tz = .0275;
    B('frame', tx, 1.22, tz + .84, .64, .35, .03);
    mark(cell(3, 4), tx, 1.22, tz + .862, .43, .28);
    B('trim', tx, 2.24, tz + .84, .69, .25, .03);
    mark(cell(4, 5), tx, 2.24, tz + .862, .57, .17);
    C('frame', -1.27145, 1.27, .825, .13, .035, 'z', 10);
    mark(cell(6, 4), -1.27145, 1.27, .848, .18, .18);
    for (const x of [cx + .78, cx + 1.23, cx + 1.68]) {
      B('accent', x, .15, bz + 3.53, .28, .05, .28);
      C('pot', x, .40, bz + 3.53, .085, .47, 'y', 8);
      B('trim', x, .65, bz + 3.53, .05, .06, .05);
    }
    B('frame', cx + 2.25, 1.29, bz + .205, 1.03, .81, .04);
    mark(cell(3, 4), cx + 2.25, 1.38, bz + .232, .45, .47);
    mark(cell(7, 7), cx + 2.25, 1.06, bz + .234, .74, .16);
    // A compact training hose reel, on a grounded frame beside the tank bay.
    const hx = cx + 1.18, hz = bz + 3.46;
    for (const side of [-1, 1]) {
      B('accent', hx + side * .30, .35, hz, .055, .44, .42);
      B('accent', hx + side * .30, .15, hz, .13, .045, .48);
    }
    C('steel', hx, .66, hz, .28, .36, 'z', 12);
    for (const side of [-1, 1]) C('accent', hx, .66, hz + side * .19, .32, .045, 'z', 12);
    C('trim', hx, .66, hz + .22, .09, .035, 'z');
    hoseCoil(hx, .66, hz + .216);
    between('trim', [hx + .10, .50, hz + .05], [hx + .36, .20, hz + .18], .035);
    between('steel', [hx + .36, .20, hz + .18], [hx + .48, .17, hz + .23], .043);
  }

  // Wall-mounted extinguisher, inspection clipboard and a small interior plant.
  const ex = type === 410 ? cx + .23 : cx + .56;
  B('steel', ex, .61, bz + .245, .20, .55, .13);
  C('pot', ex, .58, bz + .35, .085, .39);
  B('dark', ex, .795, bz + .35, .16, .045, .04);
  between('dark', [ex + .06, .80, bz + .35], [ex + .14, .52, bz + .39], .014, 5);
  mark(cell(7, 5), ex, .60, bz + .443, .12, .17);
  B('trim', ex + .47, 1.14, bz + .208, .36, .44, .035);
  mark(cell(5, 7), ex + .47, 1.14, bz + .231, .31, .38);
  plant(cx + 2.91, bz + .62, .128, .75);

  // Source dimensions differ from the catalog only in the fifth decimal place.
  // Correct those tiny roundoff errors without moving the entrance or details.
  exactBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}

function exactBounds(row) {
  const parts = allParts(), P = parts.flatMap(p => p.positions), b = bounds(P);
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  const origin = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  // An accidental oversized new detail should be fixed in the script, not hidden
  // by squeezing the original massing or its pipes and tank diameters.
  if (scale.some(v => Math.abs(v - 1) > .001)) throw new Error('Detail outside original envelope: ' + JSON.stringify(b));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      let length = 0;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] /= scale[k]; length += p.normals[i + k] ** 2;
      }
      for (let k = 0; k < 3; k++) p.normals[i + k] /= Math.sqrt(length) || 1;
    }
    p.box = bounds(p.positions);
  }
}
