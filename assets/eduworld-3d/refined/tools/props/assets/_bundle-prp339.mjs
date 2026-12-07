import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { box, decal, allParts } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const rgb = (c) => [...c.slice(0, 3).map((v) => v / 255), 1];

function readGlb(short) {
  const bytes = readFileSync(join(ORIGINALS, `${short}.glb`));
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Invalid source GLB: ${short}`);
  let offset = 12;
  const jsonLength = bytes.readUInt32LE(offset); offset += 8;
  const gltf = JSON.parse(bytes.subarray(offset, offset + jsonLength).toString());
  offset += jsonLength;
  const binLength = bytes.readUInt32LE(offset); offset += 8;
  const bin = bytes.subarray(offset, offset + binLength);

  const values = (index, width) => {
    const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView];
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const stride = view.byteStride || width * 4;
    const out = [];
    for (let i = 0; i < accessor.count; i++) {
      const row = [];
      for (let k = 0; k < width; k++) {
        const at = start + i * stride + k * 4;
        row.push(accessor.componentType === 5126 ? bin.readFloatLE(at) : bin.readUInt32LE(at));
      }
      out.push(row);
    }
    return out;
  };
  const indices = (index) => {
    const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView];
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0), out = [];
    const stride = view.byteStride || (accessor.componentType === 5125 ? 4 : 2);
    for (let i = 0; i < accessor.count; i++) {
      const at = start + i * stride;
      out.push(accessor.componentType === 5125 ? bin.readUInt32LE(at) : bin.readUInt16LE(at));
    }
    return out;
  };
  return { gltf, primitives: gltf.meshes[0].primitives.map((primitive) => ({
    material: primitive.material,
    positions: values(primitive.attributes.POSITION, 3),
    normals: values(primitive.attributes.NORMAL, 3),
    colors: values(primitive.attributes.COLOR_0, 4),
    indices: indices(primitive.indices),
  })) };
}

function histogram(colors) {
  const counts = new Map();
  for (const c of colors) {
    const key = c.slice(0, 3).map((v) => Math.round(v * 255)).join(',');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].map(([key, count]) => ({ color: key.split(',').map(Number), count }))
    .sort((a, b) => b.count - a.count);
}

function sourceColors(primitives) {
  const bodyChoices = histogram(primitives[0].colors).filter(({ color }) => Math.max(...color) > 40);
  const darkChoices = histogram(primitives[2].colors).filter(({ color }) => color[0] < 25 && color[2] < 45);
  const steelChoices = histogram(primitives[1].colors).filter(({ color }) => Math.max(...color) > 40);
  const colors = histogram(primitives[2].colors).map(({ color }) => color);
  const one = (values, predicate, label) => {
    const found = values.find(predicate);
    if (!found) throw new Error(`Missing ${label} in this original GLB`);
    return found.color || found;
  };
  return {
    body: bodyChoices[0].color,
    tire: one(histogram(primitives[0].colors), ({ color }) => color[0] >= 9 && color[0] <= 15 && color[1] < 20 && color[2] < 25, 'tire colour'),
    dark: darkChoices[0].color,
    steel: steelChoices[0].color,
    ivory: one(histogram(primitives[2].colors), ({ color }) => color[0] > 220 && color[0] < 250 && color[1] > 200, 'ivory'),
    glass: one(colors, (c) => c[0] > 100 && c[1] > 150 && c[2] > c[1], 'glass').slice(0, 3),
  };
}

function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// Preserve the original mesh's separate shells while joining duplicate vertices at normal seams.
// This keeps its exact per-vertex paint and gives the shade baker tight, useful bounds per part.
function appendOriginalMesh(primitives, gltf) {
  const sourceMaterials = [], sourceIds = new Map();
  const getSourceMaterial = (material, color) => {
    const metal = gltf.materials[material]?.pbrMetallicRoughness?.metallicFactor || 0;
    const factor = metal > 0.3 ? 1 - metal : 1;
    const original = color.slice(0, 3).map((v) => Math.round(v * 255));
    const key = `${material}:${original.join(',')}`;
    if (!sourceIds.has(key)) {
      const adjusted = original.map((v) => v * factor);
      sourceIds.set(key, sourceMaterials.length);
      sourceMaterials.push({ name: `Source ${gltf.materials[material]?.name || material} ${original.join('-')}`, color: rgb(adjusted) });
    }
    return sourceIds.get(key);
  };
  for (const primitive of primitives) {
    const { positions, normals, colors, indices, material } = primitive;
    const parent = Array.from({ length: positions.length }, (_, i) => i);
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const unite = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
    const atPosition = new Map();
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map((v) => Math.round(v * 100000)).join(',');
      if (atPosition.has(key)) unite(i, atPosition.get(key));
      else atPosition.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      unite(indices[i], indices[i + 1]);
      unite(indices[i], indices[i + 2]);
    }

    const triangles = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!triangles.has(key)) triangles.set(key, new Map());
      const faceColor = colors[indices[i]];
      const colorKey = faceColor.slice(0, 3).map((v) => Math.round(v * 255)).join(',');
      if (!triangles.get(key).has(colorKey)) triangles.get(key).set(colorKey, []);
      triangles.get(key).get(colorKey).push(indices[i], indices[i + 1], indices[i + 2]);
    }
    for (const colorGroups of triangles.values()) for (const [colorKey, triangleIndices] of colorGroups) {
      const color = colorKey.split(',').map((v) => Number(v) / 255);
      const part = { material: getSourceMaterial(material, color), positions: [], normals: [], uvs: [], indices: [] }, local = new Map();
      for (const sourceIndex of triangleIndices) {
        let target = local.get(sourceIndex);
        if (target === undefined) {
          target = local.size;
          local.set(sourceIndex, target);
          part.positions.push(...positions[sourceIndex]);
          part.normals.push(...normals[sourceIndex]);
          part.uvs.push(0, 0);
        }
        part.indices.push(target);
      }
      part.box = boundsOf(part.positions);
      allParts().push(part);
    }
  }
  return sourceMaterials;
}

function addBox(material, x, y, z, w, h, d) {
  return box(material, x, y, z, w, h, d);
}

function addWheelnuts({ wheels, boltColor }) {
  for (const side of [-1, 1]) for (const wheel of wheels) {
    const x = side * (wheel.x + wheel.width / 2 + 0.031);
    // Four compact lug heads sit on the original hub faces; the source tire and rim bounds are untouched.
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const y = wheel.y + Math.sin(a) * wheel.radius * 0.30;
      const z = wheel.z + Math.cos(a) * wheel.radius * 0.30;
      addBox(boltColor, x, y, z, 0.005, 0.014, 0.014);
    }
  }
}

function addSideDetails({ bodyFace, width, depth, wheels, material }) {
  const { body, dark, steel, glass } = material;
  for (const side of [-1, 1]) {
    const outer = side * (bodyFace + 0.004);
    // Fine door gaps and soft-edged handle bars, placed on the original flat side panels.
    for (const z of [0.31, -0.30]) {
      addBox(dark, outer, 0.565, z, 0.003, 0.205, 0.006);
      for (const y of [0.49, 0.65]) addBox(steel, side * (bodyFace + 0.012), y, z, 0.008, 0.015, 0.018);
    }
    for (const z of [0.12, -0.17]) {
      addBox(steel, side * (bodyFace + 0.012), 0.634, z, 0.009, 0.015, 0.068);
      addBox(body, side * (bodyFace + 0.008), 0.634, z, 0.003, 0.004, 0.043);
    }

    // A small flush fuel door behind the rear wheel: source body paint, with only a hairline outline.
    const rearWheel = wheels.find((wheel) => wheel.z < 0);
    const fuelZ = Math.max(-depth / 2 + 0.12, rearWheel.z - rearWheel.radius - 0.095);
    addBox(dark, side * (bodyFace + 0.006), 0.625, fuelZ, 0.003, 0.064, 0.068);
    addBox(body, side * (bodyFace + 0.008), 0.625, fuelZ, 0.003, 0.052, 0.056);
  }
  // The original mirrors are body-coloured blocks at the A-pillars; these tiny inset faces sit within them.
  const mirror = width === 1.25 ? { y: 0.858, z: 0.455 } : width > 1.21 ? { y: 0.845, z: 0.480 } : { y: 0.818, z: 0.454 };
  for (const side of [-1, 1]) {
    addBox(glass, side * (width / 2 - 0.002), mirror.y, mirror.z, 0.003, 0.032, 0.046);
  }
}

function addPlates({ depth, ivory, textMaterial, label }) {
  const front = depth / 2, rear = -depth / 2;
  // Plates rest on the existing bumper faces and remain safely within the catalog envelope.
  addBox(ivory, 0, 0.372, front - 0.008, 0.252, 0.052, 0.006);
  decal(textMaterial, 0, 0.372, front - 0.002, 0.232, 0.035, '+z');
  addBox(ivory, 0, 0.372, rear + 0.008, 0.252, 0.052, 0.006);
  decal(textMaterial, 0, 0.372, rear + 0.002, 0.232, 0.035, '-z');
  return label;
}

export default async function make(row) {
  const { w: W, d: D, short } = row;
  const { gltf, primitives } = readGlb(short);
  const source = sourceColors(primitives);
  const metalFactor = gltf.materials[1]?.pbrMetallicRoughness?.metallicFactor || 0;
  const metalScale = metalFactor > 0.3 ? 1 - metalFactor : 1;
  const steel = source.steel.map((v) => v * metalScale);

  const sourceMaterials = appendOriginalMesh(primitives, gltf);
  const EXTRA = {
    body: sourceMaterials.length,
    dark: sourceMaterials.length + 1,
    steel: sourceMaterials.length + 2,
    ivory: sourceMaterials.length + 3,
    glass: sourceMaterials.length + 4,
    plateText: sourceMaterials.length + 5,
  };

  const fit = {
    'vehicle-car-001': { bodyFace: 0.495, wheelX: 0.4945, wheelY: 0.2555, wheelZ: [-0.6815, 0.6995], radius: 0.2555, tireWidth: 0.153 },
    'vehicle-car-002': { bodyFace: 0.486, wheelX: 0.4865, wheelY: 0.2510, wheelZ: [-0.7530, 0.7710], radius: 0.2510, tireWidth: 0.149 },
    'vehicle-car-003': { bodyFace: 0.471, wheelX: 0.4705, wheelY: 0.2430, wheelZ: [-0.7550, 0.7720], radius: 0.2435, tireWidth: 0.145 },
  }[short];
  if (!fit) throw new Error(`Unexpected PRP339 vehicle: ${short}`);
  const wheels = fit.wheelZ.map((z) => ({ x: fit.wheelX, y: fit.wheelY, z, radius: fit.radius, width: fit.tireWidth }));

  const [plateTexture] = await Promise.all([
    labelTexture([{ text: '서울 12가 3456', size: 25, color: '#26313b' }], {
      width: 288, height: 76, paper: '#e7dcc2', border: '#7a7770', radius: 9, out: [256, 72],
    }),
  ]);

  const materials = [...sourceMaterials,
    { name: 'Original body paint details', color: rgb(source.body) },
    { name: 'Original deep blue-black trim', color: rgb(source.dark) },
    { name: 'Original steel, metallic-adjusted', color: rgb(steel) },
    { name: 'Original warm ivory', color: rgb(source.ivory) },
    { name: 'Original pale blue glazing', color: rgb(source.glass) },
    { name: 'Korean registration print', color: [1, 1, 1, 1], texture: 0 },
  ];
  addWheelnuts({ wheels, boltColor: EXTRA.steel });
  addSideDetails({ bodyFace: fit.bodyFace, width: W, depth: D, wheels, material: {
    body: EXTRA.body, dark: EXTRA.dark, steel: EXTRA.steel, glass: EXTRA.glass,
  } });
  addPlates({ depth: D, ivory: EXTRA.ivory, textMaterial: EXTRA.plateText });

  return { materials, textures: [plateTexture], bake: { rays: 32, far: 0.22, strength: 0.04 } };
}
