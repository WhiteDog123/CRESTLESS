/* 게임이 열릴 때의 장면: 어두운 화면의 C → 로고를 베며 드러나는 노을의 시작 화면 → 발도와 도약 → 착지. 그 뒤로는 게임이 이어받음
   보스가 터진 뒤의 장면: 창이 꽂히고 구름이 걷히며 빛이 참(light) → 새벽의 엔딩(dawn) → 로고가 뜬 뒤 클릭하면 노을의 시작 화면
   scenes/ 에 opening: true 를 적은 화면에서만 나오고, 도는 동안 loop.js 는 게임 대신 이 장면을 돌림 */
import { pane } from '../art/shapes.js';
import { H, W, cv, g } from '../core/config.js';
import { START } from '../core/moves.js';
import { LAYERS, STEPS } from '../core/registry.js';
import { S } from '../core/state.js';
import { step } from '../play/step.js';
import { restart } from '../play/waves.js';
import { Music, hold, loadSong, noLoops, play as ring, sleep, wake } from '../sound/engine.js';
import { frame as sound } from '../sound/index.js';
import { forget } from '../sound/watch.js';
import { cl } from '../art/sprite.js';
import { draw } from '../view/draw.js';
import { drawPointer } from '../view/hud.js';
import { keys } from '../view/keys.js';
import { fitScreen } from '../view/screen.js';
import { crack } from './crack.js';
import { drawVersion } from '../view/version.js';
import { T, dawn, steps } from './dawn.js';
import { END as CONTROL, HIT, land } from './land.js';
import { BACK, DONE, SONG, lift, light } from './light.js';
import { END as SHOWN, OPEN, SWING, cut } from './logo.js';
import { done, ready } from './ready.js';
import { END as GO, GONE, title } from './title.js';

const WAVE = 1, DUSK = 0.8; /* 닿고 나서 웨이브 소리가 날 때까지, 새벽이 노을로 바뀌는 시간 */
let go = null, at = '', idle = 0, t = 0, last = null, fade = 0; /* last, fade: 새벽의 마지막 그림과, 그것이 옅어지는 정도 */
/* 누르면 넘어가는 화면인가. 커서는 언제나 보이고, 이만큼(초) 누르지 않으면 왼쪽 단추를 누르는 마우스 그림이 떠오름 */
const HINT = 2.5; let waited = 0;
const open = () => at === 'dark' || at === 'title' || at === 'dawn' && t >= T.end;
function guide() {
  if (at !== 'dawn' || open()) drawPointer(); const a = cl((waited - HINT) / 0.5); if (!a || !open()) return;
  g.save(); g.globalAlpha = a; g.translate(W / 2, H - 50); g.scale(2, 2); keys([['mouse', 0, 0, (waited - HINT) % 1.3 > 0.85 ? 'L' : '']], 0, 0); g.restore();
}
const show = () => { if (!at || at === 'land' || at === 'light') return draw(); fitScreen();
  if (at === 'dark') crack.show(idle); else if (at === 'cut') { cut(t, idle); crack.shut(t, idle); } else if (at === 'dawn') { dawn(t, idle); lift(t); } else { title(at === 'leap' ? t : 0, idle); if (at === 'title') drawVersion(); }
  if (fade > 0 && at !== 'dawn') { g.globalAlpha = fade; g.drawImage(last, 0, 0, W, H); g.globalAlpha = 1; }
  if (!S.on && at !== 'dark') LAYERS.screen.paused(); else guide(); };

/* 어두운 화면. 누르기 전에는 게임이 돌지 않으므로 이 화면만 따로 돌림. 치트로 돌아와 게임이 돌고 있으면 frame 이 대신함 */
let turn = 0;
function dusk() {
  const mine = ++turn; let last = 0; crack.open();
  const rest = now => { if (at !== 'dark' || mine !== turn) return; const dt = last ? Math.min(0.033, (now - last) / 1000) : 0; last = now; if (!S.on) Story.wait(dt); requestAnimationFrame(rest); }; requestAnimationFrame(rest);
}

