// Four skyline landmarks: source silhouettes, crowns, glazing and structural thickness are retained.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld063-source.mjs';

const linear = color => [...color.map(c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];
const LOOKS = {
  13: { accent: 'navy', soft: 'mint', name: '상하이 세계금융센터', subtitle: '전망 안내 · 방문객 입구', doorWidth: 1.5, canopy: 2.39, floor: .16 },
  14: { accent: 'teal', soft: 'butter', name: '진마오 타워', subtitle: '전망대 · 도시 건축 안내', doorWidth: 1.4, canopy: 2.415, floor: .16 },
  15: { accent: 'navy', soft: 'peach', name: '터닝 토르소', subtitle: '건축 전시 · 주민 라운지', doorWidth: 1.25, canopy: 2.54, floor: .14 },
  16: { accent: 'teal', soft: 'lilac', name: '카얀 타워', subtitle: '방문 안내 · 동네 쉼터', doorWidth: 1.3, canopy: 2.46, floor: .16 },
};

let sharedTextures;
async function texturesForBundle() {
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${Object.values(LOOKS).map((l, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" fill="${i % 2 ? '#487b7c' : '#4b607d'}"/>
        <rect x="5" y="4" width="502" height="56" rx="5" fill="none" stroke="${i === 1 ? '#f0dea0' : '#b2decd'}" stroke-width="2"/>
        <text x="256" y="31" text-anchor="middle" fill="#f8f4e8" font-size="${i === 0 ? 27 : 30}" font-family="WenQuanYi Zen Hei">${l.name}</text>
        <text x="256" y="51" text-anchor="middle" fill="#f0dea0" font-size="13" font-family="WenQuanYi Zen Hei">${l.subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8f4e8"/>
      ${[13, 14, 15, 16].map((n, i) => `<g transform="translate(${64 * i} 0)"><rect x="2" y="2" width="60" height="60" rx="6" fill="#5c708c"/><rect x="5" y="5" width="54" height="54" rx="4" fill="none" stroke="#b2decd" stroke-width="1.5"/><text x="32" y="24" text-anchor="middle" font-size="11" font-family="WenQuanYi Zen Hei" fill="#f8f4e8">마천루길</text><text x="32" y="46" text-anchor="middle" font-size="20" fill="#f8f4e8">63-${n}</text></g>`).join('')}
      <g transform="translate(0 64)"><rect x="2" y="2" width="60" height="60" rx="5" fill="#b2decd"/><text x="32" y="26" text-anchor="middle" font-size="16" font-family="WenQuanYi Zen Hei" fill="#4b607d">영업중</text><text x="32" y="44" text-anchor="middle" font-size="9" fill="#4b607d">09:00–18:00</text></g>
      <g transform="translate(64 64)"><rect x="3" y="3" width="122" height="58" rx="5" fill="#f8f4e8" stroke="#78b2b0" stroke-width="3"/><text x="64" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#5c708c">방문 안내</text><text x="64" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">안내 데스크 · 전망대 ↑</text></g>
      <g transform="translate(192 64)"><rect x="3" y="3" width="58" height="58" fill="#f0dea0"/><path d="M32 8L47 32H17Z" fill="#5c708c"/><text x="32" y="28" text-anchor="middle" font-size="18" fill="#f8f4e8">!</text><text x="32" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">설비 점검</text></g>
      <g transform="translate(0 128)"><rect width="128" height="128" fill="#a5cbd0"/><path d="M8 8H120V114H8Z" fill="none" stroke="#b2decd" stroke-width="5"/><path d="M13 11V91H31V11M99 11V91H116V11" fill="#f8f4e8"/><rect x="26" y="87" width="76" height="7" rx="2" fill="#d6b890"/><path d="M35 94V118M91 94V118" stroke="#5c708c" stroke-width="4"/><rect x="48" y="57" width="35" height="26" rx="2" fill="#5c708c"/><rect x="52" y="60" width="27" height="19" fill="#b2decd"/><path d="M66 83V87" stroke="#5c708c" stroke-width="3"/><path d="M35 84V65L43 58" fill="none" stroke="#ce9678" stroke-width="3"/><path d="M37 57H49L45 64H33Z" fill="#f0dea0"/></g>
      <g transform="translate(128 128)"><rect width="128" height="128" fill="#bdd7d5"/><path d="M11 10V92H29V10M101 10V92H117V10" fill="#f8f4e8"/><path d="M25 88H103M25 115H103" stroke="#d6b890" stroke-width="6"/><g fill="#b2decd"><rect x="32" y="65" width="9" height="20"/><rect x="64" y="59" width="11" height="26"/></g><g fill="#ce9678"><rect x="45" y="61" width="10" height="24"/><path d="M84 85L82 70H100L98 85Z"/></g><path d="M90 70V51M90 60Q71 53 84 45M90 59Q108 44 100 39" fill="none" stroke="#78b2b0" stroke-width="6"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 631 }),
    tileTexture(P.cream, { size: 128, count: 3, grout: P.sand, seed: 632 }),
  ]);
  return sharedTextures;
}

const soft = (m, x, y, z, w, h, d, r = .018) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w / 4, h / 4, d / 4), { seg: 1, res: 100 });
const cyl = (m, x, y, z, r, h, options = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 100, ...options });

