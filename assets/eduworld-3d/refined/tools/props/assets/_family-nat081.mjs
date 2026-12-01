// Five summer-green maples, each with a basic, broad-grown and split-leader habit.
// All foliage has solid geometry: no alpha cards, ground pads or labels.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const scaleColor = (a, s) => a.map(v => Math.max(0, Math.min(255, v * s)));
const chroma = (a, amount, brightness = 1) => {
  const mid = a.reduce((s, v) => s + v, 0) / 3;
  return a.map(v => Math.max(0, Math.min(255, (mid + (v - mid) * amount) * brightness)));
};
const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const rgba = c => [...c.map(v => v / 255), 1];
const unit = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map(v => v * k);
function hash(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The natural greens are chroma/brightness variations of the house sage palette.
const SPECIES = [
  { key: 'buergerianum', ko: '중국단풍', leaf: 'trident', green: chroma(mix(PALETTE.sage, PALETTE.butter, 0.08), 3.7, 0.68), bark: mix(WOODS.oak.base, WOODS.walnut.base, 0.30), spread: 0.95, height: 0.99, skirt: .98, upper: .97, lobes: 3, phase: 0.18, ring: 7, tiers: 5, leafSize: 0.033 },
  { key: 'saccharum', ko: '설탕단풍', leaf: 'sugar', green: chroma(mix(PALETTE.sage, PALETTE.mint, 0.16), 4.9, 0.60), bark: mix(WOODS.oak.base, WOODS.walnut.base, 0.51), spread: 1.00, height: 1.06, skirt: 1.02, upper: 1.04, lobes: 5, phase: 0.65, ring: 8, tiers: 6, leafSize: 0.040 },
  { key: 'saccharinum', ko: '은단풍', leaf: 'silver', green: chroma(mix(PALETTE.sage, PALETTE.mint, 0.13), 4.5, 0.65), bark: mix(WOODS.oak.base, PALETTE.warmGrey, 0.22), spread: 1.10, height: 1.00, skirt: .97, upper: .96, lobes: 5, phase: 1.04, ring: 8, tiers: 5, leafSize: 0.042 },
  { key: 'platanoides', ko: '노르웨이단풍', leaf: 'norway', green: chroma(mix(PALETTE.sage, PALETTE.butter, 0.045), 5.0, 0.54), bark: mix(WOODS.oak.base, WOODS.walnut.base, 0.47), spread: 1.03, height: 1.04, skirt: 1.00, upper: 1.04, lobes: 5, phase: 1.77, ring: 9, tiers: 6, leafSize: 0.041 },
  { key: 'mandshuricum', ko: '복장나무', leaf: 'compound', green: chroma(mix(PALETTE.sage, PALETTE.mint, 0.19), 5.1, 0.59), bark: mix(WOODS.oak.base, PALETTE.clay, 0.25), spread: 0.95, height: 1.06, skirt: 1.02, upper: 1.04, lobes: 3, phase: 2.32, ring: 7, tiers: 5, leafSize: 0.032 },
];

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}
function mesh(material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(part); return part;
}
function vertex(part, point, normal, uv) {
  const index = part.positions.length / 3;
  part.positions.push(...point); part.normals.push(...normal); part.uvs.push(...uv); return index;
}

// A gently irregular, smooth-normal leaf mass; broad lobes interrupt the sphere silhouette.
function puff(material, c, radius, seed, leafLobes, small = false) {
  const p = mesh(material), rings = small ? 6 : 8, segments = small ? 10 : 12;
  const phase = seed * 0.071;
  const pointAt = (lat, a) => {
    const radial = Math.sin(lat);
    const wave = 1 + 0.085 * Math.sin(a * leafLobes + phase) * radial ** 2 + 0.040 * Math.sin(a * 2 - lat * 3 + phase) * radial;
    return [Math.cos(a)*radial*wave,Math.cos(lat)*(1+0.045*Math.sin(a*3+phase)*radial),Math.sin(a)*radial*wave].map((x,k)=>c[k]+radius[k]*x);
  };
  const surface = direction => pointAt(Math.acos(Math.max(-1,Math.min(1,direction[1]))),Math.atan2(direction[2],direction[0]));
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, lat = v * Math.PI, sy = Math.cos(lat), radial = Math.sin(lat);
    for (let i = 0; i <= segments; i++) {
      const u = i / segments, a = TAU * u;
      const direction = [Math.cos(a)*radial,sy,Math.sin(a)*radial];
      const point = surface(direction);
      const delta=.001;
      const tangentA=pointAt(lat,a+delta).map((x,k)=>x-pointAt(lat,a-delta)[k]);
      const tangentLat=pointAt(lat+delta,a).map((x,k)=>x-pointAt(lat-delta,a)[k]);
      const normal = j===0 || j===rings ? [0,sy,0] : unit(cross(tangentA,tangentLat));
      vertex(p, point, normal, [u * 1.5 + seed * 0.011, v]);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i, b = k + segments + 1;
    if (j) p.indices.push(k, k + 1, b);
    if (j < rings - 1) p.indices.push(k + 1, b + 1, b);
  }
  bounds(p); return { c, radius, part: p, surface };
}

