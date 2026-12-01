// Wetland family: solid, softly folded leaves and flowers; no alpha cards.
// All twelve species have independent seeds, silhouettes, and palette-derived colours.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (base, factors) => base.map((v, i) => v * (Array.isArray(factors) ? factors[i] : factors) / 255).concat(1);
const mix = (a, b, t) => a.map((v, i) => v * (1-t) + b[i] * t);
const hash = text => { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
function random(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; }

const SPECIES = {
  'hippuris-vulgaris': { kind: 'whorls', green: [.34,.65,.30], phase: .38 },
  'acorus-gramineus': { kind: 'swords', green: [.40,.65,.25], phase: 1.51, narrow: true },
  'acorus-calamus': { kind: 'swords', green: [.29,.54,.28], phase: 2.16 },
  'iris-pseudacorus': { kind: 'iris', green: [.34,.58,.23], phase: .21, flower: tint(PALETTE.butter, [1,.88,.17]), petal: .170, fall: .94, drop: .086 },
  'iris-laevigata': { kind: 'iris', green: [.27,.56,.32], phase: 1.13, flower: tint(PALETTE.sky, [.21,.29,.94]), petal: .163, fall: 1.06, drop: .060 },
  'iris-virginica': { kind: 'iris', green: [.33,.53,.29], phase: 2.34, flower: tint(PALETTE.lilac, [.49,.24,.86]), petal: .148, fall: .84, drop: .103 },
  'iris-versicolor': { kind: 'iris', green: [.31,.57,.24], phase: 3.12, flower: tint(PALETTE.sky, [.31,.36,.85]), petal: .164, fall: .98, drop: .077 },
  'butomus-umbellatus': { kind: 'umbels', green: [.37,.57,.26], phase: .83, flower: tint(PALETTE.blush, [1,.40,.62]) },
  'monochoria-korsakowii': { kind: 'broad', green: [.24,.61,.28], phase: 1.90, flower: tint(PALETTE.lilac, [.50,.35,.98]), heart: true },
  'monochoria-vaginalis': { kind: 'broad', green: [.38,.59,.22], phase: 2.69, flower: tint(PALETTE.lilac, [.65,.33,.88]) },
  'pontederia-cordata': { kind: 'spikes', green: [.25,.55,.28], phase: .54, flower: tint(PALETTE.lilac, [.56,.36,.90]), heart: true },
  'pontederia-lancifolia': { kind: 'spikes', green: [.30,.59,.23], phase: 2.48, flower: tint(PALETTE.lilac, [.46,.34,.96]) },
};

function bounds(P) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0; i<P.length; i+=3) for (let k=0; k<3; k++) { min[k]=Math.min(min[k],P[i+k]); max[k]=Math.max(max[k],P[i+k]); }
  return { min, max };
}

