// Six teaching figures: preserve every source component, pose, and linear colour.
// Source triangle soup is welded and its curved surfaces receive smooth normals.
import { readFile } from 'node:fs/promises';
import { allParts, decal } from '../../kit.mjs';
import { PALETTE, fabricTexture, drawing, woodTexture, WOODS } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const key = v => v.map(x => x.toFixed(5)).join(',');
const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const bounds = p => {
  const min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
};

async function source(short) {
  const b = await readFile(ORIGINALS + short + '.glb'), len = b.readUInt32LE(12);
  const gltf = JSON.parse(b.toString('utf8', 20, 20 + len)), bin = b.subarray(28 + len);
  function attribute(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const nc = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: nc }, (_, k) => {
      const off = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || nc * bytes) + k * bytes;
      const n = a.componentType === 5126 ? bin.readFloatLE(off) : bytes === 4 ? bin.readUInt32LE(off) : bytes === 2 ? bin.readUInt16LE(off) : bin[off];
      return a.normalized ? n / (bytes === 1 ? 255 : 65535) : n;
    }));
  }
  const components = [];
  for (const mesh of gltf.meshes) for (const prim of mesh.primitives) {
    const P = attribute(prim.attributes.POSITION), N = attribute(prim.attributes.NORMAL), C = attribute(prim.attributes.COLOR_0);
    const I = prim.indices === undefined ? P.map((_, i) => i) : attribute(prim.indices).flat();
    const parent = P.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const vertices = new Map();
    for (let i = 0; i < P.length; i++) {
      const k = key(P[i]) + '/' + C[i].join(',');
      if (vertices.has(k)) parent[root(i)] = root(vertices.get(k)); else vertices.set(k, i);
    }
    for (let i = 0; i < I.length; i += 3) for (let k = 1; k < 3; k++) parent[root(I[i + k])] = root(I[i]);
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const r = root(I[i]); if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...I.slice(i, i + 3));
    }
    for (const ids of groups.values()) {
      const box = bounds(ids.flatMap(i => P[i]));
      const color = C[ids[0]].slice(0, 3), rgb = color.map(v => Math.round(v * 255));
      const comp = { ids, P, N, color, rgb, ...box, count: ids.length };
      comp.center = box.min.map((v, k) => (v + box.max[k]) / 2);
      comp.size = box.min.map((v, k) => box.max[k] - v);
      components.push(comp);
    }
  }
  return { components, nodes: gltf.nodes };
}

