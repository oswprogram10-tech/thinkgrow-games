// Five deciduous species, each with basic, mature, and asymmetric forked forms.
// All surface colours come from the shared palette; the opaque atlas is shared
// byte-for-byte by every tree. Leaf silhouettes are actual closed geometry.
import { allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import sharp from 'sharp';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, f) => c.map((v, i) => Math.round(Math.min(255, v * (Array.isArray(f) ? f[i] : f))));
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
const GREENS = [
  tint(PALETTE.sage, [0.58, 0.735, 0.464]),
  tint(PALETTE.sage, [0.446, 0.681, 0.46]),
  tint(PALETTE.sage, [0.392, 0.642, 0.446]),
  tint(PALETTE.sage, [0.608, 0.75, 0.47]),
  tint(PALETTE.sage, [0.49, 0.667, 0.387]),
];

const SPECIES = [
  { key: 'cercidiphyllum-japonicum', name: '계수나무', leaf: 0, bark: 15,
    tiers: [[7, .335, .60, .182, .178], [5, .22, .782, .178, .182], [3, .09, .87, .17, .156]], branch: .023, twist: 1.24, lobes: .072 },
  { key: 'liriodendron-tulipifera', name: '백합나무', leaf: 1, bark: 10,
    tiers: [[7, .32, .57, .15, .215], [5, .218, .76, .156, .211], [2, .08, .94, .136, .17]], branch: .022, twist: 1.91, lobes: .059 },
  { key: 'aesculus-turbinata', name: '칠엽수', leaf: 2, bark: 10,
    tiers: [[8, .36, .605, .192, .163], [5, .24, .785, .185, .178], [2, .08, .86, .18, .145]], branch: .027, twist: 1.58, lobes: .082 },
  { key: 'platanus-x-hispanica', name: '양버즘나무', leaf: 3, bark: 11,
    tiers: [[8, .37, .62, .19, .135], [5, .25, .755, .205, .148], [3, .09, .85, .18, .14]], branch: .029, twist: 2.14, lobes: .092 },
  { key: 'liquidambar-styraciflua', name: '미국풍나무', leaf: 4, bark: 10,
    tiers: [[7, .30, .57, .166, .175], [5, .22, .755, .144, .18], [3, .09, .91, .125, .15], [1, .006, 1.01, .09, .10]], branch: .021, twist: 2.40, lobes: .066 },
];

function hash(s) {
  let v = 2166136261;
  for (const ch of s) v = Math.imul(v ^ ch.charCodeAt(0), 16777619);
  return v >>> 0;
}
function random(seed) {
  return () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed ^= seed + Math.imul(seed ^ seed >>> 7, 61 | seed); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
}
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

