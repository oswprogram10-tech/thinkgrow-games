import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const originalOnly = process.argv.includes('--original');
const detail = process.argv.includes('--detail');
// Keep the shared viewer untouched. Its 50 m far plane clips every tower at the prescribed 61.2 m distance.
const ordering = originalOnly ? 'const ordered=list;' : `const ordered=[];for(let i=0;i<list.length;i+=2)for(const view of [['앞',.55],['뒤',Math.PI+.7]])ordered.push({...list[i],views:[view]},{...list[i+1],views:[view]});`;
let html = readFileSync(`${scratch}/refine/ev.html`, 'utf8')
  .replace('4/3,.05,50)', '4/3,.05,220)')
  .replace("for(const p of list)for", `${ordering}for(const p of ordered)for`)
  .replace('cam.lookAt(0,p.ly||.36,0);', `cam.lookAt(0,p.ly||.36,0);cam.zoom=${detail ? '1' : "(p.label.includes('스카이트리')?.72:1)"};cam.updateProjectionMatrix();`);
if(detail)html=html.replace('el=(k=="위"?1.9:k=="낮"?0.25:0.62)','el=0.26');
const createServer = http.createServer;
http.createServer = function (listener) {
  return createServer.call(this, (req, res) => {
    if (req.url.split('?')[0] === '/ev.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } else listener(req, res);
  });
};

const names = ['에펠탑', 'N서울타워', '도쿄 스카이트리', '도쿄타워'];
const items = [];
for (let i = 1; i <= 4; i++) {
  const short = `landmark-twr-0${i}-v1`, camera = detail ? '@15.6@3.1' : '@61.2@14.4';
  items.push(`${names[i - 1]} 원본${camera}=orig-bld/${short}.glb`);
  if (!originalOnly) items.push(`${names[i - 1]} 개선${camera}=${refined}/ew3d-${short}.glb`);
}
process.argv = [process.execPath, `${scratch}/refine/ev.cjs`, `${scratch}/oc/runs/bld415/cmp.png`, ...items];
createRequire(import.meta.url)(`${scratch}/refine/ev.cjs`);