// Printable tiles share one atlas across all six figures. Opaque ivory is
// supplied by the original material factor; white in the atlas adds no tint.
async function printAtlas() {
  const ink = '#506b76', red = '#c67d86', pale = '#ffffff';
  const txt = (s, x, y, size = 18, fill = ink) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle">${s}</text>`;
  const note = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.5" fill="${ink}"/><path d="M${x + 4},${y}v-22l11,5v7" fill="none" stroke="${ink}" stroke-width="2"/>`;
  const tile = (i, inner) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${pale}"/>${inner}</g>`;
  const tiles = [
    txt('음악 시간', 64, 23, 19) + [48, 78, 108].map(y => [0, 5, 10, 15, 20].map(d => `<path d="M13 ${y - d}H115" stroke="${ink}" stroke-width=".8"/>`).join('')).join('') + note(29, 43) + note(61, 38) + note(92, 43) + note(45, 73) + note(79, 68) + note(30, 103) + note(65, 98) + note(98, 103),
    txt('선생님', 64, 41, 21) + txt('음악', 64, 79, 29) + `<path d="M23 101h82" stroke="${red}" stroke-width="4"/>`,
    txt('선생님', 64, 39, 21) + txt('체육', 64, 78, 29) + `<path d="m48 103 10 8 23-22" stroke="${ink}" stroke-width="5" fill="none"/>`,
    txt('선생님', 64, 40, 21) + txt('함께해요', 64, 78, 23) + `<path d="M52 99q-14-14-20 0t20 18q29-13 20-23t-20 5" fill="${red}"/>`,
    txt('함께 해요', 64, 24, 20) + txt('보고 · 듣고', 64, 51, 16) + txt('차근차근', 64, 78, 19) + `<path d="M15 91h98M15 117h98" stroke="${ink}" stroke-width="1.2"/>` + txt('하나씩 해봐요', 64, 108, 14),
    txt('하루 순서', 64, 24, 21) + ['인사해요', '함께 배워요', '정리해요'].map((s, i) => txt(s, 76, 52 + 28 * i, 16) + `<circle cx="21" cy="${46 + 28 * i}" r="8" fill="none" stroke="${ink}" stroke-width="2"/>` + txt(String(i + 1), 21, 51 + 28 * i, 13)).join(''),
    txt('안전하게', 64, 37, 22) + txt('준비 운동', 64, 71, 20) + `<path d="M22 92h84M22 105h65M22 118h78" stroke="${ink}" stroke-width="2"/>`,
    txt('함께 배워요', 64, 41, 19) + `<path d="M24 65q20-12 40 0v42q-20-12-40 0zM64 65q20-12 40 0v42q-20-12-40 0z" fill="none" stroke="${ink}" stroke-width="3"/>`,
    txt('음악', 64, 51, 28) + txt('즐겁게 불러요', 64, 83, 16),
    txt('체육', 64, 51, 28) + txt('함께 움직여요', 64, 83, 16),
    txt('같이', 64, 51, 28) + txt('천천히 해봐요', 64, 83, 16),
    `<path d="M17 37h94M17 47h94M17 57h94M17 67h94M17 77h94" stroke="${ink}" stroke-width="1.2"/>` + note(34, 67) + note(67, 57) + note(99, 62),
    `<path d="M28 25h72v78H28z" stroke="${ink}" stroke-width="3" fill="none"/><path d="M37 45h54M37 59h54M37 73h43" stroke="${ink}" stroke-width="2"/>`,
    `<circle cx="64" cy="54" r="23" fill="none" stroke="${ink}" stroke-width="3"/><path d="M44 70q20-22 40 0M52 47h2M74 47h2" stroke="${ink}" stroke-width="4" fill="none"/>` + txt('좋아요', 64, 105, 20),
    `<path d="M30 79 50 98 98 37" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`,
    txt('01', 64, 78, 40),
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles.map((t, i) => tile(i, t)).join('')}</svg>`, 512, 512);
}

function atlasQuad(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  // These laminated label faces are part of the finished object bounds.
  p.decal = false;
  const ox = (tile % 4) / 4, oy = Math.floor(tile / 4) / 4;
  // Inset by one pixel to keep adjacent tiles outside mipmapped labels.
  p.uvs = p.uvs.map((v, i) => (i % 2 ? oy : ox) + (1 + v * 126) / 512);
  return p;
}

function surfaceZ(c, x, y, front = true) {
  let hit = front ? -Infinity : Infinity;
  for (let i = 0; i < c.ids.length; i += 3) {
    const [a, b, d] = c.ids.slice(i, i + 3).map(j => c.P[j]);
    const den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(den) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / den;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / den;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    hit = front ? Math.max(hit, z) : Math.min(hit, z);
  }
  return Number.isFinite(hit) ? hit : null;
}

function surfacePoly(c, material, xy, front = true) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < xy.length; i++) {
    const [x, y] = xy[i], z = surfaceZ(c, x, y, front); if (z === null) return;
    positions.push(x, y, z + (front ? .00065 : -.00065)); normals.push(0, 0, front ? 1 : -1); uvs.push(i % 2, i > 1 ? 1 : 0);
  }
  for (let i = 1; i < xy.length - 1; i++) indices.push(...(front ? [0, i, i + 1] : [0, i + 1, i]));
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function seam(c, material, pts, width = .0024, front = true) {
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i - 1], [xx, yy] = pts[i], len = Math.hypot(xx - x, yy - y);
    if (!len) continue; const dx = -(yy - y) / len * width / 2, dy = (xx - x) / len * width / 2;
    surfacePoly(c, material, [[x - dx, y - dy], [xx - dx, yy - dy], [xx + dx, yy + dy], [x + dx, y + dy]], front);
  }
}

function dot(c, material, x, y, rx = .0028, ry = rx, front = true) {
  const pts = Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * rx, y + Math.sin(i * Math.PI / 4) * ry]);
  surfacePoly(c, material, pts, front);
}

function importComponent(c, material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], box: { min: [...c.min], max: [...c.max] } };
  // Preserve the leg joints' authored normals: smoothing across their nested
  // shells exaggerates the knees into horizontal bands despite identical mesh
  // bounds. Heads, hair, footwear and sleeves retain the softer treatment.
  const sums = new Map(), flat = c.count <= 36 || c.keepNormals;
  if (!flat) for (const i of c.ids) {
    const k = key(c.P[i]); let sum = sums.get(k); if (!sum) sums.set(k, sum = [0, 0, 0]);
    for (let q = 0; q < 3; q++) sum[q] += c.N[i][q];
  }
  const map = new Map();
  for (const i of c.ids) {
    const n = flat ? c.N[i] : unit(sums.get(key(c.P[i]))), k = key(c.P[i]) + '/' + key(n);
    if (!map.has(k)) {
      map.set(k, part.positions.length / 3); part.positions.push(...c.P[i]); part.normals.push(...n);
      part.uvs.push(c.P[i][0] * 3 + c.P[i][2] * .4, c.P[i][1] * 3);
    }
    part.indices.push(map.get(k));
  }
  allParts().push(part); return part;
}

export default async function make(row) {
  const { components: comps, nodes } = await source(row.short);
  const pe = row.short.includes('physical-education'), music = row.short.includes('music-teacher'), second = row.short.includes('-002-');
  const torso = comps.find(c => c.count === 276 && c.size[1] > .4 && c.size[1] < .5);
  if (!torso) throw new Error('Source torso not identified: ' + row.short);
  const shirtKey = torso.color.join(','), dark = comps.find(c => c.min[1] === 0).color;
  const paper = comps.find(c => c.rgb.join(',') === '218,204,175').color;
  const materials = [], materialMap = new Map();
  const material = (name, color, texture) => {
    const k = color.join(',') + '/' + texture;
    if (!materialMap.has(k)) {
      materialMap.set(k, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    }
    return materialMap.get(k);
  };
  for (const c of comps) {
    const isCloth = c.color.join(',') === shirtKey || c.color.join(',') === dark.join(',') && c.center[1] < 1;
    const isWood = c.rgb.join(',') === '154,108,62';
    c.keepNormals = isCloth && c.center[1] < .95 && [180, 240].includes(c.count);
    c.material = material('Source ' + c.rgb.join('-') + (isCloth ? ' woven cloth' : ''), c.color, isCloth ? 0 : isWood ? 2 : undefined);
    importComponent(c, c.material);
  }
  const line = material('Matching garment stitching', torso.color.map(v => v * .76));
  const light = material('Matching garment edge thread', torso.color.map(v => Math.min(1, v * 1.1)));
  const navy = material('Original blue shoe and ink tone', dark);
  const ivory = material('Original ivory buttons and eye glints', paper);
  const print = material('Original ivory printed labels', paper, 1);
  const cx = torso.center[0], y0 = torso.min[1], y1 = torso.max[1], hh = torso.size[1];
  const sx = torso.size[0];
  // Ribbed neckline, shoulder stitching, short placket, and sewn lower hem.
  const neckY = y1 - hh * .035;
  seam(torso, line, [[cx - sx * .22, neckY], [cx - sx * .13, neckY - .018], [cx, neckY - .026], [cx + sx * .13, neckY - .018], [cx + sx * .22, neckY]], .003);
  seam(torso, light, [[cx - sx * .22, neckY - .006], [cx, neckY - .032], [cx + sx * .22, neckY - .006]], .002);
  for (const sign of [-1, 1]) {
    seam(torso, line, [[cx + sign * sx * .24, y1 - .026], [cx + sign * sx * .42, y1 - .05]], .0022);
    seam(torso, light, [[cx + sign * sx * .33, y0 + hh * .14], [cx + sign * sx * .32, y0 + hh * .27]], .002);
  }
  seam(torso, line, [[cx - sx * .32, y0 + .035], [cx, y0 + .025], [cx + sx * .32, y0 + .035]], .0025);
  seam(torso, line, [[cx, y1 - .05], [cx, y1 - .12]], .003);
  for (const y of [y1 - .065, y1 - .095]) dot(torso, ivory, cx + .008, y, .0028);
  // Back neck binding, two shoulder seams, back yoke and hem.
  seam(torso, line, [[cx - sx * .35, y1 - .06], [cx, y1 - .075], [cx + sx * .35, y1 - .06]], .0022, false);
  seam(torso, line, [[cx - .055, y1 - .015], [cx, y1 - .025], [cx + .055, y1 - .015]], .003, false);
  seam(torso, line, [[cx - sx * .33, y0 + .038], [cx, y0 + .026], [cx + sx * .33, y0 + .038]], .0022, false);
  for (const sign of [-1, 1]) seam(torso, light, [[cx + sign * sx * .37, y0 + .08], [cx + sign * sx * .43, y1 - .1]], .002, false);

  // Original pale chest badge: keep its position, dimensions, and paper tone.
  const badge = comps.find(c => c.count === 36 && c.rgb.join(',') === '218,204,175' && c.center[0] < cx - .06 && c.center[1] > y0 + hh * .55 && c.center[1] < y1 - .06 && c.size[0] > .07 && c.size[0] < .1);
  if (badge) {
    atlasQuad(print, music ? 1 : pe ? 2 : 3, badge.center[0], badge.center[1], badge.max[2] + .0005, badge.size[0] * .94, badge.size[1] * .91);
    for (const x of [-.023, .023]) dot(badge, navy, badge.center[0] + x, badge.max[1] - .006, .0022);
  }
  // Cuffs and sleeve stitching follow the actual original limb surfaces.
  for (const c of comps.filter(c => c.color.join(',') === shirtKey && c.count === 180 && c.size[1] > .07 && c.size[1] < .16 && Math.abs(c.center[0] - cx) > sx * .43)) {
    seam(c, line, [[c.center[0] - c.size[0] * .23, c.center[1]], [c.center[0] + c.size[0] * .23, c.center[1]]], .0024);
    dot(c, ivory, c.center[0], c.center[1] + .012, .0025);
  }
  // Tailored trouser/short side seams and stitched rear pockets.
  for (const c of comps.filter(c => c.count === 240 && c.center[1] < .8 && c.size[1] > .3)) {
    const trouserLight = material('Original garment matching thread', c.color.map(v => Math.min(1, v * 1.16)));
    const trouserDark = material('Original garment pocket stitch', c.color.map(v => v * .77));
    for (const sign of [-1, 1]) seam(c, trouserLight, [[c.center[0] + sign * c.size[0] * .31, c.min[1] + c.size[1] * .12], [c.center[0] + sign * c.size[0] * .35, c.max[1] - c.size[1] * .08]], .0018, false);
    seam(c, trouserDark, [[c.center[0] - c.size[0] * .28, c.max[1] - .075], [c.center[0] - c.size[0] * .24, c.max[1] - .13], [c.center[0], c.max[1] - .145], [c.center[0] + c.size[0] * .24, c.max[1] - .13], [c.center[0] + c.size[0] * .28, c.max[1] - .075]], .0022, false);
    seam(c, trouserDark, [[c.center[0] - c.size[0] * .27, c.min[1] + .024], [c.center[0] + c.size[0] * .27, c.min[1] + .024]], .0022);
  }
  // Shoes retain exactly the original small feet; welt, toe seam and laces are inked onto them.
  const shoes = comps.filter(c => c.min[1] === 0);
  const sole = material('Original blue rubber welt', dark.map(v => v * .76));
  for (const c of shoes) {
    seam(c, sole, [[c.min[0] + .012, c.min[1] + .024], [c.max[0] - .012, c.min[1] + .024]], .006);
    seam(c, light, [[c.min[0] + .025, c.max[1] * .48], [c.max[0] - .025, c.max[1] * .48]], .0023);
    for (let i = 0; i < 3; i++) seam(c, ivory, [[c.center[0] - .019, c.max[1] * (.6 + i * .075)], [c.center[0] + .019, c.max[1] * (.6 + i * .075) + .002]], .0024);
    seam(c, sole, [[c.min[0] + .012, .024], [c.max[0] - .012, .024]], .006, false);
  }
  // Keep the original facial features and add tiny catchlights and ear folds.
  const eyeNodes = nodes.filter(n => n.name?.startsWith('eye.'));
  for (const n of eyeNodes) {
    const [x, y] = n.translation;
    const pupil = comps.find(c => c.count === 72 && c.size[1] < .03 && Math.abs(c.center[0] - x) < .01 && Math.abs(c.center[1] - y) < .02);
    if (pupil) dot(pupil, ivory, pupil.center[0] - .002, pupil.center[1] + .004, .0018, .0022);
  }
  const head = comps.find(c => c.count === 360 && c.center[1] > 1.4);
  if (head) {
    const skinLine = material('Original skin softly shaded folds', head.color.map(v => v * .84));
    for (const c of comps.filter(c => c.count === 144 && c.color.join(',') === head.color.join(',') && c.center[1] > head.center[1] - .05 && c.size[0] > .045 && c.size[0] < .06)) {
      seam(c, skinLine, [[c.center[0] - .005, c.center[1] + .012], [c.center[0] + .005, c.center[1] + .007], [c.center[0] + .005, c.center[1] - .009]], .002);
    }
  }
  // Fine locks sit on the existing hair surfaces: no added head volume and no
  // silhouette changes, including the original ponytail and bob variants.
  const hairColors = new Set(['19,18,17', '30,22,18', '42,38,32', '66,37,20']);
  for (const c of comps.filter(c => hairColors.has(c.rgb.join(',')) && c.count >= 84 && c.center[1] > 1.38)) {
    const hairThread = material('Original hair combed strands', c.color.map(v => Math.min(1, v * 1.22)));
    for (const side of [-1, 0, 1]) {
      const x = c.center[0] + side * c.size[0] * .22;
      seam(c, hairThread, [[x, c.max[1] - c.size[1] * .22], [x + c.size[0] * .035, c.center[1]], [x + c.size[0] * .055, c.min[1] + c.size[1] * .2]], .0019, false);
    }
  }

  // Front-held original folder and communication boards; retain their coloured
  // covers, side bag, existing handles, and each variant's original arrangement.
  if (!pe && !(music && second)) {
    const sheet = comps.find(c => c.count === 36 && c.rgb.join(',') === '218,204,175' && c.size[0] > .24 && c.size[1] > .2 && c.center[2] > .15);
    if (sheet) {
      const bars = comps.filter(c => c.count === 36 && c.rgb.join(',') === '85,109,118' && c.size[0] > .15 && c.center[2] > sheet.center[2]);
      // The old raised horizontal rules remain and frame the smaller print.
      const top = sheet.max[1] - .018, bot = sheet.min[1] + .018;
      atlasQuad(print, music ? 0 : second ? 5 : 4, sheet.center[0], (top + bot) / 2, Math.max(sheet.max[2], ...bars.map(c => c.max[2])) + .0006, sheet.size[0] * .91, (top - bot) * .91);
      // Folded top corner and binder's stitched spine.
      surfacePoly(sheet, ivory, [[sheet.max[0] - .025, sheet.max[1] - .005], [sheet.max[0] - .005, sheet.max[1] - .025], [sheet.max[0] - .005, sheet.max[1] - .005]]);
      seam(sheet, navy, [[sheet.min[0] + .009, sheet.min[1] + .018], [sheet.min[0] + .009, sheet.max[1] - .018]], .0018);
    }
  }
  // Every hip clipboard/pouch keeps its warm original brown, with leather edge
  // stitching, a flap seam, tiny brass fastener, and a sewn utility pocket.
  for (const c of comps.filter(c => c.count === 36 && c.rgb.join(',') === '154,108,62' && c.size[0] > .1 && c.size[1] > .15)) {
    seam(c, ivory, [[c.min[0] + .008, c.min[1] + .012], [c.max[0] - .008, c.min[1] + .012], [c.max[0] - .008, c.max[1] - .012]], .0015);
    seam(c, line, [[c.min[0] + .008, c.max[1] - .036], [c.max[0] - .008, c.max[1] - .036]], .0025);
    dot(c, ivory, c.center[0], c.max[1] - .022, .003);
    if (pe) atlasQuad(print, 6, c.center[0], c.center[1], c.max[2] + .0007, c.size[0] * .73, c.size[1] * .6);
  }
  // The original tall wooden teaching instrument gains finger holes, joint
  // rings and small brass key dots without changing its outline.
  if (music && second || pe && !second) {
    const instrument = comps.find(c => c.rgb.join(',') === '173,141,72' && c.count === 120);
    if (instrument) {
      for (let i = 0; i < 5; i++) dot(instrument, navy, instrument.center[0], instrument.min[1] + instrument.size[1] * (.19 + .115 * i), .003, .0035);
      for (const v of [.1, .84]) seam(instrument, ivory, [[instrument.center[0] - .014, instrument.min[1] + instrument.size[1] * v], [instrument.center[0] + .014, instrument.min[1] + instrument.size[1] * v]], .0027);
    }
  }
  if (pe) {
    const chestPanel = comps.find(c => c.count === 36 && c.rgb.join(',') === '218,204,175' && c.size[0] > .12 && c.size[0] < .14 && c.size[1] > .1 && c.size[1] < .13);
    if (chestPanel && second) atlasQuad(print, 9, chestPanel.center[0], chestPanel.center[1], chestPanel.max[2] + .0005, chestPanel.size[0] * .88, chestPanel.size[1] * .86);
    // Existing cap panel seams, top button, brim topstitch and side vent eyelets.
    const cap = comps.find(c => c.count === 216 && c.color.join(',') === shirtKey);
    if (cap) {
      for (const sign of [-1, 1]) seam(cap, line, [[cap.center[0] + sign * .012, cap.max[1] - .016], [cap.center[0] + sign * .057, cap.max[1] - .05], [cap.center[0] + sign * .1, cap.min[1] + .055]], .002);
      seam(cap, light, [[cap.center[0] - .08, cap.min[1] + .065], [cap.center[0], cap.min[1] + .052], [cap.center[0] + .08, cap.min[1] + .065]], .002);
      for (const sign of [-1, 1]) dot(cap, navy, cap.center[0] + sign * .08, cap.max[1] - .055, .0025);
    }
    // Original whistle and ball retain their positions; add the whistle's mouth
    // slot and the ball valve using original dark blue ink.
    const whistle = comps.find(c => c.count === 36 && c.rgb.join(',') === '85,109,118' && c.size[0] < .07 && c.center[1] > 1.1);
    if (whistle) seam(whistle, navy, [[whistle.center[0] - .012, whistle.center[1]], [whistle.center[0] + .012, whistle.center[1]]], .004);
    const ball = comps.find(c => c.count === 288 && c.rgb.join(',') === '218,204,175' && c.center[1] < 1.1);
    if (ball) dot(ball, navy, ball.center[0] + .055, ball.center[1] + .025, .005);
  }

  // Exact final catalog bounds, including all surface details (not only boxes).
  // The source dimensions are already catalog-sized to 0.00004 m; this removes
  // their rounding and the submillimetre print relief without changing a pose.
  const parts = allParts(), bb = bounds(parts.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((s, i) => s / (bb.max[i] - bb.min[i]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (p.positions[i + k] - bb.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])); p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000-point limit`);
  return {
    materials,
    textures: [await fabricTexture(PALETTE.white.map(() => 255), { size: 128, seed: 206 }), await printAtlas(), await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain * .5 }, { size: 128, marks: false, seed: 206 })],
    // Human scale: short-range soft contact shade avoids darkening whole limbs.
    bake: { far: .09, strength: .18, rays: 32 },
  };
}
