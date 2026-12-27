// 움짤 찍기(게임 화면 쪽). 씨앗을 바꿔 가며 싸우게 해 볼 만한 구간을 고르고, 그 구간을 다시 돌려 한 장씩 담음. 영상으로 묶는 것은 tools/clip.mjs
//   window.CLIP = Clip({ canvas, start(luck) { 처음으로; return (i, T) => { 조작 }; }, step(dt) {}, draw() {}, seen: () => ({ kill: 1 }), score: list => 점수 });
//   CLIP.pick(7) → { seed, at, score, sum }   CLIP.take({ seed, at, save(장, 번호) })
// start 가 돌려준 손은 프레임마다 step 앞에서 불림. luck 은 손만 쓰는 난수. seen 은 step 뒤에 그 프레임에 일어난 일을 { 이름: 수 } 로 돌려줌
// 고른 싸움이 찍을 때에도 똑같이 나와야 하므로, Math.random 은 규칙과 그림이 따로 쓰는 정해진 순서로 바꾸고, 고를 때에도 찍을 때와 같은 걸음마다 그림
// (그려진 모습에서 조각의 수를 세는 게임도 있음). sketch 는 화면에 칠하기만 뺀 빠른 그리기. 없으면 draw 를 씀. 화면은 씨앗마다 새로 여는 것이 안전함
import { Luck } from './math.js';

export function Clip({ canvas, start, step, draw, sketch = draw, seen = () => ({}), score = () => 0, dt = 1 / 60, skip = 2, warm = 40 }) {
  const real = Math.random, frames = sec => Math.round(sec / dt);
  function play(seed, count, each) {
    const rule = Luck(seed).luck, paint = Luck(seed + 1).luck, log = []; Math.random = rule;
    try {
      const hand = start(Luck(seed + 2).luck); seen();
      for (let i = 0; i < count; i++) { hand(i, i * dt); step(dt); log.push(seen()); if (i % skip) continue; Math.random = paint; each(i); Math.random = rule; }
    } finally { Math.random = real; }
    return log;
  }
  /* 구간에서 일어난 일을 이름마다 더함 */
  const sum = list => { const o = {}; for (const f of list) for (const [k, v] of Object.entries(f)) o[k] = (o[k] || 0) + v; return o; };
  return {
    /* secs 초를 싸우게 해 가장 점수가 높은 long 초를 고름. from 앞은 보지 않음 */
    pick(seed, { secs = 20, long = 5, from = 1, every = 6 } = {}) {
      const log = play(seed, frames(secs), sketch), n = frames(long); let best = null;
      for (let at = frames(from); at + n <= log.length; at += every) { const list = log.slice(at, at + n), s = score(list, dt); if (!best || s > best.score) best = { seed, at, score: s, sum: sum(list) }; }
      return best;
    },
    /* 고른 구간을 담음. skip 2 면 두 걸음에 한 장(1초에 30장). 앞의 warm 걸음부터 제대로 칠해, 이어지는 효과를 데워 둠 */
    async take({ seed, at, long = 5, save }) {
      const n = frames(long), jobs = []; let count = 0; at -= at % skip;
      const log = play(seed, at + n, i => {
        if (i < at - warm) { sketch(); return; } draw(); if (i < at) return;
        const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); jobs.push(save(c, count++));
      });
      await Promise.all(jobs); return { frames: count, sum: sum(log.slice(at)) };
    },
  };
}
