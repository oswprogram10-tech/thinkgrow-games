import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { original, colorGroups, components, bounds } from './_bundle-bld415-source.mjs';
import { textures as sharedTextures } from './_bundle-bld415-art.mjs';

const SOFT = { seg: 1, res: 40 };
const CREAM = [.94731, .87137, .70838, 1];
const GLASS = [.37626, .59720, .63076, 1];
const TAUPE = [.57758, .52100, .41254, 1];
const color = (rgb, k = 1) => [...rgb.map(v => v / 255 * k), 1];

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, c, texture) => M[key] = materials.push({ name: `bld415 ${name}`, color: c, ...(texture === undefined ? {} : { texture }) }) - 1;
  add('stone', 'original warm taupe foundation', TAUPE);
  add('cream', 'original ivory tower enamel', CREAM);
  add('bronze', 'original Eiffel warm iron', [.46778,.33245,.21953,1]);
  add('red', 'original Tokyo vermilion', [.47353,.17144,.11697,1]);
  add('redTip', 'original Seoul beacon red', [.36131,.09084,.05951,1]);
  add('glass', 'original flat blue green glass', GLASS);
  add('door', 'saturated entrance glass', [.18447,.33716,.37626,1]);
  add('mast', 'original muted green mast', [.63076,.72306,.69387,1]);
  add('frame', 'window framing', kind === 0 ? [.38,.25,.14,1] : [.76,.72,.59,1]);
  add('iron', 'dark iron fittings', color(PALETTE.charcoal, .46));
  add('brass', 'warm brass fittings', [.58,.41,.18,1]);
  add('lamp', 'warm lantern glass', [1,.72,.30,1]);
  add('green', 'clear green foliage', [.19,.39,.16,1]);
  add('leaf', 'fresh foliage tips', [.34,.52,.20,1]);
  add('pot', 'terracotta planters', color(PALETTE.clay, .68));
  add('sign', 'shared Korean landmark plaques', [1,1,1,1], 0);
  add('wood', 'warm timber bench slats', [1,1,1,1], 1);
  add('curtain', 'gallery interior linen', color(PALETTE.butter, .80));
  return { materials, M };
}

function emit(part, mat, smooth = false) {
  // Weld repeated rod vertices, preserving every original point, radius and member centreline.
  // Slabs, footings, doors and glass retain their original crisp face normals.
  if (!smooth) { allParts().push({ ...part, material: mat }); return; }
  const positions = [], normals = [], uvs = [], map = new Map(), indices = [];
  for (const old of part.indices) {
    const p = part.positions.slice(old * 3, old * 3 + 3), key = p.map(v => v.toFixed(5)).join(',');
    if (!map.has(key)) { map.set(key, positions.length / 3); positions.push(...p); normals.push(0,0,0); uvs.push(0,0); }
    const n = map.get(key); indices.push(n);
    for (let k = 0; k < 3; k++) normals[n * 3 + k] += part.normals[old * 3 + k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: bounds(positions) });
}

function beam(mat, a, b, width, depth = width) {
  const length = Math.hypot(...b.map((v, k) => v - a[k])), dir = b.map((v, k) => (v - a[k]) / length);
  const mid = a.map((v, k) => (v + b[k]) / 2), p = box(mat, 0, 0, 0, width, length, depth);
  transform(p, { rotZ: -Math.asin(dir[0]) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(dir[2], dir[1]) * 180 / Math.PI, move: mid });
  return p;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length; fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x,y,z] });
}

function label(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.sign,x,y,z,w,h,facing), [u,v,rw,rh] = rect;
  p.uvs = [u/512,(v+rh)/256,(u+rw)/512,(v+rh)/256,(u+rw)/512,v/256,u/512,v/256];
  return p;
}
function plaque(M,kind,x,y,z,w=1.60,h=.30,angle=0) {
  local(x,y,z,angle,()=>{
    box(M.frame,0,0,0,w+.06,h+.06,.055);
    label(M,0,0,.031,w,h,[0,48*kind,512,48]);
  });
}

