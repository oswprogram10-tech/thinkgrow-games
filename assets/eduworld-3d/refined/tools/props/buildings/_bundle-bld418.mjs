import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { drawing, PALETTE as P, WOODS } from '../../style.mjs';
import { source, smoothWeld, components } from './_bundle-bld418-source.mjs';

export const rgb = (c) => [...c.map((v) => v / 255), 1];

export function meshPart(material, positions, indices, normals = null) {
  const points = Array.from({ length: positions.length / 3 }, (_, i) => positions.slice(i * 3, i * 3 + 3));
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  if (!normals) {
    normals = Array(positions.length).fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3), a = points[ids[0]], b = points[ids[1]], c = points[ids[2]];
      const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) {
      const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= l; normals[i + 1] /= l; normals[i + 2] /= l;
    }
  }
  const part = { material, positions, normals, uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min, max } };
  allParts().push(part);
  return part;
}

export function meshData() { return { positions: [], indices: [], normals: [] }; }

export function appendPolygon(data, points, normal) {
  const start = data.positions.length / 3;
  for (const p of points) { data.positions.push(...p); data.normals.push(...normal); }
  for (let i = 1; i < points.length - 1; i++) data.indices.push(start, start + i, start + i + 1);
}

export function appendQuad(data, points, normal) {
  const start = data.positions.length / 3;
  for (const p of points) { data.positions.push(...p); data.normals.push(...normal); }
  data.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
}

export async function signTexture(title, subtitle, { bg = '#20585e', trim = '#d5b87a', fg = '#fff2d1' } = {}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="160"><rect width="512" height="160" rx="14" fill="${bg}"/><rect x="7" y="7" width="498" height="146" rx="10" fill="none" stroke="${trim}" stroke-width="7"/><text x="256" y="76" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="53" fill="${fg}">${title}</text><text x="256" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${trim}">${subtitle}</text></svg>`;
  return drawing(svg, 512, 160);
}

const SOFT = { seg: 1, res: 10 };
const NAMES = ['워터 큐브', '엘프필하모니', '오디 도서관', '동대문디자인플라자'];
const SUBS = ['수영장 · 물과학 체험', '음악회 · 공연 안내', '책과 함께하는 동네', '디자인 전시 · 문화공간'];

// One shared 512 x 256 name atlas and one shared 256 x 256 detail atlas.
let artwork;
async function textures() {
  if (artwork) return artwork;
  const backgrounds = ['#20585e', '#744337', '#66502c', '#36565a'];
  let nameSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  for (let i = 0; i < 4; i++) {
    nameSvg += `<g transform="translate(0,${i * 64})"><rect width="512" height="64" fill="${backgrounds[i]}"/><rect x="4" y="4" width="504" height="56" rx="4" fill="none" stroke="#dcc08c" stroke-width="3"/><text x="256" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i === 3 ? 29 : 33}" fill="#fff4dc">${NAMES[i]}</text><text x="256" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e8d4aa">${SUBS[i]}</text></g>`;
  }
  nameSvg += '</svg>';
  let details = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f6e6c5"/>';
  for (let i = 0; i < 4; i++) {
    details += `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${backgrounds[i]}"/><text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d3">문화로 ${18 + i}</text></g>`;
  }
  details += '<rect y="64" width="256" height="32" fill="#20585e"/><text x="128" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff1c9">안내 · 출입구</text><rect y="96" width="256" height="32" fill="#364e51"/><text x="128" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0cf">관계자 출입구</text><rect y="128" width="128" height="32" fill="#206453"/><rect x="128" y="128" width="128" height="32" fill="#7d5637"/><text x="64" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff1ca">재활용</text><text x="192" y="152" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff1ca">일반쓰레기</text>';
  // Four role-specific poster panels; each is reused on the front and rear notice cabinet.
  const posterTitles = ['수영 교실', '오늘의 공연', '책 읽는 날', '디자인 전시'];
  const posterColors = ['#6db6bf', '#c68b70', '#cba65f', '#91bcb7'];
  for (let i = 0; i < 4; i++) {
    const x = i * 64;
    details += `<g transform="translate(${x},160)"><rect x="2" y="2" width="60" height="94" rx="3" fill="${posterColors[i]}"/><rect x="5" y="6" width="54" height="83" rx="2" fill="none" stroke="#f8e8bc" stroke-width="2"/><text x="32" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="11" fill="#254a4c">${posterTitles[i]}</text><circle cx="32" cy="49" r="17" fill="#efe2bb"/><path d="M14 65L31 37 49 65M13 77h38M20 83h24" fill="none" stroke="#346568" stroke-width="3"/><text x="32" y="34" text-anchor="middle" font-size="6" fill="#234d4c">CULTURE FOR ALL</text></g>`;
  }
  details += '</svg>';
  artwork = [await drawing(nameSvg, 512, 256), await drawing(details, 256, 256)];
  return artwork;
}

