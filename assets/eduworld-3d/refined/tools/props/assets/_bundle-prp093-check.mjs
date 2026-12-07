import fs from 'node:fs';
import { dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { originalColours } from './_bundle-prp093-materials.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const TOOLS=resolve(HERE,'../..'),REFINED=resolve(TOOLS,'..');
const SCRATCH='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN=SCRATCH+'/oc/runs/prp093';
const rows=fs.readFileSync(RUN+'/list.tsv','utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h]=line.split('\t');
  return {id,short,path,name,w:+w,d:+d,h:+h};
});
const run=(file,args,cwd,env={})=>{
  const r=spawnSync(process.execPath,[file,...args],{cwd,env:{...process.env,...env},stdio:'inherit'});
  if(r.status!==0)throw new Error(`${file} failed with ${r.status}`);
};
const action=process.argv[2]||'check';
if(action==='build') {
  for(const row of rows)run('build.mjs',['--asset',row.id],TOOLS);
} else if(action==='render') {
  const back=process.argv[3]==='back';
  const items=rows.flatMap(row=>[
    `${row.name} 원본@3.4@0.72=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.4@0.72=${REFINED}/${basename(row.path)}`,
  ]);
  run('ev.cjs',[RUN+'/cmp.png',...items],SCRATCH+'/refine',{VIEWS:JSON.stringify(back?[['뒤',Math.PI+.7]]:[['앞',.55]])});
} else if(action==='check') {
  for(const row of rows) {
    const file=resolve(REFINED,basename(row.path)),buffer=fs.readFileSync(file),length=buffer.readUInt32LE(12);
    const json=JSON.parse(buffer.subarray(20,20+length).toString()),binary=buffer.subarray(28+length);
    let points=0;
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const mesh of json.meshes)for(const primitive of mesh.primitives) {
      const accessor=json.accessors[primitive.attributes.POSITION];
      points+=accessor.count;
      for(let k=0;k<3;k++) { min[k]=Math.min(min[k],accessor.min[k]);max[k]=Math.max(max[k],accessor.max[k]); }
    }
    const target=[row.w,row.h,row.d],got=max.map((v,k)=>v-min[k]);
    if(got.some((v,k)=>Math.abs(v-target[k])>1e-6))throw new Error('Exact dimensions failed: '+row.short);
    if(Math.abs(min[1])>1e-6||Math.abs(max[0]+min[0])>1e-6||Math.abs(max[2]+min[2])>1e-6)throw new Error('Floor or centering failed');
    if(points>6000||buffer.length>300000||(json.textures||[]).length>6)throw new Error('Budget failed: '+row.short);
    const original=originalColours(row.short);
    for(const [name,key] of [['Original variant supply colour','supply'],[row.short.includes('easel')?'Original ivory teaching face':'Original green chalk face','face']]) {
      const factor=json.materials.find(m=>m.name===name).pbrMetallicRoughness.baseColorFactor;
      if(factor.slice(0,3).some((v,k)=>Math.abs(v-original[key][k])>1e-7))throw new Error('Colour factor mismatch: '+name);
    }
    const textureChecks=[];
    for(let i=0;i<json.images.length;i++) {
      const image=json.images[i],view=json.bufferViews[image.bufferView];
      const data=binary.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength),meta=await sharp(data).metadata();
      if(meta.width>512||meta.height>512||meta.hasAlpha)throw new Error('Texture size/opacity failed');
      if(i<2) {
        const stats=await sharp(data).stats(),key=i===0?'wood':'frame';
        const expected=original[key].map(v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
        const means=stats.channels.slice(0,3).map(c=>c.mean);
        if(means.some((v,k)=>Math.abs(v-expected[k])>5))throw new Error('Original texture tone mismatch: '+row.short+' '+key);
        textureChecks.push(`${key} mean sRGB ${means.map(v=>v.toFixed(1)).join('/')}`);
      }
    }
    console.log(`${row.short}: ${(buffer.length/1024).toFixed(1)} KB (${buffer.length} bytes), ${points} points, ${json.textures.length} textures`);
    console.log(`  ${got[0].toFixed(4)} x ${got[2].toFixed(4)} x ${got[1].toFixed(4)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}; centered`);
    console.log('  Original colours verified; '+textureChecks.join('; '));
  }
} else throw new Error('Expected build, render [back], or check');
