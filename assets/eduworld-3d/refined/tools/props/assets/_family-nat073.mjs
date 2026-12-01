// Five hornbeams, each with a species-seeded crown and three catalog growth habits.
// All foliage is closed geometry; the three RGB textures are identical across the family.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = {
  laxiflora: { tint: [.50,.83,.55], low: 8, high: 5, bottom: .61, top: .79, tall: .15, spread: .172,
    leaf: .085, width: .43, shape: 'ovate', lean: .032, phase: .2 },
  tschonoskii: { tint: [.61,.84,.40], low: 7, high: 6, bottom: .61, top: .79, tall: .178, spread: .158,
    leaf: .092, width: .35, shape: 'pointed', lean: -.035, phase: .83 },
  cordata: { tint: [.66,.82,.34], low: 8, high: 5, bottom: .605, top: .775, tall: .15, spread: .193,
    leaf: .10, width: .67, shape: 'heart', lean: -.018, phase: 1.55 },
  turczaninovii: { tint: [.40,.73,.44], low: 9, high: 5, bottom: .59, top: .765, tall: .14, spread: .175,
    leaf: .061, width: .46, shape: 'small', lean: .055, phase: 2.16 },
  betulus: { tint: [.44,.79,.38], low: 8, high: 6, bottom: .615, top: .81, tall: .176, spread: .165,
    leaf: .083, width: .47, shape: 'pleated', lean: .009, phase: 2.82 },
};

function bounds(P) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0; i<P.length; i+=3) for (let k=0; k<3; k++) { min[k]=Math.min(min[k],P[i+k]); max[k]=Math.max(max[k],P[i+k]); }
  return { min, max };
}
function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

// Smooth, slightly fluted tubes give hornbeam bark its characteristic muscular ridges.
function branch(path, radii, seg=7, phase=0) {
  const P=[], N=[], U=[], I=[];
  for (let j=0; j<path.length; j++) {
    const tangent=unit(sub(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)]));
    const a=unit(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])), b=cross(tangent,a);
    for (let i=0; i<=seg; i++) {
      const theta=TAU*i/seg, radial=add(mul(a,Math.cos(theta)),mul(b,Math.sin(theta)));
      const radius=radii[j]*(1+.075*Math.sin(theta*5+phase+j*.38));
      P.push(...add(path[j],mul(radial,radius))); N.push(...radial); U.push(i/seg,j*.63);
    }
  }
  for(let j=0;j<path.length-1;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i,b=a+seg+1;
    I.push(a,a+1,b+1,a,b+1,b);
  }
  for (const j of [0,path.length-1]) {
    const center=P.length/3;
    P.push(...path[j]); N.push(...unit(sub(path[j],path[j===0?1:j-1]))); U.push(.5,.5);
    for(let i=0;i<seg;i++) {
      const a=j*(seg+1)+i;
      I.push(...(j===0?[center,a+1,a]:[center,a,a+1]));
    }
  }
  return part(3,P,N,U,I);
}

// Broad overlapping lobes replace the originals' angular foliage without thinning the crown.
function crown(center, radii, phase, material) {
  const P=[],N=[],U=[],I=[], seg=12, rings=7;
  const surface=(theta,phi)=>{
    const s=Math.sin(phi),y=Math.cos(phi);
    const scallop=1+.105*Math.sin(theta*3+phase)*s*s+.05*Math.cos(theta*5-phase+phi*3)*s;
    return [radii[0]*s*Math.cos(theta)*scallop,
      radii[1]*(y+.075*Math.sin(theta*3+phase+.6)*s*s),
      radii[2]*s*Math.sin(theta)*scallop];
  };
  for(let j=0;j<=rings;j++) for(let i=0;i<=seg;i++) {
    const theta=TAU*i/seg,phi=Math.PI*j/rings;
    const p=surface(theta,phi);
    P.push(...add(center,p));
    const dt=sub(surface(theta+.002,phi),surface(theta-.002,phi));
    const dp=sub(surface(theta,phi+.002),surface(theta,phi-.002));
    N.push(...(j===0?[0,1,0]:j===rings?[0,-1,0]:unit(cross(dt,dp))));
    U.push(i/seg*3.1,j/rings*2.2);
  }
  for(let j=0;j<rings;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i,b=a+seg+1;
    I.push(a,a+1,b+1,a,b+1,b);
  }
  return part(material,P,N,U,I);
}

