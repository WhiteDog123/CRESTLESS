import { paintDepth, runAll } from '../../kit/registry.js';
import { Hero } from '../art/knight.js';
import { hash } from '../art/shapes.js';
import { Boss } from '../boss/index.js';
import { DATA, H, K, MW, TAU, USE_STAMINA, VH, W, Z, calm, dpr, g } from '../core/config.js';
import { P } from '../core/tune.js';
import { MAG } from '../core/moves.js';
import { FOES, LAYERS } from '../core/registry.js';
import { GROUND, Ruin, S, WAVES, focus, ramming, toCome } from '../core/state.js';
import { STAGES, deep, fitView, replaced } from '../core/stages.js';
import { drawFeet } from '../foes/common.js';
import { bitsOf, shakeOf, silent } from '../fx/blast.js';
import { printDash } from '../fx/dash.js';
import { fit } from '../fx/dots.js';
import { heightOf, layEffects, listEffects, sway } from '../fx/effects.js';
import { drawEdgeHit, drawWound, flinchOf } from '../fx/hit.js';
import { drawLate, ebbing, readyHero, slip, turning } from '../fx/late.js';
import { drawBack, drawClash, hushed } from '../fx/parry.js';
import { drawBloom, drawLong } from '../fx/glare.js';
import { drawPush, drawStones } from '../fx/heat.js';
import { drawFallen } from '../fx/crumble.js';
import { drawTraces, listDust } from '../fx/ground.js';
import { drawLanes } from '../fx/lane.js';
import { jolt } from '../fx/weight.js';
import { BURNT, SINGED, drawRemains, pressed, settled } from '../fx/remains.js';
import { drawGlint, gleam, gustAt, leanOf } from '../fx/wind.js';
import { LEFT, drawWreck } from '../fx/wreck.js';
import { ringR } from '../play/player.js';
import { box, dot, ell, line, shiftX, shiftY, snapTo, stamp } from './brush.js';
import { drawPlayer } from './actors.js';
import { dressHero } from './dress.js';
import { buried } from './broken.js';
import { drawFar, drawMeadow, drawNear } from './depth.js';
import { drawEdge, drawGlow, drawHalo } from './lamps.js';
import { bitColor, grassSheet, lightUp, litProp } from './light.js';
import { fitScreen } from './screen.js';
import { tufts } from './land.js';
import { drawLand, sunAt } from './sky.js';
import { drawCursor, drawVital, readyVent } from './hud.js';
import { warmUp } from './warm.js';

