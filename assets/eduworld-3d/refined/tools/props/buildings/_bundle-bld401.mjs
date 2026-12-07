import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld401-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices, repeat = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((p, i) => p - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(t => t / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[1] + p[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function polygonDeck(M, f) {
  const front = f.d / 2, back = -f.d / 2, hw = f.w / 2, clip = .42, yTop = f.deckY + .075, yBottom = f.deckY - .075;
  const outline = [
    [-hw + clip, yTop, front], [hw - clip, yTop, front],
    [hw, yTop, front - .55], [hw, yTop, back], [-hw, yTop, back], [-hw, yTop, front - .55],
  ];
  face(M.deck, outline, .8);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    face(M.deck, [a, [a[0], yBottom, a[2]], [b[0], yBottom, b[2]], b], .8);
  }
  // A faceted, clipped bow and tapering lower hull remain visible below the timber deck.
  const top = [
    [-1.34, yBottom, -1.96], [1.34, yBottom, -1.96], [1.34, yBottom, 1.85],
    [.74, yBottom, 2.48], [-.74, yBottom, 2.48], [-1.34, yBottom, 1.85],
  ];
  const bottom = [
    [-1.06, .07, -1.79], [1.06, .07, -1.79], [1.06, .07, 1.73],
    [.44, .07, 2.21], [-.44, .07, 2.21], [-1.06, .07, 1.73],
  ];
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length;
    face(M.hull, [top[i], top[j], bottom[j], bottom[i]], 1.2);
  }
  face(M.hull, [...bottom].reverse(), 1.2);
  // Clear low waterline strakes at the long sides and clipped bow strengthen the source's boat silhouette.
  for (const x of [-1.30, 1.30]) box(M.hull, x, .235, .175, .20, .39, 4.15);
  box(M.hull, 0, .235, 2.39, 1.56, .39, .16);
  box(M.hull, 0, .235, -1.83, 2.34, .39, .14);
}

function local(x, y, z, angle, make) {
  const first = allParts().length; make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(M, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 128) {
  const part = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function smallLabel(M, x, y, z, w, h, facing = '+z') {
  const part = decal(M.labels, x, y, z, w, h, facing);
  return part;
}

function form(row, kind) {
  const w = row.w, d = row.d, edge = d / 2;
  if (kind === 5) return { kind, w, d, edge, bodyW: 3.42, bodyD: 4.02, bodyZ: -.12, deckY: .49, eave: 2.30, roofW: 3.86, roofD: 4.48, ridge: row.h };
  if (kind === 6) return { kind, w, d, edge, bodyW: 2.54, bodyD: 3.86, bodyZ: -.12, deckY: .48, eave: 2.05, roofW: 2.84, roofD: 4.28, ridge: row.h };
  if (kind === 7) return { kind, w, d, edge, bodyW: 3.42, bodyD: 4.02, bodyZ: -.12, deckY: .49, eave: 2.38, roofW: 3.86, roofD: 4.48, ridge: 3.15, ridgeFinal: row.h };
  return { kind, w, d, edge, bodyW: 3.58, bodyD: 5.36, bodyZ: -.35, deckY: 2.18, eave: 4.22, roofW: 3.98, roofD: 5.76, ridge: row.h, tall: true, gable: true };
}

function hipRoof(M, f) {
  const x = 0, z = f.bodyZ, hw = f.roofW / 2, hd = f.roofD / 2, e = f.eave, r = f.ridge;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd], bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  // water-008 keeps the original's straight gable (ridge across the full width, slate gable ends; main review).
  const rl = [-hw * (f.gable ? 1 : .48), r, z], rr = [hw * (f.gable ? 1 : .48), r, z];
  face(M.slate, [fl, fr, rr, rl], 1.6); face(M.slate, [br, bl, rl, rr], 1.6);
  face(M.slate, [bl, fl, rl], 1.6); face(M.slate, [fr, br, rr], 1.6);
  for (const s of [-1, 1]) {
    box(M.slate, 0, e - .025, z + s * hd, f.roofW, .11, .10);
    box(M.slate, s * hw, e - .025, z, .10, .11, f.roofD);
  }
  // The source has a clean hipped cap. A low vent adds life without changing its silhouette.
  const vz = z - f.roofD * .22, vy = e + (r - e) * .23;
  box(M.metal, f.bodyW * .22, vy + .05, vz, .42, .16, .28);
  box(M.slate, f.bodyW * .22, vy + .145, vz, .48, .035, .33);
  for (let i = 0; i < 3; i++) box(M.dark, f.bodyW * .22 - .12 + i * .12, vy + .05, vz + .145, .025, .08, .012);
}

function shell(M, f) {
  const bottom = f.tall ? 2.20 : f.deckY + .12, top = f.eave;
  if (!f.tall) {
    box(M.wall, 0, (bottom + top) / 2, f.bodyZ, f.bodyW, top - bottom, f.bodyD);
  } else {
    box(M.wall, 0, (bottom + top) / 2, f.bodyZ, f.bodyW, top - bottom, f.bodyD);
  }
  // A full-width warm platform remains visible around every dwelling, as in the originals.
  const deckBack = -f.d / 2, deckFront = f.bodyZ + f.bodyD / 2 + .15;
  if (f.kind === 5) {
    box(M.deck, 0, f.deckY, (deckBack + deckFront) / 2, f.w, .16, deckFront - deckBack);
    for (const x of [-1.45, 1.45]) roundedBox(M.float, x, .22, (deckBack + deckFront) / 2, 1.00, .44, deckFront - deckBack - .10, .06, { seg: 1, res: .5 });
  } else if (f.kind === 6) {
    polygonDeck(M, f);
  } else if (f.kind === 7) {
    box(M.deck, 0, f.deckY, (deckBack + deckFront) / 2, f.w, .16, deckFront - deckBack);
    for (const x of [-1.48, 1.48]) roundedBox(M.float, x, .22, (deckBack + deckFront) / 2, 1.00, .44, deckFront - deckBack - .10, .06, { seg: 1, res: .5 });
  } else {
    const deckFront = f.bodyZ + f.bodyD / 2 + .15, deckBack = -f.d / 2;
    box(M.deck, 0, f.deckY, (deckFront + deckBack) / 2, f.w, .16, deckFront - deckBack);
    // Four structural piers and the original diagonal bracing under the elevated house.
    const back = f.bodyZ - f.bodyD / 2 + .12, front = deckFront - .12;
    for (const x of [-1.84, 1.84]) for (const z of [back, front]) {
      box(M.pier, x, f.deckY / 2, z, .18, f.deckY, .18);
      box(M.brass, x, .10, z, .19, .06, .19);
    }
    for (const x of [-1.78, 1.78]) {
      brace(M, x, .12, back + .08, f.deckY - .12, front - .08, .085);
      brace(M, x, .12, front - .08, f.deckY - .12, back + .08, .085);
    }
  }
}

function brace(M, x, y, z, targetY, targetZ, width = .055) {
  const dz = targetZ - z, dy = targetY - y, len = Math.hypot(dy, dz);
  const p = box(M.pier, x, y + dy / 2, z + dz / 2, width, len, width);
  transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, about: [x, y + dy / 2, z + dz / 2] });
}

