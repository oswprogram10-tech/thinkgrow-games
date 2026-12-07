// Four open factory dioramas. Coordinates retain the source walls, roofs and equipment.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, brickTexture, concreteTexture, woodTexture } from '../../style.mjs';

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const color = (c, alpha = 1) => [...c.map(v => linear(v / 255)), alpha];
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const M = { wall: 0, inner: 1, roof: 2, trim: 3, glass: 4, steel: 5, dark: 6,
  wood: 7, brick: 8, floor: 9, sign: 10, clay: 11, mint: 12, yellow: 13,
  leaf: 14, lamp: 15, navy: 16, warm: 17 };
const names = ['아스팔트 혼합 플랜트', '벽돌 소성 공장', '기와 제조 공장', '판유리 제조 공장'];

// This atlas is identical in all four GLBs. Only the large Korean sign drawing is 512 px.
async function textures() {
  const signs = names.map((name, i) => `<g transform="translate(0 ${i * 56})">
    <rect x="0" y="0" width="512" height="56" rx="5" fill="#f8f4e8"/>
    <rect x="4" y="4" width="504" height="48" rx="3" fill="none" stroke="#78b2b0" stroke-width="3"/>
    <text x="256" y="33" text-anchor="middle" font-size="29" font-weight="bold" fill="#436470">${name}</text>
    <text x="256" y="48" text-anchor="middle" font-size="10" fill="#718170">동네 산업 · 안전과 품질을 먼저</text></g>`).join('');
  const labels = [
    ['23-1', '산업로', '#78b2b0'], ['24-1', '산업로', '#ce9678'],
    ['25-1', '산업로', '#ce9678'], ['26-1', '산업로', '#78b2b0'],
    ['안전 제일', '보호구 착용', '#f0dea0'], ['품질 검사', '작업 기록', '#b2decd'],
    ['영업중', '사무실', '#b2decd'], ['분리수거', '깨끗한 동네', '#b0d0e0'],
    ['혼합 · 출하', '01  02  03', '#f0dea0'], ['소성 · 냉각', '고온 주의', '#f2c4aa'],
    ['성형 · 건조', '기와 작업실', '#f2c4aa'], ['절단 · 검사', '유리 작업실', '#b2decd'],
    ['출입구', '천천히 걸어요', '#b0d0e0'], ['작업 일지', '오늘도 안전하게', '#f8f4e8'],
    ['원료', 'MATERIAL', '#f0dea0'], ['완제품', 'QUALITY OK', '#b2decd'],
  ].map(([text, sub, fill], i) => {
    const x = (i % 4) * 128, y = 240 + Math.floor(i / 4) * 64;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${fill}"/>
      <rect x="3" y="3" width="122" height="58" rx="4" fill="none" stroke="#f8f4e8" stroke-width="2"/>
      <text x="64" y="29" text-anchor="middle" font-size="21" font-weight="bold" fill="#435967">${text}</text>
      <text x="64" y="48" text-anchor="middle" font-size="12" fill="#435967">${sub}</text></g>`;
  }).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f8f4e8"/><g font-family="WenQuanYi Zen Hei,sans-serif">${signs}${labels}</g></svg>`, 512, 512),
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.clay, { size: 256, rows: 7, mortar: P.cream }),
    await concreteTexture(P.sand, { size: 128, joint: 0.5 }),
  ];
}

function mesh(mat, vertices, faces, normals) {
  const positions = [], ns = [], uvs = [], indices = [];
  for (const f of faces) {
    const a = vertices[f[0]], b = vertices[f[1]], c = vertices[f[2]];
    const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    const q = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const length = Math.hypot(...q) || 1, n = q.map(v => v / length), base = positions.length / 3;
    for (const ix of f) { positions.push(...vertices[ix]); ns.push(...(normals?.[ix] || n)); uvs.push(vertices[ix][0], -vertices[ix][2]); }
    for (let i = 1; i < f.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const part = { material: mat, positions, normals: ns, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part); return part;
}

function sheet(mat, x0, x1, y0, y1, z0, z1, thickness = 0.045) {
  return mesh(mat, [[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1],
    [x0,y0-thickness,z0],[x1,y1-thickness,z0],[x1,y1-thickness,z1],[x0,y0-thickness,z1]],
    [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]]);
}

function label(which, x, y, z, w, h, facing = '+z', large = false) {
  const p = decal(M.sign, x, y, z, w, h, facing);
  const rect = large ? [0, which * 56, 512, 56] : [(which % 4) * 128, 240 + Math.floor(which / 4) * 64, 128, 64];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + 1 + p.uvs[i] * (rect[2] - 2)) / 512;
    p.uvs[i + 1] = (rect[1] + 1 + p.uvs[i + 1] * (rect[3] - 2)) / 512;
  }
  return p;
}

