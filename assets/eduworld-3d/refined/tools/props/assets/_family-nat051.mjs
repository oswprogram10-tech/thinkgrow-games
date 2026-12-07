// Wetland herbs: twelve species, each with a compact and a spreading colony.
// Opaque leaf/petal solids; three shared 128 px vein, petal and pollen textures.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a.reduce((s, v, k) => s + v*b[k], 0);
const unit = a => mul(a, 1/(Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v*(1-t) + b[k]*t);
const scaled = (c, factors) => c.map((v, k) => v*factors[k]);
const rgba = c => [...c.map(v => Math.min(1, v/255)), 1];
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s>>>15, 1 | s); t ^= t + Math.imul(t ^ t>>>7, 61 | t); return ((t ^ t>>>14)>>>0)/4294967296; };
}

const SPECIES = [
  { key:'alisma-plantago-aquatica', ko:'질경이택사', shape:'oval', length:.34, width:.19, green:[.53,.77,.38], elevation:.75, bloom:'panicle', angle:.2 },
  { key:'alisma-canaliculatum', ko:'택사', shape:'lance', length:.39, width:.085, green:[.48,.73,.32], elevation:1.02, bloom:'panicle', angle:1.4 },
  { key:'alisma-lanceolatum', ko:'피침형택사', shape:'lance', length:.41, width:.12, green:[.61,.80,.37], elevation:.62, bloom:'panicle', angle:2.1, pink:true },
  { key:'sagittaria-sagittifolia', ko:'벗풀', shape:'arrow', length:.29, width:.24, green:[.48,.74,.35], elevation:.77, bloom:'whorl', angle:.7 },
  { key:'sagittaria-aginashi', ko:'보풀', shape:'arrow', length:.33, width:.16, green:[.53,.79,.35], elevation:1.02, bloom:'whorl', angle:2.7 },
  { key:'sagittaria-latifolia', ko:'브로드리프애로헤드', shape:'arrow', length:.28, width:.33, green:[.43,.70,.32], elevation:.66, bloom:'whorl', angle:1.9 },
  { key:'sagittaria-lancifolia', ko:'란스리프애로헤드', shape:'lance', length:.47, width:.145, green:[.49,.75,.41], elevation:.85, bloom:'whorl', angle:3.7 },
  { key:'sagittaria-subulata', ko:'실잎사기타리아', shape:'ribbon', length:.75, width:.081, green:[.51,.76,.34], elevation:1.0, bloom:'none', angle:2.3 },
  { key:'orontium-aquaticum', ko:'황금곤봉', shape:'oval', length:.40, width:.18, green:[.37,.65,.40], elevation:.48, bloom:'club', angle:4.1 },
  { key:'calla-palustris', ko:'칼라팔루스트리스', shape:'heart', length:.30, width:.29, green:[.44,.73,.35], elevation:.47, bloom:'spathe', angle:5.2 },
  { key:'lysichiton-camtschatcensis', ko:'물파초', shape:'oval', length:.46, width:.27, green:[.55,.78,.33], elevation:.73, bloom:'spathe', angle:3.2 },
  { key:'lysichiton-americanus', ko:'서양물파초', shape:'oval', length:.48, width:.30, green:[.59,.78,.28], elevation:.62, bloom:'spathe', angle:5.7, yellow:true },
];

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i=0; i<indices.length; i+=3) {
    const ids = indices.slice(i,i+3), p = ids.map(j => positions.slice(j*3,j*3+3));
    const n = cross(sub(p[1],p[0]),sub(p[2],p[0]));
    for (const j of ids) for(let k=0;k<3;k++) normals[j*3+k] += n[k];
  }
  for(let i=0;i<normals.length;i+=3) {
    let n=normals.slice(i,i+3);
    if(Math.hypot(...n)<1e-12) {
      for(let d=3;d<normals.length;d+=3) {
        const near=[i-d,i+d].find(j=>j>=0&&j<normals.length&&Math.hypot(...normals.slice(j,j+3))>1e-12);
        if(near!==undefined) { n=normals.slice(near,near+3);break; }
      }
    }
    normals.splice(i,3,...unit(n));
  }
  const part = { material, positions, normals, uvs, indices };
  bounds(part); allParts().push(part); return part;
}
function bounds(p) {
  p.box = { min:[Infinity,Infinity,Infinity], max:[-Infinity,-Infinity,-Infinity] };
  for(let i=0;i<p.positions.length;i+=3) for(let k=0;k<3;k++) {
    p.box.min[k]=Math.min(p.box.min[k],p.positions[i+k]); p.box.max[k]=Math.max(p.box.max[k],p.positions[i+k]);
  }
}
function triangle(I, P, a,b,c, facing) {
  const n = cross(sub(P.slice(b*3,b*3+3),P.slice(a*3,a*3+3)),sub(P.slice(c*3,c*3+3),P.slice(a*3,a*3+3)));
  I.push(...(dot(n,facing)>=0 ? [a,b,c] : [a,c,b]));
}
function frame(angle, elevation) {
  const along=[Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)];
  const right=[Math.cos(angle),0,-Math.sin(angle)];
  return { along, right, normal:unit(cross(along,right)) };
}
function at(base, f, x,y,z) { return add(base,add(mul(f.right,x),add(mul(f.along,y),mul(f.normal,z)))); }

