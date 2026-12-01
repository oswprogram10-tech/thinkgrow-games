// Read-only budget/color audit and a serial comparison-render driver for this bundle only.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url)), refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = scratch + '/oc/runs/prp155', original = scratch + '/refine/orig-bld';
const rows = readFileSync(run + '/list.tsv', 'utf8').trim().split('\n').map((l) => {
  const [id, short, path, name, w, d, h] = l.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const bytes = readFileSync(path), n = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + n)), bin: bytes.subarray(n + 28) };
}

function readAccessor(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const out = [], bytes = [5126, 5125].includes(a.componentType) ? 4 : a.componentType === 5123 ? 2 : 1;
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes;
    out.push(a.componentType === 5126 ? g.bin.readFloatLE(offset) : a.componentType === 5125 ? g.bin.readUInt32LE(offset) : a.componentType === 5123 ? g.bin.readUInt16LE(offset) : g.bin[offset]);
  }
  return out;
}

async function audit() {
  let failed = false;
  const shared = new Map();
  for (const row of rows.filter((r) => !process.env.PRP155_ONLY || r.short.includes(process.env.PRP155_ONLY))) {
    const g = glb(refined + '/' + basename(row.path)), old = glb(original + '/' + row.short + '.glb');
    const primitives = g.json.meshes.flatMap((m) => m.primitives), positions = [...new Set(primitives.map((p) => p.attributes.POSITION))];
    const points = positions.reduce((n, i) => n + g.json.accessors[i].count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((i) => g.json.accessors[i].min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...positions.map((i) => g.json.accessors[i].max[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const centered = Math.abs(max[0] + min[0]) < 0.000003 && Math.abs(max[2] + min[2]) < 0.000003;
    const exact = got.every((v, k) => Math.abs(v - expected[k]) < 0.000003) && Math.abs(min[1]) < 0.000003 && centered;
    const textures = g.json.textures?.length || 0;
    const colors = [];
    for (const p of old.json.meshes.flatMap((m) => m.primitives)) {
      const values = readAccessor(old, p.attributes.COLOR_0), n = old.json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      for (let i = 0; i < values.length; i += n) colors.push(values.slice(i, i + 3));
    }
    const checks = ['Body', 'Frame', 'Dark', 'Tire', 'Ivory', ...(row.short.includes('tram') ? ['Glass', 'Windscreen'] : []), ...(row.short.includes('wagon-001') ? ['Wood'] : [])];
    const colorOK = checks.every((name) => {
      const color = g.json.materials.find((m) => m.name === name).pbrMetallicRoughness.baseColorFactor;
      return colors.some((c) => c.every((v, k) => Math.abs(v - color[k]) < 0.000001));
    });
    let imagesOK = true;
    for (let i = 0; i < g.json.images.length; i++) {
      const v = g.json.bufferViews[g.json.images[i].bufferView], b = g.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const image = await sharp(b).metadata();
      imagesOK &&= image.width <= 512 && image.height <= 512;
      if (i < 3 && shared.has(i) && !shared.get(i).equals(b)) imagesOK = false;
      if (i < 3) shared.set(i, b);
    }
    let reversed = 0, finite = true;
    for (const p of primitives) {
      const pos = readAccessor(g, p.attributes.POSITION), n = readAccessor(g, p.attributes.NORMAL), indices = readAccessor(g, p.indices);
      finite &&= pos.every(Number.isFinite) && n.every(Number.isFinite) && readAccessor(g, p.attributes.TEXCOORD_0).every(Number.isFinite);
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3).map((v) => v * 3);
        const u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]);
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const dot = cross.reduce((s, q, k) => s + q * (n[a + k] + n[b + k] + n[c + k]), 0);
        if (dot < -0.0000001) reversed++;
      }
    }
    const ok = points <= 10000 && g.bytes.length <= 450000 && textures <= 6 && exact && colorOK && imagesOK && finite && !reversed;
    failed ||= !ok;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${(g.bytes.length / 1024).toFixed(1)} KiB / ${(g.bytes.length / 1000).toFixed(1)} KB, ${points} points, ${textures} textures`);
    console.log(`  ${got.map((v) => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor ${min[1].toFixed(6)}, centered ${centered}, original colors ${colorOK}, shared textures ${imagesOK}`);
    console.log(`  Geometry finite ${finite}, reversed triangles ${reversed}, texture dimensions <=512 px ${imagesOK}`);
    if (!exact) console.log('  bounds:', JSON.stringify({ min, max }));
  }
  if (failed) process.exitCode = 1;
}

const mode = process.argv[2] || 'audit';
if (mode === 'audit') await audit();
else if (mode === 'render') {
  const args = [scratch + '/refine/ev.cjs', run + '/cmp.png'];
  for (const row of rows.filter((r) => !process.env.PRP155_ONLY || r.short.includes(process.env.PRP155_ONLY))) {
    const title = row.name.replaceAll(' · ', ' ');
    const distance = process.env.PRP155_VIEW_DIST || '9.8';
    args.push(`${title} 원본@${distance}@1.02=orig-bld/${row.short}.glb`, `${title} 개선@${distance}@1.02=${refined}/${basename(row.path)}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: scratch + '/refine', stdio: 'inherit', env: process.env });
  if (result.error) throw result.error;
  process.exitCode = result.status || 0;
} else throw Error('Use audit or render');