function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i=0; i<indices.length; i+=3) {
    const [a,b,c] = indices.slice(i,i+3).map(v => v*3);
    const n = cross(sub(positions.slice(b,b+3),positions.slice(a,a+3)), sub(positions.slice(c,c+3),positions.slice(a,a+3)));
    for (const v of [a,b,c]) for (let k=0;k<3;k++) normals[v+k] += n[k];
  }
  for (let i=0; i<normals.length; i+=3) normals.splice(i,3,...unit(normals.slice(i,i+3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A closed four-sided section: left edge, raised midrib, right edge, underside.
// Unlike a card, the leaf has real thickness and reads from either side.
function ribbon(mat, center, width, profile, { steps=6, thickness=.035, fold=.11, heart=false }={}) {
  const P=[],U=[],I=[], section=[[-1,0],[0,1],[1,0],[0,-1]];
  for(let j=0;j<=steps;j++) {
    const t=j/steps, c=center(t), tangent=unit(sub(center(Math.min(1,t+.001)),center(Math.max(0,t-.001))));
    let side=unit(cross(tangent,[0,1,0]));
    if(Math.hypot(side[0],side[2])<.1) side=[1,0,0];
    const up=unit(cross(side,tangent)), w=width*Math.max(.004,profile(t));
    for(const [s,n] of section) {
      const bulge=(n>0?fold:thickness)*w;
      const notch=heart ? mul(tangent,-Math.abs(s)*width*.40*Math.pow(1-t,3)) : [0,0,0];
      P.push(...add(c,add(notch,add(mul(side,s*w*.5),mul(up,n*bulge)))));
      U.push((s+1)*.5,t);
    }
  }
  for(let j=0;j<steps;j++) for(let k=0;k<4;k++) {
    const a=j*4+k,b=j*4+(k+1)%4,c=b+4,d=a+4;
    I.push(a,b,c,a,c,d);
  }
  const a=P.length/3; P.push(...center(0),...center(1)); U.push(.5,0,.5,1);
  for(let k=0;k<4;k++) { I.push(a,(k+1)%4,k); I.push(a+1,steps*4+k,steps*4+(k+1)%4); }
  return mesh(mat,P,I,U);
}

function tube(mat, from, to, r0, r1=r0*.65, sides=5, segments=2, bow=[0,0,0]) {
  const P=[],U=[],I=[], axis=unit(sub(to,from)), side=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])), up=unit(cross(axis,side));
  for(let j=0;j<=segments;j++) {
    const t=j/segments, c=add(add(from,mul(sub(to,from),t)),mul(bow,Math.sin(Math.PI*t)));
    const r=r0*(1-t)+r1*t;
    for(let k=0;k<sides;k++) { const a=TAU*k/sides; P.push(...add(c,add(mul(side,r*Math.cos(a)),mul(up,r*Math.sin(a))))); U.push(k/sides,t); }
  }
  for(let j=0;j<segments;j++) for(let k=0;k<sides;k++) {
    const a=j*sides+k,b=j*sides+(k+1)%sides,c=b+sides,d=a+sides;
    I.push(a,b,c,a,c,d);
  }
  const n=P.length/3; P.push(...from,...to); U.push(.5,0,.5,1);
  for(let k=0;k<sides;k++) { I.push(n,(k+1)%sides,k); I.push(n+1,segments*sides+k,segments*sides+(k+1)%sides); }
  return mesh(mat,P,I,U);
}

function oval(mat, c, radii, sides=6, rings=3) {
  const P=[c[0],c[1]-radii[1],c[2]],U=[.5,0],I=[];
  for(let j=1;j<rings;j++) for(let k=0;k<sides;k++) {
    const v=j/rings,a=TAU*k/sides,b=Math.PI*v;
    P.push(c[0]+Math.sin(b)*Math.cos(a)*radii[0],c[1]-Math.cos(b)*radii[1],c[2]+Math.sin(b)*Math.sin(a)*radii[2]); U.push(k/sides,v);
  }
  const top=P.length/3; P.push(c[0],c[1]+radii[1],c[2]); U.push(.5,1);
  for(let k=0;k<sides;k++) { I.push(0,1+k,1+(k+1)%sides); I.push(top,1+(rings-2)*sides+(k+1)%sides,1+(rings-2)*sides+k); }
  for(let j=0;j<rings-2;j++) for(let k=0;k<sides;k++) {
    const a=1+j*sides+k,b=1+j*sides+(k+1)%sides; I.push(a,a+sides,b+sides,a,b+sides,b);
  }
  return mesh(mat,P,I,U);
}

function blade(mat, base, angle, height, spread, width, droop=.04) {
  const dir=[Math.cos(angle),0,Math.sin(angle)];
  return ribbon(mat,t=>add(base,[dir[0]*spread*Math.pow(t,1.65),height*(t+droop*Math.sin(Math.PI*t)),dir[2]*spread*Math.pow(t,1.65)]),width,
    t=>Math.pow(Math.sin(Math.PI*(.06+.94*t)),.65)*(1-.28*t), { fold:.13 });
}

function petal(mat, c, angle, length, width, rise, droop=0, steps=5) {
  const dir=[Math.cos(angle),0,Math.sin(angle)];
  return ribbon(mat,t=>add(c,[dir[0]*length*t,rise*t-droop*t*t+length*.10*Math.sin(Math.PI*t),dir[2]*length*t]),width,
    t=>Math.pow(Math.sin(Math.PI*(.035+.955*t)),.65), { steps, fold:.16, thickness:.05 });
}

