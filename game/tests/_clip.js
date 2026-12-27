// 움짤을 찍을 때 싸우는 손과 볼 만한 것의 점수. tools/clip.mjs 가 부름. 주소의 wave 는 1 부터
import { Clip } from '../kit/clip.js';
import { blind, kit } from './_kit.js';
export default function (G) {
  const { S } = G, { key, mouse } = kit(G), hyp = Math.hypot, wave = +new URLSearchParams(location.search).get('wave') || 1; delete G.LAYERS.screen.cursor;
  let was = {}; const now = () => ({ foes: S.foes.length, parry: S.parryA, hp: S.hp, swing: S.swing });
  function start(luck) {
    G.restart(wave - 1); S.keys.clear(); Object.assign(S, { on: true, weapon: 2, rmb: false, lmb: 0, inv: 0, hp: 100 });
    let goal = null, side = 1, aim = 0, hold = 0, calm = 1, held = new Set(), mx = S.mx, my = S.my;
    const keys = (...a) => { for (const k of held) if (!a.includes(k)) key(k, false); for (const k of a) if (!held.has(k)) key(k); held = new Set(a); };
    const way = (x, y) => [x > 0.38 ? 'KeyD' : x < -0.38 ? 'KeyA' : 0, y > 0.38 ? 'KeyS' : y < -0.38 ? 'KeyW' : 0].filter(Boolean), far = e => hyp(e.x - S.x, e.y - S.y);
    return (i, T) => {
      const F = 1 / 60, live = S.foes.filter(e => !(e.drop > 0)); S.hp = Math.max(S.hp, 62); was = now(); /* 찍는 동안 쓰러지지 않게 */
      if (!live.includes(goal)) { goal = live.sort((a, b) => far(a) - far(b))[0]; side = luck() < 0.5 ? 1 : -1; calm = luck(); }
      const threat = S.foes.find(e => e.state === 'rush' && far(e) < 96) || S.shots.find(b => !b.mine && far(b) < 58), look = threat || goal;
      if (look) { const k = threat ? 0.5 : 0.22; mx += (look.x - S.cx - mx) * k; my += (look.y * 0.6 - 20 - S.cy - my) * k; S.mx = mx; S.my = my; }
      if (hold > 0 && (hold -= F) <= 0) mouse(2, false);
      if (threat && aim <= 0) { if (S.weapon !== 2) key('Digit2'); if (hold <= 0) { mouse(2, true); hold = 0.12; } keys(); return; } /* 막기 */
      if (!goal) return keys();
      const d = far(goal), x = (goal.x - S.x) / d, y = (goal.y - S.y) / d;
      if (aim > 0) { const a = aim; aim -= F; keys(); if (aim < 0.12 && a >= 0.12) mouse(0, true); if (aim <= 0) { mouse(0, false); mouse(2, false); key('Digit2'); goal = null; } } /* 멈춰 서서 조준 사격 */
      else if (d > 170 && calm > 0.72 && hold <= 0) { key('Digit1'); mouse(2, true); aim = 0.85; calm = 0; keys(); }
      else if (d > 150) keys(...way(x, y), 'Space');
      else if (d > 62) { keys(...way(x - y * side * 0.35, y + x * side * 0.35)); if (d < 92 && hold <= 0) S.lmb = 0.1; }
      else { keys(...(S.swing ? way(x * 0.5 - y * side, y * 0.5 + x * side) : way(x, y))); if (hold <= 0) S.lmb = 0.1; }
    };
  }
  const seen = () => ({ kill: S.foes.length < was.foes ? 1 : 0, parry: S.parryA !== was.parry ? 1 : 0, hurt: S.hp < was.hp ? 1 : 0, swing: S.swing && S.swing !== was.swing ? 1 : 0 });
  /* 처치와 패링이 많을수록, 맞거나 아무 일 없는 시간이 길수록 낮게 */
  function score(list, dt) { let s = 0, kill = 0, parry = 0, idle = 0, most = 0; for (const f of list) { kill += f.kill; parry += f.parry; s += f.swing * 0.6 - f.hurt * 4; idle = f.kill || f.parry || f.swing ? 0 : idle + dt; most = Math.max(most, idle); } return +(s + Math.min(kill, 6) * 3 + Math.min(parry, 3) * 3.5 - Math.max(0, most - 0.9) * 8).toFixed(1); }
  const draw = () => { S.on = true; G.draw(); };
  window.CLIP = Clip({ canvas: G.cv, start, seen, score, step: G.step, draw, sketch: () => blind(G, draw) });
}
