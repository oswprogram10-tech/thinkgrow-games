// Probability teaching equipment. Original lesson geometry and vertex palettes are authoritative.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';
import { readGlb, components, bounds, ORIGINALS } from './_bundle-prp336-glb.mjs';

const ATLAS_W = 512, ATLAS_H = 256;
const PATCH = {
  spinner: [0, 0, 320, 88], dice: [0, 88, 320, 88], service: [320, 0, 192, 88],
  gentle: [0, 176, 320, 80], screw: [384, 128, 64, 64], serial: [320, 200, 192, 56],
};
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
async function sharedTextures() {
  const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), border = hex(PALETTE.warmGrey);
  const plate = (x, y, w, h, title, caption) => `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="${w-4}" height="${h-4}" rx="10" fill="${paper}"/><rect x="7" y="7" width="${w-14}" height="${h-14}" rx="7" fill="none" stroke="${border}" stroke-width="2"/><text x="${w/2}" y="39" font-size="31" font-weight="bold">${title}</text><text x="${w/2}" y="65" font-size="19">${caption}</text></g>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei" fill="${ink}" text-anchor="middle">` +
    plate(0, 0, 320, 88, '확률 실험', '돌려 보고 관찰해요') +
    plate(0, 88, 320, 88, '주사위 실험', '굴려 보고 관찰해요') +
    plate(320, 0, 192, 88, '학습 교구', '함께 사용해요') +
    `<g transform="translate(0 176)"><rect x="2" y="2" width="316" height="76" rx="10" fill="${paper}"/><text x="160" y="49" font-size="32">살살 굴려요</text></g>` +
    `<g transform="translate(384 128)"><circle cx="32" cy="32" r="29" fill="#c6c8c7" stroke="#737b7d" stroke-width="3"/><circle cx="32" cy="32" r="23" fill="none" stroke="#e0e1dc" stroke-width="2"/><path d="M19 32H45 M32 19V45" stroke="#414c54" stroke-width="5" stroke-linecap="round"/></g>` +
    `<g transform="translate(320 200)"><rect x="2" y="2" width="188" height="52" rx="6" fill="${paper}"/><text x="96" y="24" font-size="17">교구 관리</text><text x="96" y="43" font-size="14">사용 후 제자리에</text></g></g></svg>`;
  return [
    await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 336 }),
    await woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.045 }, { size: 128, marks: false, seed: 336 }),
    await metalTexture([250, 250, 250], { size: 64, seed: 336 }),
    await fabricTexture([255, 255, 255], { size: 128, seed: 336 }),
    await drawing(atlas, ATLAS_W, ATLAS_H),
  ];
}

function exactPart(source, material) {
  // Weld only identical position/normal/UV tuples: all lesson outlines and pip locations stay exact.
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
  for (const v of source.indices) {
    const p = source.positions.slice(v*3, v*3+3), n = source.normals.slice(v*3, v*3+3), uv = source.uvs.slice(v*2, v*2+2);
    const key = [...p, ...n, ...uv].map(x => x.toFixed(7)).join(',');
    if (!vertices.has(key)) { vertices.set(key, positions.length/3); positions.push(...p); normals.push(...n); uvs.push(...uv); }
    indices.push(vertices.get(key));
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}
const soft = (mat, b, radius = 0.004, seg = 1) => roundedBox(mat, ...b.center, b.size[0], b.size[1], b.size[2], radius, { seg, res: 10, uv: 0.24 });
function atlasDecal(material, patch, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), [px, py, pw, ph] = PATCH[patch];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (px + part.uvs[i]*pw)/ATLAS_W;
    part.uvs[i+1] = (py + part.uvs[i+1]*ph)/ATLAS_H;
  }
  return part;
}
function annulus(material, x, y, z, radius, inner, facing = '+z', segments = 32) {
  const positions = [], normals = [], uvs = [], indices = [];
  const frame = facing === 'up' ? (a, b) => [x+a, y, z-b] : facing === '-z' ? (a, b) => [x-a, y+b, z] : (a, b) => [x+a, y+b, z];
  const normal = facing === 'up' ? [0, 1, 0] : facing === '-z' ? [0, 0, -1] : [0, 0, 1];
  for (let i = 0; i <= segments; i++) {
    const a = i/segments*Math.PI*2;
    for (const r of [inner, radius]) { positions.push(...frame(Math.cos(a)*r, Math.sin(a)*r)); normals.push(...normal); uvs.push(i/segments, r/radius); }
    if (i < segments) { const k = 2*i; indices.push(k, k+1, k+3, k, k+3, k+2); }
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions), decal: true });
}
function screw(atlas, x, y, z, diameter, facing = '+z') {
  atlasDecal(atlas, 'screw', x, y, z, diameter, diameter, facing);
}

