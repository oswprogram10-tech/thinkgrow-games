import { roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { source, components } from './_bundle-prp104-source.mjs';
import { mesh, unit, dot, cross, originalPart, ellipsoid, line, torus, disc, cuboid, foliageCone, fit } from './_bundle-prp104-geometry.mjs';
import { sharedTextures } from './_bundle-prp104-textures.mjs';

const near = (a, b) => Math.abs(a - b) < .00001;
const sameColor = (a, b) => a.every((v, k) => near(v, b[k]));
const rgb = c => c.map(x => x / 255).concat(1);
const tone = (c, k) => c.map((v, i) => i === 3 ? v : v * k);
const centre = p => p.min.map((v, k) => (v + p.max[k]) / 2);

function mountainProfile() {
  const m = source('seasonal-reward-backdrop-001'), values = new Map();
  for (const p of m.primitives[0].positions) if (p[1] > 0) values.set(p[0], p[1]);
  const raw = [...values].sort((a, b) => a[0] - b[0]), slopes = raw.map((p, i) => {
    if (!i || i === raw.length - 1) return 0;
    const a = (p[1] - raw[i - 1][1]) / (p[0] - raw[i - 1][0]), b = (raw[i + 1][1] - p[1]) / (raw[i + 1][0] - p[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  const out = [];
  for (let i = 0; i < raw.length - 1; i++) for (let j = 0; j < 4; j++) {
    const t = j / 4, dx = raw[i + 1][0] - raw[i][0];
    out.push([raw[i][0] + t * dx, (2 * t ** 3 - 3 * t * t + 1) * raw[i][1] + (t ** 3 - 2 * t * t + t) * slopes[i] * dx + (-2 * t ** 3 + 3 * t * t) * raw[i + 1][1] + (t ** 3 - t * t) * slopes[i + 1] * dx]);
  }
  out.push(raw.at(-1)); return out;
}

function mountain(row, mats, profile) {
  const polygon = [...profile.map(([x]) => [x, 0]), ...profile.toReversed()], n = polygon.length, count = profile.length, r = .055;
  const normals = polygon.map((p, i) => {
    const a = polygon[(i + n - 1) % n], b = polygon[(i + 1) % n], e0 = unit([p[0] - a[0], p[1] - a[1]]), e1 = unit([b[0] - p[0], b[1] - p[1]]);
    return unit([e0[1] + e1[1], -e0[0] - e1[0]]);
  });
  const rings = [[-1, Math.PI / 2], [-1, Math.PI / 3], [-1, Math.PI / 6], [-1, 0], [1, 0], [1, Math.PI / 6], [1, Math.PI / 3], [1, Math.PI / 2]];
  const P = [], N = [], U = [];
  for (const [sign, a] of rings) for (let i = 0; i < n; i++) {
    const p = polygon[i], normal = normals[i], inset = r * (1 - Math.cos(a));
    P.push(p[0] - normal[0] * inset, p[1] - normal[1] * inset, sign * (row.d / 2 - r + r * Math.sin(a)));
    N.push(normal[0] * Math.cos(a), normal[1] * Math.cos(a), sign * Math.sin(a));
    U.push(p[0] / 2, sign * Math.sin(a));
  }
  for (let material = 0; material < 2; material++) {
    const ps = [], ns = [], us = [], ix = [], map = new Map();
    function vertex(i) { if (!map.has(i)) { map.set(i, ps.length / 3); ps.push(...P.slice(i * 3, i * 3 + 3)); ns.push(...N.slice(i * 3, i * 3 + 3)); us.push(...U.slice(i * 2, i * 2 + 2)); } return map.get(i); }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      if ((i >= count && i < n - 1 ? 0 : 1) !== material) continue;
      const next = (i + 1) % n, a = j * n + i, b = j * n + next, c = (j + 1) * n + next, d = (j + 1) * n + i;
      ix.push(vertex(a), vertex(b), vertex(c), vertex(a), vertex(c), vertex(d));
    }
    mesh(material, ps, ix, ns, us);
  }
  for (const [ring, sign] of [[0, -1], [rings.length - 1, 1]]) {
    const ps = [], ns = [], us = [], ix = [];
    for (let i = 0; i < count; i++) for (const p of [i, n - 1 - i]) {
      const v = P.slice((ring * n + p) * 3, (ring * n + p) * 3 + 3);
      ps.push(...v); ns.push(0, 0, sign); us.push((v[0] + 7) / 14, 1 - v[1] / 4.0693);
    }
    for (let i = 0; i < count - 1; i++) {
      const a = i * 2, b = a + 2;
      ix.push(...(sign > 0 ? [a, b, b + 1, a, b + 1, a + 1] : [a, b + 1, b, a, a + 1, b + 1]));
    }
    mesh(2, ps, ix, ns, us);
  }
  const height = x => {
    const i = profile.findIndex(p => p[0] >= x);
    if (i <= 0) return profile[0][1];
    const a = profile[i - 1], b = profile[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  };
  // Scree clusters stay on the original pale upper surface, below the summits.
  for (const [cx, z] of [[-5.55, .7], [-4.8, -.8], [4.9, .9], [5.75, -.6]]) for (let j = 0; j < 3; j++) {
    const x = cx + j * .12, y = height(x), rx = .075 + j * .011;
    ellipsoid(0, x, y + .017, z + j * .075, rx, .04 + j * .008, .05, { around: 8, rows: 4 });
  }
  // Hairline runoff channels follow the real upper surface, never floating.
  for (const [start, direction, z] of [[-3.65, -1, -.9], [-2.65, 1, .65], [1.1, -1, -.3], [2.7, 1, .85]]) {
    const ps = [], ns = [], us = [], ix = [];
    for (let i = 0; i <= 12; i++) {
      const x = start + direction * i * .12, centreZ = z + Math.sin(i * .45) * .09;
      const slope = (height(x + .005) - height(x - .005)) / .01;
      for (const side of [-1, 1]) { ps.push(x, height(x) + .002, centreZ + side * .007); ns.push(...unit([-slope, 1, 0])); us.push(i / 12, (side + 1) / 2); }
      if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    }
    mesh(3, ps, ix, ns, us, { decal: true });
  }
  return { far: .12, strength: .16, rays: 32 };
}

function botanical(part, column, repeat = false) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    const coord = value => repeat ? ((value % 1) + 1) % 1 : Math.max(0, Math.min(1, value));
    const u = coord(part.uvs[i]), v = coord(part.uvs[i + 1]);
    part.uvs[i] = (column + .015 + u * .97) / 3;
    part.uvs[i + 1] = (2.015 + v * .97) / 3;
  }
  part.botanical = true;
}

function knot(material, x, y, z, scale = 1) {
  const p = torus(material, x, y, z, .024 * scale, .043 * scale, .005 * scale, { segments: 12, sides: 4 });
  return p;
}

function forest(row, sourceModel, parts, materialIndex, extras) {
  const trunks = parts.filter(p => p.vertices.length === 96);
  for (const p of parts) {
    const m = materialIndex(p.vertices[0].color);
    if (p.vertices.length === 96) {
      const c = centre(p), radius = (p.max[0] - p.min[0]) / 2;
      cylinder(m, ...c, radius, p.max[1] - p.min[1], { seg: 12, bevel: .015, res: 10, uv: .24 });
    } else botanical(foliageCone(p, m), 0);
  }
  for (let i = 0; i < trunks.length; i++) {
    const p = trunks[i], [x, , z] = centre(p), wood = materialIndex(p.vertices[0].color);
    // Small radial root flares, bark knots, short twigs and paired cones.
    for (const sign of [-1, 1]) line(wood, [x + sign * .075, .045, z], [x + sign * .20, .004, z + .06], .035, 6);
    knot(extras.bark, x + .012, .35 + i % 3 * .06, z + .103, .65);
    for (const sign of [-1, 1]) {
      const y = .68 + (i % 3) * .1, a = [x + sign * .11, y + .06, z + .04], b = [x + sign * .33, y + .17, z + .15];
      line(wood, a, b, .019, 6);
      ellipsoid(wood, b[0], b[1] - .056, b[2], .048, .09, .046, { around: 8, rows: 5 });
      for (let j = 0; j < 2; j++) line(extras.bark, [b[0] - .035, b[1] - .08 + j * .035, b[2] + .028], [b[0] + .035, b[1] - .06 + j * .035, b[2] + .028], .004, 4);
    }
    const lower = parts[parts.indexOf(p) + 1], c = centre(lower), radius = (lower.max[2] - lower.min[2]) / 2;
    for (const side of [-1, 1]) {
      const anchor = [x + side * .20, lower.min[1] + .19, c[2] + radius * .83];
      const ps = [], ns = [], ix = [];
      for (let j = 0; j < 5; j++) {
        const angle = -.65 + j * .325, dx = Math.sin(angle) * .10, dy = Math.cos(angle) * .10, k = ps.length / 3;
        ps.push(anchor[0] - .006, anchor[1], anchor[2], anchor[0] + .006, anchor[1], anchor[2], anchor[0] + dx, anchor[1] + dy, anchor[2] + .003);
        ns.push(0, 0, 1, 0, 0, 1, 0, 0, 1); ix.push(k, k + 1, k + 2);
      }
      mesh(extras.needle, ps, ix, ns);
    }
  }
  return { far: .14, strength: .23, rays: 32 };
}

function island(row, sourceModel, parts, materialIndex, extras) {
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], m = materialIndex(p.vertices[0].color), c = centre(p);
    if (i < 2) {
      const ground = originalPart(p, m, { smooth: true, uv: .8 });
      botanical(ground, i === 1 ? 2 : 1, true);
    }
    else if (p.vertices.length === 240) {
      const radii = p.max.map((v, k) => (v - p.min[k]) / 2);
      botanical(ellipsoid(m, ...c, ...radii, { around: 16, rows: 8 }), 1);
      // Small attached leaves break up the smooth crown without moving a tree.
      for (const [dx, dy, front] of [[-.24, -.18, 1], [.22, -.10, 1], [.04, -.16, -1]]) {
        const [rx, ry, rz] = radii;
        botanical(ellipsoid(m, c[0] + rx * dx, c[1] + ry * dy, c[2] + rz * front * .95, rx * .16, ry * .11, rz * .10, { around: 6, rows: 4 }), 1);
      }
    }
    else if (p.vertices.length === 96) cylinder(m, ...c, (p.max[0] - p.min[0]) / 2, p.max[1] - p.min[1], { seg: 12, bevel: .015, res: 10, uv: .3 });
    else cuboid(p, m, .024);
  }
  const trunks = parts.filter(p => p.vertices.length === 96);
  for (const trunk of trunks) {
    const [x, , z] = centre(trunk), wood = materialIndex(trunk.vertices[0].color);
    for (const sign of [-1, 1]) line(wood, [x + sign * .06, .79, z], [x + sign * .30, .715, z + .08], .045, 6);
    knot(extras.bark, x, 1.13, z + .139, .8);
  }
  const grass = sourceModel.colors.findIndex(c => c.color[1] > .5);
  // The three original tree groups remain the only trees. Ground details are tiny.
  for (const [i, x, z] of [[0, -3.7, .1], [1, -2.8, 1.1], [2, -.9, 1.2], [3, .7, 1.2], [4, 2.8, .9], [5, 3.6, .3]]) {
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + i, px = x + Math.cos(a) * .045, pz = z + Math.sin(a) * .045;
      ellipsoid(grass, px, .762, pz, .09, .022, .05, { around: 8, rows: 4 });
    }
    if (i % 2 === 0) {
      line(grass, [x + .10, .75, z], [x + .10, .87, z], .01, 5);
      ellipsoid(extras.flower, x + .1, .87, z, .034, .028, .034, { around: 8, rows: 4 });
    }
  }
  return { far: .13, strength: .23, rays: 32 };
}