function soft(mat, x, y, z, w, h, d, r = 0.018) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });
}
function cyl(mat, x, y, z, r, h, extra = {}) {
  return cylinder(mat, x, y, z, r, h, { seg: 12, res: 10, ...extra });
}
function bar(mat, a, b, width = 0.035) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, width, length, width);
  transform(p, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI });
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function leaf(x, y, z, r, h) {
  mesh(M.leaf, [[x,y+h/2,z],[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r],[x,y-h/2,z]],
    [[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]]);
}
function plant(x, z, floor = 0.12, small = false) {
  const k = small ? 0.65 : 1;
  cyl(M.clay, x, floor + 0.12*k, z, 0.14*k, 0.24*k, { seg: 8 });
  cyl(M.trim, x, floor + 0.23*k, z, 0.151*k, 0.045*k, { seg: 8 });
  cyl(M.warm, x, floor + 0.254*k, z, 0.122*k, 0.012*k, { seg: 8 });
  for (const [dx, dz, h] of [[-0.065,0,0.29],[0.06,0.03,0.34],[0,-0.06,0.42]]) {
    leaf(x+dx*k, floor+(0.26+h/2)*k, z+dz*k, 0.105*k, h*k);
  }
}
function bench(x, z, floor = 0.12, w = 1.15) {
  for (const dx of [-w*0.37,w*0.37]) {
    box(M.navy, x+dx, floor+0.21, z, 0.055, 0.42, 0.38);
    box(M.navy, x+dx, floor+0.52, z-0.16, 0.045, 0.63, 0.045);
  }
  for (let i=0;i<3;i++) box(M.wood,x,floor+0.43,z-0.14+i*0.14,w,0.06,0.115);
  for (let i=0;i<2;i++) box(M.wood,x,floor+0.65+i*0.14,z-0.18,w,0.11,0.05);
}

function room(cfg) {
  const { x, w, back, front, height } = cfg, center = (back+front)/2, d=front-back;
  box(M.floor,x,0.06,center,w,0.12,d,{uv:2});
  // Three original walls, and deliberately no front wall, fascia spanning the opening, or added side wall.
  for (const side of [-1,1]) {
    box(M.wall,x+side*(w/2-0.09),(height+0.12)/2,center,0.18,height-0.12,d);
    box(M.inner,x+side*(w/2-0.181),(height+0.12)/2,center,0.012,height-0.12,d-0.18);
    box(M.trim,x+side*(w/2-0.09),height-0.025,center,0.18,0.05,d);
  }
  // Back wall is built around true window openings; glass stays a single clean opaque pane.
  const wy=height*0.55, wh=0.60, left=x-w/2, right=x+w/2, windows=[x-w*0.23,x,x+w*0.23];
  box(M.wall,x,(0.12+wy)/2,back+0.09,w,wy-0.12,0.18);
  box(M.wall,x,(wy+wh+height)/2,back+0.09,w,height-wy-wh,0.18);
  let edge=left;
  for (const wx of windows) {
    box(M.wall,(edge+wx-0.35)/2,wy+wh/2,back+0.09,wx-0.35-edge,wh,0.18);
    edge=wx+0.35;
    box(M.glass,wx,wy+wh/2,back-0.105,0.70,wh,0.028);
    for (const dx of [-0.39,0,0.39]) box(M.trim,wx+dx,wy+wh/2,back-0.145,dx===0?0.032:0.055,wh+0.11,0.046);
    for (const yy of [wy-0.035,wy+0.25,wy+wh+0.035]) box(M.trim,wx,yy,back-0.145,0.83,0.045,0.046);
    box(M.trim,wx,wy-0.075,back-0.130,0.92,0.07,0.19);
    // Interior sill, file folders and a plant are visible through the open factory room.
    box(M.wood,wx,wy-0.035,back+0.23,0.80,0.045,0.28);
    for(let i=0;i<3;i++) box(i===1?M.mint:M.yellow,wx-0.24+i*0.075,wy+0.075,back+0.25,0.055,0.18,0.10);
    plant(wx+0.22,back+0.27,wy-0.012,true);
  }
  box(M.wall,(edge+right)/2,wy+wh/2,back+0.09,right-edge,wh,0.18);
  // Painted inner strips sit a few millimetres proud of the masonry, with no coplanar surfaces.
  box(M.inner,x,(0.12+wy)/2,back+0.184,w-0.36,wy-0.12,0.012);
  box(M.inner,x,(wy+wh+height)/2,back+0.184,w-0.36,height-wy-wh,0.012);
  box(M.roof,x,0.22,back+0.198,w-0.36,0.15,0.018);
  for(const side of [-1,1]) {
    const px=x+side*(w/2-0.24);
    cyl(M.roof,px,height*0.50,back+0.245,0.033,height-0.30,{seg:8});
    for(const y of [0.40,height-0.40]) box(M.steel,px,y,back+0.236,0.12,0.04,0.10);
  }
  // Workshop lights are attached to the underside of the retained rear roof.
  for(const lx of [x-w*0.19,x+w*0.19]) {
    box(M.steel,lx,height-0.03,back+0.65,0.055,0.20,0.055);
    box(M.roof,lx,height-0.15,back+0.65,0.72,0.06,0.19);
    box(M.lamp,lx,height-0.186,back+0.65,0.64,0.016,0.13);
  }
  return { wy, windows };
}

