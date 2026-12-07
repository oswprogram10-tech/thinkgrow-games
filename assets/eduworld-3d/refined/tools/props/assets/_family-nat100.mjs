// 익숙한 소나무류: five pine species, each with a basic and a mature spreading crown.
// Closed matte foliage, real needle fascicles, species bark, cones, buds and root flares.
import { PALETTE, WOODS, drawing } from '../../style.mjs';
import sharp from 'sharp';
import { add, mul, mix, branch, cloud, needle, fitToCatalog } from './_family-nat100-geometry.mjs';

const tint = (c, factors) => c.map((v, i) => Math.round(v * factors[i]));
const blend = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
const rgba = (v) => [v, v, v, 1];
function rng(key) {
  let state = 2166136261;
  for (const c of key) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const SPECIES = [
  { key: 'densiflora', name: '소나무', green: tint(PALETTE.sage, [0.51, 0.75, 0.39]), bark: blend(PALETTE.clay, WOODS.walnut.base, 0.38),
    tiers: [0.36, 0.52, 0.68, 0.81], reach: [0.64, 0.70, 0.55, 0.39], pad: [0.18, 0.049, 0.15], fascicle: 2, length: 0.035, width: 0.0022, lean: 0.063, cone: 0.023, lobe: 3, phase: 0.18 },
  { key: 'thunbergii', name: '곰솔', green: tint(PALETTE.sage, [0.31, 0.63, 0.40]), bark: blend(WOODS.walnut.base, PALETTE.charcoal, 0.68),
    tiers: [0.29, 0.44, 0.59, 0.74, 0.86], reach: [0.67, 0.73, 0.61, 0.49, 0.26], pad: [0.181, 0.052, 0.162], fascicle: 2, length: 0.043, width: 0.0028, lean: 0.054, cone: 0.022, lobe: 4, phase: 1.06 },
  { key: 'koraiensis', name: '잣나무', green: tint(blend(PALETTE.sage, PALETTE.teal, 0.36), [0.35, 0.72, 0.57]), bark: blend(WOODS.walnut.base, PALETTE.warmGrey, 0.38),
    tiers: [0.26, 0.41, 0.56, 0.70, 0.83], reach: [0.70, 0.63, 0.52, 0.38, 0.22], pad: [0.166, 0.060, 0.146], fascicle: 5, length: 0.042, width: 0.00145, lean: 0.019, cone: 0.034, lobe: 3, phase: 2.14 },
  { key: 'parviflora', name: '섬잣나무', green: tint(blend(PALETTE.sage, PALETTE.teal, 0.42), [0.49, 0.77, 0.64]), bark: blend(WOODS.walnut.base, PALETTE.warmGrey, 0.55),
    tiers: [0.29, 0.43, 0.57, 0.72], reach: [0.78, 0.64, 0.43, 0.21], pad: [0.207, 0.043, 0.177], fascicle: 5, length: 0.028, width: 0.00165, lean: 0.038, cone: 0.022, lobe: 5, phase: 0.77 },
  { key: 'bungeana', name: '백송', green: tint(PALETTE.sage, [0.59, 0.79, 0.43]), bark: blend(PALETTE.cream, PALETTE.sage, 0.20),
    tiers: [0.34, 0.51, 0.67, 0.82], reach: [0.56, 0.69, 0.59, 0.35], pad: [0.166, 0.060, 0.150], fascicle: 3, length: 0.032, width: 0.0018, lean: 0.040, cone: 0.023, lobe: 3, phase: 2.62 },
];

let texturePromise;
function sharedTextures() {
  return texturePromise ??= (async () => {
    const leaf = [], bark = [];
    for (let s = 0; s < SPECIES.length; s++) {
      const spec = SPECIES[s], random = rng(`nat100-atlas-${spec.key}`), y0 = s * 256 / 5, sh = 256 / 5;
      leaf.push(`<rect x="0" y="${y0}" width="256" height="${sh + 0.4}" fill="${css(spec.green)}"/>`);
      bark.push(`<rect x="0" y="${y0}" width="256" height="${sh + 0.4}" fill="${css(spec.bark)}"/>`);
      leaf.push(`<svg x="0" y="${y0}" width="256" height="${sh}" viewBox="0 0 256 128">`);
      // Calm patches plus paired/five-needle strokes, fully painted over an opaque base.
      for (let i = 0; i < 18; i++) {
        const x = random() * 256, y = random() * 128, c = tint(spec.green, [0.90 + random() * 0.18, 0.91 + random() * 0.16, 0.88 + random() * 0.22]);
        leaf.push(`<ellipse cx="${x}" cy="${y}" rx="${12 + random() * 22}" ry="${5 + random() * 12}" fill="${css(c)}" opacity=".4"/>`);
      }
      for (let i = 0; i < 64; i++) {
        const x = random() * 276 - 10, y = random() * 148 - 10, len = 10 + random() * (spec.fascicle === 5 ? 19 : 24), slope = random() * 1.8 - 0.9;
        const light = i % 4 === 0;
        const color = light ? blend(spec.green, PALETTE.sage, 0.33) : tint(spec.green, [0.67, 0.74, 0.65]);
        for (let n = 0; n < (spec.fascicle === 5 ? 3 : 2); n++) {
          const dx = len * (slope + (n - 1) * 0.35);
          leaf.push(`<path d="M ${x} ${y} Q ${x + dx * 0.65} ${y - len * 0.45} ${x + dx} ${y - len}" fill="none" stroke="${css(color)}" stroke-width="${light ? 2.1 : 1.7}" stroke-linecap="round" opacity=".64"/>`);
        }
      }
      leaf.push('</svg>');
      bark.push(`<svg x="0" y="${y0}" width="256" height="${sh}" viewBox="0 0 256 128">`);
      if (s === 4) {
        // Lacebark pine has ivory, sage and buff islands, rather than a uniformly white trunk.
        for (let i = 0; i < 48; i++) {
          const x = random() * 266 - 5, y = random() * 138 - 5, rx = 4 + random() * 13, ry = 7 + random() * 18;
          const c = [blend(PALETTE.sage, PALETTE.warmGrey, 0.15), blend(PALETTE.cream, PALETTE.sand, 0.42), tint(PALETTE.sage, [0.72, 0.76, 0.68])][i % 3];
          bark.push(`<path d="M ${x - rx} ${y} Q ${x - rx * 0.9} ${y - ry} ${x} ${y - ry} Q ${x + rx * 1.25} ${y - ry * 0.8} ${x + rx} ${y} Q ${x + rx * 0.7} ${y + ry} ${x - rx * 0.15} ${y + ry * 0.7} Q ${x - rx * 1.2} ${y + ry * 0.5} ${x - rx} ${y}" fill="${css(c)}"/>`);
        }
      } else {
        for (let i = 0; i < 25; i++) {
          const x = i * 11 + random() * 8 - 5, y = random() * 60 - 10, len = 30 + random() * 110;
          bark.push(`<path d="M ${x} ${y} q ${random() * 7 - 3} ${len * 0.3} -2 ${len * 0.55} t 2 ${len * 0.45}" fill="none" stroke="${css(tint(spec.bark, [0.65, 0.61, 0.58]))}" stroke-width="${1 + random() * 2.6}" stroke-linecap="round"/>`);
          bark.push(`<path d="M ${x + 3} ${y + 2} q 4 ${len * 0.3} 0 ${len * 0.6}" fill="none" stroke="${css(blend(spec.bark, PALETTE.sand, 0.25))}" stroke-width="1.3" stroke-linecap="round"/>`);
          if (i % 2 === 0) bark.push(`<path d="M ${x - 4} ${y + 27} l 9 3" stroke="${css(tint(spec.bark, [0.7, 0.66, 0.62]))}" stroke-width="1.5"/>`);
        }
      }
      bark.push('</svg>');
    }
    const cone = [`<rect width="128" height="128" fill="${css(WOODS.walnut.base)}"/>`];
    for (let j = -1; j < 8; j++) for (let i = -1; i < 7; i++) {
      const x = i * 24 + (j % 2) * 12, y = j * 19;
      cone.push(`<path d="M ${x} ${y} Q ${x + 12} ${y - 9} ${x + 24} ${y} L ${x + 20} ${y + 10} Q ${x + 12} ${y + 17} ${x + 4} ${y + 10} Z" fill="${css(blend(WOODS.walnut.base, PALETTE.clay, 0.33))}" stroke="${css(tint(WOODS.walnut.base, [.66, .63, .60]))}" stroke-width="1.7"/>`);
      cone.push(`<path d="M ${x + 5} ${y + 2} Q ${x + 12} ${y - 2} ${x + 19} ${y + 2}" fill="none" stroke="${css(blend(WOODS.walnut.base, PALETTE.sand, .4))}" stroke-width="1.5"/>`);
    }
    const svg = (items, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${items.join('')}</svg>`;
    const opaque = async (items, size) => {
      const tex = await drawing(svg(items, size), size, size);
      // SVG rasterization retains an alpha channel even when the canvas is painted.
      // Remove it explicitly: these models must render without transparency support.
      return { mime: 'image/png', data: await sharp(tex.data).flatten({ background: css(PALETTE.sage) }).removeAlpha().png({ palette: true, colours: 64 }).toBuffer() };
    };
    return [await opaque(leaf, 256), await opaque(bark, 256), await opaque(cone, 128)];
  })();
}

export default async function make(row) {
  const strip = SPECIES.findIndex((s) => row.short.includes(`pinus-${s.key}-`));
  if (strip < 0) throw new Error(`Unknown nat100 pine: ${row.short}`);
  const spec = SPECIES[strip], mature = /성장|확장/.test(row.name) || /-002-v1$/.test(row.short);
  const random = rng(`${spec.key}:${row.short}:${row.name}`), W = row.w, D = row.d, H = row.h;
  const LEAF = 0, LIGHT = 1, SHADE = 2, SHOOT = 3, BARK = 4, CONE = 5, BUD = 6;
  const r = (a, b) => a + random() * (b - a);
  const barkRadius = H * (strip === 1 ? 0.027 : strip === 4 ? 0.023 : 0.0215);
  const bend = spec.lean * H * (mature ? 1.2 : 1), side = random() > 0.5 ? 1 : -1;
  function trunkAt(t) {
    const wave = Math.sin(t * 5.0 + spec.phase) - Math.sin(spec.phase);
    return [wave * bend * 0.55 + t * bend * side * 0.35, H * t, Math.sin(t * 4 + spec.phase * 1.7) * bend * 0.37];
  }
  const trunkHeights = [0, .035, .14, .30, .47, .64, .80, .94];
  const path = trunkHeights.map(trunkAt);
  branch(BARK, path, trunkHeights.map((t) => barkRadius * (t < .04 ? 1.65 - t * 12 : 1.04 - t * .92)), strip, { segments: 9, phase: spec.phase });
  // Rounded exposed roots merge into the flared trunk, with no added ground mesh.
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + spec.phase + r(-.18, .18), extent = barkRadius * r(2.2, 3.2);
    const base = trunkAt(0), start = trunkAt(.06), end = add(base, [Math.cos(a) * extent, 0, Math.sin(a) * extent]);
    branch(BARK, [start, mix(start, end, .56), end], [barkRadius * .54, barkRadius * .36, .012], strip, { segments: 6, phase: a });
  }
  const pads = [];
  function pad(center, radius, angle, tier, satellite = false) {
    const material = random() < .23 ? LIGHT : LEAF;
    cloud(material, center, radius, { strip, segments: satellite ? 10 : 12, rings: satellite ? 5 : 6, phase: r(0, 6.28), lobes: spec.lobe, ripple: satellite ? .075 : .095, yaw: angle, tilt: r(-.07, .07) });
    if (!satellite) pads.push({ center, radius, angle, tier });
  }
  for (let tier = 0; tier < spec.tiers.length; tier++) {
    const count = mature && tier < 3 ? 4 : 3;
    const y = spec.tiers[tier], spread = spec.reach[tier], tierAngle = spec.phase + tier * (strip === 2 ? 1.39 : strip === 3 ? 1.83 : 2.21) + (mature ? .43 : 0);
    for (let j = 0; j < count; j++) {
      const a = tierAngle + j * Math.PI * 2 / count + r(-.18, .18);
      const reach = spread * r(.85, 1.07), stem = trunkAt(y - .05 + r(-.01, .01));
      const center = [stem[0] + Math.cos(a) * W * .5 * reach, H * (y + r(-.022, .022)), stem[2] + Math.sin(a) * D * .5 * reach];
      const size = (1 - tier * (strip === 2 ? .12 : strip === 3 ? .16 : .085)) * r(.90, 1.08);
      const radius = [W * spec.pad[0] * size, H * spec.pad[1] * r(.87, 1.08), D * spec.pad[2] * size];
      const elbow = mix(stem, center, .54);
      elbow[0] += Math.sin(a) * W * (strip === 0 ? .030 : .016);
      elbow[2] -= Math.cos(a) * D * (strip === 0 ? .030 : .016);
      elbow[1] -= H * (strip === 3 ? .030 : strip === 0 ? .023 : .014);
      branch(BARK, [stem, elbow, center], [barkRadius * (.50 - tier * .045), barkRadius * .31, barkRadius * .09], strip, { segments: 7, phase: a });
      // A visible ascending twig supports each pine cushion.
      const twigEnd = add(center, [Math.cos(a + .7) * radius[0] * .4, radius[1] * .24, Math.sin(a + .7) * radius[2] * .4]);
      branch(BARK, [elbow, mix(elbow, twigEnd, .66), twigEnd], [barkRadius * .20, barkRadius * .12, barkRadius * .035], strip, { segments: 5 });
      pad(center, radius, a, tier);
      if ((j + tier) % 2 === 0 || ((strip === 0 || strip === 3) && tier < 3)) {
        const off = [Math.cos(a + 1.5) * radius[0] * .54, radius[1] * r(.15, .44), Math.sin(a + 1.5) * radius[2] * .54];
        pad(add(center, off), radius.map((v, k) => v * (k === 1 ? .86 : .57)), a + .5, tier, true);
      }
    }
  }
  // Species-specific apex: broad umbrella, sturdy rounded leader, or a slim five-needle spire.
  const top = trunkAt(.925), topRadius = strip === 2 || strip === 3 ? [W * .046, H * .039, D * .045] : [W * .125, H * .065, D * .112];
  pad(top, topRadius, spec.phase, 5);
  if (strip === 0 || strip === 4) {
    for (const sign of [-1, 1]) {
      const c = add(top, [sign * W * .13, -H * .025, sign * D * .035]);
      branch(BARK, [trunkAt(.84), mix(trunkAt(.84), c, .5), c], [barkRadius * .25, barkRadius * .15, .01], strip, { segments: 6 });
      pad(c, [W * .13, H * .050, D * .12], spec.phase + sign, 5);
    }
  }
  if (strip === 4) {
    // Lacebark's ascending fork exposes its characteristic mottled bark.
    const fork = [trunkAt(.24), add(trunkAt(.43), [W * .10, 0, -D * .03]), add(trunkAt(.67), [W * .14, 0, -D * .045]), add(trunkAt(.84), [W * .12, 0, -D * .04])];
    branch(BARK, fork, [barkRadius * .68, barkRadius * .52, barkRadius * .30, barkRadius * .08], strip, { segments: 8 });
  }
  // Four groups at the tips and front edges keep the pine silhouette legible at distance.
  pads.forEach(({ center, radius, angle, tier }, index) => {
    for (let bundle = 0; bundle < 4; bundle++) {
      const a = angle + bundle * Math.PI * .5 + r(-.14, .14);
      const base = add(center, [Math.cos(a) * radius[0] * .78, radius[1] * .42, Math.sin(a) * radius[2] * .78]);
      for (let n = 0; n < spec.fascicle; n++) {
        const fan = (n - (spec.fascicle - 1) / 2) * (spec.fascicle === 5 ? .25 : .46), len = H * spec.length * r(.78, 1.14);
        const tip = add(base, [Math.cos(a + fan) * len * .65, len * r(.68, 1.0), Math.sin(a + fan) * len * .65]);
        needle(bundle % 2 === 0 ? SHOOT : LEAF, base, tip, H * spec.width, strip);
      }
      if (bundle === 0 && index % 3 === 0) {
        const tip = add(base, [Math.cos(a) * H * .012, H * .032, Math.sin(a) * H * .012]);
        needle(BUD, base, tip, H * .004, strip);
      }
    }
    if (index % 5 === 1 && tier < 4) {
      const c = add(center, [radius[0] * .42, -radius[1] * .91, radius[2] * .42]);
      branch(BARK, [add(c, [0, H * .035, 0]), c], [H * .0023, H * .0014], strip, { segments: 5 });
      cloud(CONE, add(c, [0, -H * spec.cone * .6, 0]), [H * spec.cone * .54, H * spec.cone, H * spec.cone * .54], { cone: true, segments: 8, rings: 5, ripple: .045, lobes: 7, tilt: .18 });
    }
  });
  if (strip === 2 || strip === 3) {
    // A rounded core with four five-needle shoots gives the original feathery leader.
    for (let bundle = 0; bundle < 4; bundle++) {
      const a = spec.phase + bundle * Math.PI * .5;
      const base = add(top, [Math.cos(a) * topRadius[0] * .40, -topRadius[1] * .24, Math.sin(a) * topRadius[2] * .40]);
      for (let n = 0; n < 5; n++) {
        const fan = (n - 2) * .33, len = H * (strip === 2 ? .080 : .065) * r(.80, 1.08);
        const tip = add(base, [Math.cos(a + fan) * len * (.30 + Math.abs(n - 2) * .16), len * (.96 - Math.abs(n - 2) * .17), Math.sin(a + fan) * len * (.30 + Math.abs(n - 2) * .16)]);
        needle(n % 2 ? SHOOT : LEAF, base, tip, H * spec.width * 1.32, strip);
      }
    }
  }
  fitToCatalog(row);
  return {
    materials: [
      { name: `${spec.name} · needle cushions`, texture: 0, color: [.95, .97, .93, 1] },
      { name: `${spec.name} · sunlit needles`, texture: 0, color: [1, 1, .98, 1] },
      { name: `${spec.name} · shaded needles`, texture: 0, color: rgba(.87) },
      { name: `${spec.name} · new needle tips`, texture: 0, color: [1, 1, .83, 1] },
      { name: `${spec.name} · textured bark`, texture: 1 },
      { name: `${spec.name} · scaled pine cones`, texture: 2 },
      { name: `${spec.name} · warm growing buds`, color: [...blend(WOODS.pine.base, PALETTE.clay, .30).map((v) => v / 255), 1] },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: H * .058, strength: .31 },
  };
}
