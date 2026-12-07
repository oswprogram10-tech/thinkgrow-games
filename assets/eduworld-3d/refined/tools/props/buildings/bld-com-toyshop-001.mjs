// A neighbourhood clockmaker and toy workshop. Keep the original two-storey
// lavender gable, circular turret, cherry cone, brass gears, blocks and train.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (c, k) => c.map((v) => v * k);
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  roof: mix(P.lilac, P.navy, 0.34),
  cherry: mix(P.blush, P.clay, 0.47),
  timber: mix(WOODS.walnut.base, P.charcoal, 0.2),
  leaf: mix(P.sage, P.teal, 0.25),
  soil: shade(WOODS.walnut.base, 0.58),
};
const M = {
  plaster: 0, roof: 1, stone: 2, wood: 3, glass: 4, print: 5,
  cream: 6, lilac: 7, timber: 8, dark: 9, brass: 10, butter: 11,
  cherry: 12, teal: 13, mint: 14, blue: 15, steel: 16,
  clay: 17, leaf: 18, soil: 19, ivory: 20, sage: 21,
};
const CELLS = {
  sign: [0, 0, 512, 80], toys: [0, 84, 248, 116],
  workshop: [256, 84, 256, 116], open: [0, 204, 104, 52],
  number: [108, 204, 80, 52], repair: [192, 204, 152, 52],
  hours: [352, 204, 160, 52],
};

async function signAndDisplayAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  const wood = rgb(WOODS.oak.base), ink = rgb(C.timber);
  const clock = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.brass}"/><circle cx="${x}" cy="${y}" r="${r - 4}" fill="${c.ivory}"/><path d="M${x} ${y - r + 7}v5m0 ${2 * r - 24}v5m${-r + 7} ${-r + 12}h5m${2 * r - 24} 0h5M${x} ${y - 11}v11l10 6" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
  const shelf = (y) => `<rect x="10" y="${y}" width="228" height="6" rx="2" fill="${wood}"/><rect x="10" y="${y + 6}" width="228" height="3" fill="${ink}" opacity=".28"/>`;
  const toys = `<rect width="248" height="116" fill="${c.sky}"/><rect x="8" y="4" width="232" height="108" fill="${c.sand}"/>
    <rect x="12" y="6" width="224" height="102" fill="${c.cream}"/>
    ${shelf(48)}${shelf(101)}
    <circle cx="43" cy="20" r="9" fill="${c.clay}"/><circle cx="66" cy="20" r="9" fill="${c.clay}"/><ellipse cx="55" cy="32" rx="21" ry="18" fill="${c.peach}"/><ellipse cx="55" cy="38" rx="10" ry="7" fill="${c.ivory}"/><circle cx="48" cy="30" r="2" fill="${ink}"/><circle cx="63" cy="30" r="2" fill="${ink}"/><circle cx="55" cy="36" r="2.5" fill="${ink}"/>
    <rect x="96" y="24" width="25" height="23" rx="2" fill="${c.teal}"/><rect x="123" y="16" width="25" height="31" rx="2" fill="${c.blush}"/><rect x="149" y="29" width="25" height="18" rx="2" fill="${c.butter}"/>
    <path d="M193 43V17h28v26z" fill="${c.navy}"/><path d="M190 18l17-12 17 12z" fill="${c.clay}"/><circle cx="207" cy="29" r="7" fill="${c.ivory}"/><path d="M207 24v5l4 2" stroke="${ink}" stroke-width="1.6" fill="none"/>
    <rect x="27" y="79" width="80" height="15" rx="4" fill="${c.teal}"/><rect x="31" y="65" width="28" height="22" rx="2" fill="${c.clay}"/><rect x="38" y="69" width="13" height="11" fill="${c.sky}"/><rect x="63" y="75" width="35" height="12" rx="4" fill="${c.butter}"/><rect x="91" y="63" width="8" height="16" fill="${c.brass}"/>
    <circle cx="43" cy="95" r="6" fill="${ink}"/><circle cx="69" cy="95" r="6" fill="${ink}"/><circle cx="93" cy="95" r="6" fill="${ink}"/>
    <rect x="132" y="77" width="22" height="24" fill="${c.blush}"/><rect x="156" y="68" width="23" height="33" fill="${c.sky}"/><rect x="180" y="81" width="23" height="20" fill="${c.sage}"/><path d="M143 80v17m-7-8h14M161 81h13m-13 5h13M184 88l8 9 8-9" fill="none" stroke="${c.ivory}" stroke-width="3"/>
    <path d="M0 0h94L20 116H0zM176 0h17l-75 116h-17z" fill="${c.white}" opacity=".18"/>`;
  const workshop = `<rect width="256" height="116" fill="${c.sky}"/><rect x="8" y="4" width="240" height="108" fill="${c.cream}"/>
    <rect x="17" y="12" width="222" height="65" rx="2" fill="${c.sand}"/>
    ${clock(53, 42, 25)}${clock(116, 39, 20)}
    <path d="M169 23v33m-6-26h12m12-10v35m-7-35h14m18 3v32m-5-32h10" stroke="${ink}" stroke-width="4" fill="none"/>
    <path d="M16 82h224v11H16z" fill="${wood}"/><rect x="28" y="93" width="11" height="23" fill="${ink}"/><rect x="216" y="93" width="11" height="23" fill="${ink}"/>
    <path d="M67 80v-9h49v9" fill="${c.teal}"/><circle cx="146" cy="74" r="10" fill="${c.brass}"/><circle cx="146" cy="74" r="5" fill="${c.cream}"/><path d="M189 79l-12-13 9-7 15 13" fill="${c.steel}"/><rect x="176" y="95" width="37" height="15" fill="${c.lilac}"/>
    <path d="M0 0h100L22 116H0zM200 0h14l-71 116h-14z" fill="${c.white}" opacity=".19"/>`;
  const label = (x, w, text, paper, textColor, size = 25) => `<g transform="translate(${x} 204)"><rect width="${w}" height="52" rx="5" fill="${paper}"/><rect x="3" y="3" width="${w - 6}" height="46" rx="3" fill="none" stroke="${textColor}" stroke-width="2"/><text x="${w / 2}" y="35" text-anchor="middle" font-size="${size}" fill="${textColor}">${text}</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei"><rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="3" y="3" width="506" height="74" rx="8" fill="${c.teal}"/><rect x="8" y="8" width="496" height="64" rx="5" fill="none" stroke="${c.butter}" stroke-width="3"/>
    <text x="256" y="54" text-anchor="middle" font-size="43" font-weight="bold" fill="${c.ivory}">시계·장난감 공방</text>
    <g transform="translate(0 84)">${toys}</g><g transform="translate(256 84)">${workshop}</g>
    ${label(0, 104, '영업중', c.butter, ink, 25)}${label(108, 80, '12-3', c.navy, c.ivory, 25)}
    ${label(192, 152, '시계 수리', c.cream, ink, 27)}${label(352, 160, '10:00–19:00', c.cream, ink, 20)}</svg>`, 512, 256);
}

