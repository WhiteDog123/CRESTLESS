/* 누르기 전의 어두운 화면: C의 베일 자리에 실금이 가 있고, 노을빛이 숨 쉬듯 새어 나옴. 누르면 닫혔다가 베임(처음 안에서 마우스에 대한 반응을 뺀 것)
   멈춘 것으로 보이지 않게, 글자 없이 누르고 싶게 하려는 것. 누르기 전에는 브라우저가 소리를 막음 */
import { cl } from '../art/sprite.js';
import { H, W, g } from '../core/config.js';
import { base, bloom, cutAt, dark } from './logo.js';
import { LOGO } from './mark.js';
import { OX, OY, frame } from './palace.js';
import { scenery } from './title.js';

const { floor, round, abs } = Math, ease = u => (u = cl(u), u * u * (3 - 2 * u));
const CX = LOGO.x + 35, BREATH = 3.2, SHUT = 0.11; /* C의 가운데, 숨 한 번, 누른 뒤 닫히는 시간 */
let t = 0;
const breath = () => { const p = t % BREATH / BREATH; return p < 0.42 ? ease(p / 0.42) : 1 - ease((p - 0.42) / 0.58); };

/* 높이 high, 반너비 wide 의 뾰족한 틈. 속에는 실제 노을의 뜰이 비침 */
function gap(high, wide, idle) {
  if (high < 0.3) return; const tall = x => high * cl(1 - abs(x - CX) / wide) ** 0.55, L = floor(CX - wide), R = CX + wide;
  g.save(); g.beginPath(); for (let x = L; x <= R; x += 2) g.lineTo(x, round(cutAt(x) - tall(x) / 2)); for (let x = R; x >= L; x -= 2) g.lineTo(x, round(cutAt(x) + tall(x) / 2) + 1); g.closePath(); g.clip();
  scenery(0, idle); frame(0, 0); g.globalAlpha = 0.72; g.fillStyle = '#ff9a4e'; g.fillRect(-OX, -OY, W, H); g.globalAlpha = 1; bloom(CX, cutAt(CX), 60, 0.95, '255,150,70'); bloom(CX, cutAt(CX), 60, 0.7, '255,225,160'); g.restore(); frame(0, 0);
  for (let x = L; x <= R; x += 2) { const h = tall(x), y = cutAt(x); if (h < 0.4) continue; g.globalAlpha = cl(1.25 - abs(x - CX) / wide); g.fillStyle = '#ffe2b0'; g.fillRect(x, round(y - h / 2), 2, 1); if (h > 1.4) { g.fillStyle = '#ff9f58'; g.fillRect(x, round(y + h / 2), 2, 1); } } g.globalAlpha = 1;
}
/* k: 1이면 그대로, 0이면 다 닫힘 */
function paint(k, idle) {
  const b = breath(), high = (1 + 2 * b) * k; frame(0, 0); dark(1);
  g.save(); g.translate(CX, cutAt(CX)); g.transform(1, (LOGO.to - LOGO.from) / LOGO.w, 0, 0.42, 0, 0); bloom(0, 0, 60 + 26 * b, (0.16 + 0.26 * b) * k, '255,140,64'); g.restore();
  gap(high, 26 + 26 * b, idle); base(round(high / 3)); g.translate(-OX, -OY); /* 뒤에 그리는 것은 게임 화면의 좌표를 씀 */
}
export const crack = {
  open() { t = 0; },
  step(dt) { t += dt; },
  show(idle) { paint(1, idle); },
  /* 누른 뒤 c초. 베는 장면 위에 닫히는 틈을 덮어 그림 */
  shut(c, idle) { const k = 1 - c / SHUT; if (k > 0) paint(k * k, idle); },
};
