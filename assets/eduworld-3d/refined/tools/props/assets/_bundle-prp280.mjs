// The three source trees retain their own geometry bounds, colours and guard layouts.
// Only this bundle's entrypoints import this helper; no shared kit changes are needed.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, metalTexture, drawing } from '../../style.mjs';
import { original, components } from './_bundle-prp280-source.mjs';

const srgb = v => Math.round(255 * (v <= 0.0031308 ? 12.92*v : 1.055*Math.pow(v, 1/2.4)-0.055));
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255,v)).toString(16).padStart(2,'0')).join('');
const bound = P => ({min:[0,1,2].map(k=>Math.min(...P.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...P.filter((_,i)=>i%3===k)))});
const unit = v => {const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function mesh(material, vertices, indices, uv) {
  const positions=vertices.flat(), normals=vertices.map(()=>[0,0,0]);
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=indices.slice(i,i+3),n=cross(vertices[b].map((v,k)=>v-vertices[a][k]),vertices[c].map((v,k)=>v-vertices[a][k]));
    for(const id of [a,b,c])for(let k=0;k<3;k++)normals[id][k]+=n[k];
  }
  const part={material,positions,normals:normals.flatMap(unit),indices,uvs:uv||vertices.flatMap(v=>[v[0]*2,v[1]*2]),box:bound(positions)};
  allParts().push(part);return part;
}

function sourceMesh(material, p, c, {round=0}={}) {
  const map=new Map(), remap=new Map(),vertices=[];
  for(const id of c.ids){
    const v=p.positions.slice(id*3,id*3+3),key=v.map(x=>x.toFixed(6)).join(',');
    if(!map.has(key)){map.set(key,vertices.length);vertices.push(v);}
    remap.set(id,map.get(key));
  }
  let indices=[];
  for(let i=0;i<p.indices.length;i+=3)if(remap.has(p.indices[i]))indices.push(...p.indices.slice(i,i+3).map(id=>remap.get(id)));
  if(round){
    const center=[0,1,2].map(k=>vertices.reduce((s,v)=>s+v[k],0)/vertices.length);
    const radius=vertices.reduce((s,v)=>s+Math.hypot(...v.map((x,k)=>x-center[k])),0)/vertices.length;
    for(let pass=0;pass<round;pass++){
      const mids=new Map(),next=[];
      const midpoint=(a,b)=>{
        const key=a<b?`${a}:${b}`:`${b}:${a}`;
        if(mids.has(key))return mids.get(key);
        const d=unit(vertices[a].map((v,k)=>(v+vertices[b][k])/2-center[k])),id=vertices.length;
        vertices.push(d.map((v,k)=>center[k]+v*radius));mids.set(key,id);return id;
      };
      for(let i=0;i<indices.length;i+=3){const[a,b,c]=indices.slice(i,i+3),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);}
      indices=next;
    }
    const b=bound(vertices.flat());
    for(const v of vertices)for(let k=0;k<3;k++)v[k]=c.min[k]+(v[k]-b.min[k])/(b.max[k]-b.min[k])*c.size[k];
  }
  // Grain follows the long dimension of each wooden part.
  const axis=c.size.indexOf(Math.max(...c.size)),side=axis===0?2:0;
  let uvs=vertices.flatMap(v=>[v[axis]/0.55,v[side]/0.22]);
  if(round){
    uvs=vertices.flatMap(v=>{
      const n=unit(v.map((x,k)=>(x-c.center[k])/(c.size[k]/2)));
      return [(Math.atan2(n[2],n[0])+Math.PI)/Math.PI,Math.acos(Math.max(-1,Math.min(1,n[1])))/Math.PI*1.5+c.index*0.13];
    });
    // Duplicate just the seam vertices to keep the leaf markings undistorted.
    const duplicates=new Map();
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3),us=tri.map(id=>uvs[id*2]);
      if(Math.max(...us)-Math.min(...us)>1)for(let j=0;j<3;j++)if(us[j]<1){
        const old=tri[j];
        if(!duplicates.has(old)){
          const id=vertices.length;vertices.push([...vertices[old]]);uvs.push(uvs[old*2]+2,uvs[old*2+1]);duplicates.set(old,id);
        }
        indices[i+j]=duplicates.get(old);
      }
    }
  }
  return mesh(material,vertices,indices,uvs);
}

