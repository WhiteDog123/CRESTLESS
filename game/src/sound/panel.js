/* 화면 아래의 소리 조절 막대. 공개판에서는 치트 패널(release/page.js) 안에 나옴 */
import { cv } from '../core/config.js';
import { S } from '../core/state.js';
import { play, setVolume, sleep, volume, wake } from './engine.js';

export function panel() {
  const tune = document.getElementById('tune'), rows = [];
  for (const [k, name] of [['music', '음악'], ['effects', '효과음']]) {
    const row = document.createElement('div'); row.className = 'sound';
    row.innerHTML = `<label for="v-${k}">${name}</label><input type="range" id="v-${k}" min="0" max="1.6" step="0.01"><output for="v-${k}"></output>`;
    const [, inp, out] = row.children, show = () => { out.textContent = Math.round(volume[k] * 100) + '%'; }; inp.value = volume[k]; show();
    inp.oninput = () => { wake(); setVolume({ [k]: +inp.value }); show(); };
    if (k === 'effects') inp.onchange = () => { wake(); play('hit'); };
    inp.onblur = e => { if (!S.on && e.relatedTarget !== cv) sleep(); };
    rows.push(row);
  }
  const row = document.createElement('div'); row.className = 'sound'; rows.push(row);
  /* 한쪽 귀로 듣는 사람을 위해 양쪽을 합칠 수 있음 */
  for (const [k, on, off] of [['off', '소리 켜기', '소리 끄기'], ['mono', '양쪽 나눠 듣기', '양쪽 합쳐 듣기']]) { const b = document.createElement('button'), name = () => { b.textContent = volume[k] ? on : off; b.setAttribute('aria-pressed', !!volume[k]); }; b.onmousedown = e => e.preventDefault(); b.onclick = () => { setVolume({ [k]: !volume[k] }); name(); }; name(); row.append(b); }
  tune.prepend(...rows);
}
