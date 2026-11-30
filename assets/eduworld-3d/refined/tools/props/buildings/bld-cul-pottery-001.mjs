// Two-storey neighbourhood pottery studio, its roof vase, and the separate tall brick kiln.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, brickTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const C = (color, k = 1) => [...color.map(v => v * k / 255), 1];
const hex = color => '#' + color.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const M = { wall: 0, brick: 1, roof: 2, wood: 3, glass: 4, art: 5, cream: 6, teal: 7, clay: 8, dark: 9, metal: 10, sage: 11, sand: 12, brass: 13, mint: 14 };

// Low-poly lathed clay, with an actual inset mouth rather than a capped cylinder.
function vessel(mat, x, y, z, r, h, { seg = 10, wide = false } = {}) {
  const profile = wide
    ? [[0, 0], [.65, 0], [.95, .15], [1, .65], [.9, .87], [.94, .92], [.81, .92], [.73, .72], [0, .66]]
    : [[0, 0], [.52, 0], [.66, .08], [.95, .28], [1, .48], [.76, .70], [.45, .84], [.45, .94], [.53, .96], [.52, 1], [.35, 1], [.34, .85], [0, .76]];
  return lathe(mat, x, y, z, profile.map(([a,b]) => [a*r,b*h]), seg);
}

function lathe(material, cx, cy, cz, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r,y] = profile[j], a = profile[Math.max(0,j-1)], b = profile[Math.min(profile.length-1,j+1)];
    const dr = b[0]-a[0], dy = b[1]-a[1], len = Math.hypot(dr,dy) || 1;
    for (let i=0;i<=seg;i++) {
      const t = i/seg*Math.PI*2, c = Math.cos(t), s = Math.sin(t);
      positions.push(cx+r*c, cy+y, cz+r*s);
      normals.push(dy/len*c, -dr/len, dy/len*s); uvs.push(i/seg, y);
    }
  }
  for(let j=0;j<profile.length-1;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i,b=a+seg+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const min=[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k)));
  const max=[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
  const p={material,positions,normals,uvs,indices,box:{min,max}}; allParts().push(p); return p;
}

function face(material, vertices, uvScale = 1) {
  const [a,b,c]=vertices, u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...n);n=n.map(v=>v/len);
  const positions=vertices.flat(),normals=vertices.flatMap(()=>n),indices=[];
  for(let i=1;i<vertices.length-1;i++)indices.push(0,i,i+1);
  const uvs=vertices.flatMap(p=>[p[0]/uvScale,(p[2]+p[1])/uvScale]);
  const min=[0,1,2].map(k=>Math.min(...vertices.map(p=>p[k]))-.001);
  const max=[0,1,2].map(k=>Math.max(...vertices.map(p=>p[k]))+.001);
  allParts().push({material,positions,normals,uvs,indices,box:{min,max}});
}

function hipRoof(x,y,z,w,d,h) {
  const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
  const r0=[x,y+h,z-.32],r1=[x,y+h,z+.32];
  face(M.roof,[a,r0,b],1.4); face(M.roof,[b,r0,r1,c],1.4);
  face(M.roof,[c,r1,e],1.4); face(M.roof,[e,r1,r0,a],1.4);
  box(M.wood,x,y-.055,z,w,.11,d);
  box(M.roof,x,y+h,z,.13,.09,.77);
}

function frustum(material,x,y,z,w0,d0,w1,d1,h) {
  const a=[x-w0/2,y,z-d0/2],b=[x+w0/2,y,z-d0/2],c=[x+w0/2,y,z+d0/2],d=[x-w0/2,y,z+d0/2];
  const A=[x-w1/2,y+h,z-d1/2],B=[x+w1/2,y+h,z-d1/2],C=[x+w1/2,y+h,z+d1/2],D=[x-w1/2,y+h,z+d1/2];
  face(material,[a,A,B,b]);face(material,[b,B,C,c]);face(material,[c,C,D,d]);face(material,[d,D,A,a]);face(material,[A,D,C,B]);
}

