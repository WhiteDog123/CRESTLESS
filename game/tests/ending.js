// 보스의 최후에서 새벽, 노을의 시작 화면, 다시 첫 웨이브까지의 순서와 소리
import { blind, F, kit } from './_kit.js';
import { Music, log } from '../src/sound/engine.js';
import { T } from '../src/story/dawn.js';
export default function (G) {
  const { S, STEPS, LAYERS, Story, cv, check, note } = G, { mouse, key, boss } = kit(G), n = id => log.filter(v => v.id === id).length;
  const until = (f, max, dt = F) => { let t = 0; blind(G, () => { while (!f() && t < max) { if (Story.at) Story.frame(dt); else { G.step(dt); G.Sound.frame(dt); } t += dt; } }); if (Story.at) Story.show(); return t; }, click = () => { mouse(0, true); mouse(0, false); };
  const px = (x, y) => [...cv.getContext('2d').getImageData(cv.width * x | 0, cv.height * y | 0, 1, 1).data].slice(0, 3), names = Object.keys(LAYERS.screen).join();
  Story.watch(() => { S.on = true; }); S.on = true;
  const kill = () => { const e = boss(2, { state: 'rest', t: 9 }); Object.assign(S, { weapon: 1, on: true }); e.x = S.x + 90; e.y = S.y; e.hp = 1; G.hitFoe(e, 50, 0, 0, G.ATTACK.saber); };

  kill(); check('터질 때까지는 게임 그대로', !Story.at); const boom = until(() => Story.at, 6); check('터지는 순간 이어받음', Story.at === 'light' && S.spear.t < 0.1, boom);
  key('KeyD'); click(); const from = S.x; until(() => S.spear.t > 1.3, 3); check('조작을 받지 않음', !S.keys.size && !S.swing && Math.abs(S.x - from) < 40, S.x - from);
  until(() => Story.t > 0.6, 3); check('창을 바라봄', Math.abs(Math.sin((S.face - Math.atan2(S.spear.y - S.y, S.spear.x - S.x)) / 2)) < 0.05); const dim = px(0.05, 0.9);
  cv.dispatchEvent(new Event('blur')); check('멈춤', !S.on && Story.at === 'light'); click(); check('돌아오면 이어짐', S.on && Story.at === 'light');
  const w = until(() => Story.at === 'dawn', 8); check('빛이 찬 뒤 새벽', Story.at === 'dawn' && S.hp > 0); check('화면이 하얗게 참', Math.min(...px(0.5, 0.2)) > 230, px(0.5, 0.2)); Story.show(); check('새벽은 흰빛에서 시작', Math.min(...px(0.5, 0.2)) > 230, px(0.5, 0.2)); check('어둑했다가 밝아짐', Math.max(...dim) < 200, dim);
  check('끼운 층을 모두 뺌', Object.keys(LAYERS.screen).join() === names, Object.keys(LAYERS.screen).join()); check('새벽의 음악', Music.now && Music.now.k === '7');
  const D = 1 / 15; until(() => Story.t > 3, 9, D); click(); check('도중의 클릭은 받지 않음', Story.at === 'dawn'); until(() => Story.t > T.end + 2, 30, D); check('로고 뒤에도 새벽이 이어짐', Story.at === 'dawn');
  for (const [id, k] of [['spear', 1], ['knightTurn', 2], ['logo', 1]]) check(`${id} ${k}번`, n(id) === k, n(id)); check('아이의 발소리', n('kidStep') > 8, n('kidStep'));
  const before = px(0.5, 0.1); click(); const mid = px(0.5, 0.1); check('누르면 노을의 시작 화면', Story.at === 'title' && Music.now.k === '6' && S.weapon === 2); check('끊기지 않고 옅어짐', mid.every((v, i) => Math.abs(v - before[i]) < 12), before + ' / ' + mid); until(() => 0, 1, D); check('노을로 바뀜', px(0.5, 0.1).some((v, i) => Math.abs(v - before[i]) > 8), px(0.5, 0.1));
  check('보스전이 남지 않음', !S.spear && S.wave === 0 && S.hp === 100 && !S.hold); const swaps = n('toSabre'), waves = n('waveStart'); click(); until(() => Story.at === 'land', 4, D); until(() => !Story.at, 5); until(() => S.foes.length, 5);
  check('다시 첫 웨이브', S.wave === 0 && S.foes.length === 1); check('두 번째 판도 소리는 한 번씩', n('toSabre') === swaps && n('waveStart') === waves + 1, [n('toSabre') - swaps, n('waveStart') - waves]);
  delete STEPS.ending; note(`터질 때까지 ${boom.toFixed(2)}초, 꽂힌 뒤 새벽까지 ${(w + 0.6).toFixed(2)}초`);
}
