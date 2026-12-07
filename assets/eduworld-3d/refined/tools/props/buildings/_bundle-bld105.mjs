// C17 lodging bundle: original podium, curtain-wall tower, post-supported canopy,
// and (B only) offset tower and hipped rooftop room. All lengths are metres.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const GLASS = mix(P.mint, P.teal, .35);
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const M = { wall: 0, trim: 1, glass: 2, roof: 3, clay: 4, wood: 5, accent: 6,
  brass: 7, light: 8, green: 9, pot: 10, dark: 11, metal: 12, atlas: 13,
  room: 14, linen: 15, seat: 16, soil: 17 };
let sharedTextures;

async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#fbf4df"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#315f63">
        <rect x="2" y="2" width="508" height="60" rx="5" fill="#f7edcc" stroke="#bd8157" stroke-width="3"/>
        <text x="256" y="36" font-size="33">여행자 호스텔</text><text x="256" y="54" font-size="13" letter-spacing="4">TRAVELERS · HOSTEL</text>
        <rect x="2" y="66" width="508" height="60" rx="5" fill="#e3eee8" stroke="#526984" stroke-width="3"/>
        <text x="256" y="100" font-size="35">캡슐호텔</text><text x="256" y="118" font-size="13" letter-spacing="4">CAPSULE · GOOD NIGHT</text>
        <rect x="1" y="130" width="126" height="42" fill="#315f63"/><text x="64" y="158" font-size="24" fill="#fff4d8">영업중</text>
        <rect x="129" y="130" width="126" height="42" fill="#526984"/><text x="192" y="159" font-size="26" fill="#fff4d8">12-8</text>
        <rect x="257" y="130" width="126" height="42" fill="#526984"/><text x="320" y="159" font-size="26" fill="#fff4d8">12-9</text>
        <rect x="385" y="130" width="126" height="42" fill="#f1d894"/><text x="448" y="156" font-size="19">안내 · 24h</text>
        <rect x="1" y="176" width="126" height="78" rx="4" fill="#d8e9db"/><path d="M5 233L40 193 65 222 84 202 123 236Z" fill="#6b9b86"/><path d="M24 247Q90 207 99 181" fill="none" stroke="#fff4d8" stroke-width="8"/><text x="64" y="249" font-size="13">동네 여행 안내</text>
        <rect x="129" y="176" width="126" height="78" rx="4" fill="#526984"/><path d="M202 185A24 24 0 1 0 226 217A19 19 0 0 1 202 185" fill="#f3dfa6"/><text x="192" y="249" font-size="14" fill="#fff4d8">편안한 하루</text>
        <rect x="257" y="176" width="126" height="78" fill="#f5ebd2"/><text x="320" y="202" font-size="18">체크인</text><text x="320" y="224" font-size="18">15:00</text><text x="320" y="246" font-size="13">짐 보관 · Wi-Fi</text>
        <rect x="385" y="176" width="126" height="78" fill="#d8e9db"/><text x="448" y="204" font-size="18">분리수거</text><text x="448" y="229" font-size="16">종이 · 캔</text><text x="448" y="249" font-size="12">깨끗한 우리 동네</text>
      </g></svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${hex(GLASS)}"/>
      <g fill="#d7e5d2"><path d="M0 0H13V104L3 111H0ZM115 0H128V111L119 104ZM128 0H141V104L131 111H128ZM243 0H256V111L247 104Z"/></g>
      <g fill="#8fb6a9"><rect x="17" y="96" width="94" height="17"/><rect x="144" y="94" width="97" height="6"/></g>
      <rect x="23" y="86" width="38" height="11" rx="3" fill="#d9e4cc"/><rect x="65" y="89" width="42" height="8" rx="3" fill="#a0c5ba"/>
      <path d="M92 93V58M83 59H101L106 70H78Z" fill="#dfe4bf" stroke="#89aea1" stroke-width="3"/>
      <g fill="#a5c3ac"><rect x="149" y="73" width="7" height="20"/><rect x="159" y="69" width="8" height="24"/><rect x="170" y="77" width="7" height="16"/></g>
      <path d="M210 94V62M201 63H218L222 74H197Z" fill="#dae1bf" stroke="#89aea1" stroke-width="3"/>
      <g fill="#88b3a6" stroke="#c4dccb" stroke-width="5"><rect x="10" y="144" width="108" height="38" rx="11"/><rect x="10" y="197" width="108" height="38" rx="11"/><rect x="138" y="144" width="108" height="38" rx="11"/><rect x="138" y="197" width="108" height="38" rx="11"/></g>
      <g fill="#d8e2cd"><rect x="16" y="167" width="94" height="9" rx="3"/><rect x="16" y="220" width="94" height="9" rx="3"/><rect x="144" y="167" width="94" height="9" rx="3"/><rect x="144" y="220" width="94" height="9" rx="3"/></g>
      <g fill="#bdd5c4"><rect x="17" y="154" width="29" height="11" rx="3"/><rect x="17" y="207" width="29" height="11" rx="3"/><rect x="144" y="149" width="33" height="17" rx="3"/><rect x="144" y="202" width="33" height="17" rx="3"/></g>
      <g fill="#dce0ac"><circle cx="104" cy="156" r="3"/><circle cx="104" cy="209" r="3"/><circle cx="231" cy="156" r="3"/><circle cx="231" cy="209" r="3"/></g>
    </svg>`, 256, 256),
    woodTexture({ ...WOODS.oak, grain: .025 }, { size: 128, marks: false }),
  ]);
  return sharedTextures;
}

function sticker(x, y, z, w, h, rect, material = M.atlas) {
  const p = decal(material, x, y, z, w, h, '+z');
  const [u, v, rw, rh] = rect, sw = material === M.atlas ? 512 : 256;
  p.uvs = p.uvs.map((a, i) => i % 2 ? (v + a * rh) / 256 : (u + a * rw) / sw);
  return p;
}

function facing(rotY, x, z, fn) {
  const start = allParts().length;
  fn();
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, 0, z] });
}

function parapet(x, y, z, w, d, mat = M.trim, h = .28) {
  box(mat, x - w / 2 + .05, y + h / 2, z, .1, h, d - .1);
  box(mat, x + w / 2 - .05, y + h / 2, z, .1, h, d - .1);
  for (const side of [-1, 1]) box(mat, x, y + h / 2, z + side * (d / 2 - .05), w - .1, h, .1);
}

// Hip planes retain the original ridge length, eaves and 0.70 m rise.
function hipRoof(x, y, z, w, d, rise) {
  const a = [x-w/2,y,z+d/2], b = [x+w/2,y,z+d/2], c = [x+w/2,y,z-d/2], e = [x-w/2,y,z-d/2];
  const r = [x-w/4,y+rise,z], s = [x+w/4,y+rise,z];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const t of [[a,b,s],[a,s,r],[b,c,s],[c,e,r],[c,r,s],[e,a,r]]) {
    let [p,q,v] = t;
    let u = q.map((n,i)=>n-p[i]), k = v.map((n,i)=>n-p[i]);
    let n = [u[1]*k[2]-u[2]*k[1],u[2]*k[0]-u[0]*k[2],u[0]*k[1]-u[1]*k[0]];
    if (n[1] < 0) { [q,v] = [v,q]; n = n.map(a=>-a); }
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const point of [p,q,v]) { positions.push(...point); normals.push(...n.map(a=>a/len)); uvs.push(point[0],point[2]); }
    indices.push(start,start+1,start+2);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min:[x-w/2,y,z-d/2],max:[x+w/2,y+rise,z+d/2] } });
  parapet(x, y-.06, z, w+.1, d+.1, M.roof, .12);
}

function roomPane(x, y, w, h, capsule, variant = 0, depth = .009) {
  const rect = [variant % 2 * 128, capsule ? 128 : 0, 128, 128];
  sticker(x, y, depth, w, h, rect, M.room);
}

function smallWindow(x, y, w, h, capsule, variant = 0) {
  box(M.glass, x, y, .016, w, h, .032);
  roomPane(x,y,w-.08,h-.08,capsule,variant,.036);
  for (const s of [-1,1]) {
    box(M.trim,x+s*(w/2+.018),y,.038,.055,h+.11,.076);
    box(M.trim,x,y+s*(h/2+.018),.038,w+.09,.055,.076);
  }
  box(M.trim,x,y-h/2-.065,.065,w+.15,.055,.15);
}

function entranceDoor() {
  // True glazed leaf, jambs, transom, push bar, threshold and two steps.
  box(M.accent,0,1.07,.045,1.11,1.82,.09);
  box(M.glass,0,1.04,.097,.93,1.68,.03);
  for (const x of [-.475,0,.475]) box(M.brass,x,1.04,.127,.03,1.68,.026);
  box(M.trim,0,1.96,.12,1.11,.08,.1);
  box(M.brass,0,1.01,.16,.84,.045,.036);
  for (const x of [-.13,.13]) box(M.brass,x,1.13,.166,.025,.28,.035);
  box(M.trim,0,.13,.23,1.18,.12,.46);
  box(M.trim,0,.045,.40,1.38,.09,.56);
  sticker(-.25,1.52,.15,.35,.12,[0,130,128,42]);
  for (const x of [-.76,.76]) {
    box(M.dark,x,1.78,.065,.15,.24,.13);
    box(M.light,x,1.79,.141,.10,.16,.035);
    box(M.accent,x,1.92,.10,.21,.045,.22);
  }
}

function plant(x,z,kind=0) {
  cylinder(M.pot,x,.16,z,.20,.32,{seg:8,res:1});
  cylinder(M.soil,x,.326,z,.17,.018,{seg:8,res:1});
  box(M.wood,x,.49,z,.045,.35,.045);
  for (const [i,dx,dz] of [[0,-.11,0],[1,.1,.05],[2,0,-.08]]) {
    const p=roundedBox(kind?M.green:M.seat,x+dx,.53+i*.065,z+dz,.25,.31,.24,.065,{seg:1,res:1});
    transform(p,{rotZ:(i-1)*16,about:[x+dx,.53+i*.065,z+dz]});
  }
}

function bench(x,z,width=1.45) {
  for(const s of [-1,1]) for(const dz of [-.15,.15]) box(M.accent,x+s*(width/2-.13),.22,z+dz,.055,.44,.055);
  for(const dz of [-.14,0,.14]) box(M.wood,x,.44,z+dz,width,.065,.115);
  for(const s of [-1,1]) box(M.accent,x+s*(width/2-.13),.69,z-.16,.045,.57,.045);
  for(const y of [.70,.87]) box(M.wood,x,y,z-.16,width,.10,.045);
}

function bin(x,z) {
  roundedBox(M.accent,x,.32,z,.34,.64,.32,.035,{seg:1,res:1});
  box(M.roof,x,.65,z,.37,.045,.35);
  box(M.dark,x,.53,z+.168,.20,.08,.016);
  box(M.trim,x,.34,z+.17,.13,.16,.01);
}

function luggage(x,z,tall=false) {
  const h=tall?.60:.47,mat=tall?M.clay:M.accent;
  roundedBox(mat,x,.075+h/2,z,.34,h,.23,.035,{seg:1,res:1});
  for(const side of [-1,1]) {
    cylinder(M.dark,x+side*.12,.045,z,.045,.045,{axis:'x',seg:8,res:1});
    box(M.brass,x+side*.085,.075+h+.11,z-.055,.022,.22,.022);
    box(M.trim,x+side*.095,.075+h/2,z+.122,.017,h-.10,.014);
  }
  box(M.dark,x,.075+h+.22,z-.055,.20,.035,.035);
  box(M.trim,x+.06,.075+h-.08,z+.132,.07,.09,.012);
}

function airConditioner(x,y,z,rotY=0) {
  facing(rotY,x,z,()=>{
    const first=allParts().length;
    for(const s of [-1,1]) { box(M.metal,s*.32,y-.30,.12,.055,.10,.31); box(M.metal,s*.32,y-.22,.025,.055,.28,.05); }
    roundedBox(M.trim,0,y,.17,.84,.48,.30,.035,{seg:1,res:1});
    cylinder(M.metal,-.16,y,.329,.17,.018,{axis:'z',seg:12,res:1});
    cylinder(M.roof,-.16,y,.343,.12,.012,{axis:'z',seg:10,res:1});
    for(let i=-1;i<=1;i++) box(M.trim,-.16+i*.065,y,.355,.018,.26,.012);
    for(let i=0;i<4;i++) box(M.metal,.25,y-.12+i*.075,.326,.19,.016,.018);
    for(const part of allParts().slice(first)) {
      for(let i=2;i<part.positions.length;i+=3)part.positions[i]*=.65;
      part.box.min[2]*=.65;part.box.max[2]*=.65;
    }
  });
}

export async function makeLodging(row,capsule=false) {
  const {w:W,d:D,h:H}=row, big=H>9;
  const wall=capsule?(big?P.lilac:P.sky):(big?P.peach:P.cream);
  const accent=capsule?(big?P.navy:P.teal):(big?P.navy:P.teal);
  const materials=[
    {name:'Clear flat coloured render',color:linear(wall)},
    {name:'Ivory stone frames and sills',color:linear(P.cream)},
    {name:'Original mint opaque glazing',color:linear(GLASS)},
    {name:'Original slate flat roofs and hip cap',color:linear(mix(P.charcoal,P.teal,.35))},
    {name:'Original rust canopy',color:linear(P.clay).map((v,i)=>i===3?v:v*[.80,.60,.55][i])},
    {name:'Oak posts and bench slats',texture:2},
    {name:'Lodging accent paint',color:linear(accent)},
    {name:'Warm brass door fittings',color:linear(P.brass)},
    {name:'Warm porch lamp',color:linear(P.butter)},
    {name:'Plant foliage',color:linear(P.teal)},
    {name:'Terracotta planter',color:linear(P.clay)},
    {name:'Dark openings',color:linear(P.charcoal)},
    {name:'Nonmetallic grey hardware',color:linear(P.warmGrey)},
    {name:'Shared Korean signage atlas',texture:0},
    {name:'Room furnishings through flat mint glass',texture:1},
    {name:'Canvas and curtain ivory',color:linear(P.ivory)},
    {name:'Sage leaves and outdoor upholstery',color:linear(P.sage)},
    {name:'Potting soil',color:linear(WOODS.walnut.base)},
  ];

  const front=D/2-1.5, rear=-D/2+.25, podiumD=D-1.75;
  box(M.trim,0,.09,-.625,W-.35,.18,D-1.6);
  box(M.wall,0,1.33,-.625,W-.5,2.3,podiumD);
  box(M.roof,0,2.545,-.625,W-.1,.13,D-1.35);
  parapet(0,2.48,-.625,W,D-1.25);
  // Foundation is part of the building, never an surrounding paved plate.
  box(M.accent,0,.24,front+.008,W-.5,.12,.022);

  const tw=(W-.5)*(big?.75:.83),td=podiumD*(big?.8:.86);
  const tx=big?-(W-.5)*.09:0,tz=-.775,n=big?5:3,top=2.62+n*1.45;
  box(M.trim,tx,2.54,tz,tw+.15,.16,td+.15);
  box(M.glass,tx,(2.62+top)/2,tz,tw,top-2.62,td);
  box(M.roof,tx,top+.065,tz,tw+.4,.13,td+.4);
  parapet(tx,top,tz,tw+.5,td+.5);
  for(let i=1;i<=n;i++)box(M.trim,tx,2.62+i*1.45+.04,tz,tw+.06,.08,td+.06);

  // Original 55 mm mullions and 80 mm floor bands remain delicate.
  const pitch=(tw-.30)/4;
  for(let i=0;i<5;i++)box(M.trim,tx+(i-2)*pitch,(2.62+top)/2,tz+td/2+.0425,.055,top-2.62,.105);
  for(let floor=0;floor<n;floor++) {
    const y=2.62+floor*1.45+.75;
    facing(0,tx,tz+td/2,()=>{
      for(let bay=0;bay<4;bay++) {
        const u=(bay-1.5)*pitch;
        roomPane(u,y,pitch-.12,1.21,capsule,bay+floor);
        box(M.trim,u,y-.635,.055,pitch-.06,.035,.12);
      }
    });
    for(const side of [-1,1])facing(side*90,tx+side*tw/2,tz,()=>{
      for(const u of [-td*.25,td*.25])roomPane(u,y,td*.39,1.15,capsule,floor);
      box(M.trim,0,y,.04,.055,1.35,.08);
    });
    facing(180,tx,tz-td/2,()=>{
      for(const u of [-tw*.27,tw*.27])roomPane(u,y,tw*.36,1.15,capsule,floor+1);
    });
  }

  // Front canopy: original 1.5 m projection, height and 100 mm timber posts.
  const cw=W*.65,cz=D/2-.75;
  box(M.clay,0,2.215,cz,cw,.13,1.5);
  for(const x of [-cw/2+.10,cw/2-.10])box(M.wood,x,1.075,D/2-.10,.10,2.15,.10);
  for(let i=0;i<9;i+=2)box(M.trim,-cw/2+(i+.5)*cw/9,2.284,cz,cw/9*.40,.008,1.47);
  box(M.accent,0,2.325,D/2-.029,cw-.08,.47,.055);
  sticker(0,2.325,D/2-.0005,cw-.16,.435,[0,capsule?64:0,512,64]);
  facing(0,0,front,entranceDoor);
  facing(0,0,front,()=>{
    smallWindow(-W*.26,1.40,1.06,.75,capsule);
    smallWindow(W*.25,1.40,1.0,.75,capsule,1);
    sticker(-.98,1.98,.06,.42,.14,[capsule?256:128,130,128,42]);
    box(M.accent,-.98,1.98,.025,.46,.18,.05);
    box(M.accent,W*.39,1.38,.025,.46,.72,.05);
    sticker(W*.39,1.38,.054,.41,.65,[capsule?128:0,176,128,78]);
    box(M.wood,.97,.88,.03,.40,.50,.06);
    sticker(.97,.88,.064,.35,.45,[256,176,128,78]);
  });
  bench(-W*.27,front+.48,Math.min(1.55,W*.25));
  plant(W*.29,front+.56,1);
  plant(-W*.42,front+.20,0);
  bin(W*.41,front+.21);
  if(capsule) {
    // A night-service plaque touches the side wall, clear of the side window.
    facing(90,W/2-.25,.85,()=>{
      box(M.accent,0,1.94,.045,.57,.48,.09);
      sticker(0,1.94,.094,.52,.43,[128,176,128,78]);
    });
  } else {
    luggage(.97,front+.67,false);
    if(big)luggage(1.40,front+.67,true);
  }

  // Real rear service door, two narrow windows, light and a labelled recycling bin.
  facing(180,W*.21,rear,()=>{
    box(M.accent,0,1.02,.028,.88,1.82,.056);
    box(M.wood,0,1.02,.067,.74,1.68,.035);
    box(M.glass,0,1.39,.091,.48,.45,.016);
    box(M.brass,.25,.97,.101,.14,.035,.035);
    box(M.trim,0,.07,.12,1.02,.14,.24);
    box(M.accent,.59,1.87,.06,.14,.24,.12);
    box(M.light,.59,1.87,.13,.09,.15,.025);
  });
  facing(180,0,rear,()=>{
    smallWindow(-W*.27,1.43,.92,.64,false,1);
    smallWindow(W*.22,1.43,.92,.64,false,0);
  });
  facing(90,W/2-.25,-.55,()=>smallWindow(0,1.48,1.24,.70,capsule,1));
  airConditioner(-W/2+.25,1.52,-.30,-90);
  facing(180,-W*.33,rear,()=>{
    box(M.accent,0,.36,.10,.48,.72,.20);
    box(M.roof,0,.735,.10,.52,.045,.23);
    sticker(0,.44,.208,.38,.23,[384,176,128,78]);
  });
  // Drainpipe brackets meet the wall; vertical pipe is inside catalog extents.
  for(const x of [-W/2+.18,W/2-.18]) {
    cylinder(M.metal,x,1.26,-D/2+.20,.035,2.48,{seg:8,res:3});
    for(const y of [.45,1.50,2.38])box(M.metal,x,y,-D/2+.235,.11,.04,.06);
  }
  for(const side of [-1,1]) {
    const x=tx+side*(tw/2+.035),z=tz-td/2+.075;
    cylinder(M.metal,x,(top+2.62)/2,z,.025,top-2.62,{seg:8,res:3});
    for(const y of [3.02,top-.20])box(M.metal,x-side*.022,y,z,.05,.035,.09);
  }
  // Top vent below the original parapet silhouette (no increased A height).
  box(M.metal,tx+tw*.32,top+.15,tz-td*.22,.39,.17,.34);
  box(M.roof,tx+tw*.32,top+.245,tz-td*.22,.48,.04,.42);

  if(big) {
    const rx=tx-.3,rz=tz-.05,rw=tw*.58,rd=td*.65;
    box(M.trim,rx,10.02,rz,rw+.15,.16,rd+.15);
    box(M.wall,rx,10.70,rz,rw,1.20,rd);
    hipRoof(rx,11.30,rz,rw+.4,rd+.4,.70);
    facing(0,rx,rz+rd/2,()=>{
      box(M.accent,0,10.68,.035,.60,1.10,.07);
      box(M.wood,0,10.68,.08,.49,1.0,.025);
      box(M.brass,.15,10.70,.104,.08,.025,.025);
    });
    facing(180,rx,rz-rd/2,()=>smallWindow(0,10.76,.68,.37,false,1));
    // A small rooftop tank fits beside, not above, the hipped roof room.
    const ax=tx+tw/2-.43,az=tz-td*.18;
    cylinder(M.metal,ax,10.42,az,.29,.72,{seg:10,res:1});
    for(const y of [10.13,10.70])cylinder(M.trim,ax,y,az,.305,.035,{seg:10,res:1});
    cylinder(M.roof,ax,10.80,az,.09,.10,{seg:8,res:1});
    // The exposed podium shoulder distinguishes the B tower offset.
    airConditioner(W/2-.26,1.02,-1.90,90);
  }
  return { materials, textures:await textures(), bake:{strength:.15} };
}

export const makeHostel=row=>makeLodging(row,false);
export const makeCapsule=row=>makeLodging(row,true);
