// Central carillon: retain the small cream hall, clay hip roof, offset four-clock
// tower, open bell lantern, navy spire, side chimes and front-right fountain.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const M = { wall: 0, stone: 1, roof: 2, wood: 3, glass: 4, print: 5,
  ivory: 6, brass: 7, navy: 8, sage: 9, teal: 10, clay: 11,
  charcoal: 12, steel: 13, butter: 14, mint: 15, blush: 16, sky: 17, grey: 18 };
const soft = { seg: 1, res: 10 };
const tube = { seg: 8, res: 5 };
const rgb = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).concat(1);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const ATLAS = { sign: [0, 0, 512, 80], clock: [0, 96, 128, 128], room: [136, 88, 128, 160], notice: [272, 88, 120, 120], number: [400, 88, 104, 48], door: [400, 144, 104, 40], recycle: [404, 192, 48, 56], fountain: [0, 232, 128, 24] };

async function artwork() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const marks = Array.from({ length: 60 }, (_, i) => {
    const a = i * Math.PI / 30, r = i % 5 ? 51 : 47;
    return `<path d="M${64 + Math.sin(a) * r} ${64 - Math.cos(a) * r}L${64 + Math.sin(a) * 55} ${64 - Math.cos(a) * 55}" stroke="${c.navy}" stroke-width="${i % 5 ? 1 : 2.6}"/>`;
  }).join('');
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1, a = n * Math.PI / 6;
    return `<text x="${64 + Math.sin(a) * 39}" y="${68 - Math.cos(a) * 39}" font-size="13" fill="${c.navy}">${n}</text>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="1" y="1" width="510" height="78" rx="8" fill="${c.navy}"/>
      <rect x="7" y="6" width="498" height="68" rx="5" fill="none" stroke="${c.brass}" stroke-width="3"/>
      <text x="256" y="36" font-size="39" letter-spacing="4" fill="${c.ivory}">중앙 카리용</text>
      <text x="256" y="67" font-size="27" letter-spacing="3" fill="${c.butter}">시계탑 &amp; 분수 광장</text>
      <g transform="translate(0 96)"><circle cx="64" cy="64" r="63" fill="${c.ivory}"/>${marks}${nums}
        <path d="M64 64L44 47M64 64L91 43" fill="none" stroke="${c.navy}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="64" cy="64" r="4" fill="${c.brass}"/>
      </g>
      <g transform="translate(136 88)">
        <rect width="128" height="160" fill="${c.sky}"/>
        <rect x="10" y="18" width="108" height="133" fill="${c.cream}"/>
        <path d="M15 74H114M15 122H114" stroke="${c.sand}" stroke-width="8"/>
        <rect x="23" y="33" width="35" height="39" rx="3" fill="${c.navy}"/>
        <circle cx="40" cy="48" r="12" fill="${c.ivory}"/>
        <path d="M40 48V39M40 48L48 51M40 62V69" stroke="${c.brass}" stroke-width="3"/>
        <circle cx="40" cy="68" r="3" fill="${c.brass}"/>
        <rect x="71" y="43" width="32" height="29" fill="${c.clay}"/>
        <path d="M78 63V48L94 45V60" fill="none" stroke="${c.ivory}" stroke-width="3"/>
        <circle cx="75" cy="65" r="4" fill="${c.ivory}"/><circle cx="91" cy="63" r="4" fill="${c.ivory}"/>
        <g fill="${c.teal}"><rect x="22" y="90" width="11" height="28"/><rect x="48" y="85" width="12" height="33"/><rect x="83" y="88" width="13" height="30"/></g>
        <g fill="${c.clay}"><rect x="35" y="94" width="11" height="24"/><rect x="63" y="91" width="15" height="27"/></g>
        <rect x="20" y="135" width="87" height="9" rx="3" fill="${c.sand}"/>
        <path d="M0 0H12V160H0M116 0H128V160H116" fill="${c.ivory}"/>
        <path d="M7 128L115 12M28 157L126 53" stroke="${c.white}" stroke-width="9" opacity=".22"/>
      </g>
      <rect x="273" y="89" width="118" height="118" rx="7" fill="${c.cream}" stroke="${c.brass}" stroke-width="3"/>
      <text x="332" y="115" font-size="17" fill="${c.navy}">오늘의 카리용</text>
      <path d="M286 127H378" stroke="${c.brass}" stroke-width="2"/>
      <text x="332" y="149" font-size="15" fill="${c.navy}">12:00 · 15:00</text>
      <text x="332" y="175" font-size="12" fill="${c.navy}">분수와 함께</text>
      <text x="332" y="193" font-size="12" fill="${c.navy}">잠시 쉬어가요</text>
      <rect x="400" y="88" width="104" height="48" rx="6" fill="${c.navy}"/>
      <text x="452" y="122" font-size="32" fill="${c.ivory}">01-1</text>
      <rect x="400" y="144" width="104" height="40" rx="5" fill="${c.teal}"/>
      <text x="452" y="173" font-size="26" fill="${c.ivory}">안내실</text>
      <rect x="0" y="232" width="128" height="24" rx="3" fill="${c.navy}"/>
      <text x="64" y="251" font-size="20" fill="${c.ivory}">분수 광장</text>
    </g>
    <g transform="translate(404 192)" fill="none" stroke="${c.ivory}" stroke-width="3.5" stroke-linejoin="round">
      <path d="M11 21L20 6L31 23M31 23L31 14M31 23L23 22M35 29L43 43H23M23 43L29 49M23 43L30 37M17 43H5L14 27M14 27L5 30M14 27L17 35"/>
    </g>
  </svg>`, 512, 256);
}