// Tapered bent branches with continuous bark UVs, a soft root flare and sealed ends.
function branch(material, path, segments = 7) {
  const p = mesh(material);
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    const point = path[j].slice(0, 3), radius = path[j][3];
    const prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    const axis = unit(next.slice(0, 3).map((v, k) => v - prev[k]));
    const right = unit(cross(Math.abs(axis[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], axis));
    const front = cross(axis, right);
    if (j) distance += Math.hypot(...point.map((v, k) => v - path[j - 1][k]));
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * TAU, normal = add(mul(right, Math.cos(a)), mul(front, Math.sin(a)));
      vertex(p, add(point, mul(normal, radius)), normal, [i / segments, distance * 3]);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i, b = k + segments + 1;
    p.indices.push(k, k + 1, b, k + 1, b + 1, b);
  }
  const last = (path.length - 1) * (segments + 1);
  const bottom = vertex(p, path[0].slice(0, 3), [0, -1, 0], [0.5, 0.5]);
  const top = vertex(p, path.at(-1).slice(0, 3), [0, 1, 0], [0.5, 0.5]);
  for (let i = 0; i < segments; i++) p.indices.push(bottom, i + 1, i, top, last + i, last + i + 1);
  bounds(p); return p;
}

const OUTLINES = {
  trident: [[0,-.66],[.34,-.44],[.49,-.12],[.89,.16],[.70,.27],[.73,.62],[.39,.46],[.21,.62],[0,1],[-.21,.62],[-.39,.46],[-.73,.62],[-.70,.27],[-.89,.16],[-.49,-.12],[-.34,-.44]],
  sugar: [[0,-.67],[.32,-.48],[.50,-.17],[.88,-.08],[.72,.15],[1,.42],[.62,.46],[.62,.82],[.34,.65],[0,1.03],[-.34,.65],[-.62,.82],[-.62,.46],[-1,.42],[-.72,.15],[-.88,-.08],[-.50,-.17],[-.32,-.48]],
  silver: [[0,-.68],[.25,-.40],[.65,-.34],[.40,-.06],[1,.25],[.49,.22],[.67,.80],[.28,.48],[0,1.15],[-.28,.48],[-.67,.80],[-.49,.22],[-1,.25],[-.40,-.06],[-.65,-.34],[-.25,-.40]],
  norway: [[0,-.67],[.38,-.45],[.60,-.20],[.98,-.13],[.78,.12],[1.05,.45],[.65,.49],[.64,.91],[.33,.66],[0,1.01],[-.33,.66],[-.64,.91],[-.65,.49],[-1.05,.45],[-.78,.12],[-.98,-.13],[-.60,-.20],[-.38,-.45]],
  leaflet: [[0,-.92],[.31,-.61],[.46,-.22],[.43,.20],[.30,.57],[0,1],[-.30,.57],[-.43,.20],[-.46,-.22],[-.31,-.61]],
};

