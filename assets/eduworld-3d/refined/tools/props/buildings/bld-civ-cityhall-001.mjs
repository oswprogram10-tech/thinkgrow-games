// Preserve the original two-storey hall, four-column green pediment, dome,
// lantern, fountain, and flag garden. All fittings stay inside the catalog lot.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const M = { wall: 0, stone: 1, roof: 2, wood: 3, glass: 4, print: 5, ivory: 6, brass: 7, navy: 8, sage: 9, teal: 10, clay: 11, soil: 12, steel: 13, warm: 14, mint: 15, blush: 16, water: 17 };
const rgb = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).concat(1);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 4 };

async function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="1" y="1" width="510" height="78" rx="7" fill="${c.navy}"/>
      <rect x="7" y="7" width="498" height="66" rx="4" fill="none" stroke="${c.brass}" stroke-width="3"/>
      <text x="256" y="56" fill="${c.ivory}" font-size="47" letter-spacing="5">마을 시청사</text>
      <rect x="2" y="89" width="188" height="101" rx="5" fill="${c.cream}" stroke="${c.brass}" stroke-width="3"/>
      <text x="96" y="120" font-size="27" fill="${c.navy}">민원 안내</text>
      <text x="96" y="150" font-size="18" fill="${c.charcoal}">주민등록 · 생활 상담</text>
      <text x="96" y="177" font-size="19" fill="${c.charcoal}">09:00 – 18:00</text>
      <rect x="200" y="88" width="96" height="52" rx="6" fill="${c.navy}"/>
      <text x="248" y="125" font-size="35" fill="${c.ivory}">12-3</text>
      <rect x="200" y="148" width="96" height="44" rx="5" fill="${c.teal}"/>
      <text x="248" y="179" font-size="25" fill="${c.ivory}">민원실</text>
      <rect x="2" y="201" width="188" height="53" fill="${c.sky}"/>
      <text x="96" y="235" font-size="23" fill="${c.navy}">주민과 함께</text>
      <rect x="304" y="88" width="64" height="168" fill="${c.teal}"/>
      <g font-size="29" fill="${c.ivory}"><text x="336" y="122">열</text><text x="336" y="161">린</text><text x="336" y="200">마</text><text x="336" y="239">을</text></g>
    </g>
    <g transform="translate(200 200)">
      <rect width="56" height="56" fill="${c.ivory}"/>
      <circle cx="28" cy="28" r="23" fill="${c.butter}"/>
      <path d="M28 45V23M28 33Q12 34 13 17Q29 17 28 33M28 26Q28 10 43 12Q44 27 28 26" fill="${c.teal}" stroke="${c.teal}" stroke-width="3"/>
      <path d="M13 45H43" stroke="${c.navy}" stroke-width="3"/>
    </g>
    <g transform="translate(264 200)" fill="none" stroke="${c.navy}" stroke-width="3">
      <path d="M8 20L15 6L25 22M25 22L26 15M25 22L18 21M26 28L31 42L13 44M13 44L18 49M13 44L17 38M8 41L2 28L13 24M13 24L7 22M13 24L11 31"/>
    </g>
    <g transform="translate(376 88)">
      <rect width="136" height="168" fill="${c.sky}"/>
      <rect x="9" y="27" width="118" height="131" fill="${c.cream}"/>
      <rect x="13" y="63" width="110" height="6" fill="${c.sand}"/>
      <g fill="${c.navy}"><rect x="17" y="37" width="12" height="26"/><rect x="45" y="32" width="11" height="31"/><rect x="74" y="38" width="12" height="25"/></g>
      <g fill="${c.clay}"><rect x="31" y="34" width="11" height="29"/><rect x="59" y="40" width="11" height="23"/></g>
      <rect x="22" y="100" width="91" height="12" rx="3" fill="${c.sand}"/>
      <rect x="25" y="112" width="85" height="35" fill="${c.teal}"/>
      <rect x="44" y="77" width="38" height="23" rx="2" fill="${c.charcoal}"/>
      <rect x="48" y="80" width="30" height="16" fill="${c.sky}"/>
      <path d="M62 100V107" stroke="${c.charcoal}" stroke-width="4"/>
      <rect x="92" y="87" width="15" height="13" fill="${c.clay}"/>
      <path d="M99 88V71M99 82Q84 78 91 69M99 79Q113 71 105 65" stroke="${c.sage}" stroke-width="7" fill="none"/>
      <path d="M1 0H12V168H0M124 0H136V168H124" fill="${c.ivory}"/>
      <path d="M8 139L117 12M37 168L135 61" stroke="${c.white}" stroke-width="9" opacity=".24"/>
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

