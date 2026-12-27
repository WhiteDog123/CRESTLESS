// 소리: 일이 일어난 순간에 맞는 소리가 한 번씩 나는지, 정적과 음악의 층이 맞는지, 규칙을 바꾸지 않는지
import { kit, F } from './_kit.js';
import { blastOf } from '../src/fx/blast.js';
import { setAll } from '../src/sound/stages.js';
export default function (G) {
  setAll(false); /* 개선 단계를 모두 끄면 예전과 같은 소리. 단계마다의 검사는 sound-stages.js */
  const { S, Sound, step, draw, check, note, dash, slash, hitFoe, takeHit, Boss } = G, { calm, boss, foe, key, face, mouse } = kit(G), { log, loops, Music } = Sound;
  const go = (t, f) => { for (let i = 0; i < Math.round(t / F); i++) { step(F); Sound.frame(F); if (f) f(); } };
  const ids = () => log.map(v => v.id), clear = () => { log.length = 0; }, n = id => ids().filter(k => k === id).length;
  const has = (what, ...want) => { const got = ids(); for (const id of want) check(`${what}: ${id}`, got.filter(k => k === id).length === 1, `${got.filter(k => k === id).length}번. 난 소리: ${got.join(' ')}`); };
  const none = (what, ...not) => { for (const id of not) check(`${what}: ${id} 없음`, !n(id), ids().join(' ')); };
  const quiet = () => { calm(); S.hold = true; S.foes = []; go(0.3); clear(); };

  /* 웨이브와 음악의 층 */
  G.restart(0); S.on = true; S.keys.clear(); clear(); go(0.1); has('시작', 'waveStart'); check('웨이브 1의 음악', Music.now && Music.now.k === '2' && Music.now.lv === 1, JSON.stringify(Music.now));
  S.left = {}; S.foes = []; clear(); go(0.2); has('웨이브 끝', 'waveEnd'); check('쉬는 동안 바탕만', Music.now.lv === 0); S.hp = 60; go(2.2); check('웨이브 2는 두 층', S.wave === 1 && Music.now.lv === 2, S.wave + ' ' + JSON.stringify(Music.now)); has('웨이브 2', 'waveStart', 'heal');

  /* 라이플 */
  const gun = 'rifle', round = id => Math.floor(log.find(v => v.id === id).take / 2);
  quiet(); S.weapon = 1; S.ammo = 3; S.lmb = 0.1; go(0.5); has('사격', gun); check('첫 발의 소리', round(gun) === 0); clear(); S.lmb = 0.1; go(0.5); has('둘째 발', gun); check('둘째 발의 소리', round(gun) === 1);  clear(); S.lmb = 0.1; go(0.1); has('마지막 탄', gun, 'lastRound', 'reloadStart'); check('마지막 발의 소리', round(gun) === 2); mouse(0, true); go(0.05); has('재장전 중 방아쇠', 'dryFire'); go(1.3); has('재장전', 'reloadDone');
  quiet(); S.rmb = true; go(0.8); has('조준', 'aimStart', 'aimShrink', 'critReady'); S.lmb = 0.1; go(0.05); has('치명타', 'crit'); none('치명타', gun, 'aimShot'); S.rmb = false;

  /* 적: 속성마다 맞는 소리와 죽는 소리 */
  for (const [type, hit, kill] of [['cut', 'hitCut', 'killCut'], ['bullet', 'hitBullet', 'killBullet'], ['impact', 'hitImpact', 'killImpact']]) { let e = foe('charge', 150, { cd: 99 }); go(0.1); clear(); hitFoe(e, 1, 0, 100, type); go(0.05); has(type, hit); clear(); hitFoe(e, 99, 0, 100, type); go(0.05); has(type + ' 파괴', kill); }
  /* 늦게 터지는 죽음: 화면이 더 멈춰도 폭발음은 불꽃과 같은 프레임 */
  for (const [type, id] of [['cut', 'killCut'], ['impact', 'killImpact']]) for (const stop of [0, 0.12]) { quiet(); S.wrecks.length = 0; const e = foe('charge', 150, { cd: 99 }); go(0.05); clear(); hitFoe(e, 99, 0, 100, type); S.stop = Math.max(S.stop, stop); let late = -1, seen = null; go(1, () => { const w = S.wrecks[0], v = log.filter(v => v.id === id); if (w && w.step && late < 0) { late = v.length; seen = v; } }); check(`${type} 폭발음이 불꽃과 함께 (멈춤 ${stop})`, late === 2 && n(id) === 2 && seen[1].off > 0 && seen[0].take === seen[1].take, late + ' ' + JSON.stringify(log.filter(v => v.id === id))); }
  let e = foe('shoot', 200, { state: 'wind', t: 0.45 }); go(0.02); e.state = 'move'; go(0.05); clear(); e.state = 'wind'; e.t = 0.45; go(0.3); has('포탑 예고', 'turretAim'); go(0.3); has('포탑 사격', 'turretShot');
  S.weapon = 2; S.face = 0; clear(); for (let i = 0; i < 200 && !n('parry'); i++) { S.parryT = 0.2; face(e); go(F); } has('탄을 패링', 'parry', 'reflect'); none('패링', 'hurt', 'heavyHurt', 'block');
  e = foe('charge', 60, { state: 'wind', t: 0.1, cd: 99 }); S.hp = 80; go(0.02); clear(); S.inv = 0; go(0.4); has('돌진에 맞음', 'rollerRush', 'heavyHurt', 'wear');

  /* 포탑이 여럿이어도 발소리는 가까운 한 대만, 멀면 나지 않음 */
  const march = far => { quiet(); S.foes = []; for (let i = 0; i < 5; i++) foe('shoot', far + i * 8, { cd: 99, state: 'move' }); go(0.05); clear(); const all = [...S.foes]; for (let i = 0; i < 120; i++) { for (const o of all) { o.x += 0.6; } go(F); S.hp = 100; if (i === 60) for (const o of all) o.x -= 36; } return n('turretStep'); };
  { const a = march(100), b = march(320); check('포탑 발소리는 적게', a > 0 && a <= 5, a); check('먼 포탑은 발소리 없음', b === 0, b); }

  /* 늦은 패링은 되감기 */
  quiet(); S.weapon = 2; S.rmb = false; S.hp = 100; go(0.05); clear(); takeHit(S.face, 12, 20, () => {}); go(F); has('맞음', 'hurt'); G.S.lastGuard = -9; mouse(2, true); go(F); const back = log.filter(v => v.rev); check('늦은 패링은 되감기', back.length === 1 && n('parry') === 1, JSON.stringify(ids())); check('맞은 소리가 끊김', log[0].cut !== undefined); mouse(2, false);

  /* 이동 */
  quiet(); S.keys.clear(); key('KeyD'); go(1.2); check('발걸음', n('stepGrass') + n('stepStone') >= 5 && n('stepGrass') + n('stepStone') <= 9, n('stepGrass') + n('stepStone')); clear(); key('Space'); go(0.6); has('부스트', 'dash', 'start'); check('부스트 유지음', [...loops.keys()].some(k => k === 'loop0'), [...loops.keys()].join()); key('Space', false); key('KeyD', false); go(0.1); check('떼면 유지음이 꺼짐', ![...loops.keys()].includes('loop0'));

  /* 쓰러짐: 음악과 이어지는 소리가 모두 끊김 */
  quiet(); S.hold = false; Music.play('2', { lv: 1 }); S.hp = 5; S.inv = 0; S.weapon = 1; takeHit(0, 25, 45); go(F); check('쓰러지면 음악이 끊김', !Music.now); check('이어지는 소리도 끊김', loops.size === 0, [...loops.keys()].join()); go(1.2); has('쓰러짐', 'heavyHurt', 'knees', 'hand', 'lightOut'); clear(); go(1); check('빛이 꺼진 뒤 정적', !log.length && !loops.size, ids().join()); G.restart(); go(F); has('다시 시작', 'restart'); check('음악도 다시', Music.now && Music.now.k === '2');

  /* 보스: 등장 → 정적 → 벽 */
  G.restart(4); S.keys.clear(); clear(); go(0.45); check('보스 앞에서는 음악 없음', !Music.now); go(1.5); has('창끝', 'pierceWall'); none('창끝', 'wallBreak'); check('벽이 터지기 전 정적', !Music.now && !loops.size, [...loops.keys()].join()); go(2); has('벽', 'wallBreak', 'bossSlide', 'eyesOn'); check('첫 박', Music.now && Music.now.k === '4');
  let b = boss(1, { hp: 39 }); go(0.05); clear(); hitFoe(b, 1, 0, 0, 'bullet'); go(F); has('총탄을 튕김', 'deflect'); b.stun = 0; hitFoe(b, 25, 0, 0, 'cut'); go(0.1); has('흉폭화', 'kneel'); check('무릎 꿇으면 음악이 멎음', !Music.now); go(0.9); has('장갑이 터짐', 'molt'); check('흉폭화의 음악', Music.now && Music.now.k === '5');
  /* 흉폭화 한 바퀴. 마지막 돌진 앞에서도 음악은 끊기지 않고 이어짐 */
  let still = 0, bad = ''; clear(); go(14, () => { S.inv = 1; S.stop = 0; if (b.state === 'still') { still++; if (!Music.now) bad += '끊김 '; } if (b.state === 'heat') S.heatLv = Music.now && Music.now.lv; else if (S.heatLv === 0 && b.state === 'aim' && S.backLv === undefined) S.backLv = Music.now && Music.now.lv; });
  check('마지막 돌진 앞에서도 음악이 이어짐', still > 40 && !bad, still + ' ' + bad); for (const id of ['aim', 'rush', 'sideShots', 'bossBack', 'final', 'steam']) check('흉폭화 돌진: ' + id, n(id) > 0, [...new Set(ids())].join(' ')); check('과열이면 바탕만', S.heatLv === 0, S.heatLv); check('과열이 끝나면 곧바로 돌아옴', S.backLv === 2, S.backLv); delete S.heatLv; delete S.backLv;
  b = boss(2, { state: 'heat', t: 2, hp: 2 }); go(0.05); clear(); hitFoe(b, 5, 0, 0, 'cut'); go(0.3); has('죽음', 'fatal', 'drillStop'); check('죽으면 음악과 이어지는 소리가 멎음', !Music.now && !loops.size, [...loops.keys()].join()); { let fire = null, w = null; go(5.6, () => { w = w || S.wrecks.find(q => q.kind === 'boss'); const o = w && blastOf(w); if (o && fire === null && o.t >= o.hold) fire = log.length && log.at(-1); }); const [low, bang] = ['low', ''].map(k => log.filter(v => v.id === 'bang' && !!v.low === !!k)); has('폭발', 'leak', 'spear'); check('정적에 낮은 울림 한 번, 폭발음 한 번', low.length === 1 && bang.length === 1, low.length + ' ' + bang.length); check('폭발음은 불꽃과 같은 프레임', fire && fire === bang[0], fire && fire.id); check('울림은 정적의 시작에', bang[0].t - low[0].t > 0.1 && bang[0].t - low[0].t < 0.25, bang[0].t - low[0].t); } check('폭발 뒤에도 음악 없음', !Music.now || S.wave !== 4);
  b = boss(1, { n: 2, state: 'rush', left: 400, ran: 0 }); go(F); clear(); b.x = S.x + 120; for (let i = 0; i < 60 && !n('parry'); i++) { S.weapon = 2; S.parryT = 0.2; face(b); go(F); } has('넘어뜨림', 'parry', 'topple', 'bossFall');

  /* 소리가 규칙과 난수를 건드리지 않음 */
  const real = Math.random, play = on => { let seed = 9; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; G.restart(2); S.keys.clear(); S.on = true; S.t = 100; for (const k of ['lastGuard', 'parryA', 'shoveA', 'fireA', 'healA']) S[k] = -9; Object.assign(S, { hold: false, weapon: 1, rmb: false, face: 0, moved: 0, bloom: 1, dash: 0, dashCd: 0, fireCd: 0, swing: null, combo: 0, comboT: 0, parryT: 0, guard: false, dx: 1, dy: 0 }); for (let i = 0; i < 900; i++) { if (i % 60 === 0) S.lmb = 0.1; if (i % 90 === 0) dash(); S.hp = 100; step(F); if (on) Sound.frame(F); } const r = [seed, S.x, S.y, S.foes.map(e => [e.x, e.y, e.hp].join()).join('|')].join('/'); Math.random = real; return r; };
  play(true); const a = play(true), c = play(false); check('소리를 켜고 끈 결과가 같음', a === c, a.slice(0, 60) + ' / ' + c.slice(0, 60));
}
