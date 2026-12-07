import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld242-art.mjs';

// Measurements retain the original cct-t03 station shells, roofs, canopy spans,
// 10 cm canopy posts, 6.5 cm window borders and the seven-step raised approach.
function form(row, bridge, B) {
  const cx = B ? .075 : 0;
  const bw = row.w - (B ? 1.15 : 1);
  const bd = row.d - (bridge ? (B ? 3.9625 : 3.7625) : (B ? 2.55 : 2.35));
  const front = row.d / 2 - (bridge ? 3.4625 : 2.05);
  const floor = bridge ? 1.25 : .18, eave = floor + (B ? 2.95 : 2.6);
  return { cx, bw, bd, front, back: front - bd, cz: front - bd / 2,
    floor, eave, canopy: floor + 2.2, ridge: eave + (B ? .9 : .45),
    left: cx - bw / 2, right: cx + bw / 2, bridge, B };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]);
  const v = vertices[2].map((n, k) => n - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(x => x / len), indices = [];
  const major = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = major === 1 ? [0, 2] : major === 0 ? [2, 1] : [0, 1];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0,1,2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0,1,2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function atlas(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function hip(M, x, z, w, d, eave, top) {
  const xl = x - w / 2, xr = x + w / 2, back = z - d / 2, front = z + d / 2;
  const l = [x - w / 4, top, z], r = [x + w / 4, top, z];
  face(M.roof, [[xl,eave,front], [xr,eave,front], r, l]);
  face(M.roof, [[xr,eave,back], [xl,eave,back], l, r]);
  face(M.roof, [[xl,eave,back], [xl,eave,front], l]);
  face(M.roof, [[xr,eave,front], [xr,eave,back], r]);
  for (const s of [-1, 1]) {
    box(M.roof, x, eave, z + s * d / 2, w, .12, .1);
    box(M.roof, x + s * w / 2, eave, z, .1, .12, d);
  }
}

function roofs(M, f) {
  const { cx:x, cz:z, bw, bd, eave:e, ridge:r, B } = f, w = bw + .5, d = bd + .5;
  if (!B) {
    hip(M, x, z, w, d, e, r);
    box(M.roof, x, r - .012, z, w / 2, .024, .055);
  }
  else {
    // The expanded original is a true low gable, including its dark triangular ends.
    const l = x - w / 2, rr = x + w / 2, b = z - d / 2, fr = z + d / 2;
    face(M.roof, [[l,e,fr], [rr,e,fr], [rr,r,z], [l,r,z]]);
    face(M.roof, [[rr,e,b], [l,e,b], [l,r,z], [rr,r,z]]);
    face(M.roof, [[l,e-.1,b], [l,e-.1,fr], [l,e,fr], [l,r,z], [l,e,b]]);
    face(M.roof, [[rr,e-.1,fr], [rr,e-.1,b], [rr,e,b], [rr,r,z], [rr,e,fr]]);
    for (const s of [-1, 1]) box(M.roof, x, e - .05, z + s * d / 2, w, .12, .09);
    cylinder(M.roof, x, r + .025, z, .05, w, { axis:'x', seg:6, res:20 });
    const angle = Math.atan2(r-e,d/2)*180/Math.PI;
    for (let i=1;i<12;i++) for(const s of [-1,1]) {
      const seam=box(M.roofSeam,0,0,0,.017,.012,Math.hypot(d/2,r-e));
      transform(seam,{rotX:s*angle,move:[x-w/2+i*w/12,(e+r)/2+.008,z+s*d/4]});
    }
  }
  if (B) {
    const tx = x - .30 * bw, tz = z + .2;
    box(M.stone, tx, 3.82, tz, 1.3, .16, 1.3);
    box(M.wall, tx, 4.575, tz, 1.15, 1.35, 1.15);
    hip(M, tx, tz, 1.65, 1.65, 5.25, 5.95);
    for (const facing of ['+z', '-z']) {
      const s = facing === '+z' ? 1 : -1;
      cylinder(M.brass, tx, 4.6, tz + s * .59, .365, .035, { axis:'z', seg:16, res:10 });
      atlas(M.art, tx, 4.6, tz + s * .611, .70, .70, facing, [64,128,64,64]);
    }
    box(M.trim, tx, 5.19, tz, 1.22, .1, 1.22);
  } else {
    // Keep the low wide original vent, including the 08-A model's 4 m top.
    const vz = z - .4;
    if (!f.bridge) box(M.roof, x, 3.34, vz, .65, .42, .42);
    box(M.trim, x, 3.75, vz, .9, .5, .585);
    for (let i = 0; i < 4; i++) box(M.roof, x, 3.59 + i * .085, vz + .299, .72, .037, .016);
  }
}

function window(M, x, y, z, w, h, facing = '+z', display = 0) {
  const at = allParts().length;
  // Clean, flat opaque green glass, in the original colour. Frame and glass planes differ.
  box(M.glass, 0, 0, .073, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .102, .035, h - .13, .024);
  if (h > .7) {
    box(M.trim, 0, -.03, .102, w - .13, .035, .024);
    // Recessed curtain edges and interior silhouettes sit behind the proud mullions.
    box(M.curtain, -w / 2 + .115, .05, .09, .07, h - .2, .008);
    box(M.curtain, w / 2 - .115, .05, .09, .07, h - .2, .008);
    if (display % 2) {
      box(M.wood, .1, -h / 2 + .26, .092, w * .55, .035, .012);
      for (let i = 0; i < 3; i++) box(i % 2 ? M.brass : M.door, -.17 + i * .16, -h / 2 + .39, .092, .10, .22 + i * .03, .012);
    } else {
      box(M.pot, w * .23, -h / 2 + .17, .093, .15, .17, .012);
      for (const s of [-1,1]) {
        const leaf = box(M.leaf, w * .23 + s * .035, -h / 2 + .31, .093, .095, .14, .012);
        transform(leaf, { rotZ:s * 30, about:[w * .23, -h / 2 + .23, .093] });
      }
    }
  }
  box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  const rotY = facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  for (const p of allParts().slice(at)) transform(p, {rotY, move:[x, y, z]});
}

function door(M, f, x, z, back = false) {
  const floor = f.floor, h = back ? 1.92 : 1.77, w = back ? .92 : 1.11;
  const at = allParts().length;
  for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .04), floor + h / 2, .05, .08, h, .08);
  box(M.trim, 0, floor + h - .04, .05, w - .16, .08, .08);
  box(M.door, 0, floor + (h - .12) / 2, .095, w - .16, h - .12, .06);
  if (!back) {
    for (const s of [-1,1]) {
      box(M.glass, s * .213, floor + h * .62, .134, .32, .68, .012);
      box(M.brass, s * .3, floor + .79, .16, .022, .25, .035);
    }
    box(M.brass, 0, floor + .48, .134, .025, .80, .014);
    box(M.brass, 0, floor + .79, .153, .76, .025, .027);
    atlas(M.art, 0, floor + .31, .133, .39, .10, '+z', [64,192,64,32]);
  } else {
    box(M.brass, -.26, floor + .93, .14, .03, .19, .04);
    for (let i=0;i<4;i++) box(M.trim, 0, floor + .30 + i * .065, .132, .48, .025, .012);
  }
  box(M.stone, 0, floor - .035, .13, w + .12, .07, .27);
  const rotY = back ? 180 : 0;
  for (const p of allParts().slice(at)) transform(p, {rotY,move:[x,0,z]});
}

