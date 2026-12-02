// Farm sheep and goat: smooth versions of their own source meshes, preserving
// every original component's position, bounds, colour, and +z-facing layout.
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, bounds } from './_bundle-prp241-source.mjs';
import { add, cross, mul, unit, refineComponent, surface, stroke } from './_bundle-prp241-geometry.mjs';

const MEMBERS = new Set(['a160-sheep-001-v1', 'a160-goat-001-v1']);

function faceDetails(source, parts, materialFor) {
  const head = parts[18], muzzle = parts[19];
  const coat = materialFor(source.components[0]);

  // A fine, raised eyelid follows each original dark eye and warm glint.
  for (const side of ['left', 'right']) {
    const anchor = source.anchors[`eye.${side}`];
    const eye = source.components.find((c) => c.material === 2 && c.base[0] < 0.1 && Math.sign(c.box.center[0]) === Math.sign(anchor.translation[0]));
    if (!eye) continue;
    const center = eye.box.center, normal = unit(anchor.extras.normal), radius = Math.max(...eye.box.size) * 0.49;
    const u = unit(cross([0, 1, 0], normal)), v = unit(cross(normal, u));
    const lid = Array.from({ length: 7 }, (_, i) => {
      const a = 0.10 + (Math.PI - 0.20) * i / 6;
      return add(add(add(center, mul(normal, radius * 0.18)), mul(u, radius * Math.cos(a))), mul(v, radius * Math.sin(a)));
    });
    stroke(coat, lid, radius * 0.14, 5);
  }

  // The source muzzle's dark nose/mouth is retained; this same-coat lip crease
  // gives the rounded snout a clean, soft finish without changing its colour.
  const lip = [];
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8 - 0.5) * 1.2;
    const x = muzzle.box.center[0] + muzzle.box.size[0] * t * 0.48;
    const y = muzzle.box.center[1] - muzzle.box.size[1] * (0.22 - 0.08 * t * t);
    const hit = surface(muzzle, [x, y, muzzle.box.max[2] + 0.02], [0, 0, -1], 0.0003);
    if (hit) lip.push(hit.point);
  }
  if (lip.length > 2) stroke(coat, lip, Math.min(muzzle.box.size[1] * 0.018, 0.0028), 5);

  // Short cheek creases are sampled from the actual refined head surface.
  for (const side of [-1, 1]) {
    const path = [];
    for (let i = 0; i < 4; i++) {
      const y = head.box.center[1] - head.box.size[1] * (0.10 + i * 0.055);
      const z = head.box.center[2] + head.box.size[2] * (0.14 - i * 0.055);
      const hit = surface(head, [side * (head.box.max[0] + 0.02), y, z], [-side, 0, 0], -0.0003);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(coat, path, head.box.size[0] * 0.009, 4);
  }
}

function hoofDetails(parts, materialFor, source) {
  for (const id of [3, 7, 11, 15]) {
    const hoof = parts[id], b = hoof.box, path = [];
    // A small split-toe ridge sits on the +z face, matching the original dark keratin.
    for (let i = 0; i <= 6; i++) {
      const x = b.center[0] + b.size[0] * (i / 6 - 0.5) * 0.24;
      const hit = surface(hoof, [x, b.center[1] + b.size[1] * 0.08, b.max[2] + 0.02], [0, 0, -1], 0.0002);
      if (hit) path.push(hit.point);
    }
    if (path.length > 3) stroke(materialFor(source.components[id]), path, Math.min(b.size[0] * 0.014, 0.002), 4, false);
  }
}

