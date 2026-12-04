// Bundle-local verification and sequential comparison rendering.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts } from '../../kit.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/bld196');
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h, entrance] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function glb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)));
  return { buffer, json };
}

function info(file) {
  const { buffer, json } = glb(file);
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const hashes = (json.images || []).map(image => {
    const view = json.bufferViews[image.bufferView];
    const start = 28 + buffer.readUInt32LE(12) + (view.byteOffset || 0);
    return createHash('sha256').update(buffer.subarray(start, start + view.byteLength)).digest('hex');
  });
  return { kb: statSync(file).size / 1024, bytes: buffer.length,
    points: accessors.reduce((sum, a) => sum + a.count, 0), textures: json.textures?.length || 0,
    min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]], hashes, json };
}

const close = (a, b) => Math.abs(a - b) < .00001;
function hasBounds(part, min, max) {
  return min.every((v, k) => close(part.box.min[k], v) && close(part.box.max[k], max[k]));
}

async function checkLandmarks(row) {
  reset();
  const make = (await import(`./${row.short}.mjs`)).default;
  const { materials, textures, bake } = await make(row);
  const parts = allParts(), B = row.h > 4;
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .50), bd = row.d - (B ? 1.575 : 1.13), front = cz + bd / 2;
  const door = materials.findIndex(m => m.name === 'Dark saturated shop and service doors');
  if (!parts.some(p => p.material === door && hasBounds(p,
    [row.entrance.x - .36, .18, row.entrance.z - .06],
    [row.entrance.x + .36, 1.58, row.entrance.z]))) throw Error(`${row.short}: wrong entrance leaf`);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Wrong entrance normal');
  const canopy = materials.findIndex(m => /Original (deep terracotta|solid sage green) canopy/.test(m.name));
  const canopyParts = parts.filter(p => p.material === canopy);
  const canopyMin = B ? [cx - (bw + .45) / 2, 2.15, front + .125]
    : [-(bw + .20) / 2, 1.95, front - .02];
  const canopyMax = B ? [cx + (bw + .45) / 2, 2.28, front + 1.325]
    : [(bw + .20) / 2, 2.08, front + .88];
  if (!canopyParts.some(p => hasBounds(p, canopyMin, canopyMax))) throw Error(`${row.short}: canopy changed`);
  if (B) {
    if (!canopyParts.some(p => hasBounds(p,
      [cx + bw / 2 - .125, 2.15, cz - (bd + .25) / 2],
      [cx + bw / 2 + .525, 2.28, cz + (bd + .25) / 2]))) throw Error(`${row.short}: missing canopy wrap`);
    const room = parts.find(p => hasBounds(p,
      [cx - .25 * bw - .18 * bw, 4.30, cz - .20 * bd - .275 * bd],
      [cx - .25 * bw + .18 * bw, 4.95, cz - .20 * bd + .275 * bd]));
    const gables = parts.filter(p => p.positions.length === 9 &&
      close(Math.min(p.positions[1], p.positions[4], p.positions[7]), 4.95) &&
      close(Math.max(p.positions[1], p.positions[4], p.positions[7]), 5.65));
    if (!room || gables.length !== 2) throw Error(`${row.short}: full-size rooftop room/gable missing`);
  } else {
    const roof = materials.findIndex(m => m.name === 'Dark slate roof tiles, original form');
    const slopes = parts.filter(p => p.material === roof && p.positions.length <= 12);
    if (slopes.length !== 4 || slopes.some(p => !close(p.box.max[1], row.h))) throw Error(`${row.short}: hipped roof changed`);
  }
  if (bake?.strength !== .15) throw Error(`${row.short}: wrong bake strength`);
  for (let i = 0; i < textures.length; i++) {
    const { width, height } = await sharp(textures[i].data).metadata();
    const limit = i === 0 ? 512 : 256;
    if (width > limit || height > limit) throw Error(`${row.short}: texture ${i} exceeds resolution budget`);
  }
  return { entranceVerified: true, originalRoofAndCanopyVerified: true, textureResolutionVerified: true };
}

if (process.argv[2] === 'originals') {
  for (const row of rows) {
    const { json } = glb(join(scratch, 'refine/orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ short: row.short,
      materials: json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
      nodes: json.nodes.map(n => ({ name: n.name, mesh: n.mesh, translation: n.translation, scale: n.scale, rotation: n.rotation, matrix: n.matrix })),
      meshBounds: json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ material: p.material,
        min: json.accessors[p.attributes.POSITION].min,
        max: json.accessors[p.attributes.POSITION].max })) })) }));
  }
} else if (process.argv[2] === 'render') {
  const args = [join(run, 'cmp.png')];
  for (const row of rows) {
    const name = row.name.replace(' · 기본형', '').replace(' · 확장·구조변형', '');
    args.push(`${name} 원본@11.9@2.29=orig-bld/${row.short}.glb`,
      `${name} 개선@11.9@2.29=${join(refined, basename(row.library))}`);
  }
  execFileSync('node', ['ev.cjs', ...args], { cwd: join(scratch, 'refine'), stdio: 'inherit', timeout: 240000 });
  console.log(`Final comparison: ${join(run, 'cmp.png')}`);
} else {
  let shared;
  for (const row of rows) {
    const landmarks = await checkLandmarks(row);
    const result = info(join(refined, basename(row.library)));
    const expected = [row.w, row.d, row.h];
    if (result.points > 10000 || result.bytes > 450 * 1024 || result.textures > 6) throw Error(`${row.short}: over budget`);
    if (result.size.some((v, k) => Math.abs(v - expected[k]) > 0.00001)) throw Error(`${row.short}: wrong size ${result.size}`);
    if (Math.abs(result.min[1]) > .00001 || Math.abs(result.min[0] + result.max[0]) > .00001 ||
      Math.abs(result.min[2] + result.max[2]) > .00001) throw Error(`${row.short}: not grounded and centred`);
    if (shared && JSON.stringify(shared) !== JSON.stringify(result.hashes)) throw Error('Bundle textures are not shared');
    shared = result.hashes;
    const manifest = JSON.parse(readFileSync(join(refined, 'manifest', `building-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.library)) throw Error(`${row.short}: incorrect manifest`);
    console.log(JSON.stringify({ short: row.short, kb: +result.kb.toFixed(2), points: result.points,
      textures: result.textures, size: result.size.map(v => +v.toFixed(5)),
      min: result.min.map(v => +v.toFixed(5)), max: result.max.map(v => +v.toFixed(5)),
      entrance: row.entrance, sharedTextures: true, ...landmarks }));
  }
}
