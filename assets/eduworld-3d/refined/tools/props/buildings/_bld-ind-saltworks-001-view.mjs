// Supplemental whole-height / close inspection; the prescribed comparison
// viewer clips the very top of both the original and the refined roof signs.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(`${root}/view-b.cjs`);
const { chromium } = require('playwright');
const model = new URL('../../../ew3d-bld-ind-saltworks-001-v1.glb', import.meta.url);
const html = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;background:#e6e5d9;font:17px sans-serif;color:#46545a}
  #views{display:grid;grid-template-columns:640px 640px}section{text-align:center;height:652px}
  canvas{display:block;width:640px;height:620px}</style><div id="views"></div>
  <script src="/three.min.js"></script><script>
  window.ThinkgrowGame={assets:{load:()=>fetch('/model.glb').then(r=>r.arrayBuffer())}};
  </script><script src="/src/glb-loader.js"></script><script>
  window.draw=async()=>{
    const T=THREE, model=await EduGLBLoader.loadHash('0'.repeat(64));
    const views=[
      {label:'Whole front: centred door, original roof silhouette',eye:[8,7,12],at:[0,2.8,0],fov:32},
      {label:'Whole rear: clear service door, bench and utilities',eye:[-8,7,-12],at:[0,2.8,0],fov:32},
      {label:'Roof detail: supported salt heap and perforated shaker',eye:[3.1,7,6.1],at:[-.55,4.85,-.15],fov:30},
      {label:'Street detail: shop display, entrance and crystallising pans',eye:[5,4,8],at:[0,1.65,.5],fov:30}
    ];
    for(const v of views){
      const section=document.createElement('section'),c=document.createElement('canvas');
      c.width=960;c.height=930;section.append(c,document.createTextNode(v.label));document.querySelector('#views').append(section);
      const r=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.outputEncoding=T.sRGBEncoding;
      const s=new T.Scene();s.background=new T.Color(0xe6e5d9);
      s.add(new T.HemisphereLight(0xfff8e9,0x9eaa9a,.8));
      const sun=new T.DirectionalLight(0xffffff,.45);sun.position.set(-4,9,5);s.add(sun);
      const floor=new T.Mesh(new T.BoxGeometry(20,.02,20),new T.MeshStandardMaterial({color:0xd7c5a2}));floor.position.y=-.01;s.add(floor);
      for(const p of model.meshes){const m=new T.Mesh(p.geometry,p.material);m.matrix.copy(p.matrixWorld);m.matrixAutoUpdate=false;s.add(m);}
      const camera=new T.PerspectiveCamera(v.fov,960/930,.05,70);camera.position.set(...v.eye);camera.lookAt(...v.at);r.render(s,camera);
    }
  };</script>`;
const files = new Map([['/three.min.js', `${root}/three.min.js`], ['/src/glb-loader.js', `${root}/src/glb-loader.js`], ['/model.glb', model]]);
const server = createServer(async (req, res) => {
  try {
    if (req.url === '/') { res.setHeader('Content-Type', 'text/html'); res.end(html); return; }
    const path = files.get(req.url);
    if (!path) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'model/gltf-binary');
    res.end(await readFile(path));
  } catch (error) { res.writeHead(500); res.end(String(error)); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1304 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(() => window.draw());
  if (errors.length) throw new Error(errors.join('\n'));
  await page.screenshot({ path: process.argv[2], fullPage: true });
  console.log('Whole-height and close inspection rendered.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
