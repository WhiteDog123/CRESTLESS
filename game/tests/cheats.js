// 치트키: 구간 오가기, 무적, 웨이브 끝내기, 체력, 빠르기, 적 멈추기. 모두 실제 키와 단추로 눌러 봄
import { kit } from './_kit.js';
import { sections } from '../src/cheat.js';
export default function (G) {
  const { S, check } = G, { run, key } = kit(G), tap = c => { key(c); key(c, false); }, all = sections(G), at = () => { const i = all.findIndex(v => v[2]()); return i < 0 ? '없음' : all[i][0]; };
  const blow = () => S.shots.push({ x: S.x, y: S.y, vx: 0, vy: 0, mine: false, from: 'shoot', dmg: 999 }); /* 쓰러질 만큼 큰 피해 */
  check('단추 수', document.querySelectorAll('#buttons button').length >= all.length && document.querySelectorAll('#cheats button').length === 9);
  S.on = true; G.restart(0); check('처음 구간', at() === '웨이브 1', at());
  for (const [name] of all.slice(all.findIndex(v => v[0] === '웨이브 1') + 1)) { tap('BracketRight'); run(0.2); G.draw(); check('다음 구간 ' + name, at() === name, at()); }
  tap('BracketRight'); check('끝 다음은 처음', at() === all[0][0], at()); G.Story.frame(0.1);
  tap('BracketRight'); check('시작 화면으로', G.Story.at === 'title', G.Story.at); G.Story.frame(0.1);
  tap('BracketRight'); for (let i = 0; i < 6; i++) G.Story.frame(1 / 60); check('착지로', G.Story.at === 'land' && S.hold, G.Story.at);
  tap('BracketRight'); check('착지 도중에 웨이브 1로', at() === '웨이브 1' && !S.hold && !G.STEPS.land, at());
  tap('BracketLeft'); check('이전 구간', G.Story.at === 'land'); [...document.querySelectorAll('#buttons button')].find(b => b.textContent === '웨이브 3').click(); check('단추로 웨이브 3', at() === '웨이브 3', at());

  tap('KeyI'); check('무적 켬', document.querySelector('#cheats [aria-pressed="true"]')?.textContent.includes('무적')); S.keys.clear(); run(6); check('무적이면 체력이 줄지 않음', S.hp === 100 && !S.dead, S.hp);
  S.inv = S.dash = 0; blow(); run(0.1); check('큰 피해에도 쓰러지지 않음', S.hp === 100 && !S.dead, S.hp);
  tap('KeyJ'); tap('KeyJ'); check('체력 줄이기', S.hp === 50, S.hp); run(0.3); S.inv = 0; blow(); run(1); check('줄인 체력에서도 버팀', S.hp === 50 && !S.dead, S.hp);
  tap('KeyH'); check('체력 채우기', S.hp === 100); tap('KeyI');
  tap('KeyL'); G.spawn('shoot'); const e = S.foes.at(-1); e.drop = 0; e.x = S.x + 200; e.y = S.y; run(0.5); const x = e.x, y = e.y, n = S.shots.length; S.inv = 9; run(2); check('적이 멈춤', e.x === x && e.y === y && S.shots.length <= n); tap('KeyL');
  G.restart(1); run(2); S.hp = 60; tap('KeyK'); run(0.1); check('적이 모두 사라짐', !S.foes.length, S.foes.length); run(2.2); check('다음 웨이브로 넘어감', S.wave === 2, S.wave);
  S.inv = 0; G.takeHit(0, 999, 0); check('무적을 끄면 쓰러짐', !!S.dead); tap('KeyH'); check('쓰러진 뒤 되살림', !S.dead && S.hp === 100);
  tap('KeyO'); check('느리게', S.speed === 0.25); tap('KeyP'); check('빠르게로 바뀜', S.speed === 3); tap('KeyP'); check('원래 빠르기', S.speed === 1);
}
