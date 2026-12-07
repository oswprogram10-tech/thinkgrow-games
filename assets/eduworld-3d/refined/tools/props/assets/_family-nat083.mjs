// Elm family: solid, softly scalloped crowns, opaque serrated leaves and tapered wood.
// Every species owns its seed, leaf proportions, green hue and branching architecture.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const mul = (a, s) => a.map(v => v * s);
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const rgba = c => [...c.map(v => Math.max(0, Math.min(255, v)) / 255), 1];

// Saturated, shaded house sage: botanical greens retain the original's colour strength.
function green(t, saturation, value) {
  const c = mix(PALETTE.sage, PALETTE.mint, t);
  const mean = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * saturation) * value)));
}

const SPECIES = [
  { key: 'ulmus-davidiana-var-japonica', seed: 830101, branches: 8,
    tone: green(.20, 3.8, .48), leafLength: .062, leafWidth: .62,
    lift: .01, droop: .008, clumpWidth: 1.04, clumpHeight: 1.04, fork: .31, twist: .18, bark: .99 },
  { key: 'ulmus-parvifolia', seed: 830237, branches: 8,
    tone: green(.46, 4.0, .42), leafLength: .044, leafWidth: .54,
    lift: -.018, droop: .015, clumpWidth: 1.03, clumpHeight: .81, fork: .27, twist: .71, bark: 1.09, mottled: true },
  { key: 'ulmus-davidiana', seed: 830359, branches: 7,
    tone: green(.07, 4.1, .51), leafLength: .060, leafWidth: .72,
    lift: .035, droop: .004, clumpWidth: .98, clumpHeight: 1.12, fork: .30, twist: 1.21, bark: .94 },
  { key: 'ulmus-pumila', seed: 830443, branches: 7,
    tone: green(.03, 3.7, .46), leafLength: .064, leafWidth: .39,
    lift: -.005, droop: .035, clumpWidth: 1.12, clumpHeight: .83, fork: .28, twist: 1.67, bark: 1.00 },
  { key: 'ulmus-americana', seed: 830587, branches: 8,
    tone: green(.32, 4.2, .43), leafLength: .074, leafWidth: .53,
    lift: .04, droop: .055, clumpWidth: .96, clumpHeight: .99, fork: .36, twist: 2.19, bark: .91 },
];

