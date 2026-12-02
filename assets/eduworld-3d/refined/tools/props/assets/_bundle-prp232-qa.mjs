// Bundle-local build, comparison and colour checks; never edits shared tooling.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { catalogRows, loadOriginal, readGlb, REFINED, RUN } from './_bundle-prp232-source.mjs';
import { textureLinearMean } from './_bundle-prp232-materials.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const rows = catalogRows();
const command = process.argv[2];
if (command === '--build') {
  for (const row of rows) {
    execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
  }
} else if (command === '--render') {
  const args = rows.flatMap((row) => [
    `${row.name} 원본@3.4@0.81=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.4@0.81=${REFINED}/${row.path.split('/').at(-1)}`,
  ]);
  execFileSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], { cwd: viewer, stdio: 'inherit' });
  console.log(`Comparison rendered: ${RUN}/cmp.png`);
} else if (command === '--colours') {
  // The viewer lays out one original front/back row followed by one refined row.
  // Restrict colour measurements to the object, omitting floor/background/text.
  const { data, info } = await sharp(`${RUN}/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x, y) => Array.from(data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3));
  const distance = (a, b) => Math.max(...a.map((v, k) => Math.abs(v - b[k])));
  const background = pixel(0, 0), floor = pixel(100, 330);
  const object = (c) => distance(c, background) > 15 && distance(c, floor) > 15;
  for (const [index, row] of rows.entries()) {
    const sums = [0, 1].map(() => [0, 0, 0]);
    let count = 0;
    for (let view = 0; view < 2; view++) for (let y = 5; y < 350; y++) for (let x = 80; x < 400; x++) {
      const original = pixel(x + view * 480, index * 752 + y);
      const refined = pixel(x + view * 480, index * 752 + 376 + y);
      if (!object(original) || !object(refined)) continue;
      original.forEach((v, k) => { sums[0][k] += v; sums[1][k] += refined[k]; });
      count++;
    }
    const means = sums.map((c) => c.map((v) => +(v / count).toFixed(2)));
    const changes = means[1].map((v, k) => +((v / means[0][k] - 1) * 100).toFixed(2));
    console.log(JSON.stringify({ short: row.short, pixels: count, original: means[0], refined: means[1], changePercent: changes }));
  }
} else if (command === '--materials') {
  for (const row of rows) {
    const original = loadOriginal(row), refined = readGlb(`${REFINED}/${row.path.split('/').at(-1)}`);
    const textureMeans = await Promise.all((refined.json.textures || []).map(async (t) => {
      const image = refined.json.images[t.source], view = refined.json.bufferViews[image.bufferView];
      const bytes = refined.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const dimensions = await sharp(bytes).metadata();
      if (dimensions.width > 512 || dimensions.height > 512) throw Error(`Oversized texture: ${row.short}`);
      return textureLinearMean(bytes);
    }));
    const factors = refined.json.materials.map((m) => {
      const pbr = m.pbrMetallicRoughness, mean = pbr.baseColorTexture ? textureMeans[pbr.baseColorTexture.index] : [1, 1, 1];
      return pbr.baseColorFactor.slice(0, 3).map((v, k) => v * mean[k]);
    });
    const originals = [...new Map(original.components.map((c) => [c.color.join(','), c.color])).values()];
    for (const color of originals) {
      if (!factors.some((f) => f.every((v, k) => Math.abs(v - color[k]) < 1e-5))) {
        throw Error(`Original base colour missing: ${row.short} ${color}`);
      }
    }
    const materials = refined.json.meshes.flatMap((mesh) => mesh.primitives).map((p) => {
      const material = refined.json.materials[p.material];
      const colors = refined.accessor(p.attributes.COLOR_0);
      return { name: material.name, effectiveColor: factors[p.material].map((v) => +v.toFixed(6)), meanBake: +(colors.reduce((a, v) => a + v, 0) / colors.length).toFixed(4) };
    });
    console.log(JSON.stringify({ short: row.short, originalColours: originals.length, materials }));
  }
} else {
  throw Error('Use --build, --render, --colours or --materials');
}
