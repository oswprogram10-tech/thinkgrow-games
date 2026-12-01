// Wetland herbs: opaque, closed leaves and petals; one deterministic species seed.
// Dimensions are fitted to the actual vertices, never to invisible size markers.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const tint = (c, factors) => c.map((v, k) => v * factors[k]);
const rgba = c => [...c.map(v => Math.max(0, Math.min(255, v)) / 255), 1];
const hash = text => [...text].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function random(seed) {
  return () => { seed += 0x6d2b79f5; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}

// The botanical shades are channel-tinted PALETTE colours. Keeping green and
// flower chroma here avoids the chalky/mint effect of a white pastel overlay.
const SPECIES = {
  'thalia-dealbata': { kind: 'thalia', green: [.48,.76,.40], flower: 'lilac', chroma: [.83,.54,.91], leaf: 'broad', length: .43, width: .255, phase: .28 },
  'thalia-geniculata': { kind: 'thalia', green: [.43,.69,.38], flower: 'lilac', chroma: [.73,.43,.80], leaf: 'oval', length: .48, width: .20, phase: 1.34, pendant: true },
  'saururus-chinensis': { kind: 'saururus', green: [.51,.76,.33], flower: 'ivory', chroma: [.99,.98,.91], leaf: 'heart', length: .29, width: .235, phase: 2.08, bracts: true },
  'saururus-cernuus': { kind: 'saururus', green: [.38,.67,.34], flower: 'cream', chroma: [.98,.97,.89], leaf: 'heart', length: .32, width: .24, phase: .91 },
  'menyanthes-trifoliata': { kind: 'trifoliate', green: [.46,.74,.30], flower: 'ivory', chroma: [1,.97,.94], leaf: 'oval', length: .225, width: .135, phase: 1.73 },
  'myosotis-scorpioides': { kind: 'blue', green: [.42,.72,.36], flower: 'sky', chroma: [.33,.60,1], leaf: 'oval', length: .235, width: .087, phase: 2.91 },
  'mentha-aquatica': { kind: 'mint', green: [.39,.66,.28], flower: 'lilac', chroma: [.90,.55,.88], leaf: 'serrate', length: .255, width: .16, phase: 2.43 },
  'epilobium-hirsutum': { kind: 'pink', green: [.45,.72,.30], flower: 'blush', chroma: [1,.43,.76], leaf: 'serrate', length: .30, width: .105, phase: .49 },
  'lythrum-salicaria': { kind: 'spike', green: [.40,.66,.32], flower: 'lilac', chroma: [.91,.39,.83], leaf: 'lance', length: .265, width: .074, phase: 1.17 },
  'caltha-palustris': { kind: 'gold', green: [.49,.72,.25], flower: 'butter', chroma: [1,.83,.23], leaf: 'round', length: .28, width: .29, phase: 2.62 },
  'ranunculus-lingua': { kind: 'buttercup', green: [.47,.73,.30], flower: 'butter', chroma: [1,.80,.23], leaf: 'lance', length: .38, width: .08, phase: .13 },
  'ranunculus-flammula': { kind: 'buttercup', green: [.52,.77,.31], flower: 'butter', chroma: [1,.88,.27], leaf: 'lance', length: .29, width: .067, phase: 1.91, small: true },
};

let sharedTextures;
function surfaces() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-Math.pow((u-.5)/.018, 2));
      const vein = Math.exp(-Math.pow(Math.sin((v*7-Math.abs(u-.5)*2.0)*Math.PI)/.12, 2)) * Math.min(1, Math.abs(u-.5)*7);
      const k = .90 + .055*Math.sin(v*Math.PI) + .065*rib + .052*vein + (fbm(u,v,8,52)-.5)*.035;
      return PALETTE.white.map(c => c*k);
    }, { quality: 83 }),
    texture(128, (u, v) => {
      const flecks = Math.pow(Math.max(0, Math.sin(u*TAU*13)*Math.sin(v*TAU*17)), 12);
      const k = .94 + .035*Math.sin(v*Math.PI) - .10*flecks + (fbm(u,v,6,81)-.5)*.025;
      return PALETTE.white.map(c => c*k);
    }, { quality: 82 }),
    texture(128, (u, v) => {
      const k = .93 + .025*Math.sin(u*TAU*7) - (v%.25 < .018 ? .045 : 0) + (fbm(u,v,6,117)-.5)*.025;
      return PALETTE.white.map(c => c*k);
    }, { quality: 80 }),
  ]);
}

