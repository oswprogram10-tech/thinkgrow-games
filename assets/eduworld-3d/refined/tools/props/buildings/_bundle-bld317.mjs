import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld317-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's form(row,B), confirmed against all four C12 source meshes.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .3 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], length = Math.hypot(...n);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0,1,2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x,y,z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u,v,rw,rh] = rect;
  p.uvs = [u/tw,(v+rh)/th,(u+rw)/tw,(v+rh)/th,(u+rw)/tw,v/th,u/tw,v/th];
  return p;
}

// Cheap softly faceted foliage, with no high-poly spheres hidden in plants.
function leaf(mat, x, y, z, rx, ry, rz) {
  const rings = 3, seg = 6, positions = [x,y-ry,z], normals = [0,-1,0], uvs = [.5,0], indices = [];
  for (let i = 1; i <= rings; i++) {
    const a = -Math.PI/2 + i*Math.PI/4;
    for (let j = 0; j <= seg; j++) {
      const b = j/seg*Math.PI*2, n = [Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)];
      positions.push(x+n[0]*rx,y+n[1]*ry,z+n[2]*rz);
      const nn = [n[0]/rx,n[1]/ry,n[2]/rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v=>v/len)); uvs.push(j/seg,i/4);
    }
  }
  const top = positions.length/3; positions.push(x,y+ry,z); normals.push(0,1,0); uvs.push(.5,1);
  for (let j = 0; j < seg; j++) {
    indices.push(0,j+1,j+2);
    for (let r = 0; r < 2; r++) { const k=1+r*(seg+1)+j; indices.push(k,k+seg+2,k+1,k,k+seg+1,k+seg+2); }
    const k=1+2*(seg+1)+j; indices.push(k,top,k+1);
  }
  allParts().push({ material:mat, positions,normals,uvs,indices,
    box:{min:[x-rx,y-ry,z-rz],max:[x+rx,y+ry,z+rz]} });
}

function hipRoof(M, f, H) {
  const x=f.cx,z=f.cz,hw=(f.bw+.4)/2,hd=(f.bd+.4)/2,e=2.63;
  const fl=[x-hw,e,z+hd],fr=[x+hw,e,z+hd],bl=[x-hw,e,z-hd],br=[x+hw,e,z-hd];
  const rl=[x-hw/2,H,z],rr=[x+hw/2,H,z];
  face(M.roof,[fl,fr,rr,rl]); face(M.roof,[br,bl,rl,rr]);
  face(M.roof,[bl,fl,rl]); face(M.roof,[fr,br,rr]);
  for (const s of [-1,1]) {
    box(M.roof,x,e,z+s*hd,hw*2,.12,.1);
    box(M.roof,x+s*hw,e,z,.1,.12,hd*2);
  }
  box(M.roof,x,H-.016,z,hw,.032,.065);
  const vz=z-.85,vy=e+(H-e)*(1-.85/hd),vx=x+f.bw*.25;
  cylinder(M.steel,vx,vy+.075,vz,.075,.24,{seg:8,res:8});
  cylinder(M.roof,vx,vy+.205,vz,.13,.04,{seg:8,res:8});
}

function terrace(M, f, H) {
  box(M.roof,f.cx,4.195,f.cz,f.bw+.4,.13,f.bd+.4);
  // Thin cream parapets and the full original rooftop room; ridge runs left-right.
  for (const s of [-1,1]) {
    box(M.wall,f.cx+s*(f.bw/2+.2),4.27,f.cz,.1,.28,f.bd+.5);
    box(M.wall,f.cx,4.27,f.cz+s*(f.bd/2+.2),f.bw+.3,.28,.1);
  }
  const [x,z,w,d]=f.room;
  box(M.stone,x,4.22,z,w+.15,.16,d+.15);
  box(M.wall,x,4.625,z,w,.65,d);
  prism(M.roof,M.roof,x,4.95,z,w+.4,d+.4,.7,{ridge:'x',slab:.11,res:0});
  for (const s of [-1,1]) box(M.roof,x,4.895,z+s*(d/2+.2),w+.4,.11,.09);
  cylinder(M.roof,x,5.65,z,H-5.65,w+.4,{axis:'x',seg:8,res:8});
  box(M.door,x,4.615,z+d/2+.018,.46,.43,.036);
  for(let i=0;i<4;i++) box(M.trim,x,4.49+i*.075,z+d/2+.043,.38,.022,.014);
  const tx=f.cx+f.bw*.27,tz=f.cz-.48;
  for(const s of [-1,1]) box(M.dark,tx+s*.16,4.3,tz,.05,.08,.38);
  cylinder(M.steel,tx,4.61,tz,.24,.54,{seg:10,res:8});
  for(const yy of [4.38,4.84]) cylinder(M.pipe,tx,yy,tz,.252,.025,{seg:10,res:8});
  cylinder(M.steel,tx,4.91,tz,.26,.06,{seg:10,res:8});
  box(M.pipe,tx+.27,4.45,tz,.08,.04,.04); box(M.pipe,tx+.3,4.36,tz,.04,.2,.04);
}