function lamp(M, x, y, z, facing = '+z') {
  const at = allParts().length;
  box(M.dark, 0, 0, .035, .14, .24, .07);
  box(M.lamp, 0, -.005, .104, .11, .17, .07);
  box(M.dark, 0, .10, .10, .20, .035, .20);
  for (const p of allParts().slice(at)) transform(p, {rotY:facing === '-z' ? 180 : 0, move:[x,y,z]});
}

function bar(mat, a, b, thickness = .04) {
  const [dx,dy,dz] = b.map((v,k) => v-a[k]), len = Math.hypot(dx,dy,dz);
  const p = box(mat, 0, 0, 0, thickness, len, thickness);
  const horizontal = Math.hypot(dx,dz);
  transform(p,{rotX:Math.atan2(horizontal,dy)*180/Math.PI,rotY:0});
  // The stair rails run in z; the x-aligned pieces use simple boxes elsewhere.
  if (dz < 0) transform(p,{rotY:180});
  transform(p,{move:a.map((v,k)=>(v+b[k])/2)});
}

function approach(M, f, row) {
  const x = row.entrance.x, z = row.d / 2;
  if (f.bridge) {
    for (let i=0;i<7;i++) {
      const h = (i+1) * f.floor/7 + .015, stepz = z - .1025 - i * .18;
      box(M.stone, x, h / 2, stepz, 1.1, h, .205);
      box(M.trim, x, h + .002, stepz + .064, 1.06, .008, .055);
    }
    const end = z - 1.18, begin = f.front + .04;
    box(M.stone, x, f.floor - .08, (begin+end)/2, 1.28, .16, end-begin);
    for (const s of [-1,1]) {
      const xx=x+s*.66;
      for (const zz of [begin+.16,end-.12]) box(M.dark,xx,f.floor/2,zz,.06,f.floor,.06);
      for (const zz of [begin+.18,end-.10]) box(M.brass,xx,f.floor+.43,zz,.04,.86,.04);
      box(M.brass,xx,f.floor+.85,(begin+end)/2,.04,.04,end-begin);
      box(M.brass,xx,f.floor+.44,(begin+end)/2,.028,.028,end-begin);
      const a=[xx,.88,z-.12], b=[xx,f.floor+.85,z-1.23];
      bar(M.brass,a,b,.04);
      for (const [yy,zz] of [[.10,z-.12],[.66,z-.66],[1.25,z-1.23]]) box(M.brass,xx,yy+.41,zz,.04,.82,.04);
    }
  } else {
    box(M.stone,x,.04,f.front+.18,.96,.08,.30);
    box(M.trim,x,.11,f.front+.30,.96,.06,.30);
    box(M.dark,x,.149,f.front+.31,.65,.012,.19);
    // A narrow entrance strip sits on the ground under the existing canopy, not a plaza.
    box(M.stone,x,.015,(f.front+.46+z)/2,1.04,.03,z-f.front-.46);
    for (let i=0;i<3;i++) box(M.brass,x+(i-1)*.11,.033,z-.27,.045,.006,.38);
  }
}

