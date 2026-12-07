// Sun-loving rock-garden groundcovers. All silhouettes are opaque, closed geometry.
// Two shared 128px surface recipes; no billboards, soil, signs, or ground mats.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, factors) => c.map((v, k) => Math.min(255, v * factors[k]));
const rgba = c => [...c.map(v => v / 255), 1];
const green = f => tint(P.sage, f);
const yellow = tint(P.butter, [1.03, .88, .31]);
const pink = tint(P.blush, [.98, .64, .82]);
const purple = tint(P.lilac, [.80, .52, .88]);
const blue = tint(P.sky, [.36, .52, .97]);

const SPECIES = [
  { key:'cerastium', test:'세라스티움', kind:'cushion', leaf:'lance', color:P.white, foliage:green([.59,.76,.48]), flowers:17, radius:.082, leaves:11, spread:1.1 },
  { key:'arenaria', test:'산벼랑꽃', kind:'cushion', leaf:'oval', color:P.ivory, foliage:green([.33,.59,.25]), flowers:16, radius:.088, leaves:12, spread:.93 },
  { key:'anacyclus', test:'아나사이클루스', kind:'daisy', leaf:'fern', color:P.ivory, foliage:green([.36,.62,.32]), flowers:5, radius:.198, leaves:8, spread:.91 },
  { key:'antennaria', test:'안테나리아', kind:'paw', leaf:'spoon', color:tint(P.blush,[.98,.78,.92]), foliage:green([.49,.69,.41]), flowers:9, radius:.073, leaves:10, spread:.99 },
  { key:'achillea', test:'양털톱풀', kind:'umbel', leaf:'fern', color:yellow, foliage:green([.46,.66,.29]), flowers:11, radius:.081, leaves:9, spread:1.03 },
  { key:'potentilla', test:'크리핑포텐틸라', kind:'cup', leaf:'triple', color:yellow, foliage:green([.32,.59,.25]), flowers:14, radius:.091, leaves:13, spread:1.02 },
  { key:'cinereum', test:'회색쥐손이풀', kind:'cup', leaf:'lobed', color:purple, foliage:green([.40,.62,.34]), flowers:13, radius:.123, leaves:18, spread:1.0 },
  { key:'dalmaticum', test:'달마티아쥐손이풀', kind:'cup', leaf:'roundLobed', color:pink, foliage:green([.32,.62,.28]), flowers:14, radius:.116, leaves:18, spread:1.09 },
  { key:'erigeron', test:'에리게론', kind:'daisy', leaf:'lance', color:pink, foliage:green([.34,.61,.28]), flowers:13, radius:.108, leaves:9, spread:1.13 },
  { key:'veronica', test:'포복꼬리풀', kind:'spike', leaf:'oval', color:blue, foliage:green([.32,.58,.24]), flowers:5, radius:.039, leaves:7, spread:.84 },
];

const SPREAD_FORMS={
  cerastium:{flowers:21},arenaria:{flowers:21},anacyclus:{flowers:7},
  antennaria:{flowers:10},achillea:{flowers:12},potentilla:{flowers:18},
  cinereum:{flowers:18},dalmaticum:{flowers:19},erigeron:{flowers:15,leaves:8,rays:10},
};

function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let n = Math.imul(h ^ h >>> 15, 1 | h); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0;i<positions.length;i+=3) for(let k=0;k<3;k++) { min[k]=Math.min(min[k],positions[i+k]); max[k]=Math.max(max[k],positions[i+k]); }
  return {min,max};
}

function part(material, verts, indices, uvs, normals) {
  const positions=verts.flat();
  if (!normals) {
    normals=verts.map(()=>[0,0,0]);
    for(let i=0;i<indices.length;i+=3) {
      const [a,b,c]=indices.slice(i,i+3), n=cross(add(verts[b],mul(verts[a],-1)),add(verts[c],mul(verts[a],-1)));
      for(const j of [a,b,c]) normals[j]=add(normals[j],n);
    }
    normals=normals.map(unit);
  }
  const p={material,positions,indices,uvs:uvs.flat(),normals:normals.flat(),box:bounds(positions)};
  allParts().push(p); return p;
}

