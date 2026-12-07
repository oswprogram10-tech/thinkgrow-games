import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { originalColors, originalLayout, originalMaterials } from './_bundle-prp165-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/prp165`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function child(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.status}`);
}

function audit() {
  const report = [], sharedTextures = new Set();
  for (const row of rows) {
    const file = `${refined}${basename(row.path)}`, data = readFileSync(file);
    const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength));
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const textures = (json.textures || []).length, images = (json.images || []).length;
    const c = originalColors(row.short), l = originalLayout(row.short);
    const keys = ['body', 'steel', 'rubber', 'fitting', 'glass', 'ink', 'cleat', null, 'cream', 'cleat', 'ivory'];
    keys.forEach((key, i) => {
      if (key && c[key].some((v, k) => Math.abs(v - json.materials[i].pbrMetallicRoughness.baseColorFactor[k]) > 1e-7)) throw new Error(`${row.short}: wrong ${key} colour`);
    });
    if (points > 6000 || data.length > 300000 || textures > 6 || images > 6) throw new Error(`${row.short}: HARD BUDGET FAILURE`);
    if (size.some((v, k) => Math.abs(v - expected[k]) > 0.000002) || Math.abs(min[1]) > 0.000002 || Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) throw new Error(`${row.short}: dimension/centering failure ${JSON.stringify({min,max,size})}`);
    const binary = 28 + jsonLength;
    const imageHashes = json.images.map(image => {
      const view = json.bufferViews[image.bufferView], bytes = data.subarray(binary + (view.byteOffset || 0), binary + (view.byteOffset || 0) + view.byteLength);
      if (image.mimeType !== 'image/png' || bytes.readUInt32BE(16) > 512 || bytes.readUInt32BE(20) > 512) throw new Error(`${row.short}: oversized texture`);
      return createHash('sha256').update(bytes).digest('hex');
    });
    sharedTextures.add(imageHashes.join(','));
    const readAccessor = index => {
      const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC3: 3 }[a.type];
      const bytes = a.componentType === 5123 ? 2 : 4, read = { 5126: 'readFloatLE', 5123: 'readUInt16LE', 5125: 'readUInt32LE' }[a.componentType];
      return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => data[read](binary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes)));
    };
    const componentsOf = material => {
      const primitive = json.meshes.flatMap(m => m.primitives).find(p => p.material === material);
      if (!primitive) return [];
      const p = readAccessor(primitive.attributes.POSITION), indices = readAccessor(primitive.indices).flat();
      const parents = p.map((_, i) => i), welded = new Map();
      const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
      const join = (a, b) => { parents[root(b)] = root(a); };
      p.forEach((point, i) => {
        const key = point.map(v => Math.round(v * 1e6)).join(',');
        if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
      });
      for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
      const groups = new Map();
      p.forEach((point, i) => { const r = root(i); const points = groups.get(r) || []; points.push(point); groups.set(r, points); });
      return [...groups.values()].map(points => {
        const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
        return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: max.map((v, k) => v - min[k]) };
      });
    };
    const rubber = componentsOf(2), expectedWheels = l.wheels.length ? l.wheels : l.tracks;
    let wheelError = 0;
    for (const source of expectedWheels) {
      const candidates = rubber.filter(p => p.size[0] > 0.1 && p.size[0] < 0.3);
      const wheel = candidates.sort((a, b) => Math.hypot(...a.center.map((v, k) => v - source.center[k])) - Math.hypot(...b.center.map((v, k) => v - source.center[k])))[0];
      if (!wheel) throw new Error(`${row.short}: missing source wheel/track`);
      wheelError = Math.max(wheelError, ...wheel.min.map((v, k) => Math.abs(v - source.min[k])), ...wheel.max.map((v, k) => Math.abs(v - source.max[k])));
    }
    if (wheelError > 0.00001) throw new Error(`${row.short}: wheel/track bounds shifted by ${wheelError}`);
    const engine = componentsOf(0).find(p => p.size.every((v, k) => Math.abs(v - l.engine.size[k]) < 0.00001));
    if (!engine || Math.abs(engine.center[2] - (l.cab.center[2] - 0.11)) > 0.00001 || engine.max[2] > l.cab.max[2] - 0.05) throw new Error(`${row.short}: front engine obstruction`);
    report.push({ short: row.short, bytes: data.length, KB: +(data.length / 1024).toFixed(1), points, textures,
      size: size.map(v => +v.toFixed(4)).join(' x '), floor: +min[1].toFixed(6), wheelOrTrackErrorMetres: +wheelError.toFixed(8), originalBucketTeeth: l.teeth.length,
      cabFront: +l.cab.max[2].toFixed(5), engineFront: +(l.cab.center[2] + 0.29).toFixed(5) });
  }
  if (sharedTextures.size !== 1) throw new Error('Textures are not reused across the bundle');
  const comparison = `${run}/cmp.png`, png = readFileSync(comparison);
  if (png.readUInt32BE(16) !== 960 || png.readUInt32BE(20) !== 4560) throw new Error('Final comparison must contain all six pairs');
  if (rows.some(row => statSync(`${refined}${basename(row.path)}`).mtimeMs > statSync(comparison).mtimeMs)) throw new Error('Comparison predates the final GLBs');
  console.log(JSON.stringify(report, null, 2));
  console.log('PASS: six catalog bounds; original wheel/track bounds; exact original pigments; 3 shared textures <=512px; all GLBs <300000 bytes / 6000 points; final comparison current.');
}

const action = process.argv[2] || 'audit';
if (action === 'build') for (const row of rows) child('node', ['build.mjs', '--asset', row.id], tools);
else if (action === 'render') {
  const args = rows.flatMap(row => [`${row.name} 원본@6.1@1.03=orig-bld/${row.short}.glb`, `${row.name} 개선@6.1@1.03=${refined}${basename(row.path)}`]);
  child('node', ['ev.cjs', `${run}/cmp.png`, ...args], `${scratch}/refine`);
} else if (action === 'audit') audit();
else throw new Error(`Unknown check: ${action}`);
