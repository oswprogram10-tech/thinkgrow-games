// Bedroom bundle. Main colours were sampled separately from every original's
// COLOR_0 accessor (linear RGB), then converted to sRGB for the texture recipes.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = {
  'interior-200-daybed-001-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [183,203,209], kind: 'daybed', variant: 1 },
  'interior-200-daybed-003-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [214,188,199], kind: 'daybed', variant: 3 },
  'interior-200-daybed-002-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [193,203,168], kind: 'daybed', variant: 2 },
  'interior-200-loft-bed-001-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [162,181,185], kind: 'loft', variant: 1 },
  'interior-200-loft-bed-003-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [162,181,185], kind: 'loft', variant: 3 },
  'interior-200-loft-bed-002-v1': { wood: [208,180,143], ivory: [236,229,213], accent: [162,181,185], kind: 'loft', variant: 2 },
};
const M = { wood: 0, ivory: 1, accent: 2, enamel: 3, atlas: 4, metal: 5, seam: 6, rubber: 7, thread: 8, paper: 9 };
const linear = rgb => [...rgb.map(v => { const s=v/255; return s<=.04045?s/12.92:((s+.055)/1.055)**2.4; }), 1];
const cheap = { seg: 1, res: 10, uv: .8 };
function rb(m,x,y,z,w,h,d,r=.006) {
  const p=Math.min(w,h,d)<=.0105
    ? box(m,x,y,z,w,h,d,{uv:.8})
    : roundedBox(m,x,y,z,w,h,d,r,cheap);
  if(m===M.wood) {
    const dims=[w,h,d],along=dims.indexOf(Math.max(...dims));
    for(let i=0;i<p.positions.length;i+=3) {
      const normal=p.normals.slice(i,i+3).map(Math.abs),face=normal.indexOf(Math.max(...normal));
      if(face===along) continue;
      const across=[0,1,2].find(k=>k!==along&&k!==face),uv=i/3*2;
      p.uvs[uv]=p.positions[i+along]/.8;
      p.uvs[uv+1]=p.positions[i+across]/.8;
    }
  }
  return p;
}
const tube = (m,x,y,z,r,len,axis='y',seg=8) => cylinder(m,x,y,z,r,len,{axis,seg,res:10});

