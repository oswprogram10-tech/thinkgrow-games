// prp091: preserve the six originals' layout, per-part linear vertex colours and top slopes.
import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, paintTexture, woodTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

// Each entry was independently sampled from that original GLB (COLOR_0; its materials are white).
const SOURCE = {
  'partition-study-desk-001': { ivory: [.8387989998,.7835378051,.6653872728], frame: [.3613067865,.4620769918,.4851499498], panel: [.4735314846,.5972017646,.6375968456] },
  'partition-study-desk-003': { ivory: [.8387989998,.7835378051,.6653872728], frame: [.3613067865,.4620769918,.4851499498], panel: [.6724431515,.5028864741,.5711248517] },
  'partition-study-desk-002': { ivory: [.8387989998,.7835378051,.6653872728], frame: [.3613067865,.4620769918,.4851499498], panel: [.5332763791,.5972017646,.3915724754] },
  'lectern-001': { ivory: [.8387989998,.7835378051,.6653872728], wood: [.6307571530,.4564110339,.2746773064] },
  'lectern-003': { ivory: [.8387989998,.7835378051,.6653872728], wood: [.6307571530,.4564110339,.2746773064] },
  'lectern-002': { ivory: [.8387989998,.7835378051,.6653872728], wood: [.6307571530,.4564110339,.2746773064] },
};
const M = { ivory:0, frame:1, panel:2, wood:3, rubber:4, metal:5, ink:6, cover:7, paper:8, atlas:9, seam:10, edge:11, woodEdge:12, pencil:13, book:14 };
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const solid = c => [...c.map(lin),1];
const tint = (c, base, k=1) => [...c.map((v,i)=>v*k/lin(base[i])),1];
const rb = (m,x,y,z,w,h,d,r=.003,opts={}) => roundedBox(m,x,y,z,w,h,d,r,{seg:1,res:.4,uv:.65,...opts});
const tiles = {
  page:[0,0,256,256], focus:[256,0,256,64], resources:[256,64,256,64], teacher:[256,128,256,64], classroom:[256,192,256,64],
  spine1:[0,256,128,256], spine2:[128,256,128,256], inventory:[256,256,256,128], memo:[256,384,256,128],
};
function label(tile,x,y,z,w,h,face='+z') {
  const p=decal(M.atlas,x,y,z,w,h,face),[u,v,a,b]=tiles[tile];
  p.uvs=p.uvs.map((n,i)=>(n*(i%2?b:a)+(i%2?v:u))/512);
  return p;
}
function screw(x,y,z,face='+z',r=.005) {
  const axis=face.includes('x')?'x':'z';
  cylinder(M.metal,x,y,z,r,.002,{axis,seg:8,res:1});
  decal(M.ink,x+(face==='+x'?.0011:face==='-x'?-.0011:0),y,z+(face==='+z'?.0011:face==='-z'?-.0011:0),r*1.15,r*.18,face);
}
function pencilTip(x,y,z,axis){
  const center=[x,y,z],a=axis==='x'?0:axis==='y'?1:2,other=[0,1,2].filter(k=>k!==a),len=.014,r=.004;
  const p=cylinder(M.wood,x,y,z,r,len,{axis,seg:7,res:1});
  for(let i=0;i<p.positions.length;i+=3){
    const t=(p.positions[i+a]-center[a])/len+.5;
    for(const k of other)p.positions[i+k]=center[k]+(p.positions[i+k]-center[k])*t;
    if(Math.abs(p.normals[i+a])<.5){p.normals[i+a]=-r/len;const l=Math.hypot(...p.normals.slice(i,i+3));for(let k=0;k<3;k++)p.normals[i+k]/=l;}
  }
  refreshBounds(p);
  const tip=center.slice();tip[a]-=.006;
  cylinder(M.ink,...tip,.0012,.004,{axis,seg:7,res:1});
}
function horizontalBook(x,y,z,w,d,h,cover=M.cover,print=true) {
  rb(cover,x,y+.002,z,w,.004,d,.0015);
  // Page corners are hidden by the softly rounded covers, so use a cheap inset core.
  box(M.paper,x,y+h/2,z,w-.008,h-.008,d-.009);
  rb(cover,x,y+h-.002,z,w,.004,d,.0015);
  rb(cover,x-w/2+.003,y+h/2,z,.006,h,d,.002);
  if(print){
    label('page',x+.002,y+h+.0007,z,w-.018,d-.016,'up');
    rb(M.pencil,x+w*.27,y+h+.0008,z+d/2-.008,.012,.0016,.042,.0005);
  }
  // Three fine page edges make the stack readable without adding a second texture.
  for(const q of [.34,.58,.77]) decal(M.edge,x,y+h*q,z+d/2-.0038,w-.018,.0007,'+z');
}
function uprightBook(x,y,z,w,h,d,tile,cover=M.cover) {
  rb(cover,x,y+h/2,z,w,h,d,.002);
  box(M.paper,x,y+h/2,z+.004,w-.008,h-.012,d-.006);
  rb(cover,x,y+h/2,z+d/2-.002,w,h,.006,.002);
  label(tile,x,y+h/2,z+d/2+.0012,w-.008,h-.017);
}
function topWarp(part,W,key) {
  // Front-to-back and thickness vectors copied from each original's tilted top corners.
  const v = key.endsWith('003') ? [.188111,.501326,.051683,.018246]
    : key.endsWith('002') ? [.14235,.557822,.053126,.014946]
    : [.095507,.541644,.054164,.00955];
  const [dy,dz,ty,tz]=v, a=ty/.055,b=-dy/.55,c=tz/.055,d=dz/.55,det=a*d-b*c;
  for(let i=0;i<part.positions.length;i+=3){
    const y=part.positions[i+1],z=part.positions[i+2];
    part.positions[i+1]=1.04+a*y+b*z; part.positions[i+2]=c*y+d*z;
    const ny=part.normals[i+1],nz=part.normals[i+2],n=[part.normals[i],(d*ny-c*nz)/det,(-b*ny+a*nz)/det],len=Math.hypot(...n);
    for(let k=0;k<3;k++)part.normals[i+k]=n[k]/len;
  }
  refreshBounds(part); return part;
}
function refreshBounds(p){
  p.box={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++){
    p.box.min[k]=Math.min(p.box.min[k],p.positions[i+k]);p.box.max[k]=Math.max(p.box.max[k],p.positions[i+k]);
  }
}
function exactSize({w,d,h}){
  // Rounding an oblique top shortens its AABB slightly; restore the exact catalog envelope.
  const ps=allParts(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of ps.filter(p=>!p.decal))for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++){
    min[k]=Math.min(min[k],p.positions[i+k]);max[k]=Math.max(max[k],p.positions[i+k]);
  }
  const size=[w,h,d],mid=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of ps){
    for(let i=0;i<p.positions.length;i+=3){
      const n=[];
      for(let k=0;k<3;k++){const scale=size[k]/(max[k]-min[k]);p.positions[i+k]=(p.positions[i+k]-mid[k])*scale;n[k]=p.normals[i+k]/scale;}
      const l=Math.hypot(...n);for(let k=0;k<3;k++)p.normals[i+k]=n[k]/l;
    }
    refreshBounds(p);
  }
}