function arch(cfg) {
  const {x,w,back,roofFront,eave}=cfg;
  const profile=Array.from({length:25},(_,i)=>{const a=Math.PI*i/24;return[x+Math.cos(a)*w/2,eave+Math.sin(a)*0.75];});
  for(let i=0;i<profile.length-1;i++) {
    const [x0,y0]=profile[i+1],[x1,y1]=profile[i];
    sheet(M.roof,x0,x1,y0,y1,back,roofFront);
    // Standing seams follow the barrel roof, keeping its original curved silhouette.
    if(i%2===0 && i>0) bar(M.mint,[x0,y0+0.012,roofFront-0.035],[x1,y1+0.012,roofFront-0.035],0.026);
  }
  for(let i=2;i<23;i+=3) {
    const [px,py]=profile[i];
    box(M.mint,px,py+0.012,(back+roofFront)/2,0.028,0.025,roofFront-back-0.02);
  }
  // Gutters touch the eaves on the two ends of the curved strip.
  for(const s of [-1,1]) box(M.roof,x+s*(w/2-0.05),eave+0.02,(back+roofFront)/2,0.10,0.07,roofFront-back);
}

function mainSign(index,x,y,z,w) {
  soft(M.navy,x,y,z,w+0.08,0.46,0.09,0.018);
  label(index,x,y,z+0.049,w,0.39,'+z',true);
  for(const dx of [-w*0.40,w*0.40]) box(M.navy,x+dx,y+0.24,z-0.018,0.045,0.18,0.07);
}

