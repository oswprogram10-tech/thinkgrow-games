// prp106 — award trophies and seasonal hanging decorations.
// Every entry below was read separately from its own original GLB. The source
// PBR factors are white; these are the source COLOR_0 values in linear RGB.
// Neutral reusable textures preserve those colours on the same physical parts.
import { allParts, roundedBox, cylinder, box, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { rb, mesh, sweep, torus, rod, lathe, star, starOutline, starBorder, screw, fit } from './_bundle-prp106-geometry.mjs';
import { textures, label } from './_bundle-prp106-textures.mjs';

const SOURCE={
  'seasonal-reward-trophy-003':{type:'cup',base:[0.034340,0.070360,0.124772],gold:[0.701102,0.467784,0.149960],face:[0.701102,0.467784,0.149960],cell:0},
  'seasonal-reward-trophy-001':{type:'award-star',base:[0.034340,0.070360,0.124772],gold:[0.701102,0.467784,0.149960],face:[0.896269,0.584078,0.109462],cell:1},
  'seasonal-reward-trophy-002':{type:'rings',base:[0.034340,0.070360,0.124772],gold:[0.701102,0.467784,0.149960],face:[0.701102,0.467784,0.149960],cell:2},
  'seasonal-reward-hangingdecor-003':{type:'hanging-star',face:[0.896269,0.584078,0.109462],cord:[1,0.938686,0.737910]},
  'seasonal-reward-hangingdecor-002':{type:'lantern',surface:[0.830770,0.376262,0.138432],wood:[0.584078,0.313989,0.124772],cord:[1,0.938686,0.737910]},
  'seasonal-reward-hangingdecor-001':{type:'balloon',surface:[0.799103,0.152926,0.116971],wood:[0.584078,0.313989,0.124772],cord:[1,0.938686,0.737910]},
};
const M={base:0,gold:1,face:2,wood:3,cord:4,surface:5,darkGold:6,lightGold:7,ink:8,print:9,fold:10,body:11};
const linear=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;};
const rgb=c=>c.map(linear);
const rgba=(c,k=1)=>c.map(v=>v*k).concat(1);

function materials(c) {
  const gold=c.gold||c.face||rgb(PALETTE.brass),face=c.face||gold,wood=c.wood||rgb(PALETTE.clay),surface=c.surface||face;
  return [
    {name:'Original navy plinth',color:rgba(c.base||rgb(PALETTE.navy)),texture:0},
    {name:'Original warm brushed gold',color:rgba(gold),texture:1},
    {name:'Original star gold',color:rgba(face),texture:1},
    {name:'Original warm tan wood',color:rgba(wood),texture:2},
    {name:'Original ivory cord',color:rgba(c.cord||rgb(PALETTE.ivory)),texture:3},
    {name:'Original paper or balloon colour',color:rgba(surface),texture:c.type==='lantern'?3:0},
    {name:'Engraved gold recess',color:rgba(gold,0.73),texture:1},
    {name:'Raised gold edging',color:rgba(face,1.035),texture:1},
    {name:'Recesses and screw slots',color:rgba(c.base||wood,0.55)},
    {name:'Shared Korean celebration print',texture:4},
    {name:'Paper fold or rubber seam',color:rgba(surface,0.9),texture:c.type==='lantern'?3:0},
    {name:'Original orange paper or coral rubber with integral ink',texture:5},
  ];
}

function plinth(c) {
  // Keep the full 40 × 32 cm navy block and its original 11 cm height.
  roundedBox(M.base,0,0.056,0,0.4,0.108,0.32,0.009,{seg:2,res:0.16,uv:0.4});
  rb(M.base,0,0.009,0,0.388,0.018,0.308,0.005);
  // Recessed bottom edge, non-slip pads, and a fine matching navy shoulder.
  for(const x of [-0.147,0.147])for(const z of [-0.108,0.108])rb(M.ink,x,0.003,z,0.045,0.006,0.04,0.002);
  rb(M.base,0,0.104,0,0.386,0.012,0.306,0.004);
  rb(M.gold,0,0.058,0.159,0.257,0.068,0.004,0.004);
  label(M.print,c.cell,0,0.058,0.1611,0.248,0.063);
  for(const x of [-0.118,0.118])screw(M.gold,M.ink,x,0.058,0.163,0.0028);
  label(M.print,3,0,0.056,-0.16015,0.2,0.048,'-z');
  // A mounting shoe, stem, lower ferrule, and three chased collar rings.
  cylinder(M.gold,0,0.117,0,0.057,0.02,{seg:20,bevel:0.003,res:10,uv:0.2});
  cylinder(M.gold,0,0.202,0,0.038,0.176,{seg:16,bevel:0.003,res:10,uv:0.2});
  for(const y of [0.133,0.145,0.267])torus(M.gold,0,y,0,0.038,0.002,{face:'up',n:16,sides:4});
  for(const x of [-0.038,0.038])screw(M.gold,M.darkGold,x,0.129,0.021,0.0025,'up');
}

