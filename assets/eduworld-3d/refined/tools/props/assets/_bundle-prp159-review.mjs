// Read-only GLB audit and the task's sequential comparison renderer, for this bundle only.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${root}/oc/runs/prp159`, viewer = `${root}/refine`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), binary: data.subarray(28 + length) };
}

function accessor(model, index) {
  const { json, binary } = model, a = json.accessors[index], view = json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const [bytes, method, divisor] = types[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
    return binary[method](at) / (a.normalized ? divisor : 1);
  }));
}

async function audit() {
  const results = [];
  for (const row of rows) {
    const model = glb(resolve(refined, basename(row.path))), original = glb(`${viewer}/orig-bld/${row.short}.glb`);
    const primitives = model.json.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((n, p) => n + model.json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) for (const v of accessor(model, p.attributes.POSITION)) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]);
    }
    const measured = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const a = original.json.meshes[0].primitives[0].attributes.COLOR_0;
    const originalBody = accessor(original, a)[row.short.includes('airport-baggage-tug') ? 708 : 744].slice(0, 3);
    const material = model.json.materials[0].pbrMetallicRoughness;
    const colorError = Math.max(...originalBody.map((c, k) => Math.abs(c - material.baseColorFactor[k])));
    const sourceColors = [...new Map(original.json.meshes.flatMap((m) => m.primitives)
      .flatMap((p) => accessor(original, p.attributes.COLOR_0)).map((c) => [c.slice(0, 3).join(','), c.slice(0, 3)])).values()];
    const mainColorError = Math.max(...model.json.materials.slice(0, 6).map((m) => {
      const color = m.pbrMetallicRoughness.baseColorFactor;
      return Math.min(...sourceColors.map((c) => Math.max(...c.map((v, k) => Math.abs(v - color[k])))));
    }));
    const textureCount = model.json.textures?.length || 0;
    const textureSizes = [];
    for (const image of model.json.images || []) {
      const view = model.json.bufferViews[image.bufferView], start = view.byteOffset || 0;
      const { width, height } = await sharp(model.binary.subarray(start, start + view.byteLength)).metadata();
      textureSizes.push([width, height]);
    }
    const coatView = model.json.bufferViews[model.json.images[0].bufferView], coatStart = coatView.byteOffset || 0;
    const { data: coatPixels } = await sharp(model.binary.subarray(coatStart, coatStart + coatView.byteLength)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const finishMeanLinear = coatPixels.reduce((sum, pixel) => {
      const c = pixel / 255; return sum + (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0) / coatPixels.length;
    const sizeOK = measured.every((n, k) => Math.abs(n - expected[k]) < 0.000003);
    const centered = Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001;
    const grounded = Math.abs(min[1]) < 0.000001;
    const passed = sizeOK && centered && grounded && colorError < 0.0000001 && mainColorError < 0.00001 && finishMeanLinear > 0.98 && points <= 6000 && model.data.length <= 300000 && textureCount <= 6 && textureSizes.every((s) => Math.max(...s) <= 512);
    const result = {
      short: row.short, bytes: model.data.length, KB: +(model.data.length / 1024).toFixed(2), points,
      textures: textureCount, size: measured.map((n) => +n.toFixed(7)), floor: min[1], centered,
      sourceBodyColorError: colorError, sourceMainColorError: mainColorError,
      finishMeanLinear: +finishMeanLinear.toFixed(5), textureSizes, passed,
    };
    console.log(JSON.stringify(result)); results.push(result);
  }
  if (results.some((r) => !r.passed)) process.exitCode = 1;
}

async function render() {
  const items = rows.flatMap((r) => [
    `${r.name} 원본@5.4@0.65=orig-bld/${r.short}.glb`,
    `${r.name} 개선@5.4@0.65=${resolve(refined, basename(r.path))}`,
  ]);
  const output = `${run}/cmp.png`;
  const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: viewer, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Comparison render failed: ${result.status}`);
  // Reorder the viewer's cells without changing their pixels: each row contains
  // original/refined front views followed by original/refined back views.
  const png = readFileSync(output), cells = [];
  for (let i = 0; i < rows.length; i++) {
    for (const [column, sourceX, sourceY] of [[0, 0, i * 760], [1, 0, i * 760 + 380], [2, 480, i * 760], [3, 480, i * 760 + 380]]) {
      const input = await sharp(png).extract({ left: sourceX, top: sourceY, width: 480, height: 380 }).png().toBuffer();
      cells.push({ input, left: column * 480, top: i * 380 });
    }
  }
  writeFileSync(output, await sharp({ create: { width: 1920, height: rows.length * 380, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer());
  console.log(output);
}

if (process.argv[2] === 'render') await render();
else await audit();