function window(M, x, y, z, w, h, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .048, w - .12, h - .12, .035);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .032), 0, .02, .064, h, .07);
      box(M.trim, 0, s * (h / 2 - .032), .02, w - .12, .064, .07);
    }
    box(M.trim, 0, 0, .073, .032, h - .12, .022);
    box(M.trim, 0, -.045, .073, w - .12, .032, .022);
    // A small silhouette behind the clean jade pane makes the house feel inhabited.
    box(M.curtain, -w * .28, .02, .015, .07, h - .25, .012);
    box(M.shelf, 0, -h * .29, .012, w - .22, .035, .025);
    if (scene % 2 === 0) {
      box(M.screen, w * .18, -.02, .015, .18, .14, .012);
      box(M.dark, w * .18, -.12, .015, .028, .08, .018);
    } else {
      box(M.pot, -w * .18, -.05, .015, .10, .11, .045);
      box(M.leaf, -w * .18, .05, .015, .14, .16, .04);
    }
  });
}

function door(M, f) {
  const x = 0, front = f.bodyZ + f.bodyD / 2 + .035;
  const y0 = f.kind === 8 ? f.deckY + .08 : f.deckY + .08, h = f.kind === 8 ? 1.82 : 1.62;
  local(x, y0 + h / 2, front, 0, () => {
    box(M.door, 0, 0, .025, f.kind === 8 ? .82 : .78, h, .07);
    for (const s of [-1, 1]) box(M.trim, s * .44, 0, .006, .07, h + .10, .10);
    box(M.trim, 0, h / 2 + .05, .006, .95, .07, .10);
    for (const s of [-1, 1]) box(M.glass, s * .18, .18, .064, .21, .38, .018);
    box(M.brass, .27, -.03, .074, .025, .19, .03);
    box(M.brass, 0, -.17, .075, .38, .025, .018);
    box(M.step, 0, -.06, -.12, f.kind === 8 ? 1.04 : .94, .10, .28);
  });
  // The entrance marker is an approach point just outside the catalogue footprint.
  const signY = y0 + h + .12, signZ = front + .055;
  box(M.accent, 0, signY, signZ, 1.16, .20, .045);
  label(M, [0, 0, 512, 128], 0, signY, signZ + .027, 1.08, .16);
  box(M.light, .58, signY - .02, front + .04, .12, .17, .10);
  box(M.lamp, .58, signY - .02, front + .075, .07, .09, .014);
}