function label(material, rect, x, y, z, w, h, facing = '+z', size = [256, 256]) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect, [tw, th] = size;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, action) {
  const start = allParts().length;
  action();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function materials() {
  const list = [], m = {};
  const add = (name, color, extra = {}) => m[name] = list.push({ name, color, ...extra }) - 1;
  add('cream', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('metal', rgb(P.charcoal.map(v => v * .48)));
  add('steel', rgb(P.steel.map(v => v * .6)));
  add('glass', [.184475, .337164, .376262, 1]);
  add('door', [.06, .18, .20, 1]);
  add('gold', [.6172, .402, .1651, 1]);
  add('wood', rgb(WOODS.oak.base.map(v => v * .65)));
  add('leaf', rgb(P.sage.map(v => v * .50)));
  add('leafLight', rgb(P.mint.map(v => v * .60)));
  add('soil', rgb(WOODS.walnut.base.map(v => v * .28)));
  add('pot', rgb(P.clay.map(v => v * .65)));
  add('lamp', rgb(P.butter));
  add('teal', [.10, .32, .31, 1]);
  add('clay', [.50888, .28744, .20156, 1]);
  add('sky', rgb(P.sky.map(v => v * .65)));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  return { list, m };
}

function importLandmark(row, kind, list) {
  const groups = source(row.short);
  const low = [0, 1, 2].map(k => Math.min(...groups.flatMap(g => g.positions.filter((_, i) => i % 3 === k))));
  const high = [0, 1, 2].map(k => Math.max(...groups.flatMap(g => g.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w / (high[0] - low[0]), row.h / (high[1] - low[1]), row.d / (high[2] - low[2])];
  for (let gi = 0; gi < groups.length; gi++) {
    let g = groups[gi];
    if ((kind === 0 && gi === 2) || (kind === 1 && gi === 7) || (kind === 3 && (gi === 1 || gi === 2))) g = smoothWeld(g);
    const color = [...g.color];
    // Exact flat source hues: no noise textures or artificial tile patterns.
    const material = list.push({ name: `Preserved original ${row.short} surface ${gi}`, color }) - 1;
    // Separate original objects remain separate. A facade-wide bounding box around
    // every disconnected frame would otherwise create false blanket occlusion.
    for (const c of components(g)) {
      const points = c.positions.map((v, i) => {
        const k = i % 3;
        return (v - (k === 1 ? low[k] : (low[k] + high[k]) / 2)) * scale[k];
      });
      meshPart(material, points, c.indices, c.normals).original = true;
    }
  }
}

function wallLamp(m, x, y, z, angle = 0) {
  if (angle === 0) z = originalSurface(x, y) + .002;
  local(x, y, z, angle, () => {
    box(m.metal, 0, 0, .025, .14, .24, .05);
    box(m.lamp, 0, 0, .064, .10, .16, .028);
    box(m.metal, 0, .13, .055, .20, .04, .11);
  });
}

function originalSurface(x, y, back = false, required = true) {
  const hits = [];
  for (const p of allParts().filter(p => p.original)) {
    if (x < p.box.min[0] - .0001 || x > p.box.max[0] + .0001 || y < p.box.min[1] - .0001 || y > p.box.max[1] + .0001) continue;
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(id => p.positions.slice(id * 3, id * 3 + 3));
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(d) < 1e-10) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1 + 1e-5) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
    }
  }
  if (!hits.length) {
    if (!required) return null;
    throw Error(`No source wall behind mounting point (${x}, ${y})`);
  }
  return back ? Math.min(...hits) : Math.max(...hits);
}

function mountingSpacers(m, x, y, z, w, height = .06) {
  const used = new Set();
  for (const side of [-1, 1]) {
    let px = x + side * w * .32, wall = originalSurface(px, y, false, false);
    if (wall === null) { px = x; wall = originalSurface(px, y); }
    if (used.has(px)) continue;
    used.add(px);
    if (z > wall + .004) box(m.metal, px, y, (wall + z) / 2, .055, height, z - wall);
  }
}

function nameSign(m, kind, x, y, z, w, h = .49) {
  box(kind === 1 ? m.clay : kind === 2 ? m.gold : m.teal, x, y, z - .045, w, h, .09);
  label(m.names, [0, kind * 64, 512, 64], x, y, z + .006, w - .045, h - .03, '+z', [512, 256]);
  if (kind !== 3) mountingSpacers(m, x, y, z - .09, w);
}

function address(m, kind, x, y, z) {
  z = Math.max(z, originalSurface(x, y) + .002);
  mountingSpacers(m, x, y, z, .44);
  box(m.metal, x, y, z + .014, .44, .15, .028);
  label(m.labels, [kind % 2 * 128, Math.floor(kind / 2) * 32, 128, 32], x, y, z + .034, .41, .125);
}

function frontDoor(m, row, kind) {
  const z = row.entrance.z, x = row.entrance.x;
  const w = kind === 3 ? 1.62 : 1.47, h = kind === 2 ? 1.76 : 1.86, bottom = kind === 3 ? .16 : .25;
  // The refined dark double door is placed on the catalog entrance plane.
  // Its source surround remains complete behind this shallow replacement assembly.
  for (const s of [-1, 1]) {
    box(m.door, x + s * w / 4, bottom + h / 2, z - .0275, w / 2 - .014, h, .055);
    box(m.glass, x + s * w / 4, bottom + h * .61, z + .006, w / 2 - .12, h * .62, .012);
    box(kind === 1 ? m.gold : m.cream, x + s * (w / 2 + .028), bottom + h / 2, z - .012, .056, h + .07, .055);
    box(m.gold, x + s * .073, bottom + h * .45, z + .023, .023, .32, .022);
    box(m.cream, x + s * w / 4, bottom + h * .45, z + .023, w / 2 - .16, .025, .018);
  }
  box(kind === 1 ? m.gold : m.cream, x, bottom + h + .023, z - .012, w + .11, .056, .055);
  box(m.metal, x, bottom + h / 2, z + .017, .027, h, .018);
  // Existing ground slab carries the new threshold and its narrow, footprint-contained step.
  const front = Math.min(row.d / 2, z + .04), depth = .21;
  box(m.stone, x, .20, front - depth / 2, w + .23, .08, depth);
  box(m.stone, x, .08, front - depth / 2, w + .23, .16, depth);
  box(m.cream, x, .246, front - depth / 2, w + .13, .012, depth - .02);
  label(m.labels, [0, 64, 256, 32], x, bottom + h - .17, z + .027, .75, .09);
}

function foliage(m, x, y, z, scale = 1) {
  const seg = 7, rings = 4, positions = [], normals = [], indices = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const a = -Math.PI / 2 + i * Math.PI / rings, b = j * Math.PI * 2 / seg;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * .18 * scale, y + n[1] * .25 * scale, z + n[2] * .16 * scale);
    normals.push(...n);
    if (i < rings && j < seg) { const k = i * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
  }
  meshPart(m.leaf, positions, indices, normals);
}

