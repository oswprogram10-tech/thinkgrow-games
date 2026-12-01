// prp090: original curb profiles and ten-stripe crossing layouts, front +z.
// Each entry was sampled separately from its own original GLB's COLOR_0.
// The source materials are white: their vertex colours carry all visible hues.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, labelTexture } from '../../style.mjs';

const SOURCE = {
  'path-curb-001': { ivory: [1, 0.9386857151985168, 0.7379103899002075, 1] },
  'path-curb-002': { ivory: [1, 0.9386857151985168, 0.7379103899002075, 1] },
  'path-curb-003': { ivory: [1, 0.9386857151985168, 0.7379103899002075, 1] },
  'path-crosswalk-001': {
    asphalt: [0.06301001459360123, 0.09084171056747437, 0.13013647496700287, 1],
    ivory: [1, 0.9386857151985168, 0.7379103899002075, 1],
  },
  'path-crosswalk-002': {
    asphalt: [0.06301001459360123, 0.09084171056747437, 0.13013647496700287, 1],
    ivory: [1, 0.9386857151985168, 0.7379103899002075, 1],
  },
  'path-crosswalk-003': {
    asphalt: [0.06301001459360123, 0.09084171056747437, 0.13013647496700287, 1],
    ivory: [1, 0.9386857151985168, 0.7379103899002075, 1],
    yellow: [0.8962693810462952, 0.5840784311294556, 0.109461709856987, 1],
    orange: [0.8307698965072632, 0.3762621283531189, 0.1384316086769104, 1],
  },
};

const shade = (c, k) => c.map((v, i) => i === 3 ? v : v * k);
const css = (c) => `rgb(${c.join(',')})`;
const sourceCss = c => css(c.slice(0, 3).map(v => Math.round((v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055) * 255)));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => { const d = Math.hypot(...a); return a.map(v => v / d); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

function mesh(material) {
  return { material, positions: [], normals: [], uvs: [], indices: [] };
}

function polygon(p, vertices, normal, uv) {
  const start = p.positions.length / 3;
  p.positions.push(...vertices.flat());
  const normals = Array.isArray(normal[0]) ? normal : vertices.map(() => normal);
  p.normals.push(...normals.flat());
  p.uvs.push(...uv.flat());
  const geometric = cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0]));
  const flip = dot(geometric, normals[0]) < 0;
  for (let i = 1; i < vertices.length - 1; i++) {
    p.indices.push(start, start + (flip ? i + 1 : i), start + (flip ? i : i + 1));
  }
}

function finish(p) {
  p.box = {
    min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
  };
  allParts().push(p);
  return p;
}