function plant(M,x,z,size=1,floor=0) {
  cylinder(M.pot,x,floor+.16*size,z,.17*size,.32*size,{seg:8,res:10});
  cylinder(M.brass,x,floor+.31*size,z,.18*size,.04*size,{seg:8,res:10});
  box(M.wood,x,floor+.49*size,z,.025,.38*size,.025);
  for(let i=0;i<5;i++) {
    const a=i*2.4, xx=x+Math.cos(a)*.09*size, zz=z+Math.sin(a)*.09*size;
    const p=roundedBox(i%2?M.leaf:M.leafLight,xx,floor+(.45+i%3*.10)*size,zz,.26*size,.16*size,.16*size,.035*size,{seg:1,res:10});
    transform(p,{rotY:i*59,about:[xx,floor+(.45+i%3*.10)*size,zz]});
  }
}

function bench(M,x,z,w=1.65) {
  for(const s of [-1,1]) {
    box(M.dark,x+s*w*.36,.22,z,.065,.44,.39);
    box(M.dark,x+s*w*.36,.58,z-.15,.045,.57,.045);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.46,z-.13+i*.13,w,.055,.105,{uv:1});
  for(let i=0;i<2;i++) box(M.wood,x,.67+i*.12,z-.17,w,.085,.04,{uv:1});
}

