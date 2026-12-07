import { roundedBox, box, decal, cylinder, transform, allParts } from '../../kit.mjs';
import { surfaces } from './_bundle-prp139-textures.mjs';

const WOOD=0, IVORY=1, FRAME=2, LABEL=3, PRINT=4, PAPER=5, RUBBER=6, STEEL=7, SAGE=8, CLAY=9, TWINE=10;
const simple={seg:1,res:10,uv:0.7};
const rb=(m,x,y,z,w,h,d,r=0.003,opts={})=>roundedBox(m,x,y,z,w,h,d,r,{...simple,...opts});

function image(m,x,y,z,w,h,facing,rect) {
  const p=decal(m,x,y,z,w,h,facing);
  const [u,v,tw,th]=rect;
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(u+1+p.uvs[i]*(tw-2))/512;p.uvs[i+1]=(v+1+p.uvs[i+1]*(th-2))/512;}
  return p;
}
function badge(tile,x,y,z,w,h,facing='+z') {
  return image(LABEL,x,y,z,w,h,facing,[(tile%4)*128,Math.floor(tile/4)*64,128,64]);
}
function screw(x,y,z,facing='+z',r=0.004) {
  const axis=facing==='up'?'y':facing.includes('x')?'x':'z';
  cylinder(STEEL,x,y,z,r,0.0018,{axis,seg:6,res:10});
  if(axis==='z')box(RUBBER,x,y,z+(facing==='-z'?-0.001:0.001),r*1.1,0.0009,0.0004);
  else if(axis==='x')box(RUBBER,x+(facing==='-x'?-0.001:0.001),y,z,0.0004,0.0009,r*1.1);
}

// Lightweight six-sided, gently curved cord. The original posts remain in place.
function cord(points,r=0.0016,material=RUBBER) {
  const P=[],N=[],U=[],I=[];
  for(let j=0;j<points.length;j++){
    const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)],t=b.map((v,k)=>v-a[k]);
    const len=Math.hypot(...t);for(let k=0;k<3;k++)t[k]/=len;
    let u=[-t[2],0,t[0]],ul=Math.hypot(...u);if(ul<0.001){u=[1,0,0];ul=1;}u=u.map(v=>v/ul);
    const v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];
    for(let k=0;k<6;k++){const a=k*Math.PI/3,n=u.map((c,q)=>c*Math.cos(a)+v[q]*Math.sin(a));P.push(...n.map((c,q)=>points[j][q]+c*r));N.push(...n);U.push(k/6,j/(points.length-1));}
    if(j)for(let k=0;k<6;k++){const a=(j-1)*6+k,b=(j-1)*6+(k+1)%6,c=j*6+(k+1)%6,d=j*6+k;I.push(a,b,c,a,c,d);}
  }
  const part={material,positions:P,normals:N,uvs:U,indices:I,box:{min:[0,1,2].map(k=>Math.min(...P.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...P.filter((_,i)=>i%3===k)))}};
  allParts().push(part);
  return part;
}

function pen(x,z,H,width,depth) {
  // Brown rectangular upright and its full 18 cm height follow the source.
  rb(WOOD,x,H-0.09,z,width,0.18,depth,0.004);
  rb(WOOD,x,0.945,z,width+0.031,0.01,depth+0.025,0.004);
  rb(RUBBER,x,H-0.006,z,width*0.65,0.008,depth*0.72,0.002);
  rb(STEEL,x+width*0.23,H-0.04,z+depth/2+0.001,0.004,0.046,0.003,0.001);
  rb(STEEL,x,H-0.12,z+depth/2+0.001,width*0.8,0.005,0.002,0.0008);
  cord([[x+0.01,0.967,z+depth/2],[x+0.04,0.964,z+0.055],[x+0.078,0.951,z+0.085],[x+0.10,0.943,z+0.12],[x+0.11,0.943,z+0.16],[x+0.09,0.944,z+0.18]]);
}

function form(x,z,scale=1,turn=0) {
  const w=0.185*scale,d=0.258*scale,y=0.945;
  const parts=[rb(PAPER,x,y,z,w,0.008,d,0.002)];
  parts.push(image(PRINT,x,y+0.0045,z,w-0.006,d-0.006,'up',[0,0,256,320]));
  parts.push(box(IVORY,x,y-0.001,z+d/2+0.0002,w*0.96,0.001,0.0006));
  const cx=x-w*0.28,cz=z-d*0.34,cy=y+0.0059;
  parts.push(cord([[cx,cy,cz+0.009],[cx,cy,cz-0.009],[cx+0.003,cy,cz-0.013],[cx+0.008,cy,cz-0.013],[cx+0.011,cy,cz-0.009],[cx+0.011,cy,cz+0.011],[cx+0.007,cy,cz+0.014],[cx+0.004,cy,cz+0.010],[cx+0.004,cy,cz-0.006]],0.001,STEEL));
  if(turn)for(const p of parts)transform(p,{rotY:turn,about:[x,y,z]});
}