function canopy(M, f, pet) {
  const B=f.B,y=B?2.215:2.015,d=B?1.35:.9,w=f.bw+(B?.45:.2),z=f.front-(B?.025:.02)+d/2;
  box(M.canopy,f.cx,y,z,w,.13,d);
  const edge=z+d/2;
  // A restrained striped valance below a solid, full-depth canopy.
  box(M.canopy,f.cx,y-.09,edge-.018,w,.05,.024);
  const n=Math.floor(w/.34);
  for(let i=0;i<n;i+=2) label(M.trim,[0,0,256,256],f.cx-w/2+(i+.5)*w/n,y-.09,edge-.002,w/n*.42,.043);
  if(B) {
    for(const s of [-1,1]) box(M.post,f.cx+s*(w/2-.1),1.075,edge-.1,.1,2.15,.1);
    // Disjoint top faces retain the original corner return without coplanar overlap.
    box(M.canopy,f.right+.2,y,f.cz-.075,.65,.13,f.bd+.1);
    box(M.canopy,f.right+.375,y,f.front+.05,.3,.13,.15);
  }
  const sy=B?2.705:2.545,sz=f.front+.395,bottom=y+.065,top=sy-.32;
  for(const s of [-1,1]) {
    box(M.dark,f.cx+s*.57,(bottom+top)/2,sz-.012,.035,top-bottom,.035);
    box(M.dark,f.cx+s*.57,top,f.front+.2,.035,.035,.4);
  }
  roundedBox(M.door,f.cx,sy,sz,1.65,.75,.09,.018,soft);
  label(M.sign,[B?256:0,pet?128:0,256,128],f.cx,sy,sz+.052,1.57,.67,'+z',512,256);
}

function window(M,x,y,z,w,h,angle=0,scene=-1) {
  local(x,y,z,angle,()=>{
    box(M.glass,0,0,.05,w-.13,h-.13,.024);
    for(const s of [-1,1]) {
      box(M.trim,s*(w/2-.0325),0,.048,.065,h,.075);
      box(M.trim,0,s*(h/2-.0325),.048,w-.13,.065,.075);
    }
    if(scene>=0) label(M.rooms,[scene%2*128,Math.floor(scene/2)*128,128,128],0,0,.068,w-.145,h-.145);
    else {
      for(const s of [-1,1]) box(M.curtain,s*(w/2-.12),.02,.072,.065,h-.18,.012);
      box(M.pot,w*.22,-h/2+.12,.076,.13,.13,.025);
      leaf(M.leaf,w*.22,-h/2+.24,.08,.095,.105,.012);
    }
    box(M.trim,0,0,.104,.035,h-.13,.024);
    box(M.trim,0,-.0475,.104,w-.13,.035,.024);
    box(M.trim,0,-h/2-.005,.108,w+.09,.07,.19);
  });
}

