/* 무슨 일이 일어났는지 살펴 소리를 냄. 한 프레임이 끝날 때마다 S 를 앞 프레임과 견주므로 규칙 코드에는 소리가 섞이지 않음.
   맞는 순간만은 공격 속성이 필요해 FOES 의 hit 을 감싸서 들음 */
import { Hero } from '../art/knight.js';
import { BANG, BURST, LIGHT } from '../boss/core.js';
import { DATA, cv } from '../core/config.js';
import { MAG, RAM_AT, SPUN } from '../core/moves.js';
import { FOES, STEPS } from '../core/registry.js';
import { EDGE, KIND, ROCKS, S, gap } from '../core/state.js';
import { clamp } from '../core/space.js';
import { blastOf } from '../fx/blast.js';
import { grassy } from '../fx/ground.js';
import { GAIT } from '../fx/tread.js';
import { deathOf } from '../fx/wreck.js';
import { STAGES } from '../core/stages.js';
import { Music, gloom, hold, hush, loadSong, noLoops, onGrass, play, shut, vacuum, walls, yieldTo } from './engine.js';
import { ON } from './stages.js';

const Q = DATA.sound, { hypot, abs, floor, max, min } = Math;
let was = null, hits = [], hurt = null, spin = null, shrink = null, still = 0, foot = null, swish = 0, scrapeT = 0, wall = 0, gone = false;
let foes = new Map(), shots = new Map(), wrecks = new WeakMap(), blasts = new WeakMap(), fought = false, turning = false;
let ahead = new Set(), told = new WeakSet(), lastTell = -9, combo = [0, -9], open = -9, kills = [], entered = true, begun = 0, resting = -9, sliding = false, dashed = false;

/* 적이 맞는 순간: 무기, 속성, 죽음을 적어 둠 */
export function install() {
  for (const k in FOES) {
    const f = FOES[k], old = f.hit;
    f.hit = function (e, dmg, ang, push, type) {
      const hp = e.hp, dead = e.gone, state = e.state, by = type === 'cut' ? 'saber' : type === 'impact' ? S.boost ? 'ram' : 'aimed' : S.shots.some(b => b.mine && b.gone) ? 'reflect' : 'rifle';
      const r = old.call(this, e, dmg, ang, push, type); hits.push({ e, dmg, type, by, state, hurt: e.hp < hp, kill: e.hp <= 0 && !dead && hp > 0 }); return r;
    };
  }
  /* 재장전 중의 헛방아쇠는 상태에 흔적이 남지 않으므로 누르는 순간을 직접 봄 */
  cv.addEventListener('mousedown', e => { if (e.button === 0 && S.on && !S.dead && !S.scene && S.weapon === 1 && S.reload) play('dryFire'); });
}
const snap = () => ({ t: S.t, hp: S.hp, dead: S.dead, deadT: S.deadT, lift: S.lift, weapon: S.weapon, reload: S.reload, readyT: S.readyT, bloom: S.bloom, fireA: S.fireA, swing: S.swing, guard: S.guard, parryA: S.parryA, shoveA: S.shoveA, late: S.late, dashCd: S.dashCd, dash: S.dash, boost: S.boost, pow: S.pow, dx: S.dx, dy: S.dy, touch: touching(), healA: S.healA, wave: S.wave, rest: S.rest, wear: Hero.wearOf(S.hp), scene: S.scene, sceneT: S.scene ? S.scene.t : 0, spearT: S.spear ? S.spear.t : 0, aiming: aiming() });
/* 엔딩 뒤 처음으로 돌아갈 때, 앞 판과 견주지 않게 함 */
export const forget = () => { was = null; hits = []; foes = new Map(); shots = new Map(); fought = false; gloom(0); vacuum(false); yieldTo(false); };
const aiming = () => S.weapon === 1 && S.rmb && !S.stun && !S.dead && !S.scene;
/* 벽은 edge, 바위는 rock. 몸의 반지름은 16 */
const touching = () => S.x <= EDGE.x0 + 0.1 || S.x >= EDGE.x1 - 0.1 || S.y <= EDGE.y0 + 0.1 || S.y >= EDGE.y1 - 0.1 ? 'edge' : ROCKS.some(r => abs(r.x - S.x) + abs(r.y - S.y) < 320 && gap(r, S.x, S.y) < 16.1) ? 'rock' : '';
const cross = (a, b, t) => a < t && b >= t;
const isBoss = () => S.foes.find(e => e.v && e.phase);