function cup(c) {
  plinth(c);
  // A real open bowl: rolled lip, inner wall, softly curved foot and floor.
  lathe(M.gold,[[0,0.271],[0.105,0.271],[0.124,0.278],[0.133,0.295],[0.14,0.448],[0.14,0.463],[0.137,0.470],[0.13,0.470],[0.126,0.463],[0.126,0.449],[0.12,0.300],[0.105,0.288],[0,0.288]],{n:32,sector:4});
  torus(M.gold,0,0.458,0,0.1375,0.0025,{face:'up',n:32,sides:4});
  torus(M.darkGold,0,0.298,0,0.1315,0.001,{face:'up',n:32,sides:4});
  for(const side of [-1,1]) {
    const path=[[0.124,0.425],[0.211,0.425],[0.226,0.422],[0.232,0.412],[0.229,0.318],[0.224,0.300],[0.213,0.292],[0.128,0.303]].map(([x,y])=>[x*side,y,0]);
    sweep(M.gold,path,0.00931,{sides:8,chunk:3});
    for(const y of [0.307,0.423]) {
      cylinder(M.gold,side*0.132,y,0,0.018,0.016,{axis:'x',seg:12,bevel:0.002,res:10});
      screw(M.gold,M.darkGold,side*0.137,y,0.016,0.0025);
    }
  }
  // Chased laurel leaves and a small central medallion on the front of the cup.
  cylinder(M.gold,0,0.374,0.138,0.026,0.005,{axis:'z',seg:20,bevel:0.001,res:10});
  torus(M.darkGold,0,0.374,0.141,0.021,0.0012,{n:20,sides:4});
  star(M.lightGold,0,0.374,0.142,0.013,0.002,{bevel:0.0005});
  for(const side of [-1,1])for(let i=0;i<4;i++) {
    const y=0.342+i*0.014,x=side*(0.032+i*0.005),z=Math.sqrt(0.137**2-x*x)+0.001;
    const leaf=rb(M.gold,x,y,z,0.013,0.020,0.0025,0.001);
    transform(leaf,{rotZ:side*-32,about:[x,y,z]});
  }
  for(const side of [-1,1]) {
    const twig=Array.from({length:7},(_,i)=>{
      const x=side*(0.027+i*0.0045),y=0.332+i*0.010;
      return [x,y,Math.sqrt(0.137**2-x*x)+0.0015];
    });
    sweep(M.darkGold,twig,0.0008,{sides:4,chunk:3});
  }
}

function awardStar(c) {
  plinth(c);
  // The source has a small central gap below the star's inward notch. A narrow
  // gold mounting tenon connects it to the original stem without moving either.
  cylinder(M.gold,0,0.316,-0.002,0.014,0.094,{seg:12,bevel:0.002,res:10,uv:0.2});
  torus(M.gold,0,0.279,0,0.030,0.002,{face:'up',n:16,sides:4});
  star(M.face,0,0.43,0,0.19,0.035,{bevel:0.0035});
  for(const side of [-1,1]) {
    starBorder(M.darkGold,0,0.43,side*0.018,0.171,0.0018);
    // Raised compass rose expresses the original exploration award.
    cylinder(M.face,0,0.43,side*0.019,0.030,0.004,{axis:'z',seg:20,bevel:0.001,res:10});
    torus(M.darkGold,0,0.43,side*0.0215,0.025,0.001,{n:20,sides:4});
    const needle=rb(M.lightGold,0,0.43,side*0.023,0.004,0.040,0.002,0.001);
    transform(needle,{rotZ:-25,about:[0,0.43,side*0.023]});
    cylinder(M.darkGold,0,0.43,side*0.0242,0.003,0.001,{axis:'z',seg:8,res:10});
    for(const [x,y] of starOutline(0.149,0.45,0,0.43).filter((_,i)=>i%2===0))
      cylinder(M.lightGold,x,y,side*0.0185,0.0031,0.0015,{axis:'z',seg:8,res:10});
  }
}

