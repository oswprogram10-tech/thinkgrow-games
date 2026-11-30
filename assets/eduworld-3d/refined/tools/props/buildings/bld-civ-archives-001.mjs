// Village archives: retain the source's offset single-storey hall, low green hip
// roof, rooftop scroll / ink / quill, and the hourglass in the right-hand court.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const M = { wall: 0, stone: 1, roof: 2, wood: 3, glass: 4, print: 5, ivory: 6, brass: 7, navy: 8, teal: 9, sage: 10, clay: 11, soil: 12, steel: 13, butter: 14, sky: 15, blush: 16, sand: 17 };
const rgb = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).concat(1);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 5 };

async function archiveAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, hex(value)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="1" y="1" width="510" height="94" rx="8" fill="${c.navy}"/>
      <rect x="6" y="6" width="500" height="84" rx="5" fill="none" stroke="${c.brass}" stroke-width="3"/>
      <text x="256" y="52" font-size="52" font-weight="bold" letter-spacing="2" fill="${c.ivory}">마을 역사 기록관</text>
      <text x="256" y="84" font-size="27" letter-spacing="4" fill="${c.butter}">&amp; 고문서 수장고</text>
      <rect x="258" y="106" width="92" height="62" rx="4" fill="${c.cream}" stroke="${c.brass}" stroke-width="2"/>
      <text x="304" y="125" font-size="17" fill="${c.navy}">열람 안내</text>
      <text x="304" y="144" font-size="13" fill="${c.charcoal}">10:00–18:00</text>
      <text x="304" y="161" font-size="12" fill="${c.charcoal}">월요일 휴관</text>
      <rect x="354" y="106" width="60" height="40" rx="4" fill="${c.navy}"/>
      <text x="384" y="134" font-size="23" fill="${c.ivory}">17-2</text>
      <rect x="354" y="156" width="60" height="30" rx="3" fill="${c.teal}"/>
      <text x="384" y="177" font-size="17" fill="${c.ivory}">열람중</text>
      <rect x="258" y="178" width="92" height="34" rx="4" fill="${c.navy}"/>
      <text x="304" y="202" font-size="20" fill="${c.ivory}">기록 기증</text>
      <rect x="418" y="178" width="92" height="34" rx="3" fill="${c.cream}"/>
      <text x="464" y="201" font-size="20" fill="${c.navy}">시간의 뜰</text>
      <rect x="258" y="222" width="76" height="32" fill="${c.teal}"/>
      <text x="296" y="245" font-size="20" fill="${c.ivory}">보존실</text>
      <rect x="386" y="222" width="60" height="32" fill="${c.navy}"/>
      <text x="416" y="245" font-size="19" fill="${c.ivory}">수장고</text>
      <rect x="450" y="222" width="60" height="32" fill="${c.cream}"/>
      <text x="480" y="244" font-size="18" fill="${c.navy}">기록관</text>
    </g>
    <g transform="translate(0 104)">
      <rect width="124" height="152" fill="${c.sky}"/>
      <rect x="8" y="22" width="108" height="122" fill="${c.cream}"/>
      <g fill="${c.sand}"><rect x="11" y="57" width="102" height="6"/><rect x="11" y="98" width="102" height="6"/><rect x="11" y="137" width="102" height="7"/></g>
      <g fill="${c.teal}"><rect x="17" y="30" width="17" height="27"/><rect x="62" y="32" width="19" height="25"/><rect x="88" y="71" width="19" height="27"/></g>
      <g fill="${c.clay}"><rect x="37" y="27" width="12" height="30"/><rect x="83" y="29" width="22" height="28"/><rect x="33" y="72" width="17" height="26"/></g>
      <g fill="${c.navy}"><rect x="51" y="30" width="9" height="27"/><rect x="17" y="68" width="13" height="30"/><rect x="54" y="70" width="14" height="28"/></g>
      <g fill="${c.ivory}"><rect x="20" y="37" width="10" height="5"/><rect x="67" y="38" width="10" height="5"/><rect x="90" y="36" width="10" height="5"/><rect x="37" y="79" width="9" height="5"/><rect x="92" y="78" width="11" height="5"/></g>
      <rect x="19" y="113" width="78" height="18" rx="3" fill="${c.butter}"/>
      <path d="M29 113V131M87 113V131M18 120H98" stroke="${c.brass}" stroke-width="2"/>
      <path d="M0 0H10V152H0M114 0H124V152H114" fill="${c.ivory}"/>
      <path d="M8 128L110 16M34 152L122 51" stroke="${c.white}" stroke-width="7" opacity=".25"/>
    </g>
    <g transform="translate(128 104)">
      <rect width="124" height="152" fill="${c.sky}"/>
      <rect x="11" y="24" width="103" height="90" rx="3" fill="${c.brass}"/>
      <rect x="16" y="29" width="93" height="80" fill="${c.cream}"/>
      <path d="M20 80Q35 52 55 66T103 45M28 103Q51 85 51 35M18 93L103 84" stroke="${c.teal}" stroke-width="4" fill="none"/>
      <g fill="${c.clay}"><rect x="28" y="44" width="12" height="10"/><rect x="65" y="75" width="13" height="11"/><rect x="87" y="53" width="11" height="11"/></g>
      <path d="M21 38H42M21 41H36M74 97H103" stroke="${c.navy}" stroke-width="2"/>
      <rect x="15" y="127" width="94" height="8" fill="${c.sand}"/>
      <rect x="22" y="119" width="37" height="8" fill="${c.teal}"/>
      <rect x="26" y="114" width="34" height="5" fill="${c.ivory}"/>
      <rect x="70" y="118" width="30" height="9" rx="2" fill="${c.butter}"/>
      <path d="M80 118V127M92 118V127" stroke="${c.brass}" stroke-width="2"/>
      <path d="M0 0H10V152H0M114 0H124V152H114" fill="${c.ivory}"/>
      <path d="M2 122L110 16M34 152L122 51" stroke="${c.white}" stroke-width="7" opacity=".25"/>
    </g>
    <g transform="translate(418 104)">
      <rect width="92" height="64" fill="${c.cream}"/>
      <path d="M12 13H77M12 24H71M12 35H64" stroke="${c.navy}" stroke-width="4"/>
      <path d="M58 64L62 46L75 47L79 64L68 58Z" fill="${c.clay}"/>
      <circle cx="68" cy="45" r="13" fill="${c.brass}"/>
      <path d="M63 45L67 49L75 40" fill="none" stroke="${c.ivory}" stroke-width="3"/>
    </g>
    <g transform="translate(338 222)" stroke="${c.ivory}" stroke-width="3" fill="none">
      <rect width="44" height="32" fill="${c.teal}" stroke="none"/>
      <path d="M12 13L18 5L25 14M25 14L26 9M25 14L20 14M28 17L33 26L22 28M22 28L26 30M22 28L24 23M17 27L7 23L10 15M10 15L7 18M10 15L14 18"/>
    </g>
  </svg>`, 512, 256);
}

function label(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 256;
  }
  return p;
}

// Small custom surfaces keep the historic hip and the hourglass inexpensive.
function surface(mat, faces) {
  const p = { material: mat, positions: [], normals: [], uvs: [], indices: [] };
  for (const f of faces) {
    const u = f[1].map((v, k) => v - f[0][k]), v = f[2].map((q, k) => q - f[0][k]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], len = Math.hypot(...n), base = p.positions.length / 3;
    for (const q of f) { p.positions.push(...q); p.normals.push(...n.map(t => t / len)); p.uvs.push(q[0] / 1.1, (q[1] + q[2]) / 1.1); }
    for (let i = 1; i < f.length - 1; i++) p.indices.push(base, base + i, base + i + 1);
  }
  p.box = { min: [0,1,2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0,1,2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  allParts().push(p);
  return p;
}

function hipRoof() {
  const a = [-2.30,2.94,1.82], b = [.90,2.94,1.82], c = [.90,2.94,-2.00], d = [-2.30,2.94,-2.00];
  const l = [-1.28,3.52,-.09], r = [-.12,3.52,-.09];
  surface(M.roof, [[a,b,r,l], [b,c,r], [c,d,l,r], [d,a,l]]);
  box(M.teal,-.70,2.921,-.09,3.20,.045,3.82);
  box(M.brass,-.70,3.525,-.09,1.23,.035,.065);
}

function lathe(mat, x, z, rings, seg = 10) {
  const p = { material: mat, positions: [], normals: [], uvs: [], indices: [] };
  for (let j = 0; j < rings.length; j++) {
    const [r, y] = rings[j], lo = rings[Math.max(0,j-1)], hi = rings[Math.min(rings.length-1,j+1)];
    const dr = hi[0]-lo[0], dy = hi[1]-lo[1], len = Math.hypot(dr,dy);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      p.positions.push(x+r*c,y,z+r*s); p.normals.push(dy*c/len,-dr/len,dy*s/len); p.uvs.push(i/seg,1-(y-rings[0][1])/(rings.at(-1)[1]-rings[0][1]));
    }
  }
  for (let j = 0; j < rings.length-1; j++) for (let i = 0; i < seg; i++) {
    const a = j*(seg+1)+i; p.indices.push(a,a+seg+2,a+1,a,a+seg+1,a+seg+2);
  }
  const r = Math.max(...rings.map(q => q[0]));
  p.box = { min: [x-r,rings[0][1],z-r], max: [x+r,rings.at(-1)[1],z+r] };
  allParts().push(p);
  return p;
}

function windowOn(face, x, z, y, w = .38, h = 1.52, exhibit = 0) {
  const alongX = face === '+z' || face === '-z', nx = face === '+x' ? 1 : face === '-x' ? -1 : 0, nz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
  const fit = (mat, dx, dy, width, height, depth, out) => box(mat, x+(alongX?dx:nx*out), y+dy, z+(alongX?nz*out:dx), alongX?width:depth, height, alongX?depth:width);
  decal(M.navy,x+nx*.011,y,z+nz*.011,w+.10,h+.10,face);
  decal(M.glass,x+nx*.022,y,z+nz*.022,w,h,face);
  label([exhibit?128:0,104,124,152],x+nx*.026,y-.10,z+nz*.026,w*.96,h*.80,face);
  for (const side of [-1,1]) fit(M.ivory,side*(w/2+.025),0,.055,h+.13,.105,.040);
  for (const top of [-1,1]) fit(M.ivory,0,top*(h/2+.025),w+.10,.055,.105,.040);
  fit(M.brass,0,.24,w,.025,.025,.100);
  fit(M.stone,0,-h/2-.09,w+.23,.095,.21,.055);
}

function plant(x, z, y, s = 1, flowers = false) {
  cylinder(M.clay,x,y+.13*s,z,.16*s,.26*s,tube);
  cylinder(M.clay,x,y+.255*s,z,.18*s,.055*s,tube);
  cylinder(M.soil,x,y+.287*s,z,.145*s,.012,tube);
  for (const [dx,dz,h] of [[-.075,0,.28],[.07,.02,.38],[0,-.055,.44]]) {
    const leaf = roundedBox(M.sage,x+dx*s,y+(.28+h/2)*s,z+dz*s,.15*s,h*s,.15*s,.055*s,soft);
    const lean = {rotZ:dx<0?14:-12,about:[x+dx*s,y+.28*s,z+dz*s]};
    transform(leaf,lean);
    if (flowers) transform(box(M.blush,x+dx*s,y+(.28+h)*s,z+dz*s,.075*s,.06*s,.075*s),lean);
  }
}

function scrollAndQuill() {
  box(M.stone,-.70,3.49,-.10,2.24,.38,1.44,{uv:1.2});
  box(M.ivory,-.70,3.675,-.10,2.29,.055,1.49);
  for (const y of [3.86,5.32]) {
    cylinder(M.wood,-1.10,y,0,.16,1.28,{axis:'x',seg:10,res:5,uv:.5});
    for (const x of [-1.80,-.40]) cylinder(M.brass,x,y,0,.105,.14,{axis:'x',seg:8,res:5});
  }
  roundedBox(M.ivory,-1.10,4.58,-.015,1.12,1.16,.075,.025,soft);
  for (const face of ['+z','-z']) label([418,104,92,64],-1.10,4.58,face==='+z'?.024:-.054,.96,.93,face);
  box(M.navy,-.08,3.915,-.10,.55,.43,.55);
  roundedBox(M.navy,-.08,3.985,-.10,.59,.27,.59,.045,soft);
  cylinder(M.brass,-.08,4.195,-.10,.225,.15,{seg:10,res:5});
  cylinder(M.navy,-.08,4.275,-.10,.175,.015,{seg:10,res:5});
  cylinder(M.brass,-.06,4.58,-.10,.025,.62,{seg:6,res:5});
  const outline = [[-.065,4.63],[.08,4.88],[.17,5.13],[.18,5.35],[.10,5.59],[-.03,5.88],[-.15,5.64],[-.24,5.41],[-.26,5.15],[-.20,4.91]];
  const front = outline.map(([x,y]) => [x,y,-.067]), back = outline.map(([x,y]) => [x,y,-.113]);
  surface(M.ivory,[front,[...back].reverse(),...outline.map((_,i) => [back[i],back[(i+1)%outline.length],front[(i+1)%outline.length],front[i]])]);
  for (const z of [-.059,-.120]) {
    box(M.sand,-.055,5.24,z,.019,1.02,.008);
    for (const y of [4.98,5.14,5.30,5.46,5.61]) for (const side of [-1,1]) {
      const len = y>5.5?.08:.13;
      transform(box(M.sand,-.055+side*len*.42,y,z,len,.012,.009),{rotZ:side*27,about:[-.055,y,z]});
    }
  }
}

function hourglass() {
  box(M.stone,1.54,.39,0,1.28,.14,3.36,{uv:1.0});
  cylinder(M.stone,1.54,.63,.08,.62,.34,{seg:8,res:5});
  for (const y of [.88,2.56]) cylinder(M.brass,1.54,y,.08,.52,.16,{seg:10,res:5});
  const bulb = [[.40,.96],[.35,1.12],[.20,1.40],[.075,1.70],[.075,1.78],[.20,2.06],[.35,2.33],[.40,2.48]];
  lathe(M.sky,1.54,.08,bulb);
  // Sand follows the opaque lower bulb's outside, so it remains visible in-game.
  const sandFaces = [], seg = 12;
  const sandPoint = (a, top) => {
    const y = top ? 1.16 + .20*Math.abs(Math.sin(a)) : .97;
    const r = (y<1.12 ? .40-(y-.96)*.05/.16 : .35-(y-1.12)*.15/.28) + .006;
    return [1.54+r*Math.cos(a),y,.08+r*Math.sin(a)];
  };
  for (let i = 0; i < seg; i++) {
    const a = i/seg*Math.PI*2, b = (i+1)/seg*Math.PI*2;
    sandFaces.push([sandPoint(a,false),sandPoint(a,true),sandPoint(b,true),sandPoint(b,false)]);
  }
  surface(M.butter,sandFaces);
  for (const profile of [bulb.slice(0,4),bulb.slice(4)]) {
    const faces = [], angle = .66, width = .032;
    const point = (q, side) => [1.54+(q[0]+.009)*Math.cos(angle+side*width),q[1],.08+(q[0]+.009)*Math.sin(angle+side*width)];
    for (let i = 0; i < profile.length-1; i++) faces.push([point(profile[i],-1),point(profile[i+1],-1),point(profile[i+1],1),point(profile[i],1)]);
    surface(M.ivory,faces);
  }
  cylinder(M.brass,1.54,1.74,.08,.11,.09,{seg:10,res:5});
  for (const x of [1.10,1.98]) for (const z of [-.09,.25]) cylinder(M.brass,x,1.72,z,.028,1.52,{seg:6,res:5});
  lathe(M.teal,1.54,.08,[[.20,2.64],[.17,2.76],[.10,2.84]]);
  cylinder(M.teal,1.54,2.839,.08,.10,.006,tube);
  cylinder(M.brass,1.54,2.645,.08,.21,.035,tube);
  box(M.brass,1.54,.635,.686,.66,.205,.064);
  label([418,178,92,34],1.54,.635,.720,.60,.17);
}

function streetFurniture() {
  // Slatted oak bench: all legs meet the paved court at y=.20.
  for (const x of [-2.03,-1.31]) for (const z of [1.89,2.10]) box(M.navy,x,.385,z,.045,.37,.045);
  for (const z of [1.88,1.99,2.10]) box(M.wood,-1.67,.59,z,.96,.055,.085,{uv:.6});
  for (const x of [-2.03,-1.31]) box(M.navy,x,.74,1.83,.045,.48,.045);
  for (const y of [.77,.92]) box(M.wood,-1.67,y,1.83,.96,.10,.045,{uv:.6});
  for (const x of [-2.04,-1.30]) box(M.navy,x,.72,1.98,.045,.035,.29);
  // Secure donation box, with a covered slot and a lock rather than shop stock.
  roundedBox(M.teal,-.88,.52,2.00,.38,.64,.29,.025,soft);
  box(M.navy,-.88,.735,2.150,.27,.045,.012);
  box(M.ivory,-.88,.78,2.145,.32,.035,.06);
  box(M.brass,-.75,.45,2.151,.022,.045,.012);
  label([258,178,92,34],-.88,.61,2.151,.33,.13);
  // A wall-mounted visitors' notice faces the hourglass court.
  roundedBox(M.wood,.810,1.87,1.05,.105,.64,.51,.018,soft);
  label([258,106,92,62],.864,1.87,1.05,.45,.54,'+x');
  plant(1.67,1.38,.46,.88,true);
  plant(-1.98,-2.02,.20,.65);
  for (const [x,mat] of [[1.25,M.teal],[1.81,M.navy]]) {
    roundedBox(mat,x,.71,-1.20,.36,.50,.36,.025,soft);
    box(M.ivory,x,.985,-1.20,.39,.05,.39);
    box(M.navy,x,.86,-1.389,.23,.045,.015);
    label([338,222,44,32],x,.69,-1.390,.18,.14,'-z');
  }
}

function services() {
  // Supported condenser, insulated line and sealed storage door at the rear.
  for (const x of [-1.87,-1.29]) box(M.steel,x,.67,-1.99,.045,.08,.27);
  roundedBox(M.ivory,-1.58,.94,-1.99,.81,.46,.25,.025,soft);
  cylinder(M.steel,-1.72,.94,-2.124,.16,.018,{axis:'z',seg:12,res:5});
  cylinder(M.navy,-1.72,.94,-2.138,.125,.010,{axis:'z',seg:12,res:5});
  for (const a of [0,45,90,135]) transform(box(M.steel,-1.72,.94,-2.149,.27,.016,.010),{rotZ:a,about:[-1.72,.94,-2.149]});
  for (const y of [.80,.87,.94,1.01,1.08]) box(M.steel,-1.34,y,-2.124,.18,.018,.016);
  box(M.ivory,-1.07,1.30,-1.895,.055,1.15,.07);
  box(M.ivory,-1.125,.82,-1.94,.15,.055,.065);
  for (const x of [-2.25,.84]) {
    box(M.steel,x,2.942,-.09,.07,.075,3.70);
    cylinder(M.steel,x,1.62,-1.78,.029,2.59,{seg:6,res:5});
    box(M.steel,x,.32,-1.74,.065,.07,.14);
    for (const y of [.61,1.57,2.55]) box(M.navy,x-Math.sign(x)*.025,y,-1.78,.14,.027,.077);
  }
  for (const x of [-1.87,.48]) {
    box(M.stone,x,3.15,-1.18,.22,.34,.22);
    box(M.navy,x,3.345,-1.18,.30,.05,.30);
    for (const y of [3.24,3.29]) box(M.steel,x,y,-1.297,.16,.025,.018);
    // Raised louvres on the exposed sides are readable above the pitched roof.
    for (const y of [3.22,3.28]) box(M.steel,x+(x<0?-.116:.116),y,-1.18,.018,.024,.15);
  }
  box(M.navy,-.10,1.23,-1.875,.76,1.82,.045);
  box(M.teal,-.10,1.23,-1.906,.66,1.72,.022);
  box(M.brass,-.32,1.28,-1.925,.025,.19,.024);
  for (const y of [.58,.69,.80]) box(M.steel,-.10,y,-1.926,.44,.025,.015);
  label([386,222,60,32],-.10,1.73,-1.926,.42,.22,'-z');
  box(M.stone,-.10,.255,-1.99,.93,.11,.32);
  box(M.steel,.49,1.21,-1.90,.22,.34,.10);
  label([258,222,76,32],.49,1.23,-1.952,.19,.08,'-z');
}

export default async function make(row) {
  // The low, centred lot fixes the exact catalog footprint and the ground plane.
  roundedBox(M.navy,0,.055,0,row.w,.11,row.d,.025,soft);
  roundedBox(M.stone,0,.155,0,4.72,.09,4.32,.025,{...soft,uv:1.2});
  box(M.stone,-.70,.44,-.09,3.04,.48,3.66,{uv:1.2});
  roundedBox(M.wall,-.70,1.63,-.09,2.92,2.62,3.54,.035,{seg:1,res:.80,uv:1.3});
  box(M.ivory,-.70,2.855,-.09,3.08,.17,3.70);
  for (const x of [-2.12,.72]) for (const z of [-1.82,1.64]) box(M.ivory,x,1.70,z,.10,2.18,.10);
  hipRoof();
  // Tall archive display windows retain the source's vertical rhythm.
  for (const [x,e] of [[-1.72,0],[-1.07,1]]) windowOn('+z',x,1.682,1.61,.37,1.48,e);
  for (const [z,e] of [[-1.20,0],[-.10,1],[1.00,0]]) windowOn('-x',-2.162,z,1.63,.40,1.52,e);
  for (const [z,e] of [[-1.11,0],[.90,1]]) windowOn('+x',.762,z,1.65,.40,1.49,e);
  for (const x of [-1.65,-.94]) windowOn('-z',x,-1.862,2.10,.35,.64,0);
  // Main Korean sign, set below the same green roof's eave.
  roundedBox(M.wood,-.70,2.674,1.805,2.86,.48,.13,.028,soft);
  label([0,0,512,96],-.70,2.674,1.872,2.79,.447);
  for (const x of [-1.98,.58]) cylinder(M.brass,x,2.674,1.880,.018,.010,{axis:'z',seg:6,res:5});
  // A compact vestibule connects the historic offset doorway to the catalog entrance.
  box(M.wall,0,1.33,1.94,1.08,2.02,.54,{uv:1.3});
  for (const side of [-1,1]) {
    decal(M.glass,side*.542,1.63,1.945,.38,1.15,side>0?'+x':'-x');
    for (const z of [1.73,2.17]) box(M.ivory,side*.56,1.60,z,.045,1.40,.045);
    for (const y of [.90,2.29]) box(M.ivory,side*.56,y,1.95,.045,.05,.48);
  }
  box(M.navy,0,1.33,2.216,1.035,2.06,.025);
  box(M.wood,0,1.33,2.235,.90,1.98,.014,{uv:.65});
  decal(M.glass,0,1.72,2.244,.70,.97,'+z');
  box(M.brass,0,.57,2.247,.72,.17,.009);
  for (const x of [-.50,.50]) box(M.ivory,x,1.35,2.229,.065,2.10,.055);
  box(M.ivory,0,2.37,2.229,1.13,.09,.055);
  box(M.brass,0,1.25,2.251,.64,.035,.014);
  box(M.brass,.31,1.48,2.251,.025,.22,.014);
  label([354,156,60,30],0,2.37,2.258,.34,.16);
  box(M.stone,0,.26,2.045,1.12,.12,.43);
  for (const side of [-1,1]) {
    box(M.stone,side*.65,.225,2.045,.20,.05,.43);
    box(M.stone,side*.84,.2125,2.045,.18,.025,.43);
  }
  roundedBox(M.teal,0,2.47,1.975,1.30,.10,.56,.022,soft);
  box(M.butter,0,2.407,2.12,.68,.028,.12);
  box(M.brass,0,2.433,2.245,1.25,.025,.025);
  for (const x of [-.45,.45]) transform(box(M.brass,x,2.32,1.81,.025,.22,.025),{rotX:-35,about:[x,2.32,1.81]});
  box(M.navy,-.67,2.22,1.785,.055,.20,.25);
  roundedBox(M.brass,-.67,2.25,1.93,.25,.09,.18,.018,soft);
  box(M.butter,-.67,2.192,1.93,.19,.04,.13);
  box(M.navy,-.67,1.985,1.725,.34,.20,.10);
  label([354,106,60,40],-.67,1.985,1.778,.31,.177);

  scrollAndQuill();
  hourglass();
  streetFurniture();
  services();

  return {
    materials: [
      {name:'Warm archive plaster',texture:0}, {name:'Sandstone plinth and paving',texture:1},
      {name:'Patinated green roof tiles',texture:2}, {name:'Walnut doors and scroll rollers',texture:3},
      {name:'Opaque reflected archive glass',texture:4}, {name:'Korean archive signboard and exhibits',texture:5},
      ...[['ivory','Ivory frames and parchment'],['brass','Muted brass fittings'],['navy','Ink and civic ironwork'],['teal','Teal painted metal'],['sage','Sage foliage'],['clay','Terracotta pots'],['charcoal','Soil'],['steel','Zinc services'],['butter','Warm entrance light'],['sky','Sky accents'],['blush','Blush flowers'],['sand','Quill veins']].map(([key,name]) => ({name,color:rgb(P[key])})),
    ],
    textures: [await plasterTexture(P.cream,{size:256}),await concreteTexture(P.sand,{size:128,joint:.5}),await roofTexture(P.teal,{size:256,rows:6}),await woodTexture('walnut',{size:128}),await glassTexture({tint:P.sky,size:128}),await archiveAtlas()],
    bake: {rays:48,far:.65,strength:.38},
  };
}
