// Family-only sequential build/render and direct GLB validation. Does not edit shared tools.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat113`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2];
if (command === 'build') {
  for (const row of rows) {
    const r = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (r.status !== 0) process.exit(r.status || 1);
  }
} else if (command === 'render') {
  const selected = [rows[0], rows[2], rows[4], rows[6], rows[8], rows[1]];
  const args = selected.flatMap((row) => {
    const view = `@${(row.h * 2.6).toFixed(2)}@${(row.h * 0.49).toFixed(2)}`;
    return [`${row.name} 원본${view}=orig-bld/${row.short}.glb`, `${row.name} 개선${view}=${REFINED}/${basename(row.path)}`];
  });
  const r = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], {
    cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) },
  });
  if (r.status !== 0) process.exit(r.status || 1);
  console.log(`${RUN}/cmp.png`);
} else if (command === 'check') {
  let bad = false;
  const textureHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const file = `${REFINED}/${basename(row.path)}`, data = readFileSync(file);
    const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength));
    const binary = data.subarray(28 + jsonLength);
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const positionIds = new Set(primitives.map((p) => p.attributes.POSITION));
    const count = [...positionIds].reduce((s, i) => s + json.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const id of positionIds) {
      const a = json.accessors[id], view = json.bufferViews[a.bufferView], offset = (view.byteOffset || 0) + (a.byteOffset || 0);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = binary.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`${row.short}: invalid position`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const exact = size.every((v, i) => Math.abs(v - expected[i]) < 0.000002);
    const centered = Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
    const floor = Math.abs(min[1]) < 0.000002;
    let textureOk = true;
    for (const image of json.images || []) {
      const v = json.bufferViews[image.bufferView], bytes = binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const meta = await sharp(bytes).metadata();
      textureOk &&= [128, 256].includes(meta.width) && [128, 256].includes(meta.height) && !meta.hasAlpha;
      textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    const opaque = json.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const wrapper = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8') === "export { default } from './_family-nat113.mjs';\n";
    const ok = exact && centered && floor && count <= 6000 && data.length <= 300000 && json.images.length <= 4 && textureOk && opaque && wrapper;
    bad ||= !ok;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${(data.length / 1024).toFixed(1)} KiB (${data.length} bytes), ${count} points; ${size.map((n) => n.toFixed(4)).join(' × ')}; floor=${min[1].toFixed(6)}; centered=${centered}; textures=${json.images.length}; opaque=${opaque}`);
  }
  console.log(`Distinct embedded textures across all ten: ${textureHashes.size}`);
  if (bad) process.exit(1);
} else {
  throw new Error('Use build, render, or check');
}
