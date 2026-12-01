// Willow family: opaque sculpted foliage, solid lanceolate leaves and curved, tapered wood.
// Geometry stays deliberately inexpensive; all species share the same four opaque textures.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const mix = (a, b, t) => a.map((v, k) => v * (1-t) + b[k] * t);
const shade = (c, k) => c.map(v => v * k);
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function random(seed) { return () => { seed += 0x6d2b79f5; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i=0; i<p.length; i+=3) for (let k=0; k<3; k++) { min[k] = Math.min(min[k], p[i+k]); max[k] = Math.max(max[k], p[i+k]); }
  return { min, max };
}
function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

// Smooth normals and a softly scalloped silhouette, rather than flat polyhedron faces.
function lobe(material, c, r, phase=0, seg=10, rings=6) {
  const P=[], N=[], U=[], I=[];
  for (let j=0; j<=rings; j++) {
    const v=j/rings, ph=Math.PI*v, sy=Math.cos(ph), sr=Math.sin(ph);
    for (let i=0; i<=seg; i++) {
      const u=i/seg, a=u*TAU;
      const ripple=1 + .052*Math.sin(a*3+phase)*sr + .035*Math.cos(a*5-phase)*sr*sr;
      const q=[Math.cos(a)*sr*ripple, sy, Math.sin(a)*sr*ripple];
      P.push(...add(c, q.map((n,k)=>n*r[k])));
      N.push(...norm(q.map((n,k)=>n/r[k]))); U.push(u, v);
    }
  }
  for(let j=0;j<rings;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i, b=a+seg+1;
    I.push(a,a+1,b+1,a,b+1,b);
  }
  return part(material,P,N,U,I);
}

function wood(path, radii, material=0, seg=7) {
  const P=[], N=[], U=[], I=[];
  for(let j=0;j<path.length;j++) {
    const t=norm(sub(path[Math.min(j+1,path.length-1)], path[Math.max(0,j-1)]));
    const u=norm(cross(t,Math.abs(t[1])>.95?[1,0,0]:[0,1,0])), v=cross(t,u);
    for(let i=0;i<=seg;i++) {
      const a=i/seg*TAU, n=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));
      P.push(...add(path[j],mul(n,radii[j]))); N.push(...n); U.push(i/seg,j/(path.length-1)*2);
    }
  }
  for(let j=0;j<path.length-1;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i, b=a+seg+1; I.push(a,b+1,a+1,a,b,b+1);
  }
  for(const [j,flip] of [[0,true],[path.length-1,false]]) {
    const center=P.length/3, tangent=norm(sub(path[flip?0:j],path[flip?1:j-1]));
    P.push(...path[j]); N.push(...tangent); U.push(.5,.5);
    for(let i=0;i<seg;i++) { const a=j*(seg+1)+i; I.push(...(flip?[center,a+1,a]:[center,a,a+1])); }
  }
  return part(material,P,N,U,I);
}

// Closed lenticular geometry: the silhouette is a leaf, with no alpha cutout or card edges.
function leaf(c, direction, length, width, roll, material=3, variegated=false) {
  const t=norm(direction), raw=norm(cross(t,Math.abs(t[1])>.93?[1,0,0]:[0,1,0]));
  const n0=cross(raw,t), u=add(mul(raw,Math.cos(roll)),mul(n0,Math.sin(roll))), n=norm(cross(u,t));
  const outline=[[0,0],[.22,-.67],[.52,-1],[.80,-.60],[1,0],[.80,.60],[.52,1],[.22,.67]];
  const P=[], N=[], U=[], I=[], atlas=variegated?.5:0;
  for(const [v,x] of outline) {
    P.push(...add(c,add(mul(t,v*length),add(mul(u,x*width/2),mul(n,-.035*length*Math.sin(v*Math.PI))))));
    N.push(...norm(add(n,mul(u,x*.32)))); U.push(atlas+(.5+x*.46)*.5,1-v);
  }
  for(const sign of [1,-1]) {
    P.push(...add(c,add(mul(t,length*.49),mul(n,sign*length*.055))));
    N.push(...mul(n,sign)); U.push(atlas+.25,.51);
  }
  for(let i=0;i<8;i++) { const j=(i+1)%8; I.push(8,j,i,9,i,j); }
  return part(material,P,N,U,I);
}

