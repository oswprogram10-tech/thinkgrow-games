// Preload for the supplied viewer: fit the complete 34 m spires and compare each pair.
// Only this process's HTML response changes; the shared viewer stays untouched.
import fs from 'node:fs';
import { Readable } from 'node:stream';

const stream = fs.createReadStream;
fs.createReadStream = function (file, ...args) {
  if (String(file).endsWith('/ev.html')) {
    let html = fs.readFileSync(file, 'utf8').replace(
      'PerspectiveCamera(32,4/3,.05,50)', 'PerspectiveCamera(40,4/3,.05,200)',
    );
    // Paired arguments become original/refined front, then original/refined back.
    html = html.replace(
      "for(const p of list)for(const [k,ang] of (p.views||[['앞',0.55],['뒤',Math.PI+0.7]])){",
      "const tasks=[];for(let i=0;i<list.length;i+=2){for(const [k,ang] of (list[i].views||[['앞',0.55],['뒤',Math.PI+0.7]])){for(const p of list.slice(i,i+2))tasks.push({p,k,ang});}}for(const {p,k,ang} of tasks){",
    );
    return Readable.from([html]);
  }
  return stream.call(this, file, ...args);
};