function mesh(material, positions, indices, uvs) {
  const normals = Array(positions.length).fill(0);
  for (let i=0; i<indices.length; i+=3) {
    const [a,b,c] = indices.slice(i,i+3).map(v => v*3);
    const n = cross(sub(positions.slice(b,b+3),positions.slice(a,a+3)), sub(positions.slice(c,c+3),positions.slice(a,a+3)));
    for (const v of [a,b,c]) for (let k=0;k<3;k++) normals[v+k] += n[k];
  }
  for (let i=0;i<normals.length;i+=3) normals.splice(i,3,...unit(normals.slice(i,i+3)));
  const box = { min:[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k))), max:[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k))) };
  const part = { material, positions, normals, uvs, indices, box };
  allParts().push(part);
  return part;
}

// Six-sided stems with two rings; the closed ends are tiny, not extra cylinders.
function stem(a, b, radius=.006, material=0) {
  const axis=unit(sub(b,a)), side=unit(cross(axis, Math.abs(axis[1])>.9 ? [1,0,0] : [0,1,0])), up=cross(axis,side);
  const P=[], U=[], I=[], n=6;
  for (let j=0;j<2;j++) for (let i=0;i<n;i++) {
    const ang=i/n*TAU, r=radius*(j?.75:1);
    P.push(...add(j?b:a,add(mul(side,Math.cos(ang)*r),mul(up,Math.sin(ang)*r)))); U.push(i/n,j);
  }
  for(let i=0;i<n;i++){const q=(i+1)%n;I.push(i,q,n+q,i,n+q,n+i);}
  for(let i=1;i<n-1;i++) I.push(0,i+1,i,n,n+i,n+i+1);
  return mesh(material,P,I,U);
}

// A 22-point watertight leaf: a bowed midrib, rounded perimeter, and a thin back.
function leaf(base, angle, elevation, length, width, shape='oval', material=1, bend=.065) {
  const dir=[Math.cos(angle)*Math.cos(elevation),Math.sin(elevation),Math.sin(angle)*Math.cos(elevation)];
  const side=[-Math.sin(angle),0,Math.cos(angle)], normal=unit(cross(side,dir));
  const rounded=shape==='round'||shape==='heart';
  const ts=rounded?[.035,.12,.30,.52,.74,.90,.98]:[.10,.29,.51,.73,.91];
  const P=[...base],U=[.5,0],I=[];
  for(const [ring,t] of ts.entries()){
    let profile=Math.pow(Math.sin(Math.PI*t),shape==='lance'?1.05:shape==='round'?.48:.73);
    if(shape==='heart') profile=[.59,.90,1,.89,.66,.34,.12][ring];
    if(shape==='round') profile=[.58,.87,1,.97,.81,.50,.20][ring];
    if(shape==='broad') profile*=1.07-.17*t;
    if(shape==='serrate') profile*=t===.29||t===.73?1.08:.94;
    const c=add(base,add(mul(dir,(t-(rounded?.12:0))*length),mul(normal,Math.sin(t*Math.PI)*length*bend)));
    for(const [s,fold,u] of [[-1,0,0],[0,.025,.5],[1,0,1],[0,-.013,.5]]){
      P.push(...add(c,add(mul(side,s*width*.5*profile),mul(normal,fold*width)))); U.push(u,t);
    }
  }
  const end=P.length/3;P.push(...add(base,mul(dir,length*(rounded?.88:1))));U.push(.5,1);
  // Cross sections run clockwise looking along the leaf.
  for(let i=0;i<4;i++)I.push(0,1+(i+1)%4,1+i);
  for(let j=0;j<ts.length-1;j++)for(let i=0;i<4;i++){
    const a=1+j*4+i,b=1+j*4+(i+1)%4,c=b+4,d=a+4;I.push(a,b,c,a,c,d);
  }
  const last=1+(ts.length-1)*4;for(let i=0;i<4;i++)I.push(last+i,last+(i+1)%4,end);
  mesh(material,P,I,U);
}