function entrance(row,index,front) {
  const x=row.entrance.x;
  // The first three catalog approach points are 75 mm beyond the physical envelope.
  // Their porch stops exactly at d/2; the door remains on that approach axis.
  const end=Math.min(row.d/2,row.entrance.z+0.174), z=end-0.18;
  const base=0.045;
  box(M.floor,x,base/2,end-0.29,1.50,base,0.58,{uv:1.5});
  box(M.trim,x,0.076,z-0.025,1.09,0.062,0.29);
  box(M.trim,x,0.93,z-0.055,1.01,1.71,0.10);
  box(M.glass,x,0.91,z+0.006,0.85,1.55,0.030);
  for(const dx of [-0.43,0.43]) box(M.roof,x+dx,0.91,z+0.030,0.055,1.60,0.045);
  for(const y of [0.15,0.56,1.69]) box(M.roof,x,y,z+0.032,0.88,0.055,0.048);
  box(M.yellow,x+0.23,0.95,z+0.076,0.035,0.29,0.042);
  box(M.yellow,x,1.00,z+0.074,0.59,0.032,0.032);
  label(6,x-0.12,1.37,z+0.055,0.37,0.185);
  soft(M.roof,x,1.83,end-0.255,1.35,0.10,0.50);
  for(let i=0;i<6;i++) box(i%2?M.trim:M.mint,x-0.56+i*0.224,1.888,end-0.255,0.205,0.013,0.48);
  for(const dx of [-0.49,0.49]) bar(M.navy,[x+dx,1.62,z-0.10],[x+dx,1.79,end-0.025],0.04);
  // Two narrow returns support the door and canopy without closing the open bay.
  if(z-front>0.03) for(const dx of [-0.48,0.48]) box(M.trim,x+dx,0.91,(front+z)/2,0.06,1.72,z-front);
  box(M.navy,x-0.68,1.55,z-0.065,0.12,0.26,0.09);
  box(M.navy,x-0.57,1.55,z-0.070,0.26,0.04,0.10);
  soft(M.lamp,x-0.68,1.55,z-0.003,0.085,0.17,0.055,0.012);
  box(M.navy,x+0.66,1.27,z-0.043,0.26,0.17,0.055);
  box(M.trim,x+0.55,1.27,z-0.065,0.22,0.05,0.10);
  label(index,x+0.66,1.27,z-0.012,0.24,0.145);
}

function bin(x,z,floor=0.12) {
  soft(M.mint,x,floor+0.25,z,0.28,0.50,0.28,0.025);
  soft(M.roof,x,floor+0.51,z,0.31,0.055,0.31,0.012);
  box(M.dark,x,floor+0.49,z+0.159,0.12,0.035,0.018);
  label(7,x,floor+0.28,z+0.145,0.22,0.12);
}

function ac(x,back,y=1.05) {
  box(M.navy,x,y-0.2525,back+0.34,0.75,0.045,0.40);
  for(const dx of [-0.27,0.27]) box(M.navy,x+dx,y-0.16,back+0.20,0.04,0.30,0.055);
  soft(M.trim,x,y,back+0.36,0.75,0.46,0.30);
  cyl(M.navy,x-0.15,y,back+0.52,0.145,0.022,{axis:'z',seg:12});
  cyl(M.steel,x-0.15,y,back+0.536,0.11,0.014,{axis:'z',seg:12});
  for(let i=-2;i<=2;i++) box(M.navy,x-0.15+i*0.043,y,back+0.547,0.012,0.23,0.014);
  for(let i=0;i<4;i++) box(M.roof,x+0.20,y-0.115+i*0.075,back+0.52,0.18,0.018,0.023);
  cyl(M.trim,x+0.43,0.55,back+0.29,0.025,0.85,{seg:8});
  bar(M.trim,[x+0.32,y-0.16,back+0.37],[x+0.43,y-0.22,back+0.29],0.035);
}

function rack(x,z,{glass=false,width=2.325,height=2.79,floor=0}={}) {
  const t=0.1085;
  for(const dx of [-width/2,width/2]) box(M.roof,x+dx,(height+floor)/2,z,t,height-floor,0.93);
  for(let level=0;level<3;level++) {
    const sy=Math.max(floor+0.020,0.2325+0.93*level);
    box(M.trim,x,sy+0.05425,z,width,0.1085,0.93);
    const bottom=Math.max(floor+0.04,sy+0.124);
    for(let col=0;col<3;col++) {
      const px=x+(col-1)*(width*0.28),ww=0.5425;
      if(glass) {
        for(let k=0;k<3;k++) {
          const zz=z-0.217+k*0.217;
          box(M.glass,px,bottom+0.279,zz,0.5115,0.558,0.0543);
          box(M.mint,px,bottom+0.279,zz+0.030,0.025,0.558,0.012);
          box(M.trim,px,bottom+0.018,zz,0.55,0.036,0.075);
        }
      } else {
        box(M.wood,px,bottom+0.2635,z,ww,0.527,0.651);
        box(M.yellow,px,bottom+0.2635,z+0.331,0.035,0.527,0.017);
        box(M.trim,px,bottom+0.375,z+0.333,0.21,0.11,0.015);
        label(15,px,bottom+0.375,z+0.344,0.19,0.09);
        for(const dx of [-0.20,0.20]) box(M.warm,px+dx,bottom+0.2635,z+0.335,0.018,0.49,0.018);
      }
    }
  }
  // The original full-depth uprights remain full-depth; the side is not replaced with a wall.
  box(M.navy,x,height-0.06,z-0.49,width,0.06,0.035);
}