// Shallow closed leaf fans give visible silhouettes on both sides, without transparency.
function leaf(material, kind, center, size, normal, spin = 0, aspect = 1) {
  const p = mesh(material), outline = OUTLINES[kind], n = unit(normal);
  const r0 = unit(cross(Math.abs(n[1]) < 0.90 ? [0,1,0] : [0,0,1], n)), u0 = cross(n, r0);
  const right = add(mul(r0, Math.cos(spin)), mul(u0, Math.sin(spin)));
  const up = add(mul(u0, Math.cos(spin)), mul(r0, -Math.sin(spin)));
  const shape = [[0,0], ...outline];
  for (const side of [1, -1]) for (let i = 0; i < shape.length; i++) {
    const previous = outline[(i + outline.length - 2) % outline.length];
    const next = outline[i % outline.length];
    const [x,y] = i ? shape[i].map((value,k)=>value*.92+(previous[k]+next[k])*.04) : shape[i];
    const lift = i ? 0 : size * 0.15;
    const point = add(center, add(mul(right, x * size * aspect), add(mul(up, y * size), mul(n, lift + side * size * 0.012))));
    vertex(p, point, mul(n, side), [0.5 + x * 0.40, 0.55 - y * 0.37]);
  }
  const count = shape.length;
  for (let i = 1; i < count; i++) {
    const next = i === count - 1 ? 1 : i + 1;
    p.indices.push(0, i, next, count, count + next, count + i);
    p.indices.push(i, count + i, next, next, count + i, count + next);
  }
  bounds(p); return p;
}

function knot(material, c, width, height) {
  const p = mesh(material), segments = 12, tube = 4;
  for (let i = 0; i <= segments; i++) for (let j = 0; j <= tube; j++) {
    const a = TAU * i / segments, b = TAU * j / tube;
    const normal = unit([Math.cos(a)*Math.cos(b), Math.sin(a)*Math.cos(b), Math.sin(b)]);
    vertex(p, [c[0] + Math.cos(a)*(width + Math.cos(b)*.002), c[1] + Math.sin(a)*(height + Math.cos(b)*.002), c[2] + Math.sin(b)*.002], normal, [i/segments,j/tube]);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < tube; j++) {
    const k = i*(tube+1)+j, b=k+tube+1;
    p.indices.push(k,b,k+1,k+1,b,b+1);
  }
  bounds(p);
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const white = PALETTE.white;
  const bark = await texture(128, (u,v) => {
    const flow = u + 0.010 * Math.sin(v * TAU * 2) + 0.015 * fbm(u,v,4,811);
    const groove = Math.max(0, Math.cos(flow * TAU * 13 + fbm(u,v,6,813)*2.5)) ** 12;
    const plates = fbm(u,v,8,815)-.5;
    return scaleColor(white, 0.99 - groove * .19 + plates*.08);
  });
  let pattern = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(scaleColor(white,.97))}"/>`;
  const rand = random(81081);
  for (let j=0;j<6;j++) for (let i=0;i<6;i++) {
    const x=i*43+rand()*20-5, y=j*43+rand()*20-5, a=rand()*360, s=11+rand()*5;
    pattern += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 .76 Q-.33 .48 -.39 .19 L-.83 -.07 -.48 -.25 -.48 -.62 -.20 -.45 0 -.92 .20 -.45 .48 -.62 .48 -.25 .83 -.07 .39 .19 Q.33 .48 0 .76Z" fill="${rgb(scaleColor(white,.925+rand()*.065))}"/><path d="M0 .60 L0 -.72 M0 .06 L-.42 -.28 M0 .06 L.42 -.28" fill="none" stroke="${rgb(scaleColor(white,.89))}" stroke-width=".025"/></g>`;
  }
  pattern += '</svg>';
  const foliage = await drawing(pattern,256,256);
  let veins = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(white)}"/><g fill="none" stroke-linecap="round"><path d="M64 108 Q63 75 64 18 M64 81 L30 48 M64 77 L98 48 M64 73 L43 25 M64 70 L85 25" stroke="${rgb(scaleColor(white,.80))}" stroke-width="1.6"/>`;
  for (let i=0;i<4;i++) {
    const y=45+i*12;
    veins += `<path d="M64 ${y} l-${12+i*4} -10 M64 ${y} l${12+i*4} -10" stroke="${rgb(scaleColor(white,.88))}" stroke-width=".8"/>`;
  }
  veins += '</g></svg>';
  sharedTextures = [bark,foliage,await drawing(veins,128,128)];
  return sharedTextures;
}

