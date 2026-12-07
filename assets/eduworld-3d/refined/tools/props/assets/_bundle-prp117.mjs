// Mission props: preserve each original's silhouette, +z front, and per-part colors.
// Original materials are white; the authoritative colors below were decoded from
// each model's own linear COLOR_0 accessor, not inferred from another variant.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'mission-collectible-001': { gold: [0.701102, 0.467784, 0.149960] },
  'mission-collectible-002': { ivory: [1, 0.938686, 0.737910], red: [0.799103, 0.152926, 0.116971] },
  'mission-collectible-003': { wood: [0.584078, 0.313989, 0.124772], purple: [0.407240, 0.287441, 0.564712] },
  'mission-switch-003': { ivory: [1, 0.938686, 0.737910], cyan: [0.165132, 0.603827, 0.623960] },
  'mission-switch-001': { ivory: [1, 0.938686, 0.737910], red: [0.799103, 0.152926, 0.116971] },
  'mission-switch-002': { ivory: [1, 0.938686, 0.737910], navy: [0.034340, 0.070360, 0.124772], orange: [0.830770, 0.376262, 0.138432] },
};
const M = { IVORY:0, RED:1, WOOD:2, GEM:3, CYAN:4, GOLD:5, NAVY:6, ORANGE:7, RUBBER:8,
  STEEL:9, PRINT:10, ETCH:11, EDGE:12, FACET:13, GRAIN:14, CYANDARK:15, REDDARK:16, ORANGEDARK:17 };
const low = { seg:1, res:2, uv:0.18 };
const rgb = a => a.map(v => {v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;});
const tint = (a,k=1) => [...a.map(v=>Math.min(1,v*k)),1];
const R = (m,x,y,z,w,h,d,r=.003,seg=1) => roundedBox(m,x,y,z,w,h,d,r,{...low,seg});
const B = (m,x,y,z,w,h,d) => box(m,x,y,z,w,h,d,{uv:.18});
const C = (m,x,y,z,r,h,axis='y',seg=12,bevel=.001) => cylinder(m,x,y,z,r,h,{axis,seg,bevel,res:2,uv:.16});
function bounds(part) {
  part.box={min:[0,1,2].map(k=>Math.min(...part.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...part.positions.filter((_,i)=>i%3===k)))};
  return part;
}
function mesh(material,positions,normals,uvs,indices,extra={}) {
  const p=bounds({material,positions,normals,uvs,indices,...extra});allParts().push(p);return p;
}

