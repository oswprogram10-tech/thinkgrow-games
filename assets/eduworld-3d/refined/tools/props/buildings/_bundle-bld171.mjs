// Ceramics / timber museums: retain the source hips, four-column porticos, long narrow
// ceramics-B canopy, and timber-B drum and dome. Units and source proportions are metres.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, woodTexture, roofTexture, tileTexture } from '../../style.mjs';

const rgb = (c, k = 1, a = 1) => [...c.map(v => v / 255 * k), a];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const css = c => `rgb(${c.map(Math.round).join(',')})`;
const plain = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = .025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function geometry(material, vertices, faces, uv = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const a = vertices[f[0]], b = vertices[f[1]], c = vertices[f[2]];
    const u = b.map((v, i) => v - a[i]), v = c.map((v, i) => v - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n), base = positions.length / 3;
    for (const i of f) { positions.push(...vertices[i]); normals.push(...n.map(q => q / l)); uvs.push(vertices[i][0] / uv, (vertices[i][2] + vertices[i][1] * 1.6) / uv); }
    for (let i = 1; i < f.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

// The source's hips have a half-width ridge; this deliberately does not use a gable.
function hip(M, x, eave, z, w, d, rise = .7) {
  const a = w / 2, b = d / 2, r = w / 4;
  geometry(M.roof, [[x - a,eave,z + b],[x + a,eave,z + b],[x + a,eave,z - b],[x - a,eave,z - b],[x - r,eave + rise,z],[x + r,eave + rise,z]], [[0,1,5,4],[3,4,5,2],[0,4,3],[1,2,5]], 2);
  for (const s of [-1, 1]) {
    plain(M.edge, x, eave, z + s * b, w, .12, .1);
    plain(M.edge, x + s * a, eave, z, .1, .12, d);
  }
  plain(M.edge,x,eave+rise-.024,z,w/2,.048,.08);
}

function cell(mat, x, y, z, w, h, rect, facing = '+z', image = [256,256]) {
  const p = decal(mat, x, y, z, w, h, facing), [u,v,a,b] = rect;
  p.uvs = [u/image[0],(v+b)/image[1],(u+a)/image[0],(v+b)/image[1],(u+a)/image[0],v/image[1],u/image[0],v/image[1]];
  return p;
}

function sign(M, x, y, z, w, h, index) {
  soft(M.accent, x, y, z - .045, w + .10, h + .09, .09);
  cell(M.sign, x, y, z + .003, w, h, [0,index*64,512,64], '+z', [512,256]);
}

async function textureSet() {
  const names = ['도자박물관','도자박물관','목재박물관','목재박물관'];
  const inks = [mix(P.teal,P.charcoal,.6),P.navy,WOODS.walnut.base,mix(P.teal,P.charcoal,.5)];
  const captions = ['흙과 불의 이야기','청자 · 백자 특별전','나무의 시간을 만나다','숲에서 만나는 생활의 지혜'];
  const vase = (x,y,k,ink) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-8-24h16l-2 13c0 5 15 9 15 23 0 10-8 15-21 15s-21-5-21-15c0-14 15-18 15-23z" fill="${ink}"/><path d="M-16 6q16 8 32 0M-14 15q14 6 28 0" fill="none" stroke="${css(P.cream)}" stroke-width="2"/></g>`;
  const rings = (x,y,k,ink) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="23" fill="${css(P.butter)}" stroke="${ink}" stroke-width="3"/>${[7,12,18].map(r=>`<ellipse rx="${r}" ry="${r*.87}" fill="none" stroke="${ink}" stroke-width="2"/>`).join('')}<path d="M3 1l14-14M-8 15l-8 5" stroke="${ink}" stroke-width="2"/></g>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((name,i)=>{
    const y=i*64, ink=css(inks[i]);
    return `<rect y="${y}" width="512" height="64" fill="${css(P.cream)}"/><rect x="3" y="${y+3}" width="506" height="58" rx="5" fill="none" stroke="${ink}" stroke-width="3"/>${i<2?vase(39,y+32,.8,ink):rings(39,y+32,.8,ink)}<text x="293" y="${y+44}" text-anchor="middle" textLength="390" lengthAdjust="spacingAndGlyphs" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="44" fill="${ink}">${name}</text><text x="293" y="${y+57}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${ink}">${captions[i]}</text>`;
  }).join('')}</svg>`;
  const dark=css(P.charcoal), green=css(mix(P.teal,P.charcoal,.4));
  const details = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.cream)}"/>
    <rect x="5" y="5" width="118" height="150" rx="5" fill="${css(P.mint)}"/><text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${green}">흙의 기억</text>${vase(64,81,1.25,green)}<text x="64" y="137" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${green}">청자 · 백자전</text>
    <rect x="133" y="5" width="118" height="150" rx="5" fill="${css(P.butter)}"/><text x="192" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${dark}">나무의 시간</text>${rings(192,82,1.3,css(WOODS.walnut.base))}<text x="192" y="137" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${dark}">숲 · 생활 · 공예</text>
    ${['12-8','12-9','관람안내','개관중','09–18','전시실','사무실','분리수거'].map((t,i)=>{const x=(i%4)*64,y=160+Math.floor(i/4)*48;return `<rect x="${x+3}" y="${y+3}" width="58" height="42" rx="4" fill="${i===3?green:css(P.butter)}" stroke="${green}" stroke-width="2"/><text x="${x+32}" y="${y+29}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i<2?20:14}" fill="${i===3?css(P.cream):dark}">${t}</text>`;}).join('')}</svg>`;
  return [await drawing(signs,512,256),await drawing(details,256,256),await woodTexture('oak',{size:256,marks:false,seed:171}),await tileTexture(P.sand,{size:256,count:4,seed:171}),await roofTexture(P.steel,{size:256,rows:8,seed:171})];
}

function config(row, type, B) {
  if (!B) {
    const w=row.w-.5,d=row.d-1.125;
    return {w,d,z:-.3125,F:row.d/2-.875,R:-row.d/2+.25,top:3.38,portico:true};
  }
  if(type==='ceramic') return {w:9.16,d:4.976,z:-1.857,F:.631,R:-4.345,top:3.68,portico:true,upper:{x:-2.1068,z:-2.45412,w:3.8472,d:3.08512}};
  // The catalog rounds 8.38914 to 8.3891. Scale source z coordinates only by that rounding.
  const s=row.d/8.38914,F=1.81263*s,R=-row.d/2+.25;
  return {w:8.4432,d:F-R,z:(F+R)/2,F,R,top:3.68,portico:false,s,upper:{x:-1.941935,z:-1.75683*s,w:3.54615,d:3.56946*s}};
}

function label(M,x,y,z,w,h,index,facing='+z') {
  return cell(M.details,x,y,z,w,h,[(index%4)*64,160+Math.floor(index/4)*48,64,48],facing);
}

function door(M,x,z,height=1.92,width=1.05,facing='+z',stepReach=.45) {
  const first=allParts().length;
  // A frame with an actual leaf, recessed panels, hinges and a projecting pull handle.
  for(const s of [-1,1]) plain(M.trim,x+s*(width/2+.045),.16+height/2,z-.045,.09,height+.12,.15);
  plain(M.trim,x,.16+height+.045,z-.045,width+.18,.09,.15);
  plain(M.door,x,.16+height/2,z-.025,width,height,.055);
  for(const s of [-1,1]) {
    plain(M.woodDark,x+s*width*.22,.16+height/2,z+.010,.023,height-.18,.018);
    plain(M.brass,x+s*width*.08,.95,z+.045,.025,.29,.025);
    for(const y of [.45,height-.05]) plain(M.brass,x+s*(width/2-.035),y,z+.014,.045,.09,.025);
  }
  label(M,x,.16+height*.78,z+.014,.30,.15,3);
  plain(M.stone,x,.07,z+stepReach-.25,width+.24,.14,.32);
  plain(M.stone,x,.035,z+stepReach-.09,width+.39,.07,.18);
  if(facing==='-z') for(const p of allParts().slice(first)) transform(p,{rotY:180,about:[x,0,z]});
}

function lamp(M,x,y,z) {
  plain(M.edge,x,y,z+.025,.12,.23,.05);
  plain(M.edge,x,y+.035,z+.10,.075,.055,.18);
  soft(M.light,x,y-.005,z+.19,.15,.19,.13,.025);
  plain(M.edge,x,y+.11,z+.19,.19,.04,.17);
}

function window(M,x,y,z,w=1.05,h=1.3,facing='+z',exhibit=false,type='ceramic') {
  const first=allParts().length;
  // Opaque source back windows retain their clean celadon panes. New exhibit windows
  // have one translucent pane and genuinely modelled objects behind it.
  for(const s of [-1,1]) {
    plain(M.trim,x+s*(w/2+.034),y,z+.048,.068,h+.14,.10);
    plain(M.trim,x,y+s*(h/2+.035),z+.048,w+.14,.07,.10);
  }
  plain(M.trim,x,y,z+.063,.035,h,.038);
  plain(M.trim,x,y-.05,z+.063,w,.035,.038);
  plain(M.trim,x,y-h/2-.085,z+.04,w+.23,.07,.20);
  // Pane and frames are separated by a visible depth, never coplanar.
  if(exhibit) {
    plain(M.inner,x,y,z-.23,w,h,.045);
    for(const yy of [y-h/2+.22,y+.10]) plain(M.wood,x,yy,z-.10,w-.10,.055,.25);
    if(type==='ceramic') {
      for(let i=0;i<3;i++) vessel(M,i===1?M.celadon:M.porcelain,x+(i-1)*w*.28,y-h/2+.25,z-.10,.09,.25+i*.035);
    } else {
      for(let i=0;i<3;i++) cyl(M.woodDark,x+(i-1)*w*.28,y-h/2+.41,z-.09,.11,.32,'y',10);
      plain(M.woodDark,x,y+.27,z-.11,.55,.23,.11);
    }
    plain(M.glassBlend,x,y,z+.008,w,h,.015);
  } else plain(M.glass,x,y,z+.008,w,h,.015);
  if(facing==='-z') for(const p of allParts().slice(first)) transform(p,{rotY:180,about:[x,0,z]});
}

function vessel(M,mat,x,bottom,z,r=.16,h=.46) {
  const profile=[[.55,0],[.84,.06],[1,.36],[.88,.65],[.45,.80],[.42,1]];
  const vertices=[],faces=[],seg=8;
  for(const [rad,yy] of profile) for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;vertices.push([x+Math.cos(a)*r*rad,bottom+h*yy,z+Math.sin(a)*r*rad]);}
  for(let j=0;j<profile.length-1;j++) for(let i=0;i<seg;i++) {const n=(i+1)%seg;faces.push([j*seg+i,(j+1)*seg+i,(j+1)*seg+n,j*seg+n]);}
  geometry(mat,vertices,faces);
  cyl(M.soil,x,bottom+h-.006,z,r*.32,.008,'y',8);
  cyl(mat,x,bottom+h,z,r*.46,.035,'y',8);
}

