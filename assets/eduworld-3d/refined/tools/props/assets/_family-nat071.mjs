// Orchard B: five fruit species, each with a young, spreading and split-trunk habit.
// Solid leaf lenses and rounded crown masses: no alpha cards or extra ground geometry.
import { allParts, texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map(v => v * k);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a, k) => a.map((v, i) => v * k[i]);
const factor = c => [...c.map(v => v / 255), 1];
const greens = k => tint(PALETTE.sage, k);
const SPECIES = [
  { key: 'diospyros-kaki', seed: 8171, leaf: 'oval', green: greens([0.53, 0.76, 0.38]), fruit: tint(PALETTE.clay, [1.12, 0.76, 0.30]), bark: 'walnut', crown: 0.62, flat: 1.12, count: 13, leaves: 102, size: 0.48, fruits: 18 },
  { key: 'ficus-carica', seed: 8273, leaf: 'palmate', green: greens([0.47, 0.75, 0.40]), fruit: tint(PALETTE.lilac, [0.56, 0.36, 0.57]), bark: 'oak', crown: 0.55, flat: 0.86, count: 12, leaves: 76, size: 0.57, fruits: 18 },
  { key: 'ziziphus-jujuba', seed: 8377, leaf: 'small', green: greens([0.64, 0.81, 0.35]), fruit: tint(PALETTE.clay, [0.69, 0.34, 0.30]), bark: 'walnut', crown: 0.62, flat: 1.05, count: 17, leaves: 100, size: 0.29, fruits: 24 },
  { key: 'punica-granatum', seed: 8479, leaf: 'narrow', green: greens([0.46, 0.76, 0.33]), fruit: tint(PALETTE.clay, [1.06, 0.36, 0.40]), bark: 'oak', crown: 0.54, flat: 1.17, count: 16, leaves: 100, size: 0.35, fruits: 16 },
  { key: 'eriobotrya-japonica', seed: 8581, leaf: 'ribbed', green: greens([0.40, 0.66, 0.46]), fruit: tint(PALETTE.butter, [1.00, 0.70, 0.24]), bark: 'walnut', crown: 0.64, flat: 1.37, count: 12, leaves: 92, size: 0.62, fruits: 30 },
];

