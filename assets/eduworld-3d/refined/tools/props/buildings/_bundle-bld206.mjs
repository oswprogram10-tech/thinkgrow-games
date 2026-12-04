// L17 arboretum and geology interpretation centres. Original A gable, B hip,
// miniature window joinery, twin-slope porch roof and B pergola remain separate.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { LABELS, bundleTextures } from './_bundle-bld206-textures.mjs';

const soft = {seg:1,res:10};
const mix = (a,b,t) => a.map((v,i)=>v*(1-t)+b[i]*t);
const linear = c => [...c.map(v=>{const t=v/255;return t<=.04045?t/12.92:((t+.055)/1.055)**2.4;}),1];

function label(m,key,x,y,z,w,h,facing='+z') {
  const part=decal(m,x,y,z,w,h,facing), [u,v,rw,rh]=LABELS[key];
  part.uvs=part.uvs.map((q,i)=>(i%2?v+q*rh:u+q*rw)/512);
  return part;
}

function local(x,z,angle,make) {
  const first=allParts().length;make();
  for(const part of allParts().slice(first)) transform(part,{rotY:angle,move:[x,0,z]});
}

function surface(mat,points,uv=1.6) {
  const a=points[1].map((v,k)=>v-points[0][k]),b=points[2].map((v,k)=>v-points[0][k]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=Math.hypot(...n);
  const tangent=a.map(v=>v/Math.hypot(...a)),normal=n.map(v=>v/len);
  const bitangent=[normal[1]*tangent[2]-normal[2]*tangent[1],normal[2]*tangent[0]-normal[0]*tangent[2],normal[0]*tangent[1]-normal[1]*tangent[0]];
  const p={material:mat,positions:points.flat(),normals:points.flatMap(()=>n.map(v=>v/len)),
    uvs:points.flatMap(q=>[q.reduce((v,c,k)=>v+c*tangent[k],0)/uv,q.reduce((v,c,k)=>v+c*bitangent[k],0)/uv]),indices:points.length===3?[0,1,2]:[0,1,2,0,2,3],
    box:{min:[0,1,2].map(k=>Math.min(...points.map(q=>q[k]))),max:[0,1,2].map(k=>Math.max(...points.map(q=>q[k])))}};
  allParts().push(p);return p;
}

function gable(g,m,{w,d,cz,eave,rise,cap=false}) {
  const x=w/2,z0=cz-d/2,z1=cz+d/2,peak=eave+rise;
  surface(m.roof,[[-x,eave,z1],[x,eave,z1],[x,peak,cz],[-x,peak,cz]]);
  surface(m.roof,[[x,eave,z0],[-x,eave,z0],[-x,peak,cz],[x,peak,cz]]);
  surface(m.roofEdge,[[-x,eave,z0],[-x,eave,z1],[-x,peak,cz]]);
  surface(m.roofEdge,[[x,eave,z1],[x,eave,z0],[x,peak,cz]]);
  for(const z of [z0,z1]) box(m.roofEdge,0,eave,z,w,.12,.09);
  if(cap) cylinder(m.roofEdge,0,peak+.025,cz,g.H-peak-.025,w,{axis:'x',seg:8,res:10});
  else cylinder(m.roofEdge,0,peak+.025,cz,.0433,w,{axis:'x',seg:8,res:10});
}

function hip(g,m) {
  const x=(g.W-.1)/2,z0=g.cz-(g.bd+.4)/2,z1=g.cz+(g.bd+.4)/2,r=x/2;
  const a=[-x,g.top,z1],b=[x,g.top,z1],c=[x,g.top,z0],d=[-x,g.top,z0];
  const r0=[-r,g.H,g.cz],r1=[r,g.H,g.cz];
  surface(m.roof,[a,b,r1,r0]);surface(m.roof,[c,d,r0,r1]);
  surface(m.roof,[d,a,r0]);surface(m.roof,[b,c,r1]);
  for(const z of [z0,z1]) box(m.roofEdge,0,g.top,z,2*x,.12,.1);
  for(const xx of [-x,x]) box(m.roofEdge,xx,g.top,g.cz,.1,.12,z1-z0);
}

// Window and entrance holes are real openings; the original has no cut-away faces.
function wall(m,axis,fixed,lo,hi,y0,y1,holes) {
  const cuts=[...new Set([y0,y1,...holes.flatMap(h=>[Math.max(y0,h.y0),Math.min(y1,h.y1)])])].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++) {
    const a=cuts[i-1],b=cuts[i];if(b<=a||a<y0||b>y1)continue;
    const open=holes.filter(h=>h.y0<b&&h.y1>a).sort((a,b)=>a.lo-b.lo);let at=lo;
    for(const h of [...open,{lo:hi,hi}]) {
      if(h.lo>at+.00001) {
        const span=h.lo-at,c=(at+h.lo)/2;
        if(axis==='z')box(m,c,(a+b)/2,fixed,span,b-a,.14);
        else box(m,fixed,(a+b)/2,c,.14,b-a,span);
      }
      at=Math.max(at,h.hi);
    }
  }
}