function plant(M,x,z,small=false) {
  const r=small?.15:.23,h=small?.27:.39;
  cyl(M.clay,x,h/2,z,r,h);
  cyl(M.clay,x,h-.025,z,r+.022,.055);
  cyl(M.soil,x,h+.004,z,r*.84,.015);
  for(let i=0;i<5;i++) {
    const a=i*2.4,xx=x+Math.sin(a)*r*.62,zz=z+Math.cos(a)*r*.62;
    plain(M.green,xx,h+.17,zz,.035,.34,.035);
    const leaf=soft(i%2?M.green:M.sage,xx,h+.25+i*.025,zz,.17,.15,.095,.04);
    transform(leaf,{rotZ:Math.sin(a)*35,rotY:a*180/Math.PI,about:[xx,h+.25+i*.025,zz]});
  }
}

function bench(M,x,z) {
  for(const dx of [-.48,.48]) {
    plain(M.edge,x+dx,.21,z,.07,.42,.38);
    plain(M.edge,x+dx,.57,z-.17,.055,.60,.055);
  }
  for(let i=0;i<3;i++) plain(M.wood,x,.45,z-.16+i*.12,1.25,.065,.10);
  for(let i=0;i<2;i++) plain(M.wood,x,.66+i*.15,z-.19,1.25,.12,.05);
}