function ring(material,cx,cy,cz,rx,rz,tube,{segments=32,sides=6}={}){
  const vertices=[],uv=[],indices=[];
  for(let i=0;i<=segments;i++)for(let j=0;j<=sides;j++){
    const a=i/segments*Math.PI*2,b=j/sides*Math.PI*2;
    vertices.push([cx+(rx+tube*Math.cos(b))*Math.cos(a),cy+tube*Math.sin(b),cz+(rz+tube*Math.cos(b))*Math.sin(a)]);
    uv.push(i/segments*3,j/sides);
  }
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;indices.push(a,a+1,b,b,a+1,b+1);}
  return mesh(material,vertices,indices,uv);
}

function atlasDecal(material,at,w,h,face,tile){
  const p=decal(material,...at,w,h,face),[x,y,tw,th]=tile;
  p.uvs=p.uvs.map((v,i)=>i%2?y+v*th:x+v*tw);return p;
}

function bolt(mat,at,axis='z',radius=0.009){
  if(radius>=0.006)cylinder(mat,...at,radius*1.38,0.002,{axis,seg:8,res:9});
  return cylinder(mat,...at,radius,0.006,{axis,seg:6,res:9});
}

function grainUV(part,axis){
  part.uvs=[];
  for(let i=0;i<part.positions.length;i+=3){
    const across=[0,1,2].filter(k=>k!==axis).sort((a,b)=>Math.abs(part.normals[i+a])-Math.abs(part.normals[i+b]))[0];
    part.uvs.push(part.positions[i+axis]/0.55,part.positions[i+across]/0.2);
  }
}

function barkKnots(mat,p,trunk){
  const ids=new Set(trunk.ids);
  const front=(x,y)=>{
    let z=-Infinity;
    for(let i=0;i<p.indices.length;i+=3){
      if(!ids.has(p.indices[i]))continue;
      const [a,b,c]=p.indices.slice(i,i+3).map(id=>p.positions.slice(id*3,id*3+3));
      const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
      if(Math.abs(den)<1e-10)continue;
      const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den;
      const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;
      if(u>=0&&v>=0&&u+v<=1)z=Math.max(z,u*a[2]+v*b[2]+(1-u-v)*c[2]);
    }
    return z;
  };
  for(const [y,dx]of[[0.43,0.014],[1.22,0.012]]){
    const verts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
      const x=trunk.center[0]+dx+a*0.0115,yy=y+b*0.032;return[x,yy,front(x,yy)+0.0003];
    });
    if(verts.every(v=>Number.isFinite(v[2]))){
      const q=mesh(mat,verts,[0,1,2,0,2,3],[0.75,1,1,1,1,0.5,0.75,0.5]);q.decal=true;
    }
  }
}

function woodGuard(parts,wood,hardware,atlas,plaque){
  const post=parts.filter(c=>c.index>=8&&c.index<=11);
  const rails=parts.filter(c=>c.index>=12);
  for(const c of [...post,...rails]){
    const p=roundedBox(wood,...c.center,c.size[0],c.size[1],c.size[2],0.004,{seg:1,res:3,uv:0.55});
    grainUV(p,c.size.indexOf(Math.max(...c.size)));
  }
  for(const c of post){
    atlasDecal(atlas,[c.center[0],c.max[1]+0.0004,c.center[2]],c.size[0]*0.85,c.size[2]*0.85,'up',[0.5,0.5,0.25,0.5]);
    for(const y of [0.17441345,0.54312187,0.93351907]){
      const front=c.center[2]>0;
      bolt(hardware,[c.center[0],y,c.center[2]+(front?1:-1)*(c.size[2]/2+0.001)],'z');
      bolt(hardware,[c.center[0]+(c.center[0]>0?1:-1)*(c.size[0]/2+0.001),y,c.center[2]],'x');
    }
  }
  const c=plaque;
  roundedBox(c.material,...c.center,...[c.size[0],c.size[1],c.size[2]],0.008,{seg:1,res:3});
  atlasDecal(atlas,[c.center[0],c.center[1],c.max[2]+0.0006],c.size[0]*0.92,c.size[1]*0.89,'+z',[0,0,0.5,0.5]);
  for(const dx of [-0.107,0.107])bolt(hardware,[c.center[0]+dx,c.center[1]+0.055,c.max[2]+0.0008],'z',0.005);
}