function planter(M,x,z,floor=.16,scale=1) {
  roundedBox(M.pot,x,floor+.15*scale,z,.43*scale,.30*scale,.38*scale,.025,SOFT);
  box(M.iron,x,floor+.31*scale,z,.34*scale,.018,.29*scale);
  box(M.wood,x,floor+.44*scale,z,.035,.28*scale,.035);
  for (let i=0;i<3;i++) roundedBox(i%2?M.leaf:M.green,x+Math.cos(i*2.1)*.10*scale,floor+(.51+i*.035)*scale,z+Math.sin(i*2.1)*.06*scale,.25*scale,.24*scale,.22*scale,.05*scale,SOFT);
}
function bench(M,x,z,floor=.16,width=1.18,angle=0) {
  local(x,floor,z,angle,()=>{
    for(const s of [-1,1]) {box(M.iron,s*width*.35,.21,0,.055,.42,.34);box(M.iron,s*width*.35,.55,-.16,.04,.40,.04);}
    for(let i=0;i<3;i++) box(M.wood,0,.44,-.12+i*.12,width,.055,.09,{uv:.7});
    for(let i=0;i<2;i++) box(M.wood,0,.61+i*.13,-.16,width,.09,.045,{uv:.7});
  });
}
function bin(M,x,z,floor=.16) {
  roundedBox(M.door,x,floor+.28,z,.31,.56,.30,.025,SOFT);
  box(M.iron,x,floor+.575,z,.34,.045,.33);
  box(M.iron,x,floor+.43,z+.154,.18,.055,.012);
  label(M,x,floor+.26,z+.161,.24,.09,[175,226,168,28]);
}
function lamp(M,x,y,z,angle=0) {
  local(x,y,z,angle,()=>{
    box(M.iron,0,0,.025,.12,.19,.05);
    box(M.iron,0,.06,.10,.045,.045,.16);
    roundedBox(M.lamp,0,-.035,.14,.10,.14,.085,.012,SOFT);
    box(M.iron,0,.048,.14,.14,.035,.12);
  });
}
function info(M,kind,x,z,floor=.16) {
  for(const s of [-1,1]) box(M.iron,x+s*.30,floor+.43,z,.045,.86,.045);
  roundedBox(M.frame,x,floor+1.02,z,.79,.73,.09,.025,SOFT);
  label(M,x,floor+1.22,z+.051,.70,.17,[0,kind*48,512,48]);
  label(M,x,floor+1.01,z+.052,.69,.16,[175,226,168,28]);
  label(M,x,floor+.80,z+.053,.69,.15,[347,226,162,28]);
}

function entryDoor(M,kind,x,z,floor=.16,w=1.20,h=1.86,stepForward=.12,stepDepth=.27) {
  // The door leaf's outward face is exactly at the catalog entrance plane.
  const originalFrame=kind===1||kind===2,jamb=originalFrame?.15:.09,jambOffset=originalFrame?.105:.045;
  const jambBottom=originalFrame?.18:floor-.06,jambTop=kind===1?2.29:kind===2?2.39:floor+h+.06;
  const jambMat=originalFrame?M.cream:M.frame;
  box(M.door,x,floor+h/2,z-.025,w,h,.05);
  for(const s of [-1,1]) box(jambMat,x+s*(w/2+jambOffset),(jambBottom+jambTop)/2,z-.01,jamb,jambTop-jambBottom,.15);
  box(jambMat,x,jambTop-jamb/2,z-.01,w+2*jambOffset+jamb,jamb,.15);
  box(jambMat,x,floor+h/2,z+.030,originalFrame?.045:.032,h,originalFrame?.045:.032);
  box(jambMat,x,floor+h*.69,z+.040,w,.035,.025);
  for(const s of [-1,1]) box(M.brass,x+s*.13,floor+h*.49,z+.071,.025,.29,.035);
  box(M.stone,x,floor+.035,z+stepForward,w+.32,.07,stepDepth);
  label(M,x,floor+h*.82,z+.060,.43,.08,[0,226,168,28]);
  box(M.frame,x+w/2+jambOffset,floor+h-.28,z+.075,.19,.15,.04);
  label(M,x+w/2+jambOffset,floor+h-.28,z+.098,.17,.12,[kind*128,194,128,28]);
  lamp(M,x-w/2-jambOffset,floor+h-.24,z-.075);
}