function uv(tile, u, v) {
  return [((tile % 4) + .035 + u * .93) / 4, (Math.floor(tile / 4) + .035 + v * .93) / 4];
}
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}
function mesh(positions, normals, uvs, indices) {
  const part = { material: 0, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

let atlasPromise;
function atlas() {
  return atlasPromise ??= (async () => {
    const panels = [];
    for (let tile = 0; tile < 16; tile++) {
      const x = tile % 4 * 64, y = Math.floor(tile / 4) * 64;
      let body = '';
      if (tile < 10) {
        const species = tile % 5, base = tint(GREENS[species], tile < 5 ? 1.035 : 1.30);
        const light = tint(base, tile < 5 ? 1.075 : 1.10);
        const dark = tint(base, .90);
        body += `<defs><linearGradient id="green${tile}" x2="0" y2="1"><stop stop-color="${css(light)}"/><stop offset="1" stop-color="${css(tint(base,.94))}"/></linearGradient></defs><rect width="64" height="64" fill="url(#green${tile})"/>`;
        if (tile < 5) {
          for (let band = 0; band < 3; band++) {
            const tone = [.94,1.015,1.09][band];
            body += `<defs><linearGradient id="tone${tile}-${band}" x2="0" y2="1"><stop stop-color="${css(tint(light,tone))}"/><stop offset="1" stop-color="${css(tint(base,.94*tone))}"/></linearGradient></defs><rect x="${band*64/3}" width="${64/3+.02}" height="64" fill="url(#tone${tile}-${band})"/>`;
          }
          const rng = random(976 + species * 173);
          for (let i = 0; i < 26; i++) {
            const lx = rng() * 76 - 6, ly = rng() * 76 - 6, rot = rng() * 130 - 65;
            const d = OUTLINES[species].map(([x,y],j) => `${j ? 'L' : 'M'}${x*11} ${-y*13}`).join('') + 'Z';
            const blades = species === 2 ? [-54,-27,0,27,54].map((a) => `<path d="${d}" transform="rotate(${a})"/>`).join('') : `<path d="${d}"/>`;
            body += `<g transform="translate(${lx},${ly}) rotate(${rot})"><g fill="${css(i % 3 ? light : dark)}" opacity=".45">${blades}</g><path d="M0 0L0-11" stroke="${css(dark)}" stroke-width=".65" opacity=".45"/></g>`;
          }
        } else {
          body += `<path d="M32 64Q30 33 32 0" fill="none" stroke="${css(light)}" stroke-width="1.8"/>`;
          if (species === 2) {
            for (let j = 0; j < 5; j++) {
              const ly = 15 + j * 10;
              body += `<path d="M32 ${ly + 8}Q${14 - j} ${ly + 3} ${7 + j} ${ly - 9}M32 ${ly + 8}Q${50 + j} ${ly + 3} ${57 - j} ${ly - 9}" fill="none" stroke="${css(light)}" stroke-width="1" opacity=".72"/>`;
            }
          } else {
            // Radiating veins follow the heart, tulip, and palmate silhouettes.
            const rays = species === 0 ? [[8,43],[7,26],[18,9],[46,9],[57,26],[56,43]] : [[7,47],[5,24],[19,9],[45,9],[59,24],[57,47]];
            for (const [x,y] of rays) body += `<path d="M32 60Q${(32+x)/2} ${(48+y)/2} ${x} ${y}" fill="none" stroke="${css(light)}" stroke-width="1.15" opacity=".78"/>`;
          }
          body += `<path d="M34 61Q34 33 34 4" fill="none" stroke="${css(dark)}" stroke-width=".8" opacity=".6"/>`;
        }
      } else if (tile === 10 || tile === 15) {
        const base = tile === 10 ? mix(WOODS.walnut.base, WOODS.oak.base, .29) : mix(WOODS.oak.base, WOODS.walnut.base, .35);
        body += `<rect width="64" height="64" fill="${css(base)}"/>`;
        for (let j = 0; j < 11; j++) {
          const lx = j * 6 + 2;
          body += `<path d="M${lx} -4Q${lx - 5} 11 ${lx} 24T${lx + 1} 46T${lx} 70" fill="none" stroke="${css(tint(base, .80))}" stroke-width="${j % 3 ? .8 : 1.4}"/><path d="M${lx + 2} 0Q${lx - 2} 18 ${lx + 3} 35T${lx + 2} 64" fill="none" stroke="${css(tint(base, 1.12))}" stroke-width=".85"/>`;
        }
        body += `<ellipse cx="22" cy="39" rx="3.5" ry="7" fill="none" stroke="${css(tint(base, .73))}" stroke-width="1"/><ellipse cx="22" cy="39" rx="1.4" ry="3" fill="${css(tint(base, .78))}"/>`;
        body += `<path d="M48 8Q39 16 46 24Q53 19 48 8ZM46 12Q43 17 47 20" fill="none" stroke="${css(tint(base,.81))}" stroke-width=".85"/><path d="M12 47L10 54L12 60M37 1L35 10M59 35L57 43L59 49" fill="none" stroke="${css(tint(base,.76))}" stroke-width=".6"/>`;
      } else if (tile === 11) {
        const base = mix(WOODS.oak.base, PALETTE.sand, .6);
        body += `<rect width="64" height="64" fill="${css(base)}"/>`;
        const rng = random(11819);
        for (let j = 0; j < 16; j++) {
          const lx = rng() * 72 - 4, ly = rng() * 72 - 4, rx = 4 + rng() * 7, ry = 5 + rng() * 10;
          const c = [mix(PALETTE.sage, WOODS.oak.base, .5), WOODS.oak.base, PALETTE.sand, tint(WOODS.oak.base, .79)][j % 4];
          body += `<path d="M${lx - rx} ${ly}Q${lx - rx - 2} ${ly - ry} ${lx} ${ly - ry}T${lx + rx} ${ly + 2}Q${lx + rx + 2} ${ly + ry} ${lx} ${ly + ry}T${lx - rx} ${ly}Z" fill="${css(c)}"/>`;
          body += `<path d="M${lx-rx} ${ly}Q${lx-rx-2} ${ly-ry} ${lx} ${ly-ry}" fill="none" stroke="${css(tint(c,1.10))}" stroke-width=".9"/>`;
        }
      } else if (tile === 12) {
        body += `<rect width="64" height="64" fill="${css(PALETTE.cream)}"/>`;
        for (let j = 0; j < 30; j++) {
          const lx = (j * 19 + 5) % 64, ly = (j * 31 + 7) % 64;
          body += `<circle cx="${lx}" cy="${ly}" r="2.4" fill="${css(j % 4 ? PALETTE.butter : PALETTE.peach)}"/><circle cx="${lx}" cy="${ly + 1}" r=".7" fill="${css(PALETTE.clay)}"/>`;
        }
      } else if (tile === 13) {
        body += `<rect width="64" height="64" fill="${css(mix(GREENS[1], PALETTE.butter, .60))}"/><path d="M0 30H64V49H0Z" fill="${css(mix(PALETTE.clay, PALETTE.butter, .45))}"/>`;
        for (let j = 0; j < 7; j++) body += `<path d="M${j * 10} 0V64" stroke="${css(PALETTE.butter)}" stroke-width="1" opacity=".45"/>`;
      } else {
        const base = mix(WOODS.oak.base, PALETTE.brass, .45);
        body += `<rect width="64" height="64" fill="${css(base)}"/>`;
        for (let j = 0; j < 75; j++) body += `<circle cx="${(j * 17 + 3) % 64}" cy="${(j * 29 + 7) % 64}" r="1.25" fill="${css(tint(base, j % 2 ? .78 : 1.12))}"/>`;
      }
      panels.push(`<svg x="${x}" y="${y}" width="64" height="64" viewBox="0 0 64 64">${body}</svg>`);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(PALETTE.sage)}"/>${panels.join('')}</svg>`;
    // A single opaque indexed atlas preserves the five greens and fine veins.
    const data = await sharp(Buffer.from(svg)).flatten({ background: css(PALETTE.sage) }).png({ palette: true, colours: 256 }).toBuffer();
    return { mime: 'image/png', data };
  })();
}

function undulation(a, phi, phase, wobble) {
  // All longitudes meet at each pole: no pinched spikes in the smooth crown.
  return 1 + wobble * (Math.sin(a * 3 + phase) + .5 * Math.cos(a * 5 - phi * 3 + phase)) * Math.sin(phi) ** 2 + wobble * .3 * Math.sin(phi * 5 + phase);
}

function canopySurface({ c, r, phase, wobble }, angle, elevation, clearance = .03) {
  const radial = undulation(angle, Math.PI / 2 - elevation, phase, wobble) + clearance;
  const q = [Math.cos(angle) * Math.cos(elevation), Math.sin(elevation), Math.sin(angle) * Math.cos(elevation)];
  return c.map((v,k) => v + r[k] * q[k] * radial);
}

function ellipsoid(c, r, tile, { seg = 10, rings = 6, phase = 0, wobble = .065, tone = 1 } = {}) {
  const P = [], N = [], U = [], I = [];
  const surface = (a, phi) => {
    const radial = undulation(a, phi, phase, wobble);
    return [r[0]*Math.sin(phi)*Math.cos(a)*radial,r[1]*Math.cos(phi)*radial,r[2]*Math.sin(phi)*Math.sin(a)*radial];
  };
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const phi = Math.PI * j / rings, a = TAU * i / seg;
    const q = [Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)];
    P.push(...add(c, surface(a, phi)));
    const dAngle = sub(surface(a+.001,phi),surface(a-.001,phi));
    const dPhi = sub(surface(a,phi+.001),surface(a,phi-.001));
    N.push(...(j === 0 || j === rings ? norm(q.map((v,k) => v/r[k])) : norm(cross(dAngle,dPhi))));
    U.push(...uv(tile, tile < 5 ? (tone + .08 + i / seg * .84) / 3 : i / seg, j / rings));
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    I.push(a, b, d, a, d, c);
  }
  return mesh(P, N, U, I);
}

