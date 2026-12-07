// Six musicians: recover each original's own colours and individual part bounds.
// Keep every body component, the exact pose and carried item; soften normals and
// add small sewn, printed and mechanical details without changing proportions.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { sourceFor, componentsOf, bounds } from './_bundle-prp228-source.mjs';

const roundKey = a => a.map(v => Math.round(v * 1e6)).join(',');
const unit = a => { const l=Math.hypot(...a)||1; return a.map(v=>v/l); };
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub = (a,b) => a.map((v,k)=>v-b[k]);
const mix = (a,b,t) => a.map((v,k)=>v+(b[k]-v)*t);
const white = PALETTE.white.map(()=>255);
const SMALL = {seg:1,res:5,uv:0.18};

function softened(source, material, textureScale=0.16) {
  const at=i=>source.positions.slice(i*3,i*3+3), fans=new Map();
  for(let i=0;i<source.indices.length;i+=3) {
    const ids=source.indices.slice(i,i+3), a=at(ids[0]), b=at(ids[1]), c=at(ids[2]);
    const n=unit(cross(sub(b,a),sub(c,a)));
    for(const id of ids) {const key=roundKey(at(id));if(!fans.has(key))fans.set(key,[]);fans.get(key).push(n);}
  }
  const p={material,positions:[],normals:[],uvs:[],indices:[],box:source.box}, lookup=new Map();
  for(const id of source.indices) {
    const v=at(id), old=source.normals.slice(id*3,id*3+3), nearby=fans.get(roundKey(v))||[];
    const matching=nearby.filter(n=>n.reduce((s,x,k)=>s+x*old[k],0)>0.45);
    const n=unit(matching.reduce((s,n)=>s.map((x,k)=>x+n[k]),[0,0,0]));
    const key=roundKey(v)+'|'+n.map(x=>Math.round(x*500)).join(',');
    if(!lookup.has(key)) {
      lookup.set(key,p.positions.length/3);p.positions.push(...v);p.normals.push(...n);
      p.uvs.push((v[0]+v[2]*0.71)/textureScale,v[1]/textureScale);
    }
    p.indices.push(lookup.get(key));
  }
  allParts().push(p);return p;
}
function fit(part,target) {
  const b=bounds(part.positions), scale=b.size.map((s,k)=>target.size[k]/(s||1));
  for(let i=0;i<part.positions.length;i+=3) {
    for(let k=0;k<3;k++) part.positions[i+k]=(part.positions[i+k]-b.center[k])*scale[k]+target.center[k];
    const n=unit(part.normals.slice(i,i+3).map((v,k)=>v/scale[k]));for(let k=0;k<3;k++)part.normals[i+k]=n[k];
  }
  part.box=bounds(part.positions);return part;
}
function softBox(material, b, r=0.005) {
  return roundedBox(material,...b.center,...b.size,Math.min(r,...b.size.map(v=>v*0.2)),SMALL);
}
function frontCylinder(material,cx,cy,cz,radius,length,options) {
  const p=cylinder(material,cx,cy,cz,radius,length,options);
  // The kit's z-axis placement reflects y/z; restore outward triangle winding.
  if(options.axis==='z')for(let i=0;i<p.indices.length;i+=3)[p.indices[i+1],p.indices[i+2]]=[p.indices[i+2],p.indices[i+1]];
  return p;
}
function rod(mat, a, b, radius=0.002, seg=6) {
  const delta=sub(b,a), y=unit(delta), helper=Math.abs(y[2])<0.9?[0,0,1]:[1,0,0], x=unit(cross(y,helper)), z=cross(x,y);
  const p={material:mat,positions:[],normals:[],uvs:[],indices:[]};
  for(const end of [a,b])for(let i=0;i<seg;i++) {
    const theta=i/seg*Math.PI*2,n=x.map((v,k)=>v*Math.cos(theta)+z[k]*Math.sin(theta));
    p.positions.push(...end.map((v,k)=>v+n[k]*radius));p.normals.push(...n);p.uvs.push(i/seg,end===a?0:1);
  }
  for(let i=0;i<seg;i++){const j=(i+1)%seg;p.indices.push(i,seg+j,j,i,seg+i,seg+j);}
  p.positions.push(...a,...b);p.normals.push(...y.map(v=>-v),...y);p.uvs.push(.5,.5,.5,.5);
  for(let i=0;i<seg;i++){const j=(i+1)%seg;p.indices.push(2*seg,i,j,2*seg+1,seg+j,seg+i);}
  p.box=bounds(p.positions);allParts().push(p);return p;
}
function stroke(mat, input, width=.0016) {
  if(input.length===2)return rod(mat,input[0],input[1],width,5);
  const closed=Math.hypot(...sub(input[0],input.at(-1)))<1e-5,points=closed?input.slice(0,-1):input;
  const n=points.length,seg=5,p={material:mat,positions:[],normals:[],uvs:[],indices:[]};
  let plane=unit(cross(sub(points[1],points[0]),sub(points[2],points[1])));
  if(Math.hypot(...plane)<.5)plane=[0,0,1];
  for(let i=0;i<n;i++) {
    const a=points[closed?(i+n-1)%n:Math.max(0,i-1)],b=points[closed?(i+1)%n:Math.min(n-1,i+1)];
    const tangent=unit(sub(b,a)),x=unit(cross(tangent,plane)),z=unit(cross(x,tangent));
    for(let j=0;j<seg;j++){const angle=j/seg*Math.PI*2,normal=x.map((v,k)=>v*Math.cos(angle)+z[k]*Math.sin(angle));p.positions.push(...points[i].map((v,k)=>v+normal[k]*width));p.normals.push(...normal);p.uvs.push(j/seg,i/n);}
  }
  for(let i=0;i<(closed?n:n-1);i++)for(let j=0;j<seg;j++) {
    const a=i*seg+j,b=i*seg+(j+1)%seg,c=((i+1)%n)*seg+j,d=((i+1)%n)*seg+(j+1)%seg;p.indices.push(a,d,b,a,c,d);
  }
  p.box=bounds(p.positions);allParts().push(p);return p;
}
function printQuad(mat, center, w,h, region, facing='+z') {
  const p=decal(mat,...center,w,h,facing), [x,y,rw,rh]=region;
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(x+p.uvs[i]*rw)/512;p.uvs[i+1]=(y+p.uvs[i+1]*rh)/512;}
  return p;
}
function disc(mat,x,y,z,r,depth=.002,axis='z',seg=8) {
  const a=[x,y,z],b=[x,y,z],k={x:0,y:1,z:2}[axis];a[k]-=depth/2;b[k]+=depth/2;return rod(mat,a,b,r,seg);
}

