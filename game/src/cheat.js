/* 확인용 치트키. scenes/ 에 cheats: true 를 적은 화면에서만 켜짐(본게임). 빼려면 그 말만 지우면 됨
   KEYS에 한 줄 더하면 키와 화면 아래 단추가 함께 생김. 상태는 게임 화면이 아니라 단추의 눌린 모양으로 보임 */
import { Boss } from './boss/index.js';
import { cv } from './core/config.js';
import { STEPS } from './core/registry.js';
import { S, WAVES } from './core/state.js';
import { ATTACK, hitFoe } from './play/combat.js';
import { play } from './loop.js';
import { Story } from './story/index.js';

const boss = () => S.foes.find(e => e.kind === 'boss'), raging = () => { const e = boss(); return !!e && (e.phase === 2 || e.state === 'molt'); }, LOW = 25, SLOW = 0.25, FAST = 3;
/* 원하는 구간. [이름, 가는 법, 지금 이 구간인가] */
export const sections = G => [
  ...G.Story ? [['첫 화면', () => Story.jump('dark'), () => ['dark', 'cut'].includes(Story.at)], ['시작 화면', () => Story.jump('title'), () => ['title', 'leap'].includes(Story.at)], ['착지', () => Story.jump('land'), () => Story.at === 'land']] : [],
  ...WAVES.map((w, i) => [w.boss ? '보스' : `웨이브 ${i + 1}`, () => { Story.quit(); G.restart(i); }, () => !Story.at && S.wave === i && !(w.boss && (S.spear || raging()))]),
  ...WAVES.some(w => w.boss) ? [['보스 흉폭화', () => { Story.quit(); Boss.demo(); }, () => !S.spear && raging() && boss().state !== 'die'], ['보스의 최후', () => { Story.quit(); Boss.demo(); const e = boss(); e.phase = 2; e.state = 'rest'; hitFoe(e, 1e4, 0, 0, ATTACK.saber); }, () => Story.at === 'light' || !Story.at && (S.spear || boss()?.state === 'die')]] : [],
  ...G.Story ? [['엔딩', () => Story.jump('dawn'), () => Story.at === 'dawn']] : [],
];
const cheat = { god: false, hp: 0 };
/* 지금 웨이브를 끝냄. 등장과 흉폭화 장면 중인 보스는 장면이 끝난 뒤에 눌러야 함 */
function clear() {
  for (const k in S.left) S.left[k] = 0;
  for (const e of [...S.foes]) { e.drop = 0; hitFoe(e, 1e4, Math.atan2(e.y - S.y, e.x - S.x), 0, ATTACK.saber); }
}
const alive = () => { S.dead = 0; S.late = null; };
/* [키, 이름, 할 일, 켜져 있는가] */
const KEYS = [
  ['BracketLeft', '[ 이전 구간', G => hop(G, -1)], ['BracketRight', '] 다음 구간', G => hop(G, 1)],
  ['KeyI', 'I 무적', () => { cheat.god = !cheat.god; cheat.hp = S.hp; }, () => cheat.god],
  ['KeyK', 'K 적 모두 없애기', clear],
  ['KeyH', 'H 체력 채우기', () => { alive(); S.hp = cheat.hp = 100; }],
  ['KeyJ', `J 체력 ${LOW} 줄이기`, () => { if (!S.dead) S.hp = cheat.hp = Math.max(1, S.hp - LOW); }],
  ['KeyO', 'O 느리게', () => { S.speed = S.speed === SLOW ? 1 : SLOW; }, () => S.speed === SLOW],
  ['KeyP', 'P 빠르게', () => { S.speed = S.speed === FAST ? 1 : FAST; }, () => S.speed === FAST],
  ['KeyL', 'L 적 멈추기', () => { cheat.still = !cheat.still; }, () => cheat.still],
];
function hop(G, d) { const all = sections(G), i = all.findIndex(v => v[2]()); all[(Math.max(0, i) + d + all.length) % all.length][1](); }

/* open: 치트키를 들어도 되는가. 공개판은 패널이 열려 있을 때만 */
export function cheats(G, add, open = () => true) {
  const marks = [], paint = () => marks.forEach(([b, on]) => b.setAttribute('aria-pressed', on())), keep = STEPS.foes;
  for (const [name, go] of sections(G)) add(name, go);
  for (const [, name, go, on] of KEYS) { const b = add(name, () => { go(G); paint(); }, 'cheats'); if (on) marks.push([b, on]); } paint();
  cv.addEventListener('keydown', e => {
    const k = KEYS.find(v => v[0] === e.code); if (!k || !open() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation(); k[2](G); paint(); play();
  }, true);
  STEPS.foes = dt => { if (!cheat.still) keep(dt); };
  /* 무적: 맞는 모습은 그대로 두고 체력만 되돌림 */
  STEPS.cheat = () => { if (!cheat.god) return; if (S.dead) alive(); if (S.late) S.late.kill = false; S.hp = cheat.hp = Math.max(S.hp, cheat.hp); };
}
