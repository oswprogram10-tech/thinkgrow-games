// Six workers: source-derived body components keep their exact pose, silhouette,
// skin, hair and uniform colours. Only small attached details are added.
import { allParts, roundedBox, decal, cylinder, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { loadGlb, components, bounds, ORIGINALS } from './_bundle-prp213-source.mjs';

const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = n => { const length=Math.hypot(...n)||1; return n.map(v=>v/length); };
const rgb = hex => hex.match(/../g).map(v=>parseInt(v,16)/255);
const opts = { seg:1, res:10, uv:.14 };

async function atlas() {
  const ink = '#56585c', white = '#f6f6f2', grey = '#bababa';
  const text = (s,y=73,size=28) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${ink}">${s}</text>`;
  const edge = '<rect x="8" y="8" width="112" height="112" rx="9" fill="none" stroke="#b0b0b0" stroke-width="2" stroke-dasharray="5 4"/>';
  const tiles = [
    `<rect x="9" y="12" width="110" height="104" rx="9" fill="#f8f4e8"/><path d="M23 31h26m-13-8v17" stroke="${ink}" stroke-width="5"/>${text('정비',83,34)}${text('01',109,18)}`,
    `<rect x="9" y="12" width="110" height="104" rx="9" fill="#f8f4e8"/><path d="M24 33h25m-8-8 10 8-10 8" fill="none" stroke="${ink}" stroke-width="4"/>${text('물류',83,34)}${text('02',109,18)}`,
    `<rect x="9" y="12" width="110" height="104" rx="9" fill="#f8f4e8"/><path d="m34 19-8 18h12l-5 12 18-23H38l6-7" fill="${ink}"/>${text('용접',83,34)}${text('03',109,18)}`,
    `${edge}${text('안전',60,31)}${text('제일',96,31)}`,
    `<path d="M58 0v128m12-128v128" stroke="${grey}" stroke-width="5"/>${Array.from({length:12},(_,i)=>`<path d="M57 ${i*11+3}h14" stroke="${ink}" stroke-width="3"/>`).join('')}`,
    `<path d="M29 18v92m70-92v92" stroke="${grey}" stroke-width="2"/>${Array.from({length:5},(_,i)=>`<path d="m29 ${25+i*17} 70 11m-70 0 70-11" stroke="${grey}" stroke-width="5"/><circle cx="24" cy="${30+i*17}" r="3" fill="${ink}"/><circle cx="104" cy="${30+i*17}" r="3" fill="${ink}"/>`).join('')}`,
    `${edge}<path d="M10 31h108" stroke="${grey}" stroke-width="3"/>`,
    `${Array.from({length:6},(_,i)=>`<rect x="16" y="${17+i*17}" width="96" height="6" rx="3" fill="${ink}"/>`).join('')}`,
    `<rect x="7" y="7" width="114" height="114" rx="9" fill="${ink}"/><rect x="14" y="14" width="100" height="68" rx="4" fill="#7cb1bc"/><path d="m23 62 16-23 13 12 17-23 21 16" fill="none" stroke="${white}" stroke-width="5"/>${text('OK',108,22)}`,
    `${Array.from({length:22},(_,i)=>`<rect x="${10+i*5}" y="20" width="${i%3===0?3:1}" height="65" fill="${ink}"/>`).join('')}${text('분류 02',111,23)}`,
    `<path d="m-15 98 96-113h25L-1 112z" fill="#ffffff"/><path d="m31 142 112-129v13L44 142z" fill="#e8eeee"/><path d="M7 117h114" stroke="#c2d0d0" stroke-width="2"/>`,
    `<path d="m64 15 51 94H13z" fill="none" stroke="${ink}" stroke-width="7"/><path d="M64 45v31" stroke="${ink}" stroke-width="8"/><circle cx="64" cy="92" r="5" fill="${ink}"/>`,
    `<path d="M15 17h98v82q-49 24-98 0z" fill="none" stroke="${grey}" stroke-width="3" stroke-dasharray="5 4"/><path d="M18 32h92" stroke="${grey}" stroke-width="3"/><circle cx="64" cy="25" r="4" fill="${ink}"/>`,
    `<circle cx="64" cy="64" r="48" fill="none" stroke="${grey}" stroke-width="4"/><path d="M40 66h48M64 42v48" stroke="${ink}" stroke-width="10"/>`,
    `${edge}<path d="M10 37h108M42 39v77m43-77v77" stroke="${grey}" stroke-width="3" stroke-dasharray="5 4"/>`,
    `<path d="M17 28h94M17 101h94" stroke="${grey}" stroke-width="3"/>${text('함께 안전',75,25)}`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${white}"/>${tiles.map((tile,i)=>`<g transform="translate(${i%4*128} ${Math.floor(i/4)*128})">${tile}</g>`).join('')}</svg>`,512,512);
}

// Ray/triangle projection attaches seams to tapered limbs and clothing surfaces.
function surface(component,x,y,front=true) {
  const hits=[], P=component.positions;
  for (let i=0;i<P.length;i+=9) {
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=P.slice(i,i+9);
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if (Math.abs(den)<1e-12) continue;
    const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den, v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den;
    if(u>=-1e-5 && v>=-1e-5 && u+v<=1.00001) hits.push(u*az+v*bz+(1-u-v)*cz);
  }
  return hits.length ? (front?Math.max(...hits):Math.min(...hits)) : null;
}

export default async function make(row) {
  const original=loadGlb(`${ORIGINALS}/${row.short}.glb`), source=components(original);
  const isMechanic=row.short.includes('mechanical'), isParcel=row.short.includes('parcel'), isWelder=row.short.includes('welder');
  const shirt=source[13].colors[0][0], skin=source[37].colors[0][0], hair=source[40].colors[0][0];
  const materials=[], materialIds=new Map();
  const textures=[await fabricTexture(PALETTE.white,{size:128,seed:213}),await paintTexture(PALETTE.white,{size:128,seed:213,chips:1}),await metalTexture(PALETTE.white,{size:128,seed:213}),await atlas()];
  function material(hex,kind='plain',shade=1) {
    const key=`${hex}/${kind}/${shade}`;
    if(materialIds.has(key)) return materialIds.get(key);
    const color=rgb(hex).map((v,k)=>Math.min(1,v*shade/(kind==='plain'?1:PALETTE.white[k]/255)));
    const texture={cloth:0,leather:1,metal:2,atlas:3}[kind];
    const id=materials.length;
    materials.push({name:`Original #${hex} ${kind}${shade!==1?' detail':''}`,color:[...color,1],...(texture===undefined?{}:{texture})});
    materialIds.set(key,id); return id;
  }
  const mShirt=material(shirt,'cloth'), mSeam=material(shirt,'plain',.72), mLeather=material('9a6c3e','leather');
  const mStitch=material('9a6c3e','plain',1.22), mMetal=material('556d76','metal'), mDark=material('192632');
  const mIvory=material('daccaf'), mSole=material('192632','plain',.7);
  const sourceParts=[];
  for (const [ci,c] of source.entries()) {
    const oneColor=c.colors.length===1, hex=c.colors[0][0];
    const kind=hex===shirt || (hex==='192632' && ci!==0 && ci!==6 && ci<44)?'cloth':hex==='9a6c3e'?'leather':hex==='556d76'?'metal':'plain';
    const axisBox=c.indices.length===36 && [0,1,2].every(k=>new Set(c.positions.filter((_,i)=>i%3===k).map(v=>v.toFixed(5))).size===2);
    if(axisBox && oneColor) {
      const p=roundedBox(material(hex,kind),...c.bounds.center,...c.bounds.size,Math.min(.005,Math.min(...c.bounds.size)*.22),opts);
      sourceParts.push({component:ci,part:p}); continue;
    }
    // Weld positions within each source component. Averaged source normals soften
    // the original low-poly surfaces without changing any body's vertex bounds.
    const groups=new Map();
    for(let ti=0;ti<c.indices.length;ti+=3) {
      const ids=c.indices.slice(ti,ti+3), v=ids[0];
      const base=original.gltf.materials[c.source.material].pbrMetallicRoughness?.baseColorFactor || [1,1,1,1];
      const vertexColor=c.source.colors?c.source.colors.slice(v*c.source.colorSize,v*c.source.colorSize+3):[1,1,1];
      const color=vertexColor.map((value,k)=>Math.round(value*base[k]*255).toString(16).padStart(2,'0')).join('');
      const mat=material(color,oneColor?kind:(color===shirt?'cloth':'plain'));
      if(!groups.has(mat)) groups.set(mat,{material:mat,positions:[],normals:[],uvs:[],indices:[],vertices:new Map()});
      const part=groups.get(mat), a=c.source.positions.slice(ids[0]*3,ids[0]*3+3), b=c.source.positions.slice(ids[1]*3,ids[1]*3+3), d=c.source.positions.slice(ids[2]*3,ids[2]*3+3);
      const face=cross(b.map((v,k)=>v-a[k]),d.map((v,k)=>v-a[k]));
      for(const id of ids) {
        const position=c.source.positions.slice(id*3,id*3+3), key=position.map(v=>v.toFixed(6)).join(',');
        let index=part.vertices.get(key);
        if(index===undefined) { index=part.positions.length/3;part.vertices.set(key,index);part.positions.push(...position);part.normals.push(0,0,0);part.uvs.push(position[0]/.12,position[1]/.12); }
        const normal=c.source.normals?.slice(id*3,id*3+3) || unit(face);
        for(let k=0;k<3;k++) part.normals[index*3+k]+=normal[k];
        part.indices.push(index);
      }
    }
    for(const part of groups.values()) {
      for(let i=0;i<part.normals.length;i+=3) part.normals.splice(i,3,...unit(part.normals.slice(i,i+3)));
      part.box=bounds(part.positions); delete part.vertices; allParts().push(part); sourceParts.push({component:ci,part});
    }
  }

  function tile(mat,tileIndex,x,y,z,w,h,facing='+z') {
    const p=decal(mat,x,y,z,w,h,facing), u=tileIndex%4, v=Math.floor(tileIndex/4);
    p.uvs=p.uvs.map((value,i)=>(value*.976+.012+(i%2?v:u))/4);
    return p;
  }
  function patch(c,mat,index,x,y,w,h,front=true) {
    const z=surface(c,x,y,front); if(z===null) return;
    return tile(mat,index,x,y,z+(front?.0009:-.0009),w,h,front?'+z':'-z');
  }
  function line(c,mat,x0,y0,x1,y1,width=.002,front=true) {
    const z0=surface(c,x0,y0,front),z1=surface(c,x1,y1,front);
    if(z0===null || z1===null) return;
    const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy), nx=-dy/len*width/2,ny=dx/len*width/2,off=front?.001:-.001;
    const positions=[x0+nx,y0+ny,z0+off,x0-nx,y0-ny,z0+off,x1-nx,y1-ny,z1+off,x1+nx,y1+ny,z1+off];
    allParts().push({material:mat,positions,normals:Array.from({length:4},()=>[0,0,front?1:-1]).flat(),uvs:[0,0,1,0,1,1,0,1],indices:front?[0,1,2,0,2,3]:[0,2,1,0,3,2],box:bounds(positions),decal:true});
  }
  const torso=source[13], [tx,ty]=torso.bounds.center, [tw,th]=torso.bounds.size, top=torso.bounds.max[1];
  // Jacket: centre zip, folded collar, chest pockets, snap, shoulder seams.
  patch(torso,material(shirt,'atlas'),4,tx,ty+.006,.014,th*.7);
  for(const side of [-1,1]) {
    const x=tx+side*tw*.20, y=top-.075, z=surface(torso,x,y);
    if(z!==null) transform(roundedBox(mShirt,x,y,z+.002,tw*.15,.052,.006,.004,opts),{rotZ:side*24,about:[x,y,z]});
    patch(torso,material(shirt,'atlas'),12,tx+side*tw*.24,ty+.07,tw*.21,th*.19);
    line(torso,mSeam,tx+side*tw*.28,top-.045,tx+side*tw*.42,top-.065);
  }
  // Friendly Korean ID uses the original's ivory tag, wherever that tag sits.
  const badge=source.find(c=>c.colors[0][0]==='daccaf' && c.bounds.size[0]>.07 && c.bounds.size[0]<.11 && c.bounds.size[1]>.05 && c.bounds.center[1]<1.4);
  if(badge) {
    const [x,y]=badge.bounds.center,[w,h]=badge.bounds.size;
    // A thin stitched badge backing supports the print at the foremost surface.
    roundedBox(mIvory,x,y,badge.bounds.max[2]+.0001,w*.94,h*.94,.0014,.0006,opts);
    patch(badge,material('daccaf','atlas'),isMechanic?0:isParcel?1:2,x,y,w*.91,h*.9);
  }
  // Back yoke, short stitched seam and a small workwear inspection label.
  line(torso,mSeam,tx-tw*.35,top-.09,tx+tw*.35,top-.09,.002,false);
  line(torso,mSeam,tx,top-.10,tx,ty-th*.36,.0016,false);
  patch(torso,material(shirt,'atlas'),15,tx,ty+.08,tw*.45,th*.14,false);
  const cap=source.find(c=>c.colors[0][0]===shirt && c.bounds.center[1]>1.6 && c.bounds.size[0]>.3 && c.bounds.size[1]>.15);
  if(cap) {
    const [x,y]=cap.bounds.center,[w,h]=cap.bounds.size;
    patch(cap,material(shirt,'atlas'),13,x,y-h*.08,.037,.037);
    for(const front of [true,false]) for(let i=0;i<6;i++) {
      const x0=x-w*.36+i*w*.12,x1=x0+w*.115;
      line(cap,material(shirt,'plain',.87),x0,y-h*.28,x1,y-h*.28,.0015,front);
    }
  }
  // Tiny cream highlights sit on the original pupils, keeping their eye bounds.
  for(const eye of source.filter(c=>c.source.material===2 && c.colors[0][0]==='192632' && c.bounds.size[0]<.02 && c.bounds.size[1]>.02)) {
    const [x,y]=eye.bounds.center;
    cylinder(mIvory,x-.002,y+.004,eye.bounds.max[2]+.0004,.0017,.001,{axis:'z',seg:6,res:10});
  }
  for(const index of [16,27]) {
    const cuff=source[index],[x,y]=cuff.bounds.center,[w,h]=cuff.bounds.size;
    line(cuff,mSeam,x-w*.24,y-h*.21,x+w*.24,y-h*.21,.002);
  }

  // Original leg and shoe bounds drive every seam, lace panel and sole.
  for(const index of [1,7]) {
    const leg=source[index], [x,y]=leg.bounds.center, [w,h]=leg.bounds.size;
    for(const front of [true,false]) line(leg,material('192632','plain',1.18),x-w*.28,y-h*.36,x-w*.28,y+h*.34,.0017,front);
    line(leg,mSole,x-w*.23,y+.006,x+w*.23,y-.002,.002);
    patch(leg,material('192632','atlas'),12,x,y+h*.30,w*.58,h*.13);
  }
  for(const index of [0,6]) {
    const foot=source[index], [x,y,z]=foot.bounds.center, [w,h,d]=foot.bounds.size;
    // A welded copy of the source shoe gives its sole the same curved footprint.
    // Compress only its height; its outline remains inside the original shoe.
    const soleSource=sourceParts.find(p=>p.component===index).part;
    const sole={material:mSole,positions:soleSource.positions.map((v,i)=>i%3===0?x+(v-x)*.985:i%3===1?foot.bounds.min[1]+(v-foot.bounds.min[1])*.16:z+(v-z)*.985),
      normals:soleSource.normals.slice(),uvs:soleSource.uvs.slice(),indices:soleSource.indices.slice()};
    sole.box=bounds(sole.positions);allParts().push(sole);
    tile(material('192632','atlas'),5,x,y+h*.34,z+d*.10,w*.62,d*.38,'up');
    line(foot,material('192632','plain',1.28),x-w*.31,y-h*.20,x+w*.31,y-h*.20,.0025);
  }
  // The original vest's raised front panels cover the torso underneath them.
  // Put the new pocket stitching and edge seams on those visible panels.
  const vestPanels=source.filter(c=>c.colors[0][0]===shirt && c.bounds.size[0]>.12 && c.bounds.size[0]<.15 && c.bounds.size[1]>.3 && c.bounds.size[2]<.04);
  for(const panel of vestPanels) {
    const [x,y]=panel.bounds.center,[w,h]=panel.bounds.size;
    patch(panel,material(shirt,'atlas'),12,x,y+h*.20,w*.82,h*.36);
    for(const side of [-1,1]) line(panel,mSeam,x+side*w*.44,y-h*.46,x+side*w*.44,y+h*.46,.0015);
    line(panel,material(shirt,'plain',1.09),x-w*.38,y-h*.44,x+w*.38,y-h*.44,.0015);
  }
  for(const tape of source.filter(c=>c.colors[0][0]==='daccaf' && c.bounds.size[0]>.3 && c.bounds.size[1]<.03)) {
    const [x,y]=tape.bounds.center,[w,h]=tape.bounds.size;
    for(const side of [-1,1]) line(tape,material('daccaf','plain',.86),x-w*.47,y+side*h*.33,x+w*.47,y+side*h*.33,.001);
  }
  // Stitched utility pouches and apron seams stay tan, matching each original.
  for(const c of source.filter(c=>c.colors[0][0]==='9a6c3e' && c.bounds.size[0]>.045 && c.bounds.size[1]>.05 && c.bounds.size[2]<.09)) {
    const [x,y]=c.bounds.center,[w,h]=c.bounds.size;
    patch(c,material('9a6c3e','atlas'),6,x,y,w*.9,h*.9);
    const z=surface(c,x,y+h*.29);
    if(z!==null) {
      if(w>.08) cylinder(mMetal,x,y+h*.29,z+.0012,.004,.002,{axis:'z',seg:6,res:10});
      else {
        roundedBox(mLeather,x,y+h*.34,z+.001,w*.61,.012,.003,.0014,opts);
        cylinder(mMetal,x,y+h*.34,z+.0027,.0028,.0015,{axis:'z',seg:6,res:10});
      }
    }
  }
  if(isMechanic) {
    const tool=source.find(c=>c.colors[0][0]==='9a6c3e' && c.bounds.size[1]>.30 && c.bounds.size[0]<.05);
    if(tool) {
      const [x,y]=tool.bounds.center;
      for(let i=0;i<4;i++) line(tool,mStitch,x-.006,y-.09+i*.025,x+.006,y-.09+i*.025,.002);
    }
    for(const jaw of source.filter(c=>c.colors[0][0]==='556d76')) {
      const [x,y]=jaw.bounds.center,[w,h]=jaw.bounds.size;
      line(jaw,material('556d76','plain',1.16),x-w*.29,y+h*.27,x+w*.29,y+h*.27,.0025);
      patch(jaw,material('556d76','atlas'),7,x,y,w*.52,h*.37);
      const z=surface(jaw,x,y-h*.29);
      if(z!==null && w>.04) cylinder(material('556d76','metal',1.16),x,y-h*.29,z+.001,.0032,.0015,{axis:'z',seg:6,res:10});
    }
  }
  if(isParcel) {
    const screen=source.find(c=>c.colors[0][0]==='7cb1bc');
    if(screen) {
      const [x,y]=screen.bounds.center,[w,h]=screen.bounds.size;
      patch(screen,material('7cb1bc','atlas'),10,x,y,w*.91,h*.91);
      // Keys occupy the lower portion of the existing scanner, under its display.
      for(const dx of [-.019,0,.019]) cylinder(mIvory,x+dx,y-h*.64,screen.bounds.max[2]-.008,.004,.003,{axis:'z',seg:6,res:10});
    }
    const pouch=source.find(c=>c.colors[0][0]==='9a6c3e' && c.bounds.size[0]>.12 && c.bounds.size[1]>.15);
    if(pouch) patch(pouch,material('daccaf','atlas'),9,pouch.bounds.center[0],pouch.bounds.center[1]-.02,.075,.038);
  }
  if(isWelder) {
    const apron=source.find(c=>c.colors[0][0]==='9a6c3e' && c.bounds.size[1]>.45);
    if(apron) {
      const [x,y]=apron.bounds.center,[w,h]=apron.bounds.size;
      patch(apron,material('9a6c3e','atlas'),6,x,y,w*.96,h*.97);
      for(const s of [-1,1]) cylinder(mMetal,x+s*w*.40,y+h*.39,apron.bounds.max[2]+.001,.004,.002,{axis:'z',seg:6,res:10});
    }
    const pocket=source.find(c=>c.colors[0][0]===shirt && c.bounds.size[0]>.22 && c.bounds.size[1]>.11 && c.bounds.size[1]<.14);
    if(pocket) patch(pocket,material(shirt,'atlas'),14,pocket.bounds.center[0],pocket.bounds.center[1],pocket.bounds.size[0]*.94,pocket.bounds.size[1]*.88);
    const lens=source.find(c=>c.colors[0][0]==='7cb1bc');
    if(lens) patch(lens,material('7cb1bc','atlas'),10,lens.bounds.center[0],lens.bounds.center[1],lens.bounds.size[0]*.97,lens.bounds.size[1]*.94);
    const visor=source.find(c=>c.colors[0][0]==='192632' && c.bounds.size[1]>.18 && c.bounds.center[1]>1.65);
    if(visor) {
      const [x,y]=visor.bounds.center,[w,h]=visor.bounds.size;
      patch(visor,material('192632','atlas'),11,x+w*.33,y-h*.32,w*.10,h*.14);
      for(const side of [-1,1]) cylinder(mMetal,x+side*(w/2-.009),y-h*.36,visor.bounds.center[2]-.008,.007,.009,{axis:'x',seg:8,res:10});
    }
    const torch=source.find(c=>c.source.material===1 && c.bounds.size[1]>.4);
    if(torch) {
      const [x,y]=torch.bounds.center;
      for(let i=0;i<5;i++) line(torch,material('556d76','plain',1.14),x-.012,y+.007+i*.015,x+.012,y+.007+i*.015,.002);
    }
  }
  // Fit the finished envelope exactly, including sub-millimetre attached seams.
  // This avoids coplanar labels at a source model's foremost surface. The body
  // and all of its components receive the same transform (under 1% adjustment).
  const envelope=bounds(allParts().flatMap(p=>p.positions));
  const scale=[row.w/envelope.size[0],row.h/envelope.size[1],row.d/envelope.size[2]];
  for(const p of allParts()) {
    for(let i=0;i<p.positions.length;i+=3) for(let k=0;k<3;k++) {
      p.positions[i+k]=(p.positions[i+k]-(k===1?envelope.min[k]:envelope.center[k]))*scale[k];
    }
    p.box=bounds(p.positions);
  }
  // Independently enforce the source-body rule on the principal body parts.
  let maximumBodySizeError=0,maximumBodyCenterError=0;
  for(const index of [0,1,6,7,13,14,19,25,30,36,37,40]) {
    const c=source[index], rebuilt=bounds(sourceParts.filter(p=>p.component===index).flatMap(p=>p.part.positions));
    for(let k=0;k<3;k++) {
      const referenceScale=[row.w/original.bounds.size[0],row.h/original.bounds.size[1],row.d/original.bounds.size[2]][k];
      const referenceSize=c.bounds.size[k]*referenceScale;
      const referenceCenter=(c.bounds.center[k]-(k===1?original.bounds.min[k]:original.bounds.center[k]))*referenceScale;
      maximumBodySizeError=Math.max(maximumBodySizeError,Math.abs(rebuilt.size[k]/referenceSize-1));
      maximumBodyCenterError=Math.max(maximumBodyCenterError,Math.abs(rebuilt.center[k]-referenceCenter)/Math.max(referenceSize,.05));
    }
  }
  if(maximumBodySizeError>.03 || maximumBodyCenterError>.03) throw new Error(`Body proportions differ: size ${maximumBodySizeError}, centre ${maximumBodyCenterError}`);
  const pointCount=allParts().reduce((sum,p)=>sum+p.positions.length/3,0);
  if(pointCount>6000 || textures.length>6) throw new Error(`Bundle budget exceeded: ${pointCount} points, ${textures.length} textures`);
  console.log(`prp213: ${source.length} source body/equipment components; ${pointCount} points; ${textures.length} shared-recipe textures; skin #${skin}; hair #${hair}; uniform #${shirt}; maximum body size/centre drift ${(maximumBodySizeError*100).toFixed(2)}%/${(maximumBodyCenterError*100).toFixed(2)}%`);
  return {materials,textures,bake:{strength:.20,far:.12,rays:32}};
}
