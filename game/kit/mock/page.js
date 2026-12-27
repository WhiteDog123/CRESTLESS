/* 시안 화면의 뼈대. html 에는 이것을 부르는 한 줄만 있으면 됨: Page('제목', { width: 680, height: 400 })
   게임 화면(#cv), 안 단추(#kinds), 설명(#note), 장면 단추(#parts), 도구(#tools)를 만들고, 오류가 나면 화면에 적음. 게임 코드가 #cv 를 찾기 전에 부를 것 */
const CSS = `body{margin:0;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px;box-sizing:border-box;background:#1b1d1a;color:#f1f1ee;font-family:system-ui,sans-serif}
#cv{cursor:default;pointer-events:none;image-rendering:pixelated;flex:none}.row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.row:empty{display:none}#kinds button{font-size:15px;padding:9px 16px}
button{font:inherit;font-size:14px;padding:6px 12px;background:#2c2f2a;color:#f1f1ee;border:1px solid #4b4f47;border-radius:6px;cursor:pointer}button:hover{background:#383c35}button:focus-visible{outline:2px solid #6fa4f5;outline-offset:2px}
button[aria-pressed=true]{background:#e6ebf7;color:#16275e;border-color:#e6ebf7}#note{margin:0;color:#b9b9b2;text-align:center;min-height:1.4em}#bad{color:#f09595;white-space:pre-wrap}`;
const el = (tag, o = {}) => Object.assign(document.createElement(tag), o);
export function Page(title, { width, height }) {
  Object.defineProperty(window, 'devicePixelRatio', { value: 1, configurable: true }); /* 도트 하나를 정수배로 키우기 위해 1배로 그림 */
  document.title = title; document.head.append(el('style', { textContent: CSS }));
  const cv = el('canvas', { id: 'cv', width, height }), bad = el('div', { id: 'bad', role: 'alert' }), row = id => el('div', { id, className: 'row', role: 'group' }); document.body.append(bad, cv, row('kinds'), el('p', { id: 'note' }), Object.assign(named('장면'), { id: 'parts' }), row('tools'));
  const say = m => { bad.textContent += m + '\n'; }; addEventListener('error', e => say(e.message)); addEventListener('unhandledrejection', e => say(e.reason?.message || e.reason));
  const fit = () => { const r = dots(), most = Math.min((innerWidth - 24) * r / width, Math.max(260, innerHeight - 170) * r / height), n = most >= 1 ? Math.floor(most) : Math.max(0.3, most); cv.style.width = width * n / r + 'px'; cv.style.height = height * n / r + 'px'; }; addEventListener('resize', fit); fit();
  return cv;
}
/* 이름표가 붙은 단추 줄. 여러 줄을 쌓아도 이름표와 단추의 왼쪽 끝이 맞음 */
export function named(name, ...buttons) { const e = el('div'), b = el('span', { textContent: name }); e.setAttribute('role', 'group'); e.setAttribute('aria-label', name); e.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;position:relative;box-sizing:border-box;padding-left:50px;width:min(760px,100%)'; b.style.cssText = 'position:absolute;left:0;top:7px;color:#a5a69e;font-size:14px'; e.append(b, ...buttons); return e; }
/* 재생 단추의 그림. 이름은 마우스를 올리면 나오고, 화면을 읽어 주는 도구에도 들림. icon(단추, 그림 이름, 이름) */
const dial = (x, y) => `<path d="M4 17a9 9 0 1 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 14L${x} ${y}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="14" r="2"/>`;
const ICONS = {
  play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  back: '<path d="M5 4h3v16H5zM20 4v16L9 12z"/>', next: '<path d="M16 4h3v16h-3zM4 4v16l11-8z"/>',
  slowest: dial(6.6, 14.6), slow: dial(8.8, 9.6), full: dial(17, 11), /* 속도계의 바늘: 낮음, 조금 낮음, 높음 */
};
export function icon(b, shape, name) { b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" style="display:block">${ICONS[shape]}</svg>`; b.title = name; b.setAttribute('aria-label', name); return b; }
/* 모니터의 진짜 배율. devicePixelRatio 를 1로 묶어 두었으므로 따로 잼 */
export function dots() { if (!matchMedia('(min-resolution: 1.01dppx)').matches) return 1; let a = 1, b = 5; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; matchMedia(`(min-resolution: ${m}dppx)`).matches ? a = m : b = m; } return Math.round(a * 100) / 100; }