// Domed leaves/petals have continuous edges; lobes use a few extra outline points.
function lens(mat, center, direction, normal, length, width, dome, shape='oval') {
  const v=unit(direction), n=unit(normal), u=unit(cross(v,n)), verts=[add(center,mul(n,dome)),add(center,mul(n,-dome*.45))], uvs=[[.5,.5],[.5,.5]], indices=[],normals=[n,mul(n,-1)];
  const count=shape==='notched'?10:shape==='roundLobed'?20:shape==='lobed'||shape==='floret'?15:8;
  for(let j=0;j<count;j++) {
    const a=TAU*j/count;
    let x=Math.sin(a), z=Math.cos(a);
    if(shape==='notched') [x,z]=[[0,.73],[.38,.98],[.80,.60],[1,.10],[.65,-.65],[0,-1],[-.65,-.65],[-1,.10],[-.80,.60],[-.38,.98]][j];
    if(shape==='lance') x*=.69+.28*(1-z*z);
    if(shape==='spoon') x*=.81+.27*z;
    if(shape==='lobed'||shape==='roundLobed'||shape==='floret') {
      const s=shape==='lobed'?(j%3===0?.65:1):shape==='floret'?(j%3===0?.76:1):(j%4===0?.70:j%4===2?1:.98);
      x*=s; z*=s;
    }
    verts.push(add(center,add(mul(u,x*width/2),mul(v,z*length/2))));
    normals.push(unit(add(mul(n,.88),add(mul(u,x*.32),mul(v,z*.26)))));
    uvs.push([.5+x*.47,.5+z*.47]);
  }
  for(let j=0;j<count;j++) { const a=2+j,b=2+(j+1)%count; indices.push(0,b,a,1,a,b); }
  return part(mat,verts,indices,uvs,normals);
}

function bead(mat, center, radii, axis=[0,1,0], segments=7) {
  const n=unit(axis),u=unit(cross(Math.abs(n[1])<.95?[0,1,0]:[0,0,1],n)),v=cross(n,u);
  const verts=[add(center,mul(n,radii[1]))],normals=[n],uvs=[[.5,0]],indices=[];
  for(let row=0;row<2;row++) {
    const y=row===0?.43:-.43, r=Math.sqrt(1-y*y);
    for(let j=0;j<segments;j++) {
      const a=TAU*j/segments,x=Math.cos(a),z=Math.sin(a);
      verts.push(add(center,add(mul(n,y*radii[1]),add(mul(u,r*x*radii[0]),mul(v,r*z*radii[2])))));
      normals.push(unit(add(mul(n,y/radii[1]),add(mul(u,r*x/radii[0]),mul(v,r*z/radii[2])))));
      uvs.push([j/segments,(row+1)/3]);
    }
  }
  verts.push(add(center,mul(n,-radii[1]))); normals.push(mul(n,-1)); uvs.push([.5,1]);
  const bottom=verts.length-1;
  for(let j=0;j<segments;j++) {
    const a=1+j,b=1+(j+1)%segments,c=a+segments,d=b+segments;
    indices.push(0,a,b,a,d,b,a,c,d,bottom,d,c);
  }
  return part(mat,verts,indices,uvs,normals);
}

function stem(a,b,r=.006,mat=3) {
  const n=unit(add(b,mul(a,-1))),u=unit(cross(Math.abs(n[1])>.94?[1,0,0]:[0,1,0],n)),v=cross(n,u),verts=[],normals=[],uvs=[],indices=[],seg=5;
  for(let row=0;row<2;row++) for(let j=0;j<seg;j++) {
    const angle=j*TAU/seg,rad=add(mul(u,Math.cos(angle)),mul(v,Math.sin(angle)));
    verts.push(add(row?b:a,mul(rad,r*(row?.78:1)))); normals.push(rad); uvs.push([j/seg,row]);
  }
  for(let j=0;j<seg;j++) { const k=(j+1)%seg; indices.push(j,k,k+seg,j,k+seg,j+seg); }
  indices.push(0,2,1,0,3,2,0,4,3,5,6,7,5,7,8,5,8,9);
  return part(mat,verts,indices,uvs,normals);
}

let surfaces;
function sharedTextures() {
  return surfaces??=Promise.all([
    texture(128,(u,v)=> {
      const mid=Math.exp(-Math.pow((u-.5)*43,2))*.11;
      const vein=Math.exp(-Math.pow(Math.sin((v+Math.abs(u-.5)*.67)*Math.PI*11)*12,2))*.065;
      const edge=Math.abs(u-.5)*.06,grain=Math.sin(u*171+v*239)*.009;
      return P.white.map(c=>c*(.94+mid+vein-edge+grain));
    }),
    texture(128,(u,v)=> {
      const striae=Math.pow(.5+.5*Math.cos((u-.5)*Math.PI*18),10)*.055;
      const throat=Math.exp(-((u-.5)**2+(v-.43)**2)*30)*.065;
      const dots=Math.sin(u*143)*Math.sin(v*179)>.94?.08:0;
      return P.white.map(c=>c*(1-striae-throat-dots));
    }),
  ]);
}

function fit(parts,row) {
  const b=bounds(parts.flatMap(p=>p.positions)),scale=[row.w/(b.max[0]-b.min[0]),row.h/(b.max[1]-b.min[1]),row.d/(b.max[2]-b.min[2])];
  const origin=[(b.min[0]+b.max[0])/2,b.min[1],(b.min[2]+b.max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-origin[k])*scale[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k]));
      for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    p.box=bounds(p.positions);
  }
}

