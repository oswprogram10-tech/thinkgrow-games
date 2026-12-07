// Family-local serial build, comparison and final GLB audit. Does not alter shared tools.
import { readFileSync, existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const run='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat068';
const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const here=dirname(fileURLToPath(import.meta.url)), tools=resolve(here,'../..'), refined=resolve(tools,'..');
const rows=readFileSync(run+'/list.tsv','utf8').trim().split('\n').map(l=>{
  const [id,short,path,name,w,d,h]=l.split('\t'); return {id,short,path,name,w:+w,d:+d,h:+h};
});
function glb(path) {
  const b=readFileSync(path); if(b.readUInt32LE(0)!==0x46546c67) throw Error('Not GLB: '+path);
  const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)).trim());
  const off=20+b.readUInt32LE(12)+8;
  return {b,j,bin:b.subarray(off)};
}
function execute(args,cwd=tools,env={}) {
  const r=spawnSync(process.execPath,args,{cwd,stdio:'inherit',env:{...process.env,...env}});
  if(r.status!==0) throw Error('Failed: node '+args.join(' '));
}
const mode=process.argv[2]||'audit', filter=process.argv[3];
const selected=filter?rows.filter(r=>filter.split(',').some(q=>r.short.includes(q))):rows;
if(mode==='build') {
  for(const row of selected) execute(['build.mjs','--asset',row.id]);
} else if(mode==='render') {
  const indexes=[0,3,6,12,15,19];
  const samples=filter?selected:indexes.map(i=>rows[i]);
  if(samples.length>6) throw Error('At most six comparison pairs');
  const args=['ev.cjs',run+'/cmp.png'];
  for(const r of samples) {
    const d=(Math.max(r.w,r.d,r.h)*2.35).toFixed(2), y=(r.h*.45).toFixed(2);
    args.push(`${r.name} 원본@${d}@${y}=orig-bld/${r.short}.glb`);
    args.push(`${r.name} 개선@${d}@${y}=${refined}/${basename(r.path)}`);
  }
  execute(args,scratch,{VIEWS:'[["앞",0.55]]'});
  console.log('Comparison: '+run+'/cmp.png');
} else if(mode==='originals') {
  for(const r of rows) {
    const {j}=glb(scratch+'/orig-bld/'+r.short+'.glb');
    console.log(r.short,JSON.stringify(j.materials?.map(m=>({name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor}))))
  }
} else if(mode==='audit') {
  let lowKB=Infinity,highKB=0,lowPoints=Infinity,highPoints=0;
  let commonImages;
  for(const r of rows) {
    const wrapper=readFileSync(here+'/'+r.short+'.mjs','utf8');
    if(wrapper!=="export { default } from './_family-nat068.mjs';\n") throw Error('Invalid wrapper '+r.short);
    const {b,j,bin}=glb(refined+'/'+basename(r.path));
    const pos=j.meshes.flatMap(m=>m.primitives).map(p=>j.accessors[p.attributes.POSITION]);
    const points=pos.reduce((n,p)=>n+p.count,0), kb=b.length/1024;
    const min=[0,1,2].map(k=>Math.min(...pos.map(p=>p.min[k]))),max=[0,1,2].map(k=>Math.max(...pos.map(p=>p.max[k])));
    const actualMin=[Infinity,Infinity,Infinity],actualMax=[-Infinity,-Infinity,-Infinity];
    for(const primitive of j.meshes.flatMap(m=>m.primitives)) {
      for(const attribute of ['POSITION','NORMAL']) {
        const a=j.accessors[primitive.attributes[attribute]],v=j.bufferViews[a.bufferView];
        const offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12;
        for(let i=0;i<a.count;i++)for(let k=0;k<3;k++) {
          const value=bin.readFloatLE(offset+i*stride+k*4);
          if(!Number.isFinite(value))throw Error('Non-finite geometry '+r.short);
          if(attribute==='POSITION') {actualMin[k]=Math.min(actualMin[k],value);actualMax[k]=Math.max(actualMax[k],value);}
        }
      }
      const ia=j.accessors[primitive.indices],iv=j.bufferViews[ia.bufferView],start=(iv.byteOffset||0)+(ia.byteOffset||0);
      for(let i=0;i<ia.count;i++) {
        const index=ia.componentType===5123?bin.readUInt16LE(start+i*2):bin.readUInt32LE(start+i*4);
        if(index>=j.accessors[primitive.attributes.POSITION].count)throw Error('Invalid triangle index '+r.short);
      }
    }
    const got=max.map((v,k)=>v-min[k]), wanted=[r.w,r.h,r.d];
    if(got.some((v,k)=>Math.abs(v-wanted[k])>1e-5)||Math.abs(min[1])>1e-6||Math.abs(min[0]+max[0])>1e-5||Math.abs(min[2]+max[2])>1e-5) throw Error('Box mismatch '+r.short);
    if(actualMin.some((v,k)=>Math.abs(v-min[k])>1e-5)||actualMax.some((v,k)=>Math.abs(v-max[k])>1e-5))throw Error('Accessor bounds mismatch '+r.short);
    if(points>6000||b.length>300*1024) throw Error('Over budget '+r.short);
    if(j.images.length>4||j.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE')) throw Error('Invalid material budget '+r.short);
    const images=[];
    for(const image of j.images) {
      const v=j.bufferViews[image.bufferView], bytes=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
      const metadata=await sharp(bytes).metadata();
      if(metadata.width<128||metadata.width>256||metadata.height<128||metadata.height>256||metadata.hasAlpha) throw Error('Invalid texture '+r.short);
      images.push(bytes.toString('base64'));
    }
    if(commonImages&&JSON.stringify(images)!==JSON.stringify(commonImages)) throw Error('Family textures differ');
    commonImages=images;
    const manifest=JSON.parse(readFileSync(refined+'/manifest/asset-'+r.short+'.json','utf8'));
    if(manifest[r.id]?.file!==basename(r.path)) throw Error('Manifest mismatch '+r.short);
    lowKB=Math.min(lowKB,kb);highKB=Math.max(highKB,kb);lowPoints=Math.min(lowPoints,points);highPoints=Math.max(highPoints,points);
    console.log(`${r.short}: ${kb.toFixed(1)} KB | ${points} points | ${got[0].toFixed(4)} x ${got[2].toFixed(4)} x ${got[1].toFixed(4)} | floor ${min[1].toFixed(5)} | 4 opaque shared textures`);
  }
  console.log(JSON.stringify({models:rows.length,KB:[+lowKB.toFixed(1),+highKB.toFixed(1)],points:[lowPoints,highPoints],comparison:existsSync(run+'/cmp.png')}));
} else throw Error('Unknown mode '+mode);
