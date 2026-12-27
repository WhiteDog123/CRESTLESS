/* 시간을 나누는 두 가지. 화면이 그려질 때마다 도는 것과, 늘 같은 간격으로만 나아가는 것 */

/* on() 이 참인 동안 화면마다 frame(지난 시간) 을 부름. 한 번에 most 초를 넘지 않음 */
export function Loop({ frame, on, most = 0.033 }) {
  let last = 0;
  const turn = now => { if (!on()) return; const dt = last ? Math.min(most, (now - last) / 1000) : 0; last = now; frame(dt); requestAnimationFrame(turn); };
  return { start() { last = 0; requestAnimationFrame(turn); } };
}
/* 고정 걸음. const B = Beat(60); for (let n = B.take(dt); n--;) step(1 / 60);
   early 만큼 차면 미리 한 걸음을 내어, 화면이 60장 안팎일 때 0걸음과 2걸음이 번갈아 나오지 않음. most 를 넘겨 밀린 걸음은 버림 */
export function Beat(rate = 60, { most = 4, early = 0.9 } = {}) {
  return { owed: 0, beats: 0, take(dt) { let n = 0; for (this.owed = Math.min(most, this.owed + dt * rate); this.owed >= early; this.owed--) n++; return this.beats = n; }, reset() { this.owed = 0; } };
}
