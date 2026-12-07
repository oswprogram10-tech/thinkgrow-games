// Family-scoped sequential runner and binary GLB checks. Never touches other families.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE=dirname(fileURLToPath(import.meta.url)),TOOLS=resolve(HERE,'../..'),OUT=resolve(TOOLS,'..');
const SCRATCH='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN=resolve(SCRATCH,'oc/runs/nat002'),REFINE=resolve(SCRATCH,'refine');
const rows=readFileSync(resolve(RUN,'list.tsv'),'utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h]=line.split('\t'); return {id,short,path,name,w:+w,d:+d,h:+h};
});
const [mode,...args]=process.argv.slice(2);
const run=(file,args,cwd,env=process.env)=>{
  const result=spawnSync(process.execPath,[file,...args],{cwd,env,stdio:'inherit'});
  if(result.status!==0) throw new Error(`${file} exited ${result.status}: ${result.error||''}`);
};

if(mode==='build') {
  const selected=args.length?args.map(Number):rows.map((_,i)=>i);
  for(const i of selected) run(resolve(TOOLS,'build.mjs'),['--asset',rows[i].id],TOOLS);
} else if(mode==='render') {
  const selected=args.length?args.map(Number):[0,2,8,10,16,22];
  if(selected.length>6) throw new Error('Render at most six species per comparison.');
  const items=[];
  for(const i of selected) {
    const r=rows[i],distance=Math.max(r.h*2.60,r.w*2.55,r.d*2.55,.27),ly=r.h*.46;
    items.push(`${r.name} 원본@${distance}@${ly}=${resolve(REFINE,'orig-bld',r.short+'.glb')}`);
    items.push(`${r.name} 개선@${distance}@${ly}=${resolve(OUT,basename(r.path))}`);
  }
  run(resolve(REFINE,'ev.cjs'),[resolve(RUN,'cmp.png'),...items],REFINE,{...process.env,VIEWS:process.env.VIEWS||JSON.stringify([['앞',.55]])});
  console.log(`Final comparison: ${resolve(RUN,'cmp.png')} (${selected.join(', ')})`);
} else if(mode==='audit') {
  const results=[],imageFamilies=new Set();
  for(const row of rows) {
    const expected="export { default } from './_family-nat002.mjs';\n";
    if(readFileSync(resolve(HERE,row.short+'.mjs'),'utf8')!==expected) throw new Error(`Incorrect forwarding module ${row.short}`);
    const bytes=readFileSync(resolve(OUT,basename(row.path))),jsonSize=bytes.readUInt32LE(12);
    if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(8)!==bytes.length) throw new Error('Invalid GLB header');
    const glb=JSON.parse(bytes.subarray(20,20+jsonSize).toString('utf8')),binOffset=20+jsonSize+8;
    const accessors=new Set(glb.meshes.flatMap(m=>m.primitives.map(p=>p.attributes.POSITION)));
    const points=[...accessors].reduce((n,i)=>n+glb.accessors[i].count,0);
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const i of accessors) {
      const a=glb.accessors[i],v=glb.bufferViews[a.bufferView],start=binOffset+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12;
      if(a.componentType!==5126) throw new Error('Unexpected POSITION type');
      for(let j=0;j<a.count;j++) for(let k=0;k<3;k++) {
        const value=bytes.readFloatLE(start+j*stride+k*4);
        if(!Number.isFinite(value)) throw new Error('Nonfinite vertex');
        min[k]=Math.min(min[k],value); max[k]=Math.max(max[k],value);
      }
    }
    const dimensions=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],catalog=[row.w,row.d,row.h];
    const error=Math.max(...dimensions.map((v,i)=>Math.abs(v-catalog[i])),Math.abs(min[1]),Math.abs(min[0]+max[0]),Math.abs(min[2]+max[2]));
    const textureHashes=[];
    for(const image of glb.images||[]) {
      const view=glb.bufferViews[image.bufferView],imageBytes=bytes.subarray(binOffset+view.byteOffset,binOffset+view.byteOffset+view.byteLength),metadata=await sharp(imageBytes).metadata();
      if(metadata.width<128||metadata.height<128||metadata.width>256||metadata.height>256||metadata.hasAlpha) throw new Error('Texture size/opacity failed');
      textureHashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    }
    imageFamilies.add(textureHashes.join('|'));
    if(points>2500||bytes.length>120*1024||bytes.length>120000||error>1e-6||(glb.textures||[]).length>4||glb.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE')) {
      throw new Error(`Budget/size failure ${row.name}: ${points} points, ${bytes.length} bytes, error=${error}`);
    }
    const manifest=JSON.parse(readFileSync(resolve(OUT,'manifest','asset-'+row.short+'.json'),'utf8'));
    if(manifest[row.id]?.file!==basename(row.path)) throw new Error('Missing or incorrect manifest');
    const result={name:row.name,points,KB:+(bytes.length/1024).toFixed(2),bytes:bytes.length,w:dimensions[0],d:dimensions[1],h:dimensions[2],error,textures:glb.textures.length};
    results.push(result);
    console.log(`${row.name}: ${result.KB} KB, ${points} points, ${dimensions.map(v=>v.toFixed(4)).join(' × ')}, floor=${min[1].toFixed(7)}, centered, ${result.textures} opaque textures`);
  }
  if(imageFamilies.size!==1) throw new Error('Family textures are not shared identically');
  console.log(JSON.stringify({models:results.length,KB:[Math.min(...results.map(r=>r.KB)),Math.max(...results.map(r=>r.KB))],bytes:[Math.min(...results.map(r=>r.bytes)),Math.max(...results.map(r=>r.bytes))],points:[Math.min(...results.map(r=>r.points)),Math.max(...results.map(r=>r.points))],maxDimensionError:Math.max(...results.map(r=>r.error)),sharedTextures:3},null,2));
} else throw new Error('Use build [indices], render [up to six indices], or audit.');
