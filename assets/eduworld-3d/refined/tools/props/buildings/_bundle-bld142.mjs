// Conservation science centre / public repository: two shared A/B families.
// Original dimensions were measured from their GLBs. Keep the hip roofs, four
// canopy posts, B10's long gable, and B11's cylindrical vestibule and shallow dome.
import { allParts, box, roundedBox, cylinder, prism, transform, decal } from '../../kit.mjs';
import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

const PASS = 2;
const linear = c => [...c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const M = { wall:0, trim:1, roof:2, accent:3, stone:4, glass:5, metal:6, wood:7, leaf:8, pot:9,
  white:10, dark:11, brass:12, brick:13, signs:14, room:15, light:16, clear:17, peach:18, blue:19, membrane:20,
  drum:21, doorLeaf:22 };
const CONFIG = {
  '10-a': { w:8.5, d:5.76, z:-.3125, top:3.38, wall:'cream', roof:'teal', accent:'teal', number:'142-1' },
  '10-b': { w:9.16, d:5.4968, z:-1.857, top:3.68, wall:'mint', roof:'navy', accent:'navy', number:'142-2',
    upper:{ x:-2.1068, z:-2.516616, w:3.8472, d:3.408016 } },
  '11-a': { w:7.38, d:5.2, z:-.3125, top:3.38, wall:'butter', roof:'navy', accent:'navy', number:'142-3' },
  '11-b': { w:7.9056, d:4.976, z:-1.00415, top:3.68, wall:'peach', roof:'teal', accent:'teal', number:'142-4',
    upper:{ x:-1.818288, z:-1.601264, w:3.320352, d:3.08512 }, round:true },
};

// Exactly the same texture set is shared by all four buildings. No wall noise.
let textureSet;
async function textures() {
  return textureSet ||= Promise.all([
    roofTexture(P.white, { size:256, rows:6, seed:142 }),
    brickTexture(P.sand, { size:256, rows:8, mortar:P.cream, seed:142 }),
    woodTexture('oak', { size:128, marks:false, seed:142 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#f8f4e8"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#365b5c">
        <rect x="5" y="5" width="502" height="118" rx="8" fill="#f8f4e8" stroke="#78b2b0" stroke-width="7"/>
        <text x="256" y="63" font-size="44">문화재 보존과학센터</text>
        <text x="256" y="100" font-size="22">문화유산을 지키는 작은 과학</text>
        <rect x="5" y="133" width="502" height="118" rx="8" fill="#f8f4e8" stroke="#5c708c" stroke-width="7"/>
        <text x="256" y="192" font-size="57">공공 수장고</text>
        <text x="256" y="229" font-size="24">우리 동네의 기억을 보관합니다</text>
        <rect x="5" y="261" width="246" height="118" rx="7" fill="#78b2b0"/>
        <text x="128" y="310" font-size="35" fill="#fffaf0">관람 안내</text>
        <text x="128" y="347" font-size="23" fill="#fffaf0">09:00 — 18:00</text>
        <rect x="261" y="261" width="246" height="118" rx="7" fill="#5c708c"/>
        <text x="384" y="310" font-size="33" fill="#fffaf0">문화유산</text>
        <text x="384" y="347" font-size="25" fill="#fffaf0">보존 · 기록 · 연구</text>
        <text x="64" y="420" font-size="24">142-1</text><text x="192" y="420" font-size="24">142-2</text>
        <text x="320" y="420" font-size="24">142-3</text><text x="448" y="420" font-size="24">142-4</text>
        <text x="64" y="477" font-size="26">출입구</text><text x="192" y="477" font-size="26">관람중</text>
        <text x="320" y="477" font-size="26">재활용</text><text x="448" y="477" font-size="26">보존실</text>
      </g></svg>`, 512, 512),
  ]);
}

function mesh(material, points, triangles, uvs) {
  const positions=[], normals=[], tex=[], indices=[];
  for (const tri of triangles) {
    const [a,b,c] = tri.map(i=>points[i]);
    const u=b.map((v,k)=>v-a[k]), v=c.map((x,k)=>x-a[k]);
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...n)||1; n=n.map(v=>v/len);
    for(const i of tri) { indices.push(positions.length/3); positions.push(...points[i]); normals.push(...n); tex.push(...(uvs?.[i]||[points[i][0]/2,points[i][2]/2])); }
  }
  const min=[0,1,2].map(k=>Math.min(...points.map(v=>v[k]))), max=[0,1,2].map(k=>Math.max(...points.map(v=>v[k])));
  const part={material,positions,normals,uvs:tex,indices,box:{min,max}}; allParts().push(part); return part;
}

function hip(cx, y, cz, w, d, rise) {
  const x=w/2,z=d/2,r=w/4, high=y+rise;
  mesh(M.roof, [[cx-x,y,cz+z],[cx+x,y,cz+z],[cx+x,y,cz-z],[cx-x,y,cz-z],[cx-r,high-.018,cz],[cx+r,high-.018,cz]],
    [[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4]]);
  box(M.roof,cx,high-.018,cz,w/2,.036,.075);
  for(const s of [-1,1]) {
    box(M.roof,cx,y,cz+s*d/2,w,.12,.10);
    box(M.roof,cx+s*w/2,y,cz,.10,.12,d);
  }
}

function dome(x,y,z,r,h) {
  const seg=24, rings=6, points=[];
  for(let j=0;j<=rings;j++) for(let i=0;i<=seg;i++) {
    const a=i/seg*Math.PI*2, e=j/rings*Math.PI/2;
    points.push([x+Math.cos(a)*r*Math.cos(e),y+h*Math.sin(e),z+Math.sin(a)*r*Math.cos(e)]);
  }
  const tri=[];
  for(let j=0;j<rings;j++) for(let i=0;i<seg;i++) {
    const a=j*(seg+1)+i,b=a+1,c=a+seg+1,d=c+1;
    tri.push([a,c,b]); if(j<rings-1) tri.push([b,c,d]);
  }
  mesh(M.membrane,points,tri);
  // Fine raised standing seams follow the original shallow dome, not a new cap.
  for(let s=0;s<8;s++) {
    const strip=[];
    for(let j=0;j<=rings;j++) for(const side of [-1,1]) {
      const a=s*Math.PI/4+side*.0045,e=j/rings*Math.PI/2;
      strip.push([x+Math.cos(a)*(r+.006)*Math.cos(e),y+(h+.006)*Math.sin(e),z+Math.sin(a)*(r+.006)*Math.cos(e)]);
    }
    const faces=[];
    for(let j=0;j<rings;j++) {
      faces.push([2*j,2*j+2,2*j+1]);
      if(j<rings-1) faces.push([2*j+1,2*j+2,2*j+3]);
    }
    mesh(M.brass,strip,faces);
  }
}

// A local coordinate frame lets facade details touch any cardinal-facing wall.
function frame(x,y,z,facing='+z') {
  const angle={'+z':0,'-z':180,'+x':90,'-x':-90}[facing];
  const point=(u,v,n)=>{const a=angle*Math.PI/180;return [x+u*Math.cos(a)+n*Math.sin(a),y+v,z-u*Math.sin(a)+n*Math.cos(a)];};
  return {
    box:(m,u,v,n,w,h,d)=>{ const p=box(m,u,v,n,w,h,d); transform(p,{rotY:angle,move:[x,y,z]}); return p; },
    decal:(m,u,v,n,w,h)=>decal(m,...point(u,v,n),w,h,facing), point,
  };
}

function print(f,u,v,n,w,h,rect) {
  const p=f.decal(M.signs,u,v,n,w,h), [x,y,rw,rh]=rect;
  p.uvs=[x/512,(y+rh)/512,(x+rw)/512,(y+rh)/512,(x+rw)/512,y/512,x/512,y/512];
}

function sign(f,y,w,repository) {
  f.box(M.accent,0,y,.09,w+.10,.70,.16);
  f.box(M.trim,0,y,.177,w,.61,.016);
  print(f,0,y,.190,w-.045,.57,[0,repository?128:0,512,128]);
}

function lamp(f,x,y) {
  f.box(M.metal,x,y,.055,.14,.23,.11);
  f.box(M.light,x,y,.118,.10,.16,.035);
  f.box(M.metal,x,y+.13,.08,.20,.045,.18);
}

function door(x,z,{repository,round=false}={}) {
  const f=frame(x,0,z), h=round?1.72:1.94, w=round?.94:.86, y=.18+h/2;
  f.box(M.trim,0,y,.035,w+.19,h+.14,.15);
  f.box(M.doorLeaf,0,y,.12,w,h,.07);
  f.box(M.glass,0,y+.28,.158,w-.20,.70,.012);
  for(const u of [-.25,.25]) f.box(M.wood,u*w,y-.40,.164,.036,.63,.018);
  f.box(M.brass,w*.33,y-.09,.21,.035,.32,.045);
  f.box(M.brass,0,y-.04,.212,w*.63,.028,.028);
  f.box(M.trim,0,.12,round?.10:.22,w+.30,.24,round?.18:.50);
  f.box(M.stone,0,.045,round?.14:.43,w+.42,.09,round?.18:.38);
  print(f,0,y+.32,.170,.29,.14,[128,448,128,64]);
  lamp(f,-w*.72,1.92); lamp(f,w*.72,1.92);
  if(!round) sign(f,2.57,repository?1.85:2.46,repository);
  const num=repository?(round?3:2):(z<2?1:0);
  f.box(M.accent,w*.97,1.50,.035,.35,.18,.06);
  print(f,w*.97,1.50,.070,.32,.15,[num*128,384,128,64]);
}

function windowOn(f,cx,cy,w=1.16,h=1.22,{display=false,scientific=false}={}) {
  f.box(M.trim,cx,cy,.045,w+.13,h+.13,.13);
  if(display) {
    f.box(M.dark,cx,cy,.114,w,h,.012);
    f.box(M.room,cx,cy,.125,w-.04,h-.04,.012);
    f.box(M.wood,cx,cy-.19,.17,w-.08,.04,.08);
    f.box(M.wood,cx,cy+.25,.17,w-.08,.035,.08);
    if(scientific) {
      // Bench microscope: base, upright arm, optical head, stage and eyepiece.
      const mx=cx-w*.23;
      f.box(M.blue,mx,cy-.145,.19,.34,.05,.11);
      f.box(M.metal,mx-.10,cy+.025,.19,.045,.30,.075);
      f.box(M.blue,mx-.025,cy+.18,.19,.20,.05,.08);
      f.box(M.metal,mx+.045,cy+.12,.19,.055,.14,.075);
      f.box(M.metal,mx+.01,cy-.025,.19,.19,.025,.11);
      f.box(M.brass,mx-.11,cy+.075,.235,.065,.065,.018);
      const px=cx+w*.24;
      f.box(M.metal,px,cy-.145,.19,.08,.05,.09);
      f.box(M.blue,px,cy+.005,.19,.30,.25,.085);
      f.box(M.dark,px,cy+.015,.239,.24,.17,.009);
      f.box(M.glass,px,cy+.015,.246,.19,.12,.004);
    } else for(let i=0;i<4;i++) {
      const bx=cx-w*.34+i*w*.22;
      f.box(i%2?M.peach:M.stone,bx,cy-.07,.19,w*.15,.20,.11);
      f.box(M.white,bx,cy-.055,.249,w*.08,.045,.009);
    }
    f.box(M.blue,cx-w*.24,cy+.3825,.18,.22,.23,.07);
    f.box(M.pot,cx+w*.20,cy+.3325,.18,.13,.13,.08);
    f.box(M.leaf,cx+w*.20,cy+.4675,.18,.18,.15,.07);
    f.box(M.clear,cx,cy,.270,w,h,.012);
  } else f.box(M.glass,cx,cy,.123,w,h,.028);
  const n=display?.294:.153;
  for(const s of [-1,1]) {
    f.box(M.trim,cx+s*(w/2-.025),cy,n,.05,h,.040);
    f.box(M.trim,cx,cy+s*(h/2-.025),n,w,.05,.040);
  }
  f.box(M.trim,cx,cy,n,.035,h,.035);
  f.box(M.trim,cx,cy-.0475,n,w,.035,.035);
  f.box(M.trim,cx,cy-h/2-.05,display?.19:.10,w+.18,.075,display?.36:.19);
}

function plant(x,z,size=.36,flowers=false) {
  cylinder(M.pot,x,.17,z,size*.50,.34,{seg:8,res:1});
  cylinder(M.trim,x,.33,z,size*.53,.055,{seg:8,res:1});
  cylinder(M.dark,x,.353,z,size*.44,.012,{seg:8,res:1});
  for(let i=0;i<3;i++) {
    const a=i*Math.PI*2/3,cx=x+Math.cos(a)*size*.21,cz=z+Math.sin(a)*size*.21;
    const p=roundedBox(M.leaf,cx,.52+(i%2)*.09,cz,size*.56,.35,size*.51,.055,{seg:1,res:1});
    transform(p,{rotY:i*61,about:[cx,.55,cz]});
    if(flowers) box(M.peach,cx,.73+(i%2)*.09,cz,.11,.10,.11);
  }
}

function bench(x,z,w=1.35) {
  for(const sx of [-1,1]) {
    box(M.metal,x+sx*w*.35,.24,z,.065,.48,.37);
    box(M.metal,x+sx*w*.35,.56,z-.16,.055,.56,.055);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.49,z-.13+i*.13,w,.055,.11);
  for(let i=0;i<2;i++) box(M.wood,x,.70+i*.14,z-.18,w,.10,.045);
}

function bin(x,z) {
  roundedBox(M.accent,x,.36,z,.36,.72,.34,.035,{seg:1,res:1});
  box(M.metal,x,.72,z,.39,.045,.37);
  box(M.dark,x,.60,z+.175,.23,.065,.012);
  print(frame(x,0,z+.175),0,.35,.012,.27,.12,[256,448,128,64]);
}

function ac(f,x,y) {
  f.box(M.trim,x,y,.105,.88,.53,.20);
  const a=f.point(x-.22,y,.222);
  cylinder(M.metal,...a,.18,.024,{seg:12,axis: Math.abs(f.point(0,0,1)[0]-f.point(0,0,0)[0])>.5?'x':'z',res:1});
  for(let i=0;i<4;i++) f.box(M.metal,x+.20,y-.15+i*.10,.222,.27,.025,.018);
  for(const s of [-1,1]) f.box(M.metal,x+s*.30,y-.32,.10,.06,.11,.20);
}

function windowHood(f,cx,y,w) {
  const stripes=8;
  for(let i=0;i<stripes;i++) {
    const x=cx-w/2+(i+.5)*w/stripes,m=i%2?M.trim:M.accent;
    f.box(m,x,y,.11,w/stripes,.035,.22);
    f.box(m,x,y-.05,.205,w/stripes,.10,.03);
  }
}

function drain(x,z,top,front) {
  cylinder(M.accent,x,top/2,z,.035,top,{seg:8,res:8});
  for(const y of [.38,1.75,top-.15]) box(M.metal,x,y,z,.10,.045,.085);
  cylinder(M.accent,x,.10,z+(front?.07:-.07),.035,.14,{axis:'z',seg:8,res:1});
}

function gableWalk(c) {
  // Original B10: 1.10 m wide by 7.328 m deep; do not widen this roof.
  const z=1.1914,d=7.328;
  const made=prism(M.roof,M.roof,0,3.05,z,1.1,d,.65,{ridge:'z',slab:.025,res:0});
  // The kit pads planar bounding boxes by 1 mm; the actual ends stay exact.
  for(const p of made) p.box={
    min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),
    max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k))),
  };
  for(const s of [-1,1]) box(M.roof,s*.55,3.10,z,.09,.12,d);
  cylinder(M.roof,0,3.725,z,.05,d,{axis:'z',seg:6,res:8});
  // Slender supports are the same gauge as the existing edge beams.
  for(const s of [-1,1]) {
    box(M.accent,s*.55,1.54,4.68,.09,3.08,.09);
    box(M.stone,s*.55,.055,4.68,.15,.11,.15);
  }
}

function fasciaName(front,y,w,repository,offset=0) {
  const f=frame(offset,0,front-.064);
  f.box(M.accent,0,y,.027,w,.32,.062);
  f.box(M.trim,0,y,.052,w-.07,.25,.014);
  print(f,0,y,.062,w-.13,.22,[0,repository?153:24,512,58]);
  for(const s of [-1,1]) f.box(M.accent,0,y+s*.147,.058,w,.025,.012);
}

function serviceDoor(back) {
  const f=frame(0,0,back,'-z');
  f.box(M.trim,0,1.05,.035,1.05,1.90,.13);
  f.box(M.accent,0,1.04,.112,.88,1.74,.035);
  f.box(M.glass,0,1.53,.136,.62,.46,.014);
  f.box(M.brass,-.29,.96,.165,.035,.23,.035);
  f.box(M.stone,0,.065,.10,1.12,.13,.22);
  print(f,0,1.13,.140,.38,.16,[384,448,128,64]);
  lamp(f,.69,1.84);
}

function roofDetails(c,b) {
  if(b) {
    const x=c.w*.31,z=c.z-.55,base=3.81;
    cylinder(M.stone,x,base+.06,z,.46,.12,{seg:12,res:1});
    cylinder(M.blue,x,base+.43,z,.40,.64,{seg:12,res:1});
    for(const y of [base+.17,base+.65]) cylinder(M.trim,x,y,z,.412,.035,{seg:12,res:1});
    cylinder(M.trim,x,base+.77,z,.43,.055,{seg:12,res:1});
    cylinder(M.metal,x,base+.82,z,.09,.055,{seg:8,res:1});
    box(M.trim,x-.95,base+.22,z-.35,.45,.44,.48);
    for(let i=0;i<4;i++) box(M.metal,x-.95,base+.09+i*.085,z-.098,.34,.025,.022);
    const u=c.upper, f=frame(u.x,0,u.z+u.d/2);
    f.box(M.accent,0,4.17,.022,1.25,.46,.06);
    for(let i=0;i<4;i++) f.box(M.trim,0,4.02+i*.10,.061,1.15,.026,.018);
  } else {
    const x=c.w*.36,z=c.z-c.d/2+1.10;
    const surface=3.38+.682*Math.min(1-Math.abs(z-c.z)/((c.d+.4)/2),((c.w+.4)/2-Math.abs(x))/((c.w+.4)/4));
    box(M.metal,x,surface+.05,z,.28,.16,.29);
    box(M.trim,x,surface+.16,z,.36,.06,.37);
  }
}

export default async function make(row) {
  const repository=row.short.includes('-11-'), b=row.short.includes('-b-');
  const key=`${repository?'11':'10'}-${b?'b':'a'}`, c=CONFIG[key];
  if(!c) throw Error('Unknown bld142 building: '+row.short);
  const front=c.z+c.d/2, back=c.z-c.d/2;
  const materials=[
    {name:'Flat pastel render',color:linear(P[c.wall])},
    {name:'Ivory limestone frames',color:linear(P.ivory)},
    {name:'Original profile tiled roof',color:linear(P[c.roof]),texture:0},
    {name:'Painted enamel trim',color:linear(P[c.accent])},
    {name:'Sandstone plinth and steps',color:linear(P.sand)},
    {name:'Original clean green glazing',color:[.346704,.623960,.558340,1]},
    {name:'Powder coated hardware',color:linear(P.charcoal)},
    {name:'Oak joinery',texture:2},
    {name:'Sage foliage',color:linear(P.sage)},
    {name:'Terracotta pots',color:linear(P.clay)},
    {name:'Archive labels',color:linear(P.white)},
    {name:'Recess shadows',color:linear(P.charcoal)},
    {name:'Brass handles',color:linear(P.brass)},
    {name:'Sand brick lower course',texture:1},
    {name:'Shared Korean sign atlas',texture:3},
    {name:'Window interior',color:linear(P.cream)},
    {name:'Warm door lamps',color:linear(P.butter)},
    {name:'Clean display glazing',color:[.346704,.623960,.558340,.20],alpha:'blend'},
    {name:'Archive boxes and blossoms',color:linear(P.peach)},
    {name:'Equipment blue',color:linear(P.sky)},
    {name:'Flat roof membrane',color:linear(P[c.roof])},
    {name:'Cream entrance drum',color:linear([234,214,168])},
    {name:'Dark door leaf',color:linear(P[c.accent].map(v=>Math.round(v*.55)))},
  ];

  // Original narrow plinth, no plaza or enlarged site slab.
  box(M.stone,0,.10,c.z,c.w+.15,.16,c.d+.15);
  box(M.wall,0,(.18+c.top)/2,c.z,c.w,c.top-.18,c.d);
  for(const s of [-1,1]) {
    box(M.brick,0,.35,c.z+s*(c.d/2+.008),c.w,.34,.016,{uv:1.8});
    box(M.brick,s*(c.w/2+.008),.35,c.z,.016,.34,c.d,{uv:1.8});
    box(M.trim,s*(c.w/2-.065),1.83,front+.013,.13,3.3,.026);
  }

  if(!b) hip(0,3.38,c.z,c.w+.4,c.d+.4,.7);
  else {
    box(M.membrane,0,3.745,c.z,c.w+.4,.13,c.d+.4);
    for(const s of [-1,1]) {
      box(M.wall,s*(c.w/2+.2),3.82,c.z,.10,.28,c.d+.4);
      box(M.wall,0,3.82,c.z+s*(c.d/2+.2),c.w+.4,.28,.10);
    }
    const u=c.upper;
    box(M.stone,u.x,3.57,u.z,u.w+.15,.16,u.d+.15);
    box(M.wall,u.x,4.15,u.z,u.w,1,u.d);
    hip(u.x,4.65,u.z,u.w+.4,u.d+.4,.7);
  }

  let doorZ=front+.055;
  if(c.round) {
    const r=1.818288,z=1.683856;
    cylinder(M.drum,0,1.485,z,r,2.65,{seg:24,res:5});
    dome(0,2.81,z,r+.12,.75);
    cylinder(M.roof,0,2.815,z,r+.12,.045,{seg:24,res:5});
    doorZ=row.entrance.z-.155;
    door(0,doorZ,{repository,round:true});
    sign(frame(0,0,3.517144),2.325,1.30,true);
    cylinder(M.brass,.43,2.57,row.d/2-.0175,.09,.035,{axis:'z',seg:12,res:1});
  } else {
    // Original canopy dimensions, heights and four 15 x 16 cm posts.
    const canopyZ=front+.35, canopyW=c.w*.78, postZ=front+.55;
    box(M.trim,0,3.05,canopyZ-.008,canopyW,.20,1.034);
    for(const sx of [-.3,-.1,.1,.3]) {
      const x=c.w*sx;
      box(M.trim,x,1.55,postZ,.15,2.8,.16);
      box(M.stone,x,.075,postZ,.15,.15,.16);
    }
    // Name remains immediately above the original entrance, under its canopy.
    door(0,doorZ,{repository});
    fasciaName(canopyZ+.525,3.05,key==='10-b'?2.57:Math.min(4.0,canopyW-.5),repository,key==='10-b'?-1.95:0);
    if(key==='10-b') gableWalk(c);
  }

  // Two original rear windows retain their size, colour and mullion gauges.
  for(const sx of [-1,1]) {
    const x=sx*c.w*.34;
    windowOn(frame(0,0,back,'-z'),x,1.34,.8,1.15);
  }
  serviceDoor(back);
  roofDetails(c,b);
  // Small public-facing workroom windows and archive display cases.
  const ff=frame(0,0,front);
  for(const sx of [-1,1]) windowOn(ff,sx*c.w*(c.round?.32:.20),1.62,repository?1.03:1.37,1.24,{display:true,scientific:!repository});
  const sf=frame(c.w/2,0,c.z,'+x');
  windowOn(sf,-.62,1.75,1.35,1.25);
  windowHood(sf,-.62,2.53,1.56);
  ac(sf,1.37,1.10);
  drain(c.w/2+.06,back+.13,b?3.68:3.35,false);
  drain(-c.w/2-.06,front-.14,b?3.68:3.35,true);

  // Street furniture stays within the original roof/canopy footprint.
  const streetZ=c.round?front+.59:front+.55;
  bench(-c.w*.41,streetZ,1.30);
  plant(c.w*.39,streetZ,.34,true);
  plant(-c.w*.43,front+.22,.30);
  bin(c.w*(c.round?.29:.22),streetZ);
  // Wall-mounted hours / heritage notice.
  const noticeX=repository?-c.w*.20:c.w*.20;
  ff.box(M.accent,noticeX,2.48,.045,.64,.40,.09);
  print(ff,noticeX,2.48,.100,.60,.34,[0,256,256,128]);

  return { materials, textures:await textures(), ...(PASS?{bake:{strength:.15}}:{}) };
}
