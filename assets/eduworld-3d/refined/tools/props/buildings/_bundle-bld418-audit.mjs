import { readGlb, source } from './_bundle-bld418-source.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld418.mjs';
import { buildingRow } from '../../build.mjs';

const R = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

function frontSurface(groups, x, y) {
  const hits = [];
  for (const g of groups) for (let i = 0; i < g.indices.length; i += 3) {
    const [a, b, c] = g.indices.slice(i, i + 3).map(id => g.positions.slice(id * 3, id * 3 + 3));
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return hits.length ? [Math.min(...hits), Math.max(...hits)].map(v => +v.toFixed(4)) : null;
}

if (process.argv.includes('--surfaces')) {
  const queries = {
    '08': [[0, 3], [-2.43, 1.64], [4.6, .6], [1.4, 2.21]],
    '09': [[0, 2.95], [-2, 1.62], [3.5, 1.62]],
    '10': [[0, 3.56], [-2.2, 1.58], [2.15, .92], [-1.22, .5]],
    '11': [[0, 2.32], [-.75, 2.32], [.75, 2.32], [0, 2.53], [-1.13, 1.82], [1.13, 1.82], [1.46, 1.60], [-4.53, 1.01], [-4.95, 1.56]],
  };
  for (const [n, points] of Object.entries(queries)) {
    const groups = source(`landmark-cul-${n}-v1`);
    console.log(n, JSON.stringify(points.map(([x, y]) => ({ x, y, surfaces: frontSurface(groups, x, y) }))));
  }
} else {
  for (const n of ['08', '09', '10', '11']) {
    const short = `landmark-cul-${n}-v1`, row = buildingRow(`model:ew3d-${short}`);
    reset();
    const result = await make(row), built = readGlb(`${R}/ew3d-${short}.glb`);
    const primitives = built.json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + built.json.accessors[p.attributes.POSITION].count, 0);
    const positions = primitives.flatMap(p => built.accessor(p.attributes.POSITION));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const modelDoor = built.json.materials.findIndex(m => m.name === 'door');
    const doorPrimitive = primitives.find(p => p.material === modelDoor);
    const leafFront = Math.max(...built.accessor(doorPrimitive.attributes.POSITION).filter(p => p[2] > 0).map(p => p[2]));
    const originalTriangles = source(short).reduce((sum, g) => sum + g.indices.length / 3, 0);
    const preservedTriangles = primitives.filter(p => built.json.materials[p.material].name.startsWith('Preserved original')).reduce((sum, p) => sum + built.json.accessors[p.indices].count / 3, 0);
    const generated = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
    if (points !== generated || originalTriangles !== preservedTriangles) throw Error('Unexpected geometry mismatch');
    if (points > 15000 || built.bytes > 700 * 1024 || result.textures.length > 6) throw Error('Budget exceeded');
    if (Math.abs(leafFront - row.entrance.z) > 1e-5) throw Error('Door does not sit on entrance plane');
    for (let k = 0; k < 3; k++) {
      const low = [-row.w / 2, 0, -row.d / 2][k], high = [row.w / 2, row.h, row.d / 2][k];
      if (Math.abs(min[k] - low) > 1e-5 || Math.abs(max[k] - high) > 1e-5) throw Error('GLB exact size mismatch');
    }
    const triangles = primitives.reduce((sum, p) => sum + built.json.accessors[p.indices].count / 3, 0);
    console.log(JSON.stringify({ short, KB: +(built.bytes / 1024).toFixed(1), points, triangles,
      textures: built.json.textures.length, originalTriangles, preservedTriangles, entrancePlane: leafFront,
      bounds: { min, max }, size: sizeCheck(row).line }));
  }
}