let commonTextures;
async function textures() {
  if(commonTextures) return commonTextures;
  const ink='#647b88';
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fff"/>
  <g fill="${ink}" stroke="${ink}" font-family="WenQuanYi Zen Hei">
   <rect x="5" y="6" width="246" height="84" rx="10" fill="none" stroke-width="3"/>
   <text x="128" y="60" text-anchor="middle" font-size="44" stroke="none">음악부</text>
   <text x="384" y="65" text-anchor="middle" font-size="34" stroke="none">두근두근</text>
   <path d="M360 85 Q384 106 408 85" fill="none" stroke-width="3"/>
  </g>`;
  for(let variant=0;variant<2;variant++) {
    const x=variant*256, y=160, h=352;
    svg+=`<g fill="${ink}" stroke="${ink}" stroke-linecap="round"><text x="${x+128}" y="${y+42}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" stroke="none">우리의 노래</text>`;
    for(let system=0;system<2+variant;system++) {
      const sy=y+h*(.238+.203*system);
      for(let line=1;line<5;line++)svg+=`<path d="M${x+37} ${sy+line*5}H${x+218}" fill="none" stroke-width="1.2"/>`;
      for(let note=0;note<6;note++) {
        const nx=x+58+note*26,ny=sy+6+((note+system)%4)*4;
        svg+=`<ellipse cx="${nx}" cy="${ny}" rx="4.7" ry="3.2" transform="rotate(-20 ${nx} ${ny})"/><path d="M${nx+4} ${ny}v-19" stroke-width="1.6"/>`;
      }
    }
    svg+=`<text x="${x+128}" y="${y+329}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" stroke="none">다 함께 · 음악부</text></g>`;
  }
  svg+='</svg>';
  const hair=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><g fill="none" stroke="#f1f1f1" stroke-width="1">${Array.from({length:16},(_,i)=>`<path d="M${i*9-12} -8Q${i*9+16} 64 ${i*9-4} 136"/>`).join('')}</g></svg>`;
  commonTextures=[await fabricTexture(white,{size:128,seed:228}),await paintTexture(white,{size:128,seed:229,chips:1}),await metalTexture(white,{size:128,seed:230}),await drawing(hair,128,128),await drawing(svg,512,512)];
  return commonTextures;
}