function machine(x,z) {
  box(M.roof,x,0.31,z,2.17,0.62,1.705);
  soft(M.trim,x-0.6975,1.4725,z+0.045,0.465,1.705,1.24);
  soft(M.wall,x+0.465,1.12375,z,1.085,1.0075,1.0075);
  cyl(M.navy,x+0.465,1.24,z+0.546,0.341,0.093,{axis:'z',seg:16});
  cyl(M.mint,x+0.465,1.24,z+0.601,0.265,0.025,{axis:'z',seg:16});
  cyl(M.trim,x+0.465,1.24,z+0.619,0.225,0.018,{axis:'z',seg:16});
  for(const [dx,dy] of [[-0.27,-0.24],[0.27,-0.24],[-0.27,0.24],[0.27,0.24]])
    cyl(M.steel,x+0.465+dx,1.24+dy,z+0.604,0.022,0.02,{axis:'z',seg:6});
  box(M.navy,x-0.70,1.68,z+0.679,0.26,0.29,0.035);
  box(M.glass,x-0.70,1.72,z+0.702,0.20,0.14,0.018);
  for(let i=0;i<3;i++) cyl(i===0?M.leaf:i===1?M.yellow:M.clay,x-0.77+i*0.07,1.60,z+0.71,0.022,0.015,{axis:'z',seg:6});
  for(let i=0;i<5;i++) box(M.steel,x+0.465,0.78+i*0.045,z+0.522,0.65,0.015,0.025);
  label(4,x-0.70,1.18,z+0.677,0.30,0.15);
  box(M.brick,x,0.13,z+0.86,1.98,0.18,0.08,{uv:1.2});
}

function tank(x,z,r,top,{cone=false,footRadius=r+0.124}={}) {
  cyl(M.floor,x,0.093,z,footRadius,0.186,{seg:20});
  cyl(M.trim,x,(0.186+top)/2,z,r,top-0.186,{seg:20});
  for(const y of [0.6975,1.705].filter(v=>v<top)) cyl(M.roof,x,y,z,r+0.028,0.062,{seg:20,caps:false});
  if(cone) {
    const vertices=[[x,3.007,z],...Array.from({length:21},(_,i)=>[x+r*Math.cos(i*Math.PI/10),top,z+r*Math.sin(i*Math.PI/10)])];
    mesh(M.roof,vertices,Array.from({length:20},(_,i)=>[0,i+2,i+1]));
  } else {
    cyl(M.roof,x,top+0.05425,z,r*0.92,0.1085,{seg:20});
    cyl(M.mint,x,top+0.118,z,r*0.34,0.035,{seg:12});
  }
  box(M.roof,x,0.50,z+r+0.021,0.10,0.38,0.07);
  cyl(M.yellow,x,0.51,z+r+0.071,0.095,0.026,{axis:'z',seg:10});
  bar(M.navy,[x-0.08,0.51,z+r+0.089],[x+0.08,0.51,z+r+0.089],0.023);
  label(14,x,Math.min(top-0.30,1.22),z+r+0.011,Math.min(r*0.70,0.50),0.24);
}