function entrance(M,f,row,pet) {
  const {x,z,nx,nz}=row.entrance;
  if(nx!==0||nz!==1) throw Error('C12 entrance must face +z');
  const bottom=.18,top=f.B?2.07:1.9,height=top-bottom,depth=z-f.front;
  // Returned jambs join the facade to the catalog's own door interaction point.
  for(const s of [-1,1]) {
    box(M.wall,x+s*.425,bottom+height/2,f.front+depth/2,.07,height,depth);
    box(M.trim,x+s*.425,bottom+height/2,z-.01,.07,height,.08);
  }
  box(M.trim,x,top-.035,f.front+depth/2,.92,.07,depth+.06);
  box(M.door,x,bottom+(height-.09)/2,z-.03,.78,height-.09,.06);
  for(const s of [-1,1]) {
    box(M.glass,x+s*.18,bottom+height*.66,z+.009,.23,height*.34,.018);
    box(M.brass,x+s*.285,bottom+height/2,z+.02,.016,height-.28,.016);
  }
  box(M.brass,x+.285,.98,z+.049,.03,.23,.027);
  for(const yy of [.88,1.08]) box(M.brass,x+.285,yy,z+.03,.03,.018,.05);
  box(M.stone,x,.04,z-.01,1.01,.08,.42);
  box(M.trim,x,.115,z-.06,.93,.07,.29);
  box(M.dark,x,.155,z-.015,.66,.012,.17);
  box(M.trim,x,.171,z-.025,.8,.018,.09);
  label(M.labels,[0,65,256,32],x-.055,.63,z+.007,.46,.08);
  const lx=x+.58;
  box(M.dark,lx,1.64,f.front+.06,.14,.2,.12);
  box(M.lamp,lx,1.63,f.front+.128,.1,.12,.016);
  box(M.dark,lx,1.755,f.front+.08,.19,.03,.17);
  box(M.door,x-.59,1.71,f.front+.02,.31,.12,.04);
  label(M.labels,[f.B?128:0,pet?32:0,128,32],x-.59,1.71,f.front+.046,.29,.095);
}

function rearDoor(M,f) {
  local(f.backDoor,0,f.back,180,()=>{
    box(M.door,0,.905,.1,.65,1.45,.06);
    for(const s of [-1,1]) box(M.trim,s*.37,.965,.035,.08,1.57,.1);
    box(M.trim,0,1.71,.035,.82,.08,.1);
    for(const s of [-1,0,1]) box(M.brass,s*.2,.905,.143,.016,1.25,.012);
    box(M.brass,.2,.94,.172,.03,.16,.04);
    box(M.stone,0,.045,.12,.89,.09,.24); box(M.trim,0,.135,.07,.77,.09,.14);
    label(M.labels,[0,98,256,30],0,1.92,.009,.6,.13);
    box(M.dark,-.56,1.65,.055,.16,.22,.11); box(M.lamp,-.56,1.65,.118,.11,.14,.016);
  });
}

function plant(M,x,z,scale=1,floor=0,flowers=false) {
  cylinder(M.pot,x,floor+.12*scale,z,.13*scale,.24*scale,{seg:8,res:8});
  cylinder(M.pot,x,floor+.235*scale,z,.147*scale,.035*scale,{seg:8,res:8});
  cylinder(M.soil,x,floor+.256*scale,z,.12*scale,.009,{seg:8,res:8});
  box(M.wood,x,floor+.38*scale,z,.025,.25*scale,.025);
  for(let i=0;i<3;i++) {
    const a=i*2.4,yy=floor+(.41+i*.06)*scale;
    leaf(i%2?M.leafLight:M.leaf,x+Math.cos(a)*.065*scale,yy,z+Math.sin(a)*.05*scale,.13*scale,.135*scale,.11*scale);
    if(flowers&&i===2) cylinder(M.flower,x+Math.cos(a)*.065*scale,yy+.12*scale,z+Math.sin(a)*.05*scale,.055*scale,.035,{seg:6,res:8});
  }
}

function bench(M,x,z,w) {
  for(const s of [-1,1]) {
    box(M.dark,x+s*w*.36,.195,z,.055,.39,.29);
    box(M.dark,x+s*w*.36,.56,z-.115,.035,.43,.035);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.415,z-.1+i*.095,w,.05,.08);
  for(let i=0;i<2;i++) box(M.wood,x,.6+i*.1,z-.115,w,.075,.035);
}