// Smooth leaf blades are lenticular solids, not alpha-cutout planes.
function blade(mat, base, length, width, angle, elevation, shape='oval', bend=.075) {
  const f=frame(angle,elevation), P=[], U=[], I=[];
  const rows=[0,.09,.26,.48,.70,.89,1], cols=[-1,0,1], n=rows.length*cols.length;
  for(const side of [1,-1]) for(const t of rows) for(const q of cols) {
    let profile = Math.pow(Math.sin(Math.PI*t),shape==='lance' ? 1.13 : .66);
    if(shape==='ribbon') profile = Math.pow(Math.sin(Math.PI*(.12+.88*t)),.38)*(1-.48*t);
    const ridge = Math.sin(Math.PI*t)*(1-q*q)*width*.115;
    const thick = side*.007*width*Math.sin(Math.PI*t);
    P.push(...at(base,f,q*width*.5*profile,length*t,length*bend*Math.sin(Math.PI*t)+ridge+thick));
    U.push(.5+q*.5,t);
  }
  for(let s=0;s<2;s++) for(let r=0;r<rows.length-1;r++) for(let c=0;c<2;c++) {
    const a=s*n+r*3+c,b=a+1,d=a+3,e=d+1, face=mul(f.normal,s===0?1:-1);
    triangle(I,P,a,b,e,face); triangle(I,P,a,e,d,face);
  }
  for(let r=0;r<rows.length-1;r++) for(const c of [0,2]) {
    const a=r*3+c,b=a+3,face=mul(f.right,c===0?-1:1);
    triangle(I,P,a,b,b+n,face);triangle(I,P,a,b+n,a+n,face);
  }
  return mesh(mat,P,U,I);
}

// Rounded, genuinely notched arrowhead/heart outlines with cupped upper and lower surfaces.
function lobed(mat, base, length,width,angle,elevation,heart=false) {
  const f=frame(angle,elevation), P=[],U=[],I=[];
  const outline = heart ? [
    [0,1],[.22,.88],[.40,.64],[.50,.33],[.49,.08],[.38,-.10],[.22,-.11],[.08,-.035],[0,.045],
    [-.08,-.035],[-.22,-.11],[-.38,-.10],[-.49,.08],[-.50,.33],[-.40,.64],[-.22,.88],
  ] : [
    [0,1],[.12,.88],[.23,.63],[.35,.32],[.48,-.13],[.46,-.27],[.36,-.28],[.17,-.12],[0,.025],
    [-.17,-.12],[-.36,-.28],[-.46,-.27],[-.48,-.13],[-.35,.32],[-.23,.63],[-.12,.88],
  ];
  const count=outline.length+1;
  for(const side of [1,-1]) {
    for(const [x,y] of outline) {
      P.push(...at(base,f,x*width,y*length,Math.sin(Math.max(0,y)*Math.PI)*length*.055+side*width*.006));
      U.push(x+.5,(y+.3)/1.3);
    }
    P.push(...at(base,f,0,length*.34,length*.075+side*width*.035)); U.push(.5,.49);
  }
  for(let s=0;s<2;s++) for(let j=0;j<outline.length;j++) {
    triangle(I,P,s*count+outline.length,s*count+j,s*count+(j+1)%outline.length,mul(f.normal,s===0?1:-1));
    const a=j,b=(j+1)%outline.length,c=b+count,d=a+count;
    if(s===0) { I.push(a,d,c,a,c,b); }
  }
  return mesh(mat,P,U,I);
}