function writingCounter(row) {
  const {w:W,d:D,h:H,short}=row,v=Number(short.match(/counter-(\d+)/)[1]);
  // All original work surfaces are at .94; posts determine the 1.11 m height.
  rb(IVORY,0,0.91,0,W,0.06,D,0.018,{seg:2,res:0.6,uv:0.8});
  // Fine laminate edge seam, in the same ivory rather than exposed timber.
  rb(IVORY,0,0.886,0,W-0.012,0.006,D-0.012,0.003);
  let lx,lz,postXs,postW,postD,postZ;
  if(v===3){
    lx=0.8586;lz=0.18;
    for(const sx of [-1,1]){
      rb(FRAME,sx*lx,0.4475,0,0.0583,0.865,0.4074,0.006,{res:0.7});
      rb(RUBBER,sx*lx,0.0075,0,0.0583,0.015,0.3914,0.003);
      for(const z of [-0.13,0.13])for(const y of [0.81,0.15])screw(sx*(lx+0.0304),y,z,sx>0?'+x':'-x');
    }
    rb(FRAME,0,0.5984,-0.1843,1.7384,0.065,0.0388,0.005);
    postXs=[-0.583,-0.212,0.159,0.53];postW=0.0265;postD=0.0388;postZ=-0.2037;
  }else{
    lx=v===1?0.73:0.7392;lz=v===1?0.18:0.1785;
    const tw=v===1?0.045:0.0432,td=v===1?0.045:0.04725;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*lx,z=sz*lz;
      rb(FRAME,x,0.449,z,tw,0.862,td,0.005,{res:0.7});
      rb(RUBBER,x,0.009,z,tw,0.018,td,0.003);
      rb(FRAME,x,0.855,z,tw+0.021,0.018,td+0.021,0.003);
      screw(x,0.837,z+td/2+0.001,'+z');
    }
    if(v===2){
      for(const sx of [-1,1])rb(FRAME,sx*lx,0.13,0,0.0432,0.035,0.42,0.004);
      rb(FRAME,0,0.5984,-0.17325,1.4784,0.055,0.042,0.005);
      for(const sx of [-1,1])screw(sx*(lx-0.026),0.5984,-0.1508,'+z');
    }
    postXs=v===1?[-0.55,-0.2]:[-0.528,-0.192,0.144];postW=v===1?0.025:0.024;postD=v===1?0.04:0.042;postZ=v===1?-0.21:-0.2205;
  }
  for(const x of postXs)pen(x,postZ,H,postW,postD);
  // Low stationery and writing sheets leave the original open counter silhouette.
  form(-W*0.23,0.035,0.91,-3);
  form(W*0.08,0.039,0.91,2);
  if(v===3)form(W*0.31,0.035,0.88,-2);
  const tx=W/2-0.19;
  rb(IVORY,tx,0.949,0,0.245,0.018,0.29,0.006);
  rb(PAPER,tx,0.960,0.004,0.215,0.012,0.251,0.002);
  image(PRINT,tx,0.9665,0.004,0.209,0.245,'up',[0,0,256,320]);
  for(const sx of [-1,1])rb(IVORY,tx+sx*0.118,0.967,0,0.009,0.037,0.29,0.003);
  rb(IVORY,tx,0.967,-0.1405,0.245,0.037,0.009,0.003);
  rb(IVORY,tx,0.950,-0.166,0.142,0.018,0.046,0.004);
  rb(IVORY,tx,1.005,-0.166,0.132,0.100,0.008,0.003);
  image(PRINT,tx,1.005,-0.1617,0.124,0.093,'+z',[0,320,256,192]);
  box(IVORY,0,0.912,D/2+0.0004,0.204,0.042,0.0016);
  badge(1,0,0.912,D/2+0.0013,0.20,0.039);
  for(const sx of [-1,1]){
    rb(FRAME,sx*lx,0.874,0,0.115,0.012,0.16,0.003);
    screw(sx*lx,0.878,0.057,'up',0.0045);
  }
}

function mailPacket(x,y,z,w,d,kind,index) {
  // Paper packets use planar sheet geometry; large furniture edges stay rounded.
  box(PAPER,x,y+0.012,z,w,0.024,d);
  for(const dy of [0.006,0.015])box(IVORY,x,y+dy,z+d/2+0.0004,w*0.96,0.001,0.0007);
  image(PRINT,x,y+0.0246,z,w-0.004,d-0.004,'up',[256,kind?160:0,256,160]);
  if(index%3===0){
    box(TWINE,x,y+0.0255,z,0.006,0.002,d);
    box(TWINE,x,y+0.0255,z,w,0.002,0.006);
  }
}