function branch(path, radii, tile, seg = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = norm(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(j - 1, 0)]));
    const u = norm(cross(tangent, Math.abs(tangent[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(tangent, u);
    for (let i = 0; i <= seg; i++) {
      const a = i * TAU / seg, n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(path[j], mul(n, radii[j]))); N.push(...n); U.push(...uv(tile, i / seg, j / (path.length - 1)));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    I.push(a, b, d, a, d, c);
  }
  for (const end of [0, path.length - 1]) {
    const n = norm(sub(path[end], path[end === 0 ? 1 : end - 1]));
    const center = P.length / 3;
    P.push(...path[end]); N.push(...n); U.push(...uv(tile, .5, .5));
    for (let i = 0; i < seg; i++) {
      const a = end * (seg + 1) + i;
      I.push(...(end ? [center, a, a + 1] : [center, a + 1, a]));
    }
  }
  return mesh(P, N, U, I);
}

const OUTLINES = [
  [[0,.14],[.23,.015],[.43,.08],[.50,.27],[.46,.49],[.31,.73],[.08,.97],[0,1.02],[-.08,.97],[-.31,.73],[-.46,.49],[-.50,.27],[-.43,.08],[-.23,.015]],
  [[0,0],[.22,.12],[.29,.35],[.48,.41],[.45,.66],[.31,.70],[.36,.95],[.15,.94],[0,.80],[-.15,.94],[-.36,.95],[-.31,.70],[-.45,.66],[-.48,.41],[-.29,.35],[-.22,.12]],
  [[0,0],[.12,.08],[.24,.3],[.26,.55],[.18,.80],[.045,1],[0,1.04],[-.045,1],[-.18,.8],[-.26,.55],[-.24,.3],[-.12,.08]],
  [[0,0],[.14,.23],[.39,.17],[.34,.40],[.55,.53],[.35,.64],[.39,.87],[.18,.78],[0,1.04],[-.18,.78],[-.39,.87],[-.35,.64],[-.55,.53],[-.34,.40],[-.39,.17],[-.14,.23]],
  [[0,.05],[.105,.31],[.46,.19],[.29,.47],[.50,.70],[.18,.68],[0,1.06],[-.18,.68],[-.50,.70],[-.29,.47],[-.46,.19],[-.105,.31]],
];

function leaf(origin, length, width, angle, tilt, kind, tile, roll = 0) {
  const outline = OUTLINES[kind], P = [], N = [], U = [], I = [];
  const ca = Math.cos(angle), sa = Math.sin(angle), ct = Math.cos(tilt), st = Math.sin(tilt);
  const right = [ca, 0, -sa], up = [sa * st, ct, ca * st], normal = cross(right, up);
  const point = (x, y, z) => {
    const xx = x*width, yy = (y-.49)*length;
    const xr = xx*Math.cos(roll)-yy*Math.sin(roll), yr = xx*Math.sin(roll)+yy*Math.cos(roll)+.49*length;
    return add(origin, add(mul(right, xr), add(mul(up, yr), mul(normal, z * length))));
  };
  // The closed blade has independent face vertices, so the edge normals do not
  // cancel into a thick-looking rim. Both sides remain real opaque geometry.
  for (const side of [1,-1]) {
    const start = P.length / 3;
    for (const [x, y] of outline) { P.push(...point(x, y, 0)); U.push(...uv(tile, .5 + x * .83, 1 - y * .90)); }
    const center = P.length / 3;
    P.push(...point(0, .49, side > 0 ? .026 : -.016));
    U.push(...uv(tile, .5, .55));
    for (let i = 0; i < outline.length; i++) {
      const a = start + i, b = start + (i + 1) % outline.length;
      I.push(...(side > 0 ? [center,a,b] : [center,b,a]));
    }
  }
  // Area-weighted normals round the folded blade and keep its two faces opaque.
  for (let i = 0; i < P.length; i++) N.push(0);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3), n = cross(sub(P.slice(b * 3, b * 3 + 3), P.slice(a * 3, a * 3 + 3)), sub(P.slice(c * 3, c * 3 + 3), P.slice(a * 3, a * 3 + 3)));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...norm(N.slice(i, i + 3)));
  return mesh(P, N, U, I);
}