export default async function make(row) {
  const original = readGlb(`${ORIGINALS}${row.short}.glb`), source = components(original);
  const isDice = row.short.endsWith('002'), single = row.short.endsWith('001');
  const materials = [], materialMap = new Map(), componentMaterial = [];
  const materialFor = (part, texture = 0) => {
    const pbr = original.gltf.materials[part.material].pbrMetallicRoughness;
    const metallic = pbr.metallicFactor || 0, metalScale = metallic > 0.3 ? 1-metallic : 1;
    const color = part.color.slice(0, 3).map((v, k) => v*(pbr.baseColorFactor?.[k] ?? 1)*metalScale);
    const key = `${part.material}:${color.join(',')}:${texture}`;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `Original-${original.gltf.materials[part.material].name}-${materialMap.size}`, color: [...color, part.color[3] ?? 1], texture });
    }
    return materialMap.get(key);
  };
  source.forEach((p, i) => componentMaterial.push(materialFor(p, p.material === 1 ? 2 : isDice && i === 6 ? 1 : isDice && i === 15 ? 3 : 0)));
  const atlas = materials.length; materials.push({ name: 'Shared Korean labels and recessed screw heads', color: [1, 1, 1, 1], texture: 4, alpha: 'mask' });
  const dark = materials.length; materials.push({ name: 'Matte rubber and fine seams', color: [...PALETTE.charcoal.map(c => c/255*0.33), 1] });
  const steel = materials.length; materials.push({ name: 'Satin steel fasteners', color: [0.29, 0.32, 0.34, 1], texture: 2 });

  // Keep every original component, replacing only axis-aligned structural boxes with softened equivalents.
  source.forEach((part, i) => {
    const structuralBox = isDice ? i <= 15 : part.material === 0;
    if (structuralBox) soft(componentMaterial[i], part.box, isDice && i >= 7 && i <= 9 ? 0.008 : i === 0 ? 0.009 : 0.003, isDice && i >= 7 && i <= 9 ? 2 : 1);
    else exactPart(part, componentMaterial[i]);
  });

  if (isDice) {
    const apron = source[4].box, tabletop = source[5].box, tray = source[6].box, felt = source[15].box, back = source[10].box;
    const green = componentMaterial[4], wood = componentMaterial[6];
    // A warm wooden tray edge with a fine joinery line; original green felt and rear stop stay on their faces.
    for (const side of [-1, 1]) {
      roundedBox(wood, side*(tray.size[0]/2-0.011), tray.max[1]+0.0015, 0, 0.008, 0.003, tray.size[2]-0.016, 0.001, { seg: 1, res: 10 });
      roundedBox(wood, 0, tray.max[1]+0.0015, side*(tray.size[2]/2-0.011), tray.size[0]-0.016, 0.003, 0.008, 0.001, { seg: 1, res: 10 });
    }
    // Cloth-bound felt border, inset assembly screws, and a softened top rail on the rear stop.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      screw(atlas, sx*(tray.size[0]/2-0.019), tray.max[1]+0.0032, sz*(tray.size[2]/2-0.019), 0.013, 'up');
    }
    roundedBox(green, back.center[0], back.max[1]-0.004, back.center[2], back.size[0], 0.008, back.size[2]+0.002, 0.003, { seg: 1, res: 10 });
    for (const x of [-0.33, 0.33]) {
      screw(atlas, x, back.center[1], back.max[2]+0.0008, 0.015);
      screw(atlas, x, back.center[1], back.min[2]-0.0008, 0.015, '-z');
    }
    atlasDecal(atlas, 'dice', 0, apron.center[1]+0.001, apron.max[2]+0.001, 0.28, 0.062);
    atlasDecal(atlas, 'gentle', 0, back.center[1]+0.006, back.max[2]+0.0012, 0.25, 0.0625);
    atlasDecal(atlas, 'service', 0, back.center[1]+0.006, back.min[2]-0.0012, 0.19, 0.087, '-z');
    // Steel socket plates and bolts retain the original stout legs and original dark rubber feet.
    for (const leg of source.slice(11, 15)) {
      const b = leg.box;
      roundedBox(componentMaterial[11], b.center[0], b.max[1]-0.005, b.center[2], b.size[0]+0.016, 0.012, b.size[2]+0.016, 0.002, { seg: 1, res: 10 });
      screw(atlas, b.center[0], b.max[1]-0.037, b.max[2]+0.0008, 0.013);
      roundedBox(dark, b.center[0], 0.012, b.center[2]+0.046, 0.065, 0.005, 0.0015, 0.0005, { seg: 1, res: 10 });
    }
    // Fine finish seam follows the green apron, without recolouring its ivory top.
    roundedBox(green, 0, apron.max[1]-0.009, apron.max[2]+0.0006, apron.size[0]-0.035, 0.0022, 0.001, 0.0004, { seg: 1, res: 10 });
    atlasDecal(atlas, 'serial', 0.31, apron.center[1], apron.min[2]-0.001, 0.14, 0.041, '-z');
  } else {
    const base = source[0].box, postIndices = single ? [1] : [1, 2];
    const paint = componentMaterial[0], navy = componentMaterial[1];
    const pivots = source.filter(p => p.material === 1 && p.color[0] > 0.6);
    const bronze = componentMaterial[source.indexOf(pivots[0])];
    // Rounded, bolted mounting sockets visibly connect the original posts to their original bases.
    for (const i of postIndices) {
      const b = source[i].box;
      const socketTop = Math.max(base.max[1]+0.025, b.min[1]+0.006);
      roundedBox(navy, b.center[0], (base.max[1]+socketTop)/2, b.center[2], b.size[0]+0.009, socketTop-base.max[1], b.size[2]+0.009, 0.003, { seg: 1, res: 10 });
      roundedBox(steel, b.center[0], base.max[1]+0.0035, b.center[2], b.size[0]+0.037, 0.007, b.size[2]+0.04, 0.003, { seg: 1, res: 10 });
      for (const sx of [-1, 1]) screw(atlas, b.center[0]+sx*(b.size[0]/2+0.01), base.max[1]+0.0072, b.center[2]+0.034, 0.011, 'up');
      atlasDecal(atlas, 'serial', b.center[0], b.center[1]-0.12, b.min[2]-0.0006, b.size[0]*0.85, 0.013, '-z');
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx*(base.size[0]/2-0.043), z = sz*(base.size[2]/2-0.042);
      cylinder(steel, x, base.max[1]+0.0008, z, 0.010, 0.0016, { seg: 12, res: 10 });
      screw(atlas, x, base.max[1]+0.0018, z, 0.015, 'up');
    }
    atlasDecal(atlas, 'spinner', 0, base.max[1]+0.0011, base.max[2]-0.095, single ? 0.28 : 0.31, single ? 0.077 : 0.085, 'up');
    atlasDecal(atlas, 'service', 0, base.center[1], base.min[2]-0.001, 0.17, 0.06, '-z');
    // Preserve sector outlines and pointer poses exactly. Add compact working bearings and spindle fasteners.
    for (const pivot of pivots) {
      const b = pivot.box, [x, y] = b.center, r = b.size[0]/2;
      annulus(bronze, x, y, b.max[2]+0.0007, r*0.93, r*0.66, '+z', 24);
      cylinder(steel, x, y, b.max[2]+0.002, r*0.48, 0.004, { axis: 'z', seg: 12, res: 10 });
      screw(atlas, x, y, b.max[2]+0.0042, r*0.72);
      const post = source[postIndices.reduce((best, i) => Math.abs(source[i].box.center[0]-x) < Math.abs(source[best].box.center[0]-x) ? i : best, postIndices[0])].box;
      cylinder(bronze, x, y, post.min[2]-0.002, r*0.79, 0.004, { axis: 'z', seg: 12, res: 10 });
      screw(atlas, x, y, post.min[2]-0.0042, r*1.07, '-z');
      const topMarker = source.find(p => p.material === 2 && p.box.size[0] < 0.065 && p.box.center[1] > y+0.2 && Math.abs(p.box.center[0]-x) < 0.005);
      if (topMarker) screw(atlas, x, topMarker.box.max[1]-0.012, topMarker.box.max[2]+0.0005, 0.009);
    }
    // Original central grey end-cap remains grey, with a subtle machined rim and recessed screw.
    const capIndex = single ? 2 : 3, cap = source[capIndex].box;
    annulus(componentMaterial[capIndex], cap.center[0], cap.max[1]+0.0005, cap.center[2], cap.size[0]*0.44, cap.size[0]*0.36, 'up', 24);
    screw(atlas, cap.center[0], cap.max[1]+0.001, cap.center[2], 0.019, 'up');
    // Small edge-band seam uses the base's own paint, keeping each variant's turquoise or blue base.
    roundedBox(paint, 0, base.min[1]+0.017, base.max[2]+0.0005, base.size[0]-0.034, 0.002, 0.001, 0.0004, { seg: 1, res: 10 });
  }

  // Catalog dimensions differ from source float32 bounds by a few micrometres. Make them exact.
  const scale = [row.w/original.bounds.size[0], row.h/original.bounds.size[1], row.d/original.bounds.size[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] *= scale[i%3];
    part.box = bounds(part.positions);
  }
  const points = allParts().reduce((n, p) => n+p.positions.length/3, 0);
  if (points > 6000) throw new Error(`Probability bundle point budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.12 } };
}
