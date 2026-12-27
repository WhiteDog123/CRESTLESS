/* 나중에 더한 비주얼 단계(blast 부터)의 검사. 켜고 끈 조합마다 규칙이 같은지(rules), 느리거나 빠른 화면에서도 멀쩡한지(speeds)
   effects-1.js 부터 6까지가 나누어 동시에 돌리고(처음 네 단계를 켠 채 하나씩 끄고, 끈 채 하나씩 켬), 하나와 둘씩 짝지은 조합은 node tools/test.mjs _combos-1 ... _combos-48 (한 번에 다섯씩) */
import { blind, kit } from './_kit.js';
import * as Ground from '../src/fx/ground.js';
const OLD = ['light', 'boost', 'step', 'skid'];
export const NOT = ['sharp', 'chase', 'smooth', 'hud']; /* sharp 는 화면의 크기를, chase 는 화면이 비추는 자리를, smooth 는 맞추는 도트를, hud 는 보이는 높이를 바꾸므로 따로 검사 */
/* 하나만 켠 것과 하나만 끈 것 */
export const alone = n => [0, ...Array.from({ length: n }, (_, i) => 1 << i)], without = n => { const all = (1 << n) - 1; return [0, all, ...Array.from({ length: n }, (_, i) => all ^ 1 << i)]; };
/* 하나와 둘만 켠 것, 하나와 둘만 끈 것. 단계가 늘면 모든 조합은 두 배씩 늘어나므로 둘 사이의 간섭까지만 봄 */
export const pairs = n => { const all = (1 << n) - 1, set = new Set([0, all]); for (let i = 0; i < n; i++) for (let j = i; j < n; j++) { const v = 1 << i | 1 << j; set.add(v); set.add(all ^ v); } return [...set]; };
/* 조합 목록을 many 로 나눈 것 가운데 at 번째. 모두 끈 0번은 견줄 바탕이라 늘 넣음 */
export const part = (list, at, many) => [0, ...list.filter((n, i) => n && i % many === at)];
export function effects(G) {
  const { S, STAGES, LAYERS, cv, step, draw, check, hitFoe, ATTACK } = G, { boss, calm } = kit(G), NEW = Object.keys(STAGES).filter(k => !OLD.includes(k) && !NOT.includes(k)), g = cv.getContext('2d'), real = Math.random;
  let seed = 1; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (const k of NOT) if (k in STAGES) STAGES[k] = false;
  const set = (n, light) => { NEW.forEach((k, i) => { STAGES[k] = !!(n >> i & 1); }); OLD.forEach(k => { STAGES[k] = light; }); }, ALL = (1 << NEW.length) - 1;
  const face = e => { S.mx = e.x - S.cx; S.my = e.y * 0.6 - 20 - S.cy; };
  const shape = o => typeof o === 'number' ? Math.round(o * 1e6) : o;
  /* 규칙에 쓰이는 값과 소리가 읽는 값을 모두 적음 */
  const state = () => JSON.stringify([S.x, S.y, S.vx, S.vy, S.hp, S.stop, S.shake, S.white, S.parryA, S.fireA, S.t, S.ammo, seed, S.foes.map(e => [e.kind, e.hp, e.x, e.y, e.state, e.t, e.stun]), S.shots.map(b => [b.x, b.y, b.mine]), S.beams.map(b => [b.x1, b.y1, b.z1, b.x2, b.y2, b.t]), S.rings.map(r => [r.x, r.y, r.r, r.c, r.t]), S.bits.map(b => [b.x, b.y, b.z, b.c, b.t]), S.wrecks.map(w => [w.age, w.scorch, w.bits.map(p => [p.x, p.y, p.z, p.r])])], (k, v) => shape(v));
  /* 조준 사격, 3타, 총알과 돌진 패링, 늦은 패링, 베어 가름, 보스의 최후. dt 마다 log 에 남김 */
  function play(dt, log, watch) {
    seed = 5; calm(); S.t = 100; S.parryA = S.fireA = S.shoveA = S.ghostT = S.healA = -9; S.hold = true; S.weapon = 1; S.foes = []; S.shots = []; let n = 0;
    const go = (t, f) => { const end = Math.round(t / dt); for (let i = 0; i < end; i++) { f && f(i * dt); step(dt); if (n++ % 6 === 0) { draw(); watch && watch(); } if (log && n % 7 === 0) log.push(state()); } };
    const foe = (kind, x, y, o = {}) => { G.spawn(kind); const e = S.foes.at(-1); Object.assign(e, { x: S.x + x, y: S.y + y, drop: 0, cd: 99, face: Math.PI }, o); return e; };
    let a = foe('shoot', 170, 10, { hp: 9 }), b = foe('charge', 230, 14, { hp: 1 }); S.rmb = true; go(0.7, () => face(a)); S.bloom = 0; S.lmb = 0.1; go(0.7, () => face(a)); S.rmb = false; S.lmb = 0.1; go(0.5, () => face(a));
    S.foes = []; a = foe('charge', 60, 5, { hp: 1 }); b = foe('shoot', 40, 40, { hp: 5 }); S.weapon = 2; for (let i = 0; i < 3; i++) { S.lmb = 0.1; go(i < 2 ? 0.3 : 1.1, () => face(b)); }
    S.foes = []; a = foe('shoot', 220, 0, { hp: 1 }); S.shots.push({ x: S.x + 60, y: S.y, vx: -430, vy: 0, mine: false, from: 'shoot', dmg: 9 }); S.inv = 0; S.rmb = true; S.parryT = 0.25; go(1, () => { face(a); S.parryT = Math.max(S.parryT, 0.05); });
    a = foe('charge', 90, 0, { hp: 9, state: 'rush', t: 1, hit: false }); S.inv = 0; go(0.8, () => { face(a); if (!(a.stun > 0)) S.parryT = 0.1; });
    S.foes = []; S.rmb = false; S.parryT = 0; a = foe('charge', 70, 0, { hp: 9, state: 'rush', t: 1, hit: false }); S.inv = 0; S.lastGuard = -9; let late = false;
    go(0.8, () => { face(a); if (S.late && !late) { late = true; cv.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true })); window.dispatchEvent(new MouseEvent('mouseup', { button: 2, bubbles: true })); } }); const saved = late && S.parryA > 0;
    hitFoe(a, 99, 0, 100, ATTACK.ram); go(0.7);
    for (const [w, guard, dmg, ang] of [[1, false, 25, 2.6], [1, false, 12, -1.2], [2, true, 25, 0.1]]) { S.foes = []; S.weapon = w; S.rmb = guard; S.parryT = 0; S.lastGuard = S.t; go(0.1, () => { S.mx = S.x - S.cx + 100; S.my = S.y * 0.6 - S.cy; }); S.inv = 0; S.parryT = 0; G.takeHit(ang, dmg, 9); go(0.8); } S.rmb = false; S.hp = 100;
    S.hold = false; const e = boss(2, { hp: 1, state: 'heat', t: 9 }); G.Boss.hit(e, 9, 0, 'cut'); e.age = 2.6; go(3.6, () => { S.hp = 100; }); return { late: saved, done: e.done };
  }
  const F = 1 / 60;
  /* list: 나중 단계의 조합 번호들, light: 처음 네 단계를 켤지 */
  function rules(list, light) { let first = null; for (const n of list) {
    set(n, light); const log = [], name = NEW.filter(k => STAGES[k]).join('+') + (light ? ' 빛' : ''); let r; try { r = blind(G, () => play(F, log)); } catch (e) { check('조합 ' + name, false, e.stack); continue; }
    if (!first) { first = log; check('늦은 패링과 보스의 최후까지 나옴', r.late && r.done, JSON.stringify(r)); }
    const i = log.findIndex((v, i) => v !== first[i]); check('규칙이 같음 ' + name, i < 0, i + ' ' + (i < 0 ? '' : log[i].slice(0, 300) + ' / ' + first[i].slice(0, 300)));
  } }
  /* 느린 화면과 빠른 화면에서 새 단계의 그림이 남지 않고 끝나는지, 끄면 옛 그림인지 */
  const look = () => { S.on = true; const q = seed, f = S.t; S.shake = 0; draw(); draw(); S.t = f; seed = q; return new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); }, far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  /* 단계마다 땅에 가장 많이 놓인 수가 1초에 60번 그릴 때와 비슷한지. 먼지와 흙은 난수가 있어 조금씩 다름 */
  const HAVE = NEW.filter(k => { if (k === 'impact') return false; /* 이 장면에서는 빠르기마다 맞는 횟수가 달라짐. 한 번 맞을 때의 양은 impact-scar.js 에서 견줌 */ try { Ground.load(k); return true; } catch { return false; } }), most = dt => { const top = HAVE.map(() => [0, 0, 0, 0]); play(dt, null, () => HAVE.forEach((k, i) => Ground.load(k).forEach((v, j) => { top[i][j] = Math.max(top[i][j], v); }))); return top; };
  function amounts(list) { blind(G); set(ALL, true); const base = most(F); for (const dt of list) most(dt).forEach((t, i) => { const line = t.map((v, j) => v + '/' + base[i][j]).join(' '); G.note(HAVE[i] + ' ' + Math.round(1 / dt) + '번: ' + line); check(HAVE[i] + ' ' + Math.round(1 / dt) + '번의 양', t.every((v, j) => Math.abs(v - base[i][j]) <= Math.max(12, base[i][j] * 0.3)), line); }); }
  function speeds(list) { for (const dt of list) { set(ALL, true); try { blind(G, () => play(dt)); } catch (e) { check('간격 ' + dt, false, e.stack); } S.hold = true; S.foes = []; S.wrecks = []; S.bits = []; S.spear = null; for (let i = 0; i < 8 / dt; i++) step(dt); step(F); for (let i = 0; i < 60; i++) blind(G, () => { draw(); draw(); }); const on = look(); set(NEW.reduce((n, k, i) => ['depth', 'life', 'remains', 'crumble', 'wind'].includes(k) ? n | 1 << i : n, 0), true); /* depth 는 흔적이 아니라 배경, life 는 기사의 모습, remains 는 48초 남음, crumble 은 다시 시작할 때까지 남음, wind 는 배경 */ check('간격 ' + dt.toFixed(3) + ': 다 끝나면 흔적이 없음', far(on, look()) === 0, far(on, look())); } }
  /* 같은 장면들의 그림을 숫자 하나로 줄임 */
  function hash() { let h = 0, n = 0; play(F, null, () => { if (n++ % 4) return; const d = new Uint32Array(g.getImageData(0, 0, cv.width, cv.height).data.buffer); for (let q = 0; q < d.length; q += 3) h = Math.imul(h ^ d[q], 16777619) >>> 0; }); return h.toString(16); }
  return { rules, speeds, amounts, hash, n: NEW.length, end() { set(ALL, true); Math.random = real; } };
}
