import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { loadGlb, components, rows, ORIGINALS, REFINED } from './_bundle-prp213-source.mjs';

const hashes=[];
for(const row of rows()) {
  const model=loadGlb(`${REFINED}/${row.path.split('/').pop()}`), original=loadGlb(`${ORIGINALS}/${row.short}.glb`),g=model.gltf;
  const points=g.meshes.reduce((total,m)=>total+m.primitives.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0),0);
  assert(points<=6000,`${row.short}: points ${points}`);
  assert(model.bytes<=300000,`${row.short}: bytes ${model.bytes}`);
  assert((g.textures?.length||0)<=6,`${row.short}: too many textures`);
  for(const [axis,expected] of [[0,row.w],[2,row.d],[1,row.h]]) assert(Math.abs(model.bounds.size[axis]-expected)<1e-6,`${row.short}: size axis ${axis}`);
  assert(Math.abs(model.bounds.min[1])<1e-7,`${row.short}: floor`);
  assert(Math.abs(model.bounds.center[0])<1e-7 && Math.abs(model.bounds.center[2])<1e-7,`${row.short}: centre`);
  const originalColors=new Set(components(original).flatMap(c=>c.colors.map(([hex])=>hex)));
  const finalColors=new Set(g.materials.map(m=>m.name.match(/^Original #(\w+)/)?.[1]));
  for(const color of originalColors) assert(finalColors.has(color),`${row.short}: missing original colour #${color}`);
  for(const mat of g.materials) assert(!mat.alphaMode || mat.alphaMode==='OPAQUE',`${row.short}: transparent material`);
  const thisHashes=[];
  for(const image of g.images) {
    const view=g.bufferViews[image.bufferView];
    // The loader has decoded geometry; use its original GLB byte accessor here.
    const {readFileSync}=await import('node:fs');
    const bytes=readFileSync(`${REFINED}/${row.path.split('/').pop()}`),jsonSize=bytes.readUInt32LE(12);
    const imageData=bytes.subarray(28+jsonSize+(view.byteOffset||0),28+jsonSize+(view.byteOffset||0)+view.byteLength);
    const metadata=await sharp(imageData).metadata();
    assert(metadata.width<=512 && metadata.height<=512,`${row.short}: oversized texture`);
    thisHashes.push(createHash('sha256').update(imageData).digest('hex'));
  }
  if(hashes.length) assert.deepEqual(thisHashes,hashes,'Textures must be reused across the bundle'); else hashes.push(...thisHashes);
  console.log(`${row.short}: ${(model.bytes/1024).toFixed(1)} KB (${model.bytes} bytes), ${points} points, ${g.textures.length} textures; ${model.bounds.size[0].toFixed(4)} x ${model.bounds.size[2].toFixed(4)} x ${model.bounds.size[1].toFixed(4)}; floor ${model.bounds.min[1].toFixed(4)}; original palette ${originalColors.size}/${originalColors.size} preserved`);
}
console.log('PASS: every model meets dimensions, centring, floor, points, 300000-byte cap, texture count, texture resolution, original palette coverage and shared texture hashes.');