function ribbonStitches(frame, material) {
  const [w, h, d] = frame.dims;
  for (const sign of [-1, 1]) for (const side of [-1, 1]) for (let j = 0; j < 11; j++) {
    const x = sign * (w / 2 - .004), y = -h / 2 + .009 + j * (h - .023) / 10, z = side * (d / 2 + .00012);
    const corners = [[x - .0005, y - .002, z], [x + .0005, y - .002, z], [x + .0005, y + .002, z], [x - .0005, y + .002, z]].flatMap(frame.place);
    const normal = frame.axes[2].map(v => v * side);
    mesh(material, corners, side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], [...normal, ...normal, ...normal, ...normal], [0, 0, 1, 0, 1, 1, 0, 1], { decal: true });
  }
}

function star(component, material) {
  const c = centre(component), z0 = component.min[2], z1 = component.max[2], points = new Map();
  for (const v of component.vertices) if (near(v.position[2], z1)) points.set(v.position.slice(0, 2).map(x => x.toFixed(5)).join(','), v.position.slice(0, 2));
  const pts = [...points.values()].filter(p => Math.hypot(p[0] - c[0], p[1] - c[1]) > .01).sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
  const P = [], N = [], U = [], I = [], n = pts.length;
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], a = pts[(i + n - 1) % n];
    const out = unit([q[1] - a[1], a[0] - q[0]]), inset = j === 0 || j === 3 ? .0023 : 0;
    P.push(p[0] - out[0] * inset, p[1] - out[1] * inset, [z0, z0 + .0023, z1 - .0023, z1][j]);
    N.push(...unit([out[0] * .8, out[1] * .8, j === 0 ? -1 : j === 3 ? 1 : 0])); U.push(i / n, j / 3);
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n);
  }
  mesh(material, P, I, N, U);
  const ps = [c[0], c[1], z1], ns = [0, 0, 1], us = [.5, .5], ix = [];
  for (let i = 0; i < n; i++) { const p = P.slice((3 * n + i) * 3, (3 * n + i) * 3 + 3); ps.push(...p); ns.push(0, 0, 1); us.push(.5 + p[0] * 5, .5 + (p[1] - c[1]) * 5); ix.push(0, i + 1, (i + 1) % n + 1); }
  mesh(material, ps, ix, ns, us);
}

