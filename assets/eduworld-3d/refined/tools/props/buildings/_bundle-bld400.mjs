import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld400-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = c => [...c.map(v => v/255), 1];

// Measured original plans. All four have the same left-right slate gable,
// 1.80m walls, 180mm piles, 45mm balusters and 70mm stair handrails.
export function form(row) {
  const kind = Number(row.short.match(/water-(\d+)/)[1]) - 1;
  const bw = [3.6,3.85,4.5,4][kind], bd = [2.8,3.1,2.8,3][kind];
  const floor = [1.7,2.15,1.5,.65][kind], cx = kind === 3 ? row.entrance.x : 0;
  const cz = -row.d/2 + .045 + (bd+.4)/2;
  return { kind, bw, bd, floor, cx, cz, left:cx-bw/2, right:cx+bw/2,
    front:cz+bd/2, back:cz-bd/2, eave:floor+1.8, ridge:floor+2.65,
    porch:cz+bd/2+.9, steps:[10,12,9,4][kind] };
}

function face(material, vertices) {
  const a=vertices[1].map((v,k)=>v-vertices[0][k]), b=vertices[2].map((v,k)=>v-vertices[0][k]);
  let normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const len=Math.hypot(...normal); normal=normal.map(v=>v/len);
  const part={material,positions:vertices.flat(),normals:vertices.flatMap(()=>normal),uvs:vertices.flatMap(v=>[v[0],v[1]+v[2]]),indices:[],
    box:{min:[0,1,2].map(k=>Math.min(...vertices.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...vertices.map(v=>v[k])))}};
  for(let i=1;i<vertices.length-1;i++)part.indices.push(0,i,i+1);
  allParts().push(part); return part;
}

function local(x,y,z,angle,fn) {
  const start=allParts().length; fn();
  for(const p of allParts().slice(start))transform(p,{rotY:angle,move:[x,y,z]});
}

function atlas(mat,rect,x,y,z,w,h,facing='+z') {
  const p=decal(mat,x,y,z,w,h,facing),[u,v,rw,rh]=rect;
  p.uvs=p.uvs.map((n,i)=>(i%2?v+n*rh:u+n*rw)/256);
  return p;
}

function beam(mat,a,b,width,depth=width) {
  const v=b.map((n,k)=>n-a[k]),length=Math.hypot(...v);
  const p=box(mat,0,0,0,width,length,depth);
  transform(p,{rotX:Math.atan2(v[2],Math.hypot(v[0],v[1]))*180/Math.PI,
    rotZ:-Math.atan2(v[0],v[1])*180/Math.PI,move:a.map((n,k)=>(n+b[k])/2)});
  return p;
}

function roof(M,f,row) {
  const xl=f.left-.2,xr=f.right+.2,back=f.back-.2,front=f.front+.2,e=f.eave,r=f.ridge,z=f.cz;
  face(M.roof,[[xl,e,front],[xr,e,front],[xr,r,z],[xl,r,z]]);
  face(M.roof,[[xr,e,back],[xl,e,back],[xl,r,z],[xr,r,z]]);
  face(M.roof,[[xr,e-.1,front],[xl,e-.1,front],[xl,r-.1,z],[xr,r-.1,z]]);
  face(M.roof,[[xl,e-.1,back],[xr,e-.1,back],[xr,r-.1,z],[xl,r-.1,z]]);
  face(M.roof,[[xl,e,back],[xl,e-.1,back],[xl,e-.1,front],[xl,e,front],[xl,r,z]]);
  face(M.roof,[[xr,e,front],[xr,e-.1,front],[xr,e-.1,back],[xr,e,back],[xr,r,z]]);
  for(const zz of [back,front])box(M.roof,f.cx,e-.05,zz,f.bw+.4,.12,.09);
  cylinder(M.roof,f.cx,row.h-.05,z,.05,f.bw+.4,{axis:'x',seg:8,res:8});

  // A low flue stands on its flashing on the rear slope, below the original ridge.
  const vz=f.cz-.57, vy=e+.85*(1-.57/((f.bd+.4)/2));
  const flashing=box(M.roof,f.cx+.64,vy+.007,vz,.27,.025,.27);
  transform(flashing,{rotX:-Math.atan2(.85,(f.bd+.4)/2)*180/Math.PI,about:[f.cx+.64,vy,vz]});
  box(M.metal,f.cx+.64,vy+.105,vz,.16,.19,.16);
  box(M.roof,f.cx+.64,vy+.21,vz,.24,.04,.24);
  for(const x of [-.047,.047])box(M.dark,f.cx+.64+x,vy+.14,vz+.081,.018,.07,.006);
}