function rng(seed) {
  let state = seed >>> 0;
  return () => { state += 0x6d2b79f5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function part(material, positions, normals, uvs, indices) {
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    box.min[k] = Math.min(box.min[k], positions[i + k]);
    box.max[k] = Math.max(box.max[k], positions[i + k]);
  }
  const p = { material, positions, normals, uvs, indices, box };
  allParts().push(p);
  return p;
}

// Shared-vertex ellipsoids, smooth shaded and mildly lobed rather than hard polyhedra.
function blob(material, c, radii, phase = 0, segments = 10, rings = 6, lobes = 0.055) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const theta = Math.PI * j / rings, sy = Math.cos(theta), sr = Math.sin(theta);
    for (let i = 0; i <= segments; i++) {
      const phi = TAU * i / segments;
      const ripple = 1 + lobes * Math.sin(3 * phi + phase) * Math.sin(theta) ** 2 + lobes * 0.35 * Math.cos(5 * phi - 2 * theta + phase);
      const q = [Math.cos(phi) * sr, sy, Math.sin(phi) * sr];
      P.push(...q.map((v, k) => c[k] + v * radii[k] * ripple));
      N.push(...unit(q.map((v, k) => v / radii[k])));
      U.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return part(material, P, N, U, I);
}

function branch(material, A, B, r0, r1, segments = 7) {
  const axis = unit(B.map((v, i) => v - A[i]));
  const x = unit(cross(axis, Math.abs(axis[1]) > 0.94 ? [0, 0, 1] : [0, 1, 0]));
  const z = cross(x, axis), P = [], N = [], U = [], I = [];
  const length = Math.hypot(...B.map((v, i) => v - A[i]));
  for (let j = 0; j < 2; j++) for (let i = 0; i <= segments; i++) {
    const angle = i * TAU / segments, radial = add(mul(x, Math.cos(angle)), mul(z, Math.sin(angle)));
    const at = add(j ? B : A, mul(radial, j ? r1 : r0));
    P.push(...at); N.push(...unit(add(radial, mul(axis, (r0 - r1) / length))));
    U.push(i / segments, j * length / 0.9);
  }
  for (let i = 0; i < segments; i++) {
    const a = i, b = i + segments + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  for (const [j, C] of [[0, A], [1, B]]) {
    const v = P.length / 3; P.push(...C); N.push(...mul(axis, j ? 1 : -1)); U.push(0.5, 0.5);
    for (let i = 0; i < segments; i++) {
      const a = j * (segments + 1) + i;
      I.push(...(j ? [v, a + 1, a] : [v, a, a + 1]));
    }
  }
  return part(material, P, N, U, I);
}

const FIG = [[0,-0.5],[-0.15,-0.39],[-0.17,-0.14],[-0.37,-0.23],[-0.49,-0.08],[-0.30,0.07],[-0.51,0.17],[-0.41,0.34],[-0.19,0.24],[-0.17,0.43],[0,0.57],[0.17,0.43],[0.19,0.24],[0.41,0.34],[0.51,0.17],[0.30,0.07],[0.49,-0.08],[0.37,-0.23],[0.17,-0.14],[0.15,-0.39]];

// A closed, softly folded blade. The outline is geometry, never a transparent image.
function leaf(material, C, length, kind, normal, angle = 0) {
  const n = unit(normal), ax = unit(cross(n, Math.abs(n[1]) > 0.94 ? [0,0,1] : [0,1,0]));
  const az = cross(ax, n), x = add(mul(ax, Math.cos(angle)), mul(az, Math.sin(angle))), z = add(mul(az, Math.cos(angle)), mul(ax, -Math.sin(angle)));
  const width = length * ({ oval: 0.59, palmate: 0.95, small: 0.56, narrow: 0.29, ribbed: 0.40 }[kind]);
  const outline = kind === 'palmate' ? FIG : Array.from({ length: 10 }, (_, i) => {
    const a = TAU * i / 10, t = Math.cos(a), round = kind === 'oval' ? 0.95 : 1.12;
    return [0.5 * Math.sin(a) * (1 - 0.20 * t), 0.52 * Math.sign(t) * Math.abs(t) ** round];
  });
  const P = [], N = [], U = [], I = [], tile = kind === 'palmate' ? 1 : kind === 'ribbed' ? 2 : kind === 'narrow' ? 3 : 0;
  const uv = (a, b) => [(tile % 2 + 0.04 + 0.92 * a) / 2, (Math.floor(tile / 2) + 0.04 + 0.92 * b) / 2];
  P.push(...add(C, mul(n, length * 0.030)), ...add(C, mul(n, -length * 0.015)));
  N.push(...n, ...mul(n, -1)); U.push(...uv(0.5, 0.5), ...uv(0.5, 0.5));
  for (const [a, b] of outline) {
    const curl = -length * 0.025 * Math.abs(b);
    P.push(...add(add(add(C, mul(x, a * width)), mul(z, b * length)), mul(n, curl)));
    N.push(...unit(add(mul(x, a * 1.3), mul(z, b))));
    U.push(...uv(a + 0.5, 0.5 - b * 0.9));
  }
  for (let i = 0; i < outline.length; i++) {
    const a = 2 + i, b = 2 + (i + 1) % outline.length;
    I.push(0, a, b, 1, b, a);
  }
  return part(material, P, N, U, I);
}

let texturePromise;
function sharedTextures() {
  return texturePromise ??= Promise.all([
    texture(128, (u, v) => {
      const grain = Math.sin((u * 15 + 0.35 * Math.sin(v * 15)) * TAU);
      const crack = grain > 0.91 ? 0.70 : 1;
      const lenticel = Math.sin(u * 137 + Math.floor(v * 30) * 2.3) > 0.88 && (v * 30) % 1 < 0.11;
      return mul(WOODS.oak.base, crack * (0.93 + 0.08 * fbm(u, v, 8, 8171)) * (lenticel ? 0.76 : 1));
    }),
    texture(128, (u, v) => {
      const x = u * 9, y = v * 9, row = Math.floor(y), cell = Math.floor(x), xx = (x + (row % 2) * 0.5) % 1 - 0.5, yy = y % 1 - 0.5;
      const blade = (xx + 0.27 * yy) ** 2 / 0.07 + yy ** 2 / 0.17;
      const shade = blade < 1 ? 0.96 + 0.04 * noise(cell / 9, row / 9, 9, 61) : 1.015;
      return mul(PALETTE.sage, shade * (0.97 + 0.06 * fbm(u, v, 5, 71)));
    }),
    texture(256, (u, v) => {
      const tile = Math.floor(u * 2) + 2 * Math.floor(v * 2), x = (u * 2) % 1, y = (v * 2) % 1;
      let vein = Math.abs(x - 0.5) < 0.012;
      if (tile === 1) {
        const dx = x - 0.5, dy = 0.91 - y;
        vein ||= dy > 0 && Math.abs(dx) < dy && [0, 0.51, -0.51, 1.05, -1.05].some(s => Math.abs(dx - s * dy) < 0.009);
      } else {
        const space = tile === 2 ? 0.095 : 0.145;
        const d = (y + Math.abs(x - 0.5) * 0.65) / space;
        vein ||= Math.abs(x - 0.5) < 0.43 && Math.abs(d - Math.round(d)) < 0.055;
      }
      const value = 0.96 + 0.055 * Math.sin(x * Math.PI) - 0.04 * Math.abs(x - 0.5);
      return mul(PALETTE.sage, value * (vein ? 1.13 : 1) * (0.985 + noise(u, v, 128, 78) * 0.03));
    }),
    texture(128, (u, v) => {
      const dot = noise(u, v, 128, 91) > 0.88 ? 0.88 : 1;
      return mul(PALETTE.cream, dot * (0.94 + 0.08 * fbm(u, v, 7, 97)));
    }),
  ]);
}

function fit(row, start) {
  const ps = allParts().slice(start), lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i+k]); hi[k] = Math.max(hi[k], p.positions[i+k]);
  }
  const scale = [row.w, row.h, row.d].map((v,k) => v/(hi[k]-lo[k])), center = [(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];
  for (const p of ps) {
    for (let i=0;i<p.positions.length;i+=3) {
      for (let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=unit(p.normals.slice(i,i+3).map((v,k)=>v/scale[k]));
      for(let k=0;k<3;k++)p.normals[i+k]=n[k];
    }
    p.box={min:p.box.min.map((v,k)=>(v-center[k])*scale[k]),max:p.box.max.map((v,k)=>(v-center[k])*scale[k])};
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => row.short.includes(s.key));
  if (!s) throw new Error(`Unknown orchard species: ${row.short}`);
  const form = /갈라진|비대칭/.test(row.name) ? 2 : /넓어진/.test(row.name) ? 1 : Math.max(0, Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1) - 1);
  const rand = rng(s.seed + form * 1009), start = allParts().length;
  const W=row.w, D=row.d, H=row.h, S=Math.min(W,D), rootR=S*(s.leaf==='palmate'?0.030:0.025);
  const BARK=0, DARK=1, MID=2, LIGHT=3, LEAF=4, NEWLEAF=5, FRUIT=6, RIPE=7, CALYX=8;
  const materials = [
    {name:'Warm fissured bark',texture:0,color:factor(tint(WOODS[s.bark].base,[0.91,0.86,0.79]).map((v,i)=>v/WOODS.oak.base[i]*255))},
    ...[0.88,1,1.09].map((k,i)=>({name:`${s.key} crown ${i}`,texture:1,color:[...s.green.map((v,j)=>v/PALETTE.sage[j]*k),1]})),
    ...[1.02,1.12].map((k,i)=>({name:`${s.key} veined leaves ${i}`,texture:2,color:[...s.green.map((v,j)=>v/PALETTE.sage[j]*k),1]})),
    ...[1,0.87].map((k,i)=>({name:`${s.key} fruit ${i}`,texture:3,color:[...s.fruit.map((v,j)=>v/PALETTE.cream[j]*k),1]})),
    {name:'Olive green calyx and buds',color:factor(tint(s.green,[0.80,0.81,0.63]))},
  ];
  const root=[0,H*0.035,0], fork=[H*0.015,H*(form===2?0.17:s.leaf==='narrow'?0.18:s.leaf==='palmate'?0.20:0.34),-H*0.006];
  branch(BARK,root,[0,H*0.17,0],rootR*1.20,rootR*0.90,9);
  branch(BARK,[0,H*0.17,0],fork,rootR*0.90,rootR*0.72,9);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5+rand()*0.3, r=rootR*(1.7+rand()*0.9);
    branch(BARK,[Math.cos(a)*rootR*0.4,H*0.10,Math.sin(a)*rootR*0.4],[Math.cos(a)*r,rootR*0.14,Math.sin(a)*r],rootR*0.39,rootR*0.13,6);
  }
  // The third form has two actual long leaders, with an offset, taller right crown.
  const leaders = form===2 || s.leaf==='narrow' || s.leaf==='palmate' ? [
    [-W*(form===2?0.16:0.125),H*(s.crown-0.10),D*0.025],
    [ W*(form===2?0.15:0.105),H*(s.crown+0.025),-D*0.045],
    ...(['narrow','palmate'].includes(s.leaf)?[[-W*0.025,H*0.48,D*0.12]]:[]),
  ] : [[W*0.015,H*(s.crown+0.04),-D*0.02]];
  for(const [i,end] of leaders.entries())branch(BARK,fork,end,rootR*(i?0.61:0.74),rootR*0.31,8);
  const clumps=[];
  const offset=rand()*TAU;
  for(let i=0;i<s.count;i++) {
    const ring=i<Math.ceil(s.count*0.68), a=offset+i*2.399963+rand()*0.23;
    const spread=s.leaf==='palmate'||s.leaf==='small'?0.325:s.leaf==='oval'?0.315:0.30;
    const reach=ring?(spread+rand()*0.035):(0.10+rand()*0.08);
    const side=form===2?Math.cos(a)*0.075:0;
    const C=[Math.cos(a)*W*reach, H*(s.crown+(ring?0.01:0.15)+(rand()-0.5)*0.12+side), Math.sin(a)*D*reach];
    const size=(0.130+rand()*0.035)*(form===1?1.07:1);
    const R=[W*size,H*size*s.flat*(form===1?0.91:1),D*size*(0.92+rand()*0.13)];
    clumps.push({C,R,a});
    const parent=leaders[(Math.cos(a)>0?1:0)%leaders.length];
    const mid=mix(parent,C,0.50);mid[1]-=H*0.035;
    branch(BARK,mix(fork,parent,0.61),mid,rootR*0.37,rootR*0.23,6);
    branch(BARK,mid,add(C,[0,-R[1]*0.14,0]),rootR*0.24,rootR*0.10,6);
    blob(i%5===0?DARK:i%3===0?LIGHT:MID,C,R,a,10,6,0.070);
  }
  // Leaves follow each clump's surface; rosette loquat and broad palmate fig are distinct in silhouette.
  for(let i=0;i<s.leaves;i++) {
    const cl=clumps[i%clumps.length], a=i*2.399963+rand()*0.7;
    const y=-0.10+rand()*1.00, radial=Math.sqrt(1-y*y);
    const normal=[Math.cos(a)*radial,y,Math.sin(a)*radial];
    const C=cl.C.map((v,k)=>v+normal[k]*cl.R[k]*1.055);
    const length=s.size*(0.84+rand()*0.40)*(H/3.6)**0.42;
    leaf(i%5===0?NEWLEAF:LEAF,C,length,s.leaf,normal,s.leaf==='ribbed'?a*0.35:rand()*TAU);
  }
  for(let i=0;i<s.fruits;i++) {
    const cl=clumps[(i*5+2)%clumps.length], a=cl.a+(rand()-0.5)*0.95;
    const R=s.leaf==='small'?S*0.012:s.leaf==='ribbed'?S*0.014:S*(s.leaf==='narrow'?0.026:0.023);
    const C=[cl.C[0]+Math.cos(a)*cl.R[0]*0.83,cl.C[1]-cl.R[1]*(0.40+rand()*0.38),cl.C[2]+Math.sin(a)*cl.R[2]*0.83];
    if(s.leaf==='ribbed') {
      // Compact, clearly golden loquat bunches rather than isolated large citrus fruit.
      const group=Math.floor(i/3), base=clumps[(group*5+1)%clumps.length];
      C[0]=base.C[0]+Math.cos(base.a)*base.R[0]*0.91+((i%3)-1)*R*1.25;
      C[1]=base.C[1]-base.R[1]*0.48-(i%2)*R*1.1;
      C[2]=base.C[2]+Math.sin(base.a)*base.R[2]*0.91;
    }
    const top=add(C,[0,R*1.50,0]);
    branch(BARK,add(top,[0,R*0.65,0]),C,R*0.10,R*0.065,5);
    const ry=R*(s.leaf==='oval'?0.79:s.leaf==='palmate'?1.23:s.leaf==='small'?1.30:1.04);
    blob(i%4===0?RIPE:FRUIT,C,[R,ry,R],a,8,5,0.015);
    if(s.leaf==='oval') {
      for(let j=0;j<4;j++)leaf(CALYX,add(C,[0,ry*0.92,0]),R*1.15,'narrow',[0,1,0],j*TAU/4+a);
    } else if(s.leaf==='narrow') {
      const base=add(C,[0,-ry*0.87,0]);
      for(let j=0;j<5;j++) {
        const ang=j*TAU/5;
        branch(RIPE,add(base,[Math.cos(ang)*R*0.27,0,Math.sin(ang)*R*0.27]),add(base,[Math.cos(ang)*R*0.37,-R*0.48,Math.sin(ang)*R*0.37]),R*0.15,R*0.065,4);
      }
    } else {
      blob(CALYX,add(C,[0,s.leaf==='palmate'?-ry:ry,0]),[R*0.15,R*0.055,R*0.15],0,5,3,0);
    }
  }
  fit(row,start);
  return {materials,textures:await sharedTextures(),bake:{rays:24,far:Math.min(0.24,H*0.055),strength:0.24}};
}