function planter(m, x, z, floor = .16, scale = 1) {
  cylinder(m.pot, x, floor + .17 * scale, z, .20 * scale, .34 * scale, { seg: 8, res: 10 });
  cylinder(m.gold, x, floor + .345 * scale, z, .217 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(m.soil, x, floor + .366 * scale, z, .18 * scale, .01, { seg: 8, res: 10 });
  for (let i = 0; i < 3; i++) foliage(m, x + (i - 1) * .09 * scale, floor + (.52 + (i % 2) * .12) * scale, z, scale * .7);
}

function bench(m, x, z, angle = 0, floor = .16) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * .50, .20, -.13, .07, .40, .08);
      box(m.metal, s * .50, .375, 0, .07, .05, .37);
      box(m.metal, s * .50, .55, -.14, .045, .42, .045);
      box(m.metal, s * .60, .57, 0, .045, .045, .40);
    }
    for (let i = 0; i < 4; i++) box(m.wood, 0, .42, -.15 + i * .10, 1.38, .055, .078);
    for (const y of [.59, .72]) box(m.wood, 0, y, -.15, 1.38, .09, .045);
  });
}

function bins(m, x, z, floor = .16) {
  for (let i = 0; i < 2; i++) {
    const px = x + i * .38;
    roundedBox(i ? m.clay : m.teal, px, floor + .29, z, .32, .58, .29, .025, SOFT);
    box(m.metal, px, floor + .595, z, .35, .04, .31);
    box(m.metal, px, floor + .48, z + .152, .19, .06, .014);
    label(m.labels, [i * 128, 128, 128, 32], px, floor + .32, z + .153, .27, .075);
  }
}

