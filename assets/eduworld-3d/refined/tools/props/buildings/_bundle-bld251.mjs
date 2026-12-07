import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { clinicTextures } from './_bundle-bld251-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Same row-derived plan as the reviewed bld202 shops, measured against these
// clinic originals. The original deep entrance hood accounts for 1.75 m in d.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625;
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - bw * .31, cx + bw * .30], ww: bw * .24 + .13,
    sideZ: [cz - bd * .27, cz + bd * .22],
    backDoor: cx - bw * .29 };
}

function face(mat, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const cross = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  const n = cross.map(v => v / Math.hypot(...cross));
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0,1,2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function panel(mat, x, y, z, w, h, facing, crop, tw = 256, th = 256) {
  const part = decal(mat, x, y, z, w, h, facing);
  if (crop) {
    const [u,v,cw,ch] = crop;
    part.uvs = [u/tw,(v+ch)/th,(u+cw)/tw,(v+ch)/th,(u+cw)/tw,v/th,u/tw,v/th];
  }
  return part;
}

function hipRoof(M, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [f.cx-hw,e,f.cz+hd], fr = [f.cx+hw,e,f.cz+hd];
  const bl = [f.cx-hw,e,f.cz-hd], br = [f.cx+hw,e,f.cz-hd];
  const rl = [f.cx-hw/2,h,f.cz], rr = [f.cx+hw/2,h,f.cz];
  face(M.roof,[fl,fr,rr,rl]); face(M.roof,[br,bl,rl,rr]);
  face(M.roof,[bl,fl,rl]); face(M.roof,[fr,br,rr]);
  for (const s of [-1,1]) {
    box(M.roofEdge,f.cx,e,f.cz+s*hd,hw*2,.12,.1);
    box(M.roofEdge,f.cx+s*hw,e,f.cz,.1,.12,hd*2);
  }
  box(M.roofEdge,f.cx,h-.018,f.cz,hw,.036,.06);
}

function roofRoom(M, f, row) {
  const x=f.cx-.25*f.bw,z=f.cz-.2*f.bd,w=.36*f.bw,d=.55*f.bd;
  box(M.plinth,x,4.22,z,w+.15,.16,d+.15);
  box(M.wall,x,4.625,z,w,.65,d);
  const xl=x-(w+.4)/2,xr=x+(w+.4)/2,zb=z-(d+.4)/2,zf=z+(d+.4)/2;
  face(M.roof,[[xl,4.95,zf],[xr,4.95,zf],[xr,5.65,z],[xl,5.65,z]]);
  face(M.roof,[[xr,4.95,zb],[xl,4.95,zb],[xl,5.65,z],[xr,5.65,z]]);
  face(M.roofEdge,[[xl,4.85,zb],[xl,4.85,zf],[xl,4.95,zf],[xl,5.65,z],[xl,4.95,zb]]);
  face(M.roofEdge,[[xr,4.85,zf],[xr,4.85,zb],[xr,4.95,zb],[xr,5.65,z],[xr,4.95,zf]]);
  for (const zz of [zb,zf]) box(M.roofEdge,x,4.9,zz,w+.4,.12,.09);
  // The cap alone sets the exact catalog height; the room is not sunk in the roof.
  cylinder(M.roofEdge,x,row.h-.05,z,.05,w+.4,{axis:'x',seg:8,res:10});
  box(M.door,x+.15,4.6,z+d/2+.016,.48,.55,.032);
  for (const dx of [-.265,.265]) box(M.trim,x+.15+dx,4.6,z+d/2+.035,.05,.61,.045);
  box(M.brass,x+.31,4.58,z+d/2+.047,.025,.07,.025);
  for (let i=0;i<4;i++) box(M.trim,x-.47,4.48+i*.075,z+d/2+.02,.32,.028,.04);
  f.room={x,z,w,d};
}

// Objects live inside the glazing recess, behind the projecting glazing bars.
// The original opaque mint glass remains one clean flat pane, without streaks.
function window(M,x,y,z,w,h,facing,kind,upper=false) {
  const start=allParts().length;
  box(M.glass,0,0,.052,w-.13,h-.13,.026);
  for (const s of [-1,1]) {
    box(M.trim,s*(w/2-.0325),0,.045,.065,h,.075);
    box(M.trim,0,s*(h/2-.0325),.045,w-.13,.065,.075);
  }
  box(M.trim,0,0,.113,.035,h-.13,.024);
  box(M.trim,0,-.0475,.113,w-.13,.035,.024);
  box(M.trim,0,-h/2-.005,.105,w+.09,.07,.19);
  for (const s of [-1,1]) box(M.curtain,s*(w/2-.115),.025,.082,.065,h-.18,.018);
  if (upper || !kind) {
    box(M.pot,w*.23,-h/2+.12,.087,.14,.14,.022);
    for (const s of [-1,1]) {
      const leaf=box(M.leaf,w*.23+s*.035,-h/2+.245,.088,.065,.13,.018);
      transform(leaf,{rotZ:s*30,about:[w*.23+s*.035,-h/2+.245,.088]});
    }
  } else {
    box(M.wood,0,-.32,.086,w-.22,.035,.04);
    if (kind==='eye') {
      panel(M.labels,-w*.23,.12,.078,.25,.31,'+z',[132,85,120,92]);
      box(M.trim,w*.17,-.19,.083,.2,.07,.03);
      box(M.steel,w*.2,.01,.085,.033,.33,.025);
      box(M.door,w*.15,.14,.086,.14,.13,.03);
      cylinder(M.steel,w*.15,.14,.109,.043,.014,{axis:'z',seg:8,res:5});
      box(M.trim,w*.09,-.065,.085,.18,.026,.028);
    } else {
      box(M.door,-w*.19,-.13,.084,.25,.21,.028);
      box(M.steel,-w*.19,-.255,.085,.035,.12,.027);
      box(M.trim,w*.18,-.2,.084,.24,.2,.03);
      box(M.sky,w*.18,-.06,.085,.15,.1,.03);
      cylinder(M.steel,w*.18,.04,.086,.055,.02,{axis:'z',seg:8,res:5});
      box(M.brass,w*.18,.135,.086,.025,.15,.02);
    }
  }
  const angle=facing==='+x'?90:facing==='-x'?-90:facing==='-z'?180:0;
  for (const p of allParts().slice(start)) transform(p,{rotY:angle,move:[x,y,z]});
}

function canopy(M,f,row,B,ear) {
  const depth=B?1.35:.9,y=B?2.215:2.015,w=f.bw+(B?.45:.2);
  const z=f.front+depth/2-(B?.025:.02);
  box(M.canopy,f.cx,y,z,w,.13,depth);
  // Small cream tabs finish the front fascia without changing the solid slab.
  const tabs=Math.floor(w/.42);
  for (let i=0;i<tabs;i++) box(M.trim,f.cx-w/2+(i+.5)*w/tabs,y-.012,z+depth/2+.004,.065,.075,.012);
  if (B) {
    for (const s of [-1,1]) {
      const px=f.cx+s*(w/2-.1),pz=z+depth/2-.1;
      box(M.post,px,1.075,pz,.1,2.15,.1);
      box(M.plinth,px,.035,pz,.145,.07,.145);
      box(M.post,px,2.08,pz,.19,.14,.13);
    }
    box(M.canopy,f.right+.2,y,f.cz,.65,.13,f.bd+.25);
  }
  // A full 1.4 m deep green entrance hood is a second original landmark.
  box(M.green,f.cx,1.965,f.front+.8,1.35,.13,1.4);
  const sy=B?2.705:2.545,sz=f.front+.395;
  for (const dx of [-.5,.5]) box(M.post,f.cx+dx,(y+.065+sy-.375)/2,sz-.04,.035,sy-.375-y-.065,.035);
  roundedBox(M.door,f.cx,sy,sz,1.65,.75,.09,.018,{seg:1,res:5});
  panel(M.sign,f.cx,sy,sz+.049,1.58,.68,'+z',[(B?1:0)*256,ear?128:0,256,128],512,256);
  // The original small facade cross remains beside the main sign.
  const cx=f.wx[1],cz=f.front+.181;
  box(M.trim,cx,2.05,cz,.154,.495,.035);
  box(M.trim,cx,2.0445,cz+.021,.495,.154,.035);
}

function entry(M,f,row,B,ear) {
  const x=row.entrance.x,limit=row.d/2,z=limit-.10,y=.93,h=1.5;
  // Catalog interaction markers are 10 cm beyond the bounding footprint.
  // The door and threshold face the marker under the original deep green hood.
  const len=z-f.front;
  for (const s of [-1,1]) {
    box(M.wall,x+s*.425,y,(f.front+z)/2,.07,h,len);
    box(M.trim,x+s*.425,y,z-.045,.07,h,.09);
  }
  box(M.trim,x,1.69,(f.front+z)/2,.92,.07,len);
  box(M.door,x,.905,z-.032,.78,1.45,.064);
  for (const s of [-1,0,1]) box(M.brass,x+s*.225,.905,z+.012,.018,1.23,.018);
  box(M.brass,x+.23,.93,z+.04,.035,.19,.035);
  box(M.plinth,x,.04,limit-.19,.98,.08,.38);
  box(M.trim,x,.115,z-.09,.90,.07,.19);
  box(M.dark,x,.155,z-.075,.64,.012,.12);
  panel(M.labels,x-.11,1.31,z+.005,.36,.075,'+z',[0,48,128,32]);
  box(M.door,x+.57,1.57,z-.12,.14,.2,.12);
  box(M.dark,x+.49,1.57,z-.12,.10,.055,.055);
  box(M.lamp,x+.57,1.57,z-.052,.1,.13,.018);
  box(M.door,x+.57,1.69,z-.095,.19,.035,.18);
  panel(M.labels,x-.59,1.48,f.front+.008,.28,.10,'+z',[ear?128:0,0,128,48]);
  box(M.trim,x-.62,1.10,f.front+.04,.36,.36,.08);
  panel(M.labels,x-.62,1.10,f.front+.086,.32,.30,'+z',[0,85,128,92]);
}

function rearDoor(M,f) {
  const x=f.backDoor,z=f.back;
  for (const s of [-1,1]) box(M.trim,x+s*.38,.965,z-.04,.05,1.57,.08);
  box(M.trim,x,1.725,z-.04,.81,.05,.08);
  box(M.door,x,.905,z-.104,.65,1.45,.06);
  for (const dx of [-.195,0,.195]) box(M.brass,x+dx,.905,z-.143,.018,1.25,.012);
  box(M.brass,x-.2,.91,z-.17,.028,.16,.04);
  box(M.plinth,x,.06,z-.125,.9,.12,.25);
  box(M.trim,x,.15,z-.08,.76,.06,.16);
  panel(M.labels,x,1.91,z-.008,.55,.11,'-z',[128,48,128,32]);
  box(M.door,x+.59,1.68,z-.06,.15,.2,.12);
  box(M.lamp,x+.59,1.68,z-.127,.105,.13,.02);
}

function plant(M,x,z,s=1) {
  cylinder(M.pot,x,.13*s,z,.14*s,.26*s,{seg:8,res:5});
  cylinder(M.trim,x,.258*s,z,.148*s,.04*s,{seg:8,res:5});
  box(M.wood,x,.38*s,z,.025,.25*s,.025);
  for (let i=0;i<5;i++) {
    const a=i*2.4,cx=x+Math.cos(a)*.055*s,cy=(.42+(i%2)*.08)*s,cz=z+Math.sin(a)*.055*s;
    const leaf=roundedBox(i%2?M.leaf:M.leafLight,cx,cy,cz,.19*s,.11*s,.10*s,.035*s,{seg:1,res:5});
    transform(leaf,{rotY:a*180/Math.PI,rotZ:Math.sin(a)*25,about:[cx,cy,cz]});
  }
}

function bench(M,x,z,w) {
  for (const s of [-1,1]) {
    box(M.dark,x+s*w*.36,.19,z,.055,.38,.30);
    box(M.dark,x+s*w*.36,.53,z-.12,.045,.45,.045);
  }
  for (let i=0;i<3;i++) box(M.wood,x,.405,z-.11+i*.105,w,.055,.085);
  for (let i=0;i<2;i++) box(M.wood,x,.60+i*.1,z-.13,w,.075,.035);
}

function utilities(M,f,B) {
  const top=B?4.24:2.63;
  for (const s of [-1,1]) {
    const x=f.cx+s*(f.bw/2-.12),z=f.back-.075;
    cylinder(M.pipe,x,(top+.16)/2,z,.033,top-.16,{seg:8,res:8});
    for (let y=.45;y<top;y+=1.1) box(M.brass,x,y,z+.018,.08,.035,.12);
    cylinder(M.pipe,x,.16,z-.025,.033,.12,{axis:'z',seg:8,res:5});
  }
  const z=f.cz+.14,y=B?3.02:1.48,x=f.left-.11;
  for (const dz of [-.21,.21]) box(M.dark,f.left-.09,y-.245,z+dz,.18,.05,.06);
  roundedBox(M.trim,x,y,z,.2,.44,.66,.02,{seg:1,res:5});
  cylinder(M.dark,x-.108,y,z+.09,.15,.014,{axis:'x',seg:12,res:5});
  cylinder(M.steel,x-.12,y,z+.09,.05,.014,{axis:'x',seg:8,res:5});
  for (let i=-2;i<=2;i++) box(M.steel,x-.118,y+i*.045,z+.09,.012,.014,.24);
  for (let i=0;i<4;i++) box(M.pipe,x-.112,y-.12+i*.075,z-.22,.014,.025,.1);
  box(M.trim,f.left-.03,y-.41,z-.24,.06,.41,.035);
  // The meter and its conduit are mounted directly on the rear wall.
  const mx=f.cx+.03,mz=f.back-.059;
  box(M.trim,mx,.93,mz,.34,.43,.118);
  cylinder(M.steel,mx,1.005,mz-.068,.069,.018,{axis:'z',seg:10,res:5});
  box(M.dark,mx,.815,mz-.067,.16,.043,.018);
  cylinder(M.pipe,mx,.44,f.back-.053,.022,.55,{seg:8,res:5});
  for (const yy of [.25,.59]) box(M.brass,mx,yy,f.back-.03,.065,.03,.06);
  for (let i=0;i<2;i++) {
    const bx=f.cx+f.bw*.19+i*.38,bz=f.back-.11;
    box(i?M.green:M.door,bx,.22,bz,.29,.44,.19);
    box(M.dark,bx,.46,bz,.32,.04,.21);
    panel(M.labels,bx,.30,bz-.111,.24,.065,'-z',[0,179,128,30]);
  }
  if (B) {
    const tx=f.cx+f.bw*.26,tz=f.cz-.3;
    box(M.dark,tx,4.31,tz,.65,.1,.65);
    cylinder(M.steel,tx,4.65,tz,.27,.58,{seg:10,res:5});
    for (const yy of [4.4,4.88]) cylinder(M.pipe,tx,yy,tz,.282,.035,{seg:10,res:5});
    cylinder(M.steel,tx,4.97,tz,.29,.05,{seg:10,res:5});
    box(M.pipe,tx+.33,4.53,tz,.13,.04,.04);
    box(M.pipe,tx+.38,4.42,tz,.04,.25,.04);
  } else {
    box(M.roofEdge,f.cx+.6,3.02,f.cz-.55,.25,.30,.25);
    box(M.steel,f.cx+.6,3.18,f.cz-.55,.32,.04,.31);
  }
}

function flowerBox(M,f,x,ear) {
  const w=.64,z=f.front+.13;
  box(M.wood,x,3.025,z,w,.04,.24);
  box(M.green,x,3.105,z+.105,w,.14,.03);
  for (const s of [-1,1]) {
    box(M.green,x+s*(w/2-.015),3.105,z,.03,.14,.21);
    box(M.dark,x+s*.23,3.02,f.front+.055,.035,.12,.11);
  }
  box(M.dark,x,3.12,z,w-.06,.025,.17);
  for (let i=-1;i<=1;i++) {
    box(M.leaf,x+i*.17,3.225,z,.022,.19,.022);
    const leaf=box(M.leafLight,x+i*.17+.03,3.21,z,.115,.055,.075);
    transform(leaf,{rotZ:25,about:[x+i*.17+.03,3.21,z]});
    box(ear?M.pot:M.lamp,x+i*.17,3.32,z,.075,.065,.075);
  }
}

function sidePlaque(M,f,ear) {
  const z=f.cz-.025;
  roundedBox(M.door,f.right+.028,1.42,z,.056,.48,.47,.012,{seg:1,res:5});
  panel(M.icon,f.right+.06,1.42,z,.41,.42,'+x',[ear?128:0,0,128,128],256,128);
  box(M.trim,f.right+.025,1.085,z,.05,.15,.66);
  panel(M.labels,f.right+.054,1.085,z,.60,.10,'+x',[ear?128:0,210,128,22]);
}

export async function makeClinic(row,kind) {
  const B=row.h>4,ear=kind==='ear',f=form(row,B),materials=[],M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall',rgb(B?(ear?[232,204,146]:[230,199,145]):(ear?[225,202,160]:[220,198,154])));
  add('trim',[.947,.871,.708,1]); add('plinth',rgb(P.sand,.72));
  add('roof',[.122,.178,.202,1]); add('roofEdge',[.118,.172,.195,1]);
  add('green',ear?[.268,.386,.19,1]:[.283,.366,.181,1]);
  add('canopy',B?(ear?[.53,.186,.095,1]:[.485,.159,.089,1]):(ear?[.268,.386,.19,1]:[.283,.366,.181,1]));
  add('door',B?[.105,.255,.255,1]:[.138,.262,.227,1]);
  add('glass',[.347,.624,.558,1]); add('post',[.617,.402,.165,1]);
  add('brass',rgb(P.brass,.74)); add('steel',rgb(P.steel,.5));
  add('pipe',rgb(P.teal,.56)); add('dark',rgb(P.charcoal,.40));
  add('curtain',rgb(B?P.butter:(ear?P.peach:P.mint)));
  add('wood',[1,1,1,1],{texture:2}); add('sign',[1,1,1,1],{texture:0});
  add('labels',[1,1,1,1],{texture:1}); add('pot',rgb(B?P.clay:P.peach,.8));
  add('icon',[1,1,1,1],{texture:3});
  add('leaf',rgb(P.sage,.43)); add('leafLight',rgb(P.mint,.62));
  add('lamp',rgb(P.butter)); add('sky',rgb(P.sky,.7));
  box(M.plinth,f.cx,.10,f.cz,f.bw+.15,.16,f.bd+.15);
  box(M.wall,f.cx,B?2.155:1.405,f.cz,f.bw,B?3.95:2.45,f.bd);
  if (B) {
    box(M.roof,f.cx,4.195,f.cz,f.bw+.4,.13,f.bd+.4);
    for (const s of [-1,1]) {
      box(M.trim,f.cx+s*(f.bw/2+.2),4.27,f.cz,.1,.28,f.bd+.4);
      box(M.trim,f.cx,4.27,f.cz+s*(f.bd/2+.2),f.bw+.4,.28,.1);
    }
    roofRoom(M,f,row);
  } else hipRoof(M,f,row.h);
  canopy(M,f,row,B,ear);
  for (const x of f.wx) window(M,x,1.155,f.front+.012,f.ww,1.21,'+z',ear?'ear':'eye');
  if (B) for (const x of [f.wx[0],f.cx,f.wx[1]]) window(M,x,3.555,f.front+.012,f.bw*.2+.13,.75,'+z',null,true);
  if (B) for (const x of f.wx) flowerBox(M,f,x,ear);
  for (const z of f.sideZ) window(M,f.right+.012,1.14,z,.78,.98,'+x',null);
  sidePlaque(M,f,ear);
  entry(M,f,row,B,ear); rearDoor(M,f); utilities(M,f,B);
  const street=f.front+.57;
  bench(M,f.wx[1],street,Math.min(1.12,f.ww*.85));
  plant(M,f.left+.3,street,.82);
  plant(M,f.right-.28,street+.12,B?.82:.65);
  return {materials,textures:await clinicTextures(),bake:{strength:.15}};
}
