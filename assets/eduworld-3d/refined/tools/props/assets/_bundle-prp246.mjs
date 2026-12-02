// Leopard and tiger: smooth, source-proportioned animals facing +z.  The source
// GLBs use vertex colours over white material factors, so every coat/detail
// swatch below is decoded from that individual animal's original geometry.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const ACCESSOR_WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT = {
  5121: { bytes: 1, read: 'readUInt8', max: 255 },
  5123: { bytes: 2, read: 'readUInt16LE', max: 65535 },
  5125: { bytes: 4, read: 'readUInt32LE', max: 4294967295 },
  5126: { bytes: 4, read: 'readFloatLE', max: 1 },
};

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];

function accessor(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView];
  const info = COMPONENT[a.componentType], width = ACCESSOR_WIDTH[a.type];
  const stride = view.byteStride || width * info.bytes, start = (view.byteOffset || 0) + (a.byteOffset || 0);
  const divisor = a.normalized ? info.max : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    binary[info.read](start + i * stride + k * info.bytes) / divisor));
}

function readOriginal(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`), jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString().trim()), binary = file.subarray(28 + jsonLength);
  const mesh = json.meshes[0], primitive = (material) => mesh.primitives.find((p) => p.material === material);
  const colorsOf = (p) => {
    if (!p?.attributes.COLOR_0) throw new Error(`${short}: missing original vertex colours`);
    const values = accessor(json, binary, p.attributes.COLOR_0), factor = json.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const counts = new Map();
    for (const value of values) {
      const rgb = value.slice(0, 3).map((c, i) => Math.round(c * factor[i] * 255)), key = rgb.join(',');
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts].map(([key, count]) => ({ rgb: key.split(',').map(Number), count })).sort((a, b) => b.count - a.count);
  };
  const coatColors = colorsOf(primitive(0)), details = colorsOf(primitive(2));
  const source = {
    coat: coatColors[0].rgb,
    marking: coatColors[1]?.rgb || coatColors[0].rgb,
    underside: coatColors[2]?.rgb || null,
    eye: [...details].sort((a, b) => a.rgb.reduce((s, v) => s + v, 0) - b.rgb.reduce((s, v) => s + v, 0))[0].rgb,
    glint: [...details].sort((a, b) => b.rgb.reduce((s, v) => s + v, 0) - a.rgb.reduce((s, v) => s + v, 0))[0].rgb,
    anchors: Object.fromEntries(json.nodes.filter((n) => n.translation).map((n) => [n.name, n.translation])),
  };
  return source;
}

function record(material, positions, normals, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs: Array(positions.length / 3 * 2).fill(0), indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, center, radii, longitude = 16, latitude = 10) {
  const P = [], N = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      P.push(center[0] + radii[0] * cp * ct, center[1] + radii[1] * sp, center[2] + radii[2] * cp * st);
      N.push(...unit([cp * ct / radii[0], sp / radii[1], cp * st / radii[2]]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return record(material, P, N, I);
}

function tubePath(material, controls, radii, sides = 8, steps = 3) {
  const samples = [];
  for (let span = 0; span < controls.length - 1; span++) {
    const p0 = controls[Math.max(0, span - 1)], p1 = controls[span], p2 = controls[span + 1], p3 = controls[Math.min(controls.length - 1, span + 2)];
    const r0 = radii[Math.max(0, span - 1)], r1 = radii[span], r2 = radii[span + 1], r3 = radii[Math.min(radii.length - 1, span + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      samples.push({ point: [0, 1, 2].map((k) => catmull(p0[k], p1[k], p2[k], p3[k])), radius: catmull(r0, r1, r2, r3) });
    }
  }
  samples.push({ point: [...controls.at(-1)], radius: radii.at(-1) });
  const P = [], N = [], I = [];
  for (let j = 0; j < samples.length; j++) {
    const tangent = unit(sub(samples[Math.min(j + 1, samples.length - 1)].point, samples[Math.max(j - 1, 0)].point));
    const u = unit(cross(tangent, Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = unit(cross(tangent, u));
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(samples[j].point, mul(radial, Math.max(0, samples[j].radius)))); N.push(...radial);
    }
  }
  for (let j = 0; j < samples.length - 1; j++) for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides, a = j * sides + i, b = j * sides + next, c = (j + 1) * sides + next, d = (j + 1) * sides + i;
    I.push(a, b, c, a, c, d);
  }
  return record(material, P, N, I);
}

// Parametric patch on an ellipsoid; the slight normal lift prevents z-fighting
// while keeping these markings curved to the source-shaped body surface.
function bodyPoint(center, radii, u, theta, lift = 0) {
  const f = Math.sqrt(Math.max(0, 1 - u * u));
  const p = [center[0] + radii[0] * f * Math.sin(theta), center[1] + radii[1] * f * Math.cos(theta), center[2] + radii[2] * u];
  const n = unit([(p[0] - center[0]) / (radii[0] * radii[0]), (p[1] - center[1]) / (radii[1] * radii[1]), (p[2] - center[2]) / (radii[2] * radii[2])]);
  return { p: add(p, mul(n, lift)), n };
}

function rosette(material, center, radii, u0, theta0, halfZ, halfAngle) {
  const P = [], N = [], I = [], around = 12;
  for (const scale of [1, .48]) for (let i = 0; i < around; i++) {
    const a = 2 * Math.PI * i / around, u = u0 + Math.cos(a) * halfZ * scale / radii[2];
    const q = bodyPoint(center, radii, u, theta0 + Math.sin(a) * halfAngle * scale, .00025);
    P.push(...q.p); N.push(...q.n);
  }
  for (let i = 0; i < around; i++) {
    const j = (i + 1) % around;
    I.push(i, j, around + j, i, around + j, around + i);
  }
  record(material, P, N, I);
}

function bodyStripe(material, center, radii, u0, halfZ) {
  const P = [], N = [], I = [], around = 24;
  for (const u of [u0 - halfZ / radii[2], u0 + halfZ / radii[2]]) for (let i = 0; i <= around; i++) {
    const q = bodyPoint(center, radii, u, i / around * Math.PI * 2, .00018);
    P.push(...q.p); N.push(...q.n);
  }
  for (let i = 0; i < around; i++) {
    const a = i, b = i + 1, c = around + 2 + i, d = around + 1 + i;
    I.push(a, c, b, a, d, c);
  }
  record(material, P, N, I);
}

function limbBand(material, centerX, centerZ, y, radius, halfHeight) {
  const P = [], N = [], I = [], around = 16;
  for (const yy of [y - halfHeight, y + halfHeight]) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2, n = [Math.cos(a), 0, Math.sin(a)];
    P.push(centerX + n[0] * radius, yy, centerZ + n[2] * radius); N.push(...n);
  }
  for (let i = 0; i < around; i++) {
    const a = i, b = i + 1, c = around + 2 + i, d = around + 1 + i;
    I.push(a, c, b, a, d, c);
  }
  record(material, P, N, I);
}

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], part.positions[i + k]); hi[k] = Math.max(hi[k], part.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (hi[k] - lo[k]));
  for (const part of parts) {
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) * scale[k];
        part.normals[i + k] /= scale[k];
        part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]); part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
      }
      const n = unit(part.normals.slice(i, i + 3)); n.forEach((v, k) => { part.normals[i + k] = v; });
    }
  }
}

function makeLeopard(row, source, mat) {
  const a = source.anchors, bodyCenter = [0, .316, .363], bodyRadii = [.19204, .1295, .492];
  // Low oval torso, compact shoulder and forward head follow the original bounds.
  ellipsoid(mat.coat, bodyCenter, bodyRadii, 20, 12);
  ellipsoid(mat.coat, [0, .495, .765], [.101, .119, .198], 16, 10); // connecting throat
  ellipsoid(mat.coat, [0, .640, .938], [.117, .085, .189], 18, 12);
  ellipsoid(mat.coat, [0, .635, 1.089], [.090, .0615, .097], 16, 10); // soft muzzle

  // Four close-set slim legs keep the low source stance and small rounded feet.
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const root = a[`${front ? 'front' : 'hind'}.${side < 0 ? 'left' : 'right'}.root`];
    const foot = a[`${front ? 'front' : 'hind'}.${side < 0 ? 'left' : 'right'}.contact`];
    const ankleZ = front ? .6433 : .07176, x = side * .1287;
    tubePath(mat.coat, [[root[0], .365, root[2]], [side * .111, .265, (root[2] * .68 + foot[2] * .32)], [x, .105, ankleZ], [x, .045, ankleZ]], [.043, .034, .026, .021], 8, 2);
    ellipsoid(mat.coat, [x, .023, ankleZ], [.058, .023, .092], 12, 8);
    // Three tiny toe lobes are the same warm coat colour, not dark claws.
    for (const toe of [-1, 0, 1]) ellipsoid(mat.coat, [x + toe * .021, .019, ankleZ + .048], [.020, .017, .036], 8, 6);
  }

  // A thin backward taper reaches the original rear tip, with no squared end.
  tubePath(mat.coat, [[0, .345, -.105], [0, .372, -.29], [.012, .400, -.62], [.030, .418, -.91], [.052, .426, -row.d / 2]], [.025, .018, .011, .005, 0], 9, 3);

  // Rounded source-position ears, inner bowls and paired forward-facing eyes.
  for (const side of [-1, 1]) {
    ellipsoid(mat.coat, [side * .100, .781, .929], [.0435, .0625, .024], 12, 8);
    ellipsoid(mat.marking, [side * .100, .782, .950], [.018, .031, .004], 10, 7); // inset dark ear
    const eyeAnchor = a[`eye.${side < 0 ? 'left' : 'right'}`];
    ellipsoid(mat.eye, eyeAnchor, [.0108, .0108, .0115], 10, 7);
    ellipsoid(mat.glint, [eyeAnchor[0] - side * .002, eyeAnchor[1] + .003, eyeAnchor[2] + .008], [.0026, .0026, .0018], 8, 6);
    // Small cheek spots and whisker follicles remain close to the head surface.
    ellipsoid(mat.marking, [side * .071, .622, 1.083], [.009, .008, .006], 8, 5);
    ellipsoid(mat.marking, [side * .050, .603, 1.092], [.007, .006, .005], 8, 5);
  }
  ellipsoid(mat.marking, [0, .650, 1.175], [.023, .0145, .013], 10, 7); // soft dark nose
  tubePath(mat.marking, [[-.024, .603, 1.153], [0, .597, 1.160], [.024, .603, 1.153]], [.0022, .0018, .0022], 6, 2); // mouth seam

  // Rosette rings sit on the rounded coat, leaving their warm centres visible.
  for (let j = 0; j < 6; j++) {
    const u = -.74 + j * .296;
    for (const theta of [-1.10, -.70, -.27, .18, .62, 1.05]) {
      const stagger = ((j % 2) ? .052 : -.025) / bodyRadii[2];
      rosette(mat.marking, bodyCenter, bodyRadii, u + stagger, theta, .023, .095);
    }
  }
  // A few smaller brow/temple rosettes continue the same source coat pattern.
  for (const side of [-1, 1]) for (const z of [.87, .97, 1.04]) {
    const headU = (z - .938) / .189;
    const theta = side * .72;
    // The marks are shallow ellipses fitted to the cheek rather than floating blocks.
    const cx = side * (.071 + (z - .87) * .08), cy = .66 - Math.abs(z - .94) * .12;
    ellipsoid(mat.marking, [cx, cy, z], [.008, .006, .014], 8, 5);
  }
}

function makeTiger(row, source, mat) {
  const a = source.anchors;
  const bodyCenter = [0, a['body-centre'][1], a['body-centre'][2]], bodyRadii = [row.w * .5, row.h * .20, row.d * .17];
  // Long, striped barrel; the chest and raised head overlap naturally at the shoulder.
  ellipsoid(mat.coat, bodyCenter, bodyRadii, 20, 12);
  ellipsoid(mat.coat, [0, .690, 1.025], [.175, .192, .250], 18, 12);
  ellipsoid(mat.coat, [0, .891, 1.320], [.1386, .181, .2455], 18, 12);
  ellipsoid(mat.under, [0, .828, 1.532], [.1155, .080, .1365], 16, 10); // source warm-ivory muzzle

  // Long articulated-looking legs and broad soft paws retain the original stance.
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const root = a[`${front ? 'front' : 'hind'}.${side < 0 ? 'left' : 'right'}.root`];
    const ankleZ = front ? .9049 : .1019, x = side * .165;
    tubePath(mat.coat, [[root[0], .465, root[2]], [side * .147, .325, root[2] * .68 + ankleZ * .32], [x, .115, ankleZ], [x, .055, ankleZ]], [.055, .045, .035, .028], 9, 2);
    ellipsoid(mat.coat, [x, .0295, ankleZ + .022], [.0745, .0295, .118], 12, 8);
    // Soft toe ridges subtly break the front edge of each broad paw.
    for (const toe of [-1, 0, 1]) ellipsoid(mat.coat, [x + toe * .029, .021, ankleZ + .080], [.022, .018, .034], 8, 6);
  }

  // Tapered tail trails behind the rump, matching the long rearward silhouette.
  tubePath(mat.coat, [[0, .500, -.045], [0, .515, -.33], [.018, .535, -.73], [.040, .550, -1.13], [.064, .555, -row.d / 2]], [.032, .022, .013, .006, 0], 9, 3);

  // Distinctive dark stripes form a curved, body-hugging pattern across the back and flanks.
  for (let i = 0; i < 9; i++) {
    const u = -.82 + i * .205;
    bodyStripe(mat.marking, bodyCenter, bodyRadii, u, row.d * .013);
  }
  // Slim wraparound leg bars echo the flank stripes while staying flush to each limb.
  for (const side of [-1, 1]) for (const z of [.126, .929]) for (const [y, r] of [[.205, .035], [.315, .043]]) {
    limbBand(mat.marking, side * .165, z, y, r, .0065);
  }

  // Source-sized ears, cheek pads, eyes and the rounded charcoal nose.
  for (const side of [-1, 1]) {
    ellipsoid(mat.coat, [side * .1287, row.h - .0815, 1.306], [.056, .0815, .031], 12, 8);
    ellipsoid(mat.marking, [side * .1287, row.h - .079, 1.332], [.025, .040, .005], 10, 7);
    ellipsoid(mat.coat, [side * .082, .835, 1.425], [.061, .080, .088], 14, 9); // integrated cheek
    const eyeAnchor = a[`eye.${side < 0 ? 'left' : 'right'}`];
    ellipsoid(mat.eye, eyeAnchor, [.014, .014, .016], 10, 7);
    ellipsoid(mat.glint, [eyeAnchor[0] - side * .0025, eyeAnchor[1] + .004, eyeAnchor[2] + .010], [.0032, .0030, .0022], 8, 6);
    // Three short, swept cheek marks keep the facial stripes subtle and source-toned.
    for (let j = 0; j < 2; j++) ellipsoid(mat.marking, [side * (.104 + j * .014), .807 - j * .032, 1.494 - j * .036], [.009, .006, .026], 8, 5);
  }
  ellipsoid(mat.marking, [0, .848, 1.653], [.0293, .0192, .0182], 12, 8);
  tubePath(mat.marking, [[-.052, .782, 1.622], [0, .774, 1.636], [.052, .782, 1.622]], [.003, .0024, .003], 6, 3);
}

export default async function make(row) {
  const kind = row.short === 'a160-leopard-001-v1' ? 'leopard' : row.short === 'a160-tiger-001-v1' ? 'tiger' : null;
  if (!kind) throw new Error(`Unsupported asset in prp246: ${row.short}`);
  const source = readOriginal(row.short);
  const materials = [
    { name: `Original ${kind} coat`, color: rgba(source.coat) },
    { name: `Original ${kind} dark markings and nose`, color: rgba(source.marking) },
    { name: `Original ${kind} eyes`, color: rgba(source.eye) },
    { name: `Original ${kind} eye glints`, color: rgba(source.glint) },
    { name: `Original ${kind} warm pale muzzle`, color: rgba(source.underside || source.glint) },
  ];
  const mat = { coat: 0, marking: 1, eye: 2, glint: 3, under: 4 };
  if (kind === 'leopard') makeLeopard(row, source, mat); else makeTiger(row, source, mat);
  fitCatalog(row);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: POSITION point budget exceeded (${points})`);
  return { materials, textures: [], bake: { strength: .18, far: .16, rays: 32 } };
}
