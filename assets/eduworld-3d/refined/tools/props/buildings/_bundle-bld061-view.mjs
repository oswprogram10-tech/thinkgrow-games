// Preload for the supplied viewer: these 34 m landmarks need a farther clipping plane.
// Only the HTML response in this process changes; the shared viewer stays untouched.
import fs from 'node:fs';
import { Readable } from 'node:stream';

const stream = fs.createReadStream;
fs.createReadStream = function (file, ...args) {
  if (String(file).endsWith('/ev.html')) {
    return Readable.from([fs.readFileSync(file, 'utf8').replace(
      'PerspectiveCamera(32,4/3,.05,50)', 'PerspectiveCamera(32,4/3,.05,200)',
    )]);
  }
  return stream.call(this, file, ...args);
};