function poster(m, kind, x, y, z, angle = 0, floorStand = false) {
  if (!floorStand && angle === 0) mountingSpacers(m, x, y, z - .035, .66, .16);
  local(x, y, z, angle, () => {
    if (floorStand) for (const s of [-1, 1]) {
      box(m.metal, s * .23, -.48, -.015, .045, .96, .07);
      box(m.metal, s * .23, -.93, -.015, .22, .06, .30);
    }
    box(m.metal, 0, 0, 0, .66, .95, .07);
    label(m.labels, [kind * 64, 160, 64, 96], 0, 0, .041, .59, .87);
  });
}

function condenser(m, x, y, z, angle = 0) {
  let depthScale = 1;
  if (angle === 180) {
    const skin = [];
    for (const dx of [-.4, 0, .4]) for (const dy of [-.24, 0, .24]) skin.push(originalSurface(x + dx, y + dy, true));
    z = Math.min(...skin) - .005;
    depthScale = Math.min(1, (z + m.row.d / 2 - .008) / .187);
    if (depthScale < .18) throw Error('Insufficient depth for a wall-mounted condenser');
    for (const side of [-1, 1]) {
      const px = x + side * .29, wall = originalSurface(px, y - .19, true);
      box(m.metal, px, y - .19, (wall + z) / 2, .045, .13, Math.max(.006, wall - z));
    }
  }
  const first = allParts().length;
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * .29, -.255, .075, .04, .045, .15);
      box(m.metal, s * .29, -.17, .02, .04, .15, .04);
    }
    roundedBox(m.cream, 0, 0, .075, .80, .48, .15, .02, SOFT);
    cylinder(m.metal, -.17, 0, .164, .155, .018, { axis: 'z', seg: 12, res: 10 });
    cylinder(m.steel, -.17, 0, .179, .046, .012, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.17, i * .047, .18, .25, .013, .008);
    for (let i = 0; i < 5; i++) box(m.metal, .23, -.14 + i * .07, .158, .19, .015, .012);
    box(m.steel, .44, -.16, .025, .035, .65, .05);
  });
  if (depthScale !== 1) for (const part of allParts().slice(first)) {
    for (let i = 2; i < part.positions.length; i += 3) part.positions[i] = z + (part.positions[i] - z) * depthScale;
    part.box.min[2] = z + (part.box.min[2] - z) * depthScale;
    part.box.max[2] = z + (part.box.max[2] - z) * depthScale;
  }
}

function downpipe(m, x, top, z, angle = 0, floor = .16) {
  local(x, floor, z, angle, () => {
    const h = top - floor;
    cylinder(m.steel, 0, h / 2, .045, .033, h, { seg: 8, res: 10 });
    for (const y of [.3, h / 2, h - .15]) box(m.metal, 0, y, .025, .095, .035, .05);
    box(m.steel, 0, .04, .085, .065, .065, .14);
  });
}

function lowVent(m, x, y, z, w = .72, depth = .38) {
  box(m.steel, x, y, z, w, .028, depth);
  for (let i = 0; i < 5; i++) box(m.metal, x - w * .38 + i * w * .19, y + .018, z, .025, .006, depth * .8);
}

function roofHeight(x, z) {
  const hits = [];
  for (const p of allParts().filter(p => p.original)) {
    if (x < p.box.min[0] || x > p.box.max[0] || z < p.box.min[2] || z > p.box.max[2]) continue;
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(id => p.positions.slice(id * 3, id * 3 + 3));
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-10) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1 + 1e-5) hits.push(u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
  }
  if (!hits.length) throw Error('Roof vent has no supporting roof');
  return Math.max(...hits);
}

