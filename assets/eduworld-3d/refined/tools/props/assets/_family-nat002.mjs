// Twelve perennial species, each with its own seeded habit and two catalog forms.
// Solid, closed leaves and corollas: no alpha cards, backing mats, or ground discs.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const LEAF = 0, YOUNG = 1, STEM = 2, PETAL = 3, LIGHT = 4, DARK = 5, EYE = 6, POLLEN = 7;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, s) => a.map((v, i) => v * (Array.isArray(s) ? s[i] : s));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => add(mul(a, 1-t), mul(b, t));
// glTF baseColorFactor is linear; textures and PALETTE are sRGB. Preserve the
// original flower hues through the game's linear-light material loader.
const tint = a => [...a.map(v => { const c=Math.max(0,Math.min(1,v/255)); return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4); }), 1];
function hash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function random(seed) { let s = seed; return () => { s += 0x6D2B79F5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Palette-derived natural greens; the same three 128 px textures serve every model.
const GREEN = shade(P.sage, [0.56, 0.76, 0.45]);
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u-.5)/.014, 2));
      const vein = Math.exp(-Math.pow((Math.abs(u-.5)-(((v*5)%1)*.46))/.012, 2));
      const edge = Math.pow(Math.abs(u-.5)*2, 2);
      const grain = Math.sin(u*143+v*61)*Math.sin(v*117)*.013;
      return shade(GREEN, 0.91 + .085*Math.sin(v*Math.PI) - .035*edge + .11*midrib + .045*vein + grain);
    }, { quality: 86 }),
    texture(128, (u, v) => {
      const x=u-.5, y=v-.5, r=Math.hypot(x,y), a=Math.atan2(y,x);
      const vein=Math.pow(.5+.5*Math.cos(a*31+r*16), 18)*.028;
      const k=.89+.10*Math.min(1,r*2)+vein+Math.sin(u*149+v*79)*.008;
      return shade(P.white, k);
    }, { quality: 84 }),
    texture(128, (u, v) => {
      const x=(u*13)%1-.5, y=(v*13)%1-.5;
      const dotShade=x*x+y*y<.043 ? .69 : 1;
      return shade(mix(P.butter, P.brass, .16), dotShade*(.94+.05*Math.sin(u*27+v*19)));
    }, { quality: 84 }),
  ]);
  return sharedTextures;
}

function mesh(material) {
  const p={ material, positions:[], normals:[], uvs:[], indices:[] };
  const vertex=(at, normal, uv) => { const i=p.positions.length/3; p.positions.push(...at); p.normals.push(...unit(normal)); p.uvs.push(...uv); return i; };
  const tri=(a,b,c) => {
    const at=i=>p.positions.slice(i*3,i*3+3), n=i=>p.normals.slice(i*3,i*3+3);
    if(dot(cross(sub(at(b),at(a)),sub(at(c),at(a))),add(add(n(a),n(b)),n(c)))<0) p.indices.push(a,c,b);
    else p.indices.push(a,b,c);
  };
  const finish=() => {
    p.box={ min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))), max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k))) };
    allParts().push(p); return p;
  };
  return { vertex, tri, finish };
}

function frame(axis) {
  const n=unit(axis), x=unit(cross(n,Math.abs(n[2])>.94 ? [0,1,0] : [0,0,1])), z=unit(cross(x,n));
  return { n,x,z, at:(c,a,b,h=0)=>add(c,add(add(mul(x,a),mul(z,b)),mul(n,h))) };
}