// A single opaque atlas shared by all six models: small labels, book cover,
// upholstery stitching, and actual slotted screw heads. No alpha is used.
async function detailAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#ece5d5"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#66533e">
      <rect x="4" y="4" width="248" height="56" rx="12" fill="#ece5d5" stroke="#d0b48f" stroke-width="3"/>
      <text x="128" y="42" font-size="30">포근한 쉼</text>
      <rect x="260" y="4" width="248" height="56" rx="12" fill="#ece5d5" stroke="#a2b5b9" stroke-width="3"/>
      <text x="384" y="42" font-size="29">차근차근</text>
      <text x="128" y="108" font-size="29">나의 책상</text>
      <text x="384" y="108" font-size="27">안전 확인 ✓</text>
      <rect x="5" y="132" width="242" height="118" rx="9" fill="#a2b5b9"/>
      <rect x="20" y="143" width="211" height="94" rx="8" fill="none" stroke="#ece5d5" stroke-width="2"/>
      <text x="127" y="185" font-size="25" fill="#faf3e1">꿈 노트</text>
      <path d="M105 214 Q127 196 149 214 Q127 231 105 214" fill="none" stroke="#ece5d5" stroke-width="2"/>
    </g>
    <g fill="none" stroke="#cdbfa8" stroke-width="2">
      <rect x="261" y="134" width="114" height="114" rx="19" stroke-dasharray="6 6"/>
      <path d="M274 160H363 M274 218H363" stroke-dasharray="5 5"/>
    </g>
    <rect x="388" y="130" width="120" height="122" fill="#d0b48f"/>
    <circle cx="448" cy="191" r="40" fill="#b7b5ae" stroke="#857c70" stroke-width="4"/>
    <path d="M429 210L467 172" stroke="#69655f" stroke-width="7" stroke-linecap="round"/>
  </svg>`,512,256);
}
const UV = {
  rest:[0,0,.5,.25], climb:[.5,0,.5,.25], desk:[0,.25,.5,.25], safe:[.5,.25,.5,.25],
  book:[0,.5,.5,.5], stitch:[.5,.5,.25,.5], screw:[.75,.5,.25,.5],
};
function patch(tile,x,y,z,w,h,face='+z') {
  const p=decal(M.atlas,x,y,z,w,h,face), [u,v,du,dv]=UV[tile];
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=u+p.uvs[i]*du;p.uvs[i+1]=v+p.uvs[i+1]*dv;}
  return p;
}
function screw(x,y,z,face='+z',r=.009) { patch('screw',x,y,z,r*2,r*2,face); }
function mattress(x,y,z,w,h,d) {
  const p=roundedBox(M.ivory,x,y,z,w,h,d,.028,{seg:2,res:10,uv:.65});
  // Subdivide just the broad flat top: contacts shade locally instead of the
  // four corner samples darkening the entire ivory sleeping surface.
  const kept=[];
  for(let i=0;i<p.indices.length;i+=3) {
    const tri=p.indices.slice(i,i+3);
    if(!tri.every(v=>p.normals[v*3+1]>.99999)) kept.push(...tri);
  }
  p.indices=kept;
  const nx=3,nz=Math.ceil((d-.056)/.24),start=p.positions.length/3;
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++) {
    const px=x+(i/nx-.5)*(w-.056),pz=z+(j/nz-.5)*(d-.056);
    p.positions.push(px,y+h/2,pz);p.normals.push(0,1,0);p.uvs.push(px/.65,pz/.65);
  }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++) {
    const a=start+j*(nx+1)+i,b=a+1,c=a+nx+2,e=a+nx+1;
    p.indices.push(a,c,b,a,e,c);
  }
  // Narrow ivory welt stays within the mattress envelope and preserves its hue.
  for(const side of [-1,1]) rb(M.thread,x+side*(w/2-.004),y+h*.16,z,.005,.006,d-.056,.002);
  for(const side of [-1,1]) rb(M.thread,x,y+h*.16,z+side*(d/2-.004),w-.056,.006,.005,.002);
}
function pillow(x,y,z,w,d,coloured=true) {
  roundedBox(coloured?M.accent:M.ivory,x,y,z,w,.082,d,.035,{seg:2,res:10,uv:.45});
  // Pillowcase end flap, with two short embroidered tacks.
  rb(coloured?M.accent:M.thread,x+w*.34,y+.0415,z,.012,.002,d*.72,.0007);
  for(const k of [-1,1]) rb(M.thread,x+w*.34,y+.043,z+k*d*.25,.017,.002,.003,.0007);
}
function blanket(x,y,z,w,d) {
  rb(M.ivory,x,y,z,w,.038,d,.015);
  patch('stitch',x,y+.0194,z,w*.94,d*.89,'up');
  rb(M.thread,x,y+.020,z-d*.35,w*.92,.003,.009,.001);
  rb(M.thread,x,y+.020,z+d*.35,w*.92,.003,.009,.001);
  for(let i=0;i<7;i++) rb(M.thread,x+(i-3)*w/8,y-.008,z+d/2+.005,.007,.008,.019,.002);
}
function noteBook(x,y,z,w=.16,d=.21) {
  rb(M.accent,x,y-.009,z,w,.004,d,.001);
  rb(M.paper,x+.002,y,z,w-.009,.014,d-.008,.003);
  rb(M.accent,x,y+.009,z,w,.004,d,.001);
  patch('book',x,y+.0114,z,w,d,'up');
}

function daybed(row,look) {
  const sx=row.w/.84, sz=row.d/1.85, X=x=>x*sx, Z=z=>z*sz;
  const b=(m,x,y,z,w,h,d,r=.006)=>rb(m,X(x),y,Z(z),w*sx,h,d*sz,r);
  const front=.88*sz, c=.01*sx;
  // Keep the original open legs / panel sleds / reinforced rails per variant.
  if(look.variant===3) {
    for(const x of [-.31,.33]) b(M.wood,x,.145,0,.055,.29,1.77,.012);
    b(M.wood,.01,.1972,-.703,.66,.065,.04);
  } else {
    const lx=look.variant===2?[-.32,.34]:[-.33,.35];
    const lz=look.variant===2?.845:.855;
    for(const x of lx) for(const z of [-lz,lz]) {
      b(M.wood,x,.15,z,.045,.28,.045,.008);
      b(M.rubber,x,.005,z,.043,.01,.043,.003);
    }
    if(look.variant===2) {
      for(const x of lx) b(M.wood,x,.13,0,.045,.035,1.75);
      b(M.wood,.01,.1972,-.61,.66,.055,.04);
    }
  }
  b(M.wood,.01,.36,0,.82,.10,1.85,.014);
  // Original coloured side back at -x; both end panels remain warm wood.
  roundedBox(M.accent,X(-.37),.68,0,.10*sx,.52,row.d,.023,{seg:2,res:10,uv:.65});
  for(const s of [-1,1]) {
    b(M.wood,.01,.6,s*.88,.82,.35,.08,.016);
    // Raised inset and end-grain frame, contained inside the original outline.
    b(M.wood,.01,.60,s*.922,.65,.235,.005,.009);
    for(const x of [-.328,.348]) screw(X(x),.46,s*.9202*sz,s>0?'+z':'-z',.008);
  }
  mattress(c,.455,0,.78*sx,.13,1.81*sz);
  pillow(c,.56,Z(-.6475),.574*sx,.35*sz);
  blanket(c,.539,Z(.44),.61*sx,.39*sz);
  // Tone-on-tone backrest welt and three upholstery divisions on its inner face.
  b(M.accent,-.318,.905,0,.004,.008,1.71,.002);
  for(const z of [-.40,.22]) b(M.accent,-.318,.70,z,.004,.34,.006,.002);
  patch('rest',X(.015),.61,front+.0448*sz,.23,.057);
  // Joinery dowels, underside ventilation plugs and a fabric care tab.
  for(const z of [-.66,.66]) {
    screw(X(.419),.36,Z(z),'+x',.008);
    b(M.seam,.4185,.352,z,.001,.007,.055,.0004);
  }
  b(M.thread,.399,.475,.53,.003,.027,.045,.001);
}

function loft(row,look) {
  const sx=row.w/1.25,sz=row.d/2.015,X=x=>x*sx,Z=z=>z*sz;
  const off=row.h-2, deck=({1:1.34,2:1.42,3:1.50})[look.variant]+off;
  const cx=X(-.1425), top=deck+.17;
  const b=(m,x,y,z,w,h,d,r=.005)=>rb(m,X(x),y,Z(z),w*sx,h,d*sz,r);
  // Four original full-height timber uprights and capped floor protectors.
  for(const x of [-.5925,.3075]) for(const z of [-.975,.975]) {
    b(M.wood,x,row.h/2+.008,z,.065,row.h-.016,.064,.009);
    b(M.rubber,x,.008,z,.063,.016,.063,.004);
    b(M.wood,x,row.h-.004,z,.065,.008,.065,.003);
    screw(X(x),deck,Z(z+.0323),'+z',.009);
  }
  b(M.wood,-.1425,deck,0,.90,.10,1.95,.012);
  mattress(cx,deck+.10,0,.86*sx,.14,1.91*sz);
  // Preserve the two tubular long-side guardrails and the original bar count.
  const railBase=deck+.04, railTop=deck+.42, railEnd=.819*sz;
  for(const x of [-.5745,.2895]) {
    for(const z of [-railEnd,railEnd]) tube(M.accent,X(x),(railBase+railTop)/2,z,.012,railTop-railBase);
    tube(M.accent,X(x),railTop,0,.018,2*railEnd,'z');
    const n=look.variant===3?6:look.variant===2?5:4;
    for(let i=0;i<n;i++) tube(M.accent,X(x),(railBase+railTop)/2,-railEnd+2*railEnd*(i+1)/(n+1),.011,railTop-railBase);
    for(const z of [-.78,.78]) {
      b(M.accent,x,railBase,z,.040,.045,.055,.005);
      screw(X(x+.0202),railBase,Z(z),'+x',.006);
      screw(X(x-.0202),railBase,Z(z),'-x',.006);
    }
  }
  // Sloped access ladder on the same +x / +z side as the original.
  const ladderHeight=deck+.14, bottomZ=Z(.8825), upperZ=Z(.6825), angle=Math.atan2(bottomZ-upperZ,ladderHeight)*180/Math.PI;
  for(const x of [.2075,.6075]) {
    const p=rb(M.accent,X(x),ladderHeight/2,(bottomZ+upperZ)/2,.035*sx,Math.hypot(ladderHeight,bottomZ-upperZ),.035*sz,.007);
    transform(p,{rotX:-angle,about:[X(x),ladderHeight/2,(bottomZ+upperZ)/2]});
    // End shoe lies just above the floor; the sloped rail itself is normalized below.
    b(M.rubber,x,.018,.8825,.034,.036,.034,.006);
  }
  const count=look.variant===3?7:look.variant===2?6:5;
  for(let i=1;i<=count;i++) {
    const y=off+(ladderHeight-off)*i/(count+1),z=bottomZ+(upperZ-bottomZ)*y/ladderHeight;
    rb(M.accent,X(.4075),y,z,.40*sx,.035,.040*sz,.010);
    rb(M.rubber,X(.4075),y+.0185,z,.26*sx,.003,.025*sz,.001);
  }
  const labelY=off+(ladderHeight-off)*count/(count+1);
  patch('climb',X(.4075),labelY+.0202,bottomZ+(upperZ-bottomZ)*labelY/ladderHeight,.20,.026*sz,'up');
  // The original small desk remains forward (+z) beneath the loft.
  b(M.enamel,-.1425,.692+off,.45,.76,.06,.58,.017);
  if(look.variant===3) {
    for(const x of [-.4325,.1475]) b(M.accent,x,(.662+off)/2,.45,.055,.662+off,.50,.012);
    b(M.accent,-.1425,.451+off,.23,.60,.065,.04);
  } else {
    for(const x of [-.4525,.1675]) for(const z of [.23,.67]) {
      b(M.accent,x,.331+off,z,.045,.662,.045,.007);
      b(M.rubber,x,.009,z,.047,.018,.047,.005);
    }
    if(look.variant===2) {
      for(const x of [-.4525,.1675]) b(M.accent,x,.132+off,.45,.045,.035,.48);
      b(M.accent,-.1425,.451+off,.23,.60,.055,.04);
    }
  }
  // Small useful desktop details: closed journal, pencil and pencil rest.
  noteBook(X(-.23),.733+off,Z(.45),.16*sx,.20*sz);
  b(M.wood,.02,.728+off,.48,.012,.012,.16,.003);
  b(M.seam,.02,.728+off,.568,.008,.009,.018,.002);
  b(M.accent,.115,.7265+off,.34,.10,.009,.06,.004);
  // A flush cable plug makes the under-bed work surface usable and adds a
  // different small hardware detail without recolouring its ivory enamel.
  tube(M.metal,X(-.425),.723+off,Z(.235),.017,.002,'y',6);
  tube(M.rubber,X(-.425),.7242+off,Z(.235),.010,.002,'y',6);
  patch('desk',X(-.14),.692+off,Z(.741),.20,.04);
  pillow(cx,top+.041,Z(-.65),.60*sx,.33*sz,false);
  blanket(cx,top+.019,Z(.43),.71*sx,.37*sz);
  patch('safe',X(.3075),deck-.012,Z(1.0073),.059,.035);
  // Original ladder reaches a fraction below zero; normalize only its parts
  // rather than shifting the bed, desk or their catalog positions.
  for(const p of allParts()) {
    if(p.decal) continue;
    for(let i=1;i<p.positions.length;i+=3) if(p.positions[i]<0) p.positions[i]=0;
    if(p.box.min[1]<0) p.box.min[1]=0;
  }
}

export default async function make(row) {
  const look=ORIGINALS[row.short];
  if(!look) throw new Error('Unknown prp072 asset: '+row.short);
  const textures=[
    await woodTexture({...WOODS.oak,base:look.wood},{seed:72,size:128,marks:true}),
    await fabricTexture(look.ivory,{seed:72,size:128}),
    await (look.kind==='daybed'?fabricTexture(look.accent,{seed:73,size:128}):paintTexture(look.accent,{seed:73,size:128,chips:.999})),
    await paintTexture(look.ivory,{seed:74,size:128,chips:1}),
    await detailAtlas(),
    await metalTexture(PALETTE.steel,{seed:72,size:64}),
  ];
  const materials=[
    {name:'Original warm tan wood',texture:0}, {name:'Original ivory woven bedding',texture:1},
    {name:'Original variant '+look.accent.join('-'),texture:2}, {name:'Original ivory desk enamel',texture:3},
    {name:'Shared Korean detail atlas',texture:4}, {name:'Satin screw hardware',texture:5},
    {name:'Joinery recess',color:linear(look.wood.map(v=>v*.68))},
    {name:'Soft non-slip pads',color:linear(PALETTE.charcoal)},
    {name:'Ivory woven welt',color:linear(look.ivory.map(v=>Math.min(255,v*1.025)))},
    {name:'Ivory notebook page edges',color:linear(look.ivory)},
  ];
  if(look.kind==='daybed') daybed(row,look); else loft(row,look);
  const points=allParts().reduce((sum,p)=>sum+p.positions.length/3,0);
  if(points>6000) throw new Error(`prp072 point budget exceeded: ${points}`);
  return {materials,textures,bake:{strength:.25,far:.18}};
}