function piles(M,f) {
  for(const x of [f.cx-f.bw*.42,f.cx+f.bw*.42])for(const z of [f.cz-f.bd*.4,f.cz+f.bd*.4]) {
    box(M.post,x,f.floor/2,z,.18,f.floor,.18);
    box(M.metal,x,.12,z+.092,.13,.17,.008);
    for(const yy of [.07,.17])cylinder(M.brass,x,yy,z+.103,.017,.012,{axis:'z',seg:6,res:8});
    box(M.post,x,f.floor-.18,z,.205,.075,.205);
  }
  box(M.stone,f.cx,f.floor-.08,f.cz,f.bw+.15,.16,f.bd+.15);
  if(f.kind===1)for(const z of [f.cz-f.bd*.4,f.cz+f.bd*.4])for(const s of [-1,1]) {
    beam(M.post,[f.cx-s*f.bw*.42,.09,z],[f.cx+s*f.bw*.42,f.floor-.09,z],.09);
  }
  // The undercroft stays completely open, including on the braced variant.
}

function window(M,x,y,z,w,h,angle,scene) {
  local(x,y,z,angle,()=>{
    box(M.glass,0,0,.077,w-.13,h-.13,.036);
    for(const s of [-1,1]) {
      box(M.trim,s*(w/2-.0325),0,.03,.065,h,.075);
      box(M.trim,0,s*(h/2-.0325),.03,w-.13,.065,.075);
      box(M.curtain,s*(w/2-.105),.012,.101,.067,h-.15,.008);
    }
    // Small room vignettes read through the original flat, jade glazing.
    if(scene%3===0) {
      for(let i=0;i<3;i++)box([M.peach,M.mint,M.brass][i],-.14+i*.07,-h/2+.16,.109,.048,.17+i%2*.045,.012);
      box(M.wood,-.075,-h/2+.075,.109,.36,.027,.018);
    } else if(scene%3===1) {
      box(M.pot,.15,-h/2+.13,.11,.105,.115,.012);
      box(M.leaf,.15,-h/2+.24,.115,.018,.14,.012);
      for(const s of [-1,1]) {
        const p=box(M.leafLight,.15+s*.045,-h/2+.27,.117,.074,.045,.012);
        transform(p,{rotZ:s*32,about:[.15,-h/2+.24,.117]});
      }
    } else {
      roundedBox(M.peach,-.14,-h/2+.15,.11,.19,.16,.013,.025,soft);
      box(M.curtain,.14,-h/2+.16,.11,.115,.18,.013);
    }
    box(M.trim,0,0,.119,.035,h-.13,.024);
    box(M.trim,0,-.0475,.122,w-.13,.035,.024);
    box(M.trim,0,-h/2-.005,.09,w+.09,.07,.19);
  });
}

function windows(M,f) {
  for(const s of [-1,1])window(M,f.cx+s*f.bw*.28,f.floor+1.005,f.front,.77,.91,0,s+f.kind+2);
  for(const s of [-1,1])for(const p of [-1,1])window(M,f.cx+s*f.bw/2,f.floor+.965,f.cz+p*f.bd*.27,
    f.bd>2.9?.73:.69,.83,s*90,p+f.kind+3);
  for(const s of [-1,1])window(M,f.cx+s*f.bw*.25,f.floor+1.04,f.back,.73,.78,180,s+f.kind+3);
}

function veranda(M,f,row) {
  const width=f.bw+.35;
  for(let i=0;i<6;i++)box(M.wood,f.cx,f.floor-.06,f.front+(i+.5)*.15,width,.12,.145);
  for(const s of [-1,1]) {
    const start=f.cx+s*.475,end=f.cx+s*width/2,count=Math.ceil((width/2-.475)/.25);
    for(let i=0;i<=count;i++)box(M.wood,start+(end-start)*i/count,f.floor+.325,f.porch,.045,.65,.045);
    box(M.trim,(start+end)/2,f.floor+.6775,f.porch,Math.abs(end-start),.055,.065);
  }
  // The original treads and 70mm rails retain their rise and run.
  for(let i=0;i<f.steps;i++) {
    const zz=f.porch+.115+(f.steps-1-i)*.19,h=f.floor/f.steps+.015;
    box(M.stone,f.cx,i*f.floor/f.steps+h/2,zz,1,h,.215);
    box(M.trim,f.cx,(i+1)*f.floor/f.steps+.009,zz+.077,.96,.014,.033);
  }
  const foot=f.porch+f.steps*.19+.005;
  for(const s of [-1,1])beam(M.post,[f.cx+s*.5,f.floor+.65,f.porch+.025],[f.cx+s*.5,.65,foot],.07);
  // A small landing mat and a low veranda bench leave the full stair opening clear.
  box(M.door,f.cx,f.floor+.012,f.front+.32,.66,.024,.3);
  const bx=f.cx+f.bw*.285,bz=f.front+.32;
  for(const s of [-1,1])box(M.post,bx+s*.3,f.floor+.13,bz,.055,.26,.25);
  for(let i=0;i<3;i++)box(M.wood,bx,f.floor+.28,bz-.09+i*.085,.78,.045,.075);
  for(const s of [-1,1])box(M.post,bx+s*.3,f.floor+.37,bz-.12,.035,.19,.035);
  box(M.wood,bx,f.floor+.43,bz-.12,.78,.09,.035);
}

