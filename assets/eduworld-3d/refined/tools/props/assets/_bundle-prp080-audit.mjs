import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp080';
export const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const OUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function glb(file) {
  const b = readFileSync(file);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
}
function attribute(file, j, index) {
  const b = readFileSync(file), a = j.accessors[index], v = j.bufferViews[a.bufferView];
  const base = 20 + b.readUInt32LE(12) + 8 + (v.byteOffset || 0) + (a.byteOffset || 0);
  const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5126: 4, 5123: 2, 5121: 1 }[a.componentType];
  const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: channels }, (_, k) => {
    const n = b[read](base + i * (v.byteStride || channels * bytes) + k * bytes);
    return a.normalized ? n / (a.componentType === 5121 ? 255 : 65535) : n;
  }));
}
export function rows() {
  return readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

if (process.argv[1]?.endsWith('_bundle-prp080-audit.mjs')) {
  if (process.argv.includes('--render')) {
    const args = rows().flatMap(row => [`${row.name} 원본@4.2@0.64=orig-bld/${row.short}.glb`, `${row.name} 개선@4.2@0.64=${join(OUT, basename(row.path))}`]);
    const views = process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
    const result = spawnSync(process.execPath, ['ev.cjs', join(RUN, 'cmp.png'), ...args], { cwd: REFINE, env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit' });
    if (result.status !== 0) throw Error('Comparison render failed');
    console.log('Comparison rendered: ' + join(RUN, 'cmp.png'));
    process.exit(0);
  }
  const refined = process.argv.includes('--refined');
  const textureReuse = new Map();
  for (const row of rows()) {
    const file = refined ? join(OUT, basename(row.path)) : join(REFINE, 'orig-bld', row.short + '.glb');
    const j = glb(file);
    const pris = (j.meshes || []).flatMap(m => m.primitives);
    if (process.argv.includes('--parts')) {
      console.log(row.short);
      for (const p of pris) {
        const pos = attribute(file, j, p.attributes.POSITION), col = attribute(file, j, p.attributes.COLOR_0);
        for (let start = 0; start < pos.length; start += 36) {
          const ps = pos.slice(start, start + 36);
          console.log(JSON.stringify({ material: p.material, start, rgb: col[start].slice(0, 3).map(c => Math.round(c * 255)), min: [0, 1, 2].map(k => +Math.min(...ps.map(v => v[k])).toFixed(5)), max: [0, 1, 2].map(k => +Math.max(...ps.map(v => v[k])).toFixed(5)) }));
        }
      }
      continue;
    }
    if (process.argv.includes('--colors')) {
      const colors = new Map();
      for (const p of pris) {
        if (p.attributes.COLOR_0 === undefined) continue;
        const pos = attribute(file, j, p.attributes.POSITION), col = attribute(file, j, p.attributes.COLOR_0);
        for (let i = 0; i < pos.length; i++) {
          const key = col[i].slice(0, 3).map(c => Math.round(c * 255)).join(',');
          if (!colors.has(key)) colors.set(key, { rgb: key, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
          const c = colors.get(key); c.count++;
          pos[i].forEach((n, k) => { c.min[k] = Math.min(c.min[k], n); c.max[k] = Math.max(c.max[k], n); });
        }
      }
      console.log(JSON.stringify({ short: row.short, colors: [...colors.values()].sort((a, b) => b.count - a.count).map(c => ({ ...c, min: c.min.map(n => +n.toFixed(5)), max: c.max.map(n => +n.toFixed(5)) })) }));
      continue;
    }
    const points = pris.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const bounds = [0, 1, 2].map(k => [Math.min(...pris.map(p => j.accessors[p.attributes.POSITION].min[k])), Math.max(...pris.map(p => j.accessors[p.attributes.POSITION].max[k]))]);
    console.log(JSON.stringify({ short: row.short, KB: +(statSync(file).size / 1024).toFixed(2), points, textures: j.textures?.length || 0, bounds, size: [bounds[0][1] - bounds[0][0], bounds[2][1] - bounds[2][0], bounds[1][1] - bounds[1][0]].map(n => +n.toFixed(6)), materials: !refined ? j.materials.map((m, i) => ({ index: i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, bounds: pris.filter(p => p.material === i).map(p => { const a = j.accessors[p.attributes.POSITION]; return { min: a.min, max: a.max }; }) })) : undefined, nodes: !refined ? j.nodes : undefined }));
    if (refined) {
      if (points > 6000 || statSync(file).size > 300 * 1024 || (j.textures?.length || 0) > 6) throw Error('Budget exceeded: ' + row.short);
      const target = [row.w, row.h, row.d];
      bounds.forEach(([min, max], k) => {
        if (Math.abs(max - min - target[k]) > 0.000002 || Math.abs((min + max) / 2 - (k === 1 ? row.h / 2 : 0)) > 0.000002) throw Error('Bounds mismatch: ' + row.short);
      });
      const b = readFileSync(file), start = 20 + b.readUInt32LE(12) + 8;
      const originalFile = join(REFINE, 'orig-bld', row.short + '.glb'), original = glb(originalFile);
      const originalColors = new Set(original.meshes.flatMap(m => m.primitives).flatMap(p => attribute(originalFile, original, p.attributes.COLOR_0).map(c => c.slice(0,3).map(v => Math.round(v * 255)).join(','))));
      const errors = [];
      for (let i = 0; i < j.images.length; i++) {
        const image = j.images[i], view = j.bufferViews[image.bufferView], data = b.subarray(start + (view.byteOffset || 0), start + (view.byteOffset || 0) + view.byteLength);
        const meta = await sharp(data).metadata();
        if (meta.width > 512 || meta.height > 512) throw Error('Oversized texture');
        if (!textureReuse.has(i)) textureReuse.set(i, new Set());
        textureReuse.get(i).add(createHash('sha256').update(data).digest('hex'));
        if (i < 4) {
          const rgb = j.materials[i].name.match(/\d+,\d+,\d+/)?.[0];
          if (!rgb || !originalColors.has(rgb)) throw Error('Color absent from own original: ' + row.short);
          const channels = (await sharp(data).stats()).channels;
          const expected = rgb.split(',').map(Number);
          const err = expected.map((n,k) => {
            const s = channels[k].mean / 255, linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            return Math.abs(linear - n / 255);
          });
          if (Math.max(...err) > 0.015) throw Error('Material color drift: ' + row.short);
          errors.push(+Math.max(...err).toFixed(5));
        }
      }
      console.log(JSON.stringify({ colorCheck: row.short, maximumLinearChannelErrors: errors, dimensionsAndBudget: 'PASS' }));
    }
  }
  if (refined) {
    for (const i of [0,1,3,4]) if (textureReuse.get(i)?.size !== 1) throw Error('Shared texture is not reused: ' + i);
    if (textureReuse.get(2)?.size !== 3) throw Error('Door texture variants mismatch');
    console.log('PASS: all six dimensions, floor, centering, point/byte budgets, original colors, five textures, and bundle texture reuse.');
  }
}