// True separated pinnae keep yarrow recognisable as a fern-leaved perennial.
// Each tiny leaflet is an eight-point solid lens, not a serrated backing sheet.
function fern(base,direction,length,width,material) {
  const d=unit(direction),side=unit([d[2],0,-d[0]]),normal=unit(cross(d,side));
  const along=t=>add(base,add(mul(d,length*t),mul(normal,Math.sin(t*Math.PI)*length*.06)));
  stem(base,along(1),width*.018,material,length*.018);
  const pinna=(from,to,w)=>{
    const axis=unit(sub(to,from)),across=unit(cross(normal,axis)),len=Math.hypot(...sub(to,from)),m=mesh(material);
    const outline=[[0,0],[-.44,.26],[-.44,.69],[0,1],[.44,.69],[.44,.26]];
    for(const [u,t] of outline) {
      const at=add(from,add(add(mul(axis,t*len),mul(across,u*w)),mul(normal,Math.sin(t*Math.PI)*w*.16)));
      m.vertex(at,add(mul(across,u*2),mul(axis,(t-.5)*.7)),[.5+u*.96,t]);
    }
    const middle=add(lerp(from,to,.49),mul(normal,w*.16));
    const top=m.vertex(add(middle,mul(normal,w*.14)),normal,[.5,.49]);
    const bottom=m.vertex(add(middle,mul(normal,-w*.14)),mul(normal,-1),[.5,.49]);
    for(let j=0;j<6;j++) { m.tri(top,j,(j+1)%6); m.tri(bottom,j,(j+1)%6); }
    m.finish();
  };
  for(let j=0;j<4;j++) {
    const t=.17+j*.18,root=along(t),reach=width*.49*Math.pow(Math.sin(Math.PI*t),.65);
    for(const sign of [-1,1]) pinna(root,add(root,add(mul(side,sign*reach),mul(d,length*.10))),length*(.033-j*.002));
  }
  pinna(along(.75),along(1),width*.12);
}

// Thin lenticular shells with a curved midrib, a rounded shoulder and a pointed tip.
function leaf(base, direction, length, width, material=LEAF, kind='broad', curl=.12) {
  if(kind==='fern') return fern(base,direction,length,width,material);
  const d=unit(direction), side=unit([d[2],0,-d[0]]), normal=unit(cross(d,side));
  let outline;
  if(kind==='needle') outline=[[0,0],[-.42,.26],[-.5,.65],[0,1],[.5,.65],[.42,.26]];
  else if(kind==='spoon') outline=[[0,0],[-.22,.23],[-.49,.57],[-.4,.86],[0,1],[.4,.86],[.49,.57],[.22,.23]];
  else outline=[[0,0],[-.32,.22],[-.5,.52],[-.32,.82],[0,1],[.32,.82],[.5,.52],[.32,.22]];
  const m=mesh(material), count=outline.length;
  const at=(u,t,h)=>add(base,add(add(mul(d,t*length),mul(side,u*width)),mul(normal,Math.sin(t*Math.PI)*length*curl+h)));
  for(const sign of [1,-1]) {
    for(const [u,t] of outline) m.vertex(at(u,t,sign*width*.012),add(mul(normal,sign*.94),add(mul(side,u*.75),mul(d,(t-.5)*.22))),[u*.92+.5,.015+t*.97]);
    const c=m.vertex(at(0,.50,sign*width*.12),mul(normal,sign),[.5,.5]);
    const offset=sign===1?0:count+1;
    for(let j=0;j<count;j++) m.tri(c,offset+j,offset+(j+1)%count);
  }
  for(let j=0;j<count;j++) { const k=(j+1)%count, b=count+1; m.tri(j,k,b+k); m.tri(j,b+k,b+j); }
  return m.finish();
}

function stem(a,b,radius,material=STEM,bend=0) {
  const m=mesh(material), axis=unit(sub(b,a)), f=frame(axis), sides=5, rings=Math.hypot(...sub(b,a))<.31?2:3;
  for(let j=0;j<rings;j++) {
    const t=j/(rings-1), c=add(lerp(a,b,t),mul(f.x,Math.sin(t*Math.PI)*bend)), r=radius*(1-.34*t);
    for(let k=0;k<sides;k++) { const q=k/sides*TAU, n=add(mul(f.x,Math.cos(q)),mul(f.z,Math.sin(q))); m.vertex(add(c,mul(n,r)),n,[k/sides,t]); }
  }
  for(let j=0;j<rings-1;j++) for(let k=0;k<sides;k++) { const a=j*sides+k,b=j*sides+(k+1)%sides; m.tri(a,b,b+sides); m.tri(a,b+sides,a+sides); }
  const bottom=m.vertex(a,mul(axis,-1),[.5,0]),top=m.vertex(b,axis,[.5,1]);
  for(let k=0;k<sides;k++) { m.tri(bottom,k,(k+1)%sides); m.tri(top,(rings-1)*sides+k,(rings-1)*sides+(k+1)%sides); }
  m.finish();
}