function atlas(rect,x,y,z,w,h,facing='+z') {
  const part=decal(M.art,x,y,z,w,h,facing),[a,b,c,d]=rect;
  part.uvs=[a/512,(b+d)/256,(a+c)/512,(b+d)/256,(a+c)/512,b/256,a/512,b/256];
}

function windowAt(x,y,z,w,h,facing='+z', display=false) {
  const side=facing.endsWith('x'),sign=facing.startsWith('-')?-1:1;
  const local=(mat,u,v,out,W,H,D)=>box(mat,x+(side?sign*out:u),y+v,z+(side?u:sign*out),side?D:W,H,side?W:D);
  local(M.dark,0,0,.018,w+.14,h+.14,.07);
  local(M.wood,0,0,.045,w+.09,h+.09,.07);
  if(display) atlas([0,128,248,128],x+(side?sign*.087:0),y,z+(side?0:sign*.087),w,h,facing);
  else decal(M.glass,x+(side?sign*.087:0),y,z+(side?0:sign*.087),w,h,facing);
  for(const u of [-w/2,w/2])local(M.cream,u,0,.093,.055,h+.09,.055);
  for(const v of [-h/2,h/2])local(M.cream,0,v,.093,w+.08,.055,.055);
  local(M.wood,0,0,.10,.037,h,.045);
  local(M.cream,0,-h/2-.08,.105,w+.23,.105,.22);
}

function plant(x,y,z,s=1) {
  vessel(M.clay,x,y,z,.16*s,.27*s,{wide:true,seg:8});
  box(M.wood,x,y+.31*s,z,.035*s,.27*s,.035*s);
  for(const [dx,dz,dy] of [[0,0,.52],[-.11,0,.41],[.09,.04,.44],[0,-.1,.39]]) {
    const leaf=roundedBox(M.sage,x+dx*s,y+dy*s,z+dz*s,.14*s,.30*s,.11*s,.05*s,{seg:1,res:1});
    transform(leaf,{rotZ:dx*180,rotY:dz*180,about:[x+dx*s,y+dy*s,z+dz*s]});
  }
}

async function artwork() {
  const p=Object.fromEntries(Object.entries(PALETTE).map(([k,v])=>[k,hex(v)]));
  const pot=(x,y,c,s=1)=>`<path d="M${x-7*s} ${y-22*s}h${14*s}v${5*s}q${18*s} ${11*s} ${9*s} ${24*s}q${-16*s} ${8*s} ${-18*s} 0q${-9*s} ${-13*s} ${9*s} ${-24*s}z" fill="${c}"/><ellipse cx="${x}" cy="${y-22*s}" rx="${8*s}" ry="${2.2*s}" fill="${p.sand}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="${p.cream}"/>
  <rect x="5" y="5" width="502" height="110" rx="9" fill="${p.cream}"/>
  <rect x="11" y="11" width="490" height="98" rx="6" fill="none" stroke="${p.teal}" stroke-width="4"/>
  <text x="256" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="54" fill="${p.charcoal}">도예 공방</text>
  <text x="256" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="${p.charcoal}">&amp; 전통 가마</text>
  <rect x="0" y="128" width="248" height="128" fill="${p.sky}"/>
  <rect x="9" y="136" width="230" height="120" fill="${p.navy}"/>
  <rect x="15" y="140" width="218" height="110" fill="${p.sand}"/>
  <rect x="18" y="143" width="212" height="107" fill="${p.cream}"/>
  <path d="M19 182h211M19 231h211" stroke="${hex(WOODS.walnut.base)}" stroke-width="7"/>
  ${pot(48,168,p.teal,.9)}${pot(105,169,p.clay,.65)}${pot(166,166,p.ivory,1)}${pot(213,169,p.mint,.55)}
  ${pot(52,218,p.clay,1)}${pot(113,218,p.teal,.8)}${pot(172,219,p.mint,.8)}
  <path d="M199 215q13 17 26 0z" fill="${p.butter}"/>
  <path d="M17 133l-7 122h24l10-122M220 133l-10 122h28l8-122" fill="${p.ivory}" opacity=".6"/>
  <path d="M105 134l-48 121M120 134L72 255" stroke="${p.white}" opacity=".23" stroke-width="5"/>
  <rect x="264" y="132" width="70" height="42" rx="6" fill="${p.navy}"/>
  <text x="299" y="160" text-anchor="middle" font-family="sans-serif" font-size="25" fill="${p.ivory}">12-3</text>
  <rect x="344" y="132" width="162" height="42" rx="6" fill="${p.teal}"/>
  <text x="425" y="161" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="${p.ivory}">영업중</text>
  <rect x="264" y="182" width="242" height="68" rx="5" fill="${p.navy}"/>
  <text x="385" y="209" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${p.ivory}">도자기 체험</text>
  <text x="385" y="236" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${p.butter}">물레 · 손빚기</text>
  </svg>`,512,256);
}

