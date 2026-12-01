// Writes the game's list of people made to move (server-games/tg-eduworld-3d/public/src/assets.js, between the
// "npc-list" markers) from ../roster.json and the built files: id, Korean name, field, height in metres (the
// highest point of the model at rest), file, and the library roles each one stands for in the room editor.
//   node assets/eduworld-3d/npcs/tools/npc_list.mjs          (writes)
//   node assets/eduworld-3d/npcs/tools/npc_list.mjs --check  (exit 1 when assets.js is not what it would write)
// No dependencies: the height comes from the POSITION accessors' max (glTF requires it).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const NPCS = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = join(NPCS, '..', '..', '..', 'server-games', 'tg-eduworld-3d', 'public', 'src', 'assets.js');
const BEGIN = '  // npc-list:begin (made by assets/eduworld-3d/npcs/tools/npc_list.mjs from roster.json; do not edit by hand)\n';
const END = '  // npc-list:end\n';

export function height(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error('not a GLB: ' + file);
  const length = buffer.readUInt32LE(12), json = JSON.parse(buffer.subarray(20, 20 + length).toString('utf8'));
  let top = 0;
  for (const mesh of json.meshes || []) for (const p of mesh.primitives || []) {
    const a = json.accessors[p.attributes.POSITION];
    if (a && Array.isArray(a.max)) top = Math.max(top, a.max[1]);
  }
  return Math.round(top * 100) / 100;
}

export function block() {
  const roster = JSON.parse(readFileSync(join(NPCS, 'roster.json'), 'utf8'));
  const rows = roster.people.map((p) => JSON.stringify([p.id, p.name, p.field, height(join(NPCS, p.file)), p.file, p.roles]));
  return BEGIN + '  const npcs = [\n' + rows.map((r) => '    ' + r).join(',\n') + '\n  ];\n' + END;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(ASSETS, 'utf8'), a = source.indexOf(BEGIN), b = source.indexOf(END);
  if (a < 0 || b < a) throw Error('npc-list markers not found in ' + ASSETS);
  const next = source.slice(0, a) + block() + source.slice(b + END.length);
  if (process.argv.includes('--check')) {
    if (next !== source) { console.log('assets.js의 인물 목록이 roster.json과 다릅니다. npc_list.mjs를 실행하세요.'); process.exit(1); }
    console.log('인물 목록이 roster.json과 같습니다.');
  } else { writeFileSync(ASSETS, next); console.log('인물 ' + JSON.parse(readFileSync(join(NPCS, 'roster.json'), 'utf8')).people.length + '명을 썼습니다.'); }
}