export default async function make(row) {
  const species=SPECIES.find(s=>row.name.includes(s.test)),wide=row.name.includes('비대칭');
  if(!species) throw new Error(`Unknown nat046 species: ${row.name} (${row.short})`);
  const s={...species,...(wide?SPREAD_FORMS[species.key]:{})};
  const first=allParts().length,random=rng(s.key+':'+(wide?'spread':'basic'));
  const R=(a,b)=>a+(b-a)*random(), materialLeaf=()=>random()<.28?1:random()<.25?2:0;
  const materials=[
    {name:s.key+' leaf',color:rgba(s.foliage),texture:0},
    {name:'young green leaf',color:rgba(tint(s.foliage,[1.11,1.06,.99])),texture:0},
    {name:'shaded green leaf',color:rgba(tint(s.foliage,[.83,.88,.84])),texture:0},
    {name:'green branching stems',color:rgba(tint(s.foliage,[.81,.86,.78])),texture:0},
    {name:s.key+' petals',color:rgba(s.color),texture:1},
    {name:'petal colour variation',color:rgba(tint(s.color,[.91,.90,.96])),texture:1},
    {name:'pollen gold',color:rgba(tint(yellow,[.97,.83,.55])),texture:1},
    {name:'unopened buds and calyx',color:rgba(tint(s.foliage,[.82,.87,.75])),texture:0},
  ];
  const plane=normal=> {
    const n=unit(normal),u=unit(cross([0,0,1],n)),v=cross(n,u); return {n,u,v};
  };
  function location(i,count,rad=.33) {
    const a=i*2.399963+R(-.22,.22)+s.key.length*.31;
    const r=Math.sqrt((i+.7)/(count+.7))*rad*(wide?(.86+.21*Math.sin(a+1.3)):1);
    const satellite=wide&&i%4===0;
    return [Math.cos(a)*r*(wide?1.15:1)+(satellite?.13:0),0,Math.sin(a)*r*(wide?.95:1)+(satellite?.095:0)];
  }
  const leaf=(center,a,len,width,kind=s.leaf,mat=materialLeaf(),lift=.13)=>{
    const dir=unit([Math.cos(a),lift,Math.sin(a)]),n=unit([-dir[0]*lift,1,-dir[2]*lift]);
    lens(mat,center,dir,n,len,width,len*.052,kind);
  };
  function foliage() {
    for(let i=0;i<s.leaves;i++) {
      const base=location(i,s.leaves,(s.leaf==='fern'?.23:.31)*s.spread),a=R(0,TAU),h=R(.045,.145),p=[base[0],h,base[2]];
      if(s.leaf==='fern') {
        const len=R(.15,.21),tip=add(p,[Math.cos(a)*len,.055,Math.sin(a)*len]);
        stem(p,tip,.0043);
        for(let j=0;j<5;j++) for(const side of [-1,1]) {
          const t=(j+.4)/5,q=add(p,mul(add(tip,mul(p,-1)),t));
          leaf(add(q,[Math.cos(a+side*1.1)*.023,0,Math.sin(a+side*1.1)*.023]),a+side*1.1,.077*(1-t*.55),.027,'lance');
        }
      } else if(s.leaf==='triple') {
        stem([base[0]*.8,.025,base[2]*.8],p,.0048);
        for(let j=0;j<3;j++) {const ang=a+(j-1)*1.15;leaf(add(p,[Math.cos(ang)*.037,.006,Math.sin(ang)*.037]),ang,.122,.075,'roundLobed');}
      } else if(s.leaf==='lobed'||s.leaf==='roundLobed') {
        stem([base[0]*.78,.02,base[2]*.78],p,.0048);
        leaf(p,a,R(.15,.20),R(.14,.19));
      } else {
        stem([base[0]*.8,.018,base[2]*.8],p,.0048);
        const num=s.kind==='spike'?4:5;
        for(let j=0;j<num;j++) {
          const ang=a+j*TAU/num, len=s.kind==='cushion'?R(.12,.17):R(.15,.21);
          leaf(add(p,[Math.cos(ang)*len*.29,R(-.009,.013),Math.sin(ang)*len*.29]),ang,len,len*(s.leaf==='lance'?.28:s.leaf==='spoon'?.41:.49));
        }
      }
      if(i%3===0&&['fern','triple','lobed','roundLobed'].includes(s.leaf)) stem([base[0]*.45,.018,base[2]*.45],[base[0],h*.55,base[2]],.0053);
    }
  }
  function blossom(c,r,normal=[0,1,0],petals=5,mat=4) {
    const {n,u,v}=plane(normal),phase=R(0,TAU);
    for(let j=0;j<petals;j++) {
      const a=phase+j*TAU/petals,dir=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));
      const q=add(c,add(mul(dir,r*.54),mul(n,r*.025)));
      const width=r*(petals>8?.32:.70),len=r*(petals>8?1.01:1.05);
      lens(j%4===1?5:mat,q,dir,n,len,width,r*(petals>8?.065:.12),s.key==='cerastium'?'notched':'oval');
    }
    bead(6,add(c,mul(n,r*.115)),[r*.22,r*.105,r*.22],n);
  }
  foliage();
  if(s.kind==='spike') {
    for(let i=0;i<s.flowers;i++) {
      const b=location(i,s.flowers,.28),top=[b[0]+R(-.06,.06),R(.83,1.0),b[2]+R(-.05,.05)];
      const foot=[b[0]*.7,.018,b[2]*.7],bend=add(mul(foot,.6),mul(top,.4));
      stem(foot,bend,.007);stem(bend,top,.005);
      for(let j=0;j<6;j++) {
        const t=.42+j*.09,c=add(mul(foot,1-t),mul(top,t)),a=j*2.4+i;
        const q=add(c,[Math.cos(a)*.047,.01,Math.sin(a)*.047]);
        stem(c,q,.003);blossom(q,s.radius*R(.83,1.10),[Math.cos(a)*.65,.75,Math.sin(a)*.65],4);
        if(j<3) for(const side of [-1,1]) leaf(add(c,[Math.cos(a)*side*.055,-.018,Math.sin(a)*side*.055]),a+(side<0?Math.PI:0),.12,.047,'oval');
      }
      bead(4,top,[.013,.025,.013]);
    }
  } else {
    for(let i=0;i<s.flowers;i++) {
      const b=location(i,s.flowers,s.kind==='daisy'?.35:.34),height=s.kind==='cushion'?R(.24,.39):s.kind==='cup'?R(.29,.46):s.kind==='umbel'?R(.32,.46):s.key==='anacyclus'?R(.38,.52):R(.48,.69);
      const c=[b[0]+R(-.035,.035),height,b[2]+R(-.035,.035)],foot=[b[0]*.83,.021,b[2]*.83];
      const bend=add(mul(foot,.52),mul(c,.48));
      stem(foot,bend,.0058);stem(bend,c,.0044);
      if(s.kind==='paw') {
        for(let j=0;j<4;j++) {
          const a=j*TAU/4+i,q=add(c,[Math.cos(a)*.037,(j%2)*.024,Math.sin(a)*.037]);
          stem(c,q,.0036);bead(j===1?5:4,q,[s.radius*.53,s.radius*.72,s.radius*.53]);
          for(let k=0;k<2;k++) {const ang=k*Math.PI+a;leaf(add(q,[Math.cos(ang)*.014,-.016,Math.sin(ang)*.014]),ang,.035,.021,'spoon',5,.4);}
        }
      } else if(s.kind==='umbel') {
        for(let j=0;j<6;j++) {
          const a=j*2.4+i,r=j===0?0:.054+R(0,.029),q=add(c,[Math.cos(a)*r,j===0?.016:R(-.014,.008),Math.sin(a)*r]);
          if(j%2===0) stem(add(c,[0,-.04,0]),q,.0034);
          lens(j%3===0?5:4,q,[1,0,0],[0,1,0],.092,.090,.012,'floret');
        }
      } else {
        const isRay=s.kind==='daisy',r=s.radius*R(.85,1.11);
        const rays=isRay?(s.rays??12):5;
        blossom(c,r,[R(-.35,.35),1,R(.27,.80)],rays);
        if(s.key==='erigeron'&&i%6===0) {
          // Erigeron has white younger flowers among the mature rose daisies.
          const group=allParts().slice(-rays-1,-1);for(const p of group) p.material=8;
        }
      }
      if(s.kind==='daisy'||s.kind==='paw') {
        const a=R(0,TAU);for(const side of [-1,1]) leaf(add(bend,[Math.cos(a)*.04*side,0,Math.sin(a)*.04*side]),a+(side<0?Math.PI:0),.12,.035,'lance');
      }
      if(i%4===1&&s.kind!=='umbel') {
        const q=add(bend,[R(-.055,.055),.065,R(-.04,.04)]);stem(bend,q,.0035);
        bead(7,add(q,[0,-.005,0]),[.016,.016,.016]);bead(5,add(q,[0,.012,0]),[.014,.019,.014]);
      }
    }
  }
  materials.push({name:'fresh ivory daisy petals',color:rgba(P.ivory),texture:1});
  fit(allParts().slice(first),row);
  const points=allParts().slice(first).reduce((n,p)=>n+p.positions.length/3,0);
  if(points>3000) throw new Error(`nat046 geometry budget exceeded: ${row.short}: ${points}`);
  return {materials,textures:await sharedTextures(),bake:{rays:24,far:Math.min(.055,row.h*.3),strength:.32}};
}
