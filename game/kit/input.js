/* 키보드와 마우스. 눌린 키를 모으고, 마우스의 자리를 게임의 도트로 바꿔 알려 줌
     const I = Input(cv, { width: 680, height: 400, keys: ['KeyW', 'Space'], press(code) {}, down(button) {} }); I.held.has('KeyW'); I.x; I.y;
   lock: 누르면 커서를 캔버스 안에 붙잡아 밖을 누르지 않게 함. 진짜 커서는 숨으므로 게임이 I.x, I.y 에 그려야 함. Esc 로 풀리면 초점을 잃은 것과 같게 leave() 를 부름
     I.free(true) 는 멈추지 않고 커서만 풀어 줌(화면 위의 단추를 누를 때), I.free(false) 는 다시 붙잡음. 붙잡지 못하는 곳에서는 붙잡지 않은 채 그대로 돎
   캔버스에 초점이 있을 때만 키를 받음. on() 이 거짓이면(멈춤) 눌림을 알리지 않음 */
export function Input(cv, { width, height, keys, held = new Set(), lock = false, on = () => true, press = () => {}, down = () => {}, up = () => {}, move = () => {}, leave = () => {} }) {
  const I = { held, x: width / 2, y: height / 2, free(v) { loose = v; if (!v) grab(); else if (caught()) document.exitPointerLock(); } };
  let loose = false, again = 0; const caught = () => document.pointerLockElement === cv;
  /* Esc 로 푼 직후 1초쯤은 브라우저가 받아 주지 않으므로 조금 뒤에 한 번 더 */
  function grab(late) {
    if (!lock || loose || caught() || document.activeElement !== cv || !cv.requestPointerLock) return; clearTimeout(again);
    const no = () => { if (!late) again = setTimeout(grab, 1300, true); }; try { cv.requestPointerLock()?.catch?.(no); } catch { no(); }
  }
  if (lock) {
    window.addEventListener('mousedown', e => { if (e.target === cv) { cv.focus({ preventScroll: true }); grab(); } }, true); /* 게임보다 먼저 듣는 장면이 있어도 붙잡음 */
    document.addEventListener('pointerlockchange', () => { if (!caught() && !loose) cv.blur(); });
  }
  cv.addEventListener('keydown', e => {
    if (!keys.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (e.repeat || !on()) return;
    held.add(e.code); press(e.code);
  });
  cv.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect(), held = caught(), x = held ? I.x + e.movementX * width / r.width : (e.clientX - r.left) * width / r.width, y = held ? I.y + e.movementY * height / r.height : (e.clientY - r.top) * height / r.height;
    I.x = Math.max(0, Math.min(width, x)); I.y = Math.max(0, Math.min(height, y)); move(I.x, I.y);
  });
  cv.addEventListener('mousedown', e => { e.preventDefault(); cv.focus({ preventScroll: true }); down(e.button); });
  window.addEventListener('mouseup', e => up(e.button));
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('blur', () => { held.clear(); leave(); });
  return I;
}
