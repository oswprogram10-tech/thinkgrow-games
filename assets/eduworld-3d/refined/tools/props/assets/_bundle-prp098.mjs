// prp098: retain the original lattice, in-plane hooks, feet and round shelf layouts.
// Each entry was sampled independently from that original GLB's COLOR_0 accessor;
// its material baseColorFactors are all white. Store linear colours, convert only
// when making an sRGB texture so that painted/wooden faces keep their real hue.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'pegboard-display-001': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.6307571530, 0.4564110339, 0.2746773064],
    type: 'peg', sx: 1, sz: 1, offset: 0, columns: 8, rows: 11, hooks: 3,
  },
  'pegboard-display-003': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.6307571530, 0.4564110339, 0.2746773064],
    type: 'peg', sx: 1.06, sz: 0.97, offset: -0.02553571263, columns: 10, rows: 13, hooks: 5,
  },
  'pegboard-display-002': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.6307571530, 0.4564110339, 0.2746773064],
    type: 'peg', sx: 0.96, sz: 1.05, offset: 0, columns: 9, rows: 12, hooks: 4,
  },
  'rotating-merchandise-rack-001': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.8387989998, 0.7835378051, 0.6653872728],
    type: 'rack', shelves: 2,
  },
  'rotating-merchandise-rack-003': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.8387989998, 0.7835378051, 0.6653872728],
    type: 'rack', shelves: 4,
  },
  'rotating-merchandise-rack-002': {
    frame: [0.3613067865, 0.4620769918, 0.4851499498], surface: [0.8387989998, 0.7835378051, 0.6653872728],
    type: 'rack', shelves: 3,
  },
};

const M = { frame: 0, surface: 1, rubber: 2, steel: 3, cream: 4, peach: 5, sky: 6, sage: 7, print: 8, ink: 9 };
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
const linear = v => { const n = v / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; };
const rgb = c => c.map(linear).concat(1);
const texRGB = c => c.map(v => Math.round(srgb(v) * 255));
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const SOFT = { seg: 1, res: 10, uv: 0.7 };
const rb = (m, x, y, z, w, h, d, r = 0.004) => roundedBox(m, x, y, z, w, h, d, r, SOFT);

