// Runs one server game as the gateway's child process, the way the container does:
// the packaged zip is unpacked into a temp folder and started with `node server.js`
// on a free 127.0.0.1 port. The environment is only what the contract names
// (PORT, NODE_ENV, THINKGROW_RUNTIME_ISOLATION) so a game cannot lean on anything else.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildServerPackage } from '../lib/server-build.js';
import { readZip } from '../lib/zip.js';

function freePort(host) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, host, () => { const { port } = probe.address(); probe.close(() => resolve(port)); });
  });
}

function healthy(host, port) {
  return new Promise((resolve) => {
    const req = request({ host, port, path: '/api/health', method: 'GET', agent: false, timeout: 1000 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

/** True when the game's package.json lists dependencies (dev dependencies are not installed in the real build). */
function declaresDependencies(dir) {
  try {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    return Object.keys(pkg.dependencies || {}).length > 0;
  } catch { return false; }
}

export class GameRunner {
  /** @param {{gameId: string, dir: string, host?: string, onLog?: (line: string) => void}} options */
  constructor({ gameId, dir, host = '127.0.0.1', onLog = () => {} }) {
    this.gameId = gameId;
    this.dir = dir;
    this.host = host;
    this.onLog = onLog;
    this.status = 'stopped'; // stopped | starting | running | killed (by the button) | crashed | error (build failed)
    this.port = null;
    this.pid = null;
    this.child = null;
    this.workDir = null;
    this.manifest = null;
    this.errors = [];
    this.starts = 0;
    this.log = [];
    this.starting = null;
  }

  /** Build the package (also tells what the game declares). Cheap enough to do on every launcher load. */
  describe() {
    const built = buildServerPackage(this.dir);
    this.manifest = built.manifest ?? this.manifest;
    this.errors = built.ok ? [] : built.errors;
    this.warnings = built.warnings;
    return built;
  }

  /** Start the game server (no-op when running). A killed game only comes back through start() on purpose. */
  start() {
    if (this.status === 'running') return Promise.resolve();
    if (!this.starting) {
      this.starting = this.#start().finally(() => { this.starting = null; });
    }
    return this.starting;
  }

  async #start() {
    this.status = 'starting';
    const built = this.describe();
    if (!built.ok) { this.status = 'error'; throw new Error(`게임 패키지를 만들 수 없습니다:\n${built.errors.join('\n')}`); }
    if (this.workDir) rmSync(this.workDir, { recursive: true, force: true });
    this.workDir = mkdtempSync(join(tmpdir(), `tg-dev-gateway-${this.gameId.replace(/[^a-z0-9_-]/gi, '_')}-`));
    for (const entry of readZip(built.zip)) {
      if (entry.isDir) continue;
      const target = join(this.workDir, ...entry.path.split('/'));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, entry.data);
    }
    // The temp folder has no node_modules (the real build runs `npm ci --ignore-scripts --omit=dev` into the image).
    // Locally the game folder's own node_modules stands in for it, through NODE_PATH (local only, not part of the contract).
    const modules = join(this.dir, 'node_modules');
    const hasModules = existsSync(modules);
    if (!hasModules && declaresDependencies(this.dir)) {
      this.status = 'error';
      throw new Error(`이 게임은 의존 모듈이 있습니다. 먼저 ${this.dir} 에서 "npm ci --ignore-scripts"로 설치한 뒤 다시 켜세요.`);
    }
    this.port = await freePort(this.host);
    const env = { PORT: String(this.port), NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1' };
    if (hasModules) env.NODE_PATH = modules;
    if (process.platform === 'win32' && process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot; // Windows needs it to start any program
    const child = spawn(process.execPath, ['server.js'], { cwd: this.workDir, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    this.child = child;
    this.pid = child.pid;
    this.starts += 1;
    const keep = (chunk) => {
      for (const line of chunk.toString('utf8').split(/\r?\n/)) {
        if (!line) continue;
        this.log.push(line);
        if (this.log.length > 200) this.log.shift();
        this.onLog(`[${this.gameId}] ${line}`);
      }
    };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    let exited = false;
    child.on('exit', () => {
      exited = true;
      if (this.child === child) {
        this.child = null;
        this.pid = null;
        if (this.status === 'running' || this.status === 'starting') this.status = 'crashed';
      }
    });
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (exited) { this.status = 'crashed'; throw new Error(`게임 서버가 바로 끝났습니다:\n${this.log.slice(-10).join('\n')}`); }
      if (await healthy(this.host, this.port)) { this.status = 'running'; return; }
      await new Promise((r) => setTimeout(r, 50));
    }
    this.kill('crashed');
    throw new Error('게임 서버가 15초 안에 /api/health에 답하지 않았습니다.');
  }

  /** Kill the process at once (no goodbye), as the "kill" button does. */
  kill(statusAfter = 'killed') {
    const child = this.child;
    this.status = statusAfter;
    if (!child) return Promise.resolve();
    this.child = null;
    this.pid = null;
    return new Promise((resolve) => {
      child.once('exit', () => resolve());
      if (child.exitCode !== null || child.signalCode !== null) resolve();
      else child.kill('SIGKILL');
    });
  }

  /** Kill and remove the temp folder. */
  async dispose() {
    await this.kill('stopped');
    if (this.workDir) rmSync(this.workDir, { recursive: true, force: true });
    this.workDir = null;
  }

  get origin() { return this.port ? `http://${this.host}:${this.port}` : null; }
}