export function frame(dt) {
  const w = was || { ...snap(), wave: -1 }, first = !was, now = was = snap(), again = now.lift > w.lift + 0.05, list = hits; hits = [];
  if (again) { hush(0.05); foes = new Map(); shots = new Map(); fought = gone = false; told = new WeakSet(); lastTell = open = resting = combo[1] = -9; kills = []; gloom(0); vacuum(false); yieldTo(false); if (w.dead) { play('restart'); w.weapon = now.weapon; } } /* 처음 무기로 돌아가는 것은 바꿔 든 것이 아님 */
  if (now.dead) { yieldTo(false); vacuum(false); falling(w, now); track(); return; }
  waves(w, now, first || again);
  blows(list, w, now);
  body(w, now, dt);
  if (!now.scene) dangers(); else yieldTo(false);
  place();
  boss(w, now);
  others(w, now, dt);
  flying(w);
  if (S.learned && S.learned !== learned) { learned = S.learned; play('learned', { x: learned.x, y: learned.y, full: true }); } /* 튜토리얼의 동작을 해냄 */
  bursts();
  debris();
  hold('wind', !gone && !(S.scene && S.scene.t > 0.5), { fade: 0.3, db: ON.rest && now.rest ? Q.rest.wind : 0 });
  if (ON.answer || ON.entry) reply();
  track();
}
/* 다음 프레임에 견줄 적과 탄의 상태 */
function track() {
  const m = new Map(); for (const e of S.foes) { const o = foes.get(e) || {}; m.set(e, { ...o, state: e.state, age: e.age, stun: e.stun, fly: e.fly, push: e.push, drop: e.drop, shotAt: e.shotAt, x: e.x, y: e.y, left: e.left, shots: e.shots, fall: e.v && e.v.fall, fell: e.fell && e.fell.filter(t => t >= 0).length, far: o.far }); } foes = m;
  const n = new Map(); for (const b of S.shots) { const o = shots.get(b) || {}; n.set(b, { mine: b.mine, d: hypot(b.x - S.x, b.y - S.y), near: o.near, passed: o.passed }); } shots = n;
}

