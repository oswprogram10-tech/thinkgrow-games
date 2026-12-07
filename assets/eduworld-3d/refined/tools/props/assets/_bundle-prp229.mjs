// Refined food-and-drink occupation figures. Every source shell is rebuilt from
// its own component bounds and source vertex colour; compact low-poly boxes keep
// the original pose readable while leaving room for useful sewn details.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { bounds, componentsOf, sourceFor } from './_bundle-prp229-source.mjs';

const key = c => c.map(v => Math.round(v * 255)).join('/');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, s) => a.map(v => v * s);
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function orientedBox(material, component, { radius = 0, seg = 1 } = {}) {
  const b = component.box, points = component.positions;
  let axis = [1, 0, 0];
  if (points.length >= 9) {
    const mean = [0, 0, 0];
    for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) mean[k] += points[i + k];
    for (let k = 0; k < 3; k++) mean[k] /= points.length / 3;
    let direction = [1, 0, 0];
    for (let pass = 0; pass < 7; pass++) {
      const next = [0, 0, 0];
      for (let i = 0; i < points.length; i += 3) {
        const d = [points[i] - mean[0], points[i + 1] - mean[1], points[i + 2] - mean[2]], dot = d[0] * direction[0] + d[1] * direction[1] + d[2] * direction[2];
        for (let k = 0; k < 3; k++) next[k] += d[k] * dot;
      }
      direction = unit(next);
    }
    axis = direction;
  }
  // Keep the vertical direction stable for short or nearly vertical shells.
  if (Math.abs(axis[1]) > 0.94) axis = [0, Math.sign(axis[1]) || 1, 0];
  const helper = Math.abs(axis[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0];
  const side = unit(cross(helper, axis)), up = unit(cross(axis, side));
  const center = b.center, local = [];
  for (let i = 0; i < points.length; i += 3) {
    const p = points.slice(i, i + 3);
    const d = sub(p, center);
    local.push([d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2], d[0] * side[0] + d[1] * side[1] + d[2] * side[2], d[0] * up[0] + d[1] * up[1] + d[2] * up[2]]);
  }
  const ext = [0, 1, 2].map(k => Math.max(...local.map(p => p[k])) - Math.min(...local.map(p => p[k])));
  const half = ext.map(v => Math.max(v / 2, 0.001));
  let part;
  if (radius > 0) {
    part = roundedBox(material, 0, 0, 0, ...ext, radius, { seg, res: 1, uv: .18 });
    for (let i = 0; i < part.positions.length; i += 3) {
      const local = part.positions.slice(i, i + 3), world = add(center, add(add(mul(axis, local[0]), mul(side, local[1])), mul(up, local[2])));
      for (let k = 0; k < 3; k++) part.positions[i + k] = world[k];
      const n = part.normals.slice(i, i + 3), normal = add(add(mul(axis, n[0]), mul(side, n[1])), mul(up, n[2]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k];
    }
  } else {
    const vertices = [];
    for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) vertices.push(add(center, add(add(mul(axis, x * half[0]), mul(side, y * half[1])), mul(up, z * half[2]))));
    const P = [], N = [], U = [], I = [];
    const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    for (const face of faces) {
      const a = vertices[face[0]], bb = vertices[face[1]], c = vertices[face[2]], n = unit(cross(sub(bb, a), sub(c, a))), base = P.length / 3;
      for (const j of face) { P.push(...vertices[j]); N.push(...n); U.push(vertices[j][0] / 0.16, vertices[j][1] / 0.16); }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    part = { material, positions: P, normals: N, uvs: U, indices: I };
    allParts().push(part);
  }
  const gb = bounds(part.positions), scale = b.size.map((v, k) => v / (gb.size[k] || 1));
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) part.positions[i + k] = center[k] + (part.positions[i + k] - gb.center[k]) * scale[k];
    const n = [part.normals[i] / scale[0], part.normals[i + 1] / scale[1], part.normals[i + 2] / scale[2]], l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / l;
  }
  part.box = { min: [...b.min], max: [...b.max] };
  return part;
}