function asphalt(row) {
  const cfg={x:-0.30225,w:6,back:-2.145,front:1.855,height:2.12,roofFront:-0.225,eave:2};
  room(cfg); arch(cfg); entrance(row,0,cfg.front);
  tank(-2.53425,0.005,1.023,2.511,{footRadius:1.147});
  tank(-1.21675,0.47,0.465,1.736);
  tank(1.74375,0.315,0.6975,2.356,{cone:true});
  for(const dx of [-0.6975,0.6975]) box(M.roof,1.74375+dx,0.73625,0.315,0.124,1.1625,0.124);
  // Retain the outboard covered hopper with its pale slats and single stored sack.
  for(const x of [2.42575,3.54175]) box(M.roof,x,0.50375,0.315,0.1395,1.0075,0.992);
  box(M.roof,2.98375,1.1005,0.315,1.395,0.186,0.961);
  for(let i=0;i<7;i++) box(M.trim,2.383875+i*0.1999375,1.23225,0.315,0.155,0.0465,0.93);
  soft(M.yellow,2.98375,0.42625,0.315,0.465,0.5425,0.5425);
  box(M.wood,2.98375,0.1075,0.315,0.64,0.095,0.65);
  // Inspection ladder stays against the large silo, not suspended in space.
  for(const dx of [-0.16,0.16]) box(M.navy,-2.53425+dx,1.49,1.046,0.035,1.83,0.035);
  for(let i=0;i<7;i++) box(M.steel,-2.53425,0.65+i*0.26,1.071,0.35,0.035,0.035);
  // A continuous low manifold joins the small vessel to the mixing silo.
  cyl(M.navy,0.2635,0.38,1.105,0.044,2.9615,{axis:'x',seg:10});
  for(const [x,zz] of [[-1.21675,0.995],[1.74375,1.025]]) {
    cyl(M.navy,x,0.38,zz,0.044,2*(1.105-zz),{axis:'z',seg:10});
    cyl(M.trim,x,0.38,1.105,0.075,0.08,{axis:'x',seg:10});
  }
  for(const x of [-0.13,0.67]) {
    cyl(M.steel,x,0.49,1.105,0.018,0.22,{seg:8});
    cyl(M.navy,x,0.62,1.122,0.083,0.045,{axis:'z',seg:12});
    cyl(M.trim,x,0.62,1.150,0.063,0.015,{axis:'z',seg:12});
    bar(M.navy,[x,0.62,1.162],[x+0.028,0.65,1.162],0.012);
  }
  mainSign(0,-0.11,2.39,-0.193,2.42);
  ac(0.60,cfg.back,1.28);
  plant(-1.14,1.61); bin(1.80,1.49); bench(0.03,1.36,0.12,1.02);
  return cfg;
}

function brick(row) {
  const cfg={x:0,w:11.5,back:-1.895,front:1.605,height:2.22,roofFront:-0.215,eave:2.10};
  room(cfg); arch(cfg); entrance(row,1,cfg.front);
  rack(-4.278,-0.01375); machine(3.9215,0.2575);
  for(const x of [-3.45,2.53]) {
    // The original twin slim stacks, capped exactly at the catalog height.
    cyl(M.trim,x,3.055,-1.125,0.18,1.35,{seg:12});
    cyl(M.clay,x,2.48,-1.125,0.183,0.20,{seg:12,caps:false});
    cyl(M.roof,x,3.685,-1.125,0.182,0.09,{seg:12,caps:false});
    cyl(M.dark,x,3.713,-1.125,0.134,0.012,{seg:12});
    cyl(M.steel,x,2.44,-1.125,0.25,0.10,{seg:12});
  }
  mainSign(1,0.05,2.46,-0.169,3.08);
  // Low tunnel kiln and its load table add readable detail without blocking the cutaway.
  box(M.brick,0.45,0.43,-0.46,2.80,0.62,0.90,{uv:1.4});
  soft(M.roof,0.45,0.78,-0.46,2.91,0.08,0.99);
  for(let i=0;i<5;i++) {
    const x=-0.57+i*0.50;
    box(M.clay,x,0.91,-0.46,0.42,0.16,0.62);
    box(M.trim,x,1.01,-0.46,0.032,0.045,0.68);
  }
  label(9,0.45,0.46,0.004,0.72,0.27);
  for(const x of [-0.45,0.45,1.35]) {
    cyl(M.navy,x,0.655,0.014,0.056,0.026,{axis:'z',seg:8});
    cyl(M.clay,x,0.655,0.033,0.034,0.014,{axis:'z',seg:8});
  }
  // An inspector's compact desk, with a screen, logbook and stool.
  for(const x of [1.79,2.35]) for(const z of [0.91,1.29]) box(M.navy,x,0.47,z,0.04,0.70,0.04);
  box(M.wood,2.07,0.855,1.10,0.76,0.07,0.54);
  box(M.navy,2.19,0.94,1.03,0.065,0.13,0.065);
  soft(M.navy,2.19,1.12,1.03,0.37,0.28,0.055,0.014);
  box(M.glass,2.19,1.12,1.065,0.31,0.22,0.015);
  label(13,1.89,0.896,1.15,0.25,0.20,'up');
  cyl(M.navy,1.63,0.35,1.20,0.028,0.46,{seg:8});
  cyl(M.wood,1.63,0.60,1.20,0.17,0.055,{seg:12});
  for(const dx of [-0.16,0.16]) box(M.navy,1.63+dx,0.15,1.20,0.04,0.06,0.36);
  box(M.navy,1.63,0.16,1.20,0.36,0.035,0.04);
  ac(1.27,cfg.back,1.37);
  bench(-1.78,1.14,0.12,1.15); plant(-2.65,1.27); bin(5.11,1.19);
  return cfg;
}