export const Story = {
  show,
  get at() { return at; }, get t() { return at === 'land' ? land.t : at === 'light' ? light.c : t; },
  start(G, play) {
    at = 'dark'; t = 0; loadSong('6'); loadSong('7'); dusk(); show(); Story.watch(play);
  },
  wait(dt) { idle += dt; waited += dt; crack.step(dt); ready(); show(); done(); },
  /* 장면이 도는 동안의 클릭을 받고, 보스가 터져 창이 날아오르는 순간부터 이어받음 */
  watch(play) {
    go = play; for (const [k, f] of Object.entries(EARS)) cv.addEventListener(k, e => { if (at && f(e) !== false) e.stopImmediatePropagation(); }, true);
    STEPS.ending = () => { if (!at) { if (S.spear) { at = 'light'; light.begin(); } else light.guard(); } if (at === 'light') light.after(); };
  },
  frame(dt) {
    wake(); idle += dt; waited = open() ? waited + dt : 0; fade = Math.max(0, fade - dt / DUSK); if (at === 'dark') crack.step(dt);
    if (at === 'title' || at === 'leap') hold('titleAmb', at === 'title', { fade: 0.3 });
    const was = t, now = k => was < k && t >= k; if (at === 'cut' || at === 'leap' || at === 'dawn') t += dt;
    if (at === 'cut') {
      if (now(SWING)) ring('swing', { take: 1 }); if (now(OPEN)) { ring('heavy', { take: 0 }); Music.play('6', { fin: 1.2 }); }
      if (t >= OPEN) hold('titleAmb', true, { fade: 0.3 }); if (t >= SHOWN) at = 'title';
    } else if (at === 'leap') {
      if (now(0.5)) ring('titleDraw'); if (now(0.92)) ring('titleLeap', { end: 0.63, fade: 0.15 });
      if (t >= GO) { at = 'land'; land.begin(); }
    } else if (at === 'land') {
      const old = land.t; step(dt); if (old < HIT && land.t >= HIT) ring('titleLand');
      if (land.t >= HIT + WAVE) sound(dt);
      if (land.t >= CONTROL) { land.give(); at = ''; }
    } else if (at === 'light') {
      const old = light.c; light.before(dt); step(dt); sound(dt); if (old < SONG && light.c >= SONG) Music.play('7', { fin: 2 });
      if (light.c >= DONE) { light.drop(); at = 'dawn'; t = -BACK; noLoops(0.4); }
    } else if (at === 'dawn') {
      hold('endAmb', true, { fade: 0.8 }); if (steps(t) > steps(was)) ring('kidStep');
      if (now(T.look)) ring('knightTurn', { take: 0 }); if (now(T.back)) ring('knightTurn', { take: 1 }); if (now(T.logo)) ring('logo');
    }
    show();
  },
  /* 원하는 장면부터 다시(치트키) */
  jump(to) {
    Story.quit(); restart(0); forget(); waited = 0; S.weapon = START; t = to === 'dawn' ? -BACK : 0; at = to; if (to === 'dark') dusk();
    if (to === 'title') Music.play('6', { fin: 0.4 }); if (to === 'dawn') Music.play('7', { fin: 1 }); if (to === 'land') land.begin(); show();
  },
  quit() { if (!at) return; noLoops(); Music.stop(0.1); if (at === 'land') land.drop(); light.drop(); fade = 0; at = ''; },
};
/* 장면이 도는 동안에는 게임보다 먼저 듣고, 게임에는 넘기지 않음 */
const EARS = {
  mousedown(e) {
    e.preventDefault(); cv.focus({ preventScroll: true }); wake();
    if (at === 'dark' || !S.on) { go(); if (at !== 'dark') return; at = 'cut'; t = 0; ring('bladeOn', { db: -4 }); return; }
    if (at === 'title') { at = 'leap'; t = -GONE; ring('button', { take: 1 }); Music.stop(0.3); }
    else if (at === 'dawn' && t >= T.end) { /* 새벽이 옅어지며 노을의 시작 화면으로 */
      if (!last || last.width !== cv.width || last.height !== cv.height) last = pane(cv.width, cv.height); last.getContext('2d').drawImage(cv, 0, 0); Story.jump('title'); fade = 1; show();
    }
  },
  keydown() {},
  blur() { S.on = false; S.keys.clear(); noLoops(); sleep(); show(); },
};
