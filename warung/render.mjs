// Render frames via raw Chrome DevTools Protocol over --remote-debugging-pipe.
// No npm deps at all. Chrome comes from the runner / CHROME env.
import fs from 'fs'; import path from 'path';
import { spawn, execSync } from 'child_process';
const [,, outdir, spec] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) {
  if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f++) frames.push(f); }
  else frames.push(+part);
}
let exe = process.env.CHROME;
if (!exe) for (const c of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
  try { exe = execSync(`which ${c}`).toString().trim(); break; } catch {}
}
if (!exe) { console.error('no chrome found'); process.exit(1); }
console.log('chrome', exe, 'frames', frames.length);
const chrome = spawn(exe, ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--remote-debugging-pipe', '--window-size=1080,1920', 'about:blank'],
  { stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'] });
chrome.stderr.on('data', d => process.stderr.write('[chrome] ' + d));
const write = chrome.stdio[3], read = chrome.stdio[4];
let buf = ''; let id = 0; const pending = new Map();
read.setEncoding('utf8');
read.on('data', chunk => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf('\0')) >= 0) {
    const raw = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!raw) continue;
    const m = JSON.parse(raw);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
    if (m.method === 'Runtime.exceptionThrown') console.log('ERR', m.params.exceptionDetails?.text);
  }
});
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, { res, rej });
  write.write(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
});
const { targetInfos } = await send('Target.getTargets');
let target = targetInfos.find(t => t.type === 'page');
if (!target) target = { targetId: (await send('Target.createTarget', { url: 'about:blank' })).targetId };
const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
const ssend = (method, params) => send(method, params, sessionId);
const evaluate = async expr => {
  const r = await ssend('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
  return r.result.value;
};
await ssend('Page.enable'); await ssend('Runtime.enable');
await ssend('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await ssend('Page.navigate', { url: 'file://' + path.resolve('warung/bundle.html') });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ready = false;
for (let i = 0; i < 400 && !ready; i++) {
  ready = await evaluate('!!(window.ready || window.err)').catch(() => false);
  if (!ready) await sleep(300);
}
if (!ready || await evaluate('!!window.err')) { console.error('page error / not ready'); chrome.kill(); process.exit(1); }
const t0 = Date.now();
for (const f of frames) {
  const d = await evaluate(`window.renderFrame(${f}); document.getElementById('c').toDataURL('image/jpeg',0.92)`);
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames ${((Date.now() - t0) / 1000).toFixed(1)}s`);
chrome.kill(); process.exit(0);