function desk(row,key){
  const {w:W,d:D,h:H}=row, vx=W/1.1,vz=D/.68;
  rb(M.ivory,0,.69,0,W,.06,D,.009,{seg:2,res:.25,uv:.7});
  // Ivory edge banding stays ivory; it is not wood.
  decal(M.edge,0,.7203,D/2-.017,W-.027,.0025,'up');
  const panelX=.53*vx,panelD=.65*vz,panelT=.035*vx,backZ=-.31*vz,backT=.035*vz;
  for(const s of [-1,1])rb(M.panel,s*panelX,.91,0,panelT,.42,panelD,.007,{res:.25,uv:.28});
  rb(M.panel,0,.91,backZ,W,.42,backT,.007,{res:.3,uv:.28});
  // Same-hue routed edge seams on the inside of the matte privacy panels.
  const inner=panelX-panelT/2;
  for(const s of [-1,1]){
    const x=s*(inner-.0006),face=s<0?'+x':'-x';
    for(const y of [.747,1.089])decal(M.seam,x,y,0,panelD-.052,.0028,face);
    for(const z of [-panelD/2+.025,panelD/2-.025])decal(M.seam,x,.918,z,.0028,.342,face);
    for(const y of [.76,1.067])screw(s*(inner-.0014),y,-panelD/2+.042,face,.004);
  }
  const iz=backZ+backT/2+.0008;
  for(const y of [.747,1.089])decal(M.seam,0,y,iz,W-.071,.0028,'+z');
  for(const s of [-1,1]){
    rb(M.metal,s*(W/2-.054),.765,iz+.001,.023,.033,.003,.003);
    screw(s*(W/2-.054),.765,iz+.0032,'+z',.0042);
  }
  label('memo',-.25*vx,.974,iz+.0005,.18,.09);
  // Independent base layouts are retained, including the reinforced model's side rails.
  if(key.endsWith('003')){
    for(const s of [-1,1]){
      rb(M.frame,s*.46*vx,.335,0,.055*vx,.65,.6*vz,.007,{res:.3});
      rb(M.rubber,s*.46*vx,.006,0,.055*vx,.012,.6*vz,.003);
      for(const z of [-.22,.22])screw(s*(.46*vx+.055*vx/2+.001),.61,z*vz,s<0?'-x':'+x',.005);
    }
    rb(M.frame,0,.4488,-.2584*vz,.94*vx,.065,.04*vz,.005);
  }else{
    const lx=.48*vx,lz=(key.endsWith('002')?.26:.27)*vz,tx=.045*vx,tz=.045*vz;
    for(const s of [-1,1])for(const q of [-1,1]){
      rb(M.frame,s*lx,.339,q*lz,tx,.642,tz,.005,{res:.3});
      rb(M.rubber,s*lx,.009,q*lz,tx,.018,tz,.0035);
      rb(M.frame,s*lx,.047,q*lz,tx+.002,.012,tz+.002,.003);
      screw(s*lx,.615,q*lz+tz/2+.001,'+z',.0045);
    }
    if(key.endsWith('002')){
      for(const s of [-1,1])rb(M.frame,s*lx,.13,0,tx,.035,.58*vz,.004);
      rb(M.frame,0,.4488,-.2244*vz,.94*vx,.055,.04*vz,.005);
    }
  }
  // Notebook, pencil rest, two pencils, eraser, stationery cup, and a small bag hook.
  horizontalBook(-.19*vx,.721,.082,.285,.23,.019,M.cover,true);
  rb(M.edge,.17,.724,-.13,.24,.005,.019,.002);
  cylinder(M.pencil,.17,.731,-.13,.004,.205,{axis:'x',seg:7,res:1});
  pencilTip(.0605,.731,-.13,'x');
  cylinder(M.metal,.267,.731,-.13,.0042,.012,{axis:'x',seg:7,res:1});
  cylinder(M.book,.279,.731,-.13,.0041,.012,{axis:'x',seg:7,res:1});
  cylinder(M.cover,.16,.732,-.105,.0034,.19,{axis:'x',seg:7,res:1});
  rb(M.paper,.318,.731,-.115,.041,.019,.024,.003);
  const cupX=.37*vx,cupZ=-.20*vz;
  rb(M.frame,cupX,.728,cupZ,.072,.012,.063,.003);
  for(const s of [-1,1])rb(M.frame,cupX+s*.032,.756,cupZ,.008,.057,.063,.002);
  rb(M.frame,cupX,.756,cupZ-.027,.064,.057,.009,.002);
  rb(M.frame,cupX,.743,cupZ+.027,.064,.03,.009,.002);
  for(let i=0;i<2;i++){
    cylinder(i?M.pencil:M.cover,cupX-.014+i*.026,.797,cupZ,.004,.12,{axis:'y',seg:7,res:1});
    cylinder(M.metal,cupX-.014+i*.026,.853,cupZ,.0042,.008,{axis:'y',seg:7,res:1});
    cylinder(M.book,cupX-.014+i*.026,.861,cupZ,.0041,.008,{axis:'y',seg:7,res:1});
  }
  const hx=.39*vx,hz=.19*vz;
  rb(M.metal,hx,.631,hz,.027,.027,.008,.003);
  rb(M.metal,hx,.607,hz+.011,.009,.035,.01,.003);
  rb(M.metal,hx,.592,hz+.019,.009,.008,.025,.003);
  label('focus',.20*vx,.7207,D/2-.049,.205,.039,'up');
}