function print(name, x, y, z, w, h, facing = '+z') {
  const [u, v, sw, sh] = CELLS[name], p = decal(M.print, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * sh) / 256 : (u + n * sw) / 512);
  return p;
}
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });

function orient(start, x, y, z, facing) {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function windowAt(x, y, z, w, h, facing = '+z', contents) {
  const start = allParts().length;
  box(M.timber, 0, 0, 0.015, w + 0.13, h + 0.12, 0.10);
  decal(M.glass, 0, 0, 0.068, w - 0.035, h - 0.025, '+z');
  if (contents) print(contents, 0, 0, 0.070, w - 0.07, h - 0.06);
  for (const sx of [-1, 1]) decal(M.ivory, sx * w / 2, 0, 0.072, 0.055, h + 0.08, '+z');
  for (const sy of [-1, 1]) decal(M.ivory, 0, sy * h / 2, 0.072, w + 0.07, 0.055, '+z');
  box(M.wood, 0, -h / 2 - 0.06, 0.11, w + 0.21, 0.105, 0.22, { uv: 0.7 });
  decal(M.timber, 0, 0, 0.075, 0.035, h - 0.02, '+z');
  if (!contents) decal(M.timber, 0, -0.035, 0.075, w - 0.03, 0.032, '+z');
  orient(start, x, y, z, facing);
}

function cone(m, x, bottom, z, r, h, seg = 12) {
  const p = cyl(m, x, bottom + h / 2, z, r, h, 'y', seg);
  const slope = r / h, length = Math.hypot(1, slope);
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / h;
    p.positions[i] = x + (p.positions[i] - x) * (1 - t);
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * (1 - t);
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      p.normals[i] /= length;
      p.normals[i + 1] = slope / length;
      p.normals[i + 2] /= length;
    }
  }
  return p;
}