function atlas(m, x, y, z, w, h, [u, v, sw, sh], facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((a, i) => (i % 2 ? v + a * sh : u + a * sw) / 256);
  return p;
}

function retainSource(row, n, materials) {
  const source = originalParts(row.short), entire = bounds(source.flatMap(p => p.positions));
  const scale = [row.w / (entire.max[0] - entire.min[0]), row.h / (entire.max[1] - entire.min[1]), row.d / (entire.max[2] - entire.min[2])];
  const center = [(entire.min[0] + entire.max[0]) / 2, entire.min[1], (entire.min[2] + entire.max[2]) / 2];
  const materialMap = new Map();
  const door = source.find(p => p.color[0] < .3 && p.box.max[1] < 2.2 && p.box.min[2] > 1);
  const doorShift = row.entrance.z - (door.box.max[2] - center[2]) * scale[2];
  for (const p of source) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    const b = bounds(p.positions);
    // Move the original complete entry assembly 13.25 cm to the catalog threshold.
    // Its jambs remain embedded in the source walls and its canopy stays inside the footprint.
    if (b.min[0] > -1.2 && b.max[0] < 1.2 && b.min[2] > row.entrance.z - .92 && b.max[1] < 2.8) {
      for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += doorShift;
      p.entry = true;
    }
    p.box = bounds(p.positions);
    const key = `${p.color.join('/')}/${p.alpha || ''}`;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `Retained ${n} ${p.sourceMaterial} ${materialMap.size}`, color: p.color, ...(p.alpha ? { alpha: p.alpha } : {}) });
    }
    p.material = materialMap.get(key);
    allParts().push(p);
  }
  return source;
}

function wallZ(source, x, y, front = false) {
  let found = front ? -Infinity : Infinity;
  for (const p of source) {
    if (p.entry || p.box.min[1] > y || p.box.max[1] < y || p.box.min[0] > x || p.box.max[0] < x) continue;
    for (let i = 0; i < p.indices.length; i += 3) {
      const a = p.positions.slice(p.indices[i] * 3, p.indices[i] * 3 + 3), b = p.positions.slice(p.indices[i + 1] * 3, p.indices[i + 1] * 3 + 3), c = p.positions.slice(p.indices[i + 2] * 3, p.indices[i + 2] * 3 + 3);
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-9) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
      if (Math.min(u, v, 1 - u - v) >= -1e-6) {
        const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
        found = front ? Math.max(found, z) : Math.min(found, z);
      }
    }
  }
  if (!Number.isFinite(found)) throw Error(`No source wall at ${x}, ${y}`);
  return found;
}

const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
function surfaceStrip(material, points, normal) {
  const positions = points.flatMap(p => p.map((v, k) => v + normal[k] * .007));
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const forward = cross.reduce((sum, v, k) => sum + v * normal[k], 0) > 0;
  allParts().push({ material, positions, normals: points.flatMap(() => normal), uvs: [0, 0, 1, 0, 1, 1, 0, 1],
    indices: forward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], box: bounds(positions), decal: true });
}