// A little three-dimensional folded leaf, with closed undersides and toothed margins.
function leaf(at, normal, heading, length, cfg, material) {
  const L=unit(sub(heading,mul(normal,heading.reduce((s,v,i)=>s+v*normal[i],0))));
  const S=unit(cross(normal,L)), P=[],N=[],U=[],I=[];
  const rows=6;
  const profiles = cfg.shape==='heart' ? [0,.94,1,.76,.43,0]
    : cfg.shape==='pointed' ? [0,.67,.99,.86,.48,0] : [0,.76,1,.83,.44,0];
  for (const side of [1,-1]) for(let j=0;j<rows;j++) for(let k=0;k<3;k++) {
    const t=j/(rows-1),edge=k-1;
    const serration=j%2 ? 1.055 : .955;
    const width=length*cfg.width*.5*profiles[j]*serration;
    const heart=cfg.shape==='heart' ? (j===0?length*.14:j===1?-length*.17*Math.abs(edge):0) : 0;
    const fold=length*(.09*Math.sin(Math.PI*t)*(1-Math.abs(edge))+.045*t*t);
    const p=add(add(at,mul(L,length*t+heart)),add(mul(S,edge*width),mul(normal,fold+side*length*.004)));
    P.push(...p);
    N.push(...unit(add(mul(normal,side),add(mul(S,edge*.22*side),mul(L,(t-.5)*.12*side)))));
    U.push(.5+edge*.47*profiles[j],1-t);
  }
  const per=rows*3;
  for(let j=0;j<rows-1;j++) for(let k=0;k<2;k++) {
    const a=j*3+k;
    I.push(a,a+3,a+4,a,a+4,a+1);
    const b=a+per; I.push(b,b+4,b+3,b,b+1,b+4);
  }
  for(let j=0;j<rows-1;j++) for(const k of [0,2]) {
    const a=j*3+k,b=a+3;
    I.push(...(k===0?[a,a+per,b+per,a,b+per,b]:[a,b+per,a+per,a,b,b+per]));
  }
  return part(material,P,N,U,I);
}

let cachedTextures;
async function textures() {
  if (cachedTextures) return cachedTextures;
  const foliage=await texture(256,(u,v)=>{
    let value=.98;
    const row=Math.floor(v*5);
    for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++) {
      const j=row+dj,i=Math.floor(u*5-(j%2)*.5)+di;
      const x=(u*5-i-(j%2)*.5-.5), y=v*5-j-.5;
      const xx=x*.86-y*.36, yy=x*.36+y*.86;
      const d=(xx/.47)**2+(yy/.66)**2;
      if(d<1) {
        const shade=.95+.047*noise(((i%5)+5)/5,((j%5)+5)/5,5,73);
        value=shade+.044*Math.sqrt(Math.max(0,1-d))+.010*yy;
        if(Math.abs(xx)<.013 && Math.abs(yy)<.5) value-=.028;
      }
    }
    value+=(fbm(u,v,10,73,2)-.5)*.025;
    return mul(PALETTE.sage,value);
  },{quality:88});
  const veins=await texture(128,(u,v)=>{
    const x=(u-.5)*2,t=1-v;
    const vein=Math.abs(x)<.024 || Math.abs(((t-Math.abs(x)*.34)*7)%1-.5)<.043;
    const edge=Math.min(1,Math.abs(x));
    const k=1.025-edge*.07-t*.025+(vein?-.115:0)+(fbm(u,v,5,211,2)-.5)*.025;
    return mul(PALETTE.sage,k);
  },{quality:90});
  const barkBase=mix(PALETTE.warmGrey,WOODS.walnut.base,.30);
  const bark=await texture(128,(u,v)=>{
    const flute=Math.sin(u*TAU*7+Math.sin(v*TAU)*.28);
    const narrow=Math.sin(u*TAU*29+Math.sin(v*TAU*2)*.6);
    const lenticel=noise(u,v,22,819)>.80 && Math.abs(Math.sin(v*TAU*53))>.965;
    const k=1+flute*.055+narrow*.02+(fbm(u,v,9,411,3)-.5)*.08-(lenticel?.13:0);
    return mul(barkBase,k);
  },{quality:88});
  cachedTextures=[foliage,veins,bark]; return cachedTextures;
}

function fit(row, parts) {
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of parts) for(let k=0;k<3;k++) {min[k]=Math.min(min[k],p.box.min[k]);max[k]=Math.max(max[k],p.box.max[k]);}
  const scale=[row.w/(max[0]-min[0]),row.h/(max[1]-min[1]),row.d/(max[2]-min[2])];
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=unit([p.normals[i]/scale[0],p.normals[i+1]/scale[1],p.normals[i+2]/scale[2]]);
      p.normals.splice(i,3,...n);
    }
    p.box=bounds(p.positions);
  }
}