function woolDetails(parts, source, coat) {
  // The sheep keeps all eighteen original fleece curls. Fine shallow channels
  // clarify their layered, springy edges on both flanks without adding volume.
  for (let id = 27; id <= 44; id++) {
    const fleece = parts[id], b = fleece.box;
    for (const side of [-1, 1]) for (let curl = 0; curl < 2; curl++) {
      const path = [];
      for (let i = 0; i < 4; i++) {
        const y = b.center[1] + b.size[1] * (0.18 - curl * 0.40 - i * 0.070);
        const z = b.center[2] + b.size[2] * (-0.30 + curl * 0.30 + i * 0.18);
        const hit = surface(fleece, [side * (b.max[0] + 0.02), y, z], [-side, 0, 0], -0.00035);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(coat, path, Math.min(b.size[0] * 0.022, 0.0055), 4);
    }
  }
  // A few fine combed lines on the original rump and shoulder help the fleece
  // read as soft wool rather than a row of hard beads.
  for (const id of [0, 17]) {
    const body = parts[id], b = body.box;
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      const path = [];
      for (let i = 0; i < 4; i++) {
        const y = b.center[1] + b.size[1] * (0.17 - row * 0.17 - i * 0.045);
        const z = b.center[2] + b.size[2] * (-0.22 + i * 0.15);
        const hit = surface(body, [side * (b.max[0] + 0.02), y, z], [-side, 0, 0], -0.0003);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(coat, path, b.size[0] * 0.006, 4);
    }
  }
}

function goatDetails(parts, source, materialFor) {
  const coat = materialFor(source.components[0]);
  // Fine directional fur relief on the original barrel and shoulder catches
  // the soft light while leaving the warm source coat colour unchanged.
  for (const [id, rows] of [[0, 6], [17, 4]]) {
    const body = parts[id], b = body.box;
    for (const side of [-1, 1]) for (let row = 0; row < rows; row++) {
      const path = [];
      for (let i = 0; i < 4; i++) {
        const y = b.center[1] + b.size[1] * (0.20 - row * 0.12 - i * 0.045);
        const z = b.center[2] + b.size[2] * (-0.27 + i * 0.18);
        const hit = surface(body, [side * (b.max[0] + 0.02), y, z], [-side, 0, 0], -0.00025);
        if (hit) path.push(hit.point);
      }
      if (path.length > 2) stroke(coat, path, Math.min(b.size[0] * 0.018, 0.004), 4);
    }
  }
  const tail = parts[28];
  // Tail hairs are shallow and same-coat; the long original back-swept shape stays intact.
  for (const side of [-1, 1]) {
    const path = [];
    for (let i = 0; i < 5; i++) {
      const y = tail.box.center[1] + tail.box.size[1] * (0.20 - i * 0.085);
      const z = tail.box.center[2] - tail.box.size[2] * 0.04;
      const hit = surface(tail, [side * (tail.box.max[0] + 0.02), y, z], [-side, 0, 0], -0.00025);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(coat, path, Math.min(tail.box.size[0] * 0.025, 0.0025), 4);
  }

  // Rose inner ears retain the source pink and get a delicate inset fold.
  for (const id of [25, 27]) {
    const ear = parts[id], b = ear.box, fold = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const x = b.center[0] + b.size[0] * (t - 0.5) * 0.32;
      const y = b.center[1] + b.size[1] * (0.28 + t * 0.32);
      const hit = surface(ear, [x, y, b.max[2] + 0.01], [0, 0, -1], 0.00015);
      if (hit) fold.push(hit.point);
    }
    if (fold.length > 2) stroke(materialFor(source.components[id]), fold, Math.min(b.size[2] * 0.22, 0.001), 4);
  }

  // Two fine growth rings on each curved horn follow its own source geometry.
  for (const id of [29, 30]) {
    const horn = parts[id], b = horn.box;
    for (const t of [0.28, 0.53, 0.74]) {
      const y = b.min[1] + b.size[1] * t, ring = [];
      for (let i = 0; i <= 10; i++) {
        const a = i / 10 * Math.PI * 2;
        const origin = [b.center[0] + Math.cos(a) * b.size[0] * 0.8, y, b.center[2] + Math.sin(a) * b.size[2] * 0.8];
        const direction = [b.center[0] - origin[0], 0, b.center[2] - origin[2]];
        const hit = surface(horn, origin, direction, 0.0002);
        if (hit) ring.push(hit.point);
      }
      if (ring.length > 5) stroke(materialFor(source.components[id]), ring, Math.min(b.size[0], b.size[2]) * 0.035, 4, false);
    }
  }
}

function fitExactly(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3;
    lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  if (scale.some((v) => Math.abs(v - 1) > 0.01)) throw Error(`${row.short}: detail changed the original silhouette (${scale.join(', ')})`);
  const shift = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + shift[k]) * scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = unit([0, 1, 2].map((k) => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
  }
  const expected = [row.w, row.h, row.d];
  const got = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])) - Math.min(...parts.map((p) => p.box.min[k])));
  if (got.some((v, k) => Math.abs(v - expected[k]) > 0.00001) || Math.abs(Math.min(...parts.map((p) => p.box.min[1]))) > 0.00001) {
    throw Error(`${row.short}: failed exact catalogue fit`);
  }
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error(`Not a prp248 animal: ${row.short}`);
  const source = readOriginal(row.short), materials = [], byColor = new Map();
  const sheep = row.short.includes('sheep');
  const textures = sheep ? [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><g fill="none" stroke="#d7d7d7" stroke-width="4" stroke-opacity=".56" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => {
    const y = 8 + i * 15, x = (i % 3) * 43 - 18;
    return `<path d="M${x} ${y}c8-12 20-12 27 0s19 12 27 0 19-12 27 0 18 12 27 0"/>`;
  }).join('')}</g></svg>`, 128, 128)] : [];
  const materialFor = (component) => {
    const fleece = sheep && component.index >= 27 && component.index <= 44;
    const key = `${component.base.join(',')}${fleece ? ':fleece' : ''}`;
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({ name: `${row.short} original ${key}`, color: [...component.base, 1], ...(fleece ? { texture: 0 } : {}) });
    }
    return byColor.get(key);
  };
  const parts = [];
  const smooth = sheep
    ? new Set([0, 17, 18, 19, 26])
    : new Set([0, 17, 18, 19, 28, 29, 30]);
  for (const component of source.components) {
    const passes = smooth.has(component.index) ? 1 : 0;
    const part = refineComponent(component, materialFor(component), passes);
    parts.push(part);
  }

  faceDetails(source, parts, materialFor);
  hoofDetails(parts, materialFor, source);
  if (sheep) woolDetails(parts, source, materialFor(source.components[0]));
  else goatDetails(parts, source, materialFor);

  fitExactly(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: point budget exceeded: ${points}`);
  for (let i = 0; i < source.components.length; i++) {
    const actual = bounds(parts[i].positions), expected = source.components[i].box;
    if (actual.size.some((v, k) => Math.abs(v / expected.size[k] - 1) > 0.01)) throw Error(`${row.short}: source part ${i} bounds drifted`);
  }
  console.log(`  prp248 ${sheep ? 'sheep' : 'goat'}: ${source.components.length} source parts, ${points} points, original colours retained`);
  return { materials, textures, bake: { strength: 0.16, far: 0.10, rays: 32 } };
}
