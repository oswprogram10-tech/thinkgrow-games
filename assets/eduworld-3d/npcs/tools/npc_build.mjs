// An Ara 3D Gen character made fit for the game (docs/plans/eduworld-3d-npc-characters-2026-11-29.md):
// base colour only, at most 8 textures (small parts flat), 512px, simplified, no morph targets, clips renamed.
//   node npc_build.mjs <in.glb> <out.glb> [--ratio .4] [--error .01] [--soft-skin] [--tint hair=#3a2a20]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, weld, simplify, resample } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [input, output, ...flags] = process.argv.slice(2);
const ratio = Number(flags[flags.indexOf('--ratio') + 1]) || .4, softSkin = flags.includes('--soft-skin');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(input), root = doc.getRoot();
const FLAT = /teeth|tongue|watch face/i, DROP = /skin details/i, MAX_TEXTURES = 8; // (opaque small parts go flat; a see-through overlay drawn flat would cover the face: it goes)
const mean = async (tex) => { const s = await sharp(Buffer.from(tex.getImage())).stats(); return s.channels.slice(0, 3).map((c) => c.mean / 255); };
const flatten = async (m) => { const t = m.getBaseColorTexture(); if (!t) return; const [r, g, b] = await mean(t), f = m.getBaseColorFactor(); m.setBaseColorFactor([f[0] * r ** 2.2, f[1] * g ** 2.2, f[2] * b ** 2.2, f[3]]); m.setBaseColorTexture(null); };
for (const m of root.listMaterials()) {
  m.setNormalTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); m.setMetallicRoughnessTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(1);
  if (FLAT.test(m.getName())) await flatten(m);
}
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) if (DROP.test(p.getMaterial()?.getName() || '')) { p.getMaterial().setBaseColorTexture(null); mesh.removePrimitive(p); p.dispose(); }
// still more than the loader draws: the smallest pictures go flat
let used = () => [...new Set(root.listMaterials().map((m) => m.getBaseColorTexture()).filter(Boolean))];
while (used().length > MAX_TEXTURES) { const smallest = used().sort((a, b) => a.getImage().byteLength - b.getImage().byteLength)[0]; for (const m of root.listMaterials()) if (m.getBaseColorTexture() === smallest) { if (m.getAlphaMode() === 'OPAQUE') await flatten(m); else { m.setBaseColorTexture(null); for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) if (p.getMaterial() === m) { mesh.removePrimitive(p); p.dispose(); } } } } // (each turn takes a texture away: it ends)
for (const t of used()) {
  const users = root.listMaterials().filter((m) => m.getBaseColorTexture() === t), skin = users.some((m) => /skin/i.test(m.getName())), png = users.some((m) => m.getAlphaMode() !== 'OPAQUE'); // (a see-through one keeps PNG)
  let img = sharp(Buffer.from(t.getImage())).resize(512, 512, { fit: 'inside' });
  if (skin && softSkin) img = img.blur(.9).modulate({ saturation: 1.08, brightness: 1.04 }); // (a softer, warmer skin: nearer the students' painted look)
  t.setImage(new Uint8Array(png ? await img.png({ compressionLevel: 9, palette: true, colours: 128 }).toBuffer() : await img.jpeg({ quality: 84 }).toBuffer())); t.setMimeType(png ? 'image/png' : 'image/jpeg');
}
for (const mesh of root.listMeshes()) { for (const p of mesh.listPrimitives()) for (const target of p.listTargets()) p.removeTarget(target); mesh.setWeights([]); }
for (const a of root.listAnimations()) { a.setName(/idle/i.test(a.getName()) ? 'idle' : /talk/i.test(a.getName()) ? 'talk' : /wave/i.test(a.getName()) ? 'wave' : a.getName());
  for (const c of a.listChannels()) if (c.getTargetPath() === 'weights') { const s = c.getSampler(); a.removeChannel(c); s?.dispose(); } }
// --tint hair=#3a2a20: a material's colour multiplied (Ara's hair colour is not in its export; the loader multiplies
// the factor over the texture)
for (let i = flags.indexOf('--tint'); i >= 0; i = flags.indexOf('--tint', i + 1)) {
  const [name, hex] = String(flags[i + 1] || '').split('='), c = /^#[0-9a-f]{6}$/i.test(hex || '') && [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2);
  if (!c) throw Error('--tint name=#rrggbb');
  for (const m of root.listMaterials()) if (m.getName().toLowerCase().includes(name.toLowerCase())) { const f = m.getBaseColorFactor(); m.setBaseColorFactor([f[0] * c[0], f[1] * c[1], f[2] * c[2], f[3]]); }
}
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: Number(flags[flags.indexOf("--error") + 1]) || .002 }), resample({ tolerance: 1e-3 }), dedup(), prune());
// one buffer, as the game's loader reads
const buffers = root.listBuffers(); for (const b of buffers.slice(1)) b.dispose();
await io.write(output, doc);
const tris = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() || 0) / 3, 0);
console.log(output, Math.round(tris), 'triangles,', used().length, 'textures');
