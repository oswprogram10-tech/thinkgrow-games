// node view.cjs <out.png> <label=file.glb>... : each model from the front and back, drawn by the game's loader
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const dir=__dirname,[out,...items]=process.argv.slice(2),files=new Map(),list=[];
items.forEach((it)=>{const [label,file]=it.split('='),body=fs.readFileSync(path.resolve(file)),h=require('crypto').createHash('sha256').update(body).digest('hex');files.set(h,body);list.push({label:label.split('@')[0],name:h,dist:+(label.split('@')[1]||2.1),ly:+(label.split('@')[2]||.36),views:process.env.VIEWS?JSON.parse(process.env.VIEWS):undefined});});
const server=http.createServer((req,res)=>{const u=decodeURIComponent(req.url.split('?')[0]);
 if(u.startsWith('/f/')){const b=files.get(u.slice(3));res.writeHead(b?200:404);return res.end(b);}
 const f=path.join(dir,u.replace(/^\/+/,''));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':'text/javascript'});fs.createReadStream(f).pipe(res);}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:380*Math.ceil(list.length*(process.env.VIEWS?JSON.parse(process.env.VIEWS).length:2)/2)}});p.on('pageerror',e=>console.log('pageerror',e.message));
 await p.goto(`http://127.0.0.1:${server.address().port}/ev.html`);await p.evaluate(l=>window.draw(l),list);
 await p.screenshot({path:out,fullPage:true});await b.close();server.close();});
