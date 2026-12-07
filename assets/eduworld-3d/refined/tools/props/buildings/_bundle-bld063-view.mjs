// Preload for ev.cjs: fit the tall towers and extend its in-memory clipping distance.
// The shared viewer files on disk remain untouched.
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { syncBuiltinESMExports } from 'node:module';

const originalStream = fs.createReadStream;
fs.createReadStream = function (file, options) {
  if (String(file).endsWith('/ev.html')) {
    let html = fs.readFileSync(file, 'utf8').replace('32,4/3,.05,50)', '40,4/3,.05,160)');
    if (process.env.BLD063_STREET === '1') html = html.replace('k=="위"?1.9:k=="낮"?0.25:0.62', '0.25');
    if (process.env.BLD063_COMPARE === '1') {
      html = html.replace("cell.className='c';", "cell.className='c';cell.style.order=Math.floor(list.indexOf(p)/2)*4+(k==='뒤'?2:0)+list.indexOf(p)%2;");
    }
    return Readable.from([html]);
  }
  return originalStream.call(this, file, options);
};
syncBuiltinESMExports();