// Low-segment smooth ellipsoids for rounded petals, buds and flower eyes.
function bead(material, c, radii, normal=[0,1,0], radial=[1,0,0], segments=6, rings=2) {
  const y=unit(normal),x=unit(sub(radial,mul(y,radial.reduce((s,v,k)=>s+v*y[k],0)))),z=cross(x,y);
  const P=[...add(c,mul(y,-radii[1]))],U=[.5,0],I=[];
  for(const lat of (rings===3?[-Math.PI/4,0,Math.PI/4]:[-Math.PI/6,Math.PI/6]))for(let i=0;i<segments;i++){
    const a=i/segments*TAU;
    P.push(...add(c,add(mul(y,Math.sin(lat)*radii[1]),add(mul(x,Math.cos(a)*Math.cos(lat)*radii[0]),mul(z,Math.sin(a)*Math.cos(lat)*radii[2])))));U.push(i/segments,(lat/Math.PI)+.5);
  }
  const top=P.length/3;P.push(...add(c,mul(y,radii[1])));U.push(.5,1);
  for(let i=0;i<segments;i++){
    const a=1+i,b=1+(i+1)%segments,d=a+segments,e=b+segments;
    I.push(0,a,b,top,1+(rings-1)*segments+(i+1)%segments,1+(rings-1)*segments+i);
    for(let j=0;j<rings-1;j++){const q=a+j*segments,r=b+j*segments;I.push(q,r+segments,r,q,q+segments,r+segments);}
  }
  return mesh(material,P,I,U);
}

function notchedPetal(c,normal,radial,radius,cup,material){
  const tangent=cross(normal,radial),outline=[[.06,0],[.30,-.28],[.70,-.40],[.95,-.32],[1,-.16],[.87,0],[1,.16],[.95,.32],[.70,.40],[.30,.28]];
  const P=[],U=[],I=[];
  const at=(r,t,h)=>add(c,add(mul(radial,r*radius),add(mul(tangent,t*radius),mul(normal,h*radius))));
  P.push(...at(.55,0,cup*.30+.075),...at(.55,0,cup*.30-.045));U.push(.5,.5,.5,.5);
  for(const [r,t] of outline){P.push(...at(r,t,cup*r*r));U.push(.5+t,r);}
  for(let i=0;i<outline.length;i++){const a=2+i,b=2+(i+1)%outline.length;I.push(0,a,b,1,b,a);}
  mesh(material,P,I,U);
}

function flower(c, radius, petals=5, angle=0, material=3, cup=.17, normal=[.12,.90,.42], notched=false) {
  const n=unit(normal),x=unit(cross([0,0,1],n)),z=cross(n,x);
  for(let i=0;i<petals;i++){
    const a=angle+i/petals*TAU,dir=add(mul(x,Math.cos(a)),mul(z,Math.sin(a)));
    if(notched)notchedPetal(c,n,dir,radius,cup,material);
    else{
      const p=add(c,add(mul(dir,radius*.54),mul(n,radius*cup)));
      bead(material,p,[radius*.47,radius*.095,radius*(cup>.25?.40:.34)],n,dir,8);
    }
  }
  bead(5,add(c,mul(n,radius*.12)),[radius*.20,radius*.15,radius*.20],n,x,5);
}

