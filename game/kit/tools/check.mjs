// 브라우저 검사 돌리기: 화면 없는 Edge를 여러 개 띄워 검사 화면을 동시에 돌리고 결과를 모음
//   await check({ root, names: ['a', 'b'], urlOf: name => '/index.html?test=' + name, out: 'tests/out' });
// 검사 화면은 끝나면 /done/이름 으로 { bad: [실패], log: [적을 것] } 을 POST 하고, 답으로 온 다음 주소로 옮겨 감. 그림은 /png/이름
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { EDGE } from './edge.mjs';
import { serve } from './serve.mjs';

// limit 검사 하나의 시간(ms), atOnce 함께 띄울 수, gpu 그래픽 장치를 쓸지, before 먼저 돌린 것의 결과 [{ name, took, bad, log }]
export async function check({ root, names, urlOf, out, limit = 90e3, atOnce = 5, gpu = false, missing = () => null, before = [] }) {
  /* 오래 걸린 검사부터 돌려야 끝에 하나만 남아 기다리는 일이 없음. 지난번에 걸린 시간을 적어 둠 */
  const TIMES = path.join(out, 'times.json'), times = (() => { try { return JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch { return {}; } })();
  const left = [...names].sort((a, b) => (times[b] ?? 99) - (times[a] ?? 99)), results = [], start = Date.now();
  const wait = new Map(), server = await serve(root, 0, (url, body) => { const [, what, id] = url.split('/'), w = wait.get(decodeURIComponent(id)); return w && (what === 'png' ? w.png(body) : w.done(JSON.parse(body))); });
  function report(r) {
    results.push(r); if (!r.bad.length) times[r.name] = r.took;
    console.log(`${r.bad.length ? '실패' : '통과'} ${r.name} (${r.took.toFixed(1)}초)`); for (const l of r.bad) console.log('  ✗ ' + l); for (const l of r.log) console.log('    ' + l);
  }
  before.forEach(report);
  const next = () => { while (left.length) { const name = left.shift(), no = missing(name); if (!no) return name; report({ name, took: 0, bad: [no], log: [] }); } };
  /* 브라우저 하나를 띄워 검사를 이어서 돌림. 검사가 끝나면 다음 검사의 주소를 돌려주어 화면을 처음부터 다시 엶. 시간을 넘기면 브라우저를 닫음 */
  const browser = first => new Promise(ok => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-'));
    const child = spawn(EDGE, ['--headless=new', ...(gpu ? [] : ['--disable-gpu']), '--mute-audio', '--no-first-run', '--user-data-dir=' + dir, `http://127.0.0.1:${server.port}${urlOf(first)}`], { stdio: 'ignore' });
    child.once('exit', () => setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} ok(); }, 100));
    const begin = name => {
      const began = Date.now(), end = r => { clearTimeout(timer); wait.delete(name); report({ name, took: (Date.now() - began) / 1000, ...r }); };
      const timer = setTimeout(() => { end({ bad: ['시간 초과'], log: [] }); child.kill(); }, limit);
      wait.set(name, {
        done(r) { end(r); const n = next(); if (!n) { child.kill(); return; } begin(n); return urlOf(n); },
        png(b) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name.replace('shot:', '') + '.png'), b); },
      });
    };
    begin(first);
  });
  await Promise.all(Array.from({ length: atOnce }, async () => { for (let n; (n = next());) await browser(n); }));
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(TIMES, JSON.stringify(times)); server.stop();
  const bad = results.filter(r => r.bad.length).length;
  console.log(`\n${results.length}개 중 ${results.length - bad}개 통과, ${((Date.now() - start) / 1000).toFixed(1)}초`);
  return bad;
}