function bins(M,x,z) {
  for(let i=0;i<2;i++) {
    soft(i?M.accent:M.celadon,x+i*.39,.30,z,.32,.60,.30);
    plain(M.edge,x+i*.39,.62,z,.34,.055,.32);
    plain(M.edge,x+i*.39,.50,z+.157,.17,.065,.018);
    label(M,x+i*.39,.33,z+.158,.22,.15,7);
  }
}

function ac(M,x,z,y=2.2) {
  for(const dx of [-.35,.35]) plain(M.edge,x+dx,y-.29,z+.10,.055,.06,.22);
  soft(M.trim,x,y,z+.115,.94,.49,.20);
  cyl(M.edge,x-.20,y,z+.223,.175,.015,'z',12);
  for(let i=0;i<5;i++) plain(M.trim,x-.20,y-.12+i*.06,z+.239,.29,.015,.012);
  for(let i=0;i<5;i++) plain(M.edge,x+.23,y-.15+i*.065,z+.220,.24,.014,.014);
  plain(M.trim,x+.53,y-.23,z+.065,.07,.40,.07);
}

function walls(M,C) {
  const bottom=.18,top=C.top;
  plain(M.stone,0,.10,C.z,C.w+.15,.16,C.d+.15);
  plain(M.floor,0,.20,C.z,C.w-.08,.04,C.d-.08);
  // Keep real window/door openings so display objects sit inside, not on the glass.
  const fw=1.20,fh=2.17,ww=1.22,wh=1.36,wy=1.48,xw=C.w*.31;
  const frontHoles=[[-fw/2,fw/2,bottom,fh],[-xw-ww/2,-xw+ww/2,wy-wh/2,wy+wh/2],[xw-ww/2,xw+ww/2,wy-wh/2,wy+wh/2]];
  const backHoles=[[-C.w*.34-.40,-C.w*.34+.40,.765,1.915],[C.w*.34-.40,C.w*.34+.40,.765,1.915]];
  function face(z,holes) {
    const xs=[-C.w/2,...holes.flatMap(a=>a.slice(0,2)),C.w/2].sort((a,b)=>a-b);
    for(let i=0;i<xs.length-1;i++) {
      const x=(xs[i]+xs[i+1])/2,w=xs[i+1]-xs[i],hole=holes.find(a=>x>a[0]&&x<a[1]);
      if(!hole) plain(M.wall,x,(bottom+top)/2,z,w,top-bottom,.16);
      else {
        if(hole[2]>bottom) plain(M.wall,x,(bottom+hole[2])/2,z,w,hole[2]-bottom,.16);
        plain(M.wall,x,(top+hole[3])/2,z,w,top-hole[3],.16);
      }
    }
  }
  face(C.F-.08,frontHoles); face(C.R+.08,backHoles);
  for(const s of [-1,1]) {
    plain(M.wall,s*(C.w/2-.08),(bottom+top)/2,C.z,.16,top-bottom,C.d-.32);
    for(const z of [C.R+.08,C.F-.08]) plain(M.trim,s*(C.w/2-.11),1.75,z,.14,3.12,.17);
  }
  plain(M.trim,0,C.top-.12,C.z,C.w+.06,.16,C.d+.06);
  plain(M.inner,0,C.top-.19,C.z,C.w-.24,.055,C.d-.24);
  plain(M.light,0,C.top-.225,C.z,.9,.045,.5);
  for(const s of [-1,1]) {
    window(M,s*xw,wy,C.F+.006,ww,wh,'+z',true,M.type);
    window(M,s*C.w*.34,1.34,C.R-.075,.80,1.15,'-z');
  }
}

