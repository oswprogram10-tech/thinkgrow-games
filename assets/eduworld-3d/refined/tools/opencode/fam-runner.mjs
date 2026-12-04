// node fam-runner.mjs <families.json> <slots>   (env: OC_WORK, GAME_REPO, APP_REPO, TEMPLATE=props for prop bundles)
// node fam-runner.mjs <families.json> <slots>: OpenCode workers over nature families, resumable (skips families whose result.json is ok)
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, appendFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
// OC_WORK: the work folder made by setup.sh (refine/ for the viewer and originals, oc/ for OpenCode, runs and logs)
const S = process.env.OC_WORK || '/tmp/oc-work', GAME = process.env.GAME_REPO || new URL('../../../../../', import.meta.url).pathname.replace(/\/$/, '');
const R = GAME + '/assets/eduworld-3d/refined', T = R + '/tools', APP = (process.env.APP_REPO || '/home/user/school-class-allinone-platform') + '/experiments/eduworld-3d-prototype/';
const fams = JSON.parse(readFileSync(process.argv[2], 'utf8')), slots = +process.argv[3] || 5, JOB_MAX = 120 * 60e3;
const log = (m) => { const l = new Date().toISOString().slice(11, 19) + ' ' + m; console.log(l); appendFileSync(S + '/oc/runner.log', l + '\n'); };
const { assetRow, buildingRow } = await import(T + '/build.mjs');
const BLD = process.env.TEMPLATE === 'buildings';
const glbInfo = (p) => { const b = readFileSync(p), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); let pts = 0; for (const m of j.meshes) for (const q of m.primitives) pts += j.accessors[q.attributes.POSITION].count; return { kb: Math.round(b.length / 1024), pts, tex: (j.textures || []).length }; };
function runOnce(prompt, dir, slug) {
  const env = { ...process.env, OPENCODE_CONFIG: S + '/oc/opencode.json', XDG_DATA_HOME: S + '/oc/data/' + slug, OPENCODE_DISABLE_CLAUDE_CODE: '1' };
  return new Promise((res) => {
    const p = spawn(S + '/oc/node_modules/.bin/opencode', ['run', '--model', 'xingchi/gpt-6.1-sol', prompt], { cwd: GAME, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let kill = null, last = Date.now(), started = false;
    const arm = () => { if (!kill) kill = setTimeout(() => { log(slug + ' timed out'); p.kill('SIGTERM'); }, JOB_MAX); };
    const on = (d) => { appendFileSync(dir + '/log.txt', d); last = Date.now(); if (!String(d).startsWith('gate:')) { started = true; arm(); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
    const idle = setInterval(() => { if (started && Date.now() - last > 10 * 60e3) { log(slug + ' stalled'); appendFileSync(dir + '/log.txt', '\nstalled: no output for 10 minutes\n'); p.kill('SIGTERM'); } }, 30e3);
    p.on('close', (c) => { clearTimeout(kill); clearInterval(idle); res(c); });
  });
}
async function job(fam, slot) {
  const dir = S + '/oc/runs/' + fam.slug; mkdirSync(dir, { recursive: true });
  const rows = fam.ids.map((id) => (BLD ? buildingRow(id) : assetRow(id)));
  writeFileSync(dir + '/list.tsv', rows.map((r) => [r.id, r.short, r.path, r.name, r.w, r.d, r.h, ...(BLD ? [JSON.stringify(r.entrance)] : [])].join('\t')).join('\n') + '\n');
  for (const r of rows) { const o = S + '/refine/orig-bld/' + r.short + '.glb'; if (!existsSync(o)) copyFileSync(APP + r.path, o); }
  const dist = fam.dist ?? Math.max(2.4, +(fam.h * 2.6).toFixed(1)), ly = fam.ly ?? +(fam.h * 0.5).toFixed(2), PROPS = process.env.TEMPLATE === 'props' || BLD;
  const sample = []; const seen = new Set(); for (const r of rows) { const sp = PROPS ? r.short : r.name.split('·')[0].trim(); if (!seen.has(sp)) { seen.add(sp); sample.push(r); } if (sample.length >= 6) break; }
  try { execFileSync('node', ['ev.cjs', dir + '/orig.png', ...sample.map((r) => `${PROPS ? r.name.replace(/[@=]/g, ' ') : r.name.split('·')[0].trim()}@${dist}@${ly}=orig-bld/${r.short}.glb`)], { cwd: S + '/refine', timeout: 240e3 }); } catch (e) { log(fam.slug + ' original render failed'); }
  const vars = { count: rows.length, sub: fam.sub, kind: fam.kind, dir, S, T, R, slug: fam.slug, pts: fam.pts, kb: fam.kb, dist, ly };
  const prompt = readFileSync(S + (BLD ? '/oc/template-buildings.md' : PROPS ? '/oc/template-props.md' : '/oc/template-family.md'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k]);
  writeFileSync(dir + '/task.md', prompt);
  log(`start ${fam.slug} ${fam.sub} x${rows.length} (slot ${slot})`); const t0 = Date.now();
  let code = await runOnce(prompt, dir, fam.slug);
  for (let tries = 1; tries <= 4 && code !== 0 && /upstream|stream was interrupted|response\.failed|rate_limit|stalled: no output/i.test(readFileSync(dir + '/log.txt', 'utf8').slice(-4000)); tries++) {
    const wait = /rate_limit/.test(readFileSync(dir + '/log.txt', 'utf8').slice(-4000)) ? 120e3 * tries : 10e3;
    log(fam.slug + ' upstream error, retrying (' + tries + ', wait ' + Math.round(wait / 1e3) + 's)');
    await new Promise((res) => setTimeout(res, wait));
    code = await runOnce(prompt + '\n\nNOTE: an earlier attempt stopped part-way (an API error). Continue from its files: finish the missing models, improve, rebuild all.\n', dir, fam.slug);
  }
  const per = []; let ok = 0;
  for (const r of rows) {
    let line = '', info = null, good = false;
    try { line = execFileSync('node', ['build.mjs', BLD ? '--building' : '--asset', r.id], { cwd: T, timeout: 300e3 }).toString().trim(); info = glbInfo(R + '/' + r.path.split('/').pop()); good = info.pts <= fam.pts && info.kb <= fam.kb && info.tex <= 6; } catch (e) { line = String(e.stdout || e.message).slice(0, 300); }
    per.push({ short: r.short, good, line, ...info }); if (good) ok++;
  }
  const result = { slug: fam.slug, sub: fam.sub, code, mins: Math.round((Date.now() - t0) / 60e3), ok: ok === rows.length && existsSync(dir + '/cmp.png'), built: ok, of: rows.length, per };
  writeFileSync(dir + '/result.json', JSON.stringify(result, null, 1));
  log(`done ${fam.slug} ok=${result.ok} ${ok}/${rows.length} ${result.mins}min exit=${code}`);
}
const todo = fams.filter((f) => { const r = S + '/oc/runs/' + f.slug + '/result.json'; return !(existsSync(r) && JSON.parse(readFileSync(r, 'utf8')).ok); });
log(`family runner: ${todo.length} families to do, ${slots} slots`);
let next = 0;
await Promise.all(Array.from({ length: slots }, async (_, slot) => {
  await new Promise((r) => setTimeout(r, slot * 20e3));
  while (next < todo.length) { const f = todo[next++]; try { await job(f, slot); } catch (e) { log(f.slug + ' failed: ' + e.message); } }
}));
log('family runner finished');