function liftGate(M,row,kind,floor) {
  const x=row.entrance.x,z=row.entrance.z,iron=kind===0?M.bronze:M.red,top=floor+2.30;
  if(kind===0)box(M.stone,x,floor/2,z-.20,1.66,floor,.98);
  for(const s of [-1,1]) for(const back of [0,-.66]) box(iron,x+s*.76,floor+1.13,z+back,.07,2.26,.07);
  box(iron,x,top,z-.33,1.62,.10,.78);
  for(const s of [-1,1]) for(let i=0;i<3;i++) box(iron,x+s*.76,floor+.60+i*.54,z-.33,.055,.04,.66);
  for(let i=-2;i<=2;i++) box(M.iron,x+i*.25,floor+1.06,z-.66,.028,2.10,.028);
  entryDoor(M,kind,x,z,floor,1.30,1.93);
  plaque(M,kind,x,top-.02,z+.07,1.48,.26);
  label(M,x,floor+1.97,z+.055,.76,.13,[0,226,168,28]);
  // The lift's small rooftop cooler and rear drain are supported by its existing frame.
  box(M.mast,x+.43,top+.23,z-.37,.46,.36,.32);
  box(M.frame,x+.43,top+.43,z-.37,.51,.045,.37);
  for(let i=0;i<4;i++)box(M.iron,x+.43,top+.12+i*.065,z-.535,.32,.018,.012);
  cylinder(M.mast,x-.18,top+.15,z-.38,.065,.20,{seg:8,res:40});
  cylinder(M.frame,x-.18,top+.26,z-.38,.095,.025,{seg:8,res:40});
  cylinder(M.mast,x-.805,floor+1.10,z-.66,.022,2.20,{seg:8,res:40});
  for(const y of [.36,1.77])box(M.frame,x-.79,floor+y,z-.66,.065,.025,.055);
}

function utility(M,x,z,floor=.16,angle=90) {
  local(x,floor+1.24,z,angle,()=>{
    for(const s of [-1,1]) box(M.iron,s*.23,-.25,.10,.035,.035,.24);
    roundedBox(M.cream,0,0,.11,.64,.42,.22,.02,SOFT);
    cylinder(M.iron,-.09,0,.23,.145,.018,{axis:'z',seg:10,res:40});
    for(let i=-2;i<=2;i++) box(M.mast,-.09,i*.045,.249,.23,.014,.012);
    for(let i=-2;i<=2;i++) box(M.frame,.22,i*.052,.245,.11,.015,.01);
    box(M.mast,.34,-.27,.03,.035,.70,.035);
  });
}

function boothWindow(M,x,y,z,w,h,angle=0) {
  local(x,y,z,angle,()=>{
    box(M.glass,0,0,.018,w,h,.025);
    for(const s of [-1,1]) {box(M.frame,s*(w/2+.02),0,.015,.045,h+.09,.12);box(M.frame,0,s*(h/2+.02),.015,w,.045,.12);}
    box(M.frame,0,0,.053,.028,h,.025);
    box(M.curtain,-w*.34,0,.034,.07,h-.06,.008);
    box(M.wood,w*.13,-h*.28,.035,w*.40,.04,.008);
    box(M.green,w*.22,-h*.11,.037,.10,.18,.008);
  });
}

function galleryRound(M,cx,y0,y1,r,count=24,endRadius=r) {
  for(let i=0;i<count;i++) {
    const a=i/count*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    beam(M.frame,[cx+c*(r+.020),y0,s*(r+.020)],[cx+c*(endRadius+.020),y1,s*(endRadius+.020)],.028);
  }
  for(const [y,radius] of [[y0+.012,r],[y1-.012,endRadius]]) cylinder(M.frame,cx,y,0,radius+.025,.024,{seg:count,res:40,caps:false});
}
function gallerySquare(M,y0,y1,r,count=7) {
  for(const angle of [0,90,180,270]) local(0,(y0+y1)/2,0,angle,()=>{
    for(let i=0;i<=count;i++) box(M.cream,-r+i*2*r/count,0,r+.024,.036,y1-y0,.033);
    for(const s of [-1,1]) box(M.cream,0,s*(y1-y0)/2,r+.024,2*r,.033,.033);
    for(const s of [-1,1]) box(M.curtain,s*r*.88,-.03,r+.014,.055,y1-y0-.07,.006);
  });
}

function lathe(M,profile,cx=0,segments=32) {
  // Independent profile strips keep the glass band truly outside the cream shell, never coplanar.
  for(let j=0;j<profile.length-1;j++) {
    const [y0,r0,mat]=profile[j],[y1,r1]=profile[j+1],P=[],N=[],U=[],I=[];
    const horizontal=Math.abs(y1-y0)<1e-6,slope=horizontal?0:(r0-r1)/(y1-y0),nl=Math.hypot(1,slope);
    for(const [y,r] of [[y0,r0],[y1,r1]]) for(let i=0;i<=segments;i++) {
      const a=i/segments*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      P.push(cx+r*c,y,r*s);N.push(...(horizontal?[0,-Math.sign(r1-r0),0]:[c/nl,slope/nl,s/nl]));U.push(i/segments,y);
    }
    for(let i=0;i<segments;i++) I.push(i,i+segments+1,i+1,i+1,i+segments+1,i+segments+2);
    allParts().push({material:mat,positions:P,normals:N,uvs:U,indices:I,box:bounds(P)});
  }
  for(const [y,r] of [profile[0],profile.at(-1)]) cylinder(M.cream,cx,y,0,r,.006,{seg:segments,res:40});
}