function lectern(row,key){
  const {w:W,d:D}=row,vx=W/.75,vz=key.endsWith('003')?.97:key.endsWith('002')?1.05:1;
  const bx=.325*vx,t=.045*vx,bz=.24*vz;
  // Warm tan side panels and back; three ivory shelves face the teacher at +z.
  for(const s of [-1,1]){
    rb(M.wood,s*(bx-t/2),.504,0,t,.992,2*bz,.006,{res:.25,uv:.65});
    for(const z of [-bz+.04,bz-.04])rb(M.rubber,s*(bx-t/2),.004,z,t-.008,.008,.038,.002);
    for(const y of [.08,.50,.92])screw(s*(bx+.0006),y,bz-.04,s<0?'-x':'+x',.0055);
  }
  rb(M.wood,0,.50,-bz+.0225*vz,2*bx,.984,.045*vz,.006,{res:.25,uv:.65});
  for(const y of [.0225,.50,.9775]){
    rb(M.ivory,0,y,.0225*vz,2*(bx-t),.045,2*bz-.045*vz,.006,{res:.25,uv:.65});
    decal(M.edge,0,y-.012,bz+.0005,2*(bx-t)-.018,.002,'+z');
  }
  label('resources',.04,.501,bz+.0011,.18,.028);
  label('teacher',.02,.024,bz+.0011,.17,.028);
  // A few distinct, individually covered books, leaving both shelf openings legible.
  uprightBook(-.18*vx,.047,.025,.06,.29,.21,'spine1',M.cover);
  uprightBook(-.107*vx,.047,.025,.05,.245,.21,'spine2',M.book);
  uprightBook(-.044*vx,.047,.025,.043,.27,.21,'spine1',M.frame);
  rb(M.metal,-.223*vx,.15,.024,.008,.20,.16,.002);
  rb(M.metal,-.205*vx,.051,.024,.044,.007,.16,.002);
  horizontalBook(.13*vx,.047,.025,.19,.245,.033,M.book,false);
  horizontalBook(.13*vx,.081,.031,.18,.23,.025,M.cover,false);
  horizontalBook(-.11*vx,.524,.019,.25,.24,.036,M.cover,false);
  horizontalBook(-.095*vx,.561,.022,.23,.23,.022,M.book,false);
  label('resources',-.095*vx,.573,.1332,.17,.014);
  // A small open correspondence tray with a visible paper bundle.
  rb(M.frame,.177*vx,.535,.023,.17,.018,.22,.003);
  for(const s of [-1,1])rb(M.frame,.177*vx+s*.081,.555,.023,.008,.044,.22,.002);
  rb(M.paper,.177*vx,.549,.036,.146,.012,.18,.002);
  label('memo',.177*vx,.5558,.036,.14,.16,'up');
  label('inventory',0,.17,-bz-.0009,.195,.075,'-z');
  // Cabinet joinery on the back, with small countersunk fasteners.
  for(const y of [.047,.50,.953]){
    decal(M.woodEdge,0,y,-bz-.0007,2*bx-.035,.0018,'-z');
    for(const s of [-1,1])screw(s*(bx-.026),y,-bz-.001,'-z',.0045);
  }
  const start=allParts().length;
  rb(M.wood,0,0,0,W,.055,.55,.008,{seg:2,res:.23,uv:.65});
  // Shallow retaining lip, lesson notebook and chalk/marker groove lie on the sloping original top.
  rb(M.wood,0,.034,.219,W-.105,.015,.018,.004);
  horizontalBook(-.058,.029,-.012,.30,.274,.016,M.cover,true);
  rb(M.woodEdge,.235,.029,.014,.018,.002,.235,.0008);
  cylinder(M.pencil,.232,.037,.018,.004,.18,{axis:'z',seg:7,res:1});
  pencilTip(.232,.037,-.079,'z');
  cylinder(M.metal,.232,.037,.105,.0042,.012,{axis:'z',seg:7,res:1});
  cylinder(M.book,.232,.037,.117,.0041,.012,{axis:'z',seg:7,res:1});
  for(const p of allParts().slice(start))topWarp(p,W,key);
}

