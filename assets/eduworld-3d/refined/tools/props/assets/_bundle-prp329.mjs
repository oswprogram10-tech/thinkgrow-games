// Three related classroom optics benches. Every lesson component comes from its own original GLB.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing, paintTexture } from '../../style.mjs';
import { bounds, components, readOriginal } from './_bundle-prp329-source.mjs';

const rounded = { seg: 1, res: 0.5 };
const centre = (part) => part.box.min.map((v, k) => (v + part.box.max[k]) / 2);
const size = (part) => part.box.min.map((v, k) => part.box.max[k] - v);

// One identical, reusable label atlas for all three variants; it adds no replacement lesson diagrams.
async function labelAtlas() {
  const labels = [
    ['빛의 분광', '슬릿 분광', '빛의 재결합'],
    ['광원', '전원', '유리 주의'],
  ];
  const tiles = labels.flatMap((line, row) => line.map((text, col) => {
    const x = col * 170, y = row * 56;
    return `<g transform="translate(${x},${y})"><rect width="170" height="56" fill="#ffefbc"/>` +
      '<rect x="5" y="5" width="160" height="46" rx="6" fill="none" stroke="#896a39" stroke-width="2"/>' +
      `<text x="85" y="37" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#253747">${text}</text></g>`;
  })).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="510" height="112">${tiles}</svg>`, 510, 112);
}

function label(material, tile, x, y, z, w, h, face = 'up') {
  const part = decal(material, x, y, z, w, h, face);
  const col = tile % 3, row = Math.floor(tile / 3);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + part.uvs[i]) / 3;
    part.uvs[i + 1] = (row + part.uvs[i + 1]) / 2;
  }
}

// Retain source positions, normals, topology and therefore the exact optical lesson.
// Welding only identical position/normal/UV tuples keeps the file within the bundle budget.
function copyPart(source, material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], box: source.box };
  const map = new Map();
  for (const oldIndex of source.indices) {
    const position = source.positions.slice(oldIndex * 3, oldIndex * 3 + 3);
    const normal = source.normals.slice(oldIndex * 3, oldIndex * 3 + 3);
    const uv = source.uvs.slice(oldIndex * 2, oldIndex * 2 + 2);
    const key = [...position, ...normal, ...uv].join(',');
    let index = map.get(key);
    if (index === undefined) {
      index = part.positions.length / 3;
      map.set(key, index);
      part.positions.push(...position); part.normals.push(...normal); part.uvs.push(...uv);
    }
    part.indices.push(index);
  }
  allParts().push(part);
  return part;
}

function screw(material, slot, x, y, z, face = 'up', radius = 0.004) {
  const axis = face === 'up' ? 'y' : face.replace('-', '');
  cylinder(material, x, y, z, radius, 0.0016, { axis, seg: 8, res: 0.5 });
  const offset = face === 'x' || face.startsWith('-') ? -0.0009 : 0.0009;
  if (face === 'up') box(slot, x, y + offset, z, radius * 1.15, 0.00035, 0.00075);
  else if (axis === 'x') box(slot, x + offset, y, z, 0.00035, 0.00075, radius * 1.15);
  else box(slot, x, y, z + offset, radius * 1.15, 0.00075, 0.00035);
}

export default async function make(row) {
  const kind = row.short.match(/-(001|002|003)$/)?.[1];
  if (!kind) throw new Error(`Unsupported prism optics asset: ${row.short}`);
  const source = readOriginal(row.short);
  const pieces = source.instances.flatMap((part) => components(part));
  const materials = [], materialCache = new Map(), assigned = new Map();
  function sourceMaterial(piece) {
    const original = source.json.materials[piece.material];
    const pbr = original.pbrMetallicRoughness ?? {};
    const base = pbr.baseColorFactor ?? [1, 1, 1, 1];
    const vertex = piece.colors?.slice(0, piece.colorSize) ?? [1, 1, 1, 1];
    const metallic = pbr.metallicFactor ?? 1;
    const correction = metallic > 0.3 ? 1 - metallic : 1;
    const color = [0, 1, 2].map((k) => vertex[k] * base[k] * correction);
    color.push((vertex[3] ?? 1) * base[3]);
    const glass = original.alphaMode === 'BLEND';
    const key = JSON.stringify([color, glass]);
    if (!materialCache.has(key)) {
      materialCache.set(key, materials.length);
      materials.push({
        name: `${original.name} source ${piece.material} colour ${materialCache.size}`,
        color, ...(glass ? { alpha: 'blend' } : { texture: 1 }),
      });
    }
    return materialCache.get(key);
  }

  for (const piece of pieces) assigned.set(piece, sourceMaterial(piece));
  const paintPieces = pieces.filter((p) => p.material === 0);
  const metalPieces = pieces.filter((p) => p.material === 1);
  const feet = paintPieces.filter((p) => p.box.min[1] < 0.001);
  const apron = paintPieces.find((p) => size(p)[0] > 1.04);
  const top = paintPieces.find((p) => size(p)[0] > 1 && size(p)[1] < 0.02);
  const housing = paintPieces.find((p) => p.box.min[0] < -0.49 && p.box.min[1] > 0.48);
  const screen = paintPieces.find((p) => p.box.min[0] > 0.3 && size(p)[1] > 0.2);
  const footMat = assigned.get(feet[0]), frameMat = assigned.get(housing);
  const brassPiece = metalPieces.find((p) => p.box.min[1] > 0.5);
  const brassMat = assigned.get(brassPiece), ivoryMat = assigned.get(top);

  // These are the original furniture parts at their original thicknesses and centres, with restrained softened edges.
  for (const piece of [...paintPieces, ...metalPieces]) {
    const [x, y, z] = centre(piece), [w, h, d] = size(piece);
    if (piece === brassPiece) {
      copyPart(piece, assigned.get(piece)); // Keep the original collar's 12-sided shape and full 8 cm diameter.
    } else {
      const radius = piece === apron ? 0.009 : piece === top ? 0.003 : piece === housing ? 0.007 :
        piece === screen ? 0.004 : piece.material === 1 ? 0.0045 : 0.006;
      roundedBox(assigned.get(piece), x, y, z, w, h, d, radius, rounded);
    }
  }

  // Copy every ray, spectrum strip, slit, prism edge and closed triangular glass body from this exact source.
  // The original glass is alpha 0.13 with BLEND; the solid faces are essential to the optical lesson.
  for (const piece of pieces.filter((p) => p.material >= 2)) {
    copyPart(piece, assigned.get(piece));
    if (source.json.materials[piece.material].doubleSided) {
      // kit.mjs does not write doubleSided. Explicit back faces preserve the source's same 0.13 alpha and tint.
      const reverse = [];
      for (let i = 0; i < piece.indices.length; i += 3) reverse.push(piece.indices[i], piece.indices[i + 2], piece.indices[i + 1]);
      copyPart({ ...piece, indices: reverse, normals: piece.normals.map((v) => -v) }, assigned.get(piece));
    }
  }

  const printed = materials.length;
  materials.push({ name: 'Shared Korean lab label atlas', texture: 0 });
  label(printed, kind === '001' ? 0 : kind === '003' ? 1 : 2, 0.19, 0.4857, 0.237, 0.23, 0.056);
  label(printed, 3, -0.43, 0.677, 0.0808, 0.078, 0.032, '+z');

  // Fitted lamp access cover, five ventilation slots, slotted screws, control and status lamp.
  roundedBox(frameMat, -0.43, 0.598, 0.0809, 0.112, 0.178, 0.0018, 0.0008, rounded);
  for (let i = 0; i < 5; i++) box(footMat, -0.43, 0.564 + i * 0.013, 0.082, 0.068, 0.003, 0.0007);
  for (const x of [-0.477, -0.383]) for (const y of [0.52, 0.675]) screw(brassMat, footMat, x, y, 0.0821, 'z', 0.003);
  cylinder(footMat, -0.445, 0.535, 0.083, 0.008, 0.002, { axis: 'z', seg: 10, res: 0.5 });
  box(ivoryMat, -0.445, 0.535, 0.0842, 0.0012, 0.007, 0.0007);
  cylinder(brassMat, -0.411, 0.535, 0.083, 0.0045, 0.002, { axis: 'z', seg: 8, res: 0.5 });
  cylinder(ivoryMat, -0.411, 0.535, 0.0842, 0.0025, 0.0008, { axis: 'z', seg: 8, res: 0.5 });
  label(printed, 4, -0.437, 0.513, 0.0823, 0.041, 0.014, '+z');

  // The opposite side gets the same fitted cover, with a recessed supply socket and restrained grille detail.
  roundedBox(footMat, -0.43, 0.601, -0.0804, 0.114, 0.18, 0.001, 0.0004, rounded);
  roundedBox(frameMat, -0.43, 0.601, -0.081, 0.11, 0.176, 0.001, 0.0004, rounded);
  for (const x of [-0.477, -0.383]) for (const y of [0.522, 0.68]) screw(brassMat, footMat, x, y, -0.082, '-z', 0.0028);
  for (let i = 0; i < 5; i++) box(footMat, -0.43, 0.601 + i * 0.012, -0.0818, 0.057, 0.0024, 0.0007);
  cylinder(footMat, -0.43, 0.551, -0.082, 0.0105, 0.0018, { axis: 'z', seg: 10, res: 0.5 });
  cylinder(brassMat, -0.43, 0.551, -0.0831, 0.004, 0.001, { axis: 'z', seg: 8, res: 0.5 });

  // Four fine axial grip marks sit on the original brass collar, without changing its size or profile.
  for (const z of [-0.025, -0.009, 0.009, 0.025]) {
    const y = 0.625 + Math.sqrt(0.04 ** 2 - z ** 2);
    box(brassMat, -0.34, y + 0.0002, z, 0.032, 0.0008, 0.0012);
  }

  // Broad original shoes receive a shallow mould seam and a centred retaining screw on their outward faces.
  for (const foot of feet) {
    const [x, , z] = centre(foot), front = z > 0 ? z + 0.0426 : z - 0.0426;
    box(frameMat, x, 0.015, front, 0.057, 0.0012, 0.0005);
    if (z > 0) screw(brassMat, footMat, x, 0.032, front + 0.0006, 'z', 0.0032);
  }
  for (const x of [-0.477, 0.477]) for (const z of [-0.267, 0.267]) screw(brassMat, footMat, x, 0.4857, z, 'up', 0.0035);

  if (screen) {
    const [x, y, z] = centre(screen), [w, h, d] = size(screen);
    const frontFace = x - w / 2 - 0.0008;
    // Fasteners and a short Korean title sit in the unused cream margins, clear of the source spectrum strips.
    for (const yy of [y - h / 2 + 0.014, y + h / 2 - 0.014]) for (const zz of [-d / 2 + 0.013, d / 2 - 0.013]) {
      screw(brassMat, footMat, frontFace, yy, zz, 'x', 0.003);
    }
    label(printed, kind === '001' ? 0 : 1, x + w / 2 + 0.0008, y + h / 2 - 0.023, z, 0.15, 0.025, '+x');
  } else {
    label(printed, 5, -0.201, 0.4858, 0.231, 0.14, 0.04);
  }

  // The double prism's original trim is 0.779875 m; resolve its 25 µm catalog rounding without changing the lesson.
  const built = allParts(), whole = bounds(built.flatMap((p) => p.positions));
  const factors = [row.w / (whole.max[0] - whole.min[0]), row.h / (whole.max[1] - whole.min[1]), row.d / (whole.max[2] - whole.min[2])];
  const origin = [(whole.min[0] + whole.max[0]) / 2, whole.min[1], (whole.min[2] + whole.max[2]) / 2];
  for (const part of built) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] = (part.positions[i] - origin[i % 3]) * factors[i % 3];
    part.box = bounds(part.positions);
  }

  return {
    materials,
    textures: [await labelAtlas(), await paintTexture([255, 255, 255], { seed: 329, size: 64, chips: 1 })],
    bake: { strength: 0.04 },
  };
}
