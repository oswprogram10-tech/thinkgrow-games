import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal } from './_bundle-prp249-source.mjs';
import { refineComponent, stroke, ellipsoid, surface, fitCatalog } from './_bundle-prp249-geometry.mjs';

const MEMBERS = new Set([
  'a160-blue-whale-001-v1', 'a160-sea-lion-001-v1', 'a160-seal-001-v1',
  'a160-orca-001-v1', 'a160-bottlenose-dolphin-001-v1', 'a160-sea-otter-001-v1',
]);
const HEAD = {
  'blue-whale': 2, 'sea-lion': 2, seal: 2, orca: 1,
  'bottlenose-dolphin': 1, 'sea-otter': 1,
};
const SMOOTH = {
  'blue-whale': new Set([0, 1, 2, 3, 4, 5, 6, 7]),
  'sea-lion': new Set([0, 1, 2, 3, 4, 7, 8]),
  seal: new Set([0, 1, 2, 3, 4, 5, 6]),
  orca: new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
  'bottlenose-dolphin': new Set([0, 1, 2, 3, 4, 5, 6, 7]),
  'sea-otter': new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]),
};
const SMOOTH_TWICE = {
  'blue-whale': new Set([0, 1, 2, 5]),
  'sea-lion': new Set([0, 1, 2]), seal: new Set([0, 1, 2]),
  orca: new Set([0, 1, 2]), 'bottlenose-dolphin': new Set([0, 1, 2]),
  'sea-otter': new Set([0, 1]),
};
const norm = (v) => Math.hypot(...v);
let skinTexture;

