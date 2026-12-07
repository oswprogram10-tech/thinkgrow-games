// Six forest/meadow ungulates. All main shapes and all main colours come from
// that particular animal's source GLB; no species borrows a sibling's palette.
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, bounds } from './_bundle-prp241-source.mjs';
import { add, sub, mul, cross, unit, normals, refineComponent, ellipsoid, stroke, surface, fitCatalog } from './_bundle-prp241-geometry.mjs';

const MEMBERS = new Set(['water-deer', 'roe-deer', 'bison', 'wild-boar', 'moose', 'deer'].map((s) => `a160-${s}-001-v1`));
let sharedTextures;

async function textures() {
  // Neutral microtextures multiply the exact source colours. The same two images
  // are reused by every member; no baked labels or unnatural markings on wildlife.
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/>${Array.from({ length: 90 }, (_, i) => {
      const x = (i * 43 + 7) % 128, y = (i * 61 + 11) % 128;
      return `<path d="M${x} ${y}q-1 3 1 7" fill="none" stroke="#eeeeee" stroke-opacity=".42" stroke-width=".6"/>`;
    }).join('')}</svg>`, 128, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="128"><rect width="64" height="128" fill="white"/>${Array.from({ length: 28 }, (_, i) => `<path d="M${(i * 19) % 64} 0q2 32 0 64t0 64" stroke="#f1f1f1" stroke-width=".55" fill="none"/>`).join('')}</svg>`, 64, 128),
  ]);
  return sharedTextures;
}

function faceDetails(source, parts, materials) {
  const head = parts[18], muzzle = parts[19], scale = source.components[18].box.size[0];
  // Two slim upper eyelids follow each source eye. Original pupils and their
  // tiny warm glints retain their own bounds and their original side placement.
  for (const side of ['left', 'right']) {
    const anchor = source.anchors[`eye.${side}`], normal = anchor.extras.normal;
    const eye = source.components.find((c) => c.material === 2 && c.base[0] < .2 && Math.sign(c.box.center[0]) === Math.sign(anchor.translation[0]));
    const center = eye.box.center, r = Math.max(...eye.box.size) * .49;
    const u = unit(cross([0, 1, 0], normal)), v = unit(cross(normal, u));
    const path = Array.from({ length: 6 }, (_, i) => {
      const a = .12 + (Math.PI - .24) * i / 5;
      return add(add(add(center, mul(normal, r * .22)), mul(u, r * Math.cos(a))), mul(v, r * Math.sin(a)));
    });
    stroke(materials.coat, path, r * .105, 5);
  }
  // A shallow curved lip seam connects the source's paired mouth corners. Its
  // centre lies on the refined muzzle surface, so it cannot float in front.
  const b = muzzle.box, lip = [];
  for (let i = 0; i < 9; i++) {
    const t = (i / 8 - .5) * 1.2, x = b.center[0] + b.size[0] * t * .52;
    const y = b.center[1] - b.size[1] * (.22 - .09 * t * t);
    const hit = surface(muzzle, [x, y, b.max[2] + .01], [0, 0, -1], .0003);
    if (hit) lip.push(hit.point);
  }
  if (lip.length > 2) stroke(materials.coatCrease, lip, scale * .0021, 5);
  // Raised short fur over the cheek follows the actual head rather than a
  // spherical guess, and stays in the same coat colour as the original.
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) {
    const path = [];
    for (let i = 0; i < 4; i++) {
      const y = head.box.center[1] - head.box.size[1] * (.1 + j * .13) - i * scale * .018;
      const z = head.box.center[2] + head.box.size[2] * (.10 - i * .032);
      const hit = surface(head, [s * (head.box.max[0] + .02), y, z], [-s, 0, 0], -.0004);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(materials.coat, path, scale * .004, 5);
  }
}

function sculptHooves(parts) {
  for (const id of [3, 7, 11, 15]) {
    const part = parts[id], b = part.box;
    for (let i = 0; i < part.positions.length; i += 3) {
      const x = Math.abs(part.positions[i] - b.center[0]) / (b.size[0] * .18);
      const front = Math.max(0, (part.positions[i + 2] - b.center[2]) / b.size[2]);
      part.positions[i + 2] -= Math.max(0, 1 - x) ** 2 * front * b.size[2] * .16;
    }
    const got = bounds(part.positions);
    part.positions = part.positions.map((v, i) => { const k = i % 3; return b.min[k] + (v - got.min[k]) * b.size[k] / got.size[k]; });
    part.normals = normals(part.positions, part.indices); part.box = bounds(part.positions);
  }
}

