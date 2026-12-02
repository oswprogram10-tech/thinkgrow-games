// Source-faithful book, expedition, and rabbit guide mascots with small stitched details.
import { readFileSync } from 'node:fs';
import { allParts, decal, cylinder } from '../../kit.mjs';
import { drawing, fabricTexture, paintTexture, woodTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const TAU = Math.PI * 2;
const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const rgbKey = c => c.map(v => Math.round(v * 255)).join(',');
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}

function readOriginal(short) {
  const file = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = file.readUInt32LE(12), gltf = JSON.parse(file.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength;
  const accessor = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = dims[a.type], bytes = a.componentType === 5121 ? 1 : a.componentType === 5123 ? 2 : 4;
    const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    const divisor = a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : a.componentType === 5125 ? 4294967295 : 1;
    const stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      file[read](binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes) / (a.normalized ? divisor : 1)));
  };
  const components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const colours = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[find(a)] = find(b); };
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',') + ':' + colours[i].slice(0, 3).map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const root = find(indices[i]);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(indices[i], indices[i + 1], indices[i + 2]);
    }
    for (const group of groups.values()) {
      const ids = [...new Set(group)], remap = new Map(ids.map((v, i) => [v, i]));
      const p = ids.map(i => positions[i]), n = ids.map(i => normals[i]);
      const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
      const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
      components.push({ sourceMaterial: primitive.material, colour: colours[ids[0]].slice(0, 3),
        positions: p, normals: n, indices: group.map(i => remap.get(i)), min, max,
        centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return components;
}

function addMesh(material, P, N, U, I, flat = false) {
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P), ...(flat ? { decal: true } : {}) };
  allParts().push(part); return part;
}

function addSource(component, material) {
  const P = component.positions.flat(), N = component.normals.flat();
  const U = component.positions.flatMap(v => [v[0] / .18, v[1] / .18]);
  addMesh(material, P, N, U, component.indices);
}

function stroke(material, points, radius = .0011, sides = 5) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const t = norm(after.map((v, k) => v - before[k]));
    const a = norm(Math.abs(t[2]) < .9 ? [t[1], -t[0], 0] : [0, t[2], -t[1]]);
    const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
    for (let s = 0; s < sides; s++) {
      const angle = s / sides * TAU, normal = a.map((v, k) => v * Math.cos(angle) + b[k] * Math.sin(angle));
      P.push(...points[i].map((v, k) => v + radius * normal[k])); N.push(...normal); U.push(s / sides, i / points.length);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides;
    I.push(a, b, b + sides, a, b + sides, a + sides);
  }
  return addMesh(material, P, N, U, I, true);
}

