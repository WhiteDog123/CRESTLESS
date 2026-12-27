/* 하늘: 구름이 흐르고, 보스가 있으면 해를 가림 */
import { smooth } from '../art/sprite.js';
import { DATA, H, K, W, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { S } from '../core/state.js';
import { sun } from '../core/sun.js';
import { CH, CW, PH, PW, STEPS, cloudPic, land, pane, tufts, SHADE, under } from './land.js';
const { floor, round, max, min } = Math, SKY = DATA.look.sky;

/* 화면보다 조금 넓게 그려 두는 테두리. X, Y는 이번 프레임에 그림의 왼쪽 위가 놓일 땅의 자리(정수) */
export const PAD = 12, VW = W + PAD * 2, VT = H + PAD * 2, sky = { storm: 0, wind: 0, held: 0, open: SKY.cover[0], X: 0, Y: 0 }; /* held 구름이 멎어 있던 시간, open 갠 하늘의 구름의 양: fx/wind.js 가 바꾸고 wind 단계에서만 씀 */
const level = (u, c = STAGES.wind ? sky.open : SKY.cover[0]) => round(min(1, max(0, c + (SKY.cover[1] - c) * u)) * STEPS);
const drift = () => { const t = sky.wind - (STAGES.wind ? sky.held : 0); return [floor(t * SKY.wind[0]), floor(t * SKY.wind[1])]; };
export const gloomy = () => smooth(sky.storm);

export function skyStep(dt) {
  sky.wind += dt; const dark = S.foes.some(e => FOES[e.kind].darkens);
  sky.storm = min(1, max(0, sky.storm + (dark ? dt / SKY.turn[1] : -dt / SKY.turn[0])));
}
export const skyReset = () => { sky.storm = 0; };
/* 처음 켤 때 모두 구워 두어, 싸우는 중에 멈칫하지 않게 함 */
let ready = false;
export function warm(grass) { /* grass: 옛 풀 대신 미리 칠할 풀 */
  if (ready) return; ready = true; land(); for (let k = level(0, min(SKY.cover[0], DATA.look.wind.open)); k <= level(1); k++) cloudPic(k);
  if (grass) return grass();
  for (const c of [SHADE.map(v => v * 1.05), grassFull]) for (let k = 3; k <= 8; k++) tufts(c.map(v => v * k / 5));
}
export const grassFull = SHADE.map((v, i) => v + SKY.sun[i] * 1.05), grassShade = SHADE.map(v => v * 1.05);

/* 구름이 가리지 않으면 1 */
export const clear = (x, y) => { const [ox, oy] = drift(); return under(floor(x) + ox, floor(y * K) + oy, level(gloomy())) ? 0 : 1; };
/* 땅의 한 점에 해가 닿으면 1 */
export function sunAt(x, y) {
  const X = floor(x), Y = floor(y * K); if (X < 0 || Y < 0 || X >= PW || Y >= PH) return 1;
  return land().mask[Y * PW + X] ? 0 : clear(x, y);
}
sun.at = sunAt;
/* 땅 그림에서 화면에 보이는 네모. here면 g에, 아니면 (0, 0)에서 시작하는 그림에 옮김 */
export function cutLand(im, here) { const { X, Y } = sky, x = max(0, X), y = max(0, Y), w = min(PW, X + VW) - x, h = min(PH, Y + VT) - y; return [im, x, y, w, h, here ? x : x - X, here ? y : y - Y, w, h]; }
const over = pane(VW, VT);
export function drawLand() {
  const { X, Y } = sky, L = land(), q = over.x, [ox, oy] = drift(), im = cloudPic(level(gloomy())), a = ((X + ox) % CW + CW) % CW, c = ((Y + oy) % CH + CH) % CH;
  g.drawImage(...cutLand(L.lit, true)); if (L.patch) g.drawImage(...cutLand(L.patch.lit, true));
  q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, VW, VT); for (let x = -a; x < VW; x += CW) for (let y = -c; y < VT; y += CH) q.drawImage(im, x, y);
  q.globalCompositeOperation = 'source-in'; q.drawImage(...cutLand(L.off)); if (L.patch) { q.globalCompositeOperation = 'source-atop'; q.drawImage(...cutLand(L.patch.off)); } g.drawImage(over, X, Y);
}
