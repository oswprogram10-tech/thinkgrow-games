// Reorder the viewer's front/back rows into four columns for direct comparisons:
// original front | refined front | original back | refined back.
import sharp from 'sharp';
import { RUN } from './_bundle-prp213-source.mjs';
const file=`${RUN}/cmp.png`,image=sharp(file),meta=await image.metadata(),source=await image.toBuffer();
if(meta.width!==960 || meta.height!==4560) throw new Error(`Unexpected viewer image ${meta.width}x${meta.height}`);
// Measured in this viewer's Chromium: 360px image + 18px Korean label line.
const rowHeight=378;
const pieces=[];
for(let model=0;model<6;model++) for(const [column,sourceColumn,sourceRow] of [[0,0,model*2],[1,0,model*2+1],[2,1,model*2],[3,1,model*2+1]]) {
  const input=await sharp(source).extract({left:sourceColumn*480,top:sourceRow*rowHeight,width:480,height:rowHeight}).toBuffer();
  pieces.push({input,left:column*480,top:model*rowHeight});
}
await sharp({create:{width:1920,height:6*rowHeight,channels:3,background:'#e6e5d9'}}).composite(pieces).png().toFile(file);
console.log(`Comparison arranged: ${file}`);
