// page: tests/blank.html
// kit 의 모듈이 게임 없이 빈 화면에서 저마다 혼자 도는지. 불러오기만으로 그림판이나 소리를 만들지 않는지. 여기 적은 쓰임새가 곧 가장 짧은 예
const NAMES = ['atlas', 'camera', 'clip', 'dots', 'input', 'lamps', 'loop', 'math', 'model', 'raster', 'registry', 'ripple', 'room', 'screen', 'shock', 'sound', 'traces', 'walls', 'mock/page', 'mock/play', 'mock/close', 'mock/index'];
export default async function ({ check, note }) {
  check('게임이 없는 화면', !window.GAME);
  let made = 0; const make = document.createElement.bind(document), AC = window.AudioContext; document.createElement = (...a) => { made++; return make(...a); }; window.AudioContext = class extends AC { constructor(...a) { made++; super(...a); } };
  const M = {}; for (const n of NAMES) { const was = made; try { M[n] = await import(`../kit/${n}.js`); } catch (e) { check(n + ' 을 혼자 불러옴', false, e.message); return; } check(n + ' 은 불러오기만으로 아무것도 만들지 않음', made === was, made - was); }
  document.createElement = make; window.AudioContext = AC;
  const { pane } = M.dots, cv = pane(200, 120), g = cv.getContext('2d', { willReadFrequently: true }), inked = (c = g) => { const d = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }, wipe = () => g.clearRect(0, 0, 200, 120);
  /* 셈과 시간 */
  const { Luck, hash, clamp, diff } = M.math; check('자르기', clamp(5, 0, 2) === 2); check('각의 차이', Math.abs(diff(3.1, -3.1) + 0.083) < 0.01, diff(3.1, -3.1)); check('같은 씨앗은 같은 수', hash(3, 4) === hash(3, 4)); check('난수', typeof Luck === 'function');
  const B = M.loop.Beat(60); let n = 0; for (let i = 0; i < 144; i++) n += B.take(1 / 144); check('고정 걸음: 1초에 60번 안팎', Math.abs(n - 60) <= 1, n);
  let turns = 0; await new Promise(ok => { const L = M.loop.Loop({ on: () => turns < 3, frame() { if (++turns === 3) ok(); } }); L.start(); }); check('화면마다 돎', turns === 3);
  /* 도트와 묶음 그림 */
  const D = M.dots.Dots(g); D.fit(); D.px(10, 10, 4, 3, '#ffffff'); check('도트 찍기', inked() === 12, inked()); wipe();
  const A = M.atlas.Atlas({ width: 64 }), dot = A.pic(5, 5, (X, Y) => X === Y ? '#ffffff' : 0), page = A.sheet([1, 0.5, 0.5]); g.drawImage(page, dot.x, dot.y, 5, 5, 0, 0, 5, 5); check('묶음 그림', inked() === 5, inked()); wipe();
  /* 상자 모델과 그림판 */
  const R = M.raster.Rasterizer({ colors: { W: [[40, 50, 90], [80, 100, 160], [140, 160, 210], [230, 240, 255]] } }), pic = R.Flat(64, 64); pic.clear(); pic.add(M.model.put([M.model.b('W', 0, 0, 10, 16, 16, 20)]), 32, 60, 0.6); g.putImageData(pic.finish()[0], 0, 0); check('상자 하나를 그림', inked() > 200, inked()); wipe();
  /* 벽과 카메라 */
  const W = M.walls.Walls({ boxes: [{ x: 100, y: 100, hw: 20, hd: 10, rr: 4, c: 1, s: 0 }], edge: { x0: 0, x1: 400, y0: 0, y1: 400 } }), o = { x: 60, y: 100 }, hit = W.move(o, 30, 0, 10); check('벽에 막힘', !!hit && o.x < 67, o.x); check('사이를 막은 벽', !!W.block(20, 100, 200, 100)); check('돌아가는 길', !!W.steer({ x: 20, y: 100 }, { x: 200, y: 100 }));
  const C = M.camera.Chase({ loose: 6, firm: 14, over: 0.8, loosen: 0.2, tighten: 0.3, ahead: 60, look: 0.2, home: 0.3 }), cam = { fx: 0, fy: 0, ox: 0, oy: 0 }, who = { x: 40, y: 0, vx: 0, vy: 0, dx: 1, dy: 0 }; for (let i = 0; i < 240; i++) C.follow(1 / 60, cam, who); check('카메라가 따라감', Math.abs(cam.fx - 40) < 1, cam.fx);
  /* 땅의 자국과 물결 */
  const A2 = M.atlas.Atlas({ width: 128 });
  const dust = [0, 1].map(() => [4, 6].map(r => [0, 1, 2].map(() => [0, 1, 2, 3].map(() => A2.pic(r * 2, r * 2, () => '#c6bc94'))))), T = M.traces.Traces({ g, sheet: () => A2.sheet([1, 1, 1]), puffPics: dust, puffSizes: [4, 6], shadows: [0, 1, 2, 3].map(() => A2.pic(4, 3, () => '#101814')), chips: [0, 1, 2].map(() => A2.pic(3, 2, () => '#4a3e29')), bins: [[7, 'step']] });
  T.from('step'); T.puff(60, 60, 0, 0, 0, 5, 6, 0.5); const list = []; T.step(0.1); T.draw(); T.listDust(list); list.forEach(q => q[1]()); check('먼지', inked() > 10, inked()); wipe();
  const F = M.ripple.Ripple({ width: 400, height: 400 }); F.part(1, 1, 0, 100, 100); F.flow(0.05, 100, 100); check('풀의 물결', !!(F.at(100, 100) || F.at(108, 108) || F.at(100, 116)));
  /* 빛과 충격파 */
  const L = M.lamps.Lamps(g, { wide: 200, high: 120 }); L.begin(); L.add(60, 60, 80, [255, 140, 70], 0.9); L.shine(0, 0); const lit = L.at(60, 60); check('불빛', lit && lit[0] > lit[2], lit); check('먼 곳은 어두움', !L.at(195, 190)); L.glow(q => { q.fillStyle = '#808080'; q.fillRect(0, 0, 200, 120); }); L.halo(); check('불빛이 비친 땅', inked() > 100); wipe();
  for (let x = 0; x < 200; x += 8) { g.fillStyle = x % 16 ? '#334455' : '#ddeeff'; g.fillRect(x, 0, 8, 120); } const was = g.getImageData(0, 0, 200, 120).data; const S = M.shock.Shock(g), done = S.push([{ x: 100, y: 100, t: 0.12, far: 90, p: 1 }], 1), now = g.getImageData(0, 0, 200, 120).data; let moved = 0; for (let i = 0; i < now.length; i += 4) if (now[i] !== was[i]) moved++; check('고리가 화면을 밀었음', !!done && moved > 100, moved); wipe();
  /* 움짤: 볼 만한 구간을 고르고, 다시 돌려 담은 것이 고른 것과 같음. 그림이 난수를 써도 */
  const ball = { x: 0 }, hits = { n: 0 }, true0 = Math.random, film = M.clip.Clip({ canvas: cv, start() { ball.x = 0; hits.n = 0; return () => { hits.n = 0; }; }, step() { ball.x += Math.random(); if (ball.x > 50) { ball.x = 0; hits.n = 1; } }, draw() { g.fillRect(ball.x + Math.random(), 20, 5, 5); }, sketch() { Math.random(); }, seen: () => ({ hit: hits.n }), score: l => l.reduce((a, f) => a + f.hit, 0) });
  const best = film.pick(3, { secs: 8, long: 2 }), kept = []; const took = await film.take({ seed: 3, at: best.at, long: 2, save: async (c, n) => { kept[n] = c; } }); check('움짤 고르기', best.score >= 1 && best.sum.hit === best.score, best); check('고른 것과 찍은 것이 같음', took.sum.hit === best.sum.hit && kept.length === 60, [took, kept.length]); check('난수를 돌려놓음', Math.random === true0); wipe();
  /* 등록소와 스위치 */
  const G = { a: 1, b: 2 }; M.registry.drop(G, ['a']); check('부품을 뺌', !('a' in G)); let said = ''; try { M.registry.drop(G, ['c']); } catch (e) { said = e.message; } check('없는 이름을 알려 줌', said.includes('b'), said); check('글로 켜고 끔', JSON.stringify(M.registry.pick({ x: true, y: true }, 'off,y')) === '{"x":false,"y":true}');
  /* 화면과 입력 */
  document.body.append(cv); check('정수배', M.screen.DotSize(200, 120)(900, 700, 1) === 4); let pen = 0; M.screen.Screen({ cv, width: 200, height: 120, pen: v => { pen = v; } }).fit(); check('캔버스 배율을 알려 줌', pen >= 1, pen);
  const keys = []; const I = M.input.Input(cv, { width: 200, height: 120, keys: ['KeyW'], press: k => keys.push(k) }); cv.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); check('키', keys.join() === 'KeyW' && I.held.has('KeyW'));
  /* 소리: 검사에서는 이름만 적음 */
  const Q = M.sound.Sound({ list: { hit: [{ file: 'hit.ogg' }] }, load: () => Promise.reject(new Error('없음')), silent: true, keys: ['kit-test'] }); Q.play('hit', { x: 1, y: 1 }); check('소리', Q.log.length === 1 && Q.log[0].id === 'hit');
  const real = M.sound.Sound({ list: { beep: [{ file: 'b' }] }, songs: { a: { bpm: 120, beats: 4, files: [{ file: 'b' }] } }, load: async () => wav(), keys: ['kit-test'] }); await real.loadAll(); const v = real.play('beep'); check('진짜 소리', !!v); await real.loadSong('a'); real.Music.play('a'); real.Music.stop(0); real.sleep(); check('소리판이 하나 켜짐', !!real.inside().ac); await real.inside().ac.close();
  /* 시안 */
  cv.remove(); const at = { x: 0 }, c2 = M['mock/page'].Page('시험', { width: 200, height: 120 }), g2 = c2.getContext('2d');
  const K = M['mock/index'].Mock({ kinds: [['가', ''], ['나', '']], first: 0, size: [60, 40], world: { tick(dt) { at.x += dt * 60; }, here: () => [at.x, 0], draw() { g2.clearRect(0, 0, 200, 120); g2.fillRect(at.x, 20, 10, 10); }, shot(x) { x.fillRect(at.x, K0() ? 10 : 20, 10, 10); } }, scenes: [{ name: '옆으로', long: 0.5, start() { at.x = 0; }, step() {} }] }); function K0() { return window.LOOK && window.LOOK.kind; }
  for (let i = 0; i < 200 && !K.close.full; i++) await new Promise(r => setTimeout(r, 20)); check('안 둘을 담음', K.close.full && K.close.frames.length === 2, K.close.frames && K.close.frames.length); check('안마다 다른 그림', K.close.frames[0][5].data.join() !== K.close.frames[1][5].data.join());
  note(`모듈 ${NAMES.length}개`);
}
/* 0.1초짜리 소리 파일 */
function wav() { const n = 4800, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), s = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 48000, true); d.setUint32(28, 96000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, n * 2, true); return b; }