function triangleDetails(p,parts,hardware,green,tie,atlas,cream,trunk){
  const legs=parts.filter(c=>c.index<3);
  for(const c of legs){
    const vertices=[...new Map(c.ids.map(i=>{const v=p.positions.slice(i*3,i*3+3);return[v.map(x=>x.toFixed(6)).join(','),v];})).values()];
    const end=upper=>[0,1,2].map(k=>{
      const vs=vertices.filter(v=>upper?v[1]>c.max[1]-0.08:v[1]<c.min[1]+0.08);
      return vs.reduce((s,v)=>s+v[k],0)/vs.length;
    });
    const a=end(false),b=end(true),dir=unit(b.map((v,k)=>v-a[k]));
    const at=y=>a.map((v,k)=>v+(b[k]-v)*(y-a[1])/(b[1]-a[1]));
    const top=at(1.15),cap=ring(green,...top,0.0298,0.0298,0.0025,{segments:12,sides:4});
    transform(cap,{rotX:Math.asin(dir[2])*180/Math.PI,rotZ:Math.atan2(-dir[0],dir[1])*180/Math.PI,about:top});
    for(const yy of [0.264,0.925]){
      const v=at(yy);bolt(hardware,[v[0],yy,v[2]+0.028],'z',0.009);
    }
  }
  const cx=trunk.center[0],cz=trunk.center[2];
  roundedBox(cream,cx,1.024,cz+0.114,0.118,0.085,0.01,0.007,{seg:1,res:3});
  atlasDecal(atlas,[cx,1.024,cz+0.1195],0.112,0.078,'+z',[0.5,0,0.5,0.5]);
  // The small identification tab is fixed directly to the original trunk strap.
  roundedBox(tie,cx,1.066,cz+0.107,0.026,0.045,0.014,0.003,{seg:1,res:3});
}

function circularGuard(p,cs,metal,base,hardware,atlas,cream){
  const bars=cs.filter(c=>c.index<8),hoops=cs.filter(c=>c.index>=8);
  for(const c of bars)sourceMesh(metal,p,c);
  for(const c of hoops){
    const tube=c.size[1]/2;
    ring(metal,...c.center,c.size[0]/2-tube,c.size[2]/2-tube,tube);
  }
  const center=hoops[0].center;
  // Preserve the original pale blue ground collar and its existing trunk opening.
  const bx=center[0],bz=center[2];
  for(const c of bars){
    const dx=c.center[0]-bx,dz=c.center[2]-bz,len=Math.hypot(dx,dz);
    const x=c.center[0]+dx/len*0.012,z=c.center[2]+dz/len*0.012;
    cylinder(metal,c.center[0],0.038,c.center[2],0.024,0.022,{seg:8,res:3});
    bolt(hardware,[x,0.05,z],'y',0.007);
  }
  // A narrow overlapping split clamp and service bolts retain the circular silhouette.
  for(const c of hoops){
    const z=c.center[2]+c.size[2]/2;
    roundedBox(metal,bx,c.center[1],z-0.004,0.083,0.049,0.012,0.005,{seg:1,res:3});
    for(const x of [-0.025,0.025])bolt(hardware,[bx+x,c.center[1],z+0.003],'z',0.006);
  }
  roundedBox(cream,bx,0.818,bz+0.358,0.19,0.116,0.014,0.008,{seg:1,res:3});
  atlasDecal(atlas,[bx,0.818,bz+0.3655],0.18,0.106,'+z',[0,0,0.5,0.5]);
  for(const x of [-0.079,0.079])bolt(hardware,[bx+x,0.851,bz+0.366],'z',0.005);
  // Small drainage channels are surface marks on the existing base rather than extra grating.
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=bx+Math.cos(a)*0.409,z=bz+Math.sin(a)*0.409;
    const q=roundedBox(metal,x,0.0288,z,0.022,0.001,0.004,0.0004,{seg:1,res:3});
    transform(q,{rotY:-a*180/Math.PI,about:[x,0.0288,z]});
  }
}

