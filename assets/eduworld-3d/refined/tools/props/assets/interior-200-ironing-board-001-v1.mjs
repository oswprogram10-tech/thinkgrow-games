// 다리미판 · 기본 균형형. Retain the original oval, paired X frames and +x iron rest.
import { allParts, roundedBox, box, cylinder, decal, transform, texture, fbm } from '../../kit.mjs';
import { PALETTE, paintTexture, fabricTexture, metalTexture, labelTexture } from '../../style.mjs';

const rgba = (color) => [...color.map((v) => v / 255), 1];
const ink = (color) => `rgb(${color.join(',')})`;
const blend = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const small = { seg: 1, res: 2, uv: 0.18 };

function addPart(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// An oval with a genuinely rounded upholstered edge, rather than a rectangular top.
function ovalSlab(material, cx, bottom, top, rx, rz, radius, segments = 48, crown = 0) {
  const rings = [
    [radius, bottom, 0, -1],
    [radius * 0.28, bottom + radius * 0.28, 0.7071, -0.7071],
    [0, bottom + radius, 1, 0],
    [0, top - radius, 1, 0],
    [radius * 0.28, top - radius * 0.28 - crown * 0.5, 0.7071, 0.7071],
    [radius, top - crown, 0, 1],
    [Math.min(rx, rz) * 0.42, top - crown * 0.38, 0, 1],
    [Math.min(rx, rz) * 0.78, top - crown * 0.05, 0, 1],
  ];
  const P = [], N = [], U = [], I = [];
  for (const [inset, y, radial, up] of rings) {
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = c / rx, nz = s / rz, length = Math.hypot(nx, nz);
      const x = (rx - inset) * c, z = (rz - inset) * s;
      P.push(cx + x, y, z);
      N.push(nx / length * radial, up, nz / length * radial);
      U.push((x + rx) / (rx * 2), (z + rz) / (rz * 2));
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring++) for (let i = 0; i < segments; i++) {
    const a = ring * (segments + 1) + i, b = a + segments + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const topCenter = P.length / 3;
  P.push(cx, top, 0); N.push(0, 1, 0); U.push(0.5, 0.5);
  const bottomCenter = P.length / 3;
  P.push(cx, bottom, 0); N.push(0, -1, 0); U.push(0.5, 0.5);
  const last = (rings.length - 1) * (segments + 1);
  for (let i = 0; i < segments; i++) {
    I.push(last + i, topCenter, last + i + 1);
    I.push(i + 1, bottomCenter, i);
  }
  return addPart(material, P, N, U, I);
}

function ovalPiping(material, cx, y, rx, rz, radius, segments = 64) {
  const sides = 6, made = [];
  // Short arc bounds keep the AO bake from treating the open oval as a solid plate.
  for (let start = 0; start < segments; start += 8) {
    const count = Math.min(8, segments - start), P = [], N = [], U = [], I = [];
    for (let i = 0; i <= count; i++) {
      const a = (start + i) / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = c / rx, nz = s / rz, length = Math.hypot(nx, nz);
      for (let j = 0; j <= sides; j++) {
        const b = j / sides * Math.PI * 2, radial = Math.cos(b), up = Math.sin(b);
        P.push(cx + rx * c + nx / length * radial * radius, y + up * radius, rz * s + nz / length * radial * radius);
        N.push(nx / length * radial, up, nz / length * radial);
        U.push((start + i) / segments * 9, j / sides);
      }
    }
    for (let i = 0; i < count; i++) for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j, b = a + sides + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
    made.push(addPart(material, P, N, U, I));
  }
  return made;
}

function beam(material, a, b, width, depth, radius = 0.004) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = roundedBox(material, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth, radius, { ...small, res: 0.26 });
  return transform(p, {
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

async function coverTexture() {
  return texture(256, (u, v) => {
    const x = u * 1.15, z = v * 0.38;
    const stripeX = Math.abs(Math.sin(x / 0.062 * Math.PI)) < 0.27;
    const stripeZ = Math.abs(Math.sin(z / 0.062 * Math.PI)) < 0.27;
    let color = blend(PALETTE.ivory, PALETTE.sage, (stripeX ? 0.28 : 0) + (stripeZ ? 0.28 : 0));
    const weave = Math.sin(u * Math.PI * 192) * Math.sin(v * Math.PI * 128) * 0.017;
    const mottling = (fbm(u, v, 8, 71) - 0.5) * 0.035;
    color = color.map((c) => c * (1 + weave + mottling));
    // A dashed sewn hem, inset from the padded edge; no extra stitch geometry.
    const px = (u - 0.5) * 1.15, pz = (v - 0.5) * 0.38;
    const seam = Math.hypot(px / 0.551, pz / 0.166);
    const angle = Math.atan2(pz / 0.166, px / 0.551);
    if (Math.abs(seam - 1) < 0.009 && Math.sin(angle * 88) > -0.12) color = blend(color, PALETTE.sand, 0.65);
    return color;
  });
}

export default async function make({ w: W, d: D, h: H }) {
  const COVER = 0, FRAME = 1, BINDING = 2, STEEL = 3, RUBBER = 4, LABEL = 5, SOLE = 6;
  const sx = W / 1.327, sy = H / 0.7928, sz = D / 0.38;
  const x = (n) => n * sx, y = (n) => n * sy, z = (n) => n * sz;
  const cx = x(-0.0885), rx = x(0.575), rz = D / 2;

  // The original 45 mm oval slab, now a fabric pad over a thin painted deck.
  ovalSlab(FRAME, cx, H - y(0.045), H - y(0.028), rx - x(0.003), rz - z(0.003), y(0.005));
  ovalSlab(COVER, cx, H - y(0.036), H, rx, rz, y(0.011), 48, y(0.0025));
  ovalPiping(BINDING, cx, H - y(0.019), rx - x(0.003), rz - z(0.003), y(0.003));
  ovalPiping(BINDING, cx, H - y(0.0021), rx - x(0.012), rz - z(0.012), y(0.00135));

  // Two folding frames; the inner rails pass just inside the outer rails at the pivots.
  const footLeft = -0.5385, footRight = 0.3615, upperLeft = -0.4385, upperRight = 0.2615;
  const pivotY = y(0.023) + (H - y(0.054) - y(0.023)) * 0.5625;
  cylinder(STEEL, cx, pivotY, 0, y(0.007), z(0.280), { axis: 'z', seg: 8, res: 1 });
  for (const side of [-1, 1]) {
    const outerZ = z(side * 0.112), innerZ = z(side * 0.080);
    beam(FRAME, [x(footLeft), y(0.023), outerZ], [x(upperRight), H - y(0.054), outerZ], x(0.028), z(0.028));
    beam(FRAME, [x(footRight), y(0.023), innerZ], [x(upperLeft), H - y(0.054), innerZ], x(0.028), z(0.028));
    for (const [fx, fz] of [[footLeft, outerZ], [footRight, innerZ]]) {
      roundedBox(RUBBER, x(fx), y(0.015), fz, x(0.061), y(0.030), z(0.046), y(0.008), small);
      box(SOLE, x(fx), y(0.003), fz, x(0.049), y(0.006), z(0.040));
      // Two shallow ribs on the visible face of each replaceable rubber shoe.
      for (const offset of [-0.012, 0.012]) {
        box(SOLE, x(fx + offset), y(0.013), fz + z(side * 0.0231), x(0.003), y(0.010), z(0.001));
      }
    }
    // Pivot washers and the exposed hexagonal bolt, visible from front and back.
    cylinder(STEEL, cx, pivotY, z(side * 0.131), y(0.023), z(0.010), { axis: 'z', seg: 12, res: 1 });
    cylinder(RUBBER, cx, pivotY, z(side * 0.138), y(0.016), z(0.005), { axis: 'z', seg: 10, res: 1 });
    cylinder(STEEL, cx, pivotY, z(side * 0.142), y(0.010), z(0.006), { axis: 'z', seg: 6, res: 1 });
    box(SOLE, cx, pivotY, z(side * 0.1452), x(0.011), y(0.0025), z(0.0008));
    for (const tx of [upperLeft, upperRight]) {
      roundedBox(STEEL, x(tx), H - y(0.056), z(side * 0.093), x(0.050), y(0.030), z(0.044), y(0.004), small);
      cylinder(STEEL, x(tx), H - y(0.056), z(side * 0.129), y(0.0065), z(0.006), { axis: 'z', seg: 8, res: 1 });
    }
  }
  // Transverse bars hold each pair of rails together below the upholstered deck.
  for (const tx of [upperLeft, upperRight]) {
    roundedBox(FRAME, x(tx), H - y(0.058), 0, x(0.032), y(0.027), z(0.255), y(0.005), small);
  }
  for (const side of [-1, 1]) {
    roundedBox(STEEL, cx, H - y(0.053), z(side * 0.064), x(0.86), y(0.016), z(0.016), y(0.003), small);
  }

  // A notched height selector and a rounded release paddle, under the right end.
  box(STEEL, x(0.191), H - y(0.071), 0, x(0.30), y(0.012), z(0.034));
  for (let i = 0; i < 5; i++) {
    box(STEEL, x(0.082 + i * 0.047), H - y(0.082), 0, x(0.010), y(0.022), z(0.034));
  }
  box(STEEL, x(0.295), H - y(0.088), z(0.029), x(0.015), y(0.031), z(0.052));
  roundedBox(FRAME, x(0.313), H - y(0.102), z(0.054), x(0.080), y(0.018), z(0.052), y(0.007), small);
  for (let i = 0; i < 3; i++) {
    box(BINDING, x(0.293 + i * 0.016), H - y(0.1111), z(0.054), x(0.004), y(0.001), z(0.030));
  }

  // Keep the rest projecting to +x. Its far crossbar sets the original total width.
  const trayY = H - y(0.0275), trayX = W / 2 - x(0.012);
  for (const side of [-1, 1]) {
    cylinder(FRAME, x(0.5215), trayY, z(side * 0.100), y(0.0105), x(0.26), { axis: 'x', seg: 10, res: 1, uv: 0.18 });
  }
  cylinder(FRAME, trayX, trayY, 0, x(0.012), z(0.24), { axis: 'z', seg: 12, res: 1, uv: 0.18 });
  for (const tx of [0.501, 0.554, 0.607]) {
    cylinder(STEEL, x(tx), trayY, 0, y(0.005), z(0.200), { axis: 'z', seg: 8, res: 1 });
  }
  for (const side of [-1, 1]) {
    roundedBox(RUBBER, x(0.563), trayY + y(0.008), z(side * 0.061), x(0.134), y(0.010), z(0.023), y(0.004), small);
    for (let i = 0; i < 4; i++) {
      box(SOLE, x(0.519 + i * 0.029), trayY + y(0.0131), z(side * 0.061), x(0.003), y(0.001), z(0.016));
    }
  }

  // A little sewn care patch stays flush with the working surface.
  decal(LABEL, x(0.241), H - y(0.0004), z(0.077), x(0.137), z(0.051), 'up');

  return {
    materials: [
      { name: 'Ivory sage woven check cover', texture: 0 },
      { name: 'Pastel teal powder-coated frame', texture: 1 },
      { name: 'Mint sewn edge binding', texture: 2 },
      { name: 'Brushed steel hinges and rack', texture: 3 },
      { name: 'Warm grey rubber feet and heat pads', color: rgba(PALETTE.warmGrey) },
      { name: 'Korean sewn care label', texture: 4 },
      { name: 'Charcoal non-slip soles', color: rgba(PALETTE.charcoal) },
    ],
    textures: [
      await coverTexture(),
      await paintTexture(PALETTE.teal, { size: 256, seed: 188, chips: 0.996, under: PALETTE.steel }),
      await fabricTexture(PALETTE.mint, { size: 128, seed: 189 }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 190 }),
      await labelTexture([
        { text: '생활실', size: 54, color: ink(PALETTE.navy) },
      ], { paper: ink(PALETTE.ivory), border: ink(PALETTE.mint), width: 256, height: 104, out: [256, 104], radius: 10 }),
    ],
  };
}