function label(rect, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face), [u, v, a, b] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 256;
  }
  return p;
}

// Small bespoke convex roofs keep the original hip/pyramid silhouette cheaply.
function hip(material, x, y, z, w, d, h, ridge = .15) {
  const a = w / 2, b = d / 2;
  const faces = [
    [[-a, 0, b], [a, 0, b], [ridge, h, 0], [-ridge, h, 0]],
    [[a, 0, b], [a, 0, -b], [ridge, h, 0]],
    [[a, 0, -b], [-a, 0, -b], [-ridge, h, 0], [ridge, h, 0]],
    [[-a, 0, -b], [-a, 0, b], [-ridge, h, 0]],
  ];
  const p = { material, positions: [], normals: [], uvs: [], indices: [], box: { min: [x-a, y, z-b], max: [x+a, y+h, z+b] } };
  for (const f of faces) {
    const u = f[1].map((v, k) => v-f[0][k]), v = f[2].map((v, k) => v-f[0][k]);
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]], len = Math.hypot(...n), base = p.positions.length / 3;
    for (const q of f) { p.positions.push(x+q[0], y+q[1], z+q[2]); p.normals.push(...n.map(v => v/len)); p.uvs.push(q[0]/1.1, (q[2]+q[1])/1.1); }
    for (let i = 1; i < f.length-1; i++) p.indices.push(base, base+i, base+i+1);
  }
  allParts().push(p);
}

// A few low-segment turned profiles give bells and hollow fountain rims.
function lathe(material, x, y, z, profile, seg = 12) {
  const radius = Math.max(...profile.map(p => p[0]));
  const p = { material, positions: [], normals: [], uvs: [], indices: [], box: { min: [x-radius, y+Math.min(...profile.map(q => q[1])), z-radius], max: [x+radius, y+Math.max(...profile.map(q => q[1])), z+radius] } };
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], lo = profile[Math.max(0, j-1)], hi = profile[Math.min(profile.length-1, j+1)];
    const dr = hi[0]-lo[0], dh = hi[1]-lo[1], len = Math.hypot(dr, dh) || 1;
    for (let s = 0; s <= seg; s++) {
      const a = s/seg*Math.PI*2, c = Math.cos(a), sn = Math.sin(a);
      p.positions.push(x+r*c, y+h, z+r*sn); p.normals.push(dh*c/len, -dr/len, dh*sn/len); p.uvs.push(s/seg, h);
    }
  }
  for (let j = 0; j < profile.length-1; j++) for (let s = 0; s < seg; s++) {
    const k = j*(seg+1)+s; p.indices.push(k, k+seg+2, k+1, k, k+seg+1, k+seg+2);
  }
  allParts().push(p);
  return p;
}