export default async function make(row){
  const src=original(row.short),descs=src.parts.map(p=>({p,cs:components(p)}));
  const tree=descs.find(x=>x.p.material===0),trunk=tree.cs[0],isWood=row.short.endsWith('002'),isTriangle=row.short.endsWith('003');
  const materials=[],textures=[];
  const add=(name,color,texture)=>{materials.push({name,color:[...color,1],...(texture===undefined?{}:{texture})});return materials.length-1;};
  const color=c=>{
    const m=src.json.materials[c.material].pbrMetallicRoughness||{},metal=m.metallicFactor||0,f=m.baseColorFactor||[1,1,1,1];
    return c.palette[0].map((v,k)=>v*f[k]*(metal>0.3?1-metal:1));
  };
  const woodColor=color(trunk).map(srgb),creamColor=isWood?color(descs.find(x=>x.p.material===2).cs[0]):PALETTE.ivory.map(v=>Math.pow((v/255+0.055)/1.055,2.4));
  textures.push(await woodTexture({base:woodColor,grain:0.048},{size:128,marks:true,seed:280}));
  textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff"/><g fill="#f8faf5" stroke="#edf3e8" stroke-width="1.5" opacity=".65">${Array.from({length:18},(_,i)=>{const x=17+(i*61)%225,y=17+(i*83)%225;return `<g transform="rotate(${i*137%180-90} ${x} ${y})"><path d="M${x-10} ${y+6}q-2-19 18-16q2 17-18 16z"/><path d="M${x-9} ${y+5}l16-13" fill="none"/></g>`;}).join('')}</g></svg>`,256,256));
  textures.push(await metalTexture([252,252,252],{size:64,seed:280}));
  const paper=hex(creamColor.map(srgb)),woodHex=hex(woodColor);
  textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${paper}"/><g fill="#467d59" font-family="WenQuanYi Zen Hei" text-anchor="middle"><rect x="8" y="8" width="240" height="112" rx="12" fill="none" stroke="#8aa774" stroke-width="3"/><path d="M119 49q-24-29-36-4q12 17 36 4q-2-30 27-28q2 25-27 28m0-5v19" fill="none" stroke="#638e61" stroke-width="5"/><text x="128" y="93" font-size="27">나무를 아껴요</text><text x="384" y="45" font-size="27">수목 보호</text><text x="384" y="83" font-size="24">관리 02</text><path d="M286 102h196" stroke="#96aa8b" stroke-width="2"/></g><rect x="256" y="128" width="128" height="128" fill="${woodHex}"/><g fill="none" stroke="#986438" stroke-width="2" opacity=".35">${[12,24,37,51,65,79].map(r=>`<ellipse cx="306" cy="191" rx="${r}" ry="${r*.8}"/>`).join('')}</g><rect x="384" y="128" width="128" height="128" fill="${woodHex}"/><g fill="none" stroke="#9b673c" opacity=".35"><path d="M447 134q-32 52 0 116q32-56 0-116m0 23q-15 33 0 68q15-33 0-68m-39-18q-10 55 2 103m74-104q12 52-1 103" stroke-width="3"/></g></svg>`,512,256));
  const WOOD=add('Original warm wood — fine grain',[1,1,1],0);
  const LEAF=add('Original leaf green',color(tree.cs[2]),1),TOP=add('Original mint crown',color(tree.cs[7]),1);
  const STEEL=add('Dull galvanized fasteners',PALETTE.steel.map(v=>v/255*0.45),2);
  const ATLAS=add('Shared care signs and wood end grain',[1,1,1],3),CREAM=add('Original ivory sign',creamColor);
  for(const c of tree.cs.slice(0,8))sourceMesh([2,4,6].includes(c.index)?LEAF:c.index===7?TOP:WOOD,tree.p,c,{round:[2,4,6,7].includes(c.index)?2:0});
  barkKnots(ATLAS,tree.p,trunk);
  if(isWood){
    const plaque=descs.find(x=>x.p.material===2).cs[0];
    woodGuard(tree.cs,WOOD,STEEL,ATLAS,{...plaque,material:CREAM});
  }else if(isTriangle){
    const frame=descs.find(x=>x.p.material===1),POLE=add('Original teal pole paint',color(frame.cs[0]),2),BRACE=add('Original warm grey cross braces',color(frame.cs[3]),2),TIE=add('Original green flexible tie',color(frame.cs[5]),2);
    for(const c of frame.cs)sourceMesh(c.index<3?POLE:c.index<5?BRACE:TIE,frame.p,c);
    for(const c of tree.cs.slice(8))sourceMesh(TOP,tree.p,c);
    triangleDetails(frame.p,frame.cs,STEEL,POLE,TIE,ATLAS,CREAM,trunk);
  }else{
    const frame=descs.find(x=>x.p.material===1),METAL=add('Original navy steel cage',color(frame.cs[0]),2),BASE=add('Original pale blue ground collar',color(tree.cs[8]),2);
    sourceMesh(BASE,tree.p,tree.cs[8]);
    circularGuard(frame.p,frame.cs,METAL,BASE,STEEL,ATLAS,CREAM);
  }
  // Match the catalog exactly, including the original slightly offset guard around its tree.
  const ps=allParts(),b=bound(ps.flatMap(p=>p.positions)),target=[row.w,row.h,row.d];
  const scale=target.map((s,k)=>s/(b.max[k]-b.min[k]));
  for(const p of ps){
    for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-(k===1?b.min[k]:(b.min[k]+b.max[k])/2))*scale[k];
    for(let i=0;i<p.normals.length;i+=3){const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k]));p.normals.splice(i,3,...n);}
    p.box=bound(p.positions);
  }
  const points=ps.reduce((s,p)=>s+p.positions.length/3,0);
  if(points>6000)throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return {materials,textures,bake:{strength:0.1}};
}