function window(m,g,win,index) {
  const {x,z,angle,y,w,h,upper}=win;
  local(x,z,angle,()=>{
    const frame=.065;
    box(m.inside,0,y,-.2,w+.02,h+.02,.025);
    // A specimen card and a shelf actually sit behind the single original-colour pane.
    const card=decal(m.specimen,0,y-.015,-.179,w*.7,h*.72,'+z');
    card.uvs=card.uvs.map((v,i)=>i%2?v:(v+(g.rock?1:0))/2);
    box(m.wood,0,y-h/2+.045,-.065,w,.04,.28);
    for(const s of [-1,1]) {
      box(m.trim,s*(w+frame)/2,y,.03,frame,h+.13,.075);
      box(m.trim,0,y+s*(h+frame)/2,.03,w,frame,.075);
    }
    box(m.trim,0,y-h/2-.07,.09,w+.22,.07,.19);
    // Pane and glazing bars have different front planes; no overlapping coplanar faces.
    decal(m.glass,0,y,.095,w,h,'+z');
    box(m.trim,0,y,.113,.035,h,.024);
    box(m.trim,0,y-.0475,.113,w,.035,.024);
    box(m.trim,w*.35,y-.1,.132,.035,.09,.025);
    if(upper) {
      for(const s of [-1,1]) box(m.curtain,s*(w/2-.035),y,-.04,.055,h,.025);
      if(angle===0) {
        const yy=y-h/2-.17;
        // Two brackets join the slim upper planters to the original wall.
        for(const s of [-1,1])box(m.metal,s*w*.32,yy-.08,.075,.035,.035,.15);
        box(g.rock?m.sand:m.pot,0,yy,.13,w*.87,.14,.18);
        box(m.soil,0,yy+.075,.13,w*.8,.012,.13);
        for(let i=-1;i<=1;i++) {
          box(m.leaf,i*w*.25,yy+.13,.13,.115,.11,.115);
          box(g.rock?m.lilac:m.flower,i*w*.25,yy+.2,.13,.065,.045,.065);
        }
      }
    }
    if(!upper&&angle===0&&index%2===0) {
      const yy=y-h/2-.155;
      box(m.pot,0,yy,.13,w*.72,.15,.18);
      box(m.soil,0,yy+.08,.13,w*.65,.015,.13);
      for(let i=-1;i<=1;i++) {
        box(m.leaf,i*w*.22,yy+.145,.13,.12,.12,.115);
        box(g.rock?m.lilac:m.flower,i*w*.22,yy+.22,.13,.065,.045,.065);
      }
    }
  });
}

function door(m,g) {
  const {doorZ:z,front}=g,height=g.B?1.57:1.5,bottom=.18,w=.76;
  const length=z-front;
  for(const s of [-1,1]) {
    box(m.wall,s*.415,bottom+height/2,(front+z)/2,.07,height,length);
    box(m.trim,s*.415,bottom+height/2,z-.025,.07,height,.09);
  }
  box(m.trim,0,bottom+height-.04,(front+z)/2,.9,.08,length+.04);
  box(m.door,0,bottom+(height-.08)/2,z-.03,w,height-.08,.06);
  for(const s of [-1,0,1])box(m.brass,s*.216,.9,z+.01,.018,1.2,.014);
  box(m.brass,.23,.94,z+.035,.035,.16,.04);
  label(m.atlas,'open',0,1.365,z+.018,.32,.12);
  const outer=Math.min(g.D/2-.008,z+.19),stepD=.35;
  box(m.stone,0,.04,outer-stepD/2,.98,.08,stepD);
  box(m.trim,0,.115,z-.08,.9,.07,.24);
  box(m.trim,0,.165,z-.05,.86,.03,.16);
  box(m.dark,0,.184,z-.08,.66,.008,.12);
  for(const s of [-1,1]) {
    const x=s*.52;
    box(m.metal,x,1.55,z-.035,.12,.19,.11);
    box(m.light,x,1.55,z+.026,.075,.115,.018);
  }
}

