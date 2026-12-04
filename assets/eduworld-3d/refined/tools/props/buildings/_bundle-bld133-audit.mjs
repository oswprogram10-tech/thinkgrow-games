// Read-only geometry inspection, budget checks and comparison rendering for bld133.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld133';
export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [bytes, method] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const out = [], offset = (view.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    let value = glb.bin[method](offset + i * (view.byteStride || bytes * n) + k * bytes);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    out.push(value);
  }
  return out;
}

const bound = (positions) => ({
  min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
});
const round = (a) => a.map((v) => +v.toFixed(5));

export function components(glb) {
  const groups = [];
  for (const primitive of glb.json.meshes.flatMap((m) => m.primitives)) {
    const P = accessor(glb, primitive.attributes.POSITION), C = accessor(glb, primitive.attributes.COLOR_0);
    const channels = C.length / (P.length / 3), I = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(glb, primitive.indices);
    const parents = [], owners = new Map(), tris = [];
    const root = (i) => parents[i] === i ? i : parents[i] = root(parents[i]);
    for (let i = 0; i < I.length; i += 3) {
      const tri = I.slice(i, i + 3), id = tris.length;
      parents.push(id); tris.push(tri);
      for (const v of tri) {
        const key = [...P.slice(v * 3, v * 3 + 3), ...C.slice(v * channels, (v + 1) * channels)].map((q) => q.toFixed(5)).join(',');
        if (owners.has(key)) parents[root(id)] = root(owners.get(key));
        else owners.set(key, id);
      }
    }
    const joined = new Map();
    tris.forEach((tri, i) => { const r = root(i); if (!joined.has(r)) joined.set(r, []); joined.get(r).push(...tri); });
    for (const ids of joined.values()) {
      const positions = ids.flatMap((i) => P.slice(i * 3, i * 3 + 3));
      groups.push({ material: primitive.material, color: C.slice(ids[0] * channels, (ids[0] + 1) * channels), positions, ...bound(positions) });
    }
  }
  return groups;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--compare')) {
    const args = rows.flatMap((row) => [
      `${row.name} 원본@13.5@2.08=orig-bld/${row.short}.glb`,
      `${row.name} 개선@13.5@2.08=${REFINED}/${row.path.split('/').pop()}`,
    ]);
    const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], { cwd: SOURCE, stdio: 'inherit' });
    process.exit(result.status ?? 1);
  }
  const original = process.argv.includes('--original');
  let shared;
  for (const row of rows) {
    const glb = readGlb(original ? `${SOURCE}/orig-bld/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`);
    if (original) {
      console.log(row.short);
      components(glb).forEach((p, i) => console.log(JSON.stringify({ i, m: p.material, c: round(p.color), center: round(p.min.map((v, k) => (v + p.max[k]) / 2)), size: round(p.min.map((v, k) => p.max[k] - v)), points: p.positions.length / 3 })));
      continue;
    }
    const points = glb.json.meshes.reduce((s, m) => s + m.primitives.reduce((n, p) => n + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    const positions = glb.json.meshes.flatMap((m) => m.primitives.flatMap((p) => accessor(glb, p.attributes.POSITION))), bounds = bound(positions);
    const size = [bounds.max[0] - bounds.min[0], bounds.max[2] - bounds.min[2], bounds.max[1] - bounds.min[1]];
    const hashes = [], textureSizes = [];
    for (const image of glb.json.images || []) {
      const view = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      if (meta.width > 512 || meta.height > 256) throw Error(`${row.short}: oversized texture`);
      textureSizes.push(`${meta.width}x${meta.height}`);
      hashes.push(createHash('sha256').update(bytes).digest('hex'));
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error('Bundle textures differ');
    shared = hashes;
    if (points > 10000 || glb.data.length > 450 * 1024 || hashes.length > 6) throw Error(`${row.short}: over budget`);
    if (size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 2e-6)) throw Error(`${row.short}: catalog size mismatch`);
    if (Math.abs(bounds.min[1]) > 1e-6 || Math.abs(bounds.min[0] + bounds.max[0]) > 1e-6 || Math.abs(bounds.min[2] + bounds.max[2]) > 1e-6) throw Error(`${row.short}: floor or center mismatch`);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.path !== row.path) throw Error('Manifest mismatch');
    console.log(`${row.short}: ${(glb.data.length / 1024).toFixed(2)} KB; ${points} points; ${hashes.length} shared textures (${textureSizes.join(', ')})`);
    console.log(`${size.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${bounds.min[1].toFixed(3)}`);
  }
  if (!original) console.log('PASS: exact dimensions, centered footprints, y=0, budgets, shared textures and manifests.');
}