/* ---------- 위험을 먼저 ---------- */
/* 공격이 닿기까지 남은 시간. 닿지 않을 것은 99 */
function due(e) {
  const dx = S.x - e.x, dy = S.y - e.y, d = hypot(dx, dy), c = Math.cos(e.face), s = Math.sin(e.face), along = dx * c + dy * s, side = abs(dx * s - dy * c), big = !!e.phase, F = KIND[e.kind];
  if (e.hit && e.state === 'rush') return 99; const last = big && e.phase === 2, v = big ? last ? F.two.speed : F.one.speed : F.rushSpeed, wait = ['wind', 'aim', 'still'].includes(e.state) ? e.t : e.state === 'rush' ? 0 : 99;
  return !v || along < 0 || side > (big ? 60 : 40) || d > (big ? 520 : 330) ? 99 : wait + max(0, d - (big ? 165 : 36)) / v;
}
const comes = b => { const dx = S.x - b.x, dy = S.y - b.y, v = hypot(b.vx, b.vy) || 1, along = (dx * b.vx + dy * b.vy) / v; return along < 0 || abs(dx * b.vy - dy * b.vx) / v > 30 ? 99 : max(0, along - 22) / v; };
function dangers() {
  /* 앞에 세울 적: 공격을 준비하거나 돌진 중인 적 가운데 가까운 순서 */
  const hot = S.foes.filter(e => !e.phase && (e.state === 'wind' || e.state === 'rush' || S.t - e.shotAt < 0.3)).sort((a, b) => near(a) - near(b)); ahead = new Set(hot.slice(0, Q.back.count));
  yieldTo(ON.yield && S.foes.some(e => !(e.stun > 0) && !(e.fly > 0) && (e.state === 'wind' || e.state === 'aim') && e.t < Q.yield.left));
  /* 다가오는 탄: 가장 먼저 닿을 하나만 */
  let shot = null, soon = 99; for (const b of S.shots) if (!b.mine && !b.gone) { const t = comes(b); if (t < soon) { soon = t; shot = b; } }
  const d = shot ? hypot(shot.x - S.x, shot.y - S.y) : 999, on = ON.coming && soon < 9 && d < Q.coming, u = 1 - d / Q.coming; hold('incoming', on, on ? { x: shot.x, y: shot.y, full: true, db: -16 * (1 - u), rate: 0.9 + 0.35 * u, fade: 0.05 } : { fade: 0.05 });
  /* 막을 수 있을 때만: 사벨을 들었고, 곧 닿는 공격 하나에 한 번 */
  if (!ON.tell || S.weapon !== 2 || S.inv > 0 || S.dash > 0) return;
  const tell = k => { if (told.has(k)) return; told.add(k); if (S.t - lastTell > 0.1) { lastTell = S.t; play('tell'); } };
  if (shot && soon <= Q.tell) tell(shot);
  for (const e of S.foes) { const t = due(e), o = foes.get(e); if (!o) continue; if (t <= Q.tell) { if (!o.said) { o.said = true; told.delete(e); tell(e); } } else if (e.state !== 'rush') o.said = false; }
}
const back = e => ON.front && S.foes.length > Q.back.count && !ahead.has(e), low = e => ON.light ? Q.light[e.kind] : undefined;
/* 기사가 선 자리: 왼쪽과 오른쪽의 담, 발밑의 풀 */
function place() {
  if (ON.wall) { const k = Q.wall.scale; let l = (S.x - EDGE.x0) / k, r = (EDGE.x1 - S.x) / k; const y = min(S.y - EDGE.y0, EDGE.y1 - S.y) / k; for (const q of ROCKS) { const dx = q.x - S.x; if (abs(dx) + abs(q.y - S.y) > 420) continue; const d = max(0, gap(q, S.x, S.y)) / k; if (dx < 0) l = min(l, d); else r = min(r, d); } walls([min(l, y), min(r, y)]); }
  onGrass(ON.wall && grassy(S.x, S.y)); const u = S.hp / 100, f = Q.dark.from; if (ON.dark) gloom(u < f && !S.dead && !gone ? 0.4 + 0.6 * (1 - u / f) : 0);
}

/* ---------- 웨이브와 음악 ---------- */
/* 잘 싸우면 두 마디 동안 층 하나가 열림 */
const praise = () => { open = S.t + Q.answer.bars * Music.bar; };
const layers = () => (ON.answer ? Q.answer.base : Q.layers)[min(S.wave, Q.layers.length - 1)];
function reply() {
  if (!Music.now || Music.now.k !== '2' || S.rest || bossWave()) return;
  if (ON.entry && !entered) { if (S.t - begun < Q.entry * Music.bar) return; entered = true; }
  Music.level(min(4, layers() + (ON.answer && S.t < open ? 1 : 0)));
}
const bossWave = () => DATA.waves.list[S.wave] && DATA.waves.list[S.wave].boss;
function waves(w, now, fresh) {
  if (!STEPS.waves) return; /* 웨이브가 없는 화면에는 음악을 틀지 않음 */
  if (S.wave >= DATA.waves.list.length - 2 || bossWave()) { loadSong('4'); loadSong('5'); }
  const lv = layers(), next = fresh || now.wave !== w.wave || (w.rest && !now.rest);
  if (next) {
    gone = false;
    if (bossWave()) { if (!isBoss() || S.scene) Music.stop(0.6); }
    else { play('waveStart'); if (!fresh && Music.now && Music.now.k === '2') Music.level(lv); else { entered = !(ON.entry && S.wave === 0); begun = S.t; Music.play('2', { lv: entered ? lv : 0, at: 0.5 }); } }
  }
  if (!bossWave() && now.rest && !w.rest) { play('waveEnd'); if (ON.entry) play('closeHit', { at: Music.next() }); if (ON.rest) { resting = S.t; play('palace', { at: 0.5 }); } Music.level(0); }
}

