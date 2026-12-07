// Six neighbourhood-service characters. Each figure is rebuilt from its own
// source mesh and vertex palette; practical labels and stitchwork sit on top.
import { allParts, roundedBox, box, decal } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, drawing } from '../../style.mjs';
import { readSource, colourKey } from './_bundle-prp217-source.mjs';

const SHORTS = new Set([
  'c132-florist-001-v1', 'c132-florist-002-v1',
  'c132-hairdresser-001-v1', 'c132-hairdresser-002-v1',
  'c132-bookshop-clerk-001-v1', 'c132-bookshop-clerk-002-v1',
]);
const GRID = { seg: 1, res: 1.5, uv: 0.12 };
const close = (a, b) => Math.abs(a - b) < 1e-5;
const linearWhite = ((246 / 255 + 0.055) / 1.055) ** 2.4;
const sh = c => c.map(v => v * 0.76);

const measure = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

function sourceMesh(components, materialFor) {
  const groups = new Map();
  for (const c of components) {
    const material = materialFor(c), key = String(material);
    let g = groups.get(key);
    if (!g) { g = { material, positions: [], normals: [], normalSums: [], uvs: [], indices: [], vertices: new Map() }; groups.set(key, g); }
    const remap = new Map();
    for (const old of c.sourceIndices) {
      let next = remap.get(old);
      if (next === undefined) {
        const p = c.positions[old], n = c.normals[old];
        // The source is flat-shaded and stores a copy of each corner for every
        // face. Weld coincident corners and average their normals; positions,
        // triangles, and the outer silhouette remain unchanged.
        const k = p.map(v => v.toFixed(6)).join('/');
        next = g.vertices.get(k);
        if (next === undefined) {
          next = g.positions.length / 3;
          g.vertices.set(k, next);
          g.positions.push(...p); g.normals.push(...n);
          g.normalSums.push([...n]);
          g.uvs.push(p[0] * 2, p[1] * 2);
        } else for (let k = 0; k < 3; k++) g.normalSums[next][k] += n[k];
        remap.set(old, next);
      }
      g.indices.push(next);
    }
  }
  for (const g of groups.values()) {
    for (let i = 0; i < g.normalSums.length; i++) {
      const n = g.normalSums[i], len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) g.normals[i * 3 + k] = n[k] / len;
    }
    delete g.vertices; delete g.normalSums;
    g.box = measure(g.positions);
    allParts().push(g);
  }
}

function label(material, cell, x, y, z, w, h) {
  const p = decal(material, x, y, z, w, h, '+z');
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + 0.025 + p.uvs[i] * 0.95) / 2;
    p.uvs[i + 1] = (row + 0.025 + p.uvs[i + 1] * 0.95) / 2;
  }
  return p;
}