function tube(mat, path, radius, endRadius=radius*.7, sides=5) {
  const P=[],U=[],I=[];
  for(let j=0;j<path.length;j++) {
    const tangent=unit(sub(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]));
    const x=unit(cross(tangent,Math.abs(tangent[1])>.9?[1,0,0]:[0,1,0])), z=cross(tangent,x);
    const r=radius+(endRadius-radius)*j/(path.length-1);
    for(let i=0;i<sides;i++) { const a=TAU*i/sides; P.push(...add(path[j],add(mul(x,Math.cos(a)*r),mul(z,Math.sin(a)*r)))); U.push(i/sides,j/(path.length-1)); }
  }
  for(let j=0;j<path.length-1;j++) for(let i=0;i<sides;i++) {
    const a=j*sides+i,b=j*sides+(i+1)%sides,c=b+sides,d=a+sides; I.push(a,b,c,a,c,d);
  }
  const bot=P.length/3; P.push(...path[0],...path[path.length-1]);U.push(.5,0,.5,1);
  for(let i=0;i<sides;i++) { I.push(bot,(i+1)%sides,i);const a=(path.length-1)*sides+i,b=(path.length-1)*sides+(i+1)%sides;I.push(bot+1,a,b); }
  return mesh(mat,P,U,I);
}
function pebble(mat, center, rx,ry,rz, sides=6) {
  const P=[],U=[],I=[];
  for(let j=0;j<=3;j++) for(let i=0;i<sides;i++) {
    const a=TAU*i/sides,t=Math.PI*j/3;
    P.push(center[0]+rx*Math.sin(t)*Math.cos(a),center[1]+ry*Math.cos(t),center[2]+rz*Math.sin(t)*Math.sin(a));U.push(i/sides,j/3);
  }
  for(let j=0;j<3;j++) for(let i=0;i<sides;i++) { const a=j*sides+i,b=j*sides+(i+1)%sides;I.push(a,b,b+sides,a,b+sides,a+sides); }
  return mesh(mat,P,U,I);
}

// Three separate, softly rounded opaque petals, with a warm yellow pollen eye.
function flower(center, size, angle, petalMat=3) {
  for(let p=0;p<3;p++) {
    const f=frame(angle+p*TAU/3,.34),P=[],U=[],I=[],n=10;
    for(const side of [1,-1]) {
      for(let j=0;j<n;j++) { const a=TAU*j/n,x=Math.sin(a)*size*.57,y=(1-Math.cos(a))*size*.59+.002;
        P.push(...at(center,f,x,y,size*(.12+.14*y/size)+side*.001));U.push(.5+x/(size*1.2),y/(size*1.3)); }
      P.push(...at(center,f,0,size*.58,size*.25+side*.002));U.push(.5,.5);
    }
    for(let s=0;s<2;s++) for(let j=0;j<n;j++) triangle(I,P,s*(n+1)+n,s*(n+1)+j,s*(n+1)+(j+1)%n,mul(f.normal,s===0?1:-1));
    for(let j=0;j<n;j++) {
      const a=j,b=(j+1)%n,c=b+n+1,d=a+n+1;
      const face=sub(mix(P.slice(a*3,a*3+3),P.slice(b*3,b*3+3),.5),at(center,f,0,size*.59,size*.2));
      triangle(I,P,a,b,c,face);triangle(I,P,a,c,d,face);
    }
    mesh(petalMat,P,U,I);
  }
  pebble(4,add(center,[0,size*.22,0]),size*.28,size*.22,size*.28,5);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128,(u,v)=>{
      const x=Math.abs(u-.5), rib=Math.exp(-Math.pow(x/.014,2));
      const lateral=Math.exp(-Math.pow(Math.sin((v-x*.88)*Math.PI*10)/.13,2))*(x>.04?1:0);
      const parallel=Math.exp(-Math.pow(Math.sin((x+.09*Math.sin(Math.PI*v))*Math.PI*9)/.09,2));
      const shade=.91+.065*Math.sin(Math.PI*v)-.05*Math.pow(x*2,2)+rib*.075+lateral*.035+parallel*.018;
      return PALETTE.ivory.map(c=>c*shade);
    }),
    texture(128,(u,v)=>{
      const dotty=Math.pow(Math.max(0,Math.sin(u*TAU*19)*Math.sin(v*TAU*23)),12);
      return mix(PALETTE.white,PALETTE.butter,.035+.045*dotty).map(c=>c*(.97+.03*Math.sin(Math.PI*v)));
    }),
    texture(128,(u,v)=>{
      const row=Math.floor(v*15),x=((u*11+(row%2)*.5)%1)-.5,y=((v*15)%1)-.5;
      const r=Math.hypot(x,y),edge=Math.min(1,Math.max(0,(r-.24)*3));
      const c=mix(PALETTE.butter,PALETTE.brass,edge*.7);
      return scaled(c,[1,.94,.64]).map(t=>t*(.97+.035*Math.cos((x+y)*5)));
    }),
  ]);
  return sharedTextures;
}

