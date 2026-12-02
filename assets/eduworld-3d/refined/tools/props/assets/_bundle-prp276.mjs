// Traffic furniture: original measured components and colours with rounded
// housings, open visors, optical lenses and small maintainable street hardware.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing } from '../../style.mjs';
import { source, bounds } from './_bundle-prp276-source.mjs';

const CHEAP = { seg: 1, res: 100, uv: 0.2 };
const srgb = v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const hex = color => '#' + color.slice(0, 3).map(v => srgb(v).toString(16).padStart(2, '0')).join('');

function mesh(material, positions, normals, uvs, indices, extra = {}) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions), ...extra };
  allParts().push(p); return p;
}

// A hollow arched shade, with the same exterior bounds as each original visor.
function hood(material, cx, bottom, cz, width, height, depth, angle = 0, n = 8) {
  const P = [], N = [], U = [], I = [], wall = Math.min(0.006, height * 0.16);
  const point = (a, inner, z) => [(width / 2 - (inner ? wall : 0)) * Math.cos(a), (height - (inner ? wall : 0)) * Math.sin(a), z];
  const quad = (ps, ns) => {
    const b = P.length / 3; P.push(...ps.flat()); N.push(...ns.flat()); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  };
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI / n, b = (i + 1) * Math.PI / n;
    const na = [Math.cos(a), Math.sin(a), 0], nb = [Math.cos(b), Math.sin(b), 0];
    quad([point(a, false, -depth / 2), point(a, false, depth / 2), point(b, false, depth / 2), point(b, false, -depth / 2)], [na, na, nb, nb]);
    quad([point(b, true, -depth / 2), point(b, true, depth / 2), point(a, true, depth / 2), point(a, true, -depth / 2)], [nb.map(v => -v), nb.map(v => -v), na.map(v => -v), na.map(v => -v)]);
    quad([point(a, false, depth / 2), point(a, true, depth / 2), point(b, true, depth / 2), point(b, false, depth / 2)], Array(4).fill([0, 0, 1]));
    quad([point(a, true, -depth / 2), point(a, false, -depth / 2), point(b, false, -depth / 2), point(b, true, -depth / 2)], Array(4).fill([0, 0, -1]));
  }
  for (const a of [0, Math.PI]) quad([point(a, false, -depth / 2), point(a, true, -depth / 2), point(a, true, depth / 2), point(a, false, depth / 2)], Array(4).fill([0, -1, 0]));
  return transform(mesh(material, P, N, U, I), { rotY: angle, move: [cx, bottom, cz] });
}