function floret(c, angle, radius, petals, mat=3, rise=.01, tilt=0) {
  const start=allParts().length;
  for(let j=0;j<petals;j++) petal(mat,c,angle+TAU*j/petals,radius,radius*.56,rise,0,2);
  oval(6,add(c,[0,.004,0]),[radius*.13,radius*.10,radius*.13],5,3);
  if(tilt) {
    const sn=Math.sin(tilt),co=Math.cos(tilt),ca=Math.cos(angle),sa=Math.sin(angle);
    const frame=[[co*ca,-sn,co*sa],[sn*ca,co,sn*sa],[-sa,0,ca]];
    const rotate=v=>[0,1,2].map(k=>v.reduce((n,a,j)=>n+a*frame[j][k],0));
    for(const p of allParts().slice(start)) {
      for(let i=0;i<p.positions.length;i+=3) {
        p.positions.splice(i,3,...add(c,rotate(sub(p.positions.slice(i,i+3),c))));
        p.normals.splice(i,3,...rotate(p.normals.slice(i,i+3)));
      }
      p.box=bounds(p.positions);
    }
  }
}

function fans(S, rand, wide, count, { bladeWidth=.042, height=.86, spread=.40, groups=3 }={}) {
  const bases=[];
  for(let g=0;g<groups;g++) {
    const a=S.phase+g*TAU/groups, rr=g? (wide?.13:.065):.018;
    const base=[Math.cos(a)*rr,0,Math.sin(a)*rr]; bases.push(base);
    tube(2,base,add(base,[0,.11,0]),.014,.009,5,2);
  }
  for(let i=0;i<count;i++) {
    const g=i%groups, f=Math.floor(i/groups), a=S.phase+g*2.12+(f%2?1:-1)*(.33+f*.25)+(rand()-.5)*.37;
    const h=height*(.63+.37*rand()), s=spread*(.30+.70*rand());
    blade(i%5===0?1:0,add(bases[g],[(rand()-.5)*.025,.008,(rand()-.5)*.025]),a,h,s,bladeWidth*(.74+rand()*.4),.035);
  }
  return bases;
}

function whorls(S,rand,wide) {
  const stems=wide?6:5;
  for(let s=0;s<stems;s++) {
    const a=S.phase+s*2.39996, rad=(s?1:0)*(wide?.19:.12)*( .7+rand()*.3), h=s? .65+rand()*.30:1;
    const b=[Math.cos(a)*rad,0,Math.sin(a)*rad], lean=[(rand()-.5)*.07,0,(rand()-.5)*.07], tip=add(b,[lean[0],h,lean[2]]);
    tube(2,b,tip,.009,.0045,5,5);
    for(let level=0;level<7;level++) {
      const t=.17+level*.117, c=add(b,[lean[0]*t,h*t,lean[2]*t]), len=(.145-level*.010)*( .89+rand()*.18);
      for(let k=0;k<6;k++) {
        const angle=S.phase+s*.68+level*.37+k*TAU/6;
        petal((level+k)%4===0?1:0,c,angle,len,.018,.045+level*.002,0,2);
      }
    }
  }
}

function swords(S,rand,wide) {
  fans(S,rand,wide,wide?27:23,{bladeWidth:S.narrow?.033:.079,height:1,spread:S.narrow?.40:.46,groups:S.narrow?3:4});
  // The short lateral, green spadix is tucked into the living leaf fans.
  for(let i=0;i<2;i++) {
    const a=S.phase+i*2.2, b=[Math.cos(a)*.065,.32,Math.sin(a)*.065], tip=add(b,[Math.cos(a)*.035,.16,Math.sin(a)*.035]);
    tube(1,b,tip,S.narrow?.009:.013,S.narrow?.005:.009,6,4);
  }
}

function irises(S,rand,wide,key) {
  fans(S,rand,wide,wide?23:19,{bladeWidth:key==='iris-pseudacorus'?.062:key==='iris-versicolor'?.050:.046,height:.83,spread:wide?.39:.32,groups:wide?4:3});
  const n=wide?4:3;
  for(let i=0;i<n;i++) {
    const a=S.phase+i*2.39996, rr=i?.18:.02, h=i===0?.91:.73+rand()*.15;
    const base=[Math.cos(a)*rr*.42,0,Math.sin(a)*rr*.42], c=[Math.cos(a)*rr,h,Math.sin(a)*rr];
    tube(2,base,c,.009,.0055,6,3);
    petal(1,add(c,[0,-.11,0]),a+.8,.05,.022,.065,0,3);
    const r=S.petal*(.93+rand()*.12), turn=a+.3;
    for(let k=0;k<3;k++) {
      const ang=turn+k*TAU/3;
      petal(3,c,ang,r,r*S.fall,.02,S.drop,6); // Three broad, softly drooping falls.
      petal(4,add(c,[0,.01,0]),ang+.55,r*.49,r*.57,r*.76,0,5); // Three upright standards.
      petal(5,add(c,[Math.cos(ang)*r*.12,.012,Math.sin(ang)*r*.12]),ang,r*.53,r*.13,.01,S.drop*.36,4);
    }
    oval(6,add(c,[0,.017,0]),[.014,.018,.014],6,3);
    if(i===n-1) {
      const bud=add(c,[.07,-.115,-.04]);
      tube(2,add(c,[0,-.23,0]),bud,.005,.003,5,2);
      oval(1,bud,[.018,.046,.018],6,4);
      oval(4,add(bud,[0,.027,0]),[.010,.022,.010],5,3);
    }
  }
}