function random(seed) {
  let x = seed >>> 0;
  return () => {
    x += 0x6d2b79f5;
    let t = Math.imul(x ^ x >>> 15, x | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i+k]); max[k] = Math.max(max[k], P[i+k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function clump(material, c, r, phase, segments = 12, rings = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sy = Math.cos(phi), rr = Math.sin(phi);
    for (let i = 0; i <= segments; i++) {
      const theta = TAU * i / segments;
      const scallop = 1 + .080*Math.sin(theta*3+phase)*rr*rr + .035*Math.cos(theta*5-phase)*rr;
      const v = [Math.cos(theta)*rr, sy, Math.sin(theta)*rr];
      P.push(c[0]+v[0]*r[0]*scallop+sy*r[0]*.045*Math.cos(phase),
        c[1]+sy*r[1], c[2]+v[2]*r[2]*scallop+sy*r[2]*.05*Math.sin(phase));
      N.push(...unit(v.map((n, k) => n / r[k])));
      U.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j*(segments+1)+i, b = a+segments+1;
    if (j) I.push(a, a+1, b);
    if (j < rings-1) I.push(a+1, b+1, b);
  }
  return mesh(material, P, N, U, I);
}

function branch(material, path, radii, segments = 7) {
  const P = [], N = [], U = [], I = [];
  let travelled = 0;
  for (let j = 0; j < path.length; j++) {
    if (j) travelled += Math.hypot(...sub(path[j], path[j-1]));
    const d = unit(sub(path[Math.min(j+1, path.length-1)], path[Math.max(0, j-1)]));
    const u = unit(cross(d, Math.abs(d[2]) > .92 ? [1,0,0] : [0,0,1]));
    const v = cross(d, u);
    for (let i = 0; i <= segments; i++) {
      const t = TAU * i / segments;
      const n = add(mul(u, Math.cos(t)), mul(v, Math.sin(t)));
      P.push(...add(path[j], mul(n, radii[j]))); N.push(...n);
      U.push(i / segments, travelled * 5);
    }
  }
  for (let j = 0; j < path.length-1; j++) for (let i = 0; i < segments; i++) {
    const a = j*(segments+1)+i, b = a+segments+1;
    I.push(a, a+1, b, a+1, b+1, b);
  }
  for (const end of [0, path.length-1]) {
    const center = P.length / 3;
    P.push(...path[end]);
    N.push(...unit(end ? sub(path[end], path[end-1]) : sub(path[0], path[1]))); U.push(.5, .5);
    for (let i = 0; i < segments; i++) {
      const a = end*(segments+1)+i;
      I.push(...(end ? [center, a, a+1] : [center, a+1, a]));
    }
  }
  return mesh(material, P, N, U, I);
}

// Closed cupped leaves, with unequal bases, a pointed tip and a few broad serrations.
// Their silhouette is real geometry, so there are no alpha cards or transparent edges.
function leaf(material, base, length, width, angle, pitch, roll = 0) {
  const along = [Math.cos(angle)*Math.cos(pitch), Math.sin(pitch), Math.sin(angle)*Math.cos(pitch)];
  const side = [Math.sin(angle), 0, -Math.cos(angle)], normal = unit(cross(along, side));
  const across = add(mul(side, Math.cos(roll)), mul(normal, Math.sin(roll)));
  const up = unit(cross(along, across));
  const outline = [[0,0],[-.70,.19],[-.60,.32],[-1,.43],[-.78,.54],[-.86,.66],[-.46,.83],
    [0,1],[.52,.80],[.82,.65],[.72,.51],[.92,.40],[.62,.29],[.54,.13]];
  const P = [], N = [], U = [], I = [];
  for (const [x,y] of outline) {
    const curl = length*(.045*Math.sin(y*Math.PI)+.055*y*y);
    P.push(...add(add(add(base, mul(along, y*length)), mul(across, x*width/2)), mul(up, curl)));
    N.push(...unit(add(up, mul(across, x*.40)))); U.push(.5+x*.47, 1-y);
  }
  for (const s of [1,-1]) {
    P.push(...add(add(base, mul(along, length*.49)), mul(up, length*(s > 0 ? .105 : -.012))));
    N.push(...mul(up,s)); U.push(.5,.51);
  }
  const top = outline.length, bottom = top+1;
  for (let i = 0; i < outline.length; i++) I.push(top, i, (i+1)%outline.length, bottom, (i+1)%outline.length, i);
  return mesh(material,P,N,U,I);
}

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u,v) => {
      const base = mix(WOODS.oak.base, WOODS.walnut.base, .24);
      const warp = .025*Math.sin(v*TAU*2)+(fbm(u,v,5,8301)-.5)*.06;
      const groove = Math.pow(.5+.5*Math.sin((u+warp)*TAU*15),16);
      const lenticel = noise(u,v,48,8303)>.91 && Math.abs(Math.sin(v*TAU*38))<.25 ? .10 : 0;
      return mul(base, .99-groove*.20+lenticel+(fbm(u,v,8,8307)-.5)*.08);
    }),
    texture(256, (u,v) => {
      const row = Math.floor(v*8);
      const stagger = Math.sin(row*17.31)*.25;
      const x = ((u*10+(row%2)*.5+stagger)%1)-.5, y = (v*8)%1;
      const edge = Math.pow(Math.sin(y*Math.PI),.8)*(.35+.045*Math.sin(row*2.7));
      const inside = Math.abs(x)<edge;
      const rim = inside ? Math.exp(-Math.abs(Math.abs(x)-edge)*80)*.055 : 0;
      const vein = inside ? Math.exp(-Math.abs(x-.04*Math.sin(y*5))*100)*.035 : 0;
      const f = (y*4+Math.abs(x)*2.5)%1;
      const sideVein = inside ? Math.exp(-Math.min(f,1-f)*60)*.025 : 0;
      return mul(PALETTE.ivory, .93+(inside?.033:0)+(fbm(u,v,8,8311)-.5)*.12-rim+vein+sideVein);
    }),
    texture(128, (u,v) => {
      const midrib = Math.exp(-Math.abs(u-.5)*125);
      const f = (v*6+Math.abs(u-.5)*2.9)%1;
      const veins = Math.exp(-Math.min(f,1-f)*75)*Math.min(1,Math.abs(u-.5)*12);
      return mul(PALETTE.ivory, .93+midrib*.065+veins*.044+(fbm(u,v,8,8317)-.5)*.045);
    }),
  ]);
}

