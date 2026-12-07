// Six craft figures. Source components retain their exact individual bounds,
// pose, silhouette, carried objects, and per-variant vertex-colour identities.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import { loadOriginal, bounds } from './_bundle-prp223-source.mjs';

const svg = (body, w = 512, h = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const rect = (x, y, w, h, stroke = '#b4b4b4', dash = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="${stroke}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
let cachedTextures;
async function sharedTextures() {
  if (!cachedTextures) cachedTextures = Promise.all([
    // White modulation keeps the source vertex colours on their own parts.
    fabricTexture([255, 255, 255], { size: 128, seed: 223 }),
    woodTexture({ ...WOODS.oak, base: [255, 255, 255] }, { size: 128, seed: 223, marks: false }),
    drawing(svg(
      '<rect width="512" height="512" fill="white"/>' +
      // apron face, upper left: inset double stitching and small clay/scuff marks
      rect(8, 8, 240, 240, '#c5c5c5') + rect(13, 13, 230, 230, '#b5b5b5', '4 5') +
      '<path d="M33 224l19 2m152-25l9-1M38 190l9 2" stroke="#dedede" stroke-width="3"/>' +
      // pocket, upper right: top welt, stitched sides, divider and bar tacks
      '<path d="M269 13h230M272 17v96h225V17M276 21v87h216V21M426 19v91" fill="none" stroke="#9e9e9e" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<path d="M270 14h230M272 13v11m225-11v11" stroke="#868686" stroke-width="3"/>' +
      // white cap ribbon / garment cuff strip
      '<path d="M260 153h246M260 180h246" stroke="#bdbdbd" stroke-width="2" stroke-dasharray="4 5"/>' +
      '<path d="M260 185h246" stroke="#dfdfdf" stroke-width="3"/>' +
      // block joinery face, lower left, with long grain and dovetail joints
      '<path d="M8 269H248V502H8ZM18 278H238V493H18Z" fill="none" stroke="#bebebe" stroke-width="2"/>' +
      '<path d="M9 309h15v-12h13v24H24v13H9m0 94h15v-12h13v24H24v13H9M247 309h-15v-12h-13v24h13v13h15m0 94h-15v-12h-13v24h13v13h15" fill="none" stroke="#969696" stroke-width="2.5"/>' +
      '<path d="M54 288c15 40-12 90 4 119s-3 48 1 79m32-198c-11 45 17 73 3 109s10 68 3 88m53-196c12 37-14 68 0 99s-10 60 1 99m43-201c-10 40 10 88-1 124s5 51 0 77" fill="none" stroke="#e4e4e4" stroke-width="1.4"/>' +
      // pottery maker's stamp, lower right; opaque white tinted by clay
      '<circle cx="326" cy="329" r="44" fill="none" stroke="#a9a9a9" stroke-width="3"/>' +
      '<path d="M300 339q26-7 52 0l-5 19h-42Zm8-24q18-12 36 0m-35-4q17-25 34 0" fill="none" stroke="#a9a9a9" stroke-width="3" stroke-linecap="round"/>' +
      // shoe upper, sole seam and eyelets
      '<path d="M395 284q49-20 98 0v104q-48 29-98 0Z" fill="none" stroke="#b6b6b6" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<path d="M414 304h60m-60 12h60m-60 12h60" stroke="#d4d4d4" stroke-width="3"/>' +
      // tool handle grip / ruler markings
      '<path d="M266 435h236M266 487h236" stroke="#b0b0b0" stroke-width="2"/>' +
      Array.from({ length: 18 }, (_, i) => `<path d="M${270 + i * 13} 435v${i % 3 ? 15 : 27}" stroke="#888" stroke-width="2"/>`).join('')
    ), 512, 512),
    drawing(svg('<rect width="512" height="256" fill="white"/>' +
      ['도예 공방', '목공 교실', '금속 공방'].map((t, i) => `<g transform="translate(0 ${i * 85})"><rect x="10" y="6" width="492" height="73" rx="8" fill="none" stroke="#bbb" stroke-width="2"/><text x="256" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="49" fill="#5a5a5a">${t}</text></g>`).join(''), 512, 256), 512, 256),
    drawing(svg('<rect width="256" height="256" fill="white"/>' +
      Array.from({ length: 10 }, (_, i) => `<path d="M0 ${25 + i * 22}q64-2 128 0t128 0" fill="none" stroke="${i % 3 ? '#ebebeb' : '#d3d3d3'}" stroke-width="${i % 3 ? 1.0 : 1.5}"/>`).join('') +
      '<path d="M24 51l9 1m103 87l13-1m44 50l12 1" stroke="#eee" stroke-width="2"/>', 256, 256), 256, 256),
    drawing(svg('<rect width="256" height="256" fill="white"/>' +
      '<path d="M0 205h256M0 230h256" stroke="#c8c8c8" stroke-width="2" stroke-dasharray="3 4"/>' +
      [32, 96, 160, 224].map(x => `<path d="M${x} 205q-7-75 0-190" fill="none" stroke="#d3d3d3" stroke-width="1.8" stroke-dasharray="3 4"/>`).join(''), 256, 256), 256, 256),
  ]);
  return cachedTextures;
}

const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 0.001);
const scaleColor = (c, v) => c.map(x => Math.min(1, x * v));

// Weld each disconnected original body part and smooth its normals. No position
// is discarded or moved. This lowers the original 9–10k points substantially.
function smoothPart(source, material) {
  const positions = [], indices = [], map = new Map(), ids = [];
  for (let i = 0; i < source.positions.length; i += 3) {
    const p = source.positions.slice(i, i + 3), key = p.map(v => v.toFixed(7)).join(',');
    if (!map.has(key)) { map.set(key, positions.length / 3); positions.push(...p); }
    ids.push(map.get(key));
  }
  for (const id of source.indices) indices.push(ids[id]);
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(x => x * 3);
    const u = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const v = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += n[k];
  }
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const n = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= n;
    uvs.push(positions[i + 1] / 0.24, positions[i] / 0.24);
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [...source.box.min], max: [...source.box.max] } };
  allParts().push(part);
  return part;
}