export let frame = 0, drawn = 0;
/* 쓰러진 뒤: 가장자리부터 어두워지고 기사 주위만 남음. 눈빛은 꺼질 때까지 어둠 위로 보임 */
export function gloom(X, Y, r, u) { /* 한 곳만 남기고 어두워짐 */
  const k = g.createRadialGradient(X, Y, r * 0.22, X, Y, r);
  k.addColorStop(0, `rgba(9,11,20,${0.12 * u})`); k.addColorStop(0.55, `rgba(9,11,20,${0.55 * u})`); k.addColorStop(1, `rgba(9,11,20,${0.95 * u})`);
  g.fillStyle = k; g.fillRect(0, 0, W, H);
}
export function dusk() {
  const q = (S.deadT - 0.3) / 0.9, u = q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q), X = S.x - S.cx, Y = S.y * K - S.cy - 24;
  if (u > 0) gloom(X, Y, 520 + (86 - 520) * u, u);
  if (!Hero.eye.on) return;
  const w = S.deadT > 0.84 && Hero.eye.at.length < 2 ? 2 : 1;
  for (const [ex, ey] of Hero.eye.at) {
    const x = Math.round(S.x - S.cx + ex), y = Math.round(S.y * K - S.cy + ey), k = g.createRadialGradient(x, y, 0, x, y, 5);
    k.addColorStop(0, 'rgba(95,227,234,.45)'); k.addColorStop(1, 'rgba(95,227,234,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = k; g.fillRect(x - 13, y - 13, 26, 26); g.globalCompositeOperation = 'source-over';
    box(x - w, y, w * 2 + 1, 1, '#b5fbff'); box(x, y, 1, 1, '#ffffff');
  }
}
export const PIECE = 12;
export let shown = '';
const words = document.getElementById('wave'); /* 공개판에는 없음 */
function tell() {
  if (!words) return;
  const n = toCome() + S.foes.length, t = `웨이브 ${S.wave + 1} / ${WAVES.length}, 남은 적 ${n}`;
  if (t !== shown) words.textContent = shown = t;
}
/* 화면 흔들림. 난수는 늘 같은 차례로 쓰고, 단계에 따라 그리기만 쉬거나 미룸 */
function shiverView() {
  if (calm) return; let x = hash(frame, 1) - 0.5, y = hash(frame, 2) - 0.5; if (S.shake) { x = Math.random() - 0.5; y = Math.random() - 0.5; }
  const v = hushed() ? 0 : shakeOf(S.shake); if (v) { const at = STAGES.sharp ? snapTo : q => q; g.translate(at(x * v), at(y * v)); }
}
/* 풀 한 포기. 묶음 그림, 눕힘, 들림, 높이(잘리면 짧음) */
const blade = (q, sheet, bend, up = 0, h) => g.drawImage(sheet || Ruin.tufts, (Math.round(sheet ? bend : q.bx) + 8) * Ruin.TW, q.k * Ruin.TH + Ruin.TH - h, Ruin.TW, h, q.x - 14, q.Y - h + 1 - up, Ruin.TW, h);
/* 터진 자리에 눌린 풀: 바깥으로 눕고, 가까운 것은 그을림 */
function lieDown(o, q, k, side) { o[4] = Math.max(-8, Math.min(8, (o[3] ? o[4] : q.bx) * (1 - k) + side * 8 * k)); o[3] = k > SINGED ? tufts(BURNT[!STAGES.light || sunAt(q.x, q.y) ? 1 : 0]) : o[3] || Ruin.tufts; }
/* 이번 프레임에 보이는 범위와, 층끼리 함께 쓰는 것 */
const V = { L: 0, T: 0, Rr: 0, B: 0, held: null, stage: null };
export function draw() {
  tell(); fitScreen();
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
  fitView(); readyVent();
  if (lightUp()) { for (const e of S.foes) if (FOES[e.kind].heavy) e.look = null; if (S.spear) S.spear.set = false; if (S.scene) S.scene.pic = null; } /* 빛을 켜거나 끈 순간, 남겨 둔 그림을 다시 그리게 함 */
  dressHero(); Hero.flinch.hit = flinchOf(); readyHero(); Hero.render(S, ramming(), P.swing);
  printDash();
  frame++;
  const many = S.foes.length > 3 ? 2 : 1;
  S.foes.forEach((e, i) => FOES[e.kind].show(e, i, frame, many));
  box(0, 0, W, H, '#61683e');
  g.save();
  const held = V.held = focus(), lensOf = held && Boss.shotOf(held);
  if (held && lensOf.zoom > 1) { const x = held.x - S.cx, y = held.y * K - S.cy - 26; g.translate(x, y); g.scale(lensOf.zoom, lensOf.zoom); g.translate(-x, -y); }
  shiverView();
  g.translate(-shiftX(), -shiftY()); fit();
  Object.assign(V, { L: S.cx - 40, T: S.cy - 40, Rr: S.cx + W + 40, B: S.cy + H + 40 });
  runAll(LAYERS.ground);
  paintDepth(LAYERS.depth, o => { const q = o[2]; if (q) blade(q, o[3], o[4], o[5], o[6] || Ruin.TH); else o[1](); });
  runAll(LAYERS.air);
  g.restore();
  runAll(LAYERS.screen);
  if (frame === 1 && !DATA.scene?.cold) warmUp(); /* cold: 시안은 빨리 열리는 쪽이 나음 */
}

