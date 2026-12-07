// Family-local build, visual comparison and GLB budget checks. No shared tooling changes.
import { readFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat084';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const selected = [0, 4, 8, 9, 14, 1];
function glb(path) {
  const data = readFileSync(path);
  return { data, json: JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) };
}
function exec(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Failed (${result.status}): ${args.join(' ')}`);
}
const mode = process.argv[2];
if (mode === 'inspect') {
  for (const i of selected) {
    const row = rows[i], { data, json } = glb(join(scratch, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, kb: +(data.length / 1024).toFixed(1), materials: json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })), nodes: json.nodes.length, meshes: json.meshes.length }));
  }
} else if (mode === 'build') {
  const subset = process.argv[3] === 'sample' ? selected.map(i => rows[i]) : rows;
  for (const row of subset) exec(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render') {
  const args = ['ev.cjs', join(run, 'cmp.png')];
  for (const i of selected) {
    const row = rows[i], dist = +(Math.max(row.h * 2.18, row.w * 2.05, row.d * 2.05)).toFixed(2);
    const aim = +(row.h * 0.43).toFixed(2);
    args.push(`${row.name} 원본@${dist}@${aim}=${join(scratch, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@${dist}@${aim}=${join(refined, basename(row.path))}`);
  }
  exec(args, scratch, { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) });
  console.log(join(run, 'cmp.png'));
} else if (mode === 'verify') {
  let loKB = Infinity, hiKB = 0, loP = Infinity, hiP = 0, sharedTextureHashes;
  const geometryHashes = new Set();
  for (const row of rows) {
    const { data, json } = glb(join(refined, basename(row.path)));
    let points = 0, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    const binStart = 20 + data.readUInt32LE(12) + 8;
    const geometryHash = createHash('sha256');
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const a = json.accessors[p.attributes.POSITION];
      points += a.count;
      const view = json.bufferViews[a.bufferView], offset = binStart + (view.byteOffset || 0) + (a.byteOffset || 0);
      geometryHash.update(data.subarray(offset, offset + a.count * 12));
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = data.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw new Error('Non-finite vertex: ' + row.short);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const geometryDigest = geometryHash.digest('hex');
    if (geometryHashes.has(geometryDigest)) throw new Error('Duplicate geometry: ' + row.short);
    geometryHashes.add(geometryDigest);
    const dim = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - dim[k]) > 0.00001) throw new Error(`Size mismatch ${row.short}, axis ${k}`);
    if (Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw new Error('Not on floor/centered: ' + row.short);
    if (points > 6000 || data.length > 300 * 1024 || json.textures.length > 4) throw new Error('Budget exceeded: ' + row.short);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error('Transparency: ' + row.short);
    const textureHashes = [];
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], offset = binStart + (view.byteOffset || 0), encoded = data.subarray(offset, offset + view.byteLength);
      const meta = await sharp(encoded).metadata();
      if (![128, 256].includes(meta.width) || ![128, 256].includes(meta.height) || meta.hasAlpha) throw new Error('Texture size/alpha: ' + row.short);
      textureHashes.push(createHash('sha256').update(encoded).digest('hex'));
    }
    if (sharedTextureHashes && JSON.stringify(sharedTextureHashes) !== JSON.stringify(textureHashes)) throw new Error('Textures not shared: ' + row.short);
    sharedTextureHashes = textureHashes;
    const entry = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (entry !== "export { default } from './_family-nat084.mjs';\n") throw new Error('Incorrect forwarding module: ' + row.short);
    const manifestPath = join(refined, 'manifest', 'asset-' + row.short + '.json');
    if (!existsSync(manifestPath) || !JSON.parse(readFileSync(manifestPath, 'utf8'))[row.id]) throw new Error('Missing manifest: ' + row.short);
    const kb = data.length / 1024;
    loKB = Math.min(loKB, kb); hiKB = Math.max(hiKB, kb); loP = Math.min(loP, points); hiP = Math.max(hiP, points);
    console.log(`${row.short}: ${kb.toFixed(1)} KB, ${points} points, ${json.textures.length} opaque textures; ${row.w} x ${row.d} x ${row.h}; floor 0, centered`);
  }
  console.log(`PASS: ${rows.length} distinct models, ${loKB.toFixed(1)}–${hiKB.toFixed(1)} KB, ${loP}–${hiP} points; four identical family textures (128/256 px, no alpha).`);
} else {
  throw new Error('Use inspect, build [sample], render, or verify');
}