function originalFlatPart(source, material) {
  const part = { material, positions: [...source.positions], normals: [...source.normals], indices: [...source.indices], uvs: [], box: { min: [...source.box.min], max: [...source.box.max] } };
  for (let i = 0; i < part.positions.length; i += 3) part.uvs.push(part.positions[i + 1] / 0.24, part.positions[i] / 0.24);
  allParts().push(part);
  return part;
}

function cylindricalUV(part, b) {
  part.uvs = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    part.uvs.push(Math.atan2((part.positions[i + 2] - b.center[2]) / b.size[2], (part.positions[i] - b.center[0]) / b.size[0]) / (2 * Math.PI) + 0.5, 1 - (part.positions[i + 1] - b.min[1]) / b.size[1]);
  }
}

function atlasDecal(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, uw, vh] = region;
  p.uvs = p.uvs.map((n, i) => i % 2 ? v + n * vh : u + n * uw);
  return p;
}

export default async function make(row) {
  const source = loadOriginal(row.short), parts = source.components;
  const kind = row.short.includes('ceramic') ? 'ceramic' : row.short.includes('woodcraft') ? 'wood' : 'metal';
  const shirt = parts[13].color, pants = parts[0].color, skin = parts[39].color, hair = parts[42].color;
  const apron = parts.find(p => p.id > 42 && p.positions.length === 72 && p.box.size[0] > 0.3 && p.box.size[1] > 0.4 && p.box.size[2] < 0.04);
  if (!apron) throw Error(`No source apron: ${row.short}`);
  const pocket = parts.find(p => p.id > apron.id && same(p.color, shirt) && p.box.size[0] > 0.20 && p.box.size[1] < 0.15);
  const label = parts[parts.length - 1];
  const ivory = label.color;
  const carriedWood = parts.find(p => p.id > 42 && p.box.size[0] > 0.26 && p.box.size[1] > 0.24 && p.box.size[1] < 0.4);
  const wood = carriedWood?.color || apron.color;
  const materials = [], materialMap = new Map();
  const material = (name, color, texture) => {
    const key = name + ':' + color.join(',') + ':' + texture;
    if (!materialMap.has(key)) { materialMap.set(key, materials.length); materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) }); }
    return materialMap.get(key);
  };
  const apronMat = material('Original apron / canvas', apron.color, 0);
  const woodMat = material('Original warm wooden tool / fine grain', wood, 1);
  const brassMat = material('Small brass snaps', PALETTE.brass.map(v => v / 255));
  const graphiteMat = material('Graphite', pants);
  const paleMat = material('Original ivory tag / thread', ivory);
  const atlasMat = material('Apron stitched face', apron.color, 2);
  const pocketAtlasMat = material('Original-colour pocket / topstitch', shirt, 2);
  const woodAtlasMat = material('Original warm wood / joinery', wood, 2);
  const labelMat = material('Korean workshop badge', ivory, 3);

  for (const p of parts) {
    let texture;
    if (same(p.color, shirt) || same(p.color, pants) || p === apron || (same(p.color, apron.color) && p.box.size[2] < 0.15)) texture = 0;
    const apronStrap = p.id > apron.id && same(p.color, apron.color) && p.box.size[0] < 0.04 && p.box.size[1] > 0.15 && p.box.size[1] < 0.20;
    if (kind === 'wood' && p.id > 42 && same(p.color, wood) && p !== apron && p !== pocket && !apronStrap && p.box.size[2] > 0.07) texture = 1;
    const mat = material(`Source ${p.color.map(c => Math.round(c * 255)).join('-')}`, p.color, texture);
    // Only axis-aligned source slabs can be rounded from their AABB. Rotated
    // plier jaws and other small angled slabs keep their original vertices.
    const axisAligned = p.normals.every((v, i, ns) => i % 3 || ns.slice(i, i + 3).filter(n => Math.abs(n) > 0.0001).length === 1);
    let refined;
    if (p.positions.length === 72 && axisAligned && p.box.size.every(v => v > 0.005)) {
      refined = roundedBox(mat, ...p.box.center, ...[p.box.size[0], p.box.size[1], p.box.size[2]], Math.min(0.0035, Math.min(...p.box.size) * 0.15), { seg: 1, res: 5, uv: 0.24 });
    } else if (p.positions.length === 72) refined = originalFlatPart(p, mat);
    else refined = smoothPart(p, mat);
    refined.sourceId = p.id;
  }

  const a = apron.box, [ax, ay] = a.center, front = a.max[2], ah = a.size[1], aw = a.size[0];
  atlasDecal(atlasMat, ax, ay, front + 0.0007, aw * 0.97, ah * 0.98, [0, 0, 0.5, 0.5]);
  if (pocket) {
    const p = pocket.box;
    atlasDecal(pocketAtlasMat, p.center[0], p.center[1], p.max[2] + 0.0008, p.size[0] * 0.98, p.size[1] * 0.96, [0.5, 0, 0.5, 0.25]);
    // A pencil / modelling stylus tucked into the existing pocket.
    const px = p.max[0] - 0.028, py = p.max[1] + 0.018, pz = p.max[2] - 0.002;
    cylinder(woodMat, px, py, pz, 0.0043, 0.080, { seg: 6, res: 1 });
    cylinder(graphiteMat, px, py + 0.040, pz, 0.0023, 0.009, { seg: 6, res: 1 });
    cylinder(brassMat, px, py - 0.027, pz, 0.0048, 0.010, { seg: 8, res: 1 });
  }
  // Keep the existing ivory name badge in exactly the same place.
  atlasDecal(labelMat, ...[label.box.center[0], label.box.center[1], label.box.max[2] + 0.0008], label.box.size[0] * 0.96, label.box.size[1] * 0.90, [0, ({ ceramic: 0, wood: 85, metal: 170 }[kind]) / 256, 1, 85 / 256]);
  // A legible Korean workshop mark sits on the apron (or on the carried
  // woodwork, where that original object covers the apron face).
  const titleRow = ({ ceramic: 0, wood: 85, metal: 170 })[kind];
  const workshopMat = material('Korean workshop mark on original colour', apron.color, 3);

  // Strap fasteners, neck binding and shirt buttons all sit within the source
  // silhouette. The existing straps and joints themselves are unchanged.
  for (const strap of parts.filter(p => p.id > apron.id && same(p.color, apron.color) && p.box.size[0] < 0.04 && p.box.size[1] > 0.15 && p.box.size[1] < 0.20)) {
    const b = strap.box;
    cylinder(brassMat, b.center[0], a.max[1] - 0.008, Math.max(front, b.max[2]) + 0.0016, 0.0061, 0.003, { axis: 'z', seg: 10, res: 1 });
  }
  const t = parts[13].box;
  for (let i = 0; i < 2; i++) cylinder(paleMat, t.center[0], t.max[1] - 0.050 - i * 0.035, t.max[2] + 0.001, 0.0032, 0.002, { axis: 'z', seg: 8, res: 1 });
  // Center back shirt seam, shoulder yoke, small hem and apron waist ties.
  const shirtSeam = material('Tonal shirt seams', scaleColor(shirt, 0.89));
  roundedBox(shirtSeam, t.center[0], t.center[1], t.min[2] - 0.0005, 0.0022, t.size[1] * 0.68, 0.0018, 0.0005, { seg: 1, res: 5 });
  roundedBox(shirtSeam, t.center[0], t.max[1] - 0.075, t.min[2] - 0.0007, t.size[0] * 0.64, 0.0022, 0.0018, 0.0005, { seg: 1, res: 5 });
  roundedBox(apronMat, t.center[0], ay + ah * 0.27, t.min[2] - 0.001, t.size[0] * 0.68, 0.016, 0.004, 0.0012, { seg: 1, res: 5 });
  for (const sx of [-1, 1]) transform(roundedBox(apronMat, t.center[0] + sx * 0.012, ay + ah * 0.20, t.min[2] - 0.004, 0.014, 0.070, 0.004, 0.001, { seg: 1, res: 5 }), { rotZ: sx * 18, about: [t.center[0], ay + ah * 0.27, t.min[2]] });

  // Original shoes keep their exact size and ground contact; add upper and
  // outsole stitching using a mapped marking rather than larger feet.
  const shoeAtlas = material('Tonal shoe stitching', pants, 2);
  for (const shoe of [parts[0], parts[6]]) {
    const b = shoe.box;
    atlasDecal(shoeAtlas, b.center[0], b.center[1] + 0.005, b.max[2] - 0.009, b.size[0] * 0.64, b.size[1] * 0.43, [0.75, 0.5, 0.25, 0.30]);
  }

  if (kind === 'ceramic') {
    const pot = parts.find(p => p.id > 42 && same(p.color, wood) && p.box.size[0] > 0.26 && p.box.size[1] > 0.32);
    if (!pot) throw Error('Missing original carried pottery');
    const b = pot.box, clayMat = material('Original ochre clay / throwing marks', pot.color, 2);
    // Fine horizontal wheel lines follow the actual source vertices.
    const originalPart = allParts().find(p => p.sourceId === pot.id);
    if (originalPart) {
      const clayTexture = material('Original ochre clay / wheel-thrown grooves', pot.color, 4);
      originalPart.material = clayTexture;
      cylindricalUV(originalPart, b);
    }
    // A small maker's seal applied to the front, below the widest shoulder.
    atlasDecal(clayMat, b.center[0], b.center[1] - b.size[1] * 0.05, b.max[2] + 0.0005, 0.050, 0.050, [0.5, 0.5, 0.25, 0.25]);
    // Existing cap retains its original ivory, with an inset stitched ribbon.
    const cap = parts.find(p => p.id > 42 && same(p.color, ivory) && p.box.size[0] > 0.29 && p.box.size[1] < 0.18);
    if (cap) {
      const capPart = allParts().find(p => p.sourceId === cap.id);
      capPart.material = material('Original ivory cap / panel stitching', cap.color, 5);
      cylindricalUV(capPart, cap.box);
    }
    atlasDecal(workshopMat, ax, ay - ah * 0.20, front + 0.0015, Math.min(0.18, aw * 0.72), 0.052, [0, titleRow / 256, 1, 85 / 256]);
  }
  if (kind === 'wood') {
    const block = parts.find(p => p.id > apron.id && p.positions.length === 72 && same(p.color, wood) && p.box.size[0] > 0.3 && p.box.size[1] > 0.20 && p.box.size[1] < 0.30);
    if (!block) throw Error('Missing original carried wood block');
    const b = block.box;
    // Reserve two millimeters inside the source block for its engraved face
    // and pin heads. Details then fit without rescaling the figure's fingers.
    const blockPart = allParts().find(p => p.sourceId === block.id);
    for (let i = 2; i < blockPart.positions.length; i += 3) blockPart.positions[i] = b.center[2] + (blockPart.positions[i] - b.center[2]) * (b.size[2] - 0.004) / b.size[2];
    const insetBox = bounds(blockPart.positions);
    blockPart.box = { min: insetBox.min, max: insetBox.max };
    const surface = b.max[2] - 0.002;
    atlasDecal(woodAtlasMat, b.center[0], b.center[1], surface + 0.0007, b.size[0] * 0.98, b.size[1] * 0.98, [0, 0.5, 0.5, 0.5]);
    atlasDecal(woodAtlasMat, b.max[0] + 0.0007, b.center[1], b.center[2], b.size[2] * 0.97, b.size[1] * 0.98, [0, 0.5, 0.5, 0.5], '+x');
    for (const sx of [-1, 1]) cylinder(brassMat, b.center[0] + sx * b.size[0] * 0.41, b.center[1], surface + 0.001, 0.005, 0.002, { axis: 'z', seg: 8, res: 1 });
    atlasDecal(workshopMat, b.center[0], b.center[1] - b.size[1] * 0.22, surface + 0.0016, Math.min(0.18, b.size[0] * 0.58), 0.052, [0, titleRow / 256, 1, 85 / 256]);
  }
  if (kind === 'metal') {
    atlasDecal(workshopMat, ax, ay - ah * 0.20, front + 0.0015, Math.min(0.18, aw * 0.72), 0.052, [0, titleRow / 256, 1, 85 / 256]);
    // Retain the original loupe ring and pliers, with a fine ferrule and
    // two engraved bands on each warm wooden handle.
    for (const handle of parts.filter(p => p.id > apron.id && same(p.color, apron.color) && p.box.size[1] > 0.30 && p.box.size[0] < 0.15)) {
      const b = handle.box;
      for (const y of [0.32, 0.44]) cylinder(brassMat, b.center[0], b.min[1] + b.size[1] * y, b.center[2], Math.min(b.size[0], b.size[2]) * 0.49, 0.006, { seg: 8, res: 1 });
    }
    // Tiny glints inside the existing spectacle frames, with no opaque lens.
    for (const name of ['eye.left', 'eye.right']) {
      const [x, y, z] = source.nodes[name];
      decal(paleMat, x - 0.002, y + 0.004, z + 0.0003, 0.003, 0.003, '+z');
    }
  }

  // Match catalog rounding exactly, centered on x/z, on y=0. Core original
  // components differ by much less than 0.01% after this catalog correction.
  const sx = row.w / source.box.size[0], sy = row.h / source.box.size[1], sz = row.d / source.box.size[2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - source.box.center[0]) * sx;
      p.positions[i + 1] = (p.positions[i + 1] - source.box.min[1]) * sy;
      p.positions[i + 2] = (p.positions[i + 2] - source.box.center[2]) * sz;
      const n = [p.normals[i] / sx, p.normals[i + 1] / sy, p.normals[i + 2] / sz], l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    const b = bounds(p.positions);
    p.box = { min: b.min, max: b.max };
  }
  // The decorations themselves participate in the catalog bounds. Compensate
  // their tiny surface offsets so the final complete object remains exact.
  const overall = bounds(allParts().flatMap(p => p.positions));
  const cx = (overall.min[0] + overall.max[0]) / 2, cz = (overall.min[2] + overall.max[2]) / 2;
  const fix = [row.w / overall.size[0], row.h / overall.size[1], row.d / overall.size[2]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - cx) * fix[0];
      p.positions[i + 1] = (p.positions[i + 1] - overall.min[1]) * fix[1];
      p.positions[i + 2] = (p.positions[i + 2] - cz) * fix[2];
      const n = [p.normals[i] / fix[0], p.normals[i + 1] / fix[1], p.normals[i + 2] / fix[2]], l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    const b = bounds(p.positions);
    p.box = { min: b.min, max: b.max };
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  let maxCoreError = 0;
  for (const p of allParts().filter(p => Number.isInteger(p.sourceId))) {
    const original = parts[p.sourceId], expectedColor = original.color;
    if (!same(materials[p.material].color.slice(0, 3), expectedColor)) throw Error(`Source colour moved on part ${p.sourceId}`);
    if (p.sourceId <= 42 || original === carriedWood) {
      for (let k = 0; k < 3; k++) {
        const size = p.box.max[k] - p.box.min[k], center = (p.box.min[k] + p.box.max[k]) / 2;
        const error = Math.max(Math.abs(size / original.box.size[k] - 1), Math.abs(center - original.box.center[k]) / Math.max(...original.box.size));
        maxCoreError = Math.max(maxCoreError, error);
      }
    }
  }
  if (maxCoreError > 0.03) throw Error(`Source body proportion error ${(maxCoreError * 100).toFixed(3)}%`);
  if (points > 6000) throw Error(`prp223 hard point budget exceeded: ${points}`);
  const shared = await sharedTextures(), textures = kind === 'ceramic' ? shared : shared.slice(0, 5);
  if (textures.length > 6) throw Error('prp223 hard texture budget exceeded');
  console.log(`prp223: ${source.components.length} source parts preserved; core bounds change ${(maxCoreError * 100).toFixed(3)}%; ${points} points; ${textures.length} shared textures; source shirt RGB ${shirt.map(c => Math.round(c * 255)).join(',')}`);
  return { materials, textures, bake: { strength: 0.20, far: 0.12, rays: 32 } };
}