function porch(m,g) {
  box(m.wood,0,.115,g.porchZ,g.bw+.25,.13,.9);
  for(const s of [-1,1])box(m.post,s*(g.bw/2+.025),1.13,g.porchZ+.37,.09,1.9,.09);
  gable(g,m,{w:g.B?g.W-.05:g.W,d:1.06,cz:g.porchZ,eave:2.03,rise:.35});
  // The original central sign remains attached to the wall behind the porch roof.
  roundedBox(m.door,0,2.075,g.front+.1,1.8,.75,.09,.015,soft);
  label(m.atlas,g.key,0,2.075,g.front+.151,1.73,.64);
  // A small matching fascia plaque makes the centre name legible from the street.
  const signZ=g.porchZ+.558;
  box(m.door,0,2.085,signZ-.028,3.45,.36,.05);
  label(m.atlas,g.key,0,2.085,signZ,3.38,.33);
  if(g.B) {
    const x0=-g.bw/2,x1=-g.bw*.1,z0=g.front+.05,z1=z0+1.3;
    for(const x of [x0,x1])for(const z of [z0,z1])box(m.wood,x,1.075,z,.09,2.15,.09);
    for(let i=0;i<7;i++)box(m.post,x0+(x1-x0)*i/6,2.195,(z0+z1)/2,.065,.09,1.45);
    // A beam on the two outer posts supports the original projecting pergola rafters.
    box(m.wood,(x0+x1)/2,2.115,z1,x1-x0+.09,.07,.075);
  }
}

function planter(m,x,z,base=.18,size=1) {
  cylinder(m.pot,x,base+.14*size,z,.17*size,.28*size,{seg:8,res:10});
  cylinder(m.pot,x,base+.28*size,z,.185*size,.045*size,{seg:8,res:10,caps:false});
  cylinder(m.soil,x,base+.292*size,z,.155*size,.01,{seg:8,res:10});
  box(m.wood,x,base+.44*size,z,.025,.3*size,.025);
  for(let i=0;i<3;i++) {
    const a=i*2.1;
    roundedBox(m.leaf,x+Math.cos(a)*.055*size,base+(.47+i*.065)*size,z+Math.sin(a)*.055*size,
      .22*size,.18*size,.2*size,.05*size,soft);
  }
}

function bench(m,x,z,base=.18,w=1.15) {
  for(const s of [-1,1]) {
    box(m.metal,x+s*w*.34,base+.19,z,.045,.38,.3);
    box(m.metal,x+s*w*.34,base+.47,z-.12,.04,.35,.04);
  }
  for(let i=-1;i<=1;i++)box(m.wood,x,base+.4,z+i*.095,w,.05,.08);
  for(const y of [.54,.66])box(m.wood,x,base+y,z-.12,w,.09,.045);
}

function exhibit(m,g) {
  const x=-g.bw*.28,z=g.front+.34,y=.18;
  // This panel fits in the blank bay between the original side windows.
  local(g.bw/2,g.cz,90,()=>{
    box(m.wood,0,1.35,.035,.98,.7,.07);
    label(m.atlas,g.rock?'rockMap':'treeMap',0,1.35,.076,.92,.575);
  });
  label(m.atlas,'hours',.72,1.48,g.front+.023,.36,.135);
  box(m.door,.72,1.8,g.front+.022,.31,.15,.045);
  label(m.atlas,g.rock?'addressB':'addressA',.72,1.8,g.front+.05,.28,.105);
  // Low interpretation table, clear of the centre doorway and porch posts.
  for(const s of [-1,1])box(m.post,x+s*.4,y+.22,z,.065,.44,.31);
  box(m.wood,x,y+.47,z,1.02,.07,.4);
  if(g.rock) {
    for(let i=0;i<3;i++) {
      const xx=x-.31+i*.31;
      box(m.trim,xx,y+.525,z,.24,.04,.25);
      if(g.B) {
        // B exhibits drilled core samples, with separate visible strata.
        for(let j=0;j<3;j++)cylinder([m.clay,m.sand,m.lilac][(i+j)%3],xx,y+.57+j*.065,z,.08,.065,{seg:6,res:10});
      } else {
        const rock=box([m.clay,m.sand,m.lilac][i],xx,y+.62,z,.17,.15+(i%2)*.04,.16);
        transform(rock,{rotY:15+i*22,about:[xx,y+.62,z]});
      }
      box(m.brass,xx,y+.516,z+.14,.11,.025,.012);
    }
  } else {
    for(let i=0;i<4;i++) {
      const xx=x-.36+i*.24;
      box(i%2?m.clay:m.sand,xx,y+.59,z,.17,.16,.23);
      box(m.paper,xx,y+.6,z+.12,.12,.09,.01);
      box(m.leaf,xx,y+.71,z,.09,.06,.08);
    }
    if(g.B) {
      box(m.wood,x,y+.78,z-.14,1.02,.055,.055);
      for(const s of [-1,1])box(m.wood,x+s*.46,y+.65,z-.14,.04,.26,.04);
      for(let i=0;i<3;i++) {
        box(m.paper,x-.3+i*.3,y+.92,z-.14,.2,.23,.028);
        box(m.leaf,x-.3+i*.3,y+.92,z-.121,.045,.12,.012);
      }
    }
  }
  label(m.atlas,g.rock?'rockTitle':'treeTitle',x,y+.42,z+.206,.52,.18);
  bench(m,g.bw*.28,g.front+.32,.18,g.B?1.3:1.15);
  planter(m,g.bw/2-.22,g.porchZ+.25,.18,.85);
  for(let i=0;i<2;i++) {
    const xx=.82+i*.32,zz=g.front+.27;
    roundedBox(i?m.sand:m.door,xx,.4,zz,.27,.44,.26,.018,soft);
    box(m.metal,xx,.635,zz,.29,.035,.28);
    box(m.dark,xx,.57,zz+.138,.15,.045,.014);
    label(m.atlas,i?'waste':'paper',xx,.41,zz+.138,.23,.085);
  }
}

