// 전투 움짤 찍기. 화면 없는 Edge와 ffmpeg 필요
//   node game/tools/clip.mjs 3                        3웨이브를 여러 번 싸우게 해 볼 만한 5초를 셋 고르고, 장면을 모은 그림을 tests/out/ 에 남김
//   node game/tools/clip.mjs 3 씨앗:때 폴더/이름        고른 것을 이름.gif .mp4 .webm .png(첫 장면) 으로
// 싸우는 손과 점수는 tests/_clip.js, 다른 게임에서도 쓰는 부분은 kit/clip.js 와 kit/tools/clip.mjs
import path from 'node:path';
import { pick, take } from '../kit/tools/clip.mjs';
import { ROOT } from './serve.mjs';

const [wave = '3', which, out] = process.argv.slice(2), job = { root: ROOT, url: `/index.html?scene=main&test=_clip&wave=${wave}`, long: 5.2 }, tell = o => Object.entries(o).map(([k, v]) => `${{ kill: '처치', parry: '패링', hurt: '맞음', swing: '베기' }[k] || k} ${v}`).join(', ');
if (which) {
  if (!out) { console.error('저장할 이름을 적어 주세요. 예: node game/tools/clip.mjs 3 12:570 promo/wave3'); process.exit(1); }
  const [seed, at] = which.split(':').map(Number), r = await take({ ...job, seed, at, out: path.resolve(out) }); console.log(tell(r.sum)); for (const f of r.files) console.log(`${f.mb}MB  ${f.file}`);
} else {
  const best = (await pick({ ...job, seeds: Array.from({ length: 12 }, (_, i) => i + 1) })).slice(0, 3);
  await Promise.all(best.map(async (b, i) => { const sheet = path.join(ROOT, `tests/out/clip-${i + 1}.png`), r = await take({ ...job, seed: b.seed, at: b.at, sheet }); b.line = `${b.seed}:${b.at}  점수 ${b.score}  ${tell(b.sum)}${JSON.stringify(r.sum) === JSON.stringify(b.sum) ? '' : '  (찍은 것은 다름: ' + tell(r.sum) + ')'}  ${sheet}`; }));
  for (const b of best) console.log(b.line);
}