async function atlas(){
  const c=P,hex=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join('');
  const ink=hex(c.navy),cream=hex(c.ivory),edge=hex(c.sand);
  const text=(x,y,t,size=23,fill=ink,extra='')=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" ${extra}>${t}</text>`;
  const tag=(y,t)=>`<rect x="257" y="${y+1}" width="254" height="62" rx="9" fill="${cream}" stroke="${edge}" stroke-width="3"/>${text(384,y+41,t,25,ink,'text-anchor="middle"')}`;
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei,sans-serif"><rect width="512" height="512" fill="${cream}"/><rect x="4" y="4" width="248" height="248" rx="9" fill="${cream}" stroke="${edge}" stroke-width="3"/>`;
  svg+=text(24,44,'오늘의 배움',29)+text(26,73,'읽고 · 쓰고 · 생각해요',15);
  for(let i=0;i<6;i++)svg+=`<path d="M 28 ${99+i*23} H 229" stroke="${hex(c.sky)}" stroke-width="2"/>`;
  svg+=`<path d="M 35 104 l 8 7 14 -18 M 35 150 l 8 7 14 -18" fill="none" stroke="${hex(c.teal)}" stroke-width="4"/>`;
  svg+=tag(0,'차근차근 · 스스로')+tag(64,'학습 자료')+tag(128,'교사용')+tag(192,'함께 배우는 교실');
  for(const [x,t,color]of [[0,'수업노트',c.sky],[128,'이야기',c.blush]]){
    svg+=`<rect x="${x+1}" y="257" width="126" height="254" rx="7" fill="${hex(color)}"/><rect x="${x+10}" y="276" width="108" height="7" fill="${cream}"/>`;
    [...t].forEach((q,i)=>svg+=text(x+64,321+i*35,q,27,ink,'text-anchor="middle"'));
    svg+=text(x+64,494,'학교  01',16,ink,'text-anchor="middle"');
  }
  svg+=`<rect x="260" y="260" width="248" height="120" rx="7" fill="${cream}" stroke="${edge}" stroke-width="3"/>`;
  svg+=text(384,297,'학교 비품',26,ink,'text-anchor="middle"')+text(384,327,'교실 · 학습 가구',19,ink,'text-anchor="middle"')+text(384,356,'관리번호  079–080',17,ink,'text-anchor="middle"');
  svg+=`<rect x="259" y="387" width="250" height="122" rx="5" fill="${hex(c.butter)}"/>`;
  svg+=text(277,419,'오늘 할 일',24)+text(278,454,'✓ 읽기   ✓ 생각하기',20)+text(278,485,'내 생각을 적어요',19);
  return drawing(svg+'</g></svg>',512,512);
}