function uprightLetter(x,y,z,w,index) {
  const h=w*0.64;
  const p=box(PAPER,x,y+h/2,z,w,h,0.004);
  const face=image(PRINT,x,y+h/2,z+0.0023,w-0.002,h-0.002,'+z',[256,index%2?160:0,256,160]);
  for(const part of [p,face])transform(part,{rotX:-6,rotZ:index%2?3:-3,about:[x,y,z]});
}

function mailSorter({w:W,d:D,h:H,short}) {
  const v=Number(short.match(/sorter-(\d+)/)[1]),cols=v===1?4:v===2?5:6;
  const t=0.045*W/1.35,bt=0.045*D/0.35,step=(H-0.045)/5,cw=W/cols;
  // Recess wood by 1 mm at the ends of the ivory shelves, preserving the
  // original visible ivory bands on both sides and the back without z-fighting.
  for(const sx of [-1,1])rb(WOOD,sx*(W/2-t/2-0.0005),H/2,0,t-0.001,H,D,0.004,{uv:0.8});
  rb(WOOD,0,H/2,-D/2+bt/2+0.0015,W-0.002,H,bt-0.003,0.003,{res:0.8,uv:0.8});
  for(let c=1;c<cols;c++)rb(WOOD,-W/2+c*cw,H/2,0,t,H,D,0.003,{uv:0.8});
  for(let r=0;r<=5;r++)rb(IVORY,0,0.0225+r*step,0,W,0.045,D,0.004,{uv:0.8});
  let n=0;
  for(let r=0;r<5;r++)for(let c=0;c<cols;c++){
    const x=-W/2+(c+0.5)*cw,y=0.045+r*step,clear=cw-t-0.018;
    const number=(4-r)*cols+c+1;
    badge(number+1,x,0.0225+r*step,D/2+0.0007,Math.min(0.112,clear*0.66),0.026);
    if((r*cols+c)%4!==2){
      const pw=Math.min(0.22,clear*0.88),pd=D*0.59,z=0.018+(c%2)*0.009;
      mailPacket(x+(c%2?0.007:-0.005),y,z,pw,pd,(c+r)%2,n++);
      if((r+c)%3===0)mailPacket(x-0.005,y+0.026,z-0.007,pw*0.94,pd*0.96,0,n++);
      if((r*cols+c)%4===1)uprightLetter(x-0.004,y+0.026,-D*0.14,pw*0.94,c+r);
    }else if((r+c)%2===0){
      // A modest folder remains in its compartment; no doors or changed layout.
      rb((c+r)%3?SAGE:CLAY,x,y+0.034,0.012,clear*0.8,0.068,D*0.62,0.003);
      box(PAPER,x,y+0.035,D*0.323,clear*0.72,0.042,0.003);
      badge(number+1,x,y+0.035,D*0.323+0.0018,0.065,0.024);
    }
  }
  // Brass-coloured number plates, inset shelf fixings, back join lines and a service label.
  for(const sx of [-1,1])for(const y of [0.10,0.603,1.185,1.41])screw(sx*(W/2-t/2),y,D/2+0.001,'+z',0.0045);
  for(let r=1;r<5;r++){
    box(WOOD,0,0.0225+r*step,-D/2-0.0001,W-0.02,0.002,0.0005);
  }
  image(PRINT,0,H*0.29,-D/2-0.0002,0.14,0.105,'-z',[256,320,256,192]);
  for(const sx of [-1,1]){
    box(STEEL,sx*(W/2-0.065),H-0.054,-D/2+0.0014,0.024,0.074,0.0018);
    screw(sx*(W/2-0.065),H-0.040,-D/2+0.0003,'-z',0.004);
  }
  badge(0,0,H-0.0225,D/2+0.0007,0.172,0.031);
}

function exactCatalogBounds({w,d,h}) {
  const parts=allParts(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of parts)for(let i=0;i<p.positions.length;i++){
    const k=i%3;lo[k]=Math.min(lo[k],p.positions[i]);hi[k]=Math.max(hi[k],p.positions[i]);
  }
  const target=[w,h,d],origin=[-w/2,0,-d/2],scale=target.map((v,k)=>v/(hi[k]-lo[k]));
  // Accommodate sub-millimetre labels and fixings inside the catalog envelope.
  for(const p of parts){
    for(let i=0;i<p.positions.length;i++)p.positions[i]=(p.positions[i]-lo[i%3])*scale[i%3]+origin[i%3];
    for(let i=0;i<p.normals.length;i+=3){const n=p.normals.slice(i,i+3).map((v,k)=>v/scale[k]),l=Math.hypot(...n)||1;for(let k=0;k<3;k++)p.normals[i+k]=n[k]/l;}
    p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
  }
}

export default async function make(row) {
  const finish=await surfaces(row.short);
  if(row.short.includes('writing-counter'))writingCounter(row);else mailSorter(row);
  exactCatalogBounds(row);
  return {...finish,bake:{strength:0.33,far:0.22}};
}