// A small closed ellipsoid, used for pollen cushions, calyces and lavender florets.
function bud(c,rx,ry,rz,material=PETAL,axis=[0,1,0],sides=6) {
  const m=mesh(material),f=frame(axis);
  const bottom=m.vertex(f.at(c,0,0,-ry),mul(f.n,-1),[.5,0]);
  for(const [j,v] of [-Math.PI/6,Math.PI/6].entries()) for(let k=0;k<sides;k++) {
    const q=k/sides*TAU, x=Math.cos(q)*Math.cos(v),z=Math.sin(q)*Math.cos(v),y=Math.sin(v);
    m.vertex(f.at(c,x*rx,z*rz,y*ry),add(add(mul(f.x,x/rx),mul(f.z,z/rz)),mul(f.n,y/ry)),[.5+x*.48,.5+z*.48]);
  }
  const top=m.vertex(f.at(c,0,0,ry),f.n,[.5,1]);
  for(let k=0;k<sides;k++) { const next=(k+1)%sides; m.tri(bottom,1+k,1+next); m.tri(1+k,1+sides+k,1+sides+next); m.tri(1+k,1+sides+next,1+next); m.tri(top,1+sides+k,1+sides+next); }
  m.finish();
}

// Each bloom is a closed scalloped shell. Deep roots separate aster rays; shallower
// scallops make five phlox petals, fringes, and the layered carnation ruffles.
function corolla(c,r,n,petals,material=PETAL,{phase=0,inner=.37,notch=false,compact=false,rounded=false,depth=.06,ruffle=.04}={}) {
  const f=frame(n),m=mesh(material),pattern=compact?[inner,.98,.98]:rounded?[inner,.82,.97,1,.97,.82]:notch?[inner,.89,1,.88,1,.89]:[inner,.9,1,.9],count=petals*pattern.length;
  for(const sign of [1,-1]) {
    for(let j=0;j<count;j++) {
      const a=j/count*TAU+phase, rr=pattern[j%pattern.length], x=Math.cos(a)*rr,z=Math.sin(a)*rr;
      const h=r*(depth*rr*rr+Math.sin(a*petals+phase)*ruffle*rr+sign*.025);
      m.vertex(f.at(c,x*r,z*r,h),add(mul(f.n,sign*.95),add(mul(f.x,x*.30),mul(f.z,z*.30))),[.5+x*.48,.5+z*.48]);
    }
    const offset=sign===1?0:count+1,center=m.vertex(f.at(c,0,0,sign*r*.035),mul(f.n,sign),[.5,.5]);
    for(let j=0;j<count;j++) m.tri(center,offset+j,offset+(j+1)%count);
  }
  const bottom=count+1;
  for(let j=0;j<count;j++) { const k=(j+1)%count; m.tri(j,k,bottom+k); m.tri(j,bottom+k,bottom+j); }
  m.finish();
}

const SPECIES = [
  { key:'다년생해바라기', type:'sun', flower:shade(P.butter,[1,.88,.53]), green:[1,.98,.78], leaves:'broad', count:3, radius:.19 },
  { key:'뉴잉글랜드아스터', type:'aster', flower:shade(P.lilac,[.83,.70,.99]), green:[.86,.94,.79], leaves:'broad', count:5, radius:.135, rays:14 },
  { key:'뉴욕아스터', type:'aster', flower:shade(mix(P.lilac,P.sky,.34),[.86,.82,1]), green:[.92,1,.87], leaves:'needle', count:5, radius:.15, rays:11 },
  { key:'알프스아스터', type:'alpine', flower:shade(mix(P.lilac,P.blush,.14),[.95,.84,1]), green:[1,1,.78], leaves:'spoon', count:4, radius:.205, rays:12 },
  { key:'플록스', type:'phlox', flower:shade(mix(P.blush,P.lilac,.26),[1,.87,.99]), green:[.86,.98,.73], leaves:'broad', count:3, radius:.085 },
  { key:'꽃잔디', type:'moss', flower:shade(P.blush,[1,.76,.96]), green:[.81,.94,.70], leaves:'needle', count:5, radius:.095 },
  { key:'숲플록스', type:'wood', flower:shade(mix(P.sky,P.lilac,.52),[.91,.94,1]), green:[.86,.97,.80], leaves:'broad', count:4, radius:.105 },
  { key:'수염패랭이꽃', type:'william', flower:shade(mix(P.blush,P.clay,.18),[1,.74,.86]), green:[.94,.98,.87], leaves:'broad', count:3, radius:.09 },
  { key:'카네이션', type:'carnation', flower:shade(P.blush,[1,.73,.87]), green:[.89,.98,1.09], leaves:'needle', count:3, radius:.19 },
  { key:'비단패랭이꽃', type:'pink', flower:shade(mix(P.blush,P.lilac,.23),[1,.93,1]), green:[.85,.97,1.04], leaves:'needle', count:4, radius:.17 },
  { key:'서양톱풀', type:'yarrow', flower:P.cream, green:[.92,.98,.82], leaves:'fern', count:4, radius:.035 },
  { key:'잉글리시라벤더', type:'lavender', flower:shade(P.lilac,[.78,.73,.96]), green:[.91,.98,1.13], leaves:'needle', count:8, radius:.06 },
];