/* ---------- 때림 ---------- */
let crashed = false;
function blows(list, w, now) {
  crashed = false; let struck = false;
  for (const { e, dmg, type, by, state, hurt: ok, kill } of list) {
    const at = { x: e.x, y: e.y, full: true }, big = !!e.phase;
    if (!ok) { if (big && type === 'bullet' && !['enter', 'molt', 'die'].includes(state)) play('deflect', at); if (e.lesson === 'parry' && by === 'saber') play('matThick', { ...at, rate: 0.72 }); continue; } /* 둔하게 막히는 패링 허수아비 */
    struck = true; if (ON.swish && by === 'saber' && swung && swung.dip) swung.dip(Q.swish.db, Q.swish.time);
    if (by === 'saber') { play(dmg > 1 ? 'heavy' : 'hit', at); play('hitCut', at); }
    else if (by === 'ram') { if (big && state === 'rush') { play('crash', at); crashed = true; } else play('ram', at); }
    else if (by === 'aimed') play('hitImpact', at);
    else { if (by === 'reflect') play('reflectHit', at); if (!kill) play('hitBullet', at); }
    if (ON.matter && Q.matter[e.kind]) play(Q.matter[e.kind], { ...at, db: (by === 'rifle' ? -4 : dmg > 1 ? 1.5 : 0) });
    if (ON.chain && by === 'saber') { combo = [S.t - combo[1] < Q.chain.within ? combo[0] + 1 : 0, S.t]; if (combo[0]) play('ring', { ...at, rate: Q.chain.steps[min(combo[0], 4) - 1], at: 0.02 }); }
    if (kill && !big) { kills = [...kills.filter(t => S.t - t < Q.answer.within), S.t]; if (kills.length >= Q.answer.kills) praise(); }
    if (by === 'ram' || by === 'reflect') praise();
    if (kill && !big && !Q.burst[deathOf(e.kind, type)]) play('killBullet', at); /* 조금 뒤에 터지는 죽음은 bursts 에서 */
  }
  if (struck) { entered = true; if (ON.chips && S.stop >= Q.chips) play('chips', { at: S.stop }); }
}

