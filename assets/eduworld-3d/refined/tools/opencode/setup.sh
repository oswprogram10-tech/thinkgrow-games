#!/bin/bash
# Sets up an OpenCode worker folder for refining eduworld-3d assets with an OpenAI-compatible coding API.
#   bash setup.sh [work folder, default /tmp/oc-work] [game repo] [app repo]
# The API key is NOT stored here: the cloud environment's network secret for api.xingchiapi.com injects it.
set -e
W=${1:-/tmp/oc-work}; HERE=$(cd "$(dirname "$0")" && pwd); GAME=${2:-$(cd "$HERE/../../../../.." && pwd)}; APP=${3:-/home/user/school-class-allinone-platform}
mkdir -p "$W/refine/src" "$W/refine/orig-bld" "$W/oc/runs"
cp "$HERE/ev.cjs" "$HERE/ev.html" "$HERE/SPEC.md" "$HERE/SPEC-buildings.md" "$W/refine/"
cp "$GAME/server-games/tg-eduworld-3d/public/vendor/three.min.js" "$W/refine/three.min.js"
cp "$GAME/server-games/tg-eduworld-3d/public/src/glb-loader.js" "$W/refine/src/glb-loader.js"
ln -sfn "$GAME/assets/eduworld-3d/refined/tools/node_modules" "$W/refine/node_modules" 2>/dev/null || true
(cd "$GAME/assets/eduworld-3d/refined/tools" && [ -d node_modules/sharp ] || npm install --no-audit --no-fund)
cp "$HERE/fam-runner.mjs" "$HERE/famsheet.mjs" "$HERE/template-family.md" "$HERE/template-props.md" "$HERE/template-buildings.md" "$HERE/opencode.json" "$W/oc/"
cd "$W/oc" && [ -x node_modules/opencode-ai/bin/opencode.exe ] || npm install opencode-ai@1.19.6 --no-audit --no-fund
# a gate in front of OpenCode: at most $(cat slots) running at once
REAL="$W/oc/node_modules/opencode-ai/bin/opencode.exe"; echo 5 > "$W/oc/slots"; rm -f "$W/oc/node_modules/.bin/opencode"
cat > "$W/oc/node_modules/.bin/opencode" <<GATE
#!/bin/bash
REAL=$REAL
count() { n=0; for p in /proc/[0-9]*; do [ "\$(readlink \$p/exe 2>/dev/null)" = "\$REAL" ] && n=\$((n+1)); done; echo \$n; }
exec 9>$W/oc/gate.lock
while true; do
  flock 9
  LIMIT=\$(cat $W/oc/slots 2>/dev/null || echo 5)
  if [ "\$(count)" -lt "\$LIMIT" ]; then exec 9>&-; exec "\$REAL" "\$@"; fi
  flock -u 9; w=\$((w+1)); [ \$((w % 4)) -eq 1 ] && echo "gate: waiting for a free slot" >&2; sleep 15
done
GATE
chmod +x "$W/oc/node_modules/.bin/opencode"
echo "ready: $W  (run: cd $W/oc && OC_WORK=$W node fam-runner.mjs <list.json> 5)"
