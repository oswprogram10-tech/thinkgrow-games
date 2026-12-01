// Family-local build, inspection, and comparison runner. Never visits other assets.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = join(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat098');
const VIEWER = join(SCRATCH, 'refine');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${file}`);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) };
}

function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}

const mode = process.argv[2] || 'verify';
if (mode === 'build') {
  for (const row of rows) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render') {
  // Six pairs: all five species plus the broad dwarf-yew growth form.
  const selected = [rows[0], rows[2], rows[4], rows[6], rows[8], rows[3]];
  const args = [join(VIEWER, 'ev.cjs'), join(RUN, 'cmp.png')];
  for (const row of selected) {
    const distance = Math.max(row.h * 2.38, row.w * 1.83, row.d * 1.83).toFixed(3);
    const aim = (row.h * 0.44).toFixed(3);
    args.push(`${row.name} 원본@${distance}@${aim}=${join(VIEWER, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@${distance}@${aim}=${join(REFINED, basename(row.path))}`);
  }
  run(args, VIEWER, { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (mode === 'originals') {
  for (const row of rows) {
    const { bytes, json } = glb(join(VIEWER, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, kb: +(bytes.length / 1024).toFixed(1),
      colors: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      nodes: json.nodes?.length, images: json.images?.length || 0 }));
  }
} else if (mode === 'verify') {
  const report = [];
  for (const row of rows) {
    const file = join(REFINED, basename(row.path));
    const { bytes, json } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, accessor) => sum + accessor.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const error = Math.max(...dimensions.map((v, k) => Math.abs(v - target[k])),
      Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const binStart = 28 + bytes.readUInt32LE(12);
    const imageSizes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      const data = bytes.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      // Generated family images are PNGs; check their IHDR directly.
      if (image.mimeType !== 'image/png') throw Error('Expected PNG family textures');
      return [data.readUInt32BE(16), data.readUInt32BE(20)];
    });
    const shim = readFileSync(join(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    const pass = points <= 6000 && bytes.length <= 300 * 1024 && error < 0.00001 &&
      imageSizes.length <= 4 && imageSizes.every(size => size.every(n => n >= 128 && n <= 256)) &&
      json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && m.pbrMetallicRoughness.roughnessFactor === 1) &&
      shim === "export { default } from './_family-nat098.mjs';\n";
    const record = { name: row.name, points, kb: +(statSync(file).size / 1024).toFixed(1),
      dimensions: dimensions.map(v => +v.toFixed(4)), floor: +min[1].toFixed(7),
      textures: imageSizes, error, pass };
    report.push(record);
    console.log(JSON.stringify(record));
    if (!pass) process.exitCode = 1;
  }
  console.log(JSON.stringify({ rangeKB: [Math.min(...report.map(r => r.kb)), Math.max(...report.map(r => r.kb))],
    rangePoints: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))],
    passed: report.filter(r => r.pass).length, total: report.length }));
} else {
  throw Error(`Unknown family check mode: ${mode}`);
}