function entrance(M,f) {
  const x=f.cx,z=f.front;
  for(const s of [-1,1])box(M.trim,x+s*.405,f.floor+.735,z+.06,.07,1.47,.08);
  box(M.trim,x,f.floor+1.435,z+.06,.88,.07,.08);
  box(M.door,x,f.floor+.675,z+.125,.72,1.35,.06);
  for(const s of [-1,0,1])box(M.brass,x+s*.216,f.floor+.675,z+.164,.018,1.15,.012);
  box(M.brass,x+.235,f.floor+.68,z+.203,.025,.17,.035);
  for(const y of [.61,.75])box(M.brass,x+.235,f.floor+y,z+.178,.025,.025,.06);
  box(M.trim,x,f.floor+.018,z+.16,.74,.036,.2);
  for(const s of [-1,1])box(M.dark,x+s*.72,f.floor+1.585,z+.033,.065,.08,.066);
  roundedBox(M.door,x,f.floor+1.585,z+.095,2.1,.225,.065,.012,soft);
  // Crop the label margins, keeping the Korean glyphs close to square.
  atlas(M.sign,[4,f.kind*40+8,248,24],x,f.floor+1.585,z+.131,2.025,.2);
  // A little wall-supported weather hood sits below the standing wall sign.
  const hood=box(M.awning,x,f.floor+1.492,z+.225,1.02,.055,.36);
  transform(hood,{rotX:7,about:[x,f.floor+1.492,z+.225]});
  for(const s of [-1,1])beam(M.dark,[x+s*.43,f.floor+1.31,z+.025],[x+s*.43,f.floor+1.48,z+.36],.025);
  box(M.dark,x+.51,f.floor+1.25,z+.065,.105,.18,.13);
  box(M.lamp,x+.51,f.floor+1.25,z+.135,.072,.12,.016);
  box(M.dark,x+.51,f.floor+1.36,z+.09,.14,.035,.18);
  box(M.door,x-.53,f.floor+1.22,z+.028,.25,.145,.055);
  atlas(M.sign,[f.kind*64+2,162,60,28],x-.53,f.floor+1.22,z+.058,.23,.115);
  box(M.post,x-.53,f.floor+.7,z+.065,.25,.23,.13);
  box(M.dark,x-.53,f.floor+.735,z+.134,.19,.018,.008);
}

function plant(M,x,y,z,scale=1) {
  cylinder(M.pot,x,y+.105*scale,z,.11*scale,.21*scale,{seg:8,res:8});
  cylinder(M.pot,x,y+.205*scale,z,.123*scale,.033*scale,{seg:8,res:8});
  cylinder(M.soil,x,y+.212*scale,z,.098*scale,.009,{seg:8,res:8});
  for(const [dx,dy,dz] of [[-.055,.33,0],[.05,.38,.015],[0,.45,-.02]]) {
    box(M.leaf,x+dx*scale,y+(dy-.06)*scale,z+dz*scale,.018,.18*scale,.018);
    for(const s of [-1,1]) {
      const p=roundedBox(s>0?M.leaf:M.leafLight,x+(dx+s*.048)*scale,y+dy*scale,z+dz*scale,.115*scale,.048*scale,.065*scale,.015,soft);
      transform(p,{rotZ:s*25,about:[x+dx*scale,y+dy*scale,z+dz*scale]});
    }
  }
}

