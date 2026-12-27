// 자동으로 싸우는 손. 늘 같은 순서로 움직이므로 소리만 바꿔 견줄 수 있음. _mix.js 와 _rec.js 가 함께 씀
import { kit, F } from './_kit.js';
export function fighter(G) {
  const { S } = G, { key, mouse } = kit(G); let bs = 5; const r = () => (bs = bs * 48271 % 2147483647) / 2147483647; let act = 0, k = 0, mode = 1;
  return {
    begin() { act = k = 0; mode = 1; },
    /* i 번째 프레임, 싸움이 시작된 뒤 T 초 */
    move(i, T) {
      const near = S.foes.filter(e => !(e.drop > 0)).sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[0]; S.hp = Math.max(S.hp, 45);
      if (near) { S.mx = near.x - S.cx; S.my = near.y * 0.6 - 20 - S.cy; }
      if (near && T > act && !S.scene) {
        const d = Math.hypot(near.x - S.x, near.y - S.y); act = T + 0.3 + r() * 0.25; k++;
        for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) key(q, false);
        if (k % 14 === 0) { mode = 3 - mode; key('Digit' + mode); }
        const dx = near.x - S.x, dy = near.y - S.y, go = mode === 2 ? d > 90 : d > 260, away = mode === 1 && d < 130; if (go || away) { const s = away ? -1 : 1; if (Math.abs(dx) > 30) key(dx * s > 0 ? 'KeyD' : 'KeyA'); if (Math.abs(dy) > 30) key(dy * s > 0 ? 'KeyS' : 'KeyW'); } else key(r() < 0.5 ? 'KeyA' : 'KeyD');
        if (r() < 0.16) { key('Space'); } else key('Space', false);
        if (mode === 1) { if (r() < 0.25) mouse(2, true); else if (r() < 0.5) mouse(2, false); mouse(0, true); } else if (d < 110) mouse(0, true);
      }
      if (mode === 2 && i % 3 === 0) { const hot = S.shots.some(b => !b.mine && Math.hypot(b.x - S.x, b.y - S.y) < 60) || S.foes.some(e => e.state === 'rush' && Math.hypot(e.x - S.x, e.y - S.y) < 110); if (hot && r() < 0.6) { mouse(2, true); mouse(2, false); } }
    },
    end() { for (const q of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']) key(q, false); mouse(2, false); key('Digit1'); },
  };
}
/* 게임의 난수를 정해진 순서로 */
export function fixed(seed = 11) { const real = Math.random; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; return () => { Math.random = real; }; }
