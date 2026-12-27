// 진짜 소리 엔진으로 자동 싸움을 녹음함. 화면 없는 Edge와 ffmpeg 필요
//   node game/tools/record.mjs 저장할폴더 장면[:초][:소리 단계],...   예) out wave4:45:off,wave4:45:on
//   장면은 tests/_rec.js 의 CASE. 단계 뒤에 :warn 예고만, :rest 예고를 뺀 나머지, :music 음악만 남김. 소리 단계는 주소의 ?sound= 와 같고 쉼표 대신 + 로 이음. 결과는 32비트 wav
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { serve } from './serve.mjs';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(f => fs.existsSync(f));
const [dir, what] = process.argv.slice(2), jobs = what.split(',').map(s => { const [c, sec = 20, sound = 'on', solo = ''] = s.split(':'); return { c, sec: +sec, sound, solo, key: `${c}-${sound}${solo && '-' + solo}` }; }), wait = new Map(); fs.mkdirSync(dir, { recursive: true });
const wav = b => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + b.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(384000, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(b.length, 40); return Buffer.concat([h, b]); };
const server = await serve(0, (url, body) => { const [, kind, id] = url.split('/'), key = decodeURIComponent(id); if (kind === 'png') fs.writeFileSync(path.join(dir, key + '.wav'), wav(body)); else { const [k] = wait.keys(); (wait.get(key) || wait.get(k))?.(JSON.parse(body)); } }), port = server.address().port;
const run = j => new Promise(ok => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'crestless-rec-')), file = path.join(dir, j.key + '.wav'); fs.rmSync(file, { force: true });
  const child = spawn(EDGE, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', '--user-data-dir=' + home, `http://127.0.0.1:${port}/index.html?scene=main&test=_rec&rec=${j.sec}&case=${j.c}&key=${encodeURIComponent(j.key)}&solo=${j.solo}&sound=${encodeURIComponent(j.sound.replaceAll('+', ','))}`], { stdio: 'ignore' });
  const began = Date.now(); let over = false; const end = r => { if (over) return; over = true; clearInterval(look); clearTimeout(late); child.once('exit', () => setTimeout(() => { try { fs.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} ok(); }, 100)); child.kill(); console.log(j.key, r, ((Date.now() - began) / 1000).toFixed(1) + '초'); };
  ends.add(() => end('실패(다른 장면의 실패일 수 있음)')); const look = setInterval(() => { if (fs.existsSync(file) && fs.statSync(file).size >= 44 + j.sec * 384000) end('녹음함'); }, 300), late = setTimeout(() => end('시간 초과 ' + (said.get(j.key) || '')), 150e3);
});
const said = new Map(); function fail() { for (const f of ends) f(); } const ends = new Set(); wait.set('_rec', r => { if (r.bad.length) { console.log('  ✗ ' + r.bad.join(' ')); process.exitCode = 1; fail(); } for (const l of r.log) console.log('    ' + l); });
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await run(jobs.shift()); })); server.closeAllConnections(); server.close();