function fit(row, first) {
  const parts = allParts().slice(first), min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for (const p of parts) for (let k=0;k<3;k++) { min[k]=Math.min(min[k],p.box.min[k]); max[k]=Math.max(max[k],p.box.max[k]); }
  const factors = [row.w,row.h,row.d].map((size,k)=>size/(max[k]-min[k]));
  const origin = [(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for (const p of parts) {
    for (let i=0;i<p.positions.length;i+=3) {
      const normal = unit([0,1,2].map(k=>p.normals[i+k]/factors[k]));
      for (let k=0;k<3;k++) { p.positions[i+k]=(p.positions[i+k]-origin[k])*factors[k]; p.normals[i+k]=normal[k]; }
    }
    bounds(p);
  }
}

export default async function make(row) {
  const first=allParts().length;
  const species=SPECIES.find(s=>row.short.includes(`acer-${s.key}-`) || row.name.includes(s.ko));
  if (!species) throw Error(`Unknown nat081 species: ${row.name}`);
  const form=row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1)-1;
  const rand=random(hash(species.key+':'+form)), phase=species.phase + rand()*.45;
  const BARK=0, SHADE=1, GREEN=2, LIGHT=3, TIP=4, LEAF=5, STEM=6, SEED=7;
  const barkColor=chroma(mix(species.bark,WOODS.walnut.base,.28),1.22,.87);
  const materials=[
    {name:species.ko+' · finely ridged bark',texture:0,color:rgba(barkColor)},
    {name:species.ko+' · shaded inner foliage',texture:1,color:rgba(scaleColor(species.green,.88))},
    {name:species.ko+' · summer foliage',texture:1,color:rgba(species.green)},
    {name:species.ko+' · sunlit foliage',texture:1,color:rgba(scaleColor(species.green,1.10))},
    {name:species.ko+' · new leaf tips',texture:2,color:rgba(scaleColor(species.green,1.10))},
    {name:species.ko+' · veined maple leaves',texture:2,color:rgba(scaleColor(species.green,1.06))},
    {name:species.ko+' · petioles and bark knots',texture:0,color:rgba(mix(barkColor,PALETTE.clay,.20))},
    {name:species.ko+' · green paired samaras',texture:2,color:rgba(mix(species.green,PALETTE.butter,.23))},
  ];
  const split=form===2, broad=form===1;
  const sway=split ? .092 : .016, fork=split ? .25 : .34;
  const trunkX=(split ? -.045 : -.015)+(rand()-.5)*.025;
  const trunkZ=(rand()-.5)*.025;
  const trunk=[
    [trunkX,0,trunkZ,.043], [trunkX-.005,.045,trunkZ,.032],
    [trunkX+.007,.16,trunkZ-.004,.026], [trunkX+sway,.34,trunkZ+.008,.022],
    [trunkX+sway*.8,.51,trunkZ,.013], [trunkX+.015,.68,trunkZ-.014,.004],
  ];
  branch(BARK,trunk,9);
  // Low buttresses tuck into the trunk instead of making a ground disc.
  for (let i=0;i<5;i++) {
    const a=phase+i*TAU/5, reach=.070+rand()*.023;
    branch(BARK,[[trunkX,.045,trunkZ,.018],[trunkX+Math.cos(a)*reach*.42,.018,trunkZ+Math.sin(a)*reach*.42,.012],[trunkX+Math.cos(a)*reach,.004,trunkZ+Math.sin(a)*reach,.0025]],6);
  }
  if (split) {
    branch(BARK,[[trunkX+.006,.16,trunkZ,.025],[trunkX-.095,.32,trunkZ-.018,.023],[trunkX-.16,.52,trunkZ-.045,.014],[trunkX-.17,.73,trunkZ-.03,.004]],8);
  }
  knot(STEM,[trunkX+.006,.18,trunkZ+.026],.007,.013);
  knot(STEM,[trunkX+.015,.29,trunkZ+.026],.006,.010);

  const crowns=[];
  function crown(x,y,z,rx,ry,rz,index) {
    const mat=index%5===0 ? SHADE : index%3===0 ? LIGHT : GREEN;
    const asym=split ? (x<0 ? .070 : -.040) + x*.04 : 0;
    const c=[x*species.spread+(split?(x<0?-.025:.035):0),y+asym,z*species.spread];
    const radii=[rx*(.94+rand()*.14),ry*species.height*(.83+rand()*.20),rz*(.92+rand()*.15)];
    crowns.push(puff(mat,c,radii,hash(species.key)%101+index*7+form*31,species.lobes));
    const joint=[trunkX+(split && x<0 ? -.078 : sway*.85),fork+.025+rand()*.10,trunkZ+(split && x<0 ? -.018 : .005)];
    const elbow=[c[0]*.58,.475+(y-.65)*.49,c[2]*.55];
    branch(BARK,[[...joint,.014],[...elbow,.009],[c[0],c[1]-.035,c[2],.0035]],6);
  }
  const count=species.ring+(broad?2:0), ringRadius=broad?.335:.295;
  for (let i=0;i<count;i++) {
    const a=phase+i*TAU/count+(rand()-.5)*.14, r=ringRadius*(.91+rand()*.14);
    const height=.686+Math.sin(a*2+phase)*.044+(rand()-.5)*.040;
    const size=.145+rand()*.025;
    crown(Math.cos(a)*r,height,Math.sin(a)*r*(species.leaf==='silver'?1.03:.98),size*(broad?1.06:1),size*species.skirt,size*(.92+rand()*.12),i);
  }
  const middle=species.tiers+(broad?1:0);
  for (let i=0;i<middle;i++) {
    const a=phase+.46+i*TAU/middle, r=(broad?.20:.17)*(1+(rand()-.5)*.13);
    const size=(species.leaf==='silver'?.142:.155)+rand()*.021;
    const upperY=species.leaf==='sugar'?.845:species.leaf==='compound'?.83:.805;
    crown(Math.cos(a)*r,upperY+(rand()-.5)*.070,Math.sin(a)*r,size,size*species.upper,size*(.93+rand()*.10),count+i);
  }
  crown(split?-.09:.015,species.leaf==='sugar'?.925:.890,.012,broad?.19:.175,.142,.166,count+middle);
  if (broad) crown(-.035,.745,.025,.225,.15,.21,count+middle+1);

  // Small overlapping side tufts interrupt the big clumps without a dense mesh.
  for (let i=1;i<count;i+=3) {
    const {c}=crowns[i], a=Math.atan2(c[2],c[0]);
    puff(i%2 ? GREEN : LIGHT,add(c,[Math.cos(a)*.105,-.042,Math.sin(a)*.105]),[.075,.069*species.height,.073],hash(species.key)%101+i*11+form*31,species.lobes,true);
  }

  // Distinct opaque three-/five-lobed outlines, or actual trifoliate Manchurian leaves.
  for (let i=0;i<crowns.length;i++) {
    const {c,radius,surface}=crowns[i];
    for (let j=0;j<2;j++) {
      const a=Math.atan2(c[2],c[0])+(j===0?.62:-.55)+(rand()-.5)*.28, ny=j===0?.72:.05+rand()*.3;
      const n=unit([Math.cos(a),ny,Math.sin(a)]);
      const center=add(surface(n),mul(n,.004));
      const size=species.leafSize*(.86+rand()*.25), spin=(rand()-.5)*1.9;
      if (species.leaf==='compound') {
        const right=unit(cross([0,1,0],n)), up=cross(n,right);
        leaf(j?TIP:LEAF,'leaflet',add(center,mul(up,size*.64)),size*.82,n,spin,.91);
        leaf(LEAF,'leaflet',add(center,mul(right,-size*.55)),size*.73,n,spin-.72,.94);
        leaf(LEAF,'leaflet',add(center,mul(right,size*.55)),size*.73,n,spin+.72,.94);
      } else leaf(j?LEAF:TIP,species.leaf,center,size,n,spin);
      if (i%3===0) branch(STEM,[[...surface(mul(n,1)),.0025],[...center,.0018]],4);
    }
  }
  // A few tucked-in paired wing seeds, kept green to preserve the summer reference.
  for (let i=0;i<3;i++) {
    const a=phase+i*TAU/3, c=[Math.cos(a)*.25,.505+rand()*.045,Math.sin(a)*.25];
    const n=unit([Math.cos(a),.22,Math.sin(a)]);
    leaf(SEED,'leaflet',add(c,[-.010,0,0]),.023,n,-.63,.52);
    leaf(SEED,'leaflet',add(c,[.010,0,0]),.023,n,.63,.52);
    branch(STEM,[[c[0],c[1]+.05,c[2],.0018],[...c,.001]],4);
  }
  fit(row,first);
  const countPoints=allParts().slice(first).reduce((sum,p)=>sum+p.positions.length/3,0);
  if (countPoints>6000) throw Error(`nat081 geometry budget: ${countPoints} points for ${row.short}`);
  return {materials,textures:await textures(),bake:{rays:32,far:Math.min(row.h*.050,.31),strength:.28}};
}