function hoofDetails(parts, m) {
  for (const id of [3, 7, 11, 15]) {
    const hoof = parts[id], b = hoof.box, path = [];
    for (let i = 0; i < 7; i++) {
      const a = -.18 + i * .23;
      const origin = [b.center[0], b.center[1] + Math.sin(a) * b.size[1], b.center[2] + Math.cos(a) * b.size[2]];
      const hit = surface(hoof, origin, sub(b.center, origin), .0001);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.hoofCrease, path, b.size[0] * .018, 5);
    // The coronary band is rounded keratin, with the same charcoal as the hoof.
    const band = [];
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2, origin = [b.center[0] + Math.cos(a) * b.size[0], b.center[1] + b.size[1] * .31, b.center[2] + Math.sin(a) * b.size[2]];
      const hit = surface(hoof, origin, [b.center[0] - origin[0], 0, b.center[2] - origin[2]], -.0002);
      if (hit) band.push(hit.point);
    }
    if (band.length > 5) stroke(m.hoof, band, b.size[0] * .008, 4, false);
    // Paired rear dewclaws meet the original lower leg, above the main hoof.
    const leg = parts[id - 1], y = b.max[1] + b.size[1] * .26;
    for (const s of [-1, 1]) {
      const origin = [b.center[0] + s * b.size[0] * .12, y, b.min[2] - .01];
      const hit = surface(leg, origin, [0, 0, 1], -.0005);
      if (hit) ellipsoid(m.hoof, hit.point, [b.size[0] * .052, b.size[1] * .12, b.size[2] * .035], 6, 4);
    }
  }
}