function umbels(S,rand,wide) {
  fans(S,rand,wide,wide?20:17,{bladeWidth:.030,height:.80,spread:.34,groups:3});
  const n=wide?3:2;
  for(let i=0;i<n;i++) {
    const a=S.phase+i*2.62, c=[Math.cos(a)*.14,.83+(i===0?.08:rand()*.04),Math.sin(a)*.14];
    tube(2,[c[0]*.3,0,c[2]*.3],c,.010,.006,6,3);
    oval(1,c,[.018,.014,.018],6,3);
    for(let k=0;k<7;k++) {
      const ang=a+k*2.39996, rr=k?.13+rand()*.055:.02;
      const f=add(c,[Math.cos(ang)*rr,.035+rand()*.045,Math.sin(ang)*rr]);
      tube(2,c,f,.0037,.0025,4,1);
      floret(f,ang,.046,6,k%3===0?4:3,.014,.32);
      if(k===1||k===5) {
        const bud=add(f,[Math.cos(ang)*.023,.014,Math.sin(ang)*.023]);
        tube(2,add(c,mul(sub(f,c),.72)),bud,.0025,.0015,4,1);
        oval(4,bud,[.009,.013,.009],5,3);
      }
    }
  }
}

function broadLeaves(S,rand,wide,spikes) {
  const count=spikes?(wide?16:13):(wide?18:15), length=S.heart?.33:spikes?.44:.30, leafWidth=S.heart?.26:spikes?.145:.19;
  for(let i=0;i<count;i++) {
    const a=S.phase+i*2.39996+(rand()-.5)*.28, rr=(i%3)*.037, h=.13+rand()*.32;
    const base=[Math.cos(a)*rr,0,Math.sin(a)*rr], joint=[Math.cos(a)*(.12+rr),h,Math.sin(a)*(.12+rr)];
    tube(i%4===0?1:2,base,joint,.010,.006,5,2);
    const L=length*(.80+rand()*.30), up=.18+rand()*.40, dir=[Math.cos(a)*Math.sqrt(1-up*up),up,Math.sin(a)*Math.sqrt(1-up*up)];
    ribbon(i%4===0?1:0,t=>add(joint,add(mul(dir,L*t),[0,.042*Math.sin(Math.PI*t)-.025*t*t,0])),leafWidth*(.82+rand()*.30),
      t=>S.heart?Math.pow(Math.sin(Math.PI*(.10+.90*t)),.64)*(1-.34*t):Math.pow(Math.sin(Math.PI*(.035+.965*t)),spikes?.90:.72),
      { steps:8,fold:S.heart?.12:.13,heart:S.heart });
  }
}

function broadFlowers(S,rand,wide,spikes) {
  broadLeaves(S,rand,wide,spikes);
  const count=spikes?(wide?4:3):(wide?3:2);
  for(let i=0;i<count;i++) {
    const a=S.phase+.8+i*2.39996, rr=i?.13:.015, b=[Math.cos(a)*rr*.4,0,Math.sin(a)*rr*.4], top=[Math.cos(a)*rr,.94-i*.055,Math.sin(a)*rr];
    tube(2,b,top,.010,.005,6,4);
    const flowers=spikes?13:6, start=top[1]-(spikes?.23:.15);
    if(spikes) oval(3,[top[0],start+.11,top[2]],[.010,.108,.010],6,5);
    for(let k=0;k<flowers;k++) {
      const angle=a+k*2.39996, t=k/flowers, rad=spikes?.022*(1-.50*t):.041;
      const c=[top[0]+Math.cos(angle)*rad,start+(spikes?.23:.15)*t,top[2]+Math.sin(angle)*rad];
      if(!spikes) tube(2,[top[0],c[1]-.015,top[2]],c,.0035,.0025,4,1);
      floret(c,angle,spikes?.041*(1-.28*t):.047,spikes?3:6,k%4===0?4:3,.009,spikes?1.05:.48);
    }
    if(spikes) oval(4,add(top,[0,.008,0]),[.010,.016,.010],5,3);
  }
}