async function labelAtlas() {
  const cards = [
    ['꽃집', '오늘의 꽃', '#b27d96'],
    ['미용실', '정성스런 손질', '#557e89'],
    ['책방', '함께 읽어요', '#687d55'],
    ['우리 동네', '반가워요!', '#b58b50'],
  ];
  const cells = cards.map(([title, subtitle, accent], i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 256;
    return `<g transform="translate(${x} ${y})"><rect x="10" y="10" width="236" height="236" rx="24" fill="#f8f3e6" stroke="${accent}" stroke-width="9"/><path d="M35 61h186" stroke="${accent}" stroke-width="7" stroke-linecap="round"/><text x="128" y="131" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" font-weight="bold" fill="#394c53">${title}</text><text x="128" y="177" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#5d6257">${subtitle}</text><circle cx="128" cy="211" r="7" fill="${accent}"/></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

function roundedLine(material, x, y, z, w, h, d, r = 0.0012) {
  roundedBox(material, x, y, z, w, h, d, r, GRID);
}

function stitchPanel(material, panel) {
  const front = panel.max[2] + 0.001;
  const insetX = panel.size[0] * 0.075, insetY = panel.size[1] * 0.045;
  const w = panel.size[0] - insetX * 2, h = panel.size[1] - insetY * 2;
  const line = 0.0016;
  // Four fine inset seams and spaced thread marks leave the source panel clear.
  box(material, panel.centre[0], panel.max[1] - insetY, front, w, line, 0.0012);
  box(material, panel.centre[0], panel.min[1] + insetY, front, w, line, 0.0012);
  for (const s of [-1, 1]) box(material, panel.centre[0] + s * (panel.size[0] / 2 - insetX), panel.centre[1], front, line, h, 0.0012);
  for (let i = 0; i < 7; i++) {
    const x = panel.centre[0] - w * 0.38 + i * w * 0.76 / 6;
    box(material, x, panel.max[1] - insetY - 0.009, front + 0.001, 0.0024, 0.0012, 0.001);
  }
}

function overallFit(row) {
  const solids = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of solids) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    p.box = measure(p.positions);
  }
  // Decals are authored in source coordinates. Apply the same measured fit so they sit flush.
  for (const p of allParts().filter(p => p.decal)) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    p.box = measure(p.positions);
  }
}

export default async function make(row) {
  if (!SHORTS.has(row.short)) throw new Error(`Unknown prp217 character: ${row.short}`);
  const { components: cs } = readSource(row.short);
  const labelName = row.short.includes('florist') ? '꽃집' : row.short.includes('hairdresser') ? '미용실' : '책방';
  const roleCell = labelName === '꽃집' ? 0 : labelName === '미용실' ? 1 : 2;
  const shirt = cs.find(c => c.size[1] > 0.4 && c.size[0] > 0.34 && c.centre[1] > row.h * 0.55 && c.centre[1] < row.h * 0.76);
  const apron = cs.find(c => colourKey(c.colour) === '218,204,175' && c.size[0] > 0.30 && c.size[1] > 0.43 && c.size[2] < 0.06);
  const trousers = cs.find(c => colourKey(c.colour) === '25,38,50' && c.size[1] > 0.65 && c.centre[1] < 0.7);
  if (!shirt || !apron || !trousers) throw new Error(`${row.short}: source garment components not found`);

  const hair = cs.find(c => colourKey(c.colour) !== colourKey(shirt.colour) && c.centre[1] > row.h * 0.93 && c.size[0] > 0.2 && c.size[1] > 0.09);
  const materialList = [], materialsByKey = new Map();
  const neutral = c => [...c.map(v => v / linearWhite), 1];
  const material = (rgb, texture = undefined, suffix = '') => {
    const id = colourKey(rgb) + ':' + (texture ?? 'plain') + ':' + suffix;
    if (materialsByKey.has(id)) return materialsByKey.get(id);
    const index = materialList.length;
    materialList.push({ name: suffix || `Source ${colourKey(rgb)}`, color: texture === undefined ? [...rgb, 1] : neutral(rgb), ...(texture === undefined ? {} : { texture }) });
    materialsByKey.set(id, index);
    return index;
  };
  const shirtColor = shirt.colour.slice(0, 3), trouserColor = trousers.colour.slice(0, 3), apronColor = apron.colour.slice(0, 3);
  const hairColor = hair?.colour.slice(0, 3);
  const mapSourceMaterial = c => {
    const colorKey = colourKey(c.colour), low = c.centre[1] < row.h * 0.6 && c.size[1] > 0.2;
    const apronPanel = c === apron;
    const shirtCloth = colorKey === colourKeyOf(shirtColor) && c.centre[1] > 0.75 && c.centre[1] < row.h * 0.88;
    const hairPart = hairColor && colorKey === colourKeyOf(hairColor) && c.centre[1] > row.h * 0.88;
    const texture = apronPanel || shirtCloth || (low && colorKey === colourKeyOf(trouserColor)) ? 0 : hairPart ? 1 : undefined;
    return material(c.colour.slice(0, 3), texture, texture === 0 ? 'Source-coloured fine workwear' : texture === 1 ? 'Source-coloured soft hair finish' : `Source hue ${colorKey}`);
  };
  sourceMesh(cs, mapSourceMaterial);

  const accent = material(sh(apronColor), undefined, 'Tone-on-tone apron stitching');
  const shirtSeam = material(sh(shirtColor), undefined, 'Tone-on-tone garment seams');
  const paper = material(apronColor, undefined, 'Source ivory details');
  const print = material([1, 1, 1], 2, 'Small Korean service labels');

  // Fine seamwork follows the original front apron; the source colour remains the large surface.
  stitchPanel(accent, apron);
  const apronFront = apron.max[2] + 0.003;
  const badgeX = apron.centre[0] + apron.size[0] * 0.25;
  const badgeY = apron.max[1] - apron.size[1] * 0.13;
  label(print, roleCell, badgeX, badgeY, apronFront, 0.078, 0.045);
  // Two tiny ivory fasteners at the bib straps echo the existing apron hardware.
  for (const s of [-1, 1]) {
    const x = apron.centre[0] + s * apron.size[0] * 0.30;
    roundedLine(paper, x, apron.max[1] - apron.size[1] * 0.045, apronFront + 0.001, 0.008, 0.008, 0.002, 0.003);
  }
  // A short same-hue shirt placket and three small buttons at the exposed neckline.
  const placketY = Math.min(shirt.max[1] - 0.07, apron.max[1] + 0.10);
  const placketZ = shirt.max[2] + 0.002;
  roundedLine(shirtSeam, shirt.centre[0], placketY, placketZ, 0.003, 0.085, 0.002);
  for (let i = 0; i < 3; i++) roundedLine(paper, shirt.centre[0] + 0.012, placketY - 0.022 + i * 0.022, placketZ + 0.002, 0.0048, 0.0048, 0.002, 0.0022);

  // Cuff topstitching and trouser outseams follow the original limb components.
  const shirtKey = colourKey(shirtColor), trouserKey = colourKey(trouserColor);
  const cuffs = cs.filter(c => colourKey(c.colour) === shirtKey && c.size[0] > 0.095 && c.size[0] < 0.14 &&
    c.size[1] > 0.085 && c.size[1] < 0.14 && (c.centre[0] < apron.min[0] - 0.025 || c.centre[0] > apron.max[0] + 0.025));
  for (const cuff of cuffs) {
    const z = cuff.max[2] + 0.001;
    box(shirtSeam, cuff.centre[0], cuff.min[1] + 0.013, z, cuff.size[0] * 0.79, 0.0022, 0.0012);
    for (const side of [-1, 1]) box(paper, cuff.centre[0] + side * cuff.size[0] * 0.31, cuff.min[1] + 0.013, z + 0.001, 0.002, 0.003, 0.001);
  }
  // Small ivory lace bars sit on the source shoes' upper faces.
  const shoes = cs.filter(c => colourKey(c.colour) === trouserKey && c.centre[1] < 0.19 && c.size[0] < 0.11 && c.size[1] < 0.12 && c.size[2] < 0.11);
  for (const shoe of shoes) for (let i = 0; i < 2; i++) {
    roundedLine(paper, shoe.centre[0], shoe.max[1] + 0.001, shoe.centre[2] - shoe.size[2] * 0.10 + i * shoe.size[2] * 0.22,
      shoe.size[0] * 0.34, 0.002, 0.006, 0.0008);
  }

  // Stitch around existing utility pockets without covering or replacing them.
  const pockets = cs.filter(c => c !== apron && c.size[0] > 0.045 && c.size[0] < 0.18 && c.size[1] > 0.05 && c.size[1] < 0.20 &&
    c.centre[0] > apron.min[0] + apron.size[0] * 0.18 && c.centre[0] < apron.max[0] - apron.size[0] * 0.18 &&
    c.centre[1] > apron.min[1] + 0.055 && c.centre[1] < apron.max[1] - 0.045 && c.max[2] > apron.centre[2] + 0.004);
  for (const pocket of pockets) {
    const thread = material(sh(pocket.colour.slice(0, 3)), undefined, 'Pocket edge stitching in its source hue');
    const z = pocket.max[2] + 0.001;
    box(thread, pocket.centre[0], pocket.max[1] - 0.004, z, pocket.size[0] * 0.80, 0.0018, 0.001);
    for (const side of [-1, 1]) box(thread, pocket.centre[0] + side * pocket.size[0] * 0.39, pocket.centre[1], z, 0.0018, pocket.size[1] * 0.72, 0.001);
  }

  if (row.short.includes('florist')) {
    // A narrow tie secures the very same source bouquet; leaf geometry stays untouched.
    const leaf = cs.find(c => c.size[0] > 0.10 && c.size[1] > 0.25 && c.size[2] < 0.04 && c.centre[1] > 1.0 && c.centre[1] < 1.3);
    if (leaf) {
      const greenTie = material(sh(leaf.colour.slice(0, 3)), undefined, 'Bouquet stem tie, original leaf hue');
      roundedLine(greenTie, leaf.centre[0], leaf.min[1] + 0.105, leaf.centre[2], Math.min(0.12, leaf.size[0] * 0.82), 0.016, 0.015, 0.004);
      roundedLine(greenTie, leaf.centre[0] + 0.047, leaf.min[1] + 0.118, leaf.centre[2] + 0.009, 0.029, 0.012, 0.014, 0.004);
      box(greenTie, leaf.centre[0], leaf.centre[1], leaf.max[2] + 0.001, 0.0018, leaf.size[1] * 0.68, 0.0012);
      label(print, 3, leaf.centre[0] + leaf.size[0] * 0.18, leaf.min[1] + 0.15, leaf.max[2] + 0.002, 0.048, 0.031);
    }
  } else if (row.short.includes('hairdresser')) {
    // Subtle grip ridges on the existing comb/clipper assembly, all within its source envelope.
    const metal = cs.filter(c => colourKey(c.colour) === '85,109,118' && c.size[0] > 0.10 && c.centre[0] > 0.2 && c.centre[1] < 1.3)
      .sort((a, b) => b.size[0] - a.size[0])[0];
    if (metal) {
      const groove = material(sh(metal.colour.slice(0, 3)), undefined, 'Tool grip grooves in original steel hue');
      for (let i = 0; i < 3; i++) box(groove, metal.centre[0] - metal.size[0] * 0.25 + i * metal.size[0] * 0.25, metal.centre[1], metal.max[2] + 0.001, 0.0017, metal.size[1] * 0.55, 0.0012);
      // Small cuff bands on the source tool handle add a finished hardware edge.
      roundedLine(paper, metal.centre[0], metal.centre[1] - metal.size[1] * 0.36, metal.max[2] + 0.0015, metal.size[0] * 0.22, 0.003, 0.002, 0.001);
      label(print, 1, metal.centre[0], metal.centre[1] + metal.size[1] * 0.18, metal.max[2] + 0.003, 0.047, 0.026);
    }
  } else {
    // The catalog book remains in the original hand and orientation; add a small printed title above its ruled lines.
    const book = cs.find(c => colourKey(c.colour) === colourKey(shirtColor) && c.size[0] > 0.25 && c.size[1] > 0.20 && c.size[1] < 0.34 && c.centre[1] > 0.9 && c.centre[2] > 0.14);
    if (book) {
      label(print, roleCell, book.centre[0], book.max[1] - 0.045, book.max[2] + 0.003, 0.11, 0.036);
      const spine = material(sh(shirtColor), undefined, 'Book cover edge detail in original cover hue');
      box(spine, book.min[0] + 0.012, book.centre[1], book.max[2] + 0.002, 0.002, book.size[1] * 0.82, 0.0012);
      // A tiny ivory page-corner mark stays inside the original book cover.
      roundedLine(paper, book.max[0] - 0.018, book.max[1] - 0.018, book.max[2] + 0.004, 0.012, 0.004, 0.0015, 0.001);
    }
  }

  overallFit(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point budget`);
  const textures = [
    await fabricTexture(PALETTE.white, { size: 128, seed: 217, }),
    await paintTexture(PALETTE.white, { size: 128, seed: 218, chips: 1 }),
    await labelAtlas(),
  ];
  if (textures.length > 6) throw new Error(`${row.short}: texture budget exceeded`);
  return { materials: materialList, textures, bake: { rays: 32, far: 0.06, strength: 0.16 } };
}

function colourKeyOf(rgb) { return rgb.map(v => Math.round(v * 255)).join(','); }