function bell(x, top, z, r, h) {
  lathe(M.brass, x, top-h, z, [[r,0],[r,.06*h],[r*.77,.18*h],[r*.57,.64*h],[r*.35,.92*h],[.012,h]], 10);
  cylinder(M.navy, x, top-h+.012, z, r*.80, .012, { seg: 10, res: 5 });
  cylinder(M.brass, x, top-h+.005, z, r*.13, h*.24, tube);
  cylinder(M.brass, x, top+.038, z, r*.10, .10, tube);
}

function clock(face, x, z) {
  const y = 3.05, angle = face === '+x' ? 90 : face === '-x' ? -90 : face === '-z' ? 180 : 0;
  const rim = cylinder(M.brass, x, y, z+.034, .435, .068, { axis: 'z', seg: 20, res: 5 });
  transform(rim, { rotY: angle, about: [x, y, z] });
  const p = { material: M.print, positions: [x,y,z+.070], normals: [0,0,1], uvs: [64/512,160/256], indices: [], box: { min:[x-.394,y-.394,z+.069],max:[x+.394,y+.394,z+.071] } };
  for (let i=0; i<=32; i++) {
    const a=i/32*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
    p.positions.push(x+.394*c,y+.394*s,z+.070);p.normals.push(0,0,1);p.uvs.push((64+c*63)/512,(160-s*63)/256);
    if(i<32)p.indices.push(0,i+1,i+2);
  }
  allParts().push(p);transform(p,{rotY:angle,about:[x,y,z]});
}

function windowOn(face, x, y, z, w, h, room = true) {
  const start = allParts().length, angle = face === '+x' ? 90 : face === '-x' ? -90 : face === '-z' ? 180 : 0;
  decal(M.navy,x,y,z+.012,w+.13,h+.13,'+z');
  decal(M.glass,x,y,z+.026,w,h,'+z');
  if(room)label(ATLAS.room,x,y-.04,z+.028,w*.93,h*.90);
  for(const sx of [-1,1])box(M.ivory,x+sx*(w/2+.025),y,z+.05,.055,h+.12,.075);
  for(const sy of [-1,1])box(M.ivory,x,y+sy*(h/2+.026),z+.05,w+.12,.055,.075);
  box(M.ivory,x,y+.15,z+.065,w,.037,.045);
  box(M.stone,x,y-h/2-.10,z+.07,w+.25,.10,.22);
  for(const p of allParts().slice(start))transform(p,{rotY:angle,about:[x,y,z]});
}

function plant(x, z, scale = 1, flowers = false) {
  const y = .30;
  cylinder(M.clay,x,y+.13*scale,z,.17*scale,.26*scale,tube);
  cylinder(M.clay,x,y+.255*scale,z,.19*scale,.055*scale,tube);
  cylinder(M.charcoal,x,y+.285*scale,z,.15*scale,.012,tube);
  for(const [dx,dz,h] of [[-.075,0,.23],[.065,.03,.32],[0,-.06,.39]]) {
    roundedBox(M.sage,x+dx*scale,y+(.28+h/2)*scale,z+dz*scale,.17*scale,h*scale,.16*scale,.055*scale,soft);
    if(flowers)box(M.blush,x+dx*scale,y+(.28+h)*scale,z+dz*scale,.075*scale,.065*scale,.075*scale);
  }
}

function ripple(x, y, z, r, width = .014) {
  const p={material:M.sky,positions:[],normals:[],uvs:[],indices:[],decal:true,box:{min:[x-r,y-.001,z-r],max:[x+r,y+.001,z+r]}};
  for(let i=0;i<=24;i++)for(const rr of [r-width,r]){const a=i/24*Math.PI*2;p.positions.push(x+rr*Math.cos(a),y,z+rr*Math.sin(a));p.normals.push(0,1,0);p.uvs.push(i/24,rr/r);}
  for(let i=0;i<24;i++){const k=i*2;p.indices.push(k,k+2,k+1,k+1,k+2,k+3);}
  allParts().push(p);
}