function gear(x, y, z, r, material) {
  cyl(material, x, y, z, r * 0.82, 0.065, 'z', 12);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const p = box(material, x + Math.sin(a) * r * 0.89, y + Math.cos(a) * r * 0.89, z, r * 0.31, r * 0.34, 0.065);
    transform(p, { rotZ: -i * 36, about: [x + Math.sin(a) * r * 0.89, y + Math.cos(a) * r * 0.89, z] });
  }
  cyl(M.cream, x, y, z + 0.037, r * 0.43, 0.012, 'z', 10);
  cyl(material, x, y, z + 0.05, r * 0.13, 0.03, 'z', 8);
}

function clockAt(x, y, z, facing) {
  const start = allParts().length;
  cyl(M.timber, 0, 0, 0, 0.37, 0.08, 'z', 12);
  cyl(M.brass, 0, 0, 0.05, 0.34, 0.04, 'z', 12);
  cyl(M.ivory, 0, 0, 0.075, 0.295, 0.015, 'z', 12);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.sin(a) * 0.248, y = Math.cos(a) * 0.248;
    const p = decal(M.timber, x, y, 0.094, i % 3 ? 0.016 : 0.025, i % 3 ? 0.037 : 0.063, '+z');
    transform(p, { rotZ: -i * 30, about: [x, y, 0.089] });
  }
  const hour = decal(M.timber, -0.062, 0.041, 0.114, 0.16, 0.035, '+z');
  transform(hour, { rotZ: -34, about: [-0.062, 0.041, 0.103] });
  const minute = decal(M.timber, 0.068, 0.099, 0.115, 0.028, 0.24, '+z');
  transform(minute, { rotZ: -35, about: [0.068, 0.099, 0.104] });
  cyl(M.brass, 0, 0, 0.119, 0.035, 0.02, 'z', 8);
  orient(start, x, y, z, facing);
}

function stripedAwning(cx, y, z, w, depth) {
  for (let i = 0; i < 8; i++) {
    const x = cx - w / 2 + (i + 0.5) * w / 8, m = i % 2 ? M.cream : M.cherry;
    const p = box(m, x, y, z, w / 8 + 0.002, 0.055, depth);
    transform(p, { rotX: 12, about: [x, y, z] });
    box(m, x, y - depth * 0.11 - 0.045, z + depth / 2 - 0.015, w / 8 + 0.002, 0.11, 0.04);
  }
  for (const sx of [-1, 1]) {
    box(M.brass, cx + sx * (w / 2 - 0.10), y - 0.14, z - depth * 0.32, 0.035, 0.24, 0.035);
  }
}

function plant(x, z, flowers = false) {
  cyl(M.clay, x, 0.36, z, 0.17, 0.28, 'y', 8);
  cyl(M.cream, x, 0.502, z, 0.18, 0.045, 'y', 8);
  cyl(M.soil, x, 0.527, z, 0.146, 0.012, 'y', 8);
  for (const [dx, dz, cy] of [[0, 0, 0.77], [-0.10, 0.025, 0.68], [0.11, -0.02, 0.70]]) {
    box(M.timber, x + dx / 2, 0.62, z + dz / 2, 0.015, 0.19, 0.015);
    soft(M.leaf, x + dx, cy, z + dz, 0.22, 0.27, 0.22, 0.065);
  }
  if (flowers) for (const dx of [-0.09, 0.07]) {
    cyl(M.cherry, x + dx, 0.84, z + 0.03, 0.055, 0.025, 'y', 6);
    cyl(M.butter, x + dx, 0.857, z + 0.03, 0.019, 0.012, 'y', 6);
  }
}

