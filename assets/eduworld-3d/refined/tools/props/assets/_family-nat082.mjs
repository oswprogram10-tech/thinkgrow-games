// Five laurel-family evergreens: opaque foliage, soft crowns and species-seeded architecture.
// Dimensions are fitted from the actual vertices, including the leaves and root flare.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, t) => a.map(v => v * t);
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const color = a => [...a.map(v => Math.max(0, Math.min(255, v)) / 255), 1];

// Chlorophyll tones are saturated/shaded versions of the house sage and mint,
// rather than whitening the foliage to the furniture paint's pastel value.
function botanical(c, saturation, value) {
  const mean = c.reduce((a, b) => a + b, 0) / 3;
  return c.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * saturation) * value)));
}

const SPECIES = [
  { key: 'cinnamomum-camphora', label: '녹나무', seed: 11173,
    tone: botanical(mix(PALETTE.sage, PALETTE.mint, .06), 2.8, .68),
    width: .49, length: .077, lobes: 8, height: .98, flatten: .93, leaflets: 3, twist: .18 },
  { key: 'cinnamomum-yabunikkei', label: '생달나무', seed: 11291,
    tone: botanical(mix(PALETTE.sage, PALETTE.mint, .44), 3.0, .59),
    width: .29, length: .088, lobes: 7, height: 1.08, flatten: 1.07, leaflets: 4, twist: .52 },
  { key: 'machilus-thunbergii', label: '후박나무', seed: 11357,
    tone: botanical(mix(PALETTE.sage, PALETTE.mint, .19), 2.9, .65),
    width: .58, length: .088, lobes: 7, height: .94, flatten: .82, leaflets: 5, twist: .83 },
  { key: 'machilus-japonica', label: '센달나무', seed: 11483,
    tone: botanical(mix(PALETTE.sage, PALETTE.butter, .12), 2.9, .65),
    width: .34, length: .084, lobes: 9, height: 1.0, flatten: .95, leaflets: 3, twist: 1.16 },
  { key: 'actinodaphne-lancifolia', label: '육박나무', seed: 11549,
    tone: botanical(mix(PALETTE.sage, PALETTE.mint, .53), 3.0, .60),
    width: .25, length: .098, lobes: 6, height: 1.02, flatten: .92, leaflets: 5, twist: 1.51 },
];

function random(seed) {
  let x = seed >>> 0;
  return () => { x += 0x6d2b79f5; let t = x; t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// Smooth, slightly scalloped ellipsoids: a solid leafy mass at distance, not alpha cards.
function crown(material, c, r, phase, segments = 10, rings = 6) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sy = Math.cos(phi), rad = Math.sin(phi);
    for (let i = 0; i <= segments; i++) {
      const theta = TAU * i / segments;
      const scallop = 1 + .055 * Math.cos(theta * 3 + phase) * rad * rad;
      const v = [Math.cos(theta) * rad, sy, Math.sin(theta) * rad];
      P.push(c[0]+v[0]*r[0]*scallop, c[1]+v[1]*r[1], c[2]+v[2]*r[2]*scallop);
      N.push(...unit(v.map((n, k) => n / r[k])));
      U.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments+1) + i, b = a + segments+1;
    if (j) I.push(a, a+1, b);
    if (j < rings-1) I.push(a+1, b+1, b);
  }
  return mesh(material, P, N, U, I);
}

// A bent, tapering branch with a seamless bark repeat and closed ends.
function branch(material, path, radii, segments = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const d = unit(sub(path[Math.min(j+1, path.length-1)], path[Math.max(0, j-1)]));
    const u = unit(cross(d, Math.abs(d[2]) > .9 ? [1,0,0] : [0,0,1]));
    const v = cross(d, u);
    for (let i = 0; i <= segments; i++) {
      const t = TAU * i / segments;
      const n = add(shade(u, Math.cos(t)), shade(v, Math.sin(t)));
      P.push(...add(path[j], shade(n, radii[j]))); N.push(...n);
      U.push(i / segments, path[j][1] * 2.4);
    }
  }
  for (let j = 0; j < path.length-1; j++) for (let i = 0; i < segments; i++) {
    const a = j*(segments+1)+i, b = a+segments+1;
    I.push(a,a+1,b,a+1,b+1,b);
  }
  for (const end of [0,path.length-1]) {
    const base = P.length/3, tangent = unit(sub(path[end ? end : 1], path[end ? end-1 : 0]));
    P.push(...path[end]); N.push(...shade(tangent, end ? 1 : -1)); U.push(.5,.5);
    for (let i = 0; i < segments; i++) {
      const a = end*(segments+1)+i;
      I.push(...(end ? [base,a,a+1] : [base,a+1,a]));
    }
  }
  return mesh(material, P, N, U, I);
}