const PROFILES = {
  koreensis: { ring:9, crown:.745, rise:.09, ry:.205, leaf:.095, width:.022, tint:[.94,1,.88], kind:'tree' },
  babylonica: { ring:10, crown:.79, rise:.065, ry:.125, leaf:.108, width:.015, tint:[1.08,1.04,.79], kind:'weep', hang:.43 },
  chaenomeloides: { ring:8, crown:.735, rise:.13, ry:.23, leaf:.105, width:.037, tint:[.78,.91,.72], kind:'tree', thick:1.35 },
  pseudolasiogyne: { ring:9, crown:.79, rise:.075, ry:.14, leaf:.12, width:.017, tint:[.84,.97,.76], kind:'weep', hang:.35 },
  gracilistyla: { ring:9, crown:.57, rise:.16, ry:.22, leaf:.105, width:.034, tint:[.85,1.03,.93], kind:'shrub', catkins:8 },
  'willow-01': { ring:9, crown:.78, rise:.085, ry:.12, leaf:.13, width:.019, tint:[1.05,1.03,.79], kind:'weep', hang:.52 },
  'willow-02': { ring:10, crown:.73, rise:.09, ry:.155, leaf:.11, width:.023, tint:[.96,1.06,.97], kind:'wide', hang:.16 },
  'willow-03': { ring:7, crown:.71, rise:.12, ry:.18, leaf:.105, width:.024, tint:[.91,.95,.71], kind:'curl', hang:.13 },
  'willow-04': { ring:7, crown:.745, rise:.09, ry:.19, leaf:.10, width:.030, tint:[1.10,1.03,.91], kind:'variegated' },
  'willow-05': { ring:7, crown:.73, rise:.13, ry:.16, leaf:.102, width:.030, tint:[.99,1.02,.74], kind:'spring', catkins:26 },
  'willow-06': { ring:9, crown:.56, rise:.18, ry:.215, leaf:.12, width:.018, tint:[.75,.92,.87], kind:'purple' },
};

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const green=PALETTE.sage.map((v,k)=>v*[.57,.79,.43][k]);
  const bark=mix(WOODS.walnut.base,WOODS.oak.base,.35);
  sharedTextures=Promise.all([
    texture(128,(u,v)=>{
      const groove=Math.pow(.5+.5*Math.sin(TAU*(u*13+.1*Math.sin(v*TAU*2))),12);
      const grain=noise(u*.35,v,24,681);
      return shade(bark,.99-.18*groove+.065*(grain-.5));
    }),
    texture(128,(u,v)=>{
      const cell=Math.sin(TAU*(u*10+v*3)) * Math.sin(TAU*(v*13-u*2));
      return shade(green,1+.045*cell+.045*(noise(u,v,14,682)-.5));
    }),
    texture(256,(u,v)=>{
      const special=u>=.5, x=(u% .5)*2;
      const vein=Math.abs(x-.5)<.013 || Math.abs(((v*7+Math.abs(x-.5)*2.5)%1)-.5)<.028;
      let c=shade(green,1.04+.055*Math.sin(v*Math.PI));
      if(special && (Math.abs(x-.5)>.27+.06*Math.sin(v*19) || (v>.69&&x<.53))) c=mix(c,PALETTE.butter,.53);
      return shade(c,vein?1.14:1);
    }),
    texture(128,(u,v)=>{
      const dot=Math.pow(Math.max(0,Math.cos(u*TAU*12)*Math.sin(v*TAU*19)),3);
      return shade(mix(PALETTE.butter,PALETTE.brass,.18),.91+dot*.16+.06*Math.sin(v*Math.PI));
    }),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const short=String(row.short), species=Object.keys(PROFILES).find(k=>short.includes(k));
  if(!species) throw Error('Unknown willow '+short+' / '+row.name);
  const p=PROFILES[species], rng=random(hash(species+':'+short));
  const form=String(row.name).includes('갈라진')?2:String(row.name).includes('넓어진')?1:0;
  const shrub=p.kind==='shrub'||p.kind==='purple', weep=p.kind==='weep';
  const split=form===2, wide=form===1;
  const phase=rng()*TAU, trunkTop=shrub?.23:.47, thick=(p.thick||1)*(wide?1.1:1);
  const materials=[
    { name:'Willow grooved matte bark',texture:0 },
    { name:'Willow shaded green crown',texture:1,color:[...p.tint,1] },
    { name:'Willow young green tips',texture:1,color:[...p.tint.map((v,k)=>v*[1.08,1.025,.94][k]),1] },
    { name:'Willow lanceolate veined leaves',texture:2,color:[...p.tint,1] },
    { name:'Willow warm pollen catkins',texture:3 },
    { name:'Willow red purple young shoots',texture:0,color:[1,.64,.73,1] },
  ];
  const start=allParts().length;
  const root=[0,.014,0], fork=[split?-.045:.012,trunkTop,split?.012:0];
  wood([root,[-.013,.15,.008],fork,[.025,.63,-.006]], [.032*thick,.026*thick,.019*thick,.008],0,9);
  for(let i=0;i<5;i++) {
    const a=phase+i*TAU/5, e=[Math.cos(a)*.085,0,Math.sin(a)*.085];
    wood([[0,.065,0],[e[0]*.55,.022,e[2]*.55],e],[.018*thick,.012,.0025],0,6);
  }
  if(split) wood([[0,.10,0],[.055,.36,.015],[.14,.69,.055]],[.026*thick,.023*thick,.009],0,8);

  const centers=[], n=p.ring+(wide?2:0), az=phase+(wide?.19:0);
  for(let i=0;i<n;i++) {
    const a=az+i*TAU/n+(rng()-.5)*.19;
    const radius=(wide?.34:.315)*(.88+rng()*.20);
    const y=p.crown+(rng()-.5)*.075+(split?.045*Math.sin(a+.5):0);
    const c=[Math.cos(a)*radius+(split?.028:0),y,Math.sin(a)*radius];
    const r=[.165+rng()*.026,p.ry*(.91+rng()*.18),.16+rng()*.035];
    if(shrub) { c[1]-=.015; r[1]*=1.05; }
    lobe(i%4===1?2:1,c,r,rng()*TAU);
    centers.push({c,r,a});
    const base=shrub?[Math.cos(a)*.025,.08,Math.sin(a)*.025]:fork;
    const bend=[c[0]*.52,(trunkTop+y)*.51,c[2]*.52];
    const end=[c[0]*.97,y+.025,c[2]*.97];
    const path=p.kind==='curl'
      ?[base,[bend[0]-.045,bend[1]-.10,bend[2]+.035],[bend[0]+.04,bend[1]+.03,bend[2]-.025],end]
      :[base,bend,end];
    wood(path,[.014*thick,...(path.length===4?[.012,.009]:[.009]),.004],p.kind==='purple'?5:0,7);
    // A visible fork supports each crown lobe; exposed curled tips belong only to dragon willow.
    const twig=[c[0]+Math.cos(a+.7)*.105,y+.08,c[2]+Math.sin(a+.7)*.105];
    wood([bend,[c[0]*.83,y-.04,c[2]*.83],twig],[.007,.0045,.0018],p.kind==='purple'?5:0,5);
    if(p.kind==='curl') wood([end,[c[0]-.035,y+.12,c[2]+.045],[c[0]+.035,y+.17,c[2]+.025],[c[0]+.055,y+.14,c[2]-.015]],[.004,.003,.002,.0008],0,5);
  }
  // Offset inner lobes fill the crown instead of leaving a hollow ring.
  for(let i=0;i<5;i++) {
    const a=az+i*TAU/5+.37, c=[Math.cos(a)*.13,p.crown+p.rise+(rng()-.5)*.045,Math.sin(a)*.13];
    const r=[.19,p.ry*(weep?.94:.88),.185];
    lobe(i%3===0?2:1,c,r,rng()*TAU); centers.push({c,r,a});
  }
  lobe(2,[split?.04:0,p.crown+p.rise+.045,0],[.18,p.ry*.79,.17],phase);

  let leaves=0;
  for(const {c,r,a} of centers) {
    const count=weep?5:8;
    for(let j=0;j<count;j++) {
      const theta=a+j*2.39996+rng()*.65, v=.28+rng()*.62, ph=v*Math.PI;
      const surface=[c[0]+Math.cos(theta)*Math.sin(ph)*r[0]*.92,c[1]+Math.cos(ph)*r[1]*.9,c[2]+Math.sin(theta)*Math.sin(ph)*r[2]*.92];
      const dir=shrub?[Math.cos(theta)*.65,.25-rng()*.5,Math.sin(theta)*.65]:[Math.cos(theta)*.4,-.65-rng()*.35,Math.sin(theta)*.4];
      leaf(surface,dir,p.leaf*(.78+rng()*.37),p.width*(.86+rng()*.25),rng()*TAU,3,p.kind==='variegated'); leaves++;
    }
  }
  if(p.hang) {
    const hangCount=weep?n+4:7;
    for(let i=0;i<hangCount;i++) {
      const a=az+i*TAU/hangCount+(rng()-.5)*.16;
      const radial=.32+rng()*.06, top=p.crown-.025+rng()*.06;
      const length=p.hang*(.77+rng()*.27), x=Math.cos(a)*radial, z=Math.sin(a)*radial;
      const bottom=[x+Math.cos(a)*.018,top-length,z+Math.sin(a)*.018];
      wood([[x*.84,top+.06,z*.84],[x,top-.09,z],bottom],[.004,.0028,.0007],0,5);
      lobe(i%4===0?2:1,[x,top-length*.48,z],[.047+rng()*.022,length*.51,.05+rng()*.018],rng()*TAU,8,6);
      for(let j=0;j<8;j++) {
        const t=.15+j*.108, side=j%2?1:-1;
        const pos=[x+Math.cos(a+side*1.4)*.039,top-length*t,z+Math.sin(a+side*1.4)*.039];
        leaf(pos,[Math.cos(a+side*.55)*.25,-1,Math.sin(a+side*.55)*.25],p.leaf*(.79+rng()*.3),p.width,rng()*TAU,3); leaves++;
      }
    }
  }
  if(p.catkins) for(let i=0;i<p.catkins;i++) {
    const q=centers[i%centers.length], a=phase+i*2.39996;
    const c=[q.c[0]+Math.cos(a)*q.r[0]*.80,q.c[1]+q.r[1]*(.30+rng()*.48),q.c[2]+Math.sin(a)*q.r[2]*.80];
    wood([add(c,[0,-.055,0]),c],[.0023,.0015],0,5);
    lobe(4,add(c,[0,.028,0]),[.017,.047,.017],a,7,5);
  }

  // Apply the catalog box to the entire living silhouette, keeping all roots at ground level.
  const made=allParts().slice(start);
  const min=[0,1,2].map(k=>Math.min(...made.map(p=>p.box.min[k]))), max=[0,1,2].map(k=>Math.max(...made.map(p=>p.box.max[k])));
  const scale=[Number(row.w),Number(row.h),Number(row.d)].map((v,k)=>v/(max[k]-min[k]));
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of made) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=norm([0,1,2].map(k=>p.normals[i+k]/scale[k])); for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    p.box=bounds(p.positions);
  }
  const points=made.reduce((n,p)=>n+p.positions.length/3,0);
  if(points>6000) throw Error(short+' exceeds 6000 points: '+points);
  return { materials, textures:await textures(), bake:{strength:.34,far:Math.min(.42,Number(row.h)*.08),rays:32} };
}
