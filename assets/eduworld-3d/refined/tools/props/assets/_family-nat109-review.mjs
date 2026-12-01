// Reproducible, strictly sequential build/render and direct GLB budget inspection.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = dirname(tools.replace(/\/$/, ''));
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat109');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] || 'audit';
const selection = process.argv.includes('--alternate') ? [0, 3, 4, 7, 8] : [1, 2, 5, 6, 9];
function execute(args, cwd, env = {}) {
  const child = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (child.status !== 0) throw Error(`Failed: node ${args.join(' ')}`);
}

if (command === 'build') {
  for (const row of rows) execute(['build.mjs', '--asset', row.id], tools);
} else if (command === 'render') {
  const args = ['ev.cjs', join(run, 'cmp.png')];
  // All five species; alternate the forms to inspect spreading as well as basic crowns.
  for (const index of selection) {
    const row = rows[index], framing = `@${(row.h * 2.3).toFixed(3)}@${(row.h * 0.48).toFixed(3)}`;
    args.push(`${row.name} 원본${framing}=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선${framing}=${join(refined, basename(row.path))}`);
  }
  execute(args, join(scratch, 'refine'), { VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (command === 'colors') {
  const sharp = (await import('sharp')).default;
  const { data, info } = await sharp(join(run, 'cmp.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let row = 0; row < selection.length; row++) {
    const samples = [];
    for (let column = 0; column < 2; column++) {
      let count = 0, saturation = 0;
      for (let y = row * 380 + 15; y < row * 380 + 345; y++) for (let x = column * 480 + 15; x < column * 480 + 465; x++) {
        const i = (y * info.width + x) * info.channels, r = data[i], g = data[i + 1], b = data[i + 2];
        if (g > r + 7 && g > b + 7) { count++; saturation += (g - Math.min(r, b)) / g; }
      }
      if (count < 100) throw Error('Not enough foliage pixels for color review');
      samples.push(saturation / count);
    }
    if (samples[1] < samples[0]) throw Error(`${rows[selection[row]].short}: refined foliage is less saturated`);
    console.log(`${rows[selection[row]].short}: foliage saturation ${(samples[0] * 100).toFixed(1)}% original -> ${(samples[1] * 100).toFixed(1)}% refined`);
  }
} else if (command === 'audit') {
  let loKB = Infinity, hiKB = 0, loPoints = Infinity, hiPoints = 0;
  const expectedTextures = [];
  for (const row of rows) {
    const file = join(refined, basename(row.path)), b = readFileSync(file);
    const length = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + length));
    const bin = b.subarray(28 + length), prims = j.meshes.flatMap(m => m.primitives);
    const points = prims.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of prims) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) throw Error(`${row.short}: nonfinite vertex`);
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
    }
    const size = max.map((v, k) => v - min[k]), target = [row.w, row.h, row.d];
    if (size.some((v, k) => Math.abs(v - target[k]) > 0.00001)) throw Error(`${row.short}: wrong dimensions`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`${row.short}: wrong floor/center`);
    if (points > 6000 || b.length > 300 * 1024) throw Error(`${row.short}: over budget`);
    if (j.textures.length > 4 || j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`${row.short}: texture/opacity rule`);
    const dimensions = [];
    for (let i = 0; i < j.images.length; i++) {
      const v = j.bufferViews[j.images[i].bufferView], image = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const hash = createHash('sha256').update(image).digest('hex');
      if (expectedTextures[i] && hash !== expectedTextures[i]) throw Error(`${row.short}: family texture not reused`);
      expectedTextures[i] = hash;
      // The generator emits baseline JPEG; inspect SOF dimensions without decoding files.
      let pos = 2, width = 0, height = 0;
      while (pos < image.length) {
        if (image[pos] !== 0xff) { pos++; continue; }
        const marker = image[pos + 1];
        if (marker === 0xc0 || marker === 0xc2) { height = image.readUInt16BE(pos + 5); width = image.readUInt16BE(pos + 7); break; }
        pos += image.readUInt16BE(pos + 2) + 2;
      }
      if (width < 128 || height < 128 || width > 256 || height > 256) throw Error(`${row.short}: wrong texture dimensions`);
      dimensions.push(`${width}x${height}`);
    }
    const entry = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (entry !== "export { default } from './_family-nat109.mjs';\n") throw Error(`${row.short}: re-export changed`);
    const kb = b.length / 1024;
    loKB = Math.min(loKB, kb); hiKB = Math.max(hiKB, kb); loPoints = Math.min(loPoints, points); hiPoints = Math.max(hiPoints, points);
    console.log(`${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)} m; y=0, centered; textures ${dimensions.join(', ')}`);
  }
  console.log(`PASS: 10 models; ${loKB.toFixed(1)}–${hiKB.toFixed(1)} KB; ${loPoints}–${hiPoints} points; 3 identical family textures; opaque.`);
} else {
  throw Error(`Unknown command ${command}; use build, render, colors, or audit`);
}