function services(M,f) {
  // All services fit beneath the original eaves and are physically wall-mounted.
  const px=f.right-.11,pz=f.front+.071;
  cylinder(M.pipe,px,f.floor+.86,pz,.026,1.65,{seg:8,res:8});
  for(const y of [.27,1.34])box(M.pipe,px,f.floor+y,f.front+.035,.09,.035,.09);
  box(M.pipe,px,f.eave-.09,pz,.085,.09,.09);
  box(M.pipe,px,f.floor+.045,pz+.035,.052,.06,.1);
  local(f.cx,f.floor+.37,f.back,180,()=>{
    for(const s of [-1,1])box(M.dark,s*.24,-.16,.08,.04,.16,.16);
    roundedBox(M.metal,0,0,.083,.64,.38,.166,.018,soft);
    cylinder(M.dark,-.15,0,.173,.123,.012,{axis:'z',seg:12,res:8});
    for(const y of [-.085,-.03,.025,.08])box(M.metal,-.15,y,.185,.23,.018,.012);
    for(const y of [-.08,-.025,.03,.085])box(M.dark,.17,y,.173,.18,.013,.01);
    box(M.pipe,.39,-.02,.042,.033,.28,.08);
  });
  for(const [i,x] of [-.33,.04].entries()) {
    const z=f.back+.36;
    roundedBox(i?M.mint:M.door,f.cx+x,.235,z,.29,.43,.3,.025,soft);
    roundedBox(M.dark,f.cx+x,.46,z,.32,.045,.33,.012,soft);
    box(M.dark,f.cx+x,.28,z+.154,.1,.025,.015);
    atlas(M.sign,[131,195,122,26],f.cx+x,.34,z+.158,.25,.066);
  }
  // A modest bicycle rack, without a floor pad, sits in the dry undercroft.
  const rx=f.left+.4,rz=f.cz;
  for(const z of [rz-.38,rz+.38])box(M.pipe,rx,.035,z,.56,.07,.045);
  for(const x of [rx-.2,rx,rx+.2]) {
    for(const z of [rz-.21,rz+.21])box(M.pipe,x,.205,z,.025,.36,.025);
    box(M.pipe,x,.39,rz,.025,.025,.445);
  }
  plant(M,f.left+.22,f.floor,f.front+.58,f.kind===2?1.03:.86);
  if(f.kind===2)plant(M,f.right-.21,f.floor,f.front+.59,.72);
  // Flood-depth marks on a pile make the climate adaptation legible.
  const mx=f.cx-f.bw*.42,mz=f.cz+f.bd*.4+.096,hh=Math.min(1.1,f.floor-.15);
  box(M.trim,mx,.12+hh/2,mz,.095,hh,.014);
  for(let i=0;i<6;i++)box(i%2?M.door:M.awning,mx+(i%2?.01:0),.17+i*(hh-.1)/5,mz+.009,i%2?.05:.075,.022,.008);
  box(M.post,f.cx-f.bw*.42,.48,f.cz+f.bd*.4+.1075,.34,.12,.035);
  atlas(M.sign,[2,195,122,26],f.cx-f.bw*.42,.48,f.cz+f.bd*.4+.128,.32,.085);
}

function torus(mat,x,y,z,r,tube,rotX=0,rotY=0) {
  const positions=[],normals=[],uvs=[],indices=[],seg=12,ring=5;
  for(let i=0;i<=seg;i++)for(let j=0;j<=ring;j++) {
    const a=i/seg*Math.PI*2,b=j/ring*Math.PI*2,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];
    positions.push((r+tube*Math.cos(b))*Math.cos(a),(r+tube*Math.cos(b))*Math.sin(a),tube*Math.sin(b));
    normals.push(...n);uvs.push(i/seg,j/ring);
  }
  for(let i=0;i<seg;i++)for(let j=0;j<ring;j++) {
    const k=i*(ring+1)+j;indices.push(k,k+ring+1,k+1,k+1,k+ring+1,k+ring+2);
  }
  const part={material:mat,positions,normals,uvs,indices,box:{min:[-r-tube,-r-tube,-tube],max:[r+tube,r+tube,tube]}};
  allParts().push(part);transform(part,{rotX,rotY,move:[x,y,z]});return part;
}

