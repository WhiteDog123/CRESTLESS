// 보스의 순서와 박자, 탄 수, 패링, 래밍, 흉폭화, 죽음, 등장
// scene은 본게임. 실제로 들어가는 그대로를 검사함
import { kit, near } from './_kit.js';
export default function (G) {
  const { S, Boss, Ruin, check, note, hitFoe, draw } = G, { run, key, face, boss, calm } = kit(G), B = G.KIND.boss, last = G.WAVES.length - 1;
  /* 순간 정지를 뺀 게임 시계로 잰 시간 */
  const clock = (t, f) => { const t0 = S.t; run(t, f); return S.t - t0; };
  /* 등장 */
  G.restart(last); S.on = true; const x0 = S.x; run(0.6); check('등장 장면이 나옴', !!S.scene); key('KeyD'); let moved = 0; const te = run(5, () => { if (!S.scene) return false; moved = Math.max(moved, Math.abs(S.x - x0)); }); check('등장하는 동안 조작이 막힘', moved === 0, moved); check('등장 약 3.3초', near(te, 3.28, 0.1), te); S.keys.clear();
  let bad = 0; for (let k = 0; k < 30; k++) { calm(); do { S.x = 80 + Math.random() * 1880; S.y = 140 + Math.random() * 1780; } while (Ruin.rocks.some(r => Ruin.gap(r, S.x, S.y) < 18)); G.startWave(last); run(3.95); const e = S.foes[0]; if (Math.min(...Ruin.rocks.map(r => Ruin.gap(r, e.x, e.y))) < 20) bad++; } check('바위에 끼어 등장하지 않음', bad === 0, bad);
  /* 순서 */
  const order = (ph, secs) => { const e = boss(ph); let was = ''; const seq = [], t0 = S.t; run(secs, () => { S.inv = 9; S.x = 1020; S.y = 1000; if (e.state !== was) { seq.push([e.state, S.t - t0]); was = e.state; } }); return seq; };
  const one = order(1, 9), two = order(2, 9);
  check('페이즈 1 순서', one.map(q => q[0]).join(' ').startsWith('aim rush aim rush aim rush rest shoot aim'), one.map(q => q[0]).join(' '));
  check('페이즈 2 순서', two.map(q => q[0]).join(' ').startsWith('aim rush aim rush aim rush aim rush back still rush heat aim'), two.map(q => q[0]).join(' '));
  check('첫 돌진 0.7초 뒤', near(one[1][1], 0.7), one[1][1]); check('흉폭화의 첫 돌진 0.35초 뒤', near(two[1][1], 0.35), two[1][1]);
  /* 탄 수 */
  { const e = boss(1, { state: 'shoot' }); const all = new Set(); let fan = 0; run(3.9, () => { S.inv = 9; for (const s of S.shots) if (!all.has(s)) { all.add(s); if (Math.hypot(s.vx, s.vy) < 260) fan++; } }); check('사격: 겨눈 탄 9, 부채꼴 21', all.size - fan === 9 && fan === 21, `${all.size - fan}, ${fan}`); }
  /* 어느 돌진이든 패링하면 넘어짐 */
  for (const [ph, n, down] of [[1, 0, 1], [1, 1, 1], [1, 2, 1], [2, 1, 1], [2, 4, 1]]) { const e = boss(ph, { n, state: 'rush', left: 420, ran: 0, shots: 9, last: n === 4 }); S.weapon = 2; S.rmb = true; let top = 0; run(0.5, () => { face(e); S.parryT = 0.15; S.shots = []; top = Math.max(top, e.stun); if (e.hit) return false; }); S.rmb = false; check(`페이즈 ${ph} ${n + 1}번째 돌진 패링`, S.hp === 100 && (Math.max(top, e.stun) > 0) === !!down, `체력 ${S.hp} 넘어짐 ${e.stun}`); if (down) check('  2.5초 뒤 일어남', near(top - e.stun + clock(4, () => { S.inv = 9; if (!(e.stun > 0)) return false; }), B.stun, 0.05), top); }
  /* 래밍 */
  for (const state of ['rush', 'rest', 'shoot', 'aim']) { const e = boss(1, { state, left: 420, ran: 0, t: 1 }); Object.assign(S, { boost: true, pow: 1, dx: 1, dy: 0 }); S.keys.add('Space'); S.keys.add('KeyD'); const h = e.hp; run(0.7, () => { if (!S.boost) return false; S.pow = 1; S.shots = []; }); check(`래밍 (${state})`, h - e.hp === 4 && S.hp === (state === 'rush' ? 75 : 100), `보스 -${h - e.hp} 체력 ${S.hp}`); S.keys.clear(); }
  /* 흉폭화와 죽음 */
  { const e = boss(1, { hp: B.hp * B.half + 1 }); hitFoe(e, 3, 0, 0, 'cut'); check('체력 절반에서 흉폭화', e.state === 'molt', e.state); const t = clock(4, () => { if (e.state === 'aim') return false; }); check('흉폭화 장면 약 2.2초', near(t, 2.17, 0.1) && e.phase === 2 && S.hp === 100, t); e.hp = 1; draw(); hitFoe(e, 1, 0, 0, 'cut'); const d = run(6, () => { if (!S.foes.length) return false; }); check('죽음 약 4.1초', near(d, 4.12, 0.15), d); }
  for (const [hp, to] of [[30, 30 + B.two.heal], [95, 100]]) {
    const e = boss(1, { hp: B.hp * B.half + 1 }); S.hp = hp; S.inv = 9; hitFoe(e, 3, 0, 0, 'cut'); let early = false; run(4, () => { if (e.state !== 'molt') return false; if (S.hp !== hp) early = true; });
    check(`흉폭화 뒤 회복 ${hp}`, S.hp === to && !early && S.t - S.healA < 0.05, S.hp); let n = 0, was = S.healA; run(5, () => { S.inv = 9; if (S.healA !== was) { n++; was = S.healA; } }); check('회복은 한 번뿐', n === 0 && S.hp === to, n + ' ' + S.hp);
  }
  note(`순서 1: ${one.map(q => q[0] + '@' + q[1].toFixed(2)).join(' ')}`);
}