function facadeMullions(n, source, M) {
  const selected = source.filter(p => !p.entry && p.box.max[1] > 2.5 && (
    n === 14 ? p.sourceMaterial === 0 && p.color[0] < .5 : p.sourceMaterial === 2 && p.color[0] > .3
  ));
  for (const p of selected) for (let i = 0; i + 5 < p.indices.length; i += 6) {
    const corners = [], ids = p.indices.slice(i, i + 6);
    for (const index of ids) {
      const v = p.positions.slice(index * 3, index * 3 + 3);
      if (!corners.some(q => q.every((a, k) => Math.abs(a - v[k]) < 1e-5))) corners.push(v);
    }
    if (corners.length !== 4) continue;
    const lowY = Math.min(...corners.map(c => c[1])), highY = Math.max(...corners.map(c => c[1]));
    if (highY - lowY < .5) continue;
    const low = corners.filter(v => Math.abs(v[1] - lowY) < 1e-5), high = corners.filter(v => Math.abs(v[1] - highY) < 1e-5);
    if (low.length !== 2 || high.length !== 2) continue;
    const a = low[0], b = low[1];
    const distance = (q, r) => Math.hypot(q[0] - r[0], q[2] - r[2]);
    if (distance(a, b) < .8) continue;
    const d = distance(a, high[0]) < distance(a, high[1]) ? high[0] : high[1], c = high.find(v => v !== d);
    const normal1 = p.normals.slice(ids[0] * 3, ids[0] * 3 + 3), normal2 = p.normals.slice(ids[3] * 3, ids[3] * 3 + 3);
    if (Math.abs(normal1[1]) > .4 || Math.abs(normal2[1]) > .4) continue;
    // Split each mullion at the source diagonal, so it hugs both triangles of a twisted pane.
    for (const t of n === 16 || n === 15 ? [1 / 3, 2 / 3] : [.25, .5, .75]) {
      const dt = .0105 / distance(a, b), left = t - dt, right = t + dt;
      surfaceStrip(M.frame, [mix(a, b, left), mix(a, b, right), mix(a, c, right), mix(a, c, left)], normal1);
      surfaceStrip(M.frame, [mix(a, c, left), mix(a, c, right), mix(d, c, right), mix(d, c, left)], normal2);
    }
  }
}

function plant(M, x, floor, z, height = .56) {
  cyl(M.clay, x, floor + .11, z, .135, .22);
  cyl(M.sand, x, floor + .224, z, .15, .035);
  cyl(M.dark, x, floor + .241, z, .125, .01);
  box(M.leaf, x, floor + height * .63, z, .021, height * .6, .021);
  for (let i = 0; i < 5; i++) {
    const a = i * 72, y = floor + height * (.55 + (i % 2) * .19);
    const leaf = soft(i % 2 ? M.mint : M.leaf, 0, 0, 0, .11, .21, .065, .026);
    transform(leaf, { rotZ: 38, rotY: a, move: [x + Math.sin(a * Math.PI / 180) * .075, y, z + Math.cos(a * Math.PI / 180) * .075] });
  }
}

function bench(M, x, floor, z, rotation = 0) {
  const start = allParts().length;
  for (const sx of [-1, 1]) {
    box(M.accent, sx * .43, floor + .19, 0, .055, .38, .28);
    box(M.accent, sx * .43, floor + .48, -.115, .045, .52, .04);
  }
  for (const zz of [-.105, 0, .105]) box(M.wood, 0, floor + .4, zz, 1.05, .045, .09, { uv: 1.3 });
  for (const yy of [.56, .7]) box(M.wood, 0, floor + yy, -.13, 1.05, .095, .035, { uv: 1.3 });
  for (const p of allParts().slice(start)) transform(p, { rotY: rotation, move: [x, 0, z] });
}