/* ---------- 기사 ---------- */
/* 라이플: 세 발이 한 마디가 되도록 발마다 다른 변형을 씀. 조준하고 쏘면 가벼운 소리를 덧붙임 */
let flip = 0, swung = null;
function shoot(now) {
  if (S.fireCrit) { if (ON.look && STAGES.shot) play('groundCrack', { at: 0.1 + max(0, S.stop) }); return play('crit'); }
  play('rifle', { take: clamp(MAG - 1 - S.ammo, 0, 2) * 2 + (flip = 1 - flip) }); if (now.aiming) play('aimShot', { db: -8 });
}
function body(w, now, dt) {
  /* 사격 */
  if (now.fireA !== w.fireA) {
    shoot(now); if (!S.ammo) play('lastRound');
    const b = S.beams.at(-1); if (b && ROCKS.some(r => gap(r, b.x2, b.y2) < 2)) { const at = { x: b.x2, y: b.y2 }; play('beamStone', at); if (ON.matter) play('matStone', at); }
  }
  if (now.reload && !w.reload) play('reloadStart', { at: now.fireA !== w.fireA ? 0.15 : 0 });
  if (!now.reload && w.reload && S.ammo === MAG) play('reloadDone');
  if (now.aiming && !w.aiming) play('aimStart');
  if (now.readyT > w.readyT) play('critReady');
  /* 조준원이 모이는 소리: 모이는 동안만. 마우스를 조금 흔든 것으로는 끊지 않음 */
  if (now.aiming && now.bloom < w.bloom) { still = 0; if (!shrink && now.bloom > 0.15) shrink = play('aimShrink', { off: (1 - now.bloom) * 0.5 }) || {}; }
  else if ((still += dt) > 0.07 || !now.aiming || now.bloom > w.bloom + 0.1) { if (shrink && shrink.stop && now.readyT <= w.readyT) shrink.stop(0.04); shrink = null; }
  /* 무기 */
  if (now.weapon !== w.weapon) { play(now.weapon === 2 ? 'toSabre' : 'toRifle'); if (now.weapon === 2) play('bladeOn', { at: 0.12 }); }
  const hum = !S.scene && !gone; /* 정적이어야 할 때는 이어지는 소리를 모두 끔 */
  hold('bladeHum', now.weapon === 2 && hum, { db: ON.rest && now.rest ? -4 : 0 });
  if (now.guard && !w.guard) play('guardUp');
  if (now.swing && now.swing !== w.swing) { spin = now.swing.d.spin ? play('spin') : null; swung = spin || play('swing', { take: now.swing.i }); if (ON.look && STAGES.saber) { const s = now.swing, t = s.d.t; if (grassy(S.x + Math.cos(s.a) * 44, S.y + Math.sin(s.a) * 44)) play('grassCut', { at: s.d.spin ? t * 0.3 : 0.05, db: s.d.spin ? 2 : 0 }); if (s.d.spin) { play('groundCrack', { at: t * 0.34, db: -5 }); if (STAGES.strike) play('settle', { db: 1 }); } } }
  if (!now.swing && w.swing && spin && w.swing.t < w.swing.d.t * SPUN) { spin.stop(0.1); spin = null; }
  /* 막음, 맞음, 패링 */
  if (now.parryA !== w.parryA) {
    if (w.late && !now.late) { if (hurt) hurt.stop(0.012); play('hurt', { rev: 0.13, db: -3, take: 0 }); } /* 늦은 패링: 맞은 소리가 되감김 */
    play('parry'); if (w.late && !now.late) shut(false); praise();
  } else if (now.hp < w.hp && !crashed) hurt = play(now.shoveA !== w.shoveA ? 'block' : w.hp - now.hp >= Q.heavy ? 'heavyHurt' : 'hurt');
  if (now.hp <= w.hp - Q.heavy) shut();
  if (now.wear > w.wear) play('wear', { take: now.wear - 1, at: 0.09 }); /* 맞은 소리와 겹치지 않게 조금 뒤에 */
  if (now.healA !== w.healA && now.healA >= 0) play('heal');
  for (const n of [1, 2, 3]) hold('wearLoop', now.wear === n && S.t - S.healA > Hero.HEAL && hum, { take: n - 1 });
  /* 대시와 부스트 */
  if (now.dashCd > w.dashCd + 0.05) play('dash');
  if (now.boost && !w.boost) { play('start'); swish = 0.1; if (ON.look && STAGES.wing) play('feather', { at: 0.03 }); }
  if (now.boost && w.boost && w.pow < RAM_AT && now.pow >= RAM_AT) play('ready');
  const v = hypot(S.vx, S.vy), fastU = clamp((v - DATA.player.boost) / max(1, DATA.player.boostMax - DATA.player.boost), 0, 1);
  if (!ON.engine) hold('loop', now.boost, { rate: 0.82 + 0.3 * fastU, fade: 0.16 });
  else { /* 빠르기는 낮은 층과 높은 층의 섞임, 힘은 고음이 열리는 정도 */
    const push = clamp((now.pow > w.pow + 0.0005 ? 1 : Q.engine.cruise) + abs(S.turnS) * 0.5, 0, 1), [a, b] = Q.engine.low, high = a * (b / a) ** push, mix = 0.25 + 0.75 * fastU;
    hold('loop', now.boost, { rate: 0.9 + 0.16 * fastU, db: 20 * Math.log10(Math.cos(mix * 0.9)) - 2 * (1 - push), high, fade: 0.2 }); hold('loopHigh', now.boost, { rate: 0.86 + 0.24 * fastU, db: 20 * Math.log10(Math.sin(mix * 1.2)) - 5 - 3 * (1 - push), high: high * 1.3, fade: 0.12 });
  }
  const bent = turning; turning = now.boost && abs(S.turnS) > (turning ? 0.25 : 0.5); hold('turn', turning);
  if (w.boost && !now.boost && S.slide > 0.3) play('brake');
  if (ON.settle) { const s = !now.boost && S.slide > 0.02; if (sliding && !s && !now.boost && !(now.dash > 0)) play('settle', { at: 0.03 }); sliding = s; const q = now.dash > 0; if (dashed && !q && !now.boost) play('settle', { at: 0.04, db: -4 }); dashed = q; if (bent && !turning && now.boost) play('settle', { at: 0.03, db: -5 }); }
  if (now.boost && (swish -= dt) <= 0 && grassy(S.x, S.y)) { play('grassBrush'); swish = 0.28; }
  const fast = now.boost || now.dash > 0, turned = w.dx * now.dx + w.dy * now.dy; wall -= dt;
  if (fast && now.touch && !w.touch && wall <= 0 && (now.dash > 0 || turned < 0.9)) { play(now.touch === 'rock' && now.boost ? 'rockHit' : 'wallBump'); if (ON.matter) play('matStone'); play('pebbles', { at: 0.22 }); wall = 0.35; }
  scrapeT = now.boost && now.touch ? scrapeT + dt : 0; hold('wallScrape', scrapeT > 0.1);
  /* 발걸음: fx/tread.js 와 같은 박자 */
  if (S.moving && v >= 40 && !fast && !(S.slide > 0)) {
    const slow = S.weapon === 1 && (S.rmb || S.t - S.fireA < 0.6) || S.guard, n = floor(S.run / GAIT[slow ? 'tread' : S.weapon === 2 ? 'ninja' : 'run'] * 2);
    if (foot !== null && n !== foot) play(grassy(S.x, S.y) ? 'stepGrass' : 'stepStone'); foot = n;
  } else foot = null;
}
/* 쓰러짐: 음악을 바로 끊고, 무너지는 소리만 남김. 빛이 꺼진 뒤에는 아무 소리도 없음 */
function falling(w, now) {
  if (!w.dead) { if (ON.free) loadSong('2'); Music.stop(0.04); noLoops(0.05); hits = []; if (!w.late) play('heavyHurt'); }
  if (cross(w.deadT, now.deadT, 0.13)) play('knees'); if (cross(w.deadT, now.deadT, 0.42)) play('hand'); if (cross(w.deadT, now.deadT, 0.78)) play('lightOut');
}

