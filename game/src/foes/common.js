import { Hero } from '../art/knight.js';
import '../art/foe.js';
import { DATA, H, K, TAU, W, Z, g } from '../core/config.js';
import { FOES } from '../core/registry.js';
import { STAGES } from '../core/stages.js';
import { EDGE, KIND, ROCKS, Ruin, S, WAVES, gap } from '../core/state.js';
import { block, clamp, inView, move, pushOut, steer } from '../core/space.js';
import { fallOf, landingOf } from '../fx/arrive.js';
import { px } from '../fx/dots.js';
import { SOOT, burst, chip, fume, kick, often, ring, smoke } from '../fx/fx.js';
import { flexing, struck, woundsOf } from '../fx/impact.js';
import { flare, oldBy, white } from '../fx/rifle.js';
import { deathOf, wreck } from '../fx/wreck.js';
import { dot, ell, snapTo, stamp, toss } from '../view/brush.js';

/* 일반 적의 공통 동작. 종류마다 다른 것만 def에 적음
   think(e, dt, o)  움직임과 공격. o.mx, o.my에 이동 속도를 적음
   pose             그림의 자세(art/)
   beam(e)          돌진 예고(fx/lane.js)의 값. on 겨누는 중인지, t 돌진까지 남은 시간, wait 겨누는 시간, lock 조준이 굳는 때(남은 시간),
                    length 길이, half 반너비, near 빛이 시작되는 거리, fan 제 폭이 되는 거리, yard 마당 안에만 칠함, eye 눈빛이 땅으로 내려옴, dig 바퀴가 땅을 파냄
   bump(e) 벽에 닿음, hurt(e, dmg) 맞음, glow(e, sy) 몸 위 빛, lane(e) 바닥 예고
   wounds 맞은 몸과 상처의 자리(fx/impact.js 의 COMMON)
   skin 밝은 겉모습(art/foe.js), foot 발밑 그림자의 [반너비, 반높이], settle 내려앉는 자세(art/settle.js), crater 내려앉을 때 땅이 파이는 반지름, heat(e) 달아오르는 정도가 공통과 다를 때
   hot 달아오른 색, blaze와 flash 터질 때의 불길(여섯 색)과 빛, plate 떨어지는 장갑 색, shot 탄 색, arc 전기 색, top 화면 밖 화살표 색, cutAt 베이는 높이 */
const M = DATA.look.foe, L = DATA.look.lane;
/* 공격하려는 정도 0~1 */
const heatOf = e => e.stun > 0 || e.fly > 0 || e.drop > 0 ? 0 : e.state === 'wind' ? clamp((KIND[e.kind].windup - e.t) / M.rise, 0, 1) : e.state === 'rush' ? 1 : 0;
const dress = e => {
  const { skin, beam, heat = heatOf } = FOES[e.kind], hot = heat(e) ?? heatOf(e), lane = STAGES.lane && beam && { ...L, lock: beam(e).lock };
  const land = STAGES.arrive ? landingOf(e) : null;
  return STAGES.foe ? { skin, hot, lift: M.lift + (M.hot - M.lift) * hot, lane, land, hurt: woundsOf(e), pale: white(e) } : { lane, land, hurt: woundsOf(e), pale: white(e) };
};
/* 발밑의 짙은 그림자 */
export function drawFeet() {
  if (STAGES.foe) for (const e of S.foes) { const f = FOES[e.kind].foot; if (!f || e.drop > 0) continue; for (let y = -f[1]; y <= f[1]; y++) { const n = Math.round(f[0] * Math.sqrt(1 - (y / f[1]) ** 2)); if (n) px(Math.round(e.x) - n, Math.round(e.y * K) + y, n * 2, 1, `rgba(12,14,22,${M.foot})`); } }
}
/* 제 차례가 아닌데 한 번 더 그림. 자세가 기억하는 값(v)은 되돌려, 부서질 때의 윤곽과 난수가 몇 번 그렸는지와 상관없이 같음 */
export function between(v, draw) { const kept = { ...v }; for (const k in kept) if (kept[k] && Object.getPrototypeOf(kept[k]) === Object.prototype) kept[k] = { ...kept[k] }; draw(); const { hot } = v; Object.assign(v, kept, 'hot' in v ? { hot } : null); }
export const basicFoe = def => ({
  step: stepFoe, hit: hitBasic, draw: drawFoe, stays: e => e.hp > 0, bump: () => {},
  look: e => Ruin.foe(e, S.t, KIND[e.kind], def.pose, dress(e)),
  /* 화면 안에 있고 차례가 된 것만 새로 그림 */
  show(e, i, frame, many) {
    const x = e.x - S.cx, y = e.y * K - S.cy, seen = x > -110 && x < W + 110 && y > -90 && y < H + 130;
    if (!e.look || seen && (many === 1 || (frame + i) % many === 0 || e.flash > 0)) this.look(e); else if (seen && (flexing(e) || white(e))) between(e.look, () => this.look(e));
  },
  under(e) { if (def.lane) def.lane(e); if (e.drop > 0) ell(e.x, e.y * K, (KIND[e.kind].r + 5) * (1.3 - e.drop), 'rgba(24,28,12,.5)'); else stamp(e.look.img[1], e.x, e.y); },
  ...def,
});