function fittedRoofVent(m, x, z, w, depth) {
  const y = roofHeight(x, z) + .016;
  const dx = (roofHeight(x + w / 2, z) - roofHeight(x - w / 2, z)) / w;
  const dz = (roofHeight(x, z + depth / 2) - roofHeight(x, z - depth / 2)) / depth;
  const first = allParts().length;
  lowVent(m, x, y, z, w, depth);
  for (const p of allParts().slice(first)) transform(p, {
    rotX: -Math.atan(dz) * 180 / Math.PI, rotZ: Math.atan(dx) * 180 / Math.PI,
    about: [x, y, z],
  });
}

function rearDoor(m, x, z, bottom = .16) {
  local(x, bottom, z, 180, () => {
    box(m.door, 0, .91, .017, .74, 1.82, .034);
    for (const s of [-1, 1]) box(m.steel, s * .408, .94, .042, .065, 1.88, .045);
    box(m.steel, 0, 1.895, .042, .88, .07, .045);
    box(m.gold, -.25, .94, .048, .028, .20, .024);
    box(m.stone, 0, .035, .06, .95, .07, .18);
    label(m.labels, [0, 96, 256, 32], 0, 2.02, .006, .88, .11);
  });
}

function cube(m, row) {
  const front = 5.85402, back = -6.14598;
  nameSign(m, 0, 0, 3.05, 6.10, 2.92);
  frontDoor(m, row, 0);
  for (const s of [-1, 1]) wallLamp(m, s * .99, 1.94, row.entrance.z - .055);
  address(m, 0, 1.76, 2.34, 5.98);
  poster(m, 0, -2.43, 1.64, 6.035);
  bench(m, 4.6, 6.12);
  planter(m, -1.48, 6.10, .16, .79);
  planter(m, 1.48, 6.10, .16, .79);
  for (const x of [-1.48, 1.48]) box(m.stone, x, .08, 6.10, .35, .16, .35);
  bins(m, -5.95, 6.10);
  for (const x of [-5.95, -5.57]) box(m.stone, x, .08, 6.10, .32, .16, .30);
  condenser(m, 4.25, 1.60, back, 180);
  rearDoor(m, -4.35, back);
  downpipe(m, -6.78, 4.55, back, 180);
  downpipe(m, 6.78, 4.55, back, 180);
  // A thin roof grille sits below the raised translucent-looking roof panels.
  lowVent(m, 5.5, 4.774, -4.14598, .76, .36);
}

function concert(m, row) {
  const front = 4.10, back = -4.10;
  nameSign(m, 1, 0, 3.03, 4.30, 3.48);
  frontDoor(m, row, 1);
  for (const s of [-1, 1]) wallLamp(m, s * 1.00, 2.05, front + .025);
  address(m, 1, 1.90, 2.48, front + .025);
  poster(m, 1, -2.0, 1.62, front + .05);
  poster(m, 1, 3.5, 1.62, front + .05);
  bench(m, -4.82, 4.30);
  planter(m, -1.32, 4.31, .16, .78);
  planter(m, 1.32, 4.31, .16, .78);
  bins(m, 5.62, 4.32);
  condenser(m, 4.45, 2.55, back, 180);
  rearDoor(m, -4.55, back);
  downpipe(m, -6.23, 3.58, back, 180);
  downpipe(m, 6.23, 3.58, back, 180);
  // The large wave roof is retained without rooftop additions on its ridge.
  fittedRoofVent(m, -2.6, -3.3, .66, .35);
}

function readingBay(m, x, z, variant = 0) {
  // Interior silhouettes are shallow but stand clear of the original opaque glazing.
  // The original clean, flat teal pane remains the dominant background.
  box(m.wood, x, 1.05, z, 1.13, .065, .016);
  for (let i = 0; i < 6; i++) {
    const h = .27 + i % 3 * .055, px = x - .44 + i * .17;
    box([m.clay, m.gold, m.teal, m.sky][(i + variant) % 4], px, 1.08 + h / 2, z + .015, .11, h, .018);
    box(m.cream, px, 1.17, z + .028, .072, .016, .008);
  }
}

