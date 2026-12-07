// Local build, render and budget checks, scoped exclusively to family nat075.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat075');
const viewer = join(scratch, 'refine');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const sampleIndices = [1, 3, 8, 10, 14];
const samples = sampleIndices.map(i => rows[i]);
const execute = (file, args, cwd, env = {}) => {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd, env: { ...process.env, ...env }, stdio: 'inherit', timeout: 115000,
  });
  if (result.error || result.status !== 0) throw result.error || Error(`${file} exited ${result.status}`);
};
function glb(file) {
  const data = readFileSync(file);
  return { data, json: JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) };
}
const mode = process.argv[2];
if (mode === '--originals') {
  for (const row of rows.filter((_, i) => i % 3 === 0)) {
    const { data, json } = glb(join(viewer, 'orig-bld', row.short + '.glb'));
    const primitives = json.meshes.flatMap(m => m.primitives);
    console.log(JSON.stringify({ name: row.name, kb: +(data.length / 1024).toFixed(1),
      points: primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0),
      materials: json.materials, nodes: json.nodes.map(n => ({name: n.name, mesh: n.mesh, translation: n.translation})),
    }));
  }
} else if (mode === '--geometry') {
  const { default: make } = await import('./_family-nat075.mjs');
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  for (const row of rows) {
    reset();
    await make(row);
    console.log(JSON.stringify({ name: row.name, points: allParts().reduce((s, p) => s + p.positions.length / 3, 0),
      parts: allParts().length, size: sizeCheck(row).line }));
  }
} else if (mode === '--build' || mode === '--build-samples') {
  for (const row of mode === '--build' ? rows : samples) execute('build.mjs', ['--asset', row.id], tools);
} else if (mode === '--render') {
  const items = samples.flatMap(row => {
    const framing = `@${(Math.max(row.w, row.d, row.h) * 2.15).toFixed(3)}@${(row.h * .49).toFixed(3)}`;
    return [`${row.name} 원본${framing}=${join(viewer, 'orig-bld', row.short + '.glb')}`,
      `${row.name} 개선${framing}=${join(refined, basename(row.path))}`];
  });
  execute('ev.cjs', [join(run, 'cmp.png'), ...items], viewer, { VIEWS: '[["앞",0.55]]' });
} else if (mode === '--render-family') {
  const items = rows.map(row => `${row.name}@${(Math.max(row.w, row.d, row.h) * 2.15).toFixed(3)}@${(row.h * .49).toFixed(3)}=${join(refined, basename(row.path))}`);
  execute('ev.cjs', [join(run, 'family-final.png'), ...items], viewer, { VIEWS: '[["앞",0.55]]' });
} else if (mode === '--check') {
  let errors = 0;
  const stats = [];
  let textureSignatures;
  for (const row of rows) {
    const file = join(refined, basename(row.path)), { data, json } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const want = [row.w, row.h, row.d];
    const exact = want.every((v, k) => Math.abs(max[k] - min[k] - v) < .00001)
      && Math.abs(min[1]) < .000001 && Math.abs(min[0] + max[0]) < .000001 && Math.abs(min[2] + max[2]) < .000001;
    const opaque = json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && m.pbrMetallicRoughness.baseColorFactor[3] === 1);
    const entry = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    const entryOk = entry === "export { default } from './_family-nat075.mjs';\n";
    const binOffset = 20 + data.readUInt32LE(12) + 8;
    const imageBuffers = (json.images || []).map(img => {
      const view = json.bufferViews[img.bufferView];
      return data.subarray(binOffset + view.byteOffset, binOffset + view.byteOffset + view.byteLength);
    });
    const signatures = imageBuffers.map(buffer => buffer.toString('base64'));
    const textureSizes = imageBuffers.map(buffer => [buffer.readUInt32BE(16), buffer.readUInt32BE(20)]);
    const textureSizeOk = textureSizes.every(size => size.every(n => n >= 128 && n <= 256));
    const actualMin = [Infinity, Infinity, Infinity], actualMax = [-Infinity, -Infinity, -Infinity];
    const vectorAt = (accessorIndex, index) => {
      const accessor = json.accessors[accessorIndex], view = json.bufferViews[accessor.bufferView];
      const offset = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0) + index * (view.byteStride || 12);
      return [0, 1, 2].map(k => data.readFloatLE(offset + k * 4));
    };
    let invalidValues = 0, reversedFaces = 0;
    for (const primitive of primitives) {
      const positionIndex = primitive.attributes.POSITION, normalIndex = primitive.attributes.NORMAL;
      const count = json.accessors[positionIndex].count;
      for (let i = 0; i < count; i++) {
        const position = vectorAt(positionIndex, i), normal = vectorAt(normalIndex, i);
        if (![...position, ...normal].every(Number.isFinite) || Math.abs(Math.hypot(...normal) - 1) > .001) invalidValues++;
        for (let k = 0; k < 3; k++) { actualMin[k] = Math.min(actualMin[k], position[k]); actualMax[k] = Math.max(actualMax[k], position[k]); }
      }
      const accessor = json.accessors[primitive.indices], view = json.bufferViews[accessor.bufferView];
      const width = accessor.componentType === 5123 ? 2 : 4;
      const indexAt = i => data[width === 2 ? 'readUInt16LE' : 'readUInt32LE'](binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * width);
      for (let i = 0; i < accessor.count; i += 3) {
        const indices = [indexAt(i), indexAt(i + 1), indexAt(i + 2)];
        if (indices.some(index => index >= count)) { invalidValues++; continue; }
        const [a, b, c] = indices.map(index => vectorAt(positionIndex, index));
        const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
        const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const normals = indices.map(index => vectorAt(normalIndex, index));
        const dot = face.reduce((s, value, k) => s + value * normals.reduce((n, normal) => n + normal[k], 0), 0);
        if (dot < -1e-9) reversedFaces++;
      }
    }
    const binaryBoundsOk = want.every((v, k) => Math.abs(actualMax[k] - actualMin[k] - v) < .00001)
      && Math.abs(actualMin[1]) < .000001 && Math.abs(actualMax[0] + actualMin[0]) < .000001 && Math.abs(actualMax[2] + actualMin[2]) < .000001;
    textureSignatures ||= signatures;
    const shared = JSON.stringify(signatures) === JSON.stringify(textureSignatures);
    const ok = points <= 6000 && statSync(file).size <= 300000 && (json.textures?.length || 0) <= 4
      && exact && binaryBoundsOk && opaque && entryOk && shared && textureSizeOk && !invalidValues && !reversedFaces;
    if (!ok) errors++;
    const stat = { name: row.name, kb: +(data.length / 1024).toFixed(2), points,
      size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(n => +n.toFixed(4)),
      floor: min[1], textureSizes, exact, binaryBoundsOk, opaque, shared, entryOk, invalidValues, reversedFaces, ok };
    stats.push(stat);
    console.log(JSON.stringify(stat));
  }
  console.log(JSON.stringify({ models: rows.length, kb: [Math.min(...stats.map(s => s.kb)), Math.max(...stats.map(s => s.kb))],
    points: [Math.min(...stats.map(s => s.points)), Math.max(...stats.map(s => s.points))], errors }));
  if (errors) process.exitCode = 1;
} else {
  throw Error('Use --originals, --geometry, --build, --build-samples, --render, --render-family, or --check');
}