// One 512px stationery/sign atlas is shared byte-for-byte by all six assets.
// The substrate tints come from the house palette, not from recolouring frames.
async function atlas() {
  const p = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));
  const cells = [
    `<rect x="8" y="8" width="240" height="112" rx="12" fill="${p.cream}" stroke="${p.teal}" stroke-width="3"/><text x="128" y="56" font-size="34" fill="${p.charcoal}">우리 문구</text><text x="128" y="92" font-size="20" fill="${p.navy}">문구 · 선물</text>`,
    `<rect width="256" height="128" fill="${p.ivory}"/><text x="128" y="43" font-size="25" fill="${p.navy}">천천히 돌려요</text><path d="M65 90 C90 62 168 62 191 88 M178 72 L193 89 L171 96" fill="none" stroke="${p.teal}" stroke-width="7" stroke-linecap="round"/>`,
    `<rect width="256" height="128" fill="${p.butter}"/><text x="83" y="49" font-size="28" fill="${p.charcoal}">색연필</text><text x="82" y="88" font-size="20" fill="${p.navy}">12색</text>${[p.peach,p.blush,p.sky,p.sage].map((c,i)=>`<rect x="${155+i*20}" y="30" width="12" height="65" rx="3" fill="${c}"/><path d="M${155+i*20} 30 l6 -13 l6 13" fill="${p.sand}"/>`).join('')}`,
    `<rect width="256" height="128" fill="${p.sky}"/><rect x="12" y="12" width="232" height="104" rx="6" fill="${p.ivory}"/><path d="M34 28 V104 M49 83 H222 M49 97 H222" stroke="${p.navy}" stroke-width="2"/><text x="140" y="54" font-size="27" fill="${p.navy}">작은 공책</text><text x="140" y="77" font-size="15" fill="${p.charcoal}">나의 하루</text>`,
    `<rect width="256" height="128" fill="${p.peach}"/><rect x="18" y="21" width="220" height="86" rx="16" fill="${p.cream}"/><text x="128" y="58" font-size="28" fill="${p.charcoal}">지우개</text><text x="128" y="87" font-size="17" fill="${p.navy}">깨끗하게 쓱쓱</text>`,
    `<rect width="256" height="128" fill="${p.ivory}"/><path d="M10 8 H246 V120 H10 Z" fill="none" stroke="${p.navy}" stroke-width="3"/><text x="128" y="41" font-size="21" fill="${p.navy}">문구 소품</text><text x="128" y="98" font-size="44" fill="${p.charcoal}">1,000원</text>`,
    `<rect width="256" height="128" fill="${p.sage}"/><text x="85" y="54" font-size="29" fill="${p.charcoal}">만들기</text><text x="85" y="88" font-size="19" fill="${p.navy}">즐거운 미술</text><g transform="translate(196 65)" fill="${p.peach}"><circle cx="0" cy="-22" r="17"/><circle cx="21" cy="-5" r="17"/><circle cx="13" cy="21" r="17"/><circle cx="-14" cy="21" r="17"/><circle cx="-22" cy="-5" r="17"/><circle r="12" fill="${p.butter}"/></g>`,
    `<rect width="256" height="128" fill="${p.cream}"/><text x="128" y="37" font-size="24" fill="${p.navy}">안전 확인</text><text x="128" y="63" font-size="18" fill="${p.charcoal}">문구 진열용 · 098</text>${Array.from({length:27},(_,i)=>`<rect x="${35+i*7}" y="79" width="${i%3+1}" height="28" fill="${p.charcoal}"/>`).join('')}`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${p.ivory}"/><g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle">${cells.map((c,i)=>`<g transform="translate(${i%2*256} ${Math.floor(i/2)*128})">${c}</g>`).join('')}</g></svg>`, 512, 512);
}

function label(cell, x, y, z, w, h, face = '+z') {
  const part = decal(M.print, x, y, z, w, h, face);
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.01 + part.uvs[i] * 0.98) / 2;
    part.uvs[i + 1] = (row + 0.01 + part.uvs[i + 1] * 0.98) / 4;
  }
  return part;
}

function screw(x, y, z, facing = '+z', radius = 0.006) {
  cylinder(M.steel, x, y, z, radius, 0.0025, { axis: facing === 'up' ? 'y' : 'z', seg: 6, res: 10 });
  if (facing === 'up') box(M.ink, x, y + 0.0014, z, radius * 1.25, 0.0007, 0.0012);
  else box(M.ink, x, y, z + (facing === '+z' ? 0.0014 : -0.0014), radius * 1.25, 0.0012, 0.0007);
}

function rod(m, a, b, radius = 0.013, segments = 8) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const p = cylinder(m, 0, 0, 0, radius, length, { seg: segments, bevel: 0.0018, res: 10 });
  // The pegboard's original hooks lie in the xy plane, not along depth.
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: a.map((v,k)=>(v+b[k])/2) });
  return p;
}

function ring(m, x, y, z, r, tube, n = 24, face = 'up') {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, b = j / 4 * Math.PI * 2;
    const rr = r + Math.cos(b) * tube;
    const q = [rr*Math.cos(a), Math.sin(b)*tube, rr*Math.sin(a)];
    const normal = [Math.cos(b)*Math.cos(a), Math.sin(b), Math.cos(b)*Math.sin(a)];
    if (face === '+z') { [q[1],q[2]] = [q[2],-q[1]]; [normal[1],normal[2]] = [normal[2],-normal[1]]; }
    positions.push(x+q[0],y+q[1],z+q[2]); normals.push(...normal); uvs.push(i/n,j/4);
  }
  for (let j=0;j<4;j++) for(let i=0;i<n;i++) {
    const a=j*(n+1)+i,b=((j+1)%4)*(n+1)+i;
    indices.push(a,b,a+1,b,b+1,a+1);
  }
  const min = [0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k)));
  const max = [0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
  // A hollow ring must not occlude its whole enclosing box during the bake.
  const part = {material:m, positions,normals,uvs,indices,box:{min,max},decal:true};
  allParts().push(part); return part;
}

function pegboard(c) {
  const X = x => x*c.sx+c.offset, Z = z => z*c.sz;
  // Exact original tube locations, lattice counts and horizontal/vertical spacing.
  for (const side of [-1,1]) rb(M.frame,X(side*0.625),0.789,0,0.055*c.sx,1.55,0.055*c.sz,0.006);
  for(let i=0;i<c.columns;i++) rb(M.surface,X(-0.625+1.25*i/(c.columns-1)),0.789,0,0.028*c.sx,1.55,0.025*c.sz,0.003);
  for(let i=0;i<c.rows;i++) rb(M.surface,X(0),0.014+1.55*i/(c.rows-1),0,1.25*c.sx,0.028,0.025*c.sz,0.003);
  for (const side of [-1,1]) {
    const x = X(side*0.48);
    rb(M.frame,x,0.049,0,0.08*c.sx,0.07,0.65*c.sz,0.008);
    for(const end of [-1,1]) {
      rb(M.frame,x,0.049,Z(end*0.314),0.081*c.sx,0.071,0.022*c.sz,0.004);
      box(M.rubber,x,0.007,Z(end*0.265),0.062*c.sx,0.014,0.07*c.sz);
      screw(x,0.086,Z(end*0.17),'up',0.006);
    }
    // Bolted feet, capped uprights, and fasteners on both sides.
    rb(M.frame,X(side*0.625),1.550,0,0.056*c.sx,0.027,0.056*c.sz,0.004);
    for(const y of [0.17,0.789,1.48]) {
      screw(X(side*0.625),y,Z(0.029));
      screw(X(side*0.625),y,Z(-0.029),'-z');
    }
  }
  for(let i=0;i<c.hooks;i++) {
    const shift=i*0.25;
    rod(M.frame,[X(-0.45+shift),0.914,Z(0.02)],[X(-0.33+shift),0.974,Z(0.02)],0.013*c.sz,8);
    rod(M.frame,[X(-0.33+shift),0.974,Z(0.02)],[X(-0.31+shift),1.034,Z(0.02)],0.013*c.sz,8);
    // Small metal attachment saddle behind each original hook.
    box(M.frame,X(-0.44+shift),0.922,Z(0.017),0.032,0.034,0.014);
  }
  rb(M.cream,X(0),1.47,0.03,0.34,0.112,0.016,0.006);
  label(0,X(0),1.47,0.039,0.328,0.105);
  label(7,X(0),1.47,0.021,0.28,0.094,'-z');
  screw(X(-0.151),1.47,0.041,'+z',0.004);
  screw(X(0.151),1.47,0.041,'+z',0.004);
  const packets = c.hooks===5 ? [0,2,3] : [0,c.hooks-1];
  for(let j=0;j<packets.length;j++) {
    const i=packets[j],x=X(-0.31+i*0.25),h=j%2?0.205:0.235,y=1.001-h/2;
    const mat=[M.sky,M.peach,M.sage][j],cell=[2,4,6][j];
    rb(mat,x,y,0.05,0.148*c.sx,h,0.032,0.006);
    label(cell,x,y-0.008,0.067,0.139*c.sx,h*0.65);
    label(cell,x,y-0.008,0.033,0.132*c.sx,h*0.62,'-z');
    box(M.cream,x,y+h/2-0.012,0.033,0.135*c.sx,0.006,0.002);
    box(M.cream,x,0.982,0.068,0.105*c.sx,0.022,0.002);
    cylinder(M.ink,x,0.985,0.070,0.005,0.001,{axis:'z',seg:8,res:10});
    ring(M.steel,x,1.011,0.048,0.019,0.0025,8,'+z');
    // Heat-sealed packet edge and a separate little price ticket.
    box(M.cream,x,y-h/2+0.009,0.067,0.135*c.sx,0.006,0.002);
    box(M.cream,x,y-h/2-0.024,0.047,0.113,0.049,0.004);
    label(5,x,y-h/2-0.024,0.0495,0.106,0.044);
    label(5,x,y-h/2-0.024,0.0445,0.106,0.044,'-z');
  }
  label(7,X(-0.625),0.36,-0.030,0.048,0.08,'-z');
  if(c.hooks===4) {
    // The reinforced variant has split sleeves at the centre of its uprights.
    for(const side of [-1,1]) rb(M.frame,X(side*0.625),0.70,0,0.060*c.sx,0.048,0.065*c.sz,0.004);
  }
}

function product(x, bottom, z, kind, turn = 0) {
  const before = allParts().length;
  if(kind==='book') {
    rb(M.sky,x,bottom+0.025,z,0.175,0.05,0.115,0.006);
    box(M.cream,x,bottom+0.025,z+0.058,0.151,0.031,0.002);
    label(3,x,bottom+0.051,z,0.164,0.105,'up');
    // Binding crease is small, physical and visible from the rear too.
    box(M.ink,x-0.073,bottom+0.051,z,0.0015,0.001,0.102);
  } else {
    const erase=kind==='eraser',h=erase?0.096:0.168,w=erase?0.135:0.117,d=erase?0.070:0.067;
    rb(erase?M.peach:M.sage,x,bottom+h/2,z,w,h,d,0.006);
    label(erase?4:2,x,bottom+h*0.54,z+d/2+0.0008,w*0.94,h*0.76);
    label(erase?4:6,x,bottom+h*0.54,z-d/2-0.0008,w*0.94,h*0.76,'-z');
    box(M.cream,x,bottom+h-0.01,z,w*0.87,0.004,d+0.001);
  }
  if(turn) for(const p of allParts().slice(before)) transform(p,{rotY:turn,about:[x,bottom,z]});
}

function pencilCup(x, bottom, z) {
  const y=bottom+0.043;
  cylinder(M.sky,x,y,z,0.044,0.086,{seg:12,caps:false,res:10});
  const inner=cylinder(M.sky,x,y+0.002,z,0.038,0.082,{seg:12,caps:false,res:10});
  inner.normals=inner.normals.map(v=>-v);
  for(let i=0;i<inner.indices.length;i+=3)[inner.indices[i],inner.indices[i+1]]=[inner.indices[i+1],inner.indices[i]];
  cylinder(M.sky,x,bottom+0.003,z,0.041,0.006,{seg:12,res:10});
  ring(M.sky,x,bottom+0.086,z,0.041,0.003,12);
  for(let i=0;i<3;i++) {
    const px=x+(i-1)*0.018,pz=z+(i%2?0.012:-0.007),h=0.139+i*0.016;
    cylinder([M.peach,M.sage,M.cream][i],px,bottom+h/2+0.006,pz,0.0055,h,{seg:6,res:10});
    cylinder(M.surface,px,bottom+h+0.011,pz,0.0044,0.012,{seg:6,res:10});
    cylinder(M.ink,px,bottom+h+0.019,pz,0.0023,0.005,{seg:6,res:10});
  }
}

function rack(c) {
  // Nominal circular source geometry, later stretched by the catalog footprint.
  cylinder(M.frame,0,0.04,0,0.34,0.08,{seg:32,bevel:0.009,res:10,uv:0.5});
  cylinder(M.frame,0,0.79,0,0.035,1.42,{seg:12,bevel:0.003,res:0.3,uv:0.3});
  ring(M.frame,0,0.026,0,0.329,0.003,32);
  for(const [x,z] of [[-0.21,-0.19],[0.21,-0.19],[-0.21,0.19],[0.21,0.19]]) {
    box(M.rubber,x,0.005,z,0.065,0.01,0.055);
    screw(x,0.081,z,'up',0.005);
  }
  // A concentric turntable bearing and tiny lock knob above the weighted base.
  cylinder(M.frame,0,0.093,0,0.075,0.028,{seg:16,bevel:0.003,res:10});
  ring(M.steel,0,0.105,0,0.055,0.003,16);
  cylinder(M.steel,0.044,0.12,0.016,0.013,0.026,{axis:'x',seg:8,res:10});
  label(1,0,0.081,0.184,0.242,0.114,'up');
  for(let i=0;i<c.shelves;i++) {
    const y=0.48+i*0.32,top=y+0.0225;
    cylinder(M.surface,0,y,0,0.45,0.045,{seg:24,bevel:0.006,res:10,uv:0.75});
    ring(M.surface,0,y-0.011,0,0.445,0.0025,24);
    cylinder(M.frame,0,y-0.040,0,0.069,0.036,{seg:12,res:10});
    cylinder(M.frame,0,top+0.009,0,0.055,0.018,{seg:12,bevel:0.002,res:10});
    for(let k=0;k<3;k++) {
      const a=k*Math.PI*2/3;
      screw(Math.cos(a)*0.092,top+0.001,Math.sin(a)*0.092,'up',0.0045);
    }
    // Ivory edge band is kept ivory. Price holders are added separate hardware.
    rb(M.frame,0,y-0.052,0.443,0.180,0.057,0.012,0.004);
    label(5,0,y-0.052,0.4495,0.169,0.052);
    for(const x of [-0.064,0.064]) box(M.frame,x,y-0.022,0.442,0.009,0.018,0.008);
    // No tall objects on a top shelf near the original 1.5 m height limit.
    if(top+0.17<1.49) {
      product(-0.225,top,0.075,i%2?'eraser':'pencils',-12);
      product(0.197,top,0.13,'book',10);
      if(i===0) pencilCup(0.12,top,-0.245);
      else if(c.shelves===2) product(0.12,top,-0.245,'eraser',168);
    }
  }
  if(c.shelves<4) {
    rb(M.frame,0,1.31,0.037,0.248,0.126,0.016,0.007);
    label(0,0,1.31,0.0455,0.234,0.114);
    label(0,0,1.31,0.0285,0.234,0.114,'-z');
  }
  cylinder(M.frame,0,1.491,0,0.035,0.018,{seg:12,bevel:0.003,res:10});
  label(7,0,0.042,-0.339,0.095,0.036,'-z');
}

// Merge genuinely identical vertices, including the repeated centres of cylinder
// caps. Untextured fixings do not need separate UV seams on every tiny face.
function compact() {
  for(const p of allParts()) {
    const mapped=new Map(),positions=[],normals=[],uvs=[],remap=[];
    for(let i=0;i<p.positions.length/3;i++) {
      const position=p.positions.slice(i*3,i*3+3),normal=p.normals.slice(i*3,i*3+3);
      const uv=[M.frame,M.surface,M.print].includes(p.material)?p.uvs.slice(i*2,i*2+2):[0,0];
      const key=[...position,...normal,...uv].map(v=>v.toFixed(8)).join(',');
      let next=mapped.get(key);
      if(next===undefined){next=positions.length/3;mapped.set(key,next);positions.push(...position);normals.push(...normal);uvs.push(...uv);}
      remap.push(next);
    }
    p.positions=positions;p.normals=normals;p.uvs=uvs;p.indices=p.indices.map(i=>remap[i]);
  }
}

function fit(row) {
  const parts=allParts();
  // Count printed faces too: a label is real geometry, even if only 0.5 mm proud.
  const min=[0,1,2].map(k=>Math.min(...parts.map(p=>Math.min(...p.positions.filter((_,i)=>i%3===k)))));
  const max=[0,1,2].map(k=>Math.max(...parts.map(p=>Math.max(...p.positions.filter((_,i)=>i%3===k)))));
  const scale=[row.w/(max[0]-min[0]),row.h/(max[1]-min[1]),row.d/(max[2]-min[2])];
  const center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) {p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];p.normals[i+k]/=scale[k];}
      const len=Math.hypot(...p.normals.slice(i,i+3));
      for(let k=0;k<3;k++)p.normals[i+k]/=len;
    }
    p.box={min:p.box.min.map((v,k)=>(v-center[k])*scale[k]),max:p.box.max.map((v,k)=>(v-center[k])*scale[k])};
  }
}

export default async function make(row) {
  const key=row.short.replace(/^interior-200-/,'').replace(/-v1$/,'');
  const c=SOURCE[key]; if(!c)throw new Error('Unknown prp098 asset '+row.short);
  c.type==='peg'?pegboard(c):rack(c);
  compact();
  fit(row);
  const frame=texRGB(c.frame),surface=texRGB(c.surface);
  const textures=[
    await paintTexture(frame,{seed:98,size:128,chips:0.998,under:frame}),
    c.type==='peg'?await woodTexture({base:surface,grain:WOODS.oak.grain},{seed:98,size:128,marks:false}):await paintTexture(surface,{seed:99,size:128,chips:1}),
    await atlas(),
  ];
  return {
    materials:[
      {name:'Original blue-grey powder coat',texture:0},
      {name:c.type==='peg'?'Original warm tan lattice wood':'Original ivory shelf faces and edges',texture:1},
      {name:'Rubber pads',color:rgb(PALETTE.charcoal)},
      {name:'Small brushed fixings',color:rgb(PALETTE.steel)},
      {name:'Paper and packet seams',color:rgb(PALETTE.cream)},
      {name:'Peach stationery packages',color:rgb(PALETTE.peach)},
      {name:'Sky stationery covers',color:rgb(PALETTE.sky)},
      {name:'Sage art packages',color:rgb(PALETTE.sage)},
      {name:'Shared Korean stationery and safety atlas',texture:2},
      {name:'Fine seams and screw slots',color:rgb(PALETTE.navy)},
    ],textures,bake:{strength:0.20,far:0.10},
  };
}