function frontWindows(M, f) {
  const y = f.kind === 8 ? 3.16 : 1.44, h = f.kind === 8 ? 1.22 : 1.20;
  const z = f.bodyZ + f.bodyD / 2 + .035;
  const xs = f.kind === 6 ? [-.78, .78] : [-1.02, 1.02];
  for (let i = 0; i < xs.length; i++) window(M, xs[i], y, z, f.kind === 6 ? .76 : .82, h, 0, i);
  // Side windows are kept on both long sides like the originals.
  const sideY = f.kind === 8 ? 3.18 : 1.45;
  for (const sx of [-1, 1]) for (const zoff of [-.92, .92]) {
    const x = sx * (f.bodyW / 2 + .006), zz = f.bodyZ + zoff;
    window(M, x, sideY, zz, .78, f.kind === 8 ? 1.16 : 1.18, sx > 0 ? 90 : -90, 1);
  }
  const back = f.kind === 8 ? f.bodyZ - f.bodyD / 2 : f.bodyZ - f.bodyD / 2 - .006;
  window(M, -.85, sideY, back, .76, f.kind === 8 ? 1.14 : 1.16, 180, 0);
  window(M, .85, sideY, back, .76, f.kind === 8 ? 1.14 : 1.16, 180, 1);
}

function railing(M, f) {
  const raised = f.kind === 8;
  const frontZ = f.bodyZ + f.bodyD / 2 + .03;
  const backZ = raised ? -f.d / 2 + .13 : -f.d / 2 + .12;
  const top = f.deckY + .64, bottom = f.deckY + .10, gap = raised ? 1.18 : 1.08;
  const post = (x, z) => box(M.rail, x, (bottom + top) / 2, z, .055, top - bottom, .055);
  const rail = (x, z, w, d) => box(M.rail, x, top, z, w, .055, d);
  // Split the front guard at the stair landing and keep both long side rails continuous.
  for (const s of [-1, 1]) {
    const span = f.w / 2 - gap / 2, cx = s * (gap / 2 + span / 2);
    rail(cx, frontZ, span, .055);
    post(s * (gap / 2 + .04), frontZ); post(s * (f.w / 2 - .12), frontZ);
    const length = Math.max(.25, frontZ - backZ), center = (frontZ + backZ) / 2;
    rail(s * (f.w / 2 - .12), center, .055, length);
    post(s * (f.w / 2 - .12), center);
    const count = Math.max(2, Math.floor(length / .38));
    for (let i = 1; i <= count; i++) post(s * (f.w / 2 - .12), backZ + i * length / (count + 1));
  }
  rail(0, backZ, f.w - .24, .055);
  post(-f.w / 2 + .12, backZ); post(f.w / 2 - .12, backZ);
  const count = Math.floor((f.w - .24) / .4);
  for (let i = 1; i <= count; i++) post(-f.w / 2 + .12 + i * (f.w - .24) / (count + 1), backZ);
}