function services(m,g) {
  // All utilities fit inside the inherited narrow eaves; their brackets meet the wall.
  const x=.55,z=g.back,y=g.B?2.5:1.88;
  local(x,z,180,()=>{
    for(const s of [-1,1]) {
      box(m.metal,s*.25,y-.26,.07,.04,.04,.14);
      box(m.metal,s*.25,y-.16,.015,.04,.24,.03);
    }
    roundedBox(m.trim,0,y,.075,.73,.44,.15,.025,soft);
    cylinder(m.steel,-.15,y,.16,.145,.018,{axis:'z',seg:12,res:10});
    for(let i=-2;i<=2;i++)box(m.metal,-.15,y+i*.048,.177,.24,.012,.012);
    for(let i=0;i<4;i++)box(m.metal,.22,y-.12+i*.075,.16,.13,.014,.014);
    box(m.trim,.4,y-.36,.035,.025,.65,.035);
  });
  for(const xx of [-g.bw/2+.12,g.bw/2-.12]) {
    cylinder(m.metal,xx,(g.top+.14)/2,g.back-.07,.029,g.top-.14,{seg:8,res:10});
    for(const yy of [.4,1.5,g.top-.18])box(m.brass,xx,yy,g.back-.04,.075,.03,.075);
  }
  box(m.metal,0,g.top-.055,g.back-.075,g.bw,.065,.07);
  // A small roof vent is socketed into the rear slope, below the original ridge.
  const ventZ=g.cz-.85,ventY=g.top+(g.B?1.3:1.35)*(1-.85/((g.bd+.4)/2));
  box(m.steel,-.6,ventY+.035,ventZ,.32,.22,.26);
  box(m.metal,-.6,ventY+.16,ventZ,.4,.05,.32);
  for(let i=0;i<3;i++)box(m.metal,-.6,ventY-.025+i*.05,ventZ-.137,.23,.012,.015);
  // Original back is closed; compact ground services avoid adding a fictitious back door.
  box(m.trim,-.55,.35,g.back-.08,.45,.42,.13);
  box(m.metal,-.55,.4,g.back-.153,.25,.025,.015);
  planter(m,-g.bw/2+.35,g.back-.12,0,.65);
}

