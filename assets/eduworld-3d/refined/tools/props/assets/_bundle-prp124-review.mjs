import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, RUN, REVIEW, REFINED, readGlb, original, components, accessor } from './_bundle-prp124-source.mjs';

async function compare(back = false) {
  const require = createRequire(join(REVIEW, 'ev.cjs'));
  const browser = await require('playwright').chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * rows.length } });
  page.on('pageerror', error => console.log('pageerror', error.message));
  await page.addScriptTag({ path: join(REVIEW, 'three.min.js') });
  await page.addScriptTag({ path: join(REVIEW, 'src/glb-loader.js') });
  const models = rows.flatMap(row => [
    { label: `${row.name} 원본`, data: original(row).data },
    { label: `${row.name} 개선`, data: readGlb(join(REFINED, basename(row.path))).data },
  ]).map(model => ({ label: model.label, hash: createHash('sha256').update(model.data).digest('hex'), bytes: model.data.toString('base64') }));
  await page.evaluate(async ({ models, back }) => {
    const T = THREE, sources = new Map(models.map(m => [m.hash, Uint8Array.from(atob(m.bytes), c => c.charCodeAt(0)).buffer]));
    globalThis.ThinkgrowGame = { assets: { load: async ({ hash }) => sources.get(hash) } };
    document.body.style.cssText = 'margin:0;background:#e6e5d9;font:14px sans-serif;display:flex;flex-wrap:wrap';
    for (const model of models) {
      // Decode the model before opening its context, and finish the GPU work before taking each image.
      const m = await EduGLBLoader.loadHash(model.hash), canvas = document.createElement('canvas');
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(960, 720); renderer.outputEncoding = T.sRGBEncoding;
      const s = new T.Scene(); s.background = new T.Color(0xe6e5d9); s.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, .8));
      const sun = new T.DirectionalLight(0xffffff, .45); sun.position.set(-4, 9, 5); s.add(sun);
      const floor = new T.Mesh(new T.BoxGeometry(4, .02, 4), new T.MeshStandardMaterial({ color: 0xd7c5a2 })); floor.position.y = -.01; s.add(floor);
      for (const part of m.meshes) { const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; s.add(mesh); }
      const angle = back ? Math.PI + .7 : .55, cam = new T.PerspectiveCamera(32, 4 / 3, .05, 50);
      cam.position.set(Math.sin(angle) * 6, 6 * .62, Math.cos(angle) * 6); cam.lookAt(0, .49, 0); renderer.render(s, cam); renderer.getContext().finish();
      const cell = document.createElement('div'); cell.style.cssText = 'width:480px;text-align:center';
      const image = new Image(); image.src = canvas.toDataURL(); image.style.cssText = 'width:480px;height:360px;display:block';
      cell.append(image, document.createTextNode(model.label + (back ? ' · 뒤' : ' · 앞'))); document.body.append(cell);
      renderer.dispose(); renderer.forceContextLoss();
    }
    await Promise.all([...document.images].map(image => image.decode()));
  }, { models, back });
  await page.screenshot({ path: join(RUN, 'cmp.png'), fullPage: true });
  await browser.close();
}

