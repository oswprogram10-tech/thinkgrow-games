// Neighbourhood sports hall: keep the original barrel roof, trophy, right-hand
// three-lane pool and little winners' podium. Front entrance is on the lot line.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, plasterTexture, roofTexture, brickTexture, glassTexture, tileTexture, drawing } from '../../style.mjs';

const M = {
  wall: 0, roof: 1, brick: 2, glass: 3, atlas: 4, tile: 5,
  ivory: 6, sage: 7, teal: 8, navy: 9, steel: 10, stone: 11,
  gold: 12, water: 13, peach: 14, wood: 15, dark: 16, leaf: 17, light: 18,
};
const rgb = (c) => [...c.map((n) => n / 255), 1];
const hex = (c) => '#' + c.map((n) => n.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const simple = { seg: 1, res: 4 };

function patch(cx, cy, cz, w, h, rect, facing = '+z') {
  const p = decal(M.atlas, cx, cy, cz, w, h, facing);
  const [x, y, rw, rh] = rect, u0 = x / 512, u1 = (x + rw) / 512, v0 = y / 512, v1 = (y + rh) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// The kit has gables but no barrel vault: a local, low-poly elliptical shell.
function barrel(cx, cz, w, d, eave, rise) {
  const count = 12, points = [];
  for (let i = 0; i <= count; i++) {
    const a = Math.PI * i / count;
    points.push([cx - Math.cos(a) * w / 2, eave + Math.sin(a) * rise]);
  }
  for (let i = 0; i < count; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    mesh(M.roof, [x0,y0,cz-d/2, x0,y0,cz+d/2, x1,y1,cz+d/2, x1,y1,cz-d/2],
      [nx,ny,0, nx,ny,0, nx,ny,0, nx,ny,0], [0,0, d/1.5,0, d/1.5,0.3, 0,0.3], [0,1,2, 0,2,3]);
  }
  for (const s of [-1, 1]) {
    const P = [cx,eave,cz+s*d/2], N = [0,0,s], U = [0.5,1], I = [];
    for (const [x,y] of points) { P.push(x,y,cz+s*d/2); N.push(0,0,s); U.push((x-cx)/w+0.5, 1-(y-eave)/rise); }
    for (let i=1; i<=count; i++) I.push(...(s > 0 ? [0,i+1,i] : [0,i,i+1]));
    mesh(M.wall, P, N, U, I);
  }
  // Three standing seams following the rounded vault, ending at the gutters.
  for (const z of [cz-d/2+0.025, cz, cz+d/2-0.025]) for (let i=0; i<count; i++) {
    const [x0,y0] = points[i], [x1,y1] = points[i+1];
    const p = box(M.navy, (x0+x1)/2, (y0+y1)/2+0.009, z, Math.hypot(x1-x0,y1-y0)+0.016, 0.024, 0.027);
    transform(p, { rotZ: Math.atan2(y1-y0,x1-x0)*180/Math.PI, about: [(x0+x1)/2,(y0+y1)/2+0.009,z] });
  }
}

function rod(mat, a, b, r = 0.02) {
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], length=Math.hypot(dx,dy,dz);
  const p=cylinder(mat,0,0,0,r,length,{seg:8,res:10});
  transform(p,{rotZ:-Math.acos(dy/length)*180/Math.PI});
  transform(p,{rotY:-Math.atan2(dz,dx)*180/Math.PI, move:a.map((v,k)=>(v+b[k])/2)});
  return p;
}

function trophy(cx, cz) {
  box(M.stone,cx,4.055,cz,0.7,0.17,0.65);
  cylinder(M.gold,cx,4.19,cz,0.24,0.10,{seg:12,res:2});
  cylinder(M.gold,cx,4.365,cz,0.085,0.26,{seg:10,res:2});
  // A tapered cup with a dark inner rim; all geometry remains comfortably cheap.
  const rings=[[4.48,0.12],[4.61,0.24],[4.96,0.36],[5.09,0.37]], P=[],N=[],U=[],I=[];
  for (let j=0;j<rings.length;j++) for (let i=0;i<=12;i++) {
    const a=i/12*Math.PI*2, [y,r]=rings[j];
    P.push(cx+r*Math.cos(a),y,cz+r*Math.sin(a)); N.push(Math.cos(a),0.3,Math.sin(a)); U.push(i/12,j/3);
  }
  for(let j=0;j<rings.length-1;j++) for(let i=0;i<12;i++){const k=j*13+i;I.push(k,k+13,k+14,k,k+14,k+1);}
  mesh(M.gold,P,N,U,I);
  cylinder(M.gold,cx,5.09,cz,0.39,0.065,{seg:12,res:2});
  cylinder(M.wood,cx,5.127,cz,0.30,0.009,{seg:12,res:2});
  cylinder(M.gold,cx,5.175,cz,0.19,0.09,{seg:10,res:2});
  cylinder(M.gold,cx,5.26,cz,0.09,0.08,{seg:8,res:2});
  // Small diamond finial, with its upper vertex setting the catalog height.
  mesh(M.gold,[cx,5.42,cz, cx-0.075,5.3,cz-0.075, cx+0.075,5.3,cz-0.075, cx+0.075,5.3,cz+0.075,cx-0.075,5.3,cz+0.075],
    [0,1,0,-0.7,0.3,-0.7,0.7,0.3,-0.7,0.7,0.3,0.7,-0.7,0.3,0.7], [0.5,0,0,1,1,1,1,0,0,0], [0,2,1,0,3,2,0,4,3,0,1,4]);
  for(const s of [-1,1]){
    const a=[cx+s*0.34,4.97,cz],b=[cx+s*0.53,4.96,cz],c=[cx+s*0.5,4.66,cz],d=[cx+s*0.23,4.62,cz];
    rod(M.gold,a,b,0.045);rod(M.gold,b,c,0.045);rod(M.gold,c,d,0.045);
  }
}

function frontWindow(x,y,z,w,h,interior=false) {
  box(M.navy,x,y,z,w+0.12,h+0.12,0.075);
  decal(M.glass,x,y,z+0.04,w,h,'+z');
  box(M.ivory,x,y,z+0.05,0.045,h,0.04);
  box(M.ivory,x,y+0.12,z+0.055,w,0.045,0.04);
  box(M.stone,x,y-h/2-0.055,z+0.08,w+0.22,0.085,0.18);
  if(interior) patch(x,y-h*0.12,z+0.065,w-0.1,h*0.60,[5,262,246,180]);
}

function sideWindow(x,y,z,w,h,facing='+x',interior=false) {
  const s=facing==='+x'?1:-1;
  box(M.navy,x,y,z,0.075,h+0.12,w+0.12);
  decal(M.glass,x+s*0.04,y,z,w,h,facing);
  if(interior) patch(x+s*0.047,y-h*0.12,z,w-0.10,h*0.60,[262,262,244,180],facing);
  box(M.ivory,x+s*0.06,y,z,0.035,h,0.045);
  box(M.ivory,x+s*0.06,y+0.1,z,0.035,0.04,w);
  box(M.stone,x+s*0.08,y-h/2-0.06,z,0.18,0.085,w+0.20);
}

function planter(x,z) {
  roundedBox(M.peach,x,0.34,z,0.36,0.38,0.36,0.035,simple);
  box(M.dark,x,0.54,z,0.27,0.025,0.27);
  for(const [dx,dz,h] of [[0,0,0.4],[-0.10,0.03,0.24],[0.09,-0.04,0.28]]){
    box(M.wood,x+dx,0.53+h/2,z+dz,0.025,h,0.025);
    roundedBox(M.leaf,x+dx,0.57+h,z+dz,0.23,0.3,0.22,0.08,simple);
  }
}

function artwork() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
  <rect width="512" height="512" fill="${C.ivory}"/>
  <rect x="4" y="4" width="504" height="100" rx="14" fill="${C.ivory}" stroke="${C.teal}" stroke-width="5"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
  <text x="256" y="51" font-size="40" font-weight="bold" fill="${C.charcoal}">실내 체육관 &amp; 수영장</text>
  <text x="256" y="84" font-size="17">우리 동네 건강 쉼터</text>
  </g>
  <rect x="4" y="116" width="120" height="124" rx="12" fill="${C.teal}"/>
  <g fill="none" stroke="${C.ivory}" stroke-width="7" stroke-linecap="round"><path d="M19 203q11-12 22 0t22 0t22 0t22 0M19 220q11-12 22 0t22 0t22 0t22 0M39 180l30-17 20 22M69 163l-20-14"/></g><circle cx="91" cy="153" r="10" fill="${C.ivory}"/>
  <rect x="132" y="116" width="120" height="124" rx="12" fill="${C.peach}"/>
  <g fill="none" stroke="${C.navy}" stroke-width="5"><circle cx="192" cy="177" r="43"/><path d="M150 177h84M192 134v86M162 146q48 31 0 62M222 146q-48 31 0 62"/></g>
  <rect x="260" y="116" width="120" height="124" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
  <g font-family="WenQuanYi Zen Hei" fill="${C.navy}" text-anchor="middle"><text x="320" y="145" font-size="20">수영 강습</text><text x="320" y="174" font-size="16">06:00–21:00</text><text x="320" y="200" font-size="18">함께 운동해요</text><text x="320" y="225" font-size="16">매주 월요일 휴관</text></g>
  <rect x="388" y="116" width="120" height="124" rx="8" fill="${C.navy}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}"><text x="448" y="146" font-size="17">생활체육로</text><text x="448" y="213" font-size="62">24</text></g>
  <rect x="0" y="256" width="256" height="192" fill="url(#room)"/><path d="M0 375h256v73H0" fill="${C.sand}"/>
  <path d="M14 409h229M39 378l-16 70M216 378l18 70M82 378v70M177 378v70" fill="none" stroke="${C.ivory}" stroke-width="3"/>
  <ellipse cx="128" cy="410" rx="26" ry="12" fill="none" stroke="${C.ivory}" stroke-width="3"/>
  <path d="M83 279h89v55H83z" fill="${C.ivory}"/><path d="M109 307h37v24h-37" fill="none" stroke="${C.peach}" stroke-width="5"/><path d="M110 331l9 25h18l9-25" fill="none" stroke="${C.ivory}" stroke-width="3"/>
  <rect x="15" y="301" width="40" height="70" fill="${C.sage}"/><path d="M22 311h27M22 323h27M22 335h27" stroke="${C.ivory}" stroke-width="3"/>
  <path d="M8 268l63 40M175 266l69 42" stroke="${C.white}" opacity=".4" stroke-width="7"/>
  <rect x="256" y="256" width="256" height="192" fill="url(#room)"/>
  <path d="M256 365h256v83H256" fill="${C.teal}"/><path d="M282 375l-17 73M345 375l-6 73M410 375l7 73M476 375l18 73" stroke="${C.ivory}" stroke-width="4"/>
  <path d="M260 400q21-9 42 0t42 0t42 0t42 0t42 0t42 0M260 425q21-9 42 0t42 0t42 0t42 0t42 0t42 0" fill="none" stroke="${C.sky}" stroke-width="5"/>
  <g fill="${C.ivory}"><rect x="278" y="278" width="48" height="64" rx="3"/><rect x="357" y="278" width="48" height="64" rx="3"/><rect x="436" y="278" width="48" height="64" rx="3"/></g>
  <path d="M273 266l65 44M425 265l66 44" stroke="${C.white}" opacity=".4" stroke-width="7"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}"><text x="64" y="488" font-size="25">안전 수영</text><text x="192" y="488" font-size="25">이용 안내</text><text x="296" y="500" font-size="48">1</text><text x="376" y="500" font-size="48">2</text><text x="456" y="500" font-size="48">3</text></g>
  <rect x="0" y="240" width="512" height="16" fill="${C.sky}"/>
  <path d="M0 245q16-5 32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0M0 252q16-4 32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0" fill="none" stroke="${C.ivory}" stroke-width="1.2"/>
  </svg>`;
}

export default async function make(row) {
  // Lot, narrow planted edges and the original compact single-volume hall.
  box(M.stone,0,0.06,0,row.w,0.12,row.d);
  box(M.sage,0,0.14,0,5.00,0.04,4.70);
  box(M.ivory,0,0.19,0,4.78,0.06,4.48);
  const cx=-0.73, cz=-0.57;
  box(M.stone,cx,0.35,cz,2.98,0.26,2.66);
  box(M.wall,cx,1.68,cz,2.94,2.4,2.62,{uv:1.6,res:0.75});
  box(M.brick,cx,0.68,cz,2.96,0.41,2.64,{uv:1.4});
  roundedBox(M.sage,cx,2.87,cz,3.07,0.15,2.74,0.025,simple);
  barrel(cx,cz,3.08,2.74,2.93,1.07);
  trophy(cx,cz);
  // Low roof exhausts penetrate the curved shell instead of hovering over it.
  for(const [x,z] of [[-1.48,-1.37],[-0.10,-1.37]]){
    const roofY=2.93+1.07*Math.sqrt(1-((x-cx)/1.54)**2);
    cylinder(M.steel,x,roofY+0.08,z,0.10,0.25,{seg:8,res:2});
    cylinder(M.navy,x,roofY+0.21,z,0.15,0.055,{seg:8,res:2});
  }

  // Main Korean sign, with separate sports pictograms on the high front.
  roundedBox(M.teal,cx,3.18,0.84,2.80,0.60,0.12,0.045,simple);
  patch(cx,3.18,0.906,2.72,0.55,[0,0,512,108]);
  patch(cx-0.29,3.69,0.808,0.38,0.38,[128,112,128,132]);
  patch(cx+0.29,3.69,0.808,0.38,0.38,[0,112,128,132]);
  roundedBox(M.teal,cx,3.23,-1.965,2.30,0.48,0.07,0.025,simple);
  patch(cx,3.23,-2.004,2.23,0.43,[0,0,512,108],'-z');
  frontWindow(-1.76,1.7,0.77,0.45,1.62,true);
  frontWindow(0.40,1.73,0.77,0.35,1.54);
  for(const z of [-1.15,-0.1]) sideWindow(0.77,1.83,z,0.66,1.20,'+x',true);
  for(const z of [-1.13,0.02]) sideWindow(-2.22,1.88,z,0.72,1.12,'-x',true);
  for(const x of [-1.45,-0.15]) {
    box(M.navy,x,1.91,-1.91,0.86,1.08,0.07);
    decal(M.glass,x,1.91,-1.95,0.75,0.96,'-z');
    box(M.ivory,x,1.91,-1.96,0.035,0.96,0.025);
    box(M.stone,x,1.35,-1.98,0.98,0.08,0.18);
  }
  // A low glazed entry lobby reaches the required entrance (0,+2.45).
  box(M.wall,-0.22,1.32,1.57,1.68,2.20,1.69,{uv:1.4,res:0.8});
  box(M.brick,-0.22,0.47,1.57,1.7,0.50,1.70,{uv:1.4});
  roundedBox(M.sage,-0.22,2.46,1.56,1.91,0.16,1.78,0.045,simple);
  for(const x of [-0.85,-0.35,0.15,0.60])box(M.teal,x,2.544,1.53,0.018,0.012,1.59);
  box(M.teal,-0.22,2.35,2.407,1.82,0.10,0.06);
  box(M.navy,0,1.31,2.413,1.17,2.10,0.072);
  for(const x of [-0.275,0.275]) {
    decal(M.glass,x,1.36,2.450,0.50,1.87,'+z');
    box(M.ivory,x,0.44,2.444,0.50,0.18,0.008);
  }
  box(M.ivory,0,1.35,2.446,0.045,1.95,0.008);
  for(const x of [-0.09,0.09]) box(M.steel,x,1.27,2.448,0.027,0.35,0.004);
  box(M.stone,0,0.20,2.28,1.39,0.16,0.34);
  box(M.gold,0,0.285,2.30,0.68,0.012,0.23);
  sideWindow(0.638,1.50,1.54,0.99,1.32,'+x',true);
  sideWindow(-1.078,1.50,1.54,0.99,1.32,'-x',true);
  patch(-0.86,1.73,2.427,0.28,0.29,[384,112,128,132]);
  box(M.teal,-0.86,1.13,2.42,0.30,0.52,0.04);
  patch(-0.86,1.13,2.444,0.27,0.47,[256,112,128,132]);
  box(M.navy,0.46,2.23,2.40,0.15,0.16,0.10);
  box(M.light,0.46,2.21,2.449,0.10,0.09,0.002);

  // Original outdoor demonstration pool, mini starting blocks and lane ropes.
  box(M.tile,1.51,0.32,0.07,1.36,0.20,3.58,{uv:0.8});
  box(M.water,1.51,0.428,0.07,1.17,0.018,3.34);
  patch(1.51,0.439,0.07,1.17,3.34,[0,240,512,16],'up');
  for(const x of [0.87,2.15]) box(M.ivory,x,0.46,0.07,0.11,0.10,3.64);
  for(const z of [-1.72,1.86]) box(M.ivory,1.51,0.46,z,1.39,0.10,0.13);
  for(const x of [1.30,1.72]) {
    box(M.peach,x,0.448,0.07,0.027,0.025,3.37);
    for(const z of [-1.35,-0.90,-0.45,0,0.45,0.90,1.35]) box(M.ivory,x,0.461,z,0.041,0.015,0.11);
  }
  for(const [i,x] of [1.09,1.51,1.93].entries()){
    box(M.steel,x,0.52,1.82,0.13,0.22,0.14);
    roundedBox(M.navy,x,0.65,1.82,0.28,0.07,0.26,0.015,simple);
    patch(x,0.691,1.82,0.15,0.15,[256+i*80,448,80,64],'up');
  }
  for(const [x,z,w,d] of [[1.08,-0.85,0.13,0.46],[1.52,0.6,0.12,0.56],[1.95,-0.15,0.11,0.4]]) box(M.ivory,x,0.44,z,w,0.005,d);
  box(M.stone,1.51,0.70,-1.93,0.30,0.96,0.21);
  roundedBox(M.sage,1.51,1.23,-1.72,0.43,0.10,0.65,0.025,simple);
  patch(1.51,0.87,-1.816,0.28,0.30,[0,112,128,132]);
  // Pool ladder: two continuous bent rails, with rungs reaching the water.
  for(const z of [-0.98,-0.55]){
    const points=[[2.29,0.22,z],[2.29,0.84,z],[2.25,0.93,z],[2.10,0.93,z],[2.04,0.84,z],[2.04,0.43,z]];
    for(let i=0;i<points.length-1;i++)rod(M.steel,points[i],points[i+1],0.022);
  }
  for(const y of [0.49,0.66,0.82])rod(M.steel,[2.04,y,-0.98],[2.04,y,-0.55],0.018);
  // A real open-centred lifebuoy, not an opaque disk, on the pool-side stand.
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2,b=(i+1)/12*Math.PI*2;
    rod(i%3===0?M.ivory:M.peach,[1.51+0.18*Math.cos(a),0.83+0.18*Math.sin(a),-2.065],
      [1.51+0.18*Math.cos(b),0.83+0.18*Math.sin(b),-2.065],0.04);
  }
  patch(1.51,1.08,-2.042,0.35,0.15,[0,448,128,64],'-z');

  // Winner's podium survives the refinement, now with legible numbers.
  for(const [x,h,num] of [[-1.99,0.24,1],[-1.64,0.40,0],[-1.29,0.18,2]]){
    box(M.ivory,x,0.22+h/2,1.88,0.33,h,0.44);
    box(num===0?M.gold:M.sage,x,0.23+h,1.88,0.33,0.025,0.44);
    patch(x,0.22+h/2,2.105,0.20,Math.min(h-0.02,0.24),[256+num*80,448,80,64]);
  }
  planter(-1.90,1.05);

  // Long bench and paired bins behind the hall, mounted utilities and gutters.
  for(const x of [-1.6,-0.45])box(M.navy,x,0.38,-2.16,0.08,0.33,0.31);
  for(const z of [-2.28,-2.15,-2.02])box(M.wood,-1.025,0.56,z,1.38,0.065,0.09);
  for(const x of [-1.6,-0.45])box(M.navy,x,0.78,-2.31,0.065,0.54,0.06);
  for(const y of [0.75,0.90])box(M.wood,-1.025,y,-2.31,1.38,0.10,0.05);
  planter(-2.04,-2.13);
  for(const [x,mat] of [[0.17,M.teal],[0.55,M.navy]]){
    roundedBox(mat,x,0.50,-2.16,0.28,0.55,0.29,0.025,simple);
    box(M.steel,x,0.79,-2.16,0.30,0.045,0.31);
    box(M.dark,x,0.82,-2.16,0.15,0.025,0.11);
  }
  for(const x of [-2.25,0.79]){
    box(M.teal,x,2.92,-0.57,0.09,0.09,2.82);
    const z=-1.81;
    cylinder(M.teal,x,1.54,z,0.035,2.70,{seg:8,res:4});
    for(const y of [0.57,1.53,2.50])box(M.steel,x,y,z,0.095,0.05,0.095);
    box(M.teal,x,0.22,z+0.05,0.08,0.07,0.17);
  }
  box(M.steel,-2.36,0.94,-1.12,0.28,0.46,0.78);
  cylinder(M.navy,-2.51,0.94,-1.23,0.16,0.025,{axis:'x',seg:12,res:4});
  for(const y of [0.85,0.94,1.03])box(M.steel,-2.53,y,-1.23,0.02,0.018,0.28);
  for(const z of [-1.39,-0.85])box(M.navy,-2.36,0.67,z,0.35,0.10,0.055);
  // The short insulated service pair returns from the condenser into the wall.
  rod(M.ivory,[-2.43,0.89,-0.68],[-2.43,0.55,-0.68],0.022);
  rod(M.ivory,[-2.43,0.55,-0.68],[-2.17,0.55,-0.68],0.022);

  const materials = [
    {name:'Warm cream render',texture:0},{name:'Slate blue barrel roof',texture:1},
    {name:'Warm brick plinth',texture:2},{name:'Opaque reflected glass',texture:3},
    {name:'Korean signs and room illustrations',texture:4},{name:'Glazed pool tiles',texture:5},
    ...[['ivory','ivory'],['sage','sage'],['teal','teal'],['navy','navy'],['steel','steel'],['stone','warmGrey'],
      ['gold','brass'],['water','teal'],['peach','peach'],['wood','sand'],['dark','charcoal'],['leaf','sage'],['light','butter']]
      .map(([name,key])=>({name,color:rgb(PALETTE[key])})),
  ];
  const textures = [
    await plasterTexture(PALETTE.cream,{size:256}),await roofTexture(PALETTE.navy,{size:256,rows:6}),
    await brickTexture(PALETTE.clay,{size:256,rows:9}),await glassTexture({tint:PALETTE.sky,size:128}),
    await drawing(artwork(),512,512),await tileTexture(PALETTE.sky,{size:128,count:6}),
  ];
  return {materials,textures,bake:{rays:48,far:1.2,strength:0.43}};
}