export function spawn(kind) {
  let x, y, n = 0;
  do {
    const a = Math.random() * TAU, d = 230 + Math.random() * 130;
    x = S.x + Math.cos(a) * d; y = S.y + Math.sin(a) * d;
  } while (++n < 60 && (x < EDGE.x0 || x > EDGE.x1 || y < EDGE.y0 || y > EDGE.y1 || ROCKS.some(b => gap(b, x, y) < 26)));
  x = clamp(x, EDGE.x0, EDGE.x1); y = clamp(y, EDGE.y0, EDGE.y1);
  S.foes.push({ kind, x, y, hp: KIND[kind].hp, face: 0, state: 'move', t: 0, cd: 0.8 + Math.random() * 0.6, side: Math.random() < 0.5 ? 1 : -1, stun: 0, flash: 0, kx: 0, ky: 0, fly: 0, push: 0, drop: 0.55, shotAt: -9, go: 0, wait: 0, flipA: -9 });
}
/* 공격권: 종류마다 정해진 수만 공격. 가깝고, 화면 안에 있고, 오래 기다린 적부터 */
export function direct(dt) {
  const cap = WAVES[S.wave].attack;
  for (const kind in cap) {
    const all = S.foes.filter(e => e.kind === kind), can = [];
    let free = cap[kind];
    for (const e of all) {
      if (e.state === 'wind' || e.state === 'rush' || S.t - e.shotAt < KIND[kind].recover) { free--; e.go = e.wait = 0; continue; }
      if (!e.go) e.wait += dt;
      if (e.state === 'move' && e.cd <= 0 && !(e.drop > 0) && !(e.stun > 0) && !(e.fly > 0)) can.push([Math.hypot(e.x - S.x, e.y - S.y) + (inView(e) ? 0 : 400) - e.wait * 60 + (e.go ? e.go * 150 - 80 : 0), e]); else e.go = 0;
    }
    can.sort((a, b) => a[0] - b[0]).forEach(([, e], i) => { e.go = i < free ? e.go + dt : 0; });
  }
}
function hitBasic(e, dmg, ang, push, type) {
  e.hp -= dmg; flare(e);
  e.kx = Math.cos(ang) * push; e.ky = Math.sin(ang) * push;
  if (e.hp > 0) struck(e, dmg > 0, type, ang, push);
  burst(e.x, e.y, Z, 5, '#FFFFFF', 200, null, e.hp > 0 && oldBy());
  if (FOES[e.kind].hurt) FOES[e.kind].hurt(e, dmg);
  if (e.hp <= 0) {
    if (!e.gone) wreck(e, ang, deathOf(e.kind, type)); e.gone = true; kick(7, 0.05);
  }
}
function stepFoe(e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  if (e.drop > 0) {
    e.drop -= dt;
    if (e.drop <= 0) { ring(e.x, e.y, 40, '#a5a083', 4, 'arrive'); kick(3, 0); }
    return;
  }
  const f = Math.exp(-(e.fly > 0 ? 4 : 9) * dt);
  const F = KIND[e.kind], R = F.r;
  const slam = move(e, e.kx * dt, e.ky * dt, R), v = Math.hypot(e.kx, e.ky);
  if (e.fly > 0 && slam && v > 120 && (slam.x * e.kx + slam.y * e.ky) / v < -0.3) {
    e.fly = 0; e.stun = F.stun; e.kx = slam.x * 120; e.ky = slam.y * 120;
    burst(e.x - slam.x * R, e.y - slam.y * R, Z, 16, '#a5a083', 260); ring(e.x, e.y, 50, '#EFEFEF', 5); kick(6, 0.04);
  }
  e.kx *= f; e.ky *= f; e.push -= dt;
  if (Ruin.broken(e, F.hp)) {
    often(21, dt, () => fume(e, 46, 10, 1.1, SOOT)); often(3.7, dt, () => chip(e, 34, FOES[e.kind].plate, 34, 3 + Math.random() * 2, 0.8)); often(20, dt, () => chip(e, 40, ['#ff9a5c', '#ffd3ae'], 60, 1 + Math.random() * 1.6, 0.45));
  }
  if (e.stun > 0.3 && Math.random() < dt * 14) smoke(e.x, e.y, 26, '#6d6b5c');
  if (S.t - e.shotAt < 0.55 && Math.random() < dt * 40) { const q = 8 + Math.random() * 34; smoke(e.x + Math.cos(e.face) * q, e.y + Math.sin(e.face) * q, 40, '#c5c4b4'); }
  const dx = S.x - e.x, dy = S.y - e.y, d = Math.hypot(dx, dy) || 1, to = Math.atan2(dy, dx);
  const seen = inView(e), path = e.state === 'move' ? steer(e) : null, open = seen && !path && !block(e.x, e.y, S.x, S.y), hurry = seen ? 1 : 1.8;
  const o = { F, d, dx, dy, to, way: path, open, hurry, mx: 0, my: 0 };
  if (e.fly > 0) e.fly -= dt;
  else if (e.stun > 0) e.stun -= dt;
  else if (S.dead) { e.state = 'move'; e.cd = 1; }
  else FOES[e.kind].think(e, dt, o);
  if (e.state === 'move' && !(e.fly > 0) && !(e.stun > 0) && !S.dead && !(S.t - e.shotAt < F.recover)) for (const n of S.foes) if (n !== e && !(n.drop > 0)) {
    const ox = e.x - n.x, oy = e.y - n.y, q = Math.hypot(ox, oy) || 1;
    if (q < F.space) { const f = (1 - q / F.space) * F.speed; o.mx += ox / q * f; o.my += oy / q * f; if ((dx * oy - dy * ox) * e.side < 0 && S.t - e.flipA > 0.8) { e.side *= -1; e.flipA = S.t; } }
  }
  const bump = move(e, o.mx * dt, o.my * dt, R);
  if (bump) FOES[e.kind].bump(e);
  if (bump && e.state === 'rush' && bump.x * Math.cos(e.face) + bump.y * Math.sin(e.face) < -0.35) {
    e.stun = F.stun; e.state = 'move'; e.cd = 0.5; e.kx = bump.x * 200; e.ky = bump.y * 200;
    burst(e.x - bump.x * R, e.y - bump.y * R, Z, 16, '#a5a083', 260); ring(e.x, e.y, 50, '#EFEFEF', 5); kick(6, 0.05);
  }
  for (const n of S.foes) if (n !== e && !(n.drop > 0)) {
    const ox = e.x - n.x, oy = e.y - n.y, q = Math.hypot(ox, oy) || 1;
    if (q < 40) { e.x += ox / q * (40 - q) * 0.3; e.y += oy / q * (40 - q) * 0.3; }
  }
  pushOut(e, R);
}
function drawFoe(e) {
  const k = KIND[e.kind], z = e.drop > 0 ? (STAGES.arrive ? fallOf(e) : e.drop) * 700 : 0, sy = e.y * K - z;
  g.drawImage(e.look.img[0], snapTo(e.x - Hero.CX), snapTo(sy - Hero.GY));
  if (e.look.hot) g.drawImage(e.look.halo, snapTo(e.x - Hero.CX), snapTo(sy - Hero.GY)); /* 달아오른 등판에서 번지는 빛 */
  if (FOES[e.kind].glow) FOES[e.kind].glow(e, sy);
  if (Ruin.broken(e, k.hp) && !(e.drop > 0)) for (let i = 0; i < 4; i++) { /* 전기 */
    const n = Math.floor(S.t * 12 + i * 0.37), u = n + e.look.seed; if (toss(u, i + 7) > 0.55) continue;
    let x = e.x + (toss(u, i + 8) - 0.5) * 44, y = sy - 14 - toss(u, i + 9) * 34;
    for (let j = 0; j < 9; j++) { dot(x, y, j % 3 ? 1.6 : 2.4, j % 3 ? FOES[e.kind].arc : '#ffffff'); x += (toss(u + j, i + 10) - 0.5) * 9; y += (toss(u + j, i + 11) - 0.5) * 8; }
  }
}