function fit(parts, row) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k],p.box.min[k]); max[k] = Math.max(max[k],p.box.max[k]);
  }
  const size = [row.w,row.h,row.d], scale = size.map((v,k) => v/(max[k]-min[k]));
  const center = [(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i+k] = (p.positions[i+k]-center[k])*scale[k];
      const n = unit(p.normals.slice(i,i+3).map((v,k) => v/scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i+k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.short.includes(s.key+'-'));
  if (!species) throw new Error('Unknown elm: '+row.short);
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(species.seed+form*7919);
  const start = allParts().length;
  const BARK = 0, PATCH = 1, DARK = 2, GREEN = 3, LIGHT = 4, LEAF = 5, YOUNG = 6;
  const trunkRadius = species.key === 'ulmus-americana' ? .026 : .023;
  const lean = form === 2 ? [-.035,0,.018] : [(rng()-.5)*.022,0,(rng()-.5)*.016];
  const forkY = form === 2 ? .22 : species.fork;
  const trunk = [[0,.003,0],[.006,.07,-.003],[lean[0]*.3,.18,lean[2]*.3],
    [lean[0],forkY,lean[2]],[lean[0]*1.18,forkY+.11,lean[2]*1.18]];
  branch(BARK,trunk,[trunkRadius*1.60,trunkRadius*1.10,trunkRadius*.94,trunkRadius*.77,trunkRadius*.43],9);
  // Tapered buttress roots, not a ground plate.
  for (let i = 0; i < 6; i++) {
    const a = TAU*i/6+species.twist+(rng()-.5)*.22, reach = .065+rng()*.021;
    const p = branch(BARK,[[0,.057,0],[Math.cos(a)*reach*.50,.019,Math.sin(a)*reach*.50],
      [Math.cos(a)*reach,.005,Math.sin(a)*reach]],[trunkRadius*.67,.010,.0025],6);
    for (let v = 1; v < p.positions.length; v += 3) p.positions[v] = Math.max(0,p.positions[v]);
    p.box = bounds(p.positions);
  }

  const shoulders = form === 2 ? [[-.105,.44,-.030],[.135,.49,.050]] : [[lean[0],species.fork,lean[2]]];
  if (form === 2) for (const [i,c] of shoulders.entries()) {
    branch(BARK,[trunk[3],[(c[0]+lean[0])*.55,.34,c[2]*.5],c,
      [c[0]*1.15,c[1]+.16,c[2]*1.16]],[trunkRadius*.80,trunkRadius*.66,trunkRadius*.43,.006],8);
  }

  const crowns = [];
  const n = species.branches+(form === 1 ? 1 : 0);
  const phase = species.twist+rng()*.45;
  for (let i = 0; i < n; i++) {
    const a = phase+TAU*i/n+(rng()-.5)*.27;
    const asymmetric = form === 2 ? 1+.18*Math.cos(a-.25) : 1;
    const spread = (form === 1 ? .35 : .32)*asymmetric*(.91+rng()*.16);
    const outerY = .655+species.lift+(rng()-.5)*.085+(form === 2 ? .042*Math.cos(a) : 0);
    const c = [Math.cos(a)*spread,outerY,Math.sin(a)*spread];
    const innerRadius = .56+rng()*.16;
    const inner = [c[0]*innerRadius,.775+species.lift+(rng()-.5)*.10,c[2]*innerRadius];
    const shoulder = shoulders[form === 2 && Math.cos(a)>.05 ? 1 : 0];
    const knee = [c[0]*.30,shoulder[1]+.125,c[2]*.30];
    branch(BARK,[shoulder,knee,[c[0]*.83,outerY+.015+species.droop,c[2]*.83],c],
      [trunkRadius*.51,.011,.006,.0025],7);
    branch(BARK,[knee,[inner[0]*.82,inner[1]-.10,inner[2]*.82],inner],[.008,.0045,.0018],6);
    const r = (.135+rng()*.023)*species.clumpWidth;
    crowns.push({ c, r:[r,.132*species.clumpHeight*(.93+rng()*.18),r*(.85+rng()*.12)], phase:a,
      material: i%4===0 ? DARK : GREEN });
    const ir = (.128+rng()*.026)*species.clumpWidth;
    crowns.push({ c:inner, r:[ir,.139*species.clumpHeight,ir*(.91+rng()*.09)], phase:a+1,
      material:i%3===0 ? LIGHT : GREEN });
  }
  // An off-centre cap closes the crown; the split form retains unequal leaders.
  for (let i = 0; i < 3; i++) {
    const a = phase+i*TAU/3;
    crowns.push({c:[Math.cos(a)*.081+(form===2?.038:0),.875+(rng()-.5)*.024,Math.sin(a)*.076],
      r:[.141*species.clumpWidth,.125*species.clumpHeight,.135*species.clumpWidth], phase:a, material:i===1?LIGHT:GREEN});
  }

  for (const [ci,crown] of crowns.entries()) {
    clump(crown.material,crown.c,crown.r,crown.phase);
    // Sprays emerge from the solid foliage; these remain readable close to the tree.
    for (let j = 0; j < 6; j++) {
      const a = TAU*j/6+crown.phase+rng()*.38;
      const elevation = -.24+rng()*1.10, radial = Math.sqrt(1-elevation*elevation);
      const scallop = 1+.080*Math.sin(a*3+crown.phase)*radial*radial+.035*Math.cos(a*5-crown.phase)*radial;
      const dir = [Math.cos(a)*radial*scallop,elevation,Math.sin(a)*radial*scallop];
      const base = crown.c.map((v,k) => v+dir[k]*crown.r[k]*.99);
      base[0] += elevation*crown.r[0]*.045*Math.cos(crown.phase);
      base[2] += elevation*crown.r[2]*.05*Math.sin(crown.phase);
      const length = species.leafLength*(.82+rng()*.33);
      const pitch = .24+rng()*.72-species.droop*3;
      leaf(j===1 ? YOUNG : LEAF,base,length,length*species.leafWidth,a+(rng()-.5)*.85,pitch,(rng()-.5)*1.45);
    }
    if (ci%2===0) {
      const a = crown.phase+.6, b = crown.c.map((v,k) => v+[Math.cos(a),.1,Math.sin(a)][k]*crown.r[k]*.65);
      const tip = add(b,[Math.cos(a)*.055,.025-species.droop*.4,Math.sin(a)*.055]);
      branch(BARK,[b,tip],[.0022,.001],5);
      leaf(LEAF,tip,species.leafLength*.90,species.leafLength*species.leafWidth*.90,a,.20,-.25);
    }
  }

  // Low, irregular bark patches on Chinese elm; small healed knots on the others.
  const patchCount = species.mottled ? 12 : 3;
  for (let i = 0; i < patchCount; i++) {
    const a = i*2.39996+phase, y = .095+rng()*(forkY-.08);
    const t = y/Math.max(.18,forkY), r = trunkRadius*(1.03-.24*t);
    const center = [Math.cos(a)*(r+.0008)+lean[0]*t, y, Math.sin(a)*(r+.0008)+lean[2]*t];
    clump(PATCH,center,[.004+rng()*.003,.009+rng()*.012,.004+rng()*.002],a,6,3);
  }

  const built = allParts().slice(start);
  fit(built,row);
  const points = built.reduce((s,p) => s+p.positions.length/3,0);
  if (points>6000) throw new Error('Elm vertex budget exceeded: '+points);
  const young = mix(species.tone,green(.02,3.8,.60),.26);
  return {
    materials:[
      {name:'Elm / furrowed warm bark',texture:0,color:rgba(mul(PALETTE.ivory,species.bark))},
      {name:'Elm / healed knots and peeling bark',color:rgba(mix(WOODS.oak.base,PALETTE.clay,species.mottled?.32:.10))},
      {name:'Elm / inner green foliage',texture:1,color:rgba(mul(species.tone,.89))},
      {name:'Elm / living green foliage',texture:1,color:rgba(species.tone)},
      {name:'Elm / sunlit green foliage',texture:1,color:rgba(mul(species.tone,1.08))},
      {name:'Elm / serrated veined leaves',texture:2,color:rgba(mul(species.tone,1.19))},
      {name:'Elm / fresh green tips',texture:2,color:rgba(young)},
    ],
    textures:await textures(),
    bake:{rays:32,far:Math.min(row.h*.065,.42),strength:.26},
  };
}
