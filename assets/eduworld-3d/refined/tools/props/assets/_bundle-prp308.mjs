// Three original arrangements: two-tier shelf, three-rock table, round stand.
// Shared textures and modelling helpers; every variant reads its OWN source GLB.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { original, bounds } from './_bundle-prp308-source.mjs';
import { surfaces, cardUV } from './_bundle-prp308-surfaces.mjs';

const LOW = { seg: 1, res: 2, uv: .5 };

function context(source) {
  const materials = [], cache = new Map();
  const material = (name, color, texture) => {
    const key = color.join(',') + ':' + texture;
    if (!cache.has(key)) {
      cache.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    }
    return cache.get(key);
  };
  const from = (part, texture, color = part.rgb, factor = 1) => {
    const pbr = part.definition.pbrMetallicRoughness;
    const metal = pbr.metallicFactor > .3 ? 1 - pbr.metallicFactor : 1;
    return material(part.definition.name + ' · ' + color.map((v) => Math.round(v * 255)).join('/'),
      color.map((v, k) => Math.min(1, v * pbr.baseColorFactor[k] * metal * factor)), texture);
  };
  const woodPart = source.parts.find((p) => p.primitive === 0 && p.rgb[0] > .5 && p.rgb[1] < .5);
  const wood = from(woodPart, 0), seam = from(woodPart, 0, woodPart.rgb, .77);
  const wear = from(woodPart, 0, woodPart.rgb, 1.10);
  const hardware = material('Recessed steel fixings', PALETTE.steel.map((v) => (v / 255) * .34), 5);
  const slot = material('Screw slots', PALETTE.charcoal.map((v) => (v / 255) * .2));
  const labels = material('Korean specimen cards · shared atlas', [1, 1, 1], 2);
  const card = (index, x, y, z, w, h, facing = '+z') => cardUV(decal(labels, x, y, z, w, h, facing), index);
  return { materials, material, from, wood, seam, wear, hardware, slot, labels, card };
}

function soften(part, material, radius = .006, options = LOW) {
  const [x, y, z] = part.center, [w, h, d] = part.size;
  return roundedBox(material, x, y, z, w, h, d, Math.min(radius, w / 5, h / 5, d / 5), options);
}

function addMesh(material, positions, normals, uvs, indices) {
  const b = bounds(Array.from({ length: positions.length / 3 }, (_, i) => positions.slice(i * 3, i * 3 + 3)));
  const part = { material, positions, normals, uvs, indices, box: { min: b.min, max: b.max } };
  allParts().push(part);
  return part;
}

function specimen(part, ctx, texture) {
  // Separate the original per-face colours, weld only identical vertices. No
  // positions, normals, crystal counts, tip shapes, or lesson bands are redrawn.
  const groups = new Map();
  for (const tri of part.triangles) {
    const color = part.colors[tri[0]].slice(0, 3), key = color.join(',');
    if (!groups.has(key)) groups.set(key, { color, triangles: [] });
    groups.get(key).triangles.push(tri);
  }
  for (const { color, triangles } of groups.values()) {
    const P = [], N = [], U = [], I = [], seen = new Map();
    for (const tri of triangles) for (const i of tri) {
      const p = part.positions[i], n = part.normals[i], key = [...p, ...n].join(',');
      if (!seen.has(key)) {
        seen.set(key, P.length / 3); P.push(...p); N.push(...n);
        U.push((p[0] + p[2]) * 7, p[1] * 4);
      }
      I.push(seen.get(key));
    }
    addMesh(ctx.from(part, texture, color), P, N, U, I);
  }
}

function screw(ctx, x, y, z, radius = .004, facing = '+z') {
  // A recessed screw face is enough at this scale; no expensive hidden barrel.
  const P = [x, y, z], N = [], U = [.5, .5], I = [], seg = 10;
  const n = facing === 'up' ? [0, 1, 0] : [0, 0, facing === '-z' ? -1 : 1];
  N.push(...n);
  for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg, dx = Math.cos(a) * radius, dy = Math.sin(a) * radius;
    P.push(x + dx, y + (facing === 'up' ? 0 : dy), z + (facing === 'up' ? -dy : 0));
    N.push(...n); U.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
    if (i < seg) I.push(...(facing === '-z' ? [0, i + 2, i + 1] : [0, i + 1, i + 2]));
  }
  addMesh(ctx.hardware, P, N, U, I);
  if (facing === 'up') box(ctx.slot, x, y + .00012, z, radius * 1.1, .0002, radius * .18);
  else box(ctx.slot, x, y, z + n[2] * .00012, radius * 1.1, radius * .18, .0002);
}

function ring(mat, x, y, z, outer, inner, facing = 'up', seg = 32) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) for (const r of [inner, outer]) {
    const a = i * Math.PI * 2 / seg, dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    P.push(x + dx, y + (facing === 'up' ? 0 : dz), z + (facing === 'up' ? -dz : 0));
    N.push(0, facing === 'up' ? 1 : 0, facing === 'up' ? 0 : 1); U.push(dx, dz);
  }
  for (let i = 0; i < seg; i++) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  return addMesh(mat, P, N, U, I);
}