function train() {
  // The familiar display locomotive, now clearly built and fixed to its plinth.
  const x = 1.43, z = 1.27;
  soft(M.wood, x, 0.265, z, 1.12, 0.09, 1.50, 0.025);
  for (const dx of [-0.30, 0.30]) box(M.steel, x + dx, 0.326, z, 0.045, 0.035, 1.30);
  for (const dz of [-0.44, 0.02, 0.45]) {
    cyl(M.timber, x, 0.47, z + dz, 0.035, 0.83, 'x', 8);
    for (const sx of [-1, 1]) {
      cyl(M.cherry, x + sx * 0.385, 0.47, z + dz, 0.14, 0.055, 'x', 10);
      cyl(M.brass, x + sx * 0.42, 0.47, z + dz, 0.058, 0.026, 'x', 8);
    }
  }
  box(M.brass, x, 0.58, z, 0.81, 0.12, 1.24);
  soft(M.cherry, x, 0.91, z - 0.36, 0.68, 0.57, 0.49, 0.035);
  box(M.timber, x, 0.96, z - 0.101, 0.48, 0.31, 0.016);
  decal(M.glass, x, 0.98, z - 0.090, 0.39, 0.23, '+z');
  for (const sx of [-1, 1]) box(M.blue, x + sx * 0.348, 0.97, z - 0.36, 0.015, 0.25, 0.28);
  soft(M.cherry, x, 1.225, z - 0.36, 0.82, 0.07, 0.63, 0.025);
  cyl(M.blue, x, 0.79, z + 0.25, 0.235, 0.69, 'z', 10);
  cyl(M.brass, x, 0.79, z + 0.605, 0.24, 0.05, 'z', 10);
  cyl(M.butter, x, 0.79, z + 0.636, 0.12, 0.025, 'z', 10);
  cyl(M.brass, x, 1.04, z + 0.33, 0.075, 0.33, 'y', 8);
  cyl(M.cherry, x, 1.21, z + 0.33, 0.105, 0.045, 'y', 8);
  box(M.timber, x, 0.47, z + 0.67, 0.72, 0.07, 0.08);
}

