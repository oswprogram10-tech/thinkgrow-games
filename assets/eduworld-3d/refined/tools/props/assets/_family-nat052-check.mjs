// Family-local build, render, and binary checks. No other families are touched.
import { readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const tools=fileURLToPath(new URL('../../',import.meta.url));
const refined=resolve(tools,'..');
const rows=readFileSync(`${scratch}/oc/runs/nat052/list.tsv`,'utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h]=line.split('\t');return{id,short,path,name,w:+w,d:+d,h:+h};
});
const groups={a:[0,5,10,13,16,19],b:[3,6,9,14,21,22]};
function run(args,cwd,env=process.env){const p=spawnSync(process.execPath,args,{cwd,env,stdio:'inherit'});if(p.status!==0)throw Error(`command failed: ${args.join(' ')}`);}
function inspect(row){
  const path=resolve(refined,basename(row.path)),b=readFileSync(path),j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  const ps=j.meshes.flatMap(m=>m.primitives),points=ps.reduce((n,p)=>n+j.accessors[p.attributes.POSITION].count,0);
  const binaryStart=20+b.readUInt32LE(12)+8,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],errors=[];
  let triangles=0;
  for(const p of ps){
    const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],offset=binaryStart+(v.byteOffset||0)+(a.byteOffset||0),vertices=[];
    for(let i=0;i<a.count;i++){
      const xyz=[0,1,2].map(k=>b.readFloatLE(offset+i*(v.byteStride||12)+k*4));vertices.push(xyz);
      for(let k=0;k<3;k++){if(!Number.isFinite(xyz[k]))errors.push('nonfinite position');lo[k]=Math.min(lo[k],xyz[k]);hi[k]=Math.max(hi[k],xyz[k]);}
    }
    const na=j.accessors[p.attributes.NORMAL],nv=j.bufferViews[na.bufferView],no=binaryStart+(nv.byteOffset||0)+(na.byteOffset||0);
    for(let i=0;i<na.count;i++){
      const n=[0,1,2].map(k=>b.readFloatLE(no+i*(nv.byteStride||12)+k*4));
      if(!n.every(Number.isFinite)||Math.abs(Math.hypot(...n)-1)>1e-4)errors.push('normal');
    }
    const ia=j.accessors[p.indices],iv=j.bufferViews[ia.bufferView],io=binaryStart+(iv.byteOffset||0)+(ia.byteOffset||0),step=ia.componentType===5123?2:4,ids=[];
    for(let i=0;i<ia.count;i++)ids.push(step===2?b.readUInt16LE(io+i*step):b.readUInt32LE(io+i*step));
    const edges=new Map();let volume=0;
    for(let i=0;i<ids.length;i+=3){
      const tri=ids.slice(i,i+3);if(tri.some(n=>n>=a.count)){errors.push('invalid index');continue;}
      for(let k=0;k<3;k++){const x=tri[k],y=tri[(k+1)%3],key=x<y?`${x}:${y}`:`${y}:${x}`,edge=edges.get(key)||[0,0];edge[0]++;edge[1]+=x<y?1:-1;edges.set(key,edge);}
      const [x,y,z]=tri.map(n=>vertices[n]);volume+=(x[0]*(y[1]*z[2]-y[2]*z[1])+x[1]*(y[2]*z[0]-y[0]*z[2])+x[2]*(y[0]*z[1]-y[1]*z[0]))/6;
    }
    triangles+=ia.count/3;
    if([...edges.values()].some(([count,balance])=>count!==2||balance!==0))errors.push('open or inconsistent faces');
    if(volume<=0)errors.push('inverted volume');
  }
  const got=[hi[0]-lo[0],hi[2]-lo[2],hi[1]-lo[1]],expected=[row.w,row.d,row.h];
  if(points>2500)errors.push('points');if(b.length>120*1024)errors.push('KB');
  if(got.some((x,k)=>Math.abs(x-expected[k])>1e-6))errors.push('size');
  if(Math.abs(lo[1])>1e-6||Math.abs(lo[0]+hi[0])>1e-6||Math.abs(lo[2]+hi[2])>1e-6)errors.push('placement');
  if((j.textures?.length||0)>4)errors.push('textures');
  if(j.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE'||m.pbrMetallicRoughness.baseColorFactor[3]!==1))errors.push('alpha');
  const textureHashes=[];
  for(const im of j.images||[]){
    const v=j.bufferViews[im.bufferView],start=20+b.readUInt32LE(12)+8+(v.byteOffset||0),data=b.subarray(start,start+v.byteLength);
    textureHashes.push(createHash('sha256').update(data).digest('hex'));
    // JPEG frame markers hold the actual embedded texture resolution.
    let dimensions;
    if(im.mimeType==='image/jpeg')for(let p=2;p+9<data.length;){if(data[p]!==255){p++;continue;}const marker=data[p+1],length=data.readUInt16BE(p+2);if([192,193,194].includes(marker)){dimensions=[data.readUInt16BE(p+7),data.readUInt16BE(p+5)];break;}p+=2+length;}
    else if(im.mimeType==='image/png')dimensions=[data.readUInt32BE(16),data.readUInt32BE(20)];
    if(!dimensions||dimensions.some(v=>v<128||v>256))errors.push('texture dimensions');
  }
  const forward=readFileSync(new URL(`./${row.short}.mjs`,import.meta.url),'utf8');
  if(forward!=="export { default } from './_family-nat052.mjs';\n")errors.push('forwarder');
  const manifest=JSON.parse(readFileSync(resolve(refined,'manifest',`asset-${row.short}.json`),'utf8'));
  if(manifest[row.id]?.file!==basename(row.path))errors.push('manifest');
  return{short:row.short,points,triangles,KB:+(statSync(path).size/1024).toFixed(2),size:got.map(v=>+v.toFixed(4)),textures:j.textures?.length||0,textureHashes,errors:[...new Set(errors)]};
}
const [mode='audit',group='all']=process.argv.slice(2),selected=group==='all'?rows:groups[group].map(i=>rows[i]);
if(mode==='build')for(const row of selected)run(['build.mjs','--asset',row.id],tools);
else if(mode==='render'){
  const args=[];
  for(const row of selected.slice(0,6)){
    const camera=Math.max(row.w,row.d,row.h)*2.25,look=row.h*.43;
    args.push(`${row.name} 원본@${camera}@${look}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${camera}@${look}=${resolve(refined,basename(row.path))}`);
  }
  run(['ev.cjs',`${scratch}/oc/runs/nat052/cmp.png`,...args],`${scratch}/refine`,{...process.env,VIEWS:JSON.stringify([['앞',.55]])});
}else if(mode==='audit'){
  const results=selected.map(inspect),shared=results.every(r=>JSON.stringify(r.textureHashes)===JSON.stringify(results[0].textureHashes));
  for(const {textureHashes,...r} of results)console.log(JSON.stringify(r));
  if(!shared)throw Error('Family texture reuse failed');
  console.log(JSON.stringify({models:results.length,KB:[Math.min(...results.map(r=>r.KB)),Math.max(...results.map(r=>r.KB))],points:[Math.min(...results.map(r=>r.points)),Math.max(...results.map(r=>r.points))],sharedTextures:shared,failures:results.filter(r=>r.errors.length).length}));
  if(results.some(r=>r.errors.length))process.exitCode=1;
}else throw Error(`Unknown mode ${mode}`);
