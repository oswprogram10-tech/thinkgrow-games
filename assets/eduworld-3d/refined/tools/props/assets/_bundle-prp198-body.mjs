import { allParts, box, roundedBox, cylinder, transform } from '../../kit.mjs';
import { MEASURE } from './_bundle-prp198-measures.mjs';

const center = (b) => [0, 1, 2].map((k) => (b[k] + b[k + 3]) / 2);
const extent = (b) => [0, 1, 2].map((k) => b[k + 3] - b[k]);
const mirrored = (b) => [-b[3], b[1], b[2], -b[0], b[4], b[5]];
const rb = (mat, x, y, z, w, h, d, r) => roundedBox(mat, x, y, z, w, h, d, r, {seg:1,res:2,uv:.25});
const bx = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d, {uv:.25});
const roundBounds = (mat, b, r) => rb(mat, ...center(b), ...extent(b), r);

// Smooth indexed profiles keep rounded anatomy within the source's measured silhouette.
function profile(mat, cx, cz, rings, seg = 12, exponent = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < rings.length; i++) {
    const [y, rx, rz] = rings[i], lo = rings[Math.max(0, i - 1)], hi = rings[Math.min(rings.length - 1, i + 1)];
    const dy = hi[0] - lo[0], dx = hi[1] - lo[1], dz = hi[2] - lo[2];
    for (let s = 0; s <= seg; s++) {
      const a=s/seg*Math.PI*2,co=Math.cos(a),si=Math.sin(a);
      const c=Math.sign(co)*Math.abs(co)**exponent,sn=Math.sign(si)*Math.abs(si)**exponent;
      const dc=-exponent*Math.max(1e-8,Math.abs(co))**(exponent-1)*si;
      const ds=exponent*Math.max(1e-8,Math.abs(si))**(exponent-1)*co;
      positions.push(cx + rx * c, y, cz + rz * sn);
      const n = rx < 1e-8 || rz < 1e-8 ? [0, i === 0 ? -1 : 1, 0]
        : [rz*ds*dy,rx*dc*dz*sn-rz*ds*dx*c,-rx*dc*dy];
      const len = Math.hypot(...n) || 1;
      normals.push(...n.map((v) => v / len));
      uvs.push(s / seg, y / .25);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < seg; s++) {
    const a = i * (seg + 1) + s, b = a + seg + 1;
    indices.push(a, b + 1, a + 1, a, b, b + 1);
  }
  const p = {material:mat, positions, normals, uvs, indices};
  p.box = {min:[0,1,2].map(k => Math.min(...positions.filter((_,i) => i % 3 === k))),
    max:[0,1,2].map(k => Math.max(...positions.filter((_,i) => i % 3 === k)))};
  allParts().push(p);
  return p;
}

function oval(mat, b, seg = 12, steps = 8) {
  const [x,y,z] = center(b), [w,h,d] = extent(b), rings = [];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + i / steps * Math.PI;
    rings.push([y + Math.sin(a) * h / 2, Math.cos(a) * w / 2, Math.cos(a) * d / 2]);
  }
  return profile(mat, x, z, rings, seg);
}