// A closed ten-point leaf: a pointed, gently cupped lens, with an opaque vein texture.
function leaf(material, base, length, width, angle, pitch, species) {
  const along = [Math.cos(angle)*Math.cos(pitch), Math.sin(pitch), Math.sin(angle)*Math.cos(pitch)];
  const across = [Math.sin(angle),0,-Math.cos(angle)], up = unit(cross(along,across));
  const broadEnd = species.key === 'machilus-thunbergii';
  const y1 = broadEnd ? .32 : .23, y2 = broadEnd ? .65 : .49;
  const outline = [[0,0],[-.69,y1],[-1,y2],[-.54,.84],[0,1],[.54,.84],[1,y2],[.69,y1]];
  const P = [], N = [], U = [], I = [];
  for (const [x,y] of outline) {
    const curl = .032*length*Math.sin(y*Math.PI) + .065*length*y*y;
    P.push(...add(add(add(base,shade(along,y*length)),shade(across,x*width/2)),shade(up,curl)));
    N.push(...unit(add(up,shade(across,x*.38)))); U.push(.5+x*.48,1-y);
  }
  for (const side of [1,-1]) {
    P.push(...add(add(base,shade(along,length*.52)),shade(up,length*(side > 0 ? .105 : -.015))));
    N.push(...shade(up,side)); U.push(.5,.48);
  }
  for (let i = 0; i < 8; i++) {
    I.push(8,i,(i+1)%8,9,(i+1)%8,i);
  }
  return mesh(material,P,N,U,I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u,v) => {
      const base = mix(WOODS.oak.base,WOODS.walnut.base,.26);
      const warp = Math.sin(v*TAU*2)*.014 + (fbm(u,v,4,711)-.5)*.055;
      const furrow = Math.pow(.5+.5*Math.sin((u+warp)*TAU*13),14);
      const fleck = noise(u,v,64,717) > .91 ? -.045 : 0;
      const patch = Math.max(0,fbm(u,v,6,723)-.57)*.35;
      return mix(shade(base,.99-furrow*.14+fleck+(fbm(u,v,7,721)-.5)*.06),PALETTE.sage,patch);
    }),
    texture(128, (u,v) => {
      const n = fbm(u,v,6,733), fine = fbm(u,v,20,739);
      const cell = ((u*9 + Math.floor(v*8)%2*.5)%1-.5);
      const vv = (v*8)%1;
      const vein = Math.abs(cell-(vv-.5)*.11) < .022 && vv > .22 && vv < .78;
      return shade(PALETTE.ivory,(.96+(n-.5)*.075+(fine-.5)*.025)*(vein ? .94 : 1));
    }),
    texture(128, (u,v) => {
      const mid = Math.exp(-Math.abs(u-.5)*130);
      const diagonal = (v*5+Math.abs(u-.5)*2.6)%1;
      const veins = Math.exp(-Math.min(diagonal,1-diagonal)*90) * Math.min(1,Math.abs(u-.5)*12);
      const basal = Math.exp(-Math.abs(Math.abs(u-.5)-Math.sin(v*Math.PI)*.29)*170);
      const k = .93 + (fbm(u,v,7,751)-.5)*.045 + .075*mid + .035*veins + .018*basal;
      return shade(PALETTE.ivory,k);
    }),
  ]);
  return sharedTextures;
}

