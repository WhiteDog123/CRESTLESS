// 움짤 찍기(node 쪽). 화면 없는 브라우저로 게임을 열어 볼 만한 구간을 고르고, gif, mp4, webm, 첫 장면으로 묶음. ffmpeg 필요
//   const best = await pick({ root, url: '/index.html?…', seeds: [1, 2, 3] });          점수가 높은 차례
//   await take({ root, url, seed, at, out: '폴더/이름' });                                이름.gif .mp4 .webm .png
//   await take({ root, url, seed, at, sheet: '이름.png' });                              스무 장을 한 장에 모은 그림만
// url 의 화면은 window.CLIP 에 Clip(../clip.js) 을 담아 두어야 함. 소리는 담지 않음
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { openEdge } from './edge.mjs';
import { serve } from './serve.mjs';

const ffmpeg = a => new Promise((ok, no) => { const p = spawn('ffmpeg', ['-y', '-v', 'error', ...a], { stdio: ['ignore', 'ignore', 'pipe'] }); let said = ''; p.stderr.on('data', d => { said += d; }); p.on('error', () => no(new Error('ffmpeg 를 찾지 못했습니다'))); p.on('close', c => c ? no(new Error(said)) : ok()); });
/* 화면에서 식을 돌리고 답을 받음. 화면의 오류는 그대로 던짐 */
async function ask(edge, port, url, code) {
  await edge.go(`http://127.0.0.1:${port}${url}`); if (!await edge.until('!!window.CLIP', 20000)) throw new Error('window.CLIP 이 없습니다. ' + edge.errors.join('\n'));
  const r = await edge.run(`(async () => { try { return { ok: await (${code}) }; } catch (e) { return { bad: String(e.stack || e) }; } })()`); if (!r || r.bad) throw new Error(r?.bad || '화면이 답하지 않음 ' + edge.errors.join('\n')); return r.ok;
}
/* 씨앗마다 화면을 새로 열어, 앞의 싸움이 남긴 것이 섞이지 않게 함 */
export async function pick({ root, url, seeds, secs = 20, long = 5, atOnce = 5 }) {
  const server = await serve(root, 0, () => {}), left = [...seeds], got = [];
  try { await Promise.all(Array.from({ length: Math.min(atOnce, left.length) }, async () => { const edge = await openEdge({ gpu: false }); try { while (left.length) got.push(await ask(edge, server.port, url, `CLIP.pick(${left.shift()}, ${JSON.stringify({ secs, long })})`)); } finally { await edge.close(); } })); } finally { server.stop(); }
  return got.filter(Boolean).sort((a, b) => b.score - a.score);
}
// video 와 gif 는 너비와 1초의 장 수. colors 를 줄이면 gif 가 가벼워짐
export async function take({ root, url, seed, at, long = 5, out, sheet, size = [1400, 900], video = { width: 680 }, gif = { width: 600, fps: 15, colors: 160 } }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-')), server = await serve(root, 0, (name, body) => { fs.writeFileSync(path.join(dir, path.basename(name)), body); }); let edge;
  try {
    edge = await openEdge({ gpu: false, size });
    const r = await ask(edge, server.port, url, `CLIP.take({ seed: ${seed}, at: ${at}, long: ${long}, save: async (c, n) => { await fetch('/' + String(n).padStart(4, '0') + '.png', { method: 'POST', body: await new Promise(ok => c.toBlob(ok, 'image/png')) }); } })`);
    const from = ['-framerate', '30', '-i', path.join(dir, '%04d.png')], small = `scale=${video.width}:-2:flags=area`;
    if (sheet) { fs.mkdirSync(path.dirname(sheet), { recursive: true }); await ffmpeg([...from, '-vf', `select=not(mod(n\\,${Math.max(1, Math.ceil(r.frames / 20))})),scale=340:-1:flags=area,tile=4x5`, '-frames:v', '1', sheet]); }
    if (out) {
      fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.copyFileSync(path.join(dir, '0000.png'), out + '.png');
      await Promise.all([
        ffmpeg([...from, '-vf', small, '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.mp4']),
        ffmpeg([...from, '-vf', small, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', out + '.webm']),
        ffmpeg([...from, '-vf', `fps=${gif.fps},scale=${gif.width}:-1:flags=area,split[a][b];[a]palettegen=max_colors=${gif.colors}:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, out + '.gif']),
      ]);
      r.files = ['.gif', '.mp4', '.webm', '.png'].map(x => ({ file: out + x, mb: +(fs.statSync(out + x).size / 1e6).toFixed(1) }));
    }
    return r;
  } finally { await edge?.close(); server.stop(); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