function canopy(M, f) {
  const front = f.bodyZ + f.bodyD / 2;
  const y = f.kind === 8 ? f.deckY + .92 : f.deckY + 1.84;
  const p = box(M.slate, 0, y, front - .13, f.kind === 8 ? 1.34 : 1.16, .09, .42);
  transform(p, { rotX: -10, about: [0, y, front - .13] });
  for (const s of [-1, 1]) box(M.trim, s * (f.kind === 8 ? .60 : .52), y - .11, front - .05, .06, .18, .06);
}

function railingSteps(M, f) {
  if (f.kind === 8) {
    const front = f.bodyZ + f.bodyD / 2 + .15, n = 12;
    const run = f.edge - front - .07, rise = f.deckY / n, tread = run / n + .025;
    for (let i = 0; i < n; i++) {
      const z = f.edge - .0125 - (i + .5) * run / n;
      box(M.step, 0, (i + .5) * rise, z, 1.00, rise, tread);
      box(M.trim, 0, (i + 1) * rise + .006, z + tread * .20, .94, .012, tread * .54);
    }
    for (const s of [-1, 1]) {
      stairBeam(M.guide, [s * .63, .72, f.edge - .035], [s * .63, f.deckY + .62, front + .04], .07);
      for (const t of [.22, .5, .78]) {
        const z = f.edge - .035 - run * t, y = .72 + (f.deckY + .62 - .72) * t;
        box(M.guide, s * .63, y - .12, z, .045, .24, .045);
      }
    }
  } else {
    const n = 3, deckFront = f.bodyZ + f.bodyD / 2 + .15;
    const run = f.edge - deckFront - .03, rise = (f.deckY + .08) / n, tread = run / n + .025;
    for (let i = 0; i < n; i++) {
      const z = f.edge - .0125 - (i + .5) * run / n;
      box(M.step, 0, (i + .5) * rise, z, .90, rise, tread);
      box(M.trim, 0, (i + 1) * rise + .005, z + tread * .20, .84, .01, tread * .54);
    }
    for (const s of [-1, 1]) stairBeam(M.guide,
      [s * .54, .66, f.edge - .0325], [s * .54, f.deckY + .72, deckFront + .02], .065);
  }
}

function stairBeam(M, a, b, width) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const part = box(M, 0, 0, 0, width, length, width);
  transform(part, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI, move: a.map((n, k) => (n + b[k]) / 2) });
}

function utilities(M, f) {
  const back = f.kind === 8 ? f.bodyZ - f.bodyD / 2 : f.bodyZ - f.bodyD / 2;
  const y = f.kind === 8 ? 3.63 : 1.95;
  local(f.bodyW / 2 - .35, y, back + .035, 180, () => {
    box(M.metal, 0, 0, .06, .72, .40, .18);
    box(M.dark, 0, .06, .16, .50, .20, .025);
    for (let i = 0; i < 4; i++) box(M.steel, -.20 + i * .13, -.03, .17, .025, .12, .012);
  });
  // Drainpipes meet the deck and stay within the original rear silhouette.
  const px = f.bodyW / 2 - .12;
  cylinder(M.pipe, px, (f.kind === 8 ? 2.9 : 1.25), back + .055, .028, f.kind === 8 ? 2.5 : 2.35, { seg: 8, res: 8 });
  box(M.pipe, px, f.kind === 8 ? 2.22 : 2.28, back + .03, .05, .05, .22);
  for (const yy of (f.kind === 8 ? [2.25, 3.45, 4.15] : [.55, 1.35, 2.15])) box(M.metal, px, yy, back + .08, .07, .025, .055);
  if (f.kind === 8) {
    // A compact rooftop water tank/vent cluster is below the ridge and clearly attached.
    box(M.tank, -.72, 4.47, f.bodyZ - .65, .62, .30, .48);
    for (let i = 0; i < 3; i++) box(M.dark, -.92 + i * .20, 4.48, f.bodyZ - .90, .035, .18, .018);
  }
}