function originalEiffel(M,model) {
  const gs=colorGroups(model);
  for(const p of components(gs[0])) {
    const bottom=p.box.min[1];
    for(let v=1;v<p.positions.length;v+=3)if(p.positions[v]<bottom+.00001)p.positions[v]=0;
    p.box=bounds(p.positions);emit(p,M.stone);
  }
  components(gs[1]).forEach((p,i)=>emit(p,M.bronze,i<26||i>=41));
}
function originalSeoul(M,model) {
  const gs=colorGroups(model);
  emit(gs[0],M.stone);
  components(gs[1]).forEach((p,i)=>{if(![6,7,8,9,10,11,12].includes(i))emit(p,M.cream);});
  components(gs[2]).forEach((p,i)=>{if(i===0)emit(p,M.mast);});
  emit(gs[3],M.redTip);
  // Exact visible envelope of the original cream drum and tapered glass sleeve.
  // Their two intersections define a broad lower band and a fine upper glass ribbon.
  lathe(M,[[13,.80,M.cream],[13.6,2.10,M.cream],[14,2.20,M.cream],[14,2.25,M.glass],
    [14.15,2.40,M.glass],[14.7037037,2.3759259,M.cream],[14.8,2.40,M.cream],
    [15.1466667,2.3566667,M.glass],[15.3,2.35,M.cream],[15.3,2.3375,M.cream],
    [16.4,2.20,M.cream],[16.8,1.0,M.cream]]);
}
function originalSkytree(M,model) {
  const gs=colorGroups(model);
  emit(gs[0],M.stone);
  components(gs[1]).forEach((p,i)=>{if(i===0)emit(p,M.cream,true);else if([5,6,7,12].includes(i))emit(p,M.cream);});
  emit(gs[2],M.glass);
}
function originalTokyo(M,model) {
  const gs=colorGroups(model);
  emit(gs[0],M.stone);
  components(gs[1]).forEach((p,i)=>emit(p,M.cream,i>=7));
  components(gs[2]).forEach((p,i)=>emit(p,M.red,i<2));
  emit(gs[3],M.glass);
}

function eiffel(M,row) {
  originalEiffel(M,original(row.short));
  liftGate(M,row,0,.08);
  // Lower and middle viewing terraces keep their three original solid parapets and platform sizes.
  for(const [y,r] of [[5.285,2.83],[9.485,1.66],[20.485,.55]]) {
    const n=r>2?9:r>1?5:2;
    for(const angle of [0,90,180,270]) local(0,0,0,angle,()=>{
      box(M.bronze,0,y+.27,r,2*r,.032,.04);
      for(let i=0;i<=n;i++) box(M.bronze,-r+i*2*r/n,y+.135,r,.028,.27,.035);
    });
  }
  plaque(M,0,0,5.16,2.901,2.10,.28);
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    const x=sx*4.35,z=sz*4.35;
    for(const dx of [-.32,.32]) for(const dz of [-.32,.32]) cylinder(M.bronze,x+dx,.273,z+dz,.040,.036,{seg:6,res:40});
    box(M.iron,x-sx*.32,.35,z-sz*.32,.13,.18,.15);
    const light=box(M.lamp,x-sx*.32,.439,z-sz*.32,.10,.02,.12);transform(light,{rotX:sz*24,about:[x-sx*.32,.439,z-sz*.32]});
  }
  bench(M,-2.30,1.20,0,1.18,24);planter(M,2.15,1.32,0,.88);
  info(M,0,1.58,.44,0);bin(M,-1.68,-.88,0);
}