// A closed scalloped whorl, not a texture card: visible from every side.
function whorl(c,radius,height,lobes=6,material=3,angle=0){
  const P=[...add(c,[0,-height*.4,0]),...add(c,[0,height*.5,0])],U=[.5,.5,.5,.5],I=[],N=lobes*3;
  for(let i=0;i<N;i++){
    const a=angle+i/N*TAU,lobe=Math.cos((a-angle)*lobes),r=radius*(.88+.12*lobe);
    P.push(c[0]+Math.cos(a)*r,c[1]+lobe*height*.10,c[2]+Math.sin(a)*r);U.push(.5+Math.cos(a)*.48,.5+Math.sin(a)*.48);
  }
  for(let i=0;i<N;i++){const a=2+i,b=2+(i+1)%N;I.push(0,a,b,1,b,a);}
  mesh(material,P,I,U);
}

// Tiny opaque corollas face out from the round mint heads and upright spikes.
// Their scalloped outlines replace the mechanical-looking horizontal rings.
function corolla(c,radius,petals,normal,angle=0,material=3){
  const n=unit(normal),x=unit(cross([0,0,1],n)),z=cross(n,x),N=petals*2;
  const P=[...add(c,mul(n,radius*.18)),...add(c,mul(n,-radius*.10))],U=[.5,.5,.5,.5],I=[];
  for(let i=0;i<N;i++){
    const a=angle+i/N*TAU,r=radius*(i%2?.82:1),p=add(c,add(mul(x,Math.cos(a)*r),mul(z,Math.sin(a)*r)));
    P.push(...p);U.push(.5+.48*Math.cos(a),.5+.48*Math.sin(a));
  }
  for(let i=0;i<N;i++){const a=2+i,b=2+(i+1)%N;I.push(0,a,b,1,b,a);}
  mesh(material,P,I,U);
}

function fit(row, first) {
  const parts=allParts().slice(first), lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of parts)for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.positions[i+k]);hi[k]=Math.max(hi[k],p.positions[i+k]);}
  const scale=[row.w/(hi[0]-lo[0]),row.h/(hi[1]-lo[1]),row.d/(hi[2]-lo[2])],center=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];
  for(const p of parts){
    for(let i=0;i<p.positions.length;i+=3){
      for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k]));for(let k=0;k<3;k++)p.normals[i+k]=n[k];
    }
    p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
  }
}

