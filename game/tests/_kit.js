/* 검사에서 함께 쓰는 도구 */
export const F = 1 / 60;
export function kit(G) {
  const { S, step } = G;
  const run = (t, f) => { for (let i = 0; i < Math.round(t / F); i++) { step(F); if (f && f(i * F) === false) return i * F; } return t; };
  const mouse = (b, down) => (down ? G.cv : window).dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  const key = (code, down = true) => G.cv.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const face = e => { S.mx = e.x - S.cx; S.my = e.y * 0.6 - 20 - S.cy; };
  const calm = o => { G.restart(); S.keys.clear(); S.swing = null; S.rmb = S.guard = false; S.parryT = 0; S.lastGuard = -9; S.keys.clear(); Object.assign(S, { on: true, inv: 0, dash: 0, weapon: 1, scene: null, ...o }); };
  /* 보스 한 대를 원하는 상태로 세움 */
  const boss = (phase = 1, o = {}) => {
    G.restart(G.WAVES.findIndex(w => w.boss)); calm(); run(0.6); S.scene = null; const e = S.foes[0]; e.born = S.t; e.x = S.x + 260; e.y = S.y; e.face = Math.PI;
    Object.assign(e, { state: 'aim', t: 0.7, age: 0, n: 0, hit: false }, phase === 2 ? { phase: 2, hp: 20, t: 0.35 } : {}, o); return e;
  };
  /* 일반 적 한 대 */
  const foe = (kind, dx, o = {}) => { calm(); S.hold = true; S.foes = []; G.spawn(kind); const e = S.foes[0]; Object.assign(e, { x: S.x + dx, y: S.y, drop: 0, face: Math.PI }, o); return e; };
  return { run, mouse, key, face, calm, boss, foe };
}
export const near = (a, b, d = 0.05) => Math.abs(a - b) <= d;
/* 그리는 코드는 모두 돌리되 화면에 칠하지는 않음. 규칙과 난수, 캐릭터의 그림만 볼 때 두 배쯤 빠름. 그동안 화면을 읽으면 오류
   blind(G) 는 검사가 끝날 때까지, blind(G, f) 는 f 가 도는 동안만 */
const PAINT = ['drawImage', 'fill', 'fillRect', 'stroke', 'strokeRect', 'fillText', 'clearRect', 'putImageData'];
let shut = 0;
export function blind(G, f) {
  const g = G.cv.getContext('2d');
  if (!shut++) { for (const k of PAINT) g[k] = () => {}; g.getImageData = () => { throw new Error('칠하지 않은 화면을 읽음'); }; }
  if (!f) return; try { return f(); } finally { if (!--shut) { for (const k of PAINT) delete g[k]; delete g.getImageData; } }
}