/* ---------- 일반 적 ---------- */
const near = e => hypot(e.x - S.x, e.y - S.y);
function others(w, now, dt) {
  let walker = null; const rolling = {}, here = new Set(S.foes); for (const [e, o] of foes) if (!here.has(e) && !e.phase) { if (o.aim) o.aim.stop(0.04); if (o.rush) o.rush.stop(0.12); }
  for (const e of S.foes) {
    if (e.phase) continue; const o = foes.get(e), F = Q.foes[e.kind] || {}, at = { x: e.x, y: e.y, cut: low(e), back: back(e) }; if (!o) continue;
    if (o.drop > 0 && e.drop <= 0) play('drop', at);
    if (e.state !== o.state) {
      if (o.aim) { if (e.shotAt === o.shotAt && e.state !== 'rush') o.aim.stop(0.03); o.aim = null; }
      if (e.state === 'wind' && F.aim) o.aim = play(F.aim, { ...at, back: false, full: true });
      if (e.state === 'rush' && F.rush) o.rush = play(F.rush, at);
    }
    if (e.shotAt !== o.shotAt && F.shot) play(F.shot, at);
    if (e.push > (o.push || 0) + 0.2) play('shove', at);
    if (e.stun > o.stun + 0.3) {
      if (o.rush && o.rush.stop) o.rush.stop(0.1);
      if (o.fly > 0 && !(e.fly > 0)) { play('slam', at); play('pebbles', { at: 0.35, ...at }); } else if (o.state === 'rush' && now.parryA === w.parryA && F.crash) play(F.crash, at);
      play('stunned', { at: 0.15, ...at });
    }
    const d = hypot(e.x - o.x, e.y - o.y), walks = e.state === 'move' && !(e.drop > 0) && !(e.stun > 0) && !(e.fly > 0);
    if (F.step && walks && (!walker || near(e) < near(walker))) walker = e;
    if (walks) o.far = (o.far || 0) + d;
    if (F.wheel && walks && d > dt * 20 && (!rolling[F.wheel] || near(e) < near(rolling[F.wheel]))) rolling[F.wheel] = e;
  }
  /* 걸음은 가장 가까운 한 대만, 가까이 왔을 때만 */
  if (walker) { const o = foes.get(walker); if (o.far > 30) { o.far = 0; if (near(walker) < 190) play(Q.foes[walker.kind].step, { x: walker.x, y: walker.y, cut: low(walker), back: back(walker) }); } }
  for (const k in Q.foes) { const id = Q.foes[k].wheel; if (id) { const e = rolling[id]; hold(id, !!e, e ? { x: e.x, y: e.y, db: -min(8, near(e) / 60) } : {}); } }
}