let sharedTextures;
async function textures() {
  if(!sharedTextures) sharedTextures=Promise.all([
    texture(128,(u,v)=>{
      const vein=Math.abs(((v*9+Math.abs(u-.5)*3)%1)-.5)<.035;
      const mid=Math.exp(-Math.pow((u-.5)*35,2));
      const s=.88+.055*Math.sin(Math.PI*u)+.045*mid-(vein?.048:0)+(noise(u,v,32,50)-.5)*.018;
      return PALETTE.white.map(c=>c*s);
    }),
    texture(128,(u,v)=>{
      const fleck=noise(u,v,25,51)>.87&&v<.60?.10:0;
      const s=.88+.095*v-.025*Math.cos(u*TAU*7)-fleck;
      return PALETTE.white.map(c=>c*s);
    }),
    texture(128,(u,v)=>{
      const band=(v*7)%1<.065?.10:0;
      return PALETTE.white.map(c=>c*(.94-band-.035*Math.cos(u*TAU*4)));
    }),
  ]);
  return sharedTextures;
}

function fit(parts,row) {
  const lo=[Infinity,Infinity,Infinity], hi=[-Infinity,-Infinity,-Infinity];
  for(const p of parts) for(let k=0;k<3;k++) { lo[k]=Math.min(lo[k],p.box.min[k]); hi[k]=Math.max(hi[k],p.box.max[k]); }
  const scale=[row.w/(hi[0]-lo[0]),row.h/(hi[1]-lo[1]),row.d/(hi[2]-lo[2])];
  const offset=[-(hi[0]+lo[0])*.5,-lo[1],-(hi[2]+lo[2])*.5];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]+offset[k])*scale[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k])); for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    p.box=bounds(p.positions);
  }
}

export default async function make(row) {
  const key=row.short.replace(/^nature-landscape-plus-/,'').replace(/-\d{3}-v\d+$/,'');
  const S=SPECIES[key]; if(!S) throw new Error(`nat050: unrecognised species ${row.short}`);
  const wide=/넓게|퍼진/.test(row.name)||/-002-v/.test(row.short), rand=random(hash(key)+(wide?14011:0)), start=allParts().length;
  if(S.kind==='whorls') whorls(S,rand,wide);
  else if(S.kind==='swords') swords(S,rand,wide);
  else if(S.kind==='iris') irises(S,rand,wide,key);
  else if(S.kind==='umbels') umbels(S,rand,wide);
  else broadFlowers(S,rand,wide,S.kind==='spikes');
  const parts=allParts().slice(start);
  fit(parts,row);
  const points=parts.reduce((n,p)=>n+p.positions.length/3,0);
  if(points>4000) throw new Error(`nat050: ${row.short} exceeds point budget (${points})`);
  const green=tint(PALETTE.sage,S.green), flower=S.flower||green;
  return {
    materials:[
      {name:`${key}: living leaf`,texture:0,color:green},
      {name:`${key}: young folded leaf`,texture:0,color:mix(green,tint(PALETTE.butter,[.46,.59,.25]),.24)},
      {name:`${key}: jointed stalk`,texture:2,color:mix(green,tint(PALETTE.sage,[.32,.48,.18]),.22)},
      {name:`${key}: flower`,texture:1,color:flower},
      {name:`${key}: inner petals`,texture:1,color:mix(flower,tint(PALETTE.lilac,[.82,.69,.99]),.13)},
      {name:`${key}: petal signal`,texture:1,color:tint(PALETTE.butter,[.98,.79,.22])},
      {name:`${key}: pollen`,color:tint(PALETTE.brass,[.96,.68,.20])},
    ],
    textures:await textures(),
    bake:{rays:18,far:Math.max(.018,row.h*.08),strength:.22},
  };
}
