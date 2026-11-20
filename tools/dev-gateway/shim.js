// The script the gateway injects into every game HTML page (`/__thinkgrow_gateway.js` and inline).
// Ported from cloud/server_game_gateway.js `shim` so a page sees the same thing here as in the app:
// absolute paths get the session prefix, credentials are dropped, window.ThinkgrowGame has the identity.
// With asset packs (`packs`, checked by approvedPacks) the game also gets window.ThinkgrowGame.assets
// (assets.js clientScript, as the app adds it); without packs the script is unchanged.
import { clientScript } from './assets.js';
import { libraryClientScript } from './library.js';

// With `kinds` (a teacher session of a game with permissions.content_sharing, checked by approvedKinds) the game
// also gets window.ThinkgrowGame.library (library.js, as the app adds it); without kinds the script is unchanged.
export function shimScript(prefix, context, packs = [], kinds = []) {
  return `(()=>{const p=${JSON.stringify(prefix)},o=location.origin;window.ThinkgrowGame=${JSON.stringify({ ...context, base_path: prefix }).replace(/</g, '\u003c')};
  function url(v){let s=String(v);if(s.startsWith(o+'/'))s=s.slice(o.length);if(s.startsWith('/')&&!s.startsWith('//')&&!s.startsWith(p+'/'))return p+s;return s;}
  const f=window.fetch;window.fetch=(v,i={})=>f(v instanceof Request?new Request(url(v.url),v):url(v),{...i,credentials:'omit'});
  const x=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u,...a){this.withCredentials=false;return x.call(this,m,url(u),...a);};
  const W=window.WebSocket;window.WebSocket=class extends W{constructor(u,...a){let s=String(u);if(s.startsWith('/'))s=o.replace(/^http/,'ws')+url(s);else if(s.startsWith(o.replace(/^http/,'ws')+'/'))s=o.replace(/^http/,'ws')+url(s.slice(o.replace(/^http/,'ws').length));super(s,...a);}};
  const E=window.EventSource;if(E)window.EventSource=class extends E{constructor(u,i={}){super(url(u),{...i,withCredentials:false});}};
  })();`+(packs.length?clientScript(packs):'')+(kinds.length?libraryClientScript(prefix,kinds):'');
}