function rod(material, a, b, radius = 0.002, seg = 5) {
  const y = unit(sub(b, a)), helper = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], x = unit(cross(y, helper)), z = cross(x, y), P = [], N = [], U = [], I = [];
  for (const end of [a, b]) for (let i = 0; i < seg; i++) {
    const angle = i / seg * Math.PI * 2, n = add(mul(x, Math.cos(angle)), mul(z, Math.sin(angle)));
    P.push(...add(end, mul(n, radius))); N.push(...n); U.push(i / seg, end === a ? 0 : 1);
  }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; I.push(i, seg + j, j, i, seg + i, seg + j); }
  P.push(...a, ...b); N.push(...mul(y, -1), ...y); U.push(.5, .5, .5, .5);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; I.push(2 * seg, i, j, 2 * seg + 1, seg + j, seg + i); }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) }; allParts().push(p); return p;
}

function ellipsoid(material, component, segments = 12, rings = 8) {
  const { center, size } = component.box, rx = size[0] / 2, ry = size[1] / 2, rz = size[2] / 2;
  const P = [], N = [], U = [], I = [];
  P.push(center[0], center[1] + ry, center[2]); N.push(0, 1, 0); U.push(.5, 0);
  for (let j = 1; j < rings; j++) {
    const theta = Math.PI * j / rings, sy = Math.cos(theta), radial = Math.sin(theta);
    for (let i = 0; i < segments; i++) {
      const phi = Math.PI * 2 * i / segments, x = radial * Math.cos(phi), z = radial * Math.sin(phi);
      P.push(center[0] + rx * x, center[1] + ry * sy, center[2] + rz * z);
      const n = unit([x / rx, sy / ry, z / rz]); N.push(...n); U.push(i / segments, j / rings);
    }
  }
  const bottom = P.length / 3; P.push(center[0], center[1] - ry, center[2]); N.push(0, -1, 0); U.push(.5, 1);
  const tri = (a, b, c) => {
    const pa = P.slice(a * 3, a * 3 + 3), pb = P.slice(b * 3, b * 3 + 3), pc = P.slice(c * 3, c * 3 + 3);
    const face = cross(sub(pb, pa), sub(pc, pa)), normal = add(add(N.slice(a * 3, a * 3 + 3), N.slice(b * 3, b * 3 + 3)), N.slice(c * 3, c * 3 + 3));
    if (face[0] * normal[0] + face[1] * normal[1] + face[2] * normal[2] < 0) [b, c] = [c, b];
    I.push(a, b, c);
  };
  const first = 1, last = bottom - segments;
  for (let i = 0; i < segments; i++) tri(0, first + (i + 1) % segments, first + i);
  for (let j = 0; j < rings - 2; j++) for (let i = 0; i < segments; i++) {
    const a = first + j * segments + i, b = first + j * segments + (i + 1) % segments, c = b + segments, d = a + segments;
    tri(a, b, c); tri(a, c, d);
  }
  for (let i = 0; i < segments; i++) tri(bottom, last + i, last + (i + 1) % segments);
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: center.map((v, k) => v - size[k] / 2), max: center.map((v, k) => v + size[k] / 2) } };
  allParts().push(part); return part;
}

function button(material, x, y, z, r = 0.004) {
  return cylinder(material, x, y, z, r, Math.max(0.0015, r * .35), { axis: 'z', seg: 6, bevel: r * .16, res: 0.04 });
}

function atlasTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#fff8e9"/>
    <g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="#4c5e67">
      <rect x="8" y="8" width="240" height="112" rx="14" fill="#f8f0dc" stroke="#9ab5b5" stroke-width="5"/>
      <text x="128" y="54" font-size="28">바리스타</text><text x="128" y="91" font-size="20" fill="#a36d52">오늘의 커피</text>
      <rect x="264" y="8" width="240" height="112" rx="14" fill="#f8f0dc" stroke="#d49a9c" stroke-width="5"/>
      <text x="384" y="54" font-size="26">시장 먹거리</text><text x="384" y="91" font-size="20" fill="#a36d52">맛있는 간식</text>
      <rect x="8" y="136" width="240" height="112" rx="14" fill="#f8f0dc" stroke="#9ab5b5" stroke-width="5"/>
      <text x="128" y="182" font-size="26">커피 안내</text><text x="128" y="219" font-size="20" fill="#a36d52">따뜻한 한 잔</text>
      <rect x="264" y="136" width="240" height="112" rx="14" fill="#f8f0dc" stroke="#d49a9c" stroke-width="5"/>
      <text x="384" y="182" font-size="26">서빙 직원</text><text x="384" y="219" font-size="20" fill="#a36d52">맛있게 드세요</text>
    </g>
  </svg>`, 512, 256);
}

function atlasDecal(material, center, w, h, tile) {
  const p = decal(material, ...center, w, h, '+z'), [tx, ty] = [[0, 0], [256, 0], [0, 128], [256, 128]][tile];
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (tx + p.uvs[i] * 240) / 512; p.uvs[i + 1] = (ty + p.uvs[i + 1] * 112) / 256; }
  return p;
}

const front = c => c.box.max[2] + 0.001;
const back = c => c.box.min[2] - 0.001;
const inside = (c, k, pad = 0.004) => clamp(c.box.center[k], c.box.min[k] + pad, c.box.max[k] - pad);

export default async function make(row) {
  const source = sourceFor(row), components = componentsOf(source);
  const materials = [], materialByColor = new Map();
  const material = (name, color) => {
    const k = key(color);
    if (!materialByColor.has(k)) { materialByColor.set(k, materials.length); materials.push({ name: `${name} ${k}`, color: [...color, 1] }); }
    return materialByColor.get(k);
  };
  const mat = components.map((c, i) => material(`Original shell ${i}`, c.color));
  const by = color => components.find(c => key(c.color) === key(color));
  const shirt = components[13], pants = components[0], skin = components[39], hair = components[42];
  const ivory = components.find(c => c.color[0] > .8 && c.color[1] > .7 && c.box.size[0] > .2) || components.find(c => c.color[0] > .8);
  const teal = components.find(c => c.color[0] > .25 && c.color[0] < .4 && c.color[1] > .35 && c.color[1] < .5);
  const warm = components.find(c => c.color[0] > .45 && c.color[0] < .7 && c.color[1] > .25 && c.color[1] < .55);
  const pocket = components.find((c, i) => i > 40 && key(c.color) === key(shirt.color) && c.box.size[0] > .18 && c.box.size[1] < .16);
  const shirtMat = material('Original shirt stitching', shirt.color.map(v => v * .82));
  const ivoryMat = material('Original ivory trim', ivory?.color || [0.855, .799, .687]);
  const darkMat = material('Original dark trim', pants.color.map(v => v * .72));
  const tealMat = material('Original service blue trim', teal?.color || [.333, .429, .462]);
  const brownMat = material('Original warm wood trim', warm?.color || [.604, .423, .242]);
  const labelMat = materials.length;
  materials.push({ name: 'Korean food-service labels', texture: 0 });

  // Source shells are represented with their exact centres and AABB sizes. The
  // largest garment pieces receive a small bevel; arm and hair boxes use a
  // principal axis so the original raised/extended pose remains recognizable.
  for (const [i, c] of components.entries()) {
    const minSize = Math.min(...c.box.size), cap = c.box.center[1] > row.h * .9 && c.box.size[0] > .2 && c.box.size[1] < .18;
    const headHair = (i >= 38 && i <= 49) || cap, soft = i <= 13 || headHair || c === ivory || c === pocket;
    if (i === 39) ellipsoid(mat[i], c);
    else if (soft) {
      const factor = cap ? .42 : headHair ? .4 : i === 13 ? .3 : .28, r = Math.min(cap || headHair ? .05 : .055, minSize * factor), seg = i === 13 ? 2 : 1;
      roundedBox(mat[i], ...c.box.center, ...c.box.size, r, { seg, res: 1, uv: .18 });
    } else if ([14, 15, 26, 27].includes(i)) orientedBox(mat[i], c, { radius: Math.min(.022, minSize * .22) });
    else orientedBox(mat[i], c);
  }

  // Tailored shirt finish: collar tabs, placket buttons, shoulder yoke,
  // hemline and small cuff bands all follow the source torso/arm envelopes.
  const torsoFront = front(shirt), torsoBack = back(shirt);
  for (const side of [-1, 1]) roundedBox(shirtMat, shirt.box.center[0] + side * shirt.box.size[0] * .16, shirt.box.max[1] - .022, torsoFront, .038, .008, .002, .001, { seg: 1, res: 1, uv: .12 });
  for (let i = 0; i < 3; i++) button(tealMat, shirt.box.center[0] - shirt.box.size[0] * .03, shirt.box.center[1] + shirt.box.size[1] * (.10 - i * .13), torsoFront + .001, .0035);
  rod(shirtMat, [shirt.box.min[0] + shirt.box.size[0] * .18, shirt.box.max[1] - .065, torsoFront], [shirt.box.max[0] - shirt.box.size[0] * .18, shirt.box.max[1] - .065, torsoFront], .0011, 5);
  rod(shirtMat, [shirt.box.center[0], shirt.box.min[1] + shirt.box.size[1] * .07, torsoFront], [shirt.box.center[0], shirt.box.min[1] + shirt.box.size[1] * .18, torsoFront], .001, 5);
  rod(shirtMat, [shirt.box.center[0], shirt.box.max[1] - .06, torsoBack], [shirt.box.center[0], shirt.box.min[1] + shirt.box.size[1] * .10, torsoBack], .0008, 5);
  for (const i of [14, 15, 26, 27]) if (components[i]) {
    const c = components[i], y = c.box.center[1] - c.box.size[1] * .26;
    rod(shirtMat, [c.box.min[0] + c.box.size[0] * .18, y, c.box.center[2]], [c.box.max[0] - c.box.size[0] * .18, y, c.box.center[2]], .001, 5);
  }

  // Apron panel and straps are present on both the basic and active variants.
  if (ivory) {
    const b = ivory.box, tile = row.short.includes('barista-002') ? 2 : row.short.includes('restaurant') ? 3 : row.short.includes('market') ? 1 : 0;
    atlasDecal(labelMat, [b.center[0], b.center[1] + b.size[1] * .16, front(ivory) + .0005], Math.min(.19, b.size[0] * .66), Math.min(.085, b.size[1] * .22), tile);
    rod(ivoryMat, [b.min[0] + .009, b.min[1] + .012, front(ivory)], [b.max[0] - .009, b.min[1] + .012, front(ivory)], .001, 5);
    rod(ivoryMat, [b.min[0] + .009, b.max[1] - .012, front(ivory)], [b.max[0] - .009, b.max[1] - .012, front(ivory)], .001, 5);
    for (const side of [-1, 1]) rod(ivoryMat, [b.center[0] + side * (b.size[0] / 2 - .009), b.min[1] + .018, front(ivory)], [b.center[0] + side * (b.size[0] / 2 - .009), b.max[1] - .018, front(ivory)], .001, 5);
    if (pocket) {
      const p = pocket.box, z = front(pocket);
      rod(shirtMat, [p.min[0] + .006, p.max[1] - .008, z], [p.max[0] - .006, p.max[1] - .008, z], .001, 5);
      rod(shirtMat, [p.min[0] + .006, p.min[1] + .008, z], [p.min[0] + .006, p.max[1] - .008, z], .001, 5);
      rod(shirtMat, [p.max[0] - .006, p.min[1] + .008, z], [p.max[0] - .006, p.max[1] - .008, z], .001, 5);
    }
  }

  // Shoes and trousers get tonal seam marks without changing their source
  // silhouette or ground contact.
  for (const i of [0, 6]) {
    const c = components[i], y = c.box.max[1] - .006;
    rod(darkMat, [c.box.min[0] + .012, y, c.box.center[2] + c.box.size[2] * .08], [c.box.max[0] - .012, y, c.box.center[2] + c.box.size[2] * .08], .0012, 5);
  }
  for (const i of [1, 7]) {
    const c = components[i], z = front(c) - .0003;
    rod(darkMat, [c.box.center[0], c.box.min[1] + .03, z], [c.box.center[0], c.box.max[1] - .04, z], .001, 5);
  }

  const active = row.short.includes('-002-');
  const kind = row.short.includes('restaurant') ? 'server' : row.short.includes('market') ? 'vendor' : 'barista';
  const props = components.filter((c, i) => i > 42 && c !== ivory && c !== shirt && c !== skin && c !== hair && c.box.center[1] < row.h * .85);

  if (kind === 'server') {
    const tray = components.find(c => c.box.size[0] > .42 && c.box.size[1] < .07 && c.box.size[2] > .25);
    if (tray) {
      const b = tray.box, z = front(tray);
      rod(tealMat, [b.min[0] + .012, b.max[1] - .006, z], [b.max[0] - .012, b.max[1] - .006, z], .0015, 5);
      rod(tealMat, [b.min[0] + .012, b.min[1] + .006, z], [b.max[0] - .012, b.min[1] + .006, z], .001, 5);
      button(ivoryMat, b.min[0] + .028, b.max[1] + .001, b.min[2] + .03, .004);
      button(ivoryMat, b.max[0] - .028, b.max[1] + .001, b.min[2] + .03, .004);
      const dishes = components.filter(c => c !== tray && c.box.center[1] > tray.box.center[1] && c.box.center[1] < tray.box.max[1] + .12 && c.box.center[2] > tray.box.center[2] && c.box.size[0] > .08 && c.color[0] > .7);
      for (const dish of dishes) {
        const d = dish.box;
        rod(ivoryMat, [d.min[0] + .008, d.center[1], d.center[2]], [d.max[0] - .008, d.center[1], d.center[2]], .001, 5);
        button(tealMat, d.center[0], d.max[1] + .001, d.center[2], Math.min(.006, d.size[0] * .12));
      }
      // A tiny service ticket on the same tray colour, kept within the tray.
      atlasDecal(labelMat, [b.center[0], b.center[1] + .004, z + .001], .09, .028, 3);
    }
  } else {
    // A small carried cup/food item keeps the original handheld equipment and
    // gains rings, a label band and a top highlight. All marks stay inside its
    // existing AABB, so its catalogue silhouette remains the authority.
    const carry = props.filter(c => c.box.size[0] > .08 && c.box.size[1] > .05).sort((a, b) => b.box.size[0] * b.box.size[1] - a.box.size[0] * a.box.size[1])[0];
    if (carry) {
      const b = carry.box, z = front(carry), ringY = b.min[1] + b.size[1] * .28;
      rod(tealMat, [b.min[0] + .008, ringY, z], [b.max[0] - .008, ringY, z], .0012, 5);
      rod(ivoryMat, [b.min[0] + .012, b.max[1] - .014, z], [b.max[0] - .012, b.max[1] - .014, z], .001, 5);
      button(ivoryMat, b.center[0], b.center[1], z + .001, Math.min(.005, b.size[0] * .12));
      if (kind === 'barista') atlasDecal(labelMat, [b.center[0], b.center[1] - b.size[1] * .12, z + .001], Math.min(.06, b.size[0] * .55), Math.min(.034, b.size[1] * .22), active ? 2 : 0);
    }
    // Market tools get two small original-colour handle bands; barista tools
    // get a clipped apron pen, both tied to source component bounds.
    const long = props.filter(c => c.box.size[1] > .25 && c.box.size[0] < .08).sort((a, b) => b.box.size[1] - a.box.size[1])[0];
    if (long) for (const t of [.34, .47, .60]) {
      const y = long.box.min[1] + long.box.size[1] * t, x = long.box.center[0], z = front(long);
      rod(brownMat, [x - .012, y, z], [x + .012, y, z], .001, 5);
    }
  }

  // A friendly name badge remains on the original ivory accessory; this is a
  // separate paper face, not a recolour of the source apron or clothing.
  const badge = components.find(c => c.color[0] > .8 && c.box.size[0] > .06 && c.box.size[0] < .12 && c.box.size[1] < .09 && c.box.center[1] > 1.05);
  if (badge) atlasDecal(labelMat, [badge.box.center[0], badge.box.center[1], front(badge) + .0005], badge.box.size[0] * .78, badge.box.size[1] * .68, kind === 'server' ? 3 : kind === 'vendor' ? 1 : active ? 2 : 0);

  // Fit the complete refined asset to the catalog, retaining floor contact and
  // centred x/z. Source shells therefore stay within the requested proportion
  // tolerance even when the small surface marks are included.
  const whole = bounds(allParts().flatMap(p => p.positions));
  const scale = [row.w / whole.size[0], row.h / whole.size[1], row.d / whole.size[2]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - whole.center[0]) * scale[0];
      p.positions[i + 1] = (p.positions[i + 1] - whole.min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - whole.center[2]) * scale[2];
      const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    const b = bounds(p.positions); p.box = { min: b.min, max: b.max };
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: [await atlasTexture()], bake: { rays: 32, far: .12, strength: .18 } };
}
