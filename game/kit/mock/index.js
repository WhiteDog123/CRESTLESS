/* 시안 하나: 장면을 한 번만 적으면 게임 화면(play.js)과 가까이 보기(close.js)에 함께 쓰임
     Mock({ world, kinds, scenes: [{ name, long, start(dir), step(t, dir), at(dir), moments }], size: [230, 170] })
   world: 시안을 돌릴 세상. 게임마다 한 번만 만듦
     tick(dt) 한 걸음, draw() 게임 화면을 그림, shot(x, [X, Y], 너비, 높이) 땅의 (X, Y)가 아래쪽 가운데에 오게 그림판 x 에 그림, here() 따라갈 자리 [X, Y], begin() 장면을 시작하기 바로 앞(난수를 처음으로), ready() 걸음마다 가장 먼저
   kinds 안 [['이름', '설명']], onKind(i) 안이 바뀔 때, reset() 장면이 처음으로 돌아갈 때, dirs 쪽 단추, at 가까이 볼 때 한가운데에 놓을 자리(없으면 here) */
import { Close } from './close.js';
import { Play } from './play.js';
export function Mock({ world, kinds, first = 1, scenes, dirs = [['', '']], onKind = () => {}, reset = () => {}, size = [230, 170], bg, more, tick = world.tick }) {
  const begin = (s, d) => { world.begin?.(); reset(); s.start(d); };
  /* 게임 화면: 장면마다 쪽을 차례로 */
  const parts = scenes.map(s => { let d = 0, t0 = 0; return { name: s.name, start() { d = 0; t0 = 0; begin(s, dirs[0][1]); }, step(t) { if (t - t0 >= s.long + 0.3) { if (++d >= dirs.length) return true; t0 = t; begin(s, dirs[d][1]); } s.step(Math.min(t - t0, s.long), dirs[d][1]); } }; });
  const L = window.LOOK = Play({ kinds, parts, first, onKind, ready: world.ready, tick: world.tick, draw: world.draw, more }); let s0 = scenes[0], d0 = dirs[0][1];
  Close(L, { kinds, dirs, size, tick, draw: x => world.shot(x, s0.at ? s0.at(d0) : world.here(), ...size), ...(bg ? { bg } : {}),
    scenes: scenes.map(s => ({ ...s, start: d => { s0 = s; d0 = d; begin(s, d); }, step: (t, d) => s.step(t, d) })) });
  return L;
}