// Eight-sided rounded ring profile: real hollow geometry for the key and scroll ends.
function ring(material,cx,cy,cz,rx,ry,ix,iy,depth,segments=40) {
  const p=[],n=[],u=[],ids=[],b=Math.min(depth*.18,.0035);
  const profile=[[0,-depth/2+b],[.12,-depth/2],[.88,-depth/2],[1,-depth/2+b],[1,depth/2-b],[.88,depth/2],[.12,depth/2],[0,depth/2-b]];
  for(let j=0;j<=profile.length;j++) {
    const [f,z]=profile[j%profile.length],prev=profile[(j+profile.length-1)%profile.length],next=profile[(j+1)%profile.length];
    const dr=(next[0]-prev[0])*(rx-ix),dz=next[1]-prev[1],nl=Math.hypot(dr,dz)||1;
    for(let i=0;i<=segments;i++) {
      const a=i/segments*Math.PI*2,c=Math.cos(a),s=Math.sin(a),radx=ix+(rx-ix)*f,rady=iy+(ry-iy)*f;
      p.push(cx+radx*c,cy+rady*s,cz+z);
      const nx=c/radx,ny=s/rady,nr=Math.hypot(nx,ny);n.push(nx/nr*dz/nl,ny/nr*dz/nl,-dr/nl);
      u.push(i/segments,j/profile.length);
    }
  }
  for(let j=0;j<profile.length;j++)for(let i=0;i<segments;i++) {const k=j*(segments+1)+i;ids.push(k,k+1,k+segments+2,k,k+segments+2,k+segments+1);}
  return mesh(material,p,n,u,ids);
}
function disk(material,cx,y,cz,r,segments=32,tile=null) {
  const p=[cx,y,cz],n=[0,1,0],uv=[.5,.5],ids=[];
  for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;p.push(cx+r*Math.cos(a),y,cz+r*Math.sin(a));n.push(0,1,0);uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));}
  for(let i=0;i<segments;i++)ids.push(0,i+2,i+1);
  const part=mesh(material,p,n,uv,ids,{decal:true});if(tile)crop(part,tile);return part;
}
function scrollEnd(cx,cy,cz,r,side) {
  const p=[cx,cy,cz],n=[0,0,side],uv=[.5,.5],ids=[],segments=28;
  for(let i=0;i<=segments;i++) {
    const a=i/segments*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    p.push(cx+r*c,cy+r*s,cz);n.push(0,0,side);uv.push(.5+side*.5*c,.5-.5*s);
  }
  for(let i=0;i<segments;i++)ids.push(...(side>0?[0,i+1,i+2]:[0,i+2,i+1]));
  return crop(mesh(M.PRINT,p,n,uv,ids,{decal:true}),T.ROLL);
}
const T = {
  MAP:[0,0,256,256], KEY:[256,0,128,64], SPECIMEN:[256,64,256,64],
  BAND:[384,0,128,64], STEP:[256,128,256,64], PUSH:[256,192,128,64], TURN:[384,192,128,64],
  BUTTON:[0,256,128,128], DIAL:[128,256,256,256], TREAD:[384,256,64,256],
  SCREW:[448,256,64,64], ROLL:[0,384,128,128], HAND:[448,320,64,64], WOODMARK:[448,384,64,128],
};
function crop(part,tile) {
  const [x,y,w,h]=tile;
  for(let i=0;i<part.uvs.length;i+=2){part.uvs[i]=(x+.5+part.uvs[i]*(w-1))/512;part.uvs[i+1]=(y+.5+part.uvs[i+1]*(h-1))/512;}
  return part;
}
const print=(tile,x,y,z,w,h,facing='up')=>crop(decal(M.PRINT,x,y,z,w,h,facing),tile);
async function atlas() {
  const font='Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif';
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff8df"/>
    <g stroke-linecap="round" stroke-linejoin="round">
      <rect x="8" y="8" width="240" height="240" rx="4" fill="#fff8df" stroke="#cfbb8b" stroke-width="2"/>
      <g stroke="#e7d8b2" stroke-width="1">${[40,80,120,160,200].map(v=>`<path d="M${v} 16V240M16 ${v}H240"/>`).join('')}</g>
      <path d="M14 186 Q58 138 72 170T129 140T177 76T243 38" fill="none" stroke="#a6cbd0" stroke-width="14"/>
      <path d="M20 210Q62 170 81 186T142 156T189 93T238 66" fill="none" stroke="#9ab795" stroke-width="5"/>
      <path d="M43 184L75 153L103 154L142 103L185 109L207 65" fill="none" stroke="#ca7c62" stroke-width="3" stroke-dasharray="5 5"/>
      <g fill="#8ba47d" stroke="#68856c" stroke-width="1"><path d="M48 77l14-23 15 23zM66 86l15-25 15 25zM181 202l13-24 14 24z"/></g>
      <g fill="#fff8df" stroke="#aa8d5d" stroke-width="2"><rect x="41" y="150" width="17" height="15"/><path d="M38 151l12-12 12 12"/><circle cx="207" cy="65" r="9"/></g>
      <path d="M207 58v14m-7-7h14" stroke="#cb795f" stroke-width="2"/>
      <g fill="#5d6558" font-family="${font}" text-anchor="middle"><text x="128" y="35" font-size="16">탐험 지도</text><text x="50" y="183" font-size="11">출발</text><text x="208" y="94" font-size="11">도착</text></g>
      <path d="M217 165v44m-14-22h28m-14-22-6 16h12z" fill="none" stroke="#a89166" stroke-width="2"/>
      <text x="217" y="160" text-anchor="middle" fill="#8c7955" font-size="13" font-family="${font}">북</text>
      <path d="M24 226h45m-45-3v6m22-6v6m23-6v6" stroke="#a89166" stroke-width="2"/>
      <rect x="256" width="128" height="64" fill="#dab66c"/><text x="320" y="45" text-anchor="middle" font-family="${font}" font-size="38" font-weight="bold" fill="#8a682c">01</text>
      <rect x="384" width="128" height="64" fill="#e76d60"/><path d="M390 7h116M390 57h116" stroke="#f9b09d" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="448" y="42" font-family="${font}" text-anchor="middle" font-size="25" fill="#fff8df">탐험</text>
      <rect x="256" y="64" width="256" height="64" fill="#fff8df"/><rect x="260" y="68" width="248" height="56" rx="4" fill="none" stroke="#b68d58" stroke-width="2"/>
      <text x="384" y="97" font-family="${font}" text-anchor="middle" font-size="22" fill="#705537">자연 표본 · 03</text><text x="384" y="117" font-family="${font}" text-anchor="middle" font-size="13" fill="#9c7d55">조심조심 옮겨요</text>
      <rect x="256" y="128" width="256" height="64" fill="#fff8df"/><text x="384" y="171" font-family="${font}" text-anchor="middle" font-size="33" font-weight="bold" fill="#4d8e8f">밟아 주세요</text>
      <rect x="256" y="192" width="256" height="64" fill="#fff8df"/><text x="320" y="236" font-family="${font}" text-anchor="middle" font-size="32" font-weight="bold" fill="#b45d52">눌러요</text><text x="448" y="236" font-family="${font}" text-anchor="middle" font-size="32" font-weight="bold" fill="#344b63">돌려요</text>
      <rect x="0" y="256" width="128" height="128" fill="#e76d60"/><circle cx="64" cy="320" r="57" fill="none" stroke="#d75c50" stroke-width="2"/><path d="M64 278v25m-10-9 10 10 10-10" fill="none" stroke="#fff0cf" stroke-width="4"/>
      <text x="64" y="342" font-family="${font}" text-anchor="middle" font-size="25" fill="#fff0cf">누름</text>
      <rect x="128" y="256" width="256" height="256" fill="#fff8df"/><path d="M172 383a84 84 0 0 1 168 0" fill="none" stroke="#8a969d" stroke-width="3"/>
      ${Array.from({length:9},(_,i)=>{const a=Math.PI+i/8*Math.PI,x=256+Math.cos(a)*84,y=383+Math.sin(a)*84;return `<path d="M${x} ${y}l${Math.cos(a)*11} ${Math.sin(a)*11}" stroke="#53697b" stroke-width="3"/>`;}).join('')}
      <path d="M328 324l11 6-2-13" fill="none" stroke="#53697b" stroke-width="3"/>
      <g fill="#53697b" font-family="${font}" font-size="16" text-anchor="middle"><text x="170" y="420">닫힘</text><text x="340" y="420">열림</text></g>
      <rect x="384" y="256" width="64" height="256" fill="#fff8df"/>
      ${Array.from({length:16},(_,i)=>`<path d="M393 ${265+i*15}h46" stroke="#e8dec2" stroke-width="2"/>`).join('')}
      <rect x="448" y="256" width="64" height="64" fill="#c99863"/><circle cx="480" cy="288" r="13" fill="#a58453" stroke="#dec18a" stroke-width="2"/><path d="M472 288h16m-8-8v16" stroke="#745c3b" stroke-width="3"/>
      <rect x="0" y="384" width="128" height="128" fill="#fff8df"/><path d="M64 448c-5-11-18-3-13 8s28 7 27-9-32-25-43-7 8 41 30 38 38-26 29-48-42-29-61-10-9 59 22 69" fill="none" stroke="#cfba86" stroke-width="3"/>
      <rect x="448" y="320" width="64" height="64" fill="#71cccf"/><path d="M480 372v-39m-12 12 12-12 12 12" fill="none" stroke="#e6f4df" stroke-width="5"/>
      <rect x="448" y="384" width="64" height="128" fill="#c99863"/><path d="M455 398q20-8 48-1m-51 15q25 6 53 0m-48 46q20-7 42-2m-45 39q30 6 50-2" fill="none" stroke="#d8ad78" stroke-width="1.5"/>
    </g></svg>`,512,512);
}
async function surfaces(source) {
  // These four exact textures are shared by all six GLBs. Color factors carry
  // the original linear colors; white material textures cannot shift their hues.
  const ivory=source.ivory||rgb(PALETTE.ivory),red=source.red||rgb(PALETTE.clay),wood=source.wood||rgb(PALETTE.sand),gem=source.purple||rgb(PALETTE.lilac);
  const cyan=source.cyan||rgb(PALETTE.teal),gold=source.gold||rgb(PALETTE.brass),navy=source.navy||rgb(PALETTE.navy),orange=source.orange||rgb(PALETTE.peach);
  const mat=(name,color,texture=0,k=1)=>({name,color:tint(color,k),texture});
  return {
    materials:[mat('Original ivory · shell / paper',ivory),mat('Original coral · band / cap',red),mat('Original warm tan · crate',wood,1),mat('Original purple · specimen',gem),mat('Original turquoise · tread body',cyan),mat('Original brass · key',gold,2),mat('Original navy · rotary body',navy),mat('Original orange · hand grip',orange),{name:'Recessed rubber',color:tint(rgb(PALETTE.charcoal))},mat('Small fasteners',rgb(PALETTE.steel),2),{name:'Shared Korean print atlas',texture:3},mat('Brass engraving',gold,2,.62),mat('Ivory seam shadow',ivory,0,.84),mat('Specimen facet',gem,0,1.10),mat('Wood joinery shadow',wood,1,.77),mat('Turquoise recessed detail',cyan,0,.7),mat('Coral molded seam',red,0,.78),mat('Orange grip seam',orange,0,.82)],
    textures:[await paintTexture([255,255,255],{size:128,seed:117,chips:1}),await woodTexture({base:[255,255,255],grain:.04},{size:128,seed:117,marks:true}),await metalTexture([255,255,255],{size:128,seed:117}),await atlas()],
    bake:{rays:32,far:.075,strength:.20},
  };
}
function key(row) {
  const rx=row.w/2,ry=.1502,cy=row.h-ry;
  ring(M.GOLD,0,cy,0,rx,ry,rx-.036,ry-.036,.050,48);
  // Fine circular engraving on both faces, plus the softly polished outer lip.
  for(const side of [-1,1])ring(M.ETCH,0,cy,side*.0255,rx-.010,ry-.010,rx-.0125,ry-.0125,.001,48);
  R(M.GOLD,0,.15,0,.045,.30,.045,.005,2);
  for(const y of [.04,.10])R(M.GOLD,.06,y,0,.12,.035,.045,.004,2);
  R(M.GOLD,0,.173,0,.062,.015,.048,.004);
  R(M.GOLD,0,.190,0,.055,.009,.046,.003);
  for(const side of [-1,1]) {
    R(M.ETCH,-.007,.245,side*.0225,.004,.082,.0005,.0002);
    R(M.GOLD,.010,.242,side*.0229,.0016,.073,.0005,.0002);
    print(T.KEY,0,.142,side*.0229,.026,.026,side>0?'+z':'-z');
    for(const y of [.04,.10])R(M.ETCH,.078,y-.007,side*.0226,.061,.0016,.0005,.0002);
    // A pair of tiny stamped guide dots on the bow collar.
    for(const x of [-.019,.019])C(M.ETCH,x,.173,side*.0242,.002,.0005,'z',8,.0001);
  }
}
function mapBundle() {
  // An ivory rolled sheet, with the original centered coral band across z.
  R(M.IVORY,0,.076,0,.3972,.0336,.28,.005);
  R(M.IVORY,0,.055,0,.390,.025,.275,.004);
  for(const side of [-1,1]) {
    ring(M.IVORY,side*.1986,.0464,0,.0464,.0464,.025,.025,.28,28);
    scrollEnd(side*.1986,.0464,.1403,.043,1);
    scrollEnd(side*.1986,.0464,-.1403,.043,-1);
  }
  print(T.MAP,0,.0930,0,.385,.259);
  // Thin stacked paper edges at the front and back.
  for(const z of [-.1406,.1406])for(const y of [.062,.070,.079])B(M.EDGE,0,y,z,.366,.001,.0007);
  R(M.RED,0,.0996,0,.070,.0148,.290,.002,1);
  print(T.BAND,0,.1073,0,.060,.096);
  for(const side of [-1,1])for(let j=0;j<12;j++)B(M.IVORY,side*.028,.10715,-.129+j*.023,.0015,.0003,.008);
  // The band turns down at the sheet edges, without changing its original red top.
  for(const side of [-1,1])R(M.RED,0,.087,side*.143,.068,.027,.004,.001);
}
function specimen() {
  R(M.WOOD,0,.025,0,.400,.05,.300,.004);
  for(const x of [-.175,.175])for(const z of [-.125,.125])R(M.WOOD,x,.13,z,.035,.26,.035,.004);
  for(let j=0;j<3;j++) {
    const y=.0933+j*.0533;
    for(const z of [-.15,.15])R(M.WOOD,0,y,z,.4,.051,.025,.003);
    for(const x of [-.2,.2])R(M.WOOD,x,y,0,.025,.051,.3,.003);
  }
  // Recessed carrying slots, corner nails and short end-grain wear marks.
  for(const side of [-1,1]) {
    R(M.GRAIN,side*.2125,.198,0,.0005,.018,.096,.005);
    for(const z of [-.117,.117])for(const y of [.094,.20]) {
      C(M.ETCH,side*.2129,y,z,.005,.0016,'x',8,.0002);
      print(T.SCREW,side*.2138,y,z,.012,.012,side>0?'+x':'-x');
    }
    for(const x of [-.17,.17])for(const y of [.094,.20]) {
      C(M.ETCH,x,y,side*.1629,.005,.0016,'z',8,.0002);
      print(T.SCREW,x,y,side*.1638,.012,.012,side>0?'+z':'-z');
    }
    print(T.WOODMARK,side*.09,.15,side*.1629,.052,.08,side>0?'+z':'-z');
  }
  print(T.SPECIMEN,0,.151,.1631,.164,.043,'+z');
  // A thin packing pad supports the same single purple specimen as the original.
  R(M.IVORY,0,.052,0,.313,.006,.218,.002);
  const p=[],n=[],uv=[],ids=[],levels=[[.054,.60],[.10,1],[.185,.78],[.25,.17]],seg=7;
  const point=(level,i)=>{const [y,r]=levels[level],a=i/seg*Math.PI*2+.18;return [.132*r*Math.cos(a),y,.093*r*Math.sin(a)];};
  for(let j=0;j<levels.length-1;j++)for(let i=0;i<seg;i++) {
    const a=point(j,i),b=point(j,(i+1)%seg),c=point(j+1,(i+1)%seg),d=point(j+1,i);
    for(const tri of [[a,c,b],[a,d,c]]) {
      const ab=tri[1].map((v,k)=>v-tri[0][k]),ac=tri[2].map((v,k)=>v-tri[0][k]),normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...normal);
      const base=p.length/3;p.push(...tri.flat());for(let k=0;k<3;k++){n.push(...normal.map(v=>v/len));uv.push(tri[k][0]*5,tri[k][1]*5);}ids.push(base,base+1,base+2);
    }
  }
  mesh(M.GEM,p,n,uv,ids);
  const capP=[0,.25,0],capN=[0,1,0],capUV=[.5,.5],capI=[];
  for(let i=0;i<=seg;i++){capP.push(...point(3,i%seg));capN.push(0,1,0);capUV.push(.5+.5*Math.cos(i/seg*Math.PI*2),.5+.5*Math.sin(i/seg*Math.PI*2));}
  for(let i=0;i<seg;i++)capI.push(0,i+2,i+1);
  mesh(M.FACET,capP,capN,capUV,capI);
}
function screw(x,y,z,r=.006) {
  C(M.STEEL,x,y,z,r,.0018,'y',8,.0003);
  B(M.RUBBER,x,y+.0010,z,r*1.30,.00035,.0011);
}
function switchBase(tile) {
  R(M.IVORY,0,.035,0,.4,.07,.36,.009,2);
  // Shallow housing joint, two edge vents and four captive mounting screws.
  for(const side of [-1,1]) {
    B(M.EDGE,0,.022,side*.1794,.342,.0016,.0015);
    for(const x of [-.11,.11])B(M.EDGE,x,.036,side*.1795,.029,.002,.0015);
  }
  for(const x of [-.176,.176])for(const z of [-.154,.154])screw(x,.0705,z);
  print(tile,0,.0703,.162,.140,.026);
  for(const x of [-.15,.15])for(const z of [-.13,.13])R(M.RUBBER,x,.004,z,.030,.008,.027,.003);
}
function footplate() {
  switchBase(T.STEP);
  R(M.CYANDARK,0,.074,0,.329,.009,.289,.004);
  R(M.CYAN,0,.101,0,.34,.058,.3,.007,2);
  for(const x of [-.1,0,.1]) {
    R(M.IVORY,x,.135,0,.035,.010,.220,.003);
    print(T.TREAD,x,.1402,0,.029,.205);
  }
  for(const x of [-.148,.148])for(const z of [-.129,.129])screw(x,.1303,z,.004);
  print(T.HAND,0,.1303,-.128,.024,.025);
  for(const side of [-1,1])for(const x of [-.05,.05])R(M.CYANDARK,x,.092,side*.1497,.028,.003,.001,.0004);
}
function button() {
  switchBase(T.PUSH);
  C(M.REDDARK,0,.077,0,.140,.014,'y',32,.002);
  // The actual top face carries the print, so no floating or over-height decal.
  cylinder(M.RED,0,.1035,0,.140,.053,{axis:'y',seg:32,bevel:.007,res:2,uv:.18,caps:false});
  disk(M.PRINT,0,.13,0,.133,32,T.BUTTON);
  for(let i=0;i<12;i++) {
    const a=i/12*Math.PI*2;
    const rib=R(M.REDDARK,0,.0845,.139,.003,.008,.0012,.0004);
    transform(rib,{rotY:a*180/Math.PI,about:[0,.0845,0]});
  }
}
function rotary() {
  switchBase(T.TURN);
  disk(M.PRINT,0,.0703,0,.148,40,T.DIAL);
  C(M.NAVY,0,.115,0,.100,.09,'y',24,.005);
  for(let i=0;i<16;i++) {
    const rib=R(M.NAVY,0,.115,.100,.008,.046,.003,.001);
    transform(rib,{rotY:i*22.5,about:[0,.115,0]});
  }
  R(M.ORANGE,0,.18,0,.240,.070,.060,.008,2);
  R(M.IVORY,0,.215,0,.005,.0004,.034,.00015);
  for(const side of [-1,1]) {
    R(M.ORANGEDARK,side*.105,.180,0,.0018,.042,.053,.0008);
    for(const x of [-.088,.088]) {
      C(M.STEEL,x,.18,side*.030,.004,.001,'z',8,.0002);
      B(M.RUBBER,x,.18,side*.0306,.005,.001,.0004);
    }
    R(M.IVORY,0,.179,side*.0301,.005,.036,.0007,.0002);
    for(const x of [-.069,-.051,-.033,.033,.051,.069])R(M.ORANGEDARK,x,.18,side*.0301,.0013,.034,.0005,.0002);
  }
}
function exactFit(row) {
  // Recalculate actual coordinates: kit decal boxes intentionally include AO padding.
  const parts=allParts();parts.forEach(bounds);
  const min=[0,1,2].map(k=>Math.min(...parts.map(p=>p.box.min[k]))),max=[0,1,2].map(k=>Math.max(...parts.map(p=>p.box.max[k])));
  const goal=[row.w,row.h,row.d],scale=goal.map((v,k)=>v/(max[k]-min[k]));
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-min[k])*scale[k]-(k===1?0:goal[k]/2);
    for(let i=0;i<p.normals.length;i+=3){const n=[0,1,2].map(k=>p.normals[i+k]/scale[k]),len=Math.hypot(...n)||1;for(let k=0;k<3;k++)p.normals[i+k]=n[k]/len;}
    bounds(p);
  }
  const points=parts.reduce((n,p)=>n+p.positions.length/3,0);
  if(points>6000)throw new Error(`prp117 point budget exceeded: ${points}`);
}
export default async function make(row) {
  const source=SOURCE[row.short];if(!source)throw new Error(`Not a prp117 asset: ${row.short}`);
  const surfacesForRow=await surfaces(source);
  const create={ 'mission-collectible-001':key,'mission-collectible-002':mapBundle,'mission-collectible-003':specimen,'mission-switch-003':footplate,'mission-switch-001':button,'mission-switch-002':rotary }[row.short];
  create(row);exactFit(row);return surfacesForRow;
}
