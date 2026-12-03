import { readFileSync } from 'node:fs';
import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-globe-001.glb';

function glbJson(buffer) {
  const jsonLength = buffer.readUInt32LE(12);
  return { json: JSON.parse(buffer.subarray(20, 20 + jsonLength).toString()), binStart: 20 + jsonLength + 8 };
}

function attributeReader(buffer, json, binStart, accessorIndex) {
  const accessor = json.accessors[accessorIndex], view = json.bufferViews[accessor.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const stride = view.byteStride || components * 4;
  const offset = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
  if (accessor.componentType !== 5126) throw new Error(`Unexpected source attribute type ${accessor.componentType}`);
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: components }, (_, k) => buffer.readFloatLE(offset + i * stride + k * 4)));
}

function indexReader(buffer, json, binStart, accessorIndex) {
  const accessor = json.accessors[accessorIndex], view = json.bufferViews[accessor.bufferView];
  const bytes = accessor.componentType === 5121 ? 1 : accessor.componentType === 5123 ? 2 : 4;
  const offset = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const read = bytes === 1 ? 'readUInt8' : bytes === 2 ? 'readUInt16LE' : 'readUInt32LE';
  return Array.from({ length: accessor.count }, (_, i) => buffer[read](offset + i * bytes));
}

function torus(material, radius, tube, y, segments = 16, sides = 4) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      positions.push((radius + tube * cb) * ca, y + tube * sb, (radius + tube * cb) * sa);
      normals.push(cb * ca, sb, cb * sa);
      uvs.push(i / segments, j / sides);
    }
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const p = i * (sides + 1) + j, q = p + sides + 1;
    indices.push(p, p + 1, q + sides + 2, p, q + sides + 2, q + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [-radius - tube, y - tube, -radius - tube], max: [radius + tube, y + tube, radius + tube] } });
}

export default async function make() {
  const source = readFileSync(SOURCE), { json, binStart } = glbJson(source);
  const primitiveColors = new Map(), colorMats = new Map(), materials = [];
  const keyOf = (color) => color.slice(0, 3).map((v) => v.toFixed(3)).join(',');

  for (const primitive of json.meshes[0].primitives) {
    const pos = attributeReader(source, json, binStart, primitive.attributes.POSITION);
    const normal = attributeReader(source, json, binStart, primitive.attributes.NORMAL);
    const colors = attributeReader(source, json, binStart, primitive.attributes.COLOR_0);
    const indices = indexReader(source, json, binStart, primitive.indices);
    const metallic = json.materials[primitive.material].pbrMetallicRoughness.metallicFactor || 0;
    const groups = new Map();
    for (let t = 0; t < indices.length; t += 3) {
      const sourceTriangle = indices.slice(t, t + 3);
      const average = [0, 1, 2].map((k) => sourceTriangle.reduce((sum, i) => sum + colors[i][k], 0) / 3);
      const key = `${primitive.material}:${keyOf(average)}`;
      let group = groups.get(key);
      if (!group) {
        let material = colorMats.get(key);
        if (material === undefined) {
          const color = average.map((v) => v * (metallic > 0.3 ? 1 - metallic : 1));
          material = materials.length;
          colorMats.set(key, material);
          materials.push({ name: `Original material ${primitive.material} · ${keyOf(average)}`, color: [...color, 1] });
        }
        group = { material, remap: new Map(), positions: [], normals: [], uvs: [], indices: [] };
        groups.set(key, group);
      }
      for (const sourceIndex of sourceTriangle) {
        let local = group.remap.get(sourceIndex);
        if (local === undefined) {
          local = group.positions.length / 3;
          group.remap.set(sourceIndex, local);
          group.positions.push(...pos[sourceIndex]);
          group.normals.push(...normal[sourceIndex]);
          group.uvs.push(0, 0);
        }
        group.indices.push(local);
      }
    }
    for (const group of groups.values()) {
      const P = group.positions;
      allParts().push({ material: group.material, positions: P, normals: group.normals, uvs: group.uvs, indices: group.indices,
        box: { min: [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k))) } });
    }
  }

  const sourceWood = colorMats.get('0:0.054,0.016,0.006');
  const sourceBrass = colorMats.get('1:0.791,0.479,0.037');
  const plateMaterial = materials.length;
  materials.push({ name: 'Warm paper nameplate', color: [0.87, 0.79, 0.61, 1] });
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean globe label', texture: 0 });

  // A small fitted cartouche on the front of the original wooden foot.
  roundedBox(plateMaterial, 0, 0.088, 0.264, 0.158, 0.058, 0.012, 0.008, { seg: 1, res: 0.12 });
  const label = await labelTexture([
    { text: '지구본', size: 46, color: '#51341e' },
    { text: '세계와 위도·경도', size: 23, color: '#765b3b' },
  ], { width: 320, height: 130, paper: '#f3e8ce', border: '#b99752', radius: 13, out: [256, 104] });
  decal(labelMaterial, 0, 0.088, 0.271, 0.137, 0.045, '+z');

  // Little brass fixing heads and two turned lines on the foot keep the stand feeling made, not printed.
  for (const x of [-0.066, 0.066]) cylinder(sourceBrass, x, 0.088, 0.273, 0.0055, 0.003, { axis: 'z', seg: 8, bevel: 0.001, res: 0.02 });
  if (sourceWood !== undefined) {
    torus(sourceWood, 0.247, 0.0022, 0.035);
    torus(sourceWood, 0.247, 0.0022, 0.126);
  }

  return { materials, textures: [label], bake: { strength: 0.12 } };
}
