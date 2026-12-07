// Six original mascots: exact source proportions, colours and limb poses.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, woodTexture, drawing } from '../../style.mjs';
import { readSource } from './_bundle-prp211-source.mjs';

const TAU = Math.PI * 2;
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const rgbKey = c => c.map(v => Math.round(v * 255)).join(',');
const extent = positions => ({ min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) });

function mesh(material, positions, normals, uvs, indices, flat = false) {
  const part = { material, positions, normals, uvs, indices, box: extent(positions), ...(flat ? { decal: true } : {}) };
  allParts().push(part); return part;
}

function original(component, material) {
  const map = new Map(), p = [], n = [], uv = [], indices = [];
  for (const i of component.indices) {
    const v = component.positions[i], key = v.map(x => x.toFixed(6)).join(',');
    if (!map.has(key)) { map.set(key, p.length / 3); p.push(...v); n.push(0, 0, 0); uv.push(v[0] / .18, v[1] / .18); }
    const at = map.get(key); indices.push(at);
    for (let k = 0; k < 3; k++) n[at * 3 + k] += component.normals[i][k];
  }
  for (let i = 0; i < n.length; i += 3) n.splice(i, 3, ...norm(n.slice(i, i + 3)));
  return mesh(material, p, n, uv, indices);
}

function ellipsoid(material, centre, size, segments = 24, rings = 12) {
  const p = [], n = [], uv = [], ix = [];
  for (let y = 0; y <= rings; y++) for (let x = 0; x <= segments; x++) {
    const a = x / segments * TAU, b = y / rings * Math.PI;
    const v = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    p.push(...v.map((c, k) => centre[k] + c * size[k] / 2));
    n.push(...norm(v.map((c, k) => c / size[k]))); uv.push(x / segments, y / rings);
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
    const a = y * (segments + 1) + x, b = a + segments + 1;
    ix.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, p, n, uv, ix);
}

function stroke(material, points, radius = .0015, sides = 5) {
  const p = [], n = [], uv = [], ix = [];
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const t = norm(after.map((v, k) => v - before[k]));
    const a = norm(Math.abs(t[2]) < .9 ? [t[1], -t[0], 0] : [0, t[2], -t[1]]);
    const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
    for (let s = 0; s < sides; s++) {
      const angle = s / sides * TAU, normal = a.map((v, k) => v * Math.cos(angle) + b[k] * Math.sin(angle));
      p.push(...points[i].map((v, k) => v + radius * normal[k])); n.push(...normal); uv.push(s / sides, i / points.length);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides;
    ix.push(a, b, b + sides, a, b + sides, a + sides);
  }
  return mesh(material, p, n, uv, ix, true);
}

function surface(component, x, y, back = false, lift = .001) {
  const [cx, cy, cz] = component.centre, [w, h, d] = component.size;
  return [x, y, cz + (back ? -1 : 1) * (d / 2 * Math.sqrt(Math.max(0, 1 - ((x - cx) / (w / 2)) ** 2 - ((y - cy) / (h / 2)) ** 2)) + lift)];
}

function atlasPatch(material, x, y, z, w, h, tile, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [0, (tile + 1) / 8, 1, (tile + 1) / 8, 1, tile / 8, 0, tile / 8]; return p;
}

function sourceSurface(component, x, y, lift = .001) {
  let z = -Infinity;
  for (let i = 0; i < component.indices.length; i += 3) {
    const [a, b, c] = component.indices.slice(i, i + 3).map(k => component.positions[k]);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) z = Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return [x, y, (Number.isFinite(z) ? z : component.max[2]) + lift];
}

function curvedBadge(material, component, x, y, w, h, tile, source = false) {
  const project = (a, b) => source ? sourceSurface(component, a, b, .0015) : surface(component, a, b, false, .0015);
  const p = [], n = [], uv = [], ix = [], segments = 12;
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= segments; i++) {
    p.push(...project(x + w * (i / segments - .5), y + h * (j / 2 - .5)));
    n.push(0, 0, 1); uv.push(i / segments, (tile + 1 - j / 2) / 8);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    ix.push(a, a + 1, b + 1, a, b + 1, b);
  }
  mesh(material, p, n, uv, ix, true);
}

async function textures() {
  const labels = ['구름 친구', '함께 가요', '새싹 친구', '자라나요', '안내 친구', '도와줄게요', '마음 충전', '차근차근'];
  const ink = '#556d76';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` +
    labels.map((text, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="#eee7d8"/><rect x="7" y="7" width="498" height="50" rx="18" fill="none" stroke="${ink}" stroke-width="3"/><path d="M28 32h18m-9-9v18" stroke="${ink}" stroke-width="3"/><text x="266" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="38" fill="${ink}">${text}</text></g>`).join('') + '</svg>';
  return [await fabricTexture([255, 255, 255], { size: 128, seed: 211 }),
    await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 211 }),
    await woodTexture({ base: [255, 255, 255], grain: .045 }, { size: 128, marks: false, seed: 211 }),
    await drawing(svg, 512, 512)];
}