function fit(row) {
  const ps = allParts(), box = bounds(ps.flatMap(p=>p.positions));
  const scale = [row.w,row.h,row.d].map((n,k)=>n/(box.max[k]-box.min[k]));
  const center = [(box.max[0]+box.min[0])/2,box.min[1],(box.max[2]+box.min[2])/2];
  for (const p of ps) {
    for (let i=0;i<p.positions.length;i+=3) {
      const n = unit([0,1,2].map(k=>p.normals[i+k]/scale[k]));
      for (let k=0;k<3;k++) { p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k]; p.normals[i+k]=n[k]; }
    }
    p.box=bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s=>row.short.includes(s.key) || row.name.startsWith(s.label));
  if (!species) throw new Error(`nat082: unrecognised species ${row.short}`);
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(species.seed + form*7919), rand=(a,b)=>a+(b-a)*rng();
  const green = species.tone;
  const materials = [
    {name:`${species.label} bark`,texture:0,color:color(shade(PALETTE.ivory,1/248*255))},
    {name:`${species.label} canopy`,texture:1,color:color(green)},
    {name:`${species.label} sunlit foliage`,texture:1,color:color(mix(shade(green,1.09),botanical(PALETTE.sage,2.7,.72),.2))},
    {name:`${species.label} deep foliage`,texture:1,color:color(shade(green,.89))},
    {name:`${species.label} veined leaves`,texture:2,color:color(shade(green,1.12))},
    {name:`${species.label} young leaves`,texture:2,color:color(mix(shade(green,1.14),PALETTE.clay,.16))},
  ];
  const split = form === 2, wide = form === 1;
  const lean = split ? -.055 : rand(-.018,.018), zLean=rand(-.018,.018);
  const crotch = [lean,.38,zLean];
  branch(0,[[0,.012,0],[.009,.075,-.005],[lean*.3,.24,zLean*.4],crotch,[lean+.018,.66,zLean-.006]],
    [.047,.036,.026,.022,.011],9);
  // Buttress roots stay under the crown, and are tapered geometry rather than a ground disc.
  for(let i=0;i<6;i++) {
    const a=species.twist+i*TAU/6+rand(-.17,.17), reach=rand(.072,.11);
    branch(0,[[Math.cos(a)*reach,.006,Math.sin(a)*reach],[Math.cos(a)*.049,.025,Math.sin(a)*.049],[0,.10,0]],
      [.004,.012,.024],5);
  }
  if(split) {
    branch(0,[[.008,.13,0],[.045,.30,.01],[.106,.49,.018],[.17,.66,.022]], [.028,.024,.019,.009],8);
    branch(0,[[lean,.31,0],[-.115,.47,-.035],[-.20,.64,-.07]], [.021,.016,.006],7);
  }

  const clumps=[];
  const ringCount=species.lobes+(wide?1:0);
  for(let i=0;i<ringCount;i++) {
    const a=species.twist+i*TAU/ringCount+rand(-.12,.12);
    const asym=split ? 1+.14*Math.cos(a-.3) : 1;
    const rr=rand(.285,.325)*asym;
    const c=[Math.cos(a)*rr,(wide?.615:.635)+rand(-.035,.04)+ (split?Math.cos(a)*.045:0),Math.sin(a)*rr];
    const r=[rand(.171,.205),rand(.146,.179)*species.flatten,rand(.163,.194)];
    clumps.push({c,r,a,material: i%4===0?3:1});
    const attach=split&&Math.cos(a)>.15?[.083,.40,.009]:crotch;
    const elbow=[c[0]*.56,rand(.46,.53),c[2]*.53];
    branch(0,[attach,elbow,[c[0]*.91,c[1]-.025,c[2]*.91]],[.016,.011,.0035],6);
  }
  const upperCount=wide?6:5;
  for(let i=0;i<upperCount;i++) {
    const a=species.twist+.5+i*TAU/upperCount+rand(-.12,.12),rr=rand(.14,.20);
    const c=[Math.cos(a)*rr+(split?.035:0),.795*species.height+rand(-.025,.025),Math.sin(a)*rr];
    const r=[rand(.164,.197),rand(.143,.17)*species.flatten,rand(.151,.19)];
    clumps.push({c,r,a,material:i%3===1?2:1});
  }
  clumps.push({c:[split?.045:0,.867*species.height,0],r:[.19,.143*species.flatten,.18],a:species.twist,material:2});

  for(let i=0;i<clumps.length;i++) {
    const cl=clumps[i];
    crown(cl.material,cl.c,cl.r,rand(0,TAU));
    // Small contiguous side lobes interrupt the spherical outline.
    if(i%2===0) {
      const a=cl.a+.9;
      crown(i%3===0?2:1,add(cl.c,[Math.cos(a)*cl.r[0]*.7,.022,Math.sin(a)*cl.r[2]*.7]),
        [cl.r[0]*.57,cl.r[1]*.62,cl.r[2]*.59],a,8,5);
    }
    const sprays=i<ringCount?3:2;
    for(let s=0;s<sprays;s++) {
      const a=cl.a+(s-1)*.73+rand(-.2,.2), elevation=rand(.22,.72);
      const root=add(cl.c,[Math.cos(a)*cl.r[0]*.79,cl.r[1]*elevation,Math.sin(a)*cl.r[2]*.79]);
      for(let k=0;k<species.leaflets;k++) {
        const whorl=species.leaflets===5;
        const angle=a+(whorl?(k-2)*.77:(k-(species.leaflets-1)/2)*.64);
        const L=species.length*rand(.86,1.18), W=L*species.width;
        const base=add(root,whorl?[0,0,0]:[Math.cos(a)*k*.006,k*.003,Math.sin(a)*k*.006]);
        leaf(i%5===0&&k===0?5:4,base,L,W,angle,rand(.04,.40),species);
      }
    }
  }
  fit(row);
  return {materials,textures:await textures()};
}