async function audit(row) {
  const glb = readGlb(join(REFINED, basename(row.path))), { json, data, bin } = glb;
  const pos = json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
  const counts = pos.reduce((sum, i) => sum + json.accessors[i].count, 0);
  const vertices = pos.flatMap(i => accessor(glb, i));
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
  const exact = dimensions.every((v, k) => Math.abs(v - target[k]) < 1e-6);
  const floor = Math.abs(min[1]) < 1e-7, centred = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  const textures = json.textures?.length || 0;
  const textureHashes = (json.images || []).map(img => { const v = json.bufferViews[img.bufferView]; return createHash('sha256').update(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).digest('hex'); });
  const source = components(row), cloth = source.find(c => c.material === 'Upholstery').color;
  const clothMat = json.materials.find(m => m.name === 'Original upholstery colour / woven cloth' || m.name === 'Matching stitched upholstery panels');
  const primary = json.materials.find(m => m.name.startsWith('Original warm tan wood'));
  const finite = vertices.every(v => v.every(Number.isFinite));
  const validFactors = json.materials.every(m => m.pbrMetallicRoughness.baseColorFactor.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
  const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  const decoded = [];
  for (const img of json.images || []) {
    const v = json.bufferViews[img.bufferView];
    decoded.push(await sharp(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  const smallTextures = decoded.every(img => img.info.width <= 512 && img.info.height <= 512);
  const sourceWood = source.find(c => Math.abs(c.center[1] - (row.short.includes('recliner') ? .34 : .28)) < .0002).color;
  const sourceIvory = source.find(c => Math.abs(c.center[1] - .64) < .0002)?.color;
  const sourceFrame = row.short.includes('recliner') ? source.find(c => Math.abs(c.min[1]) < .00001).color : null;
  const checks = [[0, sourceWood], [1, cloth], ...(sourceIvory ? [[2, sourceIvory]] : []), ...(sourceFrame ? [[3, sourceFrame]] : [])];
  const colourRatios = checks.map(([i, color]) => {
    const material = json.materials[i].pbrMetallicRoughness, image = decoded[json.textures[material.baseColorTexture.index].source], mean = [0, 0, 0];
    for (let p = 0; p < image.data.length; p += image.info.channels) for (let k = 0; k < 3; k++) {
      const c = image.data[p + k] / 255; mean[k] += c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    }
    return mean.map((v, k) => v / (image.info.width * image.info.height) * material.baseColorFactor[k] / color[k]);
  });
  const faithfulColours = colourRatios.every(r => Math.max(...r) - Math.min(...r) < .025 && r.every(v => v > .95 && v < 1.06));
  const ok = counts <= 6000 && data.length <= 300000 && textures <= 6 && exact && floor && centred && finite && validFactors && opaque && smallTextures && faithfulColours;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${counts} points, ${textures} textures; ${dimensions.map(v => v.toFixed(4)).join(' x ')} (catalog ${target.join(' x ')}), floor at ${min[1].toFixed(6)}, centred ${centred}`);
  console.log(`  Own original upholstery: ${cloth.map(v => v.toFixed(6)).join(', ')}; exported cloth factor: ${clothMat.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(v => v.toFixed(6)).join(', ')}; wood factor: ${primary.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(v => v.toFixed(6)).join(', ')}`);
  console.log(`  Original-colour channel ratios after decoding textures: ${colourRatios.map(r => r.map(v => v.toFixed(3)).join('/')).join('; ')}; valid material factors ${validFactors}, opaque ${opaque}, images <=512px ${smallTextures}`);
  return { ok, textureHashes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--compare')) {
    await compare(process.argv.includes('--back'));
  } else if (process.argv.includes('--render') || process.argv.includes('--back')) {
    const args = rows.flatMap(row => [`${row.name} 원본@6@0.49=orig-bld/${row.short}.glb`, `${row.name} 개선@6@0.49=${join(REFINED, basename(row.path))}`]);
    const views = process.argv.includes('--back') ? [['뒤', Math.PI + .7]] : [['앞', .55]];
    const result = spawnSync(process.execPath, ['ev.cjs', join(RUN, 'cmp.png'), ...args], { cwd: REVIEW, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) } });
    if (result.error) throw result.error;
    process.exitCode = result.status || 0;
  } else {
    const checks = [];
    for (const row of rows) checks.push(await audit(row));
    const hashes = JSON.stringify(checks[0].textureHashes);
    const shared = checks.every(c => JSON.stringify(c.textureHashes) === hashes);
    console.log(`All five textures reused byte-for-byte across bundle: ${shared}`);
    if (!shared || checks.some(c => !c.ok)) process.exitCode = 1;
  }
}
