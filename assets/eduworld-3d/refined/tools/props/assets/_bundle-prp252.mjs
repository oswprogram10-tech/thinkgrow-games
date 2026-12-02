// Source-proportioned penguin and flamingo. Each original connected part is
// retained, smoothed, and fitted back to its own measured bounds.
import { allParts } from '../../kit.mjs';
import { readOriginal } from './_bundle-prp249-source.mjs';
import { refineComponent, stroke, ellipsoid, surface, fitCatalog } from './_bundle-prp249-geometry.mjs';

const MEMBERS = new Set(['a160-penguin-001-v1', 'a160-flamingo-001-v1']);
const SMOOTH = {
  'a160-penguin-001-v1': new Set([0, 1, 2, 4, 9, 17]),
  'a160-flamingo-001-v1': new Set([0, 1, 2, 3, 5, 12, 19, 20, 21]),
};
const mul = (c, k) => c.map((v) => v * k);

function detailColor(materials, base, factor, label) {
  const color = mul(base, factor);
  return materials.push({ name: label, color: [...color, 1] }) - 1;
}

// Project a path onto one exposed side of a source part. Coordinates are in
// the two axes of that face; the resulting fine strokes stay inside its form.
function surfaceLine(part, face, side, coords, lift = 0.00025) {
  const b = part.box;
  const path = [];
  for (const [u, v] of coords) {
    let origin, direction;
    if (face === 'x') {
      origin = [side * (b.max[0] + b.size[0] * .35 + .003), u, v];
      direction = [-side, 0, 0];
    } else {
      origin = [u, v, side * (b.max[2] + b.size[2] * .35 + .003)];
      direction = [0, 0, -side];
    }
    const hit = surface(part, origin, direction, lift);
    if (!hit) return [];
    path.push(hit.point);
  }
  return path;
}

function addWingFeathers(part, material, count, radius) {
  const b = part.box;
  for (const side of [-1, 1]) for (let j = 0; j < count; j++) {
    const offset = (j - (count - 1) / 2) * .14;
    const coords = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6;
      return [
        b.min[1] + b.size[1] * (.82 - .49 * t),
        b.min[2] + b.size[2] * (.67 - .46 * t + offset),
      ];
    });
    const path = surfaceLine(part, 'x', side, coords);
    if (path.length > 4) stroke(material, path, radius, 4, true);
  }
  // A second, broader set sits on the +z-facing wing surface, where the soft
  // feather divisions remain legible in the library's front view.
  const outward = Math.sign(b.center[0]) || 1;
  for (let j = 0; j < count; j++) {
    const offset = (j - (count - 1) / 2) * .16;
    const coords = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6;
      return [
        b.center[0] + outward * b.size[0] * (-.27 + .49 * t + offset),
        b.min[1] + b.size[1] * (.82 - .48 * t),
      ];
    });
    const path = surfaceLine(part, 'z', 1, coords);
    if (path.length > 4) stroke(material, path, radius, 4, true);
  }
}

function addBreastPlumage(part, material, radius) {
  const b = part.box;
  for (let row = 0; row < 3; row++) {
    const y = b.min[1] + b.size[1] * (.30 + row * .16);
    const coords = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8 * 2 - 1;
      return [b.center[0] + t * b.size[0] * .34, y + (1 - t * t) * b.size[1] * .035];
    });
    const path = surfaceLine(part, 'z', 1, coords, .0002);
    if (path.length > 6) stroke(material, path, radius, 4, true);
  }
}

function addLegScutes(part, material, radius) {
  const b = part.box;
  for (const fraction of [.38, .56, .72]) {
    const y = b.min[1] + b.size[1] * fraction;
    const coords = Array.from({ length: 5 }, (_, i) => {
      const t = i / 4 * 2 - 1;
      return [b.center[0] + t * b.size[0] * .27, y + (1 - t * t) * b.size[1] * .005];
    });
    const path = surfaceLine(part, 'z', 1, coords, .00012);
    if (path.length > 3) stroke(material, path, radius, 4, true);
  }
}

function addTailFeatherLines(part, material, radius) {
  const b = part.box;
  const coords = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return [b.min[1] + b.size[1] * (.28 + .42 * t), b.min[2] + b.size[2] * (.18 + .62 * t)];
  });
  const path = surfaceLine(part, 'x', Math.sign(b.center[0]) || 1, coords);
  if (path.length > 4) stroke(material, path, radius, 4, true);
}

