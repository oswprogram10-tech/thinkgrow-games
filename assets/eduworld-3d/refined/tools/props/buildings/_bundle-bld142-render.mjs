// Same game renderer and cameras as ev.cjs, arranged original/refined in columns.
// Each building gets a front row and a back row. Only this bundle's cmp.png is written.
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join, basename } from 'node:path';

const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refine=join(scratch,'refine'), run=join(scratch,'oc/runs/bld142');
const output='/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const require=createRequire(join(refine,'ev.cjs'));
const {chromium}=require('playwright');
const rows=readFileSync(join(run,'list.tsv'),'utf8').trim().split('\n').map(l=>l.split('\t'));
const files=new Map(),list=[];
for(const [,short,path,name] of rows) for(const view of [['앞',.55],['뒤',Math.PI+.7]]) {
  for(const [label,file] of [['원본',join(refine,'orig-bld',short+'.glb')],['개선',join(output,basename(path))]]) {
    const body=readFileSync(file),hash=createHash('sha256').update(body).digest('hex');
    files.set(hash,body);
    list.push({label:name+' · '+label,name:hash,dist:16.5,ly:2.14,views:[view]});
  }
}
const server=createServer((req,res)=>{
  const u=decodeURIComponent(req.url.split('?')[0]);
  if(u.startsWith('/f/')) { const b=files.get(u.slice(3));res.writeHead(b?200:404);res.end(b);return; }
  const file=join(refine,u.replace(/^\/+/,''));
  if(!existsSync(file)||statSync(file).isDirectory()) {res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html':'text/javascript'});
  createReadStream(file).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage({viewport:{width:960,height:380*Math.ceil(list.length/2)}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(models=>window.draw(models),list);
  if(errors.length) throw Error(errors.join('\n'));
  await page.screenshot({path:join(run,'cmp.png'),fullPage:true});
  console.log(`Rendered ${rows.length} final original/refined pairs, front and back: ${join(run,'cmp.png')}`);
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
