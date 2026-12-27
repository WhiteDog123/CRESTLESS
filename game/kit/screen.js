/* 도트 화면: 게임의 도트 하나가 모니터 도트의 정수배가 되도록 캔버스의 크기와 자리를 정함
     const V = Screen({ cv, width: 680, height: 400, pen: n => { cv.width = 680 * n; cv.height = 400 * n; } });
     V.watch(() => 다시 그리기); 그리기의 맨 앞에서 V.fit(true);
   보이는 범위(width × height)는 늘 같고 남는 자리는 페이지 바탕. 2배가 들어가지 않는 좁은 창에서는 정수배를 포기하고 창에 맞게 부드럽게 줄임 */
const { ceil, floor, max, min, round, abs } = Math;
/* 창의 너비와 높이(CSS 픽셀), 모니터 배율 → 도트 하나의 크기(모니터 도트). fill 이면 정수배를 지키지 않고 창을 꽉 채움 */
export const DotSize = (W, H) => (wide, high, r, fill) => { const n = min(wide * r / W, high * r / H); return !fill && n >= 2 - 1e-6 ? floor(n + 1e-6) : n; };

/* pen(n) 캔버스에 그리는 배율을 바꿈. 캔버스 크기를 바꾸면 그림이 지워지므로 곧바로 다시 그릴 때만 불림. before 껐을 때 돌아갈 배율 */
export function Screen({ cv, width: W, height: H, pen: set, before = 1, fill = () => false }) {
  const root = document.documentElement, body = document.body, ratio = () => window.devicePixelRatio || 1, dotSize = DotSize(W, H);
  let on = false, old = true, was = '', seen = 0, now = before; /* old: 다시 재야 함, seen: 잴 때의 모니터 배율 */
  const change = n => { now = n; set(n); };
  return {
    dotSize,
    fit(want = true) {
      if (want !== on) { on = want; old = true; if (!on) { cv.style.cssText = body.style.maxWidth = root.style.scrollbarGutter = ''; change(before); } }
      if (!on || !old && seen === ratio()) return;
      old = false; root.style.scrollbarGutter = 'stable'; /* 스크롤 막대가 생기고 없어져도 크기가 흔들리지 않게 */
      const all = fill(), r = seen = ratio(), wide = root.clientWidth, high = window.innerHeight, n = dotSize(wide, high, r, all), even = abs(n - round(n)) < 1e-6, w = floor(W * n + 1e-6), h = floor(H * n + 1e-6), pen = n >= 1 ? max(2, ceil(n - 1e-6)) : 1; /* pen: 캔버스에 그리는 크기 */ was = [wide, high, r].join();
      body.style.maxWidth = max(W, w / r) + 'px'; /* 아래 단추 줄도 화면 폭에 맞춤 */
      cv.style.cssText = `width:${w / r}px;height:${h / r}px;margin:0;image-rendering:${n < 2 || !even ? 'auto' : 'pixelated'}`;
      /* 왼쪽 위를 모니터 도트에 딱 맞춤. 자리가 빠듯하면 위 여백을 줄임 */
      const at = cv.getBoundingClientRect(), x = at.left + window.scrollX, y = at.top + window.scrollY;
      cv.style.marginLeft = max(0, floor((wide * r - w) / 2)) / r - x + 'px';
      const mid = max(0, floor((high * r - h) / 2)); cv.style.marginTop = (all ? mid : min(round(y * r), mid)) / r - y + 'px'; /* fill: 창의 한가운데 */
      if (now !== pen) change(pen);
    },
    /* 창 크기, 브라우저 확대, 다른 모니터로 옮기기. 바뀌면 draw 를 부름 */
    watch(draw) {
      const look = () => { if (!on || was === [root.clientWidth, window.innerHeight, ratio()].join()) return; old = true; draw(); };
      addEventListener('resize', look); new ResizeObserver(look).observe(root); setInterval(look, 500); /* 모니터 배율만 바뀌면 알림이 오지 않을 수 있음 */
    },
  };
}
