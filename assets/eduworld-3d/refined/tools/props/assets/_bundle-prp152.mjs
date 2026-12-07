// Municipal service vehicles. Dimensions, coloured faces and cab-at-minus-z layout
// follow each individual source GLB. Source material factors are white; the colours
// below were read from that source's COLOR_0 data, rather than inferred from siblings.
import { roundedBox as kitRoundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing, woodTexture } from '../../style.mjs';

const SOURCE = {
  'v96-street-sweeper-001-v1': { n: 0, body: [115,152,164], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], shift: 0 },
  'v96-street-sweeper-002-v1': { n: 1, body: [139,157,101], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], shift: 0 },
  'v96-street-sweeper-003-v1': { n: 2, body: [175,128,147], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], shift: 0 },
  'v96-refuse-collection-truck-001-v1': { n: 0, body: [115,152,164], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], wood: [154,115,73], shift: -.093222366065959 },
  'v96-refuse-collection-truck-002-v1': { n: 1, body: [139,157,101], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], wood: [154,115,73], shift: -.098894439700171 },
  'v96-refuse-collection-truck-003-v1': { n: 2, body: [175,128,147], ivory: [218,206,175], glass: [142,198,210], frame: [85,104,112], tire: [32,42,50], equipment: [30,47,58], wood: [154,115,73], shift: -.104582077160215 },
};

const M = { BODY:0, IVORY:1, FRAME:2, TIRE:3, EQUIPMENT:4, GLASS:5, RED:6, LAMP:7, HANDLE:8, INK:9, PRINT:10, WOOD:11 };
const Y = .2632305362890924;
const small = { seg:1, res:2, uv:.6 };

// At this scale vents and seams need no bevel subdivisions. Keep bevels on the
// body, hopper rim, bumpers and wheels where the silhouette actually shows them.
function roundedBox(mat,x,y,z,w,h,d,r,options) {
  if(Math.min(w,h,d)<.041)return box(mat,x,y,z,w,h,d,{uv:options?.uv||.6});
  return kitRoundedBox(mat,x,y,z,w,h,d,r,options);
}
const rb=(m,x,y,z,w,h,d,r,options=small)=>roundedBox(m,x,y,z,w,h,d,r,options);
const cy=(m,x,y,z,r,len,axis='y',seg=8,bevel=0)=>cylinder(m,x,y,z,r,len,{axis,seg,bevel,res:2,uv:.5});

function bounds(p) {
  p.box = { min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))), max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k))) };
  return p;
}

function rod(m,a,b,r=.014,seg=8) {
  const v=b.map((x,i)=>x-a[i]), len=Math.hypot(...v);
  return transform(cy(m,...a.map((x,i)=>(x+b[i])/2),r,len,'y',seg),{rotX:Math.atan2(v[2],Math.hypot(v[0],v[1]))*180/Math.PI,rotZ:-Math.atan2(v[0],v[1])*180/Math.PI,about:a.map((x,i)=>(x+b[i])/2)});
}

// Recessed openings need only a small flat fan, not a hidden closed cylinder.
function sideOpening(mat,side,x,y,z,ry,rz,segments=8) {
  const p={material:mat,positions:[x,y,z],normals:[side,0,0],uvs:[.5,.5],indices:[],decal:true};
  for(let i=0;i<=segments;i++){
    const a=i*Math.PI*2/segments,c=Math.cos(a),s=Math.sin(a);
    p.positions.push(x,y+c*ry,z+s*rz);p.normals.push(side,0,0);p.uvs.push(.5+c*.5,.5+s*.5);
    if(i<segments)p.indices.push(...(side>0?[0,i+1,i+2]:[0,i+2,i+1]));
  }
  bounds(p);allParts().push(p);return p;
}

function sticker(tile,x,y,z,w,h,face) {
  const p=decal(M.PRINT,x,y,z,w,h,face);
  const [u,v,tw,th]=tile;
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(u+p.uvs[i]*tw)/512;p.uvs[i+1]=(v+p.uvs[i+1]*th)/512;}
  return p;
}

const TILE = { sweep:[0,0,512,112], refuse:[0,112,512,112], warning:[0,224,512,64], plate:[0,288,256,64], control:[256,288,256,112], stripe:[0,400,512,32], water:[0,432,256,80], check:[256,432,256,80] };