function shopLife(M,f,pet) {
  const z=f.front+.5,xx=f.wx[0];
  // The original three terracotta pots remain clustered at the left display.
  for(let i=0;i<3;i++) plant(M,xx-.32+i*.32,z+(i===1?.04:0),.96+i*.065,0,!pet);
  bench(M,f.wx[1],f.front+.43,Math.min(1.08,f.ww*.82));
  // Wall-mounted wood notice and a compact speciality display at the right side.
  box(M.wood,f.left-.026,1.3,f.cz+.2,.052,.58,.53);
  label(M.labels,[pet?128:0,128,128,64],f.left-.058,1.3,f.cz+.2,.46,.43,'-x');
  if(pet) {
    const bx=f.right-.16,bz=f.front+.65;
    roundedBox(M.bowl,bx,.08,bz,.24,.16,.24,.035,soft);
    cylinder(M.dark,bx,.165,bz,.083,.012,{seg:10,res:8});
  } else {
    const bx=f.right-.32,bz=f.front+.58;
    cylinder(M.door,bx,.18,bz,.12,.31,{seg:8,res:8});
    box(M.door,bx+.13,.24,bz,.22,.04,.05);
    transform(box(M.door,bx+.23,.29,bz,.035,.14,.05),{rotZ:-22,about:[bx+.23,.29,bz]});
    // Carry handle is attached to the can at both ends.
    for(const s of [-1,1]) box(M.brass,bx+s*.075,.39,bz,.023,.16,.025);
    box(M.brass,bx,.47,bz,.17,.025,.025);
  }
  // A shallow product rack fits the measured gap between the two side windows.
  local(f.right+.012,0,f.cz-.025,90,()=>{
    box(M.wood,0,1.02,.025,.43,.87,.05);
    for(const yy of [.615,1.425]) box(M.post,0,yy,.057,.45,.04,.025);
    if(pet) {
      label(M.labels,[128,224,128,32],0,1.32,.074,.37,.12);
      for(let j=0;j<2;j++) {
        const xx=(j-.5)*.21,mat=j?M.bowl:M.flower;
        box(M.dark,xx,1.18,.085,.035,.035,.07);
        for(const s of [-1,1]) box(mat,xx+s*.033,.97,.121,.016,.39,.018);
        cylinder(mat,xx,.77,.121,.042,.023,{axis:'z',seg:8,res:8});
        box(M.brass,xx,.74,.137,.02,.06,.014);
      }
    } else {
      // Distinct rake and trowel heads share stout timber handles.
      for(const xx of [-.105,.105]) box(M.post,xx,1.01,.091,.025,.61,.028);
      box(M.steel,-.105,1.32,.101,.17,.026,.035);
      for(let i=-2;i<=2;i++) box(M.steel,-.105+i*.035,1.27,.112,.015,.09,.027);
      roundedBox(M.steel,.105,.72,.102,.095,.18,.028,.012,soft);
      box(M.brass,.105,1.32,.101,.095,.025,.03);
      for(const s of [-1,1]) box(M.brass,.105+s*.037,1.27,.101,.02,.1,.03);
    }
  });
  if(f.B) for(let j=0;j<2;j++) {
    const x=f.wx[j],y=3.04,zz=f.front+.15,w=Math.min(.7,f.ww*.54);
    for(const s of [-1,1]) box(M.dark,x+s*w*.32,y-.03,f.front+.08,.03,.14,.16);
    box(M.pot,x,y+.02,zz,w,.15,.21); box(M.soil,x,y+.1,zz,w-.04,.012,.17);
    for(let i=-1;i<=1;i++) {
      leaf(M.leaf,x+i*w*.29,y+.18,zz,.09,.09,.07);
      cylinder(j?M.lilac:M.flower,x+i*w*.29,y+.27,zz,.037,.035,{seg:6,res:8});
    }
  }
}

function utilities(M,f) {
  const top=f.B?4.13:2.63,y=f.B?2.78:1.89,x=f.cx+f.bw*.16,z=f.back;
  for(const s of [-1,1]) {
    box(M.dark,x+s*.28,y-.255,z-.1,.035,.035,.2);
    box(M.dark,x+s*.28,y-.17,z-.025,.035,.18,.05);
  }
  roundedBox(M.trim,x,y,z-.105,.79,.47,.18,.025,soft);
  cylinder(M.dark,x-.15,y,z-.205,.155,.018,{axis:'z',seg:12,res:8});
  cylinder(M.steel,x-.15,y,z-.22,.055,.012,{axis:'z',seg:8,res:8});
  for(let i=-2;i<=2;i++) box(M.steel,x-.15,y+i*.05,z-.23,.26,.012,.012);
  for(let i=0;i<5;i++) box(M.pipe,x+.22,y-.13+i*.064,z-.202,.17,.015,.012);
  box(M.trim,x+.45,y-.28,z-.03,.04,.54,.06);
  box(M.pipe,f.cx,top-.055,z-.05,f.bw,.07,.09);
  for(const px of [f.left+.12,f.right-.12]) {
    cylinder(M.pipe,px,(top+.12)/2,z-.075,.033,top-.12,{seg:8,res:8});
    for(let yy=.4;yy<top;yy+=1.1) box(M.dark,px,yy,z-.04,.085,.035,.08);
    box(M.pipe,px,.115,z-.11,.066,.07,.14);
  }
  for(let i=0;i<2;i++) {
    const bx=f.right-.4-i*.38,bz=z-.13;
    roundedBox(i?M.leafLight:M.door,bx,.23,bz,.29,.46,.19,.02,soft);
    box(M.dark,bx,.475,bz,.32,.04,.21);
    label(M.labels,[i*128,194,128,30],bx,.3,bz-.103,.21,.08,'-z');
  }
}

