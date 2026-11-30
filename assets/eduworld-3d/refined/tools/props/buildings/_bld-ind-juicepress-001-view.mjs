// Use the supplied game's viewer without changing any of its shared files.
// Its optional per-item distance fits the full 5.88 m sign into each frame.
import http from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';

const root='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require=createRequire(path.join(root,'view-b.cjs'));
const {chromium}=require('playwright');
const [out,...args]=process.argv.slice(2),files=new Map(),list=[];
if(!out||!args.length) throw Error('Usage: view.mjs output.png label=model.glb ...');
for(const item of args) {
  const at=item.indexOf('='),label=item.slice(0,at),file=item.slice(at+1);
  const bytes=readFileSync(file),name=createHash('sha256').update(bytes).digest('hex');
  files.set(name,bytes);list.push({label,name,dist:14});
}
const server=http.createServer((req,res)=>{
  const url=decodeURIComponent(req.url.split('?')[0]);
  if(url.startsWith('/f/')) {
    const bytes=files.get(url.slice(3));res.writeHead(bytes?200:404);res.end(bytes);return;
  }
  const file=path.join(root,url.replace(/^\/+/,''));
  if(!file.startsWith(root+path.sep)||!existsSync(file)||!statSync(file).isFile()) {res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html':'text/javascript'});
  res.end(readFileSync(file));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:960,height:400*list.length},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items=>window.draw(items),list);
  if(errors.length) throw Error(errors.join('\n'));
  await page.screenshot({path:out,fullPage:true});
  console.log(`Rendered ${list.length} models, front and rear, at 14 m: ${out}`);
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
