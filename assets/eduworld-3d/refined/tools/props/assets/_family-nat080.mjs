// Five white-flowering Korean trees, each with basic, spreading and split-trunk forms.
// All leaves and petals are closed geometry. Three identical opaque textures are reused.
import { texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { add, mul, norm, ellipsoid, branch, leaf, flower, bell, fit } from './_family-nat080-mesh.mjs';

const mix = (a, b, t) => a.map((v, k) => v*(1-t)+b[k]*t);
const rgb = a => [...a.map(v => v/255), 1];
const green = (r, g, b) => PALETTE.sage.map((v, k) => v*[r, g, b][k]);
const SPECIES = [
  { key: 'chionanthus-retusus', ko: '이팝나무', green: green(.43, .68, .33), rings: 9, leaf: .075, broad: .42, ry: .165, canopy: .69 },
  { key: 'cornus-kousa', ko: '산딸나무', green: green(.40, .64, .33), rings: 8, leaf: .073, broad: .58, ry: .095, canopy: .64 },
  { key: 'styrax-japonicus', ko: '때죽나무', green: green(.34, .62, .31), rings: 9, leaf: .060, broad: .44, ry: .18, canopy: .69 },
  { key: 'styrax-obassia', ko: '쪽동백나무', green: green(.48, .66, .29), rings: 8, leaf: .105, broad: .78, ry: .19, canopy: .70 },
  { key: 'stewartia-koreana', ko: '노각나무', green: green(.36, .59, .32), rings: 9, leaf: .067, broad: .48, ry: .19, canopy: .69 },
];
function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6d2b79f5; let t = state; t = Math.imul(t ^ t>>>15, t|1); t ^= t+Math.imul(t^t>>>7, t|61); return ((t^t>>>14)>>>0)/4294967296; };
}
let sharedTextures;
async function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const grain = Math.sin((u+.016*Math.sin(v*25))*Math.PI*38);
      const furrow = grain > .91 ? .83 : 1;
      return mix(WOODS.walnut.base, WOODS.oak.base, .45).map(c => c*furrow*(.96+.08*fbm(u, v, 8, 80)));
    }),
    texture(128, (u, v) => {
      const mid = Math.abs(u-.5), side = Math.abs(((v+mid*.65)*7)%1-.5);
      const vein = mid < .012 ? 1.08 : side < .025 && mid < .45 ? 1.035 : 1;
      return PALETTE.white.map(c => c*(.925+.035*fbm(u, v, 6, 81))*vein);
    }),
    texture(128, (u, v) => {
      const dot = Math.sin(u*39)*Math.sin(v*43) > .91;
      return mix(PALETTE.ivory, PALETTE.white, .73).map(c => c*(dot ? .93 : .98+.02*fbm(u, v, 6, 82)));
    }),
  ]);
}

