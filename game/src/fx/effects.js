/* 나중에 더한 비주얼 단계를 한데 묶음. 단계 하나가 파일 하나: blast 적이 터짐, saber 사벨 3타, shot 조준 사격, parry 패링, hit 맞고 막기, late 늦은 패링, lane 돌진 예고, weight 보스의 무게, strike 때리는 순간의 땅, life 멈출 때의 김, arrive 적의 착지, dash 대시, heat 충격파와 아지랑이, glare 강한 빛의 번짐과 긴 그림자, impact 맞은 적의 몸과 상처, rifle 일반 사격, remains 싸운 자리에 남는 것, crumble 무너지는 폐허, wind 바람, ram 래밍 */
import { STAGES } from '../core/stages.js';
import { Ruin } from '../core/state.js';
import { ripple } from './ground.js';
import { blastReset, blastStep, drawHoops, listBlast, shineBlast, shiver } from './blast.js';
import { cutOf, gust, listSaber, saberReset, saberStep, shineSaber } from './saber.js';
import { furrow, listShot, shineShot, shotReset, shotStep } from './shot.js';
import { parryReset, parryStep, shineParry, sweep } from './parry.js';
import { drawPlateShade, listPlates, shineWound, woundReset, woundStep } from './hit.js';
import { lateReset } from './late.js';
import { laneStep, listLane } from './lane.js';
import { drawWeight, listWeight, wash, weightReset, weightStep } from './weight.js';
import { strikeReset, strikeStep } from './strike.js';
import { arriveReset, arriveStep, crush, dent, drawArrive, listArrive } from './arrive.js';
import { forget } from '../art/life.js';
import { listSteam } from './life.js';
import { impactReset, impactStep, listImpact } from './impact.js';
import { listRifle, rifleReset, rifleStep, rustle, shineRifle } from './rifle.js';
import { flat, remainsReset, remainsStep } from './remains.js';
import { crumbleReset, crumbleStep, listCrumble } from './crumble.js';
import { windReset, windStep } from './wind.js';
import { hudReset, hudStep } from '../view/hud.js';
import { drawRam, listRam, ramReset, ramStep, ramWind, shineRam } from './ram.js';
import { bangReset, bangStep } from './bang.js';
import { comb, heatReset, heatStep, listHaze } from './heat.js';
import { glareReset, glareStep } from './glare.js';
import { dashReset, dashStep, dashWind, listDash } from './dash.js';

/* 단계를 꺼도 계산은 계속하고 그리지만 않으므로, 켜는 순간 바로 보임 */
export function effectsStep(dt) { bangStep(dt); heatStep(dt); glareStep(); blastStep(dt); saberStep(dt); shotStep(dt); parryStep(dt); woundStep(dt); laneStep(); weightStep(dt); strikeStep(); arriveStep(dt); hudStep(dt); dashStep(dt); impactStep(dt); rifleStep(dt); remainsStep(dt); crumbleStep(dt); windStep(dt); ramStep(); }
export function effectsReset() { bangReset(); heatReset(); glareReset(); blastReset(); saberReset(); shotReset(); parryReset(); woundReset(); lateReset(); weightReset(); strikeReset(); forget(); arriveReset(); hudReset(); dashReset(); impactReset(); rifleReset(); remainsReset(); crumbleReset(); windReset(); ramReset(); }
export function layEffects() { if (STAGES.arrive) drawArrive(); drawWeight(); drawHoops(); drawPlateShade(); if (STAGES.ram) drawRam(); } /* 땅에 붙는 것 */
export function listEffects(list) { listBlast(list); listSaber(list); listShot(list); listPlates(list); if (STAGES.lane) listLane(list); listWeight(list); listSteam(list); listHaze(list); if (STAGES.arrive) listArrive(list); if (STAGES.dash) listDash(list); listImpact(list); listRifle(list); listCrumble(list); if (STAGES.ram) listRam(list); }
export function shineEffects(add) { if (STAGES.blast) shineBlast(add); if (STAGES.saber) shineSaber(add); if (STAGES.shot) shineShot(add); if (STAGES.parry) shineParry(add); if (STAGES.hit) shineWound(add); if (STAGES.rifle) shineRifle(add); if (STAGES.ram) shineRam(add); }

/* 풀 한 포기가 받는 [눕힘, 밝기, 들림]을 모두 더함. 잔잔하면 null */
const plus = (a, b) => a && b ? [a[0] + b[0], a[1] + b[1], (a[2] || 0) + (b[2] || 0)] : a || b;
export function sway(q) {
  let w = ripple(q);
  if (STAGES.blast) w = plus(w, shiver(q));
  if (STAGES.saber) w = plus(w, gust(q));
  if (STAGES.shot) w = plus(w, furrow(q));
  if (STAGES.parry) w = plus(w, sweep(q));
  if (STAGES.weight) w = plus(w, wash(q));
  if (STAGES.rifle) w = plus(w, rustle(q));
  if (STAGES.arrive) w = plus(w, crush(q));
  if (STAGES.dash) w = plus(w, dashWind(q));
  if (STAGES.heat) w = plus(w, comb(q));
  if (STAGES.ram) w = plus(w, ramWind(q));
  if (w) w[1] = Math.max(-0.4, Math.min(0.6, w[1]));
  return w;
}

const least = (a, b) => a && b ? Math.min(a, b) : a || b;
/* 풀 한 포기의 높이(Ruin.TH 를 온 키로 친 점). 베이거나 눌리지 않았으면 0. h: 이 풀의 온 키 */
export function heightOf(q, h = Ruin.TH) { return least(least(cutOf(q), STAGES.arrive ? dent(q) : 0), flat(q, h)); }
