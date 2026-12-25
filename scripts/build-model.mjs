// Writes public/model.glb and public/model-standard.glb from model/Farm.jsx. Run: npm run model
// Needs Chrome, because the wire and roof textures are drawn on a canvas. Set CHROME if it is not google-chrome-stable.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { OPTS } from '../src/plan.js';

const token = randomUUID(); // only the page this script opens may write files
const allowed = new Set(Object.values(OPTS).map(o => o.model));
let finish; const finished = new Promise((ok, no) => { finish = { ok, no }; });
const save = { name: 'save-model', configureServer(server) {
  server.middlewares.use('/__save/', (req, res) => { if (req.method !== 'POST' || req.headers['x-save-token'] !== token) { res.statusCode = 403; return res.end(); } const chunks = []; req.on('data', c => chunks.push(c)).on('end', () => {
    const name = req.url.slice(1), body = Buffer.concat(chunks); res.end();
    if (name === 'done') finish.ok(); else if (name === 'failed') finish.no(new Error(body.toString()));
    else if (allowed.has(name)) { writeFileSync(new URL('../public/' + name, import.meta.url), body); console.log(name, Math.round(body.length / 1024), 'KB'); }
  }); });
} };
const server = await createServer({ plugins: [save], server: { host: '127.0.0.1', port: 5199, hmr: false }, logLevel: 'error' });
await server.listen();
const profile = mkdtempSync(join(tmpdir(), 'chicken-model-'));
const chrome = spawn(process.env.CHROME ?? 'google-chrome-stable', ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--user-data-dir=${profile}`, `${server.resolvedUrls.local[0]}model/export.html#${token}`], { stdio: 'ignore' });
chrome.on('error', e => finish.no(e));
const timer = setTimeout(() => finish.no(new Error('export took longer than 60 s')), 60000);
try { await finished; } finally {
  clearTimeout(timer); const gone = new Promise(r => chrome.once('exit', r)); if (chrome.kill()) await gone;
  await server.close(); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