function tile(row) {
  const cfg={x:0.030175,w:8.8,back:-2.345,front:2.055,height:2.32};
  room(cfg); entrance(row,2,cfg.front);
  // Three original asymmetric saw teeth, never a gable or flat replacement roof.
  const x0=-4.369825, span=8.8/3, z1=-0.233;
  for(let i=0;i<3;i++) {
    const a=x0+i*span,b=a+span;
    sheet(M.roof,a,b,2.30,3.05,cfg.back,z1);
    const edge=i===2?4.4302:b;
    box(M.glass,edge-0.012,2.675,(cfg.back+z1)/2,0.060,0.706,z1-cfg.back);
    for(const z of [cfg.back+0.035,(cfg.back+z1)/2,z1-0.035]) box(M.trim,edge+0.026,2.675,z,0.008,0.70,0.035);
    box(M.trim,edge,3.0315,(cfg.back+z1)/2,0.060,0.037,z1-cfg.back);
    bar(M.mint,[a+0.015,2.31,z1-0.028],[b-0.015,3.037,z1-0.028],0.023);
    for(let k=1;k<5;k++) {
      const x=a+span*k/5,yy=2.30+0.75*k/5;
      box(M.mint,x,yy-0.006,(cfg.back+z1)/2,0.026,0.020,z1-cfg.back-0.04);
    }
  }
  rack(-3.24345,0.02,{width:2.325});
  // Preserve the rack's left extreme and the glass strip's right extreme exactly.
  box(M.roof,-4.40595,1.395,0.02,0.1085,2.79,0.93);
  mainSign(2,0.42,2.48,-0.188,2.65);
  // Tile moulding table with six curved tile samples and an open drying trolley.
  for(const x of [0.38,2.22]) for(const z of [0.13,0.87]) box(M.navy,x,0.51,z,0.065,0.78,0.065);
  soft(M.wood,1.30,0.93,0.50,2.08,0.11,1.00);
  for(let i=0;i<6;i++) {
    const x=0.48+i*0.32;
    for(let k=0;k<6;k++) {
      const a=Math.PI*k/6,b=Math.PI*(k+1)/6;
      sheet(M.clay,x+0.13*Math.cos(b),x+0.13*Math.cos(a),
        1.01+0.10*Math.sin(b),1.01+0.10*Math.sin(a),0.185,0.815,0.025);
    }
  }
  label(10,1.30,0.80,1.018,0.67,0.25);
  for(const x of [2.85,3.72]) for(const z of [0.92,1.60]) {
    box(M.roof,x,0.62,z,0.055,0.96,0.055);
    cyl(M.dark,x,0.20,z,0.08,0.05,{axis:'x',seg:8});
  }
  for(const y of [0.39,0.74,1.09]) {
    box(M.trim,3.285,y,1.26,0.94,0.045,0.78);
    for(let i=0;i<3;i++) box(M.clay,2.99+i*0.29,y+0.07,1.26,0.23,0.095,0.61);
  }
  ac(2.94,cfg.back,1.34); plant(-1.90,1.68); bench(-0.55,1.69,0.12,0.95); bin(3.96,1.75);
  return cfg;
}