export default async function make(row) {
  const s = SPECIES.find(s => row.short.includes(s.key) || row.name.includes(s.ko));
  if (!s) throw new Error(`nat080: unknown species ${row.name}`);
  const form = /갈라진|비대칭/.test(row.name) ? 2 : /넓어진|성장/.test(row.name) ? 1 : 0;
  const rand = random(`${s.key}/${form}`), rr = (a, b) => a+(b-a)*rand();
  const { w: W, d: D, h: H } = row, S = Math.min(W, D);
  const xyz = (x, y, z) => [x*W, y*H, z*D];
  const BARK = 0, DEEP = 1, GREEN = 2, LIGHT = 3, WHITE = 4, GOLD = 5, PATCH = 6;
  const materials = [
    { name: 'Warm finely furrowed bark', texture: 0 },
    { name: `${s.ko} shaded green`, texture: 1, color: rgb(mul(s.green, .81)) },
    { name: `${s.ko} living green`, texture: 1, color: rgb(s.green) },
    { name: `${s.ko} fresh green`, texture: 1, color: rgb(mix(s.green, PALETTE.sage, .19)) },
    { name: 'Ivory white petals with faint pollen dots', texture: 2 },
    { name: 'Butter yellow stamens', color: rgb(mix(PALETTE.butter, PALETTE.brass, .38)) },
    { name: 'Warm peeling bark', texture: 0, color: rgb(s.key === 'stewartia-koreana' ? PALETTE.peach : PALETTE.sand) },
  ];

  const split = form === 2, spread = form === 1;
  const lean = split ? -.065 : rr(-.022, .022), yaw = rr(-.25, .25);
  const root = xyz(0, .025, 0), fork = xyz(lean, split ? .29 : s.key === 'cornus-kousa' ? .32 : .43, -.012);
  branch(BARK, xyz(0, .004, 0), xyz(lean*.45, .22, -.006), H*.042, H*.030, 9);
  branch(BARK, xyz(lean*.45, .22, -.006), fork, H*.030, H*.023, 8);
  for (let i = 0; i < 6; i++) {
    const a = i*Math.PI/3+yaw+rr(-.13, .13);
    branch(BARK, add(root, [Math.cos(a)*H*.013, H*.015, Math.sin(a)*H*.013]),
      [Math.cos(a)*H*rr(.076, .10), H*.005, Math.sin(a)*H*rr(.076, .10)], H*.025, H*.006, 6);
  }
  const leaders = split ? [xyz(-.17, .68, .025), xyz(.18, .72, -.035)] : [xyz(lean*.5, .78, -.025)];
  for (const end of leaders) branch(BARK, fork, end, H*(split ? .023 : .025), H*.007, 8);
  // A small branch collar / healed knot and contrasting bark patches.
  ellipsoid(PATCH, xyz(lean*.40+.021, .26, .029), [H*.014, H*.029, H*.009], { seg: 7, lat: 4 });
  if (s.key === 'stewartia-koreana') for (let i = 0; i < 9; i++) {
    const a = i*2.39996, y = .12+i*.039;
    ellipsoid(i%3 === 0 ? BARK : PATCH, xyz(lean*y/.43+Math.cos(a)*.020, y, Math.sin(a)*.026),
      [H*.014, H*rr(.026, .044), H*.012], { seg: 6, lat: 4 });
  }

  const clumps = [], dogwood = s.key === 'cornus-kousa', fringe = s.key === 'chionanthus-retusus';
  const count = s.rings + (spread ? 2 : 0);
  // Offset outer branch whorls retain gaps and a natural, species-seeded outline.
  for (let i = 0; i < count; i++) {
    const a = i/count*Math.PI*2+yaw+rr(-.13, .13), radius = rr(.295, .335);
    const asym = split ? (Math.cos(a) > 0 ? .95 : 1.08) : 1;
    const c = xyz(Math.cos(a)*radius*asym+(split ? .012 : 0),
      s.canopy+rr(-.065, .065)+(dogwood ? (i%3-1)*.16 : 0)+(split ? Math.cos(a)*.065 : 0), Math.sin(a)*radius);
    const r = [W*rr(.16, .19), H*s.ry*rr(.86, 1.1), D*rr(.15, .18)];
    if (dogwood) { r[0] *= 1.08; r[2] *= 1.08; }
    clumps.push({ c, r, a, outer: true });
  }
  const innerCount = dogwood ? 4 : 6;
  for (let i = 0; i < innerCount; i++) {
    const a = i/innerCount*Math.PI*2+yaw+.6;
    clumps.push({ c: xyz(Math.cos(a)*.15, s.canopy+.09+rr(-.025, .06), Math.sin(a)*.14),
      r: [W*rr(.15, .18), H*s.ry*(dogwood ? 1.05 : 1.02), D*rr(.15, .18)], a, outer: false });
  }
  for (let i = 0; i < clumps.length; i++) {
    const q = clumps[i], { c, r, a } = q;
    const origin = split ? leaders[c[0] > 0 ? 1 : 0] : fork;
    const bend = add(mul(origin, .42), mul(c, .58)); bend[1] -= H*.04;
    branch(BARK, origin, bend, H*.014, H*.007, 6);
    branch(BARK, bend, add(c, [0, -r[1]*.1, 0]), H*.007, H*.0025, 5);
    ellipsoid(i%4 === 0 ? LIGHT : i%4 === 1 ? DEEP : GREEN, c, r, { seg: 10, lat: 6, lobes: .055, phase: a*2 });
    // Each crown mass has multiple small leaf silhouettes, not only a smooth blob.
    const leafCount = s.key === 'styrax-obassia' ? 5 : 4;
    for (let j = 0; j < leafCount; j++) {
      const phi = a+j*2.39996+rr(-.2, .2), elev = rr(.1, .75), out = norm([Math.cos(phi), elev, Math.sin(phi)]);
      const p = add(c, [out[0]*r[0]*1.04, out[1]*r[1]*1.10, out[2]*r[2]*1.04]);
      const len = S*s.leaf*rr(.82, 1.12);
      leaf(j%3 === 0 ? LIGHT : GREEN, p, len, len*s.broad, norm([out[0]*.6, 1, out[2]*.6]), phi, s.broad > .7);
    }
    if (fringe) {
      // White fringe panicles occupy the crown's full volume while green leaves remain visible.
      for (let j = 0; j < 2; j++) {
        const p = add(c, [Math.cos(a+j*1.8)*r[0]*.38, r[1]*(j ? .62 : .25), Math.sin(a+j*1.8)*r[2]*.38]);
        ellipsoid(WHITE, p, [r[0]*.75, r[1]*(j ? .78 : .98), r[2]*.73], { seg: 9, lat: 5, lobes: .09, phase: a+j });
        // Slender, rice-like four-petal florets sit ON the panicle skin.
        for (let k = 0; k < 3; k++) {
          const phi = a+j*.9+k*2.1, out = norm([Math.cos(phi), k === 0 ? 1.7 : .35, Math.sin(phi)]);
          const at = add(p, [out[0]*r[0]*.78, out[1]*r[1]*(j ? .81 : 1.01), out[2]*r[2]*.76]);
          flower(WHITE, null, at, S*.029*rr(.88, 1.10), out, 4, phi, .44);
        }
      }
    } else if (dogwood || s.key === 'stewartia-koreana') {
      const total = dogwood ? 3 : 2;
      for (let j = 0; j < total; j++) {
        const phi = a+j*2.3+.3, top = j === 0;
        const out = norm([Math.cos(phi), top ? 1.2 : .5, Math.sin(phi)]);
        const p = add(c, [out[0]*r[0]*.97, out[1]*r[1]*1.03, out[2]*r[2]*.97]);
        flower(WHITE, GOLD, p, S*(dogwood ? .043 : .036)*rr(.88, 1.08), out, dogwood ? 4 : 5, phi,
          dogwood ? .30 : .14);
      }
    } else {
      // Japonicus: short pendant pairs; obassia: longer, visibly separate flower racemes.
      const obassia = s.key === 'styrax-obassia', flowers = obassia ? 4 : 3;
      const p = add(c, [Math.cos(a)*r[0]*1.04, r[1]*.62, Math.sin(a)*r[2]*1.04]);
      const length = H*(obassia ? .18 : .105), end = add(p, [Math.cos(a)*S*.022, -length, Math.sin(a)*S*.022]);
      branch(GREEN, p, end, H*.0027, H*.001, 4);
      for (let j = 0; j < flowers; j++) {
        const t = .22+j*.74/(flowers-1), side = j%2 ? 1 : -1;
        const at = add(p, [Math.cos(a)*S*.022*t+Math.cos(a+.8)*S*.012*side, -length*t, Math.sin(a)*S*.022*t+Math.sin(a+.8)*S*.012*side]);
        bell(WHITE, GOLD, at, S*(obassia ? .020 : .023)*rr(.88, 1.05), [Math.cos(a)*.25, -1, Math.sin(a)*.25], a+j);
      }
    }
  }
  fit(row);
  return { materials, textures: await textures(), bake: { rays: 24, far: .22, strength: .28 } };
}
