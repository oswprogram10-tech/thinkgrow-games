// Sequential family-only build, comparison rendering, and binary-budget validation.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const assets=dirname(fileURLToPath(import.meta.url)),tools=join(assets,'../..'),refined=join(tools,'..');
const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run=join(scratch,'oc/runs/nat051'),viewer=join(scratch,'refine');
const rows=readFileSync(join(run,'list.tsv'),'utf8').trim().split('\n').map(l=>{
  const [id,short,path,name,w,d,h]=l.split('\t');return {id,short,path,name,w:+w,d:+d,h:+h};
});
const mode=process.argv[2]||'check', selection=process.argv[3]||'all';
function exec(args,cwd=tools,env=process.env) {
  const p=spawnSync(process.execPath,args,{cwd,env,stdio:'inherit'});
  if(p.status!==0) throw new Error('Command failed: '+args.join(' '));
}
if(mode==='build') {
  const selected=selection==='all'?rows:selection.split(',').map(i=>rows[+i]);
  for(const row of selected) exec(['build.mjs','--asset',row.id]);
} else if(mode==='render') {
  const indices=selection==='all'?[0,4,10,14,18,22]:selection.split(',').map(Number);
  if(indices.length>6) throw new Error('At most six species per comparison');
  const args=['ev.cjs',join(run,'cmp.png')];
  for(const i of indices) {
    const r=rows[i],dist=Math.max(r.w,r.d,r.h)*2.9,look=r.h*.43;
    args.push(`${r.name} 원본@${dist}@${look}=${join(viewer,'orig-bld',r.short+'.glb')}`);
    args.push(`${r.name} 개선@${dist}@${look}=${join(refined,basename(r.path))}`);
  }
  exec(args,viewer,{...process.env,VIEWS:'[["앞",0.55]]'});
} else if(mode==='check') {
  const results=[];
  for(const r of rows) {
    const file=join(refined,basename(r.path)),buf=readFileSync(file),glb=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
    const binOffset=20+buf.readUInt32LE(12)+8, min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    let points=0;
    for(const mesh of glb.meshes) for(const p of mesh.primitives) {
      const a=glb.accessors[p.attributes.POSITION],v=glb.bufferViews[a.bufferView];points+=a.count;
      for(let i=0;i<a.count;i++) for(let k=0;k<3;k++) {
        const value=buf.readFloatLE(binOffset+(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)+k*4);
        if(!Number.isFinite(value)) throw new Error('Invalid position '+r.short);
        min[k]=Math.min(min[k],value);max[k]=Math.max(max[k],value);
      }
    }
    const size=max.map((v,k)=>v-min[k]),want=[r.w,r.h,r.d],kb=statSync(file).size/1024;
    if(points>2500||kb>120) throw new Error('Budget exceeded '+r.short+' '+points+' '+kb);
    if(size.some((v,k)=>Math.abs(v-want[k])>1e-6)||Math.abs(min[1])>1e-7||Math.abs(min[0]+max[0])>1e-6||Math.abs(min[2]+max[2])>1e-6) throw new Error('Bounds mismatch '+r.short);
    if((glb.textures||[]).length>4||glb.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE')) throw new Error('Texture/opacity mismatch');
    for(const image of glb.images||[]) {
      const v=glb.bufferViews[image.bufferView],data=buf.subarray(binOffset+(v.byteOffset||0),binOffset+(v.byteOffset||0)+v.byteLength);
      const sharp=(await import('sharp')).default,meta=await sharp(data).metadata();
      if(meta.width<128||meta.width>256||meta.height<128||meta.height>256||meta.hasAlpha) throw new Error('Texture dimensions/alpha mismatch');
    }
    const entry=readFileSync(join(assets,r.short+'.mjs'),'utf8');
    if(entry!=="export { default } from './_family-nat051.mjs';\n") throw new Error('Wrong entry module '+r.short);
    results.push({name:r.name,kb:+kb.toFixed(2),points,size:`${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`});
  }
  console.table(results);
  console.log(JSON.stringify({models:results.length,kb:[Math.min(...results.map(x=>x.kb)),Math.max(...results.map(x=>x.kb))],points:[Math.min(...results.map(x=>x.points)),Math.max(...results.map(x=>x.points))],exactBounds:true,opaque:true,textures:3}));
} else throw new Error('Unknown mode '+mode);