function library(m, row) {
  const front = 3.375, back = -3.575;
  frontDoor(m, row, 2);
  // Board clears the tallest original screen fin and is fixed back to the upper glazing mullions.
  nameSign(m, 2, 0, 3.56, 3.91, 2.85);
  for (const s of [-1, 1]) wallLamp(m, s * .92, 2.11, 3.76);
  address(m, 2, 1.45, 2.43, 3.66);
  // Individual shelves are visible through the broad gaps between the wooden fins.
  for (let i = 0; i < 4; i++) readingBay(m, -5.58 + i * 3.75, front + .038, i);
  poster(m, 2, -2.25, 1.58, 3.685);
  box(m.gold, 2.15, .92, 3.78, .59, .69, .28);
  mountingSpacers(m, 2.15, .92, 3.64, .59, .35);
  box(m.metal, 2.15, 1.075, 3.931, .43, .075, .026);
  label(m.labels, [2 * 64, 160, 64, 96], 2.15, .78, 3.934, .25, .32);
  bench(m, -4.8, -3.77, 180);
  planter(m, -1.25, 3.67, .16, .55);
  planter(m, 1.25, 3.67, .16, .55);
  bins(m, 4.9, -3.79);
  condenser(m, 4.15, 1.43, back, 180);
  rearDoor(m, -1.6, back);
  downpipe(m, -6.73, 2.05, back, 180);
  downpipe(m, 6.73, 2.05, back, 180);
  // Small louvers lie flat on the original low side roof strip.
  fittedRoofVent(m, -6.2, -2.65, .48, .24);
}

function ddp(m, row) {
  frontDoor(m, row, 3);
  // Two small metal brackets connect the nameboard directly to the original jambs.
  // Its bottom clears the arched fascia and keeps the entrance landmark visible.
  nameSign(m, 3, 0, 2.70, 6.45, 2.72, .38);
  for (const s of [-1, 1]) {
    box(m.metal, s * .975, 2.45, 6.175, .045, .34, .075);
    box(m.metal, s * .975, 2.62, 6.2835, .045, .045, .217);
    wallLamp(m, s * 1.13, 1.82, 5.93);
  }
  address(m, 3, 1.46, 1.60, 5.94);
  poster(m, 3, -3.3, 1.12, 4.9, 0, true);
  bench(m, 4.55, 5.50);
  planter(m, -1.80, 6.24, .16, .85);
  planter(m, 1.80, 6.24, .16, .85);
  bins(m, 5.73, 4.72);
  // A modest service cabinet sits against a lower shell, below the changing skyline.
  condenser(m, -4.53, 1.01, -5.30, 180);
  const x = -4.95, levels = [.19, .55, .91, 1.27, 1.56];
  const points = levels.map(y => [x, y, originalSurface(x, y, true) - .04]);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], dy = b[1] - a[1], dz = b[2] - a[2];
    const cy = (a[1] + b[1]) / 2, cz = (a[2] + b[2]) / 2;
    const pipe = cylinder(m.steel, x, cy, cz, .025, Math.hypot(dy, dz), { seg: 8, res: 10 });
    transform(pipe, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, about: [x, cy, cz] });
    box(m.metal, x, a[1], a[2] + .025, .075, .035, .055);
  }
  // Flat, close-set ventilation slots follow the lower shell's rear surface.
  for (let i = 0; i < 5; i++) {
    const px = -4.05 + i * .10, y = 1.14, z = originalSurface(px, y, true) - .01;
    box(m.metal, px, y, z, .035, .22, .015);
  }
}

function exactBounds(row) {
  const parts = allParts(), low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    if (part.box.min[k] < low[k] - .0001 || part.box.max[k] > high[k] + .0001) {
      throw Error(`${row.short}: part exceeds catalog axis ${k}: ${part.box.min[k]} .. ${part.box.max[k]}, expected ${low[k]} .. ${high[k]}`);
    }
  }
  const actualLow = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const actualHigh = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  for (let k = 0; k < 3; k++) if (Math.abs(actualLow[k] - low[k]) > .0001 || Math.abs(actualHigh[k] - high[k]) > .0001) throw Error('Incorrect exact catalog bounds');
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`${row.short}: ${points} points exceeds 15000`);
  console.log(`Bundle detail: ${points} points; entrance (${row.entrance.x}, ${row.entrance.z}), normal (${row.entrance.nx}, ${row.entrance.nz}); 2 textures`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/cul-(\d+)/)[1]) - 8;
  if (kind < 0 || kind > 3) throw Error('Unexpected bld418 model');
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected entrance normal');
  const { list, m } = materials();
  m.row = row;
  importLandmark(row, kind, list);
  [cube, concert, library, ddp][kind](m, row);
  exactBounds(row);
  return { materials: list, textures: await textures(), bake: { strength: .15, rays: 24, far: .38 } };
}
