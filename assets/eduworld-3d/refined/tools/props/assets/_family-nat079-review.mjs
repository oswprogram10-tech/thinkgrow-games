// Family-local build, comparison and strict budget audit; never writes other families.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = path.resolve(import.meta.dirname, '../..');
const REFINED = path.resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat079`;
const rows = fs.readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] ?? 'audit';
const selected = process.argv[3] ? rows.filter((r) => r.short.includes(process.argv[3])) : rows;
function run(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`Command failed: node ${args.join(' ')}`);
}
function glb(file) {
  const b = fs.readFileSync(file);
  return { bytes: b.length, json: JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) };
}
if (command === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'compare') {
  const samples = [rows[0], rows[5], rows[7], rows[9], rows[12], rows[14]];
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of samples) {
    const distance = (Math.max(row.w, row.d, row.h) * 2.50).toFixed(2), target = (row.h * .48).toFixed(2);
    args.push(`${row.name} 원본@${distance}@${target}=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${distance}@${target}=${REFINED}/${path.basename(row.library)}`);
  }
  run(args, `${SCRATCH}/refine`, { VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(`Final comparison: ${RUN}/cmp.png`);
} else if (command === 'originals') {
  for (const row of selected) {
    const { bytes, json: g } = glb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, kb: bytes / 1024, meshes: g.meshes?.map((m) => ({ name: m.name, primitives: m.primitives.map((p) => ({ points: g.accessors[p.attributes.POSITION].count, material: g.materials?.[p.material]?.name })) })), materials: g.materials?.map((m) => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
  }
} else if (command === 'audit') {
  const stats = [];
  for (const row of rows) {
    const { bytes, json: g } = glb(`${REFINED}/${path.basename(row.library)}`);
    const positionIds = new Set(g.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
    const accessors = [...positionIds].map((id) => g.accessors[id]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k]))), max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
    const expected = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - expected[k]) > .00001) throw new Error(`Dimension mismatch: ${row.short}`);
    if (Math.abs(min[1]) > .000001 || Math.abs(min[0] + max[0]) > .000001 || Math.abs(min[2] + max[2]) > .000001) throw new Error(`Not centered / grounded: ${row.short}`);
    if (points > 6000 || bytes > 300 * 1024 || (g.textures?.length ?? 0) > 4) throw new Error(`Over budget: ${row.short}`);
    if (g.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Transparent material: ${row.short}`);
    const binaryStart = 20 + fs.readFileSync(`${REFINED}/${path.basename(row.library)}`).readUInt32LE(12) + 8;
    const raw = fs.readFileSync(`${REFINED}/${path.basename(row.library)}`);
    for (const image of g.images ?? []) {
      const view = g.bufferViews[image.bufferView], offset = binaryStart + (view.byteOffset ?? 0);
      const info = await sharp(raw.subarray(offset, offset + view.byteLength)).metadata();
      if (info.width < 128 || info.width > 256 || info.height < 128 || info.height > 256 || info.hasAlpha) throw new Error(`Texture mismatch: ${row.short}`);
    }
    const wrapper = fs.readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat079.mjs';\n") throw new Error(`Wrapper mismatch: ${row.short}`);
    const item = { short: row.short, kb: +(bytes / 1024).toFixed(2), points, textures: g.textures?.length ?? 0, size: [row.w, row.d, row.h], grounded: true, centered: true };
    stats.push(item); console.log(JSON.stringify(item));
  }
  console.log(JSON.stringify({ count: stats.length, kbRange: [Math.min(...stats.map((s) => s.kb)), Math.max(...stats.map((s) => s.kb))], pointRange: [Math.min(...stats.map((s) => s.points)), Math.max(...stats.map((s) => s.points))], allPassed: true }));
} else throw new Error(`Unknown command ${command}`);