function fit(start,row) {
  const parts=allParts().slice(start),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of parts) for(let k=0;k<3;k++) { min[k]=Math.min(min[k],p.box.min[k]);max[k]=Math.max(max[k],p.box.max[k]); }
  const wanted=[row.w,row.h,row.d],scale=wanted.map((v,k)=>v/(max[k]-min[k]));
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-min[k])*scale[k]-(k===1?0:wanted[k]/2);
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k]));for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    bounds(p);
  }
}

export default async function make(row) {
  const spec=SPECIES.find(s=>row.short.includes(s.key)||row.name.split(' · ')[0]===s.ko);
  if(!spec) throw new Error('Unrecognised nat051 wetland species: '+row.name);
  const spread=/넓게|002-v1/.test(row.name+' '+row.short), rng=random(spec.key+(spread?':wide':':basic'));
  const start=allParts().length, shoots=[],count=spread?4:3;
  const green=scaled(PALETTE.sage,spec.green);
  for(let s=0;s<count;s++) {
    const a=spec.angle+s*TAU/count+(rng()-.5)*.4,r=(spec.shape==='ribbon'?(spread?.31:.25):(spread?.19:.115))*(s===0?.65:1);
    shoots.push([Math.sin(a)*r,0,Math.cos(a)*r]);
  }
  for(let s=0;s<shoots.length;s++) {
    const root=shoots[s],leaves=spec.shape==='ribbon'?6:4;
    for(let j=0;j<leaves;j++) {
      const a=spec.angle+j*TAU/leaves+s*1.7+(rng()-.5)*.65;
      const length=spec.length*(.79+rng()*.32), width=spec.width*(.88+rng()*.23);
      const elevation=spec.elevation+(rng()-.5)*.57+(j===0?.20:-.08);
      const petiole=spec.shape==='ribbon'?.015:.24+rng()*.17+(j===0?.055:0);
      const end=add(root,[Math.sin(a)*petiole*.60,petiole,Math.cos(a)*petiole*.60]);
      const mid=mix(root,end,.5);mid[1]+=.035;
      if(spec.shape!=='ribbon') tube(2,[root,mid,end],.0062,.0038);
      const m=(j+s)%4===0?1:0;
      if(spec.shape==='arrow'||spec.shape==='heart') lobed(m,end,length,width,a,elevation,spec.shape==='heart');
      else blade(m,end,length,width,a,elevation,spec.shape,spec.shape==='ribbon'?.105:.075);
    }
    if(spec.shape==='ribbon'&&s>0) tube(5,[shoots[s-1],add(root,[0,.004,0])],.010,.007,5);
  }
  if(spec.bloom==='panicle') {
    const n=2;
    for(let s=0;s<n;s++) {
      const root=shoots[s],lean=spec.angle+s*2.2,top=add(root,[Math.sin(lean)*.07,1.10-rng()*.08,Math.cos(lean)*.07]);
      tube(2,[root,mix(root,top,.53),top],.0058,.0026);
      for(let tier=0;tier<2;tier++) for(let k=0;k<3;k++) {
        const a=lean+tier*.9+k*TAU/3,node=mix(root,top,.70+tier*.19),reach=.205-tier*.04;
        const tip=add(node,[Math.sin(a)*reach,.045+rng()*.035,Math.cos(a)*reach]);
        tube(2,[node,tip],.0028,.0014,4);
        flower(tip,.032, a,spec.pink?6:3);
      }
      pebble(1,top,.009,.017,.009,5);
    }
  } else if(spec.bloom==='whorl') {
    for(let s=0;s<(spread?3:2);s++) {
      const root=shoots[s],a=spec.angle+s*2.3,top=add(root,[Math.sin(a)*.085,.94-s*.055,Math.cos(a)*.085]);
      tube(2,[root,mix(root,top,.5),top],.0065,.0038);
      for(let j=0;j<3;j++) {
        const angle=a+j*TAU/3,node=mix(root,top,.77+j*.08),tip=add(node,[Math.sin(angle)*.06,.024,Math.cos(angle)*.06]);
        tube(2,[node,tip],.0031,.002,4);flower(tip,.049,angle);
      }
      pebble(1,top,.013,.024,.013,5);
    }
  } else if(spec.bloom==='club'||spec.bloom==='spathe') {
    for(let s=0;s<(spread?3:2);s++) {
      const root=shoots[s],a=spec.angle+s*2.4,head=add(root,[Math.sin(a)*.07,.82-s*.045,Math.cos(a)*.07]);
      tube(2,[root,mix(root,head,.55),head],.009,.005);
      if(spec.bloom==='club') {
        const collar=add(head,[Math.sin(a)*.023,.15,Math.cos(a)*.023]),tip=add(collar,[Math.sin(a)*.022,.12,Math.cos(a)*.022]);
        tube(3,[head,collar],.010,.008,6);tube(4,[collar,tip],.014,.009,7);
        pebble(4,tip,.010,.014,.010,6);
      } else {
        const big=spec.key.startsWith('lysichiton'),l=big?.33:.27,w=big?.28:.27;
        const facing=Math.PI+(s===0?-.15:(s%2?.9:-.9));
        lobed(spec.yellow?7:3,head,l,w,facing,1.06,true);
        const tip=add(head,[Math.sin(a)*.025,big?.22:.16,Math.cos(a)*.025]);
        tube(4,[add(head,[0,.025,0]),tip],big?.020:.018,big?.014:.012,7);
        pebble(4,tip,.013,.017,.013,6);
      }
    }
  }
  fit(start,row);
  const points=allParts().slice(start).reduce((n,p)=>n+p.positions.length/3,0);
  if(points>2500) throw new Error('nat051 point budget exceeded: '+points+' '+row.short);
  return {
    materials:[
      {name:'Mature living green · '+spec.ko,color:rgba(green),texture:0},
      {name:'Young folded leaf',color:rgba(green.map((c,k)=>c*[1.08,1.035,.96][k])),texture:0},
      {name:'Curved green petioles',color:rgba(green.map((c,k)=>c*[.79,.89,.76][k])),texture:0},
      {name:'Warm white opaque petals and spathes',color:rgba(PALETTE.white),texture:1},
      {name:'Golden pollen and knobbled spadix',color:rgba(PALETTE.white),texture:2},
      {name:'Short natural runners',color:rgba(PALETTE.brass)},
      {name:'Blush white water plantain flowers',color:rgba(mix(PALETTE.white,PALETTE.blush,.22)),texture:1},
      {name:'Clear yellow skunk cabbage spathe',color:rgba(scaled(PALETTE.butter,[1,1,.57])),texture:1},
    ],
    textures:await textures(),
    bake:{strength:.36,far:Math.max(.05,row.h*.18)},
  };
}
