// The source GLBs provide every structural bound and every principal colour.
// Both planters share finishes, labels and botanical details, but retain their own layout.
import { allParts, roundedBox, decal, transform, texture, noise } from '../../kit.mjs';
import { WOODS, PALETTE, woodTexture, paintTexture, drawing } from '../../style.mjs';
import { ORIGINALS, readGlb, components } from './_bundle-prp347-inspect.mjs';

const unit = v => { const n = Math.hypot(...v) || 1; return v.map(c => c / n); };
const bounds = P => ({ min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) });
function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Eight profile corners make a real, open, softly bevelled hexagonal shell.
function ring(material, cx, cy, cz, outer, inner, height, bevel) {
  const half = height / 2, b = Math.min(bevel, (outer - inner) / 5, height / 4);
  const profile = [[outer - b, -half, .7, -.7], [outer, -half + b, 1, 0],
    [outer, half - b, 1, 0], [outer - b, half, 0, 1],
    [inner + b, half, 0, 1], [inner, half - b, -1, 0],
    [inner, -half + b, -1, 0], [inner + b, -half, -.7, -.7]];
  const P = [], N = [], U = [], I = [];
  for (let side = 0; side < 6; side++) {
    const base = P.length / 3, angle = (side + .5) * Math.PI / 3;
    for (let j = 0; j < profile.length; j++) for (let end = 0; end < 2; end++) {
      const [r, y, nr, ny] = profile[j], a = (side + end) * Math.PI / 3;
      P.push(cx + r * Math.cos(a), cy + y, cz + r * Math.sin(a));
      N.push(...unit([Math.cos(angle) * nr, ny, Math.sin(angle) * nr]));
      U.push((side + end) / 6, y * 2);
    }
    for (let j = 0; j < profile.length; j++) {
      const a = base + j * 2, b = base + ((j + 1) % profile.length) * 2;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return mesh(material, P, N, U, I);
}

// Low-cost rounded hexagonal petals, with the original part's exact bounds.
function softCap(material, source) {
  const sides = source.positions.length === 84 * 3 ? 7 : 6;
  const [w, h, d] = source.size, radius = Math.max(w, d) / 2, half = h / 2, bevel = Math.min(.0045, h * .12);
  const profile = [[radius - bevel, -half, 0, -1], [radius, -half + bevel, 1, 0],
    [radius, half - bevel, 1, 0], [radius - bevel, half, 0, 1]];
  const P = [], N = [], U = [], I = [];
  for (let side = 0; side < sides; side++) {
    const base = P.length / 3, angle = (side + .5) * Math.PI * 2 / sides;
    for (const [r, y, nr, ny] of profile) for (let end = 0; end < 2; end++) {
      const a = (side + end) * Math.PI * 2 / sides;
      P.push(r * Math.cos(a), y, r * Math.sin(a));
      N.push(...unit([Math.cos(angle) * nr, ny, Math.sin(angle) * nr]));
      U.push((Math.cos(a) + 1) / 2, (Math.sin(a) + 1) / 2);
    }
    for (let j = 0; j < 3; j++) { const a = base + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const lower = P.length / 3, upper = lower + 1;
  P.push(0, -half, 0, 0, half, 0); N.push(0, -1, 0, 0, 1, 0); U.push(.5, .5, .5, .5);
  for (let side = 0; side < sides; side++) { const a = side * 8; I.push(lower, a, a + 1, upper, a + 7, a + 6); }
  const part = mesh(material, P, N, U, I), b = part.box;
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    P[i + k] = source.min[k] + (P[i + k] - b.min[k]) / (b.max[k] - b.min[k]) * source.size[k];
  }
  part.box = bounds(P);
  return part;
}

function copyPart(source, material, tile = .55) {
  const P = [], N = [], U = [], I = [], vertices = new Map();
  for (const old of source.indices) {
    const p = source.positions.slice(old * 3, old * 3 + 3), n = source.normals.slice(old * 3, old * 3 + 3);
    const key = [...p, ...n].map(v => v.toFixed(6)).join(',');
    if (!vertices.has(key)) {
      vertices.set(key, P.length / 3); P.push(...p); N.push(...n);
      if (Math.abs(n[1]) > .6) U.push(p[0] / tile, p[2] / tile);
      else if (Math.abs(n[2]) > .6) U.push(p[1] / tile, p[0] / tile);
      else U.push(p[1] / tile, p[2] / tile);
    }
    I.push(vertices.get(key));
  }
  return mesh(material, P, N, U, I);
}

const TILES = {
  care: [0, 0, 384, 128], tag: [384, 0, 128, 128], screw: [0, 128, 64, 64],
  drain: [64, 128, 64, 64], pollen: [128, 128, 128, 128], woodend: [256, 128, 128, 128],
  vein: [0, 256, 128, 128], rail: [0, 384, 512, 96],
};
let sharedTextures;
function finishes() {
  return sharedTextures ??= Promise.all([
    woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { size: 128, seed: 347, marks: true }),
    paintTexture([255, 255, 255], { size: 128, seed: 347, chips: 1 }),
    texture(128, (u, v) => {
      const grain = noise(u, v, 64, 347), flake = noise(u, v, 24, 349);
      const value = grain > .86 ? 255 : 233 + flake * 22;
      return [value, value, value];
    }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <defs><pattern id="seed" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.7" fill="#805123"/></pattern></defs>
      <rect x="2" y="2" width="380" height="124" rx="17" fill="#eee5cb"/>
      <rect x="10" y="10" width="364" height="108" rx="11" fill="none" stroke="#82956f" stroke-width="3"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="#375f48">
        <text x="192" y="59" font-size="40">꽃을 아껴요</text><text x="192" y="98" font-size="24">흙이 마르면 물을 주세요</text>
      </g>
      <rect x="388" y="4" width="120" height="120" rx="13" fill="#eee5cb"/>
      <path d="M449 16C437 32 431 40 431 47a18 18 0 0036 0c0-8-6-15-18-31" fill="#7bafb1"/>
      <text x="448" y="103" font-size="25" font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="#375f48">꽃밭</text>
      <circle cx="32" cy="160" r="23" fill="#a2a6a2" stroke="#6c7470" stroke-width="4"/>
      <circle cx="29" cy="157" r="17" fill="none" stroke="#d6d8cf" stroke-width="3"/>
      <path d="M19 160h26m-13-13v26" stroke="#62685e" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="96" cy="160" rx="24" ry="12" fill="#536f68"/><ellipse cx="96" cy="162" rx="17" ry="6" fill="#304c45"/>
      <circle cx="192" cy="192" r="60" fill="#e49824"/><circle cx="192" cy="192" r="53" fill="url(#seed)"/>
      <g fill="none" stroke="#906234" stroke-width="2"><ellipse cx="320" cy="192" rx="43" ry="50"/><ellipse cx="320" cy="192" rx="32" ry="39"/><ellipse cx="320" cy="192" rx="20" ry="27"/><path d="M320 142v99"/></g>
      <path d="M4 376L121 264" fill="none" stroke="#acc488" stroke-width="5" stroke-linecap="round"/>
      <path d="M29 352l1-26m21 6l29 1m-8-21l1-27m18 7l24 1" fill="none" stroke="#94b57e" stroke-width="3" stroke-linecap="round"/>
      <rect x="3" y="387" width="506" height="90" rx="12" fill="#eee5cb"/>
      <path d="M25 433h35m392 0h35" stroke="#82956f" stroke-width="3"/>
      <text x="256" y="447" text-anchor="middle" fill="#375f48" font-size="42" font-family="WenQuanYi Zen Hei, sans-serif">우리 동네 꽃밭</text>
    </svg>`, 512, 512),
  ]);
}

function stamp(material, tile, x, y, z, w, h, facing = '+z', rotation = 0) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, tw, th] = TILES[tile];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * tw) / 512;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * th) / 512;
  }
  if (rotation) transform(part, { rotY: rotation, about: [x, y, z] });
  return part;
}

function leafVein(material, source, front) {
  const vertices=[],seen=new Set();
  let normal;
  for(let i=0;i<source.positions.length/3;i++) {
    const n=source.normals.slice(i*3,i*3+3);
    if(n[2]*(front?1:-1)<.95) continue;
    normal=n;
    const p=source.positions.slice(i*3,i*3+3),key=p.map(v=>v.toFixed(6)).join(',');
    if(!seen.has(key)) {seen.add(key);vertices.push(p);}
  }
  if(vertices.length!==4) throw Error('Expected the original leaf to have a four-corner face');
  const center=[0,1,2].map(k=>vertices.reduce((sum,p)=>sum+p[k],0)/4);
  const P=vertices.flatMap(p=>p.map((v,k)=>center[k]+(v-center[k])*.8+normal[k]*.00005));
  const [u,v,w,h]=TILES.vein,local=[[0,1],[1,1],[1,0],[0,0]];
  const U=local.flatMap(([x,y])=>[(u+x*w)/512,(v+y*h)/512]);
  const part=mesh(material,P,Array.from({length:4},()=>normal).flat(),U,[0,1,2,0,2,3]);
  part.decal=true;
}

function copingSeam(material,x,y,z,angle,inner,outer) {
  const axis=[Math.cos(angle),0,Math.sin(angle)],side=[-Math.sin(angle),0,Math.cos(angle)],P=[];
  for(const [r,t] of [[inner,-1],[inner,1],[outer,1],[outer,-1]]) P.push(x+axis[0]*r+side[0]*t*.00065,y,z+axis[2]*r+side[2]*t*.00065);
  const part=mesh(material,P,[0,1,0,0,1,0,0,1,0,0,1,0],[0,0,1,0,1,1,0,1],[0,1,2,0,2,3]);
  part.decal=true;
}

function pebble(material, x, y, z, r, index) {
  const P = [x-r, y, z, x+r, y, z, x, y-r*.35, z, x, y+r*.65, z, x, y, z-r*.7, x, y, z+r*.7];
  const N = [-1,0,0, 1,0,0, 0,-1,0, 0,1,0, 0,0,-1, 0,0,1];
  const p = mesh(material, P, N, Array(12).fill(0), [0,3,4, 4,3,1, 1,3,5, 5,3,0, 4,2,0, 1,2,4, 5,2,1, 0,2,5]);
  transform(p, { rotY: index * 43, about: [x,y,z] });
}

function normalize(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i+k]); hi[k] = Math.max(hi[k], p.positions[i+k]);
  }
  const size = [row.w, row.h, row.d], floor = [-row.w/2, 0, -row.d/2], scale = size.map((n,k) => n/(hi[k]-lo[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i+k] = floor[k] + (p.positions[i+k] - lo[k]) * scale[k];
      const n = unit([0,1,2].map(k => p.normals[i+k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i+k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n,p) => n + p.positions.length/3,0);
  if (points > 6000) throw Error(`prp347: ${row.short} exceeds point budget: ${points}`);
}

export default async function make(row) {
  const source = readGlb(`${ORIGINALS}/${row.short}.glb`), original = components(source), isHex = row.short.endsWith('003');
  const materials = [], materialMap = new Map(), textures = await finishes();
  function material(color, texture, name) {
    const key = `${color.join(',')}|${texture ?? ''}`;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture !== undefined ? {texture} : {}) });
    }
    return materialMap.get(key);
  }
  const rgb = p => p.vertexColors.slice(0,3);
  const swatch = (p, finish, name) => {
    const metallic = source.json.materials[p.material].pbrMetallicRoughness.metallicFactor || 0;
    return material(rgb(p).map(v => v * (metallic > .3 ? 1-metallic : 1)), finish, name);
  };
  const ATLAS = materials.length;
  materials.push({ name: 'Shared Korean care labels and small fittings', texture: 3, alpha: 'mask' });
  const leaves = [], soil = [], centers = [], slats = [];
  for (const [i,p] of original.entries()) {
    const c = rgb(p), green = p.material === 0 && c[1] > c[0] * 1.45 && c[2] < c[1], flower = p.material === 2;
    const earth = p.material === 0 && c[0] > c[1] && c[0] < .25;
    if (flower) {
      softCap(swatch(p, undefined, c[0]>.8 && c[1]<.7 ? 'Original golden pollen' : 'Original petal colour'), p);
      if (c[0]>.8 && c[1]<.7) centers.push(p);
    } else if (green) {
      copyPart(p, swatch(p, undefined, p.size[1] > .18 ? 'Original green stem' : 'Original green leaf'));
      if (p.size[1] <= .18) leaves.push(p);
    } else if (earth) {
      copyPart(p, swatch(p, 2, 'Original dark planting soil'), .22); soil.push(p);
    } else if (isHex && p.colors.length > 1) {
      const colors = new Map();
      for (let v = 0; v < p.positions.length/3; v++) {
        const color = p.vertexColors.slice(v*3,v*3+3), key = color.join(',');
        if (!colors.has(key)) colors.set(key, {color, vertices: []});
        colors.get(key).vertices.push(p.positions.slice(v*3,v*3+3));
      }
      for (const {color,vertices} of colors.values()) {
        const ymin = Math.min(...vertices.map(v=>v[1])), ymax = Math.max(...vertices.map(v=>v[1]));
        const radii = vertices.map(v=>Math.hypot(v[0]-p.center[0],v[2]-p.center[2]));
        ring(material(color,1, color[0]>.8 ? 'Original ivory coping' : 'Original teal hexagonal walls'),
          p.center[0], (ymin+ymax)/2, p.center[2], Math.max(...radii), Math.min(...radii), ymax-ymin, .003);
      }
    } else if (!isHex) {
      const m = swatch(p, c[0]>.85 ? 1 : 0, c[0]>.85 ? 'Original ivory rail' : 'Original warm wood');
      const broadEdge = c[0]>.85 || (i===1||i===2);
      roundedBox(m, ...p.center, p.size[0],p.size[1],p.size[2], Math.min(broadEdge?.007:.004,p.size[2]*.2), {seg:broadEdge?2:1,res:10,uv:.52});
      const built = allParts().at(-1);
      // The long slats have vertical grain, rather than horizontal stripes.
      for (let v=0;v<built.positions.length/3;v++) {
        const n=built.normals.slice(v*3,v*3+3), xyz=built.positions.slice(v*3,v*3+3);
        if (Math.abs(n[1])<.6) {built.uvs[v*2]=xyz[1]/.52;built.uvs[v*2+1]=(Math.abs(n[2])>.6?xyz[0]:xyz[2])/.52;}
      }
      if (p.size[0]<.1 && p.size[1]>.4 && Math.abs(p.center[2])>.29) slats.push(p);
    } else copyPart(p,swatch(p,1,'Original teal hexagonal foot'));
  }

  let ivory;
  for(const p of original.filter(p=>p.material===0)) for(let v=0;v<p.vertexColors.length;v+=3) {
    const c=p.vertexColors.slice(v,v+3);
    if(c[0]>.85&&c[1]>.8&&c[2]>.7) {ivory=c;break;}
  }
  if(!ivory) throw Error('The original ivory trim colour was not found');
  const IVORY = material(ivory,1,'Ivory nursery markers');
  const JOINT = material(ivory.map(v=>v*.82),undefined,'Fine ivory coping joints');
  const STONE = material(PALETTE.sand.map(v=>v/255*.7),undefined,'Small warm pebbles');
  for (const p of leaves) {leafVein(ATLAS,p,true);leafVein(ATLAS,p,false);}
  for (const p of centers) stamp(ATLAS,'pollen',p.center[0],p.max[1]+.00006,p.center[2],p.size[0]*.62,p.size[2]*.62,'up');
  for (const [index,p] of soil.entries()) {
    for (let j=0;j<(isHex?12:22);j++) {
      const a = j*2.399963, r = Math.sqrt((j+.5)/(isHex?12:22));
      const x=p.center[0]+Math.cos(a)*p.size[0]*.39*r, z=p.center[2]+Math.sin(a)*p.size[2]*.36*r;
      pebble(STONE,x,p.max[1]+.0015,z,.005+(j%4)*.001,j);
    }
    const tx=p.center[0]+p.size[0]*.27,tz=p.center[2]+p.size[2]*.21,ground=p.max[1];
    roundedBox(IVORY,tx,ground+.035,tz,.008,.073,.006,.001,{seg:1,res:10});
    roundedBox(IVORY,tx,ground+.07,tz,.055,.045,.008,.003,{seg:1,res:10});
    stamp(ATLAS,'tag',tx,ground+.07,tz+.0041,.049,.039,'+z');
    if (isHex) {
      const y = ground-.08, z = p.center[2]+.302083*Math.sqrt(3)/2;
      stamp(ATLAS,'care',p.center[0],y,z+.0003,.189,.063,'+z');
      for(const dx of [-.108,.108]) stamp(ATLAS,'screw',p.center[0]+dx,y,z+.00035,.014,.014,'+z');
      for(const side of [-1,1]) for(const dx of [-.09,0,.09]) stamp(ATLAS,'drain',p.center[0]+dx,.074,
        p.center[2]+side*(.302083*Math.sqrt(3)/2+.00035),.024,.012,side>0?'+z':'-z');
      for(let j=0;j<6;j++) copingSeam(JOINT,p.center[0],ground+.06776,p.center[2],j*Math.PI/3,.255,.317);
    }
  }
  if (!isHex) {
    const rail=original[24];
    stamp(ATLAS,'rail',0,rail.center[1],rail.max[2]+.00015,.28,.0525,'+z');
    for (const p of slats) {
      const front=p.center[2]>0, face=front?'+z':'-z';
      for(const y of [p.min[1]+.028,p.max[1]-.028]) stamp(ATLAS,'screw',p.center[0],y,front?p.max[2]+.0001:p.min[2]-.0001,.012,.012,face);
    }
    for(const side of [-1,1]) {
      const x=side*original[2].max[0];
      for(const z of [-.22,.22]) for(const y of [.14,.51]) stamp(ATLAS,'screw',x+side*.0001,y,z,.014,.014,side>0?'+x':'-x');
      stamp(ATLAS,'woodend',x+side*.0001,.36,.035,.027,.055,side>0?'+x':'-x');
    }
  }
  normalize(row);
  if (textures.length>6) throw Error('prp347 exceeds texture budget');
  return {materials,textures,bake:{strength:.045}};
}
