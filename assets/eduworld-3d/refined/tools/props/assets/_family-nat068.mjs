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
function lobe(material, c, r, phase=0, seg=10, rings=6, variegated=false) {
  const P=[], N=[], U=[], I=[];
  for (let j=0; j<=rings; j++) {
    const v=j/rings, ph=Math.PI*v, sy=Math.cos(ph), sr=Math.sin(ph);
    for (let i=0; i<=seg; i++) {
      const u=i/seg, a=u*TAU;
      const ripple=1 + .052*Math.sin(a*3+phase)*sr + .035*Math.cos(a*5-phase)*sr*sr;
      const q=[Math.cos(a)*sr*ripple, sy, Math.sin(a)*sr*ripple];
      P.push(...add(c, q.map((n,k)=>n*r[k])));
      N.push(...norm(q.map((n,k)=>n/r[k]))); U.push((variegated?.5:0)+u*.5, v);
    }
  }
  for(let j=0;j<rings;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i, b=a+seg+1;
    I.push(a,a+1,b+1,a,b+1,b);
  }
  return part(material,P,N,U,I);
}

// A gently bent, tapering curtain of living foliage, with a scalloped lower edge.
function curtain(material, x, top, z, length, width, angle, phase) {
  const P=[],N=[],U=[],I=[],seg=8,rings=7;
  for(let j=0;j<=rings;j++) {
    const t=j/rings, envelope=Math.pow(Math.sin(Math.PI*t),.70)*(1-.42*t);
    const bend=.040*Math.sin(t*Math.PI*.75);
    for(let i=0;i<=seg;i++) {
      const a=i/seg*TAU, scallop=1+.10*Math.sin(a*3+phase+t*3);
      const rad=width*envelope*scallop;
      P.push(x+Math.cos(angle)*bend+Math.cos(a)*rad,top-length*t,z+Math.sin(angle)*bend+Math.sin(a)*rad*.83);
      N.push(...norm([Math.cos(a),.22*(.40-t),Math.sin(a)/.83])); U.push(i/seg*.5,t);
    }
  }
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i,b=a+seg+1; I.push(a,a+1,b+1,a,b+1,b);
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
    const a=j*(seg+1)+i, b=a+seg+1; I.push(a,a+1,b+1,a,b+1,b);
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
  const outline=[[0,0],[.25,-.76],[.55,-1],[1,0],[.55,1],[.25,.76]];
  const P=[], N=[], U=[], I=[], atlas=variegated?.5:0;
  for(const [v,x] of outline) {
    P.push(...add(c,add(mul(t,v*length),add(mul(u,x*width/2),mul(n,-.035*length*Math.sin(v*Math.PI))))));
    N.push(...norm(add(mul(u,x*.40),mul(n,.92)))); U.push(atlas+(.5+x*.46)*.5,1-v);
  }
  for(const sign of [1,-1]) {
    P.push(...add(c,add(mul(t,length*.49),mul(n,sign*length*.055))));
    N.push(...mul(n,sign)); U.push(atlas+.25,.51);
  }
  for(let i=0;i<6;i++) { const j=(i+1)%6; I.push(6,j,i,7,i,j); }
  return part(material,P,N,U,I);
}

