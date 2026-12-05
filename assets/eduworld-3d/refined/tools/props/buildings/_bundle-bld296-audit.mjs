// Read-only geometry and budget inspection for this bundle only.
import { readFileSync } from 'node:fs';
import { dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const shorts = ['04-a', '04-b', '05-a', '05-b'].map(s => `bld-cct-t06-${s}-v1`);
const round = n => Math.round(n * 100000) / 100000;
if (process.argv.includes('--pixels')) {
  const { data, info } = await sharp(`${scratch}/oc/runs/bld296/cmp.png`).raw().toBuffer({ resolveWithObject: true });
  for (let model = 0; model < 4; model++) {
    const samples = [];
    for (let refined = 0; refined < 2; refined++) {
      const row = model * 2 + refined, counts = new Map();
      for (let y = row * 378 + 180; y < row * 378 + 250; y++) for (let x = 570; x < 680; x++) {
        const i = (y * info.width + x) * info.channels, c = [...data.slice(i, i + 3)];
        if (c[0] - c[1] < 6 || c[1] - c[2] < 10 || c[0] < 125) continue;
        const key = c.map(n => Math.round(n / 2) * 2).join(','); counts.set(key, (counts.get(key) || 0) + 1);
      }
      samples.push([...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2));
    }
    console.log(shorts[model], 'rear wall RGB modes original/refined', JSON.stringify(samples));
  }
  process.exit(0);
}
function decode(path) {
  const b = readFileSync(path), n = b.readUInt32LE(12);
  return { b, j: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: 28 + n };
}
function accessor(g, id) {
  const a = g.j.accessors[id], v = g.j.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
  const out = [], stride = v.byteStride || components * bytes;
  for (let i = 0; i < a.count; i++) {
    const row = [];
    for (let k = 0; k < components; k++) {
      const at = g.bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes;
      row.push(a.componentType === 5126 ? g.b.readFloatLE(at) : a.componentType === 5125 ? g.b.readUInt32LE(at) : a.componentType === 5123 ? g.b.readUInt16LE(at) : g.b.readUInt8(at));
    }
    out.push(row);
  }
  return out;
}

for (const short of shorts) {
  const original = process.argv.includes('--original');
  const path = original ? `${scratch}/refine/orig-bld/${short}.glb` : resolve(here, '../../..', `ew3d-${short}.glb`);
  const g = decode(path), { j } = g;
  console.log(`\n${basename(path)}: ${(g.b.length / 1024).toFixed(2)} KB`);
  const ids = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const points = [...ids].reduce((n, i) => n + j.accessors[i].count, 0);
  console.log(JSON.stringify({ points, textures: j.textures?.length || 0, materials: j.materials.length }));
  if (original) {
    console.log('materials', JSON.stringify(j.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    console.log('nodes', JSON.stringify(j.nodes));
    for (let mi = 0; mi < j.meshes.length; mi++) {
      const m = j.meshes[mi];
      for (const p of m.primitives) {
        const a = j.accessors[p.attributes.POSITION];
        console.log('mesh', mi, m.name, 'material', p.material, 'points', a.count, 'bounds', a.min, a.max);
        if (process.argv.includes('--roof') && p.material === 1) {
          const v = accessor(g, p.attributes.POSITION);
          console.log('roof vertices', JSON.stringify([...new Map(v.slice(240, short.includes('-a-') ? 258 : 276).map(p => [p.join(','), p.map(round)])).values()]));
        }
        if (process.argv.includes('--parts')) {
          const v = accessor(g, p.attributes.POSITION), step = 36;
          for (let i = 0; i < v.length; i += step) {
            const chunk = v.slice(i, i + step);
            const lo = [0, 1, 2].map(k => Math.min(...chunk.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...chunk.map(p => p[k])));
            console.log('part', i / step, 'center', lo.map((n, k) => round((n + hi[k]) / 2)), 'size', lo.map((n, k) => round(hi[k] - n)));
          }
        }
        if (process.argv.includes('--colors')) {
          const v = accessor(g, p.attributes.POSITION), colors = accessor(g, p.attributes.COLOR_0), runs = [];
          let start = 0;
          for (let i = 1; i <= colors.length; i++) {
            if (i < colors.length && colors[i].every((n, k) => n === colors[start][k])) continue;
            const chunk = v.slice(start, i), lo = [0, 1, 2].map(k => Math.min(...chunk.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...chunk.map(p => p[k])));
            runs.push({ start, count: i - start, color: colors[start].map(round), center: lo.map((n, k) => round((n + hi[k]) / 2)), size: lo.map((n, k) => round(hi[k] - n)) });
            start = i;
          }
          console.log('colorRuns', JSON.stringify(runs));
        }
      }
    }
  } else {
    const coords = [...ids].flatMap(i => accessor(g, i));
    const lo = [0, 1, 2].map(k => Math.min(...coords.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...coords.map(p => p[k])));
    console.log(JSON.stringify({ min: lo.map(round), max: hi.map(round), size: [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]].map(round) }));
    if (points > 10000 || g.b.length > 450 * 1024 || (j.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${short}`);
  }
}