/* ---------- 탄 ---------- */
function flying(w) {
  for (const b of S.shots) {
    const o = shots.get(b); if (!o) continue;
    if (b.mine && !o.mine) { play('reflect', { x: b.x, y: b.y }); continue; } if (b.mine) continue;
    const d = hypot(b.x - S.x, b.y - S.y); if (!o.passed && d > o.d && d < 62) { o.passed = true; if (S.hp === w.hp) play('nearMiss', { x: b.x, y: b.y }); }
  }
  for (const [b] of shots) if (b.gone && !S.shots.includes(b) && (b.x < 26 || b.y < 94 || hypot(b.x - S.x, b.y - S.y) > 26) && ![...foes.keys()].some(e => b.mine && hypot(b.x - e.x, b.y - e.y) < KIND[e.kind].r + 14)) { play('shotStone', { x: b.x, y: b.y }); if (ON.matter && b.mine) play('matStone', { x: b.x, y: b.y, db: -3 }); }
}
/* 터지는 소리: 화면이 멈추면 폭발도 그만큼 늦어지므로, 정해 둔 시간이 아니라 불꽃이 터지는 프레임을 보고 냄 */
let flips = 0, learned = null;
function bursts() {
  for (const q of S.wrecks) {
    const at = { x: q.x, y: q.y, full: true }, f = Q.burst[q.how], boss = q.kind === 'boss' && q.how === 'gone'; if (!f && !boss) continue;
    if (f && f.once) { if (!blasts.has(q)) { blasts.set(q, true); play(f.id, at); } continue; }
    let o = blasts.get(q);
    if (!o) {
      blasts.set(q, o = { take: flips++ % 2, done: false });
      /* 베인 소리는 바로, 폭주하며 차오르는 소리는 멈춤이 풀린 뒤부터 */
      if (f) play(f.id, { ...at, take: o.take, at: q.how === 'overload' ? max(0, S.stop) : 0, end: f.at - 0.03, fade: 0.02 }); else if (blastOf(q)) play('bang', { ...at, ...Q.rumble });
    }
    const b = boss && blastOf(q);
    if (!o.done && (f ? q.step : !b || b.t >= b.hold)) { o.done = true; f ? play(f.id, { ...at, take: o.take, off: f.at - 0.008 }) : play('bang', at); }
  }
}
/* 잔해가 땅에 튐: 한 잔해에 세 번까지, 점점 작게 */
function debris() {
  for (const q of S.wrecks) {
    if (q.age > 1.6) continue; const o = wrecks.get(q) || { n: 0, t: -1, up: new Map() }; wrecks.set(q, o); if (o.n > 2) continue;
    for (const p of q.bits) { const v = o.up.get(p); o.up.set(p, p.vz); if (v < -90 && p.vz >= 0 && q.age - o.t > 0.12 && o.n < 3) { play('scrap', { x: p.x, y: p.y, db: -3 * o.n }); o.n++; o.t = q.age; } }
  }
}