function portico(M,C,row,index) {
  const pw=C.w*.78,z=C.F+.35;
  plain(M.trim,0,3.05,z,pw,.20,1.05);
  for(const k of [-.3,-.1,.1,.3]) {
    plain(M.trim,C.w*k,1.55,C.F+.55,.15,2.80,.16);
    plain(M.stone,C.w*k,.12,C.F+.55,.22,.12,.23);
    plain(M.trim,C.w*k,2.91,C.F+.55,.22,.08,.23);
  }
  // Catalog entrance is an approach marker 17.5 cm beyond the original portico edge.
  // The A markers lie outside catalog bounds: leave that approach clear and preserve
  // the original physical leaf and portico instead of enlarging the footprint.
  door(M,row.entrance?.x||0,C.F+.155);
  sign(M,0,2.66,C.F+.16,2.38,.39,index);
  for(const s of [-1,1]) lamp(M,s*.80,2.12,C.F);
  const reach=Math.min(row.d/2-.015,C.F+.84);
  plain(M.floor,0,.025,(C.F+.16+reach)/2,1.32,.05,reach-C.F-.16);
}

function upper(M,C,row) {
  const U=C.upper;
  plain(M.stone,U.x,3.57,U.z,U.w+.15,.16,U.d+.15);
  plain(M.wall,U.x,4.15,U.z,U.w,1.00,U.d);
  hip(M,U.x,4.65,U.z,U.w+.40,U.d+.40);
  // A louvered attic window fits the existing raised pavilion.
  plain(M.accent,U.x,4.16,U.z+U.d/2+.015,.91,.43,.03);
  for(let i=0;i<5;i++) plain(M.trim,U.x,4.00+i*.075,U.z+U.d/2+.044,.81,.025,.028);
  // Small vents remain below the pavilion's original ridge height.
  const x=row.w*.32,z=C.R+.80;
  cyl(M.edge,x,3.99,z,.14,.37);
  cyl(M.edge,x,4.19,z,.23,.06);
  cyl(M.edge,x-.60,3.94,z+.35,.11,.27);
  cyl(M.edge,x-.60,4.09,z+.35,.18,.04);
}

