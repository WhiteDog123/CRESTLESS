// 화면 없는 Edge 하나를 띄우고 다루는 작은 창구. 게임을 모름
//   const e = await openEdge(); await e.go(url); await e.run('1 + 1'); e.errors; await e.close();
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

export const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

export async function openEdge({ gpu = true, size = [1500, 1000], early = '' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-'));
  const child = spawn(EDGE, ['--headless=new', '--no-first-run', '--mute-audio', ...(gpu ? [] : ['--disable-gpu']), '--remote-debugging-port=0', '--user-data-dir=' + dir, `--window-size=${size}`, 'about:blank'], { stdio: 'ignore' });
  let page; for (let i = 0; i < 100 && !page; i++) { await sleep(100); try { page = (await (await fetch(`http://127.0.0.1:${fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]}/json`)).json()).find(p => p.type === 'page'); } catch {} }
  const kill = () => { if (child.exitCode === null) spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)]); };
  if (!page) { kill(); throw new Error('Edge를 열지 못했습니다'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), wait = new Map(), errors = []; let id = 0; await new Promise(ok => { ws.onopen = ok; });
  const send = (method, params = {}) => new Promise(ok => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
  ws.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; errors.push(`${d.exception?.description || d.text} (${(d.url || '').split('/').slice(3).join('/')}:${d.lineNumber + 1})`); }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url)) errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
  };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); if (early) await send('Page.addScriptToEvaluateOnNewDocument', { source: early });
  const run = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
  return {
    errors, send, run,
    async go(url) { errors.length = 0; await send('Page.navigate', { url }); },
    /* 식이 참이 될 때까지. 오류가 나거나 시간이 지나면 멈춤 */
    async until(expression, ms = 10000) { for (const end = Date.now() + ms; Date.now() < end;) { const v = await run(expression); if (v) return v; if (errors.length) return null; await sleep(30); } return null; },
    async shot(clip) { const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { scale: 1, ...clip } } : {}) }); return Buffer.from(r.result.data, 'base64'); },
    async close() { try { send('Browser.close'); } catch {} await sleep(500); kill(); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} },
  };
}
