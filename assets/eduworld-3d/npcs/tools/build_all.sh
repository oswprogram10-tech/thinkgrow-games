#!/bin/bash
# Rebuilds every person in ../roster.json: Ara 3D Gen exports the character file, npc_build.mjs fits it to the game.
#   (cd assets/eduworld-3d/npcs/tools && npm install) && bash assets/eduworld-3d/npcs/tools/build_all.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); NPCS=$(dirname "$HERE"); OUT=$(mktemp -d)
node -e "const r=require('$NPCS/roster.json');for(const p of r.people)console.log([p.id,p.character,p.file,...p.build].join(' '))" | while read -r id character file rest; do
  npx -y ara3d@0.20.0 export --params "$NPCS/$character" --detail low --animations idle,talk_gestures,wave --out "$OUT"
  node "$HERE/npc_build.mjs" "$OUT/$id.glb" "$NPCS/$file" $rest
done