function shelf(source, ctx) {
  const paint = source.parts.filter((p) => p.primitive === 0);
  for (const p of paint) {
    const isWood = p.rgb[0] > .5, big = p.size[1] > .5;
    const refined = soften(p, ctx.from(p, isWood ? 0 : 1), big ? .014 : .009,
      { seg: big ? 2 : 1, res: big ? .4 : .36, uv: 1 });
    // Recess the boards six tenths of a millimetre so labels and fixings fit
    // inside the original overall depth without shifting the specimens.
    if (p.index >= 3) transform(refined, { move: [0, 0, -.0006] });
  }
  const metals = source.parts.filter((p) => p.primitive === 1);
  for (const p of metals.filter((p) => p.rgb[0] < .1)) {
    soften(p, ctx.from(p, 5), .003);
    screw(ctx, p.center[0], .135, p.max[2] + .0002, .004);
  }
  for (const p of metals.filter((p) => p.rgb[0] > .1)) specimen(p, ctx, 5);
  for (const p of source.parts.filter((p) => p.primitive === 2)) specimen(p, ctx, 3);

  const back = paint[0], shelves = paint.slice(3), front = shelves[0].max[2] - .0007;
  ctx.card(0, 0, 1.166, back.max[2] + .0004, .57, .12);
  ctx.card(7, .08, .692, back.max[2] + .0004, .40, .067);
  const arrangements = [[[-.32, 1], [0, 2], [.34, 3]], [[-.34, 2], [0, 3], [.35, 1]]];
  shelves.forEach((s, index) => {
    // A narrow edge-banding joint follows the existing warm wooden shelf.
    box(ctx.seam, 0, s.min[1] + .009, front + .00025, s.size[0] - .034, .0014, .0002);
    for (const [x, label] of arrangements[index]) {
      ctx.card(label, x, s.center[1] + .005, front + .0003, .215, .044);
      // Discreet wooden mounting pads bridge the originals' tiny specimen gaps.
      const padH = label === 3 ? .0075 : .00265;
      roundedBox(ctx.wood, x, s.max[1] + padH / 2, .116, .195, padH, .19, .0012, LOW);
    }
    for (const x of [-.493, .493]) {
      screw(ctx, x, s.center[1] + .006, front + .0005);
      const y = s.min[1] - .018, z = back.max[2] + .018;
      roundedBox(ctx.hardware, x * .86, y, z, .036, .04, .032, .003, LOW);
      screw(ctx, x * .86, y - .003, z + .0162, .003);
    }
    for (const x of [-.46, .462]) box(ctx.wear, x, s.min[1] + .022, front + .00032, .016, .0011, .00015);
  });
  for (const foot of paint.slice(1, 3)) {
    const m = ctx.from(foot, 1, foot.rgb, .88);
    box(m, foot.center[0], .012, foot.max[2] + .0001, foot.size[0] - .018, .0018, .0004);
    for (const dx of [-.064, .064]) screw(ctx, foot.center[0] + dx, foot.max[1] + .0002, -.213, .005, 'up');
  }
  // Flush rear fasteners and an inventory plate make the back equally finished.
  for (const x of [-.48, .48]) for (const y of [.22, .72, 1.21]) screw(ctx, x, y, back.min[2] - .0002, .0045, '-z');
  ctx.card(8, -.24, .26, back.min[2] - .0004, .27, .0675, '-z');
  // Fine cabinetmaker's joints at the back edges retain the original wood tone.
  for (const x of [-.516, .516]) box(ctx.seam, x, back.center[1], back.min[2] - .00015, .0012, back.size[1] - .056, .00035);
}

function table(source, ctx) {
  const paint = source.parts.filter((p) => p.primitive === 0);
  for (const p of paint) {
    const isWood = p.index === 4;
    soften(p, ctx.from(p, isWood ? 0 : 1), p.index < 4 ? .009 : .006,
      { seg: 1, res: p.index === 4 ? .4 : 2, uv: .8 });
  }
  const legs = source.parts.filter((p) => p.primitive === 1);
  for (const p of legs) {
    const mat = ctx.from(p, 5);
    soften(p, mat, .0035);
    roundedBox(mat, p.center[0], .21, p.center[2], .057, .017, .057, .004, LOW);
    screw(ctx, p.center[0], .21, p.center[2] + .0287, .0035);
  }
  for (const p of source.parts.filter((p) => p.primitive === 2)) specimen(p, ctx, p.size[0] > .19 ? 4 : 1);
  const top = paint[4];
  ctx.card(10, 0, top.center[1], top.max[2] + .0005, .28, .052);
  for (const x of [-.48, .48]) for (const z of [-.273, .273]) screw(ctx, x, .29525, z, .0045, 'up');
  for (const [i, p] of paint.slice(6).entries()) {
    ctx.card(i + 4, p.center[0], p.max[1] + .0003, .149, .222, .057, 'up');
    ctx.card(i + 12, p.center[0], p.center[1], p.max[2] + .0003, .072, .033);
    for (const side of [-1, 1]) roundedBox(ctx.hardware, p.center[0] + side * .109, p.max[1] + .0008, .149,
      .007, .002, .012, .0006, LOW);
    // Ivory lips remain ivory; this is an inset seam in the same material.
    const seam = ctx.from(p, 1, p.rgb, .88);
    box(seam, p.center[0], p.min[1] + .008, p.max[2] + .0001, p.size[0] - .017, .0011, .0004);
  }
  for (const p of paint.slice(0, 4)) {
    const m = ctx.from(p, 1, p.rgb, 1.2);
    box(m, p.center[0], .012, p.max[2] + .0001, .065, .0018, .0004);
  }
  box(ctx.seam, 0, .228, top.max[2] + .0001, .995, .0015, .0004);
  for (const x of [-.481, .481]) screw(ctx, x, .252, top.max[2] + .0005, .0045);
  for (const x of [-.456, .445]) box(ctx.wear, x, .271, top.max[2] + .0002, .022, .001, .0002);
  ctx.card(8, 0, .25, top.min[2] - .0004, .28, .05, '-z');
}

