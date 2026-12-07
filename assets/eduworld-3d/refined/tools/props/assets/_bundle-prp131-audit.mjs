// Bundle-local verification only; never changes an asset or the shared tools.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = ROOT + '/oc/runs/prp131';
const REFINE = ROOT + '/refine';
const OUTPUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const BENCH_HASHES = {
  'interior-200-open-lab-bench-003-v1': 'b529d58117f09b7b0e8f680c15abb768cd7a638072dfe3af590a28993e2f3dc5',
  'interior-200-open-lab-bench-002-v1': '292b5086e20282adb3b5851ae769bbbc186dd191ea137cd31c1e10fc7bc89baf',
};

function glb(path) {
  const data = readFileSync(path), len = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + len).trim());
  return { data, json, bin: 28 + len };
}

async function audit() {
  for (const row of rows) {
    const { data, json, bin } = glb(OUTPUT + '/ew3d-' + row.short + '.glb');
    const primitives = json.meshes.flatMap(mesh => mesh.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const textures = json.textures?.length || 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k]); max[k] = Math.max(max[k], a.max[k]); }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    // Accepted bench worktops include flush, non-volume decals at catalog height.
    if (size.some((v, i) => Math.abs(v - target[i]) > 1e-6) || Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error('Wrong size/centering: ' + row.short);
    if (points > 6000 || data.length > 300000 || textures > 6) throw Error('Budget exceeded: ' + row.short);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Transparent material: ' + row.short);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageData = data.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength);
      const metadata = await sharp(imageData).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw Error('Oversize texture: ' + row.short);
    }
    // Read each original separately; do not assume sibling variants share colors.
    const original = glb(REFINE + '/orig-bld/' + row.short + '.glb');
    const sourceColors = [];
    for (const mesh of original.json.meshes) for (const primitive of mesh.primitives) {
      if (primitive.attributes.COLOR_0 === undefined) continue;
      const a = original.json.accessors[primitive.attributes.COLOR_0], v = original.json.bufferViews[a.bufferView];
      if (a.componentType !== 5126 || a.type !== 'VEC4') throw Error('Unexpected original color encoding');
      for (let i = 0; i < a.count; i++) {
        const offset = original.bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 16);
        sourceColors.push([0, 1, 2, 3].map(k => original.data.readFloatLE(offset + k * 4)));
      }
    }
    for (const material of json.materials) {
      if (!/^Original (ivory|variant drawer|blue-grey)/.test(material.name)) continue;
      const factor = material.pbrMetallicRoughness.baseColorFactor;
      if (!sourceColors.some(c => c.every((v, k) => Math.abs(v - factor[k]) < 1e-7))) throw Error('Source color changed: ' + row.short + ': ' + material.name);
    }
    const hash = createHash('sha256').update(data).digest('hex');
    if (BENCH_HASHES[row.short] && hash !== BENCH_HASHES[row.short]) throw Error('Accepted bench changed: ' + row.short);
    console.log(JSON.stringify({ short: row.short, kb: +(data.length / 1024).toFixed(2), bytes: data.length, points, textures, size, floor: min[1], acceptedBenchUnchanged: BENCH_HASHES[row.short] ? true : undefined }));
  }
}

function render() {
  const args = [REFINE + '/ev.cjs', RUN + '/cmp.png'];
  for (const row of rows) {
    args.push(`${row.name} 원본@3.6@0.45=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@3.6@0.45=${OUTPUT}/ew3d-${row.short}.glb`);
  }
  const result = spawnSync(process.execPath, args, { cwd: REFINE, stdio: 'inherit', timeout: 120000 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error('Comparison render failed: ' + result.status);
  console.log('Final comparison: ' + RUN + '/cmp.png');
}

const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const norm = a => { const n = Math.hypot(...a); return a.map(v => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function project(point, angle, offsetX, offsetY) {
  const camera = [Math.sin(angle) * 3.6, 3.6 * .62, Math.cos(angle) * 3.6];
  const forward = norm([0, .45, 0].map((v, k) => v - camera[k]));
  const right = norm(cross(forward, [0, 1, 0])), up = cross(right, forward);
  const delta = point.map((v, k) => v - camera[k]), depth = dot(delta, forward);
  const focal = 180 / Math.tan(16 * Math.PI / 180);
  return [Math.round(offsetX + 240 + focal * dot(delta, right) / depth), Math.round(offsetY + 180 - focal * dot(delta, up) / depth)];
}

async function colors() {
  const { data, info } = await sharp(RUN + '/cmp.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let model = 2; model < rows.length; model++) {
    const row = rows[model];
    for (const face of ['back', 'rightSide', 'leftSide']) {
      const means = [];
      for (const refined of [false, true]) {
        const samples = [];
        for (let y = 0; y < 31; y++) for (let x = 0; x < 31; x++) {
          const back = face === 'back', frontView = face === 'rightSide';
          const point = back
            ? [row.w * (-.36 + x * .72 / 30), .18 + y * .65 / 30, -row.d / 2 + .0095]
            : [(frontView ? 1 : -1) * row.w / 2, .18 + y * .65 / 30, row.d * (-.30 + x * .60 / 30)];
          const [px, py] = project(point, frontView ? .55 : Math.PI + .7, frontView ? 0 : 480, model * 760 + (refined ? 380 : 0));
          const index = (py * info.width + px) * info.channels;
          const rgb = [...data.subarray(index, index + 3)];
          // Omit ivory modular joints and metal fittings, sample only warm wood.
          if (rgb[0] - rgb[1] > 13 && rgb[1] - rgb[2] > 15 && rgb[0] < 215) samples.push(rgb);
        }
        const mean = [0, 1, 2].map(k => samples.reduce((s, rgb) => s + rgb[k], 0) / samples.length);
        means.push(mean);
      }
      console.log(JSON.stringify({ short: row.short, face, original: means[0].map(v => +v.toFixed(2)), refined: means[1].map(v => +v.toFixed(2)), percentDifference: means[1].map((v, k) => +(100 * (v / means[0][k] - 1)).toFixed(2)) }));
    }
  }
}

const command = process.argv[2] || 'audit';
if (command === 'audit') await audit();
else if (command === 'render') render();
else if (command === 'colors') await colors();
else throw Error('Unknown command: ' + command);
