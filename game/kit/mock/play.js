/* 시안의 진행자: 장면들을 자동으로 되풀이하고, 단추로 안과 장면을 바꿈
     const L = Play({ kinds: [['1안', '설명'], ...], parts: [{ name, start(jumped), step(t, dt) }], tick(dt) { 한 걸음 }, draw() { 그림 } });
   parts 의 step 이 참을 돌려주면 다음 장면으로. ready 는 걸음마다 가장 먼저, before 는 tick 바로 앞에 불림. 단추는 page.js 가 만든 줄(kinds, parts, tools)에 놓임
   돌려주는 것: kind 지금 안, part 지금 장면, pick(i), go(i, 바로), tick(dt), paint(), run 도는 중, hand 참이면 멈춰 둠 */
import { icon } from './page.js';
export function Play({ kinds, parts, tools = [], onKind, before, first = 1, ready = () => {}, tick, draw, more = {} }) {
  const st = { kind: first, part: 0, t: 0, all: 0, run: true, slow: 1, ...more };
  const $ = id => document.getElementById(id), btn = (row, text, f) => { const b = Object.assign(document.createElement('button'), { textContent: text }); b.onclick = () => f(b); $(row).append(b); return b; };
  const mark = () => { kb.forEach((b, i) => b.setAttribute('aria-pressed', i === st.kind)); pb.forEach((b, i) => b.setAttribute('aria-pressed', i === st.part)); $('note').textContent = kinds[st.kind][1]; };
  st.pick = i => { st.kind = i; if (onKind) onKind(i); mark(); st.paint(); };
  st.go = (i, jumped) => { st.part = i; st.t = 0; if (i === 0) st.all = 0; parts[i].start(jumped, st); mark(); };
  st.tick = dt => { ready(); if (parts[st.part].step(st.t, dt, st)) st.go((st.part + 1) % parts.length, st.part + 1 === parts.length); st.t += dt; st.all += dt; if (before) before(dt, st); tick(dt); };
  st.paint = () => { if (st.ready) draw(); };
  const kb = kinds.map(([n], i) => btn('kinds', n, () => st.pick(i))), pb = parts.map((p, i) => btn('parts', p.name, () => { st.go(i, true); for (let k = 0; k < 3; k++) st.tick(1 / 60); st.paint(); }));
  const face = b => icon(b, st.run ? 'pause' : 'play', st.run ? '멈춤' : '재생'); face(btn('tools', '', b => { st.run = !st.run; face(b); }));
  icon(btn('tools', '', b => { st.slow = st.slow === 1 ? 0.3 : 1; b.setAttribute('aria-pressed', st.slow !== 1); }), 'slow', '느리게');
  for (const [n, f] of tools) btn('tools', n, b => { f(b, st); st.paint(); });
  if (onKind) onKind(first); st.go(0, true); st.ready = true;
  let last = 0, acc = 0;
  const loop = now => { const d = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (st.run && !st.hand) { acc += d * st.slow; let n = 0; while (acc >= 1 / 60 && n++ < 4) { st.tick(1 / 60); acc -= 1 / 60; } if (acc > 0.1) acc = 0; if (n) st.paint(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop); return st;
}