function turntable(source, ctx) {
  const paint = source.parts.filter((p) => p.primitive === 0), base = paint[0], disk = paint[1];
  const baseMat = ctx.from(base, 1);
  soften(base, baseMat, .008, { seg: 2, res: .45, uv: .7 });
  cylinder(ctx.wood, ...disk.center, disk.size[0] / 2, disk.size[1], { seg: 32, bevel: .003, res: 1, uv: .7 });
  const metals = source.parts.filter((p) => p.primitive === 1), post = metals[0], postMat = ctx.from(post, 5);
  cylinder(postMat, ...post.center, post.size[0] / 2, post.size[1], { seg: 16, bevel: .002, res: 1 });
  // Bearing collars join the original full-width post to its plate and disk.
  cylinder(postMat, 0, post.min[1] + .005, 0, .043, .01, { seg: 16, res: 1 });
  cylinder(postMat, 0, post.max[1] - .004, 0, .044, .01, { seg: 16, res: 1 });
  ring(ctx.hardware, 0, base.max[1] + .0002, 0, .051, .043);
  screw(ctx, 0, .12, post.max[2] + .0002, .0034);
  for (const p of metals.slice(1)) specimen(p, ctx, 5);
  for (const p of source.parts.filter((p) => p.primitive === 2)) specimen(p, ctx, 3);
  const y = disk.max[1];
  // A slim edge-banding joint sits on the outside of the existing wooden disk.
  cylinder(ctx.seam, 0, disk.min[1] + .009, 0, disk.size[0] / 2 + .0001, .0014,
    { seg: 32, caps: false, res: 1, uv: .7 });
  // Preserve the exact specimen elevations, supporting the original small gaps.
  const clusters = [
    source.parts.filter((p) => p.primitive === 2 && p.rgb[0] > .5),
    source.parts.filter((p) => p.primitive === 2 && p.rgb[0] < .5),
    metals.slice(1),
  ];
  for (const cluster of clusters) {
    const b = bounds(cluster.flatMap((p) => p.positions)), gap = b.min[1] - y;
    roundedBox(ctx.wood, b.center[0], y + gap / 2, b.center[2], b.size[0] + .006, gap + .00005, b.size[2] + .006, .0003, LOW);
  }
  ctx.card(1, .178, y + .00035, .098, .15, .044, 'up');
  ctx.card(2, -.095, y + .00035, .252, .145, .041, 'up');
  ctx.card(3, -.105, y + .00035, -.063, .145, .042, 'up');
  ctx.card(11, 0, base.max[1] + .0003, .224, .36, .067, 'up');
  for (const x of [-.295, .295]) for (const z of [-.228, .228]) screw(ctx, x, base.max[1] + .0003, z, .0045, 'up');
  const seam = ctx.from(base, 1, base.rgb, .86);
  box(seam, 0, .014, base.max[2] + .00015, base.size[0] - .031, .0017, .0005);
  const baseWear = ctx.from(base, 1, base.rgb, 1.10);
  for (const x of [-.302, .279]) box(baseWear, x, .049, base.max[2] + .00017, .017, .0013, .0002);
  ctx.card(8, 0, .036, base.min[2] - .00035, .24, .037, '-z');
}

function fit(row) {
  const parts = allParts(), model = parts.map((p) => bounds(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3))));
  const min = [0, 1, 2].map((k) => Math.min(...model.map((b) => b.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...model.map((b) => b.max[k])));
  const scale = [row.w, row.h, row.d].map((size, k) => size / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - origin[i % 3]) * scale[i % 3];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]), max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
}

export default async function make(row) {
  const source = original(row), ctx = context(source), variant = Number(row.short.slice(-3));
  if (variant === 1) shelf(source, ctx);
  else if (variant === 2) table(source, ctx);
  else if (variant === 3) turntable(source, ctx);
  else throw Error('Unknown rock and mineral variant: ' + row.short);
  fit(row);
  return { materials: ctx.materials, textures: await surfaces(), bake: { strength: .12 } };
}