function coatDetails(parts, m) {
  // Short directional locks on chest, haunch and neck. All are sampled from the
  // source-derived smooth surface, embedded halfway, and retain the coat colour.
  for (const [id, marks] of [[0, 5], [17, 3]]) {
    const part = parts[id], b = part.box;
    for (const side of [-1, 1]) for (let j = 0; j < marks; j++) {
      const path = [];
      for (let i = 0; i < 4; i++) {
        const z = b.center[2] + b.size[2] * ((j / Math.max(1, marks - 1) - .5) * .63 - i * .025);
        const y = b.center[1] + b.size[1] * (.16 - (j % 2) * .16 - i * .037);
        const hit = surface(part, [side * (b.max[0] + .03), y, z], [-side, 0, 0], -.0005);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(m.coatCrease, path, b.size[0] * (id === 17 ? .009 : .006), 4);
    }
  }
  // The standing support axes stay unchanged; slender tendon ridges follow the
  // original lower legs rather than thickening them with extra joint spheres.
  for (const id of [2, 6, 10, 14]) {
    const part = parts[id], b = part.box, side = Math.sign(b.center[0]), path = [];
    for (let i = 0; i < 4; i++) {
      const y = b.min[1] + b.size[1] * (.16 + i * .045), z = b.center[2] + b.size[2] * .05;
      const hit = surface(part, [b.center[0] + side * b.size[0], y, z], [-side, 0, 0], -.0003);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.coat, path, b.size[0] * .012, 4);
  }
}

function earDetails(source, parts, m) {
  for (const side of [-1, 1]) {
    const ear = source.components.find((c) => [25, 27].includes(c.index) && c.positions.length === 18 && Math.sign(c.box.center[0]) === side);
    if (!ear) continue; // Bison ears keep their original all-brown colour.
    const part = parts[ear.index], b = part.box, path = [];
    for (let i = 0; i < 6; i++) {
      const y = b.min[1] + b.size[1] * (.17 + i * .12), x = b.center[0] + side * b.size[0] * (i / 5 - .5) * .10;
      const hit = surface(part, [x, y, b.max[2] + .01], [0, 0, -1], -.00015);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.ear, path, Math.min(b.size[0] * .015, b.size[2] * .18), 4);
    for (const branch of [-1, 1]) {
      const fold = [];
      for (let i = 0; i < 4; i++) {
        const x = b.center[0] + branch * b.size[0] * i * .055, y = b.center[1] + b.size[1] * (i * .04 - .13);
        const hit = surface(part, [x, y, b.max[2] + .01], [0, 0, -1], -.0001);
        if (hit) fold.push(hit.point);
      }
      if (fold.length > 2) stroke(m.ear, fold, Math.min(b.size[0] * .012, b.size[2] * .17), 4);
    }
  }
}

function signatureFur(parts, m, species) {
  if (species === 'bison') {
    const hump = parts[30], b = hump.box;
    // Short combed locks are carved into the existing hump, including its rear
    // face. They preserve the source's unusually rearward hump and its outline.
    for (const side of [-1, 1]) for (let j = 0; j < 6; j++) {
      const path = [];
      for (let i = 0; i < 5; i++) {
        const y = b.center[1] + b.size[1] * (.26 - j % 2 * .19 - i * .026);
        const z = b.center[2] + b.size[2] * ((j / 5 - .5) * .68 - i * .014);
        const hit = surface(hump, [side * (b.max[0] + .03), y, z], [-side, 0, 0], -.0012);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(m.coatCrease, path, b.size[0] * .0045, 4);
    }
  } else if (species === 'wild-boar') {
    const mane = parts[32], b = mane.box;
    // Individual bristle channels follow the original charcoal dorsal crest.
    for (let j = 0; j < 8; j++) {
      const path = [];
      for (let i = 0; i < 4; i++) {
        const x = b.center[0] + b.size[0] * (j % 2 ? .14 : -.14);
        const z = b.center[2] + b.size[2] * ((j / 7 - .5) * .70 - i * .013);
        const hit = surface(mane, [x, b.max[1] + .03, z], [0, -1, 0], -.0003);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(m.hoofCrease, path, b.size[0] * .018, 4);
    }
  }
}

function hornDetails(source, parts, m, species) {
  const roots = species === 'water-deer' ? [28, 29] : species === 'wild-boar' ? [30, 31] : species === 'bison' ? [28, 29] : species === 'moose' ? [29, 34] : [29, 33];
  for (const id of roots) {
    const part = parts[id], b = part.box;
    for (const t of [.13, .21]) {
      const y = b.min[1] + b.size[1] * t;
      const candidates = Array.from({ length: part.positions.length / 3 }, (_, i) => part.positions.slice(i * 3, i * 3 + 3)).sort((a, c) => Math.abs(a[1] - y) - Math.abs(c[1] - y)).slice(0, 8);
      const center = candidates.reduce((a, p) => add(a, mul(p, 1 / candidates.length)), [0, 0, 0]); center[1] = y;
      const ring = [];
      for (let i = 0; i <= 8; i++) {
        const a = i / 8 * Math.PI * 2, direction = [Math.cos(a), 0, Math.sin(a)], origin = add(center, mul(direction, Math.max(...b.size)));
        const hit = surface(part, origin, mul(direction, -1), -.0002);
        if (hit) ring.push(hit.point);
      }
      if (ring.length > 5) stroke(m.boneCrease, ring, Math.min(b.size[0], b.size[2]) * .009, 4, false);
    }
  }
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error('Not a prp241 asset: ' + row.short);
  const source = readOriginal(row.short), materials = [], byColor = new Map();
  const materialFor = (component) => {
    const key = component.base.join(',');
    if (!byColor.has(key)) {
      const coat = key === source.components[0].base.join(','), eye = component.material === 2;
      byColor.set(key, materials.length);
      materials.push({ name: `${row.short} source ${coat ? 'coat' : eye ? 'eye' : 'detail'} ${key}`, color: [...component.base, 1], ...(!eye ? { texture: coat || component.positions.length === 18 ? 0 : 1 } : {}) });
    }
    return byColor.get(key);
  };
  const parts = [];
  const species = row.short.slice(5, -7);
  for (const c of source.components) {
    let passes = [0, 1, 5, 9, 13, 17, 18, 19].includes(c.index) ? 1 : 0;
    if (c.positions.length === 18) passes = 2; // original pointed ears and inner ear leaf
    if (row.short.includes('bison') && c.index === 30) passes = 1; // original rear shoulder hump
    if (row.short.includes('moose') && [33, 38].includes(c.index)) passes = 2; // soften the existing antler palms
    const smoothing = row.short.includes('moose') && [33, 38].includes(c.index) ? .18 : 1;
    parts.push(refineComponent(c, materialFor(c), passes, smoothing));
  }
  const coat = materialFor(source.components[0]), hoof = materialFor(source.components[3]);
  const coatCrease = materials.push({ name: 'Fine creases in original coat', color: [...source.components[0].base.map((v) => v * .88), 1], texture: 0 }) - 1;
  const hoofCrease = materials.push({ name: 'Cloven hoof cleft', color: [...source.components[3].base.map((v) => v * .65), 1], texture: 1 }) - 1;
  const earComponent = source.components.find((c) => c.index === 25 && c.positions.length === 18);
  const boneComponent = source.components.find((c) => c.base[0] > .7 && c.base[1] > .7 && c.material !== 2);
  const boneCrease = materials.push({ name: 'Original ivory keratin growth lines', color: [...boneComponent.base.map((v) => v * .91), 1], texture: 1 }) - 1;
  const m = { coat, hoof, coatCrease, hoofCrease, ear: earComponent ? materialFor(earComponent) : coat, boneCrease };
  sculptHooves(parts);
  faceDetails(source, parts, m);
  hoofDetails(parts, m);
  coatDetails(parts, m);
  earDetails(source, parts, m);
  hornDetails(source, parts, m, species);
  signatureFur(parts, m, species);

  const scale = fitCatalog(row);
  if (scale.some((v) => Math.abs(v - 1) > .001)) throw Error('Detail changed source silhouette: ' + scale.join(', '));
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp241 point budget exceeded: ${count}`);
  // Every source body part retains its own box, independently of the final
  // sub-millimetre fit needed for the catalog's four-decimal rounded dimensions.
  for (let i = 0; i < parts.length; i++) {
    const actual = bounds(parts[i].positions), expected = source.components[i].box;
    if (actual.size.some((v, k) => Math.abs(v / expected.size[k] - 1) > .003)) throw Error('Source part changed size: ' + i);
  }
  return { materials, textures: await textures(), bake: { strength: .16, far: .10, rays: 32 } };
}
