import { readFileSync } from 'node:fs';
import { allParts, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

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

export default async function make() {
  const source = readFileSync(SOURCE), { json, binStart } = glbJson(source);
  const colorMats = new Map(), materials = [];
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

  const labelMaterial = materials.length;
  materials.push({ name: 'Korean globe label', texture: 0 });

  // A small printed cartouche sits on the +z face of the original wooden foot; its corner dots read as fasteners.
  const label = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="130">' +
    '<rect x="3" y="3" width="314" height="124" rx="14" fill="#f3e8ce" stroke="#b99752" stroke-width="5"/>' +
    '<g fill="#9b773d"><circle cx="17" cy="17" r="4"/><circle cx="303" cy="17" r="4"/><circle cx="17" cy="113" r="4"/><circle cx="303" cy="113" r="4"/></g>' +
    '<text x="160" y="54" font-family="WenQuanYi Zen Hei" font-size="46" fill="#51341e" text-anchor="middle">지구본</text>' +
    '<text x="160" y="96" font-family="WenQuanYi Zen Hei" font-size="23" fill="#765b3b" text-anchor="middle">세계와 위도·경도</text></svg>', 256, 104);
  decal(labelMaterial, 0, 0.088, 0.268, 0.12, 0.045, '+z');

  return { materials, textures: [label], bake: { strength: 0.12 } };
}