function seoul(M,row) {
  originalSeoul(M,original(row.short));
  // A compact entry passage remains directly under the original curved canopy.
  for(const s of [-1,1]) box(M.door,s*.755,1.235,(1.10+row.entrance.z)/2,.15,2.11,row.entrance.z-1.10+.03);
  entryDoor(M,1,row.entrance.x,row.entrance.z,.22,1.30,1.88);
  plaque(M,1,0,2.43,1.438,1.70,.29);
  galleryRound(M,0,14.16,14.69,2.3996,24,2.3765);
  // Small gallery seats and instrument silhouettes sit behind the flat glazing, with no glass texture noise.
  for(const a of [-.55,.55,2.60,3.65]) {
    const x=Math.sin(a)*2.397,z=Math.cos(a)*2.397;
    const p=box(M.curtain,x,14.40,z,.13,.17,.008);transform(p,{rotY:a*180/Math.PI,about:[x,14.40,z]});
  }
  for(const y of [4.15,8.10,11.9]) cylinder(M.frame,0,y,0,.71-(y/13.4)*.14,.045,{seg:24,res:40,caps:false});
  boothWindow(M,-1.315,1.22,-.36,.70,.81,-90);
  boothWindow(M,1.315,1.31,.27,.62,.64,90);
  local(0,0,-1.115,180,()=>entryDoor(M,1,0,0,.22,.74,1.73));
  utility(M,1.30,-.61);
  cylinder(M.mast,-1.255,1.18,-1.06,.026,2.02,{seg:8,res:40});
  for(const y of [.40,1.60])box(M.frame,-1.255,y,-1.09,.065,.025,.07);
  box(M.mast,.95,2.26,-.72,.31,.20,.34);box(M.cream,.95,2.37,-.72,.39,.045,.39);
  bench(M,-1.98,1.78,.16,.92,0);planter(M,2.10,1.85,.16,.88);bin(M,2.18,.72);
  info(M,1,-1.98,-1.65);
}

function skytree(M,row) {
  originalSkytree(M,original(row.short));
  const cx=-.1105495,front=3.453757;
  // Keep the original small, fully walled gable-roofed entry kiosk and its original location.
  for(const s of [-1,1]) box(M.door,cx+s*.83,1.285,(front+row.entrance.z)/2,.15,2.21,row.entrance.z-front+.025);
  entryDoor(M,2,row.entrance.x,row.entrance.z,.22,1.45,1.98,-.035,.20);
  plaque(M,2,cx,2.35,3.678,1.70,.20);
  const cross=components(colorGroups(original(row.short))[1]);
  for(const i of [1,2]) {
    const p=cross[i],dz=row.entrance.z-3.5178+.008;
    for(let v=2;v<p.positions.length;v+=3)p.positions[v]+=dz;
    p.box=bounds(p.positions);emit(p,M.cream);
  }
  galleryRound(M,cx,24.35,24.90,2.12,24);
  galleryRound(M,cx,28.15,28.70,1.27,20);
  boothWindow(M,cx-.923,1.23,3.05,.49,.80,-90);
  utility(M,cx+.905,3.03,.16,90);
  cylinder(M.mast,cx-.88,1.25,2.74,.024,2.14,{seg:8,res:40});
  box(M.mast,cx-.47,2.44,2.89,.25,.18,.25);
  // Warm perimeter furnishings stay on the original offset square foundation.
  bench(M,-2.54,1.97,.16,1.06,90);planter(M,2.04,2.79,.16,.86);planter(M,-2.24,2.95,.16,.70);
  bin(M,1.34,2.85);info(M,2,-1.60,2.72);
}

function tokyo(M,row) {
  originalTokyo(M,original(row.short));
  liftGate(M,row,3,.16);
  gallerySquare(M,8.20,8.65,2.21,8);
  gallerySquare(M,16.60,17.05,.91,4);
  plaque(M,3,0,8.83,2.244,1.96,.25);
  // Narrow ladders and joint straps enrich, rather than thicken, the original open lattice.
  for(const x of [-.20,.20]) beam(M.iron,[x,.25,-.57],[x,7.94,-.57],.025);
  for(let y=.44;y<7.9;y+=.40) beam(M.cream,[-.20,y,-.57],[.20,y,-.57],.026);
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    box(M.stone,sx*4.02,.24,sz*4.02,.42,.16,.42);
    for(const dx of [-.13,.13]) for(const dz of [-.13,.13]) cylinder(M.red,sx*4.02+dx,.34,sz*4.02+dz,.032,.035,{seg:6,res:40});
  }
  bench(M,-2.30,1.84,.16,1.18,0);planter(M,2.27,1.62,.16,.95);
  info(M,3,1.84,.58);bin(M,-1.92,-1.41);
}

export default async function make(row) {
  const kind=Number(row.short.match(/twr-0([1-4])/)[1])-1;
  const {materials,M}=palette(kind);
  [eiffel,seoul,skytree,tokyo][kind](M,row);
  // Correct only original rounding error: catalog dimensions and centered footprint are exact.
  const extent=bounds(allParts().flatMap(p=>p.positions)),s=[row.w/(extent.max[0]-extent.min[0]),row.h/(extent.max[1]-extent.min[1]),row.d/(extent.max[2]-extent.min[2])];
  const center=[(extent.min[0]+extent.max[0])/2,extent.min[1],(extent.min[2]+extent.max[2])/2];
  for(const p of allParts()) {
    for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-center[k])*s[k];
    p.box=bounds(p.positions);
  }
  return {materials,textures:await sharedTextures(),bake:{strength:.15}};
}