async function sharedTextures() {
  // Neutral textures multiply the original linear-ish colour factors. This keeps
  // exact source hues on the same parts while adding restrained surface detail.
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f3eddc"/>
    <g fill="none" stroke="#6d8585" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="54" cy="56" r="36"/><path d="M38 70 L66 39 M44 50 L72 77 M37 59 L61 82 M34 66 L53 85"/>
      <circle cx="54" cy="168" r="36"/><path d="M33 161 A22 22 0 0 1 72 153 M72 153 L60 153 M72 153 L72 141 M75 175 A22 22 0 0 1 37 185 M37 185 L49 185 M37 185 L37 197"/>
    </g>
    <g font-family="WenQuanYi Zen Hei,sans-serif" fill="#475e63">
      <text x="112" y="68" font-size="52" font-weight="bold">도로 청소</text>
      <text x="112" y="180" font-size="52" font-weight="bold">자원 수거</text>
      <text x="264" y="98" font-size="18">깨끗한 우리 동네</text>
      <text x="264" y="210" font-size="18">함께 지키는 우리 동네</text>
      <rect x="4" y="228" width="504" height="56" rx="10" fill="#f0dea0"/>
      <text x="256" y="269" text-anchor="middle" font-size="32">작업 중 · 천천히</text>
      <rect x="8" y="295" width="240" height="50" rx="6" fill="#f8f4e8" stroke="#6d8585" stroke-width="3"/>
      <text x="128" y="331" text-anchor="middle" font-size="30">환경 051</text>
      <rect x="260" y="292" width="248" height="104" rx="10" fill="#526c76"/>
      <circle cx="300" cy="327" r="13" fill="#b2decd"/><circle cx="382" cy="327" r="13" fill="#cea078"/><circle cx="464" cy="327" r="13" fill="#ecbec4"/>
      <g fill="#f8f4e8" font-size="21" text-anchor="middle"><text x="300" y="375">상승</text><text x="382" y="375">정지</text><text x="464" y="375">하강</text></g>
      <g stroke="#ce9678" stroke-width="18">${Array.from({length:18},(_,i)=>`<path d="M${i*36-32} 432 l32 -32"/>`).join('')}</g>
      <text x="128" y="480" text-anchor="middle" font-size="31">물 보충</text><text x="384" y="480" text-anchor="middle" font-size="30">정기 점검</text>
      <path d="M16 497 H240 M272 497 H496" stroke="#b0d0e0" stroke-width="4"/>
    </g></svg>`;
  return [
    await paintTexture(PALETTE.white,{size:128,seed:152,chips:.9999,under:PALETTE.steel}),
    await metalTexture(PALETTE.white,{size:64,seed:152}),
    await drawing(svg,512,512),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f6f6f6"/><path d="M-24 112 L88 0 H112 L0 112 Z M55 128 L128 55 V72 L72 128 Z" fill="#fff"/><path d="M8 120 H120" stroke="#e8e8e8" stroke-width="5"/></svg>',128,128),
    await woodTexture({base:PALETTE.white,grain:.035},{seed:152,size:128,marks:false}),
  ];
}

function wedge(p,z0,depth,h) {
  for(let i=0;i<p.positions.length;i+=3){
    const t=(p.positions[i+1]-.7087305362890923)/h, q=(p.positions[i+2]-z0)/depth;
    const a=1-.27*t/depth,b=(.055-.27*q)/h;
    p.positions[i+2]+=(.055-.27*q)*t;
    const nx=p.normals[i],nz=p.normals[i+2]/a,ny=p.normals[i+1]-b*nz,l=Math.hypot(nx,ny,nz);
    p.normals.splice(i,3,nx/l,ny/l,nz/l);
  }
  return bounds(p);
}

function cab(s,k,cabZ,frontZ) {
  const cabH=.66+.025*s.n,cabD=.9792*k,roof=1.3687305362890923+.025*s.n;
  rb(M.BODY,0,.5687305363,cabZ,1.17,.3,1.02*k,.028,{seg:2,res:.4,uv:.8});
  wedge(rb(M.BODY,0,.7087305363+cabH/2,cabZ,1.0647,cabH,cabD,.025,{seg:2,res:.4,uv:.8}),cabZ,cabD,cabH);
  // Opaque glass panes follow the original sloping front and tapered side profile.
  const glassH=cabH-.13,glassY=.7787305363+glassH/2;
  for(const side of [-1,1]){
    const face=side>0?'+x':'-x';
    const p=decal(M.GLASS,side*.53835,glassY,cabZ,cabD-.11,glassH,face);
    for(let i=0;i<p.positions.length;i+=3){
      const t=(p.positions[i+1]-.7087305363)/cabH,q=(p.positions[i+2]-cabZ)/cabD;
      p.positions[i+2]+=(.055-.27*q)*t;
    }
    bounds(p);
    rb(M.BODY,side*.65235,.8087305363,cabZ-cabD/2+.17,.11,.08,.1,.013);
    rod(M.INK,[side*.54,.78873,cabZ-cabD/2+.17],[side*.635,.78873,cabZ-cabD/2+.17],.012,6);
    decal(M.FRAME,side*.65235,.810,cabZ-cabD/2+.222,.073,.047,'+z');
    // Original ivory pull and step stay ivory, with tiny mounting feet.
    rb(M.HANDLE,side*.54435,.6187305363,cabZ+.0783*k,.022,.025,.13,.006);
    rb(M.IVORY,side*.5382,.7487305363,cabZ,.035,.025,.16,.006);
    rb(M.INK,side*.586,.563,cabZ-.18*k,.003,.20,.007,.001);
    cy(M.FRAME,side*.599,.616,cabZ+.155*k,.012,.007,'x',6);
    for(const dz of [-.32,.30])rb(M.FRAME,side*.588,.62,cabZ+dz*k,.008,.044,.035,.004);
    // Fine lower door seam and original second handle on the reinforced variant.
    rb(M.INK,side*.588,.443,cabZ,.002,.005,.75*k,.001);
    sticker(TILE.plate,side*.589,.511,cabZ+.18*k,.20,.052,face);
    if(s.n===1)rb(M.HANDLE,side*.54435,.61873,cabZ-.24,.022,.025,.13,.006);
  }
  const zAt=(y,end)=>cabZ+(end<0?-cabD/2:cabD/2)+(end<0?.19:-.08)*(y-.7087305363)/cabH;
  for(const end of [-1,1]){
    const p=decal(M.GLASS,0,glassY,0,.9156,glassH,end<0?'-z':'+z');
    for(let i=0;i<p.positions.length;i+=3)p.positions[i+2]=zAt(p.positions[i+1],end)+end*.007;
    const slope=(end<0?.19:-.08)/cabH,normal=[0,-end*slope,end],l=Math.hypot(...normal);
    p.normals=p.normals.map((_,i)=>normal[i%3]/l);bounds(p);
  }
  // Wipers sit directly on the windshield, below the driver's sight line.
  for(const x of [-.22,.22]){
    const a=[x-.075,.815,zAt(.815,-1)-.013],b=[x+.08,.877,zAt(.877,-1)-.013];
    rod(M.INK,a,b,.008,5);cy(M.FRAME,...a,.015,.012,'z',6);
  }
  const nose=frontZ+.058;
  for(let i=0;i<4;i++)rb(M.EQUIPMENT,0,.57+i*.024,nose,.38,.01,.009,.003);
  sticker(TILE.plate,0,.462,frontZ+.006,.26,.065,'-z');
  for(const x of [-.3744,.3744]){
    rb(M.IVORY,x,.54673,frontZ+.0175,.188,.106,.025,.008);
    rb(M.LAMP,x,.54673,frontZ+.0035,.17,.09,.007,.003);
    for(let i=-1;i<=1;i++)rb(M.HANDLE,x+i*.038,.54673,frontZ-.0001,.003,.061,.001,.0004);
  }
  // The roof remains the original body colour; no new tall equipment changes it.
  rb(M.BODY,0,roof-.011,cabZ+.055,1.06,.022,cabD-.27,.012,{seg:1,res:.5,uv:.8});
}

function wheels(k,shift) {
  const wheelZ=1.088*k;
  for(const z of [shift-wheelZ,shift+wheelZ]){
    cy(M.EQUIPMENT,0,Y,z,.035,1.2168,'x',8);
    for(const side of [-1,1]){
      const tire=cy(M.TIRE,side*.585,Y,z,Y,.13,'x',16,.018);
      for(let i=2;i<tire.positions.length;i+=3)tire.positions[i]=z+(tire.positions[i]-z)*(.27/Y);
      bounds(tire);
      cy(M.EQUIPMENT,side*.652,Y,z,.185,.012,'x',16);
      cy(M.IVORY,side*.660,Y,z,.162,.018,'x',16,.005);
      cy(M.FRAME,side*.674,Y,z,.063,.020,'x',10,.002);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        cy(M.FRAME,side*.674,Y+Math.cos(a)*.112,z+Math.sin(a)*.112,.014,.012,'x',5);
      }
      // A few dark rim apertures retain the source's spoke-like wheel face.
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        sideOpening(M.EQUIPMENT,side,side*.670,Y+Math.cos(a)*.087,z+Math.sin(a)*.087,.025,.017);
      }
      rb(M.TIRE,side*.584,.245,z+.295,.12,.24,.023,.006);
    }
  }
}

function body(s,k,shift,refuse) {
  const bz=.578*k+shift,bd=2.108*k,bh=refuse?1.22:.92,base=.4387305363,top=base+bh;
  const bc=base+bh/2,ribCount=2+s.n;
  rb(M.EQUIPMENT,0,.3172305363,shift,.8658,.12,2.924*k,.015,{seg:1,res:.6,uv:.8});
  rb(M.BODY,0,bc-.0225,bz,1.17,bh-.045,bd,.025,{seg:2,res:.48,uv:1});
  rb(M.IVORY,0,.4737305363,bz,1.21,.07,bd+.04,.012,{seg:1,res:.6,uv:1});
  // Both source roof colours occupy coplanar faces. Expose the original body tone
  // as an inset inspection lid and keep the original ivory cover around its edge.
  const lidD=bd*.70,lidZ=bz+.015;
  const rimW=(1.195-.984)/2,endD=(bd+.025-lidD-.024)/2;
  for(const side of [-1,1]){
    rb(M.IVORY,side*(.492+rimW/2),top-.025,bz,rimW,.05,bd+.025,.01,{seg:1,res:1,uv:1});
    rb(M.IVORY,0,top-.025,bz+side*((lidD+.024)/2+endD/2),.984,.05,endD,.01,{seg:1,res:1,uv:1});
  }
  rb(M.FRAME,0,top-.030,lidZ,.984,.003,lidD+.024,.001);
  rb(M.BODY,0,top-.028,lidZ,.960,.004,lidD,.001);
  for(const x of [-.30,.30])rb(M.IVORY,x,top-.024,lidZ-lidD/2+.035,.066,.008,.040,.002);
  for(const x of [-.095,.095])rb(M.FRAME,x,top-.020,lidZ+lidD/2-.10,.018,.018,.033,.003);
  rb(M.HANDLE,0,top-.009,lidZ+lidD/2-.10,.21,.018,.025,.004);
  const ribs=Array.from({length:ribCount},(_,i)=>bz+bd*(.5-(i+.5)/ribCount));
  for(const side of [-1,1]){
    const face=side>0?'+x':'-x',labelZ=(ribs[0]+ribs[1])/2;
    for(const z of ribs){
      rb(M.IVORY,side*.593,base+bh*.45,z,.022,bh*.77,.025,.006);
      for(const y of [base+.095,base+bh*.81])cy(M.FRAME,side*.606,y,z,.009,.004,'x',5);
    }
    sticker(refuse?TILE.refuse:TILE.sweep,side*.588,base+bh*.61,labelZ,Math.min(.84,bd/ribCount*.90),.22,face);
    // Coloured service access cover, with a rubber gasket, hinges and a latch.
    const hz=bz-bd*.32;
    rb(M.FRAME,side*.588,base+bh*.34,hz,.009,.22,.29,.008);
    rb(M.BODY,side*.594,base+bh*.34,hz,.009,.198,.268,.006);
    rb(M.HANDLE,side*.603,base+bh*.36,hz-.085,.012,.055,.025,.004);
    for(const dz of [-.10,.10])rb(M.IVORY,side*.603,base+bh*.30,hz+dz,.012,.032,.025,.004);
    // Vent louvers occupy the rear portion and leave the original coloured skin visible.
    const vz=bz+bd*.37;
    for(let i=0;i<5;i++)rb(M.EQUIPMENT,side*.588,base+.13+i*.033,vz,.004,.010,.19,.003);
    rb(M.IVORY,side*.600,.504,bz,.012,.015,bd-.1,.004);
    for(const z of [bz-bd*.40,bz+bd*.40]){
      rb(M.LAMP,side*.610,.478,z,.007,.024,.065,.003);
    }
    sticker(TILE.check,side*.590,base+bh*.82,hz,.22,.068,face);
  }
  const rear=bz+bd/2;
  rb(M.FRAME,0,bc,rear+.012,.018,bh*.90,.016,.004);
  for(const x of [-.2574,.2574]){
    cy(M.FRAME,x,bc+.01,rear+.026,.012,bh-.26,'y',8);
    rb(M.HANDLE,x,base+.20,rear+.038,.065,.022,.018,.005);
    for(const y of [base+.11,top-.12])rb(M.FRAME,x,y,rear+.024,.064,.04,.022,.005);
  }
  for(const side of [-1,1])for(const y of [base+.15,top-.16])rb(M.FRAME,side*.52,y,rear+.009,.065,.055,.014,.006);
  sticker(TILE.warning,0,top-.17,rear+.010,.63,.083,'+z');
  for(const j of Array.from({length:s.n+1},(_,i)=>i))rb(M.IVORY,0,.7187305363,shift-.645*k+j*.035,.9126,.045,.025,.006);
  for(const z of [shift-1.725*k,shift+1.725*k])rb(M.FRAME,0,.3967305363,z,1.053,.08,.07,.016);
  const rz=shift+1.755*k;
  for(const x of [-.3744,.3744]){
    rb(M.IVORY,x,.54673,rz-.015,.188,.107,.022,.007);
    rb(M.RED,x,.54673,rz,.17,.09,.025,.005);
    rb(M.HANDLE,x,.52,rz+.013,.14,.01,.002,.0007);
  }
  return {bz,bd,bh,base,top,rear};
}

function sweeper(s,k,shift,b) {
  const z=shift-.816*k;
  for(const side of [-1,1]){
    const x=side*.61;
    rod(M.FRAME,[side*.40,.44,z],[x,.10,z],.035,8);
    cy(M.FRAME,x,.0882305363,z,.27,.07,'y',20,.008);
    cy(M.EQUIPMENT,x,.129,z,.070,.020,'y',10,.003);
    cy(M.IVORY,x,.143,z,.026,.008,'y',8);
    for(let i=0;i<12+4*s.n;i++){
      const a=i*Math.PI*2/(12+4*s.n),c=Math.cos(a),sn=Math.sin(a);
      rod(M.EQUIPMENT,[x+c*.218,.085,z+sn*.218],[x+c*.276,.017,z+sn*.276],.012,5);
    }
    // Water spray line, nozzle and a fill cap on the maintenance side.
    rod(M.EQUIPMENT,[side*.50,.42,z+.19],[side*.66,.18,z+.19],.010,6);
    cy(M.FRAME,side*.66,.17,z+.19,.019,.028,'y',6);
    cy(M.IVORY,side*.590,.89,b.bz-b.bd*.37,.036,.019,'x',10);
    sticker(TILE.water,side*.589,1.02,b.bz-b.bd*.37,.24,.074,side>0?'+x':'-x');
  }
  // Short suction intake between the brushes, with a flexible cuff.
  rb(M.EQUIPMENT,0,.21,z+.14,.37,.16,.27,.030,{seg:2,res:1,uv:.5});
  for(let i=0;i<4;i++)rb(M.FRAME,0,.292,z+.05+i*.045,.32,.012,.012,.003);
}

function refuseGear(s,k,shift,b) {
  const hz=b.rear+.0348+.024*k,hy=.8932305363;
  // Preserve the original open lifting hopper, coloured walls and tan floor.
  rb(M.WOOD,0,.6682305363,hz,.8892,.05,.45,.008,{seg:1,res:.5,uv:.7});
  for(const side of [-1,1])rb(M.BODY,side*.4286,hy,hz,.032,.50,.45,.010,{seg:1,res:.5,uv:.8});
  for(const end of [-1,1])rb(M.BODY,0,hy,hz+end*.209,.8892,.50,.032,.010,{seg:1,res:.5,uv:.8});
  for(const x of [-.4286,.4286])rb(M.BODY,x,1.139,hz,.037,.018,.445,.007);
  rb(M.BODY,0,1.139,hz+.209,.885,.018,.039,.007);
  for(let i=0;i<=s.n;i++)rb(M.IVORY,.26676-i*.26676,hy,hz-.229,.03,.40,.012,.004);
  for(const side of [-1,1]){
    const x=side*.47;
    // Twin articulated lift arms, exposed ram and pivot bolts.
    rod(M.FRAME,[x,.818,hz-.63],[x,1.113,hz-.238],.030,6);
    rod(M.FRAME,[x,1.113,hz-.238],[x,.80,hz+.22],.028,6);
    rod(M.EQUIPMENT,[x-side*.042,.75,hz+.25],[x-side*.042,.95,hz-.16],.025,8);
    rod(M.FRAME,[x-side*.042,.95,hz-.16],[x-side*.042,1.08,hz-.41],.014,8);
    for(const [y,z] of [[1.113,hz-.238],[.818,hz-.63],[.80,hz+.22]]){
      cy(M.FRAME,x,y,z,.039,.078,'x',10);
      cy(M.IVORY,x+side*.043,y,z,.018,.009,'x',6);
    }
    rb(M.EQUIPMENT,side*.577,.87,b.rear-.04,.021,.21,.17,.010);
    sticker(TILE.control,side*.590,.87,b.rear-.04,.15,.17,side>0?'+x':'-x');
    rb(M.FRAME,side*.49,.47,hz+.10,.16,.045,.22,.008);
    for(let j=-2;j<=2;j++)rb(M.IVORY,side*.49+j*.023,.494,hz+.10,.008,.003,.17,.001);
  }
  sticker(TILE.stripe,0,.72,hz+.226,.76,.045,'+z');
  sticker(TILE.warning,0,1.012,hz+.226,.65,.085,'+z');
  for(const x of [-.29,.29]){
    cy(M.FRAME,x,.73,hz+.232,.009,.008,'z',5);
    cy(M.FRAME,x,1.085,hz+.232,.009,.008,'z',5);
  }
}

function fitCatalog(row) {
  const ps=allParts(),lo=[0,1,2].map(k=>Math.min(...ps.map(p=>p.box.min[k]))),hi=[0,1,2].map(k=>Math.max(...ps.map(p=>p.box.max[k])));
  const scale=[row.w,row.h,row.d].map((v,k)=>v/(hi[k]-lo[k]));
  const origin=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];
  for(const p of ps){
    for(let i=0;i<p.positions.length;i+=3){
      const n=p.normals.slice(i,i+3).map((v,k)=>v/scale[k]),l=Math.hypot(...n);
      for(let k=0;k<3;k++){p.positions[i+k]=(p.positions[i+k]-origin[k])*scale[k];p.normals[i+k]=n[k]/l;}
    }
    bounds(p);
  }
  // Neutral material grain can cross a UV seam: share identical smooth vertices
  // instead of paying for duplicated face edges and cylinder pole rings.
  for(const p of ps){
    if(p.decal)continue;
    const index=new Map(),remap=[],P=[],N=[],U=[];
    for(let i=0;i<p.positions.length/3;i++){
      const key=[...p.positions.slice(i*3,i*3+3),...p.normals.slice(i*3,i*3+3)].map(v=>v.toFixed(6)).join(',');
      if(!index.has(key)){index.set(key,P.length/3);P.push(...p.positions.slice(i*3,i*3+3));N.push(...p.normals.slice(i*3,i*3+3));U.push(...p.uvs.slice(i*2,i*2+2));}
      remap.push(index.get(key));
    }
    p.positions=P;p.normals=N;p.uvs=U;p.indices=p.indices.map(i=>remap[i]);
  }
  const points=ps.reduce((sum,p)=>sum+p.positions.length/3,0);
  if(points>10000)throw Error(`prp152 point budget: ${points} > 10000`);
}

export default async function make(row) {
  const s=SOURCE[row.short];if(!s)throw Error(`Unknown prp152 model ${row.short}`);
  const k=1+.05*s.n,shift=s.shift,isRefuse=row.short.includes('refuse');
  wheels(k,shift);
  const b=body(s,k,shift,isRefuse);
  cab(s,k,-1.19*k+shift,shift-1.7675*k);
  if(isRefuse)refuseGear(s,k,shift,b);else sweeper(s,k,shift,b);
  fitCatalog(row);
  const factor=(rgb,comp=1)=>[...rgb.map(v=>Math.min(1,v/255*comp)),1];
  const coated=(name,rgb,texture=0,comp=1.075)=>({name,color:factor(rgb,comp),texture});
  const materials=[
    coated('Original body paint',s.body),coated('Original warm ivory trim',s.ivory),
    coated('Original steel hardware',s.frame,1,1.075),coated('Original charcoal rubber',s.tire),
    coated('Original dark service equipment',s.equipment),coated('Opaque source blue glass',s.glass,3,1.06),
    coated('Original red rear lenses',[168,88,81]),coated('Original butter headlamps',[255,222,139]),
    coated('Original cream handles',[231,220,194]),coated('Original dark mirror brackets',[9,18,32]),
    {name:'Shared Korean service and safety labels',texture:2},
    coated('Original warm tan hopper floor',s.wood||[154,115,73],4,1.075),
  ];
  return {materials,textures:await sharedTextures(),bake:{strength:.30,far:.22,rays:32}};
}