// Discard faces fully buried in solid, axis-aligned box joinery. Keep the
// complete shapes for the shade bake, but do not ship invisible vertices.
function removeBuriedFaces() {
  const parts = allParts();
  const solids = parts.filter((p) => !p.decal && p.positions.length >= 72 && p.normals.every((n) => Math.abs(n) < 1e-6 || Math.abs(Math.abs(n) - 1) < 1e-6));
  for (const p of parts) {
    if (p.decal) continue;
    const kept = [];
    for (let t = 0; t < p.indices.length; t += 3) {
      const ids = p.indices.slice(t, t + 3);
      const buried = solids.some((other) => other !== p && ids.every((v) => [0, 1, 2].every((axis) => {
        const at = p.positions[v * 3 + axis] + p.normals[v * 3 + axis] * 0.001;
        return at > other.box.min[axis] + 0.00001 && at < other.box.max[axis] - 0.00001;
      })));
      if (!buried) kept.push(...ids);
    }
    const map = new Map(), positions = [], normals = [], uvs = [];
    for (const v of kept) if (!map.has(v)) {
      map.set(v, positions.length / 3);
      positions.push(...p.positions.slice(v * 3, v * 3 + 3));
      normals.push(...p.normals.slice(v * 3, v * 3 + 3));
      uvs.push(...p.uvs.slice(v * 2, v * 2 + 2));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = kept.map((v) => map.get(v));
  }
}

export default async function make(row) {
  // Exact catalog envelope; the green inset and cream court echo the original base.
  box(M.stone, 0, 0.05, 0, row.w, 0.10, row.d, { uv: 1.2, res: 1.2 });
  box(M.sage, 0, 0.13, 0, 4.86, 0.06, 4.56);
  box(M.stone, 0, 0.19, 0, 4.62, 0.06, 4.32, { uv: 0.9 });
  box(M.stone, -0.67, 0.34, -0.52, 2.90, 0.24, 2.60, { uv: 0.7 });
  box(M.plaster, -0.67, 1.24, -0.52, 2.78, 1.64, 2.48, { uv: 1.1, res: 0.8 });
  box(M.lilac, -0.67, 2.64, -0.52, 2.78, 1.12, 2.48, { res: 0.8 });
  for (const y of [0.49, 2.04, 3.20]) {
    box(M.timber, -0.67, y, -0.52, 2.90, y === 2.04 ? 0.12 : 0.09, 2.60);
    box(M.cream, -0.67, y + 0.065, -0.52, 2.81, 0.025, 2.51);
  }
  for (const x of [-2.01, 0.67]) for (const z of [-1.71, 0.67]) {
    box(M.wood, x, 1.78, z, 0.08, 2.70, 0.08, { uv: 0.6 });
  }

  // Original steep gable, tiled and edged; a small brass ridge marker remains.
  prism(M.roof, M.plaster, -0.67, 3.20, -0.52, 3.18, 2.84, 1.43, { ridge: 'z', slab: 0.10, res: 0.9, uv: 0.85 });
  cyl(M.brass, -0.67, 4.682, -0.52, 0.035, 2.87, 'z', 8);
  for (const z of [-1.96, 0.92]) for (const sx of [-1, 1]) {
    const p = box(M.timber, -0.67 + sx * 0.80, 3.915, z, 2.15, 0.065, 0.075);
    transform(p, { rotZ: -sx * 42, about: [-0.67 + sx * 0.80, 3.915, z] });
  }
  box(M.brass, -0.67, 4.91, -1.00, 0.045, 0.46, 0.045);
  box(M.brass, -0.67, 5.13, -1.00, 0.42, 0.18, 0.06);
  gear(-1.02, 3.70, 0.925, 0.255, M.brass);
  gear(-0.48, 3.61, 0.935, 0.205, M.cherry);

  // Attached cream / lavender clock turret and red conical roof.
  const tx = 1.24, tz = -0.84;
  cyl(M.stone, tx, 0.38, tz, 0.72, 0.32, 'y', 12);
  cyl(M.plaster, tx, 1.41, tz, 0.68, 1.74, 'y', 12);
  cyl(M.timber, tx, 2.34, tz, 0.72, 0.12, 'y', 12);
  cyl(M.lilac, tx, 3.16, tz, 0.64, 1.52, 'y', 12);
  cyl(M.brass, tx, 3.99, tz, 0.70, 0.14, 'y', 12);
  cone(M.cherry, tx, 4.06, tz, 0.76, 1.26);
  cone(M.brass, tx, 5.28, tz, 0.075, row.h - 5.28, 8);
  clockAt(tx, 3.18, tz + 0.64, '+z');
  clockAt(tx + 0.64, 3.18, tz, '+x');
  windowAt(tx, 1.40, tz + 0.68, 0.33, 0.80, '+z');

  // Main front glazing: toys below, the clockmaker's workbench upstairs.
  windowAt(-1.37, 1.18, 0.73, 1.02, 1.17, '+z', 'toys');
  stripedAwning(-1.37, 1.88, 0.91, 1.30, 0.53);
  windowAt(-1.47, 2.64, 0.73, 0.64, 0.68, '+z');
  windowAt(-0.07, 2.64, 0.73, 0.66, 0.68, '+z', 'workshop');
  soft(M.wood, -0.67, 3.17, 0.846, 2.80, 0.39, 0.11, 0.025);
  print('sign', -0.67, 3.17, 0.905, 2.70, 0.32);

  // A small glazed entry link brings the real front door to the catalog entrance.
  // Door face and hardware lie on the footprint's +z edge, all inside its envelope.
  box(M.stone, 0, 0.215, 1.46, 1.06, 0.23, 1.56);
  box(M.cream, 0, 0.47, 1.50, 1.00, 0.30, 1.60);
  for (const side of [-1, 1]) {
    box(M.timber, side * 0.48, 1.31, 1.52, 0.07, 1.77, 1.66);
    decal(M.glass, side * 0.519, 1.36, 1.52, 1.48, 1.34, side > 0 ? '+x' : '-x');
    print(side > 0 ? 'toys' : 'workshop', side * 0.521, 1.36, 1.52, 1.38, 1.25, side > 0 ? '+x' : '-x');
    for (const z of [0.75, 1.51, 2.28]) box(M.wood, side * 0.525, 1.35, z, 0.045, 1.49, 0.045);
    for (const y of [0.64, 2.08]) box(M.ivory, side * 0.53, y, 1.52, 0.045, 0.05, 1.61);
  }
  soft(M.roof, 0, 2.215, 1.52, 1.13, 0.13, 1.72, 0.035);
  const entranceStart = allParts().length;
  box(M.timber, 0, 1.27, 2.32, 1.03, 2.00, 0.12);
  box(M.teal, 0, 1.27, 2.384, 0.87, 1.91, 0.032);
  decal(M.glass, 0, 1.48, 2.402, 0.69, 1.15, '+z');
  box(M.wood, 0, 1.47, 2.409, 0.036, 1.21, 0.018);
  box(M.wood, 0, 0.90, 2.411, 0.72, 0.05, 0.018);
  box(M.brass, 0, 1.08, 2.427, 0.56, 0.035, 0.035);
  for (const sx of [-1, 1]) box(M.brass, sx * 0.24, 1.08, 2.41, 0.03, 0.055, 0.04);
  print('open', 0, 1.71, 2.42, 0.43, 0.215);
  stripedAwning(0, 2.295, 2.20, 1.20, 0.30);
  box(M.timber, -0.43, 2.16, 2.31, 0.10, 0.23, 0.10);
  box(M.butter, -0.43, 2.16, 2.372, 0.07, 0.15, 0.055);
  box(M.timber, -0.43, 2.27, 2.35, 0.16, 0.045, 0.16);
  box(M.timber, 0.45, 2.13, 2.34, 0.29, 0.21, 0.08);
  print('number', 0.45, 2.13, 2.385, 0.26, 0.17);
  for (const p of allParts().slice(entranceStart)) transform(p, { move: [0, 0, -0.0445] });
  box(M.stone, 0, 0.16, 2.34, 1.14, 0.12, 0.12);
  box(M.stone, 0, 0.215, 2.28, 1.04, 0.23, 0.16);

  // Side and rear windows, an upper workshop, and a modest service entrance.
  windowAt(-2.065, 1.21, -0.58, 1.12, 1.08, '-x', 'workshop');
  windowAt(-2.065, 2.65, -0.60, 1.00, 0.68, '-x');
  windowAt(-1.40, 2.64, -1.77, 0.68, 0.69, '-z');
  windowAt(-0.10, 2.64, -1.77, 0.68, 0.69, '-z');
  windowAt(-1.43, 1.20, -1.77, 0.74, 0.94, '-z', 'workshop');
  box(M.timber, -0.20, 1.19, -1.79, 0.83, 1.90, 0.10);
  box(M.teal, -0.20, 1.19, -1.848, 0.72, 1.78, 0.035);
  decal(M.glass, -0.20, 1.53, -1.87, 0.47, 0.61, '-z');
  box(M.brass, -0.46, 1.09, -1.89, 0.035, 0.23, 0.035);
  box(M.stone, -0.20, 0.275, -1.94, 0.96, 0.11, 0.28);
  print('hours', -0.20, 2.28, -1.84, 0.72, 0.23, '-z');

  // Gutters connect to clipped rainpipes and a small ground drain.
  for (const x of [-2.24, 0.90]) box(M.timber, x, 3.18, -0.52, 0.10, 0.10, 2.87);
  for (const [x, z] of [[-2.18, 0.63], [0.80, -1.73]]) {
    cyl(M.teal, x, 1.75, z, 0.032, 2.99, 'y', 8);
    box(M.teal, x, 3.20, z, 0.15, 0.065, 0.065);
    for (const y of [0.51, 1.59, 2.72]) box(M.brass, x + (x < 0 ? 0.06 : -0.04), y, z, 0.20, 0.035, 0.085);
    box(M.teal, x, 0.27, z + 0.065, 0.065, 0.065, 0.18);
    box(M.dark, x, 0.226, z + 0.10, 0.22, 0.012, 0.23);
  }

  // Rear AC condenser, with a visible fan, louvres, pipes and wall brackets.
  const acStart = allParts().length;
  for (const x of [-1.78, -1.10]) {
    box(M.steel, x, 2.10, -1.92, 0.055, 0.24, 0.07);
    box(M.steel, x, 2.02, -2.04, 0.055, 0.045, 0.31);
  }
  soft(M.ivory, -1.44, 2.31, -1.98, 0.88, 0.53, 0.34, 0.03);
  cyl(M.dark, -1.62, 2.31, -2.16, 0.185, 0.024, 'z', 12);
  cyl(M.steel, -1.62, 2.31, -2.18, 0.125, 0.018, 'z', 10);
  for (const y of [2.16, 2.23, 2.30, 2.37, 2.44]) box(M.steel, -1.17, y, -2.16, 0.20, 0.025, 0.025);
  for (const dx of [-0.10, 0, 0.10]) box(M.ivory, -1.62 + dx, 2.31, -2.195, 0.015, 0.34, 0.018);
  box(M.cream, -1.00, 1.63, -1.82, 0.055, 1.25, 0.055);
  for (const p of allParts().slice(acStart)) transform(p, { move: [0, -0.33, 0] });
  // The flue intersects the roof rather than hovering above its sloped surface.
  cyl(M.timber, -1.42, 4.13, -1.23, 0.105, 0.77, 'y', 8);
  cyl(M.steel, -1.42, 4.55, -1.23, 0.16, 0.08, 'y', 8);
  cyl(M.dark, -1.42, 4.47, -1.23, 0.115, 0.08, 'y', 8);

  train();
  // Original colourful blocks, fitted with simple printed construction motifs.
  for (const [x, y, z, m] of [[-1.80, 0.38, 1.57, M.cherry], [-1.45, 0.38, 1.57, M.teal], [-1.62, 0.70, 1.57, M.butter]]) {
    if (y > 0.5) soft(m, x, y, z, 0.31, 0.32, 0.32, 0.023);
    else box(m, x, y, z, 0.31, 0.32, 0.32);
    box(M.cream, x, y, z + 0.167, 0.13, 0.018, 0.01);
  }
  plant(-2.10, 1.01, true);
  plant(2.12, 0.25);
  // A waiting bench in the quieter side court, fixed to its four feet.
  for (const x of [1.04, 1.96]) for (const z of [-2.01, -1.75]) box(M.timber, x, 0.405, z, 0.055, 0.37, 0.055);
  for (const z of [-2.02, -1.89, -1.76]) box(M.wood, 1.50, 0.62, z, 1.20, 0.075, 0.11, { uv: 0.7 });
  for (const x of [1.04, 1.96]) box(M.timber, x, 0.81, -2.06, 0.055, 0.46, 0.055);
  for (const y of [0.81, 0.98]) box(M.wood, 1.50, y, -2.055, 1.20, 0.115, 0.045, { uv: 0.7 });
  // Covered recycling bin and a small street repair board.
  box(M.teal, 2.09, 0.52, -1.08, 0.34, 0.60, 0.35);
  soft(M.timber, 2.09, 0.845, -1.08, 0.39, 0.07, 0.40, 0.02);
  box(M.dark, 2.09, 0.72, -0.898, 0.19, 0.055, 0.015);
  box(M.cream, 2.09, 0.48, -0.897, 0.19, 0.17, 0.015);
  box(M.wood, -0.95, 0.71, 2.02, 0.48, 0.69, 0.065);
  print('repair', -0.95, 0.83, 2.057, 0.43, 0.18);
  print('hours', -0.95, 0.58, 2.057, 0.43, 0.14);
  for (const x of [-1.13, -0.77]) {
    box(M.timber, x, 0.51, 1.98, 0.035, 0.58, 0.045);
    const leg = box(M.timber, x, 0.51, 1.87, 0.035, 0.59, 0.045);
    transform(leg, { rotX: -18, about: [x, 0.78, 1.95] });
  }

  removeBuriedFaces();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Toy workshop exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 },
      { name: 'Lavender roof tiles', texture: 1 },
      { name: 'Warm stone paving', texture: 2 },
      { name: 'Oak joinery and plinths', texture: 3 },
      { name: 'Opaque reflected window glass', texture: 4 },
      { name: 'Korean workshop signs and window rooms', texture: 5 },
      { name: 'Cream trim', color: linear(P.cream) },
      { name: 'Lavender upper storey', texture: 0, color: linear(P.lilac) },
      { name: 'Walnut timber', color: linear(C.timber) },
      { name: 'Charcoal hardware', color: linear(P.charcoal) },
      { name: 'Matte brass gears and clock rims', color: linear(P.brass) },
      { name: 'Butter yellow toys and lanterns', color: linear(P.butter) },
      { name: 'Dusty cherry turret and awnings', color: linear(C.cherry) },
      { name: 'Teal shop door and drainpipes', color: linear(P.teal) },
      { name: 'Mint toy paint', color: linear(P.mint) },
      { name: 'Blue locomotive', color: linear(P.navy) },
      { name: 'Matte steel', color: linear(P.steel) },
      { name: 'Clay plant pots', color: linear(P.clay) },
      { name: 'Sage foliage', color: linear(C.leaf) },
      { name: 'Potting soil', color: linear(C.soil) },
      { name: 'Ivory window frames', color: linear(P.ivory) },
      { name: 'Sage planted base border', color: linear(P.sage) },
    ],
    textures: [
      await plasterTexture(P.cream, { seed: 7401, size: 256 }),
      await roofTexture(C.roof, { seed: 7402, rows: 7, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.42), { seed: 7403, joint: 0.55, size: 128 }),
      await woodTexture('oak', { seed: 7404, size: 128, marks: false }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.12), curtain: P.ivory, seed: 7405, size: 128 }),
      await signAndDisplayAtlas(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.34 },
  };
}