function tapered(mat, a, b, ra, rb) {
  const ar=Array.isArray(ra)?ra:[ra,ra],br=Array.isArray(rb)?rb:[rb,rb];
  const v = b.map((n,k) => n - a[k]), len = Math.hypot(...v), r = Math.max(...ar,...br);
  const p = cylinder(mat, 0,0,0, r,len, {axis:'y',seg:12,bevel:0,res:1,uv:.25});
  for (let i = 0; i < p.positions.length; i += 3) {
    const t=(p.positions[i+1]+len/2)/len,rx=ar[0]+(br[0]-ar[0])*t,rz=ar[1]+(br[1]-ar[1])*t;
    p.positions[i]*=rx/r;p.positions[i+2]*=rz/r;
    if (Math.abs(p.normals[i + 1]) < .9) {
      const c=p.normals[i],s=p.normals[i+2];
      const n=[c/rx,-(c*c*(br[0]-ar[0])/rx+s*s*(br[1]-ar[1])/rz)/len,s/rz],l=Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
  }
  return transform(p, {rotX:Math.atan2(v[2],Math.hypot(v[0],v[1])) * 180 / Math.PI,
    rotZ:-Math.atan2(v[0],v[1]) * 180 / Math.PI,move:a.map((n,k) => (n + b[k]) / 2)});
}

function ribbon(mat, a, b, width, thickness) {
  const v = b.map((n,k) => n - a[k]);
  return transform(bx(mat,0,0,0,width,Math.hypot(...v),thickness), {
    rotX:Math.atan2(v[2],v[1]) * 180 / Math.PI,move:a.map((n,k) => (n + b[k]) / 2),
  });
}

export default function makeBody(row, look, M, sticker, link) {
  const {w,d,h:H,short} = row, m = MEASURE[short];
  const [bagW,bagH,bagD] = extent(m.bag), [,bagY,bagZ] = center(m.bag);
  const [pw,ph] = extent(m.pocket), [,py] = center(m.pocket);
  const [bw,bh] = extent(m.board), [,by] = center(m.board);
  const front = m.board[5], torsoFront = m.torso[5], torsoTop = m.torso[4];

  // Ivory backpack: rear pocket, printed tag, zip/pull, gusset seams and a small carry handle.
  roundBounds(M.IVORY,m.bag,.013 * H);
  const pocketBounds=[...m.pocket];
  pocketBounds[2]=-d/2+.002*H;
  roundBounds(M.IVORY,pocketBounds,.006 * H);
  const zipZ = -d / 2 + .0015 * H, zipY = py + ph * .28;
  bx(M.FRAME,0,zipY,zipZ,pw * .82,.0025 * H,.0015 * H);
  oval(M.FRAME,[pw*.35-.0045*H,zipY-.011*H,-d/2,pw*.35+.0045*H,zipY+.003*H,-d/2+.004*H],8,4);
  sticker(look.helper ? 3 : 2,0,py - ph * .12,pocketBounds[2]-.0002*H,pw * .55,ph * .60,'-z');
  for (const s of [-1,1]) {
    bx(M.FRAME,s * pw * .42,py - .008 * H,zipZ,.0015 * H,ph * .60,.001 * H);
    bx(M.IVORY,s * (bagW / 2 - .0006 * H),bagY,bagZ,.0012 * H,bagH * .78,bagD * .78);
    bx(M.FRAME,s * .033 * H,m.bag[4] + .005 * H,bagZ,.007 * H,.014 * H,.008 * H);
  }
  rb(M.FRAME,0,m.bag[4] + .010 * H,bagZ,.073 * H,.007 * H,.008 * H,.002 * H);

  // Joined pelvis, source-length tapered legs, original small shoes and the 002 walking stance.
  oval(M.TROUSER,m.hips);
  for (const s of [-1,1]) {
    const side = s < 0 ? 2 : 3;
    const hip = [s * m.hipJoint[0],m.hipJoint[1],m.hipJoint[2]];
    const knee = [s * m.knee[0],m.knee[1],m.knee[side]];
    const ankle = [s * m.ankle[0],m.ankle[1],m.ankle[side]];
    tapered(M.TROUSER,ankle,knee,m.radii[2],m.radii[1]);
    tapered(M.TROUSER,knee,hip,m.radii[1],m.radii[0]);
    const kr=m.radii[1][0],kz=m.radii[1][1];
    oval(M.TROUSER,[knee[0]-kr,knee[1]-kr*.5,knee[2]-kz,knee[0]+kr,knee[1]+kr*.5,knee[2]+kz],12,4);
    const sb = s < 0 ? m.shoe : mirrored(m.shoe).map((v,i) => i === 2 || i === 5 ? v + m.stride : v);
    const [sx,,sz] = center(sb), [sw,sh,sd] = extent(sb);
    // The original foot's six measured latitude rings, with its maximum breadth at mid-height.
    profile(M.TROUSER,sx,sz,[[0,0,0],[sh*.09549,sw*.309017,sd*.309017],
      [sh*.34549,sw/2,sd/2],[sh*.65451,sw/2,sd/2],
      [sh*.90451,sw*.309017,sd*.309017],[sh,0,0]],12);
    bx(M.FRAME,sx,sh*.62,sz+sd*.29,sw*.65,.0018*H,.0015*H);
    for (let i=0;i<2;i++) bx(M.FRAME,sx,sh*.90,sz+sd*(.04+i*.055),sw*.30,.0014*H,.0015*H);
    bx(M.FRAME,knee[0],knee[1]+.013*H,knee[2]+kr*.99,kr*.90,.0012*H,.001*H);
  }

  // Measured torso sections retain the narrow hem and sloping shoulders, with soft corners.
  const tc=center(m.torso),[tw,th,td]=extent(m.torso);
  const torsoSections=[[0,.79146,.86556],[.22472,.83414,.9160],[.60674,.919436,1],
    [.83146,1,.983193],[.93258,.919436,.90756],[1,.40284,.63025]];
  profile(M.SHIRT,tc[0],tc[2],[[m.torso[1],0,0],
    ...torsoSections.map(([y,x,z])=>[m.torso[1]+y*th,x*tw/2,z*td/2]),[torsoTop,0,0]],16,.45);
  const torsoSurface=(x,y,front=true)=>{
    const t=Math.max(0,Math.min(1,(y-m.torso[1])/th));
    let i=1;while(i<torsoSections.length-1&&torsoSections[i][0]<t)i++;
    const a=torsoSections[i-1],b=torsoSections[i],f=(t-a[0])/(b[0]-a[0]);
    const rx=(a[1]+(b[1]-a[1])*f)*tw/2,rz=(a[2]+(b[2]-a[2])*f)*td/2;
    const dz=rz*Math.max(0,1-(Math.abs(x)/rx)**(2/.45))**(.45/2);
    return tc[2]+(front?dz:-dz);
  };
  for (const s of [-1,1]) {
    const y=torsoTop-.010*H,z=torsoSurface(s*.032*H,y)+.001*H;
    const collar = rb(M.SHIRT,s*.032*H,y,z,.050*H,.020*H,.006*H,.002*H);
    transform(collar,{rotZ:-s*12,about:[s*.032*H,y,z]});
  }
  const placketY=torsoTop-.053*H;
  bx(M.FRAME,0,placketY,torsoSurface(0,placketY)+.0008*H,.0013*H,.035*H,.0012*H);
  for (let i=0;i<2;i++) {
    const y=torsoTop-(.033+.024*i)*H;
    const z=torsoSurface(0,y);
    oval(M.IVORY,[-.0025*H,y-.0025*H,z+.0005*H,.0025*H,y+.0025*H,z+.0035*H],8,4);
  }

  // Flat, thin webbing follows the shirt surface instead of forming raised shoulder loops.
  const strapX = bagW * .45, strapW = .019 * H;
  for (const s of [-1,1]) {
    const x=s*strapX,shoulderY=torsoTop-th*.12,lowerY=torsoTop-th*.30;
    const crownY=torsoTop-th*(1-.93258)*(Math.abs(x)*2/tw-.40284)/(.919436-.40284)+.002*H;
    const nearY=torsoTop-th*.055,hemY=m.bag[1]+.018*H;
    const path=[[x,m.bag[4]-.012*H,m.bag[5]+.001*H],
      [x,shoulderY,torsoSurface(x,shoulderY,false)-.003*H],
      [x,nearY,torsoSurface(x,nearY,false)-.003*H],
      [x,crownY,tc[2]],
      [x,nearY,torsoSurface(x,nearY)+.003*H],
      [x,shoulderY,torsoSurface(x,shoulderY)+.003*H],
      [x,lowerY,torsoSurface(x,lowerY)+.003*H],
      [x,torsoTop-th*.58,torsoSurface(x,torsoTop-th*.58)+.003*H],
      [x,hemY,torsoSurface(x,hemY)+.003*H]];
    for (let i=0;i<path.length-1;i++) ribbon(M.FRAME,path[i],path[i+1],strapW,.0025*H);
    rb(M.IVORY,x,lowerY,torsoSurface(x,lowerY)+.0045*H,strapW*1.18,.016*H,.005*H,.0015*H);
    bx(M.IVORY,x,shoulderY,torsoSurface(x,shoulderY)+.0046*H,strapW*.7,.0012*H,.001*H);
  }

  // The neck intersects both the original asymmetrical head profile and the shirt.
  oval(M.SKIN,m.neck,12,6);
  const hc=center(m.head),hw=extent(m.head)[0],hd=extent(m.head)[2];
  const up=m.head[4]-m.headY,down=m.headY-m.head[1],rx=hw/2,rz=hd/2;
  const headRings=[[m.head[1],0,0],[m.headY-down*.829,rx*.6506,rz*.6506],
    [m.headY-down*.361,rx*.888,rz*.888],[m.headY,rx,rz],
    [m.headY+up*.5,rx*.8660254,rz*.8660254],[m.headY+up*.8660254,rx*.5,rz*.5],[m.head[4],0,0]];
  profile(M.SKIN,hc[0],hc[2],headRings,16);
  for (const s of [-1,1]) oval(M.SKIN,s<0?m.ear:mirrored(m.ear),8,6);

  // Close caps, the two bobs and the upper-primary ponytail follow their own originals.
  const cap=m.hair[0],cc=center(cap),[cw,ch,cd]=extent(cap);
  // Source cap-ring ratios: no rim bulge or extra volume above the measured dome.
  profile(M.HAIR,cc[0],cc[2],[[cap[1],0,0],[cap[1],cw/2,cd/2],
    [cap[1]+ch*.3953,cw*.43908,cd*.43908],
    [cap[1]+ch*.7172,cw*.325605,cd*.325605],
    [cap[1]+ch*.9271,cw*.17319,cd*.17319],[cap[4],0,0]],16);
  for (const hairPart of m.hair.slice(1)) oval(M.HAIR,hairPart,12,8);
  if (m.tufts) for (let i=-2;i<=2;i++) {
    const x=i*cw*.145,tw=cw*.24;
    oval(M.HAIR,[x-tw/2,cap[1]+ch*.22,cc[2]-cd*.04,x+tw/2,H,cc[2]+cd*.32],8,4);
  }

  // Friendly features are attached to the actual rounded face surface.
  const faceAt=(x,y)=>{
    let i=1;while(i<headRings.length-1&&headRings[i][0]<y)i++;
    const a=headRings[i-1],b=headRings[i],t=(y-a[0])/(b[0]-a[0]);
    const xx=a[1]+(b[1]-a[1])*t,zz=a[2]+(b[2]-a[2])*t;
    return hc[2]+zz*Math.sqrt(Math.max(0,1-(x/xx)**2));
  };
  const ey=m.eye[1],ex=-m.eye[0];
  for (const s of [-1,1]) {
    const fz=faceAt(s*ex,ey);
    oval(M.IVORY,[s*ex-.008*H,ey-.011*H,fz-.0012*H,s*ex+.008*H,ey+.011*H,fz+.0038*H],8,4);
    oval(M.PUPIL,[s*ex-.004*H,ey-.0065*H,fz+.0025*H,s*ex+.004*H,ey+.0065*H,fz+.0055*H],8,4);
    bx(M.IVORY,s*ex-.0015*H,ey+.0030*H,fz+.0057*H,.002*H,.0028*H,.001*H);
    const browY=ey+.020*H;
    bx(M.HAIR,s*ex,browY,faceAt(s*ex,browY)+.001*H,.021*H,.0035*H,.004*H);
  }
  const ny=m.headY-.016*H;
  oval(M.SKIN,[-.009*H,ny-.013*H,faceAt(0,ny)-.004*H,.009*H,ny+.013*H,faceAt(0,ny)+.013*H],8,6);
  const my=m.headY-.038*H,mz=faceAt(0,my)+.001*H;
  link(M.PUPIL,[-.011*H,my+.002*H,mz],[0,my-.0015*H,mz],.0015*H,6);
  link(M.PUPIL,[0,my-.0015*H,mz],[.011*H,my+.002*H,mz],.0015*H,6);

  // Bent sleeves and forearms use each source's measured shoulder, elbow and grip.
  for (const s of [-1,1]) {
    const shoulderB=s<0?[...m.shoulder]:mirrored(m.shoulder),cuffB=s<0?[...m.cuff]:mirrored(m.cuff);
    cuffB[s<0?0:3]=s*w/2;
    const shoulder=center(shoulderB),elbow=center(cuffB),hand=[s*-m.hand[0],m.hand[1],m.hand[2]];
    oval(M.SHIRT,shoulderB,12,6);
    tapered(M.SHIRT,shoulder,elbow,extent(shoulderB)[0]*.43,extent(cuffB)[0]*.43);
    oval(M.SHIRT,cuffB,12,6);
    tapered(M.SKIN,elbow,hand,.026*H,.021*H);
    rb(M.SKIN,hand[0],hand[1],hand[2],.043*H,.058*H,.037*H,.013*H);
    rb(M.SKIN,hand[0]+s*.018*H,hand[1]+.003*H,hand[2]+.013*H,.018*H,.030*H,.020*H,.006*H);
    for (let f=0;f<3;f++) bx(M.SKIN,hand[0]+s*(-.010+f*.009)*H,hand[1]-.023*H,hand[2]+.018*H,.0065*H,.016*H,.005*H);
  }

  // Original-colour covers, the approved Korean print, metal clip and a clipped pencil.
  roundBounds(m.cover==='shirt'?M.SHIRT:M.IVORY,m.board,.006*H);
  const paperZ=front+.0015*H;
  if(m.cover==='shirt')rb(M.IVORY,0,by,front+.001*H,bw*.85,bh*.84,.004*H,.002*H);
  sticker(look.helper?1:0,0,by,paperZ+.002*H,bw*(m.cover==='shirt'?.81:.91),bh*(m.cover==='shirt'?.80:.90));
  const tabs=short==='c132-middle-school-learner-002-v1';
  const clipFront=tabs?front+.012*H:d/2,clipDepth=clipFront-front+.002*H;
  rb(M.FRAME,0,by+bh*.43,clipFront-clipDepth/2,bw*.36,.017*H,clipDepth,.0025*H);
  for(const s of [-1,1])rb(M.PUPIL,s*bw*.125,by+bh*.43,clipFront-.0008*H,.004*H,.004*H,.0016*H,.0005*H);
  if(tabs)for(let i=0;i<4;i++)rb(M.SHIRT,(i-1.5)*bw*.235,by-bh*.20,d/2-.010*H,bw*.085,.009*H,.020*H,.002*H);
  if(m.tasks)for(let i=0;i<3;i++)bx([M.SHIRT,M.TASKSAGE,M.TASKPINK][i],(i-1)*bw*.27,by-bh*.16,d/2-.002*H,bw*.17,bh*.17,.004*H);
  link(M.SHIRT,[bw*.44,by-bh*.28,paperZ],[bw*.44,by+bh*.28,paperZ],.003*H,6);
  bx(M.FRAME,bw*.44,by+bh*.18,paperZ+.002*H,.009*H,.002*H,.003*H);

  fitCatalog(row);
}

// Resolve only tiny source/catalog rounding; reject an accidental silhouette enlargement.
function fitCatalog(row) {
  const parts=allParts(),solids=parts.filter(p=>!p.decal);
  const min=[0,1,2].map(k=>Math.min(...solids.map(p=>p.box.min[k])));
  const max=[0,1,2].map(k=>Math.max(...solids.map(p=>p.box.max[k])));
  const target=[row.w,row.h,row.d],size=max.map((v,k)=>v-min[k]);
  if(size.some((v,k)=>Math.abs(v-target[k])>target[k]*.005))throw new Error(`Measured silhouette exceeded catalog bounds: ${size.join(' x ')}`);
  const origin=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of parts){
    for(let i=0;i<p.positions.length;i++){const k=i%3;p.positions[i]=(p.positions[i]-origin[k])*target[k]/size[k];}
    p.box={min:p.box.min.map((v,k)=>(v-origin[k])*target[k]/size[k]),max:p.box.max.map((v,k)=>(v-origin[k])*target[k]/size[k])};
  }
}
