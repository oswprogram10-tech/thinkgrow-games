// Local build/inspection helper, scoped exclusively to the eighteen nat056 rows.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const refined=resolve(tools,'..');
const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run=resolve(scratch,'oc/runs/nat056');
const rows=readFileSync(resolve(run,'list.tsv'),'utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h]=line.split('\t'); return {id,short,path,name,w:+w,d:+d,h:+h};
});
const mode=process.argv[2]||'check';
function glb(file) {
  const data=readFileSync(file); if(data.readUInt32LE(0)!==0x46546c67) throw Error('Invalid GLB '+file);
  const len=data.readUInt32LE(12), json=JSON.parse(data.subarray(20,20+len).toString());
  return {data,json,binStart:28+len};
}
function execute(command,args,cwd,env=process.env) {
  const p=spawnSync(command,args,{cwd,env,stdio:'inherit'});
  if(p.error) throw p.error; if(p.status!==0) throw Error(`${command} exited ${p.status}`);
}
if(mode==='build') {
  const selected=process.argv.slice(3);
  for(const r of rows.filter(r=>!selected.length||selected.some(s=>r.short===s||r.name.includes(s)||r.path.includes(s)))) execute(process.execPath,['build.mjs','--asset',r.id],tools);
} else if(mode==='render') {
  const set=process.argv[3]||'a';
  const indices=set==='b'?[2,3,6,7,10,11]:set==='c'||set==='qa'?[1,5,9,13,15,17]:[0,4,8,12,14,16];
  const args=['ev.cjs',resolve(run,'cmp.png')];
  for(const i of indices) {
    const r=rows[i],name=r.name.split(' · ')[0],distance=Math.max(r.w,r.d)*2.00,look=r.h*.46;
    if(set!=='qa') args.push(`${name} 원본@${distance}@${look}=${resolve(scratch,'refine/orig-bld',r.short+'.glb')}`);
    args.push(`${name} 개선@${distance}@${look}=${resolve(refined,basename(r.path))}`);
  }
  execute(process.execPath,args,resolve(scratch,'refine'),{...process.env,VIEWS:JSON.stringify(set==='qa'?[['위',.55],['뒤',Math.PI+.7]]:[['앞',.55]])});
} else if(mode==='originals') {
  for(const r of rows.filter((_,i)=>i%2===0)) {
    const {json}=glb(resolve(scratch,'refine/orig-bld',r.short+'.glb'));
    console.log(r.name,JSON.stringify(json.materials.map(m=>({name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor}))));
  }
} else if(mode==='check') {
  const report=[], textureHashes=new Set();
  for(const r of rows) {
    const file=resolve(refined,basename(r.path)), {json,data,binStart}=glb(file);
    const primitives=json.meshes.flatMap(m=>m.primitives), access=primitives.map(p=>json.accessors[p.attributes.POSITION]);
    for(const a of access) {
      const view=json.bufferViews[a.bufferView],offset=binStart+(view.byteOffset||0)+(a.byteOffset||0);
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      for(let i=0;i<a.count;i++) for(let k=0;k<3;k++) {
        const v=data.readFloatLE(offset+(i*3+k)*4);
        if(!Number.isFinite(v)) throw Error('Non-finite position '+r.short);
        min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);
      }
      if(min.some((v,k)=>Math.abs(v-a.min[k])>1e-6)||max.some((v,k)=>Math.abs(v-a.max[k])>1e-6)) throw Error('Actual coordinates differ from bounds '+r.short);
    }
    const points=access.reduce((s,a)=>s+a.count,0),kb=data.length/1024;
    const min=[0,1,2].map(k=>Math.min(...access.map(a=>a.min[k]))), max=[0,1,2].map(k=>Math.max(...access.map(a=>a.max[k])));
    const got=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],want=[r.w,r.d,r.h];
    if(got.some((v,k)=>Math.abs(v-want[k])>1e-6)||Math.abs(min[1])>1e-7||Math.abs(max[0]+min[0])>1e-6||Math.abs(max[2]+min[2])>1e-6) throw Error(`Bounds failed ${r.short}: ${JSON.stringify({min,max,want})}`);
    if(points>2500||data.length>120000) throw Error(`Budget failed ${r.short}: ${points} points, ${data.length} bytes`);
    if((json.textures?.length||0)>4||json.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE')) throw Error('Opaque/texture limit failed '+r.short);
    const wrapper=readFileSync(resolve(tools,'props/assets',r.short+'.mjs'),'utf8');
    if(wrapper!=="export { default } from './_family-nat056.mjs';\n") throw Error('Wrapper mismatch '+r.short);
    for(const image of json.images||[]) {
      const view=json.bufferViews[image.bufferView], encoded=data.subarray(binStart+(view.byteOffset||0),binStart+(view.byteOffset||0)+view.byteLength), meta=await sharp(encoded).metadata();
      textureHashes.add(createHash('sha256').update(encoded).digest('hex'));
      if(meta.width<128||meta.width>256||meta.height<128||meta.height>256||meta.hasAlpha) throw Error('Texture format failed '+r.short);
    }
    const manifest=JSON.parse(readFileSync(resolve(refined,'manifest','asset-'+r.short+'.json'),'utf8'));
    if(manifest[r.id]?.file!==basename(r.path)) throw Error('Manifest mismatch '+r.short);
    report.push({name:r.name,short:r.short,kb,bytes:data.length,points,size:got.map(v=>v.toFixed(4)).join(' × ')});
  }
  for(const r of report) console.log(`${r.name}\t${r.kb.toFixed(1)} KiB\t${r.bytes} bytes\t${r.points} points\t${r.size}`);
  if(textureHashes.size!==1) throw Error('The botanical atlas must be identical across all 18 models.');
  console.log('SUMMARY',JSON.stringify({models:report.length,kib:[Math.min(...report.map(r=>r.kb)),Math.max(...report.map(r=>r.kb))],bytes:[Math.min(...report.map(r=>r.bytes)),Math.max(...report.map(r=>r.bytes))],points:[Math.min(...report.map(r=>r.points)),Math.max(...report.map(r=>r.points))],allExactBounds:true,opaque:true,textures:1,atlasIdentical:true}));
} else throw Error('Unknown command '+mode);