// Four economical roof slopes, with a short ridge hidden beneath the drum.
function hipRoof(x, y, z, w, d, h) {
  const a = w / 2, b = d / 2, r = .35;
  const faces = [
    [[-a,0,b],[a,0,b],[r,h,0],[-r,h,0]],
    [[a,0,b],[a,0,-b],[r,h,0]],
    [[a,0,-b],[-a,0,-b],[-r,h,0],[r,h,0]],
    [[-a,0,-b],[-a,0,b],[-r,h,0]],
  ];
  const p = { material: M.roof, positions: [], normals: [], uvs: [], indices: [], box: { min: [x-a,y,z-b], max: [x+a,y+h,z+b] } };
  for (const f of faces) {
    const u = f[1].map((v,k)=>v-f[0][k]), v = f[2].map((v,k)=>v-f[0][k]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], l = Math.hypot(...n), base = p.positions.length/3;
    for (const q of f) { p.positions.push(q[0]+x,q[1]+y,q[2]+z); p.normals.push(...n.map(t=>t/l)); p.uvs.push(q[0]/1.2,(q[2]+q[1])/1.2); }
    for (let i=1;i<f.length-1;i++) p.indices.push(base,base+i,base+i+1);
  }
  allParts().push(p);
}

// A softly faceted copper dome. The final small radius is enclosed by the lantern.
function dome(x, y, z) {
  const rings = [[.88,0],[.87,.16],[.78,.40],[.59,.65],[.34,.82],[.17,.90]], seg = 16;
  const p = { material: M.teal, positions: [], normals: [], uvs: [], indices: [], box: { min:[x-.88,y,z-.88],max:[x+.88,y+.90,z+.88] } };
  for (let j=0;j<rings.length;j++) {
    const [r,h] = rings[j], lo = rings[Math.max(0,j-1)], hi = rings[Math.min(rings.length-1,j+1)], dr = hi[0]-lo[0], dh = hi[1]-lo[1], l = Math.hypot(dr,dh);
    for(let i=0;i<=seg;i++) { const a=i/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a); p.positions.push(x+r*c,y+h,z+r*s); p.normals.push(dh*c/l,-dr/l,dh*s/l); p.uvs.push(i/seg,h); }
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i;p.indices.push(a,a+seg+2,a+1,a,a+seg+1,a+seg+2);}
  allParts().push(p);
  // Eight broad, low-contrast standing seams follow the same dome profile.
  const seam = {material:M.brass,positions:[],normals:[],uvs:[],indices:[],decal:true,box:{...p.box}};
  for(let s=0;s<8;s++)for(let j=0;j<rings.length-1;j++) {
    const base=seam.positions.length/3,a=s*Math.PI/4;
    for(const [k,side] of [[j,-1],[j,1],[j+1,1],[j+1,-1]]) {
      const [r,h]=rings[k],t=a+side*.009/r,lo=rings[Math.max(0,k-1)],hi=rings[Math.min(rings.length-1,k+1)],dr=hi[0]-lo[0],dh=hi[1]-lo[1],len=Math.hypot(dr,dh);
      seam.positions.push(x+(r+.003)*Math.cos(t),y+h+.002,z+(r+.003)*Math.sin(t));
      seam.normals.push(dh*Math.cos(t)/len,-dr/len,dh*Math.sin(t)/len);seam.uvs.push(side,h);
    }
    seam.indices.push(base,base+2,base+1,base,base+3,base+2);
  }
  allParts().push(seam);
}

