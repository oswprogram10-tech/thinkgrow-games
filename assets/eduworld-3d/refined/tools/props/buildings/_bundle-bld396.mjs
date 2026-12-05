import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const soft = { seg: 1, res: 20 };

// Source measurements: three terraces, four closed gallery walls, five
// 1.026 m radius lotus towers, and the original three-slab entrance roof.
// The source's 3 cm plan offset is removed; the catalog bounds stay centred.
const profile = [
  [0, 1.026], [1.104, .9828], [2.300, .8964], [2.484, .9936],
  [3.956, .7560], [4.140, .8532], [5.520, .6156], [5.704, .6912],
  [7.084, .4644], [8.280, .3024], [9.200, .0378],
];

function face(material, vertices, uv = null) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const q = [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const length = Math.hypot(...q) || 1, n = q.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: uv || vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0,1,2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u,v,rw,rh] = rect;
  p.uvs = [u/256,(v+rh)/256,(u+rw)/256,(v+rh)/256,(u+rw)/256,v/256,u/256,v/256];
}

async function artwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <rect x="0" y="0" width="256" height="64" fill="#234e45"/>
      <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="#ceb070" stroke-width="3"/>
      <text x="128" y="44" font-size="34" fill="#fff4d5">앙코르와트</text>
      <rect x="3" y="69" width="250" height="119" rx="4" fill="#efe0bb" stroke="#9c7948" stroke-width="3"/>
      <text x="128" y="93" font-size="18" fill="#285e51">문화유산 관람 안내</text>
      <path d="M32 157H224M46 149H210M60 140H196M76 140V119L87 103L98 119V140M115 140V110L128 85L141 110V140M158 140V119L169 103L180 119V140" fill="none" stroke="#ae8b50" stroke-width="4"/>
      <text x="128" y="178" font-size="14" fill="#5d5144">문화유산을 함께 아껴요</text>
      <rect x="0" y="196" width="128" height="28" fill="#234e45"/>
      <text x="64" y="216" font-size="17" fill="#fff4d5">HER - 14</text>
      <text x="192" y="216" font-size="16" fill="#285e51">관람 입구</text>
      <text x="64" y="246" font-size="14" fill="#285e51">분리수거</text>
      <text x="192" y="246" font-size="14" fill="#285e51">문화유산</text>
    </g></svg>`, 256, 256);
}

function terraces(M, row) {
  // This is the source monument's own podium, not additional paving.
  box(M.foundation, 0, .08, 0, row.w, .16, row.d);
  const levels = [
    [13.8, .16, .71], [11.6, .71, 1.36], [9.2, 1.36, 2.11],
  ];
  for (const [width,bottom,top] of levels) {
    box(M.plinth, 0, (bottom+top)/2, 0, width, top-bottom, width);
    box(M.cream, 0, top-.02, 0, width+.10, .08, width+.10);
    for (const s of [-1,1]) {
      box(M.sand, 0, bottom+.075, s*(width/2+.008), width, .075, .026);
      box(M.sand, s*(width/2+.008), bottom+.075, 0, .026, .075, width);
    }
  }
  for (let i = 0; i < 10; i++) {
    const top = .355+i*.195, z = 6.80-i*.20;
    box(M.cream, 0, (.16+top)/2, z, 1.50, top-.16, .21);
  }
}

function galleryWindow(M, x, z, angle, i) {
  local(x, 2.69, z, angle, () => {
    // Opaque original jade panes stay clean flat glass. Recessed ivory
    // edges suggest the gallery interior without changing the glass hue.
    decal(M.glass, 0, 0, .012, .30, .58, '+z');
    const w = .382, h = .676, innerW = .30, innerH = .58;
    face(M.sand, [[-w/2,-h/2,.034],[w/2,-h/2,.034],[innerW/2,-innerH/2,.018],[-innerW/2,-innerH/2,.018]]);
    face(M.cream, [[w/2,-h/2,.034],[w/2,h/2,.034],[innerW/2,innerH/2,.018],[innerW/2,-innerH/2,.018]]);
    face(M.cream, [[w/2,h/2,.034],[-w/2,h/2,.034],[-innerW/2,innerH/2,.018],[innerW/2,innerH/2,.018]]);
    face(M.sand, [[-w/2,h/2,.034],[-w/2,-h/2,.034],[-innerW/2,-innerH/2,.018],[-innerW/2,innerH/2,.018]]);
    box(M.cream, 0, -.346, .035, .43, .065, .10);
    box(M.brass, 0, 0, .045, .022, .56, .023);
    if (i % 3 === 1) decal(M.cream, -.107, 0, .016, .035, .53, '+z');
  });
}

function galleries(M) {
  for (const angle of [0,90,180,270]) {
    local(0,0,0,angle, () => {
      box(M.sand, 0, 2.66, 3.70, 7.50, 1.10, .65);
      box(M.cap, 0, 3.32, 3.70, 7.70, .22, .85);
      box(M.cream, 0, 3.197, 4.035, 7.50, .065, .10);
      box(M.sand, 0, 3.407, 4.11, 7.70, .045, .025);
      for (let i = 0; i < 9; i++) galleryWindow(M, (i-4)*.775, 4.025, 0, i);
      for (let i = 0; i < 8; i++) {
        const x = (i-3.5)*.775;
        face(M.cream, [[x-.065,2.69,4.034],[x,2.61,4.047],
          [x+.065,2.69,4.034],[x,2.77,4.047]]);
      }
      // Shallow stone pilasters preserve the source's full solid wall.
      for (const x of [-3.62,3.62]) {
        box(M.cream, x, 2.67, 4.047, .14, 1.08, .075);
        box(M.sand, x, 2.17, 4.06, .24, .12, .12);
      }
    });
  }
}

function lotusTower(M, x, z, top) {
  box(M.sand, x, 3.01, z, 1.70, 1.80, 1.70);
  box(M.cream, x, 3.865, z, 1.78, .09, 1.78);
  // Every third ray is a lobe, matching the source's 24-vertex outline.
  const ring = (level, k, extra = 0) => {
    const [y,r] = profile[level], a = k*Math.PI/12;
    const radius = r*(k%3 === 0 ? 1 : 8/9)+extra;
    return [x+Math.cos(a)*radius, 3.91+y*(top-3.91)/9.20, z+Math.sin(a)*radius];
  };
  for (let j = 0; j < profile.length-1; j++) {
    for (let k = 0; k < 24; k++) {
      face(M.sand, [ring(j,k),ring(j+1,k),ring(j+1,(k+1)%24),ring(j,(k+1)%24)]);
    }
    // Original 5 cm stone ribs, following each taper and shoulder.
    for (let k = 0; k < 24; k += 3) {
      const a = k*Math.PI/12, t = [-Math.sin(a)*.025,0,Math.cos(a)*.025];
      const lo = ring(j,k,.012), hi = ring(j+1,k,.012);
      face(M.cream, [lo.map((v,i)=>v-t[i]), hi.map((v,i)=>v-t[i]),
        hi.map((v,i)=>v+t[i]), lo.map((v,i)=>v+t[i])]);
    }
  }
  face(M.sand, Array.from({length:24},(_,k)=>ring(profile.length-1,23-k)));
  // Four carved false doors remain shallow additions on the solid bases.
  for (const angle of [0,90,180,270]) local(x,0,z,angle, () => {
    decal(M.cap, 0, 3.03, .858, .43, 1.10, '+z');
    decal(M.brass, 0, 3.03, .865, .31, .97, '+z');
    face(M.cream, [[-.075,3.30,.872],[0,3.19,.880],[.075,3.30,.872],[0,3.41,.880]]);
    for (const s of [-1,1]) {
      const vertices = [[s*.215,2.45,.875],[s*.285,2.45,.875],
        [s*.285,3.63,.875],[s*.215,3.63,.875]];
      face(M.cream, s > 0 ? vertices : vertices.reverse());
    }
    box(M.cream, 0, 3.655, .88, .64, .10, .10);
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x,y,z,angle, () => {
    box(M.dark, 0,0,.04,.14,.26,.08);
    box(M.light, 0,0,.092,.095,.18,.025);
    box(M.cap, 0,.15,.07,.20,.04,.16);
  });
}

function entrance(M, row) {
  const front = row.d/2, x = row.entrance?.x || 0;
  // The entrance marker is 5 mm beyond the nominal catalog front; keep
  // the door face at the catalog edge, facing the supplied +z normal.
  if (Math.abs(row.entrance?.nx || 0) > .001 || Math.abs((row.entrance?.nz ?? 1)-1) > .001) throw Error('Unexpected heritage entrance direction');
  box(M.cap, x, 1.265, 6.13, 1.91, 2.17, 1.91);
  for (const s of [-1,1]) {
    box(M.sand, x+s*.88, 1.285, 7.08, .15, 2.21, .24);
    box(M.cream, x+s*.88, .315, 7.09, .23, .27, .26);
    box(M.cream, x+s*.88, 2.315, 7.08, .24, .15, .27);
  }
  box(M.door, x, 1.225, front-.123, 1.55, 1.95, .23);
  for (let i = 0; i < 7; i++) box(M.brass, x+(i-3)*.222, 1.215, front-.010, .025, 1.83, .016);
  box(M.dark, x, 1.225, front-.007, .035, 1.95, .012);
  for (const s of [-1,1]) {
    box(M.brass, x+s*.16, 1.15, front-.021, .025, .40, .035);
    box(M.glass, x+s*.16, 1.15, front-.008, .013, .30, .012);
  }
  box(M.cream, x, .1925, 7.045, 2.02, .055, .34);
  box(M.sand, x, .235, 7.04, 1.73, .03, .26);
  // Keep all three separate, thin, stepped source roof slabs.
  for (let i = 0; i < 3; i++) {
    box(M.cap, x, 2.4275+i*.10, 6.0875, 2.21-i*.20, .075, 2.285-i*.06);
    box(M.cream, x, 2.452+i*.10, 7.207-i*.03, 2.21-i*.20, .025, .025);
    if (i < 2) box(M.cap, x, 2.4775+i*.10, 6.0875, 1.89-i*.20, .025, 2.13-i*.06);
  }
  box(M.dark, x, 2.26, front-.025, 1.77, .25, .04);
  label(M.labels, [0,0,256,64], x, 2.26, front-.001, 1.71, .225);
  for (const s of [-1,1]) lamp(M, x+s*.955, 1.91, 6.80, s*90);
  box(M.dark, x-.985, 1.35, 6.83, .06, .22, .55);
  label(M.labels, [0,196,128,28], x-1.02, 1.35, 6.83, .48, .17, '-x');
}

function plant(M, x, y, z, scale = 1) {
  cylinder(M.clay, x,y+.16*scale,z,.22*scale,.32*scale,{seg:8,res:5});
  cylinder(M.cream, x,y+.30*scale,z,.235*scale,.055*scale,{seg:8,res:5});
  cylinder(M.dark, x,y+.327*scale,z,.192*scale,.012*scale,{seg:8,res:5});
  cylinder(M.wood, x,y+.44*scale,z,.027*scale,.24*scale,{seg:6,res:5});
  for (let i = 0; i < 4; i++) {
    const a = i*Math.PI/2;
    const leaf = box(i%2 ? M.leaf : M.green, x+Math.cos(a)*.075*scale,y+.56*scale,z+Math.sin(a)*.075*scale,.13*scale,.45*scale,.12*scale);
    transform(leaf,{rotZ:Math.sin(a)*24,rotX:Math.cos(a)*24,about:[x,y+.33*scale,z]});
  }
}

function visitorDetails(M) {
  // Heritage visitor furnishings fit on the original terraces.
  for (const x of [-1.45,1.45]) plant(M,x,.73,6.45,.85);
  local(-2.50,.73,6.35,0, () => {
    for (const x of [-.48,.48]) box(M.dark,x,.19,0,.07,.38,.38);
    for (let i = 0; i < 3; i++) box(M.wood,0,.40,(i-1)*.13,1.23,.065,.115);
    for (const x of [-.49,.49]) box(M.dark,x,.67,-.17,.045,.52,.045);
    for (const y of [.68,.84]) box(M.wood,0,y,-.19,1.23,.12,.055);
  });
  local(2.04,.73,6.04,0, () => {
    box(M.cap,0,.63,0,.68,.95,.11);
    for (const x of [-.23,.23]) box(M.dark,x,.15,0,.045,.30,.065);
    label(M.labels,[0,68,256,122],0,.63,.061,.61,.85);
    box(M.cream,0,1.13,0,.75,.06,.19);
  });
  for (const [i,x] of [-4.05,-3.60].entries()) {
    roundedBox(i ? M.green : M.cap,x,.99,6.25,.34,.52,.34,.025,soft);
    box(M.dark,x,1.265,6.25,.37,.055,.37);
    box(M.dark,x,1.16,6.428,.20,.085,.012);
    label(M.labels,[0,228,128,28],x,1.00,6.428,.29,.10);
  }
  // A small visitor-service AC unit and drains stay on the rear gallery.
  local(4.025,0,-1.52,90, () => {
    box(M.cap,0,2.42,.10,.77,.08,.25);
    box(M.cream,0,2.70,.16,.70,.48,.25);
    cylinder(M.cap,0,2.70,.294,.17,.025,{axis:'z',seg:10,res:5});
    for (let i = 0; i < 4; i++) box(M.sand,0,2.59+i*.07,.312,.30,.014,.014);
    for (const x of [-.22,.22]) box(M.dark,x,2.44,.13,.035,.18,.22);
  });
  for (const x of [-3.48,3.48]) {
    cylinder(M.cap,x,2.68,-4.09,.035,1.10,{seg:6,res:5});
    for (const y of [2.22,3.10]) box(M.brass,x,y,-4.075,.10,.04,.12);
  }
  box(M.cap,-1.30,3.49,-3.70,.39,.12,.33);
  box(M.sand,-1.30,3.57,-3.70,.48,.04,.40);
}

export default async function make(row) {
  const materials = [], M = {};
  const mat = (key,color,extra = {}) => { M[key] = materials.length; materials.push({name:key,color,...extra}); };
  mat('foundation',rgb(P.sand,.72));
  mat('plinth',rgb(P.sand,.56));
  mat('sand',rgb(P.brass,.96));
  mat('cream',rgb(P.sand.map((v,i)=>v*.70+P.brass[i]*.30),1.04));
  mat('cap',rgb(P.sand,.56));
  mat('brass',rgb(P.brass));
  mat('dark',rgb(P.charcoal,.48));
  mat('door',rgb(WOODS.walnut.base,.38));
  mat('glass',[.1384,.2623,.227,1]);
  mat('wood',rgb(WOODS.oak.base,.72));
  mat('green',rgb(P.teal,.63));
  mat('leaf',rgb(P.sage,.67));
  mat('clay',rgb(P.clay,.83));
  mat('light',rgb(P.butter));
  mat('labels',[1,1,1,1],{texture:0});
  terraces(M,row);
  galleries(M);
  lotusTower(M,0,0,row.h);
  for (const x of [-3,3]) for (const z of [-3,3]) lotusTower(M,x,z,10.2197);
  entrance(M,row);
  visitorDetails(M);
  return { materials, textures:[await artwork()], bake:{strength:.15} };
}