export default async function make(row){
  const key=row.short.replace(/^interior-200-/,'').replace(/-v1$/,''),s=SOURCE[key];
  if(!s)throw new Error('Unknown prp091 asset '+row.short);
  const variant=key.endsWith('003')?2:key.endsWith('002')?1:0;
  const panel=s.panel||[.4735314846,.5972017646,.6375968456],frame=s.frame||[.3613067865,.4620769918,.4851499498];
  const materials=[
    {name:'Original ivory laminate',texture:0,color:tint(s.ivory,P.cream)},
    {name:'Original blue-grey base / stationery',texture:1,color:tint(frame,P.white)},
    {name:'Original variant matte screen colour',texture:1,color:tint(panel,P.white)},
    {name:'Original warm tan wood',texture:2,color:tint(s.wood||SOURCE['lectern-001'].wood,WOODS.oak.base)},
    {name:'Soft rubber glides',color:solid(P.charcoal)},
    {name:'Satin fasteners and hook',color:solid(P.steel)},
    {name:'Recessed screw slot',color:solid(P.navy)},
    {name:'Notebook binding',texture:1,color:tint([P.sky,P.sage,P.blush][variant].map(lin),P.white)},
    {name:'Paper page blocks',color:solid(P.ivory)},
    {name:'Shared Korean labels and notebook atlas',texture:3},
    {name:'Same-colour panel seam',color:[...panel.map(v=>v*.79),1]},
    {name:'Ivory edge seam',color:[...s.ivory.map(v=>v*.78),1]},
    {name:'Warm wood routed join',color:[...(s.wood||SOURCE['lectern-001'].wood).map(v=>v*.73),1]},
    {name:'Ochre pencil lacquer',color:solid(P.butter)},
    {name:'Rose workbook binding',texture:1,color:tint(P.peach.map(lin),P.white)},
  ];
  const textures=[
    await paintTexture(P.cream,{seed:91,size:128,chips:1}),
    await paintTexture(P.white,{seed:91,size:128,chips:1}),
    await woodTexture({...WOODS.oak,grain:.018},{seed:91,size:256,marks:true}),
    await atlas(),
  ];
  // Compensate JPEG quantisation and grain darkening using the actual encoded texture.
  // This keeps every main surface's mean hue/value equal to its own original COLOR_0.
  const bases=[P.cream,P.white,WOODS.oak.base];
  const means=await Promise.all(textures.slice(0,3).map(async t=>(await sharp(t.data).stats()).channels.slice(0,3).map(c=>c.mean)));
  for(const m of materials)if(m.texture!==undefined&&m.texture<3&&m.color){
    m.color=m.color.map((v,i)=>i===3?v:v*lin(bases[m.texture][i])/lin(means[m.texture][i]));
  }
  if(key.startsWith('partition'))desk(row,key);else lectern(row,key);
  exactSize(row);
  return {materials,textures,bake:{strength:.34,far:.19}};
}
