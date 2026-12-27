/* 화면 아래의 수치 막대. 공개판에는 없음 */
import { DATA, USE_STAMINA } from './config.js';
import { P } from './tune.js';

const DEF = [
  ['speed', '이동 속도', 120, 420, 10, DATA.player.speed, ''],
  ['aimMove', '조준 중 속도', 0.2, 1, 0.05, DATA.player.aimMove, '배'],
  ['fireGap', '발사 후딜레이', 0.1, 1, 0.05, DATA.player.fireGap, '초'],
  ['hip', '비조준 퍼짐', 20, 160, 2, DATA.player.hip, ''],
  ['shrink', '조준원 수축', 0.2, 2, 0.05, DATA.player.shrink, '초'],
  ['grow', '이동 시 확대', 0.5, 8, 0.5, DATA.player.grow, ''],
  ['mouse', '마우스 흔들림', 0, 3, 0.1, DATA.player.mouse, ''],
  ['reload', '재장전', 0.4, 2.5, 0.1, DATA.player.reload, '초'],
  ['dashDist', '대시 거리', 60, 260, 10, DATA.player.dashDist, ''],
  ['dashTime', '대시 시간', 0.08, 0.4, 0.01, DATA.player.dashTime, '초'],
  ['dashCool', '대시 대기', 0, 1.5, 0.05, DATA.player.dashCool, '초'],
  ['boost', '부스트 시작', 260, 700, 10, DATA.player.boost, ''],
  ['boostMax', '부스트 최고', 430, 900, 10, DATA.player.boostMax, ''],
  ['ramReady', '래밍 준비', 0.2, 1.5, 0.05, DATA.player.ramReady, '초'],
  ['ram', '래밍 피해', 1, 8, 1, DATA.player.ram, ''],
  ['boostUse', '부스트 소모', 0, 80, 5, 30, '/초'],
  ['turn', '부스트 선회', 0, 10, 0.5, DATA.player.turn, ''],
  ['lean', '커서 쪽 시야', 0, 40, 1, DATA.player.lean, '%'],
  ['leanAim', '조준 중 시야', 0, 50, 1, DATA.player.leanAim, '%'],
  ['lead', '부스트 앞 시야', 0, 30, 1, DATA.player.lead, '%'],
  ['camK', '카메라 속도', 2, 20, 1, DATA.player.camK, ''],
  ['swing', '사벨 속도', 0.5, 2, 0.1, DATA.player.swing, '배'],
  ['spin', '3타 시간', 0.4, 1.6, 0.05, DATA.player.spin, '초'],
  ['parry', '패링 판정', 0.05, 0.4, 0.01, DATA.player.parry, '초'],
  ['regen', '스태미나 회복', 10, 100, 5, 40, '/초']
].filter(d => USE_STAMINA || !['boostUse', 'regen'].includes(d[0]));
const ui = {};
const fmt = (v, step) => v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
for (const [k, name, lo, hi, step, v, unit] of DEF) {
  const row = document.createElement('div');
  row.innerHTML = `<label for="p-${k}">${name}</label><input type="range" id="p-${k}" min="${lo}" max="${hi}" step="${step}" value="${v}"><output for="p-${k}"></output>`;
  const inp = row.children[1], out = row.children[2];
  const show = () => { P[k] = +inp.value; out.textContent = fmt(P[k], step) + unit; };
  inp.addEventListener('input', show); show();
  ui[k] = { inp, show, v };
  document.getElementById('tune').append(row);
}
document.getElementById('reset').onclick = () => { for (const k in ui) { ui[k].inp.value = ui[k].v; ui[k].show(); } };
document.getElementById('send').onclick = () => {
  const t = '전투 시험판 수치: ' + DEF.map(([k, name, , , step, , unit]) => name + ' ' + fmt(P[k], step) + unit).join(', ');
  const box = Object.assign(document.createElement('textarea'), { value: t }), btn = document.getElementById('send');
  document.body.append(box); box.select();
  btn.textContent = document.execCommand('copy') ? '복사했습니다' : '복사하지 못했습니다';
  box.remove(); setTimeout(() => { btn.textContent = '수치 복사하기'; }, 1500);
};
