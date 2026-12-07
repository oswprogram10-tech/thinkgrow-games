// A neighbourhood courthouse: retain the original offset hall, classical porch,
// hipped slate roof, rooftop scales, and the gavel / law-book sculpture garden.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).concat(1);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, stone: 1, roof: 2, wood: 3, glass: 4, print: 5, ivory: 6, brass: 7, navy: 8, sage: 9, teal: 10, clay: 11, soil: 12, steel: 13, warm: 14, leaf: 15, blush: 16, walnut: 17 };
const soft = { seg: 1, res: 8 };

// One shared signboard atlas; no transparent surfaces or separate label textures.
async function signs() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="1" y="1" width="510" height="78" rx="7" fill="${c.navy}"/>
      <rect x="6" y="6" width="500" height="68" rx="4" fill="none" stroke="${c.brass}" stroke-width="3"/>
      <text x="256" y="39" fill="${c.ivory}" font-size="37">마을 법원</text>
      <text x="256" y="66" fill="${c.butter}" font-size="23">&amp; 정의의 전당</text>
      <rect x="2" y="82" width="174" height="91" rx="3" fill="${c.cream}" stroke="${c.brass}" stroke-width="3"/>
      <text x="89" y="109" font-size="23" fill="${c.navy}">민원 안내</text>
      <text x="89" y="136" font-size="17" fill="${c.charcoal}">법률 상담 · 접수</text>
      <text x="89" y="160" font-size="17" fill="${c.charcoal}">09:00 – 18:00</text>
      <rect x="182" y="84" width="94" height="62" rx="5" fill="${c.navy}" stroke="${c.ivory}" stroke-width="4"/>
      <text x="229" y="127" font-size="36" fill="${c.ivory}">12-3</text>
      <rect x="282" y="82" width="47" height="109" fill="${c.navy}"/>
      <rect x="334" y="82" width="46" height="109" fill="${c.teal}"/>
      <g fill="${c.butter}" font-size="25"><text x="306" y="123">헌</text><text x="306" y="155">법</text><text x="357" y="123">민</text><text x="357" y="155">법</text></g>
      <rect x="3" y="179" width="172" height="74" fill="${c.sky}" stroke="${c.ivory}" stroke-width="4"/>
      <text x="89" y="207" font-size="20" fill="${c.navy}">열린 마을 법정</text>
      <text x="89" y="235" font-size="17" fill="${c.charcoal}">함께 배우는 정의</text>
      <rect x="182" y="151" width="94" height="41" fill="${c.ivory}"/>
      <text x="229" y="177" font-size="19" fill="${c.navy}">안내 · 접수</text>
      <rect x="182" y="197" width="195" height="56" fill="${c.navy}"/>
      <text x="280" y="231" font-size="24" fill="${c.ivory}">공정 · 배려 · 약속</text>
    </g>
    <g transform="translate(384 80)">
      <rect width="128" height="176" fill="${c.sky}"/>
      <rect x="8" y="28" width="112" height="135" fill="${c.cream}"/>
      <rect x="18" y="73" width="91" height="8" fill="${c.sand}"/>
      <rect x="18" y="123" width="91" height="8" fill="${c.sand}"/>
      <g fill="${c.navy}"><rect x="22" y="41" width="11" height="32"/><rect x="55" y="44" width="10" height="29"/><rect x="84" y="36" width="12" height="37"/><rect x="29" y="93" width="12" height="30"/></g>
      <g fill="${c.clay}"><rect x="37" y="38" width="12" height="35"/><rect x="69" y="48" width="10" height="25"/><rect x="47" y="92" width="12" height="31"/></g>
      <rect x="66" y="93" width="33" height="30" fill="${c.sage}"/>
      <rect x="0" width="10" height="176" fill="${c.ivory}"/><rect x="118" width="10" height="176" fill="${c.ivory}"/>
      <path d="M3 139L112 11M28 175L124 62" stroke="${c.white}" stroke-width="10" opacity=".24"/>
    </g>
  </svg>`, 512, 256);
}

// Atlas coordinates retain a separate, readable Korean panel for every purpose.
function label(rect, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face), [u, v, a, b] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (u + p.uvs[i] * a) / 512; p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 256; }
  return p;
}

function hippedRoof(cx, y, cz, w, d, h) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const roof = { material: M.roof, positions: [], normals: [], uvs: [], indices: [], box: { min: [x0, y, z0], max: [x1, y + h, z1] } };
  const corners = [[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]], peak = [cx,y+h,cz];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4], u = b.map((v,k) => v-a[k]), v = peak.map((v,k) => v-a[k]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], len = Math.hypot(...n);
    const at = roof.positions.length / 3;
    roof.positions.push(...a,...b,...peak); for (let j = 0; j < 3; j++) roof.normals.push(...n.map(x => x/len));
    roof.uvs.push(0,0,Math.hypot(...u)/1.3,0,Math.hypot(...u)/2.6,Math.hypot(h,(i%2?w:d)/2)/1.3);
    roof.indices.push(at,at+1,at+2);
  }
  allParts().push(roof);
}

function plant(x, z, y = .32, size = 1, flower = false) {
  cylinder(M.clay,x,y+.13*size,z,.16*size,.26*size,{seg:8,res:3});
  cylinder(M.clay,x,y+.255*size,z,.18*size,.065*size,{seg:8,res:3});
  cylinder(M.soil,x,y+.292*size,z,.148*size,.012,{seg:8,res:3});
  for (const [dx,dz,h] of [[-.07,0,.29],[.07,.025,.35],[0,-.06,.42]]) {
    cylinder(M.leaf,x+dx*size,y+(.29+h/2)*size,z+dz*size,.067*size,h*size,{seg:6,res:3});
    if (flower) roundedBox(M.blush,x+dx*size,y+(.29+h)*size,z+dz*size,.11*size,.10*size,.11*size,.035,{...soft});
  }
}

function windowOn(face, x, z, w = .58, h = 1.40, cy = 1.67, room = true) {
  const alongX = face === '-z' || face === '+z', nx = face === '+x' ? 1 : face === '-x' ? -1 : 0, nz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
  const frame = (mat, dx, dy, width, height, depth, out) => box(mat,x+(alongX?dx:nx*out),cy+dy,z+(alongX?nz*out:dx),alongX?width:depth,height,alongX?depth:width);
  frame(M.navy,0,0,w+.13,h+.15,.07,.026);
  const pane = decal(M.glass,x+nx*.068,cy,z+nz*.068,w,h,face);
  if (room) label([384,80,128,176],x+nx*.071,cy-h*.21,z+nz*.071,w*.83,h*.48,face);
  for (const dx of [-w/2-.025,w/2+.025]) frame(M.ivory,dx,0,.055,h+.12,.095,.055);
  for (const dy of [-h/2-.025,h/2+.025]) frame(M.ivory,0,dy,w+.15,.055,.095,.055);
  frame(M.ivory,0,.12,w,.038,.06,.095);
  frame(M.stone,0,-h/2-.09,w+.27,.10,.21,.075);
  return pane;
}

export default async function make(row) {
  // The original 4.96 × 4.56 plinth fixes the collision footprint, exactly centred.
  roundedBox(M.stone,0,.10,0,row.w,.20,row.d,.035,soft);
  box(M.ivory,0,.245,0,4.68,.09,4.28);
  box(M.stone,0,.305,0,4.54,.03,4.12);
  box(M.wall,-.64,1.68,-.20,3.08,2.72,3.36,{uv:1.2,res:.8});
  box(M.stone,-.64,.45,-.20,3.18,.26,3.46,{uv:1.1});
  box(M.ivory,-.64,2.91,-.20,3.22,.20,3.50);
  box(M.stone,-.64,3.035,-.20,3.31,.07,3.59);
  hippedRoof(-.64,3.07,-.20,3.36,3.64,.58);
  // Light limestone corner quoins are deliberately sparse and economical.
  for (const x of [-2.18,.90]) for (const z of [-1.88,1.48]) {
    for (const y of [.79,1.30,1.81,2.32,2.73]) box(M.ivory,x,y,z,.16,.13,.15);
  }

  // A narrow vestibule brings the actual door to the required front entrance.
  box(M.wall,0,1.48,1.86,1.14,2.28,.80);
  box(M.navy,0,1.41,2.263,1.04,2.14,.024);
  for (const x of [-.246,.246]) {
    box(M.walnut,x,1.36,2.276,.474,2.00,.002,{uv:.65});
    decal(M.glass,x,1.68,2.278,.355,1.05,'+z');
    box(M.brass,x,1.12,2.278,.29,.035,.004);
    box(M.brass,x+(x<0?.13:-.13),1.39,2.278,.025,.22,.004);
  }
  box(M.brass,0,1.36,2.278,.026,2.00,.004);
  box(M.stone,0,.342,2.03,1.30,.044,.50);
  box(M.stone,0,.299,1.80,2.80,.042,.90);
  for (const x of [-1.24,-.65,.65,1.24]) {
    box(M.stone,x,.415,1.99,.31,.19,.31);
    cylinder(M.ivory,x,1.62,1.99,.108,2.22,{seg:8,res:.7});
    box(M.ivory,x,2.75,1.99,.30,.12,.30);
    box(M.brass,x,2.665,1.99,.25,.035,.25);
  }
  box(M.ivory,0,2.86,1.90,2.92,.38,.754);
  box(M.brass,0,3.035,1.90,3.02,.035,.76);
  label([0,0,512,80],0,2.86,2.278,2.67,.38);
  prism(M.roof,M.wall,0,3.06,1.91,3.08,.72,.57,{ridge:'z',slab:.055,res:5,uv:1.1});
  cylinder(M.brass,0,3.28,2.276,.115,.008,{axis:'z',seg:12,res:3});
  box(M.ivory,0,2.57,2.255,.24,.11,.05);
  box(M.warm,0,2.545,2.274,.14,.065,.012);
  label([182,84,94,62],.72,1.91,1.548,.29,.19);
  label([182,151,94,41],0,2.31,2.280,.42,.18);
  // A tall front noticeboard and the original three narrow windows on the left.
  box(M.navy,-1.75,1.64,1.526,.48,.90,.09);
  label([2,82,174,91],-1.75,1.77,1.574,.43,.35);
  label([3,179,172,74],-1.75,1.35,1.574,.43,.30);
  for (const z of [-1.22,-.20,.82]) windowOn('-x',-2.18,z,.54,1.42,1.70);
  // Small planted troughs sit on real brackets, outside the wall and below sills.
  for (const z of [-1.22,-.20,.82]) {
    roundedBox(M.teal,-2.355,.79,z,.19,.16,.66,.02,soft);
    box(M.soil,-2.355,.874,z,.15,.012,.59);
    for (const dz of [-.22,.22]) box(M.steel,-2.28,.66,z+dz,.18,.10,.035);
    for (const dz of [-.14,.14]) {
      roundedBox(M.leaf,-2.36,.975,z+dz,.15,.20,.24,.05,soft);
      box(M.blush,-2.36,1.075,z+dz,.055,.05,.06);
    }
  }
  for (const x of [-1.52,-.35]) windowOn('-z',x,-1.88,.70,1.10,1.54);
  windowOn('+x',.90,-1.18,.63,1.35,1.76);
  windowOn('+x',.90,.16,.63,1.35,1.76);

  // Keep the justice monument's silhouette, with a limestone drum and brass scales.
  cylinder(M.stone,-.64,3.71,-.20,.56,.32,{seg:8,res:3});
  cylinder(M.brass,-.64,3.91,-.20,.45,.10,{seg:12,res:3});
  cylinder(M.brass,-.64,4.83,-.20,.105,1.76,{seg:10,res:3});
  roundedBox(M.brass,-.64,5.795,-.20,.22,.25,.22,.05,soft);
  roundedBox(M.brass,-.64,5.39,-.20,2.48,.13,.14,.025,soft);
  for (const x of [-1.76,.48]) {
    cylinder(M.brass,x,5.39,-.20,.11,.20,{seg:8,res:3});
    for (const [dx,dz] of [[-.18,0],[.18,0],[0,.18]]) cylinder(M.brass,x+dx,4.94,-.20+dz,.022,.79,{seg:6,res:3});
    cylinder(M.brass,x,4.52,-.20,.34,.11,{seg:10,res:3});
    cylinder(M.brass,x,4.575,-.20,.36,.035,{seg:10,res:3});
    cylinder(M.brass,x,4.46,-.20,.22,.07,{seg:10,res:3});
  }

  // The original right-hand sculpture walk: a grounded gavel and two law books.
  box(M.stone,1.65,.39,-.05,1.17,.14,3.40);
  roundedBox(M.ivory,1.65,.565,.68,.96,.21,.92,.035,soft);
  cylinder(M.walnut,1.65,.735,.68,.34,.13,{seg:10,res:3});
  cylinder(M.brass,1.65,.815,.68,.37,.04,{seg:10,res:3});
  cylinder(M.walnut,1.65,1.135,.68,.30,.74,{axis:'z',seg:10,res:3});
  for (const z of [.36,1.00]) cylinder(M.brass,1.65,1.135,z,.315,.075,{axis:'z',seg:10,res:3});
  cylinder(M.walnut,1.65,1.87,.68,.084,.90,{seg:10,res:3});
  cylinder(M.brass,1.65,2.34,.68,.094,.07,{seg:10,res:3});
  label([182,197,195,56],1.65,.585,1.145,.83,.14);
  box(M.ivory,1.65,.55,-1.05,1.02,.18,.63);
  for (const [x,mat,rect,top] of [[1.39,M.navy,[282,82,47,109],2.11],[1.89,M.teal,[334,82,46,109],2.23]]) {
    roundedBox(mat,x,(top+.64)/2,-1.06,.39,top-.64,.36,.025,soft);
    box(M.ivory,x,(top+.67)/2,-.867,.30,top-.67-.08,.018);
    label(rect,x,(top+.68)/2,-.850,.26,.87);
    for (const y of [.83,top-.15]) box(M.brass,x,y,-.845,.32,.03,.024);
    box(M.ivory,x,top+.016,-1.06,.30,.022,.29);
  }

  // A sheltered waiting bench, flowers, a recycling bin, and a civic notice box.
  for (const x of [-1.88,-.96]) for (const z of [-2.14,-1.94]) box(M.navy,x,.51,z,.055,.38,.06);
  for (const z of [-2.14,-2.04,-1.94]) box(M.wood,-1.42,.72,z,1.18,.055,.08,{uv:.65});
  for (const x of [-1.88,-.96]) box(M.navy,x,.94,-1.925,.045,.48,.045);
  for (const y of [.90,1.06]) box(M.wood,-1.42,y,-1.925,1.18,.11,.045,{uv:.65});
  plant(-1.86,1.94,.32,.85,true);
  plant(2.08,1.65,.32,.77,true);
  plant(.23,-2.02,.32,.84);
  roundedBox(M.teal,1.61,.65,-1.84,.33,.66,.34,.025,soft);
  box(M.navy,1.61,.99,-1.84,.36,.055,.36);
  box(M.navy,1.61,.86,-1.663,.19,.07,.012);
  box(M.ivory,-1.93,1.28,-1.936,.31,.39,.11);
  box(M.navy,-1.93,1.38,-2.001,.21,.025,.018);

  // Visible maintenance: wall-mounted AC, its feet, louvres and service conduit.
  for (const x of [-.49,.11]) box(M.steel,x,2.18,-1.99,.055,.08,.25);
  roundedBox(M.ivory,-.19,2.44,-1.98,.83,.49,.24,.025,soft);
  cylinder(M.steel,-.36,2.44,-2.115,.172,.018,{axis:'z',seg:12,res:3});
  cylinder(M.navy,-.36,2.44,-2.128,.13,.012,{axis:'z',seg:12,res:3});
  for (const angle of [0,45,90,135]) transform(box(M.steel,-.36,2.44,-2.14,.27,.018,.012),{rotZ:angle,about:[-.36,2.44,-2.14]});
  for (const y of [2.29,2.36,2.43,2.50,2.57]) box(M.steel,.05,y,-2.112,.22,.019,.018);
  box(M.ivory,.30,1.65,-1.94,.045,1.60,.045);
  // Gutters and downpipes hug the side and rear corners, never the footprint edge.
  for (const x of [-2.25,.97]) {
    box(M.steel,x,3.02,-.20,.075,.095,3.43);
    cylinder(M.steel,x,.5+2.42/2,-1.76,.031,2.42,{seg:6,res:3});
    box(M.steel,x,2.97,-1.76,.08,.10,.12);
    box(M.steel,x,.47,-1.70,.07,.075,.17);
    for (const y of [.79,1.77,2.70]) box(M.navy,x,y,-1.76,.09,.035,.085);
  }
  // Low rear roof vents suit a civic hall; the centre remains the scales' plinth.
  for (const x of [-1.35,-.05]) {
    box(M.stone,x,3.48,-1.16,.29,.35,.29);
    box(M.navy,x,3.67,-1.16,.38,.07,.38);
    for (const y of [3.49,3.57]) box(M.steel,x,y,-1.006,.23,.026,.02);
  }

  return {
    materials: [
      {name:'Warm lime render',texture:0},{name:'Fine limestone paving',texture:1},
      {name:'Blue slate shingles',texture:2},{name:'Oak doors bench and gavel',texture:3},
      {name:'Opaque reflected window glass',texture:4},{name:'Korean courthouse signs and room drawings',texture:5},
      ...[['ivory','Ivory architectural trim'],['brass','Muted civic brass'],['navy','Navy ironwork'],['sage','Sage planting'],['teal','Teal street furniture'],['clay','Terracotta pots'],['charcoal','Potting soil'],['steel','Weathered zinc'],['butter','Warm porch light'],['sage','Shrub foliage'],['blush','Small flowers']].map(([key,name])=>({name,color:rgb(P[key])})),
      {name:'Walnut gavel and entrance joinery',texture:3,color:rgb(WOODS.walnut.base).map((v,i)=>i===3?1:v/rgb(WOODS.oak.base)[i])}
    ],
    textures: [await plasterTexture(P.cream,{size:256}),await concreteTexture(P.sand,{size:128,joint:.5}),await roofTexture(P.navy,{size:256,rows:7}),await woodTexture('oak',{size:128}),await glassTexture({tint:P.sky,size:128}),await signs()],
    bake: {rays:48,far:.7,strength:.42}
  };
}