function annulus(material, center, radius, width, facing = '+z') {
  const P = [], N = [], U = [], I = [], n = 12;
  const axis = facing.endsWith('x') ? 0 : 2, sign = facing.startsWith('-') ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const angles = [i, i + 1, i + 1, i].map(v => v * Math.PI * 2 / n), radii = [radius, radius, radius - width, radius - width], b = P.length / 3;
    for (let k = 0; k < 4; k++) {
      const x = radii[k] * Math.cos(angles[k]), y = radii[k] * Math.sin(angles[k]);
      P.push(center[0] + (axis === 2 ? x * sign : 0), center[1] + y, center[2] + (axis === 0 ? -x * sign : 0));
      N.push(axis === 0 ? sign : 0, 0, axis === 2 ? sign : 0); U.push(0, 0);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return mesh(material, P, N, U, I, { decal: true });
}

async function sharedTextures() {
  const ivory = '#' + PALETTE.ivory.map(v => v.toString(16)).join('');
  const tiles = [
    ['눌러요', '#f5c526', '#293642'], ['서울 · 교통시설', '#3a444d', ivory],
    ['점검구  01', '#3a444d', ivory], ['⚡ 전기 주의', '#3a444d', ivory],
    ['중앙 사거리', '#1e362d', '#dfb43a'], ['TG  012  ·  점검 완료', '#3a444d', ivory],
    ['24', '#1e242a', '#ffae00'], ['보행신호', '#1e242a', ivory],
  ];
  const labels = tiles.map(([text, bg, ink], i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${bg}"/><rect x="5" y="5" width="246" height="54" rx="5" fill="none" stroke="${ink}" stroke-width="1"/><text x="128" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 6 ? 48 : 25}" font-weight="bold" fill="${ink}">${text}</text></g>`;
  }).join('');
  return [
    // A neutral coating modulates the original linear colour, keeping its hue.
    await paintTexture(PALETTE.white.map(() => 255), { size: 128, chips: 1, seed: 276 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><radialGradient id="g"><stop stop-color="#ffffff"/><stop offset=".7" stop-color="#fafafa"/><stop offset="1" stop-color="#d9d9d9"/></radialGradient><pattern id="p" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2" fill="#ffffff"/><path d="M0 0H9V9" fill="none" stroke="#e2e2e2" stroke-width=".65"/></pattern></defs><rect width="128" height="128" fill="url(#g)"/><circle cx="64" cy="64" r="60" fill="url(#p)"/><path d="M32 30Q50 18 68 25" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></svg>`, 128, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${labels}</svg>`, 512, 256),
  ];
}

function atlas(material, tile, cx, cy, cz, w, h, facing = '+z') {
  const p = decal(material, cx, cy, cz, w, h, facing), col = tile % 2, row = Math.floor(tile / 2);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (row + (v * 0.98 + 0.01)) / 4 : (col + (v * 0.98 + 0.01)) / 2);
  return p;
}

// The shared writer asks this array to map its definitions to glTF materials.
// Extend that mapping locally so the original lens emission and brass finish
// survive, without modifying the shared writer or recolouring any source part.
function retainSourceShading(materials) {
  Object.defineProperty(materials, 'map', { value(callback, thisArg) {
    return Array.prototype.map.call(this, (material, index) => {
      const result = callback.call(thisArg, material, index, this);
      if (result?.pbrMetallicRoughness && material.physical) {
        const { emissiveFactor, ...surface } = material.physical;
        Object.assign(result.pbrMetallicRoughness, surface);
        if (emissiveFactor) result.emissiveFactor = emissiveFactor;
      }
      return result;
    });
  } });
  return materials;
}

function surfaceY(part, x, z) {
  let highest = -Infinity;
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map(index => part.positions.slice(index * 3, index * 3 + 3));
    const denominator = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(denominator) < 1e-10) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / denominator;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / denominator, w = 1 - u - v;
    if (Math.min(u, v, w) >= -1e-6) highest = Math.max(highest, u * a[1] + v * b[1] + w * c[1]);
  }
  if (!Number.isFinite(highest)) throw new Error('Foot fastener missed its supporting surface');
  return highest;
}

export default async function make(row) {
  const original = await source(row.short), p = original.parts, suffix = row.short.slice(-3), heritage = suffix === '004';
  const materials = retainSourceShading([]), indices = new Map();
  const mat = (name, color, texture, physical = {}) => {
    const key = color.map(v => v.toFixed(6)).join(',') + '/' + texture + '/' + JSON.stringify(physical);
    if (indices.has(key)) return indices.get(key);
    const i = materials.length; materials.push({ name, color, physical, ...(texture === undefined ? {} : { texture }) }); indices.set(key, i); return i;
  };
  for (const part of Object.values(p)) {
    const lens = /^(red|amber|green|sideRed|sideGreen|lowerRed|lowerAmber|lowerGreen|backRed|backAmber|backGreen|rightRed|rightAmber|rightGreen|leftRed|leftAmber|leftGreen|beacon)$/.test(part.name);
    part.material = mat(`${part.name} · original ${hex(part.color)}`, part.color, lens ? undefined : 0, part.physical);
    const [x, y, z] = part.center, [w, h, d] = part.size;
    if (part.kind === 'round') {
      roundedBox(part.material, x, y, z, w, h, d, Math.min(0.008, Math.min(w, h, d) * 0.22), { ...CHEAP, seg: part.name === 'housing' ? 2 : 1 });
    } else if (/Hood$|^hood$/.test(part.kind)) {
      const angle = { hood: 0, sideHood: 90, backHood: 180, leftHood: -90 }[part.kind];
      hood(part.material, x, part.min[1], z, Math.abs(angle) === 90 ? d : w, h, Math.abs(angle) === 90 ? w : d, angle);
    } else {
      mesh(part.material, part.positions.slice(), part.normals.slice(), Array.from({ length: part.positions.length / 3 }, (_, i) => [part.positions[i * 3] / 0.2, part.positions[i * 3 + 1] / 0.2]).flat(), part.indices.slice());
    }
  }
  const dark = p.mast.material, housing = p.housing.material;
  const silver = mat('Brushed fasteners', p.push?.color || p.cornice.color, 0, p.push?.physical || p.cornice.physical);
  const ink = mat('Rubber gaskets', (heritage ? p.mast.color : p.housing.color).map((v, i) => i === 3 ? v : v * 0.65));
  const print = mat('Shared Korean maintenance markings', [1, 1, 1, 1], 2);
  const bolt = (x, y, z, axis = 'z', material = silver, r = 0.007) => cylinder(material, x, y, z, r, 0.004, { axis, seg: 6, res: 100 });

  // Preserve the original disc diameters and centres; add a gasket and optical
  // microprism face, without replacing a coloured lens with another symbol.
  for (const part of Object.values(p).filter(part => !/hood/i.test(part.name) && /(?:Red|Amber|Green)$|^(red|amber|green)$/.test(part.name))) {
    const side = part.name.startsWith('side') || part.name.startsWith('right') || part.name.startsWith('left');
    const back = part.name.startsWith('back'), axis = side ? 0 : 2, sign = back || part.name.startsWith('left') ? -1 : 1;
    const face = side ? (sign === 1 ? '+x' : '-x') : (sign === 1 ? '+z' : '-z');
    const center = part.center.slice(); center[axis] = (sign === 1 ? part.max[axis] : part.min[axis]) + sign * 0.00035;
    const diameter = part.size[1];
    annulus(ink, center, diameter / 2 + 0.006, 0.005, face);
    const optical = mat(part.name + ' prismatic face', part.color, 1, part.physical);
    // Clip the printed square to a 12-sided disc, using its UVs as a lens map.
    const P = [], N = [], U = [], I = [], normal = [axis === 0 ? sign : 0, 0, axis === 2 ? sign : 0];
    P.push(...center); N.push(...normal); U.push(0.5, 0.5);
    for (let i = 0; i <= 12; i++) {
      const a = i * Math.PI / 6, r = diameter * 0.48, x = Math.cos(a), y = Math.sin(a), c = center.slice();
      c[axis === 0 ? 2 : 0] += (axis === 0 ? -sign : sign) * x * r; c[1] += y * r;
      P.push(...c); N.push(...normal); U.push(0.5 + x * 0.5, 0.5 - y * 0.5); if (i < 12) I.push(0, i + 1, i + 2);
    }
    mesh(optical, P, N, U, I, { decal: true });
  }

  const [mx, , mz] = p.mast.center;
  // Four original-footprint anchors, a raised service cover with its gasket,
  // hinge knuckles, key slot and an electrical inspection label.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = mx + sx * p.base.size[0] * 0.29, z = mz + sz * p.base.size[2] * 0.29;
    const footHeight = surfaceY(p.base, x, z);
    cylinder(dark, x, footHeight - 0.001, z, 0.015, 0.008, { seg: 8, res: 100 }); bolt(x, footHeight + 0.005, z, 'y', silver, 0.01);
  }
  const serviceZ = p.mast.max[2], serviceY = 0.50, serviceW = p.mast.size[0] * 0.7;
  roundedBox(ink, mx, serviceY, serviceZ + 0.001, serviceW, 0.21, 0.004, 0.003, CHEAP);
  roundedBox(dark, mx, serviceY, serviceZ + 0.003, serviceW - 0.009, 0.195, 0.004, 0.003, CHEAP);
  for (const sy of [-1, 1]) box(dark, mx - serviceW / 2 + 0.005, serviceY + sy * 0.065, serviceZ + 0.007, 0.012, 0.025, 0.008);
  bolt(mx + serviceW * 0.23, serviceY + 0.061, serviceZ + 0.008, 'z', silver, 0.005);
  atlas(print, 3, mx, serviceY - 0.035, serviceZ + 0.006, serviceW * 0.78, 0.025);
  atlas(print, heritage ? 4 : 1, mx, 0.76, serviceZ + 0.0015, p.mast.size[0] * 0.82, 0.031);

  function rearPanel(part, tile = 5) {
    const [x, y] = part.center, z = part.min[2], w = part.size[0] * 0.7, h = part.size[1] * 0.68;
    roundedBox(ink, x, y, z - 0.001, w, h, 0.004, 0.003, CHEAP);
    roundedBox(part.material, x, y, z - 0.003, w - 0.008, h - 0.01, 0.004, 0.003, CHEAP);
    for (const sy of [-1, 1]) {
      box(part.material, x - w / 2, y + sy * h * 0.3, z - 0.005, 0.016, 0.025, 0.012);
      bolt(x + w * 0.35, y + sy * h * 0.34, z - 0.006, 'z', silver, 0.0045);
    }
    atlas(print, tile, x, y, z - 0.0055, w * 0.84, Math.min(0.035, h * 0.3), '-z');
  }

  if (!heritage) {
    rearPanel(p.backboard);
    if (p.lowerBackboard) rearPanel(p.lowerBackboard, 2);
    // Attachment straps keep the catalog mast diameter. The small ears and
    // fasteners are only at the original mounting locations.
    const levels = suffix === '001' ? [2.33, 2.91] : suffix === '002' ? [1.93, 2.38] : [1.79, 2.57];
    for (const y of levels) {
      cylinder(dark, mx, y, mz, p.mast.size[0] / 2 + 0.003, 0.026, { seg: 8, res: 100 });
      const end = p.backboard.min[2], start = p.mast.max[2] - 0.01;
      if (end > start) roundedBox(dark, mx, y, (start + end) / 2, 0.045, 0.045, end - start + 0.008, 0.004, CHEAP);
      bolt(mx + p.mast.size[0] * 0.47, y, mz + 0.012, 'x', silver, 0.006);
    }
    const button = p.button, front = button.max[2];
    atlas(print, 0, button.center[0], button.max[1] - 0.025, front + 0.0005, button.size[0] * 0.85, 0.022);
    annulus(ink, [p.push.center[0], p.push.center[1], p.push.max[2] + 0.0002], p.push.size[0] * 0.54, 0.003);
    for (const sy of [-1, 1]) bolt(button.center[0], button.center[1] + sy * button.size[1] * 0.39, front + 0.002, 'z', silver, 0.0038);
    // A short arm-mounted dropper and cable gland connect the overhead head.
    if (suffix === '002') {
      for (const x of [-0.01, 0.31]) {
        roundedBox(dark, x, 3.015, 0.055, 0.029, 0.12, 0.04, 0.004, CHEAP);
        roundedBox(dark, x, 2.97, 0.08, 0.029, 0.03, 0.10, 0.004, CHEAP);
        bolt(x, 3.10, 0.043, 'z', silver, 0.008);
      }
      atlas(print, 1, -0.1, 3.236, 0.026, 0.35, 0.068);
      // Visible panel seams on the retained thick arm and upper brace.
      box(ink, 0.24, 3.101, 0.0405, 0.004, 0.064, 0.001);
      for (const y of [2.34, 2.19, 2.04]) {
        roundedBox(housing, -0.35, y, 0.242, 0.105, 0.009, 0.048, 0.003, CHEAP);
      }
    }
    if (suffix === '003') {
      atlas(print, 6, 0, 2.30, 0.2407, 0.12, 0.066);
      atlas(print, 7, 0, 1.752, 0.2407, 0.15, 0.032);
    }
    // Rear cable glands and protective short conduits stay close to the mast.
    const cablePanel = p.lowerBackboard || p.backboard;
    const y = cablePanel.min[1] + 0.075, rearZ = cablePanel.min[2] - 0.009;
    cylinder(dark, mx, y, rearZ, 0.013, 0.018, { axis: 'z', seg: 8, res: 100 });
    roundedBox(ink, mx, y - 0.09, rearZ - 0.008, 0.013, 0.17, 0.013, 0.005, CHEAP);
    // Measured stand-offs attach the entire conduit to the shaft, including
    // the cantilever model whose main signal is offset from the mast.
    const cableFront = rearZ - 0.0015, poleFront = p.mast.max[2] - 0.004;
    for (const cy of [y - 0.055, y - 0.15]) {
      box(dark, mx, cy, (poleFront + cableFront) / 2, 0.026, 0.012, cableFront - poleFront);
    }
    box(dark, mx, y, (poleFront + rearZ) / 2, 0.026, 0.024, rearZ - poleFront);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const q = p.housing;
      bolt(q.center[0] + sx * q.size[0] * 0.41, q.center[1] + sy * q.size[1] * 0.43, q.max[2] + 0.001, 'z', silver, 0.0045);
    }
  } else {
    // Four independent faces, brass visor lips and a cornice seam; no face is
    // repurposed into a back or a blank cabinet.
    for (const angle of [0, 90, 180, 270]) {
      for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
        const b = bolt(sx * 0.12, 2.55 + sy * 0.40, 0.152, 'z', p.cornice.material, 0.005);
        transform(b, { rotY: angle });
      }
      const line = box(ink, 0.143, 2.55, 0.1505, 0.002, 0.83, 0.001);
      transform(line, { rotY: angle });
      const label = atlas(print, 4, 0, 2.15, 0.151, 0.18, 0.025); transform(label, { rotY: angle });
    }
    // A fine joint follows the original brass eave; the green shaft remains
    // the original green, and its collar retains the original brass colour.
    for (const y of [3.013, 3.065]) roundedBox(p.cornice.material, 0, y, 0, 0.342, 0.006, 0.342, 0.002, CHEAP);
    for (const y of [0.36, 2.04]) cylinder(dark, 0, y, 0, 0.082, 0.024, { seg: 8, res: 100 });
  }

  // Only a translation and numerical-noise correction: all measured part
  // widths, height steps and end identities remain those of this original.
  const move = [-original.center[0], -original.min[1], -original.center[2]];
  for (const part of allParts()) transform(part, { move });
  const actual = bounds(allParts().flatMap(p => p.positions));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(actual.size[k] - expected[k]) > 0.000001) {
    throw new Error(`${row.short}: detail exceeded source ${['width', 'height', 'depth'][k]}: ${actual.size[k]} versus ${expected[k]}`);
  }
  if (Math.abs(actual.min[1]) > 0.000001 || Math.abs(actual.center[0]) > 0.000001 || Math.abs(actual.center[2]) > 0.000001) throw new Error('Traffic prop is not grounded and centred');
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000-point bundle limit`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.055 } };
}
