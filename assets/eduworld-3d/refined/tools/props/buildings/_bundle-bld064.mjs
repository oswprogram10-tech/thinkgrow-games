// SKY-17..20 keep their original shells, roof outlines and structural members.
// Shared atlases and small street details give each landmark a Korean address.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld064-source.mjs';

const LOOKS = {
  17: { name: '아쿠아 타워', accent: 'teal', soft: 'mint', width: 1.4, top: 2.1 },
  18: { name: '킹 파워 마하나콘', accent: 'navy', soft: 'lilac', width: 1.35, top: 2.1 },
  19: { name: '알 함라 타워', accent: 'clay', soft: 'peach', width: 1.3, top: 2.25 },
  20: { name: '중국존', accent: 'teal', soft: 'butter', width: 1.4, top: 2.2 },
};
const linear = color => [...color.map(c => { const v = c / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const soft = (m, x, y, z, w, h, d, r = .018) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w / 4, h / 4, d / 4), { seg: 1, res: 100 });
const cyl = (m, x, y, z, r, h, opts = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 100, ...opts });

let bundleTextures;
async function texturesForBundle() {
  bundleTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${Object.values(LOOKS).map((l, i) => `<g transform="translate(0 ${64 * i})">
        <rect width="512" height="64" fill="${['#487e7e', '#5c708c', '#aa715b', '#487e7e'][i]}"/>
        <rect x="5" y="5" width="502" height="54" rx="6" fill="none" stroke="#f0dea0" stroke-width="2"/>
        <text x="256" y="33" text-anchor="middle" fill="#f8f4e8" font-family="WenQuanYi Zen Hei" font-size="${i === 1 ? 30 : 34}">${l.name}</text>
        <text x="256" y="53" text-anchor="middle" fill="#f0dea0" font-family="WenQuanYi Zen Hei" font-size="13">전망 안내 · 동네 라운지</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8f4e8"/>
      ${[17, 18, 19, 20].map((n, i) => `<g transform="translate(${64 * i} 0)"><rect x="2" y="2" width="60" height="60" rx="6" fill="#5c708c"/><rect x="5" y="5" width="54" height="54" rx="4" stroke="#b2decd" fill="none" stroke-width="1.5"/><text x="32" y="24" text-anchor="middle" font-size="11" fill="#f8f4e8" font-family="WenQuanYi Zen Hei">마천루길</text><text x="32" y="46" text-anchor="middle" font-size="20" fill="#f8f4e8">64-${n}</text></g>`).join('')}
      <g transform="translate(0 64)"><rect x="2" y="2" width="60" height="60" rx="5" fill="#b2decd"/><text x="32" y="28" text-anchor="middle" font-size="17" fill="#5c708c" font-family="WenQuanYi Zen Hei">영업중</text><text x="32" y="46" text-anchor="middle" font-size="10" fill="#5c708c">09:00–18:00</text></g>
      <g transform="translate(64 64)"><rect x="2" y="2" width="124" height="60" rx="5" fill="#f8f4e8" stroke="#78b2b0" stroke-width="3"/><text x="64" y="25" text-anchor="middle" font-size="17" fill="#5c708c" font-family="WenQuanYi Zen Hei">방문 안내</text><text x="64" y="47" text-anchor="middle" font-size="13" fill="#5c708c" font-family="WenQuanYi Zen Hei">안내 데스크 · 전망대 ↑</text></g>
      <g transform="translate(192 64)"><rect x="2" y="2" width="60" height="60" rx="4" fill="#f0dea0"/><path d="M32 8L46 32H18Z" fill="#5c708c"/><text x="32" y="28" text-anchor="middle" font-size="18" fill="#f8f4e8">!</text><text x="32" y="49" text-anchor="middle" font-size="12" fill="#5c708c" font-family="WenQuanYi Zen Hei">설비 점검</text></g>
      <g transform="translate(0 128)"><rect width="128" height="128" fill="#9fc7cc"/><path d="M10 8V94H29V8M99 8V94H118V8" fill="#f8f4e8"/><path d="M24 91H104M31 96V120M96 96V120" stroke="#d6b890" stroke-width="6"/><rect x="47" y="58" width="36" height="28" rx="2" fill="#5c708c"/><rect x="51" y="62" width="28" height="20" fill="#b2decd"/><path d="M65 86V91" stroke="#5c708c" stroke-width="3"/><path d="M37 87V65L45 59" fill="none" stroke="#ce9678" stroke-width="3"/><path d="M39 58H51L47 66H35Z" fill="#f0dea0"/></g>
      <g transform="translate(128 128)"><rect width="128" height="128" fill="#afcecf"/><path d="M10 8V92H28V8M102 8V92H118V8" fill="#f8f4e8"/><path d="M23 90H105M23 116H105" stroke="#d6b890" stroke-width="6"/><rect x="32" y="66" width="11" height="20" fill="#b2decd"/><rect x="47" y="61" width="10" height="25" fill="#ce9678"/><rect x="61" y="63" width="12" height="23" fill="#ccbfe2"/><path d="M86 86L83 71H103L99 86Z" fill="#ce9678"/><path d="M93 71V49M93 59Q73 53 85 43M93 59Q110 46 101 38" fill="none" stroke="#78b2b0" stroke-width="6"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 641 }),
    tileTexture(P.cream, { size: 128, count: 3, grout: P.sand, seed: 642 }),
  ]);
  return bundleTextures;
}

function atlas(m, x, y, z, w, h, [u, v, sw, sh], facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((a, i) => (i % 2 ? v + a * sh : u + a * sw) / 256);
  return p;
}

function retainSource(row, materials) {
  const source = originalParts(row.short), entire = bounds(source.flatMap(p => p.positions));
  const scale = [row.w / (entire.max[0] - entire.min[0]), row.h / (entire.max[1] - entire.min[1]), row.d / (entire.max[2] - entire.min[2])];
  const center = [(entire.min[0] + entire.max[0]) / 2, entire.min[1], (entire.min[2] + entire.max[2]) / 2];
  for (const p of source) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = bounds(p.positions);
  }
  const door = source.find(p => p.color[0] < .3 && p.box.max[1] < 2.4 && p.box.min[2] > 1);
  if (!door) throw Error(`Missing original entrance for ${row.short}`);
  const doorBack = door.box.min[2], shift = row.entrance.z - door.box.max[2];
  const mapped = new Map();
  for (const p of source) {
    const b = p.box;
    if (b.max[1] < 2.7 && b.min[0] > -1.01 && b.max[0] < 1.01 && b.min[2] > doorBack - .9) {
      p.entry = true;
      if (b.min[1] < .23 && b.max[1] > 2 && b.max[2] < doorBack - .001) {
        // Extend the existing vestibule to meet the catalog door plane.
        for (let i = 2; i < p.positions.length; i += 3) if (p.positions[i] > (b.min[2] + b.max[2]) / 2) p.positions[i] += shift;
      } else if (b.max[1] < .24) {
        for (let i = 2; i < p.positions.length; i += 3) if (p.positions[i] > (b.min[2] + b.max[2]) / 2) p.positions[i] = Math.min(row.d / 2 - .035, p.positions[i] + shift);
      } else if (b.min[1] < 2.03 && b.min[2] > doorBack - .08) {
        // Move the source pane, handles, transom and jambs together; canopies stay put.
        for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += shift;
      }
    }
    p.box = bounds(p.positions);
    const key = `${p.color.join('/')}/${p.alpha || ''}`;
    if (!mapped.has(key)) {
      mapped.set(key, materials.length);
      materials.push({ name: `Retained source ${mapped.size}`, color: p.color, ...(p.alpha ? { alpha: p.alpha } : {}) });
    }
    p.material = mapped.get(key);
    allParts().push(p);
  }
  return source;
}

// Intersect the actual source triangles, so fittings touch curved walls as well
// as box facades. Open crown and terrace regions are never filled with walls.
function wallZ(source, x, y, front = false) {
  let found = front ? -Infinity : Infinity;
  for (const p of source) {
    if (p.entry || p.box.min[1] > y || p.box.max[1] < y || p.box.min[0] > x || p.box.max[0] < x) continue;
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(index => p.positions.slice(index * 3, index * 3 + 3));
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

function plant(M, x, z, height = .61) {
  const floor = .16;
  cyl(M.clay, x, floor + .115, z, .135, .23);
  cyl(M.sand, x, floor + .233, z, .15, .035);
  decal(M.dark, x, floor + .252, z, .21, .21, 'up');
  box(M.leaf, x, floor + height * .63, z, .022, height * .65, .022);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5, y = floor + height * (.55 + (i % 2) * .18);
    const leaf = box(i % 2 ? M.mint : M.leaf, 0, 0, 0, .085, .19, .025);
    transform(leaf, { rotZ: 38, rotY: angle * 180 / Math.PI, move: [x + Math.sin(angle) * .075, y, z + Math.cos(angle) * .075] });
    if (i % 2 === 0) box(M.soft, x + Math.sin(angle) * .067, y + .095, z + Math.cos(angle) * .067, .055, .058, .05);
  }
}

function bench(M, x, z, width = 1.02) {
  for (const sx of [-1, 1]) {
    box(M.accent, x + sx * width * .36, .35, z, .055, .38, .28);
    box(M.accent, x + sx * width * .36, .64, z - .12, .045, .54, .04);
  }
  for (const dz of [-.1, 0, .1]) box(M.wood, x, .58, z + dz, width, .05, .085, { uv: 1.3 });
  for (const y of [.73, .86]) box(M.wood, x, y, z - .13, width, .09, .035, { uv: 1.3 });
}

function entry(row, look, n, M) {
  const { x, z } = row.entrance, dw = look.width;
  // The original doors retain their full flat pane, original tint and push bars.
  const boardY = look.top + .145, boardW = dw + .27;
  soft(M.accent, x, boardY, z + .049, boardW, .225, .035, .012);
  const name = decal(M.sign, x, boardY, z + .0705, boardW - .025, .201, '+z');
  for (let i = 1; i < name.uvs.length; i += 2) name.uvs[i] = (n - 17) / 4 + name.uvs[i] / 4;
  atlas(M.atlas, x - dw * .22, 1.77, z + .004, .235, .17, [0, 64, 64, 64]);
  for (const s of [-1, 1]) {
    const lx = x + s * (dw / 2 + .077);
    box(M.accent, lx, 1.92, z + .065, .095, .23, .055);
    soft(M.lamp, lx, 1.92, z + .096, .066, .165, .011, .008);
  }
  const px = x + dw / 2 + .075;
  box(M.accent, px, 1.40, z + .065, .215, .23, .045);
  atlas(M.atlas, px, 1.40, z + .091, .197, .213, [(n - 17) * 64, 0, 64, 64]);
  box(M.tile, x, .225, z + .025, dw + .12, .01, .085, { uv: .7 });
  const pz = Math.min(row.d / 2 - .18, z + .035);
  plant(M, -1.18, pz, n === 19 ? .69 : .61);
  plant(M, 1.18, pz, .56);
  bench(M, row.w * .365, row.d / 2 - .27, n === 19 || n === 17 ? 1.1 : .94);
  const bx = -row.w * .405, bz = row.d / 2 - .24;
  soft(M.soft, bx, .39, bz, .26, .46, .26, .026);
  box(M.accent, bx, .635, bz, .28, .03, .28);
  decal(M.dark, bx, .652, bz, .13, .055, 'up');
}

function lobbyWindows(row, source, M) {
  for (const [i, x] of [-1.67, 1.67].entries()) {
    const y = 1.3, w = .62, h = .82;
    const corners = [-1, 1].flatMap(sx => [-1, 1].map(sy => wallZ(source, x + sx * w / 2, y + sy * h / 2, true)));
    const back = Math.min(...corners) - .009, front = Math.max(...corners) + .025;
    box(M.ivory, x, y, (back + front) / 2, w, h, front - back);
    atlas(M.atlas, x, y, front + .004, w - .045, h - .05, [i % 2 ? 128 : 0, 128, 128, 128]);
    for (const s of [-1, 1]) {
      box(M.frame, x + s * (w / 2 - .016), y, front + .022, .032, h + .035, .07);
      box(M.frame, x, y + s * h / 2, front + .022, w + .032, .032, .07);
    }
    decal(M.displayGlass, x, y, front + .062, w - .035, h - .035, '+z');
    box(M.sand, x, y - h / 2 - .035, front + .024, w + .095, .04, .14);
    const hoodY = y + h / 2 + .055;
    box(M.accent, x, hoodY, front + .06, w + .12, .03, .19);
    for (let s = 0; s < 7; s++) decal(s % 2 ? M.ivory : M.soft, x + (s - 3) * (w + .12) / 7, hoodY + .019, front + .06, (w + .12) / 7 - .004, .182, 'up');
  }
}

function services(row, source, M) {
  const x = row.w * .15, y = 1.18;
  const wallSamples = [-1, 1].flatMap(sx => [-1, 1].map(sy => wallZ(source, x + sx * .32, y + sy * .20)));
  const unitBack = Math.min(...wallSamples) - .009, z = unitBack - .115;
  soft(M.ivory, x, y, z, .64, .4, .23, .02);
  for (const s of [-1, 1]) {
    const bx = x + s * .21, outer = unitBack - .12, inner = wallZ(source, bx, y - .24) + .012;
    box(M.accent, bx, y - .24, (inner + outer) / 2, .04, .12, inner - outer);
  }
  cyl(M.steel, x - .13, y, z - .122, .146, .019, { axis: 'z', seg: 12 });
  cyl(M.dark, x - .13, y, z - .135, .119, .012, { axis: 'z', seg: 12 });
  for (let i = -2; i <= 2; i++) box(M.ivory, x - .13, y + .041 * i, z - .145, .225, .014, .012);
  for (let i = 0; i < 4; i++) box(M.steel, x + .20, y - .095 + .06 * i, z - .119, .12, .017, .014);
  const px = -row.w * .16;
  const plateWall = [-1, 1].flatMap(sx => [-1, 1].map(sy => wallZ(source, px + sx * .15, 1.5 + sy * .17)));
  const plateFront = Math.min(...plateWall) - .025, plateBack = Math.max(...plateWall) + .006;
  box(M.accent, px, 1.5, (plateFront + plateBack) / 2, .3, .34, plateBack - plateFront);
  atlas(M.atlas, px, 1.5, plateFront - .004, .275, .313, [192, 64, 64, 64], '-z');
  const dx = x + .5;
  const pipeNodes = Array.from({ length: 5 }, (_, i) => {
    const yy = .20 + i * .48;
    return [dx, yy, wallZ(source, dx, yy) - .026];
  });
  for (let i = 0; i < 4; i++) {
    const a = pipeNodes[i], b = pipeNodes[i + 1], yy = (a[1] + b[1]) / 2, zz = (a[2] + b[2]) / 2;
    const pipe = cyl(M.steel, dx, yy, zz, .023, Math.hypot(b[1] - a[1], b[2] - a[2]));
    transform(pipe, { rotX: Math.atan2(b[2] - a[2], b[1] - a[1]) * 180 / Math.PI, about: [dx, yy, zz] });
    box(M.accent, dx, yy, zz + .014, .073, .03, .065);
  }
}

const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-5);
function strip(material, points, normal) {
  const positions = points.flatMap(p => p.map((v, k) => v + normal[k] * .008));
  const ab = points[1].map((v, k) => v - points[0][k]), ac = points[2].map((v, k) => v - points[0][k]);
  const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const outward = cross.reduce((s, v, k) => s + v * normal[k], 0) > 0;
  allParts().push({ material, positions, normals: points.flatMap(() => normal), uvs: [0, 0, 1, 0, 1, 1, 0, 1],
    indices: outward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], box: bounds(positions), decal: true });
}

function facadeDetails(n, source, M) {
  const glass = source.filter(p => !p.entry && p.sourceMaterial === 2 && p.color[0] > .3 && p.color[0] < .5);
  if (n === 17) {
    const shell = glass.find(p => p.box.max[1] > 20), b = shell.box;
    const low = b.min[1] + .08, high = b.max[1] - .035;
    for (const axis of [0, 2]) for (const side of [-1, 1]) {
      const across = 2 - axis, width = b.max[across] - b.min[across], count = Math.ceil(width / .65);
      for (let i = 1; i < count; i++) {
        const at = [0, (low + high) / 2, 0];
        at[axis] = (side < 0 ? b.min[axis] : b.max[axis]) + side * .012;
        at[across] = b.min[across] + width * i / count;
        box(M.frame, ...at, axis === 0 ? .025 : .022, high - low, axis === 2 ? .025 : .022);
      }
    }
    return;
  }
  const voxelFaces = new Map();
  for (const p of glass) for (let i = 0; i + 5 < p.indices.length; i += 6) {
    const tri1 = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const tri2 = p.indices.slice(i + 3, i + 6).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const corners = [...tri1];
    for (const v of tri2) if (!corners.some(a => same(a, v))) corners.push(v);
    if (corners.length !== 4) continue;
    const shared = tri1.filter(v => tri2.some(a => same(a, v))).sort((a, b) => a[1] - b[1]);
    if (shared.length !== 2 || shared[1][1] - shared[0][1] < .5) continue;
    const other = corners.filter(v => !shared.some(a => same(a, v))).sort((a, b) => a[1] - b[1]);
    const [a, c] = shared, [b, d] = other;
    const width = Math.hypot(a[0] - b[0], a[2] - b[2]);
    if (width < .15) continue;
    const normal1 = p.normals.slice(p.indices[i] * 3, p.indices[i] * 3 + 3);
    const normal2 = p.normals.slice(p.indices[i + 3] * 3, p.indices[i + 3] * 3 + 3);
    if (Math.abs(normal1[1]) > .35 || Math.abs(normal2[1]) > .35) continue;
    const center = [0, 1, 2].map(k => corners.reduce((s, v) => s + v[k], 0) / 4);
    if (n === 18) {
      const key = center.map(v => v.toFixed(4)).join('/');
      if (voxelFaces.has(key)) voxelFaces.set(key, null);
      else voxelFaces.set(key, { a, b, c, d, normal1, normal2, width });
      continue;
    }
    // Al Hamra is 39 angular strips of 18 rising quads; China Zun is 20
    // horizontal rings of 24 quads. Select complete source columns so a
    // twisting mullion never disappears halfway between two storeys.
    const column = n === 19 ? Math.floor(i / 6 / 18) : (i / 6) % 24;
    if (n === 19 ? column % 5 !== 2 : column % 3 !== 1) continue;
    const left = .5 - .009 / width, right = .5 + .009 / width;
    strip(M.frame, [mix(a, b, left), mix(a, b, right), mix(a, c, right), mix(a, c, left)], normal1);
    strip(M.frame, [mix(a, c, left), mix(a, c, right), mix(d, c, right), mix(d, c, left)], normal2);
  }
  for (const face of voxelFaces.values()) if (face) {
    const { a, b, c, d, normal1, width } = face, left = .5 - .012 / width, right = .5 + .012 / width;
    strip(M.frame, [mix(a, b, left), mix(a, b, right), mix(d, c, right), mix(d, c, left)], normal1);
  }
}

function canopyVent(row, source, M) {
  const x = -.43, z = row.entrance.z - .28;
  const roofAt = (xx, zz) => {
    let roof = -Infinity;
    for (const p of source.filter(p => p.entry && p.box.min[1] > 2.03)) for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
      const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(den) < 1e-10) continue;
      const u = ((b[2] - c[2]) * (xx - c[0]) + (c[0] - b[0]) * (zz - c[2])) / den;
      const v = ((c[2] - a[2]) * (xx - c[0]) + (a[0] - c[0]) * (zz - c[2])) / den;
      if (Math.min(u, v, 1 - u - v) >= -1e-6) roof = Math.max(roof, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
    }
    if (!Number.isFinite(roof)) throw Error('No canopy roof for its ventilator');
    return roof;
  };
  const feet = [-1, 1].flatMap(sx => [-1, 1].map(sz => {
    const xx = x + sx * .095, zz = z + sz * .075;
    return [xx, roofAt(xx, zz), zz];
  }));
  const mount = Math.max(...feet.map(p => p[1])) + .007;
  for (const [xx, yy, zz] of feet) box(M.accent, xx, (yy + mount) / 2, zz, .024, mount - yy + .004, .024);
  box(M.steel, x, mount + .065, z, .24, .13, .20);
  box(M.accent, x, mount + .139, z, .28, .018, .24);
  for (const xx of [-.065, 0, .065]) decal(M.dark, x + xx, mount + .152, z, .025, .16, 'up');
}

export default async function make(row) {
  const n = Number(row.short.match(/sky-(\d+)/)[1]), look = LOOKS[n];
  if (!look) throw Error(`Unexpected bld064 landmark ${row.short}`);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('This source bundle faces +z');
  const materials = [], source = retainSource(row, materials), M = {};
  const flat = (key, color) => { M[key] = materials.length; materials.push({ name: key, color: linear(color) }); };
  for (const key of ['ivory', 'mint', 'sand', 'clay', 'steel', 'brass']) flat(key, P[key]);
  flat('accent', P[look.accent]); flat('soft', P[look.soft]); flat('dark', P.charcoal);
  flat('leaf', P.teal); flat('lamp', P.butter);
  M.frame = materials.length; materials.push({ name: 'Slim warm source-colour window frames', color: n === 19 ? [.8631572, .7764956, .6038273, 1] : [.6307572, .7230551, .6938718, 1] });
  M.displayGlass = materials.length; materials.push({ name: 'Clean aqua lobby glazing', color: [.3762621, .5972018, .6307572, .19], alpha: 'blend' });
  for (const [key, texture] of [['sign', 0], ['atlas', 1], ['wood', 2], ['tile', 3]]) {
    M[key] = materials.length; materials.push({ name: key, texture });
  }
  entry(row, look, n, M);
  lobbyWindows(row, source, M);
  services(row, source, M);
  facadeDetails(n, source, M);
  canopyVent(row, source, M);
  const points = allParts().reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`${row.short} exceeds 15000 points: ${points}`);
  return { materials, textures: await texturesForBundle(), bake: { strength: .15 } };
}
