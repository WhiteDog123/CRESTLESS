/* 땅이 답하는 효과의 재료: 자국, 흙먼지, 흙덩이, 불씨(kit/traces.js), 풀의 물결(kit/ripple.js). 언제 내는지는 tread.js
   판정에는 영향이 없음. 규칙의 난수(Math.random)를 건드리지 않게 따로 난수를 씀
   단계를 꺼도 계산은 계속하고 그리지만 않으므로, 켜는 순간 바로 보임 */
import { Ripple } from '../../kit/ripple.js';
import { Traces } from '../../kit/traces.js';
import { CHIP, PUFF, SHADOW, SIZES, dirtSheet } from '../art/dirt.js';
import { ram } from '../art/ram.js';
import { DATA, H, K, MH, MW, W, Z, g } from '../core/config.js';
import { ease } from '../core/space.js';
import { STAGES } from '../core/stages.js';
import { GROUND, ROCKS, S, gap } from '../core/state.js';
import { FULL, SHADE, sunAt } from '../core/sun.js';
import { px } from './dots.js';
export { keep } from '../../kit/traces.js';
const { abs, floor, hypot } = Math;

const PW = GROUND.width, PH = GROUND.height, isGreen = (X, Y) => { const land = GROUND.row(Y), i = (Y * PW + X) * 4; return land[i + 2] < land[i] * 0.72; }; /* 땅의 그림은 묻는 줄만 칠함 */
export const grassy = (x, y) => { const X = floor(x), Y = floor(y * K); return X >= 0 && Y >= 0 && X < PW && Y < PH && isGreen(X, Y); };
/* 같은 그림 세 벌: 그늘, 햇볕, 빛의 단계를 껐을 때 */
const TONES = [SHADE, FULL, [1, 1, 1]], lit = (x, y) => STAGES.light ? sunAt(x, y) : 2;
/* 적의 탄과 공격 예고를 가리는 먼지는 옅게 함 */
const WARN = ['wind', 'aim', 'still'];
function veils(p) {
  const y = p.y * K - p.z; for (const b of S.shots) if (!b.mine && hypot(b.x - p.x, b.y * K - (b.h || Z) - y) < p.r + 16) return true;
  for (const e of S.foes) if (WARN.includes(e.state) && !(e.stun > 0)) { const c = Math.cos(e.face), s = Math.sin(e.face), dx = p.x - e.x, dy = p.y - e.y, u = dx * c + dy * s; if (u > -20 && u < 420 && abs(dy * c - dx * s) < p.r + 24) return true; }
  return false;
}
/* 푸른 불씨와, 래밍이 준비된 동안 떨어진 금빛 불씨 */
const COLD = { glow: 'rgba(40,96,170,.2)', cols: ['#ffffff', '#d8fbff', '#8feaf2', '#4aa8ff', '#2347a0', '#1c2440'] }, GILT = { glow: 'rgba(170,104,26,.24)', cols: ['#ffffff', '#fff0b8', '#ffd566', '#f2a72c', '#9a5a18', '#3a2414'] };
/* 재료와 난수를 담는 통. 처음 셋(boost, step, skid)은 한 통, 나중에 더한 단계는 저마다 한 통이라 단계를 끄면 남은 그림이 그대로임 */
const T = Traces({
  g, px, squash: K, ease, now: () => S.t, sheet: n => dirtSheet(TONES[n]), light: lit, plain: 2, tones: TONES, soft: grassy, shown: by => STAGES[by], faded: veils,
  seen: (x, y, m) => x > S.cx - m && x < S.cx + W + m && y * K > S.cy - m && y * K < S.cy + H + m,
  bins: [[7, 'boost', 'step', 'skid'], [11, 'blast'], [12, 'saber'], [13, 'shot'], [14, 'parry'], [15, 'hit'], [16, 'late'], [21, 'lane'], [21, 'weight'], [17, 'strike'], [22, 'arrive'], [18, 'dash'], [23, 'impact'], [24, 'rifle'], [24, 'crumble'], [19, 'ram']],
  puffPics: PUFF, puffSizes: SIZES, shadows: SHADOW, chips: CHIP,
  looks: {
    /* 금: 어두운 틈과 그 아래의 밝은 가장자리. 앞은 풀밭, 뒤는 돌 */
    lips: [['#5a5238', '#a08c5c', '#a08c5c'], ['#6c7068', '#d2cba6', '#d2cba6']], gaps: ['#2b2417', '#33332f'], heats: [[0.12, '#ffffff'], [0.3, '#8fc8ff'], [0.6, '#4a94f0'], [1, '#1d3a80']],
    soil: [['#4a3e29', '#6a5b3b', '#3a3020'], ['#8d8a72', '#a39d82', '#6b695a']], hot: '#8feaf2',
    get coals() { return [COLD, STAGES.ram ? GILT : COLD]; },
  },
});
export const { from, aside, luck, rnd, press, puff, clod, crack, listDust, counts, load, warm: warmDirt } = T;
export const ember = (x, y, life) => T.ember(x, y, life, ram.ready ? 1 : 0);
/* 땅 위의 한 점에서 색에 곱하는 빛 */
export const toneOf = (x, y) => TONES[lit(x, y)];
export function drawTraces() { T.draw(() => { if (STAGES.boost) F.sheen(g, S.cx, S.cy); }); }

/* ---------- 풀의 물결 ---------- */
const F = Ripple({ width: MW, height: MH, squash: K, wide: W, high: H, edge: [8, 60, 16, 12], covers: isGreen, blocked: (x, y) => ROCKS.some(b => abs(b.x - x) + abs(b.y - y) < 260 && gap(b, x, y) < 2) });
export let owed = 0, beats = 0; /* beats: 이번 프레임에 나아간 1/60초의 수, owed: 다음으로 넘긴 나머지. 먼지와 자국도 이 박자로 냄(tread.js) */
/* 지나간 자리의 풀을 양옆으로 가름 */
export const part = (v, dx, dy, x = S.x, y = S.y) => F.part(v, dx, dy, x, y);
/* 풀 한 포기의 [더 눕는 정도, 더해지는 밝기]. 잔잔하면 null */
export const ripple = q => STAGES.boost ? F.at(q.x, q.y) : null;
export function flow(dt) { F.flow(dt, S.x, S.y); ({ owed, beats } = F.beat); T.step(dt); }
export function wipe() { T.wipe(); F.wipe(); owed = 0; }