function canopy(M,row) {
  // Source canopy: 45-degree slopes across x, an unaltered 7.328 m run along z.
  const z0=-2.733,z1=row.d/2;
  geometry(M.roof,[[-.55,3.15,z0],[-.55,3.15,z1],[0,3.70,z0],[0,3.70,z1],[.55,3.15,z0],[.55,3.15,z1]],[[0,1,3,2],[2,3,5,4]],1.5);
  for(const s of [-1,1]) {
    plain(M.edge,s*.55,3.10,(z0+z1)/2,.09,.12,z1-z0);
    // Slender new supports meet the original canopy eaves and leave the walk open.
    plain(M.edge,s*.55,1.55,z1-.20,.09,3.10,.09);
    plain(M.stone,s*.55,.055,z1-.20,.17,.11,.17);
  }
  cyl(M.edge,0,3.725,(z0+z1)/2,.05,z1-z0,'z',6);
}

function drum(M,C,row,index) {
  const s=C.s,z=2.01263*s,r=1.94194;
  cyl(M.drum,0,1.485,z,r,2.65,'y',24);
  // A shallow dome retains the source's 2.06194 m radius and 0.75 m rise.
  const R=2.06194,vertices=[],faces=[],seg=24,rings=5;
  for(let j=0;j<rings;j++) {
    const a=j/rings*Math.PI/2,rad=R*Math.cos(a),y=2.81+.75*Math.sin(a);
    for(let i=0;i<seg;i++){const t=i/seg*Math.PI*2;vertices.push([rad*Math.cos(t),y,z+rad*Math.sin(t)*s]);}
  }
  for(let j=0;j<rings-1;j++) for(let i=0;i<seg;i++){const n=(i+1)%seg;faces.push([j*seg+i,(j+1)*seg+i,(j+1)*seg+n,j*seg+n]);}
  const apex=vertices.length;vertices.push([0,3.56,z]);
  for(let i=0;i<seg;i++)faces.push([(rings-1)*seg+i,apex,(rings-1)*seg+(i+1)%seg]);
  geometry(M.roof,vertices,faces,1.5);
  cyl(M.edge,0,2.81,z,R,.11,'y',24);
  const dz=row.entrance.z;
  // The original drum's front doorway and sign stand proud of the curved masonry.
  plain(M.trim,0,1.02,dz-.11,1.18,1.78,.22);
  door(M,0,dz,1.68,.90,'+z',row.d/2-dz);
  const signZ=row.d/2;
  plain(M.accent,0,2.35,signZ-.071,1.51,.69,.13);
  cell(M.sign,0,2.35,signZ-.003,1.45,.36,[0,index*64,512,64],'+z',[512,256]);
  for(const a of [-.65,.65]) {
    const x=Math.sin(a)*r,zz=z+Math.cos(a)*r;
    const p=plain(M.wood,x,1.51,zz+.015,.15,2.26,.045);
    transform(p,{rotY:a*180/Math.PI,about:[x,1.51,zz+.015]});
  }
  // Wall lamps are attached beside the curved door opening.
  lamp(M,-.73,1.85,z+Math.sqrt(r*r-.73*.73));
  lamp(M,.73,1.85,z+Math.sqrt(r*r-.73*.73));
  const nx=1.06,nz=z+Math.sqrt(r*r-nx*nx),start=allParts().length;
  plain(M.accent,nx,1.46,nz+.022,.38,.26,.044);
  label(M,nx,1.46,nz+.047,.35,.23,1);
  for(const p of allParts().slice(start))transform(p,{rotY:Math.asin(nx/r)*180/Math.PI,about:[nx,1.46,nz]});
}