export default async function make(row) {
  const { components: cs } = readSource(row), robot = row.short.includes('robot'), cloud = row.short.includes('cloud');
  const guide = row.short.includes('-002-'), materials = [], materialMap = new Map();
  const material = (colour, kind = 'paint', suffix = '') => {
    const key = rgbKey(colour) + ':' + kind + suffix;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `${kind}-${rgbKey(colour)}${suffix}`, color: [...colour, 1],
        ...(kind === 'plain' ? {} : { texture: kind === 'fabric' ? 0 : kind === 'wood' ? 2 : 1 }) });
    }
    return materialMap.get(key);
  };
  const first = colour => cs.find(c => rgbKey(c.colour) === colour);
  const ivoryColour = first('218,204,175').colour, darkColour = first('25,38,50').colour;
  const blueColour = first('85,109,118').colour;
  const IVORY = material(ivoryColour), DARK = material(darkColour), BLUE = material(blueColour);
  const SEAM = material(ivoryColour.map(v => v * .88), 'plain', '-seam');
  const PALE = material(PALETTE.ivory.map(v => v / 255), 'plain', '-eye-reflection');
  const ATLAS = materials.length; materials.push({ name: 'Shared Korean stitched labels', texture: 3 });
  const roundRobotBody = robot && guide ? cs.find(c => rgbKey(c.colour) === '112,154,139' && c.size[1] > .3) : null;

  // Retain the complete original hierarchy of parts; only soften their surfaces.
  for (const c of cs) {
    const key = rgbKey(c.colour), large = Math.max(...c.size) > .25;
    const wooden = key === '154,108,62';
    const kind = wooden ? 'wood' : !robot && large && c.sourceMaterial === 0 && !['85,109,118', '69,105,64', '88,133,76', '59,107,64'].includes(key) ? 'fabric' : 'paint';
    const mat = material(c.colour, kind);
    if (c.sourceMaterial === 0 && c.positions.length === 360 && large || cloud && c.sourceMaterial === 0 && c.positions.length === 240 && key === '218,204,175' && c.size[0] > .2) {
      ellipsoid(mat, c.centre, c.size);
    } else if (robot && c.positions.length === 36) {
      const centre = [...c.centre];
      if (roundRobotBody && c.size[0] < .06 && c.max[2] > .14) {
        centre[2] = surface(roundRobotBody, centre[0], centre[1], false, -.003)[2] + c.size[2] / 2;
        c.buttonFront = centre[2] + c.size[2] / 2;
      }
      roundedBox(mat, ...centre, c.size[0], c.size[1], c.size[2], Math.min(...c.size) * .085, { seg: 2, res: 1, uv: .25 });
    } else original(c, mat);
  }

  // Eye catchlights, inset joint pins, glove creases, and sole stitching.
  for (const c of cs) {
    const key = rgbKey(c.colour);
    if (c.sourceMaterial === 2 && key === '25,38,50' && c.size[1] > .03) {
      ellipsoid(PALE, [c.centre[0] - .0028, c.centre[1] + .006, c.max[2] - .0016], [.005, .0065, .002], 8, 4);
    }
    if (c.sourceMaterial === 0 && key === '218,204,175' && c.size[0] < .1 && c.size[1] > .09) {
      for (const offset of [-.012, .008]) stroke(SEAM, [[c.centre[0] + offset, c.centre[1] -.012, c.max[2] - .0008], [c.centre[0] + offset + .002, c.centre[1] + .012, c.max[2] - .0008]], .0011);
      stroke(SEAM, [[c.centre[0] -.026, c.centre[1] -.025, c.max[2] -.005], [c.centre[0] + .026, c.centre[1] -.025, c.max[2] -.005]], .0013);
    }
    if (c.sourceMaterial === 0 && key === '85,109,118' && c.positions.length === 180 && c.size[0] > .065) {
      cylinder(IVORY, c.centre[0], c.centre[1], c.max[2] -.002, .009, .004, { axis: 'z', seg: 10, res: 1 });
      stroke(BLUE, [[c.centre[0] -.004, c.centre[1], c.max[2] + .0001], [c.centre[0] + .004, c.centre[1], c.max[2] + .0001]], .001);
    }
    if (c.sourceMaterial === 0 && key === '25,38,50' && c.min[1] < .001) {
      const points = Array.from({ length: 19 }, (_, i) => { const t = i / 18 * TAU; return [c.centre[0] + c.size[0] * .46 * Math.cos(t), .023, c.centre[2] + c.size[2] * .46 * Math.sin(t)]; });
      stroke(BLUE, points, .0016);
      for (let i = 0; i < 3; i++) stroke(BLUE, [[c.centre[0] -.021, .09, c.centre[2] + .027 + i * .016], [c.centre[0] + .021, .09, c.centre[2] + .027 + i * .016]], .0014);
    }
  }

  if (cloud) {
    const body = cs.find(c => c.positions.length === 360), cx = body.centre[0];
    // Curved, tone-on-tone plush stitching and a small sewn name tab.
    for (const back of [false, true]) {
      const points = Array.from({ length: 21 }, (_, i) => { const x = cx -.22 + .44 * i / 20; return surface(body, x, .705 + .055 * Math.sin(i / 20 * Math.PI), back); });
      if (back) stroke(SEAM, points, .0011);
      for (let i = 1; i < 20; i += 2) { const [x, y] = points[i]; stroke(SEAM, [surface(body, x -.002, y -.003, back, .001), surface(body, x + .002, y + .003, back, .001)], .00085); }
    }
    curvedBadge(ATLAS, body, cx, .514, .15, .023, guide ? 1 : 0);
    if (!guide) {
      for (const c of cs.filter(c => c.sourceMaterial === 2 && c.size[1] > .06 && c.size[0] > .04)) {
        stroke(IVORY, [[c.centre[0], .482, c.max[2] + .0005], [c.centre[0], .445, c.max[2] + .0005]], .0014);
        ellipsoid(IVORY, [c.centre[0] -.005, .477, c.max[2] -.0002], [.007, .007, .002], 8, 4);
      }
    } else {
      const wand = first('154,108,62'), star = first('118,152,166');
      for (const y of [.8, .89, .938]) cylinder(IVORY, wand.centre[0], y, wand.centre[2], .0135, .008, { seg: 10, res: 1 });
      const starPoints = star.positions.filter(p => Math.abs(p[2] - star.max[2]) < .00001);
      const unique = [...new Map(starPoints.map(p => [p.map(v => v.toFixed(5)).join(','), p])).values()];
      if (unique.length > 5) {
        const centre = star.centre, rim = unique.filter(p => Math.hypot(p[0] - centre[0], p[1] - centre[1]) > .025).sort((a, b) => Math.atan2(a[1] - centre[1], a[0] - centre[0]) - Math.atan2(b[1] - centre[1], b[0] - centre[0]));
        const line = rim.map(p => [centre[0] + (p[0] - centre[0]) * .77, centre[1] + (p[1] - centre[1]) * .77, star.max[2] + .0004]);
        if (line.length) stroke(IVORY, [...line, line[0]], .0017);
      }
    }
  } else if (!robot) {
    const body = cs.find(c => c.positions.length === 360), cx = body.centre[0];
    const bodySeam = material(body.colour.map(v => v * .83), 'plain', '-body-stitch');
    for (const back of [false, true]) {
      const points = Array.from({ length: 19 }, (_, i) => surface(body, cx + .145 * Math.sin((i / 18 - .5) * Math.PI), body.centre[1] - (guide ? .19 : .11), back));
      stroke(bodySeam, points, .0015);
    }
    const leaves = cs.filter(c => c.positions.length === 24);
    for (const leaf of leaves) {
      const vertices = [...new Map(leaf.positions.map(v => [v.map(x => x.toFixed(5)).join(','), v])).values()];
      const root = vertices.reduce((a, b) => Math.abs(a[0] - cx) < Math.abs(b[0] - cx) ? a : b);
      const tip = vertices.reduce((a, b) => Math.abs(a[0] - cx) > Math.abs(b[0] - cx) ? a : b);
      const mid = root.map((v, k) => (v + tip[k]) / 2);
      const vein = material(leaf.colour.map(v => Math.min(1, v * 1.14)), 'plain', '-leaf-vein');
      stroke(vein, [[root[0], root[1] + .001, root[2] + .001], [mid[0], mid[1] + .0015, mid[2] + .001], [tip[0] * .98 + cx * .02, tip[1] -.001, tip[2]]], .0014);
    }
    if (!guide) {
      const pot = first('154,108,62'), WOOD = material(pot.colour, 'wood');
      // Original tapered tan pot, now with a rolled wooden rim and grain.
      const rim = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU; return [pot.centre[0] + .218 * Math.cos(a), .489, .224 * Math.sin(a)]; });
      stroke(WOOD, rim, .005, 6);
      curvedBadge(ATLAS, pot, cx, .355, .17, .026, 2, true);
      const engraving = material(pot.colour.map(v => v * .82), 'plain', '-pot-joint');
      for (const x of [-.15, -.075, .075, .15]) stroke(engraving, Array.from({ length: 9 }, (_, i) => sourceSurface(pot, cx + x * (.78 + .22 * i / 8), .205 + .24 * i / 8)), .0015);
      stroke(engraving, [sourceSurface(pot, cx, .265), sourceSurface(pot, cx, .3)], .0018);
      for (const side of [-1, 1]) stroke(engraving, [sourceSurface(pot, cx, .28), sourceSurface(pot, cx + side * .015, .292), sourceSurface(pot, cx + side * .025, .29)], .0017);
    } else {
      curvedBadge(ATLAS, body, cx, .355, .16, .025, 3);
      for (let i = 0; i < 3; i++) {
        const p = surface(body, cx + (i - 1) * .018, .32, false, .002);
        ellipsoid(IVORY, p, [.006, .006, .002], 8, 4);
      }
    }
  } else {
    const body = cs.find(c => rgbKey(c.colour) === (guide ? '112,154,139' : '136,130,179') && c.size[1] > .3);
    const head = cs.find(c => rgbKey(c.colour) === '218,204,175' && c.size[0] > .4);
    const cx = body.centre[0], back = body.min[2];
    const accent = material(body.colour.map(v => v * .79), 'plain', '-panel-seam');
    if (!guide) {
      // Fine parting line on the existing box shell, screws and rear hatch.
      stroke(SEAM, [[head.min[0] + .022, head.max[1] -.035, head.max[2] + .0006], [head.max[0] -.022, head.max[1] -.035, head.max[2] + .0006]], .0012);
      for (const side of [-1, 1]) cylinder(BLUE, cx + side * .179, head.centre[1] -.09, head.max[2] + .0004, .0055, .0018, { axis: 'z', seg: 8, res: 1 });
    }
    if (guide) curvedBadge(ATLAS, body, cx, .59, .17, .027, 5);
    else atlasPatch(ATLAS, cx, .59, body.max[2] + .001, .17, .027, 4);
    // Retain each original ivory button in its exact location; add inset marks.
    for (const c of cs.filter(c => c.positions.length === 36 && c.size[0] < .06 && c.max[2] > .14)) {
      const z = (c.buttonFront || c.max[2]) + .0004;
      stroke(BLUE, [[c.centre[0] -.008, c.centre[1], z], [c.centre[0] + .008, c.centre[1], z]], .0012);
    }
    const rearZ = guide ? surface(body, cx, .45, true, .002)[2] : back -.001;
    const backAt = (x, y, lift = .002) => guide ? surface(body, x, y, true, lift) : [x, y, back - lift];
    if (!guide) roundedBox(material(body.colour), cx, .45, rearZ + .003, .22, .19, .008, .008, { seg: 1, res: 1 });
    else {
      const outline = [[-.095, -.095], [.095, -.095], [.11, -.08], [.11, .08], [.095, .095], [-.095, .095], [-.11, .08], [-.11, -.08], [-.095, -.095]];
      stroke(accent, outline.map(([x, y]) => backAt(cx + x, .45 + y)), .0014);
    }
    for (const side of [-1, 1]) for (const sy of [-1, 1]) {
      const p = backAt(cx + side * .088, .45 + sy * .072);
      cylinder(BLUE, ...p, .005, .002, { axis: 'z', seg: 8, res: 1 });
    }
    for (let i = 0; i < 4; i++) stroke(accent, Array.from({ length: 9 }, (_, j) => backAt(cx -.052 + .104 * j / 8, .413 + i * .014)), .0017);
    if (!guide) atlasPatch(ATLAS, cx, .49, rearZ -.0025, .12, .018, 6, '-z');
    // Antenna collar, same-colour lens ring and tiny status marking.
    const aerial = cs.find(c => c.sourceMaterial === 1 && c.min[1] > 1);
    cylinder(IVORY, aerial.centre[0], 1.055, aerial.centre[2], .019, .009, { seg: 12, res: 1 });
    if (guide) {
      for (const wheel of cs.filter(c => c.sourceMaterial === 1 && c.min[1] < .001)) {
        const x = wheel.centre[0] + Math.sign(wheel.centre[0] - cx) * wheel.size[0] * .48;
        cylinder(BLUE, x, .1, wheel.centre[2], .035, .003, { axis: 'x', seg: 16, res: 1 });
        cylinder(IVORY, x, .1, wheel.centre[2], .011, .004, { axis: 'x', seg: 10, res: 1 });
      }
      const line = Array.from({ length: 21 }, (_, i) => surface(head, cx -.21 + .42 * i / 20, .99, true));
      stroke(SEAM, line, .0015);
    }
  }

  // Apply only the tiny catalog rounding correction, keeping every part centred.
  const solids = allParts(), min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k]))), target = [row.w, row.h, row.d];
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  const scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
    p.box = extent(p.positions);
  }
  return { materials, textures: await textures(), bake: { strength: cloud ? .16 : .27, far: cloud ? .045 : .09 } };
}
