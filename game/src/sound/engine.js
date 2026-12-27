/* 이 게임의 소리들로 묶은 엔진(kit/sound.js). 언제 낼지는 watch.js 가 정함. 게임의 규칙과 Math.random 은 건드리지 않음 */
import { Placed, Sound } from '../../kit/sound.js';
import { MORE, STEMS } from '../../sound/aaa.js';
import { LIST as OLD, SONGS } from '../../sound/list.js';
import { DATA, K, VH, W } from '../core/config.js';
import { S } from '../core/state.js';
import { ON } from './stages.js';
import { bytes } from './store.js';

const LIST = { ...OLD, ...MORE }, Q = DATA.sound;
/* 중요한 순서: 1 패링처럼 나머지를 눌러야 하는 소리, 2 큰 타격과 예고, 3 보통, 4 이어지는 소리 */
const ONE = ['titleLeap', 'parry', 'reflect', 'topple', 'final', 'wallBreak', 'molt', 'bang', 'finale'];
const TWO = ['learned', 'titleDraw', 'titleLand', 'reflectHit', 'wear', 'heal', 'rollerCrash', 'bossSlide', 'eyesOn', 'bossWall', 'bossBack', 'crit', 'ram', 'hurt', 'aim', 'rush', 'heavy', 'block', 'slam', 'crash', 'heavyHurt', 'knees', 'hand', 'lightOut', 'hitCut', 'hitBullet', 'hitImpact', 'killCut', 'killBullet', 'killImpact', 'pierceWall', 'rise', 'bossFall', 'kneel', 'smashRock', 'fatal', 'drillStop', 'leak', 'spear', 'aimWild', 'rushWild', 'closeHit'];
const QUIET = ['learned', 'aimWild', 'closeHit', 'heal', 'eyesOn', 'aim', 'hitCut', 'hitBullet', 'lightOut', 'hand', 'drillStop', 'leak', 'rise', 'pierceWall']; /* 2번이지만 다른 소리를 누르지 않음 */
/* 안에 정해진 시간이 들어 있어 빠르기를 바꾸면 안 되는 소리 */
const EXACT = ['titleLeap', 'aimShrink', 'lastRound', 'heal', 'restart', 'bossUp', 'bossBack', 'bossSlide', 'aim', 'turretAim', 'rollerAim', 'leak', 'lightOut', 'drillStop', 'killCut', 'killImpact', 'rise', 'pierceWall', 'kneel', 'plateOff', 'aimWild', 'closeHit', 'finale', 'palace', 'tell'];
/* 어떤 소리에도 눌리지 않는 위험의 신호 */
const WARN = ['turretAim', 'rollerAim', 'aim', 'aimWild', 'tell', 'incoming'];
/* 음정이 있어 음색을 조금만 바꾸는 소리 */
const TUNED = ['parry', 'reflect', 'reflectHit', 'ring', 'finale', 'closeHit', 'heal', 'critReady', 'tell', 'turretAim', 'waveStart', 'waveEnd'];
/* 모양을 바꾼 소리. 이름은 그대로이고 파일만 다름 */
const SHAPE = { turretAim: 'turretAimB', turretShot: 'turretShotB', rollerAim: 'rollerAimB' };
/* 한꺼번에 여럿 맞으면 겹쳐 커지는 소리 */
const CROWD = ['hitCut', 'hitBullet', 'hitImpact', 'killCut', 'killBullet', 'killImpact', 'ram', 'reflectHit', 'matThin', 'matThick'];
/* 다음에 쓸 곡만 남기고 놓아 줌 */
const NEXT = { 6: ['2'], 2: ['4'], 4: ['5'], 5: ['7'], 7: ['6'] };

const query = new URLSearchParams(location.search);
/* 보스, 예고, 내 공격이 맞은 소리(full)는 멀어도 줄이지 않고, 나머지는 기사에게서 멀수록 작아짐 */
export const { REC, log, loops, loadSong, loadAll, volume, setVolume, yieldTo, shut, gloom, vacuum, walls, onGrass, play, hold, noLoops, hush, Music, wake, sleep, inside } = Sound({
  list: LIST, less: OLD, songs: SONGS, stems: STEMS, next: NEXT, tuning: Q, on: ON, ranks: { one: ONE, two: TWO, quiet: QUIET, exact: EXACT, warn: WARN, tuned: TUNED, crowd: CROWD, shape: SHAPE },
  place: Placed({ squash: K, pan: Q.pan, far: Q.far, near: Q.near, view: () => ({ x: S.cx, y: S.cy, w: W, h: VH, me: S.scene ? null : S }) }),
  stage: () => S.wave || 0, now: () => S.t, load: bytes, keys: ['crestless:volume', 'crestless-volume'],
  silent: !!query.get('test'), rec: +query.get('rec') || 0, /* 검사 중에는 소리를 내지 않고 이름만 적음. rec 은 녹음 도구(tools/record.mjs)가 씀 */
});