function streetDetails(M,C,row,B,type) {
  const round=B&&type==='timber',posterX=-C.w*(round?.40:.19),posterZ=C.F+.07;
  plain(M.accent,posterX,1.52,posterZ-.03,.66,1.03,.07);
  cell(M.details,posterX,1.52,posterZ+.011,.60,.94,type==='ceramic'?[0,0,128,160]:[128,0,128,160]);
  if(!round) {
    plain(M.accent,C.w*.18,1.85,C.F+.025,.38,.26,.05);
    label(M,C.w*.18,1.85,C.F+.055,.35,.23,type==='ceramic'?0:1);
  }
  // Furniture fits the existing porch recess: no added plaza or perimeter base.
  const z=C.F+.42;
  bench(M,C.w*.32,z);
  plant(M,-C.w*.43,z);
  plant(M,C.w*.44,z,true);
  bins(M,-C.w*.36,C.F+.45);
  // A modest side window and a wall-fastened awning fit under the existing eaves.
  const sideStart=allParts().length,sideX=C.w/2+.006,sideZ=C.z+.10;
  window(M,sideX,1.56,sideZ,1.28,1.18);
  const awning=plain(M.accent,sideX,2.33,sideZ+.10,1.49,.055,.23);
  transform(awning,{rotX:10,about:[sideX,2.33,sideZ]});
  for(let i=0;i<5;i++) {
    const stripe=plain(i%2?M.trim:M.accent,sideX+(i-2)*.28,2.363,sideZ+.10,.26,.008,.23);
    transform(stripe,{rotX:10,about:[sideX,2.33,sideZ]});
  }
  for(const dx of [-.60,.60])plain(M.edge,sideX+dx,2.29,sideZ+.055,.04,.11,.14);
  for(const p of allParts().slice(sideStart))transform(p,{rotY:90,about:[sideX,0,sideZ]});
  // Downpipes run to the floor and touch the wall via visible brackets.
  for(const x of [-C.w/2+.22,C.w/2-.22]) {
    cyl(M.edge,x,1.72,C.R-.065,.045,3.08);
    for(const y of [.5,2.6]) plain(M.trim,x,y,C.R-.037,.14,.055,.15);
    cyl(M.edge,x,.20,C.R-.12,.045,.15,'z');
  }
  const acStart=allParts().length;ac(M,0,C.R,2.50);
  for(const p of allParts().slice(acStart))transform(p,{rotY:180,about:[0,0,C.R]});
  // A real framed service door, step, handle and lamp on the rear wall.
  plain(M.inner,0,1.10,C.R-.01,1.03,2.1,.03);
  door(M,0,C.R-.025,1.85,.82,'-z',.20);
  label(M,0,1.86,C.R-.042,.39,.17,6,'-z');
  const first=allParts().length;lamp(M,.78,2.14,C.R);
  for(const p of allParts().slice(first)) {
    for(let i=2;i<p.positions.length;i+=3)p.positions[i]=C.R+(p.positions[i]-C.R)*.90;
    transform(p,{rotY:180,about:[.78,0,C.R]});
  }
  if(!B) {
    // A compact rear vent is seated on a small plinth on the existing hip slope.
    const x=C.w*.30,z=C.z-C.d*.30,y=3.38+.7*(1-2*Math.abs(z-C.z)/(C.d+.4));
    plain(M.edge,x,y+.12,z,.27,.30,.28);
    plain(M.edge,x,y+.30,z,.42,.07,.40);
  }
  if(type==='ceramic') {
    // Outdoor ceramic art and glazed celadon vessels on a solid exhibition plinth.
    plain(M.stone,-C.w*.19,.28,C.F+.35,.62,.56,.48);
    vessel(M,M.celadon,-C.w*.19,.56,C.F+.35,.22,.60);
  } else {
    const x=round?-2.12:-C.w*.19,z=round?3.20:C.F+.32;
    plain(M.woodDark,x,.25,z,.63,.50,.40);
    cyl(M.wood,x,.79,z,.24,.58,'y',12);
    // A circular cap maps the atlas's growth rings without square floating corners.
    const positions=[x,1.083,z],normals=[0,1,0],uvs=[192/256,82/256],indices=[];
    for(let i=0;i<12;i++) {
      const a=i/12*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      positions.push(x+.239*c,1.083,z+.239*s);normals.push(0,1,0);uvs.push((192+32*c)/256,(82+32*s)/256);
    }
    for(let i=0;i<12;i++)indices.push(0,1+(i+1)%12,1+i);
    allParts().push({material:M.details,positions,normals,uvs,indices,decal:true,box:{min:[x-.239,1.082,z-.239],max:[x+.239,1.084,z+.239]}});
  }
}

