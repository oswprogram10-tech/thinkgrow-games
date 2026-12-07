// Family-local build, comparison and binary-budget checks; no other families are touched.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/nat011`;
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUTPUT = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const bin = bytes.subarray(28 + length);
  return { bytes, json, bin };
}

function invoke(script, args, options = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: TOOLS, stdio: 'inherit', ...options,
  });
  if (result.status !== 0) throw Error(`${basename(script)} exited ${result.status}`);
}

function inspectOriginals() {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json: j } = glb(`${ROOT}/refine/orig-bld/${row.short}.glb`);
    const counts = j.meshes.flatMap(m => m.primitives).map(p => j.accessors[p.attributes.POSITION].count);
    console.log(JSON.stringify({ name: row.name, nodes: j.nodes, materials: j.materials,
      points: counts.reduce((a, b) => a + b, 0), accessors: j.accessors.filter(a => a.type === 'VEC3').map(a => ({ count: a.count, min: a.min, max: a.max })) }));
  }
}

async function audit() {
  const { default: sharp } = await import('sharp');
  const results = [];
  const shared = new Map();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const file = resolve(OUTPUT, basename(row.path));
    const { bytes, json: j, bin } = glb(file);
    const primitivePositions = new Set(j.meshes.flatMap(m => m.primitives).map(p => p.attributes.POSITION));
    const points = [...primitivePositions].reduce((n, i) => n + j.accessors[i].count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const i of primitivePositions) {
      const a = j.accessors[i], v = j.bufferViews[a.bufferView];
      for (let n = 0; n < a.count; n++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + n * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) throw Error(`Nonfinite position: ${row.short}`);
        lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x);
      }
    }
    const dimensions = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]];
    const target = [row.w, row.d, row.h];
    if (dimensions.some((v, k) => Math.abs(v - target[k]) > 0.000001)) throw Error(`Dimensions differ: ${row.short}`);
    if (Math.abs(lo[1]) > 0.000001 || Math.abs(hi[0] + lo[0]) > 0.000001 || Math.abs(hi[2] + lo[2]) > 0.000001) throw Error(`Off centre or floor: ${row.short}`);
    if (points > 2500 || bytes.length > 120000) throw Error(`Budget exceeded: ${row.short}, ${points} points, ${bytes.length} bytes`);
    if ((j.textures?.length || 0) > 4 || j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Texture/opacity error: ${row.short}`);
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw Error(`Texture dimensions/alpha: ${row.short}`);
      const hash = createHash('sha256').update(data).digest('hex');
      shared.set(hash, (shared.get(hash) || 0) + 1);
    }
    const forward = readFileSync(new URL(`./${row.short}.mjs`, import.meta.url), 'utf8');
    if (forward !== "export { default } from './_family-nat011.mjs';\n") throw Error(`Forwarder differs: ${row.short}`);
    const result = { short: row.short, name: row.name, bytes: statSync(file).size, KB: +(bytes.length / 1024).toFixed(2), points,
      size: dimensions.map(v => +v.toFixed(6)), floor: lo[1], textures: j.textures?.length || 0 };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ checked: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))],
    points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], uniqueTextures: shared.size,
    textureReuse: [...shared.values()], allPassed: true }));
}

function render(originalsOnly = false) {
  // Six different species, from cotton heads to leafy sedges and the papyrus umbrella.
  const chosen = [0, 2, 6, 10, 18, 22];
  const args = [`${RUN}/cmp.png`];
  for (const i of chosen) {
    const row = rows[i], label = row.name.split(' · ')[0];
    const distance = Math.max(1.0, row.h * 2.9, row.w * 2.0);
    const target = row.h * 0.43;
    args.push(`${label} 원본@${distance}@${target}=${ROOT}/refine/orig-bld/${row.short}.glb`);
    if (!originalsOnly) args.push(`${label} 개선@${distance}@${target}=${OUTPUT}/${basename(row.path)}`);
  }
  invoke(`${ROOT}/refine/ev.cjs`, args, { cwd: `${ROOT}/refine`, env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } });
  console.log(`Comparison: ${RUN}/cmp.png`);
}

function renderRefined(filter) {
  const back = filter.includes('--back');
  const selected = filter.filter(v => !v.startsWith('--'));
  const args = [`${RUN}/cmp.png`];
  for (const [i, row] of rows.entries()) {
    if (selected.length && !selected.includes(String(i))) continue;
    const distance = Math.max(1.0, row.h * 2.9, row.w * 2.0);
    args.push(`${row.name}@${distance}@${row.h * .43}=${OUTPUT}/${basename(row.path)}`);
  }
  invoke(`${ROOT}/refine/ev.cjs`, args, { cwd: `${ROOT}/refine`, env: { ...process.env,
    VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) } });
  console.log(`Refined review: ${RUN}/cmp.png`);
}

function renderDistance() {
  const args = [`${RUN}/cmp.png`];
  for (const i of [0, 2, 6, 10, 18, 22]) {
    const row = rows[i];
    for (const distance of [3, 15]) args.push(`${row.name.split(' · ')[0]} ${distance} m@${distance}@${row.h * .43}=${OUTPUT}/${basename(row.path)}`);
  }
  invoke(`${ROOT}/refine/ev.cjs`, args, { cwd: `${ROOT}/refine`, env: { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) } });
  console.log(`Distance review: ${RUN}/cmp.png`);
}

const [command, ...filter] = process.argv.slice(2);
if (command === 'originals') inspectOriginals();
else if (command === 'build') {
  for (const [i, row] of rows.entries()) if (!filter.length || filter.includes(String(i)) || filter.includes(row.short)) invoke(resolve(TOOLS, 'build.mjs'), ['--asset', row.id]);
} else if (command === 'audit') await audit();
else if (command === 'render') render();
else if (command === 'render-originals') render(true);
else if (command === 'render-refined') renderRefined(filter);
else if (command === 'render-distance') renderDistance();
else throw Error('Use originals, build [indices], audit, render, render-refined [indices] [--back], or render-distance.');
