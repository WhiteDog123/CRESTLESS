// 선명한 화면(STAGES.sharp): 도트가 모니터 도트의 정수배인지, 잘리지 않는지, 조준이 맞는지, 끄면 예전 크기인지
import { dotSize } from '../src/view/screen.js';
import { snapTo } from '../src/view/brush.js';
export default function (G) {
  const { S, STAGES, cv, draw, check } = G, own = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  for (const [w, h, r, n] of [[2545, 1300, 1, 3], [1265, 700, 2, 3], [1360, 800, 1, 2], [2039, 1200, 1, 2], [1088, 640, 1.25, 2], [1360, 800, 1.5, 3]]) check(`${w}×${h}, 배율 ${r}`, dotSize(w, h, r) === n, dotSize(w, h, r));
  check('좁은 창은 뚝 작아지지 않고 창에 맞음', dotSize(1359, 800, 1) === 1359 / 680 && dotSize(1020, 900, 1) === 1.5 && dotSize(340, 400, 1) === 0.5);
  /* 배율을 바꿔 가며: 캔버스 크기, 놓인 자리, 조준 */
  for (const r of [1, 1.1, 1.25, 1.5, 1.75, 2, 2.5]) {
    Object.defineProperty(window, 'devicePixelRatio', { value: r, configurable: true }); STAGES.sharp = false; draw(); STAGES.sharp = true; draw();
    const b = cv.getBoundingClientRect(), n = cv.width / 680, whole = dotSize(document.documentElement.clientWidth, innerHeight, r) >= 2, near = v => Math.abs(v - Math.round(v)) < 0.05;
    check(`배율 ${r}: 정수배`, Number.isInteger(n) && n >= 2 && cv.height === 400 * n, n); if (!whole) check(`배율 ${r}: 좁은 창을 채움`, b.width > innerWidth - 40 || b.height > innerHeight - 40, [b.width, b.height]); else check(`배율 ${r}: 1대1`, Math.abs(b.width * r - cv.width) < 0.05 && Math.abs(b.height * r - cv.height) < 0.05, b.width * r + ' / ' + cv.width);
    check(`배율 ${r}: 자리`, near((b.left + scrollX) * r) && near((b.top + scrollY) * r), [b.left * r, b.top * r]); check(`배율 ${r}: 잘리지 않음`, b.left >= 0 && b.right <= innerWidth && b.height <= innerHeight, [b.left, b.right, b.height]);
    check(`배율 ${r}: 카메라는 모니터 도트 단위`, snapTo(0.3) === Math.round(0.3 * n) / n);
    for (const [x, y] of [[0, 0], [340, 200], [611, 37], [680, 400]]) { dispatchEvent(new MouseEvent('mousemove', { clientX: b.left + x * b.width / 680, clientY: b.top + y * b.height / 400 })); check(`배율 ${r}: 조준 ${x},${y}`, Math.hypot(S.mx - x, S.my - y) <= 1.5 * 680 / b.width, [S.mx, S.my]); }
  }
  if (own) Object.defineProperty(window, 'devicePixelRatio', own); else delete window.devicePixelRatio;
  STAGES.sharp = false; draw(); const d = Math.max(1, Math.min(3, devicePixelRatio));
  check('끄면 예전 크기', cv.width === Math.floor(680 * d) && cv.height === Math.floor(400 * d) && !cv.style.cssText && !document.body.style.maxWidth, cv.width + ' ' + cv.style.cssText);
  STAGES.sharp = true; draw(); check('켜면 곧바로 바뀜', !!cv.style.width);
}
