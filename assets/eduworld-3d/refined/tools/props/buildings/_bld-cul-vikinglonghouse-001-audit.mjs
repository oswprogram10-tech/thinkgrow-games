import fs from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const data = fs.readFileSync(path);
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const vertices = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const p of primitives) {
    const a = json.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) {
      bounds.min[i] = Math.min(bounds.min[i], a.min[i]);
      bounds.max[i] = Math.max(bounds.max[i], a.max[i]);
    }
  }
  const binStart = 28 + data.readUInt32LE(12);
  const images = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView];
    const imageBytes = data.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
    const info = await sharp(imageBytes).metadata();
    images.push({ width: info.width, height: info.height, bytes: view.byteLength });
  }
  const report = { path, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points: vertices, textures: (json.textures || []).length, bounds, size: bounds.max.map((n, i) => +(n - bounds.min[i]).toFixed(4)), images };
  console.log(JSON.stringify(report, null, 2));
  if (vertices > 10000 || data.length > 450 * 1024 || (json.textures || []).length > 6) process.exitCode = 1;
}
