// Learner bundle: measured source silhouettes, smoothed surfaces and shallow everyday detail.
// Each build reads that figure's own GLB, including its vertex colours and component bounds.
import { allParts, roundedBox, decal } from '../../kit.mjs';
import { fabricTexture, drawing } from '../../style.mjs';
import { measuredSource, compactGeometry, surfaceZ } from './_bundle-prp197-source.mjs';

const close = (a, b) => a.every((x, k) => Math.abs(x - b[k]) < 0.0001);
const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
let sharedTextures;
function texturesForBundle() {
  // Neutral weave and a neutral printed atlas can be reused without recolouring any variant.
  sharedTextures ??= Promise.all([
    fabricTexture([255, 255, 255], { seed: 197, size: 128 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#fff"/>
      <g fill="none" stroke="#9d9d9d" stroke-width="3">
        <rect x="6" y="6" width="500" height="116" rx="10"/>
        <path d="M25 91H487M25 104H280"/>
        <rect x="8" y="136" width="496" height="112" rx="8"/>
        <rect x="7" y="263" width="498" height="113" rx="8"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" fill="#555" text-anchor="middle">
        <text x="256" y="66" font-size="42">배움 노트</text>
        <text x="256" y="184" font-size="30">오늘도 함께 배워요</text>
        <text x="256" y="224" font-size="23">이름 · 반</text>
        <text x="256" y="304" font-size="31">학습 중</text>
        <text x="256" y="349" font-size="23">오늘의 기록</text>
      </g>
      <g fill="#b0b0b0">
        <rect x="24" y="397" width="275" height="9" rx="4"/>
        <rect x="24" y="419" width="220" height="7" rx="3"/>
        <rect x="24" y="442" width="250" height="7" rx="3"/>
      </g>
      <g fill="none" stroke="#969696" stroke-width="3">
        <rect x="351" y="398" width="127" height="82" rx="5"/>
        <path d="M367 448L390 424L413 449L441 414L462 450M24 478H296"/>
      </g>
    </svg>`, 512, 512),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const { parts } = measuredSource(row), child = row.short.includes('preschool');
  const laptop = !child && row.short.includes('-002-');
  const torso = parts[13], garment = torso.color, pants = parts[0].color;
  const head = parts.find(p => p.vertices.length === 360);
  const ivory = parts.find(p => p.color[0] > 0.84 && p.color[1] > 0.78 && p.color[2] > 0.66).color;
  const trim = parts.find(p => Math.abs(p.color[0] * 255 - 85) < 1 && Math.abs(p.color[1] * 255 - 109) < 1).color;
  const materials = [], materialIds = new Map(), built = [];
  const material = (name, color, texture) => {
    const key = `${color.join(',')}/${texture ?? '-'}`;
    if (!materialIds.has(key)) {
      materialIds.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture !== undefined ? { texture } : {}) });
    }
    return materialIds.get(key);
  };
  const cloth = material('Original garment · fine weave', garment, 0);
  const seam = material('Original garment · sewn seam', garment.map(x => x * 0.82));
  const trouserSeam = material('Original trouser · stitch', pants.map(x => x * 1.14));
  const paper = material('Original warm ivory', ivory);
  const frame = material('Original equipment blue grey', trim);
  const ink = material('Original trouser-dark controls', pants);
  const label = material('Warm ivory Korean printing', ivory, 1);
  const scaled = row.h / (child ? 1.08 : 1.72);
  const epsilon = 0.0007 * scaled;

  for (const p of parts) {
    const isCloth = close(p.color, garment), isPants = close(p.color, pants) && p.sourceIndex < 13;
    const m = isCloth ? cloth : material(`Source part ${p.sourceIndex}`, p.color,
      isPants && ![0, 6].includes(p.sourceIndex) ? 0 : undefined);
    let made;
    if (p.vertices.length === 36 && Math.min(...p.size) > 0.0018) {
      // Keep every source panel, trim strip, laptop half, folder and bag in the same bounds.
      const r = Math.min(0.0035 * scaled, Math.min(...p.size) * 0.24);
      made = roundedBox(m, ...p.center, ...[p.size[0], p.size[1], p.size[2]], r, { seg: 1, res: 10, uv: 0.25 });
      made.sourceIndex = p.sourceIndex;
    } else {
      made = compactGeometry(p, m); allParts().push(made);
    }
    if ([1, 2, 3, 4, 5, 7, 8, 9, 10, 11].includes(p.sourceIndex)) {
      // Give the source's overlapping knee/ankle rounds one continuous trouser normal field.
      // This removes bright joint bands without changing a single silhouette vertex.
      const offset = p.sourceIndex > 5 ? 6 : 0;
      const stations = [parts[offset + 5], parts[offset + 3], parts[offset + 2]];
      for (let i = 0; i < made.positions.length; i += 3) {
        const y = made.positions[i + 1];
        const high = y < stations[1].center[1] ? 1 : 2, a = stations[high - 1], b = stations[high];
        const t = Math.max(0, Math.min(1, (y - a.center[1]) / (b.center[1] - a.center[1])));
        const center = a.center.map((x, k) => x + (b.center[k] - x) * t);
        const radii = a.size.map((x, k) => (x + (b.size[k] - x) * t) / 2);
        const normal = unit([(made.positions[i] - center[0]) / radii[0], 0.02,
          (made.positions[i + 2] - center[2]) / radii[2]]);
        for (let k = 0; k < 3; k++) made.normals[i + k] = normal[k];
      }
    }
    built.push(made);
  }

  const print = (m, x, y, z, w, h, side = 1, region) => {
    const p = decal(m, x, y, z, w, h, side > 0 ? '+z' : '-z');
    if (region) {
      const [u, v, uw, vh] = region;
      for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = u + p.uvs[i] * uw; p.uvs[i + 1] = v + p.uvs[i + 1] * vh; }
    }
    return p;
  };
  const surfacePrint = (p, m, x, y, w, h, side = 1, region) => print(m, x, y,
    surfaceZ(p, x, y, side) + side * epsilon, w, h, side, region);

  // Thin ribbons follow the source mesh, including the tapered torso and slanted trouser legs.
  const stitch = (p, m, points, width, side = 1) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b[0] - a[0], dy = b[1] - a[1];
      const length = Math.hypot(dx, dy), ox = -dy / length * width / 2, oy = dx / length * width / 2;
      const xy = [[a[0] + ox, a[1] + oy], [a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy]];
      const positions = xy.flatMap(([x, y]) => [x, y, surfaceZ(p, x, y, side) + side * epsilon]);
      const made = { material: m, positions, normals: Array.from({ length: 4 }, () => [0, 0, side]).flat(),
        uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], decal: true,
        box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, n) => n % 3 === k))), max: [0, 1, 2].map(k => Math.max(...positions.filter((_, n) => n % 3 === k))) } };
      allParts().push(made);
    }
  };
  const [tw, th] = torso.size, [tx, ty] = torso.center;
  const st = 0.00125 * scaled;
  for (const side of [-1, 1]) {
    // Shoulder yoke, hem double stitching and fine vertical side seams.
    stitch(torso, seam, [[tx - tw * 0.36, ty + th * 0.28], [tx, ty + th * 0.25], [tx + tw * 0.36, ty + th * 0.28]], st, side);
    for (const t of [0.398, 0.412]) stitch(torso, seam, [[tx - tw * 0.32, ty - th * t], [tx, ty - th * (t + 0.015)], [tx + tw * 0.32, ty - th * t]], st * 0.7, side);
    for (const s of [-1, 1]) stitch(torso, seam, [[tx + s * tw * 0.39, ty - th * 0.31], [tx + s * tw * 0.42, ty], [tx + s * tw * 0.42, ty + th * 0.27]], st * 0.7, side);
  }
  // A short neckline stays entirely on the source shirt, below its original neck.
  stitch(torso, seam, [[-tw * 0.19, ty + th * 0.37], [-tw * 0.12, ty + th * 0.31], [0, ty + th * 0.29], [tw * 0.12, ty + th * 0.31], [tw * 0.19, ty + th * 0.37]], st);

  const badge = parts.find(p => p.vertices.length === 36 && close(p.color, ivory) && p.center[2] < torso.max[2] + row.d * 0.10 && p.center[2] > torso.max[2] && p.size[0] > tw * 0.15 && p.size[0] < tw * 0.30);
  if (badge) print(label, badge.center[0], badge.center[1], badge.max[2] + epsilon,
    badge.size[0] * 0.86, badge.size[1] * 0.64, 1, [0, 0.25, 1, 0.25]);
  // Tonal cuff stitching follows the original sleeve, leaving exposed adult forearms bare.
  for (const cuff of parts.filter(p => close(p.color, garment) && p.vertices.length === 180 &&
    p.center[1] < ty + th * 0.06 && Math.abs(p.center[0]) > tw * 0.26)) {
    for (const t of [-0.12, -0.18]) stitch(cuff, seam,
      [[cuff.center[0] - cuff.size[0] * 0.22, cuff.center[1] + cuff.size[1] * t],
       [cuff.center[0] + cuff.size[0] * 0.22, cuff.center[1] + cuff.size[1] * t]], st * 0.7);
  }

  // Rear patch-pocket stitching and a small woven maker tag do not widen the trousers.
  const hip = parts[12];
  for (const s of [-1, 1]) {
    const px = s * hip.size[0] * 0.25, py = hip.center[1];
    stitch(hip, trouserSeam, [[px - hip.size[0] * 0.075, py + hip.size[1] * 0.13], [px - hip.size[0] * 0.07, py - hip.size[1] * 0.08], [px, py - hip.size[1] * 0.13], [px + hip.size[0] * 0.07, py - hip.size[1] * 0.08], [px + hip.size[0] * 0.075, py + hip.size[1] * 0.13]], st * 0.75, -1);
  }
  // Small shoe vamp stitches and two rows of tonal laces, all inside the original foot outlines.
  for (const index of [0, 6]) {
    const foot = parts[index], [x, y, z] = foot.center, [w, h, d] = foot.size;
    for (const yy of [0.16, 0.30]) surfacePrint(foot, trouserSeam, x, y + h * yy, w * 0.46, st * 0.9);
    const soleY = foot.min[1] + h * 0.23;
    stitch(foot, trouserSeam, [[x - w * 0.26, soleY], [x, soleY - h * 0.025], [x + w * 0.26, soleY]], st * 0.75);
  }

  // Keep the source's fingers and thumb geometry. Add only shallow knuckle creases.
  const palms = parts.filter(p => close(p.color, head.color) && p.vertices.length === 240);
  const skinCrease = material('Skin · subtle finger crease', head.color.map(x => x * 0.88));
  for (const palm of palms) for (const s of [-1, 0, 1]) surfacePrint(palm, skinCrease,
    palm.center[0] + s * palm.size[0] * 0.20, palm.center[1] - palm.size[1] * 0.15,
    palm.size[0] * 0.085, 0.0009 * scaled);

  if (laptop) {
    const base = parts.find(p => p.vertices.length === 36 && close(p.color, trim) && p.size[2] > row.d * 0.25);
    const screen = parts.find(p => p.vertices.length === 36 && Math.abs(p.color[0] * 255 - 124) < 1);
    const lid = parts.find(p => p.vertices.length === 36 && close(p.color, pants) && p.center[1] > row.h * 0.60);
    // Keyboard islands, trackpad, fine palm-rest engraving and a separate hinge remain on the horizontal base.
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) decal(ink,
      base.center[0] + (c - 4.5) * base.size[0] * 0.078, base.max[1] + epsilon,
      base.min[2] + base.size[2] * (0.21 + r * 0.105), base.size[0] * 0.063, base.size[2] * 0.065, 'up');
    decal(ink, base.center[0], base.max[1] + epsilon, base.min[2] + base.size[2] * 0.64,
      base.size[0] * 0.28, base.size[2] * 0.12, 'up');
    decal(frame, base.center[0], base.max[1] + epsilon * 2, base.min[2] + base.size[2] * 0.64,
      base.size[0] * 0.265, base.size[2] * 0.102, 'up');
    const displayInk = material('Original screen hue · learning interface', screen.color, 1);
    print(displayInk, screen.center[0], screen.center[1], screen.max[2] + epsilon,
      screen.size[0] * 0.91, screen.size[1] * 0.86, 1, [0, 0.5, 1, 0.5]);
    print(paper, lid.center[0], lid.max[1] - lid.size[1] * 0.035, lid.max[2] + epsilon,
      0.004 * scaled, 0.004 * scaled);
    print(label, lid.center[0], lid.center[1], lid.min[2] - epsilon,
      lid.size[0] * 0.36, lid.size[1] * 0.13, -1, [0, 0, 1, 0.25]);
    for (const s of [-1, 1]) {
      decal(ink, base.center[0] + s * base.size[0] * 0.33, base.max[1] + epsilon,
        base.min[2] + base.size[2] * 0.13, base.size[0] * 0.12, base.size[2] * 0.016, 'up');
      for (const t of [0.48, 0.70]) decal(ink, base.center[0] + s * base.size[0] * 0.5001,
        base.center[1], base.min[2] + base.size[2] * t, base.size[2] * 0.085,
        base.size[1] * 0.22, s > 0 ? '+x' : '-x');
    }
  } else {
    const folders = parts.filter(p => p.vertices.length === 36 && p.center[2] > torso.max[2] + row.d * 0.12 && p.size[0] > row.w * 0.40 && p.size[1] > row.h * 0.12);
    const cover = folders.find(p => close(p.color, ivory)) || folders[0];
    const z = cover.max[2] + epsilon, [x, y] = cover.center, [w, h, d] = cover.size;
    // Preserve the original ruled cover and colour border; put printing in its unused lower area.
    print(label, x + w * 0.09, y - h * 0.245, z, w * 0.66, h * 0.20, 1, [0, 0, 1, 0.25]);
    print(frame, x - w * 0.43, y, z, w * 0.012, h * 0.84);
    for (const sy of [-1, 1]) print(frame, x - w * 0.43, y + sy * h * 0.35, z + epsilon,
      w * 0.045, h * 0.008);
    // Paper-edge layering on the original book's narrow right side.
    const facing = '+x';
    for (const t of [-0.22, 0, 0.22]) decal(paper, cover.max[0] + epsilon, y, cover.center[2] + d * t, d * 0.025, h * 0.86, facing);
  }

  if (child) {
    const bag = parts.find(p => p.vertices.length === 36 && close(p.color, ivory) && p.center[2] < torso.min[2] && p.size[1] > row.h * 0.15);
    const pocket = parts.find(p => p.vertices.length === 36 && close(p.color, ivory) && p.min[2] < bag.min[2]);
    const [x, y] = bag.center, [w, h] = bag.size;
    for (const sx of [-1, 1]) stitch(bag, frame, [[x + sx * w * 0.42, y - h * 0.37], [x + sx * w * 0.44, y + h * 0.32]], st * 0.8, -1);
    stitch(bag, frame, [[x - w * 0.32, y + h * 0.37], [x + w * 0.32, y + h * 0.37]], st, -1);
    // The rear pocket sets the catalog's rearmost point. Print directly on its existing
    // rounded surface so an offset decal cannot enlarge either child's exact depth.
    const pocketMesh = built[pocket.sourceIndex];
    pocketMesh.material = label;
    for (let i = 0; i < pocketMesh.positions.length / 3; i++) {
      if (pocketMesh.normals[i * 3 + 2] < -0.65) {
        pocketMesh.uvs[i * 2] = (pocket.max[0] - pocketMesh.positions[i * 3]) / pocket.size[0];
        pocketMesh.uvs[i * 2 + 1] = 0.25 + (pocket.max[1] - pocketMesh.positions[i * 3 + 1]) / pocket.size[1] * 0.25;
      } else { pocketMesh.uvs[i * 2] = 0.995; pocketMesh.uvs[i * 2 + 1] = 0.995; }
    }
    // A very shallow zip pull, rounded and contained within the original bag outline.
    roundedBox(frame, x + w * 0.29, y + h * 0.31, bag.min[2] - epsilon,
      w * 0.028, h * 0.075, 0.0015 * scaled, 0.0004 * scaled, { seg: 1, res: 10 });
  }

  // Validate every retained component rather than trusting only the overall catalog envelope.
  for (const p of parts) {
    const builtPart = built[p.sourceIndex];
    const min = [0, 1, 2].map(k => Math.min(...builtPart.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...builtPart.positions.filter((_, i) => i % 3 === k)));
    for (let k = 0; k < 3; k++) if (Math.abs(min[k] - p.min[k]) > 0.00001 || Math.abs(max[k] - p.max[k]) > 0.00001)
      throw new Error(`${row.short}: source part ${p.sourceIndex} bounds changed`);
  }
  const textures = await texturesForBundle();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw new Error(`${row.short}: bundle budget exceeded: ${points} points, ${textures.length} textures`);
  return { materials, textures, bake: { strength: 0.22, far: row.h * 0.08 } };
}