/* 화면의 층. 위에서부터 차례로 그림. 프로토타입에서 이름으로 끄거나 다른 것으로 바꿀 수 있음 */
/* ground: 땅에 붙은 것 */
Object.assign(LAYERS.ground, {
  land() {
    if (deep()) drawFar();
    if (STAGES.light) return drawLand();
    const { L, T, Rr, B } = V;
    { const x = Math.max(0, Math.floor(L)), y = Math.max(0, Math.floor(T)), w = Math.min(MW, Math.ceil(Rr)) - x, h = Math.min(GROUND.height, Math.ceil(B)) - y; g.drawImage(GROUND.plain(), x, y, w, h, x, y, w, h); }
  },
  glint() { drawGlint(); },
  fallen() { drawFallen(); },
  marks() {
    for (const o of S.marks) { if (replaced(o)) continue; g.save(); g.globalAlpha = Math.min(0.5, o.t * 0.4); g.translate(o.x, o.y * K); g.rotate(Math.atan2(Math.sin(o.a) * K, Math.cos(o.a))); if (o.hot) { const u = 2.5 - o.t; g.globalAlpha = Math.min(0.9, o.t * 0.6); box(-9, -4, 18, 8, u < 0.2 ? '#ffb27a' : u < 0.5 ? '#e8501c' : u < 0.95 ? '#7a2412' : '#2c2620'); } else box(-6, -2, 9, 4, '#3a3a26'); g.restore(); }
  },
  scorch() {
    drawRemains();
    for (const w of S.wrecks) {
      if (settled(w)) continue;
      const a = Math.min(1, LEFT - w.age);
      if (w.scorch) { ell(w.x, w.y * K, 34, `rgba(28,26,22,${0.28 * a})`); ell(w.x + 3, w.y * K + 1, 22, `rgba(20,18,18,${0.4 * a})`); }
      for (const p of bitsOf(w)) ell(p.x, p.y * K + 2, Math.max(3, p.w * 0.45 - p.z * 0.05), `rgba(24,28,12,${0.35 * a})`);
    }
  },
  bossWall() {
    V.stage = S.scene ? S.scene.pic = frame % 2 || !S.scene.pic ? Boss.stage() : S.scene.pic : S.rubble;
    const o = V.stage; if (!o) return;
    g.globalAlpha = S.scene ? 1 : Math.min(1, o.t); g.drawImage(o.sh, snapTo(o.x), snapTo(o.y)); if (!S.scene) g.drawImage(o.im, snapTo(o.x), snapTo(o.y)); g.globalAlpha = 1;
  },
  traces() { drawTraces(); },
  long() { drawLong(); },
  stones() { drawStones(); },
  effects() { layEffects(); },
  feet() { drawFeet(); },
  lanes() { if (STAGES.lane) drawLanes(); },
  glow() { if (STAGES.light) drawGlow(); },
  foes() { for (const e of S.foes) if (!hidden(e)) FOES[e.kind].under(e); },
  hero() { const [x, y] = slip(); stamp(Hero.ground, S.x + x, S.y + y / K); },
  shots() { for (const b of S.shots) ell(b.x, b.y * K, 6, 'rgba(24,28,12,.4)'); },
  ghosts() { for (const o of S.ghosts) { if (o.old && STAGES[o.old]) continue; /* 새 단계가 대신하는 옛 잔상 */ o.img = o.img || Hero.ghost(); g.globalAlpha = o.t * 2.6; stamp(o.img, o.x, o.y); } g.globalAlpha = 1; },
});
/* 등장 장면에서는 보스를 벽과 함께 그림 */
const hidden = e => S.scene && S.scene.e === e;
/* depth: 앞뒤가 가려지는 것. list에 [깊이, 그리기]를 넣으면 뒤에서부터 그림 */
Object.assign(LAYERS.depth, {
  foes(list) { for (const e of S.foes) if (!hidden(e)) list.push([e.y, () => FOES[e.kind].draw(e)]); },
  bossWall(list) { const o = V.stage; if (S.scene) list.push([o.key, () => g.drawImage(o.im, snapTo(o.x), snapTo(o.y))]); if (S.spear) Boss.drawSpear(list); },
  wrecks(list) { for (const w of S.wrecks) if (!settled(w)) drawWreck(w, list); },
  hero(list) { if (!turning()) list.push([S.y, drawPlayer]); }, /* 되감는 동안에는 fx/late.js 가 맨 앞에 그림 */
  dust(list) { listDust(list); },
  effects(list) { listEffects(list); },
  ruins(list) {
    const { L, T, Rr, B } = V;
    for (const [i, b] of Ruin.props.entries()) if (b.x + b.w > L && b.x < Rr && b.y + b.h > T && b.y < B) {
      const img = STAGES.light ? litProp(i, b) : b.img;
      if (!b.tall) { list.push([b.key(0), () => g.drawImage(img, b.x, b.y - jolt(b))]); continue; }
      for (let q = 0; q < b.w; q += PIECE) { const w = Math.min(PIECE, b.w - q); list.push([b.key(b.x + q + w / 2), () => { g.globalAlpha = b.a; g.drawImage(img, q, 0, w, b.h, b.x + q, b.y, w, b.h); g.globalAlpha = 1; }]); }
    }
  },
  grass(list) {
    if (deep()) { drawn = S.t; return drawMeadow(list); }
    const { L, T, Rr, B } = V;
    const live = [...S.foes.filter(e => !(e.drop > 0)), S], gone = Math.min(0.05, Math.max(0, S.t - drawn)); drawn = S.t;
    for (const q of Ruin.blades) if (q.x > L && q.x < Rr && q.Y > T && q.Y < B && !buried(q)) {
      let goal = 1.1 * Math.sin(S.t * 1.7 + q.x * 0.03 + q.y * 0.02), f = 3, gust = 0; if (STAGES.wind) { gust = gustAt(q.x, q.y); goal = Math.max(-7, leanOf(q, gust)); f = 11; }
      for (const o of live) { const dx = q.x - o.x, dy = q.y - o.y, r = o === S && S.boost ? 46 : 27; if (Math.abs(dx) < r && Math.abs(dy) < r) { const d = Math.hypot(dx, dy); if (d < r) { goal = (dx >= 0 ? 1 : -1) * 7 * (1 - d / r * 0.5); f = 26; } } }
      q.bx += (goal - q.bx) * Math.min(1, gone * f);
      const w = sway(q), h = heightOf(q); list.push(w || STAGES.light ? [q.y, null, q, grassSheet(q, (w ? w[1] : 0) + (gust && gleam(q, gust))), w ? Math.max(-8, Math.min(8, q.bx + w[0])) : q.bx, w ? w[2] : 0, h] : [q.y, null, q, null, 0, 0, h]);
      const lie = pressed(q); if (lie) lieDown(list[list.length - 1], q, ...lie);
    }
  },
  beams(list) {
    for (const b of S.beams) {
      if (b.crit ? STAGES.shot : STAGES.rifle) continue; /* 조준 사격은 fx/shot.js 의 창, 일반 사격은 fx/rifle.js 의 탄으로 */
      const p = b.t / b.m, w = b.crit ? 22 : 6, len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1) || 1, ux = (b.x2 - b.x1) / len, uy = (b.y2 - b.y1) / len;
      for (let q = 0; q < len; q += 40) {
        const e = Math.min(len, q + 41), za = b.z1 + (Z - b.z1) * q / len, zb = b.z1 + (Z - b.z1) * e / len, x1 = b.x1 + ux * q, y1 = b.y1 + uy * q, x2 = b.x1 + ux * e, y2 = b.y1 + uy * e;
        list.push([(y1 + y2) / 2, () => {
          line(x1, y1 * K - za, x2, y2 * K - zb, b.crit ? '#EF9F27' : STAGES.shot ? '#8fc8ff' : '#5DCAA5', w * p);
          line(x1 - ux * 2, (y1 - uy * 2) * K - za, x2, y2 * K - zb, '#FFFFFF', w * p * 0.45);
        }]);
      }
    }
  },
  shots(list) {
    const o = turning(); for (const b of S.shots) if (!(o && b.mine && Math.hypot(b.x - o.x, b.y - o.y) < 8)) list.push([b.y, () => { /* 되돌릴 총알은 십자와 함께 보임 */
      const x = b.x, y = b.y * K - (b.h || Z);
      if (b.mine && STAGES.parry) return drawBack(b, y);
      line(x, y, x - b.vx * 0.04, y - b.vy * 0.04 * K, b.mine ? '#5DCAA5' : FOES[b.from].shot[0], 7);
      g.fillStyle = b.mine ? '#5DCAA5' : FOES[b.from].shot[1]; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
    }]);
  },
});
/* air: 맨 앞에 뜨는 것 */
Object.assign(LAYERS.air, {
  rings() {
    for (const o of S.rings) {
      if (replaced(o)) continue; /* 새 단계가 대신하는 옛 고리 */
      const p = 1 - o.t / 0.25, r = o.r * (1 - (1 - p) * (1 - p));
      g.strokeStyle = o.as && STAGES[o.as] ? o.alt : o.c; g.lineWidth = o.w * (1 - p) + 0.5; g.beginPath(); g.ellipse(o.x, o.y * K - Z, r, r * K, 0, 0, TAU); g.stroke();
    }
  },
  bits() {
    for (const p of S.bits) {
      if (replaced(p)) continue; /* 새 단계가 대신하는 옛 조각 */
      const own = p.as && STAGES[p.as] ? p.alt : p.c, c = STAGES.light ? bitColor(p, own) : own;
      if (p.puff) { const u = 1 - p.t / p.puff; dot(p.x, p.y * K - p.z, p.s * (0.5 + u) * (1 - u * u), c, 0.85 * (1 - u)); } else box(p.x - p.s / 2, p.y * K - p.z - p.s / 2, p.s, p.s, c);
    }
  },
  flare() { if (STAGES.light) drawHalo(); },
  bloom() { drawBloom(); },
  near() { if (deep()) drawNear(); },
  push() { drawPush(); },
  hit() { drawWound(); },
  parry() { drawClash(); },
  late() { drawLate(); },
  vital() { drawVital(); },
});
/* screen: 카메라와 상관없이 화면에 붙은 것 */
Object.assign(LAYERS.screen, {
  dim() { if (STAGES.light) drawEdge(); },
  hurt() {
    if (STAGES.hit) return drawEdgeHit(ebbing());
    if (S.hurt > 0) { g.strokeStyle = `rgba(226,75,74,${Math.min(0.8, S.hurt * 2)})`; g.lineWidth = 18; g.strokeRect(0, 0, W, H); }
  },
  white() {
    if (S.white > 0 && !calm && !silent()) box(0, 0, W, VH, '#fff6ea');
  },
  arrows() {
    for (const e of S.foes) {
      if (e.drop > 0 || S.scene || V.held) continue;
      const x = e.x - S.cx, y = e.y * K - Z - S.cy;
      if (x > -8 && x < W + 8 && y > -8 && y < VH + 8) continue;
      const dx = x - W / 2, dy = y - VH / 2, m = Math.min((W / 2 - 16) / Math.abs(dx || 1), (VH / 2 - 16) / Math.abs(dy || 1)), a = Math.atan2(dy, dx);
      g.save(); g.translate(W / 2 + dx * m, VH / 2 + dy * m); g.rotate(a);
      g.fillStyle = FOES[e.kind].top; g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, 8); g.lineTo(-7, -8); g.fill(); g.restore();
    }
  },
  bossBar() { Boss.bar(); },
  cursor() {
    if (STAGES.hud) return drawCursor();
    const mx = S.mx, my = S.my;
    if (S.weapon === 1) {
      if (S.reload) {
        g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(mx, my, 14, 0, TAU); g.stroke();
        g.strokeStyle = '#9FE1CB'; g.beginPath(); g.arc(mx, my, 14, -TAU / 4, -TAU / 4 + TAU * (1 - S.reload / P.reload)); g.stroke();
      } else {
        if (S.rmb) { g.strokeStyle = S.ready ? '#FAC775' : '#FFFFFF'; g.lineWidth = S.ready ? 3 : 1.5; g.beginPath(); g.arc(mx, my, ringR(), 0, TAU); g.stroke(); }
        if (S.readyT) { g.strokeStyle = '#FAC775'; g.lineWidth = S.readyT * 20; g.beginPath(); g.arc(mx, my, 8 + (0.2 - S.readyT) * 110, 0, TAU); g.stroke(); }
      }
    }
    line(mx - 4, my, mx + 4, my, '#FFFFFF', 1.5); line(mx, my - 4, mx, my + 4, '#FFFFFF', 1.5);
  },
  hud() {
    if (STAGES.hud) return;
    box(0, H - 44, W, 44, '#1e2215');
    for (const n of [1, 2]) {
      const x = n === 1 ? 12 : 72, on = S.weapon === n;
      box(x, H - 37, 54, 30, on ? '#4a5230' : '#2c311c');
      if (on) { g.strokeStyle = '#EAF3DE'; g.lineWidth = 1.5; g.strokeRect(x, H - 37, 54, 30); }
      g.fillStyle = on ? '#FFFFFF' : '#a5a97c'; g.font = '500 12px sans-serif'; g.textAlign = 'left'; g.fillText(n, x + 6, H - 18);
      if (n === 1) { box(x + 18, H - 26, 28, 5, on ? '#FFFFFF' : '#a5a97c'); box(x + 21, H - 22, 6, 8, on ? '#FFFFFF' : '#a5a97c'); }
      else { line(x + 19, H - 14, x + 25, H - 18, on ? '#FFFFFF' : '#a5a97c', 5); line(x + 25, H - 18, x + 46, H - 31, '#ED93B1', 4); }
    }
    for (let i = 0; i < MAG; i++) box(142 + i * 11, H - 31, 7, 18, S.magFlash ? '#FFFFFF' : i < S.ammo ? '#9FE1CB' : '#4a5230');
    box(224, H - (USE_STAMINA ? 32 : 27), 220, 9, '#4a5230'); box(224, H - (USE_STAMINA ? 32 : 27), 2.2 * S.hp, 9, S.hurt ? '#FFFFFF' : S.hp <= 30 ? '#F09595' : '#EFEFEF');
    if (USE_STAMINA) box(224, H - 18, 160, 6, '#4a5230'); if (USE_STAMINA) box(224, H - 18, 1.6 * S.stam, 6, S.stamFlash || S.stun ? '#F09595' : '#FAC775');
  },
  fallen() { if (S.dead) dusk(); },
  veil() {
    if (S.lift > 0) { g.globalAlpha = S.lift / 0.18; box(0, 0, W, H, '#090b14'); g.globalAlpha = 1; }
  },
  paused() {
    if (!S.on) {
      box(0, 0, W, H, 'rgba(24,28,12,.6)');
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(W / 2 - 18, H / 2 - 26); g.lineTo(W / 2 + 28, H / 2); g.lineTo(W / 2 - 18, H / 2 + 26); g.fill();
    }
  },
});