/* ---------- 보스. 돌려주는 값이 참이면 완전한 정적 ---------- */
function boss(w, now) {
  if (S.scene) {
    const a = w.scene ? w.sceneT : 0, b = now.sceneT, q = S.scene, at = { x: q.wx, y: q.wy }; if (Music.now && b < 1.6) Music.stop(0.4);
    if (cross(a, b, 0.7)) play('pierceWall', at);
    if (cross(a, b, 1.6)) { play('wallBreak', at); Music.play('4', { lv: 1 }); }
    if (cross(a, b, 1.75)) play('bossSlide', at); if (cross(a, b, 2.6)) play('eyesOn', at);
  }
  const e = isBoss() || [...foes.keys()].find(q => q.done), o = e && (foes.get(e) || { state: '', age: -1, stun: 0, fell: 10, fall: e.v.fall }), at = e && { x: e.x, y: e.y, full: true };
  if (cross(w.spearT, now.spearT, 1.35) && S.spear) play('spear', { x: S.spear.x1, y: S.spear.y1 });
  const on = e && !e.done && e.hp > 0 && !(S.scene && S.scene.t < 2.6), run = on && e.phase === 1, wild = on && e.phase === 2;
  hold('bossEngine', run && !['shoot', 'molt'].includes(e.state), { ...at, fade: 0.25 }); hold('bossDrill', run && ['aim', 'rush', 'enter'].includes(e.state) && !(e.stun > 0), { ...at, fade: 0.25 });
  hold('rageLoop', wild && ['aim', 'rush', 'back'].includes(e.state) && !e.last, { ...at, fade: 0.1 }); hold('emberLoop', wild && e.state === 'heat', at);
  if (!e) return; foes.set(e, o);
  const came = s => e.state === s && (o.state !== s || e.age < o.age), age = t => o.state === e.state && cross(o.age, e.age, t), end = o.state === 'rush' && (e.state !== 'rush' || e.age < o.age);
  if (end) {
    if (o.rush && o.rush.stop) o.rush.stop(0.22); o.rush = null;
    if (o.left > 1 && e.left > 0.5 && ['aim', 'back', 'rest', 'heat'].includes(e.state) && !(e.stun > 0)) { play('bossWall', at); play('pebbles', { at: 0.35, ...at }); }
  }
  if (o.aim && e.state !== 'aim') { if (e.state !== 'rush') o.aim.stop(0.03); o.aim = null; }
  if (came('aim')) { o.aim = play(ON.wild && e.phase === 2 ? 'aimWild' : 'aim', { off: max(0, 0.7 - e.t), ...at }); }
  if (came('rush')) { if (e.last) { play('final', at); fought = true; Music.level(2); /* 음악은 멈추지 않고 이어짐 */ } else o.rush = play(ON.wild && e.phase === 2 ? 'rushWild' : 'rush', at); }
  if (e.state === 'rush') {
    if (e.shots > (o.shots || 0) && e.phase === 2 && !e.last && o.state === 'rush') play('sideShots', at);
    const rock = e.last && ROCKS.some(r => abs(r.x - e.x) + abs(r.y - e.y) < 260 && gap(r, e.x, e.y) < 26); if (rock && !o.rock) play('smashRock', at); o.rock = rock;
  } else o.rock = false;
  if (came('back')) o.back = play('bossBack', { off: max(0, 0.65 - e.t), ...at });
  if (came('heat')) { play('steam', { at: 0.2, ...at }); Music.level(0); }
  if (came('shoot')) play('rise', at);
  if (e.state === 'shoot' || o.state === 'shoot') { const n = S.shots.filter(b => !shots.has(b) && b.from === 'boss' && !b.mine).length, one = e.shotAt !== o.shotAt; if (one) play('bossShot', at); if (n > (one ? 1 : 0)) play('bossFan', at); }
  if (e.v.fall !== o.fall && e.stun > 0) { play('topple', at); play('bossFall', { at: 0.25, ...at }); }
  if (o.stun > 0.5 && e.stun <= 0.5 && e.stun > 0 && e.phase === 1) play('bossUp', at);
  if (e.fell.filter(t => t >= 0).length > o.fell && e.hp > 0) play('plateOff', at);
  if (came('molt')) { Music.stop(0.05); play('kneel', at); loadSong('5'); }
  if (ON.gap) vacuum(e.state === 'molt' && e.age >= BURST - Q.gap && e.age < BURST || e.state === 'die' && e.age >= BANG - Q.gap && e.age < BANG);
  if (e.state === 'molt' && age(BURST)) { play('molt', at); Music.play('5', { lv: 1 }); fought = false; }
  if (came('die')) { if (ON.finale) play('finale', { at: Music.next() }); Music.stop(0.05); noLoops(0.05); gone = true; play('fatal', at); play('drillStop', at); }
  if (e.state === 'die') { if (age(LIGHT)) play('leak', at); }
  if (Music.now && ['4', '5'].includes(Music.now.k) && e.hp > 0 && !['heat', 'molt'].includes(e.state) && !(e.state === 'rush' && e.last)) {
    const top = KIND.boss.hp * (e.phase === 1 ? 1 : KIND.boss.half), low = e.phase === 1 ? KIND.boss.hp * KIND.boss.half : 0; const last = fought || e.hp <= low + (top - low) * Q.bossMore; Music.level(last || ON.answer && S.t < open ? 2 : 1); Music.theme(e.phase === 2 && last);
  }
}