function fitToCatalog(parts,row) {
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of parts) for(let i=0;i<p.positions.length;i+=3) for(let k=0;k<3;k++) { min[k]=Math.min(min[k],p.positions[i+k]); max[k]=Math.max(max[k],p.positions[i+k]); }
  const scale=[row.w/(max[0]-min[0]),row.h/(max[1]-min[1]),row.d/(max[2]-min[2])],center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k])); for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
  }
}

export default async function make(row) {
  const speciesName=row.name.split('·')[0].trim(),s=SPECIES.find(s=>s.key===speciesName);
  if(!s) throw new Error(`nat002: unknown species ${row.name}`);
  const spread=/비대칭|넓게/.test(row.name),rng=random(hash(`${s.key}|${row.short}|${spread}`));
  const start=allParts().length,S=Math.min(row.w,row.d)/row.h,R=S*s.radius,stemR=Math.max(.004,S*.008);
  const sites=[],count=s.count+(spread&&['sun','alpine','carnation','lavender'].includes(s.type)?1:0);
  const reach=S*(s.type==='moss'?.37:s.type==='lavender'?.23:.26),rotation=rng()*TAU;
  for(let i=0;i<count;i++) {
    const a=rotation+i*2.399963+(rng()-.5)*.42,rad=reach*(i===0?.12:.45+.55*Math.sqrt(i/(count-1)));
    const x=Math.cos(a)*rad*(spread?1.17:1),z=Math.sin(a)*rad*(spread?.93:1);
    const y=(i===0?.94:.73+rng()*.18)*(spread&&x<0?.88:1);
    sites.push({a,x,z,y,base:[x*.26,0,z*.26],top:[x,y,z]});
  }
  const foliage=(site,levels=3,{length=.28,width=.12,low=.15,high=.65,opposite=true,kind=s.leaves}={})=>{
    for(let j=0;j<levels;j++) {
      const t=low+(high-low)*(j/(levels-1||1)),at=lerp(site.base,site.top,t),angle=site.a+j*1.85;
      for(let side=0;side<(opposite?2:1);side++) {
        const a=angle+side*Math.PI,young=j===levels-1;
        leaf(at,[Math.cos(a),.22+rng()*.34,Math.sin(a)],S*length*(.9+rng()*.18),S*width*(.87+rng()*.2),young?YOUNG:LEAF,kind,.09);
      }
    }
  };
  const rootLeaves=(number,length,width,kind=s.leaves)=>{
    for(let i=0;i<number;i++) { const a=rotation+i*TAU/number+(rng()-.5)*.22; leaf([Math.cos(a)*S*.018,.025,Math.sin(a)*S*.018],[Math.cos(a),.10+rng()*.5,Math.sin(a)],S*length*(.86+rng()*.25),S*width,i%4===0?YOUNG:LEAF,kind,.11); }
  };
  const flowerNormal=(a,tilt=.33)=>unit([Math.cos(a)*tilt,.9,Math.sin(a)*tilt+.13]);
  const pollen=(c,r,n,dark=false)=>bud(add(c,mul(n,r*.075)),r*.24,r*.105,r*.24,dark?EYE:POLLEN,n,8);
  const daisy=(c,r,n,rays,phase=0,double=false)=>{
    corolla(c,r,n,rays,PETAL,{phase,inner:.24,rounded:true,depth:.09,ruffle:.035});
    if(double) corolla(add(c,mul(n,r*.07)),r*.72,n,rays-3,LIGHT,{phase:phase+.24,inner:.34,rounded:true,depth:.10});
    pollen(c,r,n,s.type==='sun');
    bud(add(c,mul(n,-r*.10)),r*.20,r*.11,r*.20,YOUNG,n);
  };
  const floret=(c,r,n,style='phlox',phase=0)=>{
    corolla(c,r,n,5,(rng()<.22?LIGHT:PETAL),{phase,inner:style==='william'?.55:.52,notch:style!=='phlox',depth:.07,ruffle:.045});
    if(style==='william') {
      bud(add(c,mul(n,r*.07)),r*.28,r*.045,r*.28,DARK,n);
      bud(add(c,mul(n,r*.10)),r*.095,r*.045,r*.095,LIGHT,n);
    } else bud(add(c,mul(n,r*.075)),r*.12,r*.06,r*.12,style==='wood'?POLLEN:EYE,n);
  };

  if(['sun','aster','alpine'].includes(s.type)) {
    rootLeaves(s.type==='alpine'?8:5,s.type==='alpine'?.33:.29,s.type==='sun'?.23:s.type==='alpine'?.15:.105);
    for(const [i,site] of sites.entries()) {
      stem(site.base,site.top,stemR,STEM,S*.023);
      if(s.type!=='alpine') foliage(site,s.type==='sun'?3:2,{length:s.type==='sun'?.36:.24,width:s.type==='sun'?.20:s.leaves==='needle'?.055:.084,high:.72,opposite:s.type!=='sun'});
      else foliage(site,1,{length:.19,width:.075,low:.22,high:.22});
      daisy(site.top,R*(.85+rng()*.18),flowerNormal(site.a,s.type==='sun'?.63:.27),s.rays||13,site.a,s.type==='sun');
      if(s.type==='aster'&&i%2===1) {
        const c=add(site.top,[Math.cos(site.a+.8)*S*.15,-.075,Math.sin(site.a+.8)*S*.15]);
        stem(lerp(site.base,site.top,.61),c,stemR*.57);
        daisy(c,R*.79,flowerNormal(site.a+.8,.42),s.rays,site.a+.2);
      }
    }
    if(s.type==='sun') {
      const site=sites[1],c=add(lerp(site.base,site.top,.80),[S*.14,-.015,S*.05]);
      stem(lerp(site.base,site.top,.60),c,stemR*.55);
      bud(c,R*.14,R*.20,R*.14,YOUNG,[.2,1,.1]);
    }
  } else if(['phlox','wood','william'].includes(s.type)) {
    rootLeaves(5,.26,s.type==='william'?.085:.12);
    for(const site of sites) {
      const top=mul(site.top,1); top[1]*=s.type==='wood'?.87:.88;
      stem(site.base,top,stemR,STEM,S*.018);
      foliage({...site,top},3,{length:s.type==='wood'?.24:.30,width:s.type==='william'?.075:.11,high:.72});
      const number=s.type==='wood'?3:s.type==='william'?5:7;
      for(let j=0;j<number;j++) {
        const a=site.a+j*2.399963,rr=j===0?0:S*(s.type==='wood'?.12:.14)*(.7+rng()*.3);
        const c=[top[0]+Math.cos(a)*rr,top[1]+(j===0?.09:.025+Math.sin(j*1.7)*.04),top[2]+Math.sin(a)*rr];
        stem(lerp(site.base,top,.82),c,stemR*.40);
        floret(c,R*(.9+rng()*.16),flowerNormal(a,.33),s.type,site.a+j*.3);
      }
    }
  } else if(s.type==='moss') {
    rootLeaves(12,.27,.039);
    for(const site of sites) {
      site.top[1]=.26+rng()*.08;
      stem(site.base,site.top,stemR*.72,STEM,S*.018);
      foliage(site,3,{length:.20,width:.034,low:.14,high:.91});
      for(let j=0;j<3;j++) {
        const a=site.a+j*2.1,c=add(site.top,[Math.cos(a)*S*.075,.055+rng()*.095,Math.sin(a)*S*.075]);
        stem(lerp(site.base,site.top,.65),c,stemR*.4);
        floret(c,R*(.86+rng()*.23),flowerNormal(a,.24),'moss',a);
      }
    }
  } else if(s.type==='carnation'||s.type==='pink') {
    rootLeaves(8,.33,.029);
    for(const site of sites) {
      stem(site.base,site.top,stemR*.90,STEM,S*.025);
      foliage(site,3,{length:.30,width:.029,high:.69});
      const n=flowerNormal(site.a,.38),r=R*(.86+rng()*.18),c=site.top;
      bud(add(c,mul(n,-r*.18)),r*.25,r*.31,r*.25,YOUNG,n);
      if(s.type==='carnation') {
        corolla(c,r,n,11,PETAL,{phase:site.a,inner:.79,rounded:true,depth:.23,ruffle:.13});
        corolla(add(c,mul(n,r*.27)),r*.73,n,9,LIGHT,{phase:site.a+.23,inner:.71,rounded:true,depth:.38,ruffle:.18});
        corolla(add(c,mul(n,r*.53)),r*.43,n,7,PETAL,{phase:site.a+.5,inner:.69,rounded:true,depth:.42,ruffle:.18});
      } else {
        corolla(c,r,n,5,PETAL,{phase:site.a,inner:.46,notch:true,depth:.08,ruffle:.06});
        corolla(add(c,mul(n,r*.06)),r*.31,n,5,DARK,{phase:site.a,inner:.73,notch:true,depth:.04});
        bud(add(c,mul(n,r*.10)),r*.12,r*.055,r*.12,LIGHT,n);
      }
    }
    const c=add(lerp(sites[0].base,sites[0].top,.72),[S*.15,-.015,0]);
    stem(lerp(sites[0].base,sites[0].top,.5),c,stemR*.53);
    bud(c,R*.14,R*.25,R*.14,YOUNG);
    bud(add(c,[0,R*.12,0]),R*.11,R*.16,R*.11,PETAL);
  } else if(s.type==='yarrow') {
    for(const site of sites) {
      site.top[1]=.88+rng()*.055;
      stem(site.base,site.top,stemR);
      foliage(site,2,{length:.38,width:.15,low:.16,high:.5,opposite:false,kind:'fern'});
      for(let j=0;j<5;j++) {
        const a=site.a+j*TAU/5,c=add(site.top,[Math.cos(a)*S*.12,(j%2)*.018,Math.sin(a)*S*.12]);
        stem(lerp(site.base,site.top,.80),c,stemR*.40);
        corolla(c,R*1.85,flowerNormal(a,.14),5,j%3===0?LIGHT:PETAL,{phase:a,inner:.66,compact:true,depth:.08});
        pollen(c,R*1.05,[0,1,0]);
      }
    }
    rootLeaves(2,.31,.12,'fern');
  } else if(s.type==='lavender') {
    rootLeaves(10,.32,.023);
    for(const [i,site] of sites.entries()) {
      site.top[1]=.79+rng()*.15;
      stem(site.base,site.top,stemR*.71,STEM,S*.022);
      foliage(site,2,{length:.22,width:.024,low:.13,high:.38});
      for(let level=0;level<5;level++) {
        const t=.66+level*.078,c=lerp(site.base,site.top,t),radius=R*(1-level*.10);
        for(let j=0;j<2;j++) {
          const a=site.a+j*Math.PI+level*1.25,at=add(c,[Math.cos(a)*radius*.48,0,Math.sin(a)*radius*.48]);
          bud(at,radius*.72,radius*1.08,radius*.72,(i+level+j)%5===0?LIGHT:PETAL,[Math.cos(a)*.3,1,Math.sin(a)*.3]);
        }
      }
      bud(site.top,R*.35,R*.61,R*.35,LIGHT);
    }
  }

  const parts=allParts().slice(start);
  fitToCatalog(parts,row);
  const points=parts.reduce((n,p)=>n+p.positions.length/3,0);
  if(points>2500) throw new Error(`nat002 ${row.short}: ${points} points exceeds 2500`);
  const flower=s.flower,leafTint=s.green.map(v=>Math.min(1,v));
  const eye=s.type==='sun'?shade(mix(P.brass,P.clay,.60),.55):shade(mix(P.blush,P.lilac,.25),[.73,.49,.67]);
  return {
    materials:[
      {name:`${s.key} veined foliage`,texture:0,color:[...leafTint,1]},
      {name:'Fresh leaf tips',texture:0,color:[...leafTint.map(v=>Math.min(1,v*1.05)),1]},
      {name:'Matte branching stems',texture:0,color:[.84,.91,.74,1]},
      {name:`${s.key} satin matte petals`,texture:1,color:tint(flower)},
      {name:'Petal edge variation',texture:1,color:tint(mix(flower,P.cream,.12))},
      {name:'Nectar eye',texture:1,color:tint(shade(flower,[.78,.51,.75]))},
      {name:'Flower heart',texture:1,color:tint(eye)},
      {name:'Dotted pollen',texture:2},
    ],
    textures:await textures(),
    bake:{rays:24,far:Math.max(.012,Math.min(.12,row.h*.15)),strength:.30},
  };
}
