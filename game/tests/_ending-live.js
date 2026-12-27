// 실제 시간으로 보스의 최후부터 시작 화면까지. 장면마다 프레임 간격(ms)도 잼. GPU=1 과 함께 씀
import { kit } from './_kit.js';
import { play } from '../src/loop.js';
import { T } from '../src/story/dawn.js';
export default async function (G) {
  const { S, Story, STEPS, check, note } = G, { mouse, boss } = kit(G), click = () => { mouse(0, true); mouse(0, false); }, sleep = t => new Promise(r => setTimeout(r, t));
  Story.start(G, play); Story.quit(); await sleep(1500); const e = boss(2, { state: 'rest', t: 9 }); e.hp = 1; S.on = false; G.hitFoe(e, 50, 0, 0, G.ATTACK.saber); play();
  const t0 = performance.now(), gaps = {}, when = {}; let last = 0; const f = now => { const a = Story.at || '싸움'; if (last) { (gaps[a] ||= []).push(now - last); if (now - last > 40) note(a + ' ' + (a === '싸움' ? (now - t0) / 1000 : Story.t).toFixed(2) + '초에 ' + (now - last).toFixed(0)); } if (!when[a]) when[a] = ((now - t0) / 1000).toFixed(1); last = now; requestAnimationFrame(f); }; requestAnimationFrame(f);
  const until = async (q, max) => { const s = performance.now(); while (!q() && performance.now() - s < max * 1000) await sleep(20); };
  await until(() => Story.at === 'dawn' && Story.t > T.end, 40); check('새벽까지', Story.at === 'dawn', Story.at); click(); await sleep(1200); check('시작 화면', Story.at === 'title', Story.at); click(); await until(() => Story.at === 'land', 5); await until(() => !Story.at, 5); check('다시 싸움', !Story.at && S.wave === 0, Story.at); S.on = false;
  for (const k in gaps) { const a = gaps[k].sort((x, y) => x - y); note(`${k} ${when[k]}초부터, 중간 ${a[a.length >> 1].toFixed(1)}, 상위 5% ${a[a.length * 0.95 | 0].toFixed(1)}, 가장 긴 ${a.at(-1).toFixed(0)}`); }
  delete STEPS.ending;
}