function entryDetails(row, look, n, source, M) {
  const ex = row.entrance.x, ez = row.entrance.z, dw = look.doorWidth, floor = look.floor;
  const entry = source.filter(p => p.entry), canopyFront = Math.max(...entry.map(p => p.box.max[2]));
  const boardZ = Math.min(row.d / 2 - .035, canopyFront - .012), boardY = n === 15 ? 2.4 : n === 14 ? 2.4 : 2.33;
  const boardW = n === 13 ? 1.98 : n === 14 ? 1.92 : 1.66;
  soft(M.accent, ex, boardY, boardZ, boardW, .29, .045, .015);
  const title = decal(M.sign, ex, boardY, boardZ + .026, boardW - .035, .255, '+z');
  for (let i = 1; i < title.uvs.length; i += 2) title.uvs[i] = (n - 13) / 4 + title.uvs[i] / 4;
  // Keep the source glass doors and their exact pane colour. Thresholds meet y=0 through the original plinth.
  box(M.stone, ex, floor + .022, Math.min(row.d / 2 - .15, ez + .14), dw + .22, .044, .26);
  box(M.tile, ex, floor + .047, ez - .02, dw + .07, .006, .16, { uv: .8 });
  for (const s of [-1, 1]) {
    box(M.brass, ex + s * .16, 1.11, ez + .073, .022, .32, .025);
    box(M.accent, ex + s * (dw / 2 + .072), 1.78, ez + .055, .12, .24, .075);
    soft(M.lamp, ex + s * (dw / 2 + .072), 1.78, ez + .099, .078, .17, .02, .01);
  }
  atlas(M.atlas, ex - dw * .21, 1.47, ez + .004, .24, .18, [0, 64, 64, 64]);
  // The number plate is fixed to the existing right-hand jamb.
  const plateX = dw / 2 + .065;
  box(M.accent, plateX, 1.35, ez + .067, .21, .25, .045);
  atlas(M.atlas, plateX, 1.35, ez + .093, .195, .23, [(n - 13) * 64, 0, 64, 64]);
  // Small fabric stripes on the source canopy, each kept inside its retained outline.
  if (n === 13 || n === 14) {
    for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.soft, (i - 3) * .24, look.canopy + .004, ez - .14, .229, .008, .26);
  }
  // A compact roof ventilator sits on the entry canopy, below the tower silhouette.
  const ventZ = ez - .29, ventY = n === 15 ? 2.48 : look.canopy;
  if (n !== 15) {
    box(M.steel, -.58, ventY + .065, ventZ, .22, .13, .19);
    box(M.accent, -.58, ventY + .138, ventZ, .27, .018, .24);
    for (const x of [-.64, -.58, -.52]) box(M.dark, x, ventY + .15, ventZ, .021, .008, .14);
  }
  // Planting and furniture sit only on the source's existing shallow plinth.
  plant(M, -(dw / 2 + .32), floor, Math.min(row.d / 2 - .18, ez + .03), .58);
  const bx = n === 13 ? 2.46 : n === 14 ? 3.47 : n === 15 ? 1.43 : 3.38;
  const bz = n === 15 ? 2.35 : n === 13 ? .15 : -.25;
  bench(M, bx, floor, bz, n === 15 ? 0 : 90);
  const binX = n === 13 ? -2.45 : n === 14 ? -3.45 : n === 15 ? -1.5 : -3.35;
  const binZ = n === 15 ? 2.35 : n === 13 ? 1.51 : n === 14 ? 3.34 : 2.9;
  soft(M.soft, binX, floor + .23, binZ, .25, .46, .25, .025);
  box(M.accent, binX, floor + .475, binZ, .28, .03, .28);
  box(M.dark, binX, floor + .497, binZ, .13, .008, .047);
  plant(M, n === 13 ? 1.22 : n === 14 ? 2.2 : n === 15 ? -2.25 : 2.05, floor, n === 15 ? 2.25 : Math.min(row.d / 2 - .2, ez + .02), .66);
}

