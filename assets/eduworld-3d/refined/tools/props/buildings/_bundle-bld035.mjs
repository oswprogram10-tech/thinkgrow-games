import { allParts, box, cylinder, decal, roundedBox, transform, prism } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { factoryTextures } from './_bundle-bld035-textures.mjs';

// Original shell, roof, tank, bench and cut-away coordinates were measured from
// the four source GLBs. There is deliberately no front wall or full front roof.
const CONFIG = {
  frozen: { index: 0, cx: 0, width: 9, depth: 5, front: 2.355, wall: 2.92, rearWindow: 1.905, accent: 'sky', sign: 'teal' },
  oil: { index: 1, cx: .1317, width: 6.2, depth: 4.4, front: 2.055, wall: 2.82, rearWindow: 1.85, accent: 'butter', sign: 'brass' },
  sugar: { index: 2, cx: -.0713, width: 5.4, depth: 5, front: 2.355, wall: 3.12, rearWindow: 2.015, accent: 'peach', sign: 'clay' },
  starch: { index: 3, cx: .13645, width: 7.2, depth: 5, front: 2.355, wall: 2.82, rearWindow: 1.85, accent: 'lilac', sign: 'teal' },
};

const srgb = (name) => [...PALETTE[name].map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const bound = (part) => {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
};

function palette(cfg) {
  const materials = [], M = {};
  for (const [name, color] of Object.entries({
    wall: 'cream', inner: 'ivory', trim: 'ivory', roof: 'teal', edge: 'navy',
    accent: cfg.accent, accentDeep: cfg.sign, stone: 'sand', steel: 'steel',
    dark: 'charcoal', leaf: 'sage', leafDeep: 'teal', pot: 'clay',
    brass: 'brass', light: 'butter', white: 'white', peach: 'peach',
  })) {
    M[name] = materials.length;
    materials.push({ name: `Factory ${name}`, color: srgb(color) });
  }
  M.glass = materials.length;
  // The sources use opaque green panes. Keep their exact flat linear colour.
  materials.push({ name: 'Original clean mint glazing', color: [.346704,.62396,.55834,1] });
  M.liquid = materials.length;
  materials.push({name:'Original refinery liquid',color:[.1912,.5333,.5029,1]});
  for (const [name, texture] of [['sign',0], ['labels',1], ['floor',2], ['wood',3]]) {
    M[name] = materials.length;
    materials.push({ name: `Shared ${name}`, texture });
  }
  return { M, materials };
}

function rect(M, x, y, z, w, h, facing, uv) {
  const p = decal(M, x, y, z, w, h, facing);
  if (uv) {
    const [u0,v0,u1,v1] = uv;
    p.uvs = p.uvs.map((v, i) => i % 2 ? v0 + v * (v1-v0) : u0 + v * (u1-u0));
  }
  return p;
}

function sticker(M, x, y, z, w, h, row, half = -1, facing = '+z') {
  const a = half < 0 ? 0 : half * .5, b = half < 0 ? 1 : a + .5;
  return rect(M.labels,x,y,z,w,h,facing,[a,(row+.035)/8,b,(row+.965)/8]);
}

function cyl(mat, x, y, z, r, h, options = {}) {
  return cylinder(mat,x,y,z,r,h,{seg:10,res:10,...options});
}
function soft(mat, x, y, z, w, h, d, radius = .025) {
  return roundedBox(mat,x,y,z,w,h,d,radius,{seg:1,res:10});
}
function tube(mat, start, end, r = .025) {
  const c = start.map((v,i) => (v+end[i])/2), v = end.map((v,i) => v-start[i]);
  const length = Math.hypot(...v);
  const part = cyl(mat,0,0,0,r,length,{seg:8});
  // The pipes used here are horizontal in x/z or vertical.
  if (Math.abs(v[0]) > 0) transform(part,{rotZ:-Math.atan2(v[0],v[1])*180/Math.PI});
  else if (Math.abs(v[2]) > 0) transform(part,{rotX:Math.atan2(v[2],v[1])*180/Math.PI});
  return transform(part,{move:c});
}

function roofQuad(mat, vertices) {
  const a=vertices[0],b=vertices[1],c=vertices[2];
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=Math.hypot(...n);n=n.map(v=>v/len);
  const p={material:mat,positions:vertices.flat(),normals:vertices.flatMap(()=>n),uvs:[0,0,1,0,1,1,0,1],indices:[0,1,2,0,2,3]};
  bound(p);allParts().push(p);return p;
}

function shell(row,cfg,M) {
  const {cx,width:W,depth:D,front:F,wall:H}=cfg, B=F-D;
  box(M.stone,cx,.06,F-D/2,W,.12,D);
  // A 3 mm finish stays below the original machines' 124 mm plinth tops.
  box(M.floor,cx,.1215,F-D/2,W-.36,.003,D-.36,{uv:1.1});
  box(M.wall,cx,(H+.12)/2,B+.09,W,H-.12,.18);
  // Inner paint is a separate, offset face; the original walls stay 18 cm thick.
  box(M.inner,cx,(H+.18)/2,B+.184,W-.36,H-.18,.008);
  for (const sign of [-1,1]) {
    const x=cx+sign*(W/2-.09);
    box(M.wall,x,(H+.12)/2,F-D/2,.18,H-.12,D);
    box(M.accent,x,.31,F-D/2,.184,.28,D-.015);
    box(M.trim,x,H-.04,F-D/2,.184,.08,D-.012);
  }
  box(M.accent,cx,.31,B-.006,W-.02,.28,.022);
  // Three back windows, retaining the originals' 35 mm muntins and sill positions.
  const spacing=(W-.0)*.23;
  for (const x of [cx-spacing,cx,cx+spacing]) {
    const y=cfg.rearWindow,z=B-.1075;
    box(M.trim,x,y,z,.83,.73,.075);
    box(M.glass,x,y,B-.135,.7,.6,.036);
    box(M.trim,x,y,B-.1675,.035,.6,.024);
    box(M.trim,x,y-.0475,B-.1675,.7,.035,.024);
    box(M.trim,x,y-.37,B-.13,.92,.07,.19);
    // A book-like binder and a plant are visible on the room side of each window.
    box(M.wood,x,y-.365,B+.28,.88,.045,.24);
    for (let i=0;i<3;i++) box(i===1?M.accent:M.white,x-.22+i*.12,y-.23,B+.27,.09,.24,.14);
    cyl(M.pot,x+.24,y-.27,B+.27,.065,.15,{seg:8});
    cyl(M.leaf,x+.24,y-.12,B+.27,.1,.18,{seg:6});
  }
  // A bare cut edge at the front makes the open room intentional.
  box(M.trim,cx,.16,F-.035,W-.36,.055,.055);
  return {B,F,W,D,H,cx};
}

function roofs(row,cfg,M,s) {
  const {cx,W,B,H}=s;
  if (cfg.index===1) {
    // The oil factory's original small gable covers only the rear half.
    prism(M.roof,M.accent,cx,2.72,-1.289,6.38,2.112,.75,{slab:.07,res:0});
    box(M.edge,cx,2.77,-2.345,6.38,.12,.09);
    box(M.edge,cx,2.77,-.233,6.38,.12,.09);
    box(M.roof,cx,row.h-.028,-1.289,6.38,.056,.1);
    for (let i=0;i<13;i++) {
      const x=cx-W/2+.13+i*(W-.26)/12;
      for(const sign of [-1,1]) {
        const p=box(M.roof,x,3.115,-1.289+sign*.527,.026,.024,1.292);
        transform(p,{rotX:sign*35.384,about:[x,3.115,-1.289+sign*.527]});
      }
    }
  } else if (cfg.index===3) {
    // Three saw teeth run in x; their original vertical end plates remain solid mint.
    for(let i=0;i<3;i++) {
      const x0=cx-W/2+i*2.4,x1=x0+2.4,z0=B,z1=-.245;
      roofQuad(M.roof,[[x0,2.8,z0],[x0,2.8,z1],[x1,3.55,z1],[x1,3.55,z0]]);
      roofQuad(M.roof,[[x0,2.75,z1],[x0,2.75,z0],[x1,3.50,z0],[x1,3.50,z1]]);
      box(M.glass,x1,3.175,(z0+z1)/2,.06,.75,z1-z0);
      for (const z of [z0+.035,z1-.035]) box(M.trim,x1,3.16,z,.06,.69,.045);
      for (let j=1;j<4;j++) {
        const x=x0+j*.56,y=2.8+(x-x0)*.3125;
        box(M.roof,x,y+.006,(z0+z1)/2,.018,.012,z1-z0-.025);
      }
    }
  } else {
    box(M.roof,cx,H+.08,-1.445,W+.18,.16,2.4);
    box(M.edge,cx,H-.014,-.255,W+.18,.052,.075);
    for(let i=0;i<Math.floor(W/.52);i++) box(M.roof,cx-W/2+.2+i*.52,H+.167,-1.445,.022,.014,2.34);
  }
  if (cfg.index===2) {
    // Preserve the tall rectangular refinery head-house and its round chimney.
    box(M.inner,-1.7993,3.6,-1.445,1.188,1.2,1.92);
    box(M.accent,-1.7993,3.405,-1.445,1.195,.21,1.927);
    cyl(M.roof,-1.7993,4.5,-1.445,.25,.6,{seg:12});
    cyl(M.edge,-1.7993,4.22,-1.445,.275,.04,{seg:12});
    box(M.dark,-1.7993,3.85,-.479, .63,.23,.015);
    for(let i=0;i<4;i++) box(M.steel,-2.035+i*.15,3.85,-.463,.025,.19,.02);
  }
  // Low industrial vents remain below the original roof maximum.
  if(cfg.index!==2) {
    const y=cfg.index===3?3.2:cfg.index===1?3.28:3.08;
    const vx=cx+W*.28;
    // Each roof has a different slope: short feet meet that slope beneath the vent.
    for(const dx of [-.19,.19]) for(const dz of [-.14,.14]) {
      const seat=cfg.index===3 ? 2.8+(vx+dx-(cx-W/2+4.8))*.3125 :
        cfg.index===1 ? 3.47-Math.abs(-1.83+dz+1.289)*(.75/1.056)+.03 : 3.08;
      if(y>seat) box(M.steel,vx+dx,(seat+y)/2,-1.83+dz,.045,y-seat,.045);
    }
    box(M.steel,vx,y+.085,-1.83,.5,.17,.4);
    for(let i=0;i<4;i++) box(M.edge,vx-.18+i*.12,y+.179,-1.83,.035,.018,.32);
  }
}

function entrance(row,cfg,M,s) {
  const x=row.entrance.x,front=row.d/2,z=front-.1;
  // Catalog approach markers are 75 mm outside the footprint; the door is on
  // that approach line at the exact footprint edge. The isolated portal stays open-sided.
  box(M.stone,x,.044,front-.275,1.5,.088,.55);
  box(M.trim,x,.83,z-.045,1.01,1.66,.08);
  box(M.edge,x,.83,z+.015,.85,1.48,.045);
  box(M.glass,x,.93,front-.017,.72,1.16,.026);
  box(M.accentDeep,x,.19,front-.017,.72,.28,.026);
  for(const sign of [-1,1]) box(M.trim,x+sign*.392,.83,front-.004,.055,1.48,.008);
  box(M.trim,x,.33,front-.004,.75,.055,.008);
  box(M.trim,x,1.545,front-.004,.79,.055,.008);
  box(M.brass,x+.24,.8,front-.006,.028,.2,.012);
  // A canopy connected to the portal head, with narrow candy-colour stripes.
  box(M.edge,x,1.73,front-.3,1.35,.1,.6);
  box(M.trim,x,1.663,z-.045,1.01,.055,.08);
  for(let i=0;i<7;i++) box(i%2?M.accent:M.trim,x-.6+i*.2,1.786,front-.3,.18,.012,.58);
  box(M.accentDeep,x+.15,1.97,front-.044,2.7,.3,.075);
  rect(M.sign,x+.15,1.97,front-.004,2.65,.278,'+z',[0,cfg.index/4,1,(cfg.index+1)/4]);
  // Short rods tie the over-wide sign fascia back to the original canopy.
  for(const sign of [-1,1]) box(M.edge,x+sign*.52,1.87,front-.08,.035,.28,.08);
  box(M.edge,x-.43,1.48,front-.09,.15,.2,.09);
  soft(M.light,x-.43,1.48,front-.034,.11,.12,.035,.01);
  const numberRow=cfg.index<2?5:6,half=cfg.index%2;
  box(M.accentDeep,x+.52,1.35,front-.086,.33,.17,.045);
  sticker(M,x+.52,1.35,front-.06,.3,.14,numberRow,half);
  sticker(M,x,1.34,front-.001,.3,.105,0,0);
  // The mailbox is carried by the portal, not by an invented front wall.
  box(M.accent,x+.52,.82,front-.102,.23,.28,.13);
  box(M.edge,x+.52,.87,front-.033,.14,.018,.012);
  box(M.steel,x+.52,.74,front-.032,.055,.035,.015);
}

function monitor(M,x,y,z,w=.6) {
  box(M.edge,x,y,z,w,.38,.065);
  box(M.glass,x,y,z+.039,w-.075,.29,.012);
  box(M.steel,x,y-.23,z,.05,.12,.05);
  box(M.steel,x,y-.298,z+.015,w*.5,.025,.19);
  for(let i=0;i<3;i++) box(i===0?M.light:M.white,x-w*.32+i*.13,y-.05,z+.048,.09,.02,.005);
}

function workBench(M,x,z,kind) {
  // Original inspection bench, screen and U-shaped side panels.
  box(M.roof,x,.062,z,2.325,.124,1.86);
  box(M.accent,x-1.1625,1.054,z,.124,1.86,1.86);
  box(M.wall,x,1.054,z-.93,2.325,1.86,.124);
  box(M.trim,x,1.18575,z,1.395,.1395,1.054);
  for(const sign of [-1,1]) box(M.edge,x+sign*.558,.558,z,.1085,1.116,.837);
  box(M.edge,x,1.61975,z-.279,1.1625,.6975,.124);
  box(M.glass,x,1.581,z-.186, .93,.465,.0388);
  // Buttons, keyboard, a clipboard and the original screen's substantial casing.
  for(let i=0;i<4;i++) box(i===0?M.light:M.accent,x-.36+i*.22,1.34,z-.157,.075,.04,.018);
  box(M.steel,x,1.27,z+.26,.62,.025,.22);
  for(let i=0;i<5;i++) box(M.edge,x-.24+i*.12,1.286,z+.26,.065,.005,.12);
  box(M.white,x+.45,1.268,z+.21,.26,.02,.35);
  box(M.accentDeep,x+.45,1.281,z+.31,.17,.008,.025);
  box(M.accent,x,1.045,z+.512,.82,.2,.048);
  sticker(M,x,1.02,z+.539,.7,.16,kind===0?1:4,0);
  box(M.steel,x,.42,z+.2,.75,.045,.5);
  for(let i=0;i<2;i++) box(M.accent,x-.21+i*.42,.62,z+.2,.32,.36,.36);
}

function refrigeration(M) {
  const x=3.069,z=.43;
  box(M.trim,x,.062,z,2.79,.124,2.17);
  box(M.roof,x,2.945,z,2.79,.31,2.17);
  for(const side of [-1,1]) box(M.glass,x+side*1.3175,1.4415,z,.093,2.635,2.17);
  for(const dx of [-.62,.62]) {
    box(M.trim,x+dx,3.2395,z,.93,.279,1.0074);
    for(let i=0;i<5;i++) box(M.edge,x+dx-.32+i*.16,3.228,z+.509,.07,.13,.012);
  }
  box(M.accentDeep,x,2.955,1.524,2.46,.16,.023);
  sticker(M,x,2.955,1.539,2.22,.135,1);
  box(M.trim,x,1.18575,z,1.55,.1395,1.054);
  for(const side of [-1,1]) box(M.edge,x+side*.62,.558,z,.1085,1.116,.837);
  box(M.edge,x,1.736, .0425,1.085,.93,.093);
  for(const dx of [-.465,0,.465]) {
    cyl(M.glass,x+dx,1.457,.43,.1395,.372,{seg:10});
    cyl(M.trim,x+dx,1.65,.43,.145,.025,{seg:10});
    box(M.white,x+dx,1.46,.568,.17,.13,.009);
  }
  for(let i=0;i<3;i++) {
    box(M.steel,2.02, .48+i*.63,.52,.08,.045,1.55);
    for(let j=0;j<2;j++) box(i===1?M.accent:M.white,2.18,.67+i*.63,.1+j*.72,.27,.33,.5);
  }
  box(M.steel,4.23,1.42,.49,.04,2.48,.08);
  for(const y of [.44,2.5]) box(M.accentDeep,4.23,y,.49,.09,.08,.13);
}

function tank(M,x,z,r,height) {
  // The tank radii, heights and 62 mm band thickness match the original vessels.
  const base=.186;
  cyl(M.stone,x,base/2,z,r+.124,base,{seg:16});
  cyl(M.trim,x,base+height/2,z,r,height,{seg:16});
  const bands=height>2?[.6975,1.705]:[.6975];
  for(const y of bands) cyl(M.roof,x,y,z,r+.0279,.062,{seg:16,inner:r});
  cyl(M.roof,x,base+height+.05425,z,r*.92,.1085,{seg:16});
  // Inspection hatch, inlet, sample tap and a front-mounted level gauge.
  cyl(M.steel,x,base+height+.12,z,r*.25,.08,{seg:10});
  const front=z+r+.038;
  box(M.edge,x+r*.46,base+height*.56,front-.1,.075,height*.58,.055);
  box(M.glass,x+r*.46,base+height*.56,front-.067,.035,height*.52,.016);
  for(let i=0;i<3;i++) box(M.white,x+r*.46,base+height*(.34+i*.19),front-.056,.08,.017,.008);
  sticker(M,x,base+height*.67,z+r+.006,Math.min(.58,r),.18,0,1);
  tube(M.steel,[x,.43,z+r-.02],[x,.43,z+r+.16],.035);
  cyl(M.accentDeep,x,.43,z+r+.175,.09,.025,{axis:'z',seg:8});
  box(M.brass,x,.43,z+r+.191,.13,.024,.014);
}

function processTanks(cfg,M) {
  const sugar=cfg.index===2,x=sugar?-2.0801:-2.1747,z=sugar?.0425:.02;
  tank(M,x,z,1.023,2.325);
  tank(M,sugar?-.7626:-.8572,sugar?.5075:.485,.465,1.55);
  // Rear risers, joined bends, and a short feed link leave both vessels readable.
  const px=x+.65,pz=z-.72;
  tube(M.steel,[px,2.62,pz],[px,2.79,pz],.04);
  tube(M.steel,[px,2.79,pz],[px+.75,2.79,pz],.04);
  tube(M.steel,[px+.75,2.79,pz],[px+.75,1.84,pz],.04);
  if(!sugar) {
    // A compact screw press occupies the original empty right side of the room.
    const cx=1.46,cz=-.12;
    box(M.edge,cx,.35,cz,1.36,.42,.72);
    for(const sign of [-1,1]) box(M.steel,cx+sign*.5,.18,cz,.1,.36,.6);
    cyl(M.accentDeep,cx,.83,cz,.24,1.35,{axis:'x',seg:12});
    cyl(M.steel,cx+.79,.83,cz,.3,.22,{axis:'x',seg:12});
    cyl(M.accent,cx-.3,1.34,cz,.37,.53,{seg:10});
    cyl(M.brass,cx-.3,1.61,cz,.39,.04,{seg:10});
    box(M.dark,cx-.3,1.635,cz,.45,.015,.36);
    tube(M.steel,[cx+.28,.8,cz+.18],[cx+.28,.8,cz+.51],.04);
    cyl(M.trim,cx+.28,.34,cz+.55,.23,.43,{seg:10});
    box(M.glass,cx+.28,.39,cz+.78,.16,.2,.014);
    monitor(M,cx+.54,1.43,cz-.33,.44);
    box(M.steel,cx+.54,1.01,cz-.33,.05,.55,.05);
    sticker(M,cx,.42,cz+.367,.88,.14,2,0);
  }
}

function sugarBasin(M) {
  const x=1.7701,z=.43;
  box(M.stone,x,.1085,z,2.914,.217,2.294);
  box(M.liquid,x,.248,z,2.635,.062,2.015);
  for(const side of [-1,1]) {
    box(M.trim,x+side*1.3175,.48825,z,.186,.5425,2.015);
    box(M.trim,x,.48825,z+side*1.0075,2.635,.5425,.186);
  }
  box(M.roof,x,.9145,z,2.79,.124,.2635);
  for(const side of [-1,1]) box(M.steel,x+side*1.24,.805,z,.06,.155,.12);
  // Refined crystallising paddles hang from the original crossbar into the tray.
  for(const dx of [-.72,0,.72]) {
    tube(M.steel,[x+dx,.85,z],[x+dx,.35,z],.018);
    box(M.white,x+dx,.345,z,.32,.025,.3);
    box(M.accent,x+dx,.29,z+.47,.3,.03,.28);
  }
  sticker(M,x,.5,1.538,.88,.17,3,0);
}

function starchLine(M) {
  const x=.83,z=.18;
  // Small drying conveyor, feed bags and scale supplement the original control desk.
  box(M.steel,x,.69,z,2.48,.18,.76);
  box(M.edge,x,.795,z,2.35,.035,.64);
  for(const sign of [-1,1]) box(M.edge,x+sign*.99,.36,z,.09,.72,.62);
  for(let i=0;i<8;i++) box(M.steel,x-1.04+i*.3,.822,z,.05,.02,.59);
  box(M.accent,x-.72,1.15,z,.6,.64,.55);
  box(M.brass,x-.72,1.485,z,.67,.04,.62);
  box(M.edge,x-.72,1.2,z+.286,.35,.27,.025);
  cyl(M.trim,x-.79,1.22,z+.309,.075,.018,{axis:'z',seg:10});
  box(M.edge,x-.79,1.235,z+.322,.012,.065,.008);
  for(const y of [1.13,1.22]) box(M.light,x-.6,y,z+.309,.045,.035,.018);
  for(let i=0;i<3;i++) {
    soft(M.trim,x+.15+i*.52,.98,z,.37,.3,.4,.045);
    box(M.accentDeep,x+.15+i*.52,1.139,z,.28,.012,.05);
  }
  sticker(M,x,.688,z+.388,.94,.14,4,0);
  box(M.wood,2.84,.2,-.22,.8,.15,.82);
  for(const dz of [-.22,.2]) soft(M.trim,2.84,.44,dz,.64,.34,.34,.05);
  soft(M.trim,2.84,.78,-.015,.6,.32,.37,.05);
  box(M.accent,2.84,.79,.18,.3,.13,.016);
}

function acAndDrain(cfg,M,s) {
  const {cx,W,B,H}=s,x=cx+W/2-.3;
  tube(M.edge,[x,.17,B-.045],[x,H-.17,B-.045],.032);
  for(const y of [.5,H-.38]) box(M.steel,x,y,B-.02,.105,.035,.06);
  // Rear gutter and its outlet fit inside the depth set by the window sills.
  box(M.edge,cx,H-.1,B-.052,W-.25,.09,.08);
  const ax=cx+W*.3,az=B-.09,ay=.83;
  box(M.steel,ax,ay,az,.85,.48,.16);
  cyl(M.edge,ax-.17,ay,az-.089,.18,.018,{axis:'z',seg:12});
  cyl(M.steel,ax-.17,ay,az-.102,.135,.012,{axis:'z',seg:12});
  for(const angle of [0,60,120]) {
    const p=box(M.edge,ax-.17,ay,az-.112,.29,.018,.01);
    transform(p,{rotZ:angle,about:[ax-.17,ay,az-.112]});
  }
  for(let i=0;i<4;i++) box(M.edge,ax+.22,ay-.14+i*.09,az-.09,.18,.016,.012);
  for(const dx of [-.29,.29]) box(M.edge,ax+dx,ay-.28,az,.055,.08,.22);
  tube(M.steel,[ax+.43,ay-.12,az],[ax+.53,ay-.12,az],.018);
  tube(M.steel,[ax+.53,ay-.12,az],[ax+.53,.28,az],.018);
}

function plant(M,x,z,scale=1) {
  cyl(M.pot,x,.15*scale,z,.17*scale,.3*scale,{seg:8});
  cyl(M.stone,x,.29*scale,z,.185*scale,.045*scale,{seg:8});
  for(let i=0;i<3;i++) {
    const angle=i*Math.PI*2/3;
    const xx=x+Math.cos(angle)*.07*scale,zz=z+Math.sin(angle)*.07*scale;
    cyl(i===1?M.leafDeep:M.leaf,xx,.49*scale,zz,.13*scale,(.28+i*.04)*scale,{seg:6});
  }
}

function street(cfg,M,s,row) {
  const F=s.F,x=s.cx+(cfg.index===0?.2:1.03);
  // Slatted bench just inside the cut-away threshold, on its own legs.
  const z=F-.34;
  for(const sign of [-1,1]) {
    box(M.edge,x+sign*.5,.303,z,.07,.36,.39);
    box(M.edge,x+sign*.5,.61,z-.19,.06,.62,.06);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.5,z-.15+i*.14,1.3,.065,.115);
  for(let i=0;i<2;i++) box(M.wood,x,.73+i*.14,z-.2,1.3,.1,.045);
  plant(M,row.entrance.x-.79,F+.2,.8);
  const bx=s.cx+s.W/2-.46,bz=F-.46;
  for(let i=0;i<2;i++) {
    const xx=bx-.42*i;
    soft(i?M.accent:M.steel,xx,.403,bz,.32,.56,.36,.025);
    box(M.edge,xx,.696,bz,.34,.035,.38);
    box(M.dark,xx,.721,bz,.15,.014,.17);
    sticker(M,xx,.443,bz+.187,.24,.1,7,i);
  }
  // Light fixtures attach to the rear wall; none hang in unsupported space.
  for(const lx of [s.cx-s.W*.2,s.cx+s.W*.2]) {
    box(M.edge,lx,s.H-.39,s.B+.2,.1,.15,.16);
    box(M.steel,lx,s.H-.44,s.B+.32,.68,.06,.2);
    box(M.light,lx,s.H-.476,s.B+.32,.59,.012,.16);
  }
}

export async function makeFactory(row,kind) {
  const cfg=CONFIG[kind];
  if(!cfg) throw new Error(`Unknown bld035 factory ${kind}`);
  const {M,materials}=palette(cfg),s=shell(row,cfg,M);
  roofs(row,cfg,M,s);
  entrance(row,cfg,M,s);
  if(kind==='frozen') {
    workBench(M,-3.348,.0425,0);
    refrigeration(M);
  } else if(kind==='starch') {
    workBench(M,-2.54195,.0425,3);
    starchLine(M);
  } else {
    processTanks(cfg,M);
    if(kind==='sugar') sugarBasin(M);
  }
  acAndDrain(cfg,M,s);
  street(cfg,M,s,row);
  // Align the extremal source dimensions exactly, without scaling any frames or equipment.
  // Source measurements are rounded to 0.1 mm; the catalog retains additional decimals.
  const parts=allParts();
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(const [axis,half] of [[0,row.w/2],[2,row.d/2]]) {
        if(Math.abs(Math.abs(p.positions[i+axis])-half)<.00012) p.positions[i+axis]=Math.sign(p.positions[i+axis])*half;
      }
    }
    if(!p.decal) bound(p);
  }
  return {materials,textures:await factoryTextures(),bake:{strength:.15}};
}