const PROFILES = {
  koreensis: { ring:9, crown:.735, rise:.12, ry:.18, leaf:.078, width:.018, tint:[.95,1,.88], kind:'tree' },
  babylonica: { ring:10, crown:.81, rise:.055, ry:.105, leaf:.105, width:.014, tint:[1,.98,.60], kind:'weep', hang:.55 },
  chaenomeloides: { ring:8, crown:.735, rise:.14, ry:.23, leaf:.084, width:.035, tint:[.69,.86,.73], kind:'tree', thick:1.35 },
  pseudolasiogyne: { ring:9, crown:.81, rise:.075, ry:.125, leaf:.115, width:.016, tint:[.78,.98,.86], kind:'weep', hang:.46 },
  gracilistyla: { ring:9, crown:.57, rise:.16, ry:.205, leaf:.082, width:.028, tint:[.87,.98,.96], kind:'shrub', catkins:10 },
  'willow-01': { ring:7, crown:.86, rise:.07, leaf:.125, width:.023, tint:[.97,.98,.69], kind:'weep', hang:.53 },
  'willow-02': { ring:7, crown:.82, rise:.07, leaf:.105, width:.025, tint:[.97,1,1], kind:'wide', hang:.24 },
  'willow-03': { ring:6, crown:.78, rise:.10, leaf:.108, width:.024, tint:[.90,.96,.65], kind:'curl', hang:.34 },
  'willow-04': { ring:6, crown:.80, rise:.08, leaf:.105, width:.032, tint:[1,1,.90], kind:'variegated', hang:.29 },
  'willow-05': { ring:7, crown:.79, rise:.11, leaf:.101, width:.029, tint:[1,.98,.65], kind:'spring', hang:.26, catkins:24 },
  'willow-06': { ring:7, crown:.69, rise:.15, leaf:.117, width:.017, tint:[.73,.91,.88], kind:'purple', hang:.24 },
};

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const green=PALETTE.sage.map((v,k)=>v*[.66,.90,.57][k]);
  const bark=mix(WOODS.walnut.base,WOODS.oak.base,.48);
  sharedTextures=Promise.all([
    texture(128,(u,v)=>{
      const groove=Math.pow(.5+.5*Math.sin(TAU*(u*13+.1*Math.sin(v*TAU*2))),12);
      const grain=noise(u*.35,v,24,681);
      return shade(bark,.99-.18*groove+.065*(grain-.5));
    }),
    texture(128,(u,v)=>{
      // Quiet irregular leaf-grain, with no regular checkerboard on the canopy.
      const x=(u%.5)*2, cell=noise(x,v,19,682), small=noise(x+.17,v*.8,33,683);
      let c=shade(green,1+.065*(cell-.5)+.025*(small-.5));
      if(u>=.5) {
        const gx=x*7,gy=v*9,ix=Math.floor(gx),iy=Math.floor(gy);
        const fx=gx-ix-.5,fy=gy-iy-.5;
        const blade=((fx+fy*.3)/.31)**2+(fy/.45)**2;
        if(blade<1 && noise(ix/7,iy/9,7,689)>.37) c=mix(c,PALETTE.butter,.52);
      }
      return c;
    }),
    texture(256,(u,v)=>{
      const special=u>=.5, x=(u% .5)*2;
      const vein=Math.abs(x-.5)<.013 || Math.abs(((v*7+Math.abs(x-.5)*2.5)%1)-.5)<.028;
      let c=shade(green,1.04+.055*Math.sin(v*Math.PI));
      if(special && (x>.48+.10*Math.sin(v*11) || (v>.76&&x>.20))) c=mix(c,mix(PALETTE.butter,PALETTE.cream,.45),.76);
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
  const landscape=short.includes('landscape-plus');
  const form=String(row.name).includes('갈라진')?2:String(row.name).includes('넓어진')?1:0;
  const shrub=p.kind==='shrub'||p.kind==='purple', weep=p.kind==='weep';
  const split=form===2, wide=form===1;
  const phase=rng()*TAU, trunkTop=shrub?.23:split?.35:.47, thick=(p.thick||1)*(wide?1.1:1);
  const materials=[
    { name:'Willow grooved matte bark',texture:0 },
    { name:'Willow shaded green crown',texture:1,color:[...p.tint,1] },
    { name:'Willow young green tips',texture:1,color:[...mix(p.tint,[1,1,.88],.24),1] },
    { name:'Willow lanceolate veined leaves',texture:2,color:[...p.tint,1] },
    { name:'Willow warm pollen catkins',texture:3 },
    { name:'Willow red purple young shoots',texture:0,color:[1,.64,.73,1] },
  ];
  const start=allParts().length;
  const root=[0,.014,0], fork=[split?-.045:.012,trunkTop,split?.012:0];
  wood([root,[-.013,.15,.008],fork,[.025,landscape?.76:.63,-.006]], [.032*thick,.026*thick,.019*thick,.008],0,9);
  for(let i=0;i<5;i++) {
    const a=phase+i*TAU/5, e=[Math.cos(a)*.085,0,Math.sin(a)*.085];
    wood([[0,.065,0],[e[0]*.55,.022,e[2]*.55],e],[.018*thick,.012,.0025],0,6);
  }
  if(split) wood([[0,.10,0],[.055,.36,.015],[.14,.69,.055]],[.026*thick,.023*thick,.009],0,8);

  const centers=[], n=p.ring+(wide?2:0), az=phase+(wide?.19:0);
  if(landscape) {
    // The six landscape willows retain their open, arching branch fans. Each fan
    // carries three leaf-covered pendant shoots, never alpha cards or green balls.
    for(let i=0;i<n;i++) {
      const a=phase+i*TAU/n+(rng()-.5)*.25;
      const radial=(p.kind==='wide'?.39:.34)*(.87+rng()*.20);
      const tip=[Math.cos(a)*radial,p.crown+(rng()-.5)*.15,Math.sin(a)*radial];
      const shoulder=[tip[0]*.58,tip[1]+.025,tip[2]*.58];
      const base=p.kind==='purple'?[0,.21,0]:[fork[0],.48+(i%3)*.055,fork[2]];
      const controls=[base,[tip[0]*.22,base[1]+.24,tip[2]*.22],
        [tip[0]*.68,tip[1]+.08,tip[2]*.68],tip];
      const path=p.kind==='curl'
        ?[base,[shoulder[0]-.035,.60,shoulder[2]+.045],
          [shoulder[0]+.035,.70,shoulder[2]-.025],shoulder,tip]
        :Array.from({length:6},(_,j)=>{
          const t=j/5,s=1-t;
          return [0,1,2].map(k=>s*s*s*controls[0][k]+3*s*s*t*controls[1][k]+3*s*t*t*controls[2][k]+t*t*t*controls[3][k]);
        });
      wood(path,path.map((_,j)=>.013*(1-.80*j/(path.length-1))),p.kind==='purple'?5:0,7);
      for(let k=0;k<4;k++) {
        const side=(k-1.5)/1.5, tangent=[-Math.sin(a),0,Math.cos(a)];
        const start=add(tip,add(mul(tangent,side*.105),[-Math.cos(a)*.045*(1-Math.abs(side)),.022*(1-Math.abs(side)),-Math.sin(a)*.045*(1-Math.abs(side))]));
        const length=p.hang*(.80+rng()*.24)*(Math.abs(side)<.5?1.05:.92);
        const bend=(p.kind==='wide'?.11:.045), sway=(rng()-.5)*.055;
        const at=t=>[start[0]+Math.cos(a)*bend*Math.sin(t*Math.PI*.75)+tangent[0]*sway*t,
          start[1]-length*t,start[2]+Math.sin(a)*bend*Math.sin(t*Math.PI*.75)+tangent[2]*sway*t];
        wood([tip,start,at(.48),at(1)],[.0027,.0024,.0017,.0005],p.kind==='purple'?5:0,5);
        for(let j=0;j<6;j++) for(const sign of [-1,1]) {
          const t=.075+j*.155+(sign===1?.026:0), origin=at(t);
          const dir=add([Math.cos(a)*.23,-1,Math.sin(a)*.23],mul(tangent,sign*(p.kind==='wide'?.74:.48)));
          leaf(origin,dir,p.leaf*(.80+rng()*.26),p.width*(.86+rng()*.23),a+sign*.38,3,p.kind==='variegated');
        }
        // Young terminal blades finish the arched spray and fill its shoulders.
        for(let j=0;j<3;j++) leaf(add(start,mul(tangent,(j-1)*.035)),
          [Math.cos(a)*.45,.08-j*.20,Math.sin(a)*.45],p.leaf*.84,p.width*.88,a,3,p.kind==='variegated');
        if(p.catkins && (i+k)%2===0) {
          const c=add(start,[0,.022,0]);
          wood([start,add(c,[0,.027,0])],[.002,.001],0,5);
          lobe(4,add(c,[0,.046,0]),[.013,.033,.013],a,7,5);
        }
      }
      if(p.kind==='curl') {
        const curl=[tip],radii=[.0031];
        for(let j=0;j<10;j++) {
          const t=j/9,angle=t*TAU*1.18,rad=.035*(1-.68*t);
          curl.push([tip[0]+Math.cos(a)*Math.sin(angle)*rad,tip[1]+.035+t*.135,tip[2]+Math.sin(a)*Math.sin(angle)*rad+Math.cos(angle)*rad]);
          radii.push(.0029*(1-.83*t));
        }
        wood(curl,radii,0,5);
      }
    }
    // A short, leafed leader gives a rounded top rather than a cut-off branch hub.
    const top=[.025,p.crown+p.rise+.055,-.006];
    wood([[.025,.64,-.006],top],[.006,.0012],0,6);
    for(let j=0;j<12;j++) {
      const a=phase+j*2.39996;
      leaf([top[0],top[1]-.015-j*.011,top[2]],[Math.cos(a)*.5,-.65,Math.sin(a)*.5],p.leaf*.85,p.width,a,3,p.kind==='variegated');
    }
  } else {
  for(let i=0;i<n;i++) {
    const a=az+i*TAU/n+(rng()-.5)*.19;
    const radius=(wide?.34:.315)*(.88+rng()*.20)*(split?1+.14*Math.sin(a):1);
    const y=p.crown+(rng()-.5)*.115+(split?.10*Math.sin(a+.5):0);
    const c=[Math.cos(a)*radius+(split?.028:0),y,Math.sin(a)*radius];
    const breadth=landscape?.82:1;
    const r=[(.145+rng()*.045)*breadth,p.ry*(.82+rng()*.30),(.145+rng()*.038)*breadth];
    if(shrub) { c[1]-=.015; r[1]*=1.05; }
    lobe(i%4===1?2:1,c,r,rng()*TAU,10,6,p.kind==='variegated');
    if(landscape) {
      const fan=[c[0]+Math.cos(a+.9)*.064,c[1]-.025,c[2]+Math.sin(a+.9)*.064];
      lobe(i%3===0?2:1,fan,[r[0]*.72,r[1]*.82,r[2]*.75],rng()*TAU,9,5,p.kind==='variegated');
    }
    centers.push({c,r,a});
    const base=shrub?[Math.cos(a)*.025,.08,Math.sin(a)*.025]:fork;
    const bend=[c[0]*.52,(trunkTop+y)*.51,c[2]*.52];
    const end=[c[0]*.97,y+.025,c[2]*.97];
    const path=p.kind==='curl'
      ?[base,[bend[0]-.04,bend[1]-.12,bend[2]+.02],[bend[0]-.035,bend[1]-.065,bend[2]+.045],
        [bend[0]+.025,bend[1]+.015,bend[2]+.015],[bend[0]+.05,bend[1]+.07,bend[2]-.025],end]
      :[base,bend,end];
    wood(path,path.map((_,j)=>(.014*thick)*(1-j/(path.length-1)*.75)),p.kind==='purple'?5:0,7);
    // A visible fork supports each crown lobe; exposed curled tips belong only to dragon willow.
    const twig=[c[0]+Math.cos(a+.7)*.105,y+.08,c[2]+Math.sin(a+.7)*.105];
    wood([bend,[c[0]*.83,y-.04,c[2]*.83],twig],[.007,.0045,.0018],p.kind==='purple'?5:0,5);
    if(p.kind==='curl') {
      const curl=[end], radii=[.004];
      for(let j=0;j<8;j++) {
        const t=j/7, angle=t*Math.PI*1.65, radius=.053*(1-t*.65);
        curl.push([c[0]+Math.cos(a)*radius*Math.sin(angle),y+.045+t*.14,c[2]+Math.sin(a)*radius*Math.sin(angle)+Math.cos(angle)*radius]);
        radii.push(.0037*(1-t*.83));
      }
      wood(curl,radii,0,5);
    }
  }
  // Offset inner lobes fill the crown instead of leaving a hollow ring.
  const innerCount=landscape?2:5;
  for(let i=0;i<innerCount;i++) {
    const a=az+i*TAU/innerCount+.37, c=[Math.cos(a)*.13,p.crown+p.rise+(rng()-.5)*.065,Math.sin(a)*.13];
    const r=[landscape?.12:.175,p.ry*(weep?.94:.88),landscape?.115:.175];
    lobe(i%3===0?2:1,c,r,rng()*TAU,10,6,p.kind==='variegated'); centers.push({c,r,a});
  }
  if(!landscape) lobe(2,[split?.04:0,p.crown+p.rise+.045,0],[.16,p.ry*.79,.15],phase);

  let leaves=0;
  for(const {c,r,a} of centers) {
    const count=weep?6:12;
    for(let j=0;j<count;j++) {
      const theta=a+j*2.39996+rng()*.65, v=.28+rng()*.62, ph=v*Math.PI;
      const surface=[c[0]+Math.cos(theta)*Math.sin(ph)*r[0]*1.025,c[1]+Math.cos(ph)*r[1]*1.025,c[2]+Math.sin(theta)*Math.sin(ph)*r[2]*1.025];
      const dir=shrub?[Math.cos(theta)*.75,.25-rng()*.5,Math.sin(theta)*.75]:[Math.cos(theta)*.70,-.40-rng()*.50,Math.sin(theta)*.70];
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
      const width=.064+rng()*.018;
      curtain(i%3===0?2:1,x,top,z,length,width,a,rng()*TAU);
      for(let j=0;j<8;j++) {
        const t=.15+j*.108, side=j%2?1:-1;
        const rad=width*Math.pow(Math.sin(Math.PI*t),.70)*(1-.42*t);
        const pos=[x+Math.cos(a)*.04*Math.sin(t*Math.PI*.75)+Math.cos(a+side*1.4)*rad,top-length*t,z+Math.sin(a)*.04*Math.sin(t*Math.PI*.75)+Math.sin(a+side*1.4)*rad];
        leaf(pos,[Math.cos(a+side*.55)*.45,-1,Math.sin(a+side*.55)*.45],p.leaf*(.79+rng()*.3),p.width,rng()*TAU,3); leaves++;
      }
    }
  }
  if(p.catkins) for(let i=0;i<p.catkins;i++) {
    const q=centers[i%centers.length], a=phase+i*2.39996;
    const c=[q.c[0]+Math.cos(a)*q.r[0]*.80,q.c[1]+q.r[1]*(.30+rng()*.48),q.c[2]+Math.sin(a)*q.r[2]*.80];
    wood([add(c,[0,-.055,0]),c],[.0023,.0015],0,5);
    lobe(4,add(c,[0,.028,0]),[.017,.047,.017],a,7,5);
  }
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