function waterStream(x, z, angle) {
  const seg=6, path=[[.35,1.205],[.40,1.18],[.45,.99],[.48,.78],[.49,.542]], p={material:M.sky,positions:[],normals:[],uvs:[],indices:[],box:{min:[x-.52,.542,z-.52],max:[x+.52,1.205,z+.52]}};
  for(const [r,y] of path)for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,rr=.021;p.positions.push(x+r*Math.cos(angle)+rr*Math.cos(a),y,z+r*Math.sin(angle)+rr*Math.sin(a));p.normals.push(Math.cos(a),0,Math.sin(a));p.uvs.push(i/seg,y);}
  for(let j=0;j<path.length-1;j++)for(let i=0;i<seg;i++){const k=j*(seg+1)+i;p.indices.push(k,k+seg+2,k+1,k,k+seg+1,k+seg+2);}
  allParts().push(p);
}

export default async function make(row) {
  // These paving edges, the ground face, and the finial fix the exact catalog size.
  roundedBox(M.grey,0,.09,0,row.w,.18,row.d,.025,soft);
  box(M.stone,0,.24,0,5.04,.12,4.64,{uv:1.2,res:1.05});
  box(M.wall,-.90,1.325,-.45,2.90,2.05,2.60,{uv:1.2,res:.8});
  box(M.stone,-.90,.44,-.45,3.00,.28,2.70,{uv:1.2});
  box(M.ivory,-.90,2.30,-.45,3.06,.10,2.76);
  box(M.navy,-.90,2.375,-.45,3.18,.055,2.88);
  hip(M.roof,-.90,2.40,-.45,3.18,2.88,.65,.16);
  for(const x of [-2.30,.50])for(const z of [-1.70,.80])box(M.ivory,x,1.43,z,.10,1.76,.10);

  // Same offset shaft and four visible clock faces as the original.
  box(M.wall,.05,1.925,-.45,1.36,3.25,1.36,{uv:1.15,res:.80});
  for(const x of [-.60,.70])for(const z of [-1.10,.20])box(M.ivory,x,2.03,z,.065,3.0,.065);
  box(M.stone,.05,.43,-.45,1.44,.26,1.44);
  box(M.brass,.05,2.49,-.45,1.48,.09,1.48);
  box(M.navy,.05,3.585,-.45,1.53,.10,1.53);
  box(M.brass,.05,3.675,-.45,1.54,.08,1.54);
  clock('+z',.05,.23);clock('-z',.05,-1.13);clock('+x',.73,-.45);clock('-x',-.63,-.45);
  for(const x of [-.47,.57])for(const z of [-.97,.07]){
    box(M.ivory,x,4.09,z,.16,.78,.16);
    box(M.brass,x,3.75,z,.20,.09,.20);
    box(M.ivory,x,4.43,z,.21,.10,.21);
  }
  box(M.navy,.05,4.515,-.45,1.39,.07,1.39);
  box(M.brass,.05,4.585,-.45,1.44,.07,1.44);
  hip(M.navy,.05,4.62,-.45,1.25,1.25,1.24,0);
  cylinder(M.brass,.05,5.875,-.45,.027,.15,tube);
  bell(.05,4.40,-.45,.33,.53);

  // Three small bells hang from a beam whose feet actually meet the hip slopes.
  box(M.navy,-1.96,3.15,-.45,.10,1.12,.14);
  box(M.navy,-1.04,3.33,-.45,.10,.76,.14);
  box(M.brass,-1.50,3.75,-.45,1.18,.13,.22);
  bell(-1.78,3.65,-.45,.095,.25);bell(-1.50,3.65,-.45,.135,.34);bell(-1.22,3.65,-.45,.095,.25);

  windowOn('+z',-1.45,1.18,.853,1.03,1.03);
  windowOn('-x',-2.353,1.45,-.32,.72,1.05);
  windowOn('-x',-2.353,1.45,-1.24,.57,1.05);
  windowOn('-z',-1.38,1.59,-1.753,.86,.94);
  windowOn('-z',-.25,1.59,-1.753,.67,.94);
  windowOn('+x',.733,1.50,-.45,.65,1.14);
  // The old blue awning and entry bay remain readable on the hall front.
  roundedBox(M.navy,-1.45,1.82,1.015,1.42,.105,.37,.025,soft);
  for(let i=0;i<7;i++)box(i%2?M.sky:M.navy,-2.05+i*.20,1.879,1.015,.195,.014,.34);
  box(M.brass,-1.50,2.115,.885,1.88,.44,.075);
  label(ATLAS.sign,-1.50,2.115,.925,1.80,.40);

  // A slim glazed entrance links the retained hall to the catalog door at (0,+2.45).
  box(M.navy,0,.335,1.65,1.07,.07,1.60);
  for(const side of [-1,1]){
    decal(M.glass,side*.502,1.30,1.62,1.48,1.80,side>0?'+x':'-x');
    for(const z of [.88,1.64,2.39])box(M.ivory,side*.525,1.33,z,.045,1.94,.045);
    for(const y of [.40,1.30,2.26])box(M.ivory,side*.525,y,1.63,.045,.055,1.55);
  }
  roundedBox(M.navy,0,2.36,1.60,1.12,.13,1.696,.025,soft);
  box(M.navy,0,2.44,1.60,1.10,.035,1.696);
  for(const side of [-1,1])box(M.brass,side*.535,2.463,1.60,.025,.012,1.696);
  box(M.brass,0,2.463,2.432,1.10,.012,.030);
  for(const x of [-.27,0,.27])box(M.steel,x,2.463,1.60,.012,.012,1.62);
  box(M.wood,0,1.305,2.428,.91,1.87,.034,{uv:.75});
  decal(M.glass,0,1.51,2.446,.73,1.24,'+z');
  box(M.ivory,0,1.305,2.447,.030,1.87,.006);
  for(const x of [-.483,.483])box(M.ivory,x,1.34,2.425,.055,1.97,.050);
  box(M.ivory,0,2.30,2.425,1.02,.08,.050);
  box(M.brass,0,1.15,2.448,.67,.035,.004);
  box(M.brass,.24,1.43,2.448,.025,.24,.004);
  label(ATLAS.door,0,2.365,2.449,.45,.125);
  box(M.navy,0,2.285,2.441,.28,.055,.014);
  box(M.butter,0,2.280,2.449,.21,.025,.002);
  label(ATLAS.number,0,2.173,2.449,.28,.12);
  box(M.stone,0,.33,2.17,1.15,.06,.56);
  for(const side of [-1,1]){
    box(M.stone,side*.66,.32,2.16,.18,.04,.58);
    box(M.stone,side*.83,.31,2.16,.16,.02,.58);
  }

  // Hollow octagonal basin, upper bowl, brass nozzle, falling water and ripples.
  const fx=1.52,fz=.85;
  cylinder(M.stone,fx,.345,fz,.79,.09,{seg:12,res:5});
  lathe(M.stone,fx,.36,fz,[[.67,0],[.75,0],[.78,.06],[.78,.17],[.73,.23],[.65,.23],[.63,.16],[.63,.09]],12);
  cylinder(M.teal,fx,.535,fz,.646,.018,{seg:24,res:5});
  cylinder(M.ivory,fx,.80,fz,.13,.53,{seg:10,res:5});
  cylinder(M.brass,fx,1.04,fz,.18,.055,{seg:12,res:5});
  lathe(M.stone,fx,1.02,fz,[[.13,0],[.28,.025],[.39,.11],[.39,.17],[.32,.19],[.29,.12],[.12,.10]],12);
  cylinder(M.teal,fx,1.199,fz,.323,.018,{seg:20,res:5});
  lathe(M.brass,fx,1.16,fz,[[.105,0],[.08,.10],[.035,.30],[.02,.36]],10);
  cylinder(M.sky,fx,1.55,fz,.017,.07,tube);
  for(const angle of [.35,2.5,4.6]){
    waterStream(fx,fz,angle);
    ripple(fx+.49*Math.cos(angle),.550,fz+.49*Math.sin(angle),.075,.010);
  }
  ripple(fx,.549,fz,.30);ripple(fx,.550,fz,.52);
  box(M.stone,fx,.46,1.60,.61,.18,.085);
  box(M.brass,fx,.465,1.645,.565,.135,.008);
  label(ATLAS.fountain,fx,.465,1.650,.535,.107);

  // Oak waiting bench, flowers, information lectern and a pair of sorting bins.
  for(const x of [-1.94,-.98])for(const z of [1.67,1.94])box(M.navy,x,.50,z,.055,.40,.055);
  for(const z of [1.66,1.79,1.92])box(M.wood,-1.46,.715,z,1.29,.065,.105,{uv:.85});
  for(const x of [-1.94,-.98])box(M.navy,x,.86,1.635,.045,.49,.045);
  for(const y of [.87,1.04])box(M.wood,-1.46,y,1.635,1.29,.11,.055,{uv:.85});
  for(const x of [-2.075,-.845]){
    box(M.navy,x,.90,1.80,.045,.045,.36);
    box(M.navy,x,.81,1.955,.045,.18,.045);
  }
  plant(-2.25,1.84,1.0,true);plant(2.13,2.02,.95,true);
  box(M.navy,2.10,.64,-.65,.055,.68,.055);
  roundedBox(M.navy,2.10,1.11,-.65,.60,.66,.085,.022,soft);
  label(ATLAS.notice,2.10,1.11,-.604,.55,.61);
  for(const [x,mat] of [[1.20,M.teal],[1.75,M.navy]]){
    roundedBox(mat,x,.57,-1.82,.39,.54,.40,.028,soft);
    box(M.ivory,x,.863,-1.82,.42,.045,.43);
    box(M.charcoal,x,.76,-1.602,.25,.065,.014);
    label(ATLAS.recycle,x,.56,-1.609,.16,.19);
  }

  // Service fittings: bracketed AC, zinc downpipes, rain gutters and roof vent.
  for(const x of [-1.99,-1.43])box(M.steel,x,.49,-1.96,.05,.07,.31);
  roundedBox(M.ivory,-1.71,.75,-1.94,.79,.45,.27,.025,soft);
  cylinder(M.steel,-1.88,.75,-2.084,.15,.015,{axis:'z',seg:12,res:5});
  cylinder(M.navy,-1.88,.75,-2.096,.11,.010,{axis:'z',seg:12,res:5});
  for(const a of [0,45,90,135])transform(box(M.steel,-1.88,.75,-2.105,.26,.015,.008),{rotZ:a,about:[-1.88,.75,-2.105]});
  for(const y of [.62,.69,.76,.83,.90])box(M.steel,-1.50,y,-2.082,.22,.017,.018);
  box(M.ivory,-1.22,.91,-1.80,.045,1.10,.065);
  box(M.steel,.24,.89,-1.80,.26,.38,.075);
  for(const x of [-2.42,.61]){
    box(M.steel,x,2.33,-.45,.065,.07,2.77);
    cylinder(M.steel,x,1.36,-1.69,.029,1.97,{seg:6,res:5});
    for(const y of [.64,1.62,2.20])box(M.navy,x,y,-1.69,.10,.025,.071);
    box(M.steel,x,.365,-1.64,.065,.06,.14);
  }
  box(M.wall,-1.55,2.93,-1.20,.25,.64,.25);
  box(M.navy,-1.55,3.27,-1.20,.35,.06,.35);
  for(const y of [3.03,3.11,3.19])box(M.steel,-1.55,y,-1.331,.18,.026,.018);

  return {
    materials: [
      {name:'Cream limewashed clock hall',texture:0},{name:'Sandstone paving, fountain and sills',texture:1},
      {name:'Weathered terracotta hip roof',texture:2},{name:'Oak entrance and slatted bench',texture:3},
      {name:'Opaque reflected civic glazing',texture:4},{name:'Korean civic signs, clocks and room displays',texture:5},
      ...[['ivory','Ivory frames and belfry columns'],['brass','Aged brass bells and clock rims'],['navy','Muted navy spire and ironwork'],['sage','Sage foliage'],['teal','Fountain water and sorting bin'],['clay','Terracotta flower pots'],['charcoal','Soil and dark recesses'],['steel','Zinc rainwater and AC fittings'],['butter','Warm entrance lamp'],['mint','Mint accents'],['blush','Little pink flowers'],['sky','Water streams and awning stripes'],['warmGrey','Paving foundation edge']].map(([key,name])=>({name,color:rgb(P[key])})),
    ],
    textures:[await plasterTexture(P.cream,{size:256}),await concreteTexture(P.sand,{size:128,joint:.5}),await roofTexture(P.clay,{size:256,rows:7}),await woodTexture('oak',{size:128}),await glassTexture({tint:P.sky,size:128}),await artwork()],
    bake:{rays:48,far:.65,strength:.38},
  };
}