function roleOf(i,c,src,kind) {
  if(i===0||i===6)return 'shoe';
  if(i<13)return 'trouser';
  if((i>=13&&i<=18)||(i>=25&&i<=29))return 'jacket';
  if((i>=19&&i<=24)||(i>=30&&i<=39))return 'skin';
  if(i>=40&&roundKey(c.color)===roundKey(src[40].color))return 'hair';
  if(roundKey(c.color)===roundKey(src[37].color))return 'skin';
  const color=c.color;
  if(color[0]>.8&&color[1]>.7)return 'ivory';
  if(Math.abs(color[0]-.33245)<.001)return 'metal';
  if(kind==='drum'&&Math.abs(color[0]-.60383)<.001)return 'wood';
  return 'jacket';
}

export default async function make(row) {
  const original=sourceFor(row), src=componentsOf(original), kind=row.short.includes('percussion')?'drum':row.short.includes('flute')?'flute':'choir', active=row.short.includes('-002-');
  const materials=[], indices=new Map();
  function material(name,color,texture) {
    const key=name+'|'+roundKey(color)+'|'+texture;
    if(!indices.has(key)){indices.set(key,materials.length);materials.push({name,color:[...color,1],...(texture!==undefined?{texture}:{})});}
    return indices.get(key);
  }
  const tex={shoe:1,trouser:0,jacket:0,skin:undefined,hair:3,ivory:1,metal:2,wood:1};
  const mats=src.map((c,i)=>{const role=roleOf(i,c,src,kind);return material('Original '+role,c.color,tex[role]);});
  const jacket=mats[13], navy=mats[1], shoe=mats[0], skin=mats[37], hair=mats[40];
  const ivoryIndex=src.findIndex((c,i)=>i>40&&c.color[0]>.8&&c.color[1]>.7), ivory=mats[ivoryIndex];
  const blueIndex=src.findIndex((c,i)=>i>40&&Math.abs(c.color[0]-.33245)<.001), blue=mats[blueIndex];
  const seam=material('Tone-on-tone jacket stitching',src[13].color.map(v=>v*.84));
  const trouserSeam=material('Pressed navy seams',src[1].color.map(v=>v*.82));
  const sole=material('Same navy rubber soles',src[0].color.map(v=>v*.72),1);
  const print=material('Ivory paper and Korean printing',src[ivoryIndex].color,4);
  const skip=new Set();
  let drumBody,drumHead,flute;
  if(kind==='drum') {
    const items=src.map((c,i)=>({c,i})).filter(({c,i})=>i>40&&c.box.center[2]>.1&&c.box.size[0]>.3&&c.box.size[1]>.3);
    drumBody=items.find(({c})=>roundKey(c.color)===roundKey(src[13].color));
    drumHead=items.find(({c})=>c.color[0]>.8&&c.color[1]>.7);
    skip.add(drumBody.i);skip.add(drumHead.i);
  }
  if(kind==='flute') {flute=src.map((c,i)=>({c,i})).find(({c})=>c.material===1&&c.box.size[0]>.5);skip.add(flute.i);}
  for(let i=0;i<src.length;i++) {
    if(skip.has(i))continue;
    const c=src[i];
    // Existing planar collars, badges and covers get small true bevels. All
    // anatomical surfaces retain their original points and exact part bounds.
    const p=c.positions.length===108&&i>40?softBox(mats[i],c.box,.003):softened(c,mats[i],roleOf(i,c,src,kind)==='hair'?.10:.18);
    p.sourceIndex=i;
  }
  const basePoints=allParts().reduce((n,p)=>n+p.positions.length/3,0);

  const body=src[13].box, [cx,cy,cz]=body.center, [bw,bh,bd]=body.size;
  const surfaceAt=(y,front=true)=>{
    const levels=new Map();
    for(let i=0;i<src[13].positions.length;i+=3){const yy=src[13].positions[i+1],z=src[13].positions[i+2];levels.set(yy,front?Math.max(levels.get(yy)??-Infinity,z):Math.min(levels.get(yy)??Infinity,z));}
    const a=[...levels].sort((a,b)=>a[0]-b[0]);
    for(let i=1;i<a.length;i++)if(y<=a[i][0]){const t=Math.max(0,(y-a[i-1][0])/(a[i][0]-a[i-1][0]));return a[i-1][1]+t*(a[i][1]-a[i-1][1]);}
    return a.at(-1)[1];
  };
  const frontAt=y=>surfaceAt(y,true),backAt=y=>surfaceAt(y,false);
  // Centre opening, unobtrusive buttons and stitched shirt hem.
  const py=cy-bh*.12, pz=frontAt(py)+.0012;
  roundedBox(jacket,cx,py,pz,.018,bh*.58,.003,.001,SMALL);
  for(let j=0;j<3;j++){const y=cy-bh*.28+j*bh*.13;disc(blue,cx,y,frontAt(y)+.003,.0033,.0014,'z',8);}
  const hemY=body.min[1]+bh*.055;
  stroke(seam,[[-bw*.32+cx,hemY,frontAt(hemY)+.0015],[bw*.32+cx,hemY,frontAt(hemY)+.0015]],.001);
  // The original ivory chest badge stays on its own ivory face.
  const badge=[...src].reverse().find(c=>c.material===2&&c.positions.length===108&&c.box.size[0]>.06&&c.box.size[0]<.1);
  if(badge) {
    const b=badge.box;printQuad(print,[b.center[0],b.center[1],b.max[2]+.0005],b.size[0]*.92,b.size[1]*.88,[0,0,256,96]);
    stroke(seam,[[b.min[0]-.003,b.min[1]-.003,b.min[2]],[b.max[0]+.003,b.min[1]-.003,b.min[2]]],.001);
  }
  // Low, coloured chest pocket with a stitched opening and corner tacks.
  const pocketX=cx+bw*.26,pocketY=cy+bh*.05,pocketZ=frontAt(pocketY)+.002;
  roundedBox(jacket,pocketX,pocketY,pocketZ,bw*.18,bh*.13,.0035,.002,SMALL);
  stroke(seam,[[pocketX-bw*.075,pocketY+bh*.045,pocketZ+.002],[pocketX+bw*.075,pocketY+bh*.045,pocketZ+.002]],.0011);
  // Back yoke, centre seam and lower side seams follow the original torso.
  const yokeY=cy+bh*.3,backZ=backAt(yokeY)-.0008;
  stroke(seam,[[cx-bw*.29,yokeY,backZ],[cx+bw*.29,yokeY,backZ]],.0011);
  const backSeam=Array.from({length:5},(_,i)=>{const y=cy+bh*(.28-i*.15);return [cx,y,backAt(y)-.0007];});
  stroke(seam,backSeam,.0009);
  // Tailored cuff stitching is perpendicular to each original forearm.
  for(const [wristIndex,elbowIndex] of [[18,16],[29,27]]) {
    const w=src[wristIndex].box,e=src[elbowIndex].box,tangent=unit(sub(w.center,e.center));
    const x=unit(cross(tangent,Math.abs(tangent[2])<.9?[0,0,1]:[0,1,0])),z=cross(x,tangent),center=mix(w.center,e.center,.14);
    const radius=Math.min(...w.size)*.46,pts=[];
    for(let j=0;j<=12;j++){const a=j/12*Math.PI*2;pts.push(center.map((v,k)=>v+radius*(x[k]*Math.cos(a)+z[k]*Math.sin(a))));}
    stroke(seam,pts,.001);
  }
  // Trouser seams, cuffs, shoe welts and three small lace bars per shoe.
  for(const [footIndex,legIndex] of [[0,1],[6,7]]) {
    const f=src[footIndex].box,l=src[legIndex].box;
    const knee=src[footIndex+3].box.center,ankle=src[footIndex+5].box.center;
    stroke(trouserSeam,[[l.center[0],l.max[1]-.03,l.max[2]-.015],[knee[0],knee[1],knee[2]+l.size[2]*.34],[ankle[0],ankle[1]+.018,ankle[2]+l.size[2]*.24]],.0011);
    // Elliptical welt on the existing shoe; the foot's silhouette is unchanged.
    const pts=[];
    for(let k=0;k<=16;k++){const a=k/16*Math.PI*2;pts.push([f.center[0]+Math.cos(a)*f.size[0]*.497,f.min[1]+f.size[1]*.35,f.center[2]+Math.sin(a)*f.size[2]*.497]);}
    stroke(sole,pts,.0017);
    for(let j=0;j<3;j++) {
      const z=f.center[2]+f.size[2]*(.02+j*.07),y=f.max[1]-f.size[1]*.20;
      rod(shoe,[f.center[0]-f.size[0]*.21,y,z],[f.center[0]+f.size[0]*.21,y,z],.0015,5);
    }
    const cuffY=ankle[1]+.025;
    stroke(trouserSeam,[[ankle[0]-.025,cuffY,ankle[2]+.037],[ankle[0]+.025,cuffY,ankle[2]+.037]],.0012);
  }
  // Ivory eye glints, following the existing pupils; no new facial proportions.
  for(const c of src.filter((c,i)=>i>40&&c.material===2&&Math.abs(c.color[0]-.09759)<.001&&c.box.size[1]>.018&&c.box.size[1]<.03)) {
    disc(ivory,c.box.center[0]-.002,c.box.center[1]+.004,c.box.max[2]+.00035,.0016,.0007,'z',6);
  }
  // Tiny ear inset keeps the original skin tone and stays inside each ear.
  for(const i of [38,39]){const e=src[i].box;rod(material('Ear crease',src[37].color.map(v=>v*.83)),[e.center[0],e.center[1]-.012,e.max[2]-.003],[e.center[0],e.center[1]+.01,e.max[2]-.003],.0014,5);}

  if(kind==='drum') {
    const b=drumBody.c.box,h=drumHead.c.box;
    fit(frontCylinder(mats[drumBody.i],0,0,0,.18,.20,{axis:'z',seg:20,bevel:.004,res:5,uv:.18}),b).sourceIndex=drumBody.i;
    fit(frontCylinder(mats[drumHead.i],0,0,0,.17,.02,{axis:'z',seg:20,bevel:.002,res:5,uv:.22}),h).sourceIndex=drumHead.i;
    // Original blue shoulder straps gain short stitches and adjustable buckles.
    const straps=src.filter(c=>c.material===1);
    for(const c of straps) {
      const sb=c.box,a=[sb.center[0],sb.max[1]-.025,sb.min[2]+.032],d=[sb.center[0],sb.min[1]+.025,sb.max[2]-.022];
      for(let j=0;j<5;j++){const s=mix(a,d,j/5),t=mix(a,d,j/5+.035);rod(ivory,s,t,.0009,5);}
      const buck=mix(a,d,.48);roundedBox(blue,...buck,.024,.025,.009,.002,SMALL);
      roundedBox(jacket,buck[0],buck[1],buck[2]+.005,.012,.012,.0015,.0005,SMALL);
    }
    // Tension hoops, lugs, screws and shell seam remain inside the source drum.
    for(const z of [b.min[2]+.008,b.max[2]-.008]) {
      const pts=[];for(let j=0;j<=24;j++){const a=j/24*Math.PI*2;pts.push([b.center[0]+Math.cos(a)*b.size[0]*.498,b.center[1]+Math.sin(a)*b.size[1]*.498,z]);}stroke(blue,pts,.0022);
    }
    for(let j=0;j<8;j++) {
      const a=(j+.5)/8*Math.PI*2,x=b.center[0]+Math.cos(a)*b.size[0]*.498,y=b.center[1]+Math.sin(a)*b.size[1]*.498;
      rod(blue,[x,y,b.min[2]+.024],[x,y,b.max[2]-.019],.0027,6);
      disc(ivory,x,y,b.max[2]-.010,.0045,.003,'z',8);
    }
    // The logo sits on the same ivory drum membrane, clear of the player's hands.
    printQuad(print,[h.center[0],h.center[1]-.035,h.max[2]+.00025],h.size[0]*.43,h.size[1]*.18,[256,0,256,96]);
    const headRim=[];for(let j=0;j<=32;j++){const a=j/32*Math.PI*2;headRim.push([h.center[0]+Math.cos(a)*h.size[0]*.474,h.center[1]+Math.sin(a)*h.size[1]*.474,h.max[2]-.0003]);}stroke(ivory,headRim,.0012);
    const sticks=src.filter(c=>Math.abs(c.color[0]-.60383)<.001);
    for(const c of sticks){const sb=c.box;disc(mats[src.indexOf(c)],sb.center[0],sb.max[1]-.01,sb.min[2]+.006,.006,.005,'z',8);}
    // A stitched cap band is inset into the source cap, never taller or wider.
    const cap=src.find((c,i)=>i>40&&c.box.size[1]>.16&&c.box.center[1]>1.6&&roundKey(c.color)===roundKey(src[13].color));
    if(cap){const b=cap.box,pts=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*2;pts.push([b.center[0]+Math.cos(a)*b.size[0]*.44,b.center[1]-.019,b.center[2]+Math.sin(a)*b.size[2]*.44]);}stroke(seam,pts,.0016);}
  }
  if(kind==='flute') {
    const b=flute.c.box;
    fit(cylinder(blue,0,0,0,.014,b.size[0],{axis:'x',seg:12,bevel:.001,res:5,uv:.1}),b).sourceIndex=flute.i;
    // Headjoint, body and footjoint collars; mechanism and key cups keep the
    // exact low carrying pose / raised playing pose of the corresponding model.
    for(const t of [.035,.19,.76,.96]) {
      const x=b.min[0]+b.size[0]*t;
      const p=cylinder(blue,x,b.center[1],b.center[2],b.size[1]*.5,.005,{axis:'x',seg:10,res:5});
      p.box=bounds(p.positions);
    }
    rod(blue,[b.min[0]+b.size[0]*.22,b.center[1]+b.size[1]*.26,b.center[2]+b.size[2]*.3],[b.max[0]-.035,b.center[1]+b.size[1]*.26,b.center[2]+b.size[2]*.3],.0018,6);
    const keys=src.filter(c=>c.material===2&&c.box.center[1]<b.center[1]+.04&&c.box.center[1]>b.center[1]&&c.box.size[0]<.025&&c.box.size[0]>.014);
    for(const c of keys) {
      const kb=c.box;
      disc(blue,kb.center[0],kb.center[1]-.002,kb.center[2]-.003,kb.size[0]*.54,.002,'y',8);
      rod(blue,[kb.center[0],kb.center[1]-.003,b.center[2]+.002],[kb.center[0],kb.center[1]-.003,kb.center[2]],.0012,5);
    }
    const lipX=b.min[0]+b.size[0]*.12;
    roundedBox(blue,lipX,b.center[1]+.004,b.center[2]+b.size[2]*.37,.032,.011,.002,.001,SMALL);
    disc(navy,lipX,b.center[1]+.004,b.center[2]+b.size[2]*.43,.003,.001,'z',8);
    disc(navy,b.max[0]-.0005,b.center[1],b.center[2],b.size[1]*.27,.001,'x',10);
    // Original blue lapels and necktie receive one small ivory tie pin.
    const tie=src.find(c=>roundKey(c.color)===roundKey(src[blueIndex].color)&&c.box.size[1]>.15&&c.box.size[0]<.05);
    if(tie){const b=tie.box;roundedBox(ivory,b.center[0],b.center[1]+.015,b.max[2]+.001,.018,.003,.002,.0005,SMALL);}
  }
  if(kind==='choir') {
    const folder=src.map((c,i)=>({c,i})).find(({c,i})=>i>40&&c.box.size[0]>.3&&c.box.size[1]>.25&&c.box.center[2]>.1);
    const page=src.map((c,i)=>({c,i})).find(({c,i})=>i>folder.i&&c.box.size[0]>.25&&c.color[0]>.8);
    const b=folder.c.box,p=page.c.box;
    printQuad(print,[p.center[0],p.center[1],p.max[2]+.0006],p.size[0]*.96,p.size[1]*.98,[active?256:0,160,256,352]);
    // Page layers are inset into the existing ivory page block.
    for(let j=0;j<3;j++) {
      const y=p.min[1]+.003+j*.0035;
      rod(ivory,[p.min[0]+.008,y,p.max[2]+.001],[p.max[0]-.008,y,p.max[2]+.001],.00065,5);
    }
    // Cover edge banding, stitched spine and two small original-blue clips.
    rod(seam,[b.min[0]+.008,b.min[1]+.012,b.max[2]-.001],[b.min[0]+.008,b.max[1]-.012,b.max[2]-.001],.0016,6);
    for(const sx of [-1,1]) {
      roundedBox(mats[folder.i],b.center[0]+sx*b.size[0]*.43,b.min[1]+.018,b.max[2]-.001,.021,.021,.003,.003,SMALL);
      roundedBox(blue,p.center[0]+sx*p.size[0]*.31,p.max[1]-.008,p.max[2]+.001,.011,.014,.002,.001,SMALL);
    }
  }

  // Small added seams stay within the original envelope, including the back of
  // a stepped foot. Body surfaces themselves remain at their original bounds.
  for(const p of allParts())if(p.sourceIndex===undefined) {
    for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++)p.positions[i+k]=Math.max(original.box.min[k],Math.min(original.box.max[k],p.positions[i+k]));
    p.box=bounds(p.positions);
  }
  // Match the catalog exactly, including the source files' rounding at 0.1 mm.
  // Uniform coordinate changes here are <0.1% for these six originals.
  const whole=bounds(allParts().flatMap(p=>p.positions)), target={center:[0,row.h/2,0],size:[row.w,row.h,row.d]};
  const s=whole.size.map((v,k)=>target.size[k]/v);
  for(const p of allParts()) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-whole.center[k])*s[k]+target.center[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/s[k]));for(let k=0;k<3;k++)p.normals[i+k]=n[k];
    }
    p.box=bounds(p.positions);
  }
  const points=allParts().reduce((n,p)=>n+p.positions.length/3,0);
  if(points>6000)throw Error(`${row.short}: ${points} points exceeds 6000 (base ${basePoints}; by material ${JSON.stringify(materials.map((m,i)=>[m.name,allParts().filter(p=>p.material===i).reduce((n,p)=>n+p.positions.length/3,0)]))})`);
  return {materials,textures:await textures(),bake:{far:.055,strength:.15,rays:32}};
}
