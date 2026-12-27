// 소리 개선의 단계: 켜면 새 소리가 제때 나고, 끄면 나지 않는지. 규칙은 켜나 끄나 같은지
import { kit, F } from './_kit.js';
import { ON, setAll } from '../src/sound/stages.js';
import { fighter, fixed } from './_fight.js';
export default function (G) {
  const { S, Sound, step, check, hitFoe, KIND } = G, K = kit(G), { calm, foe, key, face } = K, boss = (...a) => { S.hold = false; return K.boss(...a); }, { log, loops, Music } = Sound, Q = G.DATA.sound;
  const go = (t, f) => { for (let i = 0; i < Math.round(t / F); i++) { step(F); Sound.frame(F); if (f) f(i * F); } }, clear = () => { log.length = 0; }, n = id => log.filter(v => v.id === id).length, ids = () => log.map(v => v.id).join(' ');
  const quiet = () => { calm(); S.hold = true; S.foes = []; go(0.3); clear(); }, only = (...k) => { setAll(false); for (const x of k) ON[x] = true; };
  /* 켰을 때 want 번, 껐을 때 0번 */
  const both = (what, k, id, act, want = 1) => { only(k); act(); const a = n(id), s = ids(); only(); act(); check(`${what}: 켜면 ${id}`, want === '>' ? a > 0 : a === want, `${a}번. ${s}`); check(`${what}: 끄면 ${id} 없음`, !n(id), ids()); };
  const strike = kind => () => { quiet(); const e = foe(kind, 60, { hp: 99, cd: 99 }); go(0.05); clear(); hitFoe(e, 1, 0, 100, 'cut'); go(0.05); };
  both('포탑의 재질', 'matter', 'matThin', strike('shoot')); both('돌격기의 재질', 'matter', 'matThick', strike('charge')); both('보스의 재질', 'matter', 'matBoss', () => { const e = boss(1, { state: 'rest', t: 9, stun: 3 }); go(0.05); clear(); hitFoe(e, 1, 0, 100, 'cut'); go(0.05); });
  both('파편', 'chips', 'chips', () => { strike('charge')(); }, S.stop >= Q.chips ? 1 : n('chips'));
  both('이어 때리기', 'chain', 'ring', () => { quiet(); const e = foe('charge', 60, { hp: 99, cd: 99 }); go(0.05); clear(); for (let i = 0; i < 3; i++) { hitFoe(e, 1, 0, 0, 'cut'); go(0.3); } }, 2);

  /* 패링 신호: 닿기 전에 한 번. 신호를 듣고 0.15초 안에 누르면 막힘 */
  for (const kind of ['shoot', 'charge']) { only('tell'); quiet(); const e = foe(kind, 200, { state: 'move', hp: 99, cd: 99 }); S.weapon = 2; go(0.02); clear(); e.state = 'wind'; e.t = kind === 'shoot' ? 0.45 : 0.6; let told = -1, hit = -1, hp = S.hp; go(2.2, t => { face(e); S.weapon = 2; if (told < 0 && n('tell')) told = t; if (hit < 0 && S.hp < hp) hit = t; }); check(`${kind} 패링 신호가 닿기 전에`, told > 0 && hit - told > 0.1 && hit - told < 0.26, `신호 ${told.toFixed(2)} 맞음 ${hit.toFixed(2)}`); check(`${kind} 신호는 한 번`, n('tell') === 1, n('tell')); }
  only('tell'); quiet(); { const e = foe('shoot', 200, { state: 'move', cd: 99 }); S.weapon = 1; go(0.02); clear(); e.state = 'wind'; e.t = 0.45; go(1.6, () => { S.weapon = 1; }); check('라이플을 들면 신호 없음', !n('tell'), ids()); }
  /* 여러 적이 있는 싸움에서도 신호가 쏟아지지 않음 */
  only('coming'); quiet(); { const e = foe('shoot', 260, { state: 'wind', t: 0.05, cd: 99 }); let on = false; go(1.2, () => { on ||= loops.has('incoming0'); }); check('다가오는 탄', on); go(0.6); check('지나가면 끊김', !loops.has('incoming0'), [...loops.keys()].join()); }

  /* 움직임 */
  both('날개', 'look', 'feather', () => { quiet(); S.keys.clear(); key('KeyD'); key('Space'); go(0.5); key('Space', false); key('KeyD', false); });
  both('갈라지는 땅', 'look', 'groundCrack', () => { quiet(); S.weapon = 1; S.ammo = 3; S.rmb = true; go(0.9); S.lmb = 0.1; go(0.05); S.rmb = false; });
  both('몸체의 울림', 'settle', 'settle', () => { quiet(); key('KeyD'); key('Space'); go(0.9); key('Space', false); key('KeyD', false); go(0.8); }, '>');
  only('settle'); quiet(); key('KeyD'); go(1); key('KeyD', false); check('걷기에는 몸체가 울리지 않음', !n('settle'), ids());
  only('engine'); quiet(); key('KeyD'); key('Space'); go(0.6); check('부스트의 높은 층', loops.has('loopHigh0')); key('Space', false); key('KeyD', false); go(0.3); check('떼면 함께 끊김', !loops.has('loopHigh0') && !loops.has('loop0'));

  /* 음악 */
  only('entry'); S.hold = false; G.restart(0); S.on = true; S.keys.clear(); go(0.6); check('첫 명중 전에는 바탕만', Music.now.lv === 0, JSON.stringify(Music.now)); { const e = S.foes[0] || G.spawn('shoot') || S.foes[0]; hitFoe(e, 0.1, 0, 0, 'cut'); go(0.05); check('첫 명중에 열림', Music.now.lv === Q.layers[0], JSON.stringify(Music.now)); }
  both('마지막 적', 'entry', 'closeHit', () => { S.hold = false; G.restart(0); S.on = true; go(0.3); clear(); S.left = {}; S.foes = []; go(0.2); });
  both('쉬는 뜰', 'rest', 'palace', () => { S.hold = false; G.restart(0); S.on = true; go(0.3); clear(); S.left = {}; S.foes = []; go(0.2); });
  only('answer'); S.hold = false; G.restart(1); S.on = true; S.keys.clear(); go(0.3); { const base = Music.now.lv; const e = foe('charge', 70, { hp: 99, cd: 99 }); S.wave = 1; go(0.05); const lv0 = Music.now.lv; for (let i = 0; i < 3; i++) { S.foes.length = 0; G.spawn('charge'); const o = S.foes[0]; o.drop = 0; o.x = S.x + 100; go(0.02); hitFoe(o, 99, 0, 100, 'cut'); go(0.05); } S.foes = [e]; go(0.02); check('잘 싸우면 한 층 열림', Music.now.lv === lv0 + 1, `${base} ${lv0} ${JSON.stringify(Music.now)}`); S.hp = 100; go(4.5, () => { S.hp = 100; }); check('두 마디 뒤 돌아옴', Music.now.lv === lv0, JSON.stringify(Music.now)); }
  both('보스의 끝', 'finale', 'finale', () => { const e = boss(2, { hp: 1, state: 'heat', t: 9 }); go(0.1); clear(); hitFoe(e, 99, 0, 100, 'cut'); go(0.3); });
  only('finale'); { const e = boss(2, { hp: 1, state: 'heat', t: 9 }); go(0.1); hitFoe(e, 99, 0, 100, 'cut'); go(0.3); check('화음이 울려도 음악은 끊김', !Music.now); }
  only('theme'); { const e = boss(2, { hp: KIND.boss.hp, state: 'aim', t: 9 }); Music.play('5', { lv: 1 }); S.inv = 9; go(0.2); e.hp = 6; go(0.2); check('마지막 구간에 시작 화면의 선율', Music.now && Music.now.theme === true, JSON.stringify(Music.now)); }
  both('흉폭화의 예고', 'wild', 'aimWild', () => { const e = boss(2, { state: 'heat', t: 9 }); S.inv = 9; go(0.05); clear(); e.state = 'aim'; e.t = 0.35; e.age = 0; go(0.05); });

  /* 켜나 끄나 싸움은 같음 */
  const fight = on => { setAll(on); const back = fixed(), hand = fighter(G); G.restart(3); S.keys.clear(); S.on = true; hand.begin(); for (let i = 0; i < 20 / F; i++) { hand.move(i, i * F); step(F); Sound.frame(F); } hand.end(); back(); return JSON.stringify([S.x, S.y, S.hp, S.kills, S.foes.map(e => [e.x, e.y, e.hp])]); };
  const a = fight(false), b = fight(true); check('규칙은 켜나 끄나 같음', a === b, a.slice(0, 80) + ' / ' + b.slice(0, 80));
  setAll(true);
}