function tulipFlower(c, size, yaw) {
  const P = [], N = [], U = [], I = [], seg = 12;
  const profile = [[0,0],[.35,.12],[.66,.6],[.72,1],[.57,.86],[.25,.30],[0,.25]];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const a = yaw + TAU * i / seg, [r, h] = profile[j], scallop = j === 3 ? .09 * Math.cos(a * 6) : 0;
    P.push(c[0] + Math.cos(a) * r * size, c[1] + (h + scallop) * size, c[2] + Math.sin(a) * r * size);
    N.push(...norm([Math.cos(a) * (j > 3 ? -1 : 1), j > 3 ? .8 : .25, Math.sin(a) * (j > 3 ? -1 : 1)]));
    U.push(...uv(13, i / seg, 1 - h));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    I.push(a, c, d, a, d, b);
  }
  return mesh(P, N, U, I);
}

function fit(row, firstPart) {
  const parts = allParts().slice(firstPart), box = bounds(parts.flatMap((p) => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (box.max[k] - box.min[k]));
  const shift = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - shift[k]) * scale[k];
      p.normals.splice(i, 3, ...norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find((s) => row.short.includes(s.key) || row.name.startsWith(s.name));
  if (!species) throw new Error(`nat076: unknown species ${row.name}`);
  const form = row.name.includes('갈라진') || /-003-v1$/.test(row.short) ? 2 : row.name.includes('넓어진') || /-002-v1$/.test(row.short) ? 1 : 0;
  const rng = random(hash(species.key) ^ (form + 1) * 104729), firstPart = allParts().length;
  const phase = random(hash(species.key))() * TAU, bark = species.bark;
  const forkY = form === 2 ? .23 : .36, trunkRadius = species.branch * (form === 1 ? 1.20 : 1);
  const lean = form === 2 ? -.035 : (rng() - .5) * .035;
  const fork = [lean, forkY, .012];
  branch([[0,0,0],[.003,.045,.001],[lean * .4,.19,0],fork], [trunkRadius * 1.75,trunkRadius * 1.19,trunkRadius,trunkRadius * .86], bark, 9);
  // Raised root flares connect to the trunk; no ground disc is added.
  for (let j = 0; j < 6; j++) {
    const a = phase + j * TAU / 6 + (rng() - .5) * .22, reach = .062 + rng() * .025;
    branch([[0,.058,0],[Math.cos(a) * reach * .45,.021,Math.sin(a) * reach * .45],[Math.cos(a) * reach,.007,Math.sin(a) * reach]], [trunkRadius * .65,.014,.004], bark, 5);
  }
  const leaders = form === 2 ? [[-.20,.64,-.035],[.155,.82,.055]] : [[lean + .01,.88,-.015]];
  const leaderPaths = [];
  for (let j = 0; j < leaders.length; j++) {
    const end = leaders[j];
    const path = [fork,[(fork[0] + end[0]) * .48,form === 2 ? .43 : .56,(fork[2] + end[2]) * .5],end];
    leaderPaths.push(path);
    branch(path, [trunkRadius * (form === 2 ? .80 : .9),trunkRadius * .62,.006], bark, 8);
  }

  const leaderAt = (side, y) => {
    const path = leaderPaths[side];
    const j = y < path[1][1] ? 0 : 1;
    const t = Math.max(0, Math.min(1, (y - path[j][1]) / (path[j + 1][1] - path[j][1])));
    return add(path[j], mul(sub(path[j + 1], path[j]), t));
  };

  const clumps = [];
  for (let tier = 0; tier < species.tiers.length; tier++) {
    const [count0, radius0, y0, rx0, ry0] = species.tiers[tier], count = count0 + (form === 1 && tier === 0 ? 2 : 0);
    for (let j = 0; j < count; j++) {
      const a = phase + j * TAU / count + tier * species.twist + (rng() - .5) * .28;
      const radius = radius0 * (.93 + rng() * .14) * (form === 1 ? 1.08 : 1);
      const asym = form === 2 ? Math.cos(a) * .10 : 0;
      const c = [Math.cos(a) * radius + (form === 2 ? .018+tier*.026 : 0), y0 + (rng() - .5) * .065 + asym - (form === 1 ? tier * .036 : 0), Math.sin(a) * radius];
      const r = [rx0 * (.88 + rng() * .24),ry0 * (.90 + rng() * .18) * (form === 1 ? .91 : 1),rx0 * (.85 + rng() * .24)];
      const anchor = leaderAt(form === 2 && c[0] >= 0 ? 1 : 0, .36 + tier * .135 + (j % 3) * .016);
      if (tier < 2 && j % 2 === 0) branch([anchor, [anchor[0] * .6 + c[0] * .40, anchor[1] + .075, anchor[2] * .6 + c[2] * .40], [c[0] * .92,c[1] - r[1] * .12,c[2] * .92]], [trunkRadius * .59,.013,.004], bark, 6);
      const clumpPhase = rng() * TAU;
      clumps.push({ c, r, a, tier, phase: clumpPhase, wobble: species.lobes });
      ellipsoid(c, r, species.leaf, { phase: clumpPhase, wobble: species.lobes, tone: Math.floor(rng()*3) });
    }
  }

  // Folded silhouette leaves sit on the foliage surface, not on alpha cards.
  for (let j = 0; j < clumps.length; j++) {
    const { c, r, a } = clumps[j];
    if (species.leaf === 2) {
      const upperFan = j === 3 || j === clumps.length - 2;
      if (j % 2 !== 0 && !upperFan) continue;
      const angle = a + (upperFan ? .44 : 0);
      const face = angle - Math.PI / 2, surface = canopySurface(clumps[j], angle, upperFan ? .77 : .20, .055);
      const origin = add(surface,[0,-.023,0]);
      branch([sub(surface,[Math.cos(angle)*.012,.02,Math.sin(angle)*.012]),origin],[.0019,.0012],bark,4);
      for (let k = 0; k < 7; k++) {
        const fan = (k - 3) * .37, length = (upperFan ? .079 : .089) * (1 - Math.abs(k - 3) * .09);
        const blade = leaf([0,0,0], length, length * .88, 0, -.18, 2, 7);
        const axis = [Math.cos(face),0,Math.sin(face)], up = [0,1,0], n = cross(axis, up);
        for (let i = 0; i < blade.positions.length; i += 3) {
          const x = blade.positions[i], y = blade.positions[i + 1], z = blade.positions[i + 2];
          const xx = x * Math.cos(fan) + y * Math.sin(fan), yy = -x * Math.sin(fan) + y * Math.cos(fan);
          blade.positions.splice(i,3,...add(origin, add(mul(axis,xx),add(mul(up,yy),mul(n,z)))));
          const nx = blade.normals[i], ny = blade.normals[i+1], nz = blade.normals[i+2];
          const normal = add(mul(axis,nx*Math.cos(fan)+ny*Math.sin(fan)),add(mul(up,-nx*Math.sin(fan)+ny*Math.cos(fan)),mul(n,nz)));
          blade.normals.splice(i,3,...normal);
        }
        blade.box = bounds(blade.positions);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const theta = a + (k - 1) * 1.17, elevation = .22 + k * .31;
        const length = (species.leaf === 0 ? .088 : .098) * (.90 + rng() * .22), tilt = -elevation + (k === 2 ? .27 : 0);
        const angle = Math.PI / 2 - theta;
        const up = [Math.sin(angle)*Math.sin(tilt),Math.cos(tilt),Math.cos(angle)*Math.sin(tilt)];
        const surface = canopySurface(clumps[j], theta, elevation, k === 2 ? .065 : .045);
        const origin = sub(surface,mul(up,length*.49));
        leaf(origin,length,length * (species.leaf === 0 ? .92 : 1.1),angle,tilt,species.leaf,species.leaf + 5,(rng()-.5)*1.05);
      }
    }
  }

  // Species-specific reproductive details are deliberately sparse at tree scale.
  if (species.leaf === 2) {
    for (let j = 0; j < 11; j++) {
      const clump = clumps[(j * 7 + 2) % clumps.length];
      const base = canopySurface(clump,clump.a + (j%2 ? .18 : -.18),.55 + (j%3)*.17,.005);
      branch([base,add(base,[0,.110,0])],[.0025,.001],15,4);
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4 + phase, s = .0175 * (1 - k * .123);
        ellipsoid(add(base,[Math.cos(a)*.004,.016+k*.014,Math.sin(a)*.004]),[s,s*.77,s],12,{seg:5,rings:3,wobble:.10,phase:k});
      }
    }
  } else if (species.leaf === 1) {
    for (let j = 0; j < 5; j++) {
      const clump = clumps[(j * 5 + 1) % clumps.length];
      tulipFlower(canopySurface(clump,clump.a,.55,.018),.043,clump.a);
    }
  } else if (species.leaf >= 3) {
    for (let j = 0; j < 5; j++) {
      const clump = clumps[(j * 3 + 1) % clumps.length];
      const start = canopySurface(clump,clump.a,-.50,.015);
      const count = species.leaf === 3 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const end = add(start,[.012*k,-.047-k*.018,0]);
        branch([start,end],[.0018,.0012],bark,4);
        const radius = species.leaf === 4 ? .023 : .020;
        ellipsoid(end,[radius,radius*1.04,radius],14,{seg:10,rings:5,wobble:species.leaf===4?.18:.055,phase:j});
      }
    }
  }

  fit(row, firstPart);
  const points = allParts().slice(firstPart).reduce((sum, part) => sum + part.positions.length/3, 0);
  if (points > 6000) throw new Error(`nat076 point budget: ${points} for ${row.short}`);
  return {
    materials: [{ name: `nat076 ${species.name} — opaque matte foliage, veined leaves and bark`, texture: 0 }],
    textures: [await atlas()],
    bake: { rays: 20, far: .34, strength: .27 },
  };
}