export default async function make(row) {
  const species=Object.keys(SPECIES).find(s=>row.short.includes(`carpinus-${s}-`));
  if(!species) throw new Error(`Unknown hornbeam ${row.short}`);
  const cfg=SPECIES[species],rnd=random(`${species}:${row.short}:${row.name}`);
  const grown=row.name.includes('넓어진'),split=row.name.includes('갈라진');
  const start=allParts().length,phase=cfg.phase+rnd()*.5;
  const fork=split?.215:grown?.295:.325;
  const trunk=[ [0,.008,0],[-cfg.lean*.2,.13,.005],[cfg.lean,fork*.78,-.012],[cfg.lean*.8,fork,.008] ];
  branch(trunk,[.030,.025,.021,.018],10,phase);
  for(let i=0;i<6;i++) {
    const a=phase+TAU*i/6,reach=.07+rnd()*.035;
    branch([[Math.cos(a)*.012,.105,Math.sin(a)*.012],[Math.cos(a)*reach*.5,.030,Math.sin(a)*reach*.5],
      [Math.cos(a)*reach,.009,Math.sin(a)*reach]],[.018,.013,.0035],6,a);
  }
  const stem=trunk.at(-1),left=[split?-.12:-.035,.465,-.015],right=[split?.14:.045,.485,.015];
  branch([stem,[split?-.062:cfg.lean*.9,.36,0],left,[split?-.16:-.045,.84,-.015]],[.019,.016,.011,.0025],8,phase);
  if(split || species==='turczaninovii') branch([stem,[.075,.34,.035],right,[.19,.82,.01]],[.019,.015,.010,.0025],8,phase+1);

  const clusters=[];
  const lower=cfg.low+(grown?2:0),upper=cfg.high+(grown?1:0);
  for(const [tier,count] of [[0,lower],[1,upper]]) for(let i=0;i<count;i++) {
    const angle=phase+TAU*i/count+(tier?.43:0)+(rnd()-.5)*.24;
    const reach=(tier?.20:.325)*(1+(rnd()-.5)*.22);
    let x=Math.cos(angle)*reach,z=Math.sin(angle)*reach;
    let y=(tier?cfg.top:cfg.bottom)+(rnd()-.5)*(tier?.10:.14);
    if(grown) y-=tier?.018:.03;
    if(split) {x+=tier?-.055:.035;y+=Math.cos(angle)*-.047;z+=Math.sin(angle*2)*.025;}
    const size=.84+rnd()*.29;
    const radii=[cfg.spread*size*(tier?.94:1),cfg.tall*size*(grown?.95:1),cfg.spread*size*(.91+rnd()*.15)];
    clusters.push({center:[x,y,z],radii,angle,tier});
  }
  clusters.push({center:[split?-.075:.015,cfg.top+.056,-.018],radii:[cfg.spread*.95,cfg.tall*.91,cfg.spread*.95],angle:phase,tier:2});
  // Every foliage lobe has a continuous supporting branch, including the low outer crown.
  for(let i=0;i<clusters.length;i++) {
    const c=clusters[i], [x,y,z]=c.center;
    const origin=split?(x<0?left:right):[cfg.lean,fork+(i%3)*.042,0];
    const elbow=[origin[0]*.55+x*.39,origin[1]+(y-origin[1])*.56,origin[2]*.5+z*.39];
    const end=[x,y-.018,z];
    branch([origin,elbow,end],[.0125*(c.tier===0?1: .76),.008,.0028],6,c.angle);
    crown(c.center,c.radii,c.angle+i*.7,i%3);
    for(let j=0;j<5;j++) {
      const a=c.angle+j*2.399963+(rnd()-.5)*.4;
      const v=.18+rnd()*.70,theta=Math.acos(v),s=Math.sin(theta);
      const outward=[s*Math.cos(a),v,s*Math.sin(a)];
      const at=add(c.center,mul(c.radii,mul(outward,.96)));
      const direction=unit([Math.cos(a+.22),.14+rnd()*.3,Math.sin(a+.22)]);
      const leafNormal=unit([outward[0]*.35,.90,outward[2]*.35]);
      leaf(at,leafNormal,direction,cfg.leaf*(.98+rnd()*.35),cfg,j%3===0?5:4);
    }
  }
  fit(row,allParts().slice(start));
  const materials=[
    {name:`${species} middle green`,texture:0,color:[...cfg.tint,1]},
    {name:`${species} sunlit green`,texture:0,color:[...mul(cfg.tint,1.065),1]},
    {name:`${species} shaded green`,texture:0,color:[...mul(cfg.tint,.91),1]},
    {name:'Warm smooth fluted hornbeam bark',texture:2},
    {name:`${species} veined leaves`,texture:1,color:[...mul(cfg.tint,1.045),1]},
    {name:`${species} new leaf tips`,texture:1,color:[...mul(cfg.tint,[1.085,1.07,.98]),1]},
  ];
  return {materials,textures:await textures(),bake:{rays:24,far:Math.min(row.h*.045,.25),strength:.32}};
}