function rings(c) {
  plinth(c);
  for(const side of [-1,1]) {
    const x=side*0.0798,weave=-side*0.034;
    // Alternate front/back at the two crossings while keeping the source's
    // paired upright, overlapping ring arrangement.
    torus(M.gold,x,0.43,0,0.12,0.0217,{n:40,sides:8,weave});
    const chasing=Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2;return[x+0.124*Math.cos(a),0.43+0.124*Math.sin(a),0.0206+weave*Math.sin(a)];});
    sweep(M.darkGold,chasing,0.0008,{closed:true,sides:4});
    for(let i=0;i<5;i++) {
      const a=(side<0?2.15:0.38)+i*0.095,r=0.12;
      const px=x+r*Math.cos(a),py=0.43+r*Math.sin(a),pz=0.0218+weave*Math.sin(a);
      const mark=box(M.darkGold,px,py,pz,0.0015,0.014,0.0007);
      transform(mark,{rotZ:a*180/Math.PI-90,about:[px,py,pz]});
    }
  }
  cylinder(M.gold,0,0.285,0,0.046,0.013,{seg:16,bevel:0.002,res:10});
}

function twistedCord(points,r=0.0055) {
  sweep(M.cord,points,r,{sides:8,chunk:5});
  // Close, same-ivory winding reads as cotton twist, rather than a dark stripe.
  const winding=[];
  for(let j=0;j<points.length-1;j++) {
    const a=points[j],b=points[j+1],len=Math.hypot(...b.map((v,k)=>v-a[k])),steps=Math.max(2,Math.ceil(len/0.008));
    for(let i=0;i<steps;i++) {
      const t=i/steps,angle=(j+t)*Math.PI*12;
      winding.push([a[0]+(b[0]-a[0])*t+r*Math.cos(angle),a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+r*Math.sin(angle)]);
    }
  }
  winding.push(points.at(-1));
  sweep(M.cord,winding,r*0.22,{sides:4,chunk:8});
}

function hangingStar(row) {
  const r=row.w/(2*Math.sin(Math.PI*2/5)),cy=r*Math.cos(Math.PI/5);
  star(M.face,0,cy,0,r,0.061,{bevel:0.004});
  for(const side of [-1,1]) {
    starBorder(M.darkGold,0,cy,side*0.031,r*0.89,0.0018);
    star(M.lightGold,0,cy,side*0.032,r*0.32,0.004,{bevel:0.0013});
    for(const [x,y] of starOutline(r*0.75,0.45,0,cy).filter((_,i)=>i%2===0))
      cylinder(M.lightGold,x,y,side*0.032,0.0033,0.002,{axis:'z',seg:8,res:10});
    // Tiny stamped rays around the central raised star.
    for(let i=0;i<5;i++) {
      const a=Math.PI/2+i*Math.PI*2/5,x=Math.cos(a)*0.087,y=cy+Math.sin(a)*0.087;
      const ray=rb(M.darkGold,x,y,side*0.0315,0.0015,0.013,0.0007,0.0003);
      transform(ray,{rotZ:a*180/Math.PI-90,about:[x,y,side*0.0315]});
    }
  }
  // Reinforced hanging eye, cotton knot and a cord of the original length.
  const eyeY=cy+r-0.024;
  cylinder(M.darkGold,0,eyeY,0.0315,0.009,0.002,{axis:'z',seg:12,res:10});
  torus(M.face,0,eyeY,0.033,0.0085,0.002,{n:16,sides:6});
  twistedCord([[0,eyeY,0],[0,eyeY+0.045,0],[0,row.h,0]],0.0055);
  torus(M.cord,0,eyeY+0.016,0,0.007,0.002,{face:'up',n:12,sides:4});
}

