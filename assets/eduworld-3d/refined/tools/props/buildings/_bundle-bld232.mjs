// C06 delivery-kitchen and drive-through pair.  The shop shell and roof shapes
// follow the two original plans; all four catalog rows share these proportions.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, brickTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const M = { wall: 0, trim: 1, roof: 2, roofEdge: 3, canopy: 4, post: 5, door: 6,
  brass: 7, glass: 8, wood: 9, brick: 10, sign: 11, labels: 12, inside: 13,
  steel: 14, dark: 15, leaf: 16, pot: 17, accent: 18, lamp: 19 };

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#183f38"/><rect x="256" width="256" height="128" fill="#234d42"/>
      <rect y="128" width="256" height="128" fill="#9b492e"/><rect x="256" y="128" width="256" height="128" fill="#713b31"/>
      ${[[0,0,'배달전문 주방','따뜻한 한 끼 · 포장 배달'],[256,0,'동네 주방','매일 신선하게'],[0,128,'드라이브스루','주문 · 픽업'],[256,128,'든든한 한 끼','차 안에서 편하게']].map(([x,y,title,sub])=>`<rect x="${x+5}" y="${y+5}" width="246" height="118" rx="8" fill="none" stroke="#f1d59d" stroke-width="4"/><text x="${x+128}" y="${y+61}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${title.length>6?30:36}" fill="#fff3cf">${title}</text><path d="M${x+28} ${y+74}H${x+228}" stroke="#dab56c" stroke-width="2"/><text x="${x+128}" y="${y+104}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#f5dfa9">${sub}</text>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f7eedb"/>
      <rect x="3" y="3" width="122" height="54" rx="5" fill="#254f43"/><text x="64" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="#fff2d2">영업중</text>
      <rect x="131" y="3" width="122" height="54" rx="5" fill="#315367"/><text x="192" y="40" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#fff2d2">12-3</text>
      <rect x="3" y="64" width="250" height="58" rx="5" fill="#fffaf0" stroke="#c59b59" stroke-width="3"/><text x="128" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#534536">오늘의 메뉴</text>
      <rect x="3" y="130" width="122" height="56" rx="5" fill="#b75837"/><text x="64" y="166" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff2d2">주문벨</text>
      <rect x="131" y="130" width="122" height="56" rx="5" fill="#496e54"/><text x="192" y="166" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff2d2">포장 가능</text>
      <text x="128" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#5a4e41">신선한 재료 · 정성 가득</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 232 }),
    brickTexture([176, 119, 77], { size: 128, rows: 6, seed: 232 }),
  ]);
}

function face(mat, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n0), n = n0.map(q => q / len), axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[axes[0]], p[axes[1]]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...points.map(p => p[k]))), max: [0,1,2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(mat, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u/tw,(v+rh)/th,(u+rw)/tw,(v+rh)/th,(u+rw)/tw,v/th,u/tw,v/th];
  return p;
}

function plan(row, B) {
  const cx = B ? -.1375 : -.06, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .62), bd = row.d - (B ? 1.575 : 1.13);
  return { cx, cz, bw, bd, left: cx-bw/2, right: cx+bw/2,
    front: cz+bd/2, back: cz-bd/2,
    upper: B, roomX: cx-.25*bw, roomZ: cz-.2*bd, roomW: .36*bw, roomD: .55*bd };
}

function hipRoof(g, row) {
  const x = row.w / 2, zb = g.back - .25, zf = g.front + .25, zc = g.cz, eave = 2.63, ridgeY = row.h;
  const r = x * .5, fl=[-x,eave,zf], fr=[x,eave,zf], bl=[-x,eave,zb], br=[x,eave,zb], rl=[-r,ridgeY,zc], rr=[r,ridgeY,zc];
  face(M.roof,[fl,fr,rr,rl]); face(M.roof,[br,bl,rl,rr]); face(M.roof,[bl,fl,rl]); face(M.roof,[fr,br,rr]);
  // Eaves are tucked inside the roof silhouette so the catalog footprint remains exact.
  for (const z of [zb+.035,zf-.035]) box(M.roofEdge,0,eave-.005,z,row.w-.07,.09,.07);
  for (const xx of [-x+.035,x-.035]) box(M.roofEdge,xx,eave-.005,zc,.07,.09,zf-zb-.08);
}

function flatRoofAndRoom(g, row) {
  const rw = g.roomW, rd = g.roomD, x = g.roomX, z = g.roomZ, e = 4.95, peak = 5.65;
  const roofW = g.bw + .5, roofD = g.bd + .5;
  box(M.roof,g.cx,4.195,g.cz,roofW,.13,roofD);
  // Narrow cream parapet on the original slate terrace.
  for (const s of [-1,1]) {
    box(M.trim,g.cx+s*(roofW/2-.05),4.27,g.cz,.10,.28,roofD);
    box(M.trim,g.cx,4.27,g.cz+s*(roofD/2-.05),roofW,.28,.10);
  }
  box(M.trim,x,4.22,z,rw+.15,.16,rd+.15);
  box(M.wall,x,4.625,z,rw,.65,rd);
  prism(M.roof,M.wall,x,e,z,rw+.4,rd+.4,.7,{ridge:'x',slab:.06,res:0});
  // The roof's left-right ridge and small cap preserve the little rooftop gable landmark.
  cylinder(M.roofEdge,x,peak,z,.0683,rw+.4,{axis:'x',seg:8,res:10});
  // A proper dark access door on the rooftop room's front gable wall.
  const dz = z + rd/2 + .012;
  box(M.door,x,4.59,dz,.48,.53,.035);
  for (const s of [-1,1]) box(M.trim,x+s*.265,4.59,dz+.025,.05,.60,.05);
  box(M.brass,x+.15,4.58,dz+.05,.022,.055,.018);
}

function frontWindow(g, x, y, w, h, product = false, kind = 'kitchen') {
  const z = g.front + .012, sill = y-h/2;
  // Flat, original-colour glazing. The independent frame sits slightly forward of the pane.
  decal(M.glass,x,y,z,w,h,'+z');
  for (const s of [-1,1]) box(M.trim,x+s*(w/2-.0325),y,z+.045,.065,h+.04,.075);
  for (const s of [-1,1]) box(M.trim,x,y+s*(h/2-.0325),z+.045,w,.065,.075);
  box(M.trim,x,y,z+.075,.035,h-.12,.035);
  box(M.trim,x,y-.045,z+.075,w-.12,.035,.035);
  box(M.trim,x,sill-.075,z+.09,w+.16,.07,.18);
  // The glass remains a clean flat colour; compact service goods sit just inside its front plane.
  if (product) {
    const shelfY=sill+.24, shelfW=w*.78;
    box(M.wood,x,shelfY,z+.008,shelfW,.045,.025);
    if (kind === 'kitchen') {
      for (let i=0;i<3;i++) {
        const xx=x+(i-1)*shelfW*.29, col=[M.accent,M.inside,M.leaf][i];
        box(col,xx,shelfY+.13,z+.008,.19,.22,.012);
        box(M.trim,xx,shelfY+.245,z+.014,.13,.025,.012);
      }
      for (let i=0;i<2;i++) cylinder(i?M.steel:M.accent,x+(i-.5)*.36,sill+.56,z+.009,.052,.018,{axis:'z',seg:10,res:5});
    } else {
      for (let i=0;i<4;i++) {
        const xx=x+(i-1.5)*shelfW*.23;
        cylinder(i%2?M.accent:M.inside,xx,shelfY+.105,z+.009,.043,.018,{axis:'z',seg:8,res:5});
        box(M.trim,xx,shelfY+.2,z+.014,.12,.025,.012);
      }
      box(M.brass,x,sill+.58,z+.008,.36,.08,.018);
    }
  }
}

function sideWindow(g,z,w=.72,h=.92) {
  const x=g.right+.012,y=1.17;
  decal(M.glass,x,y,z,w,h,'+x');
  for(const s of [-1,1]) box(M.trim,x+.045,y,z+s*(w/2-.0325),.075,h+.04,.065);
  for(const s of [-1,1]) box(M.trim,x+.045,y+s*(h/2-.0325),z,.075,.065,w+.04);
  box(M.trim,x+.075,y,z,.035,h-.12,.035);
  box(M.trim,x+.09,y-h/2-.075,z,.18,.07,w+.15);
  for(let i=0;i<2;i++) box(i?M.accent:M.inside,x+.008,y-.13,z+(i-.5)*w*.36,.018,.2,.11);
}

function mainDoor(g, row) {
  const {x,z}=row.entrance, height=1.52, wallFront=g.front, depth=z-wallFront;
  const leafZ=z-.0325;
  // Short returns connect the catalog entrance point to the recessed shop wall.
  for(const s of [-1,1]) {
    box(M.wall,x+s*.44,.91,(wallFront+z)/2,.08,1.46,Math.max(.05,depth));
    box(M.trim,x+s*.44,.91,z+.012,.09,1.55,.08);
  }
  box(M.trim,x,1.70,z+.012,.96,.09,.08);
  box(M.door,x,.18+height/2,leafZ,.78,height,.065);
  for(const s of [-1,1]) box(M.brass,x+s*.21,.93,z+.008,.018,1.12,.012);
  box(M.glass,x-.15,1.28,z+.014,.19,.30,.012);
  box(M.brass,x+.25,.92,z+.055,.035,.17,.025);
  box(M.brass,x+.25,.92,z+.071,.035,.035,.018);
  box(M.roofEdge,x,.045,z-.08,.98,.09,.28);
  box(M.trim,x,.11,z-.105,.91,.045,.20);
  box(M.roofEdge,x,.145,z-.18,.85,.035,.08);
  // Warm entry lamp and two readable street plates.
  box(M.dark,x+.61,1.62,wallFront+.08,.17,.22,.13);
  box(M.lamp,x+.61,1.62,wallFront+.155,.11,.14,.035);
  atlas(M.labels,x-.57,1.70,wallFront+.028,.33,.13,'+z',[3,3,122,54]);
  atlas(M.labels,x+.61,1.30,wallFront+.09,.31,.14,'+z',[131,3,122,54]);
}

function rearDoor(g) {
  const x=g.cx-.29*g.bw,z=g.back,front=z-.045;
  box(M.door,x,.90,front,.65,1.44,.065);
  for(const s of [-1,1]) box(M.trim,x+s*.365,.96,z-.025,.07,1.57,.09);
  box(M.trim,x,1.735,z-.025,.80,.07,.09);
  for(const dx of [-.19,0,.19]) box(M.brass,x+dx,.91,z-.085,.018,1.20,.012);
  box(M.brass,x+.22,.92,z-.09,.03,.16,.02);
  box(M.roofEdge,x,.045,z-.12,.88,.09,.23);
  box(M.trim,x,.11,z-.16,.80,.045,.15);
  box(M.dark,x+.52,1.61,z-.035,.15,.2,.12);
  box(M.lamp,x+.52,1.61,z-.102,.10,.12,.025);
}

function signAndCanopy(g,row,B,kind) {
  const width=B?g.bw+.45:g.bw+.2, depth=B?1.35:.9, cy=B?2.215:2.015;
  const cz=g.front+depth/2-(B?.025:.02);
  box(M.canopy,g.cx,cy,cz,width,.13,depth);
  // A's solid full-width slab; B keeps the full-depth post canopy and the corner wrap.
  if(B) {
    for(const s of [-1,1]) box(M.post,g.cx+s*(width/2-.1),1.075,cz+depth/2-.1,.10,2.15,.10);
    box(M.canopy,g.cx+g.bw/2+.2,cy,g.cz,.65,.13,g.bd+.25);
  }
  const sy=B?2.705:2.545, sz=g.front+.395;
  for(const s of [-1,1]) box(M.post,g.cx+s*.61,cy+.18,sz-.035,.045,.30,.045);
  roundedBox(M.dark,g.cx,sy,sz,1.65,.75,.085,.018,{seg:1,res:5});
  const offset=kind==='kitchen'?(B?256:0):(B?256:0);
  const rect=kind==='kitchen'?[offset,0,256,128]:[offset,128,256,128];
  atlas(M.sign,g.cx,sy,sz+.047,1.58,.66,'+z',rect,512,256);
  if(!B) {
    // The original A board stands over the solid green canopy, clear of the slate roof edge.
    for(const s of [-1,1]) box(M.brass,g.cx+s*.61,2.105,sz-.025,.035,.17,.04);
  } else {
    // Preserve the full wraparound terracotta corner and its original two slender posts.
    box(M.canopy,g.cx+g.bw/2+.2,cy,g.cz,.65,.13,g.bd+.25);
  }
  const valanceZ=cz+depth/2-.025;
  box(M.canopy,g.cx,cy-.095,valanceZ,width,.065,.026);
  for(let i=0;i<Math.floor(width/.38);i+=2) {
    const x=g.cx-width/2+(i+.5)*width/Math.floor(width/.38);
    box(M.trim,x,cy-.095,valanceZ+.016,width/Math.floor(width/.38),.058,.012);
  }
}

function signPanel(mat,x,y,z,w,h,crop,facing='+z') { return atlas(mat,x,y,z,w,h,facing,crop); }

function kitchenStreet(g,row,B) {
  const entry=row.entrance, z=g.front+.52;
  // One slatted bench and leafy pots frame, but do not obstruct, the front door.
  const bx=Math.min(g.right-.48,entry.x+1.52), bw=.78;
  for(const s of [-1,1]) box(M.dark,bx+s*bw*.36,.17,z,.055,.32,.27);
  for(let i=0;i<3;i++) box(M.wood,bx,.34,z-.09+i*.085,bw,.045,.07);
  for(const [x,pz,scale] of [[g.left+.18,g.front+.54,.85],[g.right-.18,g.front+.63,.72]]) {
    cylinder(M.pot,x,.14,pz,.12,.24,{seg:8,res:5});
    cylinder(M.trim,x,.255,pz,.13,.035,{seg:8,res:5});
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/2;
      cylinder(M.leaf,x+Math.cos(a)*.075,.40,pz+Math.sin(a)*.055,.075,.25,{seg:7,res:5});
    }
  }
  // Stacked reusable delivery crates, with contrasting lids and front handholds.
  const cx=g.left+.43, cz=g.front+.34;
  for(let i=0;i<2;i++) {
    box(i?M.accent:M.inside,cx,.17+i*.28,cz,.38,.28,.30);
    box(M.trim,cx,.315+i*.28,cz,.40,.035,.32);
    box(M.dark,cx,.17+i*.28,cz+.154,.13,.055,.012);
  }
  if(B) {
    // Small rooftop water tank, strapped to the original flat terrace, below the gable peak.
    const tx=g.cx+g.bw*.30,tz=g.cz-.05;
    box(M.dark,tx,4.34,tz,.58,.12,.58);
    cylinder(M.steel,tx,4.64,tz,.25,.48,{seg:10,res:5});
    for(const y of [4.43,4.84]) cylinder(M.roofEdge,tx,y,tz,.265,.035,{seg:10,res:5});
    cylinder(M.trim,tx,4.89,tz,.27,.055,{seg:10,res:5});
    box(M.steel,tx+.30,4.50,tz,.07,.045,.045);
  }
}

function driveStreet(g,row,B) {
  const entry=row.entrance;
  // Compact menu easel to the left of the door and a second planter by the post.
  const x=g.left+.88,z=g.front+.47, y=.46;
  box(M.wood,x,y,z,.45,.68,.055);
  box(M.wood,x,y-.02,z+.075,.50,.045,.28);
  signPanel(M.labels,x,y+.03,z+.031,.37,.36,[3,64,250,58]);
  for(const xx of [g.left+.18,g.right-.19]) {
    cylinder(M.pot,xx,.12,g.front+.48,.12,.22,{seg:8,res:5});
    cylinder(M.leaf,xx,.39,g.front+.48,.09,.34,{seg:8,res:5});
  }
  // Full, framed side pickup slider and counter make the drive-through landmark clear.
  const wallX=g.right+.018, serviceY=1.49, serviceZ=g.cz+.22*g.bd;
  const serviceH=B?.61:.53, serviceW=.88;
  box(M.trim,wallX+.035,serviceY,serviceZ,.08,serviceH+.16,serviceW+.16);
  decal(M.glass,wallX+.021,serviceY+.045,serviceZ,serviceW,serviceH,'+x');
  box(M.dark,wallX+.075,serviceY+.045,serviceZ,.025,serviceH-.09,serviceW-.10);
  for(const s of [-1,1]) box(M.trim,wallX+.09,serviceY+.045,serviceZ+s*(serviceW/2-.04),.035,serviceH-.09,.055);
  box(M.trim,wallX+.09,serviceY-.08,serviceZ,.035,.035,serviceW-.12);
  box(M.trim,wallX+.12,1.15,serviceZ,.22,.085,1.02);
  box(M.dark,wallX+.12,1.10,serviceZ,.24,.025,1.04);
  cylinder(M.brass,wallX+.20,serviceY-.10,serviceZ+.30,.055,.045,{axis:'x',seg:8,res:5});
  box(M.lamp,wallX+.205,serviceY-.10,serviceZ+.30,.035,.045,.045);
  // A legible Korean order/menu plaque sits above the side opening.
  box(M.accent,wallX+.045,2.13,serviceZ-.05,.075,.37,.78);
  atlas(M.labels,wallX+.09,2.13,serviceZ-.05,.62,.25,'+x',[3,64,250,58]);
  for(let i=0;i<3;i++) box(M.trim,wallX+.09,1.91+i*.075,serviceZ,.025,.025,.42);
  if(B) {
    // A second wall-mounted menu plaque marks the expanded restaurant variant.
    box(M.trim,wallX+.045,3.12,serviceZ+.14,.08,.52,.74);
  signPanel(M.labels,wallX+.09,3.12,serviceZ+.14,.39,.52,[3,64,250,58],'+x');
  }
}

function services(g,row,B,kind) {
  const acx=g.left-.12, acz=g.cz+.28, acy=B?3.05:1.85;
  for(const s of [-1,1]) box(M.dark,acx+.045,acy-.23,acz+s*.23,.25,.04,.045);
  roundedBox(M.steel,acx,acy,acz,.22,.44,.65,.018,{seg:1,res:5});
  cylinder(M.dark,acx-.10,acy,acz-.08,.15,.014,{axis:'x',seg:10,res:5});
  cylinder(M.steel,acx-.10,acy,acz-.08,.058,.016,{axis:'x',seg:8,res:5});
  for(let i=0;i<5;i++) box(M.trim,acx-.10,acy-.14+i*.07,acz+.21,.014,.022,.14);
  box(M.trim,acx+.015,acy-.38,acz+.26,.055,.40,.03);
  // Full-height rear downpipes and wall clips, tucked within the footprint.
  for(const sx of [-1,1]) {
    const x=g.cx+sx*(g.bw/2-.13);
    cylinder(M.roofEdge,x,(.2+(B?4.05:2.48))/2,g.back-.055,.032,B?3.85:2.28,{seg:8,res:5});
    for(const y of [.45,1.65,B?3.25:2.3]) box(M.brass,x,y,g.back-.012,.085,.035,.055);
  }
  if(!B) {
    // Low roof vent and cap remain below the hipped ridge.
    const x=g.cx-.80,z=g.back+.58,y=2.90;
    box(M.steel,x,y,z,.42,.30,.42);
    box(M.roofEdge,x,y+.16,z,.48,.045,.48);
    for(let i=-1;i<=1;i++) box(M.dark,x+i*.11,y,z+.215,.035,.20,.025);
  }
}

function addWallAndDetails(g,row,B,kind) {
  // The original town shells are closed shops; preserve their full wall mass and floor levels.
  box(M.roofEdge,g.cx,.09,g.cz,g.bw+.14,.18,g.bd+.14);
  if(B) {
    box(M.wall,g.cx,2.155,g.cz,g.bw,3.95,g.bd);
    box(M.brick,g.cx,.295,g.cz,g.bw+.012,.23,g.bd+.012,{uv:1.5});
    box(M.trim,g.cx,2.16,g.front+.008,g.bw,.075,.08);
    box(M.trim,g.cx,2.16,g.back-.008,g.bw,.075,.08);
  } else {
    box(M.wall,g.cx,1.405,g.cz,g.bw,2.45,g.bd);
    box(M.brick,g.cx,.295,g.cz,g.bw+.012,.23,g.bd+.012,{uv:1.5});
  }
  const left=g.cx-.31*g.bw, right=g.cx+.30*g.bw;
  const winW=B?.205*g.bw:.215*g.bw, lowY=1.15, lowH=1.02;
  frontWindow(g,left,lowY,winW,lowH,true,kind);
  frontWindow(g,right,lowY,winW,lowH,true,kind);
  if(B) {
    const uw=.20*g.bw;
    for(const x of [g.cx-.31*g.bw,g.cx,g.cx+.30*g.bw]) frontWindow(g,x,3.30,uw,.72,false,kind);
  }
  sideWindow(g,g.cz-.27*g.bd,.72,.92);
  if(kind!=='drive') sideWindow(g,g.cz+.22*g.bd,.72,.92);
}

export async function make(row,kind='kitchen') {
  const B=row.h>4, g=plan(row,B), tex=await textures();
  const isDrive=kind==='drive';
  const wallA=isDrive?[213,172,128]:[204,161,82];
  const wallB=isDrive?[196,142,104]:[184,135,63];
  const materials=[];
  const add=(name,color,extra={})=>materials.push({name,...(color?{color}:{}),...extra});
  add('Clear ochre or warm restaurant plaster',rgb(B?wallB:wallA));
  add('Warm ivory window frames and parapet',rgb(PALETTE.cream));
  add('Original deep slate roof', [.122,.178,.202,1]);
  add('Slate roof edge and fittings',[.105,.151,.17,1]);
  add('Original olive A canopy or terracotta B canopy',B?[.485,.159,.089,1]:[.283,.366,.181,1]);
  add('Oak canopy posts and sign supports',rgb([168,123,70]));
  add('Saturated dark teal doors',isDrive?[.105,.20,.26,1]:[.095,.235,.19,1]);
  add('Brass door fittings',rgb(PALETTE.brass,.80));
  add('Clean flat original mint glass',[.347,.624,.558,1]);
  add('Warm oak street furniture',null,{texture:2});
  add('Low brick skirt',null,{texture:3});
  add('Korean restaurant sign atlas',null,{texture:0});
  add('Neighbourhood labels and menu',null,{texture:1});
  add('Warm display stock and interior',rgb(isDrive?[242,196,170]:[242,222,160]));
  add('Matte grey condenser and kitchen steel',rgb([142,151,150],.76));
  add('Deep shadow and grille',rgb([54,65,61],.72));
  add('Fresh greens',rgb([117,157,87],.86));
  add('Terracotta pots',rgb([180,104,65],.9));
  add(isDrive?'Tomato-red menu accents':'Delivery-orange accents',rgb(isDrive?[186,72,46]:[202,112,49],.9));
  add('Warm entry lamp',rgb([248,218,133]));

  addWallAndDetails(g,row,B,kind);
  if(B) flatRoofAndRoom(g,row); else hipRoof(g,row);
  signAndCanopy(g,row,B,kind);
  mainDoor(g,row);
  rearDoor(g);
  services(g,row,B,kind);
  if(isDrive) driveStreet(g,row,B); else kitchenStreet(g,row,B);
  return {materials,textures:tex,bake:{strength:.15}};
}

export default make;