// A single hollow frame omits the hidden back faces of four separate boxes.
function windowFrame(face, x, y, z, w, h) {
  const o = [[-w/2-.06,-h/2-.045],[w/2+.06,-h/2-.045],[w/2+.06,h/2+.045],[-w/2-.06,h/2+.045]];
  const q = [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
  const p = {material:M.ivory,positions:[],normals:[],uvs:[],indices:[],box:{min:[x-w/2-.06,y-h/2-.045,z+.025],max:[x+w/2+.06,y+h/2+.045,z+.085]}};
  const quad = (v,n) => {const b=p.positions.length/3;for(const a of v){p.positions.push(x+a[0],y+a[1],z+a[2]);p.normals.push(...n);p.uvs.push(a[0],a[1]);}p.indices.push(b,b+1,b+2,b,b+2,b+3);};
  for(let i=0;i<4;i++) {
    const j=(i+1)%4,a=o[i],b=o[j],c=q[j],d=q[i], n=[[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]][i];
    quad([[...a,.085],[...b,.085],[...c,.085],[...d,.085]],[0,0,1]);
    quad([[...b,.025],[...b,.085],[...a,.085],[...a,.025]],n);
    quad([[...d,.025],[...d,.085],[...c,.085],[...c,.025]],n.map(v=>-v));
  }
  allParts().push(p);
  transform(p,{rotY:face==='+x'?90:face==='-x'?-90:face==='-z'?180:0,about:[x,y,z]});
}

function windowOn(face, x, z, y, w = .52, h = .96, room = true) {
  const alongX = face === '+z' || face === '-z', nx = face === '+x' ? 1 : face === '-x' ? -1 : 0, nz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
  const fit = (mat,dx,dy,width,height,depth,out) => box(mat,x+(alongX?dx:nx*out),y+dy,z+(alongX?nz*out:dx),alongX?width:depth,height,alongX?depth:width);
  decal(M.navy,x+nx*.025,y,z+nz*.025,w+.10,h+.10,face);
  decal(M.glass,x+nx*.043,y,z+nz*.043,w,h,face);
  if(room) label([376,88,136,168],x+nx*.045,y-h*.19,z+nz*.045,w*.88,h*.57,face);
  windowFrame(face,x,y,z,w,h);
  // The transom rail needs only its visible front face.
  decal(M.ivory,x+nx*.099,y+.10,z+nz*.099,w,.035,face);
  fit(M.stone,0,-h/2-.08,w+.22,.09,.18,.057);
}

function plant(x, z, y = .18, s = 1, flower = false) {
  cylinder(M.clay,x,y+.12*s,z,.14*s,.24*s,tube);
  cylinder(M.clay,x,y+.235*s,z,.16*s,.055*s,tube);
  cylinder(M.soil,x,y+.267*s,z,.13*s,.012,tube);
  for(const [dx,dz,h] of [[-.06,0,.20],[.05,.02,.29],[0,-.05,.35]]) {
    roundedBox(M.sage,x+dx*s,y+(.27+h/2)*s,z+dz*s,.14*s,h*s,.14*s,.05*s,soft);
    if(flower) box(M.blush,x+dx*s,y+(.27+h)*s,z+dz*s,.07*s,.065*s,.075*s);
  }
}

export default async function make(row) {
  // The paved lot fixes exact width/depth; its lowest face is y=0.
  roundedBox(M.navy,0,.05,0,row.w,.10,row.d,.025,soft);
  box(M.sage,0,.115,0,4.98,.03,4.66);
  roundedBox(M.stone,0,.155,0,4.66,.05,4.36,.025,soft);
  box(M.wall,0,1.855,-.52,4.28,2.75,2.65,{uv:1.3,res:.85});
  box(M.stone,0,.335,-.52,4.42,.31,2.78,{uv:1.0});
  box(M.ivory,0,1.805,-.52,4.40,.105,2.77);
  box(M.ivory,0,3.205,-.52,4.47,.16,2.84);
  box(M.stone,0,3.30,-.52,4.57,.06,2.94);
  hipRoof(0,3.33,-.52,4.62,3.00,.55);
  for(const x of [-2.11,2.11])for(const z of [-1.815,.775])box(M.ivory,x,1.86,z,.13,2.68,.13);

  // Four front bays per floor preserve the original ordered civic facade.
  for(const y of [1.13,2.49])for(const x of [-1.74,-.99,.99,1.74])windowOn('+z',x,.805,y,.43,.91);
  windowOn('+z',0,.805,2.57,.62,.87,false);
  for(const x of [-2.14,2.14])for(const z of [-1.12,.16])for(const y of [1.13,2.49])windowOn(x>0?'+x':'-x',x,z,y,.61,.97);
  for(const x of [-1.45,-.40,.65])windowOn('-z',x,-1.845,2.49,.63,.97);
  for(const x of [-1.45,-.40])windowOn('-z',x,-1.845,1.13,.63,.97);

  // The entrance vestibule reaches the required +z footprint door plane.
  box(M.navy,0,1.345,1.59,1.04,2.13,1.66);
  for(const side of [-1,1]) {
    decal(M.glass,side*.522,1.36,1.59,1.48,1.86,side>0?'+x':'-x');
    for(const z of [.83,1.59,2.35])box(M.ivory,side*.537,1.36,z,.045,1.98,.045);
    for(const y of [.36,1.13,2.34])box(M.ivory,side*.537,y,1.59,.045,.055,1.59);
  }
  box(M.ivory,0,2.43,1.60,1.13,.10,1.70);
  box(M.navy,0,1.31,2.433,1.035,2.06,.030);
  for(const x of [-.245,.245]) {
    box(M.wood,x,1.32,2.445,.470,1.98,.006,{uv:.65});
    decal(M.glass,x,1.56,2.449,.365,1.30,'+z');
    box(M.brass,x,1.12,2.448,.34,.035,.003);
    box(M.brass,x+(x<0?.14:-.14),1.39,2.448,.024,.22,.003);
  }
  box(M.ivory,0,1.32,2.444,.026,2.02,.008);
  for(const x of [-.541,.541])box(M.ivory,x,1.35,2.424,.042,2.11,.05);
  box(M.ivory,0,2.39,2.424,1.12,.12,.05);
  label([200,148,96,44],0,2.39,2.45,.39,.16);
  // Side-entry steps descend from a front threshold wholly inside the lot.
  box(M.stone,0,.205,1.59,2.34,.05,1.72);
  box(M.stone,0,.235,2.15,1.26,.11,.60);
  for(const s of [-1,1]) {
    box(M.stone,s*.735,.215,2.13,.24,.07,.62);
    box(M.stone,s*.95,.195,2.13,.22,.03,.62);
  }
  for(const x of [-1.04,-.68,.68,1.04]) {
    box(M.stone,x,.325,2.08,.24,.19,.25);
    cylinder(M.ivory,x,1.68,2.08,.077,2.54,{seg:8,res:1.4});
    cylinder(M.brass,x,2.925,2.08,.088,.035,tube);
    box(M.ivory,x,2.995,2.08,.23,.11,.23);
  }
  box(M.ivory,0,3.12,1.65,2.30,.28,1.596);
  box(M.brass,0,3.275,1.65,2.34,.03,1.596);
  label([0,0,512,80],0,3.12,2.450,2.25,.35);
  prism(M.teal,M.wall,0,3.30,1.65,2.40,1.52,.57,{ridge:'z',slab:.055,res:8,uv:1.2});
  cylinder(M.brass,0,3.52,2.420,.12,.015,{axis:'z',seg:12,res:4});
  label([200,200,56,56],0,3.52,2.429,.19,.19);
  box(M.navy,0,2.54,2.38,.028,.16,.028);
  box(M.navy,0,2.65,2.38,.34,.075,.12);
  box(M.warm,0,2.604,2.391,.24,.035,.10);
  box(M.navy,-1.04,2.77,2.164,.28,.18,.03);
  label([200,88,96,52],-1.04,2.77,2.180,.26,.15);

  // Original roof drum, green dome, ivory lantern and tiny brass finial.
  cylinder(M.wall,0,4.02,-.52,.74,.59,{seg:12,res:4});
  cylinder(M.ivory,0,3.78,-.52,.78,.095,{seg:16,res:4});
  cylinder(M.ivory,0,4.335,-.52,.89,.095,{seg:16,res:4});
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4, p=decal(M.glass,0,4.02,.225,.17,.34,'+z');
    transform(p,{rotY:a*180/Math.PI,about:[0,4.02,-.52]});
  }
  dome(0,4.36,-.52);
  cylinder(M.brass,0,4.37,-.52,.89,.025,{seg:16,res:4});
  cylinder(M.ivory,0,5.385,-.52,.185,.27,{seg:8,res:4});
  cylinder(M.teal,0,5.535,-.52,.25,.055,{seg:8,res:4});
  const cap = {material:M.teal,positions:[],normals:[],uvs:[],indices:[],box:{min:[-.25,5.55,-.77],max:[.25,5.70,-.27]}};
  for(let i=0;i<8;i++) {
    const a=i/8*Math.PI*2,b=(i+1)/8*Math.PI*2,k=cap.positions.length/3;
    cap.positions.push(.25*Math.cos(a),5.55,-.52+.25*Math.sin(a),0,5.70,-.52,.25*Math.cos(b),5.55,-.52+.25*Math.sin(b));
    const n=[Math.cos((a+b)/2)*.52,.85,Math.sin((a+b)/2)*.52];for(let j=0;j<3;j++)cap.normals.push(...n);
    cap.uvs.push(0,0,.5,1,1,0);cap.indices.push(k,k+1,k+2);
  }
  allParts().push(cap);
  cylinder(M.brass,0,5.745,-.52,.018,.11,tube);

  // Keep the left fountain and right civic flag garden of the source model.
  cylinder(M.stone,-1.62,.235,1.50,.47,.11,tube);
  cylinder(M.ivory,-1.62,.335,1.50,.435,.11,tube);
  cylinder(M.water,-1.62,.396,1.50,.354,.015,tube);
  cylinder(M.ivory,-1.62,.53,1.50,.085,.27,tube);
  cylinder(M.brass,-1.62,.685,1.50,.12,.055,tube);
  cylinder(M.water,-1.62,.755,1.50,.035,.10,tube);
  roundedBox(M.stone,1.65,.24,1.65,.91,.12,.51,.025,soft);
  box(M.soil,1.65,.305,1.65,.79,.015,.40);
  for(const x of [1.38,1.80]) {
    cylinder(M.steel,x,1.23,1.65,.021,1.86,tube);
    cylinder(M.brass,x,2.18,1.65,.035,.06,tube);
    box(M.ivory,x+.13,2.045,1.65,.245,.20,.012);
    label([200,200,56,56],x+.13,2.045,1.657,.17,.17);
  }
  for(const x of [1.31,1.60,1.90])roundedBox(M.sage,x,.37,1.75,.21,.13,.18,.045,soft);

  // Neighbourhood notice box, banner and flowers close to the public entrance.
  box(M.navy,-2.05,.56,.99,.045,.76,.045);
  roundedBox(M.navy,-2.05,1.04,.99,.49,.63,.075,.025,soft);
  label([0,88,192,104],-2.05,1.16,1.029,.44,.27);
  label([0,200,192,56],-2.05,.88,1.029,.44,.15);
  box(M.ivory,2.19,2.43,-.49,.13,1.22,.45);
  label([304,88,64,168],2.257,2.43,-.49,.42,1.15,'+x');
  plant(-.99,1.06,.18,.80,true);
  plant(1.01,1.05,.18,.80,true);
  plant(-2.02,-2.08,.18,.78);

  // A slatted oak waiting bench has feet touching the paving.
  for(const x of [-1.58,-.76])for(const z of [-2.19,-1.99])box(M.navy,x,.385,z,.055,.41,.06);
  for(const z of [-2.20,-2.10,-2.00])box(M.wood,-1.17,.605,z,1.12,.055,.08,{uv:.75});
  for(const x of [-1.58,-.76])box(M.navy,x,.79,-1.97,.045,.45,.045);
  for(const y of [.76,.92])box(M.wood,-1.17,y,-1.97,1.12,.105,.045,{uv:.75});
  for(const [x,mat] of [[.80,M.teal],[1.26,M.navy]]) {
    roundedBox(mat,x,.46,-2.10,.34,.56,.34,.03,soft);
    box(M.ivory,x,.755,-2.10,.37,.045,.37);
    box(M.navy,x,.65,-2.276,.20,.065,.012);
    label([264,200,32,56],x,.47,-2.276,.12,.19,'-z');
  }

  // Bracketed AC, a service box, corner downpipes, gutters and two roof vents.
  for(const x of [1.08,1.65])box(M.steel,x,.835,-1.98,.045,.08,.28);
  roundedBox(M.ivory,1.36,1.105,-1.97,.79,.46,.24,.025,soft);
  cylinder(M.steel,1.20,1.105,-2.10,.155,.018,{axis:'z',seg:12,res:4});
  cylinder(M.navy,1.20,1.105,-2.113,.115,.009,{axis:'z',seg:12,res:4});
  for(const a of [0,45,90,135])transform(box(M.steel,1.20,1.105,-2.122,.25,.016,.010),{rotZ:a,about:[1.20,1.105,-2.122]});
  for(const y of [.96,1.03,1.10,1.17,1.24])box(M.steel,1.57,y,-2.10,.21,.017,.015);
  box(M.ivory,1.76,1.20,-1.865,.045,1.42,.065);
  box(M.steel,.38,.71,-1.875,.26,.38,.08);
  box(M.navy,.38,.81,-1.920,.15,.017,.015);
  for(const x of [-2.22,2.22]) {
    box(M.steel,x,3.30,-.52,.065,.09,2.86);
    cylinder(M.steel,x,1.77,-1.72,.029,3.00,{seg:6,res:4});
    box(M.steel,x,.29,-1.67,.065,.07,.14);
    for(const y of [.63,1.71,2.81])box(M.navy,x-Math.sign(x)*.02,y,-1.72,.13,.025,.077);
  }
  for(const x of [-1.14,1.14]) {
    box(M.stone,x,3.55,-1.36,.24,.32,.24);
    box(M.navy,x,3.735,-1.36,.33,.05,.33);
    for(const y of [3.54,3.62])box(M.steel,x,y,-1.487,.18,.023,.02);
  }

  return {
    materials: [
      {name:'Warm limestone render',texture:0}, {name:'Sandstone paving and sills',texture:1},
      {name:'Muted slate shingles',texture:2}, {name:'Oak civic entrance and bench',texture:3},
      {name:'Opaque reflected office glass',texture:4}, {name:'Korean civic signs and reception rooms',texture:5},
      ...[['ivory','Ivory cornices and columns'],['brass','Soft brass civic trim'],['navy','Navy street ironwork'],['sage','Sage planting'],['teal','Patinated copper dome'],['clay','Terracotta planters'],['charcoal','Potting soil'],['steel','Weathered zinc fittings'],['butter','Warm entrance lamp'],['mint','Mint accents'],['blush','Small pink flowers'],['sky','Fountain water']].map(([key,name])=>({name,color:rgb(P[key])})),
    ],
    textures: [await plasterTexture(P.cream,{size:256}),await concreteTexture(P.sand,{size:128,joint:.5}),await roofTexture(P.navy,{size:256,rows:7}),await woodTexture('oak',{size:128}),await glassTexture({tint:P.sky,size:128}),await signAtlas()],
    bake: {rays:48,far:.65,strength:.40},
  };
}