function addPenguinDetails(parts, materials) {
  const wingShade = detailColor(materials, [68 / 255, 88 / 255, 96 / 255], .76, 'Subtle slate feather grooves');
  const breastShade = detailColor(materials, [206 / 255, 194 / 255, 166 / 255], .84, 'Soft ivory breast feather marks');
  const goldShade = detailColor(materials, [156 / 255, 121 / 255, 59 / 255], .82, 'Warm bill and foot scoring');
  for (const id of [4, 9]) addWingFeathers(parts[id], wingShade, 4, .0020);
  addBreastPlumage(parts[17], breastShade, .00165);
  // Fine, recessed-looking marks on the bill and the exposed forward toes.
  const bill = parts[3], billBox = bill.box;
  const billCoords = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5 * 2 - 1;
    return [billBox.center[0] + t * billBox.size[0] * .16, billBox.min[1] + billBox.size[1] * (.48 + .08 * (1 - t * t))];
  });
  const billLine = surfaceLine(bill, 'z', 1, billCoords, .00015);
  if (billLine.length > 3) stroke(goldShade, billLine, .0009, 4, true);
  for (const id of [6, 11]) addLegScutes(parts[id], goldShade, .00065);
}

function addFlamingoDetails(parts, materials) {
  const featherShade = detailColor(materials, [177 / 255, 116 / 255, 121 / 255], .76, 'Muted rose feather scoring');
  const legShade = detailColor(materials, [171 / 255, 112 / 255, 104 / 255], .82, 'Deeper rose leg scutes');
  const goldShade = detailColor(materials, [156 / 255, 121 / 255, 59 / 255], .84, 'Warm golden toe accents');
  for (const id of [5, 12]) addWingFeathers(parts[id], featherShade, 5, .00235);
  for (const id of [19, 20, 21]) addTailFeatherLines(parts[id], featherShade, .00135);
  for (const id of [9, 16]) addLegScutes(parts[id], legShade, .0012);
  // A pair of small surface-set marks at the folded toes makes their forward
  // direction legible without changing the original feet or their outline.
  for (const id of [10, 17]) {
    const foot = parts[id], b = foot.box;
    const coords = Array.from({ length: 5 }, (_, i) => {
      const t = i / 4 * 2 - 1;
      return [b.center[0] + t * b.size[0] * .27, b.center[1] + b.size[1] * .13];
    });
    const path = surfaceLine(foot, 'z', 1, coords, .00012);
    if (path.length > 3) stroke(goldShade, path, .0008, 4, true);
  }
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw new Error(`Unsupported prp252 bird: ${row.short}`);
  const source = readOriginal(row.short), materials = [], colorIds = new Map(), parts = [];
  const materialFor = (component) => {
    const key = component.base.map((v) => Math.round(v * 255)).join(',');
    if (!colorIds.has(key)) {
      colorIds.set(key, materials.length);
      materials.push({ name: `Original bird colour ${key}`, color: [...component.base, 1] });
    }
    return colorIds.get(key);
  };

  for (const component of source.components) {
    // Large, round anatomical masses receive one gentle subdivision pass;
    // tiny claws, beak tips, and eyes retain their original proportions.
    const passes = SMOOTH[row.short].has(component.index) ? 1 : 0;
    parts.push(refineComponent(component, materialFor(component), passes));
  }
  if (row.short === 'a160-penguin-001-v1') addPenguinDetails(parts, materials);
  else addFlamingoDetails(parts, materials);

  const scale = fitCatalog(row, source.box);
  if (scale.some((v) => Math.abs(v - 1) > .01)) throw new Error(`Unexpected source/catalog scale for ${row.short}: ${scale.join(', ')}`);
  for (let i = 0; i < source.components.length; i++) {
    const original = source.components[i].box, actual = parts[i].box;
    if (actual.size.some((v, k) => Math.abs(v / original.size[k] - 1) > .01)) {
      throw new Error(`Changed original ${row.short} part bounds: ${i}`);
    }
  }
  const pointCount = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`${row.short}: ${pointCount} points exceeds 6000`);
  return { materials, textures: [], bake: { rays: 32, far: .12, strength: .24 } };
}