async function getTextures() {
  skinTexture ??= await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#ffffff"/>${Array.from({ length: 46 }, (_, i) => {
      const x = (i * 47 + 13) % 128, y = (i * 71 + 29) % 128, r = i % 5 === 0 ? 1.15 : .68;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f4f4" opacity=".42"/>`;
    }).join('')}${Array.from({ length: 14 }, (_, i) => {
      const x = (i * 31 + 7) % 128, y = (i * 53 + 17) % 128;
      return `<path d="M${x} ${y}q2 2 1 5" fill="none" stroke="#f4f4f4" stroke-width=".65" opacity=".42"/>`;
    }).join('')}</svg>`, 128, 128);
  return [skinTexture];
}

function linePoints(part, axis, side, coords, lift = -.0002) {
  const b = part.box, out = [];
  for (const [u, v] of coords) {
    let origin, direction;
    if (axis === 'x') {
      origin = [side * (b.max[0] + b.size[0] * .12 + .002), u, v]; direction = [-side, 0, 0];
    } else if (axis === 'y') {
      origin = [u, side > 0 ? b.max[1] + b.size[1] * .12 + .002 : b.min[1] - b.size[1] * .12 - .002, v];
      direction = [0, -side, 0];
    } else {
      origin = [u, v, side > 0 ? b.max[2] + b.size[2] * .12 + .002 : b.min[2] - b.size[2] * .12 - .002];
      direction = [0, 0, -side];
    }
    const hit = surface(part, origin, direction, lift);
    if (hit) out.push(hit.point);
  }
  return out;
}

function darker(materials, sourceId, fraction, name) {
  const c = materials[sourceId].color;
  return materials.push({ name, color: [c[0] * fraction, c[1] * fraction, c[2] * fraction, 1], texture: 0 }) - 1;
}

function addEyeLids(source, parts, head, lineMat) {
  const dark = source.components.filter((c) => Math.max(...c.base) < .16);
  const lights = source.components.filter((c) => Math.min(...c.base) > .7);
  for (const eye of dark) {
    if (!lights.some((light) => norm(light.box.center.map((v, k) => v - eye.box.center[k])) < Math.max(.045, norm(source.box.size) * .03))) continue;
    const p = eye.box.center, side = Math.sign(p[0]) || 1, radius = Math.max(...eye.box.size) * .78;
    const path = [];
    for (let i = 0; i <= 8; i++) {
      const angle = Math.PI * i / 8;
      const y = p[1] + Math.sin(angle) * radius, z = p[2] + Math.cos(angle) * radius;
      const hit = surface(head, [side * (head.box.max[0] + head.box.size[0] * .18 + .004), y, z], [-side, 0, 0], .0001);
      if (hit) path.push(hit.point);
    }
    if (path.length > 3) stroke(lineMat, path, Math.max(.0013, radius * .085), 5, true);
  }
}

function addMouth(head, material, fraction) {
  const b = head.box, path = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10 * 2 - 1, x = b.center[0] + b.size[0] * .37 * t;
    const y = b.min[1] + b.size[1] * (fraction + .035 * t * t);
    const hit = surface(head, [x, y, b.max[2] + b.size[2] * .16 + .003], [0, 0, -1], -.00015);
    if (hit) path.push(hit.point);
  }
  return path;
}

function addWhiskers(head, lineMat, dotMat, count = 3) {
  const b = head.box;
  for (const side of [-1, 1]) {
    for (let j = 0; j < count; j++) {
      const y0 = b.center[1] - b.size[1] * (.10 + j * .075), z0 = b.center[2] + b.size[2] * (.08 - j * .07);
      const coords = Array.from({ length: 5 }, (_, i) => [y0 + (i / 4 - .5) * b.size[1] * .10, z0 - i * b.size[2] * .052]);
      const path = linePoints(head, 'x', side, coords, -.00015);
      if (path.length > 2) stroke(lineMat, path, Math.max(.0015, Math.min(b.size[0] * .011, .006)), 4, true);
      const y = y0, z = z0;
      const hit = surface(head, [side * (b.max[0] + b.size[0] * .14 + .002), y, z], [-side, 0, 0], -.001);
      if (hit) ellipsoid(dotMat, hit.point, [b.size[0] * .025, b.size[1] * .021, b.size[2] * .018], 6, 4);
    }
  }
}

function addFinSeams(parts, ids, material, density = 2) {
  for (const id of ids) {
    const part = parts[id];
    if (!part) continue;
    const b = part.box, pathCount = 6;
    for (let j = 0; j < density; j++) {
      const z = b.center[2] + b.size[2] * ((j / Math.max(1, density - 1)) - .5) * .36;
      const coords = Array.from({ length: pathCount }, (_, i) => [b.min[0] + b.size[0] * (.22 + i * .112), z]);
      const path = linePoints(part, 'y', 1, coords, -.0003);
      if (path.length > 3) stroke(material, path, Math.max(.0013, Math.min(b.size[1], b.size[2]) * .012), 4, true);
    }
  }
}

function addTopRing(part, center, radiusX, radiusZ, material, lineRadius) {
  const path = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * 2 * i / 16;
    const hit = surface(part, [center[0] + Math.cos(a) * radiusX, part.box.max[1] + part.box.size[1] * .18 + .003, center[2] + Math.sin(a) * radiusZ], [0, -1, 0], -.0001);
    if (hit) path.push(hit.point);
  }
  if (path.length > 10) stroke(material, path, lineRadius, 5, false);
}

function addFurTracks(part, side, material, count = 4) {
  const b = part.box;
  for (let j = 0; j < count; j++) {
    const y = b.min[1] + b.size[1] * (.31 + .11 * j), z = b.center[2] + b.size[2] * ((j % 2 ? 1 : -1) * .19);
    const coords = Array.from({ length: 5 }, (_, i) => [y - i * b.size[1] * .025, z + i * b.size[2] * .025]);
    const path = linePoints(part, 'x', side, coords, -.00035);
    if (path.length > 2) stroke(material, path, Math.max(.0012, Math.min(b.size[0] * .01, .004)), 4, true);
  }
}

function addMammalFolds(part, material, count = 4, radiusScale = .016) {
  const b = part.box;
  for (let j = 0; j < count; j++) {
    const z = b.center[2] + b.size[2] * ((j / Math.max(1, count - 1) - .5) * .44);
    const coords = Array.from({ length: 9 }, (_, i) => [b.center[0] + b.size[0] * (i / 8 - .5) * .74, z]);
    const path = linePoints(part, 'y', -1, coords, -.0004);
    if (path.length > 5) stroke(material, path, Math.max(.002, Math.min(b.size[0], b.size[1]) * radiusScale), 5, true);
  }
}

function addRostrumSeam(head, beak, material) {
  const h = head.box, r = beak.box, path = [];
  const z = (h.max[2] + r.min[2]) * .5;
  for (let i = 0; i <= 10; i++) {
    const x = h.center[0] + h.size[0] * (i / 10 - .5) * .76;
    const y = Math.max(h.min[1], Math.min(h.max[1], (h.center[1] + r.center[1]) * .5));
    const hit = surface(head, [x, y, z + .06], [0, 0, -1], -.00025);
    if (hit) path.push(hit.point);
  }
  if (path.length > 4) stroke(material, path, Math.max(.0015, h.size[0] * .006), 5, true);
}

function addDorsalTrace(part, material, radiusScale = .008) {
  const b = part.box, path = [];
  for (let i = 0; i <= 12; i++) {
    const z = b.min[2] + b.size[2] * (.28 + i * .036);
    const hit = surface(part, [b.center[0], b.max[1] + b.size[1] * .12 + .003, z], [0, -1, 0], -.0003);
    if (hit) path.push(hit.point);
  }
  if (path.length > 6) stroke(material, path, Math.max(.002, Math.min(b.size[0], b.size[1]) * radiusScale), 5, true);
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error('Not a prp249 asset: ' + row.short);
  const species = row.short.slice(5, -7), source = readOriginal(row.short), materials = [], byColor = new Map(), parts = [];
  const materialFor = (component) => {
    const key = component.base.join(',');
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({
        name: `${row.short} original ${component.material === 2 ? 'eye' : 'coat'} ${key}`,
        color: [...component.base, 1], ...(component.material === 2 ? {} : { texture: 0 }),
      });
    }
    return byColor.get(key);
  };
  const textures = await getTextures();
  for (const component of source.components) {
    const isOrganic = SMOOTH[species].has(component.index);
    const passes = isOrganic ? (SMOOTH_TWICE[species].has(component.index) ? 2 : 1) : (component.positions.length > 90 ? 1 : 0);
    parts.push(refineComponent(component, materialFor(component), passes));
  }

  const head = parts[HEAD[species]], body = parts[0];
  const coatId = materialFor(source.components[0]);
  const lineId = darker(materials, coatId, .76, 'Fine anatomical creases in the original coat colour');
  const softLineId = darker(materials, coatId, .88, 'Soft raised edges in the original coat colour');
  const eyeId = source.components.find((c) => Math.max(...c.base) < .16)?.base;
  const darkId = eyeId ? (materials.push({ name: 'Original dark eye tone reused for tiny nostrils', color: [...eyeId, 1] }) - 1) : lineId;
  addEyeLids(source, parts, head, lineId);

  const isWhiskered = ['sea-lion', 'seal', 'sea-otter'].includes(species);
  const mouth = addMouth(head, lineId, species === 'sea-otter' ? .31 : .27);
  if (mouth.length > 3) stroke(lineId, mouth, Math.max(.0016, source.box.size[0] * .0035), 5, true);

  if (isWhiskered) addWhiskers(head, softLineId, lineId, species === 'sea-otter' ? 4 : 3);

  if (species === 'blue-whale') {
    // Five original ivory throat pleats stay where they are. The added fine
    // underside folds use the whale's own blue and do not recolour its belly.
    for (let j = 0; j < 5; j++) {
      const z = 1.9 + j * 1.08, coords = Array.from({ length: 9 }, (_, i) => [-.72 + i * .18, z]);
      const path = linePoints(body, 'y', -1, coords, -.0005);
      if (path.length > 5) stroke(softLineId, path, .014, 5, true);
    }
    addFinSeams(parts, [3, 4], softLineId, 3);
    addDorsalTrace(body, softLineId, .012);
    const blowholes = source.components.filter((c) => c.index >= 17 && c.index <= 18);
    for (const hole of blowholes) addTopRing(body, hole.box.center, .16, .19, softLineId, .012);
    addFinSeams(parts, [6], lineId, 2);
    // A short dorsal ridge and gentle cheek folds are worked into the source silhouette.
    addFurTracks(parts[5], -1, softLineId, 4);
    addFurTracks(parts[5], 1, softLineId, 4);
  } else if (species === 'sea-lion') {
    addFinSeams(parts, [3, 4, 7, 8], softLineId, 2);
    for (const id of [5, 9]) {
      const ear = parts[id], b = ear.box;
      const path = linePoints(ear, 'y', 1, Array.from({ length: 5 }, (_, i) => [b.center[0], b.min[2] + b.size[2] * (.18 + i * .15)]), -.0003);
      if (path.length > 2) stroke(lineId, path, Math.max(.001, b.size[0] * .045), 4, true);
    }
    addMammalFolds(parts[1], softLineId, 3, .02);
    addDorsalTrace(body, softLineId, .016);
    for (const side of [-1, 1]) addFurTracks(parts[0], side, softLineId, 4);
  } else if (species === 'seal') {
    addFinSeams(parts, [3, 4, 5, 6], softLineId, 2);
    addMammalFolds(parts[1], softLineId, 3, .018);
    addDorsalTrace(body, softLineId, .018);
    for (const side of [-1, 1]) addFurTracks(body, side, softLineId, 5);
  } else if (species === 'orca') {
    addFinSeams(parts, [3, 4, 6], softLineId, 2);
    addDorsalTrace(body, softLineId, .012);
    const blowhole = source.components.find((c) => c.index === 17);
    if (blowhole) addTopRing(body, blowhole.box.center, .075, .095, softLineId, .004);
    const belly = parts[8], b = belly.box;
    for (let j = 0; j < 4; j++) {
      const z = b.min[2] + b.size[2] * (.24 + .17 * j);
      const coords = Array.from({ length: 7 }, (_, i) => [b.min[0] + b.size[0] * (.18 + i * .107), z]);
      const path = linePoints(belly, 'y', -1, coords, -.0002);
      if (path.length > 4) stroke(lineId, path, .0035, 4, true);
    }
  } else if (species === 'bottlenose-dolphin') {
    addFinSeams(parts, [3, 4, 6], softLineId, 2);
    addRostrumSeam(parts[1], parts[2], lineId);
    addDorsalTrace(body, softLineId, .015);
    const blowhole = source.components.find((c) => c.index === 12);
    if (blowhole) addTopRing(parts[1], blowhole.box.center, .018, .023, softLineId, .0014);
    addFurTracks(body, -1, softLineId, 4);
    addFurTracks(body, 1, softLineId, 4);
  } else if (species === 'sea-otter') {
    for (const side of [-1, 1]) {
      addFurTracks(body, side, softLineId, 6);
      addFurTracks(parts[1], side, softLineId, 3);
    }
    addFinSeams(parts, [2, 3, 5, 6, 7], lineId, 2);
    addDorsalTrace(body, softLineId, .02);
    // A tiny nose uses the same dark tone as the source's eyes and sits on the
    // cream face; source face/body colours remain on their own parts.
    const face = parts[1], b = face.box;
    const hit = surface(face, [0, b.center[1] - b.size[1] * .12, b.max[2] + .03], [0, 0, -1], -.002);
    if (hit) ellipsoid(darkId, hit.point, [.012, .008, .006], 8, 5);
  }

  const scale = fitCatalog(row);
  if (scale.some((v) => Math.abs(v - 1) > .01)) throw Error('Unexpected source/catalog scale difference: ' + scale.join(', '));
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 10000) throw Error(`prp249 point budget exceeded: ${points}`);
  for (let i = 0; i < parts.length; i++) {
    const original = source.components[i].box, actual = parts[i].box;
    if (actual.size.some((v, k) => Math.abs(v / original.size[k] - 1) > .01)) throw Error('Changed original animal part bounds: ' + i);
  }
  return { materials, textures, bake: { strength: .24, far: .16, rays: 40 } };
}
