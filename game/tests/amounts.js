// 화면의 빠르기(1초 31, 144, 165번)가 달라도 땅의 먼지, 흙덩이, 자국, 불씨와 물결의 양이 60번과 비슷한지
import { counts, ripple } from '../src/fx/ground.js';
import { kit } from './_kit.js';
export default function (G) {
  const { S, STAGES, step, dash, check, note } = G, { calm } = kit(G), WHAT = { marks: '자국', puffs: '먼지', clods: '흙덩이', embers: '불씨', wave: '물결' }, real = Math.random; STAGES.boost = STAGES.skid = STAGES.step = true;
  const swell = () => { let m = 0; for (let y = S.y - 120; y <= S.y + 120; y += 8) for (let x = S.x - 120; x <= S.x + 120; x += 8) { const r = ripple({ x, y }); if (r) m += Math.abs(r[0]); } return m; };
  /* 떠 있는 수를 시간으로 평균 냄. 길이가 3초인 같은 조작을 자리를 옮겨 여러 번 */
  const amount = (fps, keys, starts) => {
    const sum = { marks: 0, puffs: 0, clods: 0, embers: 0, wave: 0 }, dt = 1 / fps;
    for (let n = 0; n < 8; n++) {
      calm({ dashCd: 0, slide: 0, boost: false, vx: 0, vy: 0, hold: true, foes: [], x: 520 + n * 31, y: 1700 }); let went = -1, seen = 0;
      for (let i = 0; i < fps * 3; i++) {
        const at = i / fps + 1e-6, q = Math.floor(at / starts); S.inv = 9; S.stam = 100; S.foes = []; S.keys.clear(); for (const k of keys(at)) S.keys.add(k); if (q !== went) { went = q; dash(); }
        step(dt); const c = counts(); for (const k in c) if (k in sum) sum[k] += c[k] * dt; if (at >= seen) { sum.wave += swell() * 0.1; seen += 0.1; }
      }
    }
    return sum;
  };
  const WAY = ['KeyD', 'KeyW', 'KeyA', 'KeyS'], PLAY = {
    '꺾으며 부스트': [t => ['Space', WAY[Math.floor(t / 0.5) % 4]], 9],
    '부스트 뒤 미끄러짐': [t => t % 1.5 < 0.6 ? ['Space', WAY[Math.floor(t / 1.5) * 2]] : [], 1.5],
    '짧은 대시': [t => [WAY[Math.floor(t / 0.75) % 2 * 2]], 0.75], '짧은 대시(dash 단계)': [t => [WAY[Math.floor(t / 0.75) % 2 * 2]], 0.75],
  };
  for (const name in PLAY) {
    STAGES.dash = name !== '짧은 대시'; /* 새 대시는 불씨와 물결을 내지 않으므로 옛 대시와 따로 잼 */
    const base = amount(60, ...PLAY[name]);
    for (const fps of [31, 144, 165]) { const got = amount(fps, ...PLAY[name]), off = Object.keys(base).map(k => [WHAT[k], got[k] === base[k] ? 0 : Math.round((got[k] / base[k] - 1) * 100)]); check(`${name}: ${fps}번의 양이 60번과 비슷함`, base.puffs > 0 && off.every(o => Math.abs(o[1]) <= 15), off.map(o => `${o[0]} ${o[1]}%`).join(', ')); note && note(`${name} ${fps}번: ` + off.map(o => `${o[0]} ${o[1]}%`).join(', ')); }
  }
  STAGES.dash = true; S.hold = false; S.keys.clear(); Math.random = real;
}