function life(M, f) {
  const z = f.kind === 8 ? f.bodyZ + f.bodyD / 2 + .28 : f.edge - .34;
  const y = f.kind === 8 ? f.deckY + .22 : f.deckY + .17;
  // One planted pot and a compact bench make the decks read as lived-in, not as blank platforms.
  cylinder(M.pot, -f.bodyW * .34, y + .13, z, .13, .24, { seg: 8, res: 8 });
  cylinder(M.soil, -f.bodyW * .34, y + .255, z, .10, .012, { seg: 8, res: 8 });
  for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.leaf : M.leafLight, -f.bodyW * .34 + (i - 1) * .05, y + .40 + (i % 2) * .08, z, .16, .18, .12, .035, soft);
  const bx = f.bodyW * .30;
  box(M.rail, bx - .32, y + .20, z, .045, .40, .28); box(M.rail, bx + .32, y + .20, z, .045, .40, .28);
  box(M.deck, bx, y + .40, z, .78, .06, .22);
  box(M.deck, bx, y + .58, z - .10, .78, .06, .05);
}

function mooring(M, f) {
  if (f.kind === 7) for (const x of [-f.w / 2 + .08, f.w / 2 - .08]) for (const z of [-f.d / 2 + .10, f.edge - .10]) cylinder(M.guide, x, f.ridgeFinal / 2, z, .05, f.ridgeFinal, { seg: 8, res: 8 });
  if (f.kind === 5 || f.kind === 6) {
    for (const x of [-f.w / 2 + .16, f.w / 2 - .16]) {
      cylinder(M.guide, x, .30, f.edge - .14, .045, .60, { seg: 8, res: 8 });
      box(M.brass, x, .59, f.edge - .14, .12, .045, .12);
    }
  }
}

function materialsFor(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld401-${name}`, color, ...extra }) - 1;
  add('wall', kind === 6 ? [.89, .80, .62, 1] : [.94, .86, .68, 1]);
  add('trim', [.96, .92, .79, 1]); add('slate', [.12, .18, .21, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('deck', [1, 1, 1, 1], { texture: 2 });
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('hull', [.075, .36, .42, 1]);
  add('float', [.10, .34, .39, 1]); add('door', kind === 6 ? [.08, .18, .22, 1] : [.10, .25, .25, 1]);
  add('accent', kind === 7 ? [.22, .37, .28, 1] : kind === 8 ? [.28, .39, .27, 1] : [.73, .42, .19, 1]);
  add('rail', [.58, .38, .18, 1]); add('guide', [.35, .18, .08, 1]); add('brass', [.67, .45, .15, 1]);
  add('pier', [.31, .145, .075, 1]);
  add('metal', rgb(P.charcoal, .45)); add('dark', rgb(P.charcoal, .38)); add('steel', rgb(P.steel, .52));
  add('pipe', rgb(P.teal, .58)); add('curtain', rgb(P.ivory, .82)); add('shelf', rgb(P.sand, .85));
  add('screen', rgb(P.sky, .82)); add('pot', rgb(kind === 6 ? P.clay : P.teal, .78)); add('soil', rgb(P.walnut || [150, 108, 78], .30));
  add('leaf', rgb(P.sage, .52)); add('leafLight', rgb(P.mint, .62)); add('step', rgb(P.sand, .95));
  add('light', rgb(P.charcoal, .42)); add('lamp', rgb(P.butter)); add('tank', [.70, .82, .68, 1]);
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

export default async function make(row) {
  const kind = Number(row.short.match(/-(\d{3})-/)?.[1] || '005'), f = form(row, kind), { materials, M } = materialsFor(kind);
  shell(M, f); hipRoof(M, f); frontWindows(M, f); door(M, f); canopy(M, f); railing(M, f); railingSteps(M, f);
  utilities(M, f); life(M, f); mooring(M, f);
  // Distinct identity plates are fixed to the front, with a smaller number plate by the door.
  const front = f.bodyZ + f.bodyD / 2;
  box(M.accent, 0, f.kind === 8 ? 4.03 : 2.20, front + .03, 1.70, .42, .07);
  label(M, [0, 0, 512, 128], 0, f.kind === 8 ? 4.03 : 2.20, front + .072, 1.60, .36);
  smallLabel(M, .55, f.kind === 8 ? 3.13 : 1.40, front + .075, .30, .12);
  return { materials, textures: await bundleTextures(row), bake: { strength: .15 } };
}