function lobbyWindows(row, n, source, M) {
  const xs = n === 15 ? [-1.22] : n === 14 ? [-1.65, 1.65] : n === 13 ? [-1.5, 1.5] : [-1.28, 1.28];
  const w = n === 14 ? .86 : n === 15 ? .58 : .68, h = n === 14 ? 1.08 : .88, y = 1.29;
  for (const [i, x] of xs.entries()) {
    const sampled = [-1, 1].flatMap(sx => [-1, 1].map(sy => wallZ(source, x + sx * w / 2, y + sy * h / 2, true)));
    const back = Math.min(...sampled) - .012, z = Math.max(...sampled) + .034;
    // Recessed room display: its backing meets the source shell; the full, flat tinted pane sits in front.
    box(M.ivory, x, y, (back + z) / 2, w, h, z - back);
    atlas(M.atlas, x, y, z + .004, w - .06, h - .07, [i % 2 ? 128 : 0, 128, 128, 128]);
    for (const sx of [-1, 1]) box(M.frame, x + sx * (w / 2 - .018), y, z + .022, .036, h + .04, .085);
    for (const sy of [-1, 1]) box(M.frame, x, y + sy * h / 2, z + .022, w + .035, .038, .085);
    decal(M.displayGlass, x, y, z + .046, w - .038, h - .038, '+z');
    box(M.stone, x, y - h / 2 - .04, z + .03, w + .11, .045, .17);
    // Small striped awning is physically connected to the window head, beneath the original tower roofline.
    const hoodY = y + h / 2 + .055, hoodZ = z + .06;
    box(M.accent, x, hoodY, hoodZ, w + .14, .028, .22);
    for (let stripe = 0; stripe < 7; stripe++) {
      decal(stripe % 2 ? M.ivory : M.soft, x + (stripe - 3) * (w + .14) / 7, hoodY + .017, hoodZ, (w + .14) / 7 - .006, .211, 'up');
    }
  }
}

function services(row, source, M) {
  const x = row.w * .16, y = 1.1, wall = wallZ(source, x, y), z = wall - .105;
  soft(M.ivory, x, y, z, .67, .43, .21, .025);
  for (const sx of [-1, 1]) box(M.accent, x + sx * .22, y - .26, wall - .085, .045, .12, .19);
  cyl(M.steel, x - .12, y, z - .113, .155, .018, { axis: 'z', seg: 12 });
  cyl(M.dark, x - .12, y, z - .124, .127, .012, { axis: 'z', seg: 12 });
  for (let i = -2; i <= 2; i++) box(M.ivory, x - .12, y + i * .045, z - .135, .24, .015, .01);
  for (let i = 0; i < 4; i++) box(M.steel, x + .22, y - .095 + .06 * i, z - .111, .13, .019, .018);
  // Short service drain and conduit follow the actual source wall instead of floating beside its twist.
  for (let i = 0; i < 5; i++) {
    const yy = .25 + i * .45, zz = wallZ(source, x + .48, yy) - .027;
    cyl(M.steel, x + .48, yy + .22, zz, .025, .45);
    box(M.accent, x + .48, yy + .14, zz + .017, .08, .035, .065);
  }
  const px = -row.w * .16, py = 1.45, pz = wallZ(source, px, py) - .028;
  box(M.accent, px, py, pz, .34, .37, .056);
  atlas(M.atlas, px, py, pz - .031, .31, .34, [192, 64, 64, 64], '-z');
}

export default async function make(row) {
  const n = Number(row.short.match(/sky-(\d+)/)[1]), look = LOOKS[n];
  if (!look) throw Error(`Unexpected bld063 landmark ${row.short}`);
  const materials = [], source = retainSource(row, n, materials), M = {};
  const flat = (key, color) => { M[key] = materials.length; materials.push({ name: key, color: linear(color) }); };
  for (const key of ['ivory', 'mint', 'sand', 'clay', 'steel', 'brass']) flat(key, P[key]);
  flat('accent', P[look.accent]); flat('soft', P[look.soft]); flat('stone', P.warmGrey);
  flat('dark', P.charcoal); flat('leaf', P.teal); flat('lamp', P.butter);
  M.frame = materials.length;
  materials.push({ name: 'Slim facade mullions', color: n === 16 || n === 15 ? [.9473065, .8713671, .7083758, 1] : [.6307572, .7230551, .6938718, 1] });
  M.displayGlass = materials.length;
  materials.push({ name: 'Clean tinted lobby display glazing', color: n === 16 ? [.5088813, .6795425, .6653873, .22] : [.3762621, .5972018, .6307572, .22], alpha: 'blend' });
  for (const [key, texture] of [['sign', 0], ['atlas', 1], ['wood', 2], ['tile', 3]]) {
    M[key] = materials.length; materials.push({ name: key, texture });
  }
  entryDetails(row, look, n, source, M);
  lobbyWindows(row, n, source, M);
  services(row, source, M);
  facadeMullions(n, source, M);
  return { materials, textures: await texturesForBundle(), bake: { strength: .15 } };
}