function badge(row, sourceModel, parts, materialIndex, extras) {
  const outer = parts.find(p => near(p.min[0], -.14)), inner = parts[0], centerY = (outer.min[1] + outer.max[1]) / 2;
  const gold = materialIndex(outer.vertices[0].color), cream = materialIndex(inner.vertices[0].color);
  const ribbons = parts.filter(p => p.min[1] > .24 && p.max[1] > .48);
  const kind = row.short.endsWith('002') ? 0 : row.short.endsWith('003') ? 1 : 2;
  const backZ = outer.min[2], frontZ = outer.max[2];
  for (const p of ribbons) ribbonStitches(cuboid(p, materialIndex(p.vertices[0].color), .0015), extras.stitch);
  disc(gold, 0, centerY, backZ + .0035, frontZ, .14, (outer.max[1] - outer.min[1]) / 2, { bevel: .0028, segments: 56, backMaterial: extras.back, backCell: [kind, 1] });
  disc(cream, 0, centerY, inner.min[2], inner.max[2], .118, (inner.max[1] - inner.min[1]) / 2, { bevel: .0015, segments: 56, frontMaterial: extras.front, frontCell: [kind, 0] });
  torus(gold, 0, centerY, frontZ + .0017, .125, .123, .00145, { segments: 56, sides: 5 });
  torus(gold, 0, centerY, backZ + .0032, .128, .1258, .0011, { segments: 56, sides: 5 });
  // Rolled edge marks follow the original gold rim rather than changing its colour.
  for (let i = 0; i < 28; i++) {
    const a = Math.PI * 2 * i / 28;
    ellipsoid(gold, .133 * Math.cos(a), centerY + .1308 * Math.sin(a), frontZ + .0004, .0015, .0015, .0011, { around: 6, rows: 3 });
  }
  const ry = (outer.max[1] - outer.min[1]) / 2;
  // Fine cast-metal reeding remains on the existing outer gold edge.
  for (let i = 0; i < 40; i++) {
    const a = (i + .5) * Math.PI * 2 / 40, half = .0022, z0 = backZ + .007, z1 = frontZ - .004;
    const point = (angle, z) => [.140015 * Math.cos(angle), centerY + (ry + .000015) * Math.sin(angle), z];
    const normal = unit([Math.cos(a), Math.sin(a), 0]);
    mesh(extras.reed, [...point(a - half, z0), ...point(a + half, z0), ...point(a + half, z1), ...point(a - half, z1)], [0, 1, 2, 0, 2, 3], [...normal, ...normal, ...normal, ...normal]);
  }
  // A real rear pin: barrel, shaft and retaining hook, inside the original depth.
  const pinY = centerY + .021;
  line(gold, [-.052, pinY, backZ + .0017], [.051, pinY, backZ + .0017], .0014, 6);
  for (const x of [-.053, .049]) {
    roundedBox(gold, x, pinY, backZ + .0028, .008, .014, .0035, .0014, { seg: 1, res: 10 });
    line(gold, [x - .004, pinY, backZ + .0015], [x + .004, pinY, backZ + .0015], .0024, 6);
  }
  roundedBox(gold, 0, .269, (ribbons[0].min[2] + ribbons[0].max[2]) / 2, .034, .012, .018, .004, { seg: 2, res: 10 });
  if (kind === 0) {
    const p = parts.find(p => p.vertices.length === 120);
    star(p, materialIndex(p.vertices[0].color));
    disc(gold, 0, centerY + .002, p.max[2] - .0017, p.max[2] - .0002, .007, .007, { bevel: .0004, segments: 16 });
  } else if (kind === 1) {
    const rings = parts.filter(p => p.vertices.length === 468);
    for (let i = 0; i < rings.length; i++) {
      const p = rings[i], c = centre(p), tube = .0087;
      torus(materialIndex(p.vertices[0].color), c[0], c[1], c[2], (p.max[0] - p.min[0]) / 2 - tube, (p.max[1] - p.min[1]) / 2 - tube, tube, { segments: 40, sides: 8 });
    }
  } else {
    const covers = parts.filter(p => p.vertices.length === 36 && p.max[1] < .2);
    for (const p of covers) {
      const isPage = near(p.max[2], sourceModel.bounds.max[2]);
      cuboid(p, materialIndex(p.vertices[0].color), isPage ? .001 : .002);
      if (isPage) {
        for (let j = 0; j < 5; j++) {
          const w = (p.max[0] - p.min[0]) * (j === 4 ? .49 : .73), x = centre(p)[0], y = p.max[1] - .018 - j * .0105;
          roundedBox(extras.print, x, y, p.max[2] + .00005, w, .00065, .00025, .0001, { seg: 1, res: 10 });
        }
        const x = p.max[0] - .002, y = p.max[1] - .002, z = p.max[2] + .0001;
        mesh(extras.fold, [x - .008, y, z, x, y - .009, z, x - .008, y - .009, z + .00012], [0, 1, 2], [0, 0, 1, 0, 0, 1, 0, 0, 1]);
      }
    }
    line(gold, [0, .085, .027], [0, .174, .027], .0013, 6);
    const orange = materialIndex(modelColor(parts, c => c[0] > .8 && c[1] < .5));
    mesh(orange, [.034, .125, .0352, .041, .125, .0352, .041, .079, .0352, .0375, .083, .0352, .034, .079, .0352], [0, 1, 2, 0, 2, 3, 0, 3, 4], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  }
  return { far: .018, strength: .21, rays: 32 };
}

const modelColor = (parts, test) => {
  const part = parts.find(p => test(p.vertices[0].color));
  if (!part) throw Error('Missing original detail colour');
  return part.vertices[0].color;
};

export default async function make(row) {
  const model = source(row.short), parts = components(model), profile = mountainProfile();
  const materialIndex = color => {
    const index = model.colors.findIndex(c => sameColor(c.color, color));
    if (index < 0) throw Error('Original colour missing');
    return index;
  };
  const materials = model.colors.map((c, i) => ({ name: `Original ${row.short} colour ${i + 1}`, color: c.color, texture: 0 }));
  const add = (name, color, texture) => { materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); return materials.length - 1; };
  const isBadge = row.short.includes('badge');
  let bake;
  if (isBadge) {
    const outer = parts.find(p => near(p.min[0], -.14)), inner = parts[0];
    const goldColor = outer.vertices[0].color, creamColor = inner.vertices[0].color;
    for (const p of parts) {
      const index = materialIndex(p.vertices[0].color);
      materials[index].texture = p.max[1] > .48 ? 2 : sameColor(goldColor, p.vertices[0].color) ? 3 : 0;
    }
    const extras = {
      stitch: add('Fine stitched ribbon edges', tone(creamColor, .87)),
      front: add('Korean award engraving', creamColor, 4),
      back: add('Korean reverse dedication', goldColor, 4),
      print: add('Printed page rules', tone(goldColor, .75)),
      fold: add('Ivory page corner folds', tone(creamColor, .96)),
      reed: add('Gold rim reeding', tone(goldColor, .87)),
    };
    bake = badge(row, model, parts, materialIndex, extras);
  } else if (row.short.endsWith('001')) {
    materials[0].texture = 0; materials[1].texture = 0;
    add('Original blue-grey face with engraved contours', model.colors[1].color, 5);
    add('Pale upper slope runoff etching', tone(model.colors[0].color, .89));
    bake = mountain(row, materials, profile);
  } else {
    const wood = model.colors.findIndex(c => c.color[0] > .5 && c.color[1] < .4);
    materials[wood].texture = 1;
    materials.forEach((m, i) => { if (i !== wood) m.texture = 4; });
    const green = model.colors.find(c => c.color[0] < .25 && c.color[1] > .3).color;
    const extras = { bark: add('Subtle bark knots and cone scales', tone(model.colors[wood].color, .75), 1), flower: add('Tiny butter wildflower centres', rgb(PALETTE.butter)), needle: add('Pine needle fans', tone(green, .87)) };
    bake = row.short.endsWith('002') ? forest(row, model, parts, materialIndex, extras) : island(row, model, parts, materialIndex, extras);
  }
  if (!isBadge && !row.short.endsWith('001')) for (const part of allParts()) {
    if (materials[part.material].texture === 4 && !part.botanical) botanical(part, row.short.endsWith('003') ? 1 : 0);
  }
  fit(row);
  const pointCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 10000) throw Error(`Bundle geometry budget exceeded: ${pointCount}`);
  return { materials, textures: await sharedTextures(profile), bake };
}