function glass(row) {
  const cfg={x:0,w:12,back:-3.32375,front:1.67625,height:2.92};
  room(cfg); entrance(row,3,cfg.front);
  box(M.roof,0,2.995,-2.12375,12.18,0.15,2.40);
  // Original raised, glazed, flat-capped rooflight: its footprint, height and cap are unchanged.
  box(M.glass,0,3.295,-2.12375,5.40,0.45,1.80);
  box(M.trim,0,3.58,-2.12375,6,0.12,2.04);
  for(let i=-3;i<=3;i++) for(const z of [-3.032,-1.2155]) box(M.trim,i*0.84,3.295,z,0.035,0.45,0.028);
  for(const x of [-2.71,2.71]) for(const z of [-2.67,-1.58]) box(M.trim,x,3.295,z,0.028,0.45,0.035);
  for(let i=-9;i<=9;i++) box(M.mint,i*0.60,3.075,-2.12375,0.025,0.01,2.36);
  rack(-4.464,-0.63625,{glass:true});
  machine(4.092,-0.24875);
  // The prominent shipping rack and its projecting conveyor remain at the front.
  box(M.floor,0,0.19375,2.30875,2.48,0.3875,2.015,{uv:1.8});
  rack(0,1.76625,{width:2.17,height:2.79,floor:0.3875});
  box(M.roof,0,0.50375,3.23875,1.705,0.2325,0.62);
  for(let i=0;i<7;i++) cyl(M.steel,-0.69+i*0.23,0.637,3.23875,0.045,0.54,{axis:'z',seg:8});
  box(M.floor,3.36,0.15,1.67625,1.8,0.30,0.70,{uv:1.5});
  // A small finished sheet on the original outboard loading slab.
  box(M.roof,3.36,0.325,1.70,1.22,0.05,0.22);
  box(M.glass,3.36,0.65,1.70,1.10,0.60,0.045);
  for(const x of [2.79,3.93]) {
    box(M.roof,x,0.65,1.70,0.04,0.70,0.075);
    bar(M.navy,[x,0.30,1.43],[x,0.90,1.70],0.035);
  }
  label(5,3.36,0.15,2.031,0.64,0.20);
  mainSign(3,0,3.29,-1.17375,3.77);
  ac(1.8,cfg.back,1.65);
  bench(-2.24,1.08,0.12,1.20); plant(-3.02,1.15); bin(5.48,1.18);
  label(11,0,0.21,3.321,0.78,0.22);
  return cfg;
}

export async function makeFactory(row,index) {
  const walls=[P.cream,mix(P.cream,P.butter,0.46),mix(P.cream,P.peach,0.36),P.cream];
  const materials=[
    {name:'Flat painted factory masonry',color:color(walls[index])},
    {name:'Light warm interior',color:color(P.ivory)},
    {name:'Teal industrial roof and original heavy frames',color:color(mix(P.teal,P.sky,0.12))},
    {name:'Ivory window and equipment trim',color:color(P.ivory)},
    {name:'Original clean green glass',color:[0.347,0.624,0.558,1]},
    {name:'Matte steel',color:color(P.steel)},
    {name:'Rubber and vent recess',color:color(P.charcoal)},
    {name:'Oak shelving and shipping crates',texture:1},
    {name:'Warm clay refractory brick',texture:2},
    {name:'Concrete workshop floors and steps',texture:3},
    {name:'Shared Korean neighbourhood sign atlas',texture:0},
    {name:'Terracotta goods and flowerpots',color:color(P.clay)},
    {name:'Fresh mint details',color:color(P.mint)},
    {name:'Butter yellow labels and safety handles',color:color(P.butter)},
    {name:'Sage foliage',color:color(P.sage)},
    {name:'Warm door and workshop light',color:color(P.butter)},
    {name:'Blue grey hardware',color:color(P.navy)},
    {name:'Soil and crate straps',color:color(P.warmGrey)},
  ];
  const cfg=[asphalt,brick,tile,glass][index](row);
  // A thin, continuous aisle mark makes the open floor edge easy to read from the street.
  box(M.yellow,cfg.x,0.123,cfg.front-0.080,cfg.w-0.50,0.006,0.035);
  const noticeX=index===2?1.04:index===3?0.96:cfg.x+cfg.w*0.34;
  box(M.navy,noticeX,1.13,cfg.back+0.205,0.47,0.36,0.04);
  label(4,noticeX,1.13,cfg.back+0.230,0.42,0.31);
  return {materials,textures:await textures(),bake:{strength:0.15}};
}
