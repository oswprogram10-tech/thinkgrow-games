// Three original layouts, shared finish and artwork. Original meshes supply every structural size and colour.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { readOriginal, orient, bounds, smoothNormals } from './_bundle-prp282-original.mjs';
import makeTextures, { ATLAS } from './_bundle-prp282-textures.mjs';

const fine = { seg: 1, res: 1, uv: 0.4 };
const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export default async function make(row) {
  const original = readOriginal(row.short), byKey = new Map(original.map(p => [p.key, p]));
  const materials = [], materialKeys = new Map();
  const material = (name, color, texture = 0) => {
    const key = `${texture}:${color.join(',')}`;
    if (!materialKeys.has(key)) {
      materialKeys.set(key, materials.length); materials.push({ name, color, texture });
    }
    return materialKeys.get(key);
  };
  const steel = material('Matte fixing heads', PALETTE.steel.map(v => v / 255 * 0.34).concat(1), 2);
  const slot = material('Recesses', [0.026, 0.037, 0.048, 1], 0);
  const artwork = materials.length; materials.push({ name: 'Shared Korean signs and pictograms', texture: 5 });
  const mapPortrait = materials.length; materials.push({ name: 'Neighbourhood map print', texture: 3 });
  const mapLandscape = materials.length; materials.push({ name: 'Lectern interpretation print', texture: 4 });

  for (const p of original) {
    const wood = row.short.endsWith('003') && p.sourceMaterial === 0 && p.originalColor[0] > 0.5;
    p.material = material(`Original ${row.short} ${p.key}`, p.color, wood ? 1 : p.sourceMaterial === 1 ? 2 : 0);
    if (p.axes) {
      const size = p.localSize.slice(), center = p.center.slice();
      if (row.short.endsWith('002') && p.key === '0:2') { size[2] += 0.0115; center[2] += 0.00575; }
      const minSize = Math.min(...size), radius = Math.min(minSize * 0.16, p.sourceMaterial === 1 ? 0.004 : 0.007);
      const largePanel = p.key === '2:0' || (p.sourceMaterial === 0 && !wood && size[0] > 0.3);
      const built = roundedBox(p.material, 0, 0, 0, ...size, radius, { seg: largePanel ? 2 : 1, res: 0.22, uv: wood ? 0.8 : 0.35 });
      if (wood && size[1] > size[0]) {
        for (let i = 0; i < built.uvs.length; i += 2) [built.uvs[i], built.uvs[i + 1]] = [built.uvs[i + 1], built.uvs[i]];
      }
      p.built = orient(built, p.axes, center);
    } else {
      // Keep the original bent canopy, rounded route lines, markers, badge and buttons.
      const built = { material: p.material, positions: p.positions.slice(), normals: p.normals.slice(),
        indices: p.indices.slice(), uvs: [], box: p.box };
      for (let i = 0; i < built.positions.length; i += 3) built.uvs.push(built.positions[i] / 0.3, built.positions[i + 1] / 0.3);
      allParts().push(smoothNormals(built)); p.built = built;
    }
  }

  const get = key => byKey.get(key);
  function atlasDecal(center, w, h, facing, region, axes = identity, origin = [0, 0, 0]) {
    const p = decal(artwork, ...center, w, h, facing), [x, y, rw, rh] = ATLAS[region];
    p.uvs = p.uvs.map((v, i) => i % 2 ? (y + 0.5 + v * (rh - 1)) / 256 : (x + 0.5 + v * (rw - 1)) / 512);
    return orient(p, axes, origin);
  }
  function facePrint(p, region, fraction = 0.8) {
    const up = row.short.endsWith('003'), [w, h, d] = p.localSize;
    return atlasDecal(up ? [0, h / 2 + 0.0006, 0] : [0, 0, d / 2 + 0.0006],
      w * fraction, (up ? d : h) * fraction, up ? 'up' : '+z', region, p.axes, p.center);
  }
  function screw(x, y, z, axis = 'y', r = 0.008) {
    cylinder(steel, x, y, z, r, 0.003, { axis, seg: 6, res: 1 });
    if (axis === 'y') box(slot, x, y + 0.0016, z, r * 1.3, 0.0006, r * 0.2);
    else if (axis === 'z') box(slot, x, y, z + 0.0016, r * 1.3, r * 0.2, 0.0006);
    else box(slot, x + 0.0016, y, z, 0.0006, r * 0.2, r * 1.3);
  }
  function anchors(p) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      screw(p.center[0] + sx * p.size[0] * 0.31, p.box.max[1] + 0.001, p.center[2] + sz * p.size[2] * 0.34);
    }
  }
  function tactileDot(mat, x, y, z) {
    const radius = 0.0018, positions = [x, y, z + radius], normals = [0, 0, 1], uvs = [0.5, 0.5], indices = [];
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + c * radius, y + s * radius, z); normals.push(c * 0.866, s * 0.866, 0.5);
      uvs.push(0.5 + c * 0.5, 0.5 + s * 0.5); indices.push(0, i + 1, (i + 1) % 6 + 1);
    }
    allParts().push({ material: mat, positions, normals, uvs, indices, box: bounds(positions) });
  }
  function mapFixings(p) {
    const up = row.short.endsWith('003'), [w, h, d] = p.localSize;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const local = up ? [a * (w / 2 - 0.017), h / 2 + 0.0015, b * (d / 2 - 0.017)]
        : [a * (w / 2 - 0.014), b * (h / 2 - 0.018), d / 2 + 0.0015];
      const start = allParts().length;
      screw(...local, up ? 'y' : 'z', 0.0045);
      for (const part of allParts().slice(start)) orient(part, p.axes, p.center);
    }
  }

  const paper = get('2:0'), up = row.short.endsWith('003');
  const [pw, ph, pd] = paper.localSize;
  const printedMap = up
    ? decal(mapLandscape, 0, ph / 2 + 0.0004, 0, pw - 0.012, pd - 0.012, 'up')
    : decal(mapPortrait, 0, 0, pd / 2 + 0.0004, pw - 0.009, ph - 0.009, '+z');
  orient(printedMap, paper.axes, paper.center);
  mapFixings(paper);
  for (const [key, image] of [['2:4', 'book'], ['2:5', 'tree'], ['2:6', 'play']]) facePrint(get(key), image, 0.78);

  if (up) {
    anchors(get('1:0')); anchors(get('1:1'));
    const wood = get('0:5').material;
    // The original cross-brace ends between the pairs of legs: matching side rails make the joints physical.
    for (const sx of [-1, 1]) {
      roundedBox(wood, sx * 0.43796, 0.53981, 0.02, 0.047, 0.04583, 0.41, 0.004, fine);
      for (const z of [-0.165, 0.205]) screw(sx * 0.43796 + 0.036, 0.54, z, 'x', 0.007);
    }
    // Under-panel fixing straps follow the actual tilted board, without changing its face or footprint.
    const board = get('0:4');
    for (const x of [-0.33, 0.33]) {
      orient(roundedBox(steel, x, -board.localSize[1] / 2 - 0.003, 0, 0.045, 0.009, 0.24, 0.002, fine), board.axes, board.center);
    }
    atlasDecal([0, 0.541, 0.044], 0.19, 0.028, '+z', 'timber');
  } else if (row.short.endsWith('002')) {
    const base = get('1:0'), column = get('0:0'); anchors(base);
    const blue = column.material, seam = material('Blue access seams', column.color.map((v, i) => i < 3 ? v * 0.72 : v));
    // Small access cover, concealed hinges, latch and cooling slots on the original blue pedestal.
    const rearZ = column.box.min[2] - 0.0007;
    for (const x of [-0.119, 0.119]) roundedBox(seam, x, 0.43, rearZ, 0.0022, 0.47, 0.0015, 0.0006, fine);
    for (const y of [0.195, 0.665]) roundedBox(seam, 0, y, rearZ, 0.24, 0.0022, 0.0015, 0.0006, fine);
    atlasDecal([0, 0.535, rearZ - 0.001], 0.215, 0.075, '-z', 'service');
    roundedBox(steel, -0.086, 0.34, rearZ - 0.002, 0.015, 0.035, 0.005, 0.003, fine);
    for (const y of [0.27, 0.58]) roundedBox(blue, 0.119, y, rearZ - 0.001, 0.016, 0.045, 0.004, 0.002, fine);
    for (let i = 0; i < 4; i++) roundedBox(seam, column.box.max[0] + 0.0007, 0.63 + i * 0.019, -0.069, 0.002, 0.005, 0.087, 0.001, fine);
    let buttonNumber = 0;
    for (const [key, symbol] of [['2:8', 'info'], ['2:9', 'sound'], ['2:10', 'access']]) {
      const button = get(key);
      cylinder(steel, button.center[0], button.center[1], 0.217, 0.0225, 0.008, { axis: 'z', seg: 12, res: 1 });
      atlasDecal([button.center[0], button.center[1], button.box.max[2] + 0.0001], 0.024, 0.024, '+z', symbol);
      buttonNumber++;
      for (let i = 0; i < buttonNumber; i++) tactileDot(get('0:2').material,
        button.center[0] - 0.035, button.center[1] + (i - (buttonNumber - 1) / 2) * 0.006, 0.2188);
    }
    const enclosure = get('0:1');
    for (const x of [-1, 1]) for (const y of [0.875, 1.722]) screw(x * 0.243, y, enclosure.box.max[2] + 0.001, 'z', 0.005);
    for (let i = 0; i < 5; i++) cylinder(slot, -0.065 + i * 0.014, 0.903, enclosure.box.max[2] + 0.0005, 0.003, 0.002, { axis: 'z', seg: 6, res: 1 });
  } else {
    const board = get('0:0'), cap = get('0:1'); anchors(get('1:0')); anchors(get('1:2'));
    const navy = get('1:1').material;
    // Keep both original posts at their measured 70 x 86 mm section; brackets and sleeves sit on them.
    for (const key of ['1:1', '1:3']) {
      const p = get(key);
      roundedBox(navy, p.center[0], 0.077, p.center[2], p.size[0] + 0.009, 0.047, p.size[2] + 0.009, 0.003, fine);
      for (const y of [1.04, 1.77]) {
        roundedBox(navy, p.center[0], y, -0.082, 0.088, 0.035, 0.036, 0.003, fine);
        screw(p.center[0], y, -0.101, 'z', 0.0055);
      }
    }
    roundedBox(board.material, 0, 2.0, board.center[2], 0.5, 0.012, 0.064, 0.002, fine);
    const badge = get('2:8');
    cylinder(badge.material, 0, badge.center[1], 0.049, 0.057, 0.03, { axis: 'z', seg: 16, res: 1 });
    atlasDecal([0, cap.center[1], cap.box.max[2] + 0.0006], 0.61, 0.055, '+z', 'header');
    for (const x of [-0.438, 0.438]) screw(x, cap.center[1], cap.box.max[2] + 0.001, 'z', 0.0045);
    atlasDecal([0, 1.03, board.box.min[2] - 0.0007], 0.17, 0.043, '-z', 'rear');
    for (const x of [-0.363, 0.363]) for (const y of [0.865, 1.925]) screw(x, y, board.box.min[2] - 0.001, 'z', 0.005);
  }

  // The catalogue rounds the originals' dimensions. Fit the final, actual vertices exactly to that envelope.
  const geometry = allParts(), global = bounds(geometry.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (global.max[k] - global.min[k]));
  const middle = global.min.map((v, k) => (v + global.max[k]) / 2);
  for (const part of geometry) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - (k === 1 ? global.min[k] : middle[k])) * scale[k];
        part.normals[i + k] = normal[k] / length;
      }
    }
    part.box = bounds(part.positions);
  }
  const points = geometry.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: await makeTextures(), bake: { strength: 0.12 } };
}