function boards(M,f) {
  const x=f.cx, z=f.front, yy=f.floor;
  // Main sign remains standing behind the canopy, just clear of the original roof edge.
  for(const s of [-1,1]) box(M.brass,x+s*.85,f.canopy+.17,z+.355,.04,.21,.04);
  box(M.door,x,f.canopy+.32,z+.355,2.34,.38,.08);
  atlas(M.sign,x,f.canopy+.32,z+.401,2.28,.34,'+z',[0,(f.bridge?0:2)*64+(f.B?64:0),256,64]);
  // Thin fascia plaque is attached to the full-depth original canopy.
  atlas(M.art,x,f.canopy+.063,z+2.049,.92,.115,'+z',[0,224,128,32]);
  atlas(M.art,x-.73,yy+1.38,z+.012,.30,.30,'+z',f.B?[0,192,64,32]:[0,128,64,64]);
  lamp(M,x+.76,yy+1.39,z);
  for(const s of [-1,1]) {
    const bx=x+s*(f.bw*.28), zz=z+.13;
    box(M.dark,bx,yy+.42,zz,.68,.83,.10);
    atlas(M.art,bx,yy+.42,zz+.057,.60,.75,'+z',s<0?[0,0,128,128]:[128,0,128,128]);
  }
  const clockx=x-1.18, clockz=z+1.50, clocky=f.canopy-.32;
  box(M.brass,clockx,f.canopy-.095,clockz,.04,.19,.04);
  roundedBox(M.brass,clockx,clocky,clockz,.44,.44,.08,.025,{seg:1,res:10});
  atlas(M.art,clockx,clocky,clockz+.046,.39,.39,'+z',[64,128,64,64]);
  atlas(M.art,clockx,clocky,clockz-.046,.39,.39,'-z',[64,128,64,64]);
  if(f.B) {
    // B adds a freestanding ticket machine, grounded under the original canopy.
    const kx=x-f.bw*.25,kz=z+.68;
    box(M.dark,kx,.045,kz,.50,.09,.40);
    roundedBox(M.door,kx,.65,kz,.44,1.14,.31,.025,{seg:1,res:10});
    atlas(M.art,kx,1.10,kz+.162,.36,.09,'+z',[128,192,128,32]);
    box(M.trim,kx,.84,kz+.165,.32,.29,.02);
    box(M.glass,kx,.84,kz+.18,.26,.23,.012);
    for(let i=0;i<3;i++) box(M.brass,kx-.075+i*.075,.64,kz+.17,.043,.038,.018);
    box(M.dark,kx,.40,kz+.169,.27,.07,.022);
    box(M.brass,kx+.11,.53,kz+.17,.056,.025,.018);
  }
}

function utilities(M,f) {
  const acx=f.left+1.20, y=f.floor+1.30, z=f.back;
  for(const s of [-1,1]) box(M.dark,acx+s*.31,y-.29,z-.13,.05,.06,.26);
  roundedBox(M.trim,acx,y,z-.14,.89,.54,.26,.025,{seg:1,res:10});
  cylinder(M.dark,acx-.17,y,z-.279,.19,.012,{axis:'z',seg:12,res:10});
  cylinder(M.steel,acx-.17,y,z-.288,.12,.012,{axis:'z',seg:10,res:10});
  for(let i=0;i<5;i++) box(M.trim,acx-.17,y-.14+i*.07,z-.292,.32,.018,.008);
  for(let i=0;i<4;i++) box(M.dark,acx+.26,y-.12+i*.08,z-.279,.17,.023,.012);
  box(M.trim,acx+.43,y-.38,z-.045,.04,.6,.09);
  for(const x of [f.left+.20,f.right-.20]) {
    const top=f.eave-.02;
    cylinder(M.pipe,x,(top+.15)/2,z-.07,.035,top-.15,{seg:8,res:10});
    for(let yy=.40;yy<top;yy+=1.10) box(M.dark,x,yy,z-.035,.10,.04,.07);
    cylinder(M.pipe,x,.15,z-.09,.035,.11,{axis:'z',seg:8,res:10});
  }
  const dx=f.cx+.3;
  door(M,f,dx,z,true);
  atlas(M.art,dx,f.floor+2.10,z-.008,.69,.17,'-z',[128,160,128,32]);
  lamp(M,dx-.72,f.floor+1.55,z,'-z');
  if(f.bridge) {
    // A compact service stair descends along the rear wall, inside the roof overhang.
    for(let i=0;i<7;i++) {
      const h=(7-i)*f.floor/7;
      box(M.stone,dx+.59+i*.18,h/2,z-.16,.20,h,.22);
    }
  } else box(M.stone,dx,.045,z-.16,1.10,.09,.25);
  for(let i=0;i<2;i++) {
    const x=f.right-1.28+i*.41;
    roundedBox(i?M.door:M.canopy,x,.245,z-.145,.33,.49,.25,.025,{seg:1,res:10});
    box(M.dark,x,.505,z-.145,.35,.045,.27);
    box(M.trim,x,.29,z-.277,.13,.07,.012);
  }
  window(M,f.cx+f.bw*.29,f.floor+1.49,z,1.18,.81,'-z',1);
  window(M,f.right,f.floor+1.49,f.cz-.4,1.25,.90,'+x',0);
}