export default async function make(row) {
  // Exact catalogue envelope: the low paved plot stays centred and grounded.
  roundedBox(M.sand,0,.07,0,row.w,.14,row.d,.035,{seg:1,res:10});
  box(M.cream,0,.15,0,4.94,.02,4.64);
  for(const x of [-2.43,2.43])box(M.sage,x,.17,0,.06,.02,4.64);
  for(const z of [-2.29,2.29])box(M.sage,0,.17,z,4.80,.02,.06);
  box(M.brick,-.65,.31,-.20,3.12,.30,3.80,{uv:1.6});
  box(M.wall,-.65,2.04,-.20,3.10,3.40,3.78,{uv:2.5,res:.85});
  box(M.wood,-.65,2.13,-.20,3.18,.11,3.86);
  box(M.cream,-.65,2.21,-.20,3.19,.055,3.87);
  hipRoof(-.65,3.73,-.20,3.45,4.05,.60);
  for(const x of [-2.17,.87])box(M.wood,x,2.05,1.713,.085,3.27,.075);

  // A small front entry keeps the required door at x=0, z=+2.4.
  box(M.wall,0,1.25,2.02,1.10,2.12,.64,{uv:2});
  box(M.dark,0,1.30,2.30,.96,2.08,.12);
  box(M.wood,0,1.30,2.3575,.87,1.99,.025);
  decal(M.glass,0,1.44,2.372,.70,1.39,'+z');
  for(const x of [-.455,.455])box(M.cream,x,1.30,2.36,.07,2.13,.08);
  box(M.cream,0,2.34,2.36,.98,.08,.08);
  box(M.wood,0,.57,2.38,.75,.065,.018);
  box(M.brass,.25,1.23,2.38,.035,.32,.035);
  box(M.cream,0,.215,2.19,1.13,.11,.42);
  box(M.sand,0,.30,2.26,1.0,.06,.28);
  atlas([344,132,162,42],-.02,1.68,2.376,.47,.13);
  atlas([264,132,70,42],.72,2.02,1.798,.28,.17);
  box(M.dark,.61,2.20,1.84,.085,.16,.15);
  box(M.brass,.61,2.20,1.93,.10,.15,.055);
  box(M.cream,.61,2.20,1.96,.064,.105,.015);
  // Broad Korean shop sign and striped canvas shade.
  roundedBox(M.wood,-.65,2.60,1.78,3.04,.53,.14,.045,{seg:1,res:10});
  atlas([0,0,512,120],-.65,2.60,1.855,2.94,.47);
  for(let i=0;i<10;i++) {
    const x=-2.02+i*.151;
    const awn=box(i%2?M.cream:M.teal,x,2.23,1.98,.151,.055,.57);
    transform(awn,{rotX:12,about:[x,2.23,1.98]});
    box(i%2?M.cream:M.teal,x,2.12,2.24,.151,.17,.035);
  }
  windowAt(-1.36,1.34,1.70,1.30,1.12,'+z',true);
  windowAt(-1.55,3.20,1.70,.65,.70);
  windowAt(.25,3.20,1.70,.65,.70);
  cylinder(M.brass,-.65,3.20,1.79,.22,.045,{axis:'z',seg:12,res:1});
  vessel(M.teal,-.65,3.03,1.84,.12,.31,{seg:8});
  for(const z of [-1.02,.72]) {
    windowAt(-2.20,1.40,z,.85,1.02,'-x',z>.5);
    windowAt(-2.20,3.15,z,.85,.74,'-x');
  }
  for(const x of [-1.52,.20]) {
    windowAt(x,1.40,-2.09,.79,.94,'-z');
    windowAt(x,3.17,-2.09,.79,.72,'-z');
  }

  // The original roof's oversized celadon vessel remains the workshop's landmark.
  cylinder(M.wood,-.65,4.35,-.20,.38,.10,{seg:12,res:1});
  cylinder(M.brass,-.65,4.42,-.20,.30,.08,{seg:12,res:1});
  vessel(M.teal,-.65,4.46,-.20,.34,1.06,{seg:16});
  lathe(M.brass,-.65,4.46,-.20,[[.334,.48],[.341,.50],[.326,.56]],16);
  for(const s of [-1,1]) {
    box(M.brass,-.65+s*.34,5.13,-.20,.13,.10,.12);
    box(M.brass,-.65+s*.40,4.96,-.20,.08,.35,.12);
    box(M.brass,-.65+s*.34,4.79,-.20,.13,.09,.12);
  }
  cylinder(M.metal,-.65,4.12,-1.28,.10,.27,{seg:8,res:1});
  cylinder(M.dark,-.65,4.265,-1.28,.14,.055,{seg:8,res:1});

  // Square firebrick kiln and the characteristic two-stage tapering chimney.
  box(M.brick,1.65,.90,.10,1.36,1.48,1.90,{uv:1.2,res:.65});
  box(M.clay,1.65,1.61,.10,1.49,.14,2.02);
  box(M.cream,1.65,1.73,.10,1.32,.10,1.87);
  frustum(M.brick,1.65,1.77,.08,1.13,1.57,.69,.88,1.71);
  frustum(M.brick,1.65,3.48,.08,.69,.88,.35,.43,1.76);
  box(M.wood,1.65,5.26,.08,.56,.12,.64);
  box(M.clay,1.65,5.36,.08,.37,.08,.43);
  box(M.dark,1.65,5.405,.08,.27,.012,.32);
  for(const y of [.55,1.33])box(M.wood,1.65,y,1.065,1.40,.07,.07);
  box(M.dark,1.65,.83,1.093,.66,1.12,.055);
  box(M.wood,1.65,.83,1.131,.54,.99,.03);
  box(M.dark,1.65,.83,1.153,.43,.88,.02);
  for(const x of [1.24,2.06])box(M.sand,x,.79,1.122,.12,.91,.11);
  for(let i=0;i<9;i++) {
    const t=(i+.5)/9*Math.PI;
    const x=1.65+Math.cos(t)*.405,y=1.24+Math.sin(t)*.31;
    const brick=box(i%2?M.clay:M.sand,x,y,1.14,.145,.15,.13);
    transform(brick,{rotZ:(t-Math.PI/2)*180/Math.PI,about:[x,y,1.14]});
  }
  for(const x of [1.37,1.93])box(M.brass,x,.87,1.17,.055,.13,.055);
  box(M.brass,1.82,.91,1.18,.055,.23,.04);
  box(M.dark,1.65,.30,1.153,.45,.13,.05);
  for(let i=0;i<4;i++)box(M.metal,1.50+i*.10,.30,1.19,.028,.11,.025);
  // A covered firewood rack makes the traditional kiln's fuel legible from the lane.
  box(M.wood,2.39,.205,.06,.25,.09,1.17);
  for(const z of [-.49,.61])box(M.wood,2.39,.48,z,.045,.64,.065);
  box(M.clay,2.39,.81,.06,.29,.06,1.24);
  for(const [y,offset,count] of [[.327,0,5],[.460,.075,4],[.593,.15,3]])for(let i=0;i<count;i++) {
    const z=-.30+offset+i*.15;
    cylinder(M.wood,2.395,y,z,.077,.19,{axis:'x',seg:8,res:1});
    cylinder(M.sand,2.490,y,z,.061,.009,{axis:'x',seg:8,res:1});
  }

  // Outdoor display bench, drying pots, chalkboard, planting and small utilities.
  box(M.wood,1.60,.62,1.77,1.24,.09,.47);
  for(const x of [1.12,2.08])for(const z of [1.60,1.92])box(M.wood,x,.39,z,.075,.46,.075);
  vessel(M.teal,1.20,.665,1.77,.13,.35,{seg:10});
  vessel(M.cream,1.60,.665,1.77,.16,.40,{seg:10});
  vessel(M.clay,1.98,.665,1.77,.12,.28,{seg:10,wide:true});
  vessel(M.clay,-1.81,.16,2.03,.18,.43,{seg:10});
  vessel(M.cream,-1.49,.16,2.04,.13,.30,{seg:10});
  plant(-2.25,.16,2.04,.85);
  plant(-2.32,.16,-1.65,.70);
  box(M.wood,.66,.65,2.15,.49,.76,.07);
  atlas([264,182,242,68],.66,.69,2.191,.43,.30);
  for(const x of [.48,.84]) {
    const leg=box(M.wood,x,.53,2.16,.045,.76,.055);
    transform(leg,{rotX:-15,about:[x,.53,2.16]});
  }
  box(M.wood,-2.34,.60,-.35,.20,.055,1.05);
  for(const z of [-.75,.05]) {
    box(M.metal,-2.34,.38,z,.13,.44,.08);
    box(M.wood,-2.25,.80,z,.05,.48,.06);
  }
  for(const y of [.79,.96])box(M.wood,-2.25,y,-.35,.05,.095,1.05);
  // Rear AC condenser rests on a bracket; gutter downpipe reaches a ground shoe.
  roundedBox(M.cream,-.66,2.02,-2.245,.82,.49,.20,.04,{seg:1,res:10});
  cylinder(M.metal,-.75,2.02,-2.353,.17,.02,{axis:'z',seg:12,res:1});
  cylinder(M.dark,-.75,2.02,-2.369,.12,.014,{axis:'z',seg:10,res:1});
  for(let i=0;i<3;i++) {
    const blade=box(M.metal,-.75,2.02,-2.381,.18,.027,.008);
    transform(blade,{rotZ:i*60,about:[-.75,2.02,-2.381]});
  }
  for(const x of [-.9,-.42])box(M.metal,x,1.73,-2.22,.055,.08,.26);
  for(let i=0;i<4;i++)box(M.metal,-.37,1.88+i*.08,-2.354,.15,.018,.012);
  for(const x of [-2.31,.99]) {
    box(M.metal,x,1.91,-2.15,.065,3.42,.065);
    for(const y of [.55,2.13,3.42])box(M.wood,x,y,-2.12,.10,.055,.13);
    box(M.metal,x,.23,-2.22,.065,.075,.21);
  }
  box(M.metal,-.65,3.68,-2.23,3.45,.10,.08);
  box(M.sage,.57,.43,-2.20,.35,.50,.32);
  box(M.cream,.57,.70,-2.20,.39,.07,.35);
  box(M.dark,.57,.62,-2.37,.15,.035,.02);
  return {
    materials: [
      {name:'Warm lime render',texture:0},{name:'Kiln firebrick',texture:1},{name:'Weathered clay roof tiles',texture:2},
      {name:'Timber frames and shelves',texture:3},{name:'Opaque reflected glass',texture:4},{name:'Korean sign and shop interior atlas',texture:5},
      {name:'Ivory trim and porcelain',color:C(PALETTE.ivory)},{name:'Celadon glaze',color:C(PALETTE.teal)},
      {name:'Unglazed terracotta',color:C(PALETTE.clay)},{name:'Deep recesses',color:C(PALETTE.charcoal,.70)},
      {name:'Warm grey metal',color:C(PALETTE.warmGrey)},{name:'Sage leaves',color:C(PALETTE.sage,.88)},
      {name:'Sandy paving',color:C(PALETTE.sand)},{name:'Old brass',color:C(PALETTE.brass)},
      {name:'Pale celadon',color:C(PALETTE.mint)},
    ],
    textures: [await plasterTexture(PALETTE.cream),await brickTexture(PALETTE.clay,{rows:10,mortar:PALETTE.sand}),
      await roofTexture(PALETTE.clay,{rows:8}),await woodTexture('walnut',{size:256}),await glassTexture(),await artwork()],
    bake: {rays:48,far:1.2,strength:.45},
  };
}
