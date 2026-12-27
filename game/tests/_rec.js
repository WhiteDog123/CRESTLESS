// 진짜 소리 엔진을 계산으로 돌려 싸움 하나를 녹음. tools/record.mjs 가 부름. 주소의 rec 길이(초), case 장면
import { kit, F } from './_kit.js';
import { fighter, fixed } from './_fight.js';
export default async function (G) {
  const { S, Sound, step, hitFoe, dash, note } = G, K = kit(G), q = new URLSearchParams(location.search), sec = +q.get('rec'), name = q.get('case'), { ac, bufs } = Sound.inside(), eng = await import('../src/sound/engine.js');
  await eng.loadAll(); await Promise.all(['2', '4', '5'].map(k => eng.loadSong(k)));
  /* 한 갈래만 남기고 나머지 파일을 빈 소리로 바꿈. 누르는 정도는 그대로라 섞였을 때의 크기가 나옴 */
  const solo = q.get('solo'), warn = f => /^(aaa-)?(turretAimB?|rollerAimB?|aim|aimWild)-\d/.test(f), song = f => f.includes('bgm-'), keep = { warn, rest: f => !warn(f), music: song }[solo];
  if (keep) for (const [f, b] of bufs) if (!keep(f)) bufs.set(f, ac.createBuffer(1, b.length, b.sampleRate));
  const back = fixed(), hand = fighter(G), hit = (e, d, t) => { K.face(e); hitFoe(e, d, 0, 100, t); }, marks = [];
  const alone = (kind, dx, o) => { const e = K.foe(kind, dx, { cd: 99, ...o }); S.hp = 100; return e; }, at = (T, t) => T <= t && T + F > t;
  const start = w => { G.restart(w); S.keys.clear(); S.on = true; hand.begin(); };
  const quiet = () => { S.wave = 1; S.hold = true; };
  let e = null, seen = null; const CASE = {
    wave1: { set: () => start(0), go: (i, T) => hand.move(i, T) }, wave4: { set: () => start(3), go: (i, T) => hand.move(i, T) }, boss: { set: () => start(4), go: (i, T) => hand.move(i, T) },
    /* 흉폭화한 보스의 마지막 구간부터 최후까지 */
    last: { set: () => { e = K.boss(2, { hp: 8, state: 'aim', t: 0.35 }); S.inv = 0; eng.Music.play('5', { lv: 2 }); }, go: (i, T) => { S.hp = 100; if (T < 7.5) { S.inv = 1; if (i % 40 === 0) S.x += (e.x > S.x ? -1 : 1) * 20; } if (at(T, 8.5)) { e.hp = 1; e.stun = 0; e.state = 'heat'; e.t = 9; hit(e, 9, 'cut'); } } },
    /* 다섯 가지 베기: 포탑, 돌격기, 보스 */
    matter: { set: () => { e = alone('shoot', 60, { hp: 99 }); quiet(); S.weapon = 2; }, go: (i, T) => { S.hp = 100; for (const [n, [kind, t0]] of [['shoot', 0.5], ['charge', 3], ['boss', 5.5]].entries()) { if (at(T, t0 - 0.3) && n) { if (kind === 'boss') { S.hold = false; e = K.boss(1, { state: 'rest', t: 99, stun: 9 }); } else e = alone(kind, 60, { hp: 99 }); quiet(); S.weapon = 2; } for (const d of [0, 0.35, 0.7]) if (at(T, t0 + d)) { S.weapon = 2; K.face(e); e.x = S.x + (kind === 'boss' ? 85 : 60); e.y = S.y; S.lmb = 0.1; } } } },
    /* 다가오는 탄과 돌진을 사벨로 막기 */
    tell: { set: () => { e = alone('shoot', 260, { hp: 99 }); quiet(); S.weapon = 2; }, go: (i, T) => { S.hp = 100; S.weapon = 2; for (const t of [0.6, 3.1]) { if (at(T, t)) { e = alone(t < 2 ? 'shoot' : 'charge', t < 2 ? 250 : 200, { state: 'wind', t: t < 2 ? 0.45 : 0.6 }); quiet(); S.weapon = 2; } } if (e) { const near = S.shots.some(b => !b.mine && Math.hypot(b.x - S.x, b.y - S.y) < 58) || e.state === 'rush' && Math.hypot(e.x - S.x, e.y - S.y) < 95; if (near && S.parryT <= 0) { K.face(e); K.mouse(2, true); K.mouse(2, false); } } } },
    /* 뜰: 가운데서 쏘고, 담 옆에서 쏘고, 먼 적이 터짐 */
    room: { set: () => { e = alone('charge', 150); quiet(); S.weapon = 1; }, go: (i, T) => { S.hp = 100; S.ammo = 3; S.weapon = 1; if (at(T, 0.5) || at(T, 1.7)) S.lmb = 0.1; if (at(T, 3)) { S.foes = []; S.x = G.EDGE.x0 + 4; S.shots = []; } if (at(T, 3.3) || at(T, 4.5)) S.lmb = 0.1; if (at(T, 5.8)) { S.x = 1020; S.y = 1000; e = alone('shoot', 330, { hp: 1 }); quiet(); hit(e, 9, 'bullet'); } } },
    /* 부스트: 밟고, 버티고, 꺾고, 놓기 */
    boost: { set: () => { alone('shoot', 900); S.foes = []; quiet(); }, go: (i, T) => { S.hp = 100; if (at(T, 0.4)) { K.key('KeyD'); K.key('Space'); } if (at(T, 1.6)) { K.key('KeyD', false); K.key('KeyA'); } if (at(T, 2.6)) { K.key('KeyA', false); K.key('KeyD'); } if (at(T, 3.5)) { K.key('Space', false); K.key('KeyD', false); } } },
    /* 크게 맞고, 위태로워지고, 회복 */
    hurt: { set: () => { start(3); }, go: (i, T) => { S.foes = []; S.left = { shoot: 9 }; S.hold = true; S.inv = 0; S.hp = T < 3 ? 100 : S.hp; if (at(T, 3)) G.takeHit(0, 30, 45); if (at(T, 5)) { S.inv = 0; G.takeHit(0, 52, 45); } if (at(T, 8.5)) { S.hp = 100; S.healA = S.t; } } },
    /* 무거운 사건: 보스가 넘어짐 */
    fall: { set: () => { e = K.boss(1, { n: 2, state: 'rush', left: 400, ran: 0 }); e.x = S.x + 140; eng.Music.play('4', { lv: 1 }); }, go: (i, T) => { S.hp = 100; if (T < 1.2 && !e.stun) { S.weapon = 2; S.parryT = 0.2; K.face(e); } } },
    molt: { set: () => { e = K.boss(1, { hp: 21, state: 'rest', t: 9 }); S.inv = 9; eng.Music.play('4', { lv: 2 }); }, go: (i, T) => { S.hp = 100; S.inv = 1; if (at(T, 1)) hit(e, 2, 'cut'); } },
  };
  const c = CASE[name]; if (!c) throw new Error('없는 장면: ' + name); c.set(); eng.setVolume();
  let i = 0, broke = null; const fail = x => { broke ??= x; }; const frame = () => { const T = i * F; S.on = true; c.go(i, T); step(F); try { Sound.frame(F); } catch (x) { throw new Error(x.stack + JSON.stringify([name, T, S.cx, S.cy, S.x, S.foes.map(e => [e.kind, e.x, e.y, e.state, e.hp])])); } if (S.stop > 0.05 && marks.at(-1) !== 'x') marks.push(+T.toFixed(2)); i++; };
  const next = () => { const t = i * F; if (t < sec - 0.02) ac.suspend(Math.max(t, 0)).then(() => { try { frame(); next(); } catch (x) { fail(x); } ac.resume(); }); };
  frame(); next(); const b = await ac.startRendering(); back(); if (broke) throw broke; note(JSON.stringify({ name, frames: i, peak: Math.max(...[0, 1].map(k => b.getChannelData(k).reduce((a, v) => Math.max(a, Math.abs(v)), 0))) }));
  const f = new Float32Array(b.length * 2); for (const k of [0, 1]) { const d = b.getChannelData(k); for (let n = 0; n < d.length; n++) f[2 * n + k] = d[n]; }
  await fetch('/png/' + encodeURIComponent(q.get('key')), { method: 'POST', body: f.buffer });
}