export default async function make(row) {
  const key=row.short.replace(/^nature-landscape-plus-/,'').replace(/-\d{3}-v\d+$/,'');
  const s=SPECIES[key];if(!s)throw Error(`nat052: unknown species ${row.short}`);
  const wide=/넓게|퍼진/.test(row.name)||/-002-v/.test(row.short),rand=random(hash(key)+(wide?1747:0)),first=allParts().length;
  const green=tint(PALETTE.sage,s.green),petal=tint(PALETTE[s.flower],s.chroma);
  const materials=[
    {name:`${key} petioles and stem nodes`,texture:2,color:rgba(tint(green,[.81,.90,.74]))},
    {name:`${key} veined leaves`,texture:0,color:rgba(green)},
    {name:`${key} young leaves`,texture:0,color:rgba(tint(green,[1.10,1.08,.95]))},
    {name:`${key} matte petals`,texture:1,color:rgba(petal)},
    {name:`${key} buds and petal folds`,texture:1,color:rgba(s.kind==='trifoliate'?tint(PALETTE.blush,[1,.68,.81]):tint(petal,[.87,.84,.91]))},
    {name:'Warm pollen eyes',texture:1,color:rgba(tint(PALETTE.butter,[1,.75,.24]))},
    {name:'Saururus white upper bracts',texture:0,color:rgba(PALETTE.ivory)},
  ];
  const count=wide?5:4,phase=s.phase+rand()*.32,spread=wide?.29:.22;
  const atStem=(root,top,t)=>mix(root,top,t);
  const newLeaf=(root,top,t,angle,L=s.length,W=s.width,shape=s.leaf,mat=1,elev=.22)=>{
    const node=atStem(root,top,t),base=add(node,[Math.cos(angle)*.045,.025,Math.sin(angle)*.045]);
    stem(node,base,.0035);leaf(base,angle,elev,L,W,shape,mat);
  };

  if(s.kind==='trifoliate'){
    // Three oval leaflets share each long petiole; white/pink flower racemes rise above.
    for(let i=0;i<count+2;i++){
      const a=phase+i*2.3999,base=[Math.cos(a)*.07,0,Math.sin(a)*.07],c=[Math.cos(a)*.22,.26+rand()*.09,Math.sin(a)*.22];stem(base,c,.007);
      for(let j=-1;j<=1;j++)leaf(c,a+j*.72,.20+(j===0?.12:0),s.length*(j===0?1:.87),s.width,s.leaf,1+(i%3===0?1:0));
    }
    for(let i=0;i<3+(wide?1:0);i++){
      const a=phase+i*2.1,base=[Math.cos(a)*.12,0,Math.sin(a)*.12],top=[base[0]*1.4,.84+rand()*.12,base[2]*1.4];stem(base,top,.007);
      for(let j=0;j<3;j++){
        const p=add(mix(base,top,.70+j*.11),[Math.cos(a+j*2)*.065,0,Math.sin(a+j*2)*.065]);stem(mix(base,top,.65+j*.11),p,.003);
        flower(p,.072-j*.006,5,a+j,3,.20);
      }
      bead(4,add(top,[.012,.022,0]),[.019,.026,.019]);
    }
  }else{
    for(let i=0;i<count;i++){
      const a=phase+i*2.3999+(rand()-.5)*.28,r=spread*(.64+rand()*.35),root=[Math.cos(a)*r*.5,0,Math.sin(a)*r*.5];
      let top=[Math.cos(a)*r,.83+rand()*.17,Math.sin(a)*r];
      if(s.kind==='thalia')top[1]=.84+rand()*.16;
      if(s.kind==='gold')top[1]=.61+rand()*.18;
      if(s.small){top[0]*=1.35;top[2]*=1.35;top[1]=.69+rand()*.25;}
      const middle=mix(root,top,.56);middle[0]+=(rand()-.5)*.045;middle[2]+=(rand()-.5)*.045;
      stem(root,middle,.0085);stem(middle,top,.006);
      if(s.kind==='thalia'){
        for(let j=0;j<3;j++)newLeaf(root,top,.19+j*.18,a+j*2.55,s.length*(.90+rand()*.16),s.width,s.leaf,j===2?2:1,.22+j*.14);
        // Airy purple panicles with short, bent, hanging lateral twigs.
        for(let j=0;j<3;j++){
          const p=mix(root,top,.77+j*.10),ang=a+j*2.45,tip=add(p,[Math.cos(ang)*.085,.055,Math.sin(ang)*.085]);stem(p,tip,.0034);
          flower(tip,.044,3,ang,3,.22,[Math.cos(ang)*.35,.72,Math.sin(ang)*.35+.30]);
          const bud=add(tip,[Math.cos(ang+1)*.026,-(s.pendant?.035:.025),Math.sin(ang+1)*.026]);
          bead(4,bud,[.014,.023,.014]);
        }
      }else if(s.kind==='saururus'){
        for(let j=0;j<4;j++)newLeaf(root,top,.21+j*.155,a+j*2.48,s.length*(.85+rand()*.20),s.width,s.leaf,j===3?2:1,.23);
        if(s.bracts)for(let j=0;j<2;j++)newLeaf(root,top,.73+j*.04,a+j*2.4,s.length*.60,s.width*.62,'heart',6,.25);
        // The creamy terminal raceme curves rather than ending in a straight rod.
        let prev=mix(root,top,.78);
        for(let j=0;j<6;j++){
          const t=j/5,p=add(top,[Math.cos(a)*t*t*.09,-.14+t*.16,Math.sin(a)*t*t*.09]);stem(prev,p,.003);bead(3,p,[.024*(1-t*.58),.025,.024*(1-t*.58)]);prev=p;
        }
      }else if(s.kind==='mint'){
        for(let j=0;j<3;j++)for(const side of [0,Math.PI])newLeaf(root,top,.24+j*.20,a+side+j*.70,s.length*(1-j*.12),s.width*(1-j*.07),'serrate',j===2?2:1,.24);
        bead(4,top,[.067,.066,.067],[0,1,0],[1,0,0],8,3);
        for(let j=0;j<10;j++){
          const ang=a+j*2.3999,n=j>=8?unit([Math.cos(ang)*.45,1,Math.sin(ang)*.45]):unit([Math.cos(ang),.1+(j%2)*.67,Math.sin(ang)]);
          corolla(add(top,mul(n,.063)),.024,4,n,ang,j%4===0?4:3);
        }
      }else if(s.kind==='spike'){
        for(let j=0;j<4;j++)for(const side of [0,Math.PI])newLeaf(root,top,.16+j*.14,a+side+j*.88,s.length*(1-j*.13),s.width,'lance',j===3?2:1,.25);
        for(let j=0;j<5;j++)for(let side=0;side<2;side++){
          const ang=a+j*1.15+side*Math.PI,n=unit([Math.cos(ang),.78,Math.sin(ang)]);
          const p=add(top,[Math.cos(ang)*.023,-.23+j*.056,Math.sin(ang)*.023]);
          corolla(p,.045-j*.005,6,n,ang,j%3===0?4:3);
        }
        bead(4,add(top,[.02,.042,0]),[.018,.034,.018]);
      }else{
        const gold=s.kind==='gold',small=s.kind==='blue',pink=s.kind==='pink';
        const levels=gold?2:3;
        for(let j=0;j<levels;j++){
          const t=.18+j*(gold?.18:.19);
          newLeaf(root,top,t,a+j*2.55,s.length*(.98-j*.09),s.width,s.leaf,j===2?2:1,gold?.16:.26);
          if(pink)newLeaf(root,top,t,a+j*2.55+Math.PI,s.length*(.86-j*.08),s.width*.9,s.leaf,1,.23);
        }
        const n=small||s.small?(i%2===0?3:2):gold?1:2;
        for(let j=0;j<n;j++){
          const angle=a+j*2.4,tip=j?add(top,[Math.cos(angle)*.13,-.08*j,Math.sin(angle)*.13]):top;
          if(j)stem(mix(root,top,.66),tip,.0045);
          flower(tip,small?.056:gold?.103:pink?.086:s.small?.080:.091,pink?4:5,angle,3,gold?.30:.20,[.12,.90,.42],pink);
        }
        const b=add(mix(root,top,.82),[Math.cos(a+1)*.075,.015,Math.sin(a+1)*.075]);stem(mix(root,top,.68),b,.0035);bead(4,b,[.018,.026,.018]);
        if(pink){const p=mix(root,top,.64);stem(p,add(p,[Math.cos(a)*.09,.12,Math.sin(a)*.09]),.005,2);}
      }
    }
    // Basal juvenile leaves fill the footprint without adding a disc or mat.
    const basal=s.kind==='gold'?7:s.kind==='thalia'?5:3;
    for(let i=0;i<basal;i++){
      const a=phase+i*2.3999+.6,c=[Math.cos(a)*.07,.035+rand()*.03,Math.sin(a)*.07];stem([c[0]*.6,0,c[2]*.6],c,.005);
      leaf(c,a,s.kind==='thalia'?.63:.30,s.length*.85,s.width*(s.kind==='gold'?1.03:.84),s.leaf,i%3===0?2:1);
    }
  }
  fit(row,first);
  const points=allParts().slice(first).reduce((n,p)=>n+p.positions.length/3,0);
  if(points>2500)throw Error(`${row.short}: ${points} points exceeds 2500`);
  return {materials,textures:await surfaces(),bake:{rays:32,far:row.h*.13,strength:.30}};
}