function lantern(row) {
  // The original orange cylinder, with fine accordion pleats in the paper.
  const profile=[];
  for(let i=0;i<=40;i++)profile.push([0.199+(i%2?0.0012:-0.0012),0.025+0.45*i/40]);
  const paper=lathe(M.body,profile,{n:32,sector:4,uv:0.25});
  for(const p of paper)for(let i=0;i<p.uvs.length;i+=2) {
    const y=p.positions[i/2*3+1];p.uvs[i]=0.5-p.uvs[i];p.uvs[i+1]=0.004+(0.475-y)/0.45*0.492;
  }
  for(const y of [0.025,0.475]) {
    cylinder(M.wood,0,y,0,0.22,0.05,{seg:32,bevel:0.005,res:10,uv:0.22});
    torus(M.wood,0,y+(y<0.1?0.017:-0.017),0,0.215,0.0022,{face:'up',n:32,sides:4});
  }
  // Narrow longitudinal folds and a doubled glued seam at the back.
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,x=0.2001*Math.cos(a),z=0.2001*Math.sin(a);
    rod(M.fold,[x,0.052,z],[x,0.448,z],0.0011,5);
  }
  rb(M.surface,0,0.25,-0.201,0.006,0.395,0.0018,0.0007);
  for(const side of [-1,1]) {
    const a=[side*0.14,0.49,0];
    const rail=rb(M.wood,side*0.07,0.5825,0,0.018,Math.hypot(0.14,0.185),0.024,0.003);
    transform(rail,{rotZ:side*Math.atan2(0.14,0.185)*180/Math.PI,about:[side*0.07,0.5825,0]});
    cylinder(M.wood,a[0],a[1],0.013,0.011,0.004,{axis:'z',seg:10,res:10});
    screw(M.wood,M.ink,a[0],a[1],0.016,0.003);
  }
  torus(M.wood,0,0.672,0,0.013,0.004,{n:16,sides:6});
  twistedCord([[0,0.671,0],[0,0.712,0],[0,row.h,0]],0.0055);
  torus(M.cord,0,0.697,0,0.007,0.002,{n:12,sides:4,face:'up'});
  // Small retaining pegs visible on the wooden rims, front and rear.
  for(const y of [0.025,0.475])for(const side of [-1,1])
    cylinder(M.wood,0,y,side*0.2195,0.004,0.002,{axis:'z',seg:8,res:10});
}

function balloon(row) {
  const cy=0.9513,ry=0.29,rx=row.w/2,rz=row.d/2;
  // Smooth the original ellipsoid without changing its vertical arrangement.
  const P=[],N=[],U=[],I=[],cols=32,rows=20;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
    const a=i/cols*Math.PI*2,t=j/rows*Math.PI,s=Math.sin(t),c=Math.cos(t),x=rx*s*Math.cos(a),y=cy-ry*c,z=rz*s*Math.sin(a);
    P.push(x,y,z);const n=[x/(rx*rx),(y-cy)/(ry*ry),z/(rz*rz)],l=Math.hypot(...n);N.push(...n.map(v=>v/l));U.push(0.5-i/cols,0.504+(1-j/rows)*0.492);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;I.push(a,b,a+1,a+1,b,b+1);}
  mesh(M.body,P,N,U,I);
  lathe(M.surface,[[0.025,0.6313],[0.027,0.6343],[0.023,0.6403],[0.011,0.6513],[0.009,0.662],[0.018,0.676]],{n:20,sector:5});
  torus(M.surface,0,0.633,0,0.025,0.002,{face:'up',n:20,sides:5});
  const knot=rb(M.surface,0,0.659,0,0.029,0.014,0.023,0.005);
  transform(knot,{rotZ:24,about:[0,0.659,0]});
  const seam=Array.from({length:64},(_,i)=>{const a=i/64*Math.PI*2;return[rx*Math.cos(a),cy+ry*Math.sin(a),0];});
  sweep(M.fold,seam,0.0007,{closed:true,sides:4,chunk:4});
  // Preserve the original ivory string's characteristic bend to the right.
  twistedCord([[0,0.045,0],[0.015,0.13,0],[0.044,0.3013,0],[0.032,0.42,0],[0,0.6505,0]],0.0055);
  rb(M.wood,0,0.02,0,0.07,0.04,0.07,0.003);
  cylinder(M.ink,0,0.0403,0,0.009,0.001,{seg:12,res:10});
  torus(M.wood,0,0.041,0,0.0105,0.002,{face:'up',n:16,sides:4});
  for(const y of [0.045,0.049])torus(M.cord,0,y,0,0.007,0.002,{face:'up',n:12,sides:4});
  // A tied tail lies on the weight, instead of ending abruptly in its surface.
  sweep(M.cord,[[0,0.05,0],[0.012,0.049,0.005],[0.021,0.042,0.010]],0.0022,{sides:5,chunk:2});
}

export default async function make(row) {
  const c=SOURCE[row.short];if(!c)throw Error(`prp106: unsupported asset ${row.short}`);
  if(c.type==='cup')cup(c);
  else if(c.type==='award-star')awardStar(c);
  else if(c.type==='rings')rings(c);
  else if(c.type==='hanging-star')hangingStar(row);
  else if(c.type==='lantern')lantern(row);
  else balloon(row);
  fit(row);
  const points=allParts().reduce((n,p)=>n+p.positions.length/3,0);
  if(points>6000)throw Error(`prp106 point budget: ${row.short} has ${points}`);
  return {materials:materials(c),textures:await textures(),bake:{strength:0.25,far:0.16}};
}