function dock(M,f,row) {
  const x=f.right+.4,z=f.front,d=4.8;
  for(let i=0;i<24;i++)box(M.wood,x,f.floor-.06,z-d/2+(i+.5)*d/24,1.1,.12,d/24-.006);
  const postX=f.right+.95;
  for(const zz of [f.front-2.2,f.front,f.front+2.1]) {
    box(M.post,postX,.5,zz,.13,1,.13);
    box(M.brass,postX,.94,zz,.136,.035,.136);
  }
  for(const [a,b] of [[f.front-2.2,f.front],[f.front,f.front+2.1]]) {
    const mid=(a+b)/2;
    beam(M.rope,[postX,.87,a],[postX,.78,mid],.025);
    beam(M.rope,[postX,.78,mid],[postX,.87,b],.025);
  }
  torus(M.pot,f.right-.22,f.floor+.3,f.front+.115,.15,.035);
  for(const [xx,yy] of [[0,.15],[0,-.15],[.15,0],[-.15,0]])box(M.trim,f.right-.22+xx,f.floor+.3+yy,f.front+.148,xx?.065:.05,xx?.05:.065,.022);
  box(M.dark,f.right-.22,f.floor+.49,f.front+.048,.07,.09,.1);
  torus(M.rope,x,f.floor+.024,f.front+1.7,.125,.015,90);
  box(M.metal,x,f.floor+.06,f.front+1.23,.18,.04,.065);
  box(M.metal,x,f.floor+.02,f.front+1.23,.06,.04,.075);
  box(M.door,x,f.floor+.29,f.front+2.15,.58,.16,.035);
  for(const s of [-1,1])box(M.post,x+s*.23,f.floor+.14,f.front+2.15,.035,.28,.035);
  atlas(M.sign,[130,227,124,26],x,f.floor+.29,f.front+2.17,.55,.115);
}

// Normalize the assembled envelope, not individual details. This removes the
// sub-centimetre discrepancy between rounded catalog data and rotated rails.
function exactEnvelope(row) {
  const ps=allParts(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of ps)for(let i=0;i<p.positions.length;i++) { const k=i%3;min[k]=Math.min(min[k],p.positions[i]);max[k]=Math.max(max[k],p.positions[i]); }
  const target=[row.w,row.h,row.d],scale=target.map((n,k)=>n/(max[k]-min[k]));
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  if(scale.some(v=>Math.abs(v-1)>.025))throw Error(`Unexpected envelope drift: ${scale.join(',')}`);
  for(const p of ps) {
    p.positions=p.positions.map((n,i)=>(n-center[i%3])*scale[i%3]);
    for(let i=0;i<p.normals.length;i+=3) {
      const n=p.normals.slice(i,i+3).map((v,k)=>v/scale[k]),l=Math.hypot(...n)||1;
      for(let k=0;k<3;k++)p.normals[i+k]=n[k]/l;
    }
    p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
  }
}

export default async function make(row) {
  const f=form(row),textures=await bundleTextures(),materials=[];
  const add=(name,color,texture)=>{materials.push({name,color,...(texture===undefined?{}:{texture})});return materials.length-1;};
  const M={
    wall:add('Warm cream plaster',[[.94,.86,.68,1],[.96,.885,.7,1],[.945,.87,.7,1],[.965,.89,.72,1]][f.kind]),
    trim:add('Ivory painted frames',[.98,.925,.79,1]),
    roof:add('Original smooth slate gable',[.12214,.17789,.20156,1]),
    post:add('Warm structural timber',[.314,.1356,.063,1]),
    wood:add('Oiled veranda and dock boards',[1,.88,.66,1],1),
    stone:add('Warm stone treads',[.66,.605,.49,1]),
    glass:add('Original clean jade glazing',[.3467,.62396,.55834,1]),
    door:add('Saturated front door',[[.095,.265,.215,1],[.075,.205,.265,1],[.13,.29,.21,1],[.08,.235,.29,1]][f.kind]),
    awning:add('Small weather hood',[[.14,.3,.25,1],[.13,.25,.29,1],[.16,.3,.23,1],[.12,.255,.29,1]][f.kind]),
    curtain:add('Soft linen curtains',rgba(P.ivory)),
    metal:add('Painted AC and pile brackets',rgba(P.steel)),
    pipe:add('Rainwater fittings',[.35,.41,.4,1]),
    dark:add('Dark hardware',[.085,.12,.13,1]),
    brass:add('Warm brass fittings',[.66,.44,.147,1]),
    pot:add('Terracotta planters and life ring',rgba(P.clay)),
    soil:add('Potting soil',[.17,.105,.055,1]),
    leaf:add('Healthy foliage',[.2,.4,.17,1]),
    leafLight:add('Young foliage',[.36,.52,.22,1]),
    mint:add('Seafoam household detail',rgba(P.mint)),
    peach:add('Warm household detail',rgba(P.peach)),
    lamp:add('Warm door lantern',rgba(P.butter)),
    rope:add('Dock rope',[.72,.56,.32,1]),
    sign:add('Shared Korean neighbourhood atlas',[1,1,1,1],0),
  };
  piles(M,f);
  box(M.wall,f.cx,f.floor+.9,f.cz,f.bw,1.8,f.bd);
  roof(M,f,row);windows(M,f);veranda(M,f,row);entrance(M,f);services(M,f);
  if(f.kind===3)dock(M,f,row);
  exactEnvelope(row);
  return {materials,textures,bake:{strength:.15}};
}