function random(seed) {
  let s = seed;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

// Neutral modulation textures retain the independently sampled source colours.
// This aggregate image is byte-identical in every model in the bundle.
async function aggregateTexture() {
  const rnd = random(90090);
  let dots = '';
  for (let i = 0; i < 1700; i++) {
    dots += `<circle cx="${(rnd() * 256).toFixed(2)}" cy="${(rnd() * 256).toFixed(2)}" r="${(0.18 + rnd() * 0.55).toFixed(2)}" fill="${css(PALETTE.charcoal)}" opacity="${(0.025 + rnd() * 0.075).toFixed(3)}"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="white"/>${dots}</svg>`, 256, 256);
}

async function curbTexture() {
  const rnd = random(90210);
  let grain = '';
  for (let i = 0; i < 1900; i++) {
    grain += `<ellipse cx="${(rnd() * 512).toFixed(2)}" cy="${(rnd() * 256).toFixed(2)}" rx="${(0.2 + rnd() * 0.7).toFixed(2)}" ry="${(0.2 + rnd() * 0.45).toFixed(2)}" fill="${css(PALETTE.warmGrey)}" opacity=".24"/>`;
  }
  const sockets = [61, 451].map(x => `<circle cx="${x}" cy="64" r="10" fill="none" stroke="${css(PALETTE.charcoal)}" stroke-opacity=".34" stroke-width="2"/><circle cx="${x}" cy="64" r="6" fill="${css(PALETTE.warmGrey)}" fill-opacity=".40"/><path d="M${x - 3} 64h6" stroke="${css(PALETTE.charcoal)}" stroke-opacity=".42" stroke-width="1.5"/>`).join('');
  const slots = [125, 387].map(x => `<rect x="${x - 28}" y="197" width="56" height="15" rx="7" fill="${css(PALETTE.charcoal)}" fill-opacity=".48"/><path d="M${x - 21} 200h42" stroke="${css(PALETTE.charcoal)}" stroke-opacity=".38" stroke-width="2"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="white"/>${grain}<path d="M12 29.5H500" stroke="${css(PALETTE.warmGrey)}" stroke-opacity=".24" stroke-width="2"/><path d="M12 32H500" stroke="white" stroke-width="1.5"/>${sockets}<text x="256" y="74" font-family="WenQuanYi Zen Hei" font-size="30" letter-spacing="2" text-anchor="middle" fill="${css(PALETTE.charcoal)}" fill-opacity=".5">배수 · K06</text>${slots}<path d="M15 237l20 -1m424 -89l18 1m-181 -128l15 1" stroke="${css(PALETTE.warmGrey)}" stroke-opacity=".3" stroke-width="1.5"/></svg>`, 512, 256);
}

async function stripeTexture() {
  const rnd = random(90312);
  let beads = '';
  for (let i = 0; i < 1350; i++) {
    beads += `<circle cx="${(rnd() * 128).toFixed(2)}" cy="${(rnd() * 512).toFixed(2)}" r="${(.22 + rnd() * .52).toFixed(2)}" fill="${css(PALETTE.warmGrey)}" opacity=".22"/>`;
  }
  let wear = '';
  for (let i = 0; i < 19; i++) {
    const left = i % 2 === 0, y = 20 + rnd() * 470, w = .8 + rnd() * 2.2;
    wear += `<path d="M${left ? 0 : 128} ${y.toFixed(2)}l${left ? w : -w} 2l${left ? -w : w} 3" fill="${css(PALETTE.charcoal)}" fill-opacity=".42"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="512"><rect width="128" height="512" fill="white"/>${beads}${wear}<path d="M8 35v440M120 35v440" stroke="${css(PALETTE.warmGrey)}" stroke-opacity=".07" stroke-width=".5"/></svg>`, 128, 512);
}

// The original lowered curb has two slopes: 120 -> 36.25 -> 25 mm.
function curbHeight(row, x) {
  if (row.short !== 'path-curb-003') return row.h;
  return x <= 0 ? row.h + (0.03625 - row.h) * ((x + row.w / 2) / (row.w / 2))
    : 0.03625 + (0.025 - 0.03625) * (x / (row.w / 2));
}

// A chamfered cross-section swept along the original straight or quarter-circle path.
function curbBlock(row, start, end, material = 0, lowering = 0) {
  const curved = row.short === 'path-curb-002', p = mesh(material);
  const steps = curved ? 8 : 1, width = curved ? .2 : row.d, b = .008;
  const heightAt = t => (curved ? row.h : curbHeight(row, t)) - lowering;
  const section = t => {
    const h = heightAt(t), bevel = Math.min(b, h / 4);
    return [[-width / 2 + bevel, 0], [width / 2 - bevel, 0], [width / 2, bevel], [width / 2, h - bevel],
      [width / 2 - bevel, h], [.064, h], [.059, h - .002], [.054, h],
      [-width / 2 + bevel, h], [-width / 2, h - bevel], [-width / 2, bevel]];
  };
  const point = (t, c) => curved ? [-.8 + (1.5 + c[0]) * Math.cos(t), c[1], -.8 + (1.5 + c[0]) * Math.sin(t)] : [t, c[1], c[0]];
  for (let f = 0; f < 11; f++) {
    const next = (f + 1) % 11;
    for (let i = 0; i < steps; i++) {
      const t0 = start + (end - start) * i / steps, t1 = start + (end - start) * (i + 1) / steps;
      const a = section(t0), c = section(t1), vertices = [point(t0, a[f]), point(t1, c[f]), point(t1, c[next]), point(t0, a[next])];
      const dy = a[next][1] - a[f][1], dr = a[next][0] - a[f][0];
      const radial = dy, vertical = -dr;
      const faceNormal = t => curved ? norm([radial * Math.cos(t), vertical, radial * Math.sin(t)]) : norm([-vertical * (heightAt(t1) - heightAt(t0)) / (t1 - t0), vertical, radial]);
      let v0 = .54, v1 = .57;
      if (f >= 4 && f <= 7) {
        const bevel = Math.min(b, heightAt(t0) / 4);
        v0 = .04 + (width / 2 - bevel - a[f][0]) / (width - 2 * bevel) * .42;
        v1 = .04 + (width / 2 - bevel - a[next][0]) / (width - 2 * bevel) * .42;
      }
      else if (f === 2) { v0 = .97; v1 = .54; }
      const u0 = i / steps, u1 = (i + 1) / steps;
      polygon(p, vertices, [faceNormal(t0), faceNormal(t1), faceNormal(t1), faceNormal(t0)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    }
  }
  for (const [t, sign] of [[start, -1], [end, 1]]) {
    const ring = section(t).map(c => point(t, c));
    const normal = curved ? [-sign * Math.sin(t), 0, sign * Math.cos(t)] : [sign, 0, 0];
    polygon(p, ring, normal, ring.map(() => [.05, .55]));
  }
  return finish(p);
}

async function makeCurb(row, source) {
  const curved = row.short === 'path-curb-002', count = 6, extent = curved ? Math.PI / 2 : row.w;
  const origin = curved ? 0 : -row.w / 2, gap = curved ? .003 / 1.5 : .003;
  for (let i = 0; i < count; i++) {
    const a = origin + extent * i / count, b = origin + extent * (i + 1) / count;
    curbBlock(row, a + (i ? gap / 2 : 0), b - (i < count - 1 ? gap / 2 : 0));
    if (i < count - 1) curbBlock(row, b - gap / 2, b + gap / 2, 1, .006);
  }
  return {
    materials: [
      { name: `${row.short}: original ivory cast stone`, color: source.ivory, texture: 0 },
      { name: 'Recessed ivory expansion filler', color: shade(source.ivory, .63) },
    ],
    textures: [await curbTexture()],
    bake: { far: .065, strength: .18, floor: false },
  };
}

const small = { seg: 1, res: 5, uv: .3 };

// The tiny tactile parts need no per-face UV seams: weld identical bevel vertices.
function grainBox(material, x, y, z, w, h, d, radius) {
  const p = roundedBox(material, x, y, z, w, h, d, radius, small);
  const positions = [], normals = [], uvs = [], remap = [], found = new Map();
  for (let i = 0; i < p.positions.length / 3; i++) {
    const v = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...v, ...n].map(v => v.toFixed(7)).join(',');
    if (!found.has(key)) {
      found.set(key, positions.length / 3);
      positions.push(...v); normals.push(...n);
      uvs.push((v[0] + v[1] * .71) / .3, (v[2] + v[1] * .43) / .3);
    }
    remap.push(found.get(key));
  }
  p.positions = positions; p.normals = normals; p.uvs = uvs;
  p.indices = p.indices.map(i => remap[i]);
  return p;
}

function remapStripe(part, x, length, index) {
  for (let v = 0; v < part.positions.length / 3; v++) {
    const u = (part.positions[v * 3] - x + .16) / .32;
    const t = (part.positions[v * 3 + 2] + length / 2) / length;
    part.uvs[v * 2] = index % 3 === 0 ? 1 - u : u;
    part.uvs[v * 2 + 1] = (index % 2 ? 1 - t : t) + index * .117;
  }
}

function stud(x, z) {
  roundedBox(2, x, .0285, z, .07, .009, .044, .004, small);
  roundedBox(1, x, .0333, z, .041, .0014, .022, .0005, small);
  for (const side of [-1, 1]) {
    cylinder(3, x + side * .024, .03325, z, .0035, .001, { seg: 8, res: 1 });
    grainBox(2, x + side * .024, .03385, z, .0047, .0004, .001, .00015);
  }
}

async function makeCrosswalk(row, source) {
  const tactile = row.short === 'path-crosswalk-003', roadDepth = tactile ? 2.2 : row.d;
  // Match all original layer elevations, stripe positions, lengths and end margins.
  roundedBox(0, 0, .013, 0, row.w, .026, roadDepth, .004, { seg: 2, res: 1, uv: .6 });
  const stripeLength = roadDepth - .2;
  for (let i = 0; i < 10; i++) {
    const x = -2.9 + 5.8 * i / 9;
    const p = roundedBox(1, x, .03, 0, .32, .012, stripeLength, .003, { seg: 1, res: .6 });
    remapStripe(p, x, stripeLength, i);
  }
  // Flush corner reflectors stay below the original thermoplastic's maximum height.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stud(sx * 3.12, sz * (roadDepth / 2 - .049));
  // Two close-set bitumen seal lines and short, carefully repaired surface seams.
  for (const side of [-1, 1]) {
    roundedBox(3, 0, .0261, side * (roadDepth / 2 - .022), 6.12, .0006, .009, .0002, small);
    const repaired = roundedBox(3, side * 1.2888, .02615, side * .23, .008, .0006, .52, .0002, small);
    transform(repaired, { rotY: side * 7, about: [side * 1.2888, .02615, side * .23] });
    const branch = roundedBox(3, side * 1.335, .02615, side * .27, .006, .0006, .16, .0002, small);
    transform(branch, { rotY: side * 48, about: [side * 1.335, .02615, side * .27] });
  }
  const labelMaterial = tactile ? 6 : 4;
  for (const side of [-1, 1]) {
    const p = decal(labelMaterial, 0, .0266, side * (roadDepth / 2 - .06), .30, .064);
    if (side < 0) transform(p, { rotY: 180, about: [0, .0266, side * (roadDepth / 2 - .06)] });
  }
  if (tactile) {
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        const left = i === 0 ? -3.1 : -2.9 + 5.8 * (i - .5) / 17 + .0015;
        const right = i === 17 ? 3.1 : -2.9 + 5.8 * (i + .5) / 17 - .0015;
        grainBox(4, (left + right) / 2, .026, sz * 1.25, right - left, .052, .3, .004);
      }
      // The original has eighteen orange bars on each yellow band, not raised dots.
      for (let i = 0; i < 18; i++) {
        const x = -2.9 + 5.8 * i / 17;
        grainBox(5, x, .057, sz * 1.25, .035, .01, .25, .0035);
      }
      for (const sx of [-1, 1]) for (const edge of [-1, 1]) {
        const x = sx * 3.045, z = sz * 1.25 + edge * .105;
        cylinder(7, x, .0518, z, .008, .002, { seg: 10, res: 1 });
        grainBox(3, x, .0529, z, .009, .0005, .0015, .0002);
      }
    }
  }
  return {
    materials: [
      { name: `${row.short}: original cool asphalt`, color: source.asphalt, texture: 0 },
      { name: `${row.short}: original ivory crossing paint`, color: source.ivory, texture: 1 },
      { name: 'Asphalt reflector housing', color: shade(source.asphalt, .8), texture: 0 },
      { name: 'Bitumen seams and recessed screw heads', color: shade(source.asphalt, .67) },
      ...(tactile ? [
        { name: 'Original golden yellow tactile tiles', color: source.yellow, texture: 0 },
        { name: 'Original burnt orange guidance bars', color: source.orange, texture: 0 },
      ] : []),
      { name: 'Small Korean maintenance stencil', texture: 2 },
      ...(tactile ? [{ name: 'Recessed golden tile anchors', color: shade(source.yellow, .72), texture: 0 }] : []),
    ],
    textures: [await aggregateTexture(), await stripeTexture(), await labelTexture([
      { text: `보행 · ${tactile ? 'T' : row.short.endsWith('002') ? 'W' : 'S'}`, size: 34, color: sourceCss(source.ivory) },
    ], {
      width: 256, height: 64, out: [256, 64], border: null,
      paper: sourceCss(source.asphalt),
    })],
    bake: { far: .025, strength: .12, floor: false },
  };
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Not a prp090 asset: ${row.short}`);
  return row.short.startsWith('path-curb-') ? makeCurb(row, source) : makeCrosswalk(row, source);
}