function ellipsoid(material, centre, size, segments = 10, rings = 5) {
  const P = [], N = [], U = [], I = [];
  for (let y = 0; y <= rings; y++) for (let x = 0; x <= segments; x++) {
    const a = x / segments * TAU, b = y / rings * Math.PI;
    const v = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    P.push(...v.map((c, k) => centre[k] + c * size[k] / 2));
    N.push(...norm(v.map((c, k) => c / size[k]))); U.push(x / segments, y / rings);
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
    const a = y * (segments + 1) + x, b = a + segments + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return addMesh(material, P, N, U, I, true);
}

function atlasPatch(material, x, y, z, w, h, tile, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  part.uvs = [0, (tile + 1) / 8, 1, (tile + 1) / 8, 1, tile / 8, 0, tile / 8];
  return part;
}

function ellipsoidSurface(c, x, y, back = false, lift = .0015) {
  const [cx, cy, cz] = c.centre, [w, h, d] = c.size;
  const q = Math.max(0, 1 - ((x - cx) / (w / 2)) ** 2 - ((y - cy) / (h / 2)) ** 2);
  return [x, y, cz + (back ? -1 : 1) * (d / 2 * Math.sqrt(q) + lift)];
}

function partSurface(c, x, y, lift = .0015) {
  return [x, y, c.max[2] + lift];
}

function labelAtlas() {
  const words = ['책 친구', '함께 읽어요', '탐험 기록', '길 안내', '오늘의 탐험', '도와줄게요', '새로운 길', '안내 중'];
  const ink = '#556d76', paper = '#f8f4e8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${words.map((word, i) =>
    `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${paper}"/><rect x="8" y="7" width="496" height="50" rx="16" fill="none" stroke="${ink}" stroke-width="3"/><path d="M27 32h15m-7.5-8v16" stroke="${ink}" stroke-width="3"/><text x="270" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="37" fill="${ink}">${word}</text></g>`).join('')}</svg>`;
  return drawing(svg, 512, 512);
}

function findByColour(cs, colour, predicate = () => true) {
  return cs.find(c => rgbKey(c.colour) === colour && predicate(c));
}

function uniqueByColour(cs, colour, predicate = () => true) {
  return cs.filter(c => rgbKey(c.colour) === colour && predicate(c));
}

function clampBodySurface(body, x, y, lift = .0016, back = false) {
  const [cx, cy, cz] = body.centre, [w, h, d] = body.size;
  const u = (x - cx) / (w / 2), v = (y - cy) / (h / 2), q = Math.max(0, 1 - u * u - v * v);
  return [x, y, cz + (back ? -1 : 1) * (d / 2 * Math.sqrt(q) + lift)];
}

export default async function make(row) {
  const cs = readOriginal(row.short), materials = [], materialMap = new Map();
  const fabric = await fabricTexture([255, 255, 255], { size: 128, seed: 212 });
  const paint = await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 212 });
  const wood = await woodTexture({ base: [255, 255, 255], grain: .032 }, { size: 128, marks: false, seed: 212 });
  const labels = await labelAtlas();
  const textures = [fabric, paint, wood, labels];
  const material = (colour, kind = 'paint', suffix = '') => {
    const key = rgbKey(colour) + ':' + kind + suffix;
    if (!materialMap.has(key)) {
      const texture = kind === 'fabric' ? 0 : kind === 'wood' ? 2 : kind === 'label' ? 3 : 1;
      materialMap.set(key, materials.length);
      materials.push({ name: `${kind}-${rgbKey(colour)}${suffix}`, color: [...colour, 1], texture });
    }
    return materialMap.get(key);
  };
  const colourMat = (key, factor = 1, kind = 'paint', suffix = '') => {
    const c = cs.find(v => rgbKey(v.colour) === key)?.colour || [.34, .43, .46];
    return material(c.map(v => Math.max(0, Math.min(1, v * factor))), kind, suffix);
  };
  const typeFor = c => rgbKey(c.colour) === '154,108,62' ? 'wood' :
    ['136,130,179', '112,154,139'].includes(rgbKey(c.colour)) ? 'fabric' : 'paint';

  // Keep every original component, position, vertex normal, and source colour in its own exact place.
  const sourceMaterials = cs.map(c => material(c.colour, typeFor(c)));
  cs.forEach((c, i) => addSource(c, sourceMaterials[i]));

  const isBook = row.short.includes('book-fairy');
  const isExpedition = row.short.includes('expedition-helper');
  const isRabbit = row.short.includes('rabbit-guide');
  const activity = row.short.includes('-002-');
  const bodyKey = cs.some(c => rgbKey(c.colour) === '136,130,179' && c.size[1] > .45) ? '136,130,179' : '112,154,139';
  const body = findByColour(cs, bodyKey, c => c.size[1] > (isBook ? .4 : .5) && c.size[0] > (isBook ? .18 : .4));
  const skin = findByColour(cs, '218,204,175', c => c.size[0] > .2 && c.size[1] > .25 && c.centre[1] > .72 && c.centre[1] < .98);
  const blue = colourMat('85,109,118');
  const ivory = colourMat('218,204,175');
  const bodyShade = colourMat(bodyKey, .84, 'paint', '-stitch');
  const bodyLight = colourMat(bodyKey, 1.06, 'paint', '-highlight');
  const dark = colourMat('25,38,50');
  const labelInk = colourMat('85,109,118', 1, 'label', '-ink');
  const ATLAS = material([1, 1, 1], 'label', '-atlas');

  // Face glints and a quiet smile-line finish without changing the head shape.
  for (const eye of uniqueByColour(cs, '25,38,50', c => c.size[0] < .035 && c.size[1] > .025 && c.centre[1] > .78)) {
    ellipsoid(ivory, [eye.centre[0] - .002, eye.centre[1] + .006, eye.max[2] - .0016], [.0055, .008, .0012], 8, 4);
  }

  if (isBook) {
    // The open-book wings remain ivory; add fine edge stitching and a title tab to the existing page.
    const pages = uniqueByColour(cs, '218,204,175', c => c.size[0] > .28 && c.size[1] > .22 && c.centre[1] > .4 && c.centre[1] < .7);
    for (const page of pages) {
      const side = Math.sign(page.centre[0]) || 1, edgeX = page.centre[0] + side * (page.size[0] * .43);
      const z = page.max[2] + .0012;
      for (const x of [edgeX, page.centre[0] - side * page.size[0] * .43]) {
        stroke(bodyLight, [[x, page.centre[1] - page.size[1] * .32, z], [x + side * .002, page.centre[1] + page.size[1] * .32, z]], .0009);
      }
      for (const y of [page.centre[1] - page.size[1] * .34, page.centre[1] + page.size[1] * .34]) {
        stroke(bodyLight, [[page.centre[0] - page.size[0] * .39, y, z], [page.centre[0] + page.size[0] * .39, y, z]], .0009);
      }
    }
    const cover = pages.find(p => !activity ? p.centre[0] > 0 : true) || pages[0];
    if (cover) atlasPatch(ATLAS, cover.centre[0], cover.centre[1] + .025, cover.max[2] + .002, isBook && !activity ? .105 : .14, .026, activity ? 1 : 0);
    const panels = uniqueByColour(cs, bodyKey, c => c.size[1] > .4 && c.size[0] > .18 && c.centre[1] < .6);
    for (const panel of panels) {
      const x = panel.centre[0] + Math.sign(panel.centre[0] || 1) * panel.size[0] * .39;
      for (const y of [.28, .66]) ellipsoid(ivory, [x, y, panel.max[2] - .002], [.009, .009, .0015], 8, 4);
    }
  }

  if (isExpedition) {
    // A neat stitched collar and small cloth pocket fit the same rounded torso.
    const cx = body.centre[0];
    const collar = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14, x = cx - .19 + .38 * t, y = .695 - .045 * Math.sin(Math.PI * t);
      return clampBodySurface(body, x, y, .0018);
    });
    stroke(bodyShade, collar, .0014);
    for (let i = 1; i < collar.length - 1; i += 2) {
      const p = collar[i]; stroke(bodyLight, [[p[0] - .003, p[1] - .003, p[2] + .0005], [p[0] + .003, p[1] + .003, p[2] + .0005]], .00065);
    }

    // The original explorer hat keeps its warm tan. Add a narrow hat-band seam and brass-like compass stud.
    const hat = findByColour(cs, '154,108,62', c => c.centre[1] > .95 && c.size[1] < .27 && c.size[0] > .35);
    if (hat) {
      const z = Math.min(hat.max[2] - .006, hat.centre[2] + .155);
      stroke(colourMat('154,108,62', .86, 'wood', '-hat-band'), [[hat.centre[0] - .15, 1.065, z], [hat.centre[0] + .15, 1.065, z]], .002);
      cylinder(colourMat('154,108,62', .88, 'wood', '-compass'), hat.centre[0] + .19, 1.034, Math.min(.307, hat.max[2] - .008), .014, .004, { axis: 'z', seg: 10, res: 1 });
      ellipsoid(ivory, [hat.centre[0] + .19, 1.034, Math.min(.307, hat.max[2] - .005)], [.006, .006, .0015], 8, 4);
    }

    if (!activity) {
      // Compact expedition pack details on its visible rear plane; all stay inside the source silhouette.
      const pack = uniqueByColour(cs, '85,109,118', c => c.centre[2] < -.14 && c.size[0] > .2 && c.size[1] > .2)[0];
      if (pack) {
        const px = pack.centre[0], py = pack.centre[1];
        const seamZ = Math.min(pack.min[2] + .003, -.285);
        stroke(ivory, [[px - .09, py - .045, seamZ], [px, py - .055, seamZ], [px + .09, py - .045, seamZ]], .0011);
        stroke(bodyShade, [[px - .08, py + .025, seamZ], [px + .08, py + .025, seamZ]], .0012);
        for (const side of [-1, 1]) ellipsoid(ivory, [px + side * .1, py + .025, seamZ], [.008, .008, .0015], 8, 4);
      }
    } else {
      const sign = findByColour(cs, '218,204,175', c => c.size[0] > .18 && c.size[1] > .14 && c.centre[1] > .55 && c.centre[1] < .7);
      if (sign) {
        const headerY = sign.max[1] - .027;
        atlasPatch(ATLAS, sign.centre[0], headerY, sign.max[2] + .0015, .105, .022, 2);
        for (const side of [-1, 1]) ellipsoid(blue, [sign.centre[0] + side * sign.size[0] * .42, sign.centre[1], sign.max[2] + .001], [.007, .007, .0015], 8, 4);
      }
      const staff = findByColour(cs, '154,108,62', c => c.size[1] > .6 && c.centre[1] < .6);
      if (staff) for (const y of [.08, .62, .69]) {
        const pts = Array.from({ length: 15 }, (_, i) => {
          const a = i / 14 * TAU;
          return [staff.centre[0] + .034 * Math.cos(a), y, staff.centre[2] + .034 * Math.sin(a)];
        });
        stroke(colourMat('154,108,62', .82, 'wood', '-staff-ferrule'), pts, .0013);
      }
    }
  }

  if (isRabbit) {
    // A slim ear-centre stitch reinforces the original inset ear colours without changing their outline.
    for (const ear of uniqueByColour(cs, bodyKey, c => c.size[1] > .2 && c.size[1] < .34 && c.size[0] < .09 && c.centre[1] > 1.02)) {
      const x = ear.centre[0], z = ear.max[2] - .001;
      stroke(bodyLight, [[x, ear.min[1] + .055, z], [x + .001, ear.max[1] - .055, z]], .0011);
      for (const y of [ear.min[1] + .08, ear.max[1] - .08]) ellipsoid(ivory, [x, y, z], [.005, .005, .001], 8, 4);
    }
    const board = findByColour(cs, '218,204,175', c => c.size[0] > .2 && c.size[1] > .16 && c.centre[1] > .5 && c.centre[1] < .7 && c.centre[2] > .2);
    if (board) {
      const y = board.max[1] - .023, z = board.max[2] + .0015;
      atlasPatch(ATLAS, board.centre[0], y, z, .12, .022, activity ? 7 : 3);
      for (const side of [-1, 1]) {
        const x = board.centre[0] + side * board.size[0] * .42;
        ellipsoid(blue, [x, board.min[1] + .022, z], [.006, .006, .001], 8, 4);
      }
    }
    // Curved lower hem and little stitch ticks are projected onto the source torso.
    const hem = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, x = body.centre[0] - .17 + .34 * t;
      const y = body.centre[1] - .22 + .025 * Math.cos((t - .5) * Math.PI);
      return ellipsoidSurface(body, x, y, false, .0017);
    });
    stroke(bodyShade, hem, .0013);
    for (let i = 1; i < hem.length - 1; i += 2) {
      const p = hem[i]; stroke(bodyLight, [[p[0] - .0025, p[1] - .002, p[2] + .0003], [p[0] + .0025, p[1] + .002, p[2] + .0003]], .00065);
    }
    // A tiny lower-front fabric badge sits below the held sign.
    const badgePoint = ellipsoidSurface(body, body.centre[0], .30, false, .0018);
    atlasPatch(ATLAS, badgePoint[0], badgePoint[1], badgePoint[2], .095, .021, activity ? 5 : 3);
    const backPack = uniqueByColour(cs, bodyKey, c => c.size[0] > .2 && c.size[1] > .2 && c.centre[2] < -.15 && c.centre[1] < .6)[0];
    if (backPack) {
      const rearSeam = backPack.min[2] + .003;
      stroke(bodyShade, [[backPack.centre[0] - .08, backPack.centre[1], rearSeam], [backPack.centre[0], backPack.centre[1] - .012, rearSeam], [backPack.centre[0] + .08, backPack.centre[1], rearSeam]], .0011);
    }
  }

  return { materials, textures, bake: { strength: .3, far: .065 } };
}
