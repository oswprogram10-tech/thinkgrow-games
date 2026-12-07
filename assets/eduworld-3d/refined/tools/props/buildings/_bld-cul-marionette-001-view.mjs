// Supplemental full-height comparison in the game's renderer and lighting.
// The prescribed view-b.cjs comparison is also rendered separately as cmp.png.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const base = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${base}/refine`;
const require = createRequire(`${viewer}/view-b.cjs`);
const { chromium } = require('playwright');
const files = new Map();
const list = [
  ['원본', `${viewer}/orig-bld/bld-cul-marionette-001.glb`],
  ['개선', new URL('../../../ew3d-bld-cul-marionette-001-v1.glb', import.meta.url)],
].map(([label, path]) => {
  const bytes = readFileSync(path), hash = createHash('sha256').update(bytes).digest('hex');
  files.set(`/f/${hash}`, bytes);
  return { label, hash };
});
const pageHtml = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;background:#e6e5d9;font:16px sans-serif;color:#34424a}
  #grid{display:grid;grid-template-columns:600px 600px}
  .cell{text-align:center;padding-bottom:14px}.cell canvas{display:block;width:600px;height:550px}
</style><div id="grid"></div><script src="/three.min.js"></script>
<script>window.ThinkgrowGame={assets:{load:({hash})=>fetch('/f/'+hash).then(r=>r.arrayBuffer())}};</script>
<script src="/src/glb-loader.js"></script><script>
window.draw=async(list)=>{
  for(const item of list) for(const [side,angle] of [['앞',.55],['뒤',Math.PI+.7]]){
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1100;
    const r=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});r.outputEncoding=THREE.sRGBEncoding;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0xe6e5d9);
    scene.add(new THREE.HemisphereLight(0xfff8e9,0x9eaa9a,.8));
    const sun=new THREE.DirectionalLight(0xffffff,.45);sun.position.set(-4,9,5);scene.add(sun);
    const floor=new THREE.Mesh(new THREE.BoxGeometry(14,.02,14),new THREE.MeshStandardMaterial({color:0xd7c5a2}));
    floor.position.y=-.01;scene.add(floor);
    const model=await EduGLBLoader.loadHash(item.hash);
    for(const part of model.meshes){const mesh=new THREE.Mesh(part.geometry,part.material);mesh.matrix.copy(part.matrixWorld);mesh.matrixAutoUpdate=false;scene.add(mesh);}
    const distance=14.3,cam=new THREE.PerspectiveCamera(32,12/11,.05,50);
    cam.position.set(Math.sin(angle)*distance,distance*.62,Math.cos(angle)*distance);cam.lookAt(0,2.65,0);
    r.render(scene,cam);
    const cell=document.createElement('div');cell.className='cell';
    const image=new Image();image.src=canvas.toDataURL();image.style='display:block;width:600px;height:550px';
    cell.append(image,document.createTextNode(item.label+' · '+side));document.querySelector('#grid').append(cell);
    r.dispose();r.forceContextLoss?.();
  }
  await Promise.all([...document.images].map(i=>i.decode()));
};</script>`;

const server = http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (files.has(path)) return res.end(files.get(path));
  if (path === '/') { res.setHeader('Content-Type', 'text/html'); return res.end(pageHtml); }
  if (path === '/three.min.js' || path === '/src/glb-loader.js') {
    res.setHeader('Content-Type', 'text/javascript'); return res.end(readFileSync(viewer + path));
  }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1170 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(items => window.draw(items), list);
  const out = `${base}/oc/runs/bld-cul-marionette-001/full.png`;
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  await browser?.close();
  server.close();
}
