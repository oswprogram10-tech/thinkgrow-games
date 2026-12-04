// Render once, then arrange originals and refinements in adjacent columns.
// Tall B guesthouse needs a larger camera distance to keep its whole roof in view.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { rows, RUN, REFINED } from './_bundle-bld104-audit.mjs';

const cwd='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const output=`${RUN}/cmp.png`;
const cameras=[[15,2.6],[17,3.1],[18.5,4.2],[25,6.4]];
const items=rows().flatMap((row,i)=>{
  const [distance,lookY]=cameras[i],name=row.name.replace(' · 기본형','').replace(' · 확장·구조변형','');
  return [`${name} 원본@${distance}@${lookY}=orig-bld/${row.short}.glb`,`${name} 개선@${distance}@${lookY}=${REFINED}/${row.path.split('/').pop()}`];
});
const env={...process.env};delete env.VIEWS;
const result=spawnSync(process.execPath,['ev.cjs',output,...items],{cwd,env,stdio:'inherit'});
if(result.status!==0) throw Error(`Comparison renderer exited ${result.status}`);
const image=readFileSync(output),layers=[];
for(let building=0;building<4;building++) for(let view=0;view<2;view++) for(let refined=0;refined<2;refined++) {
  const sourceCell=building*4+refined*2+view;
  const tile=await sharp(image).extract({left:(sourceCell%2)*480,top:Math.floor(sourceCell/2)*380,width:480,height:380}).toBuffer();
  layers.push({input:tile,left:refined*480,top:(building*2+view)*380});
}
writeFileSync(output,await sharp({create:{width:960,height:3040,channels:3,background:'#e6e5d9'}}).composite(layers).png().toBuffer());
console.log(`Comparison: ${output} (original left; refined right; front and back)`);