export async function makeMuseum(row,type) {
  const B=/-b-v1$/.test(row.short||row.id||'')||/·\s*B\s*·/.test(row.name||''),index=(type==='timber'?2:0)+(B?1:0),C=config(row,type,B);
  const materials=[],M={type};
  function color(key,c,k=1,a=1) {M[key]=materials.push({name:key,color:rgb(c,k,a),...(a<1?{alpha:'blend'}:{})})-1;}
  function tex(key,texture,c) {M[key]=materials.push({name:key,texture,...(c?{color:c}:{})})-1;}
  const wall=type==='ceramic'?(B?P.peach:P.butter):(B?[172,210,150]:P.butter);
  const accent=type==='ceramic'?(B?P.navy:P.teal):(B?P.teal:WOODS.walnut.base);
  color('wall',wall);color('trim',P.cream);color('inner',P.cream);
  color('drum',B?P.butter:P.cream);color('stone',P.sand,.88);
  color('accent',accent,.73);color('door',accent,.32);
  color('edge',mix(P.navy,P.teal,type==='ceramic'?.40:.70),.48);
  color('glass',[.3467*255,.624*255,.5583*255]);
  color('glassBlend',[.3467*255,.624*255,.5583*255],1,.52);
  color('brass',P.brass,.68);color('light',P.butter);color('clay',P.clay);
  color('green',P.teal,.58);color('sage',P.sage,.80);color('soil',WOODS.walnut.base,.42);
  color('celadon',P.teal,.9);color('porcelain',P.cream);
  tex('sign',0);tex('details',1);tex('wood',2);
  tex('woodDark',2,rgb(WOODS.walnut.base.map((v,i)=>v/WOODS.oak.base[i]*255),.86));
  tex('floor',3);
  tex('roof',4,rgb(type==='ceramic'?(B?P.navy:P.teal):mix(P.teal,P.navy,B?.65:.25),.55));
  walls(M,C);
  if(B) {
    plain(M.edge,0,3.745,C.z,C.w+.4,.13,C.d+.4);
    for(const s of [-1,1]) {
      plain(M.wall,s*(row.w/2-.05),3.82,C.z,.10,.28,C.d+.4);
      plain(M.wall,0,3.82,C.z+s*(C.d/2+.20),row.w-.10,.28,.10);
    }
    upper(M,C,row);
  } else hip(M,0,3.38,C.z,C.w+.4,C.d+.4);
  if(C.portico)portico(M,C,row,index);else drum(M,C,row,index);
  if(B&&type==='ceramic')canopy(M,row);
  streetDetails(M,C,row,B,type);
  return {materials,textures:await textureSet(),bake:{strength:.15}};
}
