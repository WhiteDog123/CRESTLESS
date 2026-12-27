/* 튜토리얼 검사가 함께 쓰는 도구: 실제 순서대로 한 프레임씩 돌리고, 시간이 멈추는 것까지 따름 */
import { F, blind, kit } from './_kit.js';
import { paced } from '../src/loop.js';
export function lesson(G, shown = false) {
  if (!shown) blind(G); let drawn = 0; const { S, Story, Teach } = G, { mouse, key } = kit(G), { M } = Teach, seen = []; let n = 0; Math.random = () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
  const tick = () => { S.on = true; if (Story.at) Story.frame(F); else { G.step(paced(F)); if (++drawn % 4 === 0) G.draw(); } if (M.on && seen.at(-1) !== M.on.name) seen.push(M.on.name); }, run = (t, f) => { for (let i = 0; i < Math.round(t / F); i++) { if (f && f(i * F)) return i * F; tick(); } return t; };
  const look = e => { S.mx = e.x - S.cx; S.my = e.y * 0.6 - 20 - S.cy; }, land = who => { n = 7; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']) key(k, false); mouse(2, false); seen.length = drawn = 0; Teach.again(who); Story.jump('land'); run(9, () => !Story.at); S.weapon = 2; }, tap = k => { key(k); key(k, false); };
  const post = () => S.foes.find(e => e.kind === 'dummy'), up = name => run(8, () => post() && post().lesson === name && post().age > 0.6 && !post().out), frozen = () => M.slow === 0;
  const click = b => { mouse(b, true); mouse(b, false); }, start = name => { mouse(2, false); S.keys.clear(); G.restart(0); S.weapon = 2; S.inv = 0; Teach.again(name); seen.length = 0; };
  const bare = () => { S.on = true; if (Story.at) Story.frame(F); else { G.step(F); if (++drawn % 4 === 0) G.draw(); } };
  return { bare, S, Story, Teach, M, seen, tick, run, look, land, tap, post, up, click, start, frozen, mouse, key };
}