export default async function make(row) {
  const B=/-b-v1$/.test(row.short),rock=row.name.includes('지질');
  const g={W:row.w,D:row.d,H:row.h,B,rock,bw:row.w-(B?.5:.45),bd:row.d-(B?1.675:1.27),
    cz:B?-.5875:-.39,top:B?3.13:2.53,key:rock?(B?'rockB':'rockA'):(B?'treeB':'treeA')};
  g.front=g.cz+g.bd/2;g.back=g.cz-g.bd/2;g.porchZ=g.front+.45;
  // A's catalog approach marker is 0.175 m outside its centered bounding box.
  // Keep exact, honest geometry bounds and put its leaf at the closest usable point.
  const target=row.entrance||{x:0,z:g.D/2-.2,nx:0,nz:1};
  if(target.x!==0||target.nx!==0||target.nz!==1)throw Error('Unexpected L17 entrance');
  g.doorZ=Math.min(target.z,g.D/2-.055);
  // The originals' ochre render; the renderer pales colours, so these are saturated on purpose.
  const wallColor=rock?(B?[212,160,115]:[214,175,96])
    :(B?[219,185,108]:[211,171,86]);
  const materials=[],m={};
  const mat=(key,name,color,extra={})=>{m[key]=materials.length;materials.push({name,color,...extra});};
  mat('wall','Clear coloured render',linear(wallColor));
  mat('trim','Original cream joinery',[.9473,.8714,.7084,1]);
  mat('roof','Dark slate tile roof',[1,1,1,1],{texture:2});
  mat('roofEdge','Original dark slate edges',[.1221,.1779,.2016,1]);
  mat('stone','Golden stone foundation',[.5776,.521,.4125,1]);
  mat('wood','Oiled oak porch and furniture',[1,1,1,1],{texture:1});
  mat('post','Original walnut porch posts',[.314,.1356,.063,1]);
  mat('door','Saturated entrance paint',rock&&B?linear(mix(PALETTE.navy,PALETTE.charcoal,.2)):[.1384,.2623,.227,1]);
  mat('glass','Original clean flat jade glass',[.3467,.624,.5583,1]);
  mat('brass','Warm brass hardware',[.6584,.4397,.147,1]);
  mat('metal','Painted drainpipes and brackets',linear(PALETTE.charcoal));
  mat('steel','Matte grey utility metal',linear(PALETTE.steel));
  mat('light','Warm porch lantern',linear(PALETTE.butter));
  mat('atlas','Shared Korean sign and map atlas',[1,1,1,1],{texture:0});
  mat('specimen','Botanical and geological interior cards',[1,1,1,1],{texture:3});
  mat('inside','Light inner window recesses',linear(PALETTE.cream));
  mat('curtain','Curtain edges behind glass',linear(B?PALETTE.sage:PALETTE.butter));
  mat('leaf','Living plants',linear(mix(PALETTE.sage,PALETTE.teal,.55).map(v=>v*.74)));
  mat('pot','Terracotta planters',linear(PALETTE.clay));
  mat('soil','Potting soil',linear(WOODS.walnut.base.map(v=>v*.4)));
  mat('flower','Warm flowers',linear(PALETTE.butter));
  mat('clay','Red sandstone and seed trays',linear(PALETTE.clay));
  mat('sand','Sandstone and bin paint',linear(PALETTE.sand));
  mat('lilac','Purple mineral and flowers',linear(PALETTE.lilac));
  mat('paper','Cream exhibit cards',linear(PALETTE.ivory));
  mat('dark','Door mat and bin slots',linear(PALETTE.charcoal.map(v=>v*.65)));

  const windows=[];
  const frontH=B?.7375:.78,frontY=.795+frontH/2;
  for(const level of B?[0,1]:[0]) {
    for(const s of [-1,1])windows.push({x:s*g.bw*.28,z:g.front,angle:0,y:frontY+level*1.475,w:.64,h:frontH,upper:level>0});
    for(const s of [-1,1])for(const k of [-.27,.27])windows.push({x:s*g.bw/2,z:g.cz+k*g.bd,angle:s*90,y:1.145+level*1.475,w:.6,h:.7,upper:level>0});
  }
  for(const s of [-1,1])windows.push({x:s*g.bw*.25,z:g.back,angle:180,y:1.22,w:.6,h:.65});
  const hole=(win,axis)=>{const c=axis==='z'?win.x:win.z;return{lo:c-win.w/2,hi:c+win.w/2,y0:win.y-win.h/2,y1:win.y+win.h/2};};
  box(m.stone,0,.09,g.cz,g.bw+.15,.18,g.bd+.15);
  box(m.inside,0,.165,g.cz,g.bw-.25,.03,g.bd-.25);
  wall(m.wall,'z',g.front-.07,-g.bw/2,g.bw/2,.18,g.top,
    [...windows.filter(w=>w.angle===0).map(w=>hole(w,'z')),{lo:-.38,hi:.38,y0:.18,y1:1.75}]);
  wall(m.wall,'z',g.back+.07,-g.bw/2,g.bw/2,.18,g.top,windows.filter(w=>w.angle===180).map(w=>hole(w,'z')));
  for(const s of [-1,1])wall(m.wall,'x',s*(g.bw/2-.07),g.back,g.front,.18,g.top,windows.filter(w=>w.angle===s*90).map(w=>hole(w,'x')));
  box(m.inside,0,g.top-.035,g.cz,g.bw-.25,.07,g.bd-.25);
  if(B)hip(g,m);else gable(g,m,{w:row.w-.05,d:g.bd+.4,cz:g.cz,eave:2.48,rise:1.35,cap:true});
  windows.forEach((win,i)=>window(m,g,win,i));
  porch(m,g);door(m,g);exhibit(m,g);services(m,g);
  return {materials,textures:await bundleTextures(),bake:{strength:.15}};
}