export async function makeStation(row, bridge) {
  const B=/-b-v\d+$/.test(row.short), f=form(row,bridge,B), materials=[], M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall',B?[.9,.81,.62,1]:[.91,.84,.66,1]);
  add('trim',[.9473,.8714,.7084,1]); add('stone',[.5776,.521,.4125,1]);
  add('roof',[.1221,.1779,.2016,1]);
  add('roofSeam',[.14,.20,.22,1]);
  add('glass',[.3467,.624,.5583,1]);
  add('door',B?[.075,.17,.245,1]:[.1384,.2623,.227,1]);
  add('canopy',B?[.25,.375,.155,1]:[.2831,.3663,.1812,1]);
  add('posts',[.6172,.402,.1651,1]); add('brass',[.6584,.4397,.147,1]);
  add('dark',[.11,.16,.16,1]); add('steel',[.35,.39,.37,1]);
  add('pipe',[.32,.36,.30,1]); add('lamp',[1,.85,.47,1]);
  add('curtain',[.78,.67,.43,1]); add('pot',[.57,.25,.12,1]);
  add('leaf',[.13,.31,.11,1]); add('leafLight',[.32,.46,.12,1]);
  add('wood',[.72,.50,.27,1],{texture:2});
  add('brick',[.64,.51,.31,1],{texture:3});
  add('sign',[1,1,1,1],{texture:0}); add('art',[1,1,1,1],{texture:1});
  const textures=await bundleTextures();

  box(M.stone,f.cx,f.floor-.08,f.cz,f.bw+.15,.16,f.bd+.15);
  box(M.wall,f.cx,(f.floor+f.eave)/2,f.cz,f.bw,f.eave-f.floor,f.bd);
  // Restrained masonry only on the bottom course; large walls remain perfectly flat.
  for(const s of [-1,1]) box(M.brick,f.cx,f.floor+.16,f.cz+s*(f.bd/2+.009),f.bw,.30,.018,{uv:2});
  for(const s of [-1,1]) box(M.trim,f.cx+s*(f.bw/2-.07),f.floor+1.28,f.front+.022,.14,2.56,.044);
  if(bridge) for(const sx of [-1,1]) for(const sz of [-1,1]) {
    box(M.stone,f.cx+sx*f.bw*.4,f.floor/2,f.cz+sz*f.bd*.35,.23,f.floor,.23);
  }
  const ww=f.bw*.115+.13;
  for(const k of [-2,-1,1,2]) window(M,f.cx+k*f.bw*.185,f.floor+1.29,f.front,ww,1.48,'+z',Math.abs(k)+(B?1:0));
  window(M,f.cx,f.floor+1.91,f.front,1.11,.30,'+z');
  door(M,f,row.entrance.x,f.front);
  roofs(M,f);

  // Full-width SOLID green canopy, 2 m deep, at the original level and on its original posts.
  // 8 mm inward offset reserves the catalog boundary for the front-facing plaque.
  box(M.canopy,B?f.cx:0,f.canopy+.065,f.front+1.042,row.w-(B?.15:0),.13,2);
  for(const s of [-1,1]) {
    const x=f.cx+s*(f.bw/2+.4), z=f.front+1.9;
    box(M.posts,x,f.canopy/2,z,.10,f.canopy,.10);
    box(M.brass,x,.10,z,.12,.20,.12);
    box(M.posts,x,f.canopy-.22,z-.13,.10,.09,.32);
  }
  if(B) {
    box(M.canopy,-row.w/2+.55,f.canopy+.065,(f.back-.5+f.front+.5)/2,1.1,.13,f.bd+1);
    for(const x of [-row.w/2+.10,-row.w/2+1.0]) box(M.posts,x,f.canopy/2,f.front+.4,.1,f.canopy,.1);
    box(M.posts,-row.w/2+.10,f.canopy/2,f.back-.36,.1,f.canopy,.1);
  }
  boards(M,f);
  approach(M,f,row);
  bench(M,f.cx+f.bw*.28,f.front+1.06,B?1.95:1.65);
  plant(M,f.cx-f.bw*.36,f.front+1.25,B?1.12:1);
  plant(M,f.cx+f.bw*.41,f.front+.58,.75);
  utilities(M,f);
  // Two simple downlights touch the underside of the canopy.
  for(const s of [-1,1]) box(M.lamp,f.cx+s*1.9,f.canopy-.018,f.front+1.0,.32,.036,.12);
  return {materials,textures,bake:{strength:.15}};
}