export default async function make(row) {
  const B=row.h>4,pet=row.short.includes('-07-'),f=form(row,B),materials=[],M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall',B?[.96,.885,.7,1]:[.94,.86,.68,1]);
  add('trim',[.9473,.8714,.7084,1]); add('stone',[.5776,.521,.4125,1]);
  add('roof',[.12214,.17789,.20156,1]); add('glass',[.346704,.62396,.55834,1]);
  add('canopy',B?[.48515,.15896,.08866,1]:[.28315,.36625,.18116,1]);
  add('post',[.6172,.402,.1651,1]); add('brass',[.65837,.43966,.14703,1]);
  add('door',pet?(B?[.08,.145,.24,1]:[.09,.245,.235,1]):(B?[.10,.225,.125,1]:[.13843,.26225,.22697,1]));
  add('wood',[1,1,1,1],{texture:3}); add('skirt',[1,1,1,1],{texture:4});
  add('sign',[1,1,1,1],{texture:0}); add('labels',[1,1,1,1],{texture:1});
  add('rooms',[1,1,1,1],{texture:2});
  add('dark',rgba(P.charcoal,.34)); add('steel',rgba(P.steel,.48)); add('pipe',rgba(P.teal,.48));
  add('pot',rgba(P.clay,.72)); add('soil',rgba(WOODS.walnut.base,.24));
  add('leaf',[.231,.314,.109,1]); add('leafLight',[.28315,.36625,.18116,1]);
  add('curtain',rgba(B?P.lilac:P.peach)); add('lamp',rgba(P.butter));
  add('flower',rgba(B?P.blush:P.butter,.9)); add('lilac',rgba(P.lilac,.8)); add('bowl',rgba(B?P.lilac:P.peach,.7));
  box(M.stone,f.cx,.09,f.cz,f.bw+.15,.18,f.bd+.15);
  const top=B?4.13:2.63;
  box(M.wall,f.cx,(top+.18)/2,f.cz,f.bw,top-.18,f.bd);
  // Only the original low skirt has masonry texture; painted walls and roofs are flat.
  box(M.skirt,f.cx,.285,f.cz,f.bw+.012,.21,f.bd+.012,{uv:1.4});
  if(B) terrace(M,f,row.h); else hipRoof(M,f,row.h);
  canopy(M,f,pet);
  f.wx.forEach((x,i)=>window(M,x,1.155,f.front+.012,f.ww,1.21,0,(pet?2:0)+i));
  for(const z of f.sideZ) window(M,f.right+.012,1.14,z,.78,.98,90);
  if(B) for(const x of [f.wx[0],f.cx,f.wx[1]]) window(M,x,3.555,f.front+.012,.2*f.bw+.13,.75);
  entrance(M,f,row,pet); rearDoor(M,f); shopLife(M,f,pet); utilities(M,f);

  // Check every exported vertex, including decals that kit.sizeCheck deliberately omits.
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of allParts()) for(let i=0;i<p.positions.length;i+=3) for(let k=0;k<3;k++) {
    min[k]=Math.min(min[k],p.positions[i+k]); max[k]=Math.max(max[k],p.positions[i+k]);
  }
  const target=[row.w,row.h,row.d];
  for(let k=0;k<3;k++) if(Math.abs(max[k]-min[k]-target[k])>1e-6) throw Error(`C12 exact bounds ${k}: ${min[k]} .. ${max[k]} expected ${target[k]}`);
  if(Math.abs(min[1])>1e-7||Math.abs(min[0]+max[0])>1e-6||Math.abs(min[2]+max[2])>1e-6) throw Error('C12 must stand on y=0 and be centered');
  // The first comparison showed the default .55 bake darkening the cream and slate.
  return {materials,textures:await bundleTextures(),bake:{strength:.15}};
}
