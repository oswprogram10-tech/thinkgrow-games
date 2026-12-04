import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, labelTexture, woodTexture } from '../../style.mjs';

// Both centre types retain the measured podium, curtain-wall tower, canopy,
// five 55 mm front mullions, and (B only) offset tower and hipped rooftop room.
const rgb = c => [...c.map(v => v / 255), 1];
const GLASS = [0.347, 0.624, 0.558, 1];

function hippedRoof(material, x, y, z, w, d, rise) {
  const a = [x - w / 2, y, z + d / 2], b = [x + w / 2, y, z + d / 2];
  const c = [x + w / 2, y, z - d / 2], e = [x - w / 2, y, z - d / 2];
  const l = [x - w / 4, y + rise, z], r = [x + w / 4, y + rise, z];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const tri of [[a,b,r],[a,r,l],[b,c,r],[c,e,l],[c,l,r],[e,a,l]]) {
    const u = tri[1].map((v,k) => v - tri[0][k]), v = tri[2].map((q,k) => q - tri[0][k]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const p of tri) { positions.push(...p); normals.push(...n.map(t => t / len)); uvs.push(p[0],p[2]); }
    indices.push(start,start+1,start+2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x-w/2,y,z-d/2], max: [x+w/2,y+rise,z+d/2] } });
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id), startup = /-07-/.test(row.short || row.id);
  const { w, d, h } = row, entrance = row.entrance;
  if (!entrance || entrance.nx !== 0 || entrance.nz !== 1) throw new Error('Expected original +z entrance');
  const ex = entrance.x, ez = entrance.z;
  const baseW = w - .5, baseD = d - 1.025, bz = -.2625;
  const front = bz + baseD / 2, back = bz - baseD / 2;
  const tw = baseW * (expanded ? .75 : .83), td = baseD * (expanded ? .8 : .86);
  const tx = expanded ? -baseW * .09 : 0, tz = -.4125;
  const levels = expanded ? 5 : 3, bottom = 2.62, top = bottom + levels * 1.45;
  const tf = tz + td/2, tb = tz - td/2, tl = tx - tw/2, tr = tx + tw/2;
  const canopyW = baseW * .6, canopyD = .85, canopyZ = d/2 - canopyD/2;
  const accent = startup ? (expanded ? P.lilac : P.teal) : (expanded ? P.clay : P.navy);
  const wall = startup ? (expanded ? P.butter : P.ivory) : (expanded ? P.peach : P.cream);
  const textures = [
    await labelTexture([{ text: startup ? '스타트업 지원센터' : '창업보육센터', size: 34, color: '#fffdf3' }],
      { width: 460, height: 70, paper: '#456b69', border: null, out: [512,80] }),
    await labelTexture([{ text: startup ? '아이디어 · 함께 성장' : '꿈을 키우는 창업 공간', size: 22, color: '#385c59' },
      { text: '09:00–18:00  ·  열린 상담실', size: 16, color: '#516563' }],
      { width: 300, height: 160, paper: '#f8f4e8', border: '#b2decd', out: [256,136] }),
    await labelTexture([{ text: startup ? '20-7' : '20-6', size: 32, color: '#fffdf3' }],
      { width: 160, height: 85, paper: '#456b69', border: '#f2ead6', radius: 3, out: [128,68] }),
    await woodTexture('oak', {size:128,marks:false}),
    await labelTexture([{ text: '상담 · 안내', size: 27, color: '#385c59' }],
      { width: 210, height: 80, paper: '#f8f4e8', border: '#b2decd', out: [192,72] }),
  ];
  const materials = [];
  const mat = (name,c,extra={}) => { materials.push({name,color:rgb(c),...extra}); return materials.length-1; };
  const m = {
    wall:mat('Flat painted podium',wall), trim:mat('Ivory original-section frames',P.ivory),
    accent:mat('Variant coloured canopy and accents',accent), stone:mat('Sandstone steps',P.sand),
    roof:mat('Original blue-grey roof membrane',P.charcoal,{color:[.122,.178,.202,1]}),
    canopy:mat('Original green entrance canopy',P.sage,{color:[.283,.366,.181,1]}),
    metal:mat('Matte grey fittings',P.warmGrey),
    dark:mat('Deep teal door and window recess',P.teal.map(v=>v*.58)),
    green:mat('Sage foliage',P.sage), mint:mat('Mint foliage and accessories',P.mint),
    clay:mat('Terracotta planters',P.clay), light:mat('Warm door and ceiling lamps',P.butter),
    wood:mat('Oak bench and interior desks',P.white,{texture:3}),
    sign:mat('Korean centre name',P.white,{texture:0}), info:mat('Visitor information',P.white,{texture:1}),
    number:mat('Korean street number',P.white,{texture:2}), welcome:mat('Door guidance',P.white,{texture:4}),
  };
  m.glass = materials.push({name:'Original clean mint curtain glazing',color:GLASS})-1;
  m.pane = materials.push({name:'Clean display-window pane',color:[...GLASS.slice(0,3),.22],alpha:'blend'})-1;
  const B = (material,x,y,z,a,b,c) => box(material,x,y,z,a,b,c);
  const C = (material,x,y,z,r,len,axis='y',seg=8) => cylinder(material,x,y,z,r,len,{axis,seg,res:20});
  const soft = (material,x,y,z,a,b,c,r=.035) => roundedBox(material,x,y,z,a,b,c,r,{seg:1,res:20});

  function rim(x,y,z,rw,rd,material=m.trim,height=.28) {
    B(material,x-rw/2+.05,y,z,.1,height,rd-.1);
    B(material,x+rw/2-.05,y,z,.1,height,rd-.1);
    B(material,x,y,z-rd/2+.05,rw-.1,height,.1);
    B(material,x,y,z+rd/2-.05,rw-.1,height,.1);
  }
  function pot(x,y,z,scale=1,flowers=false) {
    C(m.clay,x,y+.17*scale,z,.18*scale,.34*scale);
    C(m.stone,x,y+.33*scale,z,.195*scale,.06*scale);
    for (const [dx,dz,dy] of [[0,0,.63],[-.12,.03,.51],[.12,.02,.53],[0,-.1,.56]]) {
      C(m.green,x+dx*scale,y+dy*scale-.12*scale,z+dz*scale,.026*scale,.3*scale);
      soft(flowers&&dx ? m.light:m.mint,x+dx*scale,y+dy*scale,z+dz*scale,.22*scale,.24*scale,.18*scale,.05*scale);
    }
  }
  function lamp(x,y,z,face='+z') {
    const side=face==='-z'?-1:1;
    B(m.metal,x,y,z,.15,.27,.10);
    B(m.light,x,y,z+side*.061,.105,.19,.035);
    B(m.accent,x,y+.15,z+side*.035,.22,.045,.19);
  }
  function frontWindow(x,y,z,ww=1.1,hh=.75) {
    B(m.dark,x,y,z,ww+.12,hh+.12,.09);
    B(m.trim,x,y,z+.052,ww,hh,.035);
    // The shelf and objects sit physically behind a single translucent pane.
    B(m.wood,x,y-hh*.28,z+.085,ww-.10,.045,.08);
    for(let i=0;i<4;i++) B(i%2?m.accent:m.light,x-ww*.33+i*.11,y-hh*.12,z+.09,.075,.19+i%2*.045,.055);
    B(m.dark,x+ww*.24,y+.02,z+.10,.25,.17,.04);
    B(m.metal,x+ww*.24,y-.1,z+.095,.035,.12,.04);
    decal(m.pane,x,y,z+.145,ww-.065,hh-.065,'+z');
    for(const sx of [-1,1]) B(m.trim,x+sx*ww/2,y,z+.16,.055,hh+.09,.045);
    for(const sy of [-1,1]) B(m.trim,x,y+sy*hh/2,z+.16,ww+.055,.055,.045);
    B(m.trim,x,y,z+.166,.045,hh,.045);
    B(m.stone,x,y-hh/2-.05,z+.15,ww+.22,.075,.23);
  }

  // Original podium and exact footprint. Its roof, rather than added paving,
  // determines the catalog width and the rear extent.
  B(m.stone,0,.10,bz,baseW+.15,.16,baseD+.15);
  B(m.wall,0,1.33,bz,baseW,2.3,baseD);
  B(m.roof,0,2.52,bz,w-.1,.08,d-.625);
  rim(0,2.62,bz,w,d-.525);
  B(m.stone,tx,2.54,tz,tw+.15,.16,td+.15);
  B(m.glass,tx,(bottom+top)/2,tz,tw,top-bottom,td);
  B(m.roof,tx,top+.065,tz,tw+.4,.13,td+.4);
  rim(tx,top+.14,tz,tw+.5,td+.5);
  for(let level=1;level<=levels;level++) B(m.trim,tx,bottom+1.45*level+.04,tz,tw+.06,.08,td+.06);
  for(let col=0;col<5;col++) {
    const x=tx+(col-2)*(tw-.30)/4;
    // A small, wall-connected stand-off joins each original mullion to the glass.
    B(m.trim,x,(bottom+top)/2,tf+.023,.055,top-bottom,.046);
  }
  // Restrained side/rear frames repeat the same thin original section.
  for(const x of [tl-.022,tr+.022]) B(m.trim,x,(bottom+top)/2,tz,.045,top-bottom,.055);
  for(const x of [tx-tw*.25,tx+tw*.25]) B(m.trim,x,(bottom+top)/2,tb-.022,.055,top-bottom,.045);

  if(expanded) {
    const hx=tx-.3,hz=tz-.05,hw=tw*.58,hd=td*.65;
    B(m.stone,hx,10.02,hz,hw+.15,.16,hd+.15);
    B(m.wall,hx,10.7,hz,hw,1.2,hd);
    hippedRoof(m.roof,hx,11.3,hz,hw+.4,hd+.5,.7);
    rim(hx,11.3,hz,hw+.5,hd+.5,m.accent,.12);
    B(m.dark,hx+.25,10.59,hz+hd/2+.017,.62,.85,.035);
    B(m.trim,hx+.25,11.02,hz+hd/2+.04,.72,.07,.08);
    B(m.metal,hx+.47,10.59,hz+hd/2+.046,.04,.14,.04);
    for(let i=0;i<5;i++) B(m.metal,hx-.65,10.51+i*.09,hz+hd/2+.025,.45,.035,.045);
  }

  // Original projecting canopy; its front edge is the catalog +z extent.
  B(m.canopy,0,2.115,canopyZ,canopyW,.13,canopyD);
  for(let i=0;i<9;i++) B(m.trim,(i-4)*canopyW/9,2.184,canopyZ,canopyW/18,.008,canopyD-.02);
  B(m.dark,0,2.34,d/2-.045,canopyW,.32,.08);
  decal(m.sign,0,2.34,d/2-.003,canopyW-.10,.265,'+z');
  for(const x of [-canopyW*.4,canopyW*.4]) B(m.metal,x,2.035,front+.11,.06,.09,.36);

  // Centre the real door leaf exactly on the catalog entrance, facing +z.
  B(m.trim,ex,1.1,front+.085,1.18,1.96,.18);
  B(m.dark,ex,1.08,ez-.024,1.03,1.86,.048);
  for(const x of [ex-.49,ex,ex+.49]) B(m.trim,x,1.1,ez+.016,.045,1.86,.04);
  B(m.trim,ex,2.04,ez+.016,1.12,.07,.05);
  for(const x of [ex-.25,ex+.25]) {
    B(m.glass,x,1.25,ez+.009,.40,1.06,.012);
    B(m.accent,x,.43,ez+.015,.40,.37,.02);
  }
  for(const x of [ex-.075,ex+.075]) B(m.stone,x,1.09,ez+.058,.026,.32,.055);
  decal(m.welcome,ex,1.59,ez+.022,.72,.26,'+z');
  B(m.stone,ex,.04,ez+.11,1.28,.08,.36);
  B(m.stone,ex,.12,ez+.045,1.18,.08,.23);
  lamp(-.88,1.77,front+.06);
  B(m.accent,.91,1.76,front+.045,.36,.24,.09);
  decal(m.number,.91,1.76,front+.093,.32,.19,'+z');
  frontWindow(-baseW*.28,1.475,front+.07,1.1,.75);
  B(m.accent,baseW*.31,1.35,front+.045,.82,.75,.09);
  decal(m.info,baseW*.31,1.35,front+.094,.75,.65,'+z');
  B(m.accent,.94,.87,front+.08,.31,.43,.16);
  B(m.dark,.94,.99,front+.165,.23,.035,.012);

  // A bench, plant pots, and paired recycling bins all fit within the canopy
  // depth, leaving the entrance path and tower silhouette legible.
  const benchX=-baseW*.31,bzFront=front+.30;
  for(const x of [benchX-.43,benchX+.43]) B(m.metal,x,.25,bzFront,.07,.50,.30);
  for(let i=0;i<3;i++) B(m.wood,benchX,.51,bzFront-.13+i*.115,1.15,.065,.09);
  for(const x of [benchX-.43,benchX+.43]) B(m.metal,x,.70,bzFront-.17,.055,.42,.055);
  for(let i=0;i<2;i++) B(m.wood,benchX,.69+i*.15,bzFront-.17,1.15,.10,.065);
  pot(baseW*.41,0,front+.28,.83,true);
  pot(-baseW*.44,0,front+.28,.72);
  for(let i=0;i<2;i++) {
    const x=baseW*.29+i*.38;
    soft(i?m.accent:m.mint,x,.28,front+.28,.30,.54,.31);
    B(m.dark,x,.53,front+.35,.16,.045,.055);
    B(m.trim,x,.34,front+.442,.10,.075,.012);
  }

  // A small planted trough rests on the original podium terrace. Its bracket
  // meets the curtain wall; it does not enlarge or replace the original roof.
  const planterX=tx+tw*.26, planterZ=tf+.17;
  B(startup?m.accent:m.clay,planterX,2.73,planterZ,.95,.22,.28);
  B(m.stone,planterX,2.845,planterZ,1.0,.04,.31);
  for(const x of [planterX-.34,planterX+.34]) B(m.metal,x,2.68,tf+.075,.055,.12,.15);
  for(let i=0;i<4;i++) {
    const x=planterX-.32+i*.21;
    C(m.green,x,2.93,planterZ,.023,.17);
    soft(i%2?m.mint:m.green,x,3.02+(i%2)*.045,planterZ,.19,.23,.20,.04);
  }

  if(startup) {
    // Three slim bicycle hoops, anchored at ground level beside the podium.
    for(let i=0;i<3;i++) {
      const z=front-.60-i*.34;
      for(const x of [baseW/2+.045,baseW/2+.195]) C(m.metal,x,.32,z,.023,.64);
      C(m.accent,baseW/2+.12,.64,z,.023,.15,'x');
      for(const x of [baseW/2+.045,baseW/2+.195]) B(m.metal,x,.025,z,.075,.05,.075);
    }
  }

  // Service side: attached AC bracket, fan grille, drains, back door and lamp.
  const sx=baseW/2;
  B(m.accent,sx+.026,1.89,front-.68,.052,.28,1.13);
  decal(m.sign,sx+.055,1.89,front-.68,1.06,.22,'+x');
  for(const z of [bz-.4,bz+.15]) B(m.metal,sx+.06,1.02,z,.16,.055,.07);
  soft(m.trim,sx+.105,1.32,bz-.12,.19,.55,.90);
  C(m.metal,sx+.207,1.33,bz-.27,.19,.014,'x',12);
  C(m.dark,sx+.221,1.33,bz-.27,.105,.012,'x',12);
  for(let i=0;i<4;i++) B(m.metal,sx+.21,1.17+i*.09,bz+.14,.022,.027,.18);
  for(const z of [back+.22]) {
    C(m.metal,-baseW/2-.046,1.30,z,.039,2.40);
    for(const y of [.48,1.28,2.10]) B(m.accent,-baseW/2-.04,y,z,.10,.055,.12);
    B(m.metal,-baseW/2-.046,.16,z+.07,.078,.12,.18);
  }
  const doorX=baseW*.22;
  B(m.trim,doorX,1.10,back-.035,.97,1.9,.07);
  B(m.accent,doorX,1.10,back-.079,.82,1.76,.025);
  B(m.dark,doorX,1.52,back-.097,.53,.43,.012);
  B(m.metal,doorX-.28,1.04,back-.12,.045,.21,.045);
  B(m.stone,doorX,.06,back-.11,1.08,.12,.24);
  lamp(doorX-.75,1.70,back-.05,'-z');
  for(let i=0;i<4;i++) B(m.metal,-baseW*.28,1.33+i*.13,back-.02,1.07,.055,.045);

  // Utilities stay below the original roof height and within its perimeter.
  const utilityX=expanded?tr-.60:tx+tw*.25;
  const utilityY=top+.13;
  if(expanded) {
    C(m.metal,utilityX,utilityY+.24,tz-.65,.28,.48,'y',10);
    C(m.trim,utilityX,utilityY+.49,tz-.65,.30,.045,'y',10);
  }
  for(let i=0;i<2;i++) C(m.metal,tx+tw*.25-i*.45,2.72,tb-.16,.095,.32,'y',8);
  // The A roof has only a shallow vent, so nothing exceeds the flat parapet.
  if(!expanded) {
    B(m.metal,utilityX,top+.17,tz-.65,.55,.08,.55);
    B(m.trim,utilityX,top+.225,tz-.65,.61,.03,.61);
  }
  return { materials, textures, bake: { strength: .15 } };
}
